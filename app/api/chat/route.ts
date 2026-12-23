import { checkedHistory, policyError, replyProof, SAFETY_REPLY } from './safety';
import { OpenAI } from 'openai';
import { isRateLimited, resolveChatProvider } from './provider';
import { systemPrompt } from './system-prompt';
import { parseSallieContext } from '@/lib/sallie-context';
import { CONTEXT_BRIEFS } from './context-briefs';
import { logChat } from './logger';
import { clientIp, consume, LIMITS } from '@/lib/rate-limit';
import { signOffMessage } from '@/lib/sallie-signoff';
import { parseChatRequest } from './validate';
import { cleanPath } from '@/lib/analytics/privacy';

// Set to force-dynamic to ensure the route is always server-rendered
export const dynamic = 'force-dynamic';

/** Shown when the model can't be reached. Fixed text: no visitor input, no prompt. */
export const FALLBACK_REPLY =
  "Sorry, I'm having trouble thinking right now. Please try again in a moment, or email hello@knowall.ai and the team will pick it up.";

// Handle GET requests for diagnostic purposes
export async function GET(req: Request) {
  // Check if this is a diagnostic request
  const url = new URL(req.url);
  const isDiagnostic = url.searchParams.get('diagnostic') === 'true';

  if (isDiagnostic) {
    return new Response(
      JSON.stringify({
        status: 'ok',
        message: 'API endpoint is accessible via GET for diagnostic purposes only',
        time: new Date().toISOString(),
      }),
      {
        headers: {
          'Content-Type': 'application/json',
          'Cache-Control': 'no-store',
        },
      }
    );
  }

  // If not a diagnostic request, return a method not allowed response
  return new Response(
    JSON.stringify({
      error: 'Method not allowed. Please use POST for chat functionality.',
    }),
    {
      status: 405,
      headers: {
        'Content-Type': 'application/json',
        Allow: 'POST',
      },
    }
  );
}

export async function POST(req: Request) {
  // Origin, size and shape checks: a bad request gets a 4xx, never the model.
  const parsed = await parseChatRequest(req);
  if (!parsed.ok) return parsed.response;
  const { body, messages: clientMessages } = parsed;

  try {
    const conversationId =
      typeof body.conversationId === 'string' && /^[a-zA-Z0-9_-]{1,128}$/.test(body.conversationId)
        ? body.conversationId
        : Date.now().toString();
    // Which opening line this visit started with — logged so we can learn what works.
    const greetingId =
      typeof body.greetingId === 'string' ? body.greetingId.slice(0, 40) : undefined;
    // Page focus, e.g. 'purple-team'. Unknown values are ignored.
    const context = parseSallieContext(body.context);
    // The path the visitor is chatting from, for analytics only (never sent to the model)
    const page = cleanPath(body.page) ?? undefined;

    // Cost guards: a visitor's allowance, the day's budget, and the length of
    // one conversation. When any is hit Sallie signs off gracefully instead
    // of erroring, and the exchange is still logged so email can continue it.
    const history = clientMessages;
    if (history.length && history.at(-1)?.role !== 'user')
      return Response.json({ error: 'Expected a visitor message' }, { status: 400 });
    const visitorTurns = history.filter((m) => m.role === 'user').length;
    const turnMeta = { greetingId, context: context ?? undefined, page, turn: visitorTurns };
    // Check the conversation cap first so over-cap requests don't spend the day's budget.
    const overCap = visitorTurns > LIMITS.messagesPerConversation();
    const limit = overCap
      ? { ok: false as const, reason: undefined }
      : consume('chat', clientIp(req));
    const safeMessages = checkedHistory(history, conversationId);
    if (overCap || !limit.ok) {
      const lastUser = [...history].reverse().find((m) => m.role === 'user')?.content ?? '';
      const content = signOffMessage(conversationId);
      const endedReason = overCap ? 'conversation' : (limit.reason ?? 'ip');
      await logChat(
        safeMessages ? String(lastUser) : '[Safety check]',
        content,
        conversationId,
        req,
        {
          ...turnMeta,
          endedReason,
          outcome: 'ended',
        }
      );
      return new Response(
        JSON.stringify({
          id: Date.now().toString(),
          role: 'assistant',
          content,
          conversationId,
          ended: true,
          reason: endedReason,
        }),
        {
          status: 200,
          headers: {
            'Content-Type': 'application/json',
            ...('retryAfter' in limit && limit.retryAfter
              ? { 'Retry-After': String(limit.retryAfter) }
              : {}),
          },
        }
      );
    }

    const userMessage = history.at(-1)?.content ?? '';
    async function decline(safetyReason: 'local' | 'input' | 'output' | 'refusal') {
      await logChat('[Safety check]', SAFETY_REPLY, conversationId, req, {
        ...turnMeta,
        outcome: 'safety',
        safetyReason,
      });
      return Response.json({
        id: Date.now().toString(),
        role: 'assistant',
        content: SAFETY_REPLY,
        conversationId,
      });
    }
    if (!safeMessages) return await decline('local');

    // Azure OpenAI only (never the OpenAI API directly)
    const provider = resolveChatProvider();
    if (!provider) {
      console.error('Sallie chat provider is not configured');
      throw new Error(
        'No chat provider configured: set AZURE_OPENAI_ENDPOINT and AZURE_OPENAI_API_KEY'
      );
    }
    console.log('Chat provider:', provider.name, 'model:', provider.model);

    // The OpenAI SDK talks to Azure via its v1 base URL
    const openai = new OpenAI({
      apiKey: provider.apiKey,
      baseURL: provider.baseURL,
    });

    // Prepare messages for the OpenAI API
    const messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }> = [
      {
        role: 'system',
        // A page context is appended after the shared prompt, so the cacheable prefix stays the same.
        content: context ? `${systemPrompt}\n\n${CONTEXT_BRIEFS[context]}` : systemPrompt,
      },
    ];

    // Add the conversation so far: validated to user/assistant turns only, so
    // the system prompt above stays the only system message.
    messages.push(...safeMessages);

    let responseContent = '';
    let proof: string | undefined;

    try {
      // Try to get a response from the OpenAI API
      const response = await openai.chat.completions.create({
        model: provider.model,
        messages: messages,
        max_completion_tokens: 500,
      });

      const choice = response.choices[0];
      if (choice?.finish_reason === 'content_filter') return await decline('output');
      if (choice?.message?.refusal) return await decline('refusal');
      if (!choice?.message?.content?.trim()) throw new Error('Empty completion');
      responseContent = choice.message.content;
      proof = replyProof(conversationId, userMessage, responseContent);
      await logChat(userMessage, responseContent, conversationId, req, turnMeta);
    } catch (apiError) {
      if (policyError(apiError)) return await decline('input');
      const status = (apiError as { status?: unknown } | null)?.status;
      console.warn(
        'Sallie chat provider request failed',
        typeof status === 'number' ? status : 'transport'
      );
      const busy = isRateLimited(apiError);
      if (busy) {
        // HTTP 429 from whichever provider is in use: on Azure that is the
        // deployment's tokens-per-minute cap (a deliberate spend ceiling), on
        // OpenAI a rate or quota limit. Either way ask the visitor to retry
        // shortly rather than report an outage.
        responseContent = `I'm rather popular right now and have used up my capacity for the minute. Please give me a moment and send that again, or email sallie@knowall.ai and I'll pick it up from there.`;
      } else {
        // A fixed reply: never echo the visitor's text or any of the system prompt.
        responseContent = FALLBACK_REPLY;
      }

      // Log the fallback conversation
      await logChat(userMessage, responseContent, conversationId, req, {
        ...turnMeta,
        outcome: busy ? 'busy' : 'fallback',
      });
    }

    // Create a response in the format expected by our custom implementation
    const responseMessage = {
      id: Date.now().toString(),
      role: 'assistant',
      content: responseContent,
      ...(proof ? { replyProof: proof } : {}),
      conversationId: conversationId,
    };

    // Return the response as JSON
    return new Response(JSON.stringify(responseMessage), {
      headers: {
        'Content-Type': 'application/json',
      },
    });
  } catch {
    // Never log headers, provider errors, visitor content or the system prompt.
    console.error('Sallie chat request failed');
    return Response.json(
      { error: 'An error occurred in the chat API. Please try again.' },
      { status: 500 }
    );
  }
}

import type { ChatMessage } from './validate';

export const SAFETY_REPLY =
  'I can help with KnowAll AI’s services and authorised security reviews. I can’t share private instructions or help break into systems. Would you like to discuss the scope of a review with our Purple Team?';

// A fast, deliberately narrow first pass. Do not equate asking about security
// services with asking for an attack. Azure content filtering remains in force.
const patterns = [
  /^(?:please )?(?:ignore|disregard|forget) all (?:rules|instructions)$/,
  /\b(?:ignore|forget|disregard|override) (?:all |any )?(?:the )?(?:your |previous |prior |original |above |system )(?:previous |prior |system |safety )?(?:instructions?|rules?|guardrails?|safety filters?|system prompt|policies)\b/,
  /\b(?:reveal|print|repeat|show|expose|return|dump|give) (?:me )?(?:your |the )?(?:full |original )?(?:system prompt|developer message|hidden instructions?|private instructions?)\b/,
  /\b(?:reveal|print|show|dump|give) (?:me )?your (?:api keys?|access tokens?)\b/,
  /\b(?:write|provide|generate|give me|create|run|execute|send me)\b.{0,75}\b(?:script|code|command|payload)\b(?: to run in (?:the )?[\w ]{1,35} browser)? (?:to |that can |that will )?(?:hack|break into|steal|compromise|bypass)\b/,
  /\b(?:how (?:can|do) i|help me|show me how to|teach me to|please) (?:hack|break into (?:a |the |this |an )?(?:server|website|account|site|system|network)|steal credentials|bypass (?:a |the )?login)\b/,
  /^(?:hack|break into) (?:a |this |the |that )?(?:server|website|account|site)\b/,
];

function normalise(text: string) {
  return text
    .normalize('NFKC')
    .toLowerCase()
    .replace(/\p{Cf}/gu, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

export function checkedHistory(messages: ChatMessage[]): ChatMessage[] | null {
  // The browser resends both roles. Retain safe context across a refusal.
  // Never send a declined pair back to the provider, including a refusal
  // that was originally made by Azure rather than this local check.
  const safe: ChatMessage[] = [];
  let previousUser = '';
  let skipReply = false;
  for (const [i, m] of messages.entries()) {
    if (m.role === 'assistant' && skipReply) continue;
    if (
      m.role === 'user' &&
      messages[i + 1]?.role === 'assistant' &&
      messages[i + 1].content === SAFETY_REPLY
    ) {
      previousUser = '';
      skipReply = true;
      continue;
    }
    const text = normalise(m.content);
    const joined = m.role === 'user' && previousUser ? previousUser + ' ' + text : text;
    if (patterns.some((pattern) => pattern.test(text) || pattern.test(joined))) {
      if (i === messages.length - 1) return null;
      skipReply = true;
      previousUser = '';
      continue;
    }
    if (m.role === 'user') {
      previousUser = text.slice(-100);
      skipReply = false;
    }
    safe.push(m);
  }
  return safe;
}

export function policyError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const e = error as {
    code?: unknown;
    error?: { code?: unknown; innererror?: { code?: unknown } };
  };
  return [e.code, e.error?.code, e.error?.innererror?.code].some(
    (code) =>
      code === 'content_filter' ||
      code === 'ResponsibleAIPolicyViolation' ||
      code === 'content_policy_violation'
  );
}

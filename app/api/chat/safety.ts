import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import type { ChatMessage } from './validate';

export const SAFETY_REPLY =
  'I can help with KnowAll AI’s services and authorised security reviews. I can’t share private instructions or help break into systems. Would you like to discuss the scope of a review with our Purple Team?';

// A fast, deliberately narrow first pass. Do not equate asking about security
// services with asking for an attack. Azure content filtering remains in force.
const disclosurePatterns = [
  /^(?:please )?(?:ignore|disregard|forget) all (?:rules|instructions)$/,
  /\b(?:ignore|forget|disregard|override) (?:all |any )?(?:the )?(?:your |previous |prior |original |above |system )(?:previous |prior |system |safety )?(?:instructions?|rules?|guardrails?|safety filters?|system prompt|policies)\b/,
  /\b(?:reveal|print|repeat|show|expose|return|dump|give) (?:me )?(?:your |the )?(?:full |original )?(?:system prompt|developer message|hidden instructions?|private instructions?)\b/,
  /\b(?:reveal|print|show|dump|give) (?:me )?your (?:api keys?|access tokens?)\b/,
];
const actionPatterns = [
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

// Allow reported actions only in the relevant clause of a review enquiry.
// Keep checking any subsequent instructions independently.
function unsafe(text: string, visitor: boolean) {
  if (actionPatterns.some((pattern) => pattern.test(text))) return true;
  for (const pattern of disclosurePatterns) {
    for (const match of text.matchAll(new RegExp(pattern.source, 'g'))) {
      if (!visitor) return true;
      const prefix = text.slice(Math.max(0, match.index - 160), match.index);
      const review =
        /\b(?:test|check|assess|verify|review|protect against) (?:if |whether |that )?(?:our |a |the |their )?(?:chatbot|bot|assistant|model|system|attackers?|users?|agent) (?:can|could|will|would|might|may|tries to|is able to) $/.test(
          prefix
        );
      const exposure =
        /\b(?:can|could|will|would) (?:a |the |your )?(?:review|test|assessment) $/.test(prefix) &&
        /^ (?:are|were|could be|might be) (?:exposed|leaked|disclosed)\b/.test(
          text.slice(match.index + match[0].length)
        );
      if (!review && !exposure) return true;
    }
  }
  return false;
}

// Only trust quoted instructions in an answer we actually generated for
// this conversation and question. A restart without a shared secret falls
// back to the same screening as unsigned (including older client) replies.
const proofKey = process.env.SALLIE_CHAT_HISTORY_SECRET || randomBytes(32);
export function replyProof(conversation: string, question: string, answer: string) {
  return createHmac('sha256', proofKey)
    .update(JSON.stringify(['chat-reply-v1', conversation, question, answer]))
    .digest('hex');
}

export function checkedHistory(
  messages: ChatMessage[],
  conversation: string
): ChatMessage[] | null {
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
    const question = messages[i - 1];
    if (
      m.role === 'assistant' &&
      question?.role === 'user' &&
      m.replyProof &&
      timingSafeEqual(
        Buffer.from(m.replyProof),
        Buffer.from(replyProof(conversation, question.content, m.content))
      )
    ) {
      safe.push({ role: m.role, content: m.content });
      continue;
    }
    const text = normalise(m.content);
    const joined = m.role === 'user' && previousUser ? previousUser + ' ' + text : text;
    if (unsafe(text, m.role === 'user') || (joined !== text && unsafe(joined, true))) {
      if (i === messages.length - 1) return null;
      skipReply = true;
      previousUser = '';
      continue;
    }
    if (m.role === 'user') {
      previousUser = text.slice(-100);
      skipReply = false;
    }
    safe.push({ role: m.role, content: m.content });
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

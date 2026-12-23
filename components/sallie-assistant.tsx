'use client';

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
  type PointerEvent,
} from 'react';
import { createPortal } from 'react-dom';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  Loader2,
  Mail,
  MessageCircle,
  Mic,
  MicOff,
  SendHorizontal,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import SallieStage, { Starfield } from '@/components/sallie-stage';
import { pickGreeting, type Greeting } from '@/lib/sallie-greetings';
import { SALLIE_CONTEXTS, type SallieContext } from '@/lib/sallie-context';
import { signOffMailto } from '@/lib/sallie-signoff';
import { useSallieVoice, useSpeechInput } from '@/components/sallie-voice';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  replyProof?: string;
}

const SUGGESTIONS = [
  'What does KnowAll do?',
  'Tell me about AI agents',
  'How does Bitcoin fit in?',
  'What is T-Minus-15?',
];

// Cheap, non-cryptographic id — matches the format the API already logs.
function generateId(length = 8) {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let out = '';
  for (let i = 0; i < length; i++) out += chars[Math.floor(Math.random() * chars.length)];
  return out;
}

/** Reveal the greeting a few characters at a time, unless motion is reduced. */
function useTypewriter(text: string) {
  const [shown, setShown] = useState('');
  useEffect(() => {
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduce) {
      setShown(text);
      return;
    }
    let i = 0;
    const timer = setInterval(() => {
      i += 2;
      setShown(text.slice(0, i));
      if (i >= text.length) clearInterval(timer);
    }, 24);
    return () => clearInterval(timer);
  }, [text]);
  return shown;
}

function useSallieConversation(greeting: Greeting, context?: SallieContext) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ended, setEnded] = useState(false);
  const [conversationId] = useState(() => generateId());

  /** Send a message; resolves to Sallie's reply, or null if it failed. */
  const send = useCallback(
    async (text: string): Promise<string | null> => {
      const content = text.trim();
      if (!content || isLoading || ended) return null;
      setError(null);
      const userMessage: Message = { id: generateId(), role: 'user', content };
      const history = [...messages, userMessage];
      setMessages(history);
      setIsLoading(true);
      try {
        const res = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            conversationId,
            // Her on-screen greeting is the first turn, so she doesn't introduce herself twice.
            greetingId: greeting.id,
            // Keeps her on the page's topic (an allowlisted key, checked server-side).
            ...(context ? { context } : {}),
            // The page she's on, for the anonymous analytics event only
            page: window.location.pathname,
            messages: [
              { role: 'assistant', content: greeting.text },
              ...history.map(({ role, content, replyProof }) => ({ role, content, replyProof })),
            ],
          }),
        });
        if (!res.ok) throw new Error(`Chat API responded with ${res.status}`);
        const data = await res.json();
        if (typeof data.content !== 'string' || !data.content.trim())
          throw new Error('Empty chat reply');
        const reply: string = data.content;
        setMessages((prev) => [
          ...prev,
          { id: generateId(), role: 'assistant', content: reply, replyProof: data.replyProof },
        ]);
        if (data.ended) setEnded(true);
        return reply;
      } catch (err) {
        // A lost response might have been a refusal. Never retry that turn
        // implicitly when the visitor sends their next question.
        setMessages((prev) => prev.filter((message) => message !== userMessage));
        console.error('Sallie chat error', err);
        setError(
          "Sorry, I couldn't reach my knowledge base just now. Please try again in a moment."
        );
        return null;
      } finally {
        setIsLoading(false);
      }
    },
    [messages, isLoading, conversationId, ended, greeting, context]
  );

  return { messages, isLoading, error, ended, conversationId, send };
}

/** Track whether an element is on screen; stays "visible" where IntersectionObserver is missing. */
function useOnScreen<T extends Element>(ref: React.RefObject<T | null>) {
  const [onScreen, setOnScreen] = useState(true);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(([entry]) => setOnScreen(entry.isIntersecting), {
      threshold: 0.15,
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [ref]);
  return onScreen;
}

function MessageBubble({ message }: { message: Message }) {
  const isUser = message.role === 'user';
  return (
    <div
      className={cn(
        'max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed',
        isUser
          ? 'ml-auto rounded-br-sm bg-brand text-brand-foreground'
          : 'mr-auto rounded-bl-sm bg-gray-800/90 text-gray-100'
      )}
    >
      {isUser ? (
        <p className="whitespace-pre-wrap">{message.content}</p>
      ) : (
        <ReactMarkdown
          remarkPlugins={[remarkGfm]}
          components={{
            a: ({ href, ...props }) => {
              // On-site links (#enquire, /purple-team) stay in this tab so they
              // scroll or navigate; everything else opens a new one.
              const internal = typeof href === 'string' && /^[#/](?!\/)/.test(href);
              return (
                <a
                  {...props}
                  href={href}
                  className="text-brand underline hover:text-brand-hover"
                  {...(internal ? {} : { target: '_blank', rel: 'noopener noreferrer' })}
                />
              );
            },
            p: ({ ...props }) => <p {...props} className="mb-2 last:mb-0" />,
            ul: ({ ...props }) => (
              <ul {...props} className="mb-2 list-disc space-y-1 pl-5 last:mb-0" />
            ),
            ol: ({ ...props }) => (
              <ol {...props} className="mb-2 list-decimal space-y-1 pl-5 last:mb-0" />
            ),
          }}
        >
          {message.content}
        </ReactMarkdown>
      )}
    </div>
  );
}

interface Voice {
  muted: boolean;
  setMuted: (value: boolean) => void;
  speaking: boolean;
  blocked: boolean;
  micSupported: boolean;
  /** The visitor has turned their mic on (hands-free conversation). */
  micOn: boolean;
  /** The recogniser is actively capturing right now. */
  listening: boolean;
  transcribing: boolean;
  micError: string | null;
  micOnce: boolean;
  setMicOn: (on: boolean) => void;
}

function VoiceToggle({ voice, className }: { voice: Voice; className?: string }) {
  return (
    <button
      type="button"
      onClick={() => voice.setMuted(!voice.muted)}
      aria-pressed={voice.muted}
      aria-label={voice.muted ? 'Unmute Sallie' : 'Mute Sallie'}
      title={voice.muted ? 'Unmute Sallie' : 'Mute Sallie'}
      className={cn(
        'cursor-pointer inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors',
        voice.muted
          ? 'border-gray-600 text-gray-400 hover:border-gray-500 hover:text-gray-200'
          : 'border-brand/50 bg-brand/10 text-brand hover:bg-brand/20',
        className
      )}
    >
      {voice.muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
      {voice.muted ? 'Muted' : 'Voice on'}
    </button>
  );
}

interface ConversationPanelProps {
  conversation: ReturnType<typeof useSallieConversation>;
  ask: (text: string) => void;
  voice: Voice;
  input: string;
  setInput: (value: string) => void;
  /** Sallie's opening line, shown as the first bubble. */
  greeting: string;
  /** Chips shown before the first message; a page context brings its own. */
  suggestionList?: readonly string[];
  className?: string;
  listClassName?: string;
}

/** Messages, suggestion chips and the composer (with mic). Shared by hero and dock. */
function ConversationPanel({
  conversation,
  ask,
  voice,
  input,
  setInput,
  greeting,
  suggestionList = SUGGESTIONS,
  className,
  listClassName,
}: ConversationPanelProps) {
  const { messages, isLoading, error, ended, conversationId } = conversation;
  const endRef = useRef<HTMLDivElement>(null);
  const started = messages.length > 0;

  useEffect(() => {
    // Optional call: jsdom has no scrollIntoView, and a late re-render must not throw.
    if (started) endRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'nearest' });
  }, [messages, isLoading, started]);

  const submit = (e?: FormEvent) => {
    e?.preventDefault();
    // While the recogniser is capturing it sends the transcript itself;
    // submitting here too would double-send. Typing means they'd rather type.
    if (voice.listening) {
      voice.setMicOn(false);
      return;
    }
    const text = input;
    setInput('');
    ask(text);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      submit();
    }
  };

  const suggestions = (
    <div className="flex flex-wrap gap-2">
      {suggestionList.map((s) => (
        <Button
          key={s}
          type="button"
          onClick={() => ask(s)}
          disabled={isLoading}
          variant="brand-outline"
          size="chip"
        >
          {s}
        </Button>
      ))}
    </div>
  );

  return (
    <div className={cn('flex flex-col', className)}>
      <div
        className={cn(
          'flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto pr-1',
          '[scrollbar-width:thin] [scrollbar-color:color-mix(in_srgb,var(--color-brand)_35%,transparent)_transparent]',
          listClassName
        )}
        aria-live="polite"
      >
        <div data-testid="sallie-greeting" className="contents">
          <MessageBubble message={{ id: 'greeting', role: 'assistant', content: greeting }} />
        </div>
        {!started && suggestions}
        {messages.map((m) => (
          <MessageBubble key={m.id} message={m} />
        ))}
        {isLoading && (
          <div className="mr-auto flex items-center gap-2 rounded-2xl rounded-bl-sm bg-gray-800/90 px-4 py-2.5 text-sm text-gray-400">
            <span className="flex gap-1">
              {[0, 1, 2].map((i) => (
                <span
                  key={i}
                  className="h-1.5 w-1.5 rounded-full bg-brand animate-sallie-blink motion-reduce:animate-none"
                  style={{ animationDelay: `${i * 0.2}s` }}
                />
              ))}
            </span>
            Sallie is thinking
          </div>
        )}
        {error && (
          <p
            role="alert"
            className="mr-auto rounded-2xl bg-red-500/15 px-4 py-2 text-sm text-red-300"
          >
            {error}
          </p>
        )}
        <div ref={endRef} />
      </div>

      {ended ? (
        <div className="mt-3 flex flex-wrap items-center gap-3" data-testid="sallie-ended">
          <Button asChild variant="brand">
            <a href={signOffMailto(conversationId)}>
              <Mail className="h-4 w-4" />
              Email Sallie to continue
            </a>
          </Button>
          <span className="text-xs text-gray-400">Reference {conversationId}</span>
        </div>
      ) : (
        <form onSubmit={submit} className="mt-3 flex items-end gap-2">
          {voice.micSupported && (
            <Button
              type="button"
              variant="outline"
              aria-label={
                voice.micOn ? 'Turn your microphone off' : 'Turn your microphone on to talk'
              }
              title={voice.micOn ? 'Mic on — tap to turn off' : 'Tap to talk to Sallie'}
              aria-pressed={voice.micOn}
              onClick={() => voice.setMicOn(!voice.micOn)}
              disabled={voice.transcribing}
              className={cn(
                'h-12 w-12 shrink-0 border-gray-700 bg-gray-800/90 p-0 text-gray-200 hover:bg-gray-700 hover:text-white',
                voice.micOn && 'border-brand bg-brand/20 text-brand shadow-glow-sm',
                voice.listening && 'animate-pulse motion-reduce:animate-none'
              )}
            >
              {voice.micOn ? <Mic className="h-5 w-5" /> : <MicOff className="h-5 w-5" />}
            </Button>
          )}
          <Textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder={
              voice.listening
                ? 'Listening…'
                : voice.transcribing
                  ? 'Working out what you said…'
                  : voice.micOn && voice.speaking
                    ? 'Sallie is speaking…'
                    : 'Type your message...'
            }
            aria-label="Message Sallie"
            rows={1}
            className="min-h-[48px] max-h-32 flex-1 resize-none border-gray-700 bg-gray-800/90 text-gray-100 placeholder:text-gray-500 focus-visible:ring-brand"
            disabled={isLoading}
          />
          <Button
            type="submit"
            aria-label="Send message"
            disabled={isLoading || voice.listening || voice.transcribing || !input.trim()}
            variant="brand"
            className="h-12 w-12 shrink-0 p-0"
          >
            {isLoading ? (
              <Loader2 className="h-5 w-5 animate-spin motion-reduce:animate-none" />
            ) : (
              <SendHorizontal className="h-5 w-5" />
            )}
          </Button>
        </form>
      )}
      {ended ? null : voice.micError ? (
        <p role="status" className="mt-2 text-xs text-amber-300/90">
          {voice.micError}
        </p>
      ) : voice.micSupported && voice.micOn ? (
        <p role="status" className="mt-2 text-xs text-brand/90">
          Mic on — just talk, and tap the mic again to turn it off.
        </p>
      ) : voice.micSupported && !voice.micOnce ? (
        <p className="mt-2 text-xs text-gray-400">Tap the mic to talk to Sallie, or type below.</p>
      ) : null}
    </div>
  );
}

function SpeechBubble({
  text,
  note,
  tail = 'top',
  className,
}: {
  text: string;
  /** A short line under her words, e.g. how to talk to her. */
  note?: string;
  /** Where the tail points: up at a hero avatar, or right at the docked one. */
  tail?: 'top' | 'right';
  className?: string;
}) {
  return (
    <div
      className={cn(
        'relative rounded-2xl border border-brand/30 bg-gray-900/85 px-5 py-4 text-gray-100 shadow-xl shadow-black/40 backdrop-blur-sm animate-sallie-pop motion-reduce:animate-none',
        className
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          'absolute h-4 w-4 rotate-45 border-brand/30 bg-gray-900/85',
          tail === 'top' && 'left-1/2 top-[-9px] -ml-2 border-l border-t',
          // Near the foot of the bubble, level with the docked avatar beside it
          tail === 'right' && 'bottom-2 right-[-9px] border-r border-t'
        )}
      />
      <p className="text-base leading-relaxed">
        {text}
        <span className="ml-0.5 inline-block h-[1em] w-0.5 translate-y-[2px] bg-brand align-middle animate-sallie-blink motion-reduce:hidden" />
      </p>
      {note && <p className="mt-1.5 text-xs! text-brand">{note}</p>}
    </div>
  );
}

/**
 * Sallie welcomes visitors from the hero and answers questions about what
 * KnowAll does. When her hero spot scrolls out of view she docks in the
 * corner with the same conversation. She talks only to the public
 * `/api/chat` and `/api/speak` endpoints — no internal systems are wired in.
 */
export default function SallieAssistant({
  dockOnly = false,
  context,
}: {
  dockOnly?: boolean;
  /** Keep her on this page's topic: her opener and her instructions. */
  context?: SallieContext;
} = {}) {
  const [opener] = useState(() => pickGreeting(Math.random, context));
  const suggestionList = context ? SALLIE_CONTEXTS[context].suggestions : SUGGESTIONS;
  const conversation = useSallieConversation(opener, context);
  const tts = useSallieVoice();
  const [input, setInput] = useState('');
  const greeting = useTypewriter(opener.text);
  const heroRef = useRef<HTMLDivElement>(null);
  const heroOnScreen = useOnScreen(heroRef);
  const [dockOpen, setDockOpen] = useState(false);
  const dockButtonRef = useRef<HTMLButtonElement>(null);
  const [dockBubbleDismissed, setDockBubbleDismissed] = useState(false);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const { speak, stop, unlock } = tts;

  const ask = useCallback(
    (text: string) => {
      if (!text.trim()) return;
      stop();
      void conversation.send(text).then((reply) => {
        if (reply) void speak(reply);
      });
    },
    [conversation, speak, stop]
  );

  const [micOn, setMicOnState] = useState(false);
  const [micOnce, setMicOnce] = useState(false);
  const [silentTurns, setSilentTurns] = useState(0);

  const speech = useSpeechInput({
    onInterim: setInput,
    onFinal: (text) => {
      setSilentTurns(0);
      setInput('');
      ask(text);
    },
    onSilent: () => setSilentTurns((n) => n + 1),
  });
  const { startListening, stopListening, listening, transcribing, error: micError } = speech;

  const setMicOn = useCallback(
    (on: boolean) => {
      setMicOnState(on);
      setSilentTurns(0);
      if (on) setMicOnce(true);
      else stopListening();
    },
    [stopListening]
  );

  // Hands-free: while the mic is on, listen whenever she isn't speaking or
  // thinking, and go again after each turn. She keeps talking when the mic
  // is switched on — capture simply waits until she has finished.
  useEffect(() => {
    if (conversation.ended && micOn) setMicOnState(false);
  }, [conversation.ended, micOn]);

  useEffect(() => {
    if (!micOn || listening || transcribing || conversation.isLoading || tts.speaking) return;
    const timer = setTimeout(() => startListening(), 350);
    return () => clearTimeout(timer);
  }, [micOn, listening, transcribing, conversation.isLoading, tts.speaking, startListening]);

  // Turn the mic off after a long stretch of silence so it never runs forever.
  useEffect(() => {
    if (silentTurns >= 4) setMicOnState(false);
  }, [silentTurns]);

  useEffect(() => {
    if (micError) setMicOnState(false);
  }, [micError]);

  const voice: Voice = {
    muted: tts.muted,
    setMuted: tts.setMuted,
    speaking: tts.speaking,
    blocked: tts.blocked,
    micSupported: speech.supported,
    micOn,
    listening,
    transcribing,
    micError,
    micOnce,
    setMicOn,
  };

  // Say hello once she is on screen (browsers may hold this until the first
  // interaction; `unlock` releases it).
  useEffect(() => {
    // Docked from load on phones, her greeting bubble is hidden, so don't
    // speak a line nobody can see.
    if (dockOnly && !window.matchMedia('(min-width: 640px)').matches) return;
    const timer = setTimeout(() => void speak(opener.text), 600);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onInteract = (e: PointerEvent | KeyboardEvent) => {
    if (e.type === 'keydown' && (e as KeyboardEvent).key === 'Tab') return;
    unlock();
  };

  // Voice is on by default, but browsers hold audio until the page has had a
  // real interaction. The first click or keypress anywhere releases it.
  useEffect(() => {
    const release = (e: Event) => {
      if (e.type === 'keydown' && (e as unknown as { key?: string }).key === 'Tab') return;
      unlock();
    };
    document.addEventListener('pointerdown', release, { capture: true });
    document.addEventListener('keydown', release, { capture: true });
    return () => {
      document.removeEventListener('pointerdown', release, { capture: true });
      document.removeEventListener('keydown', release, { capture: true });
    };
  }, [unlock]);

  // The dock's "Talk to Sallie" button: one tap opens her chat and starts
  // listening inside the same gesture, so the browser's mic prompt appears
  // straight away. She stops talking so she can hear. Tap again to stop.
  const micLabel = listening
    ? 'Listening…'
    : transcribing
      ? 'One moment…'
      : micOn
        ? 'Mic on'
        : 'Talk to Sallie';
  const talk = () => {
    if (micOn) {
      setMicOn(false);
      return;
    }
    setDockOpen(true);
    stop();
    setMicOn(true);
    if (!listening && !transcribing && !conversation.isLoading) startListening();
  };

  // Pages without a hero spot for her (e.g. /purple-team) keep her docked.
  const docked = mounted && (dockOnly || !heroOnScreen);
  // Her greeting is for arrival: once the visitor scrolls into the page it
  // tucks away, so it never sits over the content they are reading.
  const [readingPage, setReadingPage] = useState(false);
  useEffect(() => {
    const onScroll = () => setReadingPage(window.scrollY > window.innerHeight * 0.4);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  const showDockBubble = docked && !dockOpen && !dockBubbleDismissed && !readingPage;

  const dock = (
    <div
      className={cn(
        'fixed bottom-4 right-4 z-50 flex flex-col-reverse items-end gap-3 transition-all duration-300 sm:bottom-5 sm:right-5',
        docked ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-6 opacity-0'
      )}
      data-testid="sallie-dock"
      aria-hidden={!docked}
      onPointerDownCapture={onInteract}
      onKeyDownCapture={onInteract}
    >
      {/* Sallie in the corner, with her greeting, mic and voice option beside her
          (not above), so the dock stays low and clear of the page's content.
          The open chat comes after her in the DOM (flex-col-reverse shows it
          above), so Tab moves from her button straight into the chat. Likewise
          flex-row-reverse puts her greeting on her left while her button stays
          first in the tab order. */}
      <div className="flex flex-row-reverse items-end gap-3">
        <button
          ref={dockButtonRef}
          type="button"
          onClick={() => setDockOpen((o) => !o)}
          aria-label={dockOpen ? 'Close chat with Sallie' : 'Chat with Sallie'}
          aria-expanded={dockOpen}
          tabIndex={docked ? 0 : -1}
          className="cursor-pointer group relative shrink-0 rounded-full ring-2 ring-brand shadow-glow transition-transform hover:scale-105 focus:outline-none focus-visible:ring-4 motion-reduce:transition-none motion-reduce:hover:scale-100"
        >
          <SallieStage
            shape="circle"
            busy={conversation.isLoading}
            waveform
            className="w-16 md:w-20"
          />
          <span className="absolute -bottom-1 -right-1 flex h-7 w-7 items-center justify-center rounded-full bg-brand text-brand-foreground shadow">
            {dockOpen ? <X className="h-4 w-4" /> : <MessageCircle className="h-4 w-4" />}
          </span>
        </button>

        {docked && (
          <div className="flex flex-col items-end gap-2">
            {/* On phones her greeting and voice option stay out of the way (the
                voice option is in the open chat's header); her mic stays. */}
            {showDockBubble && (
              <div className="relative hidden w-[min(320px,calc(100vw-11rem))] sm:block">
                <SpeechBubble
                  text={
                    conversation.messages.length
                      ? 'Still here if you have more questions.'
                      : greeting
                  }
                  // Point at the mic unless her opener already does
                  note={
                    voice.micSupported && !/\bmic\b/i.test(opener.text)
                      ? 'Or tap the mic and just talk to me.'
                      : undefined
                  }
                  tail="right"
                  className="px-4 py-3 [&_p]:text-sm"
                />
                <button
                  type="button"
                  onClick={() => setDockBubbleDismissed(true)}
                  aria-label="Dismiss greeting"
                  className="cursor-pointer absolute -left-2 -top-2 rounded-full bg-gray-800 p-1 text-gray-400 shadow hover:text-white"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            )}
            <div className="flex flex-row-reverse flex-wrap items-center justify-start gap-x-3 gap-y-1">
              {voice.micSupported && !conversation.ended && (
                <button
                  type="button"
                  onClick={talk}
                  aria-pressed={micOn}
                  title={micOn ? 'Mic on: tap to turn it off' : 'Tap and just talk to Sallie'}
                  disabled={transcribing}
                  data-testid="sallie-dock-mic"
                  className={cn(
                    'cursor-pointer relative inline-flex h-11 w-11 shrink-0 items-center justify-center gap-2 rounded-full bg-brand text-sm font-semibold text-brand-foreground shadow-lg shadow-brand/30 transition-colors hover:bg-brand-hover focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand/60 disabled:opacity-70 sm:w-auto sm:px-4',
                    micOn && 'bg-brand-hover ring-2 ring-white/80'
                  )}
                >
                  {/* Pulses while she is listening (still under reduced motion) */}
                  {listening && (
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 rounded-full ring-4 ring-brand/70 animate-ping motion-reduce:animate-none"
                    />
                  )}
                  <Mic className="h-5 w-5" />
                  {/* Her name for the button is its visible label (label in name);
                      on phones the label is for screen readers only. */}
                  <span className="sr-only sm:not-sr-only">{micLabel}</span>
                </button>
              )}
              {!dockOpen && (
                <VoiceToggle
                  voice={voice}
                  className="hidden bg-gray-950/90 shadow-lg backdrop-blur sm:inline-flex"
                />
              )}
              {/* Browsers hold her voice until the page has been clicked; say so
                  here too, or after a refresh she just stays silent in the corner. */}
              {showDockBubble && voice.blocked && !voice.muted && (
                <p className="hidden text-xs text-brand/80 sm:block">
                  Click or tap anywhere to hear Sallie
                </p>
              )}
            </div>
          </div>
        )}
      </div>

      {docked && dockOpen && (
        <div className="flex h-[min(600px,calc(100vh-7rem))] w-[min(400px,calc(100vw-2.5rem))] flex-col overflow-hidden rounded-2xl border border-brand/30 bg-gray-950/95 text-white shadow-2xl shadow-black/60 backdrop-blur-md animate-sallie-pop motion-reduce:animate-none">
          <div className="relative flex items-center gap-3 overflow-hidden px-4 py-3">
            <Starfield />
            <SallieStage
              shape="circle"
              busy={conversation.isLoading}
              className="relative z-10 w-12 shrink-0"
              frameClassName="ring-2 ring-brand"
            />
            <div className="relative z-10">
              <p className="font-semibold leading-tight">Sallie</p>
              <p className="text-xs text-brand">KnowAll AI guide</p>
            </div>
            <VoiceToggle voice={voice} className="relative z-10 ml-auto" />
            <button
              type="button"
              onClick={() => {
                setDockOpen(false);
                // Hand focus back to her button rather than dropping it on the page
                dockButtonRef.current?.focus();
              }}
              aria-label="Close chat"
              className="cursor-pointer relative z-10 rounded-full p-1.5 text-gray-400 hover:bg-white/10 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <ConversationPanel
            conversation={conversation}
            ask={ask}
            voice={voice}
            input={input}
            setInput={setInput}
            greeting={opener.text}
            suggestionList={suggestionList}
            className="min-h-0 flex-1 px-4 pb-4 pt-3"
          />
        </div>
      )}
    </div>
  );

  if (dockOnly)
    return (
      <>
        {/* Room below the footer on phones, so the page's last lines can
            scroll clear of her avatar in the corner. */}
        <div aria-hidden="true" className="h-24 sm:hidden" />
        {mounted && createPortal(dock, document.body)}
      </>
    );

  return (
    <>
      <div
        ref={heroRef}
        data-testid="sallie-chat"
        // While she's docked the same conversation is in the corner; keep
        // screen readers from finding two copies of the controls.
        aria-hidden={docked || undefined}
        className="flex w-full max-w-lg flex-col items-center gap-4 text-white"
        onPointerDownCapture={onInteract}
        onKeyDownCapture={onInteract}
      >
        <SallieStage
          shape="circle"
          busy={conversation.isLoading}
          priority
          waveform
          className="w-44 shrink-0 md:w-56"
          frameClassName="ring-4 ring-brand shadow-glow-lg"
        />
        <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
          <h3 className="text-2xl font-bold">Sallie</h3>
          <span className="text-xs font-semibold uppercase tracking-[0.2em] text-brand">
            Your AI guide
          </span>
          <VoiceToggle voice={voice} />
        </div>
        {voice.blocked && !voice.muted && (
          <p className="-mt-2 text-xs text-brand/80">Click or tap anywhere to hear Sallie</p>
        )}
        <ConversationPanel
          conversation={conversation}
          ask={ask}
          voice={voice}
          input={input}
          setInput={setInput}
          greeting={greeting}
          suggestionList={suggestionList}
          className="w-full"
          listClassName="max-h-[min(460px,55vh)]"
        />
      </div>
      {mounted && createPortal(dock, document.body)}
    </>
  );
}

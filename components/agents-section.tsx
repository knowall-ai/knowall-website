import Image from 'next/image';
import { ExternalLink } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { EmbodimentIcon, EMBODIMENT_LABELS, type Embodiment } from '@/components/embodiment-icons';
import { Badge } from '@/components/ui/badge';

export interface Agent {
  name: string;
  role: string;
  phase: string;
  image: string;
  embodiments: Embodiment[];
  // Public Nostr identity, for agents that have one (same pair as the team
  // cards): npub for the profile link; the hex key is kept beside it so the
  // unit tests can tie the card to public/.well-known/nostr.json (NIP-05).
  npub?: string;
  pubkey?: string;
}

// KnowAll's AI agents, mirroring the T-Minus-15 delivery lifecycle (Idea -> Production).
// Embodiments: how each agent runs — every agent is a Claude Code agent except Zaplie
// (a Microsoft Teams bot) and Sammie (who calls agents from his Microsoft account);
// Sallie also has her own Microsoft account.
// The portraits are curated, so the cards keep them rather than the Nostr profile picture.
export const agents: Agent[] = [
  {
    name: 'Sallie',
    role: 'the Salesperson',
    phase: 'Idea',
    image: '/images/agents/sallie.jpg',
    embodiments: ['claude', 'ms-account'],
    npub: 'npub1x68tpj6wrqzeap7z2fpup82hlzvk660ygmmnfln66dk2h4yz9crsrwmzed',
    pubkey: '368eb0cb4e18059e87c25243c09d57f8996d69e446f734fe7ad36cabd4822e07',
  },
  {
    name: 'Poppie',
    role: 'the Planner',
    phase: 'Plan',
    image: '/images/agents/poppie.jpg',
    embodiments: ['claude'],
    npub: 'npub1wqa0e9r9mjypdycg5aklf5wlxweq6pky87c0x6cl5gcwdrtmy2psfkhnpx',
    pubkey: '703afc9465dc88169308a76df4d1df33b20d06c43fb0f36b1fa230e68d7b2283',
  },
  {
    name: 'Preppie',
    role: 'the Prepper',
    phase: 'Prep',
    image: '/images/agents/preppie.jpg',
    embodiments: ['claude'],
  },
  {
    name: 'Archie',
    role: 'the Architect',
    phase: 'Design',
    image: '/images/agents/archie.jpg',
    embodiments: ['claude'],
  },
  {
    name: 'Dannie',
    role: 'the Designer',
    phase: 'Design',
    image: '/images/agents/dannie.jpg',
    embodiments: ['claude'],
  },
  {
    name: 'Ernie',
    role: 'the Engineer',
    phase: 'Engineer',
    image: '/images/agents/ernie.jpg',
    embodiments: ['claude'],
  },
  {
    name: 'Teddie',
    role: 'the Tester',
    phase: 'Test',
    image: '/images/agents/teddie.jpg',
    embodiments: ['claude'],
  },
  {
    name: 'Pennie',
    role: 'the Penetration Tester',
    phase: 'Test',
    image: '/images/agents/pennie.jpg',
    embodiments: ['claude'],
  },
  {
    name: 'Sammie',
    role: 'the Drill Sergeant',
    phase: 'Test',
    image: '/images/agents/sammie.jpg',
    embodiments: ['ms-account'],
    npub: 'npub126y0kyhde8ukl6n8vmsxrjchqkswer2a6un604lmsft2lmcea0kqhjkdta',
    pubkey: '5688fb12edc9f96fea6766e061cb1705a0ec8d5dd727a7d7fb8256afef19ebec',
  },
  {
    name: 'Ollie',
    role: 'the Operator',
    phase: 'Operate',
    image: '/images/agents/ollie.jpg',
    embodiments: ['claude'],
  },
  {
    name: 'Allie',
    role: 'the Accountant',
    phase: 'Accounts',
    image: '/images/agents/allie.jpg',
    embodiments: ['claude'],
  },
  {
    name: 'Zaplie',
    role: 'the Rewards Agent',
    phase: 'Rewards',
    image: '/images/agents/zaplie.jpg',
    embodiments: ['teams-bot'],
  },
];

const legend: Embodiment[] = ['claude', 'ms-account', 'teams-bot'];

/**
 * The agents, shown inside "Meet the Team" after the people, like the deck's
 * blended-squad slide: a divider reading "…and the agents", then the agents.
 */
export default function AgentsSection() {
  return (
    <div id="agents" className="mt-20 scroll-mt-24">
      <div className="mb-8 flex items-center gap-4" role="presentation">
        <span className="h-px flex-1 bg-gradient-to-r from-transparent to-brand/50" />
        <h3 className="text-sm font-semibold uppercase tracking-[0.25em] text-brand">
          …and the agents
        </h3>
        <span className="h-px flex-1 bg-gradient-to-l from-transparent to-brand/50" />
      </div>
      <div>
        <p className="text-lg text-center text-gray-300 max-w-3xl mx-auto mb-12">
          We practise what we preach. Our AI agents work alongside the team across the{' '}
          <a href="#tminus15" className="text-brand hover:text-brand-hover transition-colors">
            T-Minus-15
          </a>{' '}
          lifecycle — taking work from idea to production.
        </p>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-8">
          {agents.map((agent) => (
            <Card
              key={agent.name}
              className="p-6 shadow-md border-0 bg-gray-900 text-white flex flex-col items-center text-center"
            >
              <Image
                src={agent.image}
                alt={`${agent.name} ${agent.role} — robot portrait`}
                width={128}
                height={128}
                className="h-32 w-32 rounded-full object-cover mb-4 ring-2 ring-brand/50"
              />
              <h3 className="text-xl font-semibold">{agent.name}</h3>
              <p className="text-gray-400 mt-1">{agent.role}</p>
              <Badge
                variant="brand-outline"
                className="mt-3 px-3 py-1 font-medium uppercase tracking-wide"
              >
                {agent.phase}
              </Badge>
              <span
                className="mt-3 flex items-center gap-2"
                data-testid={`${agent.name.toLowerCase()}-embodiments`}
              >
                {agent.embodiments.map((e) => (
                  <span key={e} title={EMBODIMENT_LABELS[e]} className="inline-flex">
                    <EmbodimentIcon embodiment={e} className="h-4 w-4" />
                    <span className="sr-only">{EMBODIMENT_LABELS[e]}</span>
                  </span>
                ))}
              </span>
              {agent.npub && (
                <a
                  href={`https://njump.me/${agent.npub}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`${agent.name}'s Nostr profile`}
                  className="inline-flex items-center gap-1 mt-4 whitespace-nowrap text-sm text-brand hover:text-brand-hover transition-colors"
                >
                  Nostr profile <ExternalLink className="h-4 w-4" />
                </a>
              )}
            </Card>
          ))}
        </div>

        <div className="mt-10 flex flex-wrap items-center justify-center gap-x-8 gap-y-3 text-sm text-gray-400">
          {legend.map((e) => (
            <span key={e} className="inline-flex items-center gap-2">
              <span title={EMBODIMENT_LABELS[e]} className="inline-flex">
                <EmbodimentIcon embodiment={e} className="h-4 w-4" />
              </span>
              {EMBODIMENT_LABELS[e]}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

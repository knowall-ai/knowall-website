import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { decode } from 'nostr-tools/nip19';
import AgentsSection, { agents } from '@/components/agents-section';

/**
 * AgentsSection tests
 *
 * Requirements: agent-npubs (https://github.com/knowall-ai/knowall-website/issues/290)
 * - Agents with a public Nostr identity (Sallie, Poppie, Sammie) link to their profile
 * - Each agent's npub and hex key are the same key, and match our NIP-05 file
 * - Agents without one (Zaplie, the T-Minus-15 agents) show no Nostr link
 */

const nostrJson = JSON.parse(
  readFileSync(join(process.cwd(), 'public', '.well-known', 'nostr.json'), 'utf8')
) as { names: Record<string, string>; relays: Record<string, string[]> };

const withNostr = agents.filter((a) => a.npub || a.pubkey);

describe('AgentsSection', () => {
  it('gives Sallie, Poppie and Sammie a Nostr identity, and no one else', () => {
    expect(withNostr.map((a) => a.name)).toEqual(['Sallie', 'Poppie', 'Sammie']);
  });

  it.each(withNostr.map((a) => [a.name, a] as const))(
    "%s's npub decodes to the hex key on the card",
    (_name, agent) => {
      expect(agent.pubkey).toMatch(/^[0-9a-f]{64}$/);
      const decoded = decode(agent.npub!);
      expect(decoded.type).toBe('npub');
      expect(decoded.data).toBe(agent.pubkey);
    }
  );

  it.each(withNostr.map((a) => [a.name, a] as const))(
    "%s's hex key is the one nostr.json serves for <name>@knowall.ai",
    (name, agent) => {
      expect(nostrJson.names[name.toLowerCase()]).toBe(agent.pubkey);
      expect(nostrJson.relays[agent.pubkey!]?.length).toBeGreaterThan(0);
    }
  );

  it('links each agent with an npub to its Nostr profile', () => {
    render(<AgentsSection />);
    for (const agent of withNostr) {
      const link = screen.getByRole('link', { name: `${agent.name}'s Nostr profile` });
      expect(link).toHaveAttribute('href', `https://njump.me/${agent.npub}`);
      expect(link).toHaveAttribute('target', '_blank');
      expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    }
  });

  it('shows no Nostr link for agents without an npub', () => {
    render(<AgentsSection />);
    expect(screen.getByText('Zaplie')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: "Zaplie's Nostr profile" })).not.toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: /Nostr profile/ })).toHaveLength(withNostr.length);
  });

  it('shows Sammie as the Drill Sergeant in the Test phase', () => {
    render(<AgentsSection />);
    expect(screen.getByText('Sammie')).toBeInTheDocument();
    expect(screen.getByText('the Drill Sergeant')).toBeInTheDocument();
    expect(screen.getByAltText('Sammie the Drill Sergeant — robot portrait')).toBeInTheDocument();
  });
});

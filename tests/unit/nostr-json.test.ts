import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it, expect } from 'vitest';
import { KNOWALL_PUBKEY } from '@/lib/nostr';

// NIP-05 identity file served at /.well-known/nostr.json so the company npub
// verifies as _@knowall.ai, with named identities for Ben and the agents.
// https://github.com/nostr-protocol/nips/blob/master/05.md

const BEN_PUBKEY = '971615b70ad9ec896f8d5ba0f2d01652f1dfe5f9ced81ac9469ca7facefad68b';
const SALLIE_PUBKEY = '368eb0cb4e18059e87c25243c09d57f8996d69e446f734fe7ad36cabd4822e07';
const POPPIE_PUBKEY = '703afc9465dc88169308a76df4d1df33b20d06c43fb0f36b1fa230e68d7b2283';
const SAMMIE_PUBKEY = '5688fb12edc9f96fea6766e061cb1705a0ec8d5dd727a7d7fb8256afef19ebec';

const raw = readFileSync(join(process.cwd(), 'public', '.well-known', 'nostr.json'), 'utf8');

// Parsed lazily inside each test (not at module/describe scope) so that if the
// file is ever invalid JSON, the failure is attributed to the "is valid JSON"
// assertion instead of crashing suite collection.
function parseNostrJson() {
  return JSON.parse(raw) as { names: Record<string, string>; relays: Record<string, string[]> };
}

describe('public/.well-known/nostr.json (NIP-05)', () => {
  it('is valid JSON', () => {
    expect(parseNostrJson).not.toThrow();
  });

  it('maps _ (root identifier) to the company pubkey from lib/nostr', () => {
    expect(parseNostrJson().names._).toBe(KNOWALL_PUBKEY);
  });

  it('maps ben.weeks to his personal pubkey', () => {
    expect(parseNostrJson().names['ben.weeks']).toBe(BEN_PUBKEY);
  });

  it('maps sallie to her public key', () => {
    expect(parseNostrJson().names.sallie).toBe(SALLIE_PUBKEY);
  });

  it('maps poppie to her personal pubkey', () => {
    expect(parseNostrJson().names.poppie).toBe(POPPIE_PUBKEY);
  });

  it('maps sammie to his public key', () => {
    expect(parseNostrJson().names.sammie).toBe(SAMMIE_PUBKEY);
  });

  it('uses 64-char lowercase hex pubkeys (not npubs)', () => {
    for (const pubkey of Object.values(parseNostrJson().names)) {
      expect(pubkey).toMatch(/^[0-9a-f]{64}$/);
    }
  });

  it('lists relay hints for every named pubkey', () => {
    const json = parseNostrJson();
    for (const pubkey of Object.values(json.names)) {
      const relays = json.relays[pubkey];
      expect(Array.isArray(relays)).toBe(true);
      expect(relays.length).toBeGreaterThan(0);
      for (const relay of relays) {
        expect(relay).toMatch(/^wss:\/\//);
      }
    }
  });
});

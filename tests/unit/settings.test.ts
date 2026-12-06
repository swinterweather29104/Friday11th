import { describe, expect, it } from 'vitest';
import { parseSettings, streamSeed } from '../../src/ui/settings';

const random = () => 999;

describe('parseSettings', () => {
  it('reads ?seed and ?delay', () => {
    expect(parseSettings('?seed=42&delay=0', random)).toEqual({
      seed: 42,
      delayMs: 0,
    });
  });

  it('falls back to a random seed and the default delay', () => {
    expect(parseSettings('', random)).toEqual({ seed: 999, delayMs: 600 });
  });

  it.each(['-1', '1.5', 'abc', '', '4294967296'])(
    'ignores an invalid seed %j',
    (seed) => {
      expect(parseSettings(`?seed=${seed}`, random).seed).toBe(999);
    },
  );
});

describe('streamSeed', () => {
  it('gives each stream its own unsigned 32-bit seed', () => {
    const seeds = (
      ['computer-fleet', 'human-fleet', 'ai', 'next-match'] as const
    ).map((s) => streamSeed(42, s));
    expect(new Set(seeds).size).toBe(4);
    for (const s of seeds) {
      expect(Number.isInteger(s) && s >= 0 && s <= 0xffffffff).toBe(true);
    }
    expect(streamSeed(42, 'ai')).toBe(streamSeed(42, 'ai'));
  });
});

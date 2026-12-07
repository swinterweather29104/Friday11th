const MAX_SEED = 0xffffffff;
const DEFAULT_DELAY_MS = 600;

export interface Settings {
  /** Fixed by `?seed=<n>`; otherwise random. */
  readonly seed: number;
  /** Pause before the computer fires, set by `?delay=<ms>`. */
  readonly delayMs: number;
}

function parseUint(value: string | null, max: number): number | null {
  if (value === null || !/^\d+$/.test(value)) return null;
  const n = Number(value);
  return n <= max ? n : null;
}

export function parseSettings(
  search: string,
  randomSeed: () => number,
): Settings {
  const params = new URLSearchParams(search);
  return {
    seed: parseUint(params.get('seed'), MAX_SEED) ?? randomSeed(),
    delayMs: parseUint(params.get('delay'), 10_000) ?? DEFAULT_DELAY_MS,
  };
}

/** Separate seeds per random stream, so one stream never shifts another. */
export type Stream = 'computer-fleet' | 'human-fleet' | 'ai' | 'next-match';

const STREAM_SALT: Record<Stream, number> = {
  'computer-fleet': 1,
  'human-fleet': 2,
  ai: 3,
  'next-match': 4,
};

export function streamSeed(seed: number, stream: Stream): number {
  return (seed ^ Math.imul(STREAM_SALT[stream], 0x9e3779b9)) >>> 0;
}

import { inBounds, neighbors8, toIndex } from '../game/coords';
import type { PublicView } from '../game/portfolio';
import { pick, type Rng } from '../game/rng';
import { BOARD_SIZE, type Coord } from '../game/types';
import { deduce, untargeted } from './knowledge';

interface Span {
  readonly cells: readonly number[];
  /** Cells touching the span (8-way) but not in it. */
  readonly halo: readonly number[];
}

const spanCache = new Map<number, readonly Span[]>();

function spansOfLength(length: number): readonly Span[] {
  const cached = spanCache.get(length);
  if (cached) return cached;
  const spans: Span[] = [];
  for (let row = 0; row < BOARD_SIZE; row++) {
    for (let col = 0; col < BOARD_SIZE; col++) {
      for (const [dr, dc] of [
        [0, 1],
        [1, 0],
      ] as const) {
        const coords: Coord[] = Array.from({ length }, (_, i) => ({
          row: row + dr * i,
          col: col + dc * i,
        }));
        if (!coords.every(inBounds)) continue;
        const cells = coords.map(toIndex);
        const inSpan = new Set(cells);
        const halo = new Set<number>();
        for (const c of coords) {
          for (const n of neighbors8(c)) {
            if (!inSpan.has(toIndex(n))) halo.add(toIndex(n));
          }
        }
        spans.push({ cells, halo: [...halo] });
      }
    }
  }
  spanCache.set(length, spans);
  return spans;
}

/** Weight per unresolved hit a placement explains; makes it finish what it finds. */
const HIT_WEIGHT = 100;

/**
 * Probability density: count every placement of each remaining property that
 * is consistent with what is known, and fire where the most placements overlap.
 */
export function hardShot(view: PublicView, rng: Rng): Coord {
  const { candidates, unresolvedHits, knownEmpty, remaining } = deduce(view);
  if (candidates.length === 0) return pick(rng, untargeted(view));

  const isHit = new Uint8Array(BOARD_SIZE * BOARD_SIZE);
  for (const h of unresolvedHits) isHit[toIndex(h)] = 1;
  const blocked = new Uint8Array(BOARD_SIZE * BOARD_SIZE);
  view.cells.forEach((state, i) => {
    if (knownEmpty.has(i) || (state === 'door-won' && !isHit[i]))
      blocked[i] = 1;
  });

  const scores = new Float64Array(BOARD_SIZE * BOARD_SIZE);
  const targeting = unresolvedHits.length > 0;
  for (const property of remaining) {
    for (const span of spansOfLength(property.doors)) {
      if (span.cells.some((i) => blocked[i])) continue;
      // A hit right next to this span would be a different, touching property.
      if (span.halo.some((i) => isHit[i])) continue;
      const covered = span.cells.reduce((n, i) => n + (isHit[i] ?? 0), 0);
      if (targeting && covered === 0) continue;
      const weight = targeting ? HIT_WEIGHT ** covered : 1;
      for (const i of span.cells) {
        if (!isHit[i]) scores[i] = (scores[i] ?? 0) + weight;
      }
    }
  }

  let best = 0;
  for (const c of candidates) best = Math.max(best, scores[toIndex(c)] ?? 0);
  if (best === 0) return pick(rng, candidates);
  return pick(
    rng,
    candidates.filter((c) => scores[toIndex(c)] === best),
  );
}

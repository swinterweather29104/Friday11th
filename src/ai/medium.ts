import { inBounds, toIndex } from '../game/coords';
import type { PublicView } from '../game/portfolio';
import { pick, type Rng } from '../game/rng';
import type { Coord } from '../game/types';
import { deduce, untargeted } from './knowledge';

const ORTHOGONAL = [
  [-1, 0],
  [1, 0],
  [0, -1],
  [0, 1],
] as const;

/** Hunt on a checkerboard; after a hit, work the neighbors, then the line. */
export function mediumShot(view: PublicView, rng: Rng): Coord {
  const { candidates, unresolvedHits, remaining } = deduce(view);
  if (candidates.length === 0) return pick(rng, untargeted(view));

  const open = new Set(candidates.map(toIndex));
  const isOpen = (c: Coord) => inBounds(c) && open.has(toIndex(c));
  const hits = new Set(unresolvedHits.map(toIndex));
  const isHit = (c: Coord) => inBounds(c) && hits.has(toIndex(c));

  if (unresolvedHits.length > 0) {
    const lineEnds: Coord[] = [];
    for (const hit of unresolvedHits) {
      for (const [dr, dc] of ORTHOGONAL) {
        if (!isHit({ row: hit.row - dr, col: hit.col - dc })) continue;
        let next = { row: hit.row + dr, col: hit.col + dc };
        while (isHit(next)) next = { row: next.row + dr, col: next.col + dc };
        if (isOpen(next)) lineEnds.push(next);
      }
    }
    if (lineEnds.length > 0) return pick(rng, lineEnds);

    const adjacent = unresolvedHits.flatMap((hit) =>
      ORTHOGONAL.map(([dr, dc]) => ({ row: hit.row + dr, col: hit.col + dc })),
    );
    const targets = adjacent.filter(isOpen);
    if (targets.length > 0) return pick(rng, targets);
  }

  const spacing = Math.min(...remaining.map((p) => p.doors));
  const parity = candidates.filter((c) => (c.row + c.col) % spacing === 0);
  return pick(rng, parity.length > 0 ? parity : candidates);
}

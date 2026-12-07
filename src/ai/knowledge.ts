import { allCoords, neighbors8, toIndex } from '../game/coords';
import type { PublicView } from '../game/portfolio';
import { PROPERTIES, type Coord, type PropertyType } from '../game/types';

/** What can be deduced from a public view without peeking. */
export interface Knowledge {
  /** Cells that may still be fired at. */
  readonly candidates: readonly Coord[];
  /** Hits not yet attributed to an acquired property. */
  readonly unresolvedHits: readonly Coord[];
  /** Unknown cells that can't hold a door: vacant, or touching an acquired property. */
  readonly knownEmpty: ReadonlySet<number>;
  readonly remaining: readonly PropertyType[];
}

export function deduce(view: PublicView): Knowledge {
  const acquiredCells = new Set(
    view.acquired.flatMap((a) => a.cells).map(toIndex),
  );
  const knownEmpty = new Set<number>();
  view.cells.forEach((state, i) => {
    if (state === 'vacant') knownEmpty.add(i);
  });
  for (const a of view.acquired) {
    for (const cell of a.cells) {
      for (const n of neighbors8(cell)) {
        if (!acquiredCells.has(toIndex(n))) knownEmpty.add(toIndex(n));
      }
    }
  }

  const coords = allCoords();
  const acquiredIds = new Set(view.acquired.map((a) => a.propertyId));
  return {
    candidates: coords.filter(
      (c) =>
        view.cells[toIndex(c)] === 'unknown' && !knownEmpty.has(toIndex(c)),
    ),
    unresolvedHits: coords.filter(
      (c) =>
        view.cells[toIndex(c)] === 'door-won' && !acquiredCells.has(toIndex(c)),
    ),
    knownEmpty,
    remaining: PROPERTIES.filter((p) => !acquiredIds.has(p.id)),
  };
}

/** Unknown cells, including known-empty ones, for when nothing better exists. */
export function untargeted(view: PublicView): Coord[] {
  return allCoords().filter((c) => view.cells[toIndex(c)] === 'unknown');
}

import { allCoords, inBounds, neighbors8, toIndex } from './coords';
import { pick, type Rng } from './rng';
import {
  PROPERTIES,
  getProperty,
  type Coord,
  type Orientation,
  type Placement,
  type PropertyType,
} from './types';

export type PlacementError =
  'duplicate-property' | 'out-of-bounds' | 'overlap' | 'touching';

export function placementCells(placement: Placement): Coord[] {
  const { doors } = getProperty(placement.propertyId);
  const { row, col } = placement.origin;
  return Array.from({ length: doors }, (_, i) =>
    placement.orientation === 'horizontal'
      ? { row, col: col + i }
      : { row: row + i, col },
  );
}

/** Why `candidate` can't join `existing`, or null if it can. */
export function checkPlacement(
  existing: readonly Placement[],
  candidate: Placement,
): PlacementError | null {
  if (existing.some((p) => p.propertyId === candidate.propertyId)) {
    return 'duplicate-property';
  }
  const cells = placementCells(candidate);
  if (!cells.every(inBounds)) return 'out-of-bounds';

  const occupied = new Set(existing.flatMap(placementCells).map(toIndex));
  if (cells.some((c) => occupied.has(toIndex(c)))) return 'overlap';
  if (cells.some((c) => neighbors8(c).some((n) => occupied.has(toIndex(n))))) {
    return 'touching';
  }
  return null;
}

/** Null if `placements` is exactly one legal copy of every property. */
export function validateFleet(
  placements: readonly Placement[],
): PlacementError | 'incomplete-fleet' | null {
  const placed: Placement[] = [];
  for (const p of placements) {
    const error = checkPlacement(placed, p);
    if (error) return error;
    placed.push(p);
  }
  return placed.length === PROPERTIES.length ? null : 'incomplete-fleet';
}

const ORIENTATIONS: readonly Orientation[] = ['horizontal', 'vertical'];

export function legalPlacements(
  existing: readonly Placement[],
  property: PropertyType,
): Placement[] {
  return allCoords().flatMap((origin) =>
    ORIENTATIONS.map((orientation) => ({
      propertyId: property.id,
      origin,
      orientation,
    })).filter((p) => checkPlacement(existing, p) === null),
  );
}

export function randomFleet(rng: Rng): Placement[] {
  for (let attempt = 0; attempt < 100; attempt++) {
    const fleet: Placement[] = [];
    for (const property of PROPERTIES) {
      const options = legalPlacements(fleet, property);
      if (options.length === 0) break;
      fleet.push(pick(rng, options));
    }
    if (fleet.length === PROPERTIES.length) return fleet;
  }
  throw new Error('Could not generate a random fleet');
}

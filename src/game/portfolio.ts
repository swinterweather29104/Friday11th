import { inBounds, toIndex } from './coords';
import { placementCells, validateFleet } from './placement';
import {
  BOARD_SIZE,
  TOTAL_DOORS,
  type Coord,
  type Placement,
  type PropertyId,
} from './types';

export type CellState = 'unknown' | 'vacant' | 'door-won';

export interface Portfolio {
  readonly placements: readonly Placement[];
  /** Indexed by `toIndex(coord)`. */
  readonly cells: readonly CellState[];
}

export type ShotOutcome =
  | { readonly kind: 'vacant' }
  | { readonly kind: 'door-won'; readonly acquired: PropertyId | null };

export type FireError = 'out-of-bounds' | 'already-targeted';

export type FireResult =
  | {
      readonly ok: true;
      readonly portfolio: Portfolio;
      readonly outcome: ShotOutcome;
    }
  | { readonly ok: false; readonly error: FireError };

export interface AcquiredProperty {
  readonly propertyId: PropertyId;
  readonly cells: readonly Coord[];
}

/** Everything the opponent is allowed to know about a portfolio. */
export interface PublicView {
  readonly cells: readonly CellState[];
  readonly acquired: readonly AcquiredProperty[];
}

export function createPortfolio(placements: readonly Placement[]): Portfolio {
  const error = validateFleet(placements);
  if (error) throw new Error(`Invalid fleet: ${error}`);
  return {
    placements: [...placements],
    cells: Array<CellState>(BOARD_SIZE * BOARD_SIZE).fill('unknown'),
  };
}

export function propertyAt(
  portfolio: Portfolio,
  coord: Coord,
): PropertyId | null {
  const index = toIndex(coord);
  const placement = portfolio.placements.find((p) =>
    placementCells(p).some((c) => toIndex(c) === index),
  );
  return placement?.propertyId ?? null;
}

function isAcquired(cells: readonly CellState[], placement: Placement) {
  return placementCells(placement).every(
    (c) => cells[toIndex(c)] === 'door-won',
  );
}

export function fireAt(portfolio: Portfolio, coord: Coord): FireResult {
  if (!inBounds(coord)) return { ok: false, error: 'out-of-bounds' };
  const index = toIndex(coord);
  if (portfolio.cells[index] !== 'unknown') {
    return { ok: false, error: 'already-targeted' };
  }

  const propertyId = propertyAt(portfolio, coord);
  const cells = [...portfolio.cells];
  cells[index] = propertyId ? 'door-won' : 'vacant';
  const next: Portfolio = { ...portfolio, cells };

  if (!propertyId)
    return { ok: true, portfolio: next, outcome: { kind: 'vacant' } };

  const placement = portfolio.placements.find(
    (p) => p.propertyId === propertyId,
  );
  const acquired =
    placement && isAcquired(cells, placement) ? propertyId : null;
  return { ok: true, portfolio: next, outcome: { kind: 'door-won', acquired } };
}

export function acquiredProperties(portfolio: Portfolio): AcquiredProperty[] {
  return portfolio.placements
    .filter((p) => isAcquired(portfolio.cells, p))
    .map((p) => ({ propertyId: p.propertyId, cells: placementCells(p) }));
}

export function doorsWon(portfolio: Portfolio): number {
  return portfolio.cells.filter((c) => c === 'door-won').length;
}

export function allDoorsWon(portfolio: Portfolio): boolean {
  return doorsWon(portfolio) === TOTAL_DOORS;
}

export function publicView(portfolio: Portfolio): PublicView {
  return {
    cells: [...portfolio.cells],
    acquired: acquiredProperties(portfolio),
  };
}

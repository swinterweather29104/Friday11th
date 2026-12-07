import { describe, expect, it } from 'vitest';
import {
  acquiredProperties,
  allDoorsWon,
  createPortfolio,
  doorsWon,
  fireAt,
  publicView,
  type Portfolio,
} from '../../src/game/portfolio';
import { placementCells } from '../../src/game/placement';
import { TOTAL_DOORS } from '../../src/game/types';
import { FLEET } from './fixtures';

function fireOk(p: Portfolio, row: number, col: number) {
  const result = fireAt(p, { row, col });
  if (!result.ok) throw new Error(result.error);
  return result;
}

describe('createPortfolio', () => {
  it('rejects an invalid fleet', () => {
    expect(() => createPortfolio(FLEET.slice(1))).toThrow('incomplete-fleet');
  });

  it('starts with every cell unknown', () => {
    const p = createPortfolio(FLEET);
    expect(p.cells.every((c) => c === 'unknown')).toBe(true);
    expect(TOTAL_DOORS).toBe(17);
  });
});

describe('fireAt', () => {
  const start = createPortfolio(FLEET);

  it('marks a miss as a vacant lot', () => {
    const { outcome, portfolio } = fireOk(start, 1, 0);
    expect(outcome).toEqual({ kind: 'vacant' });
    expect(portfolio.cells[10]).toBe('vacant');
  });

  it('marks a hit as door won without revealing the property', () => {
    const { outcome } = fireOk(start, 0, 0);
    expect(outcome).toEqual({ kind: 'door-won', acquired: null });
  });

  it('reports acquisition on the last door of a property', () => {
    const first = fireOk(start, 8, 0);
    const second = fireOk(first.portfolio, 8, 1);
    expect(second.outcome).toEqual({ kind: 'door-won', acquired: 'duplex' });
    expect(acquiredProperties(second.portfolio)).toEqual([
      {
        propertyId: 'duplex',
        cells: [
          { row: 8, col: 0 },
          { row: 8, col: 1 },
        ],
      },
    ]);
  });

  it('rejects duplicate and out-of-bounds shots', () => {
    const { portfolio } = fireOk(start, 5, 5);
    expect(fireAt(portfolio, { row: 5, col: 5 })).toEqual({
      ok: false,
      error: 'already-targeted',
    });
    expect(fireAt(portfolio, { row: 10, col: 0 })).toEqual({
      ok: false,
      error: 'out-of-bounds',
    });
  });

  it('does not mutate the input portfolio', () => {
    fireOk(start, 0, 0);
    expect(start.cells[0]).toBe('unknown');
  });

  it('detects when every door is won', () => {
    let p = start;
    for (const cell of FLEET.flatMap(placementCells)) {
      expect(allDoorsWon(p)).toBe(false);
      p = fireOk(p, cell.row, cell.col).portfolio;
    }
    expect(doorsWon(p)).toBe(17);
    expect(allDoorsWon(p)).toBe(true);
  });
});

describe('publicView', () => {
  it('exposes shot results and acquired properties only', () => {
    const p = fireOk(
      fireOk(createPortfolio(FLEET), 0, 0).portfolio,
      9,
      9,
    ).portfolio;
    const view = publicView(p);
    expect(view).not.toHaveProperty('placements');
    expect(view.cells[0]).toBe('door-won');
    expect(view.cells[99]).toBe('vacant');
    expect(view.cells.filter((c) => c === 'unknown')).toHaveLength(98);
    expect(view.acquired).toEqual([]);
  });
});

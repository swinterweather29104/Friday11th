import { describe, expect, it } from 'vitest';
import {
  checkPlacement,
  placementCells,
  randomFleet,
  validateFleet,
} from '../../src/game/placement';
import { createRng } from '../../src/game/rng';
import type { Placement } from '../../src/game/types';
import { FLEET } from './fixtures';

const duplexAt = (
  row: number,
  col: number,
  orientation: Placement['orientation'] = 'horizontal',
): Placement => ({ propertyId: 'duplex', origin: { row, col }, orientation });

const hoa: Placement = {
  propertyId: 'hoa',
  origin: { row: 4, col: 4 },
  orientation: 'horizontal',
}; // E5-H5

describe('placementCells', () => {
  it('extends right for horizontal and down for vertical', () => {
    expect(placementCells(duplexAt(1, 1))).toEqual([
      { row: 1, col: 1 },
      { row: 1, col: 2 },
    ]);
    expect(placementCells(duplexAt(1, 1, 'vertical'))).toEqual([
      { row: 1, col: 1 },
      { row: 2, col: 1 },
    ]);
  });
});

describe('checkPlacement', () => {
  it('accepts a legal placement', () => {
    expect(checkPlacement([hoa], duplexAt(0, 0))).toBeNull();
    expect(checkPlacement([hoa], duplexAt(4, 9, 'vertical'))).toBeNull(); // one gap after H5
  });

  it('rejects out of bounds', () => {
    expect(checkPlacement([], duplexAt(0, 9))).toBe('out-of-bounds');
    expect(checkPlacement([], duplexAt(9, 0, 'vertical'))).toBe(
      'out-of-bounds',
    );
    expect(checkPlacement([], duplexAt(-1, 0))).toBe('out-of-bounds');
  });

  it('rejects overlap', () => {
    expect(checkPlacement([hoa], duplexAt(4, 3))).toBe('overlap');
  });

  it('rejects touching side-by-side, end-to-end, and diagonally', () => {
    expect(checkPlacement([hoa], duplexAt(3, 4))).toBe('touching'); // above
    expect(checkPlacement([hoa], duplexAt(4, 8))).toBe('touching'); // end
    expect(checkPlacement([hoa], duplexAt(5, 8))).toBe('touching'); // diagonal
    expect(checkPlacement([hoa], duplexAt(2, 3, 'vertical'))).toBe('touching');
  });

  it('rejects placing the same property twice', () => {
    expect(checkPlacement([duplexAt(0, 0)], duplexAt(9, 8))).toBe(
      'duplicate-property',
    );
  });
});

describe('validateFleet', () => {
  it('accepts a full legal fleet', () => {
    expect(validateFleet(FLEET)).toBeNull();
  });

  it('rejects an incomplete fleet', () => {
    expect(validateFleet(FLEET.slice(1))).toBe('incomplete-fleet');
  });

  it('rejects a touching fleet', () => {
    const touching = FLEET.map((p) =>
      p.propertyId === 'hoa' ? { ...p, origin: { row: 1, col: 0 } } : p,
    );
    expect(validateFleet(touching)).toBe('touching');
  });
});

describe('randomFleet', () => {
  it('is always legal', () => {
    for (let seed = 0; seed < 500; seed++) {
      expect(validateFleet(randomFleet(createRng(seed)))).toBeNull();
    }
  });

  it('is reproducible from a seed', () => {
    expect(randomFleet(createRng(99))).toEqual(randomFleet(createRng(99)));
  });

  it('varies across seeds', () => {
    const fleets = new Set(
      Array.from({ length: 20 }, (_, seed) =>
        JSON.stringify(randomFleet(createRng(seed))),
      ),
    );
    expect(fleets.size).toBe(20);
  });
});

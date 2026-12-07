import { describe, expect, it } from 'vitest';
import {
  allCoords,
  coordLabel,
  fromIndex,
  inBounds,
  neighbors8,
  toIndex,
} from '../../src/game/coords';

describe('coords', () => {
  it('labels columns A-J and rows 1-10', () => {
    expect(coordLabel({ row: 0, col: 0 })).toBe('A1');
    expect(coordLabel({ row: 6, col: 1 })).toBe('B7');
    expect(coordLabel({ row: 9, col: 9 })).toBe('J10');
  });

  it('round-trips indexes', () => {
    for (const c of allCoords()) expect(fromIndex(toIndex(c))).toEqual(c);
    expect(allCoords()).toHaveLength(100);
  });

  it('checks bounds', () => {
    expect(inBounds({ row: 0, col: 9 })).toBe(true);
    expect(inBounds({ row: -1, col: 0 })).toBe(false);
    expect(inBounds({ row: 0, col: 10 })).toBe(false);
    expect(inBounds({ row: 1.5, col: 0 })).toBe(false);
  });

  it('returns in-bounds neighbors only', () => {
    expect(neighbors8({ row: 0, col: 0 })).toHaveLength(3);
    expect(neighbors8({ row: 0, col: 5 })).toHaveLength(5);
    expect(neighbors8({ row: 5, col: 5 })).toHaveLength(8);
  });
});

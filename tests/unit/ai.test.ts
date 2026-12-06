import { describe, expect, it } from 'vitest';
import { chooseShot, DIFFICULTIES } from '../../src/ai';
import { shotsToWin } from '../../src/ai/simulate';
import { toIndex } from '../../src/game/coords';
import {
  createPortfolio,
  fireAt,
  publicView,
  type Portfolio,
} from '../../src/game/portfolio';
import { createRng } from '../../src/game/rng';
import type { Coord, Placement } from '../../src/game/types';
import { FLEET } from './fixtures';

function fire(p: Portfolio, ...coords: Coord[]): Portfolio {
  for (const c of coords) {
    const r = fireAt(p, c);
    if (!r.ok) throw new Error(r.error);
    p = r.portfolio;
  }
  return p;
}

describe.each(DIFFICULTIES)('%s AI', (difficulty) => {
  it('finishes games using only legal, untargeted shots', () => {
    for (let seed = 0; seed < 50; seed++) {
      expect(shotsToWin(difficulty, seed)).toBeLessThanOrEqual(100);
    }
  });

  it('is deterministic for a seed', () => {
    expect(shotsToWin(difficulty, 7)).toBe(shotsToWin(difficulty, 7));
  });

  it('decides from the public view only', () => {
    // Same shots and results, different hidden layouts.
    const moved: Placement[] = FLEET.map((p) =>
      p.propertyId === 'duplex' ? { ...p, origin: { row: 8, col: 7 } } : p,
    );
    const a = fire(
      createPortfolio(FLEET),
      { row: 0, col: 0 },
      { row: 5, col: 9 },
    );
    const b = fire(
      createPortfolio(moved),
      { row: 0, col: 0 },
      { row: 5, col: 9 },
    );
    expect(publicView(a)).toEqual(publicView(b));
    expect(chooseShot(difficulty, publicView(a), createRng(1))).toEqual(
      chooseShot(difficulty, publicView(b), createRng(1)),
    );
  });
});

describe('medium and hard targeting', () => {
  it.each(['medium', 'hard'] as const)(
    '%s follows up next to an unresolved hit',
    (difficulty) => {
      const p = fire(createPortfolio(FLEET), { row: 4, col: 1 }); // Mixed-Use
      const shot = chooseShot(difficulty, publicView(p), createRng(3));
      expect(Math.abs(shot.row - 4) + Math.abs(shot.col - 1)).toBe(1);
    },
  );

  it.each(['medium', 'hard'] as const)(
    '%s extends along a line of hits',
    (difficulty) => {
      const p = fire(
        createPortfolio(FLEET),
        { row: 0, col: 1 },
        { row: 0, col: 2 },
      ); // Apartment Community, A1-E1
      const shot = chooseShot(difficulty, publicView(p), createRng(3));
      expect([
        toIndex({ row: 0, col: 0 }),
        toIndex({ row: 0, col: 3 }),
      ]).toContain(toIndex(shot));
    },
  );

  it.each(['medium', 'hard'] as const)(
    '%s stays on the board when a line of hits reaches the edge',
    (difficulty) => {
      const edgeFleet: Placement[] = FLEET.map((p) =>
        p.propertyId === 'apartment-community'
          ? { ...p, origin: { row: 0, col: 5 } }
          : p,
      );
      const p = fire(
        createPortfolio(edgeFleet),
        { row: 0, col: 8 },
        { row: 0, col: 9 },
      ); // Apartment Community, F1-J1
      for (let seed = 0; seed < 20; seed++) {
        const shot = chooseShot(difficulty, publicView(p), createRng(seed));
        expect(shot).toEqual({ row: 0, col: 7 });
      }
    },
  );

  it.each(['medium', 'hard'] as const)(
    '%s never fires next to an acquired property',
    (difficulty) => {
      const p = fire(
        createPortfolio(FLEET),
        { row: 8, col: 0 },
        { row: 8, col: 1 },
      );
      const touching = new Set(
        [
          { row: 7, col: 0 },
          { row: 7, col: 1 },
          { row: 7, col: 2 },
          { row: 8, col: 2 },
          { row: 9, col: 0 },
          { row: 9, col: 1 },
          { row: 9, col: 2 },
        ].map(toIndex),
      );
      for (let seed = 0; seed < 50; seed++) {
        const shot = chooseShot(difficulty, publicView(p), createRng(seed));
        expect(touching.has(toIndex(shot))).toBe(false);
      }
    },
  );
});

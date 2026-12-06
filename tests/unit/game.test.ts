import { describe, expect, it } from 'vitest';
import {
  createGame,
  takeTurn,
  type GameState,
  type Side,
} from '../../src/game/game';
import { placementCells } from '../../src/game/placement';
import type { Coord } from '../../src/game/types';
import { FLEET } from './fixtures';

function turnOk(game: GameState, side: Side, target: Coord) {
  const result = takeTurn(game, side, target);
  if (!result.ok) throw new Error(result.error);
  return result;
}

const MISS: Coord = { row: 9, col: 9 };

describe('takeTurn', () => {
  it('starts with the human', () => {
    expect(createGame(FLEET, FLEET).turn).toBe('human');
  });

  it('alternates turns, even after a hit', () => {
    let game = createGame(FLEET, FLEET);
    game = turnOk(game, 'human', { row: 0, col: 0 }).game; // hit
    expect(game.turn).toBe('computer');
    game = turnOk(game, 'computer', MISS).game;
    expect(game.turn).toBe('human');
  });

  it('fires at the opponent portfolio', () => {
    const game = turnOk(createGame(FLEET, FLEET), 'human', MISS).game;
    expect(game.portfolios.computer.cells[99]).toBe('vacant');
    expect(game.portfolios.human.cells[99]).toBe('unknown');
  });

  it('rejects out-of-turn and duplicate shots without changing state', () => {
    const game = createGame(FLEET, FLEET);
    expect(takeTurn(game, 'computer', MISS)).toEqual({
      ok: false,
      error: 'not-your-turn',
    });
    const afterOne = turnOk(
      turnOk(game, 'human', MISS).game,
      'computer',
      MISS,
    ).game;
    expect(takeTurn(afterOne, 'human', MISS)).toEqual({
      ok: false,
      error: 'already-targeted',
    });
    expect(afterOne.turn).toBe('human');
  });

  it('declares a winner on the last door and ends the game', () => {
    const doors = FLEET.flatMap(placementCells);
    const misses: Coord[] = [1, 3, 5, 7].flatMap((row) =>
      [0, 1, 2, 3, 4].map((col) => ({ row, col })),
    );
    let game = createGame(FLEET, FLEET);
    doors.forEach((door, i) => {
      expect(game.winner).toBeNull();
      game = turnOk(game, 'human', door).game;
      if (i < doors.length - 1) {
        game = turnOk(game, 'computer', misses[i] as Coord).game;
      }
    });
    expect(game.winner).toBe('human');
    expect(takeTurn(game, 'computer', MISS)).toEqual({
      ok: false,
      error: 'game-over',
    });
    expect(takeTurn(game, 'human', MISS)).toEqual({
      ok: false,
      error: 'game-over',
    });
  });
});

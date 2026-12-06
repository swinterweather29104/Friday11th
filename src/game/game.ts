import {
  allDoorsWon,
  createPortfolio,
  fireAt,
  type FireError,
  type Portfolio,
  type ShotOutcome,
} from './portfolio';
import type { Coord, Placement } from './types';

export type Side = 'human' | 'computer';

export interface GameState {
  /** Each side's own portfolio (the one the other side fires at). */
  readonly portfolios: Readonly<Record<Side, Portfolio>>;
  readonly turn: Side;
  readonly winner: Side | null;
}

export type TurnError = FireError | 'not-your-turn' | 'game-over';

export type TurnResult =
  | {
      readonly ok: true;
      readonly game: GameState;
      readonly outcome: ShotOutcome;
    }
  | { readonly ok: false; readonly error: TurnError };

export function opponentOf(side: Side): Side {
  return side === 'human' ? 'computer' : 'human';
}

export function createGame(
  humanFleet: readonly Placement[],
  computerFleet: readonly Placement[],
): GameState {
  return {
    portfolios: {
      human: createPortfolio(humanFleet),
      computer: createPortfolio(computerFleet),
    },
    turn: 'human',
    winner: null,
  };
}

/** `shooter` fires one shot at the opponent's portfolio. */
export function takeTurn(
  game: GameState,
  shooter: Side,
  target: Coord,
): TurnResult {
  if (game.winner) return { ok: false, error: 'game-over' };
  if (game.turn !== shooter) return { ok: false, error: 'not-your-turn' };

  const defender = opponentOf(shooter);
  const result = fireAt(game.portfolios[defender], target);
  if (!result.ok) return result;

  const won = allDoorsWon(result.portfolio);
  return {
    ok: true,
    outcome: result.outcome,
    game: {
      portfolios: { ...game.portfolios, [defender]: result.portfolio },
      turn: won ? shooter : defender,
      winner: won ? shooter : null,
    },
  };
}

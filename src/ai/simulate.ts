import {
  allDoorsWon,
  createPortfolio,
  fireAt,
  publicView,
} from '../game/portfolio';
import { randomFleet } from '../game/placement';
import { createRng } from '../game/rng';
import { BOARD_SIZE } from '../game/types';
import { chooseShot, type Difficulty } from './index';

/** Shots the AI needs to win every door of a random fleet. */
export function shotsToWin(difficulty: Difficulty, seed: number): number {
  let portfolio = createPortfolio(randomFleet(createRng(seed)));
  const rng = createRng(seed ^ 0x9e3779b9);
  for (let shots = 1; shots <= BOARD_SIZE * BOARD_SIZE; shots++) {
    const result = fireAt(
      portfolio,
      chooseShot(difficulty, publicView(portfolio), rng),
    );
    if (!result.ok)
      throw new Error(`${difficulty} AI made an illegal shot: ${result.error}`);
    portfolio = result.portfolio;
    if (allDoorsWon(portfolio)) return shots;
  }
  throw new Error(
    `${difficulty} AI did not finish in ${BOARD_SIZE ** 2} shots`,
  );
}

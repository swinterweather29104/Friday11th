import { describe, expect, it } from 'vitest';
import { DIFFICULTIES, type Difficulty } from '../../src/ai';
import { shotsToWin } from '../../src/ai/simulate';

const GAMES = 1000;

function meanShots(difficulty: Difficulty): number {
  let total = 0;
  for (let seed = 0; seed < GAMES; seed++)
    total += shotsToWin(difficulty, seed);
  return total / GAMES;
}

describe(`AI benchmark (${GAMES} seeded games each)`, () => {
  it('Hard < Medium < Easy, and Hard averages under 50 shots', () => {
    const [easy, medium, hard] = DIFFICULTIES.map(meanShots) as [
      number,
      number,
      number,
    ];
    console.info(
      `mean shots to win: easy ${easy.toFixed(1)}, medium ${medium.toFixed(1)}, hard ${hard.toFixed(1)}`,
    );
    expect(hard).toBeLessThan(medium);
    expect(medium).toBeLessThan(easy);
    expect(hard).toBeLessThan(50);
  }, 120_000);
});

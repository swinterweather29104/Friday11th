import type { PublicView } from '../game/portfolio';
import type { Rng } from '../game/rng';
import type { Coord } from '../game/types';
import { easyShot } from './easy';
import { hardShot } from './hard';
import { mediumShot } from './medium';

export type Difficulty = 'easy' | 'medium' | 'hard';

export const DIFFICULTIES: readonly Difficulty[] = ['easy', 'medium', 'hard'];

/**
 * The computer's next shot. Takes only the public view of the human's
 * portfolio, so it cannot see where properties are.
 */
export function chooseShot(
  difficulty: Difficulty,
  view: PublicView,
  rng: Rng,
): Coord {
  switch (difficulty) {
    case 'easy':
      return easyShot(view, rng);
    case 'medium':
      return mediumShot(view, rng);
    case 'hard':
      return hardShot(view, rng);
  }
}

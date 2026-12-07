import type { PublicView } from '../game/portfolio';
import { pick, type Rng } from '../game/rng';
import type { Coord } from '../game/types';
import { untargeted } from './knowledge';

/** Random untargeted cell. No follow-up on hits. */
export function easyShot(view: PublicView, rng: Rng): Coord {
  return pick(rng, untargeted(view));
}

import type { Placement } from '../../src/game/types';

/** A legal fleet, one property per even row starting at A. */
export const FLEET: readonly Placement[] = [
  {
    propertyId: 'apartment-community',
    origin: { row: 0, col: 0 },
    orientation: 'horizontal',
  },
  { propertyId: 'hoa', origin: { row: 2, col: 0 }, orientation: 'horizontal' },
  {
    propertyId: 'mixed-use-building',
    origin: { row: 4, col: 0 },
    orientation: 'horizontal',
  },
  {
    propertyId: 'townhomes',
    origin: { row: 6, col: 0 },
    orientation: 'horizontal',
  },
  {
    propertyId: 'duplex',
    origin: { row: 8, col: 0 },
    orientation: 'horizontal',
  },
];

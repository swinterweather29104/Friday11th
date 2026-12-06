export const BOARD_SIZE = 10;

export type PropertyId =
  'apartment-community' | 'hoa' | 'mixed-use-building' | 'townhomes' | 'duplex';

export interface PropertyType {
  readonly id: PropertyId;
  readonly name: string;
  readonly doors: number;
}

/** Every portfolio holds exactly these, largest first. */
export const PROPERTIES: readonly PropertyType[] = [
  { id: 'apartment-community', name: 'Apartment Community', doors: 5 },
  { id: 'hoa', name: 'HOA', doors: 4 },
  { id: 'mixed-use-building', name: 'Mixed-Use Building', doors: 3 },
  { id: 'townhomes', name: 'Townhomes', doors: 3 },
  { id: 'duplex', name: 'Duplex', doors: 2 },
];

export const TOTAL_DOORS = PROPERTIES.reduce((sum, p) => sum + p.doors, 0);

export function getProperty(id: PropertyId): PropertyType {
  const property = PROPERTIES.find((p) => p.id === id);
  if (!property) throw new Error(`Unknown property: ${id}`);
  return property;
}

/** Zero-based. Row 0 is "1", col 0 is "A". */
export interface Coord {
  readonly row: number;
  readonly col: number;
}

export type Orientation = 'horizontal' | 'vertical';

export interface Placement {
  readonly propertyId: PropertyId;
  /** Top-left door. */
  readonly origin: Coord;
  readonly orientation: Orientation;
}

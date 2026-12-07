import { BOARD_SIZE, type Coord } from './types';

export function inBounds({ row, col }: Coord): boolean {
  return (
    Number.isInteger(row) &&
    Number.isInteger(col) &&
    row >= 0 &&
    row < BOARD_SIZE &&
    col >= 0 &&
    col < BOARD_SIZE
  );
}

export function toIndex({ row, col }: Coord): number {
  return row * BOARD_SIZE + col;
}

export function fromIndex(index: number): Coord {
  return { row: Math.floor(index / BOARD_SIZE), col: index % BOARD_SIZE };
}

/** e.g. { row: 6, col: 1 } -> "B7" */
export function coordLabel({ row, col }: Coord): string {
  return `${String.fromCharCode(65 + col)}${row + 1}`;
}

/** The up-to-8 in-bounds cells surrounding a coord. */
export function neighbors8({ row, col }: Coord): Coord[] {
  const result: Coord[] = [];
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (dr === 0 && dc === 0) continue;
      const c = { row: row + dr, col: col + dc };
      if (inBounds(c)) result.push(c);
    }
  }
  return result;
}

export function allCoords(): Coord[] {
  return Array.from({ length: BOARD_SIZE * BOARD_SIZE }, (_, i) =>
    fromIndex(i),
  );
}

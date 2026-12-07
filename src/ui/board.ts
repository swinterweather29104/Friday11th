import { coordLabel, fromIndex } from '../game/coords';
import { BOARD_SIZE, type Coord } from '../game/types';
import { icon, type IconName } from './icons';

export interface CellView {
  /** Drawn in the cell so state never relies on color alone. */
  readonly icon: IconName | null;
  /** Read after the coordinate, e.g. "door won" -> "B7, door won". */
  readonly label: string;
  readonly className: string;
  /** Shown but not actionable (already targeted, game over, ...). */
  readonly disabled: boolean;
}

export interface BoardHandlers {
  onActivate?(coord: Coord): void;
  onPreview?(coord: Coord | null): void;
}

const CELL_COUNT = BOARD_SIZE * BOARD_SIZE;

/** A 10x10 grid of buttons with roving focus (arrow keys, Home, End). */
export class BoardView {
  readonly element: HTMLDivElement;
  private readonly cells: HTMLButtonElement[] = [];
  private focusIndex = 0;

  constructor(
    label: string,
    private handlers: BoardHandlers = {},
  ) {
    this.element = document.createElement('div');
    this.element.className = 'grid';
    this.element.setAttribute('role', 'group');
    this.element.setAttribute('aria-label', label);

    const header = (text: string) => {
      const span = document.createElement('span');
      span.className = 'axis';
      span.setAttribute('aria-hidden', 'true');
      span.textContent = text;
      return span;
    };

    this.element.append(header(''));
    for (let col = 0; col < BOARD_SIZE; col++) {
      this.element.append(header(String.fromCharCode(65 + col)));
    }
    for (let i = 0; i < CELL_COUNT; i++) {
      const coord = fromIndex(i);
      if (coord.col === 0) this.element.append(header(String(coord.row + 1)));
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'cell';
      button.tabIndex = i === 0 ? 0 : -1;
      button.addEventListener('click', () => {
        this.moveFocus(i, false);
        if (button.getAttribute('aria-disabled') !== 'true') {
          this.handlers.onActivate?.(coord);
        }
      });
      button.addEventListener('focus', () => {
        this.moveFocus(i, false);
        this.handlers.onPreview?.(coord);
      });
      button.addEventListener('pointerenter', () =>
        this.handlers.onPreview?.(coord),
      );
      button.addEventListener('keydown', (e) => this.onKey(e, i));
      this.cells.push(button);
      this.element.append(button);
    }
    this.element.addEventListener('pointerleave', () =>
      this.handlers.onPreview?.(null),
    );
    this.element.addEventListener('focusout', (e) => {
      if (!this.element.contains(e.relatedTarget as Node | null)) {
        this.handlers.onPreview?.(null);
      }
    });
  }

  setHandlers(handlers: BoardHandlers): void {
    this.handlers = handlers;
  }

  render(views: readonly CellView[]): void {
    views.forEach((view, i) => {
      const button = this.cells[i];
      if (!button) return;
      if ((button.dataset.icon ?? '') !== (view.icon ?? '')) {
        button.dataset.icon = view.icon ?? '';
        button.replaceChildren(...(view.icon ? [icon(view.icon)] : []));
      }
      button.className = `cell ${view.className}`.trim();
      button.setAttribute(
        'aria-label',
        `${coordLabel(fromIndex(i))}, ${view.label}`,
      );
      button.setAttribute('aria-disabled', String(view.disabled));
    });
  }

  setBusy(busy: boolean): void {
    this.element.setAttribute('aria-busy', String(busy));
  }

  focus(): void {
    this.cells[this.focusIndex]?.focus();
  }

  private moveFocus(index: number, focus: boolean): void {
    const prev = this.cells[this.focusIndex];
    const next = this.cells[index];
    if (!next) return;
    if (prev) prev.tabIndex = -1;
    next.tabIndex = 0;
    this.focusIndex = index;
    if (focus) next.focus();
  }

  private onKey(e: KeyboardEvent, index: number): void {
    const { row, col } = fromIndex(index);
    const target: Partial<Record<string, number>> = {
      ArrowUp: row > 0 ? index - BOARD_SIZE : index,
      ArrowDown: row < BOARD_SIZE - 1 ? index + BOARD_SIZE : index,
      ArrowLeft: col > 0 ? index - 1 : index,
      ArrowRight: col < BOARD_SIZE - 1 ? index + 1 : index,
      Home: index - col,
      End: index - col + BOARD_SIZE - 1,
    };
    const next = target[e.key];
    if (next === undefined) return;
    e.preventDefault();
    this.moveFocus(next, true);
  }
}

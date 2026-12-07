import { chooseShot, DIFFICULTIES, type Difficulty } from '../ai';
import { coordLabel, toIndex } from '../game/coords';
import {
  createGame,
  takeTurn,
  type GameState,
  type TurnError,
} from '../game/game';
import { checkPlacement, placementCells, randomFleet } from '../game/placement';
import {
  acquiredProperties,
  doorsWon,
  publicView,
  type Portfolio,
  type ShotOutcome,
} from '../game/portfolio';
import { createRng } from '../game/rng';
import {
  BOARD_SIZE,
  PROPERTIES,
  TOTAL_DOORS,
  getProperty,
  type Coord,
  type Orientation,
  type Placement,
  type PropertyId,
} from '../game/types';
import { BoardView, type CellView } from './board';
import { icon, type IconName } from './icons';
import { streamSeed, type Settings } from './settings';

type Phase = 'setup' | 'battle' | 'over';

const DIFFICULTY_LABEL: Record<Difficulty, string> = {
  easy: 'Easy',
  medium: 'Medium',
  hard: 'Hard',
};

const PLACEMENT_ERROR: Record<string, string> = {
  overlap: 'it would overlap another property',
  touching: 'properties can’t touch, even diagonally',
};

const TURN_ERROR: Partial<Record<TurnError, string>> = {
  'already-targeted': 'You already made an offer there. Pick another cell.',
};

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  props: Partial<HTMLElementTagNameMap[K]> = {},
  ...children: (Node | string)[]
): HTMLElementTagNameMap[K] {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}

function propertyIndex(
  placements: readonly Placement[],
): Map<number, Placement> {
  const map = new Map<number, Placement>();
  for (const p of placements) {
    for (const c of placementCells(p)) map.set(toIndex(c), p);
  }
  return map;
}

/** Icon, name, and one pip per door. */
function propertyLabel(propertyId: PropertyId): Node[] {
  const { name, doors } = getProperty(propertyId);
  const pips = el('span', { className: 'pips' });
  pips.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < doors; i++) pips.append(el('span', { className: 'pip' }));
  return [
    icon(propertyId),
    el('span', { className: 'property-name' }, `${name} (${doors})`),
    pips,
  ];
}

/** Keep the whole property on the board, anchored at the chosen cell. */
function anchoredPlacement(
  propertyId: PropertyId,
  { row, col }: Coord,
  orientation: Orientation,
): Placement {
  const max = BOARD_SIZE - getProperty(propertyId).doors;
  return {
    propertyId,
    orientation,
    origin:
      orientation === 'horizontal'
        ? { row, col: Math.min(col, max) }
        : { row: Math.min(row, max), col },
  };
}

function cellRange(p: Placement): string {
  const cells = placementCells(p);
  const first = cells[0];
  const last = cells[cells.length - 1];
  return first && last ? `${coordLabel(first)}–${coordLabel(last)}` : '';
}

export function mountApp(root: HTMLElement, settings: Settings): void {
  const streams = (seed: number) => ({
    computerFleet: createRng(streamSeed(seed, 'computer-fleet')),
    humanFleet: createRng(streamSeed(seed, 'human-fleet')),
    ai: createRng(streamSeed(seed, 'ai')),
  });
  // Each match gets its own seed, so the footer link reproduces the current one.
  const nextMatchSeed = createRng(streamSeed(settings.seed, 'next-match'));
  let matchSeed = settings.seed;
  let rng = streams(matchSeed);

  let phase: Phase = 'setup';
  let difficulty: Difficulty = 'medium';
  let placements: Placement[] = [];
  let selected: PropertyId | null = PROPERTIES[0]?.id ?? null;
  let orientation: Orientation = 'horizontal';
  let preview: Coord | null = null;
  let game: GameState | null = null;
  let busy = false;
  let lastShot: Partial<Record<'human' | 'computer', number>> = {};

  // ---- Layout ----
  const status = el('p', { className: 'status', id: 'status' });
  status.setAttribute('role', 'status');
  status.setAttribute('aria-live', 'polite');

  const difficultyRadios = DIFFICULTIES.map((d) => {
    const input = el('input', {
      type: 'radio',
      name: 'difficulty',
      value: d,
      checked: d === difficulty,
    });
    input.addEventListener('change', () => {
      difficulty = d;
    });
    return el('label', { className: 'choice' }, input, DIFFICULTY_LABEL[d]);
  });
  const difficultyField = el(
    'fieldset',
    { className: 'difficulty' },
    el('legend', {}, 'Opponent'),
    ...difficultyRadios,
  );

  const propertyButtons = new Map<PropertyId, HTMLButtonElement>();
  const propertyList = el('div', { className: 'property-list' });
  propertyList.setAttribute('role', 'group');
  propertyList.setAttribute('aria-label', 'Properties to place');
  for (const p of PROPERTIES) {
    const button = el('button', { type: 'button', className: 'property' });
    button.addEventListener('click', () => selectProperty(p.id));
    propertyButtons.set(p.id, button);
    propertyList.append(button);
  }

  const rotateButton = el('button', { type: 'button' });
  rotateButton.addEventListener('click', rotate);
  const randomizeButton = el('button', { type: 'button' }, 'Randomize');
  randomizeButton.addEventListener('click', randomize);
  const clearButton = el('button', { type: 'button' }, 'Clear');
  clearButton.addEventListener('click', clear);
  const startButton = el(
    'button',
    { type: 'button', className: 'primary' },
    'Start game',
  );
  startButton.addEventListener('click', start);

  const ownBoard = new BoardView('Your portfolio');
  const theirBoard = new BoardView('Their portfolio', {
    onActivate: fire,
  });

  const setupBoardSlot = el('div', { className: 'board-slot' });
  const setup = el(
    'section',
    { className: 'setup' },
    el('h2', {}, 'Set up your portfolio'),
    difficultyField,
    el(
      'p',
      { className: 'hint' },
      'Pick a property, then tap where it should start. Tap a placed property to move it.',
    ),
    propertyList,
    el(
      'div',
      { className: 'actions' },
      rotateButton,
      randomizeButton,
      clearButton,
    ),
    setupBoardSlot,
    startButton,
  );

  const score = el('p', { className: 'score' });
  const theirList = el('ul', { className: 'acquired-list' });
  const ownList = el('ul', { className: 'acquired-list' });
  const battleBoardSlot = el('div', { className: 'board-slot' });
  const playAgainButton = el(
    'button',
    { type: 'button', className: 'primary' },
    'Play again',
  );
  playAgainButton.addEventListener('click', playAgain);

  const closingVerdict = el('p', { className: 'closing-verdict' });
  const closingBody = el('tbody');
  const columnHead = (text: string) => {
    const th = el('th', {}, text);
    th.scope = 'col';
    return th;
  };
  const closing = el(
    'section',
    { className: 'closing' },
    el('h2', {}, 'Closing statement'),
    closingVerdict,
    el(
      'table',
      {},
      el(
        'thead',
        {},
        el(
          'tr',
          {},
          el('td'),
          columnHead('Your company'),
          columnHead('Their company'),
        ),
      ),
      closingBody,
    ),
  );

  const battle = el(
    'section',
    { className: 'battle' },
    score,
    closing,
    el(
      'div',
      { className: 'boards' },
      el(
        'section',
        { className: 'board-panel' },
        el('h2', {}, 'Their portfolio'),
        el('div', { className: 'board-slot' }, theirBoard.element),
        theirList,
      ),
      el(
        'section',
        { className: 'board-panel' },
        el('h2', {}, 'Your portfolio'),
        battleBoardSlot,
        ownList,
      ),
    ),
    playAgainButton,
  );

  const seedLink = el('a');
  root.replaceChildren(
    el(
      'main',
      { className: 'shell' },
      el(
        'header',
        { className: 'masthead' },
        el('h1', {}, 'Door Wars'),
        el(
          'p',
          { className: 'tagline' },
          'Two rival property management companies. Win every door in their portfolio before they win yours.',
        ),
      ),
      status,
      setup,
      battle,
      el('footer', {}, 'Game seed: ', seedLink),
    ),
  );

  document.addEventListener('keydown', (e) => {
    if (phase !== 'setup' || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'r' || e.key === 'R') rotate();
  });

  // ---- Setup ----
  function announce(...lines: string[]) {
    status.textContent = lines.join(' ');
  }

  function nextUnplaced(): PropertyId | null {
    const placed = new Set(placements.map((p) => p.propertyId));
    return PROPERTIES.find((p) => !placed.has(p.id))?.id ?? null;
  }

  function pickUp(propertyId: PropertyId) {
    const placement = placements.find((p) => p.propertyId === propertyId);
    if (placement) orientation = placement.orientation;
    placements = placements.filter((p) => p.propertyId !== propertyId);
    selected = propertyId;
  }

  function selectProperty(propertyId: PropertyId) {
    const name = getProperty(propertyId).name;
    if (placements.some((p) => p.propertyId === propertyId)) {
      pickUp(propertyId);
      announce(`Picked up the ${name}. Choose where to place it.`);
    } else {
      selected = propertyId;
      announce(`${name} selected. Choose where to place it.`);
    }
    render();
  }

  function placeAt(coord: Coord) {
    const occupant = propertyIndex(placements).get(toIndex(coord));
    if (occupant) {
      selectProperty(occupant.propertyId);
      return;
    }
    if (!selected) {
      announce(
        'All properties are placed. Start the game, or tap one to move it.',
      );
      return;
    }
    const candidate = anchoredPlacement(selected, coord, orientation);
    const name = getProperty(selected).name;
    const error = checkPlacement(placements, candidate);
    if (error) {
      announce(
        `Can’t place the ${name} there: ${PLACEMENT_ERROR[error] ?? error}.`,
      );
      return;
    }
    placements = [...placements, candidate];
    selected = nextUnplaced();
    announce(
      `Placed the ${name} at ${cellRange(candidate)}.`,
      selected
        ? `Next: ${getProperty(selected).name}.`
        : 'All properties placed. Start when ready.',
    );
    render();
  }

  function rotate() {
    orientation = orientation === 'horizontal' ? 'vertical' : 'horizontal';
    announce(`Placing ${orientation}ly.`);
    render();
  }

  function randomize() {
    placements = randomFleet(rng.humanFleet);
    selected = null;
    announce('Properties placed at random. Start when ready.');
    render();
  }

  function clear() {
    placements = [];
    selected = nextUnplaced();
    announce('Portfolio cleared.');
    render();
  }

  function start() {
    if (nextUnplaced()) return;
    game = createGame(placements, randomFleet(rng.computerFleet));
    phase = 'battle';
    lastShot = {};
    preview = null;
    announce(
      `Game on against a ${DIFFICULTY_LABEL[difficulty]} opponent. Your move: pick a cell in their portfolio.`,
    );
    render();
    theirBoard.focus();
  }

  function playAgain() {
    matchSeed = Math.floor(nextMatchSeed() * 0x100000000);
    rng = streams(matchSeed);
    phase = 'setup';
    game = null;
    busy = false;
    selected = nextUnplaced();
    announce('Set up your portfolio for a new game.');
    render();
    startButton.focus();
  }

  // ---- Battle ----
  function describe(
    outcome: ShotOutcome,
    coord: Coord,
    shooter: 'human' | 'computer',
  ): string {
    const where = coordLabel(coord);
    const prefix = shooter === 'human' ? `${where}:` : `They took ${where}:`;
    if (outcome.kind === 'vacant') return `${prefix} vacant lot.`;
    if (!outcome.acquired) return `${prefix} door won!`;
    const name = getProperty(outcome.acquired).name;
    return shooter === 'human'
      ? `${prefix} door won! You acquired their ${name}!`
      : `${prefix} door won. They acquired your ${name}.`;
  }

  function fire(coord: Coord) {
    if (phase !== 'battle' || busy || !game) return;
    const result = takeTurn(game, 'human', coord);
    if (!result.ok) {
      const message = TURN_ERROR[result.error];
      if (message) announce(message);
      return;
    }
    game = result.game;
    lastShot.human = toIndex(coord);
    const yours = describe(result.outcome, coord, 'human');
    if (game.winner) {
      finish(yours);
      return;
    }
    busy = true;
    announce(yours, 'They’re choosing a target…');
    render();
    window.setTimeout(() => computerTurn(yours), settings.delayMs);
  }

  function computerTurn(yours: string) {
    if (!game) return;
    const shot = chooseShot(
      difficulty,
      publicView(game.portfolios.human),
      rng.ai,
    );
    const result = takeTurn(game, 'computer', shot);
    if (!result.ok) throw new Error(`Computer shot rejected: ${result.error}`);
    game = result.game;
    lastShot.computer = toIndex(shot);
    busy = false;
    const theirs = describe(result.outcome, shot, 'computer');
    if (game.winner) {
      finish(yours, theirs);
      return;
    }
    announce(yours, theirs, 'Your move.');
    render();
  }

  function finish(...lines: string[]) {
    phase = 'over';
    busy = false;
    announce(
      ...lines,
      game?.winner === 'human'
        ? 'You won every door! Their portfolio is yours.'
        : 'They won every door. Their company takes your portfolio.',
    );
    render();
    playAgainButton.focus();
  }

  // ---- Rendering ----
  function previewCells(): { cells: Set<number>; valid: boolean } {
    if (phase !== 'setup' || !preview || !selected) {
      return { cells: new Set(), valid: true };
    }
    if (propertyIndex(placements).has(toIndex(preview))) {
      return { cells: new Set(), valid: true };
    }
    const candidate = anchoredPlacement(selected, preview, orientation);
    return {
      cells: new Set(placementCells(candidate).map(toIndex)),
      valid: checkPlacement(placements, candidate) === null,
    };
  }

  function ownCells(portfolio: Portfolio | null): CellView[] {
    const doors = propertyIndex(placements);
    const { cells: previewed, valid } = previewCells();
    const acquired = new Set(
      portfolio
        ? acquiredProperties(portfolio).flatMap((a) => a.cells.map(toIndex))
        : [],
    );
    return Array.from({ length: BOARD_SIZE * BOARD_SIZE }, (_, i) => {
      const door = doors.get(i);
      const state = portfolio?.cells[i] ?? 'unknown';
      const classes: string[] = [];
      let cellIcon: IconName | null = null;
      let label = 'empty';
      if (door) {
        classes.push('door');
        cellIcon = door.propertyId;
        label = getProperty(door.propertyId).name;
        if (selected === door.propertyId) classes.push('selected');
      }
      if (state === 'vacant') {
        classes.push('vacant');
        cellIcon = 'vacant';
        label = 'vacant lot';
      } else if (state === 'door-won' && door) {
        const isAcquired = acquired.has(i);
        classes.push(isAcquired ? 'acquired' : 'won');
        cellIcon = isAcquired ? 'acquired' : 'key';
        label += isAcquired ? ', acquired by them' : ', door won by them';
      }
      if (previewed.has(i)) classes.push(valid ? 'preview' : 'preview-invalid');
      if (phase !== 'setup' && lastShot.computer === i) classes.push('last');
      return {
        icon: cellIcon,
        label,
        className: classes.join(' '),
        disabled: phase !== 'setup',
      };
    });
  }

  function theirCells(portfolio: Portfolio): CellView[] {
    const acquired = new Map<number, PropertyId>();
    for (const a of acquiredProperties(portfolio)) {
      for (const c of a.cells) acquired.set(toIndex(c), a.propertyId);
    }
    const hidden =
      phase === 'over' ? propertyIndex(portfolio.placements) : null;
    return portfolio.cells.map((state, i) => {
      const classes: string[] = [];
      let cellIcon: IconName | null = null;
      let label = 'not yet targeted';
      const acquiredId = acquired.get(i);
      if (state === 'vacant') {
        classes.push('vacant');
        cellIcon = 'vacant';
        label = 'vacant lot';
      } else if (acquiredId) {
        classes.push('acquired');
        cellIcon = 'acquired';
        label = `door won, ${getProperty(acquiredId).name} acquired`;
      } else if (state === 'door-won') {
        classes.push('won');
        cellIcon = 'key';
        label = 'door won';
      } else if (hidden?.has(i)) {
        const id = hidden.get(i)?.propertyId ?? 'duplex';
        const name = getProperty(id).name;
        cellIcon = id;
        classes.push('door', 'revealed');
        label = `${name}, not won`;
      }
      if (lastShot.human === i) classes.push('last');
      return {
        icon: cellIcon,
        label,
        className: classes.join(' '),
        disabled: phase !== 'battle' || state !== 'unknown',
      };
    });
  }

  function propertyStatus(
    list: HTMLUListElement,
    portfolio: Portfolio,
    owner: 'their' | 'your',
  ) {
    const acquired = new Set(
      acquiredProperties(portfolio).map((a) => a.propertyId),
    );
    // Safari drops list semantics when list-style is none.
    list.setAttribute('role', 'list');
    list.setAttribute(
      'aria-label',
      `${owner === 'their' ? 'Their' : 'Your'} properties`,
    );
    list.replaceChildren(
      ...PROPERTIES.map((p) =>
        el(
          'li',
          { className: acquired.has(p.id) ? 'is-acquired' : '' },
          ...propertyLabel(p.id),
          ...(acquired.has(p.id)
            ? [el('span', { className: 'stamp' }, 'acquired')]
            : []),
        ),
      ),
    );
  }

  function renderClosing(human: Portfolio, computer: Portfolio) {
    const offers = (p: Portfolio) =>
      p.cells.filter((c) => c !== 'unknown').length;
    const rows: [string, string, string][] = [
      [
        'Doors won',
        `${doorsWon(computer)} of ${TOTAL_DOORS}`,
        `${doorsWon(human)} of ${TOTAL_DOORS}`,
      ],
      [
        'Properties acquired',
        `${acquiredProperties(computer).length} of ${PROPERTIES.length}`,
        `${acquiredProperties(human).length} of ${PROPERTIES.length}`,
      ],
      ['Offers made', String(offers(computer)), String(offers(human))],
    ];
    closingVerdict.textContent =
      game?.winner === 'human'
        ? 'Deal closed. Their whole portfolio is under your management.'
        : 'Deal closed. Your portfolio is under their management.';
    closingBody.replaceChildren(
      ...rows.map(([label, you, them]) => {
        const head = el('th', {}, label);
        head.scope = 'row';
        return el('tr', {}, head, el('td', {}, you), el('td', {}, them));
      }),
    );
  }

  function render() {
    seedLink.href = `?seed=${matchSeed}`;
    seedLink.textContent = String(matchSeed);
    setup.hidden = phase !== 'setup';
    battle.hidden = phase === 'setup';
    playAgainButton.hidden = phase !== 'over';

    const slot = phase === 'setup' ? setupBoardSlot : battleBoardSlot;
    if (ownBoard.element.parentElement !== slot) slot.append(ownBoard.element);

    if (phase === 'setup') {
      ownBoard.setHandlers({
        onActivate: placeAt,
        onPreview: (c) => {
          preview = c;
          ownBoard.render(ownCells(null));
        },
      });
      const placed = new Set(placements.map((p) => p.propertyId));
      for (const p of PROPERTIES) {
        const button = propertyButtons.get(p.id);
        if (!button) continue;
        button.replaceChildren(
          ...propertyLabel(p.id),
          ...(placed.has(p.id)
            ? [el('span', { className: 'stamp' }, 'placed')]
            : []),
        );
        button.setAttribute('aria-pressed', String(selected === p.id));
        button.classList.toggle('placed', placed.has(p.id));
      }
      rotateButton.textContent = `Rotate (${orientation})`;
      startButton.disabled = nextUnplaced() !== null;
      ownBoard.render(ownCells(null));
      return;
    }

    if (!game) return;
    ownBoard.setHandlers({});
    const human = game.portfolios.human;
    const computer = game.portfolios.computer;
    score.textContent = `Opponent: ${DIFFICULTY_LABEL[difficulty]} · Doors won — You: ${doorsWon(computer)}/${TOTAL_DOORS} · Them: ${doorsWon(human)}/${TOTAL_DOORS}`;
    closing.hidden = phase !== 'over';
    if (phase === 'over') renderClosing(human, computer);
    theirBoard.setBusy(busy);
    theirBoard.render(theirCells(computer));
    ownBoard.render(ownCells(human));
    propertyStatus(theirList, computer, 'their');
    propertyStatus(ownList, human, 'your');
  }

  announce('Place your five properties, or press Randomize.');
  render();
}

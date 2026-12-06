import type { Page } from '@playwright/test';
import { coordLabel, allCoords, toIndex } from '../../src/game/coords';
import { placementCells, randomFleet } from '../../src/game/placement';
import { createRng } from '../../src/game/rng';
import { streamSeed } from '../../src/ui/settings';
import { expect, test } from './fixtures';

const SEED = 42;

/** The computer's first-game fleet for a seed, derived the same way the app does. */
function computerDoors(seed: number): string[] {
  const fleet = randomFleet(createRng(streamSeed(seed, 'computer-fleet')));
  return fleet.flatMap(placementCells).map(coordLabel);
}

function computerVacantLots(seed: number): string[] {
  const doors = new Set(
    randomFleet(createRng(streamSeed(seed, 'computer-fleet')))
      .flatMap(placementCells)
      .map(toIndex),
  );
  return allCoords()
    .filter((c) => !doors.has(toIndex(c)))
    .map(coordLabel);
}

const yours = (page: Page) =>
  page.getByRole('group', { name: 'Your portfolio' });
const theirs = (page: Page) =>
  page.getByRole('group', { name: 'Their portfolio' });
const cell = (board: ReturnType<typeof yours>, label: string) =>
  board.getByRole('button', { name: new RegExp(`^${label},`) });
const status = (page: Page) => page.getByRole('status');

async function startRandomGame(page: Page, difficulty = 'Medium') {
  await page.goto(`./?seed=${SEED}&delay=0`);
  await page.getByRole('radio', { name: difficulty }).check();
  await page.getByRole('button', { name: 'Randomize' }).click();
  await page.getByRole('button', { name: 'Start game' }).click();
  await expect(status(page)).toContainText('Game on');
}

async function fireAt(page: Page, label: string) {
  await cell(theirs(page), label).click();
  await expect(theirs(page)).toHaveAttribute('aria-busy', 'false');
}

test('places properties manually, with rotate and moving a property', async ({
  page,
}) => {
  await page.goto(`./?seed=${SEED}`);
  const start = page.getByRole('button', { name: 'Start game' });
  await expect(start).toBeDisabled();

  // Apartment Community is selected first; tapping A1 places A1-E1.
  await cell(yours(page), 'A1').click();
  await expect(cell(yours(page), 'E1')).toHaveAccessibleName(
    'E1, Apartment Community',
  );

  // HOA next to it is rejected by the no-touch rule.
  await cell(yours(page), 'A2').click();
  await expect(status(page)).toContainText('can’t touch');

  await page.getByRole('button', { name: /^Rotate/ }).click();
  await cell(yours(page), 'A3').click(); // HOA, A3-A6
  await expect(cell(yours(page), 'A6')).toHaveAccessibleName('A6, HOA');

  await page.keyboard.press('r'); // back to horizontal
  await cell(yours(page), 'C3').click(); // Mixed-Use, C3-E3
  await cell(yours(page), 'C5').click(); // Townhomes, C5-E5
  await expect(start).toBeDisabled();
  await cell(yours(page), 'J10').click(); // Duplex, anchored to I10-J10
  await expect(cell(yours(page), 'I10')).toHaveAccessibleName('I10, Duplex');
  await expect(start).toBeEnabled();

  // Tapping a placed property picks it up to move it.
  await cell(yours(page), 'D5').click();
  await expect(cell(yours(page), 'D5')).toHaveAccessibleName('D5, empty');
  await expect(start).toBeDisabled();
  await cell(yours(page), 'G8').click();
  await expect(cell(yours(page), 'G8')).toHaveAccessibleName('G8, Townhomes');

  await start.click();
  await expect(theirs(page)).toBeVisible();
  await expect(cell(yours(page), 'A1')).toHaveAccessibleName(
    'A1, Apartment Community',
  );
});

test('Randomize places a full portfolio', async ({ page }) => {
  await page.goto(`./?seed=${SEED}`);
  await page.getByRole('button', { name: 'Randomize' }).click();
  await expect(page.getByRole('button', { name: 'Start game' })).toBeEnabled();
  const doors = yours(page).getByRole('button', {
    name: /, (Apartment Community|HOA|Mixed-Use Building|Townhomes|Duplex)$/,
  });
  await expect(doors).toHaveCount(17);
});

test('ignores a repeat offer on the same cell', async ({ page }) => {
  await startRandomGame(page);
  const target = computerVacantLots(SEED)[0] ?? 'A1';
  await fireAt(page, target);
  const targeted = cell(theirs(page), target);
  await expect(targeted).toHaveAccessibleName(`${target}, vacant lot`);
  await expect(targeted).toHaveAttribute('aria-disabled', 'true');

  const before = await status(page).textContent();
  await targeted.click({ force: true });
  await expect(status(page)).toHaveText(before ?? '');
  await expect(page.getByText('You: 0/17 · Them:')).toBeVisible();
});

test('plays a full seeded game to a win, then plays again', async ({
  page,
}) => {
  await startRandomGame(page, 'Hard');
  const doors = computerDoors(SEED);
  for (const label of doors) await fireAt(page, label);

  await expect(status(page)).toContainText('You won every door!');
  await expect(page.getByText('You: 17/17')).toBeVisible();
  await expect(
    page.getByRole('list', { name: 'Their properties' }).getByRole('listitem'),
  ).toHaveText(Array(5).fill(/acquired/));

  const seedLink = page.getByRole('link', { name: String(SEED) });
  await expect(seedLink).toHaveAttribute('href', `?seed=${SEED}`);
  await page.getByRole('button', { name: 'Play again' }).click();
  // The rematch has its own seed, so the footer link reproduces it.
  await expect(seedLink).toHaveCount(0);
  await expect(
    page.getByRole('heading', { name: 'Set up your portfolio' }),
  ).toBeVisible();
  await expect(page.getByRole('button', { name: 'Start game' })).toBeEnabled();
  await page.getByRole('button', { name: 'Start game' }).click();
  await expect(page.getByText('You: 0/17 · Them: 0/17')).toBeVisible();
});

test('plays a full seeded game to a loss', async ({ page }) => {
  await startRandomGame(page, 'Hard');
  for (const label of computerVacantLots(SEED)) {
    await fireAt(page, label);
    if ((await status(page).textContent())?.includes('won every door')) break;
  }
  await expect(status(page)).toContainText('They won every door.');
  await expect(page.getByText('Them: 17/17')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Play again' })).toBeVisible();
  // Their unwon doors are revealed at the end.
  const firstDoor = computerDoors(SEED)[0] ?? 'A1';
  await expect(cell(theirs(page), firstDoor)).toHaveAccessibleName(
    /, not won$/,
  );
});

test('plays by keyboard', async ({ page }) => {
  await page.goto(`./?seed=${SEED}&delay=0`);
  await page.getByRole('button', { name: 'Randomize' }).focus();
  await page.keyboard.press('Enter');
  await page.getByRole('button', { name: 'Start game' }).focus();
  await page.keyboard.press('Enter');

  // Focus lands on their portfolio; arrows move, Enter fires.
  await expect(cell(theirs(page), 'A1')).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowDown');
  await expect(cell(theirs(page), 'B2')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(cell(theirs(page), 'B2')).toHaveAccessibleName(
    /^B2, (vacant lot|door won)/,
  );
  await expect(status(page)).toContainText('They took');
});

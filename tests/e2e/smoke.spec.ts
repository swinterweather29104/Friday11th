import { test, expect } from './fixtures';

test('loads the app shell', async ({ page }) => {
  await page.goto('./');
  await expect(page).toHaveTitle('Door Wars');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Door Wars');
});

test('has no horizontal scroll', async ({ page }) => {
  await page.goto('./');
  const overflow = await page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});

test('has no horizontal scroll at 360px wide', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto('./');
  const overflow = await page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});

test('has no horizontal scroll at 360px wide during a game', async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto('./?seed=1&delay=0');
  await page.getByRole('button', { name: 'Randomize' }).click();
  await page.getByRole('button', { name: 'Start game' }).click();
  await page
    .getByRole('group', { name: 'Their portfolio' })
    .getByRole('button', { name: /^J10,/ })
    .click();
  const overflow = await page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});

test('serves its own tab icon', async ({ page }) => {
  await page.goto('./');
  const href = await page.locator('link[rel="icon"]').getAttribute('href');
  expect(href).toBeTruthy();
  const response = await page.request.get(new URL(href ?? '', page.url()).href);
  expect(response.status()).toBe(200);
  expect(response.headers()['content-type']).toContain('image/svg+xml');
});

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

import { test as base, expect } from '@playwright/test';

export const test = base.extend<{ failOnConsoleErrors: undefined }>({
  failOnConsoleErrors: [
    async ({ page }, use) => {
      const errors: string[] = [];
      page.on('console', (msg) => {
        if (msg.type() === 'error') errors.push(msg.text());
      });
      page.on('pageerror', (err) => errors.push(err.message));
      page.on('response', (res) => {
        if (res.status() >= 400) errors.push(`${res.status()} ${res.url()}`);
      });
      page.on('requestfailed', (req) => errors.push(`failed ${req.url()}`));
      await use(undefined);
      expect(errors, 'console errors and failed requests during test').toEqual(
        [],
      );
    },
    { auto: true },
  ],
});

export { expect };

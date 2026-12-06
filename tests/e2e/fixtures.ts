import { test as base, expect } from '@playwright/test';

export const test = base.extend<{ failOnConsoleErrors: undefined }>({
  failOnConsoleErrors: [
    async ({ page }, use) => {
      const errors: string[] = [];
      page.on('console', (msg) => {
        if (msg.type() === 'error') errors.push(msg.text());
      });
      page.on('pageerror', (err) => errors.push(err.message));
      await use(undefined);
      expect(errors, 'console errors during test').toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };

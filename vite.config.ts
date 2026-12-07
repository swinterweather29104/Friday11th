import { defineConfig } from 'vitest/config';

export default defineConfig({
  base: '/Friday11th/',
  test: {
    include: ['tests/unit/**/*.test.ts'],
    passWithNoTests: true,
  },
});

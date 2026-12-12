import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // Golden tests compute whole years of panchang for several cities.
    testTimeout: 180_000,
  },
});

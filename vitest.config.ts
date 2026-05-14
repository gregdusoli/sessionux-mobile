import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    include: ['src/**/*.test.ts', '*.test.ts'],
    coverage: {
      provider: 'v8',
      thresholds: {
        statements: 20,
        branches: 10,
        functions: 30,
        lines: 20,
      },
    },
  },
});

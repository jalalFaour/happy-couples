import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/**/*.test.js'],
    hookTimeout: 180000,
    testTimeout: 60000,
    pool: 'forks',
    poolOptions: { forks: { singleFork: true } }
  }
});

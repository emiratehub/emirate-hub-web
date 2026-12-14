import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/int/**/*.spec.ts'],
    // Signing in is slow on purpose (password hashing), and GitHub's machines are slower still.
    testTimeout: 30_000,
    hookTimeout: 30_000,
  },
})

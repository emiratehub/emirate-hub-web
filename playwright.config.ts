import { defineConfig, devices } from '@playwright/test'

import { withE2eDirs } from './tests/e2e/dirs'

// ADR-0026 W9: browser tests against the built site and the made-up content (`npm run e2e:seed`).
const PORT = Number(process.env.E2E_PORT ?? 3020)

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 60_000,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['github']] : 'list',
  use: { baseURL: `http://localhost:${PORT}`, ...devices['Desktop Chrome'] },
  webServer: {
    command: `npx next start -p ${PORT}`,
    // #205: its own saved copy and pictures, never the practice site's.
    env: withE2eDirs({ ...process.env }) as Record<string, string>,
    url: `http://localhost:${PORT}/robots.txt`,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
})

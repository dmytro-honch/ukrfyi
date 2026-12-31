import { defineConfig } from '@playwright/test'

// The tests build the site from their own events in `tests/browser/events`, so that content can change freely.
// They load the real base map, so they need the network.
export default defineConfig({
  testDir: 'tests/browser',
  fullyParallel: true,
  workers: process.env.CI ? 2 : 4,
  retries: process.env.CI ? 1 : 0,
  // CI draws the map without a graphics card, so the first drawing can take longer than the default 5 seconds.
  timeout: 60_000,
  expect: { timeout: 20_000 },
  forbidOnly: !!process.env.CI,
  use: {
    baseURL: 'http://localhost:4173',
    channel: 'chrome',
    launchOptions: { args: ['--enable-unsafe-swiftshader'] },
    trace: 'retain-on-failure',
  },
  webServer: {
    command:
      'npm run build -- --outDir dist-test && npm run preview -- --outDir dist-test --port 4173 --strictPort',
    env: { EVENTS_DIR: 'tests/browser/events' },
    url: 'http://localhost:4173/uk/',
  },
})

import { defineConfig, devices } from '@playwright/test'

const baseURL = process.env.UI_BASE_URL || process.env.BASE_URL || 'http://127.0.0.1:5173'

// The evaluator starts the UI and API itself, so there is deliberately no `webServer` block.
export default defineConfig({
  testDir: './tests',
  // Tests share one database and change stock, so run them one at a time for repeatable results.
  workers: 1,
  fullyParallel: false,
  retries: 0,
  timeout: 30_000,
  reporter: [
    ['list'],
    ['json', { outputFile: process.env.PLAYWRIGHT_JSON_OUTPUT_FILE || 'test-results/results.json' }],
  ],
  use: {
    baseURL,
    trace: 'retain-on-failure',
    // Answer the cookie notice up front so it never covers a control under test.
    // tests/landing.spec.ts starts without it to test the notice itself.
    storageState: {
      cookies: [{ name: 'wms_consent', value: 'no', domain: new URL(baseURL).hostname, path: '/', expires: -1, httpOnly: false, secure: false, sameSite: 'Lax' }],
      origins: [],
    },
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
})

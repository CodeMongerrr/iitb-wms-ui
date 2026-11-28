import { defineConfig, devices } from '@playwright/test'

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
    baseURL: process.env.UI_BASE_URL || process.env.BASE_URL || 'http://127.0.0.1:5173',
    trace: 'retain-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
})

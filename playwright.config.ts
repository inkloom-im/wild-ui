import { defineConfig } from '@playwright/test';
export default defineConfig({
  outputDir:'test-results/browser',
  testDir: './test/browser',
  use: { baseURL: process.env.WILD_BROWSER_URL || 'http://127.0.0.1:4177', trace: 'retain-on-failure', launchOptions: { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE } },
  globalSetup: './test/visual/start.mjs',
});

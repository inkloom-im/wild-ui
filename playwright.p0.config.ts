import { defineConfig } from '@playwright/test';

process.env.WILD_P0_ROUTE_FIXTURE = '1';

export default defineConfig({
  testDir: './test/browser',
  testMatch: 'p0-site-redesign.spec.ts',
  outputDir: 'test-results/p0-browser',
  use: {
    baseURL: 'http://wild.test',
    trace: 'retain-on-failure',
    launchOptions: { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe' },
  },
});

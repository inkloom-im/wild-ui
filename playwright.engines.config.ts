import { defineConfig } from '@playwright/test';

export default defineConfig({
  outputDir:'test-results/engines',
  testDir: './test/browser',
  testMatch: ['**/composer.spec.ts', '**/diff-view.spec.ts', '**/editing-guards.spec.ts', '**/applications.spec.ts', '**/release.spec.ts', '**/studio.spec.ts', '**/next.spec.ts', '**/system.spec.ts', '**/experience.spec.ts','**/production13.spec.ts','**/platform.spec.ts', '**/site-appearance.spec.ts','**/site-spacing.spec.ts'],
  globalSetup: './test/visual/start.mjs',
  use: { baseURL: process.env.WILD_VISUAL_URL || 'http://127.0.0.1:4179', trace: 'retain-on-failure' },
  projects: [
    { name: 'Chrome', use: { browserName: 'chromium', launchOptions: { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE } } },
    { name: 'Firefox', use: { browserName: 'firefox' } },
    { name: 'WebKit', use: { browserName: 'webkit' } },
  ],
});

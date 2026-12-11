import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: './test/browser',
  use: { baseURL: 'http://127.0.0.1:4177', trace: 'retain-on-failure', launchOptions: { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE } },
  webServer: { command: 'node ./node_modules/vite/bin/vite.js preview --outDir site-dist --host 127.0.0.1 --port 4177 --strictPort', port: 4177, reuseExistingServer: false },
});

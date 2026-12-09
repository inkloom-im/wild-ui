import { defineConfig } from 'vitest/config';
export default defineConfig({
  base: './',
  esbuild: { jsx: 'automatic' },
  test: { environment: 'jsdom', include: ['test/**/*.test.tsx'] },
});

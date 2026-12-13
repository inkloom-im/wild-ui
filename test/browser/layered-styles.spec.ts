import { readFileSync } from 'node:fs';
import { test, expect } from '@playwright/test';

const dist = (name: string) => readFileSync(new URL('../../dist/' + name, import.meta.url), 'utf8');
const order = '@layer theme, base, wild-ui, components, utilities;';
const utility = '@layer utilities { .p-custom { padding: 2px; } }';
const markup = '<div data-rw-theme="light" data-rw-wildness="standard"><button class="rw-button p-custom">Save</button></div>';

test('opt-in layers preserve base styling and let utilities override padding', async ({ page }) => {
  const styles = dist('styles.layered.css');
  expect(styles).not.toMatch(/@import\b/);
  await page.setContent('<style>' + order + utility + styles + '</style>' + markup);
  const button = page.getByRole('button', { name: 'Save' });
  await expect(button).toHaveCSS('padding', '2px');
  await expect(button).toHaveCSS('border-top-width', '1px');
});

test('the legacy entry retains unlayered precedence', async ({ page }) => {
  const tokens = dist('tokens.css');
  const legacy = dist('styles.css').replace(/^@import[^\n]+\n/, '');
  await page.setContent('<style>' + order + utility + tokens + legacy + '</style>' + markup);
  await expect(page.getByRole('button', { name: 'Save' })).toHaveCSS('padding', '8px 16px');
});

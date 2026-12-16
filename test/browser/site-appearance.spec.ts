import { expect, test } from '@playwright/test';

test('docs preferences carry through site navigation, editing, and both playgrounds', async ({ page }) => {
  await page.goto('/docs/installation');
  const shell = page.locator('.ds-site > [data-rw-theme]');
  const mark = page.locator('.site-brand-mark');
  await expect(mark).toHaveCSS('box-shadow', 'none');
  await page.getByRole('switch', { name: '暗色' }).press('Space');
  await page.getByRole('combobox', { name: '视觉强度' }).click();
  await page.getByRole('option', { name: '标准', exact: true }).click();

  for (const path of ['/docs/components', '/docs/components/slider', '/#/patterns/2.1',
    '/#/patterns/model-admin', '/#/patterns/ai-workbench', '/#/patterns/production-foundations', '/#/patterns/playground']) {
    await page.goto(path);
    await expect(shell).toHaveAttribute('data-rw-theme', 'dark');
    await expect(shell).toHaveAttribute('data-rw-wildness', 'standard');
    await expect(mark).toHaveCSS('box-shadow', 'none');
  }

  const live = page.locator('.lab-pair section > [data-rw-theme]');
  await expect(live).toHaveAttribute('data-rw-wildness', 'standard');
  await expect(live).toHaveAttribute('data-rw-theme', 'dark');
  await page.getByRole('switch', { name: '暗色' }).press('Space');
  await expect(live).toHaveAttribute('data-rw-theme', 'light');
  await expect(shell).toHaveAttribute('data-rw-theme', 'light');
  await page.getByRole('button', { name: '组件目录', exact: true }).click();
  const specimen = page.locator('[data-component="button"]');
  await expect(specimen.locator('xpath=ancestor::*[@data-rw-theme][1]')).toHaveAttribute('data-rw-wildness', 'standard');
  await expect(specimen.getByRole('button', { name: 'View Code' })).toBeEnabled();
});

test('editing panels and admin tables share the paper roles without overflowing a phone', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#/patterns/2.1');
  const panel = page.locator('.ed-panel').first();
  await expect(panel).toBeVisible();
  await expect(panel).toHaveCSS('border-top-width', '1px');
  await expect(panel).toHaveCSS('border-top-left-radius', '4px');
  await expect(panel).not.toHaveCSS('box-shadow', /[46]px [46]px/);
  const key = page.getByRole('button', { name: '编辑草稿' });
  await key.click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(key).toBeFocused();
  for (const suffix of ['', '/virtual', '/pagination']) {
    await page.goto('/#/patterns/model-admin'+suffix);
    await expect(page.locator('.model-admin-filters')).toBeVisible();
    await expect(page.getByRole('textbox', { name: '筛选模型' })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  }
});

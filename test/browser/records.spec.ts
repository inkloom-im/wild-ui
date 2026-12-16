import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test('preset actions validate fields, restore focus, and announce deletion', async ({ page }) => {
  await page.goto('/#/patterns/records');
  const field = page.getByRole('textbox', { name: '预设名称' });
  const add = page.getByRole('button', { name: '添加预设' });
  await add.click();
  await expect(field).toBeFocused();
  await expect(field).toHaveAttribute('aria-invalid', 'true');
  await expect(field).toHaveAccessibleDescription('例如：导出周报素材 请输入预设名称。');
  await field.fill('独立验收预设');
  await add.click();
  await expect(page.getByText('已添加预设', { exact: true })).toBeVisible();

  const trigger = page.getByRole('button', { name: '更多操作：独立验收预设' });
  await page.getByText('暗色', { exact: true }).click();
  await page.locator('[data-rw-theme]').evaluate(node => (node as HTMLElement).style.setProperty('--rw-indicator-ink', '#a8b1f3'));
  await trigger.press('ArrowDown');
  await expect(page.getByRole('menu')).toBeVisible();
  await expect(page.locator('[data-rw-overlays]').getByRole('menu')).toBeVisible();
  await page.keyboard.press('Enter');
  const dialog = page.getByRole('dialog', { name: '删除预设？' });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('button', { name: '取消' })).toBeFocused();
  await expect(dialog).toHaveCSS('border-top-width', '2px');
  await expect(dialog).toHaveCSS('border-top-color', 'rgb(168, 177, 243)');
  expect(await dialog.evaluate(node => node.closest('[data-rw-theme]')?.getAttribute('data-rw-theme'))).toBe('dark');
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(trigger).toBeFocused();

  await trigger.press('ArrowDown');
  await expect(page.getByRole('menuitem', { name: '删除预设' })).toBeFocused();
  await page.keyboard.press('Enter');
  await dialog.getByRole('button', { name: '确认删除' }).click();
  await expect(trigger).toHaveCount(0);
  await expect(add).toBeFocused();
  await expect(page.locator('[data-rw-overlays]').getByText('已删除预设', { exact: true })).toHaveCount(1);
  expect((await new AxeBuilder({ page }).analyze()).violations.map(v => v.id)).toEqual([]);
});

test('mobile dialog fits the screen and stays keyboard-operable', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto('/#/patterns/records');
  await page.getByRole('button', { name: /操作：素材清单/ }).click();
  await page.getByRole('menuitem', { name: '删除预设' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  const box = (await dialog.boundingBox())!;
  expect(box.x + box.width).toBeLessThanOrEqual(360);
  expect(box.y + box.height).toBeGreaterThan(650);
  await page.screenshot({ path: testInfo.outputPath('preset-mobile-dialog.png') });
  await dialog.getByRole('button', { name: '取消' }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByRole('button', { name: /操作：素材清单/ })).toBeFocused();
});

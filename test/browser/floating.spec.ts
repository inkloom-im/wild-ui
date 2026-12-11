import { expect, test } from '@playwright/test';

test('Popover opens as a named anchored form, applies settings and returns focus', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#/components/popover');
  const trigger = page.getByRole('button', { name: '导出选项' });
  await trigger.press('Enter');
  const panel = page.getByRole('dialog', { name: '导出范围' });
  await expect(panel).toBeVisible();
  await expect(panel.locator('xpath=ancestor::*[@data-rw-overlays]')).toHaveCount(1);
  await panel.getByRole('checkbox', { name: '包含编辑备注' }).press('Space');
  await panel.getByRole('button', { name: '应用选项' }).click();
  await expect(panel).toBeHidden();
  await expect(trigger).toBeFocused();
  await expect(page.getByText('已应用：不包含备注')).toBeVisible();
  await trigger.click();
  await expect(panel.getByRole('checkbox')).not.toBeChecked();
  await page.keyboard.press('Escape');
  await expect(panel).toBeHidden();
  await expect(trigger).toBeFocused();
  expect(await page.locator('body').evaluate(node => node.scrollWidth)).toBeLessThanOrEqual(390);
});

test('Tooltip supports mouse and focus without intercepting the action', async ({ page }) => {
  await page.goto('/#/components/tooltip');
  const trigger = page.getByRole('button', { name: '重新检查' });
  const hint = page.getByRole('tooltip');
  await trigger.hover();
  await expect(hint).toHaveText('重新读取状态，不会重发内容。');
  await page.mouse.move(0, 0);
  await expect(hint).toBeHidden();
  await trigger.focus();
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Tab');
  await expect(hint).toBeVisible();
  await expect(trigger).toHaveAccessibleDescription('重新读取状态，不会重发内容。');
  await page.keyboard.press('Escape');
  await expect(hint).toBeHidden();
  await expect(trigger).toBeFocused();
  await trigger.press('Enter');
  await expect(page.getByText('已请求重新检查链接。')).toBeVisible();
});

import { expect, test } from '@playwright/test';
import { selectChoice } from '../select-choice';

test('production date filter uses the Wild calendar and preserves the serialized date', async ({ page }) => {
  await page.goto('/#/patterns/1.3/models');
  await page.getByRole('button', { name: '添加条件', exact: true }).click();
  await selectChoice(page.getByRole('combobox', { name: '字段', exact: true }), '日期');
  const date = page.getByRole('textbox', { name: '条件值', exact: true });
  await expect(page.locator('input[type="date"]')).toHaveCount(0);
  await date.fill('2026-12-13');
  await page.getByRole('button', { name: '日历：条件值', exact: true }).click();
  const picker = page.getByRole('dialog', { name: '日历：条件值', exact: true });
  await picker.getByRole('button', { name: /12月20日/ }).click();
  await expect(date).toHaveValue('2026-12-20');
  await page.getByText('查询预览', { exact: true }).click();
  await expect(page.locator('.rw-query-preview')).toContainText('"value": "2026-12-20"');
});

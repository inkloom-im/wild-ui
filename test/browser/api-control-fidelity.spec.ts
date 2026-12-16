import { expect, test } from '@playwright/test';

test('enum props have a real Wild listbox, preserve focus and omit the default override', async ({ page }) => {
  await page.goto('/#/patterns/api/DesignProvider');
  const preview = page.locator('[data-example="DesignProvider"]');
  const palette = page.getByRole('combobox', { name: 'palette', exact: true });
  await expect(palette).toHaveClass(/rw-themed-select-trigger/);
  await palette.press('Enter');
  const list = page.getByRole('listbox');
  await expect(list.locator('..')).toHaveClass(/rw-themed-select-popup/);
  await expect(list.getByRole('option', { name: '默认值', exact: true })).toHaveAttribute('aria-selected', 'true');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Escape');
  await expect(list).not.toBeVisible();
  await expect(palette).toBeFocused();

  await palette.click();
  await list.getByRole('option', { name: 'forest', exact: true }).click();
  await expect(preview.locator('[data-rw-palette]').first()).toHaveAttribute('data-rw-palette', 'forest');
  await page.getByRole('button', { name: 'View Code', exact: true }).click();
  const source = page.locator('pre').filter({ hasText: 'export default function Example' });
  await expect(source).toContainText('"palette": "forest"');
  await palette.click();
  await list.getByRole('option', { name: '默认值', exact: true }).click();
  await expect(source).not.toContainText('"palette":');

  await page.getByRole('button', { name: '进阶组合', exact: true }).click();
  await page.getByRole('combobox', { name: '组合组件', exact: true }).click();
  await list.getByRole('option', { name: 'TagInput', exact: true }).click();
  await expect(source).toContainText('UI.TagInput');
  await expect(page.locator('.docs-live-playground select')).toHaveCount(0);
});

test('numeric API selectors preserve the number when generating standalone TSX', async ({ page }) => {
  await page.goto('/#/patterns/api/WildIcon');
  await page.getByRole('combobox', { name: 'size', exact: true }).click();
  await page.getByRole('option', { name: '24', exact: true }).click();
  await expect(page.locator('[data-example="WildIcon"] svg')).toHaveAttribute('width', '24');
  await page.getByRole('button', { name: 'View Code', exact: true }).click();
  await expect(page.locator('pre').filter({ hasText: 'export default function Example' })).toContainText('"size": 24');
});

test('column controls inherit page Wildness and act on a real table', async ({ page }) => {
  await page.goto('/docs/components/data-table-column-settings');
  const toolbar = page.locator('[data-example="DataTableColumnSettings"]');
  const trigger = toolbar.getByRole('button', { name: '列配置', exact: true });
  await expect(toolbar).toHaveAttribute('data-rw-wildness', 'wild');
  await expect(toolbar).toHaveAttribute('data-rw-recipe', 'product');
  await expect(trigger).toHaveCSS('border-top-width', '2px');
  await expect(trigger).toHaveCSS('box-shadow', / 1px 1px 0px 0px$/);
  await trigger.click();
  const panel = page.getByRole('dialog', { name: '列配置', exact: true });
  await expect(panel).toBeVisible();
  await expect(panel.getByRole('checkbox', { name: '模型', exact: true })).toBeDisabled();
  await panel.getByRole('checkbox', { name: '用途', exact: true }).press('Space');
  await expect(toolbar.getByRole('columnheader', { name: '用途', exact: true })).toHaveCount(0);
  await panel.getByRole('button', { name: '恢复默认', exact: true }).click();
  await expect(toolbar.getByRole('columnheader', { name: '用途', exact: true })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(trigger).toBeFocused();

  await page.getByRole('combobox', { name: '视觉强度', exact: true }).click();
  await page.getByRole('option', { name: '标准', exact: true }).click();
  await expect(toolbar).toHaveAttribute('data-rw-wildness', 'standard');
  await expect(trigger).toHaveCSS('border-top-width', '1px');
  await page.getByRole('button', { name: 'View Code', exact: true }).click();
  const code = page.locator('pre').filter({ hasText: 'export default function Example' });
  await expect(code).toContainText('recipe="product"');
  await expect(code).toContainText('wildness="standard"');
});

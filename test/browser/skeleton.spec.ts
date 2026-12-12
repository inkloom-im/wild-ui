import { expect, test } from '@playwright/test';

test('switches skeleton presets and updates the sample code without overflowing a narrow screen', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/#/components/skeleton');
  const select = page.getByRole('combobox', { name: '占位样式' });
  const preview = page.locator('.skeleton-sample .rw-skeleton');
  const code = page.getByRole('region', { name: '代码示例' });
  for (const [label, variant] of [['表格', 'table'], ['卡片', 'card'], ['图表', 'chart'], ['列表', 'list'], ['单条', 'bar'], ['文本', 'text']]) {
    await select.click();
    await page.getByRole('option', { name: label, exact: true }).click();
    await expect(preview).toHaveAttribute('data-variant', variant);
    await expect(code).toContainText(`variant="${variant}"`);
    expect(await preview.evaluate(el => el.scrollWidth <= el.clientWidth && el.getAnimations({ subtree: true }).length === 0)).toBe(true);
  }
});

for (const width of [1280, 390]) {
  test(`loading preserves the model overview and filtered data at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/#/patterns/model-admin');
    const overview = page.getByRole('region', { name: '模型概览' });
    const search = page.getByRole('textbox', { name: '筛选模型' });
    await search.fill('Atlas');
    await expect(page.getByRole('rowheader')).toHaveText('Atlas Chat');
    const height = () => overview.evaluate(el => el.getBoundingClientRect().height);
    const before = await height();
    await page.getByRole('button', { name: '模拟加载', exact: true }).click();
    await expect(page.locator('.model-admin-intro [data-variant="text"]')).toBeVisible();
    await expect(overview.locator('.rw-skeleton[data-variant="card"]')).toHaveCount(3);
    await expect(overview.locator('.rw-skeleton[data-variant="chart"] .rw-skeleton-bars')).toBeVisible();
    await expect(page.locator('.rw-table-skeleton')).toBeVisible();
    expect(Math.abs(await height() - before)).toBeLessThan(2);
    await expect(page.getByRole('rowheader')).toHaveText('Atlas Chat');
    await expect(page.locator('.rw-skeleton')).toHaveCount(0);
    await expect(search).toHaveValue('Atlas');
  });
}

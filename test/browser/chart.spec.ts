import { expect, test } from '@playwright/test';

test('the same 24-hour totals drive all plots and per-model trends', async ({ page }) => {
  await page.goto('/#/patterns/model-admin');
  const overview = page.getByRole('region', { name: '模型概览' });
  const plot = overview.getByRole('slider');
  const totals = overview.locator('.rw-plot-legend b');
  await expect(totals).toHaveText(['313,462', '372,579', '537,275']);
  await plot.hover({ position: { x: 5, y: 30 } });
  await expect(overview.getByRole('tooltip')).toContainText('22h前');
  await expect(overview.locator('.rw-plot-guides')).toBeVisible();
  await plot.press('End');
  await expect(plot).toHaveAttribute('aria-valuetext', /现在/);
  await plot.press('Escape');
  await expect(overview.getByRole('tooltip')).toHaveCount(0);
  await overview.getByRole('radio', { name: '面积图' }).press('Space');
  await expect(overview.locator('.rw-plot-drawing g path[fill]')).toHaveCount(3);
  await overview.getByRole('radio', { name: '堆叠柱状图' }).press('Space');
  await expect(overview.locator('.rw-plot-drawing g rect')).toHaveCount(36);
  await expect(totals).toHaveText(['313,462', '372,579', '537,275']);
  await page.getByRole('textbox', { name: '筛选模型' }).fill('Atlas');
  await expect(totals).toHaveText(['12,400', '0', '0']);
  await expect(page.getByRole('table').locator('.rw-sparkline')).toHaveCount(1);
  await overview.getByRole('button', { name: /已停用/ }).click();
  await expect(page.getByRole('radio', { name: '仅已停用' })).toBeChecked();
  await expect(overview).toContainText('暂无请求数据');
  await overview.getByRole('button', { name: /运行中/ }).click();
  await expect(totals).toHaveText(['12,400', '0', '0']);
  await expect(page.getByRole('rowheader')).toHaveText('Atlas Chat');
});

test('virtual metrics include offscreen rows and follow loading and errors', async ({ page }) => {
  await page.goto('/#/patterns/model-admin/virtual');
  const overview = page.getByRole('region', { name: '模型概览' });
  const total = overview.getByRole('button', { name: /全部模型/ });
  await expect(total).toContainText('10,000');
  const expected = Array.from({ length: 10000 }, (_, i) => 12400 + (i * 8191) % 89000).reduce((a, b) => a + b);
  const values = await overview.locator('.rw-plot-legend b').allTextContents();
  expect(values.reduce((sum, value) => sum + Number(value.replaceAll(',', '')), 0)).toBe(expected);
  await page.getByRole('button', { name: '模拟加载失败' }).click();
  await expect(overview).toContainText('请求数据加载失败');
  await page.getByRole('button', { name: '重新加载' }).click();
  await expect(total).toBeDisabled();
  await expect(overview.locator('.rw-skeleton')).toHaveCount(4);
  await expect(total).toBeEnabled();
  await expect(overview.getByRole('slider')).toBeVisible();
});

test('compact plot stays in bounds on touch and the card demo supports drilldown', async ({ browser, baseURL }) => {
  const page = await browser.newPage({ baseURL, hasTouch: true, viewport: { width: 320, height: 760 } });
  try {
    await page.goto('/#/components/chart');
    const field = page.getByRole('slider', { name: '导出任务' });
    await field.tap({ position: { x: 4, y: 20 } });
    await expect(page.getByRole('tooltip')).toContainText('10时');
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
    await page.goto('/#/components/stat-card');
    const card = page.getByRole('button', { name: /今日导出/ });
    await card.tap();
    await expect(page.getByText('图片 78 个，视频 34 个。')).toBeVisible();
    await page.getByRole('button', { name: '显示加载态' }).tap();
    await expect(card).toBeDisabled();
  } finally {
    await page.close();
  }
});

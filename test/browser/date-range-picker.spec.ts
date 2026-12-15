import { expect, test, type Page } from '@playwright/test';

async function load(page: Page, path = '/#/patterns/model-admin') {
  await page.clock.setFixedTime(new Date('2026-12-12T05:30:00Z'));
  await page.goto(path);
  const trigger = page.getByRole('button', { name: /^部署时间/ });
  const panel = page.getByRole('dialog', { name: '部署时间' });
  return { trigger, panel, button: (name: string) => panel.getByRole('button', { name, exact: true }) };
}

test('hourly range filters deployment minutes, resets pagination and updates metrics with other filters', async ({ page }) => {
  const { trigger, panel, button } = await load(page);
  const table = page.getByRole('table', { name: '模型服务' });
  const list = table.getByRole('rowheader');
  await table.getByRole('checkbox', { name: '选择 Atlas Chat' }).press('Space');
  await page.getByRole('button', { name: '下一页' }).click();
  await trigger.click();
  await expect(panel).toContainText('Asia/Shanghai');
  await button('近 1 小时').click();
  await expect(panel.getByRole('textbox', { name: '开始时间', exact: true })).toHaveValue('12:30');
  await button('应用').click();
  await expect(trigger).toBeFocused();
  await expect(list).toHaveText(['Atlas Chat', 'Birch Embed']);
  await expect(table.getByRole('checkbox', { name: '选择 Atlas Chat' })).toBeChecked();
  const overview = page.getByRole('region', { name: '模型概览' });
  await expect(overview.getByRole('button', { name: /全部模型/ }).locator('strong')).toHaveText('2');
  await expect(overview.locator('.rw-plot-legend b')).toHaveText(['12,400', '0', '20,591']);
  await page.getByRole('textbox', { name: '筛选模型' }).fill('Atlas');
  await expect(list).toHaveText(['Atlas Chat']);
  await page.getByRole('radio', { name: '仅已停用' }).press('Space');
  await expect(table.getByText('没有匹配的模型。')).toBeVisible();
  await table.getByRole('button', { name: '清除筛选条件' }).click();
  await expect(trigger).toContainText('不限');
  await expect(list).toHaveCount(12);
  await expect(page.getByRole('textbox', { name: '筛选模型' })).toHaveValue('');
  await expect(table.getByRole('checkbox', { name: '选择 Atlas Chat' })).toBeChecked();
});

test('dual calendars support cross-month keyboard selection and cancel does not change the applied range', async ({ page }) => {
  const { trigger, panel, button } = await load(page);
  await trigger.press('Enter');
  await expect(panel.getByRole('grid')).toHaveCount(2);
  const day = (text: string) => panel.getByRole('button', { name: new RegExp(text) });
  await day('11月30日').press('Enter');
  await page.keyboard.press('ArrowRight');
  await expect(day('12月1日')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(panel.getByLabel('开始日期')).toHaveValue('2026-11-30');
  await expect(panel.getByLabel('结束日期')).toHaveValue('2026-12-01');
  await button('应用').click();
  await expect(page.getByRole('rowheader')).toHaveText(['Orbit Chat']);
  await trigger.click();
  await button('下个月').click();
  await expect(panel.getByRole('grid', { name: '2027年1月' })).toBeVisible();
  await button('近 30 天').click();
  await page.keyboard.press('Escape');
  await expect(trigger).toBeFocused();
  await expect(page.getByRole('rowheader')).toHaveText(['Orbit Chat']);
  await trigger.click();
  await expect(panel.getByLabel('开始日期')).toHaveValue('2026-11-30');
  await button('清除').click();
  await expect(page.getByRole('rowheader')).toHaveCount(12);
});

test('custom range validates dates and accepts a single minute including both endpoints', async ({ page }) => {
  const { trigger, panel, button } = await load(page);
  await trigger.click();
  const start = panel.getByLabel('开始日期');
  const end = panel.getByLabel('结束日期');
  await start.fill('2026-02-29');
  await end.fill('2026-12-12');
  await end.press('Enter');
  await expect(panel.getByRole('alert')).toContainText('有效日期');
  await start.fill('2026-12-13');
  await button('应用').click();
  await expect(panel.getByRole('alert')).toContainText('不能早于');
  await start.fill('2026-12-12');
  await panel.getByRole('textbox', { name: '开始时间', exact: true }).fill('13:18');
  await panel.getByRole('textbox', { name: '结束时间', exact: true }).fill('13:17');
  await button('应用').click();
  await expect(panel.getByRole('alert')).toContainText('不能早于');
  await panel.getByRole('textbox', { name: '结束时间', exact: true }).fill('13:18');
  await end.press('Enter');
  await expect(page.getByRole('rowheader')).toHaveText(['Atlas Chat']);
  await page.getByRole('button', { name: /移除 部署时间/ }).click();
  await expect(trigger).toContainText('不限');
});

test('touch range is bounded at 320px and filters all virtual rows', async ({ browser, baseURL }) => {
  const page = await browser.newPage({ baseURL, hasTouch: true, viewport: { width: 320, height: 760 } });
  try {
    const { trigger, panel, button } = await load(page, '/#/patterns/model-admin/virtual');
    await page.getByRole('button', { name: '末行' }).tap();
    await trigger.tap();
    await expect(panel.getByRole('grid')).toHaveCount(2);
    expect(await panel.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
    await button('近 1 小时').tap();
    await expect(button('应用')).toBeInViewport();
    await button('应用').tap();
    await expect(page.getByText(/共 834 条/)).toBeVisible();
    await expect(page.getByRole('rowheader').first()).toHaveText('00001 Atlas');
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
    await page.getByRole('button', { name: '清空筛选' }).tap();
    await expect(page.getByText(/共 10,000 条/)).toBeVisible();
  } finally { await page.close(); }
});

test('expanded time picker renders Wild controls and leaves the range unapplied until confirmation', async ({ page }) => {
  const { trigger, panel, button } = await load(page);
  await trigger.press('Enter');
  const start = panel.getByRole('textbox', { name: '开始时间', exact: true });
  await expect(panel.locator('input[type="time"]')).toHaveCount(0);
  await button('近 1 小时').click();
  await start.fill('24:00');
  await button('应用').click();
  await expect(panel.getByRole('alert')).toContainText('有效时间');

  const control = panel.getByRole('button', { name: '选择开始时间', exact: true });
  await control.press('Enter');
  const menu = page.getByRole('dialog', { name: '选择开始时间', exact: true });
  const hour = menu.getByRole('combobox', { name: '开始时间 · 时', exact: true });
  await hour.press('Enter');
  const list = page.getByRole('listbox');
  await expect(list.locator('..')).toHaveClass(/rw-themed-select-popup/);
  await list.getByRole('option', { name: '13', exact: true }).click();
  const minute = menu.getByRole('combobox', { name: '开始时间 · 分', exact: true });
  await minute.click();
  await list.getByRole('option', { name: '18', exact: true }).click();
  await expect(start).toHaveValue('13:18');
  await expect(panel).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(menu).not.toBeVisible();
  await expect(control).toBeFocused();
  await expect(panel).toBeVisible();
});

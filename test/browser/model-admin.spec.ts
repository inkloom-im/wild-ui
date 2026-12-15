import { expect, test } from '@playwright/test';

test('model admin preserves cross-page selection and retries only the failed ID', async ({ page }) => {
  await page.goto('/#/patterns/model-admin');
  const table = page.getByRole('table', { name: '模型服务' });
  await table.getByRole('checkbox', { name: '选择 Atlas Chat' }).focus();
  await page.keyboard.press('Space');
  await expect(table.getByRole('checkbox', { name: '全选当前页' })).toBeChecked({ indeterminate: true });
  await page.getByRole('button', { name: '下一页' }).click();
  await expect(page.getByText('已选 1 项，其中 1 项不在本页')).toBeVisible();
  await table.getByRole('checkbox', { name: '全选当前页' }).press('Space');
  await expect(table.getByRole('checkbox', { name: '选择 Piper Audio' })).toBeChecked();
  await expect(table.getByRole('checkbox', { name: '选择 Raven Code' })).toBeDisabled();
  await table.getByRole('checkbox', { name: '选择 Piper Audio' }).press('Space');
  await page.getByRole('button', { name: '批量停用' }).click();
  await expect(page.getByText(/本次提交：Atlas Chat、Nova Chat/)).toBeVisible();
  await expect(page.getByText(/停用失败：Nova Chat/)).toBeVisible();
  await page.getByRole('button', { name: '仅重试失败项' }).click();
  await expect(page.getByText('本次提交：Nova Chat。已停用：Nova Chat。')).toBeVisible();
  await expect(page.getByText('已选 0 项')).toBeVisible();
  await expect(table.getByRole('row').filter({ hasText: 'Nova Chat' })).toContainText('已停用');
});
test('390px docs entry supports empty/error states, sorting and keyboard details', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.getByRole('link', { name: /模型服务管理台/ }).click();
  const table = page.getByRole('table', { name: '模型服务' });
  await page.getByRole('textbox', { name: '筛选模型' }).fill('no-match');
  await expect(table.getByText('没有匹配的模型。')).toBeVisible();
  await page.getByRole('textbox', { name: '筛选模型' }).clear();
  await page.getByRole('button', { name: '模拟加载失败' }).click();
  await expect(table.getByRole('alert')).toBeVisible();
  await table.getByRole('button', { name: '重新加载' }).click();
  await table.getByRole('button', { name: '模型', exact: true }).click();
  await expect(table.getByRole('columnheader', { name: '模型', exact: true })).toHaveAttribute('aria-sort', 'descending');
  const details = table.getByRole('button', { name: '查看 Raven Code' });
  await details.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('dialog', { name: 'Raven Code' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(details).toBeFocused();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});

test('compact table shows independent inline details across filtering, column and density changes', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/#/patterns/model-admin');

  const region = page.getByRole('region', { name: '模型服务', exact: true });
  const table = region.getByRole('table', { name: '模型服务' });
  const atlas = table.getByRole('button', { name: '行内详情 Atlas Chat' });
  const cedar = table.getByRole('button', { name: '行内详情 Cedar Vision' });
  const atlasRow = table.getByRole('row').filter({ has: page.getByRole('rowheader', { name: 'Atlas Chat' }) });
  const atlasDetails = table.getByRole('row').filter({ hasText: 'Atlas Chat 服务配置' });
  const cedarDetails = table.getByRole('row').filter({ hasText: 'Cedar Vision 服务配置' });
  const height = (row: typeof atlasRow) => row.evaluate(element => element.getBoundingClientRect().height);

  await expect(region).toHaveAttribute('data-rw-density', 'compact');
  expect(Math.round(await height(atlasRow))).toBe(34);
  expect(Math.round(await height(table.getByRole('row').first()))).toBe(36);
  await expect(atlas).toHaveAttribute('aria-expanded', 'false');
  await expect(atlasDetails).toHaveCount(0);
  await atlas.press('Enter');
  await expect(atlas).toBeFocused();
  await expect(atlas).toHaveAttribute('aria-expanded', 'true');
  await expect(table.getByRole('columnheader')).toHaveCount(12);
  await expect(atlasDetails.getByRole('cell')).toHaveAttribute('colspan', '12');
  await expect(atlasDetails.locator('[id]')).toHaveAttribute('id', (await atlas.getAttribute('aria-controls'))!);
  await expect(atlasDetails.locator('[id]')).toHaveCSS('animation-name', 'none');
  await expect(atlasDetails).toContainText('"id": "atlas"');
  await expect(atlasRow.locator('xpath=following-sibling::tr[1]')).toContainText('Atlas Chat 服务配置');
  await cedar.click();
  await expect(cedarDetails).toBeVisible();

  await page.getByRole('switch', { name: '显示用途列' }).press('Space');
  await expect(table.getByRole('columnheader')).toHaveCount(11);
  await expect(atlasDetails.getByRole('cell')).toHaveAttribute('colspan', '11');
  const query = page.getByRole('textbox', { name: '筛选模型' });
  await query.fill('Atlas');
  await expect(cedarDetails).toHaveCount(0);
  await expect(atlasDetails).toBeVisible();
  await query.clear();
  await expect(cedarDetails).toBeVisible();

  const density = page.getByRole('switch', { name: '紧凑视图' });
  await density.press('Space');
  await expect(region).toHaveAttribute('data-rw-density', 'comfortable');
  expect(await height(atlasRow)).toBeGreaterThan(34);
  await expect(atlasDetails).toBeVisible();
  await density.press('Space');
  expect(Math.round(await height(atlasRow))).toBe(34);
  await atlas.press('Space');
  await expect(atlas).toBeFocused();
  await expect(atlas).toHaveAttribute('aria-expanded', 'false');
  await expect(atlasDetails).toHaveCount(0);
  await expect(cedarDetails).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});

test('sticky header and pinned controls keep their positions during two-axis scrolling', async ({ page }) => {
  await page.goto('/#/patterns/model-admin');
  const region = page.getByRole('region', { name: '模型服务', exact: true });
  const table = region.getByRole('table');
  const row = table.getByRole('row').filter({ has: page.getByRole('rowheader', { name: 'Finch Chat' }) });
  const header = table.getByRole('row').first();
  const measure = (target: typeof row) => target.evaluate(element => {
    const cells = Array.from((element as HTMLTableRowElement).cells);
    const bounds = cells.map(cell => cell.getBoundingClientRect());
    return {
      y: bounds[0].top,
      pinned: [bounds[0].left, bounds[1].left, bounds[2].left, bounds.at(-1)!.right],
      middle: bounds[3].left,
    };
  });
  for (const width of [1280, 390]) {
    await page.setViewportSize({ width, height: 844 });
    await region.evaluate(element => element.scrollTo(0, 0));
    const headBefore = await measure(header);
    const rowBefore = await measure(row);
    const { left, top } = await region.evaluate(element => ({
      left: Math.min(180, element.scrollWidth - element.clientWidth),
      top: Math.min(102, element.scrollHeight - element.clientHeight),
    }));
    expect(left).toBeGreaterThan(0);
    expect(top).toBeGreaterThan(0);
    await region.evaluate((element, offsets) => element.scrollTo(offsets), { left, top });
    await expect.poll(() => region.evaluate(element => [element.scrollLeft, element.scrollTop])).toEqual([left, top]);
    const headAfter = await measure(header);
    const rowAfter = await measure(row);
    expect(headAfter.y).toBe(headBefore.y);
    expect(rowAfter.y).toBe(rowBefore.y - top);
    expect(headAfter.pinned).toEqual(headBefore.pinned);
    expect(rowAfter.pinned).toEqual(rowBefore.pinned);
    expect(rowAfter.pinned).toEqual(headAfter.pinned);
    expect(rowAfter.middle).toBeCloseTo(rowBefore.middle - left);
    expect(headAfter.middle).toBeCloseTo(headBefore.middle - left);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  }
  await row.locator('.rw-check-box').click();
  await expect(row.getByRole('checkbox')).toBeChecked();
  await row.getByRole('button', { name: '查看 Finch Chat' }).click();
  await expect(page.getByRole('dialog', { name: 'Finch Chat' })).toBeVisible();
  await page.keyboard.press('Escape');
  await row.getByRole('button', { name: '行内详情 Finch Chat' }).click();
  await expect(table.getByRole('heading', { name: 'Finch Chat 服务配置' })).toBeInViewport();
  await page.getByRole('button', { name: '下一页' }).click();
  await expect.poll(() => region.evaluate(element => element.scrollTop)).toBe(0);
});

test('column widths survive visibility changes, and the panel resets both settings', async ({ page }) => {
  await page.goto('/#/patterns/model-admin');
  const table = page.getByRole('table', { name: '模型服务' });
  const family = table.getByRole('columnheader', { name: '用途', exact: true });
  const handle = family.getByRole('separator');
  const trigger = page.getByRole('button', { name: '列配置' });
  const panel = page.getByRole('dialog', { name: '列配置' });
  const toggle = panel.getByRole('checkbox', { name: '用途' });
  const width = () => family.evaluate(cell => cell.getBoundingClientRect().width);
  const initial = await width();
  await handle.scrollIntoViewIfNeeded();
  await expect(handle).toBeInViewport();
  const grip = await handle.boundingBox();
  if (!grip) throw new Error('Missing resize handle');
  expect(grip.width).toBe(6);
  await page.mouse.move(grip.x + 3, grip.y + 10);
  await page.mouse.down();
  await page.mouse.move(grip.x + 63, grip.y + 10, { steps: 5 });
  await page.mouse.up();
  expect(await width()).toBe(initial + 60);
  await expect(table.getByRole('columnheader', { name: '模型', exact: true })).toHaveAttribute('aria-sort', 'ascending');
  await family.getByRole('button').click();
  await expect(family).toHaveAttribute('aria-sort', 'ascending');
  await trigger.click();
  await expect(panel.getByRole('checkbox', { name: '模型' })).toBeDisabled();
  await toggle.press('Space');
  await expect(family).toHaveCount(0);
  await expect(page.getByRole('switch', { name: '显示用途列' })).not.toBeChecked();
  await expect(table.getByRole('columnheader', { name: '模型', exact: true })).toHaveAttribute('aria-sort', 'ascending');
  await toggle.press('Space');
  expect(await width()).toBe(initial + 60);
  await page.keyboard.press('Escape');
  await expect(trigger).toBeFocused();
  await handle.press('ArrowRight');
  expect(await width()).toBe(initial + 68);
  await handle.dblclick();
  expect(await width()).toBe(initial);
  await handle.press('Home');
  await expect(handle).toHaveAttribute('aria-valuenow', '96');
  await trigger.click();
  await panel.getByRole('checkbox', { name: '部署区域' }).press('Space');
  await expect(table.getByRole('columnheader', { name: '部署区域' })).toHaveCount(0);
  await panel.getByRole('button', { name: '恢复默认' }).click();
  await panel.getByRole('button', { name: '完成' }).click();
  await expect(panel).toBeHidden();
  expect(await width()).toBe(initial);
  await expect(table.getByRole('columnheader')).toHaveCount(12);
});

test('resizing pinned columns keeps both edges aligned on a narrow scrolled table', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#/patterns/model-admin');
  const region = page.getByRole('region', { name: '模型服务', exact: true });
  const table = region.getByRole('table');
  const name = table.getByRole('columnheader', { name: '模型', exact: true });
  const details = table.getByRole('columnheader', { name: '详情', exact: true });
  const row = table.getByRole('row').filter({ has: page.getByRole('rowheader', { name: 'Finch Chat' }) });
  await region.evaluate(element => element.scrollTo(240, 102));
  await name.getByRole('separator').press('ArrowRight');
  await details.getByRole('separator').press('ArrowLeft');
  await expect(name).toHaveCSS('width', '124px');
  await expect(details).toHaveCSS('width', '88px');
  await expect(row.getByRole('rowheader')).toHaveCSS('width', '124px');
  await expect(row.getByRole('cell').last()).toHaveCSS('width', '88px');
  expect(await region.evaluate(element => {
    const bounds = element.getBoundingClientRect();
    const cells = element.querySelector('thead tr')!.children;
    return [cells[0].getBoundingClientRect().left - bounds.left, bounds.right - cells[cells.length - 1].getBoundingClientRect().right];
  })).toEqual([1, 1]);
  await page.getByRole('button', { name: '列配置' }).click();
  const panel = page.getByRole('dialog', { name: '列配置' });
  await expect(panel.getByRole('button', { name: '完成' })).toBeInViewport();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});

test('header and panel moves preserve widths and hidden columns across reload and reset', async ({ page }) => {
  await page.goto('/#/patterns/model-admin');
  const table = page.getByRole('table', { name: '模型服务' });
  const header = (name: string) => table.getByRole('columnheader', { name, exact: true });
  const order = () => table.locator('thead th[aria-label]').evaluateAll(cells => cells.map(cell => cell.ariaLabel));
  const trigger = page.getByRole('button', { name: '列配置' });
  const panel = page.getByRole('dialog', { name: '列配置' });
  const grip = (name: string) => panel.getByRole('button', { name: '移动' + name + '列' });
  const family = header('用途');
  await expect(family).toBeVisible();
  const initial = await order();
  await family.getByRole('separator').press('Shift+ArrowRight');
  await family.dragTo(header('部署区域'));
  await expect(header('模型')).toHaveAttribute('aria-sort', 'ascending');
  expect((await order()).slice(0, 4)).toEqual(['模型', '状态', '部署区域', '用途']);
  await trigger.click();
  await expect(grip('模型')).toHaveCount(0);
  await expect(grip('详情')).toHaveCount(0);
  await panel.getByRole('checkbox', { name: '用途' }).press('Space');
  await grip('版本').dragTo(grip('状态'));
  await grip('用途').press('ArrowUp');
  await expect(grip('用途')).toBeFocused();
  await page.reload();
  await expect(header('模型')).toBeVisible();
  expect(await order()).toEqual(['模型', '版本', '状态', '部署区域', ...initial.slice(5)]);
  await expect(page.getByRole('switch', { name: '显示用途列' })).not.toBeChecked();
  await page.getByRole('switch', { name: '显示用途列' }).press('Space');
  await expect(family).toHaveCSS('width', '144px');
  expect((await order()).slice(0, 5)).toEqual(['模型', '版本', '状态', '用途', '部署区域']);
  const first = table.locator('tbody tr').first();
  await expect(first.locator('td').nth(2)).toHaveText('v1.0.0');
  await expect(first.locator('td').nth(4)).toHaveText('对话');
  await trigger.click();
  await panel.getByRole('checkbox', { name: '版本' }).press('Space');
  await panel.getByRole('button', { name: '恢复默认' }).click();
  await page.reload();
  await expect(family).toHaveCSS('width', '112px');
  expect(await order()).toEqual(initial);
  expect(await page.evaluate(() => localStorage.getItem('wild-ui:model-admin:columns'))).toBeNull();
});

test('stale or damaged column preferences cannot remove pinned headers or inject unknown columns', async ({ page }) => {
  await page.goto('/#/patterns/model-admin');
  const table = page.getByRole('table', { name: '模型服务' });
  await table.waitFor();
  await page.evaluate(() => localStorage.setItem('wild-ui:model-admin:columns', JSON.stringify({
    version: 1, order: ['actions', 'region', 'region', 'removed', 'name'], hidden: ['name', 'removed', 'state'],
    widths: { name: 8000, region: 1, family: 'broken' },
  })));
  await page.reload();
  await expect(table.getByRole('columnheader')).toHaveCount(11);
  const columns = table.getByRole('columnheader');
  await expect(columns.nth(2)).toHaveAccessibleName('模型');
  await expect(columns.nth(2)).toHaveCSS('width', '320px');
  await expect(columns.nth(3)).toHaveAccessibleName('部署区域');
  await expect(columns.nth(3)).toHaveCSS('width', '116px');
  await expect(columns.nth(4)).toHaveCSS('width', '112px');
  await expect(columns.last()).toHaveAccessibleName('详情');
  await page.evaluate(() => localStorage.setItem('wild-ui:model-admin:columns', '{bad json'));
  await page.reload();
  await expect(columns).toHaveCount(12);
  await expect(columns.nth(3)).toHaveAccessibleName('用途');
});

test('unavailable storage keeps layout controls usable in memory', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('Disabled', 'SecurityError'); } });
  });
  await page.goto('/#/patterns/model-admin');
  await expect(page.getByText(/浏览器存储不可用/)).toBeVisible();
  const family = page.getByRole('columnheader', { name: '用途', exact: true });
  await family.getByRole('separator').press('ArrowRight');
  await expect(family).toHaveCSS('width', '120px');
  await page.getByRole('switch', { name: '显示用途列' }).press('Space');
  await expect(family).toHaveCount(0);
});

test('inline editing respects composition, preserves compact height and updates expanded details', async ({ page }) => {
  await page.goto('/#/patterns/model-admin');
  const table = page.getByRole('table', { name: '模型服务' });
  const row = table.locator('tbody tr').first();
  await row.getByRole('button', { name: '行内详情 Atlas Chat' }).click();
  await row.getByRole('cell', { name: '运行中' }).dblclick();
  await expect(table.getByRole('textbox')).toHaveCount(0);
  await row.getByRole('cell', { name: '对话' }).dblclick();
  const editor = table.getByRole('textbox', { name: '编辑 Atlas Chat 的用途' });
  await expect(editor).toBeFocused();
  await expect(editor).toHaveValue('对话');
  await expect(row).toHaveCSS('height', '34px');
  await editor.dispatchEvent('compositionstart');
  await editor.fill('文本问答');
  await editor.press('Enter');
  await expect(editor).toBeFocused();
  await editor.dispatchEvent('compositionend');
  await editor.press('Enter');
  await expect(row.getByRole('cell', { name: '文本问答' })).toBeVisible();
  await expect(table.locator('pre')).toContainText('"family": "文本问答"');
  const pencil = row.getByRole('button', { name: '编辑 Atlas Chat 的用途' });
  await expect(pencil).toBeFocused();
  await pencil.press('Enter');
  await editor.fill('取消这次修改');
  await editor.press('Escape');
  await expect(pencil).toBeFocused();
  await expect(row.getByRole('cell', { name: '文本问答' })).toBeVisible();
  await row.getByText('v1.0.0').dblclick();
  const version = row.getByRole('textbox');
  await expect(version).toHaveValue('v1.0.0');
  await version.fill('v2.1.1');
  await page.getByRole('textbox', { name: '筛选模型' }).click();
  await expect(row.locator('code')).toHaveText('v2.1.1');
  await expect(table.locator('pre')).not.toContainText('取消这次修改');
});

test('invalid edits roll back with a visible error and support retry', async ({ page }) => {
  await page.goto('/#/patterns/model-admin');
  const row = page.getByRole('table').locator('tbody tr').first();
  const limit = row.getByRole('cell', { name: '64', exact: true });
  await limit.dblclick();
  const input = row.getByRole('textbox');
  await input.fill('0');
  await input.press('Enter');
  await expect(page.getByRole('alert')).toHaveText('并发上限必须是正整数');
  await expect(limit).toHaveText('64');
  await limit.getByRole('button').click();
  await expect(input).toHaveValue('64');
  await input.fill('256');
  await input.press('Enter');
  await expect(row.getByRole('cell', { name: '256', exact: true })).toBeVisible();
  await expect(page.getByRole('alert')).toHaveCount(0);
});

test('renaming a pinned model keeps selection and expansion attached to its ID after sorting', async ({ page }) => {
  await page.goto('/#/patterns/model-admin');
  const table = page.getByRole('table');
  await table.getByRole('checkbox', { name: '选择 Atlas Chat' }).press('Space');
  await table.getByRole('button', { name: '行内详情 Atlas Chat' }).click();
  await table.getByRole('rowheader', { name: 'Atlas Chat' }).dblclick();
  await table.getByRole('textbox').fill('Cobalt Chat');
  await table.getByRole('textbox').press('Enter');
  await expect(table.getByRole('rowheader').nth(2)).toHaveText('Cobalt Chat');
  await expect(table.getByRole('checkbox', { name: '选择 Cobalt Chat' })).toBeChecked();
  await expect(table.getByRole('heading', { name: 'Cobalt Chat 服务配置' })).toBeVisible();
  await expect(table.locator('pre')).toContainText('"id": "atlas"');
});

test('virtual mode covers 10,000 records with a bounded window and keeps the reading position', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/#/patterns/model-admin');
  await page.getByRole('link', { name: /虚拟滚动/ }).click();
  const region = page.getByRole('region', { name: '模型服务', exact: true });
  const table = region.getByRole('table');
  const rows = table.getByRole('rowheader');
  await expect(table).toHaveAttribute('aria-rowcount', '10001');
  await expect(rows.first()).toHaveText('00001 Atlas');
  await expect(page.getByRole('navigation', { name: '模型分页' })).toHaveCount(0);
  expect(await rows.count()).toBeLessThan(35);
  await page.getByRole('button', { name: '中间' }).click();
  await expect(table.getByRole('rowheader', { name: /^05000 / })).toBeInViewport();
  await expect(page.getByText(/渲染第 49\d+–50\d+ 条/)).toBeVisible();
  expect(await rows.count()).toBeLessThan(35);
  const firstVisible = () => region.evaluate(el => {
    const top = el.querySelector('thead')!.getBoundingClientRect().bottom;
    return [...el.querySelectorAll('tbody th')].find(cell => cell.getBoundingClientRect().bottom > top + 1)?.textContent;
  });
  const before = await firstVisible();
  await page.getByRole('switch', { name: '紧凑视图' }).press('Space');
  await expect.poll(firstVisible).toBe(before);
  await page.getByRole('button', { name: '末行' }).click();
  await expect(rows.last()).toHaveText('10000 Opal');
  await expect(rows.last()).toBeInViewport();
  await expect(table.locator('tbody tr').last()).toHaveAttribute('aria-rowindex', '10001');
  await region.evaluate(el => { el.scrollLeft = 220; });
  const positions = await region.evaluate(el => {
    const viewport = el.getBoundingClientRect();
    const cells = el.querySelector('tbody tr:last-child')!.children;
    return [el.querySelector('thead')!.getBoundingClientRect().top - viewport.top,
      cells[0].getBoundingClientRect().left - viewport.left, viewport.right - cells[cells.length - 1].getBoundingClientRect().right];
  });
  expect(positions).toEqual([1, 1, 1]);
  await page.getByRole('button', { name: '首行' }).click();
  await expect(rows.first()).toHaveText('00001 Atlas');
});

test('virtual scrolling preserves drafts, expansion, selection and filtered batch semantics', async ({ page }) => {
  await page.goto('/#/patterns/model-admin/virtual');
  const region = page.getByRole('region', { name: '模型服务', exact: true });
  const table = region.getByRole('table');
  const first = table.locator('tbody tr').first();
  const select = table.getByRole('checkbox', { name: '选择 00001 Atlas' });
  await select.press('Space');
  await first.getByRole('button', { name: /行内详情/ }).click();
  await expect(table).toHaveAttribute('aria-rowcount', '10002');
  const height = await region.evaluate(el => el.scrollHeight);
  await first.getByRole('cell', { name: '对话' }).dblclick();
  const editor = region.getByRole('textbox');
  await editor.fill('连续滚动');
  await region.evaluate(el => { el.scrollTop = el.scrollHeight; });
  await expect(table.getByRole('rowheader', { name: '10000 Opal' })).toBeInViewport();
  await expect(editor).toBeFocused();
  await region.evaluate(el => { el.scrollTop = 0; });
  await expect(table.getByRole('heading', { name: '00001 Atlas 服务配置' })).toBeInViewport();
  await expect(editor).toHaveValue('连续滚动');
  await editor.press('Enter');
  await expect(table.locator('pre')).toContainText('连续滚动');
  await page.getByRole('button', { name: '末行' }).click();
  await expect(select).toHaveCount(0);
  await expect.poll(() => region.evaluate(el => el.scrollHeight)).toBe(height);
  await page.getByRole('button', { name: '首行' }).click();
  await expect(select).toBeChecked();
  await expect(first.getByRole('cell', { name: '连续滚动' })).toBeVisible();
  await expect(table.locator('pre')).toHaveCount(1);
  const query = page.getByRole('textbox', { name: '筛选模型' });
  await query.fill('Birch');
  await expect(table).toHaveAttribute('aria-rowcount', '418');
  await table.getByRole('checkbox', { name: '全选筛选结果中的运行模型' }).press('Space');
  await expect(page.getByText('已选 418 项，其中 1 项不在筛选结果中')).toBeVisible();
  await page.getByRole('button', { name: '末行' }).click();
  await expect(table.locator('tbody tr').last().getByRole('checkbox')).toBeChecked();
  await query.fill('10000');
  await expect(table.getByRole('rowheader')).toHaveText(['10000 Opal']);
  await expect.poll(() => region.evaluate(el => el.scrollTop)).toBe(0);
});

test('skeleton rows follow resized, hidden and pinned columns, then restore page and selection', async ({ page }) => {
  await page.goto('/#/patterns/model-admin');
  const region = page.getByRole('region', { name: '模型服务', exact: true });
  const table = region.getByRole('table');
  await page.getByRole('button', { name: '下一页' }).click();
  const selected = table.getByRole('checkbox', { name: '选择 Nova Chat' });
  await selected.press('Space');
  await page.getByRole('switch', { name: '显示用途列' }).press('Space');
  await table.getByRole('separator', { name: '模型', exact: true }).press('Shift+ArrowRight');
  await region.evaluate(el => { el.scrollLeft = 140; });
  await page.getByRole('button', { name: '模拟加载', exact: true }).click();
  await expect(region).toHaveAttribute('aria-busy', 'true');
  await expect(table.locator('tbody tr')).toHaveCount(12);
  await expect(table.getByRole('checkbox', { name: '全选当前页' })).toBeDisabled();
  await expect(table.getByRole('rowheader')).toHaveCount(0);
  await expect(table.locator('tbody tr').first().locator('.rw-skeleton')).toHaveCount(11);
  const bounds = await table.evaluate(el => {
    const cells = (selector: string) => Array.from(el.querySelectorAll(selector), cell => {
      const { x, width } = cell.getBoundingClientRect();
      return [x, width];
    });
    return { headers: cells('thead th'), skeletons: cells('tbody tr:first-child td') };
  });
  expect(bounds.headers[2][1]).toBe(148);
  expect(bounds.skeletons).toEqual(bounds.headers);
  await expect(selected).toBeChecked();
  await expect(table.getByRole('columnheader', { name: '用途' })).toHaveCount(0);
});

test('no matches can be cleared from the table while a truly empty source has no filter action', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#/patterns/model-admin');
  const table = page.getByRole('table');
  const region = page.getByRole('region', { name: '模型服务', exact: true });
  const search = page.getByRole('textbox', { name: '筛选模型' });
  await table.getByRole('checkbox', { name: '选择 Atlas Chat' }).press('Space');
  await page.getByRole('radio', { name: '仅已停用' }).press('Space');
  await search.fill('Atlas');
  await region.scrollIntoViewIfNeeded();
  await region.evaluate(el => { el.scrollLeft = 680; });
  const clear = table.getByRole('button', { name: '清除筛选条件' });
  await expect(clear).toBeInViewport();
  await page.getByRole('button', { name: '模拟空数据' }).click();
  await expect(table.getByRole('status')).toHaveText('暂无模型服务。');
  await expect(clear).toHaveCount(0);
  await page.getByRole('button', { name: '恢复示例数据' }).click();
  await expect(table.getByRole('status')).toHaveText('没有匹配的模型。');
  await clear.press('Enter');
  await expect(search).toHaveValue('');
  await expect(page.getByRole('radio', { name: '全部状态' })).toBeChecked();
  await expect(table.getByRole('checkbox', { name: '选择 Atlas Chat' })).toBeChecked();
  await expect(region).toBeFocused();
});

test('virtual retry goes through skeleton loading and restores the scroll position', async ({ page }) => {
  await page.goto('/#/patterns/model-admin/virtual');
  const region = page.getByRole('region', { name: '模型服务', exact: true });
  await page.getByRole('button', { name: '中间' }).click();
  const middle = region.getByRole('rowheader', { name: /^05000 / });
  await expect(middle).toBeInViewport();
  await region.evaluate(el => { el.scrollLeft = 230; });
  const position = () => region.evaluate(el => [el.scrollLeft, el.scrollTop]);
  const before = await position();
  await page.getByRole('button', { name: '模拟加载失败' }).click();
  await expect(region.getByRole('alert')).toHaveText('暂时无法读取模型列表。');
  await region.getByRole('button', { name: '重新加载' }).click();
  await expect(region.getByRole('status')).toHaveText('正在加载模型…');
  await expect(region.locator('.rw-table-skeleton tr')).toHaveCount(15);
  await expect(region.getByRole('alert')).toHaveCount(0);
  await expect(middle).toBeInViewport();
  await expect.poll(position).toEqual(before);
  await expect(region.getByRole('table')).toHaveAttribute('aria-rowcount', '10001');
  await page.getByRole('switch', { name: '紧凑视图' }).press('Space');
  await page.getByRole('button', { name: '末行' }).click();
  const last = region.getByRole('rowheader', { name: '10000 Opal' });
  await expect(last).toBeInViewport();
  const bottom = await position();
  await page.getByRole('button', { name: '模拟加载失败' }).click();
  await region.getByRole('button', { name: '重新加载' }).click();
  await expect(last).toBeInViewport();
  await expect.poll(position).toEqual(bottom);
});

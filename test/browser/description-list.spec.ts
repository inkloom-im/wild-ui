import { expect, test } from '@playwright/test';

test('model details copy the demo key, toggle long text and reset on close', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/#/patterns/model-admin');
  const open = page.getByRole('button', { name: '查看 Atlas Chat' });
  await open.click();
  const dialog = page.getByRole('dialog', { name: 'Atlas Chat' });
  const key = 'demo-only-atlas-example';
  const show = dialog.getByRole('button', { name: '显示 API Key' });
  await expect(show).toBeVisible();
  await expect(dialog).not.toContainText(key);
  await dialog.getByRole('button', { name: '复制原文 API Key' }).click();
  await expect(dialog.locator('.rw-description-item').filter({ hasText: 'API Key' }).getByRole('status')).toHaveText('已复制');
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(key);
  await expect(dialog).not.toContainText(key);
  await show.press('Enter');
  await expect(dialog).toContainText(key);
  const expand = dialog.getByRole('button', { name: '展开 调用说明' });
  await expand.press('Space');
  await expect(dialog).toContainText('超过上限');
  await dialog.getByRole('button', { name: '收起 调用说明' }).press('Enter');
  await expect(dialog).not.toContainText('超过上限');
  await page.keyboard.press('Escape');
  await expect(open).toBeFocused();
  await open.click();
  await expect(show).toBeVisible();
  await expect(dialog).not.toContainText(key);
  await dialog.getByRole('button', { name: '模型对话' }).click();
  await expect(page.locator('.model-chat')).toBeVisible();
});

test('field layout follows available space and supports 1, 2 and 3 columns', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/#/components/description-list');
  const list = page.locator('.rw-description-list');
  const firstRow = () => list.evaluate(el => Array.from(el.children).filter(
    item => item.getBoundingClientRect().top === el.firstElementChild!.getBoundingClientRect().top).length);
  const toc = page.getByRole('button', { name: '本页目录' });
  await toc.press('Enter');
  await expect(page.getByRole('navigation', { name: '本页目录' }).getByRole('link', { name: '交互预览' })).toBeVisible();
  await toc.press('Enter');
  await expect.poll(firstRow).toBe(3);
  for (const [name, count] of [['双栏', 2], ['单栏', 1], ['三栏', 3]] as const) {
    await page.getByRole('radio', { name }).press('Space');
    await expect.poll(firstRow).toBe(count);
  }
  await page.setViewportSize({ width: 1024, height: 768 });
  await expect(list).toHaveAttribute('data-columns', '3');
  await expect.poll(firstRow).toBe(2);
  await page.setViewportSize({ width: 360, height: 780 });
  await expect.poll(firstRow).toBe(1);
  await list.getByRole('button', { name: '显示 API Key' }).click();
  await list.getByRole('button', { name: '展开 调用说明' }).click();
  expect(await list.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
});

test('narrow model details keep controls reachable for a virtual row', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('/#/patterns/model-admin/virtual');
  await page.getByRole('button', { name: '查看 00001 Atlas' }).click();
  const dialog = page.getByRole('dialog', { name: '00001 Atlas' });
  await dialog.getByRole('button', { name: '显示 API Key' }).click();
  await expect(dialog).toContainText('demo-only-atlas-00001-example');
  await dialog.getByRole('button', { name: '隐藏 API Key' }).click();
  await expect(dialog).not.toContainText('demo-only-atlas-00001-example');
  await dialog.getByRole('button', { name: '展开 调用说明' }).click();
  expect(await dialog.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
  await dialog.getByRole('button', { name: '编辑模型' }).click();
  await expect(page.getByRole('textbox', { name: '模型名称' })).toHaveValue('00001 Atlas');
});

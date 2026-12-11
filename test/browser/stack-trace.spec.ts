import { expect, test } from '@playwright/test';

test('stack disclosure preserves focus, filters dependencies, and copies only visible frames', async ({page,context}) => {
  await context.grantPermissions(['clipboard-read','clipboard-write']);
  await page.goto('/#/components/stack-trace');
  const trace = page.getByRole('region',{name:'首次验收：版权标注失败'});
  await expect(trace.getByRole('list',{name:'堆栈帧'})).toBeHidden();
  await trace.getByRole('button',{name:/查看堆栈/}).press('Space');
  await expect(trace.getByRole('button',{name:/收起堆栈/})).toBeFocused();
  await expect(trace.getByRole('listitem')).toHaveCount(2);
  await trace.getByRole('button',{name:'复制当前堆栈'}).click();
  await expect(trace.getByRole('status')).toHaveText('已复制当前显示的堆栈。');
  let copied = await page.evaluate(()=>navigator.clipboard.readText());
  expect(copied).toContain('checks/cover-label.ts:48:12');
  expect(copied).not.toContain('vendor/test-runner');
  await trace.getByRole('button',{name:'包含依赖栈帧'}).press('Enter');
  await expect(trace.getByRole('listitem')).toHaveCount(3);
  await trace.getByRole('button',{name:'复制当前堆栈'}).click();
  await expect(trace.getByRole('status')).toHaveText('已复制当前显示的堆栈。');
  copied = await page.evaluate(()=>navigator.clipboard.readText());
  expect(copied).toContain('vendor/test-runner');
});

test('failed attempt retains its own stack after a clean rerun', async ({page}) => {
  await page.setViewportSize({width:320,height:760});
  await page.goto('/#/components/test-results');
  await page.getByRole('button',{name:'查看版权标注详情'}).click();
  await page.getByRole('button',{name:/查看堆栈/}).click();
  await expect(page.getByText('checks/cover-label.ts:48:12')).toBeVisible();
  expect(await page.locator('body').evaluate(el=>el.scrollWidth)).toBeLessThanOrEqual(320);
  await page.getByRole('button',{name:'复测记录'}).click();
  await page.getByRole('button',{name:'模拟启动复测'}).click();
  await page.getByRole('button',{name:'加载复测结果'}).click();
  await expect(page.getByRole('button',{name:/查看堆栈/})).toHaveCount(0);
  await page.getByRole('button',{name:'首次验收'}).click();
  await page.getByRole('button',{name:'查看版权标注详情'}).click();
  await page.getByRole('button',{name:/查看堆栈/}).click();
  await expect(page.getByText('checks/cover-label.ts:48:12')).toBeVisible();
});

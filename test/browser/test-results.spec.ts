import { expect, test } from '@playwright/test';

test('filters failures, discloses details, and preserves first attempt after retry', async ({page}) => {
  await page.goto('/#/components/test-results');
  const first = page.getByRole('region',{name:'首次封面验收'});
  await expect(first.getByRole('listitem')).toHaveCount(3);
  await first.getByRole('button',{name:'只看失败'}).press('Space');
  await expect(first.getByRole('listitem')).toHaveCount(1);
  await expect(first.getByText('148 ms')).toBeVisible();
  await first.getByRole('button',{name:'查看版权标注详情'}).press('Enter');
  await expect(first.getByRole('button',{name:'收起版权标注详情'})).toBeFocused();
  await expect(first.getByText(/实际：生成图片没有标注/)).toBeVisible();
  await page.getByRole('button',{name:'复测记录'}).click();
  const second = page.getByRole('region',{name:'封面复测'});
  await expect(second.getByText(/还没有复测结果/)).toBeVisible();
  await page.getByRole('button',{name:'模拟启动复测'}).click();
  await expect(second.getByText('进行中 1')).toBeVisible();
  await page.getByRole('button',{name:'加载复测结果'}).click();
  await expect(second.getByText('通过 3')).toBeVisible();
  await second.getByRole('button',{name:'只看失败'}).click();
  await expect(second.getByText('这次运行没有失败项。')).toBeVisible();
  await page.getByRole('button',{name:'首次验收'}).click();
  await expect(first.getByText('失败 1')).toBeVisible();
});

test('test result details fit the small screen with reduced motion', async ({page}) => {
  await page.setViewportSize({width:320,height:760});
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/#/components/test-results');
  await page.getByRole('button',{name:'查看版权标注详情'}).click();
  expect(await page.locator('body').evaluate(el=>el.scrollWidth)).toBeLessThanOrEqual(320);
  await expect(page.getByRole('button',{name:'收起版权标注详情'})).toHaveCSS('transition-duration','0s');
});

import { expect, test } from '@playwright/test';

test('Task exposes numeric progress and a standalone completion state', async ({page}) => {
  await page.goto('/#/components/task');
  const ui = page.getByRole('region', {name:'交互预览'});
  await expect(ui.getByRole('progressbar')).toHaveAttribute('aria-valuenow','65');
  await ui.getByRole('button',{name:'模拟完成'}).press('Enter');
  await expect(ui.getByText('已完成',{exact:true})).toBeVisible();
  await expect(ui.getByRole('progressbar')).toHaveCount(0);
  await expect(ui.getByRole('button',{name:'重新演示'})).toBeFocused();
});

test('Queue retries one item and keeps its state through filtering on mobile', async ({page}) => {
  await page.setViewportSize({width:390,height:844});
  await page.goto('/#/components/queue');
  const list = page.getByRole('list',{name:'内容制作列表'});
  const cover=list.getByRole('listitem').filter({hasText:'封面预览'});
  const archive=list.getByRole('listitem').filter({hasText:'草稿归档'});
  await expect(list.getByRole('listitem')).toHaveCount(3);
  await cover.getByRole('button',{name:'重新排队'}).click();
  const retried = cover.getByRole('button', {name:'已重新排队'});
  await expect(retried).toBeFocused();
  await expect(retried).toBeDisabled();
  await expect(cover.getByText('排队中',{exact:true})).toBeVisible();
  await expect(archive.getByText('已完成',{exact:true})).toBeVisible();
  const filter=page.getByRole('button',{name:'只看进行中和排队'});
  await filter.click();
  await expect(list.getByRole('listitem')).toHaveCount(2);
  await expect(cover.getByText('排队中',{exact:true})).toBeVisible();
  await expect(list.getByRole('progressbar',{name:'图文校对进度'})).toHaveAttribute('aria-valuenow','42');
  await filter.click();
  await expect(archive).toBeVisible();
  expect(await page.locator('body').evaluate(el=>el.scrollWidth)).toBeLessThanOrEqual(390);
});

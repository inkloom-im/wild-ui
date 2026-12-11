import { expect, test } from '@playwright/test';

test('Plan discloses failure details and retries only the failed step by keyboard', async ({page}) => {
  await page.goto('/#/components/plan');
  const plan = page.getByRole('region', {name:'图文制作计划'});
  const steps = plan.getByRole('listitem');
  const cover = steps.filter({hasText:'生成封面'});
  await expect(steps).toHaveCount(3);
  await expect(plan.getByText('已完成 1 / 3')).toBeVisible();
  const details = cover.getByRole('button',{name:'查看生成封面详情'});
  await details.press('Space');
  await expect(details).toHaveCount(0);
  const opened = cover.getByRole('button',{name:'收起生成封面详情'});
  await expect(opened).toBeFocused();
  await expect(opened).toHaveAttribute('aria-expanded','true');
  await expect(cover.getByText(/原因：渲染超时/)).toBeVisible();
  await cover.getByRole('button',{name:'重试封面'}).press('Enter');
  await expect(cover.getByRole('button',{name:'重试已启动'})).toBeFocused();
  await expect(cover.getByRole('button',{name:'重试已启动'})).toBeDisabled();
  await expect(cover.getByText('进行中')).toBeVisible();
  await expect(steps.filter({hasText:'送交校对'}).getByText('待处理')).toBeVisible();
  await expect(plan.getByRole('status')).toContainText('校对仍在等待');
});

test('Plan fits a narrow viewport and restores a list from its empty example', async ({page}) => {
  await page.setViewportSize({width:320,height:760});
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/#/components/plan');
  const plan = page.getByRole('region', {name:'图文制作计划'});
  await plan.getByRole('button',{name:'查看生成封面详情'}).click();
  expect(await page.locator('body').evaluate(el=>el.scrollWidth)).toBeLessThanOrEqual(320);
  await page.getByRole('button',{name:'查看空计划'}).click();
  await expect(plan.getByText('还没有计划步骤。')).toBeVisible();
  await expect(plan.getByRole('list')).toHaveCount(0);
  await page.getByRole('button',{name:'显示计划示例'}).click();
  await expect(plan.getByRole('listitem')).toHaveCount(3);
});

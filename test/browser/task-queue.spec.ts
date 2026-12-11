import { test, expect } from '@playwright/test';

test('closing task details does not stop the background export', async ({ page }) => {
  await page.goto('/#/patterns/task-queue');
  await page.getByRole('button', { name: '加入导出队列' }).click();
  await expect(page.getByText('请输入导出名称。')).toBeVisible();
  await page.getByRole('textbox', { name: '导出名称' }).fill('视频分镜包');
  await page.getByRole('button', { name: '加入导出队列' }).click();
  await page.getByRole('button', { name: '查看详情：视频分镜包' }).click();
  await expect(page.getByRole('dialog', { name: '视频分镜包' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).not.toBeVisible();
  await expect(page.getByRole('button', { name: '查看详情：视频分镜包' })).toBeFocused();
  await expect(page.getByRole('listitem').filter({ hasText: '视频分镜包' })).toContainText('已完成', { timeout: 9500 });
});

test('the docs link opens a narrow queue with a retryable failure and empty results', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.getByRole('link', { name: /后台任务队列/ }).click();
  await page.getByRole('textbox', { name: '筛选任务' }).fill('无此任务');
  await expect(page.getByText('没有匹配的导出任务。')).toBeVisible();
  await page.getByRole('button', { name: '清空筛选' }).click();
  await page.getByRole('button', { name: '查看详情：封面预览' }).click();
  await page.getByRole('button', { name: '重试导出' }).click();
  await expect(page.getByRole('dialog').getByText('正在后台处理。')).toBeVisible();
  await page.getByRole('button', { name: '关闭详情' }).click();
  await expect(page.getByRole('listitem').filter({ hasText: '封面预览' })).toContainText('已完成', { timeout: 9500 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});

test('queue uses the packaged paginator and resets page when filtering', async ({ page }) => {
  await page.goto('/#/patterns/task-queue');
  const pager = page.getByRole('navigation', { name: '列表分页' });
  await expect(pager.getByRole('button', { name: '上一页' })).toBeDisabled();
  await pager.getByRole('button', { name: '下一页' }).click();
  await expect(pager.getByRole('button', { name: '第 2 页' })).toHaveAttribute('aria-current', 'page');
  await expect(page.getByRole('button', { name: '查看详情：内容归档' })).toBeVisible();
  await page.getByRole('textbox', { name: '筛选任务' }).fill('封面');
  await expect(pager).toHaveCount(0);
  await expect(page.getByRole('button', { name: '查看详情：封面预览' })).toBeVisible();
  await page.getByRole('textbox', { name: '筛选任务' }).clear();
  await expect(pager.getByRole('button', { name: '第 1 页' })).toHaveAttribute('aria-current', 'page');
});

import { expect, test } from '@playwright/test';

test('InlineCitation keeps links optional and returns keyboard focus to the cited claim', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#/components/inline-citation');
  const reference = page.getByRole('button', { name: /WAI-ARIA/ });
  await reference.press('Enter');
  const card = page.getByRole('dialog', { name: /WAI-ARIA/ });
  await expect(card.getByRole('link', { name: '阅读原文' })).toHaveAttribute('href', 'https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/');
  await page.keyboard.press('Escape');
  await expect(card).toBeHidden();
  await expect(reference).toBeFocused();
  await page.getByRole('button', { name: /本地评审/ }).click();
  const local = page.getByRole('dialog', { name: /本地评审/ });
  await expect(local.getByText('工作区笔记')).toBeVisible();
  await expect(local.getByRole('link')).toHaveCount(0);
  expect(await page.locator('body').evaluate(node => node.scrollWidth)).toBeLessThanOrEqual(390);
});

test('Reasoning announces progress without forcing disclosure and keeps focus on toggle', async ({ page }) => {
  await page.goto('/#/components/reasoning');
  const section = page.getByRole('region', { name: '交互预览' });
  const toggle = section.getByRole('button', { name: '处理说明' });
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await expect(section.getByText('整理中', { exact: true })).toBeVisible();
  await section.getByRole('button', { name: '模拟核对完成' }).click();
  await expect(section.getByText('已完成', { exact: true })).toBeVisible();
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await toggle.press('Enter');
  await expect(section.getByText(/未把编辑备注混入成稿/)).toBeVisible();
  await expect(toggle).toBeFocused();
  await toggle.press('Space');
  await expect(section.getByText(/未把编辑备注混入成稿/)).toBeHidden();
});

import { expect, test } from '@playwright/test';

test('pagination keeps both arrows on the same line in a narrow card on desktop and mobile', async ({ page }) => {
  await page.goto('/#/components/pagination');
  const pager = page.getByRole('navigation', { name: '列表分页' });
  const next = pager.getByRole('button', { name: '下一页' });
  const previous = pager.getByRole('button', { name: '上一页' });
  for (const width of [410, 274, 205]) {
    await pager.evaluate((node, w) => { node.style.inlineSize = w + 'px'; }, width);
    const previousBox = (await previous.boundingBox())!;
    const nextBox = (await next.boundingBox())!;
    expect(Math.abs(previousBox.y - nextBox.y)).toBeLessThan(1);
    expect(await pager.evaluate(node => node.scrollWidth)).toBeLessThanOrEqual(width);
  }
  for (let i = 0; i < 5; i++) await next.click();
  await expect(pager.getByRole('button', { name: '第 11 页' })).toHaveAttribute('aria-current', 'page');
  await expect(pager.getByRole('button', { name: '第 12 页' })).toHaveCount(0);
  await next.press('Enter');
  await expect(next).toBeDisabled();
  await expect(pager.getByRole('button', { name: '第 12 页' })).toHaveAttribute('aria-current', 'page');
});

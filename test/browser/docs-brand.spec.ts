import { expect, test } from '@playwright/test';

for (const width of [390, 1440]) {
  test('shows the Inkloom brand at ' + width + 'px and links home', async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/#/components/button');
    const brand = page.getByRole('link', { name: /Wild UI.*Inkloom 开源组件库/ });
    await expect(brand).toBeVisible();
    await expect(brand.locator('i')).toHaveText('W');
    const bounds = await brand.locator('i').boundingBox();
    expect(bounds?.width).toBe(bounds?.height);
    await expect(page).toHaveTitle('Button / Wild UI');
    await brand.click();
    await expect(page).toHaveURL('http://127.0.0.1:4177/#/');
    await expect(page).toHaveTitle('Wild UI · 组件文档');
  });
}

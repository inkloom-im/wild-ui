import { expect, test } from '@playwright/test';

for (const dark of [false, true]) {
  test('directory ' + (dark ? 'narrow dark' : 'wide light'), async ({ page }) => {
    await page.goto('/#/patterns/system');
    if (dark) {
      await page.setViewportSize({ width: 375, height: 820 });
      await page.getByRole('switch').press('Space');
      await page.mouse.move(0,0);
      await expect(page.locator('.rw-data-table')).toHaveAttribute('data-responsive','cards');
    }
    await expect(page.locator('.system-example')).toHaveScreenshot(dark ? 'cards.png' : 'table.png');
  });
}


for (const name of ['模型管理','注册服务','任务看板'] as const) {
  test('workspace ' + name, async ({page}) => {
    await page.goto('/#/patterns/studio');
    await page.getByRole('navigation',{name:'运营'}).getByRole('button',{name}).click();
    await page.mouse.move(0,0);
    const panel = page.getByRole('region',{name,exact:true});
    await expect(panel).toHaveScreenshot(({ 模型管理:'grouped', 注册服务:'schema', 任务看板:'board' })[name]+'.png');
  });
}

for (const dark of [false,true]) {
  test('dark and light alert ' + dark,async({page}) => {
    await page.goto('/#/patterns/playground');
    await page.getByRole('button',{name:'Alert',exact:true}).click();
    if (dark) await page.getByRole('button',{name:'暗色'}).click();
    await expect(page.locator('.rw-alert')).toHaveScreenshot(dark ? 'alert-dark.png' : 'alert-light.png');
  });
}

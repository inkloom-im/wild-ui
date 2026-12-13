import { expect, test } from '@playwright/test';

for (const dark of [false, true]) {
  test('theme controls ' + (dark ? 'dark' : 'light'), async ({ page }) => {
    await page.goto('/#/patterns/system');
    await page.getByText('定制主题').click();
    if (dark) {
      await page.locator('.rw-switch-track').click();
      await expect(page.getByRole('switch')).toBeChecked();
    }
    await page.mouse.move(0,0);
    await expect(page.locator('.system-theme')).toHaveScreenshot(dark ? 'theme-dark.png' : 'theme-light.png');
  });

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
    if (name === '任务看板') {
      await panel.getByRole('button',{name:'编辑布局'}).click();
      await panel.getByRole('slider',{name:'进展高度'}).press('ArrowRight');
      await page.mouse.move(0,0);
      await expect(panel).toHaveScreenshot('board-edit.png');
    }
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

for(const dark of [false,true])test('release controls '+dark,async({page})=>{
  await page.goto('/#/patterns/v1');
  await page.getByRole('navigation',{name:'模型运营'}).getByText('视觉对照').click();
  const panel=page.getByRole('region',{name:'视觉对照',exact:true});
  if(dark)await panel.getByText('明暗主题').click();
  await page.mouse.move(0,0);
  await expect(panel).toHaveScreenshot(dark?'release-dark.png':'release-light.png');
});

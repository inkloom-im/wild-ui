import { expect, test, type Page } from '@playwright/test';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });

test('queue, hold, resolve and interrupt keep an independent draft', async ({ page }) => {
  await page.setViewportSize({ width:390, height:844 });
  await page.goto('/#/patterns/2.1');
  const input = page.getByRole('textbox', { name:'创作指令' });
  await input.fill('开篇');
  await input.press('Enter');
  await input.fill('第二段');
  await button(page, '排队').click();
  await input.fill('第三段');
  await input.press('Enter');
  await expect(page.getByRole('list', { name:'待发送列表' }).getByRole('listitem')).toHaveCount(2);
  await expect(page.getByText('生成中 · 开篇')).toBeVisible();
  await button(page, '模拟失败').click();
  await expect(button(page, '发送')).toBeDisabled();
  await button(page, '处理后继续').click();
  await expect(page.getByText('生成中 · 第二段')).toBeVisible();
  await input.fill('转场');
  await button(page, '插话').click();
  await button(page, '取消').click();
  await expect(input).toHaveValue('转场');
  await button(page, '插话').click();
  await button(page, '确认插话').click();
  await expect(page.getByText('生成中 · 转场')).toBeVisible();
  await button(page, '完成本轮').click();
  await expect(page.getByText('生成中 · 第三段')).toBeVisible();
  for (const action of ['请求澄清', '停止生成']) {
    await input.fill('续写' + action);
    await input.press('Enter');
    await button(page, action).click();
    await expect(button(page, '发送')).toBeDisabled();
    await button(page, '处理后继续').click();
    await expect(page.getByText('生成中 · 续写' + action)).toBeVisible();
  }
  await expect(page.getByRole('region', { name:'变更对比' }).getByRole('button')).toHaveCount(2);
  await input.fill('/review');
  await input.press('Enter');
  await expect(page.getByRole('heading', {name:'只读预览'})).toBeFocused();
  await expect(input).toHaveValue('/review');
  await button(page,'English').click();
  await button(page,'Dark').click();
  await expect(button(page,'Queue')).toBeVisible();
  await expect(button(page,'Interrupt')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

for (const title of ['编辑草稿','抽屉编辑']) {
  test(title+' keeps drafts and restores focus across close paths', async ({ page }) => {
    await page.goto('/#/patterns/2.1');
    const trigger = button(page,title);
    await trigger.click();
    const field = page.getByRole('textbox',{name:'草稿'});
    const dialog = page.getByRole('dialog');
    const confirm = page.getByRole('alertdialog');
    await field.fill('手写原稿');
    await page.keyboard.press('Escape');
    await expect(button(page,'继续编辑')).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(confirm).toBeHidden();
    await expect(field).toBeFocused();
    await expect(field).toHaveValue('手写原稿');
    await button(page,'保存').click();
    await expect(button(page,'关闭')).toBeDisabled();
    await page.keyboard.press('Escape');
    await page.mouse.click(4,4);
    await expect(dialog).toBeVisible();
    await expect(confirm).toHaveCount(0);
    await button(page,'模拟失败').click();
    await expect(field).toHaveValue('手写原稿');
    await page.mouse.click(4,4);
    await expect(confirm).toHaveCount(1);
    await button(page,'继续编辑').click();
    await button(page,'关闭').click();
    await button(page,'放弃修改').click();
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();
    await trigger.click();
    await expect(field).not.toHaveValue('手写原稿');
    await field.fill('定稿');
    await button(page,'保存').click();
    await button(page,'保存成功').click();
    await expect(trigger).toBeFocused();
    await trigger.click();
    await expect(field).toHaveValue('定稿');
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
  });
}

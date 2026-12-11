import { expect,test } from '@playwright/test';
test('Alert communicates recovery while preserving focus on the recovery action', async({page})=>{
  await page.goto('/#/components/alert');
  const panel=page.getByRole('region',{name:'交互预览'});
  await expect(panel.getByRole('status')).toContainText('自动保存暂时断开');
  await panel.getByRole('button',{name:'重新连接'}).press('Enter');
  await expect(panel.getByRole('status')).toContainText('已恢复自动保存');
  await expect(panel.getByRole('button',{name:'重置演示'})).toBeFocused();
});
test('Empty guides the first creation and can return to the empty state',async({page})=>{
  await page.goto('/#/components/empty');
  const panel=page.getByRole('region',{name:'交互预览'});
  await panel.getByRole('button',{name:'创建封面模板'}).click();
  await expect(panel.getByText('已有 1 份模板')).toBeVisible();
  await panel.getByRole('button',{name:'重置演示'}).click();
  await expect(panel.getByText('还没有封面模板')).toBeVisible();
});
test('Spinner stops rotating for reduced motion and does not duplicate status',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/#/components/spinner');
  const panel=page.getByRole('region',{name:'交互预览'});
  await expect(panel.locator('.rw-spinner')).toHaveCSS('animation-name','none');
  await expect(panel.getByRole('status')).toHaveText('正在准备预览');
  await panel.getByRole('button',{name:'模拟加载完成'}).click();
  await expect(panel.getByRole('status')).toHaveText('预览已就绪');
  await expect(panel.locator('.rw-spinner')).toHaveCount(0);
});

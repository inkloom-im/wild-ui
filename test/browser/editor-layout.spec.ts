import {expect,test} from '@playwright/test';
test('Alert Dialog starts on cancel, ignores outside click and requires explicit confirm',async({page})=>{
  await page.goto('/#/components/alert-dialog');
  const trigger=page.getByRole('button',{name:'删除草稿'});
  const dialog=page.getByRole('alertdialog');
  await trigger.click();
  await expect(dialog.getByRole('button',{name:'取消'})).toBeFocused();
  await page.mouse.click(4,4);
  await expect(dialog).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(trigger).toBeFocused();
  await expect(page.getByText('草稿仍在')).toBeVisible();
  await trigger.press('Enter');
  await dialog.getByRole('button',{name:'确认删除'}).click();
  await expect(page.getByText('已删除演示草稿')).toBeVisible();
});
test('Sheet reaches each side at narrow widths, retaining unsaved name',async({page})=>{
  await page.setViewportSize({width:390,height:760});
  await page.goto('/#/components/sheet');
  const panel=page.getByRole('dialog',{name:'稿件属性'});
  for(const [label,side] of [['右侧','right'],['左侧','left'],['顶部','top'],['底部','bottom']]){
    await page.getByRole('button',{name:label}).click();
    const trigger=page.getByRole('button',{name:'查看稿件属性'});
    await trigger.click();
    await expect(panel).toHaveAttribute('data-side',side);
    await expect.poll(async()=>{
      const box=await panel.boundingBox();
      if(!box)return Infinity;
      const distance=side==='left'?box.x:side==='right'?390-box.x-box.width:side==='top'?box.y:760-box.y-box.height;
      return Math.abs(distance);
    }).toBeLessThanOrEqual(3);
    const input=panel.getByRole('textbox',{name:'稿件名称'});
    if(side==='right') await input.fill('新命名');
    else await expect(input).toHaveValue('新命名');
    await page.keyboard.press('Escape');
    await expect(trigger).toBeFocused();
  }
});
test('Avatar falls back to initials and retains full name',async({page})=>{
  await page.goto('/#/components/avatar');
  const avatar=page.getByRole('img',{name:'林编辑'});
  await expect(avatar.locator('img')).toBeVisible();
  await page.getByRole('button',{name:'模拟头像加载失败'}).click();
  await expect(avatar.getByText('林',{exact:true})).toBeVisible();
});
test('Aspect Ratio remains bounded and switches between wide and square',async({page})=>{
  await page.setViewportSize({width:320,height:760});
  await page.goto('/#/components/aspect-ratio');
  const frame=page.locator('.rw-aspect-ratio');
  const ratio=()=>frame.evaluate(node=>node.clientWidth/node.clientHeight);
  expect(await ratio()).toBeCloseTo(16/9,1);
  await page.getByRole('button',{name:'方版封面'}).press('Enter');
  expect(await ratio()).toBeCloseTo(1,1);
  expect(await page.locator('body').evaluate(el=>el.scrollWidth)).toBeLessThanOrEqual(320);
});
test('Button Group keeps working controls keyboard-accessible',async({page})=>{
  await page.goto('/#/components/button-group');
  const group=page.getByRole('group',{name:'稿件操作'});
  await group.getByRole('button',{name:'复制'}).press('Enter');
  await expect(page.getByText('已复制成新稿')).toBeVisible();
  await page.keyboard.press('Tab');
  await expect(group.getByRole('button',{name:'置顶'})).toBeFocused();
  await expect(group.getByRole('button',{name:'取消归档'})).toBeDisabled();
});
test('Scroll Area scrolls its contents independently',async({page})=>{
  await page.goto('/#/components/scroll-area');
  const pane=page.getByRole('region',{name:'提交流水'});
  await expect(pane).toHaveCSS('overflow-x','hidden');
  await pane.focus();
  const pageTop=await page.evaluate(()=>window.scrollY);
  await pane.press('PageDown');
  await expect.poll(()=>pane.evaluate(el=>el.scrollTop)).toBeGreaterThan(0);
  expect(await page.evaluate(()=>window.scrollY)).toBe(pageTop);
});

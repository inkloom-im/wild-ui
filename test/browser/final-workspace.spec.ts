import {expect,test} from '@playwright/test';
test('Carousel selects real slides and stops at the bounds',async({page})=>{
  await page.goto('/#/components/carousel');
  const view=page.getByRole('region',{name:'封面备选'});
  await expect(view.getByRole('button',{name:'上一张'})).toBeDisabled();
  await view.press('ArrowRight');await expect(view.getByRole('group',{name:'城市靛蓝'})).toBeVisible();
  await view.press('End');await expect(view.getByRole('button',{name:'下一张'})).toBeDisabled();
});
test('Resizable keeps editor state and honors keyboard and pointer limits',async({page})=>{
  await page.setViewportSize({width:390,height:760});await page.goto('/#/components/resizable');
  const handle=page.getByRole('separator',{name:'调整编辑与预览比例'});
  const title=page.getByRole('textbox',{name:'草稿标题'});await title.fill('现场修改');
  await handle.press('Home');await expect(handle).toHaveAttribute('aria-valuenow','25');
  await handle.press('Shift+ArrowRight');await expect(handle).toHaveAttribute('aria-valuenow','35');
  const box=await handle.boundingBox();if(!box)throw Error('Separator is missing');
  await page.mouse.move(box.x+box.width/2,box.y+box.height/2);await page.mouse.down();
  await page.mouse.move(387,box.y+box.height/2,{steps:4});await page.mouse.up();
  await expect(handle).toHaveAttribute('aria-valuenow','75');
  await expect(title).toHaveValue('现场修改');
});
test('Menubar opens command groups with the keyboard',async({page})=>{
  await page.goto('/#/components/menubar');
  const bar=page.getByRole('menubar',{name:'稿件命令'});
  const file=bar.getByRole('menuitem',{name:'文件',exact:true});
  await file.focus();await page.keyboard.press('ArrowRight');
  const edit=bar.getByRole('menuitem',{name:'编辑',exact:true});
  await expect(edit).toBeFocused();
  await page.keyboard.press('Enter');await page.getByRole('menuitem',{name:'校对稿件'}).press('Enter');
  await expect(page.getByText('已开启稿件校对',{exact:true})).toBeVisible();
});
test('Navigation Menu opens links and follows a real route',async({page})=>{
  await page.goto('/#/components/navigation-menu');
  const nav=page.getByRole('navigation',{name:'工作区导航'});
  const trigger=nav.getByRole('button',{name:'资源',exact:true});
  await trigger.press('Enter');
  await page.getByRole('link',{name:'封面备选',exact:true}).press('Enter');
  await expect(page).toHaveURL(/components\/carousel$/);
});

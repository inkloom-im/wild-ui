import { selectChoice } from '../select-choice';
import {test,expect,type Page} from '@playwright/test';
const open=(page:Page,id:string)=>page.goto('/#/patterns/1.3/'+id);
const button=(page:Page,name:string)=>page.getByRole('button',{name,exact:true});
const palettes=['original','dark','mono','industrial','forest','ocean','contrast'];
for(const palette of palettes)for(const density of ['comfortable','compact','spacious'])for(const mode of ['light','dark']){
  test('interaction surface '+[palette,density,mode].join(' '),async({page:p})=>{
    await open(p,'design');
    await selectChoice(p.getByRole('combobox',{name:'配色'}),palette);
    await selectChoice(p.getByRole('combobox',{name:'密度'}),density);
    if(mode==='dark')await p.getByRole('switch',{name:'深色'}).press('Space');
    const panel=p.locator('.wild-cards');
    await expect(panel).toHaveAttribute('data-rw-theme',palette==='dark'?'dark':mode);
    await expect(panel).toHaveAttribute('data-rw-density',density);
    await expect(panel).toHaveAttribute('data-rw-palette',palette);
    const slider=panel.getByRole('slider').first();
    await slider.press('ArrowRight');await expect(slider).toHaveValue('46');
    await expect(panel.getByRole('slider').nth(1)).toBeDisabled();
    await expect(panel.getByRole('textbox').nth(2)).toHaveAttribute('aria-invalid','true');
    await expect(panel.getByRole('button').last()).toBeDisabled();
    expect(await slider.evaluate(el=>getComputedStyle(el).appearance)).toBe('none');
  });
}
for(const name of ['models','arena','runs','prompt','monitor','design'])for(const width of [320,390,640,1024]){
  test('reflow '+name+' '+width,async({page:p})=>{
    const errors:string[]=[];p.on('pageerror',e=>errors.push(e.message));
    await p.setViewportSize({width,height:720});await open(p,name);
    await expect(p.locator('.wild-scene h2').first()).toBeVisible();
    if(name==='models')await expect(p.getByText('已载入 100 行')).toBeVisible();
    expect(await p.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width+1);
    const nav=p.getByRole('navigation',{name:'场景'});
    await expect(nav.locator('[aria-current=page]')).toHaveCount(1);
    await nav.locator('a').last().press('Enter');await expect(p.getByText('组件设计实验室',{exact:true})).toBeVisible();
    expect(errors).toEqual([]);
  });
}
test('model toolbar stays flat and secondary actions depress on contact',async({page:p})=>{
  await open(p,'models');
  await expect(p.getByText('已载入 100 行')).toBeVisible();
  await expect(p.locator('.system-page')).toHaveAttribute('data-rw-recipe','product');
  for(const name of ['添加条件','添加分组','清除筛选','刷新']){
    await expect(button(p,name)).toHaveCSS('box-shadow','none');
  }
  const add=button(p,'添加条件');
  await add.hover();
  await p.mouse.down();
  await expect(add).toHaveCSS('transform',/matrix\(.*?, 0, 1\)/);
  await expect(add).toHaveCSS('box-shadow',/inset/);
  await p.mouse.up();
  await p.mouse.move(0,0);
  await expect(add).toHaveCSS('box-shadow','none');
  await expect(add).toHaveCSS('transform','none');
  await expect(button(p,'移除条件')).toHaveCSS('box-shadow','none');
});
for(const width of [320,1280])test('nested filter controls '+width,async({page:p})=>{
  await p.setViewportSize({width,height:850});
  await open(p,'models');
  const groups=p.locator('.rw-query');
  const joins=p.getByRole('group',{name:'条件关系'});
  await button(p,'添加分组').click();
  const child=groups.nth(1);
  const add=child.getByRole('button',{name:'添加条件'});
  const before=await add.boundingBox();
  await joins.nth(1).getByRole('radio',{name:'AND'}).press('ArrowRight');
  await expect(joins.nth(1).getByRole('radio',{name:'OR'})).toBeChecked();
  await expect(joins.first().getByRole('radio',{name:'AND'})).toBeChecked();
  expect((await add.boundingBox())?.x).toBe(before?.x);
  await add.click();
  await expect(child.getByLabel('条件值')).toBeVisible();
  expect(await p.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width+1);
  await button(p,'移除条件').click();
  await expect(child.getByLabel('条件值')).toHaveCount(0);
  await button(p,'移除分组').click();
  await expect(groups).toHaveCount(1);
});
test('server cursor, last page and conditional query persist across refresh',async({page:p})=>{
  await open(p,'models');await button(p,'加载下一页').click();
  await expect(p.getByText('已载入 200 行')).toBeVisible();
  await button(p,'末 100 条').click();await expect(p.getByRole('gridcell',{name:'Atlas 999901',exact:true})).toBeVisible();
  await button(p,'添加条件').click();await selectChoice(p.getByRole('combobox',{name:'字段',exact:true}),'模型名');
  await p.getByLabel('条件值').fill('Atlas 701');await button(p,'应用筛选').click();
  await expect(p.getByText('已载入 1 行')).toBeVisible();await p.reload();
  await expect(p.getByText('已载入 1 行')).toBeVisible();await button(p,'清除筛选').click();
  await expect(p.getByText('已载入 100 行')).toBeVisible();
});
test('inline change, undo, redo, conflict review and retry',async({page:p})=>{
  await open(p,'models');
  const cell=p.locator('[data-xy="0-1"]');
  await cell.dblclick();await cell.locator('input').fill('54');await cell.locator('input').press('Enter');
  await expect(cell).toHaveText('54');
  await button(p,'撤销').click();await expect(cell).not.toHaveText('54');await button(p,'重做').click();
  await p.getByRole('switch',{name:'模拟首行冲突'}).press('Space');await button(p,'保存 1 项').click();
  await button(p,'保留本地').click();await button(p,'保存 1 项').click();
  await expect(p.getByText('已保存 1 · 失败 0')).toBeVisible();
});
test('resume and deduplicate comparison',async({page:p})=>{
  await open(p,'arena');await button(p,'开始对比').click();
  await expect(p.getByText('已完成',{exact:true})).toHaveCount(2);
  await expect(p.getByText('工具请求')).toHaveCount(2);
  await expect(p.locator('article strong')).toHaveCount(2);
  await p.getByLabel('检索回复').fill('Atlas');await expect(p.locator('article')).toHaveCount(1);
});
test('execution approval survives refresh',async({page:p})=>{
  await open(p,'runs');for(let i=0;i<4;i++)await button(p,'继续执行').click();
  await expect(button(p,'批准')).toBeEnabled();await p.reload();await button(p,'批准').click();
  await expect(button(p,'批准')).toHaveCount(0);
  await button(p,'继续执行').click();await expect(p.locator('li').last()).toContainText('人工审批通过');
});
test('document recovery and version preview',async({page:p})=>{
  await open(p,'prompt');await button(p,'保存版本').click();
  await p.getByLabel('提示词',{exact:true}).fill('new');await p.reload();
  await expect(p.getByLabel('提示词',{exact:true})).toHaveValue('new');
  await selectChoice(p.getByRole('combobox',{name:'历史版本'}),'V1');await button(p,'采用修改').click();
  await expect(p.getByLabel('提示词',{exact:true})).toHaveValue(/system/);
});

test('local comparison history is opt-in, searchable and removable',async({page:p})=>{
  await open(p,'arena');
  const opt=p.getByRole('switch',{name:'保存模拟问答到本机'});
  await expect(opt).not.toBeChecked();await opt.press('Space');
  await button(p,'开始对比').click();
  await expect(p.getByText('历史问答 · 2')).toBeVisible();
  await p.reload();await opt.press('Space');
  await p.getByLabel('检索回复').fill('Atlas');
  await expect(p.getByText('历史问答 · 1')).toBeVisible();
  await button(p,'清除本机问答').click();
  await expect(p.getByText('历史问答 · 0')).toBeVisible();
});

import {test,expect,type Page} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
const button=(p:Page,name:string)=>p.getByRole('button',{name,exact:true});
const editor=(p:Page)=>p.getByRole('textbox',{name:'协作草稿'});
async function open(p:Page){
  await p.goto('/#/patterns/2.0');await expect(editor(p)).toBeVisible();
}
test('selected workspace keys stay raised until contact, disabled Save keeps a short rim',async({page:p})=>{
  await p.setViewportSize({width:834,height:807});
  await p.emulateMedia({reducedMotion:'no-preference',forcedColors:'none'});
  await open(p);
  const rim=/ 0px 4px 0px 0px(?:,|$)/;
  const shortRim=/ 0px 2px 0px 0px(?:,|$)/;
  const sync=button(p,'自动同步'),save=button(p,'保存文本');
  await expect(sync).toHaveAttribute('aria-pressed','true');
  for(const label of ['协作文本','搭建工作台','设计参数','重新读取','自动同步']){
    await expect(button(p,label)).toHaveCSS('box-shadow',rim);
  }
  await expect(save).toBeDisabled();
  await expect(save).toHaveCSS('box-shadow',shortRim);
  await sync.hover();
  await expect(sync).toHaveCSS('box-shadow',/ 0px 6px 0px 0px/);
  await p.mouse.down();
  await expect(sync).toHaveCSS('transform',/matrix\(.*?, 0, 4\)/);
  await expect(sync).not.toHaveCSS('box-shadow',rim);
  await p.mouse.up();
  await p.mouse.move(0,0);
  await expect(sync).toHaveAttribute('aria-pressed','false');
  await expect(sync).toHaveCSS('box-shadow',rim);
  await editor(p).fill('Draft');
  await expect(save).toBeEnabled();
  await expect(save).toHaveCSS('box-shadow',rim);
  await save.click();
  await expect(save).toBeDisabled();
  await expect(save).toHaveCSS('box-shadow',shortRim);
  await p.getByRole('switch',{name:'深色'}).press('Space');
  await button(p,'设计参数').click();
  await p.getByRole('slider',{name:/面板投影/}).press('Home');
  await expect(button(p,'设计参数')).toHaveCSS('box-shadow',rim);
  await expect(button(p,'恢复默认')).toHaveCSS('box-shadow',rim);
});
test('two tabs receive updates, detect overlapping edits and keep the chosen draft',async({page:p,context})=>{
  const q=await context.newPage();await open(p);await open(q);
  await button(q,'自动同步').click();await editor(q).fill('B');
  await editor(p).fill('A');
  await expect(q.getByText('同一段发生冲突')).toBeVisible();
  await expect(editor(q)).toHaveValue('B');await button(q,'保留草稿').click();
  await button(q,'保存文本').click();
  await expect(editor(p)).toHaveValue('B');await p.reload();await expect(editor(p)).toHaveValue('B');
});
test('non-overlapping edits merge and propagate',async({page:p,context})=>{
  const q=await context.newPage();await open(p);await open(q);
  await button(q,'自动同步').click();
  const original=await editor(q).inputValue();
  await editor(q).fill('first'+original);await editor(p).fill(original+'last');
  await expect(editor(q)).toHaveValue('first'+original+'last');
  await button(q,'保存文本').click();await expect(editor(p)).toHaveValue('first'+original+'last');
});
test('template and custom settings survive reload and synchronize to another window',async({page:p,context})=>{
  const q=await context.newPage();await open(p);await open(q);
  for(const x of [p,q])await button(x,'搭建工作台').click();
  await button(p,'套用周报').click();await button(p,'+ 说明').click();
  await p.getByLabel('正文',{exact:true}).fill('Published note');
  await button(p,'上移').press('Enter');await button(p,'通栏').click();
  await button(p,'保存布局').click();await expect(q.getByText('Published note',{exact:true}).first()).toBeVisible();
  await p.reload();await button(p,'搭建工作台').click();await button(p,'预览布局').click();
  await expect(p.locator('.rw-v2-stage:visible').getByText('Published note')).toBeVisible();
});
test('invalid imported layouts leave preview intact',async({page:p})=>{
  await open(p);await button(p,'搭建工作台').click();await p.getByText('导入与导出').click();
  await button(p,'导出 JSON').click();const source=p.getByLabel('JSON',{exact:true});
  const initial=JSON.parse(await source.inputValue());initial.blocks[0].kind='unknown';
  await source.fill(JSON.stringify(initial));await button(p,'导入 JSON').click();
  await expect(p.getByRole('alert')).toContainText('不受支持');
  await expect(p.locator('.rw-v2-stage:visible section')).toHaveCount(3);
});
for(const width of [320,768,1366])for(const item of ['协作文本','搭建工作台','设计参数']){
  test('platform accessibility '+item+' '+width,async({page:p})=>{
    await p.setViewportSize({width,height:920});await open(p);await button(p,item).click();
    expect(await p.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width+1);
    const result=await new AxeBuilder({page:p}).include('main').withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']).analyze();
    expect(result.violations.map(v=>[v.id,v.nodes[0].html,v.nodes[0].failureSummary])).toEqual([]);
  });
}

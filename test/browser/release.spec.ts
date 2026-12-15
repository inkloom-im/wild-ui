import { selectChoice } from '../select-choice';
import {test,expect,type Page} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const open=(p:Page,name:string)=>p.getByRole('navigation',{name:'模型运营'}).getByRole('button',{name,exact:true}).click();
test.beforeEach(async({page})=>{
  await page.goto('/#/patterns/v1');
  await expect(page.getByRole('heading',{name:'模型运营体验台'})).toBeVisible();
});
test('grid range edits, history and saved view',async({page:p})=>{
  const cell=(id:string)=>p.locator('[data-cell="'+id+'"]');
  await cell('0-1').click();
  await cell('0-1').press('Shift+ArrowDown');
  await p.getByLabel('批量新值').fill('310');
  await p.getByText('填充所选').click();
  await expect(cell('1-1')).toHaveText('310');
  await p.getByText('撤销',{exact:true}).click();
  await expect(cell('1-1')).toHaveText('108');
  await p.getByText('重做',{exact:true}).click();
  await expect(cell('0-1')).toHaveText('310');
  await cell('0-1').click();
  await cell('0-1').evaluate(td=>{
    const data=new DataTransfer();data.setData('text/plain','20\ninvalid');
    const event=new Event('paste',{bubbles:true,cancelable:true});
    Object.defineProperty(event,'clipboardData',{value:data});td.dispatchEvent(event);
  });
  await expect(p.getByText(/未修改/)).toBeVisible();
  await expect(cell('0-1')).toHaveText('310');
  await p.getByLabel('筛选数据').fill('Cedar');
  await p.getByRole('button',{name:'保存视图',exact:true}).click();
  await p.reload();
  await p.getByText('恢复视图',{exact:true}).click();
  await expect(cell('0-0')).toContainText('Cedar');
});
test('wizard protects private values and updates the model directory',async({page:p})=>{
  await open(p,'分步注册');
  const next=p.getByText('下一步',{exact:true});
  await next.click();
  await expect(p.getByRole('alert')).toHaveText('请填写名称');
  await p.getByLabel('模型名称').fill('Test model');
  await next.click();
  await selectChoice(p.getByRole('combobox',{name:'供应商'}),'托管');
  await p.getByLabel(/测试口令/).fill('demo-only');
  expect(await p.evaluate(()=>localStorage.getItem('wild:registration'))).not.toContain('demo-only');
  await next.click();await next.click();
  await p.getByText('确认提交',{exact:true}).click();
  await expect(p.getByText('提交成功',{exact:true})).toBeVisible();
  await open(p,'高级编辑');
  await expect(p.locator('[data-cell="0-0"]')).toContainText('Test model');
});
test('stream recovery, artifact revision and chart export',async({page:p})=>{
  await open(p,'智能任务');
  await p.getByText('并行对比',{exact:true}).click();
  await p.getByText('继续生成',{exact:true}).click();
  await expect(p.getByText(/续传完成/)).toBeVisible();
  await p.getByText('新建分支',{exact:true}).click();
  await expect(p.getByText(/初稿 → 分支/)).toBeVisible();
  await p.getByText('确认应用模拟变更').click();
  await expect(p.getByText(/模拟写入成功/)).toBeVisible();
  await open(p,'指标分析');
  for(const k of ['环形','热力','雷达','散点','漏斗','仪表','双轴'])await p.getByRole('button',{name:k,exact:true}).click();
  await p.getByRole('button',{name:'3 时',exact:true}).click();
  await expect(p.getByText(/3 时 · 各区域/)).toBeVisible();
  const file=p.waitForEvent('download');
  await p.getByText('导出 SVG').click();
  expect((await file).suggestedFilename()).toMatch(/svg$/);
});
test('100k rows stay bounded through long jumps',async({page:p})=>{
  await open(p,'十万行');
  const list=p.locator('.rw-data-table[data-virtualized]');
  await expect(list).toBeVisible();
  for(let i=0;i<30;i++)await list.evaluate((el,i)=>{el.scrollTop=el.scrollHeight*((i%6)/5);},i);
  await expect(list.getByText('Atlas 100000',{exact:true})).toBeVisible();
  expect(await list.locator('tbody tr').count()).toBeLessThan(100);
});
test('1.0 narrow-screen WCAG checks',async({page:p})=>{
  test.setTimeout(100000);
  await p.setViewportSize({width:390,height:844});
  for(const name of ['高级编辑','分步注册','智能任务','指标分析','视觉对照','十万行']){
    await open(p,name);
    expect.soft(await p.evaluate(()=>document.documentElement.scrollWidth),name).toBeLessThanOrEqual(390);
    const result=await new AxeBuilder({page:p}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']).analyze();
    expect.soft(result.violations.map(v=>[v.id,v.nodes[0].target,v.nodes[0].failureSummary]),name).toEqual([]);
  }
});

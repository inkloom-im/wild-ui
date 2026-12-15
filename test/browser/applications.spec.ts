import {test,expect,type Page} from '@playwright/test';
import { selectChoice } from '../select-choice';
import {zipSync,strToU8} from 'fflate';
import AxeBuilder from '@axe-core/playwright';

const button=(p:Page,name:string)=>p.getByRole('button',{name,exact:true});
async function show(p:Page,name:string){
  await p.goto('/#/patterns/1.1');
  await p.getByRole('navigation',{name:'功能区'}).getByText(name,{exact:true}).click();
  await expect(p.locator('section.rw-arrive')).toHaveAttribute('aria-label',name);
}
for(const name of ['虚拟编辑','千轮对话','设计系统','表单设计','并行会话','工作流','工作空间','联动图表','移动端']){
  test(name+' keyboard and WCAG 2.2 AA at 390',async({page:p})=>{
    await p.setViewportSize({width:390,height:844});
    await show(p,name);
    const panel=p.locator('section.rw-arrive');
    await expect(panel).toBeVisible();
    expect(await p.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(391);
    await p.keyboard.press('Tab');
    await panel.evaluate(async el=>{await Promise.allSettled(el.getAnimations().map(a=>a.finished));});
    const r=await new AxeBuilder({page:p}).include('section.rw-arrive').withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']).analyze();
    expect(r.violations.map(v=>[v.id,v.nodes.slice(0,3).map(n=>n.target)])).toEqual([]);
  });
}
test('virtual commit undo and rollback on failure',async({page:p})=>{
  await show(p,'虚拟编辑');
  const cell=p.locator('[data-pos="0-1"]');
  await cell.dblclick();await cell.locator('input').fill('41');await cell.locator('input').press('Enter');
  await expect(cell).toHaveText('41');await button(p,'撤销').click();
  await expect(cell).toHaveText('100');
  await button(p,'重做').click();
  await expect(cell).toHaveText('41');
  await expect(button(p,'撤销')).toBeEnabled();
  await p.getByRole('checkbox',{name:'保存失败',exact:true}).press('Space');await cell.press('Enter');await cell.locator('input').fill('441');
  await cell.locator('input').press('Enter');await expect(p.getByText('保存失败，已回滚')).toBeVisible();
  await expect(cell).toHaveText('41');
  await p.locator('.rw-window-grid').evaluate(el=>el.scrollTop=el.scrollHeight);
  await expect(p.getByText('Atlas 100000',{exact:true})).toBeVisible();
  expect(await p.locator('.rw-window-grid tbody tr').count()).toBeLessThan(26);
});
test('remote page and search',async({page:p})=>{
  await show(p,'虚拟编辑');
  await button(p,'模拟服务端分页').click();await p.getByLabel('检索行').fill('Atlas 99999');
  await expect(p.getByText('Atlas 99999',{exact:true})).toBeVisible();
  await expect(p.locator('[data-pos="1-0"]')).toHaveCount(0);
});
test('cascading registration with calculation',async({page:p})=>{
  await show(p,'表单设计');
  await button(p,'下一步').click();await expect(p.getByText(/请检查输入/)).toBeVisible();
  await p.locator('form input').first().fill('Atlas');
  await selectChoice(p.getByRole('combobox',{name:'区域',exact:true}), '华东');
  await selectChoice(p.getByRole('combobox',{name:'节点',exact:true}), '上海');await button(p,'下一步').click();
  await p.locator('form input').first().fill('25');await p.locator('form input').nth(1).fill('4');
  await button(p,'提交').click();await expect(p.locator('section.rw-arrive pre').last()).toContainText('"total": 100');
});
test('interruption and resume',async({page:p})=>{
  await show(p,'并行会话');await button(p,'模拟中断').click();
  await p.getByLabel('会话草稿').fill('Hello');await button(p,'发送').click();
  await button(p,'续传').click();await expect(p.locator('.rw-thread').first()).toContainText('吞吐量',{timeout:12000});
});
test('agent approval and bounded execution',async({page:p})=>{
  await show(p,'工作流');await button(p,'运行工作流').click();
  await button(p,'批准').click();await expect(p.locator('[data-node="e"]')).toHaveAttribute('data-run','success');
});
test('persist docking and operate keyboard shortcut',async({page:p})=>{
  await show(p,'工作空间');await button(p,'调整布局').click();await button(p,'调整大小项目文件').press('ArrowLeft');
  await button(p,'保存布局').click();expect(await p.evaluate(()=>JSON.parse(localStorage['wild:desk11']).files.w)).toBe(7);
  await p.keyboard.press('Control+Alt+b');await expect(p.locator('.rw-metric')).toHaveCount(2);
});
test('bottom menu and image viewer',async({page:p})=>{
  await show(p,'移动端');await button(p,'快捷操作').click();await button(p,'定时任务').click();
  const hour=p.getByRole('dialog').getByRole('listbox',{name:'时',exact:true});
  await hour.press('End');
  await hour.press('PageUp');await hour.press('PageUp');
  await expect(hour.getByRole('option',{name:'17',selected:true})).toBeVisible();
  await p.keyboard.press('Escape');await expect(p.getByText(/17 时/)).toBeVisible();
  await button(p,'资源').click();await button(p,'放大').click();await expect(button(p,'重置缩放')).toHaveText('150%');
});
for(const kind of ['trend','box','gantt','treemap','sankey'])test('metric '+kind+' can export SVG',async({page:p})=>{
  await show(p,'联动图表');await button(p,kind).click();
  const download=p.waitForEvent('download');await button(p,'SVG').first().click();
  expect((await download).suggestedFilename()).toMatch(/\.svg$/);
});

for(const ext of ['csv','xlsx'])test(ext+' maps spreadsheet columns and imports rows',async({page:p})=>{
  await show(p,'虚拟编辑');
  const csv='limit,model\n200,Orbit';
  const workbook=zipSync({
    'xl/sharedStrings.xml':strToU8('<sst><si><t>model</t></si><si><t>Orbit</t></si></sst>'),
    'xl/worksheets/sheet1.xml':strToU8('<worksheet><sheetData><row><c r="A1" t="inlineStr"><is><t>limit</t></is></c><c r="B1" t="s"><v>0</v></c></row><row><c r="A2"><v>200</v></c><c r="B2" t="s"><v>1</v></c></row></sheetData></worksheet>')
  });
  await p.locator('input[type=file]').first().setInputFiles({name:'models.'+ext,mimeType:'application/octet-stream',buffer:ext==='csv'?Buffer.from(csv):Buffer.from(workbook)});
  await p.getByRole('button',{name:/确认导入/}).click({timeout:7000});
  await expect(p.locator('[data-pos="0-0"]')).toHaveText('Orbit');
  await expect(p.locator('[data-pos="0-1"]')).toHaveText('200');
});
test('preserves layout across reload but clears search',async({page:p})=>{
  await show(p,'虚拟编辑');
  await p.getByText('列与个人视图').click();await p.getByRole('checkbox',{name:'地区',exact:true}).press('Space');
  await p.getByLabel('检索行').fill('Atlas 10');await p.reload();
  await expect(p.locator('.rw-window-grid th')).toHaveCount(4);
  await expect(p.getByLabel('检索行')).toHaveValue('');
});
test('multi-row paste rejects invalid values atomically',async({page:p})=>{
  await show(p,'虚拟编辑');
  const cell=p.locator('[data-pos="0-1"]');
  await cell.click();
  await cell.evaluate(td=>{
    const data=new DataTransfer();data.setData('text/plain','22\n-2');
    const e=new Event('paste',{bubbles:true,cancelable:true});Object.defineProperty(e,'clipboardData',{value:data});td.dispatchEvent(e);
  });
  await expect(p.locator('[data-pos="1-1"]')).toHaveAttribute('aria-invalid','true');
  await expect(cell).toHaveText('100');
});


test('virtual enum and boolean cells use themed listboxes without committing while navigating',async({page:p})=>{
  await show(p,'虚拟编辑');
  const region=p.locator('[data-pos="0-2"]');
  await expect(region).toHaveText('杭州');
  await region.press('Enter');
  const listbox=p.getByRole('listbox');
  await expect(listbox.locator('..')).toHaveClass(/rw-themed-select-popup/);
  await p.keyboard.press('ArrowDown');
  await expect(p.getByRole('button',{name:'撤销',exact:true})).toBeDisabled();
  await p.keyboard.press('Escape');
  await expect(region).toHaveText('杭州');
  await expect(region).toBeFocused();
  await region.press('Enter');
  await p.keyboard.press('ArrowDown');
  await p.keyboard.press('Enter');
  await expect(region).toHaveText('成都');
  await expect(region).toBeFocused();
  await p.getByRole('button',{name:'撤销',exact:true}).click();
  await expect(region).toHaveText('杭州');

  const table=p.getByRole('table',{name:/模型额度表/});
  await expect(table).toHaveAttribute('aria-busy','false');
  const live=p.locator('[data-pos="0-3"]');
  await live.dblclick();
  await listbox.getByRole('option',{name:'true',exact:true}).click();
  await expect(live).toHaveText('true');
  await expect(live).toBeFocused();
  await expect(table).toHaveAttribute('aria-busy','false');
  await live.press('Enter');
  await expect(listbox).toBeVisible();
  await p.getByRole('textbox',{name:'检索行'}).click();
  await expect(listbox).not.toBeVisible();
  await expect(live).toHaveText('true');
  await expect(p.getByRole('textbox',{name:'检索行'})).toBeFocused();
});

test('worksheet and optional spreadsheet column mappings preserve integer choices',async({page:p})=>{
  await show(p,'虚拟编辑');
  const sheet=(model:string,limit:number)=>strToU8(
    '<worksheet><sheetData><row><c r="A1" t="inlineStr"><is><t>model</t></is></c><c r="B1" t="inlineStr"><is><t>limit</t></is></c></row>'+
    '<row><c r="A2" t="inlineStr"><is><t>'+model+'</t></is></c><c r="B2"><v>'+limit+'</v></c></row></sheetData></worksheet>',
  );
  const workbook=zipSync({
    'xl/worksheets/sheet1.xml':sheet('Local',200),
    'xl/worksheets/sheet2.xml':sheet('Remote',320),
  });
  await p.locator('input[type=file]').first().setInputFiles({name:'models.xlsx',mimeType:'application/octet-stream',buffer:Buffer.from(workbook)});
  const worksheet=p.getByRole('combobox',{name:'工作表',exact:true});
  await expect(worksheet).toHaveText('sheet1.xml');
  await worksheet.click();
  await p.getByRole('option',{name:'sheet2.xml',exact:true}).click();
  await expect(p.getByRole('cell',{name:'Remote',exact:true})).toBeVisible();

  const mapping=p.getByRole('combobox',{name:'限额',exact:true});
  await mapping.click();
  await p.getByRole('option',{name:'—',exact:true}).click();
  await expect(mapping).toHaveText('—');
  await mapping.click();
  await p.getByRole('option',{name:'limit',exact:true}).click();
  await p.getByRole('button',{name:/确认导入/}).click();
  await expect(p.locator('[data-pos="0-0"]')).toHaveText('Remote');
  await expect(p.locator('[data-pos="0-1"]')).toHaveText('320');
});

test('virtual date and numeric editors hide stock menus without losing commit and focus', async ({ page: p }) => {
  await show(p, '虚拟编辑');
  const cell = p.locator('[data-pos="0-4"]');
  await cell.press('Enter');
  const date = cell.getByRole('textbox', { name: '生效日', exact: true });
  await expect(cell.locator('input[type="date"]')).toHaveCount(0);
  await date.fill('2026-02-30');
  await date.press('Enter');
  await expect(cell).toHaveAttribute('aria-invalid', 'true');
  await date.fill('2026-12-13');
  await cell.getByRole('button', { name: '日历：生效日', exact: true }).press('Enter');
  const calendar = p.getByRole('dialog', { name: '日历：生效日', exact: true });
  await calendar.getByRole('button', { name: /12月20日/ }).click();
  await expect(date).toHaveValue('2026-12-20');
  await expect(date).toBeFocused();
  await date.press('Enter');
  await expect(cell).toHaveText('2026-12-20');
  await expect(cell).toBeFocused();
  await expect(p.getByRole('table', { name: /模型额度表/ })).toHaveAttribute('aria-busy', 'false');
  const count = p.locator('[data-pos="0-1"]');
  await count.press('Enter');
  const numeric = count.getByRole('spinbutton');
  await expect(numeric).toHaveCSS('appearance', 'textfield');
  await numeric.press('ArrowUp');
  await expect(numeric).toHaveValue('101');
  await numeric.press('Enter');
  await expect(count).toHaveText('101');
});

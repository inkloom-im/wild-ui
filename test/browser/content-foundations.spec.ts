import {expect,test} from '@playwright/test';
test('Code Block copies the exact config and keeps text intact',async({page,context})=>{
  await context.grantPermissions(['clipboard-read','clipboard-write']);
  await page.goto('/#/components/code-block');
  const code=page.getByLabel('素材导出参数',{exact:true});
  await page.getByRole('region',{name:'交互预览'}).getByRole('button',{name:'复制代码'}).press('Enter');
  await expect(page.getByRole('status').filter({hasText:'已复制'})).toBeVisible();
  expect(await page.evaluate(()=>navigator.clipboard.readText())).toBe(await code.textContent());
});
test('Label focuses its field and required validation remains native',async({page})=>{
  await page.goto('/#/components/label');
  await page.getByText('预设名称 *',{exact:true}).click();
  const field=page.getByRole('textbox',{name:'预设名称'});
  await expect(field).toBeFocused();
  await page.getByRole('button',{name:'保存预设'}).click();
  expect(await field.evaluate(el=>(el as HTMLInputElement).validity.valueMissing)).toBe(true);
  await field.fill('冬日封面');await field.press('Enter');
  await expect(page.getByText('已保存：冬日封面')).toBeVisible();
});
test('Table preserves semantic headers and scrolls in a small viewport',async({page})=>{
  await page.setViewportSize({width:320,height:740});
  await page.goto('/#/components/table');
  const region=page.getByRole('region',{name:'媒体处理用量'});
  const table=region.getByRole('table',{name:'批次资源单'});
  await expect(table.getByRole('rowheader',{name:'总计'})).toBeVisible();
  await expect(table.getByRole('columnheader',{name:'消耗额度'})).toBeVisible();
  await region.focus();
  await expect(region).toBeFocused();
  await region.press('ArrowRight');
  await expect.poll(()=>region.evaluate(el=>el.scrollLeft)).toBeGreaterThan(0);
});

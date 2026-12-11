import {expect,test} from '@playwright/test';

test('Terminal follows when pinned, leaves history in place, and jumps back',async({page,context})=>{
  await context.grantPermissions(['clipboard-read','clipboard-write']);
  await page.setViewportSize({width:320,height:760});
  await page.goto('/#/components/terminal');
  const pane=page.getByRole('region',{name:'封面验收日志输出'});
  const gap=()=>pane.evaluate(el=>el.scrollHeight-el.scrollTop-el.clientHeight);
  await expect.poll(gap).toBeLessThanOrEqual(2);
  await pane.evaluate(el=>{el.scrollTop=0;});
  await expect(page.getByRole('button',{name:'回到最新日志'})).toBeVisible();
  const add=page.getByRole('button',{name:'追加一条日志'});
  await add.click();
  await expect.poll(()=>pane.evaluate(el=>el.scrollTop)).toBe(0);
  await page.getByRole('button',{name:'回到最新日志'}).press('Enter');
  await expect(pane).toBeFocused();
  await expect.poll(gap).toBeLessThanOrEqual(2);
  await add.click();
  await expect.poll(gap).toBeLessThanOrEqual(2);
  await page.getByRole('button',{name:'复制日志'}).click();
  await expect(page.getByRole('region',{name:'封面验收日志',exact:true}).getByRole('status')).toHaveText('已复制当前日志。');
  expect(await page.evaluate(()=>navigator.clipboard.readText())).toContain('复核帧 2');
  expect(await page.locator('body').evaluate(el=>el.scrollWidth)).toBeLessThanOrEqual(320);
  await page.getByRole('button',{name:'查看空日志'}).click();
  await expect(pane.getByText('暂无日志。')).toBeVisible();
});

test('Subagent keeps assignment, shows attempts separately, and waits for receipt',async({page})=>{
  await page.goto('/#/components/subagent');
  const panel=page.getByRole('region',{name:'封面验收子任务'});
  await panel.getByRole('button',{name:/查看执行记录/}).press('Space');
  await expect(panel.getByText('版权标注未找到。')).toBeVisible();
  await panel.getByRole('button',{name:'启动复测'}).press('Enter');
  await expect(panel.getByRole('button',{name:'接收复测回执'})).toBeFocused();
  await expect(panel.getByText('执行中',{exact:true})).toBeVisible();
  await expect(panel.getByText('版权标注未找到。')).toHaveCount(0);
  await panel.getByRole('button',{name:'接收复测回执'}).click();
  await expect(panel.getByText('已交付')).toBeVisible();
  await expect(panel.getByText('版权标注校验通过。')).toBeVisible();
});

test('public workflow records update without collapsing and support keyboard',async({page})=>{
  await page.setViewportSize({width:320,height:760});
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/#/components/chain-of-thought');
  const trigger=page.getByRole('button',{name:/公开执行记录/});
  const list=page.getByRole('list',{name:'公开执行记录明细'});
  await expect(list).toBeHidden();
  await trigger.press('Enter');
  await expect(trigger).toBeFocused();
  await expect(trigger).toHaveAttribute('aria-expanded','true');
  await expect(list.getByText('受阻')).toBeVisible();
  await page.getByRole('button',{name:'载入复测回执'}).click();
  await expect(list.getByText('受阻')).toHaveCount(0);
  await expect(list.getByText(/未发布任何内容/)).toBeVisible();
  await expect(trigger).toHaveAttribute('aria-expanded','true');
  await trigger.press('Space');
  await expect(list).toBeHidden();
});

import {expect,test} from '@playwright/test';
test('Bubble retries just one reply and leaves the original message intact',async({page})=>{
  await page.goto('/#/components/bubble');
  const editor=page.getByRole('article',{name:'编辑'});
  await editor.getByRole('button',{name:'重发回复'}).press('Enter');
  await expect(editor.getByRole('status')).toHaveText('已送达');
  await expect(page.getByRole('group',{name:'审稿对话'})).toBeFocused();
  await expect(page.getByRole('article',{name:'审稿人'})).toContainText('请换回原图');
});
test('Message Notice supports read and dismiss as independent actions',async({page})=>{
  await page.goto('/#/components/message-notice');
  const notice=page.getByRole('article',{name:'素材检验报告'});
  await notice.getByRole('button',{name:'标为已读'}).press('Enter');await expect(notice).toContainText('已标记为已读');
  await notice.getByRole('button',{name:'收起通知'}).press('Enter');await expect(notice).toBeHidden();
  const restore=page.getByRole('button',{name:'恢复通知'});
  await expect(restore).toBeFocused();
  await restore.press('Enter');await expect(notice).toContainText('已标记为已读');
});
test('Chart retains labeled data when switching periods on mobile',async({page})=>{
  await page.setViewportSize({width:320,height:780});await page.goto('/#/components/chart');
  const bar = page.getByRole('listitem').filter({hasText:'生成预览'}).locator('.rw-chart-fill');
  const wide = (await bar.boundingBox())!.width;
  // A busy CI worker can finish the transition before the next Playwright round trip.
  await bar.evaluate(node=>node.addEventListener('transitionrun',()=>{
    node.setAttribute('data-transition-observed','true');
  },{once:true}));
  await page.getByRole('button',{name:'看本周'}).press('Enter');
  const data=page.getByRole('list',{name:'本周各步骤耗时'});
  await expect(data.getByRole('listitem').filter({hasText:'生成预览'})).toContainText('33 秒');
  await expect(bar).toHaveAttribute('data-transition-observed','true');
  await expect.poll(async () => (await bar.boundingBox())!.width / wide).toBeCloseTo(33 / 48, 1);
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.getByRole('button',{name:'看上周'}).press('Enter');
  expect(await bar.evaluate(node => node.getAnimations().length)).toBe(0);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});
test('Trace reveals nested failure details without relabeling successful spans',async({page})=>{
  await page.goto('/#/components/trace');
  const trace = page.getByRole('region',{name:'导出过程记录',exact:true});
  const row = (label: string) => trace.getByText(label,{exact:true}).locator('..');
  const rail = (label: string) => row(label).locator('.rw-chart-track');
  await expect(rail('导出封面')).toBeVisible();
  await expect(rail('保存原始草稿')).toBeVisible();
  await expect(rail('编码预览')).toBeHidden();
  await row('导出封面').press('Enter');
  const [parent, child] = await Promise.all([rail('导出封面').boundingBox(), rail('编码预览').boundingBox()]);
  expect(child).toMatchObject({x:parent!.x,width:parent!.width});
  await row('编码预览').press('Enter');
  await expect(trace.getByText('示例：缩略图尺寸超过设定值。',{exact:true})).toBeVisible();
  await expect(trace.getByText('偏移 180 ms · 持续 280 ms',{exact:true})).toBeVisible();
});
test('Questionnaire validates, preserves choices and excludes an obsolete branch',async({page})=>{
  await page.goto('/#/components/questionnaire');
  const wizard=page.getByRole('form',{name:'交付要求问卷'});
  await wizard.getByRole('button',{name:'下一题'}).press('Enter');
  await expect(wizard.getByRole('radio',{name:'短片',exact:true})).toBeVisible();
  await wizard.getByRole('radio',{name:'短片',exact:true}).press('Space');
  await wizard.getByRole('button',{name:'下一题'}).press('Enter');
  await wizard.getByRole('radio',{name:'需要字幕',exact:true}).press('Space');
  await wizard.getByRole('button',{name:'上一题'}).press('Enter');
  await expect(wizard.getByRole('radio',{name:'短片',exact:true})).toBeChecked();
  await wizard.getByRole('radio',{name:'封面',exact:true}).press('Space');
  await wizard.getByRole('button',{name:'下一题'}).press('Enter');
  await wizard.getByRole('radio',{name:'今天验收',exact:true}).press('Space');
  await wizard.getByRole('button',{name:'提交问卷'}).press('Enter');
  await expect(page.getByText('交付封面，今天验收',{exact:true})).toBeVisible();
});
test('Native Select adapter keeps browser form values without showing an OS menu',async({page})=>{
  await page.goto('/#/components/native-select');
  const trigger=page.getByRole('combobox',{name:'旧表单导出格式'});
  await page.getByRole('button',{name:'保存格式'}).press('Enter');
  await expect(trigger).toBeFocused();
  await trigger.press('Space');
  await expect(page.getByRole('option',{name:'PDF（未开放）'})).toHaveAttribute('aria-disabled','true');
  await page.getByRole('option',{name:'WebP 图片'}).click();
  await page.getByRole('button',{name:'保存格式'}).press('Enter');
  await expect(page.getByText('表单值：webp',{exact:true})).toBeVisible();
  await page.getByRole('button',{name:'重置表单'}).press('Enter');
  await expect(trigger).toContainText('选择格式');
  await page.getByRole('button',{name:'保存格式'}).press('Enter');
  await expect(trigger).toBeFocused();
  await expect(trigger).toHaveAttribute('aria-invalid','true');
  await expect(page.getByText('表单值：null',{exact:true})).toHaveCount(0);
});

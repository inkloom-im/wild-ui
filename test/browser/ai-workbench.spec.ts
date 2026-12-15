import { expect, test } from '@playwright/test';

test('the homepage AI directory discovers live component docs and old component hashes still work', async ({page}) => {
  await page.setViewportSize({width: 390,height: 844});
  await page.goto('/');
  await page.getByRole('region',{name:'组件目录'}).getByRole('link',{name:'AI Elements',exact:true}).click();
  for(const [id,name] of [['attachment','Attachment'],['prompt-input','PromptInput'],['message-list','MessageList']]) {
    const href='/docs/components/'+id;
    const component=page.locator(`main a[href="${href}"]`);
    await expect(component).toBeVisible();
    await component.click();
    await expect(page).toHaveURL(new RegExp(href+'$'));
    await expect(page.getByRole('heading',{name:new RegExp('^'+name+' / ')})).toBeVisible();
    await expect(page.getByRole('region',{name:'交互预览'})).toBeVisible();
    await page.goto('/#/components/'+id);
    await expect(page.getByRole('region',{name:'交互预览'})).toBeVisible();
    await expect(page).toHaveTitle(name+' / Wild UI');
    await page.goBack();
    await page.goBack();
    await expect(page).toHaveURL(/\/docs\/ai-elements$/);
  }
});

test('workbench supports attachments, keyboard, stop and retry', async ({page}) => {
  await page.setViewportSize({width: 390,height: 844});
  await page.goto('/');
  await page.getByRole('link',{name:/AI 对话工作台/}).click();
  await expect(page.getByRole('heading',{name:'AI 对话工作台'})).toBeVisible();
  const files=page.getByRole('region',{name:'资料索引'});
  const add=files.getByRole('button',{name:'上传稿件'});
  const f=files.locator('input[type=file]');
  await expect(f).toBeHidden();
  const [keyboardPicker] = await Promise.all([page.waitForEvent('filechooser'), add.press('Enter')]);
  await keyboardPicker.setFiles('package.json');
  await expect(page.getByRole('alert')).toContainText('仅支持');
  const [mousePicker] = await Promise.all([page.waitForEvent('filechooser'), add.click()]);
  await mousePicker.setFiles('README.md');
  await expect(files.getByRole('button',{name:'README.md',exact:true})).toBeVisible();
  await expect(files.getByText('1 份已上传')).toBeVisible();
  await page.getByRole('button',{name:'移除 README.md'}).click();
  await expect(files.getByText('0 份已上传')).toBeVisible();
  await expect(files.getByRole('button',{name:'README.md',exact:true})).toHaveCount(0);
  const field=page.getByLabel('提示词');
  await field.fill('第一行');
  await field.press('Shift+Enter');
  await page.keyboard.insertText('第二行');
  await expect(field).toHaveValue('第一行\n第二行');
  await field.press('Enter');
  await page.getByRole('button',{name:'停止生成'}).click();
  await expect(page.getByText('已停止')).toBeVisible();
  await page.getByRole('button',{name:'模拟下次失败'}).click();
  await field.fill('失败用例');
  await field.press('Enter');
  await page.getByRole('button',{name:'重试'}).click();
  await expect(page.getByText('再整理行动项。')).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});

test('custom file button and composed prompt are independently documented', async ({page}) => {
  await page.goto('/#/components/file-picker');
  const custom = page.getByRole('button', {name:'选择资料'});
  await expect(custom).toBeVisible();
  const picker = page.waitForEvent('filechooser');
  await custom.press('Space');
  const files = await picker;
  expect(files.isMultiple()).toBe(false);
  await files.setFiles('README.md');
  await expect(page.getByText('已选择：README.md')).toBeVisible();
  await page.goto('/#/components/prompt-input');
  await page.getByRole('button',{name:'插入任务模板'}).click();
  await expect(page.getByLabel('提示词')).toHaveValue(/行动清单/);
  await expect(page.locator('.rw-input-group').getByRole('button',{name:'添加附件'})).toBeVisible();
  await page.goto('/#/components/input-group');
  await page.getByLabel('链接').fill('https://rexai.top');
  await expect(page.getByRole('button',{name:'检查链接'})).toBeEnabled();
});

test('input and prompt use one focus ring and the same horizontal inset as their actions', async ({page}) => {
  for (const width of [390,1000]) {
    await page.setViewportSize({width,height:850});
    for (const [id,name,buttonName] of [
      ['input-group','链接','检查链接'],
      ['prompt-input','提示词','插入任务模板'],
    ]) {
      await page.goto('/#/components/'+id);
      const group=page.locator('.specimen-stage .rw-input-group');
      const input=group.getByLabel(name);
      const button=group.getByRole('button',{name:buttonName});
      const parts=await Promise.all([group.boundingBox(),input.boundingBox(),button.boundingBox()]);
      const [g,i,b]=parts;
      expect(g&&i&&b).toBeTruthy();
      if(!g||!i||!b) throw new Error('Missing preview geometry');
      expect(b.x-g.x).toBeGreaterThanOrEqual(12);
      const contentLeft=await input.evaluate(e=>e.getBoundingClientRect().left+(e.tagName==='TEXTAREA'?parseFloat(getComputedStyle(e).paddingLeft):0));
      expect(Math.abs(contentLeft-b.x)).toBeLessThanOrEqual(2);
      await input.focus();
      await page.keyboard.press('Tab');
      await page.keyboard.press('Shift+Tab');
      await expect(input).toBeFocused();
      await expect(group).toHaveCSS('outline-style','solid');
      await expect(input).toHaveCSS('outline-style','none');
      await input.fill('https://rexai.top');
      await button.focus();
      await expect(group).toHaveCSS('outline-style','none');
      expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    }
  }
});

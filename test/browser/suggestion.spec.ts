import { expect, test } from '@playwright/test';

test('suggestion appends into editable draft and does not send automatically', async ({page}) => {
  await page.goto('/#/components/suggestion');
  const preview = page.getByRole('region',{name:'交互预览',exact:true});
  const input = preview.getByRole('textbox',{name:'提示词',exact:true});
  const sent = preview.getByRole('status').filter({hasText:/^已发送（本地演示）：/});
  await input.fill('本周主题：产品回访');
  const suggestions = preview.getByRole('list',{name:'可用提示词'});
  const choice = suggestions.getByRole('button',{name:/整理会议纪要/});
  await choice.press('Enter');
  await expect(input).toHaveValue(/^本周主题：产品回访\n\n整理下面的会议记录/);
  const draft = await input.inputValue();
  await expect(sent).toHaveCount(0);
  await preview.getByRole('button',{name:'发送',exact:true}).click();
  await expect(sent).toBeVisible();
  await expect(sent).toHaveText('已发送（本地演示）：'+draft);
  await expect(input).toHaveValue('');
});

test('suggestions wrap on mobile and disabled actions remain unavailable', async ({page}) => {
  await page.setViewportSize({width:390,height:844});
  await page.goto('/#/components/suggestion');
  const list = page.getByRole('list',{name:'可用提示词'});
  await expect(list.getByRole('button',{name:/分析附件/})).toBeDisabled();
  await list.getByRole('button',{name:/起草文章大纲/}).click();
  await expect(page.getByRole('textbox',{name:'提示词',exact:true})).toHaveValue(/文章大纲/);
  expect(await list.evaluate(node=>node.scrollWidth)).toBeLessThanOrEqual(Math.ceil((await list.boundingBox())!.width));
});

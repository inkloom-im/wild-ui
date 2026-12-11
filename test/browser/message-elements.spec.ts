import { expect, test } from '@playwright/test';

test('Message handles retry, running state and successful content', async ({page}) => {
  await page.goto('/#/components/message');
  const message = page.getByRole('article',{name:'审阅助手'});
  await expect(message.getByRole('status')).toHaveText('生成失败');
  await message.getByRole('button',{name:'重试审阅'}).press('Enter');
  await expect(message.getByRole('status')).toHaveText('生成中');
  await message.getByRole('button',{name:'模拟审阅完成'}).click();
  await expect(message.getByText(/导出保留了正文和标题/)).toBeVisible();
  await expect(message.getByRole('button',{name:/WAI-ARIA/})).toBeVisible();
});

test('MessageScroller pins when following, preserves history and jumps to latest on demand', async ({page}) => {
  await page.setViewportSize({width:390,height:844});
  await page.goto('/#/components/message-scroller');
  const pane=page.getByRole('region',{name:'审阅对话'});
  const append=page.getByRole('button',{name:'追加一条回执'});
  const gap=()=>pane.evaluate(el=>el.scrollHeight-el.clientHeight-el.scrollTop);
  await expect.poll(gap).toBeLessThanOrEqual(24);
  await append.click();
  await expect.poll(gap).toBeLessThanOrEqual(24);
  await pane.focus();
  await pane.press('Home');
  const jump=page.getByRole('button',{name:'回到最新消息'});
  await expect(jump).toBeVisible();
  // Home is browser-native and can animate; compare only after it settles.
  await expect.poll(()=>pane.evaluate(el=>el.scrollTop)).toBe(0);
  const oldTop=await pane.evaluate(el=>el.scrollTop);
  await append.click();
  await expect.poll(()=>pane.evaluate(el=>el.scrollTop)).toBe(oldTop);
  await jump.press('Enter');
  await expect.poll(gap).toBeLessThanOrEqual(24);
  await expect(pane).toBeFocused();
  await expect(jump).toHaveCount(0);
});

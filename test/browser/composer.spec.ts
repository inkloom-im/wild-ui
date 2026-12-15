import { expect, test, type Locator } from '@playwright/test';

async function paste(input: Locator, text: string) {
  await input.evaluate((el, value) => {
    const clipboardData = new DataTransfer();
    clipboardData.setData('text/plain', value);
    const event = new ClipboardEvent('paste', { bubbles: true, cancelable: true, clipboardData });
    // Firefox discards the supplied DataTransfer for synthetic paste events.
    if (event.clipboardData?.getData('text/plain') !== value) {
      Object.defineProperty(event, 'clipboardData', { value: clipboardData });
    }
    el.dispatchEvent(event);
  }, text);
}

test('Composer grows from one to eight lines, reflows on resize and shrinks after clearing', async ({ page }) => {
  await page.goto('/#/components/composer');
  const input = page.getByRole('textbox', { name: '消息' });
  const height = () => input.evaluate(el => el.clientHeight);
  const initial = await height();
  const line = await input.evaluate(el => parseFloat(getComputedStyle(el).lineHeight));
  await input.fill('第一行\n第二行\n第三行');
  expect(await height()).toBe(initial + line * 2);
  await input.fill(Array(15).fill('一行').join('\n'));
  expect(await height()).toBe(initial + line * 7);
  expect(await input.evaluate(el => el.scrollHeight > el.clientHeight)).toBe(true);
  await input.fill('测试自动换行'.repeat(10));
  const wide = await height();
  await page.setViewportSize({ width: 350, height: 780 });
  await expect.poll(height).toBeGreaterThan(wide);
  await input.clear();
  expect(await height()).toBeLessThanOrEqual(initial);
  await input.fill('/con');
  await input.press('Tab');
  await expect(input).toHaveValue('用表格列出服务配置');
  await input.press('Enter');
  await expect(input).toHaveValue('');
  await expect(page.getByText(/已发送 0 条引用/)).toBeVisible();
});

test('admin captures a reference, command and pasted original, previews them and keeps them on retry', async ({ page }) => {
  await page.goto('/#/patterns/model-admin');
  await page.getByRole('button', { name: '模型对话' }).click();
  const chat = page.getByRole('dialog', { name: '模型对话' });
  const input = chat.getByRole('textbox', { name: '消息' });
  await input.fill('@');
  await expect(chat.getByRole('option')).toHaveCount(3);
  await input.press('Escape');
  await expect(chat).toBeVisible();
  await expect(chat.getByRole('listbox')).toHaveCount(0);
  await input.fill('@部署');
  await input.press('Enter');
  await expect(input).toHaveValue('');
  await chat.getByRole('button', { name: /预览 @部署配置/ }).click();
  const config = page.getByRole('dialog', { name: '部署配置' });
  await expect(config).toContainText('并发上限 64');
  await config.getByRole('button', { name: '关闭预览' }).click();
  await input.fill('/stats');
  await input.press('Enter');
  await expect(input).toHaveValue('统计附件的字数和行数');
  const original = '第一行\n' + '甲'.repeat(495) + '尾';
  await paste(input, original);
  await expect(input).toHaveValue('统计附件的字数和行数');
  await chat.getByRole('button', { name: /500 字 · 预览/ }).click();
  const preview = page.getByRole('dialog', { name: '粘贴文本-1.txt' });
  await expect(preview.locator('pre')).toHaveText(original);
  await preview.getByRole('button', { name: '关闭预览' }).click();
  await input.press('Enter');
  await expect(input).toHaveValue('');
  const user = chat.getByRole('article', { name: '你' });
  await user.getByText('粘贴文本-1.txt').click();
  await expect(user.locator('pre').last()).toHaveText(original);
  const answer = chat.getByRole('article', { name: 'Atlas Chat' });
  await expect(answer).toContainText('500 字，2 行', { timeout: 10000 });
  await expect(answer).toContainText('并发上限 64');
  await input.fill('下一条草稿');
  await chat.getByRole('button', { name: '重新生成' }).click();
  await expect(chat.getByText('2 / 2')).toBeVisible({ timeout: 10000 });
  await expect(answer).toContainText('500 字，2 行');
  await expect(input).toHaveValue('下一条草稿');
});

test('touch shortcuts, pasted attachments and model switching work in a narrow virtual drawer', async ({ browser, baseURL }) => {
  const page = await browser.newPage({ baseURL, hasTouch: true, viewport: { width: 390, height: 844 } });
  try {
    await page.goto('/#/patterns/model-admin/virtual');
    await page.getByRole('button', { name: '模型对话' }).tap();
    const chat = page.getByRole('dialog', { name: '模型对话' });
    const input = chat.getByRole('textbox', { name: '消息' });
    await chat.getByRole('button', { name: '引用上下文' }).tap();
    await chat.getByRole('option', { name: /当前模型/ }).tap();
    await chat.getByRole('button', { name: '快捷指令' }).tap();
    await chat.getByRole('option', { name: /report/ }).tap();
    await expect(input).toHaveValue('生成服务巡检报告');
    await paste(input, '长段落'.repeat(200));
    await expect(chat.getByRole('button', { name: '发送' })).toBeInViewport();
    expect(await chat.evaluate(el => el.clientWidth >= el.scrollWidth)).toBe(true);
    await chat.getByRole('button', { name: '移除 粘贴文本-1.txt' }).tap();
    await chat.getByRole('button', { name: '移除 当前模型' }).tap();
    await expect(chat.getByRole('list', { name: '随消息发送的内容' })).toHaveCount(0);
    await chat.getByRole('button', { name: '发送' }).tap();
    await input.fill('新的问题');
    await paste(input, '草稿'.repeat(300));
    await chat.getByRole('button', { name: '停止生成' }).tap();
    await expect(input).toHaveValue('新的问题');
    await expect(chat.getByText('粘贴文本-2.txt')).toBeVisible();
    await chat.getByRole('button', { name: /选择模型/ }).tap();
    await page.getByRole('option', { name: /00002 Birch/ }).tap();
    await expect(input).toHaveValue('');
    await expect(chat.getByText('粘贴文本-2.txt')).toHaveCount(0);
  } finally { await page.close(); }
});

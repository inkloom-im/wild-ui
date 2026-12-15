import { expect, test } from '@playwright/test';

test('model chat combines individual code decisions and restores each answer independently', async ({ page, context, browserName }) => {
  if (browserName === 'chromium') {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  } else {
    // These engines cannot grant clipboard-read via Playwright. Capture the
    // exact clipboard payload in this document without using the OS clipboard.
    await page.addInitScript(() => {
      let text = '';
      Object.defineProperty(navigator, 'clipboard', { configurable: true, value: {
        writeText: async (value: string) => { text = value; },
        readText: async () => text,
      } });
    });
  }
  await page.goto('/#/patterns/model-admin');
  await page.getByRole('button', { name: '模型对话' }).click();
  const chat = page.getByRole('dialog', { name: '模型对话' });
  await chat.getByRole('button', { name: '对比调用代码' }).click();
  const review = chat.getByRole('region', { name: 'Atlas Chat · 调用代码' });
  const part = (index: number) => review.getByRole('group', { name: '第 ' + index + ' 段' });
  await expect(review).toHaveAttribute('data-mode', 'split');
  await expect(review).toContainText('待处理 3 / 3');
  await part(1).getByRole('button', { name: '采纳' }).press('Enter');
  await part(2).getByRole('button', { name: '驳回' }).click();
  await review.getByRole('button', { name: '行内' }).click();
  await expect(review).toHaveAttribute('data-mode', 'unified');
  await expect(part(1).getByRole('button', { name: '采纳' })).toHaveAttribute('aria-pressed', 'true');
  await expect(review).toContainText('待处理 1 / 3');
  await review.getByRole('button', { name: '查看合并结果' }).click();
  const result = review.locator('pre');
  await expect(result).toContainText('stream: true');
  await expect(result).toContainText('max_tokens: 256');
  await expect(result).not.toContainText('await send');
  await part(3).getByRole('button', { name: '采纳' }).click();
  await expect(result).toContainText('await send');
  await review.getByRole('button', { name: '复制结果' }).click();
  await expect(review.getByText('已复制')).toBeVisible();
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  expect(copied.replace(/\r\n/g, '\n')).toBe(await result.textContent());
  await chat.getByRole('button', { name: '重新生成' }).click();
  await expect(review).toContainText('待处理 3 / 3');
  await review.getByRole('button', { name: '全部驳回' }).click();
  await chat.getByRole('button', { name: '上一版回答' }).click();
  await expect(part(1)).toContainText('已采纳');
  await expect(part(2)).toContainText('已驳回');
  await expect(part(3)).toContainText('已采纳');
  await chat.getByRole('button', { name: '下一版回答' }).click();
  await expect(part(1)).toContainText('已驳回');
});

test('Chinese edits use the chosen model and keep review controls reachable on a narrow screen', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await page.goto('/#/patterns/model-admin/virtual');
  await page.getByRole('button', { name: '模型对话' }).click();
  const chat = page.getByRole('dialog', { name: '模型对话' });
  await chat.getByRole('button', { name: /选择模型/ }).click();
  await page.getByRole('option', { name: /00002 Birch/ }).click();
  const input = chat.getByRole('textbox', { name: '消息' });
  await input.fill('/edit');
  await input.press('Enter');
  await expect(input).toHaveValue('对比服务文案');
  await input.press('Enter');
  const review = chat.getByRole('region', { name: /00002 Birch.*服务文案/ });
  await expect(review).toHaveAttribute('data-mode', 'unified');
  await expect(review.getByRole('button', { name: '并排' })).toBeInViewport();
  await expect(review.locator('del').first()).toHaveText('普通');
  await expect(review.locator('ins').first()).toContainText('多轮');
  await review.getByRole('button', { name: '全部采纳' }).click();
  await review.getByRole('button', { name: '并排' }).click();
  await expect(review).toHaveAttribute('data-mode', 'split');
  await expect(review).toContainText('待处理 0 / 3');
  await review.getByRole('group', { name: '第 2 段' }).getByRole('button', { name: '驳回' }).click();
  const merge = review.getByRole('button', { name: '查看合并结果' });
  await merge.scrollIntoViewIfNeeded();
  await merge.click();
  await expect(review.locator('pre')).toContainText('支持多轮对话');
  await expect(review.locator('pre')).not.toContainText('和延迟');
  await expect(review.locator('pre')).toContainText('先查看服务状态');
  expect(await chat.getByRole('region', { name: '对话记录' }).evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
  await review.getByRole('button', { name: '重置' }).click();
  await expect(review.locator('pre')).toContainText('支持普通对话');
  await expect(review).toContainText('待处理 3 / 3');
});

test('standalone DiffView switches examples without carrying decisions to a new document', async ({ page }) => {
  await page.goto('/#/components/diff-view');
  const preview = page.getByRole('region', { name: '交互预览' });
  await preview.getByRole('button', { name: '全部采纳' }).click();
  await expect(preview).toContainText('待处理 0 / 3');
  await preview.getByRole('button', { name: '服务文案' }).click();
  await expect(preview).toContainText('待处理 3 / 3');
  await expect(preview.locator('ins').first()).toContainText('多轮');
});

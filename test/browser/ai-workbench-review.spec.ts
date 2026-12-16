import { expect, test, type Page } from '@playwright/test';

async function sendDraft(page: Page) {
  const file = page.getByRole('button', { name: '上线说明.md' });
  await file.press('Enter');
  await expect(file).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: '@ 引用文件' }).press('Enter');
  const draft = page.getByRole('textbox', { name: '提示词' });
  await expect(draft).toBeFocused();
  await expect(page.getByRole('button', { name: '移除引用 上线说明.md' })).toBeVisible();
  await draft.dispatchEvent('keydown', { key: 'Enter', isComposing: true });
  await expect(draft).toHaveValue(/润色这份稿件/);
  await expect(page.getByRole('button', { name: '拆开产物' })).toHaveCount(0);
  await draft.press('Enter');
  const unseal = page.getByRole('button', { name: '拆开产物' });
  await expect(unseal).toBeFocused();
  return unseal;
}

test('opens from the docs and completes a review by keyboard', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 950 });
  await page.goto('/');
  await page.getByRole('link', { name: /AI 对话工作台/ }).click();
  await expect(page).toHaveURL(/#\/patterns\/ai-workbench$/);
  await expect(page).toHaveTitle('AI 对话工作台 / Wild UI');
  const [files, chat, review] = await Promise.all(['资料索引', '对话与交付', '校对画布'].map(name => page.getByRole('region', { name }).boundingBox()));
  expect(files!.x + files!.width).toBeLessThan(chat!.x);
  expect(chat!.x + chat!.width).toBeLessThan(review!.x);
  expect([files!.y, chat!.y, review!.y]).toEqual([chat!.y, chat!.y, chat!.y]);
  const unseal = await sendDraft(page);
  await expect(page.getByRole('article', { name: '你' })).toContainText('@ 上线说明.md');
  await unseal.press('Enter');

  await expect(page.getByRole('heading', { name: '校对画布' })).toBeFocused();
  const change = page.getByRole('group', { name: '交代发布内容' });
  const accept = change.getByRole('button', { name: '采纳' });
  const preview = page.getByRole('region', { name: '稿件预览' });
  await expect(preview).toContainText('新版本已经上线');
  await accept.press('Enter');
  await expect(accept).toBeFocused();
  await expect(accept).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByText('已处理 1 / 2')).toBeVisible();
  await expect(preview).toContainText('新版审阅台已上线');
  await expect(preview).toContainText('有问题可以联系我们');

  await accept.press('Space');
  await expect(page.getByText('已处理 0 / 2')).toBeVisible();
  await expect(preview).toContainText('新版本已经上线');
});

test('the secondary Wild key has a short press and still overshoots on release', async ({ page }) => {
  await page.goto('/#/patterns/ai-workbench');
  const unseal = await sendDraft(page);
  const bounds = (await unseal.boundingBox())!;
  await page.mouse.move(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2);
  await page.mouse.down();
  await expect(unseal).toHaveAttribute('data-variant', 'secondary');
  const travel = await unseal.evaluate(node => parseFloat(getComputedStyle(node).getPropertyValue('--rw-control-travel')));
  expect(travel).toBe(1);
  await expect.poll(() => unseal.evaluate(node => new DOMMatrixReadOnly(getComputedStyle(node).transform).m42)).toBeCloseTo(travel, 1);

  // Sample the actual CSS transition at spring phases, not absolute timestamps
  // from the previous 360ms travel profile. Record the whole return in one frame.
  const capture = await unseal.evaluateHandle(node => {
    const result = { duration: 0, overshoot: 0, rebound: 0, rest: NaN };
    node.ownerDocument.addEventListener('click', () => {
      const release = node.getAnimations().find(animation => animation instanceof CSSTransition && animation.transitionProperty === 'transform');
      const duration = release?.effect?.getComputedTiming().duration;
      if (!release || typeof duration !== 'number') return;
      result.duration = duration;
      release.pause();
      const measure = () => new DOMMatrixReadOnly(getComputedStyle(node).transform).m42;
      release.currentTime = duration * .25;
      result.overshoot = measure();
      release.currentTime = duration * .50;
      result.rebound = measure();
      release.finish();
      result.rest = measure();
    }, { once: true });
    return result;
  });
  await page.mouse.up();
  await expect(page.getByRole('button', { name: '查看差异' })).toBeVisible();
  const displacement = await capture.jsonValue();
  await capture.dispose();
  expect(displacement.duration).toBe(240);
  expect(displacement.overshoot / travel).toBeLessThan(-.125);
  expect(displacement.rebound / travel).toBeGreaterThan(.025);
  expect(displacement.rest).toBeCloseTo(0, 2);
});

test('the cited file rebounds above the editor, with citation and send in the toolbar', async ({ page }) => {
  await page.goto('/#/patterns/ai-workbench');
  await page.getByRole('button', { name: '上线说明.md' }).click();
  const cite = page.getByRole('button', { name: '@ 引用文件' });
  const motion = await cite.evaluate(node => {
    const form = node.closest('form')!;
    (node as HTMLButtonElement).click();
    return new Promise<{ duration: number, overshoot: boolean }>(resolve => requestAnimationFrame(async () => {
      const animation = form.querySelector('.ai-review-reference')?.getAnimations()[0];
      const effect = animation?.effect as KeyframeEffect | undefined;
      const duration = effect?.getTiming().duration;
      let overshoot = false;
      const chip = form.querySelector('.ai-review-reference');
      if (animation && chip) {
        animation.pause();
        animation.currentTime = 75;
        overshoot = new DOMMatrixReadOnly(getComputedStyle(chip).transform).a > 1;
        animation.finish();
      }
      resolve({
        duration: typeof duration === 'number' ? duration : 0,
        overshoot,
      });
    }));
  });
  expect(motion).toEqual({ duration: 300, overshoot: true });
  const remove = page.getByRole('button', { name: '移除引用 上线说明.md' });
  const prompt = page.getByRole('textbox', { name: '提示词' });
  const send = page.getByRole('button', { name: '发送', exact: true });
  await expect(prompt).toBeFocused();
  await expect(page.locator('.ai-review-composer .rw-input-group')).toHaveCSS('outline-offset', '-2px');
  // Focus is restored before the keycap's keyboard press animation finishes.
  // Measure settled toolbar geometry, not one key in mid-travel.
  await expect.poll(() => cite.evaluate(node => node.getAnimations()
    .some(animation => animation.id === 'rw-keyboard-press' && animation.playState === 'running'))).toBe(false);
  const [chip, field, citeButton, sendButton] = await Promise.all([remove, prompt, cite, send].map(control => control.boundingBox()));
  expect(chip!.y + chip!.height).toBeLessThanOrEqual(field!.y);
  expect(citeButton!.y).toBeGreaterThan(field!.y + field!.height);
  expect(Math.abs(citeButton!.y + citeButton!.height / 2 - sendButton!.y - sendButton!.height / 2)).toBeLessThan(2);
  await remove.press('Enter');
  await expect(remove).toHaveCount(0);
  await expect(prompt).toBeFocused();
  await expect(prompt).toHaveValue(/润色这份稿件/);
});

test('choosing a citation and accepting a batch work by keyboard', async ({ page }) => {
  await page.goto('/#/patterns/ai-workbench');
  const picker = page.getByRole('button', { name: '从列表引用稿件' });
  await picker.press('Enter');
  const menu = page.getByRole('menu', { name: '引用稿件' });
  await expect(menu).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(menu).toBeHidden();
  await expect(picker).toBeFocused();
  await picker.press('Space');
  await menu.getByRole('menuitem', { name: /上线说明.md/ }).press('Enter');
  const prompt = page.getByRole('textbox', { name: '提示词' });
  await expect(prompt).toBeFocused();
  await prompt.press('Enter');
  await page.getByRole('button', { name: '拆开产物' }).click();
  const acceptAll = page.getByRole('button', { name: '全部采纳' });
  await acceptAll.press('Enter');
  await expect(page.getByText('已处理 2 / 2')).toBeVisible();
  await expect(page.getByText('✓ 已采纳')).toHaveCount(2);
  await expect(acceptAll).toBeDisabled();
  await expect(acceptAll).toBeFocused();
});

test('the mobile review preserves layout and respects reduced motion', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/#/patterns/ai-workbench');
  const name = 'ReleaseNotes'.repeat(8) + '.txt';
  await uploadDocuments(page, [{ name, content: '更新说明。' }]);
  await page.getByRole('button', { name: '@ 引用文件' }).click();
  await expect(page.getByRole('button', { name: '移除引用 ' + name })).toBeInViewport();
  expect(await page.locator('.ai-review-reference').evaluate(node => node.getAnimations().length)).toBe(0);
  await page.getByRole('button', { name: '移除引用 ' + name }).click();
  const unseal = await sendDraft(page);
  await unseal.press('Space');
  await expect(page.getByRole('heading', { name: '校对画布' })).toBeFocused();
  const accept = page.getByRole('group', { name: '交代发布内容' }).getByRole('button', { name: '采纳' });
  await accept.press('Enter');
  await expect(page.getByText('✓ 已采纳')).toBeVisible();
  const measurements = await page.locator('.ai-workbench-page').evaluate(node => ({
    animations: node.getAnimations({ subtree: true }).length,
    overflow: document.documentElement.scrollWidth - innerWidth,
  }));
  expect(measurements).toEqual({ animations: 0, overflow: 0 });
});

test('two revisions keep their own cited file and decisions', async ({ page }) => {
  await page.goto('/#/patterns/ai-workbench');
  const first = await sendDraft(page);
  await first.click();
  await page.getByRole('group', { name: '交代发布内容' }).getByRole('button', { name: '采纳' }).click();

  await page.getByRole('button', { name: '交互约定.md' }).click();
  await page.getByRole('button', { name: '@ 引用文件' }).click();
  await page.getByRole('textbox', { name: '提示词' }).fill('明确按压和键盘操作。');
  await page.getByRole('button', { name: '发送', exact: true }).click();
  await page.getByRole('button', { name: '拆开产物' }).click();
  const review = page.getByRole('region', { name: '校对画布' });
  await expect(review).toContainText('交互约定.md');
  await expect(review).toContainText('已处理 0 / 2');

  await page.getByRole('article', { name: '审阅助手' }).filter({ hasText: '上线说明.md' }).getByRole('button', { name: '查看差异' }).click();
  await expect(review).toContainText('上线说明.md');
  await expect(review).toContainText('已处理 1 / 2');
});

test('retrying a cited turn prepares the same file after an error', async ({ page }) => {
  await page.goto('/#/patterns/ai-workbench');
  await page.getByRole('button', { name: '交付清单.md' }).click();
  await page.getByRole('button', { name: '@ 引用文件' }).click();
  await page.getByRole('button', { name: '模拟下次失败' }).click();
  await page.getByRole('button', { name: '发送', exact: true }).click();
  await expect(page.getByText('生成失败', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: '拆开产物' })).toHaveCount(0);
  await page.getByRole('button', { name: '重试' }).click();
  await page.getByRole('button', { name: '拆开产物' }).click();
  await expect(page.getByRole('region', { name: '校对画布' })).toContainText('交付清单.md');
});

async function uploadDocuments(page: Page, files: { name: string; content: string }[]) {
  const input = page.getByRole('region', { name: '资料索引' }).locator('input[type="file"]');
  await input.evaluate((node, documents) => {
    const transfer = new DataTransfer();
    for (const document of documents) transfer.items.add(new File([document.content], document.name, { type: 'text/plain' }));
    (node as HTMLInputElement).files = transfer.files;
    node.dispatchEvent(new Event('change', { bubbles: true }));
  }, files);
}

async function sendUpload(page: Page, name: string, instruction: string) {
  await page.getByRole('button', { name, exact: true }).click();
  await page.getByRole('button', { name: '@ 引用文件' }).click();
  await page.getByRole('textbox', { name: '提示词' }).fill(instruction);
  await page.getByRole('button', { name: '发送', exact: true }).click();
  await page.getByRole('button', { name: '拆开产物' }).click();
}

test('review sends one explicitly cited upload and downloads the accepted revision exactly', async ({ page }) => {
  await page.goto('/#/patterns/ai-workbench');
  const original = '# 标题\r\n\r\n这一句欠清楚。\r\n请保留这一段。\r\n';
  const requests: unknown[] = [];
  await page.route('**/api/workbench/review', async route => {
    if (route.request().method() !== 'POST') return route.continue();
    requests.push(route.request().postDataJSON());
    await route.fulfill({ json: { edits: [
      { title: '明确第一句', before: '这一句欠清楚。', after: '明确说明截止日期。\n随后提交。' },
      { title: '删去末句', before: '请保留这一段。\n', after: '' },
    ] } });
  });
  await uploadDocuments(page, [
    { name: '正式稿.md', content: '\uFEFF' + original },
    { name: '其他资料.txt', content: '不会被发送。' },
  ]);
  await expect(page.getByRole('button', { name: '正式稿.md', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: '其他资料.txt', exact: true })).toBeVisible();
  expect(requests).toEqual([]);

  await sendUpload(page, '正式稿.md', '把第一句说具体。');
  expect(requests).toEqual([{ name: '正式稿.md', source: original, instruction: '把第一句说具体。' }]);
  const trace = page.getByRole('region', { name: '审阅耗时' });
  await expect(trace).toContainText('请求审阅服务');
  await expect(trace).toContainText('核对原文位置');
  const canvas = page.getByRole('region', { name: '校对画布' });
  await canvas.getByRole('group', { name: '明确第一句' }).getByRole('button', { name: '采纳' }).click();
  await canvas.getByRole('group', { name: '删去末句' }).getByRole('button', { name: '驳回' }).click();
  await expect(canvas.getByLabel('当前稿件正文')).toContainText('明确说明截止日期。');
  await expect(page.getByLabel('当前稿件选段')).toContainText('明确说明截止日期。');
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    canvas.getByRole('button', { name: '下载稿件' }).click(),
  ]);
  expect(download.suggestedFilename()).toBe('正式稿.md');
  const stream = await download.createReadStream();
  const decoder = new TextDecoder('utf-8', { ignoreBOM: true });
  let text = '';
  for await (const chunk of stream) text += decoder.decode(chunk, { stream: true });
  text += decoder.decode();
  expect(text).toBe('\uFEFF# 标题\r\n\r\n明确说明截止日期。\r\n随后提交。\r\n请保留这一段。\r\n');
});

test('a prior review cannot change a revised upload; a new request uses current content', async ({ page }) => {
  await page.goto('/#/patterns/ai-workbench');
  const seen: string[] = [];
  await page.route('**/api/workbench/review', async route => {
    if (route.request().method() !== 'POST') return route.continue();
    const { source } = route.request().postDataJSON();
    seen.push(source);
    await route.fulfill({ json: { edits: seen.length > 2 ? [] : [{ title: '明确时间', before: '下周发货。', after: '周三发货。' }] } });
  });
  await uploadDocuments(page, [{ name: '交付.txt', content: '下周发货。\n' }]);
  await sendUpload(page, '交付.txt', '第一轮');
  await sendUpload(page, '交付.txt', '第二轮');
  const canvas = page.getByRole('region', { name: '校对画布' });
  await canvas.getByRole('button', { name: '采纳' }).click();
  await page.locator('.ai-review-turn').filter({ hasText: '第一轮' }).getByRole('button', { name: '查看差异' }).click();
  await expect(canvas.getByText('稿件已更新。请重新引用当前稿件再生成差异。')).toBeVisible();
  await expect(canvas.getByRole('button', { name: '采纳' })).toBeDisabled();
  await sendUpload(page, '交付.txt', '确认当前版本');
  expect(seen).toEqual(['下周发货。\n', '下周发货。\n', '周三发货。\n']);
  await expect(canvas.getByText('模型未建议修改。')).toBeVisible();
  await expect(canvas.getByRole('button', { name: '下载稿件' })).toBeEnabled();
});

import { selectChoice } from '../select-choice';
import { expect, test } from '@playwright/test';

test('server filters, sorts, pages and handles empty results', async ({ page }) => {
  await page.goto('/#/patterns/business');
  const search = page.getByRole('searchbox', { name: '搜索模型' });
  await expect(page.getByText('Atlas-00001')).toBeVisible();
  await page.getByRole('button', { name: '下一页', exact: true }).click();
  await expect(page.getByText('Cedar-00011')).toBeVisible();
  await search.fill('Atlas');
  await expect(page.getByText('Atlas-00001')).toBeVisible();
  await page.getByRole('button', { name: '模型', exact: true }).click();
  await expect(page.locator('th[aria-sort=ascending]')).toHaveCount(1);
  await search.fill('no match');
  await page.getByRole('button', { name: '清除筛选' }).click();
  await expect(search).toHaveValue('');
  await expect(page.getByText('Atlas-00001')).toBeVisible();
});

test('schema wizard retains values, validates selection, logs deployment and loads children', async ({ page }) => {
  await page.goto('/#/patterns/business');
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  await button('下一步').click();
  const name = page.getByLabel('模型标识');
  await expect(name).toBeFocused();
  await name.fill('TestModel');
  await selectChoice(page.getByRole('combobox',{name:'所属区域'}),'华南');
  // Checkboxes expose a clipped form proxy; actuate the visible label.
  await page.getByText('启用限流', { exact: true }).click();
  await expect(page.getByLabel('启用限流')).toBeChecked();
  await page.getByLabel('每分钟请求上限').fill('100');
  await button('下一步').click();
  await button('模拟部署').click();
  await expect(page.getByText('至少选择一个团队')).toBeVisible();
  await page.getByText('研发', { exact: true }).click();
  await expect(page.getByLabel('研发', { exact: true })).toBeChecked();
  await button('加入 · 1').click();
  await button('上一步').click();
  await expect(name).toHaveValue('TestModel');
  await button('下一步').click();
  await button('模拟部署').click();
  await expect(page.getByText('华南 · 研发 · 100 RPM')).toBeVisible();
  await button('多模态').click();
  await page.getByLabel('Cedar', { exact: true }).check();
  await expect(page.getByText('模型分类 · 已选 1')).toBeVisible();
  await selectChoice(page.getByRole('combobox',{name:'分类 1'}),'多模态');
  await selectChoice(page.getByRole('combobox',{name:'分类 2'}),'Delta');
  await expect(page.getByText('media / delta')).toBeVisible();
  await button('前移响应').click();
  await expect(page.locator('.rw-dashboard section').first()).toHaveAccessibleName('响应');
});

test('code chat persists replies, pasted attachments and draft after reload', async ({ page }) => {
  await page.goto('/#/patterns/ai-workbench/code');
  await page.getByRole('button', { name: '生成 JSON 配置' }).click();
  await expect(page.locator('.rw-artifact')).toContainText('指标配置');
  const message = page.getByRole('textbox', { name: '消息' });
  await message.fill('继续检查');
  await message.evaluate(el => {
    const data = new DataTransfer();
    data.setData('text/plain', 'long'.repeat(200));
    // Firefox ignores clipboardData on a synthetic ClipboardEvent.
    const event = new Event('paste', { bubbles: true, cancelable: true });
    Object.defineProperty(event,'clipboardData',{ value: data });
    el.dispatchEvent(event);
  });
  await expect(page.getByText('粘贴文本-1.txt')).toBeVisible();
  await page.reload();
  await expect(message).toHaveValue('继续检查');
  await expect(page.getByText('粘贴文本-1.txt')).toBeVisible();
  await expect(page.locator('.rw-artifact')).toContainText('指标配置');
});

test('AI comparison can stop and stream different replies via an intercepted same-origin proxy', async ({ page }) => {
  await page.goto('/#/patterns/ai-lab');
  await page.getByText('提示词模板库').click();
  await page.getByLabel('模型', { exact: true }).fill('Atlas');
  await page.getByText('填入提问').click();
  await expect(page.getByLabel('共同提问')).toHaveValue(/Atlas/);
  await page.getByText('开始模拟对比').click();
  await page.getByText('中断任务').click();
  await expect(page.getByText('已取消').first()).toBeVisible();
  await page.route('**/api/chat/completions', route => {
    const { model } = route.request().postDataJSON();
    return route.fulfill({ contentType: 'text/event-stream', body:
      'data: ' + JSON.stringify({ choices: [{ delta: { content: model + ' 测试成功' } }] }) + '\n\ndata: [DONE]\n\n' });
  });
  const sameOrigin = page.getByRole('checkbox',{name:'使用同源模型服务'});
  await sameOrigin.press('Space');
  await expect(sameOrigin).toBeChecked();
  await page.getByText('发送到两个模型').click();
  await expect(page.getByText('Atlas 测试成功')).toBeVisible();
  await expect(page.getByText('Birch 测试成功')).toBeVisible();
});

test('theme editor and constrained preview work at 320px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 780 });
  await page.goto('/#/patterns/system');
  await page.getByText('定制主题').click();
  await expect(page.getByRole('slider',{name:/圆角/})).toBeVisible();
  await expect(page.getByRole('slider',{name:/阴影/})).toBeVisible();
  await expect(page.locator('.system-brand-picker').getByRole('slider')).toHaveCount(3);
  const brand = page.getByRole('textbox',{name:'品牌色',exact:true});
  await brand.fill('#31584b');
  await expect(brand).toHaveValue('#31584b');
  await selectChoice(page.getByRole('combobox',{name:'字体'}),'serif');
  await expect(page.getByRole('button',{name:'导入设计变量'})).toBeVisible();
  await expect(page.locator('.system-theme input[type=file]')).toBeHidden();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await page.getByLabel(/圆角/).press('End');
  await expect(page.locator('.system-example')).toHaveCSS('border-radius','24px');
  await page.goto('/#/patterns/playground');
  await page.getByLabel('JSX 源码').fill('<Card><Button>执行</Button></Card>');
  await page.getByText('执行', { exact: true }).click();
  await expect(page.locator('output')).toHaveText('执行');
  await page.getByLabel('JSX 源码').fill('<Card><script>alert(1)</script></Card>');
  await expect(page.getByRole('alert')).toBeVisible();
  for (const name of ['business','ai-lab','playground']) {
    await page.goto('/#/patterns/' + name);
    await page.locator('h1').waitFor();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  }
});


test('voice input produces a WAV attachment from a synthetic track without microphone access', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'mediaDevices', { value: { getUserMedia: async () => {
      const context = new AudioContext();
      const source = context.createOscillator();
      const target = context.createMediaStreamDestination();
      source.connect(target);
      source.start();
      return target.stream;
    } } });
  });
  await page.goto('/#/patterns/ai-lab');
  if (!await page.evaluate(() => typeof AudioContext !== 'undefined' && typeof MediaRecorder !== 'undefined')) {
    await expect(page.getByText(/不支持录音/)).toBeVisible();
    await expect(page.getByRole('button',{name:/图片或文本/})).toBeEnabled();
    return;
  }
  await page.getByRole('button', { name: /录音 ·/ }).click();
  const stop = page.getByRole('button', { name: '结束录音' });
  await expect(stop).toBeEnabled();
  // Allow several Opus frames to reach MediaRecorder before finalizing.
  await page.waitForTimeout(600);
  await stop.click();
  await expect(page.locator('audio')).toHaveAttribute('src', /^data:audio\/wav;base64,UklGR/);
  await expect(page.getByRole('slider',{name:'录音进度'})).toBeEnabled();
  await page.getByRole('button',{name:'更多控制'}).click();
  await expect(page.getByRole('slider',{name:'音量'})).toBeVisible();
  await expect(page.getByRole('button',{name:'静音'})).toBeVisible();
  await expect(page.locator('audio[controls]')).toHaveCount(0);
  await page.getByRole('button', { name: '移除' }).click();
  await expect(page.locator('audio')).toHaveCount(0);
});

test('drag handles reorder dashboard and tree siblings independently', async ({ page }) => {
  await page.goto('/#/patterns/business');
  // The server table above the drag targets changes height when its first page arrives.
  await expect(page.getByText('Atlas-00001')).toBeVisible();
  const rows = page.locator('.rw-tree-row');
  await rows.first().dragTo(rows.nth(1), { steps: 8 });
  await expect(rows.first()).toContainText('多模态');
  const handles = page.locator('.rw-dashboard [draggable=true]');
  await handles.first().locator('strong').dragTo(handles.nth(1), { steps: 8 });
  await expect(handles.first()).toContainText('响应');
});

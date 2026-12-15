import { selectChoice } from '../select-choice';
import { expect, test, type Locator } from '@playwright/test';

async function expectHistory(panel: Locator, count: number, selected?: string) {
  const history = panel.getByRole('combobox',{name:'测试运行记录'});
  await history.click();
  const options = history.page().getByRole('listbox').getByRole('option');
  await expect(options).toHaveCount(count);
  if (selected) await expect(options.filter({hasText:selected})).toHaveAttribute('aria-selected','true');
  await history.page().keyboard.press('Escape');
  await expect(history).toBeFocused();
}

test('chat filters failures, expands the stack and keeps the original after a successful rerun', async ({ page }) => {
  await page.goto('/#/patterns/model-admin');
  await page.getByRole('button', { name: '模型对话' }).click();
  const chat = page.getByRole('dialog', { name: '模型对话' });
  await chat.getByRole('button', { name: '运行模型测试' }).click();
  const panel = chat.getByRole('region', { name: 'Atlas Chat · 服务测试' });
  const stats = panel.getByRole('group', { name: '测试统计' });
  for (const label of ['通过率 75%', '通过 3', '失败 1', '跳过 1']) await expect(stats.getByText(label)).toBeVisible();
  await expect(panel.getByRole('listitem')).toHaveCount(5);
  await expect(panel.getByRole('listitem').first()).toHaveCSS('height', '28px');
  await expect(panel.getByText(/TimeoutError/)).toHaveCount(0);
  await panel.getByRole('button', { name: '只看失败' }).click();
  await expect(panel.getByRole('listitem')).toHaveCount(1);
  const failure = panel.getByRole('button', { name: '查看首包响应时间详情' });
  await expect(failure).toHaveAccessibleDescription('失败 1260 ms');
  await failure.press('Enter');
  await expect(panel.getByText('checks/stream.ts:28:9')).toBeVisible();
  await expect(panel.getByText(/TimeoutError: atlas/)).toBeVisible();
  await panel.getByRole('button', { name: '收起首包响应时间详情' }).press('Space');
  await expect(panel.getByText(/TimeoutError/)).toHaveCount(0);
  const rerun = panel.getByRole('button', { name: '重新运行测试' });
  await rerun.click();
  const busy = panel.getByRole('button', { name: '测试运行中' });
  await expect(busy).toBeDisabled();
  await expect(panel.getByRole('combobox')).toBeDisabled();
  await expect(stats.getByText('进行中 1')).toBeVisible();
  await busy.press('Enter');
  await expect(stats.getByText('通过率 100%')).toBeVisible();
  for (const label of ['通过 4', '失败 0', '跳过 1']) await expect(stats.getByText(label)).toBeVisible();
  await expect(panel.getByRole('listitem')).toHaveCount(5);
  await expectHistory(panel, 2);
  await panel.getByRole('button', { name: '只看失败' }).click();
  await expect(panel.getByText('这次运行没有失败项。')).toBeVisible();
  await selectChoice(panel.getByRole('combobox'), '第 1 次');
  await expect(failure).toBeVisible();
  await expect(stats.getByText('失败 1')).toBeVisible();
  await chat.getByRole('button', { name: '重新生成' }).click();
  await expectHistory(panel, 1);
  await chat.getByRole('button', { name: '上一版回答' }).click();
  await expectHistory(panel, 2);
});

test('mobile /test supports assisted local retry and isolates model sessions', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 760 });
  await page.goto('/#/patterns/model-admin/virtual');
  await page.getByRole('button', { name: '模型对话' }).click();
  const chat = page.getByRole('dialog', { name: '模型对话' });
  const input = chat.getByRole('textbox', { name: '消息' });
  await input.fill('/test');
  await input.press('Enter');
  await expect(input).toHaveValue('运行模型测试');
  await input.press('Enter');
  const panel = chat.getByRole('region', { name: /00001 Atlas.*服务测试/ });
  await panel.getByRole('button', { name: '查看首包响应时间详情' }).click();
  const viewport = chat.getByRole('region', { name: '对话记录' });
  expect(await viewport.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
  await panel.getByRole('button', { name: '让 AI 修复' }).click();
  await expect(panel.getByText('210 ms')).toBeVisible();
  await expect(panel.getByRole('combobox')).toContainText('第 2 次 · 已预热');
  await expectHistory(panel, 2, '第 2 次 · 已预热');
  await panel.getByRole('button', { name: '重新运行测试' }).click();
  await chat.getByRole('button', { name: /选择模型/ }).click();
  await page.getByRole('option', { name: /00002 Birch/ }).click();
  await expect(panel).toHaveCount(0);
  await chat.getByRole('button', { name: '运行模型测试' }).click();
  const next = chat.getByRole('region', { name: /00002 Birch.*服务测试/ });
  await expect(next.getByText('并发上限 · 128')).toBeVisible();
  await expectHistory(next, 1);
  await expect(next.getByText('失败 1')).toBeVisible();
});

test('standalone rerun updates the second record without overwriting first results', async ({ page }) => {
  await page.goto('/#/components/test-results');
  await page.getByRole('button', { name: '重新运行测试' }).click();
  await expect(page.getByRole('button', { name: '测试运行中' })).toBeDisabled();
  await expect(page.getByText('通过率 100%')).toBeVisible();
  await page.getByRole('button', { name: '首次验收' }).click();
  await expect(page.getByText('通过率 50%')).toBeVisible();
});

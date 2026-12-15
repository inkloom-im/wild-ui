import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { DiffView } from '../src';
import { compareDocuments, mergeReview } from '../src/diff';

afterEach(cleanup);

it.each([
  ['', '新增\n'],
  ['删除\r\n', ''],
  ['A\nB\nA\nC\n', 'B\nA\nD\nC'],
  ['\n\nx\n', '\nY\n\nx\n'],
  ['x\n', 'x\r\n'],
  ['你好。欢迎！\n\n下一段', '你好。欢迎回来！\n下一段。'],
  ['a\n'.repeat(1100), 'b\n'.repeat(1100)],
])('retains exact content for insertions, deletions, repeats and line endings %#', (before, after) => {
  for (const kind of ['text', 'code'] as const) {
    const { blocks, count } = compareDocuments(kind, before, after);
    expect(mergeReview(blocks, Array(count).fill('accepted')).result).toBe(after);
    expect(mergeReview(blocks, Array(count).fill('rejected')).result).toBe(before);
    expect(mergeReview(blocks, Array(count).fill('pending')).result).toBe(before);
  }
});

it('combines a replacement, insertion and deletion without losing unchanged CRLF lines', async () => {
  const user = userEvent.setup();
  const change = vi.fn();
  const before = 'first\r\nsame\r\nold\r\nanchor\r\nend';
  const after = 'new\r\nsame\r\nanchor\r\nextra\r\nend';
  const { rerender } = render(<DiffView kind="code" before={before} after={after} onReviewChange={change}/>);
  const choose = (n: number, name: string) => user.click(within(screen.getByRole('group', { name: '第 ' + n + ' 段' }))
    .getByRole('button', { name }));
  await choose(1, '采纳');
  await choose(2, '驳回');
  await user.click(screen.getByText('行内'));
  await choose(3, '采纳');
  expect(change).toHaveBeenLastCalledWith({
    decisions: ['accepted', 'rejected', 'accepted'], pending: 0, result: 'new\r\nsame\r\nold\r\nanchor\r\nextra\r\nend',
  });
  await choose(1, '采纳');
  expect(change.mock.lastCall?.[0].pending).toBe(1);
  await user.click(screen.getByText('全部驳回'));
  expect(change.mock.lastCall?.[0].result).toBe(before);
  await user.click(screen.getByText('全部采纳'));
  expect(change.mock.lastCall?.[0].result).toBe(after);
  await user.click(screen.getByText('重置'));
  expect(change.mock.lastCall?.[0].pending).toBe(3);
  rerender(<DiffView kind="code" before="old" after="new"/>);
  expect(screen.getByText('待处理 1 / 1')).toBeTruthy();
  rerender(<DiffView kind="text" before="相同" after="相同"/>);
  expect(screen.getByText('没有差异')).toBeTruthy();
  expect(screen.queryByText('采纳')).toBeNull();
});

it('marks words in adjacent Chinese sentences independently, renders markup literally and preserves punctuation', async () => {
  const user = userEvent.setup();
  const { container } = render(<DiffView kind="text" defaultMode="unified"
    before="提供普通对话。请重试。" after="提供多轮对话。请稍后重试。<img src=x>"/>);
  expect(container.querySelector('img')).toBeNull();
  expect(container.querySelector('del')?.textContent).toBe('普通');
  expect(container.querySelector('ins')?.textContent).toContain('多轮');
  await user.click(screen.getByText('全部采纳'));
  await user.click(screen.getByText('查看合并结果'));
  expect(container.querySelector('pre')?.textContent).toBe('提供多轮对话。请稍后重试。<img src=x>');
});

it.each(['text','code'] as const)('supports a read-only %s preview with no hidden decisions', async kind => {
  const user = userEvent.setup(), onReviewChange = vi.fn();
  const props = { kind, before: '原稿。', after: '改稿！', onReviewChange };
  const { rerender, container } = render(<DiffView {...props} readOnly/>);
  for (const name of ['行内','并排']) {
    await user.click(screen.getByRole('button', { name }));
    expect(container.querySelectorAll('button')).toHaveLength(2);
    expect(container.textContent).toContain('原');
    expect(container.textContent).toContain('改');
    expect(container.textContent).not.toMatch(/采纳|驳回|重置|待处理|合并结果/);
  }
  rerender(<DiffView {...props} readOnly before="" />);
  expect(container.textContent).toContain('改稿');
  rerender(<DiffView {...props} readOnly after="" />);
  expect(container.textContent).toContain('原稿');
  rerender(<DiffView {...props} readOnly before="" after=""/>);
  expect(screen.getByText('没有差异')).toBeTruthy();
  rerender(<DiffView {...props}/>);
  expect(onReviewChange).not.toHaveBeenCalled();
  await user.click(screen.getByRole('button', { name: '全部采纳' }));
  await user.click(screen.getByRole('button', { name: '查看合并结果' }));
  rerender(<DiffView {...props} readOnly/>);
  expect(container.querySelectorAll('button')).toHaveLength(2);
  expect(onReviewChange).toHaveBeenCalledTimes(1);
});

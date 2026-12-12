import { afterEach, expect, it, vi } from 'vitest';
import { act, cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AssistantTurn, TestResults, type TestResult } from '../src';

afterEach(cleanup);

const results: TestResult[] = [
  { id: 'one', state: 'passed', title: '配置检查', details: '配置正确' },
  { id: 'two', state: 'failed', title: '响应时间', details: '请求超时' },
  { id: 'three', state: 'skipped', title: '图片输入' },
];

it('counts executed tests only, filters without changing totals and fixes only an expanded failure', async () => {
  const user = userEvent.setup();
  const onFix = vi.fn();
  render(<TestResults compact title="单测" results={results} onFix={onFix}/>);
  const totals = within(screen.getByRole('group', { name: '测试统计' }));
  for (const label of ['通过率 50%', '通过 1', '失败 1', '跳过 1']) expect(totals.getByText(label)).toBeTruthy();
  expect(screen.queryByText('让 AI 修复')).toBeNull();
  expect(screen.queryByRole('button', { name: '查看配置检查详情' })).toBeNull();
  await user.click(screen.getByText('只看失败'));
  expect(screen.getAllByRole('listitem')).toHaveLength(1);
  expect(totals.getByText('通过 1')).toBeTruthy();
  await user.click(screen.getByRole('button', { name: '查看响应时间详情' }));
  expect(screen.getByText('请求超时')).toBeTruthy();
  await user.click(screen.getByText('让 AI 修复'));
  expect(onFix).toHaveBeenCalledWith(results[1]);
  await user.click(screen.getByText('全部'));
  expect(screen.getAllByRole('listitem')).toHaveLength(3);
});

it('handles skipped-only and unfinished runs, blocks duplicate retries, and permits retry after rejection', async () => {
  const user = userEvent.setup();
  let reject!: () => void;
  const onRerun = vi.fn().mockImplementationOnce(() => new Promise<void>((_, fail) => { reject = fail; }));
  const props = { title: '单测', onRerun, compact: true };
  const { rerender } = render(<TestResults {...props} results={[{ ...results[0], state: 'running' }]}/>);
  await user.click(screen.getByText('测试运行中'));
  expect(onRerun).not.toHaveBeenCalled();
  rerender(<TestResults {...props} results={[results[2]]}/>);
  expect(screen.getByText('通过率 —')).toBeTruthy();
  await user.click(screen.getByText('重新运行测试'));
  await user.click(screen.getByText('测试运行中'));
  expect(onRerun).toHaveBeenCalledTimes(1);
  await act(async () => reject());
  expect(screen.getByRole('alert')).toBeTruthy();
  await user.click(screen.getByText('重新运行测试'));
  expect(onRerun).toHaveBeenCalledTimes(2);
  expect(screen.queryByRole('alert')).toBeNull();
});

it('resolves test records through the host and keeps incomplete answers read-only', async () => {
  const part = { type: 'test-results', id: 'tests', runId: 'one', label: '检查' } as const;
  const onRerun = vi.fn();
  const tasks = { testResults: (id: string) => id === 'one' ? { title: '检查', results, onRerun } : undefined };
  const { rerender } = render(<AssistantTurn parts={[part]}/>);
  expect(screen.getByText(/测试记录不可用/)).toBeTruthy();
  rerender(<AssistantTurn parts={[part]} tasks={tasks} status="stopped"/>);
  expect(screen.queryByText('重新运行测试')).toBeNull();
  rerender(<AssistantTurn parts={[part]} tasks={tasks}/>);
  expect(onRerun).not.toHaveBeenCalled();
  await userEvent.setup().click(screen.getByText('重新运行测试'));
  expect(onRerun).toHaveBeenCalledTimes(1);
});

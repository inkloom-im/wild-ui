import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AssistantTurn, Confirmation, DiffView, type MessagePart } from '../src';

afterEach(cleanup);

it('renders only changed fields as text and toggles the layout without changing the data', async () => {
  const user = userEvent.setup();
  const { container } = render(<DiffView changes={[
    { label: '未更改', before: 1, after: 1 },
    { label: '标题', before: '原文', after: '<b>更新</b>' },
  ]}/>);
  expect(screen.queryByText('未更改')).toBeNull();
  expect(screen.getByText('<b>更新</b>').tagName).toBe('INS');
  await user.click(screen.getByRole('button', { name: '行内' }));
  expect(screen.getByRole('region').dataset.mode).toBe('unified');
  expect(container.querySelector('del')?.textContent).toContain('原文');
});

it('unknown and incomplete task parts cannot authorize an operation', async () => {
  const onDecision = vi.fn();
  const parts: MessagePart[] = [
    { type: 'confirmation', id: 'a', requestId: 'update', label: '操作' },
    { type: 'checkpoint', id: 'b', checkpointId: 'missing', label: '记录' },
  ];
  const tasks = { confirmation: () => ({ title: '操作', children: '修改参数', onDecision }) };
  const { rerender } = render(<AssistantTurn parts={parts}/>);
  expect(screen.getByText(/确认请求不可用/)).toBeTruthy();
  expect(screen.getByText(/检查点不可用/)).toBeTruthy();
  for (const status of ['streaming', 'stopped', 'error'] as const) {
    rerender(<AssistantTurn parts={parts} tasks={tasks} status={status}/>);
    expect(screen.queryByRole('button', { name: '确认' })).toBeNull();
  }
  rerender(<AssistantTurn parts={parts} tasks={tasks} actionable={false}/>);
  expect(screen.getByText(/请求已失效/)).toBeTruthy();
  expect(onDecision).not.toHaveBeenCalled();
});

it('rejects once with a trimmed reason and uses the saved value on the collapsed card', async () => {
  const user = userEvent.setup();
  const onDecision = vi.fn();
  const props = { title: '变更', compact: true, allowReason: true, children: '内容', onDecision };
  const { rerender } = render(<Confirmation {...props}/>);
  await user.type(screen.getByRole('textbox'), ' 暂缓 ');
  await user.click(screen.getByRole('button', { name: '拒绝' }));
  expect(onDecision).toHaveBeenCalledWith(false, '暂缓');
  rerender(<Confirmation {...props} state="submitting"/>);
  await user.click(screen.getByRole('button', { name: '确认' }));
  expect(onDecision).toHaveBeenCalledTimes(1);
  rerender(<Confirmation {...props} state="declined" declineReason="稍后再试"/>);
  expect(screen.getByText('稍后再试')).toBeTruthy();
  expect(screen.queryByRole('button')).toBeNull();
});

import { useState } from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AIChat, Composer, type AIChatRequest, type ComposerDraft } from '../src';

afterEach(cleanup);

const options = {
  commands: [{ name: 'inspect', label: '巡检', prompt: '生成报告' }, { name: 'config', label: '配置', prompt: '查看配置' }],
  references: [
    { id: 'model', label: '当前模型', content: 'Atlas' },
    { id: 'usage', label: '使用量', content: '12,400 次' },
  ],
  pasteThreshold: 5,
};
function Example({ send }: { send: (draft: ComposerDraft) => void }) {
  const [value, setValue] = useState<ComposerDraft>({ text: '' });
  return <Composer {...options} value={value} onChange={setValue} onSend={send}/>;
}

it('selects at the caret, preserves surrounding text and ignores email and URL triggers', async () => {
  const user = userEvent.setup(), send = vi.fn();
  render(<Example send={send}/>);
  const el = screen.getByRole<HTMLTextAreaElement>('textbox');
  await user.type(el, 'a@b.org https://example.org/');
  expect(screen.queryByRole('listbox')).toBeNull();
  await user.clear(el);
  await user.type(el, '参考！');
  el.setSelectionRange(2, 2);
  await user.keyboard('@用{Enter}');
  expect(el.value).toBe('参考！');
  expect(el.selectionStart).toBe(2);
  await user.keyboard('/con{Tab}');
  expect(el.value).toBe('参考查看配置！');
  expect(el.selectionStart).toBe(6);
  expect(send).not.toHaveBeenCalled();
  await user.click(screen.getByRole('button', { name: '引用上下文' }));
  expect(screen.getAllByRole('option')).toHaveLength(1);
  await user.keyboard('{Escape}');
  expect(screen.queryByRole('listbox')).toBeNull();
  await user.keyboard('{Enter}');
  expect(send).toHaveBeenCalledWith({ text: '参考查看配置！', references: [options.references[1]] });
});

it('distinguishes short, long and repeated pastes, supports removal and attachment-only sends', async () => {
  const user = userEvent.setup(), send = vi.fn();
  render(<Example send={send}/>);
  const el = screen.getByRole<HTMLTextAreaElement>('textbox');
  await user.click(el);
  await user.paste('👍abc');
  expect(el.value).toBe('👍abc');
  await user.paste('👍abcd');
  expect(el.value).toBe('👍abc');
  await user.clear(el);
  await user.paste('hello\nworld');
  await user.click(screen.getByRole('button', { name: '移除 粘贴文本-1.txt' }));
  await user.click(screen.getByRole('button', { name: '发送' }));
  expect(send.mock.calls[0][0].attachments).toEqual([expect.objectContaining({ name: '粘贴文本-2.txt', content: 'hello\nworld' })]);
  await user.click(screen.getByRole('button', { name: '移除 粘贴文本-2.txt' }));
  expect(screen.getByRole<HTMLButtonElement>('button', { name: '发送' }).disabled).toBe(true);
});

it('does not select or send on IME confirmation, and allows newline and menu cancellation', async () => {
  const user = userEvent.setup(), send = vi.fn();
  render(<Example send={send}/>);
  const el = screen.getByRole<HTMLTextAreaElement>('textbox');
  await user.type(el, '/');
  fireEvent.keyDown(el, { key: 'Enter', keyCode: 229 });
  expect(el.value).toBe('/');
  fireEvent.compositionStart(el);
  await user.keyboard('配置');
  expect(el.value).toBe('/配置');
  fireEvent.keyDown(el, { key: 'Enter', isComposing: true });
  fireEvent.compositionEnd(el);
  await user.keyboard('{Escape}{Shift>}{Enter}{/Shift}');
  expect(el.value).toBe('/配置\n');
  expect(send).not.toHaveBeenCalled();
});

it('keeps full user inputs in the selected turn on regeneration and followup, preserving a new draft', async () => {
  const user = userEvent.setup(), requests: AIChatRequest[] = [];
  render(<AIChat composer={options} stream={async function* (request) {
    requests.push(request);
    yield '收到';
  }}/>);
  const el = screen.getByRole<HTMLTextAreaElement>('textbox');
  await user.type(el, '@{ArrowDown}{Enter}');
  await user.paste('long-text');
  await user.keyboard('/{Enter}{Enter}');
  expect(el.value).toBe('');
  expect(requests[0].messages[0]).toEqual({
    role: 'user', content: '生成报告', references: [options.references[1]],
    attachments: [expect.objectContaining({ content: 'long-text' })],
  });
  await user.type(el, '接下来');
  await user.click(screen.getByRole('button', { name: '重新生成' }));
  expect(el.value).toBe('接下来');
  expect(requests[1].messages).toEqual(requests[0].messages);
  await user.click(screen.getByRole('button', { name: '发送' }));
  expect(requests[2].messages[0]).toEqual(requests[0].messages[0]);
  expect(requests[2].messages[2]).toEqual({ role: 'user', content: '接下来' });
});

it('routes busy submits to an independent snapshot and keeps stop and interrupt separate', async () => {
  const user = userEvent.setup();
  const onSend = vi.fn(), onChange = vi.fn(), onEnqueue = vi.fn(), onInterruptRequest = vi.fn(), onStop = vi.fn();
  const value = { text: '  后续  ', references: [{ ...options.references[0] }],
    attachments: [{ id: 'a', name: '初稿.txt', content: '第一版' }] };
  const props = { value, onSend, onChange, onStop, onEnqueue, onInterruptRequest };
  const { rerender } = render(<Composer {...props} busy/>);
  const input = screen.getByRole('textbox');
  await user.click(input);
  fireEvent.keyDown(input, { key: 'Enter', isComposing: true });
  fireEvent.keyDown(input, { key: 'Enter', keyCode: 229 });
  fireEvent.keyDown(input, { key: 'Enter', repeat: true });
  expect(onEnqueue).not.toHaveBeenCalled();
  await user.keyboard('{Enter}');
  expect(onEnqueue).toHaveBeenCalledTimes(1);
  expect(onEnqueue).toHaveBeenCalledWith({ ...value, text: '后续' });
  await user.click(screen.getByRole('button', { name: '插话' }));
  expect(onInterruptRequest).toHaveBeenCalledTimes(1);
  expect(onStop).not.toHaveBeenCalled();
  expect(onChange).not.toHaveBeenCalled();
  await user.click(screen.getByRole('button', { name: '排队' }));
  await user.click(screen.getByRole('button', { name: '停止生成' }));
  expect(onEnqueue).toHaveBeenCalledTimes(2);
  expect(onStop).toHaveBeenCalledTimes(1);
  expect(onSend).not.toHaveBeenCalled();
  value.attachments[0].content = '修改后';
  value.references[0].label = '修改后';
  expect(onEnqueue.mock.calls[0][0].attachments[0].content).toBe('第一版');
  expect(onInterruptRequest.mock.calls[0][0].references[0].label).toBe('当前模型');
  rerender(<Composer {...props}/>);
  expect(screen.queryByRole('button', { name: '排队' })).toBeNull();
  await user.click(screen.getByRole('button', { name: '发送' }));
  expect(onSend).toHaveBeenCalledTimes(1);
});

it('honors busy, empty and disabled policies without changing the default stop path', async () => {
  const user = userEvent.setup();
  const onSend = vi.fn(), onStop = vi.fn(), onEnqueue = vi.fn(), onInterruptRequest = vi.fn();
  const base = { busy: true, value: { text: 'hello' }, onChange: vi.fn(), onSend, onStop };
  const { rerender } = render(<Composer {...base}/>);
  expect(screen.queryByRole('button', { name: '排队' })).toBeNull();
  fireEvent.keyDown(screen.getByRole('textbox'), { key: 'Enter' });
  const props = { ...base, onEnqueue, onInterruptRequest };
  for (const overrides of [{ sendDisabled: true }, { disabled: true }, { value: { text: '  ' } }]) {
    rerender(<Composer {...props} {...overrides}/>);
    for (const name of ['排队', '插话']) expect(screen.getByRole<HTMLButtonElement>('button', { name }).disabled).toBe(true);
    fireEvent.submit(screen.getByRole('textbox').closest('form')!);
    await user.click(screen.getByRole('button', { name: '停止生成' }));
  }
  expect(onStop).toHaveBeenCalledTimes(2);
  expect(onSend).not.toHaveBeenCalled();
  expect(onEnqueue).not.toHaveBeenCalled();
  expect(onInterruptRequest).not.toHaveBeenCalled();
  rerender(<Composer {...base} onInterruptRequest={onInterruptRequest}/>);
  fireEvent.keyDown(screen.getByRole('textbox'), { key: 'Enter' });
  expect(onSend).not.toHaveBeenCalled();
  expect(onInterruptRequest).not.toHaveBeenCalled();
  rerender(<Composer {...props} onStop={undefined}/>);
  await user.click(screen.getByRole('button', { name: '排队' }));
  expect(onEnqueue).toHaveBeenCalledTimes(1);
});

it('lets hosts consume a command without replacing the draft or triggering generation', async () => {
  const user = userEvent.setup(), onSend = vi.fn(), onEnqueue = vi.fn();
  const onCommandSelect = vi.fn((command: {name:string}) => command.name === 'inspect');
  function Controlled() {
    const [value, onChange] = useState<ComposerDraft>({ text: '' });
    return <Composer {...options} busy {...{value, onChange, onCommandSelect, onSend, onEnqueue}}/>;
  }
  render(<Controlled/>);
  const input = screen.getByRole<HTMLTextAreaElement>('textbox');
  await user.type(input, '初稿 /ins{Enter}');
  expect(onCommandSelect).toHaveBeenCalledWith(options.commands[0], { text:'初稿 /ins' });
  expect(input.value).toBe('初稿 /ins');
  expect(screen.queryByRole('listbox')).toBeNull();
  await user.clear(input);
  await user.type(input, '/ins');
  await user.click(screen.getByRole('option'));
  expect(input.value).toBe('/ins');
  await user.clear(input);
  await user.type(input, '/con{Tab}');
  expect(input.value).toBe('查看配置');
  expect(onCommandSelect).toHaveBeenCalledTimes(3);
  expect(onSend).not.toHaveBeenCalled();
  expect(onEnqueue).not.toHaveBeenCalled();
});

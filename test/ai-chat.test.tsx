import { afterEach, expect, it, vi } from 'vitest';
import { act, cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AIChat, AssistantTurn, StreamingMarkdown, type AIChatRequest, type MessagePart } from '../src';

afterEach(cleanup);

it('updates parts in place, retaining source order and sending only visible answer content on followup', async () => {
  const user = userEvent.setup();
  const requests: AIChatRequest[] = [];
  const { container } = render(<AIChat suggestions={['生成']} stream={async function* (request): AsyncGenerator<string | MessagePart> {
    requests.push(request);
    yield { type: 'reasoning', id: 'plan', status: 'streaming', content: '核对配置' };
    yield { type: 'reasoning', id: 'plan', status: 'done', content: '核对配置', durationMs: 1200 };
    yield '起始';
    yield { type: 'tool', id: 'run', name: '查询', status: 'running', input: { id: 12 } };
    yield { type: 'text', id: 'body', markdown: '草稿', streaming: true };
    yield { type: 'tool', id: 'run', name: '查询', status: 'success', output: '查询数据' };
    yield { type: 'text', id: 'body', markdown: '终稿' };
    yield { type: 'citation', id: 'ref', sources: [{ id: 'a', title: '本地记录', url: 'javascript:alert(1)' }] };
    yield { type: 'artifact', id: 'doc', kind: 'doc', title: '报告', content: '**报告正文**', version: 1 };
  }}/>);
  await user.click(screen.getByText('生成'));
  expect([...container.querySelector('.rw-message-parts')!.children].map(node => node.classList[0]))
    .toEqual(['rw-reasoning', 'rw-markdown', 'rw-tool', 'rw-markdown', 'rw-sources', 'rw-artifact']);
  expect(screen.getByText(/已完成 · 1.2 秒/)).toBeTruthy();
  expect(screen.queryByText('草稿')).toBeNull();
  await user.click(screen.getByRole('button', { name: '查询' }));
  expect(screen.getByText('查询数据')).toBeTruthy();
  await user.click(screen.getByRole('button', { name: /引用来源/ }));
  expect(screen.getByText('本地记录')).toBeTruthy();
  expect(screen.queryByRole('link')).toBeNull();
  await user.click(screen.getByRole('button', { name: '预览' }));
  expect(screen.getByText('报告正文').tagName).toBe('STRONG');
  await user.type(screen.getByRole('textbox'), '继续{Enter}');
  expect(requests[1].messages[1]).toEqual({ role: 'assistant', content: '起始\n\n终稿\n\n**报告正文**' });
});

it('auto-collapses the public summary and lets the reader reopen it without losing focus', async () => {
  const user = userEvent.setup();
  const summary = { id: 'summary', type: 'reasoning', content: '整理服务记录' } as const;
  const { rerender } = render(<AssistantTurn parts={[{ ...summary, status: 'streaming' }]}/>);
  const toggle = screen.getByRole('button', { name: '思考摘要' });
  expect(toggle.getAttribute('aria-expanded')).toBe('true');
  toggle.focus();
  rerender(<AssistantTurn parts={[{ ...summary, status: 'done' }]}/>);
  expect(toggle.getAttribute('aria-expanded')).toBe('false');
  expect(document.activeElement).toBe(toggle);
  await user.keyboard('{Enter}');
  expect(toggle.getAttribute('aria-expanded')).toBe('true');
});

it.each(['stop', 'error'])('settles unfinished steps on %s and does not accept late results', async mode => {
  const user = userEvent.setup();
  let release!: () => void;
  const waiting = new Promise<void>(resolve => { release = resolve; });
  render(<AIChat suggestions={['开始']} stream={async function* (): AsyncGenerator<MessagePart> {
    yield { type: 'reasoning', id: 'plan', status: 'streaming', content: '检查记录' };
    yield { type: 'tool', id: 'run', name: '工具', status: 'running' };
    await waiting;
    if (mode === 'error') throw new Error('interrupted');
    yield { type: 'tool', id: 'run', name: '工具', status: 'success' };
  }}/>);
  await user.click(screen.getByText('开始'));
  expect(screen.getByText('运行中')).toBeTruthy();
  if (mode === 'stop') await user.click(screen.getByText('停止生成'));
  await act(async () => { release(); await waiting; });
  expect(screen.getByText(mode === 'stop' ? '已取消' : '执行失败')).toBeTruthy();
  expect(screen.getByText(mode === 'stop' ? '已中止' : '未完成')).toBeTruthy();
  expect(screen.queryByText('执行完成')).toBeNull();
});

it('renders Markdown as safe React elements, without loading remote media or executing markup', () => {
  const { container } = render(<StreamingMarkdown markdown={[
    '## 说明', '', '- **重点**和 `id`', '- *补充*', '', '> [详情](https://example.com)',
    '', '[危险](javascript:alert(1)) ![图片](https://example.com/img)', '',
    '<img src=x onerror=alert(1)>', '', '```html', '<script>bad()</script>', '```',
  ].join('\n')}/>);
  expect(screen.getByRole('heading').textContent).toBe('说明');
  expect(screen.getAllByRole('listitem')).toHaveLength(2);
  expect(container.querySelector('strong')?.textContent).toBe('重点');
  expect(screen.getByRole('link').getAttribute('href')).toBe('https://example.com');
  expect(container.querySelector('script, img')).toBeNull();
  expect(container.querySelector('pre code')?.textContent).toBe('<script>bad()</script>');
});

it('keeps split emphasis, table markers and code fences out of partial output', () => {
  const text = '运行 **正常**\n\n| 模型 | 状态 |\n| --- | --- |\n| Atlas | 在线 |\n\n```js\nconst x = 1;\n```';
  const { container, rerender } = render(<StreamingMarkdown markdown="" streaming/>);
  for (let i = 1; i <= text.length; i++) {
    const markdown = text.slice(0, i);
    rerender(<StreamingMarkdown markdown={markdown} streaming/>);
    expect(container.textContent, markdown).not.toMatch(/[|`*]/);
    if (markdown.includes('正常')) expect(container.querySelector('strong')?.textContent).toBe('正常');
    if (markdown.includes('Atlas') && !markdown.includes('在线 |')) expect(container.textContent).not.toContain('Atlas');
  }
  expect(screen.getByRole('table').textContent).toContain('Atlas');
  expect(container.querySelector('pre code')?.textContent).toBe('const x = 1;');
});

it('aborts an unfinished request, rejects late chunks and uses only the selected answer for followups', async () => {
  const user = userEvent.setup();
  const requests: AIChatRequest[] = [];
  let release!: () => void;
  const blocked = new Promise<void>(resolve => { release = resolve; });
  const { container } = render(<AIChat stream={async function* (request) {
    requests.push(request);
    if (requests.length === 1) {
      yield '第一版';
      await blocked;
      yield '迟到的数据';
    } else yield '下一版';
  }}/>);
  const input = screen.getByRole('textbox');
  await user.type(input, '问题{Enter}');
  await user.type(input, '草稿{Enter}');
  expect(requests).toHaveLength(1);
  await user.click(screen.getByRole('button', { name: '停止生成' }));
  expect(requests[0].signal.aborted).toBe(true);
  expect(screen.getByText('已停止')).toBeTruthy();
  await user.click(screen.getByRole('button', { name: '重新生成' }));
  await act(async () => { release(); await blocked; });
  expect(requests[1].messages).toEqual([{ role: 'user', content: '问题' }]);
  expect(requests[1].attempt).toBe(2);
  expect(container.textContent).not.toContain('迟到');
  expect(screen.getByText('下一版')).toBeTruthy();
  expect(screen.getByDisplayValue('草稿')).toBeTruthy();
  await user.click(screen.getByRole('button', { name: '上一版回答' }));
  await user.click(screen.getByRole('button', { name: '发送' }));
  expect(requests[2].messages).toEqual([
    { role: 'user', content: '问题' }, { role: 'assistant', content: '第一版' }, { role: 'user', content: '草稿' },
  ]);
});

it('recovers from stream errors and aborts a retry on unmount', async () => {
  const user = userEvent.setup();
  const aborted = vi.fn();
  const { unmount } = render(<AIChat suggestions={['开始']} stream={async function* ({ signal, attempt }) {
    if (attempt === 1) throw new Error('internal detail');
    yield '第二次';
    await new Promise<void>(resolve => signal.addEventListener('abort', () => { aborted(); resolve(); }));
  }}/>);
  await user.click(screen.getByRole('button', { name: '开始' }));
  const answer = screen.getByRole('article', { name: '助手' });
  expect(within(answer).getByText('生成失败')).toBeTruthy();
  expect(answer.textContent).not.toContain('internal detail');
  await user.click(screen.getByRole('button', { name: '重新生成' }));
  expect(answer.textContent).toContain('第二次');
  unmount();
  expect(aborted).toHaveBeenCalledOnce();
});

it('windows long archives and reveals earlier turns without changing the latest actions',async()=>{
  const turns=Array.from({length:60},(_,i)=>({selected:0,prompt:{text:'prompt-'+i},
    answers:[{parts:[{type:'text' as const,id:'a',markdown:'answer-'+i}]}]}));
  const {container}=render(<AIChat visibleTurns={10} stream={async function*(){yield 'ok';}}
    initialSession={{draft:{text:''},turns}}/>);
  expect(container.querySelectorAll('.rw-chat-turn')).toHaveLength(10);
  expect(screen.queryByText('prompt-49')).toBeNull();
  await userEvent.click(screen.getByRole('button',{name:/查看更早的消息|Earlier messages/}));
  expect(container.querySelectorAll('.rw-chat-turn')).toHaveLength(20);
  expect(screen.getByText('prompt-49')).toBeTruthy();
  expect(screen.getByText('answer-59')).toBeTruthy();
});

// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';
import { applyDecisions, locateEdits } from '../demo/ai-workbench-document';
import { generateDocumentReview } from '../server/workbench-review';

describe('document edits', () => {
  it('preserves unaffected spans, Unicode, and mixed line endings', () => {
    const source = '# 文件 😀\r\n\r\n旧标题\r\n原句。\r\n备注\n';
    const changes = locateEdits(source, { edits: [
      { title: '替换标题和首句', before: '旧标题\n原句。', after: '新标题\n更新后的句子。' },
      { title: '删除备注', before: '备注\n', after: '' },
    ] });
    expect(applyDecisions(source, changes, { '1': 'accepted', '2': 'rejected' }))
      .toBe('# 文件 😀\r\n\r\n新标题\r\n更新后的句子。\r\n备注\n');
    expect(applyDecisions(source, changes, { '2': 'accepted' })).toBe('# 文件 😀\r\n\r\n旧标题\r\n原句。\r\n');
  });

  it('rejects unanchored, repeated, overlapping or unchanged edits', () => {
    const patch = (before: string, after = '修改') => ({ title: '修改', before, after });
    for (const edits of [[patch('不存在')], [patch('重复')], [patch('另一个', '另一个')], [patch('重复。\n另一个'), patch('另一个')]]) {
      expect(() => locateEdits('重复。\n重复。\n另一个', { edits })).toThrow();
    }
  });
});

describe('server review', () => {
  const input = { name: 'draft.md', instruction: '改写说明', source: '# 开头\r\n原句。' };
  const signal = new AbortController().signal;
  const payload = { edits: [{ title: '改写', before: '原句。', after: '更新后的句子。' }] };

  it('calls Responses with only the submitted document, no tools, and a strict schema', async () => {
    const upstream = vi.fn<typeof fetch>(async () => Response.json({
      status: 'completed',
      output: [{ type: 'message', content: [{ type: 'output_text', text: JSON.stringify(payload) }] }],
    }));
    await expect(generateDocumentReview(input, { apiKey: 'test-only' }, signal, upstream)).resolves.toEqual(payload);
    const [url, request] = upstream.mock.calls[0];
    expect(url).toBe('https://api.openai.com/v1/responses');
    const body = JSON.parse(String(request?.body));
    expect(JSON.parse(body.input)).toEqual({ ...input, source: '# 开头\n原句。' });
    expect(body.store).toBe(false);
    expect(body.tools).toBeUndefined();
    expect(body.text.format.strict).toBe(true);
  });

  it('rejects unavailable credentials and incomplete results', async () => {
    const upstream = vi.fn<typeof fetch>(async () => Response.json({ status: 'incomplete', output: [] }));
    await expect(generateDocumentReview(input, { provider: 'openai' }, signal, upstream)).rejects.toMatchObject({ status: 503 });
    expect(upstream).not.toHaveBeenCalled();
    await expect(generateDocumentReview(input, { apiKey: 'test-only' }, signal, upstream)).rejects.toMatchObject({ status: 502 });
  });

  it('routes the local provider to Qwen without sending cloud credentials', async () => {
    const upstream = vi.fn<typeof fetch>(async () => Response.json({
      choices: [{ finish_reason: 'stop', message: { content: JSON.stringify(payload) } }],
    }));
    await expect(generateDocumentReview(input, { provider: 'qwen4', apiKey: 'test-only' }, signal, upstream)).resolves.toEqual(payload);
    const [url, request] = upstream.mock.calls[0];
    expect(url).toBe('http://127.0.0.1:18089/v1/chat/completions');
    expect(new Headers(request?.headers).has('Authorization')).toBe(false);
    expect(JSON.parse(String(request?.body)).response_format.json_schema.strict).toBe(true);
  });
});

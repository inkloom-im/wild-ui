import { useRef, useState } from 'react';
import { AIChat, Button, Checkpoint, CodeBlock, Confirmation, DiffView, Empty, type AIChatRequest, type CodeSnippet, type DiffReview } from '../src';

const sample = `export function formatRequests(count: number) {
  return count.toLocaleString('zh-CN') + ' 次';
}`;

async function* respond({ messages, signal }: AIChatRequest) {
  const latest = messages[messages.length - 1];
  const supplied = latest.attachments?.[0]?.content ?? latest.references?.[0]?.content;
  const code = supplied ?? (/延迟/.test(latest.content)
    ? "export function formatLatency(ms: number) {\n  return Math.round(ms) + ' ms';\n}"
    : sample);
  const fence = '`'.repeat((code.match(/`+/g) ?? []).reduce((n, run) => Math.max(n, run.length + 1), 3));
  const intro = supplied ? '已取出第一份附件或引用的内容。' : '这里是一个用于模型指标的格式化函数。';
  yield { type: 'tool' as const, id: 'prepare', name: '整理代码片段', status: 'running' as const };
  await new Promise(resolve => setTimeout(resolve, 400));
  if (signal.aborted) return;
  yield { type: 'tool' as const, id: 'prepare', name: '整理代码片段', status: 'success' as const, output: code.length + ' 字符' };
  for (const chunk of [intro, '可以打开画布编辑并查看差异。\n\n', fence + (supplied ? 'text' : 'ts') + '\n', code, '\n' + fence]) {
    if (signal.aborted) return;
    yield chunk;
    await new Promise(resolve => setTimeout(resolve, 160));
  }
}

type Snapshot = CodeSnippet & { title: string };
const version = (i: number) => 'CP-' + String(i + 1).padStart(2, '0');

export function CodeWorkbench() {
  const [versions, setVersions] = useState<Snapshot[]>([]);
  const [index, setIndex] = useState(0);
  const current = versions[index];
  const [draft, setDraft] = useState('');
  const [review, setReview] = useState<DiffReview>();
  const [revision, setRevision] = useState(0);
  const [replacement, setReplacement] = useState<CodeSnippet>();
  const [notice, setNotice] = useState('');
  const heading = useRef<HTMLHeadingElement>(null);
  const dirty = !!current && draft !== current.code;
  function load(snippet: CodeSnippet, title: string) {
    setVersions([...versions, { ...snippet, title }]);
    setIndex(versions.length);
    setDraft(snippet.code);
    setReview(undefined);
    setNotice('已保存 ' + version(versions.length));
  }
  function open(snippet: CodeSnippet) {
    if (dirty) setReplacement(snippet);
    else if (current?.code !== snippet.code || current?.language !== snippet.language) load(snippet, '打开代码');
    heading.current?.focus();
    heading.current?.scrollIntoView({ block: 'nearest' });
  }
  function edit(value: string) {
    setDraft(value);
    setReview(undefined);
    setNotice('');
  }

  return <div className="ai-code-grid">
    <section className="ai-review-panel" aria-label="代码对话">
      <header className="ai-review-panel-heading"><h1>代码助手</h1><small>本地示例 · 不执行代码</small></header>
      <AIChat label="代码对话记录" assistant="代码助手" stream={respond} onOpenCode={open}
        suggestions={['生成请求量格式化函数', '生成延迟格式化函数']}
        empty={<><strong>从一段代码开始</strong><p>选择示例，或粘贴长代码作为附件。打开画布后可以编辑、对比并恢复历史版本。</p></>}
        composer={{ placeholder: '输入 / 选择示例，@ 引用代码', characterBudget: 8000,
          commands: [{ name: 'latency', label: '格式化延迟', prompt: '生成延迟格式化函数' }],
          references: [{ id: 'sample', label: '请求量示例', content: sample },
            ...(current ? [{ id: 'draft', label: '画布草稿', content: draft }] : [])] }} />
    </section>
    <section className="ai-review-panel" aria-labelledby="code-canvas-title">
      <header className="ai-review-panel-heading">
        <h2 tabIndex={-1} id="code-canvas-title" ref={heading}>代码画布</h2>
        <small>{current ? version(index) + ' · ' + (current.language || 'text') : '等待打开'}</small>
      </header>
      <div className="ai-code-body">
        {!current ? <Empty title="还没有代码" description="在助手回复的代码块上选择「打开画布」。" /> : <>
          {replacement && <Confirmation title="替换未保存的草稿？" danger approveLabel="替换草稿" declineLabel="保留草稿"
            onDecision={yes => { if (yes) load(replacement, '打开代码'); setReplacement(undefined); }}>
            当前草稿将被替换，已保存的检查点仍可恢复。
          </Confirmation>}
          <label>编辑代码<textarea className="rw-input" value={draft} spellCheck={false}
            disabled={Boolean(replacement)} onChange={e => edit(e.currentTarget.value)} /></label>
          <div className="ai-code-actions">
            <Button size="sm" variant="quiet" disabled={!dirty || !!replacement} onClick={() => edit(current.code)}>撤销草稿</Button>
            <span role="status">{notice || (dirty ? '草稿未保存' : '')}</span>
          </div>
          {dirty && !replacement && <>
            <DiffView key={revision} label="草稿差异" kind="code" before={current.code} after={draft} defaultMode="unified" onReviewChange={setReview}/>
            {review?.pending === 0 && review.result !== current.code &&
              <Confirmation key={review.result} title="保存已采纳的修改？" approveLabel="确认保存" declineLabel="继续编辑"
                onDecision={yes => {
                  if (yes) load({ code: review.result, language: current.language }, '采纳修改');
                  else { edit(review.result); setRevision(value => value + 1); setNotice('已保留采纳内容，请继续编辑'); }
                }}>
                仅保存到本页，刷新后清空。<CodeBlock code={review.result} label="待保存内容" language={current.language}/>
              </Confirmation>}
          </>}
          <details><summary>查看并复制草稿</summary><CodeBlock label="画布草稿" code={draft} language={current.language}/></details>
          <h3>版本检查点</h3>
          {versions.map((item, i) => <Checkpoint key={i} title={item.title} version={version(i)} current={index === i}
            inactive={i > index} impact="恢复后将替换当前草稿，已保存的版本会保留。"
            disabledReason={replacement ? '请先处理替换请求' : undefined}
            onRestore={() => { setIndex(i); edit(item.code); setNotice('已恢复 ' + version(i)); }} />)}
        </>}
      </div>
    </section>
  </div>;
}

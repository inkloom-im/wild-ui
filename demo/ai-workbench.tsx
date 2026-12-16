import { useSiteWildness, saveSiteWildness } from './site-prefs';
import { Collapsible } from '../src/collapsible';
import { LegacyNav, useLegacyTheme } from './legacy-nav';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Attachment, Button, DropdownMenu, FilePicker, FileTree, InputGroup, InputGroupAddon, Message, MessageList, MessageScroller, PromptInput, Segmented, TextField, Theme, ThemedSelect, Trace, type ChatAttachment, type FileTreeNode, type TraceSpan, type Wildness } from '../src';
import { sampleFiles, sampleTree, type SampleFile } from './ai-workbench-content';
import { applyDecisions, downloadDocument, locateEdits, readDocument, reviewEndpoint, maxInstructionLength, type DocumentChange, type ReviewDecision, type ReviewDecisions, type UploadedDocument } from './ai-workbench-document';
import { ReviewEnvelope, ReviewSheet } from './ai-workbench-review';
import './ai-workbench.css';
import { CodeWorkbench } from './code-workbench';

type Kind = 'attachment' | 'prompt-input' | 'message-list' | 'file-picker' | 'input-group';
const models = [{ value: 'fast', label: '快速模型（模拟）' }, { value: 'pro', label: '细致模型（模拟）' }];
export function AttachmentExample({ disabled, report, onItemsChange }: { disabled?: boolean; report?: (s: string) => void; onItemsChange?: (items: ChatAttachment[]) => void }) {
  const [items, setItems] = useState<ChatAttachment[]>([]);
  const [error, setError] = useState('');
  const counter = useRef(0);
  useEffect(() => onItemsChange?.(items), [items, onItemsChange]);
  return <Attachment accept=".txt,.md,.markdown" disabled={disabled} items={items} error={error} onAdd={files => {
    const accepted = files.filter(file => /\.(txt|md|markdown)$/i.test(file.name) && file.size <= 1024 * 1024);
    setError(accepted.length !== files.length ? '仅支持 1 MB 以内的 TXT 或 Markdown 文件。' : '');
    setItems(current => [...current, ...accepted.map(file => ({ id: String(++counter.current), name: file.name }))]);
    if (accepted.length) report?.(accepted.map(file => file.name).join('、'));
  }} onRemove={id => {setItems(current => current.filter(item => item.id !== id)); setError('');}} />;
}
export function ChatPreview({ kind, disabled, report }: { kind: Kind; disabled: boolean; report: (s: string) => void }) {
  const [value, setValue] = useState('');
  const [recovered, setRecovered] = useState(false);
  const [lastSelected, setLastSelected] = useState('');
  if (kind === 'file-picker') return <div>
    <FilePicker accept=".txt,.md" disabled={disabled} onSelect={files => {setLastSelected(files[0]?.name ?? ''); report(files[0]?.name ?? '');}}
      renderTrigger={({open, disabled}) => <Button onClick={open} disabled={disabled}>选择资料</Button>} />
    {lastSelected && <p role="status">已选择：{lastSelected}</p>}
  </div>;
  if (kind === 'input-group') return <InputGroup>
    <TextField label="链接" value={value} onChange={e => setValue(e.target.value)} disabled={disabled} />
    <InputGroupAddon><Button disabled={disabled || !value.trim()} onClick={() => report(value)}>检查链接</Button></InputGroupAddon>
  </InputGroup>;
  if (kind === 'attachment') return <AttachmentExample disabled={disabled} report={report} />;
  if (kind === 'prompt-input') return <PromptInput disabled={disabled} value={value} placeholder="描述任务、约束与交付形式…"
    onChange={setValue} onSend={() => {report(value); setValue('');}}
    toolbar={<Button variant="secondary" disabled={disabled} onClick={() => setValue('请汇总已知限制，并给出下一步行动清单。')}>插入任务模板</Button>}>
    <AttachmentExample disabled={disabled} report={report} />
  </PromptInput>;
  return <MessageList messages={[{ id: '1', role: 'user', content: '整理这份方案' }, { id: '2', role: 'assistant',
    content: recovered ? '已恢复。先列结论，再列行动项。' : '演示失败状态。', status: recovered ? undefined : 'error' }]}
    retryDisabled={disabled} onRetry={() => {setRecovered(true); report('已重试');}} />;
}
const effortOptions = [{ value: 'standard', label: '标准' }, { value: 'deep', label: '深入' }];
const modes = [
  { value: 'restrained', label: '克制' },
  { value: 'standard', label: '标准' },
  { value: 'wild', label: '狂野' },
] as const;
const reviewSteps = ['选择文件', '引用并发送', '拆封产物', '采纳差异'];

type Turn = {
  id: number;
  prompt: string;
  file?: WorkbenchFile;
  body: string;
  status: 'streaming' | 'error' | 'stopped' | 'complete';
  opened: boolean;
  decisions: ReviewDecisions;
  changes?: DocumentChange[];
  trace?: TraceSpan[];
  appliedRevision?: number;
};

type WorkbenchFile = SampleFile | UploadedDocument;
type WorkbenchState = { uploads: UploadedDocument[]; turns: Turn[] };

function isUpload(file?: WorkbenchFile): file is UploadedDocument {
  return Boolean(file && 'source' in file);
}

function changesFor(turn?: Turn) {
  return turn?.changes ?? (turn?.file && !isUpload(turn.file) ? turn.file.changes : []);
}

export default function AIWorkbench({ codeMode = false }: { codeMode?: boolean }) {
  const [value, setValue] = useState('');
  const [model, setModel] = useState('fast');
  const [effort, setEffort] = useState('standard');
  const wildness = useSiteWildness();
  const [dark, setDark] = useLegacyTheme();
  const [selectedId, setSelectedId] = useState<string>();
  const [referenceId, setReferenceId] = useState<string>();
  const [folders, setFolders] = useState(['uploads', 'drafts']);
  const [fileError, setFileError] = useState('');
  const [reviewProvider, setReviewProvider] = useState<'qwen4' | 'openai'>();
  const [reading, setReading] = useState(false);
  const [{ uploads, turns }, setWorkbench] = useState<WorkbenchState>({ uploads: [], turns: [] });
  const [activeReviewId, setActiveReviewId] = useState<number>();
  const [busy, setBusy] = useState(false);
  const [failNext, setFailNext] = useState(false);
  const composer = useRef<HTMLDivElement>(null);
  const citedFromMenu = useRef(false);
  const reviewHeading = useRef<HTMLHeadingElement>(null);
  const latestEnvelope = useRef<HTMLButtonElement>(null);
  const fileSequence = useRef(0);
  const active = useRef<{ id: number; cancel: () => void } | null>(null);
  const allFiles = [...uploads, ...sampleFiles];
  const selected = allFiles.find(file => file.id === selectedId);
  const reference = allFiles.find(file => file.id === referenceId);
  const nodes: readonly FileTreeNode[] = uploads.length === 0 ? sampleTree : [{
    id: 'uploads', label: '已上传稿件', kind: 'folder',
    children: uploads.map(file => ({ id: file.id, label: file.name, kind: 'file' })),
  }, ...sampleTree];
  const latest = turns.at(-1);
  const latestReview = latest?.file ? latest : undefined;
  const readyReviewId = latestReview?.status === 'complete' ? latestReview.id : undefined;
  const activeReview = turns.find(turn => turn.id === activeReviewId);
  const reviewedFile = activeReview?.file;
  const reviewedUpload = isUpload(reviewedFile) ? uploads.find(file => file.id === reviewedFile.id) : undefined;
  const activeChanges = changesFor(activeReview);
  const blockedReview = activeReview && isUpload(reviewedFile)
    ? !reviewedUpload ? '这份稿件已从资料索引移除。'
      : reviewedUpload.revision !== (activeReview.appliedRevision ?? reviewedFile.revision)
        ? '稿件已更新。请重新引用当前稿件再生成差异。' : undefined
    : undefined;
  const usingLiveReview = isUpload(reference) || (busy && isUpload(latest?.file));
  const instructionTooLong = isUpload(reference) && value.trim().length > maxInstructionLength;
  const stage = Object.values(latestReview?.decisions ?? {}).includes('accepted') ? reviewSteps.length
    : latestReview?.opened ? 3 : latestReview ? 2 : selected ? 1 : 0;

  useEffect(() => {
    const title = document.title;
    const configuration = new AbortController();
    document.title = 'AI 对话工作台 / Wild UI';
    void fetch(reviewEndpoint, { signal: configuration.signal }).then(response => response.ok ? response.json() : undefined)
      .then(result => {
        if (!configuration.signal.aborted && (result?.provider === 'qwen4' || result?.provider === 'openai')) setReviewProvider(result.provider);
      }).catch(() => {});
    return () => {
      document.title = title;
      configuration.abort();
      active.current?.cancel();
      active.current = null;
    };
  }, []);

  useLayoutEffect(() => {
    if (readyReviewId === undefined) return;
    const focused = document.activeElement;
    if (focused === document.body || composer.current?.contains(focused)) latestEnvelope.current?.focus();
  }, [readyReviewId]);

  async function addFiles(files: File[]) {
    setReading(true);
    setFileError('');
    const results = await Promise.allSettled(files.map(readDocument));
    const additions: UploadedDocument[] = [];
    const errors: string[] = [];
    results.forEach((result, index) => {
      if (result.status === 'fulfilled') additions.push({ ...result.value, id: 'upload-' + ++fileSequence.current });
      else errors.push(files[index].name + '：' + (result.reason instanceof Error ? result.reason.message : '读取失败。'));
    });
    if (additions.length) {
      setWorkbench(current => ({ ...current, uploads: [...current.uploads, ...additions] }));
      setSelectedId(additions[0].id);
      setFolders(current => current.includes('uploads') ? current : [...current, 'uploads']);
    }
    setFileError(errors.join(' '));
    setReading(false);
  }

  function removeUpload(id: string) {
    setWorkbench(current => ({ ...current, uploads: current.uploads.filter(file => file.id !== id) }));
    setSelectedId(current => current === id ? undefined : current);
    setReferenceId(current => current === id ? undefined : current);
  }

  function write(id: number, update: Partial<Pick<Turn, 'status' | 'body' | 'opened' | 'changes' | 'trace'>>) {
    setWorkbench(current => ({ ...current, turns: current.turns.map(turn => turn.id === id ? { ...turn, ...update } : turn) }));
  }

  function finish(turnId: number, result: Pick<Turn, 'status' | 'body' | 'changes' | 'trace'>) {
    active.current = null;
    setBusy(false);
    write(turnId, result);
  }

  function runDocumentReview(turn: Turn, file: UploadedDocument) {
    const controller = new AbortController();
    const request = { id: turn.id, cancel: () => controller.abort() };
    const started = performance.now();
    active.current = request;
    void fetch(reviewEndpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: file.name, source: file.source, instruction: turn.prompt }),
      signal: controller.signal,
    }).then(async response => {
      if (!response.headers.get('content-type')?.startsWith('application/json')) {
        throw new Error('当前站点没有接入审阅服务。请使用已配置的本地工作台。');
      }
      const payload = await response.json();
      if (!response.ok) throw new Error(typeof payload?.error === 'string' ? payload.error : '审阅请求失败，请重试。');
      const received = performance.now();
      const changes = locateEdits(file.source, payload);
      if (active.current !== request) return;
      const body = changes.length ? `已为《${file.name}》生成 ${changes.length} 条修改建议。` : `《${file.name}》已审阅，模型未建议修改。`;
      const trace: TraceSpan[] = [
        { id: 'request', label: '请求审阅服务', start: 0, duration: Math.round(received - started), status: 'ok' },
        { id: 'anchors', label: '核对原文位置', start: Math.round(received - started), duration: Math.round(performance.now() - received), status: 'ok' },
      ];
      finish(turn.id, { status: 'complete', body, changes, trace });
    }).catch((error: unknown) => {
      if (active.current !== request) return;
      finish(turn.id, { status: 'error', body: error instanceof Error ? error.message : '审阅请求失败，请重试。' });
    });
  }

  function simulateReply(id: number, file: SampleFile | undefined, shouldFail: boolean) {
    const detailed = model === 'pro' || effort === 'deep';
    const parts = detailed ? ['先列结论。', '再核对资料与假设。', '最后整理可执行事项。'] : ['先列结论。', '再整理行动项。'];
    const started = performance.now();
    let count = 0;
    const timer = setInterval(() => {
      count += 1;
      const finished = count === parts.length;
      if (shouldFail || finished) {
        clearInterval(timer);
      }
      if (shouldFail) {
        finish(id, { status: 'error', body: '模拟请求失败。可以重试这一条对话。' });
        return;
      }
      const body = file
        ? finished ? `已为《${file.name}》准备 ${file.changes.length} 条修改建议。` : `正在核对《${file.name}》的原文与修改建议…`
        : parts.slice(0, count).join('\n');
      if (finished) finish(id, { status: 'complete', body, trace: file
        ? [{ id: 'sample', label: '准备示例差异', start: 0, duration: Math.round(performance.now() - started), status: 'ok' }]
        : undefined });
      else write(id, { status: 'streaming', body });
    }, 650);
    active.current = { id, cancel: () => clearInterval(timer) };
  }

  function run(turn: Turn, shouldFail = false) {
    if (active.current) return;
    setBusy(true);
    if (isUpload(turn.file)) runDocumentReview(turn, turn.file);
    else simulateReply(turn.id, turn.file, shouldFail);
  }
  function send() {
    if (!value.trim() || active.current || instructionTooLong) return;
    const id = turns.length + 1;
    const turn: Turn = {
      id, prompt: value.trim(), file: reference,
      body: '', status: 'streaming', opened: false, decisions: {},
    };
    setWorkbench(current => ({ ...current, turns: [...current.turns, turn] }));
    setValue('');
    setReferenceId(undefined);
    setFailNext(false);
    run(turn, failNext);
  }

  function stop() {
    if (!active.current) return;
    const { id, cancel } = active.current;
    active.current = null;
    cancel();
    setBusy(false);
    write(id, { status: 'stopped' });
  }

  function openReview(id: number) {
    write(id, { opened: true });
    setActiveReviewId(id);
    reviewHeading.current?.focus();
  }

  function updateDecisions(getDecisions: (turn: Turn) => ReviewDecisions) {
    setWorkbench(current => {
      const turn = current.turns.find(item => item.id === activeReviewId);
      if (!turn) return current;
      const decisions = getDecisions(turn);
      let update = { ...turn, decisions };
      let nextUploads = current.uploads;
      if (isUpload(turn.file) && turn.changes) {
        const original = turn.file;
        const draft = current.uploads.find(file => file.id === original.id);
        if (!draft || draft.revision !== (turn.appliedRevision ?? original.revision)) return current;
        const source = applyDecisions(original.source, turn.changes, decisions);
        if (source !== draft.source) {
          const revision = draft.revision + 1;
          nextUploads = current.uploads.map(file => file.id === draft.id ? { ...file, source, revision } : file);
          update = { ...update, appliedRevision: revision };
        }
      }
      return { uploads: nextUploads, turns: current.turns.map(item => item.id === turn.id ? update : item) };
    });
  }

  function decide(changeId: string, decision: ReviewDecision) {
    updateDecisions(turn => ({ ...turn.decisions, [changeId]: turn.decisions[changeId] === decision ? undefined : decision }));
  }

  function focusPrompt() {
    composer.current?.querySelector('textarea')?.focus();
  }

  function citeFile(id: string) {
    setReferenceId(id);
    setValue(current => current.trim() ? current : '润色这份稿件，让开头和下一步更清楚。');
    focusPrompt();
  }

  return <Theme recipe="product" className="ai-workbench-page" scheme={dark ? 'dark' : 'light'} wildness={wildness}>
    <LegacyNav dark={dark} onDark={setDark}/>
    <header className="ai-review-bar">
      <div className="ai-review-frame ai-review-bar-inner">
        <nav aria-label="工作台模式" className="ai-workbench-modes">
          <a className="rw-nav-key" href="#/patterns/ai-workbench" aria-current={codeMode ? undefined : 'page'}>文档审阅</a>
          <a className="rw-nav-key" href="#/patterns/ai-workbench/code" aria-current={codeMode ? 'page' : undefined}>代码助手</a>
        </nav>
        <div className="ai-review-controls">
          <Segmented label="界面强度" options={modes} value={wildness} onValueChange={next => saveSiteWildness(next as Wildness)} />
        </div>
      </div>
    </header>

    <main className="ai-review-frame ai-review-main">
      <div hidden={!codeMode}><CodeWorkbench /></div>
      <div hidden={codeMode}>
      <div className="ai-review-grid">
        <section className="ai-review-panel ai-review-files" aria-labelledby="ai-review-files-title">
          <header className="ai-review-panel-heading"><h2 id="ai-review-files-title">资料索引</h2><small>{uploads.length} 份已上传</small></header>
          <div className="ai-review-upload">
            <FilePicker accept=".md,.markdown,.txt" multiple label="上传稿件" disabled={reading} onSelect={addFiles} descriptionId="ai-review-upload-types" />
            <small id="ai-review-upload-types">Markdown / TXT · UTF-8 · 64 KiB</small>
            {reading && <p role="status">正在读取稿件…</p>}
            {fileError && <p role="alert">{fileError}</p>}
          </div>
          <div className="ai-review-file-list">
            <FileTree label="稿件列表" nodes={nodes} expanded={folders} selectedId={selectedId} onExpandedChange={setFolders}
              onSelect={node => setSelectedId(node.id)} />
          </div>
          {selected && <section className="ai-review-source" aria-label="稿件选段">
            <h3>{isUpload(selected) ? '当前稿件' : '原稿选段'}</h3>
            {isUpload(selected) ? <>
              <pre className="ai-review-document-text" tabIndex={0} aria-label="当前稿件选段">
                {selected.source.length > 1200 ? selected.source.slice(0, 1200) + '…' : selected.source}
              </pre>
              <Button size="sm" variant="quiet" aria-label={'移除 ' + selected.name} onClick={() => removeUpload(selected.id)}>移除</Button>
            </> : selected.changes.map(change => <p key={change.id}>{change.before}</p>)}
          </section>}
        </section>

        <section className="ai-review-panel ai-review-conversation" aria-labelledby="ai-review-chat-title">
          <header className="ai-review-intro">
            <h1>AI 对话工作台</h1>
            <p>上传稿件，引用并发送给 AI。采纳建议后下载更新的稿件。</p>
            <h2 className="rw-sr-only" id="ai-review-chat-title">对话与交付</h2>
            <ol className="ai-review-steps" aria-label="审阅步骤">
              {reviewSteps.map((step, index) => <li key={step} aria-current={index === stage ? 'step' : undefined} data-done={index < stage || undefined}>
                <span aria-hidden="true">{index < stage ? '✓' : index + 1}</span>{step}
              </li>)}
            </ol>
          </header>
          <div className="ai-review-thread">
            {latest ? <MessageScroller label="对话记录">
              {turns.map(turn => <div key={turn.id} className="ai-review-turn">
                <Message role="user" metadata={turn.file && '@ ' + turn.file.name}>
                  <p className="ai-review-message-text">{turn.prompt}</p>
                </Message>
                <Message role="assistant" label="审阅助手" status={turn.status === 'complete' ? undefined : turn.status}
                  actions={turn.status === 'error' && <Button size="sm" variant="secondary" disabled={busy} onClick={() => {
                    if (!active.current) { write(turn.id, { status: 'streaming', body: '' }); run(turn); }
                  }}>重试</Button>}>
                  {turn.body && <p className="ai-review-message-text">{turn.body}</p>}
                  {turn.trace && <Collapsible.Root className="ai-review-trace" defaultOpen>
                    <Collapsible.Trigger>审阅记录</Collapsible.Trigger>
                    <Collapsible.Panel keepMounted><Trace label="审阅耗时" spans={turn.trace} /></Collapsible.Panel>
                  </Collapsible.Root>}
                  {turn.file && turn.status === 'complete' && <ReviewEnvelope id={turn.id} name={turn.file.name} opened={turn.opened}
                    changeCount={changesFor(turn).length} onOpen={() => openReview(turn.id)} ref={turn.id === latest.id ? latestEnvelope : undefined} />}
                </Message>
              </div>)}
            </MessageScroller> : <div className="ai-review-empty-thread">
              <span className="ai-review-document-mark" aria-hidden="true"><i /><i /><i /></span>
              <strong>从一份稿件开始</strong>
              <p>上传或选择左边的稿件，引用后发送审阅指令。</p>
              <Button size="sm" variant="quiet" onClick={() => {
                setValue('把这些资料整理成摘要、风险和三条行动建议。');
                focusPrompt();
              }}>试用：整理资料</Button>
            </div>}
          </div>

          <div className="ai-review-composer" ref={composer}>
            {!usingLiveReview && <div className="ai-review-model-options site-control-row site-field-stack site-toolbar">
              <ThemedSelect className="site-toolbar-field" label="模型" options={models} value={model} onValueChange={next => { if (next) setModel(next); }} disabled={busy} />
              <ThemedSelect className="site-toolbar-field" label="思考强度" options={effortOptions} value={effort} onValueChange={next => { if (next) setEffort(next); }} disabled={busy} />
              <Button size="sm" variant="quiet" aria-pressed={failNext} disabled={busy} onClick={() => setFailNext(current => !current)}>
                {failNext ? '取消模拟失败' : '模拟下次失败'}
              </Button>
            </div>}
            <PromptInput value={value} onChange={setValue} onSend={send} busy={busy} onStop={stop} placeholder="描述任务、约束与交付形式…"
              toolbar={<>
                <div className="ai-review-cite-actions site-control-row">
                  <Button size="sm" variant="quiet" disabled={!selected || selected.id === reference?.id}
                    onClick={() => { if (selected) citeFile(selected.id); }}>@ 引用文件</Button>
                  <DropdownMenu.Root modal={false}>
                    <DropdownMenu.Trigger aria-label="从列表引用稿件" render={<Button size="icon-sm" variant="quiet" />}>▾</DropdownMenu.Trigger>
                    <DropdownMenu.Content side="top" className="ai-review-cite-menu" aria-label="引用稿件"
                      finalFocus={() => {
                        if (!citedFromMenu.current) return true;
                        citedFromMenu.current = false;
                        return composer.current?.querySelector('textarea') ?? true;
                      }}>
                      {allFiles.map(file => <DropdownMenu.Item key={file.id} disabled={file.id === reference?.id} onClick={() => {
                        citedFromMenu.current = true;
                        citeFile(file.id);
                      }}><span>{file.name}</span><small>{isUpload(file) ? '已上传' : '示例'}</small></DropdownMenu.Item>)}
                    </DropdownMenu.Content>
                  </DropdownMenu.Root>
                </div>
                {usingLiveReview && <small>{reviewProvider === 'qwen4' ? '引用稿件和指令将交给本地 Qwen4。'
                  : reviewProvider === 'openai' ? '引用稿件和指令将提交给 OpenAI。' : '发送仅提交引用稿件和审阅指令。'}</small>}
              </>}>
              {reference && <span key={reference.id} className="ai-review-reference">
                <span>@ {reference.name}</span>
                <Button size="sm" variant="quiet" aria-label={'移除引用 ' + reference.name}
                  onClick={() => { setReferenceId(undefined); focusPrompt(); }}>×</Button>
              </span>}
            </PromptInput>
            {instructionTooLong && <p role="alert">请将真实审阅指令缩短至 {maxInstructionLength} 字符以内。</p>}
          </div>
        </section>

        <section id="ai-review-panel" className="ai-review-panel ai-review-canvas" aria-labelledby="ai-review-title">
          <header className="ai-review-panel-heading">
            <h2 id="ai-review-title" ref={reviewHeading} tabIndex={-1}>校对画布</h2>
            <small>{reviewedFile ? activeChanges.length + ' 处差异' : '待拆封'}</small>
          </header>
          {activeReview && reviewedFile ? <ReviewSheet key={activeReview.id} name={reviewedFile.name} changes={activeChanges}
            decisions={activeReview.decisions} onDecide={decide} unavailable={blockedReview}
            onAcceptAll={() => updateDecisions(turn => Object.fromEntries(changesFor(turn).map(change => [change.id, 'accepted'])))}
            content={reviewedUpload?.source ?? (isUpload(reviewedFile) ? reviewedFile.source : undefined)}
            onDownload={reviewedUpload ? () => downloadDocument(reviewedUpload) : undefined} />
            : <div className="ai-review-empty-review">
              <span className="ai-review-empty-lines" aria-hidden="true"><i /><i /><i /></span>
              <strong>等待拆封</strong>
              <p>拆开对话里的审阅稿，在这里比较原文和建议。</p>
            </div>}
        </section>
      </div>
      </div>
    </main>
  </Theme>;
}

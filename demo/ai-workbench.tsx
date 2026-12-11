import { useEffect, useRef, useState } from 'react';
import { Attachment, Button, Card, FilePicker, InputGroup, InputGroupAddon, TextField, MessageList, PromptInput, Theme, ThemedSelect, type ChatAttachment, type ChatMessage } from '../src';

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
export default function AIWorkbench() {
  const [value, setValue] = useState('');
  const [model, setModel] = useState('fast');
  const [effort, setEffort] = useState('standard');
  const effortOptions = [{ value: 'standard', label: '标准' }, { value: 'deep', label: '深入' }];
  const [attachments, setAttachments] = useState<ChatAttachment[]>([]);
  const [attachmentVersion, setAttachmentVersion] = useState(0);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [busy, setBusy] = useState(false);
  const [failNext, setFailNext] = useState(false);
  const serial = useRef(0);
  const active = useRef<{ id: string; timer: ReturnType<typeof setInterval> } | null>(null);
  useEffect(() => () => { if (active.current) clearInterval(active.current.timer); }, []);
  function write(id: string, update: Partial<ChatMessage>) {
    setMessages(current => current.map(message => message.id === id ? { ...message, ...update } : message));
  }
  function run(id: string, shouldFail: boolean) {
    if (active.current) return;
    setBusy(true);
    const parts = model === 'pro' || effort === 'deep' ? ['先列结论。', '再核对资料与假设。', '最后整理可执行事项。'] : ['先列结论。', '再整理行动项。'];
    let count = 0;
    const timer = setInterval(() => {
      if (shouldFail || ++count === parts.length) {
        clearInterval(timer); active.current = null; setBusy(false);
        write(id, shouldFail ? { status: 'error', content: '模拟请求失败，未连接真实模型。' } : { status: undefined, content: parts.join('\n') });
      } else write(id, { content: parts.slice(0, count).join('\n') });
    }, 650);
    active.current = { id, timer };
  }
  function send() {
    if (!value.trim() || active.current) return;
    const id = String(++serial.current);
    const response = id + '-reply';
    setMessages(current => [...current, { id, role: 'user', content: attachments.length ? <>{value}<small style={{display: "block"}}>附带：{attachments.map(item => item.name).join("、")}</small></> : value }, { id: response, role: 'assistant', content: '', status: 'streaming' }]);
    setValue(''); setAttachments([]); setAttachmentVersion(v => v + 1); setFailNext(false); run(response, failNext);
  }
  function stop() {
    if (!active.current) return;
    const { id, timer } = active.current;
    clearInterval(timer); active.current = null; setBusy(false); write(id, { status: 'stopped' });
  }
  return <Theme wildness="wild"><main className="rw-ai-workbench">
    <a className="rw-pressable" href="#/">返回组件文档</a>
    <h1>AI 对话工作台</h1><p>本地模拟。附件不会读取内容或上传，模型不会发起请求。</p>
    <section className="rw-ai-thread" aria-label="会话工作区">
      <Card><MessageList messages={messages} empty={<>
        <strong>从一项任务开始</strong><p>可先添加资料，再描述目标和交付形式。</p>
        <Button variant="secondary" onClick={() => setValue('把这些资料整理成摘要、风险和三条行动建议。')}>试用：整理资料</Button>
      </>} retryDisabled={busy} onRetry={id => {if (!active.current) {write(id, {status: 'streaming', content: ''}); run(id, false);}}} /></Card>
      <PromptInput value={value} onChange={setValue} onSend={send} busy={busy} onStop={stop} placeholder="描述任务、约束与交付形式…"
        toolbar={<>
          <ThemedSelect label="模型" options={models} value={model} onValueChange={next => { if (next) setModel(next); }} disabled={busy} />
          <ThemedSelect label="思考强度" options={effortOptions} value={effort} onValueChange={next => { if (next) setEffort(next); }} disabled={busy} />
          <Button variant="quiet" aria-pressed={failNext} disabled={busy} onClick={() => setFailNext(v => !v)}>{failNext ? '取消模拟失败' : '模拟下次失败'}</Button>
        </>}>
        <AttachmentExample key={attachmentVersion} disabled={busy} onItemsChange={setAttachments} />
      </PromptInput>
    </section>
  </main></Theme>;
}

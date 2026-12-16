'use client';
import { useRef, useState, type ReactNode } from 'react';
import { useLocale } from '../locale.js';
import { Button } from '../button.js';
import { StatCard } from '../stat-card.js';
import { Chart } from '../operational-reading.js';
import { CodeBlock } from '../code-block.js';
import { RichTextEditor } from './content.js';
import { AgentPanel, type AgentTask } from '../agent-panel.js';

export interface CitationExcerpt { id: string; title: string; source: string; quote: string; url?: string }
export function CitationReader({ items }: { items: readonly CitationExcerpt[] }) {
  const en = useLocale() === 'en-US';
  const [selected, select] = useState('');
  const excerpt = useRef<HTMLElement>(null);
  const item = items.find(i => i.id === selected) ?? items[0];
  if (!item) return null;
  const index = item.quote ? item.source.indexOf(item.quote) : -1;
  return <div className="rw-pro-stack">
    <div className="rw-pro-row">{items.map(entry =>
      <Button key={entry.id} variant="secondary" size="sm" aria-pressed={entry.id === item.id} onClick={() => {
        select(entry.id);
        requestAnimationFrame(() => {
          excerpt.current?.focus({ preventScroll: true });
          excerpt.current?.scrollIntoView({ block: 'nearest' });
        });
      }}>{entry.title}</Button>)}</div>
    <div className="rw-pro-preview">
      {index < 0 ? item.source : <>{item.source.slice(0,index)}<mark tabIndex={-1} ref={excerpt}>{item.quote}</mark>
        {item.source.slice(index+item.quote.length)}</>}
    </div>
    {item.url && /^https?:\/\//i.test(item.url) &&
      <a href={item.url} target="_blank" rel="noopener noreferrer">{en ? 'Open source' : '打开来源'}</a>}
  </div>;
}

export function TokenAnalytics({ input, output, elapsedMs, inputRate, outputRate, currency = 'USD' }: {
  input: number; output: number; elapsedMs: number; inputRate: number; outputRate: number; currency?: string;
}) {
  const en = useLocale() === 'en-US';
  const cost = (input*inputRate + output*outputRate)/1000000;
  return <div className="rw-kanban">
    <StatCard label={en ? 'Total tokens' : 'Token 合计'} value={input + output}/>
    <StatCard label={en ? 'Estimated cost' : '预估费用'} value={currency + ' ' + cost.toFixed(6)}/>
    <StatCard label={en ? 'Output speed' : '输出速度'} value={elapsedMs > 0 ? (output*1000/elapsedMs).toFixed(1)+' t/s' : '—'}/>
  </div>;
}

export function AIFeedback({ onFeedback, onRegenerate }: {
  onFeedback: (rating: 'up' | 'down', comment: string) => void; onRegenerate: () => void;
}) {
  const en = useLocale() === 'en-US';
  const [comment, edit] = useState('');
  const [rating, set] = useState('');
  return <div className="rw-pro-row rw-ai-feedback">
    <input className="rw-input" aria-label={en ? 'Correction' : '纠错内容'} placeholder={en ? 'Optional correction' : '补充纠错内容'}
      value={comment} onChange={e => edit(e.target.value)}/>
    {(['up','down'] as const).map(key => <Button variant="secondary" size="sm" key={key}
      aria-pressed={rating === key} onClick={() => { onFeedback(key,comment); set(key); }}>
      {key === 'up' ? en ? 'Helpful' : '有帮助' : en ? 'Incorrect' : '有误'}</Button>)}
    <Button size="sm" onClick={() => { set(''); edit(''); onRegenerate(); }}>{en ? 'Regenerate' : '重新生成'}</Button>
  </div>;
}

export function AICanvas({ markdown, code, onChange, assistant }: {
  markdown: string; code: string; onChange: (markdown: string, code: string) => void; assistant?: ReactNode;
}) {
  const en = useLocale() === 'en-US';
  return <div className="rw-pro-stack">
    {assistant}
    <div className="rw-pro-pair">
      <RichTextEditor label={en ? 'Document' : '文档'} value={markdown} onChange={next => onChange(next,code)}/>
      <label>{en ? 'Code' : '代码'}<textarea className="rw-input" spellCheck={false} rows={10}
        value={code} onChange={e => onChange(markdown,e.target.value)}/></label>
    </div>
    <CodeBlock label={en ? 'Code preview' : '代码预览'} code={code}/>
  </div>;
}

export function AgentWorkflow({ steps, onRetry, onStop }: {
  steps: readonly AgentTask[]; onRetry?: (id: string) => void; onStop?: () => void;
}) {
  const en = useLocale() === 'en-US';
  const [id, select] = useState('');
  const current = id === '-' ? undefined :
    steps.find(s => s.id === id) ?? steps.find(s => s.state === 'running') ?? steps.at(-1);
  return <div className="rw-pro-stack">
    <div className="rw-pro-row">{steps.map((step,i) => <span key={step.id}>
      {i > 0 && <span aria-hidden="true"> → </span>}
      <Button size="sm" variant={step.id === current?.id ? 'primary' : 'secondary'} aria-pressed={step.id === current?.id}
        onClick={() => select(step.id)}>{i+1} · {step.title}</Button>
    </span>)}</div>
    <AgentPanel title={en ? 'Execution' : '执行进度'} tasks={steps.map(step => ({ ...step, open: step.id === current?.id,
      onOpenChange: open => select(open ? step.id : '-'), actions: step.state === 'error' && onRetry ?
        <Button size="sm" onClick={() => onRetry(step.id)}>{en ? 'Retry' : '重试'}</Button> : step.actions }))} onStop={onStop}/>
  </div>;
}

/** Runtime allowlist for untrusted, structured model output. No HTML, actions, URLs or arbitrary props. */
export function GenerativeUI({ value }: { value: unknown }) {
  const en = useLocale() === 'en-US';
  const invalid = <p role="alert">{en ? 'Unsupported content' : '无法显示此结构'}</p>;
  if (!Array.isArray(value) || !value.length || value.length > 30) return invalid;
  const short = (x: unknown): x is string => typeof x === 'string' && x.length <= 4096;
  const nodes: ReactNode[] = [];
  for (const block of value) {
    const key = nodes.length;
    if (!block || !short(block.label)) return invalid;
    switch (block.type) {
      case 'text': nodes.push(<p key={key}>{block.label}</p>); break;
      case 'metric':
        if (!short(block.value) && !Number.isFinite(block.value)) return invalid;
        nodes.push(<StatCard key={key} label={block.label} value={block.value}/>); break;
      case 'chart': {
        const data: { id: string; label: string; value: number }[] = [];
        if (!Array.isArray(block.data) || block.data.length > 100) return invalid;
        for (const point of block.data) {
          if (!short(point?.label) || !Number.isFinite(point.value) || point.value < 0) return invalid;
          data.push({ id: String(data.length), label: point.label, value: point.value });
        }
        nodes.push(<Chart key={key} label={block.label} data={data}/>); break;
      }
      default: return invalid;
    }
  }
  return <div className="rw-pro-stack">{nodes}</div>;
}

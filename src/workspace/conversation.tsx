'use client';
import { useMemo, useState, useRef, type ReactNode } from 'react';
import { useLocale } from '../locale.js';
import { Composer, type ComposerDraft, type ComposerOptions } from '../composer.js';
import { Button } from '../button.js';
import { Input } from '../input.js';
import { Textarea } from '../textarea.js';
import { ThemedSelect } from '../themed-select.js';
import { hits, serialize, parseArchive } from './archive.js';
import type { ChatRecord, ChatEntry } from '../suite/chat.js';
import { VirtualThread } from './windows.js';
import { Progress } from '../progress.js';
import { FilePicker } from '../file-picker.js';
import { DiffView } from '../diff-view.js';
type Records = { records: ChatRecord[] };
type Select = (thread: string, entry: string) => void;
/** Search every thread and navigate directly to the matching branch. */
export function ChatSearch({ records, onSelect }: Records & { onSelect: Select }) {
  const [q, type] = useState(''),
    en = useLocale() === 'en-US';
  const matches = useMemo(() => hits(records, q), [records, q]);
  return (
    <div className="rw-pro-stack">
      <Input
        type="search"
        placeholder={en ? 'All conversations' : '搜索所有会话'}
        aria-label={en ? 'All conversations' : '搜索所有会话'}
        value={q}
        onChange={e => type(e.target.value)}
      />
      {q && (
        <>
          <small role="status">{matches.length}</small>
          {!!matches.length && (
            <VirtualThread
              key={q}
              height={232}
              label={en ? 'Results' : '命中消息'}
              messages={matches.map((m, i) => ({ ...m, id: String(i) }))}
              focusId="0"
              render={m => (
                <Button variant="quiet" onClick={() => onSelect(m.thread, m.entry)}>
                  {m.title} · {m.question.slice(0, 40)}
                </Button>
              )}
            />
          )}
        </>
      )}
    </div>
  );
}
/** Copy, edit, star, share or quote a message. Sharing requires a host action. */
export function MessageActions({
  text,
  starred,
  onStar,
  onQuote,
  onShare,
  onEdit,
}: {
  text: string;
  starred?: boolean;
  onStar?: (next: boolean) => void;
  onQuote?: (text: string) => void;
  onShare?: (text: string) => void;
  onEdit?: () => void;
}) {
  const en = useLocale() === 'en-US',
    [note, say] = useState('');
  return (
    <div className="rw-pro-row rw-chat-compact-actions">
      <Button
        variant="quiet"
        size="sm"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(text);
            say(en ? 'Copied' : '已复制');
          } catch {
            say(en ? 'Copy manually' : '请手动复制');
          }
        }}
      >
        {en ? 'Copy' : '复制'}
      </Button>
      {onEdit && (
        <Button size="sm" variant="quiet" onClick={onEdit}>
          {en ? 'Edit' : '编辑'}
        </Button>
      )}
      {onStar && (
        <Button variant="quiet" size="sm" aria-pressed={starred} onClick={() => onStar(!starred)}>
          {en ? 'Star' : '收藏'}
        </Button>
      )}
      {onShare && (
        <Button variant="quiet" size="sm" onClick={() => onShare(text)}>
          {en ? 'Share' : '分享'}
        </Button>
      )}
      {onQuote && (
        <Button
          variant="quiet"
          size="sm"
          onClick={() =>
            onQuote(
              text
                .split('\n')
                .map(s => '> ' + s)
                .join('\n') + '\n\n',
            )
          }
        >
          {en ? 'Quote' : '引用回复'}
        </Button>
      )}
      <small role="status">{note}</small>
    </div>
  );
}
/** Inline discussion scoped to one parent message. */
export function MessageThread({
  items,
  onReply,
}: {
  items: readonly string[];
  onReply: (s: string) => void;
}) {
  const [text, type] = useState(''),
    en = useLocale() === 'en-US';
  return (
    <details className="rw-disclosure-stack">
      <summary className="rw-disclosure">
        {en ? 'Replies' : '讨论'} · {items.length}
      </summary>
      <div className="rw-disclosure-body">
        {!!items.length && (
          <div className="rw-disclosure-notes">
            {items.map((x, i) => (
              <p key={i}>{x}</p>
            ))}
          </div>
        )}
        <Textarea
          value={text}
          onChange={e => type(e.target.value)}
          aria-label={en ? 'Reply' : '回复'}
        />
        <Button
          disabled={!text.trim()}
          onClick={() => {
            onReply(text);
            type('');
          }}
        >
          {en ? 'Reply' : '回复'}
        </Button>
      </div>
    </details>
  );
}
/** Virtualized preorder traversal retaining every branch and sibling, including old versions. */
export function BranchTree({
  entries,
  current,
  onSelect,
}: {
  entries: ChatEntry[];
  current?: string;
  onSelect: (id: string) => void;
}) {
  const en = useLocale() === 'en-US';
  const tree = useMemo(() => {
    const groups = new Map<string, ChatEntry[]>();
    for (const e of entries) {
      const k = e.parent ?? '';
      if (!groups.has(k)) groups.set(k, []);
      groups.get(k)!.push(e);
    }
    const result: { id: string; depth: number; question: string }[] = [],
      seen = new Set<string>();
    const todo = (groups.get('') ?? []).map(e => ({ e, depth: 0 })).reverse();
    while (todo.length) {
      const { e, depth } = todo.pop()!;
      if (seen.has(e.id)) continue;
      seen.add(e.id);
      result.push({ id: e.id, depth, question: e.question });
      const children = groups.get(e.id) ?? [];
      for (let i = children.length - 1; i >= 0; i--)
        todo.push({ e: children[i], depth: depth + 1 });
    }
    return result;
  }, [entries]);
  return (
    <VirtualThread
      label={en ? 'Branch tree' : '分支树'}
      height={260}
      focusId={current}
      messages={tree}
      render={e => (
        <div style={{ paddingInlineStart: Math.min(8, e.depth) * 12 }}>
          <Button
            size="sm"
            variant="outline"
            aria-pressed={current === e.id}
            onClick={() => onSelect(e.id)}
          >
            {e.depth ? '↳ ' : ''}
            {e.depth + 1} · {e.question.slice(0, 40)}
          </Button>
        </div>
      )}
    />
  );
}
/** Show context sources with host-provided usage numbers. */
export function ContextInspector({
  sources,
}: {
  sources: { label: string; tokens: number; included: boolean }[];
}) {
  const en = useLocale() === 'en-US';
  return (
    <details>
      <summary className="rw-disclosure">
        {en ? 'Context sources' : '上下文来源'} ·{' '}
        {sources.filter(s => s.included).reduce((n, s) => n + s.tokens, 0)} tokens
      </summary>
      <ol>
        {sources.map((s, i) => (
          <li key={i}>
            {s.included ? '✓' : '−'} {s.label} · {s.tokens}
          </li>
        ))}
      </ol>
    </details>
  );
}
/** User-reviewed memory, stored only through the controlled callback. */
export function MemoryPanel({
  items,
  onChange,
}: {
  items: string[];
  onChange: (next: string[]) => void;
}) {
  const [draft, type] = useState(''),
    en = useLocale() === 'en-US';
  return (
    <div className="rw-pro-stack">
      {items.map((m, i) => (
        <div className="rw-pro-row" key={i}>
          <Input
            aria-label={(en ? 'Memory ' : '记忆 ') + (i + 1)}
            value={m}
            onChange={e => onChange(items.map((v, j) => (i === j ? e.target.value : v)))}
          />
          <Button
            size="sm"
            variant="outline"
            onClick={() => onChange(items.filter((_, j) => i !== j))}
          >
            {en ? 'Delete' : '删除'}
          </Button>
        </div>
      ))}
      <Input
        aria-label={en ? 'New memory' : '新记忆'}
        value={draft}
        onChange={e => type(e.target.value)}
      />
      <Button
        disabled={!draft.trim()}
        onClick={() => {
          onChange([...items, draft]);
          type('');
        }}
      >
        {en ? 'Add memory' : '记住'}
      </Button>
    </div>
  );
}
/** Version prompts and compare edited instructions before applying variables. */
export function PromptStudio({
  initial,
  onApply,
}: {
  initial: string;
  onApply: (value: string) => void;
}) {
  const [versions, save] = useState([initial]),
    [text, type] = useState(initial),
    [vars, set] = useState<Record<string, string>>({});
  const en = useLocale() === 'en-US';
  const names = [...new Set([...text.matchAll(/\{\{([\w.-]+)\}\}/g)].map(m => m[1]))];
  return (
    <div className="rw-pro-stack">
      <div className="rw-pro-row">
        {versions.map((v, i) => (
          <Button key={i} size="sm" variant="outline" onClick={() => type(v)}>
            v{i + 1}
          </Button>
        ))}
      </div>
      <Textarea
        aria-label={en ? 'Instructions' : '指令'}
        value={text}
        onChange={e => type(e.target.value)}
      />
      {names.map(k => (
        <label className="rw-control-column" key={k}>
          {k}
          <Input
            value={Object.hasOwn(vars, k) ? vars[k] : ''}
            onChange={e => set({ ...vars, [k]: e.target.value })}
          />
        </label>
      ))}
      {text !== versions.at(-1) && <DiffView before={versions.at(-1)!} after={text} kind="text" />}
      <div className="rw-pro-row">
        <Button
          variant="outline"
          disabled={versions.at(-1) === text}
          onClick={() => save([...versions, text])}
        >
          {en ? 'Snapshot' : '保存版本'}
        </Button>
        <Button
          disabled={!text.trim() || names.some(k => !Object.hasOwn(vars, k) || !vars[k])}
          onClick={() => onApply(text.replace(/\{\{([\w.-]+)\}\}/g, (_, k) => vars[k]))}
        >
          {en ? 'Apply' : '应用模板'}
        </Button>
      </div>
    </div>
  );
}
/** Select a provider or an application-defined routing policy. */
export function ModelRouter({
  models,
  value,
  onChange,
}: {
  models: { id: string; label: string; policy: string }[];
  value: string;
  onChange: (id: string) => void;
}) {
  const en = useLocale() === 'en-US';
  const selected = models.find(m => m.id === value);
  return (
    <ThemedSelect
      label={en ? 'Routing' : '模型路由'}
      options={models.map(m => ({ value: m.id, label: m.label }))}
      value={selected?.id ?? null}
      disabled={!models.length}
      placeholder={en ? 'Choose a model' : '选择模型'}
      description={selected?.policy}
      onValueChange={next => {
        if (next !== null) onChange(next);
      }}
    />
  );
}
/** Warn when the host token or cost allowance has been reached. */
export function TokenBudget({
  tokens,
  limit,
  cost,
  budget,
}: {
  tokens: number;
  limit: number;
  cost?: number;
  budget?: number;
}) {
  const en = useLocale() === 'en-US',
    over = tokens >= limit || (cost !== undefined && budget !== undefined && cost >= budget);
  return (
    <div>
      <Progress
        label={tokens + ' / ' + limit + ' tokens'}
        value={Math.min(100, (100 * tokens) / Math.max(1, limit))}
      />
      {cost !== undefined && (
        <small>
          {cost} / {budget ?? '—'}
        </small>
      )}
      {over && <strong role="alert">{en ? 'Budget reached' : '已达到预算'}</strong>}
    </div>
  );
}
/** Explicit local export. JSON retains the conversation tree. */
export function ChatExport({
  records,
  onImport,
}: Records & { onImport?: (items: ChatRecord[]) => void }) {
  const [failed, fail] = useState(false),
    en = useLocale() === 'en-US';
  return (
    <div className="rw-pro-row">
      {(['md', 'json', 'html'] as const).map(ext => (
        <Button
          key={ext}
          size="sm"
          variant="quiet"
          onClick={() => {
            const a = document.createElement('a');
            a.href = URL.createObjectURL(
              new Blob([serialize(records, ext)], { type: 'application/octet-stream' }),
            );
            a.download = 'conversations.' + ext;
            a.click();
            setTimeout(() => URL.revokeObjectURL(a.href), 2000);
          }}
        >
          {ext.toUpperCase()}
        </Button>
      ))}
      {onImport && (
        <FilePicker
          accept=".json"
          renderTrigger={({ open, disabled }) => (
            <Button variant="quiet" size="sm" disabled={disabled} onClick={open}>
              <span aria-hidden="true">+</span>
              {en ? 'Import JSON' : '导入 JSON'}
            </Button>
          )}
          onSelect={async files => {
            try {
              if (files[0].size > 12 * 1024 * 1024) throw Error();
              const items = parseArchive(JSON.parse(await files[0].text()));
              onImport(items);
              fail(false);
            } catch {
              fail(true);
            }
          }}
        />
      )}
      {failed && <span role="alert">{en ? 'Invalid archive' : '无效会话文件'}</span>}
    </div>
  );
}
/** Combine pasted context, media files and an optional recorder. Upload and retention belong to the host. */
export function MultimodalComposer({
  onSend,
  recorder,
  preview,
  ...options
}: ComposerOptions & {
  onSend: (draft: ComposerDraft, files: File[]) => Promise<void>;
  recorder?: ReactNode;
  preview?: (file: File) => ReactNode;
}) {
  const [draft, write] = useState<ComposerDraft>({ text: '' }),
    [files, set] = useState<File[]>([]),
    [busy, lock] = useState(false),
    [note, say] = useState('');
  const en = useLocale() === 'en-US',
    guard = useRef(false);
  return (
    <div className="rw-pro-stack">
      {files.map((f, i) => (
        <div key={i} className="rw-pro-row">
          {preview?.(f)}
          <Button
            variant="quiet"
            disabled={busy}
            onClick={() => set(files.filter((_, j) => i !== j))}
          >
            × {f.name}
          </Button>
        </div>
      ))}
      <FilePicker
        label={en ? 'Attach files' : '添加附件'}
        multiple
        disabled={busy}
        onSelect={incoming => set([...files, ...incoming])}
      />
      {recorder}
      <Composer
        {...options}
        value={draft}
        onChange={write}
        disabled={busy}
        onSend={async v => {
          if (guard.current) return;
          guard.current = true;
          lock(true);
          say('');
          try {
            await onSend(v, files);
            write({ text: '' });
            set([]);
          } catch {
            say(en ? 'Failed. Draft retained.' : '发送失败，草稿已保留');
          } finally {
            guard.current = false;
            lock(false);
          }
        }}
      />
      <span role="status">{note}</span>
    </div>
  );
}

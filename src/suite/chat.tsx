'use client';
import { memo, useEffect, useRef, useState, type ReactNode } from 'react';
import { Button } from '../button.js';
import { Collapsible } from '../collapsible.js';
import { AudioPreview } from './audio-preview.js';
import { Input } from '../input.js';
import { Checkbox } from '../selection.js';
import { Textarea } from '../textarea.js';
import { ThemedSelect } from '../themed-select.js';
import { Progress } from '../progress.js';
import { StreamingMarkdown } from '../streaming-markdown.js';
import { estimateTokens, type AIChatMessage } from '../ai-chat.js';
import { useLocale } from '../locale.js';
import { DiffView } from '../diff-view.js';

export interface ThreadHeader {
  id: string;
  name: string;
  group: string;
  pinned?: boolean;
}
/** Search grouped conversations, pin and rename with host-owned storage. */
export function ConversationSidebar({
  items,
  current,
  select,
  onChange,
  placeholder,
}: {
  items: ThreadHeader[];
  current: string;
  placeholder?: string;
  select: (id: string) => void;
  onChange: (items: ThreadHeader[]) => void;
}) {
  const en = useLocale() === 'en-US';
  const [q, find] = useState(''),
    [editing, open] = useState('');
  const visible = items.filter(x =>
    (x.name + ' ' + x.group).toLowerCase().includes(q.toLowerCase()),
  );
  const groups = [...new Set(visible.filter(x => !x.pinned).map(x => x.group))];
  function update(item: ThreadHeader, next: Partial<ThreadHeader>) {
    onChange(items.map(x => (x.id === item.id ? { ...x, ...next } : x)));
  }
  return (
    <nav className="rw-pro-stack" aria-label={en ? 'Conversations' : '会话'}>
      <Input
        aria-label={en ? 'Find a chat' : '搜索会话'}
        type="search"
        placeholder={placeholder}
        value={q}
        onChange={e => find(e.target.value)}
      />
      {[null, ...groups].map(group => {
        const list = visible.filter(x =>
          group === null ? x.pinned : !x.pinned && x.group === group,
        );
        if (!list.length) return null;
        return (
          <section key={group === null ? 'p' : 'g' + group}>
            <strong>{group ?? (en ? 'Pinned' : '已置顶')}</strong>
            {list.map(x => (
              <div key={x.id} className="rw-pro-row rw-chat-compact-actions">
                {editing === x.id ? (
                  <Input
                    aria-label={en ? 'Chat name' : '会话名称'}
                    autoFocus
                    defaultValue={x.name}
                    onKeyDown={e => {
                      if (e.nativeEvent.isComposing) return;
                      if (e.key === 'Escape') open('');
                      if (e.key === 'Enter') e.currentTarget.blur();
                    }}
                    onBlur={e => {
                      if (e.target.value.trim()) update(x, { name: e.target.value.trim() });
                      open('');
                    }}
                  />
                ) : (
                  <Button
                    variant="quiet"
                    size="sm"
                    aria-pressed={current === x.id}
                    onClick={() => select(x.id)}
                  >
                    {x.name}
                  </Button>
                )}
                <Button
                  size="sm"
                  variant="quiet"
                  aria-pressed={!!x.pinned}
                  onClick={() => update(x, { pinned: !x.pinned })}
                >
                  {en ? 'Pin' : '置顶'}
                </Button>
                <Button size="sm" variant="quiet" onClick={() => open(x.id)}>
                  {en ? 'Rename' : '改名'}
                </Button>
              </div>
            ))}
          </section>
        );
      })}
      {!visible.length && <span role="status">{en ? 'No conversations' : '未找到会话'}</span>}
    </nav>
  );
}
/** Edit a previous prompt. Confirmation creates another branch in ChatWorkspace. */
export function MessageEditor({
  value,
  onSave,
  onCancel,
}: {
  value: string;
  onSave: (v: string) => void;
  onCancel: () => void;
}) {
  const en = useLocale() === 'en-US',
    [text, edit] = useState(value);
  return (
    <div className="rw-pro-stack">
      <Textarea
        autoSize
        aria-label={en ? 'Edit message' : '编辑消息'}
        value={text}
        onChange={e => edit(e.target.value)}
        onKeyDown={e => {
          if (e.key === 'Escape') onCancel();
        }}
      />
      <div className="rw-pro-row">
        <Button disabled={!text.trim()} onClick={() => onSave(text)}>
          {en ? 'Fork and generate' : '分支生成'}
        </Button>
        <Button variant="outline" onClick={onCancel}>
          {en ? 'Cancel' : '取消'}
        </Button>
      </div>
    </div>
  );
}
/** Render local image, audio, PDF or text attachments. Object URLs are revoked on change. */
export function AttachmentPreview({ file }: { file: File }) {
  const en = useLocale() === 'en-US';
  const [preview, set] = useState<{ file: File; value: string }>();
  const text =
    /^text\//.test(file.type) || /\.(md|json|tsx?|jsx?|py|css|log|txt)$/i.test(file.name);
  useEffect(() => {
    let mounted = true,
      url = '';
    if (text)
      file
        .slice(0, 131072)
        .text()
        .then(value => {
          if (mounted) set({ file, value });
        })
        .catch(() => {
          if (mounted) set(undefined);
        });
    else {
      url = URL.createObjectURL(file);
      set({ file, value: url });
    }
    return () => {
      mounted = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [file, text]);
  const url = preview?.file === file ? preview.value : '';
  return (
    <figure className="rw-preview-local">
      <figcaption>
        {file.name} · {file.size} B
      </figcaption>
      {url &&
        (text ? (
          <pre>
            {url}
            {file.size > 131072 ? '…' : ''}
          </pre>
        ) : file.type.startsWith('image/') ? (
          <img src={url} alt={file.name} />
        ) : file.type.startsWith('audio/') ? (
          <AudioPreview key={url} src={url} filename={file.name} />
        ) : file.type === 'application/pdf' ? (
          <div className="rw-pro-row">
            <span>PDF</span>
            <Button asChild variant="secondary">
              <a href={url} target="_blank" rel="noopener noreferrer">
                {en ? 'Open PDF in a new tab' : '在新标签页打开 PDF'}
              </a>
            </Button>
            <Button asChild variant="quiet">
              <a href={url} download={file.name}>
                {en ? 'Download original' : '下载原件'}
              </a>
            </Button>
          </div>
        ) : (
          <span>{en ? 'Preview unavailable' : '无预览'}</span>
        ))}
    </figure>
  );
}
/** Local audio capture with peak history. Only the explicit transcribe action calls the adapter. */
export function VoiceComposer({
  transcribe,
  onText,
}: {
  transcribe: (audio: Blob, signal: AbortSignal) => Promise<string>;
  onText: (value: string) => void;
}) {
  const en = useLocale() === 'en-US';
  const [state, set] = useState<'idle' | 'permission' | 'recording' | 'ready' | 'busy' | 'error'>(
    'idle',
  );
  const [bars, draw] = useState<number[]>([]);
  const recording = useRef<MediaRecorder | null>(null),
    clip = useRef<Blob | null>(null),
    controller = useRef<AbortController | null>(null);
  const release = useRef(() => {});
  useEffect(
    () => () => {
      controller.current?.abort();
      release.current();
    },
    [],
  );
  async function record() {
    controller.current?.abort();
    release.current();
    const c = new AbortController();
    controller.current = c;
    set('permission');
    clip.current = null;
    draw([]);
    let stream: MediaStream | undefined;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (c.signal.aborted) {
        stream.getTracks().forEach(t => t.stop());
        return;
      }
      const recorder = new MediaRecorder(stream),
        chunks: Blob[] = [];
      const context = new AudioContext(),
        analyser = context.createAnalyser();
      const values = new Uint8Array(256);
      analyser.fftSize = 256;
      context.createMediaStreamSource(stream).connect(analyser);
      const sample = setInterval(() => {
        analyser.getByteTimeDomainData(values);
        draw(old => [...old.slice(-39), Math.max(...values) - Math.min(...values)]);
      }, 90);
      const limit = setTimeout(() => {
        if (recorder.state === 'recording') recorder.stop();
      }, 60000);
      release.current = () => {
        clearInterval(sample);
        clearTimeout(limit);
        stream?.getTracks().forEach(t => t.stop());
        void context.close().catch(() => {});
      };
      recorder.ondataavailable = e => chunks.push(e.data);
      recorder.onstop = () => {
        if (c.signal.aborted) return;
        release.current();
        clip.current = new Blob(chunks, { type: recorder.mimeType });
        set('ready');
      };
      recorder.onerror = () => {
        c.abort();
        release.current();
        set('error');
      };
      recording.current = recorder;
      recorder.start();
      set('recording');
    } catch {
      stream?.getTracks().forEach(t => t.stop());
      release.current();
      if (!c.signal.aborted) set('error');
    }
  }
  return (
    <div className="rw-pro-row">
      {state === 'recording' ? (
        <Button onClick={() => recording.current?.stop()}>
          {en ? 'Stop recording' : '停止录音'}
        </Button>
      ) : (
        <Button
          variant="outline"
          disabled={state === 'permission' || state === 'busy'}
          onClick={() => void record()}
        >
          {en ? 'Record' : '录音'}
        </Button>
      )}
      {!!bars.length && (
        <svg
          viewBox="0 0 160 44"
          width="160"
          height="44"
          role="img"
          aria-label={en ? 'Waveform' : '录音波形'}
        >
          {bars.map((v, i) => (
            <path
              key={i}
              stroke="currentColor"
              strokeWidth="2"
              d={'M' + (i * 4 + 1) + ' ' + (21 - v / 13) + 'v' + (2 + v / 6.5)}
            />
          ))}
        </svg>
      )}
      {clip.current && (
        <Button
          loading={state === 'busy'}
          onClick={async () => {
            const signal = controller.current!.signal;
            set('busy');
            try {
              const value = await transcribe(clip.current!, signal);
              if (!signal.aborted) {
                onText(value);
                set('ready');
              }
            } catch {
              if (!signal.aborted) set('error');
            }
          }}
        >
          {en ? 'Transcribe' : '转写'}
        </Button>
      )}
      <span role="status">
        {state === 'error'
          ? en
            ? 'Audio unavailable'
            : '录音或转写失败'
          : state === 'busy'
            ? en
              ? 'Transcribing'
              : '转写中'
            : state === 'permission'
              ? en
                ? 'Waiting for microphone'
                : '等待麦克风授权'
              : ''}
      </span>
    </div>
  );
}
/** Budgeted history selector. Never shortens the current message. */
export function ContextWindow({
  used,
  capacity,
  policy,
  onChange,
}: {
  used: number;
  capacity: number;
  policy: 'recent' | 'full' | 'none';
  onChange: (mode: 'recent' | 'full' | 'none') => void;
}) {
  const en = useLocale() === 'en-US';
  return (
    <div className="rw-pro-row">
      <Progress
        label={'Tokens · ' + used + ' / ' + capacity}
        value={Math.min(100, (100 * used) / Math.max(1, capacity))}
      />
      <ThemedSelect
        label={en ? 'History' : '上下文策略'}
        value={policy}
        options={[
          { value: 'recent', label: en ? 'Fit recent' : '保留最近对话' },
          { value: 'full', label: en ? 'Full' : '完整历史' },
          { value: 'none', label: en ? 'Current only' : '仅当前消息' },
        ]}
        onValueChange={mode => {
          if (mode === 'recent' || mode === 'full' || mode === 'none') onChange(mode);
        }}
      />
    </div>
  );
}
/** Show first token latency, elapsed time, token count and optional host-reported cost. */
export function UsagePanel({
  tokens,
  firstMs,
  elapsedMs,
  cost,
}: {
  tokens: number;
  firstMs?: number;
  elapsedMs: number;
  cost?: string;
}) {
  const en = useLocale() === 'en-US';
  return (
    <small>
      ≈ {tokens} tokens · {en ? 'First token' : '首字'} {firstMs ?? '—'} ms · {elapsedMs} ms
      {cost ? ' · ' + cost : ''}
    </small>
  );
}

export type ChatEntry = {
  starred?: boolean;
  comments?: string[];
  id: string;
  parent?: string;
  question: string;
  reply: string;
  status: 'running' | 'done' | 'stopped' | 'failed';
  elapsed: number;
  first?: number;
};
export type ChatRecord = ThreadHeader & { entries: ChatEntry[]; head?: string };
export interface ChatStorage {
  read: () => Promise<ChatRecord[]>;
  write: (items: ChatRecord[], force?: boolean) => Promise<void>;
  subscribe?: (notify: () => void) => () => void;
}
/** Render a navigable ancestry tree without discarding sibling responses. */
export function BranchNavigator({
  entries,
  current,
  onSelect,
}: {
  entries: ChatEntry[];
  current?: string;
  onSelect: (id: string) => void;
}) {
  const en = useLocale() === 'en-US';
  const [q, filter] = useState('');
  const nodes = new Map(entries.map((e, i) => [e.id, { ...e, n: i + 1 }]));
  const filtered = entries.filter(e => e.question.toLowerCase().includes(q.toLowerCase()));
  return (
    <details className="rw-disclosure-stack">
      <summary className="rw-disclosure">
        {en ? 'Branches' : '版本树'} · {entries.length}
      </summary>
      <div className="rw-disclosure-body">
        <Input
          type="search"
          aria-label={en ? 'Search versions' : '搜索版本'}
          value={q}
          onChange={e => filter(e.target.value)}
        />
        {!!filtered.length && (
          <div className="rw-pro-row">
            {filtered.slice(-80).map(e => (
              <Button
                size="sm"
                key={e.id}
                variant="outline"
                aria-pressed={current === e.id}
                onClick={() => onSelect(e.id)}
              >
                {e.parent ? nodes.get(e.parent)?.n + ' → ' : ''}
                {nodes.get(e.id)?.n} · {e.question.slice(0, 16)}
              </Button>
            ))}
          </div>
        )}
      </div>
    </details>
  );
}
export function historyFor(entries: ChatEntry[], head?: string) {
  const map = new Map(entries.map(e => [e.id, e])),
    path: ChatEntry[] = [],
    seen = new Set<string>();
  let node = head ? map.get(head) : undefined;
  while (node && !seen.has(node.id)) {
    seen.add(node.id);
    path.push(node);
    node = node.parent ? map.get(node.parent) : undefined;
  }
  return path.reverse();
}
export function messagesFor(
  path: ChatEntry[],
  question: string,
  budget: number,
  policy: 'recent' | 'full' | 'none',
) {
  const items: AIChatMessage[] = [{ role: 'user', content: question }];
  let used = estimateTokens(question);
  if (policy !== 'none')
    for (let i = path.length - 1; i >= 0; i--) {
      const e = path[i],
        extra = estimateTokens(e.question) + estimateTokens(e.reply);
      if (policy === 'recent' && used + extra > budget) break;
      used += extra;
      items.unshift({ role: 'user', content: e.question }, { role: 'assistant', content: e.reply });
    }
  return { items, used };
}
const Reply = memo(function Reply({ entry }: { entry: ChatEntry }) {
  return <StreamingMarkdown markdown={entry.reply} streaming={entry.status === 'running'} />;
});
function ScrollHistory({
  path,
  edit,
  busy,
  cost,
}: {
  path: ChatEntry[];
  edit: (e: ChatEntry) => void;
  busy: boolean;
  cost?: (e: ChatEntry) => string;
}) {
  const en = useLocale() === 'en-US';
  const frame = useRef<HTMLDivElement>(null),
    follow = useRef(true);
  const [end, show] = useState<number>(),
    [tail, set] = useState(true);
  const limit = end ?? path.length,
    first = Math.max(0, limit - 20);
  const last = path[path.length - 1];
  useEffect(() => {
    if (follow.current && frame.current) frame.current.scrollTop = frame.current.scrollHeight;
  }, [last, limit]);
  function recent() {
    follow.current = true;
    show(undefined);
    set(true);
    if (frame.current) frame.current.scrollTop = frame.current.scrollHeight;
  }
  return (
    <>
      <div
        className="rw-thread"
        tabIndex={0}
        role="region"
        aria-label={en ? 'Messages' : '消息记录'}
        ref={frame}
        onScroll={e => {
          const el = e.currentTarget;
          follow.current = !end && el.scrollHeight - el.clientHeight - el.scrollTop < 48;
          set(follow.current);
        }}
      >
        {!!first && (
          <Button
            variant="outline"
            onClick={() => {
              follow.current = false;
              show(first);
              set(false);
              if (frame.current) frame.current.scrollTop = 0;
            }}
          >
            {en ? 'Earlier' : '更早消息'}
          </Button>
        )}
        {path.slice(first, limit).map(e => (
          <article key={e.id}>
            <strong>{e.question}</strong>
            <Reply entry={e} />
            <UsagePanel
              tokens={estimateTokens(e.reply)}
              firstMs={e.first}
              elapsedMs={e.elapsed}
              cost={cost?.(e)}
            />
            <Button size="sm" variant="quiet" disabled={busy} onClick={() => edit(e)}>
              {en ? 'Edit' : '编辑'}
            </Button>
          </article>
        ))}
        {end && (
          <Button
            variant="outline"
            onClick={() => (end + 20 >= path.length ? recent() : show(end + 20))}
          >
            {en ? 'Later' : '较新消息'}
          </Button>
        )}
      </div>
      {!tail && (
        <Button variant="outline" onClick={recent}>
          {en ? 'Jump to latest' : '回到最新'}
        </Button>
      )}
    </>
  );
}
import {
  ChatSearch,
  ChatExport,
  BranchTree,
  MessageActions,
  MessageThread,
} from '../workspace/conversation.js';
import { RichMarkdown } from '../workspace/format.js';
import { VirtualThread } from '../workspace/windows.js';
export type WorkspaceStream = (args: {
  thread: string;
  messages: AIChatMessage[];
  signal: AbortSignal;
  prefix: string;
}) => AsyncIterable<string>;
/** Concurrent text sessions with branch editing, optional incremental resume and ordered storage writes. */
export function ChatWorkspace({
  initial,
  storage,
  stream,
  resume,
  capacity = 4096,
  cost,
  tools,
  enhanced = false,
  onShare,
}: {
  enhanced?: boolean;
  onShare?: (text: string) => void;
  initial: ChatRecord[];
  storage?: ChatStorage;
  stream: WorkspaceStream;
  resume?: WorkspaceStream;
  capacity?: number;
  cost?: (e: ChatEntry) => string;
  tools?: (insert: (text: string) => void) => ReactNode;
}) {
  const en = useLocale() === 'en-US';
  const [conflict, warn] = useState(false),
    [revision, refresh] = useState(0);
  const [batch, check] = useState<string[]>([]),
    [confirm, ask] = useState(false);
  const clean = useRef(initial);
  const [records, set] = useState(initial),
    [active, select] = useState(initial[0]?.id);
  const [drafts, write] = useState<Record<string, string>>({}),
    [editing, edit] = useState<ChatEntry>();
  const [policy, choose] = useState<'recent' | 'full' | 'none'>('recent');
  const [note, say] = useState(''),
    [ready, enable] = useState(!storage);
  const runs = useRef(new Map<string, AbortController>()),
    queue = useRef(Promise.resolve());
  const current = records.find(r => r.id === active) ?? records[0];
  const draft = current && Object.hasOwn(drafts, current.id) ? drafts[current.id] : '';
  const path = current ? historyFor(current.entries, current.head) : [],
    latest = path[path.length - 1];
  const busy = current && runs.current.has(current.id);
  const used = messagesFor(path, draft, capacity, policy).used;
  useEffect(() => {
    let alive = true;
    const unsubscribe = storage?.subscribe?.(() => {
      if (alive) warn(true);
    });
    if (storage) {
      warn(false);
      enable(false);
      storage
        .read()
        .then(data => {
          if (!alive) return;
          const fresh = data.length
            ? data.map(d => ({
                ...d,
                entries: d.entries.map(e =>
                  e.status === 'running' ? { ...e, status: 'stopped' as const } : e,
                ),
              }))
            : initial;
          clean.current = fresh;
          set(fresh);
          select(fresh[0]?.id);
          edit(undefined);
          check([]);
          enable(true);
        })
        .catch(() => {
          if (alive) say(en ? 'Storage unavailable' : '存储读取失败');
        });
    } else enable(true);
    return () => {
      alive = false;
      unsubscribe?.();
      runs.current.forEach(c => c.abort());
      runs.current.clear();
    };
  }, [storage, revision]);
  useEffect(() => {
    if (!storage || !ready || conflict || records === clean.current) return;
    const id = setTimeout(() => {
      queue.current = queue.current
        .then(() => storage.write(records))
        .catch(() => {
          warn(true);
          say(en ? 'Storage write failed' : '保存失败');
        });
    }, 300);
    return () => clearTimeout(id);
  }, [records, storage, ready, conflict]);
  function insert(text: string) {
    write(old => ({ ...old, [current.id]: text }));
  }
  async function send(question: string, parent?: string, previous?: ChatEntry) {
    if (!current || !question.trim() || busy || !ready) return;
    const history = messagesFor(historyFor(current.entries, parent), question, capacity, policy);
    if (history.used > capacity) {
      say(en ? 'Context too long' : '超出上下文');
      return;
    }
    const thread = current.id,
      ctrl = new AbortController(),
      start = performance.now(),
      id = previous?.id ?? crypto.randomUUID();
    const prefix = previous?.reply ?? '';
    let entry: ChatEntry = {
      id,
      parent,
      question,
      reply: prefix,
      status: 'running',
      elapsed: previous?.elapsed ?? 0,
      first: previous?.first,
    };
    runs.current.set(thread, ctrl);
    say('');
    edit(undefined);
    if (!editing && !previous) insert('');
    function patch() {
      const snapshot = entry;
      set(list =>
        list.map(r =>
          r.id === thread
            ? {
                ...r,
                head: id,
                entries: r.entries.some(x => x.id === id)
                  ? r.entries.map(x => (x.id === id ? snapshot : x))
                  : [...r.entries, snapshot],
              }
            : r,
        ),
      );
    }
    patch();
    let timer: ReturnType<typeof setTimeout> | undefined;
    const elapsed = () => Math.round(performance.now() - start) + (previous?.elapsed ?? 0);
    try {
      const adapter = previous && resume ? resume : stream;
      for await (const text of adapter({
        thread,
        messages: history.items,
        signal: ctrl.signal,
        prefix,
      })) {
        if (ctrl.signal.aborted || runs.current.get(thread) !== ctrl) break;
        entry = {
          ...entry,
          reply: entry.reply + text,
          first: entry.first ?? elapsed(),
          elapsed: elapsed(),
        };
        if (!timer)
          timer = setTimeout(() => {
            timer = undefined;
            if (runs.current.get(thread) === ctrl) patch();
          }, 40);
      }
      entry = { ...entry, status: 'done' };
    } catch {
      entry = { ...entry, status: 'failed' };
    } finally {
      clearTimeout(timer);
      if (runs.current.get(thread) === ctrl) {
        runs.current.delete(thread);
        entry = {
          ...entry,
          elapsed: elapsed(),
          status: ctrl.signal.aborted ? 'stopped' : entry.status,
        };
        patch();
      }
    }
  }
  function stop() {
    const c = runs.current.get(current.id);
    if (!c) return;
    c.abort();
    runs.current.delete(current.id);
    set(all =>
      all.map(r =>
        r.id !== current.id
          ? r
          : {
              ...r,
              entries: r.entries.map(e =>
                e.status === 'running' ? { ...e, status: 'stopped' } : e,
              ),
            },
      ),
    );
  }
  function jump(thread: string, id: string) {
    if (runs.current.has(thread)) return;
    edit(undefined);
    select(thread);
    set(old => old.map(r => (r.id === thread ? { ...r, head: id } : r)));
  }
  function updateEntry(id: string, change: Partial<ChatEntry>) {
    set(old =>
      old.map(r =>
        r.id === current?.id
          ? { ...r, entries: r.entries.map(e => (e.id === id ? { ...e, ...change } : e)) }
          : r,
      ),
    );
  }
  return (
    <div className="rw-chat-desk">
      <div className="rw-pro-stack">
        <Button
          disabled={!ready}
          onClick={() => {
            const id = crypto.randomUUID();
            set(old => [
              ...old,
              { id, name: 'Chat ' + (old.length + 1), group: en ? 'Local' : '本机', entries: [] },
            ]);
            select(id);
            edit(undefined);
          }}
        >
          {en ? 'New chat' : '新会话'}
        </Button>
        {storage && (!ready || conflict) && (
          <div className="rw-pro-stack">
            {conflict && (
              <span role="alert">
                {en ? 'Storage changed. Review before replacing.' : '存储发生变化，覆盖前请核对。'}
              </span>
            )}
            <Button disabled={!!runs.current.size} onClick={() => refresh(revision + 1)}>
              {en ? 'Reload saved' : '重新读取'}
            </Button>
            {conflict && (
              <Button
                variant="outline"
                disabled={!!runs.current.size}
                onClick={async () => {
                  try {
                    await queue.current;
                    await storage.write(records, true);
                    clean.current = records;
                    warn(false);
                    say('');
                  } catch {
                    say(en ? 'Write failed' : '保存失败');
                  }
                }}
              >
                {en ? 'Replace saved with local' : '用本地版本覆盖'}
              </Button>
            )}
          </div>
        )}
        {enhanced && (
          <>
            <ChatSearch records={records} onSelect={jump} />
            <Collapsible.Root>
              <Collapsible.Trigger>{en ? 'Manage archive' : '管理会话'}</Collapsible.Trigger>
              <Collapsible.Panel keepMounted>
                <div className="rw-pro-stack">
                  {records.map(r => (
                    <Checkbox
                      key={r.id}
                      label={r.name}
                      checked={batch.includes(r.id)}
                      onChange={e => {
                        ask(false);
                        check(e.target.checked ? [...batch, r.id] : batch.filter(k => k !== r.id));
                      }}
                    />
                  ))}
                  <div className="rw-pro-row rw-chat-archive-actions">
                    <ChatExport
                      records={batch.length ? records.filter(r => batch.includes(r.id)) : records}
                      onImport={items => {
                        const imported = items.map(x => ({ ...x, id: crypto.randomUUID() }));
                        set(old => [...old, ...imported]);
                        if (imported[0]) select(imported[0].id);
                      }}
                    />
                    <Button
                      variant="quiet"
                      size="sm"
                      disabled={!batch.length || !!runs.current.size}
                      onClick={() => {
                        if (!confirm) {
                          ask(true);
                          return;
                        }
                        const next = records.filter(r => !batch.includes(r.id));
                        set(next);
                        select(next[0]?.id);
                        edit(undefined);
                        check([]);
                        ask(false);
                      }}
                    >
                      {confirm
                        ? en
                          ? 'Confirm delete'
                          : '确认删除'
                        : en
                          ? 'Delete selected'
                          : '删除所选'}
                    </Button>
                  </div>
                </div>
              </Collapsible.Panel>
            </Collapsible.Root>
          </>
        )}
        <ConversationSidebar
          placeholder={enhanced ? (en ? 'Filter by title' : '按会话名称筛选') : undefined}
          items={records}
          current={current?.id ?? ''}
          select={id => {
            select(id);
            edit(undefined);
          }}
          onChange={list =>
            set(old => old.map((r, i) => ({ ...r, pinned: list[i].pinned, name: list[i].name })))
          }
        />
      </div>
      {current && (
        <div className="rw-pro-stack" key={current.id}>
          {enhanced ? (
            <>
              <Collapsible.Root>
                <Collapsible.Trigger>
                  {en ? 'All branches' : '所有分支'} · {current.entries.length}
                </Collapsible.Trigger>
                <Collapsible.Panel keepMounted>
                  <BranchTree
                    entries={current.entries}
                    current={current.head}
                    onSelect={id => jump(current.id, id)}
                  />
                </Collapsible.Panel>
              </Collapsible.Root>
              <VirtualThread
                messages={path}
                label={en ? 'Messages' : '消息记录'}
                height={480}
                render={e => (
                  <>
                    <strong>{e.question}</strong>
                    <RichMarkdown source={e.reply} streaming={e.status === 'running'} />
                    <UsagePanel
                      tokens={estimateTokens(e.reply)}
                      firstMs={e.first}
                      elapsedMs={e.elapsed}
                      cost={cost?.(e)}
                    />
                    {e.status !== 'running' && (
                      <>
                        <MessageActions
                          text={e.reply}
                          onShare={onShare}
                          starred={!!e.starred}
                          onEdit={busy ? undefined : () => edit(e)}
                          onStar={starred => updateEntry(e.id, { starred })}
                          onQuote={insert}
                        />
                        <MessageThread
                          items={e.comments ?? []}
                          onReply={text =>
                            updateEntry(e.id, { comments: [...(e.comments ?? []), text] })
                          }
                        />
                      </>
                    )}
                  </>
                )}
              />
            </>
          ) : (
            <>
              <BranchNavigator
                entries={current.entries}
                current={current.head}
                onSelect={id => {
                  if (!busy) {
                    edit(undefined);
                    set(records.map(r => (r === current ? { ...r, head: id } : r)));
                  }
                }}
              />
              <ScrollHistory key={current.head} path={path} edit={edit} busy={busy} cost={cost} />
            </>
          )}
          {editing ? (
            <MessageEditor
              key={editing.id}
              value={editing.question}
              onCancel={() => edit(undefined)}
              onSave={q => void send(q, editing.parent)}
            />
          ) : (
            <>
              <ContextWindow used={used} capacity={capacity} policy={policy} onChange={choose} />
              {tools?.(insert)}
              <Textarea
                autoSize
                maxRows={7}
                placeholder={enhanced ? (en ? 'Message the model…' : '输入消息…') : undefined}
                aria-label={en ? 'Chat draft' : '会话草稿'}
                value={draft}
                onChange={e => insert(e.target.value)}
              />
              <div className="rw-pro-row">
                {busy ? (
                  <Button onClick={stop}>{en ? 'Stop' : '停止'}</Button>
                ) : (
                  <Button
                    disabled={!ready || !draft.trim() || used > capacity}
                    onClick={() => void send(draft, current.head)}
                  >
                    {en ? 'Send' : '发送'}
                  </Button>
                )}
                {!busy && latest && latest.status !== 'done' && (
                  <>
                    {resume && latest.reply && (
                      <Button onClick={() => void send(latest.question, latest.parent, latest)}>
                        {en ? 'Resume' : '续传'}
                      </Button>
                    )}
                    <Button
                      variant="outline"
                      onClick={() => void send(latest.question, latest.parent)}
                    >
                      {en ? 'Retry' : '重试'}
                    </Button>
                  </>
                )}
              </div>
            </>
          )}
        </div>
      )}
      <span role="status">{note}</span>
    </div>
  );
}

/** Parallel result reader with normalized scroll position and a two-document diff. */
export function ComparisonReader({ results }: { results: { model: string; text: string }[] }) {
  const en = useLocale() === 'en-US';
  const ref = useRef<HTMLDivElement>(null);
  const [sync, toggle] = useState(true),
    [diff, view] = useState(false);
  return (
    <div className="rw-pro-stack">
      <div className="rw-pro-row">
        <Button variant="outline" aria-pressed={sync} onClick={() => toggle(!sync)}>
          {en ? 'Link scrolling' : '同步滚动'}
        </Button>
        <Button
          variant="outline"
          aria-pressed={diff}
          disabled={results.length < 2}
          onClick={() => view(!diff)}
        >
          {en ? 'Compare' : '差异高亮'}
        </Button>
      </div>
      {diff && results.length >= 2 ? (
        <DiffView kind="text" before={results[0].text} after={results[1].text} />
      ) : (
        <div ref={ref} className="rw-pro-pair">
          {results.map(r => (
            <section
              tabIndex={0}
              aria-label={r.model}
              className="rw-thread"
              key={r.model}
              onScroll={e => {
                const node = e.currentTarget;
                if (!sync || !ref.current || node.scrollHeight === node.clientHeight) return;
                const ratio = node.scrollTop / (node.scrollHeight - node.clientHeight);
                for (const el of Array.from(ref.current.children))
                  if (
                    el !== node &&
                    Math.abs(el.scrollTop - ratio * (el.scrollHeight - el.clientHeight)) > 1
                  )
                    el.scrollTop = ratio * (el.scrollHeight - el.clientHeight);
              }}
            >
              <strong>{r.model}</strong>
              <StreamingMarkdown markdown={r.text} />
            </section>
          ))}
        </div>
      )}
    </div>
  );
}

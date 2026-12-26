'use client';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Button } from '../button.js';
import { Input } from '../input.js';
import { Textarea } from '../textarea.js';
import { StreamingMarkdown } from '../streaming-markdown.js';
import { useLocale } from '../locale.js';
import { CodeBlock } from '../code-block.js';
import { DiffView } from '../diff-view.js';

type Position = { x: number; y: number; w: number; h: number; floating?: boolean };
export type DockItem = { id: string; title: string; content: ReactNode; position: Position };
export function snap(position: Position): Position {
  const integer = (x: number, low: number, high: number) =>
    Number.isFinite(x) ? Math.max(low, Math.min(high, Math.round(x))) : low;
  const w = integer(position.w, 3, 12);
  return {
    w,
    h: integer(position.h, 3, 16),
    x: integer(position.x, 0, 12 - w),
    y: integer(position.y, 0, 48),
    floating: !!position.floating,
  };
}
/** Twelve-column snapping workspace. Narrow containers switch to a single reading order. */
export function DockLayout({
  items,
  storageKey,
  onChange,
}: {
  items: DockItem[];
  storageKey?: string;
  onChange?: (map: Record<string, Position>) => void;
}) {
  const en = useLocale() === 'en-US',
    [arrange, toggle] = useState(false),
    [note, say] = useState('');
  const [positions, set] = useState<Record<string, Position>>({}),
    [saved, remember] = useState<Record<string, Position>>({});
  const board = useRef<HTMLDivElement>(null);
  const drag = useRef<
    { origin: Position; id: string; start: number[]; resize: boolean } | undefined
  >(undefined);
  useEffect(() => {
    let value = {};
    if (storageKey)
      try {
        const data = JSON.parse(localStorage.getItem(storageKey) ?? '{}');
        value = Object.fromEntries(
          items.filter(i => data?.[i.id]).map(i => [i.id, snap(data[i.id])]),
        );
      } catch {
        say(en ? 'Layout unavailable' : '布局读取失败');
      }
    set(value);
    remember(value);
    toggle(false);
  }, [storageKey]);
  function resolve(item: DockItem) {
    return snap(Object.hasOwn(positions, item.id) ? positions[item.id] : item.position);
  }
  function patch(id: string, p: Position) {
    set(old => ({ ...old, [id]: snap(p) }));
  }
  function save() {
    const map = Object.fromEntries(items.map(i => [i.id, resolve(i)]));
    if (storageKey)
      try {
        localStorage.setItem(storageKey, JSON.stringify(map));
      } catch {
        say(en ? 'Save failed' : '保存失败');
        return;
      }
    remember(map);
    toggle(false);
    say('');
    onChange?.(map);
  }
  function handle(item: DockItem, p: Position, resize: boolean) {
    return (
      <Button
        variant="outline"
        size="sm"
        aria-label={(resize ? (en ? 'Resize ' : '调整大小') : en ? 'Move ' : '移动') + item.title}
        style={{ touchAction: 'none', cursor: resize ? 'nwse-resize' : 'grab' }}
        onPointerDown={e => {
          e.currentTarget.setPointerCapture(e.pointerId);
          drag.current = { id: item.id, origin: p, start: [e.clientX, e.clientY], resize };
        }}
        onPointerMove={e => {
          const d = drag.current;
          if (!d || !board.current || d.id !== item.id) return;
          const dx = ((e.clientX - d.start[0]) * 12) / board.current.clientWidth,
            dy = (e.clientY - d.start[1]) / 56;
          patch(d.id, {
            ...d.origin,
            ...(d.resize
              ? { w: d.origin.w + dx, h: d.origin.h + dy }
              : { x: d.origin.x + dx, y: d.origin.y + dy }),
          });
        }}
        onLostPointerCapture={() => (drag.current = undefined)}
        onKeyDown={e => {
          if (!e.key.startsWith('Arrow')) return;
          e.preventDefault();
          const dx = Number(e.key === 'ArrowRight') - Number(e.key === 'ArrowLeft'),
            dy = Number(e.key === 'ArrowDown') - Number(e.key === 'ArrowUp');
          patch(item.id, {
            ...p,
            ...(resize ? { w: p.w + dx, h: p.h + dy } : { x: p.x + dx, y: p.y + dy }),
          });
        }}
      >
        {resize ? '↘' : '⠿'}
      </Button>
    );
  }
  const placed: Position[] = [];
  return (
    <div className="rw-dock-shell rw-pro-stack">
      <div className="rw-pro-row">
        <Button onClick={() => (arrange ? save() : toggle(true))}>
          {arrange ? (en ? 'Save' : '保存布局') : en ? 'Arrange' : '调整布局'}
        </Button>
        {arrange && (
          <>
            <Button
              variant="outline"
              onClick={() => {
                set(saved);
                toggle(false);
              }}
            >
              {en ? 'Cancel' : '放弃调整'}
            </Button>
            <Button variant="quiet" onClick={() => set({})}>
              {en ? 'Reset' : '恢复预设'}
            </Button>
          </>
        )}
        <span role="status">{note}</span>
      </div>
      <div className="rw-dock" ref={board} data-arrange={arrange}>
        {items.map(i => {
          const p = resolve(i),
            visual = { ...p };
          if (!p.floating) {
            for (const prev of placed.sort((a, b) => a.y - b.y)) {
              if (
                visual.y < prev.y + prev.h &&
                visual.y + visual.h > prev.y &&
                visual.x < prev.x + prev.w &&
                visual.x + visual.w > prev.x
              )
                visual.y = prev.y + prev.h;
            }
            placed.push(visual);
          }
          return (
            <section
              tabIndex={0}
              aria-label={i.title}
              key={i.id}
              data-floating={!!p.floating}
              className="rw-suite-panel"
              style={{
                gridColumn: p.x + 1 + ' / span ' + p.w,
                gridRow: visual.y + 1 + ' / span ' + p.h,
              }}
            >
              <div className="rw-pro-row">
                <strong>{i.title}</strong>
                {arrange && (
                  <>
                    {handle(i, p, false)}
                    {handle(i, p, true)}
                    <Button
                      variant="quiet"
                      size="sm"
                      aria-pressed={!!p.floating}
                      onClick={() => patch(i.id, { ...p, floating: !p.floating })}
                    >
                      {en ? 'Float' : '悬浮'}
                    </Button>
                  </>
                )}
              </div>
              {i.content}
            </section>
          );
        })}
      </div>
    </div>
  );
}

export type DeskPage = {
  id: string;
  label: string;
  group: string;
  content: ReactNode;
  shortcut?: string;
};
export function shortcutIssues(pages: DeskPage[]) {
  const keys = pages.flatMap(p => (p.shortcut ? [p.shortcut.toLowerCase()] : []));
  return [...new Set(keys.filter((key, i) => keys.indexOf(key) !== i || !/^[a-z0-9]$/.test(key)))];
}
/** Group navigation, searchable history, favorites and reorderable tabs. Ctrl+Alt+letter opens a page. */
export function WorkspaceNav({ pages, storageKey }: { pages: DeskPage[]; storageKey?: string }) {
  const en = useLocale() === 'en-US',
    [id, select] = useState(pages[0]?.id),
    [query, filter] = useState('');
  const [expanded, toggle] = useState(true),
    [menu, open] = useState('');
  const [tabs, set] = useState([pages[0]?.id]),
    [stars, star] = useState<string[]>([]),
    [recent, visit] = useState<string[]>([]);
  const [loaded, ready] = useState<string>();
  const drag = useRef('');
  const get = (k: string) => pages.find(x => x.id === k);
  const conflicts = shortcutIssues(pages);
  function choose(k: string) {
    select(k);
    set(old => (old.includes(k) ? old : [...old, k]));
    open('');
    visit(old => [k, ...old.filter(x => x !== k)].slice(0, 6));
  }
  useEffect(() => {
    if (!storageKey) return;
    try {
      const item = JSON.parse(localStorage.getItem(storageKey) ?? '{}');
      const valid = (v: unknown): string[] =>
        Array.isArray(v) ? [...new Set(v.filter(k => !!get(k)))] : [];
      const next = valid(item.tabs);
      star(valid(item.stars));
      visit(valid(item.recent));
      set(next.length ? next : [pages[0]?.id]);
      select(next.includes(item.id) ? item.id : (next[0] ?? pages[0]?.id));
    } catch {
      set([pages[0]?.id]);
      select(pages[0]?.id);
      star([]);
      visit([]);
    }
    ready(storageKey);
  }, [storageKey]);
  useEffect(() => {
    if (storageKey && loaded === storageKey)
      try {
        localStorage.setItem(storageKey, JSON.stringify({ id, tabs, stars, recent }));
      } catch {
        /* Session only. */
      }
  }, [loaded, storageKey, id, tabs, stars, recent]);
  useEffect(() => {
    function handle(e: KeyboardEvent) {
      if (
        !e.ctrlKey ||
        !e.altKey ||
        e.repeat ||
        e.isComposing ||
        e.defaultPrevented ||
        e.shiftKey ||
        e.getModifierState('AltGraph')
      )
        return;
      const key = e.key.toLowerCase(),
        match = pages.find(p => p.shortcut?.toLowerCase() === key);
      if (match && !conflicts.includes(key)) {
        e.preventDefault();
        choose(match.id);
      }
    }
    window.addEventListener('keydown', handle);
    return () => window.removeEventListener('keydown', handle);
  });
  function move(from: string, to: string) {
    if (!tabs.includes(from)) return;
    const next = tabs.filter(k => k !== from);
    next.splice(tabs.indexOf(to), 0, from);
    set(next);
  }
  const shown = pages.filter(p =>
    (p.group + ' ' + p.label).toLowerCase().includes(query.toLowerCase()),
  );
  return (
    <div className="rw-pro-stack rw-workspace-nav">
      <div className="rw-pro-row">
        <Button variant="outline" aria-expanded={expanded} onClick={() => toggle(!expanded)}>
          {en ? 'Browse' : '浏览页面'}
        </Button>
        <Input
          type="search"
          aria-label={en ? 'Global search' : '全局搜索'}
          value={query}
          onChange={e => filter(e.target.value)}
        />
        {!!conflicts.length && (
          <span role="alert">
            {en ? 'Shortcut conflict ' : '快捷键冲突 '}
            {conflicts.join(', ')}
          </span>
        )}
      </div>
      {(expanded || query) && (
        <div className="rw-pro-row">
          {[...new Set(shown.map(x => x.group))].map(group => (
            <details key={group} open>
              <summary className="rw-disclosure">{group}</summary>
              {shown
                .filter(x => x.group === group)
                .map(p => (
                  <div key={p.id} className="rw-pro-row">
                    <Button
                      size="sm"
                      variant="quiet"
                      aria-pressed={p.id === id}
                      onClick={() => choose(p.id)}
                    >
                      {p.label}
                      {p.shortcut ? ' · ' + p.shortcut.toUpperCase() : ''}
                    </Button>
                    <Button
                      size="sm"
                      variant="quiet"
                      aria-label={(en ? 'Favorite ' : '收藏') + p.label}
                      aria-pressed={stars.includes(p.id)}
                      onClick={() =>
                        star(
                          stars.includes(p.id) ? stars.filter(k => k !== p.id) : [...stars, p.id],
                        )
                      }
                    >
                      {stars.includes(p.id) ? '★' : '☆'}
                    </Button>
                  </div>
                ))}
            </details>
          ))}
          {[stars, recent].map(
            (list, i) =>
              !!list.length && (
                <details key={i}>
                  <summary className="rw-disclosure">
                    {i ? (en ? 'Recent' : '最近访问') : en ? 'Favorites' : '收藏夹'}
                  </summary>
                  {list.filter(get).map(k => (
                    <Button size="sm" variant="quiet" key={k} onClick={() => choose(k)}>
                      {get(k)?.label}
                    </Button>
                  ))}
                </details>
              ),
          )}
        </div>
      )}
      <div className="rw-pro-row">
        {tabs.filter(get).map((k, i) => (
          <span
            key={k}
            draggable
            onDragStart={e => {
              drag.current = k;
              e.dataTransfer.setData('text/plain', k);
            }}
            onDragEnd={() => (drag.current = '')}
            onDragOver={e => e.preventDefault()}
            onDrop={e => {
              e.preventDefault();
              move(drag.current, k);
            }}
            onContextMenu={e => {
              e.preventDefault();
              open(k);
            }}
          >
            <Button
              variant={k === id ? 'primary' : 'secondary'}
              size="sm"
              onClick={() => choose(k)}
            >
              {get(k)?.label}
            </Button>
            <Button
              size="sm"
              variant="quiet"
              aria-label={(en ? 'Tab menu ' : '标签菜单') + get(k)?.label}
              aria-expanded={k === menu}
              onClick={() => open(menu === k ? '' : k)}
            >
              ···
            </Button>
            {k === menu && (
              <span className="rw-pro-row">
                <Button size="sm" disabled={!i} onClick={() => move(k, tabs[i - 1])}>
                  {en ? 'Earlier' : '向前'}
                </Button>
                <Button
                  size="sm"
                  onClick={() => {
                    select(k);
                    set([k]);
                    open('');
                  }}
                >
                  {en ? 'Close others' : '关闭其他'}
                </Button>
                <Button
                  size="sm"
                  disabled={tabs.length === 1}
                  onClick={() => {
                    const next = tabs.filter(v => v !== k);
                    set(next);
                    if (k === id) select(next[0]);
                    open('');
                  }}
                >
                  {en ? 'Close' : '关闭'}
                </Button>
              </span>
            )}
          </span>
        ))}
      </div>
      {pages
        .filter(p => tabs.includes(p.id))
        .map(p => (
          <section key={p.id} hidden={id !== p.id} aria-label={p.label}>
            {p.content}
          </section>
        ))}
    </div>
  );
}

/** In-memory text files with search, duplicate, rename, move, safe preview and per-file revisions. */
export function ArtifactFiles({ initial }: { initial: { path: string; text: string }[] }) {
  const en = useLocale() === 'en-US';
  const [files, set] = useState(() => initial.map(f => ({ ...f, versions: [f.text] }))),
    [index, select] = useState(0);
  const [q, find] = useState(''),
    [target, type] = useState(files[0]?.path ?? ''),
    [note, say] = useState('');
  const f = files[index];
  function change(copy: boolean) {
    const path = target.trim();
    if (
      !path ||
      path.split('/').some(x => !x || x === '.' || x === '..') ||
      files.some(x => x.path === path)
    ) {
      say(en ? 'Invalid or duplicate path' : '路径无效或重复');
      return;
    }
    if (copy) {
      select(files.length);
      set([...files, { path, text: f?.text ?? '', versions: [f?.text ?? ''] }]);
    } else set(files.map((x, i) => (i === index ? { ...x, path } : x)));
    say('');
  }
  const update = (text: string) => set(files.map((x, i) => (i === index ? { ...x, text } : x)));
  return (
    <div className="rw-pro-stack">
      <Input
        value={q}
        type="search"
        aria-label={en ? 'Find files' : '搜索文件'}
        onChange={e => find(e.target.value)}
      />
      <div className="rw-pro-row">
        {files.map(
          (x, i) =>
            x.path.includes(q) && (
              <Button
                key={x.path}
                variant="outline"
                aria-pressed={i === index}
                onClick={() => {
                  select(i);
                  type(x.path);
                  say('');
                }}
              >
                {x.path}
              </Button>
            ),
        )}
      </div>
      <div className="rw-pro-row">
        <Input
          value={target}
          aria-label={en ? 'Destination' : '目标路径'}
          onChange={e => type(e.target.value)}
        />
        <Button variant="outline" onClick={() => change(true)}>
          {en ? 'Duplicate' : '复制文件'}
        </Button>
        <Button disabled={!f} onClick={() => change(false)}>
          {en ? 'Move / rename' : '移动或改名'}
        </Button>
      </div>
      <span role="status">{note}</span>
      {f && (
        <>
          <div className="rw-pro-pair">
            <Textarea
              rows={9}
              aria-label={f.path}
              value={f.text}
              onChange={e => update(e.target.value)}
            />
            {f.path.endsWith('.md') ? (
              <StreamingMarkdown markdown={f.text} />
            ) : (
              <CodeBlock label={f.path} code={f.text} />
            )}
          </div>
          <div className="rw-pro-row">
            {f.versions.map((v, i) => (
              <Button key={i} variant="quiet" size="sm" onClick={() => update(v)}>
                v{i + 1}
              </Button>
            ))}
            <Button
              disabled={f.text === f.versions.at(-1)}
              onClick={() =>
                set(files.map(x => (x === f ? { ...x, versions: [...x.versions, f.text] } : x)))
              }
            >
              {en ? 'Snapshot' : '新版本'}
            </Button>
          </div>
          <DiffView kind="text" before={f.versions.at(-1) ?? ''} after={f.text} />
        </>
      )}
    </div>
  );
}

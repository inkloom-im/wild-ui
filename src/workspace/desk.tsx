'use client';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Button } from '../button.js';
import { Command, type CommandItem } from '../command.js';
import { Input } from '../input.js';
import { useLocale } from '../locale.js';
import { CodeEditor, type CodeProps } from './code-editor.js';

type Binding = CommandItem & { key?: string };
export function bindings(items: Binding[], shortcut: string) {
  const used = new Set([shortcut.toLowerCase()]),
    conflicts = new Set<string>();
  for (const x of items)
    if (x.key) {
      const key = x.key.toLowerCase();
      if (!/^[a-z0-9]$/.test(key) || used.has(key)) conflicts.add(key);
      used.add(key);
    }
  return conflicts;
}
/** Global command search with configurable modifier shortcuts. Duplicate bindings stay disabled. */
export function CommandPalette({
  label,
  items,
  onSelect,
  shortcut = 'k',
}: {
  label: string;
  items: Binding[];
  onSelect: (id: string) => void;
  shortcut?: string;
}) {
  const key = /^[a-z0-9]$/i.test(shortcut) ? shortcut : 'k',
    conflicts = bindings(items, key);
  useEffect(() => {
    function run(e: KeyboardEvent) {
      if (
        e.defaultPrevented ||
        e.isComposing ||
        e.repeat ||
        e.shiftKey ||
        e.altKey ||
        !(e.ctrlKey || e.metaKey)
      )
        return;
      const s = e.key.toLowerCase();
      if (conflicts.has(s)) return;
      const item = items.find(x => !x.disabled && x.key?.toLowerCase() === s);
      if (item) {
        e.preventDefault();
        onSelect(item.id);
      }
    }
    window.addEventListener('keydown', run);
    return () => window.removeEventListener('keydown', run);
  });
  return (
    <div className="rw-pro-row">
      <Command
        label={label}
        triggerLabel={label}
        items={items.map(x =>
          x.key ? { ...x, description: (x.description ?? '') + ' Ctrl/⌘ + ' + x.key } : x,
        )}
        shortcut
        shortcutKey={key}
        onSelect={x => onSelect(x.id)}
      />
      {!!conflicts.size && <span role="alert">⚠ {Array.from(conflicts).join(', ')}</span>}
    </div>
  );
}

export type SourceFile = {
  id: string;
  name: string;
  folder: string;
  text: string;
  language?: CodeProps['language'];
  diagnostics?: CodeProps['diagnostics'];
};
type Layout = { tabs: string[][]; current: string[]; recent: string[]; focus: boolean };
export function layoutFor(files: SourceFile[], input?: Partial<Layout>): Layout {
  const ids = new Set(files.map(f => f.id));
  if (ids.size !== files.length || ids.has('')) throw Error('File IDs must be unique');
  function safe(list?: string[]) {
    return Array.isArray(list) ? [...new Set(list.filter(s => ids.has(s)))] : [];
  }
  const a = input ? safe(input.tabs?.[0]) : files.slice(0, 2).map(f => f.id),
    b = safe(input?.tabs?.[1]).filter(s => !a.includes(s));
  const tabs = [a, b],
    current = tabs.map((list, i) => list.find(x => x === input?.current?.[i]) ?? list[0] ?? '');
  return { tabs, current, recent: safe(input?.recent).slice(0, 8), focus: !!input?.focus };
}
/** Two editor groups with file operations, drag between panes, snapshots and explicit unsaved-close handling. */
export function EditorWorkspace({
  initial,
  onSave,
  storageKey,
  children,
  projects = [],
}: {
  initial: SourceFile[];
  onSave: (files: SourceFile[]) => Promise<void>;
  storageKey?: string;
  children?: ReactNode;
  projects?: { name: string; open: () => void }[];
}) {
  const en = useLocale() === 'en-US';
  const [files, set] = useState(initial),
    [saved, baseline] = useState(initial),
    [map, layout] = useState(() => layoutFor(initial));
  const [checked, mark] = useState<string[]>([]),
    [folder, path] = useState('src'),
    [key, bind] = useState('s');
  const [working, busy] = useState(false),
    [note, say] = useState(''),
    [pane, maximize] = useState(-1);
  const [snapshots, snap] = useState<Layout[]>([]),
    drag = useRef<string[]>([]);
  const dirty = (f: SourceFile) => saved.find(x => x.id === f.id) !== f,
    changed = files.length !== saved.length || files.some(dirty);
  const folders = [...new Set(files.map(x => x.folder))];
  function update(next: Layout, list = files) {
    const value = layoutFor(list, next);
    layout(value);
    if (storageKey)
      try {
        localStorage.setItem(storageKey, JSON.stringify(value));
      } catch {
        say('Layout unavailable');
      }
  }
  useEffect(() => {
    if (!storageKey) return;
    function read() {
      try {
        const raw = localStorage.getItem(storageKey!);
        if (raw) layout(layoutFor(files, JSON.parse(raw)));
      } catch {
        say('Layout unavailable');
      }
    }
    read();
    function sync(e: StorageEvent) {
      if (e.key === storageKey) read();
    }
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, [storageKey, files.length]);
  useEffect(() => {
    if (!changed) return;
    function warn(e: BeforeUnloadEvent) {
      e.preventDefault();
      e.returnValue = true;
    }
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [changed]);
  const find = (id: string) => files.find(x => x.id === id);
  function open(ids: string[], i = 0, at?: string, list = files) {
    if (!ids.length) return;
    const tabs = map.tabs.map(t => t.filter(k => !ids.includes(k)));
    const index = at ? tabs[i].indexOf(at) : -1;
    tabs[i].splice(index < 0 ? tabs[i].length : index, 0, ...ids);
    if (pane !== -1) maximize(i);
    update(
      {
        ...map,
        tabs,
        current: map.current.map((v, j) => (i === j ? ids[0] : v)),
        recent: [...ids, ...map.recent],
      },
      list,
    );
  }
  function move(ids: string[], target: string) {
    if (!target.trim()) return;
    set(files.map(f => (ids.includes(f.id) ? { ...f, folder: target } : f)));
    mark([]);
  }
  async function save() {
    if (working) return;
    busy(true);
    try {
      await onSave(files);
      baseline(files);
      say(en ? 'Saved' : '已保存');
    } catch {
      say(en ? 'Save failed' : '保存失败');
    } finally {
      busy(false);
    }
  }
  const close = (f: SourceFile) => {
    if (
      dirty(f) &&
      !window.confirm(
        en
          ? 'Hide this modified tab? Your edits stay in memory.'
          : '关闭未保存的标签？修改仍保留在内存中。',
      )
    )
      return;
    update({ ...map, tabs: map.tabs.map(t => t.filter(k => k !== f.id)) });
  };
  return (
    <div className="rw-pro-stack">
      <div className="rw-pro-row">
        <CommandPalette
          label={en ? 'Commands' : '命令面板'}
          items={[
            { id: 'save', key, label: en ? 'Save' : '保存全部' },
            ...files.map(f => ({ id: 'open:' + f.id, label: f.folder + '/' + f.name })),
          ]}
          onSelect={v => (v === 'save' ? void save() : open([v.slice(5)]))}
        />
        <label className="rw-shortcut">
          {en ? 'Save' : '保存'} · Ctrl / ⌘ +{' '}
          <Input
            aria-label="Ctrl / ⌘"
            maxLength={1}
            value={key}
            onChange={e => bind(e.target.value)}
          />
        </label>
        <Button disabled={working || !changed} onClick={() => void save()}>
          {en ? 'Save' : '保存全部'}
          {changed ? ' *' : ''}
        </Button>
        <Button variant="outline" onClick={() => update({ ...map, focus: !map.focus })}>
          {map.focus ? (en ? 'Exit focus' : '退出专注') : en ? 'Focus' : '专注模式'}
        </Button>
        <Button
          variant="outline"
          onClick={() => {
            maximize(-1);
            open(map.tabs.flat());
          }}
        >
          {en ? 'Merge' : '合并面板'}
        </Button>
        <Button variant="outline" onClick={() => snap(v => [...v.slice(-5), map])}>
          {en ? 'Snapshot' : '布局快照'}
        </Button>
        {snapshots.map((x, i) => (
          <Button
            key={i}
            size="sm"
            onClick={() => {
              maximize(-1);
              update(x);
            }}
          >
            ↶ {i + 1}
          </Button>
        ))}
        <span role="status">{note}</span>
      </div>
      <div className="rw-file-desk" data-focus={map.focus}>
        {!map.focus && (
          <aside className="rw-pro-stack">
            <strong>{en ? 'Files' : '文件'}</strong>
            {folders.map(dir => (
              <details
                key={dir}
                open
                onDragOver={e => e.preventDefault()}
                onDrop={() => {
                  move(drag.current, dir);
                  drag.current = [];
                }}
              >
                <summary className="rw-disclosure">{dir}</summary>
                {files
                  .filter(f => f.folder === dir)
                  .map(f => (
                    <div className="rw-pro-row" key={f.id}>
                      <input
                        type="checkbox"
                        className="rw-check-box"
                        aria-label={f.folder + '/' + f.name}
                        checked={checked.includes(f.id)}
                        onChange={e =>
                          mark(
                            e.target.checked ? [...checked, f.id] : checked.filter(k => k !== f.id),
                          )
                        }
                      />
                      <Button
                        variant="quiet"
                        size="sm"
                        draggable
                        onDragStart={() =>
                          (drag.current = checked.includes(f.id) ? checked : [f.id])
                        }
                        onDragEnd={() => (drag.current = [])}
                        onClick={() => open([f.id])}
                      >
                        {f.name}
                        {dirty(f) ? ' *' : ''}
                      </Button>
                    </div>
                  ))}
              </details>
            ))}
            <label className="rw-control-column">
              {en ? 'Directory' : '目标文件夹'}
              <Input value={folder} onChange={e => path(e.target.value)} />
            </label>
            <div className="rw-pro-row">
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  const id = crypto.randomUUID(),
                    list = [
                      ...files,
                      { id, name: 'draft-' + (files.length + 1) + '.ts', folder, text: '' },
                    ];
                  set(list);
                  open([id], 0, undefined, list);
                }}
              >
                {en ? 'New' : '新建'}
              </Button>
              <Button size="sm" disabled={!checked.length} onClick={() => move(checked, folder)}>
                {en ? 'Move' : '移动'}
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={!checked.length}
                onClick={() => {
                  if (
                    !window.confirm(en ? 'Delete selected files?' : '删除选中的文件及未保存修改？')
                  )
                    return;
                  const list = files.filter(f => !checked.includes(f.id));
                  set(list);
                  mark([]);
                  update(map, list);
                }}
              >
                {en ? 'Delete' : '删除'}
              </Button>
            </div>
            <strong>{en ? 'Recent' : '最近访问'}</strong>
            {map.recent.map(id => (
              <Button size="sm" variant="quiet" key={id} onClick={() => open([id])}>
                {find(id)?.name}
              </Button>
            ))}
            {projects.map(p => (
              <Button
                size="sm"
                key={p.name}
                onClick={() => {
                  if (!changed || confirm(en ? 'Leave without saving?' : '放弃修改并离开？'))
                    p.open();
                }}
              >
                {p.name}
              </Button>
            ))}
          </aside>
        )}
        <div className="rw-pro-stack">
          <div className="rw-file-panes">
            {map.tabs.map((tabs, i) => {
              if ((pane !== -1 && pane !== i) || (i && !tabs.length)) return null;
              const active = find(map.current[i]);
              return (
                <section
                  className="rw-pro-stack"
                  key={i}
                  onDragOver={e => e.preventDefault()}
                  onDrop={() => open(drag.current, i)}
                >
                  <div className="rw-pro-row">
                    {tabs.map(id => (
                      <Button
                        key={id}
                        draggable
                        size="sm"
                        aria-pressed={id === active?.id}
                        variant={id === active?.id ? 'primary' : 'outline'}
                        onDragStart={() => (drag.current = [id])}
                        onDragEnd={() => (drag.current = [])}
                        onDrop={e => {
                          e.stopPropagation();
                          open(drag.current, i, id);
                        }}
                        onClick={() =>
                          update({
                            ...map,
                            current: map.current.map((x, j) => (i === j ? id : x)),
                            recent: [id, ...map.recent],
                          })
                        }
                      >
                        {find(id)?.name}
                      </Button>
                    ))}
                  </div>
                  {active && (
                    <>
                      <div className="rw-pro-row">
                        <Input
                          aria-label="Filename"
                          value={active.name}
                          onChange={e =>
                            set(files.map(f => (f === active ? { ...f, name: e.target.value } : f)))
                          }
                        />
                        <Button
                          size="sm"
                          variant="quiet"
                          onClick={() => {
                            maximize(-1);
                            open([active.id], 1 - i);
                          }}
                        >
                          {en ? 'Split' : '切换分栏'}
                        </Button>
                        <Button
                          size="sm"
                          variant="quiet"
                          onClick={() => maximize(pane === i ? -1 : i)}
                        >
                          {pane === i ? (en ? 'Restore' : '还原') : en ? 'Maximize' : '最大化'}
                        </Button>
                        <Button
                          size="sm"
                          variant="quiet"
                          onClick={() => {
                            maximize(-1);
                            close(active);
                          }}
                        >
                          {en ? 'Close' : '关闭标签'}
                        </Button>
                      </div>
                      <CodeEditor
                        key={active.id}
                        label={active.name || 'Untitled'}
                        value={active.text}
                        language={active.language}
                        diagnostics={active.diagnostics}
                        baseline={saved.find(f => f.id === active.id)?.text ?? ''}
                        onChange={text =>
                          set(list => list.map(f => (f.id === active.id ? { ...f, text } : f)))
                        }
                      />
                    </>
                  )}
                </section>
              );
            })}
          </div>
          {!map.focus && children}
        </div>
      </div>
    </div>
  );
}

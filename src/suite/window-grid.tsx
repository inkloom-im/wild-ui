'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Button } from '../button.js';
import { Input } from '../input.js';
import { DateAwareInput } from '../date-entry.js';
import { validDay } from '../date-range.js';
import { Checkbox } from '../selection.js';
import { Collapsible } from '../collapsible.js';
import { ControlSelect } from '../control-select.js';
import { useLocale } from '../locale.js';
import type { DataGridProps, GridView } from '../advanced/grid.js';
import { parseDelimited } from './import.js';

export type WindowQuery = GridView & { page: number; pageSize: number };
export type WindowOptions<T> = {
  virtualized?: boolean;
  commit?: (changes: readonly { before: T; after: T }[], signal: AbortSignal) => Promise<void>;
  loadPage?: (query: WindowQuery, signal: AbortSignal) => Promise<{ rows: T[]; total: number }>;
};
type Layout = GridView & { order: string[]; widths: Record<string, number>; pins: string[] };
type Point = [number, number];
type Change<T> = { before: T; after: T }[];
const height = 52;
const collator = new Intl.Collator(undefined, { numeric: true });

function safeView(value: Layout, keys: string[]) {
  const list = (v: unknown) =>
    Array.isArray(v) && v.every(k => keys.includes(k)) && new Set(v).size === v.length;
  return (
    !!value &&
    list(value.order) &&
    value.order.length === keys.length &&
    list(value.hidden) &&
    value.hidden.length < keys.length &&
    list(value.groups) &&
    list(value.pins) &&
    typeof value.search === 'string' &&
    Array.isArray(value.sorts) &&
    value.sorts.every(x => keys.includes(x?.key) && typeof x.desc === 'boolean') &&
    value.widths &&
    Object.entries(value.widths).every(
      ([k, v]) => keys.includes(k) && Number.isFinite(v) && v >= 96 && v <= 600,
    )
  );
}
export function WindowGrid<T extends { id: string }>({
  label,
  rows,
  columns,
  onChange,
  commit,
  loadPage,
  storageKey,
  summary,
}: DataGridProps<T>) {
  const en = useLocale() === 'en-US';
  const keys = columns.map(c => c.key);
  const [view, set] = useState<Layout>({
    order: keys,
    widths: {},
    pins: [],
    groups: [],
    sorts: [],
    hidden: [],
    search: '',
  });
  const [views, save] = useState<Record<string, Layout>>({}),
    [name, rename] = useState('');
  const [page, go] = useState(1),
    [total, count] = useState(0),
    [reload, refresh] = useState(0);
  const [loading, load] = useState(false),
    [busy, wait] = useState(false),
    [note, say] = useState('');
  const [past, undo] = useState<Change<T>[]>([]),
    [future, redo] = useState<Change<T>[]>([]);
  const [scroll, move] = useState(0),
    box = useRef<HTMLDivElement>(null);
  const [anchor, start] = useState<Point>([0, 0]),
    [focus, end] = useState<Point>([0, 0]);
  const [edit, open] = useState<{ id: string; key: string; value: string }>();
  const editorCell = useRef<HTMLTableCellElement>(null);
  const [issue, mark] = useState<Point>();
  const drag = useRef<'select' | 'fill' | undefined>(undefined);
  const moving = useRef(''),
    transaction = useRef<AbortController | null>(null);
  const source = useRef(rows),
    change = useRef(onChange),
    loader = useRef(loadPage);
  const [top, left, bottom, right] = [
    Math.min(anchor[0], focus[0]),
    Math.min(anchor[1], focus[1]),
    Math.max(anchor[0], focus[0]),
    Math.max(anchor[1], focus[1]),
  ];
  const pending = busy || loading;
  const active = columns
    .filter(c => !view.hidden.includes(c.key))
    .sort(
      (a, b) =>
        Number(view.pins.includes(b.key)) - Number(view.pins.includes(a.key)) ||
        view.order.indexOf(a.key) - view.order.indexOf(b.key),
    );
  const width = (i: number) =>
    view.widths[active[i].key] ?? Math.max(96, Math.min(600, active[i].width ?? 170));
  const pin = (i: number) =>
    view.pins.includes(active[i].key)
      ? {
          position: 'sticky' as const,
          left: active.slice(0, i).reduce((s, _, j) => s + width(j), 0),
          zIndex: 1,
        }
      : undefined;
  useEffect(() => {
    loader.current = loadPage;
    change.current = onChange;
  });
  useEffect(() => {
    function stop() {
      drag.current = undefined;
    }
    window.addEventListener('pointerup', stop);
    return () => {
      transaction.current?.abort();
      window.removeEventListener('pointerup', stop);
    };
  }, []);
  useEffect(() => {
    if (!storageKey) return;
    try {
      const last = JSON.parse(localStorage.getItem(storageKey + ':layout') ?? 'null');
      if (safeView(last, keys)) set(last);
      const saved: Record<string, Layout> = JSON.parse(
        localStorage.getItem(storageKey + ':views') ?? '{}',
      );
      save(
        Object.fromEntries(Object.entries(saved).filter(([, v]) => safeView(v as Layout, keys))),
      );
    } catch {
      say(en ? 'Invalid saved views' : '视图读取失败');
    }
  }, [storageKey]);
  const initialized = useRef(false);
  useEffect(() => {
    if (!storageKey) return;
    if (!initialized.current) {
      initialized.current = true;
      return;
    }
    try {
      localStorage.setItem(storageKey + ':layout', JSON.stringify({ ...view, search: '' }));
    } catch {
      say(en ? 'Session only' : '仅本次会话有效');
    }
  }, [view, storageKey]);
  function persist(next: Record<string, Layout>) {
    save(next);
    if (storageKey)
      try {
        localStorage.setItem(storageKey + ':views', JSON.stringify(next));
      } catch {
        say(en ? 'Session only' : '仅本次会话有效');
      }
  }
  function reset() {
    start([0, 0]);
    end([0, 0]);
    open(undefined);
    mark(undefined);
    if (box.current) box.current.scrollTop = 0;
    move(0);
  }
  function update(value: Partial<Layout>) {
    if (pending) return;
    set({ ...view, ...value });
    go(1);
    reset();
  }
  const query = JSON.stringify({
    page,
    pageSize: 100,
    sorts: view.sorts,
    search: view.search,
    groups: view.groups,
    hidden: view.hidden,
  });
  const remote = !!loadPage;
  useEffect(() => {
    if (!remote || !loader.current) return;
    const c = new AbortController();
    load(true);
    say('');
    void (async () => {
      try {
        const result = await loader.current!(JSON.parse(query), c.signal);
        if (!c.signal.aborted) {
          change.current(result.rows);
          count(result.total);
          reset();
        }
      } catch {
        if (!c.signal.aborted) {
          change.current([]);
          say(en ? 'Load failed' : '加载失败');
        }
      } finally {
        if (!c.signal.aborted) load(false);
      }
    })();
    return () => c.abort();
  }, [query, reload, remote]);
  useEffect(() => {
    if (source.current !== rows) {
      transaction.current?.abort();
      transaction.current = null;
      wait(false);
      undo([]);
      redo([]);
      source.current = rows;
      reset();
    }
  }, [rows]);
  const list = useMemo(() => {
    if (remote) return rows;
    const q = view.search.toLowerCase();
    const out = q
      ? rows.filter(row => columns.some(c => String(row[c.key]).toLowerCase().includes(q)))
      : rows;
    const sorts = [...view.groups.map(key => ({ key, desc: false })), ...view.sorts];
    if (!sorts.length) return out;
    return [...out].sort((a, b) => {
      for (const s of sorts) {
        const key = s.key as keyof T;
        const d = collator.compare(String(a[key]), String(b[key]));
        if (d) return s.desc ? -d : d;
      }
      return 0;
    });
  }, [view.search, view.groups, view.sorts, rows, columns, remote]);
  const layout = useRef<{ items: T[]; positions: Map<string, number> } | undefined>(undefined);
  useEffect(() => {
    const el = box.current;
    if (
      !el ||
      !window.matchMedia ||
      matchMedia('(prefers-reduced-motion: reduce)').matches ||
      el.closest('[data-rw-motion]')?.getAttribute('data-rw-motion') === 'none'
    )
      return;
    const before = layout.current,
      positions = new Map<string, number>();
    for (const tr of el.querySelectorAll<HTMLElement>('tr[data-record]')) {
      const key = tr.dataset.record!,
        y = tr.offsetTop;
      positions.set(key, y);
      if (!before || before.items === list || !tr.animate) continue;
      const old = before.positions.get(key);
      const shift = old === undefined ? 5 : Math.min(56, Math.max(-56, old - y));
      if (shift)
        tr.animate(
          [
            { transform: 'translateY(' + shift + 'px)', opacity: 0.72 },
            { transform: 'none', opacity: 1 },
          ],
          {
            duration:
              el.closest('[data-rw-motion]')?.getAttribute('data-rw-motion') === 'subtle'
                ? 70
                : 145,
            easing: 'ease-out',
          },
        );
    }
    layout.current = { items: list, positions };
  }, [list, scroll]);
  function select(p: Point, extend = false) {
    if (!extend) start(p);
    end(p);
    open(undefined);
    mark(undefined);
    say('');
  }
  function publish(next: T[]) {
    source.current = next;
    onChange(next);
  }
  async function apply(batch: Change<T>, direction = 'edit') {
    if (!batch.length || pending || transaction.current) return;
    const changes = new Map(batch.map(x => [x.before.id, x.after]));
    const c = new AbortController();
    transaction.current = c;
    wait(true);
    say('');
    mark(undefined);
    open(undefined);
    publish(rows.map(row => changes.get(row.id) ?? row));
    try {
      await commit?.(batch, c.signal);
      if (c.signal.aborted) return;
      if (direction === 'undo') {
        undo(past.slice(0, -1));
        redo([...future, past[past.length - 1]]);
      } else {
        undo([...past.slice(-24), batch]);
        redo(direction === 'redo' ? future.slice(0, -1) : []);
      }
      say((en ? 'Saved · ' : '已保存 · ') + batch.length);
    } catch {
      if (!c.signal.aborted) {
        publish(rows);
        say(en ? 'Save failed. Rolled back.' : '保存失败，已回滚');
      }
    } finally {
      if (transaction.current === c) {
        transaction.current = null;
        wait(false);
      }
    }
  }
  function history(reverse: boolean) {
    if (reverse && past.length)
      void apply(
        past[past.length - 1].map(x => ({ before: x.after, after: x.before })),
        'undo',
      );
    if (!reverse && future.length) void apply(future[future.length - 1], 'redo');
  }
  function write(matrix: string[][], y = top, x = left) {
    let rowIndex = y,
      colIndex = x;
    try {
      const changes = matrix.map((line, i) => {
        rowIndex = y + i;
        const before = list[rowIndex];
        let after = before;
        if (!before || line.length !== matrix[0].length) throw Error();
        line.forEach((v, j) => {
          colIndex = x + j;
          const col = active[colIndex];
          if (
            !col?.edit ||
            (col.kind === 'enum' && !col.options?.includes(v)) ||
            (col.kind === 'number' && (!v.trim() || !Number.isFinite(Number(v)))) ||
            (col.kind === 'boolean' && !['true', 'false'].includes(v)) ||
            (col.kind === 'date' && !validDay(v))
          )
            throw Error();
          after = col.edit(after, v);
          if (before.id !== after.id) throw Error();
        });
        return { before, after };
      });
      void apply(changes);
    } catch {
      mark([rowIndex, colIndex]);
      say(
        (en ? 'Invalid or read-only cell ' : '无法写入单元格 ') +
          (rowIndex + 1) +
          ' / ' +
          (active[colIndex]?.label ?? colIndex + 1),
      );
    }
  }
  const first = Math.max(0, Math.min(list.length - 1, Math.floor(scroll / height) - 5)),
    last = Math.min(list.length, first + 22);
  function swap(key: string, target: string) {
    const order = view.order.filter(k => k !== key);
    order.splice(view.order.indexOf(target), 0, key);
    update({ order });
  }
  function begin(i: number, j: number) {
    const c = active[j];
    if (!c.edit || pending) return;
    select([i, j]);
    open({ id: list[i].id, key: c.key, value: String(list[i][c.key] ?? '') });
  }
  function saveView(from?: string) {
    const key = name.trim();
    if (!key) return;
    const next = { ...views };
    if (from) delete next[from];
    persist({ ...next, [key]: view });
  }
  const group = (row: T) => view.groups.map(k => String(row[k as keyof T])).join(' / ');
  return (
    <div className="rw-pro-stack">
      <div className="rw-pro-row">
        <Input
          aria-label={en ? 'Search rows' : '检索行'}
          placeholder={label}
          value={view.search}
          disabled={busy}
          onChange={e => {
            set({ ...view, search: e.target.value });
            go(1);
            reset();
          }}
        />
        <Button variant="outline" disabled={!past.length || pending} onClick={() => history(true)}>
          {en ? 'Undo' : '撤销'}
        </Button>
        <Button
          variant="outline"
          disabled={!future.length || pending}
          onClick={() => history(false)}
        >
          {en ? 'Redo' : '重做'}
        </Button>
        <Button
          variant="secondary"
          disabled={!list.length}
          onClick={() => {
            if (box.current) box.current.scrollTop = box.current.scrollHeight;
          }}
        >
          {en ? 'Last row' : '末行'}
        </Button>
      </div>
      <Collapsible.Root>
        <Collapsible.Trigger>{en ? 'Columns and views' : '列与个人视图'}</Collapsible.Trigger>
        <Collapsible.Panel className="rw-pro-stack">
          {columns.map((c, i) => {
            const flip = (values: string[]) =>
              values.includes(c.key) ? values.filter(k => k !== c.key) : [...values, c.key];
            return (
              <div className="rw-pro-row" key={i}>
                <Checkbox
                  label={c.label}
                  disabled={pending || (active.length === 1 && active.includes(c))}
                  checked={active.includes(c)}
                  onChange={() => update({ hidden: flip(view.hidden) })}
                />
                <Button
                  size="sm"
                  variant="outline"
                  aria-pressed={view.pins.includes(c.key)}
                  onClick={() => update({ pins: flip(view.pins) })}
                >
                  {en ? 'Pin' : '固定'}
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  aria-pressed={view.groups.includes(c.key)}
                  onClick={() => update({ groups: flip(view.groups) })}
                >
                  {en ? 'Group' : '分组'}
                </Button>
                <Button
                  size="sm"
                  variant="quiet"
                  disabled={view.order.indexOf(c.key) === 0}
                  onClick={() => swap(c.key, view.order[view.order.indexOf(c.key) - 1])}
                >
                  {en ? 'Earlier' : '前移'}
                </Button>
              </div>
            );
          })}
          <div className="rw-pro-row">
            <Input
              value={name}
              aria-label={en ? 'View name' : '视图名称'}
              onChange={e => rename(e.target.value)}
            />
            <Button disabled={!name.trim()} onClick={() => saveView()}>
              {en ? 'Save copy' : '保存为'}
            </Button>
          </div>
          {Object.entries(views).map(([k, v]) => (
            <div className="rw-pro-row" key={k}>
              <Button variant="outline" onClick={() => update(v)}>
                {k}
              </Button>
              <Button
                variant="quiet"
                disabled={!name.trim() || Object.hasOwn(views, name.trim())}
                onClick={() => {
                  const next = { ...views };
                  delete next[k];
                  persist({ ...next, [name.trim()]: v });
                }}
              >
                {en ? 'Rename' : '重命名'}
              </Button>
              <Button
                variant="quiet"
                onClick={() => {
                  const next = { ...views };
                  delete next[k];
                  persist(next);
                }}
              >
                {en ? 'Delete' : '删除'}
              </Button>
            </div>
          ))}
        </Collapsible.Panel>
      </Collapsible.Root>
      <div
        className="rw-edit-grid rw-window-grid"
        ref={box}
        onScroll={e => move(e.currentTarget.scrollTop)}
        onKeyDown={e => {
          if (edit || pending) return;
          if ((e.ctrlKey || e.metaKey) && ['z', 'y'].includes(e.key.toLowerCase())) {
            e.preventDefault();
            history(e.key.toLowerCase() === 'z' && !e.shiftKey);
          }
        }}
      >
        <table
          aria-rowcount={list.length + 1}
          aria-busy={pending}
          style={{ width: active.reduce((s, _, i) => s + width(i), 0) }}
        >
          <caption>
            {label} · {list.length.toLocaleString(en ? 'en' : 'zh')}
          </caption>
          <thead>
            <tr>
              {active.map((c, j) => {
                const s = view.sorts.find(x => x.key === c.key);
                const resize = (n: number) =>
                  set(v => ({
                    ...v,
                    widths: { ...v.widths, [c.key]: Math.min(600, Math.max(96, n)) },
                  }));
                return (
                  <th
                    key={c.key}
                    style={{ width: width(j), ...pin(j) }}
                    draggable
                    onDragStart={e => {
                      moving.current = c.key;
                      e.dataTransfer.setData('text/plain', c.key);
                    }}
                    onDragEnd={() => (moving.current = '')}
                    onDragOver={e => e.preventDefault()}
                    onDrop={e => {
                      e.preventDefault();
                      if (moving.current) swap(moving.current, c.key);
                    }}
                  >
                    <Button
                      size="sm"
                      variant="quiet"
                      onClick={() =>
                        update({
                          sorts: s
                            ? view.sorts
                                .filter(x => x !== s)
                                .concat(s.desc ? [] : [{ key: c.key, desc: true }])
                            : [...view.sorts, { key: c.key, desc: false }],
                        })
                      }
                    >
                      {c.label}
                      {s ? (s.desc ? ' ↓' : ' ↑') : ''}
                    </Button>
                    <span
                      role="separator"
                      tabIndex={0}
                      aria-label={c.label}
                      aria-orientation="vertical"
                      aria-valuemin={96}
                      aria-valuemax={600}
                      aria-valuenow={width(j)}
                      onPointerDown={e => {
                        e.preventDefault();
                        e.currentTarget.setPointerCapture(e.pointerId);
                        e.currentTarget.dataset.start = String(e.clientX - width(j));
                      }}
                      onPointerMove={e => {
                        if (e.currentTarget.hasPointerCapture(e.pointerId))
                          resize(e.clientX - Number(e.currentTarget.dataset.start));
                      }}
                      onKeyDown={e => {
                        if (['ArrowLeft', 'ArrowRight'].includes(e.key)) {
                          e.preventDefault();
                          resize(width(j) + (e.key === 'ArrowRight' ? 12 : -12));
                        }
                      }}
                    />
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {first > 0 && <tr aria-hidden="true" style={{ height: first * height }} />}
            {list.slice(first, last).map((r, k) => {
              const i = k + first,
                boundary = view.groups.length > 0 && (!i || group(list[i - 1]) !== group(r));
              return (
                <tr key={r.id} data-record={r.id} aria-rowindex={i + 2} data-boundary={!!boundary}>
                  {active.map((c, j) => {
                    const selected = i >= top && i <= bottom && j >= left && j <= right;
                    const editing = edit?.id === r.id && edit.key === c.key;
                    const choices =
                      c.kind === 'boolean'
                        ? ['true', 'false']
                        : c.kind === 'enum'
                          ? (c.options ?? [])
                          : undefined;
                    return (
                      <td
                        key={c.key}
                        ref={editing ? editorCell : undefined}
                        data-selected={selected}
                        data-pos={i + '-' + j}
                        tabIndex={0}
                        style={pin(j)}
                        aria-invalid={(issue?.[0] === i && issue[1] === j) || undefined}
                        onFocus={e => {
                          if (
                            e.target === e.currentTarget &&
                            drag.current === undefined &&
                            !selected
                          )
                            select([i, j]);
                        }}
                        onPointerDown={e => {
                          if (!editing && !pending && e.button === 0 && e.pointerType !== 'touch') {
                            drag.current = 'select';
                            select([i, j], e.shiftKey);
                          }
                        }}
                        onPointerEnter={() => {
                          if (drag.current) end([i, j]);
                        }}
                        onPointerUp={() => {
                          if (drag.current === 'fill') {
                            const col = anchor[1],
                              v = String(list[anchor[0]][active[col].key]);
                            write(
                              Array.from({ length: Math.abs(i - anchor[0]) + 1 }, () => [v]),
                              Math.min(i, anchor[0]),
                              col,
                            );
                          }
                          drag.current = undefined;
                        }}
                        onDoubleClick={() => {
                          if (!editing) begin(i, j);
                        }}
                        onKeyDown={e => {
                          // Portaled choices own keys during editing.
                          if (
                            e.nativeEvent.isComposing ||
                            e.nativeEvent.keyCode === 229 ||
                            (editing && choices)
                          )
                            return;
                          if (e.key === 'Escape') {
                            open(undefined);
                            e.currentTarget.focus();
                            return;
                          }
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            if (editing) {
                              write([[edit.value]], i, j);
                              e.currentTarget.focus();
                            } else begin(i, j);
                            return;
                          }
                          if (editing || !e.key.startsWith('Arrow')) return;
                          const y = i + Number(e.key === 'ArrowDown') - Number(e.key === 'ArrowUp'),
                            x = j + Number(e.key === 'ArrowRight') - Number(e.key === 'ArrowLeft');
                          if (!list[y] || !active[x]) return;
                          e.preventDefault();
                          box.current
                            ?.querySelector<HTMLElement>('[data-pos="' + y + '-' + x + '"]')
                            ?.focus({ preventScroll: true });
                          select([y, x], e.shiftKey);
                          if (box.current && (y * height < scroll || y * height > scroll + 300))
                            box.current.scrollTop = Math.max(0, (y - 3) * height);
                        }}
                        onCopy={e => {
                          if (!edit) {
                            e.preventDefault();
                            e.clipboardData.setData(
                              'text/plain',
                              list
                                .slice(top, bottom + 1)
                                .map(row =>
                                  active
                                    .slice(left, right + 1)
                                    .map(a => {
                                      const raw = row[a.key],
                                        text = String(raw ?? '').replace(/[\t\r\n]/g, ' ');
                                      return typeof raw === 'string' && /^\s*[=+@-]/.test(text)
                                        ? "'" + text
                                        : text;
                                    })
                                    .join('\t'),
                                )
                                .join('\n'),
                            );
                          }
                        }}
                        onPaste={e => {
                          if (!edit) {
                            e.preventDefault();
                            try {
                              write(parseDelimited(e.clipboardData.getData('text/plain'), '\t'));
                            } catch {
                              say(en ? 'Invalid paste' : '粘贴格式错误');
                            }
                          }
                        }}
                      >
                        {editing ? (
                          choices ? (
                            <ControlSelect
                              autoFocus
                              defaultOpen
                              label={c.label}
                              value={edit.value}
                              options={choices}
                              onValueChange={(value, { reason }) => {
                                if (reason === 'item-press' && value !== edit.value)
                                  write([[value]], i, j);
                              }}
                              restoreFocusRef={editorCell}
                              onOpenChange={next => {
                                if (!next) open(undefined);
                              }}
                            />
                          ) : (
                            <DateAwareInput
                              autoFocus
                              label={c.label}
                              value={edit.value}
                              type={c.kind ?? 'text'}
                              onValueChange={value => open({ ...edit, value })}
                            />
                          )
                        ) : (
                          <>
                            {!j && boundary && <small>{group(r)} · </small>}
                            {String(r[c.key] ?? '')}
                          </>
                        )}
                        {selected && i === bottom && j === right && c.edit && !editing && (
                          <span
                            className="rw-fill-grip"
                            aria-hidden="true"
                            onPointerDown={e => {
                              e.stopPropagation();
                              e.preventDefault();
                              drag.current = 'fill';
                              start([i, j]);
                              end([i, j]);
                            }}
                          />
                        )}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
            {last < list.length && (
              <tr aria-hidden="true" style={{ height: (list.length - last) * height }} />
            )}
          </tbody>
          {summary && (
            <tfoot>
              <tr>
                <td colSpan={active.length}>{summary(list)}</td>
              </tr>
            </tfoot>
          )}
        </table>
      </div>
      {remote && (
        <div className="rw-pro-row">
          <Button disabled={pending || page <= 1} onClick={() => go(page - 1)}>
            {en ? 'Previous' : '上一页'}
          </Button>
          {page} / {Math.ceil(total / 100) || 1}
          <Button disabled={pending || page * 100 >= total} onClick={() => go(page + 1)}>
            {en ? 'Next' : '下一页'}
          </Button>
          <Button disabled={pending} variant="outline" onClick={() => refresh(reload + 1)}>
            {en ? 'Refresh' : '刷新'}
          </Button>
        </div>
      )}
      <span role="status">{pending ? (en ? 'Working…' : '处理中…') : note}</span>
    </div>
  );
}

'use client';
import { useMemo, useState, useRef, useEffect, type ReactNode } from 'react';
import { axis, useViewport } from './windows.js';
import { Button } from '../button.js';
import { Input } from '../input.js';
import { useLocale } from '../locale.js';
import { tableCsv, downloadCsv } from '../table-csv.js';
import { parseDelimited } from '../suite/import.js';

type Row = { id: string; parentId?: string };
type Value = string | number | boolean | null | undefined;
export interface MatrixColumn<T> {
  key: string;
  label: string;
  group?: string;
  width?: number;
  read: (row: T) => Value;
  edit?: (row: T, value: string) => T;
  editor?: (row: T, value: string, change: (text: string) => void) => ReactNode;
}
export interface MatrixProps<T extends Row> {
  label: string;
  rows: T[];
  columns: readonly MatrixColumn<T>[];
  onChange: (rows: T[]) => void;
  autoHeight?: boolean;
  rowHeight?: (row: T) => number;
  frozenRows?: number;
  frozenColumns?: number;
  editable?: (row: T, column: MatrixColumn<T>) => boolean;
  commit?: (changes: readonly { before: T; after: T }[], signal: AbortSignal) => Promise<void>;
  onDelete?: (ids: string[]) => void;
  onMove?: (ids: string[], target: string) => void;
  summarize?: (rows: readonly T[], columns: readonly MatrixColumn<T>[]) => ReactNode;
  activeId?: string;
  onPick?: (row: T) => void;
  onExport?: (data: Value[][]) => void;
}
export function flatten<T extends Row>(rows: T[], closed: Set<string>) {
  const ids = new Set(rows.map(r => r.id)),
    children = new Map<string, T[]>(),
    roots: T[] = [];
  if (ids.size !== rows.length) throw Error('Duplicate row');
  for (const r of rows) {
    if (r.parentId && ids.has(r.parentId)) {
      if (!children.has(r.parentId)) children.set(r.parentId, []);
      children.get(r.parentId)!.push(r);
    } else roots.push(r);
  }
  const result: { row: T; depth: number; branch: boolean }[] = [];
  const stack = roots.reverse().map(row => ({ row, depth: 0 }));
  while (stack.length) {
    const item = stack.pop()!,
      sub = children.get(item.row.id);
    result.push({ ...item, branch: !!sub });
    if (sub && !closed.has(item.row.id))
      for (let i = sub.length - 1; i >= 0; i--) stack.push({ row: sub[i], depth: item.depth + 1 });
  }
  if (!closed.size && result.length !== rows.length) throw Error('Cyclic rows');
  return result;
}
type Pos = [number, number];
/** Two-axis virtual tree grid. Commit rejects roll back a batch and preserve the edit for retry. */
export function MatrixGrid<T extends Row>({
  label,
  rows,
  columns,
  onChange,
  commit,
  autoHeight,
  rowHeight,
  editable,
  summarize,
  activeId,
  onPick,
  frozenRows = 0,
  frozenColumns = 0,
  onDelete,
  onMove,
  onExport,
}: MatrixProps<T>) {
  const en = useLocale() === 'en-US';
  const { ref, x, y, w, h } = useViewport();
  const [closed, collapse] = useState(new Set<string>()),
    [sort, order] = useState({ col: -1, asc: true });
  const [search, filter] = useState(''),
    [draft, type] = useState(''),
    [note, say] = useState('');
  const [anchor, begin] = useState<Pos>([0, 0]),
    [focus, end] = useState<Pos>([0, 0]);
  const [edit, open] = useState<Pos>(),
    [busy, lock] = useState(false),
    [target, move] = useState('');
  const [pending, restore] = useState<{ before: T; after: T }[]>();
  const ctl = useRef<AbortController | null>(null),
    current = useRef(rows);
  current.current = rows;
  useEffect(() => () => ctl.current?.abort(), []);
  const data = useMemo(() => {
    const col = columns[sort.col],
      q = search.trim().toLowerCase();
    const list = q ? rows.filter(r => String(columns[0]?.read(r)).toLowerCase().includes(q)) : rows;
    const cmp = new Intl.Collator(undefined, { numeric: true });
    return flatten(
      col
        ? [...list].sort(
            (a, b) => (sort.asc ? 1 : -1) * cmp.compare(String(col.read(a)), String(col.read(b))),
          )
        : list,
      closed,
    );
  }, [rows, columns, sort, closed, search]);
  const measured = useRef(new Map<string, number>());
  const [revision, bump] = useState(0);
  useEffect(() => {
    measured.current.clear();
    if (autoHeight) bump(v => v + 1);
  }, [columns, w, autoHeight, rows]);
  const a = useMemo(
    () =>
      axis(data.length, i =>
        Math.min(
          320,
          Math.max(
            44,
            autoHeight
              ? (measured.current.get(data[i].row.id) ?? rowHeight?.(data[i].row) ?? 48)
              : (rowHeight?.(data[i].row) ?? 48),
          ),
        ),
      ),
    [data, rowHeight, autoHeight, revision],
  );
  const b = useMemo(
    () => axis(columns.length, i => Math.min(600, Math.max(100, columns[i].width ?? 148))),
    [columns],
  );
  const nr = Math.max(0, Math.min(frozenRows, Math.floor(h / 90), data.length)),
    nc = Math.max(0, Math.min(frozenColumns, Math.floor(w / 220), columns.length));
  const vertical = a.visible(y, h, nr),
    horizontal = b.visible(x, w, nc);
  useEffect(() => {
    const el = ref.current;
    if (!autoHeight || !el || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(() => {
      let dirty = false,
        shift = 0;
      for (const i of vertical) {
        const cells = el.querySelectorAll<HTMLElement>('[data-xy^="' + i + '-"] .rw-auto-cell');
        if (!cells.length) continue;
        const id = data[i].row.id,
          old = a.offsets[i + 1] - a.offsets[i];
        const next = Math.min(320, Math.max(old, ...Array.from(cells, n => n.scrollHeight + 12)));
        if (next > old) {
          measured.current.set(id, next);
          dirty = true;
          if (i >= nr && a.offsets[i + 1] <= el.scrollTop) shift += next - old;
        }
      }
      if (dirty) {
        el.scrollTop += shift;
        bump(v => v + 1);
      }
    });
    el.querySelectorAll('.rw-auto-cell').forEach(cell => observer.observe(cell));
    return () => observer.disconnect();
  }, [a, autoHeight, vertical.join(','), horizontal.join(','), nr, edit]);
  useEffect(() => {
    if (!activeId) return;
    const i = data.findIndex(x => x.row.id === activeId);
    if (i < 0) return;
    begin([i, 0]);
    end([i, 0]);
    if (ref.current) ref.current.scrollTop = Math.max(0, a.offsets[i] - h / 3);
  }, [activeId]);
  const [top, bottom] = [anchor[0], focus[0]].sort((a, b) => a - b),
    [left, right] = [anchor[1], focus[1]].sort((a, b) => a - b);
  const selected = data.slice(top, bottom + 1).map(r => r.row),
    fields = columns.slice(left, right + 1);
  const allowed = (r: T, c: MatrixColumn<T>) => !!c.edit && (!editable || editable(r, c));
  function reset() {
    open(undefined);
    begin([0, 0]);
    end([0, 0]);
    if (ref.current) ref.current.scrollTop = 0;
  }
  function pick(i: number, j: number, extend = false) {
    if (!data[i] || !columns[j]) return;
    onPick?.(data[i].row);
    if (!extend) begin([i, j]);
    end([i, j]);
    open(undefined);
  }
  async function apply(batch: { before: T; after: T }[]) {
    if (ctl.current || !batch.length) return;
    const c = new AbortController();
    ctl.current = c;
    lock(true);
    restore(undefined);
    say('');
    open(undefined);
    const changes = new Map(batch.map(r => [r.before.id, r.after])),
      next = rows.map(r => changes.get(r.id) ?? r);
    onChange(next);
    try {
      await commit?.(batch, c.signal);
      if (!c.signal.aborted) say(en ? 'Saved' : '已保存');
    } catch {
      if (!c.signal.aborted) {
        if (current.current === next || current.current === rows) onChange(rows);
        restore(batch);
        say(
          en
            ? 'Conflict or save failure. Review local changes.'
            : '版本冲突或保存失败，请核对本地修改',
        );
      }
    } finally {
      ctl.current = null;
      lock(false);
    }
  }
  function write(matrix: string[][]) {
    if (!matrix.length || busy) return;
    try {
      if (matrix.length > 10000) throw Error();
      const batch = matrix.map((line, i) => {
        const before = data[top + i].row;
        let after = before;
        line.forEach((value, j) => {
          const col = columns[left + j];
          if (!col || !allowed(before, col)) throw Error();
          after = col.edit!(after, value);
          if (after.id !== before.id) throw Error();
        });
        return { before, after };
      });
      void apply(batch);
    } catch {
      say(en ? 'Invalid or locked cells. No changes made.' : '包含无效或只读单元格，未写入');
    }
  }
  function start(i: number, j: number) {
    const r = data[i].row,
      c = columns[j];
    if (!r || !c || !allowed(r, c) || busy) return;
    pick(i, j);
    open([i, j]);
    type(String(c.read(r) ?? ''));
  }
  const values = () => selected.map(r => fields.map(c => c.read(r)));
  const totals = useMemo(() => {
    let sum = 0,
      count = 0;
    for (const r of selected)
      for (const c of fields) {
        const v = c.read(r);
        if (typeof v === 'number' && Number.isFinite(v)) {
          sum += v;
          count++;
        }
      }
    return { sum, count };
  }, [data, top, bottom, left, right, columns]);
  const colStyle = (j: number) => ({
    position: 'absolute' as const,
    left: b.offsets[j] + (j < nc ? x : 0),
    width: b.offsets[j + 1] - b.offsets[j],
    zIndex: j < nc ? 2 : 1,
  });
  const groups = useMemo(() => {
    const entries: { from: number; until: number; title: string }[] = [];
    for (let i = 0; i < columns.length; i++) {
      const title = columns[i].group ?? label,
        last = entries.at(-1);
      if (last && last.title === title && i !== nc) last.until = i + 1;
      else entries.push({ from: i, until: i + 1, title });
    }
    return entries;
  }, [columns, label, nc]);
  const ids = selected.map(r => r.id);
  return (
    <section className="rw-pro-stack" aria-label={label}>
      <div className="rw-pro-row">
        <Input
          type="search"
          aria-label={en ? 'Filter first column' : '筛选首列'}
          placeholder={label}
          value={search}
          onChange={e => {
            filter(e.target.value);
            reset();
          }}
        />
        <Button
          variant="outline"
          onClick={() => {
            if (!data.length || !columns.length) return;
            pick(data.length - 1, columns.length - 1);
            ref.current?.scrollTo(b.total, a.total);
          }}
        >
          {en ? 'Last cell' : '末单元格'}
        </Button>
        <Button
          variant="outline"
          onClick={() =>
            downloadCsv(
              tableCsv(
                selected,
                fields.map(c => ({ id: c.key, header: c.label, value: c.read })),
              ),
              label + '.csv',
            )
          }
        >
          CSV
        </Button>
        {onExport && (
          <Button
            variant="outline"
            onClick={() => onExport([fields.map(c => c.label), ...values()])}
          >
            XLSX
          </Button>
        )}
      </div>
      <div
        role="grid"
        aria-label={label}
        aria-rowcount={data.length + 2}
        aria-colcount={columns.length}
        ref={ref}
        className="rw-matrix"
        onPaste={e => {
          if (!edit) {
            e.preventDefault();
            try {
              write(parseDelimited(e.clipboardData.getData('text/plain'), '\t'));
            } catch {
              say(en ? 'Invalid paste' : '粘贴无效');
            }
          }
        }}
        onCopy={e => {
          if (!edit) {
            e.preventDefault();
            e.clipboardData.setData(
              'text/plain',
              values()
                .map(line =>
                  line
                    .map(v => {
                      const s = String(v ?? '').replace(/[\t\r\n]/g, ' ');
                      return typeof v === 'string' && /^\s*[=+@-]/.test(s) ? "'" + s : s;
                    })
                    .join('\t'),
                )
                .join('\n'),
            );
          }
        }}
      >
        <div style={{ width: b.total, height: a.total + 70, position: 'relative' }}>
          <div
            role="row"
            aria-rowindex={1}
            style={{ position: 'sticky', top: 0, height: 25, zIndex: 6 }}
          >
            {groups.map(({ from, until, title }) => {
              if (!horizontal.some(i => i >= from && i < until)) return null;
              const pad = from < nc ? 0 : Math.max(0, x + b.offsets[nc] - b.offsets[from]);
              return (
                <div
                  role="columnheader"
                  key={from}
                  aria-colindex={from + 1}
                  aria-colspan={until - from}
                  style={{ ...colStyle(from), width: b.offsets[until] - b.offsets[from] }}
                >
                  <small style={{ marginInlineStart: pad }}>{title}</small>
                </div>
              );
            })}
          </div>
          <div
            role="row"
            aria-rowindex={2}
            style={{ position: 'sticky', top: 25, height: 45, zIndex: 5 }}
          >
            {horizontal.map(j => (
              <div role="columnheader" key={j} aria-colindex={j + 1} style={colStyle(j)}>
                <Button
                  size="sm"
                  variant="quiet"
                  onClick={() => {
                    order({ col: j, asc: sort.col !== j || !sort.asc });
                    reset();
                  }}
                >
                  {columns[j].label}
                  {sort.col === j ? (sort.asc ? ' ↑' : ' ↓') : ''}
                </Button>
              </div>
            ))}
          </div>
          {vertical.map(i => {
            const { row, depth, branch } = data[i];
            const height = a.offsets[i + 1] - a.offsets[i];
            return (
              <div
                key={row.id}
                role="row"
                aria-rowindex={i + 3}
                style={{
                  position: 'absolute',
                  top: a.offsets[i] + 70 + (i < nr ? y : 0),
                  width: '100%',
                  height,
                  zIndex: i < nr ? 3 : 1,
                }}
              >
                {horizontal.map(j => {
                  const col = columns[j],
                    editing = edit?.[0] === i && edit[1] === j,
                    selected = i >= top && i <= bottom && j >= left && j <= right;
                  return (
                    <div
                      key={col.key}
                      role="gridcell"
                      aria-selected={selected}
                      aria-colindex={j + 1}
                      aria-readonly={!allowed(row, col)}
                      style={{
                        ...colStyle(j),
                        paddingInlineStart: j ? 10 : 10 + Math.min(5, depth) * 12,
                      }}
                      data-xy={i + '-' + j}
                      tabIndex={focus[0] === i && focus[1] === j ? 0 : -1}
                      onClick={e => {
                        if (!editing) pick(i, j, e.shiftKey);
                      }}
                      onDoubleClick={() => start(i, j)}
                      onKeyDown={e => {
                        if (e.nativeEvent.isComposing || e.target instanceof HTMLButtonElement)
                          return;
                        if (e.key === 'Escape') {
                          open(undefined);
                          e.currentTarget.focus();
                        }
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          if (editing) write([[draft]]);
                          else start(i, j);
                        }
                        if (!editing && (e.key === 'Home' || e.key === 'End')) {
                          e.preventDefault();
                          const k = e.ctrlKey ? (e.key === 'End' ? data.length - 1 : 0) : i,
                            l = e.key === 'End' ? columns.length - 1 : 0;
                          pick(k, l, e.shiftKey);
                          const root = ref.current!;
                          root.scrollLeft = l ? b.total : 0;
                          if (e.ctrlKey) root.scrollTop = k ? a.total : 0;
                          requestAnimationFrame(() =>
                            root
                              .querySelector<HTMLElement>('[data-xy="' + k + '-' + l + '"]')
                              ?.focus({ preventScroll: true }),
                          );
                          return;
                        }
                        if (editing || !e.key.startsWith('Arrow')) return;
                        e.preventDefault();
                        const k = i + Number(e.key === 'ArrowDown') - Number(e.key === 'ArrowUp'),
                          l = j + Number(e.key === 'ArrowRight') - Number(e.key === 'ArrowLeft');
                        if (!data[k] || !columns[l]) return;
                        pick(k, l, e.shiftKey);
                        const root = ref.current!;
                        if (
                          k >= nr &&
                          (a.offsets[k] < y + a.offsets[nr] || a.offsets[k + 1] > y + h - 70)
                        )
                          root.scrollTop = a.offsets[k] - a.offsets[nr];
                        if (
                          l >= nc &&
                          (b.offsets[l] < x + b.offsets[nc] || b.offsets[l + 1] > x + w)
                        )
                          root.scrollLeft = b.offsets[l] - b.offsets[nc];
                        requestAnimationFrame(() =>
                          root
                            .querySelector<HTMLElement>('[data-xy="' + k + '-' + l + '"]')
                            ?.focus({ preventScroll: true }),
                        );
                      }}
                    >
                      {!j && branch && (
                        <Button
                          size="sm"
                          variant="quiet"
                          aria-expanded={!closed.has(row.id)}
                          onClick={e => {
                            e.stopPropagation();
                            const next = new Set(closed);
                            if (next.has(row.id)) next.delete(row.id);
                            else next.add(row.id);
                            collapse(next);
                            reset();
                          }}
                        >
                          {closed.has(row.id) ? '+' : '−'}
                        </Button>
                      )}
                      {editing ? (
                        (col.editor?.(row, draft, type) ?? (
                          <Input
                            autoFocus
                            aria-label={col.label}
                            value={draft}
                            onChange={e => type(e.target.value)}
                          />
                        ))
                      ) : autoHeight ? (
                        <span className="rw-auto-cell">{String(col.read(row) ?? '—')}</span>
                      ) : (
                        String(col.read(row) ?? '—')
                      )}
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>
      <small>
        {data.length.toLocaleString('en')} × {columns.length} · {en ? 'Sum' : '合计'} {totals.sum} ·{' '}
        {en ? 'Mean' : '均值'} {totals.count ? +(totals.sum / totals.count).toFixed(3) : '—'}
      </small>
      {summarize?.(selected, fields)}
      {(onDelete || onMove || columns.some(c => c.edit)) && (
        <details className="rw-disclosure-stack">
          <summary className="rw-disclosure">{en ? 'Batch actions' : '批量操作'}</summary>
          <div className="rw-disclosure-body">
            <div className="rw-pro-row">
              <Input
                aria-label={en ? 'Fill value' : '批量值'}
                value={draft}
                onChange={e => type(e.target.value)}
              />
              <Button
                disabled={busy || selected.length > 10000}
                onClick={() => write(selected.map(() => fields.map(() => draft)))}
              >
                {en ? 'Fill' : '填充选区'}
              </Button>
              {onMove && (
                <>
                  <Input
                    aria-label={en ? 'Before ID' : '目标行 ID'}
                    value={target}
                    onChange={e => move(e.target.value)}
                  />
                  <Button
                    disabled={
                      busy ||
                      !target ||
                      (!!editable && selected.some(r => !columns.some(c => allowed(r, c))))
                    }
                    onClick={() => onMove(ids, target)}
                  >
                    {en ? 'Move' : '移动'}
                  </Button>
                </>
              )}
              {onDelete && (
                <Button
                  variant="danger"
                  disabled={
                    busy || (!!editable && selected.some(r => !columns.some(c => allowed(r, c))))
                  }
                  onClick={() => onDelete(ids)}
                >
                  {en ? 'Delete' : '删除选区'}
                </Button>
              )}
            </div>
          </div>
        </details>
      )}
      <span role="status">{note}</span>
      {pending && (
        <div role="alert">
          <pre>
            {JSON.stringify(
              pending.slice(0, 3).map(({ before, after }) => ({
                id: before.id,
                changes: columns
                  .filter(c => c.read(before) !== c.read(after))
                  .map(c => [c.label, c.read(before), c.read(after)]),
              })),
              null,
              2,
            )}
          </pre>
          <Button
            onClick={() => {
              if (pending.every(p => rows.includes(p.before))) void apply(pending);
              else say(en ? 'Review newer data' : '数据已更新，请重新核对');
            }}
          >
            {en ? 'Retry local changes' : '重试本地修改'}
          </Button>
          <Button variant="outline" onClick={() => restore(undefined)}>
            {en ? 'Discard' : '放弃修改'}
          </Button>
        </div>
      )}
    </section>
  );
}

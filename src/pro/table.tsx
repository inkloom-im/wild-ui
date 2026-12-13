'use client';
import { useMemo, useState, type ReactNode } from 'react';
import { Button } from '../button.js';
import { useLocale } from '../locale.js';
import type { DataTableColumn } from '../data-table.js';

export interface DataTableProProps<T> {
  caption: string;
  rows: readonly T[];
  columns: readonly DataTableColumn<T>[];
  groupBy: (row: T) => string;
  groupLabel: string;
  getRowId: (row: T) => string;
  summary?: (rows: readonly T[]) => ReactNode;
  bulkEditor?: (selected: readonly T[], clear: () => void) => ReactNode;
}

/** Grouped reading view with a merged row-group heading and scoped bulk changes. */
export function DataTablePro<T>({ caption, rows, columns, groupBy, groupLabel, getRowId, summary, bulkEditor }: DataTableProProps<T>) {
  const en = useLocale() === 'en-US';
  const [ids, setIds] = useState(new Set<string>());
  const groups = useMemo(() => {
    const map = new Map<string,T[]>();
    for (const row of rows) {
      const key = groupBy(row);
      if (!map.has(key)) map.set(key,[]);
      map.get(key)!.push(row);
    }
    return [...map];
  }, [rows,groupBy]);
  const selected = rows.filter(row => ids.has(getRowId(row)));
  const count = columns.length + 1 + Number(!!bulkEditor);
  return <div className="rw-pro-stack">
    {bulkEditor && <div className="rw-pro-row">
      <Button size="sm" variant="secondary" disabled={!rows.length}
        onClick={() => setIds(new Set(selected.length === rows.length ? [] : rows.map(getRowId)))}>
        {selected.length === rows.length && rows.length ? en ? 'Clear' : '清空选择' : en ? 'Select all' : '全选'}</Button>
      <span role="status">{en ? 'Selected ' : '已选 '}{selected.length}</span>
      {bulkEditor(selected, () => setIds(new Set()))}
    </div>}
    <div role="region" aria-label={caption} tabIndex={0} className="rw-pro-scroll">
      <table><caption>{caption}</caption>
        <thead><tr><th scope="col">{groupLabel}</th>
          {bulkEditor && <th scope="col">{en ? 'Select' : '选择'}</th>}
          {columns.map(c => <th scope="col" key={c.id}>{c.header}</th>)}</tr></thead>
        {groups.map(([group,items]) => <tbody key={group}>
          {items.map((row,i) => {
            const id = getRowId(row);
            return <tr key={id}>
              {!i && <th scope="rowgroup" rowSpan={items.length}>{group}</th>}
              {bulkEditor && <td><input type="checkbox" className="rw-check-box" aria-label={(en ? 'Select ' : '选择 ') + id}
                checked={ids.has(id)} onChange={e => {
                  const next = new Set(ids);
                  if (e.target.checked) next.add(id); else next.delete(id);
                  setIds(next);
                }}/></td>}
              {columns.map(c => c.rowHeader ? <th key={c.id} scope="row">{c.cell(row)}</th> : <td key={c.id}>{c.cell(row)}</td>)}
            </tr>;
          })}
          {summary && <tr><th colSpan={count}>{group} · {summary(items)}</th></tr>}
        </tbody>)}
        {!rows.length && <tbody><tr><td colSpan={count}>{en ? 'No matches' : '没有匹配数据'}</td></tr></tbody>}
        {summary && <tfoot><tr><th colSpan={count}>{en ? 'Total' : '总计'} · {summary(rows)}</th></tr></tfoot>}
      </table>
    </div>
  </div>;
}

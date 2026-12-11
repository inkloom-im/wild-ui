'use client';

import { forwardRef, useEffect, useRef, type ComponentPropsWithoutRef, type ReactNode, type Ref } from 'react';
import { Button } from './button.js';
import { Checkbox } from './selection.js';
import { classes } from './theme.js';

export type DataTableSort = { column: string; direction: 'ascending' | 'descending' };
export type DataTableColumn<T> = {
  id: string;
  header: string;
  cell: (row: T) => ReactNode;
  sortable?: boolean;
  rowHeader?: boolean;
};
export type DataTableProps<T> = Omit<ComponentPropsWithoutRef<'div'>, 'children' | 'onChange'> & {
  caption: string;
  columns: readonly DataTableColumn<T>[];
  hiddenColumnIds?: ReadonlySet<string>;
  rows: readonly T[];
  getRowId: (row: T) => string;
  sort?: DataTableSort;
  onSortChange?: (sort: DataTableSort) => void;
  selection?: {
    ids: ReadonlySet<string>;
    onChange: (ids: ReadonlySet<string>) => void;
    pageLabel?: string;
    rowLabel: (row: T) => string;
    disabled?: boolean;
    isRowSelectable?: (row: T) => boolean;
  };
  loading?: ReactNode;
  empty?: ReactNode;
  error?: ReactNode;
};
function PageCheckbox({ mixed, ...props }: ComponentPropsWithoutRef<typeof Checkbox> & { mixed: boolean }) {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => { if (ref.current) ref.current.indeterminate = mixed; }, [mixed]);
  return <Checkbox {...props} ref={ref} />;
}
const Table = forwardRef(function DataTable<T>({
  caption, columns, hiddenColumnIds, rows, getRowId, sort, onSortChange, selection,
  loading, error, empty = 'No results.', className, ...props
}: DataTableProps<T>, ref: Ref<HTMLDivElement>) {
  const filteredColumns = hiddenColumnIds?.size
    ? columns.filter(column => column.rowHeader || !hiddenColumnIds.has(column.id)) : columns;
  const visibleColumns = filteredColumns.length ? filteredColumns : columns.slice(0, 1);
  const entries = rows.map(row => ({ row, id: getRowId(row), selectable: selection?.isRowSelectable?.(row) ?? true }));
  const pageIds = entries.filter(entry => entry.selectable).map(entry => entry.id);
  const count = pageIds.filter(id => selection?.ids.has(id)).length;
  const all = pageIds.length > 0 && pageIds.length === count;
  const busy = loading != null || props['aria-busy'] === true || props['aria-busy'] === 'true';
  function select(ids: readonly string[], checked: boolean) {
    if (!selection || selection.disabled || busy) return;
    const next = new Set(selection.ids);
    for (const id of ids) checked ? next.add(id) : next.delete(id);
    selection.onChange(next);
  }
  return <div {...props} ref={ref} className={classes('rw-data-table', className)}
    aria-busy={busy || undefined} role="region" aria-label={props['aria-label'] ?? caption} tabIndex={props.tabIndex ?? 0}>
    <table>
      <caption className="rw-sr-only">{caption}</caption>
      <thead><tr>
        {selection && <th scope="col" className="rw-data-table-check">
          <PageCheckbox label={selection.pageLabel ?? 'Select this page'} checked={all}
            mixed={!all && count > 0} disabled={!pageIds.length || selection.disabled || busy || error != null}
            onChange={e => select(pageIds, e.currentTarget.checked)} />
        </th>}
        {visibleColumns.map(column => <th key={column.id} scope="col" aria-sort={sort?.column === column.id ? sort.direction : undefined}>
          {column.sortable && onSortChange
            ? <Button size="sm" variant="quiet" disabled={busy} onClick={() => onSortChange({
                column: column.id, direction: sort?.column === column.id && sort.direction === 'ascending' ? 'descending' : 'ascending',
              })}>{column.header}<span aria-hidden="true">{sort?.column === column.id ? sort.direction === 'ascending' ? ' ↑' : ' ↓' : ' ↕'}</span></Button>
            : column.header}
        </th>)}
      </tr></thead>
      <tbody>{error != null || loading != null || !entries.length
        ? <tr><td colSpan={Math.max(1, visibleColumns.length + (selection ? 1 : 0))}>
            <div role={error != null ? 'alert' : 'status'}>{error ?? loading ?? empty}</div>
          </td></tr>
        : entries.map(({ row, id, selectable }) => <tr key={id} data-selected={selection?.ids.has(id) || undefined}>
          {selection && <td className="rw-data-table-check"><Checkbox label={selection.rowLabel(row)}
            disabled={!selectable || selection.disabled || busy} checked={selection.ids.has(id)}
            onChange={e => select([id], e.currentTarget.checked)} /></td>}
          {visibleColumns.map(column => column.rowHeader
            ? <th key={column.id} scope="row">{column.cell(row)}</th>
            : <td key={column.id}>{column.cell(row)}</td>)}
        </tr>)}</tbody>
    </table>
  </div>;
});
export const DataTable = Table as <T>(props: DataTableProps<T> & { ref?: Ref<HTMLDivElement> }) => ReactNode;

export type BulkActionsProps = Omit<ComponentPropsWithoutRef<'div'>, 'children'> & {
  selectedCount: number;
  hiddenCount?: number;
  onClear?: () => void;
  actions: ReactNode;
  busy?: boolean;
  selectionLabel?: (selected: number, hidden: number) => string;
  clearLabel?: string;
};
export const BulkActions = forwardRef<HTMLDivElement, BulkActionsProps>(function BulkActions({
  selectedCount, hiddenCount = 0, onClear, actions, busy = false,
  selectionLabel = (selected, hidden) => `${selected} selected${hidden ? ` (${hidden} not on this page)` : ''}`,
  clearLabel = 'Clear selection', className, ...props
}, ref) {
  return <div {...props} ref={ref} className={classes('rw-bulk-actions', className)}>
    <span role="status">{selectionLabel(selectedCount, hiddenCount)}</span>
    {selectedCount > 0 && <div className="rw-bulk-actions-controls">{actions}
      {onClear && <Button size="sm" variant="quiet" disabled={busy} onClick={onClear}>{clearLabel}</Button>}
    </div>}
  </div>;
});

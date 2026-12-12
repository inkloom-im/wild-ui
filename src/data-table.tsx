'use client';

import { forwardRef, useCallback, useEffect, useRef, type ComponentPropsWithoutRef, type MouseEvent, type ReactNode, type Ref } from 'react';
import { Button } from './button.js';
import { Checkbox } from './selection.js';
import { useCompactTable } from './data-table-responsive.js';
import { classes } from './theme.js';

export type DataTableSort = { column: string; direction: 'ascending' | 'descending' };
export type DataTableColumn<T> = {
  id: string;
  header: string;
  cell: (row: T) => ReactNode;
  sortable?: boolean;
  rowHeader?: boolean;
  mobile?: 'primary' | 'secondary' | 'hidden';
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
  responsive?: 'scroll' | 'cards' | 'collapse';
  responsiveBreakpoint?: number;
  onRowClick?: (row: T) => void;
  rowActionLabel?: (row: T) => string;
  cardActions?: (row: T) => ReactNode;
  renderCard?: (row: T, fields: ReactNode) => ReactNode;
  sortLabel?: string;
  moreLabel?: string;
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
  responsive = 'scroll', responsiveBreakpoint = 640, onRowClick, rowActionLabel, cardActions, renderCard,
  sortLabel = 'Sort by', moreLabel = 'More fields', loading, error, empty = 'No results.', className, ...props
}: DataTableProps<T>, ref: Ref<HTMLDivElement>) {
  const filteredColumns = hiddenColumnIds?.size
    ? columns.filter(column => column.rowHeader || !hiddenColumnIds.has(column.id)) : columns;
  const visibleColumns = filteredColumns.length ? filteredColumns : columns.slice(0, 1);
  const region = useRef<HTMLDivElement | null>(null);
  const setRegion = useCallback((node: HTMLDivElement | null) => {
    region.current = node;
    if (typeof ref === 'function') ref(node);
    else if (ref) ref.current = node;
  }, [ref]);
  const compact = useCompactTable(region, responsive !== 'scroll', responsiveBreakpoint);
  const cards = compact && responsive === 'cards';
  const collapse = compact && responsive === 'collapse';
  const mobileColumns = visibleColumns.filter(column => column.mobile !== 'hidden');
  const primary = mobileColumns.find(column => column.mobile === 'primary')
    ?? mobileColumns.find(column => column.rowHeader) ?? mobileColumns[0] ?? visibleColumns[0];
  const collapsedColumns = collapse ? mobileColumns.filter(column => column !== primary && column.mobile === 'secondary') : [];
  const tableColumns = collapse ? [primary, ...mobileColumns.filter(column => column !== primary && column.mobile !== 'secondary')].filter(Boolean) : visibleColumns;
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
  const failed = error != null;
  const showStatus = failed || loading != null || !entries.length;
  const status = <div role={failed ? 'alert' : 'status'}>{error ?? loading ?? empty}</div>;
  const pageCheck = selection && <PageCheckbox label={selection.pageLabel ?? 'Select this page'} checked={all}
    mixed={!all && count > 0} disabled={!pageIds.length || selection.disabled || busy || failed}
    onChange={event => select(pageIds, event.currentTarget.checked)} />;
  function rowCheck(row: T, id: string, selectable: boolean) {
    return selection && <Checkbox label={selection.rowLabel(row)} disabled={!selectable || selection.disabled || busy}
      checked={selection.ids.has(id)} onChange={event => select([id], event.currentTarget.checked)} />;
  }
  function open(row: T, event: MouseEvent<HTMLElement>) {
    if (event.defaultPrevented || busy || !onRowClick) return;
    const target = event.target as Element;
    if (target.closest('button,a,input,textarea,select,label,details,[contenteditable],[role="button"],[role="link"],[data-rw-ignore-row-click]')) return;
    onRowClick(row);
  }
  function fields(row: T, take: readonly DataTableColumn<T>[]) {
    return <dl className="rw-data-fields">{take.map(column =>
      <div key={column.id}><dt>{column.header}</dt><dd>{column.cell(row)}</dd></div>
    )}</dl>;
  }
  function rowAction(row: T) {
    return onRowClick && <Button variant="ghost" size="xs" disabled={busy} onClick={() => onRowClick(row)}>
      {rowActionLabel?.(row) ?? 'Open details'}
    </Button>;
  }
  function sortControl(column: DataTableColumn<T>) {
    return column.sortable && onSortChange
      ? <Button size="sm" variant="quiet" disabled={busy}
          aria-pressed={cards || collapsedColumns.includes(column) ? sort?.column === column.id : undefined}
          aria-label={cards || collapsedColumns.includes(column) ? sortLabel + ': ' + column.header + (sort?.column === column.id ? ' (' + sort.direction + ')' : '') : undefined}
          onClick={() => onSortChange({
            column: column.id, direction: sort?.column === column.id && sort.direction === 'ascending' ? 'descending' : 'ascending',
          })}>{column.header}<span aria-hidden="true">{sort?.column === column.id ? sort.direction === 'ascending' ? ' ↑' : ' ↓' : ' ↕'}</span></Button>
      : column.header;
  }
  const cardSort = mobileColumns.filter(column => column.sortable);
  return <div {...props} ref={setRegion} className={classes('rw-data-table', className)}
    data-responsive={cards ? 'cards' : collapse ? 'collapse' : 'scroll'}
    aria-busy={busy || undefined} role="region" aria-label={props['aria-label'] ?? caption} tabIndex={props.tabIndex ?? 0}>
    {cards ? <>
      {(pageCheck || (cardSort.length > 0 && onSortChange)) && <div className="rw-data-card-tools">
        {pageCheck}
        {onSortChange && cardSort.length > 0 && <div role="group" aria-label={sortLabel}>{cardSort.map(column => <span key={column.id}>{sortControl(column)}</span>)}</div>}
      </div>}
      {showStatus ? status : <ul className="rw-data-cards" role="list">
        {entries.map(({ row, id, selectable }) => <li key={id} data-selected={selection?.ids.has(id) || undefined}
          data-clickable={Boolean(onRowClick) || undefined} onClick={onRowClick ? event => open(row, event) : undefined}>
          {renderCard
            ? renderCard(row, fields(row, mobileColumns))
            : <>{primary && <div className="rw-data-card-primary">{primary.cell(row)}</div>}
              {fields(row, mobileColumns.filter(column => column !== primary))}</>}
          <div className="rw-data-card-tools">{rowCheck(row, id, selectable)}{rowAction(row)}{cardActions?.(row)}</div>
        </li>)}
      </ul>}
    </> : <>
      {onSortChange && collapsedColumns.some(column => column.sortable) && <div className="rw-data-card-tools" role="group" aria-label={sortLabel}>
        {collapsedColumns.filter(column => column.sortable).map(column => <span key={column.id}>{sortControl(column)}</span>)}
      </div>}
      <table>
        <caption className="rw-sr-only">{caption}</caption>
        <thead><tr>
          {selection && <th scope="col" className="rw-data-table-check">{pageCheck}</th>}
          {tableColumns.map(column => <th key={column.id} scope="col" aria-sort={sort?.column === column.id ? sort.direction : undefined}>{sortControl(column)}</th>)}
        </tr></thead>
        <tbody>{showStatus
          ? <tr><td colSpan={Math.max(1, tableColumns.length + (selection ? 1 : 0))}>{status}</td></tr>
          : entries.map(({ row, id, selectable }) => <tr key={id} data-selected={selection?.ids.has(id) || undefined}
            data-clickable={Boolean(onRowClick) || undefined} onClick={onRowClick ? event => open(row, event) : undefined}>
            {selection && <td className="rw-data-table-check">{rowCheck(row, id, selectable)}</td>}
            {tableColumns.map(column => {
              const cell = <>{column.cell(row)}{column === primary && <>
                {rowAction(row)}
                {collapsedColumns.length > 0 && <details><summary>{moreLabel}</summary>{fields(row, collapsedColumns)}</details>}
              </>}</>;
              return column.rowHeader ? <th key={column.id} scope="row">{cell}</th> : <td key={column.id}>{cell}</td>;
            })}
          </tr>)}</tbody>
      </table>
    </>}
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

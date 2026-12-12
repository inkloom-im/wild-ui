'use client';

import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { flushSync } from 'react-dom';

type VirtualRowsProps = {
  entries: readonly { id: string; expanded: boolean }[];
  columnCount: number;
  compact: boolean;
  renderRow: (index: number) => ReactNode;
  onRangeChange?: (start: number, end: number) => void;
};

const useLayout = typeof window === 'undefined' ? useEffect : useLayoutEffect;
const overscan = 6;
const Row = memo(function Row({ index, render }: { index: number; render: VirtualRowsProps['renderRow'] }) {
  return render(index);
});

// Offsets include the detail panel belonging to each data row. Only rebuild on layout/data changes.
function rowAt(offsets: Float64Array, position: number) {
  let lo = 0;
  let hi = offsets.length - 1;
  while (lo + 1 < hi) {
    const mid = (lo + hi) >>> 1;
    if (offsets[mid] <= position) lo = mid;
    else hi = mid;
  }
  return lo;
}

export function VirtualRows({ entries, columnCount, compact, renderRow, onRangeChange }: VirtualRowsProps) {
  const body = useRef<HTMLTableSectionElement>(null);
  const [scrollTop, setScrollTop] = useState(0);
  const [height, setHeight] = useState(360);
  const [rowHeight, setRowHeight] = useState(compact ? 34 : 56);
  const [details, setDetails] = useState(() => new Map<string, number>());
  const [editing, setEditing] = useState<string>();
  const offsets = useMemo(() => {
    const result = new Float64Array(entries.length + 1);
    entries.forEach(({ id, expanded }, i) => {
      result[i + 1] = result[i] + rowHeight + (expanded ? details.get(id) ?? rowHeight : 0);
    });
    return result;
  }, [entries, rowHeight, details]);

  const start = Math.max(0, rowAt(offsets, scrollTop) - overscan);
  const end = Math.min(entries.length, rowAt(offsets, scrollTop + height) + 1 + overscan);
  const editor = useMemo(() => editing === undefined ? -1 : entries.findIndex(entry => entry.id === editing), [editing, entries]);
  const previous = useRef(offsets);
  const bounds = useRef({ top: 0, bottom: 0 });
  useLayout(() => {
    bounds.current = { top: offsets[start], bottom: offsets[end] - height };
    const before = previous.current;
    previous.current = offsets;
    if (before === offsets || before.length !== offsets.length || !scrollTop) return;
    // Changing density or measuring a panel above the viewport must not move the reading position.
    const anchor = rowAt(before, scrollTop);
    const within = (scrollTop - before[anchor]) / (before[anchor + 1] - before[anchor]);
    const next = offsets[anchor] + within * (offsets[anchor + 1] - offsets[anchor]);
    if (Math.abs(next - scrollTop) >= 0.5) {
      const viewport = body.current!.parentElement!.parentElement!;
      viewport.scrollTop = next;
      setScrollTop(viewport.scrollTop);
    }
  }, [offsets, start, end, height, scrollTop]);

  useLayout(() => {
    const section = body.current!;
    const viewport = section.parentElement!.parentElement!;
    function scroll() {
      const next = viewport.scrollTop;
      // Only force an immediate commit when a fast jump outruns the mounted buffer.
      if (next < bounds.current.top || next > bounds.current.bottom) flushSync(() => setScrollTop(next));
      else setScrollTop(next);
    }
    function measure() {
      setHeight(viewport.clientHeight);
      const measured = section.querySelector('tr[data-row-id]')!.getBoundingClientRect().height;
      if (measured > 0) setRowHeight(measured);
      setScrollTop(viewport.scrollTop);
    }
    measure();
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure);
    observer?.observe(viewport);
    observer?.observe(section.querySelector('tr[data-row-id]')!);
    viewport.addEventListener('scroll', scroll, { passive: true });
    return () => {
      observer?.disconnect();
      viewport.removeEventListener('scroll', scroll);
    };
  }, [compact, entries]);

  useLayout(() => {
    const panels = body.current!.querySelectorAll<HTMLTableRowElement>('tr[data-detail-id]');
    if (!panels.length) return;
    function measure() {
      const heights = Array.from(panels, panel => [panel.dataset.detailId!, panel.getBoundingClientRect().height] as const);
      setDetails(previous => {
        let next = previous;
        for (const [id, size] of heights) {
          if (!size || previous.get(id) === size) continue;
          if (next === previous) next = new Map(previous);
          next.set(id, size);
        }
        return next;
      });
    }
    measure();
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure);
    panels.forEach(panel => observer?.observe(panel));
    return () => observer?.disconnect();
  }, [entries, start, end, editor]);
  const rangeCallback = useRef(onRangeChange);
  useLayout(() => { rangeCallback.current = onRangeChange; }, [onRangeChange]);
  useEffect(() => { rangeCallback.current?.(start, end); }, [start, end]);

  const rows: ReactNode[] = [];
  let cursor = 0;
  function gap(until: number) {
    if (until <= cursor) return;
    rows.push(<tr key={`gap-${cursor}`} aria-hidden="true" className="rw-table-spacer">
      <td colSpan={columnCount} style={{ height: offsets[until] - offsets[cursor] }} />
    </tr>);
  }
  function add(index: number) {
    gap(index);
    rows.push(<Row key={`row-${entries[index].id}`} index={index} render={renderRow} />);
    cursor = index + 1;
  }
  // Keep a focused editor mounted so scrolling alone never commits or discards its draft.
  if (editor >= 0 && editor < start) add(editor);
  for (let i = start; i < end; i++) add(i);
  if (editor >= end) add(editor);
  gap(entries.length);
  return <tbody ref={body} onFocusCapture={event => {
    if (event.target.matches('.rw-cell-input')) setEditing(event.target.closest('tr')?.dataset.rowId);
  }} onBlurCapture={event => {
    if (event.target.matches('.rw-cell-input')) setEditing(undefined);
  }}>{rows}</tbody>;
}

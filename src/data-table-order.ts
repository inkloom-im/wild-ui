'use client';

import { useEffect, useRef, useState, type MouseEvent, type PointerEvent } from 'react';

type Column = { id: string; pinned?: 'left' | 'right' };
export type ColumnOrderProps = {
  columnOrder?: readonly string[];
  onColumnOrderChange?: (order: readonly string[]) => void;
};

// Keep pinned groups in schema order. Append new columns and ignore stale or duplicate IDs.
export function orderedTableColumns<T extends Column>(columns: readonly T[], order?: readonly string[]) {
  const remaining = new Map(columns.filter(column => !column.pinned).map(column => [column.id, column]));
  const result = columns.filter(column => column.pinned === 'left');
  for (const id of order ?? []) {
    const column = remaining.get(id);
    if (column) result.push(column);
    remaining.delete(id);
  }
  return result.concat([...remaining.values()], columns.filter(column => column.pinned === 'right'));
}

export function useColumnMove(columns: readonly Column[], onChange: ColumnOrderProps['onColumnOrderChange'], vertical: boolean) {
  const movable = columns.filter(column => !column.pinned).map(column => column.id);
  const drag = useRef<{ pointer: number; start: number; active: boolean } | null>(null);
  const suppressClick = useRef(false);
  const [preview, setPreview] = useState<{ source: string; target?: string }>();

  function cancel() {
    drag.current = null;
    setPreview(undefined);
  }
  const dragging = Boolean(preview);
  useEffect(() => {
    if (!dragging) return;
    function onEscape(event: KeyboardEvent) {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      event.stopPropagation();
      cancel();
    }
    window.addEventListener('keydown', onEscape, true);
    return () => window.removeEventListener('keydown', onEscape, true);
  }, [dragging]);

  function move(source: string, target: string) {
    const from = movable.indexOf(source);
    const to = movable.indexOf(target);
    if (from < 0 || to < 0 || from === to) return;
    const next = [...movable];
    next.splice(from, 1);
    next.splice(to, 0, source);
    onChange?.(next);
  }

  function item(column: Column) {
    if (!onChange || column.pinned || movable.length < 2) return {};
    const drop = preview?.target === column.id && preview.source !== column.id;
    return {
      'data-move-column': column.id,
      'data-moving': preview?.source === column.id || undefined,
      'data-drop': drop ? (movable.indexOf(preview.source) < movable.indexOf(column.id) ? 'after' : 'before') : undefined,
    };
  }
  function handle(column: Column) {
    if (!onChange || column.pinned || movable.length < 2) return;
    function target(event: PointerEvent<HTMLElement>) {
      const element = event.currentTarget;
      const list = element.closest('[data-move-column]')?.parentElement;
      if (!list) return;
      if (vertical) {
        const bounds = list.getBoundingClientRect();
        if (event.clientY < bounds.top + 16) list.scrollTop -= 12;
        if (event.clientY > bounds.bottom - 16) list.scrollTop += 12;
      }
      const hit = element.ownerDocument.elementFromPoint(event.clientX, event.clientY)?.closest<HTMLElement>('[data-move-column]');
      if (hit?.parentElement === list) return hit.dataset.moveColumn;
    }
    return {
      onPointerDown(event: PointerEvent<HTMLElement>) {
        if (event.button !== 0 || !event.isPrimary || event.defaultPrevented) return;
        suppressClick.current = false;
        (event.target as Element).setPointerCapture(event.pointerId);
        drag.current = { pointer: event.pointerId, start: vertical ? event.clientY : event.clientX, active: false };
      },
      onPointerMove(event: PointerEvent<HTMLElement>) {
        const current = drag.current;
        if (current?.pointer !== event.pointerId) return;
        if (!current.active && Math.abs((vertical ? event.clientY : event.clientX) - current.start) < 5) return;
        current.active = true;
        suppressClick.current = true;
        const id = target(event);
        if (preview?.source !== column.id || preview.target !== id) setPreview({ source: column.id, target: id });
      },
      onPointerUp(event: PointerEvent<HTMLElement>) {
        if (drag.current?.pointer !== event.pointerId) return;
        const id = drag.current.active && target(event);
        if (id) move(column.id, id);
        cancel();
      },
      onLostPointerCapture(event: PointerEvent<HTMLElement>) {
        if (drag.current?.pointer === event.pointerId) cancel();
      },
      onClickCapture(event: MouseEvent<HTMLElement>) {
        if (suppressClick.current && event.detail) {
          event.preventDefault();
          event.stopPropagation();
        }
      },
    };
  }
  return { item, handle, move, movable };
}

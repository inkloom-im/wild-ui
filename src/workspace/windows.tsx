'use client';
import { useEffect, useState, useMemo, useRef, type ReactNode } from 'react';
export function axis(count: number, size: (i: number) => number) {
  const offsets = new Float64Array(count + 1);
  for (let i = 0; i < count; i++) {
    const n = size(i);
    offsets[i + 1] = offsets[i] + (Number.isFinite(n) ? Math.max(1, n) : 48);
  }
  function find(pos: number) {
    let l = 0,
      r = count;
    while (l < r) {
      const mid = (l + r) >> 1;
      if (offsets[mid + 1] <= pos) l = mid + 1;
      else r = mid;
    }
    return Math.min(count - 1, l);
  }
  function visible(start: number, length: number, frozen = 0) {
    const ids = new Set<number>();
    for (let i = 0; i < Math.min(frozen, count); i++) ids.add(i);
    const end = Math.min(count, find(start + length) + 3);
    for (let i = Math.max(0, find(start) - 2); i < end; i++) ids.add(i);
    return Array.from(ids);
  }
  return { offsets, total: offsets[count], find, visible };
}
export function useViewport() {
  const ref = useRef<HTMLDivElement>(null);
  const [area, set] = useState({ x: 0, y: 0, w: 860, h: 440 });
  useEffect(() => {
    const el = ref.current!;
    const sync = () =>
      set({ x: el.scrollLeft, y: el.scrollTop, w: el.clientWidth, h: el.clientHeight });
    const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(sync) : undefined;
    sync();
    ro?.observe(el);
    el.addEventListener('scroll', sync, { passive: true });
    return () => {
      ro?.disconnect();
      el.removeEventListener('scroll', sync);
    };
  }, []);
  return { ref, ...area };
}
/** Variable height message window. ResizeObserver keeps the reading position stable. */
export function VirtualThread<T extends { id: string }>({
  messages,
  render,
  label,
  focusId,
  height = 440,
}: {
  messages: readonly T[];
  render: (item: T) => ReactNode;
  label: string;
  focusId?: string;
  height?: number;
}) {
  const { ref, y, h, w } = useViewport(),
    sizes = useRef(new Map<string, number>()),
    bottom = useRef(true);
  const [revision, bump] = useState(0);
  const rows = useMemo(
    () => axis(messages.length, i => sizes.current.get(messages[i].id) ?? 112),
    [messages, revision],
  );
  const indices = rows.visible(y, h);
  useEffect(() => {
    sizes.current.clear();
    bump(n => n + 1);
  }, [w]);
  useEffect(() => {
    const el = ref.current!;
    if (!focusId) {
      bottom.current = true;
      el.scrollTop = el.scrollHeight;
      return;
    }
    const i = messages.findIndex(m => m.id === focusId);
    if (i >= 0) {
      bottom.current = false;
      el.scrollTop = rows.offsets[i];
    }
  }, [focusId]);
  useEffect(() => {
    const el = ref.current!;
    if (bottom.current) el.scrollTop = el.scrollHeight;
    if (typeof ResizeObserver !== 'function') return;
    const ro = new ResizeObserver(entries => {
      let dirty = false,
        delta = 0;
      for (const { target } of entries) {
        const i = Number((target as HTMLElement).dataset.index),
          key = messages[i]?.id;
        if (!key) continue;
        const size = Math.max(1, Math.ceil(target.getBoundingClientRect().height));
        const change = size - (sizes.current.get(key) ?? 112);
        if (change) {
          dirty = true;
          sizes.current.set(key, size);
          if (rows.offsets[i + 1] <= el.scrollTop) delta += change;
        }
      }
      if (dirty) {
        if (delta && !bottom.current) el.scrollTop += delta;
        bump(n => n + 1);
      }
    });
    el.querySelectorAll('[data-index]').forEach(el => ro.observe(el));
    return () => ro.disconnect();
  }, [indices.join(','), rows]);
  return (
    <div
      ref={ref}
      className="rw-thread-window"
      role="region"
      aria-label={label}
      tabIndex={0}
      style={{ height, overflow: 'auto', overflowAnchor: 'none' }}
      onScroll={e => {
        const el = e.currentTarget;
        bottom.current = el.scrollHeight - el.clientHeight - el.scrollTop < 16;
      }}
    >
      <div style={{ height: rows.total, position: 'relative' }}>
        {indices.map(i => (
          <article
            key={messages[i].id}
            data-index={i}
            style={{
              position: 'absolute',
              insetInline: 0,
              top: rows.offsets[i],
              display: 'flow-root',
            }}
          >
            {render(messages[i])}
          </article>
        ))}
      </div>
    </div>
  );
}

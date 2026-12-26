'use client';
import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { Sheet } from '../dialog.js';
import { Button } from '../button.js';
import { useLocale } from '../locale.js';
import { WildIcon } from './design.js';

type SheetProps = { open: boolean; onOpenChange: (open: boolean) => void; title: string };
type Choice = { id: string; label: string };
type Choices = { items: Choice[]; value: string; onChange: (id: string) => void };
/** Modal bottom drawer with a dedicated drag area. Focus and Escape are managed by Sheet. */
export function BottomSheet({
  open,
  onOpenChange,
  title,
  children,
}: SheetProps & { children: ReactNode }) {
  const start = useRef<number | undefined>(undefined),
    [dy, move] = useState(0);
  const en = useLocale() === 'en-US';
  return (
    <Sheet.Root open={open} onOpenChange={onOpenChange}>
      <Sheet.Content side="bottom" className="rw-mobile rw-bottom" aria-describedby={undefined}>
        <div
          style={{ transform: dy ? 'translateY(' + dy + 'px)' : undefined }}
          className="rw-pro-stack"
        >
          <div
            className="rw-handle"
            onPointerDown={e => {
              if (!e.isPrimary || e.button !== 0) return;
              start.current = e.clientY;
              e.currentTarget.setPointerCapture(e.pointerId);
            }}
            onPointerMove={e => {
              if (start.current != null && e.isPrimary)
                move(Math.max(0, e.clientY - start.current));
            }}
            onLostPointerCapture={() => {
              start.current = undefined;
              move(0);
            }}
            onPointerUp={e => {
              if (e.isPrimary && start.current != null && e.clientY - start.current > 72)
                onOpenChange(false);
            }}
          >
            <WildIcon name="drag" />
          </div>
          <Sheet.Title>{title}</Sheet.Title>
          {children}
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {en ? 'Close' : '关闭'}
          </Button>
        </div>
      </Sheet.Content>
    </Sheet.Root>
  );
}
/** Choose a single action and dismiss the modal. */
export function ActionSheet({
  items,
  onSelect,
  ...props
}: SheetProps & { items: Choice[]; onSelect: (id: string) => void }) {
  return (
    <BottomSheet {...props}>
      {items.map(i => (
        <Button
          key={i.id}
          variant="secondary"
          onClick={() => {
            props.onOpenChange(false);
            onSelect(i.id);
          }}
        >
          {i.label}
        </Button>
      ))}
    </BottomSheet>
  );
}
/** Safe-area aware navigation with a current-page indicator. */
export function TabBar({ items, value, onChange, label }: Choices & { label: string }) {
  return (
    <nav className="rw-mobile rw-tabbar" aria-label={label}>
      {items.map(i => (
        <Button
          key={i.id}
          aria-current={value === i.id ? 'page' : undefined}
          variant={value === i.id ? 'primary' : 'quiet'}
          onClick={() => onChange(i.id)}
        >
          {i.label}
        </Button>
      ))}
    </nav>
  );
}
/** Reveal secondary actions with a horizontal swipe or explicit button. */
export function SwipeActions({ children, actions }: { children: ReactNode; actions: ReactNode }) {
  const [shown, toggle] = useState(false),
    x = useRef<number | null>(null);
  const en = useLocale() === 'en-US';
  return (
    <div
      className="rw-mobile"
      style={{ touchAction: 'pan-y' }}
      onPointerDown={e => {
        if (
          !e.isPrimary ||
          e.button !== 0 ||
          (e.target as Element).closest('button,a,input,select,textarea')
        )
          return;
        x.current = e.clientX;
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerCancel={() => (x.current = null)}
      onPointerUp={e => {
        if (e.isPrimary && x.current !== null && Math.abs(x.current - e.clientX) > 45)
          toggle(e.clientX < x.current);
        x.current = null;
      }}
    >
      <div className="rw-pro-row">
        <div style={{ flex: '1 1 9rem' }}>{children}</div>
        <Button variant="outline" aria-expanded={shown} onClick={() => toggle(!shown)}>
          {en ? 'Actions' : '操作'}
        </Button>
      </div>
      {shown && <div className="rw-pro-row rw-arrive">{actions}</div>}
    </div>
  );
}
function useRequest(run: () => Promise<void>) {
  const [state, set] = useState(''),
    lock = useRef(false);
  const start = async () => {
    if (lock.current) return;
    lock.current = true;
    set('busy');
    try {
      await run();
      set('');
    } catch {
      set('error');
    } finally {
      lock.current = false;
    }
  };
  return { state, start };
}
/** Pull from the top edge of a scroll region to refresh. */
export function PullToRefresh({
  children,
  onRefresh,
}: {
  children: ReactNode;
  onRefresh: () => Promise<void>;
}) {
  const { state, start } = useRequest(onRefresh),
    origin = useRef<number | null>(null);
  const en = useLocale() === 'en-US';
  const [amount, set] = useState(0);
  return (
    <div
      className="rw-mobile rw-pull"
      onTouchStart={e => {
        origin.current =
          e.currentTarget.scrollTop <= 0 && e.touches.length === 1 ? e.touches[0].clientY : null;
      }}
      onTouchMove={e => {
        if (e.touches.length !== 1 || e.currentTarget.scrollTop > 0) origin.current = null;
        set(
          origin.current == null
            ? 0
            : Math.max(0, Math.min(80, e.touches[0].clientY - origin.current)),
        );
      }}
      onTouchEnd={() => {
        if (amount >= 72) void start();
        set(0);
        origin.current = null;
      }}
      onTouchCancel={() => {
        set(0);
        origin.current = null;
      }}
    >
      <div style={{ paddingTop: amount / 2 }}>
        <Button variant="quiet" loading={state === 'busy'} onClick={start}>
          {state === 'error'
            ? en
              ? 'Retry'
              : '重试'
            : amount >= 72
              ? en
                ? 'Release'
                : '松开刷新'
              : en
                ? 'Refresh'
                : '刷新'}
        </Button>
      </div>
      {children}
    </div>
  );
}
/** Observe a sentinel once per page. A failed request requires a manual retry. */
export function InfiniteScroll({
  count,
  hasMore,
  load,
}: {
  count: number;
  hasMore: boolean;
  load: () => Promise<void>;
}) {
  const { state, start } = useRequest(load),
    ref = useRef<HTMLDivElement>(null),
    last = useRef<number | undefined>(undefined);
  const en = useLocale() === 'en-US';
  useEffect(() => {
    if (!ref.current || !hasMore || state || !window.IntersectionObserver || last.current === count)
      return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && last.current !== count) {
        last.current = count;
        void start();
      }
    });
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [count, hasMore, state]);
  return (
    <div ref={ref} className="rw-mobile">
      {hasMore ? (
        <Button loading={state === 'busy'} variant="outline" onClick={start}>
          {state === 'error' ? (en ? 'Retry' : '重试') : en ? 'Load more' : '加载更多'}
        </Button>
      ) : (
        <small>{en ? 'End of list' : '已到底'}</small>
      )}
    </div>
  );
}
type PickerColumn = Choices & { label: string; name?: string; form?: string };
function Wheel({ label, items, value, onChange, name, form }: PickerColumn) {
  const id = useId(),
    rail = useRef<HTMLDivElement>(null);
  const index = Math.max(
    0,
    items.findIndex(item => item.id === value),
  );
  const current = useRef(index),
    target = useRef<number | undefined>(undefined);
  current.current = index;
  const height = () => rail.current?.firstElementChild?.getBoundingClientRect().height || 44;
  function center() {
    const view = rail.current,
      top = current.current * height();
    if (view && Math.abs(view.scrollTop - top) > 0.5) view.scrollTop = target.current = top;
  }
  function choose(next: number) {
    const item = items[Math.max(0, Math.min(items.length - 1, next))];
    if (item && item.id !== value) onChange(item.id);
  }
  useLayoutEffect(center, [index, items.length]);
  useEffect(() => {
    const view = rail.current!;
    let timer: number, frame: number;
    const settle = () => {
      const top = view.scrollTop,
        expected = target.current;
      target.current = undefined;
      if (expected !== undefined && Math.abs(top - expected) <= 0.5) return;
      const next = Math.round(top / height());
      if (next !== current.current) {
        choose(next);
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(center);
      }
    };
    const event = 'onscrollend' in window ? 'scrollend' : 'scroll';
    const listener =
      event === 'scrollend'
        ? settle
        : () => {
            clearTimeout(timer);
            timer = window.setTimeout(settle, 160);
          };
    view.addEventListener(event, listener);
    return () => {
      view.removeEventListener(event, listener);
      clearTimeout(timer);
      cancelAnimationFrame(frame);
    };
  }, [index, items, onChange, value]);
  return (
    <div className="rw-picker-column">
      <span id={id}>{label}</span>
      <div
        ref={rail}
        className="rw-picker-wheel"
        role="listbox"
        tabIndex={items.length ? 0 : -1}
        aria-labelledby={id}
        aria-disabled={!items.length || undefined}
        aria-activedescendant={items.length ? id + '-' + index : undefined}
        onKeyDown={e => {
          const next =
            e.key === 'ArrowDown'
              ? index + 1
              : e.key === 'ArrowUp'
                ? index - 1
                : e.key === 'Home'
                  ? 0
                  : e.key === 'End'
                    ? items.length - 1
                    : e.key === 'PageDown'
                      ? index + 3
                      : e.key === 'PageUp'
                        ? index - 3
                        : undefined;
          if (next !== undefined) {
            e.preventDefault();
            choose(next);
          }
        }}
      >
        {items.map((item, i) => (
          <div
            role="option"
            id={id + '-' + i}
            key={item.id}
            aria-selected={i === index}
            className="rw-picker-option"
            onClick={() => {
              rail.current?.focus({ preventScroll: true });
              choose(i);
            }}
          >
            {item.label}
          </div>
        ))}
      </div>
      {name && <input type="hidden" name={name} form={form} value={items[index]?.id ?? ''} />}
    </div>
  );
}
/** Controlled scrollable columns for dates, times or arbitrary ordered values. */
export function MobilePicker({ columns }: { columns: PickerColumn[] }) {
  return (
    <div className="rw-mobile rw-picker">
      {columns.map(column => (
        <Wheel key={column.label} {...column} />
      ))}
    </div>
  );
}
/** Sticky primary action positioned inside its nearest scrolling region. */
export function FloatingActionButton({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children?: ReactNode;
}) {
  return (
    <Button aria-label={label} className="rw-fab" onClick={onClick}>
      {children ?? <WildIcon name="add" size={24} />}
    </Button>
  );
}
/** Pinch or use controls to zoom. Use a single finger to pan the enlarged preview. */
export function ImageViewer({ images }: { images: { src: string; alt: string }[] }) {
  const [index, select] = useState(0),
    [scale, zoom] = useState(1),
    [offset, pan] = useState([0, 0]);
  const points = useRef(new Map<number, [number, number]>()).current;
  const en = useLocale() === 'en-US';
  const change = (v: number) => {
    zoom(Math.min(5, Math.max(1, v)));
    if (v <= 1) pan([0, 0]);
  };
  const distance = () => {
    const [a, b] = [...points.values()];
    return Math.hypot(a[0] - b[0], a[1] - b[1]);
  };
  const current = images[index] ?? images[0];
  if (!current) return null;
  return (
    <div className="rw-mobile rw-pro-stack">
      <div
        className="rw-image-zone"
        onPointerDown={e => {
          e.currentTarget.setPointerCapture(e.pointerId);
          points.set(e.pointerId, [e.clientX, e.clientY]);
        }}
        onLostPointerCapture={e => points.delete(e.pointerId)}
        onPointerMove={e => {
          const old = points.get(e.pointerId);
          if (!old) return;
          const a = points.size === 2 ? distance() : 0;
          points.set(e.pointerId, [e.clientX, e.clientY]);
          if (a) change((scale * distance()) / a);
          else if (points.size === 1 && scale > 1) {
            const el = e.currentTarget;
            const clamp = (v: number, w: number) =>
              Math.sign(v) * Math.min(Math.abs(v), (w * (scale - 1)) / 2);
            pan([
              clamp(offset[0] + e.clientX - old[0], el.clientWidth),
              clamp(offset[1] + e.clientY - old[1], el.clientHeight),
            ]);
          }
        }}
      >
        <img
          draggable={false}
          alt={current.alt}
          src={current.src}
          style={{
            transform: 'translate(' + offset[0] + 'px,' + offset[1] + 'px) scale(' + scale + ')',
          }}
        />
      </div>
      <div className="rw-pro-row">
        <Button
          variant="outline"
          aria-label={en ? 'Zoom out' : '缩小'}
          disabled={scale <= 1}
          onClick={() => change(scale - 0.5)}
        >
          −
        </Button>
        <Button
          variant="outline"
          aria-label={en ? 'Reset zoom' : '重置缩放'}
          onClick={() => change(1)}
        >
          {Math.round(scale * 100)}%
        </Button>
        <Button
          variant="outline"
          aria-label={en ? 'Zoom in' : '放大'}
          disabled={scale >= 5}
          onClick={() => change(scale + 0.5)}
        >
          +
        </Button>
        {images.length > 1 && (
          <Button
            onClick={() => {
              select((index + 1) % images.length);
              change(1);
            }}
          >
            {en ? 'Next' : '下一张'}
          </Button>
        )}
      </div>
    </div>
  );
}
/** Keyed compact list with host-defined cards and actions. */
export function MobileDataList<T extends { id: string }>({
  items,
  render,
  label,
}: {
  items: T[];
  render: (item: T) => ReactNode;
  label: string;
}) {
  return (
    <ul className="rw-mobile rw-pro-stack rw-list-cards" aria-label={label}>
      {items.map(i => (
        <li className="rw-suite-panel" key={i.id}>
          {render(i)}
        </li>
      ))}
    </ul>
  );
}

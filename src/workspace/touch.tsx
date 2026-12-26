'use client';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Button } from '../button.js';
import { Dialog } from '../dialog.js';
import { useLocale } from '../locale.js';

/** Context actions with touch hold, right click, keyboard access and movement cancellation. */
export function LongPressMenu({
  label,
  items,
  onSelect,
  children,
}: {
  label: string;
  children?: ReactNode;
  items: { id: string; label: string }[];
  onSelect: (id: string) => void;
}) {
  const [open, show] = useState(false),
    en = useLocale() === 'en-US';
  const hold = useRef<{ x: number; y: number; timer: number } | null>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  function cancel() {
    if (hold.current) window.clearTimeout(hold.current.timer);
    hold.current = null;
  }
  useEffect(() => cancel, []);
  return (
    <div
      onContextMenu={e => {
        e.preventDefault();
        cancel();
        show(true);
      }}
      onPointerDown={e => {
        cancel();
        if (!e.isPrimary || e.button !== 0 || e.pointerType === 'mouse') return;
        hold.current = {
          x: e.clientX,
          y: e.clientY,
          timer: window.setTimeout(() => {
            cancel();
            show(true);
          }, 550),
        };
      }}
      onPointerMove={e => {
        const p = hold.current;
        if (p && Math.hypot(e.clientX - p.x, e.clientY - p.y) > 9) cancel();
      }}
      onPointerUp={cancel}
      onPointerLeave={cancel}
      onPointerCancel={cancel}
    >
      {children}
      <Button
        variant="outline"
        ref={trigger}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => show(true)}
      >
        {label}
      </Button>
      <Dialog.Root open={open} onOpenChange={show}>
        <Dialog.Content finalFocus={trigger}>
          <Dialog.Title>{label}</Dialog.Title>
          <Dialog.Description>{en ? 'Choose an action' : '选择操作'}</Dialog.Description>
          <div className="rw-pro-stack">
            {items.map(x => (
              <Button
                key={x.id}
                variant="outline"
                onClick={() => {
                  show(false);
                  onSelect(x.id);
                }}
              >
                {x.label}
              </Button>
            ))}
          </div>
        </Dialog.Content>
      </Dialog.Root>
    </div>
  );
}
/** Follow the visual viewport when the mobile keyboard resizes the visible area. */
export function KeyboardViewport({ children }: { children: ReactNode }) {
  const el = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return;
    function sync() {
      const v = window.visualViewport,
        root = el.current;
      if (!v || !root || v.scale > 1.1) return;
      root.style.setProperty('--rw-visible', v.height + 'px');
      const focus = document.activeElement;
      if (
        focus instanceof HTMLElement &&
        root.contains(focus) &&
        focus.getBoundingClientRect().bottom > v.offsetTop + v.height
      )
        focus.scrollIntoView?.({ block: 'nearest' });
    }
    sync();
    viewport.addEventListener('resize', sync);
    return () => viewport.removeEventListener('resize', sync);
  }, []);
  return (
    <div ref={el} className="rw-keyboard">
      {children}
    </div>
  );
}

'use client';

import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { Button } from './button.js';
import { classes } from './theme.js';

export interface MessageScrollerProps {
  children: ReactNode;
  label?: string;
  latestLabel?: string;
  /** Pixel distance within which new content should stay pinned to the end. */
  endThreshold?: number;
  className?: string;
}

export function MessageScroller({
  children, label = '对话记录', latestLabel = '回到最新消息', endThreshold = 24, className,
}: MessageScrollerProps) {
  const id = useId();
  const viewport = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const following = useRef(true);
  const [showLatest, setShowLatest] = useState(false);
  const threshold = Number.isFinite(endThreshold) ? Math.max(1, endThreshold) : 24;

  useEffect(() => {
    const pane = viewport.current;
    const body = content.current;
    if (!pane || !body) return;

    function alignEnd() {
      if (pane && following.current) pane.scrollTop = pane.scrollHeight;
    }
    alignEnd();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(alignEnd);
    observer.observe(pane);
    observer.observe(body);
    return () => observer.disconnect();
  }, []);

  return <div className={classes('rw-message-scroller', className)}>
    <div id={id} ref={viewport} tabIndex={0} role="region" aria-label={label} className="rw-message-viewport"
      onScroll={event => {
        const pane = event.currentTarget;
        const atEnd = pane.scrollHeight - pane.scrollTop - pane.clientHeight <= threshold;
        following.current = atEnd;
        setShowLatest(!atEnd);
      }}>
      <div ref={content} className="rw-message-stream">{children}</div>
    </div>
    <div className="rw-message-scroller-controls">
      {showLatest && <Button size="sm" variant="secondary" aria-controls={id} onClick={() => {
        const pane = viewport.current;
        if (!pane) return;
        following.current = true;
        pane.scrollTop = pane.scrollHeight;
        pane.focus({preventScroll:true});
        setShowLatest(false);
      }}>{latestLabel}</Button>}
    </div>
  </div>;
}

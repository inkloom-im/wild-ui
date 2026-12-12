'use client';
import { useEffect, useState, type RefObject } from 'react';

export function useCompactTable(target: RefObject<HTMLDivElement | null>, enabled: boolean, breakpoint: number) {
  const [compact, setCompact] = useState(false);
  useEffect(() => {
    const element = target.current;
    if (!element || !enabled) { setCompact(false); return; }
    const update = () => {
      const width = element.getBoundingClientRect().width;
      if (width > 0) setCompact(width <= breakpoint);
    };
    update();
    const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(update) : undefined;
    observer?.observe(element);
    if (!observer) window.addEventListener('resize', update);
    return () => { observer?.disconnect(); window.removeEventListener('resize', update); };
  }, [target, enabled, breakpoint]);
  return enabled && compact;
}

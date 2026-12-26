import type { ComponentPropsWithoutRef } from 'react';
import { classes } from './classes.js';

export interface SkeletonProps extends Omit<ComponentPropsWithoutRef<'span'>, 'children'> {
  variant?: 'bar' | 'text' | 'card' | 'table' | 'list' | 'chart';
  animation?: 'sweep' | 'none';
  /** Text lines (default 3). */
  lines?: number;
  /** List items or table body rows (default 4). */
  rows?: number;
  /** Equal-width columns for a standalone table (default 4). */
  columns?: number;
}

function count(value: number, fallback: number, max: number) {
  return Number.isFinite(value) ? Math.min(max, Math.max(1, Math.floor(value))) : fallback;
}

// DataTable keeps its own header and cell geometry, including pinned columns.
export function skeletonCellWidth(row: number, column: number) {
  return `${55 + (row * 17 + column * 23) % 38}%`;
}

const heights = [35, 52, 42, 68, 54, 74, 88, 62, 72, 46, 57, 78];

function Bars() {
  return <span className="rw-skeleton-bars">
    {heights.map((height, i) => <span key={i} className="rw-skeleton-piece" style={{ height: height + '%' }} />)}
  </span>;
}

function template({ variant, lines = 3, rows = 4, columns = 4 }: SkeletonProps) {
  switch (variant) {
    case 'text':
      return Array.from({ length: count(lines, 3, 100) }, (_, i) => <span key={i} className="rw-skeleton-piece" />);
    case 'card':
      return <>
        <span className="rw-skeleton-piece rw-skeleton-title" />
        <span className="rw-skeleton-piece rw-skeleton-value" />
        <Bars />
      </>;
    case 'list':
      return Array.from({ length: count(rows, 4, 100) }, (_, i) =>
        <span key={i} className="rw-skeleton-item">
          <span className="rw-skeleton-piece rw-skeleton-avatar" />
          <span className="rw-skeleton-piece" />
          <span className="rw-skeleton-piece" />
        </span>);
    case 'table': {
      const size = count(columns, 4, 24);
      return Array.from({ length: count(rows, 4, 100) + 1 }, (_, row) =>
        <span key={row} className="rw-skeleton-row" style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }}>
          {Array.from({ length: size }, (_, column) =>
            <span key={column} className="rw-skeleton-piece"
              style={{ inlineSize: row === 0 ? '55%' : skeletonCellWidth(row - 1, column) }} />)}
        </span>);
    }
    case 'chart':
      return <>
        <span className="rw-skeleton-legend">
          <span className="rw-skeleton-piece" /><span className="rw-skeleton-piece" /><span className="rw-skeleton-piece" />
        </span>
        <Bars />
        <span className="rw-skeleton-axis" />
      </>;
  }
}

export function Skeleton({ variant = 'bar', animation = 'sweep', lines, rows, columns, className, ...props }: SkeletonProps) {
  return <span {...props} aria-hidden="true" data-animation={animation} data-variant={variant}
    className={classes('rw-skeleton', className)}>
    {template({ variant, lines, rows, columns })}
  </span>;
}

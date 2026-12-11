import { forwardRef, type ComponentPropsWithoutRef } from 'react';
import { Button } from './button.js';
import { classes } from './theme.js';

export type PaginationLabels = {
  navigation: string;
  previous: string;
  next: string;
  page: (page: number) => string;
  summary: (page: number, pageCount: number) => string;
};
const defaults: PaginationLabels = {
  navigation: 'Pagination',
  previous: 'Previous',
  next: 'Next',
  page: page => `Page ${page}`,
  summary: (page, count) => `Page ${page} of ${count}`,
};

export type PaginationProps = Omit<ComponentPropsWithoutRef<'nav'>, 'children' | 'onChange'> & {
  page: number;
  pageCount: number;
  onPageChange: (page: number) => void;
  labels?: Partial<PaginationLabels>;
  disabled?: boolean;
};

function getPages(page: number, count: number) {
  if (count < 8) return Array.from({ length: count }, (_, i) => i + 1);
  if (page < 5) return [1, 2, 3, 4, 5, 'after', count] as const;
  if (page > count - 4) return [1, 'before', count - 4, count - 3, count - 2, count - 1, count] as const;
  return [1, 'before', page - 1, page, page + 1, 'after', count] as const;
}

export const Pagination = forwardRef<HTMLElement, PaginationProps>(function Pagination({
  page, pageCount, onPageChange, labels: overrides, disabled = false, className, ...props
}, ref) {
  const count = Number.isSafeInteger(pageCount) ? pageCount : 0;
  if (count < 2) return null;
  const current = Number.isFinite(page) ? Math.min(count, Math.max(1, Math.trunc(page))) : 1;
  const labels = { ...defaults, ...overrides };
  const busy = disabled || props['aria-busy'] === true || props['aria-busy'] === 'true';

  function request(target: number) {
    if (!busy && target !== current && target >= 1 && target <= count) onPageChange(target);
  }

  return <nav aria-label={labels.navigation} {...props} ref={ref} className={classes('rw-pagination', className)}>
    <Button variant="secondary" size="sm" disabled={busy || current === 1} onClick={() => request(current - 1)}>{labels.previous}</Button>
    <ul className="rw-pagination-pages">
      {getPages(current, count).map(item => typeof item === 'number'
        ? <li key={item} data-current={item === current || undefined}>
            <Button size="sm" variant={item === current ? 'primary' : 'secondary'}
              aria-label={labels.page(item)} aria-current={item === current ? 'page' : undefined}
              disabled={busy} onClick={() => request(item)}>{item}</Button>
          </li>
        : <li key={item} aria-hidden="true" className="rw-pagination-gap">…</li>)}
    </ul>
    <Button variant="secondary" size="sm" disabled={busy || current === count} onClick={() => request(current + 1)}>{labels.next}</Button>
    <span className="rw-pagination-summary" aria-live="polite">{labels.summary(current, count)}</span>
  </nav>;
});

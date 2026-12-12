import { afterEach, expect, it } from 'vitest';
import { cleanup, render } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { Skeleton } from '../src';

afterEach(cleanup);

it('keeps the original single bar and forwards styling without exposing decorative content', () => {
  const { container } = render(<Skeleton className="sample" style={{ width: '70%' }} />);
  const bar = container.querySelector<HTMLElement>('.rw-skeleton.sample')!;
  expect(bar.style.width).toBe('70%');
  expect(bar.dataset.animation).toBe('sweep');
  expect(bar.getAttribute('aria-hidden')).toBe('true');
  expect(bar.childElementCount).toBe(0);
});

it('renders predictable text, table and list sizes without forwarding layout props to the DOM', () => {
  const { container, rerender } = render(<Skeleton variant="text" lines={2.8} animation="none" />);
  expect(container.querySelectorAll('.rw-skeleton-piece')).toHaveLength(2);
  expect(container.firstElementChild?.getAttribute('data-animation')).toBe('none');
  expect(container.firstElementChild?.hasAttribute('lines')).toBe(false);
  rerender(<Skeleton variant="table" rows={2} columns={3} />);
  const rows = container.querySelectorAll('.rw-skeleton-row');
  expect(rows).toHaveLength(3);
  for (const row of rows) expect(row.childElementCount).toBe(3);
  expect(container.querySelector('[columns], [rows], table, [role]')).toBeNull();
  rerender(<Skeleton variant="list" rows={3} />);
  expect(container.querySelectorAll('.rw-skeleton-avatar')).toHaveLength(3);
});

it('bounds invalid counts and produces deterministic server markup', () => {
  const { container, rerender } = render(<Skeleton variant="table" rows={0} columns={1e8} />);
  expect(container.querySelectorAll('.rw-skeleton-piece')).toHaveLength(2 * 24);
  rerender(<Skeleton variant="text" lines={Infinity} />);
  expect(container.querySelectorAll('.rw-skeleton-piece')).toHaveLength(3);
  for (const variant of ['text', 'card', 'table', 'list', 'chart'] as const) {
    const markup = renderToString(<Skeleton variant={variant} />);
    expect(markup).toContain('aria-hidden="true"');
    expect(markup).toBe(renderToString(<Skeleton variant={variant} />));
  }
});

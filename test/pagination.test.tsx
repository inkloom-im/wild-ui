import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Pagination } from '../src';

afterEach(cleanup);

it('uses controlled page state, exposes current page and bounds, and supports keyboard navigation', async () => {
  const onPageChange = vi.fn();
  const user = userEvent.setup();
  const { rerender } = render(<Pagination page={1} pageCount={12} onPageChange={onPageChange} />);
  expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Previous' }).disabled).toBe(true);
  expect(screen.getByRole('button', { name: 'Page 1' }).getAttribute('aria-current')).toBe('page');
  const next = screen.getByRole('button', { name: 'Next' });
  next.focus();
  await user.keyboard('{Enter}');
  expect(onPageChange).toHaveBeenCalledExactlyOnceWith(2);
  expect(screen.getByRole('button', { name: 'Page 1' }).getAttribute('aria-current')).toBe('page');
  rerender(<Pagination page={12} pageCount={12} onPageChange={onPageChange} />);
  expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Next' }).disabled).toBe(true);
  expect(screen.getByRole('button', { name: 'Page 12' }).getAttribute('aria-current')).toBe('page');
});

it('handles large counts, shrinking results, busy controls, and empty pages', async () => {
  const onPageChange = vi.fn();
  const { rerender } = render(<Pagination page={42} pageCount={1000000} onPageChange={onPageChange} aria-busy />);
  expect(screen.getAllByRole('button')).toHaveLength(7);
  await userEvent.click(screen.getByRole('button', { name: 'Next' }));
  expect(onPageChange).not.toHaveBeenCalled();
  rerender(<Pagination page={42} pageCount={3} onPageChange={onPageChange} />);
  expect(screen.getByRole('button', { name: 'Page 3' }).getAttribute('aria-current')).toBe('page');
  expect(onPageChange).not.toHaveBeenCalled();
  rerender(<Pagination page={1} pageCount={0} onPageChange={onPageChange} />);
  expect(screen.queryByRole('navigation')).toBeNull();
});

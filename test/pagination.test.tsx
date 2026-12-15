import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Pagination } from '../src';

afterEach(cleanup);

it('derives page counts and proposes a size and page that retain the first visible record', async () => {
  const user = userEvent.setup();
  const onPageSizeChange = vi.fn(), onPageChange = vi.fn();
  const props = { total: 237, page: 6, pageSize: 20, onPageSizeChange, onPageChange, showQuickJumper: true };
  const { rerender } = render(<Pagination {...props} pageSizeOptions={[0, 50, 50, 100, -2, 1.5]}/>);
  expect(screen.getByText('237 items')).toBeTruthy();
  expect(screen.getByText('Page 6 of 12')).toBeTruthy();
  await user.click(screen.getByRole('combobox', { name: 'Items per page' }));
  expect(await screen.findAllByRole('option')).toHaveLength(3);
  expect(screen.getByRole('option', { name: '20', selected: true })).toBeTruthy();
  expect(screen.getByRole('option', { name: '100', selected: false })).toBeTruthy();
  await user.click(screen.getByRole('option', { name: '50' }));
  expect(onPageSizeChange).toHaveBeenCalledExactlyOnceWith(50, 3);
  expect(onPageChange).not.toHaveBeenCalled();
  rerender(<Pagination {...props} page={3} pageSize={50}/>);
  expect(screen.getByText('Page 3 of 5')).toBeTruthy();
  rerender(<Pagination {...props} total={3}/>);
  expect(screen.getByText('Page 1 of 1')).toBeTruthy();
  expect(screen.getByRole('combobox')).toBeTruthy();
  expect(screen.queryByRole('textbox')).toBeNull();
  rerender(<Pagination {...props} total={0}/>);
  expect(screen.getByText('0 items')).toBeTruthy();
  expect(screen.queryByRole('button')).toBeNull();
  await user.click(screen.getByRole('combobox'));
  await user.click(await screen.findByRole('option', { name: '100' }));
  expect(onPageSizeChange).toHaveBeenLastCalledWith(100, 1);
});

it('rejects invalid jumps, clears with Escape and respects controlled and busy states', async () => {
  const user = userEvent.setup();
  const onPageChange = vi.fn(), onPageSizeChange = vi.fn();
  const props = { total: 237, page: 1, pageSize: 20, onPageChange, onPageSizeChange, showQuickJumper: true };
  const { rerender } = render(<Pagination {...props}/>);
  const input = screen.getByRole<HTMLInputElement>('textbox', { name: 'Page number' });
  for (const invalid of ['', '0', '-1', '3.5', '1e1', '13']) {
    await user.clear(input);
    await user.type(input, invalid + '{Enter}');
    expect(screen.getByRole('alert').textContent).toContain('1 to 12');
    expect(input.getAttribute('aria-invalid')).toBe('true');
  }
  await user.keyboard('{Escape}');
  expect(input.value).toBe('');
  expect(screen.queryByRole('alert')).toBeNull();
  expect(onPageChange).not.toHaveBeenCalled();
  await user.type(input, '1{Enter}');
  expect(onPageChange).not.toHaveBeenCalled();
  await user.type(input, '12');
  await user.click(screen.getByRole('button', { name: 'Go' }));
  expect(onPageChange).toHaveBeenCalledExactlyOnceWith(12);
  expect(input.value).toBe('');
  rerender(<Pagination {...props} aria-busy="true"/>);
  expect(input.disabled).toBe(true);
  expect(screen.getByRole<HTMLButtonElement>('combobox').disabled).toBe(true);
  expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Go' }).disabled).toBe(true);
});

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

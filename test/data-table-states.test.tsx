import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { DataTable, type DataTableProps } from '../src';

afterEach(cleanup);

const props: DataTableProps<string> = {
  caption: 'Services', getRowId: row => row, rows: ['Atlas'],
  columns: [{ id: 'model', header: 'Model', cell: row => row }],
};

it('supports boolean and custom loading without mounting data cells or reporting skeleton rows', () => {
  const cell = vi.fn((row: string) => row);
  const table = { ...props, columns: [{ ...props.columns[0], cell }] };
  const { rerender, container } = render(<DataTable {...table} loading skeletonRows={3} virtualized />);
  expect(screen.getByRole('region').getAttribute('aria-busy')).toBe('true');
  expect(screen.getByRole('status').textContent).toBe('Loading…');
  expect(container.querySelectorAll('.rw-skeleton')).toHaveLength(3);
  expect(screen.getAllByRole('row')).toHaveLength(1);
  expect(cell).not.toHaveBeenCalled();
  rerender(<DataTable {...table} loading={<span>Refreshing</span>} />);
  expect(screen.getByRole('status').textContent).toBe('Refreshing');
  expect(container.querySelectorAll('.rw-skeleton')).toHaveLength(0);
  rerender(<DataTable {...table} loading={false} error={false} />);
  expect(screen.getByRole('cell').textContent).toBe('Atlas');
  expect(screen.getByRole('region').hasAttribute('aria-busy')).toBe(false);
});

it('reserves filter clearing for no matches and retry for an error, with focus returned to the table', async () => {
  const clear = vi.fn();
  const retry = vi.fn();
  const table = { ...props, rows: [], onClearFilters: clear, onRetry: retry, empty: 'No services', noMatch: 'No matches' };
  const { rerender } = render(<DataTable {...table} />);
  expect(screen.getByRole('status').textContent).toBe('No services');
  expect(screen.queryByRole('button')).toBeNull();
  rerender(<DataTable {...table} filtered />);
  expect(screen.getByRole('status').textContent).toBe('No matches');
  await userEvent.click(screen.getByRole('button', { name: 'Clear filters' }));
  expect(clear).toHaveBeenCalledOnce();
  expect(document.activeElement).toBe(screen.getByRole('region'));
  rerender(<DataTable {...table} filtered error="Offline" />);
  expect(screen.getByRole('alert').textContent).toBe('Offline');
  expect(screen.queryByRole('status')).toBeNull();
  await userEvent.click(screen.getByRole('button', { name: 'Retry' }));
  expect(retry).toHaveBeenCalledOnce();
  expect(clear).toHaveBeenCalledOnce();
});

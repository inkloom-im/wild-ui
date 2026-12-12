import { afterEach, expect, it, vi } from 'vitest';
import { act, cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { DataTable, type DataTableProps } from '../src';

afterEach(cleanup);

const props: DataTableProps<{ id: string; count: number }> = {
  caption: 'Services', rows: [{ id: 'atlas', count: 12 }], getRowId: row => row.id,
  columns: [{ id: 'limit', header: 'Limit', editable: true, accessorKey: 'count', cell: row => <code>{row.count} req</code> }],
};

it('edits raw data and sends one commit per change, including Enter followed by blur', async () => {
  const user = userEvent.setup();
  let resolve!: () => void;
  const saved = new Promise<void>(done => { resolve = done; });
  const commit = vi.fn(() => saved);
  const { rerender } = render(<DataTable {...props} onCellCommit={commit} />);
  const cell = screen.getByRole('cell');
  await user.dblClick(screen.getByText('12 req'));
  expect(screen.getByRole<HTMLInputElement>('textbox').value).toBe('12');
  await user.keyboard('42{Enter}');
  expect(commit).toHaveBeenCalledExactlyOnceWith('atlas', 'limit', '42');
  expect(cell.getAttribute('aria-busy')).toBe('true');
  await user.dblClick(cell);
  expect(screen.queryByRole('textbox')).toBeNull();
  await act(async () => resolve());
  rerender(<DataTable {...props} rows={[{ id: 'atlas', count: 42 }]} onCellCommit={commit} />);
  expect(cell.textContent).toBe('42 req');
  await user.dblClick(cell);
  await user.keyboard('88{Escape}');
  await user.dblClick(cell);
  await user.tab();
  expect(commit).toHaveBeenCalledTimes(1);
  expect(cell.textContent).toBe('42 req');
});

it('leaves cells read-only without a commit handler and while the table is busy', async () => {
  const { rerender } = render(<DataTable {...props} />);
  await userEvent.dblClick(screen.getByRole('cell'));
  expect(screen.queryByRole('textbox')).toBeNull();
  rerender(<DataTable {...props} aria-busy onCellCommit={vi.fn()} />);
  await userEvent.dblClick(screen.getByRole('cell'));
  expect(screen.queryByRole('textbox')).toBeNull();
  expect(screen.queryByRole('button')).toBeNull();
});

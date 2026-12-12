import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { DataTable } from '../src';

afterEach(cleanup);

it('only renders the buffered window and does not rescan the dataset when scrolling', () => {
  const rows = Array.from({ length: 10_000 }, (_, i) => String(i + 1));
  const getRowId = vi.fn((row: string) => row);
  const cell = vi.fn((row: string) => row);
  const range = vi.fn();
  render(<DataTable caption="Services" virtualized density="compact" rows={rows} getRowId={getRowId}
    onVirtualRangeChange={range} columns={[{ id: 'name', header: 'Name', cell }]} />);
  const viewport = screen.getByRole('region');
  expect(cell.mock.calls.length).toBeLessThan(40);
  expect(screen.queryByText('5001')).toBeNull();
  getRowId.mockClear();
  cell.mockClear();
  fireEvent.scroll(viewport, { target: { scrollTop: 5000 * 34 } });
  expect(getRowId).not.toHaveBeenCalled();
  expect(cell.mock.calls.length).toBeLessThan(40);
  expect(screen.getByText('5001').closest('tr')?.getAttribute('aria-rowindex')).toBe('5002');
  expect(screen.queryByText('1')).toBeNull();
  const [start, end] = range.mock.lastCall!;
  expect(start).toBeLessThanOrEqual(5000);
  expect(end).toBeGreaterThan(5000);
  expect(end - start).toBe(screen.getAllByRole('cell').length);
});

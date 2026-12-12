import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { DateRangePicker } from '../src';
import { resolvePreset, validDay } from '../src/date-range';

afterEach(cleanup);
const now = new Date('2024-02-29T16:25:00Z');
const zone = 'Asia/Shanghai';

it('distinguishes calendar days from elapsed hours across midnight, month and year boundaries', () => {
  expect(resolvePreset('1h', now, zone)).toEqual({ start: '2024-02-29T23:25', end: '2024-03-01T00:25', preset: '1h' });
  expect(resolvePreset('24h', now, zone).start).toBe('2024-02-29T00:25');
  expect(resolvePreset('today', now, 'UTC').start).toBe('2024-02-29T00:00');
  expect(resolvePreset('yesterday', now, zone).end).toBe('2024-02-29T23:59');
  expect(resolvePreset('7d', now, zone).start).toBe('2024-02-24T00:00');
  expect(resolvePreset('30d', now, zone).start).toBe('2024-02-01T00:00');
  expect(resolvePreset('month', now, zone).start).toBe('2024-03-01T00:00');
  expect(resolvePreset('previousMonth', now, zone).end).toBe('2024-02-29T23:59');
  expect(resolvePreset('previousMonth', new Date('2026-01-05'), zone).start).toBe('2025-12-01T00:00');
  expect(validDay('2023-02-29')).toBe(false);
  expect(validDay('2024-02-29')).toBe(true);
  expect(validDay('2024-13-01')).toBe(false);
  expect(validDay('0000-01-01')).toBe(false);
});

it('keeps shortcuts as drafts until committed and allows a reverse calendar selection', async () => {
  const user = userEvent.setup();
  const change = vi.fn();
  render(<DateRangePicker label="部署时间" now={now} value={null} timeZone={zone} onValueChange={change}/>);
  await user.click(screen.getByRole('button', { name: /部署时间/ }));
  const panel = within(await screen.findByRole('dialog'));
  await user.click(panel.getByText('近 7 天'));
  expect(change).not.toHaveBeenCalled();
  expect(panel.getAllByRole('grid')).toHaveLength(2);
  await user.click(panel.getByRole('button', { name: /2024年3月2日/ }));
  await user.click(panel.getByText('应用'));
  expect(panel.getByRole('alert').textContent).toContain('结束日期');
  expect(change).not.toHaveBeenCalled();
  await user.click(panel.getByRole('button', { name: /2024年2月29日/ }));
  await user.click(panel.getByText('应用'));
  expect(change).toHaveBeenCalledWith({ start: '2024-02-29T00:00', end: '2024-03-02T23:59' });
});

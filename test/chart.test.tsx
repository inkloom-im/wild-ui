import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Chart, Sparkline, StatCard } from '../src';

afterEach(cleanup);

const series = [{ id: 'a', label: 'A' }, { id: 'b', label: 'B' }];
const data = [
  { id: '1', label: 'Morning', values: { b: 3, a: 5 } },
  { id: '2', label: 'Evening', values: { a: 2, b: 1 } },
];
const props = { label: 'Requests', series, data };

it('stacks named series above each other and expands max for the sum', () => {
  const { container } = render(<Chart {...props} type="stacked-bar" max={6}/>);
  const bars = container.querySelectorAll('g rect');
  expect(bars).toHaveLength(4);
  expect(bars[0].getAttribute('height')).toBe('90');
  expect(bars[1].getAttribute('height')).toBe('54');
  expect(bars[1].getAttribute('y')).toBe('0');
  expect(container.querySelector('.rw-plot-legend')?.textContent).toContain('A 7');
});

it('skips incomplete points together and handles empty, single and zero readings', () => {
  const { container, rerender } = render(<Chart {...props} type="area" data={[
    { id: 'bad', label: 'invalid', values: { a: NaN, b: -3 } },
    { id: 'missing', label: 'incomplete', values: { a: 1 } },
    { id: 'zero', label: 'Zero', values: { a: 0, b: 0 } },
  ]}/>);
  expect(screen.getByRole('slider').getAttribute('aria-valuetext')).toBe('Zero，A 0，B 0');
  expect(container.innerHTML).not.toMatch(/NaN|Infinity/);
  expect(container.querySelectorAll('.rw-plot-dot')).toHaveLength(2);
  rerender(<Chart {...props} type="line" data={[]} empty="No results"/>);
  expect(screen.getByText('No results')).toBeTruthy();
  expect(screen.queryByRole('slider')).toBeNull();
});

it('formats readings, clamps the focused point as the series shrinks and dismisses the tooltip', async () => {
  const user = userEvent.setup();
  const { rerender } = render(<Chart {...props} type="line" formatValue={n => n.toFixed(1)} unit="ms"/>);
  await user.tab();
  expect(screen.getByRole('slider').getAttribute('aria-valuetext')).toContain('Evening，A 2.0ms');
  await user.keyboard('{ArrowLeft}');
  expect(screen.getByRole('tooltip').textContent).toContain('Morning');
  await user.keyboard('{End}');
  rerender(<Chart {...props} type="line" data={data.slice(0, 1)}/>);
  expect(screen.getByRole('slider').getAttribute('aria-valuenow')).toBe('0');
  await user.keyboard('{Escape}');
  expect(screen.queryByRole('tooltip')).toBeNull();
});

it('uses non-interactive cards by default and disables drilldown while loading', async () => {
  const user = userEvent.setup(), onClick = vi.fn();
  const card = { label: 'Count', value: 123, change: -1, trend: [7, 7, 7] };
  const { rerender, container } = render(<StatCard {...card}/>);
  expect(screen.queryByRole('button')).toBeNull();
  expect(screen.getByText('-1%')).toBeTruthy();
  expect(container.querySelector('polyline')?.getAttribute('points')).toBe('0,16 50,16 100,16');
  rerender(<StatCard {...card} onClick={onClick} loading/>);
  await user.click(screen.getByRole('button'));
  expect(onClick).not.toHaveBeenCalled();
  expect(screen.queryByText('123')).toBeNull();
  rerender(<StatCard {...card} onClick={onClick} pressed/>);
  await user.click(screen.getByRole('button', { pressed: true }));
  expect(onClick).toHaveBeenCalledOnce();
  rerender(<Sparkline values={[1]} label="Trend"/>);
  expect(screen.getByRole('img', { name: 'Trend' })).toBeTruthy();
});

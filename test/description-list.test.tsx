import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import userEvent from '@testing-library/user-event';
import { DescriptionList } from '../src';

afterEach(() => { cleanup(); vi.restoreAllMocks(); });

it('renders a semantic definition list and keeps masked values out of server HTML', () => {
  const html = renderToString(<DescriptionList columns={3} items={[
    { label: 'Token', value: 'demo-hidden-value', sensitive: true, copyable: true },
    { label: 'Count', value: 0 },
    { label: 'Region', value: null },
    { label: 'Mode', value: <b>Local</b> },
  ]} />);
  expect(html).not.toContain('demo-hidden-value');
  expect(html).toContain('<dt>Count</dt><dd>0</dd>');
  expect(html).toContain('<dt>Region</dt><dd>—</dd>');
  expect(html).toContain('<dt>Mode</dt><dd><b>Local</b></dd>');
});

it('copies the full text without revealing it and re-masks a replaced value', async () => {
  const user = userEvent.setup();
  const view = (value: string) => <DescriptionList items={[{ label: 'Key', value, sensitive: true, copyable: true }]} />;
  const { container, rerender } = render(view('demo-one'));
  await user.click(screen.getByRole('button', { name: '复制原文 Key' }));
  expect(await navigator.clipboard.readText()).toBe('demo-one');
  expect(screen.getByRole('status').textContent).toBe('已复制');
  expect(container.innerHTML).not.toContain('demo-one');
  await user.click(screen.getByRole('button', { name: '显示 Key' }));
  expect(container.textContent).toContain('demo-one');
  rerender(view('demo-two'));
  expect(container.innerHTML).not.toContain('demo-two');
  expect(screen.getByRole('status').textContent).toBe('');
  expect(screen.getByRole('button', { name: '显示 Key' })).toBeTruthy();
});

it('previews Unicode text, copies the original and toggles only long fields', async () => {
  const user = userEvent.setup();
  render(<DescriptionList items={[
    { label: '说明', value: '甲🌱乙丙', collapseAfter: 2, copyable: true },
    { label: '短文', value: '甲乙', collapseAfter: 2 },
  ]} />);
  expect(screen.getByText('甲🌱…')).toBeTruthy();
  expect(screen.getAllByRole('button', { name: /展开/ })).toHaveLength(1);
  await user.click(screen.getByRole('button', { name: '复制 说明' }));
  expect(await navigator.clipboard.readText()).toBe('甲🌱乙丙');
  const expand = screen.getByRole('button', { name: '展开 说明' });
  await user.click(expand);
  expect(expand.getAttribute('aria-expanded')).toBe('true');
  expect(document.getElementById(expand.getAttribute('aria-controls')!)?.textContent).toBe('甲🌱乙丙');
  await user.click(expand);
  expect(screen.getByText('甲🌱…')).toBeTruthy();
});

it('announces clipboard failure and allows retry with custom labels', async () => {
  const user = userEvent.setup();
  vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValueOnce(new Error('Denied'));
  render(<DescriptionList labels={{ copy: 'Copy', copied: 'Copied', copyError: 'Copy failed' }}
    items={[{ label: 'ID', value: 'model-1', copyable: true }]} />);
  const button = screen.getByRole('button', { name: 'Copy ID' });
  await user.click(button);
  expect(screen.getByRole('status').textContent).toBe('Copy failed');
  await user.click(button);
  expect(screen.getByRole('status').textContent).toBe('Copied');
});

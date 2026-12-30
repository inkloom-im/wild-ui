import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { renderToStaticMarkup } from 'react-dom/server';
import { useState } from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { Dialog, DropdownMenu, Segmented, Slider, Theme, type GraffitiSpray } from '../src';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

it('emits graffiti and spray attributes and resets them on nested Theme', () => {
  const spray: GraffitiSpray = 'cyan';
  const html = renderToStaticMarkup(
    <Theme recipe="product" graffiti spray={spray}>
      <Theme />
    </Theme>,
  );
  const root = new DOMParser().parseFromString(html, 'text/html').body.firstElementChild as HTMLElement;
  expect(root.dataset.rwRecipe).toBe('product');
  expect(root.dataset.rwGraffiti).toBe('on');
  expect(root.dataset.rwSpray).toBe('cyan');
  expect(root.hasAttribute('graffiti')).toBe(false);
  expect(root.hasAttribute('spray')).toBe(false);

  const nested = root.querySelector<HTMLElement>('[data-rw-theme]')!;
  expect(nested.dataset.rwRecipe).toBeUndefined();
  expect(nested.dataset.rwGraffiti).toBeUndefined();
  expect(nested.dataset.rwSpray).toBeUndefined();
});

it.each(['menu', 'dialog'])('portals a %s into the nearest graffiti theme', async role => {
  render(
    <Theme>
      <Theme recipe="product" graffiti spray="lime" scheme="dark">
        {role === 'menu' ? (
          <DropdownMenu.Root defaultOpen>
            <DropdownMenu.Trigger>Actions</DropdownMenu.Trigger>
            <DropdownMenu.Content>
              <DropdownMenu.Item>Spray</DropdownMenu.Item>
            </DropdownMenu.Content>
          </DropdownMenu.Root>
        ) : (
          <Dialog.Root defaultOpen>
            <Dialog.Trigger>Open</Dialog.Trigger>
            <Dialog.Content>
              <Dialog.Title>Tag wall</Dialog.Title>
              <Dialog.Close />
            </Dialog.Content>
          </Dialog.Root>
        )}
      </Theme>
    </Theme>,
  );
  const panel = await screen.findByRole(role);
  const theme = panel.closest('[data-rw-overlays]')?.parentElement;
  expect(theme?.dataset.rwGraffiti).toBe('on');
  expect(theme?.dataset.rwSpray).toBe('lime');
  expect(theme?.dataset.rwTheme).toBe('dark');
});

it('renders Segmented via SSR without warnings and switches cleanly on client click', () => {
  const errorSpy = vi.spyOn(console, 'error');
  const warnSpy = vi.spyOn(console, 'warn');
  const options = [
    { value: 'a', label: 'Alpha' },
    { value: 'b', label: 'Beta' },
    { value: 'c', label: 'Gamma' },
  ];

  const html = renderToStaticMarkup(
    <Theme recipe="product" graffiti spray="subway">
      <Segmented label="View" options={options} defaultValue="a" />
    </Theme>,
  );
  expect(errorSpy).not.toHaveBeenCalled();
  expect(warnSpy).not.toHaveBeenCalled();
  expect(html).toContain('rw-segmented-slider');
  expect(html).toContain('rw-segmented-drips');
  expect(html).not.toContain('rw-segmented-sparks');

  const onChange = vi.fn();
  const { container } = render(
    <Theme recipe="product" graffiti spray="subway">
      <Segmented label="View" options={options} defaultValue="a" onValueChange={onChange} />
    </Theme>,
  );
  expect(container.querySelector('.rw-segmented-sparks')).toBeNull();
  fireEvent.click(screen.getByLabelText('Beta'));
  expect(onChange).toHaveBeenCalledWith('b');
  expect(screen.getByLabelText<HTMLInputElement>('Beta').checked).toBe(true);
  expect(container.querySelector('.rw-segmented-sparks')).not.toBeNull();
});

it('supports controlled Segmented value switches inside graffiti Theme', () => {
  const options = [
    { value: 'one', label: 'One' },
    { value: 'two', label: 'Two' },
  ];
  function Demo() {
    const [val, setVal] = useState('one');
    return (
      <Theme recipe="product" graffiti>
        <Segmented label="Mode" options={options} value={val} onValueChange={setVal} />
      </Theme>
    );
  }
  render(<Demo />);
  expect(screen.getByLabelText<HTMLInputElement>('One').checked).toBe(true);
  fireEvent.click(screen.getByLabelText('Two'));
  expect(screen.getByLabelText<HTMLInputElement>('Two').checked).toBe(true);
});

it('renders graffiti Slider via SSR and tracks value, bubble, and drag state', () => {
  const errorSpy = vi.spyOn(console, 'error');
  const warnSpy = vi.spyOn(console, 'warn');
  const html = renderToStaticMarkup(
    <Theme recipe="product" graffiti>
      <Slider label="Size" min={12} max={32} defaultValue={18} />
    </Theme>,
  );
  expect(errorSpy).not.toHaveBeenCalled();
  expect(warnSpy).not.toHaveBeenCalled();
  expect(html).toContain('--rw-slider-pct:30%');

  const { container } = render(
    <Theme recipe="product" graffiti>
      <Slider label="Size" min={12} max={32} defaultValue={18} />
    </Theme>,
  );
  const input = screen.getByLabelText<HTMLInputElement>('Size');
  const wrap = container.querySelector<HTMLElement>('.rw-slider-wrap')!;
  const bubble = container.querySelector<HTMLElement>('.rw-slider-bubble')!;
  expect(wrap.style.getPropertyValue('--rw-slider-pct')).toBe('30%');
  expect(bubble.textContent).toBe('18');
  expect(wrap.hasAttribute('data-dragging')).toBe(false);

  fireEvent.pointerDown(input);
  expect(wrap.hasAttribute('data-dragging')).toBe(true);
  fireEvent.change(input, { target: { value: '27' } });
  expect(wrap.style.getPropertyValue('--rw-slider-pct')).toBe('75%');
  expect(bubble.textContent).toBe('27');
  fireEvent.pointerUp(input);
  expect(wrap.hasAttribute('data-dragging')).toBe(false);
  expect(bubble.querySelector('.rw-slider-burst')).not.toBeNull();
});

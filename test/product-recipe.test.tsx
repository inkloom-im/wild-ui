import { cleanup, render, screen } from '@testing-library/react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, expect, it } from 'vitest';
import { Drawer, DropdownMenu, Theme, type ThemeRecipe } from '../src';

afterEach(cleanup);

it('keeps the product recipe opt-in and its brand local to the rendered surface', () => {
  const recipe: ThemeRecipe = 'product';
  const html = renderToStaticMarkup(
    <Theme recipe={recipe} scheme="dark" density="compact"
      style={{ '--rw-product-brand': '#245548', '--rw-product-brand-ink': '#ffffff' }}>
      <Theme />
    </Theme>
  );
  const root = new DOMParser().parseFromString(html, 'text/html').body.firstElementChild as HTMLElement;
  expect(root.dataset.rwRecipe).toBe('product');
  expect(root.hasAttribute('recipe')).toBe(false);
  expect(root.dataset.rwWildness).toBe('wild');
  expect(root.style.getPropertyValue('--rw-product-brand')).toBe('#245548');
  expect(root.style.getPropertyValue('--rw-product-brand-ink')).toBe('#ffffff');
  const nested = root.querySelector<HTMLElement>('[data-rw-theme]')!;
  expect(nested.dataset.rwRecipe).toBeUndefined();
  expect(nested.style.getPropertyValue('--rw-product-brand')).toBe('');
  expect(nested.dataset.rwWildness).toBe('standard');
  expect(nested.dataset.rwTheme).toBe('light');
  expect(nested.dataset.rwDensity).toBe('compact');
});

it.each(['menu', 'dialog'])('portals a %s into the nearest product theme', async role => {
  render(<Theme><Theme recipe="product" wildness="restrained" scheme="dark">
    {role === 'menu'
      ? <DropdownMenu.Root defaultOpen>
          <DropdownMenu.Trigger>File</DropdownMenu.Trigger>
          <DropdownMenu.Content><DropdownMenu.Item>Export</DropdownMenu.Item></DropdownMenu.Content>
        </DropdownMenu.Root>
      : <Drawer.Root defaultOpen>
          <Drawer.Trigger>Open</Drawer.Trigger>
          <Drawer.Content><Drawer.Title>Details</Drawer.Title><Drawer.Close /></Drawer.Content>
        </Drawer.Root>}
  </Theme></Theme>);
  const panel = await screen.findByRole(role);
  const theme = panel.closest('[data-rw-overlays]')?.parentElement;
  expect(theme?.dataset.rwRecipe).toBe('product');
  expect(theme?.dataset.rwWildness).toBe('restrained');
  expect(theme?.dataset.rwTheme).toBe('dark');
});

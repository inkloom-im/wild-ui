import { test, expect } from '@playwright/test';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Button } from '../../src/button.js';
import { Select, TextField } from '../../src/fields.js';
import { Card } from '../../src/surfaces.js';
import { Alert } from '../../src/feedback.js';
import { Calendar } from '../../src/calendar.js';
import { DataTable } from '../../src/data-table.js';
import { Tabs } from '../../src/navigation.js';
import { Sidebar } from '../../src/sidebar.js';
import { Theme } from '../../src/theme.js';
import { contrastRatio } from '../../src/suite/design.js';

const hex = (rgb: string) => '#' + rgb.match(/\d+/g)!.map(n => Number(n).toString(16).padStart(2, '0')).join('');

for (const scheme of ['light', 'dark'] as const) {
  test(`Product ${scheme}: navigation, status and pinned rows are independent of brand paint`, async ({ page }) => {
    const markup = renderToStaticMarkup(h(Theme, { scheme, recipe: 'product',
      style: { '--rw-product-brand': '#245548', '--rw-product-brand-ink': '#fff' } },
      h(Button, null, 'Submit'),
      h(Sidebar, { label: 'Projects', activeHref: '#draft',
        groups: [{ label: 'Stories', items: [{ label: 'Draft', href: '#draft' }] }] }),
      h(Tabs, { label: 'Kind', items: [{ value: 'text', label: 'Text', content: 'Draft' }] }),
      h(Calendar, { value: '2026-12-15' }),
      h(DataTable<string>, {
        caption: 'Archive', rows: ['A', 'B'], getRowId: id => id, stickyHeader: true,
        columns: [{ id: 'id', header: 'ID', cell: id => id, pinned: 'left' },
          { id: 'name', header: 'Name', cell: id => 'Note ' + id }],
        selection: { ids: new Set(['A']), rowLabel: id => 'Select ' + id, onChange() {} }
      }),
      h(Alert, { title: 'Saved', tone: 'success' }), h(Alert, { title: 'Failed', tone: 'danger' })));
    await page.setContent('<!doctype html>' + markup);
    for (const file of ['tokens', 'styles']) await page.addStyleTag({ path: 'src/' + file + '.css' });
    const selected = scheme === 'light' ? 'rgb(229, 236, 246)' : 'rgb(41, 58, 85)';
    await expect(page.getByRole('button', { name: 'Submit' })).toHaveCSS('background-color', 'rgb(36, 85, 72)');
    const nav = page.locator('.rw-sidebar-links [aria-current=page]');
    await expect(nav).toHaveCSS('border-inline-start-width', '3px');
    await expect(nav).toHaveCSS('background-color', selected);
    for (const locator of [page.locator('.rw-tab[aria-selected=true]'), page.locator('.rw-calendar-day[data-selected]')]) {
      await expect(locator).toHaveCSS('background-color', selected);
      await expect(locator).toHaveCSS('background-image', /linear-gradient/);
      const ink = await locator.evaluate(el => getComputedStyle(el).color);
      expect(contrastRatio(hex(ink), hex(selected))).toBeGreaterThanOrEqual(4.5);
    }
    const row = page.locator('.rw-data-table tr[data-selected]');
    await expect(row.locator('[data-pinned]').last()).toHaveCSS('position', 'sticky');
    await expect(row.locator('[data-pinned]').last()).toHaveCSS('background-color', selected);
    await expect(row.locator('td').last()).toHaveCSS('background-color', selected);
    const states = await page.locator('.rw-alert').evaluateAll(nodes => nodes.map(el => {
      const css = getComputedStyle(el);
      return { edge: css.borderInlineStartColor, marker: getComputedStyle(el.querySelector('.rw-badge')!, '::before').backgroundColor };
    }));
    expect(states[0].edge).not.toBe(states[1].edge);
    for (const state of states) expect(state.edge).toBe(state.marker);
  });

  for (const touch of [true, false]) {
    test.describe(`Product recipe: ${scheme}, ${touch ? 'coarse' : 'fine'} pointer`, () => {
      test.use({ hasTouch: touch, viewport: { width: touch ? 390 : 1280, height: 800 } });
      test('reserves depth for primary actions and keeps controls readable', async ({ page }) => {
        const legacy = h(Theme, { density: 'compact' }, h(Button, null, 'Default'));
        const markup = renderToStaticMarkup(h(Theme, { scheme, recipe: 'product', density: 'compact' },
          h(Card, null, h(Button, null, 'Save'), h(Button, { variant: 'secondary' }, 'Back'),
            h(TextField, { label: 'Title' }), h(Select, { label: 'Format' }, h('option', null, 'Text'))),
          legacy));
        for (const file of ['tokens', 'styles']) await page.addStyleTag({ path: 'src/' + file + '.css' });
        await page.evaluate(html => { document.body.innerHTML = html; }, markup + renderToStaticMarkup(legacy));
        const save = page.getByRole('button', { name: 'Save' });
        await page.keyboard.press('Tab');
        await expect(save).toBeFocused();
        const control = page.locator('.rw-input').first();
        const samples = await page.locator('.rw-card, .rw-card .rw-button, .rw-input').evaluateAll(nodes =>
          nodes.map(el => {
            const cs = getComputedStyle(el);
            return { bg: cs.backgroundColor, ink: cs.color, edge: cs.borderColor, shadow: cs.boxShadow,
              height: el.getBoundingClientRect().height, focus: cs.outlineColor, outline: cs.outlineWidth };
          }));
        const [card, primary, secondary, text, select] = samples;
        expect(primary.outline).toBe('2px');
        await expect(save).toHaveCSS('outline-offset', touch ? '3px' : '4px');
        expect(hex(primary.bg)).toBe(scheme === 'light' ? '#243d61' : '#a7beea');
        expect(hex(primary.ink)).toBe(scheme === 'light' ? '#ffffff' : '#16243b');
        expect(contrastRatio(hex(primary.focus), hex(card.bg))).toBeGreaterThanOrEqual(3);
        expect(contrastRatio(hex(primary.ink), hex(primary.bg))).toBeGreaterThanOrEqual(4.5);
        expect(primary.shadow).toContain(touch ? '0px 1px' : '0px 2px');
        for (const item of [card, secondary, text, select]) expect(item.shadow).toBe('none');
        for (const item of [primary, secondary, text, select]) expect(item.height).toBe(touch ? 44 : 36);
        for (const item of [text, select]) {
          expect(contrastRatio(hex(item.edge), hex(card.bg))).toBeGreaterThanOrEqual(3);
          expect(contrastRatio(hex(item.edge), hex(item.bg))).toBeGreaterThanOrEqual(3);
        }
        await save.hover();
        await page.mouse.down();
        await expect(save).toHaveCSS('transform', 'matrix(1, 0, 0, 1, 0, ' + (touch ? 1 : 2) + ')');
        await page.mouse.up();
        await control.fill('News');
        await expect(control).toHaveValue('News');
        const defaults = await page.getByRole('button', { name: 'Default' }).evaluateAll(nodes =>
          nodes.map(el => { const cs = getComputedStyle(el); return [cs.height, cs.backgroundColor, cs.boxShadow]; }));
        expect(defaults[0]).toEqual(defaults[1]);
      });
    });
  }
}

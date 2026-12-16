import { test, expect } from '@playwright/test';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Button } from '../../src/button.js';
import { Select, TextArea, TextField } from '../../src/fields.js';
import { Card, CardTitle } from '../../src/surfaces.js';
import { Alert } from '../../src/feedback.js';
import { Calendar } from '../../src/calendar.js';
import { DataTable } from '../../src/data-table.js';
import { Tabs } from '../../src/navigation.js';
import { Sidebar } from '../../src/sidebar.js';
import { Checkbox, Switch, Segmented } from '../../src/selection.js';
import { ThemedSelect } from '../../src/themed-select.js';
import { Form } from '../../src/form.js';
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
    const selected = scheme === 'light' ? 'rgb(255, 240, 235)' : 'rgb(67, 41, 33)';
    await expect(page.getByRole('button', { name: 'Submit' })).toHaveCSS('background-color', 'rgb(36, 85, 72)');
    const nav = page.locator('.rw-sidebar-links [aria-current=page]');
    await expect(nav).toHaveCSS('border-inline-start-width', '4px');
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

  for (const [width, touch] of [[1440, false], [820, true], [390, true]] as const) {
    test.describe(`Product core controls: ${scheme} at ${width}px`, () => {
      test.use({ hasTouch: touch, viewport: { width, height: 1000 } });
      test('aligns the control baseline without site styles and preserves error/selection', async ({ page }) => {
        const markup = renderToStaticMarkup(h(Theme, { scheme, recipe: 'product' },
          h(Button, { disabled: true }, 'Disabled'),
          h(Button, null, 'Primary'),
          h(Button, { variant: 'secondary' }, 'Secondary'),
          h(Button, { size: 'icon', 'aria-label': 'Search' }, '⌕'),
          h(TextField, { label: 'Title', description: 'Give the story a unique title', error: 'Title is required' }),
          h(TextField, { label: 'Search terms', type: 'search' }),
          h(Select, { label: 'Format' }, h('option', null, 'Text')),
          h(ThemedSelect, { label: 'Length', options: [{ value: 'short', label: 'Short' }], defaultValue: 'short' }),
          h(TextArea, { label: 'Summary', rows: 3 }),
          h(Form.Field, { name: 'series', label: 'Series', error: 'Choose a sequence',
            children: control => h('input', { ...control, className: 'rw-input' }) }),
          h(Tabs, { label: 'Kinds', items: [{ value: 'main', label: 'Overview', content: 'Notes' }] }),
          h(Switch, { label: 'Pinned', defaultChecked: true }),
          h(Checkbox, { label: 'Select all', defaultChecked: true }),
          h(Segmented, { label: 'View', options: [{ value: 'grid', label: 'Grid' }, { value: 'list', label: 'List' }], defaultValue: 'grid' })));
        await page.setContent('<!doctype html>' + markup);
        for (const file of ['tokens', 'styles']) await page.addStyleTag({ path: 'src/' + file + '.css' });
        const height = touch ? 44 : 40;
        for (const item of await page.locator('.rw-button,.rw-input:not(.rw-textarea),.rw-choice,.rw-segment span').all()) {
          expect((await item.boundingBox())?.height).toBe(height);
        }
        const title = page.getByRole('textbox', { name: 'Title' });
        await expect(title).toHaveAttribute('aria-invalid', 'true');
        await expect(title).toHaveAccessibleDescription('Give the story a unique title Title is required');
        await page.keyboard.press('Tab');
        await expect(page.getByRole('button', { name: 'Primary' })).toBeFocused();
        await expect(page.getByRole('button', { name: 'Disabled' })).toHaveCSS('box-shadow', 'none');
        await title.focus();
        await expect(title).toBeFocused();
        const error = await title.evaluate(node => [getComputedStyle(node).borderColor, getComputedStyle(node).outlineColor]);
        expect(error[0]).toBe(error[1]);
        await expect(title).toHaveCSS('outline-offset', '2px');
        const series = page.getByRole('textbox', { name: 'Series' });
        await series.focus();
        await expect(series).toHaveAccessibleDescription('Choose a sequence');
        await expect(series).toHaveCSS('outline-offset', '2px');
        expect((await page.getByRole('textbox', { name: 'Summary' }).boundingBox())?.height).toBeGreaterThan(height);
        await expect(page.getByRole('combobox', { name: 'Length' })).toHaveText('Short');
        await expect(page.locator('.rw-switch-track')).toHaveCSS('width', '46px');
        await expect(page.locator('.rw-check-box')).toHaveCSS('width', '18px');
        await expect(page.getByRole('switch')).toBeChecked();
        await page.getByRole('switch').focus();
        await page.keyboard.press('Space');
        await expect(page.getByRole('switch')).not.toBeChecked();
      });
    });
  }
  for (const touch of [true, false]) {
    test.describe(`Product recipe: ${scheme}, ${touch ? 'coarse' : 'fine'} pointer`, () => {
      test.use({ hasTouch: touch, viewport: { width: touch ? 390 : 1280, height: 800 } });
      test('reserves depth for primary actions and keeps controls readable', async ({ page }) => {
        const legacy = h(Theme, { density: 'compact' }, h(Button, null, 'Default'));
        const markup = renderToStaticMarkup(h(Theme, { scheme, recipe: 'product', density: 'compact' },
          h(Card, { id: 'outer' }, h(CardTitle, null, 'Collection'), h(Button, null, 'Save'), h(Button, { variant: 'secondary' }, 'Back'),
            h(TextField, { label: 'Title' }), h(Select, { label: 'Format' }, h('option', null, 'Text')),
            h(TextArea, { label: 'Manuscript' }), h(Card, { id: 'inset' }, 'Supporting detail')),
          legacy));
        for (const file of ['tokens', 'styles']) await page.addStyleTag({ path: 'src/' + file + '.css' });
        await page.evaluate(html => { document.body.innerHTML = html; }, markup + renderToStaticMarkup(legacy));
        const save = page.getByRole('button', { name: 'Save' });
        await page.keyboard.press('Tab');
        await expect(save).toBeFocused();
        const control = page.locator('.rw-input').first();
        const samples = await page.locator('#outer, #outer .rw-button, .rw-input:not(.rw-textarea)').evaluateAll(nodes =>
          nodes.map(el => {
            const cs = getComputedStyle(el);
            return { bg: cs.backgroundColor, ink: cs.color, edge: cs.borderColor, shadow: cs.boxShadow, stroke: cs.borderTopWidth, radius: cs.borderTopLeftRadius,
              height: el.getBoundingClientRect().height, focus: cs.outlineColor, outline: cs.outlineWidth };
          }));
        const [card, primary, secondary, text, select] = samples;
        expect(primary.outline).toBe('2px');
        await expect(save).toHaveCSS('outline-offset', '4px');
        expect(hex(primary.bg)).toBe(scheme === 'light' ? '#ff5a36' : '#ff815f');
        expect(hex(primary.ink)).toBe(scheme === 'light' ? '#111111' : '#17110f');
        expect(contrastRatio(hex(primary.focus), hex(card.bg))).toBeGreaterThanOrEqual(3);
        expect(contrastRatio(hex(primary.ink), hex(primary.bg))).toBeGreaterThanOrEqual(4.5);
        expect(primary.shadow).toMatch(touch ? / 2px 2px 0px 0px$/ : / 3px 3px 0px 0px$/);
        for (const item of [card, primary, secondary, text, select]) {
          expect(item.stroke).toBe('2px');
          expect(item.radius).toBe('2px');
        }
        expect(card.shadow).toBe('none');
        expect(secondary.shadow).toMatch(/ 1px 1px 0px 0px$/);
        await expect(page.locator('#inset')).toHaveCSS('border-top-width', '1px');
        await expect(page.getByRole('heading', { name: 'Collection' })).toHaveCSS('font-weight', '900');
        await expect(page.getByRole('textbox', { name: 'Manuscript' })).toHaveCSS('box-shadow', 'none');
        for (const item of [text, select]) expect(item.shadow).toBe('none');
        for (const item of [primary, secondary, text, select]) expect(item.height).toBe(touch ? 44 : 36);
        for (const item of [text, select]) {
          expect(contrastRatio(hex(item.edge), hex(card.bg))).toBeGreaterThanOrEqual(3);
          expect(contrastRatio(hex(item.edge), hex(item.bg))).toBeGreaterThanOrEqual(3);
        }
        await save.hover();
        await page.mouse.down();
        await expect(save).toHaveCSS('transform', 'matrix(1, 0, 0, 1, ' + (touch ? '2, 2' : '3, 3') + ')');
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

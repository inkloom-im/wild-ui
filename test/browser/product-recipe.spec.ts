import { test, expect } from '@playwright/test';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Button } from '../../src/button.js';
import { Select, TextField } from '../../src/fields.js';
import { Card } from '../../src/surfaces.js';
import { Theme } from '../../src/theme.js';
import { contrastRatio } from '../../src/suite/design.js';

const hex = (rgb: string) => '#' + rgb.match(/\d+/g)!.map(n => Number(n).toString(16).padStart(2, '0')).join('');

for (const scheme of ['light', 'dark'] as const) {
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

import { expect, test } from '@playwright/test';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Button } from '../../src/button.js';
import { Form } from '../../src/form.js';
import { InputGroup, InputGroupAddon } from '../../src/input-group.js';
import { Select, TextField } from '../../src/fields.js';
import { Theme } from '../../src/theme.js';

const field = (name: string, density: 'compact' | 'comfortable', error?: string) =>
  h(Form.Field, { name, label: name, density, error, children: control => h('input', { ...control, className: 'rw-input' }) });

function fixture(scheme: 'light' | 'dark') {
  return '<!doctype html>' + renderToStaticMarkup(h(Theme, { scheme, recipe: 'product' },
    h('section', { 'data-fields': '' },
      h(Form, { onSubmit() {}, actions: () => h(Button, null, 'Save') },
        field('Title', 'comfortable'),
        field('Series', 'compact', 'Choose a sequence')),
      h(TextField, { label: 'Plain title' }),
      h(Select, { label: 'Format' }, h('option', null, 'Text')),
      h(Theme, { density: 'compact', scheme, recipe: 'product' },
        h(TextField, { label: 'Plain compact' })),
      h(InputGroup, { layout: 'inline', className: 'form-compound' },
        h('input', { className: 'rw-input', 'aria-label': 'Workspace', 'aria-invalid': 'true', 'aria-describedby': 'slug-error' }),
        h(InputGroupAddon, null, '.im')),
      h('p', { id: 'slug-error' }, 'Workspace name is missing')),
    h(Theme, { scheme, className: 'form-legacy' },
      h(Form, { onSubmit() {} }, field('Old compact title', 'compact')))));
}

for (const [width, touch] of [[1440, false], [820, true], [390, true]] as const) {
  for (const scheme of ['light', 'dark'] as const) {
    test.describe(`Product forms at ${width}px (${scheme})`, () => {
      test.use({ hasTouch: touch, viewport: { width, height: 840 } });
      test('uses actual control sizing, natural support rows and one focused outline', async ({ page }) => {
        await page.setContent(fixture(scheme));
        for (const n of ['tokens', 'styles']) await page.addStyleTag({ path: 'src/' + n + '.css' });
        const title = page.getByRole('textbox', { name: 'Title', exact: true });
        const series = page.getByRole('textbox', { name: 'Series' });
        const section = page.locator('[data-fields]');
        const form = section.locator('form');
        const normal = [title, page.getByRole('textbox', { name: 'Plain title' }), page.getByRole('combobox', { name: 'Format' }), page.getByRole('button', { name: 'Save' })];
        for (const control of normal) expect((await control.boundingBox())?.height).toBe(touch ? 44 : 40);
        for (const control of [series, page.getByRole('textbox', { name: 'Plain compact' })]) {
          await expect(control).toHaveCSS('padding-inline-start', '12px');
          expect((await control.boundingBox())?.height).toBe(touch ? 44 : 36);
        }

        const slack = await form.locator('.rw-form-field').first().evaluate(el =>
          el.getBoundingClientRect().bottom - el.querySelector('.rw-input')!.getBoundingClientRect().bottom);
        expect(slack).toBe(0);
        const labelGap = await form.locator('.rw-form-field').nth(1).evaluate(el =>
          el.querySelector('.rw-input')!.getBoundingClientRect().top - el.querySelector('label')!.getBoundingClientRect().bottom);
        expect(labelGap).toBe(8);
        await expect(form.locator('.rw-error')).toBeVisible();
        await expect(series).toHaveAccessibleDescription('Choose a sequence');

        await page.keyboard.press('Tab');
        await expect(title).toBeFocused();
        const focus = scheme === 'light' ? 'rgb(37, 96, 164)' : 'rgb(165, 211, 255)';
        await expect(title).toHaveCSS('outline-color', focus);
        await expect(title).toHaveCSS('outline-width', '2px');
        await expect(title).toHaveCSS('outline-offset', '2px');
        await expect(title).toHaveCSS('padding-inline-start', '14px');
        const clips = await title.evaluate(el => {
          const control=el.getBoundingClientRect(), section=el.closest('.rw-form-body')!.getBoundingClientRect();
          const css=getComputedStyle(el), ring=parseFloat(css.outlineWidth)+parseFloat(css.outlineOffset);
          return Math.min(control.left-section.left,section.right-control.right)-ring;
        });
        expect(clips).toBeGreaterThanOrEqual(4);
        await page.keyboard.press('Tab');
        await expect(series).toBeFocused();
        const danger = scheme === 'light' ? 'rgb(150, 62, 54)' : 'rgb(255, 173, 158)';
        await expect(series).toHaveCSS('border-top-color', danger);
        await expect(series).toHaveCSS('outline-color', danger);
        const group = section.locator('.form-compound');
        const inner = group.getByRole('textbox', { name: 'Workspace' });
        await inner.focus();
        await expect(group).toHaveCSS('outline-color', danger);
        await expect(group).toHaveCSS('outline-width', '2px');
        await expect(inner).toHaveCSS('outline-style', 'none');

        const legacy = page.getByRole('textbox', { name: 'Old compact title' });
        await legacy.focus();
        await expect(legacy).toHaveCSS('outline-offset', '-1px');
        const oldSlack = await page.locator('.form-legacy .rw-form-field').evaluate(el =>
          el.getBoundingClientRect().bottom - el.querySelector('.rw-input')!.getBoundingClientRect().bottom);
        expect(oldSlack).toBeGreaterThan(20);
      });
    });
  }
}

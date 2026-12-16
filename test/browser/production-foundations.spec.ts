import { selectChoice } from '../select-choice';
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/#/patterns/production-foundations');
  await expect(page.getByRole('heading', { name: 'Production foundations' })).toBeVisible();
});

test('retains a draft across tabs and selects a richly rendered model by keyboard', async ({ page }) => {
  const prompt = page.getByRole('textbox', { name: 'Prompt' });
  await prompt.fill('保留这份草稿');
  await expect(page.locator('#prompt-count')).toHaveText('6/160');
  await page.getByRole('tab', { name: 'Model' }).click();
  const model = page.getByRole('combobox', { name: 'Image model' });
  await model.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('option', { name: /Line Fast/ })).toContainText('$0.01');
  await page.keyboard.press('End');
  await page.keyboard.press('Enter');
  await expect(model).toContainText('Line Fast');
  await page.getByRole('tab', { name: /Prompt/ }).click();
  await expect(prompt).toHaveValue('保留这份草稿');
});

test('routes nested dialog focus back and deduplicates imperative notifications', async ({ page }) => {
  const launcher = page.getByRole('button', { name: 'Review configuration' });
  await launcher.click();
  await expect(page.getByRole('textbox', { name: 'Configuration name' })).toBeFocused();
  await page.getByRole('button', { name: 'Open second confirmation' }).click();
  await expect(page.getByRole('dialog', { name: 'Second confirmation' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: 'Open second confirmation' })).toBeFocused();
  await page.getByRole('button', { name: 'Save configuration' }).click();
  await expect(launcher).toBeFocused();
  await expect(page.getByText('Configuration saved', { exact: true })).toBeVisible();
  const notify = page.getByRole('button', { name: 'Notify' });
  await notify.click();
  await notify.click();
  await expect(page.getByText('Demo notification', { exact: true })).toHaveCount(1);
});

test('keeps selection and sort across scroll, cards and collapse', async ({ page }) => {
  const table = page.getByRole('region', { name: 'Model inventory' });
  await page.setViewportSize({ width: 1100, height: 900 });
  await expect(table).toHaveAttribute('data-responsive', 'scroll');
  await table.getByRole('checkbox', { name: 'Select Ink XL' }).press('Space');
  await table.getByRole('button', { name: 'Model', exact: true }).click();
  await expect(table.locator('tbody tr').first()).toContainText('Line Fast');
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(table).toHaveAttribute('data-responsive', 'cards');
  await expect(table.getByRole('checkbox', { name: 'Select Ink XL' })).toBeChecked();
  await expect(table.getByRole('listitem').first()).toContainText('Line Fast');
  await selectChoice(page.getByRole('combobox',{name:'Inventory layout'}),'Collapse');
  await expect(table).toHaveAttribute('data-responsive', 'collapse');
  await table.getByText('More fields').first().click();
  await expect(table.getByText('Field Lab', { exact: true })).toBeVisible();
  await expect(table.getByRole('checkbox', { name: 'Select Ink XL' })).toBeChecked();
});

test('has no form and interactive-control accessibility violations in each theme', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const scheme of ['light', 'dark']) {
    const toggle = page.getByRole('switch', { name: '暗色' });
    if (scheme === 'dark') await toggle.press('Space');
    const levels = page.getByRole('combobox', { name: '视觉强度' });
    for (const [level, wildness] of [['克制', 'restrained'], ['标准', 'standard'], ['狂野', 'wild']]) {
      await levels.click();
      await page.getByRole('option', { name: level }).click();
      await expect(page.locator('[data-rw-theme]').first()).toHaveAttribute('data-rw-theme', scheme);
      await expect(page.locator('[data-rw-theme]').first()).toHaveAttribute('data-rw-wildness', wildness);
      const results = await new AxeBuilder({ page }).include('section[aria-labelledby="production-foundations-heading"]')
        .withRules(['button-name', 'link-name', 'label', 'aria-input-field-name', 'aria-valid-attr-value', 'nested-interactive']).analyze();
      expect(results.violations).toEqual([]);
    }
  }
});

test('budget uses Wild stepper keys and leaves space around form and dialog controls', async ({ page }) => {
  const budget = page.getByLabel('Budget', { exact: true });
  const increase = page.getByRole('button', { name: 'Increase budget' });
  const decrease = page.getByRole('button', { name: 'Decrease budget' });
  await expect(budget).toHaveValue('0');
  await expect(decrease).toBeDisabled();
  await expect(budget).not.toHaveAttribute('type', 'number');
  await increase.click();
  await expect(budget).toHaveValue('1');
  await budget.press('ArrowUp');
  await expect(budget).toHaveValue('2');
  await decrease.click();
  await expect(budget).toHaveValue('1');

  const rail = page.locator('.rw-number-rail');
  const alert = page.getByRole('status').filter({ hasText: 'Drafts stay' });
  const [railBox, alertBox] = await Promise.all([rail.boundingBox(), alert.boundingBox()]);
  const gapX = alertBox!.x - (railBox!.x + railBox!.width);
  const gapY = alertBox!.y - (railBox!.y + railBox!.height);
  expect(Math.max(gapX, gapY)).toBeGreaterThanOrEqual(10);
  await page.getByRole('button', { name: 'Review configuration' }).click();
  const input = page.getByRole('textbox', { name: 'Configuration name' });
  const trigger = page.getByRole('button', { name: 'Open second confirmation' });
  await expect(input).toBeFocused();
  // Measure the settled dialog, after the entry transform has finished.
  await expect.poll(async () => {
    const [inputBox, triggerBox] = await Promise.all([input.boundingBox(), trigger.boundingBox()]);
    return triggerBox!.y - (inputBox!.y + inputBox!.height);
  }).toBeGreaterThanOrEqual(10);
});

for (const width of [1100, 390]) {
  test('three modal layers isolate backdrops, input and focus at ' + width + 'px', async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    const launcher = page.getByRole('button', { name: 'Review configuration' });
    await launcher.click();
    const name = page.getByRole('textbox', { name: 'Configuration name' });
    await name.fill('Keep this draft');
    const second = page.getByRole('button', { name: 'Open second confirmation' });
    await second.click();
    const third = page.getByRole('button', { name: 'Open final confirmation' });
    await third.click();
    const active = page.getByRole('dialog', { name: 'Final confirmation' });
    const back = active.getByRole('button', { name: 'Back to second confirmation' });
    await expect(back).toBeFocused();
    const layers = page.locator('.rw-dialog-layer');
    await expect(layers).toHaveCount(3);
    await expect(page.locator('.rw-dialog-backdrop')).toHaveCount(3);
    await expect(page.locator('.rw-dialog[data-nested-dialog-open]')).toHaveCount(2);
    const stacking = await active.evaluate(popup => {
      const topLayer = popup.closest('.rw-dialog-layer');
      const viewport = popup.parentElement;
      const box = popup.getBoundingClientRect();
      const x = Math.round(box.left + box.width / 2);
      const y = Math.round(box.top + box.height / 2);
      const stack = document.elementsFromPoint(x, y);
      return {
        front: stack[0]?.closest('.rw-dialog-layer') === topLayer && viewport?.parentElement === topLayer,
        covered: Array.from(document.querySelectorAll('.rw-dialog[data-nested-dialog-open]'))
          .every(dialog => getComputedStyle(dialog).pointerEvents === 'none'),
      };
    });
    expect(stacking).toEqual({ front: true, covered: true });
    await page.keyboard.press('Tab');
    await expect(back).toBeFocused();
    if (width === 1100) await page.mouse.click(4, 4);
    else await page.keyboard.press('Escape');
    await expect(third).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(second).toBeFocused();
    await expect(name).toHaveValue('Keep this draft');
    await page.getByRole('button', { name: 'Cancel' }).click();
    await expect(launcher).toBeFocused();
  });
}

test('keeps compact controls aligned and leaves no vacant column across desktop, iPad and phone', async ({ browser, baseURL }) => {
  for (const [width, height] of [[1440, 900], [1194, 834], [834, 1194], [390, 844], [320, 780]]) {
    const touch = width !== 1440;
    const context = await browser.newContext({ baseURL, viewport: { width, height },
      hasTouch: touch, isMobile: touch, deviceScaleFactor: touch ? 2 : 1 });
    try {
      const page = await context.newPage();
      await page.addInitScript(dark => localStorage.setItem('wild-docs:theme', dark ? 'dark' : 'light'),
        width === 1194 || width === 390);
      await page.goto('/#/patterns/production-foundations');
      const content = page.getByRole('heading', { name: 'Production foundations', exact: true });
      await expect(content).toBeVisible();
      const budget = await page.locator('.docs-production-budget .rw-number-rail').boundingBox();
      const tabs = await page.getByRole('tablist', { name: 'Configuration' }).boundingBox();
      const layout = page.getByRole('combobox', { name: 'Inventory layout' });
      await expect(layout).toBeVisible();
      const mode = await layout.boundingBox();
      expect(budget!.width).toBeLessThanOrEqual(256);
      expect(tabs!.width).toBeLessThan(284);
      expect(mode!.width).toBeLessThanOrEqual(208);
      expect(mode!.height).toBeGreaterThanOrEqual(44);
      const [review, notify] = await Promise.all([
        page.getByRole('button', { name: 'Review configuration', exact: true }).boundingBox(),
        page.getByRole('button', { name: 'Notify', exact: true }).boundingBox(),
      ]);
      expect(Math.abs(review!.y - notify!.y)).toBeLessThan(1);
      expect(Math.abs(review!.height - notify!.height)).toBeLessThan(1);
      if (width === 320) {
        // Force wrapping independent of the platform's font metrics. The action
        // row must share a top and bottom edge even when the label needs two lines.
        await page.addStyleTag({ content: '.docs-production-action-group { inline-size: 11rem; }' });
        const [wrappedReview, wrappedNotify] = await Promise.all([
          page.getByRole('button', { name: 'Review configuration', exact: true }).boundingBox(),
          page.getByRole('button', { name: 'Notify', exact: true }).boundingBox(),
        ]);
        expect(wrappedReview!.height).toBeGreaterThan(44);
        expect(Math.abs(wrappedReview!.y - wrappedNotify!.y)).toBeLessThan(1);
        expect(Math.abs(wrappedReview!.height - wrappedNotify!.height)).toBeLessThan(1);
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
      if (width > 900) {
        const columns = await page.locator('.ds-layout').evaluate(node => getComputedStyle(node).gridTemplateColumns);
        expect(columns.split(' ')).toHaveLength(2);
      }
      if (touch) {
        await layout.tap();
        await page.getByRole('option', { name: 'Collapse', exact: true }).tap();
        await expect(layout).toHaveText('Collapse');
      }
    } finally {
      await context.close();
    }
  }
});

test('jumps to the code panel and copies the exact document', async ({ page }) => {
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.getByRole('button', { name: 'API & examples', exact: true }).press('Enter');
  await expect(page.getByRole('button', { name: 'API and copyable examples' })).toBeFocused();
  const pre = page.locator('#production-foundations-api pre');
  await expect(pre).toBeVisible();
  await page.getByRole('button', { name: 'Copy Production foundations code' }).click();
  await expect(page.getByText('Copied', { exact: true })).toBeVisible();
  expect((await page.evaluate(() => navigator.clipboard.readText())).replace(/\r\n/g, '\n')).toBe(await pre.textContent());
});

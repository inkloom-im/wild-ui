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
  await page.getByLabel('Inventory layout').selectOption('collapse');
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
  expect(alertBox!.y - (railBox!.y + railBox!.height)).toBeGreaterThanOrEqual(10);
  await page.getByRole('button', { name: 'Review configuration' }).click();
  const input = page.getByRole('textbox', { name: 'Configuration name' });
  const trigger = page.getByRole('button', { name: 'Open second confirmation' });
  await expect(input).toBeFocused();
  const [inputBox, triggerBox] = await Promise.all([input.boundingBox(), trigger.boundingBox()]);
  expect(triggerBox!.y - (inputBox!.y + inputBox!.height)).toBeGreaterThanOrEqual(10);
});

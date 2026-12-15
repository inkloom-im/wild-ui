import type { Locator } from '@playwright/test';

/** Exercise the visible popup, not the implementation's form submission proxy. */
export async function selectChoice(trigger: Locator, label: string) {
  await trigger.click();
  await trigger.page().getByRole('listbox').getByRole('option', { name: label, exact: true }).click();
}

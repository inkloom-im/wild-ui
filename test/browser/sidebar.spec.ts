import { expect, test } from '@playwright/test';

test('sidebar collapse keeps current link and keyboard activation', async ({page}) => {
  await page.goto('/#/components/sidebar');
  const nav = page.getByRole('navigation', {name:'工作区导航',exact:true});
  await expect(nav.getByRole('link',{name:'概览'})).toHaveAttribute('aria-current','page');
  const toggle = page.getByRole('button',{name:'折叠侧栏'});
  await toggle.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('button',{name:'展开侧栏'})).toHaveAttribute('aria-expanded','false');
  await nav.getByRole('link',{name:'后台任务'}).press('Enter');
  await expect(nav.getByRole('link',{name:'后台任务'})).toHaveAttribute('aria-current','page');
  await expect(page.getByRole('heading',{name:'后台任务队列',exact:true})).toBeVisible();
});

test('mobile sidebar contains focus and restores it on Escape and navigation', async ({page}) => {
  await page.setViewportSize({width:390,height:844});
  await page.goto('/#/components/sidebar');
  const opener = page.getByRole('button',{name:'打开导航'});
  const drawer = page.getByRole('dialog',{name:'工作区导航'});
  await opener.click();
  await expect(drawer).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(drawer).toBeHidden();
  await expect(opener).toBeFocused();
  await opener.press('Enter');
  await drawer.getByRole('link',{name:'工作区设置'}).click();
  await expect(drawer).toBeHidden();
  await expect(opener).toBeFocused();
  await expect(page.getByRole('heading',{name:'工作区设置',exact:true})).toBeVisible();
  expect(await page.locator('body').evaluate(node => node.scrollWidth)).toBeLessThanOrEqual(390);
});

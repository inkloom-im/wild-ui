import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test('bilingual search, deep links, and the live slider', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: '组件目录' })).toBeVisible();
  await page.keyboard.press('Control+k');
  const search = page.getByRole('searchbox', { name: '搜索组件' });
  await expect(search).toBeFocused();
  await search.fill('滑块');
  await search.dispatchEvent('keydown', { key: 'Enter', isComposing: true, bubbles: true });
  await expect(page).not.toHaveURL(/#\/components\/slider$/);
  await search.press('Enter');
  await expect(page).toHaveURL(/#\/components\/slider$/);
  await page.reload();
  const preview = page.getByRole('slider', { name: '预览字号' });
  await preview.press('ArrowRight');
  await expect(preview).toHaveValue('17');
  await expect(page.getByText('17 px', { exact: true })).toBeVisible();
  await page.getByText('禁用', { exact: true }).click();
  await expect(preview).toBeDisabled();
  await page.getByRole('link', { name: '组件文档', exact: true }).click();
  await expect(page.getByRole('heading', { name: '组件目录', exact: true })).toBeVisible();
  await search.fill('Slider');
  await search.press('Enter');
  await expect(page).toHaveURL(/#\/components\/slider$/);
  await search.fill('下拉框');
  await expect(page.getByRole('navigation', { name: '组件目录' }).getByRole('link', { name: 'Select 下拉选择' })).toBeVisible();
  await search.fill('无匹配词');
  await expect(page.getByText('暂无匹配')).toBeVisible();
});

test('parameters update the demo, code, and clipboard', async ({ page, context }, testInfo) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/#/components/button');
  await page.getByRole('combobox', { name: '样式' }).selectOption('danger');
  const button = page.getByRole('button', { name: '保存设置' });
  await expect(button).toHaveAttribute('data-variant', 'danger');
  await page.getByRole('button', { name: '复制代码' }).click();
  await expect(page.getByText('已复制', { exact: true })).toBeVisible();
  const clip = await page.evaluate(() => navigator.clipboard.readText());
  expect(clip).toContain('variant="danger"');
  expect(clip).toContain('<Theme scheme="light" wildness="wild">');
  await page.getByText('加载中', { exact: true }).click();
  await expect(button).toBeDisabled();
  await page.getByRole('button', { name: '重置参数' }).click();
  await expect(button).toBeEnabled();
  expect((await new AxeBuilder({ page }).analyze()).violations.map(v => v.id)).toEqual([]);
  const controlsBox = await page.getByRole('combobox', { name: '样式' }).boundingBox();
  const previewBox = await page.getByRole('region', { name: '交互预览' }).boundingBox();
  expect(controlsBox!.x + controlsBox!.width).toBeLessThan(previewBox!.x + previewBox!.width);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: testInfo.outputPath('docs-button.png'), fullPage: true });
});

test('all 11 references and the old scene route stay available', async ({ page }, testInfo) => {
  await page.goto('/');
  await page.screenshot({ path: testInfo.outputPath('docs-overview.png'), fullPage: true });
  const urls = await page.locator('.docs-tiles a').evaluateAll(links => links.map(link => (link as HTMLAnchorElement).href));
  expect(new Set(urls).size).toBe(11);
  for (const url of urls) {
    await page.goto(url);
    await expect(page.getByRole('region', { name: '交互预览' })).toBeVisible();
    await expect(page.getByRole('heading', { name: '常用参数' })).toBeVisible();
  }
  await page.getByRole('link', { name: '场景', exact: true }).click();
  await expect(page.getByRole('group', { name: '演示场景' })).toBeVisible();
  await page.getByRole('link', { name: '组件文档', exact: true }).click();
  await expect(page.getByRole('heading', { name: '组件目录' })).toBeVisible();
});

test('mobile component navigation, native select, and dark wild theme', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto('/');
  await page.getByRole('button', { name: '展开组件目录' }).click();
  await page.getByRole('navigation', { name: '组件目录' }).getByRole('link', { name: 'Select 下拉选择' }).click();
  await page.getByText('暗色', { exact: true }).click();
  await expect(page.getByRole('combobox', { name: '视觉强度' })).toHaveValue('wild');
  const control = page.getByRole('combobox', { name: '统计周期' });
  await control.selectOption('monthly');
  await expect(control).toHaveValue('monthly');
  await expect(page.locator('[data-rw-theme]')).toHaveAttribute('data-rw-theme', 'dark');
  await expect(page.locator('[data-rw-theme]')).toHaveAttribute('data-rw-wildness', 'wild');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
  expect((await new AxeBuilder({ page }).analyze()).violations.map(v => v.id)).toEqual([]);
  await page.screenshot({ path: testInfo.outputPath('docs-dark-mobile.png'), fullPage: true });
});

test('initial Wild preview separates recessed controls from raised keycaps', async ({ page }, testInfo) => {
  await page.goto('/#/components/select');
  const mode = page.getByRole('combobox', { name: '视觉强度' });
  await expect(mode).toHaveValue('wild');
  const select = page.getByRole('combobox', { name: '统计周期' });
  await expect(select).toHaveCSS('box-shadow', /3px 3px.*inset/);
  const arrow = await page.getByRole('region', { name: '交互预览' }).locator('.rw-select-arrow').boundingBox();
  const well = await select.boundingBox();
  expect(arrow!.y + arrow!.height).toBeLessThan(well!.y + well!.height);
  await select.press('Tab');
  await select.focus();
  await expect(select).toHaveCSS('outline-width', '2px');
  await mode.selectOption('standard');
  await expect(select).toHaveCSS('border-top-width', '1px');
  await mode.selectOption('wild');
  await expect(select).toHaveCSS('border-top-width', '2px');
  await page.goto('/#/components/text-field');
  const field = page.getByRole('textbox', { name: '项目名称' });
  await expect(field).toHaveCSS('box-shadow', /2px 3px.*inset/);
  await page.goto('/#/components/switch');
  const track = page.getByRole('region', { name: '交互预览' }).locator('.rw-switch-track');
  await expect(track).toHaveCSS('box-shadow', /1px 2px.*inset/);
  const keycap = await track.evaluate(node => getComputedStyle(node, '::after').boxShadow);
  expect(keycap).toContain('1px 1px');
  await mode.selectOption('restrained');
  await expect(track).toHaveCSS('box-shadow', 'none');
  await page.goto('/#/examples');
  await expect(page.getByRole('radio', { name: '狂野' })).toBeChecked();
  await page.getByRole('radio', { name: '表单台' }).press('Space');
  await expect(page.getByRole('slider', { name: '预览字号' })).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath('wild-form-kit.png'), fullPage: true, animations: 'disabled' });
});


test('skeleton sweeps twice, can be replayed, and honours reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference', forcedColors: 'none' });
  await page.goto('/#/components/skeleton');
  const skeleton = page.locator('.skeleton-sample .rw-skeleton').first();
  const sweep = () => skeleton.evaluate(node => {
    const style = getComputedStyle(node, '::after');
    return [style.animationName, style.animationIterationCount, style.opacity];
  });
  expect((await sweep()).slice(0, 2)).toEqual(['rw-skeleton-sweep', '2']);
  await expect.poll(() => skeleton.evaluate(node => node.getAnimations({ subtree: true }).length), { timeout: 5000 }).toBe(0);
  expect((await sweep())[2]).toBe('0');
  await page.getByRole('button', { name: '重播加载动效' }).click();
  expect(await skeleton.evaluate(node => node.getAnimations({ subtree: true }).length)).toBe(1);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  expect((await sweep())[0]).toBe('none');
  await page.emulateMedia({ reducedMotion: 'no-preference', forcedColors: 'active' });
  expect((await sweep())[0]).toBe('none');
});
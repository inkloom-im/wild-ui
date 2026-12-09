import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test('keyboard selection, form feedback, and desktop accessibility', async ({ page }, testInfo) => {
  await page.goto('/#/examples');
  await page.screenshot({ path: testInfo.outputPath('rex-wild-ui-light.png'), fullPage: true, animations: 'disabled' });
  const scenes = page.getByRole('group', {name:'演示场景'});
  await scenes.getByRole('radio', {name:'工具站'}).focus();
  await page.keyboard.press('ArrowRight');
  await expect(scenes.getByRole('radio', {name:'博客'})).toBeChecked();
  await expect(page.getByRole('heading', {name:'把想法写成一页。'})).toBeVisible();
  await page.getByRole('button', {name:'保存草稿'}).click();
  await expect(page.getByRole('textbox', {name:'名称'})).toHaveAttribute('aria-invalid', 'true');
  await page.getByRole('textbox', {name:'名称'}).fill('无障碍试验');
  await page.getByRole('button', {name:'保存草稿'}).click();
  await expect(page.getByRole('status')).toHaveText('已保存演示记录：无障碍试验');
  expect((await new AxeBuilder({ page }).analyze()).violations.map(v => v.id)).toEqual([]);
});

test('dark wild reading view fits smaller screens, with reduced motion', async ({ page }) => {
  await page.setViewportSize({width: 360, height: 820});
  await page.emulateMedia({reducedMotion: 'reduce'});
  await page.goto('/#/examples');
  await page.getByText('阅读器', {exact:true}).click();
  await page.getByText('标准', {exact:true}).click();
  await page.getByText('狂野', {exact:true}).click();
  await page.getByText('暗色', {exact:true}).click();
  await expect(page.locator('[data-rw-theme]')).toHaveAttribute('data-rw-theme','dark');
  await expect(page.locator('[data-rw-theme]')).toHaveAttribute('data-rw-wildness','wild');
  await expect(page.getByRole('button', {name:'保存笔记'})).toHaveCSS('transition-duration','0s');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
  expect((await new AxeBuilder({ page }).analyze()).violations.map(v => v.id)).toEqual([]);
});

test('tactile select and slider keep native keyboard and form semantics', async ({page}) => {
  await page.goto('/#/examples');
  await page.getByText('表单台', {exact:true}).click();
  const select = page.getByRole('combobox',{name:'输出格式'});
  await select.selectOption('md');
  await expect(select).toHaveValue('md');
  const slider = page.getByRole('slider',{name:'预览字号'});
  await slider.focus();
  await page.keyboard.press('ArrowRight');
  await expect(slider).toHaveValue('17');
  expect((await new AxeBuilder({page}).analyze()).violations.map(v=>v.id)).toEqual([]);
});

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

test('tactile select and slider keep keyboard and form semantics', async ({page}) => {
  await page.goto('/#/examples');
  await page.getByText('表单台', {exact:true}).click();
  const select = page.getByRole('combobox',{name:'输出格式'});
  await select.press('Enter');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(select).toHaveText('Markdown');
  await expect(page.locator('select')).toHaveCount(0);
  expect(await page.locator('form').evaluate(form => new FormData(form as HTMLFormElement).get('format'))).toBe('md');
  const slider = page.getByRole('slider',{name:'预览字号'});
  await slider.focus();
  await page.keyboard.press('ArrowRight');
  await expect(slider).toHaveValue('17');
  await expect(page.getByText('17 px · 范围 12–24 px')).toBeVisible();
  expect((await new AxeBuilder({page}).analyze()).violations.map(v=>v.id)).toEqual([]);
});

test('wild status badges share a neutral frame and use a color marker without acting as buttons', async ({ page }, testInfo) => {
  await page.goto('/#/examples');
  const badges = page.getByRole('complementary', {name:'组件样板'}).locator('.rw-badge');
  await expect(badges).toHaveText(['默认', '进行中', '完成', '待确认', '失败']);
  const colors = new Set<string>();
  const outlines = new Set<string>();
  const textColors = new Set<string>();
  for (const badge of await badges.all()) {
    await expect(badge).toHaveCSS('border-inline-start-width', '1px');
    await expect(badge).toHaveCSS('border-radius', '0px');
    const style = await badge.evaluate(node => {
      const label = getComputedStyle(node);
      const marker = getComputedStyle(node, '::before');
      return { outline: label.borderColor, text: label.color, color: marker.backgroundColor, display: marker.display };
    });
    expect(style.display).toBe('block');
    outlines.add(style.outline);
    textColors.add(style.text);
    colors.add(style.color);
    await expect(badge).toHaveCSS('box-shadow', 'none');
    await expect(badge).toHaveCSS('cursor', 'auto');
    expect(await badge.evaluate(node => node.tabIndex)).toBe(-1);
  }
  expect(outlines.size).toBe(1);
  expect(textColors.size).toBe(1);
  expect(colors.size).toBe(5);
  await page.getByRole('complementary', {name:'组件样板'}).locator('.tags').screenshot({path:testInfo.outputPath('wild-status-badges.png')});
  await page.getByText('标准', {exact:true}).click();
  const standard = page.locator('[data-rw-recipe="product"][data-rw-wildness="standard"]').filter({ has: page.getByRole('complementary', { name: '组件样板' }) });
  await expect(standard).toHaveCount(1);
  const standardColors = new Set<string>();
  for (const badge of await badges.all()) {
    await expect(badge).toHaveCSS('border-inline-start-width', '1px');
    await expect(badge).toHaveCSS('box-shadow', 'none');
    const marker = await badge.evaluate(node => {
      const before = getComputedStyle(node, '::before');
      return { display: before.display, color: before.backgroundColor };
    });
    expect(marker.display).toBe('block');
    standardColors.add(marker.color);
  }
  expect(standardColors).toEqual(colors);
});

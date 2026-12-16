import { expect, test } from '@playwright/test';

for (const [width, height] of [[390, 844], [820, 1180], [1440, 900]]) {
  test.describe(`home core controls at ${width}px`, () => {
    test.use({ viewport: { width, height }, hasTouch: width <= 820, isMobile: width <= 820 });
    test('product palette is applied without changing the existing samples or actions', async ({ page }) => {
      await page.goto('/');
      const theme = page.locator('.docs-shell');
      await expect(theme).toHaveAttribute('data-rw-recipe', 'product');
      const hero = theme.locator('.ds-hero');
      const cover = hero.locator('.ds-hero-cover');
      const copy = hero.locator('.ds-hero-copy');
      await expect(cover).toHaveCSS('background-color', 'rgb(250, 248, 244)');
      const marker = () => hero.locator('h1 em').evaluate(node => getComputedStyle(node,'::after').backgroundColor);
      expect(await marker()).toBe('rgb(255, 90, 54)');
      await expect(hero.getByRole('heading', { level: 1 })).toHaveCSS('font-weight', '900');
      await expect(hero).toHaveCSS('border-top-width', '2px');
      const [coverBox, copyBox] = [(await cover.boundingBox())!, (await copy.boundingBox())!];
      if (width === 390) expect(copyBox.y).toBeCloseTo(coverBox.y + coverBox.height, 0);
      else expect(copyBox.x).toBeCloseTo(coverBox.x + coverBox.width, 0);
      await expect(hero.getByRole('link', { name: '开始使用' })).toHaveCSS('background-color', 'rgb(255, 90, 54)');
      await expect(hero.getByRole('link', { name: '浏览组件' })).toHaveAttribute('href', '/docs/components');
      const area = theme.getByRole('region', { name: '交互示例' });
      await expect(area.locator('.docs-example')).toHaveCount(3);
      for (const name of ['手感试按', '活字海报', '阅读趋势']) {
        await expect(area.getByText(name, { exact: true })).toBeVisible();
      }
      const first = area.locator('.docs-example').first();
      await first.getByRole('button', { name: 'View Code' }).click();
      await expect(first.locator('pre code')).toContainText('recipe="product"');
      await first.getByRole('button', { name: 'Preview' }).click();
      const input = page.getByRole('textbox', { name: '编辑输入槽' });
      const key = area.getByRole('button', { name: 'W', exact: true });
      const press = area.getByRole('button', { name: '试按键帽' });
      await key.click();
      await expect(input).toHaveValue('W');
      await input.press('End');
      await input.press('i');
      await expect(input).toHaveValue('Wi');
      await press.focus();
      await press.press('Enter');
      await expect(area.getByText('已试按 1 次', { exact: true })).toBeVisible();
      if (width <= 820) expect((await press.boundingBox())!.height).toBeGreaterThanOrEqual(44);
      await area.getByRole('button', { name: '清空' }).click();
      await expect(input).toHaveValue('');
      const poster = page.getByRole('img', { name: /Wild 海报/ });
      await expect(poster).toHaveCSS('background-color', 'rgb(255, 255, 255)');
      await expect(poster).not.toHaveAccessibleName(/红/);
      const range = area.getByRole('slider', { name: /星芒数量/ });
      await range.press('ArrowRight');
      await expect(poster).toHaveAccessibleName(/13 道星芒/);
      await area.getByRole('switch', { name: '反色' }).press('Space');
      await expect(poster).toHaveCSS('background-color', 'rgb(17, 17, 17)');
      const plot = area.getByRole('figure', { name: /年度阅读量/ });
      await expect(plot.locator('.rw-plot-line').nth(1)).toHaveCSS('stroke', 'rgb(66, 107, 112)');
      await plot.getByRole('radio', { name: '堆叠' }).press('Space');
      await expect(plot).toHaveAttribute('data-type', 'stacked-bar');
      const datum = plot.getByRole('slider', { name: '年度阅读量' });
      await datum.press('Home');
      await expect(datum).toHaveAttribute('aria-valuetext', /1月.*240.*95/);
      await expect(plot.getByRole('tooltip')).toBeVisible();
      await page.getByRole('switch', { name: '暗色' }).press('Space');
      await expect(theme).toHaveAttribute('data-rw-theme', 'dark');
      await expect(cover).toHaveCSS('background-color', 'rgb(27, 24, 21)');
      expect(await marker()).toBe('rgb(255, 129, 95)');
      await expect(hero.getByRole('link', { name: '开始使用' })).toHaveCSS('background-color', 'rgb(255, 129, 95)');
      await expect(press).toHaveCSS('background-color', 'rgb(255, 129, 95)');
      await expect(poster).toHaveCSS('background-color', 'rgb(248, 239, 229)');
      await expect(range).toHaveValue('13');
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    });
  });
}

for (const scheme of ['light', 'dark'] as const) {
  test('docs distinguish the selected page from the primary action in ' + scheme, async ({page}) => {
    await page.setViewportSize({width:1440,height:900});
    await page.goto('/docs/components/button');
    if (scheme === 'dark') await page.getByRole('switch', {name:'暗色'}).press('Space');
    const choice = page.getByRole('navigation',{name:'组件目录'}).locator('a[aria-current="page"]');
    await expect(choice).toHaveCSS('background-color', scheme === 'light' ? 'rgb(255, 240, 235)' : 'rgb(67, 41, 33)');
    await expect(choice).toHaveCSS('border-inline-start-width','4px');
    const stage = page.locator('.specimen-stage').first();
    await expect(stage).toHaveCSS('background-color', scheme === 'light' ? 'rgb(250, 248, 244)' : 'rgb(27, 24, 21)');
    const primary = stage.locator('button[data-variant="primary"]').first();
    await expect(primary).toHaveCSS('background-color', scheme === 'light' ? 'rgb(255, 90, 54)' : 'rgb(255, 129, 95)');
  });
}

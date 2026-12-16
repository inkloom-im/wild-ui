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
      await expect(cover).toHaveCSS('background-color', 'rgb(36, 61, 97)');
      await expect(hero.getByRole('heading', { level: 1 })).toHaveCSS('font-weight', '900');
      await expect(hero).toHaveCSS('border-top-width', '2px');
      const [coverBox, copyBox] = [(await cover.boundingBox())!, (await copy.boundingBox())!];
      if (width === 390) expect(copyBox.y).toBeCloseTo(coverBox.y + coverBox.height, 0);
      else expect(copyBox.x).toBeCloseTo(coverBox.x + coverBox.width, 0);
      await expect(hero.getByRole('link', { name: '开始使用' })).toHaveCSS('background-color', 'rgb(36, 61, 97)');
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
      await expect(poster).toHaveCSS('background-color', 'rgb(36, 61, 97)');
      await expect(poster).not.toHaveAccessibleName(/红/);
      const range = area.getByRole('slider', { name: /星芒数量/ });
      await range.press('ArrowRight');
      await expect(poster).toHaveAccessibleName(/13 道星芒/);
      await area.getByRole('switch', { name: '反色' }).press('Space');
      await expect(poster).toHaveCSS('background-color', 'rgb(255, 255, 255)');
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
      await expect(cover).toHaveCSS('background-color', 'rgb(167, 190, 234)');
      await expect(hero.getByRole('link', { name: '开始使用' })).toHaveCSS('background-color', 'rgb(167, 190, 234)');
      await expect(press).toHaveCSS('background-color', 'rgb(167, 190, 234)');
      await expect(poster).toHaveCSS('background-color', 'rgb(22, 36, 59)');
      await expect(range).toHaveValue('13');
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    });
  });
}

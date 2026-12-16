import { expect, test, type Locator } from '@playwright/test';

const linksOf = (mast: Locator) => mast.locator('nav > a');
const geometryOf = (links: Locator) => links.evaluateAll(items => items.map(item => {
  const rect = item.getBoundingClientRect();
  return { x: rect.x, y: rect.y, width: rect.width, height: rect.height };
}));
const markerOf = (link: Locator) => link.evaluate(el => getComputedStyle(el, '::after').borderBottomWidth);

for (const [width, dark, english] of [[320, false, true], [320, false, false], [390, false, true], [390, false, false], [820, true, false]] as const) {
  test.describe(`masthead at ${width}px · ${english ? 'English' : '中文'}`, () => {
    test.use({ viewport: { width, height: 900 }, isMobile: true, hasTouch: true });
    test('five evenly aligned keys stay within the viewport, with no default individual rules', async ({ page }) => {
      if (dark) await page.addInitScript(() => localStorage.setItem('wild-docs:theme', 'dark'));
      await page.goto(english ? '/#/patterns/2.1' : '/#/examples');
      if (english) await page.getByRole('button', { name: 'English', exact: true }).click();
      const mast = page.locator('.legacy-mast');
      const nav = mast.getByRole('navigation', { name: english ? 'Site navigation' : '站点导航', exact: true });
      await expect(nav).toHaveCSS('border-top-width', '0px');
      const links = linksOf(mast);
      await expect(links).toHaveText(english ? ['Docs', 'Components', 'AI Elements', 'Examples', 'API'] : ['文档', '组件', 'AI Elements', '场景', 'API']);
      await expect(links.first()).toHaveCSS('box-shadow', 'none');
      await expect(nav).not.toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
      for (const rect of await geometryOf(links)) {
        expect(rect.width).toBeGreaterThanOrEqual(44);
        expect(rect.height).toBeGreaterThanOrEqual(44);
        expect(rect.x + rect.width).toBeLessThanOrEqual(width);
      }
      if (!english || width >= 390) expect(new Set((await geometryOf(links)).map(rect => rect.y)).size).toBe(1);
      if (!english) {
        const current = nav.getByRole('link', { name: '场景', exact: true });
        await expect(current).toHaveAttribute('aria-current', 'page');
        await expect.poll(() => markerOf(current)).toBe('2px');
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    });
  });
}

test.describe('translated masthead avoids an orphan key in fallback fonts', () => {
  test.use({ viewport: { width: 390, height: 900 }, hasTouch: true, isMobile: true });
  test('sets a stable rail in Arial, DejaVu Sans and the platform UI font', async ({page}) => {
    await page.goto('/#/patterns/2.1');
    await page.getByRole('button', {name:'English',exact:true}).click();
    const links = linksOf(page.locator('.legacy-mast'));
    for (const font of ['Arial', '"DejaVu Sans"', 'system-ui']) {
      const style = await page.addStyleTag({content:`.legacy-mast { --site-font-ui: ${font}, sans-serif; }`});
      const boxes = await geometryOf(links);
      expect(new Set(boxes.map(rect => rect.y)).size).toBe(1);
      expect(boxes.every(rect => rect.width >= 44 && rect.height >= 44 && rect.x + rect.width <= 390)).toBe(true);
      expect(await links.evaluateAll(nodes => nodes.every(el => {
        if (el.scrollWidth > el.clientWidth + 1) return false;
        if (el.textContent?.trim().includes(' ')) return true;
        const label = document.createRange();
        label.selectNodeContents(el);
        return label.getClientRects().length === 1;
      }))).toBe(true);
      await style.evaluate(el=>el.parentNode?.removeChild(el));
    }
  });
});

test('desktop docs and scenes have the same route rail, with separate hover, selection and focus', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  for (const [route, currentLabel] of [['/docs/components/button', '组件'], ['/#/examples', '场景']]) {
    await page.goto(route);
    const mast = page.locator('.site-mast');
    const nav = mast.getByRole('navigation', { name: '站点导航', exact: true });
    const related = nav.getByRole('link', { name: 'AI Elements', exact: true });
    const current = nav.getByRole('link', { name: currentLabel, exact: true });
    await expect(current).toHaveAttribute('aria-current', 'page');
    await expect.poll(() => markerOf(current)).toBe('2px');
    await expect(related).toHaveCSS('box-shadow', 'none');
    await expect(related).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    await related.hover();
    await expect(related).not.toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    await expect(related).toHaveCSS('text-decoration-line', 'none');
    await expect(related).toHaveCSS('box-shadow', 'none');
    await page.keyboard.press('Tab');
    await related.focus();
    await expect(related).toHaveCSS('outline-width', '2px');
    await expect(related).toHaveCSS('outline-offset', '2px');
    await expect.poll(() => markerOf(current)).toBe('2px');
  }
});

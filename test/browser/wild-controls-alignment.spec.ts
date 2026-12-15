import { expect, test } from '@playwright/test';

for (const [width, height, touch] of [[1440, 980, false], [1194, 834, true], [834, 1194, true], [390, 844, true], [320, 840, true]] as const) {
  test('model admin filter wells and actions align at ' + width, async ({ browser, baseURL }, info) => {
    const context = await browser.newContext({ baseURL, viewport: { width, height }, hasTouch: touch,
      isMobile: touch, deviceScaleFactor: touch ? 2 : 1 });
    const page = await context.newPage();
    try {
      await page.goto('/#/patterns/model-admin');
      const toolbar = page.getByRole('group', {name:'模型筛选', exact:true});
      const search = toolbar.getByRole('textbox',{name:'筛选模型'});
      const dates = toolbar.getByRole('button',{name:/部署时间/});
      const rail = toolbar.locator('.rw-segmented-track');
      const columns = toolbar.getByRole('button',{name:'列配置',exact:true});
      const add = toolbar.getByRole('button',{name:'新增模型'});
      await expect(search).toBeVisible();
      if (width === 390 || width === 1194) await page.getByRole('switch',{name:'暗色',exact:true}).press('Space');
      const heading=page.getByRole('heading',{name:'模型服务管理台'});
      const kicker=page.locator('.model-admin-identity .model-admin-kicker');
      const eyebrow=(await kicker.boundingBox())!;
      const headline=(await heading.boundingBox())!;
      expect(headline.y - eyebrow.y - eyebrow.height).toBeGreaterThanOrEqual(7);
      expect(headline.y - eyebrow.y - eyebrow.height).toBeLessThanOrEqual(9);
      await page.screenshot({path: info.outputPath('heading.png'), scale:'css'});
      await expect(rail).toBeVisible();
      const get = async () => Promise.all([search, rail, dates, columns, add].map(x=>x.boundingBox()));
      const [a,b,c,d,e] = (await get()).map(box=>box!);
      for (const control of [a,b,c,d,e]) expect(control.height).toBeGreaterThanOrEqual(44);
      expect(Math.max(a.height,b.height,c.height)-Math.min(a.height,b.height,c.height)).toBeLessThanOrEqual(1);
      expect(Math.abs(d.y-e.y)).toBeLessThanOrEqual(1);
      if (width >= 651) {
        expect(Math.max(a.y,b.y,c.y) - Math.min(a.y,b.y,c.y)).toBeLessThanOrEqual(1);
        const toggle = (await toolbar.locator('.rw-switch').first().boundingBox())!;
        expect(Math.abs((toggle.y+toggle.height/2)-(d.y+d.height/2))).toBeLessThanOrEqual(1);
      } else {
        expect(a.y).toBeLessThan(b.y);
        expect(b.y).toBeLessThan(c.y);
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
      await toolbar.scrollIntoViewIfNeeded();
      await page.screenshot({path: info.outputPath('toolbar.png'), scale:'css'});
      if (touch) await columns.tap();
      else await columns.press('Enter');
      const panel = page.getByRole('dialog',{name:'列配置'});
      await expect(panel).toBeVisible();
      await page.screenshot({path: info.outputPath('columns-open.png'), scale:'css'});
      await page.keyboard.press('Escape');
      await expect(columns).toBeFocused();
    } finally {
      await context.close();
    }
  });
}

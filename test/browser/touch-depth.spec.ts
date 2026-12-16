import { test, expect } from '@playwright/test';

// Use real touch input for Chromium here. Mouse down at a narrow width still
// synthesizes :active and would miss a missing touch-down response.
test.use({ hasTouch: true, isMobile: true, deviceScaleFactor: 2 });

for (const width of [390, 820]) {
  test('Wild contact, cancellation and scroll at '+width+'px', async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'split touch down/up requires Chromium input events');
    await page.setViewportSize({ width, height: 844 });
    await page.goto('/');
    const key = page.getByRole('button', { name: '试按键帽' });
    await key.evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
    const { x, y, width: w, height: h } = (await key.boundingBox())!;
    const center = { x: x + w / 2, y: y + h / 2 };
    const session = await page.context().newCDPSession(page);
    const start = () => session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [center] });
    const finish = (type: 'touchCancel' | 'touchEnd') => session.send('Input.dispatchTouchEvent', { type, touchPoints: [] });
    const rest = await key.evaluate(el => getComputedStyle(el).boxShadow);
    expect(rest).toMatch(/^rgb\([^)]+\) 2px 2px 0px 0px$/);
    await expect(key).toHaveCSS('border-top-width', '2px');
    await expect(page.locator('.home-showcase .docs-example').first()).toHaveCSS('box-shadow', / 4px 4px 0px 0px$/);
    expect(h).toBeGreaterThanOrEqual(44);
    await start();
    await expect(key).toHaveCSS('transform', 'matrix(1, 0, 0, 1, 2, 2)');
    await expect(key).toHaveCSS('box-shadow', /inset/);
    await finish('touchCancel');
    await expect(key).toHaveCSS('transform', 'none');
    await expect(key).toHaveCSS('box-shadow', rest);

    await page.emulateMedia({ reducedMotion: 'reduce' });
    await start();
    await expect(key).toHaveCSS('box-shadow', /inset/);
    await expect(key).toHaveCSS('transform', 'none');
    await finish('touchEnd');
    await expect(page.getByText('已试按 1 次')).toBeVisible();
    await expect(key).toHaveCSS('text-decoration-line', 'none');
    await expect(key).toHaveCSS('box-shadow', rest);

    const initialScroll = await page.evaluate(() => scrollY);
    await start();
    for (const dy of [25, 65, 105]) {
      await session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ ...center, y: center.y - dy }] });
    }
    await finish('touchEnd');
    await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(initialScroll);
    await expect(key).not.toHaveAttribute('data-rw-contact');
    await expect(key).toHaveCSS('box-shadow', rest);
    await expect(page.getByText('已试按 1 次')).toBeVisible();
  });
}

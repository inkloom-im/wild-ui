import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { guides } from '../../demo/guides';

const api = JSON.parse(readFileSync('public/api.json', 'utf8')) as { entries: { name: string; kind: string }[] };
const names = api.entries.filter(item => item.kind === 'Component').map(entry => entry.name).sort();

test('every public component has a unique static document, live directory URL and canonical', async ({ page }) => {
  await page.goto('/docs/components');
  const entries = page.locator('.ds-group li a');
  await expect(entries).toHaveCount(names.length);
  const items = await entries.evaluateAll(nodes => nodes.map(node => ({
    path: (node as HTMLAnchorElement).pathname,
    name: node.querySelector('strong')!.textContent!,
  })));
  expect(items.map(item => item.name).sort()).toEqual(names);
  expect(new Set(items.map(item => item.path)).size).toBe(names.length);
  const sitemap = readFileSync('site-dist/sitemap.xml', 'utf8');
  for (const item of items) {
    const html = readFileSync('site-dist' + item.path + '/index.html', 'utf8');
    expect(html).toContain('<h1>' + item.name + '</h1>');
    expect(html).toContain('rel="canonical" href="https://ui.inkloom.im' + item.path + '"');
    expect(sitemap).toContain('<loc>https://ui.inkloom.im' + item.path + '</loc>');
  }
  await page.getByRole('searchbox', { name: '筛选本页组件' }).fill('按钮');
  await expect(entries.filter({ has: page.getByText('Button', { exact: true }) })).toHaveCount(1);
  await page.locator('.ds-group a[href="/docs/components/button"]').click();
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Button / 按钮' })).toBeVisible();
  await page.goBack();
  await expect(page.locator('.ds-group li a')).toHaveCount(names.length);
});

test('guides work without client scripts and all in-page targets exist', async ({ browser, baseURL }) => {
  const page = await browser.newPage({ javaScriptEnabled: false, baseURL });
  for (const guide of guides) {
    const path = guide.id === 'introduction' ? '/docs' : '/docs/' + guide.id;
    await page.goto(path + '/');
    await expect(page.getByRole('heading', { name: guide.title, exact: true }).first()).toBeVisible();
    for (const section of guide.sections) await expect(page.locator('#' + section.id)).toHaveText(section.title);
  }
  await page.close();
});

test('View Code is independent per example, copies the displayed TSX and preserves preview state', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/docs/components/button');
  const panels = page.locator('main .docs-example');
  await expect(panels).toHaveCount(4);
  await page.getByRole('combobox', { name: '样式' }).click();
  await page.getByRole('option', { name: 'danger' }).click();
  for (const panel of await panels.all()) {
    await panel.getByRole('button', { name: 'View Code' }).click();
    const code = panel.locator('pre');
    await expect(code).toBeVisible();
    await expect(code).toContainText('export default function Example');
    await panel.getByRole('button', { name: /复制/ }).click();
    expect((await page.evaluate(() => navigator.clipboard.readText())).replace(/\r\n/g, '\n')).toEqual(await code.textContent());
    await panel.getByRole('button', { name: 'Preview' }).click();
  }
  await expect(page.getByRole('button', { name: '保存设置' })).toHaveAttribute('data-variant', 'danger');
});

test('clipboard denial reveals and selects source instead of reporting success', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'clipboard', { value: undefined }));
  await page.goto('/docs/components/button');
  await page.getByRole('button', { name: '复制代码', exact: true }).click();
  await expect(page.getByText('已选中，请手动复制')).toBeVisible();
  expect(await page.evaluate(() => getSelection()?.toString())).toBe(await page.locator('#preview pre').textContent());
});

test('mobile drawer, routed search, AI component and code viewport', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 780 });
  await page.goto('/docs/ai-elements');
  const menu = page.getByRole('button', { name: '展开组件目录' });
  await menu.click();
  await page.keyboard.press('Escape');
  await expect(menu).toBeFocused();
  await page.keyboard.press('Control+k');
  const search = page.getByRole('searchbox', { name: '搜索组件' });
  await search.fill('AgentStudio');
  await search.press('Enter');
  await expect(page).toHaveURL(/\/docs\/components\/agent-studio$/);
  await expect(page.locator('[data-example=AgentStudio]')).toBeVisible();
  await page.getByRole('button', { name: 'View Code' }).first().click();
  await expect(page.locator('pre.docs-example-code').first()).toContainText('UI.AgentStudio');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

for (const width of [320, 390, 768, 1440]) {
  test('site type and primary control scale at ' + width + 'px', async ({ page }) => {
    await page.setViewportSize({ width, height: 840 });
    await page.goto('/docs/installation');
    const shell = page.locator('.docs-shell');
    const search = page.getByRole('searchbox', { name: '搜索组件' });
    const guideText = page.locator('.ds-guide-section p').first();
    await expect(guideText).toHaveCSS('font-size', '16px');
    await expect(guideText).toHaveCSS('line-height', '26.88px');
    expect((await search.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    if (width <= 900) expect((await page.getByRole('button', { name: '展开组件目录' }).boundingBox())!.height).toBeGreaterThanOrEqual(44);
    await page.locator('.ds-theme .rw-switch').click();
    await expect(shell).toHaveAttribute('data-rw-theme', 'dark');
    const button = page.locator('.docs-example-actions button').first();
    expect((await button.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    await page.reload();
    await expect(shell).toHaveAttribute('data-rw-theme', 'dark');
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  });
}

test('emulated iPad portrait and landscape preserve docs controls and scrolling', async ({ browser, baseURL }) => {
  const context = await browser.newContext({
    baseURL, hasTouch: true, isMobile: true, deviceScaleFactor: 2,
    viewport: { width: 768, height: 1024 },
  });
  const page = await context.newPage();
  try {
    for (const [width, height] of [[768, 1024], [834, 1194], [1024, 768], [1194, 834]]) {
      await page.setViewportSize({ width, height });
      await page.goto('/docs/installation');
      await expect(page.getByRole('heading', { name: '安装', exact: true })).toBeVisible();
      const search = page.getByRole('searchbox', { name: '搜索组件' });
      expect((await search.boundingBox())!.height).toBeGreaterThanOrEqual(44);
      if (width <= 900) {
        const opener = page.getByRole('button', { name: '展开组件目录' });
        await opener.tap();
        await expect(page.getByRole('navigation', { name: '组件目录' })).toBeVisible();
        await page.getByRole('button', { name: '收起组件目录' }).tap();
      }
      await search.tap();
      await search.fill('TextField');
      await page.getByRole('navigation', { name: '搜索结果' }).getByRole('link', { name: /^TextField/ }).tap();
      const panel = page.locator('#preview .docs-example');
      await panel.getByRole('button', { name: 'View Code' }).tap();
      await expect(panel.locator('pre')).toContainText('TextField');
      await panel.getByRole('button', { name: 'Preview' }).tap();
      await expect(page.getByRole('textbox', { name: '项目名称' })).toBeVisible();
      await page.goto('/docs/components/data-table/');
      await expect(page.getByRole('table', { name: '示例数据表' })).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    }
  } finally {
    await context.close();
  }
});

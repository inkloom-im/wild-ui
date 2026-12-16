import { expect, test } from '@playwright/test';

test('docs shell uses the real search, menu, disclosure and filter controls', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/docs/installation');
  const menu = page.getByRole('button', { name: '展开组件目录' });
  await expect(menu).toHaveClass(/rw-button/);
  await menu.press('Enter');
  await expect(page.locator('#component-nav')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(menu).toBeFocused();

  const toc = page.getByRole('button', { name: '本页目录' });
  await expect(toc).toHaveClass(/rw-collapsible-trigger/);
  await toc.press('Space');
  await expect(toc).toHaveAttribute('aria-expanded', 'true');
  await expect(page.getByRole('navigation', { name: '本页目录' })).toBeVisible();

  await page.keyboard.press('Control+k');
  const search = page.getByRole('searchbox', { name: '搜索组件' });
  await expect(search).toBeFocused();
  await expect(search).toHaveClass(/rw-input/);
  await search.fill('Button');
  await search.press('Enter');
  await expect(page.getByRole('heading', { name: 'Button / 按钮' })).toBeVisible();

  const combine = page.getByRole('button', { name: '进阶组合与业务场景' });
  await expect(combine).toHaveClass(/rw-collapsible-trigger/);
  await combine.click();
  await expect(combine).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('#combinations [data-example=Button]')).toBeVisible();

  await page.goto('/docs/components');
  const filter = page.getByRole('searchbox', { name: '筛选本页组件' });
  await expect(filter).toHaveClass(/rw-input/);
  await filter.fill('no-such-example');
  const clear = page.getByRole('button', { name: '清除筛选' });
  await expect(clear).toHaveClass(/rw-button/);
  await clear.press('Enter');
  await expect(filter).toHaveValue('');
  await expect(filter).toBeFocused();
});

test('Playground uses Wild UI Textarea and themed Select without changing preview behavior', async ({ page }) => {
  await page.goto('/#/patterns/playground');
  const editor = page.getByRole('textbox', { name: 'JSX 源码' });
  await expect(editor).toHaveClass(/rw-textarea/);
  await editor.fill('<Button>排版测试</Button>');
  await expect(page.getByRole('button', { name: '排版测试' })).toBeVisible();
  await page.getByRole('button', { name: '组件目录', exact: true }).click();
  const select = page.getByRole('combobox', { name: /交互示例/ });
  await expect(select).toHaveClass(/rw-themed-select-trigger/);
  await select.press('Enter');
  await page.getByRole('option', { name: /^Slider · / }).click();
  await expect(select).toContainText('Slider');
  await expect(page.getByRole('heading', { name: /^Slider \/ / })).toBeVisible();
});

for (const [width, height] of [[300, 740], [390, 844], [768, 1024], [834, 1194], [1024, 768], [1194, 834], [1440, 960]]) {
  test('component rail keeps Composer and its neighbors aligned without a native tooltip at ' + width + 'px', async ({ browser, baseURL }) => {
    const touch = width !== 1440;
    const context = await browser.newContext({
      baseURL, viewport: { width, height }, hasTouch: touch, isMobile: touch, deviceScaleFactor: touch ? 2 : 1,
    });
    try {
      const page = await context.newPage();
      await page.goto('/docs/components/composer');
      if (width <= 900) await page.getByRole('button', { name: '展开组件目录' }).tap();
      const rail = page.getByRole('navigation', { name: '组件目录' });
      const ids = ['chat-workspace', 'composer', 'conversation-archive'];
      const rows = ids.map(id => rail.locator(`a[href="/docs/components/${id}"]`));
      const composer = rows[1];
      await composer.scrollIntoViewIfNeeded();
      await expect(composer).toHaveAccessibleDescription('编写带上下文的消息');
      await expect(composer).toHaveAttribute('aria-current', 'page');
      await expect(composer.getByText('对话输入框', { exact: true })).toBeVisible();
      await expect(rail.locator('a[title]')).toHaveCount(0);

      const measure = async () => Promise.all(rows.map(row => row.evaluate(el => {
        const { left, right, top, bottom, height } = el.getBoundingClientRect();
        return { left, right, top, bottom, height };
      })));
      const before = await measure();
      for (const row of before) {
        expect(row.height).toBeGreaterThanOrEqual(44);
        expect(row.left).toBe(before[0].left);
        expect(row.right).toBe(before[0].right);
      }
      expect(before[1].top - before[0].bottom).toBe(4);
      expect(before[2].top - before[1].bottom).toBe(4);
      if (touch) {
        await rows[2].tap();
        await expect(page).toHaveURL(/\/docs\/components\/conversation-archive$/);
      } else {
        await composer.hover();
        await expect(page.getByRole('tooltip')).toHaveCount(0);
        expect(await measure()).toEqual(before);
        await composer.press('Tab');
        await expect(rows[2]).toBeFocused();
        await expect(rows[2]).toHaveCSS('outline-offset', '-2px');
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    } finally {
      await context.close();
    }
  });
}

for (const [width, height] of [[320, 780], [390, 844], [768, 1024], [834, 1194], [1194, 834], [1440, 960]]) {
  test('scenario introduction and its actions have separate measured space at ' + width + 'px', async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto('/#/examples');
    const intro = page.locator('.workbench-examples .lead .intro');
    await expect(intro).toContainText('纸面的秩序');
    const links = page.getByRole('navigation', { name: '业务场景' }).getByRole('link');
    await expect(links).toHaveCount(3);
    const layout = await links.evaluateAll(nodes => {
      const paragraph = document.querySelector('.workbench-examples .lead .intro')!.getBoundingClientRect();
      const separator = document.querySelector('.workbench-examples .lead')!.getBoundingClientRect();
      const boxes = nodes.map(node => node.getBoundingClientRect().toJSON() as DOMRect);
      return { introGap: separator.bottom - paragraph.bottom, ctaGap: boxes[0].top - separator.bottom, boxes };
    });
    expect(layout.introGap).toBeGreaterThanOrEqual(24);
    expect(layout.ctaGap).toBeGreaterThanOrEqual(24);
    for (const [i, box] of layout.boxes.entries()) {
      await expect(links.nth(i)).toHaveClass(/rw-button/);
      expect(box.height).toBeGreaterThanOrEqual(44);
      if (i === 0) continue;
      const previous = layout.boxes[i - 1];
      if (width <= 544) {
        expect(box.top - previous.bottom).toBeGreaterThanOrEqual(12);
        expect(box.left).toEqual(previous.left);
      } else {
        expect(box.left - previous.right).toBeGreaterThanOrEqual(12);
        expect(box.top).toEqual(previous.top);
      }
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  });
}

test('all live Select examples offer the Wild UI menu while documenting the compatible API', async ({ page }) => {
  await page.goto('/docs/components/select');
  const canonical = page.locator('#preview').getByRole('combobox', { name: '统计周期' });
  await expect(canonical).toHaveClass(/rw-themed-select-trigger/);
  await canonical.press('Enter');
  await page.getByRole('option', { name: '每月', exact: true }).click();
  await expect(canonical).toContainText('每月');
  await expect(canonical).toBeFocused();
  await page.getByRole('button', { name: 'ThemedSelect 组合与业务示例' }).click();
  const combined = page.locator('#combinations [data-example=Select]');
  await expect(combined.getByRole('combobox', { name: '统计周期' })).toHaveClass(/rw-themed-select-trigger/);
  await expect(combined.locator('select')).toHaveCount(0);

  await page.goto('/#/patterns/api/Select');
  await expect(page.getByText('原 Select 继续兼容旧项目', { exact: false })).toBeVisible();
  const example = page.locator('[data-example=Select]').first();
  for (const scene of ['基础示例', '进阶组合', '业务场景']) {
    await page.getByRole('button', { name: scene, exact: true }).click();
    const trigger = example.getByRole('combobox', { name: '统计周期' });
    await expect(trigger).toHaveClass(/rw-themed-select-trigger/);
    await expect(example.locator('select')).toHaveCount(0);
    await trigger.press('Enter');
    const menu = page.getByRole('listbox');
    await expect(menu).toBeVisible();
    await menu.getByRole('option', { name: '每月', exact: true }).click();
    await expect(trigger).toContainText('每月');
    await expect(trigger).toBeFocused();
  }
  await page.getByRole('button', { name: /View Code/ }).first().click();
  await expect(page.locator('pre:visible').first()).toContainText('<UI.ThemedSelect');
  await expect(page.locator('pre:visible').first()).not.toContainText('<UI.Select ');
  await expect(page.getByText('兼容接口调用示例', { exact: true })).toBeVisible();
});

test('SPA navigation via sidebar keeps a single inline TOC without duplicate key warnings', async ({ page }) => {
  const keyErrors: string[] = [];
  page.on('console', msg => {
    if (msg.type() === 'error' && /same key|Encountered two children/.test(msg.text())) {
      keyErrors.push(msg.text());
    }
  });
  await page.setViewportSize({ width: 1000, height: 900 });
  await page.goto('/docs/components');
  await expect(page.locator('.ds-toc-inline')).toHaveCount(1);

  const sidebar = page.getByRole('navigation', { name: '组件目录' });
  await sidebar.getByRole('link', { name: 'AI Elements', exact: true }).click();
  await expect(page).toHaveURL(/\/docs\/ai-elements$/);
  await expect(page.locator('.ds-toc-inline')).toHaveCount(1);

  await sidebar.getByRole('link', { name: /^AttachmentPreview\b/ }).click();
  await expect(page).toHaveURL(/\/docs\/components\/attachment-preview$/);
  await expect(page.locator('.ds-toc-inline')).toHaveCount(1);
  expect(keyErrors).toEqual([]);
});

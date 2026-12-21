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
    await page.goto('/examples');
    const hub = page.locator('.examples-hub');
    const heading = hub.locator('.examples-hub-intro h1');
    const intro = hub.locator('.examples-hub-lede');
    await expect(heading).toHaveText('示例与案例');
    await expect(intro).toContainText('官方实战样板');
    const cards = hub.locator('.examples-flagship-card');
    await expect(cards).toHaveCount(3);
    const links = hub.locator('.examples-flagship-actions a.rw-button');
    await expect(links).toHaveCount(3);
    const layout = await page.evaluate(() => {
      const headingBox = document.querySelector('.examples-hub-intro h1')!.getBoundingClientRect();
      const introBox = document.querySelector('.examples-hub-intro .examples-hub-lede')!.getBoundingClientRect();
      const sectionBox = document.querySelector('#flagships')!.getBoundingClientRect();
      const cardBoxes = Array.from(document.querySelectorAll('.examples-flagship-card')).map(node => node.getBoundingClientRect().toJSON() as DOMRect);
      const linkBoxes = Array.from(document.querySelectorAll('.examples-flagship-actions a.rw-button')).map(node => node.getBoundingClientRect().toJSON() as DOMRect);
      return {
        headingToIntro: introBox.top - headingBox.bottom,
        introToSection: sectionBox.top - introBox.bottom,
        cardBoxes,
        linkBoxes,
      };
    });
    expect(layout.headingToIntro).toBeGreaterThanOrEqual(8);
    expect(layout.introToSection).toBeGreaterThanOrEqual(24);
    for (const [i, box] of layout.linkBoxes.entries()) {
      await expect(links.nth(i)).toHaveClass(/rw-button/);
      expect(box.height).toBeGreaterThanOrEqual(44);
    }
    for (let i = 1; i < layout.cardBoxes.length; i++) {
      const previous = layout.cardBoxes[i - 1];
      const current = layout.cardBoxes[i];
      if (width <= 680 || (width <= 960 && i === 2)) {
        expect(current.top - previous.bottom).toBeGreaterThanOrEqual(12);
      } else {
        expect(current.left - previous.right).toBeGreaterThanOrEqual(12);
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
  await expect(page).toHaveURL(/\/docs\/components\/select$/);
  const trigger = page.locator('#preview').getByRole('combobox', { name: '统计周期' });
  await expect(trigger).toHaveClass(/rw-themed-select-trigger/);
  await expect(page.locator('#preview select')).toHaveCount(0);
  await trigger.press('Enter');
  const menu = page.getByRole('listbox');
  await expect(menu).toBeVisible();
  await menu.getByRole('option', { name: '每月', exact: true }).click();
  await expect(trigger).toContainText('每月');
  await expect(trigger).toBeFocused();
  await page.locator('#preview').getByRole('button', { name: /View Code/ }).click();
  const code = page.locator('#preview pre:visible').first();
  await expect(code).toContainText('ThemedSelect');
  await expect(code).not.toContainText('<UI.Select ');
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

  const nav = page.getByRole('navigation', { name: '站点导航' });
  await nav.getByRole('link', { name: 'Agent UI', exact: true }).click();
  await expect(page).toHaveURL(/\/docs\/agent$/);
  await expect(page.locator('.ds-toc-inline')).toHaveCount(1);

  const sidebar = page.getByRole('navigation', { name: '组件目录' });
  await sidebar.getByRole('link', { name: /^Composer\b/ }).click();
  await expect(page).toHaveURL(/\/docs\/components\/composer$/);
  await expect(page.locator('.ds-toc-inline')).toHaveCount(1);
  expect(keyErrors).toEqual([]);
});

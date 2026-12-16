import { expect, test } from '@playwright/test';

test('examples expose all product scenes with the same site theme', async ({ page }) => {
  await page.goto('/#/examples');
  const samples = page.getByRole('navigation', { name: '业务样板' });
  await expect(samples.getByRole('link')).toHaveCount(3);
  await expect(page.locator('.workbench-examples')).toHaveAttribute('data-rw-recipe', 'product');
  await expect(page.locator('.pd-scene')).toHaveCount(0);
  await samples.getByRole('link', { name: '创作工具目录' }).click();
  const theme = page.locator('[data-rw-recipe=product]');
  await expect(theme.getByRole('heading', { level: 1 })).toHaveText('创作工具');
  await theme.getByRole('link', { name: '助手工作台' }).click();
  await expect(theme.getByRole('heading', { level: 1 })).toHaveText('城市夜班的三个选题');
  await theme.getByRole('link', { name: '选题管理' }).click();
  await expect(theme.getByRole('heading', { level: 1 })).toHaveText('选题管理');
  await theme.getByRole('button', { name: '新建选题' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.goBack();
  await expect(theme.getByRole('heading', { level: 1 })).toHaveText('城市夜班的三个选题');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await theme.getByRole('link', { name: '返回 Wild UI 示例' }).click();
  await expect(samples).toBeVisible();
});

test('one shared product palette drives the CTA across the three samples', async ({ page }) => {
  await page.goto('/#/patterns/product/tools');
  const theme = page.locator('.pd-scene');
  await expect(theme).not.toHaveAttribute('style', /--rw-product-brand/);
  const action = theme.locator('.rw-button[data-variant=primary]:visible');
  for (const [toggle, color] of [['切换至深色', 'rgb(255, 212, 59)'], ['切换至浅色', 'rgb(255, 212, 59)']]) {
    for (const name of ['工具目录', '助手工作台', '选题管理']) {
      await theme.getByRole('link', { name, exact: true }).click();
      await expect(action).toHaveCount(1);
      await expect(action).toHaveCSS('background-color', color);
    }
    await page.getByRole('button', { name: toggle }).click();
  }
});

for (const [width, height] of [[1440, 900], [820, 1180], [390, 844], [320, 640]]) {
  const mobile = width <= 752;
  test.describe('product scenes ' + width, () => {
    test.use({ viewport: { width, height }, hasTouch: width <= 820, isMobile: width <= 820 });

    test('directory: filter, favorite, preview, edit and empty-state recovery', async ({ page }) => {
      await page.goto('/#/patterns/product/tools');
      const search = page.getByRole('searchbox', { name: '搜索工具' });
      const star = page.getByRole('button', { name: '收藏九宫格切图' });
      await expect(star).toBeVisible();
      const target = await page.evaluate(() => matchMedia('(pointer: coarse)').matches) ? 44 : 40;
      expect((await star.boundingBox())?.width).toBeGreaterThanOrEqual(target);
      expect((await star.boundingBox())?.height).toBeGreaterThanOrEqual(target);
      if (target === 44) await star.tap();
      else {
        await star.focus();
        await expect(star).toBeFocused();
        await star.press('Space');
      }
      await expect(star).toHaveAttribute('aria-pressed', 'true');
      await page.getByRole('button', { name: '已收藏' }).click();
      await expect(page.locator('.pd-row')).toHaveCount(3);
      const tiles = page.getByRole('button', { name: /^九宫格切图/ });
      await expect(tiles.locator(':scope > svg')).toBeVisible();
      await tiles.click();
      const back = page.getByRole('button', { name: '返回目录' });
      if (mobile) await expect(back).toBeFocused();
      const apply = page.getByRole('button', { name: '预览切分' });
      await expect(apply).toBeInViewport();
      await apply.click();
      await expect(page.getByRole('img', { name: '切分成九张图的海湾插画' })).toBeVisible();
      if (mobile) { await back.click(); await expect(tiles).toBeFocused(); }
      await page.getByRole('button', { name: '文本', exact: true }).click();
      await search.fill('段落清理');
      await expect(page.locator('.pd-row')).toHaveCount(1);
      await page.getByRole('button', { name: /^段落清理/ }).click();
      const field = page.getByRole('textbox', { name: '待处理文本' });
      await field.fill(' Hello   \n\n    你好   ');
      await page.getByRole('button', { name: '清理段落' }).click();
      await expect(page.locator('.pd-detail output')).toHaveText('Hello\n你好');
      await field.fill('');
      await expect(page.getByRole('button', { name: '清理段落' })).toBeDisabled();
      if (mobile) await back.click();
      await search.fill('不存在的工具');
      await page.getByRole('button', { name: '查看全部工具' }).click();
      await expect(page.locator('.pd-row')).toHaveCount(6);
      await page.getByRole('button', { name: '切换至深色' }).click();
      await expect(page.locator('.pd-scene')).toHaveAttribute('data-rw-theme', 'dark');
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    });

    test('editorial desk: compact cards, filters, validation and editable rows', async ({ page }) => {
      await page.goto('/#/patterns/product/desk');
      const table = page.getByRole('region', { name: '本期选题' });
      await expect(table).toHaveAttribute('data-responsive', mobile ? 'cards' : 'scroll');
      const edit = table.getByRole('button', { name: /^编辑/ });
      await expect(edit).toHaveCount(6);
      const search = page.getByRole('textbox', { name: '搜索选题' });
      const filter = page.getByRole('combobox', { name: '筛选进度' });
      const reset = page.getByRole('button', { name: '重置', exact: true });
      const boxes = await Promise.all([search, filter, reset].map(control => control.boundingBox()));
      const heights = boxes.map(box => box!.height);
      expect(Math.max(...heights) - Math.min(...heights)).toBeLessThanOrEqual(1);
      expect(Math.abs(boxes[1]!.y - boxes[2]!.y)).toBeLessThanOrEqual(1);
      if (width <= 820) expect(Math.min(...heights)).toBeGreaterThanOrEqual(44);
      await search.fill('花市');
      await expect(edit).toHaveCount(1);
      await filter.click();
      await page.getByRole('option', { name: '采访中' }).click();
      await expect(table).toContainText('没有匹配的选题');
      await reset.click();
      await expect(edit).toHaveCount(6);
      await page.getByRole('button', { name: '新建选题' }).click();
      const dialog = page.getByRole('dialog');
      const title = dialog.getByRole('textbox', { name: '选题标题' });
      await title.fill('   ');
      await dialog.getByRole('button', { name: '创建选题' }).click();
      await expect(title).toHaveAttribute('aria-invalid', 'true');
      await expect(title).toHaveAccessibleDescription('请填写选题标题。');
      await expect(title).toBeFocused();
      await title.fill('沿江慢行');
      await dialog.getByRole('combobox', { name: '负责人' }).click();
      await page.getByRole('option', { name: '林青' }).click();
      await dialog.getByRole('button', { name: '创建选题' }).click();
      await expect(edit).toHaveCount(7);
      await search.fill('沿江慢行');
      await expect(table).toContainText('林青');
      await edit.click();
      await title.fill('取消的改动');
      await dialog.getByRole('button', { name: '取消' }).click();
      await expect(table).toContainText('沿江慢行');
      await edit.click();
      await title.fill('沿江夜行');
      await dialog.getByRole('button', { name: '保存修改' }).click();
      await expect(search).toHaveValue('');
      await expect(table).toContainText('沿江夜行');
      await expect(edit).toHaveCount(7);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
      expect(await table.evaluate(element => element.scrollWidth - element.clientWidth)).toBeLessThanOrEqual(1);
    });

    test('assistant: use local suggestions, draft isolation, mobile rail and keyboard', async ({ page }) => {
      await page.goto('/#/patterns/product/assistant');
      const compose = page.getByRole('textbox', { name: '给助手发消息' });
      const send = page.getByRole('button', { name: '发送', exact: true });
      const rail = page.getByRole('button', { name: '打开会话目录' });
      await expect(compose).toBeInViewport({ ratio: 1 });
      await expect(send).toBeInViewport({ ratio: 1 });
      if (width <= 820) expect((await send.boundingBox())?.height).toBeGreaterThanOrEqual(44);
      await send.click();
      await expect(page.getByRole('log')).toContainText('收好最后一根缆绳');
      await expect(compose).toHaveValue('');
      await compose.fill('我的草稿');
      if (mobile) {
        await rail.click();
        await expect(page.getByRole('searchbox', { name: '搜索会话' })).toBeFocused();
        await page.keyboard.press('Escape');
        await expect(rail).toBeFocused();
        await rail.click();
      }
      const search = page.getByRole('searchbox', { name: '搜索会话' });
      await search.fill('五月');
      await page.getByRole('button', { name: '五月刊封面文案' }).click();
      await expect(compose).toHaveValue('');
      await expect(compose).toBeFocused();
      if (mobile) await rail.click();
      await search.fill('');
      await page.getByRole('button', { name: '城市夜班的三个选题' }).click();
      await expect(compose).toHaveValue('我的草稿');
      await page.getByRole('link', { name: '工具目录', exact: true }).click();
      await page.getByRole('link', { name: '助手工作台', exact: true }).click();
      await expect(compose).toHaveValue('我的草稿');
      if (mobile) await rail.click();
      await page.getByRole('button', { name: '新建会话' }).click();
      await expect(compose).toHaveValue('');
      await page.getByRole('button', { name: '引用上下文' }).click();
      await page.getByRole('option', { name: /渡口手记/ }).click();
      await compose.fill('长消息'.repeat(50));
      await compose.press('Shift+Enter');
      await expect(page.getByRole('log')).not.toContainText('长消息');
      await compose.press('Enter');
      await expect(page.getByRole('log')).toContainText('@渡口手记');
      await expect(send).toBeInViewport({ ratio: 1 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    });
  });
}

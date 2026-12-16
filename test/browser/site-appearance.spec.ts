import { expect, test } from '@playwright/test';

test('docs preferences carry through site navigation, editing, and both playgrounds', async ({ page }) => {
  await page.goto('/docs/installation');
  const shell = page.locator('.ds-site > [data-rw-theme]');
  const mark = page.locator('.site-brand-mark');
  await expect(mark).toHaveCSS('box-shadow', 'rgb(17, 17, 17) 2px 2px 0px 0px');
  await page.getByRole('switch', { name: '暗色' }).press('Space');
  await page.getByRole('combobox', { name: '视觉强度' }).click();
  await page.getByRole('option', { name: '标准', exact: true }).click();

  for (const path of ['/docs/components', '/docs/components/slider', '/#/patterns/2.1',
    '/#/patterns/model-admin', '/#/patterns/ai-workbench', '/#/patterns/production-foundations', '/#/patterns/playground']) {
    await page.goto(path);
    await expect(shell).toHaveAttribute('data-rw-theme', 'dark');
    await expect(shell).toHaveAttribute('data-rw-recipe', 'product');
    await expect(shell).toHaveAttribute('data-rw-wildness', 'standard');
    await expect(mark).toHaveCSS('box-shadow', 'rgb(244, 243, 238) 2px 2px 0px 0px');
  }

  const live = page.locator('.lab-pair section > [data-rw-theme]');
  await expect(live).toHaveAttribute('data-rw-wildness', 'standard');
  await expect(live).toHaveAttribute('data-rw-theme', 'dark');
  await page.getByRole('switch', { name: '暗色' }).press('Space');
  await expect(live).toHaveAttribute('data-rw-theme', 'light');
  await expect(shell).toHaveAttribute('data-rw-theme', 'light');
  await page.getByRole('button', { name: '组件目录', exact: true }).click();
  const specimen = page.locator('[data-component="button"]');
  await expect(specimen.locator('xpath=ancestor::*[@data-rw-theme][1]')).toHaveAttribute('data-rw-wildness', 'standard');
  await expect(specimen.getByRole('button', { name: 'View Code' })).toBeEnabled();
});

test('editing panels and admin tables share the paper roles without overflowing a phone', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#/patterns/2.1');
  const panel = page.locator('.ed-panel').first();
  await expect(panel).toBeVisible();
  await expect(panel).toHaveCSS('border-top-width', '2px');
  await expect(panel).toHaveCSS('border-top-left-radius', '0px');
  await expect(panel).toHaveCSS('box-shadow', / 4px 4px 0px 0px$/);
  const key = page.getByRole('button', { name: '编辑草稿' });
  await key.click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(key).toBeFocused();
  for (const suffix of ['', '/virtual', '/pagination']) {
    await page.goto('/#/patterns/model-admin'+suffix);
    await expect(page.locator('.model-admin-filters')).toBeVisible();
    await expect(page.getByRole('textbox', { name: '筛选模型' })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  }
});

for (const [width, height, touch] of [
  [375, 812, true], [390, 844, true], [834, 1194, true], [1194, 834, true], [1440, 960, false],
] as const) {
  test('version search has keyboard focus clearance and wrapped actions at '+width+'px', async ({ browser, browserName, baseURL }) => {
    const context = await browser.newContext({baseURL, viewport:{width,height}, hasTouch:touch,
      isMobile:touch && browserName !== 'firefox', reducedMotion:'reduce'});
    const page = await context.newPage();
    try {
      await page.goto('/docs/components/branch-navigator');
      const caption = page.getByText('版本树 · 2', {exact:true});
      await caption.press('Enter');
      await caption.press('Tab');
      const search = page.getByRole('searchbox', {name:'搜索版本'});
      await expect(search).toBeFocused();
      const geometry = await search.evaluate(el=>{
        const details = el.closest('details')!, panel = el.closest('.rw-suite-panel')!;
        const rect = el.getBoundingClientRect();
        const style = getComputedStyle(el);
        const summary = details.querySelector('summary')!.getBoundingClientRect();
        const action = details.querySelector('button')!.getBoundingClientRect();
        const guard = panel.getBoundingClientRect();
        const outer = parseFloat(style.outlineWidth) + parseFloat(style.outlineOffset);
        return {focus:el.matches(':focus-visible'), ring:style.outlineStyle, outer,
          upper:rect.top-summary.bottom, lower:action.top-rect.bottom,
          room:Math.min(rect.left-guard.left,guard.right-rect.right) - outer,
          searchHeight:rect.height, buttonHeight:action.height, pageWidth:document.documentElement.scrollWidth};
      });
      expect(geometry.focus).toBe(true);
      expect(geometry.ring).toBe('solid');
      expect(geometry.outer).toBeGreaterThan(0);
      expect(geometry.upper).toBeGreaterThanOrEqual(11.9);
      expect(geometry.lower).toBeGreaterThanOrEqual(11.9);
      expect(Math.min(geometry.upper,geometry.lower)-geometry.outer).toBeGreaterThanOrEqual(4);
      expect(geometry.room).toBeGreaterThanOrEqual(4);
      expect(geometry.pageWidth).toBe(width);
      if (await page.evaluate(()=>matchMedia('(pointer:coarse)').matches)) {
        expect(geometry.searchHeight).toBeGreaterThanOrEqual(44);
        expect(geometry.buttonHeight).toBeGreaterThanOrEqual(44);
        const tool = page.locator('.docs-live-options .rw-button').first();
        expect((await tool.boundingBox())!.height).toBeGreaterThanOrEqual(44);
      }
      const navigation = page.locator('details').filter({has:caption});
      const keys = navigation.getByRole('button');
      if (width <= 390) {
        // Stress the existing production layout with longer labels instead of
        // altering the public demo or relying on one platform's font widths.
        await keys.evaluateAll(elements=>elements.forEach((key,index)=>{
          key.textContent = (index+1)+' · 这里是一条较长的版本说明，版本操作不足一行时应当自然换行';
        }));
        const [a,b] = await Promise.all([keys.first().boundingBox(), keys.last().boundingBox()]);
        expect(b!.y - (a!.y + a!.height)).toBeGreaterThanOrEqual(11.9);
        expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);
      }
      await search.fill('使用');
      await expect(keys).toHaveCount(1);
      await search.press('Tab');
      await expect(keys.first()).toBeFocused();
      await keys.first().press('Enter');
      await expect(keys.first()).toHaveAttribute('aria-pressed','true');
    } finally {
      await context.close();
    }
  });
}

test('reply and workflow JSON editing retain a visible gap before their actions', async ({ page }) => {
  await page.setViewportSize({width:390,height:844});
  for (const [route, label, inputName, buttonName] of [
    ['message-thread','讨论 · 1','回复','回复'],
    ['agent-studio','工作流版本与 JSON','Workflow JSON','导出 JSON'],
  ]) {
    await page.goto('/docs/components/'+route);
    const summary = page.getByText(label, {exact:true});
    await summary.press('Enter');
    const finish = page.getByRole('button',{name:buttonName,exact:true});
    const editor = page.getByRole('textbox',{name:inputName,exact:true});
    await editor.press('End');
    await expect(editor).toBeFocused();
    const [area, next] = await Promise.all([editor.boundingBox(),finish.boundingBox()]);
    const ring = await editor.evaluate(node=>{
      const style=getComputedStyle(node);return parseFloat(style.outlineWidth)+parseFloat(style.outlineOffset);
    });
    expect(ring).toBeGreaterThan(0);
    expect(next!.y-area!.y-area!.height-ring).toBeGreaterThanOrEqual(4);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(390);
  }
});

test('long form errors grow vertically without crowding the next action on a phone', async ({ page }) => {
  await page.setViewportSize({width:375,height:812});
  await page.goto('/docs/components/form');
  const form = page.getByRole('form',{name:'示例表单'});
  const save = form.getByRole('button',{name:'保存',exact:true});
  await save.press('Enter');
  const input = form.getByRole('textbox',{name:'模型名称'});
  await expect(input).toBeFocused();
  await expect(input).toHaveAttribute('aria-invalid','true');
  const error = form.locator('.rw-error');
  await expect(error).toHaveText('请输入模型名称');
  const short = (await error.boundingBox())!.height;
  await error.evaluate(el=>{
    el.textContent='请输入模型名称。名称将在多个环境中使用，请填写可辨认且不会与现有模型冲突的名称。'.repeat(2);
  });
  const [wrap, button] = await Promise.all([error.boundingBox(),save.boundingBox()]);
  expect(wrap!.height).toBeGreaterThan(short);
  expect(button!.y-wrap!.y-wrap!.height).toBeGreaterThanOrEqual(11.9);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(375);
});

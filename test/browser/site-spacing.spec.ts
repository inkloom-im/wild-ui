import { expect, test, type Locator, type Page } from '@playwright/test';

async function clearance(focused: Locator, next: Locator, min: number) {
  await expect(focused).toBeFocused();
  const stroke = await focused.evaluate(node => {
    const s=getComputedStyle(node);
    return s.outlineStyle==='none' ? 0 : parseFloat(s.outlineWidth)+parseFloat(s.outlineOffset);
  });
  expect(stroke).toBeGreaterThan(0);
  const [a,b]=await Promise.all([focused.boundingBox(),next.boundingBox()]);
  const space=Math.max(a!.x-b!.x-b!.width,b!.x-a!.x-a!.width,a!.y-b!.y-b!.height,b!.y-a!.y-a!.height);
  expect(space).toBeGreaterThanOrEqual(min-.1);
  expect(space-stroke).toBeGreaterThanOrEqual(4);
}
const scrollWidth = (page: Page) =>
  page.evaluate(()=>document.documentElement.scrollWidth);

for (const [width,height,touch] of [[390,844,true],[820,1180,true],[1440,950,false]] as const) {
  test('catalog, guide navigation and component fields keep focus clearance at '+width+'px', async ({browser,browserName,baseURL})=>{
    const ctx=await browser.newContext({baseURL,viewport:{width,height},hasTouch:touch,
      isMobile:touch&&browserName!=='firefox',reducedMotion:'reduce'});
    const page=await ctx.newPage();
    try {
      for(const path of ['/docs/components','/docs/ai-elements']){
        await page.goto(path);
        const group=page.locator('.ds-group').filter({has:page.locator('li:nth-child(2)')}).first();
        const a=group.getByRole('link').first(),b=group.getByRole('link').nth(1);
        await a.press('Tab');
        await clearance(b,a,8);
        expect(await scrollWidth(page)).toBe(width);
      }
      await page.goto('/docs/components/text-field');
      const label=page.locator('.specimen-stage .rw-label');
      const field=page.getByRole('textbox',{name:'项目名称'});
      const [a,b]=await Promise.all([label.boundingBox(),field.boundingBox()]);
      expect(b!.y-a!.y-a!.height).toBeGreaterThanOrEqual(7.9);
      await page.goto('/#/patterns/navigation');
      const command=page.getByRole('button',{name:'打开命令面板'});
      await expect(command).toBeVisible();
      if(width===390){
        await command.press('Tab');
        await clearance(page.getByRole('button',{name:'打开导航'}),command,12);
      }
      expect(await scrollWidth(page)).toBe(width);
    }finally{await ctx.close();}
  });
}

test('business links, modal triggers and file navigation stay distinct from adjacent controls',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto('/docs/components/data-table');
  const table=page.locator('.specimen-stage .rw-data-table').first();
  const link=page.getByRole('link',{name:/试用列配置/});
  const [a,b]=await Promise.all([table.boundingBox(),link.boundingBox()]);
  expect(b!.y-a!.y-a!.height).toBeGreaterThanOrEqual(11.9);
  await page.goto('/docs/components/server-data-table');
  const frame=page.locator('.rw-data-table').first();
  const paging=page.locator('.rw-server-table-paging');
  await expect(paging).toBeVisible();
  const [c,d]=await Promise.all([frame.boundingBox(),paging.boundingBox()]);
  expect(d!.y-c!.y-c!.height).toBeGreaterThanOrEqual(11.9);
  await page.goto('/docs/components/diff-view');
  const first=page.getByRole('button',{name:'调用代码',exact:true});
  const second=page.getByRole('button',{name:'服务文案',exact:true});
  await first.press('Tab');
  await clearance(second,first,8);
  await second.press('Enter');
  await expect(second).toHaveAttribute('aria-pressed','true');
  await page.goto('/#/patterns/ai-workbench');
  const file=page.locator('.rw-file-tree .rw-file-tree-row').first();
  await file.press('Shift');
  await expect(file).toBeFocused();
  await expect(file).toHaveCSS('outline-offset','-2px');
  expect(await scrollWidth(page)).toBe(390);
});

test('workspaces and site form tools reserve room at group boundaries',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto('/docs/components/form-studio');
  const field=page.locator('.rw-designer > aside:nth-of-type(2) > label').first();
  await expect(field).toBeVisible();
  expect(parseFloat(await field.evaluate(n=>getComputedStyle(n).rowGap))).toBeGreaterThanOrEqual(8);
  await page.goto('/docs/components/workspace-nav');
  const groups=page.locator('.rw-workspace-nav details[open]').first();
  const summary=groups.locator('summary');
  const home=groups.getByRole('button',{name:'Home',exact:true});
  await summary.press('Tab');
  await clearance(home,summary,12);
  const tab=page.locator('.rw-workspace-nav [draggable=true]').first();
  const homeTab=tab.getByRole('button',{name:'Home',exact:true});
  const menu=tab.getByRole('button',{name:/^标签菜单\s*Home$/});
  await homeTab.press('Tab');
  await clearance(menu,homeTab,8);
  expect(await scrollWidth(page)).toBe(390);
});


test('dense API navigation keeps focus inside a row while independent page actions keep a gap',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto('/#/patterns/api');
  const link=page.locator('.lab-reference aside nav a').first();
  await link.press('Shift');
  await expect(link).toBeFocused();
  await expect(link).toHaveCSS('outline-width','2px');
  await expect(link).toHaveCSS('outline-offset','-2px');
  await page.goto('/#/patterns/v1');
  const tabs=page.getByRole('group',{name:'已打开页面'});
  const key=tabs.getByRole('button',{name:'高级编辑'});
  const pin=tabs.getByRole('button',{name:'固定'});
  await key.press('Tab');
  await clearance(pin,key,8);
});


test('scrolling dialog retains the actual outline with room at its clipping edge',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto('/#/patterns/production-foundations');
  await page.getByRole('button',{name:'Review configuration',exact:true}).press('Enter');
  const dialog=page.getByRole('dialog',{name:'Review configuration'});
  const input=dialog.getByRole('textbox',{name:'Configuration name'});
  await expect(input).toBeFocused();
  const room=await input.evaluate(el=>{
    const clip=el.closest('.rw-dialog-body')!, outer=clip.getBoundingClientRect(), inner=el.getBoundingClientRect();
    const style=getComputedStyle(el);
    const spread=parseFloat(style.outlineWidth)+parseFloat(style.outlineOffset);
    return Math.min(inner.left-outer.left-clip.clientLeft,outer.left+clip.clientLeft+clip.clientWidth-inner.right)-spread;
  });
  expect(room).toBeGreaterThanOrEqual(4);
});

async function toolbarFaces(row: Locator, selectors: string, count: number, target: number, exact = true) {
  const faces = row.locator(selectors);
  await expect(faces).toHaveCount(count);
  await expect(faces.first()).toBeVisible();
  const sizes = await faces.evaluateAll(items => items.map(node => {
    const box = node.getBoundingClientRect(), style = getComputedStyle(node);
    // The no-blur painted rim is part of the resting silhouette. Focus/press
    // should not be mistaken for a permanently taller control.
    const rim = Math.max(0, ...style.boxShadow.split(/,(?![^()]*\))/)
      .filter(layer => !layer.includes('inset'))
      .map(layer => (layer.match(/-?[\d.]+px/g) ?? []).map(parseFloat))
      .filter(([, , blur]) => blur === 0)
      .map(([, y, , spread]) => y + (spread || 0)));
    return { h: box.height, w: box.width, top: box.top, bottom: box.bottom,
      center: (box.top + box.bottom) / 2, visualBottom: box.bottom + rim,
      motion: style.transform, contact: node.hasAttribute('data-rw-contact') };
  }));
  for (const [i, face] of sizes.entries()) {
    expect(face.motion).toBe('none');
    expect(face.contact).toBe(false);
    if (exact) expect(face.h).toBeCloseTo(target, 1);
    else expect(face.h).toBeGreaterThanOrEqual(target - .1);
    for (const other of sizes.slice(i + 1)) {
      // Wrapped controls belong to another row; compare only physical neighbors.
      if (Math.min(face.bottom, other.bottom) - Math.max(face.top, other.top) < Math.min(face.h, other.h) / 2) continue;
      expect(face.h).toBeCloseTo(other.h, 1);
      expect(face.bottom).toBeCloseTo(other.bottom, 1);
      expect(face.center).toBeCloseTo(other.center, 1);
      expect(Math.abs(face.visualBottom - other.visualBottom)).toBeLessThanOrEqual(1.1);
    }
  }
  return sizes;
}
for (const [width,height,touch] of [[390,844,true],[820,1180,true],[1440,950,false]] as const) {
  test('site toolbars share a resting face height and edge at '+width+'px',async({browser,browserName,baseURL})=>{
    const ctx=await browser.newContext({baseURL,viewport:{width,height},hasTouch:touch,
      isMobile:touch&&browserName!=='firefox',reducedMotion:'reduce'});
    const page=await ctx.newPage();
    try {
      await page.goto('/docs/components/branch-navigator');
      const scenes=page.getByRole('group',{name:'示例类型'});
      const advanced=scenes.getByRole('button',{name:'进阶组合'});
      await expect(advanced).toBeVisible();
      const coarse=await page.evaluate(()=>matchMedia('(pointer: coarse)').matches);
      if(browserName!=='firefox') expect(coarse).toBe(touch);
      const standard=coarse ? 44 : 40;
      await advanced.click();
      await page.mouse.move(0,0);
      const pairing=scenes.getByRole('combobox',{name:'组合组件'});
      await expect(pairing).toBeVisible();
      const faces=await toolbarFaces(scenes,'button',4,standard);
      expect(faces[3].w).toBeGreaterThan(faces[1].w);
      if (width===390) expect(faces[3].top).toBeGreaterThan(faces[0].bottom);
      if (width===1440) expect(faces[3].center).toBeCloseTo(faces[0].center,1);
      const labelSpace=await pairing.evaluate(node=>{
        const label=node.ownerDocument.getElementById(node.getAttribute('aria-labelledby')!);
        return node.getBoundingClientRect().top-label!.getBoundingClientRect().bottom;
      });
      expect(labelSpace).toBeGreaterThanOrEqual(7.9);
      await pairing.press('Space');
      await expect(page.getByRole('listbox').getByRole('option',{name:'Badge',exact:true})).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(pairing).toBeFocused();
      await scenes.getByRole('button',{name:'业务场景'}).click();
      await page.mouse.move(0,0);
      await toolbarFaces(scenes,'button',4,standard);
      await toolbarFaces(page.locator('.docs-live-options'),'button',3,standard);
      const code=await toolbarFaces(page.locator('.docs-live-playground .docs-example-actions').first(),'button',2,44);
      expect(code[1].w).toBeCloseTo(code[1].h,1);
      expect(await scrollWidth(page)).toBe(width);

      await page.goto('/#/patterns/api');
      await expect(page.getByRole('combobox',{name:'文档版本'})).toBeVisible();
      await toolbarFaces(page.locator('.lab-reference-tools'),'button,a',4,standard);
      await page.goto('/#/patterns/playground');
      await expect(page.getByRole('button',{name:'JSX',exact:true})).toBeVisible();
      await toolbarFaces(page.locator('.lab-actions').first(),'button',7,standard);
      await toolbarFaces(page.locator('.lab-actions').nth(1),'button',2,standard);

      await page.goto('/#/patterns/production-foundations');
      await expect(page.getByRole('button',{name:'Review configuration',exact:true})).toBeVisible();
      await toolbarFaces(page.locator('.docs-production-action-group'),'button',2,44);
      // Intentional tab specimen: its badge may set a taller intrinsic face.
      await toolbarFaces(page.getByRole('tablist',{name:'Configuration'}),'button',2,40,false);
      await page.goto('/#/patterns/model-admin');
      await expect(page.getByRole('button',{name:'新增模型'})).toBeVisible();
      const modelFace=coarse ? 52 : 44; // 8px frame around its 44px inner touch segment.
      await toolbarFaces(page.locator('.model-admin-filters .rw-filter-bar-fields'),'.rw-input,.rw-range-trigger,.rw-segmented-track',3,modelFace);
      await toolbarFaces(page.locator('.model-admin-action-keys'),'button',2,modelFace);
      await toolbarFaces(page.getByRole('group',{name:'模拟表格状态'}),'button',4,standard);
      expect(await scrollWidth(page)).toBe(width);
    }finally{await ctx.close();}
  });
}

test('opened date, composer and saved-view controls use one face and keep the touch lanes usable',async({browser,browserName,baseURL})=>{
  const ctx=await browser.newContext({baseURL,viewport:{width:390,height:844},hasTouch:true,
    isMobile:browserName!=='firefox',reducedMotion:'reduce'});
  const page=await ctx.newPage();
  try{
    await page.goto('/docs/components/composer');
    const composer=page.locator('.specimen-stage .rw-composer-bar').first();
    await expect(composer).toBeVisible();
    const faces=composer.locator('button');
    expect(await faces.count()).toBeGreaterThan(1);
    await toolbarFaces(composer,'button',await faces.count(),44);

    await page.goto('/#/patterns/model-admin');
    await page.getByRole('button',{name:'高级筛选',exact:true}).press('Enter');
    const filters=page.getByRole('group',{name:'高级筛选'}).locator('.rw-tool-row').first();
    const auxiliary=await page.evaluate(()=>matchMedia('(pointer:coarse)').matches)?44:40;
    await toolbarFaces(filters,'button',2,auxiliary);
    await page.getByRole('button',{name:'高级筛选',exact:true}).press('Enter');
    await page.getByRole('button',{name:'保存视图',exact:true}).press('Enter');
    const views=page.getByRole('group',{name:'保存视图'}).locator('.rw-tool-row').first();
    await toolbarFaces(views,'input,button',2,auxiliary);
    await page.getByRole('button',{name:'保存视图',exact:true}).press('Enter');

    await page.locator('button.rw-range-trigger').first().press('Enter');
    const dialog=page.locator('.rw-range-panel');
    await expect(dialog).toBeVisible();
    const time=dialog.locator('.rw-range-time').first();
    const [clockInput,clockKey]=await toolbarFaces(time,'input,button',2,auxiliary);
    expect(clockKey.w).toBeGreaterThanOrEqual(clockInput.h-.1);
    await time.getByRole('button').press('Enter');
    await expect(page.locator('.rw-range-time-menu')).toBeVisible();
    await toolbarFaces(page.locator('.rw-range-time-hours'),'button',2,auxiliary);
    await page.keyboard.press('Escape');
    await expect(page.locator('.rw-range-time-menu')).toBeHidden();
    await expect(dialog).toBeVisible();
    expect(await scrollWidth(page)).toBe(390);

    await page.goto('/docs/components/form-studio');
    const studio=page.locator('.rw-form-studio-toolbar').first();
    const versions=studio.getByRole('group',{name:'历史版本'});
    const first=versions.getByRole('button',{name:'v1',exact:true});
    await expect(first).toBeVisible();
    const old=await first.boundingBox();
    expect(old!.height).toBeGreaterThanOrEqual(auxiliary-.1);
    if (auxiliary===44) expect(old!.width).toBeGreaterThanOrEqual(43.9);
    await studio.getByRole('button',{name:'保存版本',exact:true}).press('Enter');
    await expect(versions.getByRole('button',{name:'v2',exact:true})).toHaveAttribute('aria-pressed','true');
    await first.press('Enter');
    await expect(first).toHaveAttribute('aria-pressed','true');
  }finally{await ctx.close();}
});

async function contents(face: Locator) {
  await expect(face).toBeVisible();
  return face.evaluate(node => {
    const r=node.getBoundingClientRect(), style=getComputedStyle(node);
    const start=parseFloat(style.paddingInlineStart), end=parseFloat(style.paddingInlineEnd);
    const before=parseFloat(style.paddingBlockStart), after=parseFloat(style.paddingBlockEnd);
    const value=node.querySelector('.rw-themed-select-value');
    const glyph=node.querySelector('.rw-combobox-chevron');
    const text=document.createRange();
    text.selectNodeContents(value ?? node);
    const textBox=value || node.localName==='button' ? text.getBoundingClientRect() : null;
    const arrow=glyph?.getBoundingClientRect();
    const line=parseFloat(style.lineHeight);
    let nativeLineFloor: number | null = null;
    let inkRoom: number | null = null;
    if (node instanceof HTMLInputElement && /^(text|search|url|email|tel|password)$/.test(node.type)) {
      // Gecko can clamp a native single-line editor to its font's normal
      // leading, even when appearance is none. Measure that control's
      // actual minimum without granting a fixed cross-browser tolerance.
      const previous=node.style.getPropertyValue('line-height');
      const priority=node.style.getPropertyPriority('line-height');
      try {
        node.style.setProperty('line-height','1px','important');
        nativeLineFloor=parseFloat(getComputedStyle(node).lineHeight);
      } finally {
        if(previous) node.style.setProperty('line-height',previous,priority);
        else node.style.removeProperty('line-height');
      }
      const canvas=document.createElement('canvas').getContext('2d')!;
      const restored=getComputedStyle(node);
      canvas.font=restored.fontStyle+' '+restored.fontWeight+' '+restored.fontSize+' '+restored.fontFamily;
      const ink=canvas.measureText(node.value || node.placeholder);
      const inner=r.height-before-after-parseFloat(restored.borderBlockStartWidth)-parseFloat(restored.borderBlockEndWidth);
      inkRoom=inner-Math.max(line,ink.actualBoundingBoxAscent+ink.actualBoundingBoxDescent);
    }
    return { h:r.height,w:r.width, x:r.x, right:r.right, center:(r.top+r.bottom)/2,
      start,end,before,after,font:parseFloat(style.fontSize),line,nativeLineFloor,inkRoom,
      gap:parseFloat(style.columnGap), hiddenValue:!!value&&value.scrollWidth>value.clientWidth+1,
      optical:textBox?.height ? Math.abs((textBox.top+textBox.bottom-r.top-r.bottom)/2) : 0,
      arrowInset:arrow ? r.right-arrow.right : null,
      arrowClearance:arrow&&textBox?.width ? arrow.left-textBox.right : null };
  });
}

function expectToolbarLine(face: Awaited<ReturnType<typeof contents>>, designLine: number) {
  if(face.nativeLineFloor===null) expect(face.line).toBeCloseTo(designLine,1);
  else {
    expect(face.nativeLineFloor).toBeGreaterThan(0);
    expect(face.line).toBeCloseTo(Math.max(designLine,face.nativeLineFloor),1);
    expect(face.inkRoom).toBeGreaterThanOrEqual(0);
  }
}

for (const [width,height,touch] of [[390,844,true],[820,1180,true],[1440,950,false]] as const) {
  test('single-line toolbars align text, insets and arrow at 1x in '+width+'px',async({browser,browserName,baseURL})=>{
    const ctx=await browser.newContext({baseURL,viewport:{width,height},hasTouch:touch,
      isMobile:touch&&browserName!=='firefox',deviceScaleFactor:1,reducedMotion:'reduce'});
    const page=await ctx.newPage();
    try {
      await page.goto('/#/patterns/model-admin');
      const advanced=page.getByRole('button',{name:'高级筛选',exact:true});
      await advanced.press('Enter');
      const filters=page.getByRole('group',{name:'高级筛选'});
      const select=filters.getByRole('combobox',{name:'条件组合',exact:true});
      const add=filters.getByRole('button',{name:'添加条件',exact:true});
      const coarse=await page.evaluate(()=>matchMedia('(pointer:coarse)').matches);
      const effect=coarse?44:40;
      const pair = async (first: Locator, second: Locator) => {
        const [a,b]=await Promise.all([contents(first),contents(second)]);
        expect(a.h).toBeCloseTo(effect,1);
        expect(b.h).toBeCloseTo(effect,1);
        expect(a.center).toBeCloseTo(b.center,1);
        expect(a.start).toBeCloseTo(14,1);
        expect(b.start).toBeCloseTo(14,1);
        expect(b.end).toBeCloseTo(14,1);
        expect(a.before).toBeCloseTo(4,1);
        expect(b.before).toBeCloseTo(a.before,1);
        expect(b.after).toBeCloseTo(a.after,1);
        expect(a.font).toBe(coarse?16:14);
        expect(b.font).toBe(a.font);
        expect(b.line).toBeCloseTo(a.font*1.25,1);
        expectToolbarLine(a,b.line);
        expect(a.optical).toBeLessThanOrEqual(1.5);
        expect(b.optical).toBeLessThanOrEqual(1.5);
        if(width===1440) expect(a.w).toBeCloseTo(384,1);
        return a;
      };
      const a=await pair(select,add);
      expect(a.arrowInset).toBeGreaterThanOrEqual(12);
      expect(a.arrowInset).toBeLessThanOrEqual(19);
      expect(a.arrowClearance).toBeGreaterThanOrEqual(8);
      expect(a.hiddenValue).toBe(false);
      await select.press('Enter');
      await page.getByRole('option',{name:'任一满足 · OR',exact:true}).click();
      await expect(select).toContainText('任一满足 · OR');
      expect((await pair(select,add)).hiddenValue).toBe(false);
      await advanced.press('Enter');

      const saved=page.getByRole('button',{name:'保存视图',exact:true});
      await saved.press('Enter');
      const views=page.getByRole('group',{name:'保存视图',exact:true});
      const name=views.getByRole('textbox',{name:'视图名称'});
      const save=views.getByRole('button',{name:'保存当前视图',exact:true});
      const sample='活跃模型 · Active view';
      await name.fill(sample);
      await pair(name,save);
      await name.press('Tab');
      await expect(save).toBeFocused();
      await expect(name).toHaveValue(sample);
      expect(await scrollWidth(page)).toBe(width);

      await page.goto('/#/patterns/system');
      const comfortable=page.getByRole('radio',{name:'舒适',exact:true});
      await comfortable.press('ArrowRight');
      await page.getByRole('radio',{name:'English',exact:true}).press('Space');
      const search=page.getByRole('searchbox',{name:'Search models',exact:true});
      const reset=page.getByRole('button',{name:'Reset',exact:true});
      const [field,key]=await Promise.all([contents(search),contents(reset)]);
      expect(field.h).toBe(coarse?44:36);
      expect(key.h).toBeCloseTo(field.h,1);
      expect(field.start).toBe(12);
      expect(key.start).toBe(12);
      expectToolbarLine(field,key.line);
      expect(key.gap).toBe(8);
      expect(await scrollWidth(page)).toBe(width);

      await page.goto('/#/patterns/production-foundations');
      const notify=page.getByRole('button',{name:'Notify',exact:true});
      const icon=await contents(notify);
      expect(icon.h).toBe(44);
      expect(icon.w).toBeCloseTo(44,1);
      expect(icon.start).toBe(0);

      await page.goto('/docs/components/branch-navigator');
      const scenes=page.getByRole('group',{name:'示例类型'});
      const advancedScene=scenes.getByRole('button',{name:'进阶组合',exact:true});
      await advancedScene.press('Enter');
      const badge=scenes.getByRole('combobox',{name:'组合组件',exact:true});
      for(const toggle of ['紧凑','深色']){
        await page.getByRole('button',{name:toggle,exact:true}).first().press('Enter');
        const [action,selection]=await Promise.all([contents(advancedScene),contents(badge)]);
        expect(selection.font).toBe(action.font);
        expect(selection.line).toBeCloseTo(action.line,1);
        expect(selection.start).toBeCloseTo(action.start,1);
        expect(selection.hiddenValue).toBe(false);
      }
      expect(await scrollWidth(page)).toBe(width);
    } finally { await ctx.close(); }
  });
}

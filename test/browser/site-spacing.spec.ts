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

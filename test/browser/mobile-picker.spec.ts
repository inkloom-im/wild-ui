import { expect, test, type Locator, type Page } from '@playwright/test';

async function swipe(page: Page, wheel: Locator, direction: -1 | 1) {
  const cdp = await page.context().newCDPSession(page);
  const bounds = (await wheel.boundingBox())!;
  const x = Math.round(bounds.x + bounds.width / 2);
  const from = Math.round(bounds.y + bounds.height / 2 - direction * 46);
  const send = (type: 'touchStart'|'touchMove'|'touchEnd', y: number) => cdp.send('Input.dispatchTouchEvent',{
    type,touchPoints:type==='touchEnd'?[]:[{x,y,id:1,radiusX:2,radiusY:2}],
  });
  try{
    await send('touchStart',from);
    for(let i=1;i<=8;i++) await send('touchMove',from + direction * 11 * i);
    await send('touchEnd',from + direction * 88);
  } finally {await cdp.detach();}
}

test('public component page exposes the Wild wheel with keyboard and pointer selection', async ({page},info) => {
  await page.goto('/docs/components/mobile-picker');
  const picker=page.getByRole('listbox',{name:'工作区',exact:true}).first();
  await expect(picker).toBeVisible({timeout:20000});
  await expect(picker.locator('select')).toHaveCount(0);
  await expect(picker.getByRole('option',{name:'Atlas',selected:true})).toBeVisible();
  await picker.press('ArrowDown');
  const birch=picker.getByRole('option',{name:'Birch',exact:true});
  await expect(birch).toHaveAttribute('aria-selected','true');
  await expect(picker).toHaveAttribute('aria-activedescendant',(await birch.getAttribute('id'))!);
  await expect(picker).toBeFocused();
  await picker.getByRole('option',{name:'Atlas',exact:true}).click();
  await expect(picker.getByRole('option',{name:'Atlas',selected:true})).toBeVisible();
  expect(await picker.evaluate(node=>node.clientHeight)).toBe(132);
  await picker.screenshot({path:info.outputPath('mobile-picker-docs-desktop.png')});
});

for(const [width,height] of [[390,844],[834,1194],[1194,834]]){
  test('live touch demo scrolls in both directions at '+width+'x'+height,async({browser,baseURL},info)=>{
    const context=await browser.newContext({baseURL,viewport:{width,height},isMobile:true,hasTouch:true,
      deviceScaleFactor:2,reducedMotion:'reduce'});
    try{
      const page=await context.newPage();
      await page.addInitScript(dark=>localStorage.setItem('wild-docs:theme',dark?'dark':'light'),width!==834);
      await page.goto('/#/patterns/1.1');
      await page.getByRole('navigation',{name:'功能区'}).getByText('移动端',{exact:true}).tap();
      await page.getByRole('button',{name:'快捷操作',exact:true}).tap();
      await page.getByRole('button',{name:'定时任务',exact:true}).tap();
      const dialog=page.getByRole('dialog',{name:'定时任务',exact:true});
      const wheel=dialog.getByRole('listbox',{name:'时',exact:true});
      const selected=async()=>Number(await wheel.getByRole('option',{selected:true}).textContent());
      await expect(wheel.getByRole('option',{name:'08',selected:true})).toBeVisible();
      await wheel.scrollIntoViewIfNeeded();
      await swipe(page,wheel,-1);
      await expect.poll(selected).toBeGreaterThan(8);
      const higher=await selected();
      await swipe(page,wheel,1);
      await expect.poll(selected).toBeLessThan(higher);
      const hour=await selected();
      expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);
      await expect(dialog.locator('select')).toHaveCount(0);
      await dialog.locator('.rw-picker').screenshot({path:info.outputPath('mobile-picker-'+width+'-'+height+'.png')});
      await dialog.getByRole('button',{name:'关闭',exact:true}).tap();
      await expect(page.getByText(new RegExp('移动控制台 · '+hour+' 时 30 分'))).toBeVisible();
    }finally{await context.close();}
  });
}

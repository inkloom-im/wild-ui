import { expect, test } from '@playwright/test';

for (const width of [390, 1440]) {
  test(`accordion width stays pinned and press/keyboard work at ${width}px`, async ({page},info)=>{
    await page.setViewportSize({width,height:850});
    await page.goto('/#/components/accordion');
    const root=page.locator('.specimen-stage .rw-accordion');
    const first=root.getByRole('button',{name:'默认规则'});
    const second=root.getByRole('button',{name:'审计记录'});
    const original=(await root.boundingBox())!;
    const key=(await first.boundingBox())!;
    await expect(first).toHaveCSS('box-shadow','none');
    await expect(first).not.toHaveCSS('background-color','rgb(239, 236, 230)');
    await page.mouse.move(key.x+key.width/2,key.y+key.height/2);
    await page.mouse.down();
    await expect(first).toHaveCSS('transform','matrix(1, 0, 0, 1, 0, 1.5)');
    await page.mouse.up();
    await expect(first).toHaveAttribute('aria-expanded','true');
    await expect(root.getByText('编辑后只影响新提交的任务。')).toBeVisible();
    await expect.poll(async()=> (await root.boundingBox())!.height).toBeGreaterThan(original.height+25);
    expect((await root.boundingBox())!.width).toBeCloseTo(original.width,1);
    expect((await first.boundingBox())!.width).toBeCloseTo(key.width,1);
    await expect(first).toHaveCSS('background-color','rgb(239, 236, 230)');
    await expect(first).toHaveCSS('box-shadow','none');
    await first.press('Tab');
    await expect(second).toBeFocused();
    await second.press('Enter');
    await expect(second).toHaveAttribute('aria-expanded','true');
    await expect(first).toHaveAttribute('aria-expanded','true');
    if(width===390) await root.screenshot({path:info.outputPath('accordion-mobile.png'),animations:'disabled'});
    await page.emulateMedia({reducedMotion:'reduce'});
    await expect(first).toHaveCSS('transition-duration','0s');
    await expect(root.locator('.rw-accordion-panel').first()).toHaveCSS('transition-duration','0s');
    await first.press('Space');
    await expect(first).toHaveAttribute('aria-expanded','false');
    await expect(root.getByText('编辑后只影响新提交的任务。')).toBeHidden();
    expect((await root.boundingBox())!.width).toBeCloseTo(original.width,1);
  });
}

test('accordion uses plus/minus and reserves the panel height immediately on expansion', async ({page})=>{
  await page.goto('/#/components/accordion');
  const root=page.locator('.specimen-stage .rw-accordion');
  const button=root.getByRole('button',{name:'默认规则'});
  const stem=button.locator('.rw-accordion-sign-stem');
  const panel=root.locator('.rw-accordion-panel').first();
  await expect(stem).toHaveCSS('opacity','1');
  await button.press('Enter');
  await expect(stem).toHaveCSS('opacity','0');
  await expect(panel.getByText('失败重试：最多 2 次')).toBeVisible();
  const height=await panel.evaluate(el=>el.getBoundingClientRect().height);
  await expect(panel).toHaveCSS('transition-duration','0s');
  expect(await panel.evaluate(el=>el.getBoundingClientRect().height)).toBe(height);
  await page.emulateMedia({reducedMotion:'reduce'});
  await expect(panel.locator('.rw-accordion-copy')).toHaveCSS('animation-name','none');
  await button.press('Space');
  await expect(panel).toBeHidden();
  await expect(stem).toHaveCSS('opacity','1');
});

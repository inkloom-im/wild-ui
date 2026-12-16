import { expect, test } from '@playwright/test';

test('the existing home and AI catalog separate a quiet section from navigable entries', async ({page}) => {
  await page.setViewportSize({width:1440,height:940});
  await page.goto('/');
  await expect(page.getByRole('heading', { name: '交互示例', exact: true, level: 2 })).toBeVisible();
  const cards = page.locator('.home-showcase .docs-example');
  await expect(cards.nth(0)).toHaveCSS('border-top-width','2px');
  await expect(cards.nth(1)).toHaveCSS('border-top-width','1px');
  await expect(cards.nth(1)).toHaveCSS('box-shadow','none');
  await page.goto('/docs/ai-elements');
  const entry = page.locator('.ds-group .rw-nav-key').first();
  await expect(entry).toHaveCSS('border-top-width','1px');
  expect(await entry.evaluate(el=>getComputedStyle(el,'::after').content)).toContain('→');
  await page.keyboard.press('Tab');
  await entry.focus();
  await expect(entry).toHaveCSS('outline-width','2px');
});

for (const scheme of ['light','dark'] as const) {
  test(`the real ${scheme} workbench keeps disabled send quiet and the enabled one dominant`, async ({page})=>{
    await page.setViewportSize({width:1440,height:940});
    await page.addInitScript(value=>localStorage.setItem('wild-docs:theme',value),scheme);
    await page.goto('/#/patterns/ai-workbench');
    const area = page.locator('.ai-review-conversation');
    const send = area.getByRole('button',{name:'发送',exact:true});
    await expect(send).toBeDisabled();
    await expect(send).toHaveCSS('background-color',scheme==='light'?'rgb(239, 236, 230)':'rgb(51, 43, 37)');
    await expect(send).toHaveCSS('box-shadow','none');
    await expect(area).toHaveCSS('border-top-width','2px');
    await expect(page.locator('.ai-review-files')).toHaveCSS('border-top-width','1px');
    const field=area.getByPlaceholder('描述任务、约束与交付形式…',{exact:true});
    await field.fill('这段仅用于本地界面测试，不发送');
    await expect(send).toBeEnabled();
    await expect(send).toHaveCSS('background-color',scheme==='light'?'rgb(255, 90, 54)':'rgb(255, 129, 95)');
  });
}

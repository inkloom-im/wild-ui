import { expect, test } from '@playwright/test';

test('sources disclose by keyboard with real links and a readable no-link record', async ({page})=>{
  await page.goto('/#/components/sources');
  const trigger=page.getByRole('button',{name:'来源 (3)'});
  const list=page.getByRole('list',{name:'来源'});
  await expect(trigger).toHaveAttribute('aria-expanded','false');
  await trigger.press('Enter');
  await expect(trigger).toHaveAttribute('aria-expanded','true');
  const w3c=list.getByRole('link',{name:/WAI-ARIA/});
  await expect(w3c).toHaveAttribute('href','https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/');
  await expect(w3c).toHaveAttribute('rel','noreferrer noopener');
  await page.keyboard.press('Tab');
  await expect(w3c).toBeFocused();
  await expect(list.getByText('本地设计评审记录')).toBeVisible();
  await expect(list.getByRole('link',{name:/本地设计评审/})).toHaveCount(0);
});

test('sources expand and collapse without horizontal overflow on mobile', async ({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto('/#/components/sources');
  const trigger=page.getByRole('button',{name:'来源 (3)'});
  const list=page.getByRole('list',{name:'来源'});
  await trigger.click();
  await expect(list.getByRole('listitem')).toHaveCount(3);
  expect(await page.locator('body').evaluate(node=>node.scrollWidth)).toBeLessThanOrEqual(390);
  await trigger.click();
  await expect(list).toBeHidden();
});

test('Product source key presses and settles on a quieter face without framing every source', async ({page}, info) => {
  await page.goto('/#/components/sources');
  const trigger = page.getByRole('button',{name:'来源 (3)'});
  await expect(page.locator('.docs-shell')).toHaveAttribute('data-rw-recipe','product');
  await expect(trigger).toHaveCSS('box-shadow','none');
  const closedFace = await trigger.evaluate(el=>getComputedStyle(el).backgroundColor);
  const box = (await trigger.boundingBox())!;
  await page.mouse.move(box.x + box.width/2, box.y + box.height/2);
  await page.mouse.down();
  await expect(trigger).toHaveCSS('transform','matrix(1, 0, 0, 1, 0, 1.5)');
  await page.mouse.up();
  await expect(trigger).toHaveAttribute('aria-expanded','true');
  await expect(trigger).toHaveCSS('box-shadow','none');
  await expect(trigger).not.toHaveCSS('background-color',closedFace);
  const message = page.locator('.rw-chat-log > ol > li');
  await expect(message.getByText('助手',{exact:true})).toBeVisible();
  await expect(message).toHaveCSS('border-inline-start-width','0px');
  const items = page.getByRole('list',{name:'来源'}).getByRole('listitem');
  for (const item of await items.all()) {
    await expect(item).toHaveCSS('border-inline-start-width','0px');
    await expect(item).toHaveCSS('border-block-start-width','0px');
  }
  await page.locator('.rw-chat-log').screenshot({path: info.outputPath('sources-open.png')});
  await page.emulateMedia({reducedMotion:'reduce'});
  await expect(trigger).toHaveCSS('transition-duration','0s');
  await expect(trigger.locator('svg')).toHaveCSS('transition-duration','0s');
  await trigger.press('Space');
  await expect(trigger).toHaveAttribute('aria-expanded','false');
  await page.emulateMedia({forcedColors:'active'});
  await trigger.press('Enter');
  await expect(trigger).toHaveAttribute('aria-expanded','true');
  await expect(trigger.locator('svg')).toHaveCSS('transform','matrix(-1, 0, 0, -1, 0, 0)');
});

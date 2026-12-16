import { expect, test, type Locator, type Page } from '@playwright/test';

const specimen = (page: Page) => page.locator('.specimen-stage').first();
const view = (page: Page, name: string) => page.goto('/#/components/' + name);

// TouchStart/Cancel, not tap alone: actual mobile WebKit/Blink may defer :active.
async function point(page: Page, target: Locator) {
  await target.evaluate(el => el.scrollIntoView({block:'center', inline:'center'}));
  const r = (await target.boundingBox())!;
  const client = await page.context().newCDPSession(page);
  return {
    down: () => client.send('Input.dispatchTouchEvent', {type:'touchStart',touchPoints:[{x:r.x+r.width/2,y:r.y+r.height/2}]}),
    cancel: () => client.send('Input.dispatchTouchEvent', {type:'touchCancel',touchPoints:[]}),
    up: () => client.send('Input.dispatchTouchEvent', {type:'touchEnd',touchPoints:[]}),
  };
}
async function touchMark(page: Page, target: Locator, paint = target, pseudo?: string) {
  const shadow = () => paint.evaluate((el,p) => getComputedStyle(el,p).boxShadow, pseudo);
  await expect(target).toBeVisible();
  const initial = await shadow();
  const dimensions = () => paint.evaluate(el => [el.clientWidth,el.clientHeight]);
  const box = await dimensions();
  const tap = await point(page,target);
  await tap.down();
  await expect(target).toHaveAttribute('data-rw-contact','');
  await expect.poll(shadow).toContain('inset');
  expect(await shadow()).not.toBe(initial);
  await tap.cancel();
  await expect(target).not.toHaveAttribute('data-rw-contact');
  await expect.poll(shadow).toBe(initial);
  expect(await dimensions()).toEqual(box);
}

for (const width of [390, 820]) {
  test.describe('Product touch ' + width, () => {
    test.use({ viewport:{width,height:900}, hasTouch:true, isMobile:true });
    test('choices, dates, tabs and a held switch mark contact without committing on cancel', async ({page,browserName}) => {
      test.skip(browserName !== 'chromium','CDP touch events');
      await view(page,'segmented');
      const segment = specimen(page).locator('.rw-segment:has(input:not(:checked,:disabled))').first();
      await touchMark(page, segment, segment.locator('span').last(), '::before');
      await expect(segment.locator('input')).not.toBeChecked();
      const value = (await segment.locator('input').getAttribute('value'))!;
      const selected = specimen(page).locator('input[value="' + value + '"]');
      await selected.press('Space');
      await expect(selected).toBeChecked();
      await view(page,'checkbox');
      const choice = specimen(page).locator('.rw-choice:has(input:not(:disabled))').first();
      const start = await choice.locator('input').isChecked();
      await touchMark(page,choice,choice.locator('.rw-check-box'));
      expect(await choice.locator('input').isChecked()).toBe(start);
      await view(page,'radio-group');
      const radio = specimen(page).locator('.rw-radio-option:has(input:not(:checked,:disabled))').first();
      await touchMark(page,radio,radio.locator('.rw-radio-mark'));
      await expect(radio.locator('input')).not.toBeChecked();
      await view(page,'switch');
      const handle = specimen(page).locator('.rw-switch').first();
      const track = handle.locator('.rw-switch-track');
      await touchMark(page,handle,track,'::after');
      await view(page,'tabs');
      const tab = specimen(page).getByRole('tab',{ selected:false }).first();
      await touchMark(page,tab);
      await expect(tab).toHaveAttribute('aria-selected','false');
      await view(page,'calendar');
      const date = specimen(page).locator('.rw-calendar-day:not([aria-disabled],[data-outside],[data-selected])').first();
      await touchMark(page,date);
      await expect(date).not.toHaveAttribute('data-selected');
    });
    test('option contact works in portals, and keyboard selection still commits exactly once', async ({page,browserName}) => {
      test.skip(browserName !== 'chromium','CDP touch events');
      await view(page,'dropdown-menu');
      const menu = specimen(page).getByRole('button',{name:'更多操作'});
      await menu.press('ArrowDown');
      const option = page.getByRole('menuitem').first();
      await touchMark(page,option);
      await expect(page.getByRole('menu')).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(menu).toBeFocused();
      await view(page,'select');
      const select = specimen(page).getByRole('combobox',{name:'统计周期',exact:true});
      await select.press('Enter');
      const next = page.getByRole('option',{selected:false}).first();
      const value = await next.textContent();
      const choice = page.getByRole('option',{name:value!.trim(),exact:true});
      await touchMark(page,choice);
      await expect(choice).toHaveAttribute('aria-selected','false');
      await choice.press('Enter');
      await expect(select).toHaveText(value!.trim());
      await expect(page.getByRole('listbox')).toBeHidden();
    });
    test('docs navigation and AI mode have a contact key; cancelling never follows a link', async ({page,browserName}) => {
      test.skip(browserName !== 'chromium','CDP touch events');
      await view(page,'button');
      await specimen(page).waitFor();
      const menu = page.getByRole('button',{name:'展开组件目录'});
      if (await menu.isVisible()) await menu.click();
      const nav = page.getByRole('navigation',{name:'组件目录'});
      const link = nav.locator('a[href="/docs/components/input"]');
      await touchMark(page,link);
      await expect(page).toHaveURL(/components\/button$/);
      await page.goto('/#/patterns/ai-workbench');
      const mode = page.getByRole('link',{name:'代码助手'});
      await touchMark(page,mode);
      await expect(page).toHaveURL(/patterns\/ai-workbench$/);
      await mode.press('Enter');
      await expect(page).toHaveURL(/patterns\/ai-workbench\/code$/);
    });
    test('shared scene masthead marks touch, preserves selection and cancels navigation', async ({page,browserName}) => {
      test.skip(browserName !== 'chromium','CDP touch events');
      for (const [route, label, href] of [
        ['ai-workbench','文档','/docs'],
        ['model-admin','组件','/docs/components'],
      ]) {
        await page.goto('/#/patterns/' + route);
        const link = page.getByRole('navigation',{name:'站点导航',exact:true}).getByRole('link',{name:label,exact:true});
        await expect(link).toHaveAttribute('href',href);
        const url = page.url();
        await touchMark(page,link);
        await expect(page).toHaveURL(url);
      }
      await page.goto('/#/examples');
      const mast = page.locator('.legacy-mast');
      const current = mast.getByRole('link',{name:'场景',exact:true});
      await expect(current).toHaveAttribute('aria-current','page');
      await expect(current).toHaveCSS('text-decoration-line','none');
      await expect.poll(() => current.evaluate(el=>getComputedStyle(el,'::after').borderBottomWidth)).toBe('2px');
      await touchMark(page,current);
      await expect(current).toHaveAttribute('aria-current','page');
      await touchMark(page,mast.getByRole('link',{name:/Wild UI/}));
      await touchMark(page,mast.getByRole('link',{name:/GitHub/}));
      await expect(page).toHaveURL(/#\/examples$/);
      const components = mast.getByRole('link',{name:'组件',exact:true});
      const tap = await point(page,components);
      await tap.down();
      await expect(components).toHaveAttribute('data-rw-contact','');
      await tap.up();
      await expect(page).toHaveURL(/\/docs\/components$/);
    });
    test('pagination uses 44px coarse pointer targets without horizontal overflow', async ({page}) => {
      for (const scheme of ['light','dark']) {
        await page.addInitScript(value => localStorage.setItem('wild-docs:theme',value),scheme);
        await page.goto('/#/patterns/model-admin/pagination');
        const pager = page.locator('.model-admin .rw-pagination').first();
        for (const key of ['上一页','下一页','跳转']) {
          const box = (await pager.getByRole('button',{name:key,exact:true}).boundingBox())!;
          expect(box.height).toBeGreaterThanOrEqual(44);
        }
        expect((await pager.getByRole('textbox',{name:'跳转页码'}).boundingBox())!.height).toBeGreaterThanOrEqual(44);
        expect(await pager.evaluate(el=>el.scrollWidth-el.clientWidth)).toBeLessThanOrEqual(1);
        expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);
      }
    });
  });
}

test('Product desktop and reduced motion distinguish contact, focus, and disabled', async ({page}) => {
  await page.setViewportSize({width:1440,height:900});
  await page.emulateMedia({reducedMotion:'reduce'});
  await view(page,'calendar');
  const open=specimen(page).locator('.rw-calendar-day:not([aria-disabled],[data-outside],[data-selected])').first();
  const date=specimen(page).getByRole('button',{name:(await open.getAttribute('aria-label'))!,exact:true});
  const rect=(await date.boundingBox())!;
  await page.mouse.move(rect.x+rect.width/2,rect.y+rect.height/2);
  await page.mouse.down();
  await expect(date).toHaveCSS('box-shadow',/inset/);
  await expect(date).toHaveCSS('transform','none');
  await page.mouse.up();
  await expect(date).toHaveAttribute('data-selected','true');
  await expect(date).not.toHaveCSS('box-shadow',/inset/);
  await view(page,'checkbox');
  const first=specimen(page).getByRole('checkbox').first();
  await first.press('Tab');
  await first.focus();
  await expect(first.locator('xpath=following-sibling::*').first()).toHaveCSS('outline-width','2px');
  await first.press('Space');
  await expect(first).toBeChecked();
  await page.locator('.docs-controls').getByText('禁用',{exact:true}).click();
  const disabled=specimen(page).locator('.rw-choice:has(input:disabled)').first();
  await expect(disabled).toBeVisible();
  await disabled.hover();
  await page.mouse.down();
  await expect(disabled.locator('.rw-check-box')).not.toHaveCSS('box-shadow',/inset/);
  await page.mouse.up();
});

test('shared scene masthead shows keyboard focus and mouse contact, then restores it on drag-off', async ({page})=>{
  await page.setViewportSize({width:1440,height:900});
  for (const [route,action,url] of [
    ['ai-workbench','文档','/docs'],
    ['model-admin','组件','/docs/components'],
  ]) {
    await page.goto('/#/patterns/' + route);
    const link = page.getByRole('navigation',{name:'站点导航',exact:true}).getByRole('link',{name:action,exact:true});
    await expect(link).toHaveAttribute('href',url);
    await page.keyboard.press('Tab');
    await link.focus();
    await expect(link).toHaveCSS('outline-width','2px');
    const initial = await link.evaluate(el=>getComputedStyle(el).boxShadow);
    const box = (await link.boundingBox())!;
    await page.mouse.move(box.x+box.width/2,box.y+box.height/2);
    await page.mouse.down();
    await expect(link).toHaveCSS('box-shadow',/inset/);
    expect(await link.evaluate(el=>getComputedStyle(el).boxShadow)).not.toBe(initial);
    await page.mouse.move(0,200);
    await page.mouse.up();
    await expect(link).toHaveCSS('box-shadow',initial);
    await expect(page).toHaveURL('/#/patterns/' + route);
  }
});

test('Classic nested Theme does not inherit Product contact tokens', async ({page})=>{
  await page.goto('/');
  const colors=await page.evaluate(()=>{
    const parent=document.createElement('div');
    parent.dataset.rwTheme='light';parent.dataset.rwRecipe='product';
    const classic=document.createElement('div');classic.dataset.rwTheme='light';parent.append(classic);document.body.append(parent);
    return [parent,classic].map(el=>getComputedStyle(el).getPropertyValue('--rw-contact-shadow').trim());
  });
  expect(colors[0]).toContain('inset');
  expect(colors[1]).toBe('');
});

test('AI citation trigger marks expanded state, then resets on Escape', async ({page})=>{
  await page.setViewportSize({width:1440,height:900});
  await page.goto('/#/patterns/ai-workbench');
  const trigger=page.getByRole('button',{name:'从列表引用稿件'});
  await expect(trigger).not.toHaveCSS('background-color','rgb(255, 249, 219)');
  await trigger.press('ArrowDown');
  await expect(trigger).toHaveAttribute('aria-expanded','true');
  await expect(trigger).toHaveCSS('background-color','rgb(255, 249, 219)');
  await expect(page.getByRole('menu',{name:'引用稿件'})).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(trigger).toBeFocused();
  await expect(trigger).not.toHaveCSS('background-color','rgb(255, 249, 219)');
});

test('System colors retain an explicit contact line without moving calendar dates', async ({page})=>{
  await page.emulateMedia({forcedColors:'active',reducedMotion:'reduce'});
  await view(page,'calendar');
  const day=specimen(page).locator('.rw-calendar-day:not([aria-disabled],[data-outside],[data-selected])').first();
  const rect=(await day.boundingBox())!;
  await page.mouse.move(rect.x+rect.width/2,rect.y+rect.height/2);
  await page.mouse.down();
  await expect(day).toHaveCSS('outline-style','dotted');
  await expect(day).toHaveCSS('transform','none');
  await page.mouse.up();
});

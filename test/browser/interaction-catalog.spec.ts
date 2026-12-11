import {expect,test} from '@playwright/test';
test('Input OTP handles formatted paste and form validation as one input',async({page})=>{
  await page.setViewportSize({width:320,height:750});
  await page.goto('/#/components/input-otp');
  const input=page.getByRole('textbox',{name:'六位验证码'});
  await input.fill('40');
  await expect.poll(()=>input.evaluate(element=>(element as HTMLInputElement).validity.patternMismatch)).toBe(true);
  await input.evaluate(element=>{
    const text=new DataTransfer();text.setData('text/plain','４０６-１２８');
    element.dispatchEvent(new ClipboardEvent('paste',{bubbles:true,cancelable:true,clipboardData:text}));
  });
  await expect(input).toHaveValue('406128');
  await input.press('Enter');
  await expect(page.getByRole('status').filter({hasText:'示例校验通过'})).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});
test('Context Menu accepts pointer and keyboard and restores focus',async({page})=>{
  await page.goto('/#/components/context-menu');
  const trigger=page.getByRole('button',{name:'封面素材操作'});
  const menu=page.getByRole('menu',{name:'封面素材动作'});
  await trigger.click({button:'right'});
  await expect(menu.getByRole('menuitem',{name:'覆盖原图（只读）'})).toHaveAttribute('aria-disabled','true');
  await menu.getByRole('menuitem',{name:'置顶封面',exact:true}).click();
  await expect(page.getByText('已置顶封面',{exact:true})).toBeVisible();
  await expect(trigger).toBeFocused();
  await trigger.press('Shift+F10');
  await expect(menu.getByRole('menuitem',{name:'取消置顶',exact:true})).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(menu).toBeHidden();await expect(trigger).toBeFocused();
  await trigger.press('Enter');await expect(menu).toBeVisible();
});
test('Hover Card previews through mouse and focus while preserving the link',async({page})=>{
  await page.goto('/#/components/hover-card');
  const preview=page.getByRole('region',{name:'交互预览'});
  const link=preview.getByRole('link',{name:'拍摄说明'});
  const title=page.getByText('竖版封面拍摄说明',{exact:true});
  await link.hover();await expect(title).toBeVisible();
  await page.mouse.move(4,4);await expect(title).toBeHidden();
  await link.focus();await expect(title).toBeVisible();
  await page.keyboard.press('Escape');await expect(title).toBeHidden();
  await link.press('Enter');await expect(page).toHaveURL(/components\/sources$/);
});

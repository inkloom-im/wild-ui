import {expect,test} from '@playwright/test';

test('breadcrumb changes the current directory without adding it to the tab order',async({page})=>{
  await page.goto('/#/components/breadcrumb');
  const nav=page.getByRole('navigation',{name:'当前位置'});
  await expect(nav.locator('[aria-current=page]')).toHaveText('封面');
  await nav.getByRole('link',{name:'素材库'}).press('Enter');
  await expect(nav.locator('[aria-current=page]')).toHaveText('素材库');
  await expect(nav.getByRole('link',{name:'素材库'})).toHaveCount(0);
});
test('separator exposes orientation and hides decorative lines',async({page})=>{
  await page.goto('/#/components/separator');
  const preview=page.getByRole('region',{name:'交互预览'});
  await expect(preview.getByRole('separator')).toHaveCount(2);
  await expect(preview.getByRole('separator').last()).toHaveAttribute('aria-orientation','vertical');
});
test('kbd shortcut works without taking focus or submitting',async({page})=>{
  await page.goto('/#/components/kbd');
  const button=page.getByRole('button',{name:/打开帮助/});
  await button.focus();
  await page.keyboard.press('Shift+Slash');
  await expect(button).toBeFocused();
  await expect(page.getByText('快捷键帮助已打开（1）')).toBeVisible();
});
test('collapsible restores inputs and keeps its width on a narrow screen',async({page})=>{
  await page.setViewportSize({width:320,height:760});
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/#/components/collapsible');
  const trigger=page.getByRole('button',{name:'高级导出设置'});
  const width=await trigger.evaluate(el=>el.getBoundingClientRect().width);
  await trigger.press('Enter');
  const field=page.getByRole('textbox',{name:'文件名前缀'});
  await field.fill('封面修订');
  await trigger.press('Space');
  await expect(field).toBeHidden();
  await trigger.press('Space');
  await expect(field).toHaveValue('封面修订');
  expect(await trigger.evaluate(el=>el.getBoundingClientRect().width)).toBe(width);
  expect(await page.locator('body').evaluate(el=>el.scrollWidth)).toBeLessThanOrEqual(320);
});
test('toggle reports and applies its pressed state',async({page})=>{
  await page.goto('/#/components/toggle');
  const toggle=page.getByRole('button',{name:'显示网格'});
  await expect(toggle).toHaveAttribute('aria-pressed','true');
  await toggle.press('Space');
  await expect(toggle).toHaveAttribute('aria-pressed','false');
  await expect(page.getByText('网格已隐藏')).toBeVisible();
});
test('toggle group navigates by arrows and preserves independent selection',async({page})=>{
  await page.goto('/#/components/toggle-group');
  const group=page.getByRole('group',{name:'校对标记'});
  await group.getByRole('button',{name:'粗体'}).press('ArrowRight');
  const italic=group.getByRole('button',{name:'斜体'});
  await expect(italic).toBeFocused();
  await italic.press('Space');
  await expect(italic).toHaveAttribute('aria-pressed','true');
  await expect(group.getByRole('button',{name:'粗体'})).toHaveAttribute('aria-pressed','true');
  await expect(group.getByRole('button',{name:'高亮'})).toBeDisabled();
});

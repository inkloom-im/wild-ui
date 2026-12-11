import { expect, test } from '@playwright/test';

test('Model Selector keeps selection across pages, cancels old search and retries a failed request',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto('/#/components/model-selector');
  const trigger=page.getByRole('button',{name:/选择模型：Atlas Draft/});
  await trigger.press('Enter');
  const dialog=page.getByRole('dialog',{name:'选择模型'});
  const search=dialog.getByRole('combobox',{name:'搜索模型'});
  await expect(search).toBeFocused();
  await dialog.getByRole('button',{name:'下一页'}).click();
  await expect(dialog.getByRole('option',{name:/Raster Edit/})).toHaveAttribute('aria-disabled','true');
  await page.keyboard.press('Escape');
  await expect(trigger).toBeFocused();
  await trigger.press('Enter');
  await search.fill('atlas');
  await search.fill('图片');
  await expect(dialog.getByRole('option',{name:/Loom Image/})).toBeVisible();
  await expect(dialog.getByRole('option',{name:/Atlas Draft/})).toHaveCount(0);
  await search.fill('超时');
  await expect(dialog.getByRole('alert')).toHaveText(/请求超时/);
  await dialog.getByRole('button',{name:'重新加载'}).click();
  await expect(dialog.getByRole('option',{name:/Atlas Vision/})).toBeVisible();
  await dialog.getByRole('option',{name:/Atlas Vision/}).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByRole('button',{name:/选择模型：Atlas Vision/})).toBeFocused();
  expect(await page.locator('body').evaluate(el=>el.scrollWidth)).toBeLessThanOrEqual(390);
});

test('Tool preserves partial output while retrying and works with details closed',async({page})=>{
  await page.goto('/#/components/tool');
  const reach=page.getByRole('region',{name:'检查稿件链接'});
  const open=reach.getByRole('button',{name:'检查稿件链接'});
  await expect(reach.getByText(/模拟超时/)).toBeVisible();
  await open.press('Enter');
  await expect(reach.getByText(/已核对 2/)).toBeHidden();
  await reach.getByRole('button',{name:'重试失败项'}).press('Enter');
  await expect(reach.getByRole('status')).toHaveText('运行中');
  await open.press('Space');
  await expect(reach.getByText(/已核对 2/)).toBeVisible();
  await reach.getByRole('button',{name:'模拟完成检查'}).click();
  await expect(reach.getByRole('status')).toHaveText('执行完成');
  await expect(reach.getByText(/3 个链接均可访问/)).toBeVisible();
});

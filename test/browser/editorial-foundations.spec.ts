import {expect,test} from '@playwright/test';
test('Direction sets DOM and keyboard behavior for mixed locale navigation',async({page})=>{
  await page.goto('/#/components/direction');
  await page.getByRole('switch',{name:'从右向左排版'}).press('Space');
  await expect(page.getByLabel('站点预览')).toHaveAttribute('dir','rtl');
  const first=page.getByRole('tab',{name:'المقدمة'});
  const next=page.getByRole('tab',{name:'التفاصيل'});
  const a=await first.boundingBox(),b=await next.boundingBox();
  expect(a?.x??0).toBeGreaterThan(b?.x??Infinity);
  await first.press('ArrowLeft');
  await expect(next).toBeFocused();
});
test('Item exposes distinct link and retry action in its file list',async({page})=>{
  await page.setViewportSize({width:320,height:760});
  await page.goto('/#/components/item');
  const list=page.getByRole('list',{name:'交付文件'});
  await expect(list.getByRole('link',{name:'资源单'})).toHaveAttribute('href','#/components/data-table');
  await list.getByRole('button',{name:'重试封面'}).press('Enter');
  await expect(list.getByText('已重新加入渲染队列')).toBeVisible();
  await expect(list.getByRole('button',{name:'重试封面'})).toBeDisabled();
});
test('Marker updates both the status label and its semantic tone',async({page})=>{
  await page.goto('/#/components/marker');
  const status=page.getByRole('status').filter({hasText:'待校验'});
  await expect(status.getByText('待校验')).toHaveAttribute('data-tone','warning');
  await page.getByRole('button',{name:'完成校验'}).press('Enter');
  await expect(page.getByText('已通过',{exact:true})).toHaveAttribute('data-tone','success');
});
test('Typography changes measure and keeps content hierarchy and links',async({page})=>{
  await page.goto('/#/components/typography');
  const prose=page.getByLabel('更新说明');
  await expect(prose).toHaveAttribute('data-measure','reading');
  await page.getByRole('switch',{name:'阅读宽度'}).press('Space');
  await expect(prose).toHaveAttribute('data-measure','full');
  await expect(prose.getByRole('heading',{name:'更换封面，保留草稿',level:3})).toBeVisible();
  await prose.getByRole('link',{name:'资源单'}).press('Enter');
  await expect(page).toHaveURL(/components\/data-table$/);
});

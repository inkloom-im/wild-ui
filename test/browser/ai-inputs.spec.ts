import {expect,test} from '@playwright/test';
test('FileTree expands nested folders, keeps the selected file and excludes disabled files',async({page})=>{
  await page.goto('/#/components/file-tree');
  const list=page.getByRole('list',{name:'文件目录'});
  const folder=list.getByRole('button',{name:'配图'});
  await folder.press('Enter');
  await expect(list.getByRole('button',{name:'未授权参考图.png'})).toBeDisabled();
  await list.getByRole('button',{name:'封面.png'}).press('Enter');
  await expect(list.getByRole('button',{name:'封面.png'})).toHaveAttribute('aria-pressed','true');
  await folder.press('Space');await expect(list.getByRole('button',{name:'封面.png'})).toHaveCount(0);
  await folder.press('Enter');
  await expect(list.getByRole('button',{name:'封面.png'})).toHaveAttribute('aria-pressed','true');
});
test('Context shows overflow, updates its parts and returns focus after closing',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto('/#/components/context');
  await page.getByRole('button',{name:/上下文用量/}).press('Enter');
  const card=page.getByRole('dialog',{name:'上下文用量'});
  await expect(card.getByText('超出预算')).toBeVisible();
  await expect(card.getByRole('progressbar')).toHaveAttribute('aria-valuenow','12000');
  await card.getByRole('button',{name:'移除旧对话'}).click();
  await expect(card.getByText('超出预算')).toHaveCount(0);
  await expect(card.getByRole('progressbar')).toHaveAttribute('aria-valuenow','7600');
  await expect(card.getByRole('list',{name:'用量明细'}).getByRole('listitem')).toHaveCount(2);
  await page.keyboard.press('Escape');
  await expect(card).toBeHidden();
  await expect(page.getByRole('button',{name:/上下文用量.*7,600/})).toBeFocused();
});

for (const width of [320, 640, 1440]) {
  test('Context aligns summary and sections without clipping at '+width, async ({page}, info) => {
    await page.setViewportSize({width,height:760});
    await page.goto('/#/components/context');
    const trigger=page.getByRole('button',{name:/上下文用量/});
    await trigger.click();
    const panel=page.getByRole('dialog',{name:'上下文用量'});
    const close=panel.getByRole('button',{name:'关闭用量明细'});
    const heading=panel.getByRole('heading',{name:'上下文用量'});
    const budget=panel.getByRole('progressbar');
    const badge=panel.getByText('超出预算',{exact:true});
    await expect(budget).toHaveAttribute('aria-valuetext','15,200 / 12,000 tokens，超出预算');
    await expect(panel.getByText('15,200 / 12,000',{exact:true})).toBeVisible();
    const [outer, title, icon, warning] = await Promise.all([panel,heading,close,badge].map(x=>x.boundingBox()));
    expect(outer!.x).toBeGreaterThanOrEqual(0);
    expect(outer!.x + outer!.width).toBeLessThanOrEqual(width+1);
    expect(Math.abs(title!.y+title!.height/2-icon!.y-icon!.height/2)).toBeLessThan(5);
    expect(warning!.width).toBeLessThan(outer!.width/2);
    expect(await panel.evaluate(node=>node.scrollWidth-node.clientWidth)).toBeLessThanOrEqual(1);
    await panel.screenshot({path:info.outputPath('context-'+width+'.png')});
    await close.click();
    await expect(panel).toBeHidden();
    await expect(trigger).toBeFocused();
  });
}

test('FileTree uses distinct collapsed and recessed folder faces without clipping nested rows',async({page},info)=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto('/#/components/file-tree');
  const tree=page.getByRole('list',{name:'文件目录'});
  const folder=tree.getByRole('button',{name:'配图',exact:true});
  // Let each engine resolve the tokens, including CSS Color 4 color-mix() serialization.
  const palette=await folder.evaluate(button=>{
    const swatch=document.createElement('span');
    swatch.hidden=true;
    button.append(swatch);
    try {
      const read=(paint:string)=>{
        swatch.style.backgroundColor=paint;
        return getComputedStyle(swatch).backgroundColor;
      };
      return {
        collapsed:read('var(--rw-role-face, transparent)'),
        expanded:read('var(--rw-recessed, transparent)'),
        transparent:read('transparent'),
        recipe:button.closest('[data-rw-theme]')?.getAttribute('data-rw-recipe'),
      };
    } finally {
      swatch.remove();
    }
  });
  expect(palette.recipe).toBe('product');
  expect(palette.collapsed).not.toBe(palette.transparent);
  expect(palette.expanded).not.toBe(palette.transparent);
  expect(palette.expanded).not.toBe(palette.collapsed);
  await expect(folder).toHaveAttribute('aria-expanded','false');
  await expect(folder).toHaveCSS('box-shadow','none');
  await expect(folder).toHaveCSS('background-color',palette.collapsed);
  const bounds=(await folder.boundingBox())!;
  await page.mouse.move(bounds.x+20,bounds.y+bounds.height/2);
  await page.mouse.down();
  await expect(folder).toHaveCSS('transform','matrix(1, 0, 0, 1, 0, 1.5)');
  await expect(folder).toHaveCSS('box-shadow',/inset/);
  await page.mouse.up();
  await expect(folder).toHaveAttribute('aria-expanded','true');
  await page.mouse.move(0,0);
  await expect(folder).toHaveCSS('background-color',palette.expanded);
  await expect(folder).toHaveCSS('box-shadow','none');
  await expect(folder.locator('.rw-file-tree-stem')).toHaveCSS('opacity','0');
  const rows=await Promise.all((await tree.getByRole('button').all()).map(button=>button.boundingBox()));
  for(let i=1;i<rows.length;i++) expect(rows[i]!.y-rows[i-1]!.y-rows[i-1]!.height).toBeGreaterThanOrEqual(6);
  await tree.screenshot({path:info.outputPath('file-tree-390.png')});
  await page.emulateMedia({reducedMotion:'reduce'});
  await expect(folder.locator('.rw-file-tree-stem')).toHaveCSS('transition-duration','0s');
});

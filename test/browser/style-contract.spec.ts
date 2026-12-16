import { expect, test, type Locator } from '@playwright/test';

async function wrongActionDepth(container: Locator) {
  return container.locator([
    '.rw-button:is([data-variant=outline],[data-variant=secondary],[data-variant=primary],[data-variant=quiet],[data-variant=danger])',
    'button.rw-stat-card', '.rw-number-step', '.rw-tab[aria-selected=true]', '.rw-filter-bar-chip', '.rw-cell-pencil', '.model-tools summary',
  ].join(',')).evaluateAll(nodes => nodes.filter(node => {
    if (!node.getClientRects().length) return false;
    if (node.closest('[data-rw-wildness]')?.getAttribute('data-rw-wildness') !== 'wild') return false;
    // Open disclosures settle into the panel. File rows and embedded controls share a frame.
    if (node.matches('.rw-file-tree-row:not([aria-pressed=true]),.rw-reasoning-trigger,.ai-review-reference *,.rw-range-trigger,[aria-expanded=true]:not([aria-pressed])')) return false;
    const shadow = getComputedStyle(node).boxShadow;
    if (node.closest('[data-rw-theme]')?.getAttribute('data-rw-recipe') !== 'product') {
      return !/ 0px [1-9]\d*px 0px 0px(?:,|$)/.test(shadow);
    }
    // An enabled Product CTA has exactly one crisp lip: 3x3 desktop or
    // 2x2 coarse pointer. Beside other framed toolbar keys its lip is 0x1.
    const rim = /^rgba?\([^)]*\) (\d+)px (\d+)px 0px 0px$/.exec(shadow);
    const lip = rim ? rim[1] + 'x' + rim[2] : null;
    const primary = node.matches('.rw-button[data-variant="primary"]:not(:disabled,[aria-disabled="true"],[aria-current])');
    if (primary) {
      const neighbors = node.parentElement?.matches(
        '.site-toolbar:has(> .rw-button:not([data-variant="primary"],[data-variant="link"],[data-variant="ghost"],.rw-tab))');
      return lip !== (neighbors ? '0x1' : matchMedia('(pointer: coarse)').matches ? '2x2' : '3x3');
    }
    // Secondary buttons may have one 1x1 printed edge; dense query commands
    // deliberately stay flush at rest. Navigation and unavailable rows stay flat.
    const secondary = node.matches('button.rw-button[data-variant="secondary"]:not(:disabled,[aria-disabled="true"],[aria-current],.rw-query-actions *,.model-filter-actions *)');
    return shadow !== 'none' && !(secondary && lip === '1x1');
  }).map(node => node.outerHTML.slice(0,130)));
}

test('selection preserves each action’s rest depth after release and re-selection', async ({page}) => {
  await page.emulateMedia({reducedMotion:'reduce',forcedColors:'none'});
  for (const [route, selector, label] of [
    ['toggle-group','.rw-toggle-group','斜体'], ['sheet','.rw-button-group','左侧'],
    ['diff-view','.rw-diff-bar','行内'], ['test-results','.rw-test-results-totals','只看失败'],
    ['date-range-picker','.rw-range-presets','近 1 小时'],
  ]) {
    await page.goto('/#/components/'+route);
    if (route==='date-range-picker') await page.locator('.rw-range-trigger').first().click();
    const group=page.locator(selector).first();
    const key=group.getByRole('button',{name:label,exact:true});
    const before=await key.evaluate(el=>getComputedStyle(el).boxShadow);
    await key.click();
    await expect(key).toHaveAttribute('aria-pressed','true');
    await expect(key).toHaveCSS('box-shadow',before);
    expect.soft(await wrongActionDepth(group),route).toEqual([]);
  }
});

test('Wild disabled and loading variants retain the same geometry when selected',async({page})=>{
  await page.goto('/#/components/button');
  await page.locator('.docs-preview').first().waitFor();
  const states=await page.evaluate(()=>{
    const host=document.createElement('div');
    host.dataset.rwTheme='dark';
    host.dataset.rwWildness='wild';
    document.body.append(host);
    const failures:string[]=[];
    for(const variant of ['primary','secondary','outline','quiet','danger']){
      for(const state of ['disabled','aria-disabled','loading']){
        const key=document.createElement('button');
        key.className='rw-button';
        key.dataset.variant=variant;
        key.setAttribute('aria-pressed','true');
        if(state==='aria-disabled')key.setAttribute('aria-disabled','true');
        else key.disabled=true;
        if(state==='loading')key.setAttribute('aria-busy','true');
        host.append(key);
        if(!/ 0px 2px 0px 0px$/.test(getComputedStyle(key).boxShadow))failures.push(variant+' '+state);
      }
    }
    host.remove();
    return failures;
  });
  expect(states).toEqual([]);
});

test('compact layouts preserve action hierarchy in Product and Wild themes',async({page})=>{
  await page.emulateMedia({reducedMotion:'reduce',forcedColors:'none'});
  for(const [route,selector] of [
    ['1.1','.rw-window-grid'],['1.2','.rw-matrix'],['1.3/models','.rw-query'],
    ['model-admin/pagination','.rw-pagination'],['2.0','.wild-platform'],
  ]){
    await page.goto('/#/patterns/'+route);
    await expect(page.locator(selector).first()).toBeVisible();
    await expect(page.locator(selector).first().locator('button').first()).toBeAttached();
    expect.soft(await wrongActionDepth(page.locator('body')),route).toEqual([]);
  }
  await expect(page.locator('.wild-platform')).toHaveAttribute('data-rw-wildness','wild');
  await page.getByRole('button',{name:'搭建工作台'}).click();
  await page.getByRole('switch',{name:'深色'}).press('Space');
  await page.getByRole('switch',{name:'紧凑'}).press('Space');
  await expect(page.locator('.rw-v2-builder')).toBeVisible();
  expect(await wrongActionDepth(page.locator('.wild-platform'))).toEqual([]);
});

// Check the rendered control, including inputs that are supplied by a render prop.
// Invisible form proxies and accessible native field semantics are intentional; UA visuals are not.
async function unstyled(container: Locator) {
  return container.locator('input,select,textarea,progress,summary').evaluateAll(nodes =>
    nodes.filter(node => {
      const rect = node.getBoundingClientRect();
      const style = getComputedStyle(node);
      if (rect.width <= 2 || rect.height <= 2 || style.visibility === 'hidden' || style.opacity === '0') return false;
      if (node.matches('summary')) return style.display === 'list-item';
      if (node.matches('select,input:is([type=date],[type=time],[type=datetime-local],[type=month],[type=week],[type=color])')) return true;
      if (node.matches('progress,input:is([type=checkbox],[type=radio],[type=range],[type=file])'))
        return style.appearance !== 'none';
      return !node.className;
    }).map(node => node.outerHTML.slice(0,130))
  );
}

test('catalog previews keep browser-default controls behind themed faces', async ({ page }) => {
  test.slow();
  await page.goto('/#/patterns/playground');
  await page.getByRole('button',{name:'组件目录'}).click();
  const picker = page.getByRole('combobox', { name: /交互示例/ });
  await picker.click();
  const listbox = page.getByRole('listbox');
  await expect(listbox).toBeVisible();
  const choices = listbox.getByRole('option');
  const count = await choices.count();
  expect(count).toBeGreaterThan(0);
  const seen = new Set<string>();
  for (let i = 0; i < count; i++) {
    if (i > 0) await picker.press('Enter');
    await choices.nth(i).click();
    const specimen = page.locator('[data-component]');
    const panel = specimen.locator('.docs-preview');
    await expect(panel).toBeVisible();
    const id = (await specimen.getAttribute('data-component'))!;
    expect(seen.has(id)).toBe(false);
    seen.add(id);
    expect.soft(await unstyled(panel),id).toEqual([]);
    expect.soft(await wrongActionDepth(panel),id).toEqual([]);
  }
});

test('business, theme and AI examples use the same control styles', async ({ page }) => {
  for (const name of ['business','system','model-admin/pagination','ai-lab','studio','production-foundations']) {
    await page.goto('/#/patterns/'+name);
    await page.getByRole('main').waitFor();
    if (name === 'system') await page.getByText('定制主题').click();
    if (name === 'model-admin/pagination') await page.getByRole('navigation',{name:'模型分页'}).waitFor();
    if (name === 'business') await page.getByText('Atlas-00001').waitFor();
    if (name === 'ai-lab') {
      const local = page.getByRole('checkbox',{name:'使用同源模型服务'});
      await local.press('Space');
      await expect(local).toBeChecked();
    }
    expect.soft(await unstyled(page.locator('body')),name).toEqual([]);
  }
});

test('mixed action toolbars align menu, command and disabled keys in all densities',async({page})=>{
  await page.goto('/#/components/button');
  await page.locator('.docs-preview').first().waitFor();
  const result=await page.evaluate(()=>{
    return ['light','dark'].flatMap(theme=>['compact','comfortable','spacious'].map(density=>{
      const host=document.createElement('div');
      host.dataset.rwTheme=theme; host.dataset.rwWildness='wild';host.dataset.rwDensity=density;
      const toolbar=document.createElement('div');
      toolbar.className='rw-pro-row';
      host.append(toolbar);document.body.append(host);
      const buttons=['outline','quiet','secondary','danger'].map((variant,i)=>{
        const button=document.createElement('button');
        button.className='rw-button';button.dataset.variant=variant;button.dataset.size=i===0?'md':'sm';
        button.textContent='Key '+i;
        if(i===1)button.setAttribute('aria-haspopup','menu');
        if(i===2)button.setAttribute('aria-pressed','true');
        if(i===3)button.disabled=true;
        toolbar.append(button);return button;
      });
      const rects=buttons.map(b=>b.getBoundingClientRect());
      const styles=buttons.map(b=>getComputedStyle(b));
      const measure={theme,density,tops:rects.map(x=>x.top),heights:rects.map(x=>x.height),
        borders:styles.map(x=>x.borderTopWidth),shadows:styles.map(x=>x.boxShadow),disabled:styles[3].opacity};
      host.remove();return measure;
    }));
  });
  for(const row of result){
    expect(new Set(row.tops).size,row.density).toBe(1);
    expect(new Set(row.heights).size,row.density).toBe(1);
    expect(new Set(row.borders).size,row.density).toBe(1);
    expect(new Set(row.shadows).size,row.density).toBe(1);
    expect(row.shadows[0]).toMatch(/0px 2px 0px 0px$/);
    expect(row.disabled).toBe('0.63');
  }
});

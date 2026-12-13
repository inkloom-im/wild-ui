import { expect, test, type Locator } from '@playwright/test';

// Check the rendered control, including inputs that are supplied by a render prop.
// Native controls behind a themed face and platform pickers are intentional.
async function unstyled(container: Locator) {
  return container.locator('input,select,textarea,progress,summary').evaluateAll(nodes =>
    nodes.filter(node => {
      const rect = node.getBoundingClientRect();
      const style = getComputedStyle(node);
      if (rect.width <= 2 || rect.height <= 2 || style.visibility === 'hidden' || style.opacity === '0') return false;
      if (node.matches('summary')) return style.display === 'list-item';
      if (node.matches('select,progress,input:is([type=checkbox],[type=radio],[type=range],[type=file])'))
        return style.appearance !== 'none';
      return !node.className;
    }).map(node => node.outerHTML.slice(0,130))
  );
}

test('catalog previews keep browser-default controls behind themed faces', async ({ page }) => {
  test.slow();
  await page.goto('/#/patterns/playground');
  await page.getByRole('button',{name:'组件目录'}).click();
  const picker = page.getByLabel(/交互示例/);
  const ids = await picker.evaluate(node => Array.from((node as HTMLSelectElement).options, option => option.value));
  expect(ids.length).toBeGreaterThan(0);
  for (const id of ids) {
    await picker.selectOption(id);
    const panel = page.locator('[data-component="'+id+'"] .docs-preview');
    await expect(panel).toBeVisible();
    expect.soft(await unstyled(panel),id).toEqual([]);
  }
});

test('business, theme and AI examples use the same control styles', async ({ page }) => {
  for (const name of ['business','system','model-admin/pagination','ai-lab','studio','production-foundations']) {
    await page.goto('/#/patterns/'+name);
    await page.getByRole('main').waitFor();
    if (name === 'system') await page.getByText('定制主题').click();
    if (name === 'model-admin/pagination') await page.getByRole('navigation',{name:'模型分页'}).waitFor();
    if (name === 'business') await page.getByText('Atlas-00001').waitFor();
    if (name === 'ai-lab') await page.getByLabel('使用同源模型服务').check();
    expect.soft(await unstyled(page.locator('body')),name).toEqual([]);
  }
});

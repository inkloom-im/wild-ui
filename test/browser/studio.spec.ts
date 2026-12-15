import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const open = async (page: Page, name: string) => {
  await page.getByRole('navigation',{name:'运营'}).getByRole('button',{name}).click();
};

test('standalone checks, file triggers and Wild Select keep their themed faces and keyboard behavior', async ({page, browserName}) => {
  await page.goto('/#/patterns/studio');
  const check = page.getByLabel('选择 Atlas');
  await expect(check).toHaveCSS('appearance','none');
  await check.press('Space');
  await expect(check).toBeChecked();
  await expect(check).toHaveCSS('outline-width','2px');
  await open(page,'文档素材');
  await expect(page.getByRole('button',{name:'添加本地文件'})).toBeVisible();
  await expect(page.locator('input[type=file]')).toBeHidden();
  await expect(page.getByLabel('移动文件')).toHaveCount(0);
  await open(page,'任务看板');
  const status = page.getByRole('combobox',{name:'Atlas · 灰度发布',exact:true});
  await expect(status).toHaveClass(/rw-themed-select-trigger/);
  await status.press('Enter');
  await expect(page.getByRole('listbox').getByRole('option',{name:'已完成',exact:true})).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(status).toBeFocused();
  if (browserName === 'chromium') {
    await page.emulateMedia({forcedColors:'active'});
    await status.press('Enter');
    await expect(page.getByRole('listbox')).toBeVisible();
    await page.keyboard.press('Escape');
    await open(page,'模型管理');
    await expect(check).toHaveCSS('appearance','auto');
    await expect(check).toBeChecked();
  }
});

test('grouped selection, query restore and registered model drafts', async ({page}) => {
  await page.goto('/#/patterns/studio');
  await expect(page.locator('th[scope=rowgroup]').first()).toHaveAttribute('rowspan','3');
  await page.getByLabel('选择 Atlas').check();
  await page.getByText('批量设为暂停').click();
  await expect(page.getByText('已将 1 个模拟服务设为暂停')).toBeVisible();
  await page.getByText('组合查询').click();
  await page.getByRole('button',{name:'添加条件组'}).click();
  await page.getByRole('button',{name:'添加条件',exact:true}).last().click();
  await page.getByText('保存查询').click();
  await expect(page.locator('th[scope=rowgroup]')).toHaveCount(1);
  await page.getByText('移除条件组').click();
  await expect(page.locator('th[scope=rowgroup]')).toHaveCount(2);
  await page.getByText('恢复查询').click();
  await expect(page.locator('th[scope=rowgroup]')).toHaveCount(1);
  await open(page,'注册服务');
  await page.getByText('添加别名').click();
  await page.getByLabel('别名 1').fill('quick');
  await page.getByLabel('模型标识').fill('Atlas');
  await page.getByRole('button',{name:'保存',exact:true}).click();
  await expect(page.getByText('模型名称已存在')).toBeVisible();
  await page.reload();
  await open(page,'注册服务');
  await expect(page.getByLabel('别名 1')).toHaveValue('quick');
  await page.getByLabel('模型标识').fill('Ridge');
  await page.getByRole('button',{name:'保存',exact:true}).click();
  await expect(page.locator('output')).toContainText('quick');
});

test('dashboard persistence, keyboard transitions and local file operations',async({page}) => {
  await page.goto('/#/patterns/studio');
  await open(page,'任务看板');
  const slider = page.getByRole('slider',{name:'进展高度'});
  const edit = page.getByRole('button',{name:'编辑布局'});
  await expect(slider).toHaveCount(0);
  await expect(page.locator('.rw-dashboard [draggable=true]')).toHaveCount(0);
  await expect(page.getByText('重置布局')).toHaveCount(0);
  await edit.press('Enter');
  await expect(slider).toHaveClass(/rw-slider/);
  await expect(slider).toHaveAttribute('aria-valuetext','自适应');
  await slider.press('End');
  await expect(slider).toHaveAttribute('aria-valuetext','480 px');
  await page.getByRole('button',{name:'完成',exact:true}).click();
  await expect(slider).toHaveCount(0);
  await page.getByRole('combobox',{name:'Atlas · 灰度发布',exact:true}).click();
  await page.getByRole('option',{name:'已完成',exact:true}).click();
  await expect(page.getByText('已完成 · 2')).toBeVisible();
  await page.reload();
  await open(page,'任务看板');
  await expect(page.locator('.rw-widget').first()).toHaveCSS('height','480px');
  await edit.click();
  await expect(slider).toHaveValue('480');
  await slider.press('Home');
  await expect(slider).toHaveAttribute('aria-valuetext','自适应');
  await expect(page.locator('.rw-widget').first()).not.toHaveCSS('height','480px');
  await slider.press('ArrowRight');
  await expect(slider).toHaveValue('96');
  await page.getByRole('button',{name:'重置布局'}).click();
  await expect(slider).toHaveAttribute('aria-valuetext','自适应');
  await open(page,'文档素材');
  const picker = page.waitForEvent('filechooser');
  await page.getByRole('button',{name:'添加本地文件'}).click();
  await (await picker).setFiles({name:'readme.txt',mimeType:'text/plain',buffer:Buffer.from('test preview')});
  await expect(page.getByText('test preview')).toBeVisible();
  await page.getByRole('checkbox',{name:'readme.txt'}).press('Space');
  await page.getByRole('combobox',{name:'移动文件',exact:true}).click();
  await page.getByRole('option',{name:'归档',exact:true}).click();
  await page.getByRole('button',{name:'归档'}).click();
  await expect(page.getByRole('checkbox',{name:'readme.txt'})).toBeVisible();
  await page.getByText('粗体',{exact:true}).first().click();
  await expect(page.getByRole('textbox',{name:'交付说明'})).toHaveValue(/\*\*\*\*/);
});

test('analysis workspace and mobile navigation remain usable',async({page}) => {
  await page.setViewportSize({width:375,height:800});
  await page.goto('/#/patterns/studio');
  await open(page,'智能分析');
  await page.getByRole('button',{name:'排查手册'}).click();
  await expect(page.locator('mark')).toHaveText('排队时长');
  await page.getByLabel('纠错内容').fill('补充样本');
  await page.getByText('有误',{exact:true}).click();
  await expect(page.locator('output')).toContainText('补充样本');
  await page.getByLabel('模型 JSON').fill('[{"type":"script"}]');
  await expect(page.getByRole('alert')).toContainText('无法显示');
  await page.getByRole('button',{name:'关闭智能分析'}).click();
  await expect(page.getByRole('button',{name:'模型管理',pressed:true})).toBeFocused();
  await expect(page.getByText('分区服务')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
  const scan = await new AxeBuilder({page}).analyze();
  expect(scan.violations.map(v => [v.id,v.nodes[0].target])).toEqual([]);
});

test('workspace sections fit 320px and pass automated accessibility checks',async({page}) => {
  await page.setViewportSize({width:320,height:800});
  await page.goto('/#/patterns/studio');
  for (const name of ['注册服务','任务看板','文档素材','智能分析']) {
    await open(page,name);
    expect(await page.evaluate(() => document.documentElement.scrollWidth),name).toBeLessThanOrEqual(320);
    const scan = await new AxeBuilder({page}).analyze();
    expect(scan.violations.map(v => [v.id,v.nodes[0].target]),name).toEqual([]);
  }
});

test('manual IndexedDB archive restores a copy in another tab', async ({page, context}) => {
  await page.goto('/#/patterns/ai-workbench/code');
  await page.getByRole('button',{name:'生成 JSON 配置'}).click();
  await expect(page.locator('.rw-artifact')).toContainText('指标配置');
  const other = await context.newPage();
  await other.goto('/#/patterns/ai-workbench/code');
  await other.getByText('跨标签页归档').click();
  await page.getByText('跨标签页归档').click();
  await page.getByRole('button',{name:'本机归档'}).click();
  await other.getByRole('searchbox',{name:'搜索归档'}).fill('requests');
  await other.locator('.rw-pro-archive').getByRole('button',{name:'生成 JSON 配置'}).click();
  await expect(other.locator('.rw-artifact')).toContainText('指标配置');
  await other.close();
});

test('generated type docs and nested JSX preview', async ({page}) => {
  await page.goto('/#/patterns/api/ServerDataTable');
  await expect(page.getByRole('heading',{name:'ServerDataTable'})).toBeVisible();
  await expect(page.getByRole('rowheader',{name:'load',exact:true})).toBeVisible();
  await page.getByLabel('检索 API').fill('GenerativeUI');
  await expect(page.getByRole('heading',{name:'GenerativeUI'})).toBeVisible();
  await page.goto('/#/patterns/playground');
  await page.getByLabel('JSX 源码').fill('<Card><Badge tone="success">在线</Badge><Button>部署</Button></Card>');
  await expect(page.getByText('在线',{exact:true})).toBeVisible();
  await page.getByText('部署',{exact:true}).click();
  await expect(page.locator('output')).toHaveText('部署');
  await page.getByRole('button',{name:'组件目录'}).click();
  await page.getByRole('combobox', { name: /交互示例/ }).click();
  await page.getByRole('listbox').getByRole('option', { name: /^Skeleton ·/ }).click();
  await page.getByRole('button',{name:'紧凑',exact:true}).click();
  await expect(page.getByLabel('TSX 示例')).toContainText('density="compact"');
  await expect(page.getByLabel('TSX 示例')).toContainText('<Skeleton');
});

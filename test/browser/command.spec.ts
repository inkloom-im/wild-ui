import { expect, test } from '@playwright/test';

test('command searches keywords, executes by keyboard and syncs desktop sidebar', async ({page}) => {
  await page.goto('/#/components/command');
  const dialog = page.getByRole('dialog',{name:'工作区命令'});
  await page.keyboard.press('Control+k');
  const search = dialog.getByRole('combobox',{name:'搜索命令'});
  await expect(search).toBeFocused();
  await search.fill('jobs');
  await expect(dialog.getByRole('option')).toHaveCount(1);
  await search.press('ArrowDown');
  await search.press('Enter');
  await expect(dialog).toBeHidden();
  await expect(page.getByRole('navigation',{name:'工作区导航'}).getByRole('link',{name:'后台任务'})).toHaveAttribute('aria-current','page');
  await expect(page.getByRole('heading',{name:'后台任务队列',exact:true})).toBeVisible();
});

test('mobile command supports empty and disabled commands, then resets and restores focus', async ({page}) => {
  await page.setViewportSize({width:390,height:844});
  await page.goto('/#/patterns/navigation');
  const trigger = page.getByRole('button',{name:'打开命令面板'});
  const dialog = page.getByRole('dialog',{name:'工作区命令'});
  await trigger.click();
  const search = dialog.getByRole('combobox',{name:'搜索命令'});
  await search.fill('zzzz');
  await expect(dialog.getByText('没有匹配的命令')).toBeVisible();
  await search.fill('归档');
  await expect(dialog.getByRole('option',{name:/归档/})).toHaveAttribute('aria-disabled','true');
  await search.press('Enter');
  await expect(dialog).toBeVisible();
  await search.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(trigger).toBeFocused();
  await trigger.click();
  await expect(search).toHaveValue('');
  await dialog.getByRole('option',{name:/工作区设置/}).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByRole('heading',{name:'工作区设置',exact:true})).toBeVisible();
});

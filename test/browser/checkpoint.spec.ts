import { expect, test } from '@playwright/test';

test('Checkpoint preview and cancel never restore; explicit retry updates the plan', async ({page}) => {
  await page.goto('/#/components/checkpoint');
  const trigger = page.getByRole('button',{name:'查看恢复：横版封面生成前'});
  const plan = page.getByRole('region',{name:'封面发布计划'});
  await trigger.press('Enter');
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByRole('button',{name:'取消'})).toBeFocused();
  await expect(dialog.getByText(/参考图与文案会保留/)).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(trigger).toBeFocused();
  await expect(plan.getByText('失败')).toBeVisible();

  await trigger.click();
  await dialog.getByRole('button',{name:'确认恢复'}).press('Enter');
  await expect(dialog.getByRole('button',{name:'恢复中'})).toBeDisabled();
  await page.keyboard.press('Escape');
  await expect(dialog.getByRole('alert')).toContainText('未能确认恢复结果');
  await dialog.getByRole('button',{name:'重试恢复'}).press('Enter');
  await expect(dialog.getByRole('status')).toHaveText('已恢复到此检查点。');
  await dialog.getByRole('button',{name:'关闭'}).click();
  await expect(trigger).toBeFocused();
  await expect(plan.getByText('已回到生成前，素材仍保留，等待重新生成。')).toBeVisible();
});

test('Checkpoint is bounded on 320px and explains disabled restores', async ({page}) => {
  await page.setViewportSize({width:320,height:760});
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/#/components/checkpoint');
  await expect(page.getByRole('button',{name:'查看恢复：早期草稿'})).toBeDisabled();
  await expect(page.getByText('保存的参考图已失效，不能恢复。')).toBeVisible();
  await page.getByRole('button',{name:'查看恢复：横版封面生成前'}).click();
  const dialog = page.getByRole('dialog');
  const spacing = await dialog.evaluate(popup => {
    const box = (selector: string) => popup.querySelector(selector)!.getBoundingClientRect();
    return {beforeImpact:box('.rw-checkpoint-impact').top - box('.rw-checkpoint-heading').bottom,
      afterImpact:box('.rw-checkpoint-actions').top - box('.rw-checkpoint-impact').bottom};
  });
  expect(spacing.beforeImpact).toBeGreaterThanOrEqual(14);
  expect(spacing.afterImpact).toBeGreaterThanOrEqual(14);
  const box = await dialog.boundingBox();
  expect(box?.x).toBeGreaterThanOrEqual(0);
  expect((box?.x ?? 0) + (box?.width ?? Infinity)).toBeLessThanOrEqual(320);
  await dialog.getByRole('button',{name:'取消'}).click();
  await expect(dialog).toBeHidden();
});

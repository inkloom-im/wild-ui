import {test,expect,devices} from '@playwright/test';
for(const device of ['iPhone 13','Pixel 7']){
  test.describe(device,()=>{
    const {viewport,userAgent,deviceScaleFactor,hasTouch}=devices[device];
    test.use({viewport,userAgent,deviceScaleFactor,hasTouch,isMobile:true});
    test('long press, scroll cancellation and touch selection',async({page:p})=>{
      await p.goto('/#/patterns/1.2');await p.getByRole('button',{name:'触控'}).tap();
      const card=p.getByText('模型 · Atlas');await card.scrollIntoViewIfNeeded();
      const box=(await card.boundingBox())!,x=box.x+18,y=box.y+10;
      const cdp=await p.context().newCDPSession(p);
      const touch=(type:'touchStart'|'touchMove'|'touchEnd',d=0)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y:y+d}]});
      await touch('touchStart');await touch('touchMove',-30);await touch('touchEnd');await p.waitForTimeout(620);
      await expect(p.getByRole('dialog')).not.toBeVisible();
      await card.scrollIntoViewIfNeeded();const current=(await card.boundingBox())!;
      await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:current.x+20,y:current.y+8}]});
      await expect(p.getByRole('dialog')).toBeVisible();await touch('touchEnd');
      await p.getByRole('button',{name:'Orion'}).tap();await expect(p.getByText('模型 · b')).toBeVisible();
    });
    test('keyboard viewport and orientation changes retain input',async({page:p})=>{
      await p.goto('/#/patterns/1.2');await p.getByRole('button',{name:'触控'}).tap();
      const input=p.getByLabel('备注');await input.fill('Atlas');await input.focus();
      await p.setViewportSize({width:380,height:350});await expect(input).toBeInViewport();
      await p.setViewportSize({width:780,height:380});await expect(input).toHaveValue('Atlas');
      const tree=await p.locator('.rw-keyboard').ariaSnapshot();
      expect(tree).toContain('button "模型操作"');expect(tree).toContain('textbox "备注"');
    });
  });
}
test('forced colors, reduced motion and accessible chart table',async({page:p})=>{
  await p.emulateMedia({forcedColors:'active',reducedMotion:'reduce'});
  await p.goto('/#/patterns/1.2');await p.getByRole('button',{name:'看板'}).click();
  const action=p.getByRole('button',{name:'数据表',exact:true});
  await action.focus();await p.keyboard.press('Enter');
  const table=p.locator('.rw-insight table');
  await expect(table.getByRole('columnheader')).toHaveCount(3);
  expect(await table.ariaSnapshot()).toContain('Atlas 1');
});

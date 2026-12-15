import { selectChoice } from '../select-choice';
import {test,expect} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
for(const route of ['models','arena','runs','prompt','monitor','design']){
  for(const width of [320,1280]){
    test('accessible '+route+' '+width,async({page:p})=>{
      await p.setViewportSize({width,height:850});
      await p.goto('/#/patterns/1.3/'+route);
      await p.locator('.wild-scene h2').first().waitFor();
      if(route==='models')await p.getByText('已载入 100 行').waitFor();
      const report=await new AxeBuilder({page:p}).include('main').withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']).analyze();
      expect(report.violations.map(v=>[v.id,v.nodes[0].html,v.nodes[0].failureSummary])).toEqual([]);
    });
  }
}
const cases=[
  ['eq','1','Atlas 1'],['gt','999995','Atlas 999996'],['gte','999990','Atlas 999990'],
  ['lt','5','Atlas 1'],['lte','5','Atlas 1'],['contains','123','Atlas 123']
];
for(const width of [390,1280])for(const [op,term,first] of cases){
  test('text query '+op+' '+width,async({page:p})=>{
    await p.setViewportSize({width,height:800});
    await p.goto('/#/patterns/1.3/models');
    await p.getByRole('button',{name:'添加条件'}).click();
    await selectChoice(p.getByRole('combobox',{name:'字段',exact:true}),'模型名');
    await selectChoice(p.getByRole('combobox',{name:'运算符'}), {eq:'等于', gt:'大于', gte:'不小于', lt:'小于', lte:'不大于', contains:'包含'}[op]!);
    await p.getByLabel('条件值').fill((op==='contains'?'':'Atlas ')+term);
    await p.getByRole('button',{name:'应用筛选'}).click();
    await expect(p.locator('.wild-remote').getByText(first,{exact:true}).first()).toBeVisible();
    await expect(p).toHaveURL(/filters=/);
    await p.getByRole('button',{name:'清除筛选',exact:true}).click();
    await expect(p).not.toHaveURL(/filters=/);
  });
}
for(const width of [320,390,550,1280]){
  test('edit from detail and restore focus '+width,async({page:p})=>{
    await p.setViewportSize({width,height:800});
    await p.goto('/#/patterns/1.3/models');
    const trigger=width<700?p.getByRole('button',{name:'打开详情'}).first():p.getByRole('button',{name:'编辑模型'});
    await expect(trigger).toBeEnabled();
    await trigger.press('Enter');
    const dialog=p.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await dialog.getByRole('textbox',{name:'模型名'}).fill('Revised');
    await dialog.getByRole('button',{name:'提交'}).click();
    await expect(dialog.getByText('已提交',{exact:true})).toBeVisible();
    await p.keyboard.press('Escape');
    await expect(dialog).not.toBeVisible();
    await expect(p.locator('.wild-remote').getByText('Revised',{exact:true}).first()).toBeVisible();
  });
}
for(const palette of ['original','dark','mono','industrial','forest','ocean','contrast']){
  for(const density of ['compact','comfortable','spacious']){
    for(const mode of ['touch','keyboard','forced','reduced','zoom'] as const){
      test('control behavior '+[palette,density,mode].join(' '),async({browser})=>{
        const context=await browser.newContext({
          viewport:{width:mode==='zoom'?320:mode==='touch'?390:1280,height:840},
          hasTouch:mode==='touch',forcedColors:mode==='forced'?'active':'none',
          reducedMotion:mode==='reduced'?'reduce':'no-preference'
        });
        try{
          const p=await context.newPage();
          await p.goto('/#/patterns/1.3/design');
          await selectChoice(p.getByRole('combobox',{name:'配色'}),palette);
          await selectChoice(p.getByRole('combobox',{name:'密度'}),density);
          const panel=p.getByRole('region',{name:'常规',exact:true});
          const toggle=panel.getByRole('switch'),box=panel.getByRole('checkbox'),slider=panel.getByRole('slider');
          if(mode==='touch'){
            await panel.getByText('启用',{exact:true}).tap();await expect(toggle).not.toBeChecked();
            await panel.getByText('记录日志',{exact:true}).tap();await expect(box).not.toBeChecked();
            expect((await slider.boundingBox())!.height).toBeGreaterThanOrEqual(44);
          }else if(mode==='keyboard'){
            await panel.getByRole('textbox').press('Tab');await expect(slider).toBeFocused();
            await slider.press('Tab');await expect(box).toBeFocused();
            await box.press('Tab');await expect(toggle).toBeFocused();
            await toggle.press('Space');await expect(toggle).not.toBeChecked();
          }else if(mode==='forced'){
            await slider.press('End');await expect(slider).toHaveValue('100');
            expect(await slider.evaluate(el=>getComputedStyle(el).outlineStyle)).not.toBe('none');
            await slider.press('Home');await expect(slider).toHaveValue('0');
          }else if(mode==='reduced'){
            await toggle.press('Space');await expect(toggle).not.toBeChecked();
            expect(await panel.evaluate(el=>el.getAnimations({subtree:true}).filter(a=>a.playState==='running').length)).toBe(0);
          }else{
            for(const item of [slider,panel.getByRole('button'),panel.getByRole('textbox')]){
              const rect=await item.boundingBox();
              expect(rect!.x).toBeGreaterThanOrEqual(0);expect(rect!.x+rect!.width).toBeLessThanOrEqual(320);
            }
          }
        }finally{await context.close();}
      });
    }
  }
}

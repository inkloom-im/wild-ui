import {test,expect} from '@playwright/test';
const palettes=['original','mono','industrial','forest','ocean','contrast'];
for(const palette of palettes)for(const mode of ['light','dark'])for(const width of [390,1040]){
  test([palette,mode,width].join(' '),async({page:p})=>{
    await p.setViewportSize({width,height:900});await p.goto('/#/patterns/1.1');
    await p.getByText('设计系统',{exact:true}).click();
    await p.getByRole('button',{name:palette,exact:true}).click();
    await p.getByRole('button',{name:mode,exact:true}).last().click();
    await p.mouse.move(0,0);
    await expect(p.locator('[data-rw-palette]').first()).toHaveScreenshot([palette,mode,width].join('-')+'.png');
  });
}
for(const [name,id] of [['虚拟编辑','grid'],['千轮对话','archive'],['表单设计','builder'],['并行会话','chat'],['工作流','agent'],['工作空间','dock'],['联动图表','metric'],['移动端','mobile']])for(const width of [390,1040]){
  test(id+' '+width,async({page:p})=>{
    await p.setViewportSize({width,height:900});await p.goto('/#/patterns/1.1');
    await p.getByRole('navigation',{name:'功能区'}).getByText(name).click();
    await p.mouse.move(0,0);
    const panel=p.locator('section.rw-arrive');
    await expect(panel).toHaveAttribute('aria-label',name);
    await expect(panel).toHaveScreenshot(id+'-'+width+'.png');
  });
}

import { selectChoice } from '../select-choice';
import {test,expect,type Page} from '@playwright/test';
const names=["模型服务","长对话","设计系统","表单设计","智能对话","工作流","编辑器","写作","看板","触控"];
async function view(p:Page,i:number,width=1000){
  await p.setViewportSize({width,height:920});
  await p.goto('/#/patterns/1.2');
  await p.getByRole('navigation',{name:'应用'}).getByRole('button',{name:names[i],exact:true}).click();
  const panel=p.getByRole('region',{name:names[i],exact:true}).first();
  await expect(panel).toBeVisible();
  if(i===1)await expect(p.getByText('请求 5000',{exact:true})).toBeVisible();
  if(i===4||i===6)await expect(p.locator('.rw-rich-md img').first()).toBeAttached();
  if(i===6)await expect(p.locator('.cm-editor')).toBeVisible();
  await p.mouse.move(1,1);
  await p.evaluate(async()=>{await document.fonts.ready;});
  return panel;
}
for(const width of [390,1080,1440])for(const i of names.keys()){
  test('application '+i+' width '+width,async({page})=>{
    const panel=await view(page,i,width);
    await expect(panel).toHaveScreenshot('workspace-'+i+'-'+width+'.png');
  });
}
for(const palette of ['original','dark','mono','industrial','forest','ocean','contrast'])for(const density of ['compact','comfortable','spacious'])for(const dark of [false,true]){
  test('controls '+palette+' '+density+' '+dark,async({page:p})=>{
    await view(p,2);await selectChoice(p.getByRole('combobox',{name:'配色'}),palette);await selectChoice(p.getByRole('combobox',{name:'密度'}),density);
    if(dark)await p.getByRole('button',{name:'暗色'}).click();
    await p.mouse.move(0,0);
    await expect(p.locator('.samples12')).toHaveScreenshot(palette+'-'+density+'-'+(dark?'dark':'light')+'.png');
  });
}

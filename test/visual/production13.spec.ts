import {test,expect} from '@playwright/test';
for(const palette of ['original','dark','mono','industrial','forest','ocean','contrast']){
  for(const density of ['comfortable','compact','spacious']){
    for(const width of [390,1100]){
      test('controls '+[palette,density,width].join(' '),async({page:p})=>{
        await p.setViewportSize({width,height:1000});await p.goto('/#/patterns/1.3/design');
        await p.getByLabel('配色').selectOption(palette);
        await p.getByLabel('密度').selectOption(density);
        await p.mouse.move(0,0);
        const panel=p.locator('.wild-cards');
        await expect(panel).toHaveScreenshot([palette,density,width,'rest.png'].join('-'));
        await panel.getByRole('textbox').first().press('Tab');
        await panel.getByRole('button').first().hover();
        await expect(panel).toHaveScreenshot([palette,density,width,'focus.png'].join('-'));
      });
    }
  }
}

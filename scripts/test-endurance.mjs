import {preview} from 'vite';
import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
const host=await preview({build:{outDir:process.env.WILD_BUILD||'site-dist'},preview:{host:'127.0.0.1',port:4194,strictPort:true}});
let browser;
try{
  browser=await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE});
  const page=await browser.newPage(),cdp=await page.context().newCDPSession(page),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto('http://127.0.0.1:4194/#/patterns/1.1');
  const nav=page.getByRole('navigation',{name:'功能区'});
  const grid=page.locator('.rw-window-grid');
  await grid.waitFor();
  const start=Date.now(),seconds=Number(process.env.WILD_SECONDS??1800);
  assert.ok(Number.isFinite(seconds)&&seconds>0);
  let rounds=0,base=0,max=0;
  do{
    await grid.evaluate(el=>{el.scrollTop=el.scrollHeight;});
    await grid.getByText('Atlas 100000',{exact:true}).waitFor({timeout:6000});
    await grid.locator('[data-pos="99999-1"]').dblclick();
    const input=grid.getByRole('spinbutton',{name:'限额'});
    await input.fill('8642');await input.press('Enter');
    await grid.getByText('8642',{exact:true}).waitFor();
    await page.getByRole('button',{name:'撤销',exact:true}).waitFor();
    await page.getByRole('button',{name:'撤销',exact:true}).click();
    const peak=await grid.evaluate(async el=>{
      let peak=0;
      for(let i=0;i<50;i++){
        el.scrollTop=el.scrollHeight*((i*31)%50)/50;
        await new Promise(resolve=>setTimeout(resolve,90));
        peak=Math.max(peak,el.querySelectorAll('tbody tr').length);
      }
      return peak;
    });
    assert.ok(peak>=10&&peak<=25);
    await nav.getByText('千轮对话').click();
    await page.getByText('请求 1000',{exact:true}).waitFor();
    assert.equal(await page.locator('.rw-chat-turn').count(),16);
    await nav.getByText('虚拟编辑').click();await grid.waitFor();
    await cdp.send('HeapProfiler.collectGarbage');
    const heap=Math.round((await cdp.send('Runtime.getHeapUsage')).usedSize/1048576*10)/10;
    rounds++;
    if(rounds===3)base=heap;
    if(rounds>=4)max=Math.max(max,heap-base);
    if(rounds<=3||rounds%10===0)console.log({rounds,heap,peak,seconds:(Date.now()-start)/1000});
    assert.deepEqual(errors,[]);
  }while(Date.now()-start<seconds*1000);
  console.log({rounds,maxGrowthMiB:max,durationSeconds:(Date.now()-start)/1000});
  assert.ok(max<24,'Unexpected retained heap');
}finally{await browser?.close();await host.close();}

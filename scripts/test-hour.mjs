import {preview} from 'vite';
import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
const host=await preview({build:{outDir:process.env.WILD_BUILD||'site-dist'},preview:{host:'127.0.0.1',port:Number(process.env.WILD_SOAK_PORT??4195),strictPort:true}});
let browser;
try{
  browser=await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE});
  const context=await browser.newContext();
  const page=await context.newPage(),cdp=await page.context().newCDPSession(page),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const origin='http://127.0.0.1:'+host.httpServer.address().port;
  await page.goto(origin+'/#/patterns/1.2');
  const nav=page.getByRole('navigation',{name:'应用'}),grid=page.locator('.rw-matrix');
  await grid.waitFor();
  const start=Date.now(),seconds=Number(process.env.WILD_SECONDS??3600);
  assert.ok(Number.isFinite(seconds)&&seconds>0);
  let rounds=0,base=0,max=0,peak=0,threads=0;
  const peer=await page.context().newPage(),second=await page.context().newPage();
  for(const tab of [peer,second]){
    tab.on('pageerror',e=>errors.push(e.message));
    await tab.goto(origin+'/#/patterns/2.0');
    await tab.getByRole('textbox',{name:'协作草稿'}).waitFor();
    if(tab===peer)await tab.getByRole('button',{name:'自动同步'}).click();
  }
  do{
    await grid.evaluate(el=>el.scrollTo(el.scrollWidth,el.scrollHeight));
    const cell=grid.locator('[data-xy="99999-99"]');
    await cell.dblclick();
    await cell.locator('input').fill('8642');await cell.locator('input').press('Enter');
    await page.getByText('已保存',{exact:true}).waitFor();assert.equal(await cell.textContent(),'8642');
    peak=Math.max(peak,await grid.evaluate(async el=>{
      let peak=0;
      for(let i=0;i<40;i++){
        el.scrollTo(el.scrollWidth*((i*11)%40)/40,el.scrollHeight*((i*31)%40)/40);
        await new Promise(resolve=>setTimeout(resolve,90));
        peak=Math.max(peak,el.querySelectorAll('[role=gridcell]').length);
      }
      return peak;
    }));
    assert.ok(peak>0&&peak<400);
    await nav.getByText('长对话').click();await page.getByText('请求 5000',{exact:true}).waitFor();
    await page.getByText('首条',{exact:true}).click();await page.getByText('请求 1',{exact:true}).waitFor();
    threads=Math.max(threads,await page.locator('.rw-thread-window article').count());
    assert.ok(threads<=32);
    await nav.getByText('模型服务',{exact:true}).click();await grid.waitFor();
    if(rounds%10===0){
      const note='revision '+rounds;
      await peer.getByRole('textbox',{name:'协作草稿'}).fill(note);
      await peer.getByRole('button',{name:'保存文本'}).click();
      await second.waitForFunction(text=>document.querySelector('textarea[aria-label="协作草稿"]')?.value===text,note,{timeout:6000});
    }
    await cdp.send('HeapProfiler.collectGarbage');
    const heap=Math.round((await cdp.send('Runtime.getHeapUsage')).usedSize/1048576*10)/10;
    rounds++;
    if(rounds===3)base=heap;
    if(rounds>=4)max=Math.max(max,heap-base);
    if(rounds<=3||rounds%10===0)console.log(JSON.stringify({rounds,heap,peak,threads,seconds:(Date.now()-start)/1000}));
    assert.deepEqual(errors,[]);
  }while(Date.now()-start<seconds*1000);
  console.log(JSON.stringify({rounds,peak,threads,maxGrowthMiB:max,durationSeconds:(Date.now()-start)/1000}));
  assert.ok(max<24,'Unexpected retained heap');
}finally{await browser?.close();await host.close();}

import assert from 'node:assert/strict';
import {preview} from 'vite';
import {chromium} from '@playwright/test';
import {gzipSync} from 'node:zlib';

const host=await preview({build:{outDir:'site-dist'},preview:{host:'127.0.0.1',port:43934,strictPort:true}});
let browser;
try{
  browser=await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE});
  for(const route of ['design','models','arena','monitor','prompt','runs']){
    const page=await browser.newPage(),errors=[],scripts=new Map();
    page.on('pageerror',e=>errors.push(e.message));
    page.on('response',response=>{
      const url=new URL(response.url());
      if(url.pathname.endsWith('.js')&&url.origin==='http://127.0.0.1:43934'){
        scripts.set(url.pathname,response.body().then(data=>gzipSync(data).length).catch(()=>0));
      }
    });
    await page.goto('http://127.0.0.1:43934/#/patterns/1.3/'+route);
    if(route==='models')await page.getByText('已载入 100 行').waitFor();
    await page.locator('.wild-scene h2').first().waitFor();await page.waitForLoadState('networkidle');
    const sizes=await Promise.all(scripts.values());
    assert(sizes.length&&sizes.every(n=>n>0),'Missing route JS sample');
    const bytes=sizes.reduce((a,b)=>a+b,0);
    // A consistent route switch is a synthetic benchmark, not a field INP measurement.
    const times=await page.evaluate(async()=>{
      const frame=()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(()=>ok(performance.now()))));
      const times=[];
      for(let n=0;n<20;n++){
        const start=performance.now();
        document.querySelector('.wild-nav a[href$="/'+(n%2?'design':'arena')+'"]').click();
        const end=await frame();
        times.push(end-start);
      }
      return times.sort((a,b)=>a-b);
    });
    console.log(JSON.stringify({route,chunks:sizes.length,gzip:bytes,p95SwitchMs:Math.round(times[18])}));
    assert.deepEqual(errors,[]);
    await page.close();
  }
}finally{await browser?.close();await host.close();}

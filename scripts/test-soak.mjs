import assert from 'node:assert/strict';
import { preview } from 'vite';
import { chromium } from '@playwright/test';

const host=await preview({build:{outDir:'site-dist'},preview:{host:'127.0.0.1',port:4191,strictPort:true}});
let browser;
try{
  browser=await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE});
  const page=await browser.newPage();
  const cdp=await page.context().newCDPSession(page);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto('http://127.0.0.1:4191/#/patterns/v1');
  const nav=page.getByRole('navigation',{name:'模型运营'});
  await nav.getByText('十万行').click();
  const viewport=page.locator('.rw-data-table[data-virtualized]');
  await viewport.waitFor();
  const heaps=[];
  for(let batch=0;batch<10;batch++){
    await nav.getByText('指标分析').click();
    await page.getByText('实时刷新',{exact:true}).click();
    await page.waitForTimeout(1900);
    await page.getByText('暂停刷新',{exact:true}).click();
    await nav.getByText('十万行').click();
    const max=await viewport.evaluate(async el=>{
      let max=0;
      for(let i=0;i<120;i++){
        el.scrollTop=el.scrollHeight*((i*17)%120)/119;
        await new Promise(r=>setTimeout(r,70));
        max=Math.max(max,el.querySelectorAll('tr').length);
      }
      return max;
    });
    assert.ok(max<100);
    await cdp.send('HeapProfiler.collectGarbage');
    const heap=(await cdp.send('Runtime.getHeapUsage')).usedSize;
    heaps.push(heap);
    console.log('batch',batch+1,'heap MiB',(heap/1048576).toFixed(1),'max rows',max);
  }
  assert.deepEqual(errors,[]);
  assert.ok(heaps.at(-1)-heaps[1]<16*1048576,'Retained over 16 MiB after warmup');
}finally{await browser?.close();await host.close();}

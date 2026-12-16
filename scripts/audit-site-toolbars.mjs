// Measures resting borders in the shipped site. Opt-in toolbars and geometric
// candidates are counted separately; this is not a count of CSS classes.
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { preview } from 'vite';
import { chromium, webkit } from '@playwright/test';

const flags=Object.fromEntries(process.argv.slice(2).map(arg=>arg.replace(/^--/,'').split('=')));
const build=resolve(flags.build||'site-dist');
const widths=[[390,844,true],[820,1180,true],[1440,960,false]]
  .filter(([width])=>!flags.width||flags.width.split(',').includes(String(width)));
const routes=new Set();
const sitemap=await readFile(resolve(build,'sitemap.xml'),'utf8');
for(const match of sitemap.matchAll(/<loc>https:\/\/ui\.inkloom\.im([^<]+)<\/loc>/g)) routes.add(match[1]);
const entry=await readFile('demo/main.tsx','utf8');
for(const match of entry.matchAll(/['"](\#\/(?:patterns|examples)[^'"]*)['"]/g)) routes.add('/'+match[1].replace(/\/+$/,''));
for(const name of ['arena','runs','prompt','monitor','design']) routes.add('/#/patterns/1.3/'+name);
for(const name of ['api/Button','api/BranchNavigator','production-foundations']) routes.add('/#/patterns/'+name);
const requested=flags.routes?flags.routes.split(','):[...routes];
const openLabels={
  '/#/patterns/model-admin':['高级筛选','保存视图','列配置','新增模型'],
  '/#/patterns/model-admin/virtual':['编辑模型 00001 Atlas'],
  '/#/patterns/production-foundations':['Review configuration'],
  '/#/patterns/navigation':['打开命令面板'],
  '/#/patterns/2.1':['编辑草稿'],
  '/#/patterns/v1':['打开抽屉'],
  '/docs/components/dialog':['打开 Dialog'],
  '/docs/components/popover':['打开浮层'],
  '/docs/components/agent-studio':['工作流版本与 JSON'],
  '/docs/components/branch-navigator':['版本树'],
};
const port=Number(flags.port||4418), origin='http://127.0.0.1:'+port;
const server=await preview({build:{outDir:build},preview:{port,host:'127.0.0.1',strictPort:true}});
const isWebKit=flags.engine==='webkit';
const browser=await (isWebKit?webkit:chromium).launch(isWebKit?{}:{
  executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE,args:['--no-sandbox'],
});

// Execute in the document. Rectangles are used only for visible, framed
// faces; native text labels, unstyled anchors and selection text are not keys.
function measure() {
  const bounds=node=>node.getBoundingClientRect();
  const css=node=>getComputedStyle(node);
  const touch=matchMedia('(pointer:coarse)').matches;
  const id=node=>[...node.classList].slice(0,3).join('.')||node.localName;
  const selector='button, .rw-pressable[role="button"], a.rw-button, a.site-toolbar-link, input.rw-input:not([type="hidden"],[type="checkbox"],[type="radio"],[type="range"]), select.rw-input, .rw-segmented-track';
  const exempt=[
    ['data-table','table,.rw-data-cards,.rw-pagination-pages'],
    ['menu-calendar','[role=menu],[role=listbox],.rw-calendar,.rw-file-tree,.rw-date-select-list,.lab-reference aside nav'],
    ['compound','[role=tablist],.rw-input-group,.rw-number-rail,.rw-pagination-size,.rw-time-pair,.rw-citation-trigger,.rw-sortable-handle,.rw-form-studio-versions'],
    ['illustration','.rw-agent-flow,.rw-stat-card,.rw-aspect-ratio,.rw-sparkline,.rw-video-keyframe,.rw-avatar'],
    ['explicit-density','[data-toolbar-policy="dense"],[data-toolbar-policy="specimen"]'],
  ];
  const managed='.site-toolbar,.site-control-row,.lab-actions,.rw-form-actions,.rw-dialog-actions,.rw-composer-bar,.rw-artifact-bar,.rw-filter-bar-actions,.rw-bulk-actions,.rw-date-entry,.rw-range-time,.rw-range-presets,.rw-range-footer,.rw-range-nav,.rw-range-fields > div,.rw-range-time-hours,.rw-filter-builder > .rw-tool-row,.rw-ai-feedback,.rw-input-actions,.rw-dashboard-toolbar,.rw-form-studio-toolbar,.model-tools';
  const groupable='.site-toolbar,.rw-tool-row,.rw-pro-row,.rw-card-actions,.site-control-row,[role=toolbar],.rw-dialog-actions,.rw-form-actions,.rw-filter-bar-actions,.rw-app-page-actions,.model-tools';
  const isVisible=node=>{
    const r=bounds(node);
    return r.width>4&&r.height>4&&css(node).visibility==='visible'&&!node.closest('[hidden],[inert],[aria-hidden=true]')&&
      ![...ancestors(node)].some(parent=>parent.localName==='details'&&!parent.open&&!parent.querySelector(':scope > summary')?.contains(node));
  };
  function* ancestors(node){for(let p=node.parentElement;p;p=p.parentElement)yield p;}
  const selectors=[...document.querySelectorAll(selector)];
  const faces=selectors.filter(node=>{
    if(!isVisible(node)||node.classList.contains('rw-sr-only')||node.matches('.rw-switch-input'))return false;
    if(node.closest('.rw-number-rail')&&node.parentElement?.matches('.rw-number-step'))return false;
    return true;
  });
  const groups=new Map(), exceptions={}, candidates=[], declared=[], icons=[];
  let standalone=0;
  const classify=(node,type)=>{
    for(const [reason,query] of exempt)if(node.closest(query))return [null,reason];
    const owner=node.closest(managed);
    if(owner&&(node.parentElement===owner||[...ancestors(node)].some(ancestor=>
      ancestor.matches('.site-toolbar-field,.rw-field,.rw-range-time,.rw-form-studio-layout,.rw-composer-model,.rw-collapsible')&&
      ancestor.closest(managed)===owner))) {
      // A wrapper only declares a row if it actually resolves the policy.
      // On the baseline, CSS just happens to use some of these component classes.
      const isDeclared=owner.matches('.site-toolbar')||!!css(owner).getPropertyValue('--site-toolbar-face').trim();
      if(isDeclared)return [owner,'declared'];
    }
    if(node.closest('.rw-example-sizes,[aria-label="尺寸示例"],[aria-label="Size examples"]'))return [null,'explicit-density'];
    const semantic=node.closest(groupable);
    if(semantic&&semantic.querySelectorAll(selector).length<=18)return [semantic,'candidate'];
    for(const p of ancestors(node)){
      if(p.matches('main, article, body, aside, .rw-suite-panel, .docs-example-preview,.docs-preview')||p.querySelectorAll(selector).length>12)break;
      const d=css(p).display;
      if(/flex|grid/.test(d)&&p.querySelectorAll(selector).length>1)return [p,'candidate'];
    }
    return [null,'not-row'];
  };
  const name=node=>(node.getAttribute('aria-label')||node.textContent||node.getAttribute('placeholder')||node.title||'').trim().replace(/\s+/g,' ').slice(0,66);
  const size=node=>{
    const r=bounds(node), s=css(node);
    const rim=Math.max(0,...s.boxShadow.split(/,(?![^()]*\))/).filter(t=>!t.includes('inset'))
      .map(t=>(t.match(/-?[\d.]+px/g)||[]).map(parseFloat)).filter(([, , blur])=>blur===0).map(([,y,,spread])=>y+(spread||0)));
    return {node,x:r.left,y:r.top,b:r.bottom,w:r.width,h:r.height,c:(r.top+r.bottom)/2,v:r.bottom+rim};
  };
  for(const node of faces) {
    const kind=node.matches('.rw-segmented-track')?'segmented':node.matches('input,select,[role=combobox]')?'field':
      node.matches('[data-size^=icon]')||(!node.textContent.trim()&&node.querySelector('svg')&&node.hasAttribute('aria-label'))?'icon':'button';
    const [owner,role]=classify(node,kind);
    if(role==='not-row'){standalone++;continue;}
    if(role!=='declared'&&role!=='candidate') {exceptions[role]=(exceptions[role]||0)+1;continue;}
    const pair={...size(node),kind};
    if(owner){
      const group=groups.get(owner)||{role,items:[]};
      group.items.push(pair);groups.set(owner,group);
    }
    if(touch&&kind==='icon'&&(pair.h<43.75||pair.w<43.75)) icons.push({owner:id(owner||node.parentElement),role,face:name(node),h:+pair.h.toFixed(2),w:+pair.w.toFixed(2)});
  }
  for(const [owner,{role,items}] of groups) {
    const lines=[];
    for(const face of items.sort((a,b)=>a.y-b.y||a.x-b.x)) {
      const line=lines.find(l=>Math.min(l[0].b,face.b)-Math.max(l[0].y,face.y)>Math.min(l[0].h,face.h)*.55);
      if(line)line.push(face);else lines.push([face]);
    }
    for(const line of lines) {
      if(line.length<2)continue;
      const span=k=>Math.max(...line.map(a=>a[k]))-Math.min(...line.map(a=>a[k]));
      const row={owner:id(owner),names:line.map(x=>name(x.node)),kinds:line.map(x=>x.kind),h:line.map(x=>+x.h.toFixed(2)),
        hSpread:+span('h').toFixed(2),centerGap:+span('c').toFixed(2),edgeGap:+span('b').toFixed(2),rimGap:+span('v').toFixed(2)};
      row.bad=row.hSpread>.5||row.centerGap>.5||row.edgeGap>.5||row.rimGap>1.25;
      if(role==='declared')declared.push(row);
      else if(new Set(row.kinds).size>1||row.bad)candidates.push(row);
    }
  }
  return {scroll:document.documentElement.scrollWidth,faceCount:faces.length,declared,candidates,exceptions,standalone,icons};
}
async function enter(page, route) {
  if(!flags.fresh&&route.startsWith('/docs')&&await page.locator('.docs-shell').count()){
    try {
      await page.evaluate(path=>{
        if(location.pathname===path)return;
        const link=document.createElement('a'); link.href=path; document.querySelector('.docs-shell').append(link);link.click();link.remove();
      },route);
      await page.waitForFunction(path=>document.querySelector('link[rel=canonical]')?.getAttribute('href')==='https://ui.inkloom.im'+path,route,{timeout:2500});
      return;
    } catch { /* Some engines require a real navigation when a document is already settling. */ }
  }
  if(route.startsWith('/#')&&new URL(page.url()).origin===origin)await page.goto('about:blank');
  await page.goto(route,{waitUntil:'domcontentloaded',timeout:15000});
  await page.locator('.ds-site:not(:has(.docs-static)) main').first().waitFor({state:'attached',timeout:12000});
}
try{
 await Promise.all(widths.map(async([width,height,touch])=>{
  const ctx=await browser.newContext({baseURL:origin,viewport:{width,height},hasTouch:touch,isMobile:touch,reducedMotion:'reduce'});
  const page=await ctx.newPage(), rows=[], failures=[];
  const collect=async(route,state)=>rows.push({route,state,...await page.evaluate(measure)});
  for(const [i,route] of requested.entries()){
    try {
      await enter(page,route);
      await collect(route,'default');
      if(route==='/#/patterns/system'){
        const comfortable=page.getByRole('radio',{name:'舒适',exact:true});
        if(await comfortable.isVisible()){
          await comfortable.press('ArrowRight');
          await page.locator('.system-page[data-rw-density="compact"]').waitFor({timeout:3500});
          await collect(route,'explicit compact density');
        }
      }
      const group=page.locator('.docs-live-scenes');
      const advanced=group.getByRole('button',{name:'进阶组合',exact:true});
      if(await advanced.isVisible()){
        await advanced.press('Enter');
        await group.getByRole('combobox',{name:'组合组件'}).waitFor({timeout:4000});
        await collect(route,'advanced toolbar');
      }
      if(route==='/docs/components/date-range-picker'||route==='/#/patterns/model-admin'){
        const date=page.locator('button.rw-range-trigger').first();
        if(await date.isVisible()){
          await date.press('Enter');
          const panel=page.locator('.rw-range-panel');
          await panel.waitFor({timeout:3500});
          await collect(route,'opened: date range');
          const time=panel.locator('.rw-range-time > button').first();
          if(await time.isVisible()){
            await time.press('Enter');
            await page.locator('.rw-range-time-menu').waitFor({timeout:2500});
            await collect(route,'opened: time chooser');
            await page.keyboard.press('Escape');
          }
          if(await panel.isVisible())await page.keyboard.press('Escape');
        }
      }
      for(const label of openLabels[route]||[]){
        const control=page.getByRole('button',{name:label,exact:true}).first();
        if(await control.isVisible()&&await control.isEnabled()){
          await control.press('Enter',{timeout:2000});
          await collect(route,'opened: '+label);
          await page.keyboard.press('Escape');
        }
      }
    } catch(error){failures.push({route,error:error.message.split('\n')[0]});}
    if((i+1)%50===0) console.log(width,i+1);
  }
  const dest=(flags.out||'/tmp/wild-toolbar-audit')+'-'+width+'.json';
  const sum=fn=>rows.reduce((n,row)=>n+fn(row),0);
  const statistics={width,routes:requested.length,states:rows.length,faces:sum(r=>r.faceCount),declared:sum(r=>r.declared.length),
    declaredBad:sum(r=>r.declared.filter(x=>x.bad).length),geometric:sum(r=>r.candidates.length),geometricBad:sum(r=>r.candidates.filter(x=>x.bad).length),
    exceptions:sum(r=>Object.values(r.exceptions).reduce((a,b)=>a+b,0)),standalone:sum(r=>r.standalone),smallIcons:sum(r=>r.icons.length),
    overflows:rows.filter(r=>r.scroll>width+1).map(r=>r.route),failures};
  await writeFile(dest,JSON.stringify({statistics,rows})); console.log(JSON.stringify(statistics));
  await ctx.close();
 }));
}finally{await browser.close();await server.close();}

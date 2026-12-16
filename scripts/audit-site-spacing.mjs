// Reproducible audit of shipped pages, not a CSS-selector count. Run after
// build:demo. Use --engine=webkit --sample=1 for an independent engine check.
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { preview } from 'vite';
import { chromium, webkit } from '@playwright/test';

const options = Object.fromEntries(process.argv.slice(2).map(arg => arg.replace(/^--/, '').split('=')));
const engine = options.engine === 'webkit' ? webkit : chromium;
const dimensions = [
  { width:390, height:844, touch:true },
  { width:820, height:1180, touch:true },
  { width:1440, height:960, touch:false },
].filter(x => !options.width || options.width.split(',').includes(String(x.width)));
const build = resolve(options.build ?? 'site-dist');
const port = Number(options.port ?? 4375);
const base = 'http://127.0.0.1:' + port;
const routes = new Set();
const sitemap = await readFile(resolve(build, 'sitemap.xml'), 'utf8');
for (const match of sitemap.matchAll(/<loc>https:\/\/ui\.inkloom\.im([^<]+)<\/loc>/g)) routes.add(match[1]);
const entry = await readFile('demo/main.tsx', 'utf8');
for (const match of entry.matchAll(/['"](\#\/(?:patterns|examples)[^'"]*)['"]/g)) routes.add('/'+match[1].replace(/\/+$/,''));
for (const name of ['arena','runs','prompt','monitor','design']) routes.add('/#/patterns/1.3/'+name);
for (const name of ['api/Button','api/BranchNavigator','production-foundations']) routes.add('/#/patterns/'+name);
const shortlist = ['/','/docs','/docs/installation','/docs/theming','/docs/components','/docs/ai-elements',
 '/docs/components/branch-navigator','/docs/components/message-thread','/docs/components/agent-studio','/docs/components/chat-search',
 '/docs/components/form','/docs/components/input','/docs/components/text-field','/docs/components/select','/docs/components/button','/docs/components/composer',
 '/docs/components/popover','/docs/components/switch','/docs/components/slider','/docs/components/input-group','/docs/components/prompt-studio',
 '/docs/components/filter-bar','/docs/components/data-table','/docs/components/server-data-table','/docs/components/dashboard-studio','/docs/components/form-studio',
 '/docs/components/workspace-nav','/docs/components/diff-view','/docs/components/inline-citation','/docs/components/button-group',
 '/#/examples','/#/patterns/playground','/#/patterns/production-foundations','/#/patterns/model-admin','/#/patterns/model-admin/virtual',
 '/#/patterns/task-queue','/#/patterns/navigation','/#/patterns/records','/#/patterns/system','/#/patterns/api',
 '/#/patterns/2.1','/#/patterns/2.0','/#/patterns/1.1','/#/patterns/1.2','/#/patterns/1.3','/#/patterns/business','/#/patterns/studio','/#/patterns/ai-lab',
 '/#/patterns/ai-workbench','/#/patterns/ai-workbench/code'];
const requested = options.routes?.split(',') ?? (options.sample ? shortlist : [...routes]);
const inspections = {
  '/#/patterns/production-foundations': 'Review configuration',
  '/#/patterns/model-admin': '高级筛选',
  '/docs/components/popover': '打开浮层',
  '/docs/components/select': '统计周期',
  '/#/patterns/2.1': '编辑草稿',
  '/docs/components/form': '保存',
};

const server = await preview({ build:{outDir:build}, preview:{port,host:'127.0.0.1',strictPort:true} });
const executablePath = options.engine === 'webkit' ? undefined : process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE;
const browser = await engine.launch({ executablePath,
  args: options.engine === 'webkit' ? undefined : ['--no-sandbox','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1'] });
const beforeTest = /\/(?:docs\/components\/)?(message-thread|agent-studio|branch-navigator)$/;
// Content blocks delimit visual rhythm. Menu items, segmented, grid cells and
// parts within a composite control follow internal keyboard/density contracts.
function measure({opened, probeFocus}) {
  const hide = '[hidden],[inert],.rw-sr-only';
  const composite = ':is(.rw-input-group,.rw-input-otp,.rw-number-rail,[role="tablist"],[role="menu"],[role="listbox"],.rw-segmented-track,.rw-calendar,.rw-data-table td,.rw-window-grid td,.rw-matrix td,.rw-switch,.rw-range-slider,.rw-color-picker,.rw-form-studio-versions,.rw-pagination-pages,.rw-radio-group,[data-rw-clock],.rw-file-tree,.rw-reading-demo p,.lab-reference aside nav)';
  const groups = '.rw-pro-row,.rw-tool-row,.site-control-row,.lab-actions,.rw-form-actions,.rw-dialog-actions,.docs-example-toolbar,.docs-example-actions,.rw-card-actions,.model-admin-nav,.ed-actions,.rw-chat-compact-actions,.rw-prompt-tools,.rw-ai-toolbar,.rw-dialog-footer,.rw-button-group,.lab-quick-nav,.wild-nav,.ds-group ul,.navigation-specimen-tools,.rw-designer > aside:first-child,.rw-workspace-nav span[draggable=true],.rw-app-page-actions,[role="group"][aria-label="对比示例"]';
  const stacks = '.rw-disclosure-body,.rw-form-section,.site-field-stack,.rw-form-body,.rw-pro-stack,.docs-live-playground,.docs-production-fields,.rw-card-content,.rw-dialog-body,.ed-editor,.site-field,.specimen-stage>div,.rw-dock>section,.navigation-specimen';
  const interactive = 'button:not(:disabled),a[href],input:not([type="hidden"]):not(:disabled),textarea:not(:disabled),select:not(:disabled),[role="combobox"],summary';
  const direct = '.rw-input,.rw-select-shell,.rw-field,.rw-number,.rw-pro-row,.site-control-row,.rw-tool-row,.rw-input-group,.rw-form-actions,.rw-dialog-actions,.rw-disclosure-body,.rw-textarea,.rw-card-actions,.docs-example,.rw-button-group,.rw-data-table,.rw-pagination,.navigation-specimen-tools,.rw-filter-bar,.rw-pro-bulk';
  const rows = [], rules = [], exceptions = {}, seen = new Set(), focus = new Set();
  let pairCount=0,focusProbes=0,unoutlined=0;
  const companions=new Map();
  const rect = n => n.getBoundingClientRect();
  const visible = n => n && !n.closest(hide) && rect(n).height>1 && rect(n).width>1 && getComputedStyle(n).visibility!=='hidden';
  const key = n => [...n.classList].filter(x=>x!=='rw-input'&&x!=='rw-button').slice(0,2).join('.')||n.tagName.toLowerCase()+[...n.classList].slice(0,1).map(x=>'.'+x).join('');
  const identity = new Map();
  const id = n => {if(!identity.has(n)) identity.set(n,identity.size);return identity.get(n);};
  const edge = (a,b) => Math.max(a.left-b.right,b.left-a.right,a.top-b.bottom,b.top-a.bottom);
  const sameRow = (a,b) => Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top) > 1;
  function inspect(a,b,group,rule,min) {
    if (!visible(a)||!visible(b)||a===b||
        a.contains(b)||b.contains(a)) return;
    const handle = [id(a),id(b)].sort((x,y)=>x-y).join('-')+':'+rule;
    if(seen.has(handle)) return;
    seen.add(handle);
    pairCount++;
    const distance = edge(rect(a),rect(b));
    const sample = {rule,group:key(group),item:key(a),next:key(b),distance:+distance.toFixed(2),min};
    if(distance+.35 < min) rules.push(sample);
    if(rows.length<14 || distance+.35<min) rows.push(sample);
    if(rule!=='label') {
      for(const [key,neighbor] of [[a,b],[b,a]]) {
        if(key.matches(interactive)){
          focus.add(key);
          if(!companions.has(key))companions.set(key,new Set());
          companions.get(key).add(neighbor);
        }
      }
      const f = a.querySelector(':scope > .rw-input,:scope > .rw-select-shell > .rw-input');
      const g = b.querySelector(':scope > .rw-input,:scope > .rw-select-shell > .rw-input');
      if(f)focus.add(f);if(g)focus.add(g);
    }
    return distance;
  }
  const scope=document.querySelector('.ds-site');
  for(const n of scope.querySelectorAll(composite)) if(visible(n)) {const k=key(n);exceptions[k]=(exceptions[k]??0)+1;}
  for(const field of scope.querySelectorAll('.rw-field,.site-field')) {
    if(!visible(field)||field.closest(composite))continue;
    const label=field.querySelector(':scope > .rw-label,:scope > label');
    const input=field.querySelector(':scope > .rw-input,:scope > .rw-select-shell,:scope > [role="combobox"],:scope > .rw-number');
    if(label&&!label.contains(input)) inspect(label,input,field,'label',8);
  }
  for(const label of scope.querySelectorAll('.rw-control-column,.rw-designer aside > label')) {
    if(!visible(label)||label.closest(composite))continue;
    const input=label.querySelector(':scope > .rw-input,:scope > .rw-field');
    const title=[...label.childNodes].find(n=>n.nodeType===Node.TEXT_NODE&&n.textContent.trim());
    if(!input||!title)continue;
    const range=document.createRange();range.selectNode(title);
    const distance=rect(input).top-range.getBoundingClientRect().bottom;pairCount++;
    if(distance+.35<8)rules.push({rule:'label',group:key(label),item:'label text',next:key(input),distance:+distance.toFixed(2),min:8});
  }
  const selector=n=>n.matches(interactive)||n.matches(direct)||n.querySelector(interactive);
  for(const group of scope.querySelectorAll(groups)) {
    if(!visible(group)||group.closest(composite))continue;
    const children=[...group.children].map(n=>group.matches('.ds-group ul')?n.querySelector('a'):n)
      .filter(n=>visible(n)&&!n.closest(composite)&&selector(n));
    for(const a of children){
      const ra=rect(a);
      let right,below,dx=Infinity,dy=Infinity;
      for(const b of children){
        if(a===b)continue;
        const rb=rect(b);
        if(sameRow(ra,rb)&&rb.left>ra.left&&rb.left-ra.right<dx) {right=b;dx=rb.left-ra.right;}
        if(rb.top>=ra.bottom-.35&&Math.min(ra.right,rb.right)-Math.max(ra.left,rb.left)>1&&rb.top-ra.bottom<dy) {
          below=b;dy=rb.top-ra.bottom;
        }
      }
      if(right)inspect(a,right,group,'actions',8);
      if(below)inspect(a,below,group,'stack',12);
    }
  }
  for(const group of scope.querySelectorAll(stacks)) {
    if(!visible(group)||group.closest(composite))continue;
    const children=[...group.children].filter(n=>visible(n)&&!n.closest(composite));
    for(let i=1;i<children.length;i++) {
      const a=children[i-1],b=children[i];
      const knownGroup=group.matches('.rw-dock>section,.specimen-stage>div,.navigation-specimen');
      if((a.matches(direct)||a.matches(interactive)||knownGroup)&&(b.matches(direct)||b.matches(interactive)||knownGroup)
         &&!sameRow(rect(a),rect(b)))inspect(a,b,group,'stack',12);
    }
  }
  if(opened)for(const d of scope.querySelectorAll('details[open]')) {
    if(!visible(d)||d.closest(composite))continue;
    const a=d.querySelector(':scope > summary'),b=[...d.children].find(n=>n!==a&&visible(n)&&(n.matches(direct)||n.matches(interactive)||n.querySelector(interactive)));
    if(b)inspect(a,b,d,'stack',12);
  }
  if(probeFocus) {
    const controls=[...focus].filter(n=>visible(n)&&!n.closest(composite)).slice(0,36);
    // focus() after a keyboard event preserves the modality. Never activate a control.
    for(const node of controls) {
      if (!visible(node))continue;
      node.focus({preventScroll:true});
      if(document.activeElement!==node)continue;
      const owner = [node,node.closest('.rw-input-group,.rw-field')].find(e=>e&&getComputedStyle(e).outlineStyle!=='none');
      if(!owner) {unoutlined++;continue;}
      const style=getComputedStyle(owner), outer=(parseFloat(style.outlineWidth)||0)+(parseFloat(style.outlineOffset)||0);
      if(outer<1)continue;
      focusProbes++;
      const parent=owner.parentElement, box=rect(owner);
      const neighbor=[...new Set([...parent.children,...(companions.get(node)??[])])].filter(e=>e!==owner&&visible(e)&&!e.contains(node)&&!e.closest(composite)&&
        (e.matches(interactive)||e.matches(direct)||(parent.matches(groups)&&e.querySelector(interactive))));
      for(const other of neighbor) {
        const gap=edge(box,rect(other))-outer;
        if(gap+.35 < 4)rules.push({rule:'focus-neighbor',group:key(parent),item:key(owner),next:key(other),distance:+gap.toFixed(2),min:4});
      }
      for(let clip=parent;clip&&clip!==scope;clip=clip.parentElement){
        const cs=getComputedStyle(clip), b=rect(clip);
        const inner={left:b.left+clip.clientLeft,top:b.top+clip.clientTop,right:b.left+clip.clientLeft+clip.clientWidth,bottom:b.top+clip.clientTop+clip.clientHeight};
        const x=Math.min(box.left-inner.left,inner.right-box.right),y=Math.min(box.top-inner.top,inner.bottom-box.bottom);
        const near = Math.min(/hidden|auto|scroll|clip/.test(cs.overflowX)&&x>=0 ? x:Infinity,
          /hidden|auto|scroll|clip/.test(cs.overflowY)&&y>=0 ? y:Infinity);
        if(near!==Infinity) {
          const distance=near-outer;
          if(distance+.35 < 4)rules.push({rule:'focus-boundary',group:key(clip),item:key(owner),next:'scroll edge',distance:+distance.toFixed(2),min:4});
          break;
        }
      }
    }
  }
  return {title:document.title,scroll:document.documentElement.scrollWidth,pairCount,focusProbes,unoutlined,exceptions,issues:rules,samples:rows.slice(0,28)};
}
try {
 await Promise.all(dimensions.map(async ({width,height,touch})=>{
  const ctx=await browser.newContext({baseURL:base,viewport:{width,height},hasTouch:touch,isMobile:touch,reducedMotion:'reduce'});
  const page=await ctx.newPage();
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  const results=[];
  for (const route of requested){
    const start=errors.length;
    try {
      // Navigate the direct entry initially. Keep caching enabled; successive
      // public docs then take the same in-app client navigation as sidebar links.
      if(!options.fresh && route.startsWith('/docs') && new URL(page.url()).pathname.startsWith('/docs') && await page.locator('.docs-shell').count()) {
        await page.evaluate(path=>{
          if(location.pathname!==path) {
            const link=document.createElement('a');
            link.href=path;document.querySelector('.docs-shell').append(link);link.click();link.remove();
          }
        },route);
        await page.waitForFunction(path=>document.querySelector('link[rel=canonical]')?.getAttribute('href')==='https://ui.inkloom.im'+path,route);
      } else {
        if(route.startsWith('/#')&&new URL(page.url()).origin===base) await page.goto('about:blank');
        await page.goto(route,{waitUntil:'domcontentloaded',timeout:12000});
        await page.locator('.ds-site:not(:has(.docs-static)) main').first().waitFor({state:'attached',timeout:12000});
      }
      await page.keyboard.press('Tab');
      const rest=await page.evaluate(measure,{opened:false,probeFocus:true});
      results.push({route,state:'default',...rest,errors:errors.slice(start)});
      if(beforeTest.test(route)||options.sample) {
        const count=await page.evaluate(()=>{
          const owned=[...document.querySelectorAll('main details:not([open])')].filter(n=>{
            const summary=n.querySelector('summary');const r=summary?.getBoundingClientRect();
            return summary&&r?.width>0&&r.height>0&&summary.matches('.rw-disclosure')&&
              (n.querySelector('input,textarea,button')||n.classList.contains('rw-disclosure-stack'));
          }).slice(0,3);
          for(const n of owned)n.open=true;
          return owned.length;
        });
        if(count)results.push({route,state:'disclosure',...(await page.evaluate(measure,{opened:true,probeFocus:true})),errors:errors.slice(start)});
        const label=inspections[route];
        if(label){
          const target=page.getByRole('button',{name:label,exact:true}).or(page.getByRole('combobox',{name:label,exact:true})).first();
          if(await target.isVisible().catch(()=>false)){
            await target.press('Enter',{timeout:3000});
            results.push({route,state:'activated',...(await page.evaluate(measure,{opened:true,probeFocus:true})),errors:errors.slice(start)});
          }
        }
      }
    }catch(error){results.push({route,state:'load',error:error.message.split('\n')[0]});}
    if((results.length%50)===0)console.log(width,results.length,'records');
  }
  const dest=(options.out ?? '/tmp/wild-audit')+'-'+width+'.json';
  await writeFile(dest,JSON.stringify(results));
  console.log(width, JSON.stringify({routes:requested.length,records:results.length,pairs:results.reduce((a,r)=>a+(r.pairCount??0),0),
    focus:results.reduce((a,r)=>a+(r.focusProbes??0),0),failed:results.filter(r=>r.error||r.errors?.length).map(r=>r.route),
    overflows:results.filter(r=>r.scroll>width+1).length,issues:results.reduce((a,r)=>a+(r.issues?.length??0),0),dest}));
  await ctx.close();
 }));
} finally { await browser.close(); await server.close(); }

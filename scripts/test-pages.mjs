// Builds isolated consumer pages in memory. No source from sibling apps goes into dist.
import {build} from 'vite';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {readFileSync,unlinkSync,writeFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
import {chromium} from '@playwright/test';

const root=resolve(process.argv[2]??'..');
const migrated=!!process.argv[2];
const rex=resolve(root,'rex-ai-tools/frontend/app'),huabu=resolve(root,'huabu/web/src');
const about=readFileSync(resolve(root,'rex-hugo/content/about/index.en.md'),'utf8');
const title=JSON.parse(about.match(/^title: (".*")/m)[1]);
const desc=JSON.parse(about.match(/^description: (".*")/m)[1]);
const pages=[
  ['admin','Cedar',`import {AdminDataTable} from "consumer-table";
  function Pilot(){
    const rows=[{id:"1",name:"Cedar"}];
    return <UI.Card><UI.Button asChild><a href="#models">Models</a></UI.Button>
      <UI.Dialog.Root><UI.Dialog.Trigger>Filter</UI.Dialog.Trigger><UI.Dialog.Content>
        <UI.Dialog.Title>Filters</UI.Dialog.Title><UI.Dialog.Description>Models</UI.Dialog.Description>
        <UI.Input aria-label="Name"/><UI.Dialog.Close>Close</UI.Dialog.Close>
      </UI.Dialog.Content></UI.Dialog.Root>
      <AdminDataTable rows={rows} columns={[{id:"name",header:"Name",cell:r=>r.name}]} rowKey={r=>r.id} getRowLabel={r=>r.name} onRowClick={()=>{}}/>
      <UI.DataTable caption="Rollout" rows={rows} columns={[{id:"name",header:"Name",cell:r=>r.name}]} getRowId={r=>r.id}/>
    </UI.Card>
  }`],
  ['aios','Review request',`import {ApprovalPanel} from "consumer-approval";
  function Pilot(){return <UI.WorkspaceNav pages={[{id:'a',label:'Agent',group:'Console',content:<>
    <ApprovalPanel approvals={[{approvalId:'a',toolName:'write_file',summary:'Review request'}]} onApprove={()=>{}} onReject={()=>{}}/>
    <UI.AgentPanel title="Task" tasks={[{id:"1",title:"Check",state:"success"}]}/>
    <UI.AIChat stream={async function*(){yield 'Demo'}}/>
  </>}]}/>}`],
  ['huabu','生成张数',`import {ImageSettingsPanel} from "consumer-image";
  import {canvasThemes} from "@/lib/canvas-theme";
  function Pilot(){
    const [config,change]=React.useState({quality:'auto',count:1,size:'auto'});
    return <UI.Card><UI.ButtonGroup><UI.Button>New</UI.Button><UI.Button>Export</UI.Button></UI.ButtonGroup>
      <ImageSettingsPanel config={config} onConfigChange={(key,v)=>change({...config,[key]:v})} theme={canvasThemes.light}/>
      <UI.ArtifactFiles initial={[{path:"scene.md",text:"# Scene"}]}/>
    </UI.Card>
  }`],
  ['hugo',title,`function Pilot(){return <UI.Typography><h1>{${JSON.stringify(title)}}</h1><p>{${JSON.stringify(desc)}}</p></UI.Typography>}`]
];
async function compile(source,ssr){
  const result=await build({configFile:false,logLevel:'error',define:{'process.env.NODE_ENV':'"production"'},
    resolve:{dedupe:['react','react-dom'],alias:[
      {find:'consumer-table',replacement:resolve(rex,'components/admin/primitives/AdminDataTable.tsx')},
      {find:'~/lib/cn',replacement:resolve(rex,'lib/cn.ts')},
      ...migrated?[]:[{find:'~/components/ui/table',replacement:'virtual:table'}],
      {find:'consumer-image',replacement:resolve(huabu,'components/image-settings-panel.tsx')},
      {find:'@',replacement:huabu},
      {find:'consumer-approval',replacement:resolve(root,'aios-pro/apps/console/src/web/features/agent/approval-panel.tsx')},
      {find:'wild-ui/styles.layered.css',replacement:resolve('dist/styles.layered.css')},
      ...(migrated?['clsx','tailwind-merge','antd'].map(pkg=>({find:pkg,replacement:resolve(pkg==='antd'?'../huabu/web/node_modules':'../rex-ai-tools/frontend/node_modules',pkg)})):[]),
      {find:'wild-ui',replacement:resolve('dist/index.js')}
    ]},
    plugins:[{name:'pilot',resolveId(id){if(id.startsWith('virtual:'))return id;},load(id){
      if(id==='virtual:table')return `import {Table as T} from 'wild-ui';import {createElement as h} from 'react';
        export const Table=p=>h(T,{...p,label:'Models'}),TableHeader=T.Head,TableRow=T.Row,TableHead=T.HeaderCell,TableBody=T.Body,TableCell=T.Cell;`;
      if(id==='virtual:pilot.jsx')return `import * as React from 'react';import * as UI from 'wild-ui';
        ${source}
        function Page(){
          const [en,toggle]=React.useState(false);
          return <UI.LocaleProvider locale={en?'en-US':'zh-CN'}><UI.Theme>
            <UI.Button id="locale" onClick={()=>toggle(!en)}>Language</UI.Button><Pilot/>
          </UI.Theme></UI.LocaleProvider>;
        }
        ${ssr?"import {renderToString} from 'react-dom/server';export default renderToString(<Page/>);":
          "import {hydrateRoot} from 'react-dom/client';hydrateRoot(document.getElementById('app'),<Page/>,{onRecoverableError:e=>window.errors.push(e.message)});"}`;
    }}],esbuild:{jsx:'automatic'},ssr:{noExternal:true},
    build:{ssr,write:false,minify:!ssr,rollupOptions:{input:'virtual:pilot.jsx',external:ssr?[/^react(\/|$)/,/^react-dom(\/|$)/]:[],
      output:{inlineDynamicImports:true,format:ssr?'es':'iife'}}}});
  return result.output.find(x=>x.isEntry).code;
}
const browser=await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE});
try{
  for(const [name,expected,source] of pages){
    const file=resolve('node_modules','.wild-'+name+'-'+process.pid+'.mjs');
    writeFileSync(file,await compile(source,true),{flag:'wx'});
    let html;
    try{html=(await import(pathToFileURL(file).href)).default;}finally{unlinkSync(file);}
    assert.ok(html.includes(expected),name+' SSR');
    const p=await browser.newPage(),errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    await p.route('**/*',route=>route.fulfill({contentType:'text/html',body:'<!doctype html><meta charset="utf-8"><main id="app">'+html+'</main>'}));
    await p.goto('http://127.0.0.1:4197/'+name);
    await p.addStyleTag({path:'dist/styles.layered.css'});
    assert.ok(await p.locator('[data-rw-theme]').first().evaluate(el=>!!getComputedStyle(el).getPropertyValue('--rw-paper')));
    let bytes=0;
    if(name!=='hugo'){
      const js=await compile(source,false);bytes=gzipSync(js).length;
      await p.evaluate(()=>window.errors=[]);
      await p.addScriptTag({content:js});
      await p.locator('#locale').click({timeout:5000});
      await p.locator('[lang="en-US"]').first().waitFor({timeout:5000});
      if(name==='admin'){
        if(migrated)await p.locator('[data-rw-density=compact] .rw-static-table').getByText('Cedar').waitFor({timeout:5000});
        await p.getByRole('link',{name:'Models'}).click();
        assert.ok(p.url().endsWith('#models'));
        await p.getByText('Filter',{exact:true}).click();
        await p.getByRole('textbox',{name:'Name',exact:true}).fill('Atlas');await p.keyboard.press('Escape');
      }
      if(migrated&&name==='aios'){
        const card=p.locator('article.approval-card.rw-card');
        await card.locator('button.approval-button--reject').click({timeout:4000});
        assert.equal(await card.locator('button:disabled').count(),2);
      }
      if(migrated&&name==='huabu')assert.ok(await p.locator('input.rw-input[type=number],button[aria-pressed]').count());
      assert.deepEqual(await p.evaluate(()=>window.errors),[]);
    }
    assert.deepEqual(errors,[]);
    console.log('PASS',name,html.length,'SSR chars,',bytes,'gzip JS bytes including React and application dependencies');
    await p.close();
  }
}finally{await browser.close();}

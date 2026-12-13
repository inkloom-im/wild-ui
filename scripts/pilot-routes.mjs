// Run against the four isolated output directories printed by pilot-build.
import {randomBytes} from 'node:crypto';
import {mkdtempSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {spawn} from 'node:child_process';
import {createServer} from 'node:http';
import {readFileSync,existsSync} from 'node:fs';
import {extname,resolve,sep} from 'node:path';
import {setTimeout as pause} from 'node:timers/promises';
import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';

const [admin,agent,art,blog]=process.argv.slice(2);
assert(admin&&agent&&art&&blog,'Expected Rex, AIOS, Huabu and Hugo build directories');
const browser=await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE});
async function visit(name,root,route,port,bin){
  const secret=()=>randomBytes(32).toString('hex');
  const installToken=secret();
  const origin='http://127.0.0.1:'+port;
  const context=await browser.newContext({serviceWorkers:'block'});
  const page=await context.newPage();
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message.slice(0,120)));
  await page.route('**/*',req=>{
    const url=new URL(req.request().url());
    if(url.origin!==origin)return req.abort();
    // Local test fixtures from the isolated admin route contract.
    if(name==='Rex'&&url.pathname==='/api/auth/me')return req.fulfill({json:{
      authenticated:true,user:{id:'1',email:'test@example.com',isAdmin:true,adminRoles:['super_admin']}
    }});
    if(name==='Rex'&&url.pathname==='/api/admin/audit-logs')return req.fulfill({json:{
      items:[{id:'1',createdAt:'2026-01-18T00:00:00Z',actorUserId:'1',action:'content.publish',
        targetType:'page',targetId:'102',result:'success',errorMessage:null,metadata:null}],total:1
    }});
    return req.continue();
  });
  let processHandle,server;
  try{
    if(bin){
      processHandle=spawn(process.execPath,bin,{cwd:root,windowsHide:true,stdio:'inherit',
        env:{...process.env,NODE_ENV:'production',NEXT_TELEMETRY_DISABLED:'1',HOST:'127.0.0.1',PORT:String(port),...(name==='Huabu'?{
          NEXT_PUBLIC_SITE_URL:origin,VOZEB_PRO_DATABASE_PROVIDER:'file',DATABASE_URL:'',VOZEB_PRO_DATA_DIR:mkdtempSync(resolve(tmpdir(),'wild-qa-')),
          VOZEB_PRO_INSTALL_TOKEN:installToken,VOZEB_PRO_ENCRYPTION_KEY:secret(),VOZEB_PRO_WORKER_TOKEN:secret(),VOZEB_PRO_MAINTENANCE_TOKEN:secret()
        }:{})}});
    }else{
      server=createServer((req,res)=>{
        const path=new URL(req.url,origin).pathname;
        let file=resolve(root,'.'+path);
        if(!file.startsWith(root+sep)&&file!==root){res.writeHead(404).end();return;}
        if(!extname(file))file=resolve(file,'index.html');
        if(!existsSync(file)){res.writeHead(404).end();return;}
        const types={'.js':'application/javascript','.html':'text/html; charset=utf-8','.css':'text/css','.svg':'image/svg+xml'};
        res.setHeader('content-type',types[extname(file)]??'application/octet-stream');
        res.end(readFileSync(file));
      });
      await new Promise(ok=>server.listen(port,'127.0.0.1',ok));
    }
    for(let i=0;i<60;i++){
      if(processHandle&&processHandle.exitCode!==null)throw Error('Server exited');
      try{await fetch(origin+'/favicon.ico',{redirect:'manual'});break;}catch{await pause(250);}
    }
    if(name==='Huabu'){
      assert(processHandle&&processHandle.exitCode===null&&/wild-pilot-/.test(root));
      const post=async(path,data)=>{
        const response=await context.request.post(origin+path,{headers:{origin},data,maxRedirects:0});
        assert(response.ok(),path+' '+response.status());
        return response.json();
      };
      const status=await (await context.request.get(origin+'/api/install/status')).json();
      assert(status.install&&!status.install.hasUsers,'Fresh local test storage required');
      if(status.install.database?.schemaReady===false)await post('/api/install/initialize',{installToken});
      const account={username:'wildtester',password:'Tmp!'+secret().slice(0,16)};
      await post('/api/auth/register',{...account,displayName:'Wild UI test',installToken});
      await post('/api/auth/login',account);
      const {data}=await post('/api/canvas/projects',{title:'Wild UI',project:{title:'Wild UI',viewport:{x:0,y:0,k:1},nodes:[],edges:[]}});
      route='/canvas/'+encodeURIComponent(data.project.id);
    }
    const result=await page.goto(origin+route,{waitUntil:'domcontentloaded',timeout:30000});
    await page.waitForTimeout(1200);
    const path=new URL(page.url()).pathname;
    const size=(await page.locator('body').innerText()).trim().length;
    console.log(JSON.stringify({name,requested:route,path,status:result.status(),size,errors,controls:await page.locator('[class*="rw-"]').count()}));
    if(!result.ok()||!size||errors.length||path!==route)process.exitCode=1;
    if(name==='Rex')await page.getByText('content.publish',{exact:true}).first().waitFor({timeout:5000});
  }catch(e){console.error(name,e.message);process.exitCode=1;}
  finally{await context.close();server?.close();processHandle?.kill();}
}
try{
  await visit('Hugo',resolve(blog,'public-dist'),'/about/',43941);
  await visit('AIOS',resolve(agent,'apps/console/dist'),'/',43942);
  await visit('Rex',resolve(admin,'frontend'),'/admin/audit-logs',43943,['node_modules/@react-router/serve/bin.cjs','build/server/index.js']);
  await visit('Huabu',resolve(art,'web'),'/canvas',43944,['node_modules/next/dist/bin/next','start','-H','127.0.0.1','-p','43944']);
}finally{await browser.close();}

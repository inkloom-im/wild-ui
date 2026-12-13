// Rehearse the native builds against a local Wild UI package in disposable copies.
// The projects need their own installed dependencies. Never write into those trees.
import {realpathSync,cpSync,existsSync,mkdirSync,mkdtempSync,readFileSync,readdirSync,symlinkSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {resolve,join,basename} from 'node:path';
import {tmpdir} from 'node:os';
import assert from 'node:assert/strict';
const [root,project]=process.argv.slice(2);
const apps={
  'rex-ai-tools':['frontend','@react-router/dev/bin.cjs'],
  'aios-pro':['apps/console','vite/bin/vite.js'],
  huabu:['web','next/dist/bin/next'],
  'rex-hugo':[]
};
assert(root&&Object.hasOwn(apps,project),'pilot-build <pilot root> <project>');
const [folder,cli]=apps[project],pilot=resolve(root,project),source=resolve('..',project);
if(project==='huabu')mkdirSync(resolve('.pilot-builds'),{recursive:true});
const stage=realpathSync.native(mkdtempSync(join(project==='huabu'?resolve('.pilot-builds'):tmpdir(),'wild-pilot-')));
console.log('Isolated build',project,stage);
const cwd=resolve(stage,folder||'.');
const skip=new Set(['.git','.cache','.vite','.turbo','.next','.react-router','node_modules','build','dist','test-results','public-dist','.wrangler']);
cpSync(resolve(pilot,folder||'.'),cwd,{recursive:true,filter:path=>!skip.has(basename(path))&&!basename(path).startsWith('.env')});
function child(bin,args){
  const result=spawnSync(bin,args,{cwd,env:{...process.env,NEXT_TELEMETRY_DISABLED:'1',NEXT_BUILD_CPUS:'1'},stdio:'inherit',timeout:360000});
  if(result.error)throw result.error;
  assert.equal(result.status,0);
}
if(!folder){
  child('hugo',['--destination',join(stage,'public-dist'),'--noBuildLock']);
}else{
  const modules=join(cwd,'node_modules');
  mkdirSync(modules,{recursive:true});
  const link=(path,target)=>{if(!existsSync(target))symlinkSync(path,target,'junction');};
  for(const from of new Set([join(source,folder,'node_modules'),join(source,'node_modules'),resolve('node_modules')])){
    if(!existsSync(from))continue;
    for(const name of readdirSync(from,{withFileTypes:true})){
      if(name.name.startsWith('.')||name.name==='wild-ui'||(!name.isDirectory()&&!name.isSymbolicLink()))continue;
      const original=join(from,name.name),dest=join(modules,name.name);
      if(name.name.startsWith('@')){
        mkdirSync(dest,{recursive:true});
        for(const pkg of readdirSync(original))link(join(original,pkg),join(dest,pkg));
      }else link(original,dest);
    }
  }
  const local=join(modules,'wild-ui');
  mkdirSync(local);
  for(const file of ['package.json','dist','cli'])cpSync(resolve(file),join(local,file),{recursive:true});
  if(project==='aios-pro')for(const f of ['tsconfig.json','tsconfig.base.json'])cpSync(join(pilot,f),join(stage,f));
  if(project==='huabu')for(const f of ['VERSION','CHANGELOG.md'])cpSync(join(pilot,f),join(stage,f));
  console.log('Local package',JSON.parse(readFileSync(join(local,'package.json'))).version);
  child(process.execPath,[join(modules,cli),'build',...(project==='huabu'?['--webpack']:[])]);
}
console.log('PASS native build',project);

import {readFileSync,readdirSync,statSync} from 'node:fs';
import {join} from 'node:path';
const {entries}=JSON.parse(readFileSync(new URL('../dist/api.json',import.meta.url),'utf8'));
const vars=new Set([...readFileSync(new URL('../dist/styles.layered.css',import.meta.url),'utf8').matchAll(/(--rw-[\w-]+)\s*:/g)].map(m=>m[1]));
const recommendations={'antd':'Table → DataTable, Form → Form, Modal → Dialog.Root','@radix-ui/':'Dialog → Dialog.Root, Tabs → TabsList + TabsTrigger + TabsContent','/components/ui/':'Review shadcn component props before replacing imports'};
export function analyze(source){
  const results=[],symbols=new Map();
  function flag(m,issue){results.push({line:source.slice(0,m.index).split('\n').length,issue});}
  for(const m of source.matchAll(/import\s+(?:type\s+)?\{([^}]+)\}\s+from\s+['"]wild-ui(?:\/(?:ai|data|forms|editor|mobile|v1))?['"]/g)){
    for(const imp of m[1].split(',')){
      if(!imp.trim()||imp.trim().startsWith('type '))continue;
      const [name,alias=name]=imp.trim().split(/\s+as\s+/);
      const entry=entries.find(e=>e.name===name);
      if(entry){
        symbols.set(alias,entry);
        if(entry.deprecated)flag(m,'Deprecated: '+entry.name+(typeof entry.deprecated==='string'?' — '+entry.deprecated:''));
      }
      else flag(m,'Check export '+name+' (type-only imports should use import type)');
    }
  }
  for(const m of source.matchAll(/from\s+['"]([^'"]+)['"]/g)){
    for(const [name,tip] of Object.entries(recommendations))if(m[1].includes(name))flag(m,tip);
  }
  for(const m of source.matchAll(/<([A-Z]\w*)\b([^<>]*?)\/?>/g)){
    const component=symbols.get(m[1]);if(!component)continue;
    for(const prop of m[2].matchAll(/\s([\w-]+)\s*=\s*(?:["']([^"']*)["']|\{[^{}]*\})/g)){
      const k=prop[1],data=component.props.find(p=>p.name===k);
      if(data?.deprecated)flag(m,'Deprecated: '+component.name+'.'+k);
      if(!data&&!/^(?:data-|aria-|on[A-Z]|id$|role$|ref$|key$|style$|className$|title$|tabIndex$)/.test(k))flag(m,'Check prop '+component.name+'.'+k);
      if(data&&prop[2]!==undefined&&/^"[^"]+"( \| "[^"]+")*( \| undefined)?$/.test(data.type)&&!data.type.split(' | ').includes(JSON.stringify(prop[2])))flag(m,'Check value '+component.name+'.'+k);
    }
  }
  for(const m of source.matchAll(/var\((--rw-[\w-]+)/g))if(!vars.has(m[1]))flag(m,'Unknown design variable '+m[1]);
  for(const m of source.matchAll(/(?:color|background(?:-color)?)\s*:\s*['"]?#[a-f\d]{3,8}\b/gi))flag(m,'Review literal color against --rw-ink, --rw-surface and --rw-action-face');
  return results;
}
export function audit(rootDir='.'){
  let files=0,skipped=0;const issues=[];
  function walk(dir){
    for(const item of readdirSync(dir,{withFileTypes:true})){
      if(item.isSymbolicLink()||item.name.startsWith('.')||['dist','node_modules','build','out','site-dist','coverage','vendor'].includes(item.name))continue;
      const path=join(dir,item.name);
      if(item.isDirectory()){walk(path);continue;}
      if(!item.isFile()||!/\.(?:jsx?|tsx?|css|mjs)$/.test(path))continue;
      if(files>=2000||statSync(path).size>524288){skipped++;continue;}
      files++;
      for(const x of analyze(readFileSync(path,'utf8')))issues.push({path,...x});
    }
  }
  walk(rootDir);
  return {files,skipped,issues};
}

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const { version } = JSON.parse(readFileSync(new URL('../package.json',import.meta.url),'utf8'));
import {workspaces} from './workspaces.mjs';
const templates = {
  ...workspaces,
  router: 'import { BrowserRouter, Routes, Route, Link } from "react-router";\nimport { Button } from "wild-ui";\nfunction Page(){return <BrowserRouter><Routes><Route path="/" element={<Button asChild><Link to="/settings">Settings</Link></Button>}/><Route path="/settings" element={<Link to="/">Home</Link>}/></Routes></BrowserRouter>;}',
  next: 'import { Button, Theme } from "wild-ui";\nexport default function Page(){return <Theme><Button onClick={()=>window.alert("Ready")}>Continue</Button></Theme>;}',

  admin: 'import { AppLayout, StatCard } from "wild-ui";\nfunction Page() { return <AppLayout title="Admin" pages={[{id:"overview",label:"Overview",content:<StatCard label="Requests" value={1234}/>}]}/>; }',
  board: 'import { Kanban } from "wild-ui";\nfunction Page() { const [tasks,set] = React.useState([{id:"1",title:"Review",status:"Todo"}]); return <Kanban columns={["Todo","Done"]} tasks={tasks} onChange={set}/>; }',
  chat: 'import { AIChat } from "wild-ui";\nfunction Page() { return <AIChat stream={async function* () { yield "Local example"; }}/>; }',
};
export function init([dir = 'wild-app', template = 'admin', ...extra]) {
  if (!/^[a-z][a-z0-9-]{0,79}$/.test(dir ?? '') || !Object.hasOwn(templates,template) || extra.length)
    throw Error('Usage: wild-ui init project-name [admin|board|chat|router|next|admin-workspace|ai-workspace|editor-workspace]');
  if (existsSync(dir)) throw Error('Choose a new directory');
  const files = {
    'package.json':JSON.stringify({ name:dir,private:true,type:'module',scripts:{dev:'vite',build:'vite build'},
      dependencies:{ react:'^19.0.0','react-dom':'^19.0.0','wild-ui':version },devDependencies:{vite:'^7.2.0'} },null,2),
    'index.html':'<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Wild UI</title><div id="root"></div><script type="module" src="/main.jsx"></script></html>',
    'main.jsx':['import React from "react";','import { createRoot } from "react-dom/client";',
      'import { LocaleProvider, Theme } from "wild-ui";','import "wild-ui/styles.css";',templates[template],
      'createRoot(document.getElementById("root")).render(<LocaleProvider locale="en-US"><Theme><Page/></Theme></LocaleProvider>);'].join('\n'),
  };
  if(template==='router'||template==='next'){
    const pkg=JSON.parse(files['package.json']);
    if(template==='router')pkg.dependencies['react-router']='^7.0.0';
    else{
      pkg.dependencies.next='^16.0.0';
      pkg.scripts={dev:'next dev',build:'next build',start:'next start'};
      delete pkg.devDependencies;
      delete files['index.html'];delete files['main.jsx'];
      files['app/layout.jsx']='import "wild-ui/styles.css";\nexport default function Root({children}){return <html lang="en"><body>{children}</body></html>;}';
      files['app/page.jsx']='"use client";\n'+templates.next;
    }
    files['package.json']=JSON.stringify(pkg,null,2);
  }
  mkdirSync(dir);
  if(template==='next')mkdirSync(join(dir,'app'));
  for (const [file,content] of Object.entries(files)) writeFileSync(join(dir,file),content+'\n',{flag:'wx'});
  console.log('Created', dir, '· install dependencies and run the dev script.');
}

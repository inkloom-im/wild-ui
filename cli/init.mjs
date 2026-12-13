import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const { version } = JSON.parse(readFileSync(new URL('../package.json',import.meta.url),'utf8'));
const templates = {
  admin: 'import { AppLayout, StatCard } from "wild-ui";\nfunction Page() { return <AppLayout title="Admin" pages={[{id:"overview",label:"Overview",content:<StatCard label="Requests" value={1234}/>}]}/>; }',
  board: 'import { Kanban } from "wild-ui";\nfunction Page() { const [tasks,set] = React.useState([{id:"1",title:"Review",status:"Todo"}]); return <Kanban columns={["Todo","Done"]} tasks={tasks} onChange={set}/>; }',
  chat: 'import { AIChat } from "wild-ui";\nfunction Page() { return <AIChat stream={async function* () { yield "Local example"; }}/>; }',
};
export function init([dir, template = 'admin', ...extra]) {
  if (!/^[a-z][a-z0-9-]{0,79}$/.test(dir ?? '') || !Object.hasOwn(templates,template) || extra.length)
    throw Error('Usage: wild-ui init project-name [admin|board|chat]');
  if (existsSync(dir)) throw Error('Choose a new directory');
  const files = {
    'package.json':JSON.stringify({ name:dir,private:true,type:'module',scripts:{dev:'vite',build:'vite build'},
      dependencies:{ react:'^19.0.0','react-dom':'^19.0.0','wild-ui':version },devDependencies:{vite:'^7.2.0'} },null,2),
    'index.html':'<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Wild UI</title><div id="root"></div><script type="module" src="/main.jsx"></script></html>',
    'main.jsx':['import React from "react";','import { createRoot } from "react-dom/client";',
      'import { LocaleProvider, Theme } from "wild-ui";','import "wild-ui/styles.css";',templates[template],
      'createRoot(document.getElementById("root")).render(<LocaleProvider locale="en-US"><Theme><Page/></Theme></LocaleProvider>);'].join('\n'),
  };
  mkdirSync(dir);
  for (const [file,content] of Object.entries(files)) writeFileSync(join(dir,file),content+'\n',{flag:'wx'});
  console.log('Created', dir, '· install dependencies and run the dev script.');
}

export const workspaces={
  'admin-workspace':`import { WorkspaceNav, DataGrid, StatCard, Input } from 'wild-ui';
function Page(){
  const [rows,set]=React.useState([{id:'1',name:'Atlas'},{id:'2',name:'Nova'}]);
  return <WorkspaceNav storageKey="admin:work" pages={[
    {id:'models',label:'Models',group:'Operations',content:<DataGrid matrix label="Models" columns={[{key:'name',label:'Model',read:r=>r.name,edit:(r,name)=>({...r,name})}]} rows={rows} onChange={set}/>},
    {id:'summary',label:'Summary',group:'Operations',content:<StatCard label="Models" value={rows.length}/>},
    {id:'profile',label:'Profile',group:'Account',content:<Input aria-label="Display name"/>}
  ]}/>;
}`,
  'ai-workspace':`import { WorkspaceNav, ChatWorkspace, AgentStudio } from 'wild-ui';
function Page(){
  return <WorkspaceNav pages={[
    {id:'chat',group:'AI',label:'Chat',content:<ChatWorkspace enhanced initial={[{id:'1',name:'Assistant',group:'Chats',entries:[]}]} stream={async function*(){yield 'Local example';}}/>},
    {id:'agent',group:'AI',label:'Tasks',content:<AgentStudio advanced initial={[{id:'start',title:'Review',after:[],x:40,y:40,kind:'step',input:'Draft'}]} execute={async node=>({text:node.input})}/>}
  ]}/>;
}`,
  'editor-workspace':`import { DockLayout, ArtifactFiles, Textarea, EditorWorkspace } from 'wild-ui';
function Page(){
  return <DockLayout storageKey="editor:layout" items={[
    {id:'editor',title:'Editor',position:{x:0,y:0,w:8,h:12},content:<EditorWorkspace initial={[{id:'main',name:'app.ts',folder:'src',text:'export const model = "Atlas";'}]} onSave={async()=>{}}/>},
    {id:'results',title:'Files',position:{x:0,y:12,w:8,h:8},content:<ArtifactFiles initial={[{path:'notes.md',text:'# Notes'},{path:'plan.txt',text:'First draft'}]}/>},
    {id:'notes',title:'Review',position:{x:8,y:0,w:4,h:6},content:<Textarea aria-label="Notes" rows={6}/>}
  ]}/>;
}`,
};
export function recommend(query){
  const key=/agent|chat|ai\b|智能|对话|工作流/i.test(query)?'ai-workspace':/editor|file|编辑|文件/i.test(query)?'editor-workspace':'admin-workspace';
  const page=workspaces[key];
  const types=key==='editor-workspace'?"import type { SourceFile } from 'wild-ui';\nexport type Files = SourceFile[];":key==='ai-workspace'?"import type { ChatRecord, FlowNode } from 'wild-ui';\nexport type State = { chats: ChatRecord[]; nodes: FlowNode[] };":"export type Model = { id: string; name: string };";
  return {key,types,components:page.match(/\{ (.*?) \}/)[1].split(', '),
    code:"import React from 'react';\nimport 'wild-ui/styles.css';\nimport { Theme } from 'wild-ui';\n"+page+
      '\nexport default function App(){return <Theme><Page/></Theme>}'};
}

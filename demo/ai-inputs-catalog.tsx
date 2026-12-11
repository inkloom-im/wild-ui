import { useState } from 'react';
import { Button, Context, FileTree, type FileTreeNode } from '../src';
import type { Spec } from './catalog';

const files: readonly FileTreeNode[]=[
  { id:'drafts',label:'稿件',kind:'folder',children:[
    {id:'article',label:'文章.md',kind:'file'},
    {id:'images',label:'配图',kind:'folder',children:[
      {id:'cover',label:'封面.png',kind:'file'},
      {id:'protected',label:'未授权参考图.png',kind:'file',disabled:true},
    ]},
  ]},
  { id:'readme',label:'制作说明.txt',kind:'file' },
];
function FilesPreview() {
  const [selected,setSelected]=useState<Extract<FileTreeNode,{kind:'file'}>>();
  return <div className="rw-ai-input-demo">
    <FileTree nodes={files} defaultExpanded={['drafts']} selectedId={selected?.id} onSelect={setSelected}/>
    <p role="status">{selected?'已选：'+selected.label:'任选一个有权限的文件。'}</p>
  </div>;
}
function ContextPreview() {
  const [keepHistory,setKeepHistory]=useState(true);
  const parts=[{id:'rules',label:'工作区指令',tokens:1400},{id:'files',label:'稿件参考',tokens:6200},
    ...(keepHistory?[{id:'history',label:'旧对话',tokens:7600}]:[])];
  return <Context usedTokens={parts.reduce((total,part)=>total+part.tokens,0)} maxTokens={12000} parts={parts}
    actions={<Button variant="secondary" onClick={()=>setKeepHistory(!keepHistory)}>{keepHistory?'移除旧对话':'恢复旧对话'}</Button>}/>;
}

export const aiInputsCatalog: readonly Spec[]=[
  {
    id:'file-tree',name:'FileTree',title:'文件树',category:'AI 工作台',
    summary:'在稿件、配图和制作说明之间浏览与选择。权限不够的文件可见但不可选；组件不会读取磁盘。',
    keyboard:'Tab 到文件夹或文件；Enter 和空格展开目录、选择文件。选中状态在关闭文件夹后仍可保留。',
    controls:[],preview:()=> <FilesPreview/>,
    api:[['nodes','readonly FileTreeNode[]','以稳定唯一 id 区分文件夹和文件。'],['expanded / defaultExpanded','readonly string[]','受控或默认展开目录。'],['selectedId / onSelect','string / 回调','应用持有选中文件与内容。']],
    code:()=>'<FileTree nodes={[{id:"draft",label:"文章.md",kind:"file"}]} onSelect={console.log} />',
  },
  {
    id:'context',name:'Context',title:'上下文用量',category:'AI 工作台',
    summary:'说明上下文预算花在哪里。移除旧对话可以看到用量回到上限内；演示数据不是实际计费。',
    keyboard:'Enter 或空格打开，Tab 到操作，Esc 返回触发按钮。超限除了颜色还有文字。',
    controls:[],preview:()=> <ContextPreview/>,
    api:[['usedTokens / maxTokens','number | null','应用提供估算数；null 代表未知。'],['parts','readonly ContextItem[]','分类展示用量，不包含真实文档文本。'],['actions / formatTokens','ReactNode / 函数','传应用操作和地区相关的数字格式。']],
    code:()=>'<Context usedTokens={6200} maxTokens={12000}\n  parts={[{id:"draft", label:"稿件参考", tokens:6200}]} />',
  },
];

import { useState } from 'react';
import { PromptInput, Suggestion } from '../src';
import type { Spec } from './catalog';

const suggestions = [
  {id:'summary',label:'整理会议纪要',description:'决定、待办、负责人',prompt:'整理下面的会议记录，只提取已确认的决定、行动项、负责人和截止日期。未明确的信息标为待确认。'},
  {id:'outline',label:'起草文章大纲',description:'目标读者、结构、示例',prompt:'根据主题写一个面向初学者的文章大纲：先给核心结论，再用一个可复现示例解释。'},
  {id:'upload',label:'分析附件',description:'此场景没有附件',prompt:'分析附件。',disabled:true},
];

function SuggestionExample({disabled=false}: {disabled?:boolean}) {
  const [draft,setDraft] = useState('');
  const [sent,setSent] = useState('');
  return <div className="rw-demo-suggestions">
    <Suggestion label="可用提示词" items={suggestions} disabled={disabled}
      onSelect={item=>setDraft(current=>current.trim() ? current.trimEnd()+'\n\n'+item.prompt : item.prompt)} />
    <PromptInput value={draft} onChange={setDraft} onSend={()=>{setSent(draft);setDraft('');}} />
    {sent && <p role="status">已发送（本地演示）：{sent}</p>}
  </div>;
}

export const suggestionCatalog: readonly Spec[] = [{
  id:'suggestion',name:'Suggestion',title:'快捷提示词',category:'AI 工作台',
  summary:'给空白输入框一个具体起点。把建议内容填入草稿，原有文字不丢，也不会自动发送。',
  keyboard:'Tab 聚焦建议，用 Enter 或空格选用；禁用项不可选用。',
  controls:['disabled'],
  api:[['items','readonly SuggestionItem[]','标签与填入的正文分开，可加说明或禁用。'],['onSelect','(item) => void','只回调选中的建议；填入、追加和发送由应用决定。']],
  preview:s=> <SuggestionExample disabled={s.disabled} />,
  extraImports:['PromptInput'],
  setup:s=> `import { useState } from 'react';

const suggestions = ${JSON.stringify(suggestions, null, 2)};

function SuggestedPrompt() {
  const [draft, setDraft] = useState('');
  const [sent, setSent] = useState('');
  return <>
    <Suggestion label="可用提示词" items={suggestions}${s.disabled ? ' disabled' : ''}
      onSelect={item => setDraft(current => current.trim() ? current.trimEnd() + '\\n\\n' + item.prompt : item.prompt)} />
    <PromptInput value={draft} onChange={setDraft} onSend={() => { setSent(draft); setDraft(''); }} />
    {sent && <p role="status">已发送（本地演示）：{sent}</p>}
  </>;
}`,
  code:()=> '<SuggestedPrompt />',
}];

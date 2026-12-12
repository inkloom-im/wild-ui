import { useState } from 'react';
import { Chat, Confirmation, Empty, Message, ModelSelector, PromptInput, Tool, type ModelOption } from '../src';
import type { Spec } from './catalog';

const models: readonly ModelOption[] = [
  { id:'draft',label:'Atlas Draft',capabilities:['文字'] },
  { id:'vision',label:'Atlas Vision',capabilities:['文字','视觉'] },
];
type Turn = {id:number;prompt:string;model:string;decision?:'approved'|'declined'};
function ChatPreview() {
  const [model,setModel]=useState<ModelOption|null>(models[0]);
  const [value,setValue]=useState('');
  const [turns,setTurns]=useState<Turn[]>([]);
  const [notice,setNotice]=useState('');
  const active=turns.at(-1);
  const waiting=Boolean(active&&!active.decision);
  function createTurn() {
    if(waiting||!value.trim())return;
    const prompt=value.trim();
    setTurns(previous=>[...previous,{id:previous.length+1,prompt,model:model?.label??'未选模型'}]);
    setValue('');
    setNotice('检查方案已准备好，等待确认。');
  }
  function decide(turn:Turn,approved:boolean) {
    setTurns(previous=>previous.map(item=>item.id===turn.id&&!item.decision?{...item,decision:approved?'approved':'declined'}:item));
    setNotice(approved?'演示检查已完成。':'已拒绝检查，未运行工具。');
  }
  return <Chat label="稿件校对" historyLabel="校对记录"
    header={<ModelSelector items={models} value={model} onValueChange={setModel}/>}
    announcement={notice} empty={<Empty title="还没有校对记录" description="输入一句检查要求，先查看方案，再决定是否执行。"/>}
    composer={<PromptInput label="检查要求" value={value} onChange={setValue} onSend={createTurn} disabled={waiting}/>}>
    {turns.length?turns.flatMap(turn=>[
      <Message key={'user'+turn.id} role="user">{turn.prompt}</Message>,
      <Message key={'assistant'+turn.id} role="assistant" metadata={turn.model}>
        <Confirmation title="确认检查稿件链接" state={turn.decision} onDecision={approved=>decide(turn,approved)}
          approveLabel="确认检查" declineLabel="不检查">
          <p>演示会核对 3 条测试链接，不读取文件、不上传、不发布。</p>
        </Confirmation>
        {turn.decision==='approved'&& <Tool title="链接检查回执" state="success" defaultOpen output={<p>3 条测试链接均通过。</p>}/>}
        {turn.decision==='declined'&&<p>没有运行工具。</p>}
      </Message>,
    ]):null}
  </Chat>;
}

function ConfirmationPreview() {
  const [state,setState]=useState<'pending'|'approved'|'declined'>('pending');
  return <Confirmation title="确认导出带备注的副本" state={state} onDecision={approved=>setState(approved?'approved':'declined')}
    parameters={<p>文件格式为 PDF，包含 2 条备注。</p>} approveLabel="确认导出副本" declineLabel="保留原稿">
    <p>这次只导出副本，不修改原稿；副本会包含 2 条编辑备注。</p>
  </Confirmation>;
}

export const chatShellCatalog: readonly Spec[] = [
  {
    id:'chat',name:'Chat',title:'对话工作区',category:'AI 工作台',
    summary:'组合模型选择、消息历史和输入框。试一次稿件校对：先看方案，再确认或拒绝。演示不会发请求。',
    keyboard:'Tab 访问模型、历史、确认按钮和输入框；Enter 提交检查要求，Shift+Enter 换行。',
    controls:[],preview:()=> <ChatPreview/>,
    api:[['header / children / composer','ReactNode','组合工具栏、消息内容与输入框。'],['empty / announcement','节点 / string','空态与应播报的事件；不要传整段流式回答。'],['label / historyLabel','string','分别标识工作区和滚动历史区。']],
    code:()=>'<Workflow />',
    extraImports:['PromptInput','Message'],
    setup:()=> 'import { useState } from "react";\nfunction Workflow(){\n  const [draft,setDraft] = useState("");\n  const [last,setLast] = useState("");\n  return <Chat label="稿件校对" composer={<PromptInput value={draft} onChange={setDraft} onSend={()=>{setLast(draft);setDraft("");}} />}>{last && <Message role="user">{last}</Message>}</Chat>;\n}',
  },
  {
    id:'confirmation',name:'Confirmation',title:'操作确认',category:'AI 工作台',
    summary:'在执行前明确说明影响，允许拒绝；决定后的状态留在原位，历史里仍看得见。',
    keyboard:'Tab 聚焦两种决定，Enter 或空格确认。提交结束后可读到结果，不会再次触发回调。',
    controls:[],preview:()=> <ConfirmationPreview/>,
    api:[
      ['state','pending | submitting | approved | declined | error','由应用持有决定与提交状态。'],
      ['onDecision','(approved, reason?) => void','只有用户点击或键盘激活才回传选择。'],
      ['parameters / compact','ReactNode / boolean','折叠展示操作参数。紧凑模式在决定后收起卡片，保留状态印章。'],
      ['allowReason / declineReason','boolean / string','允许填写拒绝原因，应用可保存并回显原因。'],
      ['approveLabel / declineLabel / danger','文案 / 文案 / boolean','为具体业务描述确认和拒绝。'],
    ],
    code:()=>'<Confirmation title="确认导出带备注的副本" onDecision={console.log}>\n  只导出副本，不修改原稿。\n</Confirmation>',
  },
];

import { useState } from 'react';
import { Button, ChainOfThought, Subagent, Terminal, type TerminalLine, type WorkflowEvent } from '../src';
import type { Spec } from './catalog';

const seedLogs: readonly TerminalLine[] = Array.from({length:24}, (_,i)=>({
  id:'scan-'+i, text:'验收样本 '+String(i+1).padStart(2,'0')+'：尺寸符合横版输出要求。',
}));

function TerminalPreview() {
  const [count,setCount]=useState(0);
  const [loaded,setLoaded]=useState(true);
  const lines: readonly TerminalLine[] = loaded ? [...seedLogs,...Array.from({length:count},(_,i)=>({
    id:'result-'+i,text:'复核帧 '+(i+1)+'：检查版权标注。'.repeat(i===0 ? 12 : 1),
  }))] : [];
  return <div className="rw-plan-demo">
    <Terminal title="封面验收日志" lines={lines} state={loaded?'running':'idle'} />
    <div className="rw-ai-observation-actions">
      <Button size="sm" disabled={!loaded} onClick={()=>setCount(count+1)}>追加一条日志</Button>
      <Button size="sm" variant="secondary" onClick={()=>setLoaded(!loaded)}>{loaded?'查看空日志':'加载日志示例'}</Button>
    </div>
  </div>;
}

function SubagentPreview() {
  const [attempt,setAttempt]=useState(1);
  const [completed,setCompleted]=useState(false);
  return <div className="rw-plan-demo">
    <Subagent title="封面验收子任务" agent="素材校对" assignment="检查 16:9 尺寸和版权标注，不改动稿件。"
      state={attempt===1?'failed':completed?'done':'running'}
      result={attempt===1?<div>尺寸通过；版权标注缺失。已把失败项交回主任务。</div>
        :completed?<div>复测通过；横版尺寸与版权标注均已核对。</div>:undefined}
      details={<Terminal key={attempt} title={'第 '+attempt+' 次验收日志'} state={attempt===1?'failed':completed?'done':'running'}
        lines={[{id:'size',text:'横版尺寸校验通过。'},
          ...(attempt===1?[{id:'label',text:'版权标注未找到。',level:'error'} as const]
            :completed?[{id:'label',text:'版权标注校验通过。'}]:[])]} />}
      actions={<Button size="sm" aria-disabled={completed} onClick={()=>{
        if(completed) return;
        if(attempt===1) setAttempt(2); else setCompleted(true);
      }}>{attempt===1?'启动复测':completed?'复测完成':'接收复测回执'}</Button>} />
  </div>;
}

function WorkflowPreview() {
  const [done,setDone]=useState(false);
  const events: readonly WorkflowEvent[]=[
    {id:'asset',title:'接收横版封面',state:'done',time:'11:02',evidence:'画布尺寸 1920 × 1080。'},
    {id:'label',title:'核对版权标注',state:done?'done':'blocked',time:done?'11:06':'11:04',
      evidence:done?'复测回执：底部署名已通过。':'首次验收：底部署名缺失。'},
    {id:'record',title:'保存验收回执',state:done?'done':'pending',
      evidence:done?'已保存复测记录，未发布任何内容。':undefined},
  ];
  return <div className="rw-plan-demo">
    <ChainOfThought title="公开执行记录" events={events} />
    <Button size="sm" variant="secondary" onClick={()=>setDone(!done)}>{done?'重置演示':'载入复测回执'}</Button>
  </div>;
}

export const observationCatalog: readonly Spec[] = [
  {
    id:'terminal',name:'Terminal',title:'运行日志',category:'AI 工作台',
    summary:'只读地展示实时日志。用户在底部时追加内容会跟随；翻阅历史时不会被拉回底部。',
    keyboard:'Tab 聚焦日志区后可用方向键滚动；回到最新日志会把焦点还给日志区。',
    controls:[],preview:()=> <TerminalPreview />,
    api:[['title / lines','string / readonly TerminalLine[]','标题和只读、已脱敏的缓冲日志，id 唯一。'],
      ['state','idle | running | done | failed','运行状态由应用提供。组件不运行任何命令。']],
    code:()=>'<Terminal title="封面验收日志" state="running" lines={[\n  { id: "size", text: "横版尺寸校验通过。" },\n]} />',
  },
  {
    id:'subagent',name:'Subagent',title:'委派任务',category:'AI 工作台',
    summary:'把执行者、委派范围、运行记录和交付回执放在一起。可在失败后复测，但组件不会自己派发任务。',
    keyboard:'Tab 到达日志详情和业务操作；展开日志不会抢走焦点。',
    controls:[],preview:()=> <SubagentPreview />,
    api:[['agent / title / assignment','string / string / ReactNode','执行者、任务名以及委派范围。'],
      ['state','queued | running | done | failed | cancelled','由应用控制。'],
      ['result / details / actions','ReactNode','交付回执、可展开记录与重试等应用操作。']],
    code:()=>'<Subagent title="封面验收子任务" agent="素材校对"\n  assignment="检查 16:9 与版权标注" state="done" result="检查通过" />',
  },
  {
    id:'chain-of-thought',name:'Chain of Thought',title:'公开执行记录',category:'AI 工作台',
    summary:'用可展开的清单展示用户可见的动作、时间、状态与证据，只记录公开结果。',
    keyboard:'Enter 或空格展开；状态更新不会改变焦点或自动关闭清单。',
    controls:[],preview:()=> <WorkflowPreview />,
    api:[['title / events','string / readonly WorkflowEvent[]','标题和公开事件。事件可包含状态、时间与业务证据。'],
      ['defaultOpen','boolean','初始是否展开。不要把内部推理或隐藏提示传给组件。']],
    code:()=>'<ChainOfThought title="公开执行记录" events={[\n  { id: "size", title: "校验尺寸", state: "done", evidence: "1920 × 1080" },\n]} />',
  },
];

import { useState } from 'react';
import { Button, Tool, type ToolState } from '../src';
import type { Spec } from './catalog';

function ToolPreview() {
  const [state,setState] = useState<ToolState>('error');
  return <Tool title="检查稿件链接" state={state} defaultOpen
    input={<pre>{JSON.stringify({ scope: '待发布稿件', links: 3 }, null, 2)}</pre>}
    error={state==='error' ? '第 3 个链接模拟超时；前两个检查结果已保留。' : undefined}
    output={state==='success' ? <p>3 个链接均可访问，未执行任何发布操作。</p> : <p>已核对 2 / 3 个链接。</p>}
    actions={<>
      <Button variant="secondary" aria-disabled={state!=='error'} onClick={()=>{if(state==='error')setState('running');}}>
        {state==='running'?'正在重试':'重试失败项'}
      </Button>
      {state==='running'&& <Button onClick={()=>setState('success')}>模拟完成检查</Button>}
      {state==='success'&& <Button variant="quiet" onClick={()=>setState('error')}>重置演示</Button>}
    </>}
  />;
}

export const toolCatalog: readonly Spec[]=[{
  id:'tool',name:'Tool',title:'工具运行记录',category:'AI 工作台',
  summary:'在回答里展示工具的输入、部分结果、最终结果及失败原因。开合详情不会取消工具；可以只重试失败项。',
  keyboard:'Tab 到详情开关和操作；Enter 或空格展开与收起。状态更新会被辅助技术播报。',
  controls:[],preview:()=> <ToolPreview />,
  api:[['state','queued | running | success | error | cancelled','展示调用端提供的状态，不发起真实工具调用。'],['input / output / error','节点 / 节点 / string','支持部分结果与错误同时显示，敏感值应在应用侧遮蔽。'],['actions / open / onOpenChange','节点 / boolean / 回调','由应用提供业务操作、控制详情开合。']],
  code:()=>'<Tool title="检查稿件链接" state="success" defaultOpen\n  input={<p>3 个链接</p>} output={<p>3 个链接均可访问。</p>} />',
}];

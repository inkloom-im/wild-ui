import { useState } from 'react';
import { Button, Plan, type PlanStep } from '../src';
import type { Spec } from './catalog';

const initial: readonly PlanStep[] = [
  {id:'collect', title:'整理素材', state:'done', description:'参考图和稿件已准备好。'},
  {id:'render', title:'生成封面', state:'failed', description:'横版封面未生成，流程在这里暂停。',
    details:'原因：渲染超时。重试会沿用同一张参考图和横版尺寸。'},
  {id:'review', title:'送交校对', state:'pending', description:'封面完成后才会进入校对。'},
];

function PlanPreview() {
  const [retried, setRetried] = useState(false);
  const [cleared, setCleared] = useState(false);
  const steps = retried ? initial.map((step): PlanStep => step.id !== 'render' ? step : {
    ...step, state:'running', description:'正在用原参考图重新生成。', details:'沿用原参考图与横版尺寸，无需重新上传。',
  }) : initial;
  return <div className="rw-plan-demo">
    <Plan title="图文制作计划" steps={cleared ? [] : steps}
      statusMessage={cleared ? '已切到空计划' : retried ? '生成封面已重新开始，校对仍在等待。' : undefined}
      renderActions={step => step.id === 'render'
        ? <Button size="sm" aria-disabled={retried} onClick={() => { if (!retried) setRetried(true); }}>
          {retried ? '重试已启动' : '重试封面'}
        </Button> : null} />
    <Button variant="quiet" size="sm" onClick={() => setCleared(!cleared)}>{cleared ? '显示计划示例' : '查看空计划'}</Button>
  </div>;
}

export const planCatalog: readonly Spec[] = [{
  id:'plan', name:'Plan', title:'执行计划', category:'AI 工作台',
  summary:'按顺序呈现任务步骤、阻塞原因和下一步操作。单步重试不会改变其他步骤，执行由业务层接管。',
  keyboard:'Tab 访问详情和重试。Enter / 空格操作；展开不移动焦点，操作结果单独播报。',
  controls:[], preview:() => <PlanPreview />,
  api:[
    ['title / steps','string / readonly PlanStep[]','计划名称与有序步骤。id 必须唯一且稳定。'],
    ['step.state','pending | running | done | failed | skipped','表示实际步骤状态，不会触发执行。'],
    ['step.details / renderActions','ReactNode / (step) => ReactNode','可展开的详情与单步业务操作。'],
    ['empty / statusMessage','ReactNode / string','空计划内容与操作结果播报。'],
  ],
  code:() => '<Plan title="图文制作计划" steps={[\n  { id: "collect", title: "整理素材", state: "done" },\n  { id: "render", title: "生成封面", state: "failed", details: "渲染超时" },\n  { id: "review", title: "送交校对", state: "pending" },\n]} />',
}];

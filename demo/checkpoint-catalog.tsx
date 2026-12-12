import { useRef, useState } from 'react';
import { Checkpoint, DiffView, Plan } from '../src';
import type { Spec } from './catalog';

function CheckpointPreview() {
  const attempts = useRef(0);
  const [restored, setRestored] = useState(false);

  return <div className="rw-plan-demo">
    <Plan title="封面发布计划" steps={[
      {id:'assets', title:'校验参考图', state:'done'},
      {id:'cover', title:'生成横版封面', state:restored ? 'pending' : 'failed',
        description:restored ? '已回到生成前，素材仍保留，等待重新生成。' : '这次合成未完成，可以回到生成之前。'},
      {id:'send', title:'送交编辑校对', state:'pending'},
    ]} />
    <Checkpoint title="横版封面生成前" description="保存了参考图与文案。"
      diff={<DiffView changes={[{ label: '封面状态', before: '合成失败', after: '等待生成' }]}/>}
      impact="参考图与文案会保留；本次失败的封面结果会被移除，且不会自动发布。"
      onRestore={async () => {
        await new Promise(resolve => window.setTimeout(resolve, 350));
        if (++attempts.current === 1) throw new Error('模拟超时');
        setRestored(true);
      }} />
    <Checkpoint title="早期草稿" description="旧版本记录，仅供查看。"
      disabledReason="保存的参考图已失效，不能恢复。" impact="替换当前草稿。" onRestore={() => {}} />
  </div>;
}

export const checkpointCatalog: readonly Spec[] = [{
  id:'checkpoint', name:'Checkpoint', title:'任务检查点', category:'AI 工作台',
  summary:'恢复前先看影响；确认后才调用业务操作。示例第一次恢复模拟超时，重试成功后执行计划回到生成前。',
  keyboard:'打开后焦点先落在取消。Escape 退出并返回入口；恢复进行中不可重复提交。',
  controls:[], preview:() => <CheckpointPreview />,
  api:[
    ['title / description','string / ReactNode','检查点名称与保存内容。'],
    ['version / current / inactive','string / boolean / boolean','版本号、当前版本与回退后保留的历史节点。当前版本不可重复恢复。'],
    ['diff','ReactNode','展开查看差异。DiffView 接收 changes，每项提供 label、before 和 after，支持行内和并排对比。'],
    ['impact','ReactNode','告诉用户将保留、替换或移除哪些内容。'],
    ['onRestore','() => void | Promise<void>','只在确认后调用；拒绝时可重试。接入真实服务时，由业务层确保重试不会重复执行。'],
    ['disabledReason','string','不可恢复时显示原因并禁用入口。'],
  ],
  code:() => '<Checkpoint title="横版封面生成前"\n  impact="保留参考图和文案，清除本次封面结果。"\n  onRestore={async () => { /* 接入业务恢复操作 */ }} />',
}];

import { useState } from 'react';
import { Alert, Button, Empty, Spinner } from '../src';
import type { Spec } from './catalog';

function RecoveryExample() {
  const [recovered,setRecovered]=useState(false);
  return <Alert tone={recovered?'success':'warning'} announcement="polite"
    title={recovered?'已恢复自动保存':'自动保存暂时断开'}
    actions={<Button variant="secondary" onClick={()=>setRecovered(!recovered)}>{recovered?'重置演示':'重新连接'}</Button>}>
    {recovered?'本页改动已保存，可以继续编辑。':'你的内容仍留在此页，重新连接后继续保存。'}
  </Alert>;
}

function EmptyExample() {
  const [created,setCreated]=useState(false);
  if (created) return <div className="rw-feedback-demo">
    <strong>已有 1 份模板</strong><p>新建的「文章封面」模板已出现在目录中。</p>
    <Button variant="secondary" onClick={()=>setCreated(false)}>重置演示</Button>
  </div>;
  return <Empty title="还没有封面模板" description="创建首个模板后，下次导出可以直接复用尺寸和排版。"
    icon={<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.5">
      <rect x="3.5" y="5.5" width="17" height="13" rx="1"/><path d="m4 16 5-5 3 3 2-2 6 5"/>
    </svg>}
    actions={<Button onClick={()=>setCreated(true)}>创建封面模板</Button>} />;
}

function SpinnerExample() {
  const [running,setRunning]=useState(true);
  return <div className="rw-feedback-demo">
    <span className="rw-loading-demo">{running?<><Spinner decorative/><span role="status">正在准备预览</span></>:<span role="status">预览已就绪</span>}</span>
    <Button variant="secondary" onClick={()=>setRunning(!running)}>{running?'模拟加载完成':'重新加载'}</Button>
  </div>;
}

export const feedbackCatalog: readonly Spec[] = [
  {
    id:'alert', name:'Alert', title:'行内提醒', category:'浮层与反馈',
    summary:'直接在受影响的表单附近说明状态与下一步，不像 Toast 那样自动消失。',
    keyboard:'Tab 到达操作按钮。状态可按需播报，静态提醒不会主动打断阅读。',
    controls:[], preview:()=> <RecoveryExample/>,
    api:[['tone','info | success | warning | danger','提供颜色之外的可读状态。'],['announcement','polite | assertive','只在必要时主动播报；默认为静态。'],['actions','ReactNode','修复、重试或查看说明。']],
    code:()=>'<Alert tone="warning" title="自动保存暂时断开">\n  你的内容仍留在此页。\n</Alert>',
  },
  {
    id:'empty', name:'Empty', title:'空状态', category:'展示',
    summary:'解释暂无数据、筛选无匹配、读取失败或无权限的原因，提供一个可用的后续操作。',
    keyboard:'Tab 可访问下一步按钮。状态标题由辅助技术播报，图标仅作装饰。',
    controls:[], preview:()=> <EmptyExample/>,
    api:[['variant','empty | no-match | error | forbidden','提供线框图标和状态播报。省略时保留原有展示。'],['title / description','string / ReactNode','解释空的原因，可说明下一步。'],['icon','ReactNode','可覆盖默认图标，传 null 隐藏。'],['actions','ReactNode','创建、重置筛选等业务动作由应用持有。']],
    code:()=>'<Empty title="还没有封面模板" description="创建后即可复用尺寸和排版。" />',
  },
  {
    id:'spinner', name:'Spinner', title:'加载指示', category:'浮层与反馈',
    summary:'在不知道百分比时提示工作正在进行。减少动态效果时保留静态视觉符号，不持续旋转。',
    keyboard:'不接收焦点；独立使用时可读。如果已有同一条状态文字，使用 decorative 避免重复。',
    controls:[], preview:()=> <SpinnerExample/>,
    api:[['label','string','只有转圈、没有旁边文字时，为辅助技术提供状态。'],['size','sm | md | lg','适应按钮、行内和独立页面。'],['decorative','boolean','邻近文案已经播报时不重复。']],
    code:()=>'<Spinner label="正在准备预览" size="md" />',
  },
];

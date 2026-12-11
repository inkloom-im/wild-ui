import { StackTrace, type StackFrame } from '../src';
import type { Spec } from './catalog';

export const coverFrames: readonly StackFrame[] = [
  {id:'assert', label:'verifyCreditLabel',location:'checks/cover-label.ts:48:12',origin:'app'},
  {id:'suite', label:'runCoverAcceptance',location:'checks/cover-pipeline.test.ts:92:6',origin:'app'},
  {id:'runner', label:'dispatchTask',location:'vendor/test-runner/core/dispatch.ts:155:8',origin:'dependency'},
];

export const stackTraceCatalog: readonly Spec[] = [{
  id:'stack-trace', name:'Stack Trace', title:'错误堆栈', category:'AI 工作台',
  summary:'从失败摘要下钻到堆栈帧，默认聚焦业务代码，也可以加入依赖帧并复制目前看到的内容。',
  keyboard:'Tab 到达堆栈和操作按钮；Enter / 空格展开、切换过滤或复制。复制结果会单独播报。',
  controls:[], preview:() => <StackTrace title="首次验收：版权标注失败"
    message="AssertionError: 封面底部没有版权标注" frames={coverFrames} />,
  api:[
    ['title / message','string / string','诊断标题和安全的错误摘要；不要传入未脱敏的后台错误。'],
    ['frames','readonly StackFrame[]','有序栈帧，id 需唯一；origin=dependency 默认收起。'],
    ['frames[].location','string','文件名和行列号作为只读文字，不访问本地文件。'],
  ],
  code:() => '<StackTrace title="版权标注失败" message="AssertionError: 缺少标注" frames={[\n  { id: "assert", label: "verifyCreditLabel", location: "checks/cover-label.ts:48:12", origin: "app" },\n]} />',
}];

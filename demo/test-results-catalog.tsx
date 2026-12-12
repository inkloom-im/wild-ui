import { useEffect, useState } from 'react';
import { Button, StackTrace, TestResults, type TestResult } from '../src';
import { coverFrames } from './stack-trace-catalog';
import type { Spec } from './catalog';

const first: readonly TestResult[] = [
  {id:'size', title:'横版尺寸', state:'passed', durationMs:62},
  {id:'label', title:'版权标注', state:'failed', durationMs:148,
    details:<div className="rw-test-result-detail-demo">
      <div>预期：封面底部有版权标注。实际：生成图片没有标注。稿件和参考图未被更改。</div>
      <StackTrace title="本次失败堆栈" message="AssertionError: 封面底部没有版权标注" frames={coverFrames}/>
    </div>},
  {id:'caption', title:'附带说明', state:'skipped', details:'版权标注失败，跳过附带说明检查。'},
];

function TestResultsPreview() {
  const [view, setView] = useState<'first'|'second'>('first');
  const [second, setSecond] = useState<'idle'|'running'|'rerunning'|'done'>('idle');
  useEffect(() => {
    if (second !== 'rerunning') return;
    const timer = window.setTimeout(() => setSecond('done'), 1100);
    return () => window.clearTimeout(timer);
  }, [second]);
  const current: readonly TestResult[] = view === 'first' ? first : second === 'idle' ? []
    : first.map((result): TestResult => second === 'running' || second === 'rerunning'
      ? {id:result.id, title:result.title, state:result.id === 'size' ? 'running' : 'pending'}
      : {id:result.id, title:result.title, state:'passed', durationMs:result.id === 'size' ? 61 : 94});
  return <div className="rw-plan-demo">
    <div className="rw-test-results-line" role="group" aria-label="封面验收记录">
      <Button size="sm" variant="secondary" aria-pressed={view === 'first'} onClick={() => setView('first')}>首次验收</Button>
      <Button size="sm" variant="secondary" aria-pressed={view === 'second'} onClick={() => setView('second')}>复测记录</Button>
    </div>
    <TestResults key={view} compact title={view === 'first' ? '首次封面验收' : '封面复测'} results={current}
      onRerun={() => { setView('second'); setSecond('rerunning'); }}
      empty="还没有复测结果。先提交修正后的封面。" />
    {view === 'second' && second !== 'rerunning' && <Button size="sm" aria-disabled={second === 'done'} onClick={() => {
      if (second !== 'done') setSecond(second === 'idle' ? 'running' : 'done');
    }}>{second === 'idle' ? '模拟启动复测' : second === 'running' ? '加载复测结果' : '复测完成'}</Button>}
  </div>;
}

export const testResultsCatalog: readonly Spec[] = [{
  id:'test-results', name:'Test Results', title:'测试结果', category:'AI 工作台',
  summary:'通过率只统计通过和失败的项目。点击失败行查看原因和堆栈，重新运行后可切回首次记录。也可在模型对话中输入 /test 试用。',
  keyboard:'Tab 到达过滤、详情和记录切换；Enter 或空格操作。打开详情不会移动焦点。',
  controls:[], preview:() => <TestResultsPreview />,
  api:[
    ['title / results','string / readonly TestResult[]','当前这一次运行的标题和结果，id 在该次运行内唯一。切换运行时用 run ID 作为 React key。'],
    ['results[].state','pending | running | passed | failed | skipped','由业务提供状态；结果列表不会执行测试。'],
    ['results[].details / durationMs','ReactNode / number','可展开的测试详情与毫秒耗时。'],
    ['compact / actions','boolean / ReactNode','紧凑模式仅展开失败项。顶部可放运行记录选择器。'],
    ['onRerun','() => void | Promise<void>','由应用启动测试并更新 results。运行中阻止重复提交，回调失败后可重试。'],
    ['onFix','(result: TestResult) => void','在失败详情中显示「让 AI 修复」，点击后将该条结果交给应用处理。'],
    ['empty','ReactNode','没有开始新一轮验收时的提示。'],
  ],
  code:() => '<TestResults title="封面验收" results={[\n  { id: "size", title: "横版尺寸", state: "passed", durationMs: 62 },\n  { id: "label", title: "版权标注", state: "failed", details: "生成图片没有标注。" },\n]} />',
}];

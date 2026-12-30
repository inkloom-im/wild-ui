import { lazy, Suspense, useState } from 'react';
import { Button, Checkbox, Collapsible, Slider, Theme } from '../src';
import type { ColorScheme, Wildness } from '../src';
import { catalog, defaults, skeletonLabels } from './catalog';
import type { Control, PreviewState, Spec } from './catalog';
import './docs.css';
import { ExamplePanel } from './docs-code';
import { exportName, snippet } from './docs-snippet';
import { ApiExample, ButtonExamples } from './docs-detail';
import { byExport } from './docs-directory';
import { DemoSelect } from './demo-select';
import { useSiteGraffiti, useSiteSpray } from './site-prefs';

const SelectScenarios = lazy(() => import('./select-scenarios'));
const playgroundComponents = catalog.map(item => ({ value: item.id, label: item.name + ' · ' + item.title }));
const controlLabels = { disabled: '禁用', variant: '样式', size: '尺寸', loading: '加载中', invalid: '错误状态', checked: '默认开启', value: '初始值', tone: '状态色', skeleton: '占位样式' };

function PreviewControl({ control, state, update }: {
  control: Control; state: PreviewState; update: (change: Partial<PreviewState>) => void;
}) {
  const label = controlLabels[control];
  if (control === 'skeleton') return <DemoSelect className="site-toolbar-field" label={label} value={state.skeleton}
    options={Object.entries(skeletonLabels).map(([value, label]) => ({ value, label }))}
    onValueChange={value => { if (value) update({ skeleton: value as PreviewState['skeleton'] }); }} />;
  if (control === 'value') return <Slider label={label + ' · ' + state.value} min={12} max={32} value={state.value} onChange={e => update({ value: e.currentTarget.valueAsNumber })} />;
  if (control === 'variant' || control === 'size' || control === 'tone') {
    const choices = control === 'variant' ? ['primary', 'secondary', 'quiet', 'danger']
      : control === 'size' ? ['sm', 'md', 'lg'] : ['neutral', 'info', 'success', 'warning', 'danger'];
    return <DemoSelect className="site-toolbar-field" label={label} value={state[control]} options={choices.map(value => ({ value, label: value }))} onValueChange={v => {
      if (v === null) return;
      if (control === 'variant') update({ variant: v as PreviewState['variant'] });
      if (control === 'size') update({ size: v as PreviewState['size'] });
      if (control === 'tone') update({ tone: v as PreviewState['tone'] });
    }} />;
  }
  return <Checkbox label={label} checked={state[control]} onChange={e => update({ [control]: e.currentTarget.checked })} />;
}

export function PlaygroundCatalog({ dark, compact, wildness }: { dark: boolean; compact: boolean; wildness: Wildness }) {
  const [id, select] = useState('button');
  const graffiti = useSiteGraffiti();
  const spray = useSiteSpray();
  const spec = catalog.find(entry => entry.id === id) ?? catalog[0];
  return <div className="rw-pro-stack">
    <DemoSelect label={'交互示例 · ' + catalog.length} options={playgroundComponents} value={spec.id}
      onValueChange={id => { if (id !== null) select(id); }}/>
    <a href={'#/patterns/api/'+exportName(spec)}>查阅 {spec.name} 的类型和参数 ↗</a>
    <Theme recipe="product" scheme={dark ? 'dark' : 'light'} wildness={wildness} graffiti={graffiti} spray={spray} density={compact ? 'compact' : 'comfortable'} className="rw-pro-stack">
      <Suspense fallback={<p role="status">正在加载预览…</p>}>
        <ComponentPage key={spec.id} spec={spec} scheme={dark ? 'dark' : 'light'} wildness={wildness} embedded compact={compact}/>
      </Suspense>
    </Theme>
  </div>;
}

export function ComponentPage({ spec, scheme, wildness, embedded, compact }: { spec: Spec; scheme: ColorScheme; wildness: Wildness; embedded?: boolean; compact?: boolean }) {
  const [state, setState] = useState(defaults);
  const [event, setEvent] = useState('');
  const [previewRevision, setPreviewRevision] = useState(0);
  const code = snippet(spec, state, scheme, wildness, compact);
  const name = exportName(spec);
  const [extras, showExtras] = useState(false);
  return <>
    {embedded && <div className="docs-intro docs-component-heading">
      <h2>{name} / {spec.title}</h2>
      <p>{spec.summary}</p>
    </div>}
    <div id="preview" className="docs-panel docs-primary" data-component={spec.id}>
      <ExamplePanel primary title={spec.id === 'select' ? 'ThemedSelect · 主题单选' : '交互预览'} code={code}>
      <section aria-label="交互预览">
      <div className="docs-preview">
        <div className="specimen-stage"><div key={previewRevision}>{spec.preview(state, setEvent)}</div></div>
        {spec.controls.length > 0 && <fieldset className="docs-controls site-toolbar">
          <legend>调节参数</legend>
          {spec.controls.map(control => <PreviewControl key={control} control={control} state={state} update={change => {
            setState(current => ({ ...current, ...change })); setEvent('');
          }} />)}
          {spec.id === 'skeleton' && <Button size="sm" variant="secondary" onClick={() => setPreviewRevision(revision => revision + 1)}>重播加载动效</Button>}
          <Button size="sm" variant="quiet" onClick={() => { setState(defaults); setEvent(''); }}>重置参数</Button>
        </fieldset>}
      </div>
      <div className="docs-keyboard"><p><strong>键盘</strong> {spec.keyboard}</p><p aria-live="polite">{event}</p></div>
      </section>
      </ExamplePanel>
    </div>
    {!embedded && spec.id === 'button' && <ButtonExamples scheme={scheme} wildness={wildness}/>}
    {spec.id === 'select' && <div id="variants"><Suspense fallback={<p role="status">正在加载业务示例…</p>}>
      <SelectScenarios scheme={scheme} wildness={wildness} compact={compact}/>
    </Suspense></div>}
    {!embedded && <Collapsible.Root id="combinations" className="docs-combinations" open={extras} onOpenChange={showExtras}>
      <Collapsible.Trigger>{spec.id === 'select' ? 'ThemedSelect 组合与业务示例' : '进阶组合与业务场景'}</Collapsible.Trigger>
      <Collapsible.Panel>{extras && <ApiExample item={byExport.get(name)!} scheme={scheme} wildness={wildness} />}</Collapsible.Panel>
    </Collapsible.Root>}
    <section id="api" className="docs-api" aria-labelledby="api-heading">
      <h2 id="api-heading">常用参数</h2>
      <dl>{spec.api.map(([prop, values, meaning]) => <div key={prop}>
        <dt><code>{prop}</code><small>{values}</small></dt><dd>{meaning}</dd>
      </div>)}</dl>
    </section>
  </>;
}

export function Patterns() {
  return (
    <section aria-labelledby="patterns-heading" className="docs-index">
      <div className="docs-index-title"><h2 id="patterns-heading">业务场景</h2></div>
      <div className="docs-tiles docs-patterns">
        <a className="rw-pressable" href="#/patterns/api"><span><strong>API 索引</strong><small>检索所有公开组件、参数、类型与用法</small></span><span aria-hidden="true">↗</span></a>
        <a className="rw-pressable" href="#/patterns/studio"><span><strong>服务运营工作台</strong><small>分组表格、动态表单、任务看板与智能分析</small></span><span aria-hidden="true">↗</span></a>
        <a className="rw-pressable" href="#/patterns/business"><span><strong>业务组件</strong><small>服务端表格、部署步骤与仪表盘</small></span><span aria-hidden="true">↗</span></a>
        <a className="rw-pressable" href="#/patterns/ai-lab"><span><strong>模型对比</strong><small>模板、语音与并行执行</small></span><span aria-hidden="true">↗</span></a>
        <a className="rw-pressable" href="#/patterns/playground"><span><strong>Playground</strong><small>编辑 JSX 和 JSON，实时预览</small></span><span aria-hidden="true">↗</span></a>
        <a className="rw-pressable" href="#/patterns/system"><span><strong>设计系统</strong><small>在模型目录中切换中英文、密度与主题</small></span><span aria-hidden="true">↗</span></a>
        <a className="rw-pressable" href="#/patterns/navigation"><span><strong>导航工作台</strong><small>可折叠侧栏、移动抽屉与键盘命令</small></span><span aria-hidden="true">↗</span></a>
        <a className="rw-pressable" href="#/patterns/ai-workbench"><span><strong>AI 对话工作台</strong><small>引用稿件、对话生成与逐块采纳</small></span><span aria-hidden="true">↗</span></a>
        <a className="rw-pressable" href="#/patterns/records"><span><strong>预设工作台</strong><small>创建、确认删除和反馈</small></span><span aria-hidden="true">↗</span></a>
        <a className="rw-pressable" href="#/patterns/2.1"><span><strong>2.1 稿件审阅</strong><small>生成队列、插话、只读差异与草稿保护</small></span><span aria-hidden="true">↗</span></a>
        <a className="rw-pressable" href="#/patterns/1.3"><span><strong>1.3 生产应用实验室</strong><small>百万记录、模型竞技场、执行中心、Prompt 与监控</small></span><span aria-hidden="true">↗</span></a>
        <a className="rw-pressable" href="#/patterns/1.2"><span><strong>1.2 智能工作空间</strong><small>模型服务、表单、对话、工作流、编辑器和数据看板</small></span><span aria-hidden="true">↗</span></a>
        <a className="rw-pressable" href="#/patterns/1.1"><span><strong>1.1 应用工作台</strong><small>虚拟编辑、交互设计器、智能助手与移动端</small></span><span aria-hidden="true">↗</span></a>
        <a className="rw-pressable" href="#/patterns/v1"><span><strong>1.0 体验台</strong><small>批量编辑、模型注册、任务回放与实时指标</small></span><span aria-hidden="true">↗</span></a>
        <a className="rw-pressable" href="#/patterns/model-admin"><span><strong>模型服务管理台</strong><small>筛选、跨页选择、批量操作与局部失败重试</small></span><span aria-hidden="true">↗</span></a>
        <a className="rw-pressable" href="#/patterns/task-queue"><span><strong>后台任务队列</strong><small>提交、进度、重试和详情</small></span><span aria-hidden="true">↗</span></a>
      </div>
    </section>
  );
}

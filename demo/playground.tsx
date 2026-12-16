import { useSiteWildness } from './site-prefs';
import { useLegacyTheme } from './legacy-nav';
import { lazy, Suspense, useState, type ReactNode } from 'react';
import { Button, GenerativeUI, SchemaForm, Textarea, parseFields, Theme } from '../src';
import { preview, supported } from './preview-jsx';
import { Lab } from './lab-shell';

const Catalog = lazy(() => import('./docs-app').then(m => ({default:m.PlaygroundCatalog})));

const samples = {
  JSX: '<Card>\n  <h2>发布模型</h2>\n  <p>选择一个操作</p>\n  <Input placeholder="模型名称" />\n  <Button variant="primary">发布</Button>\n  <Button variant="outline">取消</Button>\n</Card>',
  Metrics: '<Card>\n  <Badge tone="success">运行中</Badge>\n  <StatCard label="请求量" value="8,409" />\n  <Switch label="实时统计" defaultChecked="true" />\n</Card>',
  Alert: '<Alert tone="warning" title="流量预警">\n  <AlertDescription>请检查当前负载。</AlertDescription>\n  <AlertAction><Button size="sm">确认</Button></AlertAction>\n</Alert>',
  AI: '[{"type":"metric","label":"区域数","value":2}]',
  JSON: JSON.stringify([
    { name: 'model', label: '模型名称', type: 'text', required: true },
    { name: 'region', label: '区域', type: 'select', options: ['华东','华南'] },
    { name: 'log', label: '记录日志', type: 'checkbox' },
    { name: 'limit', label: '保留天数', type: 'number', min: 1, visibleWhen: { name: 'log', equals: true } },
  ], null, 2),
};

export default function Playground() {
  const [mode, select] = useState<keyof typeof samples>('JSX');
  const [source, edit] = useState(samples);
  const appearance = useLegacyTheme();
  const [dark] = appearance;
  const wildness = useSiteWildness();
  const [compact, density] = useState(false);
  const [result, show] = useState('');
  const [catalog, browse] = useState(false);
  let view: ReactNode;
  try {
    view = mode === 'AI' ? <GenerativeUI value={JSON.parse(source.AI)}/> :
      mode !== 'JSON' ? preview(source[mode], show) :
      <SchemaForm key={source.JSON} fields={parseFields(JSON.parse(source.JSON))}
        onSubmit={values => show(JSON.stringify(values, null, 2))}/>;
  } catch {
    view = <p role="alert">请检查标签、属性或字段格式。可重置为原始示例。</p>;
  }
  return <Lab appearance={appearance} title="组件 Playground" mark="LIVE PREVIEW">
    <div className="lab-actions site-control-row site-toolbar">
      {(Object.keys(samples) as (keyof typeof samples)[]).map(item => <Button variant={!catalog && mode === item ? 'primary' : 'secondary'}
        aria-pressed={!catalog && mode === item} key={item} onClick={() => { browse(false); select(item); show(''); }}>{item}</Button>)}
      <Button aria-pressed={catalog} variant={catalog ? 'primary' : 'secondary'} onClick={() => browse(true)}>组件目录</Button>
      {!catalog && <Button variant="quiet" onClick={() => { edit({ ...source, [mode]: samples[mode] }); show(''); }}>重置示例</Button>}
    </div>
    <div className="lab-actions site-control-row site-toolbar">
      <Button variant="secondary" size="sm" aria-pressed={compact} onClick={() => density(!compact)}>紧凑</Button>
      {!catalog && <Button variant="secondary" size="sm" onClick={async () => {
        try { await navigator.clipboard.writeText(source[mode]); show('已复制'); }
        catch { show('请选中源码手动复制'); }
      }}>复制代码</Button>}
    </div>
    {catalog ? <Suspense fallback={<p role="status">正在加载目录…</p>}><Catalog dark={dark} compact={compact} wildness={wildness}/></Suspense> : <>
    <small>{mode === 'AI' ? '编辑结构化输出，支持 text、metric、chart。' :
      mode !== 'JSON' ? '支持嵌套标签和引号属性，不执行 JavaScript。可用组件包括 '+supported.join('、')
      : '修改 SchemaForm 字段数组，支持 text、number、date、select、checkbox、textarea 和 visibleWhen。'}</small>
    <div className="lab-pair">
      <label className="site-field">{mode} 源码<Textarea spellCheck={false} rows={18} className="lab-editor" resize="vertical" value={source[mode]}
        maxLength={20000} onChange={e => { edit({ ...source, [mode]: e.target.value }); show(''); }}/></label>
      <section><h2>实时预览</h2><Theme recipe="product" scheme={dark ? 'dark' : 'light'} wildness={wildness} density={compact ? 'compact' : 'comfortable'}>{view}</Theme><output>{result}</output></section>
    </div>
    </>}
  </Lab>;
}

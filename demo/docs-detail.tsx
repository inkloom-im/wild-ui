import { lazy, Suspense, useEffect, useState } from 'react';
import { Button, type ColorScheme, type Wildness } from '../src';
import { ExamplePanel } from './docs-code';
import type { Item } from './docs-directory';

const LiveReference = lazy(() => import('./live-reference').then(m => ({ default: m.LiveReference })));
type Api = { name: string; props: { name: string; type: string; required: boolean; description: string }[] };

export function ApiExample({ item, scheme, wildness, withTable }: { item: Item; scheme: ColorScheme; wildness?: Wildness; withTable?: boolean }) {
  const [entry, setEntry] = useState<Api>();
  const [failed, setFailed] = useState(false);
  const [revision, retry] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setFailed(false);
    fetch('/api.json', { signal: controller.signal }).then(response => response.json()).then((data: { entries: Api[] }) => {
      const api = data.entries.find(x => x.name === item.name);
      if (!api) throw Error('Unknown API');
      if (!controller.signal.aborted) setEntry(api);
    }).catch(() => { if (!controller.signal.aborted) setFailed(true); });
    return () => controller.abort();
  }, [item, revision]);
  if (failed) return <p role="alert">示例加载失败。<Button onClick={() => retry(n => n + 1)}>重试</Button></p>;
  if (!entry) return <p role="status">正在加载示例…</p>;
  return <>
    <section id={withTable ? 'preview' : undefined} aria-label={withTable ? '交互预览' : '组合示例'} className="docs-live">
      <Suspense fallback={<p role="status">正在加载预览…</p>}>
        <LiveReference primary={!!withTable} key={entry.name} name={entry.name} props={entry.props} en={false} initialDark={scheme === 'dark'} wildness={wildness} />
      </Suspense>
    </section>
    {withTable && <section className="docs-api" id="api">
      <h2>常用参数</h2>
      {!entry.props.length && <p>此导出没有独立参数。请参阅 <a href={'/#/patterns/api/' + entry.name}>类型签名</a>。</p>}
      <dl>{entry.props.map(p => <div key={p.name}>
        <dt><code>{p.name}</code><small>{p.required ? '必填' : '可选'}</small></dt>
        <dd><code>{p.type}</code>{p.description && <p>{p.description}</p>}</dd>
      </div>)}</dl>
    </section>}
  </>;
}

export const sets = [
  { title: '操作层级', options: [
    { variant: 'primary', children: '发布' }, { variant: 'secondary', children: '存为草稿' },
    { variant: 'quiet', children: '取消' }, { variant: 'danger', children: '删除' },
  ] },
  { title: '尺寸', options: [
    { size: 'sm', children: '小号' }, { size: 'md', children: '常规' }, { size: 'lg', children: '大号' },
  ] },
  { title: '异步与禁用状态', options: [
    { loading: true, children: '正在提交' }, { disabled: true, children: '已提交' },
  ] },
] as const;

export function buttonSnippet(options: typeof sets[number]['options'], scheme: ColorScheme, wildness: Wildness) {
  return [
    "import { Button, Theme } from 'wild-ui';",
    "import 'wild-ui/styles.css';",
    '',
    'export default function Example() {',
    '  return (',
    '    <Theme recipe="product" scheme="' + scheme + '" wildness="' + wildness + '">',
    "      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center' }}>",
    ...options.map(({ children, ...props }) => '        <Button ' + Object.entries(props).map(([key, val]) =>
      val === true ? key : key + '="' + val + '"').join(' ') + '>' + children + '</Button>'),
    '      </div>',
    '    </Theme>',
    '  );',
    '}',
  ].join('\n');
}

export function ButtonExamples({ scheme, wildness }: { scheme: ColorScheme; wildness: Wildness }) {
  return <section id="variants" className="docs-variants">
    <h2>更多示例</h2>
    {sets.map(({ title, options }) => {
      const code = buttonSnippet(options, scheme, wildness);
      return <ExamplePanel key={title} title={title} code={code}>
        <div className="docs-button-set" data-toolbar-policy="specimen">{options.map(props => <Button key={props.children} {...props} />)}</div>
      </ExamplePanel>;
    })}
  </section>;
}

import { lazy, Suspense, useEffect, useState } from 'react';
import { Button, type ColorScheme, type Wildness } from '../src';
import { ExamplePanel } from './docs-code';
import type { Item } from './docs-directory';

const LiveReference = lazy(() => import('./live-reference').then(m => ({ default: m.LiveReference })));
type Api = {
  name: string;
  zh?: string;
  description?: string;
  gzip?: number;
  usage?: string;
  example?: { code?: string };
  props: { name: string; type: string; required: boolean; description: string }[];
};

let apiCachePromise: Promise<Api[]> | undefined;
function loadApiEntries() {
  if (!apiCachePromise) {
    apiCachePromise = fetch('/api.json')
      .then(response => response.json())
      .then((data: { entries: Api[] }) => data.entries);
  }
  return apiCachePromise;
}

function formatGzip(bytes?: number) {
  if (!bytes || !Number.isFinite(bytes)) return null;
  return (bytes / 1024).toFixed(1) + ' KB gzip';
}

function buildAgentMarkdown(item: Item, api?: Api) {
  const summary = api?.description || item.zh;
  const usage = api?.usage || `import { ${item.name} } from 'wild-ui';`;
  const propsLines = api?.props.length
    ? api.props.slice(0, 14).map(p => `- \`${p.name}\`${p.required ? ' (required)' : ''}: \`${p.type}\`${p.description ? ' — ' + p.description : ''}`)
    : ['- No standalone props (see full type signature).'];
  const exampleCode = api?.example?.code?.trim() || `<${item.name} />`;
  return [
    `# ${item.name}`,
    '',
    summary,
    '',
    '## Import',
    '```tsx',
    usage,
    "import 'wild-ui/styles.css';",
    '```',
    '',
    '## Props',
    ...propsLines,
    '',
    '## Minimal Example',
    '```tsx',
    exampleCode,
    '```',
    '',
    `Docs: https://ui.inkloom.im/llms/components/${item.id}.md`,
  ].join('\n');
}

export function ComponentAgentBar({ item }: { item: Item }) {
  const [entry, setEntry] = useState<Api>();
  const [status, setStatus] = useState<'idle' | 'copied' | 'failed'>('idle');

  useEffect(() => {
    let active = true;
    loadApiEntries()
      .then(entries => {
        if (!active) return;
        setEntry(entries.find(x => x.name === item.name));
      })
      .catch(() => {});
    return () => { active = false; };
  }, [item.name]);

  useEffect(() => {
    if (status === 'idle') return;
    const timer = window.setTimeout(() => setStatus('idle'), 2600);
    return () => window.clearTimeout(timer);
  }, [status]);

  async function copySpec() {
    const markdown = buildAgentMarkdown(item, entry);
    try {
      await navigator.clipboard.writeText(markdown);
      setStatus('copied');
    } catch {
      try {
        const helper = document.createElement('textarea');
        helper.value = markdown;
        helper.setAttribute('readonly', '');
        helper.style.position = 'fixed';
        helper.style.opacity = '0';
        document.body.appendChild(helper);
        helper.select();
        const ok = document.execCommand('copy');
        helper.remove();
        setStatus(ok ? 'copied' : 'failed');
      } catch {
        setStatus('failed');
      }
    }
  }

  const sizeLabel = formatGzip(entry?.gzip);
  return <div className="ds-agent-bar">
    {sizeLabel && <span className="ds-gzip-badge" title="单组件打包估算体积">{sizeLabel}</span>}
    <Button type="button" size="sm" variant="secondary" onClick={copySpec}>
      {status === 'copied' ? '已复制 Markdown' : status === 'failed' ? '复制失败，请查看原文' : 'Copy for Agent'}
    </Button>
    <a className="ds-agent-md-link rw-nav-key" href={`/llms/components/${item.id}.md`}>查看 Markdown ↗</a>
    {status !== 'idle' && <span className="ds-sr-status" role="status">{status === 'copied' ? '已复制给 Agent 使用的 Markdown 规范' : '浏览器拒绝剪贴板访问，请打开 Markdown 原文复制'}</span>}
  </div>;
}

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

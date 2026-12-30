import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState, type MouseEvent } from 'react';
import { Button, Collapsible, IconButton, Input, Switch, Theme, WildIcon, type ColorScheme, type Wildness } from '../src';
import { DemoSelect } from './demo-select';
import { ExamplePanel } from './docs-code';
import { designMeta, designToc } from './design-meta';
import { agentScenes } from './agent-scenes';
import { guides, type Guide } from './guides';
import {
  useSiteTheme, useSiteWildness, useSiteGraffiti, useSiteSpray,
  saveSiteTheme, saveSiteWildness, saveSiteGraffiti, saveSiteSpray,
  type SiteSpray,
} from './site-prefs';
import {
  components, componentPath, sections, specimens, isAI, links,
  guideLinks, guidePath, findDocs, subcomponentParent, getSubcomponents, getDirectoryStats, type Item,
} from './docs-directory';
import './docs.css';
import './docs-site.css';
import './site-graffiti.css';

const ProductionFoundations = lazy(() => import('./production-foundations').then(m => ({ default: m.ProductionFoundations })));
const ComponentPage = lazy(() => import('./docs-preview').then(m => ({ default: m.ComponentPage })));
const ApiExample = lazy(() => import('./docs-detail').then(m => ({ default: m.ApiExample })));
const ComponentAgentBar = lazy(() => import('./docs-detail').then(m => ({ default: m.ComponentAgentBar })));
const HomeShowcase = lazy(() => import('./home-showcase').then(m => ({ default: m.HomeShowcase })));
const DesignPhilosophyPage = lazy(() => import('./design-philosophy').then(m => ({ default: m.DesignPhilosophyPage })));
const ExamplesHubPage = lazy(() => import('./examples-hub').then(m => ({ default: m.ExamplesHubPage })));
const CodingAgentExample = lazy(() => import('./examples-hub').then(m => ({ default: m.CodingAgentExample })));
const ResearchEditorialExample = lazy(() => import('./examples-hub').then(m => ({ default: m.ResearchEditorialExample })));
const ModelOperationsExample = lazy(() => import('./examples-hub').then(m => ({ default: m.ModelOperationsExample })));
const MotionLabPage = lazy(() => import('./motion-lab').then(m => ({ default: m.MotionLabPage })));

export { PlaygroundCatalog } from './docs-preview';

const repo = 'https://github.com/inkloom-im/wild-ui';
const levels = [
  { value: 'restrained', label: '克制' },
  { value: 'standard', label: '标准' },
  { value: 'wild', label: '狂野' },
];
const spraySwatches: readonly { id: SiteSpray; label: string; color: string }[] = [
  { id: 'taxi', label: '色板：暖赭金', color: '#F4C430' },
  { id: 'subway', label: '色板：印画朱砂', color: '#E85D4A' },
  { id: 'cyan', label: '色板：钴釉青', color: '#5CC8E6' },
  { id: 'lime', label: '色板：苔藓青柠', color: '#A7D948' },
];

function GraffitiControls({
  graffiti,
  spray,
  className,
}: {
  graffiti: boolean;
  spray: SiteSpray;
  className?: string;
}) {
  return <div className={className ? 'ds-graffiti ' + className : 'ds-graffiti'} role="group" aria-label="街头涂鸦与喷漆色板">
    <button
      type="button"
      className="ds-graffiti-toggle rw-nav-key"
      aria-pressed={graffiti}
      aria-label="切换街头涂鸦层"
      onClick={() => saveSiteGraffiti(!graffiti)}
    >涂鸦</button>
    <div className="ds-spray-swatches" role="group" aria-label="喷漆色板">
      {spraySwatches.map(item => <button
        key={item.id}
        type="button"
        className="ds-spray-swatch"
        style={{ backgroundColor: item.color }}
        aria-label={item.label}
        aria-pressed={spray === item.id}
        title={item.label}
        onClick={() => saveSiteSpray(item.id)}
      />)}
    </div>
  </div>;
}
const mainLinks = [
  { title: '文档', href: '/docs' },
  { title: '设计理念', href: '/design' },
  { title: 'Agent UI', href: '/docs/agent' },
  { title: '基础组件', href: '/docs/components' },
  { title: '示例与案例', href: '/examples' },
];
const sceneExampleLinks: Record<string, { title: string; href: string }> = {
  conversation: { title: 'Coding Agent 审批工作台', href: '/examples/coding-agent' },
  execution: { title: '深度研究与稿件审阅台', href: '/examples/research-editorial' },
  approval: { title: 'Coding Agent 审批工作台', href: '/examples/coding-agent' },
  orchestration: { title: '模型路由与 Token 运营台', href: '/examples/model-operations' },
  artifact: { title: '深度研究与稿件审阅台', href: '/examples/research-editorial' },
  governance: { title: '模型路由与 Token 运营台', href: '/examples/model-operations' },
};
const archiveItems = [
  { title: '1.0 体验台', href: '/#/patterns/v1', note: '1.0 发布验证' },
  { title: '1.1 应用工作台', href: '/#/patterns/1.1', note: '工作台基线' },
  { title: '1.2 智能工作空间', href: '/#/patterns/1.2', note: '多会话试点' },
  { title: '1.3 生产应用实验室', href: '/#/patterns/1.3', note: '生产场景实验' },
  { title: '2.0 平台演示', href: '/#/patterns/2.0', note: '平台化架构演示' },
  { title: '交互式 Playground', href: '/#/patterns/playground', note: '在线 JSX 调试台' },
  { title: 'Studio 编排实验台', href: '/#/patterns/studio', note: '流程与画布原型' },
  { title: 'Business 业务面板', href: '/#/patterns/business', note: '企业级业务组合' },
  { title: 'AI Lab 实验台', href: '/#/patterns/ai-lab', note: '早期 Agent 原语测试' },
  { title: 'System 系统演示', href: '/#/patterns/system', note: '设计系统总览' },
  { title: 'Navigation 导航样本', href: '/#/patterns/navigation', note: '命令面板与导航测试' },
  { title: 'Records 记录工作台', href: '/#/patterns/records', note: '数据记录与预设管理' },
];
type ThemeProps = { scheme: ColorScheme; wildness: Wildness };

function Home(props: ThemeProps) {
  return <HomeShowcase {...props} stats={getDirectoryStats()}/>;
}

function GuidePage({ guide }: { guide: Guide }) {
  return <>
    <div className="docs-intro"><p className="docs-kicker">DOCS / WILD UI</p><h1>{guide.title}</h1><p>{guide.summary}</p></div>
    {guide.sections.map(section => <section key={section.id} id={section.id} className="ds-guide-section">
      <h2>{section.title}</h2>
      <p>{section.text}</p>
      {section.code && <ExamplePanel regionLabel={section.title + ' · 代码示例'} title={section.lang === 'tsx' ? 'App.tsx' : section.lang === 'css' ? 'styles.css' : 'Terminal'}
        lang={section.lang} code={section.code} />}
      {section.links && <div className="ds-crosslinks">{section.links.map(link =>
        <a key={link.href} href={link.href}>{link.title} <span aria-hidden="true">→</span></a>)}</div>}
    </section>)}
  </>;
}

function ArchivePage() {
  return <>
    <div className="docs-intro"><p className="docs-kicker">ARCHIVE / WILD UI</p><h1>版本归档</h1><p>历史实验台与早期原型保留用于回溯和回归测试，不作为新版站点的主入口。</p></div>
    <section className="p0-archive-list" aria-label="历史版本与实验室">
      <h2>历史实验台</h2>
      <ul>{archiveItems.map(item => <li key={item.href}>
        <a className="rw-nav-key" href={item.href}><strong>{item.title}</strong><span>{item.note}</span></a>
        <small aria-hidden="true">↗</small>
      </li>)}</ul>
    </section>
  </>;
}

function CatalogPage({ ai }: { ai: boolean }) {
  const [filter, setFilter] = useState('');
  const filterInput = useRef<HTMLInputElement>(null);
  const matches = new Set(findDocs(filter).map(entry => entry.href));
  const lists = sections.filter(section => !ai || isAI(section.items[0])).map(section => ({
    ...section, items: section.items.filter(item => !filter.trim() || matches.has(componentPath(item))),
  }));
  const count = lists.reduce((n, section) => n + section.items.length, 0);
  return <>
    <div className="docs-intro">
      <p className="docs-kicker">{ai ? 'AGENT UI' : 'COMPONENTS'} / WILD UI</p>
      <h1>{ai ? 'Agent UI' : '组件目录'}</h1>
      <p>{ai ? '按六大 Agent 能力场景选择对话、规划、审批、编排、产物和治理组件。' : '打开组件，调节参数，在预览与示例代码之间切换。'}</p>
    </div>
    {ai && <section className="agent-directory-map" aria-labelledby="agent-map-title">
      <h2 id="agent-map-title">六大 Agent 能力场景</h2>
      <div className="home-scene-grid" aria-label="Agent 能力场景">{agentScenes.map(scene => <div key={scene.id} className="home-scene-card" data-agent-scene={scene.id} id={scene.id}><strong>{scene.title}</strong><p>{scene.body}</p><small>{scene.components.map(name => components.find(item => item.name === name)).filter(Boolean).map(item => <a key={item!.name} href={componentPath(item!)}>{item!.name}</a>)}</small><span className="home-scene-link">查看组件组合 →</span></div>)}</div>
    </section>}
    <div className="ds-filter">
      <Input ref={filterInput} type="search" aria-label="筛选本页组件" placeholder="按名称或用途筛选…" value={filter} onChange={e => setFilter(e.target.value)}/>
      <span role="status">{count} 个组件</span>
    </div>
    {count === 0 && <p className="ds-filter-empty">未找到对应组件。<Button variant="secondary" onClick={() => {
      setFilter(''); filterInput.current?.focus();
    }}>清除筛选</Button></p>}
    {lists.map(({ title, id, items }) => items.length ? <section key={id} id={id} className="ds-group">
      <h2>{title} <small>{items.length}</small></h2>
      <ul>{items.map(item => <li key={item.id}><a className="rw-nav-key" href={componentPath(item)}>
        <strong>{item.name}{item.deprecated && <span className="ds-deprecated-tag">Deprecated</span>}</strong><span>{specimens.get(item.name)?.title ?? item.zh}</span>
      </a></li>)}</ul>
    </section> : null)}
  </>;
}

function DetailPage({ item, scheme, wildness }: { item: Item } & ThemeProps) {
  const spec = specimens.get(item.name);
  const subcomponents = getSubcomponents(item.name);
  const parentName = subcomponentParent[item.name];
  const parentItem = parentName ? components.find(c => c.name === parentName) : undefined;
  const matchedScenes = agentScenes.filter(scene => (scene.components as readonly string[]).includes(item.name));
  const siblings = matchedScenes.length
    ? [...new Set(matchedScenes.flatMap(scene => scene.components).filter(name => name !== item.name))]
        .map(name => components.find(c => c.name === name)).filter((x): x is Item => !!x)
    : [];
  const relatedExamples = matchedScenes.length
    ? [...new Map(matchedScenes.map(scene => {
        const target = sceneExampleLinks[scene.id];
        return [target.href, target] as const;
      })).values()]
    : isAI(item)
      ? [{ title: 'Coding Agent 审批工作台', href: '/examples/coding-agent' }, { title: '查看全部实战样板', href: '/examples' }]
      : [];

  return <>
    <div className="docs-intro docs-component-heading">
      <p className="docs-kicker"><a href="/docs/components">组件</a> / {item.group}</p>
      <h1>{item.name}{spec && <span> / {spec.title}</span>}</h1>
      <p>{spec?.summary ?? item.zh}</p>
      {parentItem && <p className="ds-parent-note">所属复合组件：<a href={componentPath(parentItem)}>{parentItem.name} →</a></p>}
      {item.deprecated && <div className="ds-deprecated-banner" role="note">
        <strong>兼容保留（Deprecated）</strong>
        <span>{typeof item.deprecated === 'string' ? item.deprecated : '计划在 3.0 移除，请优先使用新版替代组件。'}</span>
      </div>}
      <ComponentAgentBar item={item} />
    </div>
    {spec ? <ComponentPage spec={spec} scheme={scheme} wildness={wildness}/>
      : <ApiExample item={item} scheme={scheme} wildness={wildness} withTable/>}
    {subcomponents.length > 0 && <section id="subcomponents" className="ds-guide-section ds-subcomponents">
      <h2>子组件（Subcomponents）</h2>
      <p>以下子组件与 <code>{item.name}</code> 配套导出，可在复合结构中按需组合。</p>
      <div className="ds-subcomp-grid">{subcomponents.map(sub => <a key={sub.id} className="ds-subcomp-card rw-nav-key" href={componentPath(sub)}>
        <strong>{sub.name}</strong><span>{sub.zh}</span>
      </a>)}</div>
    </section>}
    {(siblings.length > 0 || relatedExamples.length > 0) && <section id="scene-combos" className="ds-guide-section ds-scene-combos">
      <h2>典型搭配与实战样板</h2>
      {siblings.length > 0 && <div className="ds-subcomp-grid">{siblings.map(sib => <a key={sib.id} className="ds-subcomp-card rw-nav-key" href={componentPath(sib)}>
        <strong>{sib.name}</strong><span>{sib.zh}</span>
      </a>)}</div>}
      {relatedExamples.length > 0 && <div className="ds-crosslinks">{relatedExamples.map(ex =>
        <a key={ex.href} href={ex.href}>{ex.title} <span aria-hidden="true">→</span></a>)}</div>}
    </section>}
    <section id="usage" className="ds-guide-section">
      <h2>安装与使用</h2>
      <p>项目中首次使用时，执行 <code>pnpm add wild-ui</code>，在应用入口加载一次样式。打开上方 View Code 获取完整 TSX。</p>
      <div className="ds-crosslinks">
        <a href="/docs/installation">安装指南 →</a>
        <a href="/docs/theming">主题与样式 →</a>
        <a href={'/llms/components/' + item.id + '.md'}>Markdown 文档 ↗</a>
      </div>
    </section>
  </>;
}

function Sidebar({ path, ai, graffiti, spray }: { path: string; ai: boolean; graffiti: boolean; spray: SiteSpray }) {
  const ref = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const side = ref.current;
    const current = side?.querySelector<HTMLElement>('[aria-current=page]');
    if (side && current) side.scrollTop = current.offsetTop > side.clientHeight - 80 ? current.offsetTop - side.clientHeight / 3 : 0;
  }, [path]);
  const visibleSections = sections
    .filter(section => !ai || isAI(section.items[0]))
    .map(section => ({
      ...section,
      items: section.items.filter(item => !(item.name in subcomponentParent) && !item.deprecated),
    }))
    .filter(section => section.items.length > 0);
  const deprecatedItems = sections
    .filter(section => !ai || isAI(section.items[0]))
    .flatMap(section => section.items.filter(item => !(item.name in subcomponentParent) && Boolean(item.deprecated)));
  const deprecatedHasCurrent = deprecatedItems.some(item => path === componentPath(item));

  return <nav ref={ref} className="ds-sidebar" aria-label="组件目录" id="component-nav">
    <div className="ds-mobile-nav">
      <h2>站点导航</h2>
      {mainLinks.map(link => <a className="rw-nav-key" key={link.href} href={link.href}
        aria-current={path === link.href || (link.href === '/examples' && path.startsWith('/examples/')) ? 'page' : undefined}>{link.title}</a>)}
      <GraffitiControls className="ds-graffiti-mobile" graffiti={graffiti} spray={spray}/>
    </div>
    <h2>快速上手</h2>
    {guideLinks.map(link => <a className="rw-nav-key" key={link.href} href={link.href} aria-current={path === link.href ? 'page' : undefined}>{link.title}</a>)}
    {visibleSections.map(section => {
      const sectionIsAI = isAI(section.items[0]);
      const groupHasCurrent = section.items.some(item => path === componentPath(item));
      if (sectionIsAI) {
        return <div key={section.id}>
          <h2>{section.title}</h2>
          {section.items.map(item => <a key={item.id} className="ds-sidebar-item rw-nav-key" href={componentPath(item)}
            aria-current={path === componentPath(item) ? 'page' : undefined} aria-description={item.zh}>
            <span>{item.name}</span>{specimens.has(item.name) && <small>{specimens.get(item.name)!.title}</small>}
          </a>)}
        </div>;
      }
      return <details key={section.id} className="ds-sidebar-group" open={groupHasCurrent || undefined}>
        <summary className="ds-sidebar-summary rw-nav-key"><span>{section.title}</span><small>{section.items.length}</small></summary>
        <div className="ds-sidebar-group-body">
          {section.items.map(item => <a key={item.id} className="ds-sidebar-item rw-nav-key" href={componentPath(item)}
            aria-current={path === componentPath(item) ? 'page' : undefined} aria-description={item.zh}>
            <span>{item.name}</span>{specimens.has(item.name) && <small>{specimens.get(item.name)!.title}</small>}
          </a>)}
        </div>
      </details>;
    })}
    {deprecatedItems.length > 0 && <details className="ds-sidebar-group ds-sidebar-deprecated" open={deprecatedHasCurrent || undefined}>
      <summary className="ds-sidebar-summary rw-nav-key"><span>兼容保留（Deprecated）</span><small>{deprecatedItems.length}</small></summary>
      <div className="ds-sidebar-group-body">
        {deprecatedItems.map(item => <a key={item.id} className="ds-sidebar-item rw-nav-key" href={componentPath(item)}
          aria-current={path === componentPath(item) ? 'page' : undefined} aria-description={item.zh}>
          <span>{item.name}</span><small>Deprecated</small>
        </a>)}
      </div>
    </details>}
  </nav>;
}

function Search() {
  const ref = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const [index, setIndex] = useState(0);
  const results = findDocs(query);
  const close = () => { setQuery(''); setIndex(0); };
  useEffect(() => {
    const shortcuts = (event: KeyboardEvent) => {
      if (!event.defaultPrevented && !event.isComposing && !event.shiftKey && !event.altKey &&
          (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault(); ref.current?.focus(); ref.current?.select();
      }
    };
    window.addEventListener('keydown', shortcuts);
    return () => window.removeEventListener('keydown', shortcuts);
  }, []);
  return <form className="ds-search" role="search" onSubmit={e => e.preventDefault()}
    onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) close(); }}>
    <span className="ds-search-icon"><WildIcon name="search" size={16}/></span>
    <Input ref={ref} type="search" aria-label="搜索组件" placeholder="搜索文档…" value={query}
      onChange={e => { setQuery(e.target.value); setIndex(0); }}
      onKeyDown={e => {
        if (e.nativeEvent.isComposing || e.nativeEvent.keyCode === 229) return;
        if (e.key === 'Escape') { close(); return; }
        if (!results.length) return;
        if (e.key === 'Enter') {
          e.preventDefault(); document.getElementById('ds-result-' + index)?.click(); close();
        } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
          e.preventDefault();
          const next = (index + (e.key === 'ArrowDown' ? 1 : -1) + results.length) % results.length;
          setIndex(next);
          document.getElementById('ds-result-' + next)?.scrollIntoView({ block: 'nearest' });
        }
      }}/>
    {!query && <kbd aria-hidden="true">Ctrl K</kbd>}
    {query.trim() && <nav className="ds-results" aria-label="搜索结果">
      <span role="status">{results.length ? results.length + ' 项匹配' : '暂无匹配'}</span>
      {results.map((result, i) => <a className="rw-nav-key" key={result.href} id={'ds-result-' + i} data-active={i === index} href={result.href} onClick={close}>
        <strong>{result.title}</strong><small>{result.detail}</small>
      </a>)}
    </nav>}
  </form>;
}

function currentPath() {
  const hash = location.hash;
  if (hash.startsWith('#/components/')) return '/docs' + hash.slice(1);
  if (hash.startsWith('#/')) return hash.slice(1);
  return location.pathname.replace(/\/index\.html$/, '').replace(/\/+$/, '') || '/';
}

export function DocsApp() {
  const [path, navigate] = useState(currentPath);
  const previousPath = useRef(path);
  const scheme = useSiteTheme();
  const wildness = useSiteWildness();
  const graffiti = useSiteGraffiti();
  const spray = useSiteSpray();
  const [open, menu] = useState(false);
  const main = useRef<HTMLElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const home = path === '/';
  const isDesign = path === '/design';
  const isExamplesHub = path === '/examples';
  const isCodingExample = path === '/examples/coding-agent';
  const isResearchExample = path === '/examples/research-editorial';
  const isModelOpsExample = path === '/examples/model-operations';
  const isMotionLab = path === '/examples/motion-lab';
  const isExamples = isExamplesHub || isCodingExample || isResearchExample || isModelOpsExample || isMotionLab;
  const hideSidebar = home || isDesign || isExamples;
  const guide = guides.find(g => guidePath(g.id) === path);
  const ai = path === '/docs/agent' || path === '/docs/ai-elements';
  const index = ai || path === '/docs/components';
  const item = components.find(entry => componentPath(entry) === path);
  const widePreview = item?.id === 'description-list' || path === '/patterns/production-foundations';
  const active = isDesign
    ? '/design'
    : isExamples
      ? '/examples'
      : guide
        ? '/docs'
        : ai || (item && isAI(item))
          ? '/docs/agent'
          : '/docs/components';
  const pageTitleMap: Record<string, string> = {
    '/design': designMeta.title,
    '/examples': '示例与案例',
    '/examples/coding-agent': 'Coding Agent 审批工作台',
    '/examples/research-editorial': '深度研究与稿件审阅台',
    '/examples/model-operations': '模型路由与 Token 运营台',
    '/examples/motion-lab': '狂野动效与涂鸦实验室',
    '/docs/archive': '版本归档',
  };
  const title = home
    ? 'Wild UI · Agent 应用 UI'
    : (pageTitleMap[path] ?? guide?.title ?? item?.name ?? (ai ? 'Agent UI' : '组件目录')) + ' / Wild UI';
  const description = isDesign
    ? designMeta.summary
    : guide?.summary ?? item?.zh ?? title;
  const offset = links.findIndex(link => link.href === path);
  const itemHasSubcomponents = item ? getSubcomponents(item.name).length > 0 : false;
  const itemHasScenes = item ? (isAI(item) || agentScenes.some(scene => (scene.components as readonly string[]).includes(item.name))) : false;
  const toc = isDesign
    ? [...designToc]
    : guide?.sections ?? (index ? sections.filter(group => !ai || isAI(group.items[0])) : item ? [
        { title: '交互预览', id: 'preview' },
        ...(['button', 'select'].includes(item.id) ? [{ title: '更多示例', id: 'variants' }] : []),
        ...(specimens.has(item.name) ? [{ title: '进阶组合', id: 'combinations' }] : []),
        { title: '常用参数', id: 'api' },
        ...(itemHasSubcomponents ? [{ title: '子组件', id: 'subcomponents' }] : []),
        ...(itemHasScenes ? [{ title: '典型搭配', id: 'scene-combos' }] : []),
        { title: '安装与使用', id: 'usage' },
      ] : []);
  useEffect(() => {
    const change = () => { navigate(currentPath()); menu(false); };
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && open) { menu(false); opener.current?.focus(); }
    };
    window.addEventListener('hashchange', change);
    window.addEventListener('popstate', change);
    window.addEventListener('keydown', escape);
    return () => {
      window.removeEventListener('hashchange', change);
      window.removeEventListener('popstate', change);
      window.removeEventListener('keydown', escape);
    };
  }, [open]);
  useEffect(() => {
    if (!open) return;
    const wide = window.matchMedia('(min-width: 901px)');
    const closeWide = () => { if (wide.matches) menu(false); };
    wide.addEventListener('change', closeWide);
    document.querySelector<HTMLElement>('#component-nav a')?.focus({ preventScroll: true });
    return () => wide.removeEventListener('change', closeWide);
  }, [open]);
  useLayoutEffect(() => {
    document.title = title;
    document.querySelector('link[rel="canonical"]')?.setAttribute('href', 'https://ui.inkloom.im' + path);
    document.querySelector('meta[name="description"]')?.setAttribute('content', description);
    if (location.hash && !location.hash.startsWith('#/')) {
      document.getElementById(location.hash.slice(1))?.scrollIntoView();
    } else {
      window.scrollTo(0, 0);
      if (previousPath.current !== path) main.current?.focus({ preventScroll: true });
    }
    previousPath.current = path;
  }, [path, title, description]);
  function follow(event: MouseEvent<HTMLElement>) {
    if (event.defaultPrevented || event.button !== 0 || event.altKey || event.metaKey || event.shiftKey || event.ctrlKey) return;
    const link = (event.target as Element).closest<HTMLAnchorElement>('a[href]');
    if (!link || link.target || link.hasAttribute('download') || link.origin !== location.origin) return;
    menu(false);
    const targetPath = link.pathname;
    const isSpaRoute = targetPath === '/' ||
      targetPath === '/design' ||
      targetPath === '/examples' ||
      targetPath.startsWith('/examples/') ||
      targetPath === '/docs' ||
      targetPath.startsWith('/docs/');
    if (link.hash || link.search || !isSpaRoute) return;
    event.preventDefault();
    if (location.href !== link.href) history.pushState(null, '', link.href);
    navigate(currentPath());
    if (link.pathname === path) {
      main.current?.focus({ preventScroll: true });
      window.scrollTo(0, 0);
    }
  }
  const layoutClass = 'docs-frame ds-layout' +
    (home ? ' ds-home' : '') +
    (isExamples ? ' ds-full' : '') +
    (isDesign ? ' ds-design-layout' : '') +
    (widePreview ? ' ds-wide-preview' : '') +
    (open ? ' ds-menu-open' : '');

  return <Theme recipe="product" className="docs-shell" scheme={scheme} wildness={wildness} graffiti={graffiti} spray={spray} onClick={follow}>
    <header className="site-mast docs-bar">
      <a href={path + '#main-docs'} className="ds-skip" onClick={event => {
        event.preventDefault(); main.current?.focus(); main.current?.scrollIntoView();
      }}>跳到正文</a>
      <div className="docs-frame docs-bar-inner">
        <a href="/" className="site-brand docs-brand rw-nav-key"><i className="site-brand-mark" aria-hidden="true">W</i><span>Wild UI<small>Inkloom 开源组件库</small></span></a>
        <nav aria-label="站点导航">{mainLinks.map(link =>
          <a className="rw-nav-key" key={link.href} href={link.href} aria-current={!home && active === link.href ? 'page' : undefined}>{link.title}</a>)}</nav>
        <Search/>
        <span className="ds-wildness"><DemoSelect label="视觉强度" value={wildness} options={levels} onValueChange={value => { if (value) saveSiteWildness(value as Wildness); }}/></span>
        <GraffitiControls className="ds-graffiti-bar" graffiti={graffiti} spray={spray}/>
        <a className="ds-github rw-nav-key" href={repo}>GitHub ↗</a>
        <span className="ds-theme"><Switch label="暗色" checked={scheme === 'dark'} onChange={e => saveSiteTheme(e.currentTarget.checked ? 'dark' : 'light')}/></span>
        <IconButton ref={opener} variant="secondary" className="ds-menu" aria-expanded={open}
          aria-controls={open || !hideSidebar ? 'component-nav' : undefined} aria-label={(open ? '收起' : '展开') + '组件目录'}
          onClick={() => menu(!open)}><span aria-hidden="true">{open ? '×' : '☰'}</span></IconButton>
      </div>
    </header>
    <div className={layoutClass}>
      {(!hideSidebar || open) && <Sidebar path={path} ai={ai} graffiti={graffiti} spray={spray}/>}
      <main id="main-docs" inert={open || undefined} ref={main} tabIndex={-1} className="docs-main">
        {!hideSidebar && <div className="ds-tools">
          <a href={location.hash.startsWith('#/') ? '#/' : index ? '/docs' : '/docs/components'} className="ds-back rw-nav-key">
            <span aria-hidden="true">← </span>{!location.hash.startsWith('#/') && index ? '开发指南' : '组件文档'}</a>
          <DemoSelect label="视觉强度" value={wildness} options={levels} onValueChange={value => { if (value) saveSiteWildness(value as Wildness); }}/>
        </div>}
        {!home && !isExamples && !!toc.length && <Collapsible.Root key={'toc:' + path} className="ds-toc-inline">
          <Collapsible.Trigger>本页目录</Collapsible.Trigger>
          <Collapsible.Panel><nav aria-label="本页目录">{toc.map(section =>
            <a className="rw-nav-key" key={section.id} href={path + '#' + section.id}>{section.title}</a>)}</nav></Collapsible.Panel>
        </Collapsible.Root>}
        <Suspense fallback={<p className="site-loading" role="status">正在加载页面…</p>}>
          {home ? <Home scheme={scheme} wildness={wildness}/> :
            isDesign ? <DesignPhilosophyPage scheme={scheme} wildness={wildness}/> :
            isExamplesHub ? <ExamplesHubPage/> :
            isCodingExample ? <CodingAgentExample scheme={scheme} wildness={wildness}/> :
            isResearchExample ? <ResearchEditorialExample scheme={scheme} wildness={wildness}/> :
            isModelOpsExample ? <ModelOperationsExample scheme={scheme} wildness={wildness}/> :
            isMotionLab ? <MotionLabPage scheme={scheme} wildness={wildness}/> :
            guide ? <GuidePage guide={guide}/> :
            path === '/docs/archive' ? <ArchivePage/> :
            index ? <CatalogPage key={'catalog:' + path} ai={ai}/> :
            item ? <DetailPage key={'detail:' + item.name} item={item} scheme={scheme} wildness={wildness}/> :
            path === '/patterns/production-foundations' ? <ProductionFoundations/> :
            <div className="docs-intro"><h1>组件不存在</h1><p><a href="/docs/components">返回组件目录</a></p></div>}
        </Suspense>
        {!hideSidebar && offset >= 0 && <nav className="ds-pager" aria-label="相邻文档">
          {offset > 0 && <a href={links[offset - 1].href}>← {links[offset - 1].title}</a>}
          {offset < links.length - 1 && <a href={links[offset + 1].href}>{links[offset + 1].title} →</a>}
        </nav>}
      </main>
      {!widePreview && !isExamples && !home && !!toc.length && <aside className="ds-toc">
        <h2>本页目录</h2>
        {toc.map(section => <a className="rw-nav-key" key={section.id} href={path + '#' + section.id}>{section.title}</a>)}
        <a href={repo + '/issues'}>提交反馈 ↗</a>
      </aside>}
    </div>
    <footer inert={open || undefined} className="docs-frame ds-footer">
      <span>Wild UI · Inkloom / MIT</span>
      <a href="/docs">文档</a>
      <a href="/design">设计理念</a>
      <a href="/docs/agent">Agent UI</a>
      <a href="/docs/for-agents">For Agents</a>
      <a href="/examples">示例与案例</a>
      <a href="/docs/archive">版本归档</a>
      <a href={repo}>GitHub ↗</a>
    </footer>
  </Theme>;
}

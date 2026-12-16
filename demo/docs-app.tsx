import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent } from 'react';
import { Button, Collapsible, IconButton, Input, Switch, Theme, WildIcon, type ColorScheme, type Wildness } from '../src';
import { version } from '../package.json';
import { ProductionFoundations } from './production-foundations';
import { DemoSelect } from './demo-select';
import { ComponentPage, Patterns } from './docs-preview';
import { ApiExample } from './docs-detail';
import { ExamplePanel } from './docs-code';
import { HomeShowcase } from './home-showcase';
import { guides, type Guide } from './guides';
import { useSiteTheme, useSiteWildness, saveSiteTheme, saveSiteWildness } from './site-prefs';
import {
  components, componentPath, sections, specimens, isAI, links,
  guideLinks, guidePath, findDocs, type Item,
} from './docs-directory';
import './docs.css';
import './docs-site.css';

export { PlaygroundCatalog } from './docs-preview';

const repo = 'https://github.com/inkloom-im/wild-ui';
const levels = [
  { value: 'restrained', label: '克制' },
  { value: 'standard', label: '标准' },
  { value: 'wild', label: '狂野' },
];
const mainLinks = [
  { title: '文档', href: '/docs' },
  { title: '组件', href: '/docs/components' },
  { title: 'AI Elements', href: '/docs/ai-elements' },
  { title: '场景', href: '/#/examples' },
  { title: 'API', href: '/#/patterns/api' },
];
const featured = [
  'Button', 'ButtonGroup', 'Input', 'TextField', 'Select', 'Combobox', 'Checkbox', 'Switch',
  'Dialog', 'Drawer', 'Popover', 'Toast', 'DataTable', 'Card', 'Tabs', 'Accordion',
  'AIChat', 'Composer', 'Message', 'ModelSelector', 'Reasoning', 'Sources', 'Tool', 'CodeBlock',
];
type ThemeProps = { scheme: ColorScheme; wildness: Wildness };

function Home(props: ThemeProps) {
  return <>
    <section className="ds-hero">
      <div className="ds-hero-cover">
        <a className="ds-release" href="/#/patterns/2.1">
          <b>v{version}</b> 在线试用稿件审阅工作台 <span aria-hidden="true">→</span>
        </a>
        <h1>有手感的 <span><em>React</em> 组件。</span></h1>
      </div>
      <div className="ds-hero-copy">
        <p>从按下会回弹的按钮，到完整的 AI 对话界面。<br/>在线试用 {components.length} 个组件，复制示例代码，搭出自己的界面。</p>
        <div className="docs-cover-actions">
          <Button asChild><a href="/docs">开始使用 <span aria-hidden="true">→</span></a></Button>
          <Button variant="secondary" asChild><a href="/docs/components">浏览组件</a></Button>
        </div>
      </div>
    </section>
    <div className="ds-demo-bar">
      <h2>交互示例</h2>
      <a href="/#/examples">更多场景 ↗</a>
      <a href="/#/patterns/records">试用预设工作台 ↗</a>
      <a href="/#/patterns/playground">Playground ↗</a>
    </div>
    <HomeShowcase {...props}/>
    <section className="docs-index ds-featured" aria-labelledby="catalog-heading">
      <div className="docs-index-title">
        <h2 id="catalog-heading">组件目录</h2><a href="/docs/components">全部 {components.length} 个组件 →</a>
      </div>
      <div className="docs-tiles">{featured.map(name => {
        const item = components.find(entry => entry.name === name)!;
        return <a key={name} className="rw-pressable" href={'#/components/' + item.id}>
          <span><strong>{name}</strong><small>{specimens.get(name)?.title ?? item.zh}</small></span><span aria-hidden="true">↗</span>
        </a>;
      })}</div>
      <div className="docs-cover-actions">
        <Button asChild><a href="/docs/components/button">试用 Button →</a></Button>
        <Button variant="secondary" asChild><a href="/#/examples">浏览四个场景 ↗</a></Button>
        <Button variant="secondary" asChild><a href="/docs/ai-elements">AI Elements</a></Button>
      </div>
    </section>
    <Patterns />
  </>;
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
      <p className="docs-kicker">{ai ? 'AI ELEMENTS' : 'COMPONENTS'} / WILD UI</p>
      <h1>{ai ? 'AI Elements' : '组件目录'}</h1>
      <p>{ai ? '从提示词输入到工具调用，选择需要的对话与智能工作台组件。' : '打开组件，调节参数，在预览与示例代码之间切换。'}</p>
    </div>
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
        <strong>{item.name}</strong><span>{specimens.get(item.name)?.title ?? item.zh}</span>
      </a></li>)}</ul>
    </section> : null)}
  </>;
}

function DetailPage({ item, scheme, wildness }: { item: Item } & ThemeProps) {
  const spec = specimens.get(item.name);
  return <>
    <div className="docs-intro docs-component-heading">
      <p className="docs-kicker"><a href="/docs/components">组件</a> / {item.group}</p>
      <h1>{item.name}{spec && <span> / {spec.title}</span>}</h1>
      <p>{spec?.summary ?? item.zh}</p>
    </div>
    {spec ? <ComponentPage spec={spec} scheme={scheme} wildness={wildness}/>
      : <ApiExample item={item} scheme={scheme} wildness={wildness} withTable/>}
    <section id="usage" className="ds-guide-section">
      <h2>安装与使用</h2>
      <p>项目中首次使用时，执行 <code>pnpm add wild-ui</code>，在应用入口加载一次样式。打开上方 View Code 获取完整 TSX。</p>
      <div className="ds-crosslinks">
        <a href="/docs/installation">安装指南 →</a>
        <a href="/docs/theming">主题与样式 →</a>
        <a href={'/#/patterns/api/' + item.name}>完整 API ↗</a>
      </div>
    </section>
  </>;
}

function Sidebar({ path, ai }: { path: string; ai: boolean }) {
  const ref = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const side = ref.current;
    const current = side?.querySelector<HTMLElement>('[aria-current=page]');
    if (side && current) side.scrollTop = current.offsetTop > side.clientHeight - 80 ? current.offsetTop - side.clientHeight / 3 : 0;
  }, [path]);
  return <nav ref={ref} className="ds-sidebar" aria-label="组件目录" id="component-nav">
    <h2>快速上手</h2>
    {guideLinks.map(link => <a className="rw-nav-key" key={link.href} href={link.href} aria-current={path === link.href ? 'page' : undefined}>{link.title}</a>)}
    <h2>参考</h2>
    {mainLinks.slice(1).map(link => <a className="rw-nav-key" key={link.href} aria-label={link.title === '场景' ? '业务场景' : undefined} href={link.href} aria-current={path === link.href ? 'page' : undefined}>{link.title}</a>)}
    <a className="rw-nav-key" href="/#/patterns/production-foundations">生产接入示例</a>
    {sections.filter(section => !ai || isAI(section.items[0])).map(section => <div key={section.id}>
      <h2>{section.title}</h2>
      {section.items.map(item => <a key={item.id} className="ds-sidebar-item rw-nav-key" href={componentPath(item)}
        aria-current={path === componentPath(item) ? 'page' : undefined} aria-description={item.zh}>
        <span>{item.name}</span>{specimens.has(item.name) && <small>{specimens.get(item.name)!.title}</small>}
      </a>)}
    </div>)}
  </nav>;
}

function Search({ legacy }: { legacy: boolean }) {
  const ref = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const [index, setIndex] = useState(0);
  const results = findDocs(query);
  const close = () => { setQuery(''); setIndex(0); };
  const href = (url: string) => legacy && url.startsWith('/docs/components/') ? url.replace('/docs/', '#/') : url;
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
      {results.map((result, i) => <a className="rw-nav-key" key={result.href} id={'ds-result-' + i} data-active={i === index} href={href(result.href)} onClick={close}>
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
  const [open, menu] = useState(false);
  const main = useRef<HTMLElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const home = path === '/';
  const guide = guides.find(g => guidePath(g.id) === path);
  const ai = path === '/docs/ai-elements';
  const index = ai || path === '/docs/components';
  const item = components.find(entry => componentPath(entry) === path);
  const widePreview = item?.id === 'description-list' || path === '/patterns/production-foundations';
  const active = guide ? '/docs' : ai || (item && isAI(item)) ? '/docs/ai-elements' : '/docs/components';
  const title = home ? 'Wild UI · 组件文档' : (guide?.title ?? item?.name ?? (ai ? 'AI Elements' : '组件目录')) + ' / Wild UI';
  const offset = links.findIndex(link => link.href === path);
  const toc = guide?.sections ?? (index ? sections.filter(group => !ai || isAI(group.items[0])) : item ? [
    { title: '交互预览', id: 'preview' },
    ...(['button', 'select'].includes(item.id) ? [{ title: '更多示例', id: 'variants' }] : []),
    ...(specimens.has(item.name) ? [{ title: '进阶组合', id: 'combinations' }] : []),
    { title: '常用参数', id: 'api' },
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
    document.querySelector('meta[name="description"]')?.setAttribute('content', guide?.summary ?? item?.zh ?? title);
    if (location.hash && !location.hash.startsWith('#/')) {
      document.getElementById(location.hash.slice(1))?.scrollIntoView();
    } else {
      window.scrollTo(0, 0);
      if (previousPath.current !== path) main.current?.focus({ preventScroll: true });
    }
    previousPath.current = path;
  }, [path, title]);
  function follow(event: MouseEvent<HTMLElement>) {
    if (event.defaultPrevented || event.button !== 0 || event.altKey || event.metaKey || event.shiftKey || event.ctrlKey) return;
    const link = (event.target as Element).closest<HTMLAnchorElement>('a[href]');
    if (!link || link.target || link.hasAttribute('download') || link.origin !== location.origin) return;
    menu(false);
    if (link.hash || link.search || !link.pathname.startsWith('/docs')) return;
    event.preventDefault();
    if (location.href !== link.href) history.pushState(null, '', link.href);
    navigate(currentPath());
    if (link.pathname === path) {
      main.current?.focus({ preventScroll: true });
      window.scrollTo(0, 0);
    }
  }
  return <Theme recipe="product" className="docs-shell" scheme={scheme} wildness={wildness} onClick={follow}>
    <header className="site-mast docs-bar">
      <a href={path + '#main-docs'} className="ds-skip" onClick={event => {
        event.preventDefault(); main.current?.focus(); main.current?.scrollIntoView();
      }}>跳到正文</a>
      <div className="docs-frame docs-bar-inner">
        <a href={location.pathname === '/' ? '#/' : '/'} className="site-brand docs-brand rw-nav-key"><i className="site-brand-mark" aria-hidden="true">W</i><span>Wild UI<small>Inkloom 开源组件库</small></span></a>
        <nav aria-label="站点导航">{mainLinks.map(link =>
          <a className="rw-nav-key" key={link.href} href={link.href} aria-current={!home && active === link.href ? 'page' : undefined}>{link.title}</a>)}</nav>
        <Search legacy={location.pathname === '/'}/>
        <a className="ds-github rw-nav-key" href={repo}>GitHub ↗</a>
        <span className="ds-theme"><Switch label="暗色" checked={scheme === 'dark'} onChange={e => saveSiteTheme(e.currentTarget.checked ? 'dark' : 'light')}/></span>
        <IconButton ref={opener} variant="secondary" className="ds-menu" aria-expanded={open}
          aria-controls={open || !home ? 'component-nav' : undefined} aria-label={(open ? '收起' : '展开') + '组件目录'}
          onClick={() => menu(!open)}><span aria-hidden="true">{open ? '×' : '☰'}</span></IconButton>
      </div>
    </header>
    <div className={'docs-frame ds-layout' + (home ? ' ds-home' : '') + (widePreview ? ' ds-wide-preview' : '') + (open ? ' ds-menu-open' : '')}>
      {(!home || open) && <Sidebar path={path} ai={ai}/>}
      <main id="main-docs" inert={open || undefined} ref={main} tabIndex={-1} className="docs-main">
        {!home && <div className="ds-tools">
          <a href={location.hash.startsWith('#/') ? '#/' : index ? '/docs' : '/docs/components'} className="ds-back rw-nav-key">
            <span aria-hidden="true">← </span>{!location.hash.startsWith('#/') && index ? '开发指南' : '组件文档'}</a>
          <DemoSelect label="视觉强度" value={wildness} options={levels} onValueChange={value => { if (value) saveSiteWildness(value as Wildness); }}/>
        </div>}
        {!home && !!toc.length && <Collapsible.Root key={'toc:' + path} className="ds-toc-inline">
          <Collapsible.Trigger>本页目录</Collapsible.Trigger>
          <Collapsible.Panel><nav aria-label="本页目录">{toc.map(section =>
            <a className="rw-nav-key" key={section.id} href={path + '#' + section.id}>{section.title}</a>)}</nav></Collapsible.Panel>
        </Collapsible.Root>}
        {home ? <Home scheme={scheme} wildness={wildness}/> :
          guide ? <GuidePage guide={guide}/> :
          index ? <CatalogPage key={'catalog:' + path} ai={ai}/> :
          item ? <DetailPage key={'detail:' + item.name} item={item} scheme={scheme} wildness={wildness}/> :
          path === '/patterns/production-foundations' ? <ProductionFoundations/> :
          <div className="docs-intro"><h1>组件不存在</h1><p><a href="/docs/components">返回组件目录</a></p></div>}
        {!home && offset >= 0 && <nav className="ds-pager" aria-label="相邻文档">
          {offset > 0 && <a href={links[offset - 1].href}>← {links[offset - 1].title}</a>}
          {offset < links.length - 1 && <a href={links[offset + 1].href}>{links[offset + 1].title} →</a>}
        </nav>}
      </main>
      {!widePreview && !!toc.length && <aside className="ds-toc">
        <h2>本页目录</h2>
        {toc.map(section => <a className="rw-nav-key" key={section.id} href={path + '#' + section.id}>{section.title}</a>)}
        <a href={repo + '/issues'}>提交反馈 ↗</a>
      </aside>}
    </div>
    <footer inert={open || undefined} className="docs-frame ds-footer">
      <span>Wild UI · Inkloom / MIT</span>
      <a href="/docs">文档</a><a href="/docs/components">组件</a>
      <a href="/docs/ai-elements">AI Elements</a>
      <a href="/#/patterns/records">预设工作台</a><a href={repo}>GitHub ↗</a>
    </footer>
  </Theme>;
}

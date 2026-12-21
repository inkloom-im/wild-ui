import { lazy, Suspense, useEffect, useLayoutEffect, useState, useSyncExternalStore, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import '../src/styles.css';
import './workbench.css';
import './site-system.css';
const DocsApp = lazy(() => import('./docs-app').then(module => ({ default: module.DocsApp })));
const Examples = lazy(() => import('./examples'));
const ProductScenes = lazy(() => import('./product-scenes'));
const Reference = lazy(() => import('./reference'));
const Studio = lazy(() => import('./studio'));
const Business = lazy(() => import('./business'));
const AiLab = lazy(() => import('./ai-lab'));
const Editing = lazy(() => import('./editing'));
const Platform=lazy(()=>import('./platform'));
const Workbench13=lazy(()=>import('./workbench13'));
const Workbench12=lazy(()=>import('./workbench12'));
const Workbench11=lazy(()=>import('./workbench11'));
const Release = lazy(()=>import('./release'));
const Playground = lazy(() => import('./playground'));
const SystemDemo = lazy(() => import('./system-demo'));
const NavigationPattern = lazy(() => import('./command-catalog').then(module => ({ default: module.NavigationPattern })));
const AIWorkbench = lazy(() => import('./ai-workbench'));
const ModelAdmin = lazy(() => import('./model-admin').then(module => ({ default: module.ModelAdmin })));
const TaskQueueDemo = lazy(() => import('./task-queue').then(module => ({ default: module.TaskQueueDemo })));
const RecordsDemo = lazy(() => import('./records').then(module => ({ default: module.RecordsDemo })));

function slugify(name: string) {
  return name.replace(/([A-Z])([A-Z][a-z])/g, '$1-$2').replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();
}

function legacyPath(hash: string) {
  if (!hash) return undefined;
  if (hash === '#/examples') return '/examples';
  if (hash === '#/patterns/api') return '/docs/components';
  if (hash.startsWith('#/patterns/api/')) return '/docs/components/' + slugify(hash.slice('#/patterns/api/'.length));
  if (hash.startsWith('#/components/')) return '/docs/components/' + hash.slice('#/components/'.length);
  if (hash === '#/patterns/ai-workbench' || hash === '#/patterns/ai-workbench/code') return '/examples/coding-agent';
  if (hash === '#/patterns/2.1') return '/examples/research-editorial';
  if (hash === '#/patterns/model-admin' || hash === '#/patterns/task-queue') return '/examples/model-operations';
  return undefined;
}

// The keyboard shortcut is available while a route chunk is still in flight.
// Keep only the intent for the current route, never the original key event.
let pendingSearch: string | undefined;
function SearchLoading() {
  useLayoutEffect(() => {
    function handle(event: KeyboardEvent) {
      if (event.defaultPrevented || event.isComposing || event.altKey || event.shiftKey ||
          !(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== 'k') return;
      event.preventDefault();
      pendingSearch = window.location.hash;
    }
    window.addEventListener('keydown', handle);
    return () => window.removeEventListener('keydown', handle);
  }, []);
  return <p className="site-loading" role="status">正在加载示例…</p>;
}

function SearchRoute({ children }: { children: ReactNode }) {
  useEffect(() => {
    if (pendingSearch === window.location.hash) {
      const command = document.querySelector<HTMLButtonElement>('[aria-keyshortcuts~="Control+K"]');
      if (command) command.click();
      else document.querySelector<HTMLInputElement>('form[role="search"] input[type="search"]')?.focus();
    }
    pendingSearch = undefined;
  }, []);
  return children;
}

function subscribeRoute(update: () => void) {
  const change = () => { pendingSearch = undefined; update(); };
  window.addEventListener('hashchange', change);
  return () => window.removeEventListener('hashchange', change);
}
const getRoute = () => window.location.hash;
function Entry() {
  const route = useSyncExternalStore(subscribeRoute, getRoute);
  const redirect = legacyPath(route);
  const [redirected, setRedirected] = useState(false);
  useEffect(() => {
    if (!redirect) { setRedirected(false); return; }
    history.replaceState(null, '', redirect);
    setRedirected(true);
  }, [redirect]);
  if (redirect && !redirected) return <p className="site-loading" role="status">正在打开页面…</p>;
  if (redirect) return <Suspense fallback={<p className="site-loading" role="status">正在加载页面…</p>}><DocsApp /></Suspense>;
  if (route === '#/patterns/product/tools' || route === '#/patterns/product/assistant' || route === '#/patterns/product/desk') {
    return <Suspense fallback={<p className="site-loading" role="status">正在加载业务样板…</p>}>
      <ProductScenes scene={route.endsWith('/assistant') ? 'assistant' : route.endsWith('/desk') ? 'desk' : 'tools'} />
    </Suspense>;
  }
  if (route === '#/patterns/api' || route.startsWith('#/patterns/api/')) {
    return <Suspense fallback={<p className="site-loading" role="status">正在加载 API…</p>}><Reference name={route.split('/')[3]}/></Suspense>;
  }
  const Lab = route === '#/patterns/2.1' ? Editing : route==='#/patterns/2.0'?Platform:/^#\/patterns\/1\.3(\/|$)/.test(route) ? Workbench13 : route === '#/patterns/1.2' ? Workbench12 : route === '#/patterns/1.1' ? Workbench11 : route === '#/patterns/v1' ? Release : route === '#/patterns/studio' ? Studio : route === '#/patterns/business' ? Business : route === '#/patterns/ai-lab' ? AiLab :
    route === '#/patterns/playground' ? Playground : null;
  if (Lab) return <Suspense fallback={<p className="site-loading" role="status">正在加载示例…</p>}><Lab/></Suspense>;
  if (route === '#/patterns/navigation') return <Suspense fallback={<SearchLoading/>}><SearchRoute><NavigationPattern /></SearchRoute></Suspense>;
  if (route === '#/patterns/ai-workbench' || route === '#/patterns/ai-workbench/code') {
    return <Suspense fallback={<p className="site-loading" role="status">正在加载工作台…</p>}><AIWorkbench codeMode={route.endsWith('/code')} /></Suspense>;
  }
  if (route === '#/patterns/model-admin' || route === '#/patterns/model-admin/virtual' || route === '#/patterns/model-admin/pagination') {
    return <Suspense fallback={<p className="site-loading" role="status">正在加载模型管理台。</p>}>
      <ModelAdmin key={route} virtual={route.endsWith('/virtual')} large={route.endsWith('/pagination')} />
    </Suspense>;
  }
  if (route === '#/patterns/task-queue') return <Suspense fallback={<p className="site-loading" role="status">正在加载后台任务队列…</p>}><TaskQueueDemo /></Suspense>;
  if (route === '#/patterns/records') return <Suspense fallback={<p className="site-loading" role="status">正在加载预设工作台…</p>}><RecordsDemo /></Suspense>;
  if (route === '#/patterns/system' || route === '#/examples') {
    return <Suspense fallback={<p className="site-loading" role="status">正在加载示例…</p>}>
      {route === '#/patterns/system' ? <SystemDemo /> : <Examples />}
    </Suspense>;
  }
  return <Suspense fallback={<SearchLoading/>}><SearchRoute><DocsApp /></SearchRoute></Suspense>;
}
createRoot(document.getElementById('root')!).render(<div className="ds-site"><Entry /></div>);

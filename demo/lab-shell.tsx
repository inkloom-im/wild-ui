import { useSiteWildness } from './site-prefs';
import type { ReactNode } from 'react';
import { LocaleProvider, Theme } from '../src';
import { LegacyNav, useLegacyTheme } from './legacy-nav';
import './system-demo.css';
import './labs.css';

export function Lab({ title, mark, en = false, appearance, children }: {
  title: string; mark: string; en?: boolean; appearance?: ReturnType<typeof useLegacyTheme>; children: ReactNode;
}) {
  const wildness = useSiteWildness();
  const defaults = useLegacyTheme();
  const [dark, choose] = appearance ?? defaults;
  return <LocaleProvider locale={en ? 'en-US' : 'zh-CN'}>
    <Theme recipe="product" className="system-page wild-lab" scheme={dark ? 'dark' : 'light'} wildness={wildness}>
      <LegacyNav en={en} dark={dark} onDark={choose}/>
      <main>
        <header className="lab-intro"><p>WILD UI / {mark}</p><h1>{title}</h1></header>
        <nav className="lab-quick-nav" aria-label={en ? 'More demos' : '更多演示'}>
          <a href="#/patterns/model-admin">{en ? 'Model admin' : '模型服务管理台'}</a>
          <a href="#/patterns/business">{en ? 'Business components' : '业务组件'}</a>
          <a href="#/patterns/studio">{en ? 'Operations' : '运营工作台'}</a>
          <a href="#/patterns/ai-lab">{en ? 'Model comparison' : '模型对比'}</a>
          <a href="#/patterns/playground">Playground</a>
        </nav>
        {children}
      </main>
    </Theme>
  </LocaleProvider>;
}

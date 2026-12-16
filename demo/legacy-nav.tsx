import { type ReactNode } from 'react';
import { Switch } from '../src';
import { useSiteTheme, saveSiteTheme } from './site-prefs';
import './legacy-nav.css';
import './legacy-layout.css';

export function useLegacyTheme() {
  const dark = useSiteTheme() === 'dark';
  function choose(next: boolean) {
    saveSiteTheme(next ? 'dark' : 'light');
  }
  return [dark, choose] as const;
}

export function LegacyNav({ en = false, dark, onDark, homeDocs = false, children }: {
  en?: boolean; dark?: boolean; onDark?: (dark: boolean) => void; homeDocs?: boolean; children?: ReactNode;
}) {
  const path = window.location.hash;
  const links = [
    { title: en ? 'Docs' : '文档', href: homeDocs ? '#/' : '/docs', label: homeDocs ? '组件文档' : undefined },
    { title: en ? 'Components' : '组件', href: '/docs/components' },
    { title: 'AI Elements', href: '/docs/ai-elements' },
    { title: en ? 'Examples' : '场景', href: '/#/examples', active: path === '#/examples' },
    { title: 'API', href: '/#/patterns/api', active: /^#\/patterns\/api(?:\/|$)/.test(path) },
  ];
  return <header className="site-mast legacy-mast">
    <div className="legacy-mast-inner">
      <a href="/#/" className="site-brand legacy-brand rw-nav-key">
        <span className="site-brand-mark" aria-hidden="true">W</span>
        <span>Wild UI<small>{en ? 'Inkloom open-source library' : 'Inkloom 开源组件库'}</small></span>
      </a>
      <nav lang={en ? 'en' : 'zh-CN'} aria-label={en ? 'Site navigation' : '站点导航'}>
        {links.map(link => <a className="rw-nav-key" key={link.href} href={link.href} aria-label={link.label}
          aria-current={link.active ? 'page' : undefined}>{link.title}</a>)}
      </nav>
      {children || onDark ? <div className="legacy-mast-actions">
        {children}
        {onDark && <Switch label={en ? 'Dark mode' : '暗色'} checked={dark ?? false}
          onChange={e => onDark(e.currentTarget.checked)} />}
      </div> : null}
    </div>
  </header>;
}

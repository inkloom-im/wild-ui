'use client';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Button } from '../button.js';
import { Slider } from '../fields.js';
import { useLocale } from '../locale.js';
import { Dashboard, type DashboardItem } from '../workflow.js';

export interface WorkspacePage { id: string; label: string; content: ReactNode }
export function AppLayout({ title, pages }: { title: string; pages: readonly WorkspacePage[] }) {
  const en = useLocale() === 'en-US';
  const [expanded, toggle] = useState(true);
  const [tabs, setTabs] = useState([pages[0]?.id]);
  const [id, select] = useState(pages[0]?.id);
  const buttons = useRef(new Map<string, HTMLButtonElement>());
  const current = pages.find(page => page.id === id) ?? pages[0];
  if (!current) return null;
  const opened = [...new Set([...tabs, current.id])].filter(key => pages.some(page => page.id === key));
  return <div className="rw-app-layout" data-nav={expanded}>
    <div className="rw-pro-row">
      <Button size="sm" variant="secondary" aria-expanded={expanded} onClick={() => toggle(!expanded)}>
        ☰ {en ? 'Menu' : '菜单'}</Button>
      <nav aria-label={en ? 'Breadcrumb' : '当前位置'}>{title} / <strong>{current.label}</strong></nav>
    </div>
    {expanded && <nav className="rw-app-menu" aria-label={title}>{pages.map(page =>
      <Button variant={current.id === page.id ? 'primary' : 'quiet'} key={page.id}
        aria-current={current.id === page.id ? 'page' : undefined}
        onClick={() => { select(page.id); setTabs([...new Set([...opened,page.id])]); }}>{page.label}</Button>)}</nav>}
    <div className="rw-pro-stack">
      <div role="group" aria-label={en ? 'Open pages' : '已打开页面'} className="rw-pro-row">
        {opened.map((key,i) => {
          const page = pages.find(p => p.id === key)!;
          return <span key={key}>
            <Button ref={el => { if (el) buttons.current.set(key,el); else buttons.current.delete(key); }}
              size="sm" variant="secondary" aria-pressed={key === current.id} onClick={() => select(key)}>{page.label}</Button>
            {opened.length > 1 && <Button size="sm" variant="quiet" aria-label={(en ? 'Close ' : '关闭') + page.label}
              onClick={() => {
                setTabs(opened.filter(k => k !== key));
                const next = current.id === key ? opened[i-1] ?? opened[i+1] : current.id;
                select(next);
                buttons.current.get(next)?.focus();
              }}>×</Button>}
          </span>;
        })}
      </div>
      {pages.filter(p => opened.includes(p.id)).map(page =>
        <section key={page.id} aria-label={page.label} hidden={page.id !== current.id}>{page.content}</section>)}
    </div>
  </div>;
}

type Layout = { id: string; wide?: boolean; height?: number };
export function DashboardPro({ widgets, storageKey, heading }: {
  widgets: readonly DashboardItem[]; storageKey: string; heading?: ReactNode;
}) {
  const en = useLocale() === 'en-US';
  const [editing, edit] = useState(false);
  const [failed, warn] = useState(false);
  const [layout, set] = useState<Layout[]>([]);
  useEffect(() => {
    set([]);
    warn(false);
    try {
      const saved: Layout[] = JSON.parse(localStorage.getItem(storageKey) || '[]');
      if (Array.isArray(saved) && saved.every(x => typeof x?.id === 'string' &&
        (x.wide === undefined || typeof x.wide === 'boolean') &&
        (x.height === undefined || (Number.isInteger(x.height) && x.height >= 96 && x.height <= 480))) &&
        new Set(saved.map(x => x.id)).size === saved.length) set(saved);
    } catch { /* Use initial layout. */ }
  }, [storageKey]);
  const order = [...layout.filter(x => widgets.some(w => w.id === x.id)),
    ...widgets.filter(w => !layout.some(x => x.id === w.id)).map(({ id, wide }): Layout => ({ id, wide }))];
  function change(next: Layout[]) {
    set(next);
    try { localStorage.setItem(storageKey,JSON.stringify(next)); warn(false); }
    catch { warn(true); }
  }
  return <div className="rw-pro-stack">
    <div className="rw-pro-row rw-layout-tools">
      {heading}
      <Button variant={editing ? 'primary' : 'secondary'} size="sm" aria-expanded={editing} onClick={() => edit(!editing)}>
        {editing ? en ? 'Done' : '完成' : en ? 'Edit layout' : '编辑布局'}
      </Button>
      {editing && <Button variant="quiet" size="sm" onClick={() => change([])}>{en ? 'Reset layout' : '重置布局'}</Button>}
    </div>
    <Dashboard editable={editing} items={order.map(({ id, wide, height }) => {
      const widget = widgets.find(w => w.id === id)!;
      const size = height ? height + ' px' : en ? 'Auto' : '自适应';
      return { id, title: widget.title, wide, content: <>
        {editing && <Slider label={(en ? 'Height · ' : '高度 · ') + size}
          aria-label={widget.title + (en ? ' height' : '高度')} aria-valuetext={size}
          min={80} max={480} step={16} value={height ?? 80}
          onChange={e => change(order.map(item => item.id === id
            ? { ...item, height: e.target.valueAsNumber === 80 ? undefined : e.target.valueAsNumber } : item))}/>}
        <div className="rw-widget" style={{ height }} tabIndex={height ? 0 : undefined}>{widget.content}</div>
      </> };
    })} onChange={items => change(items.map(({ id, wide }) => ({ id, wide, height: order.find(x => x.id === id)?.height })))}/>
    {failed && <small role="alert">{en ? 'Layout not saved' : '布局未保存'}</small>}
  </div>;
}

export interface KanbanTask { id: string; title: string; status: string; body?: ReactNode }
export function Kanban({ tasks, columns, onChange }: {
  tasks: readonly KanbanTask[]; columns: readonly string[]; onChange: (tasks: KanbanTask[]) => void;
}) {
  const drag = useRef<string | undefined>(undefined);
  function move(id: string, status: string) {
    onChange(tasks.map(task => task.id === id ? { ...task, status } : task));
  }
  return <div className="rw-kanban">{columns.map(status => {
    const items = tasks.filter(task => task.status === status);
    return <section key={status} aria-label={status} onDragOver={e => { if (drag.current) e.preventDefault(); }}
      onDrop={e => { e.preventDefault(); if (drag.current) move(drag.current,status); drag.current = undefined; }}>
      <h3>{status} · {items.length}</h3>
      {items.map(item => <article draggable key={item.id}
        onDragStart={e => { e.dataTransfer.setData('text/plain',item.id); drag.current = item.id; }}
        onDragEnd={() => { drag.current = undefined; }}>
        <strong>{item.title}</strong>{item.body}
        <select aria-label={item.title} value={status} className="rw-input" onChange={e => move(item.id,e.target.value)}>
          {columns.map(name => <option key={name}>{name}</option>)}
        </select>
      </article>)}
    </section>;
  })}</div>;
}

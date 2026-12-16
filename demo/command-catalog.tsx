import { useSiteWildness } from './site-prefs';
import { LegacyNav, useLegacyTheme } from './legacy-nav';
import { Badge, Button, Theme } from '../src';
import { SidebarExample } from './sidebar-catalog';
import type { Spec } from './catalog';

export function NavigationPattern() {
  const wildness = useSiteWildness();
  const [dark, setDark] = useLegacyTheme();
  return <Theme recipe="product" className="navigation-page" scheme={dark ? 'dark' : 'light'} wildness={wildness}>
    <LegacyNav dark={dark} onDark={setDark}/>
    <main className="navigation-pattern">
    <header><Badge>工作区 · 导航</Badge><h1>导航工作台</h1><p>侧栏与命令面板操作同一组页面。搜索 “jobs” 或 “任务”，直接打开后台队列。</p></header>
    <SidebarExample command />
  </main></Theme>;
}

export const commandCatalog: readonly Spec[] = [{
  id:'command',name:'Command',title:'命令面板',category:'导航',
  summary:'用同一入口搜索操作、打开页面。支持中英文关键词、不可用项目和键盘选择。',
  keyboard:'Ctrl 或 ⌘ + K 打开；方向键选择；Enter 执行；Escape 关闭。',
  controls:[],
  api:[['items','readonly CommandItem[]','标签、描述、检索词与禁用状态。'],['onSelect','(item) => void','由应用决定导航还是执行操作。'],['shortcut','boolean','启用 Ctrl / ⌘ + K；默认关闭。']],
  preview:()=> <><SidebarExample command /><p><Button variant="quiet" onClick={()=>{window.location.hash='/patterns/navigation';}}>打开完整导航场景 ↗</Button></p></>,
  setup:()=> 'const items = [{ id: "jobs", label: "后台任务", keywords: ["jobs", "队列"] }];',
  code:()=> '<Command label="工作区命令" items={items}\n  onSelect={item => console.info("已选择：", item.label)} shortcut />',
}];

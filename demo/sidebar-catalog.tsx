import './sidebar-specimen.css';
import { useState } from 'react';
import { Badge, Command, Sidebar, type SidebarGroup } from '../src';
import type { Spec } from './catalog';

const groups: SidebarGroup[] = [
  {label:'工作区',items:[{href:'#overview',label:'概览',icon:'▦'},{href:'#jobs',label:'后台任务',icon:'▤'}]},
  {label:'管理',items:[{href:'#settings',label:'工作区设置',icon:'⚙'}]},
];
const panels: Record<string, {title:string; value:string; detail:string}> = {
  '#overview': {title:'今日概览',value:'08',detail:'今天新增的工作记录'},
  '#jobs': {title:'后台任务队列',value:'03',detail:'等待处理的导出任务'},
  '#settings': {title:'工作区设置',value:'02',detail:'已启用的通知渠道'},
};

const commands = [
  ...groups.flatMap(group=>group.items.map(item=>({id:item.href,label:item.label,description:panels[item.href].detail,keywords:item.href==='#jobs' ? ['jobs','队列'] : [item.href.slice(1)]}))),
  {id:'#archive',label:'归档任务',description:'演示环境不可用',disabled:true},
];

export function SidebarExample({command = false}: {command?: boolean}) {
  const [active, setActive] = useState('#overview');
  const panel = panels[active];
  return <div className="navigation-specimen">
    {command && <div className="navigation-specimen-tools">
      <Command label="工作区命令" items={commands} onSelect={item=>setActive(item.id)} shortcut />
    </div>}
    <Sidebar label="工作区导航" groups={groups} activeHref={active}
      onNavigate={(item, event) => { event.preventDefault(); setActive(item.href); }} />
    <section className="navigation-specimen-page" aria-label="工作区面板">
      <Badge>本地示例</Badge>
      <h2>{panel.title}</h2>
      <output aria-label={panel.detail}>{panel.value}</output>
      <p>{panel.detail}</p>
    </section>
  </div>;
}

export const sidebarCatalog: readonly Spec[] = [{
  id:'sidebar',name:'Sidebar',title:'工作区侧栏',category:'导航',
  summary:'同一套分组链接在宽屏是可收起侧栏，在移动端变成带焦点管理的抽屉。',
  keyboard:'Tab 浏览链接；Enter 打开。移动端按 Escape 关闭并回到触发按钮。',
  controls:[],
  api:[['groups','readonly SidebarGroup[]','每组提供标题；链接可带可选图标。'],['activeHref','string','匹配后呈现当前页，并设置 aria-current。'],['collapsed / onCollapsedChange','boolean / callback','可受控；默认用 defaultCollapsed。'],['onNavigate','(item, event) => void','可用应用自己的路由，默认保留链接行为。']],
  preview:()=> <SidebarExample />,
  setup:()=> 'const groups = [{ label: "工作区", items: [{ href: "/jobs", label: "后台任务", icon: "▤" }] }];',
  code:()=> '<Sidebar label="工作区导航" groups={groups} activeHref="/jobs" />',
}];

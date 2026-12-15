import { useState } from 'react';
import { Accordion, Button, RadioGroup, Tabs, TextField } from '../src';
import type { Spec } from './catalog';

const channels = [{value:'email', label:'电子邮件', description:'适合每日汇总。'}, {value:'inbox', label:'站内通知', description:'接收账号与任务变更。'}, {value:'sms', label:'短信', disabled:true}];
function SettingsExample(){
  const [saved, setSaved] = useState('');
  return <form onSubmit={event => {
    event.preventDefault();
    const f = new FormData(event.currentTarget);
    setSaved('已保存（本地演示）：' + f.get('displayName') + ' · ' + (f.get('channel') === 'inbox' ? '站内通知' : '电子邮件'));
  }}>
    <Tabs label="账号设置" items={[
      {value:'profile',label:'个人资料',content:<TextField name="displayName" label="显示名称" defaultValue="Rex" required />},
      {value:'alerts',label:'通知偏好',content:<>
        <RadioGroup name="channel" label="接收渠道" defaultValue="email" options={channels} required />
        <Accordion items={[{value:'policy', label:'通知策略说明', content:<p>你可以随时更改接收渠道。账号安全提醒不受这个设置影响。</p>}]} />
      </>},
    ]} />
    <Button type="submit">保存设置</Button>
    {saved && <p role="status">{saved}</p>}
  </form>;
}
export const settingsCatalog: readonly Spec[] = [
  {id:'radio-group',name:'RadioGroup',title:'单选组',category:'表单',summary:'带说明、禁用项与校验状态，可直接提交为表单值。',keyboard:'Tab 进入；方向键切换可用选项。',
    controls:['disabled','invalid'],api:[['options','RadioOption[]','每一项支持可选说明和禁用。'],['name / required','string / boolean','保留原生表单语义。']],
    preview:(s, report)=><RadioGroup name="channel" label="接收渠道" options={channels} defaultValue="email" disabled={s.disabled} error={s.invalid ? '请确认接收渠道。' : undefined} onValueChange={report} />,
    setup:()=> 'const channels = ' + JSON.stringify(channels, null, 2) + ';',
    code:s=> `<RadioGroup name="channel" label="接收渠道" options={channels} defaultValue="email"${s.disabled ? ' disabled' : ''}${s.invalid ? ' error="请确认接收渠道。"' : ''} />`},
  {id:'tabs',name:'Tabs',title:'标签页',category:'导航',summary:'分隔同一页面的内容，不是只切换一个短选项；切换不丢失已填写内容。',keyboard:'方向键移动；Enter 或空格激活；Tab 进入面板。',
    controls:[],api:[['items','NavigationItem[]','每个标签与对应面板。'],['value / orientation','string','受控值及横向或纵向布局。']],
    preview:()=> <SettingsExample />,
    extraImports:['RadioGroup','TextField'],
    setup:()=> 'const channels = ' + JSON.stringify(channels, null, 2) + ';',
    code:()=> `<Tabs label="账号设置" items={[
      { value: 'profile', label: '个人资料', content: <TextField label="显示名称" defaultValue="Rex" /> },
      { value: 'alerts', label: '通知偏好', content: <RadioGroup name="channel" label="接收渠道" options={channels} defaultValue="email" /> },
    ]} />`},
  {id:'accordion',name:'Accordion',title:'手风琴',category:'导航',summary:'折叠说明、FAQ 或长表单段落，支持单开、多开和禁用项。',keyboard:'Tab 切换标题；Enter 或空格展开、收起。',
    controls:['disabled'],api:[['multiple','boolean','允许同时展开多个区域。'],['value / defaultValue','string[]','受控或默认展开项。']],
    preview:s=><Accordion multiple items={[{value:'default',label:'默认规则',content:<><p>编辑后只影响新提交的任务。</p><ul><li>超时上限：10 分钟</li><li>失败重试：最多 2 次</li></ul></>,disabled:s.disabled},{value:'audit',label:'审计记录',content:<><p>保存时保留上一次配置与变更时间。</p><p><strong>最近一次示例：</strong>14:32 · 重试上限由 1 次改为 2 次。</p></>,disabled:s.disabled}]} />,
    code:s=> `<Accordion multiple items={[
      { value: 'default', label: '默认规则', content: <p>编辑后只影响新提交的任务。</p>${s.disabled ? ', disabled: true' : ''} },
      { value: 'audit', label: '审计记录', content: <p>保存时保留上一次配置与变更时间。</p>${s.disabled ? ', disabled: true' : ''} },
    ]} />`},
];

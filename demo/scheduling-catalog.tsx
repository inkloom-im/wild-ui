import {useState} from 'react';
import {Button,Calendar,DatePicker,DateRangePicker,type DateRangeValue} from '../src';
import type {Spec} from './catalog';

const schedule={defaultMonth:'2026-12-01',min:'2026-12-12',max:'2027-01-20',isDateDisabled:(day:string)=>day==='2026-12-15'};
function CalendarPreview(){
  const [day,setDay]=useState('2026-12-14');
  return <div className="rw-plan-demo"><Calendar {...schedule} value={day} onValueChange={setDay}/>
    <div role="status">已选日期：{day}（15 日停排）</div></div>;
}
function PickerPreview(){
  const [day,setDay]=useState<string|null>(null);
  const [report,setReport]=useState('尚未保存');
  return <form className="rw-plan-demo" onSubmit={event=>{
    event.preventDefault();
    const value=new FormData(event.currentTarget).get('deliveryDay');
    setReport(value?'已保存交付日：'+value:'尚未选择交付日');
  }}>
    <DatePicker {...schedule} label="稿件交付日" name="deliveryDay" clearable value={day} onValueChange={setDay}/>
    <Button type="submit">保存排期</Button>
    <div role="status">{report}</div>
  </form>;
}
function RangePreview() {
  const [value, setValue] = useState<DateRangeValue | null>(null);
  return <div className="rw-plan-demo">
    <DateRangePicker label="部署时间" value={value} onValueChange={setValue} timeZone="Asia/Shanghai"/>
    <span role="status">{value ? value.start.replace('T', ' ') + ' 至 ' + value.end.replace('T', ' ') : '不限部署时间'}</span>
  </div>;
}
export const schedulingCatalog: readonly Spec[]=[
  {id:'date-range-picker',name:'DateRangePicker',title:'日期范围选择器',category:'表单',
    extraImports:['type DateRangeValue'],
    summary:'快捷范围、手动录入和双月日历共用一份草稿。应用后生效，起止分钟均包含在内。近 7 天包含今天和之前 6 个自然日。',
    keyboard:'方向键移动日期，PageUp 和 PageDown 翻月，Enter 选择日期或校验输入，Esc 取消。',controls:[],
    preview:()=> <RangePreview/>,
    api:[
      ['value / onValueChange','DateRangeValue | null / function','start 和 end 为 YYYY-MM-DDTHH:mm，preset 记录快捷项。清除时返回 null。'],
      ['label / timeZone','string / string','日期范围名称及 IANA 时区。默认使用浏览器时区，结果按标注时区的本地分钟表示。'],
      ['now / disabled','Date / boolean','可固定快捷项的参考时刻或禁用入口。'],
    ],
    code:()=>'<DeploymentRange />',
    setup:()=> 'import { useState } from "react";\nfunction DeploymentRange() {\n  const [value, setValue] = useState<DateRangeValue | null>(null);\n  return <DateRangePicker label="部署时间" value={value} onValueChange={setValue} timeZone="Asia/Shanghai" />;\n}'},
  {id:'calendar',name:'Calendar',title:'日历',category:'表单',summary:'选择稿件可排日期；支持跨月、可选范围和单日排除。使用不带时区的日期值。',
    keyboard:'方向键移动，PageUp/PageDown 翻月，Home/End 到周首尾，Enter 确认。',controls:[],preview:()=> <CalendarPreview/>,
    api:[['value / onValueChange','YYYY-MM-DD / (date) => void','业务保存日期。'],['min / max / isDateDisabled','string / string / (date) => boolean','日期范围和停排判定。']],
    code:()=>'<Schedule />',setup:()=> 'import { useState } from "react";\nfunction Schedule() {\n  const [date, setDate] = useState("2026-12-14");\n  return <Calendar value={date} min="2026-12-12" onValueChange={setDate} />;\n}'},
  {id:'date-picker',name:'DatePicker',title:'日期选择',category:'表单',summary:'贴在表单里的主题日历；选中后关闭，支持清空并随表单提交。',
    keyboard:'Enter 打开，方向键在日历中移动，Escape 不更改日期并返回入口。',controls:[],preview:()=> <PickerPreview/>,
    api:[['label / value / onValueChange','string / string | null / (date) => void','可访问名称与受控日期。'],['name / clearable','string / boolean','表单字段和清空操作。']],
    code:()=>'<DeliveryDate />',
    setup:()=> 'import { useState } from "react";\nfunction DeliveryDate() {\n  const [date, setDate] = useState<string | null>(null);\n  return <DatePicker label="稿件交付日" value={date} onValueChange={setDate} name="delivery" clearable />;\n}'},
];

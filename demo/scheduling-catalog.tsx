import {useState} from 'react';
import {Button,Calendar,DatePicker} from '../src';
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
export const schedulingCatalog: readonly Spec[]=[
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

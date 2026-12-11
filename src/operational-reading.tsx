import {useId,type ReactNode} from 'react';
import {Button} from './button.js';
import {Marker} from './content-primitives.js';

export interface BubbleProps {
  author:string; children:ReactNode; align?:'start'|'end'; time?:string; dateTime?:string;
  status?:string; actions?:ReactNode;
}
export function Bubble({author,children,align='start',time,dateTime,status,actions}:BubbleProps){
  return <article className="rw-bubble" aria-label={author} data-align={align}>
    <header><strong>{author}</strong>{time&&<time dateTime={dateTime}>{time}</time>}</header>
    <div className="rw-bubble-copy">{children}</div>
    {(status||actions)&&<footer><span role="status">{status}</span>{actions}</footer>}
  </article>;
}

export interface MessageNoticeProps {
  title:string; children:ReactNode; tone?:'neutral'|'success'|'warning'|'danger';
  metadata?:ReactNode; actions?:ReactNode; onDismiss?:()=>void; dismissLabel?:string;
}
export function MessageNotice({title,children,tone='neutral',metadata,actions,onDismiss,dismissLabel='收起通知'}:MessageNoticeProps){
  return <article aria-label={title} data-tone={tone} className="rw-message-notice">
    <header><strong>{title}</strong>{onDismiss&&<Button size="sm" variant="quiet" aria-label={dismissLabel} onClick={onDismiss}>×</Button>}</header>
    <div>{children}</div>{metadata&&<small>{metadata}</small>}{actions&&<footer>{actions}</footer>}
  </article>;
}

export type ChartDatum={id:string;label:string;value:number};
export interface ChartProps {
  label:string; data:readonly ChartDatum[]; unit?:string; empty?:ReactNode;
  formatValue?:(value:number)=>string;
}
export function Chart({label,data,unit='',empty='暂无数据',formatValue=value=>String(value)}:ChartProps){
  const title=useId();
  const valid=data.filter(row=>Number.isFinite(row.value)&&row.value>=0);
  const maximum=valid.reduce((max,row)=>Math.max(max,row.value),0);
  return <figure className="rw-chart" aria-labelledby={title}><figcaption id={title}>{label}</figcaption>
    {valid.length===0?<p role="status">{empty}</p>:<ul aria-label={label}>
      {valid.map(row=><li key={row.id}><span>{row.label}</span>
        <span aria-hidden="true" className="rw-chart-track"><span style={{inlineSize:(maximum?row.value/maximum*100:0)+'%'}}/></span>
        <span>{formatValue(row.value)}{unit&&' '+unit}</span>
      </li>)}
    </ul>}
  </figure>;
}

export type TraceSpan={id:string;label:string;start:number;duration:number;status:'ok'|'error'|'pending';details?:ReactNode;children?:readonly TraceSpan[]};
export interface TraceProps { label:string; spans:readonly TraceSpan[]; empty?:ReactNode; unit?:string; }
const state={ok:['成功','success'],error:['失败','danger'],pending:['等待','neutral']} as const;
function SpanTree({spans,total,unit}:{spans:readonly TraceSpan[];total:number;unit:string}){
  return <ol className="rw-trace-tree">{spans.map(span=>{
    const start=Number.isFinite(span.start)?Math.max(0,span.start):0;
    const duration=Number.isFinite(span.duration)?Math.max(0,span.duration):0;
    return <li key={span.id}><details>
      <summary><strong>{span.label}</strong><Marker tone={state[span.status][1]}>{state[span.status][0]}</Marker>
      <span>{duration} {unit}</span></summary>
      <div className="rw-trace-detail">
        <p>偏移 {start} {unit} · 持续 {duration} {unit}</p>
        <div aria-hidden="true" className="rw-chart-track"><span style={{insetInlineStart:Math.min(100,start/total*100)+'%',inlineSize:Math.min(100,duration/total*100)+'%'}}/></div>
        {span.details}{span.children?.length?<SpanTree spans={span.children} total={total} unit={unit}/>:null}
      </div>
    </details></li>;
  })}</ol>;
}
const traceEnd=(spans:readonly TraceSpan[]):number=>spans.reduce((end,span)=>Math.max(end,
  (Number.isFinite(span.start)?Math.max(0,span.start):0)+(Number.isFinite(span.duration)?Math.max(0,span.duration):0),traceEnd(span.children??[])),1);
export function Trace({label,spans,empty='暂无记录',unit='ms'}:TraceProps){
  return <section aria-label={label} className="rw-trace">{spans.length?<SpanTree spans={spans} total={traceEnd(spans)} unit={unit}/>:<p role="status">{empty}</p>}</section>;
}

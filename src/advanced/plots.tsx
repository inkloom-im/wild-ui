'use client';
import { InteractivePlot,type MetricProps } from '../suite/plot.js';
import { useRef, useState, type ReactNode } from 'react';
import { Button } from '../button.js';
import { useLocale } from '../locale.js';
import { downloadCsv, tableCsv } from '../table-csv.js';

export type PlotKind='donut'|'radar'|'scatter'|'heatmap'|'funnel'|'gauge'|'dual';
export type PlotPoint={label:string;value:number;secondary?:number;x?:number;alert?:boolean};
const colors=['--rw-focus','--rw-info','--rw-success','--rw-warning','--rw-muted','--rw-ink'];
function polar(i:number,n:number,r:number){
  const a=2*Math.PI*i/n;
  return [210+Math.sin(a)*r,116-Math.cos(a)*r];
}
/** Interactive SVG charts. Values are nonnegative; gauge uses the first visible point. */
export type AnalyticsChartProps={
  kind:PlotKind; data:readonly PlotPoint[]; label:string; selected?:string;
  onSelect?:(point:PlotPoint)=>void; tooltip?:(point:PlotPoint)=>ReactNode;legend?:(point:PlotPoint)=>ReactNode;
  max?:number;exportable?:boolean;
};
/** Explore a basic series or a shared interactive metric specification. */
export function AnalyticsChart(props:AnalyticsChartProps|MetricProps){
  return 'spec' in props?<InteractivePlot {...props}/>:<BasicPlot {...props}/>;
}
function BasicPlot({kind,data,label,onSelect,selected,tooltip,legend,max,exportable}:AnalyticsChartProps){
  const en=useLocale()==='en-US', svg=useRef<SVGSVGElement>(null);
  const [hover,set]=useState<string>();
  const points=data.filter(p=>Number.isFinite(p.value)&&p.value>=0&&Number.isFinite(p.x??0)&&Number.isFinite(p.secondary??0));
  const active=points.find(p=>p.label===(hover??selected))??points[0];
  const n=points.length, total=points.reduce((s,p)=>s+p.value,0);
  const limit=Math.max(1,max??0,...points.map(p=>p.value)), second=Math.max(1,...points.map(p=>p.secondary??0));
  const x=(i:number)=>48+320*(i+.5)/n;
  const cols=Math.ceil(Math.sqrt(n*2)), side=Math.min(348/cols,184/Math.ceil(n/cols));
  const xs=points.map((p,i)=>p.x??i), low=Math.min(...xs), range=Math.max(...xs)-low||1;
  function download(){
    if(!svg.current)return;
    const clone=svg.current.cloneNode(true) as SVGSVGElement;
    const style=getComputedStyle(svg.current);
    for(const key of [...colors,'--rw-paper','--rw-danger','--rw-grid'])clone.style.setProperty(key,style.getPropertyValue(key));
    clone.style.color=style.color;
    const link=document.createElement('a');
    link.href=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(clone)],{type:'image/svg+xml'}));
    link.download=label+'.svg';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000);
  }
  let offset=0;
  const axes=kind==='dual'||kind==='scatter';
  const shown=kind==='gauge'?points.slice(0,1):points;
  if(!n)return <p role="status">{en?'No data':'暂无数据'}</p>;
  return <figure className="rw-analytics-plot">
    <figcaption><strong>{label}</strong> · <span role="status">{tooltip?.(active)??active.label+' '+active.value}</span></figcaption>
    <svg ref={svg} viewBox="0 0 420 240" role="img" aria-label={label} fill="currentColor" fontSize="12">
      <rect width="420" height="240" fill="var(--rw-paper)"/>
      {axes && [0,.5,1].map(t=><g key={t}>
        <path d={'M44 '+(208-t*176)+'h328'} stroke="var(--rw-grid)"/>
        <text x="40" textAnchor="end" y={212-t*176}>{+(limit*t).toFixed(2)}</text>
        {kind==='dual' && <text x="376" y={212-t*176}>{+(second*t).toFixed(2)}</text>}
      </g>)}
      {axes&&<><text x="44" y="228">{kind==='scatter'?low:points[0].label}</text>
        <text x="372" y="228" textAnchor="end">{kind==='scatter'?Math.max(...xs):points[n-1].label}</text></>}
      {kind==='radar'&&<>
        {[26,52,78].map(r=><polygon key={r} points={points.map((_,i)=>polar(i,n,r).join(',')).join(' ')} stroke="var(--rw-grid)" fill="none"/>)}
        <polygon points={points.map((p,i)=>polar(i,n,78*p.value/limit).join(',')).join(' ')} fill="var(--rw-focus)" fillOpacity=".15" stroke="var(--rw-focus)" strokeWidth="2"/>
      </>}
      {kind==='gauge'&&<path d="M80 176a130 130 0 0 1 260 0" fill="none" stroke="var(--rw-grid)" strokeWidth="24"/>}
      {shown.map((p,i)=>{
        const fraction=p.value/limit, portion=p.value/(total||1), start=offset;
        offset+=portion;
        const [cx,cy]=polar(i,n,78*fraction), [tx,ty]=polar(i,n,99);
        const w=320*fraction, h=184/n, next=320*(points[i+1]?.value??p.value)/limit;
        const color='var('+(p.alert?'--rw-danger':colors[kind==='dual'?0:i%colors.length])+')';
        return <g key={i} fill={color} onPointerEnter={()=>set(p.label)} onPointerLeave={()=>set(undefined)}
          onClick={()=>onSelect?.(p)} style={{cursor:onSelect?'pointer':'default'}}>
          <title>{p.label+' · '+p.value}</title>
          {kind==='donut'?<circle cx="210" cy="116" r="78" transform="rotate(-90 210 116)" pathLength="1" fill="none"
            stroke={color} strokeWidth={active===p?38:30} strokeDasharray={portion+' '+(1-portion)} strokeDashoffset={-start}/>:
          kind==='gauge'?<path d="M80 176a130 130 0 0 1 260 0" pathLength="1" fill="none" strokeWidth="24" stroke={color} strokeDasharray={fraction+' 1'}/>:
          kind==='radar'?<><circle cx={cx} cy={cy} r={active===p?7:4}/><text x={tx} y={ty+4} textAnchor="middle">{p.label}</text></>:
          kind==='scatter'?<circle cx={48+320*(xs[i]-low)/range} cy={208-176*fraction} r={active===p?9:6}/>:
          kind==='heatmap'?<rect x={36+side*(i%cols)} y={24+side*Math.floor(i/cols)} width={side*.94} height={side*.94}
            fill="var(--rw-focus)" fillOpacity={.1+.9*fraction} stroke={active===p?'currentColor':'none'}/>:
          kind==='funnel'?<polygon transform={'translate(210 '+(26+h*i)+')'} points={[-w/2,0,w/2,0,next/2,h-2,-next/2,h-2].join(' ')}/>:
          <rect x={x(i)-104/n} width={208/n} y={208-176*fraction} height={176*fraction} opacity={p===active?1:.78}/>}
          {p.alert && <text x={kind==='dual'?x(i):14} y={kind==='dual'?200-176*fraction:16+i*14} textAnchor="middle" fontWeight="bold">!</text>}
        </g>;
      })}
      {kind==='dual' && <polyline fill="none" stroke="var(--rw-info)" strokeWidth="3" pointerEvents="none"
        points={points.map((p,i)=>x(i)+','+(208-176*(p.secondary??0)/second)).join(' ')}/>}
      {(kind==='donut'||kind==='gauge')&&<text x="210" y={kind==='donut'?124:158} textAnchor="middle" fontSize="24">{kind==='donut'?total:points[0].value+' / '+limit}</text>}
    </svg>
    <div className="rw-pro-row">{shown.map((p,i)=><Button key={i} size="sm" variant="quiet"
      aria-pressed={p.label===selected} onFocus={()=>set(p.label)} onBlur={()=>set(undefined)}
      onClick={()=>{set(p.label);onSelect?.(p);}}>{p.alert?'! ':''}{legend?.(p)??p.label+' · '+p.value}</Button>)}</div>
    {exportable&&<div className="rw-pro-row">
      <Button size="sm" variant="outline" onClick={download}>{en?'Export SVG':'导出 SVG'}</Button>
      <Button size="sm" variant="outline" onClick={()=>downloadCsv(tableCsv(shown,[
        {id:'label',header:'Label',value:p=>p.label},{id:'value',header:'Value',value:p=>p.value},
        {id:'x',header:'X',value:p=>p.x??''},{id:'secondary',header:'Secondary',value:p=>p.secondary??''}
      ]),label+'.csv')}>{en?'Export CSV':'导出 CSV'}</Button>
    </div>}
  </figure>;
}

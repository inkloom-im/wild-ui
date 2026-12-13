'use client';
import {useState,type ReactNode} from 'react';

/** Two panes with a keyboard and pointer divider. Narrow containers stack both panes. */
export function SplitWorkspace({first,second,label}:{first:ReactNode;second:ReactNode;label:string}){
  const [size,resize]=useState(50);
  const clamp=(x:number)=>resize(Math.max(22,Math.min(78,Math.round(x))));
  return <div className="rw-split-panes"><div style={{gridTemplateColumns:'minmax(0,'+size+'fr) 24px minmax(0,'+(100-size)+'fr)'}}>
    <div>{first}</div>
    <div role="separator" aria-orientation="vertical" aria-label={label} aria-valuemin={22} aria-valuemax={78}
      aria-valuenow={size} tabIndex={0} onPointerDown={e=>e.currentTarget.setPointerCapture(e.pointerId)}
      onPointerMove={e=>{
        if(!e.currentTarget.hasPointerCapture(e.pointerId))return;
        const box=e.currentTarget.parentElement!.getBoundingClientRect();
        clamp(100*(e.clientX-box.left-12)/(box.width-24));
      }}
      onKeyDown={e=>{
        if(!['Home','End','ArrowLeft','ArrowRight'].includes(e.key))return;
        e.preventDefault();clamp(e.key==='Home'?22:e.key==='End'?78:size+(e.key==='ArrowRight'?2:-2));
      }}/>
    <div>{second}</div>
  </div></div>;
}

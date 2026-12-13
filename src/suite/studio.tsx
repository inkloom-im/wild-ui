'use client';
import {useEffect,useId,useRef,useState} from 'react';
import {Button} from '../button.js';
import {Input} from '../input.js';
import {Textarea} from '../textarea.js';
import {Slider} from '../fields.js';
import {useLocale} from '../locale.js';
import {ToolInspector,RunHistory,type RunNode} from '../advanced/agent.js';
import {DiffView} from '../diff-view.js';

export type FlowNode={id:string;title:string;x:number;y:number;after:string[];
  kind:'step'|'condition'|'approval'|'loop';input:string;repeat?:number;when?:boolean};
export type FlowResult={text:string;condition?:boolean};
type Snapshot={node:FlowNode;state:'queued'|'running'|'success'|'cancelled'|'error';output?:FlowResult;error?:string;elapsed?:number};
/** Topological execution layers. Repetition is bounded inside one node. */
export function flowLayers(nodes:FlowNode[]){
  if(!Array.isArray(nodes)||nodes.length>100)throw Error('Node limit');
  const ids=new Set<string>();
  for(const n of nodes){
    if(!n||typeof n.id!=='string'||!n.id||ids.has(n.id)||typeof n.title!=='string'||typeof n.input!=='string'||
      !Number.isFinite(n.x)||!Number.isFinite(n.y)||Math.abs(n.x)>20000||Math.abs(n.y)>20000||
      !Array.isArray(n.after)||new Set(n.after).size!==n.after.length||!['step','condition','approval','loop'].includes(n.kind)||
      n.repeat!==undefined&&(!Number.isInteger(n.repeat)||n.repeat<1||n.repeat>20)||n.when!==undefined&&typeof n.when!=='boolean')throw Error('Node');
    ids.add(n.id);
  }
  const done=new Set<string>(),levels:FlowNode[][]=[];
  while(done.size<nodes.length){
    const level=nodes.filter(n=>!done.has(n.id)&&n.after.every(k=>done.has(k)));
    if(!level.length)throw Error('Missing node or cycle');
    level.forEach(n=>done.add(n.id));levels.push(level);
  }
  return levels;
}
const format=(nodes:FlowNode[])=>JSON.stringify(nodes,null,2);
/** Pan, zoom, wire, inspect and replay DAGs. Approval opens a gate and never invokes the executor by itself. */
export function AgentStudio({initial,execute}:{initial:FlowNode[];
  execute:(node:FlowNode,previous:FlowResult[],signal:AbortSignal,iteration:number)=>Promise<FlowResult>
}){
  const en=useLocale()==='en-US',marker=useId().replace(/:/g,'');
  const [nodes,set]=useState(()=>{flowLayers(initial);return initial;});
  const [id,select]=useState(initial[0]?.id),[zoom,scale]=useState(1),[pan,shift]=useState([24,24]);
  const [mode,status]=useState<'idle'|'running'|'paused'|'approval'>('idle');
  const [notice,say]=useState(''),[source,edit]=useState(()=>format(initial));
  const [states,paint]=useState<Snapshot[]>([]),[events,record]=useState<{label:string;value:Snapshot[]}[]>([]);
  const [baseline,save]=useState(()=>format(initial));
  const [approvals,ask]=useState<string[]>([]);
  const paused=useRef(false),cancel=useRef<AbortController|null>(null);
  const permits=useRef(new Map<string,(approved:boolean)=>void>());
  const drag=useRef<{x:number;y:number;start:number[];node?:string}|undefined>(undefined);
  const chosen=nodes.find(n=>n.id===id),busy=mode!=='idle';
  const view=states.find(x=>x.node.id===id);
  const find=(key:string)=>nodes.find(n=>n.id===key)!;
  function stop(){
    cancel.current?.abort();paused.current=false;
    permits.current.forEach(resolve=>resolve(false));permits.current.clear();
  }
  useEffect(()=>stop,[]);
  function update(next:FlowNode[]){
    if(busy)return;
    try{flowLayers(next);set(next);say('');paint([]);record([]);}
    catch{say(en?'Invalid dependency or node':'节点无效、引用缺失或存在循环依赖');}
  }
  function patch(key:string,change:Partial<FlowNode>){update(nodes.map(n=>n.id===key?{...n,...change}:n));}
  function layout(){
    update(flowLayers(nodes).flatMap((level,i)=>level.map((n,j)=>({...n,x:i*216,y:j*120}))));
    shift([24,24]);scale(1);
  }
  function pointer(e:React.PointerEvent<HTMLDivElement>){
    const d=drag.current;if(!d)return;
    const x=e.clientX-d.x,y=e.clientY-d.y;
    if(d.node)patch(d.node,{x:Math.round((d.start[0]+x/zoom)/8)*8,y:Math.round((d.start[1]+y/zoom)/8)*8});
    else shift([d.start[0]+x,d.start[1]+y]);
  }
  async function run(){
    if(cancel.current||!nodes.length)return;
    const c=new AbortController();cancel.current=c;status('running');say('');record([]);ask([]);
    let snapshots:Snapshot[]=nodes.map(node=>({node,state:'queued'}));
    const results=new Map<string,FlowResult>();
    function commit(key:string,change:Partial<Snapshot>){
      if(cancel.current!==c)return;
      snapshots=snapshots.map(s=>s.node.id===key?{...s,...change}:s);
      const frame=snapshots;
      paint(frame);record(old=>[...old,{label:find(key).title+' · '+change.state,value:frame}]);
    }
    async function checkpoint(){
      while(paused.current&&!c.signal.aborted)await new Promise(r=>setTimeout(r,80));
      c.signal.throwIfAborted();
    }
    try{
      for(const level of flowLayers(nodes)){
        await checkpoint();
        await Promise.all(level.map(async n=>{
          const inputs=n.after.map(k=>results.get(k));
          if(inputs.some((v,i)=>!v||find(n.after[i]).kind==='condition'&&v.condition!==(n.when??true))){
            commit(n.id,{state:'cancelled'});return;
          }
          const started=performance.now();
          commit(n.id,{state:'running'});
          try{
            if(n.kind==='approval'){
              ask(list=>[...list,n.id]);status('approval');
              const ok=await new Promise<boolean>(resolve=>permits.current.set(n.id,resolve));
              if(!ok){commit(n.id,{state:'cancelled'});return;}
              const result={text:en?'Approved':'已批准'};results.set(n.id,result);commit(n.id,{state:'success',output:result});return;
            }
            let output:FlowResult={text:''};
            for(let i=0;i<(n.kind==='loop'?n.repeat??1:1);i++){
              await checkpoint();
              output=await new Promise<FlowResult>((resolve,reject)=>{
                const abort=()=>reject(c.signal.reason);
                c.signal.addEventListener('abort',abort,{once:true});
                Promise.resolve().then(()=>{c.signal.throwIfAborted();return execute(n,inputs as FlowResult[],c.signal,i+1);})
                  .then(resolve,reject).finally(()=>c.signal.removeEventListener('abort',abort));
              });
              c.signal.throwIfAborted();
            }
            if(n.kind==='condition'&&typeof output.condition!=='boolean')throw Error();
            results.set(n.id,output);commit(n.id,{state:'success',output,elapsed:Math.round(performance.now()-started)});
          }catch{commit(n.id,{state:c.signal.aborted?'cancelled':'error',error:en?'Execution interrupted':'执行中断'});}
        }));
      }
    }catch{say(en?'Stopped':'已停止');}
    finally{if(cancel.current===c){cancel.current=null;status('idle');ask([]);}}
  }
  function decide(key:string,ok:boolean){
    permits.current.get(key)?.(ok);permits.current.delete(key);
    ask(list=>list.filter(k=>k!==key));if(!permits.current.size)status('running');
  }
  const box={x:Math.min(0,...nodes.map(n=>n.x)),y:Math.min(0,...nodes.map(n=>n.y))};
  const inspector:RunNode|undefined=view&&{id:view.node.id,title:view.node.title,state:view.state,input:view.node.input,
    elapsedMs:view.elapsed,error:view.error,output:view.output?.text};
  return <div className="rw-pro-stack">
    <div className="rw-pro-row">
      <Button disabled={busy||nodes.length>=100} variant="outline" onClick={()=>{
        const id=crypto.randomUUID();update([...nodes,{id,x:24-pan[0]/zoom,y:24-pan[1]/zoom,title:'Step '+(nodes.length+1),after:[],kind:'step',input:''}]);select(id);
      }}>{en?'Add node':'添加节点'}</Button>
      <Button disabled={busy} variant="outline" onClick={layout}>{en?'Arrange':'自动布局'}</Button>
      {!busy?<Button disabled={!nodes.length} onClick={()=>void run()}>{en?'Run':'运行工作流'}</Button>:<>
        <Button disabled={mode==='approval'} onClick={()=>{paused.current=!paused.current;status(paused.current?'paused':'running');}}>
          {mode==='paused'?en?'Resume':'恢复':en?'Pause':'暂停'}</Button>
        <Button variant="outline" onClick={stop}>{en?'Stop':'停止'}</Button></>}
    </div>
    <Slider label={(en?'Zoom ':'缩放 ')+Math.round(zoom*100)+'%'} min={.3} max={1.8} step={.1} value={zoom} onChange={e=>scale(e.target.valueAsNumber)}/>
    <div className="rw-stage" onPointerDown={e=>{
      const key=(e.target as HTMLElement).closest('[data-node]')?.getAttribute('data-node');
      if(key){select(key);if(busy)return;}
      drag.current={x:e.clientX,y:e.clientY,start:key?[find(key).x,find(key).y]:pan,node:key??undefined};
      e.currentTarget.setPointerCapture(e.pointerId);
    }} onPointerMove={pointer} onLostPointerCapture={()=>drag.current=undefined} onPointerUp={()=>drag.current=undefined}>
      <div style={{transform:'translate('+pan[0]+'px,'+pan[1]+'px) scale('+zoom+')',transformOrigin:'0 0'}}>
        <svg width="1" height="1" aria-hidden="true" style={{overflow:'visible',position:'absolute'}}>
          <defs><marker id={marker} viewBox="0 0 10 10" refX="10" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path fill="currentColor" d="M0 0L10 5L0 10Z"/></marker></defs>
          {nodes.flatMap(n=>n.after.map(k=>{
            const p=find(k),x=p.x+164,y=p.y+36,end=n.y+36;
            return <path key={JSON.stringify([k,n.id])} d={'M'+x+' '+y+'C'+(x+34)+' '+y+' '+(n.x-34)+' '+end+' '+n.x+' '+end}
              fill="none" strokeWidth="2" markerEnd={'url(#'+marker+')'} stroke={states.find(x=>x.node.id===k)?.state==='success'?'var(--rw-success)':'var(--rw-muted)'}/>;
          }))}
        </svg>
        {nodes.map(n=>{
          const state=states.find(x=>x.node.id===n.id)?.state;
          return <Button data-node={n.id} key={n.id} aria-pressed={n.id===id} data-run={state} variant={n.id===id?'primary':'secondary'}
            style={{left:n.x,top:n.y}} onClick={()=>select(n.id)} onKeyDown={e=>{
              if(!e.key.startsWith('Arrow'))return;e.preventDefault();
              patch(n.id,{x:n.x+8*(Number(e.key==='ArrowRight')-Number(e.key==='ArrowLeft')),y:n.y+8*(Number(e.key==='ArrowDown')-Number(e.key==='ArrowUp'))});
            }}>{n.title}<small>{state??n.kind}</small></Button>;
        })}
      </div>
      <svg className="rw-mini" aria-hidden="true" viewBox={[box.x-10,box.y-10,Math.max(200,...nodes.map(n=>n.x+180))-box.x,Math.max(100,...nodes.map(n=>n.y+90))-box.y].join(' ')}>
        {nodes.map(n=><rect key={n.id} x={n.x} y={n.y} width="164" height="72" fill={n.id===id?'var(--rw-accent)':'var(--rw-muted)'}/>)}
      </svg>
    </div>
    <div className="rw-pro-row">{nodes.map(n=><Button size="sm" variant="quiet" key={n.id} onClick={()=>{select(n.id);shift([20-n.x*zoom,20-n.y*zoom]);}}>{n.title}</Button>)}</div>
    {approvals.map(k=><div role="group" className="rw-pro-row" key={k}>{find(k).title} · {find(k).input}
      <Button onClick={()=>decide(k,true)}>{en?'Approve':'批准'}</Button><Button variant="outline" onClick={()=>decide(k,false)}>{en?'Reject':'拒绝'}</Button></div>)}
    {chosen&&<fieldset disabled={busy} className="rw-pro-stack"><legend>{en?'Parameters':'节点参数'}</legend>
      <div className="rw-pro-row">
        <Input aria-label={en?'Node title':'节点标题'} value={chosen.title} onChange={e=>patch(id,{title:e.target.value})}/>
        <select className="rw-input" aria-label={en?'Type':'节点类型'} value={chosen.kind} onChange={e=>patch(id,{kind:e.target.value as FlowNode['kind']})}>
          {['step','condition','loop','approval'].map(k=><option key={k}>{k}</option>)}
        </select>
        {chosen.kind==='loop'&&<Input type="number" min={1} max={20} aria-label={en?'Repeat':'循环次数'} value={chosen.repeat??1} onChange={e=>patch(id,{repeat:e.target.valueAsNumber})}/>}
        <Input aria-label={en?'Input':'节点输入'} value={chosen.input} onChange={e=>patch(id,{input:e.target.value})}/>
        <Button variant="quiet" onClick={()=>{const next=nodes.filter(n=>n!==chosen).map(n=>({...n,after:n.after.filter(k=>k!==id)}));update(next);select(next[0]?.id);}}>{en?'Remove':'删除节点'}</Button>
      </div>
      <div className="rw-pro-row">{en?'Depends on':'连接上游'}
        {nodes.filter(n=>n!==chosen).map(n=><label key={n.id}><input type="checkbox" className="rw-check-box" checked={chosen.after.includes(n.id)}
          onChange={e=>patch(id,{after:e.target.checked?[...chosen.after,n.id]:chosen.after.filter(k=>k!==n.id)})}/>{n.title}</label>)}
        {chosen.after.some(k=>find(k).kind==='condition')&&<label><input type="checkbox" className="rw-check-box" checked={chosen.when!==false}
          onChange={e=>patch(id,{when:e.target.checked})}/>{en?'True branch':'条件为真'}</label>}
      </div>
    </fieldset>}
    {inspector&&<ToolInspector key={id} node={inspector}/>}
    {!busy&&!!events.length&&<RunHistory events={events} onReplay={paint}/>}
    <details><summary>{en?'Versions and JSON':'工作流版本与 JSON'}</summary>
      <Textarea rows={5} aria-label="Workflow JSON" value={source} onChange={e=>edit(e.target.value)}/>
      <div className="rw-pro-row">
        <Button variant="outline" onClick={()=>edit(format(nodes))}>{en?'Export':'导出 JSON'}</Button>
        <Button variant="outline" disabled={busy} onClick={()=>{try{const list=JSON.parse(source);flowLayers(list);update(list);select(list[0]?.id);}catch{say(en?'Invalid graph':'工作流无效');}}}>{en?'Import':'导入 JSON'}</Button>
        <Button onClick={()=>save(format(nodes))}>{en?'Snapshot':'保存当前基线'}</Button>
      </div>
      <DiffView kind="code" before={baseline} after={format(nodes)}/>
    </details>
    <span role="status">{notice}</span>
  </div>;
}

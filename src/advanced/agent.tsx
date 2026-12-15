'use client';
import { useEffect, useRef, useState } from 'react';
import { Checkbox } from '../selection.js';
import { ControlSelect } from '../control-select.js';
import { Button } from '../button.js';
import { Tool, type ToolProps } from '../tool.js';
import { ComparisonReader } from '../suite/chat.js';
import { AICanvas } from '../pro/intelligence.js';
import { Input } from '../input.js';
import { Textarea } from '../textarea.js';
import { Progress } from '../progress.js';
import { useLocale } from '../locale.js';
import { StreamingMarkdown } from '../streaming-markdown.js';

export type RunNode = ToolProps & { id:string; depends?:readonly string[]; elapsedMs?:number };
/** Inspect reviewed tool inputs and results with a measured duration. */
export function ToolInspector({node}:{node:RunNode}){
  return <Tool {...node} defaultOpen title={node.title+(node.elapsedMs!=null?' · '+node.elapsedMs+' ms':'')}/>;
}
/** Render a dependency graph in execution layers, rejecting cycles and missing references. */
export function AgentGraph({nodes,selected,onSelect}:{nodes:readonly RunNode[];selected?:string;onSelect:(id:string)=>void}){
  const en=useLocale()==='en-US';
  const done=new Set<string>(), levels:RunNode[][]=[];
  const byId=new Map(nodes.map(n=>[n.id,n]));
  while(done.size<nodes.length){
    const next=nodes.filter(n=>!done.has(n.id)&&n.depends?.every(d=>done.has(d))!==false);
    if(!next.length || byId.size!==nodes.length)return <p role="alert">{en?'Invalid dependencies':'任务依赖无效'}</p>;
    levels.push(next);
    next.forEach(n=>done.add(n.id));
  }
  return <div className="rw-agent-flow">{levels.map((level,i)=><div className="rw-pro-stack" key={i}>
    {level.map(n=><div key={n.id}>
      {!!n.depends?.length && <small>{n.depends.map(d=>byId.get(d)?.title).join(' + ')} → </small>}
      <Button variant={n.id===selected?'primary':'outline'} aria-pressed={selected===n.id} onClick={()=>onSelect(n.id)}>
        {n.title} · {n.stateLabel || n.state}</Button>
    </div>)}
  </div>)}</div>;
}

/** Play read-only event snapshots without re-executing any tools. */
export function RunHistory<T>({events,onReplay,interval=800}:{events:readonly {label:string;value:T}[];onReplay:(value:T)=>void;interval?:number}){
  const en=useLocale()==='en-US';
  const [cursor,seek]=useState(-1);
  const replay=useRef(onReplay), timeline=useRef(events);
  useEffect(()=>{replay.current=onReplay;timeline.current=events;});
  useEffect(()=>{
    if(cursor<0)return;
    if(!timeline.current[cursor]){seek(-1);return;}
    replay.current(timeline.current[cursor].value);
    const timer=setTimeout(()=>seek(cursor+1),interval);
    return ()=>clearTimeout(timer);
  },[cursor,interval]);
  return <div className="rw-pro-row">
    <Button disabled={!events.length} onClick={()=>seek(cursor<0?0:-1)}>{cursor<0?en?'Replay':'回放':en?'Stop':'停止回放'}</Button>
    {events.map((e,i)=><Button key={i} variant="quiet" aria-pressed={i===cursor} onClick={()=>{seek(-1);onReplay(e.value);}}>{e.label}</Button>)}
  </div>;
}

/** Select context sources within a caller-supplied token budget. */
export function ContextManager({items,selected,budget,onChange}:{items:readonly {id:string;label:string;tokens:number}[];
  selected:readonly string[];budget:number;onChange:(ids:string[])=>void}){
  const en=useLocale()==='en-US';
  const used=items.reduce((n,x)=>selected.includes(x.id)?n+x.tokens:n,0);
  return <div className="rw-pro-stack">
    <Progress label={'Tokens · '+used+' / '+budget} value={Math.min(100,100*used/Math.max(1,budget))}/>
    {used>budget && <span role="alert">{en?'Over budget':'超出容量'}</span>}
    {items.map(x=><Checkbox key={x.id} label={x.label+' · '+x.tokens} checked={selected.includes(x.id)}
      disabled={!selected.includes(x.id)&&x.tokens+used>budget}
      onChange={e=>onChange(e.currentTarget.checked?[...selected,x.id]:selected.filter(id=>id!==x.id))}/>)}
  </div>;
}

/** Text templates with named {{variables}} and local revision history. */
export function PromptLibrary({initial,onApply,categories}:{initial:readonly string[];categories?:readonly string[];onApply:(text:string)=>void}){
  const en=useLocale()==='en-US';
  const [versions,save]=useState([...initial]), [text,edit]=useState(initial[0]??'');
  const [values,set]=useState<Record<string,string>>({});
  const [stars,star]=useState<number[]>([]),[category,pick]=useState('');
  const names=[...new Set([...text.matchAll(/\{\{([\w.-]+)\}\}/g)].map(x=>x[1]))];
  const value=(name:string)=>Object.hasOwn(values,name)?values[name]:'';
  return <div className="rw-pro-stack">
    {categories&&<div className="rw-pro-row">
      <ControlSelect label={en?'Categories':'模板分类'} value={category} onValueChange={pick}
        options={[{value:'',label:en?'All':'全部'},{value:'*',label:en?'Favorites':'收藏'},
          ...[...new Set(categories)].filter(value=>value!==''&&value!=='*').map(value=>({value,label:value}))]}/>
      <Button variant="outline" disabled={!versions.includes(text)} aria-pressed={stars.includes(versions.indexOf(text))}
        onClick={()=>{const i=versions.indexOf(text);star(stars.includes(i)?stars.filter(n=>n!==i):[...stars,i]);}}>{en?'Favorite':'收藏模板'}</Button>
    </div>}
    <div className="rw-pro-row">{versions.map((s,i)=>category&&(category==='*'?!stars.includes(i):category!==categories?.[i])?null:<Button key={i} size="sm" variant="secondary"
      aria-pressed={text===s} onClick={()=>edit(s)}>v{i+1}</Button>)}</div>
    <Textarea aria-label={en?'Template':'提示模板'} value={text} onChange={e=>edit(e.target.value)}/>
    {names.map(k=><label key={k}>{k}<Input value={value(k)} onChange={e=>set({...values,[k]:e.target.value})}/></label>)}
    <div className="rw-pro-row"><Button variant="outline" disabled={!text.trim()||versions.includes(text)}
      onClick={()=>save([...versions,text])}>{en?'Save version':'保存版本'}</Button>
      <Button disabled={!text.trim()||names.some(k=>!value(k).trim())}
        onClick={()=>onApply(text.replace(/\{\{([\w.-]+)\}\}/g,(_,k)=>value(k)))}>{en?'Apply':'应用模板'}</Button></div>
  </div>;
}

export type BranchPoint = {id:string;parent?:string;label:string};
/** Navigate a branch, keeping ancestors and alternate responses reachable. */
export function ConversationBranch({points,current,onSelect,onFork}:{points:readonly BranchPoint[];current:string;
  onSelect:(id:string)=>void;onFork:(parent:string)=>void}){
  const en=useLocale()==='en-US';
  const lookup=new Map(points.map(p=>[p.id,p])), path=new Set<string>();
  let item=lookup.get(current);
  while(item&&!path.has(item.id)){path.add(item.id);item=item.parent?lookup.get(item.parent):undefined;}
  return <div className="rw-pro-row">{points.map(p=><Button key={p.id} variant={path.has(p.id)?'secondary':'quiet'}
    aria-pressed={p.id===current} onClick={()=>onSelect(p.id)}>{p.parent?lookup.get(p.parent)?.label+' → ':''}{p.label}</Button>)}
    <Button disabled={!lookup.has(current)} onClick={()=>onFork(current)}>{en?'Fork':'新建分支'}</Button></div>;
}

/** Snapshot both sides of an AI document workspace together, keeping code inert. */
export function ArtifactWorkspace({initial}:{initial:{markdown:string;code:string}}){
  const en=useLocale()==='en-US';
  const [value,set]=useState(initial),[versions,save]=useState([initial]);
  return <div className="rw-pro-stack"><div className="rw-pro-row">
    {versions.map((v,i)=><Button variant="outline" key={i} onClick={()=>set(v)}>v{i+1}</Button>)}
    <Button disabled={versions.includes(value)} onClick={()=>save([...versions,value])}>{en?'Snapshot':'保存快照'}</Button></div>
    <AICanvas {...value} onChange={(markdown,code)=>set({markdown,code})}/>
  </div>;
}

type Answer={ text:string; state:'running'|'complete'|'stopped'|'error'; ms:number };
/** Parallel generation. A resume callback must continue after the supplied prefix, never replay it. */
export function ModelComparison({models,prompt,stream,resume,inspect=false}:{
  models:readonly string[];prompt:string;inspect?:boolean;
  stream:(model:string,prompt:string,signal:AbortSignal)=>AsyncIterable<string>;
  resume?:(model:string,prompt:string,prefix:string,signal:AbortSignal)=>AsyncIterable<string>
}){
  const en=useLocale()==='en-US';
  const [answers,set]=useState(new Map<string,Answer>());
  const runs=useRef(new Map<string,AbortController>());
  useEffect(()=>{
    set(new Map());
    return ()=>{runs.current.forEach(c=>c.abort());runs.current.clear();};
  },[prompt,JSON.stringify(models)]);
  async function run(model:string, prefix=''){
    runs.current.get(model)?.abort();
    const c=new AbortController(), started=performance.now();
    runs.current.set(model,c);
    let text=prefix;
    function commit(state:Answer['state']){
      if(runs.current.get(model)!==c)return;
      const answer={text,state,ms:Math.round(performance.now()-started)};
      set(old=>new Map(old).set(model,answer));
    }
    commit('running');
    try{
      const iter=prefix&&resume?resume(model,prompt,prefix,c.signal):stream(model,prompt,c.signal);
      for await(const chunk of iter){
        if(c.signal.aborted)return;
        text+=chunk;commit('running');
      }
      commit('complete');
    }catch{commit('error');}
    finally{if(runs.current.get(model)===c)runs.current.delete(model);}
  }
  return <div className="rw-pro-stack"><Button disabled={!prompt.trim()||!models.length}
    onClick={()=>models.forEach(m=>void run(m))}>{en?'Compare':'并行对比'}</Button>
    <div className="rw-pro-pair">{models.map(m=>{
      const a=answers.get(m);
      return <section key={m}><strong>{m}</strong>
        {a && <><p role="status">{a.state} · {a.ms} ms · {a.text.length} {en?'chars':'字符'}</p>
          <StreamingMarkdown markdown={a.text} streaming={a.state==='running'}/>
          {a.state==='running'?<Button variant="outline" onClick={()=>{
            runs.current.get(m)?.abort();runs.current.delete(m);set(old=>new Map(old).set(m,{...a,state:'stopped'}));
          }}>{en?'Stop':'停止'}</Button>:<div className="rw-pro-row">
            <Button variant="outline" onClick={()=>void run(m)}>{en?'Retry':'重新生成'}</Button>
            {resume&&a.text&&a.state!=='complete'&&<Button onClick={()=>void run(m,a.text)}>{en?'Resume':'继续生成'}</Button>}
          </div>}</>}
      </section>;
    })}</div>
    {inspect&&answers.size>1&&<ComparisonReader results={models.map(model=>({model,text:answers.get(model)?.text??''}))}/>}
  </div>;
}

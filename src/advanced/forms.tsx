'use client';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ControlSelect } from '../control-select.js';
import { Checkbox } from '../selection.js';
import { Button } from '../button.js';
import { Input } from '../input.js';
import { useLocale } from '../locale.js';
import type { SchemaField } from '../schema-form.js';

type Step<T> = { title: string; render: (values:T, update:(next:T)=>void)=>ReactNode;
  validate?: (values:T, signal:AbortSignal)=>Promise<string | undefined> | string | undefined };
export type StepDraft<T> = { key:string; version:number; serialize:(values:T)=>unknown; restore:(data:unknown,initial:T)=>T };
/** Multi-step editor with cancellable checks, explicit draft serialization and a review step. */
export function StepForm<T>({initial,steps,draft,onSubmit,delay=320}:{
  initial:T; steps: readonly Step<T>[]; draft?:StepDraft<T>; delay?:number;
  onSubmit:(value:T)=>Promise<void> | void;
}) {
  return <Editor key={draft ? draft.key+'@'+draft.version : ''} {...{initial,steps,draft,onSubmit,delay}}/>;
}
function Editor<T>({initial,steps,draft,onSubmit,delay}:{
  initial:T; steps: readonly Step<T>[]; draft?:StepDraft<T>; delay:number; onSubmit:(value:T)=>Promise<void>|void
}) {
  const en=useLocale()==='en-US';
  const [values,set]=useState(initial),[index,go]=useState(0);
  const [error,fail]=useState(''),[note,say]=useState(''),[busy,lock]=useState(false);
  const [saved,offer]=useState<{value:T}>();
  const pending=useRef<AbortController | undefined>(undefined), timer=useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const step=steps[index], last=index===steps.length-1;
  function cancel(){ clearTimeout(timer.current); pending.current?.abort(); }
  useEffect(()=>{
    if(draft) try {
      const data=JSON.parse(localStorage.getItem(draft.key) || 'null');
      if(data?.version===draft.version) offer({value:draft.restore(data.value,initial)});
    }catch{say(en?'Cannot read draft':'草稿读取失败');}
    return cancel;
  },[]);
  function clear(){
    offer(undefined);
    if(draft) localStorage.removeItem(draft.key);
  }
  async function check(value:T,advance:boolean){
    cancel();
    const controller=new AbortController();
    pending.current=controller;
    const {signal}=controller;
    if(advance) lock(true);
    try{
      const issue=await step.validate?.(value,signal);
      if(signal.aborted)return;
      fail(issue||'');
      if(!advance||issue)return;
      if(!last){go(index+1);return;}
      await onSubmit(value);
      if(signal.aborted)return;
      set(initial);go(0);say(en?'Submitted':'提交成功');
      try{clear();}catch{say(en?'Submitted, draft retained':'提交成功，草稿未清除');}
    }catch{if(!signal.aborted) fail(en?'Unable to complete. Retry.':'操作失败，请重试');}
    finally{if(!signal.aborted)lock(false);}
  }
  function update(next:T){
    cancel();set(next);fail('');say('');offer(undefined);
    if(draft)try{
      localStorage.setItem(draft.key,JSON.stringify({version:draft.version,value:draft.serialize(next)}));
      say(en?'Draft saved':'已保存草稿');
    }catch{say(en?'Cannot save draft':'草稿保存失败');}
    if(step.validate)timer.current=setTimeout(()=>void check(next,false),delay);
  }
  if(!step)return null;
  return <form className="rw-pro-stack" onSubmit={e=>{e.preventDefault();if(!busy)void check(values,true);}}>
    <div className="rw-pro-row">{steps.map((s,i)=><strong key={i} aria-current={i===index?'step':undefined}
      style={{color:i===index?'var(--rw-focus)':'var(--rw-muted)'}}>{i+1} · {s.title}</strong>)}</div>
    <fieldset className="rw-pro-stack" disabled={busy}>
      <legend>{step.title}</legend>
      {saved && <div className="rw-pro-row"><Button onClick={()=>update(saved.value)}>{en?'Restore draft':'恢复草稿'}</Button>
        <Button variant="quiet" onClick={()=>{try{clear();}catch{say(en?'Cannot clear draft':'无法清除草稿');}}}>{en?'Discard':'丢弃'}</Button></div>}
      {step.render(values,update)}
      {error && <div role="alert">{error}</div>}
      <div className="rw-pro-row">
        <Button variant="outline" disabled={!index} onClick={()=>{cancel();fail('');go(index-1);}}>{en?'Back':'上一步'}</Button>
        <Button type="submit" loading={busy}>{last?en?'Submit':'确认提交':en?'Next':'下一步'}</Button>
        <span role="status">{note}</span>
      </div>
    </fieldset>
  </form>;
}

/** Controlled repeatable objects with stable keys. Nest a FormList in render for child arrays. */
export function FormList<T>({items,create,identify,render,onChange,label}:{
  items:readonly T[]; create:()=>T; identify:(item:T)=>string; label:string;
  render:(item:T,update:(value:T)=>void,index:number)=>ReactNode; onChange:(items:T[])=>void
}){
  const en=useLocale()==='en-US';
  return <fieldset className="rw-pro-stack"><legend>{label}</legend>
    {items.map((item,i)=><div key={identify(item)} className="rw-pro-row">
      {render(item,next=>onChange(items.map((x,j)=>i===j?next:x)),i)}
      <Button variant="quiet" onClick={()=>onChange(items.filter((_,j)=>j!==i))}>{en?'Remove ':'移除 '}{i+1}</Button>
    </div>)}
    <Button variant="secondary" onClick={()=>onChange([...items,create()])}>{en?'Add ':'添加'}{label}</Button>
  </fieldset>;
}

/** Visual builder for a flat schema of text, number, date and checkbox fields. */
export function SchemaBuilder({fields,onChange}:{fields:SchemaField[];onChange:(next:SchemaField[])=>void}){
  const en=useLocale()==='en-US';
  return <FormList<SchemaField> items={fields} label={en?'Field':'字段'} identify={f=>f.name} onChange={onChange}
    create={()=>({name:'f'+crypto.randomUUID(),label:en?'Field':'新字段',type:'text'})}
    render={(f,set,i)=><>
      <Input aria-label={(en?'Label ':'字段名 ')+(i+1)} value={f.label} onChange={e=>set({...f,label:e.target.value})}/>
      <ControlSelect label={(en?'Type ':'类型 ')+(i+1)} value={f.type}
        onValueChange={type=>{if(type)set({name:f.name,label:f.label,required:f.required,type:type as SchemaField['type']});}}
        options={['text','textarea','date','number','checkbox'].map(value=>({value,label:value}))}/>
      <Checkbox label={en?'Required':'必填'} checked={!!f.required}
        onChange={e=>set({...f,required:e.currentTarget.checked})}/>
    </>}/>;
}

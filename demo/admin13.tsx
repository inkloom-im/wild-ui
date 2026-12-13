import {useEffect,useMemo,useRef,useState} from 'react';
import {useCompactTable} from '../src/data-table-responsive';
import {Button,DataTable,Pagination,MatrixGrid,SavedViews,ConfigForm,DiffView,Slider,Dialog,Switch,InsightChart,type MatrixColumn} from '../src';
import {downloadCsv} from '../src/table-csv';
import {CursorSource,StructuredQueryBuilder,validGroup,History,saveBatch,type Field,type Group,type Failure,type Page} from '../src/production';
import type {RecordRow as Row,RequestData} from './records-worker';

const fields:Field[]=[{key:'calls',label:'调用量',type:'number'},{key:'name',label:'模型名'},{key:'rate',label:'失败率',type:'number'},{key:'date',label:'日期',type:'date'}];
const columns:MatrixColumn<Row>[]=[
  {key:'name',label:'模型名',width:205,read:r=>r.name,edit:(r,v)=>{if(!v.trim())throw Error();return {...r,name:v};}},
  {key:'calls',label:'调用量',read:r=>r.calls,edit:(r,v)=>{if(!/^\d{1,8}$/.test(v))throw Error();return {...r,calls:+v};}},
  {key:'rate',label:'失败率 %',read:r=>r.rate},{key:'date',label:'日期',read:r=>r.date},
  {key:'revision',label:'版本',read:r=>r.revision}
];
const valid=(v:unknown):v is Group=>validGroup(v,fields);
function initial():Group{
  try{
    const v=JSON.parse(new URL(location.href).searchParams.get('filters')??'null');
    if(valid(v))return v;
  }catch{}
  return {join:'and',items:[]};
}
function proxy(worker:Worker){
  let n=0;
  return <T,>(data:RequestData,signal:AbortSignal)=>new Promise<T>((resolve,reject)=>{
    signal.throwIfAborted();
    const id=++n;
    function clear(){
      worker.removeEventListener('message',read);worker.removeEventListener('error',fail);
      signal.removeEventListener('abort',fail);
    }
    function fail(){clear();reject(signal.reason??Error('Worker failed'));}
    function read(e:MessageEvent){
      if(e.data.key!==id)return;
      if(e.data.error)return fail();
      clear();resolve(e.data.result);
    }
    worker.addEventListener('message',read);worker.addEventListener('error',fail);
    signal.addEventListener('abort',fail,{once:true});
    worker.postMessage({...data,key:id});
  });
}
export function Admin13(){
  const [query,setQuery]=useState(initial),[pending,filter]=useState(query);
  const [rows,show]=useState<Row[]>([]),[selected,pick]=useState<Row>();
  const region=useRef<HTMLDivElement>(null);
  const compact=useCompactTable(region,true,640);
  const [page,go]=useState(1),[editing,dialog]=useState(false);
  const [active,focus]=useState<string>();
  const [next,more]=useState<string>(),[note,say]=useState(''),[busy,lock]=useState(false),[conflict,simulate]=useState(false);
  const [errors,report]=useState<Failure<Row>[]>([]);
  const timeline=useRef(new History<Row[]>([])),base=useRef(new Map<string,Row>());
  const client=useRef<ReturnType<typeof proxy>|null>(null),ctl=useRef(new AbortController());
  const source=useMemo(()=>new CursorSource<Group,Row>((query,cursor,signal)=>client.current!<Page<Row>>({op:'read',query,cursor,fields},signal),JSON.stringify),[]);
  useEffect(()=>{
    const worker=new Worker(new URL('./records-worker.ts',import.meta.url),{type:'module'});
    client.current=proxy(worker);ctl.current=new AbortController();
    return()=>{source.invalidate();ctl.current.abort();worker.terminate();};
  },[]);
  function reset(list:Row[]){
    timeline.current=new History(list);show(list);focus(undefined);pick(undefined);go(1);
    base.current=new Map(list.map(r=>[r.id,r]));report([]);
  }
  function edit(list:Row[]){timeline.current.push(list);show(list);}
  async function load(cursor?:string,append=true){
    lock(true);say('读取中…');
    try{
      const page=await source.read(query,cursor);
      if(cursor&&append){
        for(const r of page.rows)base.current.set(r.id,r);
        const list=[...rows,...page.rows];timeline.current=new History(list);show(list);
      }else reset(page.rows);
      more(page.next);say(page.rows.length?'':'没有匹配项');
    }catch(e){if((e as Error).name==='AbortError')return;say('读取失败，请刷新');}
    lock(false);
  }
  useEffect(()=>{void load();return()=>source.cancel();},[query]);
  const changes=rows.filter(r=>r!==base.current.get(r.id)).map(after=>({before:base.current.get(after.id)!,after}));
  async function save(){
    lock(true);say('保存中…');
    try{
      const result=await saveBatch(changes,(edit,signal)=>client.current!({op:'save',edit,fields,query,conflict:conflict&&edit===changes[0]},signal),ctl.current.signal);
      const fresh=new Map(result.saved.map(r=>[r.id,r]));
      for(const row of result.saved)base.current.set(row.id,row);
      const list=rows.map(r=>fresh.get(r.id)??r);
      timeline.current=new History(list);show(list);source.invalidate();simulate(false);
      report(result.failed);say('已保存 '+result.saved.length+' · 失败 '+result.failed.length);
    }finally{lock(false);}
  }
  function apply(q:Group){
    if(!valid(q)){say('请检查条件格式或减少条件数量');return;}
    const url=new URL(location.href);
    if(q.items.length)url.searchParams.set('filters',JSON.stringify(q));else url.searchParams.delete('filters');
    history.replaceState(history.state,'',url);filter(q);setQuery({...q});
  }
  const dirty=changes.length>0;
  return <section className="rw-pro-stack">
    <h2>模型服务管理台</h2><small>100 万条模拟记录 · 每次加载 100 条。修改仅在当前演示中有效。</small>
    <StructuredQueryBuilder fields={fields} value={pending} onChange={filter}/>
    <SavedViews storageKey="wild:models:filters" value={pending} validate={valid} onApply={filter}/>
    <div className="rw-pro-row"><Button disabled={busy||dirty} onClick={()=>apply(pending)}>应用筛选</Button>
      <Button variant="secondary" disabled={busy||dirty} onClick={()=>apply({join:'and',items:[]})}>清除筛选</Button>
      <Button variant="secondary" disabled={busy||dirty} onClick={()=>{source.invalidate();void load();}}>刷新</Button>
      <Button variant="secondary" disabled={busy||dirty} onClick={()=>void load('999901',false)}>末 100 条</Button>
      <Button variant="secondary" disabled={busy} onClick={async()=>{
        try{downloadCsv(await client.current!<string>({op:'export',query,fields},ctl.current.signal),'models.csv');}
        catch{say('导出失败');}
      }}>导出前 2 万条</Button>
    </div>
    <div className="rw-pro-row">
      <Button variant="secondary" disabled={busy||!timeline.current.canUndo||!!errors.length} onClick={()=>show(timeline.current.undo())}>撤销</Button>
      <Button variant="secondary" disabled={busy||!timeline.current.canRedo||!!errors.length} onClick={()=>show(timeline.current.redo())}>重做</Button>
      <Switch label="模拟首行冲突" checked={conflict} onChange={e=>simulate(e.target.checked)}/>
      <Button disabled={busy||!dirty||errors.some(e=>e.remote)} onClick={save}>{errors.length?'重试':'保存'} {changes.length} 项</Button>
      <output>{note}</output>
    </div>
    {errors.map(({after,remote,message})=><div key={after.id} role="alert">{after.name} · {message}
      {remote&&<><DiffView kind="text" before={JSON.stringify(remote,null,2)} after={JSON.stringify(after,null,2)}/>
        {['采用远端','保留本地'].map((label,i)=><Button key={label} onClick={()=>{
          base.current.set(after.id,remote);
          const list=rows.map(r=>r.id===after.id?i?{...after,revision:remote.revision}:remote:r);
          timeline.current=new History(list);show(list);report(errors.filter(e=>e.after!==after));
        }}>{label}</Button>)}</>}
    </div>)}
    <div ref={region} className="wild-remote" onScrollCapture={e=>{
      const el=e.target as HTMLElement;
      if(next&&!dirty&&!busy&&el.classList.contains('rw-matrix')&&el.scrollTop+el.clientHeight>=el.scrollHeight-8)void load(next);
    }}>
      {compact?<div className="rw-pro-stack"><DataTable caption="模型目录" responsive="cards" rows={rows.slice((page-1)*10,page*10)}
        getRowId={row=>row.id} onRowClick={row=>{if(!busy&&!errors.length){pick(row);dialog(true);}}}
        columns={[{id:'name',header:'模型名',rowHeader:true,cell:r=>r.name},{id:'calls',header:'调用量',cell:r=>r.calls},
          {id:'rate',header:'失败率',cell:r=>r.rate+'%'}]}/>
        <Pagination total={rows.length} pageSize={10} page={page} onPageChange={go}/></div>:
      <MatrixGrid label="模型目录" autoHeight frozenColumns={1} rows={rows} columns={columns} onChange={edit} editable={()=>!busy&&!errors.length} activeId={active} onPick={row=>{focus(undefined);pick(row);}}/>}
    </div>
    <div className="rw-pro-row"><strong>已载入 {rows.length} 行</strong>
      <Button variant="secondary" disabled={!next||busy||dirty} onClick={()=>void load(next)}>加载下一页</Button>
      <Dialog.Root open={editing} onOpenChange={dialog}><Dialog.Trigger disabled={!rows.length||busy||!!errors.length}>编辑模型</Dialog.Trigger><Dialog.Content mobileLayout="bottom">
        <Dialog.Title>模型参数</Dialog.Title><Dialog.Description>提交后在表格确认更改。</Dialog.Description>
        {rows.length>0&&<ModelForm row={rows.find(r=>r.id===selected?.id)??rows[0]} change={row=>edit(rows.map(r=>r.id===row.id?row:r))}/>}
        <Dialog.Close>返回表格</Dialog.Close>
      </Dialog.Content></Dialog.Root>
    </div>
    <label>导入 CSV 修改当前记录
      <input className="rw-input" type="file" accept=".csv" disabled={busy||dirty} onChange={async e=>{
        const file=e.target.files?.[0];e.target.value='';if(!file)return;
        lock(true);
        try{
          if(file.size>4194304)throw Error();
          const list=await client.current!<Row[]>({op:'import',csv:await file.text(),fields,query},ctl.current.signal);
          const map=new Map(list.map(r=>[r.id,r]));
          if(map.size!==list.length||list.some(r=>!base.current.has(r.id)))throw Error();
          edit(rows.map(r=>map.get(r.id)??r));say('导入待确认');
        }catch{say('请检查 CSV 格式、大小与行号');}finally{lock(false);}
      }}/>
    </label>
    <InsightChart kind="axes" label="当前记录趋势" data={rows.map(r=>({id:r.id,label:r.name,value:r.calls,secondary:r.rate}))} selected={selected?.id} onSelect={d=>{focus(d.id);pick(rows.find(r=>r.id===d.id));if(compact)go(1+Math.floor(rows.findIndex(r=>r.id===d.id)/10));}}/>
  </section>;
}
function ModelForm({row,change}:{row:Row;change:(r:Row)=>void}){
  const [original]=useState(row),[preview,review]=useState<Row>();
  return <><ConfigForm fields={[{key:'name',title:'模型名',format:'text',section:'服务',required:true},
      {key:'calls',title:'调用量',format:'number',section:'配额',required:true}]}
    initial={{name:row.name,calls:String(row.calls)}} draftKey={'wild:demo:row:'+row.id}
    validateChange={async v=>String(v.name).length>40?{key:'name',message:'模型名最多 40 字'}:undefined}
    validate={async v=>String(v.name).length>40?{key:'name',message:'模型名最多 40 字'}:undefined}
    renderers={{calls:({disabled,value,change})=><Slider min={0} max={Math.max(row.calls,50000)} label={'调用量 '+value} value={value} disabled={disabled} onChange={e=>change(e.target.value)}/>}}
    onSubmit={v=>{const updated={...row,name:String(v.name),calls:Number(v.calls)};review(updated);change(updated);}}/>
    {preview&&<DiffView kind="text" before={JSON.stringify(original)} after={JSON.stringify(preview)}/>}</>;
}

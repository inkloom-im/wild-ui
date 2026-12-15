import { Collapsible } from '../src/collapsible';
import { DemoSelect } from './demo-select';
import {useEffect,useRef,useState} from 'react';
import {Button,DiffView,Input,Switch,KeyboardViewport,StreamingMarkdown,createChatStream,type ChatEvent} from '../src';
import {messageJournal,type MessageRow,advance,position,type Run,type Step} from '../src/production';

const journal=messageJournal('local-demo','comparison');
const models=['Atlas','Cedar','Sage'];
type Reply={name:string;text:string;elapsed:number;state:string;input:number;output:number;tool:string};
function simulated(model:string):typeof fetch{
  return async (_,init)=>{
    const headers=new Headers(init?.headers);
    const prompt=JSON.parse(String(init?.body)).messages[0].content;
    const parts=['**'+model+'** · '+prompt,'\n\n'+['先检查延迟分位数。','建议按区域对比失败率。','先核对配额与排队时间。'][models.indexOf(model)]];
    const events=[
      {choices:[{delta:{content:parts[0]}}]},
      {choices:[{delta:{tool_calls:[{index:0,function:{name:'metrics',arguments:'{"range":"7d"}'}}]}}]},
      {choices:[{delta:{content:parts[1]}}]},
      {usage:{prompt_tokens:prompt.length,completion_tokens:parts.join('').length}}
    ];
    await new Promise(r=>setTimeout(r,150+models.indexOf(model)*90));
    const replay=headers.has('Last-Event-ID');
    return new Response(events.slice(0,replay?4:2).map((event,i)=>'id: '+i+'\ndata: '+JSON.stringify(event)+'\n\n').join('')+
      (replay?'data: [DONE]\n\n':''),{headers:{'content-type':'text/event-stream'}});
  };
}
export function Arena(){
  const [prompt,set]=useState('分析近期模型延迟'),[enabled,choose]=useState(models.slice(0,2)),[live,connect]=useState(false);
  const [busy,lock]=useState(false),[answers,show]=useState<Reply[]>([]),[search,find]=useState('');
  const [history,restore]=useState<MessageRow[]>([]),[archived,refresh]=useState(0),[local,remember]=useState(false);
  const [storageError,warn]=useState(false);
  useEffect(()=>{
    const c=new AbortController();
    if(!local){restore([]);return;}
    const timer=setTimeout(()=>journal.search(search,20,c.signal).then(data=>{if(!c.signal.aborted)restore(data);}).catch(()=>{if(!c.signal.aborted)warn(true);}),150);
    return()=>{clearTimeout(timer);c.abort();};
  },[local,search,archived]);
  const ctl=useRef<AbortController|null>(null);
  useEffect(()=>()=>ctl.current?.abort(),[]);
  async function compare(){
    if(busy||!enabled.length||!prompt.trim())return;
    const c=ctl.current=new AbortController();lock(true);
    show(enabled.map(name=>({name,text:'',elapsed:0,input:0,output:0,tool:'',state:'生成中'})));
    await Promise.all(enabled.map(async name=>{
      const start=performance.now();
      let message:MessageRow={id:Date.now()+'-'+crypto.randomUUID(),question:name+' · '+prompt,reply:'',revision:0};
      let written=0;
      async function persist(){
        try{message=await journal.write(message);written=message.reply.length;}catch{warn(true);}
      }
      function update(fn:(old:Reply)=>Partial<Reply>){
        if(ctl.current!==c)return;
        show(all=>all.map(x=>x.name===name?{...x,...fn(x),elapsed:Math.round(performance.now()-start)}:x));
      }
      function onEvent(e:ChatEvent){
        if(e.type==='usage')update(x=>({input:e.input??x.input,output:e.output??x.output}));
        if(e.type==='tool')update(x=>({tool:x.tool+(e.name??'')+(e.arguments??'')}));
        if(e.type==='resume')update(()=>({state:'断线续传'}));
      }
      try{
        const stream=createChatStream({model:name,onEvent,request:live?fetch:simulated(name),
          resume:live?undefined:{requestId:crypto.randomUUID(),attempts:1}});
        for await(const part of stream({messages:[{role:'user',content:prompt}],attempt:1,signal:c.signal})){
          update(x=>({text:x.text+part}));
          if(local&&!live){
            message={...message,reply:message.reply+part};
            if(message.reply.length-written>=256)await persist();
          }
        }
        if(local&&!live){await persist();refresh(x=>x+1);}
        update(()=>({state:'已完成'}));
      }catch(e){
        const message=(e as Error).message;
        update(()=>({state:c.signal.aborted?'已停止':/429/.test(message)?'请求过多':/40[13]/.test(message)?'需要登录':(e as Error).name==='TimeoutError'?'请求超时':'连接失败'}));
      }
    }));
    if(c===ctl.current)lock(false);
  }
  return <KeyboardViewport><div className="rw-pro-stack"><h2>模型竞技场</h2>
    <div className="rw-pro-row">{models.map(name=><Switch key={name} label={name} disabled={busy} checked={enabled.includes(name)}
      onChange={e=>choose(e.target.checked?[...enabled,name]:enabled.filter(n=>n!==name))}/>)}</div>
    <Switch label="使用同源服务 /api/chat/completions" checked={live} disabled={busy} onChange={e=>connect(e.target.checked)}/>
    <small>{live?'发送时将把问题交给同源服务。模型、账单和鉴权由宿主管理。':'模拟网络中断与事件重放。用量和费用仅作演示。'}</small>
    <Input aria-label="问题" value={prompt} onChange={e=>set(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&!e.nativeEvent.isComposing)void compare();}}/>
    <div className="rw-pro-row"><Button disabled={busy||!enabled.length||!prompt.trim()} onClick={compare}>开始对比</Button>
      <Button disabled={!busy} variant="outline" onClick={()=>ctl.current?.abort()}>停止生成</Button></div>
    <div className="rw-pro-row"><Switch label="保存模拟问答到本机" disabled={busy||live} checked={local} onChange={e=>remember(e.target.checked)}/>
      <Button size="sm" variant="outline" disabled={busy} onClick={()=>journal.clear().then(()=>{restore([]);refresh(x=>x+1);warn(false);}).catch(()=>warn(true))}>清除本机问答</Button></div>
    {storageError&&<p role="alert">本机存储不可用</p>}
    <Input type="search" aria-label="检索回复" placeholder="检索回复" value={search} onChange={e=>find(e.target.value)}/>
    <div className="wild-cards">{answers.filter(x=>x.text.toLowerCase().includes(search.toLowerCase())).map((r,i)=><article className="rw-suite-panel" key={r.name}>
      <h3>{r.name}</h3><span role="status">{r.state}</span>
      <StreamingMarkdown markdown={r.text} streaming={busy}/>
      {r.tool&&<Collapsible.Root><Collapsible.Trigger>工具请求</Collapsible.Trigger><Collapsible.Panel keepMounted><code>{r.tool}</code></Collapsible.Panel></Collapsible.Root>}
      <small>{r.elapsed} ms · {r.input+r.output} tokens {!live&&'· ¥'+((r.input+r.output)*(i+1)/10000).toFixed(4)}</small>
    </article>)}</div>
    {local&&<Collapsible.Root><Collapsible.Trigger>历史问答 · {history.length}</Collapsible.Trigger>
      <Collapsible.Panel keepMounted>{history.map(m=><p key={m.id}>{m.question} — {m.reply}</p>)}</Collapsible.Panel></Collapsible.Root>}
  </div></KeyboardViewport>;
}
const steps:Step[]=['健康检查','异常分析','修改建议','人工审批','模拟执行','回归验证'].map((id,i)=>({id,approval:i===3}));
const key='wild:run:13';
function create():Run{return {id:crypto.randomUUID(),version:'1',events:[]};}
function read():Run{
  const raw=localStorage.getItem(key);
  if(raw){
    const run=JSON.parse(raw);
    if(run?.version==='1'&&Array.isArray(run.events)&&run.events.every((e:any)=>steps.some(s=>s.id===e?.node)))return run;
  }
  return create();
}
export function Execution(){
  const [past,archive]=useState<Run[]>(()=>{
    try{const data=JSON.parse(localStorage.getItem(key+':past')??'[]');return Array.isArray(data)?data.filter(r=>Array.isArray(r?.events)&&typeof r.id==='string'):[];}catch{return [];}
  });
  const [prior,compare]=useState<Run>();
  const [run,show]=useState(read),[busy,lock]=useState(false),[fail,simulate]=useState(false),[note,say]=useState(''),[frame,seek]=useState<number>();
  const ctl=useRef<AbortController|null>(null);
  useEffect(()=>{
    const sync=(e:StorageEvent)=>{if(e.key===key)show(read());};
    window.addEventListener('storage',sync);return()=>{ctl.current?.abort();window.removeEventListener('storage',sync);};
  },[]);
  const last=run.events.at(-1),at=position(steps,run);
  async function exec(action:'next'|'approve'|'reject'|'retry'){
    if(busy)return;
    lock(true);say('');
    const c=ctl.current=new AbortController();
    try{
      await advance(steps,run,{
        append:async(_id,expected,event)=>{
          await navigator.locks.request(key,()=>{
            const current=localStorage.getItem(key)?read():run;
            if(current.id!==run.id||current.events.length!==expected)throw Error('Stale');
            const next={...current,events:[...current.events,event]};
            localStorage.setItem(key,JSON.stringify(next));show(next);
          });
        },
        execute:async step=>{
          await new Promise(r=>setTimeout(r,350));c.signal.throwIfAborted();
          if(fail)throw Error();
          return {text:step.id+'通过',tokens:128,cost:.002};
        }
      },c.signal,action);
    }catch{say('状态已变化或无法写入，请重新读取');}
    finally{simulate(false);lock(false);}
  }
  return <section className="rw-pro-stack"><h2>Agent 执行中心</h2>
    <small>模拟任务 · {run.id.slice(0,8)} · 运行记录保存在本机</small>
    <div className="rw-pro-row">{steps.map((s,i)=><strong key={s.id} aria-current={at===i?'step':undefined}>{i<at?'✓ ':''}{s.id}</strong>)}</div>
    <div className="rw-pro-row">
      {last?.state==='waiting'?<><Button disabled={busy} onClick={()=>exec('approve')}>批准</Button>
        <Button disabled={busy} variant="outline" onClick={()=>exec('reject')}>拒绝</Button></>:
        <Button disabled={busy||at===steps.length||last?.state==='denied'} onClick={()=>exec(last?.state==='failed'?'retry':'next')}>
          {last?.state==='failed'?'重试节点':at===steps.length?'全部完成':last?.state==='denied'?'已拒绝':'继续执行'}</Button>}
      <Switch label="模拟执行失败" checked={fail} onChange={e=>simulate(e.target.checked)}/>
      <Button variant="outline" disabled={busy} onClick={()=>{show(read());say('');}}>重新读取</Button>
      <Button variant="outline" disabled={busy} onClick={async()=>{
        try{
          await navigator.locks.request(key,()=>{
            const current=read();
            if(current.events.length){
              if(current.id!==run.id||current.events.length!==run.events.length)throw Error();
              const versions=[current,...past].slice(0,10);
              localStorage.setItem(key+':past',JSON.stringify(versions));archive(versions);
            }
            const next=create();localStorage.setItem(key,JSON.stringify(next));show(next);seek(undefined);compare(undefined);
          });
        }catch{say('无法创建任务，请重新读取');}
      }}>新建任务</Button>
    </div>
    <output>{note||last?.state||'就绪'}</output>
    {run.events.length>0&&<DemoSelect label="回放至" value={frame == null ? '' : String(frame)}
      options={[{value:'',label:'实时记录'}, ...run.events.map((e,i)=>({value:String(i+1),label:(i+1)+' · '+e.node+' / '+e.state}))]}
      onValueChange={value=>seek(value?Number(value):undefined)}/>}
    {past.length>0&&<DemoSelect label="对比运行" value={prior?.id??''}
      options={[{value:'',label:'选择历史运行'}, ...past.map(r=>({value:r.id,label:r.id.slice(0,8)+' · '+r.events.length+' 条记录'}))]}
      onValueChange={value=>compare(past.find(r=>r.id===value))}/>}
    {prior&&<DiffView kind="text" before={JSON.stringify(prior.events,null,2)} after={JSON.stringify(run.events,null,2)}/>}
    <ol>{run.events.slice(0,frame).map((e,i)=><li key={i}>{e.text??e.node} · {e.state} · 第 {e.attempt} 次 {e.elapsed!==undefined&&e.elapsed+' ms'} {e.tokens&&e.tokens+' tokens · ¥'+e.cost}</li>)}</ol>
  </section>;
}

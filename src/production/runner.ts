export type RunEvent={node:string;attempt:number;at:number;state:'waiting'|'approved'|'denied'|'started'|'done'|'failed';
  text?:string;tokens?:number;cost?:number;elapsed?:number};
export type Run={id:string;version:string;events:RunEvent[]};
export type Step={id:string;approval?:boolean};
export type Outcome={text:string;tokens?:number;cost?:number};
export interface RunHost{
  /** Atomically append only when the persisted length equals expected. */
  append:(runId:string,expected:number,event:RunEvent)=>Promise<void>;
  execute:(step:Step,key:string,signal:AbortSignal,prior:readonly RunEvent[])=>Promise<Outcome>;
}
export function position(steps:readonly Step[],run:Run){
  const event=run.events.at(-1);
  const index=event?steps.findIndex(x=>x.id===event.node):-1;
  if(event&&index<0)throw Error('Unknown node');
  return event&&event.state!=='done'?index:index+1;
}
/** Host validates identity and approval. A resumed started event uses the same idempotency key. */
export async function advance(steps:readonly Step[],run:Run,host:RunHost,signal:AbortSignal,
  action:'next'|'approve'|'reject'|'retry'='next'){
  if(new Set(steps.map(x=>x.id)).size!==steps.length)throw Error('Duplicate step');
  const step=steps[position(steps,run)],last=run.events.at(-1);
  if(!step||last?.state==='denied')throw Error('Run closed');
  const attempt=last?.node===step.id?last.attempt+Number(last.state==='failed'):1;
  let current=run;
  async function add(state:RunEvent['state'],result?:Outcome,elapsed?:number){
    const event:RunEvent={node:step.id,attempt,at:Date.now(),state,text:result?.text,tokens:result?.tokens,cost:result?.cost,elapsed};
    await host.append(run.id,current.events.length,event);
    current={...current,events:[...current.events,event]};
    return current;
  }
  signal.throwIfAborted();
  if(last?.state==='waiting'){
    if(action!=='approve'&&action!=='reject')throw Error('Decision required');
    return add(action==='approve'?'approved':'denied');
  }
  if(action!==(last?.state==='failed'?'retry':'next'))throw Error('Invalid transition');
  if(step.approval&&(!last||last.state==='done'))return add('waiting');
  if(last?.state!=='started')await add('started');
  const key=JSON.stringify([run.id,run.version,step.id,attempt]);
  let result:Outcome;
  const start=Date.now();
  try{
    signal.throwIfAborted();
    result=await host.execute(step,key,signal,current.events);
  }catch{
    signal.throwIfAborted();
    return add('failed',undefined,Date.now()-start);
  }
  signal.throwIfAborted();
  return add('done',result,Date.now()-start);
}

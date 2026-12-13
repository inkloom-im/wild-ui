export type Page<R>={rows:R[];next?:string;total?:number};
export type FetchPage<Q,R>=(query:Q,cursor:string|undefined,signal:AbortSignal)=>Promise<Page<R>>;

/** One controller per view. Use an account-specific key. Invalidate after writes. */
export class CursorSource<Q,R extends {id:string}>{
  private cache=new Map<string,Page<R>>();
  private active?:AbortController;
  private generation=0;
  constructor(private fetchPage:FetchPage<Q,R>,private key:(query:Q)=>string,private capacity=12){
    if(!Number.isSafeInteger(capacity)||capacity<1)throw RangeError('Invalid page limit');
  }
  cancel(){this.active?.abort();this.generation++;}
  invalidate(){this.cancel();this.cache.clear();}
  async read(query:Q,cursor?:string){
    this.cancel();
    const stamp=this.generation;
    const key=JSON.stringify([this.key(query),cursor??null]);
    const cached=this.cache.get(key);
    if(cached){this.cache.delete(key);this.cache.set(key,cached);return cached;}
    const ctl=this.active=new AbortController();
    const page=await this.fetchPage(query,cursor,ctl.signal);
    ctl.signal.throwIfAborted();
    if(stamp!==this.generation)throw new DOMException('Obsolete page','AbortError');
    if(page.next!==undefined&&(!page.next||page.next===cursor)
      ||new Set(page.rows.map(row=>row.id)).size!==page.rows.length)throw Error('Invalid page');
    if(this.cache.size>=this.capacity)this.cache.delete(this.cache.keys().next().value!);
    this.cache.set(key,page);
    return page;
  }
}

export type Edit<R>={before:R;after:R};
export type Failure<R>=Edit<R>&{message:string;remote?:R};
export type Save<R>=(change:Edit<R>,signal:AbortSignal)=>Promise<{saved:R}|{message:string;remote?:R}>;
/** Resolve per-row outcomes. Keep revision checks and idempotency in the host. */
export async function saveBatch<R extends {id:string}>(changes:Edit<R>[],save:Save<R>,signal:AbortSignal){
  if(new Set(changes.map(x=>x.before.id)).size!==changes.length||changes.some(x=>x.after.id!==x.before.id))
    throw Error('Invalid batch');
  const saved:R[]=[],failed:Failure<R>[]=[];
  for(const edit of changes){
    signal.throwIfAborted();
    try{
      const result=await save(edit,signal);
      if('saved' in result){
        if(result.saved.id!==edit.before.id)throw Error('Invalid response');
        saved.push(result.saved);
      }else failed.push({...edit,...result});
    }catch{signal.throwIfAborted();failed.push({...edit,message:'Save failed'});}
  }
  return {saved,failed};
}
export class History<T>{
  private past:T[]=[];
  private future:T[]=[];
  constructor(public value:T,private limit=50){}
  get canUndo(){return !!this.past.length;}
  get canRedo(){return !!this.future.length;}
  push(next:T){
    if(Object.is(this.value,next))return;
    this.future=[];
    this.past.push(this.value);
    if(this.past.length>this.limit)this.past.shift();
    this.value=next;
  }
  undo(){if(this.canUndo){this.future.push(this.value);this.value=this.past.pop()!;}return this.value;}
  redo(){if(this.canRedo){this.past.push(this.value);this.value=this.future.pop()!;}return this.value;}
}

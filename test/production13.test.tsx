import {it,expect,vi} from 'vitest';
import {advance,compileQuery,CursorSource,History,operators,peaks,saveBatch,validGroup,type Group,type Run,type RunHost} from '../src/production';
import {createChatStream,type ChatEvent} from '../src/chat-provider';

const fields=[{key:'v',type:'number',label:'Value'},{key:'name',type:'text',label:'Name'},{key:'date',type:'date',label:'Date'}] as const;
for(const [op,index] of operators.map((op,i)=>[op,i] as const)){
  for(const v of [0,1,2,3,12,-2,null,NaN,Infinity]){
    it('compares '+op+' with '+String(v),()=>{
      const values=[2,12,-2];
      const expected=Number.isFinite(v)&&[v===2,values.includes(v!),v!>2,v!<2,v!>=2,v!<=2][index];
      const predicate=compileQuery({join:'and',items:[{field:'v',op,value:'2'}]},fields);
      expect(predicate({v})).toBe(expected);
    });
  }
}
for(const v of [null,{},[],true,1,'',undefined,{join:'all',items:[]},{join:'and',items:null},
  {join:'and',items:[{field:'secret',value:'abc',op:'eq'}]},
  {join:'or',items:[{field:'v',value:'abc',op:'eq'}]},
  {join:'and',items:[{field:'date',value:'2026-02-29',op:'eq'}]},
  {join:'or',items:[{field:'name',value:'A'.repeat(257),op:'contains'}]},
  {join:'and',items:Array(65).fill({field:'v',op:'eq',value:'1'})}]){
  it('rejects saved query '+JSON.stringify(v)?.slice(0,72),()=>{
    expect(validGroup(v,fields)).toBe(false);expect(()=>compileQuery(v as Group,fields)).toThrow();
  });
}
it('ignores empty conditions inside nested OR',()=>{
  const f=compileQuery({join:'or',items:[{join:'and',items:[]},{field:'name',value:'AT',op:'contains'}]},fields);
  expect(f({name:'Atlas'})).toBe(true);expect(f({name:'test'})).toBe(false);
});
for(const budget of [4,5,6,11,32,100,360,1024])for(const n of [0,1,5,50,1000,10001]){
  it('preserves endpoints and extremes '+n+' at '+budget,()=>{
    const points=Array.from({length:n},(_,i)=>({i,value:Math.sin(i)}));
    const sampled=peaks(points,budget,p=>p.value);
    expect(sampled.length).toBeLessThanOrEqual(budget);
    expect(sampled[0]).toEqual(points[0]);expect(sampled.at(-1)).toEqual(points.at(-1));
    expect(sampled.every((d,i)=>i===0||d.i>sampled[i-1].i)).toBe(true);
    for(const op of [Math.min,Math.max])expect(op(...sampled.map(x=>x.value))).toBe(op(...points.map(x=>x.value)));
  });
}
it('cancels obsolete pages even if the transport does not honor abort',async()=>{
  const load=vi.fn(async(q:string)=>({rows:[{id:q}]}));
  const source=new CursorSource(load,String,2);
  const first=source.read('1');await source.read('2');
  await expect(first).rejects.toMatchObject({name:'AbortError'});
  await source.read('2');expect(load).toHaveBeenCalledTimes(2);
  source.invalidate();await source.read('2');expect(load).toHaveBeenCalledTimes(3);
});
it('separates cursors and evicts least recently used pages',async()=>{
  const get=vi.fn(async()=>({rows:[{id:'a'}]}));
  const source=new CursorSource(get,String,2);
  for(const cursor of ['a','b','a','c','b'])await source.read('q',cursor);
  expect(get).toHaveBeenCalledTimes(4);
});
it('rejects nonadvancing cursors',async()=>{
  const source=new CursorSource(async()=>({rows:[],next:'a'}),String);
  await expect(source.read('q','a')).rejects.toThrow('Invalid page');
});
it('keeps conflict data and retries only failed edits',async()=>{
  const rows=['a','b','c'].map(id=>({before:{id},after:{id}}));
  const signal=new AbortController().signal;
  const result=await saveBatch(rows,async ({after})=>{
    if(after.id==='b')return {message:'Conflict',remote:after};
    if(after.id==='c')throw Error();
    return {saved:after};
  },signal);
  expect(result.saved).toEqual([{id:'a'}]);expect(result.failed[0].remote).toEqual({id:'b'});
  expect((await saveBatch(result.failed,async r=>({saved:r.after}),signal)).saved).toEqual([{id:'b'},{id:'c'}]);
});
it('limits undo and cuts the redo branch',()=>{
  const h=new History(0,2);h.push(1);h.push(2);h.push(3);
  expect(h.undo()).toBe(2);expect(h.undo()).toBe(1);expect(h.canUndo).toBe(false);
  expect(h.redo()).toBe(2);h.push(4);expect(h.canRedo).toBe(false);
});
it('checks expected revision before approving or executing',async()=>{
  const steps=[{id:'action',approval:true}],s=new AbortController().signal;
  let n=0;
  const host:RunHost={append:async(_,version)=>{if(version!==n)throw Error('Conflict');n++;},execute:vi.fn(async()=>({text:'ok'}))};
  const wait=await advance(steps,{id:'x',version:'1',events:[]},host,s);
  await expect(advance(steps,wait,host,s)).rejects.toThrow('Decision');
  const approved=await advance(steps,wait,host,s,'approve');
  await expect(advance(steps,wait,host,s,'approve')).rejects.toThrow('Conflict');
  expect(host.execute).not.toHaveBeenCalled();
  const done=await advance(steps,approved,host,s);
  expect(done.events.at(-1)?.text).toBe('ok');
  await expect(advance(steps,done,host,s)).rejects.toThrow('closed');
});
it('retains idempotency key on resume and increments attempt only on retry',async()=>{
  const run:Run={id:'r',version:'1',events:[{node:'n',state:'started',at:1,attempt:1}]};
  const keys:string[]=[],s=new AbortController().signal;
  const host:RunHost={append:async()=>{},execute:async(_,key)=>{keys.push(key);throw Error();}};
  const failed=await advance([{id:'n'}],run,host,s);
  await advance([{id:'n'}],failed,host,s,'retry');
  expect(keys.map(k=>JSON.parse(k))).toEqual([['r','1','n',1],['r','1','n',2]]);
});
const stream=(body:string)=>new Response(body,{headers:{'content-type':'text/event-stream'}});
const request={messages:[],attempt:1,signal:new AbortController().signal};
for(const protocol of ['openai','anthropic'] as const){
  it('resumes only identified '+protocol+' events without duplicate output',async()=>{
    const events:ChatEvent[]=[];
    const text=(id:string)=>'id: '+id+'\r\ndata: '+JSON.stringify(protocol==='openai'?{choices:[{delta:{content:id}}]}:{type:'content_block_delta',delta:{type:'text_delta',text:id}})+'\r\n\r\n';
    const send=vi.fn<typeof fetch>(async(_,opts)=>{
      const headers=new Headers(opts?.headers);
      expect(headers.get('Idempotency-Key')).toBe('r');
      if(!headers.has('Last-Event-ID'))return stream(text('1'));
      expect(headers.get('Last-Event-ID')).toBe('1');
      return stream(text('1')+text('2')+'data: {"usage":{"input_tokens":3}}\n\ndata: [DONE]\n\n');
    });
    let result='';
    for await(const part of createChatStream({protocol,model:'M',request:send,onEvent:e=>events.push(e),resume:{requestId:'r',attempts:1}})(request))result+=part;
    expect(result).toBe('12');expect(send).toHaveBeenCalledTimes(2);
    expect(events).toMatchObject([{type:'resume',cursor:'1'},{type:'usage',input:3}]);
  });
}
it('never retries an unidentified partial completion',async()=>{
  const send=vi.fn(async()=>stream('data: {"choices":[{"delta":{"content":"partial"}}]}\n\n'));
  const iter=createChatStream({model:'M',request:send,resume:{attempts:1,requestId:'x'}})(request);
  expect((await iter.next()).value).toBe('partial');
  await expect(iter.next()).rejects.toThrow('Incomplete');expect(send).toHaveBeenCalledTimes(1);
});

it('resumes from the last complete frame when a network cut truncates JSON',async()=>{
  const send=vi.fn(async()=>stream('id: a\ndata: {"choices":[{"delta":{"content":"once"}}]}\n\nid: b\ndata: {"ch'))
    .mockImplementationOnce(async()=>stream('id: a\ndata: {"choices":[{"delta":{"content":"once"}}]}\n\nid: b\ndata: {"ch'));
  send.mockImplementationOnce(async()=>stream('id: b\ndata: {"choices":[{"delta":{"content":" end"}}]}\n\ndata: [DONE]\n\n'));
  let text='';
  for await(const delta of createChatStream({model:'a',request:send,resume:{attempts:1,requestId:'u'}})(request))text+=delta;
  expect(text).toBe('once end');
});

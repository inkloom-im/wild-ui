import {it,expect,vi,afterEach} from 'vitest';
import {render,screen,cleanup,act,renderHook,waitFor} from '@testing-library/react';
import {renderToString} from 'react-dom/server';
import {mergeText,createRegistry,reorder,createSystem,systemTokens,networkChannel,startSession,reconcile,parseRevision,browserChannel,
  type Blueprint,type Channel,type Revision} from '../src/platform/core';
import {WildProvider,useSystem,useSharedDocument,BlueprintView,type Plugin} from '../src/platform/react';
import {useLocale,useDensity} from '../src';

afterEach(()=>{cleanup();vi.unstubAllGlobals();});
const string=(v:unknown):v is string=>typeof v==='string';
const base={version:1,value:'ab',author:'Ada'};
const session={...startSession(base),draft:'xab',dirty:true};
it('independent insertions merge and overlapping edits stay explicit',()=>{
  expect(mergeText('ab','xab','aby')).toEqual({merged:true,value:'xaby'});
  expect(mergeText('ab','ax','ay')).toEqual({merged:false});
  expect(mergeText('ab','hello','hello')).toEqual({merged:true,value:'hello'});
});
for(const [original,local,remote,result] of [
  ['ab','a','xab','xa'],['ab','cab','ac','cac'],['abc','bc','ab','b'],
  ['🙂猫','🙂狗','猫🙂猫','猫🙂狗'],['a\nb','A\nb','a\nB','A\nB'],
  ['12345','1A345','123B5','1A3B5']
]){
  it('merges disjoint edits '+original+' / '+local,()=>{
    expect(mergeText(original,local,remote)).toEqual({merged:true,value:result});
    expect(mergeText(original,remote,local)).toEqual({merged:true,value:result});
  });
}
it('ignores out of order reads and retains both drafts on conflict',()=>{
  const conflict=reconcile(session,{...base,version:4,value:'yab'},mergeText);
  expect(conflict.draft).toBe('xab');expect(conflict.conflict?.value).toBe('yab');
  expect(reconcile(conflict,{...base,version:3})).toBe(conflict);
});
for(const raw of [null,undefined,false,-1,{...base,version:-1},{...base,version:1.5},{...base,value:3},{...base,author:false}]){
  it('rejects malformed revision '+JSON.stringify(raw),()=>expect(()=>parseRevision(raw,string)).toThrow());
}
it('browser storage is scoped and validates before display',async()=>{
  const ch=browserChannel('a','notes','name','',string);
  const key='wild:room:'+JSON.stringify(['a','notes']);
  localStorage.setItem(key,JSON.stringify(base));
  const signal=new AbortController().signal;
  expect(await ch.read(signal)).toEqual(base);
  expect((await browserChannel('b','notes','name','',string).read(signal)).value).toBe('');
  localStorage.removeItem(key);
});
for(const endpoint of ['https://host/room','//host','/api/../a','/a#1','/api?value=x','file:','javascript:','/\\x']){
  it('rejects invalid workspace endpoint '+endpoint,()=>expect(()=>networkChannel(endpoint,string)).toThrow());
}
it('conflict response uses returned revision with a quoted if-match value',async()=>{
  const send=vi.fn(async()=>new Response(JSON.stringify(base),{status:412}));vi.stubGlobal('fetch',send);
  const result=await networkChannel('/api/test',string).write(0,'abc',new AbortController().signal);
  expect(result).toEqual({ok:false,current:base});
  expect(send).toHaveBeenCalledWith('/api/test',expect.objectContaining({method:'PUT',headers:expect.objectContaining({'If-Match':'"0"'})}));
});
it('a delayed read never leaks the previous account',async()=>{
  let late!:(next:Revision<string>)=>void;
  const unsubscribe=vi.fn();
  const first:Channel<string>={read:()=>new Promise(ok=>{late=ok;}),write:vi.fn(),subscribe:()=>unsubscribe};
  const second={...first,read:async()=>({...base,value:'second'})};
  const hook=renderHook((ch:Channel<string>)=>useSharedDocument(ch),{initialProps:first});
  hook.rerender(second);expect(unsubscribe).toHaveBeenCalled();
  await waitFor(()=>expect(hook.result.current.session?.draft).toBe('second'));
  await act(async()=>late(base));expect(hook.result.current.session?.draft).toBe('second');
});
it('retains unsaved content on failed save and retries safely',async()=>{
  const write=vi.fn().mockRejectedValueOnce(Error('offline')).mockResolvedValueOnce({ok:true,current:{...base,version:2,value:'mine'}});
  const channel:Channel<string>={read:async()=>base,write,subscribe:()=>()=>{}};
  const hook=renderHook(()=>useSharedDocument(channel));
  await waitFor(()=>expect(hook.result.current.session?.draft).toBe('ab'));
  act(()=>hook.result.current.change('mine'));await act(()=>hook.result.current.save());
  expect(hook.result.current.error).toBe('write');expect(hook.result.current.session?.draft).toBe('mine');
  await act(()=>hook.result.current.save());expect(hook.result.current.session?.dirty).toBe(false);
});
const plugin:Plugin={kind:'note',label:'Note',version:2,fields:[{key:'body',label:'Text',initial:'Hello'}],
  migrate:(_,raw)=>({body:(raw as {text:string}).text}),render:({block})=><p>{block.settings.body}</p>};
const registry=createRegistry([plugin]);
const board:Blueprint={schema:2,title:'Review',blocks:[registry.make('note','first'),registry.make('note','second')]};
it('migrates imported plugin data and renders escaped content on the server',()=>{
  const old={...board,blocks:[{...board.blocks[0],version:1,settings:{text:'<script>hello</script>'}}]};
  const plan=registry.parse(old);
  expect(plan.blocks[0].version).toBe(2);
  expect(renderToString(<BlueprintView value={plan} registry={registry}/>)).toContain('&lt;script&gt;');
});
for(const update of [{span:3},{kind:'unknown'},{kind:'constructor'},{version:0},{version:3},{id:'second'},
  {settings:{body:'',path:'file'}},{settings:{body:null}},{settings:{body:'x'.repeat(8193)}},{id:'../file'}]){
  it('rejects invalid layout '+JSON.stringify(update).slice(0,44),()=>{
    const next={...board,blocks:[{...board.blocks[0],...update},board.blocks[1]]};
    expect(()=>registry.parse(next)).toThrow();expect(registry.isBlueprint(next)).toBe(false);
  });
}
it('rejects ambiguous block contracts',()=>{
  expect(()=>createRegistry([plugin,plugin])).toThrow();
  expect(()=>createRegistry([{...plugin,fields:[...plugin.fields,...plugin.fields]}])).toThrow();
});
it('reorders without mutating saved templates',()=>{
  expect(reorder(board,0,1).blocks.map(x=>x.id)).toEqual(['second','first']);
  expect(reorder(board,0,8)).toBe(board);expect(board.blocks[0].id).toBe('first');
});
it('inherits provider settings while scoping overrides',()=>{
  function Read(){return <span>{useLocale()} / {useDensity(true)} / {useSystem().mode}</span>;}
  render(<WildProvider system={{locale:'en-US',mode:'dark'}}><Read/><WildProvider system={{density:'spacious'}}><Read/></WildProvider></WildProvider>);
  expect(screen.getByText('en-US / comfortable / dark')).toBeTruthy();
  expect(screen.getByText('en-US / spacious / dark')).toBeTruthy();
});
it('reduces only default Wild panel offsets and preserves custom theme depth',()=>{
  const baseline = createSystem();
  expect(baseline.light.shadow).toBe(3);
  const wild = createSystem({wildness:'wild', dark:{...baseline.dark, shadow:6}});
  expect(wild.light.shadow).toBe(1);
  expect(systemTokens(wild,'dark')['--rw-panel-edge']).toBe('6px 6px 0 var(--rw-frame)');
});
it('creates a distinct token set with legacy variables for each mode',()=>{
  const theme=createSystem();
  expect(systemTokens(theme,'light')['--rw-accent']).not.toBe(systemTokens(theme,'dark')['--rw-accent']);
  expect(systemTokens(theme,'dark')['--rw-color-action']).toBe('var(--rw-action-face)');
});

it('preserves typing while a previous edit is in flight',async()=>{
  let finish!:(result:{ok:boolean;current:Revision<string>})=>void;
  const channel:Channel<string>={read:async()=>base,write:()=>new Promise(ok=>{finish=ok;}),subscribe:()=>()=>{}};
  const hook=renderHook(()=>useSharedDocument(channel));
  await waitFor(()=>expect(hook.result.current.session?.draft).toBe('ab'));
  act(()=>hook.result.current.change('first'));
  let saving!:Promise<void>;
  act(()=>{saving=hook.result.current.save();});
  act(()=>hook.result.current.change('second'));
  await act(async()=>{finish({ok:true,current:{...base,value:'first',version:2}});await saving;});
  expect(hook.result.current.session).toMatchObject({base:{version:2,value:'first'},dirty:true,draft:'second'});
});

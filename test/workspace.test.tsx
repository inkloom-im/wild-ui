import {expect,it,vi} from 'vitest';
import {axis} from '../src/workspace/windows';
import {flatten} from '../src/workspace/matrix';
import {calculate,formTypes,verifyRule,type Formula} from '../src/workspace/rules';
import {uniqueTags} from '../src/workspace/controls';
import {excelDay,letter,workbook} from '../src/workspace/xlsx';
import {parseArchive,hits,serialize} from '../src/workspace/archive';
import {splitBlocks} from '../src/workspace/format';
import {agentTemplate,attempt,copies,mapped,policy} from '../src/workspace/flow';
import {flowLayers} from '../src/suite/studio';
import {bindings,layoutFor} from '../src/workspace/desk';
import {ranges,sampled} from '../src/workspace/insights';

const rows=[{id:'a'},{id:'b',parentId:'a'},{id:'c',parentId:'b'},{id:'d'},{id:'e',parentId:'missing'}];
for(const [closed,expected] of [['','abcde'],['a','ade'],['b','abde'],['c','abcde'],['ab','ade'],['d','abcde']]){
  it('flattens tree with '+closed+' collapsed',()=>expect(flatten(rows,new Set(closed)).map(x=>x.row.id).join('')).toBe(expected));
}
it('finds cycles disconnected from roots',()=>expect(()=>flatten([{id:'a',parentId:'a'}],new Set())).toThrow());
it('rejects duplicate rows',()=>expect(()=>flatten([...rows,...rows],new Set())).toThrow());
const model=axis(100000,i=>i%2?32:64);
for(const [offset,index] of [[-4,0],[0,0],[1,0],[63.999,0],[64,1],[95,1],[96,2],[159,2],[160,3],[191,3],[192,4],[4799904,99998],[4799999,99999],[4800000,99999]]){
  it('locates a variable-height row at '+offset,()=>expect(model.find(offset)).toBe(index));
}
for(const frozen of [0,1,3])for(const pos of [0,72,2400000,4799900]){
  it('bounds virtual window at '+pos+' with '+frozen+' frozen',()=>{
    const indexes=model.visible(pos,500,frozen);
    expect(indexes).toContain(model.find(pos));expect(indexes).toContain(model.find(pos+500));
    expect(indexes.length).toBeLessThan(26);expect(indexes.slice(0,frozen)).toEqual(Array.from({length:frozen},(_,i)=>i));
    expect(new Set(indexes).size).toBe(indexes.length);
  });
}
it('handles zero items',()=>expect(axis(0,()=>1).visible(0,100)).toEqual([]));
it('clamps invalid heights',()=>expect(axis(3,i=>[NaN,-3,Infinity][i]).total).toBe(97));
for(const [n,s] of [[0,'A'],[1,'B'],[25,'Z'],[26,'AA'],[51,'AZ'],[52,'BA'],[99,'CV'],[255,'IV'],[675,'YZ'],[701,'ZZ'],[702,'AAA'],[16383,'XFD']] as const)
  it('encodes spreadsheet column '+s,()=>expect(letter(n)).toBe(s));
for(const n of [-1,1.5,NaN,Infinity,16384])it('rejects column '+n,()=>expect(()=>letter(n)).toThrow());
for(const [n,epoch,date] of [[0,false,'1899-12-31'],[1,false,'1900-01-01'],[1.5,false,'1900-01-01T12:00:00'],
  [59,false,'1900-02-28'],[61,false,'1900-03-01'],[1462,false,'1904-01-01'],[0,true,'1904-01-01'],[59,true,'1904-02-29'],
  [60,true,'1904-03-01'],[25569,false,'1970-01-01'],[25569.75,false,'1970-01-01T18:00:00'],[2958465,false,'9999-12-31']] as const)
  it('reads day '+n+' using 1904='+epoch,()=>expect(excelDay(n,epoch)).toBe(date));
for(const n of [-1,60,60.99,NaN,Infinity,2958466])it('rejects spreadsheet date '+n,()=>expect(()=>excelDay(n)).toThrow());
for(const name of ['',' ','a:b','?','a/b','[x]','*','a'.repeat(32),'a\\b'])
  it('rejects sheet '+JSON.stringify(name),async()=>expect(workbook([{name,rows:[]}])).rejects.toThrow());
it('rejects duplicate sheets ignoring case',async()=>expect(workbook([{name:'A',rows:[]},{name:' a ',rows:[]}])).rejects.toThrow());
it('writes a multi-sheet archive',async()=>expect((await workbook([{name:'模型',rows:[[1,2,false,'=1+1']]},{name:'Plan',rows:[['<tag>']]}])).size).toBeGreaterThan(500));
for(const [a,b,results] of [[3,2,[5,1,6,1.5,2,3]],[-3,2,[-1,-5,-6,-1.5,-3,2]],[0,0,[0,0,0,null,0,0]],[.1,.2,[.3,-.1,.02,.5,.1,.2]]] as const){
  (['+','-','*','/','min','max'] as const).forEach((op,i)=>it('calculates '+a+op+b,()=>expect(calculate(op,a,b)).toBe(results[i])));
}
for(const op of ['**','constructor','__proto__','eval','%','&&',''])it('blocks expression operator '+op,()=>{
  const formula={left:'a',right:'b',op} as Formula;
  expect(calculate(formula.op,1,2)).toBeNull();
  expect(()=>verifyRule({key:'c',format:'number',title:'C',formula},new Set(['a','b']))).toThrow();
});
for(const key of ['constructor','prototype.x','__proto__','toString','a-b','1',''])it('rejects invalid nested key '+key,()=>{
  expect(()=>verifyRule({key:'a',title:'A',format:'list',itemFields:[{key,title:'B'}]},new Set())).toThrow();
});
it('generates nested conditional submission types',()=>expect(formTypes([{key:'team.id',title:'ID',format:'number',depends:'enabled'}])).toContain('"team"?:'));
for(const separator of [',','，','\n','\r\n'])it('deduplicates pasted tags '+JSON.stringify(separator),()=>expect(uniqueTags(['a'],[' a ',' b ','c','b'].join(separator),2)).toEqual(['a','b']));
const entry={id:'e',question:'Atlas',reply:'<script>Hi</script>',elapsed:1,status:'done' as const};
const thread={id:'t',name:'My chat',group:'g',entries:[entry],head:'e'};
for(const [key,v] of Object.entries({status:'fake',id:'',question:1,reply:[],parent:'e',elapsed:-1})){
  it('rejects malformed turn '+key,()=>expect(()=>parseArchive([{...thread,entries:[{...entry,[key]:v}]}])).toThrow());
}
for(const [key,v] of Object.entries({entries:1,id:null,name:[],head:'missing',group:0})){
  it('rejects malformed thread '+key,()=>expect(()=>parseArchive([{...thread,[key]:v}])).toThrow());
}
it('rejects duplicate threads',()=>expect(()=>parseArchive([thread,thread])).toThrow());
it('stops in-flight restored turns',()=>expect(parseArchive([{...thread,entries:[{...entry,status:'running'}]}])[0].entries[0].status).toBe('stopped'));
it('escapes HTML exports',()=>expect(serialize([thread],'html')).not.toContain('<script>'));
it('retains JSON data',()=>expect(parseArchive(JSON.parse(serialize([thread],'json')))[0].head).toBe('e'));
it('searches 5000 messages',()=>expect(hits([{...thread,entries:Array.from({length:5000},(_,i)=>({...entry,id:String(i)}))}],'aTLas')).toHaveLength(5000));
for(const marker of ['~~~',String.fromCharCode(96).repeat(3),'$$'])it('isolates fenced '+marker,()=>{
  const body=['head',marker,'text',marker,'tail'].join('\n');expect(splitBlocks(body)).toEqual(['head\n',marker+'\ntext\n'+marker,'tail']);
});
for(const k of ['coding','research','content','multi'] as const){
  it('schedules '+k+' template',()=>expect(flowLayers(agentTemplate(k)).flat()).toHaveLength(4));
  it('duplicates '+k+' connections',()=>{
    const nodes=agentTemplate(k);let i=0;
    const sub=copies(nodes,nodes.map(x=>x.id),()=>String(i++ +10));expect(sub[1].after).toEqual(['10']);expect(nodes[1].after).toEqual(['0']);
  });
}
for(const v of [-1,.1,6,Infinity,NaN])it('rejects retries '+v,()=>expect(()=>policy({retries:v})).toThrow());
for(const v of [0,-1,.1,300001,Infinity,NaN])it('rejects timeout '+v,()=>expect(()=>policy({timeoutMs:v})).toThrow());
it('maps only numbered inputs',()=>expect(mapped('{{0}} {{iteration}} {{bad}} {{2}}',[{text:'one'}],2)).toBe('one 2 {{bad}} '));
it('retries once after a rejected attempt',async()=>{
  const fn=vi.fn().mockRejectedValueOnce(new Error()).mockResolvedValue({text:'ok'});
  expect((await attempt({retries:1},new AbortController().signal,fn)).text).toBe('ok');expect(fn).toHaveBeenCalledTimes(2);
});
it('times out non-cooperative work',async()=>expect(attempt({timeoutMs:3},new AbortController().signal,()=>new Promise(()=>{}))).rejects.toThrow('Timeout'));
it('aborts without retry',async()=>{
  const c=new AbortController(),fn=vi.fn(async()=>{c.abort();return {text:'unused'};});
  await expect(attempt({retries:4},c.signal,fn)).rejects.toThrow();expect(fn).toHaveBeenCalledTimes(1);
});
const files=['a','b','c'].map(id=>({id,folder:'src',text:'',name:id}));
it('repairs corrupted tab layouts',()=>expect(layoutFor(files,{tabs:[['a','a','deleted'],['a','b']]}).tabs).toEqual([['a'],['b']]));
it('rejects duplicate file IDs',()=>expect(()=>layoutFor([...files,...files])).toThrow());
for(const key of ['k','K','save','!'])it('rejects invalid or reserved shortcut '+key,()=>expect(bindings([{id:'save',label:'Save',key}],'k').size).toBe(1));
for(const limit of [2,5,100,360,500]){
  it('samples with boundary preservation '+limit,()=>{
    const result=sampled(Array.from({length:400},(_,i)=>i),limit);
    expect(result.length).toBe(Math.min(limit,400));expect(result[0]).toBe(0);expect(result.at(-1)).toBe(399);
  });
}
it('tracks positive and negative cumulative ranges',()=>expect(ranges([5,-10,2].map(value=>({id:String(value),value,label:'x'})))).toMatchObject({low:-5,high:5,total:-3,starts:[0,5,-5]}));

import {test,expect} from 'vitest';
import {parseDelimited} from '../src/suite/import';
import {nested,formSchema,validateEntry} from '../src/suite/builder';
import {snap,shortcutIssues} from '../src/suite/dock';
import {historyFor,messagesFor,type ChatEntry} from '../src/suite/chat';
import {contrastRatio,flowLayers,type FlowNode} from '../src';
import {sampleRows} from '../src/suite/plot';

const formats={
  phone:[['+86 (138) 1234-1234','1234567'],['1','extension','1234567890123456']],
  money:[['0','0.05','999999999999.99'],['-1','1.123','1,5','1234567890123']],
  percent:[['0','100','50.25'],['-0.01','100.01','4%']],
  ip:[['0.0.0.0','255.255.255.255'],['127.1','01.2.3.4','256.0.0.1','::1']],
  date:[['2024-02-29','2026-12-13'],['2025-02-29','2026-04-31','2020-15-01','24-1-1']],
  number:[['-2.3','12'],['NaN','Infinity','1e2','1.2.3']]
};
for(const key of Object.keys(formats) as (keyof typeof formats)[]){
  const [yes,no]=formats[key];
  for(const value of [...yes,...no])test(key+' '+value,()=>expect(validateEntry(key,value)).toBe(yes.includes(value)));
}
for(const format of [...Object.keys(formats),'list','select','text'])test('schema round trip '+format,()=>{
  const fields=[{key:'field',title:'Test',format,required:true,section:'test'}];
  expect(formSchema(JSON.parse(JSON.stringify(formSchema(fields))))).toMatchObject(fields);
});
const base={key:'a',title:'Demo',format:'text'};
test.each([{key:'__proto__'},{key:'constructor'},{key:'1'},{format:'oops'},{span:3},{depends:'a'},{section:null},{options:[2]},{computed:['x','y']}])('reject schema %j',patch=>{
  expect(()=>formSchema([{...base,...patch}])).toThrow();
});
test.each([
  ['\uFEFFa,b\r\n1,2',[['a','b'],['1','2']]],
  ['"a,b","c""d"',[['a,b','c"d']]],
  ['x,\r1,2\r',[['x',''],['1','2']]],
  ['"a\nb",',[['a\nb','']]],
  ['""',[['']]],['',[]],['a,b\n\n',[['a','b'],['']]]
] as [string,string[][]][])('read CSV %j',(input,result)=>expect(parseDelimited(input)).toEqual(result));
test('read TSV',()=>expect(parseDelimited('a,b\tx','\t')).toEqual([['a,b','x']]));
test.each(['"abc','"a"tail',','.repeat(256)])('invalid CSV %s',source=>expect(()=>parseDelimited(source)).toThrow());
test('cell limit',()=>expect(()=>parseDelimited('x\n'.repeat(100001))).toThrow());
test('contrast extremes',()=>expect(contrastRatio('#FFFFFF','#000000')).toBe(21));
test.each(['#aabbcc','#af3422','#777777'])('contrast symmetry %s',color=>{
  expect(contrastRatio(color,color)).toBe(1);
  expect(contrastRatio(color,'#fafafa')).toEqual(contrastRatio('#fafafa',color));
});
test.each(['#123','#abcdef11','red','000000'])('no ambiguous colors %s',x=>expect(()=>contrastRatio(x,'#ffffff')).toThrow());
const a:FlowNode={id:'a',title:'A',input:'',after:[],x:1,y:1,kind:'step'};
test('a join waits for both parents',()=>{
  const b={...a,id:'b'},c={...a,id:'c',after:['a','b']};
  expect(flowLayers([c,a,b])).toEqual([[a,b],[c]]);
});
test.each([{after:['a']},{after:['b']},{after:['a','a']},{x:NaN},{y:30000},{repeat:0},{repeat:21},{repeat:1.5},{id:''}])('reject flow %j',patch=>expect(()=>flowLayers([{...a,...patch}])).toThrow());
test('duplicate nodes',()=>expect(()=>flowLayers([a,a])).toThrow());
test('cyclic pair',()=>expect(()=>flowLayers([{...a,after:['b']},{...a,id:'b',after:['a']}])).toThrow());
test.each([-1,0,3.7,12,14,50,NaN])('snap width %s',w=>{
  const result=snap({x:11,y:-1,h:30,w});
  expect(result.x+result.w).toBe(12);expect(result.w).toBeGreaterThanOrEqual(3);
  expect(result.h).toBe(16);expect(result.y).toBe(0);
});
test('shortcut conflicts',()=>expect(shortcutIssues(['a','A','tab','b'].map(id=>({id,label:id,group:'',content:null,shortcut:id})))).toEqual(['a','tab']));
const first:ChatEntry={id:'a',question:'q',reply:'r',elapsed:1,status:'done'};
const path=[first,{...first,id:'b',parent:'a'},{...first,id:'c',parent:'a'}];
test('branch history',()=>expect(historyFor(path,'c')).toEqual([first,path[2]]));
test('unknown version',()=>expect(historyFor(path,'gone')).toEqual([]));
test('cyclic storage',()=>expect(historyFor([{...first,parent:'a'}],'a')).toHaveLength(1));
test('budget keeps current',()=>expect(messagesFor(path,'today',0,'recent').items).toEqual([{role:'user',content:'today'}]));
test('allow full history',()=>expect(messagesFor(path,'today',1,'full').items).toHaveLength(7));
test('ignore history',()=>expect(messagesFor(path,'today',100,'none').items).toHaveLength(1));
test('sample preserves spikes, events and endpoints',()=>{
  const data=Array.from({length:10000},(_,i)=>({label:String(i),values:[i===255?999:0,i===151?-200:null],event:i===445?'deploy':undefined}));
  const sample=sampleRows(data,80);
  expect(sample.length).toBeLessThan(180);
  expect(sample.map(x=>x.label)).toEqual(expect.arrayContaining(['0','255','151','445','9999']));
});

test('nested objects contain editable rows',()=>{
  const fields=[{key:'access.zone.models',title:'Models',format:'list',required:true}];
  expect(formSchema(formSchema(fields))).toMatchObject(fields);
  expect(nested([['access.zone.models',[{id:'1',value:'Nova'}]]])).toEqual({access:{zone:{models:[{id:'1',value:'Nova'}]}}});
  expect(()=>formSchema([{...base,key:'a.__proto__.test'}])).toThrow();
  expect(()=>formSchema([base,{...base,key:'a.b'}])).toThrow();
});

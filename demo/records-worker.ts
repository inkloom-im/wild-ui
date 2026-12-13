import {compileQuery,type Field,type Group} from '../src/production/query';
import {parseDelimited} from '../src/suite/import';
import {tableCsv} from '../src/table-csv';
export type RecordRow={id:string;name:string;calls:number;rate:number;date:string;revision:number};
export type RequestData={op:'read'|'save'|'export'|'import';cursor?:string;fields:Field[];query:Group;
  edit?:{before:RecordRow;after:RecordRow};csv?:string;conflict?:boolean};
const changed=new Map<string,RecordRow>();
const dates=Array.from({length:30},(_,i)=>new Date(Date.now()-86400000*i).toISOString().slice(0,10));
function model(i:number):RecordRow{
  return changed.get(String(i))??{id:String(i),name:'Atlas '+i,calls:i*7919%50000,rate:i*37%101/10,date:dates[i%30],revision:1};
}
function processPage(data:RequestData){
  if(data.op==='save'){
    const {before,after}=data.edit!;
    const remote=model(Number(before.id));
    if(data.conflict||remote.revision!==before.revision){
      if(data.conflict){remote.revision++;remote.calls+=10;changed.set(remote.id,remote);}
      return {message:'版本冲突',remote};
    }
    const saved={...after,revision:remote.revision+1};changed.set(saved.id,saved);return {saved};
  }
  if(data.op==='import'){
    const [, ...lines]=parseDelimited(data.csv!);
    return lines.map(([id,name,calls])=>{
      if(!/^[1-9]\d*$/.test(id)||+id>1e6||!name?.trim()||!/^\d{1,8}$/.test(calls))throw Error('Invalid row');
      return {...model(+id),name,calls:+calls};
    });
  }
  const test=compileQuery(data.query,data.fields),rows:RecordRow[]=[];
  let i=Number(data.cursor??1);
  for(;i<=1e6&&rows.length<(data.op==='read'?100:20000);i++){
    const row=model(i);
    if(test(row))rows.push(row);
  }
  if(data.op==='export')return tableCsv(rows,(['id','name','calls','date'] as const).map(id=>({id,header:id,value:r=>r[id]})));
  return {rows,next:i<=1e6?String(i):undefined};
}
self.onmessage=e=>{
  try{self.postMessage({key:e.data.key,result:processPage(e.data)});}
  catch{self.postMessage({key:e.data.key,error:true});}
};

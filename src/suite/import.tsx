'use client';
import {useRef,useState} from 'react';
import {Button} from '../button.js';
import {FilePicker} from '../file-picker.js';
import {useLocale} from '../locale.js';

export function parseDelimited(source:string,delimiter=','){
  if(source.length>4_194_304)throw Error('4 MiB');
  const rows:string[][]=[],line:string[]=[];
  let value='',quoted=false,ended=false,cells=0;
  const push=()=>{
    if(++cells>100000||line.length>=256)throw Error('Cell limit');
    line.push(value);value='';ended=false;
  };
  const finish=()=>{push();rows.push(line.splice(0));};
  source=source.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n');
  for(let i=0;i<source.length;i++){
    const c=source[i];
    if(quoted){
      if(c!=='"')value+=c;
      else if(source[i+1]==='"'){value+='"';i++;}
      else{quoted=false;ended=true;}
    }else if(c===delimiter)push();
    else if(c==='\n')finish();
    else if(ended)throw Error('Invalid quote');
    else if(c==='"'&&!value)quoted=true;
    else value+=c;
  }
  if(quoted)throw Error('Unclosed quote');
  if(line.length||value||ended)finish();
  return rows;
}
async function excel(file:File){
  const {Unzip,UnzipInflate}=await import('fflate');
  let remaining=8*1024*1024;
  const xml=new Map<string,Document>();
  const zip=new Unzip(part=>{
    if(!/^xl\/(sharedStrings|worksheets\/sheet1)\.xml$/.test(part.name))return;
    const chunks:Uint8Array[]=[];
    part.ondata=(error,bytes,final)=>{
      if(error|| (remaining-=bytes.length)<0)throw Error('Workbook size');
      chunks.push(bytes);
      if(final){
        const decoder=new TextDecoder();
        const text=chunks.map(x=>decoder.decode(x,{stream:true})).join('')+decoder.decode();
        if(/<!DOCTYPE/i.test(text))throw Error('XML');
        const doc=new DOMParser().parseFromString(text,'application/xml');
        if(doc.querySelector('parsererror'))throw Error('XML');
        xml.set(part.name,doc);
      }
    };
    part.start();
  });
  zip.register(UnzipInflate);
  const bytes=new Uint8Array(await file.arrayBuffer());
  for(let i=0;i<bytes.length;i+=2048)zip.push(bytes.subarray(i,i+2048),i+2048>=bytes.length);
  const shared=Array.from(xml.get('xl/sharedStrings.xml')?.getElementsByTagName('si')??[],x=>x.textContent??'');
  const sheet=xml.get('xl/worksheets/sheet1.xml');
  if(!sheet)throw Error('Missing sheet1');
  let count=0;
  return Array.from(sheet.getElementsByTagName('row'),r=>{
    const line:string[]=[];
    for(const c of Array.from(r.getElementsByTagName('c'))){
      const ref=c.getAttribute('r')?.match(/^[A-Z]+/)?.[0];
      const index=ref?[...ref].reduce((n,ch)=>n*26+ch.charCodeAt(0)-64,0)-1:line.length;
      if(index>=256||++count>100000)throw Error('Cell limit');
      const v=c.getElementsByTagName('v')[0]?.textContent??'';
      const t=c.getAttribute('t');
      line[index]=t==='s'?shared[Number(v)]??'':t==='inlineStr'?c.textContent??'':t==='b'?String(v==='1'):v;
    }
    return Array.from(line,v=>v??'');
  });
}

/** Local CSV/TSV or first XLSX sheet preview. Only mapped values are passed to the host. */
export function ImportPreview({fields,onImport}:{fields:readonly {key:string;label:string}[];
  onImport:(rows:Record<string,string>[])=>void|Promise<void>}){
  const en=useLocale()==='en-US';
  const [rows,load]=useState<string[][]>([]),[map,assign]=useState<number[]>([]);
  const [busy,set]=useState(false),[notice,say]=useState('');
  const request=useRef(0);
  async function read(file:File){
    const token=++request.current;set(true);say('');load([]);
    try{
      if(!file||file.size>4194304)throw Error();
      const data=/\.xlsx$/i.test(file.name)?await excel(file):parseDelimited(await file.text(),/\.tsv$/i.test(file.name)?'\t':',');
      if(token!==request.current)return;
      if(data.length<2||!data[0].length)throw Error();
      load(data);assign(fields.map(f=>data[0].findIndex(x=>x===f.key||x===f.label)));
    }catch{say(en?'Invalid file or size limit exceeded':'文件无效或超过大小限制');}
    finally{if(token===request.current)set(false);}
  }
  return <div className="rw-pro-stack">
    <FilePicker label={en?'Open spreadsheet':'选择 CSV / TSV / XLSX'} accept=".csv,.tsv,.xlsx" disabled={busy} onSelect={files=>void read(files[0])}/>
    {!!rows.length&&<>
      <div className="rw-pro-row">{fields.map((f,i)=><label key={f.key}>{f.label}
        <select className="rw-input" value={map[i]??-1} onChange={e=>assign(fields.map((_,j)=>i===j?Number(e.target.value):map[j]))}>
          <option value={-1}>—</option>{rows[0].map((title,j)=><option key={j} value={j}>{title}</option>)}
        </select></label>)}</div>
      <div className="rw-edit-grid"><table><thead><tr>{fields.map(f=><th key={f.key}>{f.label}</th>)}</tr></thead>
        <tbody>{rows.slice(1,6).map((r,i)=><tr key={i}>{fields.map((f,j)=><td key={f.key}>{r[map[j]]}</td>)}</tr>)}</tbody>
      </table></div>
      <Button disabled={busy||!map.some(i=>i>=0)} onClick={async()=>{
        set(true);say('');
        try{await onImport(rows.slice(1).map(r=>Object.fromEntries(fields.flatMap((f,j)=>map[j]>=0?[[f.key,r[map[j]]??'']]:[]))));
          load([]);say(en?'Imported':'已导入');}
        catch{say(en?'Import failed':'导入失败，请核对映射和值');}finally{set(false);}
      }}>{en?'Import':'确认导入'} · {rows.length-1}</Button>
    </>}<span role="status">{notice}</span>
  </div>;
}

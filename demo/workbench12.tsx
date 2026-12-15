import { Collapsible } from '../src/collapsible';
import {useState,useMemo} from 'react';
import {MatrixGrid,workbook,ImportPreview,VirtualThread,Button,StreamingMarkdown,type MatrixColumn} from '../src';
import {Controls12,Chat12,Forms12,Agent12,Editor12,Write12,Charts12,Touch12} from './sessions12';
import {Lab} from './lab-shell';
type Model={id:string;parentId?:string;name:string;values?:Record<string,number>};
const cols:MatrixColumn<Model>[]=[{key:'name',label:'服务名称',group:'目录',width:202,read:r=>r.name},
  ...Array.from({length:99},(_,i):MatrixColumn<Model>=>({
    key:'k'+i,label:'配额 '+(i+1),group:'节点 '+(Math.floor(i/10)+1),read:r=>r.values?.[i]??Number(r.id)+i,
    edit:(row,value)=>{if(!/^\d{1,8}$/.test(value))throw Error();return {...row,values:{...row.values,[i]:+value}};}
  }))];
const rowHeight=(r:Model)=>Number(r.id)%10===1?64:48;
export function Admin12(){
  const [rows,set]=useState<Model[]>(()=>Array.from({length:100000},(_,n)=>({
    id:String(n+1),name:'Atlas '+(n+1),parentId:n%10?String(n-n%10+1):undefined
  })));
  const [fail,toggle]=useState(false),[remove,ask]=useState<string[]>([]);
  return <div className="rw-pro-stack">
    <div className="rw-pro-row"><strong>Wild Admin · 模型服务</strong>
      <Button size="sm" variant="outline" aria-pressed={fail} onClick={()=>toggle(!fail)}>模拟版本冲突</Button></div>
    <small>双击配额编辑。按住 Shift 点击另一单元格框选，支持从电子表格粘贴。首行只读。</small>
    <MatrixGrid onExport={async data=>{
      const blob=await workbook([{name:'Models',rows:data}]);
      const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='models.xlsx';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);
    }} rows={rows} columns={cols} rowHeight={rowHeight} frozenRows={1} frozenColumns={1} editable={r=>r.id!=='1'}
      summarize={(selected,fields)=><small>选区内配额超过 5 万的模型 · {selected.filter(r=>fields.some(c=>c.key!=='name'&&Number(c.read(r))>50000)).length}</small>}
      label="模型配额" onChange={set} onDelete={ask} onMove={(ids,target)=>{
        const keys=new Set(ids),rest=rows.filter(r=>!keys.has(r.id)),pos=rest.findIndex(r=>r.id===target);
        if(pos>=0&&!rest[pos].parentId)set([...rest.slice(0,pos),...rows.filter(r=>keys.has(r.id)).map(r=>({...r,parentId:rest[pos].parentId})),...rest.slice(pos)]);
      }}
      commit={async(_,signal)=>{await new Promise(r=>setTimeout(r,125));signal.throwIfAborted();if(fail)throw Error();}}/>
    <Collapsible.Root><Collapsible.Trigger>导入工作表</Collapsible.Trigger><Collapsible.Panel keepMounted>
      <ImportPreview fields={[{key:'name',label:'服务名称'},{key:'quota',label:'配额 1'}]}
        validate={r=>!r.name?.trim()||!/^\d{1,8}$/.test(r.quota)?'服务名称或配额无效':undefined}
        onImport={data=>{const base=rows.reduce((m,x)=>Math.max(m,+x.id),0);set([...data.map((r,i)=>({name:r.name,id:String(base+i+1),values:{0:+r.quota}})),...rows]);}}/>
    </Collapsible.Panel></Collapsible.Root>
    {!!remove.length&&<div role="alert">删除选中的 {remove.length} 行？
      <Button onClick={()=>{const ids=new Set(remove);set(rows.filter(r=>!ids.has(r.id)));ask([]);}}>确认删除</Button>
      <Button variant="outline" onClick={()=>ask([])}>取消</Button></div>}
  </div>;
}
export function Thread12(){
  const messages=useMemo(()=>Array.from({length:5000},(_,i)=>({id:'turn-'+i,question:'请求 '+(i+1),text:'**Atlas** · '+('已核对模型服务延迟与调用量。'.repeat(i%6+1))})),[]);
  const [focus,pick]=useState<string>();
  return <div className="rw-pro-stack"><div className="rw-pro-row"><strong>Wild Chat · 5,000 轮归档</strong>
    <Button variant="outline" onClick={()=>pick('turn-0')}>首条</Button>
    <Button variant="outline" onClick={()=>pick(undefined)}>最新</Button></div>
    <VirtualThread messages={messages} label="历史记录" focusId={focus} render={m=><><strong>{m.question}</strong><StreamingMarkdown markdown={m.text}/></>}/>
  </div>;
}
const panels=[['模型服务',Admin12],['长对话',Thread12],['设计系统',Controls12],['表单设计',Forms12],['智能对话',Chat12],['工作流',Agent12],['编辑器',Editor12],['写作',Write12],['看板',Charts12],['触控',Touch12]] as const;
export default function Workbench12(){
  const [index,select]=useState(0),Panel=panels[index][1];
  return <Lab mark="1.2 / WORKSPACE" title="智能工作空间">
    <nav className="rw-pro-row" aria-label="应用">{panels.map(([title],i)=><Button size="sm" key={title} aria-pressed={index===i}
      variant={index===i?'primary':'outline'} onClick={()=>select(i)}>{title}</Button>)}</nav>
    <section className="rw-suite-panel rw-pro-stack" aria-label={panels[index][0]}><Panel/></section>
  </Lab>;
}

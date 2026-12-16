import { useSiteTheme, useSiteWildness } from './site-prefs';
import { DemoSelect } from './demo-select';
import {useMemo,useState} from 'react';
import {BuilderLab,ChatLab,StudioLab,DockLab,MetricLab,MobileLab} from './suite-labs';
import {presets} from '../src/suite/design';
import {Lab} from './lab-shell';
import {DataGrid,ImportPreview,AIChat,Button,DesignProvider,AnimatedNumber,WildIcon,Input,contrastRatio,
  type DataGridProps,type PaletteName,type ChatSession,exportTokens,importTokens,type ThemeConfig,Textarea} from '../src';
import { Checkbox } from '../src/selection';

type Row={id:string;model:string;limit:number;region:string;live:boolean;date:string};
const columns:DataGridProps<Row>['columns']=[
  {key:'model',label:'模型',width:190,edit:(r,model)=>{if(!model.trim())throw Error();return {...r,model};}},
  {key:'limit',label:'限额',kind:'number',edit:(r,v)=>{if(+v<0||+v>1e6)throw Error();return {...r,limit:+v};}},
  {key:'region',label:'地区',kind:'enum',options:['杭州','成都','北京'],edit:(r,region)=>({...r,region})},
  {key:'live',label:'上线',kind:'boolean',edit:(r,v)=>({...r,live:v==='true'})},
  {key:'date',label:'生效日',kind:'date',edit:(r,date)=>({...r,date})}
];
function GridLab(){
  const [rows,set]=useState<Row[]>(()=>Array.from({length:100000},(_,i)=>({id:String(i),model:'Atlas '+(i+1),
    limit:100+i,region:['杭州','成都','北京'][i%3],live:!!(i%2),date:'2026-12-13'})));
  const [fail,error]=useState(false),[server,toggle]=useState(false),[page,change]=useState<Row[]>([]);
  return <div className="rw-pro-stack">
    <div className="rw-pro-row"><strong>模型额度</strong>
      <AnimatedNumber value={rows.length} format={n=>Math.round(n).toLocaleString('en')}/>
      <Button size="sm" variant="outline" aria-pressed={server} onClick={()=>toggle(!server)}>模拟服务端分页</Button>
      <Checkbox label="保存失败" checked={fail} onChange={e=>error(e.target.checked)}/>
    </div>
    <small>双击或 Enter 编辑，Esc 取消。拖动右下角向下填充，Ctrl + Z 撤销。点击表头排序，拖动列调整顺序。</small>
    <DataGrid key={String(server)} label="模型额度表" virtualized storageKey="wild:limits" rows={server?page:rows}
      columns={columns} onChange={server?change:set} commit={async(batch,signal)=>{
        await new Promise(r=>setTimeout(r,220));signal.throwIfAborted();
        if(fail)throw Error();
        if(server){const patch=new Map(batch.map(x=>[x.after.id,x.after]));set(prev=>prev.map(x=>patch.get(x.id)??x));}
      }}
      loadPage={!server?undefined:async(q,signal)=>{
        await new Promise(r=>setTimeout(r,140));signal.throwIfAborted();
        const items=rows.filter(r=>r.model.toLowerCase().includes(q.search.toLowerCase()));
        const sort=[...q.groups.map(key=>({key,desc:false})),...q.sorts];
        const collator=new Intl.Collator('zh',{numeric:true});
        if(sort.length)items.sort((a,b)=>{
          for(const s of sort){const key=s.key as keyof Row;const d=collator.compare(String(a[key]),String(b[key]));if(d)return s.desc?-d:d;}
          return 0;
        });
        return {rows:items.slice((q.page-1)*q.pageSize,q.page*q.pageSize),total:items.length};
      }}/>
    {!server&&<ImportPreview fields={columns} onImport={values=>{
      const items=values.map(v=>{
        if(!v.model||!v.limit||!Number.isFinite(+v.limit)||+v.limit<0||+v.limit>1e6)throw Error();
        return {...rows[0],...v,id:crypto.randomUUID(),model:v.model,limit:+v.limit,live:v.live==='true'};
      });set([...items,...rows]);
    }}/>}
  </div>;
}
function ArchiveLab(){
  const initial=useMemo<ChatSession>(()=>({draft:{text:''},turns:Array.from({length:1000},(_,i)=>({
    prompt:{text:'请求 '+(i+1)},selected:0,answers:[{parts:[{type:'text',id:'a',markdown:'**回复 '+(i+1)+'** · 归档记录'}]}]
  }))}),[]);
  return <AIChat assistant="Atlas" visibleTurns={16} initialSession={initial} stream={async function*(){yield '已收到。';}}/>;
}
const palettes:PaletteName[]=['original','dark','mono','industrial','forest','ocean','contrast'];
function DesignLab(){
  const siteScheme = useSiteTheme(), wildness = useSiteWildness();
  const [palette,pick]=useState<PaletteName>('original'),[config,apply]=useState<ThemeConfig>();
  const [tokens,edit]=useState(''),[message,say]=useState('');
  const [mode,change]=useState<'light'|'dark'|'system'>(siteScheme);
  const [motion,animate]=useState<'normal'|'subtle'|'none'>('normal');
  return <div className="rw-pro-stack">
    <div className="rw-pro-row">{palettes.map(p=><Button key={p} size="sm" variant="secondary"
      aria-pressed={p===palette} onClick={()=>{pick(p);apply(undefined);}}>{p}</Button>)}</div>
    <div className="rw-pro-row">{(['system','light','dark'] as const).map(m=><Button key={m} variant="outline" size="sm" onClick={()=>change(m)}>{m}</Button>)}
      <DemoSelect label="动效强度" value={motion}
        options={[{value:'normal',label:'标准动效'},{value:'subtle',label:'轻动效'},{value:'none',label:'无动效'}]}
        onValueChange={value=>{if(value!==null)animate(value as typeof motion);}}/></div>
    <DesignProvider wildness={wildness} palette={palette} mode={mode} config={config} motion={motion} className="rw-suite-panel rw-pro-stack">
      <h2>交互状态 · {palette}</h2>
      <div className="rw-pro-row"><Button><WildIcon name="check"/> 保存更改</Button><Button variant="outline">取消</Button>
        <Button disabled>禁用</Button><Button loading>保存中</Button></div><Input placeholder="字段内容" aria-label="字段内容"/>
      <Input invalid placeholder="校验失败" aria-label="校验失败"/>
      <DesignProvider wildness={wildness} palette="mono" mode="light" className="rw-suite-panel"><Button>独立局部主题</Button></DesignProvider>
    </DesignProvider>
    <Textarea aria-label="设计变量 JSON" rows={5} value={tokens} onChange={e=>edit(e.target.value)}/>
    <div className="rw-pro-row">
      <Button variant="outline" onClick={()=>edit(JSON.stringify(exportTokens(config??{brand:palette==='contrast'&&(mode==='dark'||mode==='system'&&matchMedia('(prefers-color-scheme: dark)').matches)?'#ffffff':presets[palette],radius:4,shadow:wildness==='wild'?1:3,font:palette==='mono'?'mono':'system'}),null,2))}>导出变量</Button>
      <Button onClick={()=>{try{const next=importTokens(JSON.parse(tokens));apply(next);say('与白色对比度 '+contrastRatio(next.brand,'#ffffff').toFixed(2));}catch{say('变量格式无效');}}}>导入预览</Button>
      <span role="status">{message}</span>
    </div>
  </div>;
}
const panels=[['虚拟编辑',GridLab],['千轮对话',ArchiveLab],['设计系统',DesignLab],['表单设计',BuilderLab],['并行会话',ChatLab],['工作流',StudioLab],['工作空间',DockLab],['联动图表',MetricLab],['移动端',MobileLab]] as const;
export default function Workbench11(){
  const [index,select]=useState(0);
  const Panel=panels[index][1];
  return <Lab title="应用工作台" mark="1.1 · APPLICATIONS">
    <nav className="rw-pro-row" aria-label="功能区">{panels.map(([name],i)=><Button size="sm" variant={index===i?'primary':'outline'}
      key={name} aria-pressed={index===i} onClick={()=>select(i)}>{name}</Button>)}</nav>
    <section className="rw-suite-panel rw-arrive" key={index} aria-label={panels[index][0]}><Panel/></section>
  </Lab>;
}

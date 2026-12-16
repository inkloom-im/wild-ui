import { useSiteTheme, useSiteWildness } from './site-prefs';
import { DemoSelect } from './demo-select';
import {useEffect,useMemo,useState} from 'react';
import {Lab} from './lab-shell';
import {
  AgentGraph,AnalyticsChart,AppLayout,ArtifactWorkspace,Button,Card,Command,ContextManager,
  ConversationBranch,DataGrid,DataTable,DiffView,FormList,Input,ModelComparison,PromptLibrary,
  QueryBuilder,RunHistory,SchemaBuilder,SchemaForm,ServerDataTable,Slider,SplitWorkspace,StepForm,
  Theme,ToolInspector,matchesQuery,type BranchPoint,type FilterField,type PlotKind,type Query,
  type RunNode,type SchemaField,type Wildness
} from '../src';

type Service={id:string;parentId?:string;name:string;region:string;quota:number;team:string};
const catalog:Service[]=Array.from({length:40},(_,i)=>({
  id:String(i),name:['Atlas','Birch','Cedar','Delta'][i%4]+' '+(i+1),region:i%4<2?'华东':'华南',
  team:i%2?'数据':'平台',quota:100+i*8,parentId:i%8===1?String(i-1):undefined
}));
const filters:FilterField<Service>[]=[{type:'enum',id:'region',label:'地区',options:['华东','华南'],read:r=>r.region},
  {type:'range',id:'quota',label:'额度',read:r=>r.quota}];
const columns=[{id:'name',header:'服务名',cell:(r:Service)=>r.name},{id:'region',header:'地区',cell:(r:Service)=>r.region},
  {id:'quota',header:'额度',cell:(r:Service)=>r.quota}];
function Inventory({records,update}:{records:Service[];update:(next:Service[])=>void}){
  const [query,set]=useState<Query>({match:'all',rules:[],children:[]});
  return <div className="rw-pro-stack">
    <p>点击列标题依次排序。按住 Shift 选择区域，在名称和额度列可复制、粘贴或填充。</p>
    <DataGrid label="模型清单" rows={records} onChange={update} storageKey="wild:grid:1" columns={[
      {key:'name',label:'名称',edit:(r,name)=>{if(!name.trim())throw Error();return {...r,name};}},
      {key:'quota',label:'额度',edit:(r,value)=>{if(!/^\d{1,6}$/.test(value))throw Error();return {...r,quota:Number(value)};}},
      {key:'region',label:'地区',merge:true},{key:'team',label:'团队'}
    ]} summary={rows=>'总额度 · '+rows.reduce((n,r)=>n+r.quota,0)}/>
    <h2>服务端分页 · 模拟请求</h2>
    <QueryBuilder fields={filters} value={query} onChange={set}/>
    <ServerDataTable caption="查询结果" columns={columns} getRowId={r=>r.id} refreshKey={JSON.stringify(records)}
      filters={{query:JSON.stringify(query)}} load={async({filters,page,pageSize,signal})=>{
        await new Promise(r=>setTimeout(r,160));signal.throwIfAborted();
        const rule=JSON.parse(filters.query);
        const rows=records.filter(r=>matchesQuery(r,filtersForQuery,rule));
        return {rows:rows.slice((page-1)*pageSize,page*pageSize),total:rows.length};
      }}/>
  </div>;
}
const filtersForQuery=filters;
function Stress(){
  const rows=useMemo(()=>Array.from({length:100000},(_,i)=>({...catalog[i%40],id:String(i),name:'Atlas '+(i+1)})),[]);
  const [range,show]=useState('');
  return <div className="rw-pro-stack"><output>100,000 条 · {range}</output>
    <DataTable virtualized stickyHeader caption="十万行服务" rows={rows} columns={columns} getRowId={r=>r.id}
      onVirtualRangeChange={(start,end)=>show(start+1+' – '+end)}/>
  </div>;
}
const initial={name:'',provider:'本地',key:'',regions:[{id:'first',name:'华东'}]};
function Register({save}:{save:(item:Service)=>void}){
  const [fields,set]=useState<SchemaField[]>([{name:'model',type:'text',label:'模型'}]);
  const [note,say]=useState('');
  return <div className="rw-pro-stack">
    <StepForm initial={initial} draft={{key:'wild:registration',version:1,
      serialize:({name,provider,regions})=>({name,provider,regions:regions.map(({id,name})=>({id,name}))}),
      restore:(data,base)=>{
        const x=data as typeof base;
        if(typeof x?.name!=='string'||!['本地','托管'].includes(x.provider)||!Array.isArray(x.regions)||
          !x.regions.every(r=>typeof r?.name==='string'&&typeof r.id==='string'))throw Error();
        return {...base,name:x.name,provider:x.provider,regions:x.regions};
      }}} steps={[
      {title:'模型信息',render:(v,set)=><label>模型名称<Input value={v.name} onChange={e=>set({...v,name:e.target.value})}/></label>,
        validate:async(v,signal)=>{await new Promise(r=>setTimeout(r,180));signal.throwIfAborted();
          return !v.name.trim()?'请填写名称':v.name==='Atlas'?'Atlas 已占用':undefined;}},
      {title:'供应商与参数',render:(v,set)=><>
        <DemoSelect label="供应商" value={v.provider} options={['本地','托管'].map(value=>({value,label:value}))}
          onValueChange={value=>{if(value!==null)set({...v,key:'',provider:value});}}/>
        {v.provider==='托管'&&<label>测试口令（仅模拟，请勿输入真实密钥）<Input type="password" value={v.key}
          autoComplete="off" onChange={e=>set({...v,key:e.target.value})}/></label>}
        <FormList label="区域" items={v.regions} identify={x=>x.id} create={()=>({name:'',id:crypto.randomUUID()})}
          onChange={regions=>set({...v,regions})} render={(r,edit,i)=><Input aria-label={'区域 '+(i+1)} value={r.name}
            onChange={e=>edit({...r,name:e.target.value})}/>}/>
      </>,validate:v=>v.provider==='托管'&&!v.key?'请填写测试口令':!v.regions.length||v.regions.some(r=>!r.name.trim())?'请补齐区域':undefined},
      {title:'测试连接',render:()=> <p>下一步会模拟连接。名称为 offline 时返回失败，不会向外发送数据。</p>,
        validate:async(v,signal)=>{await new Promise(r=>setTimeout(r,360));signal.throwIfAborted();return v.name==='offline'?'服务不可用':undefined;}},
      {title:'提交预览',render:v=><DiffView changes={[{label:'模型',before:'',after:v.name},{label:'供应商',before:'',after:v.provider},
        {label:'区域',before:'',after:v.regions.map(r=>r.name).join('、')}]}/>}
    ]} onSubmit={v=>save({id:crypto.randomUUID(),name:v.name,region:v.regions.map(r=>r.name).join('、'),team:v.provider,quota:100})}/>
    <h2>字段设计器</h2>
    <SplitWorkspace label="调整表单预览" first={<SchemaBuilder fields={fields} onChange={set}/>}
      second={<>{fields.length>0&&fields.every(f=>f.label.trim())?<SchemaForm key={JSON.stringify(fields)} fields={fields}
        onSubmit={v=>say(JSON.stringify(v))}/>:<p>请添加字段并补齐名称</p>}<output>{note}</output>
        <pre style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere'}}>{JSON.stringify(fields,null,2)}</pre></>}/>
  </div>;
}

const history: {label:string;value:RunNode[]}[]=['接收任务','分析完成','等待确认','已应用'].map((label,i)=>({label,value:[
  {id:'read',title:'读取配置',state:i?'success':'running',input:'models.json',output:i?'40 条记录':undefined,elapsedMs:i?68:undefined},
  {id:'lint',title:'检查额度',state:i?'success':'queued',depends:['read'],output:i?'额度有效':undefined},
  {id:'diff',title:'生成变更',state:i>1?'success':i?'running':'queued',depends:['read'],output:i>1?'100 → 120':undefined},
  {id:'write',title:'应用变更',state:i>2?'success':'queued',depends:['lint','diff'],input:'Atlas · 120',output:i>2?'模拟写入成功':undefined}
]}));
function Agents(){
  const [snapshot,replay]=useState(history[2].value),[selected,select]=useState('write');
  const [ids,choose]=useState(['models']),[id,visit]=useState('1');
  const [branches,branch]=useState<BranchPoint[]>([{id:'1',label:'初稿'}]);
  const [prompts,set]=useState<Record<string,string>>({'1':'给出分批上线建议'});
  const prompt=prompts[id]+' · '+ids.join(' / ');
  return <div className="rw-pro-stack">
    <h2>模拟任务 · 回放不会执行工具</h2>
    <RunHistory events={history} onReplay={replay}/>
    <AgentGraph nodes={snapshot} selected={selected} onSelect={select}/>
    <ToolInspector node={snapshot.find(n=>n.id===selected)!}/>
    {snapshot===history[2].value&&<Button onClick={()=>replay(history[3].value)}>确认应用模拟变更</Button>}
    <SplitWorkspace label="调整上下文" first={<ContextManager selected={ids} budget={1024} onChange={choose}
      items={[{id:'models',label:'附件 · models.json',tokens:560},{id:'quote',label:'引用 · 发布规范',tokens:320},{id:'log',label:'运行日志',tokens:700}]}/>}
      second={<PromptLibrary initial={['检查 {{模型}} 的配额','评估 {{模型}} 的延迟']} onApply={text=>set({...prompts,[id]:text})}/>}/>
    <ConversationBranch points={branches} current={id} onSelect={visit} onFork={parent=>{
      const key=String(branches.length+1);
      branch([...branches,{parent,id:key,label:'分支 '+key}]);set({...prompts,[key]:prompts[parent]});visit(key);
    }}/>
    <strong>{prompt}</strong>
    <ModelComparison models={['Atlas','Birch']} prompt={prompt}
      stream={async function*(model,q,signal){yield '**'+model+'** · '+q;await new Promise(r=>setTimeout(r,580));signal.throwIfAborted();
        if(model==='Birch')throw Error('simulate disconnect');yield '\n\n建议先放量 5%。';}}
      resume={async function*(){yield '\n\n续传完成，建议分两批验证。';}}/>
    <ArtifactWorkspace initial={{markdown:'# 发布说明\n\n分批验证模型配额。',code:'{ "quota": 120 }'}}/>
  </div>;
}
const charts:Record<PlotKind,string>={dual:'双轴',donut:'环形',scatter:'散点',radar:'雷达',heatmap:'热力',funnel:'漏斗',gauge:'仪表'};
function Metrics(){
  const [kind,plot]=useState<PlotKind>('dual'),[range,zoom]=useState(12),[tick,refresh]=useState(0);
  const [live,run]=useState(false),[selected,select]=useState('12 时');
  useEffect(()=>{if(live){const id=setInterval(()=>refresh(i=>i+1),1800);return ()=>clearInterval(id);}},[live]);
  const data=Array.from({length:12},(_,i)=>({label:(i+1)+' 时',value:30+(i*17+tick*7)%71,secondary:110+i*9,alert:i===10})).slice(-range);
  const item=data.find(p=>p.label===selected)??data[0];
  return <div className="rw-pro-stack">
    <div className="rw-pro-row">{(Object.keys(charts) as PlotKind[]).map(k=><Button key={k} variant="secondary" aria-pressed={k===kind}
      onClick={()=>plot(k)}>{charts[k]}</Button>)}<Button onClick={()=>run(!live)}>{live?'暂停刷新':'实时刷新'}</Button></div>
    <Slider label={'最近 '+range+' 小时'} min={3} max={12} value={range} onChange={e=>zoom(e.target.valueAsNumber)}/>
    <div className="rw-pro-pair"><AnalyticsChart label="请求量 / 延迟" data={kind==='gauge'?[item]:data} kind={kind} max={100} exportable
      selected={item.label} onSelect={p=>select(p.label)} tooltip={p=>p.label+' · '+p.value+' 次 / '+p.secondary+' ms'} legend={p=>p.label}/>
      <AnalyticsChart label={item.label+' · 各区域请求量'} kind="donut" data={[{label:'华东',value:Math.floor(item.value*.6)},{label:'华南',value:Math.ceil(item.value*.4)}]}/>
    </div>
  </div>;
}
function States(){
  const schemePreference = useSiteTheme(), wildness = useSiteWildness();
  const [dark,scheme]=useState(schemePreference === 'dark'),[compact,density]=useState(false),[mode,set]=useState<Wildness>(wildness);
  const [caption,rename]=useState('部署');
  return <Theme scheme={dark?'dark':'light'} density={compact?'compact':'comfortable'} wildness={mode} className="rw-pro-stack" style={{padding:'1rem'}}>
    <div className="rw-pro-row"><Button variant="outline" onClick={()=>scheme(!dark)}>明暗主题</Button>
      <Button variant="outline" onClick={()=>density(!compact)}>切换密度</Button>
      {(['restrained','standard','wild'] as const).map(m=><Button key={m} variant="secondary" aria-pressed={m===mode} onClick={()=>set(m)}>{m}</Button>)}</div>
    <label>按钮文字<Input value={caption} onChange={e=>rename(e.target.value)}/></label>
    <div className="rw-pro-row"><Button>{caption}</Button><Button variant="outline">描边</Button><Button disabled>禁用</Button><Button loading>提交中</Button></div>
    <Input aria-label="校验失败" invalid placeholder="输入无效"/><Slider label="高度" min={0} max={100} defaultValue={40}/>
    <code>{'<Theme scheme="'+(dark?'dark':'light')+'" wildness="'+mode+'" density="'+(compact?'compact':'comfortable')+'"><Button>{'+JSON.stringify(caption)+'}</Button></Theme>'}</code>
  </Theme>;
}
export default function Release(){
  const [records,update]=useState(catalog);
  const [hotkey,set]=useState('k');
  const pages=[{id:'grid',label:'高级编辑',content:<Inventory records={records} update={update}/>},
    {id:'register',label:'分步注册',content:<Register save={item=>update([item,...records])}/>},
    {id:'agent',label:'智能任务',content:<Agents/>},{id:'metrics',label:'指标分析',content:<Metrics/>},
    {id:'load',label:'十万行',content:<Stress/>},{id:'states',label:'视觉对照',content:<States/>}];
  return <Lab mark="1.0" title="模型运营体验台">
    <div className="rw-pro-row">
      <Command label="快捷操作" shortcut shortcutKey={hotkey} items={[{id:'studio',label:'运营工作台'},{id:'model-admin',label:'模型服务管理台'},{id:'api',label:'API 文档'}]}
        onSelect={x=>location.hash='/patterns/'+x.id}/>
      <Button variant="quiet" onClick={()=>set(hotkey==='k'?'j':'k')}>切换快捷键</Button>
    </div>
    <Card><AppLayout title="模型运营" storageKey="wild:v1:tabs" pages={pages}/></Card>
  </Lab>;
}

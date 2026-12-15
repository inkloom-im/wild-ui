import {useState} from 'react';
import {Collapsible,FormDesigner,ConfigForm,ChatWorkspace,VoiceComposer,AttachmentPreview,Button,FilePicker,PromptLibrary,ModelComparison,
  AgentStudio,WorkspaceNav,DockLayout,ArtifactFiles,Chart,AnalyticsChart,ActionSheet,BottomSheet,TabBar,SwipeActions,
  PullToRefresh,InfiniteScroll,MobilePicker,FloatingActionButton,ImageViewer,MobileDataList,type FlowNode,type DesignerField,
  type ChatRecord,type WorkspaceStream,type MetricSpec} from '../src';

const wait=(ms:number)=>new Promise(r=>setTimeout(r,ms));
const provider:DesignerField[]=[
  {key:'name',title:'供应商',section:'基本信息',format:'text',required:true},
  {key:'phone',title:'联系电话',section:'基本信息',format:'phone',private:true},
  {key:'area',title:'区域',section:'基本信息',format:'select',options:['华东','华南'],required:true},
  {key:'city',title:'节点',section:'基本信息',format:'select',depends:'area',required:true},
  {key:'fee',title:'单价',section:'服务配置',format:'money',required:true},
  {key:'count',title:'配额',section:'服务配置',format:'number',required:true},
  {key:'total',title:'预计费用',section:'服务配置',format:'number',computed:['fee','count']},
  {key:'rate',title:'折扣百分比',section:'服务配置',format:'percent'},
  {key:'ip',title:'出口 IP',section:'服务配置',format:'ip',private:true},
  {key:'access.models',title:'可用模型',section:'服务配置',format:'list',span:2}
];
export function BuilderLab(){
  const [fields,set]=useState(provider),[steps,toggle]=useState(true),[text,save]=useState('');
  return <div className="rw-pro-stack"><h2>模型供应商注册</h2>
    <Collapsible.Root><Collapsible.Trigger>设计字段 · 导入与导出</Collapsible.Trigger><Collapsible.Panel keepMounted><FormDesigner fields={fields} onChange={set}/></Collapsible.Panel></Collapsible.Root>
    <div><Button size="sm" variant="outline" aria-pressed={steps} onClick={()=>toggle(!steps)}>分步录入</Button></div>
    <small>仅演示模拟数据。本地草稿不记录电话和 IP。</small>
    <ConfigForm fields={fields} draftKey="wild:provider:v1" stepped={steps}
      loadOptions={async(_,parent,signal)=>{await wait(180);signal.throwIfAborted();return parent==='华东'?['杭州','上海']:['深圳','广州'];}}
      onSubmit={data=>save(JSON.stringify(data,null,2))}/>
    {text&&<pre>{text}</pre>}
  </div>;
}
const sessions:ChatRecord[]=[{id:'draft',name:'版本公告',group:'运营',entries:[]},{id:'help',name:'告警分析',group:'研发',entries:[]}];
const storage={
  read:async()=>JSON.parse(localStorage.getItem('wild:chat-demo')??'[]'),
  write:async(records:ChatRecord[])=>localStorage.setItem('wild:chat-demo',JSON.stringify(records))
};
function Extras({insert}:{insert:(v:string)=>void}){
  const [file,pick]=useState<File>();
  return <Collapsible.Root><Collapsible.Trigger>提示模板 · 附件 · 语音</Collapsible.Trigger><Collapsible.Panel keepMounted>
    <PromptLibrary initial={['生成 {{topic}} 周报','分析 {{topic}} 告警']} categories={['运营','分析']} onApply={insert}/>
    <FilePicker label="本地预览，不上传" onSelect={([file])=>pick(file)}/>
    {file&&<AttachmentPreview file={file}/>}
    <VoiceComposer onText={insert} transcribe={async()=>{await wait(480);return '模拟转写 · 展示上周服务报告';}}/>
  </Collapsible.Panel></Collapsible.Root>;
}
export function ChatLab(){
  const [persist,save]=useState(false),[fail,breakStream]=useState(false);
  const stream:WorkspaceStream=async function*({signal,prefix,messages}){
    const body='**模拟回复** · 已收到 '+messages.length+' 条上下文。\n\n服务正常，建议持续观察请求延迟和吞吐量。';
    for(let i=prefix.length;i<body.length;i++){
      await wait(65);signal.throwIfAborted();if(fail&&!prefix&&i===12)throw Error();
      yield body[i];
    }
  };
  return <div className="rw-pro-stack">
    <div className="rw-pro-row"><strong>本地模拟 · 语音转写与计费为示例</strong>
      <Button size="sm" variant="outline" aria-pressed={fail} onClick={()=>breakStream(!fail)}>模拟中断</Button>
      <Button size="sm" variant="outline" aria-pressed={persist} onClick={()=>save(!persist)}>切换本地存储会话</Button></div>
    <ChatWorkspace key={String(persist)} initial={sessions} storage={persist?storage:undefined} stream={stream} resume={stream}
      cost={()=>'¥0.001'} tools={insert=><Extras insert={insert}/>}/>
    <Collapsible.Root><Collapsible.Trigger>模型对比</Collapsible.Trigger><Collapsible.Panel keepMounted>
      <ModelComparison inspect models={['Atlas','Nova']} prompt="总结运行情况" stream={async function*(model,q,signal){
        for(const s of [q,' · ',model,' 指标稳定']){await wait(250);signal.throwIfAborted();yield s;}
      }}/>
    </Collapsible.Panel></Collapsible.Root>
  </div>;
}
const graph:FlowNode[]=[
  {id:'a',title:'读取请求',kind:'step',input:'本周数据',after:[],x:20,y:100},
  {id:'b',title:'分批检查',kind:'loop',repeat:3,input:'抽样',after:['a'],x:230,y:40},
  {id:'c',title:'允许发布',kind:'condition',input:'yes',after:['a'],x:230,y:160},
  {id:'d',title:'人工复核',kind:'approval',input:'确认输出报告',after:['b','c'],x:440,y:100},
  {id:'e',title:'输出报告',kind:'step',input:'生成摘要',after:['d'],x:650,y:100}
];
export function StudioLab(){
  return <div className="rw-pro-stack"><strong>Agent Studio · 发布检查</strong>
    <small>拖动画布或节点，用方向键微调。条件输入 yes 时进入人工复核。仅模拟执行。</small>
    <AgentStudio initial={graph} execute={async(node,inputs,signal,n)=>{
      await wait(450);signal.throwIfAborted();return {text:node.input+' × '+n+' · 上游 '+inputs.length,condition:node.input==='yes'};
    }}/>
  </div>;
}
const artifacts=[{path:'readme.md',text:'# 模型服务\n\n支持并行处理。'},{path:'config.json',text:'{"name":"Atlas"}'}];
export function DockLab(){
  return <WorkspaceNav storageKey="wild:nav11" pages={[
    {id:'editor',group:'内容',label:'编辑器',shortcut:'e',content:<DockLayout storageKey="wild:desk11" items={[
      {id:'files',title:'项目文件',position:{x:0,y:0,w:8,h:11},content:<ArtifactFiles initial={artifacts}/>},
      {id:'guide',title:'协作备注',position:{x:8,y:0,w:4,h:5},content:<p>检查服务名称和响应格式后，再保存版本。开启布局编辑可以调整面板位置与尺寸。</p>}
    ]}/>},
    {id:'board',group:'运营',label:'指标',shortcut:'b',content:<MetricLab/>},
    {id:'ai',group:'研发',label:'任务',shortcut:'a',content:<StudioLab/>}
  ]}/>;
}
const trend:MetricSpec={kind:'trend',threshold:60,series:[{name:'调用量',style:'bar'},{name:'收益',style:'area'},{name:'增量'}],
  rows:Array.from({length:48},(_,i)=>({at:Date.UTC(2026,10,i+1),label:'D'+(i+1),event:i===23?'上线':undefined,
    values:[38+Math.round(Math.sin(i/3)*27),i===16?null:15+i%7*6,Math.round(Math.cos(i/4)*18)]}))};
const shapes:MetricSpec['kind'][]=['trend','box','gantt','treemap','sankey'];
export function MetricLab(){
  const [kind,pick]=useState(shapes[0]),[cursor,hover]=useState(1),[range,zoom]=useState<[number,number]>([0,47]);
  const spec:MetricSpec=kind==='trend'?trend:{kind,series:[{name:'调用量'}],rows:['Atlas','Nova','Echo','Muse','Spark'].map((label,i)=>({
    label,group:i<2?'A':'B',to:i%2?'华南':'华东',values:kind==='box'?[-5,i,i+4,i+7,12+i]:kind==='gantt'?[i,i+3]:[12-i*2]
  }))};
  const linked={cursor,onCursor:hover,range,onRange:zoom};
  return <div className="rw-pro-stack"><div className="rw-pro-row">
    {shapes.map(k=><Button key={k} variant="outline" size="sm" aria-pressed={kind===k} onClick={()=>pick(k)}>{k}</Button>)}</div>
    <Chart key={kind} label="模型表现" spec={spec} {...(kind==='trend'?linked:{})}/>
    {kind==='trend'&&<AnalyticsChart label="联动 · 收益" spec={{...trend,series:[trend.series[1]],rows:trend.rows.map(x=>({...x,values:[x.values[1]]}))}} {...linked}/>}
  </div>;
}
const times=(n:number)=>Array.from({length:n},(_,i)=>({id:String(i),label:String(i).padStart(2,'0')}));
const icons=['#af3422','#20644b'].map((fill,i)=>({src:'data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 120"><path fill="'+fill+'" d="M12 100L75 30l42 47 30-34 80 57Z"/><circle cx="196" cy="24" r="17" fill="#e4a122"/></svg>'),alt:'山峦 '+(i+1)}));
export function MobileLab(){
  const [tab,select]=useState('feed'),[sheet,open]=useState(''),[count,more]=useState(8),[note,say]=useState('');
  const [hour,h]=useState('8'),[minute,m]=useState('30'),[hidden,hide]=useState<string[]>([]);
  const items=times(count).filter(i=>!hidden.includes(i.id));
  return <div className="rw-pro-stack" style={{maxWidth:430,marginInline:'auto'}}>
    <strong>移动控制台 · {hour} 时 {minute} 分</strong>
    <div role="status">{note}</div>
    {tab==='feed'?<PullToRefresh onRefresh={async()=>{await wait(350);hide([]);say('已刷新');}}>
      <MobileDataList label="服务" items={items} render={i=><SwipeActions actions={<>
        <Button onClick={()=>open('time')}>编辑时间</Button>
        <Button variant="outline" onClick={()=>{hide([...hidden,i.id]);say('已归档 '+i.label);}}>归档</Button>
      </>}><strong>Atlas {i.label}</strong><br/><small>杭州 · 正常</small></SwipeActions>}/>
      <InfiniteScroll count={count} hasMore={count<40} load={async()=>{await wait(320);more(count+8);}}/>
      <FloatingActionButton label="快捷操作" onClick={()=>open('actions')}/>
    </PullToRefresh>:<ImageViewer images={icons}/>}
    <TabBar label="移动导航" items={[{id:'feed',label:'服务'},{id:'image',label:'资源'}]} value={tab} onChange={select}/>
    <ActionSheet open={sheet==='actions'} onOpenChange={()=>open('')} title="快捷操作"
      items={[{id:'time',label:'定时任务'},{id:'image',label:'查看资源'}]} onSelect={k=>k==='time'?open(k):select(k)}/>
    <BottomSheet open={sheet==='time'} onOpenChange={()=>open('')} title="定时任务">
      <MobilePicker columns={[{label:'时',items:times(24),value:hour,onChange:h},{label:'分',items:times(60),value:minute,onChange:m}]}/>
    </BottomSheet>
  </div>;
}

import { useSiteTheme, useSiteWildness } from './site-prefs';
import { DemoSelect } from './demo-select';
import {lazy,Suspense,useEffect,useMemo,useState} from 'react';
import {createChatStream,Collapsible,DesignProvider,Input,InputActions,Button,Card,CardHeader,CardTitle,CardContent,MultiSelect,TagInput,TreeSelect,
  SplitButton,ColorPicker,DateTimePicker,Watermark,QRCode,Tour,LongPressMenu,KeyboardViewport,WildIcon,FormStudio,ChatWorkspace,
  indexedChatStorage,ModelRouter,TokenBudget,MemoryPanel,PromptStudio,ContextInspector,AttachmentPreview,MultimodalComposer,AgentStudio,
  agentTemplate,EditorWorkspace,ArtifactPreview,WritingStudio,DashboardStudio,DockLayout,type PaletteName,type Density,type WorkspaceStream,
  type Metric,type SourceFile,type DesignerField,RichMarkdown,Slider} from '../src';
import {presets} from '../src/suite/design';
const ThemeExamples=lazy(async()=>{
  const {examples}=await import('./api-examples');
  const names=Object.keys(examples).sort();
  return {default:function Preview(){
    const [name,select]=useState('StatCard'),Example=examples[name];
    return <div className="rw-pro-stack">
      <DemoSelect label="同步预览组件" value={name} options={names.map(value=>({value,label:value}))}
        onValueChange={value=>{if(value!==null)select(value);}}/>
      <Example key={name}/>
    </div>;
  }};
});
const items=[{id:'a',label:'Atlas',detail:'文本 · 128K'},{id:'b',label:'Orion',detail:'图像 · 32K'}];
const samples=Array.from({length:1000},(_,i)=>({id:'r'+i,label:'Service '+(i+1),detail:'Edge · '+(i+1)}));
export function Controls12(){
  const siteScheme = useSiteTheme(), wildness = useSiteWildness();
  const [tags,tag]=useState(['Wild']),[chosen,pick]=useState<string[]>(['a']),[tree,leaf]=useState('b');
  const [date,schedule]=useState('2026-12-13T09:30'),[open,start]=useState(false),[name,type]=useState('Atlas');
  const [brand,tint]=useState('#af3422'),[palette,choose]=useState<PaletteName>('original'),[density,scale]=useState<Density>('comfortable');
  const [mode,scheme]=useState<'light'|'dark'>(siteScheme),[font,face]=useState('Inter, "Microsoft YaHei", sans-serif'),[radius,round]=useState(4);
  const [note,say]=useState('');
  const [examples,preview]=useState(false);
  const config={brand,radius,shadow:wildness==='wild'?1:3,font:'system' as const};
  return <div className="rw-pro-stack">
    <div className="rw-pro-row">
      <DemoSelect label="配色" value={palette} options={Object.keys(presets).map(value=>({value,label:value}))}
        onValueChange={value=>{if(value!==null){const key=value as PaletteName;choose(key);tint(presets[key]);}}}/>
      <DemoSelect label="密度" value={density} options={['compact','comfortable','spacious'].map(value=>({value,label:value}))}
        onValueChange={value=>{if(value!==null)scale(value as Density);}}/>
      <Button aria-pressed={mode==='dark'} onClick={()=>scheme(mode==='dark'?'light':'dark')}>暗色</Button>
      <Input aria-label="中英文字体" value={font} onChange={e=>face(e.target.value)}/>
      <Button variant="outline" onClick={()=>start(true)}>使用引导</Button>
    </div>
    <DesignProvider wildness={wildness} className="rw-suite-panel rw-pro-stack samples12" style={{'--rw-font':font,fontFamily:'var(--rw-font)',color:'var(--rw-ink)'}}
      palette={palette} mode={mode} density={density} config={config}>
      <div className="rw-pro-row"><Button onClick={()=>{
        const blob=new Blob([JSON.stringify({config,palette,density,mode,style:{'--rw-font':font}},null,2)],{type:'application/json'});
        const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='wild-theme.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);say('已导出主题');
      }}><WildIcon name="save"/> 保存主题</Button>
        <Button asChild variant="outline"><a href="#/patterns/api">查看 API</a></Button>
        <Button disabled>不可用</Button><InputActions label="模型名称" prefix="名称" value={name} onChange={type} password/></div>
      <div className="rw-pro-row">
        <MultiSelect label="模型服务" value={chosen} items={items} onChange={pick} search={async(q,s)=>{
          await new Promise(r=>setTimeout(r,90));s.throwIfAborted();return [...items,...samples].filter(x=>x.label.toLowerCase().includes(q.toLowerCase()));
        }}/>
        <TreeSelect label="默认模型" items={[{id:'team',label:'研发组',children:items}]} value={tree} onChange={leaf}/>
        <SplitButton label="运行" onClick={()=>say('运行 '+name)} items={items} onSelect={say}/>
      </div>
      <TagInput label="标签" value={tags} onChange={tag}/>
      <DateTimePicker label="上线日期" value={date} onChange={schedule}/>
      <Card><Collapsible.Root defaultOpen><Collapsible.Trigger>版本信息</Collapsible.Trigger><Collapsible.Panel keepMounted><CardHeader><CardTitle>Atlas · {name}</CardTitle></CardHeader>
        <CardContent>{date} · {tags.join(' / ')}</CardContent></Collapsible.Panel></Collapsible.Root></Card>
      <Collapsible.Root onOpenChange={preview}><Collapsible.Trigger>预览其他组件</Collapsible.Trigger><Collapsible.Panel keepMounted>
        {examples&&<Suspense fallback={<span>…</span>}><ThemeExamples/></Suspense>}
      </Collapsible.Panel></Collapsible.Root>
      <div role="status">{note}</div>
    </DesignProvider>
    <div className="rw-pro-pair"><div className="rw-pro-stack"><ColorPicker label="主题色" value={brand} onChange={tint} presets={Object.values(presets)}/>
      <Slider label={'圆角 '+radius} min={0} max={24} value={radius} onChange={e=>round(+e.target.value)}/></div>
      <div><QRCode label="主题参数" value={JSON.stringify(config)}/><pre>{JSON.stringify({...config,density,mode,font},null,2)}</pre></div></div>
    <Tour open={open} onOpenChange={start} steps={[{title:'模型服务',body:'搜索并勾选多个服务。',target:()=>document.querySelector('.samples12')},{title:'上线时间',body:'使用本地日期与时间。'}]}/>
  </div>;
}
const schema:DesignerField[]=[
  {key:'model.name',title:'服务名称',format:'text',required:true,section:'基础'},
  {key:'zone',title:'机房',format:'select',source:'regions',section:'基础'},
  {key:'price',title:'单价',format:'money',section:'计费'},{key:'count',title:'副本数',format:'number',section:'计费'},
  {key:'total',title:'总计',format:'money',section:'计费',formula:{left:'price',op:'*',right:'count'}}];
export function Forms12(){
  const [receipt,report]=useState('');
  return <><FormStudio initial={schema} onSubmit={v=>report(JSON.stringify(v,null,2))}
    loadOptions={async(field,_parent,s)=>{await new Promise(r=>setTimeout(r,100));s.throwIfAborted();return field.source==='models'?['Atlas','Orion']:['上海','新加坡'];}}
    validate={async(v,s)=>{s.throwIfAborted();if(Number(v.price)*Number(v.count)>10000)return {key:'count',message:'总计超出一万元预算'};}}/>
    <pre role="status">{receipt}</pre></>;
}
const fence=String.fromCharCode(96).repeat(3);
const intro=['## Atlas · 巡检摘要','请求延迟下降 **12%**。','$$ t = n^2 $$',fence+'mermaid','graph LR','A[Atlas] --> B[Edge]',fence,
  fence+'ts','const cost = 58',fence].join('\n');
const sessions=[{id:'one',name:'巡检报告',group:'服务',entries:[{id:'first',question:'生成一份分析摘要',reply:intro,elapsed:120,status:'done' as const}],head:'first'}];
export function Chat12(){
  const [model,pick]=useState('a'),[mem,store]=useState(['优先使用中文']),[local,toggle]=useState(false),[note,say]=useState('');
  const [protocol,route]=useState<'openai'|'anthropic'|'local'>('local');
  const storage=useMemo(()=>indexedChatStorage('demo.12.local'),[]);
  const stream:WorkspaceStream=async function*({signal,messages,prefix}){
    if(protocol!=='local'){
      const proxy=createChatStream({model:model==='a'?'atlas':'orion',protocol});
      yield* proxy({messages,signal,attempt:1});return;
    }
    const text='**'+(model==='a'?'Atlas':'Orion')+'** · 本地演示\n\n已收到「'+messages[messages.length-1]?.content+'」。建议先核对服务配额，再安排灰度上线。';
    for(const char of text.slice(prefix.length)){signal.throwIfAborted();await new Promise(r=>setTimeout(r,32));yield char;}
  };
  return <div className="rw-pro-stack"><div className="rw-pro-row"><strong>Wild Chat</strong>
    <DemoSelect label="消息协议" value={protocol} options={[
      {value:'local',label:'本地模拟'},{value:'openai',label:'OpenAI · 同源代理'},{value:'anthropic',label:'Anthropic · 同源代理'},
    ]} onValueChange={value=>{if(value!==null)route(value as typeof protocol);}}/>
    <ModelRouter value={model} onChange={pick} models={items.map(x=>({...x,policy:x.detail}))}/>
    <Button variant="outline" aria-pressed={local} onClick={()=>toggle(!local)}>同步本机标签页</Button></div>
    <ChatWorkspace key={String(local)} enhanced initial={sessions} stream={stream} resume={protocol==='local'?stream:undefined} storage={local?storage:undefined}
      onShare={text=>void navigator.clipboard?.writeText(text).then(()=>say('已复制')).catch(()=>say('复制失败'))}
      tools={insert=><Collapsible.Root><Collapsible.Trigger>提示词与附件</Collapsible.Trigger><Collapsible.Panel keepMounted>
        <PromptStudio initial="分析 {{model}} 的成本" onApply={insert}/>
        <MultimodalComposer preview={file=><AttachmentPreview file={file}/>} onSend={async (draft,files)=>insert(draft.text+' '+files.map(f=>f.name).join(' '))}/>
      </Collapsible.Panel></Collapsible.Root>}/>
    <Collapsible.Root><Collapsible.Trigger>记忆与预算</Collapsible.Trigger><Collapsible.Panel keepMounted><MemoryPanel items={mem} onChange={store}/>
      <ContextInspector sources={mem.map(label=>({label,tokens:label.length,included:true}))}/><TokenBudget tokens={120} limit={4000} cost={.12} budget={5}/></Collapsible.Panel></Collapsible.Root>
    <span role="status">{note}</span>
  </div>;
}
export function Agent12(){
  const [kind,choose]=useState<Parameters<typeof agentTemplate>[0]>('research'),[audit,append]=useState<string[]>([]),[local,persist]=useState(false);
  return <div className="rw-pro-stack"><div className="rw-pro-row"><strong>Wild Agent · 本地执行器</strong>
    {(['research','coding','content','multi'] as const).map(k=><Button size="sm" variant="outline" aria-pressed={kind===k} key={k} onClick={()=>choose(k)}>{k} Agent</Button>)}
    <Button variant="outline" aria-pressed={local} onClick={()=>persist(!local)}>本地草稿</Button></div>
    <AgentStudio key={kind+local} initial={agentTemplate(kind)} advanced draftKey={local?'agent.12.'+kind:undefined}
      workflows={new Map([['Review',async input=>({text:'Reviewed · '+input})]])}
      execute={async(n,_,s)=>{await new Promise(r=>setTimeout(r,220));s.throwIfAborted();return {text:n.title+' · '+n.input,condition:true};}}
      onApproval={x=>append(a=>[...a,kind+' / '+x.id+' · '+(x.approved?'批准':'拒绝')+' '+new Date(x.at).toLocaleTimeString()])}/>
    {audit.map((a,i)=><small key={i}>{a}</small>)}
  </div>;
}
const project:SourceFile[]=[{id:'a',folder:'src',name:'model.ts',text:'export const model = {\n  name: "Atlas",\n  concurrency: 8\n};'},
  {id:'b',folder:'docs',name:'readme.md',text:intro,language:'markdown'},{id:'c',folder:'src',name:'index.html',language:'text',text:'<h2>Wild Editor</h2><p>Atlas · online</p>'}];
export function Editor12(){
  const [files,save]=useState(project),[target,pick]=useState('b'),[command,run]=useState('ls');
  const active=files.find(f=>f.id===target)??files[0];
  return <><strong>Wild Editor · 内存项目</strong>
    <EditorWorkspace initial={project} onSave={async v=>save(v)} storageKey="editor.12">
      <DockLayout items={[
        {id:'terminal',title:'终端 · 本地模拟',position:{x:0,y:0,w:5,h:6},content:<><Input aria-label="终端命令" value={command} onChange={e=>run(e.target.value)}/>
          <pre>{command==='ls'?files.map(f=>f.name).join('\n'):command==='pwd'?'/demo':'ls · pwd'}</pre></>},
        {id:'preview',title:'保存后预览',position:{x:5,y:0,w:7,h:6},content:<><div className="rw-pro-row">{files.map(f=><Button variant="quiet" key={f.id} onClick={()=>pick(f.id)}>{f.name}</Button>)}</div>
          {active&&<ArtifactPreview title={active.name} source={active.text} format={active.name.endsWith('html')?'html':active.language==='markdown'?'markdown':'text'}/>}</>},
        {id:'assistant',title:'AI',position:{x:0,y:6,w:12,h:10},content:<Chat12/>}
      ]}/>
    </EditorWorkspace></>;
}
export function Write12(){
  const [body,type]=useState('# 模型上线记录\n\n输入 / 插入内容，输入 @ 引用模型。');
  return <WritingStudio label="编辑正文" value={body} onChange={type} draftKey="draft.12" mentions={['Atlas','Orion']}
    assist={async(s,op)=>op==='expand'?s+'，并记录复核结论。':op==='rewrite'?'复核结果 · '+s:s.trim()+'。'}/>;
}
export function Charts12(){
  const [tick,step]=useState(0),[live,play]=useState(false);
  useEffect(()=>{if(!live)return;const id=setInterval(()=>step(n=>n+1),1500);return()=>clearInterval(id);},[live]);
  const rows=useMemo<Metric[]>(()=>Array.from({length:24},(_,i)=>({
    id:String(i),label:'Atlas '+(i+1),value:Math.round(58+37*Math.sin((i+tick)/4)),secondary:1200+i*67,
    date:new Date(Date.UTC(2026,11,i+1)).toISOString().slice(0,10),links:[String((i+1)%24)],
    children:items.map((x,j)=>({...x,value:(j+1)*(i+2)}))
  })),[tick]);
  return <><div className="rw-pro-row"><strong>Atlas · 服务分析</strong><Button aria-pressed={live} onClick={()=>play(!live)}>实时更新</Button></div>
    <DashboardStudio data={rows} label="模型健康度" storageKey="metrics.12"/></>;
}
export function Touch12(){
  const [note,say]=useState('Atlas'),[body,write]=useState('');
  return <KeyboardViewport><div className="rw-pro-stack"><strong>按住卡片或使用操作按钮</strong>
    <LongPressMenu label="模型操作" items={items} onSelect={say}>
      <Watermark text="WILD UI"><Card><CardTitle>模型 · {note}</CardTitle><CardContent><RichMarkdown source="本机草稿 · **仅演示**"/></CardContent></Card></Watermark>
    </LongPressMenu>
    <Input value={body} onChange={e=>write(e.target.value)} aria-label="备注"/>
    <span role="status">{body}</span></div></KeyboardViewport>;
}

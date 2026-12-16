import { useSiteWildness } from './site-prefs';
import { LegacyNav, useLegacyTheme } from './legacy-nav';
import {useMemo,useState} from 'react';
import {Button,ColorPicker,StatCard,Switch,InsightChart,DiffView,StreamingMarkdown,Slider} from '../src';
import {WildProvider,SharedEditor,StudioBuilder,BlueprintView,createRegistry,browserChannel,useSharedDocument,
  type Plugin,type Blueprint,type SystemConfig} from '../src/platform/react';
import './platform.css';

const registry=createRegistry<Plugin>([
  {kind:'note',label:'说明',version:2,fields:[{key:'body',label:'正文',initial:'本周优先检查高延迟服务。'}],
    migrate:(_,raw)=>({body:(raw as {text:string}).text}),render:({block})=><p>{block.settings.body}</p>},
  {kind:'metric',label:'指标',version:1,fields:[{key:'value',label:'读数',initial:'99.8%'},{key:'label',label:'名称',initial:'可用性'}],
    render:({block})=><StatCard label={block.settings.label} value={block.settings.value} trend={[83,84,89,86,94,99]}/>},
  {kind:'chart',label:'趋势',version:1,fields:[{key:'type',label:'图表类型',initial:'axes',options:['axes','waterfall','heatmap']}],
    render:({block})=><InsightChart label={block.title} kind={block.settings.type as 'axes'|'waterfall'|'heatmap'}
      data={[31,28,37,18,42,56,45].map((value,i)=>({id:String(i),value,label:'Day '+(i+1),secondary:60-value}))}/>},
  {kind:'quota',label:'参数',version:1,fields:[{key:'label',label:'参数名',initial:'配额'}],
    render:({block})=><Slider label={block.settings.label} defaultValue={50}/>},
  {kind:'draft',label:'提示词',version:1,fields:[{key:'prompt',label:'初始提示词',initial:'检查过去 7 天的调用记录。'}],
    render:({block})=><StreamingMarkdown markdown={block.settings.prompt}/>},
]);
function template(title:string,kinds:string[]):Blueprint{
  return {schema:2,title,blocks:kinds.map((kind,i)=>({...registry.make(kind,'block'+i),span:i===2?2:1}))};
}
const templates=[template('服务概览',['metric','quota','chart']),template('写作工作台',['note','draft']),template('周报',['metric','note','chart'])];
function SharedPlan({author}:{author:string}){
  const channel=useMemo(()=>browserChannel('demo','workspace-2',author,templates[0],registry.isBlueprint),[author]);
  const {session,change,save,saving,error,resolve,refresh}=useSharedDocument(channel);
  const [preview,toggle]=useState(false);
  if(!session)return <Button onClick={refresh}>{error?'读取失败，重试':'载入布局'}</Button>;
  const plan=session.draft;
  return <section className="rw-pro-stack">
    <div className="rw-pro-row">
      <h2>{plan.title}</h2><output>V{session.base.version} · {session.dirty?'草稿':'已同步'}</output>
      <Button variant="secondary" aria-pressed={preview} onClick={()=>toggle(!preview)}>{preview?'继续编辑':'预览布局'}</Button>
      <Button disabled={saving||!session.dirty||!!session.conflict} onClick={save}>保存布局</Button>
    </div>
    {error&&<p role="alert">保存或同步失败。<Button onClick={refresh}>重新读取</Button></p>}
    {session.conflict&&<div className="rw-pro-stack"><DiffView kind="code" before={JSON.stringify(plan,null,2)} after={JSON.stringify(session.conflict.value,null,2)}/>
      <div className="rw-pro-row"><Button onClick={()=>resolve('remote')}>使用新布局</Button><Button variant="secondary" onClick={()=>resolve('local')}>保留当前草稿</Button></div></div>}
    {preview?<BlueprintView registry={registry} value={plan}/>:<>
      <div className="rw-pro-row">{templates.map(t=><Button key={t.title} size="sm" variant="secondary" onClick={()=>change(t)}>套用{t.title}</Button>)}</div>
      <StudioBuilder registry={registry} value={plan} onChange={change}/>
    </>}
  </section>;
}
const validText=(v:unknown):v is string=>typeof v==='string'&&v.length<=100000;
export default function Platform(){
  const [author]=useState(()=>'访客 '+crypto.randomUUID().slice(0,4));
  const [tab,pick]=useState('shared'),[dark,night]=useLegacyTheme(),[compact,dense]=useState(false);
  const wildness = useSiteWildness();
  const [brand,paint]=useState<string>(),[shadow,depth]=useState<number>();
  const layer = shadow ?? (wildness === 'wild' ? 1 : 3);
  const channel=useMemo(()=>browserChannel('demo','prompt-2',author,'服务周报\n\n本周用量\n\n风险与建议',validText),[author]);
  const config:Partial<SystemConfig>={wildness,mode:dark?'dark':'light',density:compact?'compact':'comfortable',
    light:{brand:brand??'#af3422',radius:4,shadow:layer,font:'system'},dark:{brand:brand??'#ae3126',radius:4,shadow:layer,font:'system'}};
  return <WildProvider system={config} className="wild-platform">
    <LegacyNav/>
    <main><nav className="lab-quick-nav" aria-label="更多演示"><a href="#/patterns/1.3">生产应用实验室</a>
      <a href="#/patterns/2.0" target="_blank" rel="noopener">打开第二个窗口 ↗</a></nav>
      <header><small>WILD UI / 2.0 · RELEASE CANDIDATE</small><h1>共享工作空间</h1>
        <p>在同一浏览器打开两个窗口，分别修改不同段落，或一起调整服务看板。当前为本地演示。</p>
      </header>
      <div className="rw-pro-row"><strong>{author}</strong>
        <Switch label="深色" checked={dark} onChange={()=>night(!dark)}/>
        <Switch label="紧凑" checked={compact} onChange={()=>dense(!compact)}/>
        <Button variant="secondary" aria-pressed={tab==='shared'} onClick={()=>pick('shared')}>协作文本</Button>
        <Button variant="secondary" aria-pressed={tab==='builder'} onClick={()=>pick('builder')}>搭建工作台</Button>
        <Button variant="secondary" aria-pressed={tab==='system'} onClick={()=>pick('system')}>设计参数</Button>
      </div>
      <div className="rw-v2-block" hidden={tab!=='shared'}><h2>共同编辑</h2>
        <p>停笔后自动同步。重叠的修改会保留两份，请先对比再保存。请勿输入个人信息或密钥。</p>
        <SharedEditor label="协作草稿" channel={channel}/></div>
      <div hidden={tab!=='builder'}><SharedPlan author={author}/></div>
      <div hidden={tab!=='system'} className="rw-v2-stage"><div className="rw-v2-grid">
        <section className="rw-v2-block rw-pro-stack"><h2>品牌与触感</h2>
          <ColorPicker label="品牌色" value={brand ?? (dark ? '#ae3126' : '#af3422')} onChange={paint} presets={['#ad3924','#216443','#155079']}/>
          <Slider label={'面板投影 '+layer+' px'} min={0} max={10} value={layer} onChange={e=>depth(+e.target.value)}/>
          <Button onClick={()=>{paint(undefined);depth(undefined);}}>恢复默认</Button>
        </section>
        <section className="rw-v2-block"><h2>嵌套主题</h2>
          <WildProvider system={{mode:dark?'light':'dark',density:'spacious',locale:'en-US'}} className="rw-v2-block">
            <Button>Preview</Button>
          </WildProvider>
          <pre>{JSON.stringify(config,null,2)}</pre>
        </section>
      </div></div>
    </main>
  </WildProvider>;
}

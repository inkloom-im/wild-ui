import { useSiteTheme, useSiteWildness } from './site-prefs';
import { DemoSelect } from './demo-select';
import {useEffect,useState} from 'react';
import {Button,Checkbox,CodeEditor,Collapsible,DesignProvider,DiffView,InsightChart,MatrixGrid,Slider,Switch,TextField,WritingStudio,type PaletteName} from '../src';
import {presets} from '../src/suite/design';
import {downloadCsv,tableCsv} from '../src/table-csv';
import {Lab} from './lab-shell';
import {Admin13} from './admin13';
import {Arena,Execution} from './operations13';
import './workbench13.css';

function Prompt(){
  const [file,open]=useState(()=>sessionStorage.getItem('wild:file')==='tools'?'tools':'system');
  return <section className="rw-pro-stack"><h2>Prompt Studio</h2>
    <div className="rw-pro-row">{['system','tools'].map(name=><Button variant="outline" key={name} aria-pressed={file===name} onClick={()=>{sessionStorage.setItem('wild:file',name);open(name);}}>{name}.md</Button>)}</div>
    <Document key={file} file={file}/>
  </section>;
}
function Document({file}:{file:string}){
  const key='wild:demo:prompt:'+file;
  const [text,set]=useState(()=>localStorage.getItem(key)??'# '+file+'\n\n请检查服务指标。');
  const [versions,save]=useState<string[]>(()=>{
    try{const data=JSON.parse(localStorage.getItem(key+':versions')??'[]');if(Array.isArray(data)&&data.every(v=>typeof v==='string'))return data;}catch{}
    return [];
  });
  const [external,warn]=useState<string>(),[preview,review]=useState<string>(),[source,toggle]=useState(false);
  const [note,say]=useState('');
  function change(value:string){
    set(value);
    if(external===undefined)try{localStorage.setItem(key,value);say('草稿已保存');}catch{say('草稿保存失败');}
  }
  function snapshot(){
    const next=[...versions.slice(-19),text];
    try{localStorage.setItem(key+':versions',JSON.stringify(next));save(next);say('已保存 V'+next.length);}
    catch{say('版本保存失败');}
  }
  useEffect(()=>{
    const sync=(e:StorageEvent)=>{if(e.key===key&&e.newValue!==text)warn(e.newValue??'');};
    const handle=(e:KeyboardEvent)=>{if((e.metaKey||e.ctrlKey)&&e.key==='s'&&!e.isComposing){e.preventDefault();snapshot();}};
    window.addEventListener('storage',sync);window.addEventListener('keydown',handle);
    return()=>{window.removeEventListener('storage',sync);window.removeEventListener('keydown',handle);};
  });
  return <div className="rw-pro-stack">
    <div className="rw-pro-row site-toolbar site-control-row"><Switch label="源码模式" checked={source} onChange={()=>toggle(!source)}/>
      <Button onClick={snapshot}>保存版本</Button>
      <DemoSelect className="site-toolbar-field" label="历史版本" placeholder="请选择版本" value={null} disabled={!versions.length}
        options={versions.map((_,i)=>({value:String(i),label:'V'+(i+1)}))}
        onValueChange={value=>{if(value!==null)review(versions[Number(value)]);}}/><output>{note}</output></div>
    {external!==undefined&&<div role="alert">其他窗口已修改文档
      <DiffView kind="text" before={text} after={external}/>
      <Button onClick={()=>{set(external);warn(undefined);}}>读取外部修改</Button>
      <Button onClick={()=>{localStorage.setItem(key,text);warn(undefined);}}>保留本地内容</Button></div>}
    {preview!==undefined&&<><DiffView kind="text" before={text} after={preview}/>
      <div className="rw-pro-row"><Button onClick={()=>{change(preview);review(undefined);}}>采用修改</Button>
      <Button variant="outline" onClick={()=>review(undefined)}>取消预览</Button></div></>}
    <Collapsible.Root><Collapsible.Trigger>文档大纲</Collapsible.Trigger><Collapsible.Panel keepMounted>
      {text.split('\n').filter(l=>/^#+ /.test(l)).map((line,i)=><p key={i}>{line}</p>)}
    </Collapsible.Panel></Collapsible.Root>
    {source?<CodeEditor value={text} label={file+'.md'} language="markdown" baseline={versions.at(-1)??''}
      diagnostics={text.includes('TODO')?[{from:text.indexOf('TODO'),to:text.indexOf('TODO')+4,severity:'warning',message:'待补全'}]:[]} onChange={change}/>:
      <><small>选中文字可试用本地模拟改写。草稿仅保存在此浏览器，请勿输入密钥。</small>
      <WritingStudio value={text} label="提示词" onChange={change} assist={async (v,a)=>a==='expand'?v+' 请附上证据和建议。':a==='polish'?v.trim()+'。':'请逐项说明 '+v}/></>}
  </div>;
}
const series=Array.from({length:1440},(_,i)=>({id:String(i),label:String(Math.floor(i/60)).padStart(2,'0')+':'+String(i%60).padStart(2,'0'),
  value:Math.round(300+170*Math.sin(i/40)+(i%113===0?600:0)),secondary:5+i%17}));
function Monitor(){
  const [start,from]=useState(0),[end,to]=useState(1439),[limit,threshold]=useState(800),[id,select]=useState('0');
  const [reverse,flip]=useState(()=>localStorage.getItem('wild:order')==='reverse');
  const rows=series.slice(start,end+1);
  const alerts=rows.filter(d=>d.value>limit);
  const sum=(list:typeof rows)=>list.reduce((n,r)=>n+r.value,0);
  const prior=sum(series.slice(Math.max(0,start-rows.length),start));
  const mean=Math.round(sum(rows.slice(-30))/Math.min(rows.length,30));
  return <section className="rw-pro-stack"><h2>运营监控中心</h2>
    <p>选定范围内调用 {sum(rows).toLocaleString('zh-CN')} 次 · 环比 {start>=rows.length&&prior?((sum(rows)/prior-1)*100).toFixed(1)+'%':'缺少上期数据'} · 下一分钟估算 {mean} 次</p>
    <small>模拟数据。估算采用最近 30 个可用点的均值。横拖图表或用滑块调整范围。</small>
    <div className="wild-cards"><Slider label={'从 '+series[start].label} min={0} max={end} value={start} onChange={e=>from(+e.target.value)}/>
      <Slider label={'至 '+series[end].label} min={start} max={1439} value={end} onChange={e=>to(+e.target.value)}/>
      <Slider label={'阈值 '+limit} min={200} max={1100} value={limit} onChange={e=>threshold(+e.target.value)}/></div>
    <div className="rw-pro-row"><Button onClick={()=>{from(0);to(1439);}}>重置时间轴</Button>
      <Button variant="outline" onClick={()=>{localStorage.setItem('wild:order',reverse?'normal':'reverse');flip(!reverse);}}>交换图表</Button>
      <Button variant="outline" onClick={()=>downloadCsv(tableCsv(rows,[{id:'time',header:'时间',value:d=>d.label},{id:'value',header:'调用量',value:d=>d.value}]),'metrics.csv')}>导出数据</Button>
      <output>超出阈值 {alerts.length} 次</output></div>
    <div className="wild-cards">{(reverse?[1,0]:[0,1]).map(i=><InsightChart key={i} kind="axes" label={i?'错误次数':'调用量'} data={i?rows.map(d=>({...d,value:d.secondary,secondary:d.value})):rows}
      threshold={i?undefined:limit} onBrush={(left,right)=>{from(+left.id);to(+right.id);select(left.id);}}
      selected={id} onSelect={d=>select(d.id)}/>)}</div>
    <MatrixGrid label="异常记录" rows={alerts} onChange={()=>{}} columns={[{key:'time',label:'时间',read:d=>d.label},{key:'calls',label:'调用量',read:d=>d.value}]}
      onPick={d=>select(d.id)} activeId={id}/>
  </section>;
}
const states=['常规','禁用','校验异常','加载中'];
function Design(){
  const scheme = useSiteTheme(), wildness = useSiteWildness();
  const [palette,choose]=useState<PaletteName>('original'),[theme,night]=useState<"light"|"dark">(),[density,set]=useState<'compact'|'comfortable'|'spacious'>('comfortable');
  const dark = (theme ?? scheme) === "dark";
  return <section className="rw-pro-stack"><h2>组件设计实验室</h2>
    <div className="rw-pro-row">
      <DemoSelect label="配色" value={palette} options={Object.keys(presets).map(value=>({value,label:value}))}
        onValueChange={value=>{if(value!==null)choose(value as PaletteName);}}/>
      <DemoSelect label="密度" value={density} options={['compact','comfortable','spacious'].map(value=>({value,label:value}))}
        onValueChange={value=>{if(value!==null)set(value as typeof density);}}/>
      <Switch label="深色" checked={dark} onChange={e=>night(e.currentTarget.checked?"dark":"light")}/>
    </div>
    <DesignProvider wildness={wildness} mode={dark?'dark':'light'} density={density} palette={palette} className="wild-cards">
      {states.map((label,i)=><section key={label} className="rw-suite-panel rw-pro-stack" aria-label={label}>
        <strong>{label}</strong>
        <TextField label="模型名" defaultValue="Atlas" error={i===2?'名称已存在':undefined} disabled={i===1}/>
        <Slider label="配额" defaultValue={45} disabled={i===1}/>
        <Checkbox label="记录日志" defaultChecked disabled={i===1}/><Switch label="启用" defaultChecked disabled={i===1}/>
        <Button disabled={i===1} loading={i===3}>保存</Button>
      </section>)}
    </DesignProvider>
  </section>;
}
const pages=[['models','模型服务',Admin13],['arena','竞技场',Arena],['runs','执行中心',Execution],['prompt','提示词',Prompt],['monitor','运营监控',Monitor],['design','设计实验室',Design]] as const;
export default function Workbench13(){
  const current=pages.find(p=>p[0]===location.hash.split('/')[3])??pages[0],Page=current[2];
  return <Lab title="生产应用实验室" mark="1.3 · WORKSPACE">
    <div className="wild-nav" role="navigation" aria-label="场景">{pages.map(([key,label])=>
      <a key={key} href={'#/patterns/1.3/'+key} aria-current={current[0]===key?'page':undefined}>{label}</a>)}</div>
    <div className="wild-scene"><Page/></div>
  </Lab>;
}

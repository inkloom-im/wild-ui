import {useRef,useState} from 'react';
import {Bubble,Button,Chart,MessageNotice,NativeSelect,Questionnaire,Trace} from '../src';
import type {Spec} from './catalog';

function BubblePreview(){
  const [status,setStatus]=useState('发送失败');
  const thread=useRef<HTMLDivElement>(null);
  return <div ref={thread} tabIndex={-1} role="group" aria-label="审稿对话" className="rw-bubble-thread">
    <Bubble author="审稿人" time="14:08" dateTime="14:08">封面边缘有裁切，请换回原图。</Bubble>
    <Bubble author="编辑" time="14:09" dateTime="14:09" align="end" status={status}
      actions={status==='发送失败'?<Button size="sm" variant="secondary" onClick={()=>{thread.current?.focus();setStatus('已送达');}}>重发回复</Button>:null}>已恢复原图，等你确认。</Bubble>
  </div>;
}
function MessagePreview(){
  const [visible,setVisible]=useState(true),[read,setRead]=useState(false);
  const shell=useRef<HTMLDivElement>(null), restore=useRef<HTMLButtonElement>(null);
  return <div ref={shell} tabIndex={-1} role="group" aria-label="通知操作" className="rw-plan-demo">{visible?<MessageNotice title="素材检验报告" tone={read?'success':'warning'} metadata={read?'已标记为已读':'今天 · 未读'}
    onDismiss={()=>{setVisible(false);requestAnimationFrame(()=>restore.current?.focus());}} actions={<Button size="sm" variant="secondary" disabled={read} onClick={()=>{shell.current?.focus();setRead(true);}}>标为已读</Button>}>
      <p>有一张封面分辨率低于导出要求。</p>
    </MessageNotice>:<Button ref={restore} variant="secondary" onClick={()=>{shell.current?.focus();setVisible(true);}}>恢复通知</Button>}</div>;
}
function ChartPreview(){
  const [week,setWeek]=useState(0);
  return <div className="rw-plan-demo">
    <Chart label={week?'本周各步骤耗时':'上周各步骤耗时'} unit="秒" max={60}
      data={[{id:'edit',label:'整理素材',value:week?12:15},{id:'render',label:'生成预览',value:week?33:48},{id:'check',label:'核对封面',value:week?8:13}]}/>
    <Button size="sm" variant="secondary" onClick={()=>setWeek(value=>1-value)}>{week?'看上周':'看本周'}</Button>
  </div>;
}
function TracePreview(){
  return <Trace label="导出过程记录" spans={[{id:'export',label:'导出封面',start:0,duration:460,status:'error',children:[
    {id:'open',label:'读取原图',start:0,duration:160,status:'ok'},
    {id:'encode',label:'编码预览',start:180,duration:280,status:'error',details:<p>示例：缩略图尺寸超过设定值。</p>},
  ]},{id:'save',label:'保存原始草稿',start:470,duration:35,status:'ok'}]}/>;
}
function QuestionnairePreview(){
  const [result,setResult]=useState('');
  return <div className="rw-plan-demo"><Questionnaire label="交付要求问卷" questions={[
    {id:'format',label:'需要哪种交付？',required:true,options:[{value:'video',label:'短片'},{value:'image',label:'封面'}]},
    {id:'captions',label:'短片需要字幕吗？',required:true,options:[{value:'yes',label:'需要字幕'},{value:'no',label:'不需要字幕'}],when:answers=>answers.format==='video'},
    {id:'time',label:'验收时间',required:true,options:[{value:'today',label:'今天验收'},{value:'tomorrow',label:'明天验收'}]},
  ]} onSubmit={answers=>setResult((answers.format==='video'?'交付短片':'交付封面')+(answers.captions==='yes'?'，附字幕':'')+(answers.time==='today'?'，今天验收':'，明天验收'))}/>
  {result&&<p role="status">{result}</p>}</div>;
}
function NativePreview(){
  const [result,setResult]=useState('');
  return <form className="rw-plan-demo" onReset={()=>setResult('')} onSubmit={event=>{
    event.preventDefault();const method=new FormData(event.currentTarget).get('format');
    setResult('表单值：'+method);
  }}>
    <NativeSelect label="旧表单导出格式" name="format" defaultValue="pdf" required placeholder="选择格式" options={[
      {value:'png',label:'PNG 图片'},{value:'webp',label:'WebP 图片'},{value:'pdf',label:'PDF（未开放）',disabled:true},
    ]}/>
    <div className="rw-final-actions"><Button type="submit">保存格式</Button><Button type="reset" variant="secondary">重置表单</Button></div>
    <span role="status">{result}</span>
  </form>;
}
export const operationsCatalog:readonly Spec[]=[
  {id:'bubble',name:'Bubble',title:'对话气泡',category:'展示',summary:'支持人员对话的头像外正文、时刻、送达状态和重发动作。',keyboard:'只让真正的气泡动作进 Tab 顺序。',controls:[],api:[['author / time / dateTime','string','消息作者与时间。'],['align / status / actions','start | end / string / ReactNode','消息排列、送达状态和插槽。']],preview:()=> <BubblePreview/>,code:()=> '<Bubble author="审稿人" time="14:08">请换回原图。</Bubble>'},
  {id:'message-notice',name:'MessageNotice',title:'消息通知',category:'反馈',summary:'面向工作区收件箱，不依赖 AI 角色或模型生成状态。',keyboard:'通知本身不抢焦点，关闭、标为已读等动作用标准按钮。',controls:[],api:[['title / tone / metadata','string / enum / ReactNode','通知标题、语义和元信息。'],['onDismiss / actions','callback / ReactNode','由业务负责状态变更。']],preview:()=> <MessagePreview/>,code:()=> '<MessageNotice title="素材校验" tone="warning">请补充封面。</MessageNotice>'},
  {id:'chart',name:'Chart',title:'横向图表',category:'展示',summary:'在同一刻度下比较数据。切换周期时，凹槽中的刻度条随数值更新。',keyboard:'Tab 到周期按钮切换。每行同时显示标签和原值。',controls:[],api:[['data','readonly ChartDatum[]','稳定 ID、可读名称与非负数值。'],['max','number','跨周期比较时使用同一个上限。'],['unit / formatValue','string / function','单位及数字格式。']],preview:()=> <ChartPreview/>,code:()=> '<Chart label="处理耗时" unit="秒" max={60} data={measurements} />'},
  {id:'trace',name:'Trace',title:'流程追踪',category:'展示',summary:'各阶段在同一时间轨道上显示偏移与耗时。展开可查看子阶段和详情。',keyboard:'Tab 到阶段，Enter 或空格展开。',controls:[],api:[['spans','readonly TraceSpan[]','阶段状态、偏移、持续时间和嵌套子阶段。']],preview:()=> <TracePreview/>,code:()=> '<Trace label="导出记录" spans={runs} />'},
  {id:'questionnaire',name:'Questionnaire',title:'分步问卷',category:'表单',summary:'按已有答案决定后续问题，可返回修改，不提交已跳过的答案。',keyboard:'原生单选与必填校验；翻题时焦点回到问卷。',controls:[],api:[['questions / onSubmit','readonly Question[] / callback','问题及可见分支答案；when 根据答案决定问题是否可见。'],['defaultAnswers','Readonly<Record<string,string>>','初始回填。']],preview:()=> <QuestionnairePreview/>,code:()=> '<Questionnaire label="交付要求" questions={questions} onSubmit={save} />'},
  {id:'native-select',name:'NativeSelect',title:'原生表单适配',category:'表单',summary:'兼容旧表单的原生字段值、必填校验和重置，视觉仍用 Wild 下拉。',keyboard:'只聚焦主题下拉；错误时回到可见入口，不打开系统菜单。',controls:[],api:[['name / form / required','string / string / boolean','字段名、表单关联和必填。'],['value / defaultValue / onNativeChange','controlled / initial / event','受控值、初始值与原生字段变更事件。']],preview:()=> <NativePreview/>,code:()=> '<NativeSelect label="导出格式" name="format" options={formats} required />'},
];

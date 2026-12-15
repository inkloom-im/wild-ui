import { useEffect,useState } from 'react';
import { Breadcrumb,Button,Collapsible,Kbd,Separator,TextField,Toggle,ToggleGroup } from '../src';
import type { Spec } from './catalog';

function BreadcrumbPreview(){
  const [depth,setDepth]=useState(()=> [1,2].includes(Number(new URLSearchParams(window.location.search).get('breadcrumbLevel'))) ? Number(new URLSearchParams(window.location.search).get('breadcrumbLevel')) : 3);
  const labels=['工作台','素材库','封面'];
  return <div className="rw-plan-demo">
    <Breadcrumb items={labels.slice(0,depth).map((label,i)=>({id:String(i),label,
      href:i<depth-1?'?breadcrumbLevel='+(i+1)+'#/components/breadcrumb':undefined}))}
      onClick={e=>{
        const link=(e.target as HTMLElement).closest('a');
        if(!link || e.button!==0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        setDepth(Number(new URL(link.href).searchParams.get('breadcrumbLevel')));
      }}/>
    <p role="status">当前目录：{labels[depth-1]}</p>
    <Button size="sm" variant="secondary" onClick={()=>setDepth(3)}>返回封面</Button>
  </div>;
}
function KbdPreview(){
  const [opens,setOpens]=useState(0);
  useEffect(()=>{
    const invoke=(event:KeyboardEvent)=>{
      if(event.key==='?' && !(event.target instanceof HTMLElement && event.target.closest('input,textarea,[contenteditable="true"]'))){
        event.preventDefault(); setOpens(value=>value+1);
      }
    };
    window.addEventListener('keydown',invoke);
    return ()=>window.removeEventListener('keydown',invoke);
  },[]);
  return <div className="rw-plan-demo">
    <Button size="sm" variant="secondary" onClick={()=>setOpens(value=>value+1)}>打开帮助 <Kbd>?</Kbd></Button>
    <div role="status">{opens?'快捷键帮助已打开（'+opens+'）':'按 ? 或点击按钮查看帮助。'}</div>
    <p><Kbd>Ctrl</Kbd> + <Kbd>K</Kbd> 表示组合按键。</p>
  </div>;
}
function CollapsiblePreview(){
  return <div className="rw-plan-demo">
    <Collapsible.Root><Collapsible.Trigger>高级导出设置</Collapsible.Trigger>
      <Collapsible.Panel keepMounted><TextField label="文件名前缀" defaultValue="封面"/></Collapsible.Panel>
    </Collapsible.Root>
  </div>;
}
function TogglePreview(){
  const [grid,setGrid]=useState(true);
  return <div className="rw-plan-demo">
    <Toggle pressed={grid} onPressedChange={setGrid}>显示网格</Toggle>
    <div className="rw-toggle-preview" data-grid={grid}><span role="status">{grid?'网格已显示':'网格已隐藏'}</span></div>
  </div>;
}
function ToggleGroupPreview(){
  const [formats,setFormats]=useState<readonly string[]>(['粗体']);
  return <div className="rw-plan-demo">
    <ToggleGroup aria-label="校对标记" multiple value={formats} onValueChange={setFormats}>
      <Toggle value="粗体">粗体</Toggle><Toggle value="斜体">斜体</Toggle>
      <Toggle value="下划线">下划线</Toggle><Toggle value="高亮" disabled>高亮</Toggle>
    </ToggleGroup>
    <p role="status">已应用：{formats.length?formats.join('、'):'无'}</p>
  </div>;
}

export const generalFoundationsCatalog: readonly Spec[]=[
  {id:'breadcrumb',name:'Breadcrumb',title:'面包屑',category:'导航',summary:'用目录层级定位当前页，并提供祖先目录链接。',
    keyboard:'Tab 和 Enter 访问上级目录；当前页不是链接。',controls:[],preview:()=> <BreadcrumbPreview/>,
    api:[['items','readonly BreadcrumbItem[]','按层级提供链接，最后一项是当前页。'],['label / separator','string / ReactNode','导航名称及仅视觉使用的分隔符。']],
    code:()=>'<Breadcrumb items={[{ id: "root", label: "工作台", href: "/" }, { id: "cover", label: "封面" }]} />'},
  {id:'separator',name:'Separator',title:'分隔线',category:'展示',summary:'在独立内容之间标明界限，横向或纵向均可用；装饰用分隔线对辅助技术隐藏。',
    keyboard:'分隔线不抢占焦点顺序。',controls:[],preview:()=> <div className="rw-plan-demo"><strong>导出记录</strong><Separator/><div className="rw-separator-demo"><span>12 条完成</span><Separator orientation="vertical"/><span>1 条失败</span></div><Separator decorative/></div>,
    api:[['orientation','horizontal | vertical','默认横向。'],['decorative','boolean','为真时不向辅助技术暴露。']],code:()=>'<Separator orientation="vertical" />'},
  {id:'kbd',name:'Kbd',title:'快捷键标记',category:'展示',summary:'以不抢焦点的按键标记提示快捷键；真实快捷键由应用处理。',
    keyboard:'本例按 ? 打开帮助。组合键可以逐键标注。',controls:[],preview:()=> <KbdPreview/>,
    api:[['children','ReactNode','单个按键名，必要时提供 aria-label。']],code:()=>'<><Kbd>Ctrl</Kbd> + <Kbd>K</Kbd></>'},
  {id:'collapsible',name:'Collapsible',title:'单区折叠',category:'导航',summary:'展开非必填设置，关闭时保留用户输入，不改变内容区宽度。',
    keyboard:'Enter / Space 切换；展开后 Tab 进入表单。',controls:[],preview:()=> <CollapsiblePreview/>,
    api:[['Root.open / defaultOpen','boolean','支持受控状态与默认展开。'],['Panel.keepMounted','boolean','收起时保留表单草稿。']],
    code:()=>'<Collapsible.Root><Collapsible.Trigger>高级设置</Collapsible.Trigger><Collapsible.Panel keepMounted>内容</Collapsible.Panel></Collapsible.Root>'},
  {id:'toggle',name:'Toggle',title:'切换按钮',category:'操作',summary:'在工具条开启或关闭一个影响预览的选项，选中时保留内凹反馈。',
    keyboard:'Enter / Space 切换按下状态。',controls:[],preview:()=> <TogglePreview/>,
    api:[['pressed / defaultPressed','boolean','受控或初始按下状态。'],['onPressedChange','(pressed) => void','把变化回传给业务层。']],
    code:()=>'<Toggle defaultPressed>显示网格</Toggle>'},
  {id:'toggle-group',name:'Toggle Group',title:'切换按钮组',category:'操作',summary:'组合可独立切换的工具按钮，支持单选、多选、禁用和键盘移动焦点。',
    keyboard:'方向键在按钮间移焦，Enter / Space 切换。',controls:[],preview:()=> <ToggleGroupPreview/>,
    api:[['multiple','boolean','开启多选，默认单选。'],['value / defaultValue','readonly string[]','当前或默认按下的值。']],
    extraImports:['Toggle'],
    code:()=>'<ToggleGroup aria-label="校对标记" multiple><Toggle value="bold">粗体</Toggle><Toggle value="italic">斜体</Toggle></ToggleGroup>'},
];

import { useRef,useState } from 'react';
import { AlertDialog,AspectRatio,Avatar,Button,ButtonGroup,ScrollArea,Sheet,TextField,type SheetSide } from '../src';
import type { Spec } from './catalog';

const photo = 'data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 168"><rect width="300" height="168" fill="#e5ddce"/><circle cx="117" cy="83" r="43" fill="#a93629"/><path d="M165 43h100v82H165z" fill="#242422"/><path d="M172 118h86" stroke="#fff8d7" stroke-width="4"/></svg>');
function DeletePreview(){
  const [deleted,setDeleted]=useState(false);
  const cancel=useRef<HTMLButtonElement>(null);
  return <div className="rw-plan-demo">
    <AlertDialog.Root><AlertDialog.Trigger>删除草稿</AlertDialog.Trigger>
      <AlertDialog.Content initialFocus={cancel}><AlertDialog.Title>删除草稿「封面草案」？</AlertDialog.Title>
        <AlertDialog.Description>只删除当前演示草稿，不会更改其他稿件。</AlertDialog.Description>
        <div className="rw-dialog-actions"><AlertDialog.Close ref={cancel}>取消</AlertDialog.Close>
          <AlertDialog.Close render={<Button variant="danger"/>} onClick={()=>setDeleted(true)}>确认删除</AlertDialog.Close>
        </div>
      </AlertDialog.Content>
    </AlertDialog.Root>
    <div role="status">{deleted?'已删除演示草稿':'草稿仍在'}</div>
  </div>;
}
function SheetPreview(){
  const [side,setSide]=useState<SheetSide>('right');
  const [note,setNote]=useState('封面 v2');
  return <div className="rw-plan-demo">
    <ButtonGroup aria-label="面板位置">{(['right','left','top','bottom'] as const).map((value,i)=><Button size="sm" key={value}
      variant="secondary" aria-pressed={side===value} onClick={()=>setSide(value)}>{['右侧','左侧','顶部','底部'][i]}</Button>)}</ButtonGroup>
    <Sheet.Root><Sheet.Trigger>查看稿件属性</Sheet.Trigger>
      <Sheet.Content side={side}><Sheet.Title>稿件属性</Sheet.Title><Sheet.Description>关闭面板后，当前草稿仍会保留。</Sheet.Description>
        <TextField label="稿件名称" value={note} onChange={event=>setNote(event.currentTarget.value)}/>
        <div className="rw-dialog-actions"><Sheet.Close>完成</Sheet.Close></div>
      </Sheet.Content>
    </Sheet.Root>
  </div>;
}
function AvatarPreview(){
  const [good,setGood]=useState(true);
  return <div className="rw-plan-demo">
    <div className="rw-editor-inline"><Avatar name="林编辑" initials="林" src={good ? photo : 'data:image/png;base64,invalid'}/><span>林编辑 · 今日值班</span></div>
    <Button size="sm" variant="secondary" onClick={()=>setGood(!good)}>{good?'模拟头像加载失败':'显示头像图片'}</Button>
  </div>;
}
function RatioPreview(){
  const [square,setSquare]=useState(false);
  return <div className="rw-plan-demo">
    <Button size="sm" variant="secondary" aria-pressed={square} onClick={()=>setSquare(!square)}>方版封面</Button>
    <AspectRatio ratio={square?1:16/9} fit="contain"><img src={photo} alt="红圆与墨黑文字块的封面示意"/></AspectRatio>
  </div>;
}
function ButtonGroupPreview(){
  const [receipt,setReceipt]=useState('尚未处理');
  return <div className="rw-plan-demo"><ButtonGroup aria-label="稿件操作">
    <Button variant="secondary" onClick={()=>setReceipt('已复制成新稿')}>复制</Button>
    <Button variant="secondary" onClick={()=>setReceipt('已置顶')}>置顶</Button>
    <Button variant="secondary" disabled>取消归档</Button>
  </ButtonGroup><div role="status">{receipt}</div></div>;
}
function ScrollPreview(){
  return <div className="rw-plan-demo">
    <ScrollArea label="提交流水" maxHeight="9rem">
      <ol className="rw-editor-scroll-demo">{Array.from({length:18},(_,i)=><li key={i}>第 {i+1} 条 · {i%2?'已核对版式':'完成素材校验'}</li>)}</ol>
    </ScrollArea>
  </div>;
}

export const editorLayoutCatalog: readonly Spec[]=[
  {id:'alert-dialog',name:'Alert Dialog',title:'危险操作确认',category:'浮层',summary:'提供独立的警告弹窗语义。点开不会删除，外侧误触不会确认或关闭。',
    keyboard:'焦点先到取消；Escape 退出且不执行，关闭后回到入口。',controls:[],preview:()=> <DeletePreview/>,
    api:[['Root / Content','compound','警告语义与模态焦点管理。'],['initialFocus','ref','明确把焦点放在安全操作。']],
    code:()=>'<AlertDialog.Root>\n  <AlertDialog.Trigger>删除</AlertDialog.Trigger>\n  <AlertDialog.Content><AlertDialog.Title>删除草稿？</AlertDialog.Title><AlertDialog.Description>此操作无法撤销。</AlertDialog.Description><AlertDialog.Close>取消</AlertDialog.Close></AlertDialog.Content>\n</AlertDialog.Root>'},
  {id:'sheet',name:'Sheet',title:'贴边面板',category:'浮层',summary:'工具属性面板可贴任一侧打开，关闭不会丢失上层业务草稿。',
    keyboard:'Tab 在面板内切换；Escape 返回入口。',controls:[],preview:()=> <SheetPreview/>,
    api:[['Content.side','left | right | top | bottom','指定贴边位置，默认右侧。'],['Title / Description / Close','compound','复用模态标题、说明及关闭语义。']],
    code:()=>'<Sheet.Root>\n  <Sheet.Trigger>查看属性</Sheet.Trigger>\n  <Sheet.Content side="right"><Sheet.Title>稿件属性</Sheet.Title><Sheet.Close>关闭</Sheet.Close></Sheet.Content>\n</Sheet.Root>'},
  {id:'avatar',name:'Avatar',title:'头像',category:'展示',summary:'加载不到头像时保留姓名缩写，同时保留完整的可访问名称。',
    keyboard:'头像本身不抢占焦点；如需打开名片，把头像放进按钮。',controls:[],preview:()=> <AvatarPreview/>,
    api:[['name / initials / src','string','完整姓名、回退字样和图片来源。'],['decorative / size','boolean / sm | md | lg','可隐藏重复名称，或选择尺寸。']],code:()=>'<Avatar name="林编辑" initials="林" />'},
  {id:'aspect-ratio',name:'Aspect Ratio',title:'宽高比容器',category:'布局',summary:'场景中切换横版和方版素材，预留媒体空间以减少布局跳动。',
    keyboard:'容器不参与 Tab，实际媒体控件的焦点顺序不变。',controls:[],preview:()=> <RatioPreview/>,
    api:[['ratio','number','宽除以高，默认 16/9。'],['fit','cover | contain','媒体裁切或完整放入。']],code:()=>'<AspectRatio ratio={16/9} fit="contain"><img src="/cover.jpg" alt="横版封面" /></AspectRatio>'},
  {id:'button-group',name:'Button Group',title:'按钮组',category:'操作',summary:'将密切相关的操作放在同一个有名称的工具组。各按钮保留自己的焦点、禁用和主次状态。',
    keyboard:'Tab 按顺序访问可用按钮；Enter 或空格执行。',controls:[],preview:()=> <ButtonGroupPreview/>,
    api:[['aria-label / orientation','string / horizontal | vertical','组名和布局方向。'],['children','ReactNode','按钮或其他自定义操作。']],extraImports:['Button'],
    code:()=>'<ButtonGroup aria-label="稿件操作"><Button>复制</Button><Button variant="secondary">置顶</Button></ButtonGroup>'},
  {id:'scroll-area',name:'Scroll Area',title:'滚动区域',category:'布局',summary:'为长列表提供独立滚动区与主题滚动条，不把整页拉长。',
    keyboard:'Tab 聚焦后用方向键或 PageDown 滚动。',controls:[],preview:()=> <ScrollPreview/>,
    api:[['label / maxHeight','string / CSS length','滚动区名称与最大高度。'],['orientation','vertical | horizontal | both','选择允许滚动的轴。']],code:()=>'<ScrollArea label="提交流水" maxHeight="12rem"><ol><li>素材已核对</li></ol></ScrollArea>'},
];

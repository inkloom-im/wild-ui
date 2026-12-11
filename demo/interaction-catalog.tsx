import {useRef,useState} from 'react';
import {Button,ContextMenu,HoverCard,InputOTP,Marker} from '../src';
import type {Spec} from './catalog';

function OTPPreview(){
  const [status,setStatus]=useState('');
  return <form className="rw-plan-demo" onSubmit={event=>{
    event.preventDefault();const code=String(new FormData(event.currentTarget).get('test-code'));
    setStatus(code==='406128'?'示例校验通过':'示例验证码不匹配');
  }}>
    <InputOTP name="test-code" label="六位验证码" aria-describedby="otp-demo-hint" required onValueChange={()=>setStatus('')}/>
    <p id="otp-demo-hint">试用码 406128；不会发送短信或连接账号。</p>
    <Button type="submit">验证示例</Button>
    <span role="status">{status}</span>
  </form>;
}
function ContextPreview(){
  const anchor=useRef<HTMLDivElement>(null);
  const [pinned,setPinned]=useState(false);
  return <div className="rw-plan-demo">
    <ContextMenu.Root>
      <ContextMenu.Trigger ref={anchor}>封面素材操作</ContextMenu.Trigger>
      <ContextMenu.Content aria-label="封面素材动作" finalFocus={anchor}>
        <ContextMenu.Item onClick={()=>setPinned(value=>!value)}>{pinned?'取消置顶':'置顶封面'}</ContextMenu.Item>
        <ContextMenu.Item disabled>覆盖原图（只读）</ContextMenu.Item>
      </ContextMenu.Content>
    </ContextMenu.Root>
    <span role="status"><Marker tone={pinned?'success':'neutral'}>{pinned?'已置顶封面':'封面未置顶'}</Marker></span>
  </div>;
}
function HoverPreview(){
  return <div className="rw-plan-demo">
    <p>稿件引用：<HoverCard.Root><HoverCard.Trigger delay={170} href="#/components/sources">拍摄说明</HoverCard.Trigger>
      <HoverCard.Content><strong>竖版封面拍摄说明</strong><p>保留原图色温，避免裁切商品边缘。完整说明可打开链接查看。</p></HoverCard.Content>
    </HoverCard.Root></p>
  </div>;
}
export const interactionCatalog:readonly Spec[]=[
  {id:'input-otp',name:'InputOTP',title:'验证码输入',category:'表单',summary:'一处输入支持粘贴、自动填充和原生表单提交；视觉分格不增加焦点。',keyboard:'Tab 进入一次；支持键入、粘贴以及文本选择。',controls:[],
    api:[['label / length','string / number','字段名和位数，默认六位。'],['value / defaultValue / onValueChange','controlled / uncontrolled','使用仅含数字的字符串。'],['autoComplete','string','默认为 one-time-code。']],
    preview:()=> <OTPPreview/>,code:()=> '<InputOTP name="otp" label="六位验证码" length={6} required />'},
  {id:'context-menu',name:'ContextMenu',title:'上下文菜单',category:'交互',summary:'素材条目的右键、长按与显式操作共用一组动作。',keyboard:'Enter、空格或 Shift+F10 打开；方向键选项，Escape 返回。',controls:[],
    api:[['Root / Trigger / Content / Item','components','菜单结构；无须绑定全局事件。'],['Content.finalFocus','ref','关闭后返回触发区域。']],
    preview:()=> <ContextPreview/>,code:()=> '<ContextMenu.Root><ContextMenu.Trigger>素材操作</ContextMenu.Trigger><ContextMenu.Content><ContextMenu.Item>置顶</ContextMenu.Item></ContextMenu.Content></ContextMenu.Root>'},
  {id:'hover-card',name:'HoverCard',title:'悬停预览',category:'交互',summary:'在原链接旁预读简短说明，不把必需动作藏在悬停卡中。',keyboard:'Tab 到链接时预览，Enter 打开原链接，Escape 收起卡片。',controls:[],
    api:[['Trigger.href / delay','string / number','保留真实链接并控制悬停开启延时。'],['Content.side / align','enum','支持锚点碰撞翻转。']],
    preview:()=> <HoverPreview/>,code:()=> '<HoverCard.Root><HoverCard.Trigger href="/guide">拍摄说明</HoverCard.Trigger><HoverCard.Content>完整指南入口</HoverCard.Content></HoverCard.Root>'},
];

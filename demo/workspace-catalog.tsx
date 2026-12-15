import {useState} from 'react';
import {Carousel,Menubar,NavigationMenu,Resizable,TextField} from '../src';
import type {Spec} from './catalog';

function CarouselPreview(){
  return <Carousel label="封面备选" slides={[
    {id:'amber',label:'初秋赭色',content:<div className="rw-carousel-example" data-cover="amber"><strong>初秋赭色</strong><span>01 / 暖色主题</span></div>},
    {id:'indigo',label:'城市靛蓝',content:<div className="rw-carousel-example" data-cover="indigo"><strong>城市靛蓝</strong><span>02 / 夜间主题</span></div>},
    {id:'olive',label:'室内橄榄',content:<div className="rw-carousel-example" data-cover="olive"><strong>室内橄榄</strong><span>03 / 室内主题</span></div>},
  ]}/>;
}
function ResizePreview(){
  return <Resizable label="调整编辑与预览比例" defaultValue={55}
    primary={<TextField label="草稿标题" defaultValue="秋季主视觉"/>}
    secondary={<><strong>交付预览</strong><p>封面修改仅应用于当前草稿。</p></>}/>;
}
function MenubarPreview(){
  const [state,setState]=useState('尚未选择动作');
  return <div className="rw-plan-demo"><Menubar.Root aria-label="稿件命令" modal={false}>
    <Menubar.Menu><Menubar.Trigger>文件</Menubar.Trigger><Menubar.Content>
      <Menubar.Item onClick={()=>setState('已保存模拟草稿')}>保存草稿</Menubar.Item>
      <Menubar.Item disabled>发布到外部（未连接）</Menubar.Item>
    </Menubar.Content></Menubar.Menu>
    <Menubar.Menu><Menubar.Trigger>编辑</Menubar.Trigger><Menubar.Content>
      <Menubar.Item onClick={()=>setState('已开启稿件校对')}>校对稿件</Menubar.Item>
      <Menubar.Item onClick={()=>setState('已开启对照视图')}>对照版本</Menubar.Item>
    </Menubar.Content></Menubar.Menu>
  </Menubar.Root><span role="status">{state}</span></div>;
}
function NavPreview(){
  return <NavigationMenu.Root aria-label="工作区导航" delay={200}>
    <NavigationMenu.List>
      <NavigationMenu.Item><NavigationMenu.Trigger>资源</NavigationMenu.Trigger><NavigationMenu.Content>
        <NavigationMenu.Link href="#/components/carousel">封面备选</NavigationMenu.Link>
        <NavigationMenu.Link href="#/components/select">格式选择</NavigationMenu.Link>
      </NavigationMenu.Content></NavigationMenu.Item>
      <NavigationMenu.Item><NavigationMenu.Trigger>工作台</NavigationMenu.Trigger><NavigationMenu.Content>
        <NavigationMenu.Link href="#/patterns/model-admin">模型服务</NavigationMenu.Link>
        <NavigationMenu.Link href="#/components/data-table">数据表格</NavigationMenu.Link>
      </NavigationMenu.Content></NavigationMenu.Item>
    </NavigationMenu.List><NavigationMenu.Popup/>
  </NavigationMenu.Root>;
}
export const workspaceCatalog:readonly Spec[]=[
  {id:'carousel',name:'Carousel',title:'轮播',category:'展示',summary:'对比封面或页面预览，默认不自动播放。',keyboard:'聚焦预览区后使用方向键、Home、End；按钮也可单独使用。',controls:[],api:[['slides','readonly CarouselSlide[]','稳定 ID、标题和可渲染内容。'],['index / onIndexChange','controlled','受控状态；也可使用 defaultIndex。']],preview:()=> <CarouselPreview/>,code:()=> `<Carousel label="封面备选" slides={[
      { id: 'amber', label: '初秋赭色', content: <p>01 / 暖色主题</p> },
      { id: 'indigo', label: '城市靛蓝', content: <p>02 / 夜间主题</p> },
      { id: 'olive', label: '室内橄榄', content: <p>03 / 室内主题</p> },
    ]} />`},
  {id:'resizable',name:'Resizable',title:'可调整面板',category:'布局',summary:'在不丢失草稿的情况下重分配编辑区与预览区。',keyboard:'分隔条可用方向键、Shift 加速、Home 和 End。',controls:[],api:[['primary / secondary','ReactNode','两块内容始终保留。'],['min / max / value','number','左侧面板百分比，范围可控。']],preview:()=> <ResizePreview/>,extraImports:['TextField'],
    code:()=> `<Resizable label="调整编辑与预览比例" defaultValue={55}
      primary={<TextField label="草稿标题" defaultValue="秋季主视觉" />}
      secondary={<><strong>交付预览</strong><p>封面修改仅应用于当前草稿。</p></>} />`},
  {id:'menubar',name:'Menubar',title:'菜单栏',category:'导航',summary:'稿件编辑器统一组织多组命令，禁用未接入动作。',keyboard:'左右键切换菜单，方向键导航命令，Escape 收起。',controls:[],api:[['Root / Menu / Trigger / Content / Item','components','菜单栏、单组菜单和命令项。']],preview:()=> <MenubarPreview/>,code:()=> '<Menubar.Root aria-label="工具"><Menubar.Menu><Menubar.Trigger>文件</Menubar.Trigger><Menubar.Content><Menubar.Item>保存</Menubar.Item></Menubar.Content></Menubar.Menu></Menubar.Root>'},
  {id:'navigation-menu',name:'NavigationMenu',title:'导航菜单',category:'导航',summary:'为工作区站点分组提供真实链接，不用操作菜单代替导航。',keyboard:'Tab 到入口，Enter 展开，链接仍可使用浏览器原生操作。',controls:[],api:[['Root / List / Item / Trigger / Content / Link / Popup','components','导航结构与主题浮层。']],preview:()=> <NavPreview/>,code:()=> '<NavigationMenu.Root aria-label="资源"><NavigationMenu.List><NavigationMenu.Item><NavigationMenu.Trigger>资源</NavigationMenu.Trigger><NavigationMenu.Content><NavigationMenu.Link href="/assets">素材库</NavigationMenu.Link></NavigationMenu.Content></NavigationMenu.Item></NavigationMenu.List><NavigationMenu.Popup/></NavigationMenu.Root>'},
];

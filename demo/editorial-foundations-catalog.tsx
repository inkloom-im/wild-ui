import {useState} from 'react';
import {Button,Direction,Item,Marker,Switch,Tabs,Typography} from '../src';
import type {Spec} from './catalog';

function DirectionPreview(){
  const [rtl,setRtl]=useState(false);
  return <div className="rw-plan-demo">
    <Switch label="从右向左排版" checked={rtl} onChange={event=>setRtl(event.currentTarget.checked)}/>
    <Direction direction={rtl?'rtl':'ltr'} lang={rtl?'ar':'zh-CN'} aria-label="站点预览">
      <Tabs label="文档导航" items={[
        {value:'first',label:rtl?'المقدمة':'简介',content:rtl?'ملخص':'项目概要'},
        {value:'next',label:rtl?'التفاصيل':'详情',content:rtl?'تحرير المستند':'编辑说明'},
      ]}/>
    </Direction>
  </div>;
}
function ItemPreview(){
  const [failed,setFailed]=useState(true);
  return <ul className="rw-item-preview" aria-label="交付文件">
    <Item title={<a href="#/components/data-table">资源单</a>} description="已通过审核 · 64 额度"
      media={<span aria-hidden="true">▤</span>} actions={<Marker tone="success">可用</Marker>}/>
    <Item title="封面预览" description={failed?'生成超时，原图保留':'已重新加入渲染队列'}
      media={<span aria-hidden="true">▦</span>} actions={<Button size="sm" variant="secondary" disabled={!failed}
      onClick={()=>setFailed(false)}>重试封面</Button>}/>
  </ul>;
}
function MarkerPreview(){
  const [ready,setReady]=useState(false);
  return <div className="rw-plan-demo"><div role="status"><Marker tone={ready?'success':'warning'}>{ready?'已通过':'待校验'}</Marker></div>
    <Button variant="secondary" disabled={ready} onClick={()=>setReady(true)}>完成校验</Button>
  </div>;
}
function TypographyPreview(){
  const [reading,setReading]=useState(true);
  return <div className="rw-plan-demo">
    <Switch label="阅读宽度" checked={reading} onChange={event=>setReading(event.currentTarget.checked)}/>
    <Typography measure={reading?'reading':'full'} aria-label="更新说明">
      <h3>更换封面，保留草稿</h3>
      <p>新封面通过检查后才会替换预览。稿件、原图与已填的参数都不会被覆盖。</p>
      <ul><li>保持原始图片清晰度</li><li>保留上一次保存的导出参数</li></ul>
      <p>可在<a href="#/components/data-table">资源单</a>核对批次。</p>
    </Typography>
  </div>;
}
export const editorialFoundationsCatalog:readonly Spec[]=[
  {id:'direction',name:'Direction',title:'阅读方向',category:'布局',summary:'局部设置文字方向，Base UI 键盘移动同时镜像。',keyboard:'切到 RTL 后，组内左右键跟随可见方向。',controls:[],api:[['direction','ltr | rtl','文字及交互方向，不改变其他区域。']],preview:()=> <DirectionPreview/>,extraImports:['Button'],code:()=> '<Direction direction="rtl" lang="ar"><Button>المقدمة</Button></Direction>'},
  {id:'item',name:'Item',title:'操作列表项',category:'展示',summary:'为文件、队列或结果列表提供标题、说明、图标和独立动作。',keyboard:'Tab 按顺序访问真正可交互的链接或按钮。',controls:[],api:[['title / description / media / actions','ReactNode','列表项各区域，动作独立于标题。']],preview:()=> <ItemPreview/>,extraImports:['Button'],code:()=> '<ul><Item title="封面" description="等待校验" actions={<Button>检查</Button>} /></ul>'},
  {id:'marker',name:'Marker',title:'状态标记',category:'反馈',summary:'无外框状态标记，保留阅读文字而不是只依赖颜色。',keyboard:'标记不是按钮，业务动作独立取得焦点。',controls:[],api:[['tone','neutral | success | warning | danger','语义标记色。'],['children','ReactNode','必须有可读状态说明。']],preview:()=> <MarkerPreview/>,code:()=> '<Marker tone="warning">待校验</Marker>'},
  {id:'typography',name:'Typography',title:'内容排版',category:'展示',summary:'统一业务正文的标题、段落、列表与链接，支持阅读宽度。',keyboard:'不改变内容顺序，原生链接保留 Tab 和 Enter。',controls:[],api:[['measure','reading | full','限制正文宽度或使用可用宽度。']],preview:()=> <TypographyPreview/>,code:()=> '<Typography><h2>更新说明</h2><p>本次变更保留原图。</p></Typography>'},
];

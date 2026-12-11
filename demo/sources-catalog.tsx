import { MessageList, Sources } from '../src';
import type { Spec } from './catalog';

const references = [
  {id:'disclosure',title:'WAI-ARIA 折叠控件指南',publisher:'W3C',url:'https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/',excerpt:'按钮与它控制的内容分开，展开状态可被辅助技术读取。'},
  {id:'details',title:'HTML details 元素',publisher:'MDN',url:'https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/details',excerpt:'原生披露控件，可以展开查看附加信息。'},
  {id:'notes',title:'本地设计评审记录',publisher:'工作区笔记',excerpt:'没有公开链接，仍然可以展示这份参考。'},
];

export const sourcesCatalog: readonly Spec[] = [{
  id:'sources',name:'Sources',title:'来源列表',category:'AI 工作台',
  summary:'在回答下折叠列出来源标题、出处和摘要。缺失链接的内部资料仍有清晰标注。',
  keyboard:'Tab 进入来源按钮；Enter 或空格展开，再按 Tab 移到原文链接。',
  controls:[],
  api:[['items','readonly SourceItem[]','标题、原文链接、出处和摘录；仅 HTTP(S) 公开地址可点击。'],['label / defaultOpen','string / boolean','自定义名称与初始展开状态，空列表不渲染。']],
  preview:()=> <MessageList messages={[{id:'answer', role:'assistant', content:<>
    <p>正文先给答案，参考资料可以收在回答后面，有需要再展开。</p>
    <Sources items={references} />
  </>}]}/>,
  setup:()=> 'const references = [{ id: "apg", title: "WAI-ARIA 折叠控件指南", url: "https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/" }];',
  code:()=> '<Sources items={references} />',
}];

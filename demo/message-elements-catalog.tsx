import { useState } from 'react';
import { Button, InlineCitation, Message, MessageScroller, type MessageState } from '../src';
import type { Spec } from './catalog';

function MessageExample() {
  const [state, setState] = useState<MessageState | undefined>('error');
  return <Message role="assistant" label="审阅助手" metadata="导出检查" status={state}
    actions={state === 'error'
      ? <Button variant="secondary" onClick={() => setState('streaming')}>重试审阅</Button>
      : state === 'streaming' ? <><Button variant="secondary" onClick={() => setState('stopped')}>停止审阅</Button><Button onClick={() => setState(undefined)}>模拟审阅完成</Button></> : null}>
    <p>{state === 'error' ? '未能完成校对，原稿没有改动。'
      : state === 'streaming' ? '正在比对原稿和导出版本。'
      : state === 'stopped' ? '已停止校对，保留原稿。'
      : <>导出保留了正文和标题。交互入口保留了明确状态{' '}<InlineCitation label="[1]" title="WAI-ARIA 折叠控件指南" url="https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/" />。</>}</p>
  </Message>;
}

const history = [
  '先处理首张封面。', '记录横版和竖版的区别。', '确认文案里的 AI 声明已保留。',
  '复查图片排序与正文。', '检查失败项是否可单独重试。', '等待最后一条审阅回执。',
];
function ScrollerExample() {
  const [extra, setExtra] = useState(0);
  return <div className="rw-scroller-demo">
    <Button variant="secondary" onClick={() => setExtra(n => n + 1)}>追加一条回执</Button>
    <MessageScroller label="审阅对话">
      {history.map((text, i) => <Message key={text} role={i % 2 ? 'assistant' : 'user'}>{text}</Message>)}
      {Array.from({length:extra}, (_, i) => <Message key={i} role="assistant">回执 {i + 1}：核对通过。</Message>)}
    </MessageScroller>
  </div>;
}

export const messageElementsCatalog: readonly Spec[] = [
  {
    id:'message', name:'Message', title:'单条消息', category:'AI 工作台',
    summary:'单独呈现一条用户、助手、工具或系统消息，可搭配引用、任务状态和操作。',
    keyboard:'Tab 访问消息中的引用和操作；单条消息不抢焦点。',
    controls:[], preview:()=><MessageExample />,
    api:[['role / label','角色 / string','定义消息作者类型及可读名称。'],['status / statusLabels','状态 / 字典','呈现生成、失败或停止，不会导入模型内部状态。'],['metadata / actions','ReactNode','放入来源标签、复制、重试等组件。']],
    code:()=>'<Message role="assistant" label="审阅助手" metadata="导出检查">\n  <p>导出保留了正文和标题。</p>\n</Message>',
  },
  {
    id:'message-scroller', name:'MessageScroller', title:'消息滚动区', category:'导航',
    summary:'已经在底部时跟进新消息；往上看历史后不抢滚动位置，可以手动回到最新。',
    keyboard:'Tab 聚焦滚动区，方向键或 Page Up 阅读历史；按钮可回到最新并恢复焦点。',
    controls:[], preview:()=><ScrollerExample />,
    api:[['label / latestLabel','string','滚动区域的名称和返回按钮文案。'],['endThreshold','number（像素）','距底部多少像素视为跟随最新。'],['children','ReactNode','内容由调用端持有，不发请求、不把所有增量强制播报。']],
    code:()=>'<MessageScroller label="审阅对话">\n  <p>等待最后一条审阅回执。</p>\n</MessageScroller>',
  },
];

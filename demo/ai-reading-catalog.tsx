import { useState } from 'react';
import { Button, InlineCitation, Reasoning } from '../src';
import type { Spec } from './catalog';

function ReasoningPreview() {
  const [done, setDone] = useState(false);
  return <div className="rw-reasoning-demo">
    <Reasoning status={done ? 'complete' : 'working'}>
      {done
        ? <p>已对照原稿和导出记录：本次只导出正文，未把编辑备注混入成稿。</p>
        : <p>正在核对原稿与导出记录，完成后会显示核对结果。</p>}
    </Reasoning>
    <Button variant="secondary" onClick={() => setDone(!done)}>{done ? '重新演示核对' : '模拟核对完成'}</Button>
  </div>;
}

export const aiReadingCatalog: readonly Spec[] = [
  {
    id: 'inline-citation', name: 'InlineCitation', title: '行内引用', category: 'AI 工作台',
    summary: '在结论旁边标来源。点编号先看标题、出处和摘录，再决定是否打开原文。',
    keyboard: 'Tab 聚焦引用，Enter 或空格展开，Esc 关闭并返回编号。',
    controls: [],
    preview: () => <div className="rw-reading-demo"><p>折叠控件要公开展开状态{' '}<InlineCitation label="[1]" title="WAI-ARIA 折叠控件指南" publisher="W3C" url="https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/" excerpt="按钮的 aria-expanded 表达它控制的内容是否可见。" />。视觉反馈可以按陶瓷按键的手感做{' '}<InlineCitation label="[2]" title="本地评审 · 控件动效" publisher="工作区笔记" excerpt="内部记录无公开链接，仍然能解释这一条设计依据。" />。</p></div>,
    api: [['label / title', 'string', '正文里的短编号与来源标题。'], ['publisher / excerpt', 'string', '可选出处与摘录。'], ['url / linkLabel', 'string', '只接受无内嵌凭据的 HTTP(S) 链接。']],
    code: () => '<InlineCitation label="[1]" title="WAI-ARIA 折叠控件指南" publisher="W3C"\n  url="https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/" />',
  },
  {
    id: 'reasoning', name: 'Reasoning', title: '处理说明', category: 'AI 工作台',
    summary: '展示给读者看的工作摘要与结果，可折叠。组件不生成摘要，也不暴露模型的内部推理。',
    keyboard: 'Tab 聚焦按键；Enter 或空格开合。状态变化可被辅助技术播报。',
    controls: [], preview: () => <ReasoningPreview />,
    api: [['status', 'working | complete | error', '可读的工作状态，不依赖颜色。'], ['open / defaultOpen / onOpenChange', 'boolean / boolean / 回调', '受控状态、默认展开与变化通知。'], ['children / statusLabels', 'ReactNode / 字典', '面向用户的说明与可本地化状态文案。']],
    code: () => '<Reasoning status="complete">\n  <p>已对照原稿和导出记录，未把编辑备注混入成稿。</p>\n</Reasoning>',
  },
];

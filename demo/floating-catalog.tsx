import { useState } from 'react';
import { Button, Checkbox, Popover, Tooltip } from '../src';
import type { Spec } from './catalog';

function ExportOptions({ report }: { report: (message: string) => void }) {
  const [includeNotes, setIncludeNotes] = useState(true);
  return <Popover.Root>
    <Popover.Trigger>导出选项</Popover.Trigger>
    <Popover.Content>
      <Popover.Title>导出范围</Popover.Title>
      <Popover.Description>只影响下一次导出，不修改原稿。</Popover.Description>
      <Checkbox label="包含编辑备注" checked={includeNotes} onChange={event => setIncludeNotes(event.currentTarget.checked)} />
      <Popover.Close render={<Button /> } onClick={() => report(includeNotes ? '已应用：包含备注' : '已应用：不包含备注')}>应用选项</Popover.Close>
    </Popover.Content>
  </Popover.Root>;
}

export const floatingCatalog: readonly Spec[] = [
  {
    id: 'popover', name: 'Popover', title: '弹出面板', category: '浮层与反馈',
    summary: '把导出选项这类轻量设置放在触发按钮旁边。面板可以放表单或操作，不挡住整页。',
    keyboard: 'Enter 或空格打开，Tab 在面板内访问控件，Esc 关闭并返回触发按钮。',
    controls: [], preview: (_, report) => <ExportOptions report={report} />,
    api: [['Root.open / onOpenChange', 'boolean / 回调', '可选的受控开关。'], ['Content.side / align / sideOffset', '方向 / 对齐 / 像素', '优先位置，空间不足时会调整。'], ['Title / Description / Close', '组合组件', '为面板提供名称、说明和关闭操作。']],
    code: () => ['<Popover.Root>', '  <Popover.Trigger>导出选项</Popover.Trigger>', '  <Popover.Content>', '    <Popover.Title>导出范围</Popover.Title>', '    <Popover.Description>只影响下一次导出。</Popover.Description>', '    <Popover.Close>关闭</Popover.Close>', '  </Popover.Content>', '</Popover.Root>'].join('\n'),
  },
  {
    id: 'tooltip', name: 'Tooltip', title: '悬浮提示', category: '浮层与反馈',
    summary: '给看得见的控件加一句简短说明。提示不接收焦点，重要信息不要只放在这里。',
    keyboard: '指针悬停或键盘 Tab 聚焦显示，移开或 Esc 关闭，不妨碍原按钮的操作。',
    controls: [], preview: (_, report) => <Tooltip.Provider delay={220}>
      <Tooltip.Root>
        <Tooltip.Trigger onClick={() => report('已请求重新检查链接。')}>重新检查</Tooltip.Trigger>
        <Tooltip.Content>重新读取状态，不会重发内容。</Tooltip.Content>
      </Tooltip.Root>
    </Tooltip.Provider>,
    api: [['Provider.delay', '毫秒', '统一同一区域的悬停延迟。'], ['Content.side / align / sideOffset', '方向 / 对齐 / 像素', '设置提示与控件的相对位置。'], ['Trigger.render', 'ReactElement', '复用已有可聚焦控件。']],
    code: () => ['<Tooltip.Provider delay={220}>', '  <Tooltip.Root>', '    <Tooltip.Trigger>重新检查</Tooltip.Trigger>', '    <Tooltip.Content>重新读取状态，不会重发内容。</Tooltip.Content>', '  </Tooltip.Root>', '</Tooltip.Provider>'].join('\n'),
  },
];

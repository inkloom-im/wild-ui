import { useState } from 'react';
import { Button, Combobox, Drawer, Progress } from '../src';

const formats = ['Markdown', '纯文本 TXT', 'JSON'];

function FormatPicker() {
  return <Combobox.Root items={formats}>
    <Combobox.Input aria-label="导出格式" placeholder="输入以筛选格式" />
    <Combobox.Content>
      <Combobox.Empty>没有匹配的格式</Combobox.Empty>
      <Combobox.List>{(item: string) => <Combobox.Item value={item} key={item}>{item}</Combobox.Item>}</Combobox.List>
    </Combobox.Content>
  </Combobox.Root>;
}

function ExportProgress() {
  const [value, setValue] = useState<number | null>(30);
  return <>
    <Progress label="导出进度" value={value} pendingLabel="准备中" />
    <div className="rw-dialog-actions">
      <Button onClick={() => setValue(current => current === null ? 0 : Math.min(100, current + 35))}>推进进度</Button>
      <Button variant="secondary" onClick={() => setValue(null)}>模拟准备</Button>
    </div>
  </>;
}

export default function AdvancedPreview({ kind }: { kind: 'combobox' | 'progress' | 'drawer' }) {
  if (kind === 'combobox') return <FormatPicker />;
  if (kind === 'progress') return <ExportProgress />;
  return <Drawer.Root>
    <Drawer.Trigger>打开导出抽屉</Drawer.Trigger>
    <Drawer.Content>
      <Drawer.Title>导出任务</Drawer.Title>
      <Drawer.Description>选择格式并试用进度展示。这个示例不会写入文件。</Drawer.Description>
      <div className="rw-drawer-demo">
        <FormatPicker />
        <ExportProgress />
      </div>
      <div className="rw-dialog-actions"><Drawer.Close>关闭抽屉</Drawer.Close></div>
    </Drawer.Content>
  </Drawer.Root>;
}

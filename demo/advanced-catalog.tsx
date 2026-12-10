import { lazy, Suspense } from 'react';
import type { Spec } from './catalog';

const AdvancedPreview = lazy(() => import('./advanced-preview'));
const preview = (kind: 'combobox' | 'progress' | 'drawer'): Spec['preview'] => () =>
  <Suspense fallback={<span role="status">正在加载预览…</span>}><AdvancedPreview key={kind} kind={kind} /></Suspense>;

export const advancedCatalog: readonly Spec[] = [
  {
    id: 'combobox', name: 'Combobox', title: '可搜索选择器', category: '选择',
    summary: '边输入边筛选，适合选模型、导出格式或长选项列表；没有结果时给出空态。启用 multiple 后支持多选，完整用法见 Select 业务场景。',
    keyboard: '输入筛选；方向键移动，Enter 选中，Esc 关闭。',
    controls: [], preview: preview('combobox'),
    api: [['Root.items', 'readonly item[]', '提供可筛选的选项。'], ['Root.value / onValueChange', '值 / 回调', '可选的受控值。'], ['Root.multiple / name', 'boolean / string', '启用多选；表单以相同字段名提交多条记录。'], ['Chips / Chip / ChipRemove', '组合组件', '显示和移除已选项。'], ['Input.aria-label', 'string', '输入框没有可见标签时提供名称。']],
    code: () => [
      '<Combobox.Root items={["Markdown", "TXT", "JSON"]}>',
      '  <Combobox.Input aria-label="导出格式" placeholder="搜索格式" />',
      '  <Combobox.Content>',
      '    <Combobox.Empty>没有匹配的格式</Combobox.Empty>',
      '    <Combobox.List>{(item: string) => <Combobox.Item key={item} value={item}>{item}</Combobox.Item>}</Combobox.List>',
      '  </Combobox.Content>',
      '</Combobox.Root>',
    ].join('\n'),
  },
  {
    id: 'progress', name: 'Progress', title: '任务进度条', category: '浮层与反馈',
    summary: '用于上传、导入、导出等后台任务。已知进度显示百分比，未知进度显示准备状态。',
    keyboard: '只读状态，不占 Tab 顺序；辅助技术可以读取名称和进度。',
    controls: [], preview: preview('progress'),
    api: [['label', 'string', '任务名称。'], ['value', 'number | null', '当前进度，null 表示进度未知。'], ['min / max', 'number', '进度范围，默认 0–100。'], ['pendingLabel', 'string', '未知进度时显示的文字。']],
    code: () => '<Progress label="导出进度" value={30} />',
  },
  {
    id: 'drawer', name: 'Drawer', title: '侧边抽屉', category: '浮层与反馈',
    summary: '在不离开当前页的情况下查看任务或修改设置。桌面从侧边打开，窄屏改为底部面板。',
    keyboard: 'Tab 在抽屉内移动，Esc 关闭，焦点回到触发按钮。',
    controls: [], preview: preview('drawer'),
    api: [['Root.open / onOpenChange', 'boolean / 回调', '可选的受控开关。'], ['Content.initialFocus / finalFocus', '引用 / 回调', '自定义打开和关闭后的焦点。']],
    code: () => [
      '<Drawer.Root>', '  <Drawer.Trigger>查看任务</Drawer.Trigger>', '  <Drawer.Content>',
      '    <Drawer.Title>导出任务</Drawer.Title>', '    <Drawer.Description>在这里查看当前进度。</Drawer.Description>',
      '    <Drawer.Close>关闭抽屉</Drawer.Close>', '  </Drawer.Content>', '</Drawer.Root>',
    ].join('\n'),
  },
];

import { lazy, Suspense, type ReactNode } from 'react';
import { Badge, Button, Card, Checkbox, DataTable, Segmented, Slider, Skeleton, Switch, TextArea, TextField } from '../src';
import type { BadgeProps, ButtonProps } from '../src';
import { advancedCatalog } from './advanced-catalog';
import { businessCatalog } from './business-catalog';
import { chatCatalog } from './chat-catalog';
import { settingsCatalog } from './settings-catalog';
import { sidebarCatalog } from './sidebar-catalog';
import { commandCatalog } from './command-catalog';
import { suggestionCatalog } from './suggestion-catalog';
import { sourcesCatalog } from './sources-catalog';
import { floatingCatalog } from './floating-catalog';
import { aiReadingCatalog } from './ai-reading-catalog';
import { aiTaskCatalog } from './ai-task-catalog';
import { planCatalog } from './plan-catalog';
import { checkpointCatalog } from './checkpoint-catalog';
import { testResultsCatalog } from './test-results-catalog';
import { stackTraceCatalog } from './stack-trace-catalog';
import { observationCatalog } from './observation-catalog';
import { editorialFoundationsCatalog } from './editorial-foundations-catalog';
import { interactionCatalog } from './interaction-catalog';
import { workspaceCatalog } from './workspace-catalog';
import { operationsCatalog } from './operations-catalog';
import { generalFoundationsCatalog } from './general-foundations-catalog';
import { editorLayoutCatalog } from './editor-layout-catalog';
import { schedulingCatalog } from './scheduling-catalog';
import { contentFoundationsCatalog } from './content-foundations-catalog';
import { messageElementsCatalog } from './message-elements-catalog';
import { modelSelectorCatalog } from './model-selector-catalog';
import { toolCatalog } from './tool-catalog';
import { feedbackCatalog } from './feedback-catalog';
import { chatShellCatalog } from './chat-shell-catalog';
import { aiInputsCatalog } from './ai-inputs-catalog';
import { PaginationPreview } from './pagination-preview';

export type PreviewState = { disabled: boolean; variant: NonNullable<ButtonProps['variant']>; size: NonNullable<ButtonProps['size']>; loading: boolean; invalid: boolean; checked: boolean; value: number; tone: NonNullable<BadgeProps['tone']> };
export const defaults: PreviewState = { disabled: false, variant: 'primary', size: 'md', loading: false, invalid: false, checked: false, value: 16, tone: 'neutral' };
export type Control = keyof PreviewState;
type ApiRow = readonly [prop: string, values: string, meaning: string];
export type Spec = {
  name: string; id: string; title: string; category: string; summary: string; keyboard: string;
  controls: readonly Control[]; api: readonly ApiRow[];
  preview: (state: PreviewState, report: (value: string) => void) => ReactNode;
  code: (state: PreviewState) => string;
  extraImports?: readonly string[];
  setup?: (state: PreviewState) => string;
};
const ThemedSelect = lazy(() => import('../src/themed-select').then(module => ({ default: module.ThemedSelect })));
const options = [{ value: 'weekly', label: '每周' }, { value: 'monthly', label: '每月' }];
const disabledApi: ApiRow = ['disabled', 'boolean · false', '禁用控件，不可交互。'];
const labelApi: ApiRow = ['label', 'string · 必填', '用户和辅助技术都能读到的名称。'];
const errorApi: ApiRow = ['error', 'string', '显示错误并将控件标为无效。'];
const descriptionApi: ApiRow = ['description', 'string', '通过 aria-describedby 关联一条说明。'];
const flags = (s: PreviewState) => s.disabled ? ' disabled' : '';
const error = (s: PreviewState) => s.invalid ? ' error="请检查输入内容。"' : '';
const segments = [{ value: 'all', label: '全部' }, { value: 'draft', label: '草稿' }, { value: 'published', label: '已发布' }];
const textApi = [labelApi, descriptionApi, errorApi, disabledApi];
const skeletonWidths = ['88%', '66%', '43%'];

export const catalog = [
  {
    id: 'data-table', name: 'DataTable', title: '数据表格', category: '展示',
    summary: '展示当前页数据，支持受控列显隐、排序、跨页选择与异步加载状态；筛选与请求由业务层持有。',
    keyboard: 'Tab 可进入表格滚动区域；表头和行操作使用标准按钮及复选框。',
    controls: [],
    api: [['rows / columns', 'readonly array', '当前页的数据与列定义。'], ['getRowId', '(row) => string', '跨页稳定、唯一的行标识。'], ['hiddenColumnIds', 'ReadonlySet<string>', '隐藏非行标题列，至少保留一列。若隐藏排序列，业务层可重设排序（示例回到模型名）。'], ['sort / onSortChange', 'controlled', '回传排序列和方向。'], ['selection', 'controlled', '当前页全选不会清除其他页的选中项。'], ['empty / loading / error', 'ReactNode', '独立自定义表格状态。']],
    preview: () => <><DataTable caption="示例数据表" rows={[{ id: 'demo', name: 'Atlas Chat' }]}
      getRowId={row => row.id} columns={[{ id: 'name', header: '模型', cell: row => row.name }]} />
      <p><a href="#/patterns/model-admin">试用组合筛选、列显隐、跨页选择和失败重试</a></p></>,
    code: () => '<DataTable caption="模型服务" rows={rows} getRowId={row => row.id} columns={columns} />',
  },
  {
    id: 'pagination', name: 'Pagination', title: '分页', category: '导航',
    summary: '为列表提供受控翻页，可接本地数据或后端分页；不在组件内请求数据。',
    keyboard: 'Tab 聚焦页码或上一页、下一页，Enter 或空格翻页。',
    controls: ['disabled'],
    preview: s => <PaginationPreview disabled={s.disabled} />,
    setup: s => ['import { useState } from "react";', '', 'function PageControls() {',
      '  const [page, setPage] = useState(1);',
      '  return <Pagination page={page} pageCount={12} onPageChange={setPage}' + (s.disabled ? ' disabled' : '') + ' />;',
      '}'].join('\n'),
    api: [['page / pageCount', 'number', '当前页从 1 开始；少于两页时隐藏。'], ['onPageChange', '(page) => void', '发出翻页意图；由应用加载数据并更新页码。'], ['labels', 'Partial<PaginationLabels>', '覆盖上一页、下一页、页码和摘要文本。'], ['disabled / aria-busy', 'boolean', '阻止重复翻页。']],
    code: () => '<PageControls />',
  },
  {
    id: 'button', name: 'Button', title: '按钮', category: '操作',
    summary: '执行明确的操作。默认不提交表单；加载中会阻止重复点击。',
    keyboard: 'Tab 聚焦，Enter 或空格触发。', controls: ['variant', 'size', 'loading', 'disabled'],
    api: [['variant', 'primary | secondary | quiet | danger', '视觉优先级；默认 primary。'], ['size', 'sm | md | lg', '按钮尺寸；默认 md。'], ['loading', 'boolean · false', '显示加载并阻止操作。'], ['type', 'button | submit | reset', '默认 button；提交表单要明确写 submit。'], disabledApi],
    preview: (s, report) => <Button variant={s.variant} size={s.size} loading={s.loading} disabled={s.disabled} onClick={() => report('已点击保存设置。')}>保存设置</Button>,
    code: s => `<Button variant="${s.variant}" size="${s.size}"${s.loading ? ' loading' : ''}${flags(s)}>保存设置</Button>`,
  },
  {
    id: 'text-field', name: 'TextField', title: '单行输入框', category: '表单',
    summary: '采集简短文本，把标题、帮助和错误绑定到同一个输入框。',
    keyboard: 'Tab 聚焦；使用原生文本编辑快捷键。', controls: ['invalid', 'disabled'],
    api: textApi,
    preview: s => <TextField label="项目名称" placeholder="例如：素材清单" description="只用于本次预览。" error={s.invalid ? '请检查输入内容。' : undefined} disabled={s.disabled} />,
    code: s => `<TextField label="项目名称" placeholder="例如：素材清单"\n  description="只用于本次预览。"${error(s)}${flags(s)} />`,
  },
  {
    id: 'text-area', name: 'TextArea', title: '多行输入框', category: '表单',
    summary: '记录备注或较长内容，保留原生多行输入和尺寸调整。',
    keyboard: 'Tab 聚焦，Enter 换行。', controls: ['invalid', 'disabled'],
    api: [...textApi, ['rows', 'number · 4', '初始可见行数。']],
    preview: s => <TextArea label="编辑备注" placeholder="写下这次修改的理由" rows={3} error={s.invalid ? '请检查输入内容。' : undefined} disabled={s.disabled} />,
    code: s => `<TextArea label="编辑备注" placeholder="写下这次修改的理由" rows={3}${error(s)}${flags(s)} />`,
  },
  {
    id: 'select', name: 'Select', title: '下拉选择', category: '表单',
    summary: '默认示例的触发框和选项菜单跟随同一套主题。下方还可以试长列表搜索和批量多选。',
    keyboard: 'Tab 聚焦，Enter 或方向键打开，方向键移动，Enter 选中，Esc 关闭。', controls: ['invalid', 'disabled'],
    extraImports: ['ThemedSelect'],
    api: [labelApi, descriptionApi, errorApi, disabledApi, ['options', '{ value, label, disabled? }[]', '主题版的选项，value 需唯一。'], ['value / defaultValue', 'string | null', '受控值或初始值。'], ['onValueChange / name', 'callback / string', '订阅变更或为表单指定字段名。']],
    preview: (s, report) => <Suspense fallback={<span role="status">正在加载预览…</span>}><ThemedSelect label="统计周期" defaultValue="weekly" disabled={s.disabled} error={s.invalid ? '请检查输入内容。' : undefined} options={options} onValueChange={value => report(options.find(option => option.value === value)?.label ?? '')} /></Suspense>,
    code: s => `<ThemedSelect label="统计周期" defaultValue="weekly"${error(s)}${flags(s)} options={${JSON.stringify(options)}} />`,
  },
  {
    id: 'slider', name: 'Slider', title: '滑块', category: '表单',
    summary: '在一个连续范围内选择数值。目前是单滑块；需要精确值时同时展示数字。',
    keyboard: 'Tab 聚焦，方向键微调，Home / End 跳到边界。', controls: ['value', 'disabled'],
    api: [labelApi, descriptionApi, ['min / max / step', 'number', '定义范围与步长。'], ['value / defaultValue', 'number', '受控值或初始值，二选一。'], disabledApi],
    preview: (s, report) => <Slider key={s.value} label="预览字号" min={12} max={32} step={1} defaultValue={s.value} description="12–32 px" disabled={s.disabled} onChange={e => report(e.currentTarget.value + ' px')} />,
    code: s => `<Slider label="预览字号" min={12} max={32} step={1}\n  defaultValue={${s.value}} description="12–32 px"${flags(s)} />`,
  },
  {
    id: 'checkbox', name: 'Checkbox', title: '复选框', category: '选择',
    summary: '适合可独立勾选的选项，或需要和其他字段一起提交的表单值。',
    keyboard: 'Tab 聚焦，空格切换。', controls: ['checked', 'disabled'],
    api: [labelApi, ['checked / defaultChecked', 'boolean', '受控状态或默认勾选。'], ['name / value', 'string', '原生表单提交字段。'], disabledApi],
    preview: (s, report) => <Checkbox key={String(s.checked)} label="附上源文件" defaultChecked={s.checked} disabled={s.disabled} onChange={e => report(e.currentTarget.checked ? '已勾选' : '未勾选')} />,
    code: s => `<Checkbox label="附上源文件"${s.checked ? ' defaultChecked' : ''}${flags(s)} />`,
  },
  {
    id: 'switch', name: 'Switch', title: '开关', category: '选择',
    summary: '状态立即切换；狂野模式用内凹轨道、凸起滑块和单次止挡反馈。减少动态效果时不播放。',
    keyboard: 'Tab 聚焦，空格切换。', controls: ['checked', 'disabled'],
    api: [labelApi, ['checked / defaultChecked', 'boolean', '受控状态或默认开关状态。'], disabledApi],
    preview: (s, report) => <Switch key={String(s.checked)} label="接收更新通知" defaultChecked={s.checked} disabled={s.disabled} onChange={e => report(e.currentTarget.checked ? '通知已开启' : '通知已关闭')} />,
    code: s => `<Switch label="接收更新通知"${s.checked ? ' defaultChecked' : ''}${flags(s)} />`,
  },
  {
    id: 'segmented', name: 'Segmented', title: '分段选择', category: '选择',
    summary: '用并排选项切换简短、互斥的模式；它是单选组，不是分页导航。',
    keyboard: 'Tab 进入单选组，方向键在可用选项间移动。', controls: ['disabled'],
    api: [labelApi, ['options', '{ value, label, disabled? }[]', '每个值必须唯一。'], ['value / defaultValue', 'string', '当前值或初始值，二选一。'], ['onValueChange', '(value: string) => void', '选择变化时调用。'], disabledApi],
    preview: (s, report) => <Segmented label="稿件状态" options={segments} defaultValue="all" disabled={s.disabled} onValueChange={v => report(segments.find(o => o.value === v)?.label ?? v)} />,
    code: s => `<Segmented label="稿件状态" defaultValue="all"${flags(s)}\n  options={${JSON.stringify(segments, null, 2)}} />`,
  },
  {
    id: 'card', name: 'Card', title: '卡片', category: '展示',
    summary: '给相关内容一块独立纸面。它本身不是按钮，也不接管内部交互。',
    keyboard: '卡片本身不进入 Tab 顺序；其中的按钮和链接仍可聚焦。', controls: [],
    api: [['children', 'ReactNode', '放入标题、说明或其他组件。'], ['className', 'string', '扩展布局样式；保留通用容器属性。']],
    preview: () => <Card><strong>编辑手记</strong><p>用一条边界把标题和说明留在一起。</p></Card>,
    code: () => '<Card>\n  <strong>编辑手记</strong>\n  <p>用一条边界把标题和说明留在一起。</p>\n</Card>',
  },
  {
    id: 'badge', name: 'Badge', title: '徽标', category: '展示',
    summary: '用短文本标注状态。颜色只辅助识别，不能代替可读的状态名称。',
    keyboard: '纯展示，不需要获得焦点。', controls: ['tone'],
    api: [['tone', 'neutral | info | success | warning | danger', '状态色，默认 neutral。'], ['children', 'ReactNode', '用可读文字标明状态。']],
    preview: s => <Badge tone={s.tone}>{badgeLabel[s.tone]}</Badge>,
    code: s => `<Badge tone="${s.tone}">${badgeLabel[s.tone]}</Badge>`,
  },
  {
    id: 'skeleton', name: 'Skeleton', title: '骨架屏', category: '展示',
    summary: '加载时扫过两次后静止，不代表空列表。开启减少动态效果时不播放动画，加载状态由外层容器告知辅助技术。',
    keyboard: '占位已从辅助技术树隐藏，不进入 Tab 顺序。', controls: [],
    api: [['animation', 'sweep | none', '默认扫光两次；none 始终静止。'], ['style / className', 'CSSProperties / string', '设置占位的宽度、形状和布局。'], ['children', '不支持', '不要把真实内容放入骨架。']],
    preview: () => <div className="skeleton-sample" role="status"><span className="rw-sr-only">示例：正在加载</span>{skeletonWidths.map(width => <Skeleton key={width} style={{ width }} />)}</div>,
    code: () => '<div role="status">\n  <span className="rw-sr-only">正在加载</span>\n' + skeletonWidths.map(width => `  <Skeleton style={{ width: '${width}' }} />`).join('\n') + '\n</div>',
  },
  ...businessCatalog,
  ...chatCatalog,
  ...settingsCatalog,
  ...sidebarCatalog,
  ...commandCatalog,
  ...suggestionCatalog,
  ...sourcesCatalog,
  ...floatingCatalog,
  ...aiReadingCatalog,
  ...aiTaskCatalog,
  ...planCatalog,
  ...checkpointCatalog,
  ...testResultsCatalog,
  ...stackTraceCatalog,
  ...observationCatalog,
  ...editorialFoundationsCatalog,
  ...interactionCatalog,
  ...workspaceCatalog,
  ...operationsCatalog,
  ...generalFoundationsCatalog,
  ...editorLayoutCatalog,
  ...schedulingCatalog,
  ...contentFoundationsCatalog,
  ...messageElementsCatalog,
  ...modelSelectorCatalog,
  ...toolCatalog,
  ...feedbackCatalog,
  ...chatShellCatalog,
  ...aiInputsCatalog,
  ...advancedCatalog,
] satisfies readonly Spec[];

const badgeLabel = { neutral: '待处理', info: '进行中', success: '已完成', warning: '待确认', danger: '失败' };
export const categories = [...new Set(catalog.map(item => item.category))];

const aliases: Record<string, string> = {
  'text-field': '文本框 单行 input',
  'text-area': '文本域 多行 textarea',
  select: '下拉选择 下拉框 select',
  slider: '范围 区间 拖动 range',
  checkbox: '勾选 checkbox',
  segmented: '分段切换 选项卡 单选组 radio',
  skeleton: '骨架 加载占位 loading',
  field: '字段 提示 校验 表单项 validation',
  dialog: '弹窗 模态框 modal 确认框',
  'dropdown-menu': '动作菜单 下拉菜单 更多操作 dropdown',
  combobox: '搜索选择 可搜索下拉 自动完成 autocomplete',
  sidebar: '侧栏 工作区导航',
  drawer: '抽屉 任务面板 side panel',
  progress: '进度条 任务进度 百分比 导入',
  toast: '轻提示 消息通知 消息 提醒 snackbar',
};
export function searchCatalog(query: string) {
  const terms = query.toLocaleLowerCase().trim().split(/\s+/).filter(Boolean);
  const matches = catalog.filter(item => {
    const keywords = [item.name, item.id, item.title, item.category, aliases[item.id] ?? '', item.summary, item.keyboard, ...item.api.flat()].join(' ').toLocaleLowerCase();
    return terms.every(term => keywords.includes(term));
  });
  const normalized = query.toLocaleLowerCase().trim();
  const exact = matches.find(item => [item.name.toLocaleLowerCase(), item.title, item.id].includes(normalized))
    ?? matches.find(item => (aliases[item.id] ?? '').toLocaleLowerCase().split(/\s+/u).includes(normalized));
  return exact ? [exact, ...matches.filter(item => item !== exact)] : matches;
}

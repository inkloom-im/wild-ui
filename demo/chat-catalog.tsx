import { lazy, Suspense } from 'react';
import type { Spec } from './catalog';
const ChatPreview = lazy(() => import('./ai-workbench').then(module => ({ default: module.ChatPreview })));
const preview = (kind: 'attachment' | 'prompt-input' | 'message-list' | 'file-picker' | 'input-group'): Spec['preview'] => (s, report) =>
  <Suspense fallback={<span role="status">正在加载预览…</span>}><ChatPreview key={kind} kind={kind} disabled={s.disabled} report={report} /></Suspense>;
export const chatCatalog: readonly Spec[] = [
  { id: 'file-picker', name: 'FilePicker', title: '自定义上传入口', category: 'AI 工作台',
    summary: '可替换按钮，不渲染拖拽区，也不自动上传。业务层负责校验和进度。',
    keyboard: 'Tab 聚焦自定义按钮，Enter 或空格选择文件。', controls: ['disabled'],
    preview: preview('file-picker'), api: [['renderTrigger','function','接收 open 与 disabled，可替换按钮。'],['accept / multiple','string / boolean','选择器提示和单选、多选。']],
    code: () => '<FilePicker accept=".txt,.md" onSelect={addFiles} renderTrigger={({ open, disabled }) => <Button onClick={open} disabled={disabled}>选择资料</Button>} />' },
  { id: 'input-group', name: 'InputGroup', title: '输入组合', category: 'AI 工作台',
    summary: '把正文、附件区和操作栏组合在一个外框内，也可以用于搜索或链接编辑。',
    keyboard: 'Tab 按顺序聚焦输入和操作。', controls: ['disabled'],
    preview: preview('input-group'), api: [['InputGroupAddon placement','start / end','为控件前后添加内容。']],
    code: () => '<InputGroup><TextField label="链接" /><InputGroupAddon><Button>检查链接</Button></InputGroupAddon></InputGroup>' },
  { id: 'attachment', name: 'Attachment', title: '上传附件', category: 'AI 工作台',
    summary: '在上传按钮之外独立展示文件卡片，可组合进度、失败重试与移除。应用拥有上传状态。',
    keyboard: 'Tab 聚焦「添加附件」，Enter 或空格打开文件选择器；用各文件旁的移除按钮删除。', controls: ['disabled'],
    preview: preview('attachment'), api: [['items', 'ChatAttachment[]','由应用提供的附件列表。'],['onAdd / onRemove','function','添加 File 或移除 ID。'],['accept / error','string','选择器提示与应用校验错误。']],
    code: () => '<Attachment accept=".txt,.md" items={items} onAdd={addFiles} onRemove={removeFile} error={error} />' },
  { id: 'prompt-input', name: 'PromptInput', title: '提示词输入', category: 'AI 工作台',
    summary: '受控的消息输入器，组合附件区域、可替换工具栏、起草模板和发送/停止。',
    keyboard: 'Enter 发送，Shift + Enter 换行；输入法组字时不发送。', controls: ['disabled'],
    preview: preview('prompt-input'), api: [['value / onChange','string / function','受控文字。'],['onSend / onStop','function','由应用发送或停止。'],['busy / disabled','boolean','生成中或禁用。']],
    code: () => '<PromptInput value={draft} onChange={setDraft} onSend={send} onStop={stop} busy={busy} />' },
  { id: 'message-list', name: 'MessageList', title: '对话消息列表', category: 'AI 工作台',
    summary: '按角色渲染消息，支持空态、生成中、失败重试和已停止。',
    keyboard: 'Tab 到失败消息的重试按钮，Enter 执行。', controls: ['disabled'],
    preview: preview('message-list'), api: [['messages','ChatMessage[]','含角色、内容及可选生成状态。'],['onRetry','function','回传失败项的 ID。'],['empty / retryDisabled','ReactNode / boolean','自定义空态或禁用重试。']],
    code: () => '<MessageList messages={messages} onRetry={retry} retryDisabled={busy} />' },
];

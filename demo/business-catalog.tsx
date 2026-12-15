import { lazy, Suspense } from 'react';
import type { Spec } from './catalog';

const BusinessPreview = lazy(() => import('./business-preview'));
type BusinessKind = 'dialog' | 'dropdown-menu' | 'toast' | 'field';
const previewBusiness = (kind: BusinessKind): Spec['preview'] => (state, report) =>
  <Suspense fallback={<span role="status">正在加载预览…</span>}>
    <BusinessPreview key={kind} kind={kind} disabled={state.disabled} invalid={state.invalid} report={report} />
  </Suspense>;

export const businessCatalog: readonly Spec[] = [
  {
    id: 'field', name: 'Field', title: '表单字段', category: '表单',
    summary: '把标签、提示与校验错误关联到你提供的输入控件。适合组合自定义表单输入。',
    extraImports: ['Input'], keyboard: 'Tab 聚焦输入框。点击标签也能聚焦；错误和提示会随输入框一起读出。',
    controls: ['invalid', 'disabled'], preview: previewBusiness('field'),
    api: [['label', 'ReactNode · 必填', '字段标签。'], ['description / error', 'ReactNode', '帮助文字与错误；错误会标记无效。'], ['children', '(attrs) => ReactNode', '把返回的属性传给表单控件。'], ['required / disabled', 'boolean', '把必填或禁用状态传给控件。']],
    code: s => ['<Field label="预设名称" description="例如：素材清单" required' + (s.invalid ? ' error="请输入预设名称。"' : '') + (s.disabled ? ' disabled' : '') + '>',
      '  {attrs => <Input {...attrs} name="preset" />}', '</Field>'].join('\n'),
  },
  {
    id: 'dialog', name: 'Dialog', title: '确认弹窗', category: '浮层与反馈',
    summary: '用于二次确认或需要用户先处理的操作。小屏靠底部显示，内容跟随当前主题。',
    keyboard: 'Tab 在弹窗内移动，Esc 关闭。关闭后焦点回到触发按钮或指定的控件。',
    controls: ['disabled'], preview: previewBusiness('dialog'),
    api: [['Root.open / onOpenChange', 'boolean / function', '可选的受控开关。'], ['Content.initialFocus / finalFocus', 'Element ref / function', '指定打开或关闭后的焦点。'], ['Title / Description', 'ReactNode', '给弹窗提供可读标题和说明。']],
    code: s => ['<Dialog.Root>', '  <Dialog.Trigger' + (s.disabled ? ' disabled' : '') + '>打开确认框</Dialog.Trigger>',
      '  <Dialog.Content>', '    <Dialog.Title>归档预设？</Dialog.Title>', '    <Dialog.Description>归档后可从历史记录找回。</Dialog.Description>',
      '    <Dialog.Close>取消</Dialog.Close>', '  </Dialog.Content>', '</Dialog.Root>'].join('\n'),
  },
  {
    id: 'dropdown-menu', name: 'DropdownMenu', title: '下拉动作菜单', category: '浮层与反馈',
    summary: '把复制、归档等动作收进轻量菜单。用于执行动作，不代替表单里的 Select。',
    keyboard: 'Enter 或方向键打开，方向键选项，Enter 执行，Esc 返回触发按钮。',
    controls: ['disabled'], preview: previewBusiness('dropdown-menu'),
    api: [['Trigger.render', 'ReactElement / function', '可替换默认按钮。'], ['Content.side / align', '位置 / 对齐', '设置菜单摆放，避开窗口边缘。'], ['Item.disabled / variant', 'boolean / default | danger', '禁用菜单项或标记危险操作。']],
    code: s => ['<DropdownMenu.Root>', '  <DropdownMenu.Trigger' + (s.disabled ? ' disabled' : '') + '>更多操作</DropdownMenu.Trigger>',
      '  <DropdownMenu.Content>', '    <DropdownMenu.Item onClick={() => console.log("复制")}>复制预设</DropdownMenu.Item>',
      '    <DropdownMenu.Item onClick={() => console.log("归档")}>归档预设</DropdownMenu.Item>', '  </DropdownMenu.Content>', '</DropdownMenu.Root>'].join('\n'),
  },
  {
    id: 'toast', name: 'Toast', title: '轻提示', category: '浮层与反馈',
    summary: '用短通知反馈保存、删除等结果。发出通知时不主动移动焦点。',
    keyboard: '通知自动读出，不抢焦点；进入通知区域后可以访问关闭按钮。',
    controls: ['disabled'], preview: previewBusiness('toast'), extraImports: ['Button', 'useToast'],
    setup: s => ['function NotifyButton() {', '  const toast = useToast();',
      '  return <Button' + (s.disabled ? ' disabled' : '') + ' onClick={() => toast.add({ title: "已保存预设" })}>显示通知</Button>;', '}', ''].join('\n'),
    api: [['Provider.timeout', 'number · 毫秒', '通知保留时长。'], ['useToast().add', '{ title, description? }', '从 Provider 后代添加一条通知。'], ['Viewport.closeLabel', 'string', '关闭按钮的无障碍名称。']],
    code: () => '<Toast.Provider>\n  <NotifyButton />\n  <Toast.Viewport closeLabel="关闭通知" />\n</Toast.Provider>',
  },
];

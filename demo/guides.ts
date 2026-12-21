export type Guide = {
  id: string;
  title: string;
  summary: string;
  sections: {
    id: string;
    title: string;
    text: string;
    code?: string;
    lang?: string;
    links?: { title: string; href: string }[];
  }[];
};

export const guides: Guide[] = [
  {
    id: 'introduction',
    title: '介绍',
    summary: 'Wild UI 是一套 React 组件库。按钮按下时会下沉，输入框像嵌进了纸面，浮层与页面有清晰的前后关系。',
    sections: [
      {
        id: 'first-look',
        title: '先试一个按钮',
        text: '打开 Button，按住主按钮，再松开。换成键盘，用 Tab 移到按钮上，按空格试一次。打开代码视图，看看示例用了哪些属性，再把 TSX 复制到项目中。',
        links: [
          { title: '试用 Button', href: '/docs/components/button' },
          { title: '浏览全部组件', href: '/docs/components' },
        ],
      },
      {
        id: 'composition',
        title: '从组件到界面',
        text: '做一个报告设置页，可以用 ThemedSelect 选择统计周期，用 Button 提交，用 Dialog 展示预览。组件负责选择、按压和焦点等交互；报告发给谁、何时发送、失败后如何重试，由你的应用决定。',
        links: [
          { title: '安装 Wild UI', href: '/docs/installation' },
          { title: '组合组件', href: '/docs/usage' },
        ],
      },
      {
        id: 'feel',
        title: '选一种手感',
        text: '长文阅读页可以用克制档，减少正文周围的投影。需要频繁操作的工具栏可以用狂野档，让按钮的起伏更明显。同一页里，两个区域可以有各自的主题。',
        links: [
          { title: '调整主题', href: '/docs/theming' },
          { title: '检查无障碍体验', href: '/docs/accessibility' },
        ],
      },
    ],
  },
  {
    id: 'installation',
    title: '安装',
    summary: '在已有的 React 项目中安装 wild-ui，引入一次样式，再用 Theme 包住需要它的界面。不需要 Tailwind。',
    sections: [
      {
        id: 'package',
        title: '安装依赖',
        text: '支持 React 和 React DOM 18.2 及以上的 18.x，或 19.x。使用 Node.js 20.19 及以上的 20.x，或 22.12 及以上版本。在项目根目录运行下方命令；使用 npm 时改为 npm install wild-ui。',
        lang: 'sh',
        code: 'pnpm add wild-ui',
      },
      {
        id: 'first-render',
        title: '渲染第一个组件',
        text: '把下面的示例放进 App.tsx。包内提供 ESM 命名导出和 TypeScript 类型，样式要单独引入。如果应用已经在入口加载了样式，删掉示例中的 CSS 导入。',
        lang: 'tsx',
        code: `import { useState } from 'react';
import { Button, Theme } from 'wild-ui';
import 'wild-ui/styles.css';

export default function App() {
  const [count, setCount] = useState(0);
  return (
    <Theme recipe="product" scheme="light">
      <Button onClick={() => setCount(n => n + 1)}>
        已按下 {count} 次
      </Button>
    </Theme>
  );
}`,
      },
      {
        id: 'verify',
        title: '检查效果',
        text: '点一下按钮，数字应该从 0 变成 1。如果数字变化、按钮却像浏览器默认控件，先检查样式是否已加载，再确认按钮位于带 data-rw-theme 的容器内。使用 Tailwind v4 的项目请看分层样式配置。',
        links: [
          { title: '选择样式入口', href: '/docs/theming' },
          { title: '组件用法', href: '/docs/usage' },
        ],
      },
    ],
  },
  {
    id: 'usage',
    title: '组件用法',
    summary: '下面的示例共用安装步骤中的 Theme 和全局样式。先确定操作的语义，再选择外观和状态。',
    sections: [
      {
        id: 'variants',
        title: '区分主次操作',
        text: 'Button 默认使用 primary、md 和 type="button"。表单的主操作应显式设置 type="submit"。次要操作可以用 secondary 或 quiet；跳转到另一页时，用 asChild 保留链接语义。',
        lang: 'tsx',
        code: `import { Button } from 'wild-ui';

export function ReportActions({ saving }: { saving: boolean }) {
  return (
    <>
      <Button type="submit" loading={saving}>
        {saving ? '正在保存…' : '保存设置'}
      </Button>
      <Button type="reset" variant="secondary">重置</Button>
      <Button asChild variant="link" size="sm">
        <a href="/reports">返回报告列表</a>
      </Button>
    </>
  );
}`,
        links: [{ title: '查看 Button 示例', href: '/docs/components/button' }],
      },
      {
        id: 'controlled',
        title: '让预览跟随选择',
        text: '只需要初始值时传 defaultValue。要让其他区域同步更新，就把当前值保存在父组件，用 value 和 onValueChange 连接 ThemedSelect。这里选择每月后，预览标题也会改变。',
        lang: 'tsx',
        code: `import { useState } from 'react';
import { ThemedSelect } from 'wild-ui';

const periods = [
  { value: 'week', label: '每周' },
  { value: 'month', label: '每月' },
];

export function ReportPeriod() {
  const [period, setPeriod] = useState<string | null>('week');
  const selected = periods.find(item => item.value === period);

  return (
    <>
      <ThemedSelect
        name="period"
        label="统计周期"
        options={periods}
        value={period}
        onValueChange={setPeriod}
      />
      <h2>{selected?.label ?? '未选择周期'}报告预览</h2>
    </>
  );
}`,
      },
      {
        id: 'language',
        title: '统一界面语言',
        text: '把 LocaleProvider 放在 Theme 外层，选择 zh-CN 或 en-US。组件内置文案会切换，Theme 也会写入对应的 lang。你传入的字段名、选项和错误信息仍由应用翻译。',
        lang: 'tsx',
        code: `import type { ReactNode } from 'react';
import { LocaleProvider, Theme } from 'wild-ui';

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <LocaleProvider locale="zh-CN">
      <Theme wildness="wild">{children}</Theme>
    </LocaleProvider>
  );
}`,
        links: [{ title: '主题与样式', href: '/docs/theming' }],
      },
    ],
  },
  {
    id: 'theming',
    title: '主题与样式',
    summary: 'Theme 控制一个区域的明暗、视觉强度和密度。切换设置不必修改全局 body，也不必逐个调整组件。',
    sections: [
      {
        id: 'scheme',
        title: '切换明暗',
        text: 'Theme 的 scheme 接受 light 或 dark。用应用状态切换它，按钮自身就能显示当前效果。主题里的弹窗默认使用最近的主题容器。',
        lang: 'tsx',
        code: `import { useState } from 'react';
import { Button, Theme } from 'wild-ui';

export function ThemeSwitch() {
  const [dark, setDark] = useState(false);
  return (
    <Theme recipe="product" scheme={dark ? 'dark' : 'light'}>
      <Button aria-pressed={dark} onClick={() => setDark(!dark)}>
        深色模式
      </Button>
    </Theme>
  );
}`,
      },
      {
        id: 'system',
        title: '跟随系统与调整密度',
        text: '跟随系统时改用 DesignProvider 的 mode="system"。用 wildness 选择 restrained、standard 或 wild；用 density 选择 compact、comfortable 或 spacious。密度影响控件尺寸与间距，视觉强度影响描边与投影。本站默认用 Product：鼠标下紧凑 36px、常规 40px；触屏不小于 44px。移除 recipe 可回到原版。',
        lang: 'tsx',
        code: `import { Button, DesignProvider } from 'wild-ui';

export function Toolbar() {
  return (
    <DesignProvider mode="system" density="compact" wildness="standard">
      <Button>导出数据</Button>
    </DesignProvider>
  );
}`,
      },
      {
        id: 'spacing-and-focus',
        title: '控件间距与焦点留白',
        text: '标签和字段留 8px，堆叠字段或字段与独立操作留 12px。同行按钮间隔 8px，放不下就换行，行间留 12px；控件组之间留 16px，主要分段留 24px。用 Tab 检查：从焦点环外沿到相邻控件或裁切边界至少 4px。窄屏不缩小触摸目标；密集表格和内置整体焦点的复合字段保留自身节奏。',
        links: [{ title: '打开版本树，用 Tab 检查搜索焦点', href: '/docs/components/branch-navigator' }],
      },
      {
        id: 'tokens',
        title: '修改主按钮配色',
        text: '把覆盖规则写到实际的主题容器上，放在组件样式之后。主按钮使用 --rw-action-face 和 --rw-action-ink，焦点轮廓使用 --rw-focus。如果使用 DesignProvider，请通过它的 style 属性覆盖内联的 --rw-focus。分别检查明暗两种背景下的文字和焦点是否清晰。',
        lang: 'css',
        code: `[data-rw-theme="light"] {
  --rw-action-face: #20644b;
  --rw-action-ink: #ffffff;
  --rw-focus: #18523a;
}

[data-rw-theme="dark"] {
  --rw-action-face: #8be4ba;
  --rw-action-ink: #10251e;
  --rw-focus: #8be4ba;
}`,
      },
      {
        id: 'tailwind',
        title: '在 Tailwind v4 中使用分层样式',
        text: '默认的 wild-ui/styles.css 不分层。要让普通工具类覆盖组件默认值，请移除该导入，改用下面的 CSS 入口。层顺序以首次声明为准，第一行必须放在 Tailwind 导入之前。两个完整入口不要混用。',
        lang: 'css',
        code: `@layer theme, base, wild-ui, components, utilities;
@import "tailwindcss";
@import "wild-ui/styles.layered.css";`,
      },
      {
        id: 'tokens-only',
        title: '只借用颜色和字体',
        text: '静态页面可以只引入 wild-ui/tokens.css，在容器上设置 data-rw-theme="light" 和 data-rw-wildness="wild"。这会提供 CSS 变量，不会加载 React 组件或按钮样式。',
        lang: 'css',
        code: `@import "wild-ui/tokens.css";

[data-rw-theme] {
  background: var(--rw-canvas);
  color: var(--rw-ink);
  font-family: var(--rw-font);
}`,
      },
    ],
  },
  {
    id: 'accessibility',
    title: '无障碍',
    summary: '先放下鼠标，试着只用键盘完成一次输入、纠错和预览。每一步都应能看出焦点位置，听清控件名称，知道如何返回。',
    sections: [
      {
        id: 'labels',
        title: '把提示和错误关联到输入框',
        text: 'TextField 用 label 提供可见名称，用 description 说明格式。传入 error 后，输入框会标记为无效，并通过 aria-describedby 关联错误文字。错误信息应指出下一步怎么改。',
        lang: 'tsx',
        code: `import { useState } from 'react';
import { TextField } from 'wild-ui';

export function ReportTitle() {
  const [title, setTitle] = useState('');
  return (
    <TextField
      label="报告标题"
      description="最多 20 个字符"
      value={title}
      onChange={event => setTitle(event.currentTarget.value)}
      error={Array.from(title).length > 20 ? '请缩短到 20 个字符以内' : undefined}
    />
  );
}`,
      },
      {
        id: 'icons',
        title: '为图标按钮命名',
        text: 'IconButton 必须传入 aria-label。用动作描述结果，例如“关闭预览”，不要让读屏软件只读出一个乘号。装饰图标应从无障碍树中隐藏。',
        lang: 'tsx',
        code: `import { IconButton } from 'wild-ui';

export function ClosePreview({ close }: { close: () => void }) {
  return (
    <IconButton aria-label="关闭预览" onClick={close}>
      <span aria-hidden="true">×</span>
    </IconButton>
  );
}`,
      },
      {
        id: 'dialog',
        title: '检查弹窗焦点',
        text: '用 Tab 移到“预览报告”，按 Enter 打开。用 Tab 和 Shift + Tab 检查焦点留在弹窗内，再按 Esc，确认焦点回到原按钮。用读屏软件复查标题和说明。',
        lang: 'tsx',
        code: `import { Dialog } from 'wild-ui';

export function ReportPreview() {
  return (
    <Dialog.Root>
      <Dialog.Trigger>预览报告</Dialog.Trigger>
      <Dialog.Content>
        <Dialog.Title>每周报告</Dialog.Title>
        <Dialog.Description>仅预览，不会发送邮件。</Dialog.Description>
        <Dialog.Close>返回编辑</Dialog.Close>
      </Dialog.Content>
    </Dialog.Root>
  );
}`,
      },
      {
        id: 'motion',
        title: '减弱动画后再试一次',
        text: '在系统里打开“减弱动态效果”。不借助按压动画或颜色，确认仍能区分选中、处理中和出错状态。把页面放大后，检查焦点轮廓和弹窗关闭按钮是否完整可见。',
      },
    ],
  },
  {
    id: 'migration',
    title: '从 2.0 升级到 2.1',
    summary: '保留现有的组件和样式导入。2.1 新增的选项都可以按需启用，适合先在一个预览页或输入区试用。',
    sections: [
      {
        id: 'changes',
        title: '核对接口变化',
        text: '从 2.0.0 升级到 2.1.0 时，可以用包内的命令查看公开 API 变化。wild-ui/v1 和根入口使用同一实现，切换到这个别名不会回退到旧版。',
        lang: 'sh',
        code: `pnpm add --save-exact wild-ui@2.1.0
pnpm exec wild-ui changes`,
      },
      {
        id: 'diff',
        title: '先接入只读对比',
        text: '在文本或代码模式下给 DiffView 传入 readOnly。读者可以切换行内和并排视图，但不能接受或拒绝修改，也不会触发 onReviewChange。',
        lang: 'tsx',
        code: `import { DiffView } from 'wild-ui';

export function DraftPreview() {
  return (
    <DiffView
      kind="text"
      before="报告将在周五发送。"
      after="报告将在下周一发送。"
      readOnly
    />
  );
}`,
      },
      {
        id: 'composer',
        title: '明确生成时的 Enter 行为',
        text: '独立的 Composer 在忙碌时不会用 Enter 直接发送。配置 onEnqueue 后，Enter 会请求排队；应用保存草稿快照，接收成功后再清空输入。onInterruptRequest 只向应用发出插话请求，不会自动改变当前任务。若要先停止再发送，应用需征得用户确认，收到旧任务停止回执后再发起新请求。',
      },
      {
        id: 'rollback',
        title: '验证与回退',
        text: '试一次中文输入法确认、Shift + Enter 换行和忙时排队。取消插话后检查草稿是否保留。若要回退，先撤掉新增属性，恢复原来的预览和队列逻辑，再恢复旧版本依赖与锁文件。',
      },
    ],
  },
  {
    id: 'for-agents',
    title: '给 Agent 使用（For Agents）',
    summary: '让 Claude Code、Cursor 和 Codex 先查 Wild UI 的机器可读目录与 MCP 工具，再生成符合项目约束的 React 界面。',
    sections: [
      {
        id: 'install-skill',
        title: '安装与使用 skills/wild-ui',
        text: '把仓库或已安装包中的 skills/wild-ui/SKILL.md 提供给 Coding Agent。它会先读取当前版本、recipe="product" 约束和 API 元数据，再选择组件并用类型检查确认 Props。',
        lang: 'sh',
        code: 'pnpm exec wild-ui doctor\npnpm exec wild-ui search Agent\npnpm exec wild-ui examples ChatWorkspace',
      },
      {
        id: 'machine-readable',
        title: '机器可读文档（llms.txt）',
        text: 'llms.txt 遵循 llmstxt.org 规范，包含文档导航、MCP 工具与六大 Agent UI 场景；llms-full.txt 汇集快速上手、核心 CSS 变量、产品配方和全部导出详情；单个组件可直接读取 /llms/components/<slug>.md（例如 button.md）。',
        links: [
          { title: '打开 llms.txt', href: '/llms.txt' },
          { title: '打开 llms-full.txt', href: '/llms-full.txt' },
          { title: '查看 button.md 示例', href: '/llms/components/button.md' },
        ],
      },
      {
        id: 'mcp-server',
        title: '接入本地 MCP 服务',
        text: '把下面配置加入客户端的 MCP 设置即可启动本地 stdio 服务。内置 8 个工具：recommend_components、search_components、get_component、get_recipe、validate_props、audit_source、generate_page 和 release_changes。',
        lang: 'json',
        code: `{
  "mcpServers": {
    "wild-ui": {
      "command": "npx",
      "args": ["wild-ui", "mcp"]
    }
  }
}`,
      },
      {
        id: 'rules',
        title: '规则模板与产品配方',
        text: '把下方约束粘贴到 CLAUDE.md 或 .cursorrules。常用组合配方：Coding Agent（ChatWorkspace、AssistantTurn、ToolInspector、Confirmation、DiffView、Terminal）；Deep Research（Plan、Sources、AICanvas、InlineCitation、DiffView）；Multi-Agent（AgentGraph、Subagent、Trace、RunHistory）；AI Operations（StatCard、ModelRouter、TokenBudget、Trace、DataTable）。',
        lang: 'md',
        code: 'Consult https://ui.inkloom.im/llms.txt (or /llms/components/<slug>.md) before writing UI code.\nUse wild-ui components instead of custom controls.\nImport wild-ui/styles.css once (zero Tailwind; use wild-ui/styles.layered.css only with Tailwind v4 @layer).\nPlace Theme inside LocaleProvider and default to recipe="product".\nPrefer the 6 Agent UI scenes and run validate_props + the host TypeScript checker.',
      },
    ],
  },
];

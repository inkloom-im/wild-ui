export interface FlagshipExample {
  id: 'coding-agent' | 'research-editorial' | 'model-operations';
  href: string;
  title: string;
  subtitle: string;
  summary: string;
  mark: string;
  screenshot?: string;
  screenshotAlt?: string;
  browserLabel?: string;
  highlights: readonly string[];
  components: readonly string[];
}

export interface ShowcaseProject {
  id: string;
  name: string;
  url?: string;
  domain?: string;
  status?: string;
  screenshot?: string;
  screenshotAlt?: string;
  browserLabel?: string;
  mode: string;
  summary: string;
  tags: readonly string[];
}

/** Matches the component slug convention in server/docs-pages.ts. */
export function componentSlug(name: string): string {
  return name
    .replace(/([A-Z])([A-Z][a-z])/g, '$1-$2')
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    .toLowerCase();
}

export function componentDocHref(name: string): string {
  return `/docs/components/${componentSlug(name)}`;
}

export const flagshipExamples: readonly FlagshipExample[] = [
  {
    id: 'coding-agent',
    href: '/examples/coding-agent',
    title: 'Coding Agent 审批工作台',
    subtitle: '工程任务闭环 · 离线确定性模拟',
    summary:
      '从文件定位、推理摘要与工具检查，到人工审批卡片、代码 Diff 与测试回归，完整呈现需要人工确认的 Coding Agent 执行流。',
    mark: '⌘→✓',
    screenshot: '/screenshots/example-coding-agent.png',
    screenshotAlt: 'Coding Agent 审批工作台实景预览',
    browserLabel: 'ui.inkloom.im/examples/coding-agent',
    highlights: [
      '2 套可切换真实工程任务（构建类型修复 / 焦点环对比度）',
      '审批通过后即时推进终端构建日志与测试结果',
      '支持拒绝原因填写、Diff 审阅与一键重置重跑',
    ],
    components: [
      'FileTree',
      'AssistantTurn',
      'Reasoning',
      'ToolInspector',
      'Confirmation',
      'DiffView',
      'Terminal',
      'TestResults',
    ],
  },
  {
    id: 'research-editorial',
    href: '/examples/research-editorial',
    title: '深度研究与稿件审阅台',
    subtitle: '纸面编辑部 · 段落级改写采纳',
    summary:
      '面向长文研究与内容审校场景，把执行计划、引用来源、行内出处气泡与局部 Diff 采纳放在同一张安静的纸面工作台上。',
    mark: 'A↗B',
    screenshot: '/screenshots/example-research-editorial.png',
    screenshotAlt: '深度研究与稿件审阅台实景预览',
    browserLabel: 'ui.inkloom.im/examples/research-editorial',
    highlights: [
      '点击行内引用直接弹出出处并联动高亮左侧来源列表',
      '逐段触发本地 AI 改写，用 DiffView 采纳、拒绝或恢复原文',
      '内置 Textarea 手动微调与实时计划进度统计',
    ],
    components: [
      'Plan',
      'Sources',
      'InlineCitation',
      'DiffView',
      'Textarea',
      'Badge',
      'Button',
      'Card',
    ],
  },
  {
    id: 'model-operations',
    href: '/examples/model-operations',
    title: '模型路由与 Token 运营台',
    subtitle: '成本治理 · 路由策略与链路观测',
    summary:
      '聚合关键指标、Token 预算告警、模型路由策略、请求瀑布流与可筛选排序的通道表格，展示 Wild UI 在高密度后台场景下的秩序感。',
    mark: '▦↕$',
    screenshot: '/screenshots/example-model-operations.png',
    screenshotAlt: '模型路由与 Token 运营台实景预览',
    browserLabel: 'ui.inkloom.im/examples/model-operations',
    highlights: [
      '切换预算档位（标准 120k / 峰值 250k / 紧张 60k）即时触发告警',
      '切换主路由模型实时刷新吞吐指标与 Trace 高亮链路',
      '支持搜索、状态筛选、列排序及行级暂停 / 恢复 / 重试',
    ],
    components: [
      'StatCard',
      'TokenBudget',
      'ModelRouter',
      'Trace',
      'DataTable',
      'Segmented',
      'Input',
      'Badge',
    ],
  },
];

export const showcaseProjects: readonly ShowcaseProject[] = [
  {
    id: 'rex-ai-tools',
    name: 'Rex AI Tools',
    url: 'https://tool.rexai.top',
    domain: 'tool.rexai.top',
    screenshot: '/screenshots/project-rex-ai-tools.png',
    screenshotAlt: 'Rex AI Tools 界面截图',
    browserLabel: 'tool.rexai.top',
    mode: 'React 原语 + 后台表格',
    summary:
      'AI 工具与模型服务管理后台，试点接入管理表格、审计筛选、详情弹窗与模型使用列表，并保留原有业务计算与支付流程。',
    tags: ['DataTable', 'Dialog', 'Button', 'TextField', 'Segmented', 'Skeleton'],
  },
  {
    id: 'aios',
    name: 'AIOS',
    url: 'https://aios.rexai.top',
    domain: 'aios.rexai.top',
    screenshot: '/screenshots/project-aios.png',
    screenshotAlt: 'AIOS 工作台界面截图',
    browserLabel: 'aios.rexai.top',
    mode: 'Agent 工作台原语',
    summary:
      '面向 Agent 对话与执行编排的控制台，将 ApprovalPanel 与 AgentPanel、AIChat、WorkspaceNav 组合在同一套触觉语义下。',
    tags: ['AgentPanel', 'AIChat', 'WorkspaceNav', 'Confirmation'],
  },
  {
    id: 'aios-pro',
    name: 'AIOS Pro',
    url: 'https://aios-pro.rexai.top',
    domain: 'aios-pro.rexai.top',
    screenshot: '/screenshots/project-aios-pro.png',
    screenshotAlt: 'AIOS Pro 界面截图',
    browserLabel: 'aios-pro.rexai.top',
    mode: '生产级多会话审批',
    summary:
      '多会话 Agent 桌面与 Web 工作台，重点落地用户消息、执行事件与防重复提交的审批面板，避免误触与重复执行。',
    tags: ['ChatWorkspace', 'AssistantTurn', 'Confirmation', 'Switch', 'Badge'],
  },
  {
    id: 'rex-ai',
    name: 'Rex AI',
    url: 'https://www.rexai.top',
    domain: 'rexai.top',
    screenshot: '/screenshots/project-rex-ai.png',
    screenshotAlt: 'Rex AI 网站界面截图',
    browserLabel: 'www.rexai.top',
    mode: '纯 CSS Tokens（零 React）',
    summary:
      '基于 Hugo 构建的内容与编辑站，仅引入 wild-ui/tokens.css 统一正文、引用块与品牌标识视觉变量，客户端零 React 开销。',
    tags: ['tokens.css', 'CSS Variables'],
  },
  {
    id: 'ciyunart-huabu',
    name: 'CiyunArt / Huabu（词云画布）',
    status: '画布参数面板接入 · 线上地址待补充',
    mode: '与 Ant Design 渐进共存',
    summary:
      '图像创作画布工具，在不替换画布核心皮肤的前提下，使用 Wild UI 承载图片属性参数面板、工具栏与资产操作。',
    tags: ['Input', 'Button', 'Toolbar', 'Theme'],
  },
  {
    id: 'wild-ui-docs',
    name: 'Wild UI Docs',
    url: 'https://ui.inkloom.im',
    domain: 'ui.inkloom.im',
    screenshot: '/screenshots/project-wild-ui-docs.png',
    screenshotAlt: 'Wild UI 文档站界面截图',
    browserLabel: 'ui.inkloom.im',
    mode: '全站 Product 配方',
    summary:
      '官方组件文档与静态预渲染站点，自身完全基于 Wild UI Product 配方与三档触觉系统构建，覆盖组件目录、交互示例与实战样板。',
    tags: ['Theme', 'Docs', 'Agent UI'],
  },
];

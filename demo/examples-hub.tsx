import { useMemo, useState } from 'react';
import {
  AssistantTurn,
  Badge,
  Button,
  Card,
  Collapsible,
  Confirmation,
  DataTable,
  DiffView,
  FileTree,
  InlineCitation,
  Input,
  ModelRouter,
  Plan,
  Reasoning,
  Segmented,
  Sources,
  StatCard,
  Terminal,
  TestResults,
  Textarea,
  Theme,
  TokenBudget,
  ToolInspector,
  Trace,
  type ColorScheme,
  type ConfirmationState,
  type DataTableColumn,
  type DataTableSort,
  type FileTreeNode,
  type PlanStep,
  type RunNode,
  type SourceItem,
  type TerminalLine,
  type TerminalState,
  type TestResult,
  type TraceSpan,
  type Wildness,
} from '../src';
import {
  componentDocHref,
  flagshipExamples,
  showcaseProjects,
  type FlagshipExample,
} from './showcase-data';
import { useSiteGraffiti, useSiteSpray } from './site-prefs';
import './examples-hub.css';

type ExampleThemeProps = { scheme: ColorScheme; wildness: Wildness };

export function ExamplesHubPage() {
  return (
    <div className="examples-hub">
      <header className="examples-hub-intro">
        <p className="examples-hub-kicker">EXAMPLES &amp; SHOWCASE / WILD UI</p>
        <h1>示例与案例</h1>
        <p className="examples-hub-lede">
          用三个可直接操作的官方实战样板，体验 Wild UI 如何承载完整的 Agent 产品工作流；同时浏览正在生产或试点中使用 Wild UI 的真实项目。
        </p>
      </header>

      <Card
        className="examples-flagship-card"
        style={{
          padding: 'clamp(1.25rem, 2.5vw, 1.75rem)',
          flexDirection: 'row',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '1rem 1.5rem',
        }}
      >
        <div style={{ display: 'grid', gap: '0.4rem', minInlineSize: 0, flex: '1 1 22rem' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '0.5rem' }}>
            <Badge tone="warning">NEW LAB</Badge>
            <p className="examples-hub-kicker" style={{ margin: 0 }}>MOTION &amp; GRAFFITI / 06 STATIONS</p>
          </div>
          <h2 style={{ margin: 0, fontSize: 'clamp(1.25rem, 2vw, 1.55rem)', color: 'var(--rw-ink)' }}>
            Wild × 美式涂鸦动效实验室
          </h2>
          <p className="examples-hub-lede" style={{ fontSize: '0.94rem' }}>
            一站式交互体验物理回弹、2D FLIP 滑轨、火漆盖章、命令面板、十字准线图表、原位灯箱与 6 套美式街头涂鸦视觉方案。
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <Button variant="primary" asChild>
            <a href="/examples/motion-lab">进入实验室 →</a>
          </Button>
        </div>
      </Card>

      <section id="flagships" className="examples-hub-section" aria-labelledby="flagships-title">
        <div className="examples-hub-section-head">
          <div>
            <p className="examples-hub-kicker">01 / FLAGSHIP DEMOS</p>
            <h2 id="flagships-title">官方实战样板</h2>
          </div>
          <p className="examples-hub-section-note">
            全部为本地确定性交互模拟，无需 API Key，切换右上角主题与手感档位即可实时比对。
          </p>
        </div>

        <div className="examples-flagship-grid">
          {flagshipExamples.map((item) => (
            <Card key={item.id} className="examples-flagship-card">
              <div className="site-shot-frame">
                <div className="site-shot-bar" aria-hidden="true">
                  <span className="site-shot-dots"><i /><i /><i /></span>
                  <span className="site-shot-url">{item.browserLabel ?? item.href}</span>
                  <span className="site-shot-meta">{item.components.length} COMPONENTS</span>
                </div>
                <div className="site-shot-viewport">
                  {item.screenshot && (
                    <img
                      src={item.screenshot}
                      alt={item.screenshotAlt ?? item.title}
                      loading="lazy"
                      decoding="async"
                    />
                  )}
                </div>
              </div>
              <div className="examples-flagship-body">
                <p className="examples-flagship-subtitle">{item.subtitle}</p>
                <h3>{item.title}</h3>
                <p className="examples-flagship-summary">{item.summary}</p>
                <ul className="examples-flagship-highlights">
                  {item.highlights.map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
                <div className="examples-tag-list" aria-label="核心组件">
                  {item.components.slice(0, 5).map((comp) => (
                    <Badge key={comp} tone="neutral">{comp}</Badge>
                  ))}
                  {item.components.length > 5 && (
                    <Badge tone="info">+{item.components.length - 5}</Badge>
                  )}
                </div>
                <div className="examples-flagship-actions">
                  <Button variant="primary" asChild>
                    <a href={item.href}>体验样板 →</a>
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      </section>

      <section id="showcase" className="examples-hub-section" aria-labelledby="showcase-title">
        <div className="examples-hub-section-head">
          <div>
            <p className="examples-hub-kicker">02 / BUILT WITH WILD UI</p>
            <h2 id="showcase-title">正在使用 Wild UI 的项目</h2>
          </div>
          <p className="examples-hub-section-note">
            覆盖纯 CSS Tokens、与 Ant Design 共存、后台数据表格及生产级 Agent 多会话工作台。
          </p>
        </div>

        <div className="examples-showcase-grid">
          {showcaseProjects.map((project) => (
            <Card key={project.id} className="examples-showcase-card">
              <div className="site-shot-frame">
                <div className="site-shot-bar" aria-hidden="true">
                  <span className="site-shot-dots"><i /><i /><i /></span>
                  <span className="site-shot-url">{project.browserLabel ?? project.domain ?? 'ciyunart / canvas preview'}</span>
                </div>
                <div className="site-shot-viewport">
                  {project.screenshot ? (
                    <img
                      src={project.screenshot}
                      alt={project.screenshotAlt ?? project.name}
                      loading="lazy"
                      decoding="async"
                    />
                  ) : (
                    <div className="examples-wireframe" aria-hidden="true">
                      <div className="examples-wf-toolbar">
                        <span className="examples-wf-pill" />
                        <span className="examples-wf-pill" />
                        <span className="examples-wf-pill examples-wf-accent" />
                      </div>
                      <div className="examples-wf-body">
                        <div className="examples-wf-rail">
                          <span /><span /><span /><span />
                        </div>
                        <div className="examples-wf-stage">
                          <div className="examples-wf-marquee">
                            <span />
                          </div>
                        </div>
                        <div className="examples-wf-inspector">
                          <b />
                          <span /><span /><span className="examples-wf-bar" />
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
              <div className="examples-showcase-body">
                <div className="examples-showcase-head">
                  <div>
                    <h3>{project.name}</h3>
                    <p className="examples-showcase-mode">{project.mode}</p>
                  </div>
                  {project.url && project.domain ? (
                    <Badge tone="success">已上线</Badge>
                  ) : (
                    <Badge tone="warning">试点接入</Badge>
                  )}
                </div>
                <p className="examples-showcase-summary">{project.summary}</p>
                <div className="examples-tag-list" aria-label="接入能力">
                  {project.tags.map((tag) => (
                    <span key={tag} className="examples-chip">{tag}</span>
                  ))}
                </div>
                <div className="examples-showcase-foot">
                  {project.url && project.domain ? (
                    <a
                      className="examples-external-link"
                      href={project.url}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <span className="examples-domain">{project.domain}</span>
                      <span>访问站点 ↗</span>
                    </a>
                  ) : (
                    <span className="examples-pending-status">
                      {project.status ?? '线上地址待补充'}
                    </span>
                  )}
                </div>
              </div>
            </Card>
          ))}
        </div>

        <div className="examples-showcase-cta">
          <div>
            <strong>也在使用 Wild UI？</strong>
            <p>欢迎分享你的接入模式（React 原语、纯 Tokens 或渐进共存），让更多团队看到真实落地方案。</p>
          </div>
          <Button variant="secondary" asChild>
            <a
              href="https://github.com/inkloom-im/wild-ui/issues/new"
              target="_blank"
              rel="noreferrer"
            >
              也在使用 Wild UI？提交你的项目到展示墙 ↗
            </a>
          </Button>
        </div>
      </section>

      <footer className="examples-hub-archive">
        <p>
          早期实验原型已收纳至 <a href="/docs/archive">版本归档</a>，仅保留用于历史回溯。
        </p>
      </footer>
    </div>
  );
}

function ExampleToolbar({
  id,
  kicker,
  title,
  description,
  extra,
}: {
  id: FlagshipExample['id'];
  kicker: string;
  title: string;
  description: string;
  extra?: React.ReactNode;
}) {
  const example = flagshipExamples.find((item) => item.id === id)!;
  return (
    <div className="flagship-toolbar">
      <div className="flagship-toolbar-top">
        <a className="flagship-back-link" href="/examples">← 返回示例与案例</a>
        <div className="flagship-toolbar-controls">
          {extra}
        </div>
      </div>

      <div className="flagship-toolbar-heading">
        <div>
          <p className="examples-hub-kicker">{kicker}</p>
          <h1>{title}</h1>
          <p className="flagship-toolbar-desc">{description}</p>
        </div>

        <Collapsible.Root className="flagship-components-drawer">
          <Collapsible.Trigger data-example-components-toggle="" className="flagship-components-toggle">
            本页使用了 {example.components.length} 个组件
          </Collapsible.Trigger>
          <Collapsible.Panel className="flagship-components-panel">
            <p>点击任意组件查看文档、属性表与交互代码：</p>
            <div className="flagship-components-links">
              {example.components.map((name) => (
                <a key={name} className="flagship-component-link" href={componentDocHref(name)}>
                  <code>{name}</code>
                  <span aria-hidden="true">→</span>
                </a>
              ))}
            </div>
          </Collapsible.Panel>
        </Collapsible.Root>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 1. Coding Agent 审批工作台                                                   */
/* -------------------------------------------------------------------------- */

interface CodingTaskPreset {
  id: 'button-build' | 'focus-contrast';
  title: string;
  branch: string;
  badge: string;
  prompt: string;
  assistantSummary: string;
  reasoningSteps: readonly string[];
  files: readonly FileTreeNode[];
  defaultFileId: string;
  filePreviews: Record<string, { path: string; note: string; lines: string; status: string }>;
  toolNode: {
    id: string;
    title: string;
    elapsedMs: number;
    input: string;
    output: string;
  };
  confirmTitle: string;
  confirmSummary: string;
  confirmParams: string;
  diffLabel: string;
  before: string;
  after: string;
  terminalIdle: readonly TerminalLine[];
  terminalRunning: readonly TerminalLine[];
  terminalPassed: readonly TerminalLine[];
  terminalDeclined: readonly TerminalLine[];
  testsInitial: readonly TestResult[];
  testsPassed: readonly TestResult[];
}

const codingPresets: readonly CodingTaskPreset[] = [
  {
    id: 'button-build',
    title: '修复 button.tsx 构建报错',
    branch: 'fix/button-as-child-types',
    badge: 'TS2322',
    prompt: 'pnpm run build 在 src/button.tsx 报 ReactElement<unknown> 无法读取 children 属性，请定位并给出最小修改。',
    assistantSummary:
      '已定位问题根因：当 `asChild` 为 `true` 且 `loading` 为 `true` 时，`cloneElement` 将 `children` 推断为 `unknown`，触发严格模式 `TS2322`。建议收窄泛型为 `{ children?: ReactNode }` 并保留 `render` 优先语义，不改变运行时行为。',
    reasoningSteps: [
      '运行 `tsc --noEmit` 复现报错，锁定 `src/button.tsx` 第 47–53 行。',
      '核对 `useRender` 与 `cloneElement` 在 React 19 类型定义下的 `props` 约束。',
      '选择最小补丁方案：显式收窄 `ReactElement` 类型并在 `loading` 分支复用 `content`，避免额外 DOM 包裹。',
    ],
    files: [
      {
        id: 'src',
        label: 'src',
        kind: 'folder',
        children: [
          { id: 'src/button.tsx', label: 'button.tsx', kind: 'file' },
          { id: 'src/theme.tsx', label: 'theme.tsx', kind: 'file' },
        ],
      },
      {
        id: 'tests',
        label: 'tests',
        kind: 'folder',
        children: [
          { id: 'tests/button.test.tsx', label: 'button.test.tsx', kind: 'file' },
        ],
      },
      { id: 'tsconfig.json', label: 'tsconfig.json', kind: 'file' },
    ],
    defaultFileId: 'src/button.tsx',
    filePreviews: {
      'src/button.tsx': {
        path: 'src/button.tsx',
        note: '待写入 2 行类型收窄补丁，保留 aria-disabled 焦点可到达行为。',
        lines: '84 行 · 修改 +3 / -2',
        status: '待审批修改',
      },
      'src/theme.tsx': {
        path: 'src/theme.tsx',
        note: '提供 classes() 与 Theme 上下文，无需修改。',
        lines: '76 行 · 只读参考',
        status: '未变更',
      },
      'tests/button.test.tsx': {
        path: 'tests/button.test.tsx',
        note: '覆盖 asChild、loading、键盘回车按压回弹与 aria-disabled 拦截。',
        lines: '112 行 · 回归用例',
        status: '待复测',
      },
      'tsconfig.json': {
        path: 'tsconfig.json',
        note: '开启 strict: true 与 exactOptionalPropertyTypes 检查。',
        lines: '28 行 · 配置参考',
        status: '未变更',
      },
    },
    toolNode: {
      id: 'tsc-check',
      title: 'typecheck · tsc --noEmit',
      elapsedMs: 642,
      input: 'tsc --noEmit -p tsconfig.json',
      output: 'src/button.tsx(49,25): error TS2339: Property "children" does not exist on type "unknown".',
    },
    confirmTitle: '批准写入 src/button.tsx 并运行构建回归？',
    confirmSummary: '将应用下方 Diff（仅修改类型收窄），随后执行 `pnpm run build` 与 Button 单元测试。不会修改任何公开 Props。',
    confirmParams: 'files: ["src/button.tsx"]\ncommand: "pnpm run build && pnpm test button"\nrisk: "low (type-only narrowing)"',
    diffLabel: 'src/button.tsx',
    before: [
      'const child = asChild && isValidElement(children) ? children : undefined;',
      'const custom = render ?? child;',
      'const content = child ? child.props.children : children;',
      'return useRender({',
      '  defaultTagName: "button",',
      '  render: child && !render && loading ? cloneElement(child, {}, busy, content) : custom,',
      '});',
    ].join('\n'),
    after: [
      'const child = asChild && isValidElement(children)',
      '  ? (children as ReactElement<{ children?: ReactNode }>)',
      '  : undefined;',
      'const custom = render ?? child;',
      'const content = child ? child.props.children : children;',
      'return useRender({',
      '  defaultTagName: "button",',
      '  render: child && !render && loading ? cloneElement(child, {}, busy, content) : custom,',
      '});',
    ].join('\n'),
    terminalIdle: [
      { id: 'b0', text: '$ pnpm run build', level: 'info' },
      { id: 'b1', text: 'src/button.tsx(49,25): error TS2339: Property "children" does not exist on type "unknown".', level: 'error' },
      { id: 'b2', text: '等待人工审批补丁后再重新执行构建。', level: 'warning' },
    ],
    terminalRunning: [
      { id: 'r1', text: '$ git apply patch-button-types.diff', level: 'info' },
      { id: 'r2', text: '正在执行 tsc --noEmit && vitest run button...', level: 'info' },
    ],
    terminalPassed: [
      { id: 'p1', text: '$ git apply patch-button-types.diff', level: 'info' },
      { id: 'p2', text: 'applied 1 hunk cleanly to src/button.tsx', level: 'info' },
      { id: 'p3', text: '$ pnpm run build', level: 'info' },
      { id: 'p4', text: 'tsc --noEmit passed (0 errors, 0.58s)', level: 'info' },
      { id: 'p5', text: '$ vitest run tests/button.test.tsx', level: 'info' },
      { id: 'p6', text: 'PASS 14/14 assertions in 312ms', level: 'info' },
    ],
    terminalDeclined: [
      { id: 'd1', text: '审批已拒绝：未修改 src/button.tsx。', level: 'warning' },
      { id: 'd2', text: '工作区保持干净，可修改策略后重新发起审批。', level: 'info' },
    ],
    testsInitial: [
      {
        id: 't1',
        title: 'TypeScript 严格类型构建',
        state: 'failed',
        durationMs: 642,
        details: 'TS2339: Property "children" does not exist on type "unknown" at src/button.tsx:49:25.',
      },
      { id: 't2', title: 'Button asChild 链接语义渲染', state: 'pending' },
      { id: 't3', title: 'loading 状态保留焦点与无障碍属性', state: 'pending' },
    ],
    testsPassed: [
      { id: 't1', title: 'TypeScript 严格类型构建', state: 'passed', durationMs: 580 },
      { id: 't2', title: 'Button asChild 链接语义渲染', state: 'passed', durationMs: 118 },
      { id: 't3', title: 'loading 状态保留焦点与无障碍属性', state: 'passed', durationMs: 194 },
    ],
  },
  {
    id: 'focus-contrast',
    title: '补齐焦点环对比度',
    branch: 'a11y/focus-ring-contrast',
    badge: 'WCAG AA',
    prompt: '深色主题下标准按钮的键盘焦点环与深底色对比度不足 3:1，请调整 token 并复测对比度。',
    assistantSummary:
      '对比度脚本显示深色主题 `--rw-focus` 在 `--rw-surface` 上的对比度为 `2.74:1`，低于 WCAG 2.2 非文本对比度要求 `3:1`。建议将深色 `--rw-focus` 提亮至高对比暖白琥珀色，并保持 `2px` 外偏移避免与粗边框粘连。',
    reasoningSteps: [
      '检查 `src/tokens.css` 深色主题块，计算 `--rw-focus` 与 `--rw-canvas` / `--rw-surface` 的 WCAG 亮度比。',
      '确保克制 / 标准 / 狂野三档均保留可见外偏移焦点环，不干扰鼠标悬停态。',
      '模拟 axe 键盘焦点检查与色盲可读性验证。',
    ],
    files: [
      {
        id: 'src',
        label: 'src',
        kind: 'folder',
        children: [
          { id: 'src/tokens.css', label: 'tokens.css', kind: 'file' },
          { id: 'src/styles.css', label: 'styles.css', kind: 'file' },
        ],
      },
      {
        id: 'tests',
        label: 'tests',
        kind: 'folder',
        children: [
          { id: 'tests/a11y-focus.spec.ts', label: 'a11y-focus.spec.ts', kind: 'file' },
        ],
      },
    ],
    defaultFileId: 'src/tokens.css',
    filePreviews: {
      'src/tokens.css': {
        path: 'src/tokens.css',
        note: '仅调整深色主题 `--rw-focus` 与 `--rw-key-focus-gap`，不改变浅色品牌色。',
        lines: '320 行 · 修改 +2 / -2',
        status: '待审批修改',
      },
      'src/styles.css': {
        path: 'src/styles.css',
        note: '使用 `--rw-focus` 渲染 :focus-visible 外框，无需改动规则。',
        lines: '980 行 · 只读参考',
        status: '未变更',
      },
      'tests/a11y-focus.spec.ts': {
        path: 'tests/a11y-focus.spec.ts',
        note: '验证浅色/深色主题下焦点环对比度 ≥ 3.0 且无裁剪。',
        lines: '64 行 · 无障碍断言',
        status: '待复测',
      },
    },
    toolNode: {
      id: 'contrast-audit',
      title: 'audit · focus-contrast',
      elapsedMs: 418,
      input: 'node scripts/check-contrast.mjs --theme dark --token --rw-focus',
      output: 'FAIL --rw-focus vs --rw-surface = 2.74:1 (required >= 3.0:1)',
    },
    confirmTitle: '批准更新深色焦点环 Token 并执行对比度复测？',
    confirmSummary: '仅更新 `src/tokens.css` 深色块中的 `--rw-focus` 与偏移量，不影响浅色视觉和组件 API。',
    confirmParams: 'files: ["src/tokens.css"]\ncommand: "pnpm run test:contrast && pnpm run test:a11y"\nrisk: "low (dark theme focus token)"',
    diffLabel: 'src/tokens.css',
    before: [
      '[data-rw-theme="dark"] {',
      '  --rw-focus: #b36b4c;',
      '  --rw-key-focus-gap: 1px;',
      '}',
    ].join('\n'),
    after: [
      '[data-rw-theme="dark"] {',
      '  --rw-focus: #ff9c6e;',
      '  --rw-key-focus-gap: 2px;',
      '}',
    ].join('\n'),
    terminalIdle: [
      { id: 'f0', text: '$ node scripts/check-contrast.mjs --theme dark', level: 'info' },
      { id: 'f1', text: 'FAIL --rw-focus vs --rw-surface = 2.74:1 (min 3.0:1)', level: 'error' },
      { id: 'f2', text: '等待人工确认后应用 Token 补丁。', level: 'warning' },
    ],
    terminalRunning: [
      { id: 'fr1', text: '$ git apply patch-focus-token.diff', level: 'info' },
      { id: 'fr2', text: '正在复测浅色/深色对比度矩阵...', level: 'info' },
    ],
    terminalPassed: [
      { id: 'fp1', text: '$ git apply patch-focus-token.diff', level: 'info' },
      { id: 'fp2', text: 'updated dark theme --rw-focus in src/tokens.css', level: 'info' },
      { id: 'fp3', text: '$ node scripts/check-contrast.mjs --theme dark', level: 'info' },
      { id: 'fp4', text: 'PASS --rw-focus vs --rw-surface = 7.42:1', level: 'info' },
      { id: 'fp5', text: '$ playwright test tests/a11y-focus.spec.ts', level: 'info' },
      { id: 'fp6', text: 'PASS 6/6 scenarios (light & dark × 3 wildness)', level: 'info' },
    ],
    terminalDeclined: [
      { id: 'fd1', text: '审批已拒绝：保留当前焦点环 Token，未写入 src/tokens.css。', level: 'warning' },
      { id: 'fd2', text: '可重置任务后再次发起审批。', level: 'info' },
    ],
    testsInitial: [
      {
        id: 'a1',
        title: '深色主题焦点环对比度 ≥ 3:1',
        state: 'failed',
        durationMs: 418,
        details: '当前比值为 2.74:1，需要提亮 --rw-focus 以满足 WCAG 2.2 AA 非文本对比度。',
      },
      { id: 'a2', title: '浅色主题焦点环回归检查', state: 'passed', durationMs: 120 },
      { id: 'a3', title: '三档手感焦点环不被外框裁剪', state: 'pending' },
    ],
    testsPassed: [
      { id: 'a1', title: '深色主题焦点环对比度 ≥ 3:1', state: 'passed', durationMs: 390 },
      { id: 'a2', title: '浅色主题焦点环回归检查', state: 'passed', durationMs: 112 },
      { id: 'a3', title: '三档手感焦点环不被外框裁剪', state: 'passed', durationMs: 245 },
    ],
  },
];

export function CodingAgentExample({ scheme, wildness }: ExampleThemeProps) {
  const graffiti = useSiteGraffiti();
  const spray = useSiteSpray();
  const [presetId, setPresetId] = useState<CodingTaskPreset['id']>('button-build');
  const preset = codingPresets.find((p) => p.id === presetId)!;
  const [selectedFileId, setSelectedFileId] = useState<string>(preset.defaultFileId);
  const [confirmState, setConfirmState] = useState<ConfirmationState>('pending');
  const [declineReason, setDeclineReason] = useState<string>('');
  const [rerunCount, setRerunCount] = useState(0);
  const [statusNote, setStatusNote] = useState('待审批：请检查工具输出与 Diff 后决定是否写入。');

  function switchPreset(nextId: CodingTaskPreset['id']) {
    const next = codingPresets.find((p) => p.id === nextId)!;
    setPresetId(nextId);
    setSelectedFileId(next.defaultFileId);
    setConfirmState('pending');
    setDeclineReason('');
    setRerunCount(0);
    setStatusNote('已切换工程任务，请审阅修改并审批。');
  }

  function handleDecision(approved: boolean, reason?: string) {
    if (approved) {
      setConfirmState('approved');
      setDeclineReason('');
      setStatusNote('已批准补丁：构建与测试全部通过。');
    } else {
      setConfirmState('declined');
      setDeclineReason(reason ?? '暂缓写入，需进一步核对影响范围。');
      setStatusNote('已拒绝本次修改，工作区未发生变更。');
    }
  }

  function resetTask() {
    setConfirmState('pending');
    setDeclineReason('');
    setStatusNote('任务已重置，等待重新审批。');
  }

  const filePreview = preset.filePreviews[selectedFileId] ?? preset.filePreviews[preset.defaultFileId];
  const terminalState: TerminalState =
    confirmState === 'approved' ? 'done' : confirmState === 'declined' ? 'idle' : 'failed';
  const terminalLines: readonly TerminalLine[] = useMemo(() => {
    const base =
      confirmState === 'approved'
        ? preset.terminalPassed
        : confirmState === 'declined'
          ? preset.terminalDeclined
          : preset.terminalIdle;
    if (rerunCount > 0 && confirmState === 'approved') {
      return [
        ...base,
        { id: `rerun-${rerunCount}`, text: `第 ${rerunCount} 次手动复测完成：全部断言通过。`, level: 'info' },
      ];
    }
    return base;
  }, [confirmState, preset, rerunCount]);

  const testResults = confirmState === 'approved' ? preset.testsPassed : preset.testsInitial;
  const toolNode: RunNode = {
    id: preset.toolNode.id,
    title: preset.toolNode.title,
    elapsedMs: preset.toolNode.elapsedMs,
    state: confirmState === 'approved' ? 'success' : confirmState === 'declined' ? 'cancelled' : 'error',
    input: <code>{preset.toolNode.input}</code>,
    output: (
      <code>
        {confirmState === 'approved'
          ? 'OK · patch verified with 0 errors and all tests passing.'
          : preset.toolNode.output}
      </code>
    ),
  };

  return (
    <Theme scheme={scheme} wildness={wildness} recipe="product" graffiti={graffiti} spray={spray} className="flagship-demo" data-example-id="coding-agent">
      <ExampleToolbar
        id="coding-agent"
        kicker="FLAGSHIP 01 / CODING AGENT"
        title="Coding Agent 审批工作台"
        description="将文件定位、推理说明、工具检查、人工确认、代码 Diff 与测试结果组织在一个可追溯的三栏工作台中。"
        extra={
          <Button variant="secondary" size="sm" onClick={resetTask}>
            重置当前任务
          </Button>
        }
      />

      <div className="flagship-status-strip" role="status">
        <span>当前分支：<code>{preset.branch}</code></span>
        <span>{statusNote}</span>
      </div>

      <div className="flagship-coding-grid">
        {/* Left: Presets + FileTree */}
        <aside className="flagship-panel flagship-coding-side" aria-label="任务与文件">
          <div className="flagship-panel-head">
            <h2>工程任务</h2>
            <span className="flagship-panel-meta">{codingPresets.length} 套预设</span>
          </div>
          <div className="flagship-preset-list">
            {codingPresets.map((item) => (
              <button
                key={item.id}
                type="button"
                className="flagship-preset-btn"
                aria-pressed={item.id === presetId}
                onClick={() => switchPreset(item.id)}
              >
                <span className="flagship-preset-title">{item.title}</span>
                <span className="flagship-preset-meta">
                  <code>{item.badge}</code>
                  <span>{item.id === presetId ? '当前' : '切换'}</span>
                </span>
              </button>
            ))}
          </div>

          <div className="flagship-divider" />

          <div className="flagship-panel-head">
            <h2>工作区文件</h2>
          </div>
          <FileTree
            key={preset.id}
            nodes={preset.files}
            defaultExpanded={['src', 'tests']}
            selectedId={selectedFileId}
            onSelect={(file) => setSelectedFileId(file.id)}
          />

          <div className="flagship-file-preview">
            <div className="flagship-file-preview-head">
              <code>{filePreview.path}</code>
              <span>{filePreview.status}</span>
            </div>
            <p>{filePreview.note}</p>
            <small>{filePreview.lines}</small>
          </div>
        </aside>

        {/* Center: Conversation, Reasoning, ToolInspector, Confirmation */}
        <section className="flagship-panel flagship-coding-center" aria-label="Agent 执行与审批">
          <div className="flagship-user-prompt">
            <span className="flagship-user-label">用户指令</span>
            <p>{preset.prompt}</p>
          </div>

          <AssistantTurn
            label="Wild Coding Agent"
            markdown={preset.assistantSummary}
          />

          <Reasoning
            label="排查与决策摘要"
            status={confirmState === 'declined' ? 'error' : 'complete'}
            defaultOpen
          >
            <ol className="flagship-reasoning-list">
              {preset.reasoningSteps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
          </Reasoning>

          <ToolInspector node={toolNode} />

          <Confirmation
            key={preset.id + ':' + confirmState}
            title={preset.confirmTitle}
            state={confirmState}
            allowReason
            declineReason={declineReason || undefined}
            approveLabel="批准并运行测试"
            declineLabel="拒绝修改"
            parameters={<pre className="flagship-code-snippet">{preset.confirmParams}</pre>}
            onDecision={handleDecision}
          >
            <p>{preset.confirmSummary}</p>
          </Confirmation>

          {confirmState !== 'pending' && (
            <div className="flagship-inline-actions">
              <Button variant="secondary" size="sm" onClick={resetTask}>
                {confirmState === 'declined' ? '重新发起审批' : '回到待审批状态'}
              </Button>
            </div>
          )}
        </section>

        {/* Right: DiffView, Terminal, TestResults */}
        <section className="flagship-panel flagship-coding-right" aria-label="变更对比与验证">
          <div className="flagship-scroll-box">
            <DiffView
              label={preset.diffLabel}
              kind="code"
              defaultMode="unified"
              before={preset.before}
              after={preset.after}
            />
          </div>

          <Terminal
            title="构建与测试终端"
            state={terminalState}
            lines={terminalLines}
          />

          <TestResults
            title="回归检查结果"
            compact
            results={testResults}
            onRerun={() => {
              if (confirmState === 'approved') {
                setRerunCount((c) => c + 1);
                setStatusNote(`已完成第 ${rerunCount + 1} 次复测：全部通过。`);
              } else {
                setStatusNote('尚未批准补丁，当前复测仍反映修复前状态。');
              }
            }}
            onFix={() => {
              setConfirmState('pending');
              setStatusNote('已将失败项交回审批卡片，请点击「批准并运行测试」应用补丁。');
            }}
          />
        </section>
      </div>
    </Theme>
  );
}

/* -------------------------------------------------------------------------- */
/* 2. 深度研究与稿件审阅台                                                      */
/* -------------------------------------------------------------------------- */

interface ArticleParagraph {
  id: string;
  heading: string;
  original: string;
  proposed: string;
  citationIds: readonly string[];
  rationale: string;
}

const editorialSources: readonly SourceItem[] = [
  {
    id: 'src-w3c',
    title: 'W3C WCAG 2.2 · Focus Not Obscured & Contrast',
    url: 'https://www.w3.org/TR/WCAG22/',
    publisher: 'W3C Recommendation',
    excerpt: '非文本界面组件与焦点指示器需维持至少 3:1 的亮度对比度，确保键盘用户在浅深色背景中均能快速定位。',
  },
  {
    id: 'src-react',
    title: 'React 19 · Actions, Refs & Zero-Runtime Styling',
    url: 'https://react.dev/blog',
    publisher: 'React Team',
    excerpt: '减少运行时 CSS-in-JS 注入可以降低首屏水合开销，使静态预渲染页面与交互工作台共享同一份设计变量。',
  },
  {
    id: 'src-internal',
    title: 'Wild UI 1.2 试点复盘（docs/adoption.md）',
    publisher: 'Wild UI 内部记录',
    excerpt: '四个真实项目分别验证了后台表格共存、防重复审批、与 Ant Design 同屏渲染及 Hugo 纯 CSS Tokens 接入。',
  },
];

const initialParagraphs: readonly ArticleParagraph[] = [
  {
    id: 'p1',
    heading: '一、为什么 Agent 产品需要可感知的控件边界',
    original:
      '许多 AI 应用为了追求简洁，把按钮、状态提示与审批区域做得过于平坦，结果用户在流式输出和工具调用切换时很难判断哪里能点、哪一步已经执行。',
    proposed:
      '在高频流式输出与工具调用并行的 Agent 界面里，过度扁平的视觉语言会削弱可操作性判断。清晰的物理边界与按压反馈，能让用户第一时间区分「可读摘要」与「待确认操作」。',
    citationIds: ['src-internal'],
    rationale: '将口语化描述收敛为更克制的编辑部表述，并明确指出「可读摘要」与「待确认操作」的边界问题。',
  },
  {
    id: 'p2',
    heading: '二、用纯 CSS 变量而不是运行时样式框架分层',
    original:
      '我们直接采用 CSS 变量，没有强行要求宿主装 Tailwind。这样不管是 React 后台还是 Hugo 静态博客都能用上一样的主题颜色和边框粗细。',
    proposed:
      '通过纯 CSS Custom Properties 输出语义令牌，组件库无需向宿主强制注入 Tailwind 或运行时样式引擎；同一套令牌既可驱动 React 交互工作台，也能以零 JS 方式服务于静态内容站点。',
    citationIds: ['src-react', 'src-internal'],
    rationale: '补足架构收益与零 JS 静态站点的对应关系，增强论证可信度。',
  },
  {
    id: 'p3',
    heading: '三、把可访问性视为默认工艺而非事后补丁',
    original:
      '焦点环和对比度在深色模式经常容易漏掉，所以我们在组件库里统一调好了偏移量和亮色焦点框，让键盘也能顺畅操作。',
    proposed:
      '深色模式下的键盘焦点指示器常因亮度不足而被背景吞没。依据 WCAG 2.2 对非文本对比度的要求，Wild UI 将焦点环对比度与外偏移距离纳入核心 Token，在三档手感中保持一致的键盘可达性。',
    citationIds: ['src-w3c'],
    rationale: '引用 W3C WCAG 2.2 标准，使「默认工艺」有明确的验收依据。',
  },
];

type ParagraphDecision = 'original' | 'accepted' | 'rejected' | 'edited';

export function ResearchEditorialExample({ scheme, wildness }: ExampleThemeProps) {
  const graffiti = useSiteGraffiti();
  const spray = useSiteSpray();
  const [texts, setTexts] = useState<Record<string, string>>(() =>
    Object.fromEntries(initialParagraphs.map((p) => [p.id, p.original])),
  );
  const [decisions, setDecisions] = useState<Record<string, ParagraphDecision>>(() =>
    Object.fromEntries(initialParagraphs.map((p) => [p.id, 'original'])),
  );
  const [selectedId, setSelectedId] = useState<string>('p1');
  const [rewriteOpen, setRewriteOpen] = useState<boolean>(true);
  const [editing, setEditing] = useState<boolean>(false);
  const [draftText, setDraftText] = useState<string>(initialParagraphs[0].original);
  const [highlightedSourceId, setHighlightedSourceId] = useState<string>('src-internal');
  const [notice, setNotice] = useState<string>('已选中第 1 段，可对比 AI 改写建议或直接手动微调。');

  const selected = initialParagraphs.find((p) => p.id === selectedId)!;
  const acceptedCount = Object.values(decisions).filter((d) => d === 'accepted' || d === 'edited').length;

  function selectParagraph(id: string) {
    setSelectedId(id);
    setEditing(false);
    setDraftText(texts[id]);
    const target = initialParagraphs.find((p) => p.id === id)!;
    if (target.citationIds[0]) setHighlightedSourceId(target.citationIds[0]);
    setNotice(`已切换至「${target.heading}」。`);
  }

  function acceptRewrite() {
    setTexts((prev) => ({ ...prev, [selectedId]: selected.proposed }));
    setDecisions((prev) => ({ ...prev, [selectedId]: 'accepted' }));
    setDraftText(selected.proposed);
    setEditing(false);
    setNotice(`已采纳「${selected.heading}」的 AI 改写。`);
  }

  function rejectRewrite() {
    setDecisions((prev) => ({ ...prev, [selectedId]: 'rejected' }));
    setNotice(`已拒绝「${selected.heading}」的 AI 改写，保留当前文稿。`);
  }

  function restoreOriginal() {
    setTexts((prev) => ({ ...prev, [selectedId]: selected.original }));
    setDecisions((prev) => ({ ...prev, [selectedId]: 'original' }));
    setDraftText(selected.original);
    setEditing(false);
    setNotice(`已恢复「${selected.heading}」的原始初稿。`);
  }

  function saveManualEdit() {
    const trimmed = draftText.trim();
    if (!trimmed) {
      setNotice('段落内容不能为空，已保留上一版文字。');
      return;
    }
    setTexts((prev) => ({ ...prev, [selectedId]: trimmed }));
    setDecisions((prev) => ({ ...prev, [selectedId]: 'edited' }));
    setEditing(false);
    setNotice(`已保存「${selected.heading}」的手动微调。`);
  }

  function resetArticle() {
    setTexts(Object.fromEntries(initialParagraphs.map((p) => [p.id, p.original])));
    setDecisions(Object.fromEntries(initialParagraphs.map((p) => [p.id, 'original'])));
    setSelectedId('p1');
    setDraftText(initialParagraphs[0].original);
    setEditing(false);
    setRewriteOpen(true);
    setHighlightedSourceId('src-internal');
    setNotice('已重置全部段落为原始初稿。');
  }

  const planSteps: PlanStep[] = initialParagraphs.map((p) => {
    const d = decisions[p.id];
    const state =
      d === 'accepted' || d === 'edited'
        ? 'done'
        : p.id === selectedId
          ? 'running'
          : d === 'rejected'
            ? 'skipped'
            : 'pending';
    return {
      id: p.id,
      title: p.heading.replace(/^[一二三]、/, ''),
      state,
      description:
        d === 'accepted'
          ? '已采纳 AI 改写'
          : d === 'edited'
            ? '已完成手动微调'
            : d === 'rejected'
              ? '已保留原文'
              : '等待审阅',
    };
  });

  const decisionLabel: Record<ParagraphDecision, { text: string; tone: 'neutral' | 'success' | 'warning' | 'info' }> = {
    original: { text: '初稿', tone: 'neutral' },
    accepted: { text: '已采纳改写', tone: 'success' },
    rejected: { text: '已拒绝改写', tone: 'warning' },
    edited: { text: '已手动微调', tone: 'info' },
  };

  return (
    <Theme scheme={scheme} wildness={wildness} recipe="product" graffiti={graffiti} spray={spray} className="flagship-demo" data-example-id="research-editorial">
      <ExampleToolbar
        id="research-editorial"
        kicker="FLAGSHIP 02 / RESEARCH & EDITORIAL"
        title="深度研究与稿件审阅台"
        description="纸面阅读质感配合结构化审阅工具：点击引用核对来源，逐段生成本地改写对比并决定采纳或手动微调。"
        extra={
          <Button variant="secondary" size="sm" onClick={resetArticle}>
            重置全部稿件
          </Button>
        }
      />

      <div className="flagship-editorial-grid">
        {/* Left: Plan + Sources */}
        <aside className="flagship-panel flagship-editorial-side" aria-label="审阅计划与来源">
          <Plan
            title="审稿进度"
            steps={planSteps}
            statusMessage={`已完成 ${acceptedCount} / ${initialParagraphs.length} 段修订`}
            renderActions={(step) => (
              <Button
                size="sm"
                variant={step.id === selectedId ? 'primary' : 'quiet'}
                onClick={() => selectParagraph(step.id)}
              >
                {step.id === selectedId ? '当前段落' : '定位'}
              </Button>
            )}
          />

          <div className="flagship-divider" />

          <Sources items={editorialSources} label="参考来源" defaultOpen />

          <div className="flagship-source-highlights" aria-label="来源核对卡片">
            {editorialSources.map((src, idx) => (
              <button
                key={src.id}
                type="button"
                className="flagship-source-pin"
                data-active={highlightedSourceId === src.id || undefined}
                onClick={() => setHighlightedSourceId(src.id)}
              >
                <span className="flagship-source-pin-index">[{idx + 1}]</span>
                <span>
                  <strong>{src.title}</strong>
                  <small>{src.publisher}</small>
                </span>
              </button>
            ))}
          </div>
        </aside>

        {/* Center: Paper canvas + paragraph actions + DiffView */}
        <section className="flagship-editorial-canvas" aria-label="文章审阅画布">
          <Card className="flagship-paper-card">
            <header className="flagship-paper-head">
              <p className="flagship-paper-kicker">ESSAY DRAFT · REV 2.1</p>
              <h2>为 Agent 应用构建克制而有触感的界面系统</h2>
              <div className="flagship-paper-meta">
                <Badge tone="neutral">约 420 字</Badge>
                <Badge tone={acceptedCount === initialParagraphs.length ? 'success' : 'info'}>
                  修订 {acceptedCount}/{initialParagraphs.length}
                </Badge>
                <span role="status" className="flagship-paper-notice">{notice}</span>
              </div>
            </header>

            <div className="flagship-article-body">
              {initialParagraphs.map((p) => {
                const isSelected = p.id === selectedId;
                const badge = decisionLabel[decisions[p.id]];
                return (
                  <article
                    key={p.id}
                    className="flagship-paragraph"
                    data-selected={isSelected || undefined}
                  >
                    <div className="flagship-paragraph-head">
                      <h3>{p.heading}</h3>
                      <div className="flagship-paragraph-meta">
                        <Badge tone={badge.tone}>{badge.text}</Badge>
                        <Button
                          size="sm"
                          variant={isSelected ? 'primary' : 'secondary'}
                          onClick={() => selectParagraph(p.id)}
                        >
                          {isSelected ? '审阅中' : '审阅此段'}
                        </Button>
                      </div>
                    </div>
                    <p className="flagship-paragraph-copy">
                      {texts[p.id]}{' '}
                      {p.citationIds.map((cid) => {
                        const srcIdx = editorialSources.findIndex((s) => s.id === cid);
                        const src = editorialSources[srcIdx];
                        if (!src) return null;
                        return (
                          <span
                            key={cid}
                            className="flagship-citation-wrap"
                            onClick={() => setHighlightedSourceId(cid)}
                          >
                            <InlineCitation
                              label={`[${srcIdx + 1}]`}
                              title={src.title}
                              publisher={src.publisher}
                              excerpt={src.excerpt}
                              url={src.url}
                            />
                          </span>
                        );
                      })}
                    </p>
                  </article>
                );
              })}
            </div>
          </Card>

          <Card className="flagship-rewrite-card">
            <div className="flagship-rewrite-head">
              <div>
                <p className="examples-hub-kicker">SELECTED PARAGRAPH</p>
                <h3>{selected.heading}</h3>
              </div>
              <div className="flagship-inline-actions">
                <Button
                  size="sm"
                  variant={rewriteOpen ? 'secondary' : 'primary'}
                  onClick={() => {
                    setRewriteOpen(true);
                    setEditing(false);
                    setNotice(`已生成「${selected.heading}」的本地 AI 改写对比。`);
                  }}
                >
                  {rewriteOpen ? '重新对比 AI 改写' : '触发 AI 改写建议'}
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    setEditing((open) => !open);
                    setDraftText(texts[selectedId]);
                  }}
                >
                  {editing ? '取消手动微调' : '手动微调'}
                </Button>
              </div>
            </div>

            {editing ? (
              <div className="flagship-editor-box">
                <label className="flagship-editor-label" htmlFor="editorial-manual-textarea">
                  直接编辑段落正文（保存后同步更新文稿与进度）
                </label>
                <Textarea
                  id="editorial-manual-textarea"
                  value={draftText}
                  autoSize
                  minRows={3}
                  onChange={(e) => setDraftText(e.target.value)}
                />
                <div className="flagship-editor-foot">
                  <small>当前 {draftText.length} 字符</small>
                  <div className="flagship-inline-actions">
                    <Button size="sm" variant="primary" onClick={saveManualEdit}>
                      保存修改
                    </Button>
                    <Button size="sm" variant="quiet" onClick={() => setEditing(false)}>
                      取消
                    </Button>
                  </div>
                </div>
              </div>
            ) : (
              rewriteOpen && (
                <>
                  <p className="flagship-rationale">改写说明：{selected.rationale}</p>
                  <div className="flagship-scroll-box">
                    <DiffView
                      label="局部改写对比"
                      kind="text"
                      defaultMode="split"
                      readOnly
                      before={texts[selectedId]}
                      after={selected.proposed}
                    />
                  </div>
                  <div className="flagship-inline-actions">
                    <Button size="sm" variant="primary" onClick={acceptRewrite}>
                      采纳改写
                    </Button>
                    <Button size="sm" variant="secondary" onClick={rejectRewrite}>
                      拒绝改写
                    </Button>
                    <Button size="sm" variant="quiet" onClick={restoreOriginal}>
                      恢复原文
                    </Button>
                  </div>
                </>
              )
            )}
          </Card>
        </section>
      </div>
    </Theme>
  );
}

/* -------------------------------------------------------------------------- */
/* 3. 模型路由与 Token 运营台                                                   */
/* -------------------------------------------------------------------------- */

type BudgetTier = 'tight' | 'standard' | 'peak';
type RouteStatus = 'active' | 'degraded' | 'paused';

interface RouteRow {
  id: string;
  name: string;
  provider: string;
  model: string;
  status: RouteStatus;
  requests: number;
  p95Ms: number;
  errorRate: number;
  costUsd: number;
  tokensK: number;
}

const budgetTiers: Record<BudgetTier, { label: string; limit: number; budgetUsd: number }> = {
  tight: { label: '紧张 60k', limit: 60000, budgetUsd: 18 },
  standard: { label: '标准 120k', limit: 120000, budgetUsd: 36 },
  peak: { label: '峰值 250k', limit: 250000, budgetUsd: 75 },
};

const routerModels = [
  {
    id: 'balanced',
    label: 'Wild-Router-Balanced（主备均衡）',
    policy: '日常对话走低延迟通道，代码审批与长文审阅自动升级到高推理模型。',
    latencyDelta: 0,
    costFactor: 1,
    highlightSpan: 'span-router',
  },
  {
    id: 'economy',
    label: 'Wild-Router-Economy（成本优先）',
    policy: '优先消耗轻量模型配额，预计降低 28% Token 支出，复杂推理允许回退。',
    latencyDelta: -110,
    costFactor: 0.72,
    highlightSpan: 'span-fast',
  },
  {
    id: 'quality',
    label: 'Wild-Router-Quality（质量优先）',
    policy: '全量启用高推理主通道与二次校验，延迟略增但错误率降至最低。',
    latencyDelta: 180,
    costFactor: 1.38,
    highlightSpan: 'span-verify',
  },
] as const;

const initialRoutes: readonly RouteRow[] = [
  {
    id: 'rt-code',
    name: 'coding-approval-primary',
    provider: 'Primary US',
    model: 'claude-sonnet-4',
    status: 'active',
    requests: 14820,
    p95Ms: 860,
    errorRate: 0.4,
    costUsd: 12.6,
    tokensK: 34200,
  },
  {
    id: 'rt-edit',
    name: 'editorial-rewrite-eu',
    provider: 'EU West',
    model: 'gpt-4.1',
    status: 'active',
    requests: 9310,
    p95Ms: 740,
    errorRate: 0.3,
    costUsd: 7.4,
    tokensK: 21600,
  },
  {
    id: 'rt-fallback',
    name: 'stream-fallback-ap',
    provider: 'AP East',
    model: 'gemini-2.5-flash',
    status: 'degraded',
    requests: 6420,
    p95Ms: 1420,
    errorRate: 2.8,
    costUsd: 2.9,
    tokensK: 14900,
  },
  {
    id: 'rt-batch',
    name: 'nightly-eval-batch',
    provider: 'Worker Pool',
    model: 'deepseek-r1',
    status: 'paused',
    requests: 2150,
    p95Ms: 1960,
    errorRate: 1.1,
    costUsd: 3.1,
    tokensK: 11800,
  },
  {
    id: 'rt-cite',
    name: 'citation-rerank',
    provider: 'Edge SG',
    model: 'bge-reranker-v2',
    status: 'active',
    requests: 19400,
    p95Ms: 190,
    errorRate: 0.1,
    costUsd: 1.2,
    tokensK: 6400,
  },
];

const routeStatusBadge: Record<RouteStatus, { label: string; tone: 'success' | 'warning' | 'neutral' }> = {
  active: { label: '运行中', tone: 'success' },
  degraded: { label: '降级', tone: 'warning' },
  paused: { label: '已暂停', tone: 'neutral' },
};

export function ModelOperationsExample({ scheme, wildness }: ExampleThemeProps) {
  const graffiti = useSiteGraffiti();
  const spray = useSiteSpray();
  const [tier, setTier] = useState<BudgetTier>('standard');
  const [activeModel, setActiveModel] = useState<string>('balanced');
  const [routes, setRoutes] = useState<readonly RouteRow[]>(initialRoutes);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | RouteStatus>('all');
  const [sort, setSort] = useState<DataTableSort>({ column: 'requests', direction: 'descending' });
  const [opMessage, setOpMessage] = useState('策略生效中：按实时配额自动分发请求。');

  const modelMeta = routerModels.find((m) => m.id === activeModel) ?? routerModels[0];
  const tierMeta = budgetTiers[tier];

  const liveMetrics = useMemo(() => {
    const running = routes.filter((r) => r.status !== 'paused');
    const totalReq = running.reduce((sum, r) => sum + r.requests, 0);
    const totalTokens = running.reduce((sum, r) => sum + r.tokensK, 0);
    const avgP95 = running.length
      ? Math.max(120, Math.round(running.reduce((sum, r) => sum + r.p95Ms, 0) / running.length + modelMeta.latencyDelta))
      : 0;
    const avgErr = running.length
      ? Number((running.reduce((sum, r) => sum + r.errorRate, 0) / running.length * (activeModel === 'quality' ? 0.65 : activeModel === 'economy' ? 1.2 : 1)).toFixed(2))
      : 0;
    const spend = Number((running.reduce((sum, r) => sum + r.costUsd, 0) * modelMeta.costFactor).toFixed(2));
    return { totalReq, totalTokens, avgP95, avgErr, spend };
  }, [routes, modelMeta, activeModel]);

  const filteredRoutes = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = routes.filter((r) => {
      if (statusFilter !== 'all' && r.status !== statusFilter) return false;
      if (!q) return true;
      return (
        r.name.toLowerCase().includes(q) ||
        r.model.toLowerCase().includes(q) ||
        r.provider.toLowerCase().includes(q)
      );
    });
    const dir = sort.direction === 'ascending' ? 1 : -1;
    return [...list].sort((a, b) => {
      const col = sort.column as keyof RouteRow;
      const av = a[col];
      const bv = b[col];
      if (typeof av === 'number' && typeof bv === 'number') return (av - bv) * dir;
      return String(av).localeCompare(String(bv)) * dir;
    });
  }, [routes, search, statusFilter, sort]);

  function updateRouteStatus(id: string, nextStatus: RouteStatus, label: string) {
    setRoutes((prev) =>
      prev.map((row) =>
        row.id === id
          ? {
              ...row,
              status: nextStatus,
              errorRate: nextStatus === 'active' && row.status === 'degraded' ? 0.4 : row.errorRate,
              p95Ms: nextStatus === 'active' && row.status === 'degraded' ? Math.max(420, row.p95Ms - 480) : row.p95Ms,
            }
          : row,
      ),
    );
    setOpMessage(label);
  }

  function resetOps() {
    setTier('standard');
    setActiveModel('balanced');
    setRoutes(initialRoutes);
    setSearch('');
    setStatusFilter('all');
    setSort({ column: 'requests', direction: 'descending' });
    setOpMessage('已重置运营台示例数据与默认路由策略。');
  }

  const traceSpans: TraceSpan[] = [
    {
      id: 'span-gateway',
      label: `api.gateway (${modelMeta.id})`,
      start: 0,
      duration: Math.max(380, 960 + modelMeta.latencyDelta),
      status: 'ok',
      details: <p>当前策略：{modelMeta.policy}</p>,
      children: [
        {
          id: 'span-router',
          label: 'policy.model-router',
          start: 28,
          duration: 64,
          status: activeModel === 'balanced' ? 'ok' : 'pending',
          details: <p>匹配预算档位「{tierMeta.label}」，根据任务类型选择主备通道。</p>,
        },
        {
          id: 'span-fast',
          label: 'llm.primary-stream',
          start: 96,
          duration: Math.max(220, 620 + modelMeta.latencyDelta),
          status: routes.some((r) => r.status === 'degraded') ? 'error' : 'ok',
          details: <p>AP East 降级通道出现瞬时抖动，已自动切换到 Primary US 主通道。</p>,
        },
        {
          id: 'span-verify',
          label: 'guard.citation-check',
          start: 680,
          duration: 190,
          status: activeModel === 'quality' ? 'ok' : 'pending',
          details: <p>校验引文编号与 Token 消耗账本，确认结果可落库审计。</p>,
        },
      ],
    },
  ];

  const columns: readonly DataTableColumn<RouteRow>[] = [
    {
      id: 'name',
      header: '路由通道',
      accessorKey: 'name',
      rowHeader: true,
      sortable: true,
      mobile: 'primary',
      cell: (row) => (
        <div className="flagship-route-cell">
          <strong>{row.name}</strong>
          <small>{row.provider}</small>
        </div>
      ),
    },
    {
      id: 'model',
      header: '模型',
      accessorKey: 'model',
      sortable: true,
      mobile: 'secondary',
      cell: (row) => <code>{row.model}</code>,
    },
    {
      id: 'status',
      header: '状态',
      accessorKey: 'status',
      sortable: true,
      mobile: 'primary',
      cell: (row) => {
        const meta = routeStatusBadge[row.status];
        return <Badge tone={meta.tone}>{meta.label}</Badge>;
      },
    },
    {
      id: 'requests',
      header: '请求数',
      accessorKey: 'requests',
      sortable: true,
      mobile: 'secondary',
      cell: (row) => row.requests.toLocaleString('en-US'),
    },
    {
      id: 'p95Ms',
      header: 'P95 延迟',
      accessorKey: 'p95Ms',
      sortable: true,
      mobile: 'secondary',
      cell: (row) => `${row.p95Ms} ms`,
    },
    {
      id: 'errorRate',
      header: '错误率',
      accessorKey: 'errorRate',
      sortable: true,
      mobile: 'hidden',
      cell: (row) => `${row.errorRate.toFixed(1)}%`,
    },
    {
      id: 'costUsd',
      header: '预估支出',
      accessorKey: 'costUsd',
      sortable: true,
      mobile: 'secondary',
      cell: (row) => `$${(row.costUsd * modelMeta.costFactor).toFixed(2)}`,
    },
    {
      id: 'actions',
      header: '操作',
      mobile: 'primary',
      cell: (row) => (
        <div className="flagship-table-actions">
          {row.status === 'paused' ? (
            <Button
              size="sm"
              variant="secondary"
              onClick={() => updateRouteStatus(row.id, 'active', `已恢复通道 ${row.name}。`)}
            >
              恢复
            </Button>
          ) : (
            <Button
              size="sm"
              variant="quiet"
              onClick={() => updateRouteStatus(row.id, 'paused', `已暂停通道 ${row.name}。`)}
            >
              暂停
            </Button>
          )}
          {row.status === 'degraded' && (
            <Button
              size="sm"
              variant="primary"
              onClick={() => updateRouteStatus(row.id, 'active', `已重试并恢复降级通道 ${row.name}。`)}
            >
              重试
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <Theme scheme={scheme} wildness={wildness} recipe="product" graffiti={graffiti} spray={spray} className="flagship-demo" data-example-id="model-operations">
      <ExampleToolbar
        id="model-operations"
        kicker="FLAGSHIP 03 / MODEL OPERATIONS"
        title="模型路由与 Token 运营台"
        description="结合指标卡、预算告警、路由切换、请求瀑布流与状态表格，直观演练高密度 AI 运营后台。"
        extra={
          <Button variant="secondary" size="sm" onClick={resetOps}>
            重置运营数据
          </Button>
        }
      />

      <section className="flagship-kpi-grid" aria-label="核心运营指标">
        <StatCard
          label="活跃请求数"
          value={liveMetrics.totalReq.toLocaleString('en-US')}
          change={activeModel === 'quality' ? 6.2 : 12.4}
          comparison="较昨日"
          trend={[28, 34, 31, 45, 42, 51, 56]}
        />
        <StatCard
          label="P95 延迟"
          value={`${liveMetrics.avgP95} ms`}
          change={activeModel === 'economy' ? -14.1 : activeModel === 'quality' ? 18.6 : -3.4}
          comparison="策略影响"
          trend={[920, 880, 910, 840, 800, 790, liveMetrics.avgP95]}
        />
        <StatCard
          label="平均错误率"
          value={`${liveMetrics.avgErr}%`}
          change={activeModel === 'quality' ? -0.4 : 0.2}
          comparison="24h"
          trend={[1.2, 1.1, 0.9, 1.4, 0.8, 0.7, liveMetrics.avgErr]}
        />
        <StatCard
          label="预估日支出"
          value={`$${liveMetrics.spend.toFixed(2)}`}
          change={activeModel === 'economy' ? -28 : activeModel === 'quality' ? 38 : 4.5}
          comparison="预算占比"
          trend={[18, 21, 19, 25, 22, 24, liveMetrics.spend]}
        />
      </section>

      <section className="flagship-panel flagship-budget-panel" aria-label="Token 预算档位">
        <div className="flagship-budget-head">
          <div>
            <h2>Token 预算水位</h2>
            <p className="flagship-panel-note">切换档位可立即验证 `TokenBudget` 在超额时的无障碍告警表现。</p>
          </div>
          <Segmented
            label="预算档位"
            value={tier}
            onValueChange={(value) => {
              const next = value as BudgetTier;
              setTier(next);
              setOpMessage(`已切换至预算档位「${budgetTiers[next].label}」。`);
            }}
            options={[
              { value: 'standard', label: '标准 120k' },
              { value: 'peak', label: '峰值 250k' },
              { value: 'tight', label: '紧张 60k' },
            ]}
          />
        </div>
        <TokenBudget
          tokens={liveMetrics.totalTokens}
          limit={tierMeta.limit}
          cost={liveMetrics.spend}
          budget={tierMeta.budgetUsd}
        />
      </section>

      <div className="flagship-ops-middle">
        <section className="flagship-panel" aria-label="主路由策略">
          <div className="flagship-panel-head">
            <h2>模型路由策略</h2>
            <Badge tone="info">{modelMeta.id}</Badge>
          </div>
          <ModelRouter
            models={routerModels.map(({ id, label, policy }) => ({ id, label, policy }))}
            value={activeModel}
            onChange={(id) => {
              setActiveModel(id);
              const meta = routerModels.find((m) => m.id === id);
              setOpMessage(`已切换主路由为 ${meta?.label ?? id}。`);
            }}
          />
          <p className="flagship-ops-status" role="status">{opMessage}</p>
        </section>

        <section className="flagship-panel" aria-label="请求耗时瀑布流">
          <div className="flagship-panel-head">
            <h2>单次请求 Trace</h2>
            <span className="flagship-panel-meta">点击条目展开详情</span>
          </div>
          <Trace label="模型路由调用链路" spans={traceSpans} unit="ms" />
        </section>
      </div>

      <section className="flagship-panel flagship-table-panel" aria-label="通道状态表格">
        <div className="flagship-table-tools">
          <Input
            type="search"
            aria-label="搜索路由通道"
            placeholder="按通道名、模型或区域筛选…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <Segmented
            label="按状态筛选"
            value={statusFilter}
            onValueChange={(value) => setStatusFilter(value as 'all' | RouteStatus)}
            options={[
              { value: 'all', label: '全部' },
              { value: 'active', label: '运行中' },
              { value: 'degraded', label: '降级' },
              { value: 'paused', label: '已暂停' },
            ]}
          />
        </div>

        <div className="flagship-scroll-box">
          <DataTable
            caption="模型路由通道与运行时健康状态"
            columns={columns}
            rows={filteredRoutes}
            getRowId={(row) => row.id}
            sort={sort}
            onSortChange={setSort}
            responsive="scroll"
            filtered={Boolean(search.trim()) || statusFilter !== 'all'}
            onClearFilters={() => {
              setSearch('');
              setStatusFilter('all');
            }}
          />
        </div>
      </section>
    </Theme>
  );
}

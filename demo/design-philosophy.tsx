import { useEffect, useState } from 'react';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  Segmented,
  Switch,
  Theme,
  type ColorScheme,
  type Wildness,
} from '../src';
import { ExamplePanel } from './docs-code';
import './design-philosophy.css';

export const designMeta = {
  title: '设计理念',
  summary:
    'Tactile Editorial × Classic Neo-Brutalism（Quaily Wild）：用清晰墨线、纯平纸面、硬偏移投影与物理回弹，取代泛滥的暗色霓虹模板。',
};

export const designToc = [
  { id: 'manifesto', title: '设计哲学与双色板' },
  { id: 'recipes', title: '配方与手感实时对照' },
  { id: 'motion-tactile', title: '触觉物理与非重排' },
  { id: 'engineering', title: '字排、间距与工程边界' },
  { id: 'research', title: '研究与参考资料库' },
] as const;

type RecipeChoice = 'product' | 'classic';

interface Swatch {
  hex: string;
  role: string;
  token: string;
  contrast: string;
}

const PRODUCT_LIGHT_SWATCHES: readonly Swatch[] = [
  { hex: '#FFFFFF', role: '画布 / 纸面 / 表面', token: '--rw-canvas / --rw-paper', contrast: '配 #111111 墨字 18.9:1' },
  { hex: '#F4F3EE', role: '侧栏 / 凹槽 / 只读底', token: '--rw-sidebar / --rw-recessed', contrast: '配 #111111 墨字 17.0:1' },
  { hex: '#111111', role: '主墨 / 描边 / 焦点 / 阴影', token: '--rw-ink / --rw-strong', contrast: '白底主文本 18.9:1' },
  { hex: '#FFD43B', role: '品牌黄主操作', token: '--rw-product-brand', contrast: '配 #111111 墨字 13.2:1' },
  { hex: '#FFF9DB', role: '浅黄选中洗底', token: '--rw-selection', contrast: '配 #111111 墨字 17.9:1' },
  { hex: '#4A4A4A', role: '次级说明文字', token: '--rw-muted', contrast: '白底辅文本 8.9:1' },
];

const PRODUCT_DARK_SWATCHES: readonly Swatch[] = [
  { hex: '#111111', role: '深色画布底', token: '--rw-canvas', contrast: '配 #F4F3EE 文字 17.0:1' },
  { hex: '#1A1A18', role: '深色阅读纸面', token: '--rw-paper', contrast: '配 #F4F3EE 文字 15.7:1' },
  { hex: '#262622', role: '深色凹槽 / 只读底', token: '--rw-recessed', contrast: '配 #F4F3EE 文字 13.7:1' },
  { hex: '#F4F3EE', role: '强边框 / 硬阴影墨线', token: '--rw-strong / --rw-frame', contrast: '深底边界清晰 > 13:1' },
  { hex: '#FFD43B', role: '品牌黄 / 深色焦点环', token: '--rw-product-brand / --rw-focus', contrast: '深底 13.2:1 / 墨字 13.2:1' },
  { hex: '#38300E', role: '深色选中洗底', token: '--rw-selection', contrast: '配 #FFF3BF 选中字 12.5:1' },
];

interface SpecReadout {
  radius: string;
  border: string;
  panelShadow: string;
  overlayShadow: string;
  travel: string;
  note: string;
}

const SPEC_MATRIX: Record<RecipeChoice, Record<Wildness, SpecReadout>> = {
  product: {
    restrained: {
      radius: '6px',
      border: '1px',
      panelShadow: 'none（平面规则线）',
      overlayShadow: '6px 6px 0 var(--rw-strong)',
      travel: '1px（克制轻按）',
      note: '圆角 6px、无中性唇边，适合长文阅读与低密度工具页。',
    },
    standard: {
      radius: '2px',
      border: '1px',
      panelShadow: 'none（1px 边界）',
      overlayShadow: '6px 6px 0 var(--rw-strong)',
      travel: '2px（标准行程）',
      note: '轻微 2px 圆角与 1px 1px 0 中性唇边，平衡利落感与密度。',
    },
    wild: {
      radius: '0px（方角）',
      border: '2px（墨线框）',
      panelShadow: '4px 4px 0（触控 3px 3px 0）',
      overlayShadow: '6px 6px 0（4px 顶部强调线）',
      travel: '3px 桌面 / 2px 触控',
      note: 'Quaily Wild 默认形态：直角纸面、硬偏移投影与清晰回弹。',
    },
  },
  classic: {
    restrained: {
      radius: '6px',
      border: '1px',
      panelShadow: '0 1px 2px 柔和纸影',
      overlayShadow: '继承基础浮层阴影',
      travel: '基础轻压（无硬唇边）',
      note: '暖纸朱砂克制档，弱化触觉厚度，适合写作与沉浸阅读。',
    },
    standard: {
      radius: '2px',
      border: '1px',
      panelShadow: 'inset 0 1px 0 + 0 2px 0 斜面',
      overlayShadow: '继承基础浮层阴影',
      travel: '标准斜面按压',
      note: '传统陶瓷斜面与 2px 纸张切角，是旧版应用的默认基线。',
    },
    wild: {
      radius: '4px',
      border: '2px（粗指针 1px）',
      panelShadow: '0 1px 0 柔和边（触控无）',
      overlayShadow: '0 3px 8px rgb(18 16 14 / 16%)',
      travel: '2px 桌面 / 1px 触控',
      note: '暖纸与朱砂主操作配 2px 硬底边，按键回弹带弹簧质感。',
    },
  },
};

const MOTION_ITEMS = [
  {
    tag: '行程解耦',
    title: '按压位移与静止投影独立',
    value: '3px / 2px · 2px / 1px',
    detail:
      'Product Wild 主操作沿 3px 桌面 / 2px 触控硬唇对角按下（普通键 1px 短唇）；Classic Wild 使用 2px 桌面 / 1px 触控垂直底边。面板静止阴影与按键行程互不绑定。',
  },
  {
    tag: '阻尼节奏',
    title: '快下慢弹，桌面与触控分档',
    value: '55ms ↓ · 240ms / 160ms ↑',
    detail:
      '按下 55ms 迅速到位；桌面释放采用 240ms 阻尼弹簧（k=340, c=15 采样曲线），触控端 160ms 无过冲收敛，取消触碰立即复原。',
  },
  {
    tag: '下拉与浮层',
    title: '短距收敛，焦点即时可用',
    value: '150ms / 90ms · 280ms',
    detail:
      'Themed Select 与 Combobox 进入 150ms（朝触发器 4px）、退出 90ms、箭头旋转 130ms；Dialog、Drawer、Sheet、Menu 与 Toast 在 Wild 档使用 280ms 弹簧落位。',
  },
  {
    tag: '非重排原则',
    title: '列表与导航绝不抖动邻居',
    value: '0px layout shift',
    detail:
      '导航项、表格行、文件树节点、菜单项与分段轨道在悬停或按下时只切换面色与内凹印记，严禁位移挤压相邻元素或引发页面重排。',
  },
  {
    tag: '无障碍降级',
    title: '无动效与高对比仍可辨识',
    value: 'Reduced Motion · Forced Colors',
    detail:
      'prefers-reduced-motion 保留内凹阴影、边框和底色等状态变化但去除位移；forced-colors 下通过描边与焦点轮廓（如 2px dotted Highlight）维持清晰反馈。',
  },
  {
    tag: '状态独立',
    title: '选中、聚焦、错误、禁用各司其职',
    value: 'No hue-only state',
    detail:
      '禁用键保持外形、不产生按压位移；持续选中只改变面色与标记栏，仅物理接触时下压；错误态保留危险色描边，不被焦点态覆盖。',
  },
] as const;

const SPACING_STEPS = [
  { step: '4px', token: '--site-space-1', usage: '焦点环外沿到邻近控件/裁切边缘的最小净空（--site-ring-clearance）' },
  { step: '8px', token: '--site-space-2', usage: '字段标签到控件（--site-label-gap）、同行独立按钮间距（--site-action-gap）' },
  { step: '12px', token: '--site-space-3', usage: '堆叠字段、搜索/编辑框到操作、折叠标题到内容（--site-field-gap）' },
  { step: '16px', token: '--site-space-4', usage: '独立控件组、示例区到状态对照（--site-group-gap）' },
  { step: '24px', token: '--site-space-6', usage: '主要内容分段之间的视觉呼吸间距（--site-section-gap）' },
] as const;

interface ResearchRef {
  id: string;
  category: string;
  title: string;
  links: ReadonlyArray<{ label: string; href: string }>;
  internalNote?: string;
  summary: string;
  takeaway: string;
}

const RESEARCH_REFS: readonly ResearchRef[] = [
  {
    id: 'base-ui',
    category: '无头原语与可访问性',
    title: 'Base UI (@base-ui/react)',
    links: [{ label: 'base-ui.com', href: 'https://base-ui.com/' }],
    summary:
      '为浮层、弹窗、组合框、菜单与 useRender 合成提供严谨的键盘导航、焦点管理与 ARIA 语义基础。',
    takeaway:
      '借鉴其无样式行为契约与原生元素语义，将视觉皮肤、触觉按压与双色板完全留在 Wild UI 的 CSS 变量层，避免绑定特定样式框架。',
  },
  {
    id: 'shadcn',
    category: '组件目录与 AI 模式',
    title: 'shadcn/ui & AI Elements',
    links: [
      { label: '官方组件目录', href: 'https://ui.shadcn.com/docs/components' },
      { label: '业务 Blocks', href: 'https://ui.shadcn.com/blocks' },
    ],
    summary:
      '参考其清晰的组件能力清单与面向 AI 协作场景的模块划分。依据 docs/shadcn-coverage.md（2026-12-11 本地交付台账），已完成 66 通用 + 21 AI Elements 覆盖。',
    takeaway:
      '借鉴目录结构、信息架构与 AI 交互原语（Tool、Reasoning、Plan、Checkpoint、Sources 等），但绝不复制其默认冷灰外观，保留陶瓷按键、凹槽轨道与硬墨线风格。',
  },
  {
    id: 'neo-brutalism',
    category: '编辑与印刷视觉',
    title: 'Classic Neo-Brutalism / Quaily Wild',
    links: [],
    internalNote: '内部设计规范 · DESIGN.md / Product recipe',
    summary:
      '从纸质出版、新闻纸凹槽与经典新粗野主义提炼出的官网默认配方：0px 方角、2px 纯墨描边、零模糊硬偏移投影（卡片 4px、浮层 6px）与克制的品牌黄强调。',
    takeaway:
      '借鉴高识别度的黑白墨线秩序与单一强调色纪律；舍弃过度张扬的撞色与无节制阴影，静态阅读面保持安静，仅让真实交互角色拥有按键深度。',
  },
  {
    id: 'mui-antd',
    category: '主题分层与渐进接入',
    title: 'Material UI & Ant Design',
    links: [
      { label: 'MUI Theming', href: 'https://mui.com/material-ui/customization/theming/' },
      { label: 'Ant Design Token', href: 'https://ant.design/docs/react/customize-theme/' },
    ],
    summary:
      '参考 docs/adoption.md 中的四个现有项目试点经验，学习成熟组件库如何在单页级接入中维持统一主题入口与可控覆盖范围。',
    takeaway:
      '借鉴统一 Theme 渲染边界与 CSS Token 分层机制（支持 React 与纯静态站点共用 tokens.css）；一期不照搬其庞大 API 表面积或默认设计语言。',
  },
  {
    id: 'wcag-engines',
    category: '无障碍与跨内核验收',
    title: 'WCAG 2.2 AA & 三内核验收方法',
    links: [{ label: 'W3C WCAG 2.2', href: 'https://www.w3.org/TR/WCAG22/' }],
    summary:
      '参照 docs/workspace-validation.md 建立自动化与人工复核结合的门槛：正文 ≥ 4.5:1、大字及非文本控件 ≥ 3:1、200%–400% 缩放无截断重排、触点尺寸与焦点可达。',
    takeaway:
      '通过 Chromium / Firefox / WebKit 三内核关键路径回归、减少动态效果与强制高对比度检查，确保触觉质感建立在可靠的可访问性与稳定性之上。',
  },
];

function SwatchGrid({ title, subtitle, swatches }: { title: string; subtitle: string; swatches: readonly Swatch[] }) {
  return (
    <div className="dp-palette-panel">
      <div className="dp-palette-head">
        <h3>{title}</h3>
        <span className="dp-mono-note">{subtitle}</span>
      </div>
      <div className="dp-swatch-grid">
        {swatches.map(swatch => (
          <div className="dp-swatch-item" key={swatch.hex + swatch.role}>
            <div
              className="dp-swatch-chip"
              style={{ backgroundColor: swatch.hex }}
              aria-hidden="true"
            />
            <div className="dp-swatch-meta">
              <code className="dp-swatch-hex">{swatch.hex}</code>
              <strong>{swatch.role}</strong>
              <span className="dp-swatch-token">{swatch.token}</span>
              <span className="dp-swatch-contrast">{swatch.contrast}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function DesignPhilosophyPage({ scheme, wildness }: { scheme: ColorScheme; wildness: Wildness }) {
  const [recipe, setRecipe] = useState<RecipeChoice>('product');
  const [localScheme, setLocalScheme] = useState<ColorScheme>(scheme);
  const [localWildness, setLocalWildness] = useState<Wildness>(wildness);
  const [sandboxInput, setSandboxInput] = useState('有棱角的 React 组件，按下有回弹。');
  const [sandboxChecked, setSandboxChecked] = useState(true);

  useEffect(() => {
    setLocalScheme(scheme);
  }, [scheme]);

  useEffect(() => {
    setLocalWildness(wildness);
  }, [wildness]);

  const isSynced = recipe === 'product' && localScheme === scheme && localWildness === wildness;
  const spec = SPEC_MATRIX[recipe][localWildness];
  const themePropsSnippet = [
    `<Theme`,
    recipe === 'product' ? `  recipe="product"` : null,
    `  scheme="${localScheme}"`,
    `  wildness="${localWildness}"`,
    `>`,
    `  <Card>`,
    `    <Button variant="primary">主操作按键</Button>`,
    `    <Button variant="secondary">次操作</Button>`,
    `    <Button variant="danger">危险操作</Button>`,
    `    <Input placeholder="凹槽输入框…" />`,
    `    <Switch label="启用物理回弹" checked={${sandboxChecked}} />`,
    `  </Card>`,
    `</Theme>`,
  ]
    .filter(Boolean)
    .join('\n');

  return (
    <div className="design-page">
      <header className="docs-intro">
        <p className="docs-kicker">DESIGN PHILOSOPHY / WILD UI</p>
        <h1>设计理念</h1>
        <p>
          <strong>Tactile Editorial × Classic Neo-Brutalism（Quaily Wild）</strong>——
          用纸面秩序、清晰墨线、硬偏移投影和可感知的物理按压回弹，构建真正适合工具、阅读与 AI 协作界面的 React 组件系统。
        </p>
      </header>

      <section id="manifesto" className="dp-section" aria-labelledby="dp-manifesto-title">
        <div className="dp-section-head">
          <h2 id="dp-manifesto-title">设计哲学与双色板</h2>
          <p>
            市面上的 AI 产品界面常陷入暗底霓虹、模糊发光与无节制卡片堆叠。Wild UI 反其道而行之：页面首先应该像它本身——一件趁手的工具、一篇安静的文章，或一张有明确边界的工作台。
          </p>
        </div>

        <div className="dp-manifesto-callouts">
          <div className="dp-callout">
            <span className="dp-callout-index">01</span>
            <h3>纸面秩序，而非发光面板</h3>
            <p>
              静态阅读面保持安静，仅在真实可交互的控件上出现按键深度与硬投影；线条只用来传达真实边界和状态，不靠装饰性竖条撑场面。
            </p>
          </div>
          <div className="dp-callout">
            <span className="dp-callout-index">02</span>
            <h3>单一强调色与明确墨线</h3>
            <p>
              明暗双色都以白纸/深炭纸为基底、新闻纸为凹槽、单一墨线勾勒结构，把高饱和强调色严格留给每块任务区域最核心的主操作。
            </p>
          </div>
          <div className="dp-callout">
            <span className="dp-callout-index">03</span>
            <h3>真实按键的物理反馈</h3>
            <p>
              按压行程与面板阴影彼此独立，释放带阻尼回弹；禁用、选中、聚焦与错误拥有互不混淆的静态线索，不依赖动画或单一色相。
            </p>
          </div>
        </div>

        <div className="dp-compare-grid">
          <article className="dp-recipe-card dp-recipe-classic">
            <div className="dp-recipe-tag">基础配方 · CLASSIC</div>
            <h3>Classic（暖纸朱砂）</h3>
            <p className="dp-recipe-lead">
              默认不传 <code>recipe</code> 时生效。温润纸感与陶瓷表面，适合工具站、阅读器与延续早期视觉基线的应用。
            </p>
            <ul className="dp-spec-list">
              <li><span>纸面与凹槽</span><code>#FAF7F0 / #E7E1D3（暗 #1D1C19）</code></li>
              <li><span>主操作强调</span><code>朱砂 #AF3422 / #E03E2D</code></li>
              <li><span>三档圆角</span><code>6px / 2px / 4px</code></li>
              <li><span>Wild 按键反馈</span><code>2px 底边（触控 1px）· 垂直下压</code></li>
            </ul>
            <div className="dp-mini-bars" aria-hidden="true">
              <span className="dp-mini-dot" style={{ backgroundColor: '#FAF7F0' }} />
              <span className="dp-mini-dot" style={{ backgroundColor: '#E7E1D3' }} />
              <span className="dp-mini-dot" style={{ backgroundColor: '#191816' }} />
              <span className="dp-mini-dot" style={{ backgroundColor: '#AF3422' }} />
            </div>
          </article>

          <article className="dp-recipe-card dp-recipe-product">
            <div className="dp-recipe-tag">官网默认 · PRODUCT</div>
            <h3>Product（Classic Neo-Brutalism / Quaily Wild）</h3>
            <p className="dp-recipe-lead">
              通过 <code>recipe="product"</code> 开启。纯白与新闻纸、纯黑墨线、零模糊硬偏移投影与醒目品牌黄。
            </p>
            <ul className="dp-spec-list">
              <li><span>纸面与凹槽</span><code>#FFFFFF / #F4F3EE（暗 #1A1A18）</code></li>
              <li><span>主操作强调</span><code>品牌黄 #FFD43B 配 #111111 墨字</code></li>
              <li><span>三档圆角</span><code>6px / 2px / 0px（方角）</code></li>
              <li><span>Wild 按键反馈</span><code>3px 3px 0 硬唇（触控 2px）</code></li>
            </ul>
            <div className="dp-mini-bars" aria-hidden="true">
              <span className="dp-mini-dot" style={{ backgroundColor: '#FFFFFF' }} />
              <span className="dp-mini-dot" style={{ backgroundColor: '#F4F3EE' }} />
              <span className="dp-mini-dot" style={{ backgroundColor: '#111111' }} />
              <span className="dp-mini-dot" style={{ backgroundColor: '#FFD43B' }} />
              <span className="dp-mini-dot" style={{ backgroundColor: '#FFF9DB' }} />
            </div>
          </article>
        </div>

        <div className="dp-palettes">
          <SwatchGrid
            title="Product Light · 浅色色板"
            subtitle="纯白纸面 · 新闻纸凹槽 · 墨线规则"
            swatches={PRODUCT_LIGHT_SWATCHES}
          />
          <SwatchGrid
            title="Product Dark · 深色色板"
            subtitle="炭黑画布 · 浅纸墨线 · 黄高亮焦点"
            swatches={PRODUCT_DARK_SWATCHES}
          />
        </div>
        <p className="dp-footnote">
          状态语义色独立于主品牌色，避免情绪混淆：浅色 danger <code>#9B1C1C</code> / success <code>#166534</code> / warning <code>#92400E</code> / info <code>#1E3A5F</code>；深色 <code>#FCA5A5</code> / <code>#86EFAC</code> / <code>#FCD34D</code> / <code>#93C5FD</code>。
        </p>
      </section>

      <section id="recipes" className="dp-section" aria-labelledby="dp-recipes-title">
        <div className="dp-section-head">
          <h2 id="dp-recipes-title">配方与手感实时对照</h2>
          <p>
            <code>Theme</code> 是纯渲染边界而非全局状态。下方沙盒使用独立的局部 <code>&lt;Theme&gt;</code> 实例，你可以自由组合配方、强度与深浅色，直接按压感受差异。
          </p>
        </div>

        <div className="dp-sandbox-controls" role="region" aria-label="局部主题控制">
          <div className="dp-control-group">
            <span className="dp-control-label">配方（recipe）</span>
            <Segmented
              label="切换配方"
              value={recipe}
              onValueChange={v => setRecipe(v as RecipeChoice)}
              options={[
                { value: 'product', label: 'Product' },
                { value: 'classic', label: 'Classic' },
              ]}
            />
          </div>

          <div className="dp-control-group">
            <span className="dp-control-label">强度（wildness）</span>
            <Segmented
              label="切换强度"
              value={localWildness}
              onValueChange={v => setLocalWildness(v as Wildness)}
              options={[
                { value: 'restrained', label: '克制' },
                { value: 'standard', label: '标准' },
                { value: 'wild', label: '狂野' },
              ]}
            />
          </div>

          <div className="dp-control-group dp-control-scheme">
            <span className="dp-control-label">明暗（scheme）</span>
            <Switch
              label={localScheme === 'dark' ? '深色模式' : '浅色模式'}
              checked={localScheme === 'dark'}
              onChange={e => setLocalScheme(e.currentTarget.checked ? 'dark' : 'light')}
            />
          </div>

          <div className="dp-sync-bar">
            <span className="dp-sync-note">
              {isSynced ? '当前与顶栏全局主题同步' : '正在局部预览独立配置（切换顶栏主题会同步明暗与强度）'}
            </span>
            {!isSynced && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setRecipe('product');
                  setLocalScheme(scheme);
                  setLocalWildness(wildness);
                }}
              >
                恢复默认对照
              </Button>
            )}
          </div>
        </div>

        <Theme
          recipe={recipe === 'product' ? 'product' : undefined}
          scheme={localScheme}
          wildness={localWildness}
          className="dp-sandbox-stage"
        >
          <div className="dp-sandbox-grid">
            <Card className="dp-sandbox-card">
              <CardHeader>
                <CardTitle as="h3">
                  {recipe === 'product' ? 'Product 配方预览' : 'Classic 配方预览'}
                </CardTitle>
                <CardDescription>
                  {localScheme === 'dark' ? 'Dark 深色' : 'Light 浅色'} · {localWildness} 强度 — 直接点击、Tab 聚焦或长按下方控件体验物理反馈。
                </CardDescription>
              </CardHeader>
              <CardContent className="dp-sandbox-body">
                <div className="dp-btn-row">
                  <Button variant="primary">主操作按键</Button>
                  <Button variant="secondary">次操作</Button>
                  <Button variant="danger">危险操作</Button>
                  <Button variant="secondary" disabled>已禁用</Button>
                </div>

                <div className="dp-field-row">
                  <label className="dp-sandbox-field">
                    <span>凹槽输入框（Input）</span>
                    <Input
                      value={sandboxInput}
                      onChange={e => setSandboxInput(e.currentTarget.value)}
                      placeholder="输入草稿内容…"
                    />
                  </label>
                  <Switch
                    label={sandboxChecked ? '开启物理回弹' : '已关闭示例开关'}
                    checked={sandboxChecked}
                    onChange={e => setSandboxChecked(e.currentTarget.checked)}
                  />
                </div>

                <div className="dp-badge-row" aria-label="状态徽标预览">
                  <Badge tone="info">Info 信息</Badge>
                  <Badge tone="success">Success 通过</Badge>
                  <Badge tone="warning">Warning 留意</Badge>
                  <Badge tone="danger">Danger 阻塞</Badge>
                </div>
              </CardContent>
            </Card>

            <div className="dp-readout" aria-live="polite">
              <div className="dp-readout-head">
                <strong>当前参数读数</strong>
                <code>
                  {recipe === 'product' ? 'recipe="product"' : 'Classic (default)'} · {localWildness}
                </code>
              </div>
              <dl className="dp-readout-list">
                <div>
                  <dt>圆角（--rw-radius）</dt>
                  <dd>{spec.radius}</dd>
                </div>
                <div>
                  <dt>边框厚度（--rw-border）</dt>
                  <dd>{spec.border}</dd>
                </div>
                <div>
                  <dt>面板阴影</dt>
                  <dd>{spec.panelShadow}</dd>
                </div>
                <div>
                  <dt>浮层阴影</dt>
                  <dd>{spec.overlayShadow}</dd>
                </div>
                <div>
                  <dt>按键行程</dt>
                  <dd>{spec.travel}</dd>
                </div>
              </dl>
              <p className="dp-readout-note">{spec.note}</p>
            </div>
          </div>
        </Theme>

        <div className="dp-snippet-wrap">
          <ExamplePanel
            title="当前沙盒对应的 JSX 写法"
            code={themePropsSnippet}
            regionLabel="局部 Theme 配置示例代码"
            lang="tsx"
          />
        </div>
      </section>

      <section id="motion-tactile" className="dp-section" aria-labelledby="dp-motion-title">
        <div className="dp-section-head">
          <h2 id="dp-motion-title">触觉物理与非重排</h2>
          <p>
            完整契约记录于 <code>DESIGN.md</code> 与 <code>MOTION.md</code>。所有动效服务于因果确认与空间连续性，绝不拖慢高频操作。
          </p>
        </div>

        <div className="dp-motion-grid">
          {MOTION_ITEMS.map(item => (
            <article className="dp-motion-card" key={item.title}>
              <div className="dp-motion-top">
                <span className="dp-motion-tag">{item.tag}</span>
                <code className="dp-motion-value">{item.value}</code>
              </div>
              <h3>{item.title}</h3>
              <p>{item.detail}</p>
            </article>
          ))}
        </div>

        <div className="dp-timing-strip" aria-label="关键动效时长速查">
          <div className="dp-timing-cell">
            <strong>55ms</strong>
            <span>按键下压</span>
          </div>
          <div className="dp-timing-cell">
            <strong>240ms</strong>
            <span>桌面阻尼回弹</span>
          </div>
          <div className="dp-timing-cell">
            <strong>160ms</strong>
            <span>触控无过冲回弹</span>
          </div>
          <div className="dp-timing-cell">
            <strong>150 / 90ms</strong>
            <span>下拉进入 / 退出</span>
          </div>
          <div className="dp-timing-cell">
            <strong>280ms</strong>
            <span>Wild 浮层落位</span>
          </div>
        </div>
      </section>

      <section id="engineering" className="dp-section" aria-labelledby="dp-eng-title">
        <div className="dp-section-head">
          <h2 id="dp-eng-title">字排、间距与工程边界</h2>
          <p>
            站级规范集中于 <code>docs/site-visual-spec.md</code>：保证中英文混排清晰、触控目标充足，同时维持零外部依赖绑定的轻量包边界。
          </p>
        </div>

        <div className="dp-eng-grid">
          <article className="dp-eng-card">
            <h3>CJK 友好字体栈（零网络字体）</h3>
            <p className="dp-eng-lead">默认不拉取任何外部 Web Font，优先命中本机系统高质量中文字体与等宽数字。</p>
            <div className="dp-font-samples">
              <div className="dp-font-sample">
                <span className="dp-font-role">Sans · 界面与正文</span>
                <p className="dp-sample-sans">有棱角的 React 组件，按下有回弹。0123456789</p>
                <code>"Noto Sans CJK SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", Inter, system-ui, sans-serif</code>
              </div>
              <div className="dp-font-sample">
                <span className="dp-font-role">Serif · 编辑式展示</span>
                <p className="dp-sample-serif">纸面秩序与墨线结构，让工具回归阅读质感。</p>
                <code>"Noto Serif CJK SC", "Source Han Serif SC", "Songti SC", Georgia, serif</code>
              </div>
              <div className="dp-font-sample">
                <span className="dp-font-role">Tabular Mono · 数据与代码</span>
                <p className="dp-sample-mono">0px · 2px · 4px 4px 0 · 240ms · 66 + 21</p>
                <code>"JetBrains Mono", ui-monospace, Consolas, monospace</code>
              </div>
            </div>
          </article>

          <article className="dp-eng-card">
            <h3>4 / 8 / 12 / 16 / 24px 间距阶梯</h3>
            <p className="dp-eng-lead">以 4px 为基准，用明确的角色间距取代随意微调，窄屏下按完整控件组换行。</p>
            <ul className="dp-spacing-list">
              {SPACING_STEPS.map(item => (
                <li key={item.step}>
                  <div className="dp-space-badge">
                    <span className="dp-space-bar" style={{ width: item.step }} aria-hidden="true" />
                    <code>{item.step}</code>
                  </div>
                  <div className="dp-space-desc">
                    <code>{item.token}</code>
                    <span>{item.usage}</span>
                  </div>
                </li>
              ))}
            </ul>
          </article>

          <article className="dp-eng-card dp-eng-wide">
            <h3>触控目标、焦点净空与工程边界</h3>
            <div className="dp-boundary-cols">
              <div className="dp-boundary-item">
                <strong>粗指针最小 44px 目标</strong>
                <p>
                  主操作与粗指针环境（含大屏平板）使用 <code>--site-hit: 2.75rem</code>（44px），不依赖屏幕宽度推断触控设备，输入文字 ≥ 16px 避免聚焦缩放。
                </p>
              </div>
              <div className="dp-boundary-item">
                <strong>焦点环外沿净空 ≥ 4px</strong>
                <p>
                  从实际焦点轮廓外沿（含线宽与偏移）到相邻控件或裁切容器边界至少预留 4px（<code>--site-ring-clearance</code>），滚动容器内不截断键盘焦点。
                </p>
              </div>
              <div className="dp-boundary-item">
                <strong>零 Tailwind 绑定与分层样式</strong>
                <p>
                  基础包不绑定 Tailwind；若宿主使用 Tailwind v4，可引入 <code>wild-ui/styles.layered.css</code> 控制层叠优先级；非 React 静态站点可直接消费 <code>wild-ui/tokens.css</code>。
                </p>
              </div>
            </div>
          </article>
        </div>
      </section>

      <section id="research" className="dp-section" aria-labelledby="dp-research-title">
        <div className="dp-section-head">
          <h2 id="dp-research-title">研究与参考资料库</h2>
          <p>
            Wild UI 不是闭门造车，也不是某一家组件库的换皮。以下资料构成核心技术参考、视觉谱系与验收标准。
          </p>
        </div>

        <div className="dp-research-grid">
          {RESEARCH_REFS.map(ref => (
            <article className="dp-research-card" data-research-card="" key={ref.id}>
              <div className="dp-research-meta">
                <span className="dp-research-cat">{ref.category}</span>
                {ref.internalNote && <span className="dp-research-internal">{ref.internalNote}</span>}
              </div>
              <h3>{ref.title}</h3>
              <p className="dp-research-summary">{ref.summary}</p>
              <div className="dp-research-takeaway">
                <strong>Wild UI 借鉴与取舍</strong>
                <p>{ref.takeaway}</p>
              </div>
              {ref.links.length > 0 && (
                <div className="dp-research-links">
                  {ref.links.map(link => (
                    <a
                      key={link.href}
                      href={link.href}
                      target="_blank"
                      rel="noreferrer"
                      className="dp-research-link"
                    >
                      {link.label}
                      <span aria-hidden="true">↗</span>
                    </a>
                  ))}
                </div>
              )}
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}

import { useEffect, useState } from 'react';
import { Button, Card, type ColorScheme, type Wildness } from '../src';
import { standaloneSource } from './live-reference-source';
import { saveSiteWildness } from './site-prefs';
import { agentScenes } from './agent-scenes';
import { flagshipExamples } from './showcase-data';
import './home-showcase.css';

export type DirectoryStats = { totalExports: number; componentCount: number; agentComponentCount: number };

export function standalone(source: string, scheme: ColorScheme = 'light', wildness: Wildness = 'wild') {
  return standaloneSource(source, 'Sample', scheme, wildness);
}

const wildnessLevels: readonly { value: Wildness; label: string }[] = [
  { value: 'restrained', label: '克制' },
  { value: 'standard', label: '标准' },
  { value: 'wild', label: '狂野' },
];

const demoPresets = [
  {
    id: 'build-fix',
    label: '修复构建报错',
    prompt: '帮我检查 Button 组件的构建报错，并准备一份最小修复。',
    target: 'button.tsx',
    toolNote: '检查 tsc 构建输出',
    diffSummary: 'DiffView 展示 2 处变更 · TestResults 通过',
    rejectedNote: '已拒绝写入 button.tsx，工作区保持不变。',
  },
  {
    id: 'focus-contrast',
    label: '检查焦点环对比度',
    prompt: '检查深色模式下按钮焦点环与底色的对比度是否达到 3:1。',
    target: 'tokens.css',
    toolNote: '运行 WCAG 对比度检查',
    diffSummary: 'DiffView 展示 2 处变更 · 对比度 7.4:1 通过',
    rejectedNote: '已拒绝修改 tokens.css，保留现有焦点色。',
  },
] as const;

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const input = document.createElement('textarea');
      input.value = text;
      input.setAttribute('readonly', '');
      input.style.position = 'fixed';
      input.style.opacity = '0';
      document.body.appendChild(input);
      input.select();
      const ok = document.execCommand('copy');
      input.remove();
      return ok;
    } catch {
      return false;
    }
  }
}

function CopyTrackButton({ value, ariaLabel }: { value: string; ariaLabel: string }) {
  const [state, setState] = useState<'idle' | 'copied' | 'failed'>('idle');
  useEffect(() => {
    if (state === 'idle') return;
    const timer = window.setTimeout(() => setState('idle'), 2200);
    return () => window.clearTimeout(timer);
  }, [state]);
  async function handleCopy() {
    const ok = await copyText(value);
    setState(ok ? 'copied' : 'failed');
  }
  return <Button type="button" size="sm" variant="secondary" aria-label={ariaLabel} onClick={handleCopy}>
    {state === 'copied' ? '已复制' : state === 'failed' ? '请手动复制' : '复制'}
  </Button>;
}

function MiniAgentDemo({ wildness }: { scheme: ColorScheme; wildness: Wildness }) {
  const [presetId, setPresetId] = useState<typeof demoPresets[number]['id']>('build-fix');
  const [step, setStep] = useState<0 | 1 | 2 | 3 | 4>(0);
  const preset = demoPresets.find(p => p.id === presetId) ?? demoPresets[0];

  const labels: Record<typeof step, string> = {
    0: '点击一个预设指令开始',
    1: 'Reasoning · 正在拆解任务',
    2: 'Tool + Confirmation · 等待人工审批',
    3: 'DiffView · 已批准并执行完成',
    4: 'Confirmation · 已拒绝本次变更',
  };

  useEffect(() => {
    if (step !== 1) return;
    const timer = window.setTimeout(() => setStep(2), 600);
    return () => window.clearTimeout(timer);
  }, [step]);

  function startPreset(id: typeof demoPresets[number]['id']) {
    setPresetId(id);
    setStep(1);
  }

  return <Card className="home-agent-demo" data-wildness={wildness}>
    <div className="home-agent-demo-head">
      <div className="home-agent-demo-meta">
        <span>AGENT PLAYGROUND / LOCAL DEMO</span>
        <div className="home-wildness-pills" role="group" aria-label="切换示例手感">
          {wildnessLevels.map(level => (
            <button
              key={level.value}
              type="button"
              className="home-wildness-pill"
              aria-pressed={wildness === level.value}
              onClick={() => saveSiteWildness(level.value)}
            >
              {level.label}
            </button>
          ))}
        </div>
      </div>
      <strong data-state={step === 2 ? 'awaiting' : step === 3 ? 'done' : step === 4 ? 'rejected' : 'idle'}>{labels[step]}</strong>
    </div>
    <div className="home-agent-demo-body">
      <p className="home-agent-message">{preset.prompt}</p>
      <ol className="home-agent-steps" aria-label="Agent 执行步骤">
        <li data-state={step >= 2 ? 'done' : step === 1 ? 'current' : 'idle'}><b>01</b><span>Reasoning</span><small>拆解任务与约束</small></li>
        <li data-state={step >= 3 ? 'done' : step === 2 ? 'current' : 'idle'}><b>02</b><span>Tool</span><small>{preset.toolNote}</small></li>
        <li data-state={step === 3 ? 'done' : step === 4 ? 'rejected' : step === 2 ? 'current' : 'idle'}><b>03</b><span>Confirmation</span><small>批准执行变更</small></li>
      </ol>
      {step === 2 && <div className="home-agent-approval">
        <span>准备修改 <code>{preset.target}</code></span>
        <div>
          <Button size="sm" onClick={() => setStep(3)}>批准执行</Button>
          <Button size="sm" variant="secondary" onClick={() => setStep(4)}>拒绝</Button>
        </div>
      </div>}
      {step === 3 && <div className="home-agent-result" role="status">
        <strong>✓ 已批准执行</strong>
        <span>{preset.diffSummary}</span>
      </div>}
      {step === 4 && <div className="home-agent-result home-agent-rejected" role="status">
        <strong>× 已拒绝变更</strong>
        <span>{preset.rejectedNote}</span>
        <Button size="sm" variant="secondary" onClick={() => setStep(2)}>重新审批</Button>
      </div>}
    </div>
    <div className="home-agent-demo-foot">
      <div className="home-agent-presets">
        {demoPresets.map(item => (
          <Button
            key={item.id}
            size="sm"
            variant={presetId === item.id && step !== 0 ? 'primary' : 'secondary'}
            onClick={() => startPreset(item.id)}
          >
            {item.label}
          </Button>
        ))}
      </div>
      <Button size="sm" variant="quiet" onClick={() => setStep(0)}>重置</Button>
    </div>
  </Card>;
}

export function HomeShowcase({ scheme = 'light', wildness = 'standard', stats }: { scheme?: ColorScheme; wildness?: Wildness; stats?: DirectoryStats } = {}) {
  return <div className="home-redesign">
    <section className="home-screen home-screen-hero" data-home-screen="hero">
      <div className="home-hero-copy">
        <p className="home-kicker">WILD UI 2.2 · AGENT APPLICATION UI</p>
        <h1>为 Agent 应用打造的<br />触觉 React UI。</h1>
        <p className="home-hero-lede">零 Tailwind 依赖，纯 CSS 变量与三档陶瓷回弹手感。覆盖流式对话、思考链、工具审批、多 Agent 编排与 Artifact 审阅。</p>
        <div className="home-install-tabs" role="group" aria-label="快速接入">
          <div className="home-install-tab">
            <div className="home-install-tab-head">
              <strong>开发者安装</strong>
              <CopyTrackButton value="npm i wild-ui" ariaLabel="复制 npm i wild-ui" />
            </div>
            <code>npm i wild-ui</code>
            <small>入口加载一次 <code>wild-ui/styles.css</code></small>
          </div>
          <div className="home-install-tab">
            <div className="home-install-tab-head">
              <strong>给 Coding Agent</strong>
              <CopyTrackButton value="https://ui.inkloom.im/llms.txt" ariaLabel="复制 llms.txt 地址" />
            </div>
            <code>https://ui.inkloom.im/llms.txt</code>
            <small><a href="/docs/for-agents">查看 Agent 接入指南 →</a></small>
          </div>
        </div>
        <div className="docs-cover-actions">
          <Button asChild><a href="/docs/agent">浏览 Agent UI →</a></Button>
          <Button variant="secondary" asChild><a href="/examples">查看示例与案例</a></Button>
        </div>
      </div>
      <MiniAgentDemo scheme={scheme} wildness={wildness}/>
    </section>

    <section className="home-screen home-differentiators" data-home-screen="differentiators" aria-labelledby="home-diff-title">
      <div className="home-section-heading">
        <div>
          <p className="home-kicker">WHY WILD UI</p>
          <h2 id="home-diff-title">让 Agent 界面有专业度，也有手感。</h2>
        </div>
        <div className="home-diff-links">
          <a href="/design">阅读设计理念与研究资料 →</a>
          <a href="/docs/for-agents">For Agents →</a>
        </div>
      </div>
      <div className="home-diff-grid">
        <Card><strong>{stats ? `${stats.agentComponentCount} 个 Agent 原生组件` : 'Agent 原生组件'}</strong><p>{stats ? `共 ${stats.componentCount} 个组件、${stats.totalExports} 项导出，覆盖规划、审批、Trace 与 Diff 审阅。` : '覆盖规划、审批、Trace 与 Diff 审阅，不把聊天框当成全部答案。'}</p></Card>
        <Card><strong>零 Tailwind，纯 CSS 变量</strong><p>通过 <code>data-rw-theme</code> 与 <code>data-rw-wildness</code> 切换风格，保持按钮、气泡和图表的一致反馈。</p></Card>
        <Card><strong>Agent-First 文档与 Skill</strong><p>提供 <code>/llms.txt</code>、<code>skills/wild-ui</code> 和组件页 Copy for Agent，减少 AI 自由发挥的样式漂移。</p></Card>
      </div>
    </section>

    <section className="home-screen home-scenes" data-home-screen="scenes" aria-labelledby="home-scenes-title">
      <div className="home-section-heading">
        <div>
          <p className="home-kicker">AGENT UI DIRECTORY</p>
          <h2 id="home-scenes-title">六张能力地图，帮你从任务反推组件。</h2>
        </div>
      </div>
      <div className="home-scene-grid" aria-label="Agent 能力场景">{agentScenes.map((scene, index) => <a key={scene.id} className="home-scene-card" data-agent-scene={scene.id} href={'/docs/agent#' + scene.id}><span className="home-scene-index">0{index + 1}</span><strong>{scene.title}</strong><p>{scene.body}</p><small>{scene.components.join(' · ')}</small><span className="home-scene-link">查看场景与组合配方 →</span></a>)}</div>
      <a className="home-basic-link" href="/docs/components">查看全部基础组件（表单、表格、浮层、移动端）→</a>
    </section>

    <section className="home-screen home-examples" data-home-screen="examples" aria-labelledby="home-examples-title">
      <div className="home-section-heading">
        <div>
          <p className="home-kicker">SELECTED EXAMPLES</p>
          <h2 id="home-examples-title">三个可直接打开的产品级方向。</h2>
        </div>
      </div>
      <div className="home-example-grid">{flagshipExamples.map(example => (
        <Card key={example.id} className="home-example-card">
          <div className="site-shot-frame">
            <div className="site-shot-bar" aria-hidden="true">
              <span className="site-shot-dots"><i /><i /><i /></span>
              <span className="site-shot-url">{example.browserLabel ?? example.href}</span>
            </div>
            <div className="site-shot-viewport">
              {example.screenshot && (
                <img
                  src={example.screenshot}
                  alt={example.screenshotAlt ?? example.title}
                  loading="lazy"
                  decoding="async"
                />
              )}
            </div>
          </div>
          <div className="home-example-body">
            <strong>{example.title}</strong>
            <p>{example.summary}</p>
            <small>{example.components.slice(0, 4).join(' · ')}</small>
            <Button variant="secondary" asChild><a href={example.href}>全屏体验 →</a></Button>
          </div>
        </Card>
      ))}</div>
      <a className="home-showcase-strip" href="/examples#showcase">
        <span>正在使用 Wild UI：Rex AI Tools · AIOS · AIOS Pro · Rex AI · CiyunArt</span>
        <strong>查看展示墙 →</strong>
      </a>
      <footer className="home-footer-links">
        <a href="/docs">文档</a>
        <a href="/design">设计理念</a>
        <a href="/docs/agent">Agent UI</a>
        <a href="/docs/for-agents">For Agents</a>
        <a href="/examples">示例与案例</a>
        <a href="/docs/archive">版本归档</a>
        <a href="https://github.com/inkloom-im/wild-ui">GitHub ↗</a>
      </footer>
    </section>
  </div>;
}

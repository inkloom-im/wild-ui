import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type DragEvent,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import {
  AnimatedNumber,
  Badge,
  Button,
  Card,
  Input,
  Kbd,
  Progress,
  Segmented,
  Switch,
  Theme,
  WildIcon,
  type ColorScheme,
  type ThemeRecipe,
  type Wildness,
} from '../src';
import {
  saveSiteGraffiti,
  saveSiteSpray,
  saveSiteTheme,
  saveSiteWildness,
  useSiteGraffiti,
  useSiteSpray,
} from './site-prefs';
import {
  ActionRays,
  animateFlipFromRect,
  HalftoneCorner,
  MarkerCircle,
  MarkerStrike,
  MarkerUnderline,
  PosterArt,
  SlapSticker,
  SPRAY_PALETTES,
  StencilDrips,
  SunMoonMorph,
  TapeCorner,
  useFlipIndicator,
} from './motion-lab-graffiti';
import './motion-lab.css';

type MotionLabProps = {
  scheme: ColorScheme;
  wildness: Wildness;
};

type AuthTab = 'signin' | 'signup' | 'apikey';
type TimeRange = '7d' | '30d' | '90d';
type PosterVariant = 'subway' | 'zine' | 'wildstyle' | 'stencil' | 'tape' | 'halftone';
type DropState = 'idle' | 'accept' | 'reject';
type DagStage = 'ready' | 'shipping' | 'done';

interface ChartDatum {
  label: string;
  value: number;
}

interface ChartDataset {
  total: number;
  delta: string;
  positive: boolean;
  subtitle: string;
  points: readonly ChartDatum[];
}

interface PosterItem {
  id: PosterVariant;
  code: string;
  title: string;
  subtitle: string;
  note: string;
}

interface UploadRow {
  id: string;
  name: string;
  ext: string;
  size: string;
  progress: number;
}

interface CmdItem {
  id: string;
  group: '置顶 / Pinned' | '快速动作 / Actions' | '涂鸦预设 / Graffiti';
  title: string;
  category: string;
  description: string;
  shortcut?: string;
  icon: 'search' | 'edit' | 'play' | 'check' | 'grid' | 'pin' | 'eye' | 'upload' | 'filter';
  keywords: string;
  action: 'jump-01' | 'jump-02' | 'jump-04' | 'jump-05' | 'jump-06' | 'open-spray' | 'toggle-graffiti' | 'toggle-theme' | 'toggle-motion';
}

const CHART_DATA: Record<TimeRange, ChartDataset> = {
  '7d': {
    total: 48290,
    delta: '+18.4%',
    positive: true,
    subtitle: '最近 7 天交互触发',
    points: [
      { label: '12/24', value: 5120 },
      { label: '12/25', value: 6480 },
      { label: '12/26', value: 5940 },
      { label: '12/27', value: 7820 },
      { label: '12/28', value: 9410 },
      { label: '12/29', value: 7180 },
      { label: '12/30', value: 6340 },
    ],
  },
  '30d': {
    total: 210660,
    delta: '+24.8%',
    positive: true,
    subtitle: '最近 30 天组件动效调用',
    points: [
      { label: '12/01', value: 12400 },
      { label: '12/04', value: 15800 },
      { label: '12/07', value: 14100 },
      { label: '12/10', value: 19600 },
      { label: '12/13', value: 22300 },
      { label: '12/16', value: 26800 },
      { label: '12/19', value: 21400 },
      { label: '12/22', value: 28900 },
      { label: '12/25', value: 25100 },
      { label: '12/30', value: 24260 },
    ],
  },
  '90d': {
    total: 618420,
    delta: '+41.2%',
    positive: true,
    subtitle: '最近 90 天审批与切换事件',
    points: [
      { label: '10/01', value: 42100 },
      { label: '10/15', value: 51400 },
      { label: '10/29', value: 48600 },
      { label: '11/12', value: 63900 },
      { label: '11/26', value: 74800 },
      { label: '12/10', value: 89200 },
      { label: '12/20', value: 82100 },
      { label: '12/30', value: 79400 },
    ],
  },
};

const POSTERS: readonly PosterItem[] = [
  {
    id: 'subway',
    code: 'PL-01',
    title: 'SUBWAY SIGNAGE',
    subtitle: '地铁导视网格 × 硬边框',
    note: '参考 NYC 地铁导视牌的纯平色块与高对比墨字结构，零圆角、零模糊阴影。',
  },
  {
    id: 'zine',
    code: 'PL-02',
    title: 'PUNK ZINE 94',
    subtitle: '独立影印小册 × 粗黑排印',
    note: '将影印机的黑白阶梯与街头粘贴感收束在卡片边缘，正文区保持高可读纸面。',
  },
  {
    id: 'wildstyle',
    code: 'PL-03',
    title: 'WILDSTYLE INK',
    subtitle: '狂野字形 × 动势斜线',
    note: '用可控的斜切块面和矢量喷点表达能量，交互落点依然严格遵守零重排契约。',
  },
  {
    id: 'stencil',
    code: 'PL-04',
    title: 'STENCIL DROP',
    subtitle: '模版喷漆 × 漆滴收边',
    note: '仅 2–4 滴矢量漆滴点缀标题底边，避免全屏脏纹理干扰企业级信息密度。',
  },
  {
    id: 'tape',
    code: 'PL-05',
    title: 'WHEATPASTE TAPE',
    subtitle: '胶带贴角 × 印刷套准码',
    note: '以斜纹胶带固定弹窗与海报角标，打开灯箱时通过原位 FLIP 保留空间来源。',
  },
  {
    id: 'halftone',
    code: 'PL-06',
    title: 'HALFTONE PRESS',
    subtitle: '半调网点 × 制图网格',
    note: '用 SVG 半调网点替代渐变发光，搭配 4px 硬偏移投影呈现真实印刷厚度。',
  },
];

const COMMANDS: readonly CmdItem[] = [
  {
    id: 'spray-menu',
    group: '置顶 / Pinned',
    title: '切换喷漆色板 →',
    category: 'Graffiti / Subpage',
    description: '进入二级色板列表，实时切换出租黄、地铁红、电青与酸绿四种街头强调色。',
    shortcut: '↵',
    icon: 'filter',
    keywords: 'spray palette color yellow red cyan lime 喷漆 色板 颜色',
    action: 'open-spray',
  },
  {
    id: 'toggle-graffiti',
    group: '置顶 / Pinned',
    title: '切换美式涂鸦装饰层',
    category: 'Layer / Toggle',
    description: '一键对比开启涂鸦贴纸/网点/漆滴 vs 纯粹狂野新粗野纸面。',
    shortcut: 'G',
    icon: 'pin',
    keywords: 'graffiti toggle layer 涂鸦 装饰 开关',
    action: 'toggle-graffiti',
  },
  {
    id: 'jump-01',
    group: '快速动作 / Actions',
    title: '前往 01 · 美式涂鸦设计方案库',
    category: 'Station / 01',
    description: '体验 Slap 贴纸、粗头马克笔、漆滴半调、动势放射线与手绘划改清单。',
    icon: 'grid',
    keywords: 'station 01 slap sticker marker graffiti 贴纸 方案库',
    action: 'jump-01',
  },
  {
    id: 'jump-02',
    group: '快速动作 / Actions',
    title: '前往 02 · 2D 滑轨与火漆盖章',
    category: 'Station / 02',
    description: '测试 wrap-safe FLIP 滑轨分段器、火漆信封启封与批量错峰盖章。',
    icon: 'check',
    keywords: 'flip rail wax seal stamp 滑轨 火漆 盖章',
    action: 'jump-02',
  },
  {
    id: 'jump-04',
    group: '快速动作 / Actions',
    title: '前往 04 · 制图纸十字准线图',
    category: 'Station / 04',
    description: '使用鼠标或方向键拖动反相墨色提示框与十字准线。',
    icon: 'play',
    keywords: 'chart crosshair echarts kpi 图表 准线',
    action: 'jump-04',
  },
  {
    id: 'jump-05',
    group: '快速动作 / Actions',
    title: '前往 05 · 原位灯箱与印章上传',
    category: 'Station / 05',
    description: '点击海报从原位置 FLIP 放大至灯箱，或拖拽文件验证 accept/reject 态。',
    icon: 'upload',
    keywords: 'gallery lightbox flip dropzone upload 画廊 灯箱 上传',
    action: 'jump-05',
  },
  {
    id: 'toggle-theme',
    group: '涂鸦预设 / Graffiti',
    title: '切换浅色纸面 / 暗色墨纸',
    category: 'Appearance / Theme',
    description: '同步更新站点 Theme 偏好并驱动 SunMoonMorph SVG 旋转变形。',
    icon: 'eye',
    keywords: 'theme dark light appearance 主题 浅色 暗色',
    action: 'toggle-theme',
  },
  {
    id: 'toggle-motion',
    group: '涂鸦预设 / Graffiti',
    title: '切换 Reduced Motion 模拟',
    category: 'Accessibility / Motion',
    description: '在局部 Theme 写入 data-rw-motion="none"，验证零位移下状态依然清晰可读。',
    icon: 'edit',
    keywords: 'reduced motion a11y 无障碍 减动效',
    action: 'toggle-motion',
  },
  {
    id: 'jump-06',
    group: '涂鸦预设 / Graffiti',
    title: '前往 06 · DAG、流式光标与 InkDock',
    category: 'Station / 06',
    description: '查看行进墨线连线、可重放流式输出与零回流底部工具栏。',
    icon: 'search',
    keywords: 'dag stream cursor dock 编排 流式 底部栏',
    action: 'jump-06',
  },
];

const STREAM_CHUNKS = [
  '## 审批就绪 · Wild Motion Check\n',
  '- [x] 0px 硬直角边框与 4px 墨色投影已锁定。\n',
  '- [x] 2D FLIP 滑轨测量完成，换行零拉丝。\n',
  '- [x] 涂鸦装饰层严格收敛于边缘，底纸对比度 ≥ 4.5:1。\n',
  '\n> 动作只服务状态确认：盖章、启封、跳转与上传回执。\n',
  'READY // 可以安全执行发布。',
];

const BATCH_ITEMS = [
  { id: 'b1', title: 'src/tokens.css · 核验喷漆对比度', meta: 'WCAG AA · 12.4:1' },
  { id: 'b2', title: 'demo/motion-lab.tsx · 挂载 6 站原型', meta: 'ZERO NEW DEPS' },
  { id: 'b3', title: 'MOTION.md · 静态审批角标门禁', meta: 'NO IDLE PULSE' },
];

const DOCK_TOOLS = [
  { id: 'cmd', label: '命令面板', target: 'station-03', icon: 'search' as const },
  { id: 'vocab', label: '涂鸦方案库', target: 'station-01', icon: 'pin' as const },
  { id: 'stamp', label: '火漆审批', target: 'station-02', icon: 'check' as const, badge: '3' },
  { id: 'chart', label: '准线图表', target: 'station-04', icon: 'play' as const },
  { id: 'gallery', label: 'FLIP 画廊', target: 'station-05', icon: 'grid' as const },
  { id: 'theme', label: '主题与 DAG', target: 'station-06', icon: 'eye' as const },
];

function scrollToStation(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

export function MotionLabPage({ scheme, wildness }: MotionLabProps) {
  /* Global lab controls */
  const [recipe, setRecipe] = useState<ThemeRecipe | undefined>('product');
  const graffiti = useSiteGraffiti();
  const spray = useSiteSpray();
  const [reducedMotion, setReducedMotion] = useState(false);

  /* Hero & Station 01 state */
  const [heroSlap, setHeroSlap] = useState(1);
  const [cardSlap, setCardSlap] = useState(1);
  const [markerWord, setMarkerWord] = useState<'reflow' | 'spring' | 'shadow'>('spring');
  const [dripCount, setDripCount] = useState<2 | 3 | 4>(3);
  const [rayBurst, setRayBurst] = useState(0);
  const [checks, setChecks] = useState<Record<string, boolean>>({
    c1: true,
    c2: false,
    c3: false,
  });

  /* Station 02 state */
  const [authTab, setAuthTab] = useState<AuthTab>('signin');
  const [railBurstKey, setRailBurstKey] = useState(0);
  const railRef = useRef<HTMLDivElement>(null);
  const { style: railStyle, ready: railReady } = useFlipIndicator(railRef, authTab, reducedMotion);
  const [sealed, setSealed] = useState(true);
  const [stampedIds, setStampedIds] = useState<string[]>([]);
  const [stampBurst, setStampBurst] = useState(0);
  const batchTimersRef = useRef<number[]>([]);

  /* Station 03 command palette state */
  const [cmdQuery, setCmdQuery] = useState('');
  const [cmdPage, setCmdPage] = useState<'root' | 'spray'>('root');
  const [cmdIndex, setCmdIndex] = useState(0);

  /* Station 04 chart state */
  const [range, setRange] = useState<TimeRange>('30d');
  const [activeChartIdx, setActiveChartIdx] = useState<number>(7);
  const chartSvgRef = useRef<SVGSVGElement>(null);

  /* Station 05 gallery & dropzone state */
  const [openPoster, setOpenPoster] = useState<PosterItem | null>(null);
  const [originRect, setOriginRect] = useState<DOMRect | null>(null);
  const posterButtonRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const lightboxRef = useRef<HTMLDivElement>(null);
  const lastFocusedPosterId = useRef<PosterVariant | null>(null);

  const [dropState, setDropState] = useState<DropState>('idle');
  const [dropNote, setDropNote] = useState('拖入 .pdf / .md / .png / .json 文件，或点击下方模拟按钮验证微状态。');
  const [uploads, setUploads] = useState<UploadRow[]>([
    { id: 'seed-1', name: 'wild-motion-spec.pdf', ext: 'PDF', size: '1.4 MB', progress: 100 },
  ]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const uploadTimersRef = useRef<number[]>([]);

  /* Station 06 DAG + streaming + dock state */
  const [dagStage, setDagStage] = useState<DagStage>('ready');
  const [dagBurst, setDagBurst] = useState(0);
  const dagTimerRef = useRef<number | null>(null);
  const [streamCount, setStreamCount] = useState<number>(STREAM_CHUNKS.length);
  const [streaming, setStreaming] = useState(false);
  const streamTimerRef = useRef<number | null>(null);
  const [hoveredDock, setHoveredDock] = useState<string | null>(null);

  const activeSprayMeta = SPRAY_PALETTES.find(p => p.id === spray) ?? SPRAY_PALETTES[0];

  /* Cleanup timers on unmount */
  useEffect(() => {
    return () => {
      batchTimersRef.current.forEach(window.clearTimeout);
      uploadTimersRef.current.forEach(window.clearInterval);
      if (dagTimerRef.current !== null) window.clearTimeout(dagTimerRef.current);
      if (streamTimerRef.current !== null) window.clearInterval(streamTimerRef.current);
    };
  }, []);

  /* Station 03 filtered items */
  const visibleCmdItems = useMemo(() => {
    const q = cmdQuery.trim().toLowerCase();
    if (cmdPage === 'spray') {
      return SPRAY_PALETTES.filter(p => !q || `${p.id} ${p.label} ${p.zh}`.toLowerCase().includes(q)).map(p => ({
        kind: 'spray' as const,
        id: p.id,
        group: '喷漆色板 / Spray Palettes',
        title: `${p.zh} (${p.label})`,
        category: spray === p.id ? '当前激活 / Active' : 'Spray / Accent',
        description: `将实验室全局喷漆强调色切换为 ${p.label}（亮色 ${p.swatch} / 暗色 ${p.darkAccent}）。`,
        shortcut: spray === p.id ? 'ON' : '↵',
        swatch: p.swatch,
      }));
    }
    return COMMANDS.filter(item => !q || `${item.title} ${item.category} ${item.keywords}`.toLowerCase().includes(q)).map(item => ({
      kind: 'cmd' as const,
      ...item,
    }));
  }, [cmdPage, cmdQuery, spray]);

  const safeCmdIndex = visibleCmdItems.length ? Math.min(cmdIndex, visibleCmdItems.length - 1) : 0;
  const activeCmd = visibleCmdItems[safeCmdIndex] ?? null;

  const groupedCmds = useMemo(() => {
    const groups = new Map<string, Array<{ item: (typeof visibleCmdItems)[number]; flatIndex: number }>>();
    visibleCmdItems.forEach((item, flatIndex) => {
      const list = groups.get(item.group) ?? [];
      list.push({ item, flatIndex });
      groups.set(item.group, list);
    });
    return [...groups.entries()];
  }, [visibleCmdItems]);

  function runCommand(entry: (typeof visibleCmdItems)[number]) {
    if (entry.kind === 'spray') {
      saveSiteSpray(entry.id);
      return;
    }
    switch (entry.action) {
      case 'open-spray':
        setCmdPage('spray');
        setCmdQuery('');
        setCmdIndex(0);
        break;
      case 'toggle-graffiti':
        saveSiteGraffiti(!graffiti);
        break;
      case 'toggle-theme':
        saveSiteTheme(scheme === 'dark' ? 'light' : 'dark');
        break;
      case 'toggle-motion':
        setReducedMotion(r => !r);
        break;
      case 'jump-01':
        scrollToStation('station-01');
        break;
      case 'jump-02':
        scrollToStation('station-02');
        break;
      case 'jump-04':
        scrollToStation('station-04');
        break;
      case 'jump-05':
        scrollToStation('station-05');
        break;
      case 'jump-06':
        scrollToStation('station-06');
        break;
    }
  }

  function handleCmdKeyDown(event: ReactKeyboardEvent<HTMLInputElement>) {
    if (event.nativeEvent.isComposing) return;
    if (event.key === 'ArrowDown' && visibleCmdItems.length) {
      event.preventDefault();
      setCmdIndex(i => (i + 1) % visibleCmdItems.length);
    } else if (event.key === 'ArrowUp' && visibleCmdItems.length) {
      event.preventDefault();
      setCmdIndex(i => (i - 1 + visibleCmdItems.length) % visibleCmdItems.length);
    } else if (event.key === 'Enter' && activeCmd) {
      event.preventDefault();
      runCommand(activeCmd);
    } else if (event.key === 'Backspace' && cmdQuery === '' && cmdPage === 'spray') {
      event.preventDefault();
      setCmdPage('root');
      setCmdIndex(0);
    } else if (event.key === 'Escape') {
      event.preventDefault();
      if (cmdPage === 'spray') {
        setCmdPage('root');
        setCmdQuery('');
        setCmdIndex(0);
      } else {
        setCmdQuery('');
        setCmdIndex(0);
      }
    }
  }

  /* Station 02 batch accept */
  function acceptAllBatch() {
    batchTimersRef.current.forEach(window.clearTimeout);
    batchTimersRef.current = [];
    if (reducedMotion) {
      setStampedIds(BATCH_ITEMS.map(i => i.id));
      setStampBurst(k => k + 1);
      return;
    }
    setStampedIds([]);
    BATCH_ITEMS.forEach((item, index) => {
      const delay = Math.min(index * 80, 320);
      const id = window.setTimeout(() => {
        setStampedIds(prev => (prev.includes(item.id) ? prev : [...prev, item.id]));
        if (index === BATCH_ITEMS.length - 1) setStampBurst(k => k + 1);
      }, delay);
      batchTimersRef.current.push(id);
    });
  }

  function resetBatch() {
    batchTimersRef.current.forEach(window.clearTimeout);
    batchTimersRef.current = [];
    setStampedIds([]);
  }

  /* Station 04 chart geometry */
  const dataset = CHART_DATA[range];
  const chartW = 640;
  const chartH = 220;
  const pad = { top: 28, right: 24, bottom: 32, left: 48 };
  const innerW = chartW - pad.left - pad.right;
  const innerH = chartH - pad.top - pad.bottom;
  const maxVal = Math.max(...dataset.points.map(p => p.value)) * 1.12;
  const minVal = Math.min(...dataset.points.map(p => p.value)) * 0.8;
  const peakIndex = dataset.points.reduce(
    (best, pt, idx, arr) => (pt.value > arr[best].value ? idx : best),
    0,
  );
  const clampedChartIdx = Math.min(activeChartIdx, dataset.points.length - 1);
  const coords = dataset.points.map((pt, i) => ({
    x: pad.left + (i / Math.max(1, dataset.points.length - 1)) * innerW,
    y: pad.top + innerH - ((pt.value - minVal) / Math.max(1, maxVal - minVal)) * innerH,
    ...pt,
  }));
  const linePath = coords.map((c, i) => `${i === 0 ? 'M' : 'L'}${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ');
  const areaPath = `${linePath} L${coords[coords.length - 1].x.toFixed(1)},${(pad.top + innerH).toFixed(1)} L${coords[0].x.toFixed(1)},${(pad.top + innerH).toFixed(1)} Z`;
  const activeCoord = coords[clampedChartIdx];
  const peakCoord = coords[peakIndex];

  function handleChartPointer(event: ReactPointerEvent<SVGSVGElement>) {
    const svg = chartSvgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const relX = ((event.clientX - rect.left) / Math.max(1, rect.width)) * chartW;
    let nearest = 0;
    let bestDist = Infinity;
    coords.forEach((c, i) => {
      const dist = Math.abs(c.x - relX);
      if (dist < bestDist) {
        bestDist = dist;
        nearest = i;
      }
    });
    setActiveChartIdx(nearest);
  }

  function handleChartKeyDown(event: ReactKeyboardEvent<SVGSVGElement>) {
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      setActiveChartIdx(i => Math.min(dataset.points.length - 1, i + 1));
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      setActiveChartIdx(i => Math.max(0, i - 1));
    }
  }

  /* Station 05 lightbox FLIP */
  function handleOpenPoster(item: PosterItem) {
    const btn = posterButtonRefs.current[item.id];
    lastFocusedPosterId.current = item.id;
    setOriginRect(btn ? btn.getBoundingClientRect() : null);
    setOpenPoster(item);
  }

  function handleClosePoster() {
    setOpenPoster(null);
    const id = lastFocusedPosterId.current;
    if (id) {
      window.setTimeout(() => posterButtonRefs.current[id]?.focus(), 0);
    }
  }

  useLayoutEffect(() => {
    if (!openPoster) return;
    animateFlipFromRect(lightboxRef.current, originRect, reducedMotion);
  }, [openPoster, originRect, reducedMotion]);

  useEffect(() => {
    if (!openPoster) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        handleClosePoster();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [openPoster]);

  /* Station 05 dropzone */
  const allowedExt = new Set(['pdf', 'md', 'png', 'jpg', 'jpeg', 'json']);

  function enqueueUpload(name: string, sizeLabel: string) {
    const ext = name.split('.').pop()?.toLowerCase() ?? '';
    if (!allowedExt.has(ext)) {
      setDropState('reject');
      setDropNote(`已拒绝 ${name}：仅允许 .pdf / .md / .png / .json 文件。`);
      return;
    }
    setDropState('accept');
    setDropNote(`已接收 ${name}，正在校验并加盖 VERIFIED 印章…`);
    const id = `up-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setUploads(prev => [{ id, name, ext: ext.toUpperCase(), size: sizeLabel, progress: reducedMotion ? 100 : 12 }, ...prev.slice(0, 4)]);
    if (reducedMotion) return;
    const timer = window.setInterval(() => {
      setUploads(prev => {
        let done = false;
        const next = prev.map(row => {
          if (row.id !== id) return row;
          const p = Math.min(100, row.progress + 22);
          if (p >= 100) done = true;
          return { ...row, progress: p };
        });
        if (done) {
          window.clearInterval(timer);
          setDropState('idle');
          setDropNote(`${name} 校验完成 · VERIFIED`);
        }
        return next;
      });
    }, 180);
    uploadTimersRef.current.push(timer);
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    const file = event.dataTransfer.files?.[0];
    if (!file) {
      setDropState('idle');
      return;
    }
    const size = file.size > 1024 * 1024 ? `${(file.size / (1024 * 1024)).toFixed(1)} MB` : `${Math.max(1, Math.round(file.size / 1024))} KB`;
    enqueueUpload(file.name, size);
  }

  /* Station 06 DAG & streaming */
  function approveDag() {
    if (dagStage !== 'ready') return;
    setDagStage('shipping');
    setDagBurst(k => k + 1);
    if (dagTimerRef.current !== null) window.clearTimeout(dagTimerRef.current);
    dagTimerRef.current = window.setTimeout(() => setDagStage('done'), reducedMotion ? 50 : 950);
  }

  function resetDag() {
    if (dagTimerRef.current !== null) window.clearTimeout(dagTimerRef.current);
    setDagStage('ready');
  }

  function replayStream() {
    if (streamTimerRef.current !== null) window.clearInterval(streamTimerRef.current);
    if (reducedMotion) {
      setStreamCount(STREAM_CHUNKS.length);
      setStreaming(false);
      return;
    }
    setStreamCount(1);
    setStreaming(true);
    let current = 1;
    streamTimerRef.current = window.setInterval(() => {
      current += 1;
      setStreamCount(current);
      if (current >= STREAM_CHUNKS.length) {
        if (streamTimerRef.current !== null) window.clearInterval(streamTimerRef.current);
        setStreaming(false);
      }
    }, 340);
  }

  return (
    <Theme
      recipe={recipe}
      scheme={scheme}
      wildness={wildness}
      graffiti={graffiti}
      spray={spray}
      data-rw-motion={reducedMotion ? 'none' : undefined}
      data-graffiti={graffiti ? 'on' : 'off'}
      data-spray={spray}
      data-motion-override={reducedMotion ? 'none' : 'normal'}
      className="motion-lab ml-page"
    >
      {/* Sticky Control Deck */}
      <header className="ml-deck" aria-label="实验室控制台">
        <div className="ml-deck-group">
          <Segmented
            label="视觉配方"
            value={recipe ?? 'classic'}
            options={[
              { value: 'product', label: 'Product Wild' },
              { value: 'classic', label: 'Classic Wild' },
            ]}
            onValueChange={val => setRecipe(val === 'product' ? 'product' : undefined)}
          />
          <Segmented
            label="狂野强度"
            value={wildness}
            options={[
              { value: 'restrained', label: '克制' },
              { value: 'standard', label: '标准' },
              { value: 'wild', label: '狂野' },
            ]}
            onValueChange={val => saveSiteWildness(val as Wildness)}
          />
        </div>

        <div className="ml-deck-group">
          <Button
            variant={graffiti ? 'primary' : 'secondary'}
            size="sm"
            aria-pressed={graffiti}
            onClick={() => saveSiteGraffiti(!graffiti)}
          >
            {graffiti ? 'ON 街头涂鸦' : 'OFF 纯粹狂野'}
          </Button>

          <div className="ml-spray-bar" role="group" aria-label="喷漆色板">
            {SPRAY_PALETTES.map(p => (
              <button
                key={p.id}
                type="button"
                className="ml-spray-btn"
                aria-pressed={spray === p.id}
                title={`${p.zh} (${p.label})`}
                onClick={() => saveSiteSpray(p.id)}
              >
                <span className="ml-spray-dot" style={{ background: p.swatch }} aria-hidden="true" />
                <span>{p.zh}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="ml-deck-group">
          <Switch
            label="Reduced Motion 模拟"
            checked={reducedMotion}
            onChange={e => setReducedMotion(e.currentTarget.checked)}
          />
          <button
            type="button"
            className="ml-theme-btn"
            aria-label={scheme === 'dark' ? '切换到浅色纸面' : '切换到暗色墨纸'}
            onClick={() => saveSiteTheme(scheme === 'dark' ? 'light' : 'dark')}
          >
            <SunMoonMorph dark={scheme === 'dark'} size={18} />
            <span>{scheme === 'dark' ? '暗色' : '浅色'}</span>
          </button>
          <a className="ml-back-link" href="/examples">← 示例与案例</a>
        </div>
      </header>

      {/* Hero */}
      <section className="ml-hero" aria-labelledby="ml-hero-title">
        <HalftoneCorner graffiti={graffiti} corner="top-right" />
        <div className="ml-hero-copy">
          <p className="ml-kicker">WILD × STREET GRAFFITI // MOTION LAB</p>
          <h1 id="ml-hero-title">
            物理回弹 ×{' '}
            <MarkerUnderline active={graffiti} graffiti={graffiti}>
              美式涂鸦实验室
            </MarkerUnderline>
          </h1>
          <p className="ml-manifesto">
            <strong>底纸可读、边缘涂鸦、动作爆发。</strong>
            零新增运行时依赖，全部采用原生 CSS、SVG 与 Web Animations API 实现。在保留 Wild UI 0px 直角硬投影与零重排契约的前提下，将纽约街头贴纸、粗头马克笔与印刷网点克制地落在边缘与反馈瞬间。
          </p>
          <div className="ml-hero-badges">
            <Badge tone="neutral">SPR: {activeSprayMeta.label.toUpperCase()}</Badge>
            <Badge tone={graffiti ? 'warning' : 'neutral'}>{graffiti ? 'GRAFFITI ON' : 'PURE WILD'}</Badge>
            <Badge tone={reducedMotion ? 'info' : 'success'}>
              {reducedMotion ? 'MOTION: REDUCED' : 'MOTION: SPRING'}
            </Badge>
          </div>
        </div>

        <button
          type="button"
          className="ml-hero-sticker-btn"
          onClick={() => setHeroSlap(k => k + 1)}
          aria-label="重新拍落英雄贴纸"
        >
          <SlapSticker
            tag="LAB // 01"
            title="WILD × GRAFFITI"
            subtitle="CLICK TO SLAP AGAIN"
            tilt={-3}
            slapKey={heroSlap}
            graffiti={graffiti}
          />
        </button>
        <StencilDrips graffiti={graffiti} count={4} />
      </section>

      {/* Station 01: 6 Street Graffiti Design Specimens */}
      <section id="station-01" className="ml-station" aria-labelledby="st1-title">
        <div className="ml-station-head">
          <div>
            <p className="ml-kicker">STATION 01 / GRAFFITI VOCABULARY</p>
            <h2 id="st1-title">美式涂鸦 6 大设计方案库（可点可切）</h2>
          </div>
          <p>切换顶栏「街头涂鸦」开关或更换 4 套喷漆色板，实时比对纯粹狂野与边缘涂鸦叠加态。</p>
        </div>

        <div className="ml-vocab-grid">
          {/* 1. Slap Sticker */}
          <Card className="ml-specimen-card">
            <div className="ml-specimen-head">
              <Badge tone="neutral">01</Badge>
              <h3>Slap Sticker 街头贴纸</h3>
            </div>
            <div className="ml-specimen-stage">
              <SlapSticker
                tag="HELLO // NYC"
                title="SLAP IT!"
                subtitle="SPRING + HARD SHADOW"
                tilt={2.5}
                slapKey={cardSlap}
                graffiti={graffiti}
              />
            </div>
            <Button variant="primary" size="sm" onClick={() => setCardSlap(k => k + 1)}>
              拍一张贴纸 SLAP!
            </Button>
          </Card>

          {/* 2. Fat-Cap Marker */}
          <Card className="ml-specimen-card">
            <div className="ml-specimen-head">
              <Badge tone="neutral">02</Badge>
              <h3>Fat-Cap Marker 马克笔</h3>
            </div>
            <div className="ml-specimen-stage ml-marker-demo">
              <p>
                保留{' '}
                <MarkerUnderline active={markerWord === 'reflow'} graffiti={graffiti}>
                  零重排
                </MarkerUnderline>
                {' · '}
                <MarkerCircle active={markerWord === 'spring'} graffiti={graffiti}>
                  物理回弹
                </MarkerCircle>
                {' · '}
                <MarkerUnderline active={markerWord === 'shadow'} graffiti={graffiti}>
                  硬投影
                </MarkerUnderline>
              </p>
            </div>
            <div className="ml-inline-btns">
              <Button size="xs" variant={markerWord === 'reflow' ? 'primary' : 'secondary'} onClick={() => setMarkerWord('reflow')}>零重排</Button>
              <Button size="xs" variant={markerWord === 'spring' ? 'primary' : 'secondary'} onClick={() => setMarkerWord('spring')}>物理回弹</Button>
              <Button size="xs" variant={markerWord === 'shadow' ? 'primary' : 'secondary'} onClick={() => setMarkerWord('shadow')}>硬投影</Button>
            </div>
          </Card>

          {/* 3. Stencil Drips & Halftone */}
          <Card className="ml-specimen-card ml-rel">
            <HalftoneCorner graffiti={graffiti} corner="top-right" />
            <div className="ml-specimen-head">
              <Badge tone="neutral">03</Badge>
              <h3>Stencil Drips &amp; Halftone</h3>
            </div>
            <div className="ml-specimen-stage">
              <div className="ml-stencil-box">
                <span>STENCIL // {dripCount} DROPS</span>
                <StencilDrips graffiti={graffiti} count={dripCount} />
              </div>
            </div>
            <div className="ml-inline-btns">
              {([2, 3, 4] as const).map(n => (
                <Button key={n} size="xs" variant={dripCount === n ? 'primary' : 'secondary'} onClick={() => setDripCount(n)}>
                  {n} 滴漆
                </Button>
              ))}
            </div>
          </Card>

          {/* 4. Action Rays */}
          <Card className="ml-specimen-card">
            <div className="ml-specimen-head">
              <Badge tone="neutral">04</Badge>
              <h3>Action Rays 动势放射线</h3>
            </div>
            <div className="ml-specimen-stage ml-rays-stage">
              <div className="ml-rel">
                <Button variant="primary" onClick={() => setRayBurst(k => k + 1)}>
                  触发放射墨线!
                </Button>
                <ActionRays burstKey={rayBurst} graffiti={graffiti} />
              </div>
            </div>
            <small className="ml-muted">已触发 {rayBurst} 次（340ms 收敛，零模糊）</small>
          </Card>

          {/* 5. Wheatpaste Tape & Reg Marks */}
          <Card className="ml-specimen-card ml-rel">
            <TapeCorner graffiti={graffiti} position="top-left" />
            <TapeCorner graffiti={graffiti} position="top-right" />
            <div className="ml-specimen-head">
              <Badge tone="neutral">05</Badge>
              <h3>Wheatpaste Tape &amp; 套准码</h3>
            </div>
            <div className="ml-specimen-stage ml-reg-stage">
              <span aria-hidden="true">+ REG 00-A</span>
              <strong>POSTER LOCKED</strong>
              <span aria-hidden="true">K:100 // 04 +</span>
            </div>
            <small className="ml-muted">胶带仅固定于角标，正文区域保持纯净纸面。</small>
          </Card>

          {/* 6. Marker Strike */}
          <Card className="ml-specimen-card">
            <div className="ml-specimen-head">
              <Badge tone="neutral">06</Badge>
              <h3>Marker Strike 手绘划改</h3>
            </div>
            <div className="ml-strike-list">
              {[
                { id: 'c1', text: '对齐硬投影 Token 阶梯' },
                { id: 'c2', text: '剔除全部毛玻璃 blur 滤镜' },
                { id: 'c3', text: '验证零重排导航与焦点环' },
              ].map(item => (
                <label key={item.id} className="ml-strike-item">
                  <input
                    type="checkbox"
                    checked={Boolean(checks[item.id])}
                    onChange={e => setChecks(prev => ({ ...prev, [item.id]: e.target.checked }))}
                  />
                  <MarkerStrike struck={Boolean(checks[item.id])} graffiti={graffiti}>
                    {item.text}
                  </MarkerStrike>
                </label>
              ))}
            </div>
          </Card>
        </div>
      </section>

      {/* Station 02: Physics + 2D FLIP Rail + Wax Seal & Batch Stamp */}
      <section id="station-02" className="ml-station" aria-labelledby="st2-title">
        <div className="ml-station-head">
          <div>
            <p className="ml-kicker">STATION 02 / FLIP RAIL &amp; WAX SEAL</p>
            <h2 id="st2-title">物理回弹 × 2D 滑轨连续性 + 火漆盖章</h2>
          </div>
          <p>灵感来源：Motion（滑轨切换）+ Wild UI 原生火漆信封与批量错峰盖章（80ms 步进，上限 320ms）。</p>
        </div>

        <div className="ml-grid-2">
          <Card className="ml-panel">
            <h3>Wrap-Safe 2D FLIP Rail</h3>
            <div ref={railRef} className="ml-rail" role="tablist" aria-label="账户模式切换">
              <span
                className="ml-rail-slider"
                aria-hidden="true"
                style={railReady ? railStyle : { opacity: 0 }}
              >
                {graffiti && (
                  <svg
                    className="ml-rail-drips"
                    viewBox="0 0 36 12"
                    aria-hidden="true"
                    focusable="false"
                  >
                    <path
                      d="M4 0 V6 A2.6 2.6 0 0 0 9.2 6 V0"
                      fill="var(--ml-spray)"
                      stroke="#111111"
                      strokeWidth="1.6"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M15.2 0 V8.2 A3 3 0 0 0 21.2 8.2 V0"
                      fill="var(--ml-spray)"
                      stroke="#111111"
                      strokeWidth="1.6"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M27 0 V4.6 A2.3 2.3 0 0 0 31.6 4.6 V0"
                      fill="var(--ml-spray)"
                      stroke="#111111"
                      strokeWidth="1.6"
                      strokeLinejoin="round"
                    />
                    <rect x="4.8" y="0" width="3.6" height="2.6" fill="var(--ml-spray)" />
                    <rect x="16" y="0" width="4.4" height="2.6" fill="var(--ml-spray)" />
                    <rect x="27.8" y="0" width="3" height="2.6" fill="var(--ml-spray)" />
                  </svg>
                )}
                {graffiti && railBurstKey > 0 && !reducedMotion && (
                  <svg
                    key={railBurstKey}
                    className="ml-rail-sparks"
                    viewBox="0 0 120 56"
                    preserveAspectRatio="none"
                    aria-hidden="true"
                    focusable="false"
                  >
                    <g stroke="var(--ml-ink)" strokeWidth="2.4" strokeLinecap="square">
                      <line x1="10" y1="8" x2="1" y2="1" />
                      <line x1="22" y1="5" x2="19" y2="-2" />
                      <line x1="98" y1="5" x2="102" y2="-2" />
                      <line x1="110" y1="10" x2="119" y2="2" />
                      <line x1="112" y1="46" x2="119" y2="53" />
                      <line x1="10" y1="47" x2="2" y2="54" />
                    </g>
                    <g fill="var(--ml-spray)" stroke="var(--ml-ink)" strokeWidth="1.4">
                      <circle cx="5" cy="24" r="2.6" />
                      <circle cx="115" cy="27" r="2.8" />
                      <circle cx="92" cy="52" r="2.2" />
                      <circle cx="28" cy="52" r="2.2" />
                    </g>
                  </svg>
                )}
              </span>
              {([
                { key: 'signin', idx: '01', label: '登录 Sign in' },
                { key: 'signup', idx: '02', label: '注册 Sign up' },
                { key: 'apikey', idx: '03', label: 'API Key' },
              ] as const).map(tab => {
                const isActive = authTab === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    data-flip-key={tab.key}
                    className="ml-rail-btn"
                    onClick={() => {
                      if (tab.key !== authTab) {
                        setAuthTab(tab.key);
                        if (graffiti && !reducedMotion) {
                          setRailBurstKey(k => k + 1);
                        }
                      }
                    }}
                  >
                    <span className="ml-rail-idx" aria-hidden="true">{tab.idx}</span>
                    <span className="ml-rail-label">
                      {tab.label}
                      {graffiti && isActive && (
                        <svg
                          key={`${tab.key}-${graffiti}`}
                          className="ml-rail-marker"
                          viewBox="0 0 100 10"
                          preserveAspectRatio="none"
                          aria-hidden="true"
                          focusable="false"
                        >
                          <path
                            className="ml-rail-marker-path"
                            pathLength={1}
                            d="M2 6 C26 3, 66 3, 98 6"
                          />
                        </svg>
                      )}
                    </span>
                  </button>
                );
              })}
              <span className="ml-rail-tag" aria-hidden="true">/// RAIL</span>
            </div>

            <div className="ml-auth-pane" key={authTab}>
              {authTab === 'signin' && (
                <>
                  <label className="ml-field">
                    <span>工作邮箱</span>
                    <Input type="email" placeholder="agent@inkloom.im" />
                  </label>
                  <label className="ml-field">
                    <span>密码</span>
                    <Input type="password" placeholder="••••••••" />
                  </label>
                  <Button variant="primary">物理按压登录</Button>
                </>
              )}
              {authTab === 'signup' && (
                <>
                  <label className="ml-field">
                    <span>团队名称</span>
                    <Input placeholder="Inkloom Studio" />
                  </label>
                  <label className="ml-field">
                    <span>管理员邮箱</span>
                    <Input type="email" placeholder="owner@inkloom.im" />
                  </label>
                  <label className="ml-field">
                    <span>设置口令</span>
                    <Input type="password" placeholder="至少 8 位" />
                  </label>
                  <Button variant="primary">创建工作区</Button>
                </>
              )}
              {authTab === 'apikey' && (
                <>
                  <label className="ml-field">
                    <span>只读 API Key</span>
                    <Input readOnly value="rw_live_9f83_graffiti_lab_2026" />
                  </label>
                  <p className="ml-muted">用于本地回放测试，不会发送到任何外部服务器。</p>
                  <Button variant="secondary">重新生成密钥</Button>
                </>
              )}
            </div>
          </Card>

          <Card className="ml-panel">
            <h3>火漆启封 &amp; 批量错峰盖章</h3>
            <button
              type="button"
              className="ml-envelope"
              data-sealed={sealed ? 'true' : 'false'}
              onClick={() => setSealed(s => !s)}
              aria-expanded={!sealed}
            >
              <span className="ml-envelope-title">
                {sealed ? '待审产物信封 · 点击启封火漆' : '已启封 · ARTIFACT UNSEALED'}
              </span>
              <span className="ml-seal" aria-hidden="true">
                {sealed ? 'SEAL' : 'OPEN'}
              </span>
            </button>

            <div className="ml-batch-list">
              {BATCH_ITEMS.map(item => {
                const done = stampedIds.includes(item.id);
                return (
                  <div key={item.id} className="ml-batch-row ml-rel">
                    <div>
                      <strong>{item.title}</strong>
                      <small>{item.meta}</small>
                    </div>
                    {done ? (
                      <span className="ml-stamp ml-chip-in">
                        APPROVED
                        <span className="ml-stamp-rays" aria-hidden="true" />
                      </span>
                    ) : (
                      <Badge tone="neutral">PENDING</Badge>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="ml-inline-btns ml-rel">
              <Button variant="primary" onClick={acceptAllBatch}>
                Batch Accept All（错峰盖章）
              </Button>
              <Button variant="secondary" onClick={resetBatch}>
                重置
              </Button>
              <ActionRays burstKey={stampBurst} graffiti={graffiti} />
            </div>
          </Card>
        </div>
      </section>

      {/* Station 03: Command Palette */}
      <section id="station-03" className="ml-station" aria-labelledby="st3-title">
        <div className="ml-station-head">
          <div>
            <p className="ml-kicker">STATION 03 / SPOTLIGHT COMMAND</p>
            <h2 id="st3-title">狂野命令面板（灵感：cmdk）</h2>
          </div>
          <p>零行错峰即时筛选、二级下钻（切换喷漆色板 →），支持方向键、Enter、Backspace 与 Esc 闭环。</p>
        </div>

        <Card className="ml-cmd">
          <div className="ml-cmd-bar">
            {cmdPage === 'spray' && (
              <Button
                size="xs"
                variant="secondary"
                onClick={() => {
                  setCmdPage('root');
                  setCmdQuery('');
                  setCmdIndex(0);
                }}
              >
                ← 返回
              </Button>
            )}
            <WildIcon name="search" size={18} />
            <Input
              aria-label="命令面板搜索"
              placeholder={cmdPage === 'spray' ? '筛选喷漆色板…' : '输入指令或关键词，例如 spray / 涂鸦 / chart…'}
              value={cmdQuery}
              onChange={e => {
                setCmdQuery(e.target.value);
                setCmdIndex(0);
              }}
              onKeyDown={handleCmdKeyDown}
            />
            <div className="ml-kbd-row" aria-hidden="true">
              <Kbd>↑↓</Kbd>
              <Kbd>↵</Kbd>
              {cmdPage === 'spray' ? <Kbd>Backspace</Kbd> : <Kbd>Esc</Kbd>}
            </div>
          </div>

          <div className="ml-cmd-grid">
            <div className="ml-cmd-list" role="listbox" aria-label="命令结果">
              {groupedCmds.length === 0 ? (
                <p className="ml-cmd-empty">未找到匹配指令，试试输入 <code>spray</code> 或 <code>涂鸦</code>。</p>
              ) : (
                groupedCmds.map(([group, rows]) => (
                  <div key={group} className="ml-cmd-group">
                    <div className="ml-cmd-group-title">{group}</div>
                    {rows.map(({ item, flatIndex }) => (
                      <button
                        key={item.id}
                        type="button"
                        role="option"
                        aria-selected={flatIndex === safeCmdIndex}
                        className="ml-cmd-item"
                        data-active={flatIndex === safeCmdIndex ? 'true' : 'false'}
                        onMouseEnter={() => setCmdIndex(flatIndex)}
                        onClick={() => runCommand(item)}
                      >
                        {item.kind === 'spray' ? (
                          <span className="ml-spray-dot" style={{ background: item.swatch }} aria-hidden="true" />
                        ) : (
                          <WildIcon name={item.icon} size={16} />
                        )}
                        <span className="ml-cmd-item-copy">
                          <strong>{item.title}</strong>
                          <small>{item.category}</small>
                        </span>
                        {item.shortcut && <Kbd>{item.shortcut}</Kbd>}
                      </button>
                    ))}
                  </div>
                ))
              )}
            </div>

            <aside className="ml-cmd-preview" aria-label="命令实时预览">
              {activeCmd ? (
                <>
                  <div className="ml-cmd-preview-head">
                    {activeCmd.kind === 'spray' ? (
                      <span className="ml-spray-chip-lg" style={{ background: activeCmd.swatch }} aria-hidden="true" />
                    ) : (
                      <span className="ml-cmd-preview-icon"><WildIcon name={activeCmd.icon} size={20} /></span>
                    )}
                    <div>
                      <p className="ml-kicker">{activeCmd.category}</p>
                      <h3>{activeCmd.title}</h3>
                    </div>
                  </div>
                  <p>{activeCmd.description}</p>
                  <div className="ml-kbd-row">
                    <Kbd>↵ 执行</Kbd>
                    {cmdPage === 'spray' && <Kbd>Backspace 返回</Kbd>}
                  </div>
                </>
              ) : (
                <p className="ml-muted">暂无可预览的指令。</p>
              )}
            </aside>
          </div>
        </Card>
      </section>

      {/* Station 04: Drafting Grid Crosshair Chart */}
      <section id="station-04" className="ml-station" aria-labelledby="st4-title">
        <div className="ml-station-head">
          <div>
            <p className="ml-kicker">STATION 04 / DRAFTING CHART</p>
            <h2 id="st4-title">制图纸十字准线图（灵感：ECharts）</h2>
          </div>
          <p>鼠标移动或聚焦图表后按 ← / →，十字准线与反相墨色提示框吸附至最近数据点。</p>
        </div>

        <Card className="ml-chart">
          <div className="ml-chart-head">
            <div>
              <p className="ml-kicker">{dataset.subtitle}</p>
              <div className="ml-chart-kpi">
                <strong>
                  <AnimatedNumber value={dataset.total} format={n => Math.round(n).toLocaleString()} />
                </strong>
                <MarkerCircle active={graffiti} graffiti={graffiti}>
                  <Badge tone={dataset.positive ? 'success' : 'danger'}>{dataset.delta}</Badge>
                </MarkerCircle>
              </div>
            </div>
            <Segmented
              label="时间范围"
              value={range}
              options={[
                { value: '7d', label: '7D' },
                { value: '30d', label: '30D' },
                { value: '90d', label: '90D' },
              ]}
              onValueChange={val => {
                setRange(val as TimeRange);
                setActiveChartIdx(0);
              }}
            />
          </div>

          <div className="ml-chart-wrap">
            <svg
              ref={chartSvgRef}
              className="ml-chart-svg"
              viewBox={`0 0 ${chartW} ${chartH}`}
              role="img"
              tabIndex={0}
              aria-label={`制图纸折线图，当前选中 ${activeCoord.label}，数值 ${activeCoord.value.toLocaleString()}`}
              onPointerMove={handleChartPointer}
              onKeyDown={handleChartKeyDown}
            >
              {/* Drafting grid */}
              {[0, 0.25, 0.5, 0.75, 1].map(ratio => {
                const y = pad.top + ratio * innerH;
                const val = Math.round(maxVal - ratio * (maxVal - minVal));
                return (
                  <g key={ratio}>
                    <line
                      x1={pad.left}
                      y1={y}
                      x2={chartW - pad.right}
                      y2={y}
                      className="ml-chart-gridline"
                    />
                    <text x={pad.left - 8} y={y + 4} textAnchor="end" className="ml-chart-axis">
                      {val >= 1000 ? `${Math.round(val / 1000)}k` : val}
                    </text>
                  </g>
                );
              })}

              {/* X labels */}
              {coords.map((c, i) => (
                <text key={c.label + i} x={c.x} y={chartH - 10} textAnchor="middle" className="ml-chart-axis">
                  {c.label}
                </text>
              ))}

              {/* Area & line */}
              <path d={areaPath} className="ml-chart-area" />
              <path d={linePath} className="ml-chart-line" fill="none" />

              {/* Vertical dashed crosshair */}
              <line
                x1={activeCoord.x}
                y1={pad.top}
                x2={activeCoord.x}
                y2={pad.top + innerH}
                className="ml-chart-crosshair"
              />

              {/* Nodes */}
              {coords.map((c, i) => (
                <rect
                  key={c.label}
                  x={c.x - (i === clampedChartIdx ? 5 : 3)}
                  y={c.y - (i === clampedChartIdx ? 5 : 3)}
                  width={i === clampedChartIdx ? 10 : 6}
                  height={i === clampedChartIdx ? 10 : 6}
                  className={i === clampedChartIdx ? 'ml-chart-dot-active' : 'ml-chart-dot'}
                />
              ))}
            </svg>

            {/* Inverted ink tooltip */}
            <div
              className="ml-chart-tip"
              style={{
                left: `${Math.min(78, Math.max(8, (activeCoord.x / chartW) * 100))}%`,
                top: `${Math.max(4, (activeCoord.y / chartH) * 100 - 16)}%`,
              }}
            >
              <span>{activeCoord.label}</span>
              <strong>{activeCoord.value.toLocaleString()}</strong>
            </div>

            {/* Peak tag */}
            {graffiti && (
              <span
                className="ml-peak-tag"
                style={
                  clampedChartIdx === peakIndex
                    ? {
                        left: `${(peakCoord.x / chartW) * 100}%`,
                        top: `calc(${(peakCoord.y / chartH) * 100}% + 18px)`,
                        transform: 'translate(-50%, 0)',
                      }
                    : {
                        left: `${(peakCoord.x / chartW) * 100}%`,
                        top: `${Math.max(0, (peakCoord.y / chartH) * 100 - 14)}%`,
                      }
                }
              >
                PEAK
              </span>
            )}
          </div>
        </Card>
      </section>

      {/* Station 05: FLIP Gallery Lightbox + Dropzone */}
      <section id="station-05" className="ml-station" aria-labelledby="st5-title">
        <div className="ml-station-head">
          <div>
            <p className="ml-kicker">STATION 05 / FLIP GALLERY &amp; DROPZONE</p>
            <h2 id="st5-title">原位 FLIP 画廊灯箱 + 印章拖拽上传</h2>
          </div>
          <p>灵感来源：Anime.js（原位 FLIP 放大）+ React Dropzone（接受/拒绝状态与行内校验进度）。</p>
        </div>

        <div className="ml-grid-2">
          <Card className="ml-panel">
            <h3>6 张街报接触印样（点击原位放大）</h3>
            <div className="ml-gallery">
              {POSTERS.map(item => (
                <button
                  key={item.id}
                  ref={el => {
                    posterButtonRefs.current[item.id] = el;
                  }}
                  type="button"
                  className="ml-gallery-tile"
                  onClick={() => handleOpenPoster(item)}
                >
                  <PosterArt variant={item.id} graffiti={graffiti} title={item.title} code={item.code} />
                  <span className="ml-tile-cap">
                    <strong>{item.code}</strong>
                    <small>{item.subtitle}</small>
                  </span>
                </button>
              ))}
            </div>
          </Card>

          <Card className="ml-panel">
            <h3>印章拖拽校验上传区</h3>
            <div
              className="ml-dropzone"
              data-drop-state={dropState}
              onDragOver={e => {
                e.preventDefault();
                setDropState('accept');
              }}
              onDragLeave={() => setDropState('idle')}
              onDrop={handleDrop}
            >
              <WildIcon name="upload" size={24} />
              <strong>将设计稿或规范文件拖入此处</strong>
              <small>{dropNote}</small>
              <div className="ml-inline-btns">
                <Button size="sm" variant="primary" onClick={() => enqueueUpload('spec.pdf', '2.1 MB')}>
                  模拟拖入 spec.pdf (通过)
                </Button>
                <Button size="sm" variant="secondary" onClick={() => enqueueUpload('payload.exe', '480 KB')}>
                  模拟拖入 payload.exe (拒绝)
                </Button>
                <Button size="sm" variant="quiet" onClick={() => fileInputRef.current?.click()}>
                  选择本地文件
                </Button>
              </div>
              <input
                ref={fileInputRef}
                type="file"
                hidden
                onChange={e => {
                  const file = e.target.files?.[0];
                  if (file) {
                    const size = file.size > 1024 * 1024 ? `${(file.size / (1024 * 1024)).toFixed(1)} MB` : `${Math.max(1, Math.round(file.size / 1024))} KB`;
                    enqueueUpload(file.name, size);
                  }
                  e.target.value = '';
                }}
              />
            </div>

            <div className="ml-upload-list" aria-live="polite">
              {uploads.map(row => (
                <div key={row.id} className="ml-upload-row">
                  <div className="ml-upload-meta">
                    <Badge tone="neutral">{row.ext}</Badge>
                    <strong>{row.name}</strong>
                    <span className="ml-mono">{row.size}</span>
                    {row.progress >= 100 && <span className="ml-stamp">VERIFIED</span>}
                  </div>
                  <Progress label={row.name} value={row.progress} />
                </div>
              ))}
            </div>
          </Card>
        </div>
      </section>

      {/* Station 06: Marching Ink DAG + Streaming Cursor + Theme Specimen + InkDock */}
      <section id="station-06" className="ml-station" aria-labelledby="st6-title">
        <div className="ml-station-head">
          <div>
            <p className="ml-kicker">STATION 06 / DAG, STREAM &amp; INKDOCK</p>
            <h2 id="st6-title">行进墨线 DAG + 活光标流式输出 + 迷你主题卡 + InkDock</h2>
          </div>
          <p>灵感来源：Magic UI（连线流、Dock）+ React Toggle Dark Mode（Sun/Moon SVG 变形与双模式预览卡）。</p>
        </div>

        <div className="ml-grid-2">
          {/* DAG */}
          <Card className="ml-panel ml-dag-panel">
            <div className="ml-panel-head">
              <h3>4 节点审批流水线 DAG</h3>
              <div className="ml-inline-btns">
                <Button size="sm" variant="primary" disabled={dagStage !== 'ready'} onClick={approveDag}>
                  盖章放行
                </Button>
                <Button size="sm" variant="secondary" onClick={resetDag}>
                  重置
                </Button>
              </div>
            </div>

            <div className="ml-dag ml-rel">
              <div className="ml-dag-node" data-node-state="done">
                <Badge tone="success">DONE</Badge>
                <strong>Scout</strong>
              </div>
              <svg className="ml-dag-edge" viewBox="0 0 40 16" data-edge-state="done" aria-hidden="true">
                <line x1="0" y1="8" x2="36" y2="8" />
                <polygon points="32,3 40,8 32,13" />
              </svg>
              <div className="ml-dag-node" data-node-state="done">
                <Badge tone="success">DONE</Badge>
                <strong>Design</strong>
              </div>
              <svg className="ml-dag-edge" viewBox="0 0 40 16" data-edge-state={dagStage === 'ready' ? 'running' : 'done'} aria-hidden="true">
                <line x1="0" y1="8" x2="36" y2="8" />
                <polygon points="32,3 40,8 32,13" />
              </svg>
              <div className="ml-dag-node" data-node-state={dagStage === 'ready' ? 'gate' : 'done'}>
                {/* Static approval badge — zero idle pulse per MOTION.md */}
                <Badge tone={dagStage === 'ready' ? 'warning' : 'success'}>
                  {dagStage === 'ready' ? 'GATE' : 'STAMPED'}
                </Badge>
                <strong>Approval</strong>
              </div>
              <svg className="ml-dag-edge" viewBox="0 0 40 16" data-edge-state={dagStage === 'shipping' ? 'running' : dagStage === 'done' ? 'done' : 'idle'} aria-hidden="true">
                <line x1="0" y1="8" x2="36" y2="8" />
                <polygon points="32,3 40,8 32,13" />
              </svg>
              <div className="ml-dag-node" data-node-state={dagStage === 'done' ? 'done' : dagStage === 'shipping' ? 'running' : 'idle'}>
                <Badge tone={dagStage === 'done' ? 'success' : dagStage === 'shipping' ? 'info' : 'neutral'}>
                  {dagStage === 'done' ? 'LIVE' : dagStage === 'shipping' ? 'RUN' : 'WAIT'}
                </Badge>
                <strong>Ship</strong>
              </div>
              <ActionRays burstKey={dagBurst} graffiti={graffiti} />
            </div>
          </Card>

          {/* Streaming Markdown */}
          <Card className="ml-panel">
            <div className="ml-panel-head">
              <h3>活光标流式输出</h3>
              <Button size="sm" variant="secondary" onClick={replayStream}>
                {streaming ? '重播流式输出' : '重放流式输出'}
              </Button>
            </div>
            <div className="ml-stream" role="log" aria-live="polite">
              <pre>
                {STREAM_CHUNKS.slice(0, streamCount).join('')}
                <span className="ml-caret" data-streaming={streaming ? 'true' : 'false'} aria-hidden="true" />
              </pre>
            </div>
          </Card>
        </div>

        {/* ThemeSpecimenPicker */}
        <Card className="ml-panel ml-specimen-wrap">
          <div className="ml-panel-head">
            <div>
              <h3>ThemeSpecimenPicker · 双模式迷你预览</h3>
              <p className="ml-muted">点击预览卡或右侧 SunMoonMorph 图标，直接同步全站亮/暗主题。</p>
            </div>
            <button
              type="button"
              className="ml-theme-btn"
              onClick={() => saveSiteTheme(scheme === 'dark' ? 'light' : 'dark')}
            >
              <SunMoonMorph dark={scheme === 'dark'} size={24} />
              <span>{scheme === 'dark' ? '切换为浅色纸面' : '切换为暗色墨纸'}</span>
            </button>
          </div>

          <div className="ml-grid-2">
            <button
              type="button"
              className="ml-specimen"
              data-mode="light"
              aria-pressed={scheme === 'light'}
              onClick={() => saveSiteTheme('light')}
            >
              <div className="ml-specimen-ui">
                <i className="ml-spec-bar" />
                <span className="ml-spec-line" />
                <span className="ml-spec-line ml-short" />
                <b className="ml-spec-btn" style={{ background: activeSprayMeta.swatch }} />
              </div>
              <strong>Light · 纯平暖纸</strong>
            </button>
            <button
              type="button"
              className="ml-specimen"
              data-mode="dark"
              aria-pressed={scheme === 'dark'}
              onClick={() => saveSiteTheme('dark')}
            >
              <div className="ml-specimen-ui">
                <i className="ml-spec-bar" />
                <span className="ml-spec-line" />
                <span className="ml-spec-line ml-short" />
                <b className="ml-spec-btn" style={{ background: activeSprayMeta.darkAccent }} />
              </div>
              <strong>Dark · 高对比墨纸</strong>
            </button>
          </div>
        </Card>

        {/* Bottom InkDock */}
        <nav className="ml-dock" aria-label="实验室快捷工具栏">
          {DOCK_TOOLS.map(tool => (
            <button
              key={tool.id}
              type="button"
              className="ml-dock-cell"
              onMouseEnter={() => setHoveredDock(tool.id)}
              onMouseLeave={() => setHoveredDock(null)}
              onFocus={() => setHoveredDock(tool.id)}
              onBlur={() => setHoveredDock(null)}
              onClick={() => scrollToStation(tool.target)}
              aria-label={tool.label}
            >
              <span className="ml-dock-glyph">
                <WildIcon name={tool.icon} size={20} />
              </span>
              {tool.badge && <span className="ml-dock-badge">{tool.badge}</span>}
              {hoveredDock === tool.id && <span className="ml-dock-tip">{tool.label}</span>}
            </button>
          ))}
        </nav>
      </section>

      {/* Accessible Lightbox Modal (Zero Blur Scrim) */}
      {openPoster && (
        <div
          className="ml-lightbox-backdrop"
          role="presentation"
          onClick={e => {
            if (e.target === e.currentTarget) handleClosePoster();
          }}
        >
          <div
            ref={lightboxRef}
            className="ml-lightbox ml-rel"
            role="dialog"
            aria-modal="true"
            aria-labelledby="ml-lightbox-title"
          >
            <TapeCorner graffiti={graffiti} position="top-left" />
            <TapeCorner graffiti={graffiti} position="top-right" />
            <div className="ml-lightbox-art">
              <PosterArt
                variant={openPoster.id}
                graffiti={graffiti}
                title={openPoster.title}
                code={openPoster.code}
              />
            </div>
            <div className="ml-lightbox-body">
              <p className="ml-kicker">{openPoster.code} // CONTACT SHEET</p>
              <h3 id="ml-lightbox-title">{openPoster.title}</h3>
              <p><strong>{openPoster.subtitle}</strong></p>
              <p>{openPoster.note}</p>
              <Button variant="primary" onClick={handleClosePoster}>
                关闭灯箱 (Esc)
              </Button>
            </div>
          </div>
        </div>
      )}
    </Theme>
  );
}

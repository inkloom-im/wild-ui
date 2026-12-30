import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Plugin } from 'vite';
import { guides } from '../demo/guides';
import { flagshipExamples, showcaseProjects } from '../demo/showcase-data';

interface Api {
  name: string; zh: string; en: string; kind: string;
  deprecated?: string | boolean;
  props: { name: string; type: string; required: boolean }[];
}

// Use public export names, not human-readable titles. Textarea and TextArea are different exports.
const groups = {
  '基础与操作': 'Button ButtonGroup IconButton SplitButton Toggle ToggleGroup Avatar Badge Kbd Label Separator Typography WildIcon AnimatedNumber Marker Item Direction AspectRatio Theme LocaleProvider DesignProvider',
  '表单与输入': 'Input InputActions InputGroup InputGroupAddon InputOTP TextField TextArea Textarea TextareaCount NumberInput TagInput Field Checkbox Switch Slider RadioGroup Segmented ColorPicker FilePicker Upload Form FormField FormList FormSection SchemaForm SchemaFormPro FormStudio StepForm ConfigForm FormDesigner SchemaBuilder Questionnaire',
  '选择与日期': 'Select SelectContent SelectGroup SelectItem SelectItemText SelectLabel SelectRoot SelectSeparator SelectTrigger SelectValue NativeSelect ThemedSelect MultiSelect Combobox Cascader TreeSelect Calendar DatePicker DateRangePicker DateTimePicker TimePicker',
  '导航与布局': 'Accordion AppLayout Breadcrumb Carousel Collapsible Command CommandPalette ContextMenu DockLayout DropdownMenu Menubar NavigationMenu Pagination Resizable ScrollArea Sidebar SplitWorkspace Steps Tabs TabsContent TabsList TabsTrigger WorkspaceNav',
  '内容与数据': 'Card CardAction CardContent CardDescription CardFooter CardHeader CardTitle DescriptionList Table DataTable DataTablePro DataTableColumnSettings ServerDataTable DataGrid MatrixGrid AdvancedFilter BulkActions FilterBar QueryBuilder SavedViews Dashboard DashboardPro DashboardStudio Chart InsightChart InteractivePlot AnalyticsChart Sparkline StatCard Kanban Tree Timeline Transfer QRCode Watermark',
  '浮层与反馈': 'Alert AlertAction AlertDescription AlertIcon AlertTitle AlertDialog Dialog Drawer Empty HoverCard Popover Progress Sheet Skeleton Spinner Toast Tooltip Tour Confirmation',
  '编辑与文件': 'ArtifactFiles CodeBlock CodeEditor EditorWorkspace FileManager FileTree ImportPreview RichMarkdown RichTextEditor WritingStudio',
  '移动端': 'ActionSheet BottomSheet FloatingActionButton ImageViewer InfiniteScroll KeyboardViewport LongPressMenu MobileDataList MobilePicker PullToRefresh SwipeActions TabBar',
  'AI · 对话与输入': 'AIChat AssistantTurn Attachment AttachmentItem AttachmentPreview BranchNavigator BranchTree Bubble Chat ChatExport ChatSearch ChatWorkspace Composer ConversationArchive ConversationBranch ConversationHistory ConversationSidebar Message MessageActions MessageEditor MessageList MessageNotice MessageScroller MessageThread MultimodalComposer PromptInput PromptLibrary PromptStudio Suggestion VirtualThread VoiceComposer',
  'AI · 上下文与模型': 'AIFeedback CitationReader ComparisonReader Context ContextInspector ContextManager ContextWindow InlineCitation MemoryPanel ModelComparison ModelRouter ModelSelector Sources TokenAnalytics TokenBudget UsagePanel',
  'AI · 代理与工具': 'AICanvas AgentGraph AgentPanel AgentStudio AgentWorkflow Artifact ArtifactPreview ArtifactWorkspace ChainOfThought Checkpoint DiffView GenerativeUI Plan Queue Reasoning RunHistory StackTrace StreamingMarkdown Subagent Task Terminal TestResults Tool ToolInspector Trace',
};
const categories = new Map(Object.entries(groups).flatMap(([category, names]) => names.split(' ').map(name => [name, category] as const)));
const api = () => JSON.parse(readFileSync('public/api.json', 'utf8')).entries as Api[];
const slug = (name: string) => name.replace(/([A-Z])([A-Z][a-z])/g, '$1-$2').replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();
const directory = () => api().map(({ name, kind, zh, en, deprecated }) => ({
  name, kind, zh, en, id: slug(name), group: categories.get(name) ?? '其他组件',
  ...(deprecated ? { deprecated } : {}),
}));
const escapeHtml = (s: string) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const link = (path: string, label: string) => `<a href="${path}">${escapeHtml(label)}</a>`;

// Static host has no SPA fallback. Every public docs URL gets its own readable HTML,
// title and canonical. The browser enhances that document with the same entry bundle.
export function docsPages(): Plugin {
  const key = 'virtual:wild-directory';
  return {
    name: 'wild-docs-pages',
    resolveId(id) { if (id === key) return '\0' + id; },
    load(id) {
      if (id !== '\0' + key) return;
      return 'export const directory = ' + JSON.stringify(directory()) + '; export const groups = ' + JSON.stringify(Object.keys(groups));
    },
    writeBundle(options, bundle) {
      if (!options.dir || !bundle['index.html']) return;
      const root = options.dir;
      const layout = readFileSync(join(root, 'index.html'), 'utf8');
      const pages = new Set<string>();
      function render(path: string, title: string, description: string, body: string) {
        if (pages.has(path)) throw new Error('Duplicate docs path: ' + path);
        pages.add(path);
        const nav = [
          link('/', 'Wild UI'),
          link('/docs', '文档'),
          link('/design', '设计理念'),
          link('/docs/agent', 'Agent UI'),
          link('/docs/components', '基础组件'),
          link('/examples', '示例与案例'),
        ].join(' · ');
        const page = layout.replace(/<title>.*?<\/title>/, () => `<title>${escapeHtml(title)}</title><link rel="canonical" href="https://ui.inkloom.im${path}">`)
          .replace(/<meta name="description"[^>]*>/, () => `<meta name="description" content="${escapeHtml(description)}">`)
          .replace('<div id="root"></div>', () => `<div id="root"><div class="ds-site"><div class="docs-static" data-rw-theme="light" data-rw-wildness="standard" data-rw-recipe="product" data-rw-density="comfortable"><header><nav aria-label="站点导航">${nav}</nav></header><main><h1>${escapeHtml(title.split(' / ')[0])}</h1><p>${escapeHtml(description)}</p>${body}</main></div></div></div>`);
        const dir = join(root, path);
        mkdirSync(dir, { recursive: true });
        writeFileSync(join(dir, 'index.html'), page);
      }
      const components = directory().filter(entry => entry.kind === 'Component');
      const entries = new Map(api().map(entry => [entry.name, entry]));
      const index = (ai: boolean) => components.filter(item => !ai || item.group.startsWith('AI ·')).map(item =>
        `<li>${link('/docs/components/' + item.id, item.name)} · ${escapeHtml(item.zh)}</li>`).join('');
      const archiveItems = [
        { label: '1.0 体验台', href: '/#/patterns/v1' },
        { label: '1.1 应用工作台', href: '/#/patterns/1.1' },
        { label: '1.2 智能工作空间', href: '/#/patterns/1.2' },
        { label: '1.3 生产应用实验室', href: '/#/patterns/1.3' },
        { label: '2.0 平台演示', href: '/#/patterns/2.0' },
        { label: '交互式 Playground', href: '/#/patterns/playground' },
        { label: 'Studio 编排实验台', href: '/#/patterns/studio' },
        { label: 'Business 业务面板', href: '/#/patterns/business' },
        { label: 'AI Lab 实验台', href: '/#/patterns/ai-lab' },
        { label: 'System 系统演示', href: '/#/patterns/system' },
        { label: 'Navigation 导航样本', href: '/#/patterns/navigation' },
        { label: 'Records 记录工作台', href: '/#/patterns/records' },
      ];
      render('/', 'Wild UI · Agent 应用 UI', '为 Agent 应用打造的触觉 React UI。零 Tailwind，纯 CSS 变量与三档陶瓷回弹手感。', link('/docs/installation', '开始使用') + ' · ' + link('/design', '设计理念') + ' · ' + link('/examples', '示例与案例'));
      render(
        '/design',
        '设计理念 / Wild UI',
        'Tactile Editorial × Classic Neo-Brutalism（Quaily Wild）：用清晰墨线、纯平纸面、硬偏移投影与物理回弹，取代泛滥的暗色霓虹模板。',
        '<h2 id="manifesto">设计哲学与双色板</h2><p>对比 Classic（暖纸朱砂）与 Product（Classic Neo-Brutalism / Quaily Wild）两套配方，提供浅色与深色双色板以及三档手感调节。</p>' +
        '<h2 id="recipes">配方与手感实时对照</h2><p>通过 Theme 的 recipe、scheme 与 wildness 实时切换圆角、边框、阴影与按键行程。</p>' +
        '<h2 id="motion-tactile">触觉物理与非重排</h2><p>按压 55ms 下压，桌面 240ms 阻尼回弹，触控 160ms 无过冲收敛，列表与导航 0px 布局重排。</p>' +
        '<h2 id="engineering">字排、间距与工程边界</h2><p>零外部 Web Font，4/8/12/16/24px 间距阶梯，粗指针最小 44px 触控目标，零 Tailwind 绑定。</p>' +
        '<h2 id="research">研究与参考资料库</h2><ul>' +
        '<li>Base UI (@base-ui/react) · 无头原语与可访问性契约</li>' +
        '<li>shadcn/ui &amp; AI Elements · 组件目录与 AI 交互原语</li>' +
        '<li>Classic Neo-Brutalism / Quaily Wild · 纸面秩序与硬偏移投影规范</li>' +
        '<li>Material UI &amp; Ant Design · 主题分层与渐进接入经验</li>' +
        '<li>WCAG 2.2 AA &amp; 三内核验收方法 · 对比度、缩放与跨浏览器回归门槛</li>' +
        '</ul>',
      );
      render('/docs/components', '组件目录 / Wild UI', '按用途查找交互示例、代码和参数。', '<ul>' + index(false) + '</ul>');
      render('/docs/agent', 'Agent UI / Wild UI', '按六大能力场景查找 Agent 原生组件。', '<ul>' + index(true) + '</ul>');
      render('/docs/ai-elements', 'Agent UI / Wild UI', '按六大能力场景查找 Agent 原生组件。', '<ul>' + index(true) + '</ul>');
      render(
        '/examples',
        '示例与案例 / Wild UI',
        '三个官方实战样板与正在使用 Wild UI 的真实项目展示墙。',
        '<h2 id="flagships">官方实战样板</h2><ul>' +
        flagshipExamples.map(ex => `<li>${link(ex.href, ex.title)} · ${escapeHtml(ex.summary)}</li>`).join('') +
        '</ul><h2 id="showcase">正在使用 Wild UI 的项目</h2><ul>' +
        showcaseProjects.map(p => `<li><strong>${escapeHtml(p.name)}</strong>（${escapeHtml(p.mode)}）· ${escapeHtml(p.summary)}</li>`).join('') +
        '</ul>',
      );
      for (const ex of flagshipExamples) {
        render(
          ex.href,
          ex.title + ' / Wild UI',
          ex.summary,
          '<p>' + link('/examples', '返回示例与案例') + '</p><h2>核心组件</h2><ul>' +
          ex.components.map(name => {
            const target = components.find(item => item.name === name);
            return target ? `<li>${link('/docs/components/' + target.id, name)} · ${escapeHtml(target.zh)}</li>` : `<li>${escapeHtml(name)}</li>`;
          }).join('') +
          '</ul>',
        );
      }
      render(
        '/examples/motion-lab',
        '狂野动效与涂鸦实验室 / Wild UI',
        '交互式体验 Wild UI 物理回弹、零依赖 FLIP 动效与 6 套美式街头涂鸦视觉方案。',
        '<p>' + link('/examples', '返回示例与案例') + '</p><h2>实验室模块</h2><ul><li>美式涂鸦 6 大设计方案库</li><li>物理回弹与 2D FLIP 滑轨</li><li>全局命令面板原型</li><li>制图纸十字准线图</li><li>原位 FLIP 画廊与印章上传</li><li>行进墨线 DAG、流式光标与 InkDock</li></ul>',
      );
      render(
        '/docs/archive',
        '版本归档 / Wild UI',
        '历史实验台保留用于回溯，不作为新版站点的主入口。',
        '<h2>历史版本</h2><ul>' +
        archiveItems.map(item => `<li><a href="${item.href}">${escapeHtml(item.label)}</a></li>`).join('') +
        '</ul>',
      );
      for (const item of components) {
        const entry = entries.get(item.name)!;
        render('/docs/components/' + item.id, item.name + ' / Wild UI', item.zh,
          `<pre>import { ${item.name} } from 'wild-ui';\nimport 'wild-ui/styles.css';</pre><h2>API</h2><dl>` +
          entry.props.map(p => `<dt>${escapeHtml(p.name)}${p.required ? ' · 必填' : ''}</dt><dd>${escapeHtml(p.type)}</dd>`).join('') + '</dl>');
      }
      for (const guide of guides) {
        render(guide.id === 'introduction' ? '/docs' : '/docs/' + guide.id, guide.title + ' / Wild UI', guide.summary,
          '<nav>' + guides.map(g => link(g.id === 'introduction' ? '/docs' : '/docs/' + g.id, g.title)).join(' · ') + '</nav>' +
          guide.sections.map(s => `<h2 id="${s.id}">${escapeHtml(s.title)}</h2><p>${escapeHtml(s.text)}</p>` +
            (s.code ? '<pre>' + escapeHtml(s.code) + '</pre>' : '') + (s.links?.map(l => link(l.href, l.title)).join(' · ') ?? '')).join(''));
      }
      writeFileSync(join(root, 'sitemap.xml'), '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
        [...pages].map(path => `  <url><loc>https://ui.inkloom.im${path}</loc></url>`).join('\n') + '\n</urlset>\n');
      this.info('Generated ' + pages.size + ' static documents.');
    },
  };
}

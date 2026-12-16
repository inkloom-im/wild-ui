import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Plugin } from 'vite';
import { guides } from '../demo/guides';

interface Api {
  name: string; zh: string; en: string; kind: string;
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
const directory = () => api().map(({ name, kind, zh, en }) => ({
  name, kind, zh, en, id: slug(name), group: categories.get(name) ?? '其他组件',
}));
const escape = (s: string) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const link = (path: string, label: string) => `<a href="${path}">${escape(label)}</a>`;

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
        const nav = [link('/', 'Wild UI'), link('/docs', '文档'), link('/docs/components', '组件'), link('/docs/ai-elements', 'AI Elements')].join(' · ');
        const page = layout.replace(/<title>.*?<\/title>/, () => `<title>${escape(title)}</title><link rel="canonical" href="https://ui.inkloom.im${path}">`)
          .replace(/<meta name="description"[^>]*>/, () => `<meta name="description" content="${escape(description)}">`)
          .replace('<div id="root"></div>', () => `<div id="root"><div class="ds-site"><div class="docs-static" data-rw-theme="light" data-rw-wildness="wild" data-rw-recipe="product" data-rw-density="comfortable"><header><nav aria-label="站点导航">${nav}</nav></header><main><h1>${escape(title.split(' / ')[0])}</h1><p>${escape(description)}</p>${body}</main></div></div></div>`);
        const dir = join(root, path);
        mkdirSync(dir, { recursive: true });
        writeFileSync(join(dir, 'index.html'), page);
      }
      const components = directory().filter(entry => entry.kind === 'Component');
      const entries = new Map(api().map(entry => [entry.name, entry]));
      const index = (ai: boolean) => components.filter(item => !ai || item.group.startsWith('AI ·')).map(item =>
        `<li>${link('/docs/components/' + item.id, item.name)} · ${escape(item.zh)}</li>`).join('');
      render('/', 'Wild UI · 组件文档', '面向 React 的触觉组件库。查看组件预览、源码与开发指南。', link('/docs/installation', '开始使用'));
      render('/docs/components', '组件目录 / Wild UI', '按用途查找交互示例、代码和参数。', '<ul>' + index(false) + '</ul>');
      render('/docs/ai-elements', 'AI Elements / Wild UI', '对话、模型、工作流与智能代理组件。', '<ul>' + index(true) + '</ul>');
      for (const item of components) {
        const entry = entries.get(item.name)!;
        render('/docs/components/' + item.id, item.name + ' / Wild UI', item.zh,
          `<pre>import { ${item.name} } from 'wild-ui';\nimport 'wild-ui/styles.css';</pre><h2>API</h2><dl>` +
          entry.props.map(p => `<dt>${escape(p.name)}${p.required ? ' · 必填' : ''}</dt><dd>${escape(p.type)}</dd>`).join('') + '</dl>');
      }
      for (const guide of guides) {
        render(guide.id === 'introduction' ? '/docs' : '/docs/' + guide.id, guide.title + ' / Wild UI', guide.summary,
          '<nav>' + guides.map(g => link(g.id === 'introduction' ? '/docs' : '/docs/' + g.id, g.title)).join(' · ') + '</nav>' +
          guide.sections.map(s => `<h2 id="${s.id}">${escape(s.title)}</h2><p>${escape(s.text)}</p>` +
            (s.code ? '<pre>' + escape(s.code) + '</pre>' : '') + (s.links?.map(l => link(l.href, l.title)).join(' · ') ?? '')).join(''));
      }
      writeFileSync(join(root, 'sitemap.xml'), '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
        [...pages].map(path => `  <url><loc>https://ui.inkloom.im${path}</loc></url>`).join('\n') + '\n</urlset>\n');
      this.info('Generated ' + pages.size + ' static documents.');
    },
  };
}

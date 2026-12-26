import {changes} from '../cli/changes.mjs';
import {glossary} from './glossary.mjs';
import {gzipSync,strToU8} from 'fflate';
const weights=new Map();
function moduleStats(file){
  if(weights.has(file.fileName))return weights.get(file.fileName);
  const text=file.getFullText();
  const {outputText}=ts.transpileModule(text,{fileName:file.fileName,compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext,jsx:ts.JsxEmit.ReactJSX}});
  const deps=Array.from(new Set([...outputText.matchAll(/(?:from\s+|import\()['"]([^'"]+)['"]/g)].map(m=>m[1])));
  const stats={gzip:gzipSync(strToU8(outputText.replaceAll('\r\n','\n')),{mtime:0}).length,deps};
  weights.set(file.fileName,stats);return stats;
}
import ts from 'typescript';
import { readFileSync, readdirSync, writeFileSync, mkdirSync } from 'node:fs';
import { relative } from 'node:path';
import { descriptions } from './api-descriptions.mjs';

const { version } = JSON.parse(readFileSync('package.json','utf8'));
const config = ts.readConfigFile('tsconfig.json',ts.sys.readFile);
const {options} = ts.parseJsonConfigFileContent(config.config,ts.sys,'.');
const program = ts.createProgram(['src/index.ts'],options);
const checker = program.getTypeChecker();
const file = program.getSourceFile('src/index.ts');
const exported = checker.getExportsOfModule(checker.getSymbolAtLocation(file));
const snippets = {
  LongPressMenu:"<LongPressMenu label=\"Options\" items={[{id:\"a\",label:\"Atlas\"}]} onSelect={()=>{}}/>",
  KeyboardViewport:"<KeyboardViewport>Atlas</KeyboardViewport>",

  InsightChart:"<InsightChart label=\"Latency\" kind=\"gauge\" data={[{id:\"a\",label:\"Atlas\",value:84}]}/>",
  DashboardStudio:"<DashboardStudio label=\"Traffic\" data={[{id:\"a\",label:\"Atlas\",value:84}]}/>",

  CommandPalette:"<CommandPalette label=\"Commands\" items={[{id:\"a\",label:\"Atlas\"}]} onSelect={()=>{}}/>",
  EditorWorkspace:"<EditorWorkspace initial={[{id:\"a\",name:\"a.ts\",folder:\"src\",text:\"\"}]} onSave={async()=>{}}/>",

  WritingStudio:"<WritingStudio label=\"Draft\" value=\"Atlas\" onChange={()=>{}}/>",

  CodeEditor:"<CodeEditor label=\"Draft\" value=\"Atlas\" onChange={()=>{}}/>",


  agentTemplate:"agentTemplate('coding')",

  indexedChatStorage:"const storage = indexedChatStorage('account-id')",
  RichMarkdown:"<RichMarkdown source=\"**Hello**\"/>",
  ArtifactPreview:"<ArtifactPreview title=\"Preview\" source=\"# Hello\"/>",

  ChatSearch:"<ChatSearch records={[]} onSelect={()=>{}}/>",
  MessageActions:"<MessageActions text=\"Demo\"/>",
  MessageThread:"<MessageThread items={[\"Draft\"]} onReply={()=>{}}/>",
  BranchTree:"<BranchTree entries={[]} onSelect={()=>{}}/>",
  ContextInspector:"<ContextInspector sources={[{label:\"Instructions\",tokens:42,included:true}]}/>",
  MemoryPanel:"<MemoryPanel items={[\"Use English\"]} onChange={()=>{}}/>",
  PromptStudio:"<PromptStudio initial=\"Hi {{name}}\" onApply={()=>{}}/>",
  ModelRouter:"<ModelRouter models={[{id:\"a\",label:\"Atlas\",policy:\"Local\"}]} value=\"a\" onChange={()=>{}}/>",
  TokenBudget:"<TokenBudget tokens={42} limit={200}/>",
  ChatExport:"<ChatExport records={[]}/>",
  MultimodalComposer:"<MultimodalComposer onSend={async()=>{}}/>",


  formTypes:"formTypes([{key:'name',title:'Model',format:'text'}])",
  FormStudio:"<FormStudio initial={[{key:\"name\",title:\"Model\",format:\"text\"}]} onSubmit={()=>{}}/>",


  workbook:"await workbook([{name:'Data',rows:[['Model','Limit'],['Atlas',120]]}])",
  VirtualThread:"<VirtualThread label=\"Demo\" messages={[{id:\"a\"}]} render={r=>r.id}/>",

  MatrixGrid:"<MatrixGrid rows={[{id:\"1\"}]} columns={[{key:\"id\",label:\"ID\",read:r=>r.id}]} label=\"Demo\" onChange={()=>{}}/>",

  TimePicker:"<TimePicker label=\"Demo\" value=\"12:30\" onChange={()=>{}}/>",
  DateTimePicker:"<DateTimePicker label=\"Demo\" value=\"2026-12-13T12:30\" onChange={()=>{}}/>",
  TreeSelect:"<TreeSelect label=\"Demo\" items={[{id:\"1\",label:\"Atlas\"}]} value=\"\" onChange={()=>{}}/>",
  MultiSelect:"<MultiSelect label=\"Demo\" items={[{id:\"1\",label:\"Atlas\"}]} value={[]} onChange={()=>{}}/>",
  ColorPicker:"<ColorPicker label=\"Demo\" value=\"#af3422\" onChange={()=>{}}/>",
  InputActions:"<InputActions label=\"Demo\" password value=\"Atlas\" onChange={()=>{}}/>",
  TagInput:"<TagInput label=\"Demo\" value={[\"Atlas\"]} onChange={()=>{}}/>",
  Tour:"<Tour open={false} steps={[{title:\"Demo\",body:\"Intro\"}]} onOpenChange={()=>{}}/>",
  Watermark:"<Watermark text=\"Preview\"><Card>Example</Card></Watermark>",
  QRCode:"<QRCode label=\"Demo\" value=\"Wild UI\"/>",
  SplitButton:"<SplitButton label=\"Save\" items={[{id:\"1\",label:\"Copy\"}]} onClick={()=>{}} onSelect={()=>{}}/>",

  flowLayers:"flowLayers([{id:'a',title:'Start',kind:'step',x:0,y:0,after:[],input:''}])",
  InteractivePlot:'<InteractivePlot label="Usage" spec={spec}/>',
  formSchema:"formSchema([{key:'name',title:'Model',format:'text'}])",
  ConversationSidebar:'<ConversationSidebar items={rows} current={id} select={select} onChange={setRows}/>',
  MessageEditor:'<MessageEditor value={prompt} onSave={fork} onCancel={close}/>',
  ContextWindow:'<ContextWindow used={300} capacity={4096} policy={policy} onChange={setPolicy}/>',
  UsagePanel:'<UsagePanel tokens={300} elapsedMs={690} firstMs={83}/>',
  BranchNavigator:'<BranchNavigator entries={entries} current={current} onSelect={select}/>',
  ComparisonReader:'<ComparisonReader results={answers}/>',
  contrastRatio:"contrastRatio('#af3422','#ffffff')",
  Button: '<Button variant="outline" onClick={() => console.log("save")}>保存</Button>',
  Input: '<Input aria-label="模型名称" placeholder="Atlas" />',
  Select: '<Select label="区域"><option value="east">华东</option><option value="south">华南</option></Select>',
  AlertAction: '<AlertAction><Button>Retry</Button></AlertAction>',
  AlertIcon: '<AlertIcon>!</AlertIcon>', AlertTitle: '<AlertTitle>Network error</AlertTitle>',
  Artifact: '<Artifact part={{ id:"doc", type:"artifact", kind:"markdown", title:"Readme", version:1, content:"# Hello" }}/>',
  AssistantTurn: '<AssistantTurn markdown="**Done**"/>', AttachmentItem: '<AttachmentItem name="report.csv"/>',
  CardAction: '<CardAction><Button>Save</Button></CardAction>',
  FormField: '<FormField name="title" label="Title">{control => <Input {...control}/>}</FormField>',
  FormSection: '<FormSection title="Settings">…</FormSection>',
  SelectSeparator: '<SelectSeparator/>', createChatStream: 'const stream = createChatStream({ model: "model-id" });',
  downloadCsv: 'downloadCsv(csv, "report.csv");', estimateTokens: 'estimateTokens("hello")',
  exportTokens: 'exportTokens({brand:"#ab2211",radius:4,shadow:3,font:"system"})',
  importTokens: 'importTokens(JSON.parse(source))', matchesFilter: 'rows.filter(row => matchesFilter(row, fields, group))',
  matchesQuery: 'rows.filter(row => matchesQuery(row, fields, query))', validQuery: 'validQuery(fields, query)',
  validFilter: 'validFilter(fields, group)', parseFields: 'parseFields([{name:"id",label:"ID",type:"text"}])',
  tableCsv: 'tableCsv([1], [{id:"n",header:"Count",value:n=>n}])', themeStyle: 'themeStyle(importTokens(tokens))',
  toast: 'toast.success("Saved")', useToast: 'const toast = useToast();', useDensity: 'const density = useDensity();',
  useLocale: 'const locale = useLocale();', useFormList: 'const list = useFormList(["Atlas"]);',
  useDataTableColumns: 'const settings = useDataTableColumns(columns, "models");',
};
const examples = new Map();
const summaries = new Map();
const rank = (code) => {
  const [,member] = code.match(/^<\w+\.(\w+)/) ?? [];
  const part = member && !['Root','Provider'].includes(member);
  // Prefer the enclosing component over a trigger or a context-dependent leaf.
  return (part ? 10000 : 0) + (code.includes('{...props}') ? 5000 : 0) + code.length;
};
for (const name of readdirSync('demo').filter(f => f!=='api-examples.tsx'&&f.endsWith('.tsx')).sort()) {
  const path = 'demo/'+name;
  const source = ts.createSourceFile(path,readFileSync(path,'utf8'),ts.ScriptTarget.Latest,true);
  function visit(node) {
    if (ts.isObjectLiteralExpression(node)) {
      const fields = Object.fromEntries(node.properties.flatMap(p =>
        ts.isPropertyAssignment(p) && ts.isStringLiteralLike(p.initializer)
          ? [[p.name.getText(),p.initializer.text]] : []));
      if (fields.name && fields.summary && fields.id) {
        summaries.set(fields.name,[fields.summary,fields.keyboard].filter(Boolean).join(' '));
      }
    }
    if (ts.isJsxElement(node) || ts.isJsxSelfClosingElement(node)) {
      const tag = (node.openingElement ?? node).tagName.getText().split('.')[0];
      const example = node.getText();
      if (example.length < 4800 &&
          (!examples.has(tag) || rank(examples.get(tag).code) > rank(example))) {
        examples.set(tag,{ file: path, line: source.getLineAndCharacterOfPosition(node.getStart()).line+1, code: example });
      }
    }
    ts.forEachChild(node,visit);
  }
  visit(source);
}
const clean = text => text.replace(/import\("[^"]+"\)\./g,'');
const entries = [];
for (const symbol of exported) {
  if (symbol.declarations?.some(d => d.isTypeOnly)) continue;
  const resolved = symbol.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(symbol) : symbol;
  if (!(resolved.flags & ts.SymbolFlags.Value)) continue;
  const name = symbol.name;
  const origin = resolved.valueDeclaration ?? resolved.declarations?.[0] ?? file;
  const type = checker.getTypeOfSymbolAtLocation(resolved,origin);
  const signature = type.getCallSignatures()[0];
  const props = [];
  const members = [];
  const doc = s => ts.displayPartsToString(s.getDocumentationComment(checker));
  const describe = (sig,prefix) => {
    const param = sig?.getParameters()[0];
    if (!param || !/^[A-Z]/.test(name)) return;
    const input=checker.getTypeOfSymbolAtLocation(param,origin);
    const variants=input.isUnion()?input.types:[input];
    const seen=new Set();
    for (const prop of variants.flatMap(t=>t.getProperties())) {
      if(seen.has(prop.name))continue;
      seen.add(prop.name);
      const required = variants.every(t=>t.getProperty(prop.name)&&!(t.getProperty(prop.name).flags & ts.SymbolFlags.Optional));
      if (!required && !prop.declarations?.some(d => !d.getSourceFile().fileName.includes('node_modules')) &&
          !['children','disabled','value','placeholder','type','defaultValue','onChange','onClick','render','className','open','onOpenChange'].includes(prop.name)) continue;
      const value = checker.getTypeOfSymbolAtLocation(prop,origin);
      props.push({ name: prefix+prop.name, type: clean(checker.typeToString(value,origin,ts.TypeFormatFlags.NoTruncation)), required, description: doc(prop), deprecated:prop.getJsDocTags().some(t=>t.name==="deprecated")||undefined });
    }
  };
  describe(signature,'');
  for (const member of type.getProperties().filter(s => /^[A-Z]/.test(s.name))) {
    members.push(member.name);
    describe(checker.getTypeOfSymbolAtLocation(member,origin).getCallSignatures()[0],member.name+'.');
  }
  const kind = /^[A-Z]/.test(name) ? 'Component' : name.startsWith('use') ? 'Hook' : 'Utility';
  const example = snippets[name] ? { code: snippets[name] } : examples.get(name);
  if (!example) throw Error('Provide an example for ' + name);
  const description = descriptions[name] || summaries.get(name) || doc(resolved);
  if (!description) throw Error('Provide a description for ' + name);
  const [zh,en]=glossary[name]??[];
  if(!zh||!en)throw Error('Provide translated summaries for '+name);
  const depTag =
    resolved.getJsDocTags().find(t => t.name === 'deprecated') ??
    symbol.getJsDocTags().find(t => t.name === 'deprecated');
  const deprecated = depTag ? ts.displayPartsToString(depTag.text).trim() || true : undefined;
  entries.push({ name, kind, description, members, props,zh,en,...moduleStats(origin.getSourceFile()),
    ...(deprecated ? { deprecated } : {}),
    signature: signature ? clean(checker.signatureToString(signature)) : members.join(', '),
    source: relative('.',origin.getSourceFile().fileName).replaceAll('\\','/'),
    usage: 'import { '+name+' } from "wild-ui";', example });
}
entries.sort((a,b) => a.name < b.name ? -1 : 1);
if (!entries.length || entries.some(e => e.source.startsWith('..'))) throw Error('Invalid public surface');
const baseline=JSON.parse(readFileSync('public/api-2.0.0.json','utf8'));
const previous=baseline.entries;
for(const old of previous){
  const next=entries.find(x=>x.name===old.name);
  if(!next||next.kind!==old.kind||old.members.some(m=>!next.members.includes(m)))throw Error('Public API regression: '+old.name);
}
for(const x of entries){
  const old=previous.find(e=>e.name===x.name);
  x.delta=!old?'added':old.signature!==x.signature||JSON.stringify(old.props)!==JSON.stringify(x.props)?'changed':'same';
}
const slug = name => name.replace(/([A-Z])([A-Z][a-z])/g, '$1-$2').replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();
const externalDeps = deps => (deps ?? []).filter(dep => !dep.startsWith('./') && !dep.startsWith('../'));
const mdCell = text => String(text ?? '').replaceAll('\\', '\\\\').replaceAll('|', '\\|').replaceAll('\r\n', ' ').replaceAll('\n', ' ').trim();
function readAgentScenes() {
  const source = ts.createSourceFile('demo/agent-scenes.ts', readFileSync('demo/agent-scenes.ts', 'utf8'), ts.ScriptTarget.Latest, true);
  const scenes = [];
  function visit(node) {
    if (ts.isVariableDeclaration(node) && node.name.getText(source) === 'agentScenes' && node.initializer) {
      let expr = node.initializer;
      while (ts.isAsExpression(expr) || ts.isParenthesizedExpression(expr)) expr = expr.expression;
      if (ts.isArrayLiteralExpression(expr)) {
        for (const el of expr.elements) {
          if (!ts.isObjectLiteralExpression(el)) continue;
          const scene = {};
          for (const prop of el.properties) {
            if (!ts.isPropertyAssignment(prop)) continue;
            const key = prop.name.getText(source);
            if (ts.isStringLiteralLike(prop.initializer)) scene[key] = prop.initializer.text;
            else if (ts.isArrayLiteralExpression(prop.initializer)) {
              scene[key] = prop.initializer.elements.filter(ts.isStringLiteralLike).map(item => item.text);
            }
          }
          if (scene.id && scene.title && Array.isArray(scene.components)) scenes.push(scene);
        }
      }
    }
    ts.forEachChild(node, visit);
  }
  visit(source);
  if (scenes.length !== 6) throw Error('Expected 6 agent scenes in demo/agent-scenes.ts, got ' + scenes.length);
  return scenes;
}
const SITE = 'https://ui.inkloom.im';
const entryMap = new Map(entries.map(e => [e.name, e]));
const agentScenes = readAgentScenes();
const requiredProps = e => e.props.filter(p => p.required).map(p => p.name).join(', ');
const componentLine = e => {
  const id = slug(e.name);
  const req = requiredProps(e);
  const dep = e.deprecated
    ? ' · [DEPRECATED' + (typeof e.deprecated === 'string' ? ': ' + e.deprecated : '') + ']'
    : '';
  return '- [' + e.name + '](' + SITE + '/docs/components/' + id + ') · [md](' + SITE + '/llms/components/' + id + '.md) · ' + (req ? 'required: ' + req : e.en) + dep;
};
const helperEntries = entries.filter(e => e.kind !== 'Component');
const componentEntries = entries.filter(e => e.kind === 'Component');
const llms = [
  '# Wild UI ' + version,
  '',
  '> Tactile Editorial & Classic Neo-Brutalism React UI component library for Agent applications. React 18/19 · ESM · zero Tailwind dependency.',
  '',
  'Import `wild-ui/styles.css` once (or `wild-ui/styles.layered.css` with Tailwind v4 `@layer`). Place `Theme` inside `LocaleProvider`. Supports `recipe="product"` (Classic Neo-Brutalism) and `wildness="restrained"|"standard"|"wild"`.',
  '',
  '## Docs & Guides',
  '- [Introduction](' + SITE + '/docs): Overview and first tactile control.',
  '- [Installation](' + SITE + '/docs/installation): React 18/19 setup, CSS entry, and first render.',
  '- [Usage](' + SITE + '/docs/usage): Action variants, controlled values, and `LocaleProvider`.',
  '- [Theming](' + SITE + '/docs/theming): `recipe="product"`, `wildness`, light/dark schemes, tokens, and Tailwind v4 `@layer`.',
  '- [Accessibility](' + SITE + '/docs/accessibility): Labels, icon naming, dialog focus return, and reduced motion.',
  '- [For Agents](' + SITE + '/docs/for-agents): Skill install, machine-readable index, MCP config, and coding rules.',
  '- [Design System](' + SITE + '/design): Tokens, density, typography, and motion specification.',
  '- [Agent UI](' + SITE + '/docs/agent): Agent-native components grouped by 6 capability scenes.',
  '- [Component Directory](' + SITE + '/docs/components): Full interactive catalog.',
  '- [Examples](' + SITE + '/examples): End-to-end Agent workbench examples.',
  '- [Archive](' + SITE + '/docs/archive): Historical prototypes for reference.',
  '',
  '## Machine-Readable & MCP',
  '- [Full API Reference](' + SITE + '/llms-full.txt): Complete Markdown reference with quick start, tokens, recipes, signatures, props, and examples.',
  '- Per-Component Markdown: `' + SITE + '/llms/components/<slug>.md` (example: [Button](' + SITE + '/llms/components/button.md))',
  '- Agent Skill: `skills/wild-ui/SKILL.md` (included in the npm package and repo)',
  '- Local MCP Server: `npx wild-ui mcp` — 8 tools: `audit_source`, `recommend_components`, `generate_page`, `get_recipe`, `search_components`, `get_component`, `validate_props`, `release_changes`',
  '',
  '## Domain Subpaths (2.x)',
  '- `wild-ui/ai` — Chat, reasoning, approvals, orchestration, artifacts, context & model governance',
  '- `wild-ui/data` — Tables, grids, filters, pagination, charts & dashboards',
  '- `wild-ui/forms` — Inputs, selects, date pickers, uploads & schema forms',
  '- `wild-ui/editor` — Code/rich-text editors, file trees, diffs & workspace layouts',
  '- `wild-ui/mobile` — Action sheets, pickers, pull-to-refresh & touch gestures',
  '',
  '## Agent UI (6 Scenes)',
  ...agentScenes.flatMap(scene => [
    '',
    '### ' + scene.title + ' (`' + scene.id + '`)',
    scene.body,
    ...scene.components.map(name => entryMap.has(name) ? componentLine(entryMap.get(name)) : '- `' + name + '`'),
  ]),
  '',
  '## All Public Exports',
  '',
  '### Components',
  ...componentEntries.map(componentLine),
  '',
  '### Hooks & Utilities',
  ...helperEntries.map(e => '- `' + e.name + '` (' + e.kind + ') · ' + e.en),
].join('\n') + '\n';
const fullSection = entry => {
  const props = entry.props.length
    ? entry.props.map(p => '- `' + p.name + '` · ' + p.type + (p.required ? ' · required' : ' · optional') + (p.description ? ' · ' + p.description : '')).join('\n')
    : '- No documented props.';
  const deps = externalDeps(entry.deps);
  const depNote = entry.deprecated
    ? '> **Deprecated**: ' + (typeof entry.deprecated === 'string' ? entry.deprecated : 'Scheduled for removal in 3.0.')
    : null;
  const example = entry.example?.code ? '\n### Example\n\n```tsx\n' + entry.example.code + '\n```' : '';
  return ['## ' + entry.name, ...(depNote ? [depNote] : []), entry.description || entry.zh || '', '### Signature', '```ts', entry.signature, '```', '### Props', props,
    '### Usage', '```ts', entry.usage, '```', '### Dependencies', deps.length ? deps.map(dep => '- `' + dep + '`').join('\n') : '- None', example].join('\n\n');
};
const llmsFull = [
  '# Wild UI ' + version,
  '',
  '> Full public API reference generated from the same TypeScript metadata as `llms.txt`.',
  '',
  '## Quick Start & Design Rules',
  '',
  '- **Compatibility**: React 18.2+ or 19.x, ESM named exports, TypeScript declarations included, zero Tailwind dependency.',
  '- **CSS entry**: Import `wild-ui/styles.css` once. For Tailwind v4, declare `@layer theme, base, wild-ui, components, utilities;` before `@import "tailwindcss";` and use `wild-ui/styles.layered.css` instead (never load both full entries). For tokens only, import `wild-ui/tokens.css`.',
  '- **Provider order**: Place `Theme` (or `DesignProvider`) inside `LocaleProvider`.',
  '- **Recipes & intensity**: Use `recipe="product"` for Classic Neo-Brutalism (square corners, `2px` ink frame, hard offset shadows, brand yellow `#FFD43B`) or omit `recipe` for the Classic Tactile Editorial recipe. Set `wildness="restrained" | "standard" | "wild"`, `scheme="light" | "dark"`, and `density="compact" | "comfortable" | "spacious"`.',
  '- **Accessibility**: Prefer native elements, provide visible labels or `aria-label` on `IconButton`, preserve focus outlines and dialog focus return, verify both light/dark schemes, `390px` narrow screens, and `prefers-reduced-motion`.',
  '- **Security**: Keep provider credentials, approvals, tool execution, billing, and authorization in the host application.',
  '',
  '## Core CSS Tokens',
  '',
  '- **Surface & border**: `--rw-canvas`, `--rw-paper`, `--rw-surface`, `--rw-recessed`, `--rw-sidebar`, `--rw-divider`, `--rw-ink`, `--rw-muted`, `--rw-grid`, `--rw-outline`, `--rw-strong`, `--rw-frame`, `--rw-control-border`.',
  '- **Actions & states**: `--rw-accent`, `--rw-on-accent`, `--rw-accent-secondary`, `--rw-action-face`, `--rw-action-ink`, `--rw-product-brand`, `--rw-product-brand-ink`, `--rw-selection`, `--rw-selection-ink`, `--rw-selection-edge`, `--rw-focus`, `--rw-danger`, `--rw-info`, `--rw-success`, `--rw-warning`.',
  '- **Size & typography**: `--rw-radius`, `--rw-border`, `--rw-shadow`, `--rw-panel-edge`, `--rw-action-key-shadow`, `--rw-overlay-shadow`, `--rw-key-travel`, `--rw-control-height`, `--rw-stack-gap`, `--rw-font`, `--rw-serif`, `--rw-mono`.',
  '',
  '## Agent Product Recipes',
  '',
  '- **Coding Agent**: `ChatWorkspace`, `AssistantTurn`, `ToolInspector`, `Confirmation`, `DiffView`, `Terminal`',
  '- **Deep Research**: `Plan`, `Sources`, `AICanvas`, `InlineCitation`, `DiffView`',
  '- **Multi-Agent**: `AgentGraph`, `Subagent`, `Trace`, `RunHistory`',
  '- **AI Operations**: `StatCard`, `ModelRouter`, `TokenBudget`, `Trace`, `DataTable`',
  '',
  ...entries.map(fullSection),
].join('\n\n') + '\n';
const componentDoc = entry => {
  const id = slug(entry.name);
  const propsBlock = entry.props.length
    ? ['| Prop | Type | Required | Description |', '| --- | --- | --- | --- |',
      ...entry.props.map(p => '| `' + mdCell(p.name) + '` | `' + mdCell(p.type) + '` | ' + (p.required ? 'Yes' : 'No') + ' | ' + mdCell(p.description || '') + ' |')].join('\n')
    : '- No documented props.';
  const depNote = entry.deprecated
    ? '> **Deprecated**: ' + (typeof entry.deprecated === 'string' ? entry.deprecated : 'Scheduled for removal in 3.0.')
    : null;
  const sections = [
    '# ' + entry.name,
    '',
    entry.zh + ' / ' + entry.en,
    ...(depNote ? ['', depNote] : []),
    '',
    'Canonical URL: ' + SITE + '/docs/components/' + id,
    '',
    '## Import',
    '',
    '```ts',
    entry.usage,
    'import "wild-ui/styles.css";',
    '```',
    '',
    '## Signature',
    '',
    '```ts',
    entry.signature,
    '```',
    '',
    '## Props',
    '',
    propsBlock,
  ];
  if (entry.example?.code) {
    sections.push('', '## Example', '', '```tsx', entry.example.code, '```');
  }
  return sections.join('\n') + '\n';
};
const diff=changes(baseline,{version,entries});
if(diff.removed.length||diff.breaking.length)throw Error('Check public contract '+JSON.stringify(diff));
for (const dir of ['dist','public']) {
  mkdirSync(dir+'/llms/components',{recursive:true});
  writeFileSync(dir+'/changes.json',JSON.stringify(diff,null,2)+'\n');
  writeFileSync(dir+'/api.json',JSON.stringify({ version, entries }));
  writeFileSync(dir+'/llms.txt',llms);
  writeFileSync(dir+'/llms-full.txt',llmsFull);
  for (const entry of componentEntries) {
    writeFileSync(dir+'/llms/components/'+slug(entry.name)+'.md',componentDoc(entry));
  }
}
console.log('API entries',entries.length,'components',componentEntries.length,'demo snippets',entries.filter(e => e.example).length);

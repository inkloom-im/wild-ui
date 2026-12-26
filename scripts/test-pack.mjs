import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdtempSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { build } from 'vite';
import assert from 'node:assert/strict';

const pm = process.env.npm_execpath;
if (!pm) throw new Error('Run through pnpm run test:pack.');
const isPnpm = pm.toLowerCase().includes('pnpm');
const workspace = fileURLToPath(new URL('../', import.meta.url));
const scratch = mkdtempSync(join(tmpdir(), 'rex-wild-consumer-'));
const yarnless = { ...process.env, npm_config_fetch_retries: '1', npm_config_fetch_timeout: '20000' };

function run(script, args, cwd, capture = false) {
  const result = spawnSync(process.execPath, [script, ...args], {
    cwd, env: yarnless, encoding: 'utf8', stdio: capture ? 'pipe' : 'inherit', timeout: 110_000,
  });
  if (result.error) throw result.error;
  if (result.status) throw new Error(result.stderr || result.stdout || script + ' failed');
  return result.stdout;
}

function verifyPackedStyles(app) {
  const dist = join(app, 'node_modules/wild-ui/dist');
  assert.deepEqual(readFileSync(join(dist, 'tokens.css')), readFileSync(join(workspace, 'src', 'tokens.css')),
    'tokens.css must retain the original bytes');
  const bundled = readFileSync(join(dist, 'styles.css'), 'utf8');
  assert.match(bundled, /^@import "\.\/tokens\.css";/);
  assert.doesNotMatch(bundled, /@import\s+["']\.\/styles\//);
  assert.match(bundled, /\.rw-button/);
  assert.match(bundled, /\[data-rw-recipe=product\]/);
  const layered = readFileSync(join(dist, 'styles.layered.css'), 'utf8');
  assert.match(layered, /^@layer wild-ui\.tokens, wild-ui\.components;/);
  assert.match(layered, /@layer wild-ui\.tokens \{[\s\S]+--rw-canvas:/);
  assert.match(layered, /@layer wild-ui\.components \{[\s\S]+\.rw-button/);
  assert.doesNotMatch(layered, /@import\b/);
  assert.match(layered,/\.rw-analytics-plot/);
  assert.doesNotMatch(readFileSync(join(dist,'base.css'),'utf8'),/advanced\.css/);
  assert.match(readFileSync(join(dist,'advanced.css'),'utf8'),/\.rw-edit-grid/);
}

async function verifyTailwindBuild(app) {
  writeFileSync(join(app, 'tailwind-proof.html'),
    '<link rel="stylesheet" href="/tailwind-proof.css"><div data-rw-theme="light" data-rw-wildness="standard"><button class="rw-button p-[2px]">Save</button></div>');
  writeFileSync(join(app, 'tailwind-proof.css'), [
    '@layer theme, base, wild-ui, components, utilities;',
    '@import "tailwindcss";',
    '@import "wild-ui/styles.layered.css";',
    '@source inline("p-[2px]");',
  ].join('\n'));
  writeFileSync(join(app, 'tailwind-proof.config.mjs'), [
    "import tailwind from '@tailwindcss/vite';",
    "export default { plugins: [tailwind()], build: { outDir: 'tailwind-dist', cssMinify: false, rollupOptions: { input: 'tailwind-proof.html' } } };",
  ].join('\n'));
  run(resolve(workspace, 'node_modules/vite/bin/vite.js'), ['build', '--configLoader', 'runner', '--config', 'tailwind-proof.config.mjs'], app);
  const output = join(app, 'tailwind-dist/assets');
  const css = readdirSync(output).filter(name => name.endsWith('.css')).map(name => readFileSync(join(output, name), 'utf8')).join('\n');
  // Tailwind can rewrite the prelude into separate first declarations.
  // Check effective root layer ordering, independent of that serialization.
  const layers = [...css.matchAll(/@layer\s+([\w.\s,-]+)[;{]/g)]
    .flatMap(([, names]) => names.split(',').map(name => name.trim().split('.')[0]));
  const wild = layers.indexOf('wild-ui');
  assert.ok(wild >= 0 && layers.indexOf('utilities') > wild,
    'Tailwind utilities must be declared after Wild UI: ' + [...new Set(layers)].join(', '));
  assert.match(css, /@layer wild-ui\.components \{[\s\S]+\.rw-button/);
  assert.match(css, /@layer utilities \{[\s\S]*?padding: 2px;/);
  if (process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE) {
    const { chromium } = await import('@playwright/test');
    const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE });
    try {
      const page = await browser.newPage();
      await page.setContent('<style>' + css + '</style><div data-rw-theme="light" data-rw-wildness="standard"><button class="rw-button p-[2px]">Save</button></div>');
      const styles = await page.getByRole('button', { name: 'Save' }).evaluate(node => {
        const style = getComputedStyle(node);
        return { padding: style.padding, border: style.borderTopWidth };
      });
      assert.deepEqual(styles, { padding: '2px', border: '1px' });
      console.log('Packed Tailwind v4 utility beats layered component styling in Chromium');
    } finally {
      await browser.close();
    }
  }
}

async function verifyTreeShaking(app) {
  const input = join(app, 'button-only.js');
  writeFileSync(input, "import { Button } from 'wild-ui'; console.log(Button);");
  const result = await build({
    root: app, configFile: false, logLevel: 'error',
    build: { write: false, rollupOptions: { input } },
  });
  const files = result.output.filter(chunk => chunk.type === 'chunk')
    .flatMap(chunk => Object.entries(chunk.modules).filter(([, mod]) => mod.renderedLength > 0)
      .map(([id]) => id.replaceAll('\\', '/')));
  const includes = file => files.some(id => id.endsWith('/wild-ui/dist/' + file + '.js'));
  assert.ok(includes('button'), 'Check the installed button bundle');
  for (const name of ['data-table', 'ai-chat', 'composer', 'series-plot', 'calendar', 'workflow', 'server-data-table', 'schema-form', 'chat-provider', 'pro/layout', 'pro/intelligence','advanced/grid','advanced/plots','advanced/agent','advanced/forms','suite/plot','suite/studio','suite/builder','suite/mobile','suite/window-grid','suite/dock','suite/chat']) {
    assert.ok(!includes(name), 'Unexpected module in button-only build: ' + name);
  }
  const mobileInput = join(app, 'mobile-only.js');
  writeFileSync(mobileInput, "import { ActionSheet } from 'wild-ui/mobile'; console.log(ActionSheet);");
  const mobileResult = await build({
    root: app, configFile: false, logLevel: 'error',
    build: { write: false, rollupOptions: { input: mobileInput } },
  });
  const mobileFiles = mobileResult.output.filter(chunk => chunk.type === 'chunk')
    .flatMap(chunk => Object.entries(chunk.modules).filter(([, mod]) => mod.renderedLength > 0)
      .map(([id]) => id.replaceAll('\\', '/')));
  const mobileIncludes = file => mobileFiles.some(id => id.endsWith('/wild-ui/dist/' + file + '.js'));
  assert.ok(mobileIncludes('suite/mobile'), 'Check the wild-ui/mobile bundle');
  for (const name of ['data-table', 'ai-chat', 'composer', 'calendar', 'workspace/matrix']) {
    assert.ok(!mobileIncludes(name), 'Unexpected module in mobile-only build: ' + name);
  }
}

try {
  run(pm, ['run', 'build'], workspace);
  const packArgs = isPnpm
    ? ['pack', '--json', '--pack-destination', scratch]
    : ['pack', '--ignore-scripts', '--json', '--pack-destination', scratch];
  const packed = JSON.parse(run(pm, packArgs, workspace, true));
  const archive = Array.isArray(packed) ? packed[0] : packed;
  const tarball = resolve(scratch, archive.filename);
  for (const major of [18, 19]) {
    const app = join(scratch, 'react-' + major);
    mkdirSync(app);
    writeFileSync(join(app, 'package.json'), JSON.stringify({ name: 'wild-ui-pack-consumer-' + major, private: true, type: 'module' }));
    const installArgs = isPnpm
      ? ['add', '--ignore-scripts', tarball, 'react@' + major, 'react-dom@' + major, '@types/react@' + major, '@types/react-dom@' + major]
      : ['install', '--ignore-scripts', '--no-audit', '--no-fund', tarball, 'react@' + major, 'react-dom@' + major, '@types/react@' + major, '@types/react-dom@' + major];
    if (major === 19) installArgs.push('tailwindcss@4.3.3', '@tailwindcss/vite@4.3.3');
    run(pm, installArgs, app);
    verifyPackedStyles(app);
    const verify=join(app,'wild-entries.mjs');
    writeFileSync(verify,[
      'import {createRegistry} from "wild-ui/core";',
      'import {WildProvider} from "wild-ui/platform";',
      'import {messageJournal} from "wild-ui/production";',
      'import {Composer} from "wild-ui/ai";',
      'import {DataTable} from "wild-ui/data";',
      'import {SchemaForm} from "wild-ui/forms";',
      'import {CodeEditor} from "wild-ui/editor";',
      'import {ActionSheet} from "wild-ui/mobile";',
      'import {Button} from "wild-ui";',
      'import {Button as Previous} from "wild-ui/v1";',
      'if(Previous!==Button||![createRegistry,WildProvider,messageJournal,Composer,DataTable,SchemaForm,CodeEditor,ActionSheet].every(f=>typeof f==="function"))throw Error("Invalid subpaths");'
    ].join('\n'));
    run(verify,[],app);
    const core=await import(pathToFileURL(join(app,'node_modules/wild-ui/dist/platform/core.js')));
    assert.equal(core.createSystem().density,'comfortable');
    const platform=await import(pathToFileURL(join(app,'node_modules/wild-ui/dist/platform/react.js')));
    assert.equal(typeof platform.StudioBuilder,'function');
    const production=await import(pathToFileURL(join(app,'node_modules/wild-ui/dist/production/index.js')));
    assert.equal(typeof production.StructuredQueryBuilder,'function');
    assert.equal(typeof production.advance,'function');
    if (major === 19) await verifyTailwindBuild(app);
    const cli = join(app, 'node_modules/wild-ui/cli/wild-ui.mjs');
    run(cli, ['add', 'Button', 'Tree', 'ServerDataTable', 'GenerativeUI', 'AppLayout'], app);
    const doctorReport = JSON.parse(run(cli,['doctor'],app,true));
    assert.ok(doctorReport.components>100);
    assert.ok(Array.isArray(doctorReport.checks) && doctorReport.checks.length>=4);
    for(const name of ['router','next'])run(cli,['init',name,name],app);
    assert.equal(JSON.parse(run(cli,['theme','forest'],app,true)).brand.value,'#20644b');
    const manifest=join(app,'admin','package.json');
    for (const name of ['admin','board','chat','admin-workspace','ai-workspace','editor-workspace']) {
      run(cli, ['init', name, name], app);
      run(resolve(workspace, 'node_modules/vite/bin/vite.js'), ['build', '--configLoader', 'runner', '--logLevel','error'], join(app,name));
    }
    const before=readFileSync(manifest,'utf8');
    assert.equal(JSON.parse(run(cli,['upgrade','--dry-run'],join(app,'admin'),true)).write,false);
    assert.equal(readFileSync(manifest,'utf8'),before);
    const probe = spawnSync(process.execPath, [cli,'mcp'], { cwd:app, encoding:'utf8', timeout:30000,
      input:JSON.stringify({jsonrpc:'2.0',id:1,method:'tools/call',params:{name:'get_component',arguments:{name:'SchemaFormPro'}}})+'\n' });
    if(probe.error)throw probe.error;
    assert.equal(probe.status,0,probe.stderr);
    assert.equal(JSON.parse(JSON.parse(probe.stdout).result.content[0].text).name,'SchemaFormPro');
    const {respond}=await import(pathToFileURL(join(app,'node_modules/wild-ui/cli/server.mjs')).href);
    const invoke=(name,args)=>JSON.parse(respond({jsonrpc:'2.0',id:1,method:'tools/call',params:{name,arguments:args}}).result.content[0].text);
    assert.deepEqual(invoke('validate_props',{name:'Button',props:{variant:'wrong',obsolete:true}}).issues,['Invalid value: variant','Undocumented: obsolete']);
    assert.ok(invoke('recommend_components',{query:'AI processing'}).components.includes('ChatWorkspace'));
    assert.match(invoke('generate_page',{query:'文件编辑'}).code,/ArtifactFiles/);
    const previous=JSON.parse(before);
    previous.dependencies['wild-ui']='^1.0.0';
    writeFileSync(manifest, JSON.stringify(previous));
    const changed=JSON.parse(run(cli,['upgrade','--write'],join(app,'admin'),true));
    assert.equal(changed.after,'^'+JSON.parse(before).dependencies['wild-ui']);
    assert.equal(JSON.parse(readFileSync(manifest,'utf8')).dependencies['wild-ui'],changed.after);
    run(cli, ['add', 'Button'], app);
    writeFileSync(join(app, 'src/ui/Button.ts'), "export { Button } from 'wild-ui/dist/button.js';");
    run(cli, ['migrate', 'Button'], app);
    writeFileSync(join(app, 'tsconfig.json'), JSON.stringify({ compilerOptions: {
      strict: true, target: 'ES2022', lib: ['ES2022', 'DOM'], module: 'ESNext', moduleResolution: 'Bundler',
      jsx: 'react-jsx', noEmit: true, skipLibCheck: false,
    }, include: ['main.tsx','src/ui/*.ts'] }));
    writeFileSync(join(app, 'index.html'), '<main id="root"></main><script type="module" src="/main.tsx"></script>');
    writeFileSync(join(app, 'main.tsx'), [
      "import { Composer as ControlledComposer } from 'wild-ui/components/composer';",
      "import { DiffView as DocumentPreview } from 'wild-ui/v1';",
      "const controlled = <ControlledComposer busy value={{text:'hello'}} onChange={()=>{}} onSend={()=>{}} onEnqueue={d=>void d.text} onInterruptRequest={d=>void d.references} onCommandSelect={c=>c.name==='review'}/>;",
      "const preview = <DocumentPreview readOnly kind='text' before='a' after='b'/>;",
      "import { DataGrid } from 'wild-ui/components/advanced/grid'; console.log(DataGrid);",
      "import { createRoot } from 'react-dom/client';",
      "import { Theme, Dialog, DropdownMenu, Toast, Field, Pagination, DataTable, BulkActions, Popover, Tooltip, InlineCitation, Reasoning, Queue, Task, Message, MessageScroller, ModelSelector, Tool, Alert, Empty, Spinner, Chat, Confirmation, FileTree, Context, Plan, Checkpoint, TestResults, StackTrace, Terminal, Subagent, ChainOfThought, Breadcrumb, Separator, Kbd, Collapsible, Toggle, ToggleGroup, AlertDialog, Sheet, Avatar, AspectRatio, ButtonGroup, ScrollArea, Calendar, DatePicker, CodeBlock, Label, Table, useToast } from 'wild-ui';",
      "import { Input, NumberInput, Textarea, IconButton, CardHeader, AlertDescription, SelectRoot, SelectTrigger, TabsList, TabsTrigger, TabsContent, toast } from 'wild-ui';",
      "import { Direction, Item, Marker, Typography, InputOTP, ContextMenu, HoverCard } from 'wild-ui';",
      "import { Carousel, Resizable, Menubar, NavigationMenu, Bubble, MessageNotice, Chart, Trace, Questionnaire, NativeSelect } from 'wild-ui';",
      "import 'wild-ui/styles.css';",
      "function Actions() { const toast = useToast(); return <><Field label='Title' required>{attrs => <input {...attrs} />}</Field>",
      "<DropdownMenu.Root><DropdownMenu.Trigger>Menu</DropdownMenu.Trigger><DropdownMenu.Content><DropdownMenu.Item onClick={() => toast.add({ title: 'Saved' })}>Save</DropdownMenu.Item></DropdownMenu.Content></DropdownMenu.Root>",
      "<Dialog.Root><Dialog.Trigger>Open</Dialog.Trigger><Dialog.Content><Dialog.Title>Title</Dialog.Title><Dialog.Description>Details</Dialog.Description><Dialog.Close>Close</Dialog.Close></Dialog.Content></Dialog.Root></>; }",
      "createRoot(document.getElementById('root')!).render(<Theme wildness='wild' style={{ '--rw-accent': 'tomato' }}><Toast.Provider><Pagination page={1} pageCount={3} onPageChange={() => {}} /><DataTable caption='Models' columns={[{ id: 'name', header: 'Name', cell: row => row.name }]} rows={[{ id: 'demo', name: 'Demo' }]} getRowId={row => row.id} /><BulkActions selectedCount={0} actions={null} /><Popover.Root><Popover.Trigger>Export</Popover.Trigger><Popover.Content><Popover.Title>Options</Popover.Title><Popover.Close>Close</Popover.Close></Popover.Content></Popover.Root><Tooltip.Root><Tooltip.Trigger>Help</Tooltip.Trigger><Tooltip.Content>Details</Tooltip.Content></Tooltip.Root><InlineCitation label='[1]' title='Reference' /><Reasoning>Reviewed</Reasoning><Task title='Render' state='running' progress={42} /><Queue items={[{ id: 'render', title: 'Render', state: 'done' }]} /><MessageScroller><Message role='assistant'>Ready</Message></MessageScroller><ModelSelector items={[]} value={null} onValueChange={() => {}} /><Tool title='Validate' state='queued' /><Alert title='Saved' tone='success' /><Empty title='No results' /><Spinner label='Working' /><Chat composer={<textarea aria-label='Prompt' />}>Hello</Chat><Confirmation title='Confirm' onDecision={() => {}}>Preview only</Confirmation><FileTree nodes={[]} onSelect={() => {}} /><Context usedTokens={10} maxTokens={100} /><Plan title='Publish' steps={[]} /><Checkpoint title='Draft' impact='Retain inputs' onRestore={() => {}} /><TestResults title='Verification' results={[]} /><StackTrace title='Error' message='Sanitized' frames={[]} /><Terminal title='Output' lines={[]} /><Subagent title='Review' agent='QA' state='queued' assignment='Check label' /><ChainOfThought title='Public events' events={[]} /><Breadcrumb items={[{id:'home',label:'Home'}]} /><Separator /><Kbd>K</Kbd><Collapsible.Root><Collapsible.Trigger>More</Collapsible.Trigger><Collapsible.Panel>Panel</Collapsible.Panel></Collapsible.Root><ToggleGroup aria-label='Format'><Toggle value='bold'>Bold</Toggle></ToggleGroup><AlertDialog.Root><AlertDialog.Trigger>Delete</AlertDialog.Trigger></AlertDialog.Root><Sheet.Root><Sheet.Trigger>Details</Sheet.Trigger></Sheet.Root><Avatar name='Editor' initials='E' /><AspectRatio>Cover</AspectRatio><ButtonGroup>Actions</ButtonGroup><ScrollArea label='History'>Items</ScrollArea><Calendar value='2026-12-14' /><DatePicker label='Delivery' value={null} onValueChange={() => {}} /><CodeBlock label='JSON' code='{}' /><Label htmlFor='name'>Name</Label><Table label='Usage'><Table.Body><Table.Row><Table.Cell>64</Table.Cell></Table.Row></Table.Body></Table><Direction direction='rtl'><ul><Item title='Cover' actions={<Marker tone='success'>Ready</Marker>} /></ul><Typography>Notes</Typography></Direction><InputOTP name='otp' label='Code' /><ContextMenu.Root><ContextMenu.Trigger>Actions</ContextMenu.Trigger></ContextMenu.Root><HoverCard.Root><HoverCard.Trigger href='#help'>Help</HoverCard.Trigger></HoverCard.Root><Carousel label='Covers' slides={[]} /><Resizable label='Split' primary='Edit' secondary='Preview' /><Menubar.Root aria-label='Commands'/><NavigationMenu.Root aria-label='Navigation'/><Bubble author='Editor'>Note</Bubble><MessageNotice title='Notice'>Message</MessageNotice><Chart label='Totals' data={[]} /><Trace label='Operations' spans={[]} /><Questionnaire label='Feedback' questions={[]} onSubmit={() => {}} /><NativeSelect label='Format' name='format' options={[]} /><Actions /><Toast.Viewport /></Toast.Provider></Theme>);",
    ].join('\n'));
    writeFileSync(join(app, 'assert.mjs'), [
      "import assert from 'node:assert/strict';",
      "import { existsSync } from 'node:fs';",
      "import { version, createElement } from 'react';",
      "import { Composer, DiffView } from 'wild-ui';",
      "import { renderToString } from 'react-dom/server';",
      "import { Theme, Field, Dialog, DropdownMenu, Toast, Pagination, DataTable, BulkActions, Popover, Tooltip, InlineCitation, Reasoning, Queue, Task, Message, MessageScroller, ModelSelector, Tool, Alert, Empty, Spinner, Chat, Confirmation, FileTree, Context, Plan, Checkpoint, TestResults, StackTrace, Terminal, Subagent, ChainOfThought, Breadcrumb, Separator, Kbd, Collapsible, Toggle, ToggleGroup, AlertDialog, Sheet, Avatar, AspectRatio, ButtonGroup, ScrollArea, Calendar, DatePicker, CodeBlock, Label, Table, useToast } from 'wild-ui';",
      "import { Input, NumberInput, Textarea, IconButton, CardHeader, AlertDescription, SelectRoot, SelectTrigger, TabsList, TabsTrigger, TabsContent, toast } from 'wild-ui';",
      "import { Direction, Item, Marker, Typography } from 'wild-ui';",
      "assert.match(renderToString(createElement(Composer,{busy:true,onEnqueue(){},value:{text:'draft'},onChange(){},onSend(){}})),/排队/);",
      "assert.doesNotMatch(renderToString(createElement(DiffView,{kind:'text',before:'a',after:'b',readOnly:true})),/采纳|驳回/);",
      "assert.equal(version.split('.')[0], process.argv[2]);",
      "import { LocaleProvider } from 'wild-ui';",
      "const localized = renderToString(createElement(LocaleProvider, { locale: 'zh-CN' }, createElement(Theme, { density: 'compact' }, createElement(Pagination, { page: 1, pageCount: 2, onPageChange() {} }))));",
      "assert.match(localized, /下一页/);",
      "assert.match(localized, /data-rw-density=\"compact\"/);",
      "import { AIChat, AdvancedFilter, Artifact, ConversationHistory, SavedViews, Upload, downloadCsv, estimateTokens, matchesFilter, tableCsv, useFormList, validFilter } from 'wild-ui';",
      "assert.ok(AIChat && AdvancedFilter && ConversationHistory && SavedViews && Upload && downloadCsv && matchesFilter && useFormList && validFilter);",
      "assert.equal(estimateTokens('abcd'), 1);",
      "assert.ok(tableCsv([1], [{ id: 'a', header: 'Count', value: n => n }]).includes('Count'));",
      "assert.match(renderToString(createElement(Artifact, { part: { type: 'artifact', kind: 'json', title: 'JSON preview', id: 'a', version: 1, content: '{}' } })), /JSON preview/);",
      "import { InputOTP, ContextMenu, HoverCard } from 'wild-ui';",
      "import { Carousel, Resizable, Menubar, NavigationMenu, Bubble, MessageNotice, Chart, Trace, Questionnaire, NativeSelect } from 'wild-ui';",
      "assert.ok(Input && NumberInput && Textarea && IconButton && CardHeader && AlertDescription && SelectRoot && SelectTrigger && TabsList && TabsTrigger && TabsContent && toast.promise);",
      "assert.ok(Direction && Item && Marker && Typography && InputOTP && ContextMenu.Content && HoverCard.Content);",
      "assert.ok(Carousel && Resizable && Menubar.Menu && NavigationMenu.Popup && Bubble && MessageNotice && Chart && Trace && Questionnaire && NativeSelect);",
      "assert.ok(Dialog.Content && DropdownMenu.Item && Toast.Viewport && Pagination && DataTable && BulkActions && Popover.Content && Tooltip.Content && InlineCitation && Reasoning && Queue && Task && Message && MessageScroller && ModelSelector && Tool && Alert && Empty && Spinner && Chat && Confirmation && FileTree && Context && Plan && Checkpoint && TestResults && StackTrace && Terminal && Subagent && ChainOfThought && Breadcrumb && Separator && Kbd && Collapsible.Panel && Toggle && ToggleGroup && AlertDialog.Content && Sheet.Content && Avatar && AspectRatio && ButtonGroup && ScrollArea && Calendar && DatePicker && CodeBlock && Label && Table.Body && useToast);",
      "for (const css of ['styles.css', 'tokens.css', 'styles.layered.css']) assert.ok(existsSync(new URL(import.meta.resolve('wild-ui/' + css))));",
      "assert.match(renderToString(createElement(Theme, { wildness: 'wild' }, createElement(Field, { label: 'Title', children: attrs => createElement('input', attrs) }))), /data-rw-wildness=\"wild\"/);",
    ].join('\n'));
    run(resolve(workspace, 'node_modules/typescript/bin/tsc'), ['--project', join(app, 'tsconfig.json')], app);
    run(resolve(workspace, 'node_modules/vite/bin/vite.js'), ['build', '--configLoader', 'runner', '--logLevel','error'], app);
    run(join(app, 'assert.mjs'), [String(major)], app);
    await verifyTreeShaking(app);
    copyFileSync(join(workspace, 'scripts/verify-hydration.mjs'), join(app, 'verify-hydration.mjs'));
    run(join(app, 'verify-hydration.mjs'), [join(workspace, 'package.json')], app);
    console.log('Packed consumer verified: React ' + major);
  }
} finally {
  rmSync(scratch, { recursive: true, force: true });
}

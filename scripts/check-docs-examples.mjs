import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
import { createServer } from 'vite';

const normalizePath = path => path.replaceAll('\\', '/');
const root = normalizePath(fileURLToPath(new URL('../', import.meta.url)));
const read = path => readFileSync(join(root, path), 'utf8');
const virtualFiles = new Map();
const virtualDirectories = new Set();
function setFile(path, contents) {
  const file = normalizePath(resolve(root, path));
  virtualFiles.set(file, contents);
  for (let current = normalizePath(dirname(file)); current.startsWith(root); ) {
    virtualDirectories.add(current);
    const parent = normalizePath(dirname(current));
    if (parent === current) break;
    current = parent;
  }
  return file;
}

function failOnDiagnostics(diagnostics) {
  if (!diagnostics.length) return;
  console.error(ts.formatDiagnosticsWithColorAndContext(diagnostics, {
    getCanonicalFileName: name => name,
    getCurrentDirectory: () => root,
    getNewLine: () => '\n',
  }));
  process.exitCode = 1;
}

// Create the same declarations that the package exports, without writing to dist.
// The consumer program resolves "wild-ui" through package.json, rather than an
// alias that could accidentally make unpublished exports appear usable.
const buildFile = join(root, 'tsconfig.build.json');
const build = ts.getParsedCommandLineOfConfigFile(buildFile, {
  noEmit: false,
  emitDeclarationOnly: true,
}, { ...ts.sys, onUnRecoverableConfigFileDiagnostic: item => failOnDiagnostics([item]) });
const declarationProgram = ts.createProgram(build.fileNames, build.options);
const emitted = declarationProgram.emit(undefined, (path, source) => setFile(path, source));
failOnDiagnostics([...build.errors, ...ts.getPreEmitDiagnostics(declarationProgram), ...emitted.diagnostics]);
if (emitted.emitSkipped || process.exitCode) throw new Error('Could not generate the public declarations');

const server = await createServer({
  root, configFile: false, appType: 'custom', esbuild: { jsx: 'automatic' },
  server: { middlewareMode: true, hmr: false },
  optimizeDeps: { noDiscovery: true, include: [] },
});
try {
  const { catalog, defaults } = await server.ssrLoadModule('/demo/catalog.tsx');
  const { snippet, exportName } = await server.ssrLoadModule('/demo/docs-snippet.ts');
  const { examples } = await server.ssrLoadModule('/demo/api-examples.tsx');
  const { createStandalone, selectSource } = await server.ssrLoadModule('/demo/live-reference-source.ts');
  const runtimeExamples = Object.keys(examples);
  const alone = createStandalone(read('demo/api-examples.tsx'));

  const { standalone: homeSnippet } = await server.ssrLoadModule('/demo/home-showcase.tsx');
  const { sets, buttonSnippet } = await server.ssrLoadModule('/demo/docs-detail.tsx');
  const sources = [];
  const examplesSeen = new Set();
  function add(section, name, code) {
    if (!code?.trim()) throw new Error('Missing code: ' + section + '/' + name);
    const exampleId = section + '/' + name;
    if (examplesSeen.has(exampleId)) throw new Error('Duplicate example: ' + exampleId);
    examplesSeen.add(exampleId);
    // TextArea and Textarea are separate exports despite the casing difference.
    const path = join('.docs-snippet-check', section, sources.length + '-' + name + '.tsx');
    sources.push(setFile(path, code));
  }

  const publish = JSON.parse(read('package.json'));
  const cssNames = Object.keys(publish.exports).filter(name => name.endsWith('.css'));
  sources.push(setFile('.docs-snippet-check/published-styles.d.ts', cssNames.map(name =>
    'declare module ' + JSON.stringify(publish.name + name.slice(1)) + ';',
  ).join('\n')));

  const alternate = { disabled: true, variant: 'danger', size: 'lg', loading: true,
    invalid: true, checked: true, value: 31, tone: 'danger', skeleton: 'table' };
  for (const spec of catalog) {
    const name = exportName(spec);
    if (!Object.hasOwn(examples, name)) throw new Error('Catalog export has no API example: ' + name);
    const initial = snippet(spec, defaults);
    for (const control of spec.controls) {
      const modified = snippet(spec, { ...defaults, [control]: alternate[control] });
      if (modified === initial) throw new Error(spec.id + ': the example does not show control ' + control);
    }
    add('catalog', spec.id, initial);
    add('catalog-alternate', spec.id, snippet(spec, { ...defaults, ...alternate }, 'dark', 'standard', true));
  }
  for (const name of runtimeExamples) {
    add('api', name, alone(name, {}, 'zh-CN', 'light', 'comfortable'));
    add('api-business', name, alone(name, {}, 'en-US', 'dark', 'compact', 'business', 'Badge'));
    add('api-advanced', name, alone(name, {}, 'zh-CN', 'light', 'comfortable', 'advanced', 'Badge'));
  }
  add('api-advanced', 'Button-props', alone('Button', { variant: 'danger', disabled: true }, 'en-US', 'dark', 'compact', 'advanced', 'Input'));
  add('api-advanced', 'Composer-props', alone('Composer', { disabled: true }, 'zh-CN', 'light', 'comfortable', 'advanced', 'Badge'));
  add('select', 'project', selectSource(read('demo/select-example-project.tsx'), 'ProjectPicker'));
  add('select', 'formats', selectSource(read('demo/select-example-formats.tsx'), 'FormatPicker', 'dark', 'standard', 'compact'));
  for (const name of ['keys', 'poster', 'plot']) {
    add('home', name, homeSnippet(read('demo/home-example-' + name + '.tsx'), 'light', 'wild'));
  }
  for (const [index, group] of sets.entries()) {
    add('button-variants', String(index + 1), buttonSnippet(group.options, 'dark', 'wild'));
  }
  const options = {
    target: ts.ScriptTarget.ES2022,
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    jsx: ts.JsxEmit.ReactJSX,
    strict: true, noUncheckedSideEffectImports: true, skipLibCheck: true, noEmit: true,
    types: ['react'],
  };
  const host = ts.createCompilerHost(options);
  const { readFile, fileExists, directoryExists } = host;
  host.getCurrentDirectory = () => root;
  host.readFile = path => virtualFiles.get(normalizePath(path)) ?? readFile(path);
  host.fileExists = path => virtualFiles.has(normalizePath(path)) || fileExists(path);
  host.directoryExists = path => virtualDirectories.has(normalizePath(path)) || directoryExists(path);
  const program = ts.createProgram(sources, options, host);
  const diagnostics = ts.getPreEmitDiagnostics(program);
  failOnDiagnostics(diagnostics);
  const declarationFile = program.getSourceFile(normalizePath(resolve(root, publish.exports['.'].types)));
  if (!declarationFile) throw new Error('Examples did not resolve the public package declaration');
  const checker = program.getTypeChecker();
  const publicComponents = checker.getExportsOfModule(checker.getSymbolAtLocation(declarationFile)).filter(entry => {
    if (!/^[A-Z]/.test(entry.name) || entry.declarations?.some(node => node.isTypeOnly)) return false;
    const target = entry.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(entry) : entry;
    return Boolean(target.flags & ts.SymbolFlags.Value);
  }).map(entry => entry.name);
  const missing = publicComponents.filter(name => !Object.hasOwn(examples, name));
  const extras = runtimeExamples.filter(name => !publicComponents.includes(name));
  if (missing.length || extras.length) {
    throw new Error('Public component coverage: missing [' + missing.join(', ') + '], extra [' + extras.join(', ') + ']');
  }
  if (!diagnostics.length) console.log('Checked ' + (sources.length - 1) + ' copyable Wild UI examples with TypeScript ' + ts.version + '.');
} finally {
  await server.close();
}

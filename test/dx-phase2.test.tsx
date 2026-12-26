// @vitest-environment node
import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';
import * as root from '../src/index.js';
import * as ai from '../src/entries/ai.js';
import * as data from '../src/entries/data.js';
import * as forms from '../src/entries/forms.js';
import * as editor from '../src/entries/editor.js';
import * as mobile from '../src/entries/mobile.js';

type AuditIssue = { line: number; issue: string };
type DoctorCheck = { id: string; status: 'pass' | 'warn' | 'error' | 'info'; message: string; hint?: string };
type DoctorReport = {
  ok: boolean;
  checks: DoctorCheck[];
  summary: { filesScanned: number; errors: number; warnings: number; deprecatedCount: number; unknownTokenCount: number };
};
type McpReply = { result: { content: Array<{ text: string }> } };

function runCliModule<T>(rel: string, expr: string, payload?: unknown): T {
  const url = JSON.stringify(pathToFileURL(resolve(rel)).href);
  const input = payload === undefined ? undefined : JSON.stringify(payload);
  const out = execFileSync(
    process.execPath,
    [
      '--input-type=module',
      '-e',
      `import { readFileSync } from 'node:fs'; const mod = await import(${url}); const input = ${input === undefined ? 'undefined' : 'JSON.parse(readFileSync(0, "utf8"))'}; console.log(JSON.stringify(await (${expr})));`,
    ],
    { encoding: 'utf8', input },
  );
  return JSON.parse(out) as T;
}

const deprecatedComponents = ['Select', 'TextArea', 'TextField', 'PromptInput', 'MessageList'] as const;
const preferredComponents = ['ThemedSelect', 'Textarea', 'Input', 'Composer'] as const;

describe('Phase 2 domain subpaths', () => {
  it('declares all domain subpath exports in package.json', () => {
    const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
    for (const sub of ['ai', 'data', 'forms', 'editor', 'mobile']) {
      expect(pkg.exports[`./${sub}`]).toEqual({
        types: `./dist/entries/${sub}.d.ts`,
        import: `./dist/entries/${sub}.js`,
      });
    }
  });

  it('re-exports the exact same references as the root entry', () => {
    expect(ai.Composer).toBe(root.Composer);
    expect(ai.ChatWorkspace).toBe(root.ChatWorkspace);
    expect(ai.AgentStudio).toBe(root.AgentStudio);
    expect(ai.RichMarkdown).toBe(root.RichMarkdown);
    expect(ai.indexedChatStorage).toBe(root.indexedChatStorage);

    expect(data.DataTable).toBe(root.DataTable);
    expect(data.ServerDataTable).toBe(root.ServerDataTable);
    expect(data.MatrixGrid).toBe(root.MatrixGrid);
    expect(data.InteractivePlot).toBe(root.InteractivePlot);
    expect(data.DashboardPro).toBe(root.DashboardPro);
    expect(data.workbook).toBe(root.workbook);

    expect(forms.Input).toBe(root.Input);
    expect(forms.Textarea).toBe(root.Textarea);
    expect(forms.ThemedSelect).toBe(root.ThemedSelect);
    expect(forms.SchemaForm).toBe(root.SchemaForm);
    expect(forms.FormDesigner).toBe(root.FormDesigner);
    expect(forms.FormStudio).toBe(root.FormStudio);

    expect(editor.CodeBlock).toBe(root.CodeBlock);
    expect(editor.DiffView).toBe(root.DiffView);
    expect(editor.FileTree).toBe(root.FileTree);
    expect(editor.CodeEditor).toBe(root.CodeEditor);
    expect(editor.EditorWorkspace).toBe(root.EditorWorkspace);

    expect(mobile.ActionSheet).toBe(root.ActionSheet);
    expect(mobile.LongPressMenu).toBe(root.LongPressMenu);
    expect(mobile.KeyboardViewport).toBe(root.KeyboardViewport);
  });
});

describe('Phase 2 deprecation metadata and tooling', () => {
  it('propagates @deprecated tags into dist/api.json and dist/llms.txt', () => {
    const api = JSON.parse(readFileSync('dist/api.json', 'utf8')) as {
      entries: Array<{ name: string; deprecated?: string | boolean }>;
    };
    const byName = new Map(api.entries.map(e => [e.name, e]));
    for (const name of deprecatedComponents) {
      const entry = byName.get(name);
      expect(entry?.deprecated, `${name} should be deprecated`).toBeTruthy();
    }
    for (const name of preferredComponents) {
      const entry = byName.get(name);
      expect(entry?.deprecated, `${name} should not be deprecated`).toBeFalsy();
    }

    const llms = readFileSync('dist/llms.txt', 'utf8');
    expect(llms).toContain('## Domain Subpaths (2.x)');
    expect(llms).toContain('wild-ui/ai');
    expect(llms).toContain('wild-ui/mobile');
    expect(llms).toContain('[DEPRECATED:');
  });

  it('flags deprecated imports via cli/audit.mjs across root and domain subpaths', () => {
    const source = [
      "import { Select, ThemedSelect } from 'wild-ui';",
      "import { TextArea } from 'wild-ui/forms';",
      "import { PromptInput } from 'wild-ui/ai';",
      '<ThemedSelect label="Mode" options={[]} />',
    ].join('\n');
    const issues = runCliModule<AuditIssue[]>('cli/audit.mjs', 'mod.analyze(input)', source).map(
      x => x.issue,
    );
    expect(issues.some(i => i.includes('Deprecated: Select'))).toBe(true);
    expect(issues.some(i => i.includes('Deprecated: TextArea'))).toBe(true);
    expect(issues.some(i => i.includes('Deprecated: PromptInput'))).toBe(true);
    expect(issues.some(i => i.startsWith('Deprecated: ThemedSelect'))).toBe(false);
  });

  it('reports deprecated components in MCP validate_props and search_components', () => {
    const call = (name: string, args: Record<string, unknown>) =>
      JSON.parse(
        runCliModule<McpReply>('cli/server.mjs', 'mod.respond(input)', {
          jsonrpc: '2.0',
          id: 1,
          method: 'tools/call',
          params: { name, arguments: args },
        }).result.content[0].text,
      );

    const validated = call('validate_props', { name: 'PromptInput', props: {} });
    expect(validated.issues.some((x: string) => x.includes('Deprecated component: PromptInput'))).toBe(true);

    const preferred = call('validate_props', { name: 'Button', props: {} });
    expect(preferred.issues.some((x: string) => x.includes('Deprecated component:'))).toBe(false);

    const hits = call('search_components', { query: 'PromptInput' }) as Array<{
      name: string;
      deprecated?: string | boolean;
    }>;
    expect(hits.find(h => h.name === 'PromptInput')?.deprecated).toBeTruthy();
  });
});

describe('Phase 2 wild-ui doctor diagnostics', () => {
  const dirs: string[] = [];
  function makeTempApp(files: Record<string, string>) {
    const dir = mkdtempSync(join(tmpdir(), 'wild-doctor-'));
    dirs.push(dir);
    for (const [rel, content] of Object.entries(files)) {
      const full = join(dir, rel);
      mkdirSync(join(full, '..'), { recursive: true });
      writeFileSync(full, content);
    }
    return dir;
  }
  const runDoctor = (dir: string) =>
    runCliModule<DoctorReport>('cli/doctor.mjs', 'mod.doctor(input)', dir);

  afterEach(() => {
    while (dirs.length) {
      rmSync(dirs.pop()!, { recursive: true, force: true });
    }
  });

  const pkgVersion = JSON.parse(readFileSync('package.json', 'utf8')).version as string;

  it('passes a healthy project using wild-ui/styles.css', () => {
    const dir = makeTempApp({
      'package.json': JSON.stringify({
        dependencies: { react: '^19.0.0', 'react-dom': '^19.0.0', 'wild-ui': `^${pkgVersion}` },
      }),
      'src/App.tsx': [
        "import { Button } from 'wild-ui';",
        "import 'wild-ui/styles.css';",
        'export const App = () => <Button>OK</Button>;',
      ].join('\n'),
    });
    const result = runDoctor(dir);
    expect(result.ok).toBe(true);
    expect(result.summary.errors).toBe(0);
    expect(result.summary.warnings).toBe(0);
    expect(result.checks.find(c => c.id === 'css-entry')?.status).toBe('pass');
    expect(result.checks.find(c => c.id === 'react-peer')?.status).toBe('pass');
  });

  it('validates Tailwind v4 @layer ordering for both valid and invalid setups', () => {
    const validDir = makeTempApp({
      'package.json': JSON.stringify({
        dependencies: {
          react: '^19.0.0',
          'react-dom': '^19.0.0',
          'wild-ui': `^${pkgVersion}`,
          tailwindcss: '^4.0.0',
        },
      }),
      'src/app.css': [
        '@layer theme, base, wild-ui, components, utilities;',
        '@import "tailwindcss";',
        '@import "wild-ui/styles.layered.css";',
      ].join('\n'),
    });
    expect(runDoctor(validDir).checks.find(c => c.id === 'tailwind-layer')?.status).toBe('pass');

    const badDir = makeTempApp({
      'package.json': JSON.stringify({
        dependencies: {
          react: '^19.0.0',
          'react-dom': '^19.0.0',
          'wild-ui': `^${pkgVersion}`,
          tailwindcss: '^4.0.0',
        },
      }),
      'src/app.css': [
        '@layer utilities, wild-ui;',
        '@import "tailwindcss";',
        '@import "wild-ui/styles.layered.css";',
      ].join('\n'),
    });
    const bad = runDoctor(badDir);
    expect(bad.ok).toBe(false);
    expect(bad.checks.find(c => c.id === 'tailwind-layer')?.status).toBe('error');
  });

  it('flags conflicting CSS entries and incompatible React peer versions', () => {
    const dir = makeTempApp({
      'package.json': JSON.stringify({
        dependencies: { react: '^17.0.2', 'react-dom': '^17.0.2', 'wild-ui': `^${pkgVersion}` },
      }),
      'src/main.tsx': [
        "import 'wild-ui/styles.css';",
        "import 'wild-ui/styles.layered.css';",
      ].join('\n'),
    });
    const result = runDoctor(dir);
    expect(result.ok).toBe(false);
    expect(result.checks.find(c => c.id === 'react-peer')?.status).toBe('error');
    expect(result.checks.find(c => c.id === 'css-entry')?.status).toBe('error');
  });

  it('warns on deprecated component imports and unknown --rw-* tokens', () => {
    const dir = makeTempApp({
      'package.json': JSON.stringify({
        dependencies: { react: '^19.0.0', 'react-dom': '^19.0.0', 'wild-ui': `^${pkgVersion}` },
      }),
      'src/Legacy.tsx': [
        "import { TextField } from 'wild-ui/forms';",
        "import 'wild-ui/styles.css';",
        "export const color = 'var(--rw-does-not-exist)';",
        'export const Legacy = () => <TextField label="Name" />;',
      ].join('\n'),
    });
    const result = runDoctor(dir);
    expect(result.ok).toBe(true);
    expect(result.summary.deprecatedCount).toBe(1);
    expect(result.summary.unknownTokenCount).toBe(1);
    expect(result.checks.find(c => c.id === 'deprecated-apis')?.status).toBe('warn');
    expect(result.checks.find(c => c.id === 'unknown-tokens')?.status).toBe('warn');
  });
});

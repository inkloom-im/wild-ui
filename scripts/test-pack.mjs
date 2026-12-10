import { spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const npm = process.env.npm_execpath;
if (!npm) throw new Error('Run through npm run test:pack.');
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

try {
  run(npm, ['run', 'build'], workspace);
  const [archive] = JSON.parse(run(npm, ['pack', '--ignore-scripts', '--json', '--pack-destination', scratch], workspace, true));
  const tarball = join(scratch, archive.filename);
  for (const major of [18, 19]) {
    const app = join(scratch, 'react-' + major);
    mkdirSync(app);
    writeFileSync(join(app, 'package.json'), JSON.stringify({ name: 'wild-ui-pack-consumer-' + major, private: true, type: 'module' }));
    run(npm, ['install', '--ignore-scripts', '--no-audit', '--no-fund', tarball, 'react@' + major,
      'react-dom@' + major, '@types/react@' + major, '@types/react-dom@' + major], app);
    writeFileSync(join(app, 'tsconfig.json'), JSON.stringify({ compilerOptions: {
      strict: true, target: 'ES2022', lib: ['ES2022', 'DOM'], module: 'ESNext', moduleResolution: 'Bundler',
      jsx: 'react-jsx', noEmit: true, skipLibCheck: false,
    }, include: ['main.tsx'] }));
    writeFileSync(join(app, 'index.html'), '<main id="root"></main><script type="module" src="/main.tsx"></script>');
    writeFileSync(join(app, 'main.tsx'), [
      "import { createRoot } from 'react-dom/client';",
      "import { Theme, Dialog, DropdownMenu, Toast, Field, useToast } from 'rex-wild-ui';",
      "import 'rex-wild-ui/styles.css';",
      "function Actions() { const toast = useToast(); return <><Field label='Title' required>{attrs => <input {...attrs} />}</Field>",
      "<DropdownMenu.Root><DropdownMenu.Trigger>Menu</DropdownMenu.Trigger><DropdownMenu.Content><DropdownMenu.Item onClick={() => toast.add({ title: 'Saved' })}>Save</DropdownMenu.Item></DropdownMenu.Content></DropdownMenu.Root>",
      "<Dialog.Root><Dialog.Trigger>Open</Dialog.Trigger><Dialog.Content><Dialog.Title>Title</Dialog.Title><Dialog.Description>Details</Dialog.Description><Dialog.Close>Close</Dialog.Close></Dialog.Content></Dialog.Root></>; }",
      "createRoot(document.getElementById('root')!).render(<Theme wildness='wild' style={{ '--rw-accent': 'tomato' }}><Toast.Provider><Actions /><Toast.Viewport /></Toast.Provider></Theme>);",
    ].join('\n'));
    writeFileSync(join(app, 'assert.mjs'), [
      "import assert from 'node:assert/strict';",
      "import { existsSync } from 'node:fs';",
      "import { version, createElement } from 'react';",
      "import { renderToString } from 'react-dom/server';",
      "import { Theme, Field, Dialog, DropdownMenu, Toast, useToast } from 'rex-wild-ui';",
      "assert.equal(version.split('.')[0], process.argv[2]);",
      "assert.ok(Dialog.Content && DropdownMenu.Item && Toast.Viewport && useToast);",
      "for (const css of ['styles.css', 'tokens.css']) assert.ok(existsSync(new URL(import.meta.resolve('rex-wild-ui/' + css))));",
      "assert.match(renderToString(createElement(Theme, { wildness: 'wild' }, createElement(Field, { label: 'Title', children: attrs => createElement('input', attrs) }))), /data-rw-wildness=\"wild\"/);",
    ].join('\n'));
    run(resolve(workspace, 'node_modules/typescript/bin/tsc'), ['--project', join(app, 'tsconfig.json')], app);
    run(resolve(workspace, 'node_modules/vite/bin/vite.js'), ['build', '--configLoader', 'runner'], app);
    run(join(app, 'assert.mjs'), [String(major)], app);
    console.log('Packed consumer verified: React ' + major);
  }
} finally {
  rmSync(scratch, { recursive: true, force: true });
}

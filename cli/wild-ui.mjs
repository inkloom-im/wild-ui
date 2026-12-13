#!/usr/bin/env node
import { existsSync, lstatSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';


const [action, ...args] = process.argv.slice(2);
const names = JSON.parse(readFileSync(new URL('../dist/api.json',import.meta.url),'utf8'))
  .entries.filter(e=>e.kind==='Component').map(e=>e.name);
if (!action || action === '--help') {
  console.log('wild-ui init project-name [admin|board|chat|router|next] | doctor | mcp | list | add Button Card [--dry-run] | migrate Button Card [--dry-run]');
} else if (action === 'doctor') {
  const pkg=JSON.parse(readFileSync(new URL('../package.json',import.meta.url),'utf8'));
  const app=existsSync('package.json')?JSON.parse(readFileSync('package.json','utf8')):{};
  const deps={...app.devDependencies,...app.dependencies};
  const installed=deps['wild-ui'];
  console.log(JSON.stringify({ version:pkg.version, declared:installed??null, react:deps.react??null,
    reviewUpgrade:!installed||installed!==pkg.version, components:names.length,
    migration:'wild-ui migrate Button Card --dry-run',styles:'wild-ui/styles.css' },null,2));
} else if (action === 'init') {
  const { init } = await import('./init.mjs');
  init(args);
} else if (action === 'mcp') {
  const { startServer } = await import('./server.mjs');
  startServer();
} else if (action === 'list') {
  console.log(names.join('\n'));
} else {
  const dry = args.includes('--dry-run');
  const selected = [...new Set(args.filter(arg => arg !== '--dry-run'))];
  if (!['add','migrate'].includes(action) || !selected.length || selected.some(name => !names.includes(name)))
    throw Error('Choose add or migrate and one or more names from wild-ui list.');
  const dir = join('src','ui');
  for (const path of ['src', dir]) {
    if (existsSync(path) && !lstatSync(path).isDirectory()) throw Error('Expected a directory: ' + path);
  }
  for (const name of selected) {
    const file = join(dir, name + '.ts');
    const body = "export { " + name + " } from 'wild-ui';\n";
    if (existsSync(file)) {
      if (!lstatSync(file).isFile()) throw Error('Expected a regular file: ' + file);
      const current = readFileSync(file, 'utf8').trim();
      if (current === body.trim()) continue;
      // Only upgrade an exact one-line legacy facade. Never rewrite arbitrary application source.
      const legacy = /^export \{ (\w+) \} from ['"]wild-ui\/dist\/[\w-]+\.js['"];?$/.exec(current);
      if (action !== 'migrate' || legacy?.[1] !== name) throw Error('Refusing to overwrite ' + file);
      if (!dry) writeFileSync(file, body);
    } else {
      if (action === 'migrate') continue;
      if (!dry) {
        mkdirSync(dir,{ recursive: true });
        writeFileSync(file, body, { flag: 'wx' });
      }
    }
    console.log(dry ? 'Would update' : 'Updated', file);
  }
}

#!/usr/bin/env node
import { existsSync, lstatSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';


const [action, ...args] = process.argv.slice(2);
const names = JSON.parse(readFileSync(new URL('../dist/api.json',import.meta.url),'utf8'))
  .entries.filter(e=>e.kind==='Component').map(e=>e.name);
if (!action || action === '--help') {
  console.log('wild-ui create|init project-name [admin|board|chat|router|next|admin-workspace|ai-workspace|editor-workspace] | changes | upgrade [--write] | theme [palette|#rrggbb] | search query | examples Button | audit | doctor | mcp | list | add Button Card [--dry-run] | migrate Button Card [--dry-run]');
 } else if (action === 'changes') {
  const {releaseChanges}=await import('./changes.mjs');
  console.log(JSON.stringify(releaseChanges(),null,2));
 } else if (action === 'upgrade') {
  if(args.length>1||args.length&&!['--write','--dry-run'].includes(args[0]))throw Error('upgrade [--write]');
  if(!lstatSync('package.json').isFile())throw Error('Expected a regular manifest');
  const pkg=JSON.parse(readFileSync('package.json','utf8'));
  const {version}=JSON.parse(readFileSync(new URL('../package.json',import.meta.url),'utf8'));
  const locations=['dependencies','devDependencies'].filter(k=>pkg[k]?.['wild-ui']);
  const deps=pkg[locations[0]],before=deps?.['wild-ui'];
  function parsedVersion(value) {
    const match = /^[~^]?(\d+)\.(\d+)\.(\d+)(?:-rc\.(\d+))?$/.exec(value);
    if (!match) throw Error('Expected one simple wild-ui version');
    return [+match[1], +match[2], +match[3], match[4] === undefined ? Infinity : +match[4]];
  }
  if (locations.length !== 1) throw Error('Expected one simple wild-ui version');
  const parts = parsedVersion(before), target = parsedVersion(version);
  const diff = parts.findIndex((n, i) => n !== target[i]);
  if (diff !== -1 && parts[diff] > target[diff]) throw Error('Refusing a downgrade');
  deps['wild-ui']=before.replace(/[0-9].*/,version);
  const write=args.includes('--write');
  if(write&&diff!==-1)writeFileSync('package.json',JSON.stringify(pkg,null,2)+'\n');
  console.log(JSON.stringify({write,before,after:deps['wild-ui'],next:'Review MIGRATION.md and install with your package manager'}));
} else if (action === 'theme') {
  const {presets,contrastRatio}=await import('../dist/suite/design.js');
  const {exportTokens}=await import('../dist/theme-config.js');
  const key=args[0]??'original',brand=Object.hasOwn(presets,key)?presets[key]:key;
  if(args.length>1||!/^#[0-9a-f]{6}$/i.test(brand))throw Error('Expected palette or #rrggbb');
  console.error('Contrast on white',contrastRatio(brand,'#ffffff').toFixed(2),'on black',contrastRatio(brand,'#000000').toFixed(2));
  console.log(JSON.stringify(exportTokens({brand,font:key==='mono'?'mono':'system',radius:4,shadow:3}),null,2));
} else if (action === 'doctor') {
  const pkg=JSON.parse(readFileSync(new URL('../package.json',import.meta.url),'utf8'));
  const app=existsSync('package.json')?JSON.parse(readFileSync('package.json','utf8')):{};
  const deps={...app.devDependencies,...app.dependencies};
  const installed=deps['wild-ui'];
  console.log(JSON.stringify({ version:pkg.version, declared:installed??null, react:deps.react??null,
    reviewUpgrade:!installed||installed!==pkg.version, components:names.length,
    migration:'wild-ui migrate Button Card --dry-run',styles:'wild-ui/styles.css' },null,2));
} else if (action==='audit'){
  const {audit}=await import('./audit.mjs');
  console.log(JSON.stringify(audit(),null,2));
} else if (action==='examples'||action==='search'){
  const q=args.join(' ').toLowerCase().trim();
  const {entries}=JSON.parse(readFileSync(new URL('../dist/api.json',import.meta.url),'utf8'));
  const results=entries.filter(x=>action==='examples'?x.name.toLowerCase()===q:[x.name,x.zh,x.en,x.description].join(' ').toLowerCase().includes(q));
  if(!results.length)throw Error('No matching public export');
  for(const item of results)console.log(action==='examples'?item.usage+'\n'+item.example.code:item.name+' · '+item.zh+' / '+item.en);
} else if (action === 'init'||action==='create') {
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

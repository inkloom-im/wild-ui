import { copyFile, readFile, writeFile } from 'node:fs/promises';

const src = name => new URL('../src/' + name, import.meta.url);
const dist = name => new URL('../dist/' + name, import.meta.url);

// The existing paths are copied byte for byte. Layering is an opt-in export.
for (const name of ['styles.css', 'tokens.css','advanced.css','suite.css']) await copyFile(src(name), dist(name));

const [tokens, styles] = await Promise.all(['tokens.css', 'styles.css'].map(name => readFile(src(name), 'utf8')));
const tokenImport = /^@import\s+["']\.\/tokens\.css["']\s*;\r?\n/;
if (!tokenImport.test(styles)) throw new Error('Expected styles.css to begin with its tokens.css import.');
const advanced = await readFile(src('advanced.css'),'utf8');
const advancedImport = /^@import\s+["']\.\/advanced\.css["']\s*;\r?\n/m;
if (!advancedImport.test(styles)) throw Error('Missing advanced styles');
const suiteImport = /^@import\s+["']\.\/suite\.css["']\s*;\r?\n/m;
const suite = await readFile(src('suite.css'),'utf8');
await writeFile(dist('base.css'),styles.replace(advancedImport,'').replace(suiteImport,''));
const components = styles.replace(tokenImport,'').replace(advancedImport,()=>advanced+'\n').replace(suiteImport,()=>suite+'\n');
if ([tokens, components].some(css => /^\s*@(import|charset|namespace)\b/m.test(css))) {
  throw new Error('A stylesheet declaration cannot be moved inside a CSS layer.');
}
await writeFile(dist('styles.layered.css'), [
  '@layer wild-ui.tokens, wild-ui.components;',
  '@layer wild-ui.tokens {',
  tokens.trim(),
  '}',
  '@layer wild-ui.components {',
  components.trim(),
  '}',
  '',
].join('\n'));

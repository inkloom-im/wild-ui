import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';

const html = readFileSync('site-dist/index.html', 'utf8');
// Vite emits relative asset URLs for base './' and root-relative ones for base '/'.
const localAsset = /^(?:\.\/|\/)(assets\/[A-Z0-9_.-]+\.js)$/i;
const scripts = new Set();
const preloads = new Set();

for (const [, kind, attrs] of html.matchAll(/<(script|link)\b([^>]*)>/gi)) {
  const attributes = new Map([...attrs.matchAll(/\s([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)]
    .map(([, key, double, single]) => [key.toLowerCase(), double ?? single]));
  const script = kind.toLowerCase() === 'script';
  const selector = attributes.get(script ? 'type' : 'rel');
  if (selector !== (script ? 'module' : 'modulepreload')) continue;
  const url = attributes.get(script ? 'src' : 'href');
  const path = url?.match(localAsset)?.[1];
  if (!path) throw Error('Invalid initial JavaScript asset: ' + (url ?? '(missing URL)'));
  (script ? scripts : preloads).add(path);
}

if (!scripts.size) throw Error('Missing application entry');
const size = [...new Set([...scripts, ...preloads])]
  .reduce((total, path) => total + gzipSync(readFileSync('site-dist/' + path)).length, 0);
console.log('Initial JavaScript gzip', size, '/ 90000 bytes');
if (size > 90000) throw Error('Review initial bundle growth and lazy boundaries');

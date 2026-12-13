import { readFileSync, readdirSync } from 'node:fs';
import { gzipSync } from 'node:zlib';

const dist = readdirSync('dist', { recursive: true }).sort();
const layered = 'styles.layered.css';
const groups = [
  ['js', dist.filter(name => name.endsWith('.js')), 96000],
  // A consumer loads either legacy CSS or the opt-in layered entry, never both.
  ['legacy css', dist.filter(name => name.endsWith('.css') && name !== layered), 36000],
  ['layered css', dist.filter(name => name === layered), 36000],
];

for (const [label, files, budget] of groups) {
  if (!files.length) throw Error('Missing ' + label + ' output; build the library first');
  const bytes = gzipSync(Buffer.concat(files.map(name => readFileSync('dist/' + name)))).length;
  console.log(label + ' gzip ' + bytes + ' / ' + budget + ' bytes');
  if (bytes > budget) process.exitCode = 1;
}

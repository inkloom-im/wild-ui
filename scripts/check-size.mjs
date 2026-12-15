import { readFileSync, readdirSync } from 'node:fs';
import { gzipSync } from 'node:zlib';

const dist = readdirSync('dist', { recursive: true }).sort();
const layered = 'styles.layered.css';
const groups = [
  ['core js',dist.filter(name=>name.endsWith('.js')&&!/^(advanced|pro|suite|workspace|production|platform)[/\\]/.test(name)),96000],
  ['platform js',dist.filter(name=>/^platform[/\\]/.test(name)&&name.endsWith('.js')),12000],
  ['production js',dist.filter(name=>/^production[/\\]/.test(name)&&name.endsWith('.js')),16000],
  ['pro js',dist.filter(name=>/^pro[/\\]/.test(name) && name.endsWith('.js') && /[/\\]/.test(name)),13500],
  ['workspace js',dist.filter(name=>/^workspace[/\\]/.test(name)&&name.endsWith('.js')),36000],
  // Suite owns the Wild mobile wheel and local audio controls; their bytes stay in this budget.
  ['suite js',dist.filter(name=>/^suite[/\\]/.test(name)&&name.endsWith('.js')),44500],
  ['advanced js',dist.filter(name=>/^advanced[/\\]/.test(name)&&name.endsWith('.js')),16000],
  // A consumer loads either legacy CSS or the opt-in layered entry, never both.
  ['legacy css', dist.filter(name => name.endsWith('.css') && name !== layered && name !== 'base.css'), 40000],
  ['layered css', dist.filter(name => name === layered), 40000],
];

for (const [label, files, budget] of groups) {
  if (!files.length) throw Error('Missing ' + label + ' output; build the library first');
  const bytes = gzipSync(Buffer.concat(files.map(name => readFileSync('dist/' + name)))).length;
  console.log(label + ' gzip ' + bytes + ' / ' + budget + ' bytes');
  if (bytes > budget) process.exitCode = 1;
}

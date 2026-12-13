import { readFileSync, readdirSync } from 'node:fs';
import { gzipSync } from 'node:zlib';

// Count the shared base only once. Advanced modules are optional for direct imports.
for (const [extension, budget, group] of [['js', 96000, 'core'], ['js', 13500, 'pro'], ['js', 16000, 'advanced'], ['css', 36000, 'all']]) {
  const files = readdirSync('dist',{ recursive: true }).filter(name => name !== 'base.css' && name.endsWith('.' + extension) && (group==='all'|| (group==='core' ? !/^(advanced|pro)[/\\]/.test(name) : name.startsWith(group)))).sort();
  if (!files.length) throw Error('Build the library first');
  const bytes = gzipSync(Buffer.concat(files.map(name => readFileSync('dist/' + name)))).length;
  console.log(group + ' ' + extension + ' gzip ' + bytes + ' / ' + budget + ' bytes');
  if (bytes > budget) process.exitCode = 1;
}

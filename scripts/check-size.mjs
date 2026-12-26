import { readFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';

const require = createRequire(fileURLToPath(import.meta.resolve('vite')));
const esbuild = require('esbuild');

const dist = readdirSync('dist', { recursive: true }).sort();
const layered = 'styles.layered.css';
const groups = [
  [
    'core js',
    dist.filter(
      name =>
        name.endsWith('.js') &&
        !/^(advanced|pro|suite|workspace|production|platform)[/\\]/.test(name),
    ),
    92000,
    'js',
  ],
  [
    'platform js',
    dist.filter(name => /^platform[/\\]/.test(name) && name.endsWith('.js')),
    7500,
    'js',
  ],
  [
    'production js',
    dist.filter(name => /^production[/\\]/.test(name) && name.endsWith('.js')),
    5000,
    'js',
  ],
  [
    'pro js',
    dist.filter(name => /^pro[/\\]/.test(name) && name.endsWith('.js') && /[/\\]/.test(name)),
    10500,
    'js',
  ],
  [
    'workspace js',
    dist.filter(name => /^workspace[/\\]/.test(name) && name.endsWith('.js')),
    33000,
    'js',
  ],
  // Suite owns the Wild mobile wheel and local audio controls; their bytes stay in this budget.
  [
    'suite js',
    dist.filter(name => /^suite[/\\]/.test(name) && name.endsWith('.js')),
    42000,
    'js',
  ],
  [
    'advanced js',
    dist.filter(name => /^advanced[/\\]/.test(name) && name.endsWith('.js')),
    12000,
    'js',
  ],
  // A consumer loads either legacy CSS or the opt-in layered entry, never both.
  [
    'legacy css',
    dist.filter(name => name.endsWith('.css') && name !== layered && name !== 'base.css'),
    40000,
    'css',
  ],
  ['layered css', dist.filter(name => name === layered), 40000, 'css'],
];

for (const [label, files, budget, loader] of groups) {
  if (!files.length) throw Error('Missing ' + label + ' output; build the library first');
  // Measure minified output in memory without mutating published dist/ files.
  const minified = files.map(name => {
    const source = readFileSync('dist/' + name, 'utf8');
    return Buffer.from(
      esbuild.transformSync(source, {
        loader,
        minify: true,
        ...(loader === 'js' ? { format: 'esm', target: 'es2022' } : {}),
      }).code,
    );
  });
  const bytes = gzipSync(Buffer.concat(minified)).length;
  console.log(label + ' minified gzip ' + bytes + ' / ' + budget + ' bytes');
  if (bytes > budget) process.exitCode = 1;
}

import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {analyze} from '../cli/audit.mjs';
import {recommend} from '../cli/workspaces.mjs';
import {readFileSync} from 'node:fs';
const cli=(...args)=>execFileSync(process.execPath,['cli/wild-ui.mjs',...args],{encoding:'utf8'});
test('CLI returns translated entries and usable examples',()=>{
  assert.match(cli('search','双轴'),/MatrixGrid/);
  assert.match(cli('examples','MatrixGrid'),/import \{ MatrixGrid \}/);
});
test('audit reports unknown tokens, props, options and migration sources',()=>{
  const issues=analyze(`import {Button as Save} from 'wild-ui';
import {Table} from 'antd';
<Save obsolete="yes" variant="absent"/>;
const background='var(--rw-paper) var(--rw-unknown)';`).map(x=>x.issue);
  assert.equal(issues.length,4);
  assert.ok(issues.some(x=>x.includes('Button.variant')));
  assert.ok(issues.some(x=>x.includes('--rw-unknown')));
});
test('current API retains old entries and full component translations',()=>{
  const api=JSON.parse(readFileSync('dist/api.json','utf8'));
  assert.equal(api.entries.filter(x=>x.delta!=='added').length,270);
  assert.ok(api.entries.every(x=>x.gzip>0&&x.zh&&x.en));
});
for(const [query,type] of [['admin','Model'],['AI','ChatRecord'],['editor','SourceFile']]){
  test('typed workspace for '+query,()=>{
    const result=recommend(query);
    assert.ok(result.types.includes(type));
    assert.match(result.code,/export default function App/);
  });
}

import {changes} from '../cli/changes.mjs';
test('CLI exposes API additions and flags new required fields',()=>{
  const result=JSON.parse(cli('changes'));
  const archive = version => JSON.parse(readFileSync('public/api-' + version + '.json', 'utf8'));
  const prior = changes(archive('1.2.0'), archive('2.0.0'));
  assert.ok(prior.added.includes('MatrixGrid.autoHeight'));
  assert.equal(result.from, '2.0.0');
  assert.equal(result.to, JSON.parse(readFileSync('package.json','utf8')).version);
  assert.deepEqual(result.removed, []);
  assert.deepEqual(result.added.sort(), [
    'Composer.onCommandSelect', 'Composer.onEnqueue', 'Composer.onInterruptRequest',
    'DesignProvider.graffiti', 'DesignProvider.spray', 'DiffView.readOnly',
    'Theme.graffiti', 'Theme.recipe', 'Theme.spray',
  ]);
  assert.deepEqual(result.breaking,[]);
  const component={name:'Form',members:[],props:[]};
  const next={...component,props:[{name:'value',required:true}]};
  assert.deepEqual(changes({entries:[component]},{entries:[next]}).breaking,['Form.value']);
});

import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';
import { gzipSync } from 'node:zlib';
import { randomBytes } from 'node:crypto';
import { spawnSync } from 'node:child_process';

const startupCheck = fileURLToPath(new URL('./check-startup.mjs', import.meta.url));
function runStartup(html, files) {
  const cwd = mkdtempSync(join(tmpdir(), 'wild-startup-'));
  try {
    mkdirSync(join(cwd, 'site-dist', 'assets'), { recursive: true });
    writeFileSync(join(cwd, 'site-dist', 'index.html'), html);
    for (const [name, content] of Object.entries(files)) {
      writeFileSync(join(cwd, 'site-dist', 'assets', name), content);
    }
    return spawnSync(process.execPath, [startupCheck], { cwd, encoding: 'utf8' });
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
}

test('startup check counts Vite root-relative entry and relative preloads once', () => {
  const files = { 'main.js': 'console.log("Wild UI")', 'shared.js': 'export const name = "Wild UI"' };
  const result = runStartup('<script type="module" crossorigin src="/assets/main.js"></script>' +
    "<link href='./assets/shared.js' rel='modulepreload'>" +
    '<link rel="modulepreload" href="/assets/main.js">', files);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stdout.trim(), 'Initial JavaScript gzip ' +
    Object.values(files).reduce((n, text) => n + gzipSync(text).length, 0) + ' / 90000 bytes');
  const relative = runStartup('<script src="./assets/main.js" type="module"></script>', files);
  assert.equal(relative.status, 0, relative.stderr);
});

test('startup check rejects missing, non-local and over-budget JavaScript', () => {
  assert.match(runStartup('<link rel="modulepreload" href="/assets/dep.js">', {}).stderr,
    /Missing application entry/);
  for (const url of ['../assets/main.js', '/assets/../main.js', '//example.test/assets/main.js']) {
    const result = runStartup('<script type="module" src="' + url + '"></script>', {});
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /Invalid initial JavaScript asset/);
  }
  const code = randomBytes(96_000);
  const result = runStartup('<script type="module" src="/assets/main.js"></script>' +
    '<link rel="modulepreload" href="/assets/chunk.js">', { 'main.js': 'import "./chunk.js";', 'chunk.js': code });
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /Review initial bundle growth and lazy boundaries/);
});

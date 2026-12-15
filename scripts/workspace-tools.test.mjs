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
    'Composer.onCommandSelect', 'Composer.onEnqueue', 'Composer.onInterruptRequest', 'DiffView.readOnly',
  ]);
  assert.deepEqual(result.breaking,[]);
  const component={name:'Form',members:[],props:[]};
  const next={...component,props:[{name:'value',required:true}]};
  assert.deepEqual(changes({entries:[component]},{entries:[next]}).breaking,['Form.value']);
});

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { verify } from './verify-publish.mjs';

const version = '0.2.0-rc.2';
const bytes = 'fixture';
const sha = createHash('sha256').update(bytes).digest('hex');
const integrity = 'sha512-' + createHash('sha512').update(bytes).digest('base64');
const stable = '0.1.0';
function registry(tags, published = version) {
  return async url => {
    assert.ok(url.searchParams.has('verify'));
    if (url.pathname.endsWith('dist-tags')) return Response.json(tags.shift());
    if (url.pathname.endsWith('.tgz')) return new Response(bytes);
    return Response.json({ version:published, name: 'wild-ui', dist: { integrity,
      tarball: 'https://registry.npmjs.org/wild-ui/-/wild-ui-' + published + '.tgz' } });
  };
}
test('tag propagation may exceed 30 seconds', async () => {
  let waited = 0;
  await verify({ version, sha, stable, request: registry([...Array(5).fill({latest: stable}), {latest: stable,next: version}]),
    wait: async ms => { waited += ms; } });
  assert.equal(waited,75000);
});
test('fail closed on unexpected stable tag or tarball', async () => {
  await assert.rejects(verify({ version, sha, stable, request: registry([{latest: version}]) }), /Unexpected latest/);
  await assert.rejects(verify({ version, sha: '0'.repeat(64), stable,
    request: registry([{ latest: stable, next: version }]) }), /tarball integrity/);
});

test('stable release waits for latest and tolerates the old next tag',async()=>{
  const release='1.0.0';
  await verify({version:release,sha,stable,request:registry([{latest:stable,next:release},{latest:release,next:version}],release),wait:async()=>{}});
  await assert.rejects(verify({version:release,sha,stable,request:registry([{latest:'2.0.0'}],release)}),/Unexpected latest/);
  await assert.rejects(verify({version:release,sha,stable,request:registry([{latest:release}],version)}),/Unexpected package metadata/);
});

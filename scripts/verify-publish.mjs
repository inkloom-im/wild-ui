import { createHash } from 'node:crypto';
import { setTimeout as sleep } from 'node:timers/promises';
import { pathToFileURL } from 'node:url';

const root = 'https://registry.npmjs.org';
export async function verify({ version, sha, stable, request = fetch, attempts = 40, wait = sleep }) {
  if (!/^\d+\.\d+\.\d+(-rc\.\d+)?$/.test(version) || !/^[a-f0-9]{64}$/.test(sha) || !stable)
    throw Error('Missing or invalid release parameters');
  const tar = '/wild-ui/-/wild-ui-' + version + '.tgz';
  let failure;
  for (let i = 0; i < attempts; i++) {
    const get = async path => {
      const url = new URL(path, root);
      url.searchParams.set('verify', Date.now() + '-' + i);
      const response = await request(url, { redirect: 'error', cache: 'no-store', signal: AbortSignal.timeout(15000) });
      if (!response.ok) throw Error(path + ' HTTP ' + response.status);
      return response;
    };
    try {
      const tags = await (await get('/-/package/wild-ui/dist-tags')).json();
      const channel = version.includes('-rc.') ? 'next' : 'latest';
      if (tags.latest !== stable && !(channel === 'latest' && tags.latest === version))
        throw Error('Unexpected latest ' + tags.latest);
      if (tags[channel] !== version) throw Error('Waiting for ' + channel + ', currently ' + tags[channel]);
      const meta = await (await get('/wild-ui/' + version)).json();
      if (meta.name !== 'wild-ui' || meta.version !== version || meta.dist?.tarball !== root + tar)
        throw Error('Unexpected package metadata');
      const bytes = await (await get(tar)).arrayBuffer();
      const digest = createHash('sha256').update(Buffer.from(bytes)).digest('hex');
      const integrity = 'sha512-' + createHash('sha512').update(Buffer.from(bytes)).digest('base64');
      if (digest !== sha || integrity !== meta.dist.integrity) throw Error('Unexpected tarball integrity');
      console.log('Verified wild-ui', version, tags, digest);
      return;
    } catch (error) {
      if (error.message.startsWith('Unexpected')) throw error;
      failure = error;
      console.warn('Registry check', i + 1, error.message);
      if (i + 1 < attempts) await wait(15000);
    }
  }
  throw Error('Registry still pending. Check npm staged versions and rerun only verification. ' + failure.message);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { VERSION: version, EXPECTED_SHA: sha, STABLE: stable } = process.env;
  await verify({ version, sha, stable });
}

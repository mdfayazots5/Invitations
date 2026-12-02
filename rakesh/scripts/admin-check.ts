import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {SETTINGS} from '../src/settings.ts';

Object.assign(process.env, {
  ADMIN_DEV_MEMORY: '1',
  ADMIN_DEV_LOCAL_REPO: fileURLToPath(new URL('../../', import.meta.url)),
  ADMIN_USER: 'local-qa', ADMIN_PASSWORD: 'local-qa',
  SESSION_SECRET: 'isolated-dry-run', GITHUB_TOKEN: 'dry-run-only',
});

const originalFetch = globalThis.fetch;
globalThis.fetch = async (input) => {
  assert.ok(String(input).includes('.netlify.app/'), 'Admin dry run attempted an external write');
  return new Response('', {status: 404});
};

try {
  const {default: handler} = await import('../../netlify/functions/admin.mts');
  let cookie = '';
  const request = (route: string, method = 'GET', body?: BodyInit, type = 'application/json') =>
    handler(new Request(`http://localhost/api/admin/${route}`, {method, body, headers: {'content-type': type, cookie}}), {ip: '127.0.0.1'} as never);

  const auth = await request('login', 'POST', JSON.stringify({user: 'local-qa', password: 'local-qa'}));
  assert.equal(auth.status, 200);
  cookie = auth.headers.get('set-cookie')!.split(';')[0];

  const response = await request('invites');
  assert.equal(response.status, 200, await response.clone().text());
  const list = await response.json();
  const invite = list.invites.find((entry: {folder: string}) => entry.folder === 'rakesh');
  assert.equal(invite.site, null);
  assert.equal(invite.status.state, 'no-site');
  assert.deepEqual(invite.settings, SETTINGS);
  assert.ok(invite.music.size > 0);

  const draft = await request('draft?folder=rakesh', 'PUT', JSON.stringify({settings: {...SETTINGS, glideMs: 925}}));
  assert.equal(draft.status, 200);
  const bytes = await readFile(new URL(`../public/${SETTINGS.music.file}`, import.meta.url));
  const music = await request('music?folder=rakesh&name=test.mp3', 'POST', new Uint8Array(bytes), 'audio/mpeg');
  assert.equal(music.status, 200, await music.clone().text());
  const dry = await request('deploy?folder=rakesh&dryRun=1', 'POST');
  assert.equal(dry.status, 200, await dry.clone().text());
  const result = await dry.json();
  assert.equal(result.dryRun, true);
  assert.ok(result.branches.includes('Rakesh'));
  assert.deepEqual(result.files.map(({path}: {path: string}) => path).sort(), ['rakesh/invite.settings.json', 'rakesh/public/music.mp3']);
  console.log('Admin lists Rakesh, saves timings and music, and prepares a deployment without external writes.');
} finally {
  globalThis.fetch = originalFetch;
}

import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';

const origin = 'https://thelatelab.com';
const baseURI = origin + '/betas/arcadelab_dev/';
const file = 'StreamingAssets/aa/WebGL/tennis.bundle';
const remote = 'https://games.thelatelab.com/site-assets/revision/tennis.bundle';
const mapping = { [new URL(file, baseURI).pathname]: remote };
const source = await readFile(new URL('./bundles.js', import.meta.url), 'utf8');

function setup() {
  const window = { fetch: (input, options) => ({ input, options }) };
  runInNewContext(source.replace('/*OBJECTS*/{}', JSON.stringify(mapping)), {
    window, URL, Headers, Request, location: new URL(baseURI), document: { baseURI }
  });
  return window.fetch;
}

test('only exact GET and HEAD URLs for this Dev site move', () => {
  const fetch = setup();
  assert.equal(fetch(file).input, remote);
  assert.equal(fetch(new URL(file, baseURI), { method: 'HEAD' }).options.method, 'HEAD');
  assert.equal(fetch(new Request(baseURI + file + '?fresh=1')).input, remote + '?fresh=1');
  const post = { method: 'POST' };
  assert.equal(fetch(file, post).input, file);
  assert.equal(fetch(file, post).options, post);
  for (const path of ['../arcadelab_release/' + file, 'StreamingAssets/aa/catalog.bin',
    './phone/', './join/', file + '.json', 'https://example.org/betas/arcadelab_dev/' + file]) {
    assert.equal(fetch(path).input, path);
  }
});

test('preserve cancellation and partial requests without forwarding credentials', () => {
  const fetch = setup();
  const controller = new AbortController();
  const headers = { Range: 'bytes=1-5', 'X-Unrelated': 'drop' };
  const { options } = fetch(file, { headers, credentials: 'include', signal: controller.signal });
  assert.equal(options.credentials, 'omit');
  assert.equal(options.signal, controller.signal);
  assert.deepEqual([...options.headers], [['range', 'bytes=1-5']]);
});

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(process.argv[2] ?? '_site');
for (const route of ['play/stealthmatebeta', 'betas/stealthmate', 'betas/stealthmate_paper']) {
  const dir = path.join(root, route);
  assert.deepEqual(fs.readdirSync(dir), ['index.html'], route + ' must only forward visitors');
  const html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
  assert.ok(html.includes('noindex'));
  assert.ok(html.includes("location.replace('/play/stealthmate/')"));
  assert.ok(html.includes('content="0; url=/play/stealthmate/"'));
  assert.ok(html.includes('<a href="/play/stealthmate/">'));
  assert.doesNotMatch(html, /<iframe|<canvas|script src=|\.unityweb|createUnityInstance/i);
}
for (const route of ['play/stealthmate', 'stealthmate/beta']) {
  const filename = path.join(route, 'index.html');
  assert.ok(fs.readFileSync(path.join(root, filename)).equals(fs.readFileSync(filename)), filename);
}
assert.match(fs.readFileSync(path.join(root, 'play/stealthmate/index.html'), 'utf8'), /https:\/\/itch\.io\/embed-upload\//);
console.log('Three retired previews forward to the current demo. The demo and Android entry pages match source.');

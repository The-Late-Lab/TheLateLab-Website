import fs from 'node:fs';
import path from 'node:path';
import { assembleTellAStory } from './assemble-tellastory-beta.mjs';
const build = path.resolve(process.argv[2] ?? 'private-game/dist');
const output = path.resolve(process.argv[3] ?? '_site');
const betaOnly = process.argv[4] === '--beta-only';
if (!betaOnly && fs.existsSync(output)) throw Error('Output directory must be fresh');
const allowed = /^(index\.html|favicon\.svg|assets\/[\w-]+\.(js|css)|art\/(?:[\w-]+\/)*[\w.-]+\.(png|ttf|txt)|audio\/[\w-]+\.mp3)$/;
function audit(directory, prefix = '') {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const relative = prefix + entry.name;
    if (entry.isSymbolicLink()) throw Error('Symlink rejected: ' + relative);
    if (entry.isDirectory()) audit(path.join(directory, entry.name), relative + '/');
    else {
      if (!entry.isFile() || !allowed.test(relative)) throw Error('Unexpected build file: ' + relative);
      if (/\.(js|css)$/.test(relative) && /sourceMappingURL/.test(fs.readFileSync(path.join(directory, entry.name), 'utf8'))) throw Error('Source map reference rejected: ' + relative);
    }
  }
}

if (betaOnly) {
  audit(build);
  if (!fs.existsSync(path.join(build, 'index.html'))) throw Error('Game entry point missing');
  if (!fs.existsSync(path.join(output, 'play/stealthmate/index.html'))) throw Error('Assemble production first');
  const destination = path.join(output, 'play/stealthmatebeta');
  if (fs.existsSync(destination)) throw Error('Beta destination must be fresh');
  fs.cpSync(build, destination, { recursive: true });
  const entry = path.join(destination, 'index.html');
  fs.writeFileSync(entry, fs.readFileSync(entry, 'utf8').replace('<head>', '<head>\n<meta name="robots" content="noindex, nofollow">'));
  console.log('Unlisted beta added; production runtime unchanged.');
  process.exit(0);
}
fs.mkdirSync(output, { recursive: true });
// Explicit website allowlist: never publish the checkout or private source tree.
for (const file of ['index.html', 'styles.css', 'demo.js', 'robots.txt', 'app-ads.txt', 'sitemap.xml', 'CNAME', '.nojekyll']) fs.copyFileSync(file, path.join(output, file));
fs.cpSync('assets', path.join(output, 'assets'), { recursive: true });
// Public course materials only. Teacher files and drafts stay outside Pages.
for (const file of [
  'index.html', 'curso.css', 'curso.js', 'curso-eafit-2027-1.pdf',
  'ciudad.png', 'taw-breaker.jpg', 'proyectos-eafit-2025-2026.mp4', 'proyectos.vtt',
  ...Array.from({length: 10}, (_, i) => 'slides/' + (i + 1) + '.png'),
  'juegos/diseno-de-juegos.pdf', 'juegos/portada.jpg',
  'niveles/diseno-de-niveles.pdf', 'niveles/portada.jpg', 'niveles/beat-chart.csv',
  ...Array.from({length: 12}, (_, i) => 'juegos/' + (i + 1) + '.png'),
  ...Array.from({length: 13}, (_, i) => 'niveles/' + (i + 1) + '.png'),
  ...['montserrat', 'inter', 'jetbrains-mono'].flatMap(font =>
    ['fonts/' + font + '.woff2', 'fonts/' + font + '-LICENSE.txt']),
]) {
  const target = path.join(output, 'learn', file);
  fs.mkdirSync(path.dirname(target), {recursive: true});
  fs.copyFileSync(path.join('learn', file), target);
}
for (const game of ['the-last-reading', 'arithmancer', 'sumdoku']) {
  fs.mkdirSync(path.join(output, game), { recursive: true });
  fs.copyFileSync(path.join(game, 'index.html'), path.join(output, game, 'index.html'));
}
const tellAStoryManifest = 'betas/tellastory_release.release.json';
if (fs.existsSync(tellAStoryManifest)) {
  if (/\/betas\/tellastory/i.test(fs.readFileSync('sitemap.xml', 'utf8'))) throw Error('Private preview in sitemap');
  await assembleTellAStory(output, JSON.parse(fs.readFileSync(tellAStoryManifest, 'utf8')));
}
// Keep both Fellowship links stable and unlisted, independently of the Unity release.
for (const publicFile of ['index.html', 'sitemap.xml']) {
  if (/\btell-a-story(?:[\/?#"'<>]|$)/i.test(fs.readFileSync(publicFile, 'utf8'))) {
    throw Error('Unlisted Tell a Story link in ' + publicFile);
  }
}
const storyFiles = [
  'index.html', 'media/index.html', 'story.css', 'story.js', 'art/icon.png',
  'type/literata.woff2', 'type/literata-OFL.txt', 'type/source-sans-3.woff2', 'type/source-sans-3-OFL.txt',
  'media/film/landscape-rc1.mp4', 'media/film/portrait-rc1.mp4',
  ...['hare', 'leaves', 'open-book', 'paper', 'pinocchio', 'race', 'sprig', 'tortoise'].map(name => 'art/' + name + '.webp'),
  ...['ahead', 'drawing', 'finish', 'glow', 'paint', 'quiet', 'steps', 'workshop'].map(name => 'media/stills/' + name + '.webp'),
];
// Publish only the approved narrated lines and the individual words used by the samples.
for (const [key, count] of Object.entries({ 'pine-en': 9, 'pine-es': 8, 'race-en': 4, 'race-es': 4 })) {
  storyFiles.push('sounds/' + key + '.wav');
  for (let i = 0; i < count; i++) storyFiles.push('sounds/' + key + '-' + i + '.wav');
}
for (const file of storyFiles) {
  const source = path.join('tell-a-story', file);
  const target = path.join(output, source);
  if (!fs.lstatSync(source).isFile()) throw Error('Invalid Tell a Story asset: ' + source);
  if (file.endsWith('.html') && !fs.readFileSync(source, 'utf8').includes('<meta name="robots" content="noindex, nofollow, noimageindex, nosnippet">')) {
    throw Error('Missing Tell a Story search exclusion: ' + source);
  }
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.copyFileSync(source, target);
}
const arcadeLabPage = path.join(output, 'arcade-lab');
fs.mkdirSync(path.join(arcadeLabPage, 'preview'), { recursive: true });
// Keep the early TIGS preview unlisted until the team explicitly launches it.
// Crawlers must be allowed to read noindex; do not block these pages in robots.txt.
if (/arcade-lab/i.test(fs.readFileSync('sitemap.xml', 'utf8'))) throw Error('Unlisted Arcade Lab pages must stay out of the sitemap');
if (/\b(?:href|src)\s*=\s*["'][^"']*\/arcade-lab(?:[/?#"'])/i.test(fs.readFileSync('index.html', 'utf8'))) throw Error('Unlisted Arcade Lab pages must stay off the public homepage');
for (const file of ['arcade-lab.css', 'arcade-lab.js', 'key-visual-wide.png', 'key-visual-square.png']) fs.copyFileSync(path.join('arcade-lab', file), path.join(arcadeLabPage, file));
for (const file of ['sunset-gameplay.jpg', 'sunset-coop.jpg', 'convoy-gameplay.jpg', 'trailer-poster.jpg', 'play-together-en.mp4', 'play-together-ja.mp4', 'home-run.jpg', 'swing.jpg', 'home-run-ja.mp4', 'home-run-en.mp4', 'home-run-ja.vtt', 'home-run-en.vtt']) {
  fs.copyFileSync(path.join('arcade-lab', file), path.join(arcadeLabPage, file));
}
fs.cpSync('arcade-lab/shelf', path.join(arcadeLabPage, 'shelf'), { recursive: true });
for (const page of ['index.html', 'preview/index.html', 'media/index.html', 'review/index.html']) {
  fs.mkdirSync(path.dirname(path.join(arcadeLabPage, page)), { recursive: true });
  const template = fs.readFileSync(path.join('arcade-lab', page), 'utf8');
  if (!template.includes('<meta name="robots" content="noindex, nofollow, noimageindex, nosnippet">')) throw Error('Missing Arcade Lab search exclusion: ' + page);
  fs.writeFileSync(path.join(arcadeLabPage, page), template);
}
fs.copyFileSync('arcade-lab/review/downloads.js', path.join(arcadeLabPage, 'review/downloads.js'));
// Warmaw: an unlisted overview page; the game itself is served from games.thelatelab.com/warmaw/.
if (/warmaw/i.test(fs.readFileSync('sitemap.xml', 'utf8'))) throw Error('Unlisted Warmaw page must stay out of the sitemap');
if (/\b(?:href|src)\s*=\s*["'][^"']*\/warmaw(?:[/?#"'])/i.test(fs.readFileSync('index.html', 'utf8'))) throw Error('Unlisted Warmaw page must stay off the public homepage');
if (!fs.readFileSync('warmaw/index.html', 'utf8').includes('<meta name="robots" content="noindex, nofollow, noimageindex, nosnippet">')) throw Error('Missing Warmaw search exclusion');
fs.mkdirSync(path.join(output, 'warmaw'), { recursive: true });
for (const file of ['index.html', 'warmaw.css', 'warmaw.js', 'logo.png', 'icon.png', 'island.jpg', 'combat.jpg', 'map.jpg', 'fog.jpg']) {
  fs.copyFileSync(path.join('warmaw', file), path.join(output, 'warmaw', file));
}
fs.mkdirSync(path.join(output, 'stealthmate'), { recursive: true });
fs.copyFileSync('stealthmate/index.html', path.join(output, 'stealthmate/index.html'));
fs.mkdirSync(path.join(output, 'stealthmate/beta'), { recursive: true });
fs.copyFileSync('stealthmate/beta/index.html', path.join(output, 'stealthmate/beta/index.html'));
fs.mkdirSync(path.join(output, 'arithmancer/beta'), { recursive: true });
fs.copyFileSync('arithmancer/beta/index.html', path.join(output, 'arithmancer/beta/index.html'));
fs.mkdirSync(path.join(output, 'arithmancer/policy'), { recursive: true });
fs.copyFileSync('arithmancer/policy/index.html', path.join(output, 'arithmancer/policy/index.html'));
fs.mkdirSync(path.join(output, 'sumdoku/policy'), { recursive: true });
fs.copyFileSync('sumdoku/policy/index.html', path.join(output, 'sumdoku/policy/index.html'));
fs.mkdirSync(path.join(output, 'thelastreading/policy'), { recursive: true });
fs.copyFileSync('thelastreading/policy/index.html', path.join(output, 'thelastreading/policy/index.html'));
// Only the reviewed policy assets, not arbitrary files below the website checkout.
fs.mkdirSync(path.join(output, 'stealthmate/policy'), { recursive: true });
for (const file of ['index.html', 'policy.css']) fs.copyFileSync(path.join('stealthmate/policy', file), path.join(output, 'stealthmate/policy', file));
// TheLateLab.Dev (internal Android test app): only its reviewed privacy policy and account deletion pages.
for (const page of ['policy', 'account-deletion']) {
  fs.mkdirSync(path.join(output, 'dev', page), { recursive: true });
  fs.copyFileSync(path.join('dev', page, 'index.html'), path.join(output, 'dev', page, 'index.html'));
}
fs.mkdirSync(path.join(output, 'play/stealthmate'), { recursive: true });
fs.copyFileSync('play/stealthmate/index.html', path.join(output, 'play/stealthmate/index.html'));
// Publish only reviewed press files, not working notes or the older draft ZIP.
fs.mkdirSync(path.join(output, 'stealthmate/press'), { recursive: true });
for (const file of ['index.html', 'press.css', 'next-fest-2026-en.png', 'stealthmate-press-kit.zip']) fs.copyFileSync(path.join('stealthmate/press', file), path.join(output, 'stealthmate/press', file));
// Unlisted QA players. Keep them separate from the Fellowship URLs and QR controller.
const arcadeManifest = JSON.parse(fs.readFileSync('betas/arcadelab-ni.release.json', 'utf8'));
for (const game of ['arcadelab_dev', 'tellastory_dev', 'onceuponanote']) {
  // When the builds match, the NI assembler emits the Dev entry point from the pinned player.
  if (game === 'arcadelab_dev' && arcadeManifest.dev_tracks_release) continue;
  const dir = path.join('betas', game);
  if (!fs.existsSync(dir)) continue;
  if (!fs.readFileSync(path.join(dir, 'index.html'), 'utf8').includes('noindex'))
    throw Error('Missing search exclusion on ' + game);
  for (const file of fs.readdirSync(dir, {recursive:true, withFileTypes:true})) {
    if (file.isDirectory()) continue;
    const encoreBacking = game === 'arcadelab_dev' &&
      path.relative(dir, file.parentPath) === path.join('StreamingAssets', 'Encore') &&
      /^[012456]\.mp3$/.test(file.name);
    if (!file.isFile() || (!encoreBacking && !/\.(?:html|js|mjs|css|png|jpg|ico|json|bin|hash|bundle|unityweb|mp4)$/.test(file.name)))
      throw Error('Unexpected preview file: ' + file.name);
    const src = path.join(file.parentPath, file.name);
    const target = path.join(output, src);
    fs.mkdirSync(path.dirname(target), {recursive:true});
    fs.copyFileSync(src, target, fs.constants.COPYFILE_EXCL);
  }
}
console.log('Website assembled.');

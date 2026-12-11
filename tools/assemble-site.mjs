import fs from 'node:fs';
import path from 'node:path';
import { assembleTellAStory, assembleTellAStoryStaging } from './assemble-tellastory-beta.mjs';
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
for (const file of ['index.html', 'styles.css', 'demo.js', 'robots.txt', 'sitemap.xml', 'CNAME', '.nojekyll']) fs.copyFileSync(file, path.join(output, file));
fs.cpSync('assets', path.join(output, 'assets'), { recursive: true });
const tellAStoryManifest = 'betas/tellastory.release.json';
if (fs.existsSync(tellAStoryManifest)) {
  if (/\/betas\/tellastory/i.test(fs.readFileSync('sitemap.xml', 'utf8'))) throw Error('Private preview in sitemap');
  await assembleTellAStory(output, JSON.parse(fs.readFileSync(tellAStoryManifest, 'utf8')));
}
const tellAStoryStagingManifest = 'betas/tellastory-staging.release.json';
if (fs.existsSync(tellAStoryStagingManifest)) {
  if (/\/betas\/tellastory-staging/i.test(fs.readFileSync('sitemap.xml', 'utf8')))
    throw Error('Private staging preview in sitemap');
  await assembleTellAStoryStaging(output, JSON.parse(fs.readFileSync(tellAStoryStagingManifest, 'utf8')));
}
const arcadeLabPage = path.join(output, 'arcade-lab');
fs.mkdirSync(path.join(arcadeLabPage, 'preview'), { recursive: true });
// Keep the early TIGS preview unlisted until the team explicitly launches it.
// Crawlers must be allowed to read noindex; do not block these pages in robots.txt.
if (/arcade-lab/i.test(fs.readFileSync('sitemap.xml', 'utf8'))) throw Error('Unlisted Arcade Lab pages must stay out of the sitemap');
if (/\b(?:href|src)\s*=\s*["'][^"']*\/arcade-lab(?:[/?#"'])/i.test(fs.readFileSync('index.html', 'utf8'))) throw Error('Unlisted Arcade Lab pages must stay off the public homepage');
for (const file of ['arcade-lab.css', 'arcade-lab.js', 'key-visual-wide.png', 'key-visual-square.png']) fs.copyFileSync(path.join('arcade-lab', file), path.join(arcadeLabPage, file));
for (const file of ['sunset-gameplay.jpg', 'sunset-coop.jpg', 'convoy-gameplay.jpg', 'trailer-poster.jpg', 'play-together-en.mp4', 'play-together-ja.mp4']) {
  fs.copyFileSync(path.join('arcade-lab', file), path.join(arcadeLabPage, file));
}
// Preserve the original prototype reels on the reviewer permalink.
const { youtubeVideoIds } = JSON.parse(fs.readFileSync('arcade-lab/video.json', 'utf8'));
for (const language of ['ja', 'en', 'clean']) {
  if (typeof youtubeVideoIds?.[language] !== 'string' || !/^[A-Za-z0-9_-]{11}$/.test(youtubeVideoIds[language])) throw Error('Invalid Arcade Lab YouTube video ID: ' + language);
}
for (const page of ['index.html', 'preview/index.html']) {
  const template = fs.readFileSync(path.join('arcade-lab', page), 'utf8');
  if (!template.includes('<meta name="robots" content="noindex, nofollow, noimageindex, nosnippet">')) throw Error('Missing Arcade Lab search exclusion: ' + page);
  const html = template.replaceAll('__ARCADE_LAB_VIDEO_JA__', youtubeVideoIds.ja)
    .replaceAll('__ARCADE_LAB_VIDEO_EN__', youtubeVideoIds.en)
    .replaceAll('__ARCADE_LAB_VIDEO_CLEAN__', youtubeVideoIds.clean);
  if (html.includes('__ARCADE_LAB_VIDEO_')) throw Error('Unresolved Arcade Lab video placeholder');
  fs.writeFileSync(path.join(arcadeLabPage, page), html);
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
const arcade = path.join('betas', 'arcadelab');
if (fs.existsSync(path.join(arcade, 'index.html'))) {
  function auditArcade(directory, prefix = '') {
    const arcadeAllowed = /^(index\.html|wand\.html|favicon\.svg|assets\/[\w-]+\.(js|css))$/;
    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
      const relative = prefix + entry.name;
      if (entry.isSymbolicLink()) throw Error('Symlink rejected: ' + relative);
      if (entry.isDirectory()) auditArcade(path.join(directory, entry.name), relative + '/');
      else if (!entry.isFile() || !arcadeAllowed.test(relative)) throw Error('Unexpected phone build file: ' + relative);
    }
  }
  auditArcade(arcade);
  const destination = path.join(output, 'betas', 'arcadelab');
  fs.cpSync(arcade, destination, { recursive: true });
  const entry = path.join(destination, 'index.html');
  const html = fs.readFileSync(entry, 'utf8');
  if (!html.includes('noindex')) fs.writeFileSync(entry, html.replace('<head>', '<head>\n<meta name="robots" content="noindex, nofollow">'));
}
// GitHub Pages is case-sensitive: this TV launch route is separate from /betas/arcadelab (phone).
const arcadeLaunch=path.join(output,'betas',process.platform==='win32'?'arcadelab-launch':'ArcadeLab');
// Windows previews use a distinct source name; Linux Pages publishes the requested case-sensitive path.
fs.mkdirSync(arcadeLaunch,{recursive:true});
for(const file of ['index.html','launch.css','launch.mjs'])fs.copyFileSync(path.join('betas','arcadelab-launch',file),path.join(arcadeLaunch,file));
// Publish only reviewed press files, not working notes or the older draft ZIP.
fs.mkdirSync(path.join(output, 'stealthmate/press'), { recursive: true });
for (const file of ['index.html', 'press.css', 'next-fest-2026-en.png', 'stealthmate-press-kit.zip']) fs.copyFileSync(path.join('stealthmate/press', file), path.join(output, 'stealthmate/press', file));
console.log('Public artifact assembled: website files and production game only.');

import {copyFileSync, constants, lstatSync, mkdirSync, readFileSync} from 'node:fs';
import {dirname, join, resolve, sep} from 'node:path';

export function copyApproved(output, input, catalog) {
  if (!Array.isArray(catalog) || catalog.length === 0) throw Error('Empty asset list');
  const seen = new Set();
  for (const key of catalog) {
    if (typeof key !== 'string' || !/^(assets|arcade-lab\/shelf)\/([a-z0-9_-]+\/)*[a-z0-9_-]+\.(png|jpg|webm|js|css|woff2|ttf|txt)$/i.test(key)
        || seen.has(key.toLowerCase())) throw Error('Unexpected or duplicate public asset');
    seen.add(key.toLowerCase());
    const file = resolve(input, key);
    if (!file.startsWith(resolve(input) + sep)) throw Error('Unexpected root');
    for (let dir=dirname(file); dir!==resolve(input); dir=dirname(dir)) {
      if (!lstatSync(dir).isDirectory()) throw Error('Unexpected directory ' + key);
    }
    if (!lstatSync(file).isFile()) throw Error('Expected regular file ' + key);
    const target = join(output, key);
    mkdirSync(dirname(target), {recursive:true});
    copyFileSync(file, target, constants.COPYFILE_EXCL);
  }
}

export function copyPublicAssets(output) {
  copyApproved(output, process.cwd(), JSON.parse(readFileSync(new URL('./public-assets.json', import.meta.url),'utf8')));
}

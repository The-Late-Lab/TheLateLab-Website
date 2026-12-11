import { createHash } from 'node:crypto';
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';

const files = ['WebGL.loader.js', 'WebGL.framework.js.unityweb', 'WebGL.wasm.unityweb', 'WebGL.data.unityweb'];
const servicesConfig = 'UnityServicesProjectConfiguration.json';
const stagingFiles = [...files, servicesConfig];

async function downloadVerified(release, name, digest) {
    const repo = 'https://github.com/The-Late-Lab/TheLateLab-Website/releases/download/';
    const response = await fetch(repo + release + '/' + name, { signal: AbortSignal.timeout(120000) });
    if (!response.ok) throw new Error('Cannot download Tell a Story file ' + name);
    const data = Buffer.from(await response.arrayBuffer());
    if (createHash('sha256').update(data).digest('hex') !== digest || data.length === 0)
        throw new Error('Invalid Tell a Story file ' + name);
    return data;
}

async function writeVerifiedPayload(payload, manifest, releaseFiles) {
    for (const name of releaseFiles) {
        const data = await downloadVerified(manifest.release, name, manifest.digests[name]);
        if (data.length < 24) throw new Error('Invalid Tell a Story player file ' + name);
        const directory = name === servicesConfig ? join(payload, 'StreamingAssets') : payload;
        mkdirSync(directory, { recursive: true });
        writeFileSync(join(directory, name), data);
    }
}

async function writeBookBundles(payload, manifest) {
    if (!manifest.streamingAssets) return;
    const assets = Object.entries(manifest.streamingAssets);
    const accepted = /^(?:aa\/(?:catalog(?:-[a-z0-9]+)?\.(?:bin|json|hash)|settings\.json)|(?:books|aa\/WebGL)\/[a-z0-9_-]+\.bundle)$/i;
    const names = new Set(stagingFiles.map(name => name.toLowerCase()));
    for (const [path, digest] of assets) {
        const name = basename(path).toLowerCase();
        if (!accepted.test(path) || !/^[a-f0-9]{64}$/.test(digest) || names.has(name))
            throw new Error('Invalid Tell a Story StreamingAssets entry ' + path);
        names.add(name);
    }
    if (!Object.hasOwn(manifest.streamingAssets, 'aa/settings.json') ||
        !assets.some(([path]) => /^aa\/catalog(?:-[a-z0-9]+)?\.(bin|json)$/i.test(path)) ||
        assets.filter(([path]) => path.startsWith('books/')).length < 18) {
        throw new Error('Incomplete Tell a Story Addressables release');
    }
    for (let offset = 0; offset < assets.length; offset += 4) {
        await Promise.all(assets.slice(offset, offset + 4).map(async ([path, digest]) => {
            const data = await downloadVerified(manifest.release, basename(path), digest);
            const target = join(payload, 'StreamingAssets', path);
            mkdirSync(dirname(target), { recursive: true });
            writeFileSync(target, data);
        }));
    }
}

export async function assembleTellAStoryStaging(output, manifest) {
    if (!/^tellastory-web-staging-[0-9a-z-]+$/.test(manifest.release) ||
        stagingFiles.some(file => !/^[a-f0-9]{64}$/.test(manifest.digests?.[file]))) {
        throw new Error('Invalid Tell a Story staging release manifest');
    }
    const source = 'betas/tellastory-staging';
    const route = join(output, source);
    const payload = join(route, 'payload', manifest.release);
    const html = readFileSync(join(source, 'index.html'), 'utf8');
    if (!html.includes('<meta name="robots" content="noindex, nofollow, noimageindex, nosnippet">'))
        throw new Error('Tell a Story staging needs search exclusion');
    mkdirSync(payload, { recursive: true });
    for (const name of ['preview.css', 'preview.mjs', 'favicon.png'])
        copyFileSync(join(source, name), join(route, name));
    writeFileSync(join(route, 'index.html'), html.replaceAll('__TELLASTORY_PAYLOAD__', manifest.release));
    await writeVerifiedPayload(payload, manifest, stagingFiles);
    await writeBookBundles(payload, manifest);
}
export async function assembleTellAStory(output, manifest) {
    const releaseFiles = Object.hasOwn(manifest.digests ?? {}, servicesConfig) ? [...files, servicesConfig] : files;
    if (!/^tellastory-web-[0-9a-z-]+$/.test(manifest.release) ||
        releaseFiles.some(file => !/^[a-f0-9]{64}$/.test(manifest.digests?.[file]))) {
        throw new Error('Invalid Tell a Story release manifest');
    }
    const route = join(output, 'betas', 'tellastory');
    const payload = join(route, 'payload', manifest.release);
    mkdirSync(payload, { recursive: true });
    const wrapper = 'betas/tellastory';
    const html = readFileSync(join(wrapper, 'index.html'), 'utf8');
    if (!html.includes('<meta name="robots" content="noindex, nofollow, noimageindex, nosnippet">'))
        throw new Error('Tell a Story preview needs search exclusion');
    for (const name of ['preview.css', 'preview.js', 'favicon.png']) copyFileSync(join(wrapper, name), join(route, name));
    writeFileSync(join(route, 'index.html'), html.replaceAll('__TELLASTORY_PAYLOAD__', manifest.release));
    await writeVerifiedPayload(payload, manifest, releaseFiles);
}

import { createHash } from 'node:crypto';
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const files = ['WebGL.loader.js', 'WebGL.framework.js.unityweb', 'WebGL.wasm.unityweb', 'WebGL.data.unityweb'];
const servicesConfig = 'UnityServicesProjectConfiguration.json';
const stagingFiles = ['salt.bin', 'loader.bin', 'framework.bin', 'wasm.bin', 'data.bin'];

async function writeVerifiedPayload(payload, manifest, releaseFiles) {
    const repo = 'https://github.com/The-Late-Lab/TheLateLab-Website/releases/download/';
    for (const name of releaseFiles) {
        const response = await fetch(repo + manifest.release + '/' + name, { signal: AbortSignal.timeout(120000) });
        if (!response.ok) throw new Error('Cannot download Tell a Story file ' + name);
        const data = Buffer.from(await response.arrayBuffer());
        const digest = createHash('sha256').update(data).digest('hex');
        if (digest !== manifest.digests[name] || data.length < 24)
            throw new Error('Invalid Tell a Story file ' + name);
        const directory = name === servicesConfig ? join(payload, 'StreamingAssets') : payload;
        mkdirSync(directory, { recursive: true });
        writeFileSync(join(directory, name), data);
    }
}

export async function assembleTellAStoryStaging(output, manifest) {
    if (!/^tellastory-web-staging-[0-9a-z-]+$/.test(manifest.release) ||
        stagingFiles.some(file => !/^[a-f0-9]{64}$/.test(manifest.digests?.[file]))) {
        throw new Error('Invalid encrypted Tell a Story staging release manifest');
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

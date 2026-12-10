const form = document.querySelector('#unlock');
const status = document.querySelector('#status');
const input = document.querySelector('#access');
const button = form.querySelector('button');
const gate = document.querySelector('#gate');
const canvas = document.querySelector('#game');
const build = document.querySelector('meta[name="preview-build"]').content;
const encode = new TextEncoder();
const speechApi = 'https://tellastory-speech-staging.thelatelab.com';
const files = {
    loader: 'application/javascript',
    framework: 'application/javascript',
    wasm: 'application/wasm',
    data: 'application/octet-stream',
};

async function getFile(name) {
    const response = await fetch(new URL('./payload/' + build + '/' + name, import.meta.url),
        { credentials: 'same-origin', cache: 'no-store' });
    if (!response.ok) throw new Error('The preview files could not be downloaded.');
    return response.arrayBuffer();
}

async function unlockKey(password) {
    const salt = await getFile('salt.bin');
    const material = await crypto.subtle.importKey('raw', encode.encode(password), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: 600000, hash: 'SHA-256' },
        material, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
}

async function openSpeechSession(code) {
    const response = await fetch(`${speechApi}/session`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code }),
        credentials: 'omit',
        redirect: 'error',
        cache: 'no-store',
        signal: AbortSignal.timeout(12000),
    }).catch(() => { throw new Error('The staging speech service did not respond. Try again.'); });
    if (!response.ok)
        throw new Error(response.status === 401 ? 'The staging speech service did not accept the access code.' :
            'The staging speech service is unavailable. Try again.');
    const session = await response.json();
    if (typeof session?.token !== 'string' || !session.token)
        throw new Error('The staging speech service did not issue a session.');
    window.tellStoryBeta = {
        speechEnabled: true,
        assessmentPath: `${speechApi}/assess`,
        speechSession: session.token,
    };
}

async function unpack(key, role) {
    const buffer = await getFile(role + '.bin');
    const clear = await crypto.subtle.decrypt({
        name: 'AES-GCM',
        iv: buffer.slice(0, 12),
        additionalData: encode.encode('tellastory-beta/' + role),
    }, key, buffer.slice(12));
    const uncompressed = new Blob([clear]).stream().pipeThrough(new DecompressionStream('gzip'));
    const stream = await new Response(uncompressed).blob();
    return URL.createObjectURL(new Blob([stream], { type: files[role] }));
}

function loadUnityScript(url) {
    return new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = url;
        script.onload = resolve;
        script.onerror = () => reject(new Error('The game loader could not start.'));
        document.head.append(script);
    });
}

form.addEventListener('submit', async event => {
    event.preventDefault();
    if (button.disabled) return;
    button.disabled = true;
    const urls = {};
    try {
        if (!globalThis.crypto?.subtle || !globalThis.DecompressionStream)
            throw new Error('Open the preview in an up-to-date browser over HTTPS.');
        status.textContent = 'Unlocking…';
        let code = input.value.trim();
        input.value = '';
        const key = await unlockKey(code);
        urls.loader = await unpack(key, 'loader');
        await openSpeechSession(code);
        code = '';
        for (const entry of ['framework', 'wasm', 'data']) {
            status.textContent = 'Loading the game…';
            urls[entry] = await unpack(key, entry);
        }
        await loadUnityScript(urls.loader);
        canvas.hidden = false;
        const game = await createUnityInstance(canvas, {
            dataUrl: urls.data,
            frameworkUrl: urls.framework,
            codeUrl: urls.wasm,
            companyName: 'The Late Lab',
            productName: 'Tell a Story',
            productVersion: '0.1',
            devicePixelRatio: Math.min(window.devicePixelRatio, 1.5),
        }, progress => { status.textContent = `Starting the game… ${Math.round(progress * 100)}%`; });
        const publishVisibility = hidden =>
            game.SendMessage('Tell a Story', 'OnWebPageVisibility', hidden ? 'hidden' : 'visible');
        document.addEventListener('visibilitychange', () => publishVisibility(document.hidden));
        window.addEventListener('pagehide', () => publishVisibility(true));
        window.addEventListener('pageshow', () => publishVisibility(document.hidden));
        if (document.hidden) publishVisibility(true);
        gate.hidden = true;
        canvas.focus();
    } catch (error) {
        delete window.tellStoryBeta;
        canvas.hidden = true;
        status.textContent = error.name === 'OperationError' ? 'That access code did not unlock the preview.' :
            error instanceof Error ? error.message : 'The preview could not start.';
        button.disabled = false;
        input.focus();
    } finally {
        for (const url of Object.values(urls)) URL.revokeObjectURL(url);
    }
});

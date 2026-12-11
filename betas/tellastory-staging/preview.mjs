const button = document.querySelector('#play');
const status = document.querySelector('#status');
const start = document.querySelector('#gate');
const canvas = document.querySelector('#game');
const build = document.querySelector('meta[name="preview-build"]').content;
const payload = new URL(`./payload/${build}/`, import.meta.url);
const asset = name => new URL(name, payload).href;
const speechApi = 'https://tellastory-speech-staging.thelatelab.com';

async function openSpeechSession() {
    const response = await fetch(`${speechApi}/session`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: '{}',
        credentials: 'omit',
        redirect: 'error',
        cache: 'no-store',
        signal: AbortSignal.timeout(12000),
    });
    if (!response.ok) throw new Error('The speech service could not start. Please try again.');
    const session = await response.json();
    if (typeof session?.token !== 'string' || !session.token)
        throw new Error('The speech service could not open a session.');
    window.tellStoryBeta = {
        speechEnabled: true,
        assessmentPath: `${speechApi}/assess`,
        speechSession: session.token,
    };
}

function loadUnityScript() {
    if (typeof window.createUnityInstance === 'function') return Promise.resolve();
    return new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = asset('WebGL.loader.js');
        script.onload = resolve;
        script.onerror = () => {
            script.remove();
            reject(new Error('The game could not download. Please try again.'));
        };
        document.head.append(script);
    });
}

button.addEventListener('click', async () => {
    if (button.disabled) return;
    button.disabled = true;
    status.textContent = 'Connecting to the speech service…';
    try {
        await openSpeechSession();
    } catch {
        status.textContent = 'Could not connect to the speech service. Please try again.';
        button.disabled = false;
        return;
    }

    try {
        status.textContent = 'Downloading the game…';
        await loadUnityScript();
        canvas.hidden = false;
        const game = await window.createUnityInstance(canvas, {
            dataUrl: asset('WebGL.data.unityweb'),
            frameworkUrl: asset('WebGL.framework.js.unityweb'),
            codeUrl: asset('WebGL.wasm.unityweb'),
            streamingAssetsUrl: asset('StreamingAssets'),
            companyName: 'The Late Lab',
            productName: 'Tell a Story',
            productVersion: build,
            devicePixelRatio: Math.min(window.devicePixelRatio || 1, 1.5),
        }, progress => { status.textContent = `Starting the game… ${Math.round(progress * 100)}%`; });
        const publishVisibility = hidden =>
            game.SendMessage('Tell a Story', 'OnWebPageVisibility', hidden ? 'hidden' : 'visible');
        document.addEventListener('visibilitychange', () => publishVisibility(document.hidden));
        window.addEventListener('pagehide', () => publishVisibility(true));
        window.addEventListener('pageshow', () => publishVisibility(document.hidden));
        if (document.hidden) publishVisibility(true);
        start.hidden = true;
        canvas.focus();
    } catch (error) {
        delete window.tellStoryBeta;
        canvas.hidden = true;
        status.textContent = 'The game could not start. Please try again.';
        console.error('Unity WebGL startup failed', error);
        button.disabled = false;
    }
});

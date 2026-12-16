const button = document.querySelector('#play');
const status = document.querySelector('#status');
const start = document.querySelector('#gate');
const canvas = document.querySelector('#game');
const build = document.querySelector('meta[name="preview-build"]').content;
const payload = new URL(`./payload/${build}/`, import.meta.url);
const asset = name => new URL(name, payload).href;
const speechApi = 'https://tellastory-speech-staging.thelatelab.com';

function prepareSpeech() {
    const settings = {
        speechEnabled: true,
        assessmentPath: speechApi + '/assess',
        speechSession: '', pending: null, expires: 0,
        refreshSession(force = false) {
            if (settings.pending) return settings.pending;
            if (!force && settings.speechSession && Date.now() < settings.expires)
                return Promise.resolve(settings.speechSession);
            settings.speechSession = '';
            const controller = new AbortController();
            const timer = setTimeout(() => controller.abort(), 2400);
            settings.pending = fetch(speechApi + '/session', {
                method: 'POST', headers: { 'Content-Type': 'application/json' },
                body: '{}', credentials: 'omit', redirect: 'error', cache: 'no-store',
                signal: controller.signal,
            }).then(r => {
                if (!r.ok) throw new Error();
                return r.json();
            }).then(session => {
                if (typeof session?.token !== 'string' || !session.token) throw new Error();
                settings.expires = Date.now() + 3 * 3600000;
                return settings.speechSession = session.token;
            }).catch(() => '').finally(() => {
                clearTimeout(timer);
                settings.pending = null;
            });
            return settings.pending;
        }
    };
    window.tellStoryBeta = settings;
    settings.refreshSession();
}
window.addEventListener('online', () => window.tellStoryBeta?.refreshSession?.());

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
    prepareSpeech();
    try {
        status.textContent = 'Downloading the game…';
        await loadUnityScript();
        canvas.hidden = false;
        const game = await window.createUnityInstance(canvas, {
            dataUrl: asset('WebGL.data.unityweb'),
            frameworkUrl: asset('WebGL.framework.js.unityweb'),
            codeUrl: asset('WebGL.wasm.unityweb'),
            streamingAssetsUrl: new URL('/betas/tellastory_release/payload/tellastory-web-release-20261215-rc1/StreamingAssets', import.meta.url).href,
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

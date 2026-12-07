const launch = document.querySelector('#launch');
const status = document.querySelector('#status');
const button = document.querySelector('#play');
const canvas = document.querySelector('#game');
const release = document.querySelector('meta[name="preview-build"]').content;
const payload = new URL('./payload/' + release + '/', document.currentScript.src);
const file = name => new URL(name, payload).href;

function loadUnityScript() {
    return new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = file('WebGL.loader.js');
        script.onload = resolve;
        script.onerror = () => {
            script.remove();
            reject(new Error('No se pudo descargar el juego.'));
        };
        document.head.append(script);
    });
}

button.addEventListener('click', async () => {
    button.disabled = true;
    status.textContent = 'Cargando el juego…';
    try {
        if (!window.createUnityInstance) await loadUnityScript();
        canvas.hidden = false;
        const game = await window.createUnityInstance(canvas, {
            dataUrl: file('WebGL.data.unityweb'),
            frameworkUrl: file('WebGL.framework.js.unityweb'),
            codeUrl: file('WebGL.wasm.unityweb'),
            streamingAssetsUrl: file('StreamingAssets'),
            companyName: 'The Late Lab',
            productName: 'Tell a Story',
            productVersion: '0.1',
            devicePixelRatio: Math.min(window.devicePixelRatio, 1.5),
        }, progress => { status.textContent = `Cargando el juego… ${Math.round(progress * 100)} %`; });
        const publishVisibility = hidden => {
            game.SendMessage('Tell a Story', 'OnWebPageVisibility', hidden ? 'hidden' : 'visible');
        };
        document.addEventListener('visibilitychange', () => publishVisibility(document.hidden));
        window.addEventListener('pagehide', () => publishVisibility(true));
        window.addEventListener('pageshow', () => publishVisibility(document.hidden));
        if (document.hidden) publishVisibility(true);
        launch.hidden = true;
        canvas.focus();
    } catch {
        canvas.hidden = true;
        status.textContent = 'El juego no pudo iniciar. Inténtalo de nuevo o usa otro navegador.';
        button.disabled = false;
        button.focus();
    }
});

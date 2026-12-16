// The recovery shell does not depend on Unity starting, WebSockets or game state globals.

window.ArcadeLabRecovery = function (root) {
  // The hosted NI player receives connection, room, QR and scene checks from Unity.
  // Only the local relay serves /health and build-info.json.
  const staticPlayer = root.hasAttribute?.('data-static-player') === true;

  const $ = id => root.querySelector('#' + id);

  const locales = ['en','es','ja','ko','zh-Hans','it','de','fr','pt-BR'];
  const canonical = tag => locales.find(code => code.split('-')[0] === String(tag).toLowerCase().split(/[-_]/)[0]);
  let instance, state, language = canonical(navigator.language) || 'en', strings = {};
  let note = '', previousLanguage;

  let loaded = false, failed = false, lastProgress = Date.now(), lastFrame = Date.now(), frame = -1;

  let health = 'waiting', build = 'waiting', release = '', report = '', copying = false;

  // Remain usable even if the shared catalog or the Unity loader fails.
  const fallback = {
    en: {open:'Having trouble?', title:'Diagnostics & recovery', check:'Check again', retry:'Retry connection', qr:'Regenerate QR', copy:'Copy report', close:'Close', copied:'Report copied', 'no-link':'No join link yet'},
    es: {open:'¿Algo no funciona?', title:'Diagnóstico y recuperación', check:'Comprobar otra vez', retry:'Reintentar conexión', qr:'Regenerar QR', copy:'Copiar informe', close:'Cerrar', copied:'Informe copiado', 'no-link':'Aún no hay enlace'}
  };
  const browser = {
    'latest': ["Reload latest build","Recargar última versión","最新版を再読み込み","최신 버전 다시 로드","重新加载最新版","Ricarica ultima versione","Aktuelle Version laden","Recharger la dernière version","Recarregar última versão"],
    'offline': ["Server offline. Check your connection and try again.","Servidor no disponible. Revisa tu conexión y vuelve a intentarlo.","サーバーに接続できません。通信状態を確認して再試行してください。","서버에 연결할 수 없습니다. 연결을 확인하고 다시 시도하세요.","服务器不可用。请检查网络连接后重试。","Server non disponibile. Controlla la connessione e riprova.","Server offline. Verbindung prüfen und erneut versuchen.","Serveur indisponible. Vérifie ta connexion et réessaie.","Servidor indisponível. Verifique a conexão e tente de novo."],
    'waiting': ["Waiting for the player…","Esperando al juego…","ゲームを起動中…","게임 시작 대기 중…","正在等待游戏启动…","In attesa del gioco…","Warte auf Spiel…","Chargement du jeu…","Aguardando o jogo…"],
    'ready': ["Player loaded","Juego cargado","ゲーム読み込み完了","게임 로딩 완료","游戏已加载","Gioco caricato","Spiel geladen","Jeu chargé","Jogo carregado"],
    'failed': ["Player did not load or stopped responding","El juego no cargó o dejó de responder","ゲームを読み込めないか、応答がありません","게임이 로드되지 않았거나 응답하지 않습니다","游戏未加载或已停止响应","Gioco non caricato o bloccato","Spiel nicht geladen oder reagiert nicht","Le jeu n’a pas chargé ou ne répond plus","O jogo não carregou ou não responde"],
    'host': ["Server","Servidor","サーバー","서버","服务器","Server","Server","Serveur","Servidor"],
    'build': ["Web build","Versión web","ブラウザ版","웹 버전","网页版","Versione web","Webversion","Version web","Versão web"],
    'state-ready': ["Available","Disponible","利用可能","사용 가능","可用","Disponibile","Verfügbar","Disponible","Disponível"],
    'state-offline': ["Offline","Sin conexión","オフライン","오프라인","离线","Offline","Offline","Hors ligne","Offline"],
    'state-unavailable': ["Unavailable","No disponible","利用不可","사용 불가","不可用","Non disponibile","Nicht verfügbar","Indisponible","Indisponível"],
    'state-waiting': ["Checking","Comprobando","確認中","확인 중","正在检查","Verifica in corso","Prüfung läuft","Vérification","Verificando"],
    'manual': ["Select and copy the report below.","Selecciona y copia el informe de abajo.","下のレポートを選択してコピーしてください。","아래 보고서를 선택하고 복사하세요.","请选择并复制下方报告。","Seleziona e copia il rapporto qui sotto.","Bericht unten auswählen und kopieren.","Sélectionne et copie le rapport ci-dessous.","Selecione e copie o relatório abaixo."],
    'report': ["Diagnostic report","Informe de diagnóstico","診断レポート","진단 보고서","诊断报告","Rapporto diagnostico","Diagnosebericht","Rapport de diagnostic","Relatório de diagnóstico"],
    'browser-help': ["Retry keeps a healthy room and its players. Reloading restarts the game and phones may need to scan the new QR code.","Reintentar conserva la sala activa y sus jugadores. Recargar reinicia el juego y quizá deban escanear el nuevo QR.","再接続では利用中のルームとプレイヤーが維持されます。再読み込みするとゲームが再起動し、新しいQRコードの読み取りが必要になる場合があります。","다시 연결하면 사용 중인 방과 플레이어가 유지됩니다. 새로고침하면 게임이 다시 시작되며 새 QR 코드를 스캔해야 할 수 있습니다.","重连会保留正常运行的房间和玩家。重新加载会重启游戏，手机可能需要扫描新的二维码。","Riconnetti mantiene la sala attiva e i giocatori. Ricaricare riavvia il gioco e potrebbe servire una nuova scansione del QR.","Neu verbinden behält einen aktiven Raum und seine Spieler bei. Beim Neuladen startet das Spiel neu. Eventuell müsst ihr den neuen QR-Code scannen.","La reconnexion conserve la salle active et les joueurs. Recharger relance le jeu. Il faudra peut-être scanner le nouveau QR.","Reconectar mantém a sala ativa e os jogadores. Recarregar reinicia o jogo e pode ser preciso escanear o novo QR."],
    'resolution': ["Resolution","Resolución","解像度","해상도","分辨率","Risoluzione","Auflösung","Résolution","Resolução"],
    'sound': ["Enable sound","Activar sonido","音をオン","소리 켜기","开启声音","Attiva audio","Ton an","Activer le son","Ativar som"],
    'fullscreen': ["Fullscreen","Pantalla completa","全画面","전체 화면","全屏","Schermo intero","Vollbild","Plein écran","Tela cheia"],
  };
  const text = key => strings['room.recovery.' + key]?.[language] || browser[key]?.[locales.indexOf(language)] ||
    fallback[language]?.[key] || fallback.en[key] || key;

  function render() {
    if (language !== previousLanguage) {
      previousLanguage = language;
      if (document.documentElement) document.documentElement.lang = language;
      const footer = document.getElementById?.('unity-footer');
      if (footer) {
        footer.querySelector('#unity-sound-button').textContent = text('sound');
        footer.querySelector('#unity-resolution-label').textContent = text('resolution');
        footer.querySelector('#unity-resolution').setAttribute('aria-label', text('resolution'));
        const full = footer.querySelector('#unity-fullscreen-button');
        full.title = text('fullscreen');
        full.setAttribute('aria-label', full.title);
      }
      $('recovery-web-panel').setAttribute?.('aria-label', text('title'));
      $('recovery-web-report').setAttribute?.('aria-label', text('report'));
    }
    $('recovery-web-note').textContent = note ? text(note) : '';

    for (const key of ['open','title','check','retry','qr','copy','close','latest']) $('recovery-web-' + key).textContent = text(key);

    $('recovery-web-explanation').textContent = text('browser-help');
    const rows = [failed ? text('failed') : loaded ? text('ready') : text('waiting')];
    if (!staticPlayer) rows.push(text('host') + ': ' + text('state-'+health), text('build') + ': ' + text('state-'+build) + (release ? ' · ' + release : ''));

    for (const check of state?.checks || []) rows.push(text(check.id === 'qr' ? 'qr-code' : check.id) + ': ' + (strings[check.messageKey]?.[language] || check.messageKey));

    $('recovery-web-status').textContent = rows.join('\n');

    $('recovery-web-offline').textContent = health === 'offline' ? text('offline') : '';

    const link = $('recovery-web-link'); let safe;

    try { const parsed = new URL(state?.joinUrl); if (['http:', 'https:'].includes(parsed.protocol) && !parsed.username && !parsed.password) safe = parsed.href; } catch {}

    link.textContent = safe || text('no-link'); link.href = safe || '#'; link.hidden = !safe;

    $('recovery-web-retry').disabled = !instance; $('recovery-web-qr').disabled = !instance;

    const relay = staticPlayer ? {} : {release,host:health,build};
    report = JSON.stringify({version:1,...relay,player:failed?'failed':loaded?'loaded':'waiting',game:state?.report ? JSON.parse(state.report) : null}, null, 2);

    if (!copying) $('recovery-web-report').value = report;

  }

  async function request(path) {

    const controller = new AbortController(), timer = setTimeout(() => controller.abort(), 4500);

    try { const r = await fetch(path, {cache:'no-store',signal:controller.signal}); if (!r.ok) throw Error('unavailable'); return await r.json(); }

    finally { clearTimeout(timer); }

  }

  async function check() {
    if (staticPlayer) {
      if (instance) instance.SendMessage('Arcade Recovery','Recover','check');
      render();
      return;
    }

    const [h,b] = await Promise.allSettled([request('/health'),request('build-info.json')]);

    health = h.status === 'fulfilled' && h.value.service === 'arcadelab-relay' ? 'ready' : 'offline';

    build = b.status === 'fulfilled' && b.value.status === 'Succeeded' ? 'ready' : 'unavailable';

    release = b.status === 'fulfilled' ? String(b.value.release || '') : '';

    if(instance) instance.SendMessage('Arcade Recovery','Recover','check'); render();

  }

  function open() { $('recovery-web-panel').hidden = false; render(); void check(); }

  $('recovery-web-open').onclick = open;

  $('recovery-web-close').onclick = () => { $('recovery-web-panel').hidden = true; };

  $('recovery-web-check').onclick = check;

  $('recovery-web-retry').onclick = () => { if(instance) instance.SendMessage('Arcade Recovery','Recover','retry'); };

  $('recovery-web-qr').onclick = () => {
    if (!instance) return;
    if (health === 'offline') { openLatest(); return; }
    if ($('recovery-web-link').hidden) instance.SendMessage('Arcade Recovery','Recover','retry');
    instance.SendMessage('Arcade Recovery','Recover','qr');
    void check();
  };

  $('recovery-web-copy').onclick = async () => {

    const area = $('recovery-web-report'); area.hidden = false; area.value = report; area.select(); copying = true;

    try { await navigator.clipboard.writeText(report); $('recovery-web-note').textContent = text(note = 'copied'); }

    catch { $('recovery-web-note').textContent = text(note = 'manual'); }

    finally { copying = false; }

  };

  function openLatest() {
    const url = new URL(location.href);
    if (health === 'offline' && url.hostname.endsWith('.trycloudflare.com')) {
      location.replace('https://thelatelab.com/betas/ArcadeLab/');
      return;
    }
    url.searchParams.set('fresh', Date.now());
    location.replace(url.href);
  }

  $('recovery-web-latest').onclick = openLatest;

  const receive = json => {

    try { const next = JSON.parse(json); if (!Array.isArray(next.checks)) return; state = next; language = canonical(next.locale) || language; if(next.frame !== frame){frame=next.frame;lastFrame=Date.now();failed=false;} render(); } catch {}

  };

  window.ArcadeRecoveryState = receive;

  const watchdog = setInterval(() => {

    if(document.hidden) return;

    if((!loaded && Date.now()-lastProgress>45000) || (loaded && Date.now()-lastFrame>25000)) { failed=true; open(); lastFrame=lastProgress=Date.now(); }

  }, 4000);

  addEventListener('beforeunload',()=>{clearInterval(watchdog);if(window.ArcadeRecoveryState===receive)delete window.ArcadeRecoveryState;},{once:true});

  void fetch('TemplateData/recovery-locale.json').then(r=>r.json()).then(data=>{strings=data;previousLanguage=undefined;render();}).catch(()=>{});

  render();

  return {progress(){lastProgress=Date.now();},ready(player){instance=player;loaded=true;lastFrame=Date.now();render();},failed(){failed=true;open();}};

};


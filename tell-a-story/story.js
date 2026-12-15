(() => {
  'use strict';
  const q = (s, root = document) => root.querySelector(s);
  const all = (s, root = document) => Array.from(root.querySelectorAll(s));
  const media = !!q('#trailer');
  const local = location.protocol === 'file:';
  const lang = new URL(location.href).searchParams.get('lang') === 'es' ? 'es' : 'en';
  const tr = (a, b) => lang === 'es' ? b : a;
  document.documentElement.lang = lang;
  document.title = (media ? tr('Media', 'Multimedia') + ' · ' : '') + tr('Tell a Story', 'Lee conmigo') + ' · The Late Lab';
  if (lang === 'es') {
    all('[data-es]').forEach(el => el.textContent = el.dataset.es);
    all('[data-alt]').forEach(el => el.alt = el.dataset.alt);
  }
  const locale = q('#locale');
  q('#langlabel').textContent = tr('English', 'Español');
  locale.value = lang;
  locale.addEventListener('change', () => {
    const addr = new URL(location.href);
    if (locale.value === 'es') addr.searchParams.set('lang', 'es');
    else addr.searchParams.delete('lang');
    location.assign(addr.href);
  });
  all('[data-local]').forEach(el => {
    if (el.getAttribute('href').startsWith('#')) return;
    const dest = new URL(el.href);
    if (lang === 'es') dest.searchParams.set('lang', 'es');
    if (!local) dest.pathname = dest.pathname.replace(/index\.html$/, '');
    el.href = dest.href;
  });
  const menu = q('.menu'), header = q('.mast');
  const toggle = visible => {
    menu.setAttribute('aria-expanded', String(visible));
    header.classList.toggle('expanded', visible);
  };
  menu.onclick = () => toggle(menu.getAttribute('aria-expanded') !== 'true');
  document.addEventListener('click', e => { if (!menu.contains(e.target)) toggle(false); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && header.classList.contains('expanded')) {toggle(false); menu.focus();}
  });
  header.addEventListener('focusout', e => { if (!header.contains(e.relatedTarget)) toggle(false); });

  if (!media) {
    const lines = {
      'pine-en': ['That night, a blue fairy came to the workshop.', [0.06,0.31,0.87,1.05,1.31,1.67,1.9,2.01,2.11]],
      'pine-es': ['Esa noche, un hada azul llegó al taller.', [0.12,0.46,1.26,1.58,1.92,2.41,2.73,2.86]],
      'race-en': ['The hare runs ahead.', [0.05,0.23,0.59,0.83]],
      'race-es': ['La liebre se adelanta.', [0.11,0.36,0.77,0.93]]
    };
    let active = null;
    const status = q('#sample-status');
    function stop() {
      if (!active) return;
      const {frame, audio, btn, words} = active;
      active = null;
      cancelAnimationFrame(frame);
      audio.pause();
      btn.setAttribute('aria-pressed','false');
      words.forEach(w => w.classList.remove('speaking'));
    }
    all('[data-book]').forEach(article => {
      const key = article.dataset.book + '-' + lang;
      const [text, times] = lines[key];
      const row = q('.words', article);
      const btn = q('.listen', article);
      const clip = index => {
        const url = 'sounds/' + key + (index < 0 ? '' : '-' + index) + '.wav';
        const same = active && active.url === url;
        stop();
        if (same && index < 0) return;
        status.textContent = '';
        const audio = new Audio(url);
        const state = {url, audio, btn, words, frame: 0};
        active = state;
        btn.setAttribute('aria-pressed', String(index < 0));
        let last = -1;
        const update = () => {
          if (active !== state) return;
          let current = index;
          if (index < 0) current = Math.max(0,times.filter(t => audio.currentTime >= t).length - 1);
          if (last !== current) {
            if (words[last]) words[last].classList.remove('speaking');
            words[current].classList.add('speaking');
            last = current;
          }
          if (index < 0) state.frame = requestAnimationFrame(update);
        };
        const error = () => {
          if (active !== state) return;
          stop();
          status.textContent = tr('Audio could not play. Check your sound settings and try again.', 'No se pudo reproducir el audio. Revisa el sonido e intenta de nuevo.');
        };
        audio.addEventListener('ended', () => { if (active === state) stop(); });
        audio.addEventListener('error', error, {once:true});
        audio.play().then(update).catch(error);
      };
      row.replaceChildren();
      const words = text.split(' ').map((token,index) => {
        const word = document.createElement('button');
        word.className = 'word';
        word.textContent = token;
        word.setAttribute('aria-label',tr('Hear ', 'Escuchar ') + token);
        word.onclick = () => clip(index);
        row.append(word, ' ');
        return word;
      });
      btn.onclick = () => clip(-1);
    });
    document.addEventListener('visibilitychange', () => {if (document.hidden) stop();});
    window.addEventListener('pagehide', stop);
    const compare = q('.compare');
    const show = next => {
      compare.dataset.state = next;
      all('[data-scene]').forEach(btn => btn.setAttribute('aria-pressed',String(btn.dataset.scene === next)));
      q('.before').setAttribute('aria-hidden',String(next === 'glow'));
      q('.after').setAttribute('aria-hidden',String(next !== 'glow'));
    };
    show('quiet');
    all('[data-scene]').forEach(btn => btn.onclick = () => show(btn.dataset.scene));
    return;
  }

  const player = q('#trailer');
  const poster = q('.poster');
  const formats = all('[data-format]');
  const msg = q('#video-status');
  const choice = () => {
    const hash = location.hash.slice(1);
    return ['portrait', 'landscape'].includes(hash) ? hash : matchMedia('(max-width: 620px)').matches ? 'portrait' : 'landscape';
  };
  let selected;
  const changeVideo = format => {
    if (format === selected) return;
    selected = format;
    const entry = formats.find(b => b.dataset.format === format);
    const path = entry.dataset.file;
    q('.duration').textContent = entry.dataset.length;
    player.pause();
    msg.textContent = '';
    q('.theater').dataset.view = format;
    formats.forEach(b => b.setAttribute('aria-pressed',String(b.dataset.format === format)));
    poster.hidden = false;
    player.hidden = true;
    if (player.hasAttribute('src')) {
      player.removeAttribute('src');
      player.load();
    }
    q('#open-film').href = path;
    q('#download-film').href = path;
    q('#download-film').download = 'Tell-a-Story-' + format + '.mp4';
  };
  formats.forEach(btn => {
    btn.onclick = () => {
      changeVideo(btn.dataset.format);
      try { history.replaceState(null,'','#' + selected); } catch { location.hash = selected; }
    };
  });
  window.addEventListener('hashchange', () => {
    if (['#portrait','#landscape'].includes(location.hash)) changeVideo(choice());
  });
  changeVideo(choice());
  const fallback = () => {
    msg.textContent = tr('Use “Open video” below the player to watch the MP4 directly.', 'Usa «Abrir video» debajo del reproductor para ver el MP4 directamente.');
  };
  player.addEventListener('error', fallback);
  poster.onclick = () => {
    poster.hidden = true;
    player.hidden = false;
    if (!player.hasAttribute('src')) player.src = q('#open-film').href;
    player.focus({preventScroll:true});
    player.play().catch(e => { if (e.name !== 'AbortError') fallback(); });
  };
  document.addEventListener('visibilitychange', () => { if (document.hidden) player.pause(); });

  const gallery = all('.shot');
  const viewer = q('#viewer');
  let current = 0;
  function showShot(i) {
    current = (i + gallery.length) % gallery.length;
    const shot = gallery[current];
    const text = q('img',shot).alt;
    const image = q('#large');
    image.src = shot.href;
    image.alt = text;
    q('#caption').textContent = (current+1) + ' / ' + gallery.length + '  ·  ' + text;
  }
  if (viewer.showModal) {
    gallery.forEach((shot, i) => {
      shot.onclick = ev => {
        if (ev.ctrlKey || ev.metaKey || ev.shiftKey) return;
        ev.preventDefault();
        player.pause();
        showShot(i);
        viewer.showModal();
      };
    });
    q('.exit').onclick = () => viewer.close();
    q('.prev').onclick = () => showShot(current-1);
    q('.next').onclick = () => showShot(current+1);
    viewer.addEventListener('click', e => { if(e.target === viewer) viewer.close(); });
    viewer.addEventListener('keydown',e => {
      if(e.key === 'ArrowLeft') showShot(current-1);
      if(e.key === 'ArrowRight') showShot(current+1);
    });
  }
})();

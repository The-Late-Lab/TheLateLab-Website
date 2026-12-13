// Keep the shelf readable. Only one of the four silent clips plays at once.
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const previews = Array.from(document.querySelectorAll('.preview'));
const visible = new Set();
let automatic = !motion.matches && !navigator.connection?.saveData;
let active = null;

function resetPreview(frame) {
  const video = frame.querySelector('video');
  video.pause();
  video.currentTime = 0;
  frame.classList.remove('playing', 'paused');
  frame.querySelector('button').setAttribute('aria-label', 'Play ' + frame.dataset.title + ' preview');
  if (frame === active) active = null;
}

function playPreview(frame) {
  if (active && frame !== active) resetPreview(active);
  active = frame;
  const video = frame.querySelector('video');
  video.muted = true;
  video.play().catch(() => {
    if (active !== frame) return;
    automatic = false;
    resetPreview(frame);
  });
}

function startVisible() {
  if (!automatic || active || document.hidden) return;
  const first = previews.find(frame => visible.has(frame));
  if (first) playPreview(first);
}

const observer = new IntersectionObserver(entries => {
  for (const entry of entries) {
    const frame = entry.target;
    if (entry.intersectionRatio >= .5) visible.add(frame);
    else {
      visible.delete(frame);
      if (active === frame) resetPreview(frame);
    }
  }
  startVisible();
}, { threshold: .5 });

for (const frame of previews) {
  const video = frame.querySelector('video');
  const button = frame.querySelector('button');
  if (!video.canPlayType('video/webm; codecs="vp9"')) continue;
  frame.dataset.title = frame.closest('li').querySelector('h2').textContent;
  button.hidden = false;
  button.addEventListener('click', () => {
    automatic = false;
    if (video.paused) playPreview(frame);
    else {
      video.pause();
      frame.classList.replace('playing', 'paused');
      button.setAttribute('aria-label', 'Resume ' + frame.dataset.title + ' preview');
    }
  });
  video.addEventListener('playing', () => {
    if (active !== frame) return;
    frame.classList.remove('paused');
    frame.classList.add('playing');
    button.setAttribute('aria-label', 'Pause ' + frame.dataset.title + ' preview');
  });
  video.addEventListener('ended', () => {
    resetPreview(frame);
    if (!automatic || document.hidden) return;
    const ordered = previews.filter(item => visible.has(item));
    if (ordered.length) playPreview(ordered[(ordered.indexOf(frame) + 1) % ordered.length]);
  });
  video.addEventListener('error', () => {
    observer.unobserve(frame);
    visible.delete(frame);
    resetPreview(frame);
    button.hidden = true;
  });
  observer.observe(frame);
}

motion.addEventListener('change', () => {
  automatic = false;
  if (active) resetPreview(active);
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden && active) resetPreview(active);
  else startVisible();
});

'use strict';
const byId = id => document.getElementById(id);
const player = document.querySelector('video');
const start = byId('watch');
const viewer = byId('viewer');
const chapters = Array.from(document.querySelectorAll('[data-sec]'));
const texts = [
  "Producción de experiencias\ninmersivas y videojuegos\nEAFIT   /   CS0297   /   2027-1",
  "¿Qué tiene que hacer el jugador?\nEn Opossum Atelier, el jugador recibe un encargo y le da forma a una pieza de arcilla. Luego se la entrega al cliente.\nEn el video, fíjense en las señales que indican si el encargo quedó bien.\n¿Cómo sabrían que terminaron sin leer un mensaje?\nOpossum Atelier\nProyecto final   /   EAFIT 2026-2",
  "De la idea al juego · CDIO\nConcebir y diseñar\nDefinan para quién es el juego y qué debe sentir esa persona. Dibujen el recorrido y decidan qué cambia en cada tramo.\n¿Qué aprende en el primer minuto?\nImplementar y operar\nProgramen las interacciones en Unity con C#. Publiquen una versión jugable y observen a otra persona mientras la prueba.\n¿En qué parte necesita ayuda?\nQué vamos a evaluar\nPrueben la jugabilidad, la claridad visual, el rendimiento y la accesibilidad. Ajusten el juego con lo que observen.",
  "Dos proyectos durante el semestre\nProyecto guiado · 50 %\nEmpiezan con una propuesta individual. En la segunda clase forman equipos de tres, eligen una idea y la construyen en Unity.\nEntrega en la quinta clase.\nProyecto final · 50 %\nEl equipo define el alcance, reparte responsabilidades y presenta una versión intermedia antes de la entrega final.\nPreentrega 20 % y entrega 30 %.\nSi el juego también se presenta en otro curso\nRevisen que cumpla la rúbrica de esta asignatura y documenten el aporte de cada integrante.",
  "Plan del proyecto guiado · Clases 1 y 2\n01   Diseño individual\nCreen su repositorio. Definan el objetivo, ordenen los retos en un beat chart y dibujen el mapa a escala en LevelSketch.\n19 de enero\n02   Primer recorrido\nElijan un diseño. Una persona arma el espacio, otra conecta las interacciones y la tercera publica la primera versión web.\n26 de enero\nAntes del segundo encuentro\nDejen los recursos en su repositorio y compartan un video corto del mapa y del recorrido que proponen.",
  "Plan del proyecto guiado · Clases 3 a 5\n03   Integración\nConecten una mecánica, un efecto y la iluminación. Al terminar, debe ser posible jugar de principio a fin en el navegador.\n2 de febrero\n04   Pruebas cruzadas\nIntercambien los juegos sin dar instrucciones. Corrijan el primer bloqueo y preparen la página y el video.\n9 de febrero\n05   Entrega y evaluación cruzada · 16 de febrero\nCompartan la página, el juego web y un video corto. Cada integrante presenta evidencia de su trabajo.",
  "¿Qué hay que probar?\nEn Taw Breaker dos personas comparten la pantalla. Cada una debe reconocer su canica y anticipar hacia dónde va a salir.\nPídanle a otra pareja que juegue. Observen qué pasa antes del primer lanzamiento.\n¿Qué cambiarían si nadie sabe a dónde apuntar?\nTaw Breaker\nProyecto final   /   EAFIT 2026-2",
  "Proyecto final · ¿Cómo se calcula la nota?\nNota del equipo\nLa rúbrica evalúa el juego de 0 a 5. La preentrega permite detectar qué falta antes de publicar la versión final.\n¿Qué puede probar otra persona?\nAporte individual\nCada integrante acuerda sus tareas y deja evidencia verificable. Su cumplimiento define un multiplicador entre 0 y 1.\n¿Qué implementó cada integrante?\nNota del proyecto = nota del equipo × multiplicador individual\nSi el equipo obtiene 4,5 y el integrante cumple el 80 % de sus compromisos, su nota es 4,5 × 0,8 = 3,6.",
  "Seguimiento y comunicación\nDiscord · gio0753\nUsen el canal del equipo para compartir avances, dudas y bloqueos. Si una tarea cambia, acuerden y registren su reemplazo.\n¿Qué necesitan para continuar?\nGit y revisiones\nTrabajen en una rama y abran un pull request. Incluyan el enlace, qué cambió y cómo probarlo. Para arte, muestren el recurso en Unity.\n¿Dónde se ve el cambio en el juego?\nMartes de 6 a 9 a. m. · Bloque 38, MediaLab 206\nDel 19 de enero al 11 de mayo. Consulten el material y las fechas del curso en thelatelab.com/learn/.",
  "Propongan un recorrido de un minuto\n01   Definan qué debe conseguir el jugador y qué obstáculo se lo impide.\n02   Dibujen la entrada, la meta y dos momentos del recorrido en el mapa.\n03   Recorran el plano con el personaje del kit. Simulen las interacciones y midan cuánto se demora el recorrido.\nEntrega   Repositorio con el mapa, el beat chart, los recursos elegidos y un video corto.\nPrimera actividad individual"
];
let page = 1;
function playVideo(time) {
  player.controls = true;
  start.hidden = true;
  if (time !== undefined) player.currentTime = time;
  player.play().catch(() => { start.hidden = false; });
}
start.hidden = false;
player.controls = false;
start.addEventListener('click', () => playVideo());
document.querySelector('.chapters').hidden = false;
chapters.forEach(button => button.addEventListener('click', () => playVideo(Number(button.dataset.sec))));
player.addEventListener('timeupdate', () => {
  const active = chapters.filter(b => Number(b.dataset.sec) <= player.currentTime).pop();
  chapters.forEach(b => {
    if (b === active && player.currentTime < 80) b.setAttribute('aria-current','true');
    else b.removeAttribute('aria-current');
  });
});
player.addEventListener('ended', () => { start.hidden = false; player.controls = false; });
function display(n) {
  page = Math.max(1, Math.min(n, texts.length));
  byId('pos').textContent = String(page).padStart(2,'0') + ' / ' + texts.length;
  byId('slide').src = 'slides/' + page + '.png';
  byId('slide').alt = texts[page-1];
  byId('transcript').textContent = texts[page-1];
  byId('transcript').scrollTop = 0;
  byId('prev').disabled = page === 1;
  byId('next').disabled = page === texts.length;
}
if (typeof viewer.showModal === 'function') {
  document.querySelectorAll('[data-page]').forEach(a => a.addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    player.pause();
    display(Number(a.dataset.page));
    viewer.showModal();
  }));
}
byId('prev').onclick = () => display(page-1);
byId('next').onclick = () => display(page+1);
byId('close').onclick = () => viewer.close();
viewer.addEventListener('keydown', event => {
  if (event.key === 'ArrowRight') display(page+1);
  if (event.key === 'ArrowLeft') display(page-1);
});
byId('textView').onclick = () => {
  const text = byId('transcript').hidden;
  byId('transcript').hidden = !text;
  byId('slide').hidden = text;
  byId('textView').textContent = text ? 'Ver diapositiva' : 'Leer texto';
  byId('textView').setAttribute('aria-pressed',String(text));
};
if (!document.fullscreenEnabled) byId('full').hidden = true;
byId('full').onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch { byId('full').hidden = true; }
};
viewer.addEventListener('close', () => {
  if (document.fullscreenElement === document.documentElement) document.exitFullscreen();
});

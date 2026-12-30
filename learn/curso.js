'use strict';
// Para cambiar de semestre, edite este bloque. Las fechas son civiles de Bogotá.
// Use el primer día de clase y el lunes de cada semana completa de receso.
const semester = {
  period: '2027-1', group: '2582', firstClass: '2027-01-19',
  hours: '6:00 a 9:00 a. m.', room: 'El Poblado · Bloque 38 · MediaLab 206',
  breaks: {'2027-03-22': 'Semana Santa'},
  // Una fila por semana lectiva. El tercer campo señala entregas.
  weeks: [
    ['Diseño individual', 'Creen el repositorio y dibujen el recorrido a escala en LevelSketch.'],
    ['Primer nivel en equipo', 'Traigan el mapa, el beat chart, los recursos y el video. Formen equipos de tres y publiquen la primera versión web.', 'Propuesta individual'],
    ['Integración', 'Conecten la mecánica, los efectos y la iluminación. Prueben el recorrido completo en el navegador.'],
    ['Pruebas cruzadas', 'Intercambien juegos, corrijan el primer bloqueo y preparen la página y el video.'],
    ['Entrega del proyecto guiado', 'Presenten la página, el juego web, el video y el aporte de cada integrante. Habrá evaluación cruzada.', 'Proyecto guiado · 50 %'],
    ['Proyecto final', 'Definan la idea, el público y el alcance del juego.'],
    ['Planeación del equipo', 'Dividan el trabajo en tareas que se puedan verificar dentro del juego.'],
    ['Compromisos individuales', 'Cada integrante registra qué va a entregar y cómo se comprobará su aporte.', 'Compromisos'],
    ['Seguimiento del proyecto', 'Revisen los avances del equipo y comuniquen los bloqueos.'],
    ['Integración del proyecto', 'Prueben juntos los cambios de cada integrante.'],
    ['Preparación de la preentrega', 'Revisen qué puede probar otra persona en la versión jugable.'],
    ['Preentrega del proyecto final', 'Presenten una versión jugable para revisarla con la rúbrica del proyecto.', 'Preentrega · 20 %'],
    ['Revisión de la preentrega', 'Prioricen las correcciones y actualicen los compromisos que hayan cambiado.'],
    ['Pruebas del juego', 'Observen a otras personas jugar e identifiquen los principales bloqueos.'],
    ['Preparación de la entrega', 'Comprueben la versión que van a presentar y los enlaces a las evidencias.'],
    ['Entrega del proyecto final', 'Presenten el juego y muestren el trabajo de cada integrante con sus evidencias.', 'Proyecto final · 30 %']
  ]
};

const byId = id => document.getElementById(id);
const player = document.querySelector('video');
const start = byId('watch');
const viewer = byId('viewer');
const chapters = Array.from(document.querySelectorAll('[data-sec]'));
const texts = [
  "Producción de experiencias\ninmersivas y videojuegos\nEAFIT   /   CS0297   /   Estructura del curso",
  "¿Qué vamos a aprender?\nConcebir y diseñar\nElijan para quién van a crear el juego. Diseñen un recorrido en el que cada reto le enseñe algo al jugador.\n¿Qué debería entender en el primer minuto?\nImplementar y operar\nUsen C# en Unity para programar las interacciones. Publiquen una versión web y observen a alguien jugar sin darle pistas.\n¿Dónde se confunde y qué cambiarían?\nEl ciclo CDIO\nVan a concebir, diseñar, implementar y operar un juego. En cada prueba revisaremos jugabilidad, claridad visual, rendimiento y accesibilidad.",
  "Dos proyectos durante el semestre\nProyecto guiado · 50 %\nCada uno propone un juego. En la semana 2 forman equipos de tres y eligen una de las propuestas para desarrollarla en Unity.\nEntrega en la semana 5.\nProyecto final · 50 %\nEl equipo propone un juego, decide hasta dónde puede llegar y reparte las tareas. Cada integrante responde por lo que acuerde.\nPreentrega del 20 % y entrega del 30 %.\n¿Pueden usar el mismo proyecto en otro curso?\nSí, siempre que cumpla la rúbrica de esta asignatura y se pueda verificar el aporte de cada integrante.",
  "Proyecto guiado · Del mapa al primer nivel\nSemana 1 · Diseño individual\nCreen el repositorio. Definan el objetivo, ordenen los retos en un beat chart y dibujen el mapa a escala en LevelSketch.\nPrueben un recorrido de un minuto.\nSemana 2 · Primer nivel\nElijan un diseño. Una persona arma el escenario, otra conecta las interacciones y la tercera publica la primera versión web.\nPrueben el nivel en el navegador.\nPara la semana 2\nSuban al repositorio el mapa, el beat chart y los recursos elegidos. Compartan un video corto del recorrido.",
  "Proyecto guiado · Pruebas y entrega\nSemana 3 · Integración\nConecten una mecánica, un efecto y la iluminación. Al terminar, debe ser posible jugar de principio a fin en el navegador.\n¿Se puede llegar hasta la meta?\nSemana 4 · Pruebas\nIntercambien los juegos sin dar instrucciones. Corrijan el primer bloqueo y preparen la página y el video.\n¿Dónde se trabó el otro equipo?\nSemana 5 · Entrega y evaluación cruzada\nCompartan la página, el juego web y un video corto. Cada integrante presenta evidencia de su trabajo.",
  "Proyecto final · ¿Qué se entrega?\nSemana 8 · Compromisos\nCada integrante propone sus tareas, explica qué va a entregar y acuerda con el equipo cómo se comprobará el resultado.\nDejen los acuerdos por escrito.\nSemana 12 · Preentrega\nPresenten una versión jugable. Revisaremos el avance con la rúbrica final para decidir qué corregir o recortar.\nVale el 20 % del curso.\nSemana 16 · Entrega final · 30 % del curso\nPresenten el juego y muestren dónde se puede probar el trabajo de cada integrante. Incluyan los enlaces a las evidencias.",
  "Proyecto final · ¿Cómo se calcula la nota?\nNota del equipo\nEvaluamos el juego con la rúbrica del proyecto. El equipo recibe una nota de 0 a 5.\n¿Qué puede probar otra persona?\nAporte individual\nRevisamos las evidencias de los compromisos de cada integrante. Su cumplimiento se expresa con un valor entre 0 y 1.\n¿Qué pasa si una tarea cambia?\nNota del proyecto = nota del equipo × cumplimiento individual\nSi el equipo obtiene 4,5 y el integrante cumple el 80 % de sus compromisos, su nota es 4,5 × 0,8 = 3,6.",
  "¿Cómo vamos a trabajar?\nDiscord · gio0753\nUsen el canal del equipo para compartir avances, dudas y bloqueos. Si una tarea cambia, acuerden y registren su reemplazo.\n¿Qué necesitan para continuar?\nGit y revisiones\nTrabajen en una rama y abran un pull request. Expliquen qué cambió y cómo probarlo. Para arte, muestren el recurso en Unity.\n¿Dónde se ve el cambio en el juego?\nMaterial y calendario · thelatelab.com/learn/\nConsulten a qué semana corresponde cada fecha, cuándo hay entregas y qué deben preparar para la siguiente clase.",
  "¿Qué preguntas tienen?\nAntes de ver los juegos de otros semestres\n01   ¿Qué les gustaría aprender a hacer en Unity?\n02   ¿Qué dudas tienen sobre los equipos, los roles o las entregas?\n03   Si dos personas trabajan en la misma mecánica, ¿cómo mostrarían lo que hizo cada una?\nPara el video   Elijan un juego y piensen qué parte podrían construir en cinco semanas.",
  "Proyectos de\nsemestres anteriores\nVer el video en thelatelab.com/learn/"
];
const decks = {
  curso: {title:'Presentación del curso', pdf:'curso-eafit-2027-1.pdf', dir:'slides', pages:texts},
  juegos: {title:'Diseño de juegos', pdf:'juegos/diseno-de-juegos.pdf', dir:'juegos', pages:[
  "Diseño de juegos\n¿Qué decide el jugador?\n\nEAFIT   /   CS0297   /   Diseño de gameplay",
  "El guardia\n\n¿Cuándo cruzarían?\nLa alarma está al fondo. Un guardia vigila el paso y ya sospecha que hay alguien cerca.\nPueden esperar, avanzar agachados o distraerlo con un ruido.\n¿Qué mirarían antes de moverse?\n\nThe Last Thief   /   Sospecha al 4 %\n\nEl guardia lleva un signo de interrogación y el jugador espera al otro lado de una pared. El indicador marca un 4 % de sospecha.",
  "¿Qué hace quien diseña el gameplay?\n\nDefine las reglas\nCorrer permite avanzar más rápido y hace ruido. Si un guardia lo oye, se acerca a investigar.\n¿Qué se gana y qué se arriesga?\n\nDecide cómo explicarlas\nEl jugador ve un signo de interrogación sobre el guardia. El indicador de sospecha le permite anticipar la persecución.\n¿Qué entendería si apagara el sonido?\n\nDe la idea a la prueba\nQueremos que el jugador se sienta en peligro. ¿Cómo distinguirían a alguien que espera el momento de cruzar de alguien que no entiende el control?",
  "Una regla distinta\n\nJuegan las X\nEn el triqui clásico, las X ganan si ocupan la esquina superior derecha.\nAhora solo se permiten tres fichas por persona. Antes de jugar la cuarta, se retira la más antigua de ese color.\nSi sale la X marcada, ¿todavía ganan con esa jugada?\n\nTriqui   /   X₁ es la primera ficha que se retira\n\nTablero por filas. Arriba, X más antigua, X y casilla propuesta. En el centro, casilla libre, O y O. Abajo, O, casilla libre y X.",
  "¿Cómo cambia la estrategia?\n\nEn el triqui clásico\nLa esquina completa la fila superior. El jugador solo tiene que identificar la casilla que le falta.\nEl turno termina con tres X en línea.\n\nCon tres fichas por persona\nLa X de arriba a la izquierda desaparece. Ocupar la esquina superior derecha deja dos X en la fila.\nAhora importa el orden de las jugadas.\n\nPrueba en parejas\nJueguen dos rondas. En la segunda marquen la próxima ficha que saldrá. ¿Cuántas veces preguntaron de quién era el turno o qué ficha debían retirar?",
  "El ciclo de juego\n\nObservar, elegir y actuar\nLas raíces bloquean el camino. El jugador reconoce el obstáculo, elige fuego y lanza el hechizo.\nLas raíces se queman y dejan el paso libre. La siguiente barrera exige volver a elegir.\n¿Qué indicaría que el hechizo fue incorrecto?\n\nElemental Trial   /   Una regla que se puede repetir\n\nUna barrera de raíces rodea un núcleo verde. El jugador tiene seleccionado el hechizo de fuego.",
  "Cooperación\n\nLa primera sala\nHay dos placas y dos jugadores. Cada persona tiene que ocupar una placa para abrir el paso.\nAntes de avanzar, fíjense en los colores, la posición y los símbolos de cada placa.\n¿Qué parte de la regla se entiende sin leer?\n\nBound Together   /   Dos placas de entrada\n\nLos dos jugadores empiezan juntos. La placa azul está a la izquierda y la naranja a la derecha.",
  "Sincronización\n\nLa siguiente decisión\nAhora deben activar los dos pulsos con una diferencia máxima de cuatro segundos.\nUno ya se activó. Su compañero sigue al otro lado del muro.\nSi la pareja falla, ¿cambiarían el tiempo o la señal?\n\nBound Together   /   Un intento a contrarreloj\n\nLa pantalla se divide. El segundo jugador ya está sobre su placa y el primero aún debe llegar a la suya.",
  "¿Cómo se prueba una regla?\n\nPrimera partida\nObserven a una pareja nueva. Anoten cuándo activa el primer pulso, cuándo reacciona la otra persona y cuándo vence el tiempo.\n¿Vieron que el reloj había empezado?\n\nSegunda versión\nMantengan los cuatro segundos. Muestren la cuenta regresiva junto a ambas placas y prueben con otra pareja.\n¿Empezaron a coordinarse antes?\n\nCómo interpretar el resultado\nSi reconocen la señal y aun así no alcanzan la placa, midan el recorrido. Una prueba orienta el siguiente cambio. Repítanla con más parejas.",
  "El género orienta la decisión\n\nSigilo\nUna sala tiene dos salidas y un guardia. Si la meta es escapar sin ser visto, interesa saber hacia dónde mira y cuándo gira.\n¿Cuándo conviene arriesgarse?\n\nExploración\nUsen la misma sala. Retiren el guardia y dejen una pista sonora detrás de una puerta. Ahora hay que decidir qué ruta investigar.\n¿Por qué tomarían el camino largo?\n\nAlcance para cinco semanas\nElijan una experiencia, una decisión que se pueda repetir y un referente. Expliquen qué tomarían de ese juego y qué dejarían por fuera.",
  "Un documento de diseño de una página\n\nLa propuesta\nPara dos personas en el mismo computador. Deben abrir una compuerta antes de que se apague la primera placa.\nLa experiencia buscada es coordinación.\n\nLa regla que vamos a probar\nEl primer pulso inicia un reloj de cuatro segundos. Si el otro llega a tiempo, la puerta se abre. Si falla, pueden reintentar.\nObserven si se avisan antes de pulsar.\n\nQué registrar en el GDD\nAnoten el objetivo, los controles, la regla, cómo se comunica el resultado y qué van a medir. Después de la prueba, registren el cambio y el motivo.",
  "Taller de diseño\n\nDiseñen una decisión para el proyecto guiado\n01   Escojan un público y una situación. ¿Qué quiere conseguir el jugador y qué puede perder?\n02   Escriban una regla que se pueda representar en papel. Prueben una ronda con un compañero.\n03   Cambien una sola condición. Repitan la ronda y comparen qué decidió hacer el jugador.\nResultado   Una página con la propuesta, la regla, un boceto y una observación de la prueba. Usen esa decisión para diseñar el primer nivel."
]},
  niveles: {title:'Diseño de niveles', pdf:'niveles/diseno-de-niveles.pdf', dir:'niveles', pages:[
  "Diseño de niveles\nDel ritmo al espacio\n\nEAFIT   /   CS0297   /   Level design",
  "La primera pista\n\n¿Qué ven primero?\nEl personaje empieza junto al círculo verde. La llave brilla unos pasos más adelante.\nImaginen que quitamos el texto de la esquina superior izquierda.\n¿Hacia dónde caminarían y qué les hizo elegir ese rumbo?\n\nThe Last Thief   /   Entrada de la primera sala\n\nLa llave dorada brilla al norte del punto de inicio verde en la primera sala.",
  "¿Qué significa «nivel» en este taller?\n\nUn espacio que se juega\nEn este nivel hay dos salas unidas por un pasillo. Al entrar, el jugador busca una llave. Al volver, necesita llegar a la salida.\nUn mismo lugar puede tener dos usos.\n\nUna secuencia de decisiones\nEl diseño de gameplay define qué ocurre si nos ve un guardia. El diseño de niveles decide desde dónde podemos verlo y dónde hay refugio.\n¿Qué cambia si movemos el refugio?\n\nOtros usos de la palabra\nUn personaje puede subir de nivel sin salir de una sala. Una misma sala también puede tener varias oleadas. Para el ejercicio, dibujen el recorrido jugable.",
  "Antes del mapa, el beat chart\n\n¿Qué es un beat?\nUn momento en el que cambia la tarea, la información o la presión. Encontrar la llave cambia lo que el jugador puede hacer.\n¿Qué puede hacer ahora?\n\n¿Cómo se organiza?\nUsen una fila por momento. Escriban el objetivo, la acción, la señal de éxito y el tiempo que esperan que tome.\n¿Cómo sabrán si se entendió?\n\nEl ritmo se puede probar\nAlternen observación, riesgo y descanso. Los tiempos son una primera hipótesis. Después de jugar, comparen lo previsto con lo que ocurrió.",
  "Beat chart · Un recorrido de un minuto\n\nTiempo · Objetivo · Acción · Señal de avance\n\n0–10 s · Buscar la llave · Acercarse y usar E · Cambia la misión\n\n10–25 s · Pasar al guardia · Esperar o distraer · El guardia se aleja\n\n25–35 s · Anular la alarma · Usar el panel · Se abre el paso\n\n35–45 s · Robar la reliquia · Abrir el cofre · Se activa la salida\n\n45–60 s · Volver al inicio · Evitar la patrulla · Fin del recorrido\n\nTiempos propuestos para la prueba\nReservamos 60 segundos en total. Si alguien tarda 30 segundos en encontrar la llave, ¿qué observarían antes de moverla?",
  "Del papel al mapa\n\n¿Dónde ocurre cada momento?\nEn este plano, el inicio verde está a la derecha. La llave está en la primera sala y la alarma, en el paso violeta.\nLa reliquia está a la izquierda. Después hay que regresar a la entrada.\n¿Qué tramos se recorren dos veces?\n\nThe Last Thief   /   Cada casilla mide 5 × 5 m\n\nOcho columnas de cinco metros. Dos salas de tres por cuatro casillas se unen por un paso central de dos por dos. Se empieza en la derecha y se regresa tras llegar a la izquierda.",
  "¿Cabe el recorrido en un minuto?\n\nDistancia\nEl eje largo ocupa ocho casillas. Del centro de la primera al centro de la última hay siete intervalos de 5 m. Eso da 35 m.\nDe borde a borde son 40 m.\n\nTiempo\nSi el personaje se mueve a 5 m/s, recorrer 35 m en línea recta toma 7 s. La ida y el regreso sumarían 14 s sin pausas.\n¿Cuánto tiempo queda para decidir?\n\nEjemplo de cálculo\nLa velocidad de 5 m/s es un supuesto. Midan el trayecto real con el personaje del kit. Incluyan giros, esperas y desvíos.",
  "Prueba a escala\n\nDel dibujo al recorrido\nEn LevelSketch, pinten el piso y marquen inicio, objetivo, riesgos y bordes. Generen el Quad a 0,01 m sobre el piso.\nEl collider cubre todo el rectángulo. Sigan el dibujo y simulen las interacciones.\n¿En qué punto se detendrían a mirar?\n\nLevelSketch   /   Recorrido sobre un plano de práctica\n\nEn un plano de práctica, el personaje se encuentra cerca del inicio verde y tiene dos casillas rojas delante. El dibujo sirve para medir el recorrido.",
  "ProBuilder\n\nMarquen solo las esquinas\nEn vista superior, tracen el contorno con PolyShape a Y = 0 y snap de 5 m. Cierren en el primer punto.\nCambien el snap a 1 m. Con Shift extruyan 3 m hacia arriba y luego 3 m hacia abajo.\n¿Quedaron pasos libres y paredes sin techo?\n\nPrototipo   /   Prueben el nivel con sus colisiones\n\nDos salas de muros simples sin techo, con obstáculos en cada sala y un pasillo estrecho entre ellas.",
  "Muros y esquinas\n\nLa línea de visión\nUna esquina puede ocultar al guardia hasta que el jugador ya esté expuesto. Una abertura permite anticipar la patrulla.\nPrueben dos posiciones para el obstáculo junto al pasillo.\n¿Desde dónde se ve el peligro por primera vez?\n\nMódulos de 5 m   /   Comprueben la vista del jugador\n\nEl contorno del prototipo se conserva al reemplazar la geometría inicial por pisos de madera y paredes modulares.",
  "El regreso\n\nLa misma sala, otra meta\nAl volver con la reliquia, el jugador ya conoce la sala. La salida está abierta y el guardia sigue patrullando.\nEl refugio permite esperar antes de cruzar. La ruta más corta puede ser la más arriesgada.\n¿Qué harían para que el regreso se sienta distinto?\n\nThe Last Thief   /   Regreso a la entrada\n\nEl jugador se oculta junto a un arbusto mientras el guardia investiga un ruido durante el regreso.",
  "La prueba final\n\n¿Qué se sigue entendiendo?\nCon el arte y las luces, vuelvan a buscar el inicio, los refugios y la alarma. Prueben desde la cámara del jugador.\nSi alguien confunde una lámpara con la meta, observen qué le llamó la atención.\n¿Cambiarían la luz, la silueta o la ubicación?\n\nArte e iluminación   /   Comparen con el plano inicial\n\nLa vista elevada de las dos salas muestra cómo la luz cálida de las lámparas compite con las señales de los objetivos.",
  "Taller de nivel\n\nUn compañero juega sin recibir instrucciones\n01   Entreguen un beat chart y un mapa en vista superior. Incluyan escala, leyenda, inicio, objetivo, obstáculos y ruta.\n02   Recorran el Quad en Unity. Midan el tiempo y anoten dónde se detuvo el jugador o pidió ayuda.\n03   Muevan un elemento del mapa y repitan la prueba. Comparen el tiempo y la ruta con los del primer intento.\nResultado   Suban al repositorio el mapa y el beat chart. Compartan un video corto del recorrido y expliquen qué cambiaron."
]}
};
let activeDeck = decks.curso;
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
  const {pages,dir}=activeDeck;
  page = Math.max(1, Math.min(n, pages.length));
  byId('pos').textContent = String(page).padStart(2,'0') + ' / ' + pages.length;
  byId('slide').src = dir + '/' + page + '.png';
  byId('slide').alt = pages[page-1];
  byId('transcript').textContent = pages[page-1];
  byId('transcript').scrollTop = 0;
  byId('prev').disabled = page === 1;
  byId('next').hidden = page === pages.length;
  byId('playReel').hidden = page !== pages.length || activeDeck !== decks.curso;
  byId('finish').hidden = page !== pages.length || activeDeck === decks.curso;
}
function openDeck(key, n) {
  player.pause();
  activeDeck=decks[key];
  viewer.setAttribute('aria-label',activeDeck.title);
  byId('openPdf').href=activeDeck.pdf;
  if (!byId('transcript').hidden) byId('textView').click();
  display(n);
  if(!viewer.open) viewer.showModal();
}
if (typeof viewer.showModal === 'function') {
  document.querySelectorAll('[data-page]').forEach(a => a.addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey) return;
    event.preventDefault();
    openDeck(a.dataset.deck || 'curso', Number(a.dataset.page));
  }));
  function linkedLesson(){
    const lesson = {'#diseno-de-juegos':'juegos','#diseno-de-niveles':'niveles','#beat-chart':'niveles'}[location.hash];
    if (lesson) openDeck(lesson, location.hash==='#beat-chart'?5:1);
  }
  window.addEventListener('hashchange',linkedLesson);
  window.addEventListener('DOMContentLoaded',linkedLesson);
}
byId('finish').onclick=()=>viewer.close();
byId('playReel').onclick = () => {
  viewer.close();
  player.scrollIntoView({block:'center'});
  playVideo(0);
  player.focus({preventScroll:true});
};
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
  if (['#diseno-de-juegos','#diseno-de-niveles','#beat-chart'].includes(location.hash)){
    history.replaceState(null,'','#clases');
    byId('clases').scrollIntoView();
  }
});

// UTC sirve como representación de días enteros, sin conversiones de zona al mostrar fechas.
function showSemester(plan) {
  const DAY = 86400000;
  const key = day => new Date(day).toISOString().slice(0,10);
  const fmt = (day, options) => new Date(day).toLocaleDateString('es-CO', {...options, timeZone:'UTC'});
  const pretty = day => fmt(day, {day:'numeric',month:'long'});
  const capitalize = s => s[0].toUpperCase()+s.slice(1);
  const first = Date.parse(plan.firstClass);
  const weekday = (new Date(first).getUTCDay()+6)%7;
  const rows = [];
  for(let monday=first-weekday*DAY, n=0; n<plan.weeks.length; monday+=7*DAY){
    const pause = plan.breaks[key(monday)];
    const [title,details,due] = pause ? [pause, 'Receso sin clase. La numeración continúa la semana siguiente.'] : plan.weeks[n++];
    rows.push({monday, date:monday+weekday*DAY, n:pause?0:n, title,details,due});
  }
  const startDay=rows[0].monday, endDay=rows.at(-1).monday+6*DAY;
  const week = day => rows[Math.floor((day-startDay)/(7*DAY))];
  const monthOf = day => Date.UTC(new Date(day).getUTCFullYear(),new Date(day).getUTCMonth(),1);
  const move = (day,step) => Date.UTC(new Date(day).getUTCFullYear(),new Date(day).getUTCMonth()+step,1);
  const today = Date.parse(new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Bogota'}).format(new Date()));
  let selected = today<startDay ? first : today>endDay ? rows.at(-1).date : today;
  let month = monthOf(selected), mode = 'monthly';
  const filters = ['monthly','term','due'];
  byId('period').textContent=plan.period;
  byId('group').textContent='Grupo '+plan.group;
  document.title+=' '+plan.period;
  byId('range').textContent=pretty(first)+' – '+pretty(rows.at(-1).date)+' de '+new Date(rows.at(-1).date).getUTCFullYear();
  byId('hours').textContent=capitalize(fmt(first,{weekday:'long'}))+' · '+plan.hours;
  byId('room').textContent=plan.room;
  const cell = (tag,label,css='') => {
    const el=document.createElement(tag);
    el.textContent=label;
    el.className=css;
    return el;
  };
  function render(focusDay=false) {
    const grid=byId('monthGrid'), agenda=byId('events');
    const current=week(selected);
    byId('month').textContent=capitalize(fmt(month,{month:'long',year:'numeric'}));
    byId('earlier').disabled=month<=monthOf(startDay);
    byId('later').disabled=month>=monthOf(endDay);
    grid.replaceChildren(...['Sem.','Lu','Ma','Mi','Ju','Vi','Sá','Do'].map(t=>cell('span',t,'dow')));
    const top=month-((new Date(month).getUTCDay()+6)%7)*DAY;
    for(let monday=top;monday<move(month,1);monday+=7*DAY) {
      const row=week(monday);
      grid.append(cell('span',row ? row.n||'—' : '', 'weekNo'+(row===current?' chosen':'')));
      for(let day=monday;day<monday+7*DAY;day+=DAY) {
        if(monthOf(day)!==month){grid.append(cell('span',''));continue;}
        const cls=!row?'outsideTerm':!row.n?'break':day===row.date ? (row.due?'delivery':'classDay'):'';
        const el=cell(row?'button':'span',String(new Date(day).getUTCDate()),cls);
        if(row){
          el.setAttribute('aria-label',pretty(day)+', '+(row.n?'semana '+row.n:row.title)+(day===row.date && row.n?', '+(row.due||row.title):''));
          el.setAttribute('aria-pressed',String(day===selected));
          if(day===today)el.setAttribute('aria-current','date');
          el.onclick=()=>{selected=day;mode='monthly';render(true);};
        }
        grid.append(el);
      }
    }
    if(focusDay)grid.querySelector('[aria-pressed=true]').focus({preventScroll:true});
    byId('selection').textContent=pretty(selected)+' · '+(current.n?'Semana '+current.n+' · '+current.title:'Receso de '+current.title);
    filters.forEach(id=>byId(id).setAttribute('aria-pressed',String(id===mode)));
    agenda.replaceChildren();
    for(const row of rows){
      if(mode==='due'&&!row.due)continue;
      if(mode==='monthly'&&monthOf(row.date)!==month&&row!==current)continue;
      const li=cell('li','',row===current?'active':'');
      const jump=cell('button','');
      const day=cell('time',fmt(row.date,{day:'numeric',month:'short'}).replace('.',''));
      day.dateTime=key(row.date);
      jump.append(cell('span',row.n?'Semana '+row.n:'Receso'),day);
      jump.setAttribute('aria-label','Ver '+pretty(row.date)+' en el calendario');
      jump.onclick=()=>{
        selected=row.date;month=monthOf(selected);mode='monthly';render(true);
        byId('monthGrid').scrollIntoView({block:'nearest'});
      };
      const text=cell('div','');
      text.append(cell('strong',row.title));
      if(row.due)text.append(cell('small',row.due.includes('%')?row.due.split(' · ')[1]:'Entrega'));
      text.append(cell('p',row.details));
      li.append(jump,text);
      agenda.append(li);
    }
  }
  for(const [id,step] of [['earlier',-1],['later',1]])byId(id).onclick=()=>{
    month=move(month,step);
    selected=rows.find(r=>monthOf(r.date)===month)?.date ?? Math.max(month,startDay);
    mode='monthly';render();
  };
  filters.forEach(id=>byId(id).onclick=()=>{mode=id;render();});
  render();
  document.querySelector('.planner').hidden=false;
}
showSemester(semester);

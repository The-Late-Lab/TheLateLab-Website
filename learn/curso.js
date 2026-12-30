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
  byId('next').hidden = page === texts.length;
  byId('playReel').hidden = page !== texts.length;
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

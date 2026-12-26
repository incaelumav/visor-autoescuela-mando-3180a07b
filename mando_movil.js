// mando_movil.js — la página que se abre en el teléfono para manejar el visor de educación vial.
// Habla con la pantalla grande por su propia copia del «cable» del mando del otro visor (canal.js).
// Los mensajes están descritos en enlace_mando.js. Aquí no hay 3D: solo botones, la línea de tiempo y un panel táctil.
import { abreCanal, limpiaSala, salaBonita } from './canal.js';

const VERSION = 2;
const PAR = new URLSearchParams(location.search), $ = s => document.querySelector(s);
const VIA = PAR.get('via') === 'bc' ? 'bc' : 'peer', GUARDA = 'autoescuela-mando-ultima';
const esc = t => String(t == null ? '' : t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const coma = (n, d = 1) => (+n || 0).toFixed(d).replace('.', ',');

let sala = limpiaSala(PAR.get('s') || ''), canal = null, enlazado = false;
let CAT = null, S = null, T = { x: 0, s: 0, dur: 1, play: false };
let pest = 'vista', arrastraBarra = false, dedoEnBandeja = false, ultBandeja = '', ultVe = '';
const di = (m, caduca) => { if (canal) canal.manda(m, caduca); };

// ---------- entrada: el código de la pantalla ----------
function entra() {
  $('#entrada').hidden = true; $('#app').hidden = false;
  try { localStorage.setItem(GUARDA, sala); history.replaceState(null, '', '?s=' + sala + (VIA === 'bc' ? '&via=bc' : '')); } catch (e) { /* sin memoria: da igual */ }
  if (canal) canal.cierra();
  canal = abreCanal({ sala, papel: 'mando', via: VIA, recibe, estado: (txt, si, fase) => {
    enlazado = si; $('#luz').className = si ? 'si' : (fase === 'buscando' || fase === 'cargando' ? '' : 'no');
    $('#aviso').hidden = si && !!S; $('#avisoTxt').textContent = si ? 'Enlazado. Esperando la escena…' : txt + (fase === 'sinpaso' ? '. Pon el móvil en la misma wifi que la pantalla.' : '');
    $('#bRetoma').hidden = fase !== 'fuera';
    if (si) di({ t: 'hola', v: VERSION });
  } });
}
function pideCodigo(txt) {
  if (canal) { canal.cierra(); canal = null; } S = null; enlazado = false;
  $('#app').hidden = true; $('#entrada').hidden = false; $('#eEstado').textContent = txt || '';
  let u = ''; try { u = localStorage.getItem(GUARDA) || ''; } catch (e) { /* nada */ }
  $('#eCodigo').value = salaBonita(sala || u);
}
$('#eEntra').onclick = () => { const s = limpiaSala($('#eCodigo').value); if (s.length < 8) { $('#eEstado').textContent = 'El código tiene 12 letras y cifras.'; return; } sala = s; entra(); };
$('#eCodigo').addEventListener('keydown', e => { if (e.key === 'Enter') $('#eEntra').click(); });
$('#bOtro').onclick = () => pideCodigo('');
$('#bRetoma').onclick = () => canal && canal.retoma();

// ---------- lo que llega de la pantalla ----------
function recibe(m) {
  if (!m) return;
  if (m.t === 'cat') { CAT = m; pintaEscenas(); if (m.v > VERSION) $('#rot').textContent = 'Hay una versión nueva del mando: recarga esta página.'; }
  else if (m.t === 'estado') { S = m; $('#aviso').hidden = enlazado; pintaTodo(); }
  else if (m.t === 't') { T = m; pintaTiempo(); }
}

function pintaEscenas() {
  if (!CAT) return;
  const sel = $('#escena'), h = CAT.escenas.map(e => `<option value="${esc(e.id)}">${esc(e.id)} · ${esc(e.titulo)}</option>`).join('');
  if (sel.dataset.h !== h) { sel.innerHTML = h; sel.dataset.h = h; }
  if (S) sel.value = S.esc;
}
function pintaTodo() {
  pintaEscenas();
  // variantes y resultado
  const e = CAT && CAT.escenas.find(x => x.id === S.esc);
  $('#vars').innerHTML = (e ? e.variantes.map((v, i) => `<button class="${v.ok ? 'ok' : 'mal'}${i === S.iVar ? ' on' : ''}" data-v="${i}">${esc(v.n)}</button>`).join('') : '') + `<span id="res" class="${S.resMal ? 'mal' : ''}">${esc(S.res)}</span>`;
  // rótulo
  const r = $('#rot'); r.textContent = S.rotulo || ''; r.className = S.rotMal ? 'mal' : '';
  // panel táctil según la vista
  $('#pad').className = S.modo === 'dentro' ? 'dentro' : S.modo === 'planta' ? 'planta' : ''; $('#mira').hidden = S.modo !== 'dentro';
  // marcas de la línea de tiempo
  $('#marcas').innerHTML = (S.marcas || []).map(x => `<i style="left:${(x * 100).toFixed(2)}%"></i>`).join('') + (S.choque >= 0 ? `<i class="choque" style="left:${(S.choque * 100).toFixed(2)}%"></i>` : '');
  if (document.activeElement !== $('#velo')) $('#velo').value = String(S.vel);
  document.querySelectorAll('#pest button').forEach(b => b.classList.toggle('on', b.dataset.p === pest));
  pintaBandeja();
}
function pintaTiempo() {
  if (!arrastraBarra) $('#barra').value = Math.round(T.x * 1000);
  $('#reloj').textContent = coma(T.s) + ' / ' + coma(T.dur) + ' s'; $('#bPlay').textContent = T.play ? '⏸' : '▶';
}

// ---------- bandeja: lo de cada pestaña ----------
const bt = (txt, msg, on, cls = '') => `<button class="${cls}${on ? ' on' : ''}" data-m='${esc(JSON.stringify(msg))}'>${txt}</button>`;
const marca = (txt, k, si) => `<label class="marca"><input type="checkbox" data-ver="${k}"${si ? ' checked' : ''}>${txt}</label>`;
function htmlVe() {
  return (S.ve || []).map(v => v.nota ? `<div class="nota">${esc(v.nota)}</div>` : `<div class="ve"><b>${esc(v.a)}</b><span class="q ${esc(v.z)}">${esc(v.txt)}</span></div>`).join('');
}
function pintaBandeja() {
  const B = $('#bandeja'); B.hidden = !pest || !S; if (B.hidden) return;
  let h = '';
  if (pest === 'vista') {
    h += '<div class="fila">' + [['libre', 'Libre'], ['planta', 'Desde arriba'], ['seguir', 'Seguir'], ['dentro', 'Desde dentro']].map(([m, t]) => bt(t, { t: 'modo', m }, S.modo === m)).join('') + '</div>';
    h += '<h5>Vehículo elegido</h5><div class="fila">' + S.actores.map(a => bt(`<span class="punto" style="background:${esc(a.color)}"></span>${esc(a.nombre)}<small>${esc(a.modelo || a.tipo)}</small>`, { t: 'sel', id: a.id }, S.sel === a.id, 'chip')).join('') + '</div>';
    h += '<div class="fila" style="margin-top:8px">' + marca('Girar la cámara con el vehículo', 'giraCon', S.giraCon) + '</div>';
    h += '<h5>Calidad de imagen de la pantalla</h5><div class="fila">' + [['auto', 'Automática'], ['2', 'Alta'], ['1', 'Media'], ['0', 'Baja']].map(([q, t]) => bt(t, { t: 'cal', q }, S.cal === q)).join('') + '</div>';
  } else if (pest === 'veh') {
    h += '<h5>Vehículo elegido</h5><div class="fila">' + S.actores.map(a => bt(`<span class="punto" style="background:${esc(a.color)}"></span>${esc(a.nombre)}<small>${esc(a.modelo || a.tipo)}</small>`, { t: 'sel', id: a.id }, S.sel === a.id, 'chip')).join('') + '</div>';
    h += '<h5>Acercar o alejar: que llegue antes o después</h5>' + S.actores.map(a => { const d = +S.des[a.id] || 0; return `<div class="desf"><span><i class="punto" style="background:${esc(a.color)}"></i>${esc(a.id)}</span><input type="range" min="-4" max="4" step="0.1" value="${d}" data-desf="${esc(a.id)}"><span>${d === 0 ? 'previsto' : coma(Math.abs(d)) + (d > 0 ? ' s antes' : ' s después')}</span></div>`; }).join('');
    h += '<div class="fila" style="margin-top:6px">' + bt('Como estaba', { t: 'desfCero' }, false) + '</div>';
    h += '<h5>Probar en el vehículo elegido</h5><div class="fila">' + [['intIzq', 'Interm. izq.'], ['intDer', 'Interm. der.'], ['emerg', 'Emergencia'], ['freno', 'Freno'], ['atras', 'Marcha atrás']].map(([k, t]) => bt(t, { t: 'prueba', k }, !!S.prueba[k])).join('') + '</div>';
  } else if (pest === 'luces') {
    const L = S.luces;
    h += '<h5>Alumbrado de todos los vehículos</h5><div class="fila">' + [['auto', 'Automático'], ['pos', 'Posición'], ['cruce', 'Cortas'], ['carretera', 'Largas'], ['nieblaDel', 'Antiniebla del.'], ['nieblaTras', 'Antiniebla tras.']].map(([k, t]) => bt(t, { t: 'luz', k }, k === 'auto' ? L.auto : (!L.auto && L[k]))).join('') + '</div>';
    h += '<div class="nota">En automático, cada ambiente enciende lo que toca: de noche, posición y cortas; con niebla, además los antiniebla.</div>';
  } else if (pest === 'amb') {
    h += '<div class="fila">' + [['dia', 'Día'], ['atardecer', 'Atardecer'], ['noche', 'Noche'], ['niebla', 'Niebla']].map(([a, t]) => bt(t, { t: 'amb', a }, S.amb === a)).join('') + '</div>';
  } else if (pest === 've') {
    h += '<div class="fila">' + marca('Zonas', 'zonas', S.zonas) + marca('Recorridos', 'rutas', S.rutas) + marca('Nombres', 'nombres', S.nombres) + '</div><div id="listaVe"></div>';
    h += '<div class="ley"><i style="background:#2e9d57"></i><span>Lo ve mirando (de frente y a los lados)</span><i style="background:#3a6fd8"></i><span>Solo lo ve por un retrovisor</span><i style="background:#c63b3b"></i><span>No lo ve: ángulo muerto, pilar o pegado al vehículo</span><i style="background:#7c838d"></i><span>Tapado por un vehículo alto o por su remolque</span></div><div class="nota">Zonas orientativas, no medidas en un modelo concreto de vehículo.</div>';
  } else if (pest === 'norma') {
    h += `<b>${esc(S.titulo)}</b><div class="nota">Norma: ${esc(S.norma)}.<br>De dónde sale: ${esc(S.fuente)}.</div><div class="nota">Contenido pendiente de revisar por un profesor de autoescuela antes de enseñarlo a alumnos.</div>`;
  }
  if (h !== ultBandeja && !dedoEnBandeja) { ultBandeja = h; B.innerHTML = h; ultVe = ''; }
  const lv = $('#listaVe'); if (lv) { const v = htmlVe(); if (v !== ultVe) { ultVe = v; lv.innerHTML = v; } }
}
const B = $('#bandeja');
B.addEventListener('pointerdown', () => { dedoEnBandeja = true; });
const sueltaBandeja = () => { if (dedoEnBandeja) { dedoEnBandeja = false; if (S) setTimeout(pintaBandeja, 250); } };
addEventListener('pointerup', sueltaBandeja); addEventListener('pointercancel', sueltaBandeja);
B.addEventListener('click', e => { const b = e.target.closest('button[data-m]'); if (!b) return; try { di(JSON.parse(b.dataset.m)); } catch (err) { /* botón mal hecho */ } });
B.addEventListener('change', e => { const k = e.target.dataset && e.target.dataset.ver; if (k) di({ t: 'ver', k, si: e.target.checked }); });
let tDesf = 0;
B.addEventListener('input', e => {
  const id = e.target.dataset && e.target.dataset.desf; if (!id) return; const d = +e.target.value;
  const s = e.target.nextElementSibling; if (s) s.textContent = d === 0 ? 'previsto' : coma(Math.abs(d)) + (d > 0 ? ' s antes' : ' s después');
  clearTimeout(tDesf); tDesf = setTimeout(() => di({ t: 'desf', id, d }), 60);
});
$('#pest').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; pest = pest === b.dataset.p ? '' : b.dataset.p; ultBandeja = ''; if (S) pintaTodo(); });

// ---------- cabecera y línea de tiempo ----------
$('#escena').onchange = e => di({ t: 'escena', id: e.target.value, v: 0 });
$('#vars').addEventListener('click', e => { const b = e.target.closest('button[data-v]'); if (b && S) di({ t: 'escena', id: S.esc, v: +b.dataset.v }); });
$('#bPant').onclick = () => { try { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen({ navigationUI: 'hide' }); } catch (e) { /* el navegador no deja */ } };
$('#bPlay').onclick = () => di({ t: 'play' });
$('#bIni').onclick = () => di({ t: 'ini' });
$('#bAtr').onclick = () => di({ t: 'paso', d: -1 });
$('#bDel').onclick = () => di({ t: 'paso', d: 1 });
$('#velo').onchange = e => di({ t: 'vel', v: +e.target.value });
let tBarra = 0, tSuelta = 0;
$('#barra').addEventListener('input', e => {
  arrastraBarra = true; clearTimeout(tSuelta); const x = +e.target.value / 1000, a = performance.now();
  $('#reloj').textContent = coma(x * T.dur) + ' / ' + coma(T.dur) + ' s';
  if (a - tBarra > 40) { tBarra = a; di({ t: 'ir', x }, true); }
});
$('#barra').addEventListener('change', e => { di({ t: 'ir', x: +e.target.value / 1000 }); tSuelta = setTimeout(() => { arrastraBarra = false; }, 400); });
document.querySelectorAll('#mira button').forEach(b => b.onclick = () => di({ t: 'mira', y: +b.dataset.y }));

// ---------- panel táctil: mover la cámara ----------
// Un dedo: mitad izquierda desplaza, franja del centro acerca o aleja (arriba = más cerca), mitad derecha gira.
// Dos dedos: pellizco = zoom, y moverlos juntos desplaza. Desde dentro del vehículo, un dedo gira la cabeza.
const pad = $('#pad'), dedos = new Map();
const ac = { cx: 0, cy: 0, px: 0, py: 0, z: 1 }; let tPad = 0;
function suelta() {
  if (tPad) return;
  tPad = setTimeout(() => {
    tPad = 0;
    if (ac.cx || ac.cy) di({ t: 'cam', dx: +ac.cx.toFixed(4), dy: +ac.cy.toFixed(4) }, true);
    if (ac.px || ac.py) di({ t: 'pan', dx: +ac.px.toFixed(4), dy: +ac.py.toFixed(4) }, true);
    if (Math.abs(ac.z - 1) > 0.002) di({ t: 'zoom', f: +ac.z.toFixed(4) }, true);
    ac.cx = ac.cy = ac.px = ac.py = 0; ac.z = 1;
  }, 33);
}
const ref = () => Math.max(220, Math.min(pad.clientWidth, pad.clientHeight * 1.4));
pad.addEventListener('pointerdown', e => {
  if (e.target.closest('button') || !S) return;
  try { pad.setPointerCapture(e.pointerId); } catch (err) { /* da igual */ }
  const r = pad.getBoundingClientRect(), f = (e.clientX - r.left) / r.width;
  dedos.set(e.pointerId, { x: e.clientX, y: e.clientY, zona: f > 0.38 && f < 0.62 ? 'zoom' : (S.modo === 'dentro' || f >= 0.62) ? 'cam' : 'pan' });
  pideDespierto();
});
pad.addEventListener('pointermove', e => {
  const p = dedos.get(e.pointerId); if (!p) return; const k = ref();
  if (dedos.size >= 2) {
    const [a, b] = [...dedos.values()], d0 = Math.hypot(a.x - b.x, a.y - b.y), mx0 = (a.x + b.x) / 2, my0 = (a.y + b.y) / 2;
    p.x = e.clientX; p.y = e.clientY;
    const d1 = Math.hypot(a.x - b.x, a.y - b.y); if (d0 > 12 && d1 > 12) ac.z *= d1 / d0;
    ac.px += ((a.x + b.x) / 2 - mx0) / k; ac.py += ((a.y + b.y) / 2 - my0) / k;
  } else {
    const dx = (e.clientX - p.x) / k, dy = (e.clientY - p.y) / k; p.x = e.clientX; p.y = e.clientY;
    if (p.zona === 'zoom') ac.z *= Math.exp(-dy * 2.4); else if (p.zona === 'cam') { ac.cx += dx; ac.cy += dy; } else { ac.px += dx; ac.py += dy; }
  }
  suelta();
});
const fuera = e => { dedos.delete(e.pointerId); };
pad.addEventListener('pointerup', fuera); pad.addEventListener('pointercancel', fuera);

// que la pantalla del móvil no se apague mientras se usa (si el navegador lo permite)
let despierto = null;
async function pideDespierto() { try { if (!despierto && navigator.wakeLock) { despierto = await navigator.wakeLock.request('screen'); despierto.addEventListener('release', () => { despierto = null; }); } } catch (e) { /* no pasa nada */ } }

// ---------- arranque ----------
if (sala.length >= 8) entra(); else pideCodigo('');
window.mando = { di, estado: () => S, tiempo: () => T, enlazado: () => enlazado };

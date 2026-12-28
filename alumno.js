// alumno.js — el móvil del alumno: entra en la sala, contesta y ve cómo va. Lo que llega de la pantalla se escribe siempre como texto.
import { entraEnSala } from './canal_sala.js?v=35e1e4330b';
const $ = s => document.querySelector(s), m = $('#m'), PAR = new URLSearchParams(location.search), via = PAR.get('via') === 'bc' ? 'bc' : 'peer';
const nota = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } };
const el = (t, p = {}, ...h) => { const d = document.createElement(t); for (const k in p) { if (k === 'class') d.className = p[k]; else if (k.startsWith('on')) d.addEventListener(k.slice(2), p[k]); else if (k in d) d[k] = p[k]; else d.setAttribute(k, p[k]); } d.append(...h.filter(q => q != null && q !== '')); return d; };
const pinta = (...h) => m.replaceChildren(...h.filter(Boolean)), txt = (t, n = 200) => String(t ?? '').slice(0, n), num = (t, d = 0) => Number.isFinite(+t) ? +t : d;
const aleatorio = () => { const b = new Uint8Array(9); crypto.getRandomValues(b); return [...b].map(q => q.toString(36).padStart(2, '0')).join('').slice(0, 14); };
// Cada pestaña de prueba (via=bc) es un alumno distinto; en un móvil de verdad, el número se guarda para reconocerlo otro día.
let id = PAR.get('yo') || (via === 'bc' ? aleatorio() : nota('autoescuela-alumno-id')); if (!id) { id = aleatorio(); nota('autoescuela-alumno-id', id); }
let nombre = PAR.get('n') || nota('autoescuela-alumno') || '', sala = (PAR.get('sala') || '').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 12), c = null, P = null, tick = 0, luz = null, antes = null, sueltaPedales = null, verCodigo = !sala;      // antes: la pregunta que había al cortarse
const LETRA = 'ABCDEF', vibra = p => { try { navigator.vibrate && navigator.vibrate(p); } catch (e) { /* sin vibración */ } };
const despierto = async () => { try { if (!luz && navigator.wakeLock && document.visibilityState === 'visible') { luz = await navigator.wakeLock.request('screen'); luz.addEventListener('release', () => { luz = null; }); } } catch (e) { /* no se puede */ } }; document.addEventListener('visibilitychange', () => { if (c) despierto(); });

function portada(aviso, cambia) {
  if (aviso && $('#nombre')) { $('#aviso').textContent = aviso; $('#aviso').hidden = false; $('#codigo').hidden = false; return; }      // ya está puesta: no se borra lo que esté escribiendo
  $('#cambia').hidden = true; P = null; clearInterval(tick); if (aviso) verCodigo = true;
  const n = el('input', { id: 'nombre', value: nombre, maxLength: 24, placeholder: 'Tu nombre o apodo', autocomplete: 'off', enterKeyHint: 'go' }), s = el('input', { id: 'codigo', value: sala, maxLength: 9, hidden: !verCodigo, placeholder: 'Código de la sala', autocomplete: 'off', autocapitalize: 'none', spellcheck: false });
  const va = () => { nombre = n.value.replace(/\s+/g, ' ').trim(); sala = s.value.toLowerCase().replace(/[^a-z0-9]/g, ''); if (!nombre) { n.focus(); return; } if (sala.length < 4) { s.hidden = false; s.focus(); return; } nota('autoescuela-alumno', nombre); entra(); };
  for (const q of [n, s]) q.addEventListener('keydown', e => { if (e.key === 'Enter') va(); });
  pinta(el('h1', { textContent: cambia ? 'Cambiar el nombre' : 'Entra en la clase' }), el('p', { id: 'aviso', textContent: aviso || '', hidden: !aviso }), n, s, el('button', { class: 'centro', textContent: cambia ? 'Soy la misma persona' : 'Entrar', onclick: va }),
    cambia ? el('button', { class: 'centro otra', textContent: 'Soy otra persona', onclick: () => { if (n.value.trim()) { id = aleatorio(); if (via !== 'bc') nota('autoescuela-alumno-id', id); } va(); } }) : null, el('p', { style: 'font-size:14px', textContent: 'Tus respuestas las guarda el ordenador del profesor, para ver qué hay que repasar. No se publican en ningún sitio.' }));
}
const espera = (t, s) => { P = null; A = null; V = null; clearInterval(tick); $('#cambia').hidden = !(c && c.dentro()); pinta(el('h1', { textContent: t }), s && el('p', { textContent: s })); };

// «¿Dónde estaba el error?»: un botón que llena la pantalla. Cuenta desde que la escena echa a andar (q.ya)
let A = null;
function ahora(q) {
  if (!A || A.k !== q.k) { P = null; clearInterval(tick); $('#cambia').hidden = true; const b = el('button', { class: 'ahora', textContent: '¡Ahora!', onclick: () => { if (!A || A.fin) return; A.fin = true; c.manda({ t: 'ahora', k: A.k, d: A.t0 ? (performance.now() - A.t0) / 1000 : null }); vibra(60); b.disabled = true; b.textContent = 'Marcado'; } }); A = { k: q.k, t0: 0, fin: false, b }; pinta(el('p', { textContent: 'Mira la pantalla. Pulsa en el último momento en que aún se podía evitar.' }), b); vibra(60); }
  if (q.ya) A.t0 = performance.now();
}

// «Primera mirada»: ¿ves un riesgo?, ¿dónde está?, ¿qué puede pasar?, ¿qué haces? La imagen llega en trozos (t: 'foto') y se toca donde esté el riesgo.
let F = { k: 0, l: [], url: '' }, V = null; const PUNTOS = ['Ver la pista', 'Prever qué puede pasar', 'Elegir lo seguro', 'Contestar con margen'];
function trozo(q) { if (typeof q.d !== 'string' || !Number.isInteger(q.j) || q.j < 0 || q.j >= 60 || !(q.n > 0 && q.n <= 60)) return; if (F.k !== q.k) F = { k: q.k, l: [], url: '' }; F.l[q.j] = q.d; if (!F.url && F.l.filter(Boolean).length === q.n) { const t = F.l.join(''); if (/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(t)) { F.url = t; if (V && V.k === F.k && V.vista) V.vista(); } } }
function mirada(q) {
  const otra = !V || V.k !== q.k || V.paso !== q.paso, cab = q.total > 1 ? el('p', { textContent: `Caso ${num(q.i)} de ${num(q.total)}` }) : null; P = A = null; antes = null; clearInterval(tick); $('#cambia').hidden = true; if (otra) vibra(60); V = { k: q.k, paso: q.paso };
  const t0 = performance.now(), b = el('div'), barra = q.seg ? el('div', { id: 'barra' }, b) : null, pie = el('p', { textContent: q.paso === 'riesgo' ? 'Mira la pantalla.' : '' }), manda = x => { c.manda({ t: 'mirada', k: q.k, paso: q.paso, ...x }); vibra(25); pie.textContent = 'Apuntado. Puedes cambiarlo mientras quede tiempo.'; };
  if (q.seg) tick = setInterval(() => { b.style.transform = `scaleX(${Math.max(0, 1 - (performance.now() - t0) / 1000 / num(q.seg, 1))})`; }, 100);
  if (q.paso === 'riesgo') { const L = [['si', 'Sí, veo un riesgo', 1], ['no', 'No, puedo seguir', 0]].map(([cl, t, o]) => el('button', { class: cl + (q.mia === !!o ? ' mia' : ''), textContent: t, onclick: () => { L.forEach(z => z.classList.toggle('mia', z === L[o ? 0 : 1])); manda({ o }); } })); pinta(cab, el('h1', { textContent: '¿Ves un riesgo?' }), barra, el('div', { class: 'dos' }, ...L), pie); return; }
  if (q.paso === 'donde') {
    const d = el('div', { class: 'vista sin', style: 'aspect-ratio: 16 / 9' }), marca = el('i', { hidden: true }), pon = (x, y) => { marca.style.left = x * 100 + '%'; marca.style.top = y * 100 + '%'; marca.hidden = false; }; d.append(marca);
    V.vista = () => { if (!F.url || F.k !== q.k) return; const im = new Image(); im.onload = () => { d.style.aspectRatio = `${im.width} / ${im.height}`; d.style.backgroundImage = `url(${F.url})`; d.classList.remove('sin'); }; im.src = F.url; }; V.vista();
    d.addEventListener('click', e => { const r = d.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height; pon(x, y); manda({ x, y }); }); if (Array.isArray(q.mia)) pon(num(q.mia[0]), num(q.mia[1])); pie.textContent = 'Toca justo donde veas el riesgo.'; pinta(cab, el('h1', { textContent: '¿Dónde está?' }), barra, d, pie); return;
  }
  if (!Array.isArray(q.op) || q.op.length > 6) return; const L = q.op.map((t, o) => el('button', { class: 'op' + (q.mia === o ? ' mia' : ''), onclick: () => { L.forEach((z, j) => z.classList.toggle('mia', j === o)); manda({ o }); } }, el('i', { textContent: LETRA[o] }), el('span', { textContent: txt(t, 110) }))); pinta(cab, el('h1', { textContent: q.paso === 'conf' ? '¿Qué puede pasar?' : txt(q.p) || '¿Qué haces?' }), barra, ...L, pie);
}
const cuatro = f => el('div', { class: 'ptos' }, ...PUNTOS.map((t, i) => f(t, i)).filter(Boolean));
function miradaRes(q) { V = P = A = null; clearInterval(tick); if (!Array.isArray(q.p)) return; const n = q.p.filter(x => x === 1).length, de = q.p.filter(x => x != null).length; vibra(n === de ? 80 : [60, 60, 160]); pinta(el('h1', { textContent: `${n} de ${de} puntos` }), cuatro((t, i) => (q.p[i] == null ? null : el('div', { class: q.p[i] ? 'si' : 'no' }, t, el('b', { textContent: q.p[i] ? 'Sí' : 'No' })))), el('p', { textContent: txt(q.pista) })); }
function miradaFin(q) { V = P = A = null; clearInterval(tick); if (!Array.isArray(q.p)) return; pinta(el('h1', { textContent: 'Tu primera mirada' }), cuatro((t, i) => { const o = Array.isArray(q.p[i]) ? q.p[i] : [0, 0]; return num(o[1]) ? el('div', { class: o[0] / o[1] >= 0.6 ? 'si' : 'no' }, t, el('b', { textContent: `${num(o[0])} de ${num(o[1])}` })) : null; }), el('p', { textContent: 'El profesor lo tiene en tu ficha.' })); }

function pregunta(q) {
  const mia = (antes && antes.k === q.k ? antes.mia : null) ?? q.mia, nueva = !antes || antes.k !== q.k; antes = null; $('#cambia').hidden = true;      // al volver de un corte, lo que ya había contestado
  P = { k: q.k, mia: null, fin: false, t0: performance.now(), op: q.op }; if (nueva) vibra(60); clearInterval(tick);
  const b = el('div'), barra = q.seg ? el('div', { id: 'barra' }, b) : null, L = q.op.map((t, i) => el('button', { class: 'op', onclick: () => { if (!P || P.fin) return; elige(i); vibra(25); } }, el('i', { textContent: LETRA[i] }), el('span', { textContent: txt(t, 90) })));
  const elige = i => { P.mia = i; c.manda({ t: 'voto', k: P.k, o: i }); L.forEach((x, j) => x.classList.toggle('mia', j === i)); pie.textContent = c.dentro() ? 'Respuesta enviada. Puedes cambiarla mientras quede tiempo.' : 'Sin conexión: se enviará al volver.'; };
  const pie = el('p', { textContent: 'Mira la pantalla y elige.' }); P.L = L; P.pie = pie; pinta(q.total ? el('p', { textContent: `Caso ${q.i} de ${q.total}` }) : null, el('h1', { textContent: txt(q.p) }), barra, ...L, pie); if (L[mia]) elige(mia);
  if (q.seg) tick = setInterval(() => { b.style.transform = `scaleX(${Math.max(0, 1 - (performance.now() - P.t0) / 1000 / q.seg)})`; }, 100);
}
function resultado(q) {
  if (!P || P.k !== q.k) { espera(q.vivo === false ? 'Así no' : 'Seguimos', txt(q.porque)); return; }
  P.fin = true; clearInterval(tick); const ok = P.mia === q.buena; vibra(ok ? 80 : [60, 60, 160]);
  P.L.forEach((x, i) => { x.disabled = true; x.classList.remove('mia'); x.classList.add(i === q.buena ? 'bien' : i === P.mia ? 'mal' : 'gris'); });
  const ba = $('#barra'); if (ba) ba.hidden = true; P.pie.textContent = txt(q.porque); const h = m.querySelector('h1'); h.textContent = P.mia == null ? 'No has contestado' : ok ? '¡Bien!' : 'No era esa';
}
function final(q) {
  clearInterval(tick); P = null; $('#cambia').hidden = true; const f = Array.isArray(q.repasa) ? q.repasa.slice(0, 5).map(t => txt(t, 60)) : [];
  pinta(el('div', { class: 'grande', textContent: q.meta ? '🏁' : q.meta === false ? '💥' : '✓' }), el('h1', { textContent: txt(q.titulo, 80) }), q.texto ? el('p', { textContent: txt(q.texto) }) : null, el('div', { class: 'datos' }, el('div', {}, el('b', { textContent: `${num(q.ok)} de ${num(q.n)}` }), 'aciertos tuyos'), q.puesto ? el('div', {}, el('b', { textContent: num(q.puesto) + 'º' }), 'de la clase') : null), f.length ? el('p', { textContent: 'Te conviene repasar:' }) : null, f.length ? el('ul', {}, ...f.map(t => el('li', { textContent: t }))) : null);
}
// Gas y freno. Se manda al cambiar y, mientras se pisa, cada poco (si se pierde un aviso no se queda pisado).
function pedales(q) {
  P = null; clearInterval(tick); $('#cambia').hidden = true; const S = { g: 0, f: 0 }, manda = () => c.manda({ t: 'pedal', g: S.g, f: S.f });
  const boton = (idb, t, k) => { const b = el('button', { id: idb, textContent: t }), pon = v => e => { e.preventDefault(); S[k] = v; b.classList.toggle('pisa', !!v); manda(); if (v) vibra(20); }; b.addEventListener('pointerdown', e => { try { b.setPointerCapture(e.pointerId); } catch (x) { /* sintético */ } pon(1)(e); }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(n, pon(0)); b.addEventListener('contextmenu', e => e.preventDefault()); return b; };
  sueltaPedales = () => { if (!S.g && !S.f) return; S.g = S.f = 0; for (const b of document.querySelectorAll('.pisa')) b.classList.remove('pisa'); manda(); };      // llamada, aviso o cambio de aplicación: el dedo puede no llegar a «levantarse»
  tick = setInterval(() => { if (S.g || S.f) manda(); }, 150);
  pinta(el('h1', { textContent: 'Conduces tú' }), el('p', { textContent: txt(q.txt || 'Mira la pantalla. Llega al otro lado sin chocar.') }), el('div', { id: 'pedales' }, boton('freno', 'Freno', 'f'), boton('gas', 'Gas', 'g')));
}
function recibe(q) {
  switch (q.t) {
    case 'hola': $('#yo').textContent = txt(q.n, 32); antes = P; espera('Ya estás dentro', 'Mira la pantalla del aula. Cuando salga una pregunta, contestas aquí.'); break;
    case 'espera': espera(txt(q.titulo, 80), txt(q.texto)); break;
    case 'preg': if (Array.isArray(q.op) && q.op.length <= 6) pregunta({ k: q.k, p: q.p, op: q.op, seg: num(q.seg), i: num(q.i), total: num(q.total), mia: Number.isInteger(q.mia) ? q.mia : null }); break;
    case 'cierra': if (P && P.k === q.k) { P.fin = true; clearInterval(tick); P.pie.textContent = P.mia == null ? 'Se acabó el tiempo.' : 'Respuestas cerradas. Mira la pantalla.'; } break;
    case 'res': resultado(q); break;
    case 'final': final(q); break;
    case 'conduce': pedales(q); break;
    case 'ahora': ahora(q); break;
    case 'foto': trozo(q); break;
    case 'mirada': mirada(q); break;
    case 'miradaRes': miradaRes(q); break;
    case 'miradaFin': miradaFin(q); break;
    case 'llena': espera('La sala está llena', 'Díselo al profesor.'); break;
    case 'adios': c.cierra(); c = null; if (luz) luz.release().catch(() => {}); $('#est').textContent = ''; espera('La clase ha terminado', 'Ya puedes cerrar esta página.'); verCodigo = true; m.append(el('button', { class: 'centro', textContent: 'Entrar en otra sala', onclick: () => { sala = ''; portada(); } })); break;
  }
}
function entra() {
  if (c) c.cierra(); c = null; $('#yo').textContent = nombre; espera('Entrando…'); despierto();
  c = entraEnSala({ sala, via, recibe, estado: (t, si) => { $('#est').textContent = si ? '● Conectado' : t; $('#est').style.color = si ? '#5fd38a' : '#ffb224'; if (si) c.manda({ t: 'soy', id, n: nombre, v: 1 }); else if (!P && /No encuentro|No se puede/.test(t)) portada(t); } });
}
$('#cambia').onclick = () => portada('', true);
for (const [q, n] of [[window, 'blur'], [window, 'pagehide'], [document, 'visibilitychange']]) q.addEventListener(n, () => { if (sueltaPedales && (n !== 'visibilitychange' || document.visibilityState === 'hidden')) sueltaPedales(); });
window.__alumno = { get P() { return P; }, get c() { return c; }, get id() { return id; } };
if (nombre && sala && (PAR.has('n') || nota('autoescuela-alumno'))) entra(); else portada();

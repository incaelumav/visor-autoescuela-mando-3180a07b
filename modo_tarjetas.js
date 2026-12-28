// modo_tarjetas.js — dos juegos cortos con la clase entera: «¿A cuánto puedo ir?» (los límites genéricos: se ve la vía y el vehículo, y se elige la señal) y
// «Preguntas rápidas» (una situación, un dibujo y tres respuestas). Detrás se ve siempre una escena en 3D. Contestan en sus móviles o el profesor pulsa en la pantalla o en el mando.
// Los datos y las normas, en datos_tarjetas.js. Lo cuelga modos_clase.js.
import { VIAS, VEHICULOS, TRAMPAS, TARJETAS, TEMAS, DIBUJOS, limite, cifrasPara } from './datos_tarjetas.js?v=a23258bed3';
import { REVISIONES } from './datos_revision.js?v=a23258bed3';
import { escenaDe } from './datos_fallos.js?v=a23258bed3';
import { lienzo } from './senales.js?v=a23258bed3';
import { recuento } from './juego.js?v=a23258bed3';
import { pintaTestigo, TESTIGO, COLOR } from './cuadro.js?v=a23258bed3';
const ESTILO = `
#tCaja { position: absolute; left: 50%; bottom: 10vh; transform: translateX(-50%); width: min(1560px, 95vw); box-sizing: border-box; padding: 1.8vh 26px 2vh; border-radius: 20px; background: rgba(12,16,21,.92); pointer-events: auto; display: grid; grid-template-columns: auto 1fr; gap: 0 28px; align-items: center; } #tCaja[hidden] { display: none; }
#tCaja .ve { display: grid; gap: 12px; justify-items: center; } #tCaja .ve canvas, #tCaja .ve svg { display: block; height: clamp(84px, 15vh, 190px); width: auto; } #tCaja .ve.dos canvas, #tCaja .ve.dos svg { height: clamp(64px, 11vh, 140px); }
#tCaja h2 { margin: 0 0 .5em; font-size: clamp(20px, 2vw, 38px); line-height: 1.22; font-weight: 650; } #tCaja .datos { display: flex; flex-wrap: wrap; gap: .5em; margin: 0 0 .7em; font-size: clamp(17px, 1.5vw, 28px); font-weight: 650; } #tCaja .datos span { background: #26303a; border-radius: 10px; padding: .25em .75em .34em; } #tCaja .datos span.ojo { background: none; color: #ffb224; padding-left: 0; }
#tCaja .op { display: grid; grid-template-columns: repeat(auto-fit, minmax(270px, 1fr)); gap: 12px; } #tCaja .op button { display: grid; grid-template-columns: auto 1fr auto; gap: 12px; align-items: center; text-align: left; padding: 12px 15px; border-radius: 13px; border: 2px solid rgba(255,255,255,.16); background: #1b232c; color: #fff; font: 600 clamp(17px, 1.5vw, 27px)/1.2 "Segoe UI", system-ui, sans-serif; cursor: pointer; }
#tCaja .op i { font-style: normal; font-weight: 800; color: #9fb0c0; } #tCaja .op b { font-size: .95em; color: #c9d2da; } #tCaja .op button:disabled { cursor: default; color: #fff; opacity: 1; } #tCaja .op button.si { background: #1f6f3f; border-color: #46c97b; } #tCaja .op button.no { background: #74261f; border-color: #e0695f; } #tCaja .op.ya button:not(.si):not(.no) { opacity: .5; }
#tCaja .op.cifras { display: flex; flex-wrap: wrap; gap: 16px; } #tCaja .op.cifras button { display: grid; grid-template-columns: 1fr; justify-items: center; gap: 4px; padding: 8px 10px 6px; border-color: transparent; background: none; } #tCaja .op.cifras canvas { height: clamp(78px, 13vh, 165px); width: auto; display: block; } #tCaja .op.cifras button.si { background: #1f6f3f; } #tCaja .op.cifras button.no { background: #74261f; } #tCaja .op.cifras button:hover:not(:disabled) { background: #26303a; }
#tCaja .por { margin: .75em 0 0; font-size: clamp(18px, 1.7vw, 32px); line-height: 1.28; } #tCaja .por small { display: block; margin-top: .4em; opacity: .72; font-size: .72em; } #tCaja .pie { margin-top: .7em; color: #aeb9c4; font-size: clamp(14px, 1.1vw, 20px); }
@media (max-width: 760px), (max-height: 520px) { #tCaja { grid-template-columns: 1fr; bottom: 64px; padding: 12px 14px; max-height: calc(100% - 120px); overflow: auto; } #tCaja .ve { display: none; } #tCaja .op { grid-template-columns: 1fr; gap: 8px; } #tCaja .op.cifras canvas { height: 62px; } #tCaja .op.cifras { gap: 4px; } }`;
const LETRA = 'ABCDE', baraja = l => { l = [...l]; for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };

/** Las partidas de límites: las siete que engañan y las que salen de cruzar vías y vehículos. azar: 0…1 */
export function mazoLimites(cual, azar = Math.random) {
  const mezcla = l => { l = [...l]; for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(azar() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };
  if (cual === 'trampas') return TRAMPAS; const una = TRAMPAS.find(q => q.id === cual); if (una) return [una];
  const T = []; for (const via of Object.keys(VIAS)) for (const veh of Object.keys(VEHICULOS)) if (limite(via, veh) && !TRAMPAS.some(q => q.via === via && q.veh === veh)) T.push({ id: `LIM-${via}-${veh}`, t: '', via, veh });
  const l = [], cuenta = {}, cabe = q => (cuenta[q.via] || 0) < 2 && (cuenta[q.veh] || 0) < 2; for (const q of [...mezcla(TRAMPAS).slice(0, 3), ...mezcla(T)]) if (l.length < 10 && cabe(q)) { l.push(q); cuenta[q.via] = (cuenta[q.via] || 0) + 1; cuenta[q.veh] = (cuenta[q.veh] || 0) + 1; }
  return mezcla(l);
}
export const tituloTarjeta = id => { const f = TARJETAS.find(q => q.id === id), l = TRAMPAS.find(q => q.id === id); if (f || l) return (f || l).t; const m = /^LIM-(\w+)-(\w+)$/.exec(id || ''); return m && VIAS[m[1]] && VEHICULOS[m[2]] ? `Límite: ${VEHICULOS[m[2]].n.split(' (')[0].split(',')[0]} en ${VIAS[m[1]].n.toLowerCase()}` : null; };
export const temaTarjeta = id => { const f = TARJETAS.find(q => q.id === id); return f ? TEMAS[f.tema] : /^LIM-/.test(id || '') ? 'Límites de velocidad' : null; };

export function creaTarjetas(K) {
  const { v, el, espera, C, boton, capa } = K, E = v.E; document.head.append(el('style', { textContent: ESTILO })); const caja = el('div', { id: 'tCaja', hidden: true }); capa.append(caja);
  let R = null, k = 0;      // R: la tarjeta que hay en pantalla { op, buena, resp, cerrada, cierra, mano }
  const svg = d => { const c = document.createElement('div'); c.innerHTML = `<svg viewBox="0 0 100 100" fill="none" stroke="#ffb224" color="#ffb224" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round">${DIBUJOS[d]}</svg>`; return c.firstChild; };
  const luz = l => { const c = el('canvas', { width: 220, height: 220 }), x = c.getContext('2d'); pintaTestigo(x, l, 110, 110, 180, COLOR[TESTIGO[l].color]); return c; };
  const dibujo = q => (q.d ? svg(q.d) : q.l ? luz(q.l) : lienzo(q.s, 300, q.x ? { texto: q.x } : {}));
  // ---------- lo que se ve detrás ----------
  function escenaLim(q) {
    const W = VIAS[q.via], X = VEHICULOS[q.veh]; if (W.escena) return null; const L = q.via === 'autovia' || q.via === 'conv' ? Math.min(limite(q.via, q.veh).v, 90) : 24;      // despacio: que nadie lo saque mirando a qué velocidad va
    return { id: 'LIM', grupo: 'manda', corto: 'Límite', titulo: '¿A cuánto puedo ir?', yo: 'A', dur: 14, via: W.via, ...(W.placas ? { placas: [{ u: -34, s: 1, tipos: W.placas.map(t => t + ':VILLAR') }] } : {}), norma: 'RGC arts. 48 y 50', fuente: 'Norma',
      variantes: [{ n: 'Bien: ', ok: true, actores: [{ id: 'A', nombre: 'A', tipo: X.tipo, color: X.color, u: -70, carril: W.carril || 1, v: L > 40 ? 60 : L, vel: L > 40 ? 60 : L, faros: 'cruce' }], cola: 4, textos: { inicio: '' } }] };
  }
  async function fondo(n, q) {
    K.congela(); let t = 0, rev = false;
    if (q.via) { const e = escenaLim(q); if (e) { K.presta(e); K.pon('LIM', 0, { limpia: true }); t = 1.2; } else { const [id, i, s] = VIAS[q.via].escena; K.pon(id, i, { limpia: true }); t = s; } }
    else if (q.fondo[0] === 'RV') { const f = REVISIONES.find(x => x.id === q.fondo[1]), e = escenaDe(f); K.presta(e); K.pon(f.id, 1, { limpia: true }); E.sim.dur = 60; rev = true; }
    else { K.pon(q.fondo[0], q.fondo[1], { limpia: true }); t = q.fondo[2]; }
    for (const a of E.sim.actores) { const d = v.D(a.d.id); d.zonas = false; d.ruta = false; d.nombre = false; } E.t = t; v.ponModo('libre', true, true); await K.listoVisor(); if (n !== K.corre()) return false;
    if (rev) C.va({ de: 'A', p: [0, 0.5, 0], ojo: [5.6, 2.4, -4.4], fov: 54 }, { dur: 0.01, anillo: false, sube: 0.4 });
    else if (q.via) { const a = E.sim.actores.find(x => x.d.id === E.esc.yo), l = a.T.L / 2, alto = a.T.alto ? 1.4 : 1; C.va({ de: E.esc.yo, p: [2, 0.4, 0], ojo: [-l - 9 * alto, 5 * alto, -4], fov: 58 }, { dur: 0.01, anillo: false, sube: 0.5 }); }
    await K.descongela(); return n === K.corre();
  }
  // ---------- una tarjeta ----------
  const contestan = () => K.presentes().filter(q => R && R.resp.has(q[1].id)).length;
  const pie = () => { if (!R || !R.pie) return; const g = K.presentes().length; R.pie.textContent = R.cerrada ? '' : g ? `${contestan()} de ${g} han contestado` : 'Pulsad la respuesta que diga la clase.'; };
  const mensaje = suyo => ({ t: 'preg', k: R.k, p: R.p, op: R.op.map(o => o.t), seg: 0, i: R.i + 1, total: R.total, mia: R.resp.has(suyo) ? R.resp.get(suyo).o : null });
  function recibe(a, m) { if (m.t !== 'voto' || !R || R.cerrada || m.k !== R.k || !Number.isInteger(m.o) || m.o < 0 || m.o >= R.op.length) return; R.resp.set(a, { o: m.o, t: performance.now() - R.t0 }); pie(); K.avisaMando(); const g = K.presentes().length; if (g && contestan() === g) setTimeout(() => { if (R && !R.cerrada && contestan() === K.presentes().length) R.cierra(); }, 900); }
  async function una(n, q, i, total, puntos) {
    const lim = !!q.via; if (!await fondo(n, q)) return null; let op, p, sol;
    if (lim) { sol = limite(q.via, q.veh); op = cifrasPara(sol.v, q.mas).map(c => ({ t: c + ' km/h', c, bien: c === sol.v })); p = `${VEHICULOS[q.veh].n}. ${VIAS[q.via].n}. Sin más señales, ¿cuál es el límite?`; } else { op = baraja(q.op.map((t, j) => ({ t, bien: !j }))); p = q.p; }
    let cierra; const fin = new Promise(r => { cierra = r; }); R = { k: ++k + Date.now() % 1e8, id: q.id, p, op, i, total, resp: new Map(), t0: performance.now(), cerrada: false, mano: null, cierra, pie: el('div', { class: 'pie' }) };
    const ops = el('div', { class: lim ? 'op cifras' : 'op' }); op.forEach((o, j) => ops.append(el('button', { title: o.t, onclick: () => { if (R.cerrada) return; R.mano = j; cierra(); } }, ...(lim ? [lienzo('R-301', 260, { texto: String(o.c) }), el('b')] : [el('i', { textContent: LETRA[j] }), el('span', { textContent: o.t }), el('b')]))));
    const ve = lim ? (VIAS[q.via].placas ? el('div', { class: 've dos' }, ...VIAS[q.via].placas.map(s => lienzo(s, 360, { texto: 'VILLAR' }))) : null) : el('div', { class: 've' + (q.ve.length > 1 ? ' dos' : '') }, ...q.ve.map(dibujo)), por = el('p', { class: 'por', hidden: true });
    const cuerpo = el('div', {}, lim ? el('div', { class: 'datos' }, el('span', { textContent: VEHICULOS[q.veh].n }), el('span', { textContent: VIAS[q.via].n }), q.ojo ? el('span', { class: 'ojo', textContent: q.ojo }) : null) : null, el('h2', { textContent: lim ? 'Sin más señales, ¿a cuánto puede ir como máximo?' : p }), ops, por, R.pie);
    for (const x of [...cuerpo.childNodes]) if (x.nodeType === 3) x.remove();
    caja.style.gridTemplateColumns = ve ? '' : '1fr'; caja.replaceChildren(...[ve, cuerpo].filter(Boolean)); caja.hidden = false; pie(); cabeza(i, total, puntos, q);
    const T0 = E.t; K.S.tic = () => { if (E.sim && E.t >= Math.min(E.sim.dur - 0.2, T0 + 8)) E.play = false; }; E.play = !!lim; E.vel = 0.7; K.barra.replaceChildren(boton('Cerrar respuestas', () => cierra()), boton('Saltar', () => { R.salta = true; cierra(); })); K.barra.hidden = false; for (const [x] of K.presentes()) K.aAlumno(K.presentes().find(w => w[0] === x)[1].id, mensaje()); K.avisaMando();
    await fin; if (n !== K.corre()) return null; R.cerrada = true; K.todos({ t: 'cierra', k: R.k }); if (R.salta) { caja.hidden = true; return { salta: true }; }
    // la respuesta
    const cuenta = recuento(R.resp, op.length), votos = cuenta.n, buena = op.findIndex(o => o.bien), gana = R.mano ?? cuenta.gana, ok = gana === buena, porque = lim ? sol.txt : q.porque, norma = lim ? sol.norma : q.norma;
    ops.classList.add('ya'); [...ops.children].forEach((b, j) => { b.disabled = true; if (j === buena) b.classList.add('si'); else if (j === gana || votos[j]) b.classList.add('no'); b.querySelector('b').textContent = R.resp.size ? votos[j] : j === buena ? '✓' : j === gana ? '✗' : ''; });
    for (const [a, r] of R.resp) K.apunta(a, q.id, r.o, op[r.o].bien, r.t); for (const [, a] of K.presentes()) K.aAlumno(a.id, { t: 'res', k: R.k, buena, porque });
    por.replaceChildren(porque + (q.dos ? ' ' + q.dos.txt : ''), el('small', { textContent: norma })); por.hidden = false; pie(); R.dicho = true; puntos[i] = ok; cabeza(i, total, puntos, q);
    const ver = q.ver && v.ESCENAS.some(e => e.id === q.ver) ? q.ver : null; R.ver = ver; K.barra.replaceChildren(...[ver ? boton('Verlo en una escena', () => abre(ver)) : null, boton(i + 1 < total ? 'Siguiente ›' : 'Terminar ›', () => K.salta && K.salta(1), 'ya')].filter(Boolean)); K.avisaMando();
    await K.aguanta(n, K.auto() && K.presentes().length ? 14 : 1e6); if (n !== K.corre()) return null; caja.hidden = true; return { ok };
  }
  function abre(id) { K.para(); v.montaEscena(id, 0); }
  function cabeza(i, total, puntos, q) { K.cabeza(el('div', {}, el('span', { textContent: q.via ? '¿A cuánto puedo ir?' : TEMAS[q.tema] }), total > 1 ? el('span', { class: 'p' }, ...Array.from({ length: total }, (_, j) => el('i', { class: puntos[j] ? 'ok' : '', style: puntos[j] === false ? 'background:#e0695f' : j === i ? 'outline:2px solid #fff' : '' }))) : null)); for (const x of K.cab.querySelectorAll('div')) for (const y of [...x.childNodes]) if (y.nodeType === 3) y.remove(); }
  async function juega(modo, cual, lista) {
    if (!lista.length) return; const n = K.empieza({ modo }), S = K.S; K.arranca(); Object.assign(S, { cual, recibe, alumno: id => (R && !R.cerrada ? mensaje(id) : { t: 'espera', titulo: modo === 'limites' ? '¿A cuánto puedo ir?' : 'Preguntas rápidas', texto: 'Mira la pantalla.' }),
      espacio: () => { if (R && !R.cerrada) R.cierra(); else if (K.salta) K.salta(1); }, orden: (q, x) => { if (q === 'pon' && R && !R.cerrada && R.op[x]) { R.mano = +x; R.cierra(); } else if (q === 'cierra' && R && !R.cerrada) R.cierra(); else if (q === 'ver' && R && R.ver) abre(R.ver); else if (q === 'otravez') juega(modo, cual, modo === 'limites' ? mazoLimites(cual) : mazo(cual)); },
      mando: () => (S.fin ? { lin: [S.fin], bot: [['otravez', 'Otra vez', null, 1]] } : R && !R.cerrada ? { lin: [R.p], bot: [...R.op.map((o, j) => ['pon', o.t, String(j)]), ['cierra', 'Cerrar respuestas']] } : R && R.dicho ? { lin: ['La buena: ' + (R.op.find(o => o.bien) || {}).t + '.'], bot: [['sigue', 'Siguiente', null, 1], ...(R.ver ? [['ver', 'Verlo en una escena']] : [])] } : { lin: ['Preparando…'], bot: [] }) });
    K.fichas.abre(modo); const P = Array(lista.length).fill(null); let hechas = 0;
    for (let i = 0; i < lista.length; i++) { const r = await una(n, lista[i], i, lista.length, P); if (!r) return; if (!r.salta) hechas++; }
    R = null; const bien = P.filter(q => q === true).length; S.fin = hechas ? `${bien} de ${hechas} bien.` : 'Ninguna contestada.'; K.cabeza(); K.grita(hechas ? `${bien} de ${hechas}` : 'Fin', !hechas ? '' : bien === hechas ? 'Todas bien.' : 'Las que han fallado: ' + lista.filter((q, i) => P[i] === false).slice(0, 4).map(q => tituloTarjeta(q.id)).join(' · '));
    K.barra.replaceChildren(boton('Otra vez', () => S.orden('otravez')), boton('Terminar', () => K.para(), 'ya')); K.barra.hidden = false; K.todos({ t: 'espera', titulo: S.fin, texto: 'Mira la pantalla.' }); K.avisaMando();
  }
  const mazo = c => (c === 'azar' || !c ? baraja(TARJETAS).slice(0, 10) : TEMAS[c] ? TARJETAS.filter(q => q.tema === c) : TARJETAS.filter(q => q.id === c));
  return { limites: x => juega('limites', x || 'azar', mazoLimites(x || 'azar')), tarjetas: x => juega('tarjetas', x || 'azar', mazo(x)), limpia() { R = null; caja.hidden = true; },
    listaLimites: () => [['azar', '10 al azar', 'Vías y vehículos mezclados'], ['trampas', 'Los 7 que más engañan', 'Travesía, carril bus, autocar escolar…'], ...TRAMPAS.map(q => [q.id, q.t, VEHICULOS[q.veh].n])],
    listaTarjetas: () => [['azar', '10 al azar', 'De todos los temas'], ...Object.entries(TEMAS).map(([c, t]) => [c, `Tema: ${t}`, TARJETAS.filter(q => q.tema === c).length + ' preguntas']), ...TARJETAS.map(q => [q.id, q.t, TEMAS[q.tema]])], get R() { return R; } };
}

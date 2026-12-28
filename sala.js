// sala.js — la clase juega: los alumnos entran con su móvil (alumno.html), contestan, y el visor enseña lo que pasa con lo que han elegido.
// Modos: «Una pregunta» (la escena que está puesta) y «Llegar vivos» (muchos casos seguidos, unidos por un túnel; si se quedan sin vidas, otra vez los mismos).
// Reglas en juego.js, fichas de alumnos en fichas.js, preguntas en preguntas.js, conexión en canal_sala.js. Se carga al pulsar «Sala».
import { abreSala, codigoSala } from './canal_sala.js?v=70ad083e74';
import { cargaGuion } from './canal.js?v=11';
import { creaFichas, limpiaNombre } from './fichas.js?v=70ad083e74';
import { baraja, creaPartida, eligeAlAzar, recuento } from './juego.js?v=70ad083e74';
import { creaPaso } from './paso_tunel.js?v=70ad083e74';
import { conduce, puedeConducir, FALTAS } from './conduce.js?v=70ad083e74';
import { temaTarjeta, tituloTarjeta } from './modo_tarjetas.js?v=70ad083e74';
import { creaModos } from './modos_clase.js?v=70ad083e74';      // «Aquí hay 5 fallos», «¿Dónde estaba el error?», «El mismo accidente, visto por todos», «Fallos encadenados» y «Primera mirada»
import { PREGUNTAS } from './preguntas.js?v=70ad083e74';
const WEB = 'https://incaelumav.github.io/visor-autoescuela-mando-3180a07b/', LETRA = 'ABCDEF';
const QR_URL = 'https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.js', QR_SRI = 'sha384-8FWZA6BGMXhsfO+BLtrJK0We6gg5o1JyO8xQm6peWDEUs17ACA5ziE/NIAkl9z2k';
const PAR = new URLSearchParams(location.search), VIA = PAR.get('via') === 'bc' ? 'bc' : 'peer', EN_CASA = /^(localhost|127\.0\.0\.1|\[::1\]|.*\.localhost)$/.test(location.hostname);
const ESTILO = `
#vSala { position: absolute; left: 10px; top: 64px; z-index: 12; width: min(430px, calc(100vw - 20px)); max-height: calc(100vh - 84px); overflow: auto; padding: 14px 16px 16px; }
#vSala[hidden] { display: none; } #vSala h3 { margin: 0 0 8px; font-size: 18px; } #vSala h4 { margin: 14px 0 6px; font-size: 14px; } #vSala .cab { display: flex; justify-content: space-between; align-items: start; }
#vSala .tabs { display: flex; gap: 6px; margin-bottom: 12px; flex-wrap: wrap; } #vSala .entra { display: grid; grid-template-columns: 132px 1fr; gap: 14px; align-items: center; } #vSala canvas { width: 132px; background: #fff; border-radius: 8px; image-rendering: pixelated; }
#vSala .cod { font: 700 25px ui-monospace, Consolas, monospace; letter-spacing: 3px; } #vSala .gente { display: flex; flex-wrap: wrap; gap: 5px; margin-top: 8px; } #vSala .gente span { background: rgba(111,176,255,.18); border-radius: 20px; padding: 3px 10px; font-size: 13px; }
#vSala input[type=number] { width: 70px; font: inherit; padding: 5px 7px; border-radius: 7px; border: 1px solid #4a5560; background: #10151b; color: #fff; } #vSala label { display: flex; gap: 8px; align-items: center; margin: 7px 0; } #vSala .ya { background: #2e9d57; border-color: #2e9d57; color: #fff; font-weight: 600; padding: 9px 14px; }
#vSala .linea { display: grid; grid-template-columns: 1fr 88px 74px; gap: 9px; align-items: center; padding: 5px 0; font-size: 13.5px; border-top: 1px solid rgba(255,255,255,.08); } #vSala .linea .v { height: 8px; background: rgba(255,255,255,.1); border-radius: 4px; overflow: hidden; } #vSala .linea .v i { display: block; height: 100%; background: #6fb0ff; } #vSala .linea .n { text-align: right; font-variant-numeric: tabular-nums; opacity: .85; } #vSala .linea button { text-align: left; }
#vSala select { flex: 1; min-width: 0; font: inherit; padding: 8px; border-radius: 8px; border: 1px solid #4a5560; background: #10151b; color: #fff; }
#vSala .nota { font-size: 12.5px; opacity: .75; }
body.enJuego :is(#panel, #mira, #arriba, #vMovil, #vEscenas, #vSenales) { display: none !important; }
body.enJuego #abajo { visibility: hidden !important; pointer-events: none !important; height: 36vh !important; min-height: 0; overflow: hidden; } body.enJuego #abajo * { visibility: hidden !important; pointer-events: none !important; }
#juego { position: fixed; inset: 0; z-index: 45; pointer-events: none; color: #fff; font-family: "Segoe UI", system-ui, sans-serif; } #juego[hidden] { display: none; } #juego button { pointer-events: auto; }
#jCab { position: absolute; top: 16px; left: 50%; transform: translateX(-50%); display: flex; gap: 18px; align-items: center; padding: 9px 20px; border-radius: 40px; background: rgba(12,16,21,.82); font-size: clamp(16px, 1.5vw, 24px); font-weight: 600; white-space: nowrap; } #jCab .ruta { display: flex; gap: 5px; } #jCab .ruta i { width: 13px; height: 13px; border-radius: 50%; background: rgba(255,255,255,.2); } #jCab .ruta i.ok { background: #3fc06f; } #jCab .ruta i.mal { background: #e2574c; } #jCab .ruta i.ya { background: #ffb224; }
#jPreg { position: absolute; left: 50%; bottom: 3.2vh; transform: translateX(-50%); width: min(1180px, 94vw); padding: 1.9vh 26px 2.2vh; border-radius: 18px; background: rgba(12,16,21,.88); } #jPreg[hidden], #jFin[hidden], #jAviso[hidden] { display: none; } #jPreg h2 { margin: 0 0 1.4vh; font-size: clamp(22px, 2.5vw, 42px); line-height: 1.15; text-wrap: balance; }
#jOps { display: grid; grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); gap: 12px; } #jOps button { display: grid; grid-template-columns: auto 1fr auto; gap: 13px; align-items: center; text-align: left; padding: 12px 15px; border-radius: 13px; border: 2px solid rgba(255,255,255,.16); background: #1b232c; color: #fff; font-weight: 600; font-size: clamp(17px, 1.55vw, 28px); line-height: 1.2; font-family: inherit; } #jOps button:disabled { opacity: 1; color: #fff; } #jOps i { font-style: normal; width: 1.9em; height: 1.9em; display: grid; place-items: center; border-radius: 9px; background: #6fb0ff; color: #0c1420; } #jOps b { font-variant-numeric: tabular-nums; opacity: 0; } #jOps.votos b { opacity: 1; } #jOps .gana { border-color: #ffb224; } #jOps .bien { border-color: #3fc06f; background: #17402a; } #jOps .mal { border-color: #e2574c; background: #4a1d1a; }
#jPie { display: flex; justify-content: space-between; align-items: center; gap: 14px; margin-top: 1.4vh; font-size: clamp(14px, 1.1vw, 19px); color: #c3ccd5; } #jPie button, #jFin button { font-weight: 600; font-size: 16px; font-family: inherit; padding: 9px 16px; border-radius: 10px; border: 1px solid #4a5560; background: #26303a; color: #fff; } #jBarra { height: 7px; border-radius: 4px; background: rgba(255,255,255,.14); overflow: hidden; margin-bottom: 1.4vh; } #jBarra div { height: 100%; background: #ffb224; transform-origin: left; }
#jAviso { position: absolute; left: 50%; bottom: 3.2vh; width: max-content; transform: translateX(-50%); padding: 15px 30px; border-radius: 16px; background: rgba(12,16,21,.88); text-align: center; max-width: 82vw; font-size: clamp(16px, 1.5vw, 25px); } #jAviso strong { display: block; font-size: 1.9em; line-height: 1.1; } #jAviso.ok strong { color: #5fd38a; } #jAviso.no strong { color: #ff7a6e; }
#jFin { position: absolute; inset: 0; display: grid; place-content: center; gap: 18px; text-align: center; background: rgba(8,11,15,.84); pointer-events: auto; } #jFin h1 { font-size: clamp(38px, 5.4vw, 88px); margin: 0; } #jFin p { font-size: clamp(17px, 1.6vw, 27px); margin: 0 auto; max-width: 900px; } #jFin ol { text-align: left; margin: 0 auto; font-size: clamp(16px, 1.4vw, 23px); } #jFin .fila { justify-content: center; } #jSalir { position: absolute; right: 16px; top: 16px; padding: 8px 14px; border-radius: 10px; border: 1px solid #4a5560; background: rgba(12,16,21,.8); color: #fff; font-weight: 600; font-size: 14px; font-family: inherit; }
#jVel { position: absolute; right: 26px; bottom: 26px; padding: 10px 22px; border-radius: 14px; background: rgba(12,16,21,.82); font-size: clamp(26px, 3vw, 52px); font-weight: 700; font-variant-numeric: tabular-nums; border-bottom: 5px solid #3fc06f; } #jVel.frena { border-color: #e2574c; }
#jFundido { position: fixed; inset: 0; z-index: 39; width: 100%; height: 100%; pointer-events: none; opacity: 0; }`;
const espera = s => new Promise(r => setTimeout(r, s * 1000)), $ = s => document.querySelector(s);
const el = (t, p = {}, ...h) => { const d = document.createElement(t); for (const k in p) { if (k === 'class') d.className = p[k]; else if (k === 'html') d.innerHTML = p[k]; else if (k in d) d[k] = p[k]; else d.setAttribute(k, p[k]); } d.append(...h.filter(q => q != null)); return d; };

export function iniciaSala(v) {
  const E = v.E; document.head.append(el('style', { textContent: ESTILO }));
  const GR = Object.fromEntries(v.GRUPOS.map(g => [g.id, g.nombre])), ESC = { get: id => v.ESCENAS.find(e => e.id === id), has: id => v.ESCENAS.some(e => e.id === id) } /* se mira cada vez: el profesor puede guardar un caso suyo con la sala abierta */, temaDe = id => ESC.has(id) ? GR[v.grupoDe(ESC.get(id))] || 'Otras' : temaTarjeta(id), tituloDe = id => ESC.has(id) ? ESC.get(id).titulo : tituloTarjeta(id) || id;
  const fichas = creaFichas({ almacen: { getItem: k => localStorage.getItem(k), setItem: (k, t) => localStorage.setItem(k, t) }, temaDe, tituloDe }), paso = creaPaso(), T = { seg: 20, vidas: 1, dentro: false, auto: true, conducen: false };
  try { Object.assign(T, JSON.parse(localStorage.getItem('autoescuela-sala') || '{}')); } catch (e) { /* las de siempre */ } const guardaT = () => { try { localStorage.setItem('autoescuela-sala', JSON.stringify(T)); } catch (e) { /* nada */ } };
  // Vale para jugar: tiene pregunta, y cada respuesta falsa enseña lo que pasa.
  // La pregunta de una escena. Los casos propios la llevan dentro (propios.js): la que ha escrito el profesor o, si no hay, una hecha sola con lo que ocurre.
  const preg = (id, sola = true) => { const e = ESC.get(id); return e && e.propio ? e.pregunta || (sola ? e.preguntaSola : null) || undefined : PREGUNTAS[id]; };
  const entera = P => !!P && P.op.every(o => o[1] != null), juegan = () => v.ESCENAS.filter(e => entera(preg(e.id, false))).map(e => e.id);      // al azar, las hechas solas no salen
  const deHoy = () => v.clase.ids().filter(id => entera(preg(id)));
  const aula = new Map();      // conexión → { id (número del alumno), r (lo que ha escrito), n (como se enseña: «Ana (2)» si hay otra) }
  let sala = null, codigo = '', estado = '', tab = 'sala', J = null, corre = 0;      // J: la pregunta abierta. corre: número de partida; al salir cambia y lo pendiente se para solo

  // ---------- la sala ----------
  const presentes = () => [...aula].filter(q => q[1].id);
  const entra = () => {}, sale = q => { if (!aula.delete(q)) return; if (J && !J.cerrada) J.cambia(4000); pinta(); }, todos = m => { for (const [q] of presentes()) sala.manda(q, m); };
  let enCurso = null;      // lo que se les dice a los que entran o vuelven mientras alguien conduce
  const apunta = (id, ...r) => { if (!fichas.tiene(id)) { const a = [...aula.values()].find(q => q.id === id); if (!a) return; fichas.alumno(id, a.r); } fichas.apunta(id, ...r); };      // si se ha borrado su ficha y sigue en clase, empieza una nueva con su nombre
  function recibe(q, m) {
    if (m.t === 'soy') {
      if (typeof m.id !== 'string') return; const id = m.id.replace(/[^a-z0-9]/gi, '').slice(0, 20), suya = aula.get(q); if (id.length < 6 || (suya && suya.id !== id)) return;      // una conexión, un alumno
      for (const [k, a] of [...aula]) if (a.id === id && k !== q) { aula.delete(k); sala.manda(k, { t: 'espera', titulo: 'Has entrado desde otra pestaña', texto: 'Sigue en la otra, o recarga esta.' }); sala.caduca(k); }      // el mismo móvil, que vuelve a entrar
      const r = limpiaNombre(m.n) || 'Sin nombre'; fichas.alumno(id, r); aula.set(q, { id, r, get n() { return fichas.tiene(id) ? fichas.nombre(id) : r; } }); sala.manda(q, { t: 'hola', n: fichas.nombre(id) });
      if (J && !J.cerrada) { sala.manda(q, J.msg(id)); J.cambia(); } else if (enCurso) sala.manda(q, enCurso(id)); else { const mo = modos.alumno(id); if (mo) sala.manda(q, mo); } pinta(); return;
    }
    const a = aula.get(q); if (!a) return;
    if (m.t === 'voto' && J && !J.cerrada && m.k === J.k && Number.isInteger(m.o) && m.o >= 0 && m.o < J.op.length && (J.resp.get(a.id) || {}).o !== m.o) { J.resp.set(a.id, { o: m.o, t: performance.now() - J.t0 }); J.cambia(); }
    if (m.t === 'ahora' || m.t === 'voto' || m.t === 'mirada') modos.recibe(a.id, m);
    if (m.t === 'pedal' && manda.pedal) manda.pedal(a.id, m.g ? 1 : 0, m.f ? 1 : 0);
  }
  function abre(nuevo) { if (sala) { if (!nuevo) return; sala.cierra(); aula.clear(); } codigo = (!nuevo && PAR.get('salacod')) || codigoSala(); estado = 'Abriendo la sala…'; sala = abreSala({ sala: codigo, via: VIA, recibe, entra, sale, estado: t => { estado = t; pinta(); } }); pinta(); }
  const enlace = () => { const u = new URL('alumno.html', EN_CASA && VIA !== 'bc' ? WEB : location.href); u.search = '?sala=' + codigo + (VIA === 'bc' ? '&via=bc' : ''); return u.href; };
  const manda = { pedal: null };      // quien lleve el volante pone aquí su función
  const aAlumno = (id, m) => { for (const [q, a] of aula) if (a.id === id) sala.manda(q, m); };

  // ---------- una pregunta ----------
  const jd = el('div', { id: 'juego', hidden: true }), cab = el('div', { id: 'jCab' }), av = el('div', { id: 'jAviso', hidden: true }), fin = el('div', { id: 'jFin', hidden: true }), jp = el('div', { id: 'jPreg', hidden: true }), sal = el('button', { id: 'jSalir', textContent: 'Salir', onclick: () => para() }), fund = el('canvas', { id: 'jFundido' });
  jd.append(cab, av, jp, sal, fin); document.body.append(jd, fund);
  const listoVisor = async () => { await espera(0.12); const t0 = performance.now(); while (v.preparando && performance.now() - t0 < 25000) await espera(0.05); await espera(0.1); };
  // ---------- conducir ----------
  const buenaDe = id => { const P = preg(id); return P.buena != null ? P.op[P.buena][1] : P.op.find(o => o[1] != null && ESC.get(id).variantes[o[1]].ok)[1]; }, desdeDe = id => Math.max(0, preg(id).para - 3), sePuede = new WeakMap();
  const conducible = id => { if (!preg(id)) return false; const e = ESC.get(id); if (!sePuede.has(e)) sePuede.set(e, puedeConducir(e, buenaDe(id), desdeDe(id))); return sePuede.get(e); };
  const tecla = { g: 0, f: 0 }, sueltaTeclas = () => { tecla.g = tecla.f = 0; }; addEventListener('blur', sueltaTeclas); for (const [n, x] of [['keydown', 1], ['keyup', 0]]) addEventListener(n, e => { const k = { ArrowUp: 'g', KeyW: 'g', ArrowDown: 'f', KeyS: 'f' }[e.code]; if (!k) return; if (!x) tecla[k] = 0; if (!volante) return; e.preventDefault(); e.stopImmediatePropagation(); tecla[k] = x; }, true);
  let volante = null;      // quién conduce: { id (null, el teclado), g, f, visto }
  manda.pedal = (id, g, f) => { if (volante && volante.id === id) { volante.g = g; volante.f = f; volante.visto = performance.now(); } };
  const entrada = () => { const q = volante; if (!q) return {}; if (q.id != null && performance.now() - q.visto > 700) q.g = q.f = 0; return { g: q.g || tecla.g, f: q.f || tecla.f }; };      // si el móvil se corta, nadie pisa
  // Un caso conducido, de principio a fin. quien: número del alumno, o null para las flechas del teclado. → { ok }, o { ausente } si a quien conduce se le corta el móvil
  async function lleva(n, id, quien, { i = 0, total = 0, tapada = false } = {}) {
    const P = preg(id), va = buenaDe(id), desde = desdeDe(id), nombre = quien == null ? 'el teclado' : fichas.nombre(quien), esta = () => quien == null || presentes().some(q => q[1].id === quien);
    pon(id, va); E.t = desde; if (T.dentro) vista(); else { const suelta = E.modo !== 'seguir'; v.ponLado('T', true); if (suelta) E.autoSeguir = true; } const Dy = v.D(ESC.get(id).yo), ruta0 = Dy.ruta; Dy.ruta = true; try {
    await listoVisor(); if (n !== corre) return null; if (tapada) await paso.sale(2.2);      // el camino, pintado en el suelo: quien conduce tiene que saber por dónde va
    if (n !== corre) return null; sueltaTeclas(); volante = { id: quien, g: 0, f: 0, visto: 0 }; enCurso = suyo => (suyo === quien ? { t: 'conduce', txt: 'Mira la pantalla. Llega al final sin chocar y sin saltarte nada.' } : { t: 'espera', titulo: 'Conduce ' + nombre, texto: total ? `Caso ${i} de ${total}. Todos vais en su coche.` : 'Mira la pantalla.' }); for (const [q, a] of presentes()) sala.manda(q, enCurso(a.id));
    for (const k of ['3', '2', '1']) { avisa(true, k, quien == null ? 'Flecha arriba, gas. Flecha abajo, freno.' : 'Conduce ' + nombre); await espera(0.8); if (n !== corre) return null; } av.hidden = true;
    const hud = el('div', { id: 'jVel' }); jd.append(hud); const t0 = performance.now(); let r, seFue = 0; const sigue = () => { if (n !== corre) return false; if (esta()) seFue = 0; else seFue = seFue || performance.now(); return !seFue || performance.now() - seFue < 5000; };
    try { r = await conduce({ v, i: va, desde, entrada, sigue, ve: d => { hud.textContent = d.kmh + ' km/h'; hud.classList.toggle('frena', !!entrada().f); } }); } finally { hud.remove(); }
    if (n !== corre) return null; if (r.fin === 'fuera' || !esta()) return { ausente: nombre }; const ok = r.fin === 'llega' && !r.faltas.length, porque = r.fin !== 'choque' && r.faltas.length ? 'Porque ' + r.faltas.map(f => FALTAS[f]).join(' y ') + '.' : r.fin === 'tiempo' ? 'Has estado parado más tiempo del que hacía falta.' : P.porque;
    if (quien != null) apunta(quien, id, -1, ok, performance.now() - t0); avisa(ok, ok ? (total ? 'Seguís vivos' : '¡Bien conducido!') : r.fin === 'choque' ? '¡Choque!' : r.fin === 'tiempo' ? 'No has llegado' : 'Llegas, pero mal', porque);
    for (const [q, a] of presentes()) sala.manda(q, { t: 'espera', titulo: ok ? (a.id === quien ? '¡Bien conducido!' : 'Seguís vivos') : r.fin === 'choque' ? '¡Choque!' : 'Así no', texto: porque });
    return { ok, golpe: r.fin === 'choque' };
    } finally { if (n === corre) { Dy.ruta = ruta0; volante = enCurso = null; } }      // si se ha salido, ya lo ha dejado todo en su sitio para()
  }
  async function conducir(quien) { const id = E.esc.id; if (!conducible(id)) return; const n = empieza(); fichas.abre('conducir'); const r = await lleva(n, id, quien); if (!r || n !== corre) return; if (r.ausente) avisa(false, 'Se ha cortado', `El móvil de ${r.ausente} se ha desconectado. Este intento no cuenta.`); await lee(n, 7); if (n === corre) para(); }

  // La imagen de ahora se queda encima y se va borrando: así no se nota el salto cuando la otra versión empieza en otro sitio.
  function congela() { try { v.pinta(); const s = v.renderer.domElement; fund.width = Math.round(s.width / 2); fund.height = Math.round(s.height / 2); fund.getContext('2d').drawImage(s, 0, 0, fund.width, fund.height); fund.style.transition = 'none'; fund.style.opacity = 1; void fund.offsetWidth; } catch (e) { /* sin foto, se ve el salto */ } }
  const descongela = async () => { fund.style.transition = 'opacity .8s'; fund.style.opacity = 0; await espera(0.5); };
  const hasta = async (n, t) => { E.play = true; const t0 = performance.now(); while (n === corre && E.play && E.t < t && performance.now() - t0 < 60000) await espera(0.03); if (n === corre) { E.play = false; } };
  const golpeEn = () => { const c = E.sim.eventos.find(q => q.tipo === 'choque'); return c ? c.t : null; };
  const pon = (id, i) => { v.montaEscena(id, i); E.bucle = 'no'; E.play = false; E.vel = 1; if (E.sel !== E.esc.yo) v.elige(E.esc.yo); };      // se juega siempre con el coche de la pregunta, aunque el profesor tuviera elegido otro
  const vista = () => { if (T.dentro) { v.ponModo('dentro', true); v.ponMirar('F'); } else if (E.modo === 'dentro') v.ponModo('seguir', true); };

  // Una pregunta entera: la escena rueda hasta el momento, se pregunta, se cierra y se ve lo que pasa. → { ok, gana }
  async function caso(n, id, { i = 0, total = 0, tapada = false } = {}) {
    const P = preg(id), orden = baraja(P.op.map((_, k) => k)), esc = ESC.get(id), iB = buenaDe(id), op = orden.map(k => ({ t: P.op[k][0], va: P.op[k][1], bien: P.buena != null ? k === P.buena : P.op[k][1] === iB })), buena = op.findIndex(o => o.bien);
    const repe = E.esc.id === id; pon(id, iB); vista(); E.t = Math.max(0, P.para - 7); if (repe && tapada && E.modo === 'libre') v.ponModo('libre', true, true);      // el mismo caso otra vez: la cámara, también desde el principio
    await listoVisor(); if (n !== corre) return null; if (tapada) await paso.sale(2.2);
    await hasta(n, P.para); if (n !== corre) return null; E.t = Math.min(E.t, P.para + 0.1);
    const k = Date.now() % 1e9, tO = performance.now(), seg = T.seg, contestaron = () => presentes().filter(q => J.resp.has(q[1].id)).length, todas = () => presentes().length > 0 && contestaron() === presentes().length; let cierra, quedan = seg, tR = tO; /* quedan: el tiempo solo corre si hay algún móvil dentro */ const cerrada = new Promise(r => { cierra = r; });
    J = { k, op, resp: new Map(), t0: tO, cerrada: false, mano: null, msg: suyo => ({ t: 'preg', k, p: P.p, op: op.map(o => o.t), seg: seg ? Math.max(1, Math.round(quedan)) : 0, i, total, mia: J.resp.has(suyo) ? J.resp.get(suyo).o : null }), cambia(ms = 900) { cuenta(); if (todas()) setTimeout(() => { if (J && J.k === k && todas()) cierra(); }, ms); } };      // si alguien se va, se le deja un momento para volver
    const barra = el('div'), ops = el('div', { id: 'jOps' }), cuantos = el('span'), bC = el('button', { textContent: 'Cerrar respuestas', onclick: () => cierra() });
    const cuenta = () => { cuantos.textContent = presentes().length ? `${contestaron()} de ${presentes().length} han contestado` : 'Sin móviles: pulsa la respuesta que diga la clase'; };
    op.forEach((o, x) => ops.append(el('button', { onclick: () => { J.mano = x; cierra(); } }, el('i', { textContent: LETRA[x] }), el('span', { textContent: o.t }), el('b'))));
    jp.replaceChildren(el('div', { id: 'jBarra', hidden: !seg }, barra), el('h2', { textContent: P.p }), ops, el('div', { id: 'jPie' }, cuantos, bC)); jp.hidden = false; cuenta(); for (const [q] of presentes()) sala.manda(q, J.msg());
    const rel = setInterval(() => { const ya = performance.now(), d = (ya - tR) / 1000; tR = ya; if (!seg || !presentes().length) return; quedan -= d; barra.style.transform = `scaleX(${Math.max(0, quedan / seg)})`; if (quedan <= 0) cierra(); }, 80);
    J.cierra = cierra; await cerrada; clearInterval(rel); if (n !== corre || !J) return null; J.cerrada = true; todos({ t: 'cierra', k });
    // apuntar y contar
    const R = recuento(J.resp, op.length), gana = J.mano != null ? J.mano : R.gana, ok = gana === buena, nadie = gana == null;
    for (const [idA, r] of J.resp) apunta(idA, id, r.o, r.o === buena, r.t);
    ops.classList.add('votos'); [...ops.children].forEach((b, x) => { b.disabled = true; b.querySelector('b').textContent = J.mano != null ? (x === gana ? '✓' : '') : R.n[x]; if (x === gana) b.classList.add('gana'); }); bC.remove(); cuantos.textContent = nadie ? 'Nadie ha contestado' : 'La clase ha elegido la ' + LETRA[gana] + '. A ver qué pasa…';
    await espera(nadie ? 1 : 1.8); if (n !== corre) return null; jp.hidden = true;
    // lo que pasa con esa respuesta (sin respuestas, el coche sigue como en la primera versión mala)
    const vM = nadie ? op.find(o => !o.bien).va : op[gana].va, i0 = ok || vM == null ? iB : vM; let acaba;
    if (i0 !== iB) {
      const antes = E.sim, t = E.t, mano = E.tocada && !E.aparcada; congela(); pon(id, i0); const g = golpeEn(), igual = E.sim.actores.every(a => { const b = antes.actores.find(q => q.d.id === a.d.id); if (!b) return false; const p = v.estado(E.sim, a, t), q = v.estado(antes, b, t); return Math.hypot(p.x - q.x, p.y - q.y) < 1.2; });
      const u = E.sim.eventos.filter(q => q.id === (esc.quienMal || esc.yo)).at(-1), malo = g ?? (u ? u.t : t + 4); E.t = igual ? t : Math.max(0, Math.min(malo - 4.5, t), malo - 10); vista(); if (E.modo === 'libre' && !mano) v.ponModo('libre', true, !igual); /* si no la ha movido el profesor, la cámara va a donde pasa: se quedaba atrás y el golpe caía en una esquina */ await listoVisor(); if (n !== corre) return null; await descongela(); acaba = Math.min(E.sim.dur, g != null ? g + 2.2 : Math.max(E.t + 5, malo + 1.5));
    } else { const l = E.rotulos.map(q => q.t).filter(q => q > E.t && q < E.t + 13); acaba = Math.min(E.sim.dur, Math.max(E.t + 4.5, (l.at(-1) || 0) + 1.6)); }
    if (acaba - E.t > 13) E.vel = 1.6;      // las largas, algo más deprisa
    await hasta(n, acaba); if (n !== corre) return null; E.vel = 1;
    const visto = !(P.propia && i0 === iB), golpe = golpeEn() != null && !ok && visto; avisa(ok, nadie ? 'Sin respuesta' : ok ? (total ? 'Seguís vivos' : '¡Bien!') : golpe ? '¡Choque!' : visto ? 'Mal hecho' : 'No era esa', P.porque);      // un caso propio sin versión «Mal» enseña siempre lo mismo
    for (const [q] of presentes()) sala.manda(q, { t: 'res', k, buena, porque: P.porque, vivo: ok });
    J = null; return { ok, gana, golpe };
  }
  const avisa = (ok, t, s) => { av.className = ok ? 'ok' : 'no'; av.replaceChildren(el('strong', { textContent: t }), s || ''); av.hidden = false; };
  // Deja leer el porqué; con «Seguir solo» apagado espera al profesor (botón o barra espaciadora).
  async function lee(n, s) { await new Promise(r => { lee.ya = r; if (T.auto) setTimeout(r, s * 1000); else av.append(el('div', { class: 'fila', style: 'justify-content:center;pointer-events:auto;margin-top:12px' }, el('button', { textContent: 'Seguir', onclick: () => r() }))); }); if (n !== corre) return; lee.ya = null; av.hidden = true; }
  const cabecera = (Q, H) => { cab.hidden = false; cab.replaceChildren(el('span', { textContent: `Caso ${Math.min(Q.i + 1, Q.total)} de ${Q.total}` }), el('span', { class: 'ruta' }, ...(Q.total <= 24 ? Q.lista.map((_, k) => el('i', { class: H[k] === true ? 'ok' : H[k] === false ? 'mal' : k === Q.i ? 'ya' : '' })) : [])), el('span', { textContent: '♥'.repeat(Q.vidas) + '♡'.repeat(Math.max(0, Q.tope - Q.vidas)) })); };

  // ---------- empezar y salir ----------
  // Cómo estaba el visor antes de jugar, para dejarlo igual al salir: escena, versión, momento, cámara, velocidad, repetición y lo de cada vehículo.
  const guardaVisor = () => ({ id: E.esc.id, iVar: E.iVar, t: E.t, sel: E.sel, modo: E.modo, lado: E.lado, mirar: E.mirar, yaw: E.yaw, pitch: E.pitch, espejo: E.espejo, suelta: !!E.tocada, auto: E.autoSeguir, p: v.cam.position.clone(), q: v.ctl.target.clone(), vel: E.vel, bucle: E.bucle, amb: E.amb, para: E.para, zm: E.zonasAMano, de: Object.fromEntries(Object.entries(E.de).map(([i, d]) => [i, { ...d }])) });
  function vuelveVisor(s) {
    v.montaEscena(s.id, s.iVar); for (const i in s.de) { const d = v.D(i); for (const k of [...v.CLAVES, 'alias']) if (k !== 'sin') d[k] = s.de[i][k]; } for (const i in E.de) if (!s.de[i]) E.de[i].ruta = false; E.zonasAMano = s.zm; E.para = s.para; if (E.amb !== s.amb) v.ponAmbiente(s.amb);
    if (E.sel !== s.sel) v.elige(s.sel); v.manejo.ir(Math.min(s.t, E.sim.dur));
    if (s.modo === 'dentro') { v.ponModo('dentro', true); v.ponMirar(s.mirar || 'F'); if (!s.mirar) { E.mirar = ''; E.yaw = s.yaw; E.pitch = s.pitch; } } else if (s.modo === 'retro') v.ponEspejo(s.espejo);
    else if (s.modo === 'seguir') { if (E.modo !== 'seguir' || E.lado !== s.lado) { if (E.modo !== 'libre') v.ponModo('libre', true, true); if (s.lado === 'fijo') { v.cam.position.copy(s.p); v.ctl.target.copy(s.q); } v.ponLado(s.lado || 'T', true); } }
    else { v.ponModo(s.modo, true, true); if (s.suelta) { E.tocada = true; v.cam.position.copy(s.p); v.ctl.target.copy(s.q); } }
    E.autoSeguir = s.auto; E.vel = s.vel; v.ponBucle(s.bucle);
  }
  function empieza() { if (!jd.hidden) para(); corre++; cierraCaja(); document.body.classList.add('enJuego'); if (v.ventanas) v.ventanas.cierraTodas(); jd.hidden = false; fin.hidden = av.hidden = jp.hidden = true; cab.hidden = true; antesDe = guardaVisor();
    const p = $('#panel'); antesDe.panel = !!p && !p.classList.contains('cerrado'); if (antesDe.panel) p.classList.add('cerrado'); return corre; }      // abierto, aunque no se vea, la imagen se descentra. La barra de abajo, en cambio, sigue ocupando su sitio sin verse: así el encuadre deja libre el hueco de la pregunta
  let antesDe = null;
  const modos = creaModos({ v, el, espera, jd, presentes, todos, aAlumno, apunta, fichas, congela, descongela, listoVisor, pon, abreSala: () => { if (!sala) abre(); }, empieza, para: () => para(), renueva: () => ++corre, corre: () => corre, auto: () => T.auto, seg: () => T.seg, verAlumnos: () => { tab = 'alumnos'; deQuien = null; para(); caja.hidden = false; pinta(); } }); v.modosMando = () => modos.mando();      // lo que ve el mando del profesor
  function para() { corre++; modos.sale(); if (J && J.cierra) J.cierra(); J = volante = enCurso = null; if (lee.ya) { const r = lee.ya; lee.ya = null; r(); } if (vivos.otra) { vivos.otra(false); vivos.otra = null; } fin.hidden = av.hidden = jp.hidden = true; E.play = false; paso.quita(); fund.style.opacity = 0; fichas.cierra(); document.body.classList.remove('enJuego'); jd.hidden = true; todos({ t: 'espera', titulo: 'Mira la pantalla', texto: 'Cuando salga otra pregunta, contestas aquí.' }); if (antesDe) { const s = antesDe; antesDe = null; if (s.panel) $('#panel').classList.remove('cerrado'); vuelveVisor(s); modos.saleDespues(); } pinta(); }
  async function una() {
    const id = E.esc.id; if (!preg(id)) return; const n = empieza(); fichas.abre('pregunta'); const r = await caso(n, id); if (!r || n !== corre) return; await lee(n, 7); if (n === corre) { para(); }
  }
  const casos = k => k + (k === 1 ? ' caso' : ' casos');
  async function vivos(lista, modo) {
    if (!lista.length) return; const Q = creaPartida({ lista, vidas: T.vidas }), n = empieza(); fichas.abre(modo); let H = []; ultima = { lista, modo };
    for (;;) {
      H = []; cabecera(Q, H); await paso.entra(Q.intento > 1 ? 'Otra vez, los mismos casos' : 'Llegar vivos', `${casos(Q.total)}. ${Q.tope === 1 ? 'Una sola vida' : Q.tope + ' vidas'}.`); if (n !== corre) return;
      let que = 'sigue';
      while (que === 'sigue') {
        cabecera(Q, H); const d = { i: Q.i + 1, total: Q.total, tapada: true }, g = presentes(), turno = T.conducen && g.length && (Q.i % 3) === 1 && conducible(Q.actual()) ? g[Math.floor(Math.random() * g.length)][1].id : null;      // uno de cada tres casos lo conduce alguien al azar
        let r = turno ? await lleva(n, Q.actual(), turno, d) : await caso(n, Q.actual(), d);
        if (r && r.ausente && n === corre) { await paso.entra(`Se ha cortado el móvil de ${r.ausente}`, 'Este caso lo contestáis entre todos'); if (n !== corre) return; r = await caso(n, Q.actual(), d); } if (!r || n !== corre) return;
        const este = Q.i; H[este] = r.ok; que = Q.resultado(r.ok); /* el número no cambia hasta el túnel */ cabecera({ i: este, total: Q.total, lista: Q.lista, vidas: Q.vidas, tope: Q.tope }, H); await lee(n, que === 'sigue' ? 5 : 4); if (n !== corre) return;
        if (que === 'sigue') { await paso.entra(r.ok ? 'Seguís vivos' : Q.vidas === 1 ? 'Os queda una vida' : `Os quedan ${Q.vidas} vidas`, `Caso ${Q.i + 1} de ${Q.total}`); if (n !== corre) return; }
      }
      const s = fichas.sesion(), por = new Map(); for (const [a, , , b] of s ? s.r : []) { const o = por.get(a) || { a, n: 0, ok: 0 }; o.n++; o.ok += b; por.set(a, o); } const puesto = [...por.values()].sort((a, b) => b.ok - a.ok);
      for (const [q, a] of presentes()) { const o = por.get(a.id) || { ok: 0, n: 0 }; sala.manda(q, { t: 'final', meta: que === 'meta', titulo: que === 'meta' ? '¡Habéis llegado vivos!' : `Habéis llegado al caso ${Q.i + 1}`, texto: que === 'meta' ? '' : 'Otra vez desde el principio, con los mismos casos.', ok: o.ok, n: o.n, puesto: 1 + puesto.filter(p => p.ok > o.ok).length, repasa: fichas.informe(a.id).repasa.map(t => t.k) }); }
      const otra = await new Promise(r => {
        const falla = new Map(); for (const [, e, , b] of s ? s.r : []) { const o = falla.get(e) || [0, 0]; o[0]++; o[1] += b; falla.set(e, o); } const peor = [...falla].filter(q => q[1][1] < q[1][0]).sort((a, b) => a[1][1] / a[1][0] - b[1][1] / b[1][0]).slice(0, 3);
        fin.replaceChildren(...[el('h1', { textContent: que === 'meta' ? '¡Vivos!' : 'Hasta aquí' }), el('p', { textContent: que === 'meta' ? `Habéis llegado al final: ${casos(Q.total)}${Q.intento > 1 ? ', al intento ' + Q.intento : ' a la primera'}.` : `Os habéis quedado en el caso ${Q.i + 1} de ${Q.total}.${Q.intento > 1 ? ` Lo más lejos que habéis llegado: el caso ${Math.min(Q.mejor + 1, Q.total)}.` : ''}` }),
          peor.length ? el('p', { textContent: 'Lo que más ha costado:' }) : null, peor.length ? el('ol', {}, ...peor.map(q => el('li', { textContent: `${tituloDe(q[0])} (${q[1][1]} de ${q[1][0]} bien)` }))) : null,
          el('div', { class: 'fila' }, el('button', { textContent: que === 'meta' ? 'Repetir los mismos' : 'Empezar otra vez, con los mismos', onclick: () => r(true) }), el('button', { textContent: 'Ver cómo va cada uno', onclick: () => { tab = 'alumnos'; para(); caja.hidden = false; pinta(); r(false); } }), el('button', { textContent: 'Terminar', onclick: () => { para(); r(false); } }))].filter(Boolean)); fin.hidden = false; vivos.otra = (si = true) => r(si);
      }); if (n === corre) vivos.otra = null; if (!otra || n !== corre) return; fin.hidden = true; Q.otra(); fichas.cierra(); fichas.abre(modo);      // cada intento lleva su cuenta
    }
  }
  let ultima = null; const eligeM = {};
  addEventListener('keydown', e => {
    if (jd.hidden) { if (e.key === 'Escape' && !caja.hidden) cierraCaja(); return; } if (e.ctrlKey || e.altKey || e.metaKey) return;
    e.stopImmediatePropagation(); if (e.key === 'Escape') { e.preventDefault(); para(); return; } if (modos.S) { const b = document.activeElement; if (e.target.tagName === 'INPUT' || (e.code === 'Space' && b && b.tagName === 'BUTTON' && jd.contains(b))) b.blur(); if (modos.tecla(e)) e.preventDefault(); return; } if (e.code !== 'Space') return;      // jugando, los atajos del visor (flechas, pasadiapositivas, M…) no hacen nada: cambiarían la escena
    const b = document.activeElement; if (b && b.tagName === 'BUTTON' && !b.disabled && jd.contains(b)) return;      // con un botón elegido con el tabulador, la barra lo pulsa
    e.preventDefault(); if (e.repeat) return; if (J && !J.cerrada) J.cierra(); else if (lee.ya) lee.ya();
  }, true);

  // ---------- la ventana del profesor ----------
  const caja = el('div', { id: 'vSala', class: 'caja', hidden: true }); document.body.append(caja); const cierraCaja = () => { caja.hidden = true; }; let deQuien = null, desde = 0;
  const fila = (t, pc, n, alPulsar) => { const q = el('div', { class: 'linea' }, alPulsar ? el('button', { textContent: t, onclick: alPulsar }) : el('span', { textContent: t }), el('div', { class: 'v' }, el('i', { style: `width:${pc}%` })), el('span', { class: 'n', textContent: `${pc} % de ${n}` })); return q; };
  const deMirada = m => [el('h4', { textContent: `Primera mirada (${m.n} ${m.n === 1 ? 'caso' : 'casos'})` }), ...['Ver la pista', 'Prever qué puede pasar', 'Elegir lo seguro', 'Contestar con margen'].map((t, i) => (m.p[i][1] ? fila(t, Math.round(100 * m.p[i][0] / m.p[i][1]), m.p[i][1]) : null)).filter(Boolean)];      // los cuatro puntos
  function pinta() {
    if (caja.hidden) return; const act = caja.contains(document.activeElement) ? document.activeElement : null, foco = act && (act.id || act.textContent), escrito = act && act.type === 'number' ? act.value : null;
    const boton = (t, f, c = '') => el('button', { textContent: t, onclick: f, class: c }), casilla = (t, k) => el('label', {}, el('input', { type: 'checkbox', checked: T[k], onchange: e => { T[k] = e.target.checked; guardaT(); } }), t);
    const numero = (idn, t, k, min, max) => el('label', {}, t, el('input', { id: idn, type: 'number', min, max, value: T[k], onchange: e => { T[k] = Math.min(max, Math.max(min, Math.round(+e.target.value || 0))); e.target.value = T[k]; guardaT(); } }));
    const tabs = el('div', { class: 'tabs' }, ...[['sala', 'Sala'], ['jugar', 'Jugar'], ['alumnos', 'Alumnos']].map(([k, t]) => boton(t, () => { tab = k; deQuien = null; pinta(); }, tab === k ? 'on' : ''))); const C = [];
    if (tab === 'sala') {
      const cv = el('canvas', { width: 10, height: 10 }); C.push(el('div', { class: 'entra' }, cv, el('div', {}, el('div', { class: 'nota', textContent: 'Leed el código con la cámara' }), el('div', { class: 'cod', textContent: codigo.toUpperCase() }), el('div', { class: 'nota', textContent: estado }), el('div', { class: 'fila' }, boton('Copiar enlace', e => { navigator.clipboard.writeText(enlace()).then(() => { e.target.textContent = 'Copiado'; }).catch(() => { e.target.textContent = 'No se ha podido'; }); }), boton('Código nuevo', () => abre(true))))));
      const g = presentes(); C.push(el('h4', { textContent: g.length ? `${g.length} ${g.length === 1 ? 'alumno dentro' : 'alumnos dentro'}` : 'Aún no ha entrado nadie' }), el('div', { class: 'gente' }, ...g.map(q => el('span', { textContent: q[1].n })))); C.push(el('p', { class: 'nota', textContent: 'Mejor todos en la wifi del aula. También se puede jugar sin móviles: el profesor pulsa la respuesta en la pantalla.' }));
      dibujaQR(cv);
    } else if (tab === 'jugar') {
      const LM = modos.lista(), deModo = (k, t, nota, texto) => { if (!LM[k].length) return []; const s = el('select', { id: 'sM' + k, onchange: e => { eligeM[k] = e.target.value; } }, ...LM[k].map(q => el('option', { value: q[0], textContent: q[1], selected: eligeM[k] === q[0] }))); return [el('h4', { textContent: t }), el('p', { class: 'nota', textContent: nota }), el('div', { class: 'fila' }, s, boton(texto || 'Empezar', () => modos.orden(k, s.value), 'ya'))]; };
      C.push(...deModo('mirada', 'Primera mirada', 'Una escena desde el volante, sin título ni ayudas, que se para de golpe: ¿ves un riesgo?, ¿dónde?, ¿qué puede pasar?, ¿qué haces? A veces no pasa nada. Aquí las escenas sueltas van sin título, para no dar pistas; en tu mando sí sale.'), ...deModo('fallos', 'Aquí hay 5 fallos', 'La clase los busca en la pantalla. La lista solo la ves tú: en el mando del móvil o en la chuleta.'), ...deModo('viaje', 'Antes de un viaje', 'El mismo juego de los 5 fallos, dando la vuelta a un coche parado. Para la vuelta cuando quieras, gira tú y sigue.'), ...deModo('error', '¿Dónde estaba el error?', 'Cada uno pulsa «¡Ahora!» en el último momento en que aún se podía evitar.'), ...deModo('vistas', 'El mismo accidente, visto por todos', 'Una vista detrás de otra, desde los ojos de cada uno.'), ...deModo('cadena', 'Fallos encadenados', 'Un viaje en el que cada decisión se nota en la siguiente.'), ...deModo('limites', '¿A cuánto puedo ir?', 'Sale una vía y un vehículo. Hay que elegir el límite cuando no hay ninguna señal.'), ...deModo('tarjetas', 'Preguntas rápidas', 'Situaciones de todos los días, con tres respuestas: antes de arrancar, luces, pasajeros, moto y patinete…'));
      const hay = !!preg(E.esc.id), hoy = deHoy(), suya = E.esc.propio ? (E.esc.pregunta ? ' (caso propio, sin revisar)' : ' (caso propio, sin revisar; la pregunta se ha hecho sola)') : '';
      C.push(el('h4', { textContent: 'Una pregunta' }), el('p', { class: 'nota', textContent: hay ? 'Sobre la escena que tienes puesta: ' + E.esc.titulo + suya : 'La escena que tienes puesta no tiene pregunta.' }), hay ? boton('Preguntar esta escena', una, 'ya') : null,
        hay && conducible(E.esc.id) ? el('h4', { textContent: 'Conducir esta escena' }) : null, hay && conducible(E.esc.id) ? el('div', { class: 'fila' }, boton('Con las flechas del teclado', () => conducir(null)), ...presentes().map(q => boton(q[1].n, () => conducir(q[1].id)))) : null,
        el('h4', { textContent: 'Llegar vivos: los casos que elijas' }), el('p', { class: 'nota', textContent: hoy.length ? `${casos(hoy.length)} en la lista de hoy. Añade o quita con el + de la lista de escenas.` : 'Añade casos a la lista de hoy con el + de la lista de escenas, y vuelve aquí.' }), el('div', { class: 'fila' }, hoy.length ? boton(hoy.length === 1 ? 'Jugar con ese caso' : `Jugar con los ${hoy.length}`, () => vivos(hoy, 'vivos'), 'ya') : null, boton('Elegir casos', () => { cierraCaja(); $('#bEscena').click(); })),
        el('h4', { textContent: 'Llegar vivos: al azar' }), numero('sN', 'Cuántos casos', 'cuantos', 3, 50), boton('Jugar al azar', () => vivos(eligeAlAzar(juegan(), temaDe, T.cuantos), 'azar'), 'ya'),
        ultima ? el('div', { class: 'fila', style: 'margin-top:10px' }, boton('Repetir la última', () => vivos(ultima.lista, ultima.modo))) : null,
        el('h4', { textContent: 'Cómo se juega' }), numero('sV', 'Vidas', 'vidas', 1, 5), numero('sT', 'Segundos para contestar (0, sin límite)', 'seg', 0, 90), casilla('Verlo desde dentro del coche', 'dentro'), casilla('Uno de cada tres casos lo conduce alguien con su móvil', 'conducen'), casilla('Seguir solo al siguiente caso', 'auto'));
    } else {
      const I = fichas.informe(deQuien, desde), d7 = Date.now() - 7 * 864e5;
      C.push(el('div', { class: 'fila' }, ...[['Todo', 0], ['Últimos 7 días', d7]].map(([t, f]) => boton(t, () => { desde = f; pinta(); }, (desde ? 1 : 0) === (f ? 1 : 0) ? 'on' : ''))));
      if (deQuien) {
        C.push(el('div', { class: 'cab' }, el('h3', { textContent: fichas.nombre(deQuien) }), boton('Volver', () => { deQuien = null; pinta(); })), el('p', { textContent: I.n ? `${I.ok} ${I.ok === 1 ? 'acierto' : 'aciertos'} de ${I.n} (${I.pc} %).` : 'Todavía no ha contestado nada.' }));
        if (I.mirada) C.push(...deMirada(I.mirada)); if (I.repasa.length) C.push(el('h4', { textContent: 'Necesita repasar' }), el('p', { textContent: I.repasa.map(q => q.k).join(', ') + '.' }));
        C.push(el('h4', { textContent: 'Por tema' }), ...I.temas.map(q => fila(q.k, q.pc, q.n))); if (I.dias.length > 1) C.push(el('h4', { textContent: 'Día a día' }), ...I.dias.map(q => fila(q.k.split('-').reverse().join('/'), q.pc, q.n)));
        if (I.pendientes.length) C.push(el('h4', { textContent: 'Casos que aún no acierta' }), ...I.pendientes.slice(0, 12).map(q => boton(q.titulo, () => { v.montaEscena(q.id, 0); })), el('div', { class: 'fila', style: 'margin-top:8px' }, boton('Ponerlos en la lista de hoy', () => { for (const q of I.pendientes) v.clase.pon(q.id, true); tab = 'jugar'; pinta(); })));
        C.push(el('div', { class: 'fila', style: 'margin-top:14px' }, boton('Borrar a este alumno', e => { if (e.target.dataset.s) { fichas.borraAlumno(deQuien); deQuien = null; pinta(); } else { e.target.dataset.s = 1; e.target.textContent = 'Pulsa otra vez para borrarlo'; } })));
      } else {
        const cl = fichas.clase(desde); C.push(el('p', { textContent: I.n ? `La clase acierta el ${I.pc} % (${I.ok} de ${I.n} respuestas).` : 'Aquí saldrá cómo va cada alumno cuando jueguen.' }));
        if (cl.length) C.push(el('h4', { textContent: 'Alumnos, de más a menos ayuda' }), ...cl.map(q => fila(q.nombre, q.pc, q.n, () => { deQuien = q.id; pinta(); })), ...(I.mirada ? deMirada(I.mirada) : []), el('h4', { textContent: 'Temas de la clase' }), ...I.temas.map(q => fila(q.k, q.pc, q.n)), el('h4', { textContent: 'Los casos que más se fallan' }), ...I.falladas.slice(0, 8).map(q => fila(q.titulo, q.pc, q.n, () => v.montaEscena(q.k, 0))));
        if (cl.length) C.push(el('div', { class: 'fila', style: 'margin-top:14px' }, boton('Descargar para Excel', () => { const a = el('a', { href: URL.createObjectURL(new Blob([fichas.csv()], { type: 'text/csv' })), download: 'alumnos.csv' }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }), boton('Borrar todo', e => { if (e.target.dataset.s) { fichas.borraTodo(); pinta(); } else { e.target.dataset.s = 1; e.target.textContent = 'Pulsa otra vez: se borran todos'; } })));
        C.push(el('p', { class: 'nota', textContent: fichas.lleno ? '' : 'Se guarda solo en este ordenador y en este navegador.' }));
      }
    }
    if (fichas.lleno) C.push(el('p', { class: 'nota', style: 'color:#ffb224;opacity:1', textContent: 'Las respuestas no se están guardando: el navegador no tiene sitio o no lo permite. En «Alumnos», descarga las fichas antes de cerrar y borra lo antiguo.' }));
    caja.replaceChildren(el('div', { class: 'cab' }, el('h3', { textContent: 'La clase juega' }), el('button', { textContent: '✕', title: 'Cerrar', 'aria-label': 'Cerrar', onclick: cierraCaja })), tabs, ...C.filter(Boolean)); if (foco) { const f = (act.id && document.getElementById(act.id)) || [...caja.querySelectorAll('button')].find(b => b.textContent === foco); if (f) { if (escrito != null) f.value = escrito; f.focus({ preventScroll: true }); } }
  }
  async function dibujaQR(cv) { try { await cargaGuion(QR_URL, QR_SRI); const q = window.qrcode(0, 'M'); q.addData(enlace()); q.make(); const n = q.getModuleCount(), m = 3; cv.width = cv.height = n + 2 * m; const x = cv.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, cv.width, cv.height); x.fillStyle = '#000'; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (q.isDark(i, j)) x.fillRect(j + m, i + m, 1, 1); } catch (e) { console.warn('Sala: no se pudo dibujar el QR', e); } }
  if (T.cuantos == null) T.cuantos = 15;
  window.__sala = { get codigo() { return codigo; }, get J() { return J; }, aula, fichas, vivos, una, conducir, conducible, para, T, abre, enlace, juegan, aAlumno, manda, presentes, get corre() { return corre; } };
  // Lo que pide el mando del profesor
  function orden(q) {
    const libre = jd.hidden; if (q !== 'salir' && !sala) abre();
    if (q === 'salir') { if (!libre) para(); cierraCaja(); } else if (q === 'abre') { if (libre) { tab = 'sala'; caja.hidden = false; pinta(); } }
    else if (q === 'sigue') { if (J && !J.cerrada) J.cierra(); else if (lee.ya) lee.ya(); else if (!fin.hidden && vivos.otra) vivos.otra(); }
    else if (!libre) return; else if (q === 'una') una(); else if (q === 'conduce') { const g = presentes(); conducir(g.length ? g[Math.floor(Math.random() * g.length)][1].id : null); }
    else if (q === 'azar') vivos(eligeAlAzar(juegan(), temaDe, T.cuantos), 'azar'); else if (q === 'hoy') { const l = deHoy(); if (l.length) vivos(l, 'vivos'); else { tab = 'jugar'; caja.hidden = false; pinta(); } }
  }
  return { orden, modos, alterna() { caja.hidden = !caja.hidden; if (!caja.hidden) { abre(); pinta(); } }, abreCaja() { caja.hidden = false; abre(); pinta(); },
    abreViaje() { tab = 'jugar'; caja.hidden = false; abre(); pinta(); const s = document.querySelector('#sMviaje'); if (s) s.scrollIntoView({ block: 'center' }); } };      // desde el Taller
}

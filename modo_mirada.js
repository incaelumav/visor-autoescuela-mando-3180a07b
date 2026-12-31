// modo_mirada.js — «Primera mirada»: la escena se ve desde el asiento, sin título ni textos ni marcas, y se para de golpe cuando la pista ya está a la vista y aún hay tiempo.
// Se contesta: ¿ves un riesgo?, ¿dónde está? (tocando la imagen), ¿qué puede pasar?, ¿qué haces? Después se descubre: un círculo en la pista, cómo acaba si no se ve, y bien hecho, con todo.
// Contestan los móviles (alumno.js) o el profesor en la pantalla o en su mando. Nada de lo que delata la respuesta sale por el canal de los alumnos antes de cerrar cada paso.
// De cada diez, unas tres son ocasiones en las que no pasa nada y lo correcto es seguir. Las cuentas, en cuentas_mirada.js; las escenas, en datos_mirada.js y en esc.mirada.
import { miradaDe, tranquila, eligeRonda, puntos, bienHecho, guarda, acierta, holgura, desde, un, mayus, TRANQUILO, PUNTOS } from './cuentas_mirada.js?v=af1db97ff3';
import { MIRADAS, TRANQUILAS, NO_VALEN } from './datos_mirada.js?v=af1db97ff3';
import { PREGUNTAS } from './preguntas.js?v=af1db97ff3';
import { rects } from './sim.js?v=af1db97ff3';
import { baraja } from './juego.js?v=af1db97ff3';
const LETRA = 'ABC', PASOS = ['riesgo', 'donde', 'conf', 'hace'], CUANTO = { riesgo: 0.5, donde: 0.75, conf: 1, hace: 1 }, PREG = { riesgo: '¿Ves un riesgo?', donde: '¿Dónde está? Tocad en la imagen', conf: '¿Qué puede pasar?', hace: '¿Qué haces?' };
const ESTILO = `
#iTapa { position: absolute; inset: 0; background: #0b0f14; display: grid; place-content: center; text-align: center; gap: .3em; transition: opacity .45s; font-size: clamp(20px, 2vw, 38px); color: #c3ccd5; } #iTapa strong { font-size: 2.5em; line-height: 1.1; color: #fff; }
#iFoto { position: absolute; inset: 0; width: 100%; height: 100%; } #iFoto.toca { pointer-events: auto; cursor: crosshair; } #iSobre { position: absolute; inset: 0; } #iSobre .aro { position: absolute; border: clamp(5px, .5vw, 10px) solid #ffb224; border-radius: 50%; box-shadow: 0 0 0 200vmax rgba(8,11,15,.42), 0 0 22px rgba(0,0,0,.6); animation: iAro .5s ease-out; } @keyframes iAro { from { transform: scale(2.4); opacity: 0; } }
#iSobre .dedo { position: absolute; width: clamp(18px, 1.7vw, 32px); height: clamp(18px, 1.7vw, 32px); margin: calc(clamp(18px, 1.7vw, 32px) / -2); border-radius: 50%; background: rgba(111,176,255,.85); border: 3px solid #fff; } #iSobre .dedo.si { background: #3fc06f; } #iSobre .dedo.no { background: #e2574c; }
#iPreg { position: absolute; left: 50%; bottom: 2.4vh; transform: translateX(-50%); width: min(1240px, 95vw); padding: 1.5vh 24px 1.7vh; border-radius: 18px; background: rgba(12,16,21,.92); pointer-events: auto; } #iPreg h2 { margin: 0 0 1.1vh; font-size: clamp(26px, 2.9vw, 54px); line-height: 1.12; text-wrap: balance; } #iPreg.corta { width: max-content; max-width: 95vw; }
#iPreg .ops { display: grid; grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); gap: 12px; } #iPreg .ops button { display: grid; grid-template-columns: auto 1fr auto; gap: 13px; align-items: center; text-align: left; padding: 10px 15px; border-radius: 13px; border: 2px solid rgba(255,255,255,.18); background: #1b232c; color: #fff; font: 600 clamp(20px, 1.75vw, 33px)/1.18 "Segoe UI", system-ui, sans-serif; cursor: pointer; } #iPreg .ops button:disabled { opacity: 1; } #iPreg .ops i { font-style: normal; width: 1.8em; height: 1.8em; display: grid; place-items: center; border-radius: 9px; background: #6fb0ff; color: #0c1420; } #iPreg .ops .gana { border-color: #ffb224; background: #3a2c10; }
#iPreg .pie { display: flex; justify-content: space-between; align-items: center; gap: 14px; margin-top: 1.1vh; font-size: clamp(16px, 1.2vw, 22px); color: #c3ccd5; } #iPreg .pie div { display: flex; gap: 10px; } #iBarra { height: 7px; border-radius: 4px; background: rgba(255,255,255,.14); overflow: hidden; margin-bottom: 1.1vh; } #iBarra div { height: 100%; background: #ffb224; transform-origin: left; } #iBarra.fin { background: #e2574c; }
#iFin { position: absolute; inset: 0; display: grid; place-content: center; gap: 2.4vh; background: rgba(8,11,15,.93); pointer-events: auto; font-size: clamp(20px, 2vw, 38px); } #iFin h1 { margin: 0; font-size: 2.3em; line-height: 1.05; text-align: center; } #iFin .l { display: grid; grid-template-columns: max-content minmax(260px, 34vw) max-content; gap: .55em 1em; align-items: center; } #iFin .l > span { font-weight: 600; } #iFin .v { height: .8em; border-radius: .4em; background: rgba(255,255,255,.14); overflow: hidden; } #iFin .v i { display: block; height: 100%; background: #3fc06f; } #iFin .fila { display: flex; gap: 12px; justify-content: center; } #iFin p { margin: 0 auto; max-width: 24em; text-align: center; color: #c9d2da; }
:is(#iTapa, #iFoto, #iSobre, #iPreg, #iFin)[hidden] { display: none; }`;
// Dónde sale en la imagen, ahora mismo, lo que diga «donde»: un vehículo o persona (su número), o un sitio: [x, y], { x, y } o { u, der }. → { c: [x0, y0, x1, y1] en partes de la imagen, espejo } o null
export function cajaEnPantalla(v, donde, t) {
  const E = v.E, W = innerWidth, H = innerHeight, sim = E.sim, P = new v.THREE.Vector3(); v.cam.updateMatrixWorld(); let pts = [], a = null;
  if (typeof donde === 'string') { a = sim.actores.find(q => q.d.id === donde); if (!a || !v.veh[donde]) return null; const e = v.estado(sim, a, t), y = v.veh[donde].v.grupo.position.y, T = a.T, alto = T.alto ? 2.9 : T.L > 3 ? 1.5 : T.L > 1.2 ? 1.65 : 1.75; for (const R of rects(a.d.tipo, e)) for (const i of [-1, 1]) for (const j of [-1, 1]) for (const h of [0.05, alto]) pts.push([R.x + Math.cos(R.h) * i * R.L / 2 - Math.sin(R.h) * j * R.W / 2, y + h, -(R.y + Math.sin(R.h) * i * R.L / 2 + Math.cos(R.h) * j * R.W / 2)]); }
  else if (donde && typeof donde === 'object') { let x, y; if (Array.isArray(donde)) [x, y] = donde; else if (Number.isFinite(donde.x)) ({ x, y } = donde); else if (Number.isFinite(donde.u) && sim.g.xy) [x, y] = sim.g.xy(donde.u, -(donde.der || 0)); if (!Number.isFinite(x) || !Number.isFinite(y)) return null; const z = sim.g.altura ? sim.g.altura(x, y) || 0 : 0, r = donde.r || 0.9; for (const i of [-r, r]) for (const j of [-r, r]) for (const h of [donde.de ?? 0.1, donde.alto || 1.7]) pts.push([x + i, z + h, -(y + j)]); }
  if (!pts.length) return null; let x0 = 9, y0 = 9, x1 = -9, y1 = -9, n = 0; for (const p of pts) { P.set(...p).project(v.cam); if (P.z > 1 || P.z < -1) continue; n++; const x = (P.x + 1) / 2, y = (1 - P.y) / 2; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  if (n >= pts.length / 2) { const cx = (Math.max(0, x0) + Math.min(1, x1)) / 2, visto = (Math.min(1, x1) - Math.max(0, x0)) / Math.max(1e-6, x1 - x0); if (visto > 0.4 && cx > 0.015 && cx < 0.985 && y1 > 0 && y0 < 1) return { c: [Math.max(0, x0), Math.max(0, y0), Math.min(1, x1), Math.min(1, y1)] }; }
  const m = pts.reduce((q, p) => q.map((k, i) => k + p[i] / pts.length), [0, 0, 0]); for (const s of v.retrov && v.retrov.S || []) if (s.caja && s.n && v.retrov.enEspejo(...m, s.n)) return { c: [s.caja[0] / W, s.caja[1] / H, (s.caja[0] + s.caja[2]) / W, (s.caja[1] + s.caja[3]) / H], espejo: s.n };
  return null;
}

export function creaMirada(K) {
  const { v, el, espera, boton, capa } = K, E = v.E; document.head.append(el('style', { textContent: ESTILO }));
  const foto = el('canvas', { id: 'iFoto', hidden: true }), sobre = el('div', { id: 'iSobre', hidden: true }), preg = el('div', { id: 'iPreg', hidden: true }), tapa = el('div', { id: 'iTapa', hidden: true }), fin = el('div', { id: 'iFin', hidden: true }); capa.prepend(foto, sobre); capa.append(preg, tapa, fin);
  const ESC = id => v.ESCENAS.find(e => e.id === id), preguntaDe = id => { const e = ESC(id); return e && e.propio ? null : PREGUNTAS[id]; }, pide = (q, f) => { const t0 = performance.now(); return new Promise(r => { const i = setInterval(() => { if (q() || performance.now() - t0 > f * 1000) { clearInterval(i); r(); } }, 40); }); };
  const vale = e => !!(e && !e.propio && preguntaDe(e.id) && !NO_VALEN.includes(e.id) && (e.mirada ? Number.isFinite(e.mirada.t) : MIRADAS[e.id])), esNada = e => !!(e.mirada && (e.mirada.nada || /^(nada|ninguno|ningún|no pasa nada|no hay)\b/i.test((e.mirada.conflicto || '').trim())));
  let S = null, k = 0; const viva = n => n === K.corre(), lineas = () => S && S.F;
  const barra = (...h) => { K.barra.replaceChildren(...h.filter(Boolean)); K.barra.hidden = !h.length; };

  // ---------- qué escenas ----------
  const nombres = () => Object.fromEntries(v.GRUPOS.map(g => [g.id, g.nombre])), temaDe = id => v.grupoDe(ESC(id));
  const hayRiesgo = g => v.ESCENAS.filter(e => vale(e) && !esNada(e) && (!g || v.grupoDe(e) === g)).map(e => e.id), hayNada = g => [...v.ESCENAS.filter(e => vale(e) && esNada(e) && (!g || v.grupoDe(e) === g)).map(e => e.id), ...Object.keys(TRANQUILAS).filter(id => ESC(id) && preguntaDe(id) && (!g || v.grupoDe(ESC(id)) === g)).map(id => 'z:' + id)];
  // En la pantalla las escenas sueltas salen con su tema y un número, sin título: el título delataría lo que va a pasar. En el mando del profesor va debajo.
  function lista() {
    const G = nombres(), por = {}, L = [], sueltas = []; for (const id of [...hayRiesgo(), ...hayNada()]) { const z = id.startsWith('z:'), e = ESC(z ? id.slice(2) : id); (por[v.grupoDe(e)] ??= []).push([id, e, z]); }
    L.push(['azar', '10 al azar, de todos los temas', 'Unas tres son para seguir sin frenar']); if (vale(E.esc)) L.push(['esta', 'La que está puesta', E.esc.titulo]);
    for (const g of v.GRUPOS) { const l = por[g.id]; if (!l) continue; const c = l.filter(q => !q[2]).length; if (c > 1) L.push(['g:' + g.id, `${G[g.id]}: ${c >= 7 ? '10 seguidas' : 'todas'}`, `${c} casos y alguno en el que no pasa nada`]); l.sort((a, b) => a[1].id < b[1].id ? -1 : 1).forEach(([id, e, z], i) => sueltas.push([id, `${G[g.id]}, caso ${i + 1}`, z ? `Para seguir sin frenar (${e.id})` : `${e.id}: ${e.titulo}`])); }
    return [...L, ...sueltas];
  }
  function ronda(x) {
    const suelta = id => [{ id: id.replace(/^z:/, ''), sola: id.startsWith('z:') }]; if (x === 'esta') return vale(E.esc) ? suelta(E.esc.id) : []; if (x && x !== 'azar' && !x.startsWith('g:')) { const id = x.replace(/^z:/, ''); return ESC(id) && (x.startsWith('z:') ? TRANQUILAS[id] != null : vale(ESC(id))) ? suelta(x) : []; }
    const g = x && x.startsWith('g:') ? x.slice(2) : null, con = hayRiesgo(g), n = g ? Math.min(10, Math.max(2, Math.ceil(con.length / 0.7))) : 10; let sin = hayNada(g); if (g && sin.length < 3) sin = [...sin, ...baraja(hayNada().filter(q => !sin.includes(q))).slice(0, 3 - sin.length)];      // si el tema no tiene ratos tranquilos, se traen de otros
    const R = eligeRonda({ conRiesgo: con, sinRiesgo: sin, n, temaDe: id => temaDe(id.replace(/^z:/, '')) }); return R.map(q => suelta(q.id)[0]);
  }

  // ---------- los móviles ----------
  const espe = (titulo, texto = 'Mira la pantalla.') => ({ t: 'espera', titulo, texto }), hayMoviles = () => K.presentes().length > 0;
  const partes = () => { const L = [], d = S.F.chica || ''; for (let i = 0; i < d.length; i += 3000) L.push(d.slice(i, i + 3000)); return L; };      // por el canal no caben mensajes grandes: la imagen va en trozos
  const mandaFoto = id => { partes().forEach((d, j, l) => K.aAlumno(id, { t: 'foto', k: S.F.k, j, n: l.length, d })); };
  function msg(id) {
    if (!S) return null; const F = S.F; if (!F || !F.paso) return S.ult || espe('Primera mirada'); const r = F.R.get(id), p = F.paso; if (!responde(r, p)) return espe('Has dicho que no ves riesgo', 'Los demás están buscando dónde. Ahora vuelves a contestar.');
    const m = { t: 'mirada', k: F.k, paso: p, i: S.i + 1, total: S.ronda.length, seg: F.seg ? Math.max(1, Math.round(F.queda)) : 0 }; if (p === 'conf') m.op = F.conf.map(q => q.t); if (p === 'hace') { m.p = F.pHace; m.op = F.hace.map(q => q.t); }
    if (r) m.mia = p === 'riesgo' ? r.riesgo : p === 'donde' ? r.xy : r[p]; return m;
  }
  const responde = (r, p) => !((p === 'donde' || p === 'conf') && r && r.riesgo === false);      // quien ha dicho que no ve riesgo no contesta dónde está
  const nueva = () => ({ entra: PASOS.indexOf(S.F.paso || 'riesgo'), riesgo: null, xy: null, dio: null, conf: null, hace: null, tarde: false }), ficha = id => { const R = S.F.R; if (!R.has(id)) R.set(id, nueva()); return R.get(id); }, contesta = (r, p) => (p === 'donde' ? r.xy : r[p]) != null;
  function pon(r, p, m) { if (p === 'riesgo') { if (m.o !== 0 && m.o !== 1) return false; r.riesgo = m.o === 1; } else if (p === 'donde') { if (!Number.isFinite(m.x) || !Number.isFinite(m.y)) return false; r.xy = [m.x, m.y].map(q => Math.max(0, Math.min(1, q))); r.dio = acierta(...r.xy, S.F.zona); } else { if (!Number.isInteger(m.o) || m.o < 0 || m.o >= S.F[p].length) return false; r[p] = m.o; } return true; }
  function recibe(id, m) { const F = S && S.F; if (m.t !== 'mirada' || !F || !F.paso || m.k !== F.k || m.paso !== F.paso) return; const r = ficha(id); if (responde(r, F.paso) && pon(r, F.paso, m)) F.cuenta(); }

  // ---------- un paso ----------
  // Se cierra solo cuando han contestado todos los móviles o se les acaba el tiempo. El profesor puede contestar por la clase, pasar al siguiente, saltárselo o descubrirlo ya.
  async function paso(n, p) {
    const F = S.F, i = PASOS.indexOf(p); F.paso = p; F.seg = K.seg() ? Math.max(6, Math.round(K.seg() * CUANTO[p])) : 0; F.queda = F.seg; const C = F.clase; let cierra, sale = false; const cerrado = new Promise(r => { cierra = q => { if (!sale) { sale = true; r(q); } }; });
    const linea = el('div'), mide = el('div', { id: 'iBarra', hidden: !F.seg }, linea), cuantos = el('span'), ops = el('div', { class: 'ops' }), L = p === 'riesgo' ? ['Sí, veo un riesgo', 'No, puedo seguir'] : p === 'donde' ? [] : F[p].map(q => q.t);
    const toca = x => { if (sale) return; pon(C, p, p === 'riesgo' ? { o: x ? 0 : 1 } : { o: x }); F.mano = true; [...ops.children].forEach((b, j) => b.classList.toggle('gana', j === x)); setTimeout(() => cierra('mano'), 450); }; F.toca = toca;
    L.forEach((t, x) => ops.append(el('button', { onclick: () => toca(x) }, el('i', { textContent: p === 'riesgo' ? (x ? '✕' : '!') : LETRA[x] }), el('span', { textContent: t }))));
    preg.className = p === 'donde' || p === 'riesgo' ? 'corta' : ''; preg.replaceChildren(...[mide, el('h2', { textContent: p === 'hace' ? F.pHace : PREG[p] }), L.length ? ops : null, el('div', { class: 'pie' }, cuantos, el('div', {}, hayMoviles() ? boton('Cerrar respuestas', () => cierra('cierra'), 'mBot') : null, boton('Saltar este paso', () => cierra('salta'), 'mBot'), boton('Descubrir ya', () => cierra('descubre'), 'mBot')))].filter(Boolean)); preg.hidden = false;
    foto.classList.toggle('toca', p === 'donde'); foto.onclick = p !== 'donde' ? null : e => { if (sale) return; const b = foto.getBoundingClientRect(); pon(C, p, { x: (e.clientX - b.left) / b.width, y: (e.clientY - b.top) / b.height }); F.mano = true; dedos([C], false); setTimeout(() => cierra('mano'), 450); }; F.dioMano = si => { if (sale || p !== 'donde') return; C.dio = si; C.xy = null; F.mano = true; cierra('mano'); };
    const van = () => K.presentes().map(q => q[1].id).filter(id => responde(F.R.get(id), p)), ya = () => van().filter(id => F.R.has(id) && contesta(F.R.get(id), p)).length;
    F.cuenta = () => { const g = van().length; cuantos.textContent = g ? `${ya()} de ${g} han contestado` : hayMoviles() ? 'Nadie ve riesgo' : p === 'donde' ? 'Señaladlo y el profesor lo toca' : 'Sin móviles: pulsa lo que diga la clase'; K.avisaMando(); if (g && ya() === g) setTimeout(() => { if (!sale && ya() === van().length) cierra('todos'); }, 700); }; F.cierra = cierra;
    for (const [, a] of K.presentes()) { ficha(a.id); K.aAlumno(a.id, msg(a.id)); } F.cuenta(); K.salta = q => { if (q > 0) cierra('cierra'); }; const t0 = performance.now(); let ant = t0, tope = false;
    const rel = setInterval(() => { const h = performance.now(), d = (h - ant) / 1000; ant = h; if (!viva(n)) return cierra('fuera'); if (!F.seg || tope) return; F.queda -= d; linea.style.transform = `scaleX(${Math.max(0, F.queda / F.seg)})`; if (F.queda <= 0) { tope = true; mide.classList.add('fin'); if (hayMoviles()) cierra('tiempo'); else { F.pasado = true; cuantos.textContent = 'Se acabó el tiempo. Podéis contestar igual.'; } } }, 80);
    const que = await cerrado; clearInterval(rel); if (!viva(n)) return 'fuera'; K.salta = null; foto.onclick = F.toca = F.dioMano = null; foto.classList.remove('toca');
    if (que === 'salta' || que === 'descubre') { if (que === 'descubre' && [C, ...F.R.values()].some(r => contesta(r, p))) F.pasos[p] = true; } else { F.pasos[p] = true; if (que === 'tiempo') for (const id of van()) { const r = ficha(id); if (!contesta(r, p)) r.tarde = true; } if (F.pasado && F.mano) C.tarde = true; }
    F.paso = null; F.i = i; for (const [, a] of K.presentes()) K.aAlumno(a.id, espe('Apuntado')); return que;
  }
  const dedos = (L, dice) => { sobre.querySelectorAll('.dedo').forEach(q => q.remove()); for (const r of L) if (r.xy) sobre.append(el('div', { class: 'dedo' + (dice ? (r.dio ? ' si' : ' no') : ''), style: `left:${r.xy[0] * 100}%;top:${r.xy[1] * 100}%` })); sobre.hidden = false; };

  // ---------- un caso ----------
  async function caso(n, q) {
    const esc = ESC(q.id), P = preguntaDe(q.id), f = q.sola ? tranquila(esc, P) : miradaDe(esc, P); if (!f) return 'no'; const nada = f.nada, T0 = Math.max(0, f.t - (nada ? 5 : 6)); k = Date.now() % 1e9 + S.i;
    const F = S.F = { k, f, esc, R: new Map(), pasos: {}, clase: { entra: 0, riesgo: null, xy: null, dio: null, conf: null, hace: null, tarde: false }, paso: null, mano: false }; S.fase = 'pasada'; S.ult = espe('Primera mirada', 'Mira la pantalla: se va a parar de golpe.'); K.todos(S.ult);
    tapa.replaceChildren(el('strong', { textContent: S.ronda.length > 1 ? `${S.i + 1} de ${S.ronda.length}` : 'Primera mirada' }), 'Vas al volante. Mira como si condujeras.'); tapa.style.opacity = 1; tapa.hidden = false; K.cabeza(); K.calla(); barra(); foto.hidden = sobre.hidden = preg.hidden = true; sobre.replaceChildren(); K.avisaMando();
    K.pon(f.id, f.va, { limpia: true }); E.t = f.t; v.ponModo('dentro', true, true); v.ponMirar('F'); const lista0 = performance.now(); await K.listoVisor(); if (!viva(n)) return;
    // la pista tiene que caber en la imagen: si queda a un lado, la cabeza va algo girada desde el principio
    let c = null; if (f.donde != null) { v.pinta(); c = cajaEnPantalla(v, f.donde, f.t); if (!c && typeof f.donde === 'string') { const s = E.sim, A = id => v.estado(s, s.actores.find(a => a.d.id === id), f.t), z = s.actores.some(a => a.d.id === f.donde) && desde(A(E.esc.yo), A(f.donde)); if (z && Math.abs(z.ang) < 115) { F.yaw = z.ang * 0.72; E.mirar = ''; E.yaw = E.yawV = F.yaw; v.pinta(); c = cajaEnPantalla(v, f.donde, f.t); } } if (!c && !nada) return 'no'; }
    E.t = T0; v.pinta(); await espera(Math.max(0.35, 1.3 - (performance.now() - lista0) / 1000)); if (!viva(n)) return; tapa.style.opacity = 0; await espera(0.45); if (!viva(n)) return; tapa.hidden = true;
    if (!await K.rueda(n, f.t)) return; E.t = f.t; if (F.yaw != null) { E.yaw = E.yawV = F.yaw; }
    // de golpe: la imagen de este instante se queda puesta
    v.pinta(); const s = v.renderer.domElement; foto.width = s.width; foto.height = s.height; foto.getContext('2d').drawImage(s, 0, 0); foto.style.transition = 'none'; foto.style.opacity = 1; foto.hidden = false; if (f.donde != null) c = cajaEnPantalla(v, f.donde, f.t) || c; F.caja = c; F.zona = c && !nada ? holgura(c.c) : null;
    { const w = 480, h = Math.round(w * innerHeight / innerWidth), m = el('canvas', { width: w, height: Math.min(h, 640) }); m.getContext('2d').drawImage(s, 0, 0, w, m.height); F.chica = m.toDataURL('image/jpeg', 0.5); }
    F.conf = baraja(f.conf.map((t, j) => ({ t, bien: !nada && j === 0 }))); const iB = f.i, O = q.sola ? TRANQUILO.map((t, j) => ({ t, bien: j === 0, va: null })) : P.op.map((o, j) => ({ t: o[0], va: o[1], bien: P.buena != null ? j === P.buena : o[1] === iB })); F.hace = baraja(O); F.pHace = q.sola ? PREG.hace : P.p; F.porque = q.sola ? 'No venía nadie y había sitio de sobra. Frenar sin motivo sorprende a quien va detrás.' : P.porque;
    if (!viva(n)) return; S.fase = 'paso'; for (const [, a] of K.presentes()) mandaFoto(a.id);
    let ya = ''; for (const p of PASOS) { if ((p === 'donde' || p === 'conf') && F.pasos.riesgo && !([F.clase, ...F.R.values()].some(r => r.riesgo === true) || [F.clase, ...F.R.values()].every(r => r.riesgo == null))) continue; if (p === 'conf' && f.conf.length < 2) continue; ya = await paso(n, p); if (!viva(n)) return; if (ya === 'descubre') break; }
    preg.hidden = true; notas(); await descubre(n); if (!viva(n)) return; await sigue(n); return 'ok';
  }
  // Los puntos de cada uno, a su ficha y a su móvil
  function notas() {
    const F = S.F, f = F.f, B = { nada: f.nada, conf: F.conf.findIndex(q => q.bien), hace: F.hace.findIndex(q => q.bien) }, de = r => puntos(r, { ...B, pasos: Object.fromEntries(PASOS.filter((p, i) => F.pasos[p] && i >= r.entra).map(p => [p, true])) }); F.B = B;
    for (const [, a] of K.presentes()) { const r = F.R.get(a.id); if (!r) continue; const q = de(r); if (!q.de) continue; r.q = q; K.apunta(a.id, f.id, guarda(q.p), bienHecho(q), 0); const o = S.suma.get(a.id) || PUNTOS.map(() => [0, 0]); q.p.forEach((x, i) => { if (x != null) { o[i][0] += x; o[i][1]++; } }); S.suma.set(a.id, o); }
    const L = [...F.R.values()].filter(r => r.q); F.total = L.length ? null : de(F.clase); for (const q of L.length ? L.map(r => r.q) : [F.total]) q.p.forEach((x, i) => { if (x != null) { S.clase[i][0] += x; S.clase[i][1]++; } });
  }
  const cuenta = (r, p) => (r ? r.p[p] : null);
  async function descubre(n) {
    const F = S.F, f = F.f, c = F.caja, casi = [F.clase, ...F.R.values()]; S.fase = 'descubre'; sobre.replaceChildren(); if (c) { const [x0, y0, x1, y1] = c.c, cx = (x0 + x1) / 2 * 100, cy = (y0 + y1) / 2 * 100, w = Math.max(9, (x1 - x0) * 100 * 1.35 + 2), h = Math.max(13, (y1 - y0) * 100 * 1.35 + 3); sobre.append(el('div', { class: 'aro', style: `left:${cx - w / 2}%;top:${cy - h / 2}%;width:${w}%;height:${h}%` })); } dedos(casi, !f.nada); sobre.hidden = false;
    const L = [...F.R.values()].filter(r => r.q), vieron = L.filter(r => cuenta(r.q, 0) === 1).length, quien = L.length ? `${vieron} de ${L.length} ${f.nada ? 'han acertado' : 'la han visto'}. ` : '';
    K.tarjeta(f.nada ? 'Aquí no pasaba nada' : mayus(f.pista), { num: f.nada ? 'Se puede seguir' : 'La pista', txt: quien + (f.nada ? (f.pista ? `${mayus(f.pista)}: hay que mirarlo, pero no hace falta frenar.` : F.porque) : `${mayus(f.conf[0].replace(/\.$/, ''))}.`), bien: f.nada });
    for (const [, a] of K.presentes()) { const r = F.R.get(a.id); if (r && r.q) K.aAlumno(a.id, { t: 'miradaRes', k: F.k, p: r.q.p, pista: f.nada ? 'No pasaba nada: se podía seguir.' : 'La pista: ' + mayus(f.pista) + '.' }); }
    barra(boton('Ver cómo sigue ›', () => K.salta && K.salta(1), 'ya')); K.avisaMando(); await K.aguanta(n, K.auto() ? 6 : 1e6);
  }

  // ---------- cómo sigue ----------
  const camara = c => { S.cam = c; if (c === 'dentro') { v.ponModo('dentro', true); v.ponMirar('F'); } else if (c === 'arriba') v.ponModo('planta', true, true); else { v.ponLado('T', true); E.autoSeguir = true; } K.avisaMando(); };
  function pintaBarra() { const f = S.F.f, ver = q => () => { S.toca = true; S.pide = { ver: q }; S.corta = true; if (K.salta) K.salta(1); }, cam = q => () => { S.toca = true; camara(q); pintaBarra(); };
    barra(f.m >= 0 ? boton(f.nada ? 'Frenando sin motivo' : 'Si no se ve', ver('mala'), S.viendo === 'mala' ? 'on' : '') : null, boton('Bien hecho', ver('buena'), S.viendo === 'buena' ? 'on' : ''), el('i', { class: 'sep' }), boton('Dentro', cam('dentro'), S.cam === 'dentro' ? 'on' : ''), boton('Fuera', cam('fuera'), S.cam === 'fuera' ? 'on' : ''), boton('Arriba', cam('arriba'), S.cam === 'arriba' ? 'on' : ''), el('i', { class: 'sep' }), boton(S.i + 1 < S.ronda.length ? 'Siguiente ›' : 'Terminar ›', () => { S.pide = null; S.basta = true; S.corta = true; if (K.salta) K.salta(1); }, 'ya')); }
  // Una versión, con sus textos. La cámara no la mueve el cambio de versión: solo quien la lleva
  async function ver(n, cual, { desdeDentro = false } = {}) {
    const F = S.F, f = F.f, esc = F.esc, bien = cual === 'buena', gana = F.hace[F.clase.hace ?? masVotada()], iv = bien ? f.i : gana && gana.va != null && !gana.bien && esc.variantes[gana.va] && !esc.variantes[gana.va].ok ? gana.va : f.m; S.fase = 'ves'; S.viendo = cual; S.corta = false; pintaBarra(); K.avisaMando();
    const antes = E.sim, mismo = E.iVar === iv && E.t === f.t, yo = esc.yo, A = s => v.estado(s, s.actores.find(a => a.d.id === yo), f.t), pa = A(antes); if (!desdeDentro) K.congela(); K.pon(f.id, iv, { zonas: true }); if (S.cam === 'dentro') for (const a of E.sim.actores) v.D(a.d.id).nombre = false;
    const g = K.golpe(), pb = A(E.sim), igual = Math.hypot(pa.x - pb.x, pa.y - pb.y) < 1.2, u = E.sim.eventos.filter(q => q.id === (esc.quienMal || yo)).at(-1), malo = g ?? (u ? u.t : f.t + 4);
    E.t = desdeDentro && (mismo || igual) ? f.t : bien ? Math.max(0, f.t - 2) : igual ? Math.max(0, f.t - 1) : Math.max(0, Math.min(malo - 4.5, f.t), malo - 10); if (F.yaw != null && S.cam === 'dentro') { E.mirar = ''; E.yaw = F.yaw; } await K.listoVisor(); if (!viva(n)) return false;
    if (desdeDentro) { sobre.hidden = true; foto.style.transition = 'opacity .7s'; foto.style.opacity = 0; setTimeout(() => { foto.hidden = true; }, 700); } else await K.descongela(); if (!viva(n)) return false;
    const l = E.rotulos.map(q => q.t).filter(q => q > E.t && q < E.t + 13), acaba = f.sola ? Math.min(E.sim.dur, f.t + 5.5) : bien || g == null ? Math.min(E.sim.dur, Math.max(E.t + 5, (l.at(-1) || 0) + 2.2, bien ? 0 : malo + 1.5)) : Math.min(E.sim.dur, g + 2.2), num = bien ? 'Bien hecho' : f.nada ? 'Frenando sin motivo' : 'Si no se ve a tiempo'; let ult = null;
    S.tic = () => { let r = null; for (const x of E.rotulos) if (x.t <= E.t + 1e-6) r = x; const t = f.sola ? 'Nadie delante, nadie que se cruce y sitio de sobra: se sigue igual.' : r && r.txt; if (t && t !== ult) { ult = t; K.tarjeta('', { num, txt: t, bien }); } }; S.tic();
    if (!await K.rueda(n, acaba, acaba - E.t > 13 ? 1.6 : 1, () => S.corta)) return false; S.tic = null; return true;
  }
  const masVotada = () => { const c = S.F.hace.map((_, j) => [...S.F.R.values()].filter(r => r.hace === j).length), m = Math.max(...c); return m ? c.indexOf(m) : -1; };
  async function sigue(n) {
    const F = S.F, f = F.f; S.cam = 'dentro'; S.toca = S.basta = false; S.pide = null; S.ult = espe('Mira la pantalla', 'Así sigue la escena.'); let primera = true;
    const L = f.m >= 0 && !(f.nada && acertoAccion()) ? ['mala', 'buena'] : ['buena'];
    for (let j = 0; j < L.length || S.pide || S.toca;) {
      const q = S.pide ? S.pide.ver : L[j++]; S.pide = null; if (!q) break; if (q === 'buena' && !S.toca && !primera) { camara('fuera'); }      // la buena, desde fuera, si el profesor no ha elegido otra vista
      if (!await ver(n, q, { desdeDentro: primera })) return; primera = false; if (S.basta) break; if (S.pide) continue;
      if (j >= L.length || S.toca) { if (q === 'buena' && F.porque && !f.sola) K.tarjeta('', { num: 'Lo que hay que quedarse', txt: F.porque, bien: true }); await K.aguanta(n, K.auto() && !S.toca ? 5.5 : 1e6); } else await K.aguanta(n, 2); if (!viva(n)) return; if (S.basta || (!S.pide && (j >= L.length || S.toca))) break;
    } S.tic = null; K.calla();
  }
  const acertoAccion = () => { const F = S.F, j = F.clase.hace ?? masVotada(); return j >= 0 && F.hace[j] && F.hace[j].bien; };

  // ---------- la tanda ----------
  async function empieza(x) {
    const R = ronda(x || 'azar'); if (!R.length) return; const n = K.empieza({ modo: 'mirada' }); S = Object.assign(K.S, { modo: 'mirada', x, ronda: R, i: 0, F: null, fase: 'pasada', suma: new Map(), clase: PUNTOS.map(() => [0, 0]), ult: null, tic: null, recibe, alumno: id => { const m = msg(id); if (S && S.F && S.F.paso) queueMicrotask(() => { if (S && S.F) mandaFoto(id); }); return m; }, espacio: () => { if (K.salta) K.salta(1); }, tecla, orden, mando }); K.arranca(); K.fichas.abre('mirada'); limpiaVista();
    let hechos = 0; for (S.i = 0; S.i < R.length; S.i++) { const q = await caso(n, R[S.i]); if (!viva(n)) return; if (q === 'no') { console.warn('Primera mirada: no se ve la pista en', R[S.i].id); R.splice(S.i--, 1); continue; } hechos++; } if (!hechos) { K.para(); return; } final(n);
  }
  function final() {
    limpiaVista(); K.calla(); barra(); K.cabeza(); S.fase = 'fin'; S.F = null; const C = S.clase, pct = q => Math.round(100 * q[0] / q[1]), hay = C.map((q, i) => [q, i]).filter(q => q[0][1]), peor = [...hay].sort((a, b) => pct(a[0]) - pct(b[0]))[0], CONSEJO = ['Mirad más lejos y de lado a lado: la pista casi siempre está antes de que haga falta.', 'Al ver algo, preguntaos qué hará dentro de tres segundos.', 'Ante la duda, soltad el gas pronto: da tiempo a pensar.', 'Decididlo antes: cada segundo a 50 son 14 metros.'];
    S.ult = espe('Primera mirada', 'Ya está. Mira la pantalla.'); for (const [, a] of K.presentes()) { const o = S.suma.get(a.id); if (o) K.aAlumno(a.id, { t: 'miradaFin', p: o, casos: S.ronda.length }); }
    fin.replaceChildren(...[el('h1', { textContent: 'Primera mirada' }), el('div', { class: 'l' }, ...hay.flatMap(([q, i]) => [el('span', { textContent: PUNTOS[i] }), el('div', { class: 'v' }, el('i', { style: `width:${pct(q)}%${pct(q) < 60 ? ';background:#ffb224' : ''}` })), el('b', { textContent: S.suma.size ? pct(q) + ' %' : `${q[0]} de ${q[1]}` })])), peor && pct(peor[0]) < 80 ? el('p', { textContent: CONSEJO[peor[1]] }) : null,
      el('div', { class: 'fila' }, boton(S.ronda.length > 1 ? 'Otra tanda' : 'Repetir', () => empieza(S.x), 'mBot'), S.suma.size && K.verAlumnos ? boton('Ver cómo va cada uno', () => K.verAlumnos(), 'mBot') : null, boton('Terminar', () => K.para(), 'mBot ya'))].filter(Boolean)); fin.hidden = false; K.avisaMando();
  }

  // ---------- el mando y el teclado ----------
  function mando() {
    if (!S) return {}; const F = S.F, f = F && F.f, nom = `Caso ${S.i + 1} de ${S.ronda.length}`, seg = F && F.paso;
    if (S.fase === 'fin') { const L = [...S.suma].map(([id, o]) => [K.fichas.nombre(id), o.reduce((a, q) => a + q[0], 0), o.reduce((a, q) => a + q[1], 0), o]).sort((a, b) => a[1] / a[2] - b[1] / b[2]).slice(0, 40); return { lin: ['Se acabó. ' + S.clase.map((q, i) => (q[1] ? `${PUNTOS[i]}: ${q[0]} de ${q[1]}` : '')).filter(Boolean).join('. ') + '.', ...L.map(q => `${q[0]}: ${q[1]} de ${q[2]} puntos (pista ${q[3][0][0]}, prever ${q[3][1][0]}, elegir ${q[3][2][0]}, margen ${q[3][3][0]})`)], bot: [['otra', S.ronda.length > 1 ? 'Otra tanda' : 'Repetir', null, 1]] }; }
    if (!f) return { lin: ['Preparando…'], bot: [] }; const secreto = f.nada ? 'Solo para ti: aquí no pasa nada, lo correcto es seguir.' : `Solo para ti: ${mayus(f.pista)}. ${mayus(f.conf[0].replace(/\.$/, ''))}.${f.confunde && f.confunde.length ? ` No es la pista: ${f.confunde.join('; ')}.` : ''}`;
    if (seg) { const g = K.presentes().length, van = [...F.R.values()].filter(r => contesta(r, seg)).length, B = seg === 'riesgo' ? [['riesgo', 'Sí ven un riesgo', 'si'], ['riesgo', 'No, siguen', 'no']] : seg === 'donde' ? [['donde', 'Lo señalan bien', 'si'], ['donde', 'No lo encuentran', 'no']] : F[seg].map((q, j) => ['opcion', `${LETRA[j]}. ${q.t}${q.bien ? ' (la buena)' : ''}`, String(j)]); return { lin: [`${nom}. ${seg === 'hace' ? F.pHace : PREG[seg]}`, secreto, g ? `${van} de ${g} han contestado.` : 'Pulsa lo que diga la clase.'], bot: [...B, ['sigue', 'Siguiente paso', null, 1], ['salto', 'Saltar este paso'], ['descubre', 'Descubrir ya']] }; }
    if (S.fase === 'ves' || S.fase === 'descubre') return { lin: [nom + '.', f.nada ? 'No pasaba nada: se seguía igual.' : `La pista: ${f.pista}.`, F.porque], bot: S.fase === 'descubre' ? [['sigue', 'Ver cómo sigue', null, 1]] : [...(f.m >= 0 ? [['ver', 'Si no se ve', 'mala']] : []), ['ver', 'Bien hecho', 'buena'], ['camara', 'Dentro', 'dentro'], ['camara', 'Fuera', 'fuera'], ['camara', 'Arriba', 'arriba'], ['siguiente', S.i + 1 < S.ronda.length ? 'Siguiente caso' : 'Terminar', null, 1]] };
    return { lin: [nom + '. Se está viendo la primera pasada.', secreto], bot: [] };
  }
  function orden(q, x) {
    if (!S) return; const F = S.F; if (q === 'otra' && S.fase === 'fin') return empieza(S.x); if (!F) return;
    if (F.paso) { if (q === 'riesgo' && F.paso === 'riesgo') F.toca(x === 'no' ? 1 : 0); else if (q === 'donde' && F.dioMano) F.dioMano(x === 'si'); else if (q === 'opcion' && F.toca && /^(conf|hace)$/.test(F.paso) && +x < F[F.paso].length) F.toca(+x); else if (q === 'salto') F.cierra('salta'); else if (q === 'descubre') F.cierra('descubre'); return; }
    if (S.fase !== 'ves') return; if (q === 'ver' && (x === 'buena' || (x === 'mala' && F.f.m >= 0))) { S.toca = true; S.pide = { ver: x }; S.corta = true; if (K.salta) K.salta(1); } else if (q === 'camara' && ['dentro', 'fuera', 'arriba'].includes(x)) { S.toca = true; camara(x); pintaBarra(); } else if (q === 'siguiente') { S.pide = null; S.basta = S.corta = true; if (K.salta) K.salta(1); }
  }
  function tecla(e) { const F = S && S.F; if (!F || !F.toca) return false; const j = /^[1-3]$/.test(e.key) ? +e.key - 1 : 'abc'.indexOf(e.key.toLowerCase()); if (F.paso === 'riesgo' && /^[sn]$/i.test(e.key)) { F.toca(/n/i.test(e.key) ? 1 : 0); return true; } if (j >= 0 && j < (F.paso === 'riesgo' ? 2 : F.paso === 'donde' ? 0 : F[F.paso].length)) { F.toca(j); return true; } return false; }
  function limpiaVista() { for (const q of [foto, sobre, preg, tapa, fin]) q.hidden = true; sobre.replaceChildren(); foto.onclick = null; foto.classList.remove('toca'); }
  return { empieza, lista, vale, limpia() { limpiaVista(); foto.width = foto.height = 1; S = null; }, get S() { return S; } };
}

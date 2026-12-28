// cuentas_modos.js — las cuentas de los modos de clase, sin pantalla (se prueban en Node con prueba_modos.mjs).
//   puntoError(esc, i)      ¿hasta cuándo se podía evitar?  { choque, ultimo, como: 'freno' | 'buena', tarde, desde } o null si la cuenta no tiene sentido en esa escena
//   simulaDesde(esc, i, T, como)   la versión mala hasta T y, desde ahí, frenando a fondo o haciendo lo de la buena
//   nota(P, t)              qué tal está pulsar en t: { ok, que: 'bien' | 'pronto' | 'tarde' | 'nada', d }
//   quePudoVer(sim, yo, otro, t0, t1)      qué veía uno del otro en ese rato: tramos { t0, t1, z: 've' | 'espejo' | 'ciego' | 'tapado' } y quién lo tapaba
//   implicados(sim, choque)  quién tiene algo que contar en un choque
import { simula, estado, rects, queVe, VISION, DT } from './sim.js?v=3033a333ca';
import { ahora } from './permisos.js?v=3033a333ca';      // la escena con el vehículo del permiso puesto; con el B, la de siempre
const DATOS = ['atento', 'cede', 'cedeBici', 'cedePie', 'stop', 'ignora', 'mira', 'saltaRojo', 'saltaAgente', 'semaforo', 'reac', 'distancia', 'alcance', 'saltaVia'];
export const PRONTO = 5;      // pulsar más de estos segundos antes del último útil es «demasiado pronto»: todavía no pasaba nada. DUDA PARA EL PROFESOR
export const PIE = 1;         // lo que tarda el pie en llegar al freno (segundos)
// Lo que frena a fondo (m/s²): en seco, mojado, nieve o hielo. Orientativo, el mismo orden que usan los motores.
export function frenada(esc) { const a = esc.ambiente, f = (esc.via && esc.via.firme) || '', t = a && a.tiempo ? a.tiempo : { [a]: 1 }; return /hielo|nieve/.test(f) || t.nieve ? 2.5 : /mojado/.test(f) || t.lluvia ? 5 : 7; }
export const esMalo = (sim, yo) => sim.eventos.find(e => e.tipo === 'choque' && (e.id === yo || e.con === yo)) || null;
export const simulaDesde = (esc, i, T, como) => { const w = varianteDesde(esc, i, T, como); return w && simula(esc, w); };
export function varianteDesde(esc, i, T, como) {
  const V = ahora(esc, i), yo = esc.yo, B = ahora(esc, esc.variantes.findIndex(q => q.ok)), F = frenada(esc), rel = { t: 0 }; if (!B) return null;
  const actores = V.actores.map(a => {
    if (a.id !== yo) return a; const b = B.actores.find(q => q.id === yo); if (!b) return a;
    if (como === 'freno') return { ...a, plan: a.plan, pedales: (t, v, auto) => (t < T ? auto : v > 0 ? -F : 0) };
    const x = { ...a, pedales: (t, v, auto) => { rel.t = t; return auto; } }; for (const k of DATOS) if (JSON.stringify(a[k]) !== JSON.stringify(b[k])) Object.defineProperty(x, k, { enumerable: true, configurable: true, get: () => (rel.t < T ? a[k] : b[k]) }); return x;
  });
  return { ...V, actores, finCon: undefined };
}
export function puntoError(esc, i) {
  const V = ahora(esc, i), yo = esc.yo, a = V && V.actores.find(q => q.id === yo); if (!a || !esc.variantes.some(q => q.ok)) return null;
  const s0 = simula(esc, V), c = esMalo(s0, yo); if (!c || c.t < 2.2) return null; const A = s0.actores.find(q => q.d.id === yo); if (A.pie || A.libre) return null;
  const v0 = Math.abs(estado(s0, A, Math.max(0, c.t - 3)).v), vc = Math.max(...[3, 2, 1, 0.3].map(d => Math.abs(estado(s0, A, Math.max(0, c.t - d)).v))); if (Math.max(v0, vc) < 2.5) return null;      // parado o casi: frenar no arregla nada
  const evita = (T, como) => { const s = simulaDesde(esc, i, T, como); if (!s) return false; const x = esMalo(s, yo); if (x) return false; if (como === 'freno') { const q = s.actores.find(k => k.d.id === yo); return !s.eventos.some(e => e.id === yo && ['saleVia', 'vuelca'].includes(e.tipo)) && Math.abs(estado(s, q, Math.min(s.dur, c.t + 1)).s - estado(s, q, T).s) >= 0; } return s.dur >= c.t; };
  let mejor = null; for (const como of ['freno', 'buena']) { let hay = -1; for (let T = Math.round((c.t - 0.1) / DT) * DT; T >= 0.4; T -= 0.2) if (evita(T, como)) { hay = T; break; } if (hay < 0) continue; for (let T = hay + 0.15; T > hay; T -= DT) if (evita(T, como)) { hay = T; break; } if (!mejor || hay > mejor.ultimo) mejor = { ultimo: Math.round(hay / DT) * DT, como }; }
  if (!mejor || mejor.ultimo < 1 || mejor.ultimo > c.t - 0.2) return null;
  // medio segundo tarde tiene que acabar en golpe (si no, la cuenta no enseña nada)
  if (evita(mejor.ultimo + 0.5, mejor.como)) return null;
  return { choque: c.t, con: c.id === yo ? c.con : c.id, ...mejor, desde: Math.max(0, mejor.ultimo - 7), v: Math.abs(estado(s0, A, mejor.ultimo).v) * 3.6 };
}
export function nota(P, t) { if (t == null) return { ok: false, que: 'nada', d: null }; const d = P.ultimo - t; return d < -0.001 ? { ok: false, que: 'tarde', d } : d > PRONTO ? { ok: false, que: 'pronto', d } : { ok: true, que: 'bien', d }; }

// ---------- quién veía qué ----------
// Las mismas cuentas que las zonas de visión del visor (comoVe en app.js), en cualquier instante. z: 'directo' | 'parte' | 'espejo' | 'ciego' | 'tapado'
// muros: rectángulos { x, y, h, L, W } de los edificios, si se saben (los da el visor)
const cruza = (px, py, qx, qy, R) => { const c = Math.cos(R.h), s = Math.sin(R.h), f = (x, y) => [(x - R.x) * c + (y - R.y) * s, -(x - R.x) * s + (y - R.y) * c], [ax, ay] = f(px, py), [bx, by] = f(qx, qy); let a = 0, b = 1; for (const [p, d, l] of [[ax, bx - ax, R.L / 2], [ay, by - ay, R.W / 2]]) { if (Math.abs(d) < 1e-9) { if (Math.abs(p) > l) return false; continue; } let t0 = (-l - p) / d, t1 = (l - p) / d; if (t0 > t1) [t0, t1] = [t1, t0]; a = Math.max(a, t0); b = Math.min(b, t1); if (a > b) return false; } return true; };
export function comoLoVe(sim, yo, otro, t, muros = []) {
  const A = sim.actores.find(q => q.d.id === yo), B = sim.actores.find(q => q.d.id === otro); if (!A || !B) return null; const ea = estado(sim, A, t), eb = estado(sim, B, t), tapan = []; if (A.d.sinEspejo) ea.sin = A.d.sinEspejo;
  for (const o of sim.actores) { if (o === B) continue; const e = estado(sim, o, t); if (o === A) { if (e.rem) tapan.push({ x: e.rem[0], y: e.rem[1], h: e.rem[2], L: o.T.rem.L, W: o.T.rem.W, de: yo }); } else if (o.T.alto) for (const R of rects(o.d.tipo, e)) tapan.push({ ...R, de: o.d.id }); }
  const d = Math.hypot(eb.x - ea.x, eb.y - ea.y), g = sim.g; if (g.tipo === 'tramo' && g.seVen && A.u != null && g.uDe) { const ua = g.uDe(ea.x, ea.y), ub = g.uDe(eb.x, eb.y); if (!g.seVen(ua, ub)) return { z: 'tapado', por: 'via', d }; }
  if (muros.some(R => cruza(ea.x, ea.y, eb.x, eb.y, R))) return { z: 'tapado', por: 'edificio', d };
  const n = { directo: 0, espejo: 0, ciego: 0, tapado: 0 }, porque = { pilar: 0, cerca: 0, angulo: 0 }; let por = null, via = '', tot = 0;
  for (const R of rects(B.d.tipo, eb)) { const c = Math.cos(R.h), s = Math.sin(R.h); for (const ux of [-0.9, 0, 0.9]) for (const uy of [-0.9, 0, 0.9]) { const r = queVe(A.d.tipo, ea, R.x + c * ux * R.L / 2 - s * uy * R.W / 2, R.y + s * ux * R.L / 2 + c * uy * R.W / 2, tapan); n[r.z]++; tot++; if (r.z === 'tapado') por = r.via; if (r.z === 'espejo') via = r.via; if (r.z === 'ciego') porque[r.via]++; } }
  if (n.directo >= tot * 0.5) return { z: 'directo', d }; if (n.directo) return { z: 'parte', d }; if (n.espejo) return { z: 'espejo', via, d }; if (n.tapado) return { z: 'tapado', por, d };
  return { z: 'ciego', via: porque.pilar >= porque.angulo && porque.pilar >= porque.cerca ? 'pilar' : porque.cerca > porque.angulo ? 'cerca' : 'angulo', d };
}
export function quePudoVer(sim, yo, otro, t0, t1, muros) {
  const L = []; for (let t = t0; t <= t1 + 1e-6; t += 0.1) { const q = comoLoVe(sim, yo, otro, Math.min(t, t1), muros); if (!q) return []; const z = q.z === 'parte' ? 'directo' : q.z, u = L.at(-1); if (u && u.z === z) { u.t1 = t; u.por ??= q.por; u.via ??= q.via; } else L.push({ t0: t, t1: t, z, por: q.por, via: q.via }); }
  return L.filter((q, i) => q.t1 - q.t0 > 0.25 || L.length === 1 || i === L.length - 1);
}
// Quién tiene algo que contar: los dos del golpe y, si hay más en marcha cerca, hasta cuatro
export function implicados(sim, c) {
  const con = c.con && sim.actores.some(a => a.d.id === c.con) ? c.con : null, dos = [c.id, con].filter(Boolean), t = c.t, en = id => estado(sim, sim.actores.find(a => a.d.id === id), t), p = en(c.id);
  const resto = sim.actores.filter(a => !dos.includes(a.d.id) && !a.fijo && !a.d.parado && VISION[a.d.tipo] && a.d.id !== c.con && !/animal|jabali|perro|corzo|vaca/.test(a.d.tipo)).map(a => ({ id: a.d.id, d: Math.hypot(estado(sim, a, t).x - p.x, estado(sim, a, t).y - p.y), mueve: Math.max(...[4, 2, 0].map(k => Math.abs(estado(sim, a, Math.max(0, t - k)).v))) })).filter(q => q.d < 45 && q.mueve > 0.5).sort((a, b) => a.d - b.d).slice(0, 4 - dos.length).map(q => q.id);
  return [...dos.filter(id => { const a = sim.actores.find(q => q.d.id === id); return VISION[a.d.tipo] && !a.fijo && !a.d.averiado && a.d.luz !== 'emerg'; }), ...resto];      // en un coche aparcado o averiado no va nadie mirando
}

// persona_guion.js — el guion de una persona que baja de un vehículo y hace cosas: pone cada paso en su segundo y calcula por dónde anda. Sin three.js: vale en Node.
// Quien la dibuja es persona_actua.js; en una escena se pide con el campo «actuan» (piezas_x_coche.js lo monta), en cualquier vía:
//
//   actuan: [{ id: 'P', de: 'A', plaza: 'cond' | 'cop' | 'tizq' | 'tder' | 'moto', modelo: 'adulto1', color, chaleco: true (ya lo lleva), casco: 'moto', vel: 4.6,
//              entorna: { cond: 0.05 } (puertas que ya van abiertas: 0,05 es mal cerrada),
//              guion: [ paso, paso, … ] }]                 empieza sentada en ese vehículo.   Si ya está en la calle:  en: punto, hacia: grados o punto  (sin «de»)
//
// Los pasos van uno detrás de otro. Cada uno puede esperar a algo: t: segundo, o tras: 'A:para' con mas: segundos (un suceso de la simulación). junto: true = a la vez que el
// anterior. dur: lo que tarda. como: 'nombre' (para preguntar luego cuándo ha pasado: hechos.nombre).
//   { haz: 'espera', dur }                                  { haz: 'mira', giro: grados (+ izquierda), alto: grados, dur }      gira la cabeza (desde dentro, la cámara también)
//   { haz: 'mira', a: punto, dur }                          { haz: 'abre' | 'cierra', puerta: 'cond' | 'cop' | 'tizq' | 'tder' | 'porton', de: 'A', k: 0…1, seco: true }
//   { haz: 'chaleco' }  se lo pone (sentada o de pie)       { haz: 'v16' }  baja la ventanilla y la pone en el techo sin salir (se enciende con v16: suceso del actor)
//   { haz: 'baja', puerta }  de sentada a de pie fuera      { haz: 'sube', puerta }  al revés
//   { haz: 'anda', a: [punto, …], vel }                     { haz: 'gira', hacia: punto o grados }                { haz: 'salta', a: punto }  pasa por encima de la barrera
//   { haz: 'coge', que, en: punto, alto, antes: segundos antes que se ve }                   { haz: 'coloca', que, en: punto, alto (0, en el suelo) }      que: 'triangulo' | 'plegado' | 'bolsa' | 'caja' | 'cono' | 'maletin' | 'garrafa'
//   { haz: 'cinturon', dur }  se lo abrocha (cinturon: true en la persona: ya lo lleva)       { haz: 'adelante', dur }  sin cinturón, el frenazo le echa hacia delante
//   { haz: 'telefono', dur }                                { haz: 'agacha', dur, a: punto }  mira de cerca        { haz: 'senala', a: punto, dur }     { haz: 'empuja', a: punto, dur }
// Punto: { de: 'A', p: [delante, derecha] } (metros desde el centro de ese vehículo, donde esté entonces) · [u, der] en carretera · [x, y] en cruces y glorietas.
export const DURA = { espera: 1, mira: 1.1, abre: 0.95, cierra: 0.55, chaleco: 4.2, v16: 4, baja: 3, sube: 3, salta: 2.8, coge: 1.5, coloca: 2.4, telefono: 6, agacha: 3, senala: 2.2, empuja: 2, gira: 0.7 };
const TAU = Math.PI * 2, menor = d => d - TAU * Math.round(d / TAU), lim = (x, a, b) => Math.max(a, Math.min(b, x));
import { DURA_GESTO, esGesto } from './gestos_control.js?v=c841c89929';      // lo que se hace con las manos en un control (soplar, enseñar papeles, cachear…): sus pasos, en ese archivo
export const suave = x => { x = lim(x, 0, 1); return x * x * (3 - 2 * x); };

// Camino con las esquinas redondeadas, muestreado cada 5 cm: { X, Y, H, L }
export function camino(P) {
  let q = P.filter((p, i) => !i || Math.hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1]) > 0.02);
  for (let v = 0; v < 3 && q.length > 2; v++) { const r = [q[0]]; for (let i = 0; i < q.length - 1; i++) { const a = q[i], b = q[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.min(0.25, 0.7 / l); if (i) r.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]); if (i < q.length - 2) r.push([b[0] - (b[0] - a[0]) * k, b[1] - (b[1] - a[1]) * k]); } r.push(q[q.length - 1]); q = r; }
  const X = [q[0][0]], Y = [q[0][1]], PASO = 0.05; let falta = PASO;
  for (let i = 1; i < q.length; i++) { const a = q[i - 1], b = q[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]); let s = falta; while (s <= l) { X.push(a[0] + (b[0] - a[0]) * s / l); Y.push(a[1] + (b[1] - a[1]) * s / l); s += PASO; } falta = s - l; }
  const u = q[q.length - 1]; X.push(u[0]); Y.push(u[1]); const n = X.length, R = 7, H0 = []; for (let i = 0; i < n; i++) { const a = Math.max(0, i - 2), b = Math.min(n - 1, i + 2), h = Math.atan2(Y[b] - Y[a], X[b] - X[a]); H0.push(i ? H0[i - 1] + menor(h - H0[i - 1]) : h); }
  const H = H0.map((_, i) => { let s = 0, c = 0; for (let k = -R; k <= R; k++) { s += H0[lim(i + k, 0, n - 1)]; c++; } return s / c; });
  return { X, Y, H, L: (n - 2) * PASO + Math.hypot(X[n - 1] - X[n - 2], Y[n - 1] - Y[n - 2]), n, PASO };
}
// Lo que lleva andado a los t segundos de echar a andar: arranca y frena en medio segundo, sin tirones
export function avance(L, v, t) {
  const T = Math.min(0.5, L / v), dur = L / v + T; if (t <= 0) return [0, 0, dur]; if (t >= dur) return [L, 0, dur];
  const vp = Math.min(v, L / (dur - T)), S = x => { x = lim(x, 0, 1); return x * x * x - x * x * x * x / 2; }, g = x => suave(x);      // integral de suave
  const s = t < T ? vp * T * S(t / T) : t > dur - T ? L - vp * T * S((dur - t) / T) : vp * (t - T / 2), w = t < T ? g(t / T) : t > dur - T ? g((dur - t) / T) : 1; return [s, vp * w, dur];
}

// p: la persona (arriba). c: { cuando(clave, mas), punto(p, t) → [x, y], pose(id, t) → { x, y, h } del vehículo, media: { L, W } de un id }
// → { base, capas, puertas, hechos, fin, en(t) }
export function ponGuion(p, c) {
  const base = [], capas = [], puertas = [], hechos = {}, S = { dentro: !!p.de, plaza: p.plaza || 'cond', de: p.de || null, x: 0, y: 0, h: 0, puerta: {} }; let t = 0, t0Ant = 0;
  const enV = (id, t, p2) => { const e = c.pose(id, t), C = Math.cos(e.h), s = Math.sin(e.h); return [e.x + C * p2[0] + s * p2[1], e.y + s * p2[0] - C * p2[1]]; };
  const pto = (q, t) => (Array.isArray(q) ? c.punto(q, t) : enV(q.de || S.de, t, q.p)), rumbo = (q, t) => (typeof q === 'number' ? q * Math.PI / 180 : (() => { const a = pto(q, t); return Math.atan2(a[1] - S.y, a[0] - S.x); })());
  const quieta = (a, b) => { if (b > a + 1e-6) base.push(S.dentro ? { tipo: 'sentada', t0: a, t1: b, de: S.de, plaza: S.plaza } : { tipo: 'quieta', t0: a, t1: b, x: S.x, y: S.y, h: S.h }); };
  if (!p.de) { const a = pto(p.en, 0); S.x = a[0]; S.y = a[1]; S.h = p.hacia == null ? 0 : rumbo(p.hacia, 0); }
  const LADO = { cond: -1, tizq: -1, cop: 1, tder: 1, moto: 1 }; for (const k in p.entorna || {}) { S.puerta[p.de + ':' + k] = p.entorna[k]; puertas.push({ de: p.de, puerta: k, t0: -2, t1: -1, k0: p.entorna[k], k1: p.entorna[k] }); }
  // rodear el vehículo en vez de cruzarlo: por la esquina de atrás del lado en que está
  const rodea = (id, a, w) => { const e = c.pose(id, a), m = c.media(id), C = Math.cos(e.h), s = Math.sin(e.h), dx = S.x - e.x, dy = S.y - e.y, u = dx * C + dy * s, r = dx * s - dy * C, W2 = m.W / 2 + 0.55, L2 = m.L / 2 + 0.55, l = r < 0 ? -1 : 1; if (Math.abs(r) > m.W / 2 && w[0] < -m.L / 2 && u > -m.L / 2) return [enV(id, a, [-L2 + 0.4, l * W2]), enV(id, a, [-L2 - 0.1, l * W2 * 0.8])]; if (u < -m.L / 2 && Math.abs(w[1]) > m.W / 2 && w[0] > -m.L / 2) { const k = w[1] < 0 ? -1 : 1; return [enV(id, a, [-L2 - 0.1, k * W2 * 0.7]), enV(id, a, [-L2 + 0.5, k * W2])]; } return []; };
  // se coloca: si está cerca, con un par de pasos sin darse la vuelta; si no, anda hasta allí
  const ponte = (a, w, h, por = []) => {
    const l = Math.hypot(w[0] - S.x, w[1] - S.y); if (l > 1.6) { const C = camino([[S.x, S.y], ...por, w]), v = (p.vel ?? 4.8) / 3.6, g = menor(C.H[0] - S.h), tg = Math.abs(g) > 0.45 ? Math.abs(g) / 3.2 + 0.2 : 0; if (tg) { base.push({ tipo: 'gira', t0: a, t1: a + tg, x: S.x, y: S.y, x1: S.x, y1: S.y, h0: S.h, h1: S.h + g }); a += tg; S.h += g; } const d = avance(C.L, v, 0)[2]; base.push({ tipo: 'anda', t0: a, t1: a + d, C, v, h0: S.h, de0: C.H[0] }); a += d; S.x = w[0]; S.y = w[1]; S.h = C.H[C.n - 1]; }
    const g = menor(h - S.h), l2 = Math.hypot(w[0] - S.x, w[1] - S.y); if (l2 > 0.06 || Math.abs(g) > 0.12) { const d = Math.max(l2 / 0.85, Math.abs(g) / 3) + 0.25; base.push({ tipo: 'gira', t0: a, t1: a + d, x: S.x, y: S.y, x1: w[0], y1: w[1], h0: S.h, h1: S.h + g }); a += d; S.x = w[0]; S.y = w[1]; S.h += g; } return a;
  };
  for (const q of p.guion || []) {
    let a = q.junto ? t0Ant : t; if (q.t != null) a = Math.max(a, q.t); if (q.tras) a = Math.max(a, c.cuando(q.tras, q.mas || 0)); if (!(a < 1e8)) break;
    let d = q.dur ?? DURA[q.haz] ?? DURA_GESTO[q.haz] ?? 1; const cuerpo = ['baja', 'sube', 'anda', 'gira', 'salta'].includes(q.haz); t0Ant = a; const nb = base.length, nc = capas.length;
    if (!q.junto && a > t) { quieta(t, a); t = a; }
    if (!S.dentro && !q.sola && !q.aqui && (q.haz === 'abre' || q.haz === 'cierra') && c.puesto) { const id = q.de || S.de || p.de, w = c.puesto(id, q.puerta); if (w) { a = ponte(a, enV(id, a, w), c.pose(id, a).h + (w[2] || 0), rodea(id, a, w)); t = Math.max(t, a); } }
    if (!S.dentro && q.haz === 'sube') { const id = q.de || S.de, pl = q.puerta || p.plaza || 'cond', cam = c.tipo && c.tipo(id) === 'camion'; a = ponte(a, enV(id, a, c.fuera(id, pl)), c.pose(id, a).h - (LADO[pl] || 1) * Math.PI / 2 * (pl === 'moto' ? 0 : cam ? -1 : 1), rodea(id, a, c.fuera(id, pl))); }
    if (q.haz === 'anda') {
      const P = [[S.x, S.y], ...q.a.map(z => pto(z, a))], C = camino(P), v = (q.vel ?? p.vel ?? 4.8) / 3.6, g = menor(C.H[0] - S.h), tg = Math.abs(g) > 0.45 ? Math.abs(g) / 3.2 + 0.2 : 0;
      if (tg) { base.push({ tipo: 'gira', t0: a, t1: a + tg, x: S.x, y: S.y, x1: S.x, y1: S.y, h0: S.h, h1: S.h + g }); a += tg; S.h += g; }
      d = avance(C.L, v, 0)[2]; base.push({ tipo: 'anda', t0: a, t1: a + d, C, v, h0: S.h, de0: C.H[0] }); S.x = C.X[C.n - 1]; S.y = C.Y[C.n - 1]; S.h = C.H[C.n - 1];
    } else if (q.haz === 'gira') { const h1 = S.h + menor(rumbo(q.hacia, a) - S.h); d = q.dur ?? Math.abs(h1 - S.h) / 3 + 0.25; base.push({ tipo: 'gira', t0: a, t1: a + d, x: S.x, y: S.y, x1: S.x, y1: S.y, h0: S.h, h1 }); S.h = h1; }
    else if (q.haz === 'baja' || q.haz === 'sube') {
      const baja = q.haz === 'baja', id = q.de || S.de, pl = q.puerta || (baja ? S.plaza : p.plaza || 'cond'), s = LADO[pl] || 1, B = c.fuera(id, pl), e = c.pose(id, a), w = enV(id, a, B);
      base.push({ tipo: q.haz, t0: a, t1: a + d, de: id, plaza: baja ? S.plaza : q.plaza || pl, puerta: pl, s }); if (baja) { S.x = w[0]; S.y = w[1]; S.h = e.h - s * Math.PI / 2 * (pl === 'moto' ? 0 : c.tipo && c.tipo(id) === 'camion' ? -1 : 1); S.dentro = false; } else { S.dentro = true; S.de = id; S.plaza = q.plaza || pl; }
    } else if (q.haz === 'salta') { const w = pto(q.a, a), h = Math.atan2(w[1] - S.y, w[0] - S.x); S.h += menor(h - S.h); base.push({ tipo: 'salta', t0: a, t1: a + d, x0: S.x, y0: S.y, x1: w[0], y1: w[1], h: S.h, alto: q.alto ?? 0.76 }); S.x = w[0]; S.y = w[1]; }
    else {
      if (q.haz === 'abre' || q.haz === 'cierra') { const id = q.de || S.de || p.de, k = id + ':' + q.puerta, k0 = S.puerta[k] ?? (q.haz === 'abre' ? 0 : 1), k1 = q.haz === 'abre' ? q.k ?? 1 : 0; S.puerta[k] = k1; const ma = q.sola ? 0 : S.dentro || q.puerta === 'porton' ? 0.35 : 0.3; puertas.push({ de: id, puerta: q.puerta, t0: a + ma, t1: a + ma + d, k0, k1, seco: q.haz === 'cierra' }); d += ma + 0.2; capas.push({ haz: q.haz, t0: a, t1: a + d, puerta: q.puerta, de: id, dentro: S.dentro, cam: q.cam, ve: q.ve, suya: q.suya, sola: q.sola, s: LADO[q.puerta] || 0, plaza: S.plaza, abre: q.haz === 'abre' }); }
      else if (q.haz !== 'espera') { const L = { haz: q.haz, t0: a, t1: a + d, dentro: S.dentro, plaza: S.plaza, de: q.de || S.de || p.de, que: q.que, cam: q.cam, ve: q.ve, suya: q.suya, giro: q.giro, alto: q.alto, ...(q.antes != null ? { antes: q.antes } : {}), x: S.x, y: S.y, h: S.h }; if (esGesto(q.haz)) { L.k = q.k; L.lado = q.lado; L.mano = q.mano; } const w = q.a || q.en; if (w) L.p = pto(w, a); capas.push(L); }
      else if (q.cam) capas.push({ haz: 'espera', t0: a, t1: a + d, de: q.de || S.de || p.de });
      if (!q.junto) quieta(a, a + d);
    }
    if (q.cam !== undefined || q.corte) for (const z of [...base.slice(nb).filter(z => z.tipo !== 'quieta' && z.tipo !== 'sentada'), ...capas.slice(nc)]) { z.cam = q.cam; z.ve = q.ve; z.suya = q.suya; z.deCam = q.de || S.de || p.de; }      // el encuadre pedido vale para todo lo que hace en ese paso
    if (q.corte && capas.length > nc) capas[nc].corte = true;
    if (q.como) hechos[q.como] = a; if (q.como) hechos[q.como + ':fin'] = a + d;
    if (cuerpo || !q.junto) t = Math.max(t, a + d);
  }
  quieta(t, 1e9); base.sort((x, y) => x.t0 - y.t0);
  const tramo = t => { let i = base.length - 1; while (i > 0 && base[i].t0 > t) i--; return base[i]; };
  // dónde está de pie (o null si va dentro)
  const en = t => { const b = tramo(t); if (b.tipo === 'sentada' || b.tipo === 'baja' || b.tipo === 'sube') { const e = c.pose(b.de, t); return { x: e.x, y: e.y, dentro: true }; } if (b.tipo === 'anda') { const s = avance(b.C.L, b.v, t - b.t0)[0], f = Math.min(b.C.n - 1.001, s / b.C.PASO), i = f | 0; return { x: b.C.X[i] + (b.C.X[i + 1] - b.C.X[i]) * (f - i), y: b.C.Y[i] + (b.C.Y[i + 1] - b.C.Y[i]) * (f - i) }; } if (b.tipo === 'salta') { const f = suave((t - b.t0) / (b.t1 - b.t0)); return { x: b.x0 + (b.x1 - b.x0) * f, y: b.y0 + (b.y1 - b.y0) * f }; } if (b.tipo === 'gira') { const f = suave((t - b.t0) / (b.t1 - b.t0)); return { x: b.x + (b.x1 - b.x) * f, y: b.y + (b.y1 - b.y) * f }; } return { x: b.x, y: b.y }; };
  return { base, capas, puertas, hechos, fin: t, tramo, en };
}
// Lo abierta que está una puerta en el segundo t con todas las órdenes que haya recibido: 0…1. La abre con suavidad y, al cerrar, va cada vez más deprisa hasta el golpe.
export function puertaEn(l, t) { let k = 0; for (const q of l) { if (t < q.t0) break; const f = lim((t - q.t0) / Math.max(0.01, q.t1 - q.t0), 0, 1), g = q.seco ? f * f * (1.6 - 0.6 * f) : suave(f); k = q.k0 + (q.k1 - q.k0) * g; } return k; }

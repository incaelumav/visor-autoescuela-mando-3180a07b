// trafico_fondo.js — tráfico de fondo: muchos vehículos y gente a pie que llenan la calle alrededor de los protagonistas. Sin three.js: vale en node y en el navegador.
//   creaTrafico(sim, esc, F, { mitad }) → T     lo calcula entero de una vez (con una semilla): el mismo segundo da siempre lo mismo, también hacia atrás.
//   T.autos: [{ tipo, modelo, color, L, W, X, Y, H, V, S, luz }]   una casilla cada 0,1 s (T.dt); X vale NaN mientras no está en la calle. luz: 1 freno · 2 izquierdo · 4 derecho
//   T.gente: [{ modelo, color, X, Y, H, S }]                      S: metros andados (la zancada sale de ahí)
//   sitio(a, t, T.dt) → [x, y, rumbo, velocidad, avance, luz] o null
// Los protagonistas no saben que existe; es el fondo el que los ve: les guarda distancia, les deja su sitio en los cedas y frena si se le cruzan.
//
// esc.fondo (o variante.fondo, que se suma): {
//   semilla, antes: segundos de rodaje antes del 0 (45),
//   rutas: [{ id, pts: [[x, y], …] | va: { … } (recorrido del motor: el de creaRuta en una glorieta, el de creaRutaCruce en un cruce) | u: [[u, der], …], s: 1 | -1 (en una vía),
//       v: km/h, cada: segundos entre uno y otro, hay: cuántos como mucho, desfase, tipos: { turismo: 8, furgo: 1, bus: 1, moto: 1, bici: 1 },
//       lineas: [{ s | en: [x, y], tipo: 'ceda' | 'sem', luz: brazo del semáforo del cruce | función de t, zona: metros que ocupa pasar (18), libre: metros que tiene que haber al otro lado }],
//       tapon: [{ en: [x, y] | s, desde, hasta }] (ahí se queda parado el primero: es lo que hace la cola), int: [{ a: [x, y], b: [x, y], lado }] }],
//   mayor: [[ruta, ruta], …]      quién pasa antes en un ceda, si no basta con «el que no lo tiene»
//   gente: [{ paso: brazo } (viene por la acera, espera su luz y cruza ese brazo de un cruce) | { esquina: k } (dobla la esquina entre el brazo k y el siguiente) | { acera: brazo, lado: 1 | -1 } (va y vuelve
//       por esa acera), hay, v } | { pts, hay, v: m/s, cruza: { a: s, b: s, luz: t => segundos de verde que quedan (0 = rojo) } }],
//   desde: { idRuta: segundos }    cambia el desfase de esa ruta (para una variante: que no haya cola delante del protagonista)
//   respeta: false                no adivina lo que van a hacer los protagonistas: frena cuando ya los tiene delante (para «Mal») }
import { esquinas, solapan, DT, TIPOS, pos, estado, rects, creaRuta, wrap } from './sim.js?v=827507a63e';
import { creaRutaCruce } from './cruces.js?v=827507a63e';
const hyp = (a, b) => Math.sqrt(a * a + b * b), P = 0.1, lim = (x, a, b) => Math.max(a, Math.min(b, x));
export const PASO = P;
export const azar = n => () => { n = (n + 0x6D2B79F5) | 0; let r = Math.imul(n ^ (n >>> 15), 1 | n); r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r; return ((r ^ (r >>> 14)) >>> 0) / 4294967296; };
const MODELOS = { turismo: ['megane2', 'tucson', 'corolla', 'peugeot_308', 'ibiza_1996', 'qashqai'], furgo: ['furgon'], bus: ['bus'], moto: ['moto1'], bici: ['bici1'] }, GENTE = ['p_adulto1', 'p_adulto2', 'p_adulto3', 'p_adulto4'];
const COLORES = [0xf2f2ef, 0xf2f2ef, 0xb9bdc1, 0xb9bdc1, 0x8b9096, 0x2a2c30, 0x1c1d20, 0x3a4048, 0x6b1d22, 0x23405f, 0x7d7361, 0x4c5a4a], ROPA = [0x37455a, 0x7a3b3b, 0x4d6b57, 0x8a7a5c, 0x33353b, 0xa9a59a, 0x5b4a68, 0x2f5d73];
const DE = { turismo: { a: 1.7, w: 1 }, furgo: { a: 1.3, w: 1 }, bus: { a: 1.0, w: 1 }, moto: { a: 2.4, w: 1 }, bici: { a: 0.9, w: 1, v: 18 } }, REAL = { bici: 'ciclista' };

// un recorrido, con sus puntos cada medio metro
function compila(sim, r) {
  const g = sim.g, ds = 0.5; let Q, ints = [], extra = {};
  if (r.va) {
    const ru = g.tipo === 'cruce' ? creaRutaCruce(g, { desde: 130, hasta: 130, ...r.va }) : creaRuta(g, { desde: 130, hasta: 130, ...r.va }); Q = []; for (let i = 0; i < ru.nS; i += 2) Q.push([ru.X[i], ru.Y[i]]);
    ints = ru.ints.map(q => ({ a: q.a, b: q.b, lado: q.lado })); extra = { sLin: ru.sLin ?? ru.sCeda, cams: ru.cams, sAn1: ru.sAn1 };
  } else {
    const B = r.u ? r.u.map(([u, d]) => { const p = g.xy(u, -(r.s === -1 ? -1 : 1) * d); return [p[0], p[1]]; }) : r.pts; Q = [];
    for (let i = 0; i < B.length - 1; i++) { const [a, b] = [B[i], B[i + 1]], n = Math.max(1, Math.round(hyp(b[0] - a[0], b[1] - a[1]) / ds)); for (let k = 0; k < n; k++) Q.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); } Q.push(B[B.length - 1]);
    if (!r.recto) for (let v = 0; v < (r.suave ?? 8); v++) Q = Q.map((p, i) => (i && i < Q.length - 1 ? [(Q[i - 1][0] + 2 * p[0] + Q[i + 1][0]) / 4, (Q[i - 1][1] + 2 * p[1] + Q[i + 1][1]) / 4] : p));
  }
  const n = Q.length, X = new Float32Array(n), Y = new Float32Array(n), H = new Float32Array(n), VK = new Float32Array(n), S = new Float32Array(n);
  Q.forEach((p, i) => { X[i] = p[0]; Y[i] = p[1]; S[i] = i ? S[i - 1] + hyp(p[0] - Q[i - 1][0], p[1] - Q[i - 1][1]) : 0; });
  for (let i = 0; i < n; i++) { const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1); H[i] = Math.atan2(Y[b] - Y[a], X[b] - X[a]); }
  for (let i = 0; i < n; i++) { const a = Math.max(0, i - 4), b = Math.min(n - 1, i + 4); VK[i] = Math.sqrt(1.9 * (S[b] - S[a]) / Math.max(1e-3, Math.abs(wrap(H[b] - H[a])))); }
  const R = { ...r, X, Y, H, S, VK, n, len: S[n - 1], ds: S[n - 1] / (n - 1), v: (r.v || 40) / 3.6, ints, ...extra };
  const cerca = p => { let m = 1e9, k = 0; for (let i = 0; i < n; i++) { const d = hyp(X[i] - p[0], Y[i] - p[1]); if (d < m) { m = d; k = i; } } return S[k]; }; R.cerca = cerca;
  R.lineas = (r.lineas || []).map(l => ({ zona: 18, ...l, s: l.s != null ? (l.s === 'lin' ? R.sLin : l.s) : cerca(l.en) })).sort((a, b) => a.s - b.s);
  for (const c of (R.cams || [])) if (c.cede !== false) R.lineas.push({ s: c.sIni, tipo: 'ceda', zona: c.sFin - c.sIni + 2, hueco: 0.3, cambio: true }); R.lineas.sort((a, b) => a.s - b.s);
  R.tapon = (r.tapon || []).map(l => ({ ...l, s: l.s ?? cerca(l.en) })); for (const q of r.int || []) R.ints.push({ a: cerca(q.a), b: cerca(q.b), lado: q.lado });
  if (r.lim) R.lim = r.lim.map(q => ({ a: cerca(q.a), b: cerca(q.b), v: q.v / 3.6 }));
  return R;
}
const enR = (R, s) => { if (s <= 0) return [R.X[0] + Math.cos(R.H[0]) * s, R.Y[0] + Math.sin(R.H[0]) * s, R.H[0]]; const f = Math.min(R.n - 1.001, s / R.ds), i = f | 0, k = f - i; return [R.X[i] + (R.X[i + 1] - R.X[i]) * k, R.Y[i] + (R.Y[i + 1] - R.Y[i]) * k, R.H[i] + wrap(R.H[i + 1] - R.H[i]) * k]; };
// el vehículo no sigue el centro como un tren: el rumbo de la caja sale de dos puntos del recorrido (los ejes)
const caja = (R, s, L) => { const b = L * 0.3, p = enR(R, s + b), q = enR(R, s - b); return [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, Math.atan2(p[1] - q[1], p[0] - q[0])]; };

// caminos de quien va a pie, hechos con las medidas del sitio
function camino(g, q) {
  const gira = (p, k) => { k = ((k % 4) + 4) % 4; return k === 0 ? p : k === 1 ? [-p[1], p[0]] : k === 2 ? [-p[0], -p[1]] : [p[1], -p[0]]; }, X = g.tipo === 'cruce', media = (k, s) => (X ? g.hw[((k % 4) + 4) % 4] : g.med + (s > 0 ? g.nEnt : g.nSal) * g.w), F = 3.2, LE = 112;
  if (q.acera != null) { const k = q.acera, s = q.lado || 1, b = s * (media(k, s) + F), a0 = q.a0 ?? (X ? g.aLin[k] + 5 : g.Rout + 22), a1 = q.a1 ?? LE; return { ...q, pts: [[a1, b - 0.6 * s], [a0, b - 0.6 * s], [a0 - 0.8, b], [a0, b + 0.7 * s], [a1, b + 0.7 * s]].map(p => gira(p, k)), ancho: 0.15 }; }
  if (q.esquina != null) { const k = q.esquina, b0 = media(k, 1), b1 = media(k + 1, -1), rc = g.rc + 0.4, P = [[LE, b0 + F]]; for (let i = 0; i <= 6; i++) { const an = -Math.PI / 2 - i / 6 * Math.PI / 2, e = rc - F + 0.4; P.push([b1 + rc + Math.cos(an) * e, b0 + rc + Math.sin(an) * e]); } P.push([b1 + F, LE]); return { vuelve: true, ...q, pts: P.map(p => gira(p, k)) }; }
  if (q.paso != null) {
    const k = q.paso, h = g.hw[k], a = g.aPaso[k] + 2, L = LE - a, guarda = new Map(), verde = t => g.luzPeaton(k, t) === 'verde', luz = t => { const c = Math.round(t * 2); if (guarda.has(c)) return guarda.get(c); let s = 0; while (s < 45 && verde(c / 2 + s)) s += 0.5; if (s) s += g.sem.ambar; guarda.set(c, s); return s; };
    if (q.justo) { const c = a + 1.2, l1 = LE - a - 6, l2 = hyp(4.8, F - 0.6); return { vuelve: true, ancho: 0.4, ...q, pts: [[LE, h + F], [a + 6, h + F], [c, h + 0.6], [c, -h - 0.6], [a + 6, -h - F], [LE, -h - F]].map(p => gira(p, k)), cruza: { a: l1 + l2 - 0.2, b: l1 + l2 + 2 * h + 1.6, luz } }; }      // la esquina la ocupa otra calle
    return { vuelve: true, ancho: 1.0, ...q, pts: [[LE, h + F], [a, h + F], [a, -h - F], [LE, -h - F]].map(p => gira(p, k)), cruza: { a: L + F - 1.0, b: L + F + 2 * h + 0.5, luz } };
  }
  return q;
}
export function creaTrafico(sim, esc, F, op = {}) {
  const az = azar(F.semilla || 1), antes = F.antes ?? 45, dur = (sim.nT || Math.round((esc.dur || 45) / DT) + 1) * DT, nT = Math.ceil(dur / P) + 2, n0 = Math.round(antes / P), respeta = F.respeta !== false;
  const rutas = F.rutas.map(r => compila(sim, r)), g = sim.g, mitad = !!op.mitad;
  const luzDe = l => (typeof l.luz === 'function' ? l.luz : t => (g.luz ? g.luz(l.luz, t) : 'verde'));
  for (const r of rutas) for (const l of r.lineas) if (l.tipo === 'sem') l.fn = luzDe(l);

  // --- protagonistas, segundo a segundo: [[x, y, rumbo, largo, ancho, velocidad], …] (con lo que lleven enganchado) ---
  const cuadros = new Map(), quien = sim.actores.filter(a => !(F.ignora || []).includes(a.d.id));
  const enT = t => {
    const k = Math.round(t / P); if (cuadros.has(k)) return cuadros.get(k); const L = [];
    for (const a of quien) {
      const e = estado(sim, a, Math.max(0, Math.min(dur - DT, k * P))); if (!e || e.fuera) continue; let { x, y, h } = e, v = e.v || 0, rem = e.rem;
      if (k < 0) { const d = v * -k * P; if (a.ru && !a.D) { const q = pos(a.ru, a.S[0] - d); [x, y, h] = q; } else { x -= Math.cos(h) * d; y -= Math.sin(h) * d; } if (rem) rem = [x - (e.x - e.rem[0]), y - (e.y - e.rem[1]), e.rem[2], ...e.rem.slice(3)]; }
      for (const r of rects(a.d.tipo, { ...e, x, y, h, rem })) L.push([r.x, r.y, r.h, r.L, Math.max(r.W, 0.6), v, a]);
    }
    cuadros.set(k, L); return L;
  };

  // --- dónde se pisan dos recorridos: [desde, hasta] en metros de cada uno ---
  const pisan = new Map();
  const pisa = (a, b, z0, z1) => {
    const k = a + ':' + b + ':' + z0; if (pisan.has(k)) return pisan.get(k); const A = rutas[a], B = rutas[b], L = []; let ab = null;
    for (let i = Math.max(0, Math.floor(z0 / A.ds)); i < A.n && A.S[i] <= z1; i++) { let m = 2.45, j0 = -1; for (let j = 0; j < B.n; j += 2) { const d = hyp(A.X[i] - B.X[j], A.Y[i] - B.Y[j]); if (d < m) { m = d; j0 = j; } } if (j0 >= 0) { if (ab) { ab[1] = A.S[i]; ab[2] = Math.min(ab[2], B.S[j0]); ab[3] = Math.max(ab[3], B.S[j0]); } else ab = [A.S[i], A.S[i], B.S[j0], B.S[j0]]; } else if (ab) { L.push(ab); ab = null; } }
    if (ab) L.push(ab); pisan.set(k, L); return L;
  };

  // --- coches ---
  const N = [], autos = [], prox = rutas.map((r, i) => -antes + (F.desde?.[r.id] ?? r.desfase ?? az() * (r.cada || 5))), van = rutas.map(() => 0);
  const saca = (i) => {
    const r = rutas[i], T = r.tipos || F.tipos || { turismo: 10, furgo: 1.2, moto: 1.2 }, sum = Object.values(T).reduce((a, b) => a + b, 0); let x = az() * sum, tipo = 'turismo'; for (const k in T) { x -= T[k]; if (x <= 0) { tipo = k; break; } }
    const M = MODELOS[tipo], D = TIPOS[REAL[tipo] || tipo], c = { i, r, tipo, modelo: M[az() * M.length | 0], color: tipo === 'bus' ? 0xc9302c : tipo === 'moto' || tipo === 'bici' ? ROPA[az() * ROPA.length | 0] : tipo === 'furgo' && az() < 0.7 ? 0xf2f2ef : COLORES[az() * COLORES.length | 0], L: D.L, W: D.W, nervio: 0.88 + az() * 0.22, s: 0, v: 0, a: 0, paso: -1, luz: 0 };
    c.s = c.L / 2; c.v = r.v * 0.8; c.vm = Math.min(r.v, DE[tipo].v ? DE[tipo].v / 3.6 : 99) * c.nervio; return c;
  };
  const cuerpo = c => { const p = caja(c.r, c.s, c.L); c.x = p[0]; c.y = p[1]; c.h = p[2]; c.cx = Math.cos(p[2]); c.cy = Math.sin(p[2]); };
  const guarda = (c, k) => { c.X[k] = c.x; c.Y[k] = c.y; c.H[k] = c.h; c.V[k] = c.v; c.S[k] = c.s; c.K[k] = c.luz; };
  // primer punto de mi camino que ocupa la caja (x, y, rumbo, largo, ancho): metros desde mi morro, o 1e9
  const topa = (c, x, y, cx, cy, L, W, hasta, holg = 0.22) => {
    const R = c.r, f = c.s + c.L / 2, d0 = hyp(x - c.x, y - c.y); if (d0 > hasta + L / 2 + c.L / 2 + 3) return 1e9;
    const lat = (c.W + W) / 2 + holg, e = Math.max(0, L / 2 - W / 2 * 0.6), i0 = Math.max(0, Math.floor((f - 0.4) / R.ds)), i1 = Math.min(R.n - 1, Math.ceil((f + hasta) / R.ds));
    for (let i = i0; i <= i1; i++) { const dx = R.X[i] - x, dy = R.Y[i] - y; if (Math.abs(dx) + Math.abs(dy) > L + 6) continue; const u = lim(dx * cx + dy * cy, -e, e), qx = dx - u * cx, qy = dy - u * cy; if (qx * qx + qy * qy < lat * lat) return Math.max(0, i * R.ds - f - W / 2 * 0.35); }
    return 1e9;
  };
  const mia = (c, x, y) => { const dx = x - c.x, dy = y - c.y; return dx * c.cx + dy * c.cy; };
  // ¿hay hueco para pasar la línea l?
  const cabe = (c, l, t) => {
    const R = c.r, z0 = l.s, z1 = l.s + l.zona, vm = Math.max(c.v, 2.5), tarda = Math.max(0, z1 - (c.s + c.L / 2)) / Math.min(vm + 2, c.vm) + 1.2;
    for (const j of N) {
      if (j === c || j.fin || !!j.r.bajo !== !!c.r.bajo) continue; if (j.i === c.i) continue; const Q = pisa(c.i, j.i, z0, z1); if (!Q.length) continue;
      for (const q of Q) {
        const jf = j.s + j.L / 2, jt = j.s - j.L / 2; if (jt > q[3] + 1.5) continue;      // ya ha pasado
        const suya = j.r.lineas.find(m => m.s < q[2] + 1 && m.s + m.zona > q[2]), dentro = !suya || jf > suya.s + 0.4 || j.paso === suya;
        if (!dentro && suya.tipo === 'ceda' && !(l.cedeA || []).includes(j.r.id)) continue; if (!dentro && suya.tipo === 'sem' && suya.fn(t) !== 'verde') continue;
        if (l.gana && l.gana.includes(j.r.id)) continue;
        const falta = q[2] - jf; if (falta < 0.5) { const sale = j.v > 1 ? (q[3] - jt) / j.v : 99; if (sale > 1.0) return false; continue; }      // está dentro de lo que voy a pisar
        const llega = falta / Math.max(j.v, dentro ? 2.2 : 3.5), mio = Math.max(0, q[1] - (c.s - c.L / 2)) / Math.min(vm + 2, c.vm); if (llega < Math.min(tarda, mio + 1.3) + (l.hueco ?? 0.6)) return false;
      }
    }
    for (let d = 0; d <= tarda + 1.5; d += 0.4) for (const q of enT(t + d)) { if (!!q[6].d.bajo !== !!c.r.bajo) continue;      // los protagonistas: se sabe dónde van a estar
      const x = mia(c, q[0], q[1]); if (x < -c.L / 2 - 1 && d < 0.1) { if (Math.abs((q[0] - c.x) * -c.cy + (q[1] - c.y) * c.cx) < 2) break; }
      if (x < c.L / 2 && Math.abs((q[0] - c.x) * -c.cy + (q[1] - c.y) * c.cx) < 1.6 && Math.cos(q[2] - c.h) > 0.7) continue;      // viene detrás de mí
      const m = topa(c, q[0], q[1], Math.cos(q[2]), Math.sin(q[2]), q[3], q[4], z1 - (c.s + c.L / 2) + 3, 0.5); if (m < 1e8 && c.s + c.L / 2 + m > z0 - 0.5) return false;
    }
    for (const w of gente) if (w.pisa && w.pisa[Math.max(0, w.k)]) { const m = topa(c, w.x, w.y, 1, 0, 0.8, 0.8, z1 - (c.s + c.L / 2), 0.8); if (m < 1e8) return false; }
    if (l.libre) { const fin = z1 + c.L + 1.5; for (const j of N) { if (j === c || j.fin || !!j.r.bajo !== !!c.r.bajo) continue; const m = topa(c, j.x, j.y, j.cx, j.cy, j.L, j.W, fin - (c.s + c.L / 2) + 2); if (m < 1e8 && j.v < 3 && c.s + c.L / 2 + m > z0 && m < fin - (c.s + c.L / 2)) return false; } for (const q of enT(t)) { if (!!q[6].d.bajo !== !!c.r.bajo) continue; const m = topa(c, q[0], q[1], Math.cos(q[2]), Math.sin(q[2]), q[3], q[4], fin - (c.s + c.L / 2) + 2); if (m < 1e8 && q[5] < 3 && c.s + c.L / 2 + m > z0 && m < fin - (c.s + c.L / 2)) return false; } }
    return true;
  };

  // --- gente a pie ---
  const gente = [];
  for (const [ig, q] of (F.gente || []).map(q => camino(g, q)).entries()) {
    const R = compila(sim, { pts: q.pts, recto: true }); R.S = R.S; const n = Math.max(1, Math.round((q.hay || 4) * (mitad ? 0.5 : 1)));
    for (let k = 0; k < n; k++) {
      const v = (q.v || 1.25) * (0.85 + az() * 0.3), w = { modelo: GENTE[(k + ig + (az() * 4 | 0)) % 4], color: ROPA[az() * ROPA.length | 0], L: 0.5, W: 0.5, X: new Float32Array(nT).fill(NaN), Y: new Float32Array(nT), H: new Float32Array(nT), S: new Float32Array(nT), pisa: q.cruza ? new Uint8Array(nT) : null, k: 0 };
      let s = q.junta ? -(k * 0.9 + az() * 2) + (q.desde || 0) : (k + az() * 0.7) / n * R.len, m = 0, espera = 0; const lado = ((k % 3) - 1) * (q.ancho ?? 0.7) + (az() - 0.5) * 0.3, sg = q.vuelve && k % 2 ? -1 : 1; if (sg < 0 && !q.junta) s = R.len - s;
      const C = q.cruza && (sg > 0 ? q.cruza : { ...q.cruza, a: R.len - q.cruza.b, b: R.len - q.cruza.a });
      for (let i = -n0; i < nT; i++) {
        const t = i * P; let anda = v; if (C && s < C.a + 0.01 && s + v * P >= C.a - (k % 4) * 0.7) { const q2 = C.luz(t); if (q2 < (C.b - C.a) / v + 0.6) anda = 0; else if (espera++ < 4 + (k % 5) * 3) anda = 0; } else espera = 0;
        s += anda * P; m += anda * P; if (s > R.len) { if (q.una) { s = R.len; anda = 0; m -= v * P; } else s -= R.len; }
        if (i < 0) continue; const e = enR(R, sg > 0 ? s : R.len - s), h = e[2] + (sg < 0 ? Math.PI : 0); w.X[i] = e[0] - Math.sin(e[2]) * lado; w.Y[i] = e[1] + Math.cos(e[2]) * lado; w.H[i] = h; w.S[i] = anda ? m : -1 - m; if (C) w.pisa[i] = s > C.a + 0.1 && s < C.b ? 1 : 0; if (s < 0) w.X[i] = NaN;
      }
      gente.push(w);
    }
  }

  let peor = 0, frenados = 0;
  for (let k = -n0; k < nT; k++) {
    const t = k * P;
    for (const w of gente) { w.k = Math.max(0, k); w.x = w.X[w.k]; w.y = w.Y[w.k]; }
    // entran por el principio de su recorrido, si cabe
    rutas.forEach((r, i) => { if (t < prox[i] || !r.cada) return; if (van[i] >= (r.hay ? Math.ceil(r.hay * (mitad ? 0.5 : 1)) : 99)) return; if (r.hasta != null && t > r.hasta) return;
      const c = saca(i); cuerpo(c); for (const j of N) if (!j.fin && !!j.r.bajo === !!c.r.bajo && hyp(j.x - c.x, j.y - c.y) < (j.L + c.L) / 2 + 4 + c.v * 1.1 && Math.abs((j.x - c.x) * -c.cy + (j.y - c.y) * c.cx) < (j.W + c.W) / 2 + 0.5) return; for (const q of enT(t)) if (hyp(q[0] - c.x, q[1] - c.y) < (q[3] + c.L) / 2 + 12) return;
      prox[i] = t + r.cada * (mitad ? 2 : 1) * (0.55 + az() * 0.9); van[i]++; c.t0 = k; for (const x of ['X', 'Y', 'H', 'V', 'S']) c[x] = new Float32Array(nT).fill(x === 'X' ? NaN : 0); c.K = new Uint8Array(nT); N.push(c); autos.push(c); });
    // antes de que empiece la escena nadie mira: quien esté donde pasa o va a pasar un protagonista, se quita
    if (k <= 0 && k > -120) for (const d of k ? [0] : [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 5, 6]) for (const q of enT(t + d)) for (const c of N) {
      if (c.fin || !!q[6].d.bajo !== !!c.r.bajo || (d && respeta && c.v > q[5] + 1)) continue; const e = caja(c.r, Math.min(c.r.len, c.s + c.v * d), c.L); if (hyp(e[0] - q[0], e[1] - q[1]) < (c.L + q[3]) / 2 + 3 && solapan(esquinas(e[0], e[1], e[2], c.L + 1, c.W + 0.3), esquinas(q[0], q[1], q[2], q[3] + 2.5, q[4] + 0.3))) { c.fin = true; van[c.i]--; }
    }
    if (k <= 0) for (let i = N.length - 1; i >= 0; i--) if (N[i].fin) N.splice(i, 1);
    const prot = enT(t), fut = respeta ? [0.5, 1, 1.5, 2, 2.6, 3.2].map(d => [d, enT(t + d)]) : [[0.4, enT(t + 0.4)]];
    for (const c of N) {
      const R = c.r, f = c.s + c.L / 2, mira = 14 + c.v * 3.2; let v0 = c.vm; const D = DE[c.tipo]; if (R.lim) for (const q of R.lim) if (f > q.a - 2 && c.s - c.L / 2 < q.b) v0 = Math.min(v0, q.v);
      for (let q = 0; q <= 30; q += 2.5) { const i = Math.min(R.n - 1, Math.round((c.s + q) / R.ds)); v0 = Math.min(v0, Math.sqrt(R.VK[i] * R.VK[i] + 2 * 1.5 * q)); }
      let gap = 1e9, vL = 0; const ante = (d, v) => { const s = 2.0 + Math.max(0, c.v * 1.15 + c.v * (c.v - v) / (2 * Math.sqrt(D.a * 2.2))), s2 = 2.0 + Math.max(0, vL === null ? 0 : c.v * 1.15 + c.v * (c.v - vL) / (2 * Math.sqrt(D.a * 2.2))); if (gap > 1e8 || s / Math.max(d, 0.3) > s2 / Math.max(gap, 0.3)) { gap = d; vL = v; } };
      const lejos = mira + c.L + 8; for (const j of N) { const jx = j.x - c.x, jy = j.y - c.y; if (jx > lejos || jx < -lejos || jy > lejos || jy < -lejos || j === c || j.fin || !!j.r.bajo !== !!c.r.bajo || jx * c.cx + jy * c.cy < -8) continue; const d = topa(c, j.x, j.y, j.cx, j.cy, j.L, j.W, mira); if (d < 1e8) ante(d, Math.max(0, j.v * (j.cx * c.cx + j.cy * c.cy))); }
      for (const q of prot) { if (!!q[6].d.bajo !== !!c.r.bajo) continue; const d = topa(c, q[0], q[1], Math.cos(q[2]), Math.sin(q[2]), q[3], q[4], mira, 0.3); if (d < 1e8) ante(d, Math.max(0, q[5] * Math.cos(q[2] - c.h))); }
      for (const [dt, l] of fut) for (const q of l) { if (!!q[6].d.bajo !== !!c.r.bajo || q[6].D && Math.cos(q[2] - c.h) < -0.5) continue; const d = topa(c, q[0], q[1], Math.cos(q[2]), Math.sin(q[2]), q[3], q[4], mira, 0.3); if (d > 1e8) continue; const v = c.v * dt; if (v < d - 5 || v > d + q[3] + c.L + 4) continue; ante(Math.max(d, 1), Math.max(0, q[5] * Math.cos(q[2] - c.h))); }
      for (const w of gente) if (w.pisa && w.pisa[w.k]) { const d = topa(c, w.x, w.y, 1, 0, 0.5, 0.5, mira, 0.7); if (d < 1e8) ante(Math.max(0.2, d - 1), 0); }
      for (const q of R.tapon) if (t >= (q.desde ?? -1e9) && t < q.hasta && f <= q.s + 0.5) ante(Math.max(0.2, q.s - f + 2), 0);
      // líneas: ceda y semáforo
      c.espera = false;
      for (const l of R.lineas) {
        if (f > l.s + 0.5 || l.s - f > mira || c.paso === l) continue; const hueco = l.s - f, fren = c.v * c.v / (2 * 2.6); let para = false;
        if (l.tipo === 'sem') { const z = l.fn(t); if (z === 'rojo' || (z === 'ambar' && fren < hueco)) para = true; }
        if (!para && hueco < 3 + c.v * 1.4) { if (cabe(c, l, t)) { if (hueco < 1.2 + c.v * 0.25) c.paso = l; } else para = true; } else if (!para && l.tipo === 'ceda') v0 = Math.min(v0, Math.sqrt(4 * 4 + 2 * 1.4 * Math.max(0, hueco - 3)));
        if (para && fren < hueco + 2.5) { ante(Math.max(0.15, hueco + 1.6), 0); c.espera = true; } break;
      }
      const s = 2.0 + Math.max(0, c.v * 1.15 + c.v * (c.v - vL) / (2 * Math.sqrt(D.a * 2.2))); let a = D.a * (1 - (c.v / Math.max(v0, 0.1)) ** 4 - (gap < 1e8 ? (s / Math.max(gap, 0.2)) ** 2 : 0)); if (gap < 1.0) a = Math.min(a, -c.v / P);
      c.na = lim(a, -7.5, D.a);
    }
    for (const c of N) {
      c.a = c.na; let v = Math.max(0, c.v + c.a * P); if (v < 0.12 && c.a < 0.25) v = 0; if (k > 0) peor = Math.min(peor, (v - c.v) / P); c.s += (c.v + v) / 2 * P; c.v = v; cuerpo(c);
      c.fren = c.a < -0.7 || (v < 0.4 && c.a < 0.3) ? 6 : Math.max(0, (c.fren || 0) - 1); let q = c.fren ? 1 : 0; for (const i of c.r.ints) if (c.s >= i.a && c.s <= i.b) q |= i.lado === 'izq' ? 2 : 4; c.luz = q;
      if (c.s > c.r.len - c.L / 2 - 0.5) { c.fin = true; van[c.i]--; } if (k >= 0) { if (!c.fin) guarda(c, k); }
    }
    for (let i = N.length - 1; i >= 0; i--) if (N[i].fin) N.splice(i, 1);
  }
  const vivos = autos.filter(c => { for (let k = 0; k < nT; k++) if (c.X[k] === c.X[k]) return true; return false; }).map(c => ({ tipo: c.tipo, modelo: c.modelo, color: c.color, L: c.L, W: c.W, ruta: c.r.id, bajo: !!c.r.bajo, X: c.X, Y: c.Y, H: c.H, V: c.V, S: c.S, luz: c.K }));
  return { dt: P, nT, dur, autos: vivos, gente: gente.map(({ modelo, color, L, W, X, Y, H, S, pisa }) => ({ modelo, color, L, W, X, Y, H, S, pisa })), peor };
}
// dónde está en el instante t (entre dos casillas), o null si no está en la calle
export function sitio(a, t, dt = P, o = []) {
  const f = Math.max(0, t / dt), i = Math.min(a.X.length - 2, f | 0), k = Math.min(1, f - i), x = a.X[i]; if (x !== x) return null; const n = a.X[i + 1] === a.X[i + 1] ? i + 1 : i;
  let dh = a.H[n] - a.H[i]; dh -= Math.round(dh / (2 * Math.PI)) * 2 * Math.PI; o[0] = x + (a.X[n] - x) * k; o[1] = a.Y[i] + (a.Y[n] - a.Y[i]) * k; o[2] = a.H[i] + dh * k; o[3] = a.V ? a.V[i] + (a.V[n] - a.V[i]) * k : 0; const s0 = a.S[i], s1 = a.S[n]; o[4] = s0 >= 0 && s1 >= 0 ? s0 + (s1 - s0) * k : s0; o[5] = a.luz ? a.luz[i] : 0; return o;
}
// el de una escena y una versión (se calcula una vez)
const HECHOS = new WeakMap();
export function traficoDe(sim, esc, v, op = {}) { const F = v && v.fondo ? { ...esc.fondo, ...v.fondo } : esc.fondo; if (!F) return null; let h = HECHOS.get(sim); if (!h) HECHOS.set(sim, h = {}); const k = op.mitad ? 'm' : 'e'; return h[k] || (h[k] = creaTrafico(sim, esc, F, op)); }

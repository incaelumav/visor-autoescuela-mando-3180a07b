// mundo_abierto.js — «La manzana»: un barrio entero para conducir de calle en calle, con tráfico que no se acaba y sucesos que van pasando solos.
// Es el hermano grande de mundo_libre.js (un solo cruce) y ofrece lo mismo hacia fuera, para que libre.js valga con los dos. Sin three.js: se prueba en Node (prueba_abierto.mjs).
//   creaAbierto({ esc, nivel, semilla, yo }) → { sim, yo, w, paso(dt, mandos), avisos, retrocede(s), ponInter(l), luz(nudo, brazo, t), … }
// El sitio (cruces, calles, casas, aparcados) sale de lugar_manzana.js. Cada vehículo recorre un cruce de mitad de calle a mitad de calle y elige el siguiente al llegar.
// Sucesos: ver SUCESOS. Salen de situaciones que ya están en las escenas sueltas; aquí pasan sobre la marcha, cerca de quien conduce y siempre con sitio para evitarlos a 30 km/h.
// Reglas que se vigilan: las de mundo_libre.js y, además, salida de glorieta (RGC art. 109), 1,5 m al adelantar bicis (85), vehículos en servicio de urgencia (69). PENDIENTE DE REVISAR POR UN PROFESOR DE AUTOESCUELA.
import { TIPOS, pos, esquinas, solapan, geomDe, wrap } from './sim.js?v=878f00c0b1';
import { geomCruce, creaRutaCruce } from './cruces.js?v=878f00c0b1';
import { NUDOS, CALLES, PLAZAS, APARCADOS, CASAS_MANZANA, POSTES, PIE, GLO, CANTO, BAHIA, vecino, mitad, nombreCalle, P, enCalzada } from './lugar_manzana.js?v=878f00c0b1';
import { PASO, MEMORIA, AVISOS as AV0 } from './mundo_libre.js?v=878f00c0b1';
const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]], hyp = Math.hypot, lim = (x, a, b) => Math.max(a, Math.min(b, x)), KMH = 3.6, FUERA = -900, ss = t => { t = lim(t, 0, 1); return t * t * (3 - 2 * t); }, GIRO = { der: 1, recto: 2, izq: 3, vuelta: 4 }, LIMITE = 30, LEJOS = 128;
export const NIVELES_AB = { poco: { coches: 8, gente: 7 }, normal: { coches: 12, gente: 11 }, mucho: { coches: 16, gente: 15 } };
export const AVISOS = { ...AV0, salidaG: 'Sales de la glorieta sin avisar', bici: 'Has pasado muy cerca de la bici', bienBici: 'Bien: 1,5 m con la bici', estorbaAmb: 'No dejas pasar a la ambulancia', sirena: 'Se oye una ambulancia detrás', lluvia: 'Se ha puesto a llover', escampa: 'Ha dejado de llover' };
// k: { nombre: cómo se llama, bien: qué se dice si se ha resuelto, por: la idea }
export const SUCESOS = {
  balon: { nombre: 'Un balón y un niño', bien: 'Bien: detrás del balón venía un niño', por: 'Si ves un balón, frena antes de ver a nadie.' },
  movil: { nombre: 'Cruza mirando el móvil', bien: 'Bien: lo has visto venir', por: 'Cruzaba por donde no debía, pero había que frenar igual.' },
  perro: { nombre: 'Un perro suelto', bien: 'Bien: has frenado sin dar un volantazo', por: 'Se frena recto; esquivar puede llevarte contra otro.' },
  mayor: { nombre: 'Una persona mayor cruza despacio', bien: 'Bien: le has dado su tiempo', por: 'Quien va despacio necesita más tiempo, aunque cruce mal.' },
  frenazo: { nombre: 'Frenazo delante', bien: 'Bien: llevabas distancia', por: 'La distancia es lo que te da tiempo cuando el de delante clava el freno.' },
  sale: { nombre: 'Sale un coche aparcado', bien: 'Bien: lo has visto salir', por: 'Un intermitente en un coche aparcado avisa de que va a salir.' },
  salta: { nombre: 'Se salta su señal', bien: 'Bien: tenías preferencia y aun así has mirado', por: 'La preferencia no frena a nadie: mira siempre.' },
  ambulancia: { nombre: 'Una ambulancia con prisa', bien: 'Bien: le has dejado sitio', por: 'Apártate a la derecha y para si hace falta.' },
  doblefila: { nombre: 'Furgoneta en doble fila', bien: 'Bien pasada la furgoneta', por: 'Primero pasan los que vienen de frente: vas por su carril.' },
  averia: { nombre: 'Coche averiado', bien: 'Bien pasado el averiado', por: 'La luz amarilla del techo avisa de lejos.' },
  obra: { nombre: 'Trabajos en la calle', bien: 'Bien pasada la obra', por: 'Despacio: puede haber gente trabajando.' },
};
const LEVES = new Set(['olvida', 'parado', 'lluvia', 'escampa', 'sirena']), BUENOS = new Set(['bienStop', 'bienInter', 'bienPeaton', 'bienCede', 'bienBici', 'bienSuceso']);
const COLORES = [0xd6453a, 0xe9e9ee, 0x22242a, 0x8a8f98, 0x3aa655, 0xc9ccd2, 0x2b3f63, 0xb8b0a0, 0x6a1f24, 0xe0b040];
const azar = s => () => { s.r = (s.r + 0x6D2B79F5) | 0; let t = Math.imul(s.r ^ (s.r >>> 15), 1 | s.r); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const dentroDe = (Q, x, y) => { let d = false; for (let i = 0, j = Q.length - 1; i < Q.length; j = i++) if ((Q[i][1] > y) !== (Q[j][1] > y) && x < (Q[j][0] - Q[i][0]) * (y - Q[i][1]) / (Q[j][1] - Q[i][1]) + Q[i][0]) d = !d; return d; };

// ---------- la red: se calcula una vez ----------
function linea(pts, ds) {      // un recorrido con puntos cada ds metros
  const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + hyp(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const len = cum[cum.length - 1], nS = Math.floor(len / ds) + 1, X = new Float32Array(nS), Y = new Float32Array(nS), H = new Float32Array(nS);
  for (let i = 0, j = 0; i < nS; i++) { const s = i * ds; while (j < cum.length - 2 && cum[j + 1] < s) j++; const f = (s - cum[j]) / Math.max(1e-9, cum[j + 1] - cum[j]); X[i] = pts[j][0] + (pts[j + 1][0] - pts[j][0]) * f; Y[i] = pts[j][1] + (pts[j + 1][1] - pts[j][1]) * f; }
  for (let i = 0; i < nS; i++) { const a = Math.max(0, i - 1), b = Math.min(nS - 1, i + 1); H[i] = Math.atan2(Y[b] - Y[a], X[b] - X[a]); }
  return { X, Y, H, ds, len, nS };
}
function redondea(K, R) { const o = [K[0]]; for (let i = 1; i < K.length - 1; i++) { const p = K[i], r = Array.isArray(R) ? R[i - 1] : R, ha = q => { const l = hyp(q[0] - p[0], q[1] - p[1]) || 1, f = Math.min(r, l * 0.48) / l; return [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f]; }, a = ha(K[i - 1]), z = ha(K[i + 1]); for (let k = 0; k <= 10; k++) { const t = k / 10, w = 1 - t; o.push([w * w * a[0] + 2 * w * t * p[0] + t * t * z[0], w * w * a[1] + 2 * w * t * p[1] + t * t * z[1]]); } } o.push(K[K.length - 1]); return o; }
const G = NUDOS.map(N => {
  const falta = [0, 1, 2, 3].filter(q => !N.hay[q]), g = geomCruce({ forma: falta.length === 1 ? 'T' : 'cruz', falta: falta.length === 1 ? falta[0] : undefined, carriles: 1, senal: N.senal, pasos: N.pasos, ...(N.luces ? { semaforo: { ciclo: N.luces, t0: N.t0 || 0 } } : {}) });
  return { ...g, hay: q => N.hay[q], ...(N.tipo === 'glorieta' ? { caja: [13, 13, 13, 13], aLin: Array(4).fill(GLO.linea), aPaso: Array(4).fill(GLO.paso) } : {}) };
});
const MV = [];      // recorridos de los vehículos: de la mitad de una calle a la mitad de otra, por un cruce
for (const N of NUDOS) for (const q of [0, 1, 2, 3]) if (N.hay[q]) for (const gira of ['recto', 'der', 'izq', 'vuelta']) {
  const q2 = (q + GIRO[gira]) % 4, g = G[N.n]; if (!N.hay[q2] || (gira === 'vuelta' && N.tipo !== 'glorieta')) continue; let ru;
  if (N.tipo === 'glorieta') {
    const R = GLO.carril, k = 38 * Math.PI / 180, t0 = q * Math.PI / 2, t1 = t0 + GIRO[gira] * Math.PI / 2, E = (a, b, qq) => P(N, qq, a, b), en = t => [N.x + R * Math.cos(t), N.y + R * Math.sin(t)], pts = [E(mitad(q), 1.75, q)], bz = (A, B, C, D) => { for (let i = 0; i <= 14; i++) { const t = i / 14, u = 1 - t; pts.push([0, 1].map(c => u * u * u * A[c] + 3 * u * u * t * B[c] + 3 * u * t * t * C[c] + t * t * t * D[c])); } };
    const e = en(t0 + k), s = en(t1 - k); bz(E(18.5, 1.75, q), E(14.5, 1.75, q), [e[0] + Math.sin(t0 + k) * 4, e[1] - Math.cos(t0 + k) * 4], e); for (let t = t0 + k + 0.06; t < t1 - k; t += 0.06) pts.push(en(t)); bz(s, [s[0] - Math.sin(t1 - k) * 4, s[1] + Math.cos(t1 - k) * 4], E(14.5, -1.75, q2), E(18.5, -1.75, q2)); pts.push(E(mitad(q2), -1.75, q2));
    ru = linea(pts, 0.25); const r = i => hyp(ru.X[i] - N.x, ru.Y[i] - N.y); let i = 0; while (r(i) > GLO.linea + 0.1) i++; ru.sLin = i * 0.25; while (r(i) > 13) i++; ru.sCaja0 = i * 0.25; i++; while (r(i) < 13) i++; ru.sCaja1 = i * 0.25; ru.ints = [{ a: gira === 'der' ? ru.sLin - 26 : ru.sCaja1 - 15, b: ru.sCaja1 + 6, lado: 'der' }];
  } else {
    const M0 = mitad(q) - g.Rout - g.L0, M1 = mitad(q2) - g.Rout - g.L0; ru = creaRutaCruce(g, { entra: q, gira, desde: M0, hasta: M1, ...(N.tipo === 'curva' ? { int: false, radio: gira === 'der' ? 10.25 : 13.75 } : {}) }); for (let i = 0; i < ru.nS; i++) { ru.X[i] += N.x; ru.Y[i] += N.y; }
  }
  const n = ru.nS, V = new Float32Array(n); for (let i = 0; i < n; i++) { const a = Math.max(0, i - 6), b = Math.min(n - 1, i + 6), k = Math.abs(wrap(ru.H[b] - ru.H[a])) / ((b - a) * ru.ds); V[i] = Math.min(LIMITE / KMH * 0.97, Math.sqrt(2.2 / Math.max(k, 1e-4))); } for (let i = n - 2; i >= 0; i--) V[i] = Math.min(V[i], Math.sqrt(V[i + 1] ** 2 + 2 * 1.7 * ru.ds));
  const pasos = []; for (const p of N.pasos) { const u = DIRS[p], aC = g.aPaso[p] + 2; for (let i = 1; i < n; i++) { const X = ru.X[i] - N.x, Y = ru.Y[i] - N.y, a0 = (ru.X[i - 1] - N.x) * u[0] + (ru.Y[i - 1] - N.y) * u[1] - aC, a1 = X * u[0] + Y * u[1] - aC, b = -X * u[1] + Y * u[0]; if (a0 * a1 <= 0 && a0 !== a1 && Math.abs(b) < 4) { pasos.push({ q: p, s: i * ru.ds, b }); break; } } }
  MV.push({ ru, n: N.n, q, q2, gira, V, pasos, i: MV.length, curva: N.tipo === 'curva', peso: gira === 'recto' ? 1.7 : gira === 'vuelta' ? 0.12 : 1 });
}
const SALEN = MV.map(R => { const Z = vecino(NUDOS[R.n], R.q2); return MV.filter(B => B.n === Z.n && B.q === (R.q2 + 2) % 4).map(B => B.i); });      // por dónde se puede seguir
const CF = MV.map(A => { const o = {}; for (const B of MV) {      // dónde se cruzan dos caminos del mismo cruce: de qué metro a qué metro de cada uno
  if (B.n !== A.n || A.q === B.q || A.curva) continue; const a = A.ru, b = B.ru, i0 = Math.floor((a.sLin - 1) / a.ds), i1 = Math.min(a.nS - 1, Math.ceil((a.sCaja1 + 9) / a.ds)), j0 = Math.floor((b.sLin - 1) / b.ds), j1 = Math.min(b.nS - 1, Math.ceil((b.sCaja1 + 9) / b.ds)); let a0 = 1e9, a1 = -1, b0 = 1e9, b1 = -1;
  for (let i = i0; i <= i1; i += 2) for (let j = j0; j <= j1; j += 2) if (hyp(a.X[i] - b.X[j], a.Y[i] - b.Y[j]) < 2.1) { a0 = Math.min(a0, i * a.ds); a1 = Math.max(a1, i * a.ds); b0 = Math.min(b0, j * b.ds); b1 = Math.max(b1, j * b.ds); }
  if (a1 >= 0) o[B.i] = { a0, a1, b0, b1, junta: A.q2 === B.q2 }; } return o; });
// por dónde anda la gente: también de mitad de calle a mitad de calle, cruzando por un paso o doblando la esquina
const PR = [];
for (const N of NUDOS) for (const q of [0, 1, 2, 3]) if (N.hay[q]) for (const sg of [1, -1]) {
  const M = mitad(q), g = G[N.n], ini = P(N, q, M, sg * PIE);
  if (N.pasos.includes(q)) { const aC = g.aPaso[q] + 2, ru = linea(redondea([ini, P(N, q, aC, sg * PIE), P(N, q, aC, -sg * PIE), P(N, q, M, -sg * PIE)], 1), 0.1), b = i => (-(ru.X[i] - N.x) * DIRS[q][1] + (ru.Y[i] - N.y) * DIRS[q][0]) * sg; let i = 0; while (b(i) > 4.6) i++; ru.sLin = i * 0.1; while (b(i) > 4) i++; ru.sCaja0 = i * 0.1; while (b(i) > -4) i++; ru.sCaja1 = i * 0.1; ru.aC = aC; ru.pie = true; PR.push({ ru, n: N.n, q, sg, cruza: 1, fin: [q, -sg], i: PR.length }); }
  let k = 1; while (!N.hay[(q + sg * k + 4) % 4]) k++; const q2 = (q + sg * k + 4) % 4, fin = P(N, q2, mitad(q2), -sg * PIE), esq = (a, b) => P(N, q, a, sg * b); let pts, R;
  if (k === 2) { pts = [ini, fin]; R = 1; } else if (k === 3) { pts = [ini, esq(-PIE, PIE), fin]; R = 19.8; } else if (N.tipo === 'glorieta') { pts = [ini, esq(15.6, PIE), esq(PIE, 15.6), fin]; R = 3; } else { pts = [ini, esq(PIE, PIE), fin]; R = N.tipo === 'curva' ? 4.2 : 1.2; }
  const ru = linea(redondea(pts, R), 0.1); Object.assign(ru, { sLin: 1e9, sCaja0: 1e9, sCaja1: 1e9, pie: true }); PR.push({ ru, n: N.n, q, sg, cruza: 0, fin: [q2, -sg], i: PR.length });
}
const SIGUE = PR.map(p => { const N = NUDOS[p.n], Z = vecino(N, p.fin[0]), q = (p.fin[0] + 2) % 4; return PR.filter(o => o.n === Z.n && o.q === q && o.sg === -p.fin[1]).map(o => o.i); });
const CAJAS = CASAS_MANZANA.map(c => ({ P: c[2], x0: Math.min(...c[2].map(q => q[0])), x1: Math.max(...c[2].map(q => q[0])), y0: Math.min(...c[2].map(q => q[1])), y1: Math.max(...c[2].map(q => q[1])) }));
const TUR = TIPOS.turismo, APAR = APARCADOS.map(([x, y, h]) => ({ x, y, e: esquinas(x, y, h, 4.2, 1.72) }));
const rango = (g, q) => (g.senal[q] === 'stop' || g.senal[q] === 'ceda' ? 1 : 0);
// ¿tiene B preferencia sobre A? En la glorieta solo la tiene quien ya está dentro
function manda(B, A) {
  const g = G[A.n]; if (NUDOS[A.n].tipo === 'glorieta') return false; if (g.luces) return A.gira === 'izq' && (A.q + 2) % 4 === B.q && B.gira !== 'izq';
  const ra = rango(g, A.q), rb = rango(g, B.q); if (ra !== rb) return ra > rb; if ((A.q + 2) % 4 === B.q) return A.gira === 'izq' && B.gira !== 'izq';
  if (A.gira === 'izq' && ra === 0 && g.senal.some(Boolean)) return true; return B.q === (A.q + 1) % 4;
}
export const RED = { MV, PR, G, SALEN, SIGUE, CF };

export function creaAbierto({ esc, nivel = 'normal', semilla = 7, yo: dYo = {}, sucesos = true }) {
  const N = NIVELES_AB[nivel] || NIVELES_AB.normal;
  const w = { r: semilla | 0, t: 0, brazo: -1, nudo: -1, tInter: 0, inter: '', ultInter: '', ultLado: 0, stop: 0, choque: 0, fin: 0, cruces: 0, faltas: 0, espera: 0, prox: 0, sucesos: 0, resueltos: 0, su: null, ultSu: '', lluvia: 0, mete: 0 }, al = azar(w), entre = (a, b) => a + (b - a) * al();

  // ---------- los actores ----------
  const H = [], A = [], haz = (d, x) => { const a = { d, T: TIPOS[d.tipo], m: {}, S: new Float32Array(2), V: new Float32Array(2), AC: new Float32Array(2), choque: -1, ru: MV[0].ru, ...x }; A.push(a); return a; };
  const yo = haz({ id: 'A', nombre: 'Tú', tipo: 'turismo', modelo: 'peugeot_308', color: 0x2f6fde, ...dYo }, { mio: true });
  const TP = ['turismo', 'turismo', 'ciclista', 'turismo', 'furgo', 'turismo', 'moto', 'turismo', 'turismo', 'furgo', 'policia', 'turismo', 'ciclista', 'turismo', 'moto', 'turismo'].slice(0, N.coches), coches = TP.map((tipo, i) => haz({ id: 'V' + (i + 1), nombre: TIPOS[tipo].nombre, tipo, color: COLORES[i % COLORES.length], ...(tipo === 'policia' ? { urgencia: false } : {}) }, { auto: true, bici: tipo === 'ciclista' }));
  const sale = haz({ id: 'S1', nombre: 'El que sale', tipo: 'turismo', modelo: 'ibiza_1996', color: 0xb8b0a0 }, { auto: true, especial: true }), amb = haz({ id: 'AM', nombre: 'Ambulancia', tipo: 'ambulancia', color: 0xffffff }, { auto: true, especial: true, amb: true }); coches.push(sale, amb);
  const gente = Array.from({ length: N.gente }, (_, i) => haz({ id: 'P' + (i + 1), nombre: 'Peatón', tipo: i % 9 === 4 ? 'peaton_perro' : 'peaton', color: COLORES[(i * 3) % COLORES.length] }, { pie: true, ru: PR[0].ru }));
  const FIG = { balon: haz({ id: 'N1', nombre: 'Niño', tipo: 'peaton', modelo: 'nino', color: 0xe0b040 }, { pie: true, ru: PR[0].ru, suelto: 2.5 }), movil: haz({ id: 'N2', nombre: 'Peatón con el móvil', tipo: 'peaton', modelo: 'adulto3', color: 0x2b3f63 }, { pie: true, ru: PR[0].ru, suelto: 1.55 }), mayor: haz({ id: 'N3', nombre: 'Persona mayor', tipo: 'peaton', modelo: 'mayor', color: 0x8a8f98 }, { pie: true, ru: PR[0].ru, suelto: 0.95 }), perro: haz({ id: 'N4', nombre: 'Perro', tipo: 'perro', color: 0x8a6a48 }, { pie: true, ru: PR[0].ru, suelto: 4.2 }) }, sueltos = Object.values(FIG);
  const est = [haz({ id: 'F1', nombre: 'Furgoneta en doble fila', tipo: 'furgo', color: 0xe9e9ee }, { est: 'doblefila' }), haz({ id: 'B1', nombre: 'Coche averiado', tipo: 'turismo', modelo: 'megane2', color: 0x6a1f24 }, { est: 'averia' }), haz({ id: 'O1', nombre: 'Trabajos en la calle', tipo: 'conservacion', color: 0xf2a01e }, { est: 'obra' })];
  const cuerpos = [yo, ...coches, ...est], moviles = A;

  const caja = (a, m = a.m) => esquinas(m.x, m.y, m.h, a.T.L, a.T.W), guarda = (a, t = entre(0.3, 1.6)) => { a.m = { fuera: 1, x: FUERA, y: FUERA, h: 0, v: 0, a: 0, s: 0, r: 0, r2: null, lt: 0, rod: 0, t0: w.t + t }; };
  const cruzado = (x, y, dx, dy, max) => { let m = max; const X = x + dx * max, Y = y + dy * max; for (const c of CAJAS) { if ((X < c.x0 && x < c.x0) || (X > c.x1 && x > c.x1) || (Y < c.y0 && y < c.y0) || (Y > c.y1 && y > c.y1)) continue; for (let i = 0, j = c.P.length - 1; i < c.P.length; j = i++) { const a = c.P[j], b = c.P[i], ex = b[0] - a[0], ey = b[1] - a[1], den = dx * ey - dy * ex; if (Math.abs(den) < 1e-9) continue; const t = ((a[0] - x) * ey - (a[1] - y) * ex) / den, u = ((a[0] - x) * dy - (a[1] - y) * dx) / den; if (t > 0 && t < m && u >= 0 && u <= 1) m = t; } } return m; };
  // ¿se ve desde donde está quien conduce? (dos rayos: al centro y a un lado)
  const seVe = (x, y) => { const m = yo.m, d = hyp(x - m.x, y - m.y); if (d < 20) return true; if (d > 118) return false; for (const o of [-2.5, 2.5]) { const nx = -(y - m.y) / d * o, ny = (x - m.x) / d * o, dx = x + nx - m.x, dy = y + ny - m.y, l = hyp(dx, dy); if (cruzado(m.x, m.y, dx / l, dy / l, l) > l - 0.5) return true; } return false; };
  const libreEn = (x, y, r, menos) => [...cuerpos, ...gente].every(o => o === menos || o.m.fuera || hyp(o.m.x - x, o.m.y - y) > (o.pie ? 3 : r));

  // ---------- dónde está cada vehículo ----------
  const tramo = (m, s) => { const R = MV[m.r].ru; return s <= R.len || m.r2 == null ? pos(R, s) : pos(MV[m.r2].ru, s - R.len); };
  const bulto = (m, s) => { const e = m.esq; return !e ? 0 : -3.15 * (s < e.a ? ss((s - e.a + 9) / 9) : s < e.b ? 1 : 1 - ss((s - e.b) / 7)); };      // el rodeo a un vehículo parado
  const posA = (m, s) => { const p = tramo(m, s), o = m.lt + bulto(m, s); return o ? [p[0] + Math.sin(p[2]) * o, p[1] - Math.cos(p[2]) * o, p[2]] : p; };
  const coloca = (a, dl = 0, ds = 1) => { const m = a.m, p = posA(m, m.s); m.x = p[0]; m.y = p[1]; m.h = p[2]; if (m.esq) { const p0 = posA(m, m.s - 0.6), p1 = posA(m, m.s + 0.6); m.h = Math.atan2(p1[1] - p0[1], p1[0] - p0[0]); } if (dl && ds > 0.004) m.h -= Math.atan(lim(dl / ds, -0.4, 0.4)) * (a.amb ? 0.4 : 0.8); a.ru = MV[m.r].ru; };
  const enN = (m, n) => (MV[m.r].n === n ? [MV[m.r], m.s] : m.r2 != null && MV[m.r2].n === n ? [MV[m.r2], m.s - MV[m.r].ru.len] : null);
  const elige = i => { const l = SALEN[i]; let q = 0; for (const k of l) q += MV[k].peso; q *= al(); for (const k of l) if ((q -= MV[k].peso) <= 0) return k; return l[0]; };
  const nuevo = (r, s, v) => ({ r, r2: elige(r), s, v, a: 0, rod: 0, hecho: 0, tEsp: 0, tQ: 0, reac: 0, tarda: entre(0.45, 0.85), bravo: entre(0.87, 1.06), tras: 0, lt: 0, esq: null, x: 0, y: 0, h: 0, volante: 0, freno: 0 });
  function entraCoche(a, dentro) {
    for (let k = 0; k < 14; k++) {
      const r = Math.floor(al() * MV.length), R = MV[r], s = entre(4, R.ru.sLin - 11); if (R.gira === 'vuelta' || (a.bici && k < 10 && hyp(R.ru.X[0], R.ru.Y[0]) < 0)) continue; const p = pos(R.ru, s), d = hyp(yo.m.x - p[0], yo.m.y - p[1]);
      if (d > 115 || d < (dentro ? 20 : 34) || !libreEn(p[0], p[1], 15, a) || (!dentro && seVe(p[0], p[1]))) continue;
      a.m = nuevo(r, s, a.bici ? 4 : 6); if (a.bici) a.m.lt = 0.75; coloca(a); return true;
    }
    a.m.t0 = w.t + 0.4; return false;
  }
  function entraPeaton(a, dentro) {
    for (let k = 0; k < 14; k++) {
      const i = Math.floor(al() * PR.length), R = PR[i], s = entre(0, R.cruza ? R.ru.sLin - 2 : R.ru.len - 1), p = pos(R.ru, s), d = hyp(yo.m.x - p[0], yo.m.y - p[1]);
      if (d > 95 || d < (dentro ? 9 : 30) || !libreEn(p[0], p[1], 3, a) || (!dentro && seVe(p[0], p[1]))) continue;
      a.m = { p: i, s, v: 1.3, a: 0, anda: a.d.tipo === 'peaton' ? entre(1.15, 1.6) : 1.15, fase: R.cruza ? 0 : 4, mira: 0, conf: al() < 0.55 ? 1 : 0, prisa: 0, roto: 0, x: p[0], y: p[1], h: p[2], z: 0.15, rod: 0 }; a.ru = R.ru; return true;
    }
    a.m.t0 = w.t + 0.4; return false;
  }

  // ---------- el sitio ----------
  const enCasa = (x, y) => CAJAS.some(c => x > c.x0 && x < c.x1 && y > c.y0 && y < c.y1 && dentroDe(c.P, x, y));
  const GRANDES = [[NUDOS[5].x, NUDOS[5].y, 1.7, 'el centro de la glorieta'], [0, 40, 2.3, 'la fuente']];
  const muro = (x, y) => { if (enCasa(x, y)) return 'un edificio'; if (Math.abs(x) > 158 || Math.abs(y) > 103) return 'un edificio'; for (const o of GRANDES) if (hyp(x - o[0], y - o[1]) < o[2]) return o[3]; return ''; };
  // farolas, árboles y señales: van contra los lados del coche, no solo contra las esquinas
  const poste = (x, y, h) => { const c = Math.cos(h), s = Math.sin(h); for (const o of POSTES) { const dx = o[0] - x, dy = o[1] - y; if (Math.abs(dx) > 4 || Math.abs(dy) > 4) continue; if (Math.abs(dx * c + dy * s) < yo.T.L / 2 + o[2] - 0.06 && Math.abs(-dx * s + dy * c) < yo.T.W / 2 + o[2] - 0.06) return o[3]; } return ''; };
  const apar = (x, y, h) => { let E = null; for (const o of APAR) if (Math.abs(o.x - x) < 5 && Math.abs(o.y - y) < 5) { E ||= esquinas(x, y, h, yo.T.L * 0.97, yo.T.W * 0.95); if (solapan(E, o.e)) return 'un coche aparcado'; } return ''; };
  const estorba = (x, y, h) => { for (const p of esquinas(x, y, h, yo.T.L * 0.96, yo.T.W * 0.94)) { const m = muro(p[0], p[1]); if (m) return m; } return poste(x, y, h) || apar(x, y, h); };
  // en qué brazo de qué cruce se está (el más cercano) y si se va hacia él
  const cercano = (x, y) => { const i = x < -90 ? 0 : x < 0 ? 1 : x < 90 ? 2 : 3, j = y < -40 ? 0 : y < 40 ? 1 : 2; return NUDOS[j * 4 + i]; };
  const brazoDe = (x, y, h) => { const Z = cercano(x, y), g = G[Z.n], X = x - Z.x, Y = y - Z.y; for (const q of [0, 1, 2, 3]) if (Z.hay[q]) { const u = DIRS[q], a = X * u[0] + Y * u[1], b = -X * u[1] + Y * u[0]; if (a > g.caja[q] && Math.abs(b) < 6.5) return { n: Z.n, q, a, b, hacia: -(Math.cos(h) * u[0] + Math.sin(h) * u[1]) }; } return null; };
  // la calle por la que va quien conduce: a = metros desde el primer cruce, dir = +1 si se aleja de él, der = a qué lado (signo de b) le queda su derecha
  const calleYo = () => { const m = yo.m, B = brazoDe(m.x, m.y, m.h); if (!B || Math.abs(B.hacia) < 0.8) return null; const Z = NUDOS[B.n], c = CALLES.find(k => (k.N === Z && k.q === B.q) || (k.Z === Z && (k.q + 2) % 4 === B.q)), del = c.N === Z, a = del ? B.a : c.L - B.a, dir = (B.hacia < 0) === del ? 1 : -1; return { c, a, dir, der: -dir, b: (del ? B.b : -B.b) * -dir, B }; };
  const enCalle = (c, a, b) => P(c.N, c.q, a, b);

  // ---------- lo que se avisa ----------
  const avisos = [], ult = {}, avisa = (k, x) => { if (ult[k] != null && w.t - ult[k] < (BUENOS.has(k) ? 3 : 4) && w.t >= ult[k] && k !== 'bienSuceso') return; ult[k] = w.t; const bien = BUENOS.has(k), leve = LEVES.has(k); if (!bien && !leve) { w.faltas++; w.malo = 1; } avisos.push({ t: w.t, k, bien, leve, txt: AVISOS[k], ...x }); };

  // ---------- quien conduce (igual que en mundo_libre.js; con lluvia, frena y gira peor) ----------
  const batalla = yo.T.L * 0.6, giroMax = 34 * Math.PI / 180;
  function conduce(dt, k) {
    const m = yo.m; if (m.roto) return desliza(yo, dt);
    const gas = k.gas || 0, atras = k.atras || 0, giro = lim(k.giro || 0, -1, 1), v0 = m.v, ag = 1 - 0.32 * w.lluvia;
    if (k.vol != null) m.vol += lim(k.vol - m.vol, -dt * 4, dt * 4); else if (giro) m.vol = lim(m.vol + giro * dt * (m.vol * giro < 0 ? 3.4 : 1.7), -1, 1); else if (Math.abs(m.v) > 0.05) m.vol -= Math.sign(m.vol) * Math.min(Math.abs(m.vol), dt * (0.9 + Math.abs(m.v) * 0.16));
    if (!atras) m.rev = m.v < 0.15 ? 1 : 0; let a = 0; const tope = (k.corre ? 90 : 50) / KMH;
    if (k.fuerte) a = -8 * ag * Math.sign(m.v); else if (atras) a = m.v > 0.15 ? -6 * ag : !m.rev ? 0 : m.v > -2.2 ? -1.6 : 0; else if (gas) a = m.v < -0.05 ? 6 * ag : m.v < tope ? 2.9 * (1 - 0.45 * m.v / tope) : -1; else a = Math.abs(m.v) < 0.12 ? 0 : -Math.sign(m.v) * (0.55 + Math.abs(m.v) * 0.05);
    let v = m.v + a * dt; if (!gas && !(atras && m.rev) && m.v * v <= 0) v = 0; if (atras && !m.rev && v < 0.15) v = 0; if (k.fuerte && m.v * v <= 0) v = 0;
    const tan = Math.tan(giroMax * m.vol), kMax = 5.2 * ag / Math.max(1, v * v), cur = lim(tan / batalla, -kMax, kMax), ds = v * dt, h = wrap(m.h - ds * cur), r = batalla / 2, rx = m.x - Math.cos(m.h) * r + Math.cos(h) * ds, ry = m.y - Math.sin(m.h) * r + Math.sin(h) * ds, x = rx + Math.cos(h) * r, y = ry + Math.sin(h) * r;
    m.a = (v - v0) / dt; m.volante = -Math.atan(cur * batalla); m.freno = (k.fuerte || (atras && v0 > 0.15) || (Math.abs(v) < 0.05 && !gas && !(atras && m.rev))) ? 1 : 0;
    if (Math.abs(ds) > 1e-6) { const con = estorba(x, y, h); if (con && !estorba(m.x, m.y, m.h)) { if (Math.abs(m.v) > (con === 'un edificio' ? 4.2 : 2.2)) golpe(null, con); else avisa('toque', { con }); m.v = 0; m.a = 0; return; } }
    m.v = v; m.x = x; m.y = y; m.h = h; m.s += ds; m.rod += ds;
  }
  function desliza(a, dt) { const m = a.m, v = hyp(m.vx || 0, m.vy || 0); if (v < 0.05) { m.vx = m.vy = m.w = m.v = m.a = 0; return; } const f = Math.max(0, v - (a.pie ? 4.5 : 6.2) * dt) / v; m.vx *= f; m.vy *= f; m.w *= f; m.x += m.vx * dt; m.y += m.vy * dt; m.h += m.w * dt; m.v = (m.vx * Math.cos(m.h) + m.vy * Math.sin(m.h)); m.a = 0; }
  const masa = a => (a.pie ? 75 : a.bici ? 90 : a.d.tipo === 'moto' ? 260 : a.d.tipo === 'furgo' ? 2100 : a.amb || a.d.tipo === 'conservacion' ? 3200 : 1400), dePie = o => o && (o.pie || o.bici) && o.d.tipo !== 'perro';
  function golpe(o, que = '') {
    const m = yo.m; w.choque = w.t; w.con = o ? o.d.id : ''; w.contra = o ? '' : que; w.conPie = o && o.d.tipo !== 'perro' && o.pie ? 1 : 0; w.vGolpe = Math.abs(m.v) * KMH; m.roto = 1; m.vx = Math.cos(m.h) * m.v; m.vy = Math.sin(m.h) * m.v; m.w = 0;
    if (o) { const n = o.m, M = masa(yo), Q = masa(o), ox = Math.cos(n.h) * n.v, oy = Math.sin(n.h) * n.v, cx = (m.vx * M + ox * Q) / (M + Q), cy = (m.vy * M + oy * Q) / (M + Q), l = (n.x - m.x) * m.vy - (n.y - m.y) * m.vx, pie = o.pie || o.bici; Object.assign(n, { roto: 1, vx: pie ? m.vx * 0.75 : cx, vy: pie ? m.vy * 0.75 : cy, w: o.pie ? 0 : lim(-l * 0.06, -1.2, 1.2) }); if (!pie) { m.vx = cx; m.vy = cy; m.w = lim(l * 0.05, -1, 1); } w.vGolpe = hyp(Math.cos(m.h) * m.v - ox, Math.sin(m.h) * m.v - oy) * KMH; }
    else { m.vx = m.vy = 0; } avisa(w.conPie ? 'atropello' : 'choque', { con: o ? o.d.nombre.toLowerCase() : que });
  }
  // a dónde se espera que vaya quien conduce, según dónde está y qué intermitente lleva
  function sospecha() {
    const m = yo.m, B = brazoDe(m.x, m.y, m.h); if (!B || B.hacia < 0.6) return null; const L = MV.filter(R => R.n === B.n && R.q === B.q), lado = w.inter, glo = NUDOS[B.n].tipo === 'glorieta';
    let l = L.filter(R => (glo ? (lado === 'der') === (R.gira === 'der') && R.gira !== 'vuelta' : lado === 'izq' ? R.gira === 'izq' : lado === 'der' ? R.gira === 'der' : R.gira === 'recto')); if (!l.length) l = L; const g = G[B.n]; return { n: B.n, q: B.q, l, s: R => R.ru.sLin - (B.a - g.aLin[B.q]) };
  }

  // ---------- los demás vehículos ----------
  // ¿está libre el carril de enfrente para rodear a uno parado?
  function viaLibre(a, o, d) { const m = a.m, c = Math.cos(m.h), s = Math.sin(m.h); for (const p of cuerpos) { const n = p.m; if (p === a || p === o || n.fuera || n.roto || p.est) continue; const dx = n.x - m.x, dy = n.y - m.y, al2 = dx * c + dy * s, iz = -dx * s + dy * c, fr = Math.cos(wrap(n.h - m.h)); if (iz > 1.3 && iz < 6 && al2 > -5 && al2 < d + a.T.L / 2 + o.T.L + 17 + (fr < 0 ? Math.max(p === yo ? 3 : 0, n.v) * 6.6 : 0)) return false; if (n.esq && fr < -0.5 && Math.abs(iz) < 6 && al2 > 0 && al2 < 60) return false; } return true; }
  function piensa(a, sos, dt) {
    const m = a.m, R = MV[m.r], ru = R.ru, g = G[R.n], sV = m.s + m.v * 0.3, RV = sV > ru.len ? MV[m.r2] : R, i = lim(Math.round((sV > ru.len ? sV - ru.len : sV) / ru.ds), 0, RV.ru.nS - 1), v = m.v, morro = m.s + a.T.L / 2, resta = ru.len - m.s; let v0 = Math.max(1.2, RV.V[i] * (m.bravo || 1) * (1 - 0.12 * w.lluvia)); if (a.bici) v0 = Math.min(v0, 4.7); if (a.amb) v0 = Math.max(4.5, Math.min(12.5, RV.V[i] * 1.45)); if (m.esq) v0 = Math.min(v0, 5.6);
    let ac = v > v0 ? Math.max(-3, (v0 - v) * 1.6) : (a.amb ? 2.8 : 2.1) * (1 - (v / v0) ** 4), porTi = 0, para = 1e9; const frena = x => { if (x < ac) ac = x; };
    const parar = (d, por = '') => { if (d < para) { para = d; m.por = por; } const pide = v * v / (2 * Math.max(d, 0.12)); if (pide > 1.5) frena(-Math.min(7.5, pide * 1.06)); if (d < 0.35) frena(-Math.max(0.5, v * 4)); else if (d < 3 && v > 0.8 + d) frena(-1.5); };
    const sigue = (hueco, vl) => { const q = 1.7 + Math.max(0, v * 1.15 + v * (v - vl) / 4.6), z = 2.1 * (1 - (v / v0) ** 4 - (q / Math.max(0.25, hueco)) ** 2); return Math.max(-7.8, z); };
    if (m.frenazo) { if (w.t < m.frenazo) frena(-7.2); else m.frenazo = 0; }
    if (m.apar === 1) { m.v = 0; m.a = 0; m.freno = 0; coloca(a); return; }      // aparcado, esperando su momento
    // morro con morro al rodear a uno parado: quien va por el carril contrario se echa atrás
    if (m.atr) {
      const c = Math.cos(m.h), sn = Math.sin(m.h), tras = cuerpos.find(o => { if (o === a || o.m.fuera) return false; const dx = o.m.x - m.x, dy = o.m.y - m.y, d = dx * c + dy * sn; return d < 0 && d > -(a.T.L + o.T.L) / 2 - 1 && Math.abs(-dx * sn + dy * c) < 1.9; });
      if (tras && tras.auto && !tras.m.roto && !tras.m.atr) { tras.m.atr = w.t + 4; tras.m.solo = 1; }      // el de detrás también hace sitio
      const fin = m.solo ? w.t > m.atr : !m.esq || m.s < m.esq.a - 9 || w.t > m.atr + 14;
      if (m.s < 1 && m.r0 != null) { const l = MV[m.r0].ru.len; m.r2 = m.r; m.r = m.r0; m.r0 = null; m.s += l; if (m.esq) m.esq = { ...m.esq, a: m.esq.a + l, b: m.esq.b + l }; }
      if (fin || m.s < 1) { if (!m.solo && m.esq && m.s < m.esq.a - 9) m.esq = null; m.atr = 0; m.solo = 0; m.quieto = -4; m.v = 0; m.calma = w.t + 3; } else { const q = tras ? 0 : 1.4; m.v = -q; m.a = 0; m.freno = q ? 0 : 1; m.inter = ''; m.s -= q * dt; m.rod -= q * dt; coloca(a); return; }
    }
    if (m.calma > w.t) { m.v = 0; m.a = 0; m.freno = 1; return; }
    m.quieto = m.esq && v < 0.1 ? (m.quieto || 0) + dt : 0; if (m.quieto > 3) { m.atr = w.t; m.solo = 0; m.quieto = 0; }
    // la ambulancia: quien la tiene cerca en su calle se arrima a la derecha y afloja
    let aparta = 0; if (!amb.m.fuera && a !== amb && !a.bici && !m.esq && !m.apar && !est.some(o => !o.m.fuera && hyp(o.m.x - m.x, o.m.y - m.y) < 17)) { const n = amb.m, dx = n.x - m.x, dy = n.y - m.y, d = hyp(dx, dy), fr = Math.cos(wrap(n.h - m.h)), al2 = dx * Math.cos(m.h) + dy * Math.sin(m.h), la = Math.abs(-dx * Math.sin(m.h) + dy * Math.cos(m.h)); if (d < 48 && la < 6 && Math.abs(fr) > 0.7 && (fr > 0 ? al2 < 3 : al2 > -4) && !m.dentro) { aparta = 1; v0 = Math.min(v0, d < 26 ? 1.1 : 4); ac = Math.min(ac, v > v0 ? Math.max(-3.2, (v0 - v) * 1.4) : 0.6); if (m.lt > 0.85 && d < 22) parar(0.3, 'amb'); } }
    const alcance = 9 + v * 2.6 + v * v / 9, cerca = []; for (const o of cuerpos) if (o !== a && !o.m.fuera && hyp(o.m.x - m.x, o.m.y - m.y) < alcance + 8) cerca.push(o); let sigoA = 0, delante = 0;
    for (const o of cerca) {
      if (m.loco && o === yo && Math.abs(yo.m.v) > 1) continue; if (m.apar === 2 && o === yo && (o.m.x - m.x) * Math.cos(m.h) + (o.m.y - m.y) * Math.sin(m.h) < 3) continue;
      const c = Math.cos(o.m.h), s = Math.sin(o.m.h), hL = o.T.L / 2 + 0.25, hW = o.T.W / 2 + (a.amb ? 0.3 + (Math.cos(o.m.h - m.h) < 0 && m.lt < -0.1 && m.lt > -1.5 ? 0.3 : 0) : 0.2), aW = a.T.W / 2;
      const toca = (ox, oy, cc, sn) => { for (let d = 0; d < alcance; d += 0.8) { const p = posA(m, morro + d), dx = p[0] - ox, dy = p[1] - oy, co = Math.abs(Math.cos(p[2]) * cc + Math.sin(p[2]) * sn), se = Math.sqrt(Math.max(0, 1 - co * co)); if (Math.abs(dx * cc + dy * sn) < hL + aW * se && Math.abs(-dx * sn + dy * cc) < hW + aW * co) return d; } return -1; };
      let d = toca(o.m.x, o.m.y, c, s), z = 0; if (a.amb && !delante) { const dx = o.m.x - m.x, dy = o.m.y - m.y, al2 = dx * Math.cos(m.h) + dy * Math.sin(m.h), iz = -dx * Math.sin(m.h) + dy * Math.cos(m.h) - m.lt; if (al2 > -5.5 && al2 < 30 && Math.abs(iz) < 2 && Math.cos(wrap(o.m.h - m.h)) > 0.7) delante = 1; }
      if (o.est) { if (d < 0) continue; if (!m.esq && d < 15 && viaLibre(a, o, d)) { m.tEst = 0; m.esq = { id: o.d.id, a: morro + d - a.T.L / 2 - 1, b: morro + d + o.T.L + a.T.L / 2 + 1 }; continue; } parar(Math.max(0, d - 10.6), 'est'); if (v < 0.1) { m.tEst = (m.tEst || 0) + dt; m.idEst = o.d.id; } continue; }
      if (d >= 0) { const p = posA(m, morro + d), mis = Math.cos(wrap(o.m.h - p[2])), vl = Math.max(0, o.m.v * mis); if (a.amb && mis > 0.7 && d < 32) delante = 1; z = sigue(a.amb && mis > 0.7 ? d - Math.max(0, 1.4 + m.lt) / 0.16 : d, vl); if (z < -0.5 && d < 4) m.por = 'sigue ' + o.d.id; if (o === yo) sigoA = Math.cos(wrap(o.m.h - m.h)) > 0.7 ? 1 : 0; }
      else if (o === yo && Math.abs(o.m.v) > 0.6) { const gi = o.m.v * Math.tan(o.m.volante || 0) / batalla; for (const t of [0.6, 1.1, 1.7]) { const h2 = o.m.h + gi * t * 0.6, x2 = o.m.x + Math.cos(h2) * o.m.v * t, y2 = o.m.y + Math.sin(h2) * o.m.v * t, d2 = toca(x2, y2, Math.cos(h2), Math.sin(h2)); if (d2 >= 0 && d2 < v * t + 3.5 && d2 > v * t - 9) { z = -Math.min(7.8, v * v / (2 * Math.max(0.8, d2 - 0.8))); if (z > -1.2) z = 0; break; } } }
      if (!z && d < 0) continue; if (o === yo && !a.amb && z < -1.5) { porTi = Math.min(porTi, z); if (!m.reac) m.reac = w.t + m.tarda; if (w.t < m.reac) z = Math.max(z, -0.8); } frena(z);
    }
    // alguien viene rodeando a uno parado por mi carril: le dejo sitio
    for (const o of cuerpos) { const e = o === yo ? w.pasaEst : !o.m.fuera && (o.m.esq ? o.m.esq.id : o.m.tEst > 15 && o.m.v < 0.2 ? o.m.idEst : 0); if (!e || o === a || m.esq) continue; const E = est.find(q => q.d.id === e); if (!E || E.m.fuera) continue; const dx = E.m.x - m.x, dy = E.m.y - m.y, al2 = dx * Math.cos(m.h) + dy * Math.sin(m.h), la = Math.abs(-dx * Math.sin(m.h) + dy * Math.cos(m.h)); if (la > 6 || Math.cos(wrap(o.m.h - m.h)) > -0.6 || al2 > 62) continue; const d = al2 - E.T.L / 2 - 16 - a.T.L / 2; if (d > -1 || (v < 0.5 && d > -8)) { if (o !== yo || v * v / (2 * Math.max(0.3, d)) < 4) parar(Math.max(0, d), 'cede ' + o.d.id); } }
    if (m.esq && m.s > m.esq.b + 7) m.esq = null;
    // la gente que sale de donde no debe: se frena también por ella
    for (const o of sueltos) { const n = o.m; if (n.fuera || n.roto || n.f < 2 || hyp(n.x - m.x, n.y - m.y) > 30) continue; for (let d = 0; d < alcance; d += 0.8) { const p = posA(m, morro + d); if (hyp(p[0] - n.x - Math.cos(n.h) * n.v * 0.7, p[1] - n.y - Math.sin(n.h) * n.v * 0.7) < 1.9 || hyp(p[0] - n.x, p[1] - n.y) < 1.7) { parar(Math.max(0, d - 1.2)); break; } } }
    // otro ya está pisando el trozo donde se cruzan los caminos
    const glo = NUDOS[R.n].tipo === 'glorieta'; for (const o of coches) { const n = o.m; if (o === a || n.fuera || n.roto || n.apar || MV[n.r].n !== R.n) continue; const c = CF[m.r][n.r]; if (!c || morro > c.a0 + 0.4 || m.s < ru.sLin - 8 || (glo && m.dentro && n.dentro) || (m.tP > 4 && n.tP > 4 && a.d.id < o.d.id)) continue; if (n.s - o.T.L / 2 < c.b1 - (c.junta ? 3 : 0) && n.s + o.T.L / 2 > c.b0 - (n.v > 1 ? 1.5 : 0)) parar(Math.max(0, c.a0 - morro - 0.3), 'pisa ' + o.d.id); }
    m.tP = v < 0.1 && (m.por || '').startsWith('pisa') ? (m.tP || 0) + dt : 0; if (!porTi) m.reac = 0; m.tras = sigoA ? m.tras + dt : 0;
    if (porTi < -4.4 && v > 2.5 && w.t >= m.reac && !m.pita && !a.bici) { m.pita = w.t + 3; w.pita = w.t; w.quien = a.d.id; if (m.tras < 2.5) avisa('corta'); } if (m.pita && w.t > m.pita) m.pita = 0;
    for (const p of R.pasos) { const d = p.s - 2.6 - morro; if (morro > p.s + 1 || d > 45) continue; for (const o of gente) { const n = o.m; if (n.fuera || n.roto || n.fase === 4) continue; const Q = PR[n.p]; if (Q.n !== R.n || Q.q !== p.q || !Q.cruza || (d < -1 && n.v < 0.2)) continue; const b = bPie(Q, n.x, n.y), falta = (p.b - b) * -Q.sg; if (n.fase === 2 ? falta > -(a.T.W / 2 + 0.75) : n.fase === 1 && (n.t1 || 0) < 8 && (!g.luces || g.luzPeaton(Q.q, w.t) === 'verde') && v * v / (2 * Math.max(0.3, d)) < 2.6) parar(Math.max(0, d), 'paso ' + o.d.id); } }
    // la línea
    const dL = ru.sLin - 0.35 - m.s - a.T.L / 2; m.dentro = m.s > ru.sLin + 0.4 && m.s < ru.sCaja1 + 2 ? 1 : 0;
    if (m.s <= ru.sLin + 0.4 && dL < 40 && !R.curva && !m.loco) {
      const st = g.senal[R.q] === 'stop'; let pasa = true;
      if (a.amb) { if (dL < 9) { const q = 4.8; if (v > q) frena(-3); } } else {
        if (g.luces) { const l = g.luz(R.q, w.t); if (l === 'rojo' || (l === 'ambar' && v * v / (2 * Math.max(0.3, dL)) < 3.2)) pasa = false; }
        if (st && !m.hecho) { if (dL < 0.9 && v < 0.25) { m.tEsp += dt; if (m.tEsp > 0.8) m.hecho = 1; } pasa = false; }
        if (pasa && !amb.m.fuera && hyp(amb.m.x - NUDOS[R.n].x, amb.m.y - NUDOS[R.n].y) < 42 && (() => { const z = enN(amb.m, R.n); return z && z[1] < z[0].ru.sCaja1 + 2 && z[0].q !== R.q; })()) pasa = false;
        if (pasa) pasa = puede(a, R, g, sos, dL); }
      if (!pasa) { parar(Math.max(0, dL), 'línea'); if (v < 0.3) m.tQ = (m.tQ || 0) + dt; } else m.tQ = 0;
    }
    if (m.apar === 2) ac = Math.min(ac, v > 3.6 ? 0 : 2.2);
    m.a += lim(ac - m.a, -dt * 40, dt * 9); let nv = Math.max(0, v + m.a * dt); if (para < 0.12 && nv < 0.4) nv = 0; if (nv === 0 && m.a < 0) m.a = 0;
    const ladoAmb = () => { if (m.lt < -0.4 && cuerpos.some(o => { const n = o.m; if (o === a || n.fuera) return false; const dx = n.x - m.x, dy = n.y - m.y, d = dx * Math.cos(m.h) + dy * Math.sin(m.h), l = -dx * Math.sin(m.h) + dy * Math.cos(m.h); return Math.abs(d) < (a.T.L + o.T.L) / 2 + 1.2 && l < 0 && l > -3.6; })) return m.lt; if (!delante || m.esq || est.some(o => !o.m.fuera && hyp(o.m.x - m.x, o.m.y - m.y) < 28) || (R.curva && m.s > ru.sLin - 8 && m.s < ru.sCaja1 + 3)) return 0; const c = Math.cos(m.h), sn = Math.sin(m.h); if (cuerpos.some(o => { const n = o.m; if (o === a || n.fuera || (n.v < 1.6 && o !== yo)) return false; const dx = n.x - m.x, dy = n.y - m.y, d = dx * c + dy * sn; return d > -5 && d < 34 && Math.cos(wrap(n.h - m.h)) < 0.2 && Math.abs(-dx * sn + dy * c) < 6.5; })) return 0; return w.su && w.su.tapa > 4 ? -2.1 : -1.55; };
    const ds = nv * dt, quiere = a.amb ? ladoAmb() : a.bici ? 0.75 : aparta ? 0.95 : 0, dl = lim(quiere - m.lt, -ds * (m.apar ? 0.36 : a.amb ? 0.16 : 0.22), ds * (a.amb ? 0.16 : 0.22)); m.lt += dl; if (m.apar === 2 && m.lt < 0.02) { m.apar = 0; m.lt = 0; }
    m.v = nv; m.s += ds; m.rod += ds; m.freno = ac < -0.8 || nv < 0.15 ? 1 : 0; { const k = wrap(tramo(m, m.s + 1.5)[2] - tramo(m, m.s - 1.5)[2]) / 3; m.volante = Math.atan(a.T.L * 0.62 * k) - (ds > 1e-4 ? Math.atan(dl / ds) * 0.5 : 0); }
    let inter = ''; for (const q of ru.ints) if (m.s >= q.a && m.s <= q.b) inter = q.lado; if (m.apar === 2 || (m.esq && m.s < m.esq.a - 2)) inter = 'izq'; else if (m.esq && m.s > m.esq.b) inter = 'der'; m.inter = inter;
    if (m.s > ru.len) { const l = ru.len; m.s -= l; m.r0 = m.r; m.r = m.r2; m.r2 = a === amb && w.su && w.su.k === 'ambulancia' ? rumboAmb(m.r) : elige(m.r); if (m.esq) m.esq = { ...m.esq, a: m.esq.a - l, b: m.esq.b - l }; Object.assign(m, { hecho: 0, tEsp: 0, tQ: 0, dentro: 0, loco: 0 }); }
    coloca(a, dl, ds); if (hyp(m.x - yo.m.x, m.y - yo.m.y) > LEJOS && !(a.est)) guarda(a);
  }
  function puede(a, R, g, sos, dL) {
    const m = a.m, v = Math.max(m.v, 0.1), glo = NUDOS[R.n].tipo === 'glorieta', tDe = d => { const q = 2.0; return d <= 0 ? 0 : (-v + Math.sqrt(v * v + 2 * q * d)) / q; };
    const mira = (B, sB, vB, LB, quieto) => {
      const c = CF[R.i][B.i]; if (!c || sB - LB / 2 > c.b1 + 0.3) return true; const dentro = sB > B.ru.sLin + 0.5;
      if (!dentro && !manda(B, R)) return true; if (dentro && vB < 0.3 && sB + LB / 2 < c.b0 - 0.5) return true;
      const d = c.b0 - sB - LB / 2; if (d < 0) return false; if (vB < 0.4) { if (quieto) return true; vB = 1.5; }
      const tB = d / Math.max(vB, 1.5), tA = tDe(c.a1 + a.T.L / 2 + 0.6 - m.s); return tB > (c.junta ? tDe(c.a0 + a.T.L - m.s) + 2.6 : tA + 1.1);
    };
    for (const o of coches) { const n = o.m; if (o === a || n.fuera || n.roto || n.apar) continue; const z = enN(n, R.n); if (!z) continue; const [B, sB] = z; if (!mira(B, sB, n.v, o.T.L, n.tQ > 1.2 || (n.v < 0.2 && B.ru.sLin - sB > 9))) { if ((m.tQ || 0) > 14 && n.v < 0.2 && sB < B.ru.sLin + 0.5) continue; return false; } }
    if (rango(g, R.q) === 0 && (m.tQ || 0) < 5 && dL > 2 + v * v / 4) for (const o of coches) { const n = o.m; if (o === a || n.fuera || n.roto || !(n.tQ > 14) || MV[n.r].n !== R.n || n.s < MV[n.r].ru.sLin - 4 || !CF[R.i][n.r] || (g.luces && g.luz(MV[n.r].q, w.t) !== 'verde')) continue; if (w.cede !== o.d.id) { w.cede = o.d.id; w.cedeT = w.t; } if (w.t - w.cedeT < 7) return false; }
    if (sos && sos.n === R.n) { for (const B of sos.l) if (B.q !== R.q && !mira(B, sos.s(B), Math.abs(yo.m.v), yo.T.L, yo.m.v < 0.2 && sos.s(B) < B.ru.sLin - 6)) return false; }
    const n = yo.m, Z = NUDOS[R.n], X = n.x - Z.x, Y = n.y - Z.y, d = hyp(X, Y);
    if (glo) { if (d < 14 && d > 6 && !(sos && sos.n === R.n && sos.q === R.q)) { const f = ((R.q * 90 - Math.atan2(Y, X) * 180 / Math.PI) % 360 + 360) % 360, vv = Math.abs(n.v); if (f > 322 || (vv > 0.5 && f < 35 + vv * 14)) return false; } }
    else if (d < Math.max(...g.caja) + 2.5 && (Math.abs(n.v) > 0.4 || w.t % 1 < 2)) { for (let s = R.ru.sLin; s < R.ru.sCaja1 + 4; s += 1.2) { const p = pos(R.ru, s); for (const t of [0, 0.7, 1.4]) if (hyp(p[0] - n.x - Math.cos(n.h) * n.v * t, p[1] - n.y - Math.sin(n.h) * n.v * t) < 3) return false; } }
    const s1 = R.ru.sCaja1, cabe = o => { const n = o.m; if (o === a || n.fuera || n.v > 1.5) return true; for (const s of glo ? [s1 + 1, s1 + 3] : [s1 + 1, s1 + 3, s1 + 5]) { const p = pos(R.ru, s); if (hyp(p[0] - n.x, p[1] - n.y) < 2.6) return false; } return true; }; return cuerpos.every(cabe);
  }

  // ---------- los peatones ----------
  const bPie = (Q, x, y) => { const Z = NUDOS[Q.n], u = DIRS[Q.q]; return -(x - Z.x) * u[1] + (y - Z.y) * u[0]; };
  const bajo = (R, s) => (R.cruza ? 0.15 * (1 - lim(Math.min(s - R.ru.sCaja0 + 0.15, R.ru.sCaja1 + 0.15 - s) / 0.25, 0, 1)) : 0.15);
  function anda(a, dt) {
    const m = a.m; let Q = PR[m.p], ru = Q.ru, q = m.anda; const g = G[Q.n];
    if (m.fase === 0) { const d = ru.sLin - m.s; if (d < 0.05) { m.fase = 1; m.mira = w.t + entre(0.5, 1.5); q = 0; } else q = Math.min(q, 0.35 + d * 1.6); }
    if (m.fase === 1) { q = 0; m.t1 = (m.t1 || 0) + dt; const luz = g.luzPeaton && g.luzPeaton(Q.q, w.t); if (w.t > m.mira && (luz == null || luz === 'verde') && seguro(a, Q, g)) { m.fase = 2; m.prisa = 0; } else if (w.t > m.mira + 25) m.mira = w.t + 1; }
    if (m.fase === 2) {
      q = m.anda * (m.prisa ? 2 : 1); if (m.s > ru.sCaja1 + 0.3) { m.fase = 4; m.prisa = 0; q = m.anda; }
      else for (const o of cuerpos) { const n = o.m; if (n.fuera || n.roto || o.est || hyp(n.x - m.x, n.y - m.y) > 26) continue; const c = Math.cos(n.h), s = Math.sin(n.h), dx = m.x - n.x, dy = m.y - n.y, lat = -dx * s + dy * c;
        if (Math.abs(n.v) > 2.2) { const del = (dx * c + dy * s) * Math.sign(n.v) - o.T.L / 2, vl = (Math.cos(m.h) * -s + Math.sin(m.h) * c) * m.anda; if (del > 0 && del / Math.abs(n.v) < 1.5) { if (Math.abs(lat) < o.T.W / 2 + 0.35) m.prisa = 1; else if (lat * vl < 0 && Math.abs(lat) < o.T.W / 2 + 2.6) q = 0; } }
        const en = d => { const ex = m.x + Math.cos(m.h) * d - n.x - c * n.v * 0.4, ey = m.y + Math.sin(m.h) * d - n.y - s * n.v * 0.4; return Math.abs(ex * c + ey * s) < o.T.L / 2 + 0.4 && Math.abs(-ex * s + ey * c) < o.T.W / 2 + 0.4; }; if (!en(0) && (en(0.5) || en(1))) { q = 0; m.v = Math.min(m.v, 0.3); } }
    }
    m.v += lim(q - m.v, -dt * 6, dt * 3); m.s += m.v * dt; m.rod += m.v * dt;
    if (m.s > ru.len) { m.s -= ru.len; const l = SIGUE[m.p]; m.p = l[Math.floor(al() * l.length)]; Q = PR[m.p]; ru = Q.ru; m.fase = Q.cruza ? 0 : 4; m.t1 = 0; m.cedo = 0; m.prm = 0; }
    const p = pos(ru, m.s); m.x = p[0]; m.y = p[1]; m.h = p[2]; m.z = bajo(Q, m.s); a.ru = ru; if (hyp(m.x - yo.m.x, m.y - yo.m.y) > 105) guarda(a);
  }
  function seguro(a, Q, g) {
    const Z = NUDOS[Q.n], u = DIRS[Q.q], aC = Q.ru.aC, tc = (Q.ru.sCaja1 - Q.ru.sCaja0) / a.m.anda;
    for (const o of cuerpos) {
      const n = o.m; if (n.fuera || n.roto || o.est || n.apar === 1) continue; const X = n.x - Z.x, Y = n.y - Z.y; if (hyp(X, Y) > 70) continue; const oa = X * u[0] + Y * u[1], ob = -X * u[1] + Y * u[0], ha = Math.cos(n.h) * u[0] + Math.sin(n.h) * u[1], vv = Math.abs(n.v);
      if (Math.abs(ob) > 5 || oa < g.caja[Q.q] - 2) { let z; if (o === yo ? !(hyp(X, Y) < g.caja[Q.q] + 6 && vv > 1.5) : !(z = enN(n, Q.n)) || z[0].q2 !== Q.q || z[1] < z[0].ru.sLin) continue; const d = hyp(X - u[0] * aC, Y - u[1] * aC) - o.T.L / 2 - 1.5; if (vv > 1 && vv * vv / (2 * Math.max(0.3, d)) > 2.6) return false; continue; }
      const sent = ha * (n.v < 0 ? -1 : 1), d = (aC - oa) * Math.sign(sent) - o.T.L / 2 - 1.6; if (Math.abs(sent) < 0.5) continue; if (d < -o.T.L - 1.5) continue; if (d < 0) { if (vv > 0.3 || Math.abs(aC - oa) < o.T.L / 2 + 0.6) return false; continue; }
      if (o.amb && d < 40) return false; if (vv < 0.6 || d / vv > tc + 2) continue; const pide = vv * vv / (2 * Math.max(0.3, d)); if (pide > 3.2) return false; if (!a.m.conf && !(n.a < -0.5) && vv > 2.2) return false;
    }
    return true;
  }

  // ---------- los sucesos ----------
  const bien = k => { w.resueltos++; w.sucesos++; avisa('bienSuceso', { suceso: k, txt: SUCESOS[k].bien, sub: SUCESOS[k].por }); }, acaba = (s = entre(5, 11)) => { w.su = null; w.prox = w.t + s; };
  const rumboAmb = i => { const l = SALEN[i]; return l.find(k => MV[k].gira === 'recto') ?? l.find(k => MV[k].gira !== 'vuelta') ?? l[0]; };
  // alguien que cruza por donde no debe: primero se le ve en la acera; echa a andar cuando quien conduce está a una distancia en la que, a 30, da tiempo
  function preparaCruza(k) {
    const Y = calleYo(); if (!Y || !FIG[k].m.fuera) return null; const c = Y.c, d = entre(33, 54), a = Y.a + Y.dir * d; if (a < c.a0 + 5 || a > c.a1 - 5) return null; const lado = al() < 0.62 ? Y.der : -Y.der, conB = c.lados[lado > 0 ? 1 : 0];
    let a2 = a; if (conB) { const i = Math.round((a - c.a0 - 1.2) / 5.7); a2 = c.a0 + 1.2 + 5.7 * i; } const p = enCalle(c, a2, lado * (conB ? 6.7 : 5.2)); if (POSTES.some(o => hyp(o[0] - p[0], o[1] - p[1]) < 0.7)) return null; if (cuerpos.some(o => o.est && !o.m.fuera && hyp(o.m.x - p[0], o.m.y - p[1]) < 16)) return null;
    const u = DIRS[(c.q + (lado > 0 ? 3 : 1)) % 4], f = FIG[k]; f.m = { f: 1, x: p[0], y: p[1], h: Math.atan2(u[1], u[0]), v: 0, a: 0, s: 0, rod: 0, z: 0.15, b: conB ? 6.7 : 5.2, conB: conB ? 1 : 0, t: 0, roto: 0 }; return { k, c: c.k, a: a2, lado, dir: Y.dir, t: w.t, min: 1e9, ...(k === 'balon' ? { bx: p[0] + u[0] * 0.5, by: p[1] + u[1] * 0.5, bb: (conB ? 6.7 : 5.2) - 0.5, bv: 0 } : {}) };
  }
  function pasoCruza(su, dt) {
    const f = FIG[su.k], n = f.m, c = CALLES[su.c], m = yo.m, q = enCalle(c, su.a, 0), dx = q[0] - m.x, dy = q[1] - m.y, del = dx * Math.cos(m.h) + dy * Math.sin(m.h) - yo.T.L / 2, lat = Math.abs(-dx * Math.sin(m.h) + dy * Math.cos(m.h)), v = Math.max(0, m.v), enV = lat < 7 && del > -6; if (n.fuera || n.roto) { if (n.fuera) acaba(4); return; }
    const u = DIRS[(c.q + (su.lado > 0 ? 3 : 1)) % 4], poner = b => { const p = enCalle(c, su.a, su.lado * b); n.x = p[0]; n.y = p[1]; n.b = b; const borde = n.conB ? BAHIA : CANTO; n.z = 0.15 * lim((Math.abs(b) - (b > 0 ? borde : CANTO) + 0.1) / 0.25, 0, 1); };
    if (n.f === 1) {
      if (!enV || w.t - su.t > 45) { if (!seVe(n.x, n.y) || hyp(n.x - m.x, n.y - m.y) > 60) { guarda(f); acaba(3); } return; }
      const vc = Math.min(v, 9.3), D = Math.max(15, vc * 1.25 + vc * vc / 11 + (su.k === 'balon' ? 5 : 3.5)); if (v > 2.4 && del < D) { n.f = 2; n.t = 0; su.vi = v; }
      return;
    }
    n.t += dt; if (enV && del > 0) su.min = Math.min(su.min, del); if (v < su.vi * 0.55) su.freno = 1;
    if (su.k === 'balon') { su.bv = n.t < 0.05 ? 4.6 : Math.max(0, su.bv - 1.35 * dt); su.bb -= su.bv * dt; const p = enCalle(c, su.a, su.lado * su.bb); su.bx = p[0]; su.by = p[1]; }
    if (n.f === 2) { let vq = n.t < (su.k === 'balon' ? 1.1 : 0) ? 0 : f.suelto; if (vq) for (const o of cuerpos) { const z = o.m; if (o === yo || z.fuera || o.est) continue; const cc = Math.cos(z.h), sn = Math.sin(z.h); for (const T of [0, 0.35, 0.8]) for (const D of [0.6, 1.4]) { const e = [n.x + u[0] * D - z.x - cc * z.v * T, n.y + u[1] * D - z.y - sn * z.v * T]; if (Math.abs(e[0] * cc + e[1] * sn) < o.T.L / 2 + 0.4 && Math.abs(-e[0] * sn + e[1] * cc) < o.T.W / 2 + 0.4) vq = 0; } } { const e = [n.x + u[0] * 0.8 - m.x, n.y + u[1] * 0.8 - m.y], cc = Math.cos(m.h), sn = Math.sin(m.h); if (v < 1 && Math.abs(e[0] * cc + e[1] * sn) < yo.T.L / 2 + 0.3 && Math.abs(-e[0] * sn + e[1] * cc) < yo.T.W / 2 + 0.3) vq = 0; }
      if (!vq && n.t > 1.2 && !n.ret) { n.esp = (n.esp || 0) + dt; if (n.esp > 1.4) n.ret = 1; } if (n.ret) vq = 1.5; n.v += lim(vq - n.v, -dt * 8, dt * 7); const sg = n.ret ? -1 : 1; n.h = Math.atan2(u[1] * sg, u[0] * sg); n.rod += n.v * dt; n.s += n.v * dt; poner(n.b - n.v * dt * sg); if (n.b < -5.4 || (n.ret && n.b > (n.conB ? 6.8 : 5.3))) { n.f = 3; n.t = 0; } }
    else if (n.f === 3) { n.v = Math.max(0, n.v - 4 * dt); if (!su.dicho && !w.choque) { su.dicho = 1; if (su.freno || su.min < 30) bien(su.k); else w.sucesos++; } const lejos = hyp(n.x - m.x, n.y - m.y); if (lejos > 34 && !seVe(n.x, n.y)) { guarda(f); acaba(); } else if (n.t > 3 && w.prox < w.t) { w.prox = w.t + entre(6, 12); } if (n.t > 26 && del < -8) { guarda(f); acaba(3); } }
  }
  const REACTIVOS = {
    balon: { peso: 1.3, hay: () => preparaCruza('balon'), paso: pasoCruza }, movil: { peso: 1.2, hay: () => preparaCruza('movil'), paso: pasoCruza }, perro: { peso: 0.9, hay: () => preparaCruza('perro'), paso: pasoCruza }, mayor: { peso: 0.8, hay: () => preparaCruza('mayor'), paso: pasoCruza },
    frenazo: { peso: 1, hay() { const m = yo.m; if (m.v < 5) return null; for (const o of coches) { const n = o.m; if (n.fuera || o.especial || o.bici || n.v < 4.5 || n.dentro || n.esq || MV[n.r].ru.len - n.s < 6) continue; const dx = n.x - m.x, dy = n.y - m.y, d = dx * Math.cos(m.h) + dy * Math.sin(m.h), l = -dx * Math.sin(m.h) + dy * Math.cos(m.h); if (d > 8.5 && d < 30 && Math.abs(l) < 1.4 && Math.cos(wrap(n.h - m.h)) > 0.95) { n.frenazo = w.t + 2.1; return { k: 'frenazo', id: o.d.id, t: w.t }; } } return null; }, paso(su) { if (w.t - su.t > 3.4) { if (!w.choque) bien('frenazo'); acaba(); } } },
    salta: { peso: 2.2, hay(sos) { const m = yo.m; if (!sos || m.v < 5) return null; for (const o of coches) { const n = o.m; if (n.fuera || o.especial || o.bici) continue; const R = MV[n.r]; if (R.n !== sos.n || R.q === sos.q || n.s > R.ru.sLin) continue; const g = G[R.n]; if (g.luces ? g.luz(R.q, w.t) !== 'rojo' || g.luz(sos.q, w.t) !== 'verde' : !rango(g, R.q)) continue; for (const B of sos.l) { if (!manda(B, R) && !g.luces) continue; const c = CF[R.i][B.i]; if (!c) continue; const tY = (c.b0 - sos.s(B) - yo.T.L / 2) / Math.max(m.v, 1), dO = c.a0 - n.s - o.T.L / 2, tO = n.v > 2 ? dO / n.v : Math.sqrt(Math.max(0, 2 * dO / 2)) + 0.3; if (tY > 1.9 && tY < 3.7 && Math.abs(tY - tO) < 1.1) { n.loco = 1; return { k: 'salta', id: o.d.id, t: w.t }; } } } return null; }, paso(su) { if (w.t - su.t > 4.6) { if (!w.choque) bien('salta'); acaba(); } } },
    ambulancia: { peso: 1.1, hay() { const Y = calleYo(); if (!Y || !amb.m.fuera || Y.b < 0 || yo.m.v < 1 || est.some(o => !o.m.fuera && hyp(o.m.x - yo.m.x, o.m.y - yo.m.y) < 75)) return null; const c = Y.c, Z = Y.dir > 0 ? c.N : c.Z, q2 = Y.dir > 0 ? c.q : (c.q + 2) % 4, rec = Y.dir > 0 ? Y.a : c.L - Y.a; if (rec < 12 || rec > 60) return null; const l = MV.filter(R => R.n === Z.n && R.q2 === q2 && R.gira !== 'vuelta').sort((a, b) => (b.gira === 'recto') - (a.gira === 'recto')); for (const R of l) { const s = 6, p = pos(R.ru, s); if (!libreEn(p[0], p[1], 13, amb)) continue; amb.m = nuevo(R.i, s, 9); amb.m.r2 = rumboAmb(R.i); coloca(amb); avisa('sirena'); return { k: 'ambulancia', t: w.t, tapa: 0 }; } return null; },
      paso(su, dt) { const n = amb.m, m = yo.m; if (n.fuera) { acaba(); return; } const dx = n.x - m.x, dy = n.y - m.y, d = hyp(dx, dy), al2 = dx * Math.cos(m.h) + dy * Math.sin(m.h), fr = Math.cos(wrap(n.h - m.h)); if (al2 < 0 && d < 17 && fr > 0.7) { su.cerca = 1; if (n.v < 3) su.tapa += dt; } if (su.tapa > 7 && !su.mal) { su.mal = 1; avisa('estorbaAmb'); } if (su.cerca && al2 > 6 && !su.dicho) { su.dicho = 1; if (su.mal) w.sucesos++; else bien('ambulancia'); } if ((su.dicho && d > 60) || w.t - su.t > 55) { if (!seVe(n.x, n.y) || w.t - su.t > 75) { guarda(amb); acaba(); } } } },
    sale: { peso: 1.7, hay() { const Y = calleYo(); if (!Y || !sale.m.fuera) return null; const c = Y.c, l = PLAZAS.filter(p => p.calle === c.k && p.sale && p.sg === Y.der); for (const p of l) { const d = (p.a - Y.a) * Y.dir; if (d < 36 || d > 66 || !libreEn(p.x, p.y, 3, sale)) continue; const R = MV.find(R => { const N = NUDOS[R.n], a = N === c.N ? [c.q, p.a] : N === c.Z ? [(c.q + 2) % 4, c.L - p.a] : null; return a && (a[1] <= mitad(a[0]) ? R.q === a[0] && (N === c.N) === (Y.dir < 0) : false) && R.gira === 'recto'; }) || MV.find(R => { const N = NUDOS[R.n]; return (N === c.N && Y.dir > 0 && R.q2 === c.q) || (N === c.Z && Y.dir < 0 && R.q2 === (c.q + 2) % 4); }); if (!R) continue; let s = 0, dm = 1e9; const T = enCalle(c, p.a, Y.der * 1.75); for (let i = 0; i < R.ru.nS; i++) { const e = hyp(R.ru.X[i] - T[0], R.ru.Y[i] - T[1]); if (e < dm) { dm = e; s = i * R.ru.ds; } } if (dm > 1) continue; sale.m = { ...nuevo(R.i, s, 0), lt: 3.3, apar: 1 }; coloca(sale); return { k: 'sale', t: w.t, f: 0 }; } return null; },
      paso(su) { const n = sale.m, m = yo.m; if (n.fuera) { acaba(); return; } const dx = n.x - m.x, dy = n.y - m.y, d = dx * Math.cos(m.h) + dy * Math.sin(m.h), l = Math.abs(-dx * Math.sin(m.h) + dy * Math.cos(m.h)), v = Math.max(0, m.v), g = d - yo.T.L / 2 - n.v; if (su.f === 0) { if (d < v * 5 + 8 && d > 0 && l < 8) n.inter = 'izq'; const D = Math.max(12, Math.min(v, 9.3) * 1.5 + Math.min(v, 9.3) ** 2 / 11 + 4.5); if (v > 2.4 && l < 6 && g < D && g > 8 && coches.every(o => o === sale || o.m.fuera || hyp(o.m.x - n.x, o.m.y - n.y) > 12)) { n.apar = 2; su.f = 1; su.t = w.t; } else if ((d < -6 || l > 14 || w.t - su.t > 50) && coches.every(o => o === sale || o.m.fuera || hyp(o.m.x - n.x, o.m.y - n.y) > 14)) { n.apar = 2; su.f = 2; su.t = w.t; } } else if (su.f === 1 && w.t - su.t > 4) { if (!w.choque) bien('sale'); su.f = 2; acaba(); } else if (su.f === 2) acaba(6); } },
    lluvia: { peso: 0.45, hay: () => (w.lluvia > 0 || w.lluviaH > w.t - 60 ? null : { k: 'lluvia', t: w.t }), paso(su) { w.lluviaH = w.t + entre(55, 80); avisa('lluvia'); acaba(entre(6, 10)); } },
  };
  // los que están parados en medio (doble fila, avería, obra) se ponen en calles que ahora no se ven
  function pasoEst(dt) {
    let hay = 0; for (const o of est) { const n = o.m; if (n.fuera) continue; hay++; const m = yo.m, dx = n.x - m.x, dy = n.y - m.y, d = hyp(dx, dy); n.cerca = Math.min(n.cerca ?? 1e9, d);
      const al2 = dx * Math.cos(n.h) + dy * Math.sin(n.h), la = Math.abs(-dx * Math.sin(n.h) + dy * Math.cos(n.h)), fr = Math.cos(wrap(m.h - n.h)); if (fr > 0.7 && la < 5 && al2 > 3 && al2 < 30) n.viene = 1; if (n.viene === 1 && al2 < -o.T.L / 2 - 3 && la < 6 && !n.roto) { n.viene = 2; bien(o.est); }
      if (!n.roto && ((d > 132) || (n.cerca < 26 && d > 62 && w.t - n.t > 12)) && !seVe(n.x, n.y) && !coches.some(c => c.m.esq && c.m.esq.id === o.d.id)) guarda(o, entre(3, 9)); }
    if (hay >= 2 || w.t < (w.proxEst || 0)) return; w.proxEst = w.t + 1.2; const l = est.filter(o => o.m.fuera && w.t > o.m.t0 && o.est !== w.ultEst); if (!l.length) return; const o = l[Math.floor(al() * l.length)], c = CALLES[Math.floor(al() * CALLES.length)], dir = al() < 0.5 ? 1 : -1, a = c.L / 2 + entre(-3, 3), p = enCalle(c, a, -dir * 2.15), d = hyp(p[0] - yo.m.x, p[1] - yo.m.y);
    if (d < 48 || d > 118 || seVe(p[0], p[1]) || est.some(q => !q.m.fuera && hyp(q.m.x - p[0], q.m.y - p[1]) < 60) || !libreEn(p[0], p[1], 17, o) || coches.some(q => !q.m.fuera && q.m.apar && hyp(q.m.x - p[0], q.m.y - p[1]) < 25)) return; const u = DIRS[c.q]; w.ultEst = o.est; o.m = { x: p[0], y: p[1], h: Math.atan2(u[1] * dir, u[0] * dir), v: 0, a: 0, s: 0, rod: 0, t: w.t, est: 1, roto: 0, cerca: 1e9, viene: 0 };
  }
  function director(dt, sos) {
    if (!sucesos || w.choque) return; pasoEst(dt); w.lluvia = lim(w.lluvia + (w.lluviaH > w.t ? dt / 9 : -dt / 14), 0, 1); if (w.lluviaH && w.t > w.lluviaH && !w.escampo) { w.escampo = 1; avisa('escampa'); } if (w.lluviaH > w.t) w.escampo = 0;
    if (w.su) { REACTIVOS[w.su.k].paso(w.su, dt); return; } if (w.t < w.prox || w.t < (w.mira2 || 0)) return; w.mira2 = w.t + 0.35;
    const l = Object.entries(REACTIVOS).filter(([k]) => (w.solo ? k === w.solo : k !== w.ultSu && k !== w.ultSu2)).map(([k, q]) => [q.peso * (0.25 + al()), k]).sort((a, b) => b[0] - a[0]); for (const [, k] of l) { const s = REACTIVOS[k].hay(sos); if (s) { w.su = s; w.ultSu2 = w.ultSu; w.ultSu = k; return; } }
  }

  // ---------- lo que hace bien y mal quien conduce ----------
  function vigila(dt) {
    const m = yo.m, v = Math.abs(m.v) * KMH, B = brazoDe(m.x, m.y, m.h); if (m.roto) return; const cM = Math.cos(m.h), sM = Math.sin(m.h);
    if (w.inter === 'izq' || w.inter === 'der') { if (w.inter === w.ultInter) w.tInter += dt; else { w.tInter = 0; w.ultInter = w.inter; } w.ultLado = w.t; w.tPuesto = (w.tPuesto || 0) + (v > 12 ? dt : 0); if (w.tPuesto > 9) { avisa('olvida'); w.tPuesto = 6; } } else w.tPuesto = 0;
    for (const a of gente) { const n = a.m; if (n.fuera || n.roto || n.fase === 0 || n.fase === 4) continue; const Q = PR[n.p], Z = NUDOS[Q.n], u = DIRS[Q.q], X = m.x - Z.x, Y = m.y - Z.y; if (hyp(X, Y) > 40) continue; const aC = Q.ru.aC, oa = X * u[0] + Y * u[1], ob = -X * u[1] + Y * u[0], bp = bPie(Q, n.x, n.y); if (Math.abs(ob) > 4.5) continue; const sobreP = Math.abs(oa - aC) < yo.T.L / 2 * Math.abs(cM * u[0] + sM * u[1]) + 1.2, falta = (ob - bp) * -Q.sg;
      if (n.fase === 2 && sobreP && v > 3 && falta > -(yo.T.W / 2 + 0.5) && Math.abs(ob - bp) < 5.5) { if (n.prm !== 1) { n.prm = 1; avisa('peaton'); } }
      else if (n.fase === 2 && !sobreP && v < 1.5 && Math.abs(oa - aC) < 11 && (aC - oa) * (cM * u[0] + sM * u[1]) > 0 && falta > 0) n.cedo = 1; else if (n.fase === 2 && n.cedo && falta < -1.2) { n.cedo = 0; avisa('bienPeaton'); } }
    // bicis: con cuánto sitio se las adelanta
    let rodeo = ''; for (const o of coches) if (o.bici && !o.m.fuera && !o.m.roto) { const n = o.m, dx = n.x - m.x, dy = n.y - m.y, d = dx * cM + dy * sM, l = -dx * sM + dy * cM, fr = Math.cos(wrap(n.h - m.h)); if (fr > 0.8 && d > 0 && d < 16 && Math.abs(l) < 6) { n.ad = 1; rodeo = 'bici'; } if (n.ad && fr > 0.8 && Math.abs(d) < 3.2) { const hu = Math.abs(l) - (yo.T.W + o.T.W) / 2; n.hu = Math.min(n.hu ?? 9, hu); rodeo = 'bici'; } if (n.ad && d < -3.2) { if (n.hu != null && fr > 0.8 && d > -9) avisa(n.hu < 1.45 ? 'bici' : 'bienBici'); n.ad = 0; n.hu = undefined; } }
    w.pasaEst = ''; for (const o of est) { const n = o.m; if (n.fuera) continue; const dx = n.x - m.x, dy = n.y - m.y, d = dx * cM + dy * sM, l = -dx * sM + dy * cM; if (Math.abs(d) < 20 && Math.abs(l) < 6) { rodeo ||= 'est'; if (Math.cos(wrap(m.h - n.h)) > 0.5 && (l < -1 || w.inter === 'izq') && d > -12) w.pasaEst = o.d.id; } }
    if (w.su && w.su.k === 'ambulancia') rodeo ||= 'amb';
    w.tRap = v > LIMITE + 5 ? (w.tRap || 0) + dt : 0; if (w.tRap > 1.6) { avisa('rapido', { lim: LIMITE }); w.tRap = -6; }
    if (B) {
      const Z = NUDOS[B.n], g = G[B.n], izq = Math.abs(B.hacia) > 0.8 && B.b * B.hacia < -0.6 && Math.abs(B.b) < 3.5; w.tCarril = izq && !rodeo && v > 6 && B.a > g.caja[B.q] + 3 ? (w.tCarril || 0) + dt : 0; if (w.tCarril > 1.5) { avisa('carril'); w.tCarril = -5; }
      const del = B.a - yo.T.L / 2 - g.aLin[B.q];
      if (B.hacia > 0.5 && Math.abs(B.b) < 4) {
        if (w.brazo !== B.q || w.nudo !== B.n || w.saliendo) { w.brazo = B.q; w.nudo = B.n; w.saliendo = 0; w.stop = 0; w.paso = 0; w.espera = 0; w.malo = 0; } if (del < 9 && del > -2.2 && v < 0.6) { w.stop = 1; w.espera += dt; }
        if (!w.paso && del < -1.3) { w.paso = 1; const l = g.luces ? g.luz(B.q, w.t) : ''; if (g.senal[B.q] === 'stop') avisa(w.stop ? 'bienStop' : 'stop'); if (l === 'rojo') avisa('rojo'); }
      } else if (B.hacia < -0.5 && !w.saliendo && w.brazo >= 0 && w.nudo === B.n && B.a > g.caja[B.q] + 2) {
        const k = (B.q - w.brazo + 4) % 4, glo = Z.tipo === 'glorieta', lado = Z.tipo === 'curva' ? '' : glo ? 'der' : k === 1 ? 'der' : k === 3 ? 'izq' : ''; w.saliendo = 1; if (Z.tipo !== 'curva') w.cruces++;
        if (lado) { const hace = w.t - w.ultLado; if (w.ultInter === lado && w.tInter > (glo ? 0.4 : 0.9) && hace < 7) avisa('bienInter'); else avisa(w.ultInter && w.ultInter !== lado && hace < 5 ? 'interMal' : glo ? 'salidaG' : 'sinInter'); w.quita = w.t + 1.2; } if (w.espera > 2.5 && !w.malo && rango(g, w.brazo)) avisa('bienCede'); w.tInter = 0; w.brazo = -1;
      }
    }
    const mira = (o, a, b, l) => { const n = o.m; if (n.fuera || n.v > 0.4 && b === 0) return false; const dx = n.x - m.x, dy = n.y - m.y, d = dx * cM + dy * sM; return d > a && d < b && Math.abs(-dx * sM + dy * cM) < l; }, detras = v < 1 && coches.some(o => o.m.v < 0.4 && mira(o, -10, 0, 1.5)), delante = [...coches, ...gente, ...est, ...sueltos].some(o => mira(o, 0.01, 17, 7)), roja = B && G[B.n].luces && G[B.n].luz(B.q, w.t) !== 'verde';
    w.tPara = detras && !delante && !roja && !(w.su && w.su.k === 'ambulancia') ? (w.tPara || 0) + dt : 0; if (w.tPara > 7) { w.tPara = -8; avisa('parado'); w.pita = w.t; }
    if (w.quita && w.t > w.quita) { w.quita = 0; if (w.inter === 'izq' || w.inter === 'der') w.inter = ''; }
    const ac = esquinas(m.x, m.y, m.h, yo.T.L * 0.8, yo.T.W * 0.8).filter(p => !enCalzada(p[0], p[1])).length; m.z = (m.z || 0) + lim((ac >= 2 ? 0.13 : 0) - (m.z || 0), -dt * 0.8, dt * 0.8); w.tAcera = ac >= 2 && v > 2 ? (w.tAcera || 0) + dt : 0; if (w.tAcera > 0.4) { avisa('acera'); w.tAcera = -4; }
  }

  // ---------- un paso ----------
  function calcula(dt, k) {
    w.t += dt; conduce(dt, k); const sos = yo.m.roto ? null : sospecha();
    for (const a of coches) { if (a.m.fuera) { if (!a.especial && w.t > a.m.t0) entraCoche(a); } else if (a.m.roto) desliza(a, dt); else piensa(a, sos, dt); }
    for (const a of gente) { if (a.m.fuera) { if (w.t > a.m.t0) entraPeaton(a); } else if (a.m.roto) desliza(a, dt); else anda(a, dt); }
    for (const a of [...sueltos, ...est]) if (a.m.roto) desliza(a, dt); director(dt, sos);
    if (!w.choque) {
      const Y = caja(yo); for (const a of A) { if (a === yo || a.m.fuera || hyp(a.m.x - yo.m.x, a.m.y - yo.m.y) > 9) continue; if (!solapan(Y, caja(a))) { if (w.toca === a.d.id) w.toca = ''; continue; }
        const rx = Math.cos(yo.m.h) * yo.m.v - Math.cos(a.m.h) * a.m.v, ry = Math.sin(yo.m.h) * yo.m.v - Math.sin(a.m.h) * a.m.v; if (hyp(rx, ry) > (a.pie ? 1.6 : 1.9) && !(a.pie && Math.abs(yo.m.v) < 0.6)) { golpe(a); break; }
        if (a.pie && Math.abs(yo.m.v) < 0.6) continue; if (w.toca !== a.d.id) { w.toca = a.d.id; avisa('toque', { con: a.pie ? 'un peatón' : a.bici ? 'una bici' : 'otro coche' }); } const u = H.length && H[H.length - 1].m[0]; if (u) { yo.m.x = u.x; yo.m.y = u.y; yo.m.h = u.h; } yo.m.v = 0; }
    }
    vigila(dt); apunta();
  }
  function apunta() { const a0 = H.length ? H[H.length - 1].m : null; H.push({ t: w.t, w: { ...w, su: w.su && { ...w.su } }, m: moviles.map((a, i) => (a.m.fuera && a0 && a0[i].fuera && a0[i].t0 === a.m.t0 ? a0[i] : { ...a.m })) }); const n = Math.round(MEMORIA / PASO); if (H.length > n + 60) H.splice(0, H.length - n); }

  // ---------- el estado que lee el visor ----------
  let uT = -1, uK = 0; const donde = t => { if (t === uT && H[uK] && H[uK].t <= t + 1e-9 && (uK === H.length - 1 || H[uK + 1].t > t)) return uK; const n = H.length - 1; let k = lim(Math.floor((t - H[0].t) / PASO + 1e-6), 0, n); while (k < n && H[k + 1].t <= t + 1e-9) k++; while (k > 0 && H[k].t > t + 1e-9) k--; uT = t; uK = k; return k; };
  const vivo = (a, i) => t => {
    const n = H.length - 1, k = donde(t), p = H[k].m[i], q = H[Math.min(n, k + 1)].m[i], f = k < n && hyp(p.x - q.x, p.y - q.y) < 4 ? lim((t - H[k].t) / (H[k + 1].t - H[k].t), 0, 1) : 0, W = H[k].w, v = p.v + (q.v - p.v) * f, eme = p.est || (p.roto && !a.pie && !a.bici), inter = eme ? 'emerg' : a.mio ? W.inter || null : p.inter || null;
    return { x: p.x + (q.x - p.x) * f, y: p.y + (q.y - p.y) * f, h: p.h + wrap(q.h - p.h) * f, s: (p.rod || 0) + ((q.rod || 0) - (p.rod || 0)) * f, v, a: p.a || 0, freno: !a.pie && !p.roto && !p.est && !!p.freno, atras: v < -0.05, inter, chocado: !!p.roto, luces: null, cab: null, sin: null, v16: a.est === 'averia', rem: null, rod: p.rod || 0, ...(a.pie || (a.mio && p.z > 0.001) ? { z: p.z || 0 } : {}), ...(a.pie ? {} : { volante: p.volante || 0 }) };
  };
  moviles.forEach((a, i) => { a.vive = vivo(a, i); });
  const sim = { g: geomDe(esc), actores: A, eventos: [], nT: 2, dur: 2, libre: true, agarre: 0 };

  // ---------- empezar ----------
  function empieza({ r = null, a = 27 } = {}) {
    const R = MV[r ?? MV.findIndex(q => q.n === 5 && q.q === 2 && q.gira === 'recto')], s = Math.max(1, R.ru.sLin - a), p = pos(R.ru, s); H.length = 0; avisos.length = 0; for (const k in ult) delete ult[k];
    Object.assign(w, { t: 0, faltas: 0, cruces: 0, sucesos: 0, resueltos: 0, pita: 0, brazo: R.q, nudo: R.n, saliendo: 0, stop: 0, paso: 0, inter: '', ultInter: '', tInter: 0, ultLado: -99, choque: 0, con: '', contra: '', fin: 0, malo: 0, espera: 0, toca: '', quita: 0, tCarril: 0, tRap: 0, tAcera: 0, tPuesto: 0, tPara: 0, su: null, ultSu: '', ultSu2: '', prox: 6, mira2: 0, proxEst: 0, ultEst: '', lluvia: 0, lluviaH: 0, escampo: 1, pasaEst: '' });
    yo.m = { x: p[0], y: p[1], h: p[2], v: 0, a: 0, s: 0, rod: 0, vol: 0, volante: 0, roto: 0, freno: 0, z: 0 }; for (const c of A) if (c !== yo) { guarda(c, 0); c.m.t0 = 0; }
    for (const c of coches) if (!c.especial) for (let k = 0; k < 8 && !entraCoche(c, true); k++); for (const c of gente) for (let k = 0; k < 8 && !entraPeaton(c, true); k++); for (let k = 0; k < 60; k++) { w.proxEst = 0; pasoEst(0); } apunta();
  }
  let resto = 0; empieza();
  return {
    abierto: true, sim, yo, w, avisos, coches, gente, est, sueltos, A, H, MV, PR, G, get t() { return w.t; },
    paso(dt, k = {}) { resto += Math.min(dt, 0.12); while (resto >= PASO) { calcula(PASO, k); resto -= PASO; } return w.t - PASO + resto; },
    ponInter(l) { w.inter = w.inter === l ? '' : l || ''; if (w.inter && w.inter !== 'emerg') w.quita = 0; return w.inter; },
    retrocede(seg) { if (H.length < 2) return w.t; const t = Math.max(H[0].t, w.t - seg); while (H.length > 1 && H[H.length - 1].t > t + 1e-9) H.pop(); const e = H[H.length - 1], fa = w.faltas; Object.assign(w, { con: '', contra: '', choque: 0, pita: 0 }, e.w, { su: e.w.su && { ...e.w.su } }); w.faltas = fa; uT = -1; moviles.forEach((a, i) => { a.m = { ...e.m[i] }; if (a.auto && !a.m.fuera) a.ru = MV[a.m.r].ru; if (a.pie && a.m.p != null) a.ru = PR[a.m.p].ru; }); resto = 0; while (avisos.length && avisos[avisos.length - 1].t > w.t) avisos.pop(); for (const k in ult) if (ult[k] > w.t) delete ult[k]; return w.t; },
    get memoria() { return H.length ? w.t - H[0].t : 0; }, empieza, vuelve() {}, libreHasta: cruzado, limite: () => LIMITE, brazo: () => brazoDe(yo.m.x, yo.m.y, yo.m.h),
    calle() { const B = brazoDe(yo.m.x, yo.m.y, yo.m.h); return B ? nombreCalle(NUDOS[B.n], B.q) : ''; }, luz: (n, q, t) => G[n].luz(q, t), luzPeaton: (n, q, t) => G[n].luzPeaton(q, t),
    enEl: t => H[donde(t)].w,      // cómo estaba el mundo en ese segundo (balón, lluvia…), para dibujarlo
  };
}

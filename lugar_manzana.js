// lugar_manzana.js — «La manzana»: un barrio inventado de 12 cruces y 17 calles unidas, para conducir de una a otra sin cortes (mundo_abierto.js).
// Todo sale de esta red: el suelo (planta.js), las casas (ciudad.js), las señales, los aparcados y por dónde va el tráfico. No es ningún sitio real.
// Plano: x al este, y al norte, metros. Brazos de cada cruce: 0 este, 1 norte, 2 oeste, 3 sur. Sin three.js: vale también en Node.
// Todas las calles son de un carril por sentido: 30 km/h (RGC art. 50.1.b). PENDIENTE DE REVISAR POR UN PROFESOR DE AUTOESCUELA.
const hyp = Math.hypot, DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]];
export const XS = [-135, -45, 45, 135], YS = [-80, 0, 80], HW = 3.5, CANTO = 4, FACHADA = 9.5, PIE = 7.8, BAHIA = 6.15;      // medio ancho de calzada, bordillo, línea de fachada, por dónde se anda, fondo del aparcamiento
export const GLO = { fuera: 13, isla: 7, carril: 10, empalme: 17.2, paso: 19, linea: 14.6 };      // la glorieta
const VERT = ['Calle del Molino', 'Calle Mayor', 'Calle de la Escuela', 'Calle del Puerto'], HOR = ['Paseo de los Tilos', 'Calle de la Fuente', 'Avenida del Mercado'];
// lo que manda en cada cruce. senal por brazo; pasos: brazos con paso de peatones
const QUE = {
  '1,1': { tipo: 'glorieta', senal: ['ceda', 'ceda', 'ceda', 'ceda'], pasos: [0, 1, 2, 3], corto: 'la glorieta' },
  '2,1': { tipo: 'cruce', luces: [{ dur: 17, verde: [0, 2] }, { dur: 17, verde: [1, 3] }], pasos: [0, 1, 2, 3], corto: 'el cruce de los semáforos' },
  '1,0': { tipo: 'cruce', luces: [{ dur: 18, verde: [0, 2] }, { dur: 13, verde: [1] }], pasos: [0, 1, 2], t0: 9, corto: 'el semáforo del paseo' },
  '2,0': { tipo: 'cruce', senal: ['', 'stop', '', ''], pasos: [0, 1], corto: 'el stop del paseo' },
  '1,2': { tipo: 'cruce', senal: ['', '', '', 'stop'], pasos: [2, 3], corto: 'el stop de la avenida' },
  '2,2': { tipo: 'cruce', senal: ['', '', '', 'ceda'], pasos: [0, 3], corto: 'el ceda de la avenida' },
  '0,1': { tipo: 'cruce', senal: ['', '', '', ''], pasos: [0], corto: 'el cruce sin señales' },
  '3,1': { tipo: 'cruce', senal: ['', '', 'ceda', ''], pasos: [2, 3], corto: 'el ceda del puerto' },
};
export const NUDOS = [];
for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) {
  const q = QUE[i + ',' + j] || { tipo: 'curva', pasos: [], corto: 'la curva' };
  NUDOS.push({ n: NUDOS.length, i, j, x: XS[i], y: YS[j], hay: [i < 3, j < 2, i > 0, j > 0], senal: ['', '', '', ''], ...q });
}
export const nudoEn = (i, j) => NUDOS[j * 4 + i];
/** El cruce que hay al otro lado de la calle que sale por el brazo q. */
export const vecino = (N, q) => (N.hay[q] ? nudoEn(N.i + DIRS[q][0], N.j + DIRS[q][1]) : null);
export const mitad = q => (q % 2 ? 40 : 45);      // del centro del cruce a la mitad de la calle
export const nombreCalle = (N, q) => (q % 2 ? VERT[N.i] : HOR[N.j]);
export const lineaDe = (N, q) => (N.tipo === 'glorieta' ? GLO.linea : N.pasos.includes(q) ? 13.3 : HW + (N.luces ? 2 : 1.5));      // eje de la línea de detención (igual que en cruces.js)
export const pasoDe = (N, q) => (N.tipo === 'glorieta' ? GLO.paso : 8.5);      // dónde empieza el paso de peatones (4 m de ancho)
const giraP = ([x, y], q) => (q === 0 ? [x, y] : q === 1 ? [-y, x] : q === 2 ? [-x, -y] : [y, -x]);
/** Punto a «a» metros del centro por el brazo q y «b» metros a la derecha de quien llega. */
export const P = (N, q, a, b) => { const u = DIRS[q]; return [N.x + u[0] * a - u[1] * b, N.y + u[1] * a + u[0] * b]; };

// ---------- las calles: qué lados tienen aparcamiento ----------
export const CALLES = [];
for (const N of NUDOS) for (const q of [0, 1]) if (N.hay[q]) {
  const Z = vecino(N, q), L = 2 * mitad(q), a0 = N.tipo === 'glorieta' ? 28 : N.tipo === 'curva' ? 17 : 19.5, a1 = L - (Z.tipo === 'glorieta' ? 28 : Z.tipo === 'curva' ? 17 : 19.5), k = CALLES.length;
  const lados = [k % 3 !== 2, k % 4 !== 1];      // a la izquierda (b < 0) y a la derecha (b > 0) mirando desde N
  CALLES.push({ k, N, q, Z, L, a0, a1, lados, nombre: nombreCalle(N, q) });
}
const COL = ['blanco', 'plata', 'negro', 'gris', 'azul', 'granate', 'rojo'];
let sem = 20261229; const rnd = () => ((sem = (sem * 48271) % 2147483647) / 2147483647), ent = (a, b) => a + (b - a) * rnd();
/** Sitios de aparcamiento: { x, y, h, calle, lado, libre }. Los libres son de donde puede salir alguien. */
export const PLAZAS = [];
for (const c of CALLES) for (const s of [0, 1]) if (c.lados[s]) {
  const n = Math.floor((c.a1 - c.a0 - 2.4) / 5.7), sg = s ? 1 : -1, u = DIRS[c.q], hueco = 1 + ((c.k * 5 + s * 3) % Math.max(1, n - 2));
  for (let i = 0; i < n; i++) { const a = c.a0 + 1.2 + 5.7 * (i + 0.5), p = P(c.N, c.q, a, sg * 5.05), h = Math.atan2(u[1], u[0]) + (s ? Math.PI : 0); PLAZAS.push({ x: p[0], y: p[1], h, calle: c.k, a, sg, libre: i === hueco || rnd() < 0.2, sale: i === hueco }); }
}
export const APARCADOS = PLAZAS.filter(p => !p.libre).map((p, i) => [+p.x.toFixed(2), +(p.y + 0).toFixed(2), +(p.h + ent(-0.02, 0.02)).toFixed(3), COL[(i * 5 + (i >> 1)) % COL.length], 0]);

// ---------- bordillos ----------
const arco = (cx, cy, r, a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => { const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; });
// esquina interior: del brazo norte (x = 4, y grande) al brazo este (y = 4, x grande)
function esquina(N) {
  if (N.tipo === 'glorieta') { const c = [17.2, 12], ang = Math.atan2(12, 17.2) * 180 / Math.PI, uno = arco(c[0], c[1], 8, 180 + ang, 270, 9), otro = uno.map(([x, y]) => [y, x]).reverse(); return [...otro, ...arco(0, 0, 13, 90 - ang, ang, 6).slice(1, -1), ...uno]; }
  const r = N.tipo === 'curva' ? 8 : 4.5; return arco(CANTO + r, CANTO + r, r, 180, 270, N.tipo === 'curva' ? 12 : 9);
}
// el mismo rincón visto desde cualquiera de las cuatro esquinas, en coordenadas del mundo y en sentido antihorario alrededor de la manzana
function rincon(N, sx, sy) { const l = esquina(N).map(([x, y]) => [N.x + sx * x, N.y + sy * y]); return sx * sy > 0 ? l : l.reverse(); }
// entrantes del aparcamiento en un lado de una calle, del cruce N al Z
const bahias = (c, sg) => (c.lados[sg > 0 ? 1 : 0] ? [[c.a0, CANTO], [c.a0 + 1.2, BAHIA], [c.a1 - 1.2, BAHIA], [c.a1, CANTO]].map(([a, b]) => P(c.N, c.q, a, sg * b)) : []);
const calleDe = (i, j, q) => CALLES.find(c => c.N === nudoEn(i, j) && c.q === q);
/** Contorno de la acera de cada manzana. */
export const MANZANAS = [];
for (let j = 0; j < 2; j++) for (let i = 0; i < 3; i++) {
  const s = calleDe(i, j, 0), e = calleDe(i + 1, j, 1), n = calleDe(i, j + 1, 0), o = calleDe(i, j, 1);
  MANZANAS.push({ i, j, x0: XS[i] + FACHADA, x1: XS[i + 1] - FACHADA, y0: YS[j] + FACHADA, y1: YS[j + 1] - FACHADA, acera: [...rincon(nudoEn(i, j), 1, 1), ...bahias(s, 1), ...rincon(nudoEn(i + 1, j), -1, 1), ...bahias(e, 1), ...rincon(nudoEn(i + 1, j + 1), -1, -1), ...bahias(n, -1).reverse(), ...rincon(nudoEn(i, j + 1), 1, -1), ...bahias(o, -1).reverse()] });
}
// borde de fuera (un hueco en la acera que rodea el barrio), en sentido antihorario
export const BORDE = (() => {
  const l = [], cur = (N, sx, sy) => { const q = arco(12, 12, 16, 180, 270, 16).map(([x, y]) => [N.x + sx * x, N.y + sy * y]); return sx * sy > 0 ? q : q.reverse(); };
  l.push(...cur(nudoEn(0, 0), 1, 1)); for (let i = 0; i < 3; i++) l.push(...bahias(calleDe(i, 0, 0), -1)); l.push(...cur(nudoEn(3, 0), -1, 1)); for (let j = 0; j < 2; j++) l.push(...bahias(calleDe(3, j, 1), -1));
  l.push(...cur(nudoEn(3, 2), -1, -1)); for (let i = 2; i >= 0; i--) l.push(...bahias(calleDe(i, 2, 0), 1).reverse()); l.push(...cur(nudoEn(0, 2), 1, -1)); for (let j = 1; j >= 0; j--) l.push(...bahias(calleDe(0, j, 1), 1).reverse()); return l;
})();

// ---------- casas ----------
const TONOS = [[0.95, 0.9, 0.8], [0.9, 0.78, 0.62], [0.96, 0.94, 0.9], [0.86, 0.68, 0.54], [0.8, 0.8, 0.78], [0.97, 0.9, 0.7], [0.78, 0.62, 0.54], [0.93, 0.86, 0.78], [0.72, 0.78, 0.8]];
const BAJOS = [['local1', 'portal0', 'local4'], ['persiana', 'portal1', 'local2'], ['oficina', 'portal0', 'cochera'], ['local7', 'local3', 'portal1'], ['muroPB', 'portal0', 'persiana'], ['local5', 'portal1', 'local8'], ['local6', 'cochera', 'portal0']];
const CASA = [], TRAJE = {}, PARQUE = [1, 1];
function casa(pts, calle, n, bajo) { const id = 'M' + CASA.length, k = CASA.length; CASA.push([id, n, pts.map(p => [+p[0].toFixed(2), +p[1].toFixed(2)]), calle]); TRAJE[id] = { tono: TONOS[(k * 5 + (k >> 2)) % TONOS.length], balcon: bajo ? 0 : (k * 7) % 4, reja: k % 3 ? 'reja' : 'liso', teja: bajo, pb: bajo ? (k % 3 ? ['muroPB', 'portal' + (k & 1), 'persiana'] : ['cochera', 'portal0', 'muroPB']) : BAJOS[(k * 3) % BAJOS.length] }; }
const F = 12;      // fondo de las casas
// una hilera a lo largo de una línea: de p a p + u·L; n: hacia dentro de la parcela. ch0 / ch1: cuánto se corta la esquina (chaflán)
function hilera(p, u, n, L, plantas, bajo, { ch0 = 0, ch1 = 0, fin0 = 0, fin1 = 0 } = {}) {
  const nc = Math.max(1, Math.round(L / 16)), cortes = [0]; for (let i = 1; i < nc; i++) cortes.push(L * i / nc + ent(-2, 2)); cortes.push(L);
  for (let i = 0; i < nc; i++) {
    const a = cortes[i], b = cortes[i + 1], en = (s, d) => [p[0] + u[0] * s + n[0] * d, p[1] + u[1] * s + n[1] * d], pts = [], cal = []; const c0 = i === 0 ? ch0 : 0, c1 = i === nc - 1 ? ch1 : 0;
    if (c0) { pts.push(en(a, c0), en(a + c0, 0)); cal.push(2, 2); } else { pts.push(en(a, 0)); cal.push(2); }
    if (c1) { pts.push(en(b - c1, 0), en(b, c1)); cal.push(2, i === nc - 1 && fin1 ? 2 : 0); } else { pts.push(en(b, 0)); cal.push(i === nc - 1 && fin1 ? 2 : 0); }
    pts.push(en(b, F)); cal.push(1); pts.push(en(a, F)); cal.push(i === 0 && fin0 ? 2 : 0); casa(pts, cal, Math.round(ent(plantas[0], plantas[1])), bajo);
  }
}
const ALTURAS = { '0,1': [[4, 6]], '2,1': [[3, 5]], '0,0': [[2, 2], 1], '1,0': [[4, 7]], '2,0': [[2, 3], 1] };
for (const m of MANZANAS) {
  if (m.i === PARQUE[0] && m.j === PARQUE[1]) continue; const [pl, bajo] = ALTURAS[m.i + ',' + m.j], W = m.x1 - m.x0, D = m.y1 - m.y0, ch = (i, j) => (nudoEn(m.i + i, m.j + j).tipo === 'glorieta' ? 11 : 3.5);
  hilera([m.x0, m.y0], [1, 0], [0, 1], W, pl, !!bajo, { ch0: ch(0, 0), ch1: ch(1, 0), fin0: 1, fin1: 1 }); hilera([m.x1, m.y1], [-1, 0], [0, -1], W, pl, !!bajo, { ch0: ch(1, 1), ch1: ch(0, 1), fin0: 1, fin1: 1 });
  hilera([m.x1, m.y0 + F], [0, 1], [-1, 0], D - 2 * F, pl, !!bajo); hilera([m.x0, m.y1 - F], [0, -1], [1, 0], D - 2 * F, pl, !!bajo);
}
{ const x0 = XS[0] - FACHADA, x1 = XS[3] + FACHADA, y0 = YS[0] - FACHADA, y1 = YS[2] + FACHADA;
  hilera([x1, y0], [-1, 0], [0, -1], x1 - x0, [2, 4], false); hilera([x0, y1], [1, 0], [0, 1], x1 - x0, [4, 6], false); hilera([x0, y0 - F], [0, 1], [-1, 0], y1 - y0 + 2 * F, [3, 5], false); hilera([x1, y1 + F], [0, -1], [1, 0], y1 - y0 + 2 * F, [3, 5], false); }
export const CASAS_MANZANA = CASA;

// ---------- pintura, señales, farolas y árboles ----------
const lineas = [], cebras = [], cedas = [], textos = [], senales = [], farolas = [], arboles = [], cajas = [], encima = [], matas = [], grad = q => q * 90;
for (const N of NUDOS) for (const q of [0, 1, 2, 3]) if (N.hay[q]) {
  const p = (a, b) => P(N, q, a, b), aL = lineaDe(N, q), aP = pasoDe(N, q), cr = N.pasos.includes(q), M = mitad(q);
  if (N.tipo !== 'curva') lineas.push({ p: [p(N.tipo === 'glorieta' ? 23.4 : aL + 0.2, 0), p(Math.min(M, aL + 15), 0)], w: 0.1 }, { p: [p(Math.min(M, aL + 17), 0), p(M, 0)], w: 0.1, t: 2, hu: 5.5 });
  else lineas.push({ p: [p(20, 0), p(M, 0)], w: 0.1, t: 2, hu: 5.5 });
  if (cr) { cebras.push({ a: p(aP + 2, -HW), b: p(aP + 2, HW), largo: 4 }); senales.push({ x: p(aP + 4.6, 5)[0], y: p(aP + 4.6, 5)[1], hacia: grad(q), t: 'S-13' }); if (N.tipo !== 'glorieta') senales.push({ x: p(aP - 0.4, -5)[0], y: p(aP - 0.4, -5)[1], hacia: grad((q + 2) % 4), t: 'S-13' }); }
  const s = N.senal[q];
  if (N.luces || s === 'stop') lineas.push({ p: [p(aL, 0.15), p(aL, HW - 0.05)], w: 0.4 }); if (s === 'ceda') lineas.push({ p: [p(aL, 0.15), p(aL, HW - 0.05)], w: 0.4, t: 0.8, hu: 0.4 });
  const pon = (t, a, b = 5) => { const [x, y] = p(a, b); senales.push({ x, y, hacia: grad(q), t }); };
  if (s === 'stop') { pon('R-2', aL + 1.4); textos.push([...p(aL + 4.4, 1.75), grad((q + 2) % 4), 'STOP']); }
  if (s === 'ceda' && N.tipo !== 'glorieta') { pon('R-1', aL + 1.4); cedas.push([...p(aL + 4.2, 1.75), grad((q + 2) % 4)]); }
  if (N.tipo === 'glorieta') { pon('R-1', 17.6, 5.4); pon('R-402', 26); }
}
// el centro de la curva, pintado siguiendo la calzada
for (const N of NUDOS) if (N.tipo === 'curva') { const sx = N.hay[0] ? 1 : -1, sy = N.hay[1] ? 1 : -1; lineas.push({ p: [[4 - 4, 20], ...arco(12, 12, 12, 180, 270, 14), [20, 0]].map(([x, y]) => [N.x + sx * x, N.y + sy * y]), w: 0.1 }); }
for (const c of CALLES) for (const s of [0, 1]) {
  const sg = s ? 1 : -1, ba = c.lados[s], p = (a, b) => P(c.N, c.q, a, sg * b), ru = Math.atan2(DIRS[c.q][1], DIRS[c.q][0]) * 180 / Math.PI + (s ? -90 : 90);
  if (ba) { const n = Math.floor((c.a1 - c.a0 - 2.4) / 5.7); for (let i = 0; i <= n; i++) lineas.push({ p: [p(c.a0 + 1.2 + 5.7 * i, 3.75), p(c.a0 + 1.2 + 5.7 * i, 5.9)], w: 0.1 }); }
  const bL = ba ? 6.7 : 4.7, bA = ba ? 6.9 : 5.1; for (const a of c.L > 85 ? [26, c.L - 26] : [c.L / 2]) { const f = p(a, bL); farolas.push([+f[0].toFixed(2), +f[1].toFixed(2), 7, ru]); }
  for (let a = 21.5, i = 0; a < c.L - 19; a += 10.4, i++) { if (farolas.some(f => hyp(f[0] - p(a, bA)[0], f[1] - p(a, bA)[1]) < 2.4) || (ba && i % 2)) continue; arboles.push([...p(a, bA).map(v => +v.toFixed(2)), +ent(0.5, 0.72).toFixed(2)]); }
}
{ // el parque
  const m = MANZANAS.find(q => q.i === PARQUE[0] && q.j === PARQUE[1]), x0 = m.x0 + 0.5, x1 = m.x1 - 0.5, y0 = m.y0 + 0.5, y1 = m.y1 - 0.5, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  encima.push({ m: 'arena', p: [[x0 + 7, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0 + 7]], y: 0.16 });
  for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const X = s => cx + sx * s, Y = s => cy + sy * s, W = (x1 - x0) / 2 - 1.5, D = (y1 - y0) / 2 - 1.5, l = [[X(3), Y(9)], [X(9), Y(3)], [X(W), Y(3)], [X(W), Y(sx < 0 && sy < 0 ? D - 9 : D)], [X(sx < 0 && sy < 0 ? W - 9 : W), Y(D)], [X(3), Y(D)]]; encima.push({ m: 'hierba', p: sx * sy > 0 ? l : [...l].reverse(), y: 0.175 });
    for (const [a, b, s] of [[12, 11, 1.05], [24, 9, 0.95], [22, 21, 1.1], [9, 22, 0.9], [30, 17, 0.85]]) arboles.push([+X(a).toFixed(1), +Y(b).toFixed(1), s]); for (const [a, b] of [[6, 6.6], [15, 4.2], [4.2, 15], [28, 25]]) matas.push([X(a), Y(b), 0.7, 0.6, 0.15]); }
  for (const [a, b, g] of [[-14, 1.9, 0], [14, -1.9, 0], [1.9, 14, 1], [-1.9, -14, 1], [-24, -1.9, 0], [24, 1.9, 0]]) { cajas.push({ x: cx + a, y: cy + b, z: 0.55, a: g ? 0.45 : 1.8, f: g ? 1.8 : 0.45, h: 0.07, color: 0x8a5f3a }, { x: cx + a, y: cy + b, z: 0.15, a: g ? 0.35 : 1.5, f: g ? 1.5 : 0.35, h: 0.4, color: 0x5b5f63 }); }
  cajas.push({ x: cx, y: cy, z: 0.16, a: 4.4, f: 4.4, h: 0.45, color: 0xb9b2a4 }, { x: cx, y: cy, z: 0.6, a: 3.8, f: 3.8, h: 0.03, color: 0x4d8fa6 }, { x: cx, y: cy, z: 0.6, a: 0.7, f: 0.7, h: 1.3, color: 0xc4bdae });
}
const FX = [[-172, -117], [172, -117], [172, 117], [-172, 117]];
for (const m of MANZANAS) if (!(m.i === PARQUE[0] && m.j === PARQUE[1])) encima.push({ m: 'hierba', p: [[m.x0 + F, m.y0 + F], [m.x1 - F, m.y0 + F], [m.x1 - F, m.y1 - F], [m.x0 + F, m.y1 - F]], y: 0.16 });
export const LUGAR = {
  plaza: 15, chaflan: 3, casas: CASA, traje: TRAJE, arboles, coches: [],
  planta: {
    base: 'manzana', calzada: [{ p: [[-141, -86], [141, -86], [141, 86], [-141, 86]] }],
    altos: [...MANZANAS.map(m => ({ m: 'baldosa', p: m.acera, h: 0.15 })), { m: 'baldosa', p: FX, hue: [BORDE], h: 0.15, b: false }, { m: 'baldosa', p: arco(NUDOS[5].x, NUDOS[5].y, GLO.isla, 0, 352, 44), h: 0.17 }],
    tiras: [['bordillo', 0.157, -0.2, 0, true, BORDE]], encima: [...encima, { m: 'hierba', p: arco(NUDOS[5].x, NUDOS[5].y, 5.6, 0, 352, 44), y: 0.182 }],
    lineas, cebras, cedas, textos, senales, farolas, cajas, matas: [...matas, ...arco(NUDOS[5].x, NUDOS[5].y, 3.6, 0, 330, 11).map(([x, y]) => [x, y, 0.75, 0.6, 0.17]), [NUDOS[5].x, NUDOS[5].y, 1.6, 1.3, 0.17]],
  },
  entorno: { alto: 0, casas: [], traje: TRAJE, arboles: [], coches: APARCADOS },
};
/** Postes, farolas y troncos: lo que para un coche en la acera. [x, y, radio, qué es] */
export const POSTES = [...farolas.map(f => [f[0], f[1], 0.12, 'una farola']), ...arboles.map(a => [a[0], a[1], 0.18, 'un árbol']), ...senales.map(s => [s.x, s.y, 0.06, 'una señal'])];
/** ¿Es calzada? (con los aparcamientos y las esquinas) */
const dentro = (Q, x, y) => { let d = false; for (let i = 0, j = Q.length - 1; i < Q.length; j = i++) if ((Q[i][1] > y) !== (Q[j][1] > y) && x < (Q[j][0] - Q[i][0]) * (y - Q[i][1]) / (Q[j][1] - Q[i][1]) + Q[i][0]) d = !d; return d; };
export const enCalzada = (x, y) => dentro(BORDE, x, y) && !MANZANAS.some(m => x > XS[m.i] && x < XS[m.i + 1] && y > YS[m.j] && y < YS[m.j + 1] && dentro(m.acera, x, y)) && hyp(x - NUDOS[5].x, y - NUDOS[5].y) > GLO.isla;

// salpicaderos.js — puestos de conducción hechos por código: hueco con visera para el cuadro (cuadro.js), volante, salpicadero y pupitre.
//   Cada función recibe P, con P.pieza(material, color, geometría, matriz): vale el Plano de vehiculos.js o una hoja() de aquí (una sola malla con color por vértice).
//   marco(c, incl, gira)           matriz de una placa que mira a quien conduce; la misma cuenta que hace cuadro.js con c, incl y gira
//   nicho(P, { c, an, al, incl })  carcasa con visera alrededor del cuadro, para que quede metido en el salpicadero y no pegado encima
//   aro(P, c, r, incl, radios)     volante
//   camion(P, z) · grua(P) · cosechadora(P) · tranvia(P)   el puesto entero
//   CUADRO                         dónde va el cuadro en cada uno (lo usan aquí y quien lo coloca): c centro, an ancho, al alto, incl cuánto mira hacia arriba
// Delante = +X, arriba = +Y, izquierda = −Z. Metros.
import * as THREE from 'three';
const PI = Math.PI, V = (x, y, z) => new THREE.Vector3(x, y, z), suelta = g => (g.index ? g.toNonIndexed() : g);
const PLASTICO = 0x1c1e22, OSCURO = 0x0b0c0e, REMATE = 0x34383e, MANDO = 0x2a2d32;
export const CUADRO = {
  camion: { c: [2.80, 2.07, -0.62], an: 0.36, al: 0.1287, incl: 0.55 }, grua: { c: [4.60, 1.87, -0.86], an: 0.33, al: 0.118, incl: 0.6 },
  cosechadora: { c: [3.31, 2.54, 0], an: 0.24, al: 0.12, incl: 0.6 }, tranvia: { c: [9.2, 1.53, 0], an: 0.4, al: 0.143, incl: 0.55 }, bus: { c: [5.63, 1.49, -0.7], an: 0.35, al: 0.125, incl: 0.5 },
};
export const marco = (c, incl = 0, gira = 0) => new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(-incl, -PI / 2 + gira, 0, 'YXZ')).setPosition(...c);
const en = (M, x, y, z, rz = 0) => M.clone().multiply(new THREE.Matrix4().makeRotationZ(rz).setPosition(x, y, z));

// ---------- Formas ----------
function rect(w, h, r, K = THREE.Shape) { const s = new K(), a = w / 2, b = h / 2; r = Math.min(r, a, b); s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.quadraticCurveTo(a, -b, a, -b + r); s.lineTo(a, b - r); s.quadraticCurveTo(a, b, a - r, b); s.lineTo(-a + r, b); s.quadraticCurveTo(-a, b, -a, b - r); s.lineTo(-a, -b + r); s.quadraticCurveTo(-a, -b, -a + r, -b); return s; }
const losa = (w, h, fondo, r = 0.01, bisel = 0.003) => new THREE.ExtrudeGeometry(rect(w - 2 * bisel, h - 2 * bisel, r), { depth: Math.max(0.001, fondo - 2 * bisel), bevelEnabled: bisel > 0, bevelThickness: bisel, bevelSize: bisel, bevelSegments: 2, curveSegments: 5 }).translate(0, 0, bisel - fondo / 2);      // centrada en su sitio
const caja = (P, color, [x, y, z], [lx, ly, lz], r = 0.012) => P.pieza('grano', color, losa(lz, ly, lx, r, Math.min(0.006, lx / 4, ly / 4, lz / 4)), marco([x, y, z]));
const perfil = (P, color, pts, z0, z1) => { const f = new THREE.Shape(); pts.forEach((p, i) => (i ? f.lineTo(...p) : f.moveTo(...p))); f.closePath(); P.pieza('grano', color, new THREE.ExtrudeGeometry(f, { depth: z1 - z0, bevelEnabled: false }), new THREE.Matrix4().makeTranslation(0, 0, z0)); };
function barra(P, color, a, b, r, r2 = r) { const A = V(...a), d = V(...b).sub(A), l = d.length(); P.pieza('grano', color, suelta(new THREE.CylinderGeometry(r2, r, l, 14)), new THREE.Matrix4().compose(A.addScaledVector(d, 0.5), new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.clone().normalize()), V(1, 1, 1))); }
const bola = (P, color, c, r) => P.pieza('grano', color, suelta(new THREE.SphereGeometry(r, 14, 10)), new THREE.Matrix4().makeTranslation(...c));

// ---------- Hueco del cuadro ----------
// s.m: matriz de la placa, si no se da c. vuelo: cuánto sale la visera por arriba; fondo: cuánto sigue por detrás; borde: grueso de la carcasa
export function nicho(P, s, { vuelo = 0.075, fondo = 0.17, borde = 0.03, color = PLASTICO } = {}) {
  const M = s.m || marco(s.c, s.incl, s.gira), W = s.an, H = s.al, f = rect(W + 2 * borde, H + 2 * borde, borde * 1.25); f.holes.push(rect(W + 0.006, H + 0.006, H * 0.12, THREE.Path));
  const g = new THREE.ExtrudeGeometry(f, { depth: 1, bevelEnabled: false, curveSegments: 6, steps: 1 }), p = g.attributes.position, alto = H / 2 + borde;      // la visera sale por arriba y casi nada por abajo
  for (let i = 0; i < p.count; i++) { const k = (p.getY(i) / alto + 1) / 2; p.setZ(i, -borde + p.getZ(i) * (borde + borde * 0.3 + vuelo * k * k)); } g.computeVertexNormals(); P.pieza('grano', color, g, M);
  const d = new THREE.ExtrudeGeometry(rect(W + 2 * borde, H + 2 * borde, borde * 1.25), { depth: 1, bevelEnabled: false, curveSegments: 6 }), q = d.attributes.position;
  for (let i = 0; i < q.count; i++) { const u = 1 - q.getZ(i); q.setXYZ(i, q.getX(i) * (1 - 0.14 * u), q.getY(i) * (1 - 0.35 * u) - u * fondo * 0.18, -borde - u * fondo); } d.computeVertexNormals(); P.pieza('grano', color, d, M);
  P.pieza('det', OSCURO, losa(W + 0.01, H + 0.01, 0.01, H * 0.12, 0), en(M, 0, 0, -0.012));
}
// ---------- Volante ---------- incl: grados que se tumba respecto a la vertical
export function aro(P, c, r, incl, radios = 4, columna = 0.36) {
  const M = marco(c, incl * PI / 180); P.pieza('grano', 0x17181b, suelta(new THREE.TorusGeometry(r, r * 0.072, 10, 44)), M);
  for (const a of radios === 4 ? [8, 172, 238, 302] : radios === 3 ? [0, 180, 270] : [0, 180]) P.pieza('grano', 0x1e2024, losa(r * 0.8, r * 0.17, 0.018, 0.01), en(M, Math.cos(a * PI / 180) * r * 0.6, Math.sin(a * PI / 180) * r * 0.6, -0.012, a * PI / 180));
  P.pieza('grano', 0x1b1d21, losa(r * 0.82, r * 0.62, 0.045, r * 0.16, 0.008), en(M, 0, -r * 0.03, -0.008)); P.pieza('det', 0x4a4f56, suelta(new THREE.TorusGeometry(r * 0.075, 0.0025, 6, 24)), en(M, 0, 0, 0.016));
  for (const s of [-1, 1]) for (let i = 0; i < 2; i++) P.pieza('det', 0x3a3e45, losa(r * 0.13, r * 0.075, 0.006, 0.004, 0.001), en(M, s * r * (0.56 + i * 0.16), r * 0.085, 0.001));      // mandos
  const n = V(0, 0, 1).transformDirection(M), O = V(...c), e = (k, x = 0, y = 0) => O.clone().addScaledVector(n, k).add(V(x, y, 0).transformDirection(M).multiplyScalar(Math.hypot(x, y))).toArray();
  barra(P, 0x141518, e(-0.02), e(-columna), 0.045, 0.055); for (const s of [-1, 1]) barra(P, 0x141518, e(-0.075, s * 0.03), e(-0.055, s * r * 0.92, 0.035), 0.011, 0.008);
}
// pantalla en su carcasa, vuelta hacia quien conduce, con un plano dibujado y una fila de botones debajo
function pantalla(P, c, an, incl, gira, botones = 6) {
  const M = marco(c, incl, gira), al = an * 0.56; P.pieza('grano', PLASTICO, losa(an + 0.036, al + 0.036 + (botones ? 0.04 : 0), 0.05, 0.016, 0.006), en(M, 0, botones ? -0.02 : 0, -0.026)); P.pieza('det', 0x0f1a26, losa(an, al, 0.004, 0.006, 0), en(M, 0, 0, 0));
  for (const [x, y, w, h, r, k] of [[-0.12, 0.1, 0.6, 0.02, 0.25, 0x35566f], [0.15, -0.16, 0.62, 0.02, -0.12, 0x35566f], [0.12, 0, 0.02, 0.5, 0.1, 0x35566f], [-0.02, -0.04, 0.03, 0.42, -0.35, 0x4b9be0]]) P.pieza('det', k, losa(an * w, an * h, 0.002, 0.002, 0), en(M, an * x, an * y, 0.003, r));
  for (let i = 0; i < botones; i++) P.pieza('det', i === botones - 1 ? 0x7a2a20 : 0x3a3e45, losa(an * 0.11, 0.016, 0.008, 0.004, 0.001), en(M, an * (i - (botones - 1) / 2) * 0.155, -al / 2 - 0.022, 0.002));
}
const rejilla = (P, M, w, h, n = 4) => { P.pieza('det', OSCURO, losa(w, h, 0.012, 0.008, 0.001), M); for (let i = 0; i < n; i++) P.pieza('det', REMATE, losa(w * 0.92, h * 0.07, 0.01, 0.002, 0), en(M, 0, h * ((i + 0.5) / n - 0.5) * 0.84, 0.004)); };

// ---------- Puestos ----------
// Cabina de camión (la misma para todos los que salen de la tractora): cintura a 1,95, luna a 2,98, mamparos a ±1,18
export function camion(P) {
  const s = CUADRO.camion, z = s.c[2];
  perfil(P, PLASTICO, [[2.985, 1.97], [2.86, 1.985], [2.74, 1.965], [2.67, 1.915], [2.645, 1.85], [2.66, 1.72], [2.72, 1.62], [2.985, 1.58]], -1.178, 1.178);
  perfil(P, 0x15171a, [[2.655, 1.80], [2.70, 1.60], [2.985, 1.56], [2.985, 1.52], [2.66, 1.56], [2.61, 1.70], [2.63, 1.80]], z - 0.34, z + 0.34);      // rodilleras
  caja(P, 0x0e0f11, [2.945, 1.985, 0], [0.03, 0.012, 2.1], 0.004);                                               // ranura del desempañador
  nicho(P, s, { vuelo: 0.085, fondo: 0.13 }); aro(P, [2.555, 2.095, z], 0.22, 37, 4, 0.3);
  pantalla(P, [2.775, 2.045, -0.22], 0.23, 0.5, -0.5); for (const q of [-1.05, 0.12, 1.05]) rejilla(P, marco([2.652, 1.87, q], 0.18), 0.15, 0.07);
  perfil(P, 0x1f2226, [[2.70, 1.90], [2.60, 1.86], [2.55, 1.74], [2.60, 1.5], [2.78, 1.5]], -0.24, 0.24);        // consola central, con botones y portavasos
  for (let i = 0; i < 8; i++) P.pieza('det', i === 3 ? 0x8a2a1e : 0x3a3e45, losa(0.036, 0.022, 0.01, 0.004, 0.001), marco([2.573, 1.795 + (i > 3 ? -0.034 : 0), -0.11 + (i % 4) * 0.05], 0.3));
  for (const q of [0.13, 0.2]) P.pieza('det', OSCURO, suelta(new THREE.CylinderGeometry(0.03, 0.03, 0.01, 18)), new THREE.Matrix4().makeTranslation(2.655, 1.884, q));
  caja(P, REMATE, [2.652, 1.83, 0.7], [0.012, 0.012, 0.62], 0.003); caja(P, 0x16181b, [2.80, 1.985, 0.72], [0.2, 0.012, 0.5], 0.02);      // moldura y bandeja del acompañante
  for (let i = 0; i < 4; i++) P.pieza('det', i ? 0x3a3e45 : 0xb58a1e, losa(0.034, 0.024, 0.01, 0.004, 0.001), marco([2.652, 1.915, -0.965 + i * 0.044 - 0.02], 0.45));      // interruptores junto a la puerta
}
export function grua(P) {
  const s = CUADRO.grua, z = s.c[2]; perfil(P, PLASTICO, [[4.93, 1.79], [4.76, 1.815], [4.64, 1.79], [4.57, 1.72], [4.60, 1.52], [4.93, 1.52]], -1.24, 1.24); caja(P, 0x0e0f11, [4.885, 1.805, 0], [0.025, 0.01, 2.2], 0.004);
  nicho(P, s, { vuelo: 0.07, fondo: 0.1 }); aro(P, [4.325, 1.9, z], 0.205, 42, 3, 0.4); pantalla(P, [4.60, 1.87, -0.46], 0.2, 0.55, -0.55); for (const q of [-0.2, 0.25, 1.05]) rejilla(P, marco([4.575, 1.73, q], 0.2), 0.14, 0.06);
  caja(P, 0x1c1e22, [3.75, 1.628, 0], [2.2, 0.02, 2.56], 0.004);      // suelo de goma
  caja(P, 0x1f2226, [4.15, 1.72, -0.42], [0.55, 0.12, 0.2], 0.03); for (const [x, k] of [[4.28, 0x2a2d31], [4.16, 0x2a2d31]]) { barra(P, 0x15171a, [x, 1.77, -0.42], [x + 0.02, 1.88, -0.42], 0.008); bola(P, k, [x + 0.02, 1.89, -0.42], 0.022); }
  for (let i = 0; i < 6; i++) P.pieza('det', i ? 0x3a3e45 : 0xb58a1e, losa(0.034, 0.022, 0.01, 0.004, 0.001), marco([4.572, 1.755, -0.2 + i * 0.044 + 0.12], 0.3));
}
export function cosechadora(P) {
  const s = CUADRO.cosechadora; perfil(P, PLASTICO, [[3.40, 1.8], [3.40, 2.46], [3.34, 2.5], [3.27, 2.47], [3.24, 2.3], [3.18, 1.8]], -0.13, 0.13); nicho(P, s, { vuelo: 0.05, fondo: 0.05, borde: 0.024 }); aro(P, [3.07, 2.587, 0], 0.19, 50, 3, 0.36); caja(P, 0x1c1e22, [2.74, 1.796, 0], [1.36, 0.02, 1.64], 0.004);      // con su alfombrilla
  // brazo derecho del asiento: palanca de avance, botones y pantalla
  caja(P, 0x202328, [2.86, 2.44, 0.42], [0.62, 0.1, 0.19], 0.03); barra(P, 0x15171a, [2.98, 2.48, 0.39], [3.0, 2.6, 0.38], 0.014); P.pieza('grano', 0x24272c, losa(0.06, 0.1, 0.045, 0.018, 0.006), marco([3.0, 2.64, 0.38], 0.4, -0.2)); for (let i = 0; i < 6; i++) P.pieza('det', [0x3a3e45, 0xb58a1e, 0x3a3e45, 0x2f7a3c, 0x3a3e45, 0x8a2a1e][i], losa(0.026, 0.026, 0.01, 0.006, 0.001), marco([2.84 - (i % 3) * 0.045, 2.495, 0.39 + (i > 2 ? 0.05 : 0)], 1.4));
  barra(P, 0x15171a, [3.12, 2.46, 0.47], [3.2, 2.62, 0.47], 0.012); pantalla(P, [3.2, 2.66, 0.46], 0.21, 0.3, -0.75, 0);
}
export function tranvia(P) {      // sin volante: palanca de marcha y freno a la izquierda, cuadro en medio y mandos de puertas a la derecha
  const s = CUADRO.tranvia, G = 0x2c3036, C = 0x8d9296, A = 0x15171a;
  perfil(P, 0x23262b, [[9.86, 1.40], [9.3, 1.44], [9.08, 1.40], [8.93, 1.30], [8.91, 1.25], [9.05, 1.16], [9.14, 0.5], [9.86, 0.5]], -1.12, 1.12); caja(P, A, [9.7, 1.42, 0], [0.04, 0.012, 1.7], 0.004); nicho(P, s, { vuelo: 0.08, fondo: 0.22 });
  // palanca (delante, marcha; atrás, freno), seta roja y pedal de hombre muerto
  const M = marco([9.0, 1.363, -0.42], PI / 2 - 0.43); P.pieza('det', A, losa(0.09, 0.2, 0.012, 0.02, 0.002), M); for (let i = 0; i < 7; i++) P.pieza('det', i > 3 ? 0x2fa04a : i < 3 ? 0xc23a24 : 0xd9dde2, losa(0.014, 0.005, 0.003, 0.001, 0), en(M, -0.032, -0.07 + i * 0.0235, 0.008)); barra(P, 0x9a9fa4, [9.0, 1.36, -0.42], [9.03, 1.48, -0.42], 0.011); P.pieza('grano', A, losa(0.1, 0.036, 0.036, 0.016, 0.006), marco([9.032, 1.495, -0.42], 0.3));
  barra(P, 0xd8b018, [9.06, 1.385, -0.66], [9.06, 1.402, -0.66], 0.04); barra(P, 0xb3170f, [9.06, 1.40, -0.66], [9.06, 1.435, -0.66], 0.022); bola(P, 0xc41c12, [9.06, 1.437, -0.66], 0.027);
  const B = marco([9.0, 1.363, 0.44], PI / 2 - 0.43); P.pieza('det', 0x1a1c20, losa(0.34, 0.17, 0.01, 0.012, 0.002), B); for (let i = 0; i < 12; i++) P.pieza('det', [0x2f9a48, 0x2f9a48, 0x3a3e45, 0x3a3e45, 0xc8901c, 0x3a3e45, 0xb23222, 0xb23222, 0x3a3e45, 0x3a3e45, 0x2f6fb0, 0x3a3e45][i], losa(0.034, 0.03, 0.014, 0.006, 0.002), en(B, -0.125 + (i % 6) * 0.05, i > 5 ? -0.038 : 0.038, 0.01));
  pantalla(P, [9.2, 1.52, 0.46], 0.24, 0.5, -0.42, 0); barra(P, A, [9.24, 1.42, -0.5], [9.2, 1.62, -0.5], 0.006); bola(P, A, [9.2, 1.63, -0.5], 0.014);      // pantalla de las puertas y micro
  // cabina: suelo, frente bajo la luna, costados, montantes, techo y mampara con su puerta
  caja(P, 0x1c1e22, [8.6, 0.48, 0], [2.5, 0.04, 2.3], 0.002); caja(P, G, [9.84, 0.95, 0], [0.05, 0.96, 1.9], 0.004); caja(P, 0x4c5157, [8.45, 2.79, 0], [2.1, 0.05, 2.1], 0.004); caja(P, 0x202327, [9.42, 2.70, 0], [0.1, 0.2, 1.75], 0.02);
  for (const k of [-1, 1]) { caja(P, G, [8.55, 0.86, k * 1.17], [2.5, 0.74, 0.05], 0.004); caja(P, 0x1a1c1f, [8.55, 1.235, k * 1.16], [2.5, 0.03, 0.08], 0.006); caja(P, 0x4c5157, [8.35, 2.66, k * 1.06], [1.95, 0.24, 0.08], 0.01); barra(P, G, [9.80, 1.18, k * 1.09], [9.40, 2.76, k * 0.93], 0.06, 0.055); caja(P, G, [7.5, 1.95, k * 1.12], [0.16, 1.5, 0.08], 0.01); }
  caja(P, G, [7.42, 1.64, 0], [0.05, 2.3, 2.26], 0.004); caja(P, 0x3a3f46, [7.45, 1.5, 0], [0.02, 1.95, 0.72], 0.02); caja(P, C, [7.475, 1.45, 0.28], [0.03, 0.03, 0.12], 0.008);
  caja(P, 0x2f3946, [8.3, 1.06, 0], [0.5, 0.12, 0.5], 0.05); caja(P, 0x2f3946, [8.04, 1.45, 0], [0.12, 0.7, 0.48], 0.05); barra(P, A, [8.3, 0.5, 0], [8.3, 1.0, 0], 0.06);      // asiento
}

// ---------- Hoja suelta: junta las piezas en una malla con color por vértice ----------
const HECHAS = new Map(); let MAT = null;
export function hoja(clave, dibuja) {      // la geometría se hace una vez y se comparte
  let g = HECHAS.get(clave);
  if (!g) {
    const p = [], n = [], k = [], C = new THREE.Color(), v = V(0, 0, 0), N = new THREE.Matrix3();
    dibuja({ pieza(m, color, geo, mt = new THREE.Matrix4()) { const q = suelta(geo), A = q.attributes.position, B = q.attributes.normal; N.getNormalMatrix(mt); C.set(color); for (let i = 0; i < A.count; i++) { v.fromBufferAttribute(A, i).applyMatrix4(mt); p.push(v.x, v.y, v.z); v.fromBufferAttribute(B, i).applyMatrix3(N).normalize(); n.push(v.x, v.y, v.z); k.push(C.r, C.g, C.b); } } });
    g = new THREE.BufferGeometry(); for (const [a, l] of [['position', p], ['normal', n], ['color', k]]) g.setAttribute(a, new THREE.BufferAttribute(new Float32Array(l), 3)); HECHAS.set(clave, g);
  }
  const m = new THREE.Mesh(g, MAT ||= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0 })); m.name = 'salpicadero'; MAT.userData.sinNieve = true; m.raycast = () => {}; m.receiveShadow = true; m.userData.sinAbollar = true; return m;
}

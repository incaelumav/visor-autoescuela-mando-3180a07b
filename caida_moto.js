// caida_moto.js — la caída de una moto CON CUERPO: cómo se va al suelo la moto y qué hace el piloto (un cuerpo articulado que resbala, rueda, vuela o da
// contra un coche). Sin three.js (vale en Node). Lo llama tras_golpe.js cuando un actor lleva «caida»; lo dibuja piezas_x_motos.js con sim.tras.cuerpo.
//
//   actor.caida = { como, en: { u } | { t } | { tras: 'A:suceso', mas }, lado: 'izq' | 'der', … }
//     como: 'delante'  la rueda delantera se cierra: cae hacia dentro, casi sin aviso
//           'gas'      se va la de atrás por acelerar: la moto se cruza y cae hacia dentro        'cruza'   lo mismo, por llevarla bloqueada
//           'encima'   («highside») se va de atrás, vuelve a agarrar de golpe, la endereza y lanza al piloto hacia el otro lado
//           'sacude'   el manillar se sacude cada vez más (cresce: segundos) hasta que tira la moto
//           'carril'   la rueda se mete en una junta y no deja corregir                            'bordillo' va rozando un bordillo: la rueda no sube
//           'zanja'    la rueda delantera cae en un hueco: la moto se clava y el piloto sigue      'vence'   casi parada, se vence y le pilla la pierna
//           'choque'   contra otro vehículo: el empujón de los vehículos lo calcula tras_golpe.js; aquí, la moto que levanta de atrás y el cuerpo
//     sinRopa: true → la ropa agarra más el suelo (el mismo deslizamiento, sin chaqueta ni guantes; solo cambia cómo se dibuja el roce)
//
// La moto no es un cuerpo libre: cada tipo de caída tiene sus reglas (cuánto tarda la rueda en irse, cómo gira) y lo demás sale de las cuentas: se vence por
// su peso, se apoya en puños, estribos y ruedas sin hundirse, y resbala según el rozamiento. El cuerpo sí es libre: 16 puntos con su masa, unidos por
// huesos que no se estiran, con topes en rodillas, codos, espalda y cuello, gravedad, y roce contra el suelo, la moto y los vehículos (perfil de cada tipo).
// Va sentado hasta que la moto lo suelta, y sale con la velocidad que llevara ESE punto de la moto: de ahí el vuelo del «highside», sin escribirlo.
// Todo se calcula al montar la escena, paso a paso y sin azar: a la misma escena, el mismo resultado en cualquier segundo t, hacia delante o hacia atrás.
//
//   sim.tras.cuerpo(t) → Float32Array de 48 números (x, alto, z de cada punto, en las coordenadas de three.js), o null si va sentado
//   sim.tras.moto = { frame(t), suelta, tS, lado, como, puntas }     inclina(t): lo tumbada que va antes de caer (rad, + a la derecha)
// SUPUESTOS NUESTROS, orientativos, elegidos para que se vea bien lo que pasa; no es una reconstrucción. Sin sangre ni heridas, y sin decir qué lesiones hay.
// PENDIENTE DE REVISAR POR UN INSTRUCTOR DE MOTO.
import { estado, DT, wrap } from './sim.js?v=827507a63e';

const G = 9.81, PASO = 1 / 300, GUARDA = 0.01, CADA = 3, hyp = Math.hypot, lim = (x, a, b) => Math.max(a, Math.min(b, x)), suave = x => { x = lim(x, 0, 1); return x * x * (3 - 2 * x); };
export const ROCES = { metal: 0.46, ropa: 0.62, casco: 0.4, chapa: 0.24, ropaTierra: 0.72, metalTierra: 0.6 };
// medidas de la moto y de quien la lleva (las de MOTO en vehiculos.js y HOM en gente.js)
const M = { fa: [0.72, 0.3], ra: [-0.7, 0.31], cadera: [-0.2, 0.88], echado: 0.44, punho: [0.42, 1, 0.31], pie: [-0.15, 0.46, 0.21] }, H = { musl: 0.42, pant: 0.42, zCad: 0.088, hombroY: 0.478, hombroZ: 0.178, brazo: 0.28, ante: 0.26, cintura: 0.1 };
const PUNTAS = [[0.42, 1, 0.37], [0.42, 1, -0.37], [-0.13, 0.36, 0.25], [-0.13, 0.36, -0.25], [-0.64, 0.5, 0.24], [0.02, 0.42, -0.17], [-0.9, 0.86, 0.05], [-0.9, 0.86, -0.05], [0.69, 0.92, 0], [0.3, 0.98, 0]];
export const PUNTOS = ['cadIzq', 'cadDer', 'cintura', 'vientre', 'homIzq', 'homDer', 'pecho', 'cabeza', 'codIzq', 'codDer', 'manIzq', 'manDer', 'rodIzq', 'rodDer', 'pieIzq', 'pieDer'];
const NP = 16, MASA = [9, 9, 9, 5, 8, 8, 9, 6, 2.2, 2.2, 1.3, 1.3, 6, 6, 3, 3], RADIO = [0.105, 0.105, 0.1, 0.02, 0.09, 0.09, 0.02, 0.145, 0.05, 0.05, 0.045, 0.045, 0.065, 0.065, 0.075, 0.075];

// ---------- giros: lo mismo que three.js con rotation.order = 'YXZ' (rumbo, tumbada, cabeceo) ----------
function aMundo(F, p, o, i = 0) {      // F: [x, alto, z, h, th, pi]
  const cp = Math.cos(F[5]), sp = Math.sin(F[5]), ct = Math.cos(F[4]), st = Math.sin(F[4]), ch = Math.cos(F[3]), sh = Math.sin(F[3]), X = p[0] * cp - p[1] * sp, y = p[0] * sp + p[1] * cp, Y = y * ct - p[2] * st, Z = y * st + p[2] * ct;
  o[i] = F[0] + X * ch + Z * sh; o[i + 1] = F[1] + Y; o[i + 2] = F[2] - X * sh + Z * ch; return o;
}
function aLocal(F, x, y, z, o) {
  const cp = Math.cos(F[5]), sp = Math.sin(F[5]), ct = Math.cos(F[4]), st = Math.sin(F[4]), ch = Math.cos(F[3]), sh = Math.sin(F[3]), dx = x - F[0], dy = y - F[1], dz = z - F[2];
  const X = dx * ch - dz * sh, Z1 = dx * sh + dz * ch, Y1 = dy * ct + Z1 * st; o[2] = -dy * st + Z1 * ct; o[0] = X * cp + Y1 * sp; o[1] = -X * sp + Y1 * cp; return o;
}
function dirMundo(F, x, y, z, o) { const cp = Math.cos(F[5]), sp = Math.sin(F[5]), ct = Math.cos(F[4]), st = Math.sin(F[4]), ch = Math.cos(F[3]), sh = Math.sin(F[3]), X = x * cp - y * sp, y1 = x * sp + y * cp, Y = y1 * ct - z * st, Z = y1 * st + z * ct; o[0] = X * ch + Z * sh; o[1] = Y; o[2] = -X * sh + Z * ch; return o; }

// ---------- perfil de cada vehículo, visto de lado: polígonos convexos (x hacia delante, alto), en el sentido contrario al reloj, y la mitad del ancho ----------
const caja = (x0, x1, y0, y1, w, z = 0, que) => ({ P: [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], w, z, que });
export const PERFIL = {      // medidos sobre los modelos del visor (Mégane, furgón, MAN y su semirremolque)
  turismo: [{ P: [[-2.1, 0.24], [2.1, 0.22], [2.2, 0.36], [2.18, 0.6], [2.0, 0.78], [1.5, 0.92], [1.05, 1.03], [-1.95, 0.95], [-2.18, 0.65]], w: 0.89, que: 'capo' }, { P: [[-1.95, 0.9], [1.1, 1.0], [0.6, 1.25], [0.2, 1.41], [-0.4, 1.44], [-1.4, 1.4], [-1.75, 1.28]], w: 0.68, que: 'luna' }],
  furgo: [{ P: [[-2.7, 0.3], [2.65, 0.28], [2.75, 0.6], [2.6, 1.02], [2.0, 1.27], [-2.7, 1.27]], w: 1, que: 'pared' }, { P: [[-2.68, 1.2], [2.05, 1.2], [1.4, 1.88], [1.0, 2.2], [0.5, 2.33], [-2.66, 2.34]], w: 0.96, que: 'pared' }],
  camion: [{ P: [[0.4, 0.46], [2.85, 0.4], [2.85, 3.45], [2.0, 3.8], [1.0, 4.02], [0.4, 4.05]], w: 1.21, que: 'pared' }, caja(-2.95, 0.4, 0.6, 1.1, 0.5, 0, 'pared'), ...[-1, 1].map(s => ({ ...rueda8(-2.2, 0.5, 0.5, 0.3), z: s * 0.95, que: 'rueda' }))],
  semi: [caja(-6.8, 6.8, 1.12, 3.98, 1.27, 0, 'caja'), caja(-6.8, -6.62, 0.43, 1.2, 1.2, 0, 'barra'), ...[-1, 1].flatMap(s => [caja(-0.41, 2.35, 0.5, 0.92, 0.03, s * 1.25, 'lateral'), caja(2.6, 2.8, 0.36, 1.12, 0.1, s * 0.62, 'pared'), ...[-1.19, -2.5, -3.81].map(x => ({ ...rueda8(x, 0.535, 0.55, 0.2), z: s * 1.05, que: 'rueda' }))])],
  bus: [caja(-6, 6, 0.3, 3.05, 1.26, 0, 'pared')],
};
function rueda8(x, y, R, w) { return { P: Array.from({ length: 8 }, (_, i) => { const a = (i + 0.5) / 8 * 2 * Math.PI; return [x + R * 1.04 * Math.cos(a), y + R * 1.04 * Math.sin(a)]; }), w }; }
const PUERTA = [-1, 1].map(s => [caja(0.4, 0.8, 0.32, 1.32, 0.42, s * 1.32, 'puerta')]);      // la hoja abierta de un coche parado
const DEMOTO = [{ P: [[-0.05, 0.28], [0.5, 0.28], [0.6, 0.72], [0.4, 0.96], [0.08, 0.97], [-0.05, 0.84]], w: 0.15 }, { P: [[-0.55, 0.45], [-0.05, 0.28], [-0.05, 0.82], [-0.5, 0.85], [-0.88, 0.9], [-0.92, 0.8]], w: 0.11 }, { ...rueda8(0.72, 0.3, 0.29, 0.05) }, { ...rueda8(-0.7, 0.31, 0.3, 0.06) }, { ...caja(0.38, 0.46, 0.95, 1.03, 0.36) }];
for (const L of [...Object.values(PERFIL), ...PUERTA, DEMOTO]) for (const q of L) { q.z = q.z || 0; q.N = q.P.map((a, i) => { const b = q.P[(i + 1) % q.P.length], l = hyp(b[0] - a[0], b[1] - a[1]); return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l, a[0], a[1]]; }); q.x0 = Math.min(...q.P.map(p => p[0])); q.x1 = Math.max(...q.P.map(p => p[0])); q.y0 = Math.min(...q.P.map(p => p[1])); q.y1 = Math.max(...q.P.map(p => p[1])); }
// cuánto se mete un punto con radio r en una pieza (en su marco) y hacia dónde sale: S = [d, nx, ny, nz], o null
const S = [0, 0, 0, 0];
function hondo(q, x, y, z, r) {
  z -= q.z; if (x < q.x0 - r || x > q.x1 + r || y < q.y0 - r || y > q.y1 + r || z > q.w + r || z < -q.w - r) return null;
  let m = Math.abs(z) - q.w, nx = 0, ny = 0, nz = z < 0 ? -1 : 1; for (const n of q.N) { const d = (x - n[2]) * n[0] + (y - n[3]) * n[1]; if (d > m) { m = d; nx = n[0]; ny = n[1]; nz = 0; } }
  if (m >= r) return null; S[0] = r - m; S[1] = nx; S[2] = ny; S[3] = nz; return S;
}

// ---------- la postura de partida: sentado en la moto (en el marco de la moto) ----------
function doblada(o, meta, la, lb, codo) {      // la rodilla o el codo, con la punta en «meta»
  const n = [meta[0] - o[0], meta[1] - o[1], meta[2] - o[2]], L = hyp(...n), d = lim(L, Math.abs(la - lb) + 1e-3, (la + lb) * 0.999); for (let i = 0; i < 3; i++) n[i] /= L; const ca = lim((la * la + d * d - lb * lb) / (2 * la * d), -1, 1), sa = Math.sqrt(1 - ca * ca), e = codo[0] * n[0] + codo[1] * n[1] + codo[2] * n[2], m = codo.map((c, i) => c - n[i] * e), l = hyp(...m);
  return [0, 1, 2].map(i => o[i] + la * (n[i] * ca + m[i] / l * sa));
}
const SENTADO = (() => {
  const L = [], a = -M.echado + 0.1, b = -M.echado - 0.06, g = (x, y, z, k, ox = 0, oy = 0) => [x * Math.cos(k) - y * Math.sin(k) + ox, x * Math.sin(k) + y * Math.cos(k) + oy, z], C = g(0, H.cintura, 0, -M.echado, ...M.cadera), P = (x, y, z) => g(x, y - H.cintura, z, b, C[0], C[1]), Q = (x, y, z) => g(x, y, z, a, ...M.cadera);
  L[0] = Q(0, 0, -H.zCad); L[1] = Q(0, 0, H.zCad); L[2] = C; L[3] = Q(0.1, 0.03, 0); L[4] = P(0, H.hombroY, -H.hombroZ); L[5] = P(0, H.hombroY, H.hombroZ); L[6] = P(0.11, 0.37, 0); { const k = P(0.0, 0.565, 0); L[7] = [k[0] + 0.03, k[1] + 0.13, 0]; }
  for (const [i, s] of [[0, -1], [1, 1]]) { const m = [M.punho[0] - 0.05, M.punho[1] + 0.02, s * M.punho[2]], p = [M.pie[0], M.pie[1], s * M.pie[2]]; L[10 + i] = m; L[8 + i] = doblada(L[4 + i], m, H.brazo, H.ante, [0, -0.5, s]); L[14 + i] = p; L[12 + i] = doblada(L[i], p, H.musl, H.pant, [1, 0.2, s * 0.15]); }
  return L;
})();
const dist = (a, b) => hyp(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
// huesos: [a, b, largo] o, con tope, [a, b, mínimo, máximo]
const RIG = { 0: [0, 0, -0.088], 1: [0, 0, 0.088], 2: [0, 0.1, 0], 3: [0.1, 0.03, 0], 4: [0, 0.478, -0.178], 5: [0, 0.478, 0.178], 6: [0.11, 0.37, 0], 7: [0.02, 0.695, 0] };
const HUESOS = [[0, 1], [0, 2], [1, 2], [0, 3], [1, 3], [2, 3], [4, 5], [4, 2], [5, 2], [4, 6], [5, 6], [2, 6]].map(([a, b]) => { const l = dist(RIG[a], RIG[b]); return [a, b, l, l]; }).concat([[4, 8, 0.28], [5, 9, 0.28], [8, 10, 0.26], [9, 11, 0.26], [0, 12, 0.42], [1, 13, 0.42], [12, 14, 0.42], [13, 15, 0.42]].map(q => [q[0], q[1], q[2], q[2]]),
  [[7, 4, 0.92, 1.08], [7, 5, 0.92, 1.08], [7, 6, 0.8, 1.16], [7, 2, 0.93, 1.02]].map(([a, b, m, n]) => { const l = dist(RIG[a], RIG[b]); return [a, b, l * m, l * n]; }),
  [[0, 4, 0.41, 0.51], [1, 5, 0.41, 0.51], [0, 5, 0.42, 0.55], [1, 4, 0.42, 0.55], [3, 6, 0.17, 0.395], [4, 10, 0.17, 0.535], [5, 11, 0.17, 0.535], [0, 14, 0.3, 0.835], [1, 15, 0.3, 0.835], [12, 13, 0.14, 0.75], [14, 15, 0.13, 1.1], [12, 6, 0.24, 9], [13, 6, 0.24, 9], [10, 2, 0.18, 9], [11, 2, 0.18, 9], [8, 2, 0.24, 9], [9, 2, 0.24, 9], [10, 11, 0.09, 9], [7, 10, 0.2, 9], [7, 11, 0.2, 9]]);
// hacia dónde tienden brazos y piernas: encogido mientras se mueve (se protege) y suelto al pararse. Pecho y cadera en su propio marco.
const TONO = { 8: [[0.13, 0.27, -0.29], [-0.03, 0.2, -0.33]], 9: [[0.13, 0.27, 0.29], [-0.03, 0.22, 0.36]], 10: [[0.32, 0.36, -0.17], [0.1, 0.02, -0.4]], 11: [[0.32, 0.36, 0.17], [0.06, -0.03, 0.44]], 12: [[0.26, -0.33, -0.12], [0.13, -0.39, -0.12]], 13: [[0.26, -0.33, 0.12], [0.05, -0.41, 0.13]], 14: [[0.02, -0.67, -0.11], [-0.03, -0.77, -0.15]], 15: [[0.02, -0.67, 0.11], [0.0, -0.82, 0.17]] };

// ---------- el cuerpo ----------
// frames(k): marco de la moto en el paso k · k1: paso en que se suelta · otros(k): [{ F, F0 (el de un paso antes), Q (perfil) }] · suelo(x, y): alto · pega: puntos que se quedan con la moto
function cuerpo({ frame, k0, k1, kMax, otros, suelo, mojado, tierra, pega = [], empuja, sinRopa, atras = 0 }) {
  const P = new Float64Array(NP * 3), V = new Float64Array(NP * 3), A = new Float64Array(NP * 3), Pre = new Float64Array(NP * 3), sale = [], q = [0, 0, 0], q2 = [0, 0, 0], n = [0, 0, 0], W = MASA.map(m => 1 / m), rE = RADIO.slice(), toques = [], visto = new Set();
  const pon = (k, B) => { const F = frame(k); for (let i = 0; i < NP; i++) aMundo(F, SENTADO[i], B, i * 3); };
  for (const i of pega) W[i] = 0;
  pon(k1, P); pon(k1 - 1, A); for (let i = 0; i < NP * 3; i++) V[i] = (P[i] - A[i]) / PASO; if (empuja) for (let i = 0; i < NP; i++) { const f = Math.min(1, Math.max(0, SENTADO[i][1] - 0.4) / 0.5); V[i * 3] += empuja[0] * f; V[i * 3 + 1] += empuja[1] * f; V[i * 3 + 2] += empuja[2] * f; }
  // lo que ya se tocaba al soltarse (va sentado encima) no empuja de golpe: se le deja un rato
  const holg = new Float64Array(NP); { const F = frame(k1); for (let i = 0; i < NP; i++) { aLocal(F, P[i * 3], P[i * 3 + 1], P[i * 3 + 2], q); let h = 0; for (const z of DEMOTO) { const s = hondo(z, q[0], q[1], q[2], RADIO[i]); if (s) h = Math.max(h, s[0]); } holg[i] = h; } }
  const zS = new Float64Array(NP), dn = new Float64Array(NP), nr = new Float64Array(NP * 3), vs = new Float64Array(NP * 3), muC = new Float64Array(NP); let quieto = 0, fin = null, k = k1, E0 = 1e9, tVeh = -9;
  const f1 = [0, 0, 0], r1 = [0, 0, 0], u1 = [0, 0, 0], f2 = [0, 0, 0], r2 = [0, 0, 0], u2 = [0, 0, 0];
  const base = (a, b, c, f, r, u) => {      // marco de tres puntos: derecha (a→b), arriba (mitad→c), delante
    let l = 0; for (let j = 0; j < 3; j++) { r[j] = P[b * 3 + j] - P[a * 3 + j]; l += r[j] * r[j]; } l = Math.sqrt(l) || 1; for (let j = 0; j < 3; j++) r[j] /= l;
    let d = 0; for (let j = 0; j < 3; j++) { u[j] = P[c * 3 + j] - (P[a * 3 + j] + P[b * 3 + j]) / 2; d += u[j] * r[j]; } l = 0; for (let j = 0; j < 3; j++) { u[j] -= r[j] * d; l += u[j] * u[j]; } l = Math.sqrt(l) || 1; for (let j = 0; j < 3; j++) u[j] /= l;
    f[0] = u[1] * r[2] - u[2] * r[1]; f[1] = u[2] * r[0] - u[0] * r[2]; f[2] = u[0] * r[1] - u[1] * r[0];
  };
  const empareja = (i, j, dx, dy, dz) => { const w = W[i] + W[j]; if (!w) return; const a = W[i] / w, b = W[j] / w; P[i * 3] += dx * a; P[i * 3 + 1] += dy * a; P[i * 3 + 2] += dz * a; P[j * 3] -= dx * b; P[j * 3 + 1] -= dy * b; P[j * 3 + 2] -= dz * b; };
  const guarda = () => { sale.push(Float32Array.from(P)); }; guarda();
  for (; k < kMax; k++) {
    const t = (k - k1) * PASO, F = frame(k + 1), F0 = frame(k), O = otros ? otros(k + 1) : [], cede = Math.exp(-t / 0.22), junto = hyp(P[6] - F[0], P[8] - F[2]) < 2.9;
    Pre.set(P); for (let i = 0; i < NP; i++) { if (W[i]) V[i * 3 + 1] -= G * PASO; for (let j = 0; j < 3; j++) P[i * 3 + j] += V[i * 3 + j] * PASO; } for (const i of pega) aMundo(F, SENTADO[i], P, i * 3);
    // resbalando, el cuerpo (que agarra más) se queda atrás y la moto sigue: mientras aún van pegados, se le ayuda a despegarse
    if (atras && t > 0.12 && t < 1.6) { const cerca = hyp((P[0] + P[3]) / 2 - F[0], (P[2] + P[5]) / 2 - F[2]); if (cerca < 1.7) { const vx = (F[0] - F0[0]) / PASO, vz = (F[2] - F0[2]) / PASO, l = hyp(vx, vz) || 1, q = atras * PASO * PASO * lim(l / 5, 0, 1); for (let i = 0; i < NP; i++) if (W[i]) { P[i * 3] -= vx / l * q; P[i * 3 + 2] -= vz / l * q; } } }
    dn.fill(0); nr.fill(0); vs.fill(0);
    // tono: cada extremo tira un poco hacia su postura, y el tronco lo nota al revés
    let sp = 0, mT = 0; for (let i = 0; i < NP; i++) { sp += MASA[i] * hyp(V[i * 3], V[i * 3 + 1], V[i * 3 + 2]); mT += MASA[i]; } sp /= mT; const suelta = 1 - suave((sp - 0.7) / 3), fz = (0.022 - 0.0205 * suelta) * suave(t / 0.25);      // al parar queda flojo: si no, el cuerpo entero se aguanta tieso como una tabla
    base(0, 1, 2, f1, r1, u1); base(4, 5, 2, f2, r2, u2); for (let j = 0; j < 3; j++) { f2[j] = -f2[j]; u2[j] = -u2[j]; }      // en el pecho, la cintura queda debajo
    for (const e in TONO) { const i = +e, Pc = i < 12, T = TONO[e], x = T[0][0] + (T[1][0] - T[0][0]) * suelta, y = T[0][1] + (T[1][1] - T[0][1]) * suelta, z = T[0][2] + (T[1][2] - T[0][2]) * suelta, f = Pc ? f2 : f1, u = Pc ? u2 : u1, r = Pc ? r2 : r1, yy = Pc ? y - 0.1 : y; if (!W[i]) continue;
      for (let j = 0; j < 3; j++) { const o = Pc ? P[6 + j] : (P[j] + P[3 + j]) / 2, d = (o + f[j] * x + u[j] * yy + r[j] * z - P[i * 3 + j]) * fz; P[i * 3 + j] += d; const b = Pc ? [2, 4, 5] : [0, 1, 2]; for (const c of b) if (W[c]) P[c * 3 + j] -= d * MASA[i] / (MASA[b[0]] + MASA[b[1]] + MASA[b[2]]); } }
    for (let it = 0; it < 12; it++) {
      for (const [a, b, m0, m1] of HUESOS) { const dx = P[a * 3] - P[b * 3], dy = P[a * 3 + 1] - P[b * 3 + 1], dz = P[a * 3 + 2] - P[b * 3 + 2], l = hyp(dx, dy, dz) || 1e-6, m = l < m0 ? m0 : l > m1 ? m1 : l; if (m === l) continue; const c = (m - l) / l; empareja(a, b, dx * c, dy * c, dz * c); }
      if (it % 3 === 0) {      // topes con sentido: la rodilla no dobla hacia delante, el muslo no se va atrás ni se abre del todo, el codo no pasa a la espalda
        base(0, 1, 2, f1, r1, u1); base(4, 5, 2, f2, r2, u2); for (let j = 0; j < 3; j++) f2[j] = -f2[j];
        for (const s of [0, 1]) {
          const h = s * 3, R = 36 + s * 3, a = 42 + s * 3, sg = s ? 1 : -1, tx = (P[R] - P[h]) / 0.42, ty = (P[R + 1] - P[h + 1]) / 0.42, tz = (P[R + 2] - P[h + 2]) / 0.42, ex = r1[1] * tz - r1[2] * ty, ey = r1[2] * tx - r1[0] * tz, ez = r1[0] * ty - r1[1] * tx, el = hyp(ex, ey, ez);
          if (el > 0.3) { const d = ((P[a] - P[R]) * ex + (P[a + 1] - P[R + 1]) * ey + (P[a + 2] - P[R + 2]) * ez) / el - 0.02; if (d > 0) empareja(14 + s, 12 + s, -d * ex / el, -d * ey / el, -d * ez / el); }
          const dF = (P[R] - P[h]) * f1[0] + (P[R + 1] - P[h + 1]) * f1[1] + (P[R + 2] - P[h + 2]) * f1[2], dL = sg * ((P[R] - P[h]) * r1[0] + (P[R + 1] - P[h + 1]) * r1[1] + (P[R + 2] - P[h + 2]) * r1[2]);
          if (dF < -0.1) { const d = -0.1 - dF; empareja(12 + s, s, f1[0] * d, f1[1] * d, f1[2] * d); } if (dL > 0.27 || dL < -0.1) { const d = (dL > 0 ? 0.27 - dL : -0.1 - dL) * sg; empareja(12 + s, s, r1[0] * d, r1[1] * d, r1[2] * d); }
          const c = 24 + s * 3, m = 12 + s * 3, dC = (P[c] - P[m]) * f2[0] + (P[c + 1] - P[m + 1]) * f2[1] + (P[c + 2] - P[m + 2]) * f2[2]; if (dC < -0.14) { const d = -0.14 - dC; empareja(8 + s, 4 + s, f2[0] * d, f2[1] * d, f2[2] * d); }
        }
      }
      // choques: la moto, los vehículos y el suelo
      for (let i = 0; i < NP; i++) { if (!W[i]) continue; const a = i * 3;
        const contra = (Q, F1, Fa, r, mu, que) => { if (Math.abs(P[a] - F1[0]) > 9 || Math.abs(P[a + 2] - F1[2]) > 9) return; aLocal(F1, P[a], P[a + 1], P[a + 2], q); for (const z of Q) { const s = hondo(z, q[0], q[1], q[2], r); if (!s) continue; const d = que ? s[0] : Math.min(s[0], 0.0009);      // la moto aparta poco a poco: si pilla un pie contra el suelo, no lo dispara
          dirMundo(F1, s[1], s[2], s[3], n); P[a] += n[0] * d; P[a + 1] += n[1] * d; P[a + 2] += n[2] * d; if (d > dn[i] * 0.5) { nr[a] = n[0]; nr[a + 1] = n[1]; nr[a + 2] = n[2]; aMundo(F1, q, q2); vs[a] = q2[0]; vs[a + 1] = q2[1]; vs[a + 2] = q2[2]; aMundo(Fa, q, q2); vs[a] -= q2[0]; vs[a + 1] -= q2[1]; vs[a + 2] -= q2[2]; muC[i] = mu; } dn[i] += d;
          if (que) tVeh = t;
          if (que && it === 0) { const c = z.que + ':' + PUNTOS[i]; if (!visto.has(c)) { visto.add(c); toques.push({ t: (k + 1 - k0) * PASO, que: z.que, parte: PUNTOS[i], v: hyp(V[a] - vs[a] / PASO, V[a + 1], V[a + 2] - vs[a + 2] / PASO) * 3.6, x: P[a], y: P[a + 1], z: P[a + 2] }); } } aLocal(F1, P[a], P[a + 1], P[a + 2], q); } };
        if (t > 0.02 && junto) contra(DEMOTO, F, F0, Math.max(0.01, RADIO[i] - holg[i] * cede), 0.25, false); for (const o of O) contra(o.Q, o.F, o.F0, RADIO[i], ROCES.chapa, true);
        const z0 = it === 0 ? (zS[i] = suelo(P[a], -P[a + 2])) : zS[i], d = z0 + rE[i] - P[a + 1]; if (d > 0) { P[a + 1] += d; if (d > dn[i] * 0.5) { nr[a] = 0; nr[a + 1] = 1; nr[a + 2] = 0; vs[a] = vs[a + 1] = vs[a + 2] = 0; muC[i] = i === 7 ? ROCES.casco * mojado : tierra(P[a], -P[a + 2]) ? ROCES.ropaTierra : ROCES.ropa * mojado; } dn[i] += d;
          if (it === 0 && !visto.has('suelo:' + PUNTOS[i])) { visto.add('suelo:' + PUNTOS[i]); toques.push({ t: (k + 1 - k0) * PASO, que: 'suelo', parte: PUNTOS[i], v: hyp(V[a], V[a + 1], V[a + 2]) * 3.6, x: P[a], y: P[a + 1], z: P[a + 2] }); } }
      }
    }
    // el roce contra el suelo sale de lo que el suelo empuja de verdad: lo que cambia la velocidad vertical del cuerpo entero, más su peso
    let empujon = 0, suma = 0; for (let i = 0; i < NP; i++) { empujon += MASA[i] * ((P[i * 3 + 1] - Pre[i * 3 + 1]) / PASO - V[i * 3 + 1]); if (dn[i] > 0 && nr[i * 3 + 1] === 1 && !vs[i * 3] && !vs[i * 3 + 2]) suma += MASA[i] * dn[i]; } const reparte = suma > 0 ? lim(empujon * PASO / suma, 0, 1) : 0;
    for (let i = 0; i < NP; i++) { const a = i * 3; if (dn[i] > 0 && W[i]) {      // quita como mucho mu veces lo que ha empujado el apoyo
      if (nr[a + 1] === 1 && !vs[a] && !vs[a + 2]) dn[i] *= reparte;
      const dx = P[a] - Pre[a] - vs[a], dy = P[a + 1] - Pre[a + 1] - vs[a + 1], dz = P[a + 2] - Pre[a + 2] - vs[a + 2], e = dx * nr[a] + dy * nr[a + 1] + dz * nr[a + 2], tx = dx - e * nr[a], ty = dy - e * nr[a + 1], tz = dz - e * nr[a + 2], l = hyp(tx, ty, tz); if (l > 1e-9) { const c = Math.min(1, muC[i] * dn[i] / l); P[a] -= tx * c; P[a + 1] -= ty * c; P[a + 2] -= tz * c; } } }
    for (let i = 0; i < NP * 3; i++) V[i] = (P[i] - Pre[i]) / PASO;
    // al salir de un apoyo no se sale disparado: un cuerpo no rebota (como mucho, medio metro por segundo)
    for (let i = 0; i < NP; i++) if (dn[i] > 0 && W[i]) { const a = i * 3, vn = (V[a] - vs[a] / PASO) * nr[a] + (V[a + 1] - vs[a + 1] / PASO) * nr[a + 1] + (V[a + 2] - vs[a + 2] / PASO) * nr[a + 2] - 0.35; if (vn > 0) { V[a] -= nr[a] * vn; V[a + 1] -= nr[a + 1] * vn; V[a + 2] -= nr[a + 2] * vn; } }
    // los músculos: lo que se mueve una parte respecto a la vecina se va frenando
    const c = 0.022 + 0.05 * suelta; for (const [a, b, m0, m1] of HUESOS) if (m0 === m1 || (a === 7 && b < 6)) { const w = W[a] + W[b]; if (!w) continue; for (let j = 0; j < 3; j++) { const d = (V[b * 3 + j] - V[a * 3 + j]) * c; V[a * 3 + j] += d * W[a] / w; V[b * 3 + j] -= d * W[b] / w; } }
    // cuentas claras: la energía del cuerpo no crece sola (un pie trabado no puede lanzarlo). Solo un vehículo que lo empuja puede dársela.
    { let K = 0, U = 0; for (let i = 0; i < NP; i++) { K += MASA[i] / 2 * (V[i * 3] ** 2 + V[i * 3 + 1] ** 2 + V[i * 3 + 2] ** 2); U += MASA[i] * G * P[i * 3 + 1]; } if (t - tVeh > 0.25 && K + U > E0 + 25 && K > 0) { let cx = 0, cz = 0, mm = 0; for (let i = 0; i < NP; i++) { cx += MASA[i] * V[i * 3]; cz += MASA[i] * V[i * 3 + 2]; mm += MASA[i]; } cx /= mm; cz /= mm; const Kc = mm / 2 * (cx * cx + cz * cz), f = Math.sqrt(lim((E0 + 25 - U - Kc) / Math.max(1e-6, K - Kc), 0, 1)); for (let i = 0; i < NP; i++) { V[i * 3] = cx + (V[i * 3] - cx) * f; V[i * 3 + 1] *= f; V[i * 3 + 2] = cz + (V[i * 3 + 2] - cz) * f; } K = Kc + (K - Kc) * f * f; } E0 = t - tVeh > 0.25 ? Math.min(E0 + 60 * PASO, K + U) : K + U; }
    let mx = 0; for (let i = 0; i < NP; i++) mx = Math.max(mx, hyp(V[i * 3], V[i * 3 + 1], V[i * 3 + 2])); const lento = suave((0.9 - sp) / 0.7) * (dn.some(x => x > 0) ? 1 : 0); if (lento) for (let i = 0; i < NP * 3; i++) V[i] *= 1 - 0.018 * lento;
    if (sp < 0.1 && mx < 0.3) quieto += PASO; else quieto = 0; if ((k + 1 - k1) % CADA === 0) guarda(); if (quieto > 0.5 && t > 1 && fin == null) { fin = k; break; }
  }
  return { L: sale, k1, toques, fin: (fin ?? k) };
}

// ---------- la moto ----------
// lo que hay que subirla para que ninguna parte se hunda, apoyada en lo que toque
function apoya(F, suelo) {
  const o = [0, 0, 0]; let alza = -9; for (const p of PUNTAS) { aMundo(F, p, o); alza = Math.max(alza, suelo(o[0], -o[2]) - o[1] + 0.012); }
  const e = dirMundo(F, 0, 0, 1, [0, 0, 0])[1], v = Math.sqrt(Math.max(0, 1 - e * e)); for (const [q, R, w] of [[M.fa, 0.3, 0.06], [M.ra, 0.31, 0.085]]) { aMundo(F, [q[0], q[1], 0], o); alza = Math.max(alza, suelo(o[0], -o[2]) - o[1] + R * v + w * Math.abs(e) * suave((Math.abs(e) - 0.5) / 0.4)); }
  return alza;
}
const TUMBADA = 1.36;      // hasta dónde llega a tumbarse: puño, estribo y ruedas en el suelo
export function instante(sim, a, en) {
  if (!en) return null; if (en.t != null) return en.t; if (en.tras) { const e = sim.eventos.find(x => x.id + ':' + x.tipo === en.tras); return e ? e.t + (en.mas || 0) : null; }
  if (en.u != null && a.U) { const s = a.dir || 1; for (let k = 1; k < sim.nT; k++) if ((a.U[k] - en.u) * s >= 0) { const d = a.U[k] - a.U[k - 1]; return (k - 1 + (Math.abs(d) > 1e-6 ? lim((en.u - a.U[k - 1]) / d, 0, 1) : 0)) * DT; } }
  if (en.s != null) for (let k = 1; k < sim.nT; k++) if (a.S[k] >= en.s) return k * DT;
  return null;
}
export function caidaMoto(sim, esc, choca, perfil) {
  const a = sim.actores.find(q => q.d.caida), c = a.d.caida, g = sim.g, ev = sim.eventos.find(e => e.tipo === 'choque'), esChoque = c.como === 'choque', t0raw = esChoque ? ev && ev.t : instante(sim, a, c.en); if (t0raw == null || (esChoque && (ev.id !== a.d.id && ev.con !== a.d.id))) return ev ? choca(sim, ev) : sim;
  if (!esChoque && ev && ev.t < t0raw) return choca(sim, ev);
  const alto0 = (x, y) => (g.altura ? g.altura(x, y) || 0 : 0), fuera = (x, y) => { const q = g.ulDe(x, y), d = q[2] ?? -q[1]; return Math.abs(d) - g.pavDer(q[0], d < 0 ? -1 : 1); }, hayTramo = g.tipo === 'tramo', acera = hayTramo && g.acera > 0;
  const suelo = !hayTramo ? alto0 : acera ? (x, y) => 0.15 * lim((fuera(x, y) - 0.05) / 0.06, 0, 1) : (x, y) => alto0(x, y) + perfil(fuera(x, y)), tierra = (x, y) => hayTramo && !acera && fuera(x, y) > 0.4, mu = g.mu || 0.75, mojado = Math.min(1, 0.55 + 0.6 * mu);
  let base = null; if (esChoque) { sim = choca(sim, ev); base = sim.tras; if (!base) return sim; }
  const t0 = esChoque ? base.t0 : t0raw, e0 = estado(sim, a, t0), kA = Math.max(1, Math.ceil(t0 / DT - 1e-6) - 1), v0 = Math.max(0.4, Math.abs(esChoque ? a.V[kA] : e0.v)), cr = e0.h, ux = Math.cos(cr), uy = Math.sin(cr);
  // lo tumbada que va por la curva (rad; + a la derecha)
  const curva = t => { const p = estado(sim, a, t - 0.1), q = estado(sim, a, t + 0.1); return lim(-Math.atan(q.v * wrap(q.h - p.h) / 0.2 / G), -0.62, 0.62); }, inclina = t => { let s = 0, n = 0; for (let d = -0.2; d <= 0.2001; d += 0.05) { const u = Math.min(t + d, t0 - 0.02); if (u > 0.1) { s += curva(u); n++; } } return n ? s / n : 0; };
  const s = c.lado === 'izq' ? -1 : c.lado === 'der' ? 1 : esChoque ? ((q => (q && q.alabeo < 0 ? -1 : 1))(base.postura(a.d.id, t0 + 0.6))) : inclina(t0) < 0 ? -1 : 1, fi0 = s * (esChoque ? 0 : inclina(t0)), como = c.como;
  // --- los demás vehículos, para que el cuerpo dé contra ellos ---
  const relojEo = (q, t) => { const m = (c.frenan || {})[q.d.id]; if (m == null || t <= t0 + m) return null; const T = 1.1, k = Math.min(1, (t - t0 - m) / (2 * T)); return estado(sim, q, Math.min(t0 + m + 2 * T * (k - k * k / 2), (sim.nT - 2) * DT)); };
  const marcoVel = () => 0, otrosA = sim.actores.filter(q => q !== a && PERFIL[q.T && q.d.tipo] && !(c.ignora || []).includes(q.d.id)), eo = (q, t) => (base && base.estado(q, t)) || (relojEo(q, t)) || estado(sim, q, Math.min(t, (sim.nT - 2) * DT)), fr = (e, R) => (R ? [e.rem[0], alto0(e.rem[0], e.rem[1]), -e.rem[1], e.rem[2], 0, 0] : [e.x, alto0(e.x, e.y), -e.y, e.h, 0, 0]); let ant = null, kAnt = -9;
  const todos = k => otrosA.flatMap(q => { const e = eo(q, t0 + k * PASO), l = [{ Q: PERFIL[q.d.tipo], F: fr(e) }]; if (q.ptaT != null && t0 + k * PASO > q.ptaT) l.push({ Q: q.d.puerta.lado === 'der' ? PUERTA[1] : PUERTA[0], F: fr(e) }); if (e.rem) l.push({ Q: PERFIL.semi, F: fr(e, true) }); return l; }), otros = k => { const A = todos(k), B = kAnt === k - 1 ? ant : todos(k - 1); A.forEach((o, i) => { o.F0 = B[i].F; }); ant = A; kAnt = k; return A; };
  // --- movimiento de la moto, paso a paso ---
  // si ya venía cruzada (actor.meneo con «queda»: rueda que patina o se bloquea), la caída sigue desde ahí
  const men = (a.d.meneo || []).find(m => m.queda), psi0 = men ? men.amp : 0, h0 = cr - s * psi0, avx = (Math.cos(cr) - Math.cos(h0)) * M.fa[0], avy = (Math.sin(cr) - Math.sin(h0)) * M.fa[0];
  const L = [], N0 = Math.round(7 / PASO), info = { suelta: null, tS: null }; let x = e0.x + avx, y = e0.y + avy, v = v0, lat = 0, fi = fi0, w = 0, psi = psi0, r = 0, cab = 0, wc = 0, alza = 0, va = 0, d = 0, vol = 0, tFin = 0;
  const topa = como === 'vence' ? 1.08 : como === 'bordillo' ? 1.2 : TUMBADA, metal = q => (tierra(x, y) ? ROCES.metalTierra : ROCES.metal * mojado) * (c.roce || 1) * q;
  for (let i = 0; i <= N0; i++) {
    const t = i * PASO; let ac = 0, dec = 0, F; const enSuelo = info.tS != null, peso = 1.55 * G / 0.62 * Math.sin(Math.max(0.04, fi)); vol = 0;
    if (como === 'delante' || como === 'carril' || como === 'bordillo' || como === 'sacude' || como === 'salta') {
      const kick = como === 'delante' ? 0.6 : como === 'sacude' ? 1 : como === 'salta' ? 0.7 : 0.55; if (i === 0) w = kick; vol = s * 0.33 * suave(t / 0.16) * (como === 'carril' || como === 'bordillo' ? -0.35 : 1); ac = peso * (como === 'carril' || como === 'bordillo' ? 0.8 : 1); dec = 0.12 * G; r = enSuelo ? r : -0.5 * suave(t / 0.4) * (como === 'delante' || como === 'salta' ? 1 : 0.3);
    } else if (como === 'gas' || como === 'cruza') {
      const T1 = c.patina ?? 0.55; r = t < T1 ? (como === 'gas' ? 1.5 : 1.2) * suave(t / 0.25) : enSuelo ? r : 1.9; vol = -s * 0.3 * suave(t / 0.3); ac = t < T1 * 0.6 ? 0 : peso; dec = (como === 'cruza' ? 0.45 : 0.15) * G;
    } else if (como === 'encima') {
      const T1 = c.patina ?? 0.5; if (t < T1) { r = 1.35 * suave(t / 0.2) * (1 - suave((t - T1 + 0.12) / 0.12)); vol = -s * 0.3 * suave(t / 0.25); ac = 0; fi = fi0 + 0.06 * suave(t / T1); dec = 0.25 * G; }
      else { r = info.suelta == null ? -4.2 * suave((t - T1) / 0.08) : enSuelo ? r : -1.4; ac = info.suelta == null ? -62 : enSuelo ? 0 : 6 * Math.sign(-0.2 - fi) * (fi > -0.4 ? 1 : 0) - 1.55 * G / 0.62 * Math.sin(Math.max(0.15, -fi)) * (fi > -TUMBADA ? 0.5 : 0); w = lim(w, -6.4, 6.4); if (info.suelta == null && fi < 0.12) { info.suelta = i; va = 1.9; } vol = -s * 0.3 * (1 - suave((t - T1) / 0.1)); dec = 0.1 * G; }
    } else if (como === 'zanja') {
      ac = t < 0.12 ? 0 : peso * 0.75; if (i === 0) { w = 0.25; } wc += (t < 0.1 ? -26 * lim(v0 / 9, 0.6, 1.5) : -(cab + 0.05) * 14 - wc * 1.6 + (cab < -0.1 ? 5 : 0)) * PASO; dec = v > 0.05 ? (t < 0.02 ? 0.5 : 4.6) * G : 0;
    } else if (como === 'vence') { if (i === 0) w = 0.12; ac = (info.tS ? 0 : 0.62 * G / 0.62 * Math.sin(Math.max(0.06, fi))); dec = 0.16 * G; vol = s * 0.33 * suave(t / 0.6); r = s && !enSuelo ? 0.12 : r; }
    else if (esChoque) {
      const D = lim((v0 * 3.6 - 6) / 60, 0, 1) * (c.levanta ?? 1); wc += (t < 0.09 ? -34 * D : -cab * 30 * (cab < 0 ? 1 : 1.4) - wc * 2.2) * PASO; ac = t < 0.12 ? 0 : peso * 0.7; if (Math.abs(t - 0.12) < PASO / 2) w = 0.5;
    }
    if (enSuelo) { dec = metal(1) * G; const q = v / Math.max(2, v0); r = info.r0 * lim(q * 1.15, 0, 1); vol = info.vol; }
    // girar y vencerse
    w += ac * PASO; fi += w * PASO; psi += r * PASO; cab += wc * PASO; if (cab > 0.02 && (esChoque || como === 'zanja')) { cab = 0.02; wc *= -0.2; }
    const lado = fi < 0 ? -1 : 1; if (Math.abs(fi) >= topa) { fi = lado * topa; const g0 = Math.abs(w); w = g0 > 1.2 ? -lado * g0 * 0.16 : 0; if (info.tS == null) { info.tS = i; info.vol = vol; info.r0 = como === 'encima' ? -1.6 : como === 'gas' || como === 'cruza' ? 1.1 : como === 'vence' || esChoque || como === 'zanja' ? 0 : como === 'bordillo' ? -0.25 : -0.9; info.cae = lado; } } else if (enSuelo) w += lado * 9 * PASO;
    // por el aire (solo al salir por encima)
    if (alza > 0 || va > 0) { alza += va * PASO; va -= G * PASO; if (alza <= 0) { alza = 0; va = va < -1.4 ? -va * 0.22 : 0; } }
    let X, Y, h; if (esChoque) { const e = base.estado(a, t0 + t) || e0; X = e.x; Y = e.y; h = e.h + (c.gira || 0) * s * -1 * suave(t / 0.9); v = Math.abs(e.v); } else { X = x; Y = y; h = cr - s * psi; }
    if (!esChoque && enSuelo && v > 0 && otrosA.length && i % 3 === 0 && L.length) { const f = L[L.length - 1].F, o = [0, 0, 0], q = [0, 0, 0]; for (const z of todos(i)) { if (hyp(z.F[0] - f[0], z.F[2] - f[2]) > 10) continue; for (const p of [...PUNTAS, [1, 0.3, 0], [-1, 0.31, 0]]) { aMundo(f, p, o); aLocal(z.F, o[0], o[1], o[2], q); if (z.Q.some(c => hondo(c, q[0], q[1], q[2], 0.04))) { const e = marcoVel(z); v = Math.min(v, e); if (info.topa == null) info.topa = i; } } } }
    F = [X, 0, -Y, h, s * fi, cab]; const up = apoya(F, suelo); let hunde = 0; if (como === 'zanja') hunde = 0.3 * suave(t / 0.07); F[1] = up - hunde + alza;
    L.push({ F, v, d, vol }); if (!esChoque) { const v1 = Math.max(0, v - dec * PASO); x += ux * (v + v1) / 2 * PASO; y += uy * (v + v1) / 2 * PASO; if (c.deriva) { const q = c.deriva * s * PASO * suave(t / 0.4) * lim(v / 3, 0, 1); x += uy * q; y -= ux * q; } d += v * PASO; v = v1; } if (v > 0.02 || Math.abs(w) > 0.05 || alza > 0) tFin = t; else if (t > tFin + 0.8 && info.tS != null) break;
    if (info.suelta == null) { const sale = esChoque ? t >= 0.0 : como === 'zanja' ? t >= 0.05 : como === 'vence' ? fi > 0.4 : fi > 1.0; if (sale) info.suelta = i; }
  }
  const ult = L.length - 1, marco = k => L[lim(k, 0, ult)].F, previo = k => { const e = estado(sim, a, Math.max(0, t0 + k * PASO)); return [e.x, alto0(e.x, e.y), -e.y, e.h, s * fi0, 0]; };
  const k1 = info.suelta ?? 0, pega = como === 'vence' ? (s < 0 ? [14] : [15]) : [];
  const vA = esChoque && info.suelta === 0 ? (k => (k < 0 ? [e0.x + ux * v0 * k * PASO, F0y(), -(e0.y + uy * v0 * k * PASO), cr, 0, 0] : marco(k))) : k => (k < 0 ? previo(k) : marco(k)); function F0y() { return marco(0)[1]; }
  const B = cuerpo({ frame: vA, k0: 0, k1, kMax: k1 + Math.round(6.5 / PASO), otros: otrosA.length ? otros : null, suelo, mojado, tierra, pega, sinRopa: c.sinRopa, atras: c.atras ?? (['delante', 'gas', 'sacude', 'salta', 'cruza'].includes(como) ? 4 : 0), empuja: como === 'encima' ? [ux * 0.2, 2.5, -uy * 0.2] : como === 'zanja' ? [0, 0.9, 0] : esChoque ? [0, lim(v0 / 14, 0, 1) * (c.sube ?? 1.1), 0] : null });
  // --- lo que ven los demás ---
  const tC = t0 + B.k1 * PASO, enL = t => { const f = lim((t - t0) / PASO, 0, ult), i = Math.min(ult - 1, Math.floor(f)), k = f - i, p = L[i], q = L[i + 1], F = p.F.map((z, j) => z + (q.F[j] - z) * k); return { F, v: p.v + (q.v - p.v) * k, d: p.d + (q.d - p.d) * k, vol: p.vol + (q.vol - p.vol) * k }; };
  const cuerpoEn = t => { if (t < tC) return null; const f = lim((t - tC) / GUARDA, 0, B.L.length - 1), i = Math.min(B.L.length - 2, Math.floor(f)), k = f - i; if (i < 0) return B.L[0]; const p = B.L[i], q = B.L[i + 1], o = new Float32Array(NP * 3); for (let j = 0; j < o.length; j++) o[j] = p[j] + (q[j] - p[j]) * k; return o; };
  const post = t => { const p = enL(t); return { x: p.F[0], y: -p.F[2], h: p.F[3], v: p.v, d: p.d, th: p.F[4], cabeceo: p.F[5], sube: p.F[1] - alto0(p.F[0], -p.F[2]), caida: true }; };
  const tS = t0 + (info.tS ?? 60) * PASO, tQ = Math.max(t0 + tFin, t0 + B.fin * PASO), metros = (() => { const p = B.L[0], q = B.L[B.L.length - 1]; return hyp(q[6] - p[6], q[8] - p[8]); })(), F1 = marco(info.tS ?? 60), nuevos = [];
  nuevos.push({ t: t0, tipo: 'cae', id: a.d.id }); if (B.k1 > 0) nuevos.push({ t: tC, tipo: 'suelta', id: a.d.id }); const tc = B.toques.find(q => q.que !== 'suelo' && q.que !== undefined), ts = B.toques.find(q => q.que === 'suelo'); if (tc) nuevos.push({ t: t0 + tc.t, tipo: 'contra', id: a.d.id, que: tc.que }); if (ts) nuevos.push({ t: t0 + ts.t, tipo: 'alSuelo', id: a.d.id }); nuevos.push({ t: t0 + B.fin * PASO, tipo: 'quieto', id: a.d.id });
  const mas = { quien: a.d.id, moto: { frame: t => enL(t), suelta: tC, t0, tS, lado: s, como, puntas: PUNTAS, v0, topa: info.topa == null ? null : t0 + info.topa * PASO, sinRopa: !!c.sinRopa }, cuerpo: cuerpoEn, cuerpoFin: t0 + B.fin * PASO, toques: B.toques.map(q => ({ ...q, t: t0 + q.t })), inclina: t => (t >= t0 ? 0 : inclina(t)), suelo };
  // los que ven la caída y frenan: su reloj se va parando (así siguen su misma trayectoria)
  const frenan = c.frenan || {}, reloj = (b, t) => { const m = frenan[b.d.id]; if (m == null || t < t0 + m) return [t, 1]; const T = 1.1, k = Math.min(1, (t - t0 - m) / (2 * T)); return [t0 + m + 2 * T * (k - k * k / 2), 1 - k]; };
  if (esChoque) {
    const p0 = base.postura, c0 = base.caeEn; Object.assign(base, mas); base.caeEn = id => (id === a.d.id ? t0 : c0 ? c0(id) : null); base.postura = (id, t) => (id === a.d.id ? (t >= t0 ? { ...post(t) } : null) : p0(id, t));
    sim.eventos = [...sim.eventos, ...nuevos].sort((p, q) => p.t - q.t); sim.dur = Math.max(sim.dur, tQ + 1.5); base.fin = Math.max(base.fin, tQ); return sim;
  }
  const gs = { t: tS, tipo: 'choque', id: a.d.id, con: 'suelo', fijo: 'suelo', x: F1[0], y: -F1[2] };
  const tras = { t0, fin: tQ, tipo: 'caida', v0: v0 * 3.6, inclina: Math.abs(fi0) * 180 / Math.PI, tSuelo: tS, metros: { moto: L[ult].d, persona: metros }, mellas: () => [], ...mas, golpes: [{ t0: tS, t1: tS + 0.1, a: a.d.id, b: 'suelo', x: gs.x, y: gs.y, vr: 0, dv: [0, 0], ux: ux * 3, uy: uy * 3 }], postura: (id, t) => (id === a.d.id && t >= t0 ? post(t) : null) };
  tras.estado = (b, t) => { if (b !== a && frenan[b.d.id] != null && t > t0) { const [q, k] = reloj(b, t), e = estado(sim, b, Math.min(q, (sim.nT - 2) * DT)); return k < 1 ? { ...e, v: e.v * k, freno: true } : null; } if (b !== a || t < t0) return null; const p = post(t), e = estado(sim, a, Math.min(t0, (sim.nT - 2) * DT)); return { ...e, x: p.x, y: p.y, h: p.h, v: p.v, s: e.s + Math.min(p.d, 60) * (t < tS ? 1 : 0) + (t >= tS ? Math.min(post(tS).d + 2.2 * (1 - Math.exp(-(t - tS))), 60) : 0), a: 0, volante: enL(t).vol, chocado: true, freno: false, atras: false, inter: null }; };
  sim.eventos = [...sim.eventos.filter(e => e.t <= t0 + 1e-9 || (e.id !== a.d.id && e.con !== a.d.id && e.tipo !== 'choque')), ...nuevos, gs].sort((p, q) => p.t - q.t); sim.tras = tras; sim.dur = Math.max(t0 + 4.5, tQ + (a.d.caida.cola || 1.5)); a.choque = t0; return sim;
}

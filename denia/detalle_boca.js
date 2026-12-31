// detalle_boca.js — el final de Marqués de Campo junto al puerto y las dos puntas de Fontanella, contrastado con las fotos aéreas ICV 2021-2023 y PNOA 2024.
//   BOCA             sitios para SINGULARES (detalle_singulares.js): patio, toldo blanco, remolque rojo, bolardo extraíble
//   bocaArboles(A)   Int16Array [x·10, y·10, radio·10, clase] → la misma lista con las copas de aquí en su sitio y tamaño (verde.js)
//   bocaVida(S)      mesas de las terrazas (vida.js)
//   BOCA_APARCADOS   vehículos parados del patio, con la misma forma que APARCATS de detalle_real.js
// OBSERVADO en foto: patio gris y no césped; copa única de unos 15 m; toldo blanco de 9,8 × 6,3 m pegado a la casa de teja; mesas sueltas delante; remolque rojo (solo en 2023).
// De OpenStreetMap: bolardo extraíble (435,5, 286,8). SUPUESTO: alturas, especie, modelo de los vehículos, forma del remolque, gente sentada y el sitio exacto de cada mesa.
// En Fontanella NO hay toldos: la franja clara y oscura de las fotos es la fachada con balcones de los edificios de 9 y 10 plantas, tumbada por la perspectiva (el LiDAR da 30 m de alto justo ahí).
import * as THREE from 'three';
import { Pieza, AC } from '../figuras_base.js?v=252f47eb68';
const PI = Math.PI, hyp = Math.hypot;

function patio(o) {
  o.suelo('hormigon', 0x8f9091, [[590.4, 172.6], [591.6, 175.4], [594.6, 178.3], [598, 179.4], [601.6, 178.9], [605.2, 176.6], [608, 173.4], [610.2, 169.6], [611.7, 165.4], [612.6, 160.6], [612.9, 153.6], [609.4, 153.4], [600.9, 161.9], [598.7, 164.9]], 0.035, { max: 2 });
}

// a→b el lado de la pared; w hacia fuera. Lona tensada en paños, con caída hacia fuera y faldón corto
function toldoBlanco(o) {
  const a = [592.7, 158.3], b = [585.1, 164.3], w = 6.2, L = hyp(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L, P = (s, v) => [a[0] + ux * s - uy * v, a[1] + uy * s + ux * v], z = o.nv(...P(L / 2, w / 2)), n = 4, l = L / n, B = 0xf1f0ea, F = 0xd5d7d6, H = v => z + 3.15 - 0.075 * v;
  for (let i = 0; i < n; i++) { const s0 = i * l + 0.03, s1 = (i + 1) * l - 0.03, K = 5, T = (s, v) => { const t = (s - s0) / (s1 - s0), e = 0.09 * Math.sin(t * PI) * Math.sin(v / w * PI); return [...P(s, v), H(v) - e]; }; for (let j = 0; j < 4; j++) for (let k = 0; k < K; k++) { const x0 = s0 + (s1 - s0) * j / 4, x1 = s0 + (s1 - s0) * (j + 1) / 4, v0 = w * k / K, v1 = w * (k + 1) / K, q = [T(x0, v0), T(x1, v0), T(x1, v1), T(x0, v1)], d = q.map(p => [p[0], p[1], p[2] - 0.012]); o.quad('duro', B, ...q, null, AC.lana); o.quad('duro', 0xdcdad2, d[3], d[2], d[1], d[0], null, AC.lana); }
    { const p = [...P(s0, w), H(w)], q = [...P(s1, w), H(w)], g = (r, e) => [r[0], r[1], r[2] - e]; o.quad('duro', B, g(p, 0.24), g(q, 0.24), q, p, null, AC.lana); o.quad('duro', B, g(q, 0.24), g(p, 0.24), p, q, null, AC.lana); } }
  for (const v of [0.08, w - 0.04]) o.barra(F, [...P(0, v), H(v) - 0.05], [...P(L, v), H(v) - 0.05], 0.035, AC.laca, 8);
  for (let i = 0; i <= n; i++) { const s = Math.min(L, i * l); o.barra(F, [...P(s, 0.08), H(0.08) - 0.05], [...P(s, w - 0.04), H(w) - 0.05], 0.03, AC.laca, 6); if (i % 2 === 0) { const p = P(s, w - 0.04), zp = o.nv(...p); o.barra(F, [...p, zp], [...p, H(w) - 0.05], 0.04, AC.laca, 10); o.caja('duro', 0x8d9296, ...p, zp, 0.22, 0.22, 0.012, Math.atan2(uy, ux), AC.metal); o.obs.push(['c', ...p, 0.07]); } }
}

// remolque de carga abierto, rojo, sin rótulo
function remolqueRojo(o, x, y, g) {
  const P = new Pieza(), R = 0xa8231c, N = 0x24282b, G = 0x9da3a6, rueda = (sx, sz) => new THREE.Matrix4().makeRotationX(PI / 2).setPosition(sx, 0.31, sz);
  P.caja(N, AC.laca, [0, 0.46, 0], [2.3, 0.08, 1.16], 0.015); P.caja(0x5b4a3a, AC.mate, [0, 0.52, 0], [2.36, 0.03, 1.26], 0.005);
  for (const s of [-1, 1]) { P.caja(R, AC.laca, [0, 0.74, s * 0.64], [2.42, 0.42, 0.035], 0.012); P.caja(R, AC.laca, [0, 0.96, s * 0.64], [2.46, 0.05, 0.06], 0.012); for (const u of [-0.8, 0, 0.8]) P.caja(R, AC.laca, [u, 0.74, s * 0.668], [0.05, 0.42, 0.03], 0.006); P.caja(G, AC.plast, [0, 0.68, s * 0.79], [0.86, 0.04, 0.2], 0.015); for (const u of [-1, 1]) P.caja(G, AC.plast, [u * 0.43, 0.56, s * 0.79], [0.04, 0.24, 0.2], 0.012); P.torno(0x1b1c1d, AC.goma, [[0.16, -0.08], [0.28, -0.08], [0.31, -0.05], [0.31, 0.05], [0.28, 0.08], [0.16, 0.08]], rueda(0, s * 0.79), 22); P.torno(0xb9bec1, AC.metal, [[0.01, -0.05], [0.17, -0.06], [0.17, 0.06], [0.01, 0.05]], rueda(0, s * 0.79), 16); P.tubo(N, AC.laca, [1.15, 0.43, s * 0.45], [2.05, 0.43, 0], 0.032, 8); P.caja(0xb3261e, AC.plast, [-1.225, 0.6, s * 0.5], [0.03, 0.1, 0.2], 0.008); }
  for (const s of [-1, 1]) P.caja(R, AC.laca, [s * 1.2, 0.74, 0], [0.035, 0.42, 1.28], 0.012);
  P.tubo(N, AC.laca, [1.85, 0.02, 0.1], [1.85, 0.6, 0.1], 0.026, 8); P.torno(0x1b1c1d, AC.goma, [[0.02, -0.025], [0.085, -0.025], [0.085, 0.025], [0.02, 0.025]], new THREE.Matrix4().makeRotationX(PI / 2).setPosition(1.85, 0.085, 0.1), 14); P.caja(N, AC.laca, [2.12, 0.45, 0], [0.2, 0.08, 0.09], 0.02);
  o.pieza(P, x, y, o.nv(x, y) + 0.035, g); const c = Math.cos(g), s = Math.sin(g); o.obs.push(['s', x - c * 0.5, y - s * 0.5, x + c * 0.5, y + s * 0.5, 0.8], ['s', x + c * 1.1, y + s * 1.1, x + c * 2.1, y + s * 2.1, 0.12]);
}

// bolardo que se saca con llave: tubo de acero con banda reflectante, tapa y marco en el suelo
function bolardoExtraible(o) { const x = 435.5, y = 286.8, z = o.nv(x, y); o.caja('duro', 0x7d8286, x, y, z, 0.3, 0.3, 0.012, 0.86, AC.metal); o.torno('duro', 0x3d4246, x, y, z, [[0.075, 0.01], [0.075, 0.02], [0.05, 0.03], [0.05, 0.86], [0.045, 0.9], [0.01, 0.915]], 22, { redondo: 1, ac: AC.laca }); o.torno('duro', 0xe9e9e4, x, y, z, [[0.0515, 0.68], [0.0515, 0.78]], 22, { redondo: 1, ac: AC.plast }); o.caja('duro', 0xc3a23a, x + 0.052, y, z + 0.12, 0.05, 0.05, 0.06, 0, AC.metal); o.obs.push(['c', x, y, 0.07]); }

export const BOCA = [
  { id: 'boca-marques', x: 598, y: 166, r: 420, haz: o => { patio(o); toldoBlanco(o); remolqueRojo(o, 611.5, 161.8, 0.26); } },
  { id: 'bolardo-fontanella', x: 435.5, y: 286.8, r: 160, haz: bolardoExtraible },
];
// furgoneta y coche blancos vistos junto al árbol (2023 y 2024), sin rótulos
export const BOCA_APARCADOS = [{ t: 'furgo', x: 598.3, y: 177.4, h: 3, l: 5.9, w: 2 }, { t: 'turismo', x: 592.7, y: 172, h: -45, l: 4.3, w: 1.8 }];

const QUITA = [[604, 170.5, 6.6], [554.1, 173.2, 0.5], [551.6, 172.2, 0.5], [549.3, 163.3, 0.5], [552.3, 163.3, 0.5]];
const PON = [[601.4, 171.4, 5.4, 0], [597.7, 173.2, 3.9, 0], [600.4, 175.2, 3.6, 0], [604.6, 174, 3.9, 0], [605.2, 169.4, 3.8, 0], [601, 167.6, 3.6, 0], [554.4, 173.8, 4, 0], [549.7, 163.4, 3.9, 0], [543.8, 169.4, 2.6, 0]];
export function bocaArboles(A) { const o = []; for (let i = 0; i < A.length; i += 4) { const x = A[i] / 10, y = A[i + 1] / 10; if (x > 540 && x < 615 && QUITA.some(q => hyp(x - q[0], y - q[1]) < q[2])) continue; o.push(A[i], A[i + 1], A[i + 2], A[i + 3]); } for (const [x, y, r, e] of PON) o.push(Math.round(x * 10), Math.round(y * 10), Math.round(r * 10), (e + 1) << 4); return new Int16Array(o); }

// mesas: [x, y, rumbo, modelo, gente sentada (0-4), sombrilla]
const MESAS = [[581.2, 174.2, 0.3, 1, 2], [583.2, 172, 1.1, 1, 3], [584.8, 175.5, 0.7, 1, 0], [586.7, 175.6, 0.1, 1, 0], [586, 173.4, 1.3, 1, 2], [581.6, 169.6, 0.5, 1, 0], [584.2, 169.5, 0.2, 1, 4], [579.2, 167.2, 0.9, 1, 0], [581.2, 165.7, 0.4, 1, 2], [578.7, 164.4, 1.2, 1, 0], [558.6, 163, 0.2, 2, 0], [560, 164.4, 0.8, 2, 2], [561.4, 162.9, 0.5, 2, 0], [560.1, 161.3, 1.0, 2, 3]];
export function bocaVida(S) {
  for (const q of S.mesa || []) if (hyp(q[0] - 588, q[1] - 161) < 7) q[3] &= ~2;      // las que hay bajo el toldo blanco no llevan sombrilla
  let n = 0; for (const [x, y, g, m, k] of MESAS) { const L = []; for (let i = 0; i < 4; i++) { const a = g + i * PI / 2 + 0.06 * ((n * 7 + i * 3) % 5 - 2), r = 0.72 + 0.03 * ((n + i) % 3); L.push([x + Math.cos(a) * r, y + Math.sin(a) * r, a + PI]); } S.mesa.push([x, y, g, 1, 1, 1, L, m, k ? 1 : 0]); for (let i = 0; i < k; i++) S.gente.push([...L[(i + n) % 4], (n * 5 + i * 3) % 12, 1, 1]); n++; }
}

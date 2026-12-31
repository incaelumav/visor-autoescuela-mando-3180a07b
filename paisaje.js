// paisaje.js — el campo de las carreteras, con vida: fincas, olivares, viñas, mies, encinas, flores, piedras, vallados, un cortijo con humo, un pueblo a lo
// lejos con su torre, tendido eléctrico, molinos, placas solares, montes en capas, pájaros, un tractor y coches por una carretera lejana.
// Lo montan suelo_tramo.js (carreteras) y suelo.js (cruces y glorietas de fuera de poblado) cuando ya han llegado las texturas.
//
//   const U = uniformesCampo(semilla)          color del pasto y de la tierra de esta carretera; van en el sombreador del terreno (GLSL_CAMPO, CAMPO_VIVO)
//   const p = await montaPaisaje({ … })        { grupo, paso(t), ponAmbiente(T), ponSim(sim, grupos), libera() }
//
// Cada carretera tiene su paisaje (olivar, meseta, viñedo, dehesa, vega o sierra) y su época del año, sacados de sus datos: siempre los mismos para la misma.
// Reglas: nada de esto entra en la simulación. Cerca de la vía solo hay hierba, flores y piedras (menos de 0,9 m); lo alto, lejos y nunca entre la cámara y la
// acción (cabe). ponSim quita lo que pilla cerca de por donde pasa alguien o de una pieza de la escena (un camino, una casa, un tractor).
import * as THREE from 'three';
import { comun, bosque } from './plantas.js?v=ad0ccd16cc';
import { U_VIDA, GLSL_NUBE, conViento, encadena, hayVida, alCambiarVida } from './vida.js?v=ad0ccd16cc';

const TAU = Math.PI * 2, V3 = (x, y, z) => new THREE.Vector3(x, y, z), lim = (x, a, b) => Math.max(a, Math.min(b, x)), suave = x => { x = lim(x, 0, 1); return x * x * (3 - 2 * x); };
const azar = semilla => { let t = semilla >>> 0; return () => { t += 0x6D2B79F5; let r = Math.imul(t ^ (t >>> 15), 1 | t); r ^= r + Math.imul(r ^ (r >>> 7), 61 | r); return ((r ^ (r >>> 14)) >>> 0) / 4294967296; }; };
export const semillaDe = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); return (h ^ (h >>> 15)) >>> 0; };
const C = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
const LADO = 2600;      // metros que cubre el mapa de fincas (como el de parcelas del suelo)

// ---------- qué paisaje y qué época ----------
export const PAISAJES = {
  olivar: { fincas: { olivar: 7, mies: 2, barbecho: 1.5, almendro: 1, prado: 1 }, monte: [70, 210], tierra: 0x9c6844, arbol: 'redondo' },
  meseta: { fincas: { mies: 8, barbecho: 3, girasol: 2, placas: 0.8, prado: 1 }, monte: [30, 90], tierra: 0xa98457, arbol: 'chopo' },
  vinedo: { fincas: { vina: 7, mies: 2.5, barbecho: 1, almendro: 1, pinar: 0.6 }, monte: [60, 240], tierra: 0xa67350, arbol: 'chopo' },
  dehesa: { fincas: { dehesa: 7, prado: 3, pinar: 1 }, monte: [90, 280], tierra: 0x94795a, arbol: 'redondo' },
  vega: { fincas: { huerta: 4, mies: 2, almendro: 3, prado: 2, chopera: 1.6 }, monte: [110, 330], tierra: 0x80664a, arbol: 'chopo' },
  sierra: { fincas: { pinar: 4, prado: 6, dehesa: 1.5 }, monte: [180, 520], tierra: 0x85745f, arbol: 'pino' },
};
// pasto: de qué color se pone la hierba; seco: cuánto; calva: por dónde asoma la tierra (más bajo, más tierra)
export const EPOCAS = {
  primavera: { pasto: [0.92, 1.22, 0.42], seco: 0.35, calva: 0.7, flores: 1, hoja: [1, 1, 1] },
  verano: { pasto: [2.05, 1.6, 0.74], seco: 0.86, calva: 0.6, flores: 0.12, hoja: [0.95, 0.95, 0.86] },
  otono: { pasto: [1.55, 1.3, 0.66], seco: 0.66, calva: 0.61, flores: 0.1, hoja: [1.12, 0.96, 0.7] },
  invierno: { pasto: [1.18, 1.16, 0.66], seco: 0.6, calva: 0.58, flores: 0.03, hoja: [0.86, 0.88, 0.86] },
};
export function queCampo(semilla, op = {}) {
  const r = azar(semilla), kP = Object.keys(PAISAJES), a = r(), b = r(), pide = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new Map();
  const nombre = op.paisaje || pide.get('paisaje') || kP[a * kP.length | 0], epoca = op.epoca || pide.get('epoca') || (b < 0.36 ? 'primavera' : b < 0.68 ? 'verano' : b < 0.87 ? 'otono' : 'invierno');
  return { nombre, epoca, P: PAISAJES[nombre] || PAISAJES.meseta, Q: EPOCAS[epoca] || EPOCAS.primavera };
}

// ---------- el terreno: pasto de la época, calvas de tierra, fincas y sombra de las nubes ----------
export function uniformesCampo(campo) {
  const uno = new THREE.DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1, THREE.RGBAFormat), tie = new THREE.DataTexture(new Uint8Array([150, 130, 100, 255]), 1, 1, THREE.RGBAFormat); uno.needsUpdate = tie.needsUpdate = true;
  const t = C(campo.P.tierra);
  return { uVida: U_VIDA.uVida, uNube: U_VIDA.uNube, uRelojN: U_VIDA.uReloj, uPasto: { value: new THREE.Vector3(...campo.Q.pasto) }, uSeco: { value: campo.Q.seco }, uCalva: { value: campo.Q.calva }, uTierra: { value: new THREE.Vector3(...t) },
    uEjeF: { value: new THREE.Vector2(1, 0) }, tFincas: { value: uno }, tTierra: { value: tie }, _suyas: [uno, tie] };
}
export const GLSL_CAMPO = GLSL_NUBE + `
uniform float uVida; uniform float uSeco; uniform float uCalva; uniform vec3 uPasto; uniform vec3 uTierra; uniform vec2 uEjeF; uniform sampler2D tFincas; uniform sampler2D tTierra;
void campoVivo( inout vec3 col, vec2 m, float d ) {
  vec4 a = texture2D( tDetalle, GIRA_D * m / 137.0 ), b = texture2D( tDetalle, m / 29.0 + 0.37 ); float z = a.g * 0.62 + b.g * 0.38, fino = texture2D( tDetalle, m / 4.3 ).a - 0.5, lejos = smoothstep( 60.0, 420.0, d );
  float lum = dot( col, vec3( 0.3, 0.55, 0.15 ) ); col = mix( col, lum * uPasto, uSeco * smoothstep( 0.18, 0.62, z + 0.12 + fino * 0.1 ) );
  vec3 tie = texture2D( tTierra, m / 2.6 ).rgb; tie = uTierra * ( 0.35 + 1.5 * dot( tie, vec3( 0.3333 ) ) / 0.2 * 0.5 ) * ( 0.8 + 0.7 * ( b.g - 0.3 ) );
  float cal = smoothstep( uCalva, uCalva + 0.09, a.g * 0.35 + b.g * 0.65 + fino * 0.22 ); col = mix( col, tie, cal * ( 0.8 - 0.35 * lejos ) );
  vec4 f = texture2D( tFincas, m / ${LADO.toFixed(1)} + 0.5 );
  if ( f.a > 0.01 ) {      // finca: hasta 0,5, cuánto tapa; de ahí en adelante, con surcos
    float tapa = smoothstep( 0.08, 0.42, f.a + fino * 0.12 ), sur = clamp( ( f.a - 0.55 ) * 2.4, 0.0, 1.0 ), q = dot( m, vec2( - uEjeF.y, uEjeF.x ) ) / 2.8, an = fwidth( q );
    float ra = mix( smoothstep( 0.22, 0.42, abs( fract( q ) - 0.5 ) ), 0.42, smoothstep( 0.2, 0.75, an ) );
    vec3 cu = f.rgb * f.rgb * ( 0.84 + 0.42 * ( b.g - 0.35 ) + 0.5 * fino * ( 1.0 - lejos ) ) * ( 0.75 + 0.5 * a.g ); cu = mix( cu, mix( cu * 1.05, uTierra * 0.62, ra ), sur );
    col = mix( col, cu, tapa );
  }
  float dm = d; col *= nubeN( vec3( m.x, 0.0, - m.y ), dm );
}`;
export const CAMPO_VIVO = `
if ( uVida > 0.5 ) campoVivo( diffuseColor.rgb, vUvW, length( vViewPosition ) );`;

// ---------- piezas de geometría con color por vértice ----------
class Pieza {
  constructor() { this.p = []; this.n = []; this.c = []; this.i = []; }
  cara(P, c) { const [A, B, , D] = P, u = B.map((v, i) => v - A[i]), w = P[P.length - 1].map((v, i) => v - A[i]), k = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...k) || 1, o = this.p.length / 3; for (const q of P) { this.p.push(...q); this.n.push(k[0] / l, k[1] / l, k[2] / l); this.c.push(...c); } for (let j = 2; j < P.length; j++) this.i.push(o, o + j - 1, o + j); return this; }
  caja(x, y, z, sx, sy, sz, c, techo = c) {      // (x, y, z): centro de la base
    const a = x - sx / 2, b = x + sx / 2, d = z - sz / 2, e = z + sz / 2, f = y, h = y + sy;
    this.cara([[a, f, e], [b, f, e], [b, h, e], [a, h, e]], c).cara([[b, f, d], [a, f, d], [a, h, d], [b, h, d]], c).cara([[b, f, e], [b, f, d], [b, h, d], [b, h, e]], c).cara([[a, f, d], [a, f, e], [a, h, e], [a, h, d]], c);
    return this.cara([[a, h, e], [b, h, e], [b, h, d], [a, h, d]], techo);
  }
  tejado(x, y, z, sx, al, sz, c, muro, vuelo = 0.35) {      // a dos aguas, con la cumbrera a lo largo de x
    const a = x - sx / 2, b = x + sx / 2, d = z - sz / 2, e = z + sz / 2, h = y + al, v = vuelo, k = al * v / (sz / 2);
    this.cara([[a - v, y - k, e + v], [b + v, y - k, e + v], [b + v, h, z], [a - v, h, z]], c).cara([[b + v, y - k, d - v], [a - v, y - k, d - v], [a - v, h, z], [b + v, h, z]], c);
    return this.cara([[b, y, e], [b, y, d], [b, h, z]], muro).cara([[a, y, d], [a, y, e], [a, h, z]], muro);
  }
  tubo(a, b, r0, r1, c, n = 6) { const A = V3(...a), B = V3(...b), D = B.clone().sub(A).normalize(), U = Math.abs(D.y) > 0.9 ? V3(1, 0, 0) : V3(0, 1, 0), X = U.clone().cross(D).normalize(), Y = D.clone().cross(X), o = this.p.length / 3;
    for (let i = 0; i <= n; i++) { const an = i / n * TAU, v = X.clone().multiplyScalar(Math.cos(an)).addScaledVector(Y, Math.sin(an)); for (const [P, r] of [[A, r0], [B, r1]]) { this.p.push(P.x + v.x * r, P.y + v.y * r, P.z + v.z * r); this.n.push(v.x, v.y, v.z); this.c.push(...c); } if (i) { const k = o + i * 2; this.i.push(k - 2, k, k + 1, k - 2, k + 1, k - 1); } } return this; }
  bola(x, y, z, rx, ry, rz, c, w = 7, h = 5) { const g = new THREE.SphereGeometry(1, w, h), P = g.attributes.position, o = this.p.length / 3; for (let i = 0; i < P.count; i++) { const a = P.getX(i), b = P.getY(i), d = P.getZ(i), l = Math.hypot(a / rx, b / ry, d / rz) || 1; this.p.push(x + a * rx, y + b * ry, z + d * rz); this.n.push(a / rx / l, b / ry / l, d / rz / l); this.c.push(...c); } for (const i of g.index.array) this.i.push(o + i); g.dispose(); return this; }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setIndex(this.i); return g; }
}
const CAL = C(0xf1ece0), TEJA = C(0xa85a3c), TEJA2 = C(0x8d4a33), HUECO = C(0x2c2f33), MADERA = C(0x6b5138), PIEDRA = C(0xb9a88b), GRIS = C(0x9aa0a4), CHAPA = C(0xc9cdcc), GALVA = C(0xa6acb0), VERJA = C(0x7d6a50);
const GEO = {      // cada una se hace una vez y vale para todas las carreteras
  cortijo() {      // cuerpo de dos plantas, nave de aperos, tapia y portón. Mira hacia +z
    const A = new Pieza(); A.caja(0, -2, 0, 16, 8.4, 8, CAL); A.tejado(0, 6.4, 0, 16, 2.2, 8, TEJA, CAL); A.caja(12.5, -2, 1, 9, 6, 7, CAL); A.tejado(12.5, 4, 1, 9, 1.7, 7, TEJA2, CAL);
    A.caja(-4.6, 7, -1.2, 1, 2.6, 1, CAL, TEJA2); A.caja(-14.5, -2, 6, 13, 3.7, 0.4, CAL, TEJA); A.caja(-20.8, -2, 0, 0.4, 3.7, 12, CAL, TEJA); A.caja(4, -2, 10.5, 24, 3.6, 0.4, CAL, TEJA);
    for (const x of [-5.6, -2, 2, 5.6]) { A.caja(x, 3.9, 4.02, 1, 1.4, 0.06, HUECO); if (x !== 2) A.caja(x, 0.9, 4.02, 1, 1.5, 0.06, HUECO); } A.caja(2, 0, 4.02, 1.5, 2.5, 0.08, MADERA); A.caja(12.5, 0, 4.52, 3, 3, 0.08, MADERA); for (const x of [-5.6, -2, 2, 5.6]) A.caja(x, 3.9, -4.02, 1, 1.3, 0.06, HUECO); return A.geo();
  },
  casa() { const A = new Pieza(); A.caja(0, -3, 0, 9, 8.6, 7, CAL); A.tejado(0, 5.6, 0, 9, 1.7, 7, TEJA, CAL); for (const x of [-2.7, 0, 2.7]) { A.caja(x, 3.4, 3.52, 0.9, 1.3, 0.05, HUECO); A.caja(x, 0.7, 3.52, 0.9, 1.6, 0.05, HUECO); A.caja(x, 3.4, -3.52, 0.9, 1.3, 0.05, HUECO); } A.caja(3, 6, 1, 0.7, 1.7, 0.7, CAL); return A.geo(); },
  iglesia() { const A = new Pieza(); A.caja(0, -4, 0, 24, 14, 11, PIEDRA); A.tejado(0, 10, 0, 24, 3, 11, TEJA2, PIEDRA); A.caja(-14, -4, 0, 7, 27, 7, PIEDRA); for (const s of [-1, 1]) for (const [x, z, a, b] of [[-14, 3.52 * s, 1.6, 0.06], [-14 + 3.52 * s, 0, 0.06, 1.6]]) A.caja(x, 17.4, z, a, 3.2, b, HUECO); const h = 23; for (const [p, q] of [[[-3.8, 3.8], [3.8, 3.8]], [[3.8, 3.8], [3.8, -3.8]], [[3.8, -3.8], [-3.8, -3.8]], [[-3.8, -3.8], [-3.8, 3.8]]]) A.cara([[p[0] - 14, h, p[1]], [q[0] - 14, h, q[1]], [-14, h + 8.5, 0]], TEJA2); return A.geo(); },
  nave() { const A = new Pieza(); A.caja(0, -2, 0, 30, 8, 15, CHAPA); A.tejado(0, 6, 0, 30, 2.1, 15, GRIS, CHAPA, 0.5); for (const x of [-9, 0, 9]) A.caja(x, 0, 7.52, 4.6, 4.6, 0.06, C(0x4e6a7c)); for (const x of [19.5, 25]) { A.tubo([x, -2, 0], [x, 9, 0], 2.4, 2.4, GALVA, 12); A.tubo([x, 9, 0], [x, 10.9, 0], 2.5, 0.2, GRIS, 12); } return A.geo(); },
  torre() {      // torre de celosía de alta tensión, 31 m; la línea va a lo largo de x
    const A = new Pieza(), c = GALVA, L = (a, b, r = 0.09) => A.tubo(a, b, r, r, c, 3), an = y => (y < 20 ? 2.6 - y * 0.095 : 0.7 - (y - 20) * 0.03), Y = [-1, 5, 10, 14.5, 18.5, 22, 25, 28, 31];
    for (let k = 1; k < Y.length; k++) { const a = an(Y[k - 1]), b = an(Y[k]); for (const [x, z] of [[1, 1], [1, -1], [-1, -1], [-1, 1]]) { L([a * x, Y[k - 1], a * z], [b * x, Y[k], b * z], 0.12); L([a * x, Y[k - 1], a * z], x * z > 0 ? [-b * x, Y[k], b * z] : [b * x, Y[k], -b * z], 0.07); } }
    for (const [y, l] of [[22, 5.4], [25.4, 4.6], [28.6, 3.8]]) for (const s of [-1, 1]) { L([0, y + 0.9, s * 0.6], [0, y, s * l], 0.09); L([0, y, s * 0.6], [0, y, s * l], 0.1); A.tubo([0, y - 1.5, s * l], [0, y, s * l], 0.12, 0.07, C(0x5a4a40), 4); } return A.geo();
  },
  poste() { const A = new Pieza(); A.tubo([0, -0.5, 0], [0, 8.6, 0], 0.15, 0.1, MADERA, 6); A.caja(0, 8, 0, 0.12, 0.12, 1.9, MADERA); for (const z of [-0.8, 0, 0.8]) A.tubo([0, 8.12, z], [0, 8.36, z], 0.05, 0.04, C(0xd9d4c4), 5); return A.geo(); },
  molino() { const A = new Pieza(), B = C(0xeceeee); A.tubo([0, -4, 0], [0, 78, 0], 2.2, 1.25, B, 10); A.caja(0, 77.2, -1.2, 3, 3.2, 8.4, B); A.bola(0, 78.8, 3.6, 1.4, 1.4, 1.6, B); return A.geo(); },
  palas() { const A = new Pieza(), B = C(0xf2f3f3); for (let k = 0; k < 3; k++) { const a = k * TAU / 3, c = Math.cos(a), s = Math.sin(a), P = (r, w, z) => [c * r - s * w, s * r + c * w, z]; for (const [r0, r1, w0, w1] of [[1, 9, 0.9, 1.5], [9, 38, 1.5, 0.35]]) { A.cara([P(r0, -w0 * 0.4, 0.2), P(r1, -w1 * 0.4, 0.1), P(r1, w1 * 0.6, 0), P(r0, w0 * 0.6, 0)], B); A.cara([P(r0, w0 * 0.6, 0), P(r1, w1 * 0.6, 0), P(r1, -w1 * 0.4, 0.1), P(r0, -w0 * 0.4, 0.2)], B); } } return A.geo(); },
  placa() { const A = new Pieza(), a = C(0x16243f), b = C(0xb8bec4); A.cara([[-6, 0.7, 1.4], [6, 0.7, 1.4], [6, 2.3, -1.2], [-6, 2.3, -1.2]], a).cara([[6, 0.66, 1.4], [-6, 0.66, 1.4], [-6, 2.26, -1.2], [6, 2.26, -1.2]], b); for (let i = -2; i <= 2; i++) A.cara([[i * 2.4 - 0.05, 0.72, 1.4], [i * 2.4 + 0.05, 0.72, 1.4], [i * 2.4 + 0.05, 2.32, -1.2], [i * 2.4 - 0.05, 2.32, -1.2]], b); for (const x of [-4, 4]) A.tubo([x, -0.6, 0], [x, 1.5, 0], 0.08, 0.08, b, 4); return A.geo(); },
  valla() { const A = new Pieza(); A.tubo([0, -0.3, 0], [0, 1.15, 0], 0.055, 0.045, VERJA, 5); for (const y of [0.4, 0.72, 1.04]) A.caja(1.5, y, 0, 3, 0.022, 0.022, GALVA); return A.geo(); },
  tapia() { const A = new Pieza(), r = azar(4); for (let k = 0; k < 3; k++) for (let i = 0; i < 6; i++) { const v = 0.72 + r() * 0.45; A.caja(-1.25 + i * 0.5 + (k % 2) * 0.2 + r() * 0.06, k * 0.27 - 0.1 * (k === 0), (r() - 0.5) * 0.08, 0.5, 0.29 + 0.1 * (k === 0) + r() * 0.05, 0.42 - k * 0.05, PIEDRA.map(q => q * v)); } return A.geo(); },
  piedra() { const A = new Pieza(), r = azar(9), g = new THREE.IcosahedronGeometry(1, 1), P = g.attributes.position, m = new Map(); for (let i = 0; i < P.count; i++) { const k = [P.getX(i), P.getY(i), P.getZ(i)].map(v => v.toFixed(2)).join(); if (!m.has(k)) m.set(k, 0.74 + r() * 0.42); const f = m.get(k); A.p.push(P.getX(i) * f, P.getY(i) * f * 0.7, P.getZ(i) * f * 0.85); } for (let i = 0; i < P.count; i += 3) { A.i.push(i, i + 1, i + 2); const v = 0.8 + r() * 0.35; for (let k = 0; k < 3; k++) A.c.push(v, v * 0.97, v * 0.9); } const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(A.p, 3)); G.setAttribute('color', new THREE.Float32BufferAttribute(A.c, 3)); G.computeVertexNormals(); g.dispose(); return G; },
  paca() { const A = new Pieza(), p = C(0xc9a758), d = C(0xa5853f); A.tubo([-0.65, 0.72, 0], [0.65, 0.72, 0], 0.75, 0.75, p, 14); for (const s of [-1, 1]) { const P = []; for (let i = 0; i < 14; i++) { const a = i / 14 * TAU * -s; P.push([0.65 * s, 0.72 + Math.cos(a) * 0.75, Math.sin(a) * 0.75]); } A.cara(s > 0 ? P.reverse() : P.reverse(), d); } return A.geo(); },
  vaca() { const A = new Pieza(), c = [1, 1, 1], o = [0.5, 0.5, 0.5]; A.bola(0, 1.02, 0, 0.92, 0.42, 0.36, c); A.bola(1.05, 0.72, 0, 0.32, 0.17, 0.14, c); A.tubo([0.72, 1.08, 0], [1.02, 0.8, 0], 0.2, 0.13, c, 6); for (const x of [-0.62, 0.58]) for (const z of [-0.2, 0.2]) A.tubo([x, 0, z], [x, 0.85, z], 0.055, 0.11, o, 5); A.tubo([-0.92, 1.15, 0], [-1.0, 0.5, 0], 0.03, 0.025, o, 4); return A.geo(); },
  oveja() { const A = new Pieza(), c = C(0xe9e1cf), o = C(0x5a4a3c); A.bola(0, 0.58, 0, 0.48, 0.29, 0.27, c); A.bola(0.55, 0.5, 0, 0.16, 0.1, 0.09, o); for (const x of [-0.27, 0.27]) for (const z of [-0.12, 0.12]) A.tubo([x, 0, z], [x, 0.4, z], 0.03, 0.035, o, 4); return A.geo(); },
  tractor() { const A = new Pieza(), v = C(0x2f7a3a), n = C(0x1a1b1c), a = C(0xd8b21c); A.caja(1.1, 0.9, 0, 1.9, 0.75, 0.8, v); A.caja(-0.5, 0.9, 0, 1.4, 0.5, 1.2, v); A.caja(-0.5, 1.4, 0, 1.3, 1.1, 1.15, C(0x41525c), v); for (const s of [-1, 1]) { A.tubo([-0.7, 0.85, s * 0.75], [-0.7, 0.85, s * 1.1], 0.85, 0.85, n, 14); A.tubo([-0.7, 0.85, s * 1.1], [-0.7, 0.85, s * 1.12], 0.45, 0.45, a, 10); A.tubo([1.6, 0.5, s * 0.6], [1.6, 0.5, s * 0.85], 0.5, 0.5, n, 12); } A.caja(-2.3, 0.45, 0, 1.2, 0.35, 2.8, C(0x8d2f24)); A.tubo([1.5, 1.6, 0.25], [1.5, 2.3, 0.25], 0.05, 0.05, n, 5); return A.geo(); },
  cochecillo() {      // para la carretera lejana: se ve a más de cien metros. El color de la copia tiñe la carrocería
    const A = new Pieza(), b = [1, 1, 1], n = [0.03, 0.03, 0.035], g = [0.06, 0.08, 0.1]; A.caja(0, 0.32, 0, 4.2, 0.5, 1.74, b); A.cara([[-1.75, 0.82, 0.8], [0.95, 0.82, 0.8], [0.3, 1.42, 0.66], [-1.35, 1.42, 0.66]], g).cara([[0.95, 0.82, -0.8], [-1.75, 0.82, -0.8], [-1.35, 1.42, -0.66], [0.3, 1.42, -0.66]], g).cara([[0.95, 0.82, 0.8], [0.95, 0.82, -0.8], [0.3, 1.42, -0.66], [0.3, 1.42, 0.66]], g).cara([[-1.75, 0.82, -0.8], [-1.75, 0.82, 0.8], [-1.35, 1.42, 0.66], [-1.35, 1.42, -0.66]], g).cara([[-1.35, 1.42, 0.66], [0.3, 1.42, 0.66], [0.3, 1.42, -0.66], [-1.35, 1.42, -0.66]], b);
    for (const x of [-1.3, 1.35]) for (const s of [-1, 1]) A.tubo([x, 0.31, s * 0.66], [x, 0.31, s * 0.88], 0.31, 0.31, n, 9).cara([0, 1, 2, 3, 4, 5, 6, 7].map(i => [x + Math.cos(-s * i / 8 * TAU) * 0.3, 0.31 + Math.sin(-s * i / 8 * TAU) * 0.3, s * 0.88]).map(p => p).reverse(), [0.35, 0.35, 0.37]); return A.geo();
  },
  camioncillo() { const A = new Pieza(), b = [1, 1, 1], n = [0.03, 0.03, 0.035]; A.caja(-1.6, 1.05, 0, 8.4, 2.6, 2.45, [0.85, 0.85, 0.84]); A.caja(3.9, 0.6, 0, 2, 2.4, 2.35, b); A.caja(4.92, 1.75, 0, 0.05, 0.95, 2, [0.05, 0.07, 0.09]); A.caja(-0.5, 0.65, 0, 10, 0.4, 1, n); for (const x of [-4.6, -3.4, 3.8]) for (const s of [-1, 1]) A.tubo([x, 0.5, s * 0.8], [x, 0.5, s * 1.16], 0.5, 0.5, n, 9); return A.geo(); },
  pajaro() { const g = new THREE.BufferGeometry(), v = [0.35, 0, 0, -0.3, 0, 0, 0.12, 0, 0.09, -0.05, 0.02, 0.75, -0.12, 0, 0.09, 0.12, 0, -0.09, -0.05, 0.02, -0.75, -0.12, 0, -0.09]; g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setIndex([0, 1, 4, 0, 4, 2, 0, 5, 1, 1, 5, 7, 2, 4, 3, 5, 6, 7]); return g; },
};
const geo = n => comun('paisaje|' + n, () => GEO[n]());

// ---------- tarjetas de hierba, flores, mies, vid y girasol ----------
const CELDA = { hierba: 0, seca: 1, amapola: 2, margarita: 3, amarilla: 4, trigo: 5, vid: 6, girasol: 7 };
const atlas = anis => comun('paisaje|atlas' + anis, () => {
  const W = 1024, H = 512, S = 256, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d', { willReadFrequently: true }), r = azar(61);
  const brizna = (X, Y, x0, alto, cae, an, col) => { x.fillStyle = col; const a = X + x0, f = Y + S, t = lim(x0 + cae, 6, S - 6) + X; x.beginPath(); x.moveTo(a - an, f); x.quadraticCurveTo(a - an * 0.6 + cae * 0.2, f - alto * 0.6, t, f - alto); x.quadraticCurveTo(a + an * 0.6 + cae * 0.2, f - alto * 0.6, a + an, f); x.fill(); return [t, f - alto]; };
  const verde = v => `rgb(${60 + v * 46 | 0},${92 + v * 44 | 0},${34 + v * 22 | 0})`, paja = v => `rgb(${128 + v * 52 | 0},${112 + v * 44 | 0},${62 + v * 32 | 0})`, mata = X => 0.42 + 0.58 * Math.sqrt(Math.max(0, 1 - ((X - 128) / 112) ** 2)), sitio = i => [(i % 4) * S, (i / 4 | 0) * S];
  const espiga = (a, b, col, l = 26) => { x.fillStyle = col; for (let k = 0; k < 7; k++) { x.beginPath(); x.ellipse(a + (k % 2 ? 3 : -3), b + k * l / 8, 3.4, 5.4, k % 2 ? 0.5 : -0.5, 0, TAU); x.fill(); } };
  const flor = (a, b, R, col, cen, n) => { x.fillStyle = col; for (let k = 0; k < n; k++) { const q = k / n * TAU + r(); x.beginPath(); x.ellipse(a + Math.cos(q) * R * 0.55, b + Math.sin(q) * R * 0.42, R * 0.55, R * 0.42, q, 0, TAU); x.fill(); } x.fillStyle = cen; x.beginPath(); x.arc(a, b, R * 0.32, 0, TAU); x.fill(); };
  x.save(); const corta = i => { const [X, Y] = sitio(i); x.restore(); x.save(); x.beginPath(); x.rect(X, Y, S, S); x.clip(); return [X, Y]; };
  { const [X, Y] = corta(0); for (let i = 0; i < 120; i++) { const v = r(), X0 = 22 + (r() + r()) * 106; brizna(X, Y, X0, (90 + r() * 145) * mata(X0), (r() - 0.5) * 80, 2 + r() * 2, r() < 0.2 ? paja(v * 0.6) : verde(v)); } }
  { const [X, Y] = corta(1); for (let i = 0; i < 110; i++) { const v = r(), X0 = 22 + (r() + r()) * 106, p = brizna(X, Y, X0, (90 + r() * 145) * mata(X0), (r() - 0.5) * 70, 1.5 + r() * 1.6, paja(v)); if (r() < 0.4) espiga(p[0], p[1], paja(v * 0.8), 18); } }
  for (const [i, col, cen, R, n, k] of [[2, ['#d2231c', '#e8402c', '#b81914'], '#1c1410', 17, 4, 9], [3, ['#d9d6cc', '#e6e4dc', '#cbc6b8'], '#e2b11c', 12, 9, 14], [4, ['#f2c814', '#fadb3c', '#dcae10'], '#c78f10', 9, 4, 26]]) { const [X, Y] = corta(i); for (let j = 0; j < 46; j++) brizna(X, Y, 30 + r() * 196, 50 + r() * 100, (r() - 0.5) * 70, 1.6 + r() * 1.6, verde(r())); for (let j = 0; j < k; j++) { const p = brizna(X, Y, 30 + r() * 196, 90 + r() * 135, (r() - 0.5) * 40, 1.4, verde(r() * 0.6)); flor(p[0], Math.max(Y + R * 1.2, p[1]), R * (0.8 + r() * 0.4), col[r() * 3 | 0], cen, n); } }
  { const [X, Y] = corta(5); for (let i = 0; i < 88; i++) { const v = r(), p = brizna(X, Y, 8 + r() * 240, 165 + r() * 70, (r() - 0.5) * 22, 1.8, paja(0.2 + v * 0.6)); espiga(p[0], p[1], paja(0.4 + v * 0.6), 34); } }
  { const [X, Y] = corta(6); x.strokeStyle = '#4b3726'; x.lineWidth = 11; x.beginPath(); x.moveTo(X + 128, Y + S); x.quadraticCurveTo(X + 118, Y + 200, X + 130, Y + 150); x.stroke(); for (let i = 0; i < 330; i++) { const a = r() * TAU, q = Math.sqrt(r()), px = X + 128 + Math.cos(a) * q * 112, py = Y + 104 + Math.sin(a) * q * 84, v = r() * (0.45 + 0.55 * (1 - (py - Y) / 190)); x.fillStyle = `rgb(${54 + v * 74 | 0},${84 + v * 78 | 0},${30 + v * 34 | 0})`; x.beginPath(); for (let k = 0; k < 5; k++) { const w = k / 5 * TAU + a; x.lineTo(px + Math.cos(w) * 11, py + Math.sin(w) * 10); x.lineTo(px + Math.cos(w + 0.6) * 6, py + Math.sin(w + 0.6) * 6); } x.fill(); } }
  { const [X, Y] = corta(7); for (let j = 0; j < 3; j++) { const px = 60 + j * 66, al = 178 + r() * 34, p = brizna(X, Y, px, al, 8 - r() * 16, 4, verde(0.5)); for (let k = 0; k < 5; k++) { x.fillStyle = verde(r()); x.beginPath(); x.ellipse(X + px + (k % 2 ? 26 : -26), Y + S - 30 - k * 28, 25, 12, k % 2 ? -0.45 : 0.45, 0, TAU); x.fill(); } flor(p[0], p[1] + 8, 33, '#f0b414', '#4a2f14', 14); } }
  x.restore(); const D = x.getImageData(0, 0, W, H).data; const FON = [[84, 110, 46], [140, 122, 72], [84, 100, 46], [96, 116, 60], [104, 116, 44], [178, 152, 92], [70, 98, 40], [84, 104, 40]];
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const k = (j * W + i) * 4, f = FON[(j / S | 0) * 4 + (i / S | 0)]; if (D[k + 3] < 24) { D[k] = f[0]; D[k + 1] = f[1]; D[k + 2] = f[2]; D[k + 3] = 0; } else D[k + 3] = Math.min(255, D[k + 3] * 2); }
  const t = new THREE.DataTexture(new Uint8Array(D.buffer.slice(0)), W, H, THREE.RGBAFormat); c.width = c.height = 0; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = anis; t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t;
});
const geoTarjeta = () => comun('paisaje|tarjeta', () => { const p = [], n = [], uv = [], ix = []; for (let k = 0; k < 2; k++) for (const s of [1, -1]) { const c = Math.cos(k * 1.57 + 0.3), q = Math.sin(k * 1.57 + 0.3), o = p.length / 3; p.push(-0.5 * c, 0, -0.5 * q, 0.5 * c, 0, 0.5 * q, 0.5 * c, 1, 0.5 * q, -0.5 * c, 1, -0.5 * q); for (let i = 0; i < 4; i++) n.push(0, 1, 0); uv.push(0, 1, 1, 1, 1, 0, 0, 0); if (s > 0) ix.push(o, o + 1, o + 2, o, o + 2, o + 3); else ix.push(o, o + 2, o + 1, o, o + 3, o + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); return g; });

// ---------- montes en capas ----------
// Van con la cámara (casi): así siempre están lejos y no se llega nunca a ellos. La bruma los funde con el horizonte según lo espeso que esté el aire.
function geoMontes(R, alto, picos, semilla, campo) {
  const N = 260, K = 6, p = [], c = [], ix = [], r = azar(semilla), F = Array.from({ length: 7 }, (_, i) => [2 + i * i + (r() * 3 | 0), r() * TAU, 1 / (1 + i * 0.75)]), inv = campo.epoca === 'invierno', verde = campo.epoca === 'verano' ? C(0x8b8458) : campo.epoca === 'primavera' ? C(0x62794a) : C(0x74724c), roca = C(0x8d8172), nieve = C(0xf2f5fa), t = r() * TAU;
  const cresta = a => { let h = 0, s = 0; for (const [n, f, w] of F) { const v = Math.sin(a * n + f); h += w * (picos ? 1 - Math.abs(v) : 0.5 + 0.5 * v); s += w; } h /= s; return alto * (0.25 + 1.1 * h * h) * (0.72 + 0.28 * Math.sin(a * 2 + t)); };
  const rug = (a, k) => Math.sin(a * 61 + k * 2.1 + semilla % 7) * 0.5 + Math.sin(a * 113 - k * 3.7) * 0.32 + Math.sin(a * 29 + k * 5.3) * 0.5;
  for (let i = 0; i <= N; i++) { const a = i / N * TAU, h = cresta(a % TAU); for (let k = 0; k < K; k++) { const f = k / (K - 1), q = k === K - 1 ? 1 : f, y = -30 + (h + 30) * Math.pow(q, 1.15) + (k && k < K - 1 ? rug(a, k) * h * 0.075 : k ? rug(a, k) * h * 0.02 : 0), d = R + f * alto * 1.5 + rug(a + 1, k) * alto * 0.12; p.push(Math.cos(a) * d, y, Math.sin(a) * d);
    const v = 0.85 + 0.2 * rug(a, k * 1.7), pel = lim((y / alto - 0.45) * 2.2 + rug(a * 1.3, k) * 0.25, 0, 1), ni = inv && alto > 250 ? lim((y / alto - 0.55) * 5 + rug(a, k) * 0.6, 0, 1) : 0; for (let e = 0; e < 3; e++) c.push(((verde[e] * (1 - pel) + roca[e] * pel) * v) * (1 - ni) + nieve[e] * ni * 0.8); } if (i) for (let k = 1; k < K; k++) { const o = i * K + k; ix.push(o - K - 1, o - K, o, o - K - 1, o, o - 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(ix); g.computeVertexNormals();
  const n = g.attributes.normal; if (n.getX(3) * p[9] + n.getZ(3) * p[11] > 0 || n.getY(3) < 0) { for (let i = 0; i < ix.length; i += 3) [ix[i + 1], ix[i + 2]] = [ix[i + 2], ix[i + 1]]; g.setIndex(ix); g.computeVertexNormals(); }
  return g;
}
const matMontes = () => encadena(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0, transparent: true }), '|montes', sh => {
  sh.vertexShader = sh.vertexShader.replace('#include <project_vertex>', 'vec4 mvPosition = viewMatrix * vec4( transformed + vec3( cameraPosition.x, 0.0, cameraPosition.z ) * 0.92, 1.0 ); gl_Position = projectionMatrix * mvPosition; gl_Position.z = min( gl_Position.z, gl_Position.w * 0.9999 ); vAltoM = transformed.y;').replace('#include <common>', '#include <common>\nvarying float vAltoM;');
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vAltoM;').replace('#include <fog_fragment>', `
#ifdef USE_FOG
  float bM = 1.0 - exp( - pow( fogDensity * vFogDepth * 0.72, 2.0 ) ); bM += ( 1.0 - bM ) * 0.45 * exp( - max( vAltoM, 0.0 ) / 55.0 );
  gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, bM ); gl_FragColor.a = 1.0 - smoothstep( 0.93, 0.998, bM ); if ( gl_FragColor.a < 0.02 ) discard;
#endif`);
});

// ---------- montaje ----------
// c: { semilla, campo, U (uniformesCampo), dist(x, y) → metros por fuera de lo pavimentado, alto(x, y) → terreno, altoReal(x, y) → con las cuestas, libre(x, y, m), cabe(x, y, h),
//      eje: [x, y, rumbo], M (materiales del suelo: hojas, corteza, sombraCopas, terreno), calidad, anis, tTierra, pausa, liberado(), radio }
export async function montaPaisaje(c) {
  const { campo, U, dist, alto, libre, cabe, M, pausa } = c, alta = c.calidad === 'alta', baja = c.calidad === 'baja', { epoca, P, Q } = campo, r = azar(c.semilla ^ 0x51ab), grupo = new THREE.Group(); grupo.name = 'paisaje'; grupo.visible = hayVida();
  const suyos = [], fijos = [], co = Math.cos(c.eje[2]), si = Math.sin(c.eje[2]), XY = (p, q) => [c.eje[0] + p * co - q * si, c.eje[1] + p * si + q * co], ob = new THREE.Object3D(), col = new THREE.Color(), HOJA = Q.hoja;
  U.uEjeF.value.set(co, si); if (c.tTierra) U.tTierra.value = c.tTierra;
  const pieza = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0 }); suyos.push(pieza);
  // copias de una pieza: L = [{ x, y, h (altura de la base), g (giro), s (tamaño o [x, y, z]), c (color), r (radio para despejar) }]
  const copias = (n, L, op = {}) => { if (!L.length) return null; const im = new THREE.InstancedMesh(op.geo || geo(n), op.mat || pieza, L.length); im.name = op.nombre || 'lejano-' + n; im.raycast = () => {}; im.receiveShadow = !!op.recibe; im.castShadow = !!op.sombra;
    L.forEach((a, i) => { ob.position.set(a.x, a.h, -a.y); ob.rotation.set(0, a.g || 0, 0); const s = a.s ?? 1; if (Array.isArray(s)) ob.scale.set(...s); else ob.scale.setScalar(s); ob.updateMatrix(); im.setMatrixAt(i, ob.matrix); if (a.c) im.setColorAt(i, col.setRGB(...a.c)); }); if (op.sube === false) im.userData.subido = true; im.computeBoundingSphere(); grupo.add(im); if (op.quita !== false) fijos.push({ im, L }); return im; };

  // 1. montes
  { const m = matMontes(); suyos.push(m); const [a, b] = P.monte; for (const [R, h, pi, k] of [[1750, a, false, 1], [2350, (a + b) / 2, b > 200, 2], [3000, b, b > 200, 3]]) { const g = geoMontes(R, h * (0.8 + r() * 0.4), pi, c.semilla % 9973 + k * 131, campo); suyos.push(g); const o = new THREE.Mesh(g, m); o.name = 'lejano-montes'; o.frustumCulled = false; o.raycast = () => {}; o.renderOrder = -20 - k; o.userData.subido = true; grupo.add(o); } }
  await pausa(); if (c.liberado()) return null;

  if (c.soloLejos) { const quitaS = alCambiarVida(si => { grupo.visible = si; }); return { grupo, campo, paso() {}, ponAmbiente() {}, ponSim() {}, libera() { quitaS(); for (const x of suyos) x.dispose(); for (const x of U._suyas) x.dispose(); } }; }

  // 2. fincas: una cuadrícula a los dos lados de la vía, cada una con lo suyo
  const pesos = Object.entries(P.fincas), suma = pesos.reduce((s, x) => s + x[1], 0), sorteo = () => { let k = r() * suma; for (const [n, w] of pesos) if ((k -= w) < 0) return n; return pesos[0][0]; }, F = [], LP = c.largo || 900;
  for (const s of [1, -1]) for (let q = 24; q < 430;) { const an = 46 + r() * 64; for (let p = -LP - r() * 60; p < LP;) { const l = 70 + r() * 110; let t = sorteo(); if (t === 'girasol' && epoca !== 'verano') t = 'barbecho'; F.push({ t, p0: p + 1.5, p1: p + l - 1.5, q0: s > 0 ? q + 1.5 : -q - an + 1.5, q1: s > 0 ? q + an - 1.5 : -q - 1.5, s, v: r() }); p += l; } q += an; }
  const TI = C(P.tierra), COLF = { mies: { primavera: [0.3, 0.42, 0.1], verano: [0.78, 0.6, 0.26], otono: [0.66, 0.54, 0.32], invierno: [0.26, 0.34, 0.12] }, barbecho: TI.map(v => v * 0.9), olivar: TI, almendro: TI.map((v, i) => v * [0.75, 0.95, 0.7][i]), vina: { primavera: TI, verano: TI, otono: TI, invierno: TI.map(v => v * 0.85) }, girasol: [0.3, 0.32, 0.1], huerta: [0.15, 0.27, 0.07], placas: [0.36, 0.33, 0.22] }, SURCO = { barbecho: 0.5, vina: 0.95, olivar: 0.12, girasol: 0.4, huerta: 0.75, mies: epoca === 'invierno' || epoca === 'otono' ? 0.35 : 0 };
  { const S = alta ? 768 : 384, D = new Uint8Array(S * S * 4), G = 96, dm = new Float32Array((G + 1) * (G + 1)); for (let j = 0; j <= G; j++) for (let i = 0; i <= G; i++) { const x = (i / G - 0.5) * LADO, y = (j / G - 0.5) * LADO; dm[j * (G + 1) + i] = dist(x, y); if (i === G && j % 24 === 23) { await pausa(); if (c.liberado()) return null; } }
    const k = S / LADO, ver = f => { const cF = COLF[f.t], cc = cF && (cF[epoca] || (Array.isArray(cF) ? cF : null)); if (!cc) return; const sV = 0.86 + f.v * 0.28, q = [XY(f.p0, f.q0), XY(f.p1, f.q0), XY(f.p1, f.q1), XY(f.p0, f.q1)], b = [0, 1].map(e => [Math.min(...q.map(z => z[e])), Math.max(...q.map(z => z[e]))]), A = Math.round((SURCO[f.t] ? 0.6 + 0.4 * SURCO[f.t] : 0.5) * 255), R = cc.map(v => Math.round(Math.sqrt(lim(v * sV, 0, 1)) * 255));
      for (let j = Math.max(0, (b[1][0] / LADO + 0.5) * S | 0); j <= Math.min(S - 1, (b[1][1] / LADO + 0.5) * S); j++) for (let i = Math.max(0, (b[0][0] / LADO + 0.5) * S | 0); i <= Math.min(S - 1, (b[0][1] / LADO + 0.5) * S); i++) { const x = ((i + 0.5) / S - 0.5) * LADO - c.eje[0], y = ((j + 0.5) / S - 0.5) * LADO - c.eje[1], p = x * co + y * si, z = -x * si + y * co; if (p < f.p0 || p > f.p1 || z < f.q0 || z > f.q1) continue;
        const u = (i + 0.5) / S * G, w = (j + 0.5) / S * G, i0 = u | 0, j0 = w | 0, a = u - i0, e = w - j0, d = (dm[j0 * (G + 1) + i0] * (1 - a) + dm[j0 * (G + 1) + i0 + 1] * a) * (1 - e) + (dm[(j0 + 1) * (G + 1) + i0] * (1 - a) + dm[(j0 + 1) * (G + 1) + i0 + 1] * a) * e, o = (j * S + i) * 4; if (d < 17) continue; D[o] = R[0]; D[o + 1] = R[1]; D[o + 2] = R[2]; D[o + 3] = A * suave((d - 17) / 9); } };
    F.forEach(ver); for (let o = 0; o < D.length; o += 4) if (!D[o + 3]) { D[o] = 120; D[o + 1] = 110; D[o + 2] = 80; }
    const t = new THREE.DataTexture(D, S, S, THREE.RGBAFormat); t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = Math.min(4, c.anis); t.needsUpdate = true; U.tFincas.value = t; suyos.push(t); }
  await pausa(); if (c.liberado()) return null;

  // 3. arbolado de las fincas (con las versiones de cerca y de lejos de plantas.js), placas, ganado, pacas y vallados
  const arb = { redondo: [], chopo: [], pino: [] }, tarj = [], placas = [], vacas = [], ovejas = [], pacas = [], vallas = [], tapias = [], TOPE = alta ? 560 : baja ? 90 : 260, LEJOS = alta ? 290 : baja ? 160 : 220; let nA = 0;
  const vale = (x, y, h, m = 3) => dist(x, y) > 25 && cabe(x, y, h) && libre(x, y, m);
  const arbol = (t, x, y, s, cc, h) => { if (nA >= TOPE || Math.hypot(x - c.eje[0], y - c.eje[1]) > LEJOS + 60 || !vale(x, y, h)) return; nA++; arb[t].push({ x, y, s, c: cc.map((v, i) => v * HOJA[i]) }); };
  const orden = F.slice().sort((a, b) => Math.hypot(Math.max(0, Math.abs((a.p0 + a.p1) / 2) - 60), (a.q0 + a.q1) / 2) - Math.hypot(Math.max(0, Math.abs((b.p0 + b.p1) / 2) - 60), (b.q0 + b.q1) / 2));
  const florido = epoca === 'primavera' && campo.nombre !== 'sierra', FRUTAL = florido ? [1.7, 1.15, 1.6] : epoca === 'otono' ? [1.3, 0.75, 0.3] : [0.6, 0.8, 0.42];
  for (const f of orden) {
    const lejosF = Math.hypot(Math.max(0, Math.abs((f.p0 + f.p1) / 2) - (f.p1 - f.p0) / 2), Math.abs(f.q0 + f.q1) / 2 - Math.abs(f.q1 - f.q0) / 2);
    if (lejosF > LEJOS) continue; const en = (paso, jit, fn) => { for (let q = f.q0 + paso * 0.5; q < f.q1; q += paso) for (let p = f.p0 + paso * 0.5; p < f.p1; p += paso) { const [x, y] = XY(p + (r() - 0.5) * jit, q + (r() - 0.5) * jit); fn(x, y, p, q); } };
    if (f.t === 'olivar') en(9.5, 1.2, (x, y) => arbol('redondo', x, y, [0.52 + r() * 0.12, 0.38 + r() * 0.08, 0.52 + r() * 0.12], [0.66 + r() * 0.1, 0.74, 0.66], 3.6));
    else if (f.t === 'almendro') en(8, 0.8, (x, y) => arbol('redondo', x, y, [0.46, 0.42 + r() * 0.08, 0.46], FRUTAL.map(v => v * (0.9 + r() * 0.2)), 3.8));
    else if (f.t === 'dehesa') { en(27, 20, (x, y) => arbol('redondo', x, y, [0.95 + r() * 0.35, 0.62 + r() * 0.16, 0.95 + r() * 0.35], [0.5, 0.62, 0.42], 6)); if (vacas.length < 26 && r() < 0.5) { const [a, b] = [f.p0 + r() * (f.p1 - f.p0), f.q0 + r() * (f.q1 - f.q0)]; for (let k = 0; k < 7; k++) { const [x, y] = XY(a + (r() - 0.5) * 34, b + (r() - 0.5) * 26); if (dist(x, y) > 48 && vale(x, y, 1.5)) vacas.push({ x, y, h: alto(x, y), g: r() * TAU, s: 1.05 + r() * 0.2, c: [[0.05, 0.045, 0.04], [0.3, 0.14, 0.06], [0.42, 0.3, 0.18]][r() * 3 | 0] }); } } }
    else if (f.t === 'pinar') en(9, 6, (x, y) => arbol(r() < 0.8 ? 'pino' : 'redondo', x, y, 0.7 + r() * 0.5, [0.62, 0.78, 0.6], 11));
    else if (f.t === 'chopera') en(7, 0.6, (x, y) => arbol('chopo', x, y, 0.8 + r() * 0.2, epoca === 'otono' ? [1.7, 1.2, 0.3] : [0.7, 0.86, 0.46], 13));
    else if (f.t === 'placas' && !baja) { for (let q = f.q0 + 4; q < f.q1 - 2; q += 6.5) for (let p = f.p0 + 8; p < f.p1 - 6; p += 12.6) { const [x, y] = XY(p, q); if (placas.length < 160 && dist(x, y) > 40 && vale(x, y, 2.4, 7)) placas.push({ x, y, h: alto(x, y), g: c.eje[2] + (f.s > 0 ? 0 : Math.PI) }); } }
    else if (f.t === 'prado' && ovejas.length < 40 && r() < 0.35 && !baja) { const [a, b] = [f.p0 + r() * (f.p1 - f.p0), f.q0 + r() * (f.q1 - f.q0)]; for (let k = 0; k < 20; k++) { const [x, y] = XY(a + (r() + r() - 1) * 13, b + (r() + r() - 1) * 9); if (dist(x, y) > 45 && vale(x, y, 0.9)) ovejas.push({ x, y, h: alto(x, y), g: r() * TAU, s: 0.95 + r() * 0.2 }); } }
    if (f.t === 'mies' && (epoca === 'otono' || (epoca === 'verano' && f.v < 0.4)) && !baja) for (let k = 0; k < 9; k++) { const [x, y] = XY(f.p0 + 8 + r() * (f.p1 - f.p0 - 16), f.q0 + 6 + r() * (f.q1 - f.q0 - 12)); if (pacas.length < 60 && dist(x, y) > 34 && vale(x, y, 1.5)) pacas.push({ x, y, h: alto(x, y) - 0.05, g: r() * TAU }); f.segada = true; }
    if (Math.min(Math.abs(f.q0), Math.abs(f.q1)) < 30 && f.v > 0.42 && !baja) { const q = f.s > 0 ? f.q0 : f.q1, tp = f.v > 0.82; for (let p = f.p0; p < f.p1 - 3; p += 3) { const [x, y] = XY(p, q), [x2, y2] = XY(p + 3, q); if (Math.abs(p) < 330 && dist(x, y) > 19 && dist(x2, y2) > 19 && libre(x, y, 3) && libre(x2, y2, 3)) (tp ? tapias : vallas).push({ x: tp ? (x + x2) / 2 : x, y: tp ? (y + y2) / 2 : y, h: alto(x, y), g: c.eje[2] }); } }
  }
  for (const t in arb) if (arb[t].length) { const mt = new THREE.Matrix4(), qt = new THREE.Quaternion(), L = arb[t].map(a => ({ m: mt.compose(V3(a.x, alto(a.x, a.y) - 0.08, -a.y), qt.setFromAxisAngle(V3(0, 1, 0), r() * TAU), Array.isArray(a.s) ? V3(...a.s) : V3(a.s, a.s, a.s)).clone(), c: a.c, sombra: alta && dist(a.x, a.y) < 90 })), b = bosque(t, L, M, { nombre: 'lejanos-' + t, hasta: [22, 62] }); grupo.add(b.grupo); fijos.push({ siembra: b, L: arb[t], m: L.map(q => q.m) }); }
  await pausa(); if (c.liberado()) return null;
  copias('placa', placas); copias('vaca', vacas); copias('oveja', ovejas); copias('paca', pacas, { sombra: alta }); copias('valla', vallas); copias('tapia', tapias, { recibe: true });

  // 4. hierba alta, flores y mies: tarjetas que mueve el viento
  if (!baja) {
    const N = alta ? 5000 : 1500, HASTA = alta ? 210 : 130, tono = epoca === 'verano' ? [[1, 1], [0, 0.9]] : epoca === 'primavera' ? [[0, 1], [0, 1]] : [[1, 0.85], [0, 0.95]], racimos = Array.from({ length: 26 }, () => [(r() * 2 - 1) * HASTA, r() < 0.5 ? 1 : -1, 2 + r() * 14, 8 + r() * 22, 2 + r() * 4, 2 + (r() * 3 | 0), r() < 0.3]);
    const planta = (x, y, cel, an, al, cc) => { if (!libre(x, y, 0.6)) return; tarj.push({ x, y, h: alto(x, y) - 0.03, g: r() * TAU, s: [an, al, an], c: cc, cel }); };
    const banda = (u, s, d) => c.borde(u, s, d);      // punto a d metros por fuera del asfalto, en la estación u
    for (let i = 0; i < N * 0.62; i++) { const s = r() < 0.5 ? 1 : -1, u = (r() * 2 - 1) * HASTA, d = 1.5 + r() * r() * 24, [x, y] = banda(u, s, d), h = Math.sin(x * 0.11) * Math.sin(y * 0.13 + 1) + r() * 1.3; if (h < 0.15) continue; const [cel, k] = tono[r() < 0.75 ? 0 : 1], v = 0.68 + r() * 0.32, al = Math.min(0.75, (0.16 + r() * r() * 0.5) * (d < 3.5 ? 0.75 : 1)); planta(x, y, cel, 0.55 + r() * 0.6, al, [v * k, v, v * k * 0.95]); }
    if (Q.flores > 0.02) for (const [u0, s, d0, lu, ld, cel, lila] of racimos) if (r() < Q.flores) for (let k = 0, n = (alta ? 46 : 14); k < n; k++) { const [x, y] = banda(u0 + (r() + r() - 1) * lu, s, Math.max(1.6, d0 + (r() + r() - 1) * ld)), v = 0.9 + r() * 0.2; planta(x, y, cel, 0.55 + r() * 0.35, 0.34 + r() * 0.2, lila && cel === 3 ? [0.72, 0.42, 0.95] : [v, v, v]); }
    // mies, viña y girasol de las fincas de delante
    const TOPT = alta ? 6000 : 2000, VERDE = [0.42, 0.72, 0.36]; for (const f of orden) { if (tarj.length > TOPT) break; const q0 = Math.min(Math.abs(f.q0), Math.abs(f.q1)); if (q0 > 130) continue;
      const pone = (paso, pq, cel, an, al, cc, sin) => { for (let q = f.q0 + pq / 2; q < f.q1; q += pq) for (let p = Math.max(f.p0, -HASTA) + paso / 2; p < Math.min(f.p1, HASTA); p += paso) { if (tarj.length > TOPT) return; if (sin && sin(p, q)) continue; const [x, y] = XY(p + (r() - 0.5) * paso * 0.4, q + (r() - 0.5) * 0.3); if (dist(x, y) > 20 && cabe(x, y, al)) { const v = 0.85 + r() * 0.25; planta(x, y, cel, an * (0.85 + r() * 0.3), al * (0.85 + r() * 0.3), cc.map(z => z * v)); } } };
      if (f.t === 'vina' && epoca !== 'invierno') pone(1.9, 2.8, 6, 1.7, 1.25, epoca === 'otono' ? [1.9, 0.95, 0.5] : [1, 1.05, 0.9]);
      else if (f.t === 'girasol') pone(1.6, 2.4, 7, 1.5, 1.6, [1, 1, 1]);
      else if (f.t === 'mies' && !f.segada && (epoca === 'verano' || epoca === 'primavera')) { const borde = f.s > 0 ? f.q0 : f.q1; f.alta = true; pone(1.05, 1.1, 5, 1.35, 0.86, epoca === 'verano' ? [1, 0.98, 0.9] : VERDE, (p, q) => { const b = Math.abs(q - borde), l = Math.min(p - f.p0, f.p1 - p); return b > 3.4 && l > 1.6 && r() > 0.085; }); }
    }
    if (tarj.length) { const g = geoTarjeta().clone(), cel = new Float32Array(tarj.length * 2); tarj.forEach((a, i) => { cel[i * 2] = (a.cel % 4) / 4; cel[i * 2 + 1] = (a.cel / 4 | 0) / 2; }); g.setAttribute('celda', new THREE.InstancedBufferAttribute(cel, 2)); suyos.push(g);
      const m = new THREE.MeshStandardMaterial({ map: atlas(c.anis), roughness: 1, alphaTest: 0.4, transparent: true, forceSinglePass: true }); suyos.push(m); conViento(encadena(m, '|celda', sh => { sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 celda; varying float vPie;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvMapUv = celda + vec2( uv.x * 0.246 + 0.002, uv.y * 0.492 + 0.004 ); vPie = position.y;'); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vPie;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= mix( 0.42, 1.05, smoothstep( 0.0, 0.75, vPie ) );'); }), 0.13);
      copias('', tarj, { geo: g, mat: m, nombre: 'hierba-alta', recibe: true }); }
    // la mies tupida: una sábana del color de la finca a la altura de las espigas (entre las tarjetas no se ve el suelo)
    { const p = [], uv = [], ix = [], PA = 9; for (const f of orden) if (f.alta) { const np = Math.max(1, Math.round((f.p1 - f.p0 - 2) / PA)), nq = Math.max(1, Math.round((f.q1 - f.q0 - 2) / PA)), o = p.length / 3, ok = []; for (let j = 0; j <= nq; j++) for (let i = 0; i <= np; i++) { const [x, y] = XY(f.p0 + 1 + (f.p1 - f.p0 - 2) * i / np, f.q0 + 1 + (f.q1 - f.q0 - 2) * j / nq); ok.push(dist(x, y) > 21 && libre(x, y, 2)); p.push(x, alto(x, y) + (i === 0 || j === 0 || i === np || j === nq ? 0.36 : 0.58), -y); uv.push(x, y); }
        for (let j = 0; j < nq; j++) for (let i = 0; i < np; i++) { const a = j * (np + 1) + i, b = a + np + 1; if (ok[a] && ok[a + 1] && ok[b] && ok[b + 1]) ix.push(o + a, o + a + 1, o + b + 1, o + a, o + b + 1, o + b); } }
      if (ix.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); suyos.push(g); const o = new THREE.Mesh(g, M.terreno); o.name = 'hierba-mies'; o.receiveShadow = true; o.raycast = () => {}; grupo.add(o); fijos.push({ mies: o }); } }
    await pausa(); if (c.liberado()) return null;
    // piedras
    const pi = []; for (let i = 0, n = alta ? 260 : 80; i < n; i++) { const s = r() < 0.5 ? 1 : -1, d = 1.5 + r() * r() * 60, [x, y] = banda((r() * 2 - 1) * HASTA, s, d); if (libre(x, y, 0.5)) { const z = (0.06 + r() * r() * 0.3) * (d > 9 ? 1.6 : 1), v = 0.75 + r() * 0.3; pi.push({ x, y, h: alto(x, y) - z * 0.15, g: r() * TAU, s: [z, z * 0.8, z * (0.7 + r() * 0.5)], c: [0.52 * v, 0.47 * v, 0.4 * v] }); } } copias('piedra', pi, { recibe: true });
  }

  // 5. cortijos, naves, pueblo, tendidos y molinos
  const casas = [], naves = [], chimeneas = [], luces = [], sitio = (s, q0, q1, p0, p1, h, rad, n = 40) => { for (let k = 0; k < n; k++) { const p = (p0 + r() * (p1 - p0)) * (r() < 0.5 ? 1 : -1), [x, y] = XY(p, s * (q0 + r() * (q1 - q0))); if ([[0, 0], [rad, 0], [-rad, 0], [0, rad], [0, -rad]].every(([a, b]) => dist(x + a, y + b) > 40 && libre(x + a, y + b, 4) && cabe(x + a, y + b, h))) return [x, y]; } return null; };
  const mira = (x, y) => { const p = (x - c.eje[0]) * co + (y - c.eje[1]) * si, q = -(x - c.eje[0]) * si + (y - c.eje[1]) * co; return c.eje[2] + (q > 0 ? 0 : Math.PI) + (r() - 0.5) * 0.7 + 0 * p; };      // la fachada, hacia la carretera
  const base = (x, y, R) => Math.min(...[[0, 0], [R, 0], [-R, 0], [0, R], [0, -R]].map(([a, b]) => alto(x + a, y + b)));
  for (const s of [1, -1]) { const q = sitio(s, 66, 150, 20, 230, 8, 20); if (q) { const g = mira(...q), h = base(...q, 8); casas.push({ x: q[0], y: q[1], h, g, r: 22 }); chimeneas.push([q[0] + Math.cos(g) * -4.6 + Math.sin(g) * -1.2, q[1] + Math.sin(g) * -4.6 - Math.cos(g) * -1.2, h + 9.6]); for (const a of [-5, 0, 5]) luces.push([q[0] + Math.cos(g) * a + Math.sin(g) * 4.3, q[1] + Math.sin(g) * a - Math.cos(g) * 4.3, h + 4.6]); } }
  for (let k = 0; k < 2; k++) if (r() < 0.7) { const q = sitio(k ? -1 : 1, 110, 230, 80, 420, 10, 30); if (q) { const g = mira(...q), h = base(...q, 14); naves.push({ x: q[0], y: q[1], h, g, r: 32 }); luces.push([q[0] + Math.sin(g) * 8, q[1] - Math.cos(g) * 8, h + 5]); } }
  const muro = () => { const v = 0.86 + r() * 0.16; return r() < 0.75 ? [v, v, v * 0.98] : [v, v * 0.88, v * 0.7]; };
  copias('cortijo', casas, { sombra: alta }); copias('nave', naves);
  // el pueblo: detrás de los campos, hacia donde va la carretera, apiñado alrededor de la torre
  { const pue = [], tor = []; for (const [sp, n] of [[1, alta ? 64 : 34], [-1, alta ? 34 : 18]]) { const q = (r() < 0.6 ? 1 : -1) * (150 + r() * 190), [x0, y0] = XY(sp * (470 + r() * 170), q), h0 = alto(x0, y0); if (dist(x0, y0) < 90) continue; tor.push({ x: x0, y: y0, h: h0, g: r() * 0.6 }); for (let k = 0; k < n; k++) { const a = r() * TAU, d = 17 + 95 * Math.sqrt(r()) * (n > 40 ? 1 : 0.7), x = x0 + Math.cos(a) * d * 1.3, y = y0 + Math.sin(a) * d * 0.8; if (dist(x, y) < 60 || pue.some(z => Math.hypot(z.x - x, z.y - y) < 8.5)) continue; const h = alto(x, y); pue.push({ x, y, h, g: (r() * 4 | 0) * Math.PI / 2 + (r() - 0.5) * 0.4, s: [0.85 + r() * 0.5, 0.75 + r() * 0.5, 0.9 + r() * 0.3], c: muro() }); if (r() < 0.8) { const l = Math.hypot(x, y) || 1; luces.push([x - x / l * 6.5, y - y / l * 6.5, h + 1.6 + r() * 3]); } } } copias('casa', pue, { quita: false }); copias('iglesia', tor, { quita: false }); }
  // alta tensión: cruza el campo en diagonal; los cables, colgando de torre a torre
  const hilos = []; const cable = (a, b, flecha) => { for (let i = 0; i < 10; i++) for (const j of [i, i + 1]) { const f = j / 10; hilos.push(a[0] + (b[0] - a[0]) * f, a[2] + (b[2] - a[2]) * f - 4 * flecha * f * (1 - f), -(a[1] + (b[1] - a[1]) * f)); } };
  if (r() < 0.72) { const s = r() < 0.7 ? 1 : -1, q0 = s * (95 + r() * 60), inc = s * (0.05 + r() * 0.22), T = []; for (let p = -680; p <= 680; p += 170) { const [x, y] = XY(p, q0 + inc * (p + 200)); T.push(dist(x, y) > 34 && libre(x, y, 5) && cabe(x, y, 12) ? { x, y, h: alto(x, y), g: c.eje[2] + Math.atan(inc), r: 6 } : null); } const V = T.filter(Boolean); copias('torre', V, { quita: false }); for (let i = 1; i < T.length; i++) if (T[i] && T[i - 1]) for (const [y, l] of [[20.5, 5.4], [23.9, 4.6], [27.1, 3.8]]) for (const z of [-1, 1]) { const w = t => [t.x + Math.sin(t.g) * z * l, t.y - Math.cos(t.g) * z * l, t.h + y]; cable(w(T[i - 1]), w(T[i]), 5); } }
  // postes de madera hasta el cortijo, al lado de la izquierda
  if (r() < 0.8) { const q = 27 + r() * 8, T = []; for (let p = -420; p <= 420; p += 42) { const [x, y] = XY(p, q); T.push(dist(x, y) > 21 && libre(x, y, 2) && cabe(x, y, 5) ? { x, y, h: alto(x, y), g: c.eje[2], r: 1 } : null); } copias('poste', T.filter(Boolean), { quita: false }); for (let i = 1; i < T.length; i++) if (T[i] && T[i - 1]) for (const z of [-0.8, 0, 0.8]) { const w = t => [t.x + Math.sin(t.g) * z, t.y - Math.cos(t.g) * z, t.h + 8.36]; cable(w(T[i - 1]), w(T[i]), 0.9); } }
  if (hilos.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(hilos, 3)); const m = new THREE.LineBasicMaterial({ color: 0x3a3d40, transparent: true, opacity: 0.55 }), o = new THREE.LineSegments(g, m); o.name = 'lejanos-cables'; o.raycast = () => {}; suyos.push(g, m); grupo.add(o); }
  // molinos de viento en las lomas; las palas giran en el sombreador
  if (r() < (campo.nombre === 'meseta' || campo.nombre === 'sierra' ? 0.85 : 0.45)) { const M2 = [], s = r() < 0.5 ? 1 : -1, a0 = r() < 0.6 ? 1 : -1, n = 5 + (r() * 4 | 0), g = c.eje[2] + r() * TAU; for (let k = 0; k < n; k++) { const [x, y] = XY(a0 * (330 + k * 130), s * (640 + Math.sin(k * 1.3) * 60)); M2.push({ x, y, h: alto(x, y), g }); } copias('molino', M2, { quita: false });
    const mp = encadena(pieza.clone(), '|palas', sh => { sh.uniforms.uReloj = U_VIDA.uReloj; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uReloj;').replace('#include <begin_vertex>', '#include <begin_vertex>\n{ float gP = - uReloj * 1.05 + instanceMatrix[ 3 ].x; transformed.xy = mat2( cos( gP ), sin( gP ), - sin( gP ), cos( gP ) ) * transformed.xy; }'); }); suyos.push(mp);
    copias('palas', M2.map(a => ({ ...a, h: a.h + 78.8, x: a.x + Math.sin(a.g) * 4.6, y: a.y - Math.cos(a.g) * 4.6 })), { mat: mp, quita: false }); }
  await pausa(); if (c.liberado()) return null;

  // 6. luces de noche: ventanas del cortijo y del pueblo
  let puntos = null; if (luces.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(luces.flatMap(p => [p[0], p[2], -p[1]]), 3)); const m = new THREE.PointsMaterial({ color: new THREE.Color(5, 3.3, 1.5), size: 2.4, sizeAttenuation: false, transparent: true, opacity: 0, fog: true }); puntos = new THREE.Points(g, m); puntos.name = 'lejanas-luces'; puntos.raycast = () => {}; puntos.visible = false; suyos.push(g, m); grupo.add(puntos); }
  // 7. humo de las chimeneas: bolas que suben, crecen y se deshacen con el viento
  let humo = null; if (chimeneas.length && !baja && (epoca === 'invierno' || epoca === 'otono' || r() < 0.6)) { const N = 16, L = chimeneas.slice(0, 1), g = new THREE.PlaneGeometry(1, 1), fa = new Float32Array(N * L.length), m = new THREE.MeshBasicMaterial({ color: 0xd9dcdf, transparent: true, depthWrite: false }); suyos.push(g, m);
    encadena(m, '|humo', sh => { sh.uniforms.uReloj = U_VIDA.uReloj; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uReloj; attribute float fase; varying vec2 vH; varying float vF;').replace('#include <project_vertex>', `float fH = fract( uReloj * 0.045 + fase ); vH = position.xy * 2.0; vF = fH;
vec4 mvPosition = modelViewMatrix * vec4( instanceMatrix[ 3 ].xyz + vec3( 0.8, 0.0, 0.6 ) * ( fH * fH * 26.0 + sin( uReloj * 0.5 + fase * 40.0 ) * fH * 1.4 ) + vec3( 0.0, 14.0 * sqrt( fH ), 0.0 ), 1.0 ); mvPosition.xy += position.xy * ( 0.9 + fH * 8.0 ); gl_Position = projectionMatrix * mvPosition;`); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vH; varying float vF;').replace('#include <map_fragment>', 'diffuseColor.a *= 0.32 * smoothstep( 1.0, 0.1, length( vH ) ) * smoothstep( 0.0, 0.08, vF ) * ( 1.0 - vF ) * ( 1.0 - vF );'); });
    humo = new THREE.InstancedMesh(g, m, N * L.length); L.forEach(([x, y, h], k) => { for (let i = 0; i < N; i++) { fa[k * N + i] = i / N + k * 0.31; ob.position.set(x, h, -y); ob.rotation.set(0, 0, 0); ob.scale.setScalar(1); ob.updateMatrix(); humo.setMatrixAt(k * N + i, ob.matrix); } }); g.setAttribute('fase', new THREE.InstancedBufferAttribute(fa, 1)); humo.name = 'lejano-humo'; humo.frustumCulled = false; humo.raycast = () => {}; grupo.add(humo); }
  // 8. pájaros: una bandada que cruza y otra que da vueltas sobre un campo
  let aves = null; if (!baja) { const n = alta ? 44 : 20, g = geo('pajaro').clone(), d = new Float32Array(n * 4), m = new THREE.MeshBasicMaterial({ color: 0x23262b, side: THREE.DoubleSide, transparent: true }); suyos.push(g, m); for (let i = 0; i < n; i++) d.set([r(), r(), r(), i < n * 0.55 ? 0 : 1], i * 4);
    const [ax, ay] = XY(60 * (r() - 0.5), 120 + r() * 60); g.setAttribute('ave', new THREE.InstancedBufferAttribute(d, 4));
    encadena(m, '|aves', sh => { sh.uniforms.uReloj = U_VIDA.uReloj; sh.uniforms.uSitioA = { value: new THREE.Vector4(ax, -ay, co, -si) }; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uReloj; uniform vec4 uSitioA; attribute vec4 ave;').replace('#include <project_vertex>', `
vec3 pA, dA; float vA;
if ( ave.w < 0.5 ) {      // cruzan en grupo, algo desordenados, y vuelven a pasar al rato
  float tA = mod( uReloj * 9.0 + 200.0, 1400.0 ) - 700.0; dA = normalize( vec3( uSitioA.z, 0.0, uSitioA.w ) + vec3( - uSitioA.w, 0.0, uSitioA.z ) * 0.35 ); vec3 lA = vec3( - dA.z, 0.0, dA.x );
  float fi = ( ave.x - 0.5 ) * 2.0; pA = vec3( uSitioA.x, 34.0, uSitioA.y ) * vec3( 0.4, 1.0, 0.4 ) + dA * ( tA - abs( fi ) * 13.0 + ave.y * 3.0 ) + lA * ( fi * 15.0 + sin( uReloj * 0.7 + ave.z * 6.0 ) * 0.8 ) + vec3( 0.0, ave.z * 4.0 + sin( uReloj * 0.5 + ave.y * 9.0 ) * 0.8, 0.0 ); vA = 9.0;
} else {      // en corro
  float wA = 0.34 + 0.05 * ave.z, aA = uReloj * wA + ave.x * 1.6, rA = 17.0 + 13.0 * ave.y + 5.0 * sin( uReloj * 0.23 + ave.z * 4.0 ); pA = vec3( uSitioA.x + cos( aA ) * rA * 1.5, 13.0 + 8.0 * ave.z + 3.0 * sin( aA * 2.0 + ave.y * 5.0 ), uSitioA.y + sin( aA ) * rA ); dA = normalize( vec3( - sin( aA ) * 1.5, 0.0, cos( aA ) ) ); vA = 11.0;
}
float alA = sin( uReloj * vA + ave.z * 17.0 ) * smoothstep( -0.75, 0.0, sin( uReloj * 0.8 + ave.x * 21.0 ) + 0.55 ); vec3 qA = transformed; qA.y += abs( qA.z ) * alA * 0.75;
vec4 mvPosition = viewMatrix * vec4( pA + dA * qA.x + vec3( - dA.z, 0.0, dA.x ) * qA.z + vec3( 0.0, qA.y, 0.0 ), 1.0 ); gl_Position = projectionMatrix * mvPosition;`); });
    aves = new THREE.InstancedMesh(g, m, n); ob.position.set(0, 0, 0); ob.rotation.set(0, 0, 0); ob.scale.setScalar(1); ob.updateMatrix(); for (let i = 0; i < n; i++) aves.setMatrixAt(i, ob.matrix); aves.name = 'lejanos-pajaros'; aves.frustumCulled = false; aves.raycast = () => {}; aves.userData.subido = true; grupo.add(aves); }
  // 9. un tractor que labra y la carretera del fondo, con sus coches
  const mueven = []; if (!baja) {
    const f = orden.find(z => z.s > 0 && z.q0 > 30 && ['barbecho', 'mies', 'olivar', 'prado', 'huerta', 'vina'].includes(z.t) && !z.alta && Math.abs(z.p0 + z.p1) / 2 < 260 && [[z.p0, z.q0], [z.p1, z.q0], [z.p1, z.q1], [z.p0, z.q1]].every(([p, q]) => { const [x, y] = XY(p, q); return dist(x, y) > 34 && libre(x, y, 4); }));
    if (f && (f.t === 'barbecho' || f.t === 'mies' || f.t === 'prado')) { const im = copias('tractor', [{ x: 0, y: 0, h: 0 }], { quita: false, sombra: alta, sube: false }); im.frustumCulled = false; const L = f.p1 - f.p0 - 26, R = 6, per = 2 * L + TAU * R, qm = Math.min(f.q0 + 18, (f.q0 + f.q1) / 2); mueven.push(() => { const s = (U_VIDA.uReloj.value * 1.9) % per; let p, q, h; if (s < L) { p = s; q = -R; h = 0; } else if (s < L + Math.PI * R) { const a = (s - L) / R; p = L + Math.sin(a) * R; q = -Math.cos(a) * R; h = a; } else if (s < 2 * L + Math.PI * R) { p = L - (s - L - Math.PI * R); q = R; h = Math.PI; } else { const a = (s - 2 * L - Math.PI * R) / R; p = -Math.sin(a) * R; q = Math.cos(a) * R; h = Math.PI + a; } const [x, y] = XY(f.p0 + 13 + p, qm + q); ob.position.set(x, c.altoReal(x, y) + 0.04, -y); ob.rotation.set(0, c.eje[2] + h, 0); ob.scale.setScalar(1.15); ob.updateMatrix(); im.setMatrixAt(0, ob.matrix); im.instanceMatrix.needsUpdate = true; }); }
    if (c.lejana !== false) { const qC = 262, sC = 1, PT = []; for (let p = -900; p <= 900; p += 12) { const q = sC * (qC + 16 * Math.sin(p * 0.006 + c.semilla % 6)), [x, y] = XY(p, q); PT.push([x, y, dist(x, y) > 60 && libre(x, y, 6)]); } const ok = PT.every(q => q[2]); if (ok) {
      const p = [], cc = [], ix = [], AS = C(0x56585b), LI = C(0xd8d8d0); for (let i = 0; i < PT.length; i++) { const a = PT[Math.max(0, i - 1)], b = PT[Math.min(PT.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l; [[-4.4, AS], [-3.6, AS], [-3.58, LI], [-3.34, LI], [-3.32, AS], [3.32, AS], [3.34, LI], [3.58, LI], [3.6, AS], [4.4, AS]].forEach(([w, q]) => { const x = PT[i][0] + nx * w, y = PT[i][1] + ny * w; p.push(x, alto(x, y) + 0.45, -y); cc.push(...q); }); if (i) for (let k = 0; k < 9; k++) { const o = i * 10 + k; ix.push(o - 10, o, o + 1, o - 10, o + 1, o - 9); } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cc, 3)); g.setIndex(ix); g.computeVertexNormals(); if (g.attributes.normal.getY(0) < 0) { for (let i = 0; i < ix.length; i += 3) [ix[i + 1], ix[i + 2]] = [ix[i + 2], ix[i + 1]]; g.setIndex(ix); g.computeVertexNormals(); } suyos.push(g); const o = new THREE.Mesh(g, pieza); o.name = 'lejana-carretera'; o.raycast = () => {}; grupo.add(o);
      const COL = [0xe8e8e6, 0x2b2d31, 0x9a1f1c, 0x2d4d86, 0x8a8f94, 0xc9c4b8, 0x3a5b46, 0xd8d9da], n = alta ? 16 : 9, V = Array.from({ length: n }, (_, i) => ({ d: i % 2 ? 1 : -1, s0: r() * 1800, v: 20 + r() * 6, cam: r() < 0.22, c: C(COL[r() * COL.length | 0]) })); for (const d of [1, -1]) V.filter(v => v.d === d).forEach((v, i, L) => { v.s0 = i * 1788 / L.length + r() * 60; v.v = d > 0 ? 22 : 24; });
      const LA = PT.length - 1, en = s => { const f = lim(s / 12, 0, LA - 1e-3), i = f | 0, k = f - i, a = PT[i], b = PT[i + 1]; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, Math.atan2(b[1] - a[1], b[0] - a[0])]; };
      for (const cam of [false, true]) { const S = V.filter(v => v.cam === cam); if (!S.length) continue; const im = copias(cam ? 'camioncillo' : 'cochecillo', S.map(v => ({ x: 0, y: 0, h: 0, c: v.c })), { quita: false, sube: false, nombre: 'lejanos-coches' }); im.frustumCulled = false; mueven.push(t => { S.forEach((v, i) => { const l = LA * 12, s = (((v.s0 + v.d * v.v * t) % l) + l) % l, [x, y, h] = en(s), w = v.d > 0 ? -1.75 : 1.75, X = x - Math.sin(h) * w, Y = y + Math.cos(h) * w; ob.position.set(X, c.altoReal(X, Y) + 0.47, -Y); ob.rotation.set(0, h + (v.d > 0 ? 0 : Math.PI), 0); ob.scale.setScalar(1); ob.updateMatrix(); im.setMatrixAt(i, ob.matrix); }); im.instanceMatrix.needsUpdate = true; }); }
      const g2 = new THREE.BufferGeometry(), lu = new Float32Array(n * 3), lc = new Float32Array(n * 3); g2.setAttribute('position', new THREE.BufferAttribute(lu, 3)); g2.setAttribute('color', new THREE.BufferAttribute(lc, 3)); const m2 = new THREE.PointsMaterial({ size: 3, sizeAttenuation: false, vertexColors: true, transparent: true, fog: true }), fa = new THREE.Points(g2, m2); fa.name = 'lejanas-luces-coches'; fa.frustumCulled = false; fa.visible = false; fa.raycast = () => {}; fa.userData.subido = true; suyos.push(g2, m2); grupo.add(fa); grupo.userData.faros = fa; mueven.push(t => { if (!fa.visible) return; V.forEach((v, i) => { const l = LA * 12, s = (((v.s0 + v.d * v.v * t) % l) + l) % l, [x, y] = en(s); lu.set([x, c.altoReal(x, y) + 1.1, -y], i * 3); lc.set(v.d > 0 ? [6, 5.4, 4.2] : [3.4, 0.25, 0.12], i * 3); }); g2.attributes.position.needsUpdate = g2.attributes.color.needsUpdate = true; });
    } }
  }

  // ---------- manejo ----------
  const quita = alCambiarVida(si => { grupo.visible = si; });
  function paso(t) { if (grupo.visible) for (const f of mueven) f(t || 0); }
  function ponAmbiente(T, amb) { const no = T ? T.hora === 'noche' || amb === 'noche' : amb === 'noche', gris = T ? Math.max(T.lluvia || 0, T.nieve || 0, T.niebla || 0, T.granizo || 0) : 0, os = no || (T && T.hora && T.hora !== 'dia');
    if (puntos) { puntos.visible = !!os; puntos.material.opacity = no ? 1 : 0.55; } if (grupo.userData.faros) grupo.userData.faros.visible = !!os || gris > 0.2; if (aves) aves.visible = !no && gris < 0.35; if (humo) humo.visible = !no; }
  // Quita lo que cae cerca de por donde pasa alguien o de lo que pone la escena. grupos: los de las piezas; sim: con todos sus recorridos.
  function ponSim(sim, grupos = [], estado) {
    const K = 4, oc = new Set(), mete = (x, y) => oc.add(Math.floor(x / K) * 100003 + Math.floor(y / K)); if (sim) for (const a of sim.actores) { if (a.PX) { for (let i = 0; i < a.PX.length; i += 12) if (dist(a.PX[i], a.PY[i]) > 0.5) mete(a.PX[i], a.PY[i]); } else if (estado) for (let t = 0; t <= sim.dur; t += 0.25) { const e = estado(sim, a, t); if (dist(e.x, e.y) > 0.5) mete(e.x, e.y); } }
    const A = V3(), B = V3(), D = V3(), mt = new THREE.Matrix4(); let gasto = 0; for (const g of grupos) if (g) { g.updateMatrixWorld(true); g.traverse(o => { if (!o.isMesh || gasto > 90000 || !o.geometry.attributes.position) return; const Q = o.geometry.attributes.position, I = o.geometry.index, n = I ? I.count : Q.count;
      if (o.isInstancedMesh) { for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, mt); mete(mt.elements[12], -mt.elements[14]); } return; }
      const e = (i, v) => v.fromBufferAttribute(Q, I ? I.getX(i) : i).applyMatrix4(o.matrixWorld); const salto = Math.max(3, 3 * Math.ceil(n / 9000)); for (let i = 0; i + 2 < n; i += salto) { e(i, A); e(i + 1, B); e(i + 2, D); const m = Math.min(12, Math.ceil(Math.max(A.distanceTo(B), A.distanceTo(D), B.distanceTo(D)) / 4)); for (let u = 0; u <= m; u++) for (let v = 0; v <= m - u; v++) { const a = u / Math.max(1, m), b = v / Math.max(1, m); mete(A.x + (B.x - A.x) * a + (D.x - A.x) * b, -(A.z + (B.z - A.z) * a + (D.z - A.z) * b)); gasto++; } } }); }
    const pisa = (x, y, R) => { const n = Math.ceil(R / K); for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) if (oc.has((Math.floor(x / K) + i) * 100003 + Math.floor(y / K) + j)) return true; return false; };
    const cero = new THREE.Matrix4().makeScale(0, 0, 0);
    for (const f of fijos) { if (f.mies) continue; const L = f.L, ya = f.ya || (f.ya = new Uint8Array(L.length)); let toca = false; for (let i = 0; i < L.length; i++) { const p = pisa(L[i].x, L[i].y, L[i].r ?? (f.siembra ? 5 : 1.5)) ? 1 : 0; if (p === ya[i]) continue; ya[i] = p; toca = true; if (f.siembra) { if (!f.reg) f.reg = f.siembra.grupo.children[0]; f.siembra.pon(i, p ? cero : f.vuelve(i)); } else { if (!f.m0) f.m0 = f.im.instanceMatrix.array.slice(); if (p) f.im.setMatrixAt(i, cero); else f.im.instanceMatrix.array.set(f.m0.subarray(i * 16, i * 16 + 16), i * 16); } } if (toca && f.im) f.im.instanceMatrix.needsUpdate = true; }
  }
  for (const f of fijos) if (f.siembra) { const reg = f.siembra.grupo.children[0]; let m0 = null; f.vuelve = i => { const m = new THREE.Matrix4(); return m.fromArray(m0, i * 16); }; const pon = f.siembra.pon; f.siembra.pon = (i, m) => { if (!m0) m0 = reg.instanceMatrix.array.slice(); pon.call(f.siembra, i, m); }; }
  return { grupo, paso, ponAmbiente, ponSim, campo, libera() { quita(); for (const x of suyos) x.dispose(); for (const x of U._suyas) x.dispose(); } };
}

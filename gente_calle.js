// gente_calle.js — la vida de las aceras en las escenas de ciudad (suelo.js y suelo_tramo.js la montan junto a ciudad.js): gente que pasea, charla, mira el móvil o está
// sentada en la terraza, perros, palomas, bicis y motos aparcadas y algún quiosco. Es decorado: ni la simulación ni las zonas de visión saben que existe.
//   montaGente(plan, { grupo, calidad, z }) → { ponSim(sim, grupos, estado), paso(t), ponAmbiente(T, amb), libera() }
// Reglas: nadie pisa la calzada; nadie a menos de LEJOS_PASO m de un paso ni de un peatón de la escena (no se puede confundir con él); nada encima de lo que pone la
// escena. Los que andan dependen del segundo de la escena: al parar se paran y al volver atrás vuelven atrás. Los gestos de quien está quieto van con el reloj.
// Todos salen de dos figuras sencillas repetidas (InstancedMesh); brazos y piernas los dobla el sombreador con ocho ángulos por persona.
import * as THREE from 'three';
import { hayVida, alCambiarVida, reloj, encadena } from './vida.js?v=a8226eda75';
const TAU = Math.PI * 2, LEJOS_PASO = 14, AR = 0.5, BO = 0.25;
const azar = s => () => { s = s + 0x6D2B79F5 | 0; let r = Math.imul(s ^ s >>> 15, 1 | s); r = r + Math.imul(r ^ r >>> 7, 61 | r) ^ r; return ((r ^ r >>> 14) >>> 0) / 4294967296; };
const gira = (p, q) => { q = ((q % 4) + 4) % 4; return q === 0 ? [p[0], p[1]] : q === 1 ? [-p[1], p[0]] : q === 2 ? [-p[0], -p[1]] : [p[1], -p[0]]; };
const lin = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; }, V3 = (x, y, z) => new THREE.Vector3(x, y, z);

// ---------- las figuras ----------
// Cada vértice sabe a qué miembro pertenece (0 tronco; 1, 2 piernas; 3, 4 brazos), cuánto dobla la segunda articulación, de qué color va (0 piel, 1 pelo, 2 arriba, 3 abajo, 4 fijo) y dónde gira.
class Fig {
  constructor() { this.p = []; this.n = []; this.q = []; this.v = []; this.c = []; this.i = []; }
  mete(g, m, { l = 0, dobla = () => 0, tono = 0, piv = [0, 0, 0, 0], col = [1, 1, 1], si } = {}) {
    g = g.index ? g : g; if (m) g.applyMatrix4(m); const P = g.attributes.position, N = g.attributes.normal, o = this.p.length / 3;
    for (let k = 0; k < P.count; k++) { this.p.push(P.getX(k), P.getY(k), P.getZ(k)); this.n.push(N.getX(k), N.getY(k), N.getZ(k)); this.q.push(l, dobla(P.getY(k)), tono); this.v.push(...piv); this.c.push(...col); }
    const I = g.index; for (let k = 0; k < I.count; k += 3) { const t = [I.getX(k), I.getX(k + 1), I.getX(k + 2)]; if (si && !t.every(j => si(P.getX(j), P.getY(j), P.getZ(j)))) continue; this.i.push(...t.map(j => j + o)); } g.dispose();
  }
  geo() { const g = new THREE.BufferGeometry(), a = (n, d, k) => g.setAttribute(n, new THREE.Float32BufferAttribute(d, k)); a('position', this.p, 3); a('normal', this.n, 3); a('aParte', this.q, 3); a('aPiv', this.v, 4); a('color', this.c, 3); g.setIndex(this.i); g.boundingSphere = new THREE.Sphere(V3(0, 0.9, 0), 1.2); return g; }
}
// un cuerpo hecho de anillos: [alto, x, z, medio fondo, medio ancho]
function tubo(A, n = 10, tapa = true) {
  const p = [], ix = [], g = new THREE.BufferGeometry(); for (const [y, x, z, a, b] of A) for (let k = 0; k < n; k++) { const f = k / n * TAU; p.push(x + a * Math.cos(f), y, z + b * Math.sin(f)); }
  for (let j = 0; j + 1 < A.length; j++) for (let k = 0; k < n; k++) { const a = j * n + k, b = j * n + (k + 1) % n; ix.push(a, a + n, b, b, a + n, b + n); }
  if (tapa) for (const j of [0, A.length - 1]) { const o = p.length / 3; p.push(A[j][1], A[j][0] + (j ? 0.01 : -0.01), A[j][2]); for (let k = 0; k < n; k++) { const a = j * n + k, b = j * n + (k + 1) % n; j ? ix.push(a, o, b) : ix.push(a, b, o); } }
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
const bola = (x, y, z, a, b, c, n = 10, m = 8) => { const g = new THREE.SphereGeometry(1, n, m); g.scale(a, b, c); g.translate(x, y, z); return g; };
const CAD = 0.88, MUS = 0.42, HOMB = 1.37, BRA = 0.27;
function figura(mujer) {
  const F = new Fig(), an = mujer ? 0.9 : 1, bajo = mujer ? 0.74 : 0.8;
  F.mete(tubo([[bajo, 0, 0, 0.142, 0.19], [0.9, -0.002, 0, 0.13, 0.18 * (mujer ? 1.02 : 1)], [1.06, 0, 0, 0.1, 0.142 * an], [1.2, 0.006, 0, 0.115 + (mujer ? 0.012 : 0), 0.158 * an], [1.32, -0.004, 0, 0.108, 0.178 * an], [1.4, -0.012, 0, 0.076, 0.15 * an], [1.445, -0.014, 0, 0.05, 0.07]], 12), null, { tono: 2 });
  F.mete(tubo([[1.41, -0.012, 0, 0.05, 0.052], [1.51, 0.004, 0, 0.046, 0.046]], 8, false), null, { tono: 0 });
  F.mete(bola(0.012, 1.6, 0, 0.096, 0.122, 0.078, 12, 9), null, { tono: 0 }); F.mete(bola(0.104, 1.588, 0, 0.018, 0.02, 0.013, 5, 4), null, { tono: 0 });      // cabeza y nariz
  for (const s of [-1, 1]) F.mete(bola(0.091, 1.614, s * 0.031, 0.01, 0.008, 0.013, 6, 4), null, { tono: 4, col: [0.03, 0.025, 0.025] });
  F.mete(bola(-0.006, 1.617, 0, 0.106, 0.124, 0.09, 12, 9), null, { tono: 1, si: (x, y) => x < 0.045 || y > 1.665 });      // el pelo
  if (mujer) F.mete(tubo([[1.38, -0.075, 0, 0.034, 0.062], [1.48, -0.066, 0, 0.05, 0.084], [1.6, -0.04, 0, 0.072, 0.094]], 8), null, { tono: 1 });
  for (const s of [-1, 1]) {
    const h = [0, CAD, s * 0.088, MUS], l = s < 0 ? 1 : 2, dob = y => Math.min(1, Math.max(0, (CAD - MUS + 0.05 - y) / 0.1)), z = s * 0.088;
    F.mete(tubo([[0.09, -0.012, z, 0.046, 0.044], [0.24, -0.02, z, 0.054, 0.05], [0.36, -0.012, z, 0.057, 0.053], [0.46, 0, z, 0.057, 0.055], [0.56, 0.004, z, 0.066, 0.063], [0.72, 0.002, z, 0.077, 0.073], [0.84, 0, z, 0.068, 0.066]], 9), null, { l, dobla: dob, tono: 3, piv: h });
    F.mete(tubo([[0, 0.05, z, 0.13, 0.045], [0.05, 0.045, z, 0.125, 0.046], [0.085, -0.005, z, 0.068, 0.043], [0.12, -0.014, z, 0.046, 0.042]], 9), null, { l, dobla: () => 1, tono: 4, piv: h, col: mujer ? [0.5, 0.48, 0.45] : [0.05, 0.045, 0.045] });
    const w = s * 0.192 * an, b = [-0.008, HOMB, w, BRA], lb = s < 0 ? 3 : 4, db = y => Math.min(1, Math.max(0, (HOMB - BRA + 0.045 - y) / 0.09)), zz = y => w + s * 0.045 * (HOMB - y) / 0.5;
    F.mete(tubo([[0.88, 0.012, zz(0.88), 0.029, 0.028], [1.0, 0.002, zz(1), 0.036, 0.034], [1.1, -0.006, zz(1.1), 0.041, 0.039], [1.25, -0.01, zz(1.25), 0.047, 0.045], [1.36, -0.01, w, 0.052, 0.05], [1.415, -0.01, w - s * 0.022, 0.03, 0.03]], 8), null, { l: lb, dobla: db, tono: 2, piv: b });
    F.mete(bola(0.018, 0.835, zz(0.83), 0.036, 0.062, 0.02, 7, 6), null, { l: lb, dobla: () => 1, tono: 0, piv: b });
  }
  return F.geo();
}
function perro() {
  const F = new Fig(), c = [1, 1, 1]; F.mete(bola(0, 0.42, 0, 0.26, 0.105, 0.09, 10, 7), null, { tono: 2, col: c }); F.mete(bola(0.17, 0.44, 0, 0.13, 0.13, 0.1, 9, 7), null, { tono: 2 }); F.mete(bola(0.33, 0.61, 0, 0.095, 0.075, 0.065, 9, 7), null, { tono: 2 }); F.mete(bola(0.43, 0.585, 0, 0.07, 0.038, 0.036, 7, 6), null, { tono: 2 }); F.mete(bola(0.495, 0.597, 0, 0.016, 0.016, 0.016, 5, 4), null, { tono: 4, col: [0.02, 0.02, 0.02] });
  F.mete(new THREE.CylinderGeometry(0.055, 0.08, 0.24, 7).rotateZ(-0.7).translate(0.25, 0.53, 0), null, { tono: 2 }); F.mete(new THREE.CylinderGeometry(0.013, 0.026, 0.27, 6).rotateZ(0.75).translate(-0.33, 0.53, 0), null, { tono: 3 }); for (const s of [-1, 1]) F.mete(bola(0.295, 0.63, s * 0.062, 0.032, 0.06, 0.014, 6, 5), null, { tono: 3 });
  for (const [x, s, l] of [[0.17, -1, 1], [0.17, 1, 2], [-0.2, 1, 3], [-0.2, -1, 4]]) F.mete(new THREE.CylinderGeometry(0.034, 0.02, 0.38, 6).translate(x, 0.19, s * 0.055), null, { l, tono: 2, piv: [x, 0.37, s * 0.055, 0.2] });
  return F.geo();
}
function paloma() { const F = new Fig(), g = [0.23, 0.25, 0.29]; F.mete(bola(0, 0.1, 0, 0.1, 0.055, 0.05, 8, 6), null, { l: 1, tono: 4, col: g, piv: [0, 0.07, 0, 9] }); F.mete(bola(0.085, 0.165, 0, 0.032, 0.03, 0.026, 7, 5), null, { l: 1, tono: 4, col: [0.09, 0.14, 0.13], piv: [0, 0.07, 0, 9] }); F.mete(new THREE.ConeGeometry(0.009, 0.035, 4).rotateZ(-Math.PI / 2).translate(0.125, 0.162, 0), null, { l: 1, tono: 4, col: [0.3, 0.22, 0.15], piv: [0, 0.07, 0, 9] }); F.mete(new THREE.BoxGeometry(0.1, 0.012, 0.05).translate(-0.12, 0.095, 0), null, { l: 1, tono: 4, col: [0.12, 0.13, 0.16], piv: [0, 0.07, 0, 9] }); for (const s of [-1, 1]) F.mete(new THREE.BoxGeometry(0.008, 0.06, 0.008).translate(0, 0.03, s * 0.02), null, { tono: 4, col: [0.4, 0.13, 0.1] }); return F.geo(); }
const tuboDe = (a, b, r, n = 6) => { const d = V3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), L = d.length(); return new THREE.CylinderGeometry(r, r, L, n).applyMatrix4(new THREE.Matrix4().compose(V3((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), d.normalize()), V3(1, 1, 1))); };
const correa = () => { const F = new Fig(); F.mete(new THREE.CylinderGeometry(0.006, 0.006, 1, 4).rotateZ(Math.PI / 2).translate(0.5, 0, 0), null, { tono: 4, col: [0.3, 0.05, 0.04] }); return F.geo(); };
const paraguas = () => { const F = new Fig(); F.mete(new THREE.ConeGeometry(0.56, 0.24, 10, 1, true).translate(0, 2.06, 0), null, { tono: 2 }); F.mete(new THREE.CylinderGeometry(0.009, 0.009, 1, 5).translate(0, 1.66, 0), null, { tono: 4, col: [0.05, 0.05, 0.05] }); return F.geo(); };
function bici() {
  const F = new Fig(), N = { tono: 4, col: [0.03, 0.03, 0.03] }, M = { tono: 2 }, G = { tono: 4, col: [0.4, 0.4, 0.42] }, R = 0.33, a = [-0.52, R, 0], b = [0.52, R, 0], pe = [-0.08, 0.29, 0], si = [-0.2, 0.78, 0], di = [0.36, 0.8, 0];
  for (const w of [a, b]) { F.mete(new THREE.TorusGeometry(R, 0.018, 5, 22).translate(...w), null, N); for (let k = 0; k < 5; k++) F.mete(tuboDe([w[0] + R * Math.cos(k * 0.628), w[1] + R * Math.sin(k * 0.628), 0], [w[0] - R * Math.cos(k * 0.628), w[1] - R * Math.sin(k * 0.628), 0], 0.003, 3), null, G); }
  for (const [p, q] of [[pe, si], [pe, di], [si, di], [a, pe], [a, [-0.18, 0.7, 0]], [di, b]]) F.mete(tuboDe(p, q, 0.017), null, M); F.mete(tuboDe(si, [-0.22, 0.9, 0], 0.013), null, G); F.mete(bola(-0.22, 0.92, 0, 0.13, 0.03, 0.06, 8, 5), null, N); F.mete(tuboDe(di, [0.33, 0.98, 0], 0.013), null, G); F.mete(tuboDe([0.36, 0.98, -0.28], [0.36, 0.98, 0.28], 0.013), null, N);
  return F.geo();
}
function moto() {      // un ciclomotor de ciudad, con su cofre
  const F = new Fig(), N = { tono: 4, col: [0.03, 0.03, 0.035] }, M = { tono: 2 }, G = { tono: 4, col: [0.35, 0.35, 0.37] };
  for (const x of [-0.6, 0.62]) { F.mete(new THREE.TorusGeometry(0.2, 0.055, 7, 18).translate(x, 0.25, 0), null, N); F.mete(new THREE.CylinderGeometry(0.13, 0.13, 0.06, 12).rotateX(Math.PI / 2).translate(x, 0.25, 0), null, G); }
  F.mete(new THREE.BoxGeometry(0.62, 0.08, 0.3).translate(0.02, 0.3, 0), null, N); F.mete(bola(-0.5, 0.55, 0, 0.42, 0.2, 0.17, 12, 8), null, M); F.mete(new THREE.CylinderGeometry(0.06, 0.19, 0.66, 10).scale(0.62, 1, 1).rotateZ(0.32).translate(0.42, 0.62, 0), null, M); F.mete(bola(0.62, 0.45, 0, 0.23, 0.07, 0.08, 9, 6), null, M); F.mete(tuboDe([0.62, 0.25, 0], [0.32, 1.0, 0], 0.028), null, G);
  F.mete(bola(-0.4, 0.755, 0, 0.36, 0.06, 0.14, 10, 6), null, N); F.mete(bola(0.33, 0.98, 0, 0.1, 0.1, 0.12, 9, 7), null, M); F.mete(bola(0.42, 0.98, 0, 0.035, 0.055, 0.07, 7, 6), null, { tono: 4, col: [0.8, 0.8, 0.78] }); F.mete(tuboDe([0.27, 1.02, -0.33], [0.27, 1.02, 0.33], 0.016), null, N); for (const s of [-1, 1]) { F.mete(tuboDe([0.29, 1.02, s * 0.24], [0.26, 1.2, s * 0.3], 0.007, 4), null, N); F.mete(bola(0.26, 1.22, s * 0.31, 0.012, 0.045, 0.065, 7, 5), null, N); }
  F.mete(new THREE.BoxGeometry(0.32, 0.28, 0.36).translate(-0.86, 0.94, 0), null, N); F.mete(bola(-0.93, 0.6, 0, 0.03, 0.05, 0.09, 6, 5), null, { tono: 4, col: [0.45, 0.02, 0.02] }); F.mete(tuboDe([-0.05, 0.24, 0.08], [-0.1, 0.02, 0.2], 0.013, 4), null, G); return F.geo();
}
function quiosco() {      // de prensa: 2,4 x 1,5 m, con toldo y revistas
  const F = new Fig(), V = { tono: 4, col: [0.03, 0.12, 0.08] }, C = (w, h, d, x, y, z, c) => F.mete(new THREE.BoxGeometry(w, h, d).translate(x, y, z), null, { tono: 4, col: c }), v = V.col;
  C(2.4, 0.95, 1.5, 0, 0.475, 0, v); C(2.4, 0.3, 1.5, 0, 2.35, 0, v); C(2.4, 1.3, 0.06, 0, 1.55, 0.72, v); for (const x of [-1.17, 1.17]) C(0.06, 1.3, 1.5, x, 1.55, 0, v); C(2.3, 1.25, 0.02, 0, 1.55, 0.3, [0.5, 0.42, 0.28]); C(2.7, 0.08, 1.8, 0, 2.52, 0, [0.05, 0.16, 0.11]); C(2.5, 0.05, 0.4, 0, 0.97, -0.85, [0.35, 0.33, 0.3]);
  F.mete(new THREE.BoxGeometry(2.4, 0.03, 0.85).rotateX(-0.3).translate(0, 2.13, -1.1), null, { tono: 2 }); const r = azar(5), T = [[0.6, 0.1, 0.08], [0.08, 0.25, 0.55], [0.75, 0.6, 0.12], [0.7, 0.7, 0.68], [0.1, 0.4, 0.25], [0.55, 0.15, 0.4]]; for (let i = 0; i < 9; i++) C(0.21, 0.29, 0.02, -1 + i * 0.25, 1.14, -0.8, T[r() * 6 | 0]); for (let i = 0; i < 8; i++) for (let j = 0; j < 3; j++) C(0.2, 0.27, 0.02, -0.98 + i * 0.28, 1.2 + j * 0.34, 0.27, T[r() * 6 | 0]); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) C(0.02, 0.29, 0.2, s * 1.21, 1.25 + j * 0.4, -0.5 + i * 0.28, T[r() * 6 | 0]); return F.geo();
}
const HECHAS = {}, FORMAS = { hombre: () => figura(false), mujer: () => figura(true), perro, paloma, paraguas, correa, bici, moto, quiosco }, forma = n => HECHAS[n] ||= FORMAS[n]();      // se hacen una vez y valen para todas las escenas

const DOBLA = `
  if ( aParte.x > 0.5 ) { float l = aParte.x, a1 = l < 1.5 ? iPi.x : l < 2.5 ? iPi.z : l < 3.5 ? iBr.x : iBr.z, a2 = ( l < 1.5 ? iPi.y : l < 2.5 ? iPi.w : l < 3.5 ? iBr.y : iBr.w ) * aParte.y;`;
const VERT = 'attribute vec3 aParte; attribute vec4 aPiv, iPi, iBr; varying vec3 vTinte;', COL = 'attribute vec3 iPiel, iPelo, iArr, iAba;';
const GZ = ' vec2 giraG( vec2 p, float a ) { float c = cos( a ), s = sin( a ); return vec2( p.x * c - p.y * s, p.x * s + p.y * c ); }';
const cuerpo = `#include <begin_vertex>${DOBLA} vec2 k = vec2( aPiv.x, aPiv.y - aPiv.w ); transformed.xy = k + giraG( transformed.xy - k, a2 ); transformed.xy = aPiv.xy + giraG( transformed.xy - aPiv.xy, a1 ); }`;

export function montaGente(pl, c) {
  const alta = c.calidad === 'alta', baja = c.calidad === 'baja', grupo = new THREE.Group(), semilla = pl.semilla >>> 0; grupo.name = 'gente-de-la-calle'; c.grupo.add(grupo);
  const mat = new THREE.MeshStandardMaterial({ roughness: 0.82, metalness: 0, side: THREE.DoubleSide }), prof = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide });
  encadena(mat, '|gente', sh => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + VERT + COL + GZ + '\n#ifndef USE_COLOR\nattribute vec3 color;\n#endif')
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>${DOBLA} objectNormal.xy = giraG( objectNormal.xy, a1 + a2 ); }`)
      .replace('#include <begin_vertex>', cuerpo + '\n { float q = aParte.z; vTinte = q < 0.5 ? iPiel : q < 1.5 ? iPelo : q < 2.5 ? iArr : q < 3.5 ? iAba : color; }');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vTinte;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= vTinte;');
  });
  encadena(prof, '|gente', sh => { sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + VERT + GZ).replace('#include <begin_vertex>', cuerpo + ' vTinte = vec3( 1.0 );'); });
  // --- las aceras por donde se puede ir: puntos cada dos metros, por el medio (los árboles y los bancos van junto al bordillo y las terrazas, junto a la fachada) ---
  const carriles = [], z = c.z ?? 0.14, g = pl.g;
  if (pl.tramo) for (const t of pl.tiras) { const Q = t.F - 0.3 - pl.AC, L = []; for (let p = -96; p <= 96; p += 2) L.push({ d: q => t.en([p, Q + q]), u: t.U(p) }); carriles.push({ L, AC: pl.AC }); }
  else for (let q = 0; q < 4; q++) if (!pl.X || g.hay(q)) for (const sg of [1, -1]) { const b0 = pl.media(q, sg) + AR + BO, a0 = (pl.X ? g.aLin[q] : g.Rout + 12) + LEJOS_PASO - 2, L = []; for (let a = a0; a <= 78; a += 2) L.push({ d: d => gira([a, sg * (b0 + d)], q) }); carriles.push({ L, AC: pl.AC }); }
  const pasos = (pl.tramo ? g.pasos || [] : []).map(u => { const p = g.xy(u.u ?? u, 0); return [p[0], p[1]]; });
  const muebles = [...pl.mob.filter(o => o.t !== 'alcorque').map(o => [o.x, o.y, o.t === 'terraza' ? 2.5 : 1.3]), ...pl.arboles.filter(a => !a.lejos).map(a => [a.x, a.y, 1.1])];
  let L = {}, gente = [], quietos = [], perros = [], palomas = [], parag = null, llueve = 0, noche = false, ultimo = 0; const mallas = [];
  const quita = () => { for (const m of mallas.splice(0)) { m.removeFromParent(); m.dispose(); for (const k of ['position', 'normal', 'aParte', 'aPiv', 'color']) m.geometry.deleteAttribute(k); m.geometry.setIndex(null); m.geometry.dispose();      /* lo compartido se queda para las demás escenas */ } };
  const PIEL = [0xc08e70, 0xb07c5c, 0xc4937a, 0x94613f, 0xc08e70, 0x5f3d2a].map(lin), PELO = [0x17120f, 0x33221a, 0x5a3d26, 0x8f7046, 0x7f7d7a, 0xb9b8b5].map(lin), ROPA = [0xe6e2d8, 0x23303f, 0x8e2f2b, 0x3f5d49, 0xb98a3c, 0x6d7f94, 0x1d1e22, 0xc9b9a0, 0x7a4e63, 0x3a5f8c, 0xd8d4cc, 0x59604a].map(lin), PANT = [0x2c3b57, 0x1d2027, 0x33455f, 0x6c5c47, 0x3c4651, 0x4b5148, 0x26282c].map(lin), PERRO = [[0x6b4a2c, 0x3a2616], [0x1c1917, 0x120f0e], [0xcbb48f, 0x9a7c52], [0xe8e2d6, 0x8a5a34]].map(x => x.map(lin));
  function malla(n, LI, sombra) {      // LI: [{ col: { iPiel… } }]
    if (!LI.length) return null; const g0 = forma(n), ge = new THREE.BufferGeometry(); for (const k in g0.attributes) ge.setAttribute(k, g0.attributes[k]); ge.setIndex(g0.index); ge.boundingSphere = g0.boundingSphere;
    const a = (k, d, f) => { const x = new THREE.InstancedBufferAttribute(new Float32Array(LI.length * d), d); if (f) LI.forEach((o, i) => x.set(f(o), i * d)); ge.setAttribute(k, x); return x; };
    const m = new THREE.InstancedMesh(ge, mat, LI.length); m.name = 'lejanos-gente-' + n; m.raycast = () => {}; m.frustumCulled = false; m.castShadow = !!sombra && !baja; m.receiveShadow = !baja; m.customDepthMaterial = prof;
    m.pi = a('iPi', 4); m.br = a('iBr', 4); for (const k of ['iPiel', 'iPelo', 'iArr', 'iAba']) a(k, 3, o => o[k] || [1, 1, 1]); m.pi.setUsage(THREE.DynamicDrawUsage); m.br.setUsage(THREE.DynamicDrawUsage); grupo.add(m); mallas.push(m); return m;
  }
  const A0 = V3(), B0 = V3(), X1 = V3(1, 0, 0), mt = new THREE.Matrix4(), qt = new THREE.Quaternion(), Y = V3(0, 1, 0), P = V3(), E = V3(), pon = (m, i, x, y, h, giro, s) => { qt.setFromAxisAngle(Y, giro); m.setMatrixAt(i, mt.compose(P.set(x, h, -y), qt, E.set(s, s, s))); };

  // --- se reparte otra vez con cada versión de la escena: hace falta saber por dónde pasa cada uno ---
  function ponSim(sim, grupos = [], estado) {
    quita(); const r = azar(semilla ^ 0x7a31), K = 1.5, oc = new Set(), cl = (x, y) => Math.floor(x / K) * 100003 + Math.floor(y / K), mete = (x, y) => oc.add(cl(x, y)), gentes = [], ruedas = [];
    if (sim && estado) for (const a of sim.actores) { const pie = /peaton|nino|nina|niño|niña|perro|balon|patin|silla/.test(a.d.tipo || ''), l = pie ? gentes : ruedas; let u = null; for (let t = 0; t <= sim.dur; t += 0.25) { const e = estado(sim, a, t); if (!u || Math.hypot(e.x - u[0], e.y - u[1]) > 1.2) l.push(u = [e.x, e.y]); } }
    const A = V3(), B = V3(), D = V3(); let gasto = 0; for (const q of grupos) if (q) { q.updateMatrixWorld(true); q.traverse(o => { if (!o.isMesh || o.isInstancedMesh || gasto > 60000 || !o.geometry.attributes.position) return; const Q = o.geometry.attributes.position, I = o.geometry.index, n = I ? I.count : Q.count, e = (i, v) => v.fromBufferAttribute(Q, I ? I.getX(i) : i).applyMatrix4(o.matrixWorld), sa = Math.max(3, 3 * Math.ceil(n / 6000));
      for (let i = 0; i + 2 < n; i += sa) { e(i, A); e(i + 1, B); e(i + 2, D); if (Math.min(A.y, B.y, D.y) > 3.2) continue; const m = Math.min(14, Math.ceil(Math.max(A.distanceTo(B), A.distanceTo(D), B.distanceTo(D)) / 1.4)); for (let u = 0; u <= m; u++) for (let v = 0; v <= m - u; v++) { const a = u / Math.max(1, m), b = v / Math.max(1, m); mete(A.x + (B.x - A.x) * a + (D.x - A.x) * b, -(A.z + (B.z - A.z) * a + (D.z - A.z) * b)); gasto++; } } }); }
    const cerca = (l, x, y, d) => { for (const q of l) if (Math.abs(q[0] - x) < d && Math.hypot(q[0] - x, q[1] - y) < d) return true; return false; };
    const ocupado = (x, y) => { for (const [i, j] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) if (oc.has(cl(x + i * 0.8, y + j * 0.8))) return true; return false; };
    const vale = (x, y, m = 1.6, lp = LEJOS_PASO) => !cerca(gentes, x, y, lp) && !cerca(pasos, x, y, LEJOS_PASO) && !cerca(ruedas, x, y, m + 1.2) && !ocupado(x, y), sinMueble = (x, y, m) => !muebles.some(q => Math.hypot(q[0] - x, q[1] - y) < q[2] + m);
    gente = []; quietos = []; perros = []; palomas = []; const deco = { bici: [], moto: [], quiosco: [] }, vestido = () => ({ iPiel: PIEL[r() * 6 | 0], iPelo: PELO[r() * 6 | 0], iArr: ROPA[r() * 12 | 0], iAba: PANT[r() * 7 | 0] });
    const persona = x => ({ m: r() < 0.5, s: 0.93 + r() * 0.12, ...vestido(), ...x }), MAX = alta ? 60 : baja ? 6 : 18, cada = alta ? 6.5 : baja ? 40 : 18;
    const metros = carriles.reduce((q, C) => q + C.L.length * 2, 0), sep = Math.max(cada, metros / MAX * 1.15);      // el tope se reparte entre todas las aceras
    for (const C of carriles) {
      const dm = C.AC < 4.5 ? 2.05 : C.AC < 6 ? 1.85 : 2.35, runs = []; let R = null; for (const q of C.L) { const [x, y] = q.d(dm); if (vale(x, y)) { if (!R) runs.push(R = []); R.push(q); } else R = null; }
      for (const R of runs) { const largo = (R.length - 1) * 2; if (largo < 10) continue;
        for (let k = 0, n = Math.max(1, Math.round(largo / sep)); k < n; k++) {
          const f = r(), of = (r() - 0.5) * 0.6, base = { R, largo, d0: dm + of, s0: r() * largo, dir: r() < 0.5 ? 1 : -1, v: 1.05 + r() * 0.45, fa: r() * TAU }; if (gente.length + quietos.length > MAX) break;
          if (f < 0.5) { const a = persona(base); a.movil = r() < 0.18; a.bolsa = r() < 0.3; gente.push(a); if (!baja && !a.movil && r() < 0.3) perros.push({ a, s: 0.7 + r() * 0.4, raza: PERRO[r() * 4 | 0] }); }
          else if (f < 0.68) { const a = persona({ ...base, d0: dm - 0.36 }), b = persona({ ...base, d0: dm + 0.36, fa: base.fa + 0.9 }); gente.push(a, b); if (r() < 0.35) { b.s = 0.68; b.v = a.v = 0.95; } }      // en pareja, o con un crío
          else { const i = 1 + Math.floor(r() * (R.length - 2)), n = f < 0.86 ? 2 + (r() < 0.4 ? 1 : 0) : 1, [cx, cy] = R[i].d(dm + 0.9 * (C.AC > 5 ? 1 : 0.4)), g0 = r() * TAU; if (!sinMueble(cx, cy, 0.4)) continue; for (let j = 0; j < n; j++) { const an = g0 + j * TAU / n, d = n > 1 ? 0.52 : 0; quietos.push(persona({ x: cx + d * Math.cos(an), y: cy + d * Math.sin(an), h: an + Math.PI, fa: r() * TAU, que: n > 1 ? 'habla' : r() < 0.6 ? 'movil' : 'espera' })); } }
        }
        // junto al bordillo, donde no hay árbol ni banco: bicis y motos; junto a la fachada, un quiosco
        if (!baja && !(pl.g && pl.g.lugar)) for (let i = 2; i < R.length - 2; i++) { const q = r(); if (q > 0.16) continue; const [x, y] = R[i].d(0.85), [x2, y2] = R[i].d(2); if (!sinMueble(x, y, q < 0.03 ? 1.9 : 1.3) || !vale(x, y, 0.2)) continue; const h = Math.atan2(y2 - y, x2 - x);
          if (q < 0.03 && C.AC > 5 && deco.quiosco.length < 1) { const [a, b] = R[i].d(C.AC - 1); if (sinMueble(a, b, 1.6) && vale(a, b)) { deco.quiosco.push({ x: a, y: b, h: h - Math.PI / 2, s: 1, iArr: ROPA[r() * 12 | 0] }); muebles.push([a, b, 2, 1]); } }
          else { const t = q < 0.09 ? 'bici' : 'moto', n = 2 + (r() * 2 | 0); for (let j = 0; j < n; j++) { const o = (j - (n - 1) / 2) * (t === 'bici' ? 0.55 : 0.85); deco[t].push({ x: x - Math.sin(h) * o, y: y + Math.cos(h) * o, h: h + Math.PI + (r() - 0.5) * 0.14, s: 1, iArr: ROPA[r() * 12 | 0] }); } muebles.push([x, y, 1.6, 1]); } }
        if (!baja && palomas.length < 24 && largo > 24 && r() < 0.4) { const [x, y] = R[R.length >> 1].d(C.AC - 1.6); if (sinMueble(x, y, 1)) for (let j = 0; j < 9; j++) palomas.push({ x: x + (r() - 0.5) * 2.4, y: y + (r() - 0.5) * 1.6, h: r() * TAU, fa: r() * 40, s: 0.95 + r() * 0.3 }); }
      }
    }
    for (let i = muebles.length - 1; i >= 0; i--) if (muebles[i][3]) muebles.splice(i, 1);
    if (!baja) for (const o of pl.mob) if (o.t === 'terraza' && vale(o.x, o.y, 1.5, 8)) for (let i = 0; i < 4; i++) if (r() < 0.62) { const th = o.giro + Math.PI + i * Math.PI / 2 + 0.5; quietos.push(persona({ x: o.x + Math.sin(th) * 0.74, y: o.y - Math.cos(th) * 0.74, h: th + Math.PI / 2, fa: r() * TAU, que: 'sienta' })); }
    const todos = [...gente, ...quietos]; L = { hombre: [], mujer: [] }; for (const a of todos) { const k = a.m ? 'mujer' : 'hombre'; a.k = k; a.i = L[k].length; L[k].push(a); }
    L.mh = malla('hombre', L.hombre, true); L.mm = malla('mujer', L.mujer, true); L.pe = malla('perro', perros.map(p => ({ iArr: p.raza[0], iAba: p.raza[1] })), true); L.co = malla('correa', perros, false); L.pa = malla('paloma', palomas, false); parag = malla('paraguas', gente.map(a => ({ iArr: ROPA[(a.i * 5 + 1) % 12] })), true);
    for (const k in deco) { const m = malla(k, deco[k], true); if (m) deco[k].forEach((o, i) => pon(m, i, o.x, o.y, z, o.h, o.s)); }
    coloca(ultimo); grupo.visible = hayVida();
  }
  // por dónde va quien pasea: va y viene por su trozo de acera, y al darse la vuelta tarda segundo y medio
  const sitio = (a, t) => { const T = a.largo / a.v, V = 1.5, ciclo = 2 * (T + V); let q = (((t + a.s0 / a.v) % ciclo) + ciclo) % ciclo, ida = 1, gi = 0; if (q >= T + V) { q -= T + V; ida = -1; } let and = 1; if (q > T) { gi = (q - T) / V; and = 0; q = T; } const s = ida > 0 ? q * a.v : a.largo - q * a.v, dir = a.dir; return { s: dir > 0 ? s : a.largo - s, ida: ida * dir, gi, and, rec: q * a.v }; };
  function coloca(t) {
    if (!L.mh && !L.mm) return; const re = reloj(), an = (a, p, b) => { const m = a.k === 'mujer' ? L.mm : L.mh; m.pi.set(p, a.i * 4); m.br.set(b, a.i * 4); return m; }, tapado = llueve > 0.15;
    gente.forEach((a, n) => {
      const w = sitio(a, t), j = Math.max(0, Math.min(a.R.length - 2, Math.floor(w.s / 2))), f = w.s / 2 - j, p = a.R[j].d(a.d0), q = a.R[j + 1].d(a.d0), x = p[0] + (q[0] - p[0]) * f, y = p[1] + (q[1] - p[1]) * f, su = w.gi * w.gi * (3 - 2 * w.gi), h = Math.atan2(q[1] - p[1], q[0] - p[0]) + (w.ida > 0 ? 0 : Math.PI) + su * Math.PI;
      const fi = w.rec / (0.72 * a.s) * Math.PI + a.fa, am = w.and * 0.4, S = Math.sin(fi), C = Math.cos(fi), rod = v => -(0.06 + (w.and ? 0.85 : 0) * Math.max(0, v) ** 1.4), rain = tapado;
      const br = rain ? [0.25 * -S * w.and, 0.25, 0.45, 1.75] : a.movil ? [-0.2 * S * w.and, 0.2, 0.5, 1.5] : a.bolsa ? [-0.34 * S * w.and, 0.22, 0.06, 0.1] : [-0.36 * S * w.and, 0.3, 0.36 * S * w.and, 0.3];
      const m = an(a, [am * S + 0.03, rod(C), -am * S + 0.03, rod(-C)], br), al = z - 0.022 * a.s * w.and * (0.5 - 0.5 * Math.cos(2 * fi)); pon(m, a.i, x, y, al, h, a.s); a.x = x; a.y = y; a.h = h; a.fi = fi; a.and = w.and;
      if (parag) pon(parag, n, x + Math.cos(h) * 0.16 + Math.sin(h) * 0.12, y + Math.sin(h) * 0.16 - Math.cos(h) * 0.12, z, h, rain ? a.s : 0.0001);
    });
    quietos.forEach(a => {
      const o = Math.sin(re * 0.7 + a.fa), g1 = Math.max(0, Math.sin(re * 0.9 + a.fa * 3)), g2 = Math.sin(re * 3.1 + a.fa); let p = [0.04, -0.06, -0.05, -0.04], b = [0.05, 0.2, -0.04, 0.2], al = z;
      if (a.que === 'habla') b = [0.15 + 0.45 * g1, 0.35 + g1 * (0.75 + 0.2 * g2), 0.05, 0.3]; else if (a.que === 'movil') b = [0.05, 0.25, 0.55 + 0.03 * o, 1.5]; else if (a.que === 'sienta') { p = [1.42, -1.38, 1.5, -1.5]; b = [0.55 + 0.25 * g1, 0.7 + 0.6 * g1, 0.6, 0.8]; al = z - 0.36 * a.s; }
      const m = an(a, p, b); pon(m, a.i, a.x, a.y, al, a.h + 0.07 * o, a.s);
    });
    perros.forEach((p, i) => { const a = p.a, S = Math.sin(a.fi * 1.7) * 0.5 * a.and, x = a.x + Math.cos(a.h) * 0.95 - Math.sin(a.h) * 0.4, y = a.y + Math.sin(a.h) * 0.95 + Math.cos(a.h) * 0.4; L.pe.pi.set([S, 0, -S, 0], i * 4); L.pe.br.set([S, 0, -S, 0], i * 4); pon(L.pe, i, x, y, z, a.h + 0.1 * Math.sin(re + p.s * 9), p.s);
      A0.set(a.x + 0.05 * Math.cos(a.h) - 0.2 * Math.sin(a.h), z + 0.86 * a.s, -(a.y + 0.05 * Math.sin(a.h) + 0.2 * Math.cos(a.h))); B0.set(x + 0.24 * p.s * Math.cos(a.h), z + 0.56 * p.s, -(y + 0.24 * p.s * Math.sin(a.h))).sub(A0); const l = B0.length(); L.co.setMatrixAt(i, mt.compose(A0, qt.setFromUnitVectors(X1, B0.divideScalar(l)), E.set(l, 1, 1))); });
    palomas.forEach((p, i) => { const q = (re * 0.8 + p.fa) % 5, pica = q < 2.2 ? Math.max(0, Math.sin(q * 7)) ** 2 : 0; L.pa.pi.set([-0.75 * pica, 0, 0, 0], i * 4); pon(L.pa, i, p.x, p.y, z, p.h + 0.5 * Math.sin(re * 0.21 + p.fa), p.s); });
    for (const m of [L.mh, L.mm, L.pe, L.co, L.pa, parag]) if (m) { m.instanceMatrix.needsUpdate = m.pi.needsUpdate = m.br.needsUpdate = true; }
  }
  const quitaV = alCambiarVida(si => { grupo.visible = si; });
  return {
    ponSim, grupo, paso(t) { ultimo = t; if (hayVida()) coloca(t); },
    ponAmbiente(T, amb) { llueve = T ? Math.max(T.lluvia || 0, (T.granizo || 0), (T.nieve || 0) * 0.6) : amb === 'lluvia' ? 1 : 0; noche = T ? T.hora === 'noche' : amb === 'noche'; if (L.pa) L.pa.visible = !noche && llueve < 0.15; if (parag) parag.visible = llueve > 0.15; if (L.mh || L.mm) coloca(ultimo); },
    cuenta: () => ({ andan: gente.length, quietos: quietos.length, perros: perros.length, palomas: palomas.length }),
    libera() { quitaV(); quita(); mat.dispose(); prof.dispose(); grupo.removeFromParent(); },
  };
}

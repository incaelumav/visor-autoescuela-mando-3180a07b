// taller_base.js — materiales y herramientas de modelado del apartado «Taller». Todo hecho por código: metal fundido, acero, goma, plástico… con su grano, y formas con los
// cantos matados (tornos, tubos, muelles, tornillos, planchas con bisel). Quien quiera una pieza: const o = new Obra(); o.pon(caja(…), 'alu', x, y, z); const g = o.cierra();
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
export const TAU = Math.PI * 2, V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), lim = (x, a, b) => Math.max(a, Math.min(b, x)), suave = k => { k = lim(k, 0, 1); return k * k * (3 - 2 * k); }, mez = (a, b, k) => a + (b - a) * k;

// ---------- Materiales ----------
// [color, rugosidad, metal, tamaño del grano (granos por metro), fuerza del grano, manchas]
const DEF = {
  alu: [0xaeb2b6, 0.46, 0.9, 700, 0.35, 0.12], aluOsc: [0x7d8287, 0.55, 0.85, 700, 0.3, 0.16], aluPul: [0xc3c7cb, 0.27, 1, 300, 0.025, 0.03], acero: [0x8f959b, 0.34, 1, 260, 0.05, 0.1], aceroOsc: [0x4b4f55, 0.45, 0.9, 400, 0.1, 0.16], cromo: [0xe8eaec, 0.09, 1, 0, 0, 0],
  hierro: [0x5b5450, 0.7, 0.6, 420, 0.9, 0.35], disco: [0xb9bcc0, 0.28, 1, 900, 0.05, 0.05], zinc: [0xbfc4c6, 0.38, 0.95, 120, 0.12, 0.12], cobre: [0xc9824a, 0.3, 1, 200, 0.05, 0.08], laton: [0xc9a24a, 0.3, 1, 200, 0.1, 0.1],
  goma: [0x161719, 0.86, 0, 700, 0.35, 0.08], gomaNueva: [0x1b1c1f, 0.78, 0, 500, 0.25, 0.05], plast: [0x1d1f22, 0.62, 0, 1100, 0.5, 0.04], plastLiso: [0x202226, 0.35, 0, 0, 0, 0.02], plastGris: [0x4c5057, 0.6, 0, 900, 0.4, 0.05],
  amarillo: [0xf0b400, 0.42, 0, 600, 0.15, 0.02], rojo: [0xb5191b, 0.4, 0, 600, 0.12, 0.03], azul: [0x1c57b8, 0.4, 0, 600, 0.12, 0.03], verde: [0x2b8a4b, 0.5, 0, 600, 0.12, 0.03], naranja: [0xe8650f, 0.42, 0, 600, 0.12, 0.02], blanco: [0xe9eaec, 0.42, 0, 600, 0.12, 0.03],
  pintNegra: [0x17181b, 0.4, 0.2, 300, 0.12, 0.08], pintGris: [0x6a6f76, 0.5, 0.15, 300, 0.15, 0.1], fieltro: [0x24262a, 1, 0, 1500, 1.1, 0.12], moqueta: [0x2b2d31, 1, 0, 1900, 1.2, 0.1], carton: [0xa98458, 0.92, 0, 500, 0.3, 0.12], madera: [0x9c6f42, 0.75, 0, 160, 0.3, 0.25], tela: [0x4a5058, 0.95, 0, 1400, 0.7, 0.05],
  lima: [0xd4f01c, 0.75, 0, 900, 0.35, 0.02], reflec: [0xdfe3e6, 0.3, 0.55, 800, 0.2, 0.02], papel: [0xf1efe8, 0.9, 0, 500, 0.1, 0.03], aceite: [0xc58a1e, 0.12, 0, 0, 0, 0], aceiteUsado: [0x3b2408, 0.12, 0, 0, 0, 0], piel: [0xc4937a, 0.6, 0, 900, 0.15, 0.03], lona: [0xb7a98a, 0.95, 0, 1100, 0.6, 0.08],
};
const GLSL = `
varying vec3 vPL;
uniform vec3 uGrano;
float hT(vec3 p){ p = fract(p * 0.3183099 + vec3(.1,.2,.3)); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float nT(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.0-2.0*f); return mix(mix(mix(hT(i),hT(i+vec3(1,0,0)),f.x),mix(hT(i+vec3(0,1,0)),hT(i+vec3(1,1,0)),f.x),f.y),mix(mix(hT(i+vec3(0,0,1)),hT(i+vec3(1,0,1)),f.x),mix(hT(i+vec3(0,1,1)),hT(i+vec3(1,1,1)),f.x),f.y),f.z); }
`;
// grano y manchas según el sitio de la pieza (sin coordenadas de textura): de lejos se apaga, para que no chisporrotee
export function conGrano(m, esc, fuerza, manchas) {
  const u = { value: new THREE.Vector3(esc, fuerza, manchas) }; m.userData.grano = u;
  m.onBeforeCompile = sh => {
    sh.uniforms.uGrano = u;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vPL;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vPL = position;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + GLSL)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float mT = nT(vPL * 9.0) * 0.6 + nT(vPL * 31.0) * 0.4; diffuseColor.rgb *= 1.0 + (mT - 0.5) * 2.0 * uGrano.z;`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = clamp(roughnessFactor + (nT(vPL * 23.0) - 0.5) * uGrano.z * 1.4, 0.04, 1.0);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        if (uGrano.y > 0.0) { vec3 q = vPL * uGrano.x; float ap = 1.0 - smoothstep(0.25, 0.9, max(length(dFdx(q)), length(dFdy(q)))); if (ap > 0.0) {
          float h0 = nT(q); vec3 g = vec3(nT(q + vec3(.35,0,0)) - h0, nT(q + vec3(0,.35,0)) - h0, nT(q + vec3(0,0,.35)) - h0);
          g = (viewMatrix * vec4(g, 0.0)).xyz; normal = normalize(normal - (g - dot(g, normal) * normal) * uGrano.y * ap); } }`);
  };
  m.customProgramCacheKey = () => 'grano'; return m;
}
const MATS = {};
export function mat(n) {
  if (MATS[n]) return MATS[n]; const d = DEF[n]; let m;
  if (d) m = conGrano(new THREE.MeshStandardMaterial({ color: d[0], roughness: d[1], metalness: d[2] }), d[3], d[4], d[5]);
  else if (n === 'deposito') m = new THREE.MeshPhysicalMaterial({ color: 0xf3efe2, roughness: 0.32, transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false });
  else if (n === 'vidrio') m = new THREE.MeshPhysicalMaterial({ color: 0xdfeef4, roughness: 0.04, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false });
  else if (n === 'refri') m = new THREE.MeshStandardMaterial({ color: 0xe0457f, roughness: 0.15, transparent: true, opacity: 0.88 });
  else if (n === 'frenos') m = new THREE.MeshStandardMaterial({ color: 0xe2b94a, roughness: 0.15, transparent: true, opacity: 0.85 });
  else if (n === 'agua') m = new THREE.MeshStandardMaterial({ color: 0x2f8fd8, roughness: 0.1, transparent: true, opacity: 0.8 });
  else if (n === 'negro') m = new THREE.MeshBasicMaterial({ color: 0x050506 });
  else if (n === 'luzB') m = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
  else throw new Error('taller: material desconocido «' + n + '»');
  m.name = 'taller:' + n; return (MATS[n] = m);
}
export const MATERIALES = Object.keys(DEF);

// ---------- Formas ----------
const G = {};
const una = (k, f) => G[k] || (G[k] = f());
export const caja = (x, y, z, r = 0.004, s = 2) => una(['c', x, y, z, r, s].join(), () => (r > 0 ? new RoundedBoxGeometry(x, y, z, s, Math.min(r, x / 2 - 1e-5, y / 2 - 1e-5, z / 2 - 1e-5)) : new THREE.BoxGeometry(x, y, z)));
export const torno = (p, seg = 32, a0 = 0, a = TAU) => new THREE.LatheGeometry(p.map(q => new THREE.Vector2(Math.max(q[0], 1e-5), q[1])), seg, a0, a);
// torno con las aristas vivas: cada tramo lleva su propia normal
export const tornoV = (p, seg = 32) => { let S = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; S += a[0] * b[1] - b[0] * a[1]; } if (S < 0) p = p.slice().reverse(); const l = []; for (let i = 0; i + 1 < p.length; i++) l.push(torno([p[i], p[i + 1]], seg)); return mergeGeometries(l.map(g => g.toNonIndexed())); };
export const cil = (r, h, seg = 28, b = Math.min(r, h) * 0.12) => una(['y', r, h, seg, b].join(), () => tornoV([[0, -h / 2], [r - b, -h / 2], [r, -h / 2 + b], [r, h / 2 - b], [r - b, h / 2], [0, h / 2]], seg));
export const cono = (r0, r1, h, seg = 28) => tornoV([[0, -h / 2], [r0, -h / 2], [r1, h / 2], [0, h / 2]], seg);
export const aro = (r0, r1, h, seg = 36, b = 0.0008) => una(['a', r0, r1, h, seg, b].join(), () => tornoV([[r0, -h / 2], [r1 - b, -h / 2], [r1, -h / 2 + b], [r1, h / 2 - b], [r1 - b, h / 2], [r0, h / 2], [r0, -h / 2]], seg));
export const esfera = (r, a = 24, b = 16) => una(['e', r, a].join(), () => new THREE.SphereGeometry(r, a, b));
export const toro = (r, t, a = 48, b = 12, arco = TAU) => new THREE.TorusGeometry(r, t, b, a, arco);
export const curva = (p, cierra = false, t = 0.35) => new THREE.CatmullRomCurve3(p.map(q => (q.isVector3 ? q : V3(...q))), cierra, 'centripetal', t);
// tubo por unos puntos; o.fuelle: manguera anillada; o.tapa: extremos cerrados
export function tubo(p, r, o = {}) {
  const c = p.getPointAt ? p : curva(p), L = c.getLength(), n = o.n || Math.max(8, Math.min(260, Math.round(L / (o.fuelle ? 0.0035 : 0.012)))), k = o.k || 14, g = new THREE.TubeGeometry(c, n, r, k, !!o.cierra);
  if (o.fuelle) { const P = g.attributes.position, C = V3(); for (let i = 0; i <= n; i++) { c.getPointAt(i / n, C); const f = 1 + 0.13 * Math.sin(i / n * L / 0.011 * TAU); for (let j = 0; j <= k; j++) { const q = i * (k + 1) + j; P.setXYZ(q, C.x + (P.getX(q) - C.x) * f, C.y + (P.getY(q) - C.y) * f, C.z + (P.getZ(q) - C.z) * f); } } g.computeVertexNormals(); }
  if (o.tapa) { const l = [g.toNonIndexed()]; for (const e of [0, 1]) { const s = new THREE.CircleGeometry(r, k), q = new THREE.Quaternion().setFromUnitVectors(V3(0, 0, 1), c.getTangentAt(e).multiplyScalar(e ? 1 : -1)); s.applyQuaternion(q); const a = c.getPointAt(e); s.translate(a.x, a.y, a.z); l.push(s.toNonIndexed()); } return mergeGeometries(l); }
  return g;
}
export class Helice extends THREE.Curve { constructor(r, h, v, r2 = r) { super(); Object.assign(this, { r, h, v, r2 }); } getPoint(t, o = V3()) { const a = t * this.v * TAU, r = mez(this.r, this.r2, t); return o.set(Math.cos(a) * r, (t - 0.5) * this.h, Math.sin(a) * r); } }
export const muelle = (r, h, v, g, seg = 18) => new THREE.TubeGeometry(new Helice(r, h, v), Math.round(v * seg), g, 9);
export const forma = (p, curvas) => { const s = new THREE.Shape(); if (curvas) { s.moveTo(...p[0]); s.splineThru(p.slice(1).concat([p[0]]).map(q => new THREE.Vector2(...q))); } else p.forEach((q, i) => (i ? s.lineTo(...q) : s.moveTo(...q))); s.closePath(); return s; };
// rectángulo de esquinas redondas
export const rect = (w, h, r) => { const s = new THREE.Shape(), x = -w / 2, y = -h / 2; r = Math.min(r, w / 2, h / 2); s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s; };
export const hueco = (s, ...l) => { for (const [x, y, r] of l) { const h = new THREE.Path(); h.absarc(x, y, r, 0, TAU, true); s.holes.push(h); } return s; };
// plancha de esa forma, tumbada en el plano XY y centrada en Z
export const plancha = (s, g, b = 0.0012, c = 10) => { const e = new THREE.ExtrudeGeometry(s, { depth: Math.max(1e-4, g - 2 * b), bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 2, curveSegments: c }); e.translate(0, 0, -g / 2 + b); return e; };
export const poli = (r, n, a0 = 0) => Array.from({ length: n }, (_, i) => [Math.cos(a0 + i / n * TAU) * r, Math.sin(a0 + i / n * TAU) * r]);
// tornillo de cabeza hexagonal con su arandela; mira hacia +Y; e: entre caras
export const tornillo = (e, h = e * 0.62) => una(['t', e, h].join(), () => {
  const c = new THREE.CylinderGeometry(e / Math.sqrt(3), e / Math.sqrt(3), h, 6).toNonIndexed(); c.computeVertexNormals(); c.translate(0, h / 2 + e * 0.12, 0);
  const w = tornoV([[0, 0], [e * 0.78, 0], [e * 0.82, e * 0.05], [e * 0.72, e * 0.14], [0, e * 0.14]], 20), t = torno([[e * 0.4, h + e * 0.121], [e * 0.3, h + e * 0.2], [0, h + e * 0.22]], 6).toNonIndexed(); return mergeGeometries([c, w, t].map(limpia)); });
export const dentada = (r, n, h, alto = r * 0.12, agujero = r * 0.3) => { const p = [], a = TAU / n; for (let i = 0; i < n; i++) for (const [f, k] of [[0, 0], [0.2, 1], [0.5, 1], [0.7, 0]]) { const q = (i + f) * a, R = r - alto + k * alto; p.push([Math.cos(q) * R, Math.sin(q) * R]); } return plancha(hueco(forma(p), [0, 0, agujero]), h, 0.0006, 6); };

function limpia(g) { let q = g.index ? g.toNonIndexed() : g.clone(); if (!q.attributes.normal) q.computeVertexNormals(); if (!q.attributes.uv) q.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(q.attributes.position.count * 2), 2)); for (const k of Object.keys(q.attributes)) if (!/^(position|normal|uv)$/.test(k)) q.deleteAttribute(k); q.morphAttributes = {}; return q; }
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = V3(), _s = V3();
export class Obra {
  constructor(nombre = '') { this.n = nombre; this.l = {}; this.base = new THREE.Matrix4(); }
  // s: número o [x, y, z]
  pon(g, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) { const k = limpia(g); _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), Array.isArray(s) ? _s.set(...s) : _s.setScalar(s)); k.applyMatrix4(_m.premultiply(this.base)); if (_m.determinant() < 0) { const P = k.attributes; for (const a of Object.values(P)) for (let i = 0; i < a.count; i += 3) for (let c = 0; c < a.itemSize; c++) { const u = a.array[(i + 1) * a.itemSize + c]; a.array[(i + 1) * a.itemSize + c] = a.array[(i + 2) * a.itemSize + c]; a.array[(i + 2) * a.itemSize + c] = u; } } (this.l[m] ||= []).push(k); return this; }
  // una barra redonda entre dos puntos
  barra(a, b, r, m, seg = 16) { const A = V3(...a), B = V3(...b), d = B.clone().sub(A), L = d.length(), g = limpia(cil(r, 1, seg, Math.min(0.02, r * 0.2))); g.applyMatrix4(_m.compose(A.add(B).multiplyScalar(0.5), _q.setFromUnitVectors(V3(0, 1, 0), d.normalize()), _s.set(1, L, 1)).premultiply(this.base)); (this.l[m] ||= []).push(g); return this; }
  // tornillos en unos puntos, mirando hacia n
  tornillos(e, m, puntos, n = [0, 1, 0]) { const q = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), V3(...n).normalize())); for (const p of puntos) this.pon(tornillo(e), m, p[0], p[1], p[2], q.x, q.y, q.z); return this; }
  cierra() { const g = new THREE.Group(); g.name = this.n; for (const k in this.l) { const M = new THREE.Mesh(mergeGeometries(this.l[k]), mat(k)); M.name = k; const tr = M.material.transparent; M.castShadow = !tr; M.receiveShadow = true; if (tr) M.renderOrder = 3; g.add(M); } this.l = null; return g; }
}
export const grupo = (...h) => { const g = new THREE.Group(); g.add(...h); return g; };
// ---------- Letreros ----------
export function letrero(w, h, px, dibuja, o = {}) {
  const c = document.createElement('canvas'); c.width = Math.round(w * px); c.height = Math.round(h * px); const x = c.getContext('2d'); dibuja(x, c.width, c.height); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, transparent: !!o.transp, roughness: o.rug ?? 0.5, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, side: o.dos ? THREE.DoubleSide : THREE.FrontSide })); m.receiveShadow = true; m.name = 'letrero'; return m;
}
export const suelta = g => g.traverse(o => { if (o.geometry && !o.userData.comun) o.geometry.dispose(); if (o.material && !/^taller:/.test(o.material.name || '') && !o.userData.comun) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); } });

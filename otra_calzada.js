// otra_calzada.js — tráfico de decorado al otro lado de la mediana, en autovías y autopistas (lo monta suelo_tramo.js). Coches, furgonetas y camiones que pasan en sentido
// contrario según el segundo de la escena. Si en algún momento algo del caso pisa esa calzada, no pasa ninguno: no puede parecer parte de lo que se cuenta.
//   montaOtraCalzada(g, { esc, grupo, calidad, alto(x, y) }) → { ponSim(sim, grupos, estado), paso(t), ponAmbiente(T, amb), libera() }
import * as THREE from 'three';
import { hayVida, alCambiarVida } from './vida.js?v=af1db97ff3';
const azar = s => () => { s = s + 0x6D2B79F5 | 0; let r = Math.imul(s ^ s >>> 15, 1 | s); r = r + Math.imul(r ^ r >>> 7, 61 | r) ^ r; return ((r ^ r >>> 14) >>> 0) / 4294967296; };
class Pila {
  constructor() { this.p = []; this.c = []; this.i = []; }
  mete(g, c) { const P = g.attributes.position, o = this.p.length / 3; for (let k = 0; k < P.count; k++) { this.p.push(P.getX(k), P.getY(k), P.getZ(k)); this.c.push(...c); } for (let k = 0; k < g.index.count; k++) this.i.push(g.index.getX(k) + o); g.dispose(); return this; }
  geo() { let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setIndex(this.i); g.computeVertexNormals(); return g; }
}
// casco a partir de secciones de canto redondeado a lo largo del coche: [x, alto de abajo, alto de arriba, medio ancho abajo, medio ancho arriba]
function casco(S) {
  const p = [], ix = [], n = 12; for (const [x, a, b, wa, wb] of S) { const r = Math.min(0.12, (b - a) * 0.3); for (const [z, y] of [[-wa + r, a], [wa - r, a], [wa, a + r], [(wa + wb) / 2, (a + b) / 2], [wb, b - r], [wb - r * 0.7, b - r * 0.25], [wb * 0.5, b], [-wb * 0.5, b], [-wb + r * 0.7, b - r * 0.25], [-wb, b - r], [-(wa + wb) / 2, (a + b) / 2], [-wa, a + r]]) p.push(x, y, z); }
  for (let j = 0; j + 1 < S.length; j++) for (let k = 0; k < n; k++) { const a = j * n + k, b = j * n + (k + 1) % n; ix.push(a, b, a + n, b, b + n, a + n); }
  for (const j of [0, S.length - 1]) for (let k = 1; k + 1 < n; k++) { const o = j * n; j ? ix.push(o, o + k, o + k + 1) : ix.push(o, o + k + 1, o + k); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); return g;
}
const caja = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z), rueda = (x, z, r, an = 0.2) => new THREE.CylinderGeometry(r, r, an, 14).rotateX(Math.PI / 2).translate(x, r, z);
const N = [0.02, 0.02, 0.022], V = [0.03, 0.04, 0.05], B = [1, 1, 1], R = [0.5, 0.02, 0.02], F = [1.6, 1.6, 1.5], G = [0.3, 0.3, 0.32];
const ruedas = (A, X, w, r) => { for (const x of X) for (const s of [-1, 1]) { A.mete(rueda(x, s * w, r), N); A.mete(new THREE.CylinderGeometry(r * 0.62, r * 0.62, 0.02, 10).rotateX(Math.PI / 2).translate(x, r, s * (w + 0.105)), G); } };
const HACE = {
  coche() { const A = new Pila(); A.mete(casco([[-2.12, 0.42, 0.86, 0.72, 0.7], [-2.02, 0.28, 0.98, 0.84, 0.76], [-1.2, 0.2, 0.98, 0.89, 0.82], [0.75, 0.2, 0.95, 0.89, 0.81], [1.75, 0.24, 0.8, 0.87, 0.74], [2.1, 0.34, 0.66, 0.74, 0.64]]), B); A.mete(casco([[-1.78, 0.93, 0.97, 0.76, 0.7], [-1.2, 0.93, 1.37, 0.77, 0.6], [-0.2, 0.93, 1.425, 0.78, 0.62], [0.35, 0.93, 1.38, 0.78, 0.6], [1.12, 0.9, 0.95, 0.76, 0.66]]), V); A.mete(casco([[-1.22, 1.37, 1.41, 0.58, 0.54], [-0.2, 1.41, 1.46, 0.6, 0.56], [0.38, 1.37, 1.405, 0.58, 0.54]]), B); for (const s of [-1, 1]) { A.mete(caja(0.07, 0.42, 0.05, -0.25, 1.15, s * 0.7), B); A.mete(caja(0.12, 0.12, 0.34, 2.0, 0.64, s * 0.52), F); A.mete(caja(0.08, 0.14, 0.34, -2.07, 0.78, s * 0.52), R); A.mete(caja(0.12, 0.1, 0.16, 0.78, 1.0, s * 0.94), B); } ruedas(A, [-1.3, 1.32], 0.78, 0.32); return A.geo(); },
  furgon() { const A = new Pila(); A.mete(casco([[-2.7, 0.35, 2.28, 0.94, 0.84], [-2.6, 0.3, 2.4, 0.97, 0.86], [1.05, 0.3, 2.4, 0.97, 0.86], [1.5, 0.3, 2.1, 0.97, 0.8], [2.0, 0.32, 1.35, 0.95, 0.8], [2.65, 0.36, 1.0, 0.86, 0.72]]), B); A.mete(caja(0.75, 0.62, 1.86, 1.35, 1.6, 0), V); A.mete(new THREE.PlaneGeometry(1.5, 0.86).rotateY(Math.PI / 2).rotateZ(0.6).translate(1.83, 1.78, 0), V); for (const s of [-1, 1]) { A.mete(caja(0.12, 0.2, 0.28, 2.55, 0.86, s * 0.66), F); A.mete(caja(0.06, 0.4, 0.14, -2.69, 1.1, s * 0.8), R); } ruedas(A, [-1.75, 1.75], 0.86, 0.35); return A.geo(); },
  camion() { const A = new Pila(), C = [0.75, 0.75, 0.73]; A.mete(caja(11.2, 2.75, 2.5, -2.2, 2.45, 0), C); A.mete(caja(11.3, 0.16, 2.54, -2.2, 1.1, 0), G); A.mete(casco([[3.9, 0.55, 3.5, 1.2, 1.12], [4.3, 0.5, 3.6, 1.24, 1.14], [5.7, 0.5, 3.2, 1.24, 1.14], [6.05, 0.55, 2.7, 1.2, 1.08]]), B); A.mete(caja(0.1, 0.85, 2.1, 5.97, 2.25, 0), V); A.mete(caja(0.8, 0.7, 2.44, 5.2, 2.25, 0), V); A.mete(caja(13, 0.3, 0.9, -1.2, 0.8, 0), N); for (const s of [-1, 1]) { A.mete(caja(0.1, 0.22, 0.36, 6.05, 0.95, s * 0.88), F); A.mete(caja(0.06, 0.16, 0.4, -7.82, 0.95, s * 0.95), R); } ruedas(A, [5.0, 2.7, -4.6, -5.9, -7.1], 1.05, 0.5); return A.geo(); },
};
const HECHAS = {};
export function montaOtraCalzada(g, c) {
  if (!g.auto || !(g.mediana > 0) || g.tunel || g.trasvase || c.calidad === 'baja' || (c.esc && c.esc.vida === false)) return null;
  if (c.esc && (c.esc.variantes || []).some(v => (v.actores || []).some(a => a.sentido === -1 || a.camino != null))) return null;
  const alta = c.calidad === 'alta', nL = g.n[1] || 2, r = azar(Math.round(g.L * 7 + g.mediana * 31 + g.curvas.length * 977)), LA = Math.min(g.L - 12, 640), grupo = new THREE.Group(); grupo.name = 'lejana-otra-calzada'; if (LA < 250) return null;
  const COL = [0xe4e4e0, 0xe4e4e0, 0x24262a, 0x8c1d1a, 0x274a80, 0x7f858a, 0xb9bcbe, 0x35503f, 0xa88a55], L = [];
  for (let k = 0; k < nL; k++) { const fuera = k === nL - 1, v = fuera ? 25.5 : 32, sep = (fuera ? 118 : 205) * (alta ? 1 : 1.6), n = Math.floor(2 * LA / sep); for (let i = 0; i < n; i++) { const q = r(), t = fuera ? q < 0.26 ? 'camion' : q < 0.44 ? 'furgon' : 'coche' : q < 0.1 ? 'furgon' : 'coche'; L.push({ t, lat: g.lat0 + g.w * (k + 0.5) + (r() - 0.5) * 0.3, v, s0: i * 2 * LA / n + r() * sep * 0.45, c: new THREE.Color(COL[r() * COL.length | 0]) }); } }
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.15, side: THREE.DoubleSide }), mallas = [], ob = new THREE.Object3D();
  for (const t in HACE) { const S = L.filter(a => a.t === t); if (!S.length) continue; const m = new THREE.InstancedMesh(HECHAS[t] ||= HACE[t](), mat, S.length); m.name = 'lejanos-otra-calzada-' + t; m.raycast = () => {}; m.frustumCulled = false; m.castShadow = alta; m.receiveShadow = false; S.forEach((a, i) => m.setColorAt(i, a.c)); m.userData.subido = true; grupo.add(m); mallas.push([m, S]); }
  // de noche, sus luces: un punto blanco por faro
  const pt = new THREE.BufferGeometry(), xyz = new Float32Array(L.length * 6); pt.setAttribute('position', new THREE.BufferAttribute(xyz, 3)); const mp = new THREE.PointsMaterial({ color: 0xfff3dc, size: 0.5, sizeAttenuation: true, transparent: true, depthWrite: false, toneMapped: false }), luces = new THREE.Points(pt, mp); luces.name = 'lejanas-luces'; luces.frustumCulled = false; luces.visible = false; luces.raycast = () => {}; luces.userData.subido = true; grupo.add(luces); grupo.userData.subido = true;
  let puede = false, ult = 0; const pinta = () => { grupo.visible = puede && hayVida(); }; c.grupo.add(grupo); grupo.visible = false;
  function paso(t) {
    ult = t; if (!grupo.visible) return; let j = 0; for (const [m, S] of mallas) { S.forEach((a, i) => { const D = 2 * LA, s = (((a.s0 + a.v * t) % D) + D) % D, u = LA - s, [x, y, h] = g.xy(u, a.lat), z = c.alto(x, y), k = Math.min(1, Math.min(s, D - s) / 12); ob.position.set(x, z, -y); ob.rotation.set(0, h + Math.PI, 0); ob.scale.setScalar(Math.max(k, 0.001)); ob.updateMatrix(); m.setMatrixAt(i, ob.matrix);
      const f = a.t === 'camion' ? 6.2 : a.t === 'furgon' ? 2.8 : 2.2, al = a.t === 'coche' ? 0.65 : 0.92, an = a.t === 'camion' ? 0.88 : 0.58, ca = Math.cos(h + Math.PI), sa = Math.sin(h + Math.PI); for (const q of [-1, 1]) { xyz[j++] = x + ca * f - sa * an * q; xyz[j++] = z + al; xyz[j++] = -(y + sa * f + ca * an * q); } }); m.instanceMatrix.needsUpdate = true; } pt.attributes.position.needsUpdate = true;
  }
  return {
    ponSim(sim, grupos = [], estado) {
      puede = true; const lat = (x, y) => { const q = g.ulDe(x, y); return q[2] > 0 ? -q[1] : q[1]; }, alla = (x, y) => { const l = lat(x, y); return l > g.lat0 - 0.4 && l < g.lat0 + g.w * nL + 4; };
      if (sim) for (const a of sim.actores) for (let t = 0; puede && t <= sim.dur; t += 0.4) { const e = estado ? estado(sim, a, t) : null; if (e && alla(e.x, e.y)) puede = false; }
      const v = new THREE.Vector3(); let n = 0; for (const G of grupos) if (G && puede) { G.updateMatrixWorld(true); G.traverse(o => { if (!puede || !o.isMesh || !o.geometry.attributes.position) return; const P = o.geometry.attributes.position, sa = Math.max(1, P.count / 60 | 0); for (let i = 0; i < P.count; i += sa) { v.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld); if (v.y < 4 && ++n < 9000 && alla(v.x, -v.z)) { puede = false; return; } } }); }
      pinta(); paso(ult);
    },
    paso, ponAmbiente(T, amb) { luces.visible = T ? T.hora !== 'dia' || (T.niebla || 0) + (T.lluvia || 0) > 0.3 : amb !== 'dia'; mp.opacity = T && T.hora === 'noche' ? 1 : 0.7; }, puesto: () => puede,
    libera: (q => () => { q(); mat.dispose(); mp.dispose(); pt.dispose(); for (const [m] of mallas) m.dispose(); grupo.removeFromParent(); grupo.clear(); })(alCambiarVida(() => { pinta(); paso(ult); })),
  };
}

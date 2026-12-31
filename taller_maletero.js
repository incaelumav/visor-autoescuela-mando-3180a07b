// taller_maletero.js — el maletero del coche del taller por dentro: suelo de moqueta que se levanta, hueco de la rueda de repuesto y laterales forrados.
import * as THREE from 'three';
import { Obra, V3, lim, mez, suave, caja, cil, aro, torno, tornoV, plancha, rect, hueco, forma, tubo, mat, conGrano } from './taller_base.js?v=af1db97ff3';
const DL = THREE.DoubleSide;
export const POZO = V3(-1.42, 0.405, 0), PISO = 0.655;
export function montaMaletero(C, { pozo = true } = {}) {
  const g = new THREE.Group(); g.name = 'maletero'; C.G.add(g); const o = new Obra('forro del maletero'), x0 = -1.87, x1 = -1.0, liso = (s, a, b) => suave(lim((s - a) / (b - a), 0, 1));
  const telaL = conGrano(new THREE.MeshStandardMaterial({ color: 0x33363b, roughness: 1, side: DL }), 1700, 0.9, 0.08), plas = conGrano(new THREE.MeshStandardMaterial({ color: 0x24272b, roughness: 0.7, side: DL }), 1100, 0.4, 0.05);
  // laterales: paso de rueda hacia dentro y hueco detrás
  const ancho = (x, y) => { const at = liso(-1.62 - x, 0, 0.12), arriba = liso(y, 0.86, 1.1), rueda = Math.max(0, 1 - ((x + 1.336) / 0.42) ** 2 - ((y - 0.62) / 0.36) ** 2); return Math.min(entreY(y, x), 0.545 + 0.06 * at + 0.05 * arriba - 0.06 * Math.sqrt(rueda)); }, entreY = (y, x) => (x < -1.8 ? mez(0.5, 0.63, liso(y, 0.62, 0.84)) : 0.64);
  for (const s of [-1, 1]) { const n = 34, m = 16, P = [], I = []; for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const x = mez(x0, x1, i / n), y = mez(PISO - 0.02, 1.1, j / m); P.push(x, y, s * ancho(x, y)); } for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j, b = a + m + 1; I.push(a, b, a + 1, a + 1, b, b + 1); } const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setIndex(I); q.computeVertexNormals(); const a = new THREE.Mesh(q, telaL); a.receiveShadow = true; g.add(a);
    o.pon(caja(0.06, 0.02, 0.012, 0.004), 'zinc', -1.75, 0.72, s * 0.575); o.pon(tubo([[-1.77, 0.715, s * 0.57], [-1.76, 0.69, s * 0.55], [-1.74, 0.69, s * 0.55], [-1.73, 0.715, s * 0.57]], 0.003, { k: 7 }), 'cromo'); }
  o.pon(caja(0.03, 0.42, 1.16, 0.01), 'fieltro', x1 + 0.02, 0.86, 0, 0, 0, -0.16);      // respaldo de detrás
  for (const z of [-0.2]) o.pon(caja(0.034, 0.42, 0.006, 0.001), 'negro', x1 + 0.018, 0.86, z, 0, 0, -0.16);
  { const p = forma([[-0.045, -0.03], [-0.045, 0.012], [-0.03, 0.022], [0.03, 0.022], [0.045, 0.012], [0.045, -0.03]]), e = new THREE.ExtrudeGeometry(p, { depth: 1.04, bevelEnabled: false }).translate(0, 0, -0.52); o.pon(e, 'plast', x0 - 0.005, PISO + 0.005, 0); o.pon(caja(0.05, 0.004, 0.94, 0.001), 'aluPul', x0 - 0.005, PISO + 0.0285, 0); o.pon(caja(0.04, 0.03, 0.09, 0.004), 'zinc', x0 - 0.03, PISO + 0.012, 0); }
  // chapa de abajo con el hueco redondo
  if (pozo) { const s = hueco(rect(x1 - x0, 1.12, 0.03), [POZO.x - (x0 + x1) / 2, 0, 0.352]), q = plancha(s, 0.006, 0.001, 40).rotateX(-Math.PI / 2); o.pon(q, 'fieltro', (x0 + x1) / 2, PISO - 0.03, 0); const w = new THREE.Mesh(torno([[0.352, 0.225], [0.352, 0.03], [0.33, 0], [0.0001, 0]], 64), new THREE.MeshStandardMaterial({ color: new THREE.Color(C.color).multiplyScalar(0.6), roughness: 0.5, metalness: 0.1, side: DL })); w.position.set(POZO.x, POZO.y - 0.008, 0); w.receiveShadow = true; g.add(w); for (let i = 0; i < 6; i++) o.pon(caja(0.16, 0.006, 0.012, 0.003), 'pintGris', POZO.x + Math.cos(i * 1.047) * 0.22, POZO.y - 0.006, Math.sin(i * 1.047) * 0.22, 0, -i * 1.047); o.pon(cil(0.006, 0.09), 'zinc', POZO.x, POZO.y + 0.03, 0); }
  // suelo de moqueta: gira por delante, junto al respaldo
  const piso = new THREE.Group(); piso.position.set(x1 - 0.015, PISO - 0.012, 0); { const p = new Obra('suelo'), L = x1 - x0 - 0.06; p.pon(plancha(rect(L, 1.06, 0.02), 0.016, 0.004).rotateX(-Math.PI / 2), 'moqueta', -L / 2, 0, 0); p.pon(tubo([[-L + 0.05, 0.007, -0.05], [-L + 0.035, 0.016, -0.03], [-L + 0.035, 0.016, 0.03], [-L + 0.05, 0.007, 0.05]], 0.006, { k: 8 }), 'plast'); piso.add(p.cierra()); } g.add(piso); g.add(o.cierra());
  void plas; return { g, piso, abre(k) { piso.rotation.z = -k * 0.98; } };
}

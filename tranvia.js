// tranvia.js — tranvía de un solo cuerpo (20 × 2,4 m), hecho por código: para enseñar que quien va por raíles pasa antes (art. 57.1.b del Reglamento General
// de Circulación). Delante = +X, izquierda = −Z, arriba = +Y. Lo llama vehiculos.js (creaBase). Medidas en tipos_extra.js. No es ningún modelo real concreto.
import * as THREE from 'three';
import { taller } from './piezas_util.js?v=b1ab9f6d64';

export function creaTranvia(color) {
  const G = new THREE.Group(); G.name = 'vehiculo:tranvia'; const T = taller(THREE, G), M = 10, V = [], faro = new THREE.MeshStandardMaterial({ color: 0xe8eef2, emissive: 0xfff4d8, emissiveIntensity: 0.05, roughness: 0.2 }), piloto = new THREE.MeshStandardMaterial({ color: 0x5a0c0a, emissive: 0xff2412, emissiveIntensity: 0.05, roughness: 0.3 });
  T.mat('pinta', () => T.std(color, { roughness: 0.32, metalness: 0.15, side: THREE.DoubleSide })); T.mat('claro', () => T.std(0xf1f1ec, { roughness: 0.32, metalness: 0.1, side: THREE.DoubleSide })); T.mat('vidrio', () => T.std(0x0c1217, { roughness: 0.06, metalness: 0.35, side: THREE.DoubleSide }));
  T.mat('gris', () => T.std(0x3b4046, { roughness: 0.6, metalness: 0.4 })); T.mat('negro', () => T.std(0x131416, { roughness: 0.85 })); T.mat('acero', () => T.std(0x9a9ea2, { roughness: 0.35, metalness: 0.8 }));
  // cuerpo: secciones a lo largo de x; en los morros se estrecha y el parabrisas se inclina
  const X = [-9.98, -9.8, -9.3, -8.6, -7.8, -4, 0, 4, 7.8, 8.6, 9.3, 9.8, 9.98], cerca = x => Math.max(0, Math.min(1, (10 - Math.abs(x)) / 2.2)), ancho = x => 1.2 * (0.74 + 0.26 * Math.sin(cerca(x) * Math.PI / 2)), retira = (x, y) => Math.sign(x) * Math.max(0, y - 1.15) * 0.34 * (1 - cerca(x)) ** 1.2;
  const franja = (mat, ys, metido = 0) => { for (const s of [-1, 1]) T.piel(mat, X.map(x => ys.map(([y, k]) => [x - retira(x, y), y, s * (ancho(x) * k - metido)])), null, null, s > 0); for (const x of [X[0], X[X.length - 1]]) for (let i = 0; i < ys.length - 1; i++) { const w = ancho(x), a = ys[i], b = ys[i + 1], q = [[x - retira(x, a[0]), a[0], -w * a[1] + metido], [x - retira(x, a[0]), a[0], w * a[1] - metido], [x - retira(x, b[0]), b[0], w * b[1] - metido], [x - retira(x, b[0]), b[0], -w * b[1] + metido]]; T.cuad(mat, x < 0 ? q : q.reverse()); } };
  franja('negro', [[0.18, 0.93], [0.36, 0.95]]); franja('pinta', [[0.34, 0.97], [0.6, 1], [1.12, 1]]); franja('vidrio', [[1.1, 0.995], [2.42, 0.985]], 0.012); franja('claro', [[2.4, 0.99], [2.75, 0.97], [3.05, 0.86], [3.2, 0.6]]);
  T.piel('claro', X.map(x => [-0.6, 0, 0.6].map(z => [x - retira(x, 3.2), 3.2 + (z ? 0 : 0.06), z * ancho(x)])));
  // montantes, puertas y franja de color sobre las ventanas
  for (const s of [-1, 1]) { for (const x of [-8.1, -6.2, -4.3, -2.0, -0.1, 1.8, 4.2, 6.1, 8.0]) T.caja('claro', x, 1.76, s * 1.187, 0.14, 1.36, 0.03); for (const x of [-7.15, -3.15, 3.0, 7.05]) { T.caja('vidrio', x, 1.4, s * 1.195, 1.36, 2.0, 0.03); for (const d of [-0.7, 0, 0.7]) T.caja('gris', x + d, 1.4, s * 1.205, 0.06, 2.06, 0.03); T.caja('gris', x, 0.4, s * 1.2, 1.46, 0.07, 0.05); } T.caja('pinta', 0, 2.5, s * 1.193, 15.4, 0.12, 0.02); }
  // equipo del techo, fuelles pintados, bogies y ruedas
  T.caja('gris', -4.6, 3.38, 0, 3.4, 0.32, 1.5); T.caja('gris', 4.8, 3.38, 0, 2.6, 0.3, 1.5);
  for (const b of [-5.9, 5.9]) { T.caja('negro', b, 0.42, 0, 2.7, 0.34, 2.0); for (const x of [-0.9, 0.9]) for (const s of [-1, 1]) { const w = new THREE.Group(), t = taller(THREE, w); t.mat('acero', () => T.mats.acero); t.mat('negro', () => T.mats.negro); t.tubo('acero', [0, 0, -0.06], [0, 0, 0.06], 0.32, null, 26); for (let i = 0; i < 5; i++) t.caja('negro', 0.17 * Math.cos(i * 1.2566), 0.17 * Math.sin(i * 1.2566), s * 0.065, 0.07, 0.07, 0.01); t.cierra(w, 'rueda-'); w.position.set(b + x, 0.33, s * 0.7175); G.add(w); V.push(w); } }
  // pantógrafo, hasta el hilo (5,55 m)
  for (const z of [-0.45, 0.45]) { T.tubo('acero', [0.2, 3.3, z], [1.5, 4.35, z * 0.8], 0.03); T.tubo('acero', [1.5, 4.35, z * 0.8], [0.3, 5.45, z * 0.6], 0.025); } T.tubo('acero', [1.5, 4.35, -0.4], [1.5, 4.35, 0.4], 0.025); T.tubo('negro', [0.3, 5.5, -0.8], [0.3, 5.5, 0.8], 0.035);
  // letrero de destino, limpiaparabrisas y luces
  const t = T.lienzo(512, 96, (c, w, h) => { c.fillStyle = '#0a0b0c'; c.fillRect(0, 0, w, h); c.fillStyle = '#ffb21a'; c.font = 'bold 62px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('1  CENTRO', w / 2, h / 2 + 4); }); T.mat('letrero', () => T.std(0x111111, { map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.9 }));
  { const g = new THREE.PlaneGeometry(1.15, 0.24); T.geos.push(g); const q = new THREE.Mesh(g, T.mats.letrero); q.position.set(9.49, 2.62, 0); q.rotation.set(0, Math.PI / 2, 0); G.add(q); } T.tubo('negro', [9.99, 1.16, 0.1], [9.72, 1.95, -0.3], 0.014, null, 6);
  const lampara = (m, x, y, z, r) => { const g = new THREE.CylinderGeometry(r, r, 0.05, 20); g.rotateZ(Math.PI / 2); T.geos.push(g); const q = new THREE.Mesh(g, m); q.position.set(x, y, z); G.add(q); }; for (const z of [-0.62, 0.62]) { lampara(faro, 9.98, 0.82, z, 0.11); lampara(piloto, -9.98, 0.82, z, 0.09); } lampara(faro, 9.56, 2.86, 0, 0.07);
  T.cierra(G, 'tranvia-'); G.traverse(o => { o.userData.sinAbollar = true; });
  const espejos = {};
  return { grupo: G, remolque: null, ojo: new THREE.Vector3(8.4, 2.1, 0), espejos, ponLuces(e = {}) { const al = e.pos || e.cruce || e.carretera; faro.emissiveIntensity = al ? 2.2 : 0.05; piloto.emissiveIntensity = e.freno ? 3 : al ? 0.9 : 0.05; }, ponRuedas(s = 0) { for (const w of V) w.rotation.z = -s / 0.32; }, ponInterior() {}, listo: Promise.resolve(false), modelo: 'Tranvía', clave: 'tranvia' };
}

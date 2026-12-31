// plaza_paris_cosas.js — lo que hay en el jardín de Plaza París y no estaba en ningún otro sitio: el monumento y los juegos.
// El monumento es una APROXIMACIÓN por volúmenes (verde patinado, hueco por dentro, apoyo claro): no es la escultura medida. Los juegos, a ojo por sus manchas de color en la foto aérea.
import * as THREE from 'three';
import { MONUMENTO, JUEGOS } from './plaza_paris_datos.js?v=5b26c4c451';
export function cosasParis() {
  const g = new THREE.Group(), geos = [], mats = []; g.name = 'cosas-paris'; const mat = (color, o) => { const m = new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...o }); mats.push(m); return m; };
  const bronce = mat(0x4f8f7c, { roughness: 0.55, metalness: 0.35, side: THREE.DoubleSide }), bronceO = mat(0x2f5f54, { roughness: 0.7, metalness: 0.3, side: THREE.DoubleSide }), piedra = mat(0xd9d2c4, { roughness: 0.9 }), rojo = mat(0xc4392f), azul = mat(0x2f6fb4), amar = mat(0xe2b33a), acero = mat(0x9aa0a5, { roughness: 0.4, metalness: 0.7 }), madera = mat(0x9a6a44, { roughness: 0.8 });
  const pon = (P, geo, m, x, y, z, ry = 0, rx = 0, rz = 0) => { geos.push(geo); const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = o.receiveShadow = true; o.raycast = () => {}; P.add(o); return o; };
  const caja = (P, a, h, f, m, x, y, z, ry, rx, rz) => pon(P, new THREE.BoxGeometry(a, h, f), m, x, y, z, ry, rx, rz), tubo = (P, r, a, b, m) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), L = d.length(), geo = new THREE.CylinderGeometry(r, r, L, 10); geos.push(geo); const o = new THREE.Mesh(geo, m); o.position.copy(A).addScaledVector(d, 0.5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); o.castShadow = true; o.raycast = () => {}; P.add(o); };
  const sitio = ([x, y], giro = 0) => { const p = new THREE.Group(); p.position.set(x, 0.215, -y); p.rotation.y = giro * Math.PI / 180; g.add(p); return p; };
  { // un manto partido en dos, con el vacío en medio, sobre un apoyo claro
    const P = sitio(MONUMENTO.sitio, 20), [a, f, h] = MONUMENTO.base; caja(P, a, h, f, piedra, 0, h / 2, 0); caja(P, a * 0.7, 0.12, f * 0.7, piedra, 0, h + 0.06, 0);
    const perfil = [[0.62, 0], [0.56, 0.4], [0.5, 0.95], [0.56, 1.5], [0.6, 1.95], [0.42, 2.2], [0.2, 2.3], [0.24, 2.45], [0.27, 2.7], [0.2, 2.95], [0.05, 3.05]].map(q => new THREE.Vector2(...q));
    const manto = new THREE.LatheGeometry(perfil.slice(0, 7), 26, -0.55, 4.6); pon(P, manto, bronce, 0, h + 0.12, 0); const dentro = new THREE.LatheGeometry(perfil.slice(0, 6).map(q => new THREE.Vector2(q.x * 0.86, q.y)), 26, -0.55, 4.6); pon(P, dentro, bronceO, 0, h + 0.12, 0);
    pon(P, new THREE.LatheGeometry(perfil.slice(6), 22), bronce, 0, h + 0.12, 0); }
  for (const j of JUEGOS) { const P = sitio(j.sitio, j.giro);
    if (j.tipo === 'columpio') { for (const s of [-1.7, 1.7]) for (const k of [-0.8, 0.8]) tubo(P, 0.05, [s, 0, k], [s, 2.3, 0], azul); tubo(P, 0.055, [-1.8, 2.3, 0], [1.8, 2.3, 0], rojo); for (const s of [-0.75, 0.75]) { for (const k of [-0.2, 0.2]) tubo(P, 0.012, [s + k, 2.3, 0], [s + k, 0.5, 0.08], acero); caja(P, 0.46, 0.05, 0.2, rojo, s, 0.48, 0.08); } }
    else if (j.tipo === 'tobogan') { for (const x of [-0.5, 0.5]) for (const z of [-0.5, 0.5]) tubo(P, 0.05, [x, 0, z], [x, 2.6, z], azul); caja(P, 1.1, 0.08, 1.1, madera, 0, 1.4, 0); const te = pon(P, new THREE.ConeGeometry(1, 0.7, 4), rojo, 0, 2.95, 0, Math.PI / 4); te.castShadow = true; caja(P, 0.55, 0.06, 2.7, amar, 0, 0.74, 1.62, 0, 0.52); for (const s of [-0.3, 0.3]) caja(P, 0.05, 0.22, 2.7, amar, s, 0.84, 1.62, 0, 0.52); for (let i = 0; i < 5; i++) tubo(P, 0.025, [-0.35, 0.25 + i * 0.28, -0.95 + i * 0.09], [0.35, 0.25 + i * 0.28, -0.95 + i * 0.09], acero); }
    else if (j.tipo === 'barco') { for (const s of [-1, 1]) caja(P, 3.4, 0.7, 0.07, madera, 0, 0.42, s * 0.62); caja(P, 0.07, 0.8, 1.3, madera, -1.7, 0.45, 0); caja(P, 3.3, 0.06, 1.2, rojo, 0, 0.26, 0); tubo(P, 0.05, [0.3, 0.2, 0], [0.3, 2.7, 0], azul); caja(P, 0.05, 0.9, 1.1, amar, 0.36, 2, 0.1); tubo(P, 0.05, [1.7, 0.75, 0], [2.3, 1.1, 0], azul); }
    else if (j.tipo === 'balancin') { caja(P, 0.3, 0.45, 0.3, acero, 0, 0.22, 0); caja(P, 2.8, 0.07, 0.24, amar, 0, 0.5, 0, 0, 0, 0.1); for (const s of [-1.1, 1.1]) tubo(P, 0.02, [s, 0.5 + s * 0.1, -0.2], [s, 0.85 + s * 0.1, -0.2], rojo); }
    else { tubo(P, 0.09, [0, 0, 0], [0, 0.42, 0], acero); caja(P, 0.85, 0.36, 0.26, amar, 0, 0.6, 0); caja(P, 0.24, 0.34, 0.2, rojo, 0.4, 0.84, 0); } }
  g.updateMatrixWorld(true); g.traverse(o => { o.matrixAutoUpdate = false; });
  return { grupo: g, libera() { geos.forEach(x => x.dispose()); mats.forEach(x => x.dispose()); } };
}

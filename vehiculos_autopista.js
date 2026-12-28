// vehiculos_autopista.js — vehículos de servicio de la autopista, hechos sobre los modelos que ya hay:
//   'conservacion'  furgón de conservación: luz ámbar V-2 en el techo y trasera a franjas (la flecha luminosa va aparte, en piezas_autopista.js)
//   'quitanieves'   cabeza tractora con cuchilla delante y tolva de sal detrás, con dos luces V-2
//   'especial'      transporte especial: la misma cabeza con una góndola y una carga de 3,4 m de ancho, con luces en el contorno
// Medidas en tipos_extra.js (típicas aproximadas). Los llama vehiculos.js (creaBase), que pasa su creaVehiculo y sus utensilios de luces.
// Delante = +X, izquierda = −Z, arriba = +Y. Las luces V-2 son lentes y destellos, sin luces de verdad: no obligan a rehacer sombreadores.
import * as THREE from 'three';
import { taller } from './piezas_util.js?v=b40e90f3d2';

const SUYOS = ['quitanieves', 'conservacion', 'especial'];
export const esDeAutopista = tipo => SUYOS.includes(tipo);
const NARANJA = 0xe0630e, GRIS = 0x4a4e52, NEGRO = 0x141517;

// franjas inclinadas rojas y blancas para la trasera
const franjas = (c, w, h) => { c.fillStyle = '#f1f1ec'; c.fillRect(0, 0, w, h); c.fillStyle = '#c4141a'; const p = h * 0.9; for (const s of [-1, 1]) { c.save(); c.beginPath(); c.rect(s < 0 ? 0 : w / 2, 0, w / 2, h); c.clip(); for (let i = -4; i < 14; i++) { const a = w / 2 + s * i * p; c.beginPath(); c.moveTo(a, h); c.lineTo(a + s * p / 2, h); c.lineTo(a + s * (p / 2 - h), 0); c.lineTo(a - s * h, 0); c.fill(); } c.restore(); } };
function materiales(T, color) {
  T.mat('pinta', () => T.std(color, { roughness: 0.42, metalness: 0.1 })); T.mat('gris', () => T.std(GRIS, { roughness: 0.6, metalness: 0.5 })); T.mat('negro', () => T.std(NEGRO, { roughness: 0.85 }));
  T.mat('acero', () => T.std(0x9a9ea2, { roughness: 0.4, metalness: 0.8 })); T.mat('franjas', () => { const t = T.lienzo(1024, 128, franjas); return T.std(0xffffff, { map: t, roughness: 0.4, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.08 }); });
}
// lámparas propias de una trasera: claves de ponLuces
function lamparas(T, padre, L) {
  const M = {}; for (const [k, z, y, x, color] of L) { const m = M[k] ||= new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.05, roughness: 0.3 }), g = new THREE.BoxGeometry(0.03, 0.09, 0.16); T.geos.push(g); const q = new THREE.Mesh(g, m); q.position.set(x, y, z); q.name = 'luz:' + k; padre.add(q); }
  return e => { const al = !!(e.pos || e.cruce || e.carretera || e.nieblaDel || e.nieblaTras); for (const k in M) M[k].emissiveIntensity = k === 'pos' ? (al ? 1 : 0.05) : e[k] ? 3.2 : 0.05; };
}
function marca(o) { o.traverse(x => { x.userData.sinAbollar = true; }); return o; }

export function creaDeAutopista(tipo, color, op, creaVehiculo, { hazRotativo }) {
  const base = creaVehiculo(tipo === 'conservacion' ? 'furgo' : 'camion', color, { ...op, sinNiveles: true }), g = base.grupo, G = new THREE.Group(); g.name = 'vehiculo:' + tipo; G.name = 'equipo'; const T = taller(THREE, G); materiales(T, tipo === 'especial' ? 0xc9a21a : color);
  const rot = [], luces = [], amb = (padre, c) => rot.push(hazRotativo(padre, padre, c, op.rotativo !== false));
  const cola = v => { const lu = base.ponLuces, ru = base.ponRuedas; return { ...v, ponLuces(e = {}) { lu(e); for (const f of luces) f(e); for (const r of rot) { if (e.rotativo !== undefined) r.pon(e.rotativo); r.anima(); } }, ponRuedas(s, d, w) { ru(s, d, w); for (const r of rot) r.anima(); } }; };
  if (tipo === 'conservacion') {
    // puente de luces en el techo y franjas detrás
    T.caja('negro', 0.55, 2.62, 0, 0.3, 0.06, 1.3); for (const z of [-0.5, 0.5]) amb(G, [0.55, 2.65, z]);
    const f = new THREE.PlaneGeometry(1.7, 0.2); T.geos.push(f); const q = new THREE.Mesh(f, T.mats.franjas); q.position.set(-2.735, 0.72, 0); q.rotation.y = -Math.PI / 2; G.add(q);
    T.cierra(G, 'equipo-'); g.add(marca(G)); return cola({ ...base, tipo, modelo: 'Vehículo de conservación' });
  }
  if (tipo === 'quitanieves') {
    // la cabeza se corre 5 cm atrás: el centro del conjunto cuenta la cuchilla
    const grupo = new THREE.Group(); grupo.name = 'vehiculo:quitanieves'; g.name = 'cabeza'; g.position.x = -0.05; grupo.add(g, G);
    // tolva de sal: artesa de lados inclinados, con lona, y el esparcidor detrás
    const x0 = -3.55, x1 = 0.05, P = [[1.2, 0.5], [1.95, 1.22], [2.75, 1.22]];
    for (const s of [-1, 1]) for (let i = 0; i < 2; i++) { const [ya, za] = P[i], [yb, zb] = P[i + 1], Q = [[x0, ya, s * za], [x1, ya, s * za], [x1, yb, s * zb], [x0, yb, s * zb]]; T.cuad('pinta', s > 0 ? Q : Q.reverse()); for (let x = x0 + 0.1; x < x1; x += 0.85) T.tubo('pinta', [x, ya, s * (za + 0.02)], [x, yb, s * (zb + 0.02)], 0.04, null, 6); }
    for (const [x, q] of [[x0, 1], [x1, -1]]) { const F = [[x, 1.2, -0.5], [x, 1.2, 0.5], [x, 1.95, 1.22], [x, 2.75, 1.22], [x, 2.75, -1.22], [x, 1.95, -1.22]]; for (let i = 1; i < 5; i++) { const t = [F[0], F[i], F[i + 1], F[i + 1]]; T.cuad('pinta', q > 0 ? t : t.reverse()); } }
    T.caja('negro', (x0 + x1) / 2, 2.8, 0, x1 - x0 + 0.06, 0.12, 2.5); T.caja('gris', (x0 + x1) / 2, 1.06, 0, x1 - x0 + 0.1, 0.22, 0.9);
    T.tubo('gris', [-3.75, 1.15, 0], [-3.75, 0.6, 0], 0.17, null, 12, 0.1); T.tubo('acero', [-3.75, 0.55, 0], [-3.75, 0.5, 0], 0.34, null, 20); T.caja('negro', -3.6, 0.72, 0, 0.1, 0.16, 2.3);
    const f = new THREE.PlaneGeometry(2.4, 0.3); T.geos.push(f); const q = new THREE.Mesh(f, T.mats.franjas); q.position.set(-3.66, 1.02, 0); q.rotation.y = -Math.PI / 2; G.add(q);
    luces.push(lamparas(T, G, [['pos', -1.05, 0.74, -3.66, 0xb00c0c], ['pos', 1.05, 0.74, -3.66, 0xb00c0c], ['freno', -0.86, 0.74, -3.66, 0xff2a12], ['freno', 0.86, 0.74, -3.66, 0xff2a12], ['intIzq', -0.68, 0.74, -3.66, 0xff9d00], ['intDer', 0.68, 0.74, -3.66, 0xff9d00]]));
    // cuchilla: chapa curva de 3,1 m, girada para echar la nieve a la derecha, con su filo y sus brazos
    const C = new THREE.Group(), Tc = taller(THREE, C); C.position.set(3.35, 0, 0); C.rotation.y = -0.3; materiales(Tc, 0xf08a12); Tc.mats.pinta.side = THREE.DoubleSide;
    const filas = []; for (let i = 0; i <= 10; i++) { const w = i / 10, a = -0.5 + w * 2.1; filas.push([-1.5, -1.0, -0.5, 0, 0.5, 1.0, 1.5].map(z => { const k = 1 + 0.12 * (1.5 - z) / 3; return [0.42 - 0.5 * Math.cos(a), 0.12 + (0.5 + 0.52 * Math.sin(a) + 0.02) * k * 0.98, z]; })); } Tc.piel('pinta', filas);
    Tc.caja('negro', 0.0, 0.1, 0, 0.05, 0.2, 3.0); for (const z of [-1.2, -0.4, 0.4, 1.2]) Tc.caja('gris', -0.12, 0.55, z, 0.08, 0.75, 0.06); Tc.caja('gris', -0.16, 0.5, 0, 0.1, 0.14, 2.6);
    for (const z of [-1.46, 1.46]) Tc.tubo('franja' in Tc.mats ? 'franja' : 'negro', [0.05, 0.9, z], [0.05, 1.75, z], 0.02, null, 8);      // varillas para ver dónde acaba
    Tc.cierra(C, 'cuchilla-'); G.add(C); for (const z of [-0.5, 0.5]) T.tubo('gris', [2.7, 0.6, z], [3.25, 0.5, z], 0.06, null, 8);
    const alto = new THREE.Group(); alto.position.set(1.3, 3.83, 0); G.add(alto); { const g2 = new THREE.BoxGeometry(0.24, 0.05, 1.7); T.geos.push(g2); const p = new THREE.Mesh(g2, T.mats.negro); alto.add(p); } for (const z of [-0.72, 0.72]) amb(alto, [0, 0.03, z]);
    T.cierra(G, 'equipo-'); marca(G); if (base.remolque) base.remolque.visible = false;
    const v = cola({ ...base, grupo, remolque: null, tipo, ojo: base.ojo.clone().add(new THREE.Vector3(-0.05, 0, 0)), modelo: 'Quitanieves', clave: 'quitanieves' }); let cu = null; if (base.cuadro) v.cuadro = () => (cu ||= { ...base.cuadro(), en: g }); v.ponConductor = base.ponConductor; v.lejosConductor = base.lejosConductor; return v;
  }
  // transporte especial: el semirremolque de siempre se esconde y en su grupo va la góndola con la carga
  const R = base.remolque; R.name = 'remolque:especial'; const tapa = () => { for (const o of R.children) if (o !== G) o.visible = false; }; tapa(); Promise.resolve(base.listo).then(() => { tapa(); setTimeout(tapa, 0); }); R.add(G);
  T.caja('pinta', 5.5, 1.36, 0, 2.6, 0.24, 2.5); T.caja('pinta', 4.15, 1.1, 0, 0.3, 0.76, 2.5); T.caja('pinta', -1.4, 0.82, 0, 10.9, 0.24, 2.55); T.caja('negro', -4.4, 0.6, 0, 4.4, 0.2, 0.9);
  const ruedas = []; for (const x of [-2.9, -4.15, -5.4]) for (const s of [-1, 1]) { const r = new THREE.Group(), Tr = taller(THREE, r); Tr.mat('goma', () => Tr.std(0x15161a, { roughness: 0.9 })); Tr.mat('llanta', () => Tr.std(0xa6aaad, { roughness: 0.4, metalness: 0.7 })); Tr.tubo('goma', [0, 0, -0.28], [0, 0, 0.28], 0.39, null, 26); Tr.tubo('llanta', [0, 0, s * 0.2], [0, 0, s * 0.3], 0.22, null, 18); for (let i = 0; i < 6; i++) Tr.caja('goma', 0.13 * Math.cos(i * 1.0472), 0.13 * Math.sin(i * 1.0472), s * 0.302, 0.05, 0.05, 0.01); Tr.cierra(r); r.position.set(x, 0.39, s * 0.98); G.add(r); ruedas.push(r); }
  // carga: un depósito de acero de 3,4 m de ancho sobre cunas
  T.mat('carga', () => T.std(0xdfe3e6, { roughness: 0.38, metalness: 0.35 })); T.mat('banda', () => T.std(0x2b6cb0, { roughness: 0.4, metalness: 0.2 }));
  const y = 2.74, r = 1.7; T.tubo('carga', [-6.2, y, 0], [3.2, y, 0], r, null, 48); for (const [a, b, r2] of [[3.2, 3.62, 1.05], [-6.2, -6.62, 1.05]]) T.tubo('carga', [a, y, 0], [b, y, 0], r, null, 48, r2); T.tubo('banda', [-0.9, y, 0], [-0.4, y, 0], r + 0.005, null, 48); T.tubo('acero', [-5, y + r - 0.1, 0], [-5, y + r + 0.22, 0], 0.32, null, 20);
  for (const x of [-4.8, 1.6]) { T.caja('gris', x, 1.0, 0, 0.35, 0.4, 2.5); for (const s of [-1, 1]) T.caja('gris', x, 1.35, s * 1.05, 0.35, 0.7, 0.3); }
  for (const s of [-1, 1]) for (const x of [3.3, -6.55]) { const f = new THREE.PlaneGeometry(0.42, 0.42); T.geos.push(f); const q = new THREE.Mesh(f, T.mats.franjas); T.mats.franjas.side = THREE.DoubleSide; q.position.set(x, 1.55, s * 1.49); q.rotation.y = x > 0 ? Math.PI / 2 : -Math.PI / 2; G.add(q); T.tubo('gris', [x, 1.3, s * 1.2], [x, 1.3, s * 1.62], 0.03, null, 8); amb(G, [x, 1.78, s * 1.62]); }
  luces.push(lamparas(T, G, [['pos', -1.15, 0.86, -6.87, 0xb00c0c], ['pos', 1.15, 0.86, -6.87, 0xb00c0c], ['freno', -0.95, 0.86, -6.87, 0xff2a12], ['freno', 0.95, 0.86, -6.87, 0xff2a12], ['intIzq', -0.75, 0.86, -6.87, 0xff9d00], ['intDer', 0.75, 0.86, -6.87, 0xff9d00]]));
  T.cierra(G, 'equipo-'); marca(G); const v = cola({ ...base, tipo, modelo: 'Transporte especial' }), ru = v.ponRuedas; v.ponRuedas = (s = 0, d, w) => { ru(s, d, w); for (const q of ruedas) q.rotation.z = -s / 0.39; }; return v;
}

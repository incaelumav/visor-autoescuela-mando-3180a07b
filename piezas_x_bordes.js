// piezas_x_bordes.js — lo que se ve en escenas_x_bordes.js y no estaba en las demás piezas. Lo llama piezas_nuevas.js. No importa three: se le pasa.
//   contencion / via.bordes   las vallas que se deforman, los muros, el atenuador, la isleta y la zanja: los dibuja barreras_dibujo.js (cómo se piden, en la cabecera de barreras.js)
//   isleta: { u, der }   señal R-401a e hito en la punta de una isleta (via.bordes 'bordillo')
//   carteles: [{ u, der, txt, sub }]   letrero en el suelo, delante de cada carril de la explanada
import { dibujaContencion } from './barreras_dibujo.js?v=c841c89929';
import { taller } from './piezas_util.js?v=c841c89929';
const de = (esc, v, k) => (v && v[k] !== undefined ? v[k] : esc && esc[k]);
const lista = (sim, esc, v) => (sim.tras && sim.tras.contencion ? sim.tras.contencion.lista : de(esc, v, 'contencion')) || [], bordes = g => (g.bordes || []);
export const hay = (sim, esc, v) => !!(lista(sim, esc, v).length || bordes(sim.g).length || (sim.tras && sim.tras.contencion));
export function monta(sim, esc, v, THREE, grupo, VEH, cuando) {
  const g = sim.g, D = dibujaContencion(sim, de(esc, v, 'contencion') || [], bordes(g), THREE, grupo), T = taller(THREE, grupo); void VEH; void cuando;
  for (const P of bordes(g)) if (P.tipo === 'losa') {
    const c = [[P.u0, P.der0], [P.u1, P.der0], [P.u1, P.der1], [P.u0, P.der1]].map(([u, d]) => { const p = g.xy(u, -d); return [p[0], 0.03, -p[1]]; }), m = T.mat('pista', () => T.std(0x8d8f92, { map: T.textura('./texturas/asphalt_04_diff_1k.jpg'), roughness: 0.95 })); void m;
    c.reverse(); T.cuad('pista', c, [[0, (P.der1 - P.der0) / 5], [(P.u1 - P.u0) / 5, (P.der1 - P.der0) / 5], [(P.u1 - P.u0) / 5, 0], [0, 0]]);
    T.mat('raya', () => T.std(0xe9e7df, { roughness: 0.8 })); for (const [d, a = 0.12] of P.rayas || []) T.cuad('raya', [[P.u0, d + a / 2], [P.u1, d + a / 2], [P.u1, d - a / 2], [P.u0, d - a / 2]].map(([u, d]) => { const p = g.xy(u, -d); return [p[0], 0.036, -p[1]]; }));
  }
  // la señal de la isleta: paso obligatorio por la derecha, con su hito debajo
  { const q = de(esc, v, 'isleta'); if (q) { const p = g.xy(q.u, -q.der), al = 0.14; T.placa(grupo, { x: p[0], z: -p[1], y: al, giro: p[2] - Math.PI / 2, placas: [{ tipo: 'R-401a', bajo: 1.05 }] }); T.mat('hito', () => T.std(0x1c1d20, { roughness: 0.6 })); T.mat('hitoB', () => T.std(0xf2f2ee, { roughness: 0.5 })); T.tubo('hito', [p[0] + 0.55, al, -p[1]], [p[0] + 0.55, al + 0.75, -p[1]], 0.09); T.tubo('hitoB', [p[0] + 0.55, al + 0.5, -p[1]], [p[0] + 0.55, al + 0.62, -p[1]], 0.093); } }
  T.cierra(grupo, 'bordes-');
  for (const q of de(esc, v, 'carteles') || []) {
    const an = q.an ?? 6.4, al = q.al ?? 3.4, tx = T.lienzo(1024, Math.round(1024 * al / an), (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = '#ffffff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `700 ${Math.round(h * 0.5)}px "Segoe UI", sans-serif`; c.fillText(q.txt, w / 2, h * (q.sub ? 0.34 : 0.5), w * 0.96); if (q.sub) { c.font = `600 ${Math.round(h * 0.26)}px "Segoe UI", sans-serif`; c.fillText(q.sub, w / 2, h * 0.78, w * 0.96); } });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(an, al), new THREE.MeshStandardMaterial({ map: tx, transparent: true, roughness: 0.85, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, depthWrite: false })), p = g.xy(q.u, -q.der); m.position.set(p[0], 0.042, -p[1]); m.rotation.order = 'YXZ'; m.rotation.set(-Math.PI / 2, p[2] + (q.giro ?? -90) * Math.PI / 180, 0); m.renderOrder = 3; m.receiveShadow = true; m.raycast = () => {}; m.name = 'letrero'; grupo.add(m); T.geos.push(m.geometry); T.texs.push(m.material);
  }
  return { ponTiempo(t) { D.ponTiempo(t); }, sobre(t, q) { D.sobre(t, q); }, libera() { D.libera(); T.libera(); } };
}

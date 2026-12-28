// piezas_n_luces.js — lo que se ve en «Semáforos y tranvías» y no estaba en las demás piezas. Lo llama piezas_nuevas.js. No importa three: se le pasa.
//   esc.semCruce (o variante.semCruce): [{ tipo, brazo, a, b, … }]   semáforos de semaforos_piezas.js en un cruce: a = metros al centro por ese brazo, b = a la
//                                       izquierda de quien sale (los que llegan van por b > 0); miran a quien llega; con fondo: true, al revés (el que se repite al otro lado del cruce)
//   esc.parque: { brazo, a, puerta: b }                               parque de bomberos al fondo de ese brazo, con la cochera de «puerta» abierta
import { taller } from './piezas_util.js?v=78182037bd';
import { creaSemaforos } from './semaforos_piezas.js?v=78182037bd';
const DE = q => [Math.round(Math.cos(q * Math.PI / 2)), Math.round(Math.sin(q * Math.PI / 2))];
const lista = (esc, v) => (v && v.semCruce) || esc.semCruce || [];
//   esc.barrido: { de: id }                                    en una vía: pinta en el suelo todo lo que ocupa ese vehículo al pasar (no solo sus ruedas)
export const hay = (sim, esc, v) => sim.g.tipo === 'tramo' && esc.barrido ? true : sim.g.tipo === 'cruce' && (!!lista(esc, v).length || !!esc.parque);
export function monta(sim, esc, v, THREE, grupo, VEH, cuando) {
  const L = [], S = lista(esc, v).map(s => { const u = DE(s.brazo); return { ...s, x: u[0] * s.a - u[1] * s.b, y: u[1] * s.a + u[0] * s.b, hacia: s.fondo ? [-u[0], -u[1]] : u }; });
  if (S.length) L.push(creaSemaforos(THREE, grupo, S));
  if (esc.barrido && sim.g.xy) L.push(barrido(THREE, grupo, sim, esc.barrido));
  if (esc.parque) L.push(parque(THREE, grupo, esc.parque));
  return { ponTiempo(t) { for (const x of L) x.ponTiempo(t); }, libera() { for (const x of L) x.libera(); } };
}
// Para cada metro de vía, lo más a la izquierda y lo más a la derecha que llega la caja del vehículo mientras pasa. Cuerpo entero y rígido (20 m): los de verdad van
// articulados y sobresalen algo menos. Se recorre toda la zona aunque en esta versión se pare antes.
export function zonaBarrida(g, der, L, W, u0, u1) {
  const n = Math.round((u1 - u0) / 0.5), lo = new Array(n + 1).fill(1e9), hi = new Array(n + 1).fill(-1e9), E = Array.from({ length: n + 1 }, (_, i) => { const u = u0 + i * 0.5, p = g.xy(u, 0), q = g.xy(u, 1), l = Math.hypot(q[0] - p[0], q[1] - p[1]); return { p, n: [(q[0] - p[0]) / l, (q[1] - p[1]) / l] }; });
  for (let u = u0 - L; u <= u1 + L; u += 0.5) { const c = g.xy(u, -der), d = g.xy(u + 0.1, -der), h = Math.atan2(d[1] - c[1], d[0] - c[0]);
    for (let k = -L / 2; k <= L / 2 + 0.01; k += 0.5) for (const s of [-1, 1]) { const m = 1 - 0.2 * Math.max(0, (Math.abs(k) - L / 2 + 2) / 2), x = c[0] + Math.cos(h) * k - Math.sin(h) * s * W / 2 * m, y = c[1] + Math.sin(h) * k + Math.cos(h) * s * W / 2 * m;
      const i0 = Math.round((u + k - u0) / 0.5); for (let i = Math.max(0, i0 - 6); i <= Math.min(n, i0 + 6); i++) { const e = E[i], dx = x - e.p[0], dy = y - e.p[1]; if (Math.abs(dx * e.n[1] - dy * e.n[0]) > 0.35) continue; const l = dx * e.n[0] + dy * e.n[1]; lo[i] = Math.min(lo[i], l); hi[i] = Math.max(hi[i], l); } } }
  return { n, u0, lo, hi };      // en metros a la izquierda del eje
}
function barrido(THREE, padre, sim, q) {
  const a = sim.actores.find(x => x.d.id === q.de), g = sim.g, G = new THREE.Group(); G.name = 'barrido'; padre.add(G); const T = taller(THREE, G), Z = zonaBarrida(g, a.D[0], a.T.L, a.T.W, q.u0 ?? -45, q.u1 ?? 50);
  T.mat('zona', () => T.std(0xffa31a, { transparent: true, opacity: 0.3, roughness: 0.9, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -8 })); T.mat('borde', () => T.std(0xffa31a, { emissive: 0xffa31a, emissiveIntensity: 0.25, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -9, polygonOffsetUnits: -9 }));
  const P = (i, l) => { const p = g.xy(Z.u0 + i * 0.5, l); return [p[0], 0.045, -p[1]]; };
  for (let i = 0; i < Z.n; i++) { T.cuad('zona', [P(i, Z.hi[i]), P(i, Z.lo[i]), P(i + 1, Z.lo[i + 1]), P(i + 1, Z.hi[i + 1])]); for (const [k, s] of [['lo', -1], ['hi', 1]]) T.cuad('borde', s > 0 ? [P(i, Z[k][i] + 0.08), P(i, Z[k][i]), P(i + 1, Z[k][i + 1]), P(i + 1, Z[k][i + 1] + 0.08)] : [P(i, Z[k][i]), P(i, Z[k][i] - 0.08), P(i + 1, Z[k][i + 1] - 0.08), P(i + 1, Z[k][i + 1])]); }
  T.cierra(G, 'barrido-'); return { ponTiempo() {}, libera() { T.libera(); G.removeFromParent(); } };
}
// Parque de bomberos: nave de 17 × 13 m con dos cocheras; la de «puerta» está abierta y el vehículo sale de dentro. Hecho por código, no es ninguno real.
function parque(THREE, padre, p) {
  const G = new THREE.Group(); G.name = 'parque-bomberos'; padre.add(G); const T = taller(THREE, G), H = 6.6, F = 13, m = 8.4, hP = 4.5, u = DE(p.brazo), otra = p.puerta > 0 ? p.puerta - 6 : p.puerta + 6;
  T.mat('muro', () => T.std(0xd9d2c4, { roughness: 0.9 })); T.mat('zocalo', () => T.std(0x8f3129, { roughness: 0.8 })); T.mat('techo', () => T.std(0x55585c, { roughness: 0.9 })); T.mat('puerta', () => T.std(0xb3201b, { roughness: 0.45 })); T.mat('vidrio', () => T.std(0x16202a, { roughness: 0.1, metalness: 0.4 })); T.mat('suelo', () => T.std(0x77787a, { roughness: 0.85 })); T.mat('dentro', () => T.std(0x9a968c, { roughness: 1 }));
  // marco propio: x hacia dentro del parque, z = b (a la izquierda de quien sale por el brazo)
  G.position.set(u[0] * p.a, 0, -u[1] * p.a); G.rotation.y = p.brazo * Math.PI / 2;
  const caja = (k, x0, x1, y0, y1, b0, b1) => T.caja(k, (x0 + x1) / 2, (y0 + y1) / 2, -(b0 + b1) / 2, x1 - x0, y1 - y0, b1 - b0);
  const [q0, q1] = [p.puerta, otra].sort((a, b) => a - b), an = 2.15;
  caja('muro', 0, 0.35, 0, H, -m, q0 - an); caja('muro', 0, 0.35, 0, H, q0 + an, q1 - an); caja('muro', 0, 0.35, 0, H, q1 + an, m); caja('muro', 0, 0.35, hP, H, q0 - an, q0 + an); caja('muro', 0, 0.35, hP, H, q1 - an, q1 + an);
  caja('muro', 0.35, F, 0, H, -m, -m + 0.3); caja('muro', 0.35, F, 0, H, m - 0.3, m); caja('dentro', F - 0.3, F, 0, H, -m, m); caja('techo', -0.25, F + 0.2, H, H + 0.35, -m - 0.2, m + 0.2); caja('suelo', 0, F, 0.0, 0.05, -m, m);
  for (const [a, b] of [[-m, q0 - an], [q0 + an, q1 - an], [q1 + an, m]]) if (b - a > 0.1) caja('zocalo', -0.04, 0, 0, 0.9, a, b);
  caja('puerta', 0.1, 0.18, 0, hP, otra - an, otra + an); for (let i = 1; i < 5; i++) caja('zocalo', 0.08, 0.1, hP * i / 5 - 0.02, hP * i / 5 + 0.02, otra - an, otra + an); for (const d of [-1.35, -0.45, 0.45, 1.35]) caja('vidrio', 0.07, 0.1, hP * 0.62, hP * 0.76, otra + d - 0.35, otra + d + 0.35);
  caja('puerta', 0.35, 2.6, hP - 0.02, hP + 0.06, p.puerta - an, p.puerta + an);      // la hoja abierta, recogida bajo el techo
  const t = T.lienzo(1024, 128, (c, w, h) => { c.fillStyle = '#b3201b'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.font = 'bold 92px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('BOMBEROS', w / 2, h / 2 + 5); });
  T.mat('letrero', () => T.std(0xffffff, { map: t, roughness: 0.5 })); const y0 = hP + 0.55, y1 = y0 + 1.1; T.cuad('letrero', [[-0.03, y0, -4.4], [-0.03, y0, 4.4], [-0.03, y1, 4.4], [-0.03, y1, -4.4]]);
  T.cierra(G, 'parque-');
  return { ponTiempo() {}, libera() { T.libera(); G.removeFromParent(); } };
}

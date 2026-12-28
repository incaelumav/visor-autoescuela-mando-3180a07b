// piezas_n_dosruedas.js — lo que se ve en «Bicis y motos: segunda mirada» y no estaba en las demás piezas. Lo llama piezas_nuevas.js. No importa three: se le pasa.
// La vía ciclista de dos sentidos (cruce.biciDoble: brazo): pavimento rojo por la acera, borde blanco, línea central a trazos y un dibujo de bici con flecha en cada sentido.
import { taller } from './piezas_util.js?v=1956771b19';
export const hay = (sim, esc, v) => !!(sim.g && sim.g.biciDoble != null);      // true si esta escena usa alguna pieza de aquí
export function monta(sim, esc, v, THREE, grupo, VEH, cuando) {
  const g = sim.g, q = g.biciDoble, G = new THREE.Group(); G.name = 'bici-doble'; grupo.add(G); const T = taller(THREE, G), a0 = g.aPaso[q] + 0.5, a1 = a0 + 3, am = (a0 + a1) / 2, LARGO = 110;
  const c = Math.round(Math.cos(q * Math.PI / 2)), s = Math.round(Math.sin(q * Math.PI / 2)), P = (a, b, d) => { const x = a * c - b * s, y = a * s + b * c; return [x, (g.altura(x, y) > 0.05 ? 0.152 : 0) + d, -y]; };
  const capa = n => ({ polygonOffset: true, polygonOffsetFactor: -n, polygonOffsetUnits: -n });
  T.mat('rojo', () => { const t = T.lienzo(256, 256, (x, w) => { let z = 9; const az = () => (z = (z * 16807) % 2147483647) / 2147483647; x.fillStyle = '#98473a'; x.fillRect(0, 0, w, w); for (let i = 0; i < 5000; i++) { x.fillStyle = az() < 0.5 ? 'rgba(200,120,100,.16)' : 'rgba(70,28,22,.16)'; x.fillRect(az() * w, az() * w, 1.6, 1.6); } }); if (t) t.wrapS = t.wrapT = THREE.RepeatWrapping; return T.std(t ? 0xffffff : 0x98473a, { map: t, roughness: 0.95, ...capa(3) }); });
  T.mat('blanca', () => T.std(0xe6e6e0, { roughness: 0.75, ...capa(5) })); T.mat('rampa', () => T.std(0x98473a, { roughness: 0.95 }));
  const losa = (k, x0, b0, x1, b1, d) => { const F = [[x0, b0], [x1, b0], [x1, b1], [x0, b1]].map(p => P(p[0], p[1], d)); const u = [F[1][0] - F[0][0], F[1][2] - F[0][2]], w = [F[2][0] - F[0][0], F[2][2] - F[0][2]], R = u[1] * w[0] - u[0] * w[1] < 0 ? F.reverse() : F; T.cuad(k, R, R.map(p => [p[0] / 2, p[2] / 2])); };
  const cal = g.hw[(q + 1) % 4], borde = cal + 0.62;      // donde empieza la acera
  for (const z of [-1, 1]) {
    losa('rojo', a0, z * borde, a1, z * LARGO, 0.008); for (const x of [a0 + 0.06, a1 - 0.06]) losa('blanca', x - 0.05, z * borde, x + 0.05, z * LARGO, 0.012);
    for (let b = borde + 1; b < LARGO; b += 3) losa('blanca', am - 0.05, z * b, am + 0.05, z * (b + 1.5), 0.012);
    // el bordillo rebajado: una rampa corta de la calzada a la acera
    { const u = z * (cal - 0.02), w = z * (borde + 0.02), e = (a, b, y) => { const x = P(a, b, 0); return [x[0], y, x[2]]; }; let R = [e(a0, u, 0.012), e(a1, u, 0.012), e(a1, w, 0.161), e(a0, w, 0.161)]; const m = [R[1][0] - R[0][0], R[1][2] - R[0][2]], n = [R[2][0] - R[0][0], R[2][2] - R[0][2]]; if (m[1] * n[0] - m[0] * n[1] < 0) R = R.reverse(); T.cuad('rampa', R); }
  }
  // cada sentido, por su derecha: por fuera (a mayor) hacia b positivo; por dentro hacia b negativo
  T.mat('bici', () => { const t = T.lienzo(256, 512, (x, w, h) => { x.clearRect(0, 0, w, h); x.strokeStyle = x.fillStyle = '#e8e8e2'; x.lineWidth = 13; x.lineCap = x.lineJoin = 'round'; x.beginPath(); x.moveTo(128, 14); x.lineTo(62, 92); x.lineTo(104, 92); x.lineTo(104, 190); x.lineTo(152, 190); x.lineTo(152, 92); x.lineTo(194, 92); x.closePath(); x.fill();
      const V = L => { x.beginPath(); L.forEach((p, i) => (i ? x.lineTo(...p) : x.moveTo(...p))); x.stroke(); }, A = (a, b, r) => { x.beginPath(); x.arc(a, b, r, 0, 7); x.stroke(); }; A(62, 420, 44); A(194, 420, 44); V([[62, 420], [106, 340], [172, 340], [194, 420]]); V([[106, 340], [128, 420], [172, 340]]); V([[62, 420], [128, 420]]); V([[92, 312], [120, 312]]); V([[172, 340], [166, 300], [194, 294]]); });
    return T.std(0xffffff, { map: t, transparent: true, depthWrite: false, visible: !!t, roughness: 0.75, ...capa(6) }); });
  for (const [a, z] of [[am + 0.75, 1], [am - 0.75, -1]]) for (const b of [-58, -34, -14, 13, 33, 57]) { const r = -z * 0.45, F = [[a - r, b - z * 0.9], [a + r, b - z * 0.9], [a + r, b + z * 0.9], [a - r, b + z * 0.9]].map(p => P(p[0], p[1], 0.014)); const u = [F[1][0] - F[0][0], F[1][2] - F[0][2]], w = [F[2][0] - F[0][0], F[2][2] - F[0][2]], U = [[0, 0], [1, 0], [1, 1], [0, 1]]; if (u[1] * w[0] - u[0] * w[1] < 0) { F.reverse(); U.reverse(); } T.cuad('bici', F, U); }
  T.cierra(G, 'bici-doble-'); return { ponTiempo(t) {}, libera() { T.libera(); G.removeFromParent(); } };
}

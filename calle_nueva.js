// calle_nueva.js — dibuja las calles que se abren con corte_suelo.js (raquetas, diagonales): asfalto, bordillo a los dos lados y líneas. No importa three: se le pasa.
//   montaCalles(THREE, grupo, g) → { libera() }     lee g.corte.calles: [{ pts, ancho, eje: [largo, hueco] (raya discontinua en medio) | 'continua', borde: false (sin raya blanca junto al bordillo), hasta: s de la línea del borde }]
import { taller } from './piezas_util.js?v=eaf0de44ca';
import { recorta, hondoEn } from './corte_suelo.js?v=eaf0de44ca';
function materiales(THREE, T) {
  const capa = n => ({ polygonOffset: true, polygonOffsetFactor: -n, polygonOffsetUnits: -n });
  T.mat('firmeNuevo', () => { const t = T.lienzo(512, 512, (x, w) => { x.fillStyle = '#33373b'; x.fillRect(0, 0, w, w); let z = 7; const az = () => (z = (z * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 26000; i++) { const v = 40 + az() * 42 | 0; x.fillStyle = `rgba(${v - 4},${v},${v + 5},.45)`; x.fillRect(az() * w, az() * w, 1.6, 1.6); } }); if (t) t.wrapS = t.wrapT = THREE.RepeatWrapping; return T.std(t ? 0xffffff : 0x33373b, { map: t, roughness: 0.93, side: THREE.DoubleSide }); });
  T.mat('rayaNueva', () => T.std(0xe2e2dc, { roughness: 0.75, side: THREE.DoubleSide, ...capa(4) })); T.mat('bordilloNuevo', () => T.std(0xa9a69e, { roughness: 0.9, side: THREE.DoubleSide }));
}
export function montaCalles(THREE, grupo, g) {
  const T = taller(THREE, grupo); materiales(THREE, T);
  const W = (p, h) => [p[0], h, -p[1]], uv = p => [p[0] / 4, p[1] / 4], llano = (m, Q, h) => { let s = 0; Q.forEach((a, i) => { const b = Q[(i + 1) % Q.length]; s += a[0] * b[1] - b[0] * a[1]; }); const R = s < 0 ? [...Q].reverse() : Q; T.cuad(m, R.map(p => W(p, h)), R.map(uv)); };
  for (const k of g.corte.calles) {
    const F = [k.pts[0]]; for (let i = 1; i < k.pts.length; i++) { const a = k.pts[i - 1], b = k.pts[i], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1)); for (let j = 1; j <= n; j++) F.push([a[0] + (b[0] - a[0]) * j / n, a[1] + (b[1] - a[1]) * j / n]); }
    const n = F.length, N = F.map((p, i) => { const a = F[Math.max(0, i - 1)], b = F[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; }), en = (i, d) => [F[i][0] + N[i][0] * d, F[i][1] + N[i][1] * d], h = k.ancho / 2; let s = 0;
    for (let i = 0; i < n - 1; i++) {
      { const P = recorta([en(i, -h), en(i + 1, -h), en(i + 1, h), en(i, h)], k.topes); for (let j = 1; j < P.length - 1; j++) llano('firmeNuevo', [P[0], P[j], P[j + 1], P[j + 1]], 0.004); }
      for (const d of [-1, 1]) {      // el bordillo, solo donde al otro lado hay acera
        const f = [en(i, d * (h + 0.3)), en(i + 1, d * (h + 0.3))]; if (f.some(p => g.altura(p[0], p[1]) < 0.1)) continue;
        const a = en(i, d * h), b = en(i + 1, d * h), a1 = en(i, d * (h + 0.16)), b1 = en(i + 1, d * (h + 0.16)); T.cuad('bordilloNuevo', [W(a, 0), W(b, 0), W(b, 0.155), W(a, 0.155)]); llano('bordilloNuevo', [a, b, b1, a1], 0.156);
        if (k.borde !== false) llano('rayaNueva', [en(i, d * (h - 0.35)), en(i + 1, d * (h - 0.35)), en(i + 1, d * (h - 0.23)), en(i, d * (h - 0.23))], 0.012);
      }
      if (k.eje && s >= (k.ejeDesde || 0) && (k.eje === 'continua' || (s % (k.eje[0] + k.eje[1])) < k.eje[0])) llano('rayaNueva', [en(i, -0.07), en(i + 1, -0.07), en(i + 1, 0.07), en(i, 0.07)], 0.012);
      s += Math.hypot(F[i + 1][0] - F[i][0], F[i + 1][1] - F[i][1]);
    }
  }
  T.cierra(grupo, 'calle-nueva-');
  return { ponTiempo() {}, libera() { T.libera?.(); } };
}
// El túnel de corte.tunel: calzada que baja, muros con su pretil, bocas y, dentro, techo con luces. Un carril por sentido.
export function montaTunel(THREE, grupo, U) {
  const T = taller(THREE, grupo), m = U.medio, b = U.fin || 150, tapa = 0.9; materiales(THREE, T);
  T.mat('muroT', () => { const t = T.lienzo(256, 256, (x, w) => { x.fillStyle = '#a7a49c'; x.fillRect(0, 0, w, w); let z = 11; const az = () => (z = (z * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 3000; i++) { const v = 140 + az() * 50 | 0; x.fillStyle = `rgba(${v},${v - 2},${v - 8},.35)`; x.fillRect(az() * w, az() * w, 2, 2); } x.fillStyle = 'rgba(60,58,52,.5)'; x.fillRect(0, 0, 3, w); }); if (t) t.wrapS = t.wrapT = THREE.RepeatWrapping; return T.std(t ? 0xffffff : 0xa7a49c, { map: t, roughness: 0.92, side: THREE.DoubleSide }); });
  T.mat('techoT', () => T.std(0x55565a, { roughness: 1, side: THREE.DoubleSide })); T.mat('luzT', () => T.std(0xfff1d0, { emissive: 0xfff1d0, emissiveIntensity: 2.2, side: THREE.DoubleSide })); T.mat('pared', () => T.std(0x77756e, { emissive: 0xd9c9a0, emissiveIntensity: 0.13, roughness: 0.6, side: THREE.DoubleSide })); T.mat('firmeT', () => T.std(0x3a3c3f, { emissive: 0x3a352a, emissiveIntensity: 0.5, roughness: 0.95, side: THREE.DoubleSide }));
  const P = (x, y, h) => [x, h, -y], cu = (mat, a, c, d, e, uv) => T.cuad(mat, [a, c, d, e], uv), H = x => hondoEn(U, x);
  for (let x = -b; x < b - 0.01; x += 2.5) {
    const z = x + 2.5, dentro = Math.abs(x + 1.25) < U.boca, h0 = H(x), h1 = H(z), q = (y0, y1, sube, mat, uv) => cu(mat, P(x, y0, h0 + sube), P(z, y0, h1 + sube), P(z, y1, h1 + sube), P(x, y1, h0 + sube), uv);
    q(-m, m, 0.004, dentro ? 'firmeT' : 'firmeNuevo', [[x / 4, -m / 4], [z / 4, -m / 4], [z / 4, m / 4], [x / 4, m / 4]]); q(-0.07, 0.07, 0.014, 'rayaNueva'); if (Math.abs(x + 1.25) < U.rampa - 6) for (const y of [-1, 1]) q(y * (m - 0.42) - 0.06, y * (m - 0.42) + 0.06, 0.014, 'rayaNueva');
    if (Math.min(h0, h1) > -0.02) { if ((x + b) % 7.5 < 2.5) for (const y of [-1, 1]) q(y * m - 0.06, y * m + 0.06, 0.02, 'rayaNueva'); continue; }
    for (const y of [-m, m]) {
      const s = Math.sign(y), pre = dentro ? -tapa : 0.85, alto = h => (dentro ? -tapa : pre * Math.min(1, -h / 0.6));
      cu(dentro ? 'pared' : 'muroT', P(x, y, h0), P(z, y, h1), P(z, y, alto(h1)), P(x, y, alto(h0)), [[x / 5, h0 / 5], [z / 5, h1 / 5], [z / 5, 0.17], [x / 5, 0.17]]);
      if (!dentro) { const o = y + s * 0.3; cu('muroT', P(x, o, 0), P(z, o, 0), P(z, o, alto(h1)), P(x, o, alto(h0)), [[x / 5, 0], [z / 5, 0], [z / 5, 0.17], [x / 5, 0.17]]); cu('bordilloNuevo', P(x, y, alto(h0)), P(z, y, alto(h1)), P(z, o, alto(h1)), P(x, o, alto(h0))); }
    }
    if (dentro) { cu('techoT', P(x, -m, -tapa), P(z, -m, -tapa), P(z, m, -tapa), P(x, m, -tapa)); if (Math.round((x + b) / 2.5) % 2) for (const y of [-2.2, 2.2]) cu('luzT', P(x + 0.4, y - 0.14, -tapa - 0.05), P(x + 2.1, y - 0.14, -tapa - 0.05), P(x + 2.1, y + 0.14, -tapa - 0.05), P(x + 0.4, y + 0.14, -tapa - 0.05)); }
  }
  for (const s of [-1, 1]) {      // la boca: el canto del tablero por el que pasa el anillo, con su pretil
    const x = s * U.boca; T.caja('muroT', x - s * 0.15, 0, 0, 0.32, 1.8, 2 * m + 0.7);
    T.caja('muroT', x - s * 0.15, -U.hondo / 2, m + 0.2, 0.34, U.hondo, 0.4); T.caja('muroT', x - s * 0.15, -U.hondo / 2, -m - 0.2, 0.34, U.hondo, 0.4);
  }
  T.cierra(grupo, 'tunel-');
  return { ponTiempo() {}, libera() { T.libera(); } };
}

// enlace_puente.js — dibuja las calzadas sueltas de via.cintas (cintas.js) asfaltadas: ramales con su terraplén y el puente que cruza por encima. Lo llama piezas_x_vias.js.
//   via.cintas: [{ p, ini, fin, ancho: 5,
//      eje: 'c' | 'd'            línea central continua o discontinua (dos sentidos)          lineas: false      sin líneas de borde
//      puente: [e0, e1]          entre esos «der» no hay terraplén: tablero con pretiles, y pilas en «pilas: [der, …]»
//      bocas: [[u, der, radio]]  donde se junta con otra calzada: ni línea de borde ni barrera
//      valla: [1]                solo a la derecha (1) o a la izquierda (-1)
//      rayas: [[d, der0, der1], …]  línea discontinua a «d» metros a la derecha del centro
//      ceda: true | 'ini'        dientes de ceda el paso al acabar (o al empezar)           solo: true      no la dibuja (la hierba y el asfalto los pone otra pieza)
//   }]   Medidas orientativas, elegidas para que se vea bien. El terraplén baja con 1,5 de fondo por 1 de alto.
import { taller } from './piezas_util.js?v=33785af5b4';
// Carril de entrada o de salida del sentido − (los del sentido + los pone via.aceleracion y via.deceleracion). a: donde se separa del todo el ramal; b: donde el carril llega a su
// ancho; c: donde acaba la cuña (a → b → c se alejan de la nariz). Devuelve lo que hay que añadir a la vía.
export function carrilMenos(a, b, c, borde = 9.5, w = 3.5) {
  const u0 = Math.min(a, b), u1 = Math.max(a, b), k = Math.abs(c - b), s = Math.sign(c - b), f = x => borde + w * Math.max(0, Math.min(1, 1 - (x - b) / (c - b)));
  return { ensancha: { s: -1, u0: s < 0 ? u0 : u0, u1, cuna: k, ancho: w }, sinLineas: [Math.min(a, c), Math.max(a, c), borde - 0.3, borde + 0.3], marcas: [
    { k: 'linea', lat: borde, u0: Math.min(a, c), u1: Math.max(a, c), an: 0.3, tr: [1, 1], de: 'carrilMenos' }, { k: 'linea', lat: borde + w, u0, u1, an: 0.2 }, { k: 'linea', lat: x => f(x), u0: Math.min(b, c), u1: Math.max(b, c), an: 0.2 }] };
}
const TAL = 1.5, HONDO = -0.75;
//   esc.discos: [{ en: [u, der], r, z }]     isla redonda de hierba con bordillo (el centro de una glorieta en alto)
export function montaDiscos(sim, L, THREE, raiz) {
  const g = sim.g, G = new THREE.Group(); G.name = 'discos'; raiz.add(G); const T = taller(THREE, G); T.mat('hierba', () => T.std(0xb4e070, { map: T.textura('texturas/grass_ground_diff_512.jpg', 1), roughness: 1 })); T.mat('bordillo', () => T.std(0xb0aea6, { roughness: 0.9 }));
  for (const q of L) { const c = g.xy(q.en[0], -q.en[1]), F = [], n = 56, H = [[0, 0.75], [0.35, 0.7], [0.7, 0.45], [0.975, 0.15]], B = [[0.975, 0.16], [1, 0.16], [1, -0.05]], fila = (S, i) => S.map(([k, y]) => [c[0] + Math.cos(-i / n * 2 * Math.PI) * q.r * k, q.z + y, -c[1] + Math.sin(-i / n * 2 * Math.PI) * q.r * k]); const A = [], D = []; for (let i = 0; i <= n; i++) { A.push(fila(H, i)); D.push(fila(B, i)); } T.piel('hierba', A, (i, j, p) => [p[0] / 3, p[2] / 3]); T.piel('bordillo', D); }
  T.cierra(G, 'disco-'); return { ponTiempo() {}, libera() { T.libera(); } };
}
export function montaEnlace(sim, q0, THREE, raiz) {
  const g = sim.g, G = new THREE.Group(); G.name = 'enlace'; raiz.add(G); const T = taller(THREE, G), capa = n => ({ polygonOffset: true, polygonOffsetFactor: -n, polygonOffsetUnits: -n });
  T.mat('asfalto', () => T.std(0x86909a, { map: T.textura('texturas/asphalt_04_diff_1k.jpg', 1), roughness: 0.95, ...capa(2) })); T.mat('hierba', () => T.std(0xb4e070, { map: T.textura('texturas/grass_ground_diff_512.jpg', 1), roughness: 1, side: THREE.DoubleSide }));
  T.mat('hormigon', () => T.std(0xa9a7a0, { roughness: 0.92, side: THREE.DoubleSide })); T.mat('blanca', () => T.std(0xe8e8e2, { roughness: 0.6, side: THREE.DoubleSide, ...capa(5) })); T.mat('metal', () => T.std(0x9a9fa3, { roughness: 0.5, metalness: 0.6 }));
  const en = (u, e, y) => { const p = g.xy(u, -e); return [p[0], y, -p[1]]; };
  for (const C of g.cintas.L) {
    const q = C.q, n = C.S.length, paso = 2, I = []; if (q.solo || q.tierra) continue; for (let i = 0; i < n - 1; i += paso) I.push(i); I.push(n - 1);
    const F = I.map(i => { const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1), l = Math.hypot(C.U[b] - C.U[a], C.E[b] - C.E[a]) || 1, nx = -(C.E[b] - C.E[a]) / l, ne = (C.U[b] - C.U[a]) / l; return { i, u: C.U[i], e: C.E[i], z: C.Z[i], s: C.S[i], nx, ne, pte: !!q.puente && C.E[i] > q.puente[0] && C.E[i] < q.puente[1] }; });      // (nx, ne): hacia la derecha de quien la recorre
    const P = (f, d, y) => en(f.u + f.nx * d, f.e + f.ne * d, f.z + y), h = C.w / 2, uv = (i, j, p) => [p[0] / 5, p[2] / 5], boca = (f, d) => (q.bocas || []).some(([u, e, r]) => Math.hypot(f.u + f.nx * d - u, f.e + f.ne * d - e) < r);
    const tiras = (mat, D, y, cond, y2) => { let R = []; const cierra = () => { if (R.length > 1) T.piel(mat, R.map(f => D.map((d, k) => P(f, d, Array.isArray(y) ? y[k] : y))), uv); R = []; }; F.forEach(f => { if (cond && !cond(f)) return cierra(); R.push(f); }); cierra(); };
    tiras('asfalto', [-h - 0.6, -h / 2, 0, h / 2, h + 0.6], 0.03);
    if (q.lineas !== false) for (const s of [-1, 1]) tiras('blanca', [s * h - 0.09, s * h + 0.09], 0.042, f => !boca(f, s * h) && f.s > (q.desde ?? 0) && f.s < (q.hasta ?? 1e9));
    for (const [d, e0, e1] of q.rayas || []) tiras('blanca', [d - 0.07, d + 0.07], 0.042, f => f.e > e0 && f.e < e1 && f.s % 5 < 2.4);      // rayas a lo largo, a «d» metros del centro
    if (q.eje) tiras('blanca', [-0.06, 0.06], 0.042, f => !boca(f, 0) && (q.eje === 'c' || f.s % 9 < 3.6));
    // terraplén: a cada lado, del borde al suelo
    const seg = []; let R = []; for (const f of F) { if (f.pte || f.z < 0.12) { if (R.length > 1) seg.push(R); R = []; } else R.push(f); } if (R.length > 1) seg.push(R);
    for (const S of seg) {
      for (const s of [-1, 1]) T.piel('hierba', S.map(f => { const c = f.z - HONDO, o = [[s * (h + 0.55), 0], [s * (h + 1.3), -0.06], [s * (h + 1.3 + c * TAL), -c]]; return o.map(([d, y]) => P(f, d, y)); }), (i, j, p) => [p[0] / 3, (p[2] + p[1]) / 3]);
      for (const f of [S[0], S.at(-1)]) if (F[F.indexOf(f) + (f === S[0] ? -1 : 1)]?.pte) { const c = f.z - HONDO, A = [P(f, -h - 1.3 - c * TAL, -c), P(f, -h - 0.6, 0.02), P(f, h + 0.6, 0.02), P(f, h + 1.3 + c * TAL, -c)]; T.cuad('hormigon', A); }      // estribo
    }
    // barrera en lo alto del terraplén
    for (const s of q.valla || [-1, 1]) for (let k = 1; k < F.length; k++) { const a = F[k - 1], b = F[k]; if (a.pte || b.pte || Math.min(a.z, b.z) < 1.4 || boca(a, s * h) || boca(b, s * h)) continue; const A = P(a, s * (h + 0.85), 0.66), B = P(b, s * (h + 0.85), 0.66), l = Math.hypot(B[0] - A[0], B[2] - A[2]); T.caja('metal', (A[0] + B[0]) / 2, (A[1] + B[1]) / 2, (A[2] + B[2]) / 2, l + 0.04, 0.3, 0.06, null, [0, Math.atan2(-(B[2] - A[2]), B[0] - A[0]), Math.atan2(B[1] - A[1], l)]); if (k % 2) T.caja('metal', A[0], A[1] - 0.3, A[2], 0.1, 0.8, 0.1); }
    // tablero
    const D = F.filter(f => f.pte); if (D.length > 1) {
      const m = h + 1.0, sec = [[-m, 0.02], [-m, -1.25], [m, -1.25], [m, 0.02]]; T.piel('hormigon', D.map(f => sec.map(([d, y]) => P(f, d, y))));
      for (const s of [-1, 1]) T.piel('hormigon', D.map(f => [[s * (h + 0.6), 0.02], [s * (h + 0.62), 0.95], [s * (h + 0.95), 0.95], [s * m, 0.02]].map(([d, y]) => P(f, d, y))));
      for (const e of q.pilas || []) { const f = D.reduce((x, y) => (Math.abs(y.e - e) < Math.abs(x.e - e) ? y : x)); for (const d of [-h * 0.55, h * 0.55]) { const a = P(f, d, -1.2); T.tubo('hormigon', [a[0], -0.4, a[2]], a, 0.45, null, 20); } }
    }
    if (q.ceda) { const f = q.ceda === 'ini' ? F[1] : F.at(-2), s = q.ceda === 'ini' ? -1 : 1, tx = f.ne * s, te = -f.nx * s; for (let d = -h + 0.3; d < h - 0.5; d += 0.85) { const V = (x, y) => en(f.u + f.nx * d + f.nx * x + tx * y, f.e + f.ne * d + f.ne * x + te * y, f.z + 0.045); T.cuad('blanca', [V(0, 0), V(0.6, 0), V(0.3, -0.7), V(0.3, -0.7)]); } }
  }
  T.cierra(G, 'enlace-'); G.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); return { ponTiempo() {}, libera() { T.libera(); } };
}

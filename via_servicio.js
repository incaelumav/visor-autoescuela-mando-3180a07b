// via_servicio.js — lo que separa la autovía de su vía de servicio, y otras franjas de hierba sobre el asfalto. Lo llama piezas_x_vias.js. No importa three: se le pasa.
//   esc.separador: { d0, d1, u0, u1, valla: true, cortes: [[u0, u1], …] }     franja de hierba con bordillo entre esos «der» (metros a la derecha del eje). Se abre sola por donde
//        pasan los carriles y ramales de la vía (via.aceleracion, via.deceleracion). La vía de servicio es asfalto de más: via.ensancha.
//   esc.isletas:   [[[u, der], …], …]     polígonos convexos de hierba con bordillo ({ p: […], alto: 0.9 }: de hormigón)
// servicio(op) → { ensancha, marcas }: la vía de servicio pegada por la derecha, de doble sentido (doble: true) o de sentido único.
import { taller } from './piezas_util.js?v=73e5cbaac9';
import { creaSenales } from './senales.js?v=73e5cbaac9';
export const SER = { d0: 12.3, d1: 19.2, izq: 19.9, der: 26.9, medio: 23.4, mas: 25.15, menos: 21.65, una: 24.4 };      // «mas»: el carril de quien va como la autovía; «menos»: el del otro sentido; «una»: el centro si solo hay uno
export function servicio({ doble, cortes = [], cortesD = [], extra = [], mas = [] } = {}) {      // cortes y cortesD: dónde se interrumpen la línea izquierda y la derecha
  const M = [...mas], S = SER, trozos = (cortes, x, lat) => { let T = [[-420, 420]]; for (const [p, q] of cortes) T = T.flatMap(([m, n]) => (q <= m || p >= n ? [[m, n]] : [...(p > m ? [[m, p]] : []), ...(q < n ? [[q, n]] : [])])); for (const [m, n] of T) M.push({ k: 'linea', lat, u0: m, u1: n, an: 0.15, ...x }); };
  trozos(cortes, {}, doble ? -S.izq : -(S.una - 2)); trozos(cortesD, {}, -S.der);
  if (doble) M.push({ k: 'linea', lat: -S.medio, u0: -420, u1: 420, an: 0.1, tr: [2, 5.5] });
  return { ensancha: [{ s: 1, u0: -900, u1: 900, cuna: 20, ancho: 15.7, fijo: true }, ...extra], marcas: M };
}
// flecha pintada en el suelo, mirando a cualquier lado (grados a la derecha del sentido +), para via.marcas
export const flechaSuelo = (u, der, grados = 0, L = 4) => { const c = Math.cos(grados * Math.PI / 180), s = Math.sin(grados * Math.PI / 180), P = (x, y) => [u + x * c - y * s, -(der + x * s + y * c)]; return [{ k: 'poli', col: 'b', pts: [P(-L / 2, -0.09), P(L * 0.12, -0.09), P(L * 0.12, 0.09), P(-L / 2, 0.09)] }, { k: 'poli', col: 'b', pts: [P(L * 0.12, -0.42), P(L / 2, 0), P(L * 0.12, 0.42)] }]; };
//   esc.postes: [{ en: [u, der], mira: grados, tipos: ['R-101', …] }]     señal en un poste en cualquier sitio; mira = hacia dónde va quien la tiene que leer (0 = sentido +, 90 = a la derecha)
export function montaPostes(sim, L, THREE, raiz) {
  const g = sim.g, S = creaSenales(THREE, { clase: 'convencional', px: 512, aniso: 8 }); for (const q of L) { const p = g.xy(q.en[0], -q.en[1]), h = p[2] - (q.mira || 0) * Math.PI / 180; S.pon({ x: p[0], z: -p[1], y: q.alto || 0, hacia: [-Math.cos(h), -Math.sin(h)], placas: q.tipos.map(x => { const [tipo, texto] = x.split(':'); return { tipo, texto }; }) }); }
  const G = new THREE.Group(); G.name = 'postes'; raiz.add(G); S.cierra(G); return { ponTiempo() {}, libera() { G.traverse(o => { if (o.isMesh) { o.geometry.dispose(); if (o.material.map) o.material.map.dispose(); o.material.dispose(); } }); G.removeFromParent(); } };
}
export function montaSeparador(sim, q, THREE, raiz) {
  const g = sim.g, G = new THREE.Group(); G.name = 'separador'; raiz.add(G); const T = taller(THREE, G), H = 0.13, f = c => (THREE.Color ? new THREE.Color(c) : c);
  T.mat('hierba', () => { const t = T.textura('texturas/grass_ground_diff_512.jpg', 1); return T.std(0xb4e070, { map: t, roughness: 1 }); }); T.mat('bordillo', () => T.std(0xb0aea6, { roughness: 0.9 })); T.mat('metal', () => T.std(0x9a9fa3, { roughness: 0.5, metalness: 0.6 }));
  const en = (u, d, y) => { const p = g.xy(u, -d); return [p[0], y, -p[1]]; }, abre = g.extras.flatMap(e => e.partes || [e]);
  // lo que queda libre de [d0, d1] en la estación u: a la izquierda y a la derecha de lo que la cruza
  const libre = u => {
    if ((q.cortes || []).some(([a, b]) => u > a && u < b)) return [null, null]; let a = q.d0, iz = q.d1, de = q.d0, cruza = false, lejos = false;
    for (const e of abre) {
      const c = g.derExtra(e, u), an = g.anchoExtra(e, u), ram = e.tipo === 'acel' ? u < e.u0 && u > e.u0 - e.ramal : e.tipo === 'decel' ? u > e.u1 && u < e.u1 + e.ramal : false; if (e.tipo === 'acel' ? u <= e.u0 - e.ramal : e.tipo === 'decel' && u >= e.u1 + e.ramal) lejos = true;
      if (ram) { cruza = true; iz = Math.min(iz, c - e.w / 2 - 0.8); de = Math.max(de, c + e.w / 2 + 1.1); } else if (an > 0) { a = Math.max(a, g.lat0 + g.N * g.w + an + 1.5); de = Math.max(de, a); }
    }
    return cruza ? [iz - a > 0.5 ? [a, iz] : null, q.d1 - de > 0.5 ? [de, q.d1] : null] : lejos ? [q.d1 - a > 0.5 ? [a, q.d1] : null, null] : [null, q.d1 - a > 0.5 ? [a, q.d1] : null];
  };
  const U0 = q.u0 ?? -340, U1 = q.u1 ?? 340, paso = 3;
  for (const k of [0, 1]) {
    let F = []; const cierra = () => {
      if (F.length > 2) {
        const N = F.map(([u, a, b], i) => { const e = Math.min(1, Math.min(i, F.length - 1 - i) / 1.5), m = (a + b) / 2; return [u, m + (a - m) * (0.12 + 0.88 * Math.sqrt(e)), m + (b - m) * (0.12 + 0.88 * Math.sqrt(e))]; });      // punta redondeada
        const fila = h => N.map(([u, a, b]) => h.map(([l, s, y]) => en(u, l ? b - s : a + s, y))), uv = (i, j, p) => [p[0] / 3, p[2] / 3];
        T.piel('hierba', fila([[0, 0.15, H], [1, 0.15, H]]), uv); T.piel('bordillo', fila([[0, 0, 0], [0, 0, H], [0, 0.16, H + 0.004]]), uv); T.piel('bordillo', fila([[1, 0.16, H + 0.004], [1, 0, H], [1, 0, 0]]), uv);
        if (q.valla !== false) { const V = N.filter(([, a, b]) => b - a > 2.6); for (let i = 1; i < V.length; i++) { const [u0, a0, b0] = V[i - 1], [u1, a1, b1] = V[i], m0 = k ? b0 - 1.1 : a0 + 1.1, m1 = k ? b1 - 1.1 : a1 + 1.1; if (u1 - u0 > paso + 0.1) continue; const p = en(u0, m0, 0), r = en(u1, m1, 0), l = Math.hypot(r[0] - p[0], r[2] - p[2]), gi = Math.atan2(-(r[2] - p[2]), r[0] - p[0]); T.caja('metal', (p[0] + r[0]) / 2, 0.68, (p[2] + r[2]) / 2, l + 0.05, 0.3, 0.06, null, [0, gi, 0]); if (i % 2) T.caja('metal', p[0], 0.42, p[2], 0.1, 0.8, 0.12, null, [0, gi, 0]); } }
      } F = [];
    };
    for (let u = U0; u <= U1; u += paso) { const r = libre(u)[k]; if (r) F.push([u, r[0], r[1]]); else cierra(); } cierra();
  }
  T.cierra(G, 'separador-'); return { ponTiempo() {}, libera() { T.libera(); } };
}
export function montaIsletas(sim, L, THREE, raiz) {
  const g = sim.g, G = new THREE.Group(); G.name = 'isletas-verdes'; raiz.add(G); const T = taller(THREE, G), en = ([u, d], y) => { const p = g.xy(u, -d); return [p[0], y, -p[1]]; };
  T.mat('hierba', () => T.std(0xb4e070, { map: T.textura('texturas/grass_ground_diff_512.jpg', 1), roughness: 1 })); T.mat('bordillo', () => T.std(0xb0aea6, { roughness: 0.9, side: THREE.DoubleSide }));
  T.mat('hormigon', () => T.std(0xc9c5ba, { roughness: 0.9, side: THREE.DoubleSide, emissive: 0xffe6bd, emissiveIntensity: 0.05 }));
  for (const X of L) {
    const P = X.p || X, H = X.alto ?? 0.13, piso = X.p ? 'hormigon' : 'hierba', canto = X.p ? 'hormigon' : 'bordillo';
    const c = [P.reduce((m, p) => m + p[0], 0) / P.length, P.reduce((m, p) => m + p[1], 0) / P.length], n = P.length;
    P.forEach((p, i) => { const r = P[(i + 1) % n], a = en(c, H), b = en(p, H), d = en(r, H), cara = (b[2] - a[2]) * (d[0] - a[0]) - (b[0] - a[0]) * (d[2] - a[2]) > 0, uv = x => [x[0] / 3, x[2] / 3], Q = cara ? [a, b, d, d] : [a, d, b, b]; T.cuad(piso, Q, Q.map(uv)); const R = [en(p, 0), en(r, 0), en(r, H), en(p, H)]; T.cuad(canto, R); });
  }
  T.cierra(G, 'isleta-'); return { ponTiempo() {}, libera() { T.libera(); } };
}

// taller_coche.js — el coche del taller: coge un modelo de los del visor (vehiculos.js) y le corta de la chapa el capó y el portón para que se abran, con su canto, su forro
// de dentro y sus bisagras. Las ruedas se quitan y se ponen. No cambia nada de los modelos: las mallas cortadas son copias.
import * as THREE from 'three';
import { Obra, V3, lim, mez, suave, tubo, caja, cil, aro, torno, tornillo, plancha, rect, hueco, forma, mat, conGrano } from './taller_base.js?v=20f5df1032';
const DL = THREE.DoubleSide;
export const entre = (t, x) => { if (x <= t[0][0]) return t[0][1]; for (let i = 1; i < t.length; i++) if (x <= t[i][0]) { const [a, b] = [t[i - 1], t[i]]; return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); } return t[t.length - 1][1]; };      // tabla de puntos → valor
const inv = t => t.map(q => [q[0], q[1]]);
// Por dónde se corta cada modelo. Cada función vale menos de 0 dentro de la pieza (x hacia delante, y alto, z a la derecha; metros).
//   capo.f: los bordes;  capo.eje: [x, y] de las bisagras;  capo.abre: grados;  mats: qué mallas se cortan (las demás se quedan)
export const CORTES = {
  qashqai: {
    capo: { f: [(x, y, z) => entre([[0.9, 1.13], [0.985, 1.104], [1.115, 1.037], [1.264, 0.97], [1.58, 0.907], [1.75, 0.86], [1.95, 0.81], [2.2, 0.805]], x) - y, (x, y, z) => 1.17 - 0.42 * z * z - x], y0: 0.76, eje: [1.02, 1.06], abre: 52, tira: true, mats: /pintura/, forro: { x0: 1.12, x1: 2.0, w: 0.7 } },
    porton: { f: [(x, y, z) => Math.abs(z) - entre([[0.68, 0.5], [0.72, 0.585], [0.8, 0.632], [1.02, 0.642], [1.16, 0.636], [1.2, 0.625], [1.36, 0.6], [1.5, 0.52]], y), (x, y, z) => 0.69 - y, (x, y, z) => x - entre([[0.69, -1.88], [1.1, -1.86], [1.2, -1.8], [1.33, -1.66], [1.35, -1.42], [1.6, -1.42]], y)], y0: 0.6, eje: [-1.45, 1.48], abre: 82, mats: /./, islas: true },
    vacia: { f: [(x, y, z) => Math.abs(z) - entre([[1.0, 0.7], [1.55, 0.66], [1.67, 0.62], [1.73, 0.5], [2, 0.5]], x), (x, y, z) => 1.0 - x, (x, y, z) => x - 1.9, (x, y, z) => 0.2 - y], mats: /mate|brillo|metal|tal/ },
    vaciaM: { f: [(x, y, z) => Math.abs(z) - entre([[-2.1, 0.61], [-1.65, 0.63], [-1.5, 0.66]], x), (x, y, z) => x + 1.0, (x, y, z) => -1.97 - x, (x, y, z) => 0.26 - y, (x, y, z) => y - entre([[-2, 1.02], [-1.6, 1.1], [-1.2, 1.14], [-1, 1.14]], x)], mats: /mate|brillo|metal|tal/ },
  },
  bmw_e90: { capo: { f: [(x, y, z) => Math.abs(z) - entre([[0.8, 0.735], [1.3, 0.725], [1.6, 0.68], [1.82, 0.6], [2.02, 0.545]], x), (x, y, z) => 0.965 - 0.32 * z * z - x, (x, y, z) => x - 2.0 + 0.16 * z * z], y0: 0.62, eje: [0.86, 0.9], abre: 46, mats: /pintura|metal|tal/, forro: { x0: 0.98, x1: 1.94, w: 0.62 } },
    porton: { f: [(x, y, z) => Math.abs(z) - entre([[0.5, 0.42], [0.62, 0.42], [0.78, 0.5], [0.95, 0.63], [1.1, 0.63]], y), (x, y, z) => 0.6 - y, (x, y, z) => x + 1.5 + 0.12 * z * z], y0: 0.5, eje: [-1.5, 0.98], abre: 74, mats: /pintura|metal|tal/ } },
  tesla3: { capo: { f: [(x, y, z) => Math.abs(z) - entre([[1.0, 0.72], [1.35, 0.7], [1.62, 0.62], [1.8, 0.5], [2.05, 0.42]], x), (x, y, z) => 1.215 - 0.36 * z * z - x, (x, y, z) => x - 2.03 + 0.4 * z * z], y0: 0.62, eje: [1.1, 0.9], abre: 55, mats: /pintura|metal/, forro: { x0: 1.24, x1: 1.95, w: 0.55 } } },
};
// ---------- Cortar una malla ----------
const lee = (g, M) => {      // → { p, n, u } por vértice suelto, en el sistema del coche
  const q = g.index ? g.toNonIndexed() : g, P = q.attributes.position, N = q.attributes.normal, U = q.attributes.uv, C = q.attributes.color, nm = new THREE.Matrix3().getNormalMatrix(M), v = V3(), l = [];
  for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(M); const a = [v.x, v.y, v.z]; if (N) v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); else v.set(0, 1, 0); a.push(v.x, v.y, v.z, U ? U.getX(i) : 0, U ? U.getY(i) : 0); if (C) a.push(C.getX(i), C.getY(i), C.getZ(i)); l.push(a); }
  return { l, color: !!C };
};
const geo = (l, color) => { const g = new THREE.BufferGeometry(), n = l.length, P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2), C = color && new Float32Array(n * 3); l.forEach((a, i) => { P.set(a.slice(0, 3), i * 3); N.set(a.slice(3, 6), i * 3); U.set(a.slice(6, 8), i * 2); if (C) C.set(a.slice(8, 11), i * 3); }); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); if (C) g.setAttribute('color', new THREE.BufferAttribute(C, 3)); return g; };
const mezcla = (a, b, k) => a.map((x, i) => x + (b[i] - x) * k);
// f: lista de funciones → [dentro, fuera, borde: pares de puntos del corte]
export function corta(L, f, y0 = -9) {
  const D = [], F = [], B = [];
  const parte = (t, i) => {      // t: polígono convexo; i: qué función toca
    if (i === f.length) { for (let k = 2; k < t.length; k++) D.push(t[0], t[k - 1], t[k]); return; }
    const v = t.map(q => f[i](q[0], q[1], q[2])), de = [], fu = []; if (v.every(x => x <= 0)) return parte(t, i + 1);
    if (v.every(x => x > 0)) { for (let k = 2; k < t.length; k++) F.push(t[0], t[k - 1], t[k]); return; }
    const c = []; for (let k = 0; k < t.length; k++) { const a = t[k], b = t[(k + 1) % t.length], va = v[k], vb = v[(k + 1) % t.length]; (va <= 0 ? de : fu).push(a); if ((va <= 0) !== (vb <= 0)) { const m = mezcla(a, b, va / (va - vb)); de.push(m); fu.push(m); c.push(m); } }
    for (let k = 2; k < fu.length; k++) F.push(fu[0], fu[k - 1], fu[k]); if (c.length === 2) B.push([c[0], c[1]]); if (de.length > 2) parte(de, i + 1);
  };
  const largo = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  const trocea = (a, b, c, n) => {      // cerca del borde los triángulos grandes se parten, para que el corte siga la curva
    if (n > 0) { const m = [largo(a, b), largo(b, c), largo(c, a)], k = m.indexOf(Math.max(...m)); if (m[k] > 0.03) { const v = [a, b, c].map(q => Math.max(...f.map(g => g(q[0], q[1], q[2])))); if (!(Math.min(...v) > m[k] * 1.5) && !(Math.max(...v) < -m[k] * 1.5)) { const p = [a, b, c], q = mezcla(p[k], p[(k + 1) % 3], 0.5); trocea(p[k], q, p[(k + 2) % 3], n - 1); trocea(q, p[(k + 1) % 3], p[(k + 2) % 3], n - 1); return; } } }
    parte([a, b, c], 0);
  };
  for (let i = 0; i < L.length; i += 3) { const a = L[i], b = L[i + 1], c = L[i + 2]; if (Math.max(a[1], b[1], c[1]) < y0) F.push(a, b, c); else trocea(a, b, c, 9); }
  return [D, F, B];
}
// Modelos con las chapas sueltas: cada trozo se va entero con la pieza si más de la mitad cae dentro
function porIslas(L, f) {
  const n = L.length, id = new Int32Array(n), mp = new Map(), pa = [], raiz = x => { while (pa[x] !== x) x = pa[x] = pa[pa[x]]; return x; };
  for (let i = 0; i < n; i++) { const a = L[i], k = Math.round(a[0] * 5000) + ',' + Math.round(a[1] * 5000) + ',' + Math.round(a[2] * 5000); let j = mp.get(k); if (j == null) { j = pa.length; pa.push(j); mp.set(k, j); } id[i] = j; }
  for (let i = 0; i < n; i += 3) { const a = raiz(id[i]); pa[raiz(id[i + 1])] = a; pa[raiz(id[i + 2])] = raiz(a); }
  const S = {}; for (let i = 0; i < n; i++) { const a = raiz(id[i]), s = S[a] || (S[a] = [0, 0]); s[1]++; if (f.every(g => g(L[i][0], L[i][1], L[i][2]) < 0.012)) s[0]++; }
  const D = [], F = [], cuenta = new Map(); for (let i = 0; i < n; i += 3) { const s = S[raiz(id[i])], q = s[0] > s[1] * 0.5 ? D : F; q.push(L[i], L[i + 1], L[i + 2]); if (q === D) for (let k = 0; k < 3; k++) { const a = L[i + k], b = L[i + (k + 1) % 3], x = id[i + k], y = id[i + (k + 1) % 3], c = x < y ? x + ',' + y : y + ',' + x; cuenta.has(c) ? cuenta.set(c, null) : cuenta.set(c, [a, b]); } }
  return [D, F, [...cuenta.values()].filter(Boolean)];
}
// trocitos sueltos que caen dentro del corte sin ser de la pieza: vuelven al coche
function sinRestos(D, F) {
  const n = D.length, pa = [], id = [], mp = new Map(), raiz = x => { while (pa[x] !== x) x = pa[x] = pa[pa[x]]; return x; };
  for (let i = 0; i < n; i++) { const a = D[i], k = Math.round(a[0] * 3000) + ',' + Math.round(a[1] * 3000) + ',' + Math.round(a[2] * 3000); let j = mp.get(k); if (j == null) { j = pa.length; pa.push(j); mp.set(k, j); } id.push(j); }
  for (let i = 0; i < n; i += 3) { const a = raiz(id[i]); pa[raiz(id[i + 1])] = a; pa[raiz(id[i + 2])] = raiz(a); }
  const S = {}, A = V3(), B = V3(); for (let i = 0; i < n; i += 3) { const [a, b, c] = [D[i], D[i + 1], D[i + 2]]; A.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).cross(B.set(c[0] - a[0], c[1] - a[1], c[2] - a[2])); const k = raiz(id[i]); S[k] = (S[k] || 0) + A.length() / 2; }
  const max = Math.max(...Object.values(S)), q = []; for (let i = 0; i < n; i += 3) (S[raiz(id[i])] > max * 0.02 ? q : F).push(D[i], D[i + 1], D[i + 2]); D.length = 0; for (const a of q) D.push(a);
}
// ---------- El coche ----------
export async function creaCoche(VEH, clave, color, o = {}) {
  const tipo = clave === 'furgon' ? 'furgo' : 'turismo', v = VEH.creaVehiculo(tipo, color, { modelo: clave, sinConductor: true, sinNiveles: true }); await v.listo;
  const raiz = new THREE.Group(); raiz.name = 'coche del taller'; const G = v.grupo; raiz.add(G); G.updateMatrixWorld(true);
  const mod = G.children.find(c => /^modelo:/.test(c.name)); if (!mod) throw new Error('taller: no ha llegado el modelo ' + clave);
  const C = { v, raiz, G, mod, clave, color, partes: {}, ruedas: [], cortes: CORTES[clave] || {} };
  mod.updateMatrixWorld(true); const iG = new THREE.Matrix4().copy(G.matrixWorld).invert();
  // ruedas del modelo: grupos con giro (pivote) dentro del modelo
  for (const c of mod.children) if (c.isGroup || c.children.length) { const p = V3().setFromMatrixPosition(c.matrixWorld).applyMatrix4(iG); if (p.y > 0.15 && p.y < 0.6 && Math.abs(p.z) > 0.5) C.ruedas.push({ pivote: c, x: p.x, y: p.y, z: p.z, r: p.y, del: p.x > 0, izq: p.z < 0 }); }
  // el disco pintado que traen algunos modelos pegado al coche, fuera: el taller pone el suyo
  if (o.sinDiscos !== false) for (const m of [...mod.children].filter(c => c.isMesh && c.name !== 'pintura')) { const M = new THREE.Matrix4().multiplyMatrices(iG, m.matrixWorld), { l, color: col } = lee(m.geometry, M), F = []; let n = 0; for (let i = 0; i < l.length; i += 3) { if (C.ruedas.some(r => [0, 1, 2].every(k => { const a = l[i + k]; return Math.hypot(a[0] - r.x, a[1] - r.y) < 0.25 && Math.abs(a[2]) > 0.5; }))) { n++; continue; } F.push(l[i], l[i + 1], l[i + 2]); } if (!n) continue; const q = new THREE.Mesh(geo(F, col), m.material); q.name = m.name; q.castShadow = m.castShadow; q.receiveShadow = m.receiveShadow; q.renderOrder = m.renderOrder; Object.assign(q.userData, m.userData, { propia: true }); q.applyMatrix4(new THREE.Matrix4().copy(mod.matrixWorld).invert().multiply(G.matrixWorld)); mod.remove(m); mod.add(q); }
  for (const que of ['capo', 'porton']) {
    const K = C.cortes[que]; if (!K || (o.sin && o.sin.includes(que))) continue; const E = V3(K.eje[0], K.eje[1], 0), piv = new THREE.Group(); piv.position.copy(E); piv.name = que; G.add(piv); const borde = [], piel = [];
    for (const m of [...mod.children].filter(c => c.isMesh)) {
      if (!K.mats.test(m.name)) continue; const M = new THREE.Matrix4().multiplyMatrices(iG, m.matrixWorld), { l, color: col } = lee(m.geometry, M), [D, F, B] = K.islas ? porIslas(l, K.f) : corta(l, K.f, K.y0); if (!D.length) continue;
      if (que === 'capo' && m.name === 'pintura') {      // chapas de dentro de la aleta que caen bajo el capó: se quedan en el coche
        const H = {}, q = (x, z) => Math.floor(x / 0.05) + ',' + Math.floor(z / 0.05); for (let i = 0; i < D.length; i += 3) for (let u = 0; u <= 4; u++) for (let w = 0; u + w <= 4; w++) { const a = D[i], b = D[i + 1], c = D[i + 2], s = 1 - (u + w) / 4, p = j => a[j] * s + b[j] * u / 4 + c[j] * w / 4, k = q(p(0), p(2)), y = p(1); if (!(H[k] > y)) H[k] = y; }
        const N = []; for (let i = 0; i < D.length; i += 3) (([0, 1, 2].every(k => D[i + k][1] < (H[q(D[i + k][0], D[i + k][2])] ?? 9) - 0.055)) || [0, 1, 2].reduce((s, k) => s + (D[i + k][1] < (H[q(D[i + k][0], D[i + k][2])] ?? 9) - 0.07 ? 1 : 0), 0) > 1 ? (K.tira ? [] : F) : N).push(D[i], D[i + 1], D[i + 2]); D.length = 0; for (const a of N) D.push(a); }
      if (!K.islas) { sinRestos(D, F); const ya = new Set(D.map(a => Math.round(a[0] * 2000) + ',' + Math.round(a[1] * 2000) + ',' + Math.round(a[2] * 2000))); for (let i = B.length - 1; i >= 0; i--) if (!B[i].every(a => ya.has(Math.round(a[0] * 2000) + ',' + Math.round(a[1] * 2000) + ',' + Math.round(a[2] * 2000)))) B.splice(i, 1); }
      if (m.name === 'pintura') { borde.push(...(K.islas ? B.filter(q => q.every(a => a[1] < 0.72 || Math.abs(K.f[0](a[0], a[1], a[2])) < 0.05)) : B)); piel.push(...D); }
      const dentro = new THREE.Mesh(geo(D.map(a => { const b = a.slice(); b[0] -= E.x; b[1] -= E.y; return b; }), col), m.material), fuera = new THREE.Mesh(geo(F, col), m.material);
      for (const q of [dentro, fuera]) { q.name = m.name; q.castShadow = m.castShadow; q.receiveShadow = m.receiveShadow; q.renderOrder = m.renderOrder; Object.assign(q.userData, m.userData, { propia: true }); } fuera.applyMatrix4(new THREE.Matrix4().copy(mod.matrixWorld).invert().multiply(G.matrixWorld));
      piv.add(dentro); mod.remove(m); mod.add(fuera);
    }
    C.partes[que] = { piv, K, borde, piel, abre(k) { piv.rotation.z = (que === 'capo' ? 1 : -1) * k * K.abre * Math.PI / 180; } };
    C[que] = C.partes[que];
  }
  for (const [que, hay] of [['vacia', C.capo], ['vaciaM', C.porton]]) if (C.cortes[que] && hay) for (const m of [...mod.children].filter(c => c.isMesh && C.cortes[que].mats.test(c.name))) {      // fuera el relleno que traía el modelo bajo el capó
    const M = new THREE.Matrix4().multiplyMatrices(iG, m.matrixWorld), { l, color: col } = lee(m.geometry, M), [D, F] = corta(l, C.cortes[que].f, 0.1); if (!D.length) continue; const q = new THREE.Mesh(geo(F, col), m.material); q.name = m.name; q.castShadow = m.castShadow; q.receiveShadow = m.receiveShadow; q.renderOrder = m.renderOrder; Object.assign(q.userData, m.userData, { propia: true }); q.applyMatrix4(new THREE.Matrix4().copy(mod.matrixWorld).invert().multiply(G.matrixWorld)); mod.remove(m); mod.add(q);
  }
  // altura de la chapa del capó en un punto (para que nada de lo de debajo asome)
  if (C.capo) { const P = 0.06, T = {}, pl = C.capo.piel, fr = 1 / P; for (let i = 0; i < pl.length; i += 3) { const [a, b, c] = [pl[i], pl[i + 1], pl[i + 2]], m = q => [Math.min(a[q], b[q], c[q]), Math.max(a[q], b[q], c[q])], [x0, x1] = m(0), [z0, z1] = m(2); for (let u = Math.floor(x0 * fr); u <= Math.floor(x1 * fr); u++) for (let w = Math.floor(z0 * fr); w <= Math.floor(z1 * fr); w++) (T[u + ',' + w] ||= []).push(i); }
    const mira = (x, z) => { let y = null; for (const i of T[Math.floor(x * fr) + ',' + Math.floor(z * fr)] || []) { const a = pl[i], b = pl[i + 1], c = pl[i + 2], d = (b[2] - c[2]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[2] - c[2]); if (Math.abs(d) < 1e-9) continue; const u = ((b[2] - c[2]) * (x - c[0]) + (c[0] - b[0]) * (z - c[2])) / d, w = ((c[2] - a[2]) * (x - c[0]) + (a[0] - c[0]) * (z - c[2])) / d; if (u < -1e-4 || w < -1e-4 || u + w > 1.0001) continue; const h = u * a[1] + w * b[1] + (1 - u - w) * c[1]; if (y == null || h > y) y = h; } return y; };
    const cx = 1.5; C.altoCapo = (x, z) => { for (let k = 0; k <= 1; k += 0.02) { const y = mira(x + (cx - x) * k, z * (1 - k)); if (y != null) return y; } return 0.85; };
    forraCapo(C); }
  if (C.porton) forraPorton(C);
  return C;
}
// La cara de dentro de una pieza cortada: la misma chapa un poco más adentro, y el canto que las une
function contra(P, grueso, hacia) {
  const { piel, borde, K } = P, l = [], E = K.eje, q = a => [a[0] - E[0], a[1] - E[1], a[2]];
  const cen = hacia; const mete = (a, g) => { const n = V3(a[3], a[4], a[5]); if (n.x * (a[0] - cen.x) + n.y * (a[1] - cen.y) + n.z * (a[2] - cen.z) > 0) n.negate(); return [a[0] + n.x * g, a[1] + n.y * g, a[2] + n.z * g]; };
  const canto = []; for (const [a, b] of borde) { const A = q(a), B = q(b), Am = q(mete(a, grueso)), Bm = q(mete(b, grueso)); canto.push(...A, ...B, ...Bm, ...A, ...Bm, ...Am); }
  for (let i = 0; i < piel.length; i += 3) for (const k of [0, 2, 1]) l.push(...q(mete(piel[i + k], grueso)));
  const g = a => { const x = new THREE.BufferGeometry(); x.setAttribute('position', new THREE.BufferAttribute(new Float32Array(a), 3)); x.computeVertexNormals(); return x; }; return [g(l), g(canto)];
}
const matDentro = c => { const m = conGrano(new THREE.MeshStandardMaterial({ color: new THREE.Color(c).multiplyScalar(0.72), roughness: 0.5, metalness: 0.15, side: DL }), 300, 0.08, 0.05); m.name = 'forro'; return m; };
function forraCapo(C) {
  const P = C.capo, [g, canto] = contra(P, 0.02, V3(1.3, 0.2, 0)), m = matDentro(C.color); C.matDentro = m; for (const x of [g, canto]) { const a = new THREE.Mesh(x, m); a.castShadow = a.receiveShadow = true; a.name = 'forro'; P.piv.add(a); }
  const E = P.K.eje, F = P.K.forro, h = (x, z) => C.altoCapo(x, z), o = new Obra('dentro del capó');
  // manta aislante (fieltro negro acolchado) con sus grapas, y los nervios de la chapa de dentro alrededor
  const n = 22, k = 18, pos = [], ix = [], bx = (i, j) => { const u = i / n, w = j / k * 2 - 1, W = F.w * (0.86 - 0.16 * u), r = 0.12, s = Math.max(0, Math.abs(w) - (1 - r)) / r, x = mez(F.x0 + 0.1, F.x1 - 0.16, u) - (u > 0.5 ? 1 : -1) * 0.06 * s * s; return [x, w * W]; };
  for (let c = 0; c < 2; c++) for (let i = 0; i <= n; i++) for (let j = 0; j <= k; j++) { const [x, z] = bx(i, j), al = Math.min(1, Math.min(i, n - i, j, k - j) / 1.2), acol = 0.004 * (Math.abs(Math.sin(i / n * Math.PI * 4)) ** 0.35 + Math.abs(Math.sin(j / k * Math.PI * 4)) ** 0.35 - 1); pos.push(x - E[0], h(x, z) - 0.021 - (c ? 0.014 * al + acol * al : 0) - E[1], z); }
  const q = (n + 1) * (k + 1); for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) { const a = q + i * (k + 1) + j; ix.push(a, a + k + 1, a + 1, a + 1, a + k + 1, a + k + 2); }
  const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); fg.setIndex(ix); fg.computeVertexNormals(); const fm = conGrano(new THREE.MeshStandardMaterial({ color: 0x1d1f22, roughness: 1, side: DL }), 1500, 1.1, 0.12); const fil = new THREE.Mesh(fg, fm); fil.receiveShadow = true; fil.name = 'manta'; P.piv.add(fil);
  for (const [u, w] of [[0.06, 0], [0.5, 0], [0.94, 0], [0.12, 0.85], [0.12, -0.85], [0.9, 0.82], [0.9, -0.82], [0.5, 0.88], [0.5, -0.88], [0.5, 0.45], [0.5, -0.45]]) { const [x, z] = bx(u * n, (w + 1) / 2 * k); o.pon(cil(0.011, 0.005), 'plast', x - E[0], h(x, z) - 0.037 - E[1], z); }
  const nervio = (p, r) => o.pon(tubo(p.map(([x, z]) => [x - E[0], h(x, z) - 0.022 - E[1], z]), r, { k: 10 }), 'chapaDentro'); P.nervios = [];
  o.l.chapaDentro = []; const X0 = F.x0 + 0.05, X1 = F.x1 - 0.06; for (const s of [-1, 1]) nervio([[X0, s * F.w * 0.93], [mez(X0, X1, 0.5), s * F.w * 0.87], [X1, s * F.w * 0.74]], 0.011); nervio([[X0, -F.w * 0.9], [X0 + 0.03, 0], [X0, F.w * 0.9]], 0.011); nervio([[X1, -F.w * 0.72], [X1 + 0.02, 0], [X1, F.w * 0.72]], 0.013);
  const cd = o.l.chapaDentro; delete o.l.chapaDentro;
  // resbalón (el aro en el que engancha la cerradura) y bisagras
  const xl = F.x1 + 0.0, yl = h(xl, 0) - 0.03; o.pon(caja(0.05, 0.006, 0.09, 0.003), 'zinc', xl - 0.01 - E[0], yl - E[1], 0); o.pon(tubo([[0, 0, -0.022], [0, -0.035, -0.022], [0, -0.045, -0.012], [0, -0.045, 0.012], [0, -0.035, 0.022], [0, 0, 0.022]], 0.0042, { k: 10 }), 'acero', xl - E[0], yl - E[1], 0); P.resbalon = V3(xl, yl - 0.045, 0);
  for (const s of [-1, 1]) { const z = s * F.w * 0.9; o.pon(caja(0.16, 0.007, 0.035, 0.003), 'pintNegra', F.x0 + 0.02 - E[0], h(F.x0 + 0.05, z) - 0.034 - E[1], z, 0, 0, -0.08); o.tornillos(0.012, 'zinc', [[F.x0 + 0.06 - E[0], h(F.x0 + 0.05, z) - 0.04 - E[1], z], [F.x0 - E[0], h(F.x0 + 0.05, z) - 0.036 - E[1], z]], [0, -1, 0]); }
  const og = o.cierra(); for (const c of cd) { const a = new THREE.Mesh(c, m); a.receiveShadow = true; og.add(a); } P.piv.add(og);
}
function forraPorton(C) {      // forro de plástico negro por dentro y canto de chapa
  const P = C.porton, pl = P.piel.filter((_, i) => true), [g, canto] = contra(P, 0.035, V3(-1, 0.8, 0)), a = new THREE.Mesh(canto, matDentro(C.color)), b = new THREE.Mesh(g, conGrano(new THREE.MeshStandardMaterial({ color: 0x25272b, roughness: 0.75, side: DL }), 1100, 0.4, 0.05)); a.castShadow = b.receiveShadow = true; P.piv.add(a, b);
}

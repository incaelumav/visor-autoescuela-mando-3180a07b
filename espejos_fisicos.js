// espejos_fisicos.js — los retrovisores de cada vehículo, con la forma que tienen de verdad.
// El contorno del cristal sale de la malla de cada modelo (medido una vez y apuntado aquí); si el modelo no trae cristal (el BMW), de la boca de su carcasa.
//   CRISTALES[modelo] = { izq, der, int }   c: centro (x adelante, y alto, z derecha), n: hacia dónde mira, p: contorno en mm [x, y, x, y, …], visto desde atrás.
//                       Si falta «der» es el izquierdo del revés. zona: la caja de donde se copia la carcasa para la vista desde dentro (|z| en z). vidrio: material que se cambia por el nuevo.
//   Óptica (retrovisor.js): los de fuera son esferas de radio R; «asf» es la franja exterior, aún más curva, que llevan muchos.
//   Límites de fabricación (Reglamento CEPE 46; mismas cifras en la Directiva 2003/97/CE, anexo II, punto 3): radio de al menos 1.200 mm en el de dentro y en los
//   principales, 300 mm en el gran angular y el de proximidad, 200 mm en el frontal, y 150 mm en la parte asférica, que mide 30 mm de ancho o más.
import * as THREE from 'three';
const V3 = (x, y, z) => new THREE.Vector3(x, y, z), DL = THREE.DoubleSide;
export const RADIO_MIN = { principal: 1.2, angular: 0.3, proximidad: 0.3, frontal: 0.2 };

const CRISTALES = {
  corolla: { izq: { c: [.5732, .982, -.934], n: [-.9701, .1597, .183], p: [-89, -32, -83, -38, 86, -44, 90, -38, 85, 40, 78, 43, -82, 40, -89, 34] } },
  duster: { izq: { c: [.6613, 1.1096, -.9304], n: [-.9448, .0669, .3208], p: [-76, -29, -72, -38, -61, -46, 4, -57, 48, -59, 66, -53, 74, -39, 76, 3, 76, 44, 69, 56, 53, 59, -1, 48, -49, 36, -61, 31, -69, 23, -72, 12] },
    int: { c: [.4154, 1.3885, -.0028], n: [-.9602, -.1886, -.2061], p: [-88, 9, -88, -14, -81, -21, 81, -21, 88, -14, 88, 9, 81, 16, 31, 21, -31, 21, -81, 16] } },
  ibiza_1996: { izq: { c: [.4618, 1.015, -.9029], n: [-1, 0, 0], p: [-88, -40, 88, -47, 88, 47, -88, 40] } },
  megane2: { izq: { c: [.6612, .9332, -.9267], n: [-.9721, -.0948, .2144], p: [-81, -3, -81, -47, 81, -55, 65, 55, -66, 42] } },
  peugeot_308: { der: { c: [.5462, 1.0752, .9146], n: [-.9225, .0884, -.3758], p: [-100, 55, -94, 35, -69, -30, -56, -52, -32, -60, 27, -64, 56, -63, 71, -54, 100, 17, 94, 29, 72, 43, -6, 60, -39, 64, -88, 61] },
    int: { c: [.3677, 1.2968, .0023], n: [-1, .0015, .0001], p: [-114, -23, -109, -33, 108, -33, 114, -23, 108, 28, 103, 33, -103, 33, -108, 29] } },
  qashqai: { izq: { c: [.5154, 1.1315, -.9204], n: [-.8971, 0, .4419], p: [-115, 4, -111, -16, -103, -39, -89, -56, -62, -65, 23, -77, 81, -78, 105, -63, 115, -20, 115, 15, 107, 48, 77, 75, 21, 78, -37, 74, -84, 64, -107, 50, -115, 34] },
    int: { c: [.3372, 1.3575, -.057], n: [-.9882, -.153, 0], p: [-129, -17, -115, -29, 0, -36, 115, -29, 129, -17, 114, 31, 8, 36, -114, 31] } },
  tesla3: { izq: { c: [.5453, .9311, -.853], n: [-.8813, -.0007, .4726], p: [-79, -35, -76, -46, 79, -53, 78, 29, 70, 48, 47, 53, 12, 49, -22, 39, -52, 22, -64, 6, -72, -11] },
    der: { c: [.5626, .9258, .8522], n: [-.8904, .0024, -.4551], p: [-79, -53, 76, -47, 79, -35, 72, -12, 64, 5, 53, 21, 23, 39, -12, 48, -46, 53, -69, 48, -78, 29] } },
  tucson: { izq: { c: [.5199, 1.1395, -.9356], n: [-.8643, .0512, .5003], p: [-96, -4, -90, -24, -85, -36, -72, -45, -26, -53, 65, -53, 88, -23, 96, 34, 96, 43, 87, 51, 34, 53, -3, 49, -44, 36, -83, 13] },
    int: { c: [.3311, 1.3936, -.0027], n: [-.9614, -.1885, -.2005], p: [-87, 8, -87, -13, -79, -20, 80, -20, 87, -13, 87, 8, 80, 15, 30, 19, -30, 20, -80, 15] } },
  furgon: { izq: { c: [1.4333, 1.3515, -1.1138], n: [-.975, .1046, .1962], p: [-87, -117, -82, -128, -75, -132, -36, -140, 19, -145, 46, -145, 71, -136, 81, -110, 85, -53, 87, 35, 85, 128, 79, 140, 67, 145, -16, 143, -38, 140, -54, 130, -67, 109, -79, 26, -87, -75] } },
  bus_urbano: { der: { c: [5.6314, 2.2037, 1.4022], n: [-.9675, 0, -.253], p: [-88, -149, -70, -163, 70, -163, 88, -149, 88, 149, 70, 163, -70, 163, -88, 149] } },
  man_tgx: { izq: { c: [2.4307, 2.5919, -1.3122], n: [-.9151, -.0998, .3907], p: [-118, -8, -108, -270, -102, -285, -73, -294, -1, -301, 83, -304, 98, -299, 104, -284, 118, 2, 110, 286, 103, 298, 90, 304, 2, 296, -81, 279, -102, 270, -107, 254] } },
  bmw_e90: { izq: { c: [.4945, .939, -.9059], n: [-.9583, -.005, .2857], p: [-108, 1, -93, -23, -50, -41, 40, -54, 108, -49, 101, -24, 74, 32, 46, 49, 19, 54, -14, 53, -46, 47, -88, 27] } },
};
// Lo que no sale de la malla. asf: qué lado lleva franja asférica ('izq', 'dos'); int: el de dentro { an, al (m), forma, auto: se oscurece solo, sin pestaña };
// zona: [x0, x1, y0, y1, |z0|, |z1|] de la carcasa; zonaInt: [x0, x1, y0, y1, z0, z1] del espejo de dentro que trae el modelo (se cambia por uno que se mueve)
const FICHA = {
  bmw_e90: { asf: 'izq', zona: [0.40, 0.76, 0.84, 1.02, 0.80, 1.05], int: { an: 0.245, al: 0.064, forma: 'gota' } },
  corolla: { zona: [0.52, 0.72, 0.90, 1.07, 0.862, 1.08], bajaPie: 0.02, int: { an: 0.215, al: 0.06, forma: 'recta' } },
  duster: { vidrio: /mirror_(left|right)/, zonaInt: [0.36, 0.47, 1.352, 1.424, -0.115, 0.11] },
  ibiza_1996: { zona: [0.40, 0.60, 0.94, 1.09, 0.79, 1.02], vidrio: /Glass_Mirror/, int: { an: 0.22, al: 0.062, forma: 'recta' } },
  megane2: { asf: 'izq', zona: [0.60, 0.84, 0.84, 1.03, 0.80, 1.06], vidrio: /kapkolu/, int: { an: 0.235, al: 0.066, forma: 'gota' } },
  peugeot_308: { asf: 'dos', zonaInt: [0.33, 0.43, 1.25, 1.345, -0.13, 0.13] },
  qashqai: { asf: 'dos', vidrio: /qsliverb1/, zonaInt: [0.30, 0.42, 1.30, 1.415, -0.205, 0.09] },
  tesla3: { bajaPie: 0.055, asf: 'dos', solo: /pintura|metal/, zona: [0.44, 0.74, 0.865, 1.04, 0.768, 0.97], vidrio: /Material\.003/, int: { an: 0.24, al: 0.06, forma: 'fina', auto: true } },
  tucson: { asf: 'dos', vidrio: /mirror_(left|right)/, zonaInt: [0.28, 0.385, 1.355, 1.427, -0.115, 0.11] },
  furgon: { pie: 0.1, bajaPie: 0.15, zona: [1.33, 1.62, 1.14, 1.56, 0.985, 1.26], vidrio: /Color_B04/, angular: 0.27 },
  // urbano: el izquierdo del archivo va detrás del montante y no se vería desde el asiento: se quita y se pone el derecho del revés. Redondo de gran angular colgado de cada brazo, bajo el principal; el de la derecha enseña el bordillo y la puerta
  bus_urbano: { vidrio: /chrome/, copiaDer: [5.0, 5.8, 1.42, 2.65, 1.285], mas: [{ n: 'granIzq', clase: 'angular', forma: 'redondo', an: 0.19, al: 0.17, c: [5.575, 1.93, -1.40], mira: [-0.96, 0.02, 0.27] }, { n: 'granDer', clase: 'angular', forma: 'redondo', an: 0.19, al: 0.17, c: [5.575, 1.93, 1.40], mira: [-0.96, 0.02, -0.27] }] },
  man_tgx: { pie: 0, zona: [2.2, 2.75, 2.12, 3.02, 1.17, 1.5], vidrio: /\.005__0$/, angular: 0.34,
    mas: [{ n: 'acera', clase: 'proximidad', an: 0.25, al: 0.17, c: [2.34, 3.06, 1.47], mira: [-0.45, -0.62, -0.64], brazo: [[2.38, 3.11, 1.44], [2.45, 3.16, 1.12]] }] },      // el de acera, sobre la puerta derecha, mirando al suelo
};
export const fichaEspejos = clave => FICHA[clave] || null;

// ---------- Contornos ----------
const par = p => { const r = []; for (let i = 0; i < p.length; i += 2) r.push([p[i] / 1000, p[i + 1] / 1000]); return r; };
export const delReves = p => p.map(([x, y]) => [-x, y]).reverse();
// Las esquinas del modelo, que son picos, se redondean como en un cristal de verdad (r en metros)
export function redondea(p, r = 0.012, n = 4) {
  const s = [];
  for (let i = 0; i < p.length; i++) {
    const a = p[(i + p.length - 1) % p.length], b = p[i], c = p[(i + 1) % p.length], la = Math.hypot(a[0] - b[0], a[1] - b[1]), lc = Math.hypot(c[0] - b[0], c[1] - b[1]), d = Math.min(r, la * 0.48, lc * 0.48);
    const u = [b[0] + (a[0] - b[0]) * d / la, b[1] + (a[1] - b[1]) * d / la], w = [b[0] + (c[0] - b[0]) * d / lc, b[1] + (c[1] - b[1]) * d / lc];
    const g = Math.abs((u[0] - b[0]) * (w[1] - b[1]) - (u[1] - b[1]) * (w[0] - b[0])) / (d * d) < 0.25 ? 2 : n;      // casi recto: con dos puntos sobra
    for (let k = 0; k <= g; k++) { const t = k / g, q = 1 - t; s.push([q * q * u[0] + 2 * q * t * b[0] + t * t * w[0], q * q * u[1] + 2 * q * t * b[1] + t * t * w[1]]); }
  }
  return s;
}
// Contorno llevado d metros hacia fuera (o hacia dentro, si es negativo)
export function crece(p, d) {
  return p.map((b, i) => { const a = p[(i + p.length - 1) % p.length], c = p[(i + 1) % p.length]; let x = c[1] - a[1], y = -(c[0] - a[0]); const l = Math.hypot(x, y) || 1; return [b[0] + x / l * d, b[1] + y / l * d]; });
}
export function caja2(p) { const b = [9, -9, 9, -9]; for (const [x, y] of p) { b[0] = Math.min(b[0], x); b[1] = Math.max(b[1], x); b[2] = Math.min(b[2], y); b[3] = Math.max(b[3], y); } return b; }
const centra = p => { const b = caja2(p), x = (b[0] + b[1]) / 2, y = (b[2] + b[3]) / 2; return { p: p.map(q => [q[0] - x, q[1] - y]), x, y }; };
// El trozo de contorno por encima (s = 1) o por debajo (s = −1) de la altura h
function corta(p, h, s) { const r = []; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], da = (a[1] - h) * s, db = (b[1] - h) * s; if (da >= 0) r.push(a); if (da * db < 0) { const t = da / (da - db); r.push([a[0] + (b[0] - a[0]) * t, h]); } } return r; }
export const rectoR = (an, al, r = 0.014) => redondea([[-an / 2, -al / 2], [an / 2, -al / 2], [an / 2, al / 2], [-an / 2, al / 2]], r, 6);
export function ovalo(an, al, e = 2.6, n = 36) { const r = []; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); r.push([Math.sign(c) * Math.abs(c) ** (2 / e) * an / 2, Math.sign(s) * Math.abs(s) ** (2 / e) * al / 2]); } return r; }
function formaInt(f, an, al) {
  if (f === 'recta') return redondea([[-an * 0.485, -al / 2], [an * 0.485, -al / 2], [an / 2, al / 2], [-an / 2, al / 2]], 0.012, 5);
  if (f === 'fina') return redondea([[-an * 0.47, -al / 2], [an * 0.47, -al / 2], [an / 2, al * 0.2], [an * 0.485, al / 2], [-an * 0.485, al / 2], [-an / 2, al * 0.2]], 0.02, 6);
  return redondea([[-an * 0.44, -al / 2], [0, -al * 0.53], [an * 0.44, -al / 2], [an / 2, al * 0.1], [an * 0.46, al * 0.46], [0, al * 0.53], [-an * 0.46, al * 0.46], [-an / 2, al * 0.1]], 0.022, 6);
}

// ---------- Geometrías (en el plano del cristal: +Z hacia quien mira, +X la derecha del vehículo) ----------
export function geoVidrio(p) {      // cristal plano; «borde»: 0 en el canto y 1 a 4 mm de él (el bisel)
  const d = p.map(([x, y]) => { const l = Math.hypot(x, y) || 1, k = Math.max(0.5, 1 - 0.0045 / l); return [x * k, y * k]; }), n = p.length, pos = [], nor = [], uv = [], bor = [], ix = [], b = caja2(p);
  const pon = (q, k) => { pos.push(q[0], q[1], 0); nor.push(0, 0, 1); uv.push(1 - (q[0] - b[0]) / (b[1] - b[0]), (q[1] - b[2]) / (b[3] - b[2])); bor.push(k); };
  p.forEach(q => pon(q, 0)); d.forEach(q => pon(q, 1)); pon([(b[0] + b[1]) / 2, (b[2] + b[3]) / 2], 1);
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; ix.push(i, j, n + j, i, n + j, n + i, n + i, n + j, 2 * n); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('borde', new THREE.Float32BufferAttribute(bor, 1)); g.setIndex(ix); g.computeBoundingSphere(); g.computeBoundingBox();
  return g;
}
// Superficie entre aros [[contorno, z], …], con la punta cerrada si «tapa»
function piel(aros, tapa) {
  const n = aros[0][0].length, pos = [], ix = []; for (const [p, z] of aros) for (const q of p) pos.push(q[0], q[1], z);
  for (let a = 0; a + 1 < aros.length; a++) for (let i = 0; i < n; i++) { const j = (i + 1) % n, k = a * n, l = k + n; ix.push(k + i, l + i, l + j, k + i, l + j, k + j); }
  if (tapa) { const b = caja2(aros.at(-1)[0]), c = pos.length / 3; pos.push((b[0] + b[1]) / 2, (b[2] + b[3]) / 2, aros.at(-1)[1] - 0.001); for (let i = 0; i < n; i++) ix.push((aros.length - 1) * n + i, c, (aros.length - 1) * n + (i + 1) % n); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ix); g.computeVertexNormals(); return g.toNonIndexed();
}
// Placa oscura de detrás del cristal: asoma «m» por fuera, como la junta de goma
export const geoPlaca = (p, m = 0.0015) => { const e = crece(p, m); return piel([[e, 0], [e.map(q => [q[0] * 0.02, q[1] * 0.02]), 0]], true).applyMatrix4(new THREE.Matrix4().makeScale(1, 1, 1)); };
// Carcasa entera: marco alrededor del cristal, canto redondeado y espalda abombada de «fondo» metros
export function geoCarcasa(p, { marco = 0.008, fondo = 0.07 } = {}) {
  const e = k => crece(p, k), c = (q, s) => q.map(v => [v[0] * s, v[1] * s]);
  return piel([[e(0), -0.004], [e(0.0006), 0.002], [e(marco * 0.7), 0.004], [e(marco), 0], [e(marco + 0.002), -fondo * 0.12], [e(marco), -fondo * 0.4], [c(e(marco), 0.93), -fondo * 0.66], [c(e(marco), 0.78), -fondo * 0.86], [c(e(marco), 0.5), -fondo * 0.97]], true);
}
export function brazoRecto([a, b], r = 0.016) { const A = V3(...a), d = V3(...b).sub(A), L = d.length(); return new THREE.CylinderGeometry(r, r, L, 10).applyMatrix4(new THREE.Matrix4().compose(A.addScaledVector(d, 0.5), new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), d.normalize()), V3(1, 1, 1))); }
// Postura del cristal: centro y hacia dónde mira. Su +X es la derecha del vehículo.
export function postura(c, n) { const z = V3(...n).normalize(), x = V3(0, 1, 0).cross(z).normalize(), y = z.clone().cross(x); return new THREE.Matrix4().makeBasis(x, y, z).setPosition(...c); }

// ---------- Los cristales de un modelo ----------
// → { izq, der, int?, granIzq?, granDer? }: cada uno { n, m: postura, p: contorno, geo, lado (−1 izquierda, 1 derecha, 0 dentro), clase, asf }
const _de = {};
export function espejosDe(clave) {
  if (clave in _de) return _de[clave]; const C = CRISTALES[clave], F = FICHA[clave] || {}; if (!C) return _de[clave] = null; const r = {};
  const pon = (n, c, nn, p, mas) => { const q = centra(p), m = postura(c, nn).multiply(new THREE.Matrix4().makeTranslation(q.x, q.y, 0)); r[n] = { n, m, p: q.p, geo: geoVidrio(q.p), centro: V3(...c), ...mas }; };
  for (const [n, s] of [['izq', -1], ['der', 1]]) {
    const e = C[n] || null, o = C.izq || C.der, c = e ? e.c : [o.c[0], o.c[1], -o.c[2]], nn = e ? e.n : [o.n[0], o.n[1], -o.n[2]], p = redondea(e ? par(e.p) : delReves(par(o.p))), asf = F.asf === 'dos' || F.asf === n;
    if (F.angular) {      // la misma carcasa lleva dos cristales: arriba el principal y abajo el gran angular
      const b = caja2(p), h = b[2] + (b[3] - b[2]) * F.angular, J = 0.006; pon(n, c, nn, redondea(corta(p, h + J, 1), 0.006, 3), { lado: s, clase: 'principal', asf });
      pon(n === 'izq' ? 'granIzq' : 'granDer', c, nn, redondea(corta(p, h - J, -1), 0.006, 3), { lado: s, clase: 'angular' });
    } else pon(n, c, nn, p, { lado: s, clase: 'principal', asf });
  }
  for (const e of F.mas || []) pon(e.n, e.c, e.mira, e.forma === 'redondo' ? ovalo(e.an, e.al, 2.4) : rectoR(e.an, e.al, 0.035), { lado: Math.sign(e.c[2]), clase: e.clase, carcasa: { marco: 0.009, fondo: 0.06 }, brazo: e.brazo });
  if (C.int) pon('int', C.int.c, C.int.n, redondea(par(C.int.p), 0.01, 4), { lado: 0, clase: 'interior' });
  return _de[clave] = r;
}
// Un cristal suelto, para lo que se hace por código (maqueta, moto, tractor)
export function cristalSuelto(n, p, mas = {}) { const lado = /izq/i.test(n) ? -1 : n === 'int' ? 0 : 1; return { n, p, geo: geoVidrio(p), lado, clase: lado ? 'principal' : 'interior', ...mas }; }

// ---------- El espejo de dentro, que se mueve entero sobre su rótula ----------
const MATS = {}; const mate = (k, c, r) => MATS[k] || (MATS[k] = new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: 0, side: DL }));
export const matFondo = () => MATS.fondo || (MATS.fondo = new THREE.MeshStandardMaterial({ color: 0x0b0c0e, roughness: 0.6, metalness: 0, side: DL }));
// sitio: dónde va el centro del cristal; techo: hasta dónde sube el pie (m por encima). Devuelve { grupo, cristal (malla base), pestana(k: 0 día … 1 noche) }
export function hazInterior({ an = 0.235, al = 0.066, forma = 'gota', auto = false, p = null, sitio, techo = 0.07, adelanta = 0.035 }) {
  const q = p || formaInt(forma, an, al), b = caja2(q), g = new THREE.Group(), giro = new THREE.Group(); g.name = 'retro:int'; g.position.set(...sitio); g.add(giro); giro.rotation.y = -Math.PI / 2;
  const carcasa = new THREE.Mesh(geoCarcasa(q, { marco: auto ? 0.0025 : 0.005, fondo: auto ? 0.02 : 0.032 }), mate('carcasa', 0x17181b, 0.75)); giro.add(carcasa);
  const pie = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.011, 1, 12), mate('pie', 0x1b1c1f, 0.7)), a = V3(0.028, 0.004, 0), z = V3(0.028 + adelanta, techo, 0); pie.position.copy(a).add(z).multiplyScalar(0.5); pie.scale.y = a.distanceTo(z); pie.quaternion.setFromUnitVectors(V3(0, 1, 0), z.clone().sub(a).normalize()); g.add(pie);
  const c = cristalSuelto('int', q, { auto, articulado: giro }), cristal = new THREE.Mesh(c.geo, matFondo()); cristal.name = 'espejo:int'; cristal.userData.espejo = c; cristal.position.z = 0.001; giro.add(cristal);
  let pala = null; if (!auto) { pala = new THREE.Group(); pala.position.set(0, b[2] - 0.004, -0.010); const t = new THREE.Mesh(geoCarcasa(redondea([[-0.017, -0.026], [0.017, -0.026], [0.021, 0], [-0.021, 0]], 0.007, 4), { marco: 0.001, fondo: 0.007 }), mate('pala', 0x232529, 0.6)); pala.add(t, new THREE.Mesh(geoVidrio(redondea([[-0.017, -0.026], [0.017, -0.026], [0.021, 0], [-0.021, 0]], 0.007, 4)).translate(0, 0, 0.0035), mate('pala2', 0x2b2e33, 0.5))); pala.name = 'pestana'; giro.add(pala); }
  let k0 = -1; const pestana = k => { if (k === k0) return; k0 = k; c.noche = k; if (pala) pala.rotation.x = 0.42 - 0.95 * k; };      // de día la pestaña apunta hacia el parabrisas; de noche, hacia quien conduce
  pestana(0); g.traverse(o => { o.raycast = () => {}; }); return { grupo: g, cristal, pestana, auto, dato: c };
}

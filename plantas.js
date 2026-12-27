// plantas.js — árboles, setos, matas y flores de hoja fina, para suelo.js y ciudad.js. Todo hecho por programa, con las hojas de la foto de
// Poly Haven (texturas/island_tree_02_leaves_diff_1k.jpg).
//
//   atlasPlantas(anis)          → Promise<{ tex, seto }>  (se hace una vez y vale para todas las escenas)
//   creaArbol(tipo, rng, fino)  → { tronco, copa, lado }  un árbol de pie en el origen: 'redondo' | 'chopo' | 'pino'
//   geoMata(rng, fina, flor)    → mata de radio 1 y alto 1 (flor: 'roja' | 'amarilla' | 'blanca' | 'lila', o nada)
//   geoSeto(rng, L, an, al, n)  → seto recortado de L × an × al metros
//   sombreaHojas(mat), materialSombraCopas()
//   imagen(archivo), textura(archivo, srgb, anis)  → bajadas una sola vez y descodificadas sin parar la página
import * as THREE from 'three';

const TAU = Math.PI * 2, DIR = new URL('./texturas/', import.meta.url).href;
const V3 = (x, y, z) => new THREE.Vector3(x, y, z), ARRIBA = V3(0, 1, 0);
function azar(semilla) { let t = semilla >>> 0; return () => { t += 0x6D2B79F5; let r = Math.imul(t ^ (t >>> 15), 1 | t); r ^= r + Math.imul(r ^ (r >>> 7), 61 | r); return ((r ^ (r >>> 14)) >>> 0) / 4294967296; }; }
const lienzo = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

// ---------- texturas compartidas entre escenas ----------
const GUARDADO = new Map();
export function comun(clave, hace) { if (!GUARDADO.has(clave)) { const p = hace(); GUARDADO.set(clave, p); if (p && p.catch) p.catch(() => GUARDADO.delete(clave)); } return GUARDADO.get(clave); }
// La imagen se descodifica en otro hilo (createImageBitmap): con <img> la página se paraba unos 90 ms por cada textura de 2048.
export const imagen = (archivo, volteada = true) => comun('img|' + archivo + volteada, async () => {
  const b = await (await fetch(DIR + archivo)).blob();
  return createImageBitmap(b, { imageOrientation: volteada ? 'flipY' : 'none', premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
});
export const textura = (archivo, srgb, anis) => comun('tex|' + archivo + anis, async () => {
  const t = new THREE.Texture(await imagen(archivo)); t.flipY = false; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = anis; t.needsUpdate = true;
  return t;
});

// ---------- acumulador ----------
class Acu {
  constructor(col) { this.pos = []; this.nor = []; this.uv = []; this.idx = []; this.col = col ? [] : null; this.c = [1, 1, 1]; }
  get n() { return this.pos.length / 3; }
  v(x, y, z, nx, ny, nz, u, v) { this.pos.push(x, y, z); this.nor.push(nx, ny, nz); this.uv.push(u, v); if (this.col) this.col.push(...this.c); }
  suma(geo, m, uvDe) {
    if (m) geo.applyMatrix4(m); const P = geo.attributes.position, N = geo.attributes.normal, U = geo.attributes.uv, i0 = this.n;
    for (let i = 0; i < P.count; i++) this.v(P.getX(i), P.getY(i), P.getZ(i), N.getX(i), N.getY(i), N.getZ(i), ...uvDe(U.getX(i), U.getY(i)));
    if (geo.index) for (let i = 0; i < geo.index.count; i++) this.idx.push(i0 + geo.index.getX(i)); else for (let i = 0; i < P.count; i++) this.idx.push(i0 + i); geo.dispose();
  }
  geo() { const g = new THREE.BufferGeometry(), F = THREE.Float32BufferAttribute; g.setAttribute('position', new F(this.pos, 3)); g.setAttribute('normal', new F(this.nor, 3)); g.setAttribute('uv', new F(this.uv, 2)); if (this.col) g.setAttribute('color', new F(this.col, 3)); g.setIndex(this.idx); return g; }
}
function cil(A, a, b, r0, r1, seg) {
  const d = V3().subVectors(b, a), L = d.length(), m = new THREE.Matrix4().compose(V3().addVectors(a, b).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(ARRIBA, d.normalize()), V3(1, 1, 1));
  A.suma(new THREE.CylinderGeometry(r1, r0, L, seg, 1, true), m, (u, v) => [u * 2, v * L]);
}

// ---------- celdas del atlas (2048 × 1536; v hacia abajo, como lo lee DataTexture) ----------
const AW = 2048, AH = 1536, uvC = (x, y, w, h, e = 4) => [(x + e) / AW, (y + e) / AH, (x + w - e) / AW, (y + h - e) / AH];
const UV = { hoja: uvC(0, 0, 1024, 1024), aguja: uvC(1024, 0, 1024, 1024), menuda: uvC(0, 1024, 512, 512), prieta: uvC(512, 1024, 512, 512, 8), roja: uvC(1024, 1024, 256, 256), amarilla: uvC(1280, 1024, 256, 256), blanca: uvC(1024, 1280, 256, 256), lila: uvC(1280, 1280, 256, 256), hierba: uvC(1536, 1024, 512, 512) };

// Tarjetas de hojas repartidas por un elipsoide. La normal se «hincha» hacia fuera: la copa se sombrea como un volumen. Por dentro y por abajo, más oscuras.
function follaje(A, rng, { n, c, r, lado, uv, soloArriba, dentro = 0.5, claro = 1 }) {
  const d = V3(), nr = V3(), t = V3(), b = V3(), p = V3(), q = V3(), esq = [[uv[0], uv[1]], [uv[2], uv[1]], [uv[2], uv[3]], [uv[0], uv[3]]];
  for (let i = 0; i < n; i++) {
    const th = rng() * TAU, ph = Math.acos(soloArriba ? rng() : 1 - 2 * rng()), rr = dentro + (1 - dentro) * Math.sqrt(rng());
    d.set(Math.sin(ph) * Math.cos(th), Math.cos(ph), Math.sin(ph) * Math.sin(th)); p.set(c[0] + d.x * r[0] * rr, c[1] + d.y * r[1] * rr, c[2] + d.z * r[2] * rr);
    nr.set(d.x + (rng() - 0.5) * 1.3, d.y * 0.7 + (rng() - 0.5) * 1.3 + 0.1, d.z + (rng() - 0.5) * 1.3).normalize(); if (nr.dot(d) < 0) nr.negate();
    t.set(rng() - 0.5, rng() - 0.5, rng() - 0.5).cross(nr); if (t.lengthSq() < 1e-6) t.set(1, 0, 0).cross(nr); t.normalize(); b.crossVectors(nr, t);
    const h = lado * (0.7 + 0.6 * rng()) / 2, i0 = A.n, g0 = rng() * 4 | 0, o = claro * (0.5 + 0.62 * Math.max(0, (rr - dentro) / (1 - dentro)) ** 1.3) * (0.86 + 0.24 * d.y) * (0.86 + 0.28 * rng()), m = rng() * 0.2;
    A.c = [o * (1 + m), o * (1 + m * 0.4), o * (1 - m)];
    for (let e = 0; e < 4; e++) {
      const st = e === 0 || e === 3 ? -1 : 1, sb = e < 2 ? -1 : 1, u = esq[(e + g0) % 4]; q.copy(p).addScaledVector(t, st * h).addScaledVector(b, sb * h);
      const nx = (q.x - c[0]) / r[0], ny = (q.y - c[1]) / r[1] + 0.25, nz = (q.z - c[2]) / r[2], L = Math.hypot(nx, ny, nz) || 1;
      A.v(q.x, q.y, q.z, nx / L * 0.75 + nr.x * 0.25, ny / L * 0.75 + nr.y * 0.25, nz / L * 0.75 + nr.z * 0.25, u[0], u[1]);
    }
    A.idx.push(i0, i0 + 1, i0 + 2, i0, i0 + 2, i0 + 3);
  }
}

// fino: más tarjetas y más pequeñas; si no, pocas y grandes (los árboles de media distancia y los equipos flojos)
export function creaArbol(tipo, rng, fino) {
  const T = new Acu(), H = new Acu(true), rama = (a, b, r0, r1, s = fino ? 7 : 5) => cil(T, a, b, r0, r1, s); let lado = 10;
  if (tipo === 'redondo') {          // frondosa de copa redonda (plátano, morera…), unos 8,5 m
    const c0 = V3(0.1, 3.2, 0.05); rama(V3(0, -0.3, 0), V3(0.06, 1.6, 0.02), 0.25, 0.18); rama(V3(0.06, 1.6, 0.02), c0, 0.18, 0.15);
    const lob = [[0, 6.0, 0, 2.6, 2.1, 2.6, 60], [1.9, 5.1, 0.6, 1.7, 1.3, 1.7, 20], [-1.6, 5.2, 1.2, 1.6, 1.3, 1.6, 20], [-0.4, 5.1, -1.9, 1.7, 1.3, 1.7, 20]];
    if (fino) lob.push([1.3, 6.7, -1.3, 1.3, 1.1, 1.3, 15], [-1.5, 6.6, -0.7, 1.2, 1.1, 1.2, 14], [0.5, 7.2, 1.0, 1.4, 1.0, 1.4, 16], [0.6, 5.0, 2.2, 1.2, 1.0, 1.2, 12]);
    for (const [x, y, z, rx, ry, rz, n] of lob) { if (fino || n > 20) rama(c0, V3(x * 0.85, y - ry * 0.25, z * 0.85), 0.11, 0.04, fino ? 5 : 4); follaje(H, rng, { n: fino ? Math.round(n * 2.2) : n, c: [x, y, z], r: [rx, ry, rz], lado: fino ? 1.3 : 1.95, uv: UV.hoja }); }
    lado = 9.4;
  } else if (tipo === 'chopo') {     // chopo de copa estrecha, unos 14 m
    rama(V3(0, -0.3, 0), V3(0.05, 4.2, 0), 0.24, 0.16); rama(V3(0.05, 4.2, 0), V3(0, 11.5, 0.05), 0.16, 0.04);
    follaje(H, rng, { n: fino ? 200 : 86, c: [0, 8.2, 0], r: [1.45, 5.6, 1.45], lado: fino ? 1.2 : 1.7, uv: UV.hoja }); lado = 14.6;
  } else {                           // pino piñonero: tronco largo y copa en parasol, unos 10 m
    const c0 = V3(0.35, 6.4, 0.1); rama(V3(0, -0.3, 0), V3(0.2, 3.2, 0.05), 0.26, 0.2); rama(V3(0.2, 3.2, 0.05), c0, 0.2, 0.15);
    for (const [x, z] of [[2.2, 0.4], [-1.8, 1.3], [-0.6, -2.1], [1.2, -1.6], [0.2, 1.9]]) rama(c0, V3(x, 8.1, z), 0.09, 0.03);
    follaje(H, rng, { n: fino ? 190 : 84, c: [0.2, 8.5, 0], r: [3.7, 1.25, 3.7], lado: fino ? 1.4 : 1.9, uv: UV.aguja }); lado = 10.6;
  }
  return { tronco: T.geo(), copa: H.geo(), lado };
}
// Una mata de radio 1 y alto 1 (la escala de cada una es su tamaño en metros). Dentro lleva un bulto oscuro: no se transparenta.
export function geoMata(rng, fina, flor) {
  const A = new Acu(true); A.c = [0.42, 0.44, 0.4]; const u = UV.prieta;
  A.suma(new THREE.SphereGeometry(0.72, 6, 2, 0, TAU, 0, Math.PI / 2), new THREE.Matrix4().makeScale(1, 0.9, 1), (a, b) => [u[0] + (u[2] - u[0]) * a, u[1] + (u[3] - u[1]) * b]);
  follaje(A, rng, { n: fina ? 24 : 14, c: [0, 0.1, 0], r: [0.84, 0.8, 0.84], lado: fina ? 0.7 : 0.92, uv: UV.menuda, soloArriba: true, dentro: 0.82, claro: 1.05 });
  if (flor) follaje(A, rng, { n: fina ? 10 : 7, c: [0, 0.16, 0], r: [0.86, 0.84, 0.86], lado: fina ? 0.46 : 0.6, uv: UV[flor], soloArriba: true, dentro: 0.94, claro: 1.35 });
  return A.geo();
}
// Seto recortado: caja de hoja prieta y, por encima, ramitas casi pegadas a las caras que le rompen el filo.
export function geoSeto(rng, L, an, al, n) {
  const A = new Acu(true), u = UV.prieta, P = 0.8, x = L / 2, z = an / 2, cara = (p, e1, e2, w, h, nr) => {      // a trozos de como mucho 0,8 m: cada uno, una celda del atlas
    const ni = Math.max(1, Math.round(w / P)), nj = Math.max(1, Math.round(h / P));
    for (let i = 0; i < ni; i++) for (let j = 0; j < nj; j++) { const o = A.n, f = Math.min(1, w / ni / P), g = Math.min(1, h / nj / P), v = 0.9 + rng() * 0.12;
      for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { const s = (i + a) / ni * w, t = (j + b) / nj * h, k = nr[1] ? 0.95 : 0.42 + 0.42 * t / h; A.c = [k * v, k, k * 0.9]; A.v(p[0] + e1[0] * s + e2[0] * t, p[1] + e1[1] * s + e2[1] * t, p[2] + e1[2] * s + e2[2] * t, nr[0], nr[1] + 0.25, nr[2], u[0] + (u[2] - u[0]) * a * f, u[1] + (u[3] - u[1]) * b * g); }
      A.idx.push(o, o + 1, o + 2, o, o + 2, o + 3); } };
  cara([-x, 0, z], [1, 0, 0], [0, 1, 0], L, al, [0, 0, 1]); cara([x, 0, -z], [-1, 0, 0], [0, 1, 0], L, al, [0, 0, -1]); cara([x, 0, z], [0, 0, -1], [0, 1, 0], an, al, [1, 0, 0]); cara([-x, 0, -z], [0, 0, 1], [0, 1, 0], an, al, [-1, 0, 0]); cara([-x, al, z], [1, 0, 0], [0, 0, -1], L, an, [0, 1, 0]);
  const m = UV.menuda, e = V3(), f = V3(), nr = V3(), sup = [[L * an, 0], [L * al * 0.8, 1], [L * al * 0.8, -1]], tot = sup.reduce((a, s) => a + s[0], 0);
  for (let i = 0; i < n; i++) {
    let k = rng() * tot, c = 0; for (const s of sup) { if (k < s[0]) { c = s[1]; break; } k -= s[0]; }
    const h = 0.17 * (0.7 + rng() * 0.6), px = (rng() - 0.5) * L, py = c ? al * (0.2 + rng() * 0.8) : al + 0.005, pz = c ? c * (z + 0.005) : (rng() - 0.5) * an, giro = rng() * TAU, o = A.n;
    nr.set((rng() - 0.5) * 0.5, (c ? 0.1 : 1) + (rng() - 0.5) * 0.3, c + (rng() - 0.5) * 0.4).normalize(); e.set(Math.cos(giro), Math.sin(giro), 0.3).cross(nr).normalize(); f.crossVectors(nr, e);
    const q = (c ? 0.55 + 0.45 * py / al : 1.08) * (0.84 + rng() * 0.32), w = rng() * 0.14; A.c = [q * (1 + w), q, q * (1 - w)];
    for (const [a, b, r, s] of [[-1, -1, m[0], m[1]], [1, -1, m[2], m[1]], [1, 1, m[2], m[3]], [-1, 1, m[0], m[3]]]) A.v(px + (e.x * a + f.x * b) * h, Math.max(0.02, py + (e.y * a + f.y * b) * h), pz + (e.z * a + f.z * b) * h, nr.x * 0.5, c ? 0.3 : 1, c || nr.z * 0.5, r, s);
    A.idx.push(o, o + 1, o + 2, o, o + 2, o + 3);
  }
  return A.geo();
}

// ---------- el atlas ----------
// Uno solo para todas las calidades (con uno por calidad, el segundo encontraba ya cerrada la foto de las hojas y la calle salía sin árboles).
export const atlasPlantas = anis => comun('atlas', async () => {
  const img = await imagen('island_tree_02_leaves_diff_1k.jpg', false); const a = pinta(img, azar(17)); img.close?.(); GUARDADO.delete('img|island_tree_02_leaves_diff_1k.jpgfalse');
  const t = new THREE.DataTexture(a.datos, AW, AH, THREE.RGBAFormat); t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = anis; t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true;
  const s = new THREE.CanvasTexture(a.seto); s.colorSpace = THREE.SRGBColorSpace; s.wrapS = s.wrapT = THREE.RepeatWrapping; s.anisotropy = anis;
  return { tex: t, seto: s };
});
const CAJAS = [[15, 20, 135, 392], [168, 20, 178, 382], [368, 35, 128, 336], [528, 50, 138, 322], [710, 22, 127, 402], [18, 645, 168, 357], [222, 592, 140, 414], [432, 618, 144, 388]];
function pinta(img, rng) {
  const c = lienzo(AW, AH), x = c.getContext('2d', { willReadFrequently: true });
  // las ocho hojas de la foto, recortadas del fondo negro y reducidas (a la medida a la que se van a usar: así no se pierden sus nervios), al sol y en sombra
  const f = lienzo(1024, 1024), xf = f.getContext('2d', { willReadFrequently: true }); xf.drawImage(img, 0, 0, 1024, 1024);
  const im = xf.getImageData(0, 0, 1024, 1024), d = im.data; for (let i = 0; i < d.length; i += 4) { const m = Math.max(d[i], d[i + 1], d[i + 2]); d[i + 3] = m < 16 ? 0 : Math.min(255, (m - 16) * 14); } xf.putImageData(im, 0, 0);
  const tinta = (col, modo = 'source-atop') => { const o = lienzo(1024, 1024), y = o.getContext('2d'); y.drawImage(f, 0, 0); y.globalCompositeOperation = modo; y.fillStyle = col; y.fillRect(0, 0, 1024, 1024); return o; };
  const osc = tinta('rgba(8,26,10,0.5)'), cla = tinta('rgba(196,214,70,0.16)');
  const hoja = (px, py, ang, largo, src, gordo = 1) => { const [bx, by, bw, bh] = CAJAS[rng() * 8 | 0], an = largo * bw / bh * gordo; x.save(); x.translate(px, py); x.rotate(ang); x.drawImage(src, bx, by, bw, bh, -an / 2, -largo, an, largo); x.restore(); };
  // racimo: ramitas que salen hacia fuera con hojas a los dos lados; primero las del fondo, en sombra
  const racimo = (cx, cy, R, LH, ramas, gordo) => { for (let pasada = 0; pasada < 2; pasada++) for (let i = 0; i < ramas; i++) {
    const rr = R * 0.72 * Math.sqrt(rng()), a0 = rng() * TAU; let px = cx + rr * Math.cos(a0), py = cy + rr * Math.sin(a0), dir = a0 + (rng() - 0.5) * 1.8; const P = [];
    x.strokeStyle = '#4a3b26'; x.lineWidth = Math.max(1.5, LH * 0.035); x.beginPath(); x.moveTo(px, py);
    for (let n = 4 + rng() * 6 | 0; n > 0; n--) { px += Math.cos(dir) * LH * 0.42; py += Math.sin(dir) * LH * 0.42; dir += (rng() - 0.5) * 0.5; if (Math.hypot(px - cx, py - cy) > R - LH * 0.95) break; x.lineTo(px, py); P.push([px, py, dir]); } x.stroke();
    for (const [qx, qy, dd] of P) for (const s of [-1, 1]) hoja(qx, qy, dd + Math.PI / 2 + s * (0.6 + rng() * 0.6), LH * (0.7 + rng() * 0.5), pasada ? (rng() < 0.4 ? cla : f) : osc, gordo);
  } };
  racimo(512, 512, 504, 66, 74, 1.12);
  x.lineCap = 'round';      // agujas de pino
  for (let pasada = 0; pasada < 2; pasada++) for (let i = 0; i < 46; i++) {
    const rr = 500 * 0.66 * Math.sqrt(rng()), a0 = rng() * TAU; let px = 1536 + rr * Math.cos(a0), py = 512 + rr * Math.sin(a0), dir = a0 + (rng() - 0.5) * 2;
    for (let n = 4 + rng() * 5 | 0; n > 0; n--) {
      const qx = px + Math.cos(dir) * 30, qy = py + Math.sin(dir) * 30; if (Math.hypot(qx - 1536, qy - 512) > 500 * 0.84) break;
      x.strokeStyle = '#3f3122'; x.lineWidth = 4; x.beginPath(); x.moveTo(px, py); x.lineTo(qx, qy); x.stroke();
      for (let a = 0; a < 16; a++) { const an = dir + (rng() - 0.5) * 2.6, L = 44 + rng() * 26, v = rng(), o = pasada ? 1 : 0.6; x.strokeStyle = `rgb(${(34 + v * 34) * o | 0},${(72 + v * 46) * o | 0},${(30 + v * 22) * o | 0})`; x.lineWidth = 2.4; x.beginPath(); x.moveTo(qx, qy); x.lineTo(qx + Math.cos(an) * L, qy + Math.sin(an) * L); x.stroke(); }
      px = qx; py = qy; dir += (rng() - 0.5) * 0.6;
    }
  }
  racimo(256, 1280, 250, 40, 58, 1.3);      // hoja menuda (setos y matas)
  // hoja prieta y opaca, la misma para el seto del campo (casa por los bordes)
  x.save(); x.beginPath(); x.rect(512, 1024, 512, 512); x.clip(); x.fillStyle = '#141f0d'; x.fillRect(512, 1024, 512, 512);
  for (let pasada = 0; pasada < 3; pasada++) for (let i = 0; i < 620; i++) { const px = rng() * 512, py = rng() * 512, an = rng() * TAU, L = 26 + rng() * 14, s = pasada ? (rng() < 0.4 ? cla : f) : osc, sem = rng; for (const ox of px < 40 ? [0, 512] : px > 472 ? [0, -512] : [0]) for (const oy of py < 40 ? [0, 512] : py > 472 ? [0, -512] : [0]) hoja(512 + px + ox, 1024 + py + oy, an, L, s, 1.3); }
  x.restore();
  // flores: ramilletes con alguna hoja
  for (const [n, X, Y, C] of [['roja', 1152, 1152, ['#c4161c', '#e0332c', '#a80f18']], ['amarilla', 1408, 1152, ['#f0c020', '#f7d84a', '#dca312']], ['blanca', 1152, 1408, ['#f4f1ea', '#e6e2da', '#ffffff']], ['lila', 1408, 1408, ['#8f5bb0', '#a977c8', '#73449a']]]) {
    for (let i = 0; i < 26; i++) { const a = rng() * TAU, r = 84 * Math.sqrt(rng()); hoja(X + Math.cos(a) * r, Y + Math.sin(a) * r, rng() * TAU, 30, i < 13 ? osc : f, 1.3); }
    for (let i = 0; i < 24; i++) { const a = rng() * TAU, r = 104 * Math.sqrt(rng()), px = X + Math.cos(a) * r, py = Y + Math.sin(a) * r, R = 7 + rng() * 4.5, g = rng() * TAU; x.fillStyle = 'rgba(20,14,8,0.35)'; x.beginPath(); x.arc(px + 1, py + 2, R * 1.5, 0, TAU); x.fill(); for (let k = 0; k < 5; k++) { x.fillStyle = C[(k + i) % 3]; x.beginPath(); x.arc(px + Math.cos(g + k * TAU / 5) * R * 0.85, py + Math.sin(g + k * TAU / 5) * R * 0.85, R * 0.72, 0, TAU); x.fill(); } x.fillStyle = n === 'amarilla' ? '#a86a10' : '#f2d24a'; x.beginPath(); x.arc(px, py, R * 0.32, 0, TAU); x.fill(); }
  }
  // lo transparente se rellena del color medio de su celda (si no, de lejos sale un cerco oscuro) y el borde se endurece
  const D = x.getImageData(0, 0, AW, AH).data;
  for (const [X, Y, W, H] of [[0, 0, 1024, 1024], [1024, 0, 1024, 1024], [0, 1024, 512, 512], [1024, 1024, 256, 256], [1280, 1024, 256, 256], [1024, 1280, 256, 256], [1280, 1280, 256, 256]]) {
    let r = 0, g = 0, b = 0, n = 0; for (let j = Y; j < Y + H; j += 3) for (let i = X; i < X + W; i += 3) { const k = (j * AW + i) * 4; if (D[k + 3] > 200) { r += D[k]; g += D[k + 1]; b += D[k + 2]; n++; } } n = n || 1; r = r / n | 0; g = g / n | 0; b = b / n | 0;
    for (let j = Y; j < Y + H; j++) for (let k = (j * AW + X) * 4, fin = k + W * 4; k < fin; k += 4) { const a = D[k + 3]; if (a < 24) { D[k] = r; D[k + 1] = g; D[k + 2] = b; D[k + 3] = 0; } else { if (a < 250) { const q = (250 - a) / 226 * 0.9; D[k] += (r - D[k]) * q; D[k + 1] += (g - D[k + 1]) * q; D[k + 2] += (b - D[k + 2]) * q; } D[k + 3] = Math.min(255, a * 2); } }
  }
  const seto = lienzo(512, 512); seto.getContext('2d').drawImage(c, 512, 1024, 512, 512, 0, 0, 512, 512);
  const datos = new Uint8Array(D.buffer); for (const q of [c, f, osc, cla]) q.width = q.height = 0;
  return { datos, seto };
}

// ---------- materiales ----------
// La normal «hinchada» vale para las dos caras (three le da la vuelta en la de atrás y salían tarjetas negras) y la hoja deja pasar algo de luz.
// De lejos, la transparencia media de una hoja fina baja del corte y la copa se quedaba en nada: se sube con el nivel de detalle que toca.
export function sombreaHojas(mat) {
  mat.onBeforeCompile = sh => {
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize( vNormal );\nnonPerturbedNormal = normal;')
      .replace('#include <map_fragment>', `#include <map_fragment>
#ifdef USE_MAP
{ vec2 tT = vMapUv * vec2( ${AW}.0, ${AH}.0 ), dX = dFdx( tT ), dY = dFdy( tT ); diffuseColor.a *= 1.0 + 0.28 * clamp( 0.5 * log2( max( dot( dX, dX ), dot( dY, dY ) ) ), 0.0, 6.0 );
  vec3 gN = normalize( cross( dFdx( vViewPosition ), dFdy( vViewPosition ) ) ); diffuseColor.a *= smoothstep( 0.06, 0.3, abs( dot( gN, normalize( vViewPosition ) ) ) ); }      // una tarjeta vista de canto delata el truco: fuera
#endif`)
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= 1.25;');
  };
  mat.customProgramCacheKey = () => 'plantas-hojas';
}
// Sombra de las copas: con claros por los que pasa el sol (si no, cada árbol da una mancha maciza). Los claros se calculan en el plano que ve el sol.
export function materialSombraCopas() {
  const mat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  mat.onBeforeCompile = sh => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vSol;').replace('#include <project_vertex>', '#include <project_vertex>\nvSol = mvPosition.xy;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
varying vec2 vSol;
float azS( vec2 p ) { p = fract( p * vec2( 0.1031, 0.1137 ) ); p += dot( p, p.yx + 33.33 ); return fract( ( p.x + p.y ) * p.x * 7.13 ); }
float ruS( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( azS( i ), azS( i + vec2( 1.0, 0.0 ) ), f.x ), mix( azS( i + vec2( 0.0, 1.0 ) ), azS( i + vec2( 1.0, 1.0 ) ), f.x ), f.y ); }`)
      .replace('#include <alphatest_fragment>', '#include <alphatest_fragment>\nif ( ruS( vSol * 2.2 ) * 0.5 + ruS( vSol * 6.3 + 7.0 ) * 0.5 < 0.44 ) discard;');
  };
  mat.customProgramCacheKey = () => 'plantas-sombra';
  return mat;
}

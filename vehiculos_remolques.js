// vehiculos_remolques.js — remolques ligeros (carga con lona, caravana, caballos, portamotos, barca, equipaje) y moto con sidecar.
// Todo por código. Medidas en tipos_remolques.js (típicas aproximadas).
//   creaConRemolque(tipo, color, op, creaVehiculo) → lo mismo que devuelve creaVehiculo(): grupo, remolque, ponLuces, ponRuedas…
//     creaVehiculo se recibe como argumento para que este archivo no importe vehiculos.js (que es quien lo importa a él).
//     op.colorRemolque: color del remolque (si falta, uno propio de cada figura). Lo demás de op pasa al vehículo que tira.
//   creaRemolque(clave, color) → { grupo, ponLuces, ponRuedas, triangulos }: el remolque suelto, con el origen en el centro de su caja.
//   ponNocheRemolques(f) → 1 noche, 0 día: fuerza de los destellos (llamarla desde ponNoche).
// Delante = +X, izquierda = −Z, arriba = +Y. Luces con las mismas claves que vehiculos.js: pos, freno, nieblaTras, atras, intIzq, intDer.
import * as THREE from 'three';
import { TIPOS_REMOLQUES, REMOLQUES } from './tipos_remolques.js?v=a23258bed3';

const DL = THREE.DoubleSide, V3 = (x, y, z) => new THREE.Vector3(x, y, z), PI = Math.PI;
const _c = new THREE.Color();
const rgb = (c, f = 1) => { _c.set(c); return [_c.r * f, _c.g * f, _c.b * f]; };
const NEGRO = 0x17191c, GOMA = 0x121315, ZINC = 0xa9afb5, ACERO = 0x3a3e43, ALU = 0xc3c7cb, BLANCO = 0xf0f0ec, VIDRIO = 0x10161b, ROJO = 0xc01418, AMBAR = 0xd87a08;

// ---------- Materiales compartidos ----------
const MAT = {}, mat = (k, f) => MAT[k] || (MAT[k] = f());
const std = o => new THREE.MeshStandardMaterial({ side: DL, vertexColors: true, ...o });
const CUBOS = {
  mate: () => mat('mate', () => std({ roughness: 0.78, metalness: 0.05 })),
  laca: () => mat('laca', () => std({ roughness: 0.32, metalness: 0.05 })),
  metal: () => mat('metal', () => std({ roughness: 0.42, metalness: 0.7 })),
  vidrio: () => mat('vidrio', () => std({ roughness: 0.08, metalness: 0.2 })),
  reflec: () => mat('reflec', () => std({ roughness: 0.25, metalness: 0.1, emissive: 0x1a0202 })),
  pinta: color => mat('pinta' + color, () => std({ color, roughness: 0.34, metalness: 0.12 })),      // color de la figura, lacado
  lona: color => mat('lona' + color, () => std({ color, roughness: 0.88, metalness: 0 })),           // color de la figura, tela
};
const luzOff = () => mat('luzOff', () => std({ color: 0xa0a0a0, roughness: 0.25, metalness: 0.3 }));
const luzOn = () => mat('luzOn', () => new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, side: DL }));
const TL = {
  posB: { c: rgb(0xffffff, 3), halo: 0xfff4dc, op: 0.5, dia: 0.4 },
  roja: { c: rgb(0xb00c0c), halo: 0xff1400, op: 0.4, dia: 0.5 },
  freno: { c: rgb(0xff2a12, 2.6), halo: 0xff2410, op: 1, dia: 1 },
  niebla: { c: rgb(0xff1400, 2.4), halo: 0xff1000, op: 1, dia: 1 },
  ambar: { c: rgb(0xff9d00), halo: 0xff9000, op: 0.9, dia: 0.85 },
  atras: { c: rgb(0xffffff, 3), halo: 0xffffff, op: 0.8, dia: 0.45 },
};
const DE_CLAVE = { pos: 'roja', freno: 'freno', nieblaTras: 'niebla', atras: 'atras', intIzq: 'ambar', intDer: 'ambar' };
let NOCHE = 1, _tex = null;
const fHalo = tl => TL[tl].op * (TL[tl].dia + (1 - TL[tl].dia) * NOCHE);
function texHalo() {
  if (_tex) return _tex;
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.18, 'rgba(255,255,255,.55)'); g.addColorStop(0.5, 'rgba(255,255,255,.12)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  return (_tex = new THREE.CanvasTexture(c));
}
const matHalo = tl => mat('halo:' + tl, () => new THREE.SpriteMaterial({ map: texHalo(), color: TL[tl].halo, opacity: fHalo(tl), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
export function ponNocheRemolques(f) { NOCHE = Math.min(1, Math.max(0, +f || 0)); for (const tl in TL) if (MAT['halo:' + tl]) MAT['halo:' + tl].opacity = fHalo(tl); }
// Placa de muestra, sin número: blanca (la del vehículo que tira) o roja (la propia del remolque), como la del semirremolque
const matPlaca = roja => mat('placa' + roja, () => {
  const c = document.createElement('canvas'); c.width = 520; c.height = 110;
  const x = c.getContext('2d');
  x.fillStyle = roja ? '#c3161c' : '#f3f3ee'; x.fillRect(0, 0, 520, 110);
  if (!roja) { x.fillStyle = '#1b3f94'; x.fillRect(0, 0, 44, 110); }
  x.strokeStyle = '#111'; x.lineWidth = 5; x.strokeRect(4, 4, 512, 102);
  x.fillStyle = '#0c0c0c'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '700 58px "Arial Narrow", Arial, sans-serif';
  x.fillText('MUESTRA', roja ? 260 : 282, 58, 430);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return new THREE.MeshStandardMaterial({ map: t, roughness: 0.45 });
});

// ---------- Geometría ----------
function une(partes) {
  let n = 0; for (const p of partes) n += p.geo.index ? p.geo.index.count : p.geo.attributes.position.count;
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3), v = V3(0, 0, 0), nm = new THREE.Matrix3();
  let k = 0;
  for (const { geo, m, c } of partes) {
    const P = geo.attributes.position, N = geo.attributes.normal, ix = geo.index, num = ix ? ix.count : P.count;
    nm.getNormalMatrix(m);
    for (let i = 0; i < num; i++, k += 3) {
      const j = ix ? ix.getX(i) : i;
      v.fromBufferAttribute(P, j).applyMatrix4(m); pos[k] = v.x; pos[k + 1] = v.y; pos[k + 2] = v.z;
      v.fromBufferAttribute(N, j).applyMatrix3(nm).normalize(); nor[k] = v.x; nor[k + 1] = v.y; nor[k + 2] = v.z;
      col[k] = c[0]; col[k + 1] = c[1]; col[k + 2] = c[2];
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.computeBoundingSphere();
  return g;
}
// caja de cantos redondeados
function geoCaja(sx, sy, sz, r) {
  if (r <= 0.01) return new THREE.BoxGeometry(sx, sy, sz);      // piezas pequeñas: caja sencilla de 12 triángulos
  const g = new THREE.BoxGeometry(2, 2, 2, 3, 3, 3), P = g.attributes.position, N = g.attributes.normal, v = V3(0, 0, 0);
  r = Math.min(r, sx / 2, sy / 2, sz / 2);
  const t = a => Math.sign(a) * Math.max(0, (Math.abs(a) - 1 / 3) * 1.5);
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), y = P.getY(i), z = P.getZ(i); v.set(t(x), t(y), t(z)).normalize();
    P.setXYZ(i, Math.sign(x) * (sx / 2 - r) + v.x * r, Math.sign(y) * (sy / 2 - r) + v.y * r, Math.sign(z) * (sz / 2 - r) + v.z * r); N.setXYZ(i, v.x, v.y, v.z);
  }
  return g;
}
// superficie que pasa por una lista de secciones (cada una, la misma cantidad de puntos [x, y, z])
function geoPiel(secs) {
  const m = secs[0].length, pos = [], idx = [];
  for (const s of secs) for (const p of s) pos.push(p[0], p[1], p[2]);
  for (let i = 0; i + 1 < secs.length; i++) for (let j = 0; j + 1 < m; j++) { const a = i * m + j, b = a + m; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}
function rectRed(w, h, r) {
  const f = new THREE.Shape(), a = w / 2, b = h / 2; r = Math.min(r, a, b);
  f.moveTo(-a + r, -b); f.lineTo(a - r, -b); f.quadraticCurveTo(a, -b, a, -b + r); f.lineTo(a, b - r); f.quadraticCurveTo(a, b, a - r, b);
  f.lineTo(-a + r, b); f.quadraticCurveTo(-a, b, -a, b - r); f.lineTo(-a, -b + r); f.quadraticCurveTo(-a, -b, -a + r, -b);
  return f;
}
class Obra {
  constructor() { this.cubos = {}; this.luces = {}; this.halos = []; this.ruedas = []; this.placas = []; }
  pon(cubo, color, geo, m) { (this.cubos[cubo] || (this.cubos[cubo] = [])).push({ geo, m: m || new THREE.Matrix4(), c: rgb(color) }); return this; }
  caja(cubo, color, x, y, z, sx, sy, sz, r = 0.01, giro) {
    const m = giro ? new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...giro)) : new THREE.Matrix4();
    return this.pon(cubo, color, geoCaja(sx, sy, sz, r), m.setPosition(x, y, z));
  }
  tubo(cubo, color, a, b, r, lados = 10, rb = r) {
    const A = V3(...a), d = V3(...b).sub(A), L = d.length();
    return this.pon(cubo, color, new THREE.CylinderGeometry(rb, r, L, lados), new THREE.Matrix4().compose(A.addScaledVector(d, 0.5), new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), d.normalize()), V3(1, 1, 1)));
  }
  bola(cubo, color, x, y, z, a, b = a, c = a) { return this.pon(cubo, color, new THREE.SphereGeometry(1, 14, 10), new THREE.Matrix4().makeScale(a, b, c).setPosition(x, y, z)); }
  // chapa fina con forma, mirando a un costado (cara 'z', lado s) o a delante/detrás (cara 'x', lado s)
  chapa(cubo, color, forma, cara, s, x, y, z, grueso = 0.012, incl = 0) {
    const g = new THREE.ExtrudeGeometry(forma, { depth: grueso, bevelEnabled: false, curveSegments: 5 });
    const m = new THREE.Matrix4().makeRotationY(cara === 'z' ? (s > 0 ? 0 : PI) : (s > 0 ? PI / 2 : -PI / 2)); if (incl) m.multiply(new THREE.Matrix4().makeRotationX(incl));
    return this.pon(cubo, color, g, m.setPosition(x, y, z));
  }
  // ventana acrílica: marco y cristal oscuro
  ventana(cara, s, x, y, z, w, h, incl = 0, r = 0.08) {
    this.chapa('mate', NEGRO, rectRed(w + 0.05, h + 0.05, r + 0.02), cara, s, x, y, z, 0.014, incl);
    return this.chapa('vidrio', VIDRIO, rectRed(w, h, r), cara, s, x, y, z, 0.024, incl);
  }
  // luz trasera (cara −X) o delantera (cara +X): una pastilla de cantos redondos con su destello
  luz(clave, x, y, z, w, h, tam = 0.5, dir = -1, tl = DE_CLAVE[clave]) {
    (this.luces[clave] || (this.luces[clave] = [])).push({ geo: geoCaja(0.03, h, w, 0.012), m: new THREE.Matrix4().makeTranslation(x, y, z), c: TL[tl].c });
    if (tam) this.halos.push({ clave, tl, p: [x + dir * 0.06, y, z], tam });
    return this;
  }
  triangulo(x, y, z, l = 0.15) {      // catadióptrico triangular con la punta hacia arriba
    const f = new THREE.Shape(), h = l * 0.866; f.moveTo(-l / 2, -h / 3); f.lineTo(l / 2, -h / 3); f.lineTo(0, h * 2 / 3); f.closePath();
    const q = new THREE.Shape(), k = l * 1.18, j = k * 0.866; q.moveTo(-k / 2, -j / 3); q.lineTo(k / 2, -j / 3); q.lineTo(0, j * 2 / 3); q.closePath();
    this.chapa('mate', NEGRO, q, 'x', -1, x, y, z, 0.006); return this.chapa('reflec', ROJO, f, 'x', -1, x, y, z, 0.012);
  }
  // juego trasero completo a los dos lados. zz: del centro al borde de fuera del piloto
  trasera(x, y, zz, o = {}) {
    const a = 0.105, h = o.h || 0.1;
    for (const s of [-1, 1]) {
      const z = i => s * (zz - a * (i + 0.5));
      this.caja('mate', NEGRO, x + 0.022, y, s * (zz - a * 2), 0.04, h + 0.03, a * 4 + 0.03, 0.012);
      this.luz(s < 0 ? 'intIzq' : 'intDer', x, y, z(0), a - 0.008, h, 0.55); this.luz('freno', x, y, z(1), a - 0.008, h, 0.95); this.luz('pos', x, y, z(2), a - 0.008, h, 0.42);
      if (s < 0) this.luz('nieblaTras', x, y, z(3), a - 0.008, h, 1.1); else this.luz('atras', x, y, z(3), a - 0.008, h, 0.5);
      this.triangulo(x + (o.dxTri || 0), y + (o.yTri ?? 0.17), s * (zz - (o.zTri ?? 0.12)));
    }
    // Placas (Reglamento General de Vehículos, anexo XVIII, I.A.c y III.4): con más de 750 kg de masa máxima, la suya, roja y en el
    // centro, y a la derecha otra con la matrícula del vehículo que tira; hasta 750 kg, una sola, igual que la del vehículo que tira.
    this.placas.push({ x: x - 0.004 + (o.dxPl || 0), y: o.yPl ?? y, z: o.zPl || 0, roja: !!o.roja });
    if (o.roja) { const [px, py, pz] = o.placa2; this.placas.push({ x: px - 0.016, y: py, z: pz, roja: false }); this.caja('mate', NEGRO, px, py, pz, 0.03, 0.13, 0.54, 0.008); }
    this.caja('mate', NEGRO, x + 0.014 + (o.dxPl || 0), o.yPl ?? y, o.zPl || 0, 0.03, 0.13, 0.54, 0.008);
    return this.caja('mate', NEGRO, x - 0.012 + (o.dxPl || 0), (o.yPl ?? y) + 0.078, o.zPl || 0, 0.05, 0.022, 0.16, 0.008);      // alumbrado de la placa
  }
  // catadióptricos: blancos delante, ámbar a los lados
  catas(xd, y, zd, xs, zs) {
    for (const s of [-1, 1]) { this.caja('reflec', 0xe8e8e8, xd, y, s * zd, 0.012, 0.04, 0.09, 0.005); for (const x of xs) this.caja('reflec', AMBAR, x, y, s * zs, 0.09, 0.04, 0.012, 0.005); }
    return this;
  }
  rueda(x, z, r, w, blanca) { for (const s of [-1, 1]) this.ruedas.push({ x, z: s * z, r, w, s, blanca: !!blanca }); return this; }
  guardabarros(x, z, r, w, color = NEGRO, cubo = 'mate') {
    for (const s of [-1, 1]) {
      const secs = []; for (let i = 0; i <= 14; i++) { const a = (8 + 164 * i / 14) * PI / 180, q = r + 0.06; secs.push([[-w / 2, -0.03], [-w / 2, 0], [-w / 4, 0.012], [w / 4, 0.012], [w / 2, 0], [w / 2, -0.03]].map(([dz, dr]) => [x + Math.cos(a) * (q + dr), r + Math.sin(a) * (q + dr), s * z + dz])); }
      this.pon(cubo, color, geoPiel(secs));
    }
    return this;
  }
  // lanza en V, cabezal de enganche, rueda jockey, freno y cable. xb: la bola; x1: frente de la caja; z1: apertura en la caja
  lanza(xb, x1, z1, y = 0.45, recta = false) {
    if (recta) this.caja('metal', ZINC, (xb + x1) / 2 - 0.15, y - 0.02, 0, xb - x1 + 0.1, 0.08, 0.07, 0.008);
    else for (const s of [-1, 1]) this.tubo('metal', ZINC, [x1 - 0.25, y - 0.02, s * z1], [xb - 0.28, y - 0.01, s * 0.035], 0.032, 8);
    this.caja('metal', ZINC, xb - 0.2, y, 0, 0.26, 0.075, 0.085, 0.02); this.bola('mate', NEGRO, xb, y + 0.012, 0, 0.055, 0.05, 0.05);
    this.tubo('mate', NEGRO, [xb - 0.05, y + 0.05, 0], [xb - 0.24, y + 0.12, 0], 0.012, 8);                                       // empuñadura del cabezal
    this.tubo('mate', ROJO, [xb - 0.34, y + 0.04, 0.03], [xb - 0.42, y + 0.3, 0.03], 0.013, 8);                                    // freno de estacionamiento
    const xj = xb - 0.46; this.tubo('metal', ALU, [xj, y - 0.12, -0.1], [xj, y + 0.36, -0.1], 0.026, 10); this.caja('metal', ZINC, xj, y, -0.06, 0.06, 0.07, 0.09, 0.01);
    this.tubo('metal', ALU, [xj, y + 0.36, -0.1], [xj + 0.1, y + 0.4, -0.1], 0.009, 6); this.tubo('mate', GOMA, [xj, y - 0.16, -0.125], [xj, y - 0.16, -0.075], 0.085, 16);      // rueda jockey recogida
    let a = [xb - 0.28, y + 0.05, -0.03]; for (let i = 1; i <= 6; i++) { const t = i / 6, b = [xb - 0.28 + 0.42 * t, y + 0.05 - 0.13 * Math.sin(PI * t), -0.03 - 0.05 * t]; this.tubo('mate', NEGRO, a, b, 0.008, 6); a = b; }      // cable de luces
    return this;
  }
  cierra() {
    const geos = {}, luces = {}; for (const k in this.cubos) geos[k] = une(this.cubos[k]); for (const k in this.luces) luces[k] = une(this.luces[k]);
    this.cubos = this.luces = null; return { geos, luces, halos: this.halos, ruedas: this.ruedas, placas: this.placas };
  }
}
const RUEDA = {};
function geoRueda(r, w, blanca) {      // eje en Z, cara de fuera hacia +Z
  const k = [r, w, blanca].join(); if (RUEDA[k]) return RUEDA[k];
  const h = w / 2, l = r * 0.62, P = (a, b) => new THREE.Vector2(a, b), L = [], eje = new THREE.Matrix4().makeRotationX(PI / 2);
  const pts = [P(l, -h * 0.85), P(l + 0.02, -h), P(r * 0.9, -h), P(r * 0.98, -h * 0.82), P(r, -h * 0.6)];
  for (const a of [-0.32, 0.02, 0.36]) pts.push(P(r, h * (a - 0.06)), P(r - 0.008, h * (a - 0.05)), P(r - 0.008, h * (a + 0.05)), P(r, h * (a + 0.06)));
  pts.push(P(r, h * 0.6), P(r * 0.98, h * 0.82), P(r * 0.9, h), P(l + 0.02, h), P(l, h * 0.85));
  const pon = (geo, c, m = eje) => L.push({ geo, m, c: rgb(c) }), LL = blanca ? 0xe4e5e2 : 0xa7abb0;
  pon(new THREE.LatheGeometry(pts, 30), GOMA);
  pon(new THREE.LatheGeometry([P(l * 0.98, -h * 0.8), P(l * 0.98, h * 0.3)], 24), 0x2a2c2f);
  pon(new THREE.LatheGeometry([P(l, h * 0.86), P(l * 0.95, h * 0.9), P(l * 0.88, h * 0.62), P(l * 0.6, h * 0.45), P(l * 0.42, h * 0.62), P(l * 0.26, h * 0.66), P(l * 0.24, h * 0.95), P(0.001, h * 1.0)].reverse(), 24), LL);
  for (let i = 0; i < 5; i++) {
    const a = i / 5 * 2 * PI, b = a + PI / 5, T = (q, e, z) => new THREE.Matrix4().makeTranslation(Math.cos(q) * e, Math.sin(q) * e, z).multiply(eje);
    pon(new THREE.CylinderGeometry(0.011, 0.011, 0.03, 6), 0x6a6d70, T(a, l * 0.42, h * 0.66)); pon(new THREE.CylinderGeometry(l * 0.13, l * 0.13, 0.012, 10), 0x0d0e0f, T(b, l * 0.73, h * 0.56));
  }
  return (RUEDA[k] = une(L));
}
// Sombreado suave en las curvas: cada vértice promedia las caras vecinas que forman con la suya menos de «grados»
function suaviza(g, grados = 38) {
  const P = g.attributes.position, N = g.attributes.normal, tope = Math.cos(grados * PI / 180), sitio = new Map(), F = [], a = V3(0, 0, 0), b = V3(0, 0, 0), d = V3(0, 0, 0);
  const clave = i => Math.round(P.getX(i) * 2e3) + '|' + Math.round(P.getY(i) * 2e3) + '|' + Math.round(P.getZ(i) * 2e3);
  for (let i = 0; i < P.count; i += 3) {
    a.fromBufferAttribute(P, i); b.fromBufferAttribute(P, i + 1).sub(a); d.fromBufferAttribute(P, i + 2).sub(a);
    const n = b.clone().cross(d), area = n.length(); n.normalize(); F.push({ n, area });
    for (let k = 0; k < 3; k++) { const q = clave(i + k); if (!sitio.has(q)) sitio.set(q, []); sitio.get(q).push(i / 3); }
  }
  for (let i = 0; i < P.count; i++) {
    const n = F[Math.floor(i / 3)].n; a.set(0, 0, 0);
    for (const k of sitio.get(clave(i))) if (F[k].area > 1e-12 && F[k].n.dot(n) > tope) a.addScaledVector(F[k].n, F[k].area);
    if (a.length() > 1e-9) { a.normalize(); N.setXYZ(i, a.x, a.y, a.z); }
  }
  return g;
}
// perfil lateral de una caja: esquinas [x, y, radio] por encima, de detrás a delante, con pasos de rueda; extruido a lo ancho con canto suave
function perfil(arriba, y0, arcos, ancho, bisel = 0.05) {
  const f = new THREE.Shape(), Q = [[arriba[0][0], y0, 0], ...arriba, [arriba[arriba.length - 1][0], y0, 0]];
  f.moveTo(Q[0][0], y0);
  for (let i = 1; i + 1 < Q.length; i++) {
    const [p, q, r] = [Q[i - 1], Q[i], Q[i + 1]], hacia = (o, k) => { const L = Math.hypot(o[0] - q[0], o[1] - q[1]) || 1, m = Math.min(k, L * 0.499); return [q[0] + (o[0] - q[0]) * m / L, q[1] + (o[1] - q[1]) * m / L]; };
    if (!q[2]) { f.lineTo(q[0], q[1]); continue; }
    const A = hacia(p, q[2]), B = hacia(r, q[2]), n = 7; f.lineTo(A[0], A[1]);
    for (let k = 1; k <= n; k++) { const t = k / n, u = 1 - t; f.lineTo(u * u * A[0] + 2 * u * t * q[0] + t * t * B[0], u * u * A[1] + 2 * u * t * q[1] + t * t * B[1]); }
  }
  f.lineTo(Q[Q.length - 1][0], y0);
  for (const [xc, yc, r] of [...arcos].sort((a, b) => b[0] - a[0])) { const e = Math.asin(Math.min(1, (y0 - yc) / r)); for (let i = 0; i <= 14; i++) { const a = e + (PI - 2 * e) * i / 14; f.lineTo(xc + Math.cos(a) * r, yc + Math.sin(a) * r); } }
  f.closePath();
  return suaviza(new THREE.ExtrudeGeometry(f, { depth: ancho - 2 * bisel, bevelEnabled: true, bevelThickness: bisel, bevelSize: bisel, bevelOffset: -bisel, bevelSegments: 3, curveSegments: 6 }).translate(0, 0, -ancho / 2 + bisel));
}

// ---------- Remolque ligero de carga con lona ----------
function dibCarga(P, R) {
  const L2 = R.L / 2, xb = L2 - R.del, xe = xb - R.eje, r = 0.29, B = 1.12, y0 = 0.5, y1 = 0.92, x0 = -L2 + 0.06;
  P.lanza(xb, L2, 0.4, 0.45); P.rueda(xe, 0.665, r, 0.17); P.guardabarros(xe, 0.665, r, 0.21);
  P.tubo('metal', ACERO, [xe, r, -0.6], [xe, r, 0.6], 0.03); for (const s of [-1, 1]) P.caja('metal', ZINC, xe + 0.12, 0.4, s * 0.5, 0.42, 0.07, 0.05, 0.01, [0, 0, 0.35]);
  for (const s of [-1, 1]) P.caja('metal', ZINC, 0, 0.46, s * 0.42, R.L - 0.1, 0.08, 0.05);
  P.caja('mate', 0x5a4a38, 0, y0, 0, R.L - 0.08, 0.025, B);      // piso de tablero
  for (const s of [-1, 1]) {
    P.caja('metal', ZINC, 0, (y0 + y1) / 2, s * B / 2, R.L - 0.08, y1 - y0, 0.022, 0.006);
    for (const y of [0.6, 0.71, 0.82]) P.caja('metal', ALU, 0, y, s * (B / 2 + 0.012), R.L - 0.2, 0.022, 0.012, 0.005);      // nervios de la chapa
    for (const x of [-L2 + 0.07, L2 - 0.07]) P.caja('metal', ALU, x, (y0 + y1) / 2, s * (B / 2), 0.05, y1 - y0 + 0.03, 0.05, 0.01);
    for (const x of [x0 + 0.02]) P.caja('mate', NEGRO, x - 0.02, 0.84, s * (B / 2 - 0.1), 0.03, 0.09, 0.05, 0.01);             // cierres del portón
  }
  P.caja('metal', ZINC, L2 - 0.05, (y0 + y1) / 2, 0, 0.022, y1 - y0, B, 0.006); P.caja('metal', ZINC, x0, (y0 + y1) / 2, 0, 0.022, y1 - y0, B, 0.006);
  // lona: tres arcos, con la tela algo hundida entre ellos y pliegues abajo
  const secs = [], n = 30, m = 26, a = B / 2 + 0.022, yb = y1 - 0.07, H = R.H - yb, xa = -L2 + 0.03, xz = L2 - 0.02;
  for (let i = 0; i <= n; i++) {
    const t = i / n, x = xa + (xz - xa) * t, punta = Math.min(1, Math.min(t, 1 - t) * 14 + 0.86), hunde = 0.02 * Math.sin(t * PI * 3) ** 2, q = [];
    for (let j = 0; j <= m; j++) {
      const u = j / m * 2 - 1, k = Math.min(1, Math.abs(u) * 1.7), lado = Math.max(0, Math.abs(u) - 0.588) / 0.412;      // 0: arriba; 1: borde de abajo
      const redondo = k ** 4, z = Math.sign(u) * a * (lado > 0 ? 1 : 1 - (1 - k) ** 1.25) * (lado > 0 ? 1 : 1), y = lado > 0 ? yb + (H - 0.17) * (1 - lado) : yb + H - 0.17 * redondo;
      q.push([x, y * 1 - (hunde * (1 - lado)) - (1 - punta) * 0.25 * (1 - lado), z * (lado > 0 ? 1 + 0.008 * Math.sin(x * 26) * lado - hunde * 0.6 * (1 - lado) : 1)]);
    }
    secs.push(q);
  }
  P.pon('lona', 0xffffff, geoPiel(secs));
  for (const s of [secs[0], secs[n]]) P.pon('lona', 0xf2f2f2, geoPiel([s, s.map(p => [p[0], yb, p[2]])]));
  for (const s of [-1, 1]) for (let i = 0; i < 10; i++) {      // goma en zigzag con sus ojales y ganchos
    const xa1 = xa + 0.1 + i * (R.L - 0.25) / 10, xb1 = xa1 + (R.L - 0.25) / 20, xc = xa1 + (R.L - 0.25) / 10, z = s * (a + 0.014);
    P.tubo('mate', NEGRO, [xa1, yb + 0.035, z], [xb1, yb - 0.05, z], 0.005, 5); P.tubo('mate', NEGRO, [xb1, yb - 0.05, z], [xc, yb + 0.035, z], 0.005, 5);
    P.caja('metal', ALU, xa1, yb + 0.035, z, 0.028, 0.028, 0.008, 0.004); P.caja('mate', NEGRO, xb1, yb - 0.055, z, 0.018, 0.03, 0.02, 0.005);
  }
  P.caja('metal', ZINC, -L2 + 0.04, 0.44, 0, 0.05, 0.1, R.W - 0.04, 0.01);
  P.trasera(-L2, 0.44, R.W / 2 - 0.02, { h: 0.09, yTri: 0.16, zTri: 0.3, dxTri: 0.046 });
  P.catas(L2 - 0.03, 0.55, 0.5, [L2 - 0.25, -L2 + 0.35], B / 2 + 0.018);
  for (const s of [-1, 1]) P.luz('pos', xe + r + 0.09, 0.42, s * 0.73, 0.05, 0.035, 0.18, 1, 'posB');
}

// ---------- Caravana ----------
function dibCaravana(P, R) {
  const L2 = R.L / 2, xb = L2 - R.del, xe = xb - R.eje, r = 0.33, W2 = R.W / 2, y0 = 0.45, H = R.H - 0.07;
  P.lanza(xb, L2, 0.55, 0.45);
  const arr = [[-L2, 1.5, 0], [-L2 + 0.02, H - 0.02, 0.38], [L2 - 1.05, H, 0.9], [L2 - 0.3, 1.86, 0.5], [L2, 1.12, 0.45]];
  P.pon('laca', BLANCO, perfil(arr, y0, [[xe, r, r + 0.07]], R.W, 0.06));
  P.caja('mate', 0x0c0d0e, 0, y0 - 0.03, 0, R.L - 0.3, 0.06, R.W - 0.2);
  for (const s of [-1, 1]) {
    const z = s * (W2 - 0.002);
    P.chapa('pinta', 0xffffff, rectRed(R.L - 0.5, 0.15, 0.05), 'z', s, 0, 1.0, z, 0.005); P.chapa('mate', 0x8c9299, rectRed(R.L - 0.5, 0.03, 0.012), 'z', s, 0, 0.89, z, 0.005);
    P.chapa('metal', ALU, rectRed(R.L - 1.6, 0.03, 0.01), 'z', s, -0.55, H - 0.13, z, 0.03);      // guía del toldo
    for (const [a, b] of [[-L2 + 0.06, xe - r - 0.13], [xe + r + 0.13, L2 - 0.08]]) P.chapa('mate', 0xd9d9d5, rectRed(b - a, 0.09, 0.03), 'z', s, (a + b) / 2, y0 + 0.06, z, 0.012);      // faldón, cortado en el paso de rueda
    const arco = []; const e0 = Math.asin((y0 - r) / (r + 0.11)); for (let i = 0; i <= 16; i++) { const a = e0 + (PI - 2 * e0) * i / 16; arco.push([0, 1].map(k => [xe + Math.cos(a) * (r + 0.06 + k * 0.05), r + Math.sin(a) * (r + 0.06 + k * 0.05), z + s * 0.008])); }
    P.pon('mate', 0x4a4e53, geoPiel(arco));
  }
  P.rueda(xe, W2 - 0.12, r, 0.185, true); P.tubo('metal', ACERO, [xe, r, -W2 + 0.2], [xe, r, W2 - 0.2], 0.04);
  // izquierda: dos ventanas, rejillas del frigorífico y toma de luz; derecha: puerta (a la acera), ventana y escalón
  P.ventana('z', -1, 1.0, 1.62, -W2, 1.05, 0.55); P.ventana('z', -1, -1.65, 1.62, -W2, 0.85, 0.55); P.ventana('z', 1, 1.25, 1.62, W2, 1.05, 0.55); P.ventana('z', 1, -2.03, 1.62, W2, 0.62, 0.55);
  for (const y of [1.25, 1.78]) { P.chapa('mate', 0xe2e2de, rectRed(0.42, 0.2, 0.02), 'z', -1, -0.4, y, -W2, 0.012); for (let i = 0; i < 5; i++) P.caja('mate', 0x8f9295, -0.4, y - 0.066 + i * 0.033, -W2 - 0.014, 0.37, 0.01, 0.01, 0.002); }
  P.chapa('mate', 0x6b7076, rectRed(0.62, 1.74, 0.07), 'z', 1, -1.2, 1.38, W2, 0.004); P.chapa('laca', BLANCO, rectRed(0.59, 1.71, 0.06), 'z', 1, -1.2, 1.38, W2, 0.014);
  P.ventana('z', 1, -1.2, 1.82, W2 + 0.012, 0.34, 0.44, 0, 0.05); P.caja('mate', NEGRO, -0.96, 1.32, W2 + 0.03, 0.05, 0.12, 0.04); P.caja('metal', ALU, -1.2, 0.4, W2 - 0.1, 0.5, 0.03, 0.2);
  P.chapa('mate', 0xe2e2de, rectRed(0.6, 0.3, 0.03), 'z', -1, -1.7, 0.7, -W2, 0.01);
  // delante: ventana inclinada y cofre del gas; detrás: ventana, asas y paragolpes
  P.ventana('x', 1, L2 - 0.135, 1.5, 0, 1.55, 0.5, -0.385, 0.1); P.caja('laca', BLANCO, L2 + 0.2, 0.68, 0, 0.42, 0.42, 1.15, 0.1); P.caja('mate', 0x6b7076, L2 + 0.2, 0.75, 0, 0.427, 0.012, 1.157, 0.005);
  P.ventana('x', -1, -L2 + 0.012, 1.68, 0, 1.45, 0.5, -0.02, 0.1); P.chapa('pinta', 0xffffff, rectRed(R.W - 0.35, 0.16, 0.05), 'x', -1, -L2, 1.17, 0, 0.008);
  for (const s of [-1, 1]) { P.tubo('mate', 0xd0d0cc, [-L2 - 0.045, 0.95, s * 0.86], [-L2 - 0.045, 1.25, s * 0.86], 0.014); for (const y of [0.95, 1.25]) P.tubo('mate', 0xd0d0cc, [-L2, y, s * 0.86], [-L2 - 0.045, y, s * 0.86], 0.014); }
  P.caja('mate', 0xd9d9d5, -L2 - 0.01, 0.62, 0, 0.1, 0.27, R.W - 0.06, 0.04);
  P.caja('mate', 0xe6e6e2, 0.55, H + 0.03, 0, 0.7, 0.08, 0.5, 0.03); P.caja('vidrio', 0x3a4248, -1.5, H + 0.03, 0, 0.45, 0.07, 0.45, 0.03); P.tubo('mate', 0xd9d9d5, [-0.4, H - 0.03, -0.6], [-0.4, H + 0.06, -0.6], 0.05, 12);
  for (const x of [-L2 + 0.35, L2 - 0.45]) for (const s of [-1, 1]) P.caja('metal', ZINC, x, 0.38, s * 0.75, 0.5, 0.045, 0.05, 0.01, [0, 0, 0.05]);      // patas estabilizadoras recogidas
  P.trasera(-L2 - 0.07, 0.64, W2 - 0.1, { h: 0.13, yTri: 0.0, zTri: 0.58, yPl: 0.62, roja: true, placa2: [-L2 - 0.02, 0.86, 0.55] });
  P.catas(L2 + 0.005, 0.6, 0.9, [1.7, -0.8, -2.3], W2 + 0.014);
  for (const s of [-1, 1]) { P.luz('pos', L2 - 0.5, 2.1, s * (W2 - 0.16), 0.09, 0.035, 0.22, 1, 'posB'); P.luz('pos', -L2 + 0.06, H - 0.24, s * (W2 - 0.14), 0.09, 0.035, 0.22); }
  P.caja('mate', 0x5c0a0c, -L2 + 0.025, 2.08, 0, 0.04, 0.035, 0.45); P.luz('freno', -L2 + 0.0, 2.08, 0, 0.42, 0.028, 0.5);
}

// ---------- Remolque de caballos ----------
function dibCaballos(P, R) {
  const L2 = R.L / 2, xb = L2 - R.del, xe = xb - R.eje, r = 0.31, B = 1.6, B2 = B / 2, y0 = 0.42, H = R.H - 0.02;
  P.lanza(xb, L2, 0.5, 0.45);
  const f = new THREE.Shape(); f.moveTo(-L2, y0); f.lineTo(-L2, 1.5); f.lineTo(L2 - 0.16, 1.5); f.quadraticCurveTo(L2, 1.1, L2, 0.85); f.lineTo(L2 - 0.06, y0); f.closePath();
  P.pon('pinta', 0xffffff, suaviza(new THREE.ExtrudeGeometry(f, { depth: B - 0.06, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelOffset: -0.03, bevelSegments: 3, curveSegments: 10 }).translate(0, 0, -B2 + 0.03)));
  P.pon('laca', BLANCO, perfil([[-L2 + 0.02, 1.7, 0], [-L2 + 0.05, H, 0.22], [L2 - 0.75, H - 0.04, 0.8], [L2 - 0.16, 1.6, 0.35]], 1.49, [], B + 0.03, 0.09));      // techo de poliéster
  for (const s of [-1, 1]) {
    const z = s * B2;
    P.chapa('metal', ALU, rectRed(R.L - 0.1, 0.05, 0.01), 'z', s, 0, 1.5, z, 0.022); P.chapa('metal', ALU, rectRed(R.L - 0.1, 0.07, 0.01), 'z', s, 0, y0 + 0.04, z, 0.018);
    for (const y of [0.72, 0.98, 1.24]) P.chapa('mate', 0x1e2124, rectRed(R.L - 0.24, 0.008, 0.003), 'z', s, 0, y, z, 0.003);      // juntas de los paneles
    P.ventana('z', s, 0.55, 1.78, s * (B2 + 0.012), 0.62, 0.26, 0, 0.06);
    P.tubo('metal', ALU, [-L2 + 0.06, 0.6, s * (B2 + 0.03)], [-L2 + 0.06, 1.45, s * (B2 + 0.03)], 0.014, 8);
    P.caja('metal', ZINC, xe, 0.4, s * (B2 - 0.12), 1.5, 0.09, 0.07);
  }
  P.chapa('mate', 0x1e2124, rectRed(0.62, 1.32, 0.05), 'z', 1, L2 - 0.62, 1.12, B2, 0.004); P.chapa('laca', BLANCO, rectRed(0.59, 1.29, 0.04), 'z', 1, L2 - 0.62, 1.12, B2, 0.012); P.caja('mate', NEGRO, L2 - 0.86, 1.1, B2 + 0.025, 0.04, 0.12, 0.03);      // puerta de servicio
  for (const x of [xe - 0.36, xe + 0.36]) { P.rueda(x, B2 + 0.1, r, 0.17); P.guardabarros(x, B2 + 0.1, r, 0.2, ZINC, 'metal'); P.tubo('metal', ACERO, [x, r, -B2], [x, r, B2], 0.035); }
  // trasera: rampa cerrada con sus nervios, bisagras y cierres; encima, hueco con lona enrollada
  P.chapa('mate', 0x26292d, rectRed(B - 0.1, 1.06, 0.03), 'x', -1, -L2, 1.0, 0, 0.02); P.chapa('pinta', 0xffffff, rectRed(B - 0.16, 1.0, 0.03), 'x', -1, -L2, 1.0, 0, 0.034);
  P.chapa('mate', 0x0d0f11, rectRed(B - 0.2, 0.5, 0.06), 'x', -1, -L2 + 0.03, 1.82, 0, 0.02); P.tubo('lona', 0x9a9a9a, [-L2 + 0.0, 2.07, -B2 + 0.11], [-L2 + 0.0, 2.07, B2 - 0.11], 0.045, 12); for (const s of [-1, 1]) P.caja('mate', 0x3a2a20, -L2 - 0.0, 2.07, s * 0.42, 0.1, 0.1, 0.03, 0.012);      // correas de la lona
  for (const s of [-1, 1]) { P.caja('metal', ZINC, -L2 - 0.04, 1.42, s * (B2 - 0.1), 0.03, 0.14, 0.05); P.caja('metal', ZINC, -L2 - 0.03, 0.5, s * 0.5, 0.05, 0.05, 0.16); }
  P.caja('mate', 0x26292d, -L2 + 0.05, 0.4, 0, 0.08, 0.14, R.W - 0.08, 0.02);
  P.trasera(-L2 - 0.01, 0.4, R.W / 2 - 0.05, { h: 0.1, yTri: 0.22, zTri: 0.35, dxTri: -0.028, roja: true, yPl: 0.4, placa2: [-L2 - 0.045, 0.83, 0.44] });
  P.catas(L2 + 0.002, 0.62, 0.62, [L2 - 0.2, -L2 + 0.25], B2 + 0.024);
  for (const s of [-1, 1]) { P.luz('pos', xe + 0.36 + r + 0.09, 0.45, s * (B2 + 0.12), 0.07, 0.04, 0.2, 1, 'posB'); P.luz('pos', -L2 + 0.045, 2.19, s * (B2 - 0.16), 0.08, 0.03, 0.2); }
}

// ---------- Motocicleta sin nadie encima (carga del portamotos) ----------
function motoDe(P, x, y, z) {
  const t = (a, b, r, c = NEGRO, cubo = 'metal') => P.tubo(cubo, c, [x + a[0], y + a[1], z + (a[2] || 0)], [x + b[0], y + b[1], z + (b[2] || 0)], r, 6);
  for (const cx of [-0.68, 0.7]) {
    const M = new THREE.Matrix4().makeTranslation(x + cx, y + 0.3, z);
    P.pon('mate', GOMA, new THREE.TorusGeometry(0.25, 0.055, 10, 28), M); P.pon('metal', 0x6d7278, new THREE.TorusGeometry(0.195, 0.018, 6, 24), M); P.pon('metal', ALU, new THREE.TorusGeometry(0.1, 0.012, 4, 20), new THREE.Matrix4().makeTranslation(x + cx, y + 0.3, z + 0.05));
    for (let i = 0; i < 5; i++) { const a = i * 2 * PI / 5; t([cx, 0.3], [cx + Math.cos(a) * 0.19, 0.3 + Math.sin(a) * 0.19], 0.013, 0x6d7278); }
    t([cx, 0.3, -0.08], [cx, 0.3, 0.08], 0.025, ALU);
  }
  for (const s of [-0.07, 0.07]) { t([0.7, 0.3, s], [0.42, 0.93, s], 0.021, ALU); t([-0.68, 0.3, s], [-0.12, 0.36, s], 0.022); t([0.36, 0.82, s * 0.8], [-0.12, 0.36, s * 1.3], 0.022, ACERO); }
  for (const s of [-0.075, 0.075]) { t([-0.02, 0.72, s], [-0.62, 0.76, s], 0.014, ACERO); t([-0.08, 0.42, s], [-0.42, 0.75, s], 0.014, ACERO); t([-0.62, 0.32, s * 1.5], [-0.46, 0.74, s * 1.3], 0.022, 0x9da1a6); t([0.36, 0.86, s * 0.6], [-0.05, 0.72, s], 0.018, ACERO); }      // bastidor, subchasis y amortiguadores
  t([0.44, 0.88, -0.08], [0.44, 0.88, 0.08], 0.022, ACERO); t([0.41, 0.95, -0.08], [0.41, 0.95, 0.08], 0.022, ACERO);      // tijas
  P.caja('metal', 0x55595e, x + 0.05, y + 0.4, z, 0.38, 0.3, 0.26, 0.06); P.caja('metal', 0x85898e, x + 0.14, y + 0.6, z, 0.17, 0.2, 0.2, 0.04, [0, 0, -0.3]);
  P.bola('pinta', 0xffffff, x + 0.13, y + 0.8, z, 0.27, 0.13, 0.13); P.caja('mate', 0x202225, x - 0.3, y + 0.805, z, 0.55, 0.085, 0.22, 0.04, [0, 0, -0.06]); P.caja('pinta', 0xffffff, x - 0.55, y + 0.79, z, 0.28, 0.09, 0.15, 0.04, [0, 0, -0.35]);
  t([0.42, 0.93], [0.36, 1.0], 0.02); t([0.36, 1.0, -0.33], [0.36, 1.0, 0.33], 0.013, ACERO); for (const s of [-1, 1]) t([0.36, 1.0, s * 0.24], [0.36, 1.0, s * 0.36], 0.019, GOMA, 'mate');
  P.bola('vidrio', 0xb8c4cc, x + 0.52, y + 0.86, z, 0.05, 0.085, 0.085); P.caja('pinta', 0xffffff, x + 0.68, y + 0.58, z, 0.36, 0.025, 0.12, 0.012, [0, 0, 0.1]);
  t([0.0, 0.27, 0.13], [-0.62, 0.42, 0.16], 0.045, 0x9da1a6);      // escape
}
function dibMotos(P, R) {
  const L2 = R.L / 2, xb = L2 - R.del, xe = xb - R.eje, r = 0.28, y = 0.44;
  P.lanza(xb, L2, 0.32, 0.45); P.rueda(xe, R.W / 2 - 0.1, r, 0.16); P.guardabarros(xe, R.W / 2 - 0.1, r, 0.19); P.tubo('metal', ACERO, [xe, r, -0.7], [xe, r, 0.7], 0.03);
  for (const s of [-1, 1]) P.caja('metal', ZINC, 0, y, s * 0.56, R.L, 0.07, 0.05); for (const x of [-L2 + 0.03, -0.45, 0.4, L2 - 0.03]) P.caja('metal', ZINC, x, y, 0, 0.05, 0.06, 1.12);
  for (const s of [-1, 1]) {      // dos carriles, con una moto en cada uno, sujetas con cinchas
    P.caja('metal', ALU, 0.02, y + 0.05, s * 0.33, R.L + 0.0, 0.015, 0.17, 0.005); for (const q of [-1, 1]) P.caja('metal', ALU, 0.02, y + 0.075, s * 0.33 + q * 0.085, R.L, 0.06, 0.012, 0.004);
    const xm = s < 0 ? 0.24 : 0.04; for (const q of [-1, 1]) P.tubo('metal', ZINC, [xm + 0.98, y + 0.05, s * 0.33 + q * 0.07], [xm + 0.93, y + 0.48, s * 0.33 + q * 0.07], 0.014);
  }
  motoDe(P, 0.2, y + 0.055, -0.33); motoDe(P, -0.02, y + 0.055, 0.33);
  for (const [xm, zm] of [[0.2, -0.33], [-0.02, 0.33]]) for (const q of [-1, 1]) P.tubo('mate', 0xd07a16, [xm + 0.38, y + 1.03, zm + q * 0.18], [Math.min(L2 - 0.03, xm + 0.85), y + 0.04, zm + q * 0.2], 0.009, 5);
  P.caja('metal', ZINC, -L2 + 0.04, 0.42, 0, 0.05, 0.1, R.W - 0.06); P.trasera(-L2, 0.42, R.W / 2 - 0.03, { h: 0.09, yTri: 0.15, zTri: 0.42, dxTri: 0.02 });
  for (const s of [-1, 1]) P.caja('metal', ZINC, -L2 + 0.045, 0.52, s * (R.W / 2 - 0.45), 0.02, 0.14, 0.05);
  P.catas(L2 + 0.0, 0.45, 0.4, [L2 - 0.2, -L2 + 0.2], 0.59); for (const s of [-1, 1]) P.luz('pos', xe + r + 0.09, 0.42, s * (R.W / 2 - 0.08), 0.05, 0.035, 0.18, 1, 'posB');
}

// ---------- Lancha pequeña de consola sobre su remolque ----------
function dibBarca(P, R) {
  const L2 = R.L / 2, xb = L2 - R.del, xe = xb - R.eje, r = 0.29, W2 = R.W / 2, xp = -L2 + 0.35, xn = L2 - 0.08;      // xp: espejo de popa; xn: proa
  P.lanza(xb, xe + 1.1, 0.42, 0.45); P.rueda(xe, W2 - 0.1, r, 0.17); P.guardabarros(xe, W2 - 0.1, r, 0.2); P.tubo('metal', ZINC, [xe, r + 0.04, -W2 + 0.15], [xe, r + 0.04, W2 - 0.15], 0.035);
  for (const s of [-1, 1]) { P.caja('metal', ZINC, (xe + 1.1 - L2) / 2, 0.43, s * 0.44, xe + 1.1 + L2, 0.08, 0.05); P.caja('mate', 0x2b2f34, xe, 0.53, s * 0.36, 1.9, 0.05, 0.1, 0.02); }
  for (const x of [-L2 + 0.06, xe - 0.6, xe + 0.9]) P.caja('metal', ZINC, x, 0.43, 0, 0.05, 0.06, 0.9);
  const n = 22, manga = 0.86, S = t => ({ x: xp + (xn - xp) * t, b: manga * Math.sqrt(Math.max(0, 1 - Math.max(0, (t - 0.4) / 0.6) ** 2.3)) * (0.94 + 0.06 * Math.min(1, t * 3)), q: 0.55 + 0.52 * Math.max(0, (t - 0.55) / 0.45) ** 2.2, c: 0.8 + 0.3 * Math.max(0, (t - 0.45) / 0.55) ** 1.7, y: 1.14 + 0.16 * t * t });
  const E = []; for (let i = 0; i <= n; i++) E.push(S(i / n));
  P.pon('laca', BLANCO, geoPiel(E.map(e => [-1, -0.66, -0.33, 0, 0.33, 0.66, 1].map(k => [e.x, e.q + (e.c - e.q) * Math.abs(k) ** 1.15, e.b * 0.9 * k]))));      // fondo en V
  for (const s of [-1, 1]) {
    const banda = (u0, u1, cubo, color) => P.pon(cubo, color, geoPiel(E.map(e => [0, 0.5, 1].map(k => { const u = u0 + (u1 - u0) * k; return [e.x + 0.06 * u * (e.x > xn - 0.6 ? 1 : 0), e.c + (e.y - e.c) * u, s * e.b * (0.9 + 0.1 * Math.sin(u * PI / 2))]; }))));
    banda(0, 0.45, 'laca', BLANCO); banda(0.45, 0.78, 'pinta', 0xffffff); banda(0.78, 1, 'laca', BLANCO);
    P.pon('mate', 0x2a2d31, geoPiel(E.map(e => [[0, 0], [0.025, 0.012], [0.025, 0.035], [0, 0.045]].map(([dz, dy]) => [e.x + 0.06 * (e.x > xn - 0.6 ? 1 : 0), e.y - 0.02 + dy, s * (e.b + dz)]))));      // cintón de goma
    P.pon('laca', BLANCO, geoPiel(E.map(e => [1, 0.8, 0.8].map((k, i) => [e.x + (i ? 0 : 0.06 * (e.x > xn - 0.6 ? 1 : 0)), e.y + 0.02 - (i === 2 ? 0.3 : 0), s * e.b * k]))));      // borda y costado de dentro
    for (let i = 13; i < 21; i++) { const a = E[i], b = E[i + 1]; P.tubo('metal', ALU, [a.x, a.y + 0.22, s * a.b * 0.86], [b.x, b.y + 0.22, s * b.b * 0.86], 0.012, 6); if (i % 2) P.tubo('metal', ALU, [a.x, a.y, s * a.b * 0.88], [a.x, a.y + 0.22, s * a.b * 0.86], 0.01, 6); }      // pasamanos de proa
  }
  P.pon('mate', 0xb9b6ac, geoPiel(E.map(e => [-0.82, 0.82].map(k => [e.x, Math.max(0.86, e.y - 0.28), e.b * k]))));      // piso
  P.pon('laca', BLANCO, geoPiel(E.filter((e, i) => i >= 14).map(e => [-0.84, -0.4, 0, 0.4, 0.84].map(k => [e.x, e.y + 0.03 + 0.05 * (1 - k * k), e.b * k]))));      // cubierta de proa
  P.pon('laca', BLANCO, geoPiel([[-1, -0.5, 0, 0.5, 1].map(k => [xp, E[0].q + (E[0].c - E[0].q) * Math.abs(k), E[0].b * 0.9 * k]), [-1, -0.5, 0, 0.5, 1].map(k => [xp, E[0].y - 0.02, E[0].b * k])]));      // espejo de popa
  P.caja('laca', BLANCO, 0.15, 1.2, 0, 0.45, 0.62, 0.6, 0.06); P.chapa('vidrio', 0x26343d, rectRed(0.58, 0.26, 0.06), 'x', 1, 0.33, 1.6, 0, 0.012, -0.45);
  P.pon('mate', NEGRO, new THREE.TorusGeometry(0.13, 0.014, 8, 24), new THREE.Matrix4().makeRotationZ(0.35).multiply(new THREE.Matrix4().makeRotationY(PI / 2)).setPosition(-0.12, 1.42, 0));
  P.caja('mate', 0xd8d3c6, -0.7, 1.05, 0, 0.45, 0.36, 0.95, 0.06); P.caja('mate', 0xd8d3c6, -0.93, 1.3, 0, 0.09, 0.34, 0.95, 0.04);
  // motor fueraborda levantado, soporte de proa con cabrestante y cincha de popa
  P.caja('mate', 0x1d2024, xp - 0.1, 1.42, 0, 0.42, 0.4, 0.32, 0.1, [0, 0, 0.5]); P.caja('mate', 0x2b2f34, xp - 0.02, 1.1, 0, 0.14, 0.3, 0.24, 0.03);
  P.tubo('mate', 0x1d2024, [xp - 0.1, 1.28, 0], [xp - 0.24, 0.98, 0], 0.075, 12, 0.055); P.bola('mate', 0x1d2024, xp - 0.24, 0.96, 0, 0.09, 0.06, 0.06); for (let i = 0; i < 3; i++) P.caja('metal', 0x8b9096, xp - 0.31, 0.96 + 0.045 * Math.cos(i * 2.09), 0.045 * Math.sin(i * 2.09), 0.02, 0.08, 0.05, 0.008, [i * 2.09, 0.4, 0]);
  P.caja('metal', ZINC, L2 + 0.02, 0.85, 0, 0.07, 0.85, 0.07); P.tubo('mate', NEGRO, [L2 + 0.02, 1.12, -0.09], [L2 + 0.02, 1.12, 0.09], 0.06, 14); P.caja('mate', GOMA, L2 - 0.0, 1.27, 0, 0.1, 0.07, 0.16, 0.03);
  for (const s of [-1, 1]) P.tubo('mate', 0xd07a16, [xp + 0.4, 1.17, s * (E[1].b + 0.012)], [xp + 0.4, 0.47, s * 0.47], 0.012, 6);
  P.caja('metal', ZINC, -L2 + 0.045, 0.45, 0, 0.04, 0.08, R.W - 0.06); P.caja('mate', 0xe9e9e4, -L2 + 0.03, 0.45, 0, 0.025, 0.17, R.W - 0.04);      // barra de luces
  P.trasera(-L2, 0.45, W2 - 0.04, { h: 0.09, yTri: 0.0, zTri: 0.56, roja: true, placa2: [-L2 + 0.005, 0.31, 0.6] });
  P.catas(xe + 1.13, 0.45, 0.4, [xe + 0.9, -L2 + 0.4], 0.475); for (const s of [-1, 1]) P.luz('pos', xe + r + 0.09, 0.42, s * (W2 - 0.09), 0.05, 0.035, 0.18, 1, 'posB');
}

// ---------- Remolque de equipaje (autobús) ----------
function dibEquipaje(P, R) {
  const L2 = R.L / 2, xb = L2 - R.del, xe = xb - R.eje, r = 0.33, W2 = R.W / 2, y0 = 0.5, H = R.H;
  P.lanza(xb, L2, 0.5, 0.45, false);
  P.pon('pinta', 0xffffff, perfil([[-L2, 1.2, 0], [-L2, H, 0.14], [L2 - 0.42, H, 0.4], [L2, 1.25, 0.5]], y0, [[xe - 0.38, r, r + 0.045], [xe + 0.38, r, r + 0.045]], R.W, 0.04));
  P.caja('mate', 0x0c0d0e, 0, y0 - 0.03, 0, R.L - 0.2, 0.06, R.W - 0.3);
  for (const x of [xe - 0.38, xe + 0.38]) { P.rueda(x, W2 - 0.12, r, 0.19); P.tubo('metal', ACERO, [x, r, -W2 + 0.2], [x, r, W2 - 0.2], 0.04); }
  for (const s of [-1, 1]) { P.chapa('metal', ALU, rectRed(R.L - 0.12, 0.05, 0.01), 'z', s, 0, y0 + 0.05, s * W2, 0.014); P.chapa('mate', 0x1e2124, rectRed(1.15, 0.92, 0.04), 'z', s, 0.72, 1.45, s * W2, 0.004); P.chapa('pinta', 0xffffff, rectRed(1.12, 0.89, 0.035), 'z', s, 0.72, 1.45, s * W2, 0.012); P.caja('metal', ALU, 0.72, 1.07, s * (W2 + 0.02), 0.16, 0.03, 0.03); }
  P.chapa('mate', 0x1e2124, rectRed(R.W - 0.2, 1.26, 0.04), 'x', -1, -L2 + 0.005, 1.33, 0, 0.012);
  for (const s of [-1, 1]) { P.chapa('pinta', 0xffffff, rectRed(W2 - 0.125, 1.22, 0.03), 'x', -1, -L2 + 0.005, 1.33, s * (W2 - 0.1) / 2, 0.022); P.tubo('metal', ALU, [-L2 - 0.035, 0.76, s * 0.09], [-L2 - 0.035, 1.9, s * 0.09], 0.013); for (const y of [0.9, 1.75]) P.caja('metal', ALU, -L2 - 0.02, y, s * (W2 - 0.12), 0.02, 0.09, 0.07); }
  P.caja('mate', 0x26292d, -L2 + 0.03, 0.53, 0, 0.1, 0.2, R.W - 0.04, 0.02); P.trasera(-L2 - 0.03, 0.53, W2 - 0.04, { h: 0.11, yTri: 0.21, zTri: 0.17, dxTri: 0.01, roja: true, placa2: [-L2 - 0.035, 0.372, 0.5] });
  P.catas(L2 + 0.005, 0.7, 0.72, [L2 - 0.2, 0.1, -L2 + 0.25], W2 + 0.018);
  for (const s of [-1, 1]) { P.luz('pos', L2 - 0.0, 0.85, s * (W2 - 0.12), 0.08, 0.04, 0.2, 1, 'posB'); P.luz('pos', -L2 - 0.0, 2.03, s * (W2 - 0.14), 0.08, 0.03, 0.2); }
}

const DIBUJA = { carga: dibCarga, caravana: dibCaravana, caballos: dibCaballos, motos: dibMotos, barca: dibBarca, equipaje: dibEquipaje };
const COLOR = { carga: 0x35506e, caravana: 0x4a6f8f, caballos: 0x6e1f2a, motos: 0xb3262b, barca: 0x1f4f7a, equipaje: 0xe6e7e4 };
const PLANOS = {}, quieta = o => { o.matrixAutoUpdate = false; o.updateMatrix(); return o; };

// Monta en un grupo lo dibujado y devuelve cómo encender sus luces y girar sus ruedas
function monta(clave, dibuja, color, grupo) {
  const pl = PLANOS[clave] || (PLANOS[clave] = (() => { const P = new Obra(); dibuja(P); return P.cierra(); })());
  let tri = 0; const L = {}, de = k => L[k] || (L[k] = { m: [], h: [], on: null });
  const malla = (geo, m, nombre) => { const o = new THREE.Mesh(geo, m); o.name = nombre; tri += geo.attributes.position.count / 3; return o; };
  for (const k in pl.geos) { const o = malla(pl.geos[k], CUBOS[k](color), k); o.castShadow = true; o.receiveShadow = true; grupo.add(quieta(o)); }
  for (const k in pl.luces) { const o = malla(pl.luces[k], luzOff(), 'luz:' + k); grupo.add(quieta(o)); de(k).m.push(o); }
  for (const h of pl.halos) { const s = new THREE.Sprite(matHalo(h.tl)); s.position.set(...h.p); s.scale.set(h.tam, h.tam, 1); s.visible = false; s.renderOrder = 3; s.raycast = () => {}; s.name = 'destello:' + h.clave; grupo.add(quieta(s)); de(h.clave).h.push(s); }
  for (const p of pl.placas) { const o = malla(new THREE.PlaneGeometry(0.52, 0.11), matPlaca(p.roja), 'placa'); o.position.set(p.x, p.y, p.z); o.rotation.y = -PI / 2; grupo.add(quieta(o)); }
  const ruedas = pl.ruedas.map(r => { const eje = new THREE.Group(), o = malla(geoRueda(r.r, r.w, r.blanca), CUBOS.mate(), 'rueda'); eje.position.set(r.x, r.r, r.z); o.rotation.y = r.s < 0 ? PI : 0; o.castShadow = true; eje.add(quieta(o)); grupo.add(eje); return { eje, r: r.r }; });
  const pon = (k, v) => { const l = L[k]; if (!l || l.on === v) return; l.on = v; for (const m of l.m) m.material = v ? luzOn() : luzOff(); for (const h of l.h) h.visible = v; };
  function ponLuces(e = {}) {
    pon('pos', !!(e.pos || e.cruce || e.carretera || e.nieblaDel || e.nieblaTras));
    for (const k of ['freno', 'nieblaTras', 'atras', 'intIzq', 'intDer']) pon(k, !!e[k]);
  }
  ponLuces({});
  return { ponLuces, ponRuedas: (av = 0) => { for (const r of ruedas) r.eje.rotation.z = -av / r.r; }, triangulos: Math.round(tri) };
}
export function creaRemolque(clave, color) {
  const R = REMOLQUES[clave]; if (!R) throw new Error('creaRemolque: remolque desconocido "' + clave + '"');
  const grupo = new THREE.Group(); grupo.name = 'remolque:' + clave;
  return { grupo, ...monta(clave, P => DIBUJA[clave](P, R), color ?? COLOR[clave], grupo) };
}

// ---------- Sidecar (a la derecha de la moto) ----------
function dibSidecar(P) {
  const z0 = 0.36, zr = 0.77, r = 0.27, xr = -0.3, n = 20;      // z0: centro del casco; zr, xr: su rueda
  const E = []; for (let i = 0; i <= n; i++) { const t = (1 - Math.cos(PI * i / n)) / 2, f = Math.max(0.004, Math.sin(PI * t ** 0.92)) ** 0.62; E.push({ x: -0.95 + 1.95 * t, b: 0.31 * f, h: 0.25 * f, y: 0.55 - 0.03 * t }); }
  const gajo = (a0, a1, cubo, color, desde = 0, hasta = n, e = 1) => { const secs = E.slice(desde, hasta + 1).map(q => { const s = []; for (let j = 0; j <= 14; j++) { const a = a0 + (a1 - a0) * j / 14, c = Math.cos(a), d = Math.sin(a); s.push([q.x, q.y + Math.sign(d) * Math.abs(d) ** 0.8 * q.h * e, z0 + Math.sign(c) * Math.abs(c) ** 0.8 * q.b * e]); } return s; }); P.pon(cubo, color, geoPiel(secs)); };
  gajo(PI, 2 * PI, 'pinta', 0xffffff); gajo(0, PI, 'pinta', 0xffffff, 0, 5); gajo(0, PI, 'pinta', 0xffffff, 13, n);      // casco, con el hueco del pasajero en medio
  for (const s of [0, 1]) { gajo(s ? PI : 0, s ? PI - 0.75 : 0.75, 'pinta', 0xffffff, 5, 13); }
  gajo(PI, 2 * PI, 'mate', 0x3a2a20, 4, 14, 0.95);
  for (const q of [0, 1]) { const a = q ? PI - 0.75 : 0.75; for (let i = 5; i < 13; i++) { const f = e => [e.x, e.y + Math.sin(a) ** 0.8 * e.h + 0.005, z0 + Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.8 * e.b]; P.tubo('mate', 0x2a1c14, f(E[i]), f(E[i + 1]), 0.018, 8); } }      // reborde de cuero
  P.caja('mate', 0x4a3324, -0.12, 0.48, z0, 0.42, 0.12, 0.42, 0.05); P.caja('mate', 0x4a3324, -0.38, 0.7, z0, 0.11, 0.42, 0.42, 0.05, [0, 0, 0.2]);
  P.chapa('vidrio', 0x4a5a64, rectRed(0.42, 0.24, 0.09), 'x', 1, 0.36, 0.86, z0, 0.008, -0.55); P.caja('metal', ALU, 0.33, 0.755, z0, 0.02, 0.02, 0.44);
  P.caja('mate', 0x222427, -0.78, 0.79, z0, 0.3, 0.03, 0.3, 0.01); for (const s of [-1, 1]) P.tubo('metal', ALU, [-0.92, 0.83, z0 + s * 0.13], [-0.62, 0.83, z0 + s * 0.13], 0.009, 6);      // portaequipajes
  // chasis: tres tubos hasta la moto (que va en z = −0,46), larguero, eje, rueda y guardabarros
  for (const [a, b] of [[[0.42, 0.33, z0], [0.3, 0.36, -0.36]], [[-0.45, 0.33, z0], [-0.42, 0.38, -0.36]], [[-0.1, 0.38, z0 - 0.25], [-0.12, 0.72, -0.4]]]) P.tubo('metal', ACERO, a, b, 0.021);
  for (const z of [z0 - 0.17, z0 + 0.17]) P.tubo('metal', ACERO, [-0.5, 0.31, z], [0.55, 0.31, z], 0.02); for (const x of [-0.45, 0.42]) P.tubo('metal', ACERO, [x, 0.32, z0 - 0.17], [x, 0.32, z0 + 0.17], 0.018);
  P.tubo('metal', ACERO, [xr, r, z0 + 0.1], [xr, r, zr], 0.022); P.ruedas.push({ x: xr, z: zr, r, w: 0.1, s: 1, blanca: false });
  const g = []; for (let i = 0; i <= 14; i++) { const a = (15 + 160 * i / 14) * PI / 180, q = r + 0.045; g.push([[-0.075, -0.05], [-0.07, 0], [-0.03, 0.018], [0.03, 0.018], [0.07, 0], [0.075, -0.05]].map(([dz, dr]) => [xr + Math.cos(a) * (q + dr), r + Math.sin(a) * (q + dr), zr + dz])); } P.pon('pinta', 0xffffff, geoPiel(g));
  P.tubo('metal', ALU, [xr, r + 0.3, z0 + 0.27], [xr, r + 0.3, zr], 0.012, 6);
  // luces propias del sidecar: posición delante y detrás, freno e intermitente derecho, con su catadióptrico
  P.luz('pos', xr + 0.2, r + 0.27, zr, 0.05, 0.04, 0.22, 1, 'posB'); P.caja('mate', NEGRO, xr - 0.31, r + 0.11, zr, 0.05, 0.17, 0.12, 0.02);
  P.luz('freno', xr - 0.34, r + 0.16, zr, 0.09, 0.045, 0.7); P.luz('pos', xr - 0.34, r + 0.11, zr, 0.09, 0.04, 0.35); P.luz('intDer', xr - 0.34, r + 0.065, zr, 0.09, 0.035, 0.45); P.luz('intDer', xr + 0.26, r + 0.21, zr, 0.05, 0.035, 0.4, 1);
  P.caja('reflec', ROJO, xr - 0.33, r + 0.01, zr, 0.012, 0.045, 0.09); P.caja('reflec', AMBAR, xr, r + 0.3, zr + 0.08, 0.08, 0.03, 0.012);
}
function creaSidecar(color, op, creaVehiculo) {
  const T = TIPOS_REMOLQUES.moto_sidecar, base = creaVehiculo('moto', color, op), grupo = new THREE.Group(); grupo.name = 'vehiculo:moto_sidecar';
  base.grupo.position.z = -T.motoY; grupo.add(base.grupo);
  const s = monta('sidecar', dibSidecar, color, grupo), ojo = base.ojo.clone(); ojo.z -= T.motoY;
  return { ...base, grupo, remolque: null, ojo, tipo: 'moto_sidecar', modelo: 'Moto con sidecar',
    // velocidad 0 a la moto: con sidecar no se tumba en las curvas. Las luces de urgencia y demás pasan tal cual.
    ponRuedas(av = 0, dir = 0) { base.ponRuedas(av, dir, 0); s.ponRuedas(av); },
    ponLuces(e = {}) { base.ponLuces(e); s.ponLuces({ ...e, pos: op.cruceSiempre !== false || e.pos }); } };
}

export { Obra, CUBOS, monta as montaObra, geoPiel, geoCaja, rectRed, suaviza, NEGRO, GOMA, ZINC, ACERO, ALU, BLANCO, VIDRIO, ROJO, AMBAR };      // los aprovecha vehiculos_especiales.js

// ---------- Lo que se enchufa en creaVehiculo ----------
export const esConRemolque = tipo => tipo in TIPOS_REMOLQUES;
export function creaConRemolque(tipo, color = 0x2f6fb5, op = {}, creaVehiculo) {
  op = op || {};
  if (tipo === 'moto_sidecar') return creaSidecar(color, op, creaVehiculo);
  const T = TIPOS_REMOLQUES[tipo]; if (!T) throw new Error('creaConRemolque: tipo desconocido "' + tipo + '"');
  const base = creaVehiculo(T.base, color, op), rem = creaRemolque(T.rem.fig, op.colorRemolque), g = base.grupo;
  g.name = 'vehiculo:' + tipo; rem.grupo.name = 'remolque:' + tipo;
  // bola de enganche en el vehículo que tira
  const P = new Obra(), xb = -T.rem.eng; P.tubo('metal', ACERO, [xb + 0.45, 0.36, 0], [xb + 0.04, 0.36, 0], 0.024); P.tubo('metal', ACERO, [xb + 0.05, 0.36, 0], [xb, 0.42, 0], 0.022); P.bola('metal', ALU, xb, 0.45, 0, 0.026); P.caja('mate', NEGRO, xb + 0.14, 0.38, -0.11, 0.05, 0.07, 0.07);
  const bola = new THREE.Group(); bola.name = 'enganche'; for (const [k, geo] of Object.entries(P.cierra().geos)) { const o = new THREE.Mesh(geo, CUBOS[k]()); o.castShadow = true; bola.add(quieta(o)); } g.add(quieta(bola));
  if (!g.visible && base.visto) { rem.grupo.visible = false; base.visto.then(() => { rem.grupo.visible = true; }); }      // el remolque sale a la vez que el coche que tira de él
  // mientras quien llama no lo coloque, el remolque queda recto detrás
  rem.grupo.position.x = xb + T.rem.del - T.rem.L / 2;
  return { ...base, remolque: rem.grupo, tipo, modelo: base.modelo + T.nombre.slice(T.nombre.indexOf(' con ')),
    ponLuces(e = {}) { base.ponLuces(e); rem.ponLuces(e); }, ponRuedas(av = 0, dir = 0, vel) { base.ponRuedas(av, dir, vel); rem.ponRuedas(av); } };
}

// vehiculos_especiales.js — vehículos largos, especiales y de acompañamiento. Medidas en tipos_especiales.js (típicas aproximadas).
//   creaEspecial(tipo, color, op, creaVehiculo, E) → lo mismo que creaVehiculo(): grupo, remolque, ponLuces, ponRuedas, ojo, espejos…
//     y, además, ponCola(rem, h): se llama al colocar el remolque; sitúa el segundo remolque (cuelga del grupo del primero) y gira los ejes que giran.
//     E: utensilios de vehiculos.js (luces, faros, rotativos, personas, caballos…). Se reciben para no importar vehiculos.js, que es quien importa este.
// Las cabinas de camión, el turismo, la furgoneta, el autobús, el tractor y el semirremolque son los modelos de siempre; lo demás, por código con las
// piezas de vehiculos_remolques.js (cantos redondeados, luces, placas sin número). Sin marcas ni rótulos de empresas.
// Delante = +X, izquierda = −Z, arriba = +Y. Luces: las mismas claves que vehiculos.js. V-2 (ámbar): op.rotativo o la luz «rotativo».
import * as THREE from 'three';
import { TIPOS_ESPECIALES } from './tipos_especiales.js?v=fead3ab5d6';
import { Obra, CUBOS, geoPiel, rectRed, montaObra, suaviza, NEGRO, GOMA, ZINC, ACERO, ALU, BLANCO, VIDRIO, ROJO, AMBAR } from './vehiculos_remolques.js?v=fead3ab5d6';

const PI = Math.PI, TAU = PI * 2, DL = THREE.DoubleSide, V3 = (x, y, z) => new THREE.Vector3(x, y, z), lim = (x, a, b) => Math.max(a, Math.min(b, x)), giro = a => Math.atan2(Math.sin(a), Math.cos(a));
const quieta = o => { o.matrixAutoUpdate = false; o.updateMatrix(); return o; };
const MAT = {}, mat = (k, f) => MAT[k] || (MAT[k] = f()), GEO = {}, geoDe = (k, f) => GEO[k] || (GEO[k] = f());
let E = null;      // utensilios de vehiculos.js
export const esEspecial = tipo => tipo in TIPOS_ESPECIALES;
export function ponNocheEspeciales() {}      // las luces son las de vehiculos.js y vehiculos_remolques.js: cada uno ajusta las suyas

// ---------- Piezas ----------
// silueta de costado [[x, y, radio], …] extruida a lo ancho, con el canto matado; z: centro
function silueta(pts, ancho, bisel = 0.02) {
  const f = new THREE.Shape(), n = pts.length;
  for (let i = 0; i < n; i++) {
    const p = pts[(i + n - 1) % n], q = pts[i], r = pts[(i + 1) % n], hacia = o => { const L = Math.hypot(o[0] - q[0], o[1] - q[1]) || 1, m = Math.min(q[2] || 0, L * 0.49); return [q[0] + (o[0] - q[0]) * m / L, q[1] + (o[1] - q[1]) * m / L]; };
    const A = hacia(p), B = hacia(r); if (i) f.lineTo(...A); else f.moveTo(...A); if (q[2]) f.quadraticCurveTo(q[0], q[1], ...B);
  }
  f.closePath(); const b = Math.min(bisel, ancho / 3);
  const g = new THREE.ExtrudeGeometry(f, { depth: ancho - 2 * b, bevelEnabled: b > 0.001, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 2, curveSegments: 6 });
  g.translate(0, 0, -(ancho - 2 * b) / 2); return suaviza(g, 32);
}
const ZaY = new THREE.Matrix4().makeRotationX(-PI / 2);
const M = (x = 0, y = 0, z = 0, g) => (g ? new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...g)) : new THREE.Matrix4()).setPosition(x, y, z);
class Taller extends Obra {
  sil(cubo, color, pts, ancho, z = 0, bisel = 0.02) { return this.pon(cubo, color, silueta(pts, ancho, bisel), M(0, 0, z)); }
  // forma en planta [[x, z, radio], …] con alto, desde y0
  planta(cubo, color, pts, y0, alto, bisel = 0.03) { return this.pon(cubo, color, silueta(pts.map(([x, z, r]) => [x, -z, r]), alto, bisel).applyMatrix4(ZaY), M(0, y0 + alto / 2, 0)); }
  cilindro(a, b, r, f = 0.55) {      // cilindro hidráulico: cuerpo, vástago cromado y orejetas
    const A = V3(...a), B = V3(...b), m = A.clone().lerp(B, f).toArray(); this.tubo('laca', 0x2a2c30, a, m, r, 14); this.tubo('metal', 0xe2e4e6, m, b, r * 0.55, 12); this.tubo('laca', 0x1d1f22, A.clone().lerp(B, f - 0.03).toArray(), A.clone().lerp(B, f + 0.012).toArray(), r * 1.15, 14);
    for (const p of [a, b]) this.tubo('metal', ACERO, [p[0], p[1], p[2] - r * 1.4], [p[0], p[1], p[2] + r * 1.4], r * 0.9, 12); return this;
  }
  cadena(cubo, color, pts, r, lados = 8) { for (let i = 0; i + 1 < pts.length; i++) { this.tubo(cubo, color, pts[i], pts[i + 1], r, lados); if (i) this.bola(cubo, color, ...pts[i], r); } return this; }
  baranda(x0, x1, y, z, alto = 0.5, n = 3) { this.tubo('laca', NEGRO, [x0, y + alto, z], [x1, y + alto, z], 0.018, 8); for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n; this.tubo('laca', NEGRO, [x, y, z], [x, y + alto, z], 0.016, 7); } return this; }
  rejilla(cara, s, x, y, z, w, h, n = 7) { this.chapa('mate', 0x0c0d0e, rectRed(w, h, 0.03), cara, s, x, y, z, 0.008); for (let i = 0; i < n; i++) { const yy = y - h / 2 + h * (i + 0.5) / n; if (cara === 'z') this.caja('mate', 0x24262a, x, yy, z + s * 0.012, w - 0.05, h / n * 0.45, 0.02, 0.004, [s * 0.5, 0, 0]); else this.caja('mate', 0x24262a, x + s * 0.012, yy, z, 0.02, h / n * 0.45, w - 0.05, 0.004, [0, 0, -s * 0.5]); } return this; }
  // cinta de marcado de contorno (V-23) a trozos
  marcado(color, cara, s, a, b, y, otro, paso = 0.55) { const n = Math.max(1, Math.round((b - a) / paso)), l = (b - a) / n; for (let i = 0; i < n; i++) { const c = a + l * (i + 0.5); if (cara === 'z') this.caja('reflec', color, c, y, otro, l - 0.07, 0.05, 0.006, 0.004); else this.caja('reflec', color, otro, y, c, 0.006, 0.05, l - 0.07, 0.004); } return this; }
  cinta(color, x, z, y0, y1) { const n = Math.max(1, Math.round((y1 - y0) / 0.55)), l = (y1 - y0) / n; for (let i = 0; i < n; i++) this.caja('reflec', color, x, y0 + l * (i + 0.5), z, 0.006, l - 0.07, 0.05, 0.004); return this; }
}
// Paneles dibujados en un lienzo (se comparten)
const tela = (k, w, h, pinta, brilla = 0.1) => mat('tela:' + k, () => { const c = document.createElement('canvas'); c.width = w; c.height = h; pinta(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; return new THREE.MeshStandardMaterial({ map: t, roughness: 0.45, side: DL, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: brilla, transparent: true, alphaTest: 0.5 }); });
function panel(padre, k, x, y, z, ancho, alto, mira = PI) {      // mira: 0 = hacia delante, π = hacia detrás
  const o = new THREE.Mesh(geoDe('plano', () => new THREE.PlaneGeometry(1, 1)), PANEL[k]()); o.scale.set(ancho, alto, 1); o.position.set(x, y, z); o.rotation.y = PI / 2 - mira; o.name = 'rotulo:' + k; o.userData.sinAbollar = true; padre.add(quieta(o)); return o;
}
const rayado = s => (c, w, h) => {      // V-20: franjas rojas y blancas inclinadas; s: hacia qué lado (dos paneles juntos forman una V invertida)
  c.fillStyle = '#f4f4ef'; c.fillRect(0, 0, w, h); c.fillStyle = '#c4141a'; const p = w * 0.4; for (let i = -3; i < 6; i++) { c.beginPath(); const a = i * p; c.moveTo(a, s > 0 ? h : 0); c.lineTo(a + p / 2, s > 0 ? h : 0); c.lineTo(a + p / 2 + h, s > 0 ? 0 : h); c.lineTo(a + h, s > 0 ? 0 : h); c.fill(); }
  c.strokeStyle = '#c4141a'; c.lineWidth = w * 0.03; c.strokeRect(0, 0, w, h);
};
const PANEL = {
  v20i: () => tela('v20i', 256, 256, rayado(1)), v20d: () => tela('v20d', 256, 256, rayado(-1)),
  v6: () => tela('v6', 512, 256, (c, w, h) => { c.fillStyle = '#d23a12'; c.fillRect(0, 0, w, h); c.fillStyle = '#f6cf1a'; c.fillRect(h * 0.16, h * 0.16, w - h * 0.32, h * 0.68); }, 0.14),      // V-6, vehículo largo: amarillo con borde rojo
  v5: () => tela('v5', 256, 256, (c, w) => { const t = (k, col) => { const r = w * 0.56 * k, x = w / 2, y = w * 0.6; c.fillStyle = col; c.beginPath(); for (let i = 0; i < 3; i++) for (const d of [-0.2, 0.2]) { const a = -PI / 2 + i * TAU / 3 + d * (k > 0.8 ? 1 : 0); c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } c.fill(); }; t(1, '#a30d12'); t(0.72, '#ff3a1c'); }, 0.12),      // V-5, vehículo lento
  v21: () => tela('v21', 1024, 240, (c, w, h) => { c.fillStyle = '#f7f7f2'; c.beginPath(); c.roundRect(0, 0, w, h, 46); c.fill(); c.strokeStyle = '#0d0d0d'; c.lineWidth = 19; c.beginPath(); c.roundRect(19, 19, w - 38, h - 38, 34); c.stroke(); c.fillStyle = '#0d0d0d'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '900 158px "Arial Narrow", "Arial", sans-serif'; c.fillText('ESPECIAL', w / 2, h * 0.54, w * 0.76); }, 0.28),
};
// Ruedas de camión: geometría de vehiculos.js. l: [{ x, z, r, w, dir, seca }]; dobles: dos juntas
function ruedasDe(grupo, l) {
  const R = l.map(q => {
    const s = q.z < 0 ? -1 : 1, G = geoDe('rs' + [q.r, q.w, s], () => E.geoRuedaSemi(q.r, q.w, s)), pv = new THREE.Group(), eje = new THREE.Group(); pv.name = 'rueda'; pv.position.set(q.x, q.r, q.z); pv.add(eje);
    for (const c of G) { const o = new THREE.Mesh(c.geo, c.tipo === 'mate' ? CUBOS.mate() : CUBOS.metal()); o.name = 'rueda'; o.castShadow = c.tipo === 'mate'; eje.add(quieta(o)); }
    grupo.add(pv); return { ...q, pv, eje };
  });
  return { gira: av => { for (const r of R) E.giraRueda(r.eje, av / r.r); }, dirige: a => { for (const r of R) if (r.dir) r.pv.rotation.y = a * r.dir; } };
}
const par = (x, zz, r, w, o = {}) => [-1, 1].map(s => ({ x, z: s * zz, r, w, ...o }));
const doble = (x, W, r, o = {}) => { const w = 0.285, z = W / 2 - 0.03 - w / 2; return [...par(x, z, r, w, o), ...par(x, z - w - 0.045, r, w, o)]; };
function ejesDe(P, xs, r, W, y = r) { for (const x of xs) { P.tubo('mate', 0x1b1d20, [x, y, -W / 2 + 0.3], [x, y, W / 2 - 0.3], 0.075, 12); for (const s of [-1, 1]) { P.caja('mate', 0x1b1d20, x + 0.02, y + 0.14, s * 0.48, 0.95, 0.09, 0.09, 0.02); P.tubo('mate', 0x141517, [x - 0.2, y + 0.1, s * 0.48], [x - 0.2, y + 0.36, s * 0.48], 0.12, 14); } } }
const alas = (P, x, zz, r, w, color = 0x17191c) => P.guardabarros(x, zz, r, w, color);

// Cabeza tractora: el modelo de siempre adelantado «adel» y, si se pide, cortada por detrás de la cabina y con el techo bajado
function cabeza(tipo, color, op, creaVehiculo, o = {}) {
  const T = TIPOS_ESPECIALES[tipo], base = creaVehiculo('camion', color, { ...op, modelo: op.maqueta ? undefined : 'man_tgx', sinNiveles: true, sinConductor: false }), g = base.grupo, grupo = new THREE.Group(); grupo.name = 'vehiculo:' + tipo; g.name = 'cabeza'; g.position.x = T.adel; grupo.add(g);
  const semi = base.remolque, listo = Promise.resolve(base.listo).then(ok => {
    const real = g.children.find(q => /^modelo:/.test(q.name)); if (!ok || !real || !o.corta) return ok;
    let nr = 0; for (const q of real.children) if (q.name === 'rueda' && q.position.x < 0) q.visible = false;
    for (const q of real.children) {
      if (/^rueda|^conductor/.test(q.name)) continue;
      if (q.isMesh && !q.position.lengthSq()) q.geometry = recorta(q.geometry, o.corta);
      if (q.isSprite && q.position.y > 2.98) { q.position.y = E.bajaTecho(q.position.y); q.matrixAutoUpdate || q.updateMatrix(); }
    }
    return ok;
  });
  const v = { ...base, grupo, remolque: null, tipo, listo, ojo: base.ojo.clone().add(V3(T.adel, 0, 0)), modelo: T.nombre, clave: tipo }; v.ponConductor = base.ponConductor; v.lejosConductor = base.lejosConductor;
  return { v, g, semi, base };
}
const CORTES = new Map();
function recorta(geo, { x0, xs = x0, ys = 9, zs = 9 }) {      // fuera lo que queda detrás de x0 y lo que en |z| > zs e y < ys queda detrás de xs
  const k = [x0, xs, ys, zs].join(); let m = CORTES.get(geo); if (!m) CORTES.set(geo, m = {}); if (m[k]) return m[k];
  const P = geo.attributes.position, ix = geo.index, n = ix ? ix.count : P.count, l = [], g = new THREE.BufferGeometry();
  for (let i = 0; i < n; i += 3) { const v = [0, 1, 2].map(j => (ix ? ix.getX(i + j) : i + j)), x = Math.min(P.getX(v[0]), P.getX(v[1]), P.getX(v[2])), y = (P.getY(v[0]) + P.getY(v[1]) + P.getY(v[2])) / 3; if (x < x0 || (x < xs && y < ys)) continue; l.push(...v); }
  for (const a in geo.attributes) g.setAttribute(a, geo.attributes[a]); const q = P.clone(); for (let i = 0; i < q.count; i++) q.setY(i, E.bajaTecho(q.getY(i))); g.setAttribute('position', q); g.setIndex(l); g.computeBoundingBox(); g.computeBoundingSphere(); return (m[k] = g);
}
// Junta lo de la base y lo propio en un solo vehículo. partes: [{ ponLuces, ponRuedas }]; rot: rotativos
function junta(v, partes, rot = [], extra = {}) {
  const lu = v.ponLuces, ru = v.ponRuedas; let ult = 0;
  return Object.assign(v, { ponLuces(e = {}) { lu(e); for (const p of partes) if (p.ponLuces) p.ponLuces(e); for (const r of rot) { if (e.rotativo !== undefined) r.pon(e.rotativo); r.anima(); } },
    ponRuedas(av = 0, dir = 0, vel) { ru(av, dir, vel); for (const p of partes) { if (p.ponRuedas) p.ponRuedas(av, dir, vel); if (p.gira) p.gira(av); if (p.dirige && !p.sinDir) p.dirige(dir); } for (const r of rot) r.anima(); ult = av; } }, extra);
}
const ambar = (padre, op, l) => l.map(c => E.hazRotativo(padre, padre, c, op.rotativo !== false));
// puente de luces ámbar del techo de una cabina: barra fina con una cúpula en cada punta
function puente(grupo, op, x, y, ancho) { const P = new Taller(); P.caja('mate', NEGRO, x, y, 0, 0.22, 0.05, ancho, 0.02); for (const s of [-1, 1]) { P.caja('mate', NEGRO, x, y - 0.05, s * (ancho / 2 - 0.25), 0.1, 0.1, 0.05, 0.01); P.tubo('mate', NEGRO, [x, y, s * (ancho / 2 - 0.12)], [x, y + 0.05, s * (ancho / 2 - 0.12)], 0.075, 16); } P.caja('laca', 0xe08a10, x, y + 0.045, 0, 0.16, 0.05, ancho * 0.55, 0.02); const m = montaObra('puente' + [x, y, ancho], q => Object.assign(q, P), 0xffffff, grupo); return [m, ambar(grupo, op, [-1, 1].map(s => [x, y + 0.03, s * (ancho / 2 - 0.12)]))]; }
const monta = (clave, dibuja, color, grupo) => montaObra(clave, P => { const T = new Taller(); dibuja(T); Object.assign(P, T); }, color, grupo);

const HAZ = {};
export function creaEspecial(tipo, color, op, creaVehiculo, enseres) { E = enseres; return HAZ[tipo](color, op, creaVehiculo, TIPOS_ESPECIALES[tipo]); }
// Variantes que reparte app.js por actor
export function repartoEspeciales(oculta, { CAPAS }) { oculta('piloto', ['duster', 'tucson', 'qashqai']); oculta('caballo', CAPAS); oculta('carruaje', ['tordo', 'castano', 'negro']); }

// ---------- Chasis de la tractora de tres ejes (góndola y pala) ----------
function traseraTractora(P, T) {
  const x1 = -T.L / 2, W = T.W; for (const s of [-1, 1]) P.caja('laca', 0x26282c, -2.9, 0.92, s * 0.42, 1.25, 0.26, 0.09, 0.015);
  P.caja('laca', 0x26282c, x1 + 0.06, 0.9, 0, 0.1, 0.2, 2.3, 0.02); ejesDe(P, [T.ejes[2]], 0.52, W); alas(P, T.ejes[2], W / 2 - 0.33, 0.52, 0.6);
  P.trasera(x1, 0.86, W / 2 - 0.06, { h: 0.12, yTri: -0.13, zTri: 0.62 }); P.marcado(ROJO, 'x', -1, -0.5, 0.5, 1.01, x1 + 0.005);
}
function tractora(tipo, color, op, creaVehiculo) {
  const T = TIPOS_ESPECIALES[tipo], C = cabeza(tipo, color, op, creaVehiculo), { v, semi, g } = C; if (semi) { semi.visible = false; semi.name = 'sin usar'; }
  const m = monta('tractora3', P => traseraTractora(P, T), color, v.grupo), r = ruedasDe(v.grupo, doble(T.ejes[2], T.W, 0.52));
  const [pu, rot] = puente(v.grupo, op, T.adel + 1.75, 3.98, 1.9); panel(v.grupo, 'v21', T.adel + 1.9, 4.16, 0, 0.9, 0.21, 0); return { ...C, T, partes: [m, r, pu], rot };
}

// ---------- Góndola con excavadora ----------
const PINTA_EXC = 0xc98608;
function dibGondola(P, R) {
  const L2 = R.L / 2, W2 = R.W / 2, C = 0xffffff, yP = 0.95;      // cubierta a 95 cm
  // cuello: dos vigas en S y la plataforma de encima de la quinta rueda
  for (const s of [-1, 1]) P.sil('pinta', C, [[L2, 1.32], [L2, 1.6, 0.05], [5.55, 1.6, 0.25], [4.72, 1.02, 0.2], [4.3, 1.02], [4.3, 0.62], [5.05, 0.62, 0.2], [5.75, 1.28, 0.2]], 0.2, s * 0.62, 0.012);
  P.caja('pinta', C, 6.75, 1.58, 0, 2.6, 0.06, 2.5, 0.02); P.caja('pinta', C, L2 - 0.03, 1.5, 0, 0.08, 0.26, 2.5, 0.02); P.caja('mate', 0x15171a, 6.7, 1.29, 0, 1.3, 0.05, 1.1, 0.02); P.tubo('metal', ACERO, [6.7, 1.28, 0], [6.7, 1.14, 0], 0.045, 14);
  for (const x of [5.9, 6.7, 7.5]) P.caja('pinta', C, x, 1.47, 0, 0.09, 0.16, 2.4, 0.01);
  for (const s of [-1, 1]) { P.caja('laca', 0x2b2e33, 7.55, 1.74, s * 0.95, 0.6, 0.26, 0.45, 0.03); P.cadena('metal', 0x6f747a, [[6.7, 1.64, s * 0.5], [6.5, 1.66, s * 0.3], [6.2, 1.64, s * 0.42]], 0.02, 6); }
  // cubierta: larguero lateral con perfil en C, traviesas y tablones de madera
  const x0 = -L2 + 0.12, x1 = 4.75; for (const s of [-1, 1]) { P.caja('pinta', C, (x0 + x1) / 2, 0.81, s * (W2 - 0.05), x1 - x0, 0.24, 0.1, 0.02); P.caja('pinta', C, (x0 + x1) / 2, 0.68, s * 0.55, x1 - x0, 0.3, 0.14, 0.015); for (let x = x1 - 0.6; x > x0; x -= 1.1) { P.tubo('metal', ZINC, [x, 0.83, s * (W2 + 0.002)], [x, 0.83, s * (W2 + 0.03)], 0.05, 12); } }
  P.caja('pinta', C, x1 - 0.05, 0.8, 0, 0.1, 0.26, R.W - 0.1, 0.02); for (let x = x1 - 0.5; x > x0; x -= 0.75) P.caja('pinta', C, x, 0.75, 0, 0.08, 0.16, R.W - 0.2, 0.01);
  const zt = [-1.3, -1.06, -0.82, -0.58, -0.3, 0, 0.3, 0.58, 0.82, 1.06, 1.3]; zt.forEach((z, i) => P.caja('mate', [0x6b5238, 0x745a3e, 0x634b33, 0x7a6044][i % 4], (x0 + x1) / 2, yP - 0.015, z * (W2 - 0.1) / 1.45, x1 - x0 - 0.12, 0.05, 0.215, 0.012));
  ejesDe(P, R.ejes, R.r, 2.6, R.r); for (const x of R.ejes) alas(P, x, W2 - 0.4, R.r - 0.03, 0.56);
  // rampas plegadas, en pie, con peldaños y sus cilindros
  for (const s of [-1, 1]) {
    const xr = -L2 + 0.14, z = s * 0.92; for (const d of [-0.36, 0.36]) P.sil('pinta', C, [[xr - 0.02, 0.86], [xr + 0.17, 0.86], [xr + 0.42, 3.0, 0.03], [xr + 0.32, 3.05, 0.03]], 0.05, z + d, 0.006);
    for (let i = 0; i < 9; i++) { const k = i / 8, y = 1.0 + 1.92 * k; P.caja('metal', 0x7a7f85, xr + 0.08 + 0.29 * k, y, z, 0.05, 0.06, 0.7, 0.01); }
    P.cilindro([xr + 0.9, 1.05, z], [xr + 0.3, 1.95, z], 0.045);
  }
  P.caja('laca', 0x24262a, -L2 + 0.07, 0.62, 0, 0.12, 0.2, 2.86, 0.02); P.trasera(-L2, 0.62, W2 - 0.1, { h: 0.12, yTri: 0.15, zTri: 0.75, roja: true, placa2: [-L2 - 0.002, 0.47, 0.75] });
  P.marcado(ROJO, 'x', -1, -W2 + 0.12, W2 - 0.12, 0.79, -L2 + 0.004); for (const s of [-1, 1]) { P.marcado(0xf0c020, 'z', s, x0 + 0.2, x1 - 0.2, 0.92, s * (W2 + 0.002)); for (const x of [4.3, 1.6, -1.1, -7.8]) { P.caja('reflec', AMBAR, x, 0.74, s * (W2 + 0.006), 0.1, 0.045, 0.012); } P.luz('pos', L2 + 0.01, 1.5, s * 1.15, 0.1, 0.05, 0.25, 1, 'posB'); }
  // patas de apoyo recogidas y caja de herramientas
  for (const s of [-1, 1]) { P.caja('laca', 0x2b2e33, 4.55, 0.62, s * 1.05, 0.14, 0.5, 0.14, 0.02); }
}
function dibExcavadora(P, amarillo = PINTA_EXC) {      // de cadenas, unas 22 t. Origen: suelo de la cubierta, centro de las cadenas; mira a +X
  const A = amarillo, N = 0x1e2023, K = 0x2b2e32;
  for (const s of [-1, 1]) {
    const z = s * 1.19, L = 2.05, r = 0.42;      // cadena: rueda motriz detrás, tensora delante, rodillos y tejas
    P.sil('mate', 0x2a251f, [[-L - 0.0, 0.05, 0.3], [L, 0.05, 0.3], [L + 0.12, 0.45, 0.35], [L - 0.05, 0.84, 0.3], [-L + 0.05, 0.84, 0.3], [-L - 0.12, 0.45, 0.35]], 0.44, z, 0.015);
    P.sil('laca', K, [[-L + 0.45, 0.22, 0.05], [L - 0.45, 0.22, 0.05], [L - 0.5, 0.62, 0.05], [-L + 0.5, 0.62, 0.05]], 0.5, z, 0.02);
    for (const x of [-L + 0.22, L - 0.22]) { P.tubo('laca', K, [x, 0.45, z - 0.24], [x, 0.45, z + 0.24], 0.33, 22); P.tubo('metal', 0x55595f, [x, 0.45, z + s * 0.22], [x, 0.45, z + s * 0.27], 0.17, 16); }
    for (let i = 0; i < 7; i++) P.tubo('laca', 0x24272b, [-1.35 + i * 0.45, 0.2, z - 0.26], [-1.35 + i * 0.45, 0.2, z + 0.26], 0.11, 12);
    const per = []; const rec = 2 * (L - 0.3), n = 46; for (let i = 0; i < n; i++) { const t = i / n * (2 * rec + TAU * r); let x, y, a; if (t < rec) { x = -rec / 2 + t; y = 0.03; a = 0; } else if (t < rec + PI * r) { const q = (t - rec) / r; x = rec / 2 + Math.sin(q) * (r + 0.02) * 0.95; y = 0.45 - Math.cos(q) * r; a = q; } else if (t < 2 * rec + PI * r) { x = rec / 2 - (t - rec - PI * r); y = 0.87; a = PI; } else { const q = (t - 2 * rec - PI * r) / r; x = -rec / 2 - Math.sin(q) * (r + 0.02) * 0.95; y = 0.45 + Math.cos(q) * r; a = PI + q; } per.push([x, y, a]); }
    for (const [x, y, a] of per) { P.caja('mate', 0x4a4239, x, y, z, 0.13, 0.03, 0.6, 0.004, [0, 0, a]); P.caja('mate', 0x5a5044, x + Math.cos(a) * 0.03 + Math.sin(a) * 0.022, y + Math.sin(a) * 0.03 - Math.cos(a) * 0.022, z, 0.022, 0.03, 0.6, 0.004, [0, 0, a]); }
  }
  P.caja('laca', K, 0, 0.62, 0, 1.9, 0.3, 1.9, 0.05); P.tubo('laca', 0x24272b, [0, 0.75, 0], [0, 1.0, 0], 0.62, 26);
  // plataforma y contrapeso redondeado
  P.planta('laca', N, [[-2.2, -1.32, 0.3], [1.35, -1.32, 0.08], [1.35, 1.32, 0.08], [-2.2, 1.32, 0.3]], 0.98, 0.16, 0.02);
  P.planta('laca', N, [[-2.72, -0.85, 0.55], [-2.35, -1.36, 0.35], [-1.85, -1.36, 0.02], [-1.85, 1.36, 0.02], [-2.35, 1.36, 0.35], [-2.72, 0.85, 0.55]], 1.02, 1.0, 0.06);
  P.caja('reflec', 0xf0c020, -2.74, 1.35, 0, 0.012, 0.09, 1.2, 0.004);
  // capó del motor, armario del lado derecho y cabina a la izquierda
  P.sil('laca', A, [[-1.86, 1.14], [-1.86, 2.02, 0.1], [-0.6, 2.06, 0.08], [-0.6, 1.14]], 2.64, 0, 0.05); P.sil('laca', A, [[-0.6, 1.14], [-0.6, 1.96, 0.05], [0.55, 1.9, 0.12], [1.22, 1.55, 0.12], [1.28, 1.14]], 0.82, 0.9, 0.04);
  for (const s of [-1, 1]) P.rejilla('z', s, -1.3, 1.62, s * 1.32, 0.75, 0.5, 8); P.tubo('metal', 0x3a3c40, [-1.45, 2.0, 0.55], [-1.45, 2.42, 0.55], 0.06, 14); P.caja('laca', N, -1.2, 2.08, -0.25, 0.75, 0.08, 1.1, 0.03);
  P.baranda(-1.7, -0.75, 2.05, 1.2, 0.35, 2); P.baranda(-0.5, 0.5, 1.95, 1.24, 0.42, 2);
  const zc = -0.87, w = 0.92; P.sil('laca', A, [[-0.55, 1.14], [-0.55, 1.62, 0.02], [1.3, 1.62, 0.02], [1.32, 1.14, 0.1]], w, zc, 0.03);
  P.sil('vidrio', VIDRIO, [[-0.5, 1.6], [-0.5, 2.86, 0.12], [0.72, 2.9, 0.18], [1.28, 1.95, 0.1], [1.28, 1.6]], w - 0.05, zc, 0.03); P.sil('laca', N, [[-0.58, 2.82, 0.05], [-0.56, 2.96, 0.07], [0.78, 3.0, 0.1], [0.86, 2.84, 0.08]], w + 0.02, zc, 0.03);
  for (const s of [-1, 1]) { const z = zc + s * (w / 2 - 0.02); for (const [a, b] of [[[-0.52, 1.6], [-0.52, 2.88]], [[0.32, 1.6], [0.32, 2.88]], [[0.78, 2.9], [1.3, 1.95]], [[1.3, 1.95], [1.3, 1.6]]]) P.tubo('laca', N, [a[0], a[1], z], [b[0], b[1], z], 0.032, 8); }
  P.tubo('laca', N, [0.5, 1.75, zc - w / 2 - 0.05], [0.5, 2.6, zc - w / 2 - 0.05], 0.018, 7);
  // pluma en ángulo, balancín recogido y cazo apoyado
  const zb = 0.05; P.sil('laca', A, [[0.35, 1.3, 0.2], [0.1, 1.62, 0.15], [1.55, 2.98, 0.45], [2.3, 3.22, 0.35], [4.75, 2.52, 0.12], [4.85, 2.28, 0.12], [2.35, 2.66, 0.45], [1.85, 2.5, 0.4], [0.72, 1.28, 0.2]], 0.44, zb, 0.03);
  P.sil('laca', A, [[4.45, 2.72, 0.08], [4.98, 2.72, 0.12], [4.95, 2.2, 0.1], [3.95, 0.72, 0.08], [3.68, 0.7, 0.08], [3.68, 0.95, 0.08]], 0.32, zb, 0.025); for (const [x, y] of [[0.42, 1.5], [4.78, 2.4], [3.8, 0.82]]) P.tubo('metal', 0x55595f, [x, y, zb - 0.3], [x, y, zb + 0.3], 0.08, 14);
  for (const s of [-1, 1]) P.cilindro([1.15, 1.18, zb + s * 0.32], [2.2, 2.82, zb + s * 0.29], 0.075, 0.62); P.cilindro([2.45, 3.32, zb], [4.62, 2.88, zb], 0.07, 0.6); P.cilindro([4.62, 2.45, zb + 0.0], [3.55, 1.25, zb], 0.055, 0.6); P.sil('laca', K, [[2.25, 3.1], [2.3, 3.42, 0.05], [2.6, 3.4, 0.05], [2.7, 3.1]], 0.16, zb, 0.01); P.sil('laca', K, [[4.42, 2.68], [4.5, 2.98, 0.05], [4.72, 2.96, 0.05], [4.8, 2.68]], 0.16, zb, 0.01);
  const secs = []; for (let i = 0; i <= 12; i++) { const a = -0.35 + i / 12 * 3.4, r = 0.5 + 0.05 * Math.sin(i / 12 * PI); secs.push([[3.02 + Math.cos(a) * r, 0.56 - Math.sin(a) * r * 0.98 + 0.02, zb - 0.62], [3.02 + Math.cos(a) * r, 0.56 - Math.sin(a) * r * 0.98 + 0.02, zb + 0.62]]); } P.pon('laca', K, geoPiel(secs));
  for (const s of [-1, 1]) P.sil('laca', K, Array.from({ length: 13 }, (_, i) => { const a = -0.35 + i / 12 * 3.4, r = 0.5 + 0.05 * Math.sin(i / 12 * PI); return [3.02 + Math.cos(a) * r, 0.58 - Math.sin(a) * r * 0.98]; }), 0.035, zb + s * 0.62, 0.004);
  P.sil('laca', K, [[3.45, 0.62], [3.62, 1.0, 0.05], [3.9, 0.86, 0.05], [3.86, 0.62]], 0.3, zb, 0.01); for (let i = 0; i < 5; i++) P.caja('metal', 0x6d7176, 2.44, 0.7, zb - 0.5 + i * 0.25, 0.17, 0.05, 0.08, 0.01, [0, 0, 0.3]);
}
// Módulo de casa prefabricada, 11 × 4,4 m. Origen: suelo de la cubierta, centro del módulo
function dibCasa(P) {
  const X = 5.5, Z = 2.2, y0 = 0.1, y1 = 2.98, PARED = 0xdcd6c8, MAR = 0x3a3f45;
  for (const s of [-1, 1]) { P.caja('laca', 0x33373c, 0, 0.11, s * (Z - 0.09), 2 * X, 0.2, 0.14, 0.012); P.caja('laca', 0x33373c, 0, 0.05, s * 0.9, 2 * X, 0.1, 0.16, 0.01); }
  for (let x = -X + 0.1; x <= X; x += 1.08) P.caja('laca', 0x33373c, x, 0.12, 0, 0.1, 0.16, 2 * Z - 0.2, 0.01);
  P.caja('mate', PARED, 0, (y0 + y1) / 2 + 0.06, 0, 2 * X - 0.06, y1 - y0 - 0.1, 2 * Z - 0.1, 0.02);
  // tablilla horizontal por los cuatro lados, con las juntas y las esquineras
  for (let y = 0.33; y < y1 - 0.1; y += 0.17) { const c = [0xd9d3c4, 0xe0dacc, 0xd5cfbf][Math.round(y * 10) % 3]; for (const s of [-1, 1]) { P.caja('mate', c, 0, y, s * (Z - 0.035), 2 * X - 0.1, 0.16, 0.05, 0.012); P.caja('mate', c, s * (X - 0.02), y, 0, 0.05, 0.16, 2 * Z - 0.12, 0.012); } }
  for (const a of [-1, 1]) for (const b of [-1, 1]) P.caja('laca', MAR, a * (X - 0.03), 1.56, b * (Z - 0.04), 0.12, 2.72, 0.11, 0.012);
  // ventanas y puerta: marco, vidrio, travesaño, alféizar y la cinta en cruz con que se transportan
  const hueco = (s, x, y, w, h, puerta) => { const z = s * (Z + 0.002); P.caja('laca', MAR, x, y, z, w + 0.14, h + 0.14, 0.07, 0.015); P.caja(puerta ? 'laca' : 'vidrio', puerta ? 0x5a6a4e : 0x26323a, x, y, z + s * 0.022, w, h, 0.05, 0.01); if (!puerta) { P.caja('laca', MAR, x, y, z + s * 0.045, 0.05, h, 0.02, 0.005); P.caja('laca', 0xc9ccd0, x, y - h / 2 - 0.09, z + s * 0.04, w + 0.2, 0.035, 0.12, 0.008); const l = Math.hypot(w, h) * 0.94, g = Math.atan2(h, w); for (const k of [-1, 1]) P.caja('mate', 0xd8c37a, x, y, z + s * 0.058, l, 0.045, 0.004, 0.001, [0, 0, k * g]); } else { P.caja('metal', 0xb8bcc0, x + w * 0.36, y, z + s * 0.06, 0.13, 0.025, 0.03, 0.008); } };
  for (const s of [-1, 1]) { hueco(s, -3.4, 1.72, 1.5, 1.15); hueco(s, 3.3, 1.72, 1.9, 1.15); } hueco(-1, -0.2, 1.3, 0.95, 2.1, true); hueco(1, 0, 1.72, 1.2, 1.15);
  // extremo de atrás, abierto en obra: se tapa con plástico sujeto con listones
  P.caja('laca', 0xe9edf0, -X - 0.012, 1.58, 0, 0.03, 2.62, 2 * Z - 0.3, 0.01); for (const z of [-1.95, -0.98, 0, 0.98, 1.95]) P.caja('mate', 0x9a7b52, -X - 0.035, 1.58, z, 0.03, 2.62, 0.06, 0.006); for (const y of [0.35, 1.58, 2.8]) P.caja('mate', 0x9a7b52, -X - 0.04, y, 0, 0.03, 0.06, 2 * Z - 0.3, 0.006);
  // cubierta casi plana con su remate y las orejetas de izado
  P.caja('laca', MAR, 0, 3.03, 0, 2 * X, 0.14, 2 * Z, 0.02); P.caja('mate', 0x73777b, 0, 3.11, 0, 2 * X - 0.2, 0.04, 2 * Z - 0.2, 0.01); for (const a of [-1, 1]) for (const b of [-1, 1]) P.tubo('metal', ACERO, [a * 4.6, 3.12, b * 1.95], [a * 4.6, 3.24, b * 1.95], 0.05, 12);
}
HAZ.gondola = (color, op, creaVehiculo, T) => {
  const casa = !!T.rem.plataforma, C = tractora(casa ? 'casa' : 'gondola', color, op, creaVehiculo), R = casa ? { ...T.rem, W: T.rem.plataforma } : T.rem, rem = new THREE.Group(); rem.name = 'remolque:gondola';
  const m = monta('gondola', P => dibGondola(P, R), op.colorRemolque ?? 0x9a1d1a, rem), carga = new THREE.Group(); carga.position.set(casa ? -1.0 : -0.55, 0.95, 0); rem.add(carga); if (casa) monta('casa', dibCasa, 0xffffff, carga); else monta('excavadora', P => dibExcavadora(P), 0xffffff, carga); quieta(carga);
  // cadenas de amarre, paneles V-20 en las cuatro esquinas, V-6 y luces del contorno
  if (casa) monta('amarresCasa', P => { for (const s of [-1, 1]) for (const x of [-5.6, -2.7, 0.6, 3.6]) P.caja('laca', 0xe08a10, x, 0.93, s * 1.62, 0.09, 0.05, 0.36, 0.008); for (const s of [-1, 1]) for (const x of [4.55, -6.56]) P.tubo('mate', NEGRO, [x, 4.12, s * 2.06], [x, 4.19, s * 2.06], 0.07, 14); }, 0xffffff, rem);
  else monta('amarres', P => { for (const s of [-1, 1]) for (const [a, b] of [[[1.4, 1.5, s * 0.9], [3.1, 0.97, s * 1.36]], [[-2.5, 1.5, s * 0.9], [-4.1, 0.97, s * 1.36]]]) { P.tubo('metal', 0x7d8288, a, b, 0.018, 6); const c = a.map((q, i) => (q + b[i]) / 2); P.tubo('laca', 0xb3261e, c, c.map((q, i) => q + (b[i] - a[i]) * 0.16), 0.035, 8); } for (const s of [-1, 1]) for (const x of [4.55, -7.85]) { P.tubo('metal', ZINC, [x, 0.84, s * 1.45], [x, 1.62, s * 1.45], 0.022, 8); P.tubo('mate', NEGRO, [x, 1.6, s * 1.45], [x, 1.66, s * 1.45], 0.07, 14); } }, 0xffffff, rem);
  const zp = casa ? 1.95 : 1.27, yp = casa ? 1.45 : 1.3; for (const s of [-1, 1]) { panel(rem, s < 0 ? 'v20i' : 'v20d', casa ? -6.62 : -7.9, yp, s * zp, 0.42, 0.42); panel(rem, s < 0 ? 'v20d' : 'v20i', casa ? 4.56 : 4.62, yp, s * zp, 0.42, 0.42, 0); }
  const r = ruedasDe(rem, R.ejes.flatMap(x => par(x, R.W / 2 - 0.4, R.r, 0.42, { dir: x < R.ejes[0] ? 1 : 0 }))); r.sinDir = true;
  const rot = [...C.rot, ...ambar(rem, op, casa ? [4.55, -6.56].flatMap(x => [-1, 1].map(s => [x, 4.19, s * 2.06])) : [4.55, -7.85].flatMap(x => [-1, 1].map(s => [x, 1.66, s * 1.45])))];
  const v = junta(C.v, [...C.partes, m, r], rot, { remolque: rem }); v.ponCola = (q, h) => { const a = lim(giro(h - q[2]), -1, 1); r.dirige(-a * R.guia * 1.6); }; rem.position.x = -R.eng + R.del - R.L / 2; return v;
};
HAZ.casa = HAZ.gondola;

// ---------- Pala de aerogenerador ----------
// Perfil de la pala a lo largo de k (0 raíz … 1 punta): de cilindro a perfil de ala. Devuelve la sección [[x, y, z], …]
function geoPala(L, xr) {
  const n = 34, m = 28, secs = [];
  for (let i = 0; i <= n; i++) {
    const k = i / n, x = xr - L * k, t = lim((k - 0.03) / 0.17, 0, 1), f = t * t * (3 - 2 * t), cuerda = k < 0.2 ? 2.3 + (3.15 - 2.3) * f : 3.15 * (1 - (k - 0.2) / 0.8) ** 0.86 + 0.16, grueso = (2.3 * (1 - f) + f * cuerda * (0.42 - 0.26 * lim((k - 0.2) / 0.5, 0, 1))) * (k > 0.97 ? Math.sqrt(Math.max(0.02, 1 - ((k - 0.97) / 0.03) ** 2)) : 1), giroP = f * 0.16 * (1 - k), sube = -0.62 * k * k * 2.2 + 0.1 * f, s = [];
    for (let j = 0; j <= m; j++) { const a = j / m * TAU, c = Math.cos(a), d = Math.sin(a); let p = c * cuerda / 2, q = d * grueso / 2; if (f > 0) { const u = (1 - c) / 2, g = 0.2969 * Math.sqrt(u) - 0.126 * u - 0.3516 * u * u + 0.2843 * u ** 3 - 0.1015 * u ** 4; const qa = Math.sign(d) * g * 5 * grueso; q = q * (1 - f) + qa * f; p += -f * cuerda * 0.12; }
      s.push([x, p * Math.cos(giroP) - q * Math.sin(giroP) + sube, q * Math.cos(giroP) + p * Math.sin(giroP)]); }
    secs.push(s);
  }
  return suaviza(geoPiel(secs).toNonIndexed(), 60);
}
function dibPala(P, R) {
  const L2 = R.L / 2, W2 = R.W / 2, C = 0xffffff, yb = 2.72, xk = L2 - R.del, G = 0x2b2e33;
  // cuello y bastidor de la raíz
  for (const s of [-1, 1]) P.sil('pinta', C, [[L2, 1.34], [L2, 1.62, 0.05], [xk - 1.6, 1.62, 0.25], [xk - 2.6, 1.08, 0.2], [xk - 4.6, 1.08], [xk - 4.6, 0.66], [xk - 2.3, 0.66, 0.2], [xk - 1.5, 1.3, 0.2]], 0.2, s * 0.55, 0.012);
  P.caja('pinta', C, xk, 1.6, 0, 2.3, 0.06, 2.45, 0.02); P.caja('pinta', C, L2 - 0.04, 1.5, 0, 0.08, 0.26, 2.45, 0.02); P.caja('mate', 0x15171a, xk, 1.3, 0, 1.2, 0.05, 1.05, 0.02); P.tubo('metal', ACERO, [xk, 1.28, 0], [xk, 1.14, 0], 0.045, 14);
  // viga central extensible: tres tramos, cada uno dentro del anterior
  const x9 = R.ejes[2] - 0.75, tr = [[xk - 3.4, xk - 13.5, 0.5, 0.56], [xk - 13.2, xk - 22.5, 0.42, 0.48], [xk - 22.2, x9 + 0.4, 0.34, 0.4]]; for (const [a, b, h, w] of tr) { P.caja('pinta', C, (a + b) / 2, 0.88, 0, a - b, h, w, 0.03); P.caja('laca', G, b + 0.1, 0.88, 0, 0.22, h + 0.06, w + 0.06, 0.02); for (let x = a - 1; x > b + 1; x -= 1.6) for (const s of [-1, 1]) P.caja('laca', G, x, 0.88, s * w / 2, 0.16, 0.09, 0.02, 0.01); }
  // mangueras y cables bajo la viga
  for (const z of [-0.12, 0.12]) P.cadena('mate', 0x101113, Array.from({ length: 12 }, (_, i) => [xk - 3.5 - i * (xk - 3.5 - x9 - 1) / 11, 0.58 - (i % 2) * 0.07, z]), 0.022, 6);
  // carro trasero de tres ejes que giran, con su plataforma
  const xb = R.ejes[1]; for (const s of [-1, 1]) P.caja('pinta', C, xb, 1.0, s * 0.5, 4.3, 0.26, 0.14, 0.02); P.caja('pinta', C, xb, 1.16, 0, 4.4, 0.06, 2.5, 0.02); ejesDe(P, R.ejes, R.r, R.W, R.r); for (const x of R.ejes) alas(P, x, W2 - 0.4, R.r, 0.56);
  for (const s of [-1, 1]) for (const x of [xb + 1.9, xb - 1.9]) P.caja('laca', G, x, 1.28, s * 1.05, 0.5, 0.2, 0.36, 0.03);
  // cunas: aro de la raíz y horquilla de detrás, con almohadillas
  const xr = L2 - 0.35; P.pon('laca', 0x8f1c18, new THREE.TorusGeometry(1.3, 0.09, 10, 40), M(xr - 0.5, yb, 0, [0, PI / 2, 0])); for (const s of [-1, 1]) { P.tubo('laca', 0x8f1c18, [xr - 0.5, 1.62, s * 1.1], [xr - 0.5, yb, s * 1.32], 0.08, 10); P.tubo('laca', 0x8f1c18, [xr - 2.4, 1.0, s * 0.5], [xr - 0.5, yb - 0.5, s * 1.2], 0.06, 10); P.tubo('laca', 0x8f1c18, [xb, 1.18, s * 0.95], [xb, 3.15, s * 0.8], 0.09, 10); P.caja('mate', 0x141517, xb, 2.35, s * 0.62, 0.55, 1.0, 0.16, 0.05); }
  P.caja('laca', 0x8f1c18, xb, 1.28, 0, 0.5, 0.18, 2.1, 0.02); P.caja('mate', 0x141517, xb, 1.5, 0, 0.6, 0.24, 0.9, 0.06);
  // la pala y su punta señalizada
  P.pon('laca', 0xeceeec, geoPala(43.4, xr), M(0, yb, 0)); P.tubo('mate', 0x9a9d9c, [xr + 0.015, yb, 0], [xr - 0.02, yb, 0], 1.12, 36); P.tubo('mate', 0x24262a, [xr + 0.02, yb, 0], [xr - 0.05, yb, 0], 1.0, 36); for (let i = 0; i < 40; i++) { const a = i / 40 * TAU; P.tubo('metal', 0x8a8f95, [xr, yb + Math.cos(a) * 1.07, Math.sin(a) * 1.07], [xr + 0.12, yb + Math.cos(a) * 1.07, Math.sin(a) * 1.07], 0.018, 6); }
  for (const x of [xr - 9, xb + 0.35, xb - 0.35]) { const y = yb; for (const s of [-1, 1]) P.tubo('mate', 0xd07a16, [x, y - 1.2, s * 0.62], [x, y + 0.55, s * 0.5], 0.014, 6); }
  // luces del carro
  P.caja('laca', 0x24262a, x9 - 0.05, 0.78, 0, 0.12, 0.2, 2.5, 0.02); P.trasera(x9 - 0.12, 0.78, W2 - 0.05, { h: 0.12, yTri: 0.17, zTri: 0.62, roja: true, placa2: [x9 - 0.122, 0.62, 0.75] });
  P.marcado(ROJO, 'x', -1, -W2 + 0.15, W2 - 0.15, 1.16, x9 + 0.7); for (const s of [-1, 1]) for (let x = xk - 4; x > x9; x -= 3) P.caja('reflec', AMBAR, x, 0.98, s * 0.33, 0.12, 0.05, 0.02);
}
HAZ.pala = (color, op, creaVehiculo, T) => {
  const C = tractora('pala', color, op, creaVehiculo), R = T.rem, rem = new THREE.Group(); rem.name = 'remolque:pala'; const x1 = -R.L / 2;
  const m = monta('pala', P => dibPala(P, R), op.colorRemolque ?? 0x1f4f8a, rem);
  // extremo de la pala: dos V-20 en V invertida, luz roja y dos ámbar
  monta('puntaPala', P => { const y = 2.02; P.caja('mate', 0x1a1b1e, x1 + 0.75, y, 0, 0.5, 0.62, 0.42, 0.06); P.tubo('metal', ZINC, [x1 + 0.1, y - 0.15, -1.0], [x1 + 0.1, y - 0.15, 1.0], 0.025, 8); P.tubo('metal', ZINC, [x1 + 0.5, y - 0.15, 0], [x1 + 0.1, y - 0.15, 0], 0.03, 8); for (const s of [-1, 1]) P.tubo('mate', NEGRO, [x1 + 0.1, y + 0.1, s * 0.98], [x1 + 0.1, y + 0.17, s * 0.98], 0.07, 14); }, 0xffffff, rem);
  const luz = monta('luzPunta', P => { for (const s of [-1, 1]) { P.luz('pos', x1 + 0.05, 1.5, s * 0.62, 0.12, 0.08, 0.5); P.luz('freno', x1 + 0.05, 1.5, s * 0.48, 0.12, 0.08, 0.8); P.luz(s < 0 ? 'intIzq' : 'intDer', x1 + 0.05, 1.5, s * 0.78, 0.12, 0.08, 0.6); } P.caja('mate', NEGRO, x1 + 0.09, 1.5, 0, 0.04, 0.14, 1.75, 0.02); for (const s of [-1, 1]) P.tubo('metal', ZINC, [x1 + 0.11, 1.5, s * 0.3], [x1 + 0.11, 1.9, s * 0.3], 0.014, 6); }, 0xffffff, rem);
  for (const s of [-1, 1]) { panel(rem, s < 0 ? 'v20i' : 'v20d', x1 + 0.07, 1.86, s * 0.42, 0.5, 0.5); panel(rem, s < 0 ? 'v20i' : 'v20d', R.ejes[2] - 0.86, 1.36, s * 1.0, 0.42, 0.42); }
  panel(rem, 'v6', R.ejes[2] - 0.89, 1.0, 0, 0.55, 0.13);
  const r = ruedasDe(rem, R.ejes.flatMap(x => par(x, R.W / 2 - 0.4, R.r, 0.42, { dir: 1 }))); r.sinDir = true;
  const rot = [...C.rot, ...ambar(rem, op, [-1, 1].map(s => [x1 + 0.1, 2.19, s * 0.98]))];
  const v = junta(C.v, [...C.partes, m, luz, r], rot, { remolque: rem }); v.ponCola = (q, h) => { const a = lim(giro(h - q[2]), -1, 1); r.dirige(lim(-a * R.guia, -0.75, 0.75)); }; rem.position.x = -R.eng + R.del - R.L / 2; return v;
};

// ---------- Tren de carretera: tractora, remolque puente con caja y semirremolque ----------
function dibCajaCarga(P, x0, x1, W, y0, y1, cubo = 'lona') {      // caja móvil de lona con testero, ojetes y listones
  const xc = (x0 + x1) / 2, L = x1 - x0; P.caja(cubo, 0xffffff, xc, (y0 + y1) / 2 + 0.02, 0, L - 0.06, y1 - y0 - 0.06, W - 0.04, 0.05); P.caja('laca', 0xc9ccd0, xc, y0 + 0.05, 0, L, 0.14, W, 0.02); P.caja('laca', 0xc9ccd0, xc, y1 - 0.03, 0, L, 0.08, W, 0.03);
  for (const x of [x0 + 0.05, x1 - 0.05]) for (const s of [-1, 1]) P.caja('laca', 0xc9ccd0, x, (y0 + y1) / 2, s * (W / 2 - 0.05), 0.12, y1 - y0, 0.12, 0.02);
  for (const s of [-1, 1]) { for (let x = x0 + 0.5; x < x1 - 0.2; x += 0.62) { P.caja('mate', 0x2a2c30, x, y0 + 0.24, s * (W / 2 - 0.008), 0.05, 0.42, 0.012, 0.004); P.caja('metal', ZINC, x, y0 + 0.12, s * (W / 2 + 0.006), 0.06, 0.09, 0.02, 0.005); } for (let x = x0 + 1.9; x < x1 - 0.6; x += 1.9) P.caja(cubo, 0xe2e2e2, x, (y0 + y1) / 2, s * (W / 2 - 0.016), 0.05, y1 - y0 - 0.3, 0.02, 0.008); P.marcado(0xf0f0ea, 'z', s, x0 + 0.15, x1 - 0.15, y0 + 0.05, s * (W / 2 + 0.002)); }
  // puertas de detrás
  P.caja('laca', 0xd8dadd, x0 - 0.01, (y0 + y1) / 2, 0, 0.03, y1 - y0 - 0.2, W - 0.24, 0.02); P.caja('mate', 0x1c1e21, x0 - 0.028, (y0 + y1) / 2, 0, 0.012, y1 - y0 - 0.22, 0.025, 0.003); for (const z of [-0.78, -0.3, 0.3, 0.78]) P.tubo('metal', ALU, [x0 - 0.05, y0 + 0.18, z], [x0 - 0.05, y1 - 0.18, z], 0.018, 8);
}
function dibPuente(P, R) {
  const L2 = R.L / 2, W = R.W, W2 = W / 2, xk = L2 - R.del, x0 = L2 - R.caja, x9 = -L2, G = 0x24262a; dibCajaCarga(P, x0, L2, W, 1.24, 3.98);
  for (const s of [-1, 1]) { P.caja('laca', G, (x9 + L2) / 2, 1.02, s * 0.45, R.L - 0.1, 0.24, 0.12, 0.015); } for (let x = x9 + 0.4; x < L2; x += 1.2) P.caja('laca', G, x, 1.02, 0, 0.08, 0.16, 0.9, 0.01); P.tubo('metal', ACERO, [xk, 0.92, 0], [xk, 1.14, 0], 0.05, 14); P.caja('laca', G, xk, 1.12, 0, 1.3, 0.05, 1.1, 0.02);
  ejesDe(P, R.ejes, R.r, W, R.r); for (const x of R.ejes) alas(P, x, W2 - 0.24, R.r, 0.42);
  // quinta rueda para el segundo remolque, sobre su plancha engrasada
  const xq = -R.rem.eng; P.caja('laca', G, xq, 1.13, 0, 1.2, 0.06, 1.1, 0.02); P.planta('mate', 0x101113, [[xq - 0.5, -0.42, 0.18], [xq + 0.45, -0.5, 0.2], [xq + 0.45, 0.5, 0.2], [xq - 0.5, 0.42, 0.18]], 1.15, 0.08, 0.015); P.caja('laca', G, x9 + 0.05, 0.98, 0, 0.1, 0.18, 2.4, 0.02);
  // protección lateral, patas y bandeja
  for (const s of [-1, 1]) { const a = R.ejes[0] + 0.75, b = xk - 1.4; for (const y of [0.55, 0.85]) P.caja('metal', ALU, (a + b) / 2, y, s * (W2 - 0.05), b - a, 0.11, 0.03, 0.01); for (let x = a + 0.3; x < b; x += 1.15) P.caja('laca', G, x, 0.82, s * (W2 - 0.09), 0.06, 0.62, 0.05, 0.01); P.caja('laca', G, xk - 1.75, 0.72, s * 0.75, 0.13, 0.62, 0.13, 0.02); P.caja('laca', G, xk - 1.75, 0.38, s * 0.75, 0.26, 0.05, 0.3, 0.01); for (const x of [xk - 2.6, xk - 4.2]) P.caja('reflec', AMBAR, x, 0.7, s * (W2 - 0.03), 0.1, 0.045, 0.012); P.luz('pos', L2 + 0.005, 3.82, s * 1.1, 0.1, 0.05, 0.25, 1, 'posB'); }
  P.trasera(x9, 0.86, W2 - 0.08, { h: 0.12, yTri: -0.15, zTri: 0.62 });
}
HAZ.tren = (color, op, creaVehiculo, T) => {
  const base = creaVehiculo('camion', color, { ...op, modelo: op.maqueta ? undefined : 'man_tgx', sinNiveles: true }), R = T.rem, S = R.rem, rem = new THREE.Group(), semi = base.remolque; rem.name = 'remolque:tren'; semi.name = 'remolque2:tren'; rem.add(semi);
  const m = monta('puenteTren', P => dibPuente(P, R), op.colorRemolque ?? 0x2d6a4f, rem), r = ruedasDe(rem, R.ejes.flatMap(x => par(x, R.W / 2 - 0.23, R.r, 0.38)));
  panel(semi, 'v6', -S.L / 2 - 0.05, 1.34, 0, 0.56, 0.2);      // V-6: vehículo largo
  const v = junta({ ...base, tipo: 'tren', modelo: T.nombre }, [m, r], [], { remolque: rem }); v.ponConductor = base.ponConductor; v.lejosConductor = base.lejosConductor;
  const pone = (q, p, h) => { const dx = q[0] - p[0], dy = q[1] - p[1], c = Math.cos(p[2]), s = Math.sin(p[2]); semi.position.set(dx * c + dy * s, 0, dx * s - dy * c); semi.rotation.y = giro(q[2] - p[2]); };
  v.ponCola = q => { if (q.rem) pone(q.rem, q); }; semi.position.x = -S.eng + S.del - S.L / 2; rem.position.x = -R.eng + R.del - R.L / 2; return v;
};

// ---------- Hormigonera de cuatro ejes ----------
const CUBA = [[2.05, 0.62], [1.98, 0.82], [1.45, 1.02], [0.55, 1.2], [-0.45, 1.2], [-1.35, 1.0], [-2.1, 0.68], [-2.3, 0.6], [-2.34, 0.52]];      // perfil de la cuba [largo, radio]
const radioCuba = x => { for (let i = 0; i + 1 < CUBA.length; i++) if (x <= CUBA[i][0] && x >= CUBA[i + 1][0]) { const k = (CUBA[i][0] - x) / (CUBA[i][0] - CUBA[i + 1][0]); return CUBA[i][1] + (CUBA[i + 1][1] - CUBA[i][1]) * k; } return 0.5; };
function dibCuba(P) {      // eje a lo largo de X, centrado; gira
  const eje = new THREE.Matrix4().makeRotationZ(-PI / 2); P.pon('laca', 0xe9eae7, suaviza(new THREE.LatheGeometry(CUBA.map(([x, r]) => new THREE.Vector2(r, x)).reverse(), 44).toNonIndexed(), 26), eje);
  // dos franjas en espiral: hacen que se vea girar la cuba
  for (const [des, color] of [[0, 0x1d4f8c], [PI, 0x1d4f8c]]) { const a = [], b = []; const secs = []; for (let i = 0; i <= 60; i++) { const x = 1.5 - 3.0 * i / 60, w = des + i / 60 * TAU * 0.8, fila = []; for (let j = 0; j <= 4; j++) { const q = w + j / 4 * 0.42, r = radioCuba(x) + 0.006; fila.push([x, Math.cos(q) * r, Math.sin(q) * r]); } secs.push(fila); } P.pon('laca', color, geoPiel(secs)); }
  P.tubo('metal', 0x8a8f95, [-1.62, 0, 0], [-1.46, 0, 0], 0.985, 44); P.tubo('laca', 0x2a2c30, [2.03, 0, 0], [2.12, 0, 0], 0.5, 26); P.tubo('mate', 0x0d0e0f, [-2.345, 0, 0], [-2.33, 0, 0], 0.47, 26);
  for (const a of [0, PI]) { P.caja('laca', 0xc7c9c6, 0.1, Math.cos(a) * 1.19, Math.sin(a) * 1.19, 0.5, 0.06, 0.5, 0.02, [a, 0, 0]); }
}
function dibHormigonera(P, T) {
  const x1 = -T.L / 2, W2 = T.W / 2, G = 0x25272b; for (const s of [-1, 1]) { P.caja('laca', G, -1.25, 0.98, s * 0.42, 6.6, 0.26, 0.09, 0.015); P.caja('laca', G, -1.35, 1.18, s * 0.5, 5.6, 0.16, 0.12, 0.015); } for (let x = -4.4; x < 1.8; x += 1.05) P.caja('laca', G, x, 1.0, 0, 0.09, 0.18, 0.85, 0.01);
  ejesDe(P, [T.ejes[1], T.ejes[2], T.ejes[3]], T.r, T.W, T.r); for (const x of T.ejes.slice(2)) alas(P, x, W2 - 0.34, T.r, 0.62); alas(P, T.ejes[1], W2 - 0.2, T.r, 0.4);
  // depósito, calderines y protección lateral entre ejes
  for (const s of [-1, 1]) { if (s > 0) { P.tubo('metal', 0xa9adb1, [0.55, 0.78, 0.93], [-1.15, 0.78, 0.93], 0.29, 26); for (const x of [0.2, -0.8]) P.tubo('laca', G, [x - 0.03, 0.78, 0.93], [x + 0.03, 0.78, 0.93], 0.3, 26); } else { P.caja('mate', 0x1b1d20, 0.2, 0.8, -0.95, 0.75, 0.48, 0.5, 0.05); for (const y of [0.66, 0.9]) P.tubo('laca', G, [-0.32, y, -0.95], [-1.15, y, -0.95], 0.11, 14); } P.caja('metal', ALU, -0.3, 0.42, s * (W2 - 0.03), 1.75, 0.09, 0.03, 0.01); }
  // soporte de delante con el reductor; soporte de detrás con los rodillos
  P.caja('laca', G, 0.98, 1.68, 0, 0.32, 0.95, 0.95, 0.05); P.tubo('laca', 0x33363b, [1.05, 1.95, 0], [0.68, 1.88, 0], 0.32, 22); for (const s of [-1, 1]) { P.sil('laca', G, [[-3.5, 1.2], [-2.55, 1.2], [-2.75, 1.95, 0.05], [-3.1, 2.0, 0.05]], 0.1, s * 0.72, 0.01); P.tubo('metal', 0x8a8f95, [-3.02, 2.02, s * 0.62], [-2.84, 2.02, s * 0.62], 0.16, 18); }
  // tolva, canaleta y escalera
  const tolva = []; for (const [y, a, b, x] of [[3.88, 0.75, 0.62, -4.0], [3.2, 0.42, 0.36, -3.9], [3.05, 0.4, 0.34, -3.9]]) { const s = []; for (let i = 0; i <= 28; i++) { const q = i / 28 * TAU; s.push([x + Math.sign(Math.cos(q)) * Math.abs(Math.cos(q)) ** 0.5 * b, y, Math.sign(Math.sin(q)) * Math.abs(Math.sin(q)) ** 0.5 * a]); } tolva.push(s); } P.pon('laca', 0x1d4f8c, geoPiel(tolva));
  for (const s of [-1, 1]) { P.tubo('laca', G, [-3.55, 1.25, s * 0.62], [-4.05, 3.3, s * 0.5], 0.05, 10); P.tubo('laca', G, [-4.35, 1.05, s * 0.55], [-4.08, 3.1, s * 0.45], 0.04, 10); }
  const can = (a, b, w) => { const S = [], A = V3(...a), B = V3(...b); for (let i = 0; i <= 8; i++) { const p = A.clone().lerp(B, i / 8), s = []; for (let j = 0; j <= 10; j++) { const q = PI + j / 10 * PI; s.push([p.x + 0.0, p.y + Math.sin(q) * w * 0.8, p.z + Math.cos(q) * w]); } S.push(s); } P.pon('laca', 0x8d9298, geoPiel(S)); };
  can([-3.75, 2.55, 0], [-4.55, 1.95, 0], 0.36); can([-4.42, 1.98, 0], [-4.62, 1.62, 0], 0.33);
  P.pon('laca', 0x8d9298, geoPiel([0, 1].map(k => Array.from({ length: 11 }, (_, j) => { const q = PI + j / 10 * PI; return [-3.6 + 2.1 * k, 1.62 + Math.sin(q) * 0.24, 1.02 + Math.cos(q) * 0.2]; })))); P.tubo('laca', G, [-3.4, 1.35, 1.02], [-3.4, 1.42, 0.5], 0.03, 8); P.tubo('laca', G, [-1.8, 1.35, 1.02], [-1.8, 1.42, 0.5], 0.03, 8);      // tramos de canaleta en su soporte
  for (const s of [-0.18, 0.18]) P.tubo('metal', ALU, [-4.5, 0.95, -0.95 + s], [-4.3, 3.35, -0.95 + s], 0.02, 8); for (let i = 0; i < 9; i++) P.tubo('metal', ALU, [-4.49 + i * 0.022, 1.1 + i * 0.27, -1.13], [-4.49 + i * 0.022, 1.1 + i * 0.27, -0.77], 0.015, 7); P.caja('metal', 0x7f848a, -4.2, 3.12, -0.95, 0.55, 0.04, 0.5, 0.01); P.tubo('metal', ALU, [-4.42, 3.14, -1.18], [-4.42, 4.0, -1.18], 0.018, 7); P.tubo('metal', ALU, [-3.96, 3.14, -1.18], [-3.96, 4.0, -1.18], 0.018, 7); P.tubo('metal', ALU, [-4.42, 4.0, -1.18], [-3.96, 4.0, -1.18], 0.018, 7);
  P.tubo('laca', 0xe9eae7, [0.75, 1.75, -0.92], [-0.35, 1.75, -0.92], 0.26, 22); P.cadena('mate', 0x101113, [[-0.4, 1.75, -0.95], [-1.6, 1.45, -1.1], [-3.4, 1.4, -1.1], [-4.2, 2.6, -0.62]], 0.025, 7);      // depósito de agua
  P.caja('laca', 0x24262a, x1 + 0.07, 0.72, 0, 0.12, 0.18, 2.44, 0.02); P.trasera(x1, 0.72, W2 - 0.05, { h: 0.12, yTri: 0.17, zTri: 0.16 }); P.marcado(ROJO, 'x', -1, -0.55, 0.55, 0.9, x1 + 0.08); for (const s of [-1, 1]) { P.marcado(0xf0c020, 'z', s, -4.4, 1.6, 1.12, s * (0.565)); for (const x of [0.6, -1.2, -4.4]) P.caja('reflec', AMBAR, x, 0.6, s * (W2 - 0.015), 0.1, 0.045, 0.012); }
}
HAZ.hormigonera = (color, op, creaVehiculo, T) => {
  const { v } = cabeza('hormigonera', color, op, creaVehiculo, { corta: { x0: -0.02, xs: 0.4, ys: 1.35 } }), g = v.grupo, m = monta('hormigonera', P => dibHormigonera(P, T), color, g), cu = new THREE.Group(), gira = new THREE.Group(); cu.position.set(-1.42, 2.62, 0); cu.rotation.z = -0.2; g.add(cu); cu.add(gira); gira.name = 'cuba'; monta('cuba', dibCuba, color, gira);
  const r = ruedasDe(g, [...par(T.ejes[1], T.W / 2 - 0.2, T.r, 0.31, { dir: 0.62 }), ...doble(T.ejes[2], T.W, T.r), ...doble(T.ejes[3], T.W, T.r)]);
  return junta(v, [m, r, { ponRuedas() { gira.rotation.x = performance.now() / 1000 * 0.55 % TAU; } }], ambar(g, op, [[1.8 + 1.7, 3.36, -0.55]]));      // la cuba gira siempre: el hormigón no puede pararse
};

// ---------- Camión rígido de caja cerrada (permiso C) ----------
function dibRigido(P, T) {
  const x1 = -T.L / 2, x2 = 2.0, L = x2 - x1 - 0.04, xc = (x1 + x2) / 2, W = T.W, W2 = W / 2, G = 0x25272b, y0 = 1.14, y1 = 3.72, H = y1 - y0, B = 0xf0f1ee;
  for (const s of [-1, 1]) P.caja('laca', G, xc + 0.35, 0.98, s * 0.42, 7.2, 0.24, 0.09, 0.015); ejesDe(P, T.ejes.slice(1), T.r, W, T.r); for (const x of T.ejes.slice(1)) alas(P, x, W2 - 0.34, T.r, 0.62);
  P.caja('laca', 0x3a3d42, xc, y0 - 0.02, 0, L, 0.14, W - 0.04, 0.02); P.caja('laca', B, xc, (y0 + y1) / 2 + 0.05, 0, L, H, W, 0.035);      // suelo y caja
  for (const s of [-1, 1]) {
    for (const y of [y0 + 0.1, y1 + 0.02]) P.caja('metal', 0xb9bdc1, xc, y, s * (W2 - 0.005), L, 0.09, 0.03, 0.008); for (const x of [x1 + 0.05, x2 - 0.07]) P.caja('metal', 0xb9bdc1, x, (y0 + y1) / 2 + 0.05, s * (W2 - 0.012), 0.09, H, 0.05, 0.02);
    P.caja('pinta', 0xffffff, xc, y0 + 0.52, s * (W2 + 0.002), L - 0.24, 0.3, 0.006, 0.002); P.marcado(0xf0f0ea, 'z', s, x1 + 0.2, x2 - 0.2, y0 + 0.02, s * (W2 + 0.012));      // franja del color de la cabina
    P.caja('metal', ALU, 0.15, 0.55, s * (W2 - 0.04), 2.6, 0.1, 0.03, 0.01); P.caja('metal', ALU, 0.15, 0.82, s * (W2 - 0.04), 2.6, 0.1, 0.03, 0.01); for (const x of [1.1, 0.1, -0.9]) P.caja('laca', G, x, 0.8, s * (W2 - 0.08), 0.06, 0.62, 0.05, 0.01);      // defensa lateral
    P.caja('metal', 0xd7dadc, x1 + 0.0, (y0 + y1) / 2 + 0.05, s * (W2 / 2 - 0.01), 0.035, H - 0.12, W2 - 0.09, 0.012); P.tubo('metal', 0x8d9296, [x1 - 0.035, y0 + 0.1, s * 0.22], [x1 - 0.035, y1 - 0.05, s * 0.22], 0.017, 8); P.caja('metal', 0x6d7277, x1 - 0.045, 1.9, s * 0.22, 0.03, 0.05, 0.22, 0.01);      // dos puertas con su falleba
    for (const y of [1.45, 2.2, 2.95, 3.5]) P.caja('metal', 0x8d9296, x1 - 0.02, y, s * (W2 - 0.05), 0.03, 0.06, 0.14, 0.008);
    P.luz('pos', x1 + 0.0, 3.78, s * 1.1, 0.12, 0.05, 0.25); P.luz('pos', x2 + 0.0, 3.78, s * 1.1, 0.12, 0.05, 0.22, 1, 'posB'); P.cinta(ROJO, x1 - 0.02, s * (W2 - 0.03), y0 + 0.1, y1 - 0.1);
  }
  for (const [a, b] of [[1.3, 0.85], [0.3, 0.7]]) P.caja('mate', 0x1b1d20, a, 0.78, a > 1 ? -0.92 : 0.95, b, 0.48, 0.5, 0.05); P.caja('metal', 0x9a9fa4, 0.2, 0.78, -0.95, 0.9, 0.48, 0.5, 0.08);
  P.caja('laca', 0x24262a, x1 + 0.07, 0.6, 0, 0.12, 0.16, 2.44, 0.02); P.trasera(x1, 0.78, W2 - 0.05, { h: 0.12, yTri: 0.17, zTri: 0.16 }); P.marcado(ROJO, 'x', -1, -W2 + 0.1, W2 - 0.1, y0 + 0.02, x1 - 0.02);
}
HAZ.rigido = (color, op, creaVehiculo, T) => {
  const { v, base } = cabeza('rigido', color, op, creaVehiculo, { corta: { x0: -0.02, xs: 0.4, ys: 1.35 } }), g = v.grupo; let cu = null;
  if (base.cuadro) v.cuadro = () => { const s = base.cuadro(); if (s && (!cu || cu.de !== s)) cu = { ...s, en: base.grupo, de: s }; return s ? cu : null; };      // el cuadro, en la cabina (que va más adelante que en el articulado)
  const m = monta('rigido', P => dibRigido(P, T), color, g), r = ruedasDe(g, doble(T.ejes[1], T.W, T.r)); return junta(v, [m, r]);
};

// ---------- Camión de ganado ----------
function dibGanado(P, T) {
  const x1 = -T.L / 2, x2 = 2.25, L = x2 - x1 - 0.04, xc = (x1 + x2) / 2, W = T.W, W2 = W / 2, G = 0x25272b, A = 0xc6cacd, y0 = 1.18, y1 = 3.86;
  for (const s of [-1, 1]) P.caja('laca', G, xc + 0.3, 0.98, s * 0.42, 7.6, 0.24, 0.09, 0.015); ejesDe(P, T.ejes.slice(1), T.r, W, T.r); for (const x of T.ejes.slice(1)) alas(P, x, W2 - 0.34, T.r, 0.62);
  // suelo, techo y esquinas
  P.caja('laca', 0x9a1f1c, xc, y0, 0, L, 0.16, W, 0.02); P.caja('metal', 0x8d9296, xc, y0 + 0.09, 0, L - 0.1, 0.03, W - 0.1, 0.005); P.caja('laca', 0xe8e9e6, xc, y1 + 0.04, 0, L, 0.1, W, 0.05); for (const x of [x1 + 0.08, x2 - 0.08]) for (const s of [-1, 1]) P.caja('metal', A, x, (y0 + y1) / 2, s * (W2 - 0.06), 0.14, y1 - y0, 0.12, 0.04);
  // costados: lamas de aluminio con huecos de ventilación entre ellas, y pies derechos
  const lamas = [[1.36, 0.3], [1.66, 0.24], [2.36, 0.14], [2.62, 0.2], [2.9, 0.2], [3.56, 0.16], [3.76, 0.16]]; for (const s of [-1, 1]) { for (const [y, h] of lamas) { P.caja('metal', A, xc, y, s * (W2 - 0.025), L - 0.2, h, 0.045, 0.012); P.caja('metal', 0x8f9499, xc, y - h / 2 + 0.02, s * (W2 + 0.0), L - 0.2, 0.02, 0.012, 0.004); } for (let x = x1 + 1.35; x < x2 - 0.5; x += 1.22) P.caja('metal', 0xb3b7bb, x, (y0 + y1) / 2, s * (W2 - 0.02), 0.09, y1 - y0, 0.06, 0.01); for (const y of [2.0, 2.16, 3.16, 3.34]) P.tubo('metal', 0x9a9fa4, [x1 + 0.1, y, s * (W2 - 0.05)], [x2 - 0.1, y, s * (W2 - 0.05)], 0.018, 7); P.marcado(0xf0f0ea, 'z', s, x1 + 0.2, x2 - 0.2, y0, s * (W2 + 0.002)); P.caja('metal', ALU, 0.2, 0.55, s * (W2 - 0.04), 2.7, 0.1, 0.03, 0.01); P.caja('metal', ALU, 0.2, 0.82, s * (W2 - 0.04), 2.7, 0.1, 0.03, 0.01); for (const x of [0.6, -0.8]) P.caja('laca', G, x, 0.8, s * (W2 - 0.08), 0.06, 0.55, 0.05, 0.01); for (const x of [1.4, -0.9, -4.6]) P.caja('reflec', AMBAR, x, 1.03, s * (W2 - 0.02), 0.1, 0.045, 0.012); }
  P.caja('metal', A, x2 - 0.03, (y0 + y1) / 2, 0, 0.05, y1 - y0, W - 0.1, 0.02); P.caja('laca', 0xd9dbd8, xc, 2.46, 0, L - 0.2, 0.05, W - 0.12, 0.01);      // testero y piso de arriba
  P.caja('mate', 0xb59a5a, xc, y0 + 0.12, 0, L - 0.25, 0.05, W - 0.16, 0.02); P.caja('mate', 0xb59a5a, xc, 2.5, 0, L - 0.25, 0.04, W - 0.16, 0.02);      // paja
  // rampa trasera cerrada con listones, y puertas de arriba
  P.caja('metal', A, x1 + 0.02, 1.86, 0, 0.05, 1.26, W - 0.24, 0.02); for (let i = 0; i < 6; i++) P.caja('metal', 0x8f9499, x1 - 0.012, 1.36 + i * 0.2, 0, 0.03, 0.04, W - 0.36, 0.008); for (const s of [-1, 1]) { P.cilindro([x1 + 0.0, 2.6, s * (W2 - 0.12)], [x1 + 0.0, 1.45, s * (W2 - 0.12)], 0.035); for (const [y, h] of [[2.68, 0.2], [2.98, 0.2], [3.62, 0.24]]) P.caja('metal', A, x1 + 0.02, y, s * (W2 / 2 - 0.05), 0.045, h, W2 - 0.18, 0.012); } P.caja('metal', 0xb3b7bb, x1 + 0.01, 3.15, 0, 0.06, 1.3, 0.09, 0.01);
  for (const [a, b] of [[1.35, 0.9], [0.2, 0.75]]) { P.caja('mate', 0x1b1d20, a, 0.78, a > 1 ? -0.92 : 0.95, b, 0.48, 0.5, 0.05); } P.caja('metal', 0x9a9fa4, -0.35, 0.78, -0.95, 0.8, 0.48, 0.5, 0.05);
  P.caja('laca', 0x24262a, x1 + 0.07, 0.72, 0, 0.12, 0.18, 2.44, 0.02); P.trasera(x1, 0.72, W2 - 0.05, { h: 0.12, yTri: 0.17, zTri: 0.16 }); P.marcado(ROJO, 'x', -1, -W2 + 0.1, W2 - 0.1, y0, x1 - 0.006); for (const s of [-1, 1]) P.cinta(ROJO, x1 + 0.005, s * (W2 - 0.05), y0 + 0.1, y1 - 0.1);
  for (const s of [-1, 1]) { P.luz('pos', x1 + 0.01, 3.9, s * 1.1, 0.12, 0.05, 0.25); P.luz('pos', x2 + 0.01, 3.9, s * 1.1, 0.12, 0.05, 0.22, 1, 'posB'); }
}
HAZ.camion_ganado = (color, op, creaVehiculo, T) => {
  const { v } = cabeza('camion_ganado', color, op, creaVehiculo, { corta: { x0: -0.02, xs: 0.4, ys: 1.35 } }), g = v.grupo, caja = new THREE.Group(); caja.name = 'caja'; g.add(caja);
  const m = monta('ganado', P => dibGanado(P, T), color, caja), r = ruedasDe(g, [...doble(T.ejes[1], T.W, T.r), ...doble(T.ejes[2], T.W, T.r)]);
  // tres vacas y seis ovejas: se ven entre las lamas y se vencen hacia fuera en las curvas
  const bichos = []; const pon = (t, mo, x, y, z, gi, e) => { const b = creaVehiculo(t, 0xffffff, { modelo: mo, sinNiveles: true }); b.grupo.position.set(x, y, z); b.grupo.rotation.y = gi; b.grupo.scale.setScalar(e); b.grupo.traverse(o => { o.userData.sinAbollar = true; if (o.isMesh) o.castShadow = false; }); caja.add(b.grupo); bichos.push(b.grupo); };
  pon('vaca', 'retinta', 0.7, 1.33, -0.42, 0.12, 0.8); pon('vaca', 'rubia', -1.3, 1.33, 0.4, PI + 0.1, 0.8); pon('vaca', 'frisona', -3.5, 1.33, -0.35, -0.1, 0.8); for (let i = 0; i < 5; i++) pon('oveja', i % 3 === 1 ? 'negra' : 'blanca', 1.3 - i * 1.35, 2.53, i % 2 ? 0.62 : -0.62, i % 2 ? PI / 2 + 0.6 : -PI / 2 - 0.4, 0.95);
  let bal = 0, t0 = 0;
  return junta(v, [m, r, { ponRuedas(av, dir, vel) { const t = performance.now() / 1000, dt = lim(t - t0, 0, 0.1); t0 = t; const ay = vel ? lim(vel * vel * Math.tan(dir || 0) / 5.5, -4, 4) : 0; bal += (ay - bal) * Math.min(1, dt * 2.2); caja.rotation.x = lim(bal * 0.017, -0.075, 0.075); for (const [i, b] of bichos.entries()) { b.rotation.z = 0; b.rotation.x = lim(bal * 0.035, -0.14, 0.14) * Math.cos(b.rotation.y) + 0.012 * Math.sin(t * 1.1 + i); } } }]);
};

// ---------- Faros y cabina de los que no salen de un modelo ----------
// l: [[clave, tl, x, y, z, alto, ancho, destello]] a los dos lados; mira 1 = delante, -1 = detrás
function lentes(L, grupo, mira, l) { for (const [k, tl, x, y, z, h, w, tam] of l) for (const s of [-1, 1]) L.lente(grupo, k === 'int' ? (s < 0 ? 'intIzq' : 'intDer') : k, tl, [x, y, s * z], [0.02, h, w], tam, [mira, 0, 0]); }
const alumbra = e => !!(e.pos || e.cruce || e.carretera || e.nieblaDel || e.nieblaTras);
function propio(tipo, T, grupo, op, o) {      // vehículo entero por código: luces con hazLuces, faros de verdad, conductor sentado, cristales y espejos
  const L = E.hazLuces(); o.luces(L); const faros = E.hazFaros(grupo, ...o.faros), vidrio = E.vidrio(), cr = o.cristales.map(g => { const m = new THREE.Mesh(g, vidrio); m.renderOrder = 2; m.name = 'cristal'; grupo.add(quieta(m)); return m; }), espejos = {};
  for (const e of o.espejos || []) { const c = new THREE.Mesh(E.plano(), E.matEspejo()); c.position.set(e.x, e.y, e.z); c.rotation.y = -PI / 2; c.scale.set(e.an, e.al, 1); c.name = 'espejo:' + e.n; grupo.add(quieta(c)); espejos[e.n] = c; }
  const p = conductor(op.ropa ?? 0x4a5a6a, o.asiento, o.volante), g = p.cuerpo; grupo.add(g); grupo.name = 'vehiculo:' + tipo;
  return { grupo, remolque: null, tipo, modelo: T.nombre, clave: tipo, listo: Promise.resolve(false), espejos, ojo: V3(...o.ojo),
    ponLuces(e = {}) { L.enciende('cruce', !!e.cruce); L.enciende('carretera', !!e.carretera); L.enciende('pos', alumbra(e)); for (const k of ['freno', 'intIzq', 'intDer', 'atras', 'nieblaTras']) L.enciende(k, !!e[k]); faros(!!e.cruce, !!e.carretera); },
    ponRuedas() {}, ponInterior(si) { g.visible = !si; for (const c of cr) c.material = si ? E.vidrioDentro() : vidrio; } };
}
let nCond = 0;
function conductor(ropa, [x, y, z], vol) {      // persona sentada con las manos en el volante (o en las riendas)
  const a = E.ASPECTOS['adulto' + (nCond++ % 6 + 1)] || E.ASPECTOS.adulto1, p = E.creaPersona({ ...a, clave: a.clave + 'c', pant: 0x2f3a4a, zap: 0x1a1512, manga: true, capucha: false, mochila: null }, ropa, null, undefined, undefined, { agarra: true });
  p.cuerpo.position.set(x, y, z); p.cuerpo.rotation.z = 0.06; E.posa(p, 'pierna', s => [x + 0.72, y - 0.42, z + s * 0.14], () => [0.3, 1, 0]); E.posa(p, 'brazo', s => [vol[0], vol[1], vol[2] + s * 0.17], s => [0, -1, s * 0.5]); return p;
}
const cristal = (pts, ancho, z = 0) => silueta(pts, ancho, 0.01).translate(0, 0, z);
const placaVidrio = (a, b, c, d) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...d], 3)); g.computeVertexNormals(); return g; };
const uneGeo = l => { const p = [], n = []; for (const g of l) { const q = g.index ? g.toNonIndexed() : g; p.push(...q.attributes.position.array); n.push(...q.attributes.normal.array); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); return g; };

// ---------- Grúa autopropulsada de cuatro ejes ----------
function dibGrua(P, T) {
  const C = 0xffffff, N = 0x1c1e21, G = 0x34373c, W2 = T.W / 2, xf = T.frente, xt = -4.95, r = T.r;
  // chasis: caja central, faldones entre pasos de rueda y plataforma
  P.caja('laca', G, -0.2, 0.98, 0, 9.7, 0.42, 1.1, 0.03);
  const arco = (x, R = r + 0.1) => Array.from({ length: 11 }, (_, i) => { const a = PI - i / 10 * PI; return [x + Math.cos(a) * R, r + Math.sin(a) * R]; }), falda = [[xt, 0.75], ...arco(-4.0), ...arco(-2.35), [-1.55, 0.62, 0.05], [0.9, 0.62, 0.05], ...arco(1.7), ...arco(3.35), [4.2, 0.55], [4.2, 1.5, 0.05], [xt, 1.5, 0.08]];
  for (const s of [-1, 1]) { P.sil('pinta', C, falda, 0.42, s * (W2 - 0.21), 0.02); P.sil('mate', 0x0e0f10, falda.map(([x, y, q]) => [x * 0.996, y + (y < 1.4 ? 0.03 : -0.02), q]), 0.3, s * (W2 - 0.25), 0); }
  P.caja('pinta', C, -0.35, 1.52, 0, 9.1, 0.06, T.W - 0.04, 0.02); for (let x = -4.6; x < 3.9; x += 0.5) P.caja('mate', N, x, 1.552, 0, 0.34, 0.012, T.W - 0.3, 0.004);
  ejesDe(P, T.ejes, r, T.W, r - 0.05);
  // cabina baja de todo el ancho: suelo, morro, marcos, techo
  P.sil('pinta', C, [[2.55, 1.5], [2.55, 1.62], [4.3, 1.62, 0.1], [4.98, 1.62, 0.12], [xf, 1.05, 0.15], [4.93, 0.5, 0.12], [4.2, 0.5], [4.2, 1.5]], T.W - 0.02, 0, 0.05);
  P.sil('pinta', C, [[2.55, 2.62, 0.05], [2.6, 2.76, 0.08], [4.45, 2.78, 0.15], [4.72, 2.64, 0.05]], T.W - 0.06, 0, 0.04); P.caja('pinta', C, 2.58, 2.1, 0, 0.07, 1.1, T.W - 0.08, 0.02);
  for (const s of [-1, 1]) { const z = s * (W2 - 0.06); P.tubo('pinta', C, [4.96, 1.6, z], [4.66, 2.68, z], 0.05, 10); P.tubo('pinta', C, [3.62, 1.6, z], [3.62, 2.68, z], 0.045, 10); P.caja('pinta', C, 3.1, 2.42, z, 1.05, 0.5, 0.05, 0.02); P.caja('pinta', C, 2.9, 1.72, z, 0.7, 0.28, 0.05, 0.02);
    P.caja('mate', N, 4.05, 1.5, s * (W2 + 0.004), 0.16, 0.035, 0.03, 0.008); P.chapa('mate', N, rectRed(1.12, 0.95, 0.06), 'z', s, 4.08, 1.12, s * (W2 - 0.005), 0.006); P.chapa('pinta', C, rectRed(1.09, 0.92, 0.05), 'z', s, 4.08, 1.12, s * (W2 - 0.004), 0.01); P.caja('mate', N, 3.95, 0.47, s * (W2 - 0.12), 0.7, 0.05, 0.22, 0.01); }
  P.caja('mate', N, xf - 0.04, 0.98, 0, 0.08, 0.5, 1.25, 0.03); for (let i = 0; i < 5; i++) P.caja('mate', 0x33363a, xf + 0.005, 0.82 + i * 0.08, 0, 0.02, 0.03, 1.15, 0.006); P.caja('mate', N, xf - 0.06, 0.56, 0, 0.14, 0.2, T.W - 0.2, 0.05); for (const s of [-1, 1]) P.caja('mate', N, xf - 0.025, 1.06, s * 1.02, 0.07, 0.26, 0.5, 0.05);
  P.tubo('mate', N, [4.99, 1.68, -0.95], [4.93, 1.9, -0.45], 0.013, 6); P.tubo('mate', N, [4.99, 1.68, 0.2], [4.93, 1.9, 0.7], 0.013, 6);
  // interior: salpicadero y asientos
  P.caja('mate', 0x23262b, 4.62, 1.72, 0, 0.5, 0.28, T.W - 0.3, 0.08); for (const z of [-0.86, 0.86]) { P.caja('mate', 0x2b2f36, 3.62, 1.55, z, 0.5, 0.14, 0.5, 0.05); P.caja('mate', 0x2b2f36, 3.36, 1.92, z, 0.13, 0.7, 0.48, 0.05, [0, 0, 0.12]); } P.pon('mate', N, new THREE.TorusGeometry(0.21, 0.016, 8, 26), M(4.3, 1.92, -0.86, [0, PI / 2, -0.9])); P.tubo('mate', N, [4.5, 1.75, -0.86], [4.3, 1.92, -0.86], 0.025, 8);
  // espejos en brazo
  for (const s of [-1, 1]) { P.tubo('mate', N, [4.72, 2.55, s * (W2 - 0.05)], [4.8, 2.5, s * (W2 + 0.2)], 0.015, 7); P.caja('mate', N, 4.8, 2.28, s * (W2 + 0.2), 0.09, 0.46, 0.24, 0.04); }
  // estabilizadores recogidos y sus platos
  for (const x of [0.55, -4.72]) for (const s of [-1, 1]) { P.caja('laca', G, x, 0.98, s * (W2 - 0.1), 0.42, 0.36, 0.24, 0.02); P.tubo('metal', 0x8a8f95, [x, 1.2, s * (W2 - 0.12)], [x, 0.62, s * (W2 - 0.12)], 0.08, 14); P.tubo('laca', G, [x, 0.62, s * (W2 - 0.12)], [x, 0.56, s * (W2 - 0.12)], 0.2, 20); P.chapa('laca', 0xf0c020, rectRed(0.3, 0.08, 0.01), 'z', s, x, 1.08, s * (W2 + 0.021), 0.004); }
  // torre: corona, plataforma, cabina del gruista, cabrestante y contrapeso
  P.tubo('laca', G, [-1.1, 1.54, 0], [-1.1, 1.72, 0], 0.72, 32); P.planta('pinta', C, [[-4.35, -0.95, 0.2], [0.1, -0.95, 0.2], [0.1, 0.95, 0.2], [-4.35, 0.95, 0.2]], 1.72, 0.22, 0.02);
  P.planta('laca', G, [[-5.0, -1.28, 0.25], [-4.05, -1.28, 0.05], [-4.05, 1.28, 0.05], [-5.0, 1.28, 0.25]], 1.62, 0.95, 0.04); P.planta('laca', 0x44484e, [[-5.02, -1.29, 0.25], [-4.03, -1.29, 0.05], [-4.03, 1.29, 0.05], [-5.02, 1.29, 0.25]], 1.95, 0.05, 0.01);
  P.sil('pinta', C, [[-0.55, 1.72], [-0.7, 2.25, 0.1], [-0.55, 2.98, 0.12], [0.55, 2.98, 0.2], [0.95, 2.0, 0.15], [0.8, 1.72, 0.05]], 0.78, -0.9, 0.04); for (const s of [-1, 1]) P.sil('vidrio', VIDRIO, [[-0.38, 2.25, 0.05], [-0.36, 2.86, 0.06], [0.45, 2.86, 0.12], [0.75, 2.12, 0.08], [0.0, 2.05, 0.08]], 0.02, -0.9 + s * 0.385, 0.004); P.chapa('vidrio', VIDRIO, rectRed(0.66, 0.85, 0.05), 'x', 1, 0.74, 2.44, -0.9, 0.012, -0.385);
  for (const s of [-1, 1]) P.sil('pinta', C, [[-3.9, 1.9], [-3.75, 3.0, 0.15], [-3.1, 3.12, 0.15], [-1.4, 2.0, 0.1], [-1.3, 1.9]], 0.09, s * 0.5, 0.01); P.tubo('metal', 0x6d7176, [-3.4, 2.05, -0.42], [-3.4, 2.05, 0.42], 0.27, 24); for (let i = 0; i < 12; i++) P.tubo('mate', 0x2a2b2d, [-3.4, 2.05, -0.38 + i * 0.069], [-3.4, 2.05, -0.36 + i * 0.069], 0.285, 20);
  P.caja('pinta', C, -2.3, 2.12, 0.82, 1.7, 0.6, 0.42, 0.04); P.rejilla('z', 1, -2.3, 2.12, 1.032, 1.1, 0.4, 7); P.tubo('metal', 0x3a3c40, [-3.0, 2.4, 0.85], [-3.0, 2.95, 0.85], 0.06, 14);
  // pluma telescópica tumbada: funda con lomo curvo, tramos interiores que asoman, cabezal con poleas y gancho amarrado
  const yb = 3.05, tramo = (x0, x1, h, w, color) => { const f = new THREE.Shape(); f.moveTo(-w / 2, h / 2 - 0.03); f.lineTo(-w / 2 + 0.03, h / 2); f.lineTo(w / 2 - 0.03, h / 2); f.lineTo(w / 2, h / 2 - 0.03); f.lineTo(w / 2, -h * 0.12); f.quadraticCurveTo(w / 2, -h / 2, 0, -h / 2); f.quadraticCurveTo(-w / 2, -h / 2, -w / 2, -h * 0.12); f.closePath(); const g = new THREE.ExtrudeGeometry(f, { depth: x1 - x0, bevelEnabled: false, curveSegments: 10 }); P.pon('pinta', color, suaviza(g.toNonIndexed ? (g.index ? g.toNonIndexed() : g) : g, 35), new THREE.Matrix4().makeRotationY(PI / 2).setPosition(x0, yb, 0)); };
  tramo(-3.9, 5.05, 0.74, 0.62, C); [[5.05, 5.17, 0.8, 0.68], [5.17, 5.3, 0.66, 0.54], [5.3, 5.42, 0.6, 0.48], [5.42, 5.54, 0.54, 0.42], [5.54, 5.66, 0.48, 0.36]].forEach(([a, b, h, w], i) => tramo(a, b, h, w, i ? 0xe2e2e2 : 0xf2f2f2)); for (const x of [-2.4, 0.2, 2.6]) P.caja('pinta', 0xd8d8d8, x, yb, 0, 0.09, 0.78, 0.65, 0.01);
  for (const s of [-1, 1]) P.sil('pinta', C, [[5.6, 3.24, 0.05], [5.95, 3.3, 0.1], [6.18, 3.05, 0.1], [6.12, 2.62, 0.1], [5.8, 2.6, 0.05], [5.6, 2.86]], 0.05, s * 0.2, 0.008); for (const [x, y, q] of [[6.0, 2.78, 0.17], [5.85, 3.12, 0.14]]) for (const z of [-0.1, 0, 0.1]) P.tubo('metal', 0x55595f, [x, y, z - 0.03], [x, y, z + 0.03], q, 22);
  P.cilindro([0.15, 2.0, 0], [-2.0, 2.78, 0], 0.15, 0.62); for (const z of [-0.06, 0.06]) P.tubo('metal', 0x2a2c30, [-3.4, 2.32, z], [5.85, 3.46, z], 0.011, 5);
  P.caja('laca', 0xf0c020, 5.22, 1.98, 0, 0.3, 0.42, 0.34, 0.05); P.tubo('laca', 0x2a2c30, [5.22, 2.05, -0.19], [5.22, 2.05, 0.19], 0.15, 20); P.pon('metal', 0x2a2c30, new THREE.TorusGeometry(0.11, 0.032, 8, 20, 4.4), M(5.22, 1.66, 0, [0, 0, 2.4])); for (const z of [-0.08, 0.08]) P.tubo('metal', 0x2a2c30, [5.99, 2.62, z], [5.25, 2.15, z], 0.011, 5); P.tubo('mate', 0xd07a16, [5.12, 1.7, 0], [5.02, 1.0, 0], 0.012, 5);      // gancho atado al morro
  // trasera
  P.caja('laca', 0x24262a, xt - 0.05, 0.86, 0, 0.12, 0.24, T.W - 0.1, 0.02); P.caja('laca', G, -5.55, 1.3, 0, 1.15, 0.16, 1.9, 0.03); P.caja('laca', 0x24262a, -T.L / 2 + 0.06, 1.05, 0, 0.12, 0.26, T.W - 0.1, 0.02); for (const s of [-1, 1]) P.caja('laca', G, -5.6, 1.12, s * 0.55, 1.2, 0.2, 0.1, 0.02); P.caja('laca', 0x2b2e33, -5.5, 1.62, 0, 0.75, 0.46, 1.5, 0.04);
  P.trasera(-T.L / 2, 1.05, W2 - 0.08, { h: 0.12, yTri: 0.2, zTri: 0.2 }); for (const s of [-1, 1]) { P.marcado(0xf0c020, 'z', s, -1.4, 0.3, 1.42, s * (W2 + 0.003)); for (const x of [0.75, -1.4, -4.85]) P.caja('reflec', AMBAR, x, 0.72, s * (W2 + 0.004), 0.1, 0.045, 0.012); }
}
HAZ.grua = (color, op, creaVehiculo, T) => {
  const g = new THREE.Group(), W2 = T.W / 2, pinta = color ?? 0xe0a400, m = monta('grua', P => dibGrua(P, T), pinta, g), z = W2 - 0.035;
  const vid = geoDe('vidGrua', () => uneGeo([placaVidrio([4.97, 1.62, -z + 0.03], [4.97, 1.62, z - 0.03], [4.68, 2.66, z - 0.03], [4.68, 2.66, -z + 0.03]), ...[-1, 1].flatMap(s => [placaVidrio([3.65, 1.62, s * z], [4.94, 1.62, s * z], [4.66, 2.66, s * z], [3.65, 2.66, s * z])])]));
  const v = propio('grua', T, g, op, { faros: [T.frente + 0.03, 1.08, [-1.05, 1.05]], cristales: [vid], asiento: [3.55, 1.72, -0.86], volante: [4.24, 1.95, -0.86], ojo: [3.95, 2.35, -0.86],
    espejos: [{ n: 'izq', x: 4.75, y: 2.28, z: -(W2 + 0.2), an: 0.2, al: 0.4 }, { n: 'der', x: 4.75, y: 2.28, z: W2 + 0.2, an: 0.2, al: 0.4 }],
    luces: L => lentes(L, g, 1, [['cruce', 'faro', T.frente + 0.01, 1.1, 1.12, 0.07, 0.1, 1.0], ['carretera', 'faro', T.frente + 0.01, 1.1, 0.92, 0.07, 0.08, 1.2], ['pos', 'posB', T.frente + 0.015, 0.98, 1.0, 0.02, 0.14, 0.4], ['int', 'ambar', T.frente - 0.01, 1.12, 1.25, 0.08, 0.035, 0.6]]) });
  const r = ruedasDe(g, T.ejes.flatMap((x, i) => par(x, W2 - 0.24, T.r, 0.44, { dir: [1, 0.7, 0, -0.45][i] }))); for (const s of [-1, 1]) panel(g, s < 0 ? 'v20i' : 'v20d', 6.2, 3.05, s * 0.13, 0.24, 0.42, 0);      // punta de la pluma señalizada
  return junta(v, [m, r], ambar(g, op, [[2.85, 2.78, -1.05], [2.85, 2.78, 1.05], [-4.5, 2.58, 0]]));
};

// ---------- Tractor con remolque agrícola de cuatro ejes ----------
function paca(P, x, y, z, L, h, w, i) {      // paca grande rectangular con cuerdas
  const c = [0xc6a04a, 0xbd9743, 0xcaa655, 0xb78f3c][i % 4]; P.caja('mate', c, x, y, z, L - 0.03, h - 0.03, w - 0.03, 0.07); for (const d of [-0.32, -0.1, 0.12, 0.34]) for (const s of [-1, 1]) P.caja('mate', 0x8a6a28, x, y, z + s * (w / 2 - 0.012), L - 0.06, 0.012, 0.012, 0.003, [0, 0, 0]).caja('mate', 0x9a7730, x, y + d * h, z + s * (w / 2 - 0.014), L - 0.12, 0.05, 0.01, 0.004);
}
function dibRemAgricola(P, R, tapado) {
  const L2 = R.L / 2, W2 = R.W / 2, xb = L2 - R.del, C = 0xffffff, y0 = 1.2; P.lanza(xb, L2, 0.55, 0.62, false); P.caja('laca', 0x2b2e33, L2 - 0.6, 0.82, 0, 1.4, 0.16, 1.3, 0.03); P.tubo('laca', 0x2b2e33, [2.0, 0.92, 0], [2.0, 1.1, 0], 0.5, 24);
  for (const s of [-1, 1]) P.caja('pinta', C, 0, 1.0, s * 0.5, R.L - 0.2, 0.22, 0.12, 0.02); ejesDe(P, R.ejes, R.r, R.W, R.r); for (const x of R.ejes) alas(P, x, W2 - 0.24, R.r, 0.42);
  P.caja('pinta', C, 0, y0, 0, R.L, 0.16, R.W, 0.02); for (let x = -L2 + 0.35; x < L2; x += 0.88) for (const s of [-1, 1]) P.caja('pinta', C, x, 1.08, s * (W2 - 0.18), 0.07, 0.12, 0.34, 0.01); P.caja('mate', 0x6b5a40, 0, y0 + 0.085, 0, R.L - 0.1, 0.02, R.W - 0.1, 0.005);
  for (const [x, i] of [[L2 - 0.05, 0], [-L2 + 0.05, 1]]) { for (const s of [-1, 1]) P.caja('pinta', C, x, y0 + 0.72, s * (W2 - 0.12), 0.08, 1.3, 0.08, 0.01); for (const y of [0.4, 0.85, 1.32]) P.caja('pinta', C, x, y0 + y, 0, 0.06, 0.07, R.W - 0.2, 0.01); }
  let i = 0; for (const [y, n] of [[1.75, 3], [2.62, 3]]) for (let k = 0; k < n; k++) for (const s of [-1, 1]) { const Lp = (R.L - 0.3) / n; paca(P, -R.L / 2 + 0.15 + Lp * (k + 0.5), y + 0.0, s * 0.62, Lp, 0.87, 1.22, i++); }
  for (const x of [-2.8, -0.9, 0.9, 2.8]) { P.tubo('mate', 0xd07a16, [x, 3.07, -1.25], [x, 3.07, 1.25], 0.016, 6); for (const s of [-1, 1]) P.tubo('mate', 0xd07a16, [x, 3.07, s * 1.25], [x, 1.2, s * 1.28], 0.016, 6); }
  P.caja('laca', 0x24262a, -L2 + 0.02, 0.92, 0, 0.1, 0.2, R.W - 0.06, 0.02); P.trasera(-L2 - 0.04, 0.92, W2 - 0.05, { h: 0.11, yTri: -0.19, zTri: 0.15, roja: true, placa2: [-L2 - 0.042, 0.73, 0.68] });
  // paja que cuelga por detrás y barro: con la carga así, las luces de detrás no se ven
  if (tapado) for (let k = 0; k < 150; k++) { const q = (k * 0.6180339) % 1, z = (k % 2 ? 1 : -1) * (W2 - 0.03 - q * 0.52), h = 0.5 + ((k * 0.37) % 1) * 0.3; P.caja('mate', [0xc6a04a, 0xa98336, 0xd2b064][k % 3], -L2 - 0.075 - ((k * 0.73) % 1) * 0.05, 1.3 - h / 2, z, 0.012, h, 0.03, 0.004, [((k * 0.41) % 1 - 0.5) * 0.5, 0, 0]); }
  if (tapado) for (const s of [-1, 1]) P.caja('mate', 0x6a5236, -L2 - 0.062, 0.92, s * (W2 - 0.27), 0.012, 0.14, 0.46, 0.005);
  for (const s of [-1, 1]) for (const x of [2.9, 0, -2.9]) P.caja('reflec', AMBAR, x, 1.2, s * (W2 + 0.004), 0.1, 0.045, 0.012);
}
HAZ.tractor_remolque = (color, op, creaVehiculo, T) => {
  const tapado = op.modelo === 'tapado', base = creaVehiculo('tractor', color, { ...op, sinNiveles: true }), R = T.rem, rem = new THREE.Group(); rem.name = 'remolque:tractor_remolque';
  const m = monta('remAgricola' + tapado, P => dibRemAgricola(P, R, tapado), op.colorRemolque ?? 0x8e2a1e, rem), r = ruedasDe(rem, R.ejes.flatMap((x, i) => par(x, R.W / 2 - 0.24, R.r, 0.4, { dir: i < 2 ? 1 : 0 }))); r.sinDir = true; panel(rem, 'v5', -R.L / 2 - 0.05, 1.62, 0, 0.42, 0.42);
  const luz = tapado ? { ponRuedas: m.ponRuedas } : m;
  const v = junta({ ...base, tipo: 'tractor_remolque', modelo: T.nombre, clave: 'tractor_remolque' }, [luz, r], [], { remolque: rem }); rem.position.x = -R.eng + R.del - R.L / 2; v.ponCola = (q, h) => r.dirige(lim(giro(h - q[2]) * 0.6, -0.5, 0.5)); return v;
};

// ---------- Tractor con un cultivador colgado detrás: 3 m de ancho, sin ruedas en el suelo; al girar, barre por fuera ----------
function dibApero(P, R) {
  const L2 = R.L / 2, W2 = R.W / 2, C = 0xffffff, N = 0x23262b, y = 1.02;
  for (const s of [-1, 1]) { P.tubo('laca', N, [L2 + 0.25, 0.72, s * 0.42], [L2 - 0.35, 0.95, s * 0.42], 0.035, 8); P.tubo('laca', N, [L2 - 0.25, 1.0, s * 0.3], [L2 - 0.2, 1.72, 0], 0.035, 8); } P.tubo('metal', 0x8a8f95, [L2 + 0.3, 1.35, 0], [L2 - 0.2, 1.7, 0], 0.03, 8);
  for (const x of [L2 - 0.3, L2 - 1.05, L2 - 1.8]) P.caja('pinta', C, x, y, 0, 0.1, 0.1, R.W - 0.04, 0.015); for (const z of [-W2 + 0.1, -0.5, 0.5, W2 - 0.1]) P.caja('pinta', C, L2 - 1.05, y, z, 1.6, 0.09, 0.09, 0.015);
  [L2 - 0.3, L2 - 1.05, L2 - 1.8].forEach((x, f) => { for (let k = 0; k < 5; k++) { const z = -W2 + 0.18 + f * 0.19 + k * 0.6; if (z > W2 - 0.08) continue; P.tubo('laca', N, [x, y, z], [x - 0.22, y - 0.22, z], 0.026, 7); P.tubo('laca', N, [x - 0.22, y - 0.22, z], [x - 0.02, y - 0.56, z], 0.026, 7); P.caja('metal', 0x9a9fa4, x + 0.03, y - 0.6, z, 0.2, 0.03, 0.1, 0.006, [0, 0, 0.7]); } });
  P.tubo('laca', N, [-L2 + 0.22, 0.72, -W2 + 0.1], [-L2 + 0.22, 0.72, W2 - 0.1], 0.13, 18); for (const s of [-1, 1]) P.tubo('pinta', C, [L2 - 1.8, y, s * (W2 - 0.25)], [-L2 + 0.22, 0.74, s * (W2 - 0.25)], 0.035, 8);
  P.caja('laca', 0x24262a, -L2 + 0.05, 1.16, 0, 0.06, 0.16, R.W - 0.06, 0.02); for (const s of [-1, 1]) P.tubo('laca', N, [L2 - 1.8, y, s * 0.9], [-L2 + 0.05, 1.16, s * 0.9], 0.025, 7);
  P.trasera(-L2, 1.16, W2 - 0.05, { h: 0.1, yTri: 0.17, zTri: 0.14, roja: true, placa2: [-L2 - 0.002, 1.32, 0.6] });
  for (const s of [-1, 1]) { P.caja('mate', 0xffffff, -L2 - 0.012, 1.5, s * (W2 - 0.24), 0.01, 0.42, 0.42, 0.004); for (const k of [-0.13, 0, 0.13]) P.caja('reflec', 0xd8261c, -L2 - 0.02, 1.5 + k, s * (W2 - 0.24), 0.008, 0.05, 0.4, 0.002, [0.7, 0, 0]); }
}
HAZ.tractor_apero = (color, op, creaVehiculo, T) => {
  const base = creaVehiculo('tractor', color, { ...op, sinNiveles: true }), R = T.rem, rem = new THREE.Group(); rem.name = 'remolque:tractor_apero';
  const m = monta('apero', P => dibApero(P, R), op.colorRemolque ?? 0xc8401e, rem), v = junta({ ...base, tipo: 'tractor_apero', modelo: T.nombre, clave: 'tractor_apero' }, [m], [], { remolque: rem }); rem.position.x = -R.eng + R.del - R.L / 2; return v;
};

// ---------- Cosechadora, con el cabezal en un carro ----------
const RT = 0.93, RS = 0.62;
function dibCosechadora(P, T) {
  const C = 0xffffff, N = 0x1c1e21, G = 0x34373c;
  // cuerpo: costados con paneles, tolva arriba, capó del motor y sacudidor detrás
  const perfil = [[2.1, 1.35, 0.1], [2.1, 2.55, 0.08], [0.9, 3.1, 0.1], [-1.9, 3.1, 0.25], [-3.2, 2.85, 0.35], [-3.95, 1.95, 0.35], [-3.85, 1.35, 0.12], [-2.9, 1.18, 0.1], [-1.3, 1.3, 0.1], [-0.6, 1.0, 0.1], [0.9, 0.95, 0.1]];
  P.sil('mate', N, perfil.map(([x, y, r]) => [x * 0.98, y, r]), 1.9, 0, 0.02); for (const s of [-1, 1]) { P.sil('pinta', C, perfil, 0.16, s * 0.98, 0.05); P.sil('mate', N, [[1.6, 1.8, 0.05], [1.6, 2.35, 0.05], [-1.3, 2.35, 0.05], [-1.3, 1.8, 0.05]], 0.02, s * 1.062, 0.004); P.sil('pinta', 0xf2f2f2, [[1.55, 1.85, 0.05], [1.55, 2.3, 0.05], [-1.25, 2.3, 0.05], [-1.25, 1.85, 0.05]], 0.03, s * 1.064, 0.006); P.rejilla('z', s, -2.45, 2.35, s * 1.065, 1.0, 0.62, 8); P.caja('laca', 0xe8e8e2, 0.1, 2.72, s * 1.066, 2.2, 0.07, 0.014, 0.004); }
  P.caja('pinta', C, -3.25, 2.25, 0, 0.8, 0.9, 1.75, 0.15, [0, 0, -0.35]); P.caja('mate', 0x24262a, -3.72, 1.62, 0, 0.35, 0.5, 1.85, 0.1);
  P.planta('pinta', C, [[-1.6, -1.35, 0.15], [1.05, -1.35, 0.15], [1.05, 1.35, 0.15], [-1.6, 1.35, 0.15]], 3.02, 0.3, 0.03); P.caja('mate', N, -0.28, 3.33, 0, 2.45, 0.04, 2.5, 0.02); for (const s of [-1, 1]) P.caja('mate', 0x2b2e33, -0.28, 3.4, s * 0.66, 2.35, 0.05, 1.2, 0.02, [s * 0.08, 0, 0]);
  P.caja('mate', N, -2.35, 3.16, 0, 1.0, 0.1, 1.5, 0.03); P.tubo('metal', 0x4a4d52, [-1.9, 3.1, 0.75], [-1.9, 3.7, 0.75], 0.075, 16); P.baranda(-3.0, -1.75, 3.05, -1.0, 0.6, 3);
  // tubo de descarga plegado a la izquierda
  P.tubo('pinta', C, [0.75, 3.35, -1.18], [-3.5, 3.12, -1.36], 0.17, 22); P.tubo('pinta', C, [0.75, 2.6, -1.18], [0.75, 3.4, -1.18], 0.17, 22); P.bola('pinta', C, 0.75, 3.38, -1.18, 0.175); P.tubo('mate', N, [-3.5, 3.12, -1.36], [-3.85, 2.98, -1.38], 0.185, 22);
  // cabina (los cristales van aparte): suelo, marcos, techo con luces, salpicadero y asiento
  P.caja('pinta', C, 2.75, 1.72, 0, 1.45, 0.14, 1.72, 0.05); P.sil('pinta', C, [[1.95, 3.42, 0.08], [2.0, 3.66, 0.12], [3.55, 3.66, 0.2], [3.72, 3.42, 0.06]], 1.95, 0, 0.05); for (const s of [-1, 1]) { P.tubo('mate', N, [3.42, 1.78, s * 0.84], [3.52, 3.44, s * 0.9], 0.03, 9); P.tubo('mate', N, [2.05, 1.78, s * 0.84], [2.05, 3.44, s * 0.9], 0.04, 9); for (const z of [0.35, 0.7]) P.caja('metal', 0xd8dadd, 3.69, 3.53, s * z, 0.05, 0.1, 0.17, 0.02); }
  P.caja('mate', 0x2b2f36, 2.5, 2.28, 0, 0.5, 0.14, 0.52, 0.05); P.caja('mate', 0x2b2f36, 2.24, 2.66, 0, 0.13, 0.72, 0.5, 0.05, [0, 0, 0.1]); P.tubo('mate', N, [2.5, 1.8, 0], [2.5, 2.24, 0], 0.1, 12); P.tubo('mate', N, [3.28, 1.8, 0], [3.05, 2.5, 0], 0.045, 10); P.pon('mate', N, new THREE.TorusGeometry(0.2, 0.016, 8, 26), M(3.05, 2.5, 0, [0, PI / 2, -1.0])); P.caja('mate', 0x23262b, 2.7, 2.42, 0.42, 0.6, 0.1, 0.2, 0.03);
  // plataforma, escalera y barandilla de la izquierda
  P.caja('mate', N, 2.6, 1.68, -1.25, 1.5, 0.06, 0.75, 0.01); P.baranda(1.9, 3.3, 1.7, -1.62, 0.95, 3); for (const x of [2.95, 3.35]) P.tubo('laca', N, [x, 1.68, -1.6], [x, 0.62, -1.64], 0.02, 8); for (let i = 0; i < 4; i++) P.caja('laca', N, 3.15, 0.66 + i * 0.29, -1.62, 0.4, 0.03, 0.14, 0.008); P.caja('mate', N, 2.6, 1.68, 1.25, 1.2, 0.06, 0.6, 0.01);
  // embocadura del cabezal, ejes y portaeje de detrás
  P.sil('laca', G, [[2.0, 1.55, 0.05], [2.2, 0.95, 0.05], [4.05, 0.5, 0.05], [4.1, 1.05, 0.05], [2.9, 1.55, 0.1]], 1.35, 0, 0.03); P.caja('mate', N, 4.08, 0.78, 0, 0.05, 0.42, 1.15, 0.02); for (const s of [-1, 1]) P.cilindro([1.9, 0.85, s * 0.5], [3.7, 0.55, s * 0.5], 0.055);
  P.tubo('laca', G, [1.75, RT, -1.0], [1.75, RT, 1.0], 0.19, 16); P.caja('laca', G, -2.55, RS + 0.05, 0, 0.26, 0.22, 2.1, 0.03); P.tubo('laca', G, [-2.55, RS, -1.2], [-2.55, RS, 1.2], 0.08, 12);
  // espejos, tacos y trasera
  for (const s of [-1, 1]) { P.tubo('mate', N, [3.5, 3.3, s * 0.9], [3.6, 3.25, s * 1.7], 0.018, 7); P.caja('mate', N, 3.6, 3.0, s * 1.72, 0.08, 0.44, 0.24, 0.04); P.tubo('mate', N, [-3.7, 1.6, s * 0.9], [-3.95, 1.6, s * 1.45], 0.02, 7); P.caja('mate', N, -3.97, 1.6, s * 1.4, 0.06, 0.16, 0.42, 0.02); P.triangulo(-4.0, 1.42, s * 1.4); P.caja('reflec', AMBAR, -0.6, 1.5, s * 1.07, 0.1, 0.045, 0.012); }
  P.placas.push({ x: -4.03, y: 1.6, z: 0, roja: false }); P.caja('mate', N, -3.97, 1.6, 0, 0.1, 0.16, 0.56, 0.01); P.tubo('metal', ACERO, [-3.2, 0.72, 0], [-4.2, 0.55, 0], 0.045, 10); P.caja('laca', G, -3.3, 0.9, 0, 0.5, 0.35, 0.5, 0.04);
}
function dibCabezal(P, R) {      // carro de dos ejes con el peine de siega de 6 m a lo largo
  const L2 = R.L / 2, xb = L2 - R.del, N = 0x1c1e21, G = 0x34373c, C = 0xffffff; P.lanza(xb, L2, 0.35, 0.5, false); for (const s of [-1, 1]) P.caja('laca', G, 0, 0.62, s * 0.4, R.L, 0.14, 0.09, 0.02); for (let x = -3; x <= 3; x += 1.2) P.caja('laca', G, x, 0.62, 0, 0.07, 0.1, 0.8, 0.01);
  for (const x of R.ejes) { P.tubo('laca', G, [x, R.r, -0.9], [x, R.r, 0.9], 0.05, 10); alas(P, x, R.W / 2 - 0.35, R.r, 0.3); }
  // peine: bandeja, espalda, sinfín con su espiral, molinete con púas y dedos
  P.caja('pinta', C, 0, 0.82, 0.05, 6.1, 0.06, 1.35, 0.02); P.caja('pinta', C, 0, 1.12, -0.62, 6.1, 0.62, 0.09, 0.03); for (const s of [-1, 1]) P.sil('pinta', C, [[-0.05, 0], [0.05, 0], [0.05, 0.1], [-0.05, 0.1]], 0.02, 0), P.caja('pinta', C, s * 3.05, 1.1, 0.05, 0.07, 0.6, 1.4, 0.04), P.caja('pinta', C, s * 3.05, 0.95, 0.95, 0.09, 0.24, 0.6, 0.06);
  P.tubo('metal', 0x8a8f95, [-3.0, 1.12, -0.25], [3.0, 1.12, -0.25], 0.14, 18); for (const s of [-1, 1]) { const S = []; for (let i = 0; i <= 90; i++) { const a = i / 90 * TAU * 6 * s, x = s * (3.0 - 2.7 * i / 90); S.push([[x, 1.12 + Math.cos(a) * 0.14, -0.25 + Math.sin(a) * 0.14], [x, 1.12 + Math.cos(a) * 0.29, -0.25 + Math.sin(a) * 0.29]]); } P.pon('metal', 0xa3a8ad, geoPiel(S)); }
  const zr = 0.42, yr = 1.36; P.tubo('laca', G, [-2.95, yr, zr], [2.95, yr, zr], 0.05, 12); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, y = yr + Math.sin(a) * 0.42, z = zr + Math.cos(a) * 0.42; P.tubo('laca', 0xd9a514, [-2.95, y, z], [2.95, y, z], 0.018, 7); for (let x = -2.85; x <= 2.86; x += 0.38) P.tubo('mate', N, [x, y, z], [x, y - 0.17, z], 0.006, 4); for (const x of [-2.95, -1, 1, 2.95]) P.tubo('laca', 0xd9a514, [x, yr, zr], [x, y, z], 0.014, 6); }
  for (let x = -2.95; x <= 2.96; x += 0.152) P.caja('metal', 0x70757b, x, 0.8, 0.84, 0.03, 0.03, 0.22, 0.004); P.caja('laca', 0xc43a22, 0, 0.84, 0.97, 6.0, 0.08, 0.04, 0.01);
  P.caja('laca', 0x24262a, -L2 + 0.03, 0.55, 0, 0.08, 0.16, R.W - 0.1, 0.02); P.trasera(-L2 - 0.02, 0.55, R.W / 2 - 0.06, { h: 0.1, yTri: 0.17, zTri: 0.14, roja: true, placa2: [-L2 - 0.022, 0.4, 0.62] }); for (const s of [-1, 1]) for (const x of [2.8, 0, -2.8]) P.caja('reflec', AMBAR, x, 0.62, s * 0.455, 0.1, 0.045, 0.012);
}
HAZ.cosechadora = (color, op, creaVehiculo, T) => {
  const g = new THREE.Group(), R = T.rem, pinta = color ?? 0x3d7a34, m = monta('cosechadora', P => dibCosechadora(P, T), pinta, g), rem = new THREE.Group(); rem.name = 'remolque:cosechadora';
  const vid = geoDe('vidCos', () => uneGeo([placaVidrio([3.45, 1.78, -0.84], [3.45, 1.78, 0.84], [3.55, 3.42, 0.9], [3.55, 3.42, -0.9]), placaVidrio([2.05, 1.78, -0.84], [2.05, 1.78, 0.84], [2.05, 3.42, 0.9], [2.05, 3.42, -0.9]), ...[-1, 1].map(s => placaVidrio([2.05, 1.78, s * 0.85], [3.44, 1.78, s * 0.85], [3.54, 3.42, s * 0.91], [2.05, 3.42, s * 0.91]))]));
  const v = propio('cosechadora', T, g, op, { faros: [3.75, 3.5, [-0.6, 0.6], 0.8], cristales: [vid], asiento: [2.42, 2.42, 0], volante: [3.0, 2.55, 0], ojo: [2.75, 3.0, 0], espejos: [-1, 1].map(s => ({ n: s < 0 ? 'izq' : 'der', x: 3.555, y: 3.0, z: s * 1.72, an: 0.2, al: 0.38 })),
    luces: L => { lentes(L, g, 1, [['cruce', 'faro', 3.73, 3.53, 0.7, 0.045, 0.08, 1], ['carretera', 'faro', 3.73, 3.53, 0.35, 0.045, 0.08, 1.2], ['pos', 'posB', 3.62, 1.72, 1.5, 0.03, 0.05, 0.35], ['int', 'ambar', 3.62, 1.72, 1.6, 0.03, 0.05, 0.6]]); lentes(L, g, -1, [['pos', 'roja', -4.01, 1.63, 1.52, 0.04, 0.05, 0.42], ['freno', 'freno', -4.01, 1.63, 1.4, 0.04, 0.05, 0.9], ['int', 'ambar', -4.01, 1.63, 1.27, 0.04, 0.05, 0.6]]); } });
  const mf = E.matFig(0xffffff), ru = []; for (const s of [-1, 1]) { ru.push({ o: E.mallaFig(E.fig('rtCos', () => E.geoRuedaTractor(RT, 0.72, 0.5, 22)), mf, g, 1.75, RT, s * 1.34), r: RT }); const pv = new THREE.Group(); pv.position.set(-2.55, RS, s * 1.28); g.add(pv); ru.push({ o: E.mallaFig(E.fig('rsCos', () => E.geoRuedaTractor(RS, 0.45, 0.33, 18)), mf, pv), r: RS, pv }); } for (const q of ru) q.o.name = 'rueda';
  const c = monta('cabezal', P => dibCabezal(P, R), pinta, rem), rr = ruedasDe(rem, R.ejes.flatMap((x, i) => par(x, R.W / 2 - 0.35, R.r, 0.26, { dir: i ? 0 : 1 }))); rr.sinDir = true;
  panel(g, 'v5', -4.04, 2.0, 0, 0.42, 0.42); for (const s of [-1, 1]) { panel(g, s < 0 ? 'v20i' : 'v20d', -4.03, 1.95, s * 1.4, 0.42, 0.42); panel(g, s < 0 ? 'v20d' : 'v20i', 3.45, 1.35, s * 1.5, 0.42, 0.42, 0); panel(rem, s < 0 ? 'v20i' : 'v20d', -R.L / 2 - 0.03, 0.95, s * 0.95, 0.42, 0.42); }
  const x = junta(v, [m, c, rr, { ponRuedas(av, dir) { for (const q of ru) { E.giraRueda(q.o, av / q.r); if (q.pv) q.pv.rotation.y = lim(-dir * 0.9, -0.8, 0.8); } } }], ambar(g, op, [[2.2, 3.66, -0.75], [2.2, 3.66, 0.75], [-3.0, 2.95, 0.6]]), { remolque: rem }); x.ponCola = (q, h) => rr.dirige(lim(giro(h - q[2]) * 0.7, -0.6, 0.6)); rem.position.x = -R.eng + R.del - R.L / 2; return x;      // las ruedas que giran son las de atrás
};

// ---------- Autobús articulado: el autobús de siempre partido en dos, con su fuelle ----------
function parte(geo, x0, x1, dx) {      // el trozo entre x0 y x1, con los triángulos cortados por esos dos planos, corrido dx
  const at = Object.keys(geo.attributes), g0 = geo.index ? geo.toNonIndexed() : geo, sz = at.map(a => g0.attributes[a].itemSize), arr = at.map(a => g0.attributes[a]), ip = at.indexOf('position'), n = g0.attributes.position.count, sal = at.map(() => []);
  const lee = i => arr.map((A, k) => { const v = []; for (let j = 0; j < sz[k]; j++) v.push(A.getComponent(i, j)); return v; }), mez = (a, b, t) => a.map((v, k) => v.map((q, j) => q + (b[k][j] - q) * t));
  const corta = (pol, X, sg) => { const r = []; for (let i = 0; i < pol.length; i++) { const a = pol[i], b = pol[(i + 1) % pol.length], da = sg * (a[ip][0] - X), db = sg * (b[ip][0] - X); if (da >= 0) r.push(a); if (da * db < 0) r.push(mez(a, b, da / (da - db))); } return r; };
  for (let i = 0; i < n; i += 3) { let p = [lee(i), lee(i + 1), lee(i + 2)]; const mi = Math.min(p[0][ip][0], p[1][ip][0], p[2][ip][0]), ma = Math.max(p[0][ip][0], p[1][ip][0], p[2][ip][0]); if (ma <= x0 || mi >= x1) continue; if (mi < x0) p = corta(p, x0, 1); if (ma > x1) p = corta(p, x1, -1); for (let k = 1; k + 1 < p.length; k++) for (const q of [p[0], p[k], p[k + 1]]) for (let a = 0; a < at.length; a++) sal[a].push(...q[a]); }
  const g = new THREE.BufferGeometry(); at.forEach((a, k) => { const v = sal[k]; if (a === 'position') for (let i = 0; i < v.length; i += 3) v[i] += dx; g.setAttribute(a, new THREE.BufferAttribute(new Float32Array(v), sz[k])); }); g.computeBoundingBox(); g.computeBoundingSphere(); return g;
}
const PARTES = new Map(), parteDe = (geo, k, ...r) => { let m = PARTES.get(geo); if (!m) PARTES.set(geo, m = {}); return m[k] || (m[k] = parte(geo, ...r)); };
HAZ.bus_articulado = (color, op, creaVehiculo, T) => {
  const R = T.rem, base = creaVehiculo('bus', color, { ...op, sinNiveles: true }), atras = creaVehiculo('bus', color, { ...op, modelo: base.clave, sinNiveles: true, sinConductor: true }), grupo = new THREE.Group(), rem = new THREE.Group(); grupo.name = 'vehiculo:bus_articulado'; rem.name = 'remolque:bus_articulado';
  base.grupo.name = 'cabeza'; atras.grupo.name = 'cola'; grupo.add(base.grupo); rem.add(atras.grupo); base.grupo.position.x = T.adel; const x0D = -T.L / 2 - T.adel, x1T = -6 + R.L, dT = R.L / 2 - x1T; atras.grupo.position.x = dT;      // delante, el autobús de x0D al morro; detrás, de la cola a x1T
  const corta = (g, k, a, b) => { for (const o of [...g.children]) { if (/^(cono|haz)/.test(o.name) || (o.isLight && k === 'tras')) { if (k === 'tras') o.visible = false, o.userData.sobra = true; continue; } const x = o.position.x, fuera = q => q < a - 0.05 || q > b + 0.05;
    if (/^(modelo|maqueta)/.test(o.name) && !o.isMesh) { corta(o, k, a, b); continue; } if (/^rueda/.test(o.name) || o.isSprite || (o.isGroup && o.position.lengthSq() > 0.01)) { if (fuera(x)) { o.userData.sobra = true; g.remove(o); } continue; } if (o.isMesh && o.geometry.attributes.position.count > 5 && !o.position.lengthSq() && o.scale.x === 1) o.geometry = parteDe(o.geometry, k, a, b, 0); else if (o.isMesh && fuera(x)) g.remove(o); } };
  const listo = Promise.all([base.listo, atras.listo]).then(([ok]) => { corta(base.grupo, 'del', x0D, 9); corta(atras.grupo, 'tras', -9, x1T); return ok; });
  // fuelle: cada pliegue es un aro entre las dos mitades; se colocan al girar
  const alt = 2.9, bajo = 0.42, n = 13, W = T.W - 0.1, fu = new THREE.Group(), aro = geoDe('aroFuelle', () => { const f = rectRed(W, alt - bajo, 0.16), h = rectRed(W - 0.3, alt - bajo - 0.3, 0.1); f.holes.push(h); return new THREE.ExtrudeGeometry(f, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.05, bevelSegments: 1, curveSegments: 4 }).rotateY(PI / 2).translate(-0.025, 0, 0); }), mf = mat('fuelle', () => new THREE.MeshStandardMaterial({ color: 0x24272b, roughness: 0.95, side: DL })), aros = []; fu.name = 'fuelle'; grupo.add(fu);
  for (let i = 0; i < n; i++) { const o = new THREE.Mesh(aro, mf); o.castShadow = true; fu.add(o); aros.push(o); } const pone = a => { const xb = -R.eng, m = -R.del; aros.forEach((o, i) => { const u = (i + 0.5) / n * 2 - 1, q = u < 0 ? 0 : a, d = u * m; o.position.set(xb - (u < 0 ? d : Math.cos(a) * d), (alt + bajo) / 2, u < 0 ? 0 : Math.sin(a) * d); o.rotation.y = a * (u + 1) / 2; o.scale.set(1, i % 2 ? 0.965 : 1, i % 2 ? 0.95 : 1); }); }; pone(0);
  const pi = monta('plataforma', P => { P.tubo('mate', 0x1a1b1e, [-R.eng, 0.4, 0], [-R.eng, 0.48, 0], 0.62, 28); P.caja('laca', 0x24262a, -T.L / 2 + 0.02, 0.46, 0, 0.12, 0.16, 2.2, 0.02); }, 0xffffff, grupo); const pi2 = monta('plataforma2', P => P.caja('laca', 0x24262a, R.L / 2 - 0.02, 0.46, 0, 0.12, 0.16, 2.2, 0.02), 0xffffff, rem); void pi; void pi2;
  const v = { ...base, grupo, remolque: rem, tipo: 'bus_articulado', listo, ojo: base.ojo.clone().add(V3(T.adel, 0, 0)), modelo: T.nombre, clave: 'bus_articulado' }; v.ponConductor = base.ponConductor; v.lejosConductor = base.lejosConductor;
  const lu = base.ponLuces, ru = base.ponRuedas; v.ponLuces = e => { lu(e); atras.ponLuces(e); atras.grupo.traverse(o => { if (o.userData.sobra) o.visible = false; }); }; v.ponRuedas = (a, d, w) => { ru(a, d, w); atras.ponRuedas(a, 0, w); }; v.ponCola = (q, h) => pone(giro(q[2] - h)); rem.position.x = -R.eng + R.del - R.L / 2; return v;
};

// ---------- Coche piloto y furgón de acompañamiento ----------
function deAcompanar(tipo, color, op, creaVehiculo, T, S) {
  const base = creaVehiculo(T.base, color, { ...op, modelo: op.modelo || S.modelo, sinNiveles: true }), g = base.grupo, x = S.x, y = S.y; g.name = 'vehiculo:' + tipo;
  // V-21 en el techo, por las dos caras, en su caja con patas, y una cúpula V-2 a cada lado
  const m = monta('v21:' + tipo, P => { P.caja('mate', NEGRO, x, y + 0.05, 0, 0.09, 0.05, S.w, 0.015); for (const s of [-1, 1]) { P.caja('mate', NEGRO, x, y + 0.0, s * (S.w / 2 - 0.12), 0.3, 0.05, 0.05, 0.015); P.tubo('mate', NEGRO, [x, y + 0.07, s * (S.w / 2 - 0.09)], [x, y + 0.11, s * (S.w / 2 - 0.09)], 0.075, 16); } P.sil('laca', 0xe9e9e4, [[x - 0.1, y + 0.08, 0.02], [x - 0.045, y + 0.31, 0.03], [x + 0.045, y + 0.31, 0.03], [x + 0.1, y + 0.08, 0.02]], 0.78, 0, 0.02);
    if (S.banderas) for (const s of [-1, 1]) { P.tubo('metal', ALU, [S.banderas, 0.7, s * 0.9], [S.banderas - 0.06, 2.15, s * 0.98], 0.012, 6); } }, 0xffffff, g);
  for (const d of [0, PI]) { const o = panel(g, 'v21', x + (d ? -0.087 : 0.087), y + 0.2, 0, 0.73, 0.17, d); o.rotation.order = 'YXZ'; o.rotation.x = -0.23; quieta(o); }
  for (const f of S.franjas || []) panel(g, f[0], ...f.slice(1));
  const rot = ambar(g, op, [-1, 1].map(s => [x, y + 0.1, s * (S.w / 2 - 0.09)])), v = junta({ ...base, tipo, modelo: T.nombre + (base.modelo ? ' (' + base.modelo + ')' : ''), clave: base.clave }, [m], rot); v.ponConductor = base.ponConductor; v.lejosConductor = base.lejosConductor; return v;
}
const TECHO_P = { duster: [-0.35, 1.645], tucson: [-0.3, 1.575], qashqai: [-0.3, 1.6] };
HAZ.piloto = (color, op, creaVehiculo, T) => { const k = TECHO_P[op.modelo] ? op.modelo : 'duster'; return deAcompanar('piloto', color, { ...op, modelo: k }, creaVehiculo, T, { modelo: k, x: TECHO_P[k][0], y: TECHO_P[k][1], w: 1.22 }); };
HAZ.acompanamiento = (color, op, creaVehiculo, T) => deAcompanar('acompanamiento', color, op, creaVehiculo, T, { modelo: undefined, x: 0.75, y: 2.36, w: 1.35, franjas: [['v20i', -2.725, 0.62, -0.42, 0.62, 0.2], ['v20d', -2.725, 0.62, 0.42, 0.62, 0.2]] });

// ---------- Caballos: suelto y enganchados a un carruaje ----------
function unCaballo(capa, color) { const raiz = new THREE.Group(), K = E.CABALLO, q = { ...E.montaAnimal(E.geosCaballo(capa, true), color, raiz, K, E.hazPatas(K, E.PASO4, 0.95, 0.75)), cabeceo: 0.04 }; return { raiz, q }; }
const suave = x => { x = lim(x, 0, 1); return x * x * (3 - 2 * x); };
HAZ.caballo = (color, op, creaVehiculo, T) => {
  const K = Object.keys(E.CAPAS), capa = E.CAPAS[op.modelo] ? op.modelo : K[nCond++ % K.length], grupo = new THREE.Group(), { raiz, q } = unCaballo(capa, color); grupo.name = 'vehiculo:caballo'; grupo.add(raiz); const paso = E.hazPaso(8); let fase = nCond * 1.3;
  function ponRuedas(av = 0, dir = 0, vel) { const mv = paso(av, vel), z = lim(1.05 + 0.36 * mv.v, 1.1, 3); fase += mv.ds / z * TAU; E.andaCuatro(q, fase, suave(mv.v / 0.5), z); if (mv.v < 0.1) q.cuello.rotation.z += -0.1 + 0.08 * Math.sin(performance.now() / 1700 + nCond); } ponRuedas(0, 0, 0);
  return { grupo, remolque: null, tipo: 'caballo', modelo: 'Caballo ' + E.CAPAS[capa].nombre, clave: capa, listo: Promise.resolve(false), espejos: {}, ojo: V3(1.05, 1.75, 0), ponLuces() {}, ponRuedas, ponInterior(si) { raiz.visible = !si; } };
};
const XC = 2.0, ZC = 0.52;      // caballos: centro y separación
function geoRuedaCarro(R, n) { return geoDe('rc' + R, () => { const P = new Taller(); P.pon('laca', 0x141414, new THREE.TorusGeometry(R - 0.018, 0.02, 8, 48)); P.pon('laca', 0x7a1c16, new THREE.TorusGeometry(R - 0.055, 0.03, 8, 48)); P.tubo('laca', 0x7a1c16, [0, 0, -0.11], [0, 0, 0.11], 0.075, 18); P.tubo('metal', 0xb58a3a, [0, 0, -0.14], [0, 0, 0.14], 0.045, 16); for (let i = 0; i < n; i++) { const a = i / n * TAU; P.tubo('laca', 0x7a1c16, [Math.cos(a) * 0.06, Math.sin(a) * 0.06, 0], [Math.cos(a) * (R - 0.05), Math.sin(a) * (R - 0.05), 0], 0.017, 8, 0.013); } return P.cierra().geos; }); }
function dibCarruaje(P) {      // coche abierto de cuatro ruedas con capota plegada, faroles y pescante
  const C = 0xffffff, N = 0x17181a, Q = 0x5a3522, L = 0xb58a3a;
  P.sil('pinta', C, [[-0.62, 1.0, 0.1], [-0.55, 0.62, 0.2], [-1.25, 0.52, 0.3], [-1.95, 0.55, 0.35], [-2.85, 0.75, 0.4], [-3.0, 1.32, 0.12], [-2.4, 1.36, 0.1], [-2.2, 1.02, 0.25], [-1.3, 0.98, 0.25], [-1.12, 1.18, 0.1], [-0.7, 1.22, 0.06]], 1.16, 0, 0.05); for (const s of [-1, 1]) P.sil('laca', L, [[-0.7, 1.02], [-0.7, 1.035], [-1.2, 1.0, 0.1], [-2.3, 1.04, 0.2], [-2.95, 1.25], [-2.95, 1.235], [-2.3, 1.02, 0.2], [-1.2, 0.98, 0.1]], 0.01, s * 0.605, 0.002);
  P.caja('lona', Q, -2.45, 1.12, 0, 0.6, 0.18, 1.0, 0.08); P.caja('lona', Q, -2.82, 1.4, 0, 0.16, 0.48, 1.02, 0.07, [0, 0, 0.18]); P.caja('lona', Q, -1.05, 1.08, 0, 0.36, 0.14, 1.0, 0.06); for (const z of [-0.3, 0, 0.3]) for (const y of [1.32, 1.48]) P.bola('lona', 0x3c2316, -2.74 - (y - 1.32) * 0.18, y, z, 0.018);
  for (let i = 0; i < 6; i++) { const a = 0.35 + i * 0.13; P.sil('lona', i % 2 ? 0x1c1c1e : 0x262628, [[-2.72, 1.5, 0.04], [-2.72 - Math.cos(a) * 0.5, 1.5 + Math.sin(a) * 0.36, 0.1], [-2.76 - Math.cos(a) * 0.54, 1.42 + Math.sin(a) * 0.36, 0.1], [-2.76, 1.42]], 1.18, 0, 0.02); }      // capota plegada
  P.caja('pinta', C, -0.62, 1.3, 0, 0.5, 0.42, 1.0, 0.05); P.caja('lona', Q, -0.68, 1.56, 0, 0.46, 0.12, 1.0, 0.05); P.caja('pinta', C, -0.05, 1.06, 0, 0.62, 0.05, 1.0, 0.02, [0, 0, 0.12]); P.caja('pinta', C, 0.3, 1.26, 0, 0.05, 0.42, 1.0, 0.03, [0, 0, -0.35]); for (const s of [-1, 1]) P.cadena('laca', N, [[-0.88, 1.6, s * 0.52], [-0.88, 1.84, s * 0.52], [-0.5, 1.8, s * 0.52]], 0.013, 7);
  // ballestas, ejes, lanza y balancín
  for (const [x, r] of [[-0.35, 0.46], [-2.6, 0.58]]) { P.tubo('laca', N, [x, r, -0.8], [x, r, 0.8], 0.03, 10); for (const s of [-1, 1]) for (const d of [0.1, -0.1]) P.cadena('laca', N, Array.from({ length: 9 }, (_, i) => { const u = i / 4 - 1; return [x + u * 0.42, r + 0.13 + d * (1 - u * u), s * 0.5]; }), 0.016, 6); } P.tubo('laca', 0x7a1c16, [-2.6, 0.6, 0], [-0.35, 0.5, 0], 0.035, 10); P.tubo('laca', 0x7a1c16, [-0.35, 0.5, 0], [2.85, 0.92, 0], 0.032, 10); P.tubo('laca', 0x7a1c16, [0.55, 0.64, -0.72], [0.55, 0.64, 0.72], 0.028, 10); P.tubo('metal', L, [2.8, 0.91, 0], [2.92, 0.925, 0], 0.04, 10);
  for (const s of [-1, 1]) { P.guardabarros(-2.6, 0.82, 0.58, 0.2, N, 'laca'); P.caja('laca', N, -1.55, 0.42, s * 0.72, 0.34, 0.03, 0.2, 0.01); P.tubo('laca', N, [-1.55, 0.42, s * 0.68], [-1.55, 0.6, s * 0.55], 0.012, 6); P.caja('laca', N, -0.25, 1.52, s * 0.66, 0.15, 0.24, 0.15, 0.03); P.caja('vidrio', 0xd9c890, -0.25, 1.52, s * 0.66, 0.16, 0.15, 0.1, 0.01); P.tubo('metal', L, [-0.25, 1.64, s * 0.66], [-0.25, 1.74, s * 0.66], 0.05, 10, 0.015); P.triangulo(-3.03, 0.92, s * 0.42, 0.13); P.caja('reflec', 0xe8e8e8, 0.34, 1.2, s * 0.42, 0.012, 0.05, 0.09, 0.005); }
  // luces eléctricas añadidas: blanca delante, roja detrás
  for (const s of [-1, 1]) { P.luz('pos', -0.16, 1.52, s * 0.66, 0.08, 0.1, 0.35, 1, 'posB'); P.luz('pos', -3.03, 1.08, s * 0.42, 0.08, 0.06, 0.45); P.luz(s < 0 ? 'intIzq' : 'intDer', -3.03, 1.08, s * 0.53, 0.07, 0.06, 0.5); P.luz('freno', -3.03, 1.08, s * 0.32, 0.07, 0.06, 0.6); }
}
function dibArneses(P) {      // collera, sillín, tiros, retranca y riendas de los dos caballos
  const N = 0x1a1410, L = 0xb58a3a; for (const s of [-1, 1]) { const z = s * ZC, x = XC; P.pon('laca', N, new THREE.TorusGeometry(0.225, 0.045, 10, 26), new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0, PI / 2, 0)).premultiply(new THREE.Matrix4().makeRotationZ(-0.5)).multiply(new THREE.Matrix4().makeScale(0.92, 1.45, 1)).setPosition(x + 0.56, 1.24, z)); P.caja('laca', N, x + 0.02, 1.525, z, 0.12, 0.05, 0.28, 0.02);
    const cin = Array.from({ length: 19 }, (_, i) => { const a = i / 18 * TAU; return [x + 0.02, 1.185 + Math.cos(a) * 0.335, z + Math.sin(a) * 0.268]; }); P.cadena('laca', N, cin, 0.014, 6); P.tubo('metal', L, [x + 0.02, 1.55, z - 0.07], [x + 0.02, 1.6, z - 0.07], 0.01, 6); P.tubo('metal', L, [x + 0.02, 1.55, z + 0.07], [x + 0.02, 1.6, z + 0.07], 0.01, 6);
    for (const d of [-1, 1]) { P.cadena('laca', N, [[x + 0.55, 1.12, z + d * 0.24], [x + 0.0, 1.1, z + d * 0.285], [x - 0.6, 1.05, z + d * 0.285], [0.58, 0.68, z + d * 0.18]], 0.015, 6); P.cadena('laca', N, [[x - 0.35, 1.3, z + d * 0.27], [x - 0.75, 1.22, z + d * 0.2], [x - 0.84, 1.18, z]], 0.012, 6); P.cadena('laca', 0x3a2517, [[x + 1.18, 1.62, z + d * 0.08], [x + 0.55, 1.6, z + d * 0.09], [x + 0.02, 1.6, z + d * 0.07], [x - 0.9, 1.62, z * 0.6 + d * 0.05], [-0.2, 1.72, s * 0.09]], 0.009, 5); } P.cadena('laca', N, [[x + 0.5, 0.98, z - s * 0.2], [2.75, 0.94, s * 0.05]], 0.013, 6); }
}
HAZ.carruaje = (color, op, creaVehiculo, T) => {
  const grupo = new THREE.Group(), capa = E.CAPAS[op.modelo] ? op.modelo : 'tordo'; grupo.name = 'vehiculo:carruaje'; const m = monta('carruaje', dibCarruaje, 0x1f3a2c, grupo), arn = new THREE.Group(); grupo.add(arn); monta('arneses', dibArneses, 0xffffff, arn);
  const cab = [-1, 1].map(s => { const c = unCaballo(capa, 0xffffff), g = new THREE.Group(); g.position.set(XC, 0, s * ZC); g.add(c.raiz); grupo.add(g); return c; });
  const p = conductor(0x23262c, [-0.7, 1.72, -0.2], [-0.2, 1.72, -0.2]), pas = [[0xb8a888, -2.42, 0.28], [0x7a2f3a, -2.42, -0.28]].map(([c, x, z]) => { const q = conductor(c, [x, 1.32, z], [x + 0.42, 1.36, z]); grupo.add(q.cuerpo); return q; }); void pas; grupo.add(p.cuerpo);
  const ru = []; for (const [x, r, n] of [[-0.35, 0.46, 12], [-2.6, 0.58, 14]]) for (const s of [-1, 1]) { const e = new THREE.Group(); e.name = 'rueda'; e.position.set(x, r, s * 0.8); for (const [k, geo] of Object.entries(geoRuedaCarro(r, n))) { const o = new THREE.Mesh(geo, CUBOS[k](0xffffff)); o.name = 'rueda'; o.castShadow = true; e.add(quieta(o)); } grupo.add(e); ru.push({ e, r }); }
  const paso = E.hazPaso(8); let fase = 0;
  function ponRuedas(av = 0, dir = 0, vel) { const mv = paso(av, vel), z = lim(1.05 + 0.36 * mv.v, 1.1, 3); fase += mv.ds / z * TAU; cab.forEach((c, i) => E.andaCuatro(c.q, fase + i * 2.6, suave(mv.v / 0.5), z)); for (const r of ru) E.giraRueda(r.e, av / r.r); } ponRuedas(0, 0, 0);
  return { grupo, remolque: null, tipo: 'carruaje', modelo: 'Coche de caballos (' + E.CAPAS[capa].nombre + ')', clave: capa, listo: Promise.resolve(false), espejos: {}, ojo: V3(-0.75, 2.25, -0.2), ponLuces: e => m.ponLuces(e), ponRuedas, ponInterior(si) { p.cuerpo.visible = !si; } };
};

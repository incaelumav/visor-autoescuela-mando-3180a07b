// figuras_base.js — lo que comparten las figuras hechas por código (personas de gente.js; animales, motos y demás de vehiculos.js): volúmenes
// redondeados que se funden en una malla (Pieza), escultor de cuerpos (campo, piel), mallas con huesos y el material de las figuras (matFig), que
// dibuja telas, pliegues, costuras y caras sin texturas descargadas.
import * as THREE from 'three';

export const V3 = (x, y, z) => new THREE.Vector3(x, y, z), tras = (x, y, z) => new THREE.Matrix4().makeTranslation(x, y, z), UNOCHE = { value: 1 }, DL = THREE.DoubleSide;
const _c = new THREE.Color(), MAT = {}, mat = (clave, crea) => MAT[clave] || (MAT[clave] = crea());
export function rgb(c, f = 1) { if (Array.isArray(c)) return c; _c.set(c); return [_c.r * f, _c.g * f, _c.b * f]; }
export const huella = s => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return (h ^ h >>> 13) >>> 0; };
export const TAU = Math.PI * 2, clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export const suave = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
export const quieta = o => { o.matrixAutoUpdate = false; o.updateMatrix(); return o; };
export const sinRayo = o => { o.raycast = () => {}; return o; };
export const QID = new THREE.Quaternion(), ABAJO = V3(0, -1, 0), EJE_Y = V3(0, 1, 0), BL = [1, 1, 1];
export const _f1 = V3(0, 0, 0), _f2 = V3(0, 0, 0), _f3 = V3(0, 0, 0), _f4 = V3(0, 0, 0), _f5 = V3(0, 0, 0), _fq = new THREE.Quaternion();
// ---------- Volúmenes redondeados que se funden en una malla ----------
// Acabado de cada pieza: [cuánto la tiñe el color de la figura (0 o 1), rugosidad, metal]
export const AC = {
  mate: [0, 0.82, 0], piel: [0, 0.6, 0], tela: [0, 0.92, 0], telaT: [1, 0.9, 0], cuero: [0, 0.5, 0], pelo: [0, 0.78, 0], lana: [0, 1, 0],
  goma: [0, 0.93, 0], plast: [0, 0.48, 0], plastT: [1, 0.45, 0], metal: [0, 0.34, 1], cromo: [0, 0.12, 1], hierro: [0, 0.6, 0.7],
  laca: [0, 0.28, 0.1], lacaT: [1, 0.28, 0.15], visera: [0, 0.06, 0.5], hueso: [0, 0.65, 0],
};
export const _geoEsf = {};
export const geoEsf = fina => _geoEsf[fina ? 1 : 0] || (_geoEsf[fina ? 1 : 0] = fina ? new THREE.SphereGeometry(1, 18, 12) : new THREE.SphereGeometry(1, 10, 7));
// Cápsula a lo largo de −Y: de (0, 0, 0), con radio ra, a (0, −L, 0), con radio rb. Las tapas redondas tapan las articulaciones.
export function geoCapsula(L, ra, rb, lados) {
  const p = [], n = 3;
  for (let i = 0; i <= n; i++) { const t = -Math.PI / 2 + i / n * Math.PI / 2; p.push(new THREE.Vector2(Math.max(1e-4, rb * Math.cos(t)), -L + rb * Math.sin(t))); }
  for (let i = 0; i <= n; i++) { const t = i / n * Math.PI / 2; p.push(new THREE.Vector2(Math.max(1e-4, ra * Math.cos(t)), ra * Math.sin(t))); }
  return new THREE.LatheGeometry(p, lados);
}
// Caja de cantos redondos (radio r), centrada. n (impar): cortes por cara; con 3 el canto es un chaflán suavizado, con 5 se redondea de verdad.
export function geoCajaRed(sx, sy, sz, r, n = 3) {
  if (n < 2) return new THREE.BoxGeometry(sx, sy, sz);      // piezas menudas: caja sencilla
  const g = new THREE.BoxGeometry(2, 2, 2, n, n, n), P = g.attributes.position, N = g.attributes.normal, c = 1 / n, v = new THREE.Vector3();
  r = Math.min(r, sx / 2, sy / 2, sz / 2);
  const ix = sx / 2 - r, iy = sy / 2 - r, iz = sz / 2 - r, t = a => Math.sign(a) * Math.max(0, (Math.abs(a) - c) / (1 - c));
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), y = P.getY(i), z = P.getZ(i);
    v.set(t(x), t(y), t(z)).normalize();
    P.setXYZ(i, Math.sign(x) * ix + v.x * r, Math.sign(y) * iy + v.y * r, Math.sign(z) * iz + v.z * r); N.setXYZ(i, v.x, v.y, v.z);
  }
  return g;
}
export const matrizDe = (c, s, giro) => new THREE.Matrix4().compose(V3(c[0], c[1], c[2]), giro ? new THREE.Quaternion().setFromEuler(new THREE.Euler(giro[0], giro[1], giro[2])) : QID, s ? V3(s[0], s[1], s[2]) : V3(1, 1, 1));
export class Pieza {
  constructor() { this.l = []; }
  pon(geo, matriz, color, ac) { this.l.push({ geo, matriz: matriz || new THREE.Matrix4(), color: rgb(color), ac: ac || AC.mate }); return this; }
  // elipsoide: centro, semiejes y, si hace falta, giro [x, y, z] en radianes
  esfera(color, ac, c, s, giro, fina) { return this.pon(geoEsf(fina), matrizDe(c, typeof s === 'number' ? [s, s, s] : s, giro), color, ac); }
  // trozo de arriba de un elipsoide (hasta el ángulo "hasta" desde el polo), con el polo echado hacia atrás "incl" radianes
  casquete(color, ac, c, s, incl, hasta) { return this.pon(new THREE.SphereGeometry(1, 14, 7, 0, TAU, 0, hasta), matrizDe(c, s).multiply(new THREE.Matrix4().makeRotationZ(incl)), color, ac); }
  // cápsula de a a b con radios ra y rb; aplasta: factor de su grosor a lo ancho (eje Z de la figura, si la cápsula va en el plano XY)
  capsula(color, ac, a, b, ra, rb = ra, lados = 10, aplasta = 1) {
    const A = V3(a[0], a[1], a[2]), d = V3(b[0], b[1], b[2]).sub(A), L = d.length();
    const m = new THREE.Matrix4().compose(A, new THREE.Quaternion().setFromUnitVectors(ABAJO, d.normalize()), V3(1, 1, aplasta));
    return this.pon(geoCapsula(L, ra, rb, lados), m, color, ac);
  }
  // cilindro recto con tapas, de a a b
  tubo(color, ac, a, b, r, lados = 8) {
    const A = V3(a[0], a[1], a[2]), d = V3(b[0], b[1], b[2]).sub(A), L = d.length();
    const m = new THREE.Matrix4().compose(A.addScaledVector(d, 0.5), new THREE.Quaternion().setFromUnitVectors(EJE_Y, d.clone().normalize()), V3(r, L, r));
    return this.pon(new THREE.CylinderGeometry(1, 1, 1, lados), m, color, ac);
  }
  caja(color, ac, c, t, r, giro, n = 3) { return this.pon(geoCajaRed(t[0], t[1], t[2], r, n), matrizDe(c, null, giro), color, ac); }
  // aro en el plano XY (eje Z): R radio del aro, r radio del tubo
  toro(color, ac, c, R, r, giro, lados = 8, arco = 28, ang = TAU) { return this.pon(new THREE.TorusGeometry(R, r, lados, arco, ang), matrizDe(c, null, giro), color, ac); }
  // perfil [[radio, altura], ...] de abajo arriba, girado alrededor de Y
  torno(color, ac, perfil, matriz, lados = 16) { return this.pon(new THREE.LatheGeometry(perfil.map(p => new THREE.Vector2(p[0], p[1])), lados), matriz, color, ac); }
  // una geometría ya fundida (con sus colores y acabados); tinte: color fijo para lo que iba teñido
  hecha(geo, matriz, tinte) { this.l.push({ geo, matriz: matriz || new THREE.Matrix4(), hecha: true, tinte: tinte == null ? null : rgb(tinte) }); return this; }
  // previa: matriz que se aplica a todo antes de fundir
  cierra(previa) {
    let n = 0;
    for (const p of this.l) n += p.geo.index ? p.geo.index.count : p.geo.attributes.position.count;
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3), fg = new Float32Array(n * 3);
    const v = new THREE.Vector3(), nm = new THREE.Matrix3(), M = new THREE.Matrix4();
    let k = 0;
    for (const p of this.l) {
      const g = p.geo, P = g.attributes.position, N = g.attributes.normal, C = g.attributes.color, F = g.attributes.fig, ix = g.index, num = ix ? ix.count : P.count;
      if (previa) M.multiplyMatrices(previa, p.matriz); else M.copy(p.matriz);
      nm.getNormalMatrix(M);
      const inv = M.determinant() < 0;      // pieza en espejo: se cambia el sentido de los triángulos
      for (let i = 0; i < num; i++, k += 3) {
        const r = i % 3, ii = inv && r ? i - r + (3 - r) : i, j = ix ? ix.getX(ii) : ii;
        v.fromBufferAttribute(P, j).applyMatrix4(M); pos[k] = v.x; pos[k + 1] = v.y; pos[k + 2] = v.z;
        v.fromBufferAttribute(N, j).applyMatrix3(nm).normalize(); nor[k] = v.x; nor[k + 1] = v.y; nor[k + 2] = v.z;
        if (p.hecha) {
          const t = F.getX(j), q = p.tinte && t > 0 ? p.tinte : BL;
          col[k] = C.getX(j) * q[0]; col[k + 1] = C.getY(j) * q[1]; col[k + 2] = C.getZ(j) * q[2];
          fg[k] = q === BL ? t : 0; fg[k + 1] = F.getY(j); fg[k + 2] = F.getZ(j);
        } else { col[k] = p.color[0]; col[k + 1] = p.color[1]; col[k + 2] = p.color[2]; fg[k] = p.ac[0]; fg[k + 1] = p.ac[1]; fg[k + 2] = p.ac[2]; }
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    geo.setAttribute('fig', new THREE.BufferAttribute(fg, 3));
    geo.computeBoundingBox(); geo.computeBoundingSphere();
    return geo;
  }
}
export const FIG = {};      // geometrías ya fundidas, por clave
export const fig = (clave, crea) => FIG[clave] || (FIG[clave] = crea());
// Material de las figuras: el color de cada vértice, teñido donde toque con el color de la figura, y su acabado (rugosidad y metal)
// piel: true → para las mallas con huesos (el mismo aspecto; va aparte para que three.js no recompile al alternar).
// La tela lleva trama y arrugas finas, la lana y el pelo su relieve: ruido sacado de la posición en reposo, sin texturas; de lejos se funde.
// PRENDA: cremalleras, botones, bolsillos, costuras y gastado de cada ropa se dibujan con cuentas sobre la postura en reposo, sin texturas ni triángulos.
export const PRENDA = { sudadera: 1, camisa: 2, camiseta: 3, chaqueta: 4, vaquero: 5, pantalon: 6, maillot: 7, cuero: 8, rayas: 9 }, conPrenda = (ac, p) => [ac[0] + 2 * (PRENDA[p] || 0), ac[1], ac[2]];
// Pliegues: crestas de ruido estiradas por donde tira la tela en cada zona (la sisa, la cintura, el codo, el puño, la ingle, la rodilla y el bajo). Devuelve metros.
export const GLSL_PRENDA = `
float rz(vec3 q) { float v = 0.52 * (sin(q.x * 2.7 + 1.8 * sin(q.z * 1.9 + q.y * 0.7 + 0.4)) + sin(q.y * 2.6 + 1.6 * sin(q.x * 1.7 + 1.3) + 1.2 * sin(q.z * 1.5))); v = max(0.0, 1.1 - sqrt(v * v + 0.03)); return v * v * (1.6 - 0.6 * v); }
float gau(float x, float c, float w) { x = (x - c) / w; return exp(-x * x); }
float pliegues(float n, vec3 p) {
  float s = p.z < 0.0 ? -1.0 : 1.0, az = abs(p.z), h = 0.0; vec3 o = vec3(uSem, uSem * 1.7, s * 3.0);
  if (n > 4.5 && n < 6.5) {
    float at = smoothstep(0.03, -0.03, p.x), w = 0.35 * sin(p.z * 38.0 + p.x * 21.0);
    vec2 c = vec2(az - 0.01, p.y + 0.085); float r = length(c); c /= r + 0.004;
    h += 0.0085 * rz(vec3(c * 2.4, r * 4.0 + at * 2.0) + o) * smoothstep(0.24, 0.09, r) * smoothstep(0.03, 0.09, r);
    h += mix(0.006, 0.011, at) * gau(p.y, -0.43, 0.085) * rz(vec3(p.x * 7.0, p.y * 25.0 + w * 2.0, p.z * 7.0) + o);
    h += 0.0125 * smoothstep(-0.62, -0.8, p.y) * rz(vec3(p.x * 8.0, p.y * 24.0 + w * 2.6, p.z * 8.0) + o + 5.0);
    h += 0.0065 * smoothstep(-0.05, -0.2, p.y) * rz(vec3(p.x * 13.0, p.y * 3.2, p.z * 13.0 + p.y * 2.0) + o + 9.0);
    h += 0.006 * at * gau(p.y, -0.13, 0.05) * rz(vec3(p.x * 6.0, p.y * 26.0 + az * 14.0, p.z * 5.0) + o);
    return h;
  }
  float mg = smoothstep(0.168, 0.205, az) * smoothstep(0.52, 0.48, p.y), g = 0.0, t = (az - 0.178) * 0.435 - (p.y - 0.478) * 0.9004, k = n > 6.5 && n < 7.5 ? 0.35 : n > 7.5 && n < 8.5 ? 0.8 : n > 3.5 && n < 4.5 ? 0.8 : 1.0;
  if (mg > 0.0) {
    float u = (az - 0.178) * 0.9004 + (p.y - 0.478) * 0.435, w = 0.8 * sin(p.x * 45.0 + u * 30.0);
    h += 0.011 * gau(t, 0.275, 0.075) * rz(vec3(p.x * 9.0, t * 27.0 + w, u * 9.0) + o);
    h += 0.009 * smoothstep(0.36, 0.5, t) * rz(vec3(p.x * 9.0, t * 30.0 + w, u * 9.0) + o + 4.0);
    h += 0.0065 * rz(vec3(p.x * 15.0 + t * 7.0, t * 6.0, u * 15.0 - t * 5.0) + o + 7.0);
    g = h * mg; h = 0.0; if (mg > 0.999) return g * k;
  }
  vec3 q = o; o.z = 0.0; vec2 c = vec2(0.165 - az, p.y - 0.385); float r = length(c); c /= r + 0.004;
  h += 0.0095 * rz(vec3(c * 2.7, r * 4.5) + q) * smoothstep(0.155, 0.05, r) * smoothstep(0.03, 0.08, r);
  h += 0.0095 * gau(p.y, 0.05, 0.085) * rz(vec3(p.x * 7.0, p.y * 24.0 + 6.0 * az + 0.6 * sin(p.z * 22.0 + p.x * 17.0), p.z * 6.0) + o + 2.0);
  h += 0.0085 * smoothstep(0.34, 0.08, p.y) * rz(vec3(p.x * 14.0, p.y * 3.4, p.z * 14.0 + p.y * 3.0) + o + 6.0);
  h += 0.005 * rz(vec3(p.x * 9.0 + p.y * 8.0, p.y * 7.0, p.z * 9.0 - p.y * 6.0) + o + 11.0);
  return (h * (1.0 - mg) + g) * k;
}
float ln(float d, float w, float px) { return (1.0 - smoothstep(w, w + max(px, 0.0008), abs(d))) * clamp(w * 2.6 / px, 0.0, 1.0); }
float seg(vec2 p, vec2 a, vec2 b) { vec2 u = p - a, v = b - a; return length(u - v * clamp(dot(u, v) / dot(v, v), 0.0, 1.0)); }
float marco(vec2 p, vec2 c, vec2 h) { vec2 q = abs(p - c) - h; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0); }
void prenda(float n, vec3 p, float px, inout vec3 col, inout float alto) {
  float az = abs(p.z), t = (az - 0.178) * 0.435 - (p.y - 0.478) * 0.9004, mg = step(0.186, az) * step(p.y, 0.5), del = step(0.0, p.x), cu = (1.0 - mg), o = 0.0, cl = 0.0; vec3 base = col;
  if (n < 5.0 || n > 6.5) { col *= 1.0 - 0.3 * cu * smoothstep(0.03, 0.0, abs(az - 0.172)) * smoothstep(0.42, 0.34, p.y) * smoothstep(0.1, 0.2, p.y); col *= 0.9 + 0.1 * smoothstep(-0.08, 0.12, p.y); }
  if (n < 1.5) {
    float rib = max(cu * smoothstep(-0.03, -0.034, p.y), mg * smoothstep(0.478, 0.482, t)); float r = sin((mg > 0.5 ? atan(p.x, az - 0.178 - t * 0.435) * 26.0 : (az + p.x * 0.6) * 520.0)); col *= 1.0 - rib * (0.12 + 0.1 * r * smoothstep(0.004, 0.0015, px)); alto += rib * 0.0008 * r;
    o = max(del * cu * ln(p.z, 0.0035, px) * step(p.y, 0.53), del * cu * ln(seg(vec2(az, p.y), vec2(0.06, 0.115), vec2(0.105, -0.005)), 0.0022, px)); o = max(o, 0.6 * cu * ln(p.y + 0.032, 0.0015, px));
    cl = del * cu * ln(p.z - 0.034 - 0.006 * sin(p.y * 30.0), 0.0018, px) * step(0.36, p.y) * step(p.y, 0.5) + del * cu * ln(p.z + 0.036 - 0.005 * sin(p.y * 26.0), 0.0018, px) * step(0.33, p.y) * step(p.y, 0.5);
  } else if (n < 2.5) {
    o = 0.55 * del * cu * max(ln(p.z - 0.0165, 0.001, px), ln(p.z + 0.0165, 0.001, px)); o = max(o, 0.6 * del * cu * ln(marco(vec2(p.z, p.y), vec2(-0.078, 0.33), vec2(0.036, 0.042)), 0.0012, px)); o = max(o, 0.5 * mg * ln(t - 0.475, 0.0014, px));
    float b = fract((p.y + 0.03) / 0.082) - 0.5; cl = del * cu * (1.0 - smoothstep(0.0042, 0.0042 + max(px, 0.001), length(vec2(p.z, b * 0.082)))) * clamp(0.012 / px, 0.0, 1.0) * step(p.y, 0.53); col *= 1.0 + 0.09 * sin(p.z * 700.0) * smoothstep(0.004, 0.0015, px);
  } else if (n < 3.5 || n > 8.5) {
    o = 0.45 * max(cu * ln(p.y + 0.055, 0.001, px), mg * ln(t - 0.168, 0.001, px)); if (n > 8.5) { float f = smoothstep(0.012, 0.012 + max(px, 0.001), abs(fract(p.y / 0.058) - 0.5) * 0.058 + 0.0) ; col = mix(col, vec3(0.74, 0.73, 0.7), (1.0 - f) * step(p.y, 0.44) * step(-0.02, p.y)); }
  } else if (n < 4.5) {
    float w = mix(0.02, 0.062, smoothstep(-0.05, 0.5, p.y)), en = del * cu * (1.0 - smoothstep(w, w + max(px, 0.0012), az)); vec3 den = vec3(0.5, 0.5, 0.48) * (0.93 + 0.07 * sin(p.y * 60.0 + p.z * 40.0)); col = mix(col, den * (0.62 + 0.38 * smoothstep(w, w - 0.02, az)), en); alto -= en * 0.004;
    o = del * cu * max(ln(az - w - 0.002, 0.003, px), 0.7 * ln(seg(vec2(az, p.y), vec2(w + 0.004, 0.4), vec2(w + 0.05, 0.47)), 0.0016, px)); o = max(o, del * cu * ln(seg(vec2(az, p.y), vec2(0.075, 0.09), vec2(0.128, 0.075)), 0.0028, px)); o = max(o, 0.6 * mg * ln(t - 0.485, 0.0015, px)); o = max(o, 0.4 * cu * (1.0 - del) * ln(p.z, 0.001, px));
  } else if (n < 6.5) {
    float zc = az - 0.088, vq = step(n, 5.5); if (vq > 0.5) { float g = del * exp(-zc * zc / 0.0012) * (0.75 * exp(-pow((p.y + 0.22) / 0.13, 2.0)) + 0.45 * exp(-pow((p.y + 0.44) / 0.09, 2.0))); col = mix(col, col * 1.9 + 0.035, g); col *= 0.94 + 0.12 * sin((p.x + p.z) * 900.0) * smoothstep(0.003, 0.001, px); }
    float lat = step(0.12, az) + step(p.y, -0.12) * step(0.0, zc); o = 0.55 * clamp(lat, 0.0, 1.0) * ln(p.x - 0.004, 0.0012, px); o = max(o, del * 0.6 * ln(length(vec2(az - 0.15, p.y - 0.07)) - 0.075, 0.0016, px) * step(p.y, 0.062)); o = max(o, del * 0.5 * ln(p.z - 0.018, 0.0012, px) * step(-0.07, p.y)); o = max(o, 0.6 * ln(p.z, 0.0012, px) * step(-0.1, p.y));
    o = max(o, (1.0 - del) * 0.6 * ln(marco(vec2(az, p.y), vec2(0.078, -0.045), vec2(0.036, 0.042)), 0.0014, px)); if (vq < 0.5) o = max(o, 0.35 * del * ln(zc, 0.0012, px) * step(p.y, -0.08)); o = max(o, 0.6 * ln(p.y + 0.8, 0.0014, px));
    float ci = smoothstep(0.045, 0.047, p.y); col = mix(col, vec3(0.035, 0.018, 0.009), ci); col = mix(col, vec3(0.55), ci * del * (1.0 - smoothstep(0.019, 0.02, max(az, abs(p.y - 0.064) * 1.2)))); o *= 1.0 - ci;
  } else if (n < 7.5) {
    float pa = cu * smoothstep(0.112, 0.112 + max(px, 0.001), az - 0.03 * p.y) * step(p.y, 0.36) + mg * smoothstep(0.158, 0.16, t); col = mix(col, vec3(0.012, 0.013, 0.016), clamp(pa, 0.0, 1.0)); o = del * cu * ln(p.z, 0.002, px) * step(p.y, 0.55); o = max(o, 0.7 * (1.0 - del) * cu * step(-0.03, p.y) * step(p.y, 0.1) * max(max(ln(p.y - 0.098, 0.002, px), ln(az - 0.045, 0.0015, px)), 0.0));
    cl = cu * (1.0 - del) * ln(p.y + 0.042, 0.005, px); cl = max(cl, cu * del * ln(p.y - 0.33, 0.009, px));
  } else {
    float ho = mg * smoothstep(0.1, 0.098, t); col *= 1.0 + 0.9 * ho; o = max(del * cu * ln(p.z - 0.012, 0.003, px), 0.8 * cu * ln(p.y - 0.36 - 0.05 * az, 0.0018, px)); o = max(o, mg * max(ln(t - 0.1, 0.0018, px), ln(t - 0.24, 0.0016, px))); cl = mg * ln(t - 0.17, 0.011, px) * 0.9; cl = max(cl, 0.8 * cu * ln(p.y - 0.3, 0.007, px) * step(0.05, az));
  }
  col = mix(col, base * 0.22, o * 0.85); col = mix(col, vec3(0.72), cl); alto -= 0.0025 * o * smoothstep(0.006, 0.002, px);
}`;
export const matFig = (color, piel, cara, tras) => mat((tras ? 'tras:' : '') + (cara ? 'cara:' + cara.clave + ':' : piel ? 'figP' : 'fig') + color, () => {
  const tinte = new THREE.Color(color), sem = (huella(color) % 97) / 7, lienzo = cara ? pintaCara(cara) : null; if (piel) { const g = tinte.r * 0.3 + tinte.g * 0.59 + tinte.b * 0.11; tinte.lerp(new THREE.Color(g, g, g), 0.22).multiplyScalar(0.86); }      // la ropa de la calle no lleva colores de rotulador
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.8, metalness: 0 });
  m.onBeforeCompile = sh => {
    sh.uniforms.uTinte = { value: tinte }; sh.uniforms.uSem = { value: sem }; if (lienzo) sh.uniforms.uCara = { value: lienzo };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 fig;\nvarying vec3 vFig;\nvarying vec3 vFp;').replace('#include <begin_vertex>', '#include <begin_vertex>\n  vFig = fig; vFp = position;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
varying vec3 vFig; varying vec3 vFp;
uniform vec3 uTinte; uniform float uSem;
float fgH(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float fgN(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(fgH(i), fgH(i + vec3(1,0,0)), f.x), mix(fgH(i + vec3(0,1,0)), fgH(i + vec3(1,1,0)), f.x), f.y), mix(mix(fgH(i + vec3(0,0,1)), fgH(i + vec3(1,0,1)), f.x), mix(fgH(i + vec3(0,1,1)), fgH(i + vec3(1,1,1)), f.x), f.y), f.z); }
float fgAlto = 0.0, fgOjo = 0.0;` + (lienzo ? 'uniform sampler2D uCara;' : '') + (piel ? GLSL_PRENDA : ''))
      .replace('#include <color_fragment>', `#include <color_fragment>
  float fPr = floor(vFig.x * 0.5 + 0.01); diffuseColor.rgb *= mix(vec3(1.0), uTinte, vFig.x - 2.0 * fPr);
  { float px = length(fwidth(vFp)), r = vFig.y;
    if (r > 0.96) { float c = 1.0 - smoothstep(0.004, 0.03, px); fgAlto = c * (0.011 * fgN(vFp * 34.0) + 0.0022 * fgN(vFp * 85.0)); diffuseColor.rgb *= 0.72 + 0.42 * mix(0.5, fgN(vFp * 34.0), c); }
    else if (r > 0.87) { float c = 1.0 - smoothstep(0.002, 0.016, px); fgAlto = c * 0.0024 * fgN(vFp * vec3(17.0, 30.0, 17.0)); diffuseColor.rgb *= 1.0 + 0.16 * (1.0 - smoothstep(0.0006, 0.004, px)) * (fgN(vFp * 520.0) - 0.5) + 0.1 * (fgN(vFp * 9.0) - 0.5); }
    else if (r > 0.75 && r < 0.8) { float c = 1.0 - smoothstep(0.001, 0.01, px); diffuseColor.rgb *= 0.66 + 0.46 * mix(0.5, fgN(vFp * vec3(60.0, 22.0, 190.0)), c) + 0.24 * mix(0.5, fgN(vFp * vec3(150.0, 30.0, 520.0)), 1.0 - smoothstep(0.0008, 0.004, px)); fgAlto = c * 0.0012 * fgN(vFp * vec3(60.0, 22.0, 190.0)); }
` + (piel ? `    if (fPr > 0.5) { float c = 1.0 - smoothstep(0.007, 0.035, px), h = pliegues(fPr, vFp); fgAlto += c * h; diffuseColor.rgb *= mix(0.95, 0.76 + 34.0 * min(h, 0.0115), 1.0 - smoothstep(0.012, 0.06, px)); prenda(fPr, vFp, px, diffuseColor.rgb, fgAlto); }
` : '') + `  }` + (lienzo ? GLSL_CARA : ''))
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n  roughnessFactor = mix(min(1.0, vFig.y), 0.12, fgOjo);')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n  metalnessFactor = vFig.z;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
  if (vFig.y > 0.75 || vFig.x > 1.9) { vec3 sx = dFdx(vViewPosition), sy = dFdy(vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx); float dt = dot(sx, r1); vec3 gr = sign(dt) * (dFdx(fgAlto) * r1 + dFdy(fgAlto) * r2); normal = normalize(max(abs(dt), 1e-9) * normal + gr); }`)
      // La piel no es una pared: la luz entra y sale por otro lado, así que la parte en sombra se aclara y el borde de la sombra se funde. Solo multiplica
      // la luz que hay (de noche no brilla sola).
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
  if (vFig.y > 0.57 && vFig.y < 0.63 && vFig.z < 0.05) {
    reflectedLight.indirectDiffuse *= vec3(1.4, 1.45, 1.5);
#if NUM_DIR_LIGHTS > 0
    { float w = dot(normal, directionalLights[0].direction); reflectedLight.directDiffuse += BRDF_Lambert(diffuseColor.rgb) * directionalLights[0].color * vec3(1.0, 0.82, 0.72) * 0.6 * max(0.0, (max(0.0, w + 0.45) / 1.45 - max(0.0, w))); }
#endif
  }`);
  };
  // tras: quien va sentado detrás de una luna tintada. Lo que el cristal se come se le devuelve aquí, y de noche le llega algo de la luz de la calle y del cuadro
  if (tras) { const antes = m.onBeforeCompile; m.onBeforeCompile = sh => { antes(sh); sh.uniforms.uNoche = UNOCHE; sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uNoche;').replace('#include <opaque_fragment>', 'outgoingLight = outgoingLight * 1.45 + diffuseColor.rgb * uNoche * vec3(0.27, 0.23, 0.175) * (0.55 + 0.45 * max(0.0, normal.z));\n#include <opaque_fragment>'); }; }
  m.customProgramCacheKey = () => (tras ? 'tras' : '') + (lienzo ? 'cara' : piel ? 'ropa' : 'fig');
  return m;
});
// La cara va pintada en un lienzo por aspecto y proyectada de frente sobre la piel esculpida: ojos, cejas, labios, barba, arrugas y rubor. Los rasgos (mandíbula,
// nariz, ojos…) cambian de una persona a otra; el esculpido sigue los mismos números.
export const RASGOS = {
  a0: { j: 1.04, na: 1, oj: 1, la: 1, ce: 1.15, barba: 0.55, iris: 0x4a2f1a }, a1: { j: 0.86, na: 0.86, oj: 1.1, la: 1.3, ce: 0.75, iris: 0x5f7f8c, mujer: 1 }, a2: { j: 0.98, na: 1.1, oj: 0.96, la: 0.9, ce: 1.05, barba: 0.2, iris: 0x4f5a3a },
  a3: { j: 0.88, na: 0.95, oj: 1.12, la: 1.45, ce: 0.8, iris: 0x2a1910, mujer: 1 }, a4: { j: 1.02, na: 1.15, oj: 0.94, la: 0.85, ce: 1.1, barba: 0.85, edad: 0.65, iris: 0x4a3a28 }, a5: { j: 0.85, na: 0.84, oj: 1.12, la: 1.25, ce: 0.85, iris: 0x3d2a18, mujer: 1 },
  b0: { j: 1, na: 0.95, oj: 1.02, la: 1.05, ce: 1.05, barba: 0.35, iris: 0x3d2a18 }, b1: { j: 0.87, na: 0.88, oj: 1.1, la: 1.2, ce: 0.85, iris: 0x6a5a34, mujer: 1 }, b2: { j: 1.1, na: 1.2, oj: 0.92, la: 0.95, ce: 1.2, barba: 0.45, edad: 0.45, iris: 0x4a3a28 },
  b3: { j: 0.84, na: 0.9, oj: 1.14, la: 1.35, ce: 0.8, iris: 0x2f1d12, mujer: 1 }, b4: { j: 1.0, na: 1.2, oj: 1.0, la: 1.4, ce: 1.1, barba: 0.3, iris: 0x24140c }, b5: { j: 0.92, na: 1.0, oj: 0.98, la: 0.95, ce: 0.8, edad: 0.6, iris: 0x55707c, mujer: 1 },
  nina: { j: 0.84, na: 0.68, oj: 1.24, la: 1.05, ce: 0.55, iris: 0x5a4426, nino: 1, mujer: 1 }, mayora: { j: 0.9, na: 1.08, oj: 0.94, la: 0.85, ce: 0.7, edad: 0.95, iris: 0x5a6a72, mujer: 1 },
  nino: { j: 0.88, na: 0.7, oj: 1.22, la: 1, ce: 0.6, iris: 0x4a2f1a, nino: 1 }, mayor: { j: 0.98, na: 1.2, oj: 0.9, la: 0.75, ce: 1.05, edad: 1, iris: 0x5a6a72 },
};
export const rasgosDe = a => RASGOS[a.clave] || RASGOS[a.clave.slice(0, 2)] || RASGOS.a2, CARA = { z: 0.09, y0: -0.125, alto: 0.225 };
export const GLSL_CARA = `
  if (vFig.y > 0.55 && vFig.y < 0.65) {
    vec2 q = vec2(vFp.z, vFp.y - 0.135), w = vec2((q.x + 0.09) / 0.18, (q.y + 0.125) / 0.225); float de = smoothstep(0.012, 0.04, vFp.x) * step(0.0, w.y);
    diffuseColor.rgb = mix(diffuseColor.rgb, texture2D(uCara, w).rgb, de); fgOjo = de * (1.0 - smoothstep(0.8, 1.05, length(vec2((abs(q.x) - 0.031) / 0.0135, (q.y - 0.0015) / 0.0046))));
  }`;
export function pintaCara(a) {
  const R = rasgosDe(a), k = 2700, cv = document.createElement('canvas'); cv.width = Math.round(CARA.z * 2 * k); cv.height = Math.round(CARA.alto * k);
  const c = cv.getContext('2d'), X = z => (z + CARA.z) * k, Y = y => (CARA.y0 + CARA.alto - y) * k, hx = v => '#' + new THREE.Color(v).getHexString(), mz = (p, q, t) => hx(new THREE.Color(p).lerp(new THREE.Color(q), t)), pielC = hx(a.piel), edad = R.edad || 0;
  let sem = huella(a.clave); const az = () => (sem = Math.imul(sem ^ sem >>> 15, 2246822519) + 0x9e3779b9 >>> 0) / 4294967296;
  const vel = (x, y, rx, ry, col, al) => { c.save(); c.translate(X(x), Y(y)); c.scale(rx * k, ry * k); const g = c.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, col); g.addColorStop(1, col + '00'); c.globalAlpha = al; c.fillStyle = g; c.fillRect(-1, -1, 2, 2); c.restore(); };
  const curva = (p, an, col, al, cierra) => { c.beginPath(); c.moveTo(X(p[0]), Y(p[1])); for (let i = 2; i < p.length; i += 4) c.quadraticCurveTo(X(p[i]), Y(p[i + 1]), X(p[i + 2]), Y(p[i + 3])); c.globalAlpha = al; if (cierra) { c.fillStyle = col; c.fill(); } else { c.lineWidth = an * k; c.lineCap = 'round'; c.strokeStyle = col; c.stroke(); } c.globalAlpha = 1; };
  const osc = mz(a.piel, 0x2a0f08, 0.62), rojo = mz(a.piel, 0xa02a20, 0.55), pelo = hx((a.peinado === 'calvo') ? 0x9a9894 : new THREE.Color(a.pelo).multiplyScalar(a.pelo === 0x8f7046 ? 0.6 : 0.85));
  c.fillStyle = pielC; c.fillRect(0, 0, cv.width, cv.height);
  for (let i = 0; i < 1400; i++) { c.globalAlpha = 0.05 * az(); c.fillStyle = az() < 0.5 ? osc : rojo; const r = (0.0003 + 0.0012 * az()) * k; c.beginPath(); c.arc(az() * cv.width, az() * cv.height, r, 0, 7); c.fill(); } c.globalAlpha = 1;
  vel(0, 0.075, 0.07, 0.04, '#fff1dc', 0.1); vel(0, -0.03, 0.018, 0.02, rojo, 0.16); vel(0, -0.12, 0.06, 0.03, osc, 0.14); vel(0, -0.047, 0.02, 0.006, osc, 0.16); vel(0, -0.078, 0.02, 0.006, osc, 0.17);
  for (const s of [-1, 1]) {
    vel(s * 0.043, -0.032, 0.03, 0.024, rojo, R.nino ? 0.26 : 0.17); vel(s * 0.05, -0.07, 0.024, 0.04, osc, 0.08 + 0.12 * edad); vel(s * 0.03, 0.006, 0.026, 0.015, osc, 0.19); vel(s * 0.016, 0.004, 0.009, 0.013, osc, 0.16); vel(s * 0.031, -0.0115, 0.02, 0.006, osc, 0.14 + 0.25 * edad);
    vel(s * 0.0075, -0.0425, 0.0048, 0.0032, '#1c0a06', 0.75); vel(s * 0.0165, -0.034, 0.004, 0.009, osc, 0.4);
    curva([s * 0.017, -0.03, s * 0.027, -0.043, s * 0.0285, -0.058], 0.0016, osc, R.nino ? 0.05 : 0.14 + 0.4 * edad);
    if (edad) { for (let i = 0; i < 3; i++) curva([s * 0.0495, 0.003 - i * 0.0035, s * 0.057, 0.0035 - i * 0.006, s * 0.064, 0.007 - i * 0.0085], 0.0008, osc, 0.4 * edad); curva([s * 0.019, -0.009, s * 0.031, -0.0155, s * 0.044, -0.008], 0.0009, osc, 0.4 * edad); curva([s * 0.005, 0.017, s * 0.007, 0.023, s * 0.006, 0.03], 0.0009, osc, 0.4 * edad); }
  }
  if (edad) for (let i = 0; i < 3; i++) curva([-0.042, 0.042 + i * 0.011, 0, 0.047 + i * 0.012 + (az() - 0.5) * 0.004, 0.042, 0.041 + i * 0.011], 0.0009, osc, 0.38 * edad);
  // barba: pelos cortos y, debajo, su sombra
  if (R.barba) {
    const zona = (z, y) => { const w = Math.abs(z), boca = w < 0.025 && y > -0.074 && y < -0.052 ? 0 : 1, big = y > -0.053 && y < -0.045 && w < 0.03 ? 1 : 0, j = y < -0.05 - 0.4 * Math.max(0, 0.03 - w) + 0.55 * Math.max(0, w - 0.036) && y > -0.116 ? 1 : 0; return Math.max(big, j) * boca; };
    for (let i = 0; i < 15000 * R.barba + 3000; i++) { const z = (az() - 0.5) * 0.165, y = -0.122 + az() * 0.1; if (!zona(z, y)) continue; c.globalAlpha = 0.16 + 0.42 * R.barba * az(); c.strokeStyle = pelo; c.lineWidth = 1.1; const l = (0.0012 + 0.003 * R.barba * az()) * k; c.beginPath(); c.moveTo(X(z), Y(y)); c.lineTo(X(z) + (z * 14 + az() - 0.5) * l * 0.7, Y(y) + l); c.stroke(); } c.globalAlpha = 1;
  }
  // arranque del pelo: la raíz se adivina en la piel, sin un corte seco
  if (!(a.peinado === 'calvo')) for (let i = 0; i < 1500; i++) { const z = (az() - 0.5) * 0.15, y = 0.071 + 0.021 * az() - 0.02 * Math.max(0, Math.abs(z) - 0.045) / 0.03; c.globalAlpha = 0.1 + 0.35 * az(); c.strokeStyle = pelo; c.lineWidth = 1.3; c.beginPath(); c.moveTo(X(z), Y(y)); c.lineTo(X(z + (az() - 0.5) * 0.004), Y(y + 0.006)); c.stroke(); } c.globalAlpha = 1;
  // labios
  const l = 0.0225 * (R.mujer ? 1.02 : 1) * (R.nino ? 0.85 : 1), g = 0.0052 * R.la, cL = mz(a.piel, R.mujer ? 0x9c2f33 : 0x8e4038, R.mujer ? 0.6 : 0.42), yb = -0.0615;
  curva([-l, yb, -l * 0.5, yb + g * 0.9, -0.004, yb + g * 1.25, 0, yb + g * 0.85, 0.004, yb + g * 1.25, l * 0.5, yb + g * 0.9, l, yb, 0, yb - 0.002, -l, yb], 0, cL, 0.85, true); curva([-l, yb, 0, yb + 0.001, l, yb, l * 0.55, yb - g * 1.8, 0, yb - g * 1.75, -l * 0.55, yb - g * 1.8, -l, yb], 0, mz(new THREE.Color(cL), 0xffffff, 0.1), 0.85, true);
  curva([-l * 1.04, yb + 0.0006, -l * 0.4, yb - 0.0012, 0, yb - 0.0002, l * 0.4, yb - 0.0012, l * 1.04, yb + 0.0006], 0.0011, '#3a130f', 0.8); vel(0, yb - g * 0.95, 0.009, 0.0022, '#ffffff', 0.22);
  // ojos y cejas
  for (const s of [-1, 1]) {
    const x = s * 0.031, o = R.oj, w = 0.0148 * Math.min(1.08, o), up = 0.0062 * o, ab = 0.0045 * o, y = 0.0015, P = [x - w, y - 0.0006, x - w * 0.45, y + up * 1.25, x + w * 0.1, y + up, x + w * 0.7, y + up * 0.8, x + w, y - 0.0002, x + w * 0.4, y - ab * 1.3, x, y - ab, x - w * 0.6, y - ab * 0.95, x - w, y - 0.0006];
    curva(P, 0.0022, osc, 0.45); c.save(); c.beginPath(); c.moveTo(X(P[0]), Y(P[1])); for (let i = 2; i < P.length; i += 4) c.quadraticCurveTo(X(P[i]), Y(P[i + 1]), X(P[i + 2]), Y(P[i + 3])); c.clip();
    c.fillStyle = '#d9d2ca'; c.fillRect(X(x - 0.02), Y(y + 0.01), 0.04 * k, 0.02 * k); vel(x - s * w, y, 0.004, 0.004, '#b5605a', 0.8);
    const ir = 0.0063 * (R.nino ? 1.04 : 1), G = c.createRadialGradient(X(x), Y(y + 0.0004), 0, X(x), Y(y + 0.0004), ir * k); G.addColorStop(0, hx(R.iris)); G.addColorStop(0.72, mz(R.iris, 0xffffff, 0.12)); G.addColorStop(0.9, mz(R.iris, 0x000000, 0.6)); G.addColorStop(1, mz(R.iris, 0x000000, 0.8)); c.fillStyle = G; c.beginPath(); c.arc(X(x), Y(y + 0.0004), ir * k, 0, 7); c.fill();
    c.fillStyle = '#050404'; c.beginPath(); c.arc(X(x), Y(y + 0.0004), 0.0028 * k, 0, 7); c.fill(); c.fillStyle = '#ffffff'; c.globalAlpha = 0.9; c.beginPath(); c.arc(X(x + 0.0019), Y(y + 0.0025), 0.0011 * k, 0, 7); c.fill(); c.globalAlpha = 1;
    vel(x, y + up * 0.95, w, 0.0038, '#1a0c08', 0.62); c.restore();
    curva([x - w, y - 0.0006, x - w * 0.45, y + up * 1.25, x + w * 0.1, y + up, x + w * 0.7, y + up * 0.8, x + w, y - 0.0002], R.mujer ? 0.0018 : 0.0012, '#160c09', 0.9); if (R.mujer) curva([x + s * w * 0.8, y + 0.0015, x + s * w, y + 0.002, x + s * w * 1.22, y + 0.0042], 0.0011, '#160c09', 0.8);
    curva([x - w * 0.95, y + 0.0035, x, y + up * 2.1, x + w * 0.98, y + 0.003], 0.001, osc, 0.55);
    for (let i = 0; i < 230; i++) { const t = az(), zx = 0.0125 + 0.037 * t, yy = 0.0185 + (R.mujer ? 0.0085 : 0.0055) * Math.sin(Math.min(1, t * 1.35) * 2.2) - 0.0045 * t * t, gr = 0.0042 * R.ce * (1 - 0.72 * t) * (0.55 + 0.45 * Math.min(1, t * 6)); c.globalAlpha = 0.55 + 0.4 * az(); c.strokeStyle = pelo; c.lineWidth = 1.5; const px = X(s * zx), py = Y(yy + (az() - 0.5) * gr * 1.5); c.beginPath(); c.moveTo(px, py); c.lineTo(px + s * 0.0042 * k * (0.5 + t), py - 0.0028 * k * (1 - 1.5 * t)); c.stroke(); } c.globalAlpha = 1;
  }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
export const mallaFig = (geo, m, padre, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; if (padre) padre.add(o); return o; };

// Un mechón: cinta de sección triangular que sigue la curva pts y acaba en punta. fuera: hacia dónde da el lomo del mechón.
export function mechon(C, pts, ancho, fuera, color, ac, n = 5) {
  const cu = new THREE.CatmullRomCurve3(pts), pos = [], nor = [], ix = [], T = V3(0, 0, 0), L = V3(0, 0, 0), O = V3(0, 0, 0), p = V3(0, 0, 0), q = V3(0, 0, 0);
  for (let i = 0; i <= n; i++) {
    const t = i / n, w = ancho * (0.6 + 0.4 * Math.min(1, t * 3)) * (1 - 0.88 * Math.max(0, (t - 0.45) / 0.55) ** 1.4) * 0.5; cu.getPoint(t, p); cu.getTangent(t, T); L.crossVectors(T, fuera).normalize(); O.crossVectors(L, T).normalize();
    for (const [a, b, c] of [[-1, 0, 0.55], [1, 0, 0.55], [0, 0.62, 1]]) { pos.push(p.x + L.x * a * w + O.x * b * w, p.y + L.y * a * w + O.y * b * w, p.z + L.z * a * w + O.z * b * w); q.copy(L).multiplyScalar(a * 0.8).addScaledVector(O, c).normalize(); nor.push(q.x, q.y, q.z); }
    if (i) { const o = (i - 1) * 3; for (const [a, b] of [[0, 2], [2, 1], [1, 0]]) ix.push(o + a, o + 3 + a, o + b, o + b, o + 3 + a, o + 3 + b); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  const A = V3(...pos.slice(0, 3)), B = V3(...pos.slice(9, 12)), D = V3(...pos.slice(6, 9)), N = B.clone().sub(A).cross(D.clone().sub(A)), M = V3(nor[0] + nor[6], nor[1] + nor[7], nor[2] + nor[8]);
  if (N.dot(M) < 0) for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; }
  g.setIndex(ix); return C.pon(g, null, color, ac);
}
// ---------- Escultor: volúmenes orgánicos (cuerpos, ropa, animales) ----------
// Un cuerpo se describe con formas sencillas que se funden unas con otras (campo de distancias) y se saca de ahí una sola piel lisa,
// con la normal exacta en cada punto. Formas: { t: 'c', a, b, ra, rb } cápsula cónica; { t: 'e', c, r, g } elipsoide (g: giro en Z).
// k: cuánto se funde con lo anterior (m); resta: true quita en vez de poner; esc: [x, y, z] achata una cápsula alrededor de su centro.
export const cap = (a, b, ra, rb = ra, k = 0.03, esc) => ({ t: 'c', a, b, ra, rb, k, esc }), eli = (c, r, k = 0.03, g = 0) => ({ t: 'e', c, r, k, g });
export function campo(formas, extra) {
  const F = formas.map(f => {
    if (f.t === 'e') {
      const [cx, cy, cz] = f.c, [rx, ry, rz] = f.r, co = Math.cos(f.g || 0), se = Math.sin(f.g || 0);
      return { k: f.k, resta: f.resta, d: (x, y, z) => {
        x -= cx; y -= cy; z -= cz; const X = (x * co + y * se) / rx, Y = (-x * se + y * co) / ry, Z = z / rz, k0 = Math.sqrt(X * X + Y * Y + Z * Z);
        if (k0 < 1e-4) return -Math.min(rx, ry, rz);
        const a = X / rx, b = Y / ry, c = Z / rz; return k0 * (k0 - 1) / Math.sqrt(a * a + b * b + c * c);
      } };
    }
    if (f.t === 'f') return { k: f.k, resta: f.resta, d: f.d };      // una forma dada por su propia cuenta
    const e = f.esc || [1, 1, 1], m = f.a.map((v, i) => (v + f.b[i]) / 2), A = f.a.map((v, i) => (v - m[i]) / e[i]), B = f.b.map((v, i) => (v - m[i]) / e[i]), D = B.map((v, i) => v - A[i]), l2 = D[0] * D[0] + D[1] * D[1] + D[2] * D[2] || 1e-9, me = Math.min(...e);
    return { k: f.k, resta: f.resta, d: (x, y, z) => {
      x = (x - m[0]) / e[0] - A[0]; y = (y - m[1]) / e[1] - A[1]; z = (z - m[2]) / e[2] - A[2];
      const t = Math.min(1, Math.max(0, (x * D[0] + y * D[1] + z * D[2]) / l2)); x -= D[0] * t; y -= D[1] * t; z -= D[2] * t;
      return (Math.sqrt(x * x + y * y + z * z) - f.ra - (f.rb - f.ra) * t) * me;
    } };
  });
  const junta = F => (x, y, z) => {
    let d = 1e3;
    for (const f of F) {
      const e = f.resta ? -f.d(x, y, z) : f.d(x, y, z), k = f.k;
      if (f.resta) { const h = Math.max(k - Math.abs(d - e), 0) / k; d = Math.max(d, e) + h * h * k / 4; }
      else { const h = Math.max(k - Math.abs(d - e), 0) / k; d = Math.min(d, e) - h * h * k / 4; }
    }
    return extra ? extra(d, x, y, z) : d;
  };
  const todo = junta(F);
  // la misma piel dentro de la bola (x, y, z, R), sin las formas que quedan lejos (el resultado no cambia y se tarda bastante menos)
  todo.local = (x, y, z, R) => { let d = 1e3; const D = F.map(f => { const e = f.d(x, y, z); if (!f.resta && e < d) d = e; return e; }), l = F.filter((f, i) => (f.resta ? D[i] < f.k + 3 * R + 0.02 : D[i] < d + f.k + 3 * R)); return l.length === F.length ? todo : junta(l); };
  return todo;
}
// Piel de un campo f dentro de la caja [x0, y0, z0, x1, y1, z1], con celdas de h metros → geometría con índice
export function piel(f, caja, h) {
  const [x0, y0, z0] = caja, n = [0, 1, 2].map(i => Math.ceil((caja[i + 3] - caja[i]) / h) + 1), [nx, ny, nz] = n, V = new Float32Array(nx * ny * nz), B = 4, LF = new Map(), bl = (i, j, k) => ((k / B | 0) * 4096 + (j / B | 0)) * 4096 + (i / B | 0), en = (i, j, k) => (k * ny + j) * nx + i;
  for (let k = 0; k < nz; k += B) for (let j = 0; j < ny; j += B) for (let i = 0; i < nx; i += B) {      // por bloques: los que quedan lejos de la piel no se calculan punto a punto
    const d = f(x0 + (i + 1.5) * h, y0 + (j + 1.5) * h, z0 + (k + 1.5) * h), lejos = Math.abs(d) > h * 6.5, g = lejos || !f.local ? f : f.local(x0 + (i + 2) * h, y0 + (j + 2) * h, z0 + (k + 2) * h, h * 4.6); if (!lejos) LF.set(bl(i, j, k), g);
    for (let c = k; c < Math.min(nz, k + B); c++) for (let b = j; b < Math.min(ny, j + B); b++) for (let a = i; a < Math.min(nx, i + B); a++) V[en(a, b, c)] = lejos ? d : g(x0 + a * h, y0 + b * h, z0 + c * h);
  }
  const idx = new Int32Array(nx * ny * nz).fill(-1), pos = [], nor = [], tri = [], e = h * 0.25;
  const AR = []; for (let a = 0; a < 8; a++) for (const b of [1, 2, 4]) if (!(a & b)) AR.push([a, a | b]);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const v = []; let neg = 0; for (let c = 0; c < 8; c++) { const w = V[en(i + (c & 1), j + (c >> 1 & 1), k + (c >> 2 & 1))]; v.push(w); if (w < 0) neg++; }
    if (!neg || neg === 8) continue;
    let sx = 0, sy = 0, sz = 0, m = 0;
    for (const [a, b] of AR) { if ((v[a] < 0) === (v[b] < 0)) continue; const t = v[a] / (v[a] - v[b]); sx += (a & 1) + ((b & 1) - (a & 1)) * t; sy += (a >> 1 & 1) + ((b >> 1 & 1) - (a >> 1 & 1)) * t; sz += (a >> 2 & 1) + ((b >> 2 & 1) - (a >> 2 & 1)) * t; m++; }
    const q = LF.get(bl(i, j, k)) || f; let x = x0 + (i + sx / m) * h, y = y0 + (j + sy / m) * h, z = z0 + (k + sz / m) * h, gx, gy, gz;
    for (let r = 0; r < 2; r++) {      // se arrima a la piel de verdad y se apunta la normal
      gx = q(x + e, y, z) - q(x - e, y, z); gy = q(x, y + e, z) - q(x, y - e, z); gz = q(x, y, z + e) - q(x, y, z - e); const l = Math.hypot(gx, gy, gz) || 1; gx /= l; gy /= l; gz /= l;
      if (r) break; const d = Math.max(-h * 0.6, Math.min(h * 0.6, q(x, y, z) / Math.max(0.3, l / (2 * e)))); x -= gx * d; y -= gy * d; z -= gz * d;
    }
    idx[en(i, j, k)] = pos.length / 3; pos.push(x, y, z); nor.push(gx, gy, gz);
  }
  const cara = (a, b, c, d, inv) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (inv) tri.push(a, c, b, a, d, c); else tri.push(a, b, c, a, c, d); };
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const s = V[en(i, j, k)] < 0;
    if (j && k && s !== V[en(i + 1, j, k)] < 0) cara(idx[en(i, j - 1, k - 1)], idx[en(i, j, k - 1)], idx[en(i, j, k)], idx[en(i, j - 1, k)], !s);
    if (i && k && s !== V[en(i, j + 1, k)] < 0) cara(idx[en(i - 1, j, k - 1)], idx[en(i - 1, j, k)], idx[en(i, j, k)], idx[en(i, j, k - 1)], !s);
    if (i && j && s !== V[en(i, j, k + 1)] < 0) cara(idx[en(i - 1, j - 1, k)], idx[en(i, j - 1, k)], idx[en(i, j, k)], idx[en(i - 1, j, k)], !s);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(nor), 3)); g.setIndex(tri);
  return g;
}
export const entre = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
// Junta partes en una geometría con huesos. Cada parte: { geo, m (matriz), color (o función (x, y, z) → [color, acabado]), ac, pesos: índice
// de hueso o función (x, y, z) → [[hueso, peso], …] } o { hecha: geometría de Pieza ya cerrada, m, pesos }.
export function geoHuesos(partes) {
  let nv = 0, ni = 0; for (const p of partes) { const g = p.geo || p.hecha; nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
  const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), col = new Float32Array(nv * 3), fg = new Float32Array(nv * 3), si = new Uint16Array(nv * 4), sw = new Float32Array(nv * 4), ix = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
  const v = new THREE.Vector3(), nm = new THREE.Matrix3(), I = new THREE.Matrix4(); let o = 0, q = 0;
  for (const p of partes) {
    const g = p.geo || p.hecha, P = g.attributes.position, N = g.attributes.normal, M = p.m || I, inv = M.determinant() < 0; nm.getNormalMatrix(M);
    const fijo = p.geo && typeof p.color !== 'function' ? [rgb(p.color), p.ac || AC.mate] : null;
    for (let i = 0; i < P.count; i++) {
      const k = o + i, a = k * 3; v.fromBufferAttribute(P, i).applyMatrix4(M); const x = v.x, y = v.y, z = v.z; pos[a] = x; pos[a + 1] = y; pos[a + 2] = z;
      v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); nor[a] = v.x; nor[a + 1] = v.y; nor[a + 2] = v.z;
      if (p.hecha) { const C = g.attributes.color, G = g.attributes.fig; col[a] = C.getX(i); col[a + 1] = C.getY(i); col[a + 2] = C.getZ(i); fg[a] = G.getX(i); fg[a + 1] = G.getY(i); fg[a + 2] = G.getZ(i); }
      else { const [c, ac] = fijo || (r => [rgb(r[0]), r[1]])(p.color(x, y, z)); col[a] = c[0]; col[a + 1] = c[1]; col[a + 2] = c[2]; fg[a] = ac[0]; fg[a + 1] = ac[1]; fg[a + 2] = ac[2]; }
      if (typeof p.pesos === 'function') p.pesos(x, y, z).filter(w => w[1] > 0.004).sort((A, B) => B[1] - A[1]).slice(0, 4).forEach((w, j, l) => { const s = l.reduce((t, u) => t + u[1], 0); si[k * 4 + j] = w[0]; sw[k * 4 + j] = w[1] / s; });
      else { si[k * 4] = p.pesos || 0; sw[k * 4] = 1; }
    }
    const n = g.index ? g.index.count : P.count; for (let i = 0; i < n; i++) { const r = i % 3, t = inv && r ? i - r + 3 - r : i; ix[q + i] = o + (g.index ? g.index.getX(t) : t); }
    o += P.count; q += n;
  }
  const G = new THREE.BufferGeometry(), at = (n, a, k) => G.setAttribute(n, new THREE.BufferAttribute(a, k));
  at('position', pos, 3); at('normal', nor, 3); at('color', col, 3); at('fig', fg, 3); at('skinIndex', si, 4); at('skinWeight', sw, 4); G.setIndex(new THREE.BufferAttribute(ix, 1)); G.computeBoundingBox(); G.computeBoundingSphere();
  return G;
}
// Malla con huesos: la piel es común a todas las figuras iguales y cada una lleva los suyos. inversas: la postura en la que se esculpió.
// Se elige con el ratón por su caja (rápido) y al copiarla (las «capturas de momentos») sale una malla suelta congelada en su postura.
export function mallaHuesos(geo, m, padre, huesos, inversas, radio, centro, semi = [radio * 0.4, radio, radio * 0.3]) {
  const o = new THREE.SkinnedMesh(geo, m); o.name = 'cuerpo'; o.castShadow = true; padre.add(o); o.bind(new THREE.Skeleton(huesos, inversas), new THREE.Matrix4());
  o.boundingSphere = new THREE.Sphere(V3(centro[0], centro[1], centro[2]), radio); o.userData.sinAbollar = true;
  const mi = new THREE.Matrix4(), r = new THREE.Ray(), p = V3(0, 0, 0), cj = new THREE.Box3(V3(...centro.map((v, i) => v - semi[i])), V3(...centro.map((v, i) => v + semi[i])));
  o.raycast = (ray, l) => { r.copy(ray.ray).applyMatrix4(mi.copy(o.matrixWorld).invert()); if (!r.intersectBox(cj, p)) return; const q = p.clone().applyMatrix4(o.matrixWorld), d = ray.ray.origin.distanceTo(q); if (d >= ray.near && d <= ray.far) l.push({ distance: d, point: q, object: o }); };
  o.clone = () => {
    const g = new THREE.BufferGeometry(), n = geo.attributes.position.count, a = new Float32Array(n * 3), v = new THREE.Vector3();
    padre.updateWorldMatrix(true, true); o.skeleton.update(); for (let i = 0; i < n; i++) { v.fromBufferAttribute(geo.attributes.position, i); o.applyBoneTransform(i, v); a[i * 3] = v.x; a[i * 3 + 1] = v.y; a[i * 3 + 2] = v.z; }
    g.setAttribute('position', new THREE.BufferAttribute(a, 3)); g.setAttribute('color', geo.attributes.color); g.setAttribute('fig', geo.attributes.fig); g.setIndex(geo.index); g.computeVertexNormals();
    const c = new THREE.Mesh(g, o.material); c.name = 'cuerpo'; return c;
  };
  return o;
}
export const hueso = (padre, x, y, z) => { const b = new THREE.Bone(); b.position.set(x, y, z); if (padre) padre.add(b); return b; };


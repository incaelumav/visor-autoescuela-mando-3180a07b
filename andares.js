// andares.js — cómo se mueven las personas: andar, correr, pararse, esperar, mirar antes de cruzar, pedalear, poner el pie en el suelo y sacar el brazo.
//
// Todo sale del instante de la escena, no del reloj ni de lo que se pintó antes: el recorrido entero del actor se mira una vez (rastroPie, rastroRuedas) y
// de ahí salen las pisadas, la fase del paso, las miradas… Al ir adelante y atrás en la línea de tiempo la postura es siempre la misma.
// El pie que apoya va clavado a un punto del suelo; lo que se mueve es el cuerpo. Sin escena (una figura suelta), la fase sale de lo que avanza.
//
//   andarin(grupo, p, aspecto, { lleva, alCambiar }) → ponRuedas(avance, direccion, velocidad)
//   jinete(grupo, p, { alCambiar }) → (avance, direccion, velocidad) → { fc, lean, pie, izq, der, mira, resp } para bici, patinete y moto
import * as THREE from 'three';
import { V3, huella, TAU, clamp, suave, ABAJO, EJE_Y } from './figuras_base.js?v=54cf7c144e';
import { HOM, alcanza, tronco, EJE_Z, alCuerpo } from './gente.js?v=54cf7c144e';

const PASO = 0.05, LEG = HOM.musl + HOM.pant, SUELA = 0.08, TALON = -0.055, PUNTA = 0.16, GRAV = 9.81, ATRAS = 0.065;      // ATRAS: cuánto antes del centro del apoyo pasa el cuerpo por encima del pie (en vueltas)
const envuelve = a => a - TAU * Math.round(a / TAU), lerp = (a, b, f) => a + (b - a) * f;
const pie_ = { x: 0, y: 0 };
// dónde queda el tobillo con la suela girada «a» sobre el talón (a > 0) o la punta (a < 0), con el punto de apoyo quieto
function rueda(a) { const p = a > 0 ? TALON : PUNTA, c = Math.cos(a), s = Math.sin(a); pie_.x = p - p * c - SUELA * s; pie_.y = SUELA * c - p * s; return pie_; }
function suaviza(A, sig) {      // campana de sig muestras
  const n = A.length, R = Math.ceil(sig * 2.6), K = [], B = new Float64Array(n); let q = 0; for (let i = -R; i <= R; i++) { const w = Math.exp(-0.5 * (i / sig) ** 2); K.push(w); q += w; }
  for (let i = 0; i < n; i++) { let s = 0; for (let j = -R; j <= R; j++) s += K[j + R] * A[clamp(i + j, 0, n - 1)]; B[i] = s / q; } return B;
}
const lee = (A, u) => { u = clamp(u, 0, A.length - 1.001); const i = u | 0; return A[i] + (A[i + 1] - A[i]) * (u - i); };

// ---------- Quién es y en qué instante está ----------
export function quien(grupo) {
  const v = typeof window !== 'undefined' && window.visor, E = v && v.E; if (!E || !E.sim || !v.estado) return null;
  let o = grupo; while (o && o.userData.actor === undefined) o = o.parent; if (!o || o.userData.foto !== undefined) return null;
  const id = o.userData.actor, a = E.sim.actores.find(q => q.d.id === id); return a && a.S ? { v, sim: E.sim, esc: E.esc, a, t: E.t, id } : null;
}
// Recorrido muestreado cada 0,05 s, con un rato de más por delante y por detrás (si empieza o acaba en marcha, sigue igual)
const EXTRA = 44;
function muestra({ v, sim, a }) {
  const n = sim.nT, N = n + 2 * EXTRA, X = new Float64Array(N), Y = new Float64Array(N), H = new Float64Array(N);
  for (let k = 0; k < n; k++) { const e = v.estado(sim, a, k * PASO), i = k + EXTRA; X[i] = e.x; Y[i] = e.y; H[i] = k ? H[i - 1] + envuelve(e.h - H[i - 1]) : e.h; }
  const punta = (i, j, s) => { const dx = X[i] - X[j], dy = Y[i] - Y[j], m = Math.hypot(dx, dy) < 0.5 ? 1 : 0; for (let k = 1; k <= EXTRA; k++) { X[i + s * k] = X[i] + dx * k * m; Y[i + s * k] = Y[i] + dy * k * m; H[i + s * k] = H[i]; } };
  punta(EXTRA, EXTRA + 1, -1); punta(EXTRA + n - 1, EXTRA + n - 2, 1);
  const V = new Float64Array(N); for (let i = 0; i < N; i++) { const p = Math.max(0, i - 1), q = Math.min(N - 1, i + 1), d = Math.hypot(X[q] - X[p], Y[q] - Y[p]) / ((q - p) * PASO); V[i] = d > 12 && a.T.L < 1 ? 0 : d; }
  return { n, N, X, Y, H, V };
}
const caida = (sim, a) => { const T = sim.tras; if (T && T.caeEn) { const c = T.caeEn(a.d.id); return c == null ? Infinity : c; } return a.choque >= 0 ? a.choque : Infinity; };
const RASTROS = new WeakMap(), rastro = (q, hace, extra) => { let r = RASTROS.get(q.a); if (!r || r.tras !== q.sim.tras || r.nT !== q.sim.nT || r.extra !== extra) { r = hace(q, extra); r.tras = q.sim.tras; r.nT = q.sim.nT; r.extra = extra; RASTROS.set(q.a, r); } return r; };

// ---------- A pie ----------
const correr = v => suave((v - 1.9) / 0.9), zancada = (v, z) => clamp(0.66 + 0.5 * v, 0.6, 2.5) * z;      // v en metros de la figura sin escalar
function rastroPie(q, asp) {
  const e = asp.talla, R = muestra(q), { N, X, Y } = R, H = suaviza(R.H, 4), V = suaviza(R.V, 2.4), n0 = EXTRA; let v = V.map(x => x / e);
  // ratos en marcha
  const M = []; for (let i = 0; i < N; i++) if (R.V[i] > 0.05) { const u = M[M.length - 1]; if (u && i - u[1] < 12) u[1] = i; else M.push([i, i]); }
  const L = []; for (const [a, b] of M) { let d = 0; for (let i = a; i < b; i++) d += R.V[i] * PASO; if (d > 0.06) { const u = L[L.length - 1], p = Math.max(0, a - 2), f = Math.min(N - 1, b + 5); if (u && p <= u[1]) u[1] = f; else L.push([p, f]); } }
  // fase: media vuelta por paso. En cada rato, un número entero de pasos.
  const F = new Float64Array(N), P = []; let f = 0, i = 0, act = new Float64Array(N);
  for (const [a, b] of L) {
    while (i <= a) F[i++] = f; const r = []; let suma = 0; for (let k = a; k < b; k++) { const x = Math.max(v[k] / zancada(v[k], asp.zancada), 0.82) * PASO; r.push(x); suma += x; }
    const pasos = Math.max(1, Math.round(suma * 2)), esc = pasos / 2 / suma; for (const x of r) { F[i] = F[i - 1] + x * esc; i++; } f = F[i - 1] = F[a] + pasos / 2; for (let k = a; k <= b; k++) act[k] = 1;
    for (let j = 0; j < pasos; j++) P.push({ a: F[a], b: f });
  }
  while (i < N) F[i++] = f; act = suaviza(act, 3);
  // en qué momento (muestra) se llega a una fase
  const cuando = g => { let a = 0, b = N - 1; if (g <= F[0]) return 0; while (b - a > 1) { const m = a + b >> 1; if (F[m] < g) a = m; else b = m; } return a + (g - F[a]) / Math.max(1e-9, F[b] - F[a]); };
  const planta = (u, s, c) => { const h = lee(H, u), l = -s * (0.082 - 0.035 * c) * e; return { x: lee(X, u) - Math.sin(h) * l, y: lee(Y, u) + Math.cos(h) * l, h: h - s * (0.13 - 0.07 * c) }; };      // s: −1 el pie izquierdo, 1 el derecho
  const ini = [planta(0, -1, 0), planta(0, 1, 0)];
  for (let j = 0; j < P.length; j++) {
    const p = P[j], s = j % 2 ? 1 : -1, c = j / 2 + 0.25, vc = lee(v, cuando(c)), co = p.co = correr(vc), w = (0.38 + 0.25 * co) / 2; p.sale = Math.max(p.a, c - w); p.llega = Math.min(p.b, c + w); p.de = j < 2 ? ini[j] : P[j - 2].en;
    const g = j / 2 + 0.75 - ATRAS * suave(vc), fin = g >= p.b - 0.3 - ATRAS; p.en = planta(cuando(Math.min(g, p.b)), s, co); if (fin && g < p.b) { const z = planta(cuando(p.b), s, 0), k = 0.62; p.en = { x: lerp(p.en.x, z.x, k), y: lerp(p.en.y, z.y, k), h: z.h }; }
    const dx = p.en.x - p.de.x, dy = p.en.y - p.de.y, l = Math.hypot(dx, dy) / e; p.l = l; p.A = clamp(l / 1.15, 0, 1.1) * (dx * Math.cos(p.en.h) + dy * Math.sin(p.en.h) < 0 ? 0.15 : 1);
  }
  return { ...R, H, V: v, F, P, ini, act, mira: miradas(q, R), cae: caida(q.sim, q.a), sem: huella(q.id + (q.esc && q.esc.id)) % 628 / 100 };
}
// A dónde mira (giro de la cabeza, + a la izquierda): izquierda, derecha e izquierda antes de bajar a la calzada, y a la derecha a mitad del cruce. Quien no
// mira (mira o atento en false) o va con el móvil, no.
function miradas({ a }, R) {
  const G = new Float64Array(R.N), d = a.d, r = a.ru, pon = (t0, t1, g) => { for (let i = Math.max(0, Math.round(t0 / PASO) + EXTRA); i < Math.min(R.N, t1 / PASO + EXTRA); i++) G[i] = g; };
  if (d.modelo !== 'movil' && d.modelo !== 'baston' && r && r.sLin != null && r.sCaja1 > r.sCaja0 + 1) {
    let k = 0; while (k < R.n && a.S[k] < r.sLin - 0.12) k++; let kv = k; while (kv < R.n - 1 && R.V[kv + EXTRA] < 0.12) kv++;
    if (k > 0 && k < R.n || a.S[R.n - 1] > r.sLin - 1.2) {
      let kp = Math.min(k, R.n - 1); while (kp > 0 && !(R.V[kp + EXTRA] < 0.1 && a.S[kp] > r.sLin - 1.8) && a.S[kp] > r.sLin - 1.8) kp--;      // ¿se ha parado antes de cruzar?
      const parado = R.V[kp + EXTRA] < 0.1 && a.S[kp] > r.sLin - 1.8 && kp > 0 || (R.V[EXTRA] < 0.1 && k > 0 && a.S[0] > r.sLin - 1.8);
      if (parado) {
        let b = Math.max(kp, 1); while (b < R.n - 1 && R.V[b + EXTRA] < 0.12) b++; let c = Math.max(0, Math.min(b, R.n - 1) - 1); while (c > 0 && R.V[c + EXTRA] < 0.12) c--; const t0 = c * PASO - 0.3, t1 = b * PASO + 0.15, sale = b < R.n - 1;
        let t = t0, s = 1; while (t < t1 - (sale ? 2.3 : 0)) { const w = s > 0 ? 1.15 : 0.95; pon(t, Math.min(t + w, t1), s * (s > 0 ? 1.05 : 0.95)); t += w + 0.35; s = -s; }
        if (sale) { pon(t1 - 2.3, t1 - 1.55, 1.1); pon(t1 - 1.55, t1 - 0.8, -1.05); pon(t1 - 0.8, t1, 1.05); }
      } else if (d.mira !== false && d.atento !== false && k < R.n && k > 0) { const t = k * PASO; pon(t - 2.3, t - 1.5, 1.1); pon(t - 1.5, t - 0.72, -1.05); pon(t - 0.72, t, 1.0); }
      if (d.mira !== false && d.atento !== false) { const m = (r.sCaja0 + r.sCaja1) / 2 - 1; let c = 0; while (c < R.n && a.S[c] < m) c++; if (c > 0 && c < R.n && r.sCaja1 - r.sCaja0 > 5) pon(c * PASO - 0.6, c * PASO + 0.25, -0.8); }
    }
  }
  return suaviza(G, 2.6);
}
const estadoPie = (P, ini, j, F) => {      // j: el último paso de ese pie que ya ha empezado (o < 0)
  const p = P[j]; if (!p) return { en: ini, A: 0, llega: -9, sig: P[j + 2], w: -1 }; return F >= p.llega ? { en: p.en, A: p.A, llega: p.llega, sig: P[j + 2], w: -1, co: p.co } : { p, w: (F - p.sale) / Math.max(1e-6, p.llega - p.sale) };
};
const _m = V3(0, 0, 0), _c = V3(0, 0, 0), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _inv = new THREE.Quaternion(), _z = V3(0, 0, 0);
// Coloca cuerpo, piernas y brazos. K: { F fase, A 0 quieto … 1 en marcha, v, pies: [izq, der] con { x, z (en la figura), y, ang, h }, mira, t, sem, cae }
function compone(p, asp, K) {
  const e = asp.talla, { F, A, v, pies, t, sem } = K, co = correr(v), viva = A * clamp(0.35 + v * 0.55, 0, 1.15), I = 1 - A, enc = asp.encorva, viejo = enc > 0.1 ? 1 : 0;
  const cF = Math.cos(TAU * (F - 0.47)), c1 = Math.cos(TAU * (F - 0.25)), c2 = Math.cos(2 * TAU * (F - 0.25));
  const res = Math.sin(TAU * t / 3.9 + sem), lento = Math.tanh(2.2 * (0.65 * Math.sin(TAU * t / 11.3 + sem * 1.7) + 0.4 * Math.sin(TAU * t / 6.7 + sem))), vaiv = Math.sin(TAU * t / 5.1 + sem * 0.6);
  const lado = 0.02 * viva * (1 - 0.5 * co) * c1 * (1 + viejo * 0.6) + 0.024 * I * lento, echa = 0.03 * viva + enc * 0.28 + 0.1 * co * A;
  // cadera y pecho, al contrario uno de otro
  const giroC = -(0.075 + 0.05 * co) * viva * cF, giroP = (0.085 + 0.09 * co) * viva * cF, m = K.mira || 0;
  tronco(p, -0.045 * viva * (1 - 0.4 * co) * c1 - 0.05 * I * lento, giroC + m * 0.05, 0.02 * A, 0.02 * viva * c1 + 0.035 * I * lento, giroP + m * 0.27 + 0.03 * I * vaiv, -enc * 0.5 + 0.008 * res - 0.03 * co, 0.003 * res);
  // altura: la que dan las piernas
  let alto = 0.911 - 0.016 * A - 0.045 * co * A - 0.006 * I - viejo * 0.018 + ((1 - co) * 0.013 - co * 0.03) * viva * c2; const Lp = LEG * 0.9985;
  for (const [i, l] of [[0, p.pI], [1, p.pD]]) { const q = pies[i], dx = q.x - l.muslo.position.x, dz = q.z - l.muslo.position.z - lado, r = q.y + Math.sqrt(Math.max(0.25, Lp * Lp - dx * dx - dz * dz)) - l.muslo.position.y, k = 0.012, h = Math.max(k - Math.abs(alto - r), 0) / k; alto = Math.min(alto, r) - h * h * k / 4; }
  p.cuerpo.position.set(0, alto * e, lado * e); p.cuerpo.rotation.set(0, 0, -echa); _inv.copy(p.cuerpo.quaternion).invert(); p.alto_ = alto;
  p.cabeza.rotation.set(0, m * 0.72 + 0.07 * I * Math.sin(TAU * t / 8.3 + sem) , echa * 0.85 + 0.012 * I * vaiv, 'ZYX');
  for (const [i, l, br, s] of [[0, p.pI, p.bI, -1], [1, p.pD, p.bD, 1]]) {
    const q = pies[i]; _m.set(q.x, q.y - alto, q.z - lado).applyQuaternion(_inv); _c.set(Math.cos(q.h * 0.6), 0, -Math.sin(q.h * 0.6) + s * 0.07).applyQuaternion(_inv);
    alcanza(l.muslo, l.pant, HOM.musl, HOM.pant, _m, _c);
    _q.copy(p.cuerpo.quaternion).multiply(l.muslo.quaternion).multiply(l.pant.quaternion).invert(); l.pie.quaternion.copy(_q).multiply(_q2.setFromAxisAngle(EJE_Y, q.h)).multiply(_q2.setFromAxisAngle(EJE_Z, q.ang));
    // brazos: con la pierna contraria, algo retrasados, y el codo se dobla al ir delante
    const sw = s * Math.cos(TAU * (F - 0.5)), am = (0.3 + 0.24 * co) * viva * (viejo ? 0.6 : 1);
    br.brazo.rotation.set(-s * (0.035 + 0.05 * co * A - 0.02 * viva * sw), s * 0.03 + giroP * 0.45 + m * 0.2, am * sw + 0.02 - 0.1 * co * A + echa * 0.9 + enc * 0.1 + 0.012 * I * Math.sin(TAU * t / 6.1 + sem + s), 'XYZ');
    br.ante.rotation.set(0, 0, 0.16 + 0.05 * I + A * (0.06 + 0.15 * (sw + 0.6) * (1 - co) + 1.3 * co + 0.12 * co * sw) + enc * 0.3);
    if (br.mano) br.mano.rotation.set(0, 0, 0.1);
  }
  if (K.cae > 0) {      // al caer: las rodillas y los brazos ceden un poco
    const w = suave(K.cae / 0.5), g = (o, x, y, z) => o.quaternion.slerp(_q.setFromEuler(new THREE.Euler(x, y, z)), w);
    g(p.pI.muslo, 0.08, 0, 0.5); g(p.pI.pant, 0, 0, -0.75); g(p.pD.muslo, -0.1, 0, 0.22); g(p.pD.pant, 0, 0, -0.4); g(p.bI.brazo, 0.5, 0, 0.45); g(p.bI.ante, 0, 0, 0.7); g(p.bD.brazo, -0.35, 0, 0.75); g(p.bD.ante, 0, 0, 0.55);
  }
}
const _pies = [{ x: 0, y: 0, z: 0, ang: 0, h: 0 }, { x: 0, y: 0, z: 0, ang: 0, h: 0 }];
// en: postura del grupo { x, y, h }. Pasa las pisadas (en el mundo) a la figura.
function pisadas(R, F, en, e) {
  const c = Math.cos(en.h), s = Math.sin(en.h), J = Math.floor(F * 2 + 1.2);
  for (const i of [0, 1]) {
    let j = Math.min(J, R.P.length - 1); if ((j & 1) !== i) j--; while (j >= 0 && R.P[j].sale >= F) j -= 2;
    const q = estadoPie(R.P, R.ini[i], j, F), o = _pies[i]; let x, y, h, al, dx;
    if (q.w < 0) {
      let a = q.A ? 0.3 * (1 - 0.7 * (q.co || 0)) * q.A * (1 - suave((F - q.llega) / 0.085)) : 0; if (q.sig) a -= 0.62 * q.sig.A * suave((F - q.sig.sale + 0.22) / 0.235); rueda(a);
      x = q.en.x; y = q.en.y; h = q.en.h; al = pie_.y; dx = pie_.x; o.ang = a; o.apoya = true;
    } else {
      const { p, w } = q, a1 = -0.62 * p.A * suave(0.22 / 0.235), a0 = 0.3 * (1 - 0.7 * p.co) * p.A, k = 0.25 * Math.sin(Math.PI * w / 2) + 0.75 * suave(w); rueda(a1); const x1 = pie_.x, y1 = pie_.y; rueda(a0);
      const alza = (0.028 + 0.03 * Math.min(1, p.l) + 0.2 * p.co) * Math.sin(Math.PI * Math.min(1, w * 1.06)) ** 1.4; x = lerp(p.de.x, p.en.x, k); y = lerp(p.de.y, p.en.y, k); h = p.de.h + envuelve(p.en.h - p.de.h) * k;
      al = lerp(y1, pie_.y, suave(w)) + alza; dx = lerp(x1, pie_.x, k); o.ang = lerp(a1, a0, suave(w * 1.2)) - 0.55 * p.co * Math.sin(Math.PI * w) ** 2; o.apoya = false;
    }
    x -= en.x; y -= en.y; o.h = envuelve(h - en.h); o.x = (x * c + y * s) / e + dx * Math.cos(o.h); o.z = (x * s - y * c) / e - dx * Math.sin(o.h); o.y = al;
  }
  return _pies;
}
// «Pase usted»: con pasaTu: [t0, t1] en el actor (de pie en el bordillo, con el coche llegando por su izquierda) mira a quien conduce y, con la palma hacia
// arriba, barre dos o tres veces de izquierda a derecha.
const cedeW = (d, t) => (d.pasaTu ? suave((t - d.pasaTu[0]) / 0.45) * (1 - suave((t - d.pasaTu[1]) / 0.5)) : 0), _g1 = V3(0, 0, 0), _g2 = V3(0, 0, 0), _ga = new THREE.Quaternion(), _gb = new THREE.Quaternion(), _gm = new THREE.Quaternion();
function haceSitio(p, e, d, t) {
  const w = cedeW(d, t); if (w < 0.004) return; const l = p.bD, x = ((t - d.pasaTu[0]) / 1.15) % 1, k = x < 0.6 ? suave(x / 0.6) : 1 - suave((x - 0.6) / 0.4); _ga.copy(l.brazo.quaternion); _gb.copy(l.ante.quaternion);
  alcanza(l.brazo, l.ante, HOM.brazo, HOM.ante, alCuerpo(p.cuerpo, _g1.set((0.4 - 0.1 * k) * e, (1.13 + 0.05 * Math.sin(Math.PI * k)) * e, (-0.06 + 0.5 * k) * e)).divideScalar(e), alCuerpo(p.cuerpo, _g2.set(-0.35, -1, 0.45), true));
  l.brazo.quaternion.copy(_ga.slerp(l.brazo.quaternion, w)); l.ante.quaternion.copy(_gb.slerp(l.ante.quaternion, w)); if (l.mano) l.mano.quaternion.slerp(_gm.setFromAxisAngle(_g2.set(0, 1, 0), 1.2), w);
}
export function andarin(grupo, p, asp0, { lleva, alCambiar } = {}) {
  let vista = null, f0 = 0, s0 = 0, z0 = 0;
  return (avance = 0, direccion = 0, vel) => {
    const q = quien(grupo);
    if (q && alCambiar && vista !== q.esc) { vista = q.esc; alCambiar(q.esc, q.a.d); }
    const asp = p.a, e = asp.talla;
    if (q) {
      const R = rastro(q, rastroPie, asp), t = Math.min(q.t, R.cae), u = t / PASO + EXTRA, F = lee(R.F, u), en = q.t <= R.cae ? { x: grupo.position.x, y: -grupo.position.z, h: grupo.rotation.y } : { x: lee(R.X, u), y: lee(R.Y, u), h: lee(R.H, u) };
      if (grupo.parent && q.t <= R.cae && Math.hypot(en.x - lee(R.X, u), en.y - lee(R.Y, u)) > 0.5) { en.x = lee(R.X, u); en.y = lee(R.Y, u); en.h = lee(R.H, u); }
      compone(p, asp, { F, A: lee(R.act, u), v: lee(R.V, u), pies: pisadas(R, F, en, e), mira: lerp(lee(R.mira, u), 1.05, cedeW(q.a.d, t)), t, sem: R.sem, cae: q.t - R.cae }); if (q.a.d.pasaTu) haceSitio(p, e, q.a.d, t); if (lleva) lleva(F * TAU, e); return { F, v: lee(R.V, u) };
    }
    // figura suelta: la fase sale de lo que avanza
    const v = Math.abs(vel || 0) / e, A = suave(v / 0.35), z = zancada(v, asp.zancada) * e; if (z !== z0) { f0 += z0 ? (avance - s0) / z0 : 0; s0 = avance; z0 = z; }
    const F = f0 + (avance - s0) / z, co = correr(v), hw = (0.38 + 0.25 * co) / 2;
    for (const i of [0, 1]) {
      const s = i ? 1 : -1, o = _pies[i], j = Math.floor(F - i / 2 - 0.25 + hw), c = j + i / 2 + 0.25, B = z / e, af = Math.min(1.1, B / 1.15), en = (c + 0.5 - ATRAS - F) * B; let a, x, y;
      if (F < c + hw) { const w = (F - c + hw) / (2 * hw), k = 0.25 * Math.sin(Math.PI * w / 2) + 0.75 * suave(w), a1 = -0.62 * af, a0 = 0.3 * (1 - 0.7 * co) * af; rueda(a1); const x1 = pie_.x, y1 = pie_.y; rueda(a0); x = en - B * (1 - k) + lerp(x1, pie_.x, k); y = lerp(y1, pie_.y, suave(w)) + (0.058 + 0.2 * co) * Math.sin(Math.PI * Math.min(1, w * 1.06)) ** 1.4; a = lerp(a1, a0, suave(w * 1.2)) - 0.55 * co * Math.sin(Math.PI * w) ** 2; }
      else { a = 0.3 * (1 - 0.7 * co) * af * (1 - suave((F - c - hw) / 0.085)) - 0.62 * af * suave((F - c - 1 + hw + 0.22) / 0.235); rueda(a); x = en + pie_.x; y = pie_.y; }
      o.x = x * A; o.y = SUELA + (y - SUELA) * A; o.z = s * (0.082 - 0.035 * co * A); o.ang = a * A; o.h = -s * 0.12;
    }
    compone(p, asp, { F, A, v, pies: _pies, mira: 0, t: avance * 0.7, sem: 1, cae: 0 }); if (lleva) lleva(F * TAU, e); return { F, v };
  };
}

// ---------- Sobre dos ruedas ----------
const VUELTA = 5;      // metros por vuelta de pedal
function rastroRuedas(q, op) {
  const R = muestra(q), { N, n, V } = R, a = q.a, v = suaviza(V, 2), H = suaviza(R.H, 3), T0 = q.sim.tras ? Math.round(q.sim.tras.t0 / PASO) + EXTRA : N, dv = i => (v[Math.min(N - 1, i + 2)] - v[Math.max(0, i - 2)]) / (4 * PASO);
  const giro = i => (H[Math.min(N - 1, i + 2)] - H[Math.max(0, i - 2)]) / (4 * PASO), lean = suaviza(Float64Array.from(v, (x, i) => (i >= T0 ? 0 : clamp(Math.atan(x * giro(i) / GRAV), -0.62, 0.62))), 4);
  // pedales: al frenar o ir muy deprisa cuesta abajo se dejan quietos, a nivel (las bielas horizontales)
  const th = new Float64Array(N); let w = 0;
  for (let i = 1; i < N; i++) {
    const pedalea = v[i] > 0.4 && dv(i) > -0.45 && i < T0, meta = Math.PI * Math.ceil((th[i - 1] - 0.02) / Math.PI), falta = meta - th[i - 1]; let g = v[i] / VUELTA * TAU; if (!pedalea) g = i >= T0 ? 0 : Math.min(g, 5, Math.max(0, falta) * 6); w += (g - w) * 0.25; if (!pedalea && w * PASO > falta) w = Math.max(0, falta) / PASO; th[i] = th[i - 1] + w * PASO;
  }
  // pie al suelo: un poco antes de quedarse parado y un poco después de arrancar
  const pie = new Float64Array(N); for (let i = 0; i < N; i++) if (V[i] < 0.12) { let j = i; while (j < N && V[j] < 0.12) j++; if (j - i > 5 || i === 0 || j === N) { const des = i === 0 ? 0 : i - 5, has = j === N ? N : j + 3; for (let k = Math.max(0, des); k < has; k++) if (k < T0) pie[k] = 1; } i = j; }
  // brazo: mientras avisa y aún va recto; a la maniobra se entra con las dos manos
  const izq = new Float64Array(N), der = new Float64Array(N), mira = new Float64Array(N), vis = new Set();
  if (op.brazo || op.mira) for (let k = 0; k < n; k++) {
    const i = k + EXTRA, s = a.S[k]; if (i >= T0) break; const m = a.ru.ints.find(z => s >= z.a && s <= z.b); if (!m || !/izq|der/.test(m.lado)) continue; let curva = false; for (let j = 0; j < 14 && !curva; j++) curva = Math.abs(giro(Math.min(N - 1, i + j))) > 0.12; if (curva) vis.add(m);
    if (!vis.has(m) && v[i] > 0.8) { if (op.brazo) (m.lado === 'izq' ? izq : der)[i] = 1; const l = m.lado === 'izq' ? 1 : -1; if (!m.ya_ || m.ya_ === i) { m.ya_ = i; for (let j = 4; j < 22; j++) if (i + j < N) mira[i + j] = l * 1.15; } }
  }
  for (const m of a.ru.ints) delete m.ya_;
  for (let i = 0; i < N; i++) if (!mira[i]) mira[i] = clamp(giro(Math.min(N - 1, i + 8)) * 0.5, -0.5, 0.5) * (i < T0 ? 1 : 0);
  if (V[EXTRA] < 0.1) { let j = EXTRA; while (j < N - 1 && V[j] < 0.12) j++; for (let k = 30; k > 14; k--) if (j - k > 0 && j < T0) mira[j - k] = 0.9; for (let k = 13; k > 1; k--) if (j - k > 0 && j < T0) mira[j - k] = -0.8; }      // antes de arrancar, un vistazo
  return { ...R, v, lean, th, pie: suaviza(pie, 2.4), izq: suaviza(izq, 2.6), der: suaviza(der, 2.6), mira: suaviza(mira, 2.4), cae: caida(q.sim, a), sem: huella(q.id + (q.esc && q.esc.id)) % 628 / 100 };
}
const OP = { ciclista: { brazo: true, mira: true }, patinete: { mira: true }, moto: { mira: true }, ciclomotor: { mira: true } };
export function jinete(grupo, tipo, alCambiar) {
  let vista = null; const sale = { fc: 0, lean: 0, pie: 0, izq: 0, der: 0, mira: 0, resp: 0, v: 0, en: false };
  return (avance = 0, direccion = 0, vel, Lt = 1.8) => {
    const q = quien(grupo); if (q && alCambiar && vista !== q.esc) { vista = q.esc; alCambiar(q.esc, q.a.d); }
    if (!q) { const v = Math.abs(vel || 0); sale.fc = avance / VUELTA * TAU; sale.lean = Number.isFinite(direccion) ? clamp(Math.atan(v * v * Math.tan(direccion) / (0.62 * Lt) / GRAV), -0.6, 0.6) : 0; sale.pie = vel === undefined ? 0 : 1 - suave((v - 0.1) / 0.5); sale.izq = sale.der = sale.mira = sale.resp = 0; sale.v = v; return sale; }
    const R = rastro(q, rastroRuedas, OP[tipo] || OP.moto), u = q.t / PASO + EXTRA; for (const [k, A] of [['fc', R.th], ['lean', R.lean], ['pie', R.pie], ['izq', R.izq], ['der', R.der], ['mira', R.mira], ['v', R.v]]) sale[k] = lee(A, u);
    sale.resp = Math.sin(TAU * q.t / 3.7 + R.sem);
    if (tipo === 'ciclista' && q.v.D && q.t < R.cae) { const m = q.v.D(q.id); if (m && m.intIzq) sale.izq = 1 - suave(sale.pie); if (m && m.intDer) sale.der = 1 - suave(sale.pie); }      // el intermitente puesto a mano: en una bici, el brazo
    return sale;
  };
}
// Lleva el brazo de ese lado a la horizontal (w: 0 en el manillar … 1 del todo). haz: función que ya ha dejado las manos en el manillar.
const _a = new THREE.Quaternion(), _b = new THREE.Quaternion(), _d = new THREE.Quaternion();
export function sacaBrazo(p, s, w) {
  if (w < 0.004) return; const l = s < 0 ? p.bI : p.bD; _a.copy(l.brazo.quaternion); _b.copy(l.ante.quaternion); if (l.mano) _d.copy(l.mano.quaternion);
  _inv.copy(p.cuerpo.quaternion).invert(); _m.set(-0.02, 0.03, s * 0.53).applyQuaternion(_inv).add(l.brazo.position); _c.set(-0.4, -1, 0).applyQuaternion(_inv); alcanza(l.brazo, l.ante, HOM.brazo, HOM.ante, _m, _c);
  const k = suave(w); l.brazo.quaternion.copy(_a.slerp(l.brazo.quaternion, k)); l.ante.quaternion.copy(_b.slerp(l.ante.quaternion, k)); if (l.mano) l.mano.quaternion.copy(_d.slerp(_q.identity(), k));
}

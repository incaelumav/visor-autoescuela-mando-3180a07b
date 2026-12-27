// derrapes_sim.js — cómo se mueve un vehículo cuando las ruedas pierden agarre: manchas de aceite o gasóleo, y ruedas de camión bloqueadas (la «tijera»
// y el coletazo del remolque). Sin three.js: vale en Node. Lo usan tramos.js (carreteras) y sim.js (glorietas); piezas_derrapes.js lo dibuja.
//
// Hasta que un vehículo pisa una mancha o se le bloquean las ruedas, lo mueve el motor de siempre, por su carril. Desde ese instante lo mueve esta cuenta:
// un cuerpo con masa y giro propios, y una fuerza por rueda que nunca pasa del agarre que hay DEBAJO de esa rueda. El conductor sigue haciendo lo que
// manda su plan (frenar, soltar, ir por su carril); que el coche obedezca o no, no está escrito: sale de la cuenta. Un camión articulado son dos cuerpos
// unidos por el enganche. La tijera y el coletazo salen de quitarle el agarre de lado a un eje o al otro.
//
// NÚMEROS ORIENTATIVOS, elegidos para que se vea bien lo que pasa. No son medidas de ningún vehículo ni de ningún derrame:
//   agarre del aceite 0,12 · gasóleo 0,2 · sepiolita o arena sobre el derrame 0,4 (el asfalto seco vale 0,75 y el mojado 0,45 en tramos.js).
//   Una rueda que ha pisado aceite sigue resbalando unos metros, cada vez menos (PELÍCULA).
//
// En una escena de carretera (o en una de sus versiones):
//   derrame: [{ u, der, largo, ancho, tipo: 'aceite' | 'gasoil' | 'sepiolita', semilla, giro }]     en una glorieta: { x, y, giro, … } en metros
//   y en un actor:
//   gotea: { desde: 'K:suceso' | u, hasta: 'K:suceso' | u, der, detras, r, previo: metros que ya había soltado al empezar, charco }       va dejando gotas de aceite; parado, hace charco
//   agarre: { bloquea: [{ desde: 'K:suceso', mas: seg, hasta: 'K:suceso', ejes: 'motriz' | 'remolque' | 'todas' }],  lado: 1 | -1 (hacia qué lado empieza),
//             manos: seg que tarda en corregir con el volante, volante: false = no corrige, abs: false, retira: … }
//   pliegue: grados                     articulado que ya está parado en tijera al empezar (giro: rumbo de la cabeza)
//   agarre: false                       este no se sale nunca del motor de siempre
// PENDIENTE DE REVISAR POR UN PROFESOR DE AUTOESCUELA.
const G = 9.81, hyp = Math.hypot, lim = (x, a, b) => Math.max(a, Math.min(b, x)), giro = x => { while (x > Math.PI) x -= 2 * Math.PI; while (x < -Math.PI) x += 2 * Math.PI; return x; };
export const AGARRES = { aceite: 0.12, gasoil: 0.2, sepiolita: 0.4 };
export const PELICULA = 7;            // metros en los que una rueda manchada recupera dos tercios del agarre
export const TOPE_TIJERA = 86;        // grados entre cabeza y semirremolque a los que la cabina ya apoya en la caja
const SUB = 0.0025;

// ---------- manchas ----------
const azar = n => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
// borde de la mancha: 1 = la elipse; entra y sale con lóbulos (los mismos en la cuenta y en el dibujo)
export function borde(m, th) {
  const s = m.semilla ?? 1, f = i => azar(s * 7 + i) * 6.283;
  return 1 + 0.13 * Math.sin(2 * th + f(1)) + 0.11 * Math.sin(3 * th + f(2)) + 0.08 * Math.sin(5 * th + f(3)) + 0.05 * Math.sin(8 * th + f(4)) + 0.03 * Math.sin(13 * th + f(5));
}
export function manchasDe(g, lista) {
  return (lista || []).map((d, i) => {
    const p = g.tipo === 'tramo' ? g.xy(d.u, -d.der) : [d.x, d.y, 0], m = { ...d, x: p[0], y: p[1], h: p[2] + (d.giro || 0) * Math.PI / 180, la: d.largo / 2, lb: d.ancho / 2, semilla: d.semilla ?? i + 1, tipo: d.tipo || 'aceite' };
    m.mu = d.mu ?? AGARRES[m.tipo]; m.R = Math.max(m.la, m.lb) * 1.45; m.c = Math.cos(m.h); m.s = Math.sin(m.h); return m;
  });
}
const enMancha = (m, x, y) => { const dx = x - m.x, dy = y - m.y; if (dx * dx + dy * dy > m.R * m.R) return false; const p = (dx * m.c + dy * m.s) / m.la, q = (-dx * m.s + dy * m.c) / m.lb; return hyp(p, q) < borde(m, Math.atan2(q, p)); };
// lo que hay debajo de una rueda en el segundo t: la mancha (o las gotas) que más resbala, o null
function pisa(D, x, y, t) {
  let r = null; for (const m of D.manchas) if ((!r || m.mu < r.mu) && enMancha(m, x, y)) r = m;
  if (!r) for (const c of D.gotas.celdas.get(Math.floor(x / 2) + ',' + Math.floor(y / 2)) || []) if (c.t <= t && hyp(c.x - x, c.y - y) < c.r + 0.12) { r = GOTA; break; }
  return r;
}
const GOTA = { tipo: 'aceite', mu: AGARRES.aceite };
// D = lo derramado en esta escena
export function creaDerrame(g, esc, variante) {
  const L = [...(esc.derrame || []), ...(variante.derrame || [])], gotea = variante.actores.some(a => a.gotea);
  if (!L.length && !gotea && !variante.actores.some(a => a.agarre || a.pliegue != null || a.fisica)) return null;
  const gotas = []; gotas.celdas = new Map(); return { manchas: manchasDe(g, L), gotas };
}
function echaGota(D, x, y, r, t, charco) {
  const c = { x, y, r, t, charco }; D.gotas.push(c);
  for (let i = Math.floor((x - r - 0.15) / 2); i <= Math.floor((x + r + 0.15) / 2); i++) for (let j = Math.floor((y - r - 0.15) / 2); j <= Math.floor((y + r + 0.15) / 2); j++) { const k = i + ',' + j; if (!D.gotas.celdas.has(k)) D.gotas.celdas.set(k, []); D.gotas.celdas.get(k).push(c); }
}
// el que pierde aceite: gotas seguidas andando y un charco que crece parado. pasado(clave) → segundo del suceso o undefined
export function gotea(D, a, e, t, dt, pasado) {
  const q = a.d.gotea, ha = c => c == null ? undefined : typeof c === 'number' ? (e.u - c) * (a.dir || 1) >= 0 : pasado(c) != null;
  if (ha(q.desde) === false || ha(q.hasta)) return;
  const s = a.gotea ??= { s: 0, n: 0, quieto: 0 }, c = Math.cos(e.h), n = Math.sin(e.h), at = q.detras ?? 0.5, der = q.der ?? 0, r = q.r ?? 0.11;
  if (!s.ya) { s.ya = true; for (let z = q.previo || 0; z > 0; z -= r * 2.1) { const m = s.n++, X = -at - z, Y = -der + (azar(m + 0.5) - 0.5) * r * 1.2 + 0.12 * Math.sin(z * 0.21); echaGota(D, e.x + c * X - n * Y, e.y + n * X + c * Y, r * (0.55 + 1.1 * azar(m * 3 + 1) ** 2), -1); } }      // lo que ya había soltado antes de empezar la escena
  s.s += e.mov; if (e.mov > 0.002) s.quieto = 0; else s.quieto += dt;
  const pon = (dx, dy, rr, ch) => { const X = -at + dx, Y = -der + dy; echaGota(D, e.x + c * X - n * Y, e.y + n * X + c * Y, rr, t, ch); s.n++; };
  while (s.s > r * 2.1) { s.s -= r * 2.1; if (s.n < 1400) pon((azar(s.n) - 0.5) * 0.3, (azar(s.n + 0.5) - 0.5) * r * 1.2, r * (0.55 + 1.1 * azar(s.n * 3 + 1) ** 2)); }
  if (s.quieto > 0 && s.n < 1400) { const R = Math.min(q.charco ?? 1.3, 0.25 + 0.55 * Math.sqrt(s.quieto)), w = azar(s.n * 5 + 2) * 6.283, z = Math.sqrt(azar(s.n * 5 + 3)) * R; pon(z * Math.cos(w) * 1.25, z * Math.sin(w) * 0.8, 0.2 + 0.16 * azar(s.n), true); }
}

// ---------- medidas de cada cuerpo ----------
// ruedas: [adelante, izquierda, parte del peso, dirige, motriz, cuerpo]. En los articulados, «adelante» se cuenta desde el enganche.
function monta(T, tipo, vacio) {
  if (T.rem) {
    const R = T.rem, m1 = 7600, m2 = vacio ? 7200 : 21000, xDel = 1.6 + R.eng, xTra = -2.1 + R.eng, bat = xDel - xTra, c1 = 0.6 + R.eng, c2 = R.eje * 0.7;      // enganche un poco por delante del eje motriz
    const P2 = m2 * c2 / R.eje, Pe = m2 - P2, d = (m1 * (c1 - xTra) + Pe * (0 - xTra)) / bat, t = m1 + Pe - d, W = T.W / 2 - 0.2, ru = [];
    for (const s of [1, -1]) ru.push([xDel, s * W, d / 2, 1, 0, 1], [xTra, s * W, t / 2, 0, 1, 1]);
    for (const e of [-1.31, 0, 1.31]) for (const s of [1, -1]) ru.push([-R.eje + e, s * W, P2 / 6, 0, 0, 2]);
    return { rem: R, m1, m2, c1, c2, J1: m1 * (1.75 ** 2 + c1 * c1), J2: m2 * ((R.L * 0.27) ** 2 + c2 * c2), M: m1 + m2, bat, xTra, C: 7, ru, deltaMax: 0.75 };
  }
  const largo = T.L, bat = largo * 0.61, W = T.W / 2 - 0.12, m = tipo === 'furgo' ? 2100 : tipo === 'bus' ? 13000 : largo > 5.5 ? 9000 : 1400, a = bat * 0.45, b = bat - a, tras = tipo === 'furgo' || largo > 5.5, ru = [];
  for (const s of [1, -1]) ru.push([a, s * W, m * b / bat / 2, 1, tras ? 0 : 1, 1], [-b, s * W, m * a / bat / 2, 0, tras ? 1 : 0, 1]);
  return { m1: m, J1: m * (largo * 0.29) ** 2, M: m, bat, xTra: -b, C: 13, ru, deltaMax: 0.6 };
}

// ---------- el vehículo suelto ----------
function empieza(a, k, e) {
  const B = monta(a.T, a.d.tipo, a.d.vacio), n = B.ru.length, nT = a.S.length, F = () => new Float32Array(nT), D = () => new Float64Array(nT), ag = a.d.agarre || {};
  const f = a.fis = { B, k0: k, h: e.h, w: e.w, vx: Math.cos(e.h) * e.v, vy: Math.sin(e.h) * e.v, hr: e.hr ?? e.h, wr: e.wr || 0, delta: Math.atan(B.bat * (e.v > 0.5 ? e.w / e.v : 0)), pel: new Float32Array(n), rod: e.s, quieto: false,
    X: D(), Y: D(), H: D(), HR: B.rem ? D() : null, ROD: D(), VOL: F(), FR: new Uint8Array(nT), DES: B.ru.map(F), PEL: B.ru.map(F), BLO: B.ru.map(() => new Uint8Array(nT)), DIR: F(), ag, ang: 0 };
  if (B.rem) { f.x = e.x - Math.cos(e.h) * B.rem.eng; f.y = e.y - Math.sin(e.h) * B.rem.eng; } else { f.x = e.x; f.y = e.y; }      // punto de referencia: el enganche o el centro
  if (B.rem) { f.vx += Math.sin(e.h) * e.w * B.rem.eng; f.vy -= Math.cos(e.h) * e.w * B.rem.eng; }
  f.des = new Float32Array(n); f.blo = new Uint8Array(n); f.freno = false; return f;
}
export const centroDe = f => f.B.rem ? [f.x + Math.cos(f.h) * f.B.rem.eng, f.y + Math.sin(f.h) * f.B.rem.eng] : [f.x, f.y];
export function remDe(f) { const R = f.B.rem, c = R.L / 2 - R.del; return [f.x - Math.cos(f.hr) * c, f.y - Math.sin(f.hr) * c, f.hr]; }
// velocidad del centro del vehículo
const velDe = f => { const q = f.B.rem ? f.B.rem.eng : 0; return [f.vx - Math.sin(f.h) * f.w * q, f.vy + Math.cos(f.h) * f.w * q]; };
// guarda cómo está en el paso k
export function apunta(a, k) {
  const f = a.fis, c = centroDe(f); f.X[k] = c[0]; f.Y[k] = c[1]; f.H[k] = f.h; if (f.HR) f.HR[k] = f.hr; f.ROD[k] = f.rod; f.VOL[k] = f.delta; f.FR[k] = f.freno ? 1 : 0; const v = velDe(f); f.DIR[k] = Math.atan2(v[1], v[0]);
  for (let i = 0; i < f.des.length; i++) { f.DES[i][k] = f.des[i]; f.PEL[i][k] = f.pel[i]; f.BLO[i][k] = f.blo[i]; }
}
// un paso de dt segundos. mando: { acc: lo que pide el conductor (m/s²; negativo, freno), hacia: [x, y] punto del carril al que apunta }
export function anda(a, D, mando, mu0, t, dt) {
  const f = a.fis, B = f.B, R = B.rem, ag = f.ag, n = Math.max(1, Math.round(dt / SUB)), h = dt / n, blq = new Set();
  for (const q of ag.bloquea || []) if (mando.pasado(q.desde) != null && t >= mando.pasado(q.desde) + (q.mas || 0) && !(q.hasta && mando.pasado(q.hasta) != null) && !(q.seg && t > mando.pasado(q.desde) + (q.mas || 0) + q.seg)) blq.add(q.ejes);
  const bloqueada = r => blq.has('todas') || (blq.has('motriz') && r[4] && r[5] === 1) || (blq.has('remolque') && r[5] === 2);
  // volante: apunta a un sitio del carril, por delante de él
  const cx = f.x + Math.cos(f.h) * B.xTra, cy = f.y + Math.sin(f.h) * B.xTra, dx = mando.hacia[0] - cx, dy = mando.hacia[1] - cy, al = giro(Math.atan2(dy, dx) - f.h);
  let quiere = lim(Math.atan(2 * B.bat * Math.sin(al) / Math.max(3, hyp(dx, dy))), -B.deltaMax, B.deltaMax);
  if (blq.size && f.tB == null) f.tB = t;
  if (ag.volante === false && f.tB != null) quiere = f.delta; else if (f.tB != null && t < f.tB + (ag.manos ?? 0)) quiere = f.delta;
  const paso = (ag.rapido ?? 0.55) * h, frena = mando.acc < -0.25; f.freno = frena || blq.size > 0; const gm = B.ru.filter(r => r[4]).length, usaABS = ag.abs !== false;
  if (blq.size && !f.toque) { f.toque = true; f.w += 0.05 * (ag.lado ?? 1) * (blq.has('motriz') || !R ? 1 : 0); if (R && blq.has('remolque')) f.wr += 0.03 * (ag.lado ?? 1); }      // ninguna frenada es del todo recta: un pelo de giro para empezar
  const pisado = B.ru.map((r, i) => { const o = r[5] === 2 ? f.hr : f.h, c = Math.cos(o), s = Math.sin(o); return pisa(D, f.x + c * r[0] - s * r[1], f.y + s * r[0] + c * r[1], t); });
  f.des.fill(0); let aceite = false;
  for (let q = 0; q < n; q++) {
    if (f.quieto && mando.acc <= 0.05) break; f.quieto = false;
    f.delta += lim(quiere - f.delta, -paso, paso);
    let Fx = 0, Fy = 0, M1 = 0, M2 = 0; const c1 = Math.cos(f.h), s1 = Math.sin(f.h), c2 = Math.cos(f.hr), s2 = Math.sin(f.hr);
    B.ru.forEach((r, i) => {
      const at = r[5] === 2, c = at ? c2 : c1, s = at ? s2 : s1, w = at ? f.wr : f.w, rx = c * r[0] - s * r[1], ry = s * r[0] + c * r[1], vx = f.vx - w * ry, vy = f.vy + w * rx, v = hyp(vx, vy);
      const N = r[2] * G, p = pisado[i]; if (p) { f.pel[i] = Math.max(f.pel[i], p.tipo === 'sepiolita' ? 0.15 : 1); aceite = true; } else f.pel[i] *= Math.exp(-v * h / PELICULA);
      const mu = p ? Math.min(mu0, p.mu) : mu0 + (Math.min(mu0, AGARRES.aceite) - mu0) * 0.85 * f.pel[i]; let fx, fy;      // agarre bajo esta rueda
      if (bloqueada(r) || (frena && !usaABS && -mando.acc > mu * G)) { const z = 0.88 * mu * N * Math.tanh(v / 0.25) / Math.max(v, 1e-6); fx = -vx * z; fy = -vy * z; f.blo[i] = v > 0.1 ? 1 : 0; f.des[i] = Math.max(f.des[i], v); }
      else {
        const o = (at ? f.hr : f.h) + (r[3] ? f.delta : 0), co = Math.cos(o), so = Math.sin(o), ul = vx * co + vy * so, uw = -vx * so + vy * co, tope = mu * N; f.blo[i] = 0;
        let L = frena ? mando.acc * B.M * r[2] / B.M * Math.tanh(ul / 0.15) : r[4] ? mando.acc * B.M / gm : 0;
        const resb = Math.abs(L) > tope * 0.92; L = lim(L, -0.92 * tope, 0.92 * tope);
        const qw = B.C * N * uw / (Math.abs(ul) + 1), mx = Math.sqrt(Math.max(0, tope * tope - L * L)), sat = Math.abs(qw) > mx, W = -lim(qw, -mx, mx) * (sat ? 0.94 : 1);
        fx = L * co - W * so; fy = L * so + W * co; if (sat || (resb && p)) f.des[i] = Math.max(f.des[i], sat ? Math.abs(uw) : 0.12 * v);
      }
      Fx += fx; Fy += fy; if (at) M2 += rx * fy - ry * fx; else M1 += rx * fy - ry * fx;
    });
    if (R) {
      const d = giro(f.h - f.hr), top = TOPE_TIJERA * Math.PI / 180, ex = Math.abs(d) - top; let K = 0;
      if (ex > -0.22) { const z = lim((ex + 0.22) / 0.22, 0, 1.4), k0 = 2.2e6 * Math.max(0, ex), b = 9e4 * z * z; K = -Math.sign(d) * k0 - b * (f.w - f.wr); }      // la cabina se apoya en la caja: cada vez más duro, sin rebotar
      K -= 2500 * Math.tanh((f.w - f.wr) / 0.05); M1 += K; M2 -= K;      // roce de la quinta rueda
      const p = B.m1 * B.c1, z = B.m2 * B.c2, n1 = [-s1, c1], n2 = [-s2, c2];
      const qx = Fx + p * f.w ** 2 * c1 - z * f.wr ** 2 * c2 - p * M1 / B.J1 * n1[0] + z * M2 / B.J2 * n2[0], qy = Fy + p * f.w ** 2 * s1 - z * f.wr ** 2 * s2 - p * M1 / B.J1 * n1[1] + z * M2 / B.J2 * n2[1];
      const A = p * p / B.J1, E = z * z / B.J2, a11 = B.M - A * n1[0] ** 2 - E * n2[0] ** 2, a22 = B.M - A * n1[1] ** 2 - E * n2[1] ** 2, a12 = -A * n1[0] * n1[1] - E * n2[0] * n2[1], det = a11 * a22 - a12 * a12;
      const Ax = (qx * a22 - qy * a12) / det, Ay = (qy * a11 - qx * a12) / det;
      f.w += (M1 - p * (n1[0] * Ax + n1[1] * Ay)) / B.J1 * h; f.wr += (M2 + z * (n2[0] * Ax + n2[1] * Ay)) / B.J2 * h; f.vx += Ax * h; f.vy += Ay * h; f.hr += f.wr * h;
    } else { f.vx += Fx / B.m1 * h; f.vy += Fy / B.m1 * h; f.w += M1 / B.J1 * h; }
    f.x += f.vx * h; f.y += f.vy * h; f.h += f.w * h;
    const mot = B.ru.findIndex(r => (R ? r[4] : 1) && r[5] === 1); f.rod += f.blo[mot] ? 0 : Math.max(0, f.vx * c1 + f.vy * s1) * h;
    if (hyp(f.vx, f.vy) < 0.09 && Math.abs(f.w) < 0.03 && Math.abs(f.wr) < 0.03 && mando.acc <= 0.05) { f.quieto = true; f.vx = f.vy = f.w = f.wr = 0; }
  }
  if (R) f.ang = giro(f.h - f.hr) * 180 / Math.PI; const v = velDe(f); f.v = f.quieto ? 0 : hyp(v[0], v[1]); return { aceite };
}
// ¿toca ya alguna rueda de este vehículo una mancha? (e: { x, y, h })
export function tocaDerrame(D, a, e, t) {
  if (!D || (!D.manchas.length && !D.gotas.length)) return false; const c = Math.cos(e.h), s = Math.sin(e.h), W = a.T.W / 2 - 0.12;
  for (const l of [a.T.L * 0.36, 0]) for (const w of [W, -W]) if (pisa(D, e.x + c * l - s * w, e.y + s * l + c * w, t)) return true; return false;
}

// ---------- en carretera (tramos.js) ----------
const SIN = ['moto', 'ciclista', 'patinete', 'ciclomotor', 'jinete'];      // de dos ruedas: su caída la lleva tras_golpe.js (saleVia y pierde: 'caida')
// se llama con cada actor antes de moverlo. Devuelve true si lo ha movido esta cuenta. x: { g, D, t, k, DT, objetivo, evento, una, pasos }
export function pasoDerrape(a, x) {
  const { g, D, t, k, DT, evento, una } = x; if (a.d.agarre === false || a.libre) return false; const pasado = c => { const [id, s] = c.split(':'), o = x.porId(id); return o && o.ocurrido[s]; };
  if (!a.fis && a.d.pliegue != null && a.T.rem) { empieza(a, k, { x: a.px, y: a.py, h: a.ph, v: 0, w: 0, hr: a.ph - a.d.pliegue * Math.PI / 180, s: a.sig }); a.fis.quieto = true; a.derPlan = a.der; apunta(a, k); }      // ya está cruzado desde el principio
  if (!a.fis) {
    if (a.T.rem) {      // rumbo del remolque mientras rueda normal, para empezar desde ahí (la misma cuenta que preparaRemolque)
      const q = a.T.rem, hx = a.px - Math.cos(a.ph) * q.eng, hy = a.py - Math.sin(a.ph) * q.eng; a.hrK ??= a.ph; if (a.hx != null) { const d = hyp(hx - a.hx, hy - a.hy), an = a.hrK; if (d > 1e-6) a.hrK += d / q.eje * Math.sin(giro(Math.atan2(hy - a.hy, hx - a.hx) - a.hrK)); a.wrK = (a.hrK - an) / DT; } a.hx = hx; a.hy = hy;
    }
    const blq = ((a.d.agarre || {}).bloquea || []).some(q => pasado(q.desde) != null && t >= pasado(q.desde) + (q.mas || 0));
    if (a.atras || a.sale || SIN.includes(a.d.tipo) || !(blq || (a.v > 0.5 && tocaDerrame(D, a, { x: a.px, y: a.py, h: a.ph }, t)))) return false;
    empieza(a, k, { x: a.px, y: a.py, h: a.ph, v: a.v, w: k > 0 ? giro(a.PH[k] - a.PH[k - 1]) / DT : 0, hr: a.hrK, wr: a.wrK, s: a.sig }); a.derPlan = a.der; apunta(a, k);
  }
  const f = a.fis, v0 = a.v, x0 = a.px, y0 = a.py;
  // el sitio que quiere: su carril, con el cambio de carril que lleve a medias
  if (a.q < 1) { a.q = Math.min(1, a.q + Math.min(DT / a.durLat, 0.5 * Math.abs(a.v) * DT / Math.max(1e-6, 1.5 * Math.abs(a.r0)))); if (a.q >= 1) { a.maniobra = false; if (a.movs.length) a.movs.at(-1).k1 ??= k + 1; if (a.apaga) { a.int = null; a.apaga = false; } } }
  const S = z => { z = lim(z, 0, 1); return z * z * (3 - 2 * z); }, mira = Math.max(a.T.rem ? 9 : 6, a.v * 0.85), uM = a.u + a.dir * (mira + (a.T.rem ? a.T.rem.eng - f.B.xTra : -f.B.xTra)), dM = (a.derFijo != null ? a.derFijo : g.der(a.carril, uM, a.dir)) + a.orilla + a.r0 * (1 - S(a.q));
  const r = anda(a, D, { acc: a.acc, hacia: g.xy(uM, -a.dir * dM), pasado }, g.mu, t, DT);
  const c = centroDe(f), u = g.uDe(c[0], c[1]), E = g.eje(u), der0 = a.der; a.px = c[0]; a.py = c[1]; a.ph = giro(f.h); a.u = u; a.der = -a.dir * (-(c[0] - E[0]) * Math.sin(E[2]) + (c[1] - E[1]) * Math.cos(E[2]));
  const mov = hyp(a.px - x0, a.py - y0); a.sig += Math.max(mov, 0); a.v = f.v; a.a = (a.v - v0) / DT; a.vlat = -a.dir * (a.der - der0) / DT;
  if (a.T.rem) {      // lo que ocupa a lo largo y a lo ancho cambia al plegarse: los de detrás tienen que verlo
    const q = [[c[0], c[1], f.h, a.T.L, a.T.W], [...remDe(f), a.T.rem.L, a.T.rem.W]], U = [], L = []; for (const [px, py, h, l, w] of q) for (const i of [1, -1]) for (const j of [1, -1]) { const dx = px + Math.cos(h) * i * l / 2 - Math.sin(h) * j * w / 2 - c[0], dy = py + Math.sin(h) * i * l / 2 + Math.cos(h) * j * w / 2 - c[1]; U.push((dx * Math.cos(E[2]) + dy * Math.sin(E[2])) * a.dir); L.push(Math.abs(-dx * Math.sin(E[2]) + dy * Math.cos(E[2]))); }
    a.Lr = -Math.min(...U); a.Lf = Math.max(...U); a.W2 = Math.max(...L);
    una(t, a, 'pliega', Math.abs(f.ang) > 12 && f.tB != null); una(t, a, 'tijera', Math.abs(f.ang) > 50);
    const X = f.x - Math.cos(f.hr) * (a.T.rem.L - a.T.rem.del), Y = f.y - Math.sin(f.hr) * (a.T.rem.L - a.T.rem.del), eC = g.eje(g.uDe(X, Y)), cola = -a.dir * (-(X - eC[0]) * Math.sin(eC[2]) + (Y - eC[1]) * Math.cos(eC[2]));
    una(t, a, 'coletazo', f.tB != null && Math.abs(cola - a.der) > 1.3); a.derCola = cola;
  }
  una(t, a, 'frenazo', v0 > 2 && (a.acc < -4.5 || (f.blo.some(b => b) && a.acc < -1)));
  una(t, a, 'pisaAceite', r.aceite); una(t, a, 'patina', Math.max(...f.des) > 0.35 && r.aceite);
  una(t, a, 'recupera', !!a.ev.pisaAceite && !r.aceite && Math.max(...f.pel) < 0.25 && Math.max(...f.des) < 0.2 && a.v > 1);
  const bd = g.pavDer(a.u, a.dir), bi = g.auto ? -g.lat0 : g.pavDer(a.u, -a.dir); una(t, a, 'fueraDelCarril', Math.abs(a.der - dM) > 1.3 && a.q >= 1, { lado: a.der > dM ? 'der' : 'izq' }); una(t, a, 'fueraDeVia', a.der > bd || a.der < -bi);
  una(t, a, 'exceso', a.v * 3.6 > g.vmax * 1.03 + 1, { kmh: Math.round(a.v * 3.6) }); if (a.v > 0.5) a.movido = true; una(t, a, 'para', a.movido && a.v < 0.05 && a.acc <= 0);
  una(t, a, 'fuera', a.u * a.dir > g.vista + 25); if (Math.abs(a.u) > g.L - 20) a.fin = true; return true;
}

// ---------- en glorietas y cruces (sim.js): se rehace el recorrido de quien pisa la mancha, cuando la escena ya está calculada ----------
export function derrapaDespues(sim, esc, variante, { DT, pos }) {
  const D = creaDerrame(sim.g, esc, variante); if (!D) return sim; sim.derrame = D; const nT = sim.nT, ev = (t, tipo, a, x) => sim.eventos.push({ t, tipo, id: a.d.id, ...x });
  for (let k = 0; k < nT; k++) {
    const t = k * DT;
    for (const a of sim.actores) {
      if (a.fis && a.choque >= 0 && t >= a.choque) { apunta(a, k); continue; } if (!a.S || (a.choque >= 0 && t >= a.choque) || a.fijo) continue; const p = pos(a.ru, a.S[k]), pasado = c => { const [id, s] = c.split(':'), e = sim.eventos.find(e => e.id === id && e.tipo === s); return e && e.t <= t ? e.t : undefined; };
      if (a.d.gotea) { const q = pos(a.ru, a.S[Math.max(0, k - 1)]); gotea(D, a, { x: p[0], y: p[1], h: p[2], u: 0, mov: hyp(p[0] - q[0], p[1] - q[1]) }, t, DT, pasado); }
      if (a.d.agarre === false || a.T.rem || SIN.includes(a.d.tipo) || /^peaton/.test(a.d.tipo)) continue;
      if (!a.fis) { if (a.V[k] > 0.5 && k < nT - 1 && tocaDerrame(D, a, { x: p[0], y: p[1], h: p[2] }, t)) { const q = pos(a.ru, a.S[k + 1]); empieza(a, k, { x: p[0], y: p[1], h: p[2], v: a.V[k], w: giro(q[2] - p[2]) / DT, s: a.S[k] }); a.ev2 = {}; a.pr = a.S[k]; } else continue; }
      const f = a.fis; apunta(a, k); if (k === nT - 1) continue;
      // por dónde va del recorrido y a qué velocidad iría ahí
      const c = centroDe(f); let m = 1e9, sm = a.pr; for (let s = a.pr - 0.5; s < a.pr + 3; s += 0.1) { const q = pos(a.ru, s), d = hyp(q[0] - c[0], q[1] - c[1]); if (d < m) { m = d; sm = s; } } a.pr = Math.max(a.pr, sm);
      let j = 0; while (j < nT - 1 && a.S[j] < a.pr) j++; const vP = a.S[nT - 1] < a.pr ? f.v ?? a.V[k] : a.V[j], v0 = f.v ?? a.V[k], H = pos(a.ru, a.pr + Math.max(4.5, v0 * 0.7) - f.B.xTra);
      const des = a.d.agarre && a.d.agarre.frena && a.ev2.patina ? -a.d.agarre.frena : 0, r = anda(a, D, { acc: des || lim((vP - v0) / 0.5, -3, 1.6), hacia: H, pasado }, esc.mojado ? 0.45 : 0.75, t, DT), una = (n, si, x) => { if (si && !a.ev2[n]) { a.ev2[n] = 1; ev(t, n, a, x); } };
      una('pisaAceite', r.aceite); una('patina', Math.max(...f.des) > 0.35 && r.aceite); una('fueraDelCarril', m > 1.3); una('recupera', !!a.ev2.pisaAceite && !r.aceite && Math.max(...f.pel) < 0.25 && Math.max(...f.des) < 0.2 && f.v > 1); una('para', f.v < 0.05);
      f.S2 ??= a.S.slice(); f.V2 ??= a.V.slice(); f.A2 ??= a.AC.slice(); f.V2[k + 1] = f.v; f.A2[k + 1] = (f.v - v0) / DT; f.S2[k + 1] = Math.max(f.S2[k], a.pr);
    }
  }
  for (const a of sim.actores) if (a.fis && a.fis.S2) { a.S = a.fis.S2; a.V = a.fis.V2; a.AC = a.fis.A2; }
  sim.eventos.sort((x, y) => x.t - y.t); return sim;
}

// ---------- para estado() de sim.js: el sitio exacto en el segundo t ----------
export function estadoSuelto(a, t, DT) {
  const f = a.fis; if (!f || t < f.k0 * DT) return null; const n = f.X.length, k = lim(Math.floor(t / DT), 0, n - 2), q = lim(t / DT - k, 0, 1), m = L => L[k] + (L[k + 1] - L[k]) * q, x = m(f.X), y = m(f.Y), h = m(f.H);
  let rem = null; if (f.HR) { const R = f.B.rem, hr = m(f.HR), hx = x - Math.cos(h) * R.eng, hy = y - Math.sin(h) * R.eng, c = R.L / 2 - R.del; rem = [hx - Math.cos(hr) * c, hy - Math.sin(hr) * c, hr]; }
  return { x, y, h, rem, rod: m(f.ROD), volante: m(f.VOL), rumbo: rem ? rem[2] : undefined, freno: !!f.FR[k] };
}

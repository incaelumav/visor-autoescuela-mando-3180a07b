// sim.js — motor de escenas de la línea autoescuela. Sin three.js: sirve igual en el navegador y en Node.
// Plano: x al este, y al norte, en metros. Ángulos en radianes, positivos en sentido contrario a las agujas del reloj.
// Las escenas de glorieta (esc.glorieta) se resuelven aquí; las de cruce (esc.cruce), en cruces.js. geomDe() y simula() valen para las dos.
import { geomCruce, simulaCruce, creaRutaTraza, ordenesDe, velOrden, paraOrden, frenoDe } from './cruces.js?v=878f00c0b1';
import { geomTramo, simulaTramo } from './tramos.js?v=878f00c0b1';
import { apuntaPilar } from './pilar.js?v=878f00c0b1';
import { conCorte } from './corte_suelo.js?v=878f00c0b1';
import { medidasPartida, preparaInterior, miraInterior } from './glorietas_especiales.js?v=878f00c0b1';      // glorieta partida, turboglorieta y líneas de dentro del anillo
import { derrapaDespues, estadoSuelto } from './derrapes_sim.js?v=878f00c0b1';
import { TIPOS_EXTRA, VISION_EXTRA } from './tipos_extra.js?v=878f00c0b1';
import { TIPOS_REMOLQUES, creaVisionRemolques } from './tipos_remolques.js?v=878f00c0b1';
import { TIPOS_ESPECIALES, creaVisionEspeciales } from './tipos_especiales.js?v=878f00c0b1';
export const DT = 0.05;
// Segundos que el intermitente va encendido antes de empezar a moverse. El art. 109.1 del Reglamento General de Circulación pide «antelación suficiente»,
// sin dar una cifra: tres segundos es criterio nuestro (PENDIENTE DE REVISAR POR UN PROFESOR DE AUTOESCUELA).
export const AVISO = 3;
// Adelanta el encendido de los intermitentes de un recorrido (ru.mans: maniobras, de sIni a sFin, hacia «lado») para que lleven puestos AVISO segundos cuando
// empieza el movimiento. S: por dónde va en cada instante. No se pisa con la señal de la maniobra de antes.
export function avisaConTiempo(ru, S) {
  for (const m of ru.mans || []) {
    const q = m.i; if (!q || m.fija) continue;
    let k = S.findIndex(s => s >= m.a); if (k < 0) continue;
    const s = S[Math.max(0, k - Math.round(AVISO / DT))] - 0.01, antes = ru.ints.filter(x => x !== q && x.lado !== q.lado && x.b <= q.a + 0.01).reduce((x, y) => Math.max(x, y.b), -1e9);
    q.a = Math.max(Math.min(q.a, s), antes + 0.5, m.desde ?? -1e9);
  }
}
const TAU = Math.PI * 2, RAD = Math.PI / 180;
export const wrap = a => { a = (a + Math.PI) % TAU; if (a < 0) a += TAU; return a - Math.PI; };
const sstep = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
const hyp = Math.hypot;

// Medidas de los vehículos (largo, ancho). "alto": tapa la vista a los demás.
export const TIPOS = {
  turismo: { L: 4.3, W: 1.8, alto: false, nombre: 'Turismo' },
  furgo: { L: 5.4, W: 2.0, alto: true, nombre: 'Furgoneta' },
  bus: { L: 12, W: 2.55, alto: true, nombre: 'Autobús' },
  // tractora + semirremolque: eng = enganche por detrás del centro de la tractora; eje = del enganche al eje del remolque;
  // del = del frente del remolque al enganche.
  camion: { L: 6.0, W: 2.5, alto: true, nombre: 'Camión articulado', rem: { L: 13.6, W: 2.55, eng: 1.5, eje: 7.7, del: 1.6 } },
};
Object.assign(TIPOS, TIPOS_EXTRA, TIPOS_REMOLQUES, TIPOS_ESPECIALES);

// Una versión puede cambiar algo del sitio (la señal, el semáforo…): variante.cambia = { cruce | glorieta | senales | … } sustituye esos campos de la escena.
const cambiadas = new WeakMap();
export function conCambio(esc, v) { if (!esc || !v || !v.cambia || esc.cambiada === v) return esc; let e = cambiadas.get(v); if (!e || e.base !== esc) cambiadas.set(v, e = { ...esc, ...v.cambia, base: esc, cambiada: v }); return e; }

// ---------- Glorieta ----------
export function geom(c) {
  const N = c.carriles, w = c.w || 4, R0 = c.R0 || 12;
  // cebra: { brazo, r: metros del centro, ancho }: paso de peatones en un brazo (lo pinta piezas_luces.js). La glorieta no trata a quien va a pie: la
  // escena dice quién espera. altura: para que quien cruza suba al bordillo y a la isleta (solo en estas glorietas).
  if (c.cebra) {
    const q = c.cebra, med = c.med || 1.5, borde = med + w * Math.max(c.ent || Math.min(2, N), c.sal || Math.min(2, N)) + 0.5, cs = Math.cos(q.brazo * Math.PI / 2), sn = Math.sin(q.brazo * Math.PI / 2), Z = { brazo: q.brazo, r: q.r, ancho: q.ancho ?? 4, borde };
    const altura = (x, y) => { const a = x * cs + y * sn, b = Math.abs(-x * sn + y * cs); return Math.abs(a - Z.r) > Z.ancho / 2 + 1 ? 0 : 0.15 * Math.max(0, Math.min(1, Math.max((b - borde) / 0.25, (med - 0.2 - b) / 0.25))); };
    return { ...geom({ ...c, cebra: null }), cebra: Z, altura };
  }
  return {
    tipo: 'glorieta', N, w, R0, Rout: R0 + N * w, med: c.med || 1.5, brazos: 4,
    nEnt: c.ent || Math.min(2, N), nSal: c.sal || Math.min(2, N), L0: 10, largo: c.largo || 60,
    r: k => R0 + w * (k + 0.5), ...(c.partida ? { partida: medidasPartida(c) } : {}), ...(c.turbo ? { turbo: true } : {}), ...(c.ramal != null ? { ramal: c.ramal } : {}), ...(c.sinSenales ? { sinSenales: true } : {}),      // sinSenales: sin R-1, sin P-4 y sin ceda el paso pintado
  };
}

// Geometría de una escena, sea del tipo que sea. Siempre trae tipo ('glorieta' | 'cruce'), Rout y R0 (radios de la zona de interés).
export function geomDe(esc) { return esc.via ? geomTramo(esc.via) : conCorte(esc.cruce ? geomCruce(esc.cruce) : geom(esc.glorieta), esc.cruce || esc.glorieta); }
// Dos escenas con la misma clave comparten suelo (no hace falta volver a crearlo al pasar de una a otra).
export function claveSuelo(esc) { return esc.via ? 'via:' + JSON.stringify(esc.via) : esc.cruce ? 'cruce:' + JSON.stringify(esc.cruce) : 'glorieta:' + JSON.stringify(esc.glorieta); }

function bez(p0, p1, p2, p3, n, out) {
  for (let i = 1; i <= n; i++) {
    const t = i / n, u = 1 - t;
    out.push([u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0],
      u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1]]);
  }
}

// d: { entra: brazo 0..3 (0 este, 1 norte, 2 oeste, 3 sur), cEnt: carril de la entrada (0 = el de la izquierda),
//      anillo: carril del anillo (0 = interior), cambios: [{en: grados recorridos, a: carril, dur: grados, cede}],
//      salidas: cuántas bocas más allá sale (4 = vuelta entera), cSal: carril de la salida, int: false = sin intermitentes }
export function creaRuta(g, d) {
  const fi = d.entra * Math.PI / 2, u = [Math.cos(fi), Math.sin(fi)], n = [-u[1], u[0]];
  const dE = g.med + g.w * ((d.cEnt ?? g.nEnt - 1) + 0.5);
  const kIni = d.anillo ?? g.N - 1;
  const cambios = (d.cambios || []).map(c => ({ ...c, en: (c.dur ? c.en : c.en - 10) * RAD, dur: (c.dur ?? 50) * RAD }));
  const kEn = tau => { let k = kIni; for (const c of cambios) k += (c.a - k) * sstep((tau - c.en) / c.dur); return k; };
  // hacia dónde va el coche en ese punto del anillo, también si está a medio cambiar de carril
  const tang = (tau, f0) => { const e = 0.01, a = g.r(kEn(tau - e)), b = g.r(kEn(tau + e)), x = b * Math.cos(f0 + tau + e) - a * Math.cos(f0 + tau - e), y = b * Math.sin(f0 + tau + e) - a * Math.sin(f0 + tau - e), m = hyp(x, y); return [x / m, y / m]; };
  const delta = d.salidas * Math.PI / 2;
  const fo = fi + delta, uo = [Math.cos(fo), Math.sin(fo)], no = [-uo[1], uo[0]];
  const dS = g.med + g.w * ((d.cSal ?? g.nSal - 1) + 0.5);
  let aIn = Math.asin(Math.min(0.92, (dE + 6) / g.r(kIni)));
  let aOut = Math.asin(Math.min(0.92, (dS + 6) / g.r(kEn(delta))));
  if (delta - aIn - aOut < 0.08) { const f = (delta - 0.08) / (aIn + aOut); aIn *= f; aOut *= f; }
  const pts = [];
  const P0 = [u[0] * (g.Rout + g.L0) + n[0] * dE, u[1] * (g.Rout + g.L0) + n[1] * dE];
  const largo = d.desde ?? g.largo;
  pts.push([P0[0] + u[0] * largo, P0[1] + u[1] * largo], P0);
  const th0 = fi + aIn, r0 = g.r(kEn(aIn));
  const P3 = [r0 * Math.cos(th0), r0 * Math.sin(th0)], t3 = tang(aIn, fi);
  let dd = hyp(P3[0] - P0[0], P3[1] - P0[1]);
  bez(P0, [P0[0] - u[0] * dd * 0.25, P0[1] - u[1] * dd * 0.25], [P3[0] - t3[0] * dd * 0.45, P3[1] - t3[1] * dd * 0.45], P3, 24, pts);
  const iAn0 = pts.length - 1, taus = [[iAn0, aIn]];
  let tau = aIn;
  for (;;) {
    const r = g.r(kEn(tau)); tau += 0.4 / r;
    if (tau >= delta - aOut) break;
    const r2 = g.r(kEn(tau)), th = fi + tau;
    pts.push([r2 * Math.cos(th), r2 * Math.sin(th)]); taus.push([pts.length - 1, tau]);
  }
  const tauF = delta - aOut, rF = g.r(kEn(tauF)), thF = fi + tauF;
  const Q0 = [rF * Math.cos(thF), rF * Math.sin(thF)], tF = tang(tauF, fi);
  pts.push(Q0); const iAn1 = pts.length - 1; taus.push([iAn1, tauF]);
  const Q3 = [uo[0] * (g.Rout + g.L0) - no[0] * dS, uo[1] * (g.Rout + g.L0) - no[1] * dS];
  dd = hyp(Q3[0] - Q0[0], Q3[1] - Q0[1]);
  bez(Q0, [Q0[0] + tF[0] * dd * 0.45, Q0[1] + tF[1] * dd * 0.45], [Q3[0] - uo[0] * dd * 0.25, Q3[1] - uo[1] * dd * 0.25], Q3, 24, pts);
  const largoS = d.hasta ?? g.largo;
  pts.push([Q3[0] + uo[0] * largoS, Q3[1] + uo[1] * largoS]);
  // longitudes acumuladas y remuestreo uniforme
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + hyp(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const len = cum[cum.length - 1], ds = 0.25, nS = Math.floor(len / ds) + 1;
  const X = new Float32Array(nS), Y = new Float32Array(nS), H = new Float32Array(nS);
  for (let i = 0, j = 0; i < nS; i++) {
    const s = i * ds; while (j < cum.length - 2 && cum[j + 1] < s) j++;
    const f = (s - cum[j]) / Math.max(1e-9, cum[j + 1] - cum[j]);
    X[i] = pts[j][0] + (pts[j + 1][0] - pts[j][0]) * f; Y[i] = pts[j][1] + (pts[j + 1][1] - pts[j][1]) * f;
  }
  for (let i = 0; i < nS; i++) { const a = Math.max(0, i - 1), b = Math.min(nS - 1, i + 1); H[i] = Math.atan2(Y[b] - Y[a], X[b] - X[a]); }
  const sAn0 = cum[iAn0], sAn1 = cum[iAn1];
  let sCeda = sAn0, sFuera = len;
  for (let i = 0; i < nS; i++) if (hyp(X[i], Y[i]) <= g.Rout + 0.3) { sCeda = i * ds; break; }
  for (let i = Math.ceil(sAn1 / ds); i < nS; i++) if (hyp(X[i], Y[i]) >= g.Rout + 0.3) { sFuera = i * ds; break; }
  const sDeTau = t => {
    if (t <= aIn) return sAn0 - (aIn - t) * r0;
    for (let i = 1; i < taus.length; i++) if (taus[i][1] >= t) {
      const a = taus[i - 1], b = taus[i], f = (t - a[1]) / Math.max(1e-9, b[1] - a[1]);
      return cum[a[0]] + (cum[b[0]] - cum[a[0]]) * f;
    }
    return sAn1;
  };
  // cambios de carril e intermitentes
  const ints = [], cams = [], mans = []; let kPrev = kIni;
  for (const c of cambios) {
    if (c.sigue) { kPrev = c.a; continue; }      // no cambia de carril: es el suyo, que se abre en espiral (turboglorieta)
    const lado = c.a > kPrev ? 'der' : 'izq', sIni = sDeTau(c.en), sFin = sDeTau(c.en + c.dur);
    cams.push({ sIni, sFin, lado, cede: c.cede !== false, a: c.a });
    if (d.int !== false && d.intCambios !== false) ints.push({ a: sIni - 10, b: sFin + 1, lado });
    mans.push({ a: sIni, b: sFin, lado, tipo: 'carril', i: d.int !== false && d.intCambios !== false ? ints.at(-1) : null });
    kPrev = c.a;
  }
  if (d.int !== false && d.intSalida !== false) {
    const tPrev = delta - Math.PI / 2;
    ints.push({ a: tPrev < aIn ? sCeda - 20 : sDeTau(tPrev + 0.12), b: sFuera + 6, lado: 'der' });
  }
  mans.push({ a: sAn1, b: sFuera + 6, lado: 'der', tipo: 'salida', i: d.int !== false && d.intSalida !== false ? ints.at(-1) : null, fija: true });      // (fija: se avisa al dejar atrás la salida anterior, no antes)
  if (d.intFalso) ints.push({ a: sDeTau(d.intFalso[0] * RAD), b: sDeTau(d.intFalso[1] * RAD), lado: 'der' });
  const ruta = { X, Y, H, ds, len, nS, sCeda, sAn0, sAn1, sFuera, ints, mans, cams, angJoin: fi + Math.min(aIn, Math.asin(Math.min(0.92, (dE + 3) / g.r(kIni)))), fi, def: d, sDeTau, HR: null };
  return ruta;
}

export function pos(ru, s) {
  if (s <= 0) return [ru.X[0] + Math.cos(ru.H[0]) * s, ru.Y[0] + Math.sin(ru.H[0]) * s, ru.H[0]];
  const m = ru.nS - 1;
  if (s >= m * ru.ds) { const e = s - m * ru.ds; return [ru.X[m] + Math.cos(ru.H[m]) * e, ru.Y[m] + Math.sin(ru.H[m]) * e, ru.H[m]]; }
  const i = Math.floor(s / ru.ds), f = s / ru.ds - i;
  return [ru.X[i] + (ru.X[i + 1] - ru.X[i]) * f, ru.Y[i] + (ru.Y[i + 1] - ru.Y[i]) * f, ru.H[i] + wrap(ru.H[i + 1] - ru.H[i]) * f];
}

// Rumbo del remolque en cada punto del recorrido (solo depende de por dónde ha pasado la tractora).
export function preparaRemolque(ru, rem) {
  const HR = new Float32Array(ru.nS); let hr = ru.H[0];
  let px = ru.X[0] - Math.cos(ru.H[0]) * rem.eng, py = ru.Y[0] - Math.sin(ru.H[0]) * rem.eng;
  for (let i = 0; i < ru.nS; i++) {
    const hx = ru.X[i] - Math.cos(ru.H[i]) * rem.eng, hy = ru.Y[i] - Math.sin(ru.H[i]) * rem.eng;
    const d = hyp(hx - px, hy - py);
    if (d > 1e-6) hr += (d / rem.eje) * Math.sin(wrap(Math.atan2(hy - py, hx - px) - hr));
    HR[i] = hr; px = hx; py = hy;
  }
  ru.HR = HR;
  if (rem.rem) preparaSegundo(ru, rem);
}
// Dos remolques seguidos (rem.rem: tren de carretera, conjunto euro-modular). El segundo cuelga del primero con la misma cuenta: eng, del centro del primero al
// enganche del segundo. Se guarda en ru.HR2; donde hay un solo remolque no cambia nada.
export const rems = rem => (rem ? [rem, ...rems(rem.rem)] : []);
export const largoRem = T => rems(T.rem).reduce((x, r) => x + r.L, 0);
function preparaSegundo(ru, rem) {
  const r2 = rem.rem, H2 = new Float32Array(ru.nS), c = rem.L / 2 - rem.del + r2.eng; let hr = ru.HR[0], px, py;
  for (let i = 0; i < ru.nS; i++) {
    const x = ru.X[i] - Math.cos(ru.H[i]) * rem.eng - Math.cos(ru.HR[i]) * c, y = ru.Y[i] - Math.sin(ru.H[i]) * rem.eng - Math.sin(ru.HR[i]) * c; if (!i) { px = x; py = y; }
    const d = hyp(x - px, y - py); if (d > 1e-6) hr += (d / r2.eje) * Math.sin(wrap(Math.atan2(y - py, x - px) - hr)); H2[i] = hr; px = x; py = y;
  }
  ru.HR2 = H2;
}
export function remolque(ru, rem, s, p) {
  if (!ru.HR) preparaRemolque(ru, rem);      // las maniobras libres (cruces.js) no lo traen preparado
  const i = Math.max(0, Math.min(ru.nS - 2, Math.floor(s / ru.ds))), f = Math.max(0, Math.min(1, s / ru.ds - i));
  const hr = ru.HR[i] + wrap(ru.HR[i + 1] - ru.HR[i]) * f;
  const hx = p[0] - Math.cos(p[2]) * rem.eng, hy = p[1] - Math.sin(p[2]) * rem.eng, c = rem.L / 2 - rem.del;
  const r = [hx - Math.cos(hr) * c, hy - Math.sin(hr) * c, hr];
  if (rem.rem && ru.HR2) { const q = rem.rem, h2 = ru.HR2[i] + wrap(ru.HR2[i + 1] - ru.HR2[i]) * f, k = q.L / 2 - q.del; r.rem = [r[0] - Math.cos(hr) * q.eng - Math.cos(h2) * k, r[1] - Math.sin(hr) * q.eng - Math.sin(h2) * k, h2]; }      // el segundo va colgado del primero
  return r;
}

// ---------- Rectángulos y choques ----------
export function esquinas(x, y, h, L, W) {
  const c = Math.cos(h), s = Math.sin(h), a = L / 2, b = W / 2;
  return [[x + c * a - s * b, y + s * a + c * b], [x + c * a + s * b, y + s * a - c * b], [x - c * a + s * b, y - s * a - c * b], [x - c * a - s * b, y - s * a + c * b]];
}
export function solapan(A, B) {
  for (const P of [A, B]) for (let i = 0; i < 4; i++) {
    const ax = P[(i + 1) % 4][0] - P[i][0], ay = P[(i + 1) % 4][1] - P[i][1];
    let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9;
    for (const q of A) { const v = q[0] * -ay + q[1] * ax; a0 = Math.min(a0, v); a1 = Math.max(a1, v); }
    for (const q of B) { const v = q[0] * -ay + q[1] * ax; b0 = Math.min(b0, v); b1 = Math.max(b1, v); }
    if (a1 < b0 || b1 < a0) return false;
  }
  return true;
}
// medidas de la pieza q de un vehículo j de la simulación: la que tira, su remolque o el segundo remolque
export const medDe = (j, q) => (q === j.p ? j.T : q === j.rem ? j.T.rem : j.T.rem.rem);
// rectángulos de un vehículo en un estado [{x,y,h,L,W}]
export function rects(tipo, e) {
  const T = TIPOS[tipo], r = [{ x: e.x, y: e.y, h: e.h, L: T.L, W: T.W }];
  if (T.rem && e.rem) r.push({ x: e.rem[0], y: e.rem[1], h: e.rem[2], L: T.rem.L, W: T.rem.W });
  if (T.rem && T.rem.rem && e.rem && e.rem.rem) r.push({ x: e.rem.rem[0], y: e.rem.rem[1], h: e.rem.rem[2], L: T.rem.rem.L, W: T.rem.rem.W });
  return r;
}
function segRect(ax, ay, bx, by, R) { // ¿el segmento corta el rectángulo?
  const c = Math.cos(-R.h), s = Math.sin(-R.h);
  const x0 = (ax - R.x) * c - (ay - R.y) * s, y0 = (ax - R.x) * s + (ay - R.y) * c;
  const x1 = (bx - R.x) * c - (by - R.y) * s, y1 = (bx - R.x) * s + (by - R.y) * c;
  let t0 = 0, t1 = 1; const dx = x1 - x0, dy = y1 - y0, hx = R.L / 2, hy = R.W / 2;
  for (const [p, q] of [[-dx, x0 + hx], [dx, hx - x0], [-dy, y0 + hy], [dy, hy - y0]]) {
    if (Math.abs(p) < 1e-9) { if (q < 0) return false; } else { const r = q / p; if (p < 0) { if (r > t1) return false; if (r > t0) t0 = r; } else { if (r < t0) return false; if (r < t1) t1 = r; } }
  }
  return t0 < t1;
}

// ---------- Límite de cada calle ----------
// Reglamento General de Circulación, art. 50.1: en ciudad, 20 km/h en plataforma única, 30 con un carril por sentido y 50 con dos o más; una señal puede cambiarlo
// (50.2 y 50.3). esc.limite: número, o uno por brazo, cuando lo dice una señal; esc.plataforma: true = plataforma única. sentido: 'llega' | 'sale' (en las glorietas
// puede haber más carriles de entrada que de salida). Una calle con la fila de la derecha señalizada para aparcar cuenta como de un carril: es lo que queda para circular.
// Una calle de sentido único usa las dos mitades: tiene el doble de carriles hacia ese lado.
// Fuera de ciudad (la misma regla que esUrbana de ciudad.js, que aquí no se puede cargar porque lleva three.js) devuelve 90.
export function limiteCalle(esc, g, q, sentido = 'llega') {
  const L = Array.isArray(esc.limite) ? esc.limite[q] : esc.limite; if (L) return L;
  const c = esc.cruce, act = (esc.variantes || []).flatMap(v => v.actores || []);
  const campo = typeof esc.urbana === 'boolean' ? !esc.urbana : c ? !!(c.tierra && c.tierra.length) || act.some(a => !/ambulancia|policia|bomberos/.test(a.tipo) && [a.v0, ...Object.values(a.vel || {})].some(v => v > 50)) : act.some(a => a.tipo === 'camion');
  if (campo) return 90;
  if (esc.plataforma) return 20;
  const aparca = (esc.marcas || []).some(m => (m.tipo === 'linea' || m.tipo === 'bateria') && m.brazo % 2 === q % 2);
  const n = c ? g.n[q] * (g.unico[q] ? 2 : 1) - (aparca ? 1 : 0) : sentido === 'sale' ? g.nSal : g.nEnt;
  return n >= 2 ? 50 : 30;
}
const LLEGA = 40;      // a cuánto se llega y se sale en el campo, si la escena no dice otra cosa
// Velocidades de quien no las trae puestas: el límite de la calle por la que llega y de la calle por la que sale.
export function velCalle(esc, g, ru) {
  const E = limiteCalle(esc, g, ru.entra >= 0 ? ru.entra : ru.sale >= 0 ? ru.sale : 0, 'llega'), S = limiteCalle(esc, g, ru.sale >= 0 ? ru.sale : ru.entra >= 0 ? ru.entra : 0, 'sale');
  return { llega: E > 50 ? LLEGA : E, cruza: Math.min(35, E, S), sale: S > 50 ? LLEGA : S };
}

// ---------- Simulación ----------
export function simula(esc, variante, desf = {}) {
  esc = conCambio(esc, variante);
  const s = simulaSin(esc, variante, desf); if (!esc.via && (esc.derrame || variante.derrame || variante.actores.some(a => a.gotea))) derrapaDespues(s, esc, variante, { DT, pos });      // aceite en una glorieta o en un cruce
  for (const a of s.actores) for (const v of a.d.avisos || []) s.eventos.push({ t: v.t + (desf[a.d.id] || 0), tipo: v.suceso, id: a.d.id });      // avisos: [{ t, suceso }]: algo que se ve y el motor no cuenta (sale un balón, sube una puerta), para que tenga su texto
  if (s.actores.some(a => a.d.avisos)) s.eventos.sort((x, y) => x.t - y.t);
  return esc.pilar ? apuntaPilar(s, esc.pilar) : s;
}      // esc.pilar: [quién mira, a quién le tapa el pilar] (pilar.js)
function simulaSin(esc, variante, desf) {
  if (esc.via) return simulaTramo(esc, variante, desf);
  if (esc.cruce) return simulaCruce(esc, variante, desf);
  const g = conCorte(geom(esc.glorieta), esc.glorieta), FMAX = frenoDe(esc) ?? 6.5, b = Math.min(2.0, FMAX * 0.6), LEJOS = FMAX < 6.5 ? 130 : 40, VE = FMAX < 3 ? 80 : 45, nT = Math.round((esc.dur || 60) / DT) + 1;
  const A = variante.actores.map(d => {
    const T = TIPOS[d.tipo], ru = d.ruta.traza ? creaRutaTraza(g, d.ruta, d.tipo) : creaRuta(g, d.ruta);      // (traza: recorrido dibujado a mano, ver cruces.js)
    if (T.rem) preparaRemolque(ru, T.rem);
    const qE = d.ruta.traza ? ru.entra : d.ruta.entra, vC = velCalle(esc, g, { entra: qE, sale: d.ruta.traza ? ru.sale : (qE + d.ruta.salidas) % 4 }), vel = { llega: vC.llega, anillo: 25, sale: vC.sale, ...(d.vel || {}) };
    const vL = vel.llega / 3.6, vA = vel.anillo / 3.6, vS = vel.sale / 3.6;
    let s0 = d.s0 ?? 0; if (d.ang0 != null) s0 = ru.sDeTau(d.ang0 * RAD);
    const v0 = ru.traza && !ru.llega ? 0 : (d.v0 != null ? d.v0 / 3.6 : (s0 > ru.sCeda - 5 ? vA : vL));
    s0 -= v0 * ((d.t0 || 0) + (desf[d.id] || 0));
    return { d, T, ru, vL, vA, vS, s: s0, v: v0, a: 0, choque: -1, fin: false, espera: false, p: pos(ru, s0), orden: ordenesDe(ru, d),
      S: new Float32Array(nT), V: new Float32Array(nT), AC: new Float32Array(nT), ev: {} };
  });
  // Un vehículo largo y rígido (autobús) saca las esquinas de su carril al girar: quien espera en el ceda se para un poco más atrás.
  const largo = a => !a.T.rem && a.T.L > 8;
  for (const a of A) a.sStop = a.ru.sCeda - a.T.L / 2 - (A.some(j => j !== a && largo(j)) ? 1.4 : 0.4);
  const conInt = A.filter(a => a.d.interior); if (conInt.length) preparaInterior(A, { pos, g });      // interior: ceda o semáforo en otra línea que no es la de entrada (glorietas_especiales.js)
  const eventos = [];
  const evento = (t, tipo, a, extra) => { eventos.push({ t, tipo, id: a.d.id, ...extra }); };
  const vlim = (a, s) => {
    const r = a.ru, o = a.orden.vel.length ? velOrden(a, s) : -1; if (o >= 0) return o;
    if (r.vk) return Math.min(r.vk(s), r.maniobra ? a.vL : s < r.sCeda || s > r.sAn1 ? 99 : a.vA, s < r.sCeda - 25 ? a.vL : 99, a.vL);
    if (s < r.sCeda - 25) return a.vL;
    if (s < r.sCeda) return a.vA + (a.vL - a.vA) * (r.sCeda - s) / 25;
    if (s < r.sAn1) return a.vA;
    return a.vA + (a.vS - a.vA) * Math.min(1, (s - r.sAn1) / 20);
  };
  const local = (a, x, y) => { const c = Math.cos(a.p[2]) * (a.atras ? -1 : 1), s = Math.sin(a.p[2]) * (a.atras ? -1 : 1), dx = x - a.p[0], dy = y - a.p[1]; return [dx * c + dy * s, -dx * s + dy * c]; };
  const amenaza = i => {
    const sSt = i.sStop, eta = Math.min(5, Math.max(0, sSt - i.s) / Math.max(i.v, 3));
    for (const j of A) {
      if (j === i || j.fin) continue;
      const rj = hyp(j.p[0], j.p[1]); if (rj > g.Rout + 0.5) continue;
      if (j.d.atraviesa) continue;      // va por el centro (glorieta partida, tranvía): no gira por el anillo. De ese se ocupa «interior»
      if (j.ru.fi === i.ru.fi && j.s < j.ru.sCeda + 25 && j.s > i.s) continue; // va delante de mí por mi misma entrada
      if (i.d.ignoraInterior && rj < g.Rout - g.w) continue;
      const gap = wrap(i.ru.angJoin - Math.atan2(j.p[1], j.p[0]));
      if (gap * rj < -6) continue; // ya ha pasado por delante de mi boca
      const dist = gap * rj, rem = j.ru.sAn1 - j.s;
      const avisa = j.ru.ints.some(q => q.lado === 'der' && j.s >= q.a && j.s <= q.b && q.b > j.ru.sAn1);
      if (rem < dist - 1 && (avisa || i.d.seFia)) continue; // sale antes de llegar a mí y lo está avisando
      const tl = dist / Math.max(j.v, 2);
      if (tl < eta + (i.d.hueco ?? 3.5)) return true;
    }
    return false;
  };
  const alLado = (i, lado) => {
    for (const j of A) {
      if (j === i || j.fin) continue;
      for (const q of [j.p, j.rem, j.rem?.rem]) {
        if (!q) continue;
        const [fx, fy] = local(i, q[0], q[1]), L = medDe(j, q).L / 2 + i.T.L / 2;
        const lat = lado === 'der' ? -fy : fy;
        if (lat > 1.2 && lat < 6.5 && fx > -L - 3 - Math.max(0, j.v - i.v) * 2.5 && fx < L + 2.5) return j;
      }
    }
    return null;
  };
  // Con un autobús de por medio: ¿se tocarían en los próximos segundos si cada uno sigue por su recorrido? Devuelve los metros que
  // le faltan a "a" hasta el roce, o -1. frena: quién va frenando ('a', 'j' o ninguno).
  const cajas = (a, s, mL, mW) => {
    const p = pos(a.ru, s), r = [esquinas(p[0], p[1], p[2], a.T.L + mL, a.T.W + mW)];
    if (a.T.rem) { const q = remolque(a.ru, a.T.rem, s, p); r.push(esquinas(q[0], q[1], q[2], a.T.rem.L + mL, a.T.rem.W + mW)); if (q.rem) r.push(esquinas(...q.rem, a.T.rem.rem.L + mL, a.T.rem.rem.W + mW)); }
    return r;
  };
  const avanza = (a, t, frena) => { if (!frena) return Math.max(a.v, 3) * t; const tp = Math.min(t, a.v / 3); return a.v * tp - 1.5 * tp * tp; };
  const roce = (a, j, frena, mL = 0.7, mW = 0.4) => {
    for (let t = 0; t <= 3.6; t += 0.3) {
      const da = avanza(a, t, frena === 'a'), dj = avanza(j, t, frena === 'j');
      const ca = cajas(a, a.s + da, mL, mW), cj = cajas(j, j.s + dj, 0, 0);
      for (const p of ca) for (const q of cj) if (solapan(p, q)) return da;
    }
    return -1;
  };
  const enZona = a => !a.fin && a.s > a.ru.sCeda - 25 && a.s < a.ru.sFuera + 12;
  // ¿Le toca a "a" dejar pasar a "j"? Cede el que aún no ha entrado; dentro, el que va detrás (y a la par, el que no es autobús).
  const leToca = (a, j) => {
    const fa = a.s < a.sStop + 0.3, fj = j.s < j.sStop + 0.3;
    if (fa !== fj) return fa;
    if (a.ru.fi === j.ru.fi && (a.s < a.ru.sAn0 || j.s < j.ru.sAn0)) return a.s - j.s + (a.T.L - j.T.L) / 2 < 0;
    const dif = wrap(Math.atan2(a.p[1], a.p[0]) - Math.atan2(j.p[1], j.p[0])) * g.Rout;
    return dif < (largo(a) === largo(j) ? 0 : largo(j) ? 6 : -6);
  };
  const dejaSitio = a => {
    let m = -1;
    for (const j of A) {
      if (j === a || j.d.atraviesa || !(largo(a) || largo(j)) || !enZona(j) || hyp(a.p[0] - j.p[0], a.p[1] - j.p[1]) > 35) continue;
      if (a.ru.fi === j.ru.fi && a.s > j.s && a.s < a.ru.sCeda && a.d.ruta.cEnt === j.d.ruta.cEnt) continue; // viene detrás de mí por mi carril
      const cedo = leToca(a, j), d = cedo ? roce(a, j) : roce(a, j, '', 0.2, 0.1); if (d < 0) continue; // el que pasa primero apura más: si no, se paran los dos
      if (cedo ? roce(a, j, 'a') >= 0 && roce(j, a, 'a', 0.2, 0.1) < 0 : roce(j, a, 'a', 0.2, 0.1) < 0) continue; // que frene el otro, que sí lo evita
      if (m < 0 || d < m) m = d;
    }
    return m;
  };
  for (let k = 0; k < nT; k++) {
    const t = k * DT;
    for (const a of A) { a.p = pos(a.ru, a.s); a.rem = a.T.rem ? remolque(a.ru, a.T.rem, a.s, a.p) : null; }
    // choques
    for (let i = 0; i < A.length; i++) for (let j = i + 1; j < A.length; j++) {
      const a = A[i], c = A[j]; if (!a.d.bajo !== !c.d.bajo) continue;      // uno va por el túnel y el otro por encima
      if (a.fin || c.fin || (a.choque >= 0 && c.choque >= 0)) continue;
      const ra = rects(a.d.tipo, { x: a.p[0], y: a.p[1], h: a.p[2], rem: a.rem }), rc = rects(c.d.tipo, { x: c.p[0], y: c.p[1], h: c.p[2], rem: c.rem });
      let toca = false;
      for (const p of ra) for (const q of rc) if (solapan(esquinas(p.x, p.y, p.h, p.L, p.W), esquinas(q.x, q.y, q.h, q.L, q.W))) toca = true;
      if (toca) {
        eventos.push({ t, tipo: 'choque', id: a.d.id, con: c.d.id, x: (a.p[0] + c.p[0]) / 2, y: (a.p[1] + c.p[1]) / 2 });
        for (const q of [a, c]) if (q.choque < 0) { q.choque = t; q.v = 0; }
      }
    }
    for (const a of A) {
      a.S[k] = a.s; a.V[k] = a.atras ? -a.v : a.v; a.AC[k] = a.a;
      if (a.choque >= 0) { a.v = 0; a.a = 0; continue; }
      const r = a.ru, d = a.d;
      let vd = 99;
      for (let q = 0; q <= LEJOS; q += 2) vd = Math.min(vd, Math.sqrt(vlim(a, a.s + q) ** 2 + 2 * b * q));
      const vTraza = vd; let dStop = 1e9;
      const para = (sp) => { if (a.s <= sp + 0.3) { dStop = Math.min(dStop, sp - a.s); vd = Math.min(vd, Math.sqrt(2 * Math.min(1.5, b) * Math.max(0, sp - a.s)) + 0.3); } };
      // ceda el paso
      const sStop = a.sStop;
      a.espera = false;
      let cediendo = false, cedeCarril = false;
      if (d.cede !== false && a.s <= sStop + 0.3 && a.s > sStop - VE && (a.cediendo || (d.frenaTarde ? sStop - a.s >= a.v * a.v / 13 && sStop - a.s <= a.v * a.v / 10.4 + 0.6 : sStop - a.s >= a.v * a.v / 7)) && amenaza(a)) { a.espera = true; cediendo = true; para(sStop); }
      a.cediendo = cediendo;
      // paradas marcadas en la escena
      let marcada = false;
      for (const pe of (d.paraEn || [])) { const sp = pe.ang != null ? r.sDeTau(pe.ang * RAD) : pe.s; if (t < pe.hasta && !(t < pe.desde) && a.s <= sp + 0.3) { para(sp); marcada = true; } }
      if (paraOrden(a, t, para)) marcada = true;
      if (a.interior && miraInterior(a, t, para, (n, x) => { if (!a.ev[n]) { a.ev[n] = 1; evento(t, n, a, x); } }, A)) { a.espera = true; }
      a.atras = !!r.enAtras && r.enAtras(a.s + 0.05) && !(a.orden.para.find(o => !o.hecha && Math.abs(o.s - a.s) < 0.3));
      // cambios de carril cediendo
      for (const c of r.cams) if (c.cede && a.s < c.sIni + 1 && a.s > c.sIni - 16) {
        const j = alLado(a, c.lado);
        if (j) { vd = Math.min(vd, Math.max(1.2, j.v - 2.5, a.v - 1.5)); para(c.sIni); a.espera = true; cedeCarril = true; }
      }
      // no comerse al de delante (mira los bordes del otro vehículo, no solo su centro)
      if (d.atento !== false) for (const j of A) {
        if (j === a || j.fin) continue;
        for (const q of [j.p, j.rem, j.rem?.rem]) {
          if (!q) continue;
          const Lj = medDe(j, q).L, Wj = medDe(j, q).W, c = Math.cos(q[2]), sn = Math.sin(q[2]);
          let minF = 1e9;
          for (const ux of [-1, -0.5, 0, 0.5, 1]) for (const uy of [-1, 0, 1]) {
            const [fx, fy] = local(a, q[0] + c * ux * Lj / 2 - sn * uy * Wj / 2, q[1] + sn * ux * Lj / 2 + c * uy * Wj / 2);
            if (fx > 0 && Math.abs(fy) < a.T.W / 2 + 0.35) minF = Math.min(minF, fx);
          }
          if (minF > 1e8) continue;
          const hueco = minF - a.T.L / 2, dh = Math.abs(wrap(q[2] - a.p[2]));
          if (dh > 0.45 && hueco > 3) continue;
          if (hueco < 8 + a.v * 1.8) vd = Math.min(vd, hueco < 1 ? 0 : Math.max(0, j.v * Math.cos(dh)) + (hueco - 3) * 0.5);
        }
      }
      if (d.atento !== false) for (const j of A) {
        if (j === a || j.fin || !j.T.alto) continue;
        for (const q of [j.p, j.rem, j.rem?.rem]) {
          if (!q) continue;
          const Lj = medDe(j, q).L / 2 + 0.4, Wj = medDe(j, q).W / 2 + a.T.W / 2 + (j.T.rem ? 2.2 : 0.3), c = Math.cos(q[2]), sn = Math.sin(q[2]);
          for (let m = a.T.L / 2 + 0.5; m < 20; m += 1.5) {
            const P = pos(r, a.s + m), dx = P[0] - q[0], dy = P[1] - q[1];
            if (Math.abs(dx * c + dy * sn) < Lj && Math.abs(-dx * sn + dy * c) < Wj) {
              const hueco = m - a.T.L / 2; vd = Math.min(vd, hueco < 1.5 ? 0 : Math.max(0, j.v * Math.cos(wrap(q[2] - a.p[2]))) + (hueco - 3) * 0.5); break;
            }
          }
        }
      }
      // no ponerse a la par de un autobús ni meterse en lo que va a barrer al girar
      if (d.atento !== false && enZona(a)) { const m = dejaSitio(a); if (m >= 0) vd = Math.min(vd, Math.sqrt(2 * 1.5 * Math.max(0, m - 1.5))); }
      a.a = Math.max(-FMAX, Math.min(Math.min(2.0, FMAX * 0.8), (vd - a.v) / 0.7));
      if (dStop < 1e8) { // frenada progresiva hasta el punto de parada
        if (dStop < 0.15) a.a = -Math.min(3, FMAX, a.v / DT);
        else { const nec = a.v * a.v / (2 * dStop); if (nec > 1.0) a.a = Math.max(-FMAX, Math.min(a.a, -nec)); }
      }
      if (d.pedales) a.a = d.pedales(t, a.v, a.a, vTraza);      // lo conduce una persona (conduce.js): el recorrido es el suyo; el gas y el freno, de quien conduce
      if (d.din) a.a = Math.max(-FMAX * d.din.fr, Math.min(d.din.ac, a.a));      // el vehículo de otro permiso frena y acelera a su manera (permisos.js)
      const s1 = a.s; a.v = Math.max(0, a.v + a.a * DT); a.s += a.v * DT;
      // sucesos
      const una = (n, cond, ex) => { if (cond && !a.ev[n]) { a.ev[n] = 1; evento(t, n, a, ex); } };
      una('cede', cediendo);
      una('seCuela', d.cede === false && !d.atraviesa && s1 < sStop && a.s >= sStop);
      una('cedeCarril', cedeCarril);
      una('para', (a.espera || marcada) && a.v < 0.15);
      una('entra', s1 < r.sCeda && a.s >= r.sCeda);
      r.cams.forEach((c, n) => una('cambia' + n, s1 < c.sIni && a.s >= c.sIni, { lado: c.lado }));
      una('sale', s1 < r.sAn1 && a.s >= r.sAn1);
      una('fuera', s1 < r.sFuera && a.s >= r.sFuera);
      una('atras', !!a.atras && a.v > 0.1);
      if (a.a < -4.5 && a.v > 2 && !a.ev.frenazo) { a.ev.frenazo = 1; evento(t, 'frenazo', a); }
      if (a.s > r.len + 15) a.fin = true;
    }
  }
  for (const a of A) avisaConTiempo(a.ru, a.S);
  // duración útil
  let dur = 0;
  for (const a of A) {
    let tf = (nT - 1) * DT;
    if (a.choque >= 0) tf = a.choque + 5;
    else if (a.ru.queda) { for (let k = 0; k < nT; k++) if (a.S[k] >= a.ru.len - 0.5) { tf = k * DT + 2.5; break; } }
    else for (let k = 0; k < nT; k++) if (a.S[k] > a.ru.sFuera + 25) { tf = k * DT; break; }
    dur = Math.max(dur, tf);
  }
  const ch = eventos.find(e => e.tipo === 'choque'); if (ch) dur = Math.min(dur, ch.t + 5);
  dur = Math.min(dur, (nT - 1) * DT);
  eventos.sort((x, y) => x.t - y.t);
  return { g, actores: A, eventos, dur, nT };
}

// Alumbrado que pide la escena para un actor (si no pide nada, null: el visor pone el que toca con cada ambiente).
//   faros: 'no' | 'posicion' | 'cruce' | 'largas', o una lista que cambia con los sucesos: ['largas', ['A:cortas', 'cruce'], ['A:largas', 'largas']].
//   motorApagado: 'A:apaga' (desde ese suceso, parado y sin pisar el freno: se le apagan las luces de freno).
//   sinLuces: true equivale a faros: 'no'.   v16: true | 'A:baliza' (desde ese suceso, luz de avería ámbar en el techo).
const FAROS = { no: {}, posicion: { pos: true }, cruce: { pos: true, cruce: true }, largas: { pos: true, carretera: true }, cruceTras: { pos: true, cruce: true, nieblaTras: true }, cruceNiebla: { pos: true, cruce: true, nieblaDel: true, nieblaTras: true } };
const yaPaso = (sim, clave, t) => { const e = sim.eventos.find(e => e.id + ':' + e.tipo === clave); return !!e && t >= e.t; };
function farosDe(sim, d, t) {
  const F = d.faros || (d.sinLuces ? 'no' : null); if (!F) return null;
  if (typeof F === 'string') return FAROS[F];
  let q = F[0]; for (const [clave, x] of F.slice(1)) if (yaPaso(sim, clave, t)) q = x;
  return FAROS[q];
}

// Movimiento de cabeza del conductor: cabeza: [{ t, x, y, dur }] = desde el segundo t lleva los ojos x metros hacia delante y y hacia la izquierda de su sitio
// (dur: lo que tarda, 0,5 s). Sirve para mirar por el otro lado del pilar. → [x, y] o null si no lo pide la escena.
function cabezaDe(L, t) {
  if (!L) return null; let x = 0, y = 0;
  for (const q of L) { if (t < q.t) break; const f = sstep((t - q.t) / (q.dur ?? 0.5)); x += ((q.x || 0) - x) * f; y += ((q.y || 0) - y) * f; }
  return Math.abs(x) + Math.abs(y) < 1e-4 ? null : [x, y];
}

// Estado de un actor en el instante t (interpolado). luces y v16: ver farosDe. cab: ver cabezaDe.
const altoRuta = (a, k, f, v) => { const m = Math.max(0, k - 4), n = Math.min(a.Z.length - 1, k + 5), d = a.SG[n] - a.SG[m], z = a.Z[k] + (a.Z[k + 1] - a.Z[k]) * f; return { z, cz: d > 0.05 ? Math.atan((a.Z[n] - a.Z[m]) / d) * (v < 0 ? -1 : 1) : a.cz0 ?? 0 }; };      // va por un paso «ruta» con altura (un puente): a qué altura y cuánto levanta el morro
export function estado(sim, a, t) {
  if (a.vive) return a.vive(t);      // en «Conducir aquí» nada está grabado: lo dice la calle viva (mundo_libre.js)
  const k = Math.max(0, Math.min(sim.nT - 2, Math.floor(t / DT))), f = Math.max(0, Math.min(1, t / DT - k));
  const s = a.S[k] + (a.S[k + 1] - a.S[k]) * f, v = a.V[k] + (a.V[k + 1] - a.V[k]) * f, ac = a.AC[k];
  const p = pos(a.ru, s), chocado = a.choque >= 0 && t >= a.choque;
  let inter = null;
  for (const q of a.ru.ints) if (s >= q.a && s <= q.b) inter = q.lado;
  if (a.d.avisaReloj && a.I && inter !== 'emerg') inter = [null, 'izq', 'der', 'emerg'][a.I[k]];      // avisaReloj: sale o se queda parado en el mismo sitio: manda el segundo, no el sitio (las de emergencia siguen puestas)
  if (a.d.arranca && !yaPaso(sim, a.d.arranca, t)) inter = null;      // aparcado y sin nadie: tampoco avisa
  if (chocado || (a.d.emerg && (a.d.emerg === true || t >= a.d.emerg))) inter = 'emerg';      // emerg: true = lleva puestas las luces de emergencia (un número: desde ese segundo)
  // aparcado, averiado o sin nadie dentro (sinConductor): nadie pisa el freno, así que no lleva encendida su luz
  const solo = !!(a.fijo || a.inmovil || a.d.sinConductor || (a.d.parado && /^(aparca|arcen)$/.test(a.d.carril)) || (a.d.motorApagado && yaPaso(sim, a.d.motorApagado, t)) || (a.d.arranca && !yaPaso(sim, a.d.arranca, t)));      // arranca: 'A:monta', aparcado y sin nadie hasta ese suceso (sus faros, con «faros: ['no', ['A:monta', 'cruce']]»)
  const suelto = a.fis ? estadoSuelto(a, t, DT) : null;      // patinando: el sitio exacto, las ruedas y el volante los da derrapes_sim.js
  if (suelto) return { ...suelto, s, v, a: ac, freno: !chocado && !solo && (suelto.freno || Math.abs(v) < 0.2), atras: false, inter, chocado, luces: farosDe(sim, a.d, t), cab: cabezaDe(a.d.cabeza, t), sin: a.d.sinEspejo || null, v16: !!a.d.v16 && (a.d.v16 === true || yaPaso(sim, a.d.v16, t)) };
  return { ...(a.Z ? altoRuta(a, k, f, v) : null), x: p[0], y: p[1], h: p[2], s, v, a: ac, freno: !chocado && !solo && (ac < -0.6 || Math.abs(v) < 0.2), atras: v < -0.05, inter, chocado,
    luces: farosDe(sim, a.d, t), cab: cabezaDe(a.d.cabeza, t), sin: a.d.sinEspejo || null, v16: !!a.d.v16 && (a.d.v16 === true || yaPaso(sim, a.d.v16, t)),
    rem: a.T.rem ? remolque(a.ru, a.T.rem, s, p) : null };
}

// ---------- Lo que ve el conductor ----------
// Coordenadas del propio vehículo: x hacia delante, y hacia la izquierda, origen en su centro.
// Son zonas orientativas (no medidas de un modelo concreto).
export const VISION = {
  turismo: { ojo: [0.15, 0.37], alto: 1.18, perif: 100, pilares: [{ c: 30, w: 8 }, { c: -55, w: 5 }],
    espejos: [{ n: 'izq', pos: [0.75, 0.98], alto: 1.0, dir: 169, semi: 10 }, { n: 'int', pos: [0.45, 0], alto: 1.3, dir: 180, semi: 11, min: 2.4 }, { n: 'der', pos: [0.75, -0.98], alto: 1.0, dir: -167, semi: 12 }],
    cerca: [[2.15, 3.1, -0.9, 0.9]] },
  furgo: { ojo: [1.3, 0.45], alto: 1.55, perif: 100, pilares: [{ c: 32, w: 9 }, { c: -52, w: 6 }],
    espejos: [{ n: 'izq', pos: [1.9, 1.12], alto: 1.4, dir: 170, semi: 10 }, { n: 'der', pos: [1.9, -1.12], alto: 1.4, dir: -168, semi: 12 }],
    cerca: [[2.7, 4.0, -1.0, 1.0], [0.6, 2.7, -2.6, -1.0]] },
  camion: { ojo: [2.2, 0.62], alto: 2.55, perif: 100, pilares: [{ c: 38, w: 9 }, { c: -67, w: 6 }],
    espejos: [{ n: 'izq', pos: [2.85, 1.45], alto: 2.4, dir: 169, semi: 13 }, { n: 'der', pos: [2.85, -1.45], alto: 2.4, dir: -168, semi: 14 }],
    cerca: [[3.0, 5.2, -1.6, 1.6], [0.3, 3.6, -4.2, -1.25], [1.5, 3.3, 1.25, 2.0]] },
  bus: { ojo: [5.0, 0.7], alto: 2.0, perif: 100, pilares: [{ c: 40, w: 8 }, { c: -66, w: 6 }],
    espejos: [{ n: 'izq', pos: [6.25, 1.45], alto: 2.2, dir: 170, semi: 12 }, { n: 'der', pos: [6.25, -1.45], alto: 2.2, dir: -169, semi: 13 }],
    cerca: [[6.0, 7.8, -1.5, 1.5], [3.0, 6.0, -3.6, -1.28]] },
};
Object.assign(VISION, VISION_EXTRA); Object.assign(VISION, creaVisionRemolques(VISION)); Object.assign(VISION, creaVisionEspeciales(VISION));      // peatón, ciclista, moto, patinete, jinete, tractor, ambulancia, policía, oveja y ciervo (tipos_extra.js)
// Con la cabeza movida (cab: [x, y], ver cabezaDe) el pilar sigue en su sitio: se ve en otra dirección y con otro ancho. Pasa a la altura del ojo pegado al costado.
const ulP = { tipo: '', x: 0, y: 0, P: null };
function pilaresCon(tipo, V, cab) {
  if (tipo === ulP.tipo && cab[0] === ulP.x && cab[1] === ulP.y) return ulP.P;      // se pregunta por miles de puntos seguidos con la misma postura
  const lado = TIPOS[tipo].W / 2 * (TIPOS[tipo].alto ? 0.96 : 0.893); ulP.tipo = tipo; ulP.x = cab[0]; ulP.y = cab[1];
  return ulP.P = V.pilares.map(p => {
    const yl = Math.sign(p.c) * lado - V.ojo[1], xl = yl / Math.tan(p.c * RAD), d = hyp(xl, yl), x = xl - cab[0], y = yl - cab[1];
    return { c: Math.atan2(y, x) / RAD, w: 2 * Math.atan(d * Math.tan(p.w * RAD / 2) / hyp(x, y)) / RAD };
  });
}
// Clasifica un punto (coordenadas del vehículo) → { z: 'directo' | 'espejo' | 'ciego', via, desde }. cab: cabeza movida del conductor.
export function clasifica(tipo, px, py, cab, sin) {
  let V = VISION[tipo];
  if (cab) V = { ...V, ojo: [V.ojo[0] + cab[0], V.ojo[1] + cab[1]], pilares: pilaresCon(tipo, V, cab) };
  for (const c of V.cerca) if (px >= c[0] && px <= c[1] && py >= c[2] && py <= c[3]) return { z: 'ciego', via: 'cerca', desde: V.ojo };
  const be = Math.atan2(py - V.ojo[1], px - V.ojo[0]) / RAD;
  if (Math.abs(be) <= V.perif) {
    for (const p of V.pilares) if (Math.abs(be - p.c) <= p.w / 2) return { z: 'ciego', via: 'pilar', desde: V.ojo };
    return { z: 'directo', via: 'directo', desde: V.ojo };
  }
  for (const e of V.espejos) {
    if (sin && sin.includes(e.n)) continue;      // ese espejo falta (sinEspejo en el actor) o no sirve
    const dx = px - e.pos[0], dy = py - e.pos[1];
    { const d = hyp(dx, dy); if (d < (e.min || 0.5) || d > (e.max || Infinity)) continue; }      // e.max: solo si se ha regulado muy alto o muy bajo
    if (Math.abs(wrap(Math.atan2(dy, dx) - e.dir * RAD)) <= e.semi * RAD) return { z: 'espejo', via: e.n, desde: e.pos };
  }
  return { z: 'ciego', via: 'angulo', desde: V.ojo };
}
// ¿Qué ve el conductor de "obs" de un punto del mundo? tapan: rectángulos de vehículos altos (y su propio remolque).
export function queVe(tipo, eo, x, y, tapan) {
  const c = Math.cos(eo.h), s = Math.sin(eo.h), dx = x - eo.x, dy = y - eo.y;
  const r = clasifica(tipo, dx * c + dy * s, -dx * s + dy * c, eo.cab, eo.sin);
  if (r.z !== 'ciego') {
    const ox = eo.x + r.desde[0] * c - r.desde[1] * s, oy = eo.y + r.desde[0] * s + r.desde[1] * c;
    for (const R of tapan) if (segRect(ox, oy, x, y, R)) return { z: 'tapado', via: R.de };
  }
  return r;
}

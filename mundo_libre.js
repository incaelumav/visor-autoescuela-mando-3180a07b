// mundo_libre.js — la calle viva para «Conducir aquí»: el coche lo lleva una persona y todo lo demás decide sobre la marcha (nada está grabado).
// Sin three.js: se prueba igual en Node (prueba_libre.mjs). Plano y ángulos, como en sim.js (x al este, y al norte, metros, radianes).
//   puedeLibre(esc)                                    ¿esta escena vale para conducir en ella?
//   creaMundo({ esc, casas, nivel, semilla, aparcados }) → { sim, yo, paso(dt, mandos), t, avisos, retrocede(s), empieza(), estadoYo(), … }
// mandos: { gas, freno, atras, giro (-1 izquierda … 1 derecha), corre, fuerte }. Los intermitentes se ponen con ponInter('izq' | 'der' | 'emerg' | null).
// «sim» tiene la forma que espera el visor: cada actor lleva vive(t), que da su estado en ese segundo (también de los últimos segundos, para rebobinar).
// Reglas que se vigilan: stop y ceda (RGC arts. 56 y 145.2.a), semáforo (143), prioridad de la derecha (57), giros a la izquierda (59 y 74), peatones en los pasos (65),
// intermitentes (109 y 110), velocidad (50) y sentido de la calle (152 y 29). PENDIENTE DE REVISAR POR UN PROFESOR DE AUTOESCUELA.
import { TIPOS, pos, esquinas, solapan, limiteCalle, geomDe, wrap } from './sim.js?v=252f47eb68';
import { creaRutaCruce, creaRutaVia, creaRutaPie, creaRutaFija } from './cruces.js?v=252f47eb68';
export const PASO = 1 / 30, MEMORIA = 40;      // cada cuánto se calcula y cuántos segundos se recuerdan
const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]], hyp = Math.hypot, lim = (x, a, b) => Math.max(a, Math.min(b, x)), KMH = 3.6, FUERA = -900;
export const NIVELES = { poco: { coches: 5, gente: 3, hueco: [9, 20] }, normal: { coches: 8, gente: 6, hueco: [5, 13] }, mucho: { coches: 11, gente: 9, hueco: [3.5, 9] } };
export const AVISOS = {
  stop: 'No has hecho el stop', rojo: 'Te has saltado el semáforo', sinInter: 'No has puesto el intermitente', interMal: 'El intermitente iba para el otro lado', contra: 'Vas en dirección contraria', carril: 'Vas por el carril de los que vienen',
  peaton: 'No has dejado pasar al peatón', corta: 'Has hecho frenar fuerte a otro', rapido: 'Vas demasiado deprisa', acera: 'Te has subido a la acera', toque: 'Has tocado algo', choque: 'Has chocado', atropello: 'Has atropellado a una persona', olvida: 'Llevas puesto el intermitente', parado: 'Los de detrás te esperan',
  bienStop: 'Stop bien hecho', bienInter: 'Bien avisado', bienPeaton: 'Bien: has dejado pasar al peatón', bienCede: 'Bien: has esperado tu momento' };
const LEVES = new Set(['olvida', 'parado']), BUENOS = new Set(['bienStop', 'bienInter', 'bienPeaton', 'bienCede']);
const COLORES = [0xd6453a, 0xe9e9ee, 0x22242a, 0x8a8f98, 0x3aa655, 0xc9ccd2, 0x2b3f63, 0xb8b0a0, 0x6a1f24, 0xe0b040];

export function puedeLibre(esc) {
  if (esc && esc.abierto) return true;      // el barrio entero (mundo_abierto.js)
  const c = esc && !esc.via && esc.cruce; if (!c || esc.senal || esc.propio) return false;
  return !(c.propia || c.agente || c.plataforma || c.tierra || c.biciDoble != null || c.rasante || c.pasoBici || c.unico || c.bici || c.avanza) && esc.urbana !== false;
}
const azar = s => () => { s.r = (s.r + 0x6D2B79F5) | 0; let t = Math.imul(s.r ^ (s.r >>> 15), 1 | s.r); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const dentroDe = (P, x, y) => { let d = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > y) !== (P[j][1] > y) && x < (P[j][0] - P[i][0]) * (y - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) d = !d; return d; };

export function creaMundo({ esc, casas = [], nivel = 'normal', semilla = 7, aparcados = [], yo: dYo = {} }) {
  const g = geomDe(esc), LAR = 100, limE = [0, 1, 2, 3].map(q => (!g.hay(q) ? 0 : esc.cruce.soloLlega && esc.cruce.soloLlega.includes(q) && g.n[q] === 1 && !esc.limite ? 30 : limiteCalle(esc, g, q, 'llega')))      /* sentido único de un solo carril: 30 (art. 50.1.b) */, N = NIVELES[nivel] || NIVELES.normal;
  const entrar = q => g.hay(q) && g.unico[q] !== 'sale', salir = q => g.hay(q) && g.unico[q] !== 'llega', Rin = g.Rout + g.L0 + LAR;
  const w = { r: semilla | 0, t: 0, brazo: -1, enCaja: 0, tInter: 0, inter: '', ultInter: '', ultLado: 0, stop: 0, tCarril: 0, tRap: 0, tAcera: 0, tContra: 0, choque: 0, fin: 0, giroIni: 0, sinFalta: 0, cruces: 0, faltas: 0, espera: 0 }, al = azar(w), entre = (a, b) => a + (b - a) * al();

  // ---------- por dónde va el tráfico ----------
  const RU = [], GIRO = { der: 1, recto: 2, izq: 3 };
  for (const q of [0, 1, 2, 3]) if (entrar(q)) for (const gira of ['recto', 'der', 'izq']) {
    const q2 = (q + GIRO[gira]) % 4; if (!salir(q2)) continue;
    const solo = g.unico[q] === 'llega' && g.n[q] === 1, d = { entra: q, gira, desde: LAR, hasta: LAR };
    if (solo) { d.bEnt = 0; if (gira === 'recto') { d.bSal = 0; d.lat = [[1, 0], [-15, g.w / 2]]; d.intLat = false; } else { d.bSal = g.w / 2; if (gira === 'der') d.radio = g.rc + g.w / 2 + 0.6; } }      // calle de un solo carril: por el centro; al salir del cruce se pone a su derecha
    const ru = creaRutaCruce(g, d), n = ru.nS, V = new Float32Array(n), vE = limE[q] / KMH, vS = limiteCalle(esc, g, q2, 'sale') / KMH;
    for (let i = 0; i < n; i++) { const a = Math.max(0, i - 6), b = Math.min(n - 1, i + 6), k = Math.abs(wrap(ru.H[b] - ru.H[a])) / ((b - a) * ru.ds); V[i] = Math.min((i * ru.ds < ru.sCaja0 ? vE : vS) * 0.96, Math.sqrt(2.3 / Math.max(k, 1e-4))); }
    for (let i = n - 2; i >= 0; i--) V[i] = Math.min(V[i], Math.sqrt(V[i + 1] ** 2 + 2 * 1.7 * ru.ds));
    const pasos = []; for (const p of [0, 1, 2, 3]) if (g.paso[p]) { const u = DIRS[p], aC = g.aPaso[p] + 2; for (let i = 1; i < n; i++) { const a0 = ru.X[i - 1] * u[0] + ru.Y[i - 1] * u[1] - aC, a1 = ru.X[i] * u[0] + ru.Y[i] * u[1] - aC, b = -ru.X[i] * u[1] + ru.Y[i] * u[0]; if (a0 * a1 <= 0 && Math.abs(b) < g.hw[p] + 0.5) { pasos.push({ q: p, s: i * ru.ds, b }); break; } } }
    RU.push({ ru, q, q2, gira, V, pasos, i: RU.length, peso: gira === 'recto' ? 1.6 : 1 });
  }
  // dónde se cruzan los caminos: por cada pareja, de qué metro a qué metro de cada uno
  const CF = RU.map(A => RU.map(B => {
    if (A.q === B.q) return null; const a = A.ru, b = B.ru, i0 = Math.floor((a.sLin - 1) / a.ds), i1 = Math.min(a.nS - 1, Math.ceil((a.sCaja1 + 9) / a.ds)), j0 = Math.floor((b.sLin - 1) / b.ds), j1 = Math.min(b.nS - 1, Math.ceil((b.sCaja1 + 9) / b.ds)); let a0 = 1e9, a1 = -1, b0 = 1e9, b1 = -1;
    for (let i = i0; i <= i1; i += 2) for (let j = j0; j <= j1; j += 2) if (hyp(a.X[i] - b.X[j], a.Y[i] - b.Y[j]) < 2.1) { a0 = Math.min(a0, i * a.ds); a1 = Math.max(a1, i * a.ds); b0 = Math.min(b0, j * b.ds); b1 = Math.max(b1, j * b.ds); }
    return a1 < 0 ? null : { a0, a1, b0, b1, junta: A.q2 === B.q2 };
  }));
  const rango = q => (g.senal[q] === 'stop' || g.senal[q] === 'ceda' ? 1 : 0);
  // ¿tiene B preferencia sobre A?
  function manda(B, A) {
    if (g.luces) return A.gira === 'izq' && (A.q + 2) % 4 === B.q && B.gira !== 'izq';
    const ra = rango(A.q), rb = rango(B.q); if (ra !== rb) return ra > rb;
    if ((A.q + 2) % 4 === B.q) return A.gira === 'izq' && B.gira !== 'izq';
    if (A.gira === 'izq' && ra === 0 && g.senal.some(Boolean)) return true;
    return B.q === (A.q + 1) % 4;      // el que viene por la derecha
  }

  // ---------- la gente ----------
  const PI = []; for (const q of [0, 1, 2, 3]) if (g.paso[q]) for (const lado of ['der', 'izq']) PI.push({ ru: creaRutaPie(g, { cruza: q, lado, antes: 22, despues: 26 }), q, lado, sg: lado === 'izq' ? -1 : 1, i: PI.length });
  const bPie = (P, x, y) => -x * DIRS[P.q][1] + y * DIRS[P.q][0];

  // ---------- los actores ----------
  const H = [], A = [];      // H: lo que ha pasado, un apunte por cálculo
  const haz = (d, T, x) => { const a = { d, T, m: {}, S: new Float32Array(2), V: new Float32Array(2), AC: new Float32Array(2), choque: -1, ...x }; A.push(a); return a; };
  const yo = haz({ id: esc.yo || 'A', nombre: 'Tú', tipo: 'turismo', modelo: 'peugeot_308', color: 0x2f6fde, ...dYo }, TIPOS[dYo.tipo || 'turismo'], { ru: RU[0].ru, mio: true });
  const TP = ['turismo', 'turismo', 'turismo', 'furgo', 'turismo', 'moto', 'turismo', 'turismo', 'furgo', 'turismo'].concat('moto').slice(0, N.coches), coches = TP.map((tipo, i) => haz({ id: 'V' + (i + 1), nombre: TIPOS[tipo].nombre, tipo, color: COLORES[i % COLORES.length] }, TIPOS[tipo], { ru: RU[0].ru, auto: true }));
  const gente = Array.from({ length: PI.length ? N.gente : 0 }, (_, i) => haz({ id: 'P' + (i + 1), nombre: 'Peatón', tipo: 'peaton', color: COLORES[(i * 3) % COLORES.length] }, TIPOS.peaton, { ru: PI[0].ru, pie: true }));
  for (const d of aparcados) { const ru = creaRutaFija(g, d.ruta.fijo), a = haz(d, TIPOS[d.tipo], { ru, fijo: true }), p = pos(ru, ru.len / 2); a.m = { x: p[0], y: p[1], h: p[2], v: 0, s: 0 }; a.quieto = { x: p[0], y: p[1], h: p[2], s: 0, v: 0, a: 0, freno: false, atras: false, inter: null, chocado: false, luces: null, cab: null, sin: null, v16: false, rem: null, volante: 0, rod: 0 }; }
  const cuerpos = A.filter(a => !a.pie), moviles = A.filter(a => !a.fijo);

  const caja = (a, m = a.m, mas = 0) => esquinas(m.x, m.y, m.h, a.T.L + mas * 2, a.T.W + mas * 2);
  const colocaRu = a => { const R = RU[a.m.r], p = pos(R.ru, a.m.s); a.m.x = p[0]; a.m.y = p[1]; a.m.h = p[2]; a.ru = R.ru; };
  const libreEn = (x, y, r, menos) => A.every(o => o === menos || o.fijo || hyp(o.m.x - x, o.m.y - y) > r);
  const guarda = a => { Object.assign(a.m, { fuera: 1, x: FUERA, y: FUERA, h: 0, v: 0, a: 0, s: 0, t0: w.t + entre(0.2, 1.5) }); };
  // un coche que se ha ido vuelve a entrar por donde haya sitio y no se vea aparecer
  function entraCoche(a, dentro) {
    const l = RU.map(R => R.peso * (0.3 + al())).map((p, i) => [p, i]).sort((x, y) => y[0] - x[0]);
    for (const [, i] of l) {
      const R = RU[i]; if (!dentro && w.t < (w['e' + R.q] || 0)) continue; const s = dentro ? entre(4, R.ru.sLin - 14) : 2, p = pos(R.ru, s); if (!libreEn(p[0], p[1], dentro ? 13 : 16, a)) continue;
      if (!dentro && hyp(yo.m.x - p[0], yo.m.y - p[1]) < 45) continue; if (dentro && hyp(yo.m.x - p[0], yo.m.y - p[1]) < 16) continue;
      a.m = { r: i, s, v: Math.min(R.V[Math.round(s / R.ru.ds)], R.V[0]) * 0.9, a: 0, rod: 0, hecho: 0, tEsp: 0, reac: 0, tarda: entre(0.45, 0.85), bravo: entre(0.85, 1.08), tras: 0, roto: 0, vol: 0, pita: 0, x: 0, y: 0, h: 0 }; colocaRu(a); if (!dentro) w['e' + R.q] = w.t + entre(...N.hueco); return true;
    }
    return false;
  }
  function entraPeaton(a, dentro) {
    const l = PI.map((P, i) => [al(), i]).sort((x, y) => y[0] - x[0]);
    for (const [, i] of l) {
      const P = PI[i], s = dentro ? entre(0, P.ru.sLin - 1) : 0, p = pos(P.ru, s); if (!libreEn(p[0], p[1], 1.4, a) || (!dentro && hyp(yo.m.x - p[0], yo.m.y - p[1]) < 18)) continue;
      a.m = { p: i, s, v: 1.3, a: 0, anda: entre(1.15, 1.6), fase: 0, mira: 0, conf: al() < 0.55 ? 1 : 0, prisa: 0, roto: 0, x: p[0], y: p[1], h: p[2], rod: 0 }; a.ru = P.ru; return true;
    }
    return false;
  }

  // ---------- el sitio: calzada, acera o pared ----------
  const cajas = casas.map(P => ({ P, x0: Math.min(...P.map(q => q[0])), x1: Math.max(...P.map(q => q[0])), y0: Math.min(...P.map(q => q[1])), y1: Math.max(...P.map(q => q[1])) }));
  const enCasa = (x, y) => cajas.some(c => x > c.x0 && x < c.x1 && y > c.y0 && y < c.y1 && dentroDe(c.P, x, y));
  const sobre = (x, y) => { for (const q of [0, 1, 2, 3]) if (g.hay(q)) { const u = DIRS[q], a = x * u[0] + y * u[1], b = Math.abs(-x * u[1] + y * u[0]); if (a >= 0 && b < g.hw[q] + 0.25) return 0; } for (const [i, j] of [[0, 1], [1, 2], [2, 3], [3, 0]]) if (g.hay(i) && g.hay(j)) { const u = DIRS[i], v = DIRS[j], a = x * u[0] + y * u[1], b = x * v[0] + y * v[1], R = g.rc; if (a > 0 && b > 0 && a < g.caja[i] + R && b < g.caja[j] + R && hyp(a - g.caja[i] - R, b - g.caja[j] - R) > R) return 0; } return 1; };      // 0 calzada, 1 fuera
  const fuera = (x, y) => { let m = 1e9; for (const q of [0, 1, 2, 3]) if (g.hay(q)) { const u = DIRS[q], a = x * u[0] + y * u[1], b = Math.abs(-x * u[1] + y * u[0]) - g.hw[q]; if (a >= 0) m = Math.min(m, Math.max(0, b)); } return m; };
  const muro = casas.length ? (x, y) => enCasa(x, y) || fuera(x, y) > 22 : (x, y) => fuera(x, y) > 3.4;
  // en qué brazo está (y si va hacia el cruce o se aleja)
  const brazoDe = (x, y, h) => { for (const q of [0, 1, 2, 3]) if (g.hay(q)) { const u = DIRS[q], a = x * u[0] + y * u[1], b = -x * u[1] + y * u[0]; if (a > g.caja[q] && Math.abs(b) < g.hw[q] + 3) return { q, a, b, hacia: -(Math.cos(h) * u[0] + Math.sin(h) * u[1]) }; } return null; };

  // ---------- lo que se avisa ----------
  const avisos = [], ult = {}; const avisa = (k, x) => { if (ult[k] != null && w.t - ult[k] < (BUENOS.has(k) ? 3 : 4) && w.t >= ult[k]) return; ult[k] = w.t; const bien = BUENOS.has(k), leve = LEVES.has(k); if (!bien && !leve) { w.faltas++; w.sinFalta = 0; w.malo = 1; } avisos.push({ t: w.t, k, bien, leve, txt: AVISOS[k], ...x }); };

  // ---------- quien conduce ----------
  const batalla = yo.T.L * 0.6, giroMax = 34 * Math.PI / 180;
  function conduce(dt, k) {
    const m = yo.m; if (m.roto) return desliza(yo, dt);
    const gas = k.gas || 0, atras = k.atras || 0, giro = lim(k.giro || 0, -1, 1), v0 = m.v;
    // el volante, como en el visor del coche: va hacia donde se pulsa y, al soltar, vuelve solo mientras se anda
    if (k.vol != null) m.vol += lim(k.vol - m.vol, -dt * 4, dt * 4); else if (giro) m.vol = lim(m.vol + giro * dt * (m.vol * giro < 0 ? 3.4 : 1.7), -1, 1); else if (Math.abs(m.v) > 0.05) m.vol -= Math.sign(m.vol) * Math.min(Math.abs(m.vol), dt * (0.9 + Math.abs(m.v) * 0.16));
    if (!atras) m.rev = m.v < 0.15 ? 1 : 0;      // al frenar se queda parado; para ir marcha atrás hay que soltar y volver a pisar
    let a = 0; const tope = (k.corre ? 90 : 50) / KMH;
    if (k.fuerte) a = -8 * Math.sign(m.v); else if (atras) a = m.v > 0.15 ? -6 : !m.rev ? 0 : m.v > -2.2 ? -1.6 : 0; else if (gas) a = m.v < -0.05 ? 6 : m.v < tope ? 2.9 * (1 - 0.45 * m.v / tope) : -1; else a = Math.abs(m.v) < 0.12 ? 0 : -Math.sign(m.v) * (0.55 + Math.abs(m.v) * 0.05);
    let v = m.v + a * dt; if (!gas && !(atras && m.rev) && m.v * v <= 0) v = 0; if (atras && !m.rev && v < 0.15) v = 0; if (k.fuerte && m.v * v <= 0) v = 0;
    const tan = Math.tan(giroMax * m.vol), kMax = 5.2 / Math.max(1, v * v), cur = lim(tan / batalla, -kMax, kMax), ds = v * dt, h = wrap(m.h - ds * cur), r = batalla / 2, rx = m.x - Math.cos(m.h) * r + Math.cos(h) * ds, ry = m.y - Math.sin(m.h) * r + Math.sin(h) * ds, x = rx + Math.cos(h) * r, y = ry + Math.sin(h) * r;
    m.a = (v - v0) / dt; m.volante = -Math.atan(cur * batalla); m.freno = (k.fuerte || (atras && v0 > 0.15) || (Math.abs(v) < 0.05 && !gas && !(atras && m.rev))) ? 1 : 0;
    if (Math.abs(ds) > 1e-6 && esquinas(x, y, h, yo.T.L * 0.96, yo.T.W * 0.94).some(p => muro(p[0], p[1])) && !esquinas(m.x, m.y, m.h, yo.T.L * 0.96, yo.T.W * 0.94).some(p => muro(p[0], p[1]))) { if (Math.abs(m.v) > 4.2) golpe(null); else avisa('toque', { con: 'la pared' }); m.v = 0; m.a = 0; return; }
    m.v = v; m.x = x; m.y = y; m.h = h; m.s += ds; m.rod += ds;
  }
  // tras un golpe: resbala hasta pararse
  function desliza(a, dt) { const m = a.m, v = hyp(m.vx || 0, m.vy || 0); if (v < 0.05) { m.vx = m.vy = m.w = m.v = m.a = 0; return; } const f = Math.max(0, v - (a.pie ? 4.5 : 6.2) * dt) / v; m.vx *= f; m.vy *= f; m.w *= f; m.x += m.vx * dt; m.y += m.vy * dt; m.h += m.w * dt; m.v = (m.vx * Math.cos(m.h) + m.vy * Math.sin(m.h)); m.a = 0; }
  const masa = a => (a.pie ? 75 : a.d.tipo === 'moto' ? 260 : a.d.tipo === 'furgo' ? 2100 : 1400);
  function golpe(o) {
    const m = yo.m; w.choque = w.t; w.con = o ? o.d.id : ''; w.conPie = o && o.pie ? 1 : 0; w.vGolpe = Math.abs(m.v) * KMH; m.roto = 1; m.vx = Math.cos(m.h) * m.v; m.vy = Math.sin(m.h) * m.v; m.w = 0;
    if (o) { const n = o.m, M = masa(yo), Q = o.fijo ? 1e5 : masa(o), ox = Math.cos(n.h) * n.v, oy = Math.sin(n.h) * n.v, cx = (m.vx * M + ox * Q) / (M + Q), cy = (m.vy * M + oy * Q) / (M + Q), l = (n.x - m.x) * m.vy - (n.y - m.y) * m.vx; if (!o.fijo) { Object.assign(n, { roto: 1, vx: cx, vy: cy, w: o.pie ? 0 : lim(-l * 0.06, -1.2, 1.2) }); if (o.pie) { n.vx = m.vx * 0.75; n.vy = m.vy * 0.75; } } if (!o.pie) { m.vx = cx; m.vy = cy; m.w = lim(l * 0.05, -1, 1); } w.vGolpe = hyp(Math.cos(m.h) * m.v - ox, Math.sin(m.h) * m.v - oy) * KMH; }
    else { m.vx = m.vy = 0; } avisa(o && o.pie ? 'atropello' : 'choque', { con: o ? o.d.nombre.toLowerCase() : 'un edificio' });
  }

  // ---------- lo que se espera de quien conduce la persona: a dónde irá, según dónde está y qué intermitente lleva ----------
  function sospecha() {
    const m = yo.m, B = brazoDe(m.x, m.y, m.h); if (!B || B.hacia < 0.6) return null; const lado = w.inter, L = RU.filter(R => R.q === B.q); if (!L.length) return null;
    let l = L.filter(R => (lado === 'izq' ? R.gira === 'izq' : lado === 'der' ? R.gira === 'der' : R.gira === 'recto')); if (!l.length) l = L; return { q: B.q, l, s: R => R.ru.sLin - (B.a - g.aLin[B.q]) };
  }

  // ---------- los demás coches ----------
  function piensa(a, sos, dt) {
    const m = a.m, R = RU[m.r], ru = R.ru, i = Math.min(ru.nS - 1, Math.max(0, Math.round((m.s + m.v * 0.3) / ru.ds))), v0 = Math.max(1.2, R.V[i] * m.bravo), v = m.v, morro = m.s + a.T.L / 2;
    let ac = v > v0 ? Math.max(-3, (v0 - v) * 1.6) : 2.1 * (1 - (v / v0) ** 4), porTi = 0, para = 1e9; const frena = x => { if (x < ac) ac = x; };
    const parar = d => { if (d < para) para = d; const pide = v * v / (2 * Math.max(d, 0.12)); if (pide > 1.5) frena(-Math.min(7.5, pide * 1.06)); if (d < 0.35) frena(-Math.max(0.5, v * 4)); else if (d < 3 && v > 0.8 + d) frena(-1.5); };
    const sigue = (hueco, vl) => { const q = 1.7 + Math.max(0, v * 1.15 + v * (v - vl) / 4.6), z = 2.1 * (1 - (v / v0) ** 4 - (q / Math.max(0.25, hueco)) ** 2); return Math.max(-7.8, z); };
    // lo que tiene delante, en su camino
    const alcance = 9 + v * 2.6 + v * v / 9, cerca = []; for (const o of cuerpos) if (o !== a && !o.fijo && !o.m.fuera && hyp(o.m.x - m.x, o.m.y - m.y) < alcance + 8) cerca.push(o);
    let sigoA = 0;
    for (const o of cerca) {
      const c = Math.cos(o.m.h), s = Math.sin(o.m.h), hL = o.T.L / 2 + 0.25, hW = o.T.W / 2 + 0.22, aW = a.T.W / 2;
      const toca = (ox, oy, cc, ss) => { for (let d = 0; d < alcance; d += 0.8) { const p = pos(ru, morro + d), dx = p[0] - ox, dy = p[1] - oy, co = Math.abs(Math.cos(p[2]) * cc + Math.sin(p[2]) * ss), se = Math.sqrt(Math.max(0, 1 - co * co)); if (Math.abs(dx * cc + dy * ss) < hL + aW * se && Math.abs(-dx * ss + dy * cc) < hW + aW * co) return d; } return -1; };
      let d = toca(o.m.x, o.m.y, c, s), z = 0;
      if (d >= 0) { const p = pos(ru, morro + d), vl = Math.max(0, o.m.v * Math.cos(wrap(o.m.h - p[2]))); z = sigue(d, vl); if (o === yo) sigoA = Math.cos(wrap(o.m.h - m.h)) > 0.7 ? 1 : 0; }
      else if (o === yo && Math.abs(o.m.v) > 0.6) {      // se le va a cruzar: se mira dónde estará dentro de un momento
        const gi = o.m.v * Math.tan(o.m.volante || 0) / batalla; for (const t of [0.6, 1.1, 1.7]) { const h2 = o.m.h + gi * t * 0.6, x2 = o.m.x + Math.cos(h2) * o.m.v * t, y2 = o.m.y + Math.sin(h2) * o.m.v * t, d2 = toca(x2, y2, Math.cos(h2), Math.sin(h2)); if (d2 >= 0 && d2 < v * t + 3.5 && d2 > v * t - 9) { z = -Math.min(7.8, v * v / (2 * Math.max(0.8, d2 - 0.8))); if (z > -1.2) z = 0; break; } }
      }
      if (!z && d < 0) continue;
      if (o === yo && z < -1.5) { porTi = Math.min(porTi, z); if (!m.reac) m.reac = w.t + m.tarda; if (w.t < m.reac) z = Math.max(z, -0.8); }      // lo inesperado pilla a cualquiera: tarda un poco en reaccionar
      frena(z);
    }
    // otro ya está pisando el trozo donde se cruzan los caminos: se espera antes de llegar a él
    for (const o of coches) { const n = o.m; if (o === a || n.fuera || n.roto) continue; const c = CF[m.r][n.r]; if (!c || morro > c.a0 + 0.4 || m.s < ru.sLin - 8) continue; const cola = n.s - o.T.L / 2, punta = n.s + o.T.L / 2; if (cola < c.b1 - (c.junta ? 3 : 0) && punta > c.b0 - (n.v > 1 ? 1.5 : 0)) parar(Math.max(0, c.a0 - morro - 0.3)); }
    if (!porTi) m.reac = 0; m.tras = sigoA ? m.tras + dt : 0;
    if (porTi < -4.4 && v > 2.5 && w.t >= m.reac && !m.pita) { m.pita = w.t + 3; w.pita = w.t; w.quien = a.d.id; if (m.tras < 2.5) avisa('corta'); } if (m.pita && w.t > m.pita) m.pita = 0;
    // peatones en los pasos por los que va a pasar
    for (const p of R.pasos) {
      const d = p.s - 2.6 - morro; if (morro > p.s + 1 || d > 45) continue;
      for (const o of gente) { const n = o.m; if (n.fuera || n.roto) continue; const P = PI[n.p]; if (P.q !== p.q || (d < -1 && n.v < 0.2)) continue; const b = bPie(P, n.x, n.y), falta = (p.b - b) * -P.sg, enCalle = n.fase === 2; if (enCalle ? falta > -(a.T.W / 2 + 0.75) : n.fase === 1 && (!g.luces || g.luzPeaton(P.q, w.t) === 'verde') && v * v / (2 * Math.max(0.3, d)) < 2.6) parar(Math.max(0, d)); }
    }
    // la línea: stop, ceda, semáforo o quien tiene preferencia
    const dL = ru.sLin - 0.35 - morro + a.T.L / 2 - a.T.L / 2; m.dentro = m.s > ru.sLin + 0.4 ? 1 : 0;
    if (!m.dentro && dL < 40) {
      const st = g.senal[R.q] === 'stop'; let pasa = true;
      if (g.luces) { const l = g.luz(R.q, w.t); if (l === 'rojo' || (l === 'ambar' && v * v / (2 * Math.max(0.3, dL)) < 3.2)) pasa = false; }
      if (st && !m.hecho) { if (dL < 0.9 && v < 0.25) { m.tEsp += dt; if (m.tEsp > 0.8) m.hecho = 1; } pasa = false; }
      if (pasa) pasa = puede(a, R, sos, dL);
      if (!pasa) { parar(Math.max(0, dL)); if (v < 0.3) m.tQ = (m.tQ || 0) + dt; } else m.tQ = 0;
    }
    m.a += lim(ac - m.a, -dt * 40, dt * 9); let nv = Math.max(0, v + m.a * dt); if (para < 0.12 && nv < 0.4) nv = 0; if (nv === 0 && m.a < 0) m.a = 0;
    m.v = nv; m.s += nv * dt; m.rod += nv * dt; m.freno = ac < -0.8 || nv < 0.15 ? 1 : 0; { const k = wrap(pos(ru, m.s + 1.5)[2] - pos(ru, m.s - 1.5)[2]) / 3; m.volante = Math.atan(a.T.L * 0.62 * k); }
    let inter = ''; for (const q of ru.ints) if (m.s >= q.a && m.s <= q.b) inter = q.lado; m.inter = inter;
    if (m.s > ru.len - 2) guarda(a); else colocaRu(a);
  }
  function puede(a, R, sos, dL) {
    const m = a.m, v = Math.max(m.v, 0.1), tDe = d => { const q = 2.0; return d <= 0 ? 0 : (-v + Math.sqrt(v * v + 2 * q * d)) / q; }, salgo = (c, L) => tDe(c.a1 + a.T.L / 2 + 0.6 - m.s);
    const mira = (B, sB, vB, LB, quieto) => {
      const c = CF[R.i][B.i]; if (!c || sB - LB / 2 > c.b1 + 0.3) return true; const dentro = sB > B.ru.sLin + 0.5;
      if (!dentro && !manda(B, R)) return true; if (dentro && vB < 0.3 && sB + LB / 2 < c.b0 - 0.5) return true;
      const d = c.b0 - sB - LB / 2; if (d < 0) return false; if (vB < 0.4) { if (quieto) return true; vB = 1.5; }
      const tB = d / Math.max(vB, 1.5), tA = salgo(c); return tB > (c.junta ? tDe(c.a0 + a.T.L - m.s) + 2.6 : tA + 1.1);
    };
    for (const o of coches) { const n = o.m; if (o === a || n.fuera) continue; if (n.roto) continue; const B = RU[n.r]; if (!mira(B, n.s, n.v, o.T.L, n.tQ > 1.2 || (n.v < 0.2 && B.ru.sLin - n.s > 9))) { if ((m.tQ || 0) > 14 && n.v < 0.2 && n.s < B.ru.sLin + 0.5) continue; return false; } }
    // gentileza: si alguien lleva mucho esperando y aún se puede parar con calma, se le deja pasar (y solo un momento)
    if (rango(R.q) === 0 && (m.tQ || 0) < 5 && dL > 2 + v * v / 4) for (const o of coches) { const n = o.m; if (o === a || n.fuera || n.roto || !(n.tQ > 14) || n.s < RU[n.r].ru.sLin - 4 || !CF[R.i][n.r] || (g.luces && g.luz(RU[n.r].q, w.t) !== 'verde')) continue; if (w.cede !== o.d.id) { w.cede = o.d.id; w.cedeT = w.t; } if (w.t - w.cedeT < 7) return false; }
    if (sos) { for (const B of sos.l) if (B.q !== R.q && !mira(B, sos.s(B), Math.abs(yo.m.v), yo.T.L, yo.m.v < 0.2 && sos.s(B) < B.ru.sLin - 6)) return false; }
    else { const n = yo.m, d = hyp(n.x, n.y); if (d < Math.max(...g.caja) + 2.5 && (Math.abs(n.v) > 0.4 || w.t % 1 < 2)) { const c = pos(R.ru, R.ru.sCaja0); let choca = false; for (let s = R.ru.sLin; s < R.ru.sCaja1 + 4 && !choca; s += 1.2) { const p = pos(R.ru, s); for (const t of [0, 0.7, 1.4]) if (hyp(p[0] - n.x - Math.cos(n.h) * n.v * t, p[1] - n.y - Math.sin(n.h) * n.v * t) < 3) choca = true; } if (choca && c) return false; } }      // tú, ya dentro del cruce
    // que quepa al otro lado: no se queda parado en medio
    const s1 = R.ru.sCaja1, cabe = o => { const n = o.m; if (o === a || n.fuera || n.v > 1.5) return true; for (const s of [s1 + 1, s1 + 3, s1 + 5]) { const p = pos(R.ru, s); if (hyp(p[0] - n.x, p[1] - n.y) < 2.6) return false; } return true; }; return cabe(yo) && coches.every(cabe);
  }

  // ---------- los peatones ----------
  function anda(a, dt) {
    const m = a.m, P = PI[m.p], ru = P.ru; let q = m.anda;
    if (m.fase === 0) { const d = ru.sLin - m.s; if (d < 0.05) { m.fase = 1; m.mira = w.t + entre(0.5, 1.5); q = 0; } else q = Math.min(q, 0.35 + d * 1.6); }
    if (m.fase === 1) {
      q = 0; const luz = g.luzPeaton && g.luzPeaton(P.q, w.t);
      if (w.t > m.mira && (luz == null || luz === 'verde') && seguro(a, P)) { m.fase = 2; m.prisa = 0; } else if (w.t > m.mira + 25) m.mira = w.t + 1;
    }
    if (m.fase === 2) {
      q = m.anda * (m.prisa ? 2 : 1); if (m.s > ru.sCaja1 + 0.3) m.fase = 3;
      // se le echa uno encima: si aún no está en su camino, se para; si ya está, corre
      for (const o of [yo, ...coches]) { const n = o.m; if (n.fuera || n.roto || Math.abs(n.v) < 2.2) continue; const c = Math.cos(n.h), s = Math.sin(n.h), dx = m.x - n.x, dy = m.y - n.y, del = (dx * c + dy * s) * Math.sign(n.v) - o.T.L / 2, lat = -dx * s + dy * c, vl = (Math.cos(m.h) * -s + Math.sin(m.h) * c) * m.anda; if (del < 0 || del / Math.abs(n.v) > 1.5) continue; if (Math.abs(lat) < o.T.W / 2 + 0.35) m.prisa = 1; else if (lat * vl < 0 && Math.abs(lat) < o.T.W / 2 + 2.6) q = 0; }
    }
    if (m.fase === 3) { q = m.anda; m.prisa = 0; }
    // nadie se mete contra el costado de un coche: si lo tiene a un paso, espera a que pase
    if (m.fase === 2) for (const o of [yo, ...coches]) { const n = o.m; if (n.fuera || hyp(n.x - m.x, n.y - m.y) > 9) continue; const c = Math.cos(n.h), s = Math.sin(n.h), en = d => { const dx = m.x + Math.cos(m.h) * d - n.x - c * n.v * 0.4, dy = m.y + Math.sin(m.h) * d - n.y - s * n.v * 0.4; return Math.abs(dx * c + dy * s) < o.T.L / 2 + 0.4 && Math.abs(-dx * s + dy * c) < o.T.W / 2 + 0.4; }; if (!en(0) && (en(0.5) || en(1))) { q = 0; m.v = Math.min(m.v, 0.3); } }
    m.v += lim(q - m.v, -dt * 6, dt * 3); m.s += m.v * dt; m.rod += m.v * dt; const p = pos(ru, m.s); m.x = p[0]; m.y = p[1]; m.h = p[2]; a.ru = ru;
    if (m.s > ru.len - 0.5) { guarda(a); m.t0 = w.t + entre(1, 7); }
  }
  // ¿se puede echar a andar? Tiene la prioridad, pero mira: espera si el que viene ya no puede parar bien (el prudente, hasta ver que afloja)
  function seguro(a, P) {
    const u = DIRS[P.q], aC = P.ru.aC, tc = (P.ru.sCaja1 - P.ru.sCaja0) / a.m.anda;
    for (const o of [yo, ...coches]) {
      const n = o.m; if (n.fuera || n.roto) continue; const oa = n.x * u[0] + n.y * u[1], ob = -n.x * u[1] + n.y * u[0], ha = Math.cos(n.h) * u[0] + Math.sin(n.h) * u[1], vv = Math.abs(n.v); if (Math.abs(ob) > g.hw[P.q] + 1.5) {      // aún no está en esa calle: puede estar girando hacia ella
        if (o === yo ? !(hyp(n.x, n.y) < g.caja[P.q] + 6 && vv > 1.5) : RU[n.r].q2 !== P.q || n.s < RU[n.r].ru.sLin) continue; const d = hyp(n.x - u[0] * aC, n.y - u[1] * aC) - o.T.L / 2 - 1.5; if (vv > 1 && vv * vv / (2 * Math.max(0.3, d)) > 2.6) return false; continue; }
      const sent = ha * (n.v < 0 ? -1 : 1), d = (aC - oa) * Math.sign(sent) - o.T.L / 2 - 1.6; if (Math.abs(sent) < 0.5) continue; if (d < -o.T.L - 1.5) continue; if (d < 0) { if (vv > 0.3 || Math.abs(aC - oa) < o.T.L / 2 + 0.6) return false; continue; }
      if (vv < 0.6 || d / vv > tc + 2) continue; const pide = vv * vv / (2 * Math.max(0.3, d)); if (pide > 3.2) return false; if (!a.m.conf && !(n.a < -0.5) && vv > 2.2) return false;
    }
    return true;
  }

  // ---------- lo que hace bien y mal quien conduce ----------
  function vigila(dt) {
    const m = yo.m, v = Math.abs(m.v) * KMH, B = brazoDe(m.x, m.y, m.h); if (m.roto) return;
    if (w.inter === 'izq' || w.inter === 'der') { if (w.inter === w.ultInter) w.tInter += dt; else { w.tInter = 0; w.ultInter = w.inter; } w.ultLado = w.t; w.tPuesto = (w.tPuesto || 0) + (v > 12 ? dt : 0); if (w.tPuesto > 9) { avisa('olvida'); w.tPuesto = 6; } } else w.tPuesto = 0;
    // la gente en el paso por el que se pasa
    for (const a of gente) { const n = a.m; if (n.fuera || n.roto || n.fase === 0 || n.fase === 3) continue; const P = PI[n.p], u = DIRS[P.q], aC = P.ru.aC, oa = m.x * u[0] + m.y * u[1], ob = -m.x * u[1] + m.y * u[0], bp = bPie(P, n.x, n.y); if (Math.abs(ob) > g.hw[P.q] + 1) continue; const c = Math.cos(m.h), s = Math.sin(m.h), sobreP = Math.abs(oa - aC) < yo.T.L / 2 * Math.abs(c * u[0] + s * u[1]) + 1.2, falta = (ob - bp) * -P.sg;
      if (n.fase === 2 && sobreP && v > 3 && falta > -(yo.T.W / 2 + 0.5) && Math.abs(ob - bp) < 5.5) { if (n.prm !== 1) { n.prm = 1; avisa('peaton'); } }
      else if (n.fase === 2 && !sobreP && v < 1.5 && Math.abs(oa - aC) < 11 && (aC - oa) * (c * u[0] + s * u[1]) > 0 && falta > 0) n.cedo = 1; else if (n.fase === 2 && n.cedo && falta < -1.2) { n.cedo = 0; avisa('bienPeaton'); } }
    if (B) {
      const L = limE[B.q] || 50; w.tRap = v > L + 5 ? w.tRap + dt : 0; if (w.tRap > 1.6) { avisa('rapido', { lim: L }); w.tRap = -4; }
      const un = g.unico[B.q], mal = un === 'llega' ? B.hacia < -0.6 : un === 'sale' ? B.hacia > 0.6 : false; w.tContra = mal && v > 3 ? w.tContra + dt : 0; if (w.tContra > 0.5) { avisa('contra'); w.tContra = -6; }
      const izq = !un && Math.abs(B.hacia) > 0.8 && B.b * B.hacia < -0.6 && Math.abs(B.b) < g.hw[B.q]; w.tCarril = izq && v > 6 && B.a > g.caja[B.q] + 3 ? w.tCarril + dt : 0; if (w.tCarril > 1.5) { avisa('carril'); w.tCarril = -5; }
      const del = B.a - yo.T.L / 2 - g.aLin[B.q];
      if (B.hacia > 0.5 && Math.abs(B.b) < g.hw[B.q]) {      // llega al cruce
        if (w.brazo !== B.q || w.saliendo) { w.brazo = B.q; w.saliendo = 0; w.stop = 0; w.paso = 0; w.espera = 0; w.malo = 0; } if (del < 9 && del > -2.2 && v < 0.6) { w.stop = 1; w.espera += dt; }
        if (!w.paso && del < -1.3) { w.paso = 1; w.lucAl = g.luces ? g.luz(B.q, w.t) : ''; if (g.senal[B.q] === 'stop') avisa(w.stop ? 'bienStop' : 'stop'); if (w.lucAl === 'rojo') avisa('rojo'); }
      }
      else if (B.hacia < -0.5 && !w.saliendo && w.brazo >= 0 && B.a > g.caja[B.q] + 2) {      // ya ha salido: ¿por dónde, y lo ha avisado?
        const k = (B.q - w.brazo + 4) % 4, lado = k === 1 ? 'der' : k === 3 ? 'izq' : ''; w.saliendo = 1; w.cruces++; if (!w.malo) w.sinFalta++;
        if (lado) { const hace = w.t - w.ultLado; if (w.ultInter === lado && w.tInter > 0.9 && hace < 7) avisa('bienInter'); else avisa(w.ultInter && w.ultInter !== lado && hace < 7 ? 'interMal' : 'sinInter'); w.quita = w.t + 1.2; } if (w.espera > 2.5 && !w.malo && rango(w.brazo)) avisa('bienCede'); w.tInter = 0; w.brazo = -1;
      }
    }
    // parado sin motivo, con gente detrás
    const detras = v < 1 && coches.some(o => { const n = o.m; if (n.fuera || n.v > 0.4) return false; const dx = n.x - m.x, dy = n.y - m.y, d = dx * Math.cos(m.h) + dy * Math.sin(m.h); return d < 0 && d > -10 && Math.abs(-dx * Math.sin(m.h) + dy * Math.cos(m.h)) < 1.5; }), delante = [...coches, ...gente].some(o => { const n = o.m; if (n.fuera) return false; const dx = n.x - m.x, dy = n.y - m.y, d = dx * Math.cos(m.h) + dy * Math.sin(m.h); return d > 0 && d < 16 && Math.abs(-dx * Math.sin(m.h) + dy * Math.cos(m.h)) < 7; });
    w.tPara = detras && !delante ? (w.tPara || 0) + dt : 0; if (w.tPara > 7) { w.tPara = -8; avisa('parado'); w.pita = w.t; }
    if (w.quita && w.t > w.quita) { w.quita = 0; if (w.inter === 'izq' || w.inter === 'der') w.inter = ''; }      // el intermitente se quita solo al enderezar, como en el coche
    const ac = esquinas(m.x, m.y, m.h, yo.T.L * 0.8, yo.T.W * 0.8).filter(p => sobre(p[0], p[1])).length >= 2; w.tAcera = ac && v > 2 ? w.tAcera + dt : 0; if (w.tAcera > 0.4) { avisa('acera'); w.tAcera = -4; }
  }

  // ---------- un paso ----------
  function calcula(dt, k) {
    w.t += dt; conduce(dt, k); const sos = yo.m.roto ? null : sospecha();
    for (const a of coches) { if (a.m.fuera) { if (w.t > a.m.t0) entraCoche(a); } else if (a.m.roto) desliza(a, dt); else piensa(a, sos, dt); }
    for (const a of gente) { if (a.m.fuera) { if (w.t > a.m.t0) entraPeaton(a); } else if (a.m.roto) desliza(a, dt); else anda(a, dt); }
    if (!w.choque) {
      const Y = caja(yo); for (const a of A) { if (a === yo || a.m.fuera || hyp(a.m.x - yo.m.x, a.m.y - yo.m.y) > 9) continue; if (!solapan(Y, caja(a))) { if (w.toca === a.d.id) w.toca = ''; continue; }
        const rx = Math.cos(yo.m.h) * yo.m.v - Math.cos(a.m.h) * a.m.v, ry = Math.sin(yo.m.h) * yo.m.v - Math.sin(a.m.h) * a.m.v; if (hyp(rx, ry) > (a.pie ? 1.6 : 1.9)) { golpe(a); break; }
        if (w.toca !== a.d.id) { w.toca = a.d.id; avisa('toque', { con: a.fijo ? 'uno aparcado' : a.pie ? 'un peatón' : 'otro coche' }); } const u = H.length && H[H.length - 1].m[0]; if (u) { yo.m.x = u.x; yo.m.y = u.y; yo.m.h = u.h; } yo.m.v = 0; }      // un roce despacio: no se atraviesa, se para
    }
    vigila(dt);
    if (hyp(yo.m.x, yo.m.y) > Rin - 22 && !w.choque) w.fin = 1;      // se acaba la calle: quien pinta la vuelve a meter por otra
    apunta();
  }
  function apunta() { H.push({ t: w.t, w: { ...w }, m: moviles.map(a => ({ ...a.m })) }); const n = Math.round(MEMORIA / PASO); if (H.length > n + 60) H.splice(0, H.length - n); }

  // ---------- el estado que lee el visor ----------
  const vivo = (a, i) => t => {
    const n = H.length - 1; if (n < 0) return a.quieto; let k = Math.floor((t - H[0].t) / PASO + 1e-6); k = Math.max(0, Math.min(n, k)); while (k < n && H[k + 1].t <= t + 1e-9) k++; while (k > 0 && H[k].t > t + 1e-9) k--; const p = H[k].m[i], q = H[Math.min(n, k + 1)].m[i], dtt = k < n ? H[k + 1].t - H[k].t : 1, f = k < n && hyp(p.x - q.x, p.y - q.y) < 4 ? lim((t - H[k].t) / dtt, 0, 1) : 0, W = H[k].w;
    const inter = a.mio ? W.inter || null : p.inter || null, v = p.v + (q.v - p.v) * f;
    return { x: p.x + (q.x - p.x) * f, y: p.y + (q.y - p.y) * f, h: p.h + wrap(q.h - p.h) * f, s: (p.rod || 0) + ((q.rod || 0) - (p.rod || 0)) * f, v, a: p.a || 0, freno: !a.pie && (p.roto ? false : a.mio ? !!p.freno : !!p.freno), atras: v < -0.05, inter: p.roto && !a.pie ? 'emerg' : inter, chocado: !!p.roto, luces: null, cab: null, sin: null, v16: false, rem: null, rod: p.rod || 0, ...(a.pie ? {} : { volante: p.volante || 0 }) };
  };
  moviles.forEach((a, i) => { a.vive = vivo(a, i); }); for (const a of A) if (a.fijo) a.vive = () => a.quieto;
  const sim = { g, actores: A, eventos: [], nT: 2, dur: 2, libre: true, agarre: 0 };

  // ---------- empezar ----------
  function colocaYo(q, a) { const R = RU.find(r => r.q === q) || RU[0], s = Math.max(1, R.ru.sLin - a), p = pos(R.ru, s); yo.m = { x: p[0], y: p[1], h: p[2], v: 0, a: 0, s: 0, rod: 0, vol: 0, volante: 0, roto: 0, freno: 0 }; Object.assign(w, { brazo: R.q, saliendo: 0, stop: 0, paso: 0, enCaja: 0, inter: '', ultInter: '', tInter: 0, ultLado: -99, choque: 0, con: '', fin: 0, malo: 0, espera: 0, toca: '', quita: 0, tCarril: 0, tRap: 0, tAcera: 0, tContra: 0 }); }
  const porDonde = [0, 1, 2, 3].filter(q => entrar(q));
  function empieza({ q = null, a = 28, todo = true } = {}) {
    if (q == null) q = porDonde.find(k => g.senal[k] === 'stop') ?? porDonde.find(k => g.senal[k]) ?? porDonde[porDonde.length - 1]; colocaYo(q, a);
    if (todo) { H.length = 0; avisos.length = 0; for (const k in ult) delete ult[k]; Object.assign(w, { t: 0, faltas: 0, cruces: 0, sinFalta: 0, pita: 0, e0: 0, e1: 0, e2: 0, e3: 0 }); for (const c of coches) c.m = { fuera: 1, x: FUERA, y: FUERA, h: 0, v: 0, s: 0, a: 0, t0: 0 }; for (const c of gente) c.m = { fuera: 1, x: FUERA, y: FUERA, h: 0, v: 0, s: 0, a: 0, t0: 0 }; coches.forEach((c, i) => { if (i < Math.ceil(coches.length * 0.6)) { if (!entraCoche(c, true)) c.m.t0 = entre(1, 6); } else c.m.t0 = entre(0.5, 8); }); gente.forEach((c, i) => { if (i % 3 === 2 || !entraPeaton(c, true)) c.m.t0 = entre(1, 9); }); }
    else for (const c of [...coches, ...gente]) if (!c.m.fuera && (c.m.roto || hyp(c.m.x - yo.m.x, c.m.y - yo.m.y) < 12)) guarda(c);
    apunta();
  }
  let resto = 0; empieza();
  return {
    sim, yo, w, avisos, RU, PI, g, coches, gente, A, H, get t() { return w.t; },
    // dt: segundos de verdad. Se calcula a pasos iguales y se devuelve el segundo que toca pintar
    paso(dt, k = {}) { resto += Math.min(dt, 0.12); while (resto >= PASO) { calcula(PASO, k); resto -= PASO; } return w.t - PASO + resto; },
    ponInter(l) { w.inter = w.inter === l ? '' : l || ''; if (w.inter && w.inter !== 'emerg') w.quita = 0; return w.inter; },
    // vuelve atrás de verdad: todos a donde estaban, y se sigue desde ahí
    retrocede(seg) { if (H.length < 2) return w.t; const t = Math.max(H[0].t, w.t - seg); while (H.length > 1 && H[H.length - 1].t > t + 1e-9) H.pop(); const e = H[H.length - 1], fa = w.faltas; Object.assign(w, { con: '', choque: 0, pita: 0 }, e.w); w.faltas = fa; moviles.forEach((a, i) => { a.m = { ...e.m[i] }; if (a.auto && a.m.r != null) a.ru = RU[a.m.r].ru; if (a.pie && a.m.p != null) a.ru = PI[a.m.p].ru; }); resto = 0; while (avisos.length && avisos[avisos.length - 1].t > w.t) avisos.pop(); for (const k in ult) if (ult[k] > w.t) delete ult[k]; return w.t; },
    get memoria() { return H.length ? w.t - H[0].t : 0; }, empieza,
    vuelve() { const l = porDonde.filter(q => q !== w.ultQ), q = l[Math.floor(al() * l.length)] ?? porDonde[0]; w.ultQ = q; empieza({ q, a: 58, todo: false }); return q; },
    // cuántos metros hay libres desde un punto en una dirección antes de dar con una fachada (para que la cámara no se meta dentro)
    libreHasta(x, y, dx, dy, max) { let m = max; for (const c of cajas) { if (x + dx * max < c.x0 - 1 && x < c.x0 - 1) continue; if (x + dx * max > c.x1 + 1 && x > c.x1 + 1) continue; if (y + dy * max < c.y0 - 1 && y < c.y0 - 1) continue; if (y + dy * max > c.y1 + 1 && y > c.y1 + 1) continue; for (let i = 0, j = c.P.length - 1; i < c.P.length; j = i++) { const A = c.P[j], B = c.P[i], ex = B[0] - A[0], ey = B[1] - A[1], den = dx * ey - dy * ex; if (Math.abs(den) < 1e-9) continue; const t = ((A[0] - x) * ey - (A[1] - y) * ex) / den, u = ((A[0] - x) * dy - (A[1] - y) * dx) / den; if (t > 0 && t < m && u >= 0 && u <= 1) m = t; } } return m; },
    limite() { const B = brazoDe(yo.m.x, yo.m.y, yo.m.h); return B ? limE[B.q] : 0; }, brazo: () => brazoDe(yo.m.x, yo.m.y, yo.m.h),
  };
}

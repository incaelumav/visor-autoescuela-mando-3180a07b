// cruces.js — cruces en cruz y en T para la línea autoescuela: geometría, recorridos y simulación. Sin three.js.
// Mismo plano que sim.js: x al este, y al norte, en metros. Brazos: 0 este, 1 norte, 2 oeste, 3 sur.
// «Marco del brazo»: a = distancia al centro a lo largo del eje del brazo; b = hacia la izquierda de quien sale
// (los carriles que llegan al cruce están en b > 0 y los que se alejan, en b < 0). Se circula por la derecha.
// Lo usa sim.js (geomDe y simula); los actores y los sucesos tienen la misma forma que los de glorieta.
// Quién cede (PENDIENTE DE REVISAR POR UN PROFESOR DE AUTOESCUELA):
//  · con semáforo en marcha manda el semáforo (RGC art. 133); apagado o en ámbar intermitente, las señales del brazo;
//  · el brazo con stop (R-2) o ceda el paso (R-1) cede a los que no lo tienen, vengan por donde vengan (art. 56.5);
//  · entre iguales, cede el que tiene al otro a su derecha (art. 57.1) y el que gira a la izquierda frente al que
//    viene de frente (art. 74.1). El empate de cuatro a la vez no se resuelve (la norma tampoco).
import { DT, TIPOS, pos, rects, preparaRemolque, remolque, esquinas, solapan } from './sim.js';

const hyp = Math.hypot;
const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]];

// ---------- Geometría ----------
// c: { forma: 'cruz' | 'T', falta: brazo que no existe en la T (por defecto 1, norte),
//      carriles: 1 | 2 | { eo, ns } (por sentido, en la calle este-oeste y en la norte-sur), w: ancho de carril (3,5 m),
//      senal: ['', 'ceda', '', 'stop'] (señal de cada brazo; '' = ninguna),
//      semaforo: { ciclo: [{ dur, verde: [brazos] }, …], ambar: 3, despeje: 2, t0: 0, modo: 'normal' | 'intermitente' | 'apagado' },
//        (cada fase dura «dur» segundos: verde, después «ambar» segundos de ámbar y «despeje» segundos con todo en rojo)
//      pasos: true | [brazos] (pasos de peatones pintados), rc: radio de las esquinas (5 m), largo: 60 }
export function geomCruce(c) {
  const w = c.w || 3.5, forma = c.forma === 'T' ? 'T' : 'cruz', falta = forma === 'T' ? (c.falta ?? 1) : -1, rc = c.rc || 5;
  const nc = c.carriles ?? 1, nEO = typeof nc === 'number' ? nc : (nc.eo ?? 1), nNS = typeof nc === 'number' ? nc : (nc.ns ?? 1);
  const n = [nEO, nNS, nEO, nNS], hw = n.map(k => k * w), hay = q => q !== falta;
  const senal = [0, 1, 2, 3].map(q => (hay(q) && c.senal && c.senal[q]) || '');
  const paso = [0, 1, 2, 3].map(q => hay(q) && (c.pasos === true || (Array.isArray(c.pasos) && c.pasos.includes(q))));
  let sem = null;
  if (c.semaforo) {
    const s = c.semaforo, ciclo = s.ciclo || [{ dur: 20, verde: [1, 3] }, { dur: 20, verde: [0, 2] }];
    sem = { ciclo, ambar: s.ambar ?? 3, despeje: s.despeje ?? 2, t0: s.t0 || 0, modo: s.modo || 'normal', T: ciclo.reduce((x, f) => x + f.dur, 0), brazos: [0, 1, 2, 3].filter(hay) };
  }
  const luces = !!sem && sem.modo === 'normal';
  // caja: del centro al borde de la calzada que cruza, medido a lo largo del brazo. aLin: eje de la línea de detención o de ceda
  // (también donde no se pinta, en los cruces sin señales: es donde se detiene quien tiene que ceder).
  const caja = [0, 1, 2, 3].map(q => hw[(q + 1) % 4]);
  const aPaso = [0, 1, 2, 3].map(q => (paso[q] ? caja[q] + rc : 0));          // dónde empieza el paso de peatones (4 m de ancho), pasada la esquina
  const aLin = [0, 1, 2, 3].map(q => (paso[q] ? aPaso[q] + 4.8 : caja[q] + (sem ? 2 : 1.5)));
  // Luz del semáforo del brazo q en el instante t: 'verde' | 'ambar' | 'rojo' | 'ambarInt' | 'apagado' | null (no hay semáforo)
  const luz = (q, t) => {
    if (!sem || !hay(q)) return null;
    if (sem.modo === 'intermitente') return 'ambarInt';
    if (sem.modo === 'apagado') return 'apagado';
    let x = (((t + sem.t0) % sem.T) + sem.T) % sem.T;
    for (const f of sem.ciclo) {
      if (x < f.dur) return !f.verde.includes(q) ? 'rojo' : x < f.dur - sem.ambar - sem.despeje ? 'verde' : x < f.dur - sem.despeje ? 'ambar' : 'rojo';
      x -= f.dur;
    }
    return 'rojo';
  };
  const brazos = [0, 1, 2, 3].filter(hay);
  return {
    tipo: 'cruce', forma, falta, hay, brazos: brazos.length, N: Math.max(nEO, nNS), n, w, hw, rc, caja, aLin, aPaso, senal, paso, sem, luces, luz,
    sinSenales: !luces && senal.every(x => !x),
    Rout: Math.max(...brazos.map(q => aLin[q])) + 6.5, R0: Math.min(...brazos.map(q => hw[q])), L0: 10, largo: c.largo || 60,
  };
}

function bez(p0, p1, p2, p3, n, out) {
  for (let i = 1; i <= n; i++) {
    const t = i / n, u = 1 - t;
    out.push([u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0],
      u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1]]);
  }
}

// ---------- Recorrido ----------
// d: { entra: brazo por el que llega, gira: 'recto' | 'izq' | 'der', cEnt: carril de llegada (0 = el de la izquierda, junto al eje),
//      cSal: carril por el que se aleja (0 = junto al eje), radio: radio del giro, int: false = sin intermitente,
//      intDesde: metros antes de la línea a los que pone el intermitente (30), desde / hasta: largo de las rectas }
// Devuelve lo mismo que creaRuta de sim.js (X, Y, H, ds, len, nS, ints, sCeda, sFuera…) y además: entra, sale, giro,
// sLin (centro del vehículo sobre la línea de detención), sCaja0 / sCaja1 (entra y sale de la zona de cruce), sGiro0 / sGiro1.
export function creaRutaCruce(g, d) {
  const q = d.entra, giro = d.gira === 'izq' || d.gira === 'der' ? d.gira : 'recto', qs = (q + (giro === 'der' ? 1 : giro === 'izq' ? 3 : 2)) % 4;
  if (!g.hay(q) || !g.hay(qs)) throw new Error(`cruces.js: el recorrido del brazo ${q} al ${qs} usa un brazo que no existe`);
  const u = DIRS[q], n = [-u[1], u[0]], uo = DIRS[qs], no = [-uo[1], uo[0]];
  const cE = d.cEnt ?? (giro === 'izq' ? 0 : g.n[q] - 1), cS = d.cSal ?? (giro === 'izq' ? 0 : giro === 'der' ? g.n[qs] - 1 : Math.min(cE, g.n[qs] - 1));
  const dE = g.w * (cE + 0.5), dS = g.w * (cS + 0.5);
  const P = (a, b) => [u[0] * a + n[0] * b, u[1] * a + n[1] * b], Q = (a, b) => [uo[0] * a + no[0] * b, uo[1] * a + no[1] * b];
  const aIni = g.Rout + g.L0 + (d.desde ?? g.largo), aFin = g.Rout + g.L0 + (d.hasta ?? g.largo);
  const pts = [P(aIni, dE)];
  if (giro === 'recto') pts.push(P(g.caja[q], dE), Q(g.caja[qs], -dS));
  else {
    // La línea de llegada y la de salida se cortan en K. El giro es un cuarto de círculo de radio R que empieza R antes de K.
    // A la derecha, concéntrico con el bordillo. A la izquierda, cerrado: deja el centro del cruce a la izquierda (art. 75.1.c).
    const der = giro === 'der';
    const R = d.radio ?? (der ? g.rc + g.w / 2 + Math.min(g.hw[q] - g.w / 2 - dE, g.hw[qs] - g.w / 2 - dS) : 3 * Math.min(dE, dS));
    const P0 = P((der ? dS : -dS) + R, dE), P3 = Q((der ? dE : -dE) + R, -dS), k = 0.5523 * R;
    pts.push(P0); bez(P0, [P0[0] - u[0] * k, P0[1] - u[1] * k], [P3[0] - uo[0] * k, P3[1] - uo[1] * k], P3, 40, pts);
  }
  const iG1 = pts.length - 1;
  pts.push(Q(aFin, -dS));
  // longitudes acumuladas y remuestreo uniforme (igual que en las glorietas)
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
  const aE = i => X[i] * u[0] + Y[i] * u[1], aS = i => X[i] * uo[0] + Y[i] * uo[1];
  const primero = (cond, i0 = 0) => { for (let i = i0; i < nS; i++) if (cond(i)) return i; return nS - 1; };
  const iLin = primero(i => aE(i) <= g.aLin[q]), iC0 = primero(i => aE(i) <= g.caja[q]), iC1 = primero(i => aS(i) >= g.caja[qs], iC0), iF = primero(i => aS(i) >= g.Rout + 0.3, iC1);
  const sLin = iLin * ds, sCaja0 = iC0 * ds, sCaja1 = iC1 * ds, sFuera = iF * ds;
  const sGiro0 = giro === 'recto' ? sCaja0 : cum[1], sGiro1 = giro === 'recto' ? sCaja1 : cum[iG1];
  const ints = [];
  if (giro !== 'recto' && d.int !== false) ints.push({ a: sLin - (d.intDesde ?? 30), b: sGiro1 + 3, lado: giro });
  return { X, Y, H, ds, len, nS, ints, HR: null, def: d, entra: q, sale: qs, giro, cEnt: cE, cSal: cS,
    sLin, sCeda: sLin, sCaja0, sCaja1, sAn0: sCaja0, sAn1: sCaja1, sGiro0, sGiro1, sFuera };
}

// ---------- Simulación ----------
// Actor: { id, nombre, tipo, color, ruta: {…creaRutaCruce}, dLin: metros del centro del vehículo a la línea en t = 0 (o s0),
//   t0: segundos de retraso, v0, vel: { llega, linea, cruza, giro, sale } en km/h (linea = a cuánto llega a la línea quien no tiene prioridad),
//   hueco: segundos de margen que deja al que tiene preferencia (2), reac, paraEn: [{ dLin | s, hasta }],
//   y, para las versiones «mal»: cede: false (no cede), stop: false (no hace el stop), modera: false (no afloja al llegar),
//   soloMira: 'izq' | 'der' (solo vigila ese lado), pasaAmbar: km/h (acelera con el ámbar y entra aunque se ponga rojo),
//   saltaRojo: true, atento: false (no frena por nadie) }
// Sucesos: cede, cedeCentro (espera en el centro para girar a la izquierda), para, stop (parada del stop hecha), entra (cruza la línea),
//   seCuela, saltaStop, pasaAmbar, pasaRojo, gira (empieza el giro; a la izquierda, cuando se mete en el sentido contrario), sale, fuera, frenazo, choque; y los del semáforo, con id 'sem': verde0, ambar3, rojo1…
export function simulaCruce(esc, variante, desf = {}) {
  const g = geomCruce(esc.cruce), b = 2.0, ACEL = 2.0, nT = Math.round((esc.dur || 45) / DT) + 1;
  const A = variante.actores.map(d => {
    const T = TIPOS[d.tipo], ru = creaRutaCruce(g, d.ruta);
    if (T.rem) preparaRemolque(ru, T.rem);
    const vel = { llega: 40, linea: 20, cruza: 35, giro: ru.giro === 'izq' ? 18 : 15, sale: 40, ...(d.vel || {}) }, k = 1 / 3.6;
    let s0 = d.dLin != null ? ru.sLin - d.dLin : (d.s0 ?? 0);
    const v0 = d.v0 != null ? d.v0 * k : vel.llega * k;
    s0 -= v0 * ((d.t0 || 0) + (desf[d.id] || 0));
    const a = { d, T, ru, vL: vel.llega * k, vP: vel.linea * k, vJ: (ru.giro === 'recto' ? vel.cruza : vel.giro) * k, vS: vel.sale * k, s: s0, v: v0, a: 0,
      choque: -1, fin: false, espera: false, ret: null, p: pos(ru, s0), sStop: ru.sLin - T.L / 2 - 0.4, sCentro: ru.sLin, visto: {},
      S: new Float32Array(nT), V: new Float32Array(nT), AC: new Float32Array(nT), ev: {} };
    // quien no tiene prioridad afloja al llegar (art. 46.1.h)
    a.mod = d.modera !== false && !g.luces && (!!g.senal[ru.entra] || g.sinSenales);
    // para girar a la izquierda: hasta dónde se puede avanzar sin pisar la mitad de los que vienen de frente
    if (ru.giro === 'izq') {
      const u = DIRS[ru.entra], n = [-u[1], u[0]];
      for (let s = ru.sLin; s < ru.sGiro1; s += 0.1) {
        const p = pos(ru, s);
        if (esquinas(p[0], p[1], p[2], T.L, T.W).some(e => e[0] * n[0] + e[1] * n[1] < 0.1)) break;
        a.sCentro = s;
      }
    }
    return a;
  });
  const eventos = [];
  const evento = (t, tipo, a, extra) => { eventos.push({ t, tipo, id: a.d.id, ...extra }); };
  // velocidad a la que se quiere ir en el punto s
  const vlim = (a, s) => {
    const r = a.ru, gira = r.giro !== 'recto', s0 = Math.min(r.sLin, r.sGiro0), s1 = Math.max(r.sCaja1, r.sGiro1);
    const vLin = Math.min(a.vL, a.mod ? a.vP : gira ? a.vJ * 1.25 : a.vJ);
    if (s < s0 - 25) return a.vL;
    if (s < s0) return vLin + (a.vL - vLin) * (s0 - s) / 25;
    if (s < s1) return gira || !a.mod ? a.vJ : Math.max(vLin, a.vJ);
    return a.vJ + (a.vS - a.vJ) * Math.min(1, (s - s1) / 15);
  };
  // segundos que tarda en recorrer d metros quien va a v y acelera hasta vm
  const tiempo = (d, v, vm) => {
    if (d <= 0) return 0; vm = Math.max(vm, 1);
    if (v >= vm) return d / v;
    const da = (vm * vm - v * v) / (2 * ACEL);
    return d <= da ? (Math.sqrt(v * v + 2 * ACEL * d) - v) / ACEL : (vm - v) / ACEL + (d - da) / vm;
  };
  // ¿De dónde me viene j? 1: por mi derecha; 2: de frente; 3: por mi izquierda; 0: por mi mismo brazo
  const lado = (i, j) => (j.ru.entra - i.ru.entra + 4) % 4;
  const rango = a => (g.luces ? 1 : g.senal[a.ru.entra] ? 0 : 1);
  // ¿i tiene que ceder a j? (la norma, sin mirar todavía si se estorban ni cuándo)
  const debe = (i, j) => {
    const ri = rango(i), rj = rango(j), l = lado(i, j);
    if (ri !== rj) return ri < rj;
    if (l === 1) return !g.luces;
    if (l === 2) return i.ru.giro === 'izq' && j.ru.giro !== 'izq';
    return false;
  };
  // Tramo de cada recorrido en el que los dos vehículos se tocarían: { a0, a1 } en el de i y { b0, b1 } en el de j (o null)
  const cuerpos = (a, s) => {
    const p = pos(a.ru, s), e = { x: p[0], y: p[1], h: p[2], rem: a.T.rem ? remolque(a.ru, a.T.rem, s, p) : null };
    return rects(a.d.tipo, e).map(R => esquinas(R.x, R.y, R.h, R.L + 0.5, R.W + 0.5));
  };
  const zonas = new Map();
  const zona = (i, j) => {
    const k = i.d.id + '|' + j.d.id; if (zonas.has(k)) return zonas.get(k);
    let z = null;
    if (i.ru.entra !== j.ru.entra) {
      const tramo = a => { const o = []; for (let s = a.ru.sLin - a.T.L / 2 - 1; s <= a.ru.sCaja1 + a.T.L / 2 + 8 + (a.T.rem ? a.T.rem.L : 0); s += 0.5) o.push([s, cuerpos(a, s)]); return o; };
      const Ci = tramo(i), Cj = tramo(j);
      for (const [si, ci] of Ci) for (const [sj, cj] of Cj) {
        let toca = false;
        for (const p of ci) for (const q of cj) if (!toca && solapan(p, q)) toca = true;
        if (!toca) continue;
        if (!z) z = { a0: si, a1: si, b0: sj, b1: sj };
        z.a0 = Math.min(z.a0, si); z.a1 = Math.max(z.a1, si); z.b0 = Math.min(z.b0, sj); z.b1 = Math.max(z.b1, sj);
      }
      if (z) { z.a0 -= 0.5; z.a1 += 0.5; z.b0 -= 0.5; z.b1 += 0.5; }
    }
    zonas.set(k, z); zonas.set(j.d.id + '|' + i.d.id, z && { a0: z.b0, a1: z.b1, b0: z.a0, b1: z.a1 });
    return z;
  };
  // ¿Si i sigue adelante estorba a j? (j llega a la zona común antes de que i la deje libre, con «hueco» segundos de margen)
  const amenaza = (i, j, z) => {
    if (j.s > z.b1 || j.ret === 'rojo') return false;
    if (j.choque >= 0) return j.s > z.b0 - 1;
    const vmI = Math.max(i.vJ, 1), vmJ = Math.max(j.v, j.vJ);
    const tIin = tiempo(z.a0 - i.s, i.v, vmI), tIout = tiempo(z.a1 - i.s, i.v, vmI), tJin = tiempo(z.b0 - j.s, j.v, vmJ), tJout = tiempo(z.b1 - j.s, j.v, vmJ);
    return tJin < tIout + (i.d.hueco ?? 2) && tJout + 0.5 > tIin;
  };
  const luzAntes = [null, null, null, null];
  for (let k = 0; k < nT; k++) {
    const t = k * DT;
    for (const a of A) { a.p = pos(a.ru, a.s); a.rem = a.T.rem ? remolque(a.ru, a.T.rem, a.s, a.p) : null; }
    // cambios del semáforo
    if (g.luces) for (let q = 0; q < 4; q++) { const l = g.luz(q, t); if (l && l !== luzAntes[q]) { if (k) eventos.push({ t, tipo: l + q, id: 'sem' }); luzAntes[q] = l; } }
    // choques
    for (let i = 0; i < A.length; i++) for (let j = i + 1; j < A.length; j++) {
      const a = A[i], c = A[j]; if (a.fin || c.fin || (a.choque >= 0 && c.choque >= 0)) continue;
      const ra = rects(a.d.tipo, { x: a.p[0], y: a.p[1], h: a.p[2], rem: a.rem }), rb = rects(c.d.tipo, { x: c.p[0], y: c.p[1], h: c.p[2], rem: c.rem });
      let toca = false;
      for (const p of ra) for (const q of rb) if (solapan(esquinas(p.x, p.y, p.h, p.L, p.W), esquinas(q.x, q.y, q.h, q.L, q.W))) toca = true;
      if (toca) {
        eventos.push({ t, tipo: 'choque', id: a.d.id, con: c.d.id, x: (a.p[0] + c.p[0]) / 2, y: (a.p[1] + c.p[1]) / 2 });
        for (const q of [a, c]) if (q.choque < 0) { q.choque = t; q.v = 0; }
      }
    }
    for (const a of A) {
      a.S[k] = a.s; a.V[k] = a.v; a.AC[k] = a.a;
      if (a.choque >= 0) { a.v = 0; a.a = 0; continue; }
      const r = a.ru, d = a.d;
      let vd = 99;
      for (let q = 0; q <= 40; q += 2) vd = Math.min(vd, Math.sqrt(vlim(a, a.s + q) ** 2 + 2 * b * q));
      let dStop = 1e9;
      const para = (sp) => { if (a.s <= sp + 0.3) { dStop = Math.min(dStop, sp - a.s); vd = Math.min(vd, Math.sqrt(2 * 1.5 * Math.max(0, sp - a.s)) + 0.3); } };
      a.espera = false; a.ret = null;
      const enLinea = a.s <= a.sStop + 0.3;
      // semáforo: rojo, ámbar (para si puede hacerlo con normalidad; anexo I, 4.2.c) y arranque con el verde
      const lz = g.luces ? g.luz(r.entra, t) : null;
      if (lz !== 'ambar') a.ambar = null;
      if (lz && enLinea && !a.lanzado) {
        if (lz === 'rojo' && !d.saltaRojo) { para(a.sStop); a.espera = true; a.ret = 'rojo'; a.tRojo = t; }
        else if (lz === 'ambar') {
          if (a.ambar == null) { a.ambar = d.pasaAmbar || a.sStop - a.s < a.v * a.v / 6.4 ? 'pasa' : 'para'; if (a.ambar === 'pasa') a.lanzado = true; }
          if (a.ambar === 'para') { para(a.sStop); a.espera = true; a.ret = 'rojo'; a.tRojo = t; }
        } else if (lz === 'verde' && a.tRojo != null && t - a.tRojo < (d.reac ?? 0.8) && a.v < 1) { para(a.sStop); a.ret = 'rojo'; }
      }
      if (d.pasaAmbar && a.lanzado && a.s < r.sCaja1) vd = Math.max(vd, d.pasaAmbar / 3.6);
      const vLibre = vd;                                     // lo que pide el recorrido, antes de mirar a nadie
      // stop: detenerse del todo ante la línea, venga alguien o no (señal R-2)
      const conStop = !g.luces && g.senal[r.entra] === 'stop';
      if (conStop && d.stop !== false && !a.hizoStop && enLinea) {
        para(a.sStop); a.espera = true; a.ret = 'stop';
        if (a.v < 0.05 && a.sStop - a.s < 1.2) { a.tStop ??= t; if (t - a.tStop >= (d.pausa ?? 1)) a.hizoStop = true; }
      }
      // ceder el paso: en la línea o, para girar a la izquierda frente a los que vienen de frente, en el centro
      let cediendo = false, cedeCentro = false; const cedL = a.cedL, cedC = a.cedC; a.cedL = a.cedC = false;
      if (d.cede !== false) for (const j of A) {
        if (j === a || j.fin || !debe(a, j)) continue;
        const l = lado(a, j);
        if (d.soloMira && l !== (d.soloMira === 'izq' ? 3 : 1)) continue;
        const z = zona(a, j); if (!z) continue;
        const centro = r.giro === 'izq' && l === 2, sp = centro ? Math.min(a.sCentro, z.a0 - 0.3) : a.sStop;
        if (a.s > sp + 0.3 || sp - a.s > 45) continue;                                         // ya he pasado el sitio de esperar, o aún estoy lejos
        if (!(centro ? cedC : cedL) && sp - a.s < a.v * a.v / 7) continue;                 // ya no puedo parar ahí con normalidad
        if (!amenaza(a, j, z)) continue;
        para(sp); a.espera = true; a.ret = a.ret || 'cede';
        if (centro) cedeCentro = cedeCentro || sp - a.s < 6; else cediendo = cediendo || sp - a.s < 22;   // (para el rótulo: cuando ya se le ve aflojar)
        if (centro) a.cedC = true; else a.cedL = true;
      }
      // paradas marcadas en la escena
      let marcada = false;
      for (const pe of (d.paraEn || [])) { const sp = pe.dLin != null ? r.sLin - pe.dLin : pe.s; if (t < pe.hasta && a.s <= sp + 0.3) { para(sp); marcada = true; } }
      // alguien se me mete (ya está en mi paso, o viene tan lanzado que no va a parar): freno para no llegar hasta él
      if (d.atento !== false) for (const j of A) {
        if (j === a || j.fin || j.ru.entra === r.entra) continue;
        const z = zona(a, j); if (!z || a.s > z.a1 || j.s > z.b1) continue;
        const dentro = j.s > z.b0 - 0.1, lanzado = j.v > 0.5 && z.b0 - j.s < j.v * j.v / 8 + 0.3;
        if (!dentro && !lanzado) continue;
        if (j.choque < 0 && tiempo(z.b1 - j.s, j.v, Math.max(j.v, j.vJ)) + 0.4 < tiempo(z.a0 - a.s, a.v, Math.max(a.v, a.vJ))) continue;   // cuando yo llegue ya se habrá ido
        a.visto[j.d.id] ??= t; if (t - a.visto[j.d.id] < (d.reac ?? 0.4)) continue;
        para(z.a0 - 0.5);
      }
      // no comerse al de delante: se mira a lo largo del propio recorrido (en un giro, lo que hay de frente no es lo que estorba)
      if (d.atento !== false) for (const j of A) {
        if (j === a || j.fin) continue;
        for (const q of [j.p, j.rem]) {
          if (!q || hyp(q[0] - a.p[0], q[1] - a.p[1]) > 45) continue;
          const Lj = (q === j.rem ? j.T.rem.L : j.T.L) / 2 + 0.3, Wj = (q === j.rem ? j.T.rem.W : j.T.W) / 2 + a.T.W / 2 + 0.3, c = Math.cos(q[2]), sn = Math.sin(q[2]);
          for (let m = 0.5; m < a.T.L / 2 + 8 + a.v * 1.8; m += 0.5) {
            const P = pos(r, a.s + m), dx = P[0] - q[0], dy = P[1] - q[1];
            if (Math.abs(dx * c + dy * sn) > Lj || Math.abs(-dx * sn + dy * c) > Wj) continue;
            const hueco = m - a.T.L / 2, dh = Math.abs(Math.atan2(Math.sin(q[2] - P[2]), Math.cos(q[2] - P[2])));
            if (dh > 0.45 && hueco > 3) break;                 // se cruza conmigo y aún está lejos: de eso se ocupan las reglas de arriba
            vd = Math.min(vd, hueco < 1 ? 0 : Math.max(0, j.v * Math.cos(dh)) + (hueco - 3) * 0.5); break;
          }
        }
      }
      a.a = Math.max(vd < vLibre ? -6.5 : -2.5, Math.min(ACEL, (vd - a.v) / 0.7));   // sin nadie delante no se frena fuerte: solo se deja de correr
      if (dStop < 1e8) { // frenada progresiva hasta el punto de parada
        if (dStop < 0.15) a.a = -Math.min(3, a.v / DT);
        else { const nec = a.v * a.v / (2 * dStop); if (nec > 1.0) a.a = Math.max(-6.5, Math.min(a.a, -nec)); }
      }
      const s1 = a.s; a.v = Math.max(0, a.v + a.a * DT); a.s += a.v * DT;
      // sucesos
      const una = (n, cond, ex) => { if (cond && !a.ev[n]) { a.ev[n] = 1; evento(t, n, a, ex); } };
      const cruza = sx => s1 < sx && a.s >= sx;
      una('cede', cediendo);
      una('cedeCentro', cedeCentro);
      una('stop', !!a.hizoStop);
      una('para', (a.espera || marcada) && a.v < 0.15);
      una('seCuela', d.cede === false && cruza(a.sStop - 8));
      una('saltaStop', conStop && !a.hizoStop && cruza(r.sLin));
      una('pasaAmbar', lz === 'ambar' && cruza(r.sLin));
      una('pasaRojo', lz === 'rojo' && cruza(r.sLin));
      una('entra', cruza(r.sLin));
      una('gira', r.giro !== 'recto' && cruza(Math.max(r.sGiro0, r.sLin + 0.5, r.giro === 'izq' ? a.sCentro + 0.6 : 0)), { lado: r.giro });   // a la izquierda: cuando empieza a pisar el sentido contrario
      una('sale', cruza(r.sCaja1));
      una('fuera', cruza(r.sFuera));
      if (a.a < -4.5 && a.v > 2 && !a.ev.frenazo) { a.ev.frenazo = 1; evento(t, 'frenazo', a); }
      if (a.s > r.len + 15) a.fin = true;
    }
  }
  // duración útil
  let dur = 0;
  for (const a of A) {
    let tf = (nT - 1) * DT;
    if (a.choque >= 0) tf = a.choque + 5;
    else for (let k = 0; k < nT; k++) if (a.S[k] > a.ru.sFuera + 25) { tf = k * DT; break; }
    dur = Math.max(dur, tf);
  }
  const ch = eventos.find(e => e.tipo === 'choque'); if (ch) dur = Math.min(dur, ch.t + 5);
  dur = Math.min(dur, (nT - 1) * DT);
  eventos.sort((x, y) => x.t - y.t);
  return { g, actores: A, eventos, dur, nT };
}

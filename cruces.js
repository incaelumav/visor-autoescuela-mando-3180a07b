// cruces.js — cruces en cruz y en T para la línea autoescuela: geometría, recorridos y simulación. Sin three.js.
// Mismo plano que sim.js: x al este, y al norte, en metros. Brazos: 0 este, 1 norte, 2 oeste, 3 sur.
// «Marco del brazo»: a = distancia al centro a lo largo del eje del brazo; b = hacia la izquierda de quien sale
// (los carriles que llegan al cruce están en b > 0 y los que se alejan, en b < 0). Se circula por la derecha.
// Lo usa sim.js (geomDe y simula); los actores y los sucesos tienen la misma forma que los de glorieta.
// Quién cede (PENDIENTE DE REVISAR POR UN PROFESOR DE AUTOESCUELA):
//  · con semáforo en marcha manda el semáforo (RGC art. 133); apagado o en ámbar intermitente, las señales del brazo;
//  · el brazo con stop (R-2) o ceda el paso (R-1) cede a los que no lo tienen, vengan por donde vengan (art. 56.5);
//  · entre iguales, cede el que tiene al otro a su derecha (art. 57.1) y el que gira a la izquierda frente al que
//    viene de frente (art. 74.1). El empate de cuatro a la vez no se resuelve (la norma tampoco): en la escena, uno
//    renuncia con «deja»;
//  · el brazo sin asfaltar («tierra») cede a los asfaltados (art. 57.1.a);
//  · peatones: en un paso de peatones sin semáforo (o con su luz en verde) se les deja pasar, también al que se dispone
//    a cruzar (art. 65.1.a); al que ya está en la calzada se le deja pasar siempre, tenga o no prioridad (arts. 65.1.b
//    y 46.1.a). Fuera de un paso, el peatón espera a que no venga nadie (art. 124.2).
import { DT, TIPOS, pos, rects, preparaRemolque, remolque, esquinas, solapan } from './sim.js';

const hyp = Math.hypot;
const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]];
const BORDE = 0.5;      // del borde del carril al canto del bordillo (el mismo medio metro que deja suelo_cruce.js)

// ---------- Geometría ----------
// c: { forma: 'cruz' | 'T', falta: brazo que no existe en la T (por defecto 1, norte),
//      carriles: 1 | 2 | { eo, ns } (por sentido, en la calle este-oeste y en la norte-sur), w: ancho de carril (3,5 m),
//      senal: ['', 'ceda', '', 'stop'] (señal de cada brazo; '' = ninguna),
//      semaforo: { ciclo: [{ dur, verde: [brazos] }, …], ambar: 3, despeje: 2, t0: 0, modo: 'normal' | 'intermitente' | 'apagado' },
//        (cada fase dura «dur» segundos: verde, después «ambar» segundos de ámbar y «despeje» segundos con todo en rojo)
//      pasos: true | [brazos] (pasos de peatones pintados), rc: radio de las esquinas (5 m), largo: 60,
//      tierra: [brazos] (brazos sin asfaltar: ceden a los asfaltados), flechas: false (no pinta las flechas de carril;
//        para cuando el carril de la derecha se usa de aparcamiento) }
export function geomCruce(c) {
  const w = c.w || 3.5, forma = c.forma === 'T' ? 'T' : 'cruz', falta = forma === 'T' ? (c.falta ?? 1) : -1, rc = c.rc || 5;
  const nc = c.carriles ?? 1, nEO = typeof nc === 'number' ? nc : (nc.eo ?? 1), nNS = typeof nc === 'number' ? nc : (nc.ns ?? 1);
  const n = [nEO, nNS, nEO, nNS], hw = n.map(k => k * w), hay = q => q !== falta;
  const senal = [0, 1, 2, 3].map(q => (hay(q) && c.senal && c.senal[q]) || '');
  const paso = [0, 1, 2, 3].map(q => hay(q) && (c.pasos === true || (Array.isArray(c.pasos) && c.pasos.includes(q))));
  const tierra = [0, 1, 2, 3].map(q => hay(q) && Array.isArray(c.tierra) && c.tierra.includes(q));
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
  // Luz de los peatones del paso del brazo q: en verde mientras tiene verde la calle que no lo cruza de frente (los que
  // giran desde ella se los encuentran cruzando), verde intermitente con su ámbar y rojo el resto. null si no hay luces o paso.
  const luzPeaton = (q, t) => {
    if (!luces || !paso[q]) return null;
    const l = hay((q + 1) % 4) ? luz((q + 1) % 4, t) : luz((q + 3) % 4, t);
    return l === 'verde' ? 'verde' : l === 'ambar' ? 'verdeInt' : 'rojo';
  };
  // Altura del suelo en (x, y): 0 en la calzada y 0,15 m en la acera (el bordillo sube en 0,25 m). No mira las esquinas redondeadas.
  const altura = (x, y) => {
    let m = 1e9;
    for (const q of brazos) { const u = DIRS[q], a = x * u[0] + y * u[1], b = Math.abs(-x * u[1] + y * u[0]) - hw[q] - BORDE; m = Math.min(m, a >= 0 ? Math.max(0, b) : hyp(a, Math.max(0, b))); }
    return 0.15 * Math.max(0, Math.min(1, m / 0.25));
  };
  return {
    tipo: 'cruce', forma, falta, hay, brazos: brazos.length, N: Math.max(nEO, nNS), n, w, hw, rc, caja, aLin, aPaso, senal, paso, sem, luces, luz,
    tierra, flechas: c.flechas !== false, luzPeaton, altura,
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

// ---------- Recorrido a pie: cruzar una calle ----------
// d: { cruza: brazo cuya calzada se cruza, lado: 'der' | 'izq' (de qué acera sale, vista por quien llega al cruce por ese brazo),
//      a: a cuántos metros del centro del cruce se cruza (por defecto, por el medio del paso de peatones si lo hay),
//      llega: 'fuera' (viene por la acera, andando hacia el cruce, y tuerce para cruzar) | 'frente' (viene de frente a la calzada),
//      sigue: 'fuera' (al llegar a la otra acera tuerce y se aleja del cruce) | 'frente' (da dos pasos más y se queda),
//      antes / despues: metros que anda antes de la línea de espera y después de cruzar }
// La línea de espera está en la acera, a 0,6 m del canto del bordillo. Devuelve lo mismo que creaRutaCruce y además: pie, cruza,
// enPaso (cruza por un paso pintado), sLin (línea de espera), sCaja0 / sCaja1 (baja de un bordillo y sube al otro), sFuera.
// Vale también para quien cruza montado en bici o en patinete (tipo 'ciclista' o 'patinete' con este recorrido).
export function creaRutaPie(g, d) {
  const q = d.cruza; if (!g.hay(q)) throw new Error(`cruces.js: no se puede cruzar el brazo ${q}: no existe`);
  const u = DIRS[q], n = [-u[1], u[0]], sg = d.lado === 'izq' ? -1 : 1, borde = g.hw[q] + BORDE, bEsp = borde + 0.6;
  const aC = d.a ?? (g.paso[q] ? g.aPaso[q] + 2 : g.caja[q] + g.rc + 2);
  if (aC < g.caja[q] + g.rc - 0.01) throw new Error('cruces.js: se cruza demasiado cerca de la esquina (a < ' + (g.caja[q] + g.rc).toFixed(1) + ')');
  const llega = d.llega === 'frente' ? 'frente' : 'fuera', sigue = d.sigue === 'frente' ? 'frente' : 'fuera', R = 1.2, k = 0.5523 * R;
  const bAc = bEsp + R + 0.1;                                    // por dónde se anda en la acera
  const P = (a, b) => [u[0] * a + n[0] * b, u[1] * a + n[1] * b], pts = [];
  if (llega === 'frente') pts.push(P(aC, sg * (bEsp + (d.antes ?? 3))));
  else {
    const p0 = P(aC + R, sg * bAc), p3 = P(aC, sg * (bAc - R));
    pts.push(P(aC + R + (d.antes ?? 8), sg * bAc), p0); bez(p0, P(aC + R - k, sg * bAc), P(aC, sg * (bAc - R + k)), p3, 16, pts);
  }
  if (sigue === 'frente') pts.push(P(aC, -sg * (bEsp + (d.despues ?? 1.6))));
  else {
    const p0 = P(aC, -sg * (bAc - R)), p3 = P(aC + R, -sg * bAc);
    pts.push(p0); bez(p0, P(aC, -sg * (bAc - R + k)), P(aC + R - k, -sg * bAc), p3, 16, pts); pts.push(P(aC + R + (d.despues ?? 40), -sg * bAc));
  }
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + hyp(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const len = cum[cum.length - 1], ds = 0.1, nS = Math.floor(len / ds) + 1;
  const X = new Float32Array(nS), Y = new Float32Array(nS), H = new Float32Array(nS);
  for (let i = 0, j = 0; i < nS; i++) {
    const s = i * ds; while (j < cum.length - 2 && cum[j + 1] < s) j++;
    const f = (s - cum[j]) / Math.max(1e-9, cum[j + 1] - cum[j]);
    X[i] = pts[j][0] + (pts[j + 1][0] - pts[j][0]) * f; Y[i] = pts[j][1] + (pts[j + 1][1] - pts[j][1]) * f;
  }
  for (let i = 0; i < nS; i++) { const a = Math.max(0, i - 1), b = Math.min(nS - 1, i + 1); H[i] = Math.atan2(Y[b] - Y[a], X[b] - X[a]); }
  const bDe = i => sg * (X[i] * n[0] + Y[i] * n[1]);            // cuánto falta de calle por delante (positivo en la acera de salida)
  const primero = lim => { for (let i = 0; i < nS; i++) if (bDe(i) <= lim) return i * ds; return (nS - 1) * ds; };
  const sLin = primero(bEsp), sCaja0 = primero(borde), sCaja1 = primero(-borde), sFuera = primero(-bEsp);
  return { X, Y, H, ds, len, nS, ints: [], HR: null, def: d, pie: true, cruza: q, aC, entra: -1, sale: -1, giro: 'recto',
    enPaso: !!g.paso[q] && Math.abs(aC - (g.aPaso[q] + 2)) <= 1.6,
    sLin, sCeda: sLin, sCaja0, sCaja1, sAn0: sCaja0, sAn1: sCaja1, sGiro0: sCaja0, sGiro1: sCaja1, sFuera };
}

// ---------- Vehículo que no se mueve (aparcado, averiado…) ----------
// f: { brazo, a: metros del centro del cruce, carril: en cuál está (0 = junto al eje; por defecto, el de la derecha),
//      sentido: 'llega' | 'sale' (en qué mitad de la calle, mirando hacia donde se circula), b: (en vez de carril) metros a la izquierda del eje }
export function creaRutaFija(g, f) {
  const q = f.brazo; if (!g.hay(q)) throw new Error(`cruces.js: no se puede dejar un vehículo en el brazo ${q}: no existe`);
  const u = DIRS[q], n = [-u[1], u[0]], sale = f.sentido === 'sale', b = f.b ?? (sale ? -1 : 1) * g.w * ((f.carril ?? g.n[q] - 1) + 0.5);
  const h = Math.atan2(sale ? u[1] : -u[1], sale ? u[0] : -u[0]), c = [u[0] * f.a + n[0] * b, u[1] * f.a + n[1] * b];
  const ds = 0.25, nS = 9, len = (nS - 1) * ds, X = new Float32Array(nS), Y = new Float32Array(nS), H = new Float32Array(nS).fill(h);
  for (let i = 0; i < nS; i++) { X[i] = c[0] + Math.cos(h) * (i - 4) * ds; Y[i] = c[1] + Math.sin(h) * (i - 4) * ds; }
  return { X, Y, H, ds, len, nS, ints: [], HR: null, def: f, fijo: true, entra: -2, sale: -2, giro: 'recto',
    sLin: len, sCeda: len, sCaja0: len, sCaja1: len, sAn0: len, sAn1: len, sGiro0: len, sGiro1: len, sFuera: len };
}

// ---------- Simulación ----------
// Actor: { id, nombre, tipo, color, ruta: {…creaRutaCruce}, dLin: metros del centro del vehículo a la línea en t = 0 (o s0),
//   t0: segundos de retraso, v0, vel: { llega, linea, cruza, giro, sale } en km/h (linea = a cuánto llega a la línea quien no tiene prioridad),
//   hueco: segundos de margen que deja al que tiene preferencia (2), reac, paraEn: [{ dLin | s, hasta }],
//   y, para las versiones «mal»: cede: false (no cede), stop: false (no hace el stop), modera: false (no afloja al llegar),
//   soloMira: 'izq' | 'der' (solo vigila ese lado), pasaAmbar: km/h (acelera con el ámbar y entra aunque se ponga rojo),
//   saltaRojo: true, atento: false (no frena por nadie),
//   deja: [ids] (renuncia a su preferencia frente a esos: les deja pasar), frenaTarde: true (cede, pero frenando a última hora),
//   asoma: metros (desde la línea no ve: avanza esos metros muy despacio y es ahí donde cede; con stop, vuelve a parar),
//   bloquea: true (entra en el cruce aunque no quepa al otro lado), cedePie: false (no se anticipa al peatón que va a cruzar: solo
//   reacciona cuando ya lo tiene en la calzada) | 'nunca' (tampoco entonces: le pasa por delante),
//   veA: metros (no ve a los peatones hasta tenerlos a esa distancia: de noche, o tapados por otro vehículo),
//   hastaAcera: true (no arranca hasta que el peatón ha salido de la calzada, no solo de su camino), reac: segundos que tarda en reaccionar }
// Actor a pie (ruta: { cruza, … }, ver creaRutaPie): dLin: metros hasta la línea de espera en t = 0 (negativo: ya está cruzando),
//   vel: { anda: km/h } (4,7), paraEn: [{ dLin, hasta }] (se queda quieto ahí hasta ese segundo),
//   mira: false (se echa a la calzada sin mirar), cruzaEnRojo: true, atento: false (no se para aunque se le eche un coche encima)
// Actor que no se mueve: ruta: { fijo: { brazo, a, carril, sentido } } (ver creaRutaFija).
// Sucesos: cede, cedeCentro (espera en el centro para girar a la izquierda), para, stop (parada del stop hecha), entra (cruza la línea),
//   seCuela, saltaStop, pasaAmbar, pasaRojo, gira (empieza el giro; a la izquierda, cuando se mete en el sentido contrario), sale, fuera, frenazo, choque; y los del semáforo, con id 'sem': verde0, ambar3, rojo1…
//   Nuevos: asoma (pasa la línea muy despacio, hasta donde ya ve), noEntra (espera ante el cruce porque no cabe al otro lado), bloquea (se queda
//   parado dentro del cruce detrás de otro), cedePeaton (afloja para dejar pasar a un peatón), noCedePeaton (se mete en el camino
//   de un peatón que cruza o va a cruzar con prioridad). De quien va a pie: para (espera en el bordillo), entra (baja a la calzada),
//   sale (llega al otro bordillo), fuera (ya está en la otra acera), frenazo (se queda clavado porque se le echa un coche encima).
export function simulaCruce(esc, variante, desf = {}) {
  const g = geomCruce(esc.cruce), b = 2.0, ACEL = 2.0, nT = Math.round((esc.dur || 45) / DT) + 1;
  const A = variante.actores.map(d => {
    const T = TIPOS[d.tipo];
    if (d.ruta.fijo || d.ruta.cruza != null) {      // vehículo que no se mueve, o alguien que cruza la calle a pie
      const fijo = !!d.ruta.fijo, ru = fijo ? creaRutaFija(g, d.ruta.fijo) : creaRutaPie(g, d.ruta), k = 1 / 3.6;
      if (T.rem) preparaRemolque(ru, T.rem);
      const vA = fijo ? 0 : ((d.vel && d.vel.anda) ?? (T.clase === 'persona' ? 4.7 : 15)) * k, v0 = fijo ? 0 : d.v0 != null ? d.v0 * k : vA;
      const s0 = fijo ? ru.len / 2 : ru.sLin - (d.dLin ?? 6) - v0 * ((d.t0 || 0) + (desf[d.id] || 0));
      return { d, T, ru, fijo, pie: !fijo, vA, vL: vA, vP: vA, vJ: vA, vS: vA, s: s0, v: v0, a: 0, choque: -1, fin: false, espera: false, ret: null, p: pos(ru, s0),
        sStop: ru.sLin, sCentro: ru.sLin, visto: {}, entro: !fijo && s0 > ru.sLin + 0.1, S: new Float32Array(nT), V: new Float32Array(nT), AC: new Float32Array(nT), ev: {} };
    }
    const ru = creaRutaCruce(g, d.ruta);
    if (T.rem) preparaRemolque(ru, T.rem);
    const vel = { llega: 40, linea: 20, cruza: 35, giro: ru.giro === 'izq' ? 18 : 15, sale: 40, ...(d.vel || {}) }, k = 1 / 3.6;
    let s0 = d.dLin != null ? ru.sLin - d.dLin : (d.s0 ?? 0);
    const v0 = d.v0 != null ? d.v0 * k : vel.llega * k;
    s0 -= v0 * ((d.t0 || 0) + (desf[d.id] || 0));
    const a = { d, T, ru, vL: vel.llega * k, vP: vel.linea * k, vJ: (ru.giro === 'recto' ? vel.cruza : vel.giro) * k, vS: vel.sale * k, s: s0, v: v0, a: 0,
      choque: -1, fin: false, espera: false, ret: null, p: pos(ru, s0), sStop: ru.sLin - T.L / 2 - 0.4, sCentro: ru.sLin, visto: {},
      S: new Float32Array(nT), V: new Float32Array(nT), AC: new Float32Array(nT), ev: {} };
    // quien no tiene prioridad afloja al llegar (art. 46.1.h)
    a.mod = d.modera !== false && !g.luces && (!!g.senal[ru.entra] || g.tierra[ru.entra] || (g.sinSenales && !g.tierra.some(x => x)));
    a.sCede = a.sStop + (d.asoma || 0);                    // dónde espera para ceder (más adelante que la línea si desde ella no ve)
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
  const rango = a => (g.luces ? 1 : g.senal[a.ru.entra] || g.tierra[a.ru.entra] ? 0 : 1);
  // ¿i tiene que ceder a j? (la norma, sin mirar todavía si se estorban ni cuándo)
  const debe = (i, j) => {
    if (i.d.deja && i.d.deja.includes(j.d.id)) return true;      // le deja pasar con un gesto…
    if (j.d.deja && j.d.deja.includes(i.d.id)) return false;     // …y el otro ya no tiene que esperarle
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
  // Lo mismo entre un vehículo y alguien que cruza a pie: { v0, v1 } en el recorrido del vehículo (dónde pisa el camino del
  // peatón) y { p0, p1 } en el del peatón (dónde está en el camino del vehículo). Se mira el recorrido entero del vehículo.
  const zonasP = new Map();
  const zonaPie = (v, p) => {
    const k = v.d.id + '|' + p.d.id; if (zonasP.has(k)) return zonasP.get(k);
    let z = null; const r = p.ru, cp = [], lejos = v.T.L / 2 + (v.T.rem ? v.T.rem.L + 4 : 0) + p.T.L + 2;
    for (let s = r.sCaja0 - 1; s <= r.sCaja1 + 1; s += 0.2) { const q = pos(r, s); cp.push([s, q, esquinas(q[0], q[1], q[2], p.T.L + 0.5, p.T.W + 0.5)]); }
    for (let s = Math.min(0, v.s); s <= v.ru.len; s += 0.5) {
      const c = pos(v.ru, s); let cu = null;
      for (const [sp, q, e] of cp) {
        if (hyp(q[0] - c[0], q[1] - c[1]) > lejos) continue;
        cu = cu || cuerpos(v, s);
        if (!cu.some(x => solapan(x, e))) continue;
        if (!z) z = { v0: s, v1: s, p0: sp, p1: sp };
        z.v0 = Math.min(z.v0, s); z.v1 = Math.max(z.v1, s); z.p0 = Math.min(z.p0, sp); z.p1 = Math.max(z.p1, sp);
      }
    }
    if (z) { z.v0 -= 0.5; z.v1 += 0.5; z.p0 -= 0.2; z.p1 += 0.2; }
    zonasP.set(k, z); return z;
  };
  // ¿El peatón p tiene prioridad en su paso? (paso pintado sin luces, o con su luz en verde; quien cruza montado no es peatón)
  const prioPie = (p, t) => p.T.clase === 'persona' && p.ru.enPaso && (!g.luces || g.luzPeaton(p.ru.cruza, t) !== 'rojo');
  // Un instante de quien va a pie: anda, espera en el bordillo si no puede cruzar y, ya en la calzada, se clava si se le echa un coche encima.
  const pasoPie = (a, t) => {
    const r = a.ru, d = a.d, s1 = a.s;
    let sPara = 1e9, porCoche = false; a.espera = false; a.ret = null;
    const para = (sp, coche) => { if (a.s <= sp + 0.05 && sp < sPara) { sPara = sp; porCoche = !!coche; } };
    para(r.len - 0.2);
    for (const pe of (d.paraEn || [])) if (t < pe.hasta) para(pe.dLin != null ? r.sLin - pe.dLin : pe.s);
    const coches = A.filter(j => !j.pie && !j.fijo && !j.fin);
    if (!a.entro) {      // en la acera: ¿puede bajar a la calzada?
      let puede = true;
      if (d.mira !== false) {
        if (g.luces && r.enPaso && !d.cruzaEnRojo && g.luzPeaton(r.cruza, t) !== 'verde') puede = false;
        const prio = prioPie(a, t);
        for (const j of coches) {
          if (!puede) break;
          const z = zonaPie(j, a); if (!z || j.s > z.v1 || j.ret === 'rojo' || j.choque >= 0) continue;
          const tLibre = (z.p1 - a.s) / a.vA + 0.4, tJ = tiempo(z.v0 - j.s, j.v, Math.max(j.v, j.vJ));
          if (tJ > tLibre + (prio ? 1 : 2)) continue;                                               // cuando llegue, ya habré pasado (art. 124.1.c y 124.2)
          if (j.v < 0.5 && (prio || j.ret === 'peaton')) continue;                                  // está parado y me deja pasar
          if (prio && j.ret === 'peaton' && j.cedP && j.cedP[d.id]) continue;                       // viene frenando para dejarme pasar
          if (prio && z.v0 - 1 - j.s >= j.v * j.v / 4 + j.v * 0.8) continue;                        // tiene sitio de sobra para parar
          puede = false;
        }
      }
      if (!puede) { para(r.sLin); a.espera = true; a.ret = 'acera'; }
      else if (a.s >= r.sLin - 0.3) a.entro = true;
      if (a.s > r.sLin + 0.1) a.entro = true;
    } else if (d.atento !== false && a.s < r.sCaja1) for (const j of coches) {      // en la calzada: no meterse delante del que no va a parar
      const z = zonaPie(j, a); if (!z || j.s > z.v1 || a.s >= z.p0 - 0.05 || j.v < 1) continue;
      if (tiempo(z.v0 - j.s, j.v, Math.max(j.v, j.vJ)) > (z.p1 - a.s) / a.vA + 0.3) continue;
      const sitio = z.v0 - 1 - j.s; if (sitio > 0 && j.v * j.v / (2 * sitio) < 3.8) continue;    // aún puede parar sin apuros
      para(z.p0 - 0.25, true);
    }
    let vd = a.vA;
    if (sPara < 1e8) vd = Math.min(vd, Math.sqrt(2 * (porCoche ? 4 : 1.2) * Math.max(0, sPara - a.s)));
    const susto = porCoche && a.v > 0.3 * a.vA && sPara - a.s < Math.max(1.2, a.v * a.v / 3);       // tiene que clavarse (le queda paso y medio)
    a.a = Math.max(porCoche ? -5 : -2, Math.min(1.5, (vd - a.v) / 0.25));
    a.v = Math.max(0, a.v + a.a * DT); if (sPara - a.s < 0.03) a.v = 0;
    a.s += a.v * DT;
    const una = (n, cond) => { if (cond && !a.ev[n]) { a.ev[n] = 1; evento(t, n, a); } };
    const cruza = sx => s1 < sx && a.s >= sx;
    una('para', a.espera && a.v < 0.05);
    una('entra', cruza(r.sCaja0));
    una('sale', cruza(r.sCaja1));
    una('fuera', cruza(r.sFuera));
    una('frenazo', susto);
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
      if (a.choque >= 0 || a.fijo) { a.v = 0; a.a = 0; continue; }
      if (a.pie) { pasoPie(a, t); continue; }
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
      // desde la línea no se ve: se avanza muy despacio hasta donde sí (con stop, segunda parada obligada: ficha de la señal R-2)
      if (d.asoma && a.s <= a.sCede + 0.3) {
        if (!a.hizoAsoma) vd = Math.min(vd, Math.sqrt(1.96 + 3 * Math.max(0, a.sStop - 3 - a.s)));
        if (conStop && a.hizoStop && !a.hizoAsoma) {
          para(a.sCede); a.espera = true;
          if (a.v < 0.05 && a.sCede - a.s < 1.2) { a.tAsoma ??= t; if (t - a.tAsoma >= (d.pausa ?? 1)) a.hizoAsoma = true; }
        } else if (!conStop && a.sCede - a.s < 0.5) a.hizoAsoma = true;
      }
      if (d.cede !== false) for (const j of A) {
        if (j === a || j.fin || j.pie || j.fijo || !debe(a, j)) continue;
        const l = lado(a, j);
        if (d.soloMira && l !== (d.soloMira === 'izq' ? 3 : 1)) continue;
        const z = zona(a, j); if (!z) continue;
        const centro = r.giro === 'izq' && l === 2, sp = centro ? Math.min(a.sCentro, z.a0 - 0.3) : a.sCede;
        if (a.s > sp + 0.3 || sp - a.s > 45) continue;                                         // ya he pasado el sitio de esperar, o aún estoy lejos
        if (d.frenaTarde && !cedL && sp - a.s > a.v * a.v / 10.4) continue;                // cede, pero no toca el freno hasta última hora
        if (!(centro ? cedC : cedL) && sp - a.s < a.v * a.v / (d.frenaTarde ? 13 : 7)) continue;   // ya no puedo parar ahí con normalidad
        if (!amenaza(a, j, z)) continue;
        para(sp); a.espera = true; a.ret = a.ret || 'cede';
        if (centro) cedeCentro = cedeCentro || sp - a.s < 6; else cediendo = cediendo || sp - a.s < 22;   // (para el rótulo: cuando ya se le ve aflojar)
        if (centro) a.cedC = true; else a.cedL = true;
      }
      // peatones: se deja pasar al que cruza (tenga o no prioridad: arts. 65.1.b y 46.1.a) y al que va a cruzar por su paso (art. 65.1.a)
      let cedePie = false; const cedP = a.cedP || {}, noCede = []; a.cedP = {};
      for (const p of A) {
        if (!p.pie || p.fin) continue;
        const z = zonaPie(a, p), pFin = z && d.hastaAcera ? Math.max(z.p1, p.ru.sCaja1) : z && z.p1;      // hastaAcera: no arranca hasta que el peatón pisa la otra acera
        if (!z || a.s > z.v1 || p.s > pFin) continue;
        if (d.veA && z.v0 - a.s > d.veA) continue;                                             // todavía no lo ve
        const enCalzada = p.entro && p.s > p.ru.sLin + 0.1, prio = prioPie(p, t), vaACruzar = prio && !enCalzada && p.s > p.ru.sLin - 4 && !(g.luces && g.luzPeaton(p.ru.cruza, t) !== 'verde');
        if (!enCalzada && !vaACruzar) continue;
        // dónde se espera: ante la línea si el paso está entre ella y el cruce; para girar a la izquierda, en el centro (sin estorbar); si no, un metro antes
        let sp = z.v0 - 1;
        if (p.ru.cruza === r.entra && z.v0 < r.sCaja0 + a.T.L / 2 && sp > a.sStop - 6) sp = Math.min(sp, a.sStop);
        if (r.giro === 'izq' && sp > a.sCentro && a.s <= a.sCentro + 0.3) sp = a.sCentro;
        // cedePie: false = no se anticipa al que va a cruzar (solo reacciona cuando ya lo tiene en la calzada); 'nunca' = tampoco entonces
        const nunca = d.atento === false || d.cedePie === 'nunca';
        if (nunca || (!enCalzada && d.cedePie === false)) { noCede.push(sp); continue; }
        const tA = tiempo(z.v0 - a.s, a.v, Math.max(a.v, a.vJ));
        if (enCalzada) {
          if (!cedP[p.d.id]) {
            if (p.choque < 0 && (pFin - p.s) / Math.max(p.v, 0.6 * p.vA) + 0.7 < tA) continue;      // cuando yo llegue ya habrá salido de mi camino
            a.visto[p.d.id] ??= t; if (t - a.visto[p.d.id] < (d.reac ?? 0.4)) continue;
          }
        } else if (!cedP[p.d.id]) {
          if (sp - a.s < a.v * a.v / 7) continue;                                                  // ya no puedo parar con normalidad: el peatón espera (art. 124.1.c)
          if (tiempo(z.v1 - a.s, a.v, Math.max(a.v, a.vJ)) + 1.5 < (z.p0 - p.s) / p.vA) continue;  // habré pasado mucho antes de que llegue a mi carril
        }
        para(sp); a.espera = true; a.ret = a.ret || 'peaton'; a.cedP[p.d.id] = 1; cedePie = cedePie || sp - a.s < 22;
      }
      // no entrar en el cruce si al otro lado no cabe el vehículo entero (art. 59.1)
      let noEntra = false; a.tras = null;
      if (d.bloquea !== true && d.atento !== false && a.s <= a.sStop + 0.3 && a.sStop - a.s < 30) {
        const fondo = g.paso[r.sale] ? g.aPaso[r.sale] + 4.3 - g.caja[r.sale] : 0, s0 = r.sCaja1 + fondo;      // pasado el cruce y, si lo hay, el paso de peatones
        for (const j of A) {
          if (j === a || j.fin || j.pie || j.v > 1.5 || j.choque >= 0 || noEntra) continue;      // (de los que han chocado se ocupa la regla de más abajo)
          for (const q of [j.p, j.rem]) {
            if (!q || noEntra) continue;
            const Lj = (q === j.rem ? j.T.rem.L : j.T.L) / 2 + 0.3, Wj = (q === j.rem ? j.T.rem.W : j.T.W) / 2 + 0.6, c = Math.cos(q[2]), sn = Math.sin(q[2]);
            for (let m = r.sCaja0; m < s0 + a.T.L + 1.5; m += 0.5) {
              const P = pos(r, m), dx = P[0] - q[0], dy = P[1] - q[1];
              if (Math.abs(dx * c + dy * sn) <= Lj && Math.abs(-dx * sn + dy * c) <= Wj) { noEntra = true; break; }
            }
          }
        }
        if (noEntra) { para(a.sStop); a.espera = true; a.ret = a.ret || 'atasco'; }
      }
      // paradas marcadas en la escena
      let marcada = false;
      for (const pe of (d.paraEn || [])) { const sp = pe.dLin != null ? r.sLin - pe.dLin : pe.s; if (t < pe.hasta && a.s <= sp + 0.3) { para(sp); marcada = true; } }
      // alguien se me mete (ya está en mi paso, o viene tan lanzado que no va a parar): freno para no llegar hasta él
      if (d.atento !== false) for (const j of A) {
        if (j === a || j.fin || j.pie || j.fijo || j.ru.entra === r.entra) continue;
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
            if (hueco < 4 && j.v < 0.3 && j.choque < 0 && !j.pie) a.tras = j;      // parado detrás de otro que no se mueve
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
      una('asoma', !!d.asoma && a.s > a.sStop + 0.6 && (!conStop || !!a.hizoStop));                // empieza a asomarse, pasada la línea
      una('cedePeaton', cedePie);
      una('noCedePeaton', noCede.some(cruza));
      una('noEntra', noEntra && a.v < 0.15);
      // parado dentro del cruce detrás de otro que no se mueve (no cuenta el que espera en el centro para girar a la izquierda)
      if (a.tras && a.v < 0.1 && !a.cedC && a.s > r.sCaja0 - a.T.L / 2 && a.s < r.sCaja1 + a.T.L / 2) { a.tBloq ??= t; una('bloquea', t - a.tBloq >= 1.5); } else a.tBloq = null;
      if (a.a < -4.5 && a.v > 2 && !a.ev.frenazo) { a.ev.frenazo = 1; evento(t, 'frenazo', a); }
      if (a.s > r.len + 15) a.fin = true;
    }
  }
  // duración útil
  let dur = 0;
  for (const a of A) {
    let tf = (nT - 1) * DT;
    if (a.fijo) tf = 0;
    else if (a.choque >= 0) tf = a.choque + 5;
    else for (let k = 0; k < nT; k++) if (a.S[k] > a.ru.sFuera + (a.pie ? Math.min(2, a.ru.len - a.ru.sFuera - 0.5) : 25)) { tf = k * DT; break; }
    dur = Math.max(dur, tf);
  }
  const ch = eventos.find(e => e.tipo === 'choque'); if (ch) dur = Math.min(dur, ch.t + 5);
  dur = Math.min(dur, (nT - 1) * DT);
  eventos.sort((x, y) => x.t - y.t);
  return { g, actores: A, eventos, dur, nT };
}

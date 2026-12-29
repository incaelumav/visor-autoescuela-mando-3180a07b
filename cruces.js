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
//    y 46.1.a). Fuera de un paso, el peatón espera a que no venga nadie (art. 124.2);
//  · ciclistas: el vehículo de motor que gira para entrar en otra calle deja pasar al ciclista que lleva al lado y sigue
//    recto (art. 64.2.b); en un paso para ciclistas (marca M-4.4) se les deja pasar (art. 64.2.a); y si van en grupo y el
//    primero ya ha entrado en el cruce, pasan todos (art. 64.2.c). Detrás de una bici, en el mismo carril, 5 m (art. 153.4);
//  · vehículos prioritarios (ambulancia o policía con sus señales: art. 68.2): los demás les facilitan el paso aunque
//    tengan verde o preferencia (art. 69); ellos pueden pasar en rojo o sin prioridad, pero muy despacio y solo cuando
//    los demás se han parado o les dejan (art. 67.2). Sin señales (urgencia: false) son un vehículo más. Quien va a pie
//    no baja a la calzada mientras se acerca uno (art. 122.5).
import { conCorte } from './corte_suelo.js?v=0bb116a565';
import { DT, TIPOS, velCalle, avisaConTiempo, pos, rects, preparaRemolque, remolque, largoRem, medDe, esquinas, solapan } from './sim.js?v=0bb116a565';

const hyp = Math.hypot;
const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]];
const veAhora = (v, t) => { if (!Array.isArray(v)) return v; let m = v[0][1]; for (const [s, k] of v) if (t >= s) m = k; return m; };      // metros que alcanza a ver: un número o [[desde el segundo, metros], …]
const BORDE = 0.5;      // del borde del carril al canto del bordillo (el mismo medio metro que deja suelo_cruce.js)

// ---------- Geometría ----------
// c: { forma: 'cruz' | 'T', falta: brazo que no existe en la T (por defecto 1, norte),
//      carriles: 1 | 2 | { eo, ns } (por sentido, en la calle este-oeste y en la norte-sur), w: ancho de carril (3,5 m),
//      senal: ['', 'ceda', '', 'stop'] (señal de cada brazo; '' = ninguna),
//      semaforo: { ciclo: [{ dur, verde: [brazos] }, …], ambar: 3, despeje: 2, t0: 0, modo: 'normal' | 'intermitente' | 'apagado' },
//        (cada fase dura «dur» segundos: verde, después «ambar» segundos de ámbar y «despeje» segundos con todo en rojo)
//      pasos: true | [brazos] (pasos de peatones pintados), rc: radio de las esquinas (5 m), largo: 60,
//      mojado: true (con el suelo mojado, frenando a fondo se frena menos: 4,4 m/s² en vez de 6,5),
//      tierra: [brazos] (brazos sin asfaltar: ceden a los asfaltados), flechas: false (no pinta las flechas de carril;
//        para cuando el carril de la derecha se usa de aparcamiento),
//      bici: true | 'eo' | 'ns' (carril bici pintado a la derecha de cada sentido de esa calle; ancho wb, 1,5 m; se circula por él
//        con cEnt: 'bici'), pasoBici: [brazos] (en vez de paso de peatones, paso para ciclistas, marca M-4.4: quien lo cruza en
//        bici tiene prioridad), avanza: true | [brazos] (con semáforo: zona de espera adelantada para bicis; los coches paran
//        5 m antes), unico: [brazos] (calle de sentido único que ENTRA al cruce por ese brazo y sale por el de enfrente: no se
//        pinta el eje; quien va por su mitad izquierda lleva bEnt negativo), farolas: [esquinas] (de noche solo se encienden las
//        de esas esquinas; la k está entre el brazo k y el siguiente; sin el campo, todas),
//      soloLlega: [brazos] (de sentido único hacia el cruce solo ese brazo; el de enfrente sigue siendo de doble sentido), lugar: nombre en lugares.js (cruce real),
//      plataforma: true (plataforma única: calzada y acera al mismo nivel, sin bordillos ni marcas; quien va a pie tiene prioridad en toda la calle, como en
//        una zona S-47, y la escena lleva esa señal; el pavimento lo dibuja piezas_n_peatones.js),
//      biciDoble: brazo (vía ciclista de dos sentidos por la acera de ese lado de la calle, que corta ese brazo por un paso para ciclistas; ver piezas_n_dosruedas.js) }
export function geomCruce(c) {
  const w = c.w || 3.5, forma = c.forma === 'T' ? 'T' : 'cruz', falta = forma === 'T' ? (c.falta ?? 1) : -1, rc = c.rc || 5;
  const nc = c.carriles ?? 1, nEO = typeof nc === 'number' ? nc : (nc.eo ?? 1), nNS = typeof nc === 'number' ? nc : (nc.ns ?? 1);
  const n = [nEO, nNS, nEO, nNS], hay = q => q !== falta, wb = c.wb || 1.5;
  const bici = [0, 1, 2, 3].map(q => c.bici === true || c.bici === (q % 2 ? 'ns' : 'eo'));
  const hw = n.map((k, q) => k * w + (bici[q] ? wb : 0));
  const pasoBici = [0, 1, 2, 3].map(q => hay(q) && ((Array.isArray(c.pasoBici) && c.pasoBici.includes(q)) || c.biciDoble === q));
  const unico = [0, 1, 2, 3].map(q => (c.soloLlega && c.soloLlega.includes(q) ? 'llega' : !Array.isArray(c.unico) ? '' : c.unico.includes(q) ? 'llega' : c.unico.includes((q + 2) % 4) ? 'sale' : ''));
  const senal = [0, 1, 2, 3].map(q => (hay(q) && c.senal && c.senal[q]) || '');
  const paso = [0, 1, 2, 3].map(q => hay(q) && (c.pasos === true || (Array.isArray(c.pasos) && c.pasos.includes(q)) || pasoBici[q]));
  const tierra = [0, 1, 2, 3].map(q => hay(q) && Array.isArray(c.tierra) && c.tierra.includes(q));
  let sem = null;
  if (c.semaforo) {
    const s = c.semaforo, ciclo = s.ciclo || [{ dur: 20, verde: [1, 3] }, { dur: 20, verde: [0, 2] }];
    sem = { ciclo, ambar: s.ambar ?? 3, despeje: s.despeje ?? 2, t0: s.t0 || 0, modo: s.modo || 'normal', ...(s.sinPoste ? { sinPoste: s.sinPoste } : {}), T: ciclo.reduce((x, f) => x + f.dur, 0), brazos: [0, 1, 2, 3].filter(hay) };
  }
  const luces = !!sem && sem.modo === 'normal';
  // caja: del centro al borde de la calzada que cruza, medido a lo largo del brazo. aLin: eje de la línea de detención o de ceda
  // (también donde no se pinta, en los cruces sin señales: es donde se detiene quien tiene que ceder).
  const caja = [0, 1, 2, 3].map(q => hw[(q + 1) % 4]);
  const aPaso = [0, 1, 2, 3].map(q => (paso[q] ? caja[q] + rc : 0));          // dónde empieza el paso de peatones (4 m de ancho), pasada la esquina
  const aLinBici = [0, 1, 2, 3].map(q => (paso[q] ? aPaso[q] + 4.8 : caja[q] + (sem ? 2 : 1.5)) + ((c.retrasa && c.retrasa[q]) || 0));      // la línea de siempre (con zona adelantada, la de las bicis)
  const avanza = [0, 1, 2, 3].map(q => hay(q) && !!sem && (c.avanza === true || (Array.isArray(c.avanza) && c.avanza.includes(q))));
  const aLin = aLinBici.map((a, q) => a + (avanza[q] ? 5 : 0));
  // Luz del semáforo del brazo q en el instante t: 'verde' | 'ambar' | 'rojo' | 'ambarInt' | 'apagado' | null (no hay semáforo)
  const luz = (q, t) => {
    if (!sem || !hay(q)) return null;
    if (sem.modo === 'intermitente') return 'ambarInt';
    if (sem.modo === 'apagado') return 'apagado';
    let x = (((t + sem.t0) % sem.T) + sem.T) % sem.T;
    for (const f of sem.ciclo) {
      if (x < f.dur && f.sigue && f.sigue.includes(q)) return 'verde';      // sigue: [brazos] que continúan en verde en la fase siguiente (sin pasar por el ámbar)
      if (x < f.dur) return !f.verde.includes(q) ? 'rojo' : x < f.dur - sem.ambar - sem.despeje ? 'verde' : x < f.dur - sem.despeje ? 'ambar' : 'rojo';
      x -= f.dur;
    }
    return 'rojo';
  };
  // Flecha verde de giro (semaforo.flecha: [{ brazo, gira: 'der' | 'izq', verde: [[t0, t1], …] en segundos de la escena }]): quien gira hacia ese lado puede
  // hacerlo aunque su semáforo esté en rojo, dejando pasar a los que circulan por el carril al que se incorpora (anexo I, 4.2.g). Quién cede lo pone la escena.
  const flechas = c.semaforo && c.semaforo.flecha, flechaVerde = flechas ? (q, giro, t) => flechas.some(f => f.brazo === q && f.gira === giro && f.verde.some(([a, z]) => t >= a && t < z)) : null;
  const brazos = [0, 1, 2, 3].filter(hay);
  // Agente que regula el tráfico (cruce.agente): { fases: [{ t: segundo en que empieza, gesto: 'alto' (brazo levantado verticalmente) | 'brazos'
  //   (brazos extendidos horizontalmente) | null, eje: 'EO' | 'NS' (hacia dónde señalan los brazos), baja: segundos después baja los brazos sin cambiar
  //   de postura }], x, y: dónde está de pie (0, 0) }. orden(q, t) = lo que manda a quien llega por el brazo q: 'rojo' (detenerse), 'ambar' (el primer
  // instante de la orden: quien ya no puede parar con seguridad sigue), 'verde' (los brazos no le cortan el paso) o null (sin orden: vale el semáforo).
  // Reglamento General de Circulación, anexo I, 1.1.a y 1.1.b, y art. 133.1.a (las señales del agente van antes que el semáforo).
  const agente = c.agente ? { x: c.agente.x ?? 0, y: c.agente.y ?? 0, fases: [...c.agente.fases].sort((a, b) => a.t - b.t) } : null;
  if (agente) {
    agente.fase = t => { let f = null; for (const x of agente.fases) if (t >= x.t) f = x; return f; };
    const manda = (f, q) => (!f || !f.gesto ? null : f.gesto === 'alto' ? 'rojo' : (q % 2 === 0) === (f.eje !== 'NS') ? 'verde' : 'rojo');
    agente.orden = (q, t) => { const f = agente.fase(t), o = manda(f, q); return o === 'rojo' && f.t > 0 && t - f.t < 0.3 && manda(agente.fase(f.t - 0.01), q) !== 'rojo' ? 'ambar' : o; };
  }
  // Luz de los peatones del paso del brazo q: en verde mientras tiene verde la calle que no lo cruza de frente (los que
  // giran desde ella se los encuentran cruzando), verde intermitente con su ámbar y rojo el resto. null si no hay luces o paso.
  const luzPeaton = (q, t) => {
    if (!luces || !paso[q]) return null;
    const l = hay((q + 1) % 4) ? luz((q + 1) % 4, t) : luz((q + 3) % 4, t);
    return l === 'verde' ? 'verde' : l === 'ambar' ? 'verdeInt' : 'rojo';
  };
  // Altura del suelo en (x, y): 0 en la calzada y 0,15 m en la acera (el bordillo sube en 0,25 m). No mira las esquinas redondeadas.
  const RA = c.rasante, rasZ = x => { const t = Math.max(0, Math.min(1, (RA.x0 - x) / (RA.x0 - RA.x1))); return RA.z * t * t * (3 - 2 * t); }, rasY = x => { const l = RA.y0; let i = 1; while (i < l.length - 1 && l[i][0] > x) i++; const [a, b] = [l[i - 1], l[i]]; return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); }, enRas = (x, y) => x < RA.x0 && y > rasY(x);      // ramales en cuesta de un lugar real (lugar_gandia.js)
  const altura = RA ? (x, y) => (enRas(x, y) ? rasZ(x) : 0) : c.propia ? () => 0 : c.plataforma ? () => 0.02 : (x, y) => {
    let m = 1e9;
    for (const q of brazos) { const u = DIRS[q], a = x * u[0] + y * u[1], b = Math.abs(-x * u[1] + y * u[0]) - hw[q] - BORDE; m = Math.min(m, a >= 0 ? Math.max(0, b) : hyp(a, Math.max(0, b))); }
    return 0.15 * Math.max(0, Math.min(1, m / 0.25));
  };
  return {
    tipo: 'cruce', forma, falta, hay, brazos: brazos.length, N: Math.max(nEO, nNS), n, w, hw, rc, caja, aLin, aPaso, senal, paso, sem, luces, luz,
    tierra, ...(c.lugar ? { lugar: c.lugar } : {}), flechas: c.flechas !== false, ...(c.marcas === false || c.plataforma ? { marcas: false } : {}), ...(c.plataforma ? { plataforma: true } : {}), ...(c.biciDoble != null ? { biciDoble: c.biciDoble } : {}), ...(c.pintado ? { pintado: c.pintado } : {}), ...(c.avanzaMotos ? { avanzaMotos: true } : {}), luzPeaton, altura, bici, wb, pasoBici, avanza, aLinBici, unico, ...(agente ? { agente } : {}), ...(flechaVerde ? { flechaVerde, flechasVerdes: flechas } : {}), ...(Array.isArray(c.farolas) ? { farolas: c.farolas } : {}),
    sinSenales: !luces && senal.every(x => !x), ...(RA ? { cabeceoEn: (x, y, h) => (enRas(x, y) ? Math.atan((rasZ(x + 0.5) - rasZ(x - 0.5)) * Math.cos(h)) : 0) } : {}),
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
//      intDesde: metros antes de la línea a los que pone el intermitente (30), desde / hasta: largo de las rectas,
//      cEnt / cSal: 'bici' = por el carril bici (cruce con bici), bEnt / bSal: (en vez de cEnt / cSal) metros desde el eje de la
//        calle a los que va: por el borde del carril, entre dos filas de coches… (negativo: por la otra mitad, en una calle de
//        sentido único); yendo recto, si solo se da bEnt se sale a la misma distancia,
//      lat: [[dLin, m], [dLin, m], …] = desplazamientos a un lado a lo largo del recorrido: a dLin metros de la línea (negativo:
//        pasada la línea) va m metros a la derecha de su sitio (negativo: a la izquierda); entre dos puntos seguidos pasa
//        suavemente de uno a otro. Sirve para cambiar de carril, apartarse a un lado, abrirse antes de girar… }
// adelantada: true = para en la línea de las bicis de la zona de espera adelantada (lo pone simulaCruce a bicis y patinetes).
// Devuelve lo mismo que creaRuta de sim.js (X, Y, H, ds, len, nS, ints, sCeda, sFuera…) y además: entra, sale, giro,
// sLin (centro del vehículo sobre la línea de detención), sCaja0 / sCaja1 (entra y sale de la zona de cruce), sGiro0 / sGiro1,
// y, si hay desplazamientos, sLat0 / sLat1 (empieza y acaba el primero) y latM (cuántos metros y hacia dónde).
export function creaRutaCruce(g, d, adelantada) {
  const q = d.entra, giro = d.gira === 'izq' || d.gira === 'der' ? d.gira : 'recto', qs = (q + (giro === 'der' ? 1 : giro === 'izq' ? 3 : 2)) % 4;
  if (!g.hay(q) || !g.hay(qs)) throw new Error(`cruces.js: el recorrido del brazo ${q} al ${qs} usa un brazo que no existe`);
  const u = DIRS[q], n = [-u[1], u[0]], uo = DIRS[qs], no = [-uo[1], uo[0]];
  const cE = d.cEnt ?? (giro === 'izq' ? 0 : g.n[q] - 1);
  const cS = d.cSal ?? (giro === 'izq' ? 0 : giro === 'der' ? g.n[qs] - 1 : cE === 'bici' ? (g.bici[qs] ? 'bici' : g.n[qs] - 1) : Math.min(cE, g.n[qs] - 1));
  const bDe = (c, k) => (c === 'bici' ? g.n[k] * g.w + g.wb / 2 : g.w * (c + 0.5));
  const dE = d.bEnt ?? bDe(cE, q), dS = d.bSal ?? (giro === 'recto' && d.bEnt != null ? d.bEnt : bDe(cS, qs));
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
  const rumbos = () => { for (let i = 0; i < nS; i++) { const a = Math.max(0, i - 1), b = Math.min(nS - 1, i + 1); H[i] = Math.atan2(Y[b] - Y[a], X[b] - X[a]); } };
  rumbos();
  const aE = i => X[i] * u[0] + Y[i] * u[1], aS = i => X[i] * uo[0] + Y[i] * uo[1];
  const primero = (cond, i0 = 0) => { for (let i = i0; i < nS; i++) if (cond(i)) return i; return nS - 1; };
  const aL = adelantada && g.avanza[q] ? g.aLinBici[q] : g.aLin[q];
  const iLin = primero(i => aE(i) <= aL), iC0 = primero(i => aE(i) <= g.caja[q]), iC1 = primero(i => aS(i) >= g.caja[qs], iC0), iF = primero(i => aS(i) >= g.Rout + 0.3, iC1);
  const sLin = iLin * ds, sCaja0 = iC0 * ds, sCaja1 = iC1 * ds, sFuera = iF * ds;
  const sGiro0 = giro === 'recto' ? sCaja0 : cum[1], sGiro1 = giro === 'recto' ? sCaja1 : cum[iG1];
  const ints = [], mans = [], extra = {};
  // desplazamientos a un lado: cada punto se corre a la derecha de su rumbo lo que toque a esa altura del recorrido
  if (Array.isArray(d.lat) && d.lat.length) {
    const K = d.lat.map(p => [sLin - p[0], p[1]]).sort((a, b) => a[0] - b[0]), m = K.length - 1;
    const de = s => {
      if (s <= K[0][0]) return K[0][1]; if (s >= K[m][0]) return K[m][1];
      let j = 0; while (j < m - 1 && K[j + 1][0] < s) j++;
      const t = (s - K[j][0]) / Math.max(1e-6, K[j + 1][0] - K[j][0]);
      return K[j][1] + (K[j + 1][1] - K[j][1]) * t * t * (3 - 2 * t);
    };
    for (let i = 0; i < nS; i++) { const o = de(i * ds); if (o) { X[i] += Math.sin(H[i]) * o; Y[i] -= Math.cos(H[i]) * o; } }
    rumbos();
    for (let j = 0; j < m; j++) {
      const dm = K[j + 1][1] - K[j][1]; if (Math.abs(dm) < 0.05) continue;
      if (extra.sLat0 == null) { extra.sLat0 = K[j][0]; extra.sLat1 = K[j + 1][0]; extra.latM = dm; }
      if (Math.abs(dm) >= 1) {
        const lado = dm > 0 ? 'der' : 'izq', i = d.int !== false && d.intLat !== false ? { a: K[j][0] - 10, b: K[j + 1][0] + 1, lado } : null; if (i) ints.push(i);
        mans.push({ a: K[j][0], b: K[j + 1][0], lado, tipo: 'lado', m: Math.abs(dm), i });      // avisaConTiempo (sim.js) lo enciende antes si con diez metros no llega a tres segundos
      }
    }
  }
  if (giro !== 'recto' && d.int !== false) ints.push({ a: sLin - (d.intDesde ?? 30), b: sGiro1 + 3, lado: giro });
  if (giro !== 'recto') mans.push({ a: sGiro0, b: sGiro1, lado: giro, tipo: 'giro', i: d.int !== false ? ints.at(-1) : null });
  return { X, Y, H, ds, len, nS, ints, mans, HR: null, def: d, entra: q, sale: qs, giro, cEnt: cE, cSal: cS, bEnt: dE, bSal: dS,
    sLin, sCeda: sLin, sCaja0, sCaja1, sAn0: sCaja0, sAn1: sCaja1, sGiro0, sGiro1, sFuera, ...extra };
}

// ---------- Maniobra libre: un recorrido hecho de tramos, también marcha atrás ----------
// f: { brazo, a: metros del centro del cruce al empezar, carril | b: en qué carril (0 = junto al eje) o a cuántos metros del eje
//      (como en creaRutaFija), sentido: 'llega' | 'sale' (hacia dónde mira al empezar),
//      pasos: [{ m: metros de este tramo, giro: grados que gira el vehículo en él (positivo, a la izquierda; 0 = recto),
//               atras: true (marcha atrás), ab: (tramo recto) acaba a esos metros del eje del brazo, con el signo de «b»,
//               v: km/h (20; marcha atrás, 8), int: 'izq' | 'der' (intermitente), hasta: segundo antes del cual no lo empieza,
//               frena: m/s² con los que baja a la velocidad de este tramo (1,5; 5 es un frenazo),
//               acel: m/s² con los que acelera en este tramo (2; marcha atrás, 1,2: pisar el pedal que no es, 4),
//               pausa: segundos parado antes de empezarlo, mira: true (no lo empieza mientras venga alguien a quien estorbaría,
//               ni en este tramo ni en los siguientes hasta el que lleve finMira), suceso: nombre del suceso al empezarlo }],
//      quedaParado: true (al acabar el último tramo se queda ahí; si no, sigue recto y se aleja) }
// Entre un tramo hacia delante y otro marcha atrás (y al revés) el vehículo se detiene. En marcha atrás el recorrido sigue
// creciendo y el rumbo es el del vehículo (no el del movimiento). Devuelve lo mismo que creaRutaCruce y además: libre, pasos,
// sP (dónde empieza cada tramo; el último valor es el final).
export function creaRutaLibre(g, f) {
  const q = f.brazo; if (!g.hay(q)) throw new Error(`cruces.js: no se puede maniobrar en el brazo ${q}: no existe`);
  const u = DIRS[q], n = [-u[1], u[0]], sale = f.sentido === 'sale', b0 = f.b ?? (sale ? -1 : 1) * g.w * ((f.carril ?? g.n[q] - 1) + 0.5);
  let x = u[0] * f.a + n[0] * b0, y = u[1] * f.a + n[1] * b0, h = Math.atan2(sale ? u[1] : -u[1], sale ? u[0] : -u[0]);
  const pts = [[x, y, h]], sP = [0], PASO = 0.125; let largo = 0;
  for (const p of f.pasos) {
    const k = 2 * Math.max(1, Math.round(p.m / (2 * PASO))), dl = PASO, sg = p.atras ? -1 : 1;      // (cada tramo se redondea a un múltiplo de 0,25 m)
    if (p.ab != null) {      // recta que acaba a otra distancia del eje: se va corriendo de lado poco a poco
      const bIni = x * n[0] + y * n[1], h0 = h, ux = Math.cos(h0) * sg, uy = Math.sin(h0) * sg, x0 = x, y0 = y;
      for (let i = 1; i <= k; i++) {
        const t = i / k, o = (p.ab - bIni) * t * t * (3 - 2 * t), xa = x, ya = y;
        x = x0 + ux * dl * i + n[0] * o; y = y0 + uy * dl * i + n[1] * o;
        h = Math.atan2((y - ya) * sg, (x - xa) * sg); pts.push([x, y, h]);
      }
      h = h0; pts[pts.length - 1][2] = h0;
    } else {
      const dh = (p.giro || 0) * Math.PI / 180 / k;
      for (let i = 1; i <= k; i++) { h += dh / 2; x += Math.cos(h) * dl * sg; y += Math.sin(h) * dl * sg; h += dh / 2; pts.push([x, y, h]); }
    }
    largo += k * dl; sP.push(largo);
  }
  // un trozo recto de más: corto si se queda parado al final (para que el final no caiga fuera del recorrido) y largo si se aleja
  const cola = f.quedaParado ? 2 : 70;
  { const sg = f.pasos[f.pasos.length - 1].atras ? -1 : 1; for (let i = 1; i <= cola * 8; i++) pts.push([x + Math.cos(h) * PASO * i * sg, y + Math.sin(h) * PASO * i * sg, h]); }
  const len = largo + cola, ds = 0.25, nS = Math.floor(len / ds) + 1;
  const X = new Float32Array(nS), Y = new Float32Array(nS), H = new Float32Array(nS);
  for (let i = 0; i < nS; i++) { const j = Math.min(pts.length - 1, i * 2); X[i] = pts[j][0]; Y[i] = pts[j][1]; H[i] = pts[j][2]; }
  const ints = []; f.pasos.forEach((p, i) => { if (p.int) ints.push({ a: sP[i] - 0.01, b: f.quedaParado && i === f.pasos.length - 1 ? sP[i + 1] - 0.05 : sP[i + 1] + 0.01, lado: p.int }); });
  // cada señal nueva se adelanta como las demás (avisaConTiempo, sim.js); las de los pasos siguientes, si son al mismo lado, son la misma maniobra
  const mans = ints.map(i => ({ a: i.a + 0.03, b: i.b, lado: i.lado, i, tipo: 'libre' }));
  return { X, Y, H, ds, len, nS, ints, mans, HR: null, def: f, libre: true, pasos: f.pasos, sP, entra: -3, sale: -3, giro: 'recto',
    sLin: 0, sCeda: 0, sCaja0: 0, sCaja1: largo, sAn0: 0, sAn1: largo, sGiro0: 0, sGiro1: largo, sFuera: largo - (f.quedaParado ? 0.3 : 0) };
}

// ---------- Recorrido dibujado a mano ----------
// d: { traza: [ [[x, y], …], … ] } (metros, en el plano): tramos seguidos; el 1.º, 3.º… hacia delante y el 2.º, 4.º… marcha atrás.
// Vale para cruces y glorietas. El vehículo persigue el dibujo sin girar más de lo que puede su tipo, así que el recorrido siempre es
// posible (desvio: metros que se aparta del dibujo). Si empieza en el borde, llega circulando por ese brazo; si no, arranca parado ahí
// (llega: false). Si no acaba en un borde, se queda parado al final (queda: true). maniobra: arranca, da marcha atrás, se queda o vuelve
// por donde vino: cede a todos. sRef: dónde empieza lo dibujado. Lo demás, como creaRutaCruce y creaRuta (sim.js).
const RADIO = { turismo: 5, furgo: 6, bus: 9.5, camion: 8, bomberos: 8, moto: 2.5, ciclomotor: 2, ciclista: 1.5, patinete: 1.2, tractor: 4.5 };
export function creaRutaTraza(g, d, tipo) {
  const R = d.radio || RADIO[tipo] || 5, cr = g.tipo === 'cruce', ds = 0.25, PI = Math.PI, giraA = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
  const brazo = (x, y) => { let m = null; for (let q = 0; q < 4; q++) { if (cr && !g.hay(q)) continue; const a = DIRS[q][0] * x + DIRS[q][1] * y; if (!m || a > m.a) m = { q, a, b: -DIRS[q][1] * x + DIRS[q][0] * y }; } return m; };
  const ancho = q => (cr ? g.hw[q] : g.med + Math.max(g.nEnt, g.nSal) * g.w) + 2, enBorde = p => { const b = brazo(p[0], p[1]); return b.a >= g.Rout + 8 && Math.abs(b.b) <= ancho(b.q) ? b : null; };
  const T = d.traza.map(l => l.map(p => [p[0], p[1]])), hacia = (p, q) => Math.atan2(q[1] - p[1], q[0] - p[0]);
  const lejos = (l, i0, paso) => { let i = i0; while (l[i + paso] && hyp(l[i][0] - l[i0][0], l[i][1] - l[i0][1]) < 2.5) i += paso; return l[i]; };
  const L0 = T[0], L1 = T[T.length - 1], ini = enBorde(L0[0]), fin = enBorde(L1[L1.length - 1]);
  let h = hacia(L0[0], lejos(L0, 0, 1)); const u0 = ini && DIRS[ini.q], u1 = fin && DIRS[fin.q], hF = hacia(lejos(L1, L1.length - 1, -1), L1[L1.length - 1]);
  const llega = !!ini && Math.cos(h) * u0[0] + Math.sin(h) * u0[1] < -0.5, sale = !!fin && T.length % 2 === 1 && Math.cos(hF) * u1[0] + Math.sin(hF) * u1[1] > 0.5, ANTES = 60;
  if (llega) { L0.unshift([L0[0][0] + u0[0] * ANTES, L0[0][1] + u0[1] * ANTES]); h = Math.atan2(-u0[1], -u0[0]); }
  if (sale) { const p = L1[L1.length - 1]; L1.push([p[0] + u1[0] * 70, p[1] + u1[1] * 70]); }
  let [x, y] = L0[0], k = 0, desvio = 0; const pts = [[x, y, h]], cortes = [], Ld = Math.max(2.2, 0.55 * R), dk = ds / (R * R * 0.35);
  T.forEach((l, n) => {
    const at = n % 2 === 1, c = [0]; for (let i = 1; i < l.length; i++) c.push(c[i - 1] + hyp(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1]));
    const total = c[c.length - 1]; if (total < 0.5) return; if (n) { cortes.push((pts.length - 1) * ds); }
    const en = s => { let i = 1; while (i < l.length - 1 && c[i] < s) i++; const f = (s - c[i - 1]) / Math.max(1e-6, c[i] - c[i - 1]); return [l[i - 1][0] + (l[i][0] - l[i - 1][0]) * f, l[i - 1][1] + (l[i][1] - l[i - 1][1]) * f]; };
    let m = at ? h + PI : h, av = 0, girado = n === 0 && llega;      // parado se puede girar el volante sin moverse
    for (let v = 0; av < total - 0.2 && v < total * 1.6 / ds + 80; v++) {
      const q = en(av + Ld), al = giraA(m, Math.atan2(q[1] - y, q[0] - x)), kk = Math.abs(al) > PI / 2 ? Math.sign(al) / R : 2 * Math.sin(al) / Math.max(1, hyp(q[0] - x, q[1] - y));
      const kq = Math.max(-1 / R, Math.min(1 / R, kk)); k = girado ? k + Math.max(-dk, Math.min(dk, kq - k)) : kq; girado = true;
      m += k * ds / 2; x += Math.cos(m) * ds; y += Math.sin(m) * ds; m += k * ds / 2; pts.push([x, y, at ? m - PI : m]);
      let mejor = 1e9, s1 = av; for (let s = av; s <= Math.min(total, av + 2.5); s += 0.125) { const p = en(s), e = hyp(p[0] - x, p[1] - y); if (e < mejor) { mejor = e; s1 = s; } }
      av = s1; desvio = Math.max(desvio, mejor);
    }
    h = at ? m - PI : m;
  });
  if (pts.length < 3) for (let i = 0; i < 3; i++) pts.push([x + Math.cos(h) * ds * (i + 1), y + Math.sin(h) * ds * (i + 1), h]);
  const nS = pts.length, len = (nS - 1) * ds, X = new Float32Array(nS), Y = new Float32Array(nS), H = new Float32Array(nS), VK = new Float32Array(nS);
  pts.forEach((p, i) => { X[i] = p[0]; Y[i] = p[1]; H[i] = Math.atan2(Math.sin(p[2]), Math.cos(p[2])); });
  const enAtras = s => { let n = 0; for (const c of cortes) if (s >= c) n++; return n % 2 === 1; };
  for (let i = 0; i < nS; i++) { const a = Math.max(0, i - 3), b = Math.min(nS - 1, i + 3); VK[i] = Math.min(enAtras(i * ds) ? 8 / 3.6 : 99, Math.sqrt(3 * (b - a) * ds / Math.max(1e-4, Math.abs(giraA(H[a], H[b]))))); }
  const q0 = llega ? ini.q : -3, qs = sale ? fin.q : -3, maniobra = !llega || !sale || T.length > 1 || q0 === qs, giro = maniobra && q0 !== qs ? 'recto' : ['izq', 'der', 'recto', 'izq'][(qs - q0 + 4) % 4];
  const primero = (cond, i0 = 0) => { for (let i = i0; i < nS; i++) if (cond(i)) return i; return -1; }, S = (i, no) => (i < 0 ? no : i * ds);
  const aE = i => X[i] * u0[0] + Y[i] * u0[1], dentro = cr ? i => Math.abs(X[i]) <= g.caja[0] && Math.abs(Y[i]) <= g.caja[1] : i => hyp(X[i], Y[i]) <= g.Rout + 0.3;
  const i0 = primero(dentro), iL = cr && llega ? primero(i => aE(i) <= g.aLin[q0]) : i0, sLin = llega && i0 >= 0 && iL <= i0 ? S(iL, -99) : -99, i1 = i0 < 0 ? -1 : primero(i => !dentro(i), i0);
  const sCaja0 = S(i0, len), sCaja1 = S(i1, len), sFuera = sale ? S(primero(i => X[i] * u1[0] + Y[i] * u1[1] >= g.Rout + 0.3, Math.max(0, i1, nS - 300)), len) : len - 0.3;
  // intermitentes: en cada trozo en el que tuerce de verdad, desde un poco antes
  const ints = []; for (let i = 0; i + 24 < nS; i++) { const g6 = giraA(H[i], H[i + 24]) * (enAtras(i * ds) ? -1 : 1); if (Math.abs(g6) < 0.6) continue; const lado = g6 > 0 ? 'izq' : 'der', a = i * ds - (enAtras(i * ds) ? 1 : 12), b = (i + 24) * ds, u = ints[ints.length - 1]; if (u && u.lado === lado && a <= u.b) u.b = b; else ints.push({ a: u ? Math.max(a, u.b) : a, b, lado }); }
  const mios = d.avisa && d.avisa.map(q => ({ a: q[0], b: q[2], m: q[1], lado: q[3] }));      // avisa: [[desde, empieza a torcer, hasta, 'der' | 'izq'], …]: intermitentes puestos a mano (metros del recorrido)
  const iA = Math.max(0, primero(i => dentro(i) && (cr || hyp(X[i], Y[i]) <= g.r(g.N - 1) + 0.6)));
  return { X, Y, H, ds, len, nS, ints: mios || ints, ...(mios ? { mans: mios.map(i => ({ a: i.m, b: i.b, lado: i.lado, i, tipo: 'libre' })) } : {}), HR: null, def: d, traza: true, llega, queda: !sale, maniobra, desvio, cortes, enAtras, vk: s => VK[Math.max(0, Math.min(nS - 1, Math.round(s / ds)))], entra: q0, sale: qs, giro, sRef: llega ? ANTES : 0,
    bEnt: ini && llega ? ini.b : 0, bSal: 0, sLin, sCeda: sLin, sCaja0, sCaja1, sAn0: sCaja0, sAn1: sCaja1, sGiro0: sCaja0, sGiro1: sCaja1, sFuera, cams: [], angJoin: Math.atan2(Y[iA], X[iA]), fi: llega ? q0 * PI / 2 : NaN, sDeTau: () => sCaja0 };
}

// ---------- Órdenes de marcha puestas en un punto del recorrido (las usan también las glorietas, en sim.js) ----------
// d.ordenes: [{ en, v }] = desde ahí va a v km/h (hasta la orden siguiente), o [{ en, seg }] = se detiene ahí esos segundos.
// en: metros desde la línea de detención o de ceda (negativo, antes de llegar); en un recorrido dibujado, desde donde empieza el dibujo.
export function ordenesDe(ru, d) {
  const s0 = ru.sRef ?? ru.sCeda, O = (d.ordenes || []).map(o => ({ ...o, s: s0 + o.en })).sort((a, b) => a.s - b.s);
  const para = O.filter(o => o.seg != null); for (const s of ru.cortes || []) para.push({ s, seg: 0.8 });      // al cambiar de marcha se detiene
  if (ru.queda) para.push({ s: ru.len, seg: 1e9 });
  if (ru.traza && !ru.llega && d.t0) para.unshift({ s: 0, seg: d.t0 });      // el que arranca parado: su retraso es lo que tarda en arrancar
  return { vel: O.filter(o => o.v != null), para };
}
export function velOrden(a, s) {      // m/s que pide la orden vigente en s (sin salirse de la curva), o -1
  let v = -1; for (const o of a.orden.vel) if (s >= o.s) v = o.v / 3.6; if (v < 0) return -1;
  const p = pos(a.ru, s - 1.5), q = pos(a.ru, s + 1.5), k = Math.abs(Math.atan2(Math.sin(q[2] - p[2]), Math.cos(q[2] - p[2]))) / 3;
  return Math.min(v, Math.sqrt(5 / Math.max(k, 1e-4)), a.ru.enAtras && a.ru.enAtras(s) ? 8 / 3.6 : 99);
}
export function paraOrden(a, t, para) {      // llama a para(s) por cada parada pendiente; → true si está parado en alguna que puso la persona
  let si = false;
  for (const o of a.orden.para) {
    if (o.hecha || a.s > o.s + 0.3) continue;
    if (a.v < 0.05 && o.s - a.s < 1.2) { o.t ??= t; if (t - o.t >= o.seg) { o.hecha = true; continue; } si = si || o.en != null; }
    para(o.s); break;      // de una en una: la siguiente no cuenta hasta que ha hecho esta
  }
  return si;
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
  if (d.camina != null) return creaRutaCamina(g, d);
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

// ---------- Recorrido a pie por puntos: quien no cruza recto ----------
// d: { camina: brazo, pts: [[a, b], …] }: a = metros al centro del cruce, b = a la izquierda de quien sale (como en creaRutaFija). Sirve para volver atrás
//      a por algo, ir por la calzada un trecho o correr por una calle cortada. Las esquinas se redondean un poco (R, 0,35 m) y una media vuelta se da en el sitio.
//      enPaso: true (cruza por el paso pintado de ese brazo: tiene la prioridad del paso).
// La línea de espera es el último punto de la acera antes de bajar a la calzada; sCaja0 / sCaja1: cuándo la pisa por primera vez y cuándo la deja del todo.
// Si empieza en la calzada, ya ha bajado; si acaba en ella, no la deja (sirve para que el motor no lo dé por salido).
export function creaRutaCamina(g, d) {
  if (d.xy) return creaRutaCaminaXY(g, d); const q = d.camina; if (!g.hay(q)) throw new Error(`cruces.js: no se puede andar por el brazo ${q}: no existe`);
  const u = DIRS[q], n = [-u[1], u[0]], borde = g.hw[q] + BORDE, R = d.R ?? 0.35, P = ([a, b]) => [u[0] * a + n[0] * b, u[1] * a + n[1] * b], K = d.pts.map(P), pts = [K[0]];
  for (let i = 1; i < K.length - 1; i++) {      // cada esquina, una curva entre dos puntos a R metros de ella
    const p = K[i], hacia = o => { const l = hyp(o[0] - p[0], o[1] - p[1]) || 1, f = Math.min(R, l * 0.45) / l; return [p[0] + (o[0] - p[0]) * f, p[1] + (o[1] - p[1]) * f]; }, a = hacia(K[i - 1]), z = hacia(K[i + 1]);
    for (let k = 0; k <= 8; k++) { const t = k / 8, w = 1 - t; pts.push([w * w * a[0] + 2 * w * t * p[0] + t * t * z[0], w * w * a[1] + 2 * w * t * p[1] + t * t * z[1]]); }
  }
  pts.push(K[K.length - 1]);
  const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + hyp(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const len = cum[cum.length - 1], ds = 0.1, nS = Math.floor(len / ds) + 1, X = new Float32Array(nS), Y = new Float32Array(nS), H = new Float32Array(nS);
  for (let i = 0, j = 0; i < nS; i++) { const s = i * ds; while (j < cum.length - 2 && cum[j + 1] < s) j++; const f = (s - cum[j]) / Math.max(1e-9, cum[j + 1] - cum[j]); X[i] = pts[j][0] + (pts[j + 1][0] - pts[j][0]) * f; Y[i] = pts[j][1] + (pts[j + 1][1] - pts[j][1]) * f; }
  for (let i = 0; i < nS; i++) { const a = Math.max(0, i - 1), b = Math.min(nS - 1, i + 1); H[i] = Math.atan2(Y[b] - Y[a], X[b] - X[a]); }
  const enCalle = i => { const a = X[i] * u[0] + Y[i] * u[1]; return Math.abs(X[i] * n[0] + Y[i] * n[1]) < borde || a < g.caja[q]; };
  let i0 = 0; while (i0 < nS - 1 && !enCalle(i0)) i0++; let i1 = nS - 1; while (i1 > i0 && !enCalle(i1)) i1--;
  const sCaja0 = i0 * ds, sCaja1 = i1 === nS - 1 ? len - 0.3 : i1 * ds, sLin = Math.max(0, sCaja0 - 0.6), sFuera = Math.min(len - 0.3, sCaja1 + 0.6);
  return { X, Y, H, ds, len, nS, ints: [], HR: null, def: d, pie: true, camina: true, cruza: q, aC: d.pts[0][0], entra: -1, sale: -1, giro: 'recto', enPaso: !!d.enPaso && !!g.paso[q],
    sLin, sCeda: sLin, sCaja0, sCaja1, sAn0: sCaja0, sAn1: sCaja1, sGiro0: sCaja0, sGiro1: sCaja1, sFuera };
}

// A pie por puntos del plano, en un lugar real: { camina: brazo, xy: true, pts: [[x, y], …], calle: [[x, y], [x, y]] (dónde baja y dónde sube), enPaso: true }
function creaRutaCaminaXY(g, d) {
  let l = d.pts; for (let k = 0; k < 2; k++) { const o = [l[0]]; for (let i = 0; i < l.length - 1; i++) { const a = l[i], b = l[i + 1]; o.push([a[0] * 0.85 + b[0] * 0.15, a[1] * 0.85 + b[1] * 0.15], [a[0] * 0.15 + b[0] * 0.85, a[1] * 0.15 + b[1] * 0.85]); } o.push(l[l.length - 1]); l = o; }
  const cum = [0]; for (let i = 1; i < l.length; i++) cum.push(cum[i - 1] + hyp(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1]));
  const len = cum[cum.length - 1], ds = 0.1, nS = Math.floor(len / ds) + 1, X = new Float32Array(nS), Y = new Float32Array(nS), H = new Float32Array(nS);
  for (let i = 0, j = 0; i < nS; i++) { const s = i * ds; while (j < cum.length - 2 && cum[j + 1] < s) j++; const f = (s - cum[j]) / Math.max(1e-9, cum[j + 1] - cum[j]); X[i] = l[j][0] + (l[j + 1][0] - l[j][0]) * f; Y[i] = l[j][1] + (l[j + 1][1] - l[j][1]) * f; }
  for (let i = 0; i < nS; i++) { const a = Math.max(0, i - 1), b = Math.min(nS - 1, i + 1); H[i] = Math.atan2(Y[b] - Y[a], X[b] - X[a]); }
  const cerca = p => { let m = 1e9, k = 0; for (let i = 0; i < nS; i++) { const e = hyp(X[i] - p[0], Y[i] - p[1]); if (e < m) { m = e; k = i; } } return k * ds; }, sCaja0 = cerca(d.calle[0]), sCaja1 = cerca(d.calle[1]), sLin = Math.max(0, sCaja0 - 0.6), sFuera = Math.min(len - 0.3, sCaja1 + 0.6);
  return { X, Y, H, ds, len, nS, ints: [], HR: null, def: d, pie: true, camina: true, cruza: d.camina, aC: 0, entra: -1, sale: -1, giro: 'recto', enPaso: !!d.enPaso, sLin, sCeda: sLin, sCaja0, sCaja1, sAn0: sCaja0, sAn1: sCaja1, sGiro0: sCaja0, sGiro1: sCaja1, sFuera };
}

// ---------- Vehículo que no se mueve (aparcado, averiado…) ----------
// f: { brazo, a: metros del centro del cruce, carril: en cuál está (0 = junto al eje; por defecto, el de la derecha),
//      sentido: 'llega' | 'sale' (en qué mitad de la calle, mirando hacia donde se circula), b: (en vez de carril) metros a la izquierda del eje, giro: grados que está girado (aparcado en batería) }
// Recorrido por puntos, para un cruce real con trazado propio (lugar_plantas.js). d: { via: [[x, y], …] (metros, se redondea), entra, sale: brazos a efectos de la
// preferencia, gira: 'recto' | 'izq' | 'der', linea: [x, y] (dónde se detiene o cede), centro: [x, y] (dónde espera, recto, para girar a la izquierda), zona: [[x, y], [x, y]] (entre qué puntos está el cruce), avisa: como en creaRutaTraza }
export function creaRutaVia(g, d) {
  let l = d.via; for (let k = 0; k < 3; k++) { const o = [l[0]]; for (let i = 0; i < l.length - 1; i++) { const a = l[i], b = l[i + 1]; o.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]); } o.push(l[l.length - 1]); l = o; }
  const ds = 0.25, c = [0]; for (let i = 1; i < l.length; i++) c.push(c[i - 1] + hyp(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1]));
  const nS = Math.floor(c[c.length - 1] / ds) + 1, len = (nS - 1) * ds, X = new Float32Array(nS), Y = new Float32Array(nS), H = new Float32Array(nS), VK = new Float32Array(nS), giraA = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
  for (let i = 0, j = 1; i < nS; i++) { const s = i * ds; while (j < l.length - 1 && c[j] < s) j++; const t = (s - c[j - 1]) / Math.max(1e-6, c[j] - c[j - 1]); X[i] = l[j - 1][0] + (l[j][0] - l[j - 1][0]) * t; Y[i] = l[j - 1][1] + (l[j][1] - l[j - 1][1]) * t; }
  for (let i = 0; i < nS; i++) { const a = Math.max(0, i - 4), b = Math.min(nS - 1, i + 4); H[i] = Math.atan2(Y[b] - Y[a], X[b] - X[a]); }
  for (let i = 0; i < nS; i++) { const a = Math.max(0, i - 6), b = Math.min(nS - 1, i + 6); VK[i] = Math.sqrt(2.4 * (b - a) * ds / Math.max(1e-4, Math.abs(giraA(H[a], H[b])))); }
  const cerca = p => { let m = 1e9, k = 0; for (let i = 0; i < nS; i++) { const e = hyp(X[i] - p[0], Y[i] - p[1]); if (e < m) { m = e; k = i; } } return k * ds; };
  const sLin = cerca(d.linea), s0 = cerca(d.zona[0]), s1 = cerca(d.zona[1]), ints = (d.avisa || []).map(q => ({ a: q[0] < 0 ? sLin + q[0] : cerca(q[0]), b: cerca(q[1]), m: 0, lado: q[2] })); for (const i of ints) i.m = Math.min(i.b, i.a + 12);
  return { X, Y, H, ds, len, nS, ints, mans: ints.map(i => ({ a: i.m, b: i.b, lado: i.lado, i, tipo: 'libre' })), HR: null, def: d, via: true, llega: true, queda: false, maniobra: false, desvio: 0, cortes: [], vk: s => VK[Math.max(0, Math.min(nS - 1, Math.round(s / ds)))], entra: d.entra, sale: d.sale, giro: d.gira || 'recto', sRef: sLin, ...(d.centro ? { sEspera: cerca(d.centro) } : {}),
    bEnt: 0, bSal: 0, sLin, sCeda: sLin, sCaja0: s0, sCaja1: s1, sAn0: s0, sAn1: s1, sGiro0: s0, sGiro1: s1, sFuera: s1 + 25, cams: [], angJoin: 0, fi: d.entra * Math.PI / 2, sDeTau: () => s0 };
}

export function creaRutaFija(g, f) {
  if (f.x != null) { const h = f.rumbo * Math.PI / 180, ds = 0.25, nS = 9, len = 2, X = new Float32Array(nS), Y = new Float32Array(nS), H = new Float32Array(nS).fill(h); for (let i = 0; i < nS; i++) { X[i] = f.x + Math.cos(h) * (i - 4) * ds; Y[i] = f.y + Math.sin(h) * (i - 4) * ds; }      // en un punto cualquiera del plano
    return { X, Y, H, ds, len, nS, ints: [], HR: null, def: f, fijo: true, entra: -2, sale: -2, giro: 'recto', sLin: len, sCeda: len, sCaja0: len, sCaja1: len, sAn0: len, sAn1: len, sGiro0: len, sGiro1: len, sFuera: len }; }
  const q = f.brazo; if (!g.hay(q)) throw new Error(`cruces.js: no se puede dejar un vehículo en el brazo ${q}: no existe`);
  const u = DIRS[q], n = [-u[1], u[0]], sale = f.sentido === 'sale', b = f.b ?? (sale ? -1 : 1) * g.w * ((f.carril ?? g.n[q] - 1) + 0.5);
  const h = Math.atan2(sale ? u[1] : -u[1], sale ? u[0] : -u[0]) + (f.giro || 0) * Math.PI / 180, c = [u[0] * f.a + n[0] * b, u[1] * f.a + n[1] * b];
  const ds = 0.25, nS = 9, len = (nS - 1) * ds, X = new Float32Array(nS), Y = new Float32Array(nS), H = new Float32Array(nS).fill(h);
  for (let i = 0; i < nS; i++) { X[i] = c[0] + Math.cos(h) * (i - 4) * ds; Y[i] = c[1] + Math.sin(h) * (i - 4) * ds; }
  return { X, Y, H, ds, len, nS, ints: [], HR: null, def: f, fijo: true, entra: -2, sale: -2, giro: 'recto',
    sLin: len, sCeda: len, sCaja0: len, sCaja1: len, sAn0: len, sAn1: len, sGiro0: len, sGiro1: len, sFuera: len };
}

// ---------- Simulación ----------
// Actor: { id, nombre, tipo, color, ruta: {…creaRutaCruce}, dLin: metros del centro del vehículo a la línea en t = 0 (o s0),
//   t0: segundos de retraso, v0, vel: { llega, linea, cruza, giro, sale } en km/h (sin ellas, el límite de cada calle: velCalle de sim.js; linea = a cuánto llega a la línea quien no tiene prioridad),
//   hueco: segundos de margen que deja al que tiene preferencia (2), reac, paraEn: [{ dLin | s, hasta }],
//   y, para las versiones «mal»: cede: false (no cede), stop: false (no hace el stop), modera: false (no afloja al llegar),
//   soloMira: 'izq' | 'der' (solo vigila ese lado), pasaAmbar: km/h (acelera con el ámbar y entra aunque se ponga rojo),
//   saltaRojo: true, saltaAgente: true (no hace caso al agente, solo al semáforo; suceso «saltaAgente»), atento: false (no frena por nadie),
//   deja: [ids] (renuncia a su preferencia frente a esos: les deja pasar), frenaTarde: true (cede, pero frenando a última hora),
//   asoma: metros (desde la línea no ve: avanza esos metros muy despacio y es ahí donde cede; con stop, vuelve a parar),
//   bloquea: true (entra en el cruce aunque no quepa al otro lado), cedePie: false (no se anticipa al peatón que va a cruzar: solo
//   reacciona cuando ya lo tiene en la calzada) | 'nunca' (tampoco entonces: le pasa por delante),
//   veA: metros, o [[desde el segundo, metros], …] (no ve a los peatones hasta tenerlos a esa distancia: de noche, por el sol, por la lluvia o el hielo en el cristal,
//     o tapados por otro vehículo). A un vehículo con «borrado: true» quien lleva veA tampoco lo ve hasta esos metros,
//   ignoraPie: [ids] (no cuenta con esos que cruzan: le han cedido el paso con un gesto, o no los ha visto),
//   hastaAcera: true (no arranca hasta que el peatón ha salido de la calzada, no solo de su camino), reac: segundos que tarda en reaccionar }
// Actor a pie (ruta: { cruza, … }, ver creaRutaPie): dLin: metros hasta la línea de espera en t = 0 (negativo: ya está cruzando),
//   vel: { anda: km/h } (4,7), paraEn: [{ dLin, hasta }] (se queda quieto ahí hasta ese segundo),
//   mira: false (se echa a la calzada sin mirar), cruzaEnRojo: true, atento: false (no se para aunque se le eche un coche encima)
//   o ruta: { camina: brazo, pts: [[a, b], …] } (ver creaRutaCamina): el que vuelve atrás, va por la calzada o corre por una calle cortada
// Actor que no se mueve: ruta: { fijo: { brazo, a, carril, sentido } } (ver creaRutaFija). Puede abrir una puerta:
//   puerta: { t: segundo en que la abre, lado: 'izq' | 'der', mira: false (la abre sin mirar; si mira, espera a que no pase nadie) }.
// Actor que maniobra por libre (cambio de sentido, marcha atrás…): ruta: { libre: { … } } (ver creaRutaLibre); mira: false = no
//   espera a nadie; atento: false = no frena por nadie.
// Más opciones de los vehículos (bicis, urgencias y giros):
//   tipo 'ambulancia' | 'policia': con sus señales son prioritarios (los demás les dejan pasar y ellos pueden pasar en rojo, muy
//     despacio y cuando los demás se han parado); urgencia: false = sin señales, un vehículo más; precaucion: false = entra sin
//     comprobar nada. De los demás: oye: false (no se entera de la sirena: hace lo que haría con cualquiera); también vale para
//     quien va a pie, que si la oye no baja a la calzada;
//   grupo: 'nombre' (ciclistas en grupo: en cuanto el primero entra en el cruce, los demás vehículos dejan pasar a todos);
//   cedeBici: false (al girar no deja pasar al ciclista que lleva al lado), pegado: true (sigue a la bici de delante a un metro,
//     no a cinco), sinLuces: true (de noche, quien lleve veA no lo ve hasta tenerlo a esos metros),
//   mira: false (cambia de carril —un «lat» de 2,5 m o más— sin mirar si hay alguien al lado),
//   ignora: [ids] (no cede a esos ni frena por ellos: no los ha visto),
//   invadeZona: true (el coche se detiene en la línea de las bicis: ocupa la zona de espera adelantada),
//   paraEn: [{ dLin | s, hasta, desde: segundo a partir del cual vale (frena de golpe si pilla cerca),
//              hastaPase: id (en vez de «hasta»: se queda ahí hasta que ese otro ha pasado de largo) }].
// Sucesos: cede, cedeCentro (espera en el centro para girar a la izquierda), para, stop (parada del stop hecha), entra (cruza la línea),
//   seCuela, saltaStop, pasaAmbar, pasaRojo, gira (empieza el giro; a la izquierda, cuando se mete en el sentido contrario), sale, fuera, frenazo, choque; y los del semáforo, con id 'sem': verde0, ambar3, rojo1…
//   Nuevos: asoma (pasa la línea muy despacio, hasta donde ya ve), noEntra (espera ante el cruce porque no cabe al otro lado), bloquea (se queda
//   parado dentro del cruce detrás de otro), cedePeaton (afloja para dejar pasar a un peatón), noCedePeaton (se mete en el camino
//   de un peatón que cruza o va a cruzar con prioridad). De quien va a pie: para (espera en el bordillo), entra (baja a la calzada),
//   sale (llega al otro bordillo), fuera (ya está en la otra acera), frenazo (se queda clavado porque se le echa un coche encima).
//   De bicis, urgencias y giros: cedeBici (espera, al girar, a que pase el ciclista de al lado), cedeCarril (espera para cambiar
//   de carril porque hay alguien al lado), desvia (empieza a irse a un lado: cambia de carril, se aparta, se abre),
//   precaucion (el vehículo prioritario llega al cruce muy despacio, sin tener paso), abrePuerta y esperaPuerta (del coche
//   parado), y de las maniobras libres: atras (empieza la marcha atrás), atrasFin, cede (espera a que pase alguien antes de
//   maniobrar), fuera (ha acabado) y los que nombre cada tramo (suceso).
// Lo que puede frenar un vehículo según el suelo (m/s²): el mismo agarre que FIRMES en tramos.js. Lo pide la escena con firme: 'mojado' | 'nieve' | 'hielo'.
export const FRENO = { mojado: 4.4, nieve: 0.22 * 9.81, hielo: 0.12 * 9.81 };
export const frenoDe = esc => (esc.agarre > 0 ? (esc.agarre > 0.7 ? undefined : esc.agarre * 9.81) : FRENO[esc.firme]);      // esc.agarre: el del tiempo puesto a mano (agarre.js); manda sobre el suelo de la escena
export function simulaCruce(esc, variante, desf = {}) {
  const g = conCorte(geomCruce(esc.cruce), esc.cruce), FMAX = frenoDe(esc) ?? (esc.cruce.mojado && !esc.agarre ? 4.4 : 6.5), b = Math.min(2.0, FMAX * 0.6), ACEL = Math.min(2.0, FMAX * 0.8), LEJOS = frenoDe(esc) ? 130 : 40, VE = FMAX < 3 ? 80 : 45, nT = Math.round((esc.dur || 45) / DT) + 1;
  const A = variante.actores.map(d => {
    const T = TIPOS[d.tipo];
    if (d.ruta.fijo || d.ruta.cruza != null || d.ruta.camina != null) {      // vehículo que no se mueve, o alguien que cruza la calle a pie
      const fijo = !!d.ruta.fijo, ru = fijo ? creaRutaFija(g, d.ruta.fijo) : creaRutaPie(g, d.ruta), k = 1 / 3.6;
      if (T.rem) preparaRemolque(ru, T.rem);
      const vA = fijo ? 0 : ((d.vel && d.vel.anda) ?? (T.clase === 'persona' ? 4.7 : 15)) * k, v0 = fijo ? 0 : d.v0 != null ? d.v0 * k : vA;
      const s0 = fijo ? ru.len / 2 : ru.sLin - (d.dLin ?? 6) - v0 * ((d.t0 || 0) + (desf[d.id] || 0));
      return { d, T, ru, fijo, pie: !fijo, vA, vL: vA, vP: vA, vJ: vA, vS: vA, s: s0, v: v0, a: 0, choque: -1, fin: false, espera: false, ret: null, p: pos(ru, s0),
        sStop: ru.sLin, sCentro: ru.sLin, visto: {}, entro: !fijo && s0 > ru.sLin + 0.1, S: new Float32Array(nT), V: new Float32Array(nT), AC: new Float32Array(nT), ev: {} };
    }
    if (d.ruta.libre) {      // maniobra hecha de tramos, también marcha atrás
      const ru = creaRutaLibre(g, d.ruta.libre), k = 1 / 3.6, vM = 20 * k, v0 = (d.v0 ?? ru.pasos[0].v ?? 20) * k, s0 = (d.s0 ?? 0) - v0 * ((d.t0 || 0) + (desf[d.id] || 0));
      return { d, T, ru, libre: true, ip: 0, vL: vM, vP: vM, vJ: vM, vS: vM, s: s0, v: v0, a: 0, choque: -1, fin: false, espera: false, ret: null, p: pos(ru, s0),
        sStop: 0, sCentro: 0, visto: {}, S: new Float32Array(nT), V: new Float32Array(nT), AC: new Float32Array(nT), ev: {} };
    }
    const ru = d.ruta.via ? creaRutaVia(g, d.ruta) : d.ruta.traza ? creaRutaTraza(g, d.ruta, d.tipo) : creaRutaCruce(g, d.ruta, (T.clase === 'dosRuedas' && (d.tipo !== 'moto' || !!g.avanzaMotos)) || d.invadeZona === true), quieto = ru.traza && !ru.llega;
    if (T.rem) preparaRemolque(ru, T.rem);
    const vel = { ...velCalle(esc, g, ru), linea: 20, giro: ru.giro === 'izq' ? 18 : 15, ...(d.vel || {}) }, k = 1 / 3.6;
    let s0 = ru.traza ? Math.max(0, ru.sLin - 70) : d.dLin != null ? ru.sLin - d.dLin : (d.s0 ?? 0);
    const v0 = quieto ? 0 : d.v0 != null ? d.v0 * k : vel.llega * k;
    s0 -= v0 * ((d.t0 || 0) + (desf[d.id] || 0));
    const a = { d, T, ru, vL: vel.llega * k, vP: vel.linea * k, vJ: (ru.giro === 'recto' ? vel.cruza : vel.giro) * k, vS: vel.sale * k, s: s0, v: v0, a: 0,
      choque: -1, fin: false, espera: false, ret: null, p: pos(ru, s0), sStop: ru.sLin - T.L / 2 - 0.4, sCentro: ru.sLin, visto: {}, orden: ordenesDe(ru, d),
      S: new Float32Array(nT), V: new Float32Array(nT), AC: new Float32Array(nT), ev: {} };
    // quien no tiene prioridad afloja al llegar (art. 46.1.h)
    a.mod = d.modera !== false && !ru.maniobra && !g.luces && (!!g.senal[ru.entra] || g.tierra[ru.entra] || (g.sinSenales && !g.tierra.some(x => x)));
    a.sCede = a.sStop + (d.asoma || 0);                    // dónde espera para ceder (más adelante que la línea si desde ella no ve)
    // para girar a la izquierda: hasta dónde se puede avanzar sin pisar la mitad de los que vienen de frente
    if (ru.sEspera != null) a.sCentro = ru.sEspera; else if (ru.giro === 'izq' && !ru.maniobra) {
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
    const o = a.orden.vel.length ? velOrden(a, s) : -1; if (o >= 0) return o;
    if (a.ru.vk) return Math.min(a.ru.vk(s), a.ru.maniobra ? a.vL : vlimN(a, s));
    return vlimN(a, s);
  };
  const vlimN = (a, s) => {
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
  // la norma de siempre entre dos vehículos corrientes
  const debeN = (i, j) => {
    const ri = rango(i), rj = rango(j), l = lado(i, j);
    if (ri !== rj) return ri < rj;
    if (l === 1) return !g.luces;
    if (l === 2) return i.ru.giro === 'izq' && j.ru.giro !== 'izq';
    return false;
  };
  // ¿Es un vehículo prioritario? (ambulancia o policía en servicio urgente, con sus señales: art. 68.2)
  const urg = a => ['ambulancia', 'policia', 'bomberos'].includes(a.d.tipo) && a.d.urgencia !== false && !a.fijo && !a.pie;
  const gDentro = {};      // grupos de ciclistas cuyo primero ya ha entrado en el cruce
  const debe = (i, j) => {
    if (i.d.deja && i.d.deja.includes(j.d.id)) return true;      // le deja pasar con un gesto…
    if (j.d.deja && j.d.deja.includes(i.d.id)) return false;     // …y el otro ya no tiene que esperarle
    const ui = urg(i), uj = urg(j);
    if (uj && !ui && i.d.oye !== false) return true;             // se facilita el paso al prioritario, se tenga verde o preferencia (art. 69)
    if (ui && !uj) return false;                                 // el prioritario no cede como los demás: entra con precaución (más abajo)
    const gi = i.d.grupo, gj = j.d.grupo;
    if (gj && gj !== gi && gDentro[gj]) return true;             // grupo de ciclistas cuyo primero ya ha entrado: pasan todos (art. 64.2.c)
    if (gi && gi !== gj && gDentro[gi]) return false;
    if (i.ru.maniobra) return !j.ru.maniobra && j.tras !== i;     // quien arranca, da marcha atrás o da la vuelta deja pasar a los demás (arts. 72, 78 y 80)
    if (j.ru.maniobra) return false;
    return debeN(i, j);
  };
  // Tramo de cada recorrido en el que los dos vehículos se tocarían: { a0, a1 } en el de i y { b0, b1 } en el de j (o null)
  const cuerpos = (a, s, m = 0.5) => {
    const p = pos(a.ru, s), e = { x: p[0], y: p[1], h: p[2], rem: a.T.rem ? remolque(a.ru, a.T.rem, s, p) : null };
    return rects(a.d.tipo, e).map(R => esquinas(R.x, R.y, R.h, R.L + m, R.W + m));
  };
  const zonas = new Map();
  const zona = (i, j) => {
    const k = i.d.id + '|' + j.d.id; if (zonas.has(k)) return zonas.get(k);
    let z = null;
    // Los que llegan por el mismo brazo solo se estorban si vienen por sitios distintos (otro carril, o uno por el borde) y uno
    // gira por delante del otro. Con una maniobra libre se mira el recorrido entero. En los dos casos no cuenta ir uno detrás de otro.
    const lib = !!(i.libre || j.libre || i.ru.maniobra || j.ru.maniobra), mismo = !lib && i.ru.entra === j.ru.entra;
    if (!mismo || Math.abs(i.ru.bEnt - j.ru.bEnt) >= 1) {
      const m = mismo ? 0.1 : 0.5, giroMin = mismo ? 0.3 : lib ? 0.45 : -1;
      const tramo = a => {
        const o = [], r = a.ru, s0 = lib ? Math.min(0, a.s) : (r.sLat0 != null ? Math.min(r.sLat0, r.sLin) : r.sLin) - a.T.L / 2 - 1 - (mismo ? 10 : 0), s1 = lib ? r.len : r.sCaja1 + a.T.L / 2 + 8 + largoRem(a.T);
        for (let s = s0; s <= s1; s += 0.5) o.push([s, cuerpos(a, s, m), giroMin < 0 ? 0 : pos(r, s)[2]]);
        return o;
      };
      const Ci = tramo(i), Cj = tramo(j);
      for (const [si, ci, hi] of Ci) for (const [sj, cj, hj] of Cj) {
        if (giroMin >= 0 && Math.abs(Math.atan2(Math.sin(hi - hj), Math.cos(hi - hj))) < giroMin) continue;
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
    return tJin < tIout * (i.ru.maniobra ? 1.4 : 1) + (i.d.hueco ?? (urg(j) && !urg(i) ? 4 : 2)) && tJout + 0.5 > tIin;
  };
  // (maniobra libre) ¿Estorbaría a j si empieza ahora el tramo i? Se mira desde ese tramo hasta el que lleve finMira (o hasta el final).
  const zonasL = new Map();
  const amenazaLibre = (a, j, i) => {
    const r = a.ru, P = r.pasos, k = a.d.id + '|' + j.d.id + '|' + i; let z = zonasL.get(k);
    if (z === undefined) {
      let iF = i; while (iF < P.length - 1 && !P[iF].finMira) iF++;
      const Ca = []; for (let s = r.sP[i]; s <= r.sP[iF + 1]; s += 0.5) Ca.push([s, cuerpos(a, s, 0.6)]);
      z = null;
      for (let s = Math.min(0, j.s); s <= j.ru.len; s += 0.5) {
        const cj = cuerpos(j, s, 0.6);
        for (const [sa, ca] of Ca) {
          if (!ca.some(p => cj.some(q => solapan(p, q)))) continue;
          if (!z) z = { a0: sa, a1: sa, b0: s, b1: s };
          z.a0 = Math.min(z.a0, sa); z.a1 = Math.max(z.a1, sa); z.b0 = Math.min(z.b0, s); z.b1 = Math.max(z.b1, s);
        }
      }
      zonasL.set(k, z);
    }
    if (!z || j.s > z.b1 + 0.5) return false;
    let tMio = 0;      // lo que tardo en dejar libre la zona: cada tramo a su velocidad y una pausa en cada cambio de marcha
    for (let m = Math.max(i - 1, 0); m < P.length && r.sP[m] < z.a1; m++) {
      const largo = Math.min(r.sP[m + 1], z.a1) - Math.max(r.sP[m], a.s); if (largo <= 0) continue;
      tMio += largo / ((P[m].v ?? (P[m].atras ? 8 : 20)) / 3.6) * 1.3 + (m > 0 && !!P[m].atras !== !!P[m - 1].atras ? 1.6 : 0);
    }
    return tiempo(z.b0 - j.s, j.v, Math.max(j.v, j.vL || 3)) < tMio + (a.d.hueco ?? 3);
  };
  // Lo mismo entre un vehículo y alguien que cruza a pie: { v0, v1 } en el recorrido del vehículo (dónde pisa el camino del
  // peatón) y { p0, p1 } en el del peatón (dónde está en el camino del vehículo). Se mira el recorrido entero del vehículo.
  const zonasP = new Map();
  const zonaPie = (v, p) => {
    const k = v.d.id + '|' + p.d.id; if (zonasP.has(k)) return zonasP.get(k);
    let z = null; const r = p.ru, cp = [], lejos = v.T.L / 2 + (v.T.rem ? largoRem(v.T) + 4 : 0) + p.T.L + 2;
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
  // (en un paso para ciclistas, marca M-4.4, la prioridad es de quien lo cruza en bici: art. 64.2.a)
  const prioPie = (p, t) => (g.plataforma && p.T.clase === 'persona') || (g.pasoBici[p.ru.cruza] ? p.d.tipo === 'ciclista' : p.T.clase === 'persona') && p.ru.enPaso && (!g.luces || g.luzPeaton(p.ru.cruza, t) !== 'rojo');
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
        // se acerca un vehículo prioritario: no se baja a la calzada, aunque se tenga verde (art. 122.5)
        if (puede && d.oye !== false) for (const j of coches) {
          if (!urg(j)) continue;
          const z = zonaPie(j, a); if (!z || j.s > z.v1) continue;
          if (tiempo(z.v0 - j.s, j.v, Math.max(j.v, j.vJ)) < (z.p1 - a.s) / a.vA + 6) { puede = false; break; }
        }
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
  // No comerse al de delante: se mira a lo largo del propio recorrido (en un giro, lo que hay de frente no es lo que estorba).
  // Devuelve la velocidad a la que se puede ir. Detrás de una bici o de un patinete, en el mismo carril, se dejan 5 m (art. 153.4).
  const delante = (a, vd, t = 0) => {
    const r = a.ru, d = a.d, hm = a.atras ? Math.PI : 0;
    for (const j of A) {
      if (j === a || (d.ignora && d.ignora.includes(j.d.id))) continue;      // (también el que ya ha acabado su recorrido: se sigue viendo y no se le puede atravesar)
      if (j.d.borrado && d.veA && hyp(j.p[0] - a.p[0], j.p[1] - a.p[1]) > veAhora(d.veA, t)) continue;
      const vj = j.atras ? -j.v : j.v;
      for (const q of [j.p, j.rem, j.pta, j.rem?.rem]) {
        if (!q || hyp(q[0] - a.p[0], q[1] - a.p[1]) > 45) continue;
        const Lj = (q === j.pta ? 1.1 : medDe(j, q).L) / 2 + 0.3, Wj = (q === j.pta ? 0.9 : medDe(j, q).W) / 2 + a.T.W / 2 + 0.3, c = Math.cos(q[2]), sn = Math.sin(q[2]);
        for (let m = 0.5; m < a.T.L / 2 + 8 + a.v * 1.8; m += 0.5) {
          const P = pos(r, a.s + m), dx = P[0] - q[0], dy = P[1] - q[1];
          if (Math.abs(dx * c + dy * sn) > Lj || Math.abs(-dx * sn + dy * c) > Wj) continue;
          const hueco = m - a.T.L / 2, dh = Math.abs(Math.atan2(Math.sin(q[2] - P[2] - hm), Math.cos(q[2] - P[2] - hm)));
          if (dh > 0.45 && hueco > 3) break;                 // se cruza conmigo y aún está lejos: de eso se ocupan las otras reglas
          if (hueco < 4 && j.v < 0.3 && j.choque < 0 && !j.pie) a.tras = j;      // parado detrás de otro que no se mueve
          const sep = dh < 0.45 && !j.pie && !j.fijo && (j.d.tipo === 'ciclista' || j.d.tipo === 'patinete') && a.T.clase !== 'dosRuedas' ? (d.pegado ? 1.2 : 5) : 3;
          vd = Math.min(vd, hueco < 1 ? 0 : Math.max(0, vj * Math.cos(dh)) + (hueco - sep) * 0.5); break;
        }
      }
    }
    return vd;
  };
  // La puerta abierta de un coche parado: un rectángulo de 1,1 × 0,9 m pegado a su costado, a la altura del conductor.
  const puertaDe = f => { const h = f.p[2], sg = f.d.puerta.lado === 'der' ? -1 : 1, o = f.T.W / 2 + 0.45; return [f.p[0] + Math.cos(h) * 0.3 - Math.sin(h) * o * sg, f.p[1] + Math.sin(h) * 0.3 + Math.cos(h) * o * sg, h]; };
  const pasaAlguien = f => {      // ¿va a pasar alguien junto a la puerta en los próximos segundos?
    const P = puertaDe(f), c = Math.cos(P[2]), sn = Math.sin(P[2]);
    for (const j of A) {
      if (j === f || j.fijo || j.fin || j.choque >= 0) continue;
      for (let m = -j.T.L / 2 - 1; m < j.T.L / 2 + 2 + j.v * 4; m += 0.5) {
        const Q = pos(j.ru, j.s + m), dx = Q[0] - P[0], dy = Q[1] - P[1];
        if (Math.abs(dx * c + dy * sn) < 1.2 && Math.abs(-dx * sn + dy * c) < 0.45 + j.T.W / 2 + 0.7) return true;
      }
    }
    return false;
  };
  // Un instante de quien maniobra por libre: sigue sus tramos, se detiene entre uno hacia delante y otro marcha atrás, y antes de
  // los tramos con «mira» espera a que no venga nadie a quien estorbaría.
  const pasoLibre = (a, t) => {
    const r = a.ru, d = a.d, s1 = a.s, P = r.pasos, nP = P.length, vDe = i => (P[i].v ?? (P[i].atras ? 8 : 20)) / 3.6;
    let vd = vDe(a.ip), dStop = 1e9, limite = 1e9, cediendo = false; a.espera = false; a.ret = null; a.tras = null;
    const para = sp => { if (a.s <= sp + 0.3) { dStop = Math.min(dStop, sp - a.s); vd = Math.min(vd, Math.sqrt(2 * 2.2 * Math.max(0, sp - a.s)) + 0.3); } };
    const i = a.ip + 1, empieza = n => { a.ip = n; a.tB = null; if (P[n].suceso) evento(t, P[n].suceso, a); };
    if (i < nP) {      // ¿hay que detenerse antes del tramo siguiente?
      const sb = r.sP[i], quieto = !!P[i].atras !== !!P[a.ip].atras || P[i].pausa > 0;
      let espera = P[i].hasta != null && t < P[i].hasta;
      if (!espera && P[i].mira && d.mira !== false && sb - a.s < 25) for (const j of A) {
        if (j === a || j.fin || j.pie || j.fijo || !amenazaLibre(a, j, i)) continue;
        espera = true; cediendo = sb - a.s < 12; break;
      }
      if (quieto || espera) {
        para(sb); limite = sb;
        if (espera) { a.espera = true; a.ret = 'cede'; a.tB = null; }
        else if (a.s >= sb - 1e-4) { a.tB ??= t; if (t - a.tB >= (P[i].pausa ?? 0.8)) empieza(i); }
      } else { vd = Math.min(vd, Math.sqrt(vDe(i) ** 2 + 2 * (P[i].frena ?? 1.5) * Math.max(0, sb - a.s))); if (a.s >= sb) empieza(i); }
    } else if (r.def.quedaParado) { para(r.sP[nP]); limite = r.sP[nP]; }
    a.atras = a.s < r.sP[nP] && !!P[a.ip].atras;
    const vLibre = vd;
    if (d.atento !== false) vd = delante(a, vd, t);
    const fr = Math.max(P[a.ip].frena ?? 0, i < nP ? P[i].frena ?? 0 : 0);
    a.a = Math.max(vd < vLibre ? -6.5 : -Math.max(2.5, fr), Math.min(P[a.ip].acel ?? (a.atras ? 1.2 : ACEL), (vd - a.v) / (fr ? 0.3 : 0.7)));
    if (dStop < 1e8) {
      if (dStop < 0.15) a.a = -Math.min(3, a.v / DT);
      else { const nec = a.v * a.v / (2 * dStop); if (nec > 1.6) a.a = Math.max(-6.5, Math.min(a.a, -nec)); }
    }
    if (d.din) a.a = Math.max(-FMAX * d.din.fr, Math.min(d.din.ac, a.a));
    const pisa = d.pisa && t >= d.pisa.t; if (pisa) a.a = -d.pisa.F;      // frena a fondo desde ese instante (reconstruccion_cuentas.js)
    a.v = Math.max(0, a.v + a.a * DT);
    if (!pisa && limite - a.s < 0.3 && limite - a.s > 1e-4 && a.v < 0.3 && vd > 0.2) { a.v = 0.3; a.a = 0; }      // los últimos centímetros, muy despacio, hasta el punto justo
    a.s += a.v * DT; if (a.s >= limite) { a.s = limite; a.v = 0; }
    const una = (n, cond) => { if (cond && !a.ev[n]) { a.ev[n] = 1; evento(t, n, a); } };
    una('atras', a.atras);
    una('atrasFin', !!a.ev.atras && !a.atras);
    una('cede', cediendo);
    una('para', a.espera && a.v < 0.15);
    una('fuera', s1 < r.sFuera && a.s >= r.sFuera);
    if (a.a < -4.5 && a.v > 2 && !a.ev.frenazo) { a.ev.frenazo = 1; evento(t, 'frenazo', a); }
    if (a.s > r.len + 15) a.fin = true;
  };
  const luzAntes = [null, null, null, null];
  for (let k = 0; k < nT; k++) {
    const t = k * DT;
    for (const a of A) { a.p = pos(a.ru, a.s); a.rem = a.T.rem ? remolque(a.ru, a.T.rem, a.s, a.p) : null; if (a.ptaT != null) a.pta = puertaDe(a); }
    // cambios del semáforo
    if (g.luces) for (let q = 0; q < 4; q++) { const l = g.luz(q, t); if (l && l !== luzAntes[q]) { if (k) eventos.push({ t, tipo: l + q, id: 'sem' }); luzAntes[q] = l; } }
    if (g.flechaVerde) for (const f of g.flechasVerdes) for (const [z] of f.verde) if (t >= z && t < z + DT - 1e-9) eventos.push({ t, tipo: 'flecha', id: 'sem' });
    if (g.agente) for (const f of g.agente.fases) if (f.gesto && t >= f.t && t < f.t + DT - 1e-9) eventos.push({ t, tipo: f.gesto, id: 'agente' });      // cada señal del agente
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
    // golpes contra una puerta abierta
    for (const f of A) {
      if (!f.pta) continue;
      const ef = esquinas(f.pta[0], f.pta[1], f.pta[2], 1.1, 0.9);
      for (const c of A) {
        if (c === f || c.fijo || c.fin || c.choque >= 0) continue;
        if (!rects(c.d.tipo, { x: c.p[0], y: c.p[1], h: c.p[2], rem: c.rem }).some(q => solapan(esquinas(q.x, q.y, q.h, q.L, q.W), ef))) continue;
        eventos.push({ t, tipo: 'choque', id: c.d.id, con: f.d.id, x: (c.p[0] + f.pta[0]) / 2, y: (c.p[1] + f.pta[1]) / 2 });
        c.choque = t; c.v = 0;
      }
    }
    for (const a of A) {
      a.S[k] = a.s; a.V[k] = a.atras ? -a.v : a.v; a.AC[k] = a.a;
      if (a.fijo && a.d.puerta && a.ptaT == null && t >= a.d.puerta.t) {      // el coche parado abre la puerta (si mira, cuando no pasa nadie)
        if (a.d.puerta.mira === false || !pasaAlguien(a)) { a.ptaT = t; evento(t, 'abrePuerta', a); }
        else if (!a.ev.esperaPuerta) { a.ev.esperaPuerta = 1; evento(t, 'esperaPuerta', a); }
      }
      if (a.choque >= 0 || a.fijo) { a.v = 0; a.a = 0; continue; }
      if (a.pie) { pasoPie(a, t); continue; }
      if (a.libre) { pasoLibre(a, t); continue; }
      const r = a.ru, d = a.d, prio = urg(a);
      let vd = 99;
      for (let q = 0; q <= LEJOS; q += 2) vd = Math.min(vd, Math.sqrt(vlim(a, a.s + q) ** 2 + 2 * b * q));
      const vTraza = vd; let dStop = 1e9;
      const para = (sp) => { if (a.s <= sp + 0.3) { dStop = Math.min(dStop, sp - a.s); vd = Math.min(vd, Math.sqrt(2 * Math.min(1.5, b) * Math.max(0, sp - a.s)) + 0.3); } };
      a.espera = false; a.ret = null;
      const enLinea = a.s <= a.sStop + 0.3;
      // semáforo: rojo, ámbar (para si puede hacerlo con normalidad; anexo I, 4.2.c) y arranque con el verde
      const orden = g.agente ? g.agente.orden(r.entra, t) : null;      // el agente manda sobre el semáforo (saltaAgente: true = no le hace caso)
      const lz = orden && !d.saltaAgente ? orden : g.flechaVerde && g.flechaVerde(r.entra, r.giro, t) ? 'verde' : g.luces ? g.luz(r.entra, t) : null;
      if (lz !== 'ambar') a.ambar = null;
      if (orden === 'verde') a.lanzado = false;
      if (lz && enLinea && !a.lanzado) {
        if (prio) { /* el prioritario no se para por el semáforo: entra con precaución (más abajo) */ }
        else if (lz === 'rojo' && !d.saltaRojo) { para(a.sStop); a.espera = true; a.ret = 'rojo'; a.tRojo = t; }
        else if (lz === 'ambar') {
          if (a.ambar == null) { a.ambar = d.pasaAmbar || a.sStop - a.s < a.v * a.v / 6.4 ? 'pasa' : 'para'; if (a.ambar === 'pasa') a.lanzado = true; }
          if (a.ambar === 'para') { para(a.sStop); a.espera = true; a.ret = 'rojo'; a.tRojo = t; }
        } else if (lz === 'verde' && a.tRojo != null && t - a.tRojo < (d.reac ?? 0.8) && a.v < 1) { para(a.sStop); a.ret = 'rojo'; }
      }
      if (d.pasaAmbar && a.lanzado && a.s < r.sCaja1) vd = Math.max(vd, d.pasaAmbar / 3.6);
      const vLibre = vd;                                     // lo que pide el recorrido, antes de mirar a nadie
      // stop: detenerse del todo ante la línea, venga alguien o no (señal R-2)
      const conStop = !g.luces && g.senal[r.entra] === 'stop';
      if (conStop && d.stop !== false && !prio && !a.hizoStop && enLinea) {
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
        if (j === a || j.fin || j.pie || j.fijo || j.libre || (d.ignora && d.ignora.includes(j.d.id)) || !debe(a, j)) continue;
        const l = lado(a, j);
        if (d.soloMira && l !== (d.soloMira === 'izq' ? 3 : 1)) continue;
        if ((j.d.sinLuces || j.d.borrado) && d.veA && hyp(j.p[0] - a.p[0], j.p[1] - a.p[1]) > veAhora(d.veA, t)) continue;      // de noche y sin luces: todavía no lo ve
        const z = zona(a, j); if (!z) continue;
        const centro = r.giro === 'izq' && l === 2 && !r.maniobra, sp = r.maniobra ? (enLinea && z.a0 > r.sLin ? a.sStop : Math.max(0, z.a0 - 0.5)) : centro ? Math.min(a.sCentro, z.a0 - 0.3) : a.sCede;
        if (a.s > sp + 0.3 || sp - a.s > VE) continue;                                         // ya he pasado el sitio de esperar, o aún estoy lejos
        if (d.frenaTarde && !cedL && sp - a.s > a.v * a.v / 10.4) continue;                // cede, pero no toca el freno hasta última hora
        if (!(centro ? cedC : cedL) && sp - a.s < a.v * a.v / (d.frenaTarde ? 13 : 7)) continue;   // ya no puedo parar ahí con normalidad
        if (!amenaza(a, j, z)) continue;
        para(sp); a.espera = true; a.ret = a.ret || 'cede';
        if (centro) cedeCentro = cedeCentro || sp - a.s < 6; else cediendo = cediendo || sp - a.s < 22;   // (para el rótulo: cuando ya se le ve aflojar)
        if (centro) a.cedC = true; else a.cedL = true;
      }
      // el ciclista que sigue recto al lado del que gira (art. 64.2.b): se le deja pasar antes de cortarle el camino
      let cedeBici = false; const cedB = a.cedB; a.cedB = false;
      if (r.giro !== 'recto' && d.cedeBici !== false && d.cede !== false && a.T.clase !== 'dosRuedas') for (const j of A) {
        if (j === a || j.fin || j.pie || j.fijo || j.libre || j.d.tipo !== 'ciclista' || j.ru.entra !== r.entra || j.choque >= 0) continue;
        if ((j.d.sinLuces || j.d.borrado) && d.veA && hyp(j.p[0] - a.p[0], j.p[1] - a.p[1]) > veAhora(d.veA, t)) continue;
        const z = zona(a, j); if (!z || j.s > z.b1) continue;
        const sp = z.a0 - 0.6;
        if (a.s > sp + 0.3 || (!cedB && sp - a.s < a.v * a.v / 7) || !amenaza(a, j, z)) continue;
        para(sp); a.espera = true; a.ret = a.ret || 'bici'; a.cedB = true; cedeBici = cedeBici || sp - a.s < 22;
      }
      // vehículo prioritario (art. 67.2): puede pasar en rojo o sin prioridad, pero llega muy despacio y no entra hasta que los
      // demás se han parado o le están dejando pasar
      let sinPaso = false;
      if (prio && d.precaucion !== false && a.s <= a.sStop + 0.3) {
        sinPaso = lz === 'rojo' || lz === 'ambar' || (!g.luces && (!!g.senal[r.entra] || g.sinSenales));
        if (sinPaso) vd = Math.min(vd, Math.sqrt((((d.vel && d.vel.linea) ?? 10) / 3.6) ** 2 + 3 * Math.max(0, a.sStop - a.s)));
        for (const j of A) {
          if (j === a || j.fin || j.pie || j.fijo || j.libre || j.choque >= 0 || urg(j) || (d.ignora && d.ignora.includes(j.d.id))) continue;
          const z = zona(a, j); if (!z || j.s > z.b1 || (!sinPaso && !debeN(a, j))) continue;
          const sp = r.giro === 'izq' && lado(a, j) === 2 ? Math.min(a.sCentro, z.a0 - 0.3) : a.sStop;
          if (a.s > sp + 0.3) continue;
          const parado = j.v < 0.5 && j.s < z.b0, deja = j.espera && j.s < z.b0 - 0.5 && (j.ret === 'cede' || j.ret === 'rojo' || j.ret === 'stop');
          if (parado || deja || tiempo(z.b0 - j.s, j.v, Math.max(j.v, j.vJ)) > tiempo(z.a1 - a.s, a.v, Math.max(a.vJ, 1)) + 3) continue;
          para(sp); a.espera = true; a.ret = 'precaucion';
        }
      }
      // peatones: se deja pasar al que cruza (tenga o no prioridad: arts. 65.1.b y 46.1.a) y al que va a cruzar por su paso (art. 65.1.a)
      let cedePie = false; const cedP = a.cedP || {}, noCede = []; a.cedP = {};
      for (const p of A) {
        if (!p.pie || p.fin || (d.ignoraPie && d.ignoraPie.includes(p.d.id))) continue;
        const z = zonaPie(a, p), pFin = z && d.hastaAcera ? Math.max(z.p1, p.ru.sCaja1) : z && z.p1;      // hastaAcera: no arranca hasta que el peatón pisa la otra acera
        if (!z || a.s > z.v1 || p.s > pFin) continue;
        if (d.veA && z.v0 - a.s > veAhora(d.veA, t)) continue;                                             // todavía no lo ve
        const enCalzada = p.entro && p.s > p.ru.sLin + 0.1, prio = prioPie(p, t), vaACruzar = prio && !enCalzada && p.s > p.ru.sLin - (p.T.clase === 'persona' ? 4 : Math.max(4, p.vA * (g.biciDoble === p.ru.cruza ? 5.5 : 3))) && !(g.luces && g.luzPeaton(p.ru.cruza, t) !== 'verde');
        if (!enCalzada && (!vaACruzar || urg(a))) continue;      // (ante un prioritario, quien va a pie espera en la acera: art. 122.5)
        // dónde se espera: ante la línea si el paso está entre ella y el cruce; para girar a la izquierda, en el centro (sin estorbar); si no, un metro antes
        let sp = z.v0 - 1; if (g.biciDoble === p.ru.cruza && r.sale === p.ru.cruza) sp -= Math.max(0, p.d.ruta.a - g.aPaso[p.ru.cruza] - 1.25);      // con dos sentidos se espera antes del primero, no entre uno y otro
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
      if (d.bloquea !== true && d.atento !== false && !r.maniobra && a.s <= a.sStop + 0.3 && a.sStop - a.s < 30) {
        const fondo = g.paso[r.sale] ? g.aPaso[r.sale] + 4.3 - g.caja[r.sale] : 0, s0 = r.sCaja1 + fondo;      // pasado el cruce y, si lo hay, el paso de peatones
        for (const j of A) {
          if (j === a || j.fin || j.pie || j.v > 1.5 || j.choque >= 0 || noEntra) continue;      // (de los que han chocado se ocupa la regla de más abajo)
          for (const q of [j.p, j.rem, j.rem?.rem]) {
            if (!q || noEntra) continue;
            const Lj = medDe(j, q).L / 2 + 0.3, Wj = medDe(j, q).W / 2 + 0.6, c = Math.cos(q[2]), sn = Math.sin(q[2]);
            for (let m = r.sCaja0; m < s0 + a.T.L + largoRem(a.T) + 1.5; m += 0.5) {
              const P = pos(r, m), dx = P[0] - q[0], dy = P[1] - q[1];
              if (Math.abs(dx * c + dy * sn) <= Lj && Math.abs(-dx * sn + dy * c) <= Wj) { noEntra = true; break; }
            }
          }
        }
        if (noEntra) { para(a.sStop); a.espera = true; a.ret = a.ret || 'atasco'; }
      }
      // paradas marcadas en la escena
      let marcada = false;
      for (const pe of (d.paraEn || [])) {
        const sp = pe.dLin != null ? r.sLin - pe.dLin : pe.s;
        let vale = pe.hasta != null ? t < pe.hasta : !!pe.hastaPase;
        if (pe.desde != null && t < pe.desde) vale = false;
        if (vale && pe.hastaPase) {      // se queda ahí hasta que el otro ha pasado de largo (por delante si van en el mismo sentido; por detrás si viene de frente)
          const j = A.find(x => x.d.id === pe.hastaPase), P = pos(r, sp);
          if (!j || j.fin) vale = false;
          else { const av = (j.p[0] - P[0]) * Math.cos(P[2]) + (j.p[1] - P[1]) * Math.sin(P[2]), m = (a.T.L + j.T.L) / 2 + 2; vale = Math.cos(j.p[2] - P[2]) > 0 ? av < m : av > -m; }
        }
        if (vale && a.s <= sp + 0.3) { para(sp); marcada = true; }
      }
      if (paraOrden(a, t, para)) marcada = true;
      a.atras = !!r.enAtras && r.enAtras(a.s + 0.05) && !(a.orden.para.find(o => !o.hecha && Math.abs(o.s - a.s) < 0.3));
      // cambio de carril (un desplazamiento de 2,5 m o más): antes de moverse se mira que no haya nadie al lado ni llegando por ahí (art. 74.2)
      let cedeCarril = false;
      if (r.sLat0 != null && (Math.abs(r.latM) >= 2.5 || d.veFrente) && d.mira !== false && a.s < r.sLat0 + 1 && a.s > r.sLat0 - 20) {
        const c = Math.cos(a.p[2]), sn = Math.sin(a.p[2]), sg = r.latM > 0 ? -1 : 1;
        for (const j of A) {
          if (j === a || j.fin || j.pie || j.fijo) continue;
          const dx = j.p[0] - a.p[0], dy = j.p[1] - a.p[1], fx = dx * c + dy * sn, fy = (-dx * sn + dy * c) * sg;
          if (fy < 0.9 || fy > Math.abs(r.latM) + 1.3 || fx > (a.T.L + j.T.L) / 2 + 2.5 || fx < -(a.T.L + j.T.L) / 2 - 3 - Math.max(0, j.v - a.v) * 2.5) continue;
          para(r.sLat0); a.espera = true; a.ret = a.ret || 'carril'; cedeCarril = true; break;
        }
        // veFrente: 16 = para rodear algo pisa la mitad de los que vienen: espera si hay alguien de frente en esos metros o a punto de llegar
        if (d.veFrente && !cedeCarril) for (const j of A) {
          if (j === a || j.fin || j.pie || j.fijo || Math.cos(j.p[2] - a.p[2]) > -0.7) continue;
          const dx = j.p[0] - a.p[0], dy = j.p[1] - a.p[1], fx = dx * c + dy * sn, fy = (-dx * sn + dy * c) * sg;
          if (fy < 0.9 || fy > 5.5 || fx < -j.T.L / 2 || fx > d.veFrente + a.T.L + j.v * 5) continue;
          para(r.sLat0); a.espera = true; a.ret = a.ret || 'carril'; cedeCarril = true; break;
        }
      }
      // alguien se me mete (ya está en mi paso, o viene tan lanzado que no va a parar): freno para no llegar hasta él
      if (d.atento !== false) for (const j of A) {
        if (j === a || j.fin || j.pie || j.fijo || (d.ignora && d.ignora.includes(j.d.id))) continue;
        if ((j.d.sinLuces || j.d.borrado) && d.veA && hyp(j.p[0] - a.p[0], j.p[1] - a.p[1]) > veAhora(d.veA, t)) continue;
        const z = zona(a, j); if (!z || a.s > z.a1 || j.s > z.b1) continue;
        const dentro = j.s > z.b0 - 0.1, lanzado = j.v > 0.5 && z.b0 - j.s < j.v * j.v / 8 + 0.3;
        if (!dentro && !lanzado) continue;
        if (j.choque < 0 && tiempo(z.b1 - j.s, j.v, Math.max(j.v, j.vJ)) + 0.4 < tiempo(z.a0 - a.s, a.v, Math.max(a.v, a.vJ))) continue;   // cuando yo llegue ya se habrá ido
        a.visto[j.d.id] ??= t; if (t - a.visto[j.d.id] < (d.reac ?? 0.4)) continue;
        para(z.a0 - 0.5);
      }
      // no comerse al de delante
      if (d.atento !== false) vd = delante(a, vd, t);
      a.a = Math.max(vd < vLibre ? -FMAX : -Math.min(2.5, FMAX), Math.min(ACEL, (vd - a.v) / 0.7));   // sin nadie delante no se frena fuerte: solo se deja de correr
      if (dStop < 1e8) { // frenada progresiva hasta el punto de parada
        if (dStop < 0.15) a.a = -Math.min(3, FMAX, a.v / DT);
        else { const nec = a.v * a.v / (2 * dStop); if (nec > 1.0) a.a = Math.max(-FMAX, Math.min(a.a, -nec)); }
      }
      if (d.pedales) a.a = d.pedales(t, a.v, a.a, vTraza);      // lo conduce una persona (conduce.js): el recorrido es el suyo; el gas y el freno, de quien conduce
      if (d.din) a.a = Math.max(-FMAX * d.din.fr, Math.min(d.din.ac, a.a));      // el vehículo de otro permiso frena y acelera a su manera (permisos.js)
      const s1 = a.s; a.v = Math.max(0, a.v + a.a * DT); a.s += a.v * DT;
      // sucesos
      const una = (n, cond, ex) => { if (cond && !a.ev[n]) { a.ev[n] = 1; evento(t, n, a, ex); } };
      const cruza = sx => s1 < sx && a.s >= sx;
      una('cede', cediendo);
      una('cedeCentro', cedeCentro);
      una('stop', !!a.hizoStop);
      una('para', (a.espera || marcada) && a.v < 0.15);
      una('seCuela', d.cede === false && cruza(a.sStop - 8));
      una('saltaStop', conStop && !a.hizoStop && !prio && cruza(r.sLin));
      una('pasaAmbar', lz === 'ambar' && !orden && cruza(r.sLin));
      una('pasaRojo', lz === 'rojo' && !orden && cruza(r.sLin));
      una('saltaAgente', orden === 'rojo' && cruza(r.sLin));
      una('entra', cruza(r.sLin));
      una('gira', r.giro !== 'recto' && cruza(Math.max(r.sGiro0, r.sLin + 0.5, r.giro === 'izq' ? a.sCentro + 0.6 : 0)), { lado: r.giro });   // a la izquierda: cuando empieza a pisar el sentido contrario
      una('sale', cruza(r.sCaja1));
      una('fuera', cruza(r.sFuera));
      una('atras', !!a.atras && a.v > 0.1);
      una('asoma', !!d.asoma && a.s > a.sStop + 0.6 && (!conStop || !!a.hizoStop));                // empieza a asomarse, pasada la línea
      una('cedePeaton', cedePie);
      una('noCedePeaton', noCede.some(cruza));
      una('noEntra', noEntra && a.v < 0.15);
      una('cedeBici', cedeBici);
      una('cedeCarril', cedeCarril);
      una('desvia', r.sLat0 != null && cruza(r.sLat0));
      una('precaucion', sinPaso && a.sStop - a.s < 10);
      if (d.grupo && a.ev.entra) gDentro[d.grupo] = true;
      // parado dentro del cruce detrás de otro que no se mueve (no cuenta el que espera en el centro para girar a la izquierda)
      if (a.tras && a.v < 0.1 && !a.cedC && a.s > r.sCaja0 - a.T.L / 2 && a.s < r.sCaja1 + a.T.L / 2) { a.tBloq ??= t; una('bloquea', t - a.tBloq >= 1.5); } else a.tBloq = null;
      if (a.a < Math.max(-4.5, 0.4 - FMAX) && a.v > 2 && !a.ev.frenazo) { a.ev.frenazo = 1; evento(t, 'frenazo', a); }
      if (a.s > r.len + 15) a.fin = true;
    }
  }
  for (const a of A) avisaConTiempo(a.ru, a.S);
  // duración útil
  let dur = 0;
  for (const a of A) {
    let tf = (nT - 1) * DT;
    if (a.fijo) tf = a.ptaT != null ? a.ptaT + 2.5 : 0;
    else if (a.choque >= 0) tf = a.choque + 5;
    else if (a.libre && a.ru.def.quedaParado) { for (let k = 0; k < nT; k++) if (a.S[k] >= a.ru.sP[a.ru.pasos.length] - 0.01) { tf = k * DT + 2.5; break; } }
    else if (a.ru.queda) { for (let k = 0; k < nT; k++) if (a.S[k] >= a.ru.len - 0.5) { tf = k * DT + 2.5; break; } }
    else for (let k = 0; k < nT; k++) if (a.S[k] > a.ru.sFuera + (a.pie ? Math.min(2, a.ru.len - a.ru.sFuera - 0.5) : a.libre ? 18 : 25)) { tf = k * DT; break; }
    dur = Math.max(dur, tf);
  }
  if (esc.durMin) dur = Math.max(dur, esc.durMin);      // escenas en las que el protagonista está parado: lo que duran como poco
  const ch = eventos.find(e => e.tipo === 'choque'); if (ch) dur = Math.min(dur, ch.t + 5);
  dur = Math.min(dur, (nT - 1) * DT);
  eventos.sort((x, y) => x.t - y.t);
  return { g, actores: A, eventos, dur, nT };
}

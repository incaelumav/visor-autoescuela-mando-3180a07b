// propios_piezas.js — lo que un caso propio puede llevar de más: pregunta para la clase, la versión «Mal», el firme y las piezas de la calle.
// Sin three.js y sin página: lo usan propios.js (el creador) y las pruebas en Node. Todos los campos son opcionales: un caso guardado antes no los trae.
//   caso.pregunta = { p, op: [2 o 3 respuestas], buena: cuál es la buena (0, 1 o 2), para: segundo en que se para, porque? }
//   caso.mal      = { i: qué vehículo se equivoca, error: una clave de ERRORES, mas?: segundos que llega después (o antes, en negativo) para que el error se note }
//   caso.suelo    = 'lluvia' | 'nieve' | 'hielo'
//   caso.piezas   = [{ que, … }]    en cruces y glorietas llevan «brazo» (0 derecha, 1 arriba, 2 izquierda, 3 abajo); en la carretera, «sitio» y «sentido»
//     senal { cod, cifra? }   ·   averiado { donde: 'carril' | 'arcen' (solo carretera) }   ·   obras   ·   furgo   ·   seto { lado: 'der' | 'izq' }
import { TIPOS } from './sim.js?v=6f33fce730';

export const MAX_PIEZAS = 6, MAX_PREGUNTA = 140, MAX_RESPUESTA = 80, MAX_PORQUE = 220, MAX_PARA = 120, MAX_MAS = 4;
export const SUELOS_CASO = { '': 'Seco', lluvia: 'Lluvia', nieve: 'Nieve', hielo: 'Hielo' };
export const FIRME = { lluvia: 'mojado', nieve: 'nieve', hielo: 'hielo' };
// Errores de siempre: el nombre que ve el profesor y cómo se dice en el botón «Mal: A …»
export const ERRORES = { nocede: ['No cede', 'no cede'], justo: ['Sale justo', 'sale justo'], deprisa: ['Va deprisa', 'va deprisa'], nomira: ['No mira', 'no mira'], tarde: ['Frena tarde', 'frena tarde'] };
export const PIEZAS_CASO = { senal: 'Una señal', averiado: 'Coche averiado', obras: 'Obras', furgo: 'Furgoneta aparcada', seto: 'Seto' };
// Señales que se pueden poner, con el nombre que ve el profesor. El ceda, el stop, el semáforo y el paso de peatones se ponen en su sitio, no aquí.
export const SENALES_PONER = { 'R-301': 'Velocidad máxima', 'R-305': 'No adelantar', 'R-302': 'No girar a la derecha', 'R-303': 'No girar a la izquierda', 'R-101': 'Entrada prohibida', 'R-307': 'No parar ni aparcar', 'R-308': 'No aparcar', 'R-3': 'Calzada con prioridad', 'P-1': 'Cruce con prioridad', 'P-4': 'Glorieta', 'P-3': 'Semáforos', 'P-20a': 'Peatones', 'P-21a': 'Niños', 'P-13a': 'Curva a la derecha', 'P-13b': 'Curva a la izquierda', 'P-15a': 'Resalte', 'P-17': 'Se estrecha', 'P-18': 'Obras', 'P-19': 'Suelo resbaladizo', 'P-24': 'Animales sueltos', 'P-34': 'Hielo o nieve', 'P-50': 'Otros peligros' };
export const CIFRAS = [20, 30, 40, 50, 60, 70, 80, 90, 100, 110, 120];
const esObj = o => !!o && typeof o === 'object' && !Array.isArray(o), num = (n, a, b) => typeof n === 'number' && Number.isFinite(n) && n >= a && n <= b;

// Un texto escrito por alguien: fuera lo que serviría para meter HTML y lo que no se ve. Se limpia aquí aunque quien lo pinte también lo escape.
export function limpiaTexto(s, max = MAX_PREGUNTA) {
  return String(s ?? '').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u2069\ufeff]/g, ' ').replace(/"([^"]*)"/g, '«$1»').replace(/[<>&"`]/g, '').replace(/'/g, '’').replace(/\s+/g, ' ').trim().slice(0, max).trim();
}
// ¿Qué piezas se pueden poner aquí? En la glorieta los coches no saben rodear un estorbo: solo señales y setos.
export const piezasDe = (tipo, forma) => (tipo === 'carretera' ? (forma === 'doble' ? ['senal', 'averiado', 'obras', 'furgo', 'seto'] : ['senal', 'averiado', 'obras']) : tipo === 'cruce' ? ['senal', 'averiado', 'obras', 'furgo', 'seto'] : ['senal', 'seto']);
export const ESTORBA = ['averiado', 'obras', 'furgo'];      // ocupan sitio: hay que rodearlos
// ¿Está en medio del carril? (en la carretera, el averiado puede estar en el arcén y la furgoneta aparcada siempre lo está)
export const enCarril = z => z.que === 'obras' || (z.que === 'averiado' && z.donde !== 'arcen');

// Limpia lo de más de un caso. x: lo que ha llegado; c: { tipo, forma, vehiculos }; mal(txt): apunta un error. → solo lo que haya, ya rehecho.
export function valExtras(x, c, mal, maxSitio) {
  const s = {}, via = c.tipo === 'carretera', T = c.tipo === 'cruce' && c.forma === 'T';
  if (x.suelo != null && x.suelo !== '') { if (typeof x.suelo !== 'string' || !Object.hasOwn(FIRME, x.suelo)) mal('El estado del suelo no es válido.'); else s.suelo = x.suelo; }
  if (x.mal != null) {
    const m = x.mal; if (!esObj(m) || !Number.isInteger(m.i) || m.i < 0 || m.i >= c.vehiculos.length || typeof m.error !== 'string' || !Object.hasOwn(ERRORES, m.error)) mal('El error de la versión «Mal» no es válido.'); else if (m.mas != null && !num(m.mas, -MAX_MAS, MAX_MAS)) mal('Los segundos de la versión «Mal» no son válidos.'); else s.mal = { i: m.i, error: m.error, ...(m.mas ? { mas: m.mas } : {}) };
  }
  if (x.pregunta != null) {
    const q = x.pregunta, op = esObj(q) && Array.isArray(q.op) && q.op.length <= 3 && q.op.every(o => typeof o === 'string') ? q.op.map(o => limpiaTexto(o, MAX_RESPUESTA)) : null, p = esObj(q) && typeof q.p === 'string' ? limpiaTexto(q.p) : '';
    if (!op || op.length < 2 || op.some(o => !o)) mal('La pregunta necesita dos o tres respuestas escritas.');
    else if (!p) mal('Falta escribir la pregunta.');
    else if (new Set(op.map(o => o.toLowerCase())).size < op.length) mal('Hay dos respuestas iguales.');
    else if (!Number.isInteger(q.buena) || q.buena < 0 || q.buena >= op.length) mal('Falta marcar cuál es la buena.');
    else if (!num(q.para, 0, MAX_PARA)) mal('El segundo en que se para no es válido.');
    else { s.pregunta = { p, op, buena: q.buena, para: Math.round(q.para * 10) / 10 }; const w = typeof q.porque === 'string' ? limpiaTexto(q.porque, MAX_PORQUE) : ''; if (w) s.pregunta.porque = w; }
  }
  if (x.piezas != null) {
    if (!Array.isArray(x.piezas) || x.piezas.length > MAX_PIEZAS) mal(`Como máximo, ${MAX_PIEZAS} piezas.`);
    else {
      const vale = piezasDe(c.tipo, c.forma), L = x.piezas.map(z => {
        if (!esObj(z) || typeof z.que !== 'string' || !vale.includes(z.que)) { mal('Hay una pieza que aquí no se puede poner.'); return null; }
        const o = { que: z.que };
        if (via) { if (!num(z.sitio, -maxSitio, maxSitio) || (z.sentido !== 1 && z.sentido !== -1)) mal('El sitio de una pieza no es válido.'); o.sitio = z.sitio; o.sentido = z.sentido; }
        else { if (!Number.isInteger(z.brazo) || !num(z.brazo, 0, 3) || (T && z.brazo === 1)) mal('Una pieza está en una calle que no existe.'); o.brazo = z.brazo; }
        if (z.que === 'senal') { if (typeof z.cod !== 'string' || !Object.hasOwn(SENALES_PONER, z.cod)) mal('Esa señal no se puede poner.'); o.cod = z.cod; if (z.cod === 'R-301') { if (!CIFRAS.includes(z.cifra)) mal('La velocidad de una señal no es válida.'); o.cifra = z.cifra; } }
        if (z.que === 'seto') { if (z.lado !== 'der' && z.lado !== 'izq') mal('El lado de un seto no es válido.'); o.lado = z.lado; }
        if (z.que === 'averiado' && via) { if (z.donde !== 'carril' && z.donde !== 'arcen') mal('El sitio del coche averiado no es válido.'); o.donde = z.donde; }
        return o;
      });
      if (!via && ESTORBA.length) for (let q = 0; q < 4; q++) if (L.filter(o => o && o.brazo === q && ESTORBA.includes(o.que)).length > 1) mal('Solo cabe un estorbo en cada calle.');
      if (L.length) s.piezas = L;
    }
  }
  return s;
}
// Una pieza nueva, en un sitio que no esté cogido. → la pieza, o null si no cabe otra
export function nuevaPieza(que, c) {
  const P = c.piezas || [], o = { que };
  if (c.tipo === 'carretera') { o.sitio = que === 'senal' ? -60 : que === 'seto' ? 40 : 30; while (P.some(z => Math.abs(z.sitio - o.sitio) < 25 && z.sentido !== -1) && o.sitio < 130) o.sitio += 30; o.sentido = 1; }
  else {
    const T = c.tipo === 'cruce' && c.forma === 'T', est = ESTORBA.includes(que), q = [3, 0, 2, 1].filter(b => !(T && b === 1)).find(b => !P.some(z => z.brazo === b && (est ? ESTORBA.includes(z.que) : z.que === que)));
    if (q == null && est) return null; o.brazo = q ?? 3;
  }
  if (que === 'senal') { o.cod = 'R-301'; o.cifra = c.tipo === 'carretera' ? 60 : 30; } if (que === 'seto') o.lado = c.tipo === 'carretera' ? 'der' : 'izq'; if (que === 'averiado' && c.tipo === 'carretera') o.donde = 'carril';
  return o;
}
// ¿Quién es X1, X2…? Los estorbos llevan esas letras en el motor.
export const nombreEstorbo = z => ({ averiado: 'el coche averiado', obras: 'la furgoneta de las obras', furgo: 'la furgoneta aparcada' })[z.que];

// ---------- Piezas dentro de la escena ----------
// g: geometría (geomDe). Añade a «esc» señales, setos y conos, y devuelve los actores quietos [{ id: 'X1', … }], iguales en «Bien» y en «Mal».
const HUECO = 10, W_ = t => TIPOS[t].W;
export function ponPiezas(esc, c, g) {
  const quietos = [], P = c.piezas || [], via = c.tipo === 'carretera', cr = c.tipo === 'cruce'; if (!P.length) return quietos;
  const senales = [], pintadas = [], vs = [], n = {}; let k = 0;
  for (const z of P) {
    const id = ESTORBA.includes(z.que) ? 'X' + ++k : '';
    if (via) {
      const s = z.sentido, u = z.sitio, cen = g.der(1, u, s), borde = g.pavDer(u, s);
      if (z.que === 'senal') vs.push({ tipo: z.cod, u, s, ...(z.cifra ? { texto: String(z.cifra) } : {}) });
      else if (z.que === 'seto') pintadas.push({ que: 'seto', s, pts: [[u - 13, borde + 1.6], [u + 13, borde + 1.6]], alto: 2.1 });
      else if (z.que === 'furgo') quietos.push({ id, nombre: 'Furgoneta aparcada', tipo: 'furgo', color: 0xe8e8e2, sentido: s, carril: 'arcen', orilla: Math.max(0, W_('furgo') / 2 + 0.25 - g.arcen / 2), u, parado: true, sinConductor: true });
      else if (z.que === 'averiado') quietos.push({ id, nombre: 'Averiado', tipo: 'turismo', color: 0x9aa3ad, sentido: s, carril: z.donde === 'arcen' ? 'arcen' : 1, ...(z.donde === 'arcen' ? { orilla: Math.max(0, W_('turismo') / 2 + 0.2 - g.arcen / 2) } : {}), u, parado: true, averiado: true, luz: 'emerg', v16: true });
      else {
        quietos.push({ id, nombre: 'Obras', tipo: 'furgo', color: 0xf2b01e, sentido: s, carril: 1, u, parado: true, sinConductor: true, luz: 'emerg' });
        vs.push({ tipo: 'P-18', u: u - s * 90, s, obra: true });
        pintadas.push({ que: 'conos', s, pts: [[u - s * 26, cen + 1.6], [u - s * 12, cen - 1.5], [u + s * 8, cen - 1.5]], cada: 5 });
      }
      continue;
    }
    const q = z.brazo;
    if (z.que === 'senal') { n[q] = (n[q] ?? 20) + 8; senales.push({ tipo: z.cod, q, d: n[q], ...(z.cifra ? { texto: String(z.cifra) } : {}) }); }
    else if (z.que === 'seto') {
      const sg = z.lado === 'der' ? 1 : -1;
      if (cr) { const a = g.hw[(q + 1) % 4] + 3.7, b = g.hw[q] + 1.4; pintadas.push({ que: 'seto', brazo: q, pts: [[a, sg * b], [a, sg * (b + 24)]], alto: 2.1 }); }
      else { const r = g.Rout + 3.4, a0 = Math.asin((g.med + Math.max(g.nEnt, g.nSal) * g.w + 1.8) / r), pts = []; for (let i = 0; i <= 6; i++) { const w = a0 + (62 * Math.PI / 180 - a0) * i / 6; pts.push([r * Math.cos(w), sg * r * Math.sin(w)]); } pintadas.push({ que: 'seto', brazo: q, pts, alto: 2.1 }); }
    } else {
      const a = g.aLin[q] + HUECO + (z.que === 'furgo' ? 0 : 4), b = sitioEstorbo(z, g, q);
      quietos.push({ id, nombre: z.que === 'averiado' ? 'Averiado' : z.que === 'obras' ? 'Obras' : 'Furgoneta aparcada', tipo: z.que === 'averiado' ? 'turismo' : 'furgo', color: z.que === 'averiado' ? 0x9aa3ad : z.que === 'obras' ? 0xf2b01e : 0xe8e8e2, ruta: { fijo: { brazo: q, a, b } }, ...(z.que === 'furgo' ? {} : { emerg: true }), ...(z.que === 'averiado' ? {} : { sinConductor: true }) });
      if (z.que === 'obras') { senales.push({ tipo: 'P-18', q, d: a - g.aLin[q] + 22, obra: true }); pintadas.push({ que: 'conos', brazo: q, pts: [[a + 10, b + 1.5], [a + 6.500, b - 1.3], [a - 4.5, b - 1.3]], cada: 2.2 }); }
    }
  }
  if (senales.length) esc.senales = senales; if (pintadas.length) esc.pintadas = pintadas; if (vs.length) esc.via.senales = [...(esc.via.senales || []), ...vs];
  if (P.some(z => z.que === 'seto') && !via) esc.urbana = false;      // un seto en la esquina: las afueras, no una acera de ciudad
  return quietos;
}
const sitioEstorbo = (z, g, q) => (z.que === 'furgo' ? g.hw[q] + 0.35 - W_('furgo') / 2 : g.w / 2);
// Cómo rodea un vehículo el estorbo de su calle (solo en cruces): ruta.lat de cruces.js. → null si no hay ninguno
export function rodea(c, g, d) {
  const z = c.tipo === 'cruce' && (c.piezas || []).find(o => o.brazo === d.entra && ESTORBA.includes(o.que)); if (!z) return null;
  const q = d.entra, T = TIPOS[z.que === 'averiado' ? 'turismo' : 'furgo'], borde = sitioEstorbo(z, g, q) - T.W / 2 - (z.que === 'obras' ? 0.75 : 0.45), m = Math.min(0, borde - TIPOS[d.tipo].W / 2 - g.w / 2), dz = HUECO + (z.que === 'furgo' ? 0 : 4);
  if (m > -0.05) return null; const L = T.L / 2 + TIPOS[d.tipo].L / 2 + 0.8, lat = Math.round((m > -2.5 && m < -1.9 ? -2.5 : m) * 100) / 100, r = Math.min(12, 5 + Math.abs(lat) * 2.6);
  return { lat: [[dz + L + r, 0], [dz + L, lat], [dz - L, lat], [Math.max(-4, dz - L - r), 0]], dLin: Math.ceil(dz + L + r + 26) };
}
// ¿Le tapa algo la vista a quien llega por el brazo q? Un seto en su esquina, o una furgoneta aparcada en la calle de al lado (junto al bordillo de esa esquina).
export const tapado = (c, q) => (c.piezas || []).some(z => (z.que === 'seto' && z.brazo === q) || (z.que === 'furgo' && z.brazo === (q + 3) % 4));
// Los estorbos que un vehículo tiene por delante en su carril de la carretera, por orden: [índice del estorbo → 'X1'…]
export function porDelante(c, d) {
  const P = (c.piezas || []).filter(z => ESTORBA.includes(z.que)); if (d.carril !== 'der' && d.carril !== 1) return [];
  return P.map((z, i) => ({ z, id: 'X' + (i + 1) })).filter(o => enCarril(o.z) && o.z.sentido === d.sentido && (o.z.sitio - d.sitio) * d.sentido > 15).sort((a, b) => (a.z.sitio - b.z.sitio) * d.sentido);
}

// ---------- La versión «Mal» ----------
// ¿Qué errores tienen sentido para este vehículo?
export function erroresDe(c, d) {
  if (c.tipo !== 'carretera') return Object.keys(ERRORES);
  const pasa = d.hace !== 'sigue' || porDelante(c, d).length > 0; return pasa ? ['nocede', 'justo', 'deprisa', 'nomira', 'tarde'] : ['deprisa', 'nomira', 'tarde'];
}
// Lo que hace el error en el motor. a: el actor ya hecho (se cambia); d: el vehículo del caso; c: el caso.
export function equivoca(a, d, c, error, mas = 0) {
  delete a.asoma; if (mas) a.t0 = (a.t0 || 0) + mas;
  const via = c.tipo === 'carretera', cruce = c.tipo === 'cruce', rapido = (v, f) => Math.round(v * f / 5) * 5;
  if (via) {
    const ap = f => { a.plan = (a.plan || []).map(p => (p.haz === 'adelanta' || p.haz === 'carril' ? { ...p, ...f(p) } : p)); };
    if (error === 'nocede') { a.cede = false; ap(p => (p.haz === 'adelanta' ? { mira: { frente: false, vision: false, atras: false, hueco: false }, desiste: false } : { cede: false, ajusta: false })); }
    if (error === 'justo') ap(p => (p.haz === 'adelanta' ? { mira: { frente: false, vision: false }, desiste: false, vuelve: 5 } : { hueco: { del: 0.25, det: 0.25 }, ajusta: false }));
    if (error === 'deprisa') { a.vel = Math.min(200, Math.max(rapido(d.vel, 1.4), d.vel + 20)); if (a.v != null) a.v = a.vel; a.exceso = true; a.distancia = 0.9; }
    if (error === 'nomira') { a.atento = false; a.cede = false; ap(p => (p.haz === 'adelanta' ? { mira: false, desiste: false, int: false } : { cede: false, ajusta: false, int: false })); }
    if (error === 'tarde') { a.reac = 2.2; a.distancia = 0.7; a.tFrente = 2.2; a.tPeligro = 1.6; }
    return a;
  }
  const solo = !c.vehiculos.some(o => o !== d && o.entra === d.entra);      // si comparte entrada, sigue guardando la distancia con el de delante
  if (error === 'nocede') { a.cede = false; if (cruce) { a.modera = false; a.stop = false; a.cedePie = 'nunca'; if (c.senal === 'semaforo') a.saltaRojo = true; } if (solo) a.atento = false; }
  if (error === 'justo') { a.hueco = -0.6; a.reac = 1.2; if (cruce) a.cedePie = false; }
  if (error === 'deprisa') { const f = v => Math.max(rapido(v, 1.6), v + 10); a.vel = { ...a.vel }; for (const k in a.vel) a.vel[k] = f(a.vel[k]); if (cruce) { a.modera = false; a.reac = 0.9; } }
  if (error === 'nomira') { a.atento = false; a.cede = false; a.mira = false; if (cruce) a.cedePie = 'nunca'; }
  if (error === 'tarde') { a.frenaTarde = true; a.reac = 1.5; if (cruce) a.cedePie = false; }
  return a;
}

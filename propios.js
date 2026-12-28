// propios.js — creador de casos propios: «uno viene por aquí, otro por allí». Sin three.js.
// Arriba, funciones puras (sirven en el navegador y en Node); abajo, montaCreador(), la ventana.
// Un caso es lo que elige la persona; aEscena() lo convierte en una escena del motor (sim.js) y saca los textos de lo que OCURRE,
// sin decir qué norma se cumple. TODO CASO PROPIO VA MARCADO COMO «Caso propio, sin revisar».
// Brazos: 0 este (derecha), 1 norte (arriba), 2 oeste (izquierda), 3 sur (abajo).
// Un vehículo puede llevar además (los dos son opcionales; los casos guardados antes no los traen):
//   traza: recorrido dibujado a mano. En cruces y glorietas, [ [[x, y], …], … ] en metros: un tramo hacia delante, el siguiente marcha
//          atrás, y así. En la carretera, [ [[u, carril], …] ]: por qué carril va desde cada punto de la vía ('der', 'izq', 'contra', 'arcen').
//   ordenes: [{ en: metros, vel: km/h } | { en, para: segundos }]: desde ahí va a esa velocidad, o se para ahí. «en» se cuenta desde la línea
//          del cruce o de la glorieta (negativo, antes de llegar), desde donde empieza el dibujo o, en la carretera, desde el centro.
// Y el caso puede llevar pregunta, mal (la versión «Mal»), suelo y piezas: ver propios_piezas.js. También opcionales.
import { simula, geomDe, creaRuta, pos, rects, esquinas, solapan, wrap, remolque, estado, TIPOS } from './sim.js?v=02b538803d';
import { creaRutaCruce, creaRutaPie, creaRutaTraza } from './cruces.js?v=02b538803d';
import { ERRORES, FIRME, SUELOS_CASO, PIEZAS_CASO, SENALES_PONER, CIFRAS, ESTORBA, MAX_PIEZAS, MAX_PREGUNTA, MAX_RESPUESTA, MAX_PORQUE, limpiaTexto, valExtras, piezasDe, nuevaPieza, nombreEstorbo, ponPiezas, rodea, tapado, porDelante, enCarril, MAX_PARA, erroresDe, equivoca } from './propios_piezas.js?v=02b538803d';
import { empaqueta, desempaqueta, MAX_ENLACE, MAX_QR } from './propios_enlace.js?v=02b538803d';
import { copiaDe } from './propios_copia.js?v=02b538803d';

export const CLAVE_PROPIOS = 'autoescuela-propios', SIN_REVISAR = 'Caso propio, sin revisar';
export const GRUPO_PROPIOS = { id: 'propios', nombre: 'Propios' };
export const MAX_VEHICULOS = 6, MAX_CASOS = 100, MAX_TEXTO = 20000, MAX_RETRASO = 20, VEL_MIN = 10, MAX_ORDENES = 6, MAX_PARADA = 20;
export const TIPOS_CASO = { glorieta1: 'Glorieta de 1 carril', glorieta2: 'Glorieta de 2 carriles', cruce: 'Cruce', carretera: 'Carretera' };
export const SENALES_CASO = { '': 'Sin señales', ceda: 'Ceda el paso arriba y abajo', stop: 'Stop arriba y abajo', semaforo: 'Semáforo' };
// Carretera: «sitio» son los metros a lo largo de la vía al empezar (0 = el centro); el sentido 1 va hacia la derecha del dibujo.
export const VIAS_CASO = { doble: 'Doble sentido', autovia: 'Autovía', acel: 'Autovía con entrada' };
export const HACE_CASO = { sigue: 'Sigue recto', adelanta: 'Adelanta al de delante', incorpora: 'Se incorpora' };
export const MAX_PEATONES = 4, MAX_SITIO = 170;
const VIA = { doble: { clase: 'convencional', vmax: 90, vista: 170 }, autovia: { clase: 'autovia', carriles: 2, vmax: 120, vista: 200 }, acel: { clase: 'autovia', carriles: 2, vmax: 120, vista: 200, aceleracion: { u0: -70, u1: 50, cuna: 70 } } };
const VEL_VIA = { furgo: [80, 90], bus: [90, 100], camion: [80, 90], bomberos: [80, 90], tractor: [40, 40], ciclista: [25, 25], patinete: [25, 25] };
const LENTOS = ['tractor', 'ciclista', 'patinete'];                      // no se ofrecen en la autovía
export const velMaxVia = (tipo, forma) => (Object.hasOwn(VEL_VIA, tipo) ? VEL_VIA[tipo] : [90, 120])[forma === 'doble' ? 0 : 1];
export const nuevoPeaton = (cruza = 3) => ({ cruza, lado: 'der', retraso: 0 });
// En la carretera, un peatón: { hace, sitio, lado: por qué borde (der, el de abajo del dibujo), retraso, quien? }. En la autovía solo puede ir por el arcén.
export const HACE_PIE = { cruza: 'Cruza', cara: 'Por el arcén, de cara a los coches', espalda: 'Por el arcén, de espaldas' };
export const nuevoPeatonVia = (forma = 'doble', sitio = 20) => ({ hace: forma === 'doble' ? 'cruza' : 'cara', sitio, lado: 'der', retraso: 0 });
export const VEH_CASO = ['turismo', 'furgo', 'bus', 'camion', 'moto', 'ciclista', 'patinete', 'tractor', 'bomberos'];
export const PIES_CASO = { peaton: 'A pie', peaton_perro: 'Con su perro', silla_ruedas: 'En silla de ruedas' };
const VEL_MAX = { ciclista: 25, patinete: 25, tractor: 40 };
export const velMax = tipo => (Object.hasOwn(VEL_MAX, tipo) ? VEL_MAX[tipo] : 60);
export const LADOS = ['Derecha', 'Arriba', 'Izquierda', 'Abajo'];
const DESDE = ['por la derecha', 'por arriba', 'por la izquierda', 'por abajo'];
const COLORES = ['#2f6fde', '#d6453a', '#3aa655', '#e08a1e', '#8a5cd6', '#e9e9ee'];
export const letra = i => 'ABCDEF'[i];
export const NOMBRE = { turismo: 'coche', furgo: 'furgoneta', bus: 'autobús', camion: 'camión', moto: 'moto', ciclista: 'bici', patinete: 'patinete', tractor: 'tractor', bomberos: 'camión de bomberos' };
const DT_ = 0.05, hyp = Math.hypot;
const nuevoId = () => 'P-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7).padEnd(5, '0');
const esObj = o => !!o && typeof o === 'object' && !Array.isArray(o);

// El nombre es siempre texto: se le quita lo que serviría para meter HTML, porque el visor lo pinta también en sus menús.
export function limpiaNombre(s) {
  return String(s ?? '').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2066-\u2069]/g, ' ').replace(/[<>&"`]/g, '').replace(/'/g, '’').replace(/\s+/g, ' ').trim().slice(0, 60).trim();
}

// ---------- El caso ----------
// En las glorietas A sale tres segundos después: así B ya viene por dentro cuando A llega.
export function nuevoVehiculo(i = 0, tipoCaso = 'glorieta1') {
  if (tipoCaso === 'carretera') return { tipo: i === 1 ? 'camion' : 'turismo', color: COLORES[i] || COLORES[0], sentido: i === 2 ? -1 : 1, carril: 'der', sitio: [-150, -100, 150, -20, 40, 100][i] ?? 0, retraso: 0, vel: i === 1 ? 60 : 90, hace: i ? 'sigue' : 'adelanta', cede: true };
  const cr = tipoCaso === 'cruce', entra = [3, cr ? 0 : 2, 2, 1, 0, 3][i] ?? 3;
  return { tipo: 'turismo', color: COLORES[i] || COLORES[0], entra, sale: (entra + 2) % 4, carril: 'ext', retraso: i === 5 ? 5 : i === 0 && !cr ? 3 : 0, vel: tipoCaso === 'glorieta2' ? 40 : 30, cede: true };      // calles de un carril por sentido: 30 (RGC 50.1); con dos, el límite es 50
}
export function nuevoCaso(tipo = 'glorieta1') {
  if (!Object.hasOwn(TIPOS_CASO, tipo)) tipo = 'glorieta1';
  return { v: 1, id: nuevoId(), nombre: '', tipo, forma: tipo === 'carretera' ? 'doble' : 'cruz', senal: '', peatones: [], vehiculos: [nuevoVehiculo(0, tipo), nuevoVehiculo(1, tipo)] };
}
// Casos para empezar: se abren sin guardar.
const con = (tipo, nombre, cambios = {}, vs = []) => { const c = Object.assign(nuevoCaso(tipo), { nombre }, cambios); vs.forEach((v, i) => { c.vehiculos[i] = Object.assign(c.vehiculos[i] || nuevoVehiculo(i, tipo), v); }); return c; };
export const EJEMPLOS = [
  { nombre: 'Dos coches en un cruce', caso: () => con('cruce', 'Dos coches en un cruce') },
  { nombre: 'Entrar en la glorieta', caso: () => con('glorieta1', 'Entrar en la glorieta') },
  { nombre: 'Adelantar a un camión', caso: () => con('carretera', 'Adelantar a un camión') },
  { nombre: 'Girar y encontrar un peatón', caso: () => con('cruce', 'Girar y encontrar un peatón', { peatones: [{ cruza: 0, lado: 'der', retraso: 3 }] }, [{ sale: 0 }, { entra: 1, sale: 3 }]) },
  { nombre: 'Cruce con semáforo', caso: () => con('cruce', 'Cruce con semáforo', { senal: 'semaforo' }) },
  { nombre: 'Entrar en la autovía', caso: () => con('carretera', 'Entrar en la autovía', { forma: 'acel' }, [{ carril: 'acel', hace: 'incorpora', vel: 90, sitio: -150 }, { tipo: 'furgo', vel: 90, sitio: -165 }]) },
];
// Lo que puede llevar además un vehículo: recorrido dibujado y órdenes. Devuelve solo lo que haya, ya limpio.
const CARR = ['der', 'izq', 'contra', 'arcen'], num = (n, a, b) => typeof n === 'number' && Number.isFinite(n) && n >= a && n <= b;
function masDe(d, via, forma, vM, mal) {
  const s = {};
  if (d.traza != null) {
    const T = d.traza, bien = Array.isArray(T) && T.length >= 1 && T.length <= (via ? 1 : 6) && T.every(l => Array.isArray(l) && l.length >= (via ? 1 : 2) && l.length <= 80 && l.every(p => Array.isArray(p) && p.length === 2
      && (via ? num(p[0], -MAX_SITIO - 30, MAX_SITIO + 30) && CARR.includes(p[1]) && (p[1] !== 'izq' || forma !== 'doble') && (p[1] !== 'contra' || forma === 'doble') : num(p[0], -90, 90) && num(p[1], -90, 90))));
    if (!bien) mal('el recorrido dibujado no es válido.'); else s.traza = T.map(l => l.map(p => [p[0], p[1]]));
  }
  if (d.ordenes != null) {
    const O = d.ordenes, bien = Array.isArray(O) && O.length <= MAX_ORDENES && O.every(o => esObj(o) && num(o.en, -300, 300) && (o.para != null ? num(o.para, 0.5, MAX_PARADA) && o.vel == null : num(o.vel, 5, vM)));
    if (!bien) mal('las órdenes de frenar o parar no son válidas.'); else if (O.length) s.ordenes = O.map(o => (o.para != null ? { en: o.en, para: o.para } : { en: o.en, vel: o.vel }));
  }
  return s;
}
// Rehace el caso campo a campo: lo que no se conoce se tira y lo que está mal se dice. → { ok, caso, errores }
export function valida(x) {
  const er = [];
  if (!esObj(x)) return { ok: false, caso: null, errores: ['No es un caso.'] };
  if (x.v !== 1) er.push('La versión del caso no se reconoce.');
  if (typeof x.tipo !== 'string' || !Object.hasOwn(TIPOS_CASO, x.tipo)) er.push('El tipo de vía no es válido.');
  if (x.nombre != null && typeof x.nombre !== 'string') er.push('El nombre no es un texto.');
  const via = x.tipo === 'carretera', forma = x.forma ?? (via ? 'doble' : 'cruz'), senal = x.senal ?? '', pies = x.peatones ?? [];
  if (!Array.isArray(pies)) er.push('Los peatones no son una lista.'); else if (pies.length > MAX_PEATONES) er.push(`Como máximo, ${MAX_PEATONES} peatones.`);
  if (via ? typeof forma !== 'string' || !Object.hasOwn(VIAS_CASO, forma) : forma !== 'cruz' && forma !== 'T') er.push('La forma de la vía no es válida.');
  if (typeof senal !== 'string' || !Object.hasOwn(SENALES_CASO, senal)) er.push('La señal no es válida.');
  const L = Array.isArray(x.vehiculos) ? x.vehiculos : null;
  if (!L || !L.length) er.push('Falta al menos un vehículo.');
  else if (L.length > MAX_VEHICULOS) er.push(`Como máximo, ${MAX_VEHICULOS} vehículos.`);
  if (er.length) return { ok: false, caso: null, errores: er };
  const cruce = x.tipo === 'cruce', esT = cruce && forma === 'T';
  const vehiculos = L.map((d, i) => {
    const q = `Vehículo ${letra(i)}: `, mal = t => er.push(q + t);
    if (!esObj(d)) { mal('no es válido.'); return null; }
    if (typeof d.tipo !== 'string' || !VEH_CASO.includes(d.tipo)) { mal('tipo desconocido.'); return null; }
    if (typeof d.color !== 'string' || !/^#[0-9a-f]{6}$/i.test(d.color)) mal('color no válido.');
    if (via) {
      const auto = forma !== 'doble', vM = velMaxVia(d.tipo, forma);
      if (auto && LENTOS.includes(d.tipo)) mal('ese vehículo no se puede poner en la autovía.');
      if (d.sentido !== 1 && d.sentido !== -1) mal('sentido no válido.');
      if (!['der', 'izq', 'acel'].includes(d.carril) || (d.carril === 'izq' && !auto) || (d.carril === 'acel' && (forma !== 'acel' || d.sentido !== 1))) mal('carril no válido.');
      if (!num(d.sitio, -MAX_SITIO, MAX_SITIO)) mal(`el sitio va de ${-MAX_SITIO} a ${MAX_SITIO} metros.`);
      if (typeof d.hace !== 'string' || !Object.hasOwn(HACE_CASO, d.hace) || (d.hace === 'incorpora') !== (d.carril === 'acel')) mal('lo que hace no es válido.');
      if (!num(d.retraso, 0, MAX_RETRASO)) mal(`el retraso va de 0 a ${MAX_RETRASO} segundos.`);
      if (!num(d.vel, VEL_MIN, vM)) mal(`la velocidad va de ${VEL_MIN} a ${vM} km/h.`);
      if (typeof d.cede !== 'boolean') mal('«espera a tener sitio» tiene que ser sí o no.');
      return { tipo: d.tipo, color: String(d.color).toLowerCase(), sentido: d.sentido, carril: d.carril, sitio: d.sitio, retraso: d.retraso, vel: d.vel, hace: d.hace, cede: d.cede, ...masDe(d, true, forma, vM, mal) };
    }
    if (!Number.isInteger(d.entra) || !num(d.entra, 0, 3) || !Number.isInteger(d.sale) || !num(d.sale, 0, 3)) mal('la entrada o la salida no existe.');
    else if (cruce && d.entra === d.sale) mal('en un cruce no puede salir por donde entra.');
    else if (esT && (d.entra === 1 || d.sale === 1)) mal('en este cruce en T no hay calle arriba.');
    if (d.carril !== 'ext' && d.carril !== 'int') mal('carril no válido.');
    if (!num(d.retraso, 0, MAX_RETRASO)) mal(`el retraso va de 0 a ${MAX_RETRASO} segundos.`);
    if (!num(d.vel, VEL_MIN, velMax(d.tipo))) mal(`la velocidad va de ${VEL_MIN} a ${velMax(d.tipo)} km/h.`);
    if (typeof d.cede !== 'boolean') mal('«cede el paso» tiene que ser sí o no.');
    return { tipo: d.tipo, color: String(d.color).toLowerCase(), entra: d.entra, sale: d.sale, carril: d.carril, retraso: d.retraso, vel: d.vel, cede: d.cede, ...masDe(d, false, forma, velMax(d.tipo), mal) };
  });
  const peatones = via ? pies.filter(p => esObj(p) && p.hace !== undefined).map((p, i) => {      // (los que no dicen qué hacen son de un cruce: en la carretera nunca se han tenido en cuenta)
    const mal = t => er.push(`Peatón ${i + 1}: ${t}`);
    if (typeof p.hace !== 'string' || !Object.hasOwn(HACE_PIE, p.hace) || (p.hace === 'cruza' && forma !== 'doble')) mal('ahí no puede hacer eso.');
    if (!num(p.sitio, -MAX_SITIO, MAX_SITIO)) mal('el sitio no es válido.'); if (p.lado !== 'der' && p.lado !== 'izq') mal('lado no válido.');
    if (!num(p.retraso, 0, MAX_RETRASO)) mal(`el retraso va de 0 a ${MAX_RETRASO} segundos.`);
    if (p.quien !== undefined && !Object.hasOwn(PIES_CASO, p.quien)) mal('no se sabe quién es.');
    return { hace: p.hace, sitio: p.sitio, lado: p.lado, retraso: p.retraso, ...(p.quien && p.quien !== 'peaton' ? { quien: p.quien } : {}) };
  }) : !cruce ? [] : pies.map((p, i) => {
    const mal = t => er.push(`Peatón ${i + 1}: ${t}`);
    if (!esObj(p)) { mal('no es válido.'); return null; }
    if (!Number.isInteger(p.cruza) || !num(p.cruza, 0, 3) || (esT && p.cruza === 1)) mal('la calle que cruza no existe.');
    if (p.lado !== 'der' && p.lado !== 'izq') mal('lado no válido.');
    if (!num(p.retraso, 0, MAX_RETRASO)) mal(`el retraso va de 0 a ${MAX_RETRASO} segundos.`);
    if (p.quien !== undefined && !Object.hasOwn(PIES_CASO, p.quien)) mal('no se sabe quién cruza.');
    return { cruza: p.cruza, lado: p.lado, retraso: p.retraso, ...(p.quien && p.quien !== 'peaton' ? { quien: p.quien } : {}) };
  });
  if (er.length) return { ok: false, caso: null, errores: er };
  const extras = valExtras(x, { tipo: x.tipo, forma, vehiculos }, t => er.push(t), MAX_SITIO);
  if (er.length) return { ok: false, caso: null, errores: er };
  const id = typeof x.id === 'string' && /^P-[a-z0-9]{4,24}$/.test(x.id) ? x.id : nuevoId();
  return { ok: true, errores: [], caso: { v: 1, id, nombre: limpiaNombre(x.nombre), tipo: x.tipo, forma: cruce || via ? forma : 'cruz', senal: cruce ? senal : '', peatones, vehiculos, ...extras } };
}

// ---------- Del caso a la escena ----------
const bocas = d => ((d.sale - d.entra + 4) % 4) || 4;             // cuántas salidas más allá (4 = vuelta entera)
const porDentro = (c, d) => c.tipo === 'glorieta2' && d.carril === 'int' && bocas(d) > 1;
function rutaDe(c, d) {
  if (c.tipo === 'cruce') { const g = { 1: 'der', 2: 'recto', 3: 'izq' }[bocas(d)]; return { entra: d.entra, gira: g }; }
  const salidas = bocas(d);
  if (c.tipo === 'glorieta1') return { entra: d.entra, salidas };
  if (!porDentro(c, d)) return { entra: d.entra, cEnt: 1, anillo: 1, salidas };
  // por el interior, y al exterior pasada la salida anterior a la suya
  return { entra: d.entra, cEnt: 0, anillo: 0, salidas, cambios: [{ en: (salidas - 1) * 90 + 8, a: 1, dur: 28, cede: d.cede }] };
}
// El que va justo delante, en su sentido (para adelantarlo); -1 si no hay nadie.
function delante(c, i) {
  const d = c.vehiculos[i], real = o => o.sentido * o.sitio - o.vel / 3.6 * o.retraso; let q = -1;
  c.vehiculos.forEach((o, j) => { if (j !== i && o.sentido === d.sentido && o.carril === d.carril && real(o) > real(d) && (q < 0 || real(o) < real(c.vehiculos[q]))) q = j; });
  return q;
}
function actorVia(c, d, i) {
  const a = { id: letra(i), nombre: i ? letra(i) : 'A (tú)', tipo: d.tipo, color: parseInt(d.color.slice(1), 16), sentido: d.sentido, carril: d.carril === 'acel' ? 'acel' : d.carril === 'izq' ? 2 : 1, u: d.sitio, vel: d.vel, t0: d.retraso };
  if (d.ordenes) a.ordenes = d.ordenes.map(o => (o.para != null ? { u: o.en, seg: o.para } : { u: o.en, v: o.vel }));
  if (d.traza) {      // cambia de carril donde se dibujó; si el dibujo acaba antes del borde, se queda parado ahí
    const N = { der: 1, izq: 2, contra: 'contrario', arcen: 'arcen' }, L = d.traza[0], f = L[L.length - 1]; a.carril = N[L[0][1]]; a.plan = []; let k = L[0][1];
    for (const [u, q] of L) if (q !== k) { a.plan.push({ cuando: { u: u - d.sentido * d.vel / 3.6 * 1.5 }, haz: 'carril', a: N[q], ...(d.cede && q !== 'der' ? {} : { cede: false }) }); k = q; }
    if (Math.abs(f[0]) < MAX_SITIO - 15) a.plan.push({ haz: 'para', u: f[0] });
    return a;
  }
  const q = d.hace === 'adelanta' && d.carril === 'der' ? delante(c, i) : -1;
  if (q >= 0) { a.v = Math.min(d.vel, c.vehiculos[q].vel); a.plan = [{ haz: 'adelanta', a: letra(q), ...(d.cede ? {} : { mira: false, desiste: false }) }]; }
  if (d.hace === 'incorpora') a.plan = [{ cuando: { u: -60 }, haz: 'carril', a: 1, ...(d.cede ? { ajusta: true } : { cede: false }) }];
  const D = porDelante(c, d); if (D.length) a.plan = [...(a.plan || []), ...D.map(o => ({ haz: 'adelanta', a: o.id, ...(d.cede ? {} : { mira: false, desiste: false }) }))];      // lo que estorba en su carril se rodea, si viene alguien, esperando
  if (d.cede && c.peatones.some(p => p.hace === 'cruza')) a.margen = 1;      // frena por quien va a cruzar un poco antes de tenerlo delante
  return a;
}
function actorDe(c, d, i, g) {
  if (c.tipo === 'carretera') return actorVia(c, d, i);
  const a = { id: letra(i), nombre: i ? letra(i) : 'A (tú)', tipo: d.tipo, color: parseInt(d.color.slice(1), 16), ruta: d.traza ? { traza: d.traza.slice(0, TIPOS[d.tipo].rem ? 1 : 6) } : rutaDe(c, d), t0: d.retraso };
  if (d.ordenes) a.ordenes = d.ordenes.map(o => (o.para != null ? { en: o.en, seg: o.para } : { en: o.en, v: o.vel }));
  const v = d.vel;
  if (c.tipo === 'cruce') { a.dLin = 70; a.vel = { llega: v, linea: Math.min(v, 20), cruza: Math.min(v, 35), giro: Math.min(v, bocas(d) === 3 ? 18 : 15), sale: v }; }
  else a.vel = { llega: v, anillo: v <= 40 ? Math.min(v, 25) : Math.round(25 + (v - 40) * 0.35), sale: v };
  if (!d.cede) {
    a.cede = false; if (c.tipo === 'cruce') a.modera = false;
    // no mira a los demás, salvo que comparta entrada con otro: entonces sí guarda la distancia con el de delante
    if (!c.vehiculos.some((o, j) => j !== i && o.entra === d.entra)) a.atento = false;
  }
  if (g && c.piezas && c.tipo === 'cruce' && !d.traza) {
    const R = rodea(c, g, d); if (R) { a.ruta.lat = R.lat; a.dLin = Math.max(70, R.dLin); a.veFrente = R.lat[0][0] - R.lat[3][0]; }
    if (d.cede && tapado(c, d.entra) && c.senal !== 'semaforo' && (!c.senal || d.entra % 2)) a.asoma = 1.6;      // no ve desde la línea: se asoma despacio
  }
  return a;
}
const lista_ = l => (l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' y ' + l[l.length - 1]);
const NOM = d => NOMBRE[d.tipo], ORD = ['', '1.ª salida', '2.ª salida', '3.ª salida', 'vuelta entera'];
export function tituloDe(c) {
  if (c.nombre) return c.nombre; const V = c.vehiculos, sitio = c.tipo === 'carretera' ? VIAS_CASO[c.forma] : c.tipo === 'cruce' ? (c.forma === 'T' ? 'Cruce en T' : 'Cruce') : 'Glorieta';
  if (V.length > 3) return `${sitio}: ${V.length} vehículos`;
  const que = d => (d.traza ? 'con recorrido dibujado' : c.tipo === 'carretera' ? { sigue: 'recto', adelanta: 'adelanta', incorpora: 'entra' }[d.hace] : c.tipo === 'cruce' ? ['', 'a la derecha', 'recto', 'a la izquierda'][bocas(d)] : ORD[bocas(d)]);
  return limpiaNombre(`${sitio}: ${lista_(V.map(d => `${NOM(d)} ${que(d)}`))}`);
}

// A quién espera «i» en el instante t. Solo se dice si se sabe con seguridad; si hay varios posibles, no se nombra a nadie.
function aQuien(sim, i, t) {
  const g = sim.g, k = Math.round(t / DT_), P = [], Q = a => pos(a.ru, a.S[Math.min(k, sim.nT - 1)]);
  const cuando = (a, tipo) => { const e = sim.eventos.find(x => x.id === a.d.id && x.tipo === tipo); return e ? e.t : Infinity; };
  for (const j of sim.actores) {
    if (j === i || j.pie || cuando(j, 'entra') >= cuando(i, 'entra')) continue;      // solo cuentan los que pasan antes
    if (g.tipo === 'glorieta') {
      const p = Q(j), r = hyp(p[0], p[1]); if (r > g.Rout + 0.5 || cuando(j, 'sale') <= t) continue;
      if (wrap(i.ru.angJoin - Math.atan2(p[1], p[0])) * r < -6) continue;
      P.push(j);
    } else if (cuando(j, 'sale') > t && j.ru.entra !== i.ru.entra && seCortan(i, j)) P.push(j);
  }
  return P.length === 1 ? P[0].d.id : '';
}
// ¿Se pisan los recorridos dentro del cruce?
function seCortan(a, b) {
  const pts = x => { const l = []; for (let s = x.ru.sCaja0; s <= x.ru.sCaja1; s += 0.75) l.push(pos(x.ru, s)); return l; };
  const A = pts(a), B = pts(b), m = (a.T.W + b.T.W) / 2 + 0.4;
  return A.some(p => B.some(q => hyp(p[0] - q[0], p[1] - q[1]) < m));
}
// Quién es ese de los sucesos: una letra, el peatón o lo que estorba.
const quienEs = (c, id) => (/^P/.test(id) ? 'el peatón' : /^X/.test(id) ? nombreEstorbo((c.piezas || []).filter(z => ESTORBA.includes(z.que))[+id.slice(1) - 1] || {}) || 'lo que estorba' : id);
const chocan = (c, e) => `${lista_([e.id, e.con].sort().map(x => quienEs(c, x)))} chocan`, Mayus = s => s.charAt(0).toUpperCase() + s.slice(1);
function textosVia(c, sim) {
  const tx = { inicio: `${SIN_REVISAR}. ` + c.vehiculos.map((d, i) => `${letra(i)} va hacia ${d.sentido > 0 ? 'la derecha' : 'la izquierda'}`).join('; ') + '.' };
  c.vehiculos.forEach((d, i) => {
    const n = letra(i), q = delante(c, i), O = porDelante(c, d), otro = q >= 0 && d.hace === 'adelanta' ? letra(q) : O.length ? quienEs(c, O[0].id) : 'otro vehículo';
    const T = { esperaFrente: 'espera: viene alguien de frente.', esperaAtras: 'espera: viene alguien por detrás.', esperaHueco: 'espera a tener hueco.', saleAdelantar: `sale a adelantar a ${otro}.`, alLado: `va al lado de ${otro}.`, vuelve: 'vuelve a su carril.', adelantado: 'termina de adelantar.', desiste: 'deja de adelantar.', detras: `se queda detrás de ${otro}.`,
      cedeCarril: 'espera hueco para cambiar de carril.', cambia0: 'se incorpora.', deFrente: 'se encuentra a otro de frente en su carril.', afloja: 'reduce la velocidad.', alcanza: 'alcanza al de delante.', frenazo: 'frena fuerte.', para: 'se detiene.' };
    if (d.hace !== 'incorpora') delete T.cambia0;
    for (const k in T) tx[`${n}:${k}`] = `${n} ${T[k]}`;
  });
  const g = sim.eventos.find(e => e.tipo === 'choque'); tx.choque = g ? `${Mayus(chocan(c, g))}.` : 'Golpe.';
  tx.fin = `${SIN_REVISAR}: enseña lo que ocurre, no lo que dice la norma.`; return tx;
}
function textosDe(c, sim) {
  if (c.tipo === 'carretera') return textosVia(c, sim);
  const cr = c.tipo === 'cruce', sitio = cr ? 'el cruce' : 'la glorieta', tx = {};
  tx.inicio = `${SIN_REVISAR}. ` + c.vehiculos.map((d, i) => `${letra(i)} ${d.traza ? (sim.actores[i].ru.llega ? 'llega ' + DESDE[sim.actores[i].ru.entra] : 'está parado') : 'llega ' + DESDE[d.entra]}`).join('; ') + '.';
  c.vehiculos.forEach((d, i) => {
    const n = letra(i), pon = (k, t) => { tx[`${n}:${k}`] = t; };
    const a = sim.actores[i], ev = k => sim.eventos.find(e => e.id === n && e.tipo === k), eC = ev('cede'), eM = ev('cedeCentro');
    const qC = eC ? aQuien(sim, a, eC.t) : '', qM = eM ? aQuien(sim, a, eM.t) : '';
    pon('cede', qC ? `${n} cede el paso a ${qC}.` : `${n} cede el paso.`);
    pon('cedeCentro', qM ? `${n} espera en el centro a que pase ${qM}.` : `${n} espera en el centro.`);
    pon('cedeCarril', `${n} espera antes de cambiar de carril.`);
    pon('cambia0', `${n} pasa al carril exterior.`);
    if (d.cede) pon('entra', `${n} entra en ${sitio}.`); else pon('seCuela', `${n} entra en ${sitio} sin esperar.`);
    pon('stop', `${n} se detiene en el stop.`); pon('saltaStop', `${n} pasa el stop sin detenerse.`);
    if (cr && bocas(d) !== 2 && !d.traza) pon('gira', `${n} gira a la ${bocas(d) === 1 ? 'derecha' : 'izquierda'}.`);
    if (!d.traza) pon('sale', `${n} sale ${DESDE[d.sale]}.`); else pon('atras', `${n} da marcha atrás.`);
    pon('frenazo', `${n} frena fuerte.`);
  });
  c.vehiculos.forEach((d, i) => { tx[letra(i) + ':cedePeaton'] = `${letra(i)} deja pasar al peatón.`; tx[letra(i) + ':noCedePeaton'] = `${letra(i)} pasa sin dejar pasar al peatón.`; });
  const g = sim.eventos.find(e => e.tipo === 'choque');
  tx.choque = g ? `${Mayus(chocan(c, g))}.` : 'Golpe.';
  tx.fin = `${SIN_REVISAR}: enseña lo que ocurre, no lo que dice la norma.`;
  return tx;
}
// La escena, con la misma forma que las de escenas.js y escenas_cruces.js. Los textos se calculan la primera vez que se piden
// (hay que pasar el caso por el motor), para que cargar muchos casos no cueste nada. Lanza un error si el caso no es válido.
export function aEscena(caso) {
  const r = valida(caso); if (!r.ok) throw new Error('propios.js: ' + r.errores.join(' '));
  const c = r.caso, titulo = tituloDe(c), pies = [];
  const esc = { id: c.id, grupo: GRUPO_PROPIOS.id, propio: true, corto: titulo, titulo, yo: 'A', norma: 'sin comprobar', fuente: SIN_REVISAR, dur: 60 + Math.ceil(Math.max(...c.vehiculos.map(d => d.retraso))) };
  if (c.tipo === 'carretera') { esc.via = structuredClone(VIA[c.forma]); esc.dur = 30 + Math.ceil(Math.max(...c.vehiculos.map(d => d.retraso))); }
  else if (c.tipo === 'cruce') {
    esc.cruce = { forma: c.forma, carriles: 1 }; if (c.forma === 'T') esc.cruce.falta = 1;
    if (c.peatones.length) esc.cruce.pasos = true;
    c.peatones.forEach((p, i) => pies.push({ id: 'P' + (i + 1), nombre: 'Peatón', tipo: p.quien || 'peaton', color: 0x8a5cd6, ruta: { cruza: p.cruza, lado: p.lado }, dLin: 6, t0: p.retraso }));
    if (c.senal === 'semaforo') { esc.cruce.semaforo = { ciclo: [{ dur: 16, verde: c.forma === 'T' ? [3] : [1, 3] }, { dur: 16, verde: [0, 2] }], ambar: 3, despeje: 2, t0: 0 }; if (!c.peatones.length) esc.cruce.pasos = true; }
    else if (c.senal) esc.cruce.senal = ['', c.forma === 'T' ? '' : c.senal, '', c.senal];
  } else esc.glorieta = { carriles: c.tipo === 'glorieta2' ? 2 : 1 };
  if (c.suelo) { esc.suelo = c.suelo; esc.firme = FIRME[c.suelo]; esc.ambiente = c.suelo === 'hielo' ? { hora: 'amanecer', tiempo: { nieve: 0.12 } } : c.suelo; }
  Object.defineProperty(esc, 'caso', { value: c });      // para volver a abrirlo en el creador
  const g = (c.piezas || (via_(c) && c.peatones.length)) ? geomDe(esc) : null, quietos = g ? ponPiezas(esc, c, g) : [];
  if (via_(c)) c.peatones.forEach((p, i) => pies.push(pieVia(g, p, i)));
  // Las dos versiones llevan la misma calle, la misma gente y los mismos aparcados: en «Mal» solo cambia quien se equivoca.
  const version = m => {
    const cv = m ? { ...c, vehiculos: c.vehiculos.map((d, i) => (i === m.i && ['nocede', 'nomira'].includes(m.error) ? { ...d, cede: false } : d)) } : c;
    const v = { n: !c.mal ? SIN_REVISAR : m ? `Mal: ${letra(m.i)} ${ERRORES[m.error][1]}` : 'Bien', ok: !c.mal ? null : !m, actores: [...c.vehiculos.map((d, i) => { const a = actorDe(c, d, i, g); return m && i === m.i ? equivoca(a, d, c, m.error, m.mas) : a; }), ...structuredClone(pies), ...structuredClone(quietos)] };
    if (via_(c)) Object.defineProperty(v, 'cond', { enumerable: true, get: () => (esc.firme ? { firme: esc.firme } : {}) });
    let tx = null, de = null;      // los textos salen de lo que ocurre, y eso depende del suelo que haya puesto
    Object.defineProperty(v, 'textos', { enumerable: true, get() { if (!tx || de !== esc.firme) { de = esc.firme; tx = textosDe(cv, simula(esc, v, {})); if (m) tx.inicio = tx.inicio.replace(SIN_REVISAR + '. ', `${SIN_REVISAR}. ${letra(m.i)} ${ERRORES[m.error][1]}. `); } return tx; } });
    return v;
  };
  esc.variantes = c.mal ? [version(null), version(c.mal)] : [version(null)];
  if (c.mal) esc.quienMal = letra(c.mal.i);
  if (c.pregunta) esc.pregunta = paraSala(c, c.pregunta);
  let sola; Object.defineProperty(esc, 'preguntaSola', { enumerable: false, get() { if (sola === undefined) { const q = preguntaSola(c, simula(esc, esc.variantes[0], {})); sola = q ? paraSala(c, q) : null; } return sola; } });
  return esc;
}
const via_ = c => c.tipo === 'carretera';
function pieVia(g, p, i) {
  const s = p.lado === 'der' ? 1 : -1, u = p.sitio, a = { id: 'P' + (i + 1), nombre: 'Peatón', tipo: p.quien || 'peaton', color: 0x8a5cd6, vel: 4.7, cuando: { t: p.retraso } };
  if (p.hace === 'cruza') { const D = Math.max(g.pavDer(u, 1), g.pavDer(u, -1)) + 1; a.camino = [[u, s * D], [u, -s * D]]; }
  else { const k = p.hace === 'cara' ? -s : s, D = s * (g.der('arcen', u, s) + 0.15); a.camino = [[u, D], [u + k * 90, D]]; }
  return a;
}

// ---------- La pregunta ----------
// Como las de preguntas.js: la buena va la primera (se barajan al enseñarlas) y cada respuesta dice qué versión se ve si se elige.
function paraSala(c, q) {
  const mala = c.mal ? 1 : 0, op = [[q.op[q.buena], 0], ...q.op.filter((_, i) => i !== q.buena).map(t => [t, mala])];
  return { p: q.p, op, para: q.para, porque: `${q.porque ? q.porque + ' ' : ''}(${SIN_REVISAR}.)`, buena: 0, propia: true };
}
// Una pregunta hecha sola, sacada de lo que OCURRE en el caso (nunca de lo que dice una norma). → { p, op, buena, para, porque } o null
const conSuNombre = (c, n) => { const d = c.vehiculos['ABCDEF'.indexOf(n)]; return d ? `${/^(furgo|moto|ciclista)$/.test(d.tipo) ? 'La' : 'El'} ${NOMBRE[d.tipo]} ${n}` : Mayus(quienEs(c, n)); };      // «El coche B»: las respuestas ya llevan delante su letra, A, B o C, y «B» a secas confundía
export function preguntaSola(c, sim) {
  const ev = (id, tipo) => sim.eventos.find(e => e.id === id && e.tipo === tipo), V = c.vehiculos.map((_, i) => letra(i)), antes = (t, m) => Math.round(Math.max(0.5, t - m) * 10) / 10, porque = s => limpiaTexto(`Aquí ${s}`, MAX_PORQUE);
  const hace = (p, op, para, s) => ({ p: limpiaTexto(p), op: op.map(o => limpiaTexto(o, MAX_RESPUESTA)), buena: 0, para, porque: porque(s) }), golpe = sim.eventos.find(e => e.tipo === 'choque');
  if (golpe) { const s = chocan(c, golpe); return hace('¿Qué va a pasar?', [Mayus(s), 'Pasan sin tocarse', 'Uno de los dos frena a tiempo'], antes(golpe.t, 2.5), `${s}.`); }
  const pie = sim.eventos.find(e => e.tipo === 'cedePeaton' || e.tipo === 'noCedePeaton');
  if (pie) { const si = pie.tipo === 'cedePeaton', a = [`${pie.id} para y le deja pasar`, `${pie.id} pasa antes que él`]; return hace('¿Quién pasa antes, el coche o el peatón?'.replace('el coche', pie.id), si ? a : a.reverse(), antes(pie.t, 1.5), si ? `${pie.id} deja pasar al peatón.` : `${pie.id} pasa antes que el peatón.`); }
  if (via_(c)) {
    for (let i = 0; i < V.length; i++) {
      const n = V[i], d = c.vehiculos[i], q = delante(c, i), O = porDelante(c, d); if (d.traza) continue;
      if (d.hace === 'adelanta' && q >= 0 || O.length) {
        const m = d.hace === 'adelanta' && q >= 0 ? letra(q) : quienEs(c, O[0].id), sale = ev(n, 'saleAdelantar'), esp = ['esperaFrente', 'esperaAtras', 'esperaHueco'].map(k => ev(n, k)).filter(Boolean).sort((a, b) => a.t - b.t)[0], des = ev(n, 'desiste');
        if (!sale && !esp) continue; const t = Math.min(sale ? sale.t : 1e9, esp ? esp.t : 1e9), P = `¿Qué hace ${n} al llegar a ${m}?`.replace(' a el ', ' al ');
        if (esp && (!sale || sale.t - esp.t > 0.8)) return hace(P, ['Espera detrás', 'Sale sin esperar'], antes(t, 1), `${n} espera detrás.`);
        return hace(P, des ? ['Sale y se vuelve atrás', 'Lo adelanta sin problema', 'Espera detrás'] : ['Lo adelanta sin esperar', 'Espera detrás'], antes(t, 1.5), des ? `${n} sale y se vuelve atrás.` : `${n} lo adelanta sin esperar.`);
      }
      if (d.hace === 'incorpora') { const ca = ev(n, 'cambia0'), ce = ev(n, 'cedeCarril'); if (ca || ce) return hace(`¿Cómo entra ${n} en la autovía?`, ce ? ['Espera a tener hueco', 'Entra sin esperar'] : ['Entra sin esperar', 'Espera a tener hueco'], antes(Math.min(ca ? ca.t : 1e9, ce ? ce.t : 1e9), 1.5), ce ? `${n} espera a tener hueco.` : `${n} encuentra hueco y entra sin esperar.`); }
    }
    return null;
  }
  const sitio = c.tipo === 'cruce' ? 'el cruce' : 'la glorieta', E = V.map(n => ({ n, t: (ev(n, 'entra') || {}).t })).filter(x => x.t != null).sort((a, b) => a.t - b.t);
  for (const e of sim.eventos) if (e.tipo === 'cede' || e.tipo === 'cedeCentro') {
    const i = V.indexOf(e.id), otro = i >= 0 ? aQuien(sim, sim.actores[i], e.t) : ''; if (!otro) continue; const tO = (E.find(x => x.n === otro) || {}).t ?? e.t;
    return hace(`${e.id} y ${otro} llegan ${sitio === 'el cruce' ? 'al cruce' : 'a la glorieta'}. ¿Quién pasa primero?`, [conSuNombre(c, otro), conSuNombre(c, e.id), 'Los dos a la vez'], antes(Math.min(e.t, tO), 0.8), `pasa primero ${otro} y ${e.id} espera.`);
  }
  if (E.length > 1 && E[1].t - E[0].t > 0.8) return hace(`¿Quién entra primero en ${sitio}?`, [E[0].n, ...E.slice(1, 3).map(x => x.n)].map(n => conSuNombre(c, n)), antes(E[0].t, 1.5), `entra primero ${E[0].n}.`);
  return null;
}

// ---------- Avisos ----------
// → [{ tipo: 'error' | 'aviso' | 'nota', txt }]. Con un error, el caso no se puede probar ni guardar.
export const revisa = caso => analiza(caso).avisos;
// Todo lo que se sabe del caso de una pasada: { avisos, caso, esc, sim, golpe, frase, tono: 'bien' | 'mal' | 'ojo' }. Con error, solo avisos, frase y tono.
const aLos = t => (t < 1.5 ? 'nada más empezar' : `a los ${Math.round(t)} segundos`);
export function analiza(caso) {
  const r = valida(caso); if (!r.ok) return { avisos: r.errores.map(txt => ({ tipo: 'error', txt })), caso: null, esc: null, sim: null, golpe: null, frase: r.errores.join(' '), tono: 'mal' };
  const c = r.caso, esc = aEscena(c), sim = simula(esc, esc.variantes[0], {}), avisos = avisosDe(c, sim), golpe = sim.eventos.find(e => e.tipo === 'choque') || null, encima = avisos.some(a => a.encima);
  const noVan = avisos.find(a => a.ojo);
  const cab = encima ? avisos.find(a => a.encima).txt : golpe ? `Chocan ${chocan(c, golpe).replace(/ chocan$/, '')} ${aLos(golpe.t)}.` : noVan ? noVan.txt : c.vehiculos.length + c.peatones.length > 1 ? 'Nadie choca.' : '';
  return { avisos, caso: c, esc, sim, golpe: encima ? null : golpe, cab, frase: encima ? '' : cuenta(c, sim), tono: encima || noVan ? 'ojo' : golpe ? 'mal' : 'bien' };
}
// La versión «Mal» del caso ya analizado. → { sim, golpe, igual (no se nota el error), cab, tono } o null
export function analizaMal(an) {
  if (!an.sim || !an.caso.mal) return null; const c = an.caso, sim = simula(an.esc, an.esc.variantes[1], {}), golpe = sim.eventos.find(e => e.tipo === 'choque') || null, n = c.vehiculos.length, q = `${letra(c.mal.i)} ${ERRORES[c.mal.error][1]}`;
  let dif = 0; for (let i = 0; i < n; i++) for (let k = 0; k < Math.min(sim.nT, an.sim.nT); k += 10) dif = Math.max(dif, Math.min(20, hyp(...[0, 1].map(z => { const t = k * DT_, a = estado(sim, sim.actores[i], t), b = estado(an.sim, an.sim.actores[i], t); return z ? a.y - b.y : a.x - b.x; }))));
  const igual = dif < 3 && !!golpe === !!sim.eventos.find.call(an.sim.eventos, e => e.tipo === 'choque');
  const sale = ['frenazo', 'noCedePeaton', 'seCuela', 'saltaStop'].map(k => sim.eventos.find(e => e.tipo === k)).find(Boolean), fre = sim.eventos.find(e => e.tipo === 'frenazo' && e.id !== letra(c.mal.i));
  return { sim, golpe, igual, cab: golpe ? `${q}: ${chocan(c, golpe)} ${aLos(golpe.t)}.` : igual ? `${q}, pero no se nota: sale casi igual que en «Bien».` : fre ? `${q} y ${fre.id} tiene que frenar fuerte.` : sale ? `${q}. No llegan a chocar.` : `${q}. No chocan.`, tono: golpe ? 'mal' : 'ojo' };
}
// Busca solo un error que se note: mejor uno que acabe en golpe. → { i, error } o null
export function malaSola(caso) {
  const r = valida({ ...caso, mal: undefined }); if (!r.ok) return null; const an = analiza(r.caso); if (!an.sim) return null; let otro = null;
  for (const e of ['nocede', 'justo', 'deprisa', 'nomira', 'tarde']) for (let i = 0; i < r.caso.vehiculos.length; i++) {
    if (!erroresDe(r.caso, r.caso.vehiculos[i]).includes(e)) continue; const q = afina(r.caso, { i, error: e }, an.sim); if (q.golpe) return q.mal; if (!q.igual && !otro) otro = q.mal;
  }
  return otro;
}
// Un error, para que se note, pide que los dos coincidan: prueba a que quien se equivoca llegue un poco antes o después. → { mal, golpe, igual }
export function afina(caso, mal, simBien) {
  const c0 = { ...caso, mal: undefined }, sim = simBien || analiza(c0).sim, base = { i: mal.i, error: mal.error }; let otro = null;
  for (const mas of [0, -0.5, 0.5, -1, 1, -1.5, 1.5, -2, 2, -3, 3]) { const c = { ...c0, mal: { ...base, ...(mas ? { mas } : {}) } }, m = analizaMal({ sim, caso: c, esc: aEscena(c) }); if (m.golpe && m.golpe.t > 3) return { mal: c.mal, golpe: true, igual: false }; if (!m.igual && !otro) otro = c.mal; }      // un golpe nada más empezar no da tiempo a verlo
  return { mal: otro || base, golpe: false, igual: !otro };
}
// ---------- Copiar una escena nuestra ----------
export const deEscena = esc => copiaDe(esc, { valida, aEscena, letra, velMax, velMaxVia, VEH_CASO, MAX_VEHICULOS, MAX_PEATONES, MAX_SITIO, MAX_RETRASO, limpiaNombre });
// ---------- El enlace ----------
export const WEB_CREADOR = 'https://incaelumav.github.io/visor-autoescuela-mando-3180a07b/index.html';
const EN_CASA = () => !/^https:$/.test(location.protocol);      // en el PC de trabajo el enlace lleva a la web, no a localhost
export const enlaceDe = async (caso, base = WEB_CREADOR) => { const r = valida(caso); if (!r.ok) throw new Error('propios.js: ' + r.errores.join(' ')); const { id, ...c } = r.caso; return base.split('#')[0] + '#caso=' + await empaqueta(JSON.stringify(c)); };
// Un enlace que llega de fuera (o su parte de detrás de «#»). → { ok, caso, errores }. El caso estrena identificador: nunca pisa uno guardado.
export async function abreEnlace(url) {
  const no = t => ({ ok: false, caso: null, errores: [t] }), m = typeof url === 'string' && url.length < MAX_ENLACE + 2000 && /#caso=([\w-]+)$/.exec(url.trim()); if (!m) return no('Este enlace no trae ningún caso, o está cortado.');
  try { const r = valida(JSON.parse(await desempaqueta(m[1]))); if (r.ok) r.caso.id = nuevoId(); return r.ok ? r : no('El caso de este enlace no se entiende. Pide que te lo manden otra vez.'); } catch (e) { return no('Este enlace está cortado o no trae un caso. Pide que te lo manden otra vez.'); }
}
// Qué hace cada uno, en una frase, sacado de lo que ha pasado en el motor.
export function cuenta(c, sim) {
  const via = c.tipo === 'carretera', golpe = sim.eventos.find(e => e.tipo === 'choque'), hasta = golpe ? golpe.t + 0.01 : Infinity;
  return c.vehiculos.map((d, i) => {
    const n = letra(i), a = sim.actores[i], ev = k => sim.eventos.find(e => e.id === n && e.tipo === k && e.t < hasta), antes = []; let que;
    if (via) {
      const q = delante(c, i), otro = q >= 0 ? letra(q) : '';
      if (d.traza) { que = d.traza[0].some(p => p[1] !== d.traza[0][0][1]) ? 'cambia de carril donde has dibujado' : 'sigue por donde has dibujado'; if (ev('cedeCarril')) antes.push('espera a tener hueco'); }
      else if (d.hace === 'incorpora') { que = ev('cambia0') ? 'entra en la autovía' : 'no encuentra hueco para entrar'; if (ev('cedeCarril') && ev('cambia0')) antes.push('espera a tener hueco'); }
      else if (d.hace === 'adelanta' && otro) que = ev('adelantado') ? `adelanta a ${otro}` : ev('desiste') ? `sale a adelantar a ${otro} y se vuelve` : ev('saleAdelantar') ? `sale a adelantar a ${otro}` : `quiere adelantar a ${otro} y no llega a hacerlo`;
      else { que = d.sentido === c.vehiculos[0].sentido ? 'sigue recto' : 'viene de frente'; const al = ev('alcanza'); if (al && al.con) que += ` y se queda detrás de ${quienEs(c, al.con)}`.replace("de el ", "del "); }
    } else {
      const eC = ev('cede'), eM = ev('cedeCentro');
      if (eC) antes.push(`deja pasar a ${aQuien(sim, a, eC.t) || 'los demás'}`);
      if (eM) antes.push(`espera en el centro a que pase ${aQuien(sim, a, eM.t) || 'el de enfrente'}`);
      if (ev('cedePeaton')) antes.push('deja pasar al peatón'); if (ev('stop')) antes.push('para en el stop');
      if (c.senal === 'semaforo' && !antes.length && ev('para')) antes.push('espera al semáforo');
      if (ev('seCuela') && c.vehiculos.length > 1) antes.push('no cede el paso');
      if (d.traza) { const R = a.ru; que = (R.llega ? 'sigue tu dibujo' : 'arranca y sigue tu dibujo') + (R.cortes.length ? `, con marcha atrás` : '') + (R.queda ? ', y se queda ahí' : ''); }
      else if (c.tipo === 'cruce') que = ['', 'gira a la derecha', 'sigue recto', 'gira a la izquierda'][bocas(d)];
      else que = bocas(d) === 4 ? 'da la vuelta entera' : `sale por la ${ORD[bocas(d)]}`;
      if (a.choque < 0 && !golpe && !ev('fuera') && !a.ru.queda) que = 'no llega a pasar: se queda esperando';
    }
    const P = (d.ordenes || []).filter(o => o.para != null); if (P.length) antes.push(P.length === 1 ? `se para ${String(P[0].para).replace('.', ',')} segundos` : `se para ${P.length} veces`);
    const quien = `${n} (${NOM(d)}) `;
    if (golpe && a.choque >= 0 && a.choque <= hasta && !via) {      // el que choca: qué iba a hacer
      const iba = d.traza ? 'iba por tu dibujo' : que.replace(/^sigue recto$/, 'iba recto').replace(/^gira/, 'iba a girar').replace(/^sale/, 'iba a salir').replace(/^da /, 'iba a dar ');
      return quien + iba + (antes.includes('no cede el paso') ? ' y no cede el paso' : '') + '.';
    }
    return quien + lista_([...antes, que]) + '.';
  }).join(' ');
}
function avisosDe(c, sim) {
  const S = [], A = sim.actores.slice(0, c.vehiculos.length), ev = sim.eventos, pz = c.piezas || [], via = c.tipo === 'carretera', aMano = c.vehiculos.some(d => d.traza || d.ordenes);
  const largo = a => a.T.L + (a.T.rem ? a.T.rem.L : 0);
  const cajas = (a, s, mas = 0) => { const p = pos(a.ru, s), q = { x: p[0], y: p[1], h: p[2], rem: a.T.rem ? remolque(a.ru, a.T.rem, s, p) : null }; return rects(a.d.tipo, q).map(R => esquinas(R.x, R.y, R.h, R.L + mas, R.W)); };
  c.vehiculos.forEach((d, i) => {
    if (d.traza && !via) {
      const R = A[i].ru, q = letra(i);
      if (R.desvio > 1.6) S.push({ tipo: 'aviso', txt: `${q} no puede girar tan cerrado como tu dibujo: gira más abierto.` });
      if (d.traza.length > 1 && TIPOS[d.tipo].rem) S.push({ tipo: 'aviso', txt: `${q} es un camión articulado: aquí no da marcha atrás y se queda donde acaba el primer tramo.` });
      const s1 = R.queda ? R.len : R.sFuera; for (let s = R.sRef; s < s1; s += 0.5) { const p = pos(R, s); if (fueraDe(sim.g, p[0], p[1])) { S.push({ tipo: 'aviso', txt: `${q} se sale de la calzada.` }); break; } }
    }
    if (via && !d.traza && d.hace === 'adelanta' && (d.carril !== 'der' || delante(c, i) < 0) && !porDelante(c, d).length) S.push({ tipo: 'aviso', txt: `${letra(i)} no tiene a nadie delante en su carril: seguirá recto.` });
    if (c.tipo === 'glorieta2' && !d.traza && d.carril === 'int' && !porDentro(c, d)) S.push({ tipo: 'aviso', txt: `${letra(i)} sale por la primera salida: irá por el carril exterior.` });
  });
  if (A.length < 2 && !pz.length && !c.peatones.length) S.push({ tipo: 'nota', txt: 'Solo hay un vehículo: no se cruza con nadie.' });
  let encima = false;
  for (let i = 0; i < A.length; i++) for (let j = i + 1; j < A.length; j++) {
    if (cajas(A[i], A[i].S[0], 1).some(p => cajas(A[j], A[j].S[0], 1).some(q => solapan(p, q)))) {
      encima = true;
      const seg = Math.ceil(((largo(A[i]) + largo(A[j])) / 2 + 4) / Math.min(c.vehiculos[i].vel, c.vehiculos[j].vel) * 3.6 * 2) / 2;
      S.push({ tipo: 'aviso', encima: true, txt: via ? `${letra(i)} y ${letra(j)} salen uno encima del otro: separa sus sitios.` : `${letra(i)} y ${letra(j)} salen uno encima del otro: da a uno de los dos unos ${String(seg).replace('.', ',')} segundos más de retraso.` });
    }
  }
  if (encima) return S;       // lo que pase después no significa nada
  const gol = ev.find(e => e.tipo === 'choque'), fin = gol ? gol.t : Infinity;
  if (A.length > 1 && !via) {
    // ¿quién llega a estar cerca de otro en la zona del cruce o de la glorieta?
    const cerca = new Set(), R = sim.g.Rout + 8, kF = Math.min(sim.nT - 1, Math.round(sim.dur / DT_));
    for (let k = 0; k <= kF; k += 4) {
      const P = A.map(a => (a.S[k] > a.ru.sFuera + 10 ? null : pos(a.ru, a.S[k])));
      for (let i = 0; i < A.length; i++) for (let j = i + 1; j < A.length; j++) {
        const p = P[i], q = P[j]; if (!p || !q || (hyp(p[0], p[1]) > R && hyp(q[0], q[1]) > R)) continue;
        if (hyp(p[0] - q[0], p[1] - q[1]) < 12 + (largo(A[i]) + largo(A[j])) / 2) { cerca.add(i); cerca.add(j); }
      }
    }
    for (const e of ev) if (e.tipo === 'cede' || e.tipo === 'cedeCentro' || e.tipo === 'cedeCarril') cerca.add(A.findIndex(a => a.d.id === e.id));
    const solos = A.map((a, i) => i).filter(i => !cerca.has(i));
    if (solos.length === A.length && (c.senal === 'semaforo' || c.peatones.length || pz.some(z => z.que !== 'senal'))) { /* pasan por turnos, o la escena va de los peatones */ }
    else if (solos.length === A.length) S.push(aMano ? { tipo: 'nota', txt: 'No se cruza con nadie.' } : { tipo: 'aviso', ojo: true, txt: 'Los vehículos no se cruzan nunca: cambia por dónde entran o cuándo sale cada uno.' });
    else if (!gol) for (const i of solos) S.push({ tipo: 'nota', txt: `${letra(i)} no se encuentra con nadie.` });
  }
  if (gol) {
    const quien = Mayus(chocan(c, gol)), enSeco = () => { const e = aEscena({ ...c, suelo: '', mal: undefined }); return !simula(e, e.variantes[0], {}).eventos.some(x => x.tipo === 'choque'); };
    S.push(c.suelo && enSeco() ? { tipo: 'aviso', suelo: true, txt: `En seco no chocaban: con ${({ lluvia: 'lluvia', nieve: 'nieve', hielo: 'hielo' })[c.suelo]} no les da tiempo a frenar.` } : c.vehiculos.every(d => d.cede) && !aMano ? { tipo: 'aviso', txt: `${quien} aunque todos ceden el paso: es un caso que el programa no resuelve bien. Cambia los segundos o la velocidad.` } : { tipo: 'nota', txt: `${quien}.` });
  } else if (!via) for (const a of A) if (!a.ru.queda && !ev.some(e => e.id === a.d.id && e.tipo === 'fuera' && e.t < fin)) S.push({ tipo: 'aviso', txt: `${a.d.id} no llega a salir: se queda esperando.` });
  return S;
}

// ¿Está (x, y) fuera del asfalto? En la glorieta, también si pisa la isleta. No cuenta los chaflanes de las esquinas.
function fueraDe(g, x, y) {
  const cr = g.tipo === 'cruce', r = hyp(x, y); if (!cr && r <= g.Rout) return r < g.R0 - 0.3;
  let m = 1e9; for (let q = 0; q < 4; q++) { if (cr && !g.hay(q)) continue; const u = [[1, 0], [0, 1], [-1, 0], [0, -1]][q], a = x * u[0] + y * u[1], b = Math.abs(-x * u[1] + y * u[0]) - (cr ? g.hw[q] : g.med + Math.max(g.nEnt, g.nSal) * g.w); m = Math.min(m, a >= 0 ? b : 99); }
  const esq = cr ? Math.max(Math.abs(x) - g.hw[1], Math.abs(y) - g.hw[0]) < g.rc && Math.min(Math.abs(x) - g.hw[1], Math.abs(y) - g.hw[0]) < 1.5 : r < g.Rout + 4 && m < 2.5;
  return m > 0.3 && !esq;
}

// ---------- Guardar ----------
const almacen = () => { try { return globalThis.localStorage || null; } catch (e) { return null; } };
export function lista() {
  try {
    const l = JSON.parse(almacen()?.getItem(CLAVE_PROPIOS) || '[]'); if (!Array.isArray(l)) return [];
    const ids = new Set();
    return l.map(x => valida(x)).filter(r => r.ok && !ids.has(r.caso.id) && ids.add(r.caso.id)).map(r => r.caso).slice(0, MAX_CASOS);
  } catch (e) { return []; }
}
function escribe(l) {
  const a = almacen(); if (!a) return 'Este navegador no deja guardar.';
  try { a.setItem(CLAVE_PROPIOS, JSON.stringify(l)); return ''; } catch (e) { return 'No queda sitio para guardar en este navegador.'; }
}
// Guarda (o sustituye, si ya estaba). → { ok, caso, error }
export function guarda(caso) {
  const r = valida(caso); if (!r.ok) return { ok: false, caso: null, error: r.errores.join(' ') };
  const l = lista(), i = l.findIndex(x => x.id === r.caso.id);
  if (i >= 0) l[i] = r.caso; else if (l.length >= MAX_CASOS) return { ok: false, caso: null, error: `Ya hay ${MAX_CASOS} casos guardados: borra alguno.` }; else l.push(r.caso);
  const error = escribe(l); return { ok: !error, caso: error ? null : r.caso, error };
}
export function borra(id) { const l = lista(), n = l.filter(x => x.id !== id); return n.length < l.length && !escribe(n); }
export function duplica(caso) {
  const r = valida(caso); if (!r.ok) throw new Error('propios.js: ' + r.errores.join(' '));
  return { ...r.caso, id: nuevoId(), nombre: limpiaNombre(tituloDe(r.caso).slice(0, 51) + ' (copia)') };
}
export const escenasPropias = () => lista().map(aEscena);
export function exporta(caso) { const r = valida(caso); if (!r.ok) throw new Error('propios.js: ' + r.errores.join(' ')); return JSON.stringify({ autoescuela: 'caso-propio', caso: r.caso }); }
export const exportaTodos = () => JSON.stringify({ autoescuela: 'casos-propios', casos: lista() });
// El caso importado estrena identificador: nunca pisa uno guardado. → { ok, caso, errores }
export function importa(texto) {
  const no = t => ({ ok: false, caso: null, errores: [t] });
  if (typeof texto !== 'string' || !texto.trim()) return no('No hay nada que importar.');
  if (texto.length > MAX_TEXTO) return no('El texto es demasiado largo para ser un caso.');
  let x; try { x = JSON.parse(texto); } catch (e) { return no('El texto no es un caso exportado (no se puede leer).'); }
  if (!esObj(x) || x.autoescuela !== 'caso-propio') return no('El texto no es un caso exportado desde aquí.');
  const r = valida(x.caso); if (r.ok) r.caso.id = nuevoId(); return r;
}
// Un archivo con un caso o con varios. → { ok, casos, errores }. Lo que no vale se salta y se dice cuántos.
export function importaArchivo(texto) {
  if (typeof texto === 'string' && texto.length > MAX_TEXTO && texto.length < MAX_TEXTO * MAX_CASOS || typeof texto === 'string' && /"casos-propios"/.test(texto.slice(0, 200))) {
    let x; try { x = JSON.parse(texto); } catch (e) { x = null; }
    if (esObj(x) && x.autoescuela === 'casos-propios' && Array.isArray(x.casos)) {
      const R = x.casos.slice(0, MAX_CASOS).map(q => valida(q)), casos = R.filter(r => r.ok).map(r => ({ ...r.caso, id: nuevoId() })), mal = R.length - casos.length;
      return { ok: casos.length > 0, casos, errores: mal ? [`${mal === 1 ? 'Un caso no se ha podido leer' : mal + ' casos no se han podido leer'}.`] : casos.length ? [] : ['El archivo no trae ningún caso.'] };
    }
  }
  const r = importa(texto); return { ok: r.ok, casos: r.ok ? [r.caso] : [], errores: r.errores.map(e => e.replace(/^El texto/, 'El archivo')) };
}

// ---------- Croquis ----------
const SVG = 'http://www.w3.org/2000/svg';
const s_ = (n, at = {}, ...hijos) => { const e = document.createElementNS(SVG, n); for (const k in at) e.setAttribute(k, at[k]); e.append(...hijos); return e; };
const f2 = n => (+n).toFixed(2), rumbo = h => f2(-h * 180 / Math.PI);
const ficha = (x, y, col, t, i, r = 2.4) => [s_('circle', { cx: f2(x), cy: f2(y), r, fill: col, stroke: '#fff', 'stroke-width': r * 0.15, 'data-i': i }),
  s_('text', { x: f2(x), y: f2(y + r * 0.4), 'text-anchor': 'middle', 'font-size': f2(r * 1.2), 'font-weight': 700, fill: '#fff', stroke: '#10141c', 'stroke-width': r * 0.15, 'paint-order': 'stroke', 'pointer-events': 'none' }, t)];
// Dibujo visto desde arriba (y hacia abajo, como en pantalla: se cambia el signo). Usa los recorridos del motor.
// El svg devuelto lleva además: asas [{ i, que: 'entra' | 'sale' | 'sitio', x, y }] (lo que se puede arrastrar) y alcance (a cuántas unidades se cogen).
export function croquis(caso, elegido = -1) {
  const svg = s_('svg', { class: 'croquis', role: 'img', 'aria-label': 'Croquis del caso visto desde arriba' }), r = valida(caso); svg.asas = []; svg.alcance = 6;
  if (!r.ok) { svg.setAttribute('viewBox', '0 0 10 10'); return svg; }
  const c = r.caso, esc = aEscena(c); if (c.tipo === 'carretera') return croquisVia(c, svg, elegido);
  const g = geomDe(esc), M = g.Rout + (c.tipo === 'cruce' ? 16 : 14), cr = c.tipo === 'cruce';
  svg.setAttribute('viewBox', `${-M} ${-M} ${2 * M} ${2 * M}`);
  const ASF = '#3b4250', LIN = '#cfd6e2', ang = [0, -90, 180, 90];
  svg.append(s_('rect', { x: -M, y: -M, width: 2 * M, height: 2 * M, fill: '#26352c' }));
  for (let q = 0; q < 4; q++) {
    if (cr && !g.hay(q)) continue;
    const hw = cr ? g.hw[q] : g.med + Math.max(g.nEnt, g.nSal) * g.w, a0 = cr ? g.caja[q] : g.Rout, k = s_('g', { transform: `rotate(${ang[q]})` });
    k.append(s_('rect', { x: 0, y: -hw, width: M, height: 2 * hw, fill: ASF }), s_('line', { x1: a0 + 1, x2: M, y1: 0, y2: 0, stroke: LIN, 'stroke-width': 0.3 }));
    if (!cr && g.nEnt > 1) for (const lado of [-1, 1]) k.append(s_('line', { x1: a0 + 2, x2: M, y1: lado * (g.med + g.w), y2: lado * (g.med + g.w), stroke: LIN, 'stroke-width': 0.2, 'stroke-dasharray': '1.5 2' }));
    if (cr && g.paso[q]) for (let b = -hw + 0.4; b < hw - 0.3; b += 1) k.append(s_('rect', { x: g.aPaso[q], y: b, width: 4, height: 0.5, fill: LIN, opacity: 0.8 }));
    if (!cr || g.senal[q] || g.sem) { const x = cr ? g.aLin[q] : g.Rout + 0.4; k.append(s_('line', { x1: x, x2: x, y1: -hw, y2: 0, stroke: '#fff', 'stroke-width': 0.6, 'stroke-dasharray': cr && (g.sem || g.senal[q] === 'stop') ? 'none' : '1 .7' })); }
    svg.append(k);
    if (cr && (g.senal[q] || g.sem)) {      // la señal, a la derecha de quien llega
      const u = [[1, 0], [0, 1], [-1, 0], [0, -1]][q], a = g.aLin[q] + 1.5, b = hw + 2.6, x = f2(u[0] * a - u[1] * b), y = f2(-(u[1] * a + u[0] * b)), G = s_('g', { transform: `translate(${x} ${y})` });
      if (g.sem) G.append(s_('rect', { x: -0.9, y: -2.1, width: 1.8, height: 4.2, rx: 0.5, fill: '#10141c', stroke: '#fff', 'stroke-width': 0.2 }), ...['#e2574c', '#f0b429', '#43b968'].map((f, n) => s_('circle', { cx: 0, cy: (n - 1) * 1.3, r: 0.5, fill: f })));
      else if (g.senal[q] === 'stop') G.append(s_('path', { d: 'M-.8 -1.9H.8L1.9 -.8V.8L.8 1.9H-.8L-1.9 .8V-.8Z', fill: '#c8352b', stroke: '#fff', 'stroke-width': 0.3 }), s_('text', { x: 0, y: 0.45, 'text-anchor': 'middle', 'font-size': 1.3, 'font-weight': 700, fill: '#fff' }, 'STOP'));
      else G.append(s_('path', { d: 'M-2 -1.6H2L0 1.9Z', fill: '#fff', stroke: '#c8352b', 'stroke-width': 0.6, 'stroke-linejoin': 'round' }));
      svg.append(G);
    }
  }
  if (cr) svg.append(s_('rect', { x: -g.caja[0], y: -g.caja[1], width: 2 * g.caja[0], height: 2 * g.caja[1], fill: ASF }));
  else {
    svg.append(s_('circle', { r: g.Rout, fill: ASF }), s_('circle', { r: g.R0, fill: '#3f6b48', stroke: LIN, 'stroke-width': 0.3 }));
    if (g.N > 1) svg.append(s_('circle', { r: g.R0 + g.w, fill: 'none', stroke: LIN, 'stroke-width': 0.25, 'stroke-dasharray': '1.5 2' }));
  }
  const usos = {}, encima = [];
  esc.variantes[0].actores.slice(0, c.vehiculos.length).forEach((a, i) => {
    const T = a.ruta.traza, ru = T ? creaRutaTraza(g, a.ruta, a.tipo) : cr ? creaRutaCruce(g, a.ruta) : creaRuta(g, a.ruta), n = T ? 0 : usos[a.ruta.entra] = (usos[a.ruta.entra] ?? -1) + 1, col = c.vehiculos[i].color, on = i === elegido;
    const dentro = s => { const p = pos(ru, s); return Math.max(Math.abs(p[0]), Math.abs(p[1])) < M - 2.4; };
    let s0 = T ? ru.sRef : 0, s1 = ru.len; while (s0 < s1 && !dentro(s0)) s0 += 0.5; while (s1 > s0 && !dentro(s1)) s1 -= 0.5;
    s0 += n * 5;                                                            // los que comparten entrada, uno detrás de otro
    const linea = (a, b) => { let d = ''; for (let s = a; s <= b + 1e-6; s += 0.5) { const p = pos(ru, s); d += `${d ? 'L' : 'M'}${f2(p[0])} ${f2(-p[1])}`; } return d; };
    const d = linea(s0, s1), f = pos(ru, s1), o = pos(ru, s0);
    svg.append(s_('path', { d, fill: 'none', stroke: on ? '#fff' : '#10141c', 'stroke-width': on ? 1.7 : 1.5, opacity: on ? 0.75 : 0.45, 'stroke-linejoin': 'round' }), s_('path', { d, fill: 'none', stroke: col, 'stroke-width': 0.95, 'stroke-linejoin': 'round' }));
    if (T) ru.cortes.forEach((s, k) => { if (k % 2 === 0) svg.append(s_('path', { d: linea(s, Math.min(s1, ru.cortes[k + 1] ?? ru.len)), fill: 'none', stroke: '#fff', 'stroke-width': 0.4, 'stroke-dasharray': '0.8 0.8' })); });      // marcha atrás, a rayas
    if (ru.queda) encima.push(s_('rect', { x: f2(f[0] - 1.2), y: f2(-f[1] - 1.2), width: 2.4, height: 2.4, rx: 0.4, fill: col, stroke: '#fff', 'stroke-width': 0.35 }));
    else encima.push(s_('path', { d: 'M2 0L-1.2 1.6L-1.2 -1.6Z', fill: col, stroke: on ? '#fff' : '#10141c', 'stroke-width': 0.2, transform: `translate(${f2(f[0])} ${f2(-f[1])}) rotate(${rumbo(f[2])}) scale(1.6)`, 'data-i': i }));
    encima.push(...ficha(o[0], -o[1], col, letra(i), i, on ? 2.7 : 2.4));
    svg.asas.push({ i, que: 'entra', x: o[0], y: -o[1] }); if (!ru.queda) svg.asas.push({ i, que: 'sale', x: f[0], y: -f[1] });
  });
  (c.piezas || []).forEach((z, k) => {      // lo que hay en la calle: también se coge y se lleva a otra
    const q = z.brazo, u = [[1, 0], [0, 1], [-1, 0], [0, -1]][q], P = (a, b) => [u[0] * a - u[1] * b, -(u[1] * a + u[0] * b)], on = 200 + k === elegido, hw = cr ? g.hw[q] : g.med + g.nEnt * g.w, orilla = c.piezas.slice(0, k).filter(o => o.brazo === q && o.que === 'senal').length;
    if (z.que === 'seto') {
      const E = {}; ponPiezas(E, { ...c, piezas: [z] }, g); const L = E.pintadas[0].pts.map(p => P(p[0], p[1])), d = 'M' + L.map(p => f2(p[0]) + ' ' + f2(p[1])).join('L'), f = L[L.length - 1];
      encima.push(s_('path', { d, fill: 'none', stroke: on ? '#fff' : '#17301b', 'stroke-width': 2.6 }), s_('path', { d, fill: 'none', stroke: '#5fa04e', 'stroke-width': 1.7, 'data-i': 200 + k })); svg.asas.push({ i: 200 + k, que: 'pieza', x: (L[0][0] * 2 + f[0]) / 3, y: (L[0][1] * 2 + f[1]) / 3 }); return;
    }
    const p = z.que === 'senal' ? P(M - 6 - orilla * 5, hw + 2.6) : P(Math.min(M - 3, g.aLin[q] + (z.que === 'furgo' ? 10 : 14)), z.que === 'furgo' ? hw - 0.6 : g.w / 2), e = z.que === 'senal' ? dibujaSenal(z, 2.3, on) : dibujaEstorbo(z, on, u[0] ? 0 : 90);
    e.setAttribute('transform', `translate(${f2(p[0])} ${f2(p[1])})`); e.setAttribute('data-i', 200 + k); encima.push(e); svg.asas.push({ i: 200 + k, que: 'pieza', x: p[0], y: p[1] });
  });
  c.peatones.forEach((p, i) => { const ru = creaRutaPie(g, { cruza: p.cruza, lado: p.lado }), a = pos(ru, ru.sCaja0), b = pos(ru, ru.sCaja1); svg.append(s_('line', { x1: f2(a[0]), y1: f2(-a[1]), x2: f2(b[0]), y2: f2(-b[1]), stroke: '#c9a6ff', 'stroke-width': 1, 'stroke-dasharray': '1 .8' })); encima.push(...ficha(a[0], -a[1], '#7d57c2', 'P' + (i + 1), 100 + i, 1.7)); svg.asas.push({ i: 100 + i, que: 'pie', x: a[0], y: -a[1] }); });
  svg.append(...encima); return svg;
}
// Una señal en el croquis: su forma y, si es de velocidad, su número. El dibujo oficial se ve en la lista y en 3D.
function dibujaSenal(z, r, on) {
  const G = s_('g'), T = z.cod[0] === 'P', borde = on ? '#ffd34d' : '#c8352b';
  G.append(T ? s_('path', { d: `M0 ${-r}L${r} ${r * 0.8}H${-r}Z`, fill: '#fff', stroke: borde, 'stroke-width': r * 0.3, 'stroke-linejoin': 'round' }) : s_('circle', { r: r * 0.9, fill: z.cod === 'R-3' ? '#ffd34d' : /^R-30[78]$/.test(z.cod) ? '#2f6fc4' : '#fff', stroke: borde, 'stroke-width': r * 0.3 }));
  G.append(s_('text', { y: f2(r * 0.45), 'text-anchor': 'middle', 'font-size': f2(r * (z.cifra > 99 ? 0.75 : 1)), 'font-weight': 700, fill: '#10141c', 'pointer-events': 'none' }, z.cifra ? String(z.cifra) : T ? '!' : '')); return G;
}
async function pintaQR(cv, texto) {
  const { cargaGuion } = await import('./canal.js?v=11'); await cargaGuion('https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.js', 'sha384-8FWZA6BGMXhsfO+BLtrJK0We6gg5o1JyO8xQm6peWDEUs17ACA5ziE/NIAkl9z2k');      // el mismo que usa la sala
  const q = window.qrcode(0, 'L'); q.addData(texto); q.make(); const n = q.getModuleCount(), m = 4, k = 4; cv.width = cv.height = (n + 2 * m) * k; const x = cv.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, cv.width, cv.height); x.fillStyle = '#000'; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (q.isDark(i, j)) x.fillRect((j + m) * k, (i + m) * k, k, k);
}
function dibujaEstorbo(z, on, giro, k = 1) {
  const G = s_('g'), col = { averiado: '#9aa3ad', obras: '#f2b01e', furgo: '#e8e8e2' }[z.que], L = (z.que === 'averiado' ? 4.4 : 5.4) * k, W = 2 * (k > 1 ? 7 : 1);
  G.append(s_('rect', { x: -L / 2, y: -W / 2, width: L, height: W, rx: W * 0.2, fill: col, stroke: on ? '#fff' : '#10141c', 'stroke-width': W * 0.17, transform: `rotate(${giro})` }), s_('text', { y: f2(W * 0.33), 'text-anchor': 'middle', 'font-size': f2(W * 0.85), 'font-weight': 700, fill: '#10141c', 'pointer-events': 'none' }, { averiado: '!', obras: '▲', furgo: '' }[z.que])); return G;
}
// La carretera se dibuja tumbada y con el ancho aumentado, para que se distingan los carriles y se puedan coger con el dedo.
const EYDE = forma => (forma === 'doble' ? 13 : 8), LV = d => 20 + 0.6 * (TIPOS[d.tipo].L + (TIPOS[d.tipo].rem ? TIPOS[d.tipo].rem.L : 0));
const derVia = (g, q, u = 0, s = 1) => g.der({ der: 1, izq: 2, contra: 'contrario' }[q] || q, u, s);
function croquisVia(c, svg, elegido) {
  const g = geomDe({ via: VIA[c.forma] }), EY = EYDE(c.forma), auto = c.forma !== 'doble', MX = MAX_SITIO + 25, y = (q, s) => s * derVia(g, q, 0, s) * EY, a1 = y('der', 1) + 1.75 * EY, a0 = auto ? y('izq', 1) - 1.75 * EY : 0, arc = auto ? 0 : 1.5 * EY, MY = a1 + (c.forma === 'acel' ? 4.4 * EY : arc + 5);
  svg.setAttribute('viewBox', `${-MX} ${-MY} ${2 * MX} ${2 * MY}`); svg.alcance = 24; svg.append(s_('rect', { x: -MX, y: -MY, width: 2 * MX, height: 2 * MY, fill: '#26352c' }));
  const raya = (yy, at = {}) => s_('line', { x1: -MX, x2: MX, y1: yy, y2: yy, stroke: '#cfd6e2', 'stroke-width': 0.9, ...at });
  for (const s of [1, -1]) { svg.append(s_('rect', { x: -MX, y: s > 0 ? a0 : -a1 - arc, width: 2 * MX, height: a1 - a0 + arc, fill: '#3b4250' }), raya(s * a1)); if (auto) svg.append(raya(s * (a0 + a1) / 2, { 'stroke-dasharray': '6 9' })); }
  if (!auto) svg.append(raya(0, { 'stroke-dasharray': '6 9' }));
  const yA = a1 + 1.75 * EY; if (c.forma === 'acel') svg.append(s_('path', { d: `M${-MX} ${a1 + 3.9 * EY}L-70 ${a1}L120 ${a1}L50 ${a1 + 3.5 * EY}L-70 ${a1 + 3.5 * EY}L${-MX} ${MY}Z`, fill: '#3b4250' }), raya(a1, { x1: -70, x2: 120, 'stroke-dasharray': '4 5' }));
  c.vehiculos.forEach((d, i) => {
    const s = d.sentido, L = LV(d), x = d.sitio, on = i === elegido, borde = { fill: 'none', 'stroke-linejoin': 'round' }; let ruta, yy;
    if (d.traza) {
      const P = d.traza[0], u = P[P.length - 1][0]; yy = y(P[0][1], s); ruta = `M${x} ${yy}`; let k = P[0][1];
      for (const [v, q] of P) if (q !== k) { ruta += `L${v - s * 12} ${f2(y(k, s))}L${v + s * 12} ${f2(y(q, s))}`; k = q; }
      const F = f2(y(k, s)), para = Math.abs(u) < MAX_SITIO - 15; ruta += `L${u} ${F}` + (para ? `M${u} ${F - 7}V${+F + 7}` : `M${u - s * 6} ${F - 5}L${u} ${F}L${u - s * 6} ${+F + 5}`);
    } else {
      yy = d.carril === 'acel' ? yA : y(d.carril === 'izq' ? 'izq' : 'der', s); const k = x + s * (L / 2 + 34), yF = d.hace === 'adelanta' && d.carril === 'der' ? (auto ? y('izq', s) : -yy) : d.hace === 'incorpora' ? y('der', 1) : yy;
      ruta = `M${x} ${yy}L${(x + s * L / 2 + k) / 2} ${yF}L${k} ${yF}M${k - s * 6} ${yF - 5}L${k} ${yF}L${k - s * 6} ${yF + 5}`;
    }
    svg.append(s_('path', { d: ruta, stroke: on ? '#fff' : '#10141c', 'stroke-width': 4.6, opacity: 0.6, ...borde }), s_('path', { d: ruta, stroke: d.color, 'stroke-width': 2.6, ...borde }),
      s_('rect', { x: x - L / 2, y: yy - 9, width: L, height: 18, rx: 4, fill: d.color, stroke: '#fff', 'stroke-width': on ? 2 : 1, 'data-i': i }),
      s_('text', { x, y: yy + 5, 'text-anchor': 'middle', 'font-size': 14, 'font-weight': 700, fill: '#fff', stroke: '#10141c', 'stroke-width': 1.6, 'paint-order': 'stroke', 'pointer-events': 'none' }, letra(i)));
    svg.asas.push({ i, que: 'sitio', x, y: yy });
  });
  const mete = (e, x, y, i, que) => { const G = s_('g', { transform: `translate(${f2(x)} ${f2(y)})`, 'data-i': i }, e); svg.append(G); svg.asas.push({ i, que, x, y }); };
  (c.piezas || []).forEach((z, k) => {
    const s = z.sentido, on = 200 + k === elegido;
    if (z.que === 'senal') mete(dibujaSenal(z, 11, on), z.sitio, s * Math.min(a1 + 9, MY - 12), 200 + k, 'pieza');
    else if (z.que === 'seto') mete(s_('rect', { x: -13, y: -5, width: 26, height: 10, rx: 5, fill: '#5fa04e', stroke: on ? '#fff' : '#17301b', 'stroke-width': 1.5 }), z.sitio, s * (MY - 6), 200 + k, 'pieza');
    else mete(dibujaEstorbo(z, on, 0, 6), z.sitio, enCarril(z) ? y('der', s) : s * (a1 + (auto ? 5 : arc / 2)), 200 + k, 'pieza');
  });
  c.peatones.forEach((p, i) => {
    const s = p.lado === 'der' ? 1 : -1, yy = s * (a1 + arc * 0.5 + 2), k = p.hace === 'cara' ? -s : s, G = s_('g'), v = { stroke: '#c9a6ff', 'stroke-width': 3, 'stroke-dasharray': '5 4', fill: 'none' };
    G.append(p.hace === 'cruza' ? s_('path', { d: `M0 0V${f2(-2 * yy)}`, ...v }) : s_('path', { d: `M0 0H${k * 38}`, ...v }), ...ficha(0, 0, '#7d57c2', 'P' + (i + 1), 100 + i, 100 + i === elegido ? 11 : 9.5)); mete(G, p.sitio, yy, 100 + i, 'pie');
  });
  return svg;
}
// Los vehículos en su sitio en el instante t. → { g (para meter en el croquis), pon(t) }
export function figuras(c, sim) {
  const via = c.tipo === 'carretera', EY = EYDE(c.forma), G = s_('g', { class: 'figuras' }), F = sim.actores.map((a, i) => {
    const d = c.vehiculos[i]; if (/^X/.test(a.d.id)) return []; const k = s_('g'), caja = (L, W, col) => s_('rect', { x: -L / 2, y: -W / 2, width: L, height: W, rx: via ? 4 : Math.min(0.6, W / 3), fill: col, stroke: '#fff', 'stroke-width': via ? 1.4 : 0.3 });
    if (!d) { k.append(s_('circle', { r: via ? 6 : 0.9, fill: '#c9a6ff', stroke: '#fff', 'stroke-width': via ? 1.5 : 0.25 })); G.append(k); return [k]; }
    if (via) { k.append(caja(LV(d), 14, d.color), s_('text', { x: 0, y: 4.5, 'text-anchor': 'middle', 'font-size': 12, 'font-weight': 700, fill: '#fff' }, letra(i))); G.append(k); return [k]; }
    const W = Math.max(1, a.T.W); k.append(caja(a.T.L, W, d.color), s_('rect', { x: a.T.L * 0.12, y: -W * 0.38, width: a.T.L * 0.16, height: W * 0.76, rx: 0.2, fill: '#10141c', opacity: 0.6 })); const R = a.T.rem && s_('g'); if (R) { R.append(caja(a.T.rem.L, a.T.rem.W, d.color)); G.append(R); } G.append(k); return [k, R];
  });
  const T = (p, h, y = 1) => `translate(${f2(p[0])} ${f2(-p[1] * y)}) rotate(${h})`;
  const pon = t => sim.actores.forEach((a, i) => { if (!F[i].length) return; const e = estado(sim, a, t), lejos = Math.abs(e.x) > (via ? 230 : 30) || (!via && Math.abs(e.y) > 30); for (const f of F[i]) if (f) f.setAttribute('visibility', lejos ? 'hidden' : 'visible'); if (via) F[i][0].setAttribute('transform', T([e.x, e.y], 0, EY)); else { F[i][0].setAttribute('transform', T([e.x, e.y], rumbo(e.h))); if (F[i][1] && e.rem) F[i][1].setAttribute('transform', T(e.rem, rumbo(e.rem[2]))); } });
  const q = sim.eventos.find(e => e.tipo === 'choque'); if (q) { const z = via ? 7 : 1; G.append(s_('path', { d: 'M0 -3L.8 -1.1L2.8 -1.6L1.4 0L2.8 1.6L.8 1.1L0 3L-.8 1.1L-2.8 1.6L-1.4 0L-2.8 -1.6L-.8 -1.1Z', fill: '#ffd34d', stroke: '#c8352b', 'stroke-width': 0.45, transform: `translate(${f2(q.x)} ${f2(-q.y * (via ? EY : 1))}) scale(${z})` })); }
  return { g: G, pon };
}
// Mover un vehículo por el croquis: (x, yp) en unidades del dibujo. Cambia el caso y dice si ha cambiado algo.
export function mueve(caso, i, que, x, yp) {
  const d = que === 'pie' ? caso.peatones[i - 100] : que === 'pieza' ? (caso.piezas || [])[i - 200] : caso.vehiculos[i]; if (!d || !Number.isFinite(x) || !Number.isFinite(yp)) return false; const antes = JSON.stringify(d);
  if (caso.tipo === 'carretera') {
    const s0 = d.sitio; d.sitio = Math.max(-MAX_SITIO, Math.min(MAX_SITIO, Math.round(x / 5) * 5));
    if (que === 'pie') { d.lado = yp >= 0 ? 'der' : 'izq'; return JSON.stringify(d) !== antes; } if (que === 'pieza') { d.sentido = yp >= 0 ? 1 : -1; return JSON.stringify(d) !== antes; }
    if (d.traza) { for (const p of d.traza[0]) p[0] = Math.max(-MAX_SITIO - 30, Math.min(MAX_SITIO + 30, p[0] + d.sitio - s0)); return JSON.stringify(d) !== antes; }      // con recorrido dibujado, se corre entero
    if (d.carril !== 'acel') { const g = geomDe({ via: VIA[caso.forma] }), s = yp >= 0 ? 1 : -1; d.sentido = s; if (caso.forma !== 'doble') d.carril = Math.abs(yp) < (g.der(1, 0, 1) + g.der(2, 0, 1)) / 2 * EYDE(caso.forma) ? 'izq' : 'der'; }
  } else {
    if (hyp(x, yp) < 4) return false;
    const q = Math.abs(x) > Math.abs(yp) ? (x > 0 ? 0 : 2) : yp < 0 ? 1 : 3; if (caso.tipo === 'cruce' && caso.forma === 'T' && q === 1) return false;
    if (que === 'pieza') { if (ESTORBA.includes(d.que) && caso.piezas.some(z => z !== d && z.brazo === q && ESTORBA.includes(z.que))) return false; d.brazo = q; if (d.que === 'seto') d.lado = [-yp, -x, yp, x][q] >= 0 ? 'der' : 'izq'; return JSON.stringify(d) !== antes; }
    if (que === 'pie') { const b = [-yp, -x, yp, x][q]; d.cruza = q; d.lado = b >= 0 ? 'der' : 'izq'; return JSON.stringify(d) !== antes; }
    if (d.traza) return false;
    if (que === 'sale') { if (caso.tipo === 'cruce' && q === d.entra) return false; d.sale = q; } else { if (caso.tipo === 'cruce' && q === d.sale) d.sale = d.entra; d.entra = q; }
  }
  return JSON.stringify(d) !== antes;
}

// ---------- Dibujar el recorrido con el dedo ----------
// puntos: [[x, yp], …] en unidades del croquis. Limpia el pulso, arrima el trazo al carril si iba casi por él, reconoce la marcha atrás (cuando
// el trazo vuelve sobre sí mismo) y lo guarda en el vehículo. → '' si ha ido bien, o por qué no.
export function dibuja(caso, i, puntos) {
  const d = caso.vehiculos[i]; if (!d) return 'No hay vehículo.';
  const P = []; for (const p of puntos) if (Number.isFinite(p[0]) && Number.isFinite(p[1]) && (!P.length || hyp(p[0] - P[P.length - 1][0], p[1] - P[P.length - 1][1]) > 0.05)) P.push([p[0], p[1]]);
  let largo = 0; for (let k = 1; k < P.length; k++) largo += hyp(P[k][0] - P[k - 1][0], P[k][1] - P[k - 1][1]);
  if (largo < (caso.tipo === 'carretera' ? 40 : 6)) return 'El trazo es muy corto: dibuja el camino entero sin levantar el dedo.';
  const pasos = (L, ds) => { const o = [L[0]]; let r = ds; for (let k = 1; k < L.length; k++) { let [a, b] = o.length && k === 1 ? [L[0], L[1]] : [L[k - 1], L[k]], D = hyp(b[0] - a[0], b[1] - a[1]), t = 0; while (D - t >= r) { t += r; o.push([a[0] + (b[0] - a[0]) * t / D, a[1] + (b[1] - a[1]) * t / D]); r = ds; } r -= D - t; } o.push(L[L.length - 1]); return o; };
  const media = (L, n) => L.map((p, k) => { const m = Math.min(n, k, L.length - 1 - k); let x = 0, y = 0; for (let j = k - m; j <= k + m; j++) { x += L[j][0]; y += L[j][1]; } return [x / (2 * m + 1), y / (2 * m + 1)]; });
  const poda = (L, e) => { if (L.length < 3) return L; const [a, b] = [L[0], L[L.length - 1]], D = hyp(b[0] - a[0], b[1] - a[1]); let m = 0, j = 0; for (let k = 1; k < L.length - 1; k++) { const q = D < 1e-6 ? hyp(L[k][0] - a[0], L[k][1] - a[1]) : Math.abs((b[0] - a[0]) * (a[1] - L[k][1]) - (a[0] - L[k][0]) * (b[1] - a[1])) / D; if (q > m) { m = q; j = k; } } return m <= e ? [a, b] : [...poda(L.slice(0, j + 1), e).slice(0, -1), ...poda(L.slice(j), e)]; };
  const r1 = n => Math.round(n * 10) / 10;
  if (caso.tipo === 'carretera') {
    const g = geomDe({ via: VIA[caso.forma] }), EY = EYDE(caso.forma), auto = caso.forma !== 'doble', L = pasos(P, 4), s = L[L.length - 1][0] >= L[0][0] ? 1 : -1, qs = auto ? ['der', 'izq'] : ['der', 'contra', 'arcen'];
    const cual = y => qs.reduce((m, q) => (Math.abs(s * derVia(g, q) * EY - y) < Math.abs(s * derVia(g, m) * EY - y) ? q : m)), O = []; let u = L[0][0] - s;
    if (Math.abs(L[L.length - 1][0] - L[0][0]) < 40) return 'En la carretera, dibuja a lo largo de la vía.';
    const S = media(L, 1).map(p => [p[0], cual(p[1])]); S.forEach((p, k) => { const q = p[1], sig = S.slice(k, k + 3); if ((p[0] - u) * s <= 0) return; u = p[0]; if (!O.length || (q !== O[O.length - 1][1] && sig.every(z => z[1] === q))) O.push([Math.round(u), q]); });
    O.push([Math.round(Math.max(-MAX_SITIO - 30, Math.min(MAX_SITIO + 30, u))), O[O.length - 1][1]]);
    d.sentido = s; d.sitio = Math.max(-MAX_SITIO, Math.min(MAX_SITIO, O[0][0])); O[0][0] = d.sitio; d.carril = O[0][1] === 'izq' ? 'izq' : 'der'; d.hace = 'sigue'; d.traza = [O]; delete d.ordenes; return '';
  }
  const g = geomDe(aEscena({ ...caso, vehiculos: [{ ...d, traza: undefined, ordenes: undefined }] })), cr = caso.tipo === 'cruce', n = TIPOS[d.tipo].rem ? 0 : 1, L0 = pasos(P.map(p => [p[0], -p[1]]), 0.5), L = media(L0, 2);
  // ¿dónde tuerce de golpe más de 100 grados? Eso no se puede hacer avanzando: ahí cambia de marcha
  // (se compara la dirección media de los 3 m de antes con la de los 3 de después, para que el pulso no engañe)
  const cortes = [], dir = (a, b) => { let mx = 0, my = 0, mk = 0, sx = 0, sy = 0; const N = b - a + 1; for (let k = a; k <= b; k++) { mx += L0[k][0] / N; my += L0[k][1] / N; mk += k / N; } for (let k = a; k <= b; k++) { sx += (k - mk) * (L0[k][0] - mx); sy += (k - mk) * (L0[k][1] - my); } const D = hyp(sx, sy) || 1; return [sx / D, sy / D]; };
  if (n) for (let k = 4; k < L0.length - 4; k++) {
    const u = dir(Math.max(0, k - 6), k), v = dir(k, Math.min(L0.length - 1, k + 6)), co = u[0] * v[0] + u[1] * v[1];
    const p = L[k - 4], q = L[k + 4]; if (co < -0.3 && hyp(p[0] - q[0], p[1] - q[1]) < 2.4) {      // (una vuelta redonda, aunque sea cerrada, se hace avanzando)
      const w = cortes[cortes.length - 1]; if (w && k - w.k0 < 5) { if (co < w.co) { w.k = k; w.co = co; } w.k0 = k; } else cortes.push({ k, k0: k, co }); }
  }
  let T = [], a = 0; for (const { k } of [...cortes, { k: L.length - 1 }]) { if (k - a >= 5) { T.push(L.slice(a, k + 1)); a = k; } }
  if (!T.length) return 'No he entendido el trazo: prueba otra vez, más despacio.'; T = T.slice(0, 6);
  const DIR = [[1, 0], [0, 1], [-1, 0], [0, -1]];
  const orilla = p => Math.max(Math.abs(p[0]), Math.abs(p[1])) < g.Rout + 8, nT = T.length;      // empieza o acaba parado: ahí no se arrima al carril
  T = T.map((l, m) => {
    const R = l.map((p, k) => {
      if (m % 2 || (m === 0 && k < 10 && orilla(l[0])) || (m === nT - 1 && l.length - k < 10 && orilla(l[l.length - 1]))) return p; const e = l[Math.min(l.length - 1, k + 3)], b = l[Math.max(0, k - 3)], D = hyp(e[0] - b[0], e[1] - b[1]) || 1, v = [(e[0] - b[0]) / D, (e[1] - b[1]) / D], r = hyp(p[0], p[1]);
      if (!cr && r < g.Rout + 1.5 && r > g.R0 - 2) { if (Math.abs(v[0] * p[0] + v[1] * p[1]) / r > 0.5) return p; let rk = g.r(0); for (let c = 1; c < g.N; c++) if (Math.abs(g.r(c) - r) < Math.abs(rk - r)) rk = g.r(c); return Math.abs(rk - r) < 2.2 ? [p[0] * rk / r, p[1] * rk / r] : p; }
      for (let q = 0; q < 4; q++) { const u = DIR[q], c = p[0] * u[0] + p[1] * u[1], w = v[0] * u[0] + v[1] * u[1]; if ((cr && !g.hay(q)) || c < (cr ? g.caja[q] + 1 : g.Rout + 2) || Math.abs(w) < 0.85) continue;
        const b = -p[0] * u[1] + p[1] * u[0], sg = w < 0 ? 1 : -1; let bt = 99; for (let c1 = 0; c1 < (cr ? g.n[q] : g.nEnt); c1++) { const x = sg * ((cr ? 0 : g.med) + g.w * (c1 + 0.5)); if (Math.abs(x - b) < Math.abs(bt - b)) bt = x; }
        return Math.abs(bt - b) < 2.3 ? [u[0] * c - u[1] * bt, u[1] * c + u[0] * bt] : p; }
      return p;
    });
    let o = poda(media(R, 3), 0.15); while (o.length > 60) o = o.filter((_, k) => k % 2 === 0 || k === o.length - 1); return o.map(p => [r1(Math.max(-90, Math.min(90, p[0]))), r1(Math.max(-90, Math.min(90, p[1])))]);
  });
  d.traza = T; delete d.ordenes; return '';
}

// ---------- La ventana ----------
// De un vistazo: dónde, el croquis, quién va, qué hace, una frase con lo que va a pasar y «Ver en 3D». Lo demás, plegado.
const CSS = `
.propiosCaja { scroll-padding: 8px 0 96px; }
.propios { display: grid; grid-template-columns: minmax(280px, 356px) minmax(0, 1fr); grid-template-areas: "cab cab" "izq der" "ord der" "pie pie"; grid-template-rows: auto auto 1fr auto; gap: 9px 14px; min-width: 0; }
.propios button { min-height: 40px; touch-action: manipulation; } .propios button.on { font-weight: 600; } .propios button:disabled { opacity: .45; cursor: default; } .propios svg { display: block; }
.propios .cab { grid-area: cab; display: flex; flex-wrap: wrap; gap: 6px; align-items: center; } .propios .cab .hueco { flex: 1; } .propios .cab b { font-size: 16px; margin-right: 6px; }
.propios .cab .fil { flex: none; } .propios .cab .fil > button { flex: 0 0 auto; padding: 5px 10px; } .propios .sr { color: #ffd34d; font-size: 12px; white-space: nowrap; margin-left: 9px; } .propios .fil { display: flex; gap: 6px; } .propios .fil > button { flex: 1; min-width: 0; padding: 5px 4px; }
.propios .izq { grid-area: izq; min-width: 0; position: relative; } .propios .der { grid-area: der; min-width: 0; display: flex; flex-direction: column; gap: 8px; }
.propios .croquis { width: 100%; height: auto; max-height: min(356px, 46vh); border-radius: 8px; touch-action: none; user-select: none; -webkit-user-select: none; cursor: default; } .propios .croquis [data-i] { cursor: grab; } .propios .dibujando .croquis { cursor: crosshair; outline: 3px solid var(--marca); }
.propios .guia { color: var(--suave); font-size: 12px; margin: 4px 0 0; } .propios .orden { display: none; position: absolute; left: 6px; right: 6px; top: 6px; padding: 6px 9px; border-radius: 7px; background: rgba(10, 14, 22, .88); font-size: 13.5px; pointer-events: none; } .propios .dibujando .reloj { pointer-events: none; opacity: .5; } .propios .dibujando:not(.trazando) .orden { display: block; }
.propios .reloj { display: flex; gap: 6px; align-items: center; margin-top: 10px; } .propios .reloj button { flex: none; width: 46px; padding: 0; font-size: 16px; }
.propios .tira { position: relative; flex: 1; height: 46px; border-radius: 7px; background: #1a2030; border: 1px solid var(--borde); touch-action: none; cursor: ew-resize; min-width: 0; } .propios .tira svg { position: absolute; inset: 0; width: 100%; height: 100%; border-radius: 6px; }
.propios .tira i { position: absolute; top: 0; bottom: 0; width: 2px; margin-left: -1px; background: #fff; pointer-events: none; } .propios .tira i::after { content: attr(data-t); position: absolute; top: 1px; left: 5px; font: 600 11px system-ui, sans-serif; white-space: nowrap; text-shadow: 0 0 3px #000, 0 0 3px #000; } .propios .tira i.fin::after { left: auto; right: 5px; }
.propios .tira em { position: absolute; bottom: 2px; transform: translateX(-50%); padding: 0 4px; border-radius: 4px; background: #e8ecf3; color: #10141c; font: 700 10.5px/14px system-ui, sans-serif; pointer-events: none; white-space: nowrap; } .propios .tira em.golpe { background: #ffd34d; color: #a11; top: 2px; bottom: auto; }
.propios .ordenes { grid-area: ord; min-width: 0; display: flex; flex-direction: column; gap: 5px; align-self: start; } .propios .linea { display: flex; align-items: center; gap: 6px; } .propios .linea > span:first-child { flex: 1; min-width: 0; }
.propios .paso { display: inline-flex; align-items: center; gap: 4px; } .propios .paso button { width: 44px; padding: 0; font-size: 19px; } .propios .paso output { min-width: 62px; text-align: center; font-weight: 600; font-variant-numeric: tabular-nums; }
.propios .quien { display: flex; gap: 6px; flex-wrap: wrap; } .propios .quien button { display: flex; align-items: center; gap: 6px; padding: 4px 9px 4px 5px; } .propios .quien .l { width: 24px; height: 24px; border-radius: 50%; background: var(--c); color: #fff; display: grid; place-items: center; font-weight: 700; font-size: 13px; text-shadow: 0 0 2px #000; border: 1.5px solid #fff; } .propios .quien svg { width: 30px; height: 17px; }
.propios .quien button.on { background: rgba(79, 156, 255, .25); box-shadow: inset 0 0 0 1px var(--marca); }
.propios .carta { border: 1px solid var(--borde); border-left: 5px solid var(--c); border-radius: 8px; padding: 9px; display: flex; flex-direction: column; gap: 8px; } .propios .carta h4 { margin: 0; font-size: 12px; font-weight: 400; color: var(--suave); } .propios .carta h4 + * { margin-top: -5px; }
.propios .tipos { display: grid; grid-auto-flow: column; grid-auto-columns: minmax(0, 1fr); gap: 4px; } .propios .tipos button { padding: 4px 0 3px; display: flex; flex-direction: column; align-items: center; gap: 1px; font-size: 10px; line-height: 1.2; min-width: 0; } .propios .tipos svg { width: 32px; height: 18px; }
.propios .plega { border: 1px solid var(--borde); border-radius: 8px; padding: 0 9px; } .propios .plega summary { cursor: pointer; padding: 10px 0; min-height: 40px; } .propios .plega[open] { padding-bottom: 9px; } .propios .plega .dentro { display: flex; flex-direction: column; gap: 8px; }
.propios input[type=text] { background: #1a2030; border: 1px solid var(--borde); border-radius: 7px; padding: 6px 8px; min-height: 40px; min-width: 0; width: 100%; font-size: 16px; } .propios input[type=color] { width: 56px; height: 40px; padding: 2px; background: #1a2030; border: 1px solid var(--borde); border-radius: 7px; }
.propios .pie { grid-area: pie; position: sticky; bottom: -10px; margin: 0 -10px -10px; padding: 8px 10px 10px; background: #12161e; border-top: 1px solid var(--borde); border-radius: 0 0 11px 11px; display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 7px 12px; align-items: center; z-index: 2; }
.propios .dice b { font-size: 16px; } .propios .dice.bien b { color: #7be3a1; } .propios .dice.mal b { color: #ff9a8d; } .propios .dice.ojo b { color: #ffd34d; } .propios .dice p { margin: 2px 0 0; font-size: 13.5px; } .propios .dice .aviso { color: #ffd34d; }
.propios .bots { display: flex; gap: 6px; } .propios .bots button { min-height: 46px; padding: 5px 14px; } .propios .nota { grid-column: 1 / -1; display: flex; gap: 8px; align-items: center; margin: 0; color: var(--txt); } .propios .nota span { flex: none; max-width: 100%; } .propios .nota[hidden] { display: none; }
.propios .mis { grid-column: 1 / -1; grid-row: 2 / 4; display: flex; flex-direction: column; gap: 6px; } .propios .mis .linea button:first-child { flex: 1; text-align: left; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; } .propios .mis .cab { margin: 0; } .propios .mis h4 { margin: 8px 0 0; font-size: 12.5px; font-weight: 400; color: var(--suave); }
.propios .cosas { display: grid; grid-auto-rows: max-content; align-items: stretch; grid-template-columns: repeat(auto-fill, minmax(74px, 1fr)); gap: 5px; max-height: 236px; overflow-y: auto; } .propios .cosas button { height: auto; min-height: 64px; white-space: normal; display: flex; flex-direction: column; align-items: center; gap: 3px; padding: 5px 2px; font-size: 10.5px; line-height: 1.15; } .propios .cosas canvas { height: 34px; width: auto; }
.propios .resp { display: grid; grid-template-columns: 44px minmax(0, 1fr); gap: 5px; } .propios .resp button { padding: 0; font-size: 17px; } .propios .resp button.on { background: #2e9d57; border-color: #2e9d57; color: #fff; } .propios .tira em.preg { background: #6fb0ff; top: auto; bottom: 2px; } .propios .ver { margin-top: 6px; }
.propios .ver .on.bien { background: #2e9d57; border-color: #2e9d57; color: #fff; } .propios .ver .on.mal { background: #c8453a; border-color: #c8453a; color: #fff; } .propios .enlace { flex: 1 1 100%; display: flex; flex-wrap: wrap; gap: 10px; align-items: center; } .propios .enlace canvas { width: min(230px, 60vw); background: #fff; border-radius: 8px; image-rendering: pixelated; } .propios .enlace div { flex: 1 1 200px; display: flex; flex-direction: column; gap: 6px; } .propios .nota:has(.enlace) { flex-wrap: wrap; }
.propios.lista .izq, .propios.lista .der, .propios.lista .ordenes, .propios.lista .pie .dice, .propios.lista .pie .bots { display: none; }
@media (max-width: 760px), (max-height: 480px) {
  .propiosCaja.caja { position: fixed; inset: 0 !important; width: auto !important; max-height: none !important; border-radius: 0; border: 0; background: #12161e; backdrop-filter: none; z-index: 30; padding: max(8px, env(safe-area-inset-top)) max(10px, env(safe-area-inset-right)) 0 max(10px, env(safe-area-inset-left)) !important; }
  .propios { min-height: 100%; align-content: start; } .propios button { min-height: 44px; } .propios:not(.lista) > .cab b, .propios .guia { display: none; }
  .propios .pie { bottom: 0; margin: 0 -10px; padding-bottom: max(8px, env(safe-area-inset-bottom)); border-radius: 0; }
}
@media (max-width: 640px) and (min-height: 481px) {
  .propios { grid-template-columns: minmax(0, 1fr); grid-template-areas: "cab" "izq" "ord" "der" "pie"; grid-template-rows: auto auto auto 1fr auto; gap: 7px; } .propios .cab .fil > button { padding: 5px 7px; } .propios .cab .hueco { flex: 1 1 0; } .propios .cab { gap: 4px; } .propios .croquis { max-height: 30vh; } .propios .pie { grid-template-columns: minmax(0, 1fr); } .propios .bots button { flex: 1; } .propiosCaja { scroll-padding-bottom: 170px; } .propios .dice { max-height: 108px; overflow-y: auto; } .propios .nota { flex-wrap: wrap; }
}
@media (max-height: 480px) { .propios { grid-template-columns: minmax(230px, 40%) minmax(0, 1fr); } .propios .croquis { max-height: calc(100vh - 204px); } .propios .pie { gap: 3px 12px; padding-top: 5px; } .propios .dice p { font-size: 12.5px; max-height: 34px; overflow-y: auto; } }`;

// Siluetas de lado, 32 × 18
const RUEDA = (x, r = 2.6) => `<circle cx="${x}" cy="14.6" r="${r}" fill="#10141c" stroke="currentColor" stroke-width="1.3"/>`;
const SILUETA = {
  turismo: '<path d="M2 13.5V9.5L7 8.5L11 4H20L25 8.5L30 9.8V13.5Z" fill="currentColor"/>' + RUEDA(8.5) + RUEDA(24),
  furgo: '<path d="M2 14V3H20L26 8.5L30 9.8V14Z" fill="currentColor"/>' + RUEDA(8) + RUEDA(24.5),
  bus: '<path d="M1 14.5V2.5H30L31 8V14.5Z" fill="currentColor"/><path d="M3.5 5H7.5V8.5H3.5ZM9.5 5H13.5V8.5H9.5ZM15.5 5H19.5V8.5H15.5ZM21.5 5H25.5V8.5H21.5Z" fill="#10141c"/>' + RUEDA(8) + RUEDA(24.5),
  camion: '<path d="M0 13V1.5H21V13ZM22.5 13.5V4H28L31.5 8.5V13.5Z" fill="currentColor"/>' + RUEDA(4, 2.3) + RUEDA(9.5, 2.3) + RUEDA(26.5, 2.3),
  moto: '<path d="M8 13L13 8H20L23 13M20 8L18.5 4.5H22M10 7.5H15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>' + RUEDA(7.5, 3.1) + RUEDA(24.5, 3.1),
  ciclista: '<circle cx="8" cy="12.7" r="4" fill="none" stroke="currentColor" stroke-width="1.5"/><circle cx="24" cy="12.7" r="4" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M8 12.7L12.5 6H20.5L16 12.7ZM12.5 6L11.5 3.5M9.5 3.5H13.5M20.5 6L24 12.7M20.5 6L20 2.8H23" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>',
  patinete: '<path d="M9 14H20L23.5 3M20.5 3H25" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>' + RUEDA(8, 2) + RUEDA(22, 2),
  tractor: '<path d="M8 11V2.5H16L18 8H28V13H8Z" fill="currentColor"/><circle cx="9.5" cy="11.8" r="5" fill="#10141c" stroke="currentColor" stroke-width="1.6"/>' + RUEDA(25.5, 2.4),
  bomberos: '<path d="M1 13.5V3.5H20.5V13.5ZM22 13.5V4.5H28.5L31 8.5V13.5ZM23.5 1.5H27V3.3H23.5ZM2 1H20V2.2H2Z" fill="currentColor"/>' + RUEDA(7) + RUEDA(25.5),
  peaton: '<circle cx="16" cy="3.2" r="2.2" fill="currentColor"/><path d="M16 6V11.5L12.5 17M16 11.5L19.5 17M11.5 9.5L16 7L20.5 9.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
};
const CORTO = { turismo: 'Coche', furgo: 'Furgo', bus: 'Bus', camion: 'Camión', moto: 'Moto', ciclista: 'Bici', patinete: 'Patín', tractor: 'Tractor', bomberos: 'Bomberos' };
const FLECHA = ['→', '↑', '←', '↓'], CLAVE_ULTIMO = CLAVE_PROPIOS + '-ultimo';

// contenedor: un elemento vacío. alProbar(escena, caso), alGuardar(escena, caso), alBorrar(id), alCerrar() (si no se da, la ✕ esconde el contenedor).
// Devuelve { el, abre(caso), refresca(), caso() }.
// alCopiar(no): copia la escena que está puesta; si no se puede, llama a no(porqué). puesta(): su título ('' si ya es un caso propio). alPreguntar(): la pregunta, a la clase.
export function montaCreador(contenedor, { alProbar, alGuardar, alBorrar, alCerrar, alCopiar, puesta, alPreguntar } = {}) {
  if (!document.getElementById('cssPropios')) { const st = document.createElement('style'); st.id = 'cssPropios'; st.textContent = CSS; document.head.append(st); }
  // Todo se crea con el DOM: ningún texto de la persona pasa por innerHTML (solo los dibujos fijos de SILUETA, leídos como SVG).
  const h = (n, p = {}, ...hijos) => { const e = document.createElement(n); for (const k in p) { if (k === 'style') e.style.cssText = p[k]; else if (k.includes('-')) e.setAttribute(k, p[k]); else e[k] = p[k]; } e.append(...hijos); return e; };
  const bot = (txt, fn, p = {}) => h('button', { type: 'button', onclick: fn, ...(typeof txt === 'string' ? { textContent: txt } : {}), ...p }, ...(typeof txt === 'string' ? [] : txt));
  const silueta = t => document.importNode(new DOMParser().parseFromString(`<svg xmlns="${SVG}" viewBox="0 0 32 18" aria-hidden="true">${SILUETA[t]}</svg>`, 'image/svg+xml').documentElement, true);
  const elige = (ops, val, fn, clase = 'fil') => h('div', { className: clase }, ...ops.map(([v, t, p]) => bot(t, () => fn(v), { className: v === val ? 'on' : '', 'aria-pressed': String(v === val), ...p })));
  const coma = n => String(Math.round(n * 10) / 10).replace('.', ',');
  const paso = (val, a, b, inc, txt, fn, que) => { const o = h('output', { textContent: txt(val) }), pon = s => { val = Math.max(a, Math.min(b, Math.round((val + s * inc) / inc) * inc)); val = Math.round(val * 10) / 10; o.textContent = txt(val); fn(val); }; return h('span', { className: 'paso' }, bot('−', () => pon(-1), { 'aria-label': 'Menos ' + que }), o, bot('+', () => pon(1), { 'aria-label': 'Más ' + que })); };
  const linea = (txt, ...x) => h('div', { className: 'linea' }, h('span', { textContent: txt }), ...x);

  let caso = nuevoCaso('cruce'), sel = 0, t = 0, an = null, fig = null, reloj = 0, dibujando = false, trazo = null, coge = null, anda = 0, abiertos = new Set(), enLista = false;
  let anM = null, ver = 0, borr = null;      // anM: la versión «Mal» ya calculada; ver: cuál se mira en el croquis (0 bien, 1 mal); borr: la pregunta a medio escribir
  const viva = () => (ver && anM ? anM : an), sinM = () => { if (!caso.mal) ver = 0; };
  const el = h('div', { className: 'propios' }), dibujo = h('div'), orden = h('div', { className: 'orden' }), izq = h('div', { className: 'izq' }), der = h('div', { className: 'der' }), cab = h('div', { className: 'cab' }), mis = h('div', { className: 'mis', hidden: true });
  const bAnda = bot('▶', () => (anda ? parar() : andar()), { 'aria-label': 'Ver cómo se mueven' }), tira = h('div', { className: 'tira', tabIndex: 0, role: 'slider', 'aria-label': 'Momento', 'aria-valuemin': '0' }), cursor = h('i'), ordenes = h('div', { className: 'ordenes' });
  const dice = h('div', { className: 'dice', 'aria-live': 'polite' }), nota = h('div', { className: 'nota', hidden: true });
  const via = () => caso.tipo === 'carretera', V = () => (sel < 100 ? caso.vehiculos[sel] : null), quieto = e => { e.preventDefault(); };
  const di = (txt, ...x) => { nota.hidden = !txt; nota.replaceChildren(...(txt ? [h('span', { textContent: txt }), ...x] : [])); };
  const recuerda = () => { try { almacen()?.setItem(CLAVE_ULTIMO, JSON.stringify(caso)); } catch (e) { /* sin sitio: no pasa nada */ } };

  // ---- botones de abajo ----
  const bProbar = bot('Ver en 3D', () => { const r = valida(caso); if (!r.ok) return; parar(); recuerda(); alProbar && alProbar(aEscena(r.caso), r.caso, caso.mal ? ver : 0); }, { className: 'on' });
  const bPasa = bot('Compartir', comparte), elVer = h('div', { className: 'fil ver', hidden: true });
  const bGuardar = bot('Guardar', () => {
    const r = guarda(caso); if (!r.ok) return di(r.error); caso = r.caso; alGuardar && alGuardar(aEscena(caso), caso); pintaCab();
    const nombre = h('input', { type: 'text', value: tituloDe(caso), maxLength: 60, 'aria-label': 'Nombre del caso', onchange: () => { caso.nombre = limpiaNombre(nombre.value); nombre.value = tituloDe(caso); const q = guarda(caso); if (q.ok) { caso = q.caso; alGuardar && alGuardar(aEscena(caso), caso); } else di(q.error); } });
    nombre.addEventListener('keydown', e => { if (e.key === 'Enter') nombre.blur(); }); di(borr && !caso.pregunta && (borr.p || borr.op.some(o => o)) ? 'Guardado, pero sin la pregunta: está a medias. Nombre:' : 'Guardado. Nombre:', nombre);
  });
  // Compartir: el caso va dentro del enlace. El QR, solo si cabe en uno que un móvil lea bien.
  async function comparte() {
    let u; try { u = await enlaceDe(caso, EN_CASA() ? WEB_CREADOR : location.href.split(/[?#]/)[0]); } catch (e) { return di('No se ha podido hacer el enlace.'); }
    if (u.length > MAX_ENLACE) return di('El caso es demasiado largo para un enlace: usa «Archivo», en «Mis casos».');
    const c = h('canvas', { width: 10, height: 10, hidden: true }), t = h('input', { type: 'text', readOnly: true, value: u, 'aria-label': 'Enlace del caso', onfocus: () => t.select() }), b = bot('Copiar el enlace', async () => { try { await navigator.clipboard.writeText(u); b.textContent = 'Copiado'; } catch (e) { t.focus(); t.select(); b.textContent = 'Cópialo a mano'; } });
    di(' ', h('div', { className: 'enlace' }, c, h('div', {}, h('b', { textContent: 'Quien lo abra podrá ver el caso y guardarlo.' }), b, t, h('small', { textContent: u.length > MAX_QR ? 'Es largo para un QR: manda el enlace.' : 'No pongas nombres ni datos de alumnos.' })))); nota.scrollIntoView({ block: 'nearest' });
    if (u.length <= MAX_QR) try { await pintaQR(c, u); c.hidden = false; } catch (e) { /* sin conexión: queda el enlace */ }
  }
  const cierra = () => { parar(); if (alCerrar) alCerrar(); else contenedor.hidden = true; };

  // ---- cabecera: dónde pasa ----
  function pintaCab() {
    const sitio = caso.tipo === 'cruce' || via() ? caso.tipo : 'glorieta', n = lista().length;
    cab.replaceChildren(h('b', { textContent: enLista ? 'Mis casos' : 'Tu caso' }), ...(enLista ? [] : [elige([['cruce', 'Cruce'], ['glorieta', 'Glorieta'], ['carretera', 'Carretera']], sitio, v => { if (v !== sitio) ponSitio(v === 'glorieta' ? 'glorieta1' : v); })]),
      h('span', { className: 'hueco' }), bot(enLista ? 'Volver' : n ? `Mis casos (${n})` : 'Mis casos', () => verLista(!enLista)), bot('✕', cierra, { 'aria-label': 'Cerrar', style: 'width:44px;padding:0' }));
  }
  // Si los recorridos siguen siendo los de fábrica, toma los del sitio nuevo (que ya se encuentran), sin perder qué vehículo es, hacia dónde gira, su color y si cede.
  function ponSitio(v) {
    const lisos = L => JSON.stringify(L.map(d => ({ ...d, tipo: 0, color: 0, cede: 0, vel: 0, hace: 0, sale: 0 }))), F = t => caso.vehiculos.map((_, i) => nuevoVehiculo(i, t));
    if (lisos(caso.vehiculos) === lisos(F(caso.tipo))) { caso.vehiculos = F(v).map((n, i) => { const d = caso.vehiculos[i], x = { ...n, tipo: d.tipo, color: d.color, cede: d.cede }; if (v !== 'carretera' && !via()) x.sale = (x.entra + bocas(d)) % 4; if (v === 'carretera') x.vel = Math.min(i === 1 ? 60 : 90, velMaxVia(d.tipo, 'doble')); return x; }); caso.forma = nuevoCaso(v).forma; }
    caso.tipo = v; cambia();
  }
  // Al cambiar de sitio, lo que ya no existe pasa a lo más parecido; los recorridos dibujados y las órdenes solo valen donde se pusieron.
  let sitioAntes = '';
  function ajusta() {
    if (caso.piezas) { const vale = piezasDe(caso.tipo, caso.forma), V_ = via(); caso.piezas = caso.piezas.filter(z => vale.includes(z.que) && (z.sitio != null) === V_ && !(caso.forma === 'T' && z.brazo === 1)); if (!caso.piezas.length) delete caso.piezas; }
    if (caso.mal && (caso.mal.i >= caso.vehiculos.length || !Object.hasOwn(ERRORES, caso.mal.error))) delete caso.mal; caso.peatones = caso.peatones.filter(p => (p.hace != null) === via()); sinM();
    if (via() && caso.forma !== 'doble') for (const p of caso.peatones) if (p.hace === 'cruza') p.hace = 'cara';
    const sitio = caso.tipo + caso.forma; if (sitioAntes && sitio !== sitioAntes) for (const d of caso.vehiculos) { delete d.traza; delete d.ordenes; }
    if (via()) {
      if (!Object.hasOwn(VIAS_CASO, caso.forma)) caso.forma = 'doble'; caso.senal = '';
      caso.vehiculos = caso.vehiculos.map((d, i) => (d.sentido ? d : { ...nuevoVehiculo(i, 'carretera'), tipo: d.tipo, color: d.color }));
      for (const d of caso.vehiculos) {
        if (caso.forma !== 'doble' && LENTOS.includes(d.tipo)) d.tipo = 'turismo';
        if (d.carril === 'acel' && caso.forma !== 'acel' || d.carril === 'izq' && caso.forma === 'doble') d.carril = 'der';
        if (d.carril === 'acel') { d.sentido = 1; d.hace = 'incorpora'; } else if (d.hace === 'incorpora') d.hace = 'sigue';
        d.vel = Math.min(d.vel, velMaxVia(d.tipo, caso.forma)); acota(d, velMaxVia(d.tipo, caso.forma));
      }
    } else {
      caso.vehiculos = caso.vehiculos.map((d, i) => (d.sentido ? { ...nuevoVehiculo(i, caso.tipo), tipo: d.tipo, color: d.color } : d));
      if (caso.tipo !== 'cruce') { caso.forma = 'cruz'; caso.senal = ''; } else if (caso.forma !== 'T') caso.forma = 'cruz';
      if (caso.tipo !== 'cruce') caso.peatones = []; else if (caso.forma === 'T') for (const p of caso.peatones) if (p.cruza === 1) p.cruza = 3;
      for (const d of caso.vehiculos) {
        if (caso.forma === 'T') { if (d.entra === 1) d.entra = 3; if (d.sale === 1) d.sale = 0; }
        if (caso.tipo === 'cruce' && d.sale === d.entra) d.sale = [2, 3, 0, 1][d.entra];
        if (caso.forma === 'T' && d.sale === 1) d.sale = 0;
        if (caso.tipo !== 'glorieta2') d.carril = 'ext';
        d.vel = Math.min(d.vel, velMax(d.tipo)); acota(d, velMax(d.tipo));
      }
    }
    sitioAntes = caso.tipo + caso.forma; if (sel >= 200 ? sel - 200 >= (caso.piezas || []).length : sel >= 100 ? sel - 100 >= caso.peatones.length : sel >= caso.vehiculos.length) sel = 0;
  }
  const acota = (d, vM) => { if (d.ordenes) for (const o of d.ordenes) if (o.vel) o.vel = Math.min(o.vel, vM); };
  const cambia = () => { di(''); ajusta(); pinta(); };

  // ---- croquis: arrastrar y dibujar ----
  const punto = e => { const m = dibujo.firstChild.getScreenCTM(); if (!m) return null; const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse()); return [p.x, p.y]; };
  const dedo = (x, y) => s_('circle', { cx: f2(x), cy: f2(y), r: via() ? 9 : 1.9, fill: '#fff', opacity: 0.45, 'pointer-events': 'none' });
  dibujo.addEventListener('click', () => {});      // con el dedo, el navegador «corrige» el toque hacia lo pulsable más cercano: sin esto se lo daba a la tira de tiempo
  dibujo.addEventListener('pointerdown', e => {
    const svg = dibujo.firstChild, p = svg && punto(e); if (!p || coge || trazo) return; parar();
    if (dibujando) { trazo = { p: [p], id: e.pointerId, l: s_('path', { fill: 'none', stroke: '#fff', 'stroke-width': via() ? 4 : 1, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }) }; svg.append(trazo.l); izq.classList.add('trazando'); }
    else {
      let m = null; for (const a of svg.asas) { const d = hyp(a.x - p[0], a.y - p[1]) - (a.i === sel ? svg.alcance * 0.15 : 0); if (d < svg.alcance && (!m || d < m.d)) m = { ...a, d }; } if (!m) return;
      coge = { i: m.i, que: m.que, id: e.pointerId, m0: p, ha: false }; if (sel !== m.i) { sel = m.i; pintaPanel(); }      // (el panel no contiene lo que se está tocando)
    }
    try { dibujo.setPointerCapture(e.pointerId); } catch (x) { /* puntero ya suelto */ } quieto(e);
  });
  dibujo.addEventListener('pointermove', e => {
    if (trazo && e.pointerId === trazo.id) { for (const q of (e.getCoalescedEvents && e.getCoalescedEvents().length ? e.getCoalescedEvents() : [e])) { const p = punto(q); if (p) trazo.p.push(p); } trazo.l.setAttribute('d', 'M' + trazo.p.map(p => f2(p[0]) + ' ' + f2(p[1])).join('L')); return; }
    if (!coge || e.pointerId !== coge.id) return; const p = punto(e); if (!p) return;
    if (!coge.ha && hyp(p[0] - coge.m0[0], p[1] - coge.m0[1]) < (via() ? 5 : 1.2)) return; coge.ha = true;
    if (V() && V().traza && !via()) { di('Tiene un recorrido dibujado: para cambiarlo, dibújalo otra vez o quita el dibujo.'); return; }
    if (mueve(caso, coge.i, coge.que, p[0], p[1])) mira(); else pintaCroquis(); dibujo.firstChild.append(dedo(p[0], p[1]));
  });
  for (const n of ['pointerup', 'pointercancel']) dibujo.addEventListener(n, e => {
    if (trazo && e.pointerId === trazo.id) { const P = trazo.p; trazo = null; izq.classList.remove('trazando'); if (n === 'pointercancel') return pintaCroquis(); const mal = dibuja(caso, sel, P); if (mal) { pintaCroquis(); return di(mal); } ponDibujo(false); abiertos.delete('mas'); cambia(); return; }
    if (coge && e.pointerId === coge.id) { const ha = coge.ha; coge = null; if (ha) { ajusta(); pinta(); } else pintaCroquis(); }
  });
  function ponDibujo(si) {
    dibujando = si; izq.classList.toggle('dibujando', si); if (!si) return; parar(); di('');
    orden.textContent = via() ? `Dibuja por qué carril va ${letra(sel)}, de un lado al otro.` : `Dibuja el camino de ${letra(sel)} sin levantar el dedo. Si vuelves hacia atrás sobre tus pasos, dará marcha atrás.`;
    dibujo.scrollIntoView({ block: 'nearest' });
  }
  function pintaCroquis() { const svg = croquis(caso, sel); if (viva() && viva().sim && fig) { svg.append(fig.g); } dibujo.replaceChildren(svg); }

  // ---- línea de tiempo ----
  const dur = () => (viva() && viva().sim ? viva().sim.dur : 1), simV = () => { const q = viva(); return q && q.sim; };
  function ponT(x) {
    t = Math.max(0, Math.min(dur(), x)); if (fig) fig.pon(t); cursor.style.left = t / dur() * 100 + '%'; cursor.className = t > dur() * 0.7 ? 'fin' : ''; const a = simV() && sel < 100 && simV().actores[sel];
    const v = a ? Math.round(Math.abs(estado(simV(), a, t).v) * 3.6) : null; cursor.setAttribute('data-t', `${coma(t)} s${v == null ? '' : ` · ${letra(sel)} ${v} km/h`}`); tira.setAttribute('aria-valuenow', coma(t)); tira.setAttribute('aria-valuetext', cursor.getAttribute('data-t'));
  }
  function parar() { if (anda) cancelAnimationFrame(anda); anda = 0; bAnda.textContent = '▶'; }
  function andar() { if (!simV()) return; if (t >= dur() - 0.1) ponT(0); bAnda.textContent = '❚❚'; let t0 = performance.now(); const f = n => { ponT(t + Math.min(0.1, (n - t0) / 1000) * 1.5); t0 = n; if (t >= dur() || !el.isConnected || contenedor.hidden) return parar(); anda = requestAnimationFrame(f); }; anda = requestAnimationFrame(f); }
  let lleva = false; const aqui = e => { const r = tira.getBoundingClientRect(); ponT((e.clientX - r.left) / r.width * dur()); };
  tira.addEventListener('pointerdown', e => { parar(); lleva = true; tira.setPointerCapture(e.pointerId); aqui(e); }); tira.addEventListener('pointermove', e => { if (lleva) aqui(e); });
  for (const n of ['pointerup', 'pointercancel']) tira.addEventListener(n, () => { lleva = false; });
  tira.addEventListener('keydown', e => { const q = { ArrowRight: 0.25, ArrowLeft: -0.25, Home: -999, End: 999 }[e.key]; if (q) { parar(); ponT(t + q); quieto(e); } });
  const base = a => (via() ? 0 : a.ru.sRef ?? a.ru.sCeda), donde = (a, k) => (via() ? pos(a.ru, a.S[k])[0] : a.S[k] - base(a));
  const cuando = (a, o) => { const n = simV().nT, sg = via() ? V().sentido : 1; for (let k = 0; k < n; k++) if ((donde(a, k) - o.en) * sg >= -0.6) return k * DT_; return Infinity; };
  function pintaTira() {
    const a = simV() && sel < 100 && simV().actores[sel], D = dur(), H = []; tira.setAttribute('aria-valuemax', coma(D));
    if (a && sel < 100) {
      let m = 30, d = 'M0 40'; for (let k = 0; k <= D / DT_; k += 4) m = Math.max(m, Math.abs(a.V[k]) * 3.6); for (let k = 0; k <= D / DT_; k += 2) d += `L${f2(k * DT_ / D * 100)} ${f2(40 - Math.abs(a.V[k]) * 3.6 / m * 30)}`;
      H.push(s_('svg', { viewBox: '0 0 100 40', preserveAspectRatio: 'none' }, s_('path', { d: d + 'L100 40Z', fill: V().color, opacity: 0.55 })));
      for (const o of V().ordenes || []) { const x = cuando(a, o); if (x <= D) H.push(h('em', { textContent: o.para ? `para ${coma(o.para)} s` : `a ${o.vel}`, style: `left:${Math.min(92, Math.max(8, x / D * 100))}%` })); }
    }
    const gV = viva() && viva().golpe; if (gV) H.push(h('em', { className: 'golpe', textContent: 'golpe', style: `left:${Math.min(92, gV.t / D * 100)}%` })); if (caso.pregunta && caso.pregunta.para <= D) H.push(h('em', { className: 'preg', textContent: '?', style: `left:${Math.min(96, Math.max(4, caso.pregunta.para / D * 100))}%` }));
    tira.replaceChildren(...H, cursor); ponT(Math.min(t, D)); pintaOrdenes();
  }
  function pintaOrdenes() {
    if (sel >= 100 || !simV()) return ordenes.replaceChildren(); const d = V(), a = simV().actores[sel], n = letra(sel), O = d.ordenes || [], vM = via() ? velMaxVia(d.tipo, caso.forma) : velMax(d.tipo);
    const pon = o => { const k = Math.min(a.S.length - 1, Math.round(t / DT_)), en = Math.round(donde(a, k) * 2) / 2; d.ordenes = [...O.filter(q => Math.abs(q.en - en) > 0.4 || !!q.para !== !!o.para), { en: Math.max(-300, Math.min(300, en)), ...o }]; di(''); mira(); };
    const v = Math.round(Math.abs(estado(simV(), a, t).v) * 3.6), lleno = O.length >= MAX_ORDENES;
    const L = O.map((o, i) => ({ o, i, x: cuando(a, o) })).sort((p, q) => p.x - q.x).map(({ o, i, x }) => h('div', { className: 'linea' }, bot(x < 99 ? `En el segundo ${coma(x)}` : 'No llega ahí', () => { if (x < 99) { parar(); ponT(x); } }, { style: 'flex:1;min-width:0;text-align:left' }),
      o.para ? paso(o.para, 1, MAX_PARADA, 1, z => `para ${coma(z)} s`, z => { o.para = z; mira(); }, 'segundos') : paso(o.vel, 5, vM, 5, z => `va a ${z}`, z => { o.vel = z; mira(); }, 'velocidad'), bot('✕', () => { d.ordenes = O.filter((_, k) => k !== i); if (!d.ordenes.length) delete d.ordenes; mira(); }, { 'aria-label': 'Quitar', style: 'width:44px;padding:0' })));
    ordenes.replaceChildren(h('div', { className: 'fil' }, bot(`${n} frena aquí`, () => pon({ vel: Math.max(5, Math.min(vM, Math.round((estado(simV(), a, t).v * 3.6) / 2 / 5) * 5 || 20)) }), { disabled: lleno }), bot(`${n} para aquí`, () => pon({ para: 3 }), { disabled: lleno }), bot(`${n} corre más`, () => pon({ vel: Math.min(vM, Math.max(20, Math.round((v + 15) / 5) * 5)) }), { disabled: lleno })), ...L);
  }

  // ---- quién va y qué hace ----
  const plega = (id, titulo, ...x) => { const e = h('details', { className: 'plega' }, h('summary', { textContent: titulo }), h('div', { className: 'dentro' }, ...x)); e.open = abiertos.has(id); e.addEventListener('toggle', () => { if (e.open) abiertos.add(id); else abiertos.delete(id); }); return e; };
  function pintaPanel() {
    const cr = caso.tipo === 'cruce', T = cr && caso.forma === 'T', brazos = [3, 0, 1, 2].filter(q => !(T && q === 1)), X = [];
    const ficha_ = (i, l, tipo, c) => { const b = bot([h('span', { className: 'l', textContent: l }), silueta(tipo)], () => { sel = i; di(''); ponDibujo(false); pintaPanel(); pintaCroquis(); pintaTira(); }, { className: i === sel ? 'on' : '', 'aria-label': l, 'aria-pressed': String(i === sel) }); b.style.setProperty('--c', c); return b; };
    X.push(h('div', { className: 'quien' }, ...caso.vehiculos.map((d, i) => ficha_(i, letra(i), d.tipo, d.color)), ...caso.peatones.map((p, i) => ficha_(100 + i, 'P' + (i + 1), 'peaton', '#7d57c2')),
      ...(caso.piezas || []).map((z, i) => bot(z.que === 'senal' ? [miniSenal(z.cod, z.cifra, 22)] : z.que === 'averiado' ? 'Averiado' : z.que === 'furgo' ? 'Furgoneta' : PIEZAS_CASO[z.que], () => { sel = 200 + i; di(''); ponDibujo(false); pintaPanel(); pintaCroquis(); pintaTira(); }, { className: sel === 200 + i ? 'on' : '', 'aria-pressed': String(sel === 200 + i), 'aria-label': PIEZAS_CASO[z.que] })),
      ...(caso.vehiculos.length < MAX_VEHICULOS ? [bot('+ Vehículo', masVehiculo)] : []), ...(via() && caso.peatones.length < MAX_PEATONES ? [bot('+ Peatón', () => { caso.peatones.push(nuevoPeatonVia(caso.forma, [20, 60, -20, 100][caso.peatones.length])); sel = 99 + caso.peatones.length; cambia(); })] : []), ...(cr && caso.peatones.length < MAX_PEATONES ? [bot('+ Peatón', () => { const p = nuevoPeaton(brazos.find(q => !caso.peatones.some(z => z.cruza === q)) ?? 3); caso.peatones.push(p); sel = 99 + caso.peatones.length; cambia(); })] : [])));
    const C = h('div', { className: 'carta' }), pon = f => v => { f(v); cambia(); };
    if (sel >= 200) pintaPieza(C, caso.piezas[sel - 200], brazos, pon);
    else if (sel >= 100 && via()) {
      const p = caso.peatones[sel - 100]; C.style.setProperty('--c', '#7d57c2');
      C.append(h('h4', { textContent: 'Quién es' }), elige(Object.entries(PIES_CASO), p.quien || 'peaton', pon(v => { p.quien = v; })), h('h4', { textContent: 'Qué hace' }), ...(caso.forma === 'doble' ? [elige([['cruza', 'Cruza la carretera']], p.hace, pon(v => { p.hace = v; }))] : []), h('h4', { textContent: 'O anda por el arcén' }), elige([['cara', 'De cara a los coches'], ['espalda', 'De espaldas']], p.hace, pon(v => { p.hace = v; })),
        linea('Sale después de', paso(p.retraso, 0, MAX_RETRASO, 1, z => coma(z) + ' s', v => { p.retraso = v; mira(); }, 'espera')), h('p', { className: 'guia', textContent: 'Arrástralo en el dibujo para llevarlo a otro sitio o al otro lado.' }), bot('Quitar este peatón', () => { caso.peatones.splice(sel - 100, 1); sel = 0; cambia(); }));
    } else if (sel >= 100) {
      const p = caso.peatones[sel - 100]; C.style.setProperty('--c', '#7d57c2');
      C.append(h('h4', { textContent: 'Quién cruza' }), elige(Object.entries(PIES_CASO), p.quien || 'peaton', pon(v => { p.quien = v; })), h('h4', { textContent: 'Qué calle cruza (o arrastra su marca)' }), elige(brazos.map(q => [q, `${FLECHA[q]} ${LADOS[q]}`]), p.cruza, pon(v => { p.cruza = v; })), h('h4', { textContent: 'De qué acera sale' }), elige([['der', 'De una'], ['izq', 'De la otra']], p.lado, pon(v => { p.lado = v; })),
        linea('Sale después de', paso(p.retraso, 0, MAX_RETRASO, 1, z => coma(z) + ' s', v => { p.retraso = v; mira(); }, 'espera')), bot('Quitar este peatón', () => { caso.peatones.splice(sel - 100, 1); sel = 0; cambia(); }));
    } else {
      const d = V(), i = sel, vM = via() ? velMaxVia(d.tipo, caso.forma) : velMax(d.tipo); C.style.setProperty('--c', d.color);
      C.append(h('h4', { textContent: `${i ? letra(i) : 'A (tú)'} es` }), h('div', { className: 'tipos' }, ...VEH_CASO.filter(q => !via() || caso.forma === 'doble' || !LENTOS.includes(q)).map(q => bot([silueta(q), CORTO[q]], () => { d.tipo = q; cambia(); }, { className: q === d.tipo ? 'on' : '', 'aria-label': CORTO[q], 'aria-pressed': String(q === d.tipo) }))));
      const suelta = f => v => { delete d.traza; delete d.ordenes; f(v); cambia(); };
      C.append(h('h4', { textContent: d.traza ? 'Sigue tu dibujo. Si eliges otra cosa, se quita.' : 'Qué hace' }));
      if (via()) C.append(d.carril === 'acel' && !d.traza ? elige([['incorpora', 'Se incorpora']], d.hace, () => {}) : elige([['sigue', 'Sigue recto'], ['adelanta', 'Adelanta al de delante']], d.traza ? '' : d.hace, suelta(v => { d.hace = v; })),
        elige([[1, 'Hacia la derecha →'], [-1, '← Hacia la izquierda']], d.sentido, suelta(v => { if (v !== d.sentido) { d.sentido = v; d.sitio = -d.sitio; } if (d.carril === 'acel') { d.carril = 'der'; d.hace = 'sigue'; } })));
      else if (cr) C.append(elige([[1, '↰ Izquierda', 3], [2, '↑ Recto', 2], [3, '↱ Derecha', 1]].map(([k, tx, b]) => [(d.entra + b) % 4, tx]).filter(([q]) => brazos.includes(q)), d.traza ? -1 : d.sale, suelta(v => { d.sale = v; })));
      else C.append(elige([1, 2, 3, 4].map(b => [(d.entra + b) % 4, b === 4 ? 'Vuelta' : `${b}.ª salida`]), d.traza ? -1 : d.sale, suelta(v => { d.sale = v; })));
      C.append(elige(via() ? [[true, 'Espera a tener sitio'], [false, 'No espera']] : [[true, 'Cede si le toca'], [false, 'No cede']], d.cede, pon(v => { d.cede = v; })));
      C.append(h('div', { className: 'fil' }, bot(d.traza ? 'Dibujar otra vez' : 'Dibujar su recorrido', () => ponDibujo(!dibujando)), ...(d.traza ? [bot('Quitar el dibujo', () => { delete d.traza; delete d.ordenes; cambia(); })] : [])));
      const color = h('input', { type: 'color', value: d.color, 'aria-label': 'Color', onchange: () => { d.color = color.value.toLowerCase(); cambia(); } });
      const quiza = []; if (!via() && !d.traza) quiza.push(h('h4', { textContent: 'Entra por (o arrastra su letra en el dibujo)' }), elige(brazos.map(q => [q, `${FLECHA[q]} ${LADOS[q]}`]), d.entra, pon(v => { const b = bocas(d); d.entra = v; d.sale = (v + b) % 4; })));
      if (caso.tipo === 'glorieta2' && !d.traza) quiza.push(h('h4', { textContent: 'Por qué carril va' }), elige([['ext', 'Exterior'], ['int', 'Interior']], d.carril, pon(v => { d.carril = v; })));
      if (via() && caso.forma !== 'doble' && !d.traza) quiza.push(h('h4', { textContent: 'En qué carril está' }), elige([['der', 'Derecho'], ['izq', 'Izquierdo'], ...(caso.forma === 'acel' ? [['acel', 'De entrada']] : [])], d.carril, pon(v => { d.carril = v; })));
      C.append(plega('mas', `Más de ${letra(i)}: por dónde entra, velocidad, color…`.replace(via() ? 'por dónde entra, ' : '\0', ''), ...quiza,
        linea(d.traza || !via() ? 'Sale después de' : 'Sale después de', paso(d.retraso, 0, MAX_RETRASO, 1, z => coma(z) + ' s', v => { d.retraso = v; mira(); }, 'espera')), linea('Velocidad', paso(d.vel, VEL_MIN, vM, 5, z => z + ' km/h', v => { d.vel = v; mira(); }, 'velocidad')), linea('Color', color),
        ...(caso.vehiculos.length > 1 ? [bot(`Quitar ${letra(i)}`, () => { caso.vehiculos.splice(i, 1); if (caso.mal) { if (caso.mal.i === i) delete caso.mal; else if (caso.mal.i > i) caso.mal.i--; } sel = Math.max(0, i - 1); cambia(); })] : [])));
    }
    X.push(C);
    const S = []; if (caso.tipo === 'cruce') S.push(elige([['', 'Sin señal'], ['ceda', 'Ceda'], ['stop', 'Stop'], ['semaforo', 'Semáforo']], caso.senal, pon(v => { caso.senal = v; })), elige([['cruz', 'Cuatro calles'], ['T', 'En T']], caso.forma, pon(v => { caso.forma = v; })));
    else if (via()) S.push(elige(Object.entries(VIAS_CASO), caso.forma, pon(v => { caso.forma = v; }))); else S.push(elige([['glorieta1', 'Un carril'], ['glorieta2', 'Dos carriles']], caso.tipo, ponSitio));
    S.push(h('h4', { textContent: 'El suelo (con lluvia, nieve o hielo se frena peor)', style: 'margin:4px 0 -3px;font-size:12px;font-weight:400;color:var(--suave)' }), elige(Object.entries(SUELOS_CASO), caso.suelo || '', pon(v => { if (v) caso.suelo = v; else delete caso.suelo; })));
    if (['ceda', 'stop'].includes(caso.senal)) S.push(h('p', { className: 'guia', style: 'margin:0', textContent: T ? 'La señal es para quien entra por abajo.' : 'La señal es para quien entra por arriba o por abajo.' }));
    X.push(plega('sitio', caso.tipo === 'cruce' ? `El cruce: ${T ? 'en T' : 'cuatro calles'}, ${SENALES_CASO[caso.senal].toLowerCase().replace(/ (arriba y )?abajo$/, '').replace(' arriba y', '')}` : via() ? `La vía: ${VIAS_CASO[caso.forma].toLowerCase()}` : `La glorieta: ${caso.tipo === 'glorieta1' ? 'un carril' : 'dos carriles'}`, ...S), pintaCosas(), pintaMal(), pintaPregunta());
    X[X.length - 4].firstChild.textContent += caso.suelo ? `, con ${SUELOS_CASO[caso.suelo].toLowerCase()}` : '';
    der.replaceChildren(...X);
  }
  // ---- lo que hay en la calle ----
  let SEN = null; const miniSenal = (cod, cifra, px = 34) => { const s = h('span', { style: `display:grid;place-items:center;min-height:${px}px;min-width:${px}px` }); (SEN ||= import('./senales.js?v=02b538803d')).then(m => { const c = m.lienzo(cod, px * 2, cifra ? { texto: String(cifra) } : {}); c.style.cssText = `height:${px}px;width:auto`; s.replaceChildren(c); }).catch(() => { SEN = null; s.textContent = cod; }); return s; };
  const ponPieza = que => { const z = nuevaPieza(que, caso); if (!z) return di('No cabe otro: solo uno en cada calle.'); caso.piezas = [...(caso.piezas || []), z]; sel = 199 + caso.piezas.length; cambia(); };
  function pintaCosas() {
    const n = (caso.piezas || []).length, L = piezasDe(caso.tipo, caso.forma);
    return plega('cosas', `En la calle: ${n ? `${n} ${n === 1 ? 'cosa' : 'cosas'}` : 'señales, obras, un coche averiado…'}`, h('div', { className: 'quien' }, ...L.map(q => bot('+ ' + PIEZAS_CASO[q], () => ponPieza(q), { disabled: n >= MAX_PIEZAS }))),
      ...(n >= MAX_PIEZAS ? [h('p', { className: 'guia', textContent: `Caben ${MAX_PIEZAS}.` })] : L.length < 3 ? [h('p', { className: 'guia', textContent: 'En la glorieta no se pueden poner coches parados ni obras: los demás no sabrían rodearlos.' })] : []));
  }
  function pintaPieza(C, z, brazos, pon) {
    C.style.setProperty('--c', '#f0b429'); C.append(h('h4', { textContent: PIEZAS_CASO[z.que] }));
    if (z.que === 'senal') {
      const G = h('div', { className: 'cosas' }, ...Object.entries(SENALES_PONER).map(([cod, t]) => bot([miniSenal(cod, cod === 'R-301' ? z.cifra || 30 : null), t], () => { z.cod = cod; if (cod === 'R-301') z.cifra ||= via() ? 60 : 30; else delete z.cifra; cambia(); }, { className: cod === z.cod ? 'on' : '', 'aria-pressed': String(cod === z.cod) })));
      if (z.cod === 'R-301') C.append(linea('Velocidad', (() => { let k = CIFRAS.indexOf(z.cifra); return paso(k, 0, CIFRAS.length - 1, 1, i => CIFRAS[i] + ' km/h', i => { z.cifra = CIFRAS[i]; mira(); }, 'velocidad'); })())); C.append(G);
      C.append(h('p', { className: 'guia', textContent: 'La señal se ve, pero los coches hacen lo que tú les digas.' }));
    }
    if (z.que === 'averiado' && via()) C.append(elige([['carril', 'En el carril'], ['arcen', 'En el arcén']], z.donde, pon(v => { z.donde = v; })));
    if (z.que === 'seto' && !via()) C.append(h('h4', { textContent: 'Tapa la vista a quien llega por aquí, hacia…' }), elige([['izq', 'Su izquierda'], ['der', 'Su derecha']], z.lado, pon(v => { z.lado = v; })));
    if (z.que === 'furgo' && !via()) C.append(h('p', { className: 'guia', style: 'margin:0', textContent: 'Tapa la vista a quien llega por la calle de su derecha.' }));
    if (!via()) C.append(h('h4', { textContent: 'En qué calle (o arrástrala en el dibujo)' }), elige(brazos.map(q => [q, `${FLECHA[q]} ${LADOS[q]}`]), z.brazo, v => { if (ESTORBA.includes(z.que) && caso.piezas.some(o => o !== z && o.brazo === v && ESTORBA.includes(o.que))) return di('En esa calle ya hay algo parado.'); z.brazo = v; cambia(); }));
    else C.append(elige([[1, 'Hacia la derecha →'], [-1, '← Hacia la izquierda']], z.sentido, pon(v => { z.sentido = v; })), h('p', { className: 'guia', style: 'margin:0', textContent: 'Arrástrala en el dibujo para llevarla a otro sitio.' }));
    C.append(bot('Quitar', () => { caso.piezas.splice(sel - 200, 1); if (!caso.piezas.length) delete caso.piezas; sel = 0; cambia(); }));
  }

  // ---- bien y mal ----
  function pintaMal() {
    const m = caso.mal, i = m ? m.i : Math.min(sel < 100 ? sel : 0, caso.vehiculos.length - 1), E = erroresDe(caso, caso.vehiculos[i]), pon = q => { caso.mal = q; ver = 1; cambia(); };
    const ajustado = (k, error) => { const r = valida({ ...caso, mal: undefined }); if (!r.ok) return; pon(afina(r.caso, { i: k, error }).mal); };
    return plega('mal', `Bien y mal: ${m ? `en «Mal», ${letra(m.i)} ${ERRORES[m.error][1]}` : 'una sola versión'}`, ...(caso.vehiculos.length > 1 ? [h('h4', { textContent: 'Quién se equivoca', style: 'margin:0;font-size:12px;font-weight:400;color:var(--suave)' }), elige(caso.vehiculos.map((_, k) => [k, letra(k)]), i, k => { if (m) ajustado(k, erroresDe(caso, caso.vehiculos[k]).includes(m.error) ? m.error : 'deprisa'); else { sel = k; pintaPanel(); pintaCroquis(); pintaTira(); } })] : []),
      elige(E.map(e => [e, ERRORES[e][0]]), m ? m.error : '', e => ajustado(i, e), 'quien'), h('div', { className: 'fil' }, bot('Que lo elija el programa', () => { const r = malaSola(caso); if (r) pon(r); else di('No encuentro un error que se note en este caso. Cambia los segundos o acerca los coches.'); }), ...(m ? [bot('Quitar la versión «Mal»', () => { delete caso.mal; ver = 0; cambia(); })] : [])),
      h('p', { className: 'guia', style: 'margin:0', textContent: m && m.mas ? `Para que se note, en «Mal» ${letra(m.i)} llega ${coma(Math.abs(m.mas))} s ${m.mas > 0 ? 'después' : 'antes'}. La calle y la gente son las mismas.` : 'La calle, la gente y los aparcados son los mismos en las dos.' }));
  }

  // ---- la pregunta ----
  const pinchaPregunta = () => { const q = { p: borr.p, op: borr.op.filter(o => o.trim()), buena: borr.op.slice(0, borr.buena).filter(o => o.trim()).length, para: borr.para ?? -1, porque: borr.porque }; if (!borr.op[borr.buena].trim()) q.buena = -1; const r = valida({ ...caso, pregunta: q }); if (r.ok) { caso.pregunta = r.caso.pregunta; return ''; } delete caso.pregunta; return borr.p || borr.op.some(o => o) ? r.errores[0] : ''; };
  function pintaPregunta() {
    borr ||= caso.pregunta ? { ...caso.pregunta, op: [...caso.pregunta.op, '', ''].slice(0, 3), porque: caso.pregunta.porque || '' } : { p: '', op: ['', '', ''], buena: 0, para: null, porque: '' };
    const dice_ = h('p', { className: 'guia', style: 'margin:0', role: 'status' }), bPreg = bot('Preguntar a la clase', () => { const r = valida(caso); if (!r.ok) return; parar(); recuerda(); alProbar(aEscena(r.caso), r.caso, 0); alPreguntar(); }, { className: 'on' }), sec = h('output', { style: 'font-weight:600' }), ticks = [];
    const ponPara = x => { borr.para = Math.round(Math.max(0, Math.min(dur(), MAX_PARA, x)) * 10) / 10; al(); pintaTira(); ponT(borr.para); }, pasoT = h('span', { className: 'paso' }, bot('−', () => ponPara((borr.para ?? t) - 0.5), { 'aria-label': 'Parar antes' }), bot('+', () => ponPara((borr.para ?? t) + 0.5), { 'aria-label': 'Parar después' }));      // para afinar sin subir a la línea de tiempo
    const titulo = () => 'Pregunta para la clase: ' + (caso.pregunta ? `«${caso.pregunta.p}»` : 'ninguna'), dentro = h('div', { className: 'dentro' }), e = plega('pregunta', titulo(), dentro);
    const al = () => { const falta = pinchaPregunta(); sec.textContent = borr.para == null ? 'Falta decir cuándo se para' : `Se para en el segundo ${coma(borr.para)}`; dice_.textContent = falta || (caso.pregunta ? (an && an.sim && caso.pregunta.para > an.sim.dur - 0.5 ? 'Ojo: el caso acaba antes de ese segundo.' : 'Lista. Guarda el caso para tenerla en la sala.') : ''); bPreg.hidden = !caso.pregunta || !alPreguntar || !alProbar; e.firstChild.textContent = titulo(); };
    const txt = (v, max, que, pon) => { const x = h('input', { type: 'text', value: v, maxLength: max, placeholder: que, 'aria-label': que, oninput: () => { pon(x.value); al(); }, onchange: () => pintaTira() }); return x; };
    dentro.append(h('div', { className: 'fil' }, bot('Que la haga el programa', () => { const q = an && an.sim && preguntaSola(an.caso, an.sim); if (!q) return di('No se me ocurre ninguna con lo que pasa aquí: escríbela tú.'); borr = { ...q, op: [...q.op, ''].slice(0, 3) }; pinchaPregunta(); pintaPanel(); pintaTira(); ponT(q.para); }), ...(borr.p || borr.op.some(o => o) ? [bot('Quitarla', () => { borr = null; delete caso.pregunta; pintaPanel(); pintaTira(); })] : [])),
      txt(borr.p, MAX_PREGUNTA, 'Escribe la pregunta', v => { borr.p = v; }), h('p', { className: 'guia', style: 'margin:0', textContent: 'Respuestas: dos o tres. Marca la buena con ✓.' }),
      ...borr.op.map((o, k) => h('div', { className: 'resp' }, ticks[k] = bot('✓', () => { borr.buena = k; al(); ticks.forEach((b, j) => { b.className = j === k ? 'on' : ''; b.setAttribute('aria-pressed', String(j === k)); }); }, { className: borr.buena === k ? 'on' : '', 'aria-pressed': String(borr.buena === k), 'aria-label': `La ${k + 1} es la buena` }), txt(o, MAX_RESPUESTA, k < 2 ? `Respuesta ${k + 1}` : 'Respuesta 3 (si quieres)', v => { borr.op[k] = v; }))),
      h('div', { className: 'linea' }, sec, pasoT, bot('Parar aquí', () => { ponPara(t); }, { title: 'En el momento que marca la línea de tiempo' })), txt(borr.porque, MAX_PORQUE, 'Por qué (si quieres; sale al final)', v => { borr.porque = v; }), dice_, bPreg);
    al(); return e;
  }
  function masVehiculo() {
    const v = nuevoVehiculo(caso.vehiculos.length, caso.tipo), libre = COLORES.find(x => !caso.vehiculos.some(d => d.color === x)), T = caso.tipo === 'cruce' && caso.forma === 'T'; if (libre) v.color = libre;
    if (!via()) { const b = [3, 0, 2, 1].filter(q => !(T && q === 1)).find(q => !caso.vehiculos.some(d => d.entra === q && !d.traza)); if (b != null) { v.entra = b; v.sale = (b + 2) % 4; v.retraso = 0; } else v.retraso = 5; }
    caso.vehiculos.push(v); sel = caso.vehiculos.length - 1; cambia();
  }

  // ---- mis casos ----
  function verLista(si) { parar(); ponDibujo(false); enLista = si; el.classList.toggle('lista', si); mis.hidden = !si; di(''); pintaCab(); if (si) pintaLista(); else pintaCroquis(); }
  const abre = (c, txt = '') => { caso = c; sel = 0; t = 0; ver = 0; borr = null; sitioAntes = ''; abiertos.clear(); if (enLista) verLista(false); ajusta(); pinta(); di(txt); };
  function pintaLista() {
    const L = lista(); let ultimo = null; try { const r = valida(JSON.parse(almacen()?.getItem(CLAVE_ULTIMO) || 'null')); if (r.ok && !L.some(x => x.id === r.caso.id)) ultimo = r.caso; } catch (e) { /* nada que recuperar */ }
    const archivo = h('input', { type: 'file', accept: '.json,application/json', hidden: true, onchange: async () => { const f = archivo.files[0]; if (!f) return; let r; try { r = f.size > MAX_TEXTO * MAX_CASOS ? importa(' '.repeat(MAX_TEXTO + 1)) : importaArchivo(await f.text()); } catch (e) { r = { ok: false, casos: [], errores: ['No se ha podido leer el archivo.'] }; }
      let n = 0, error = r.errores.join(' '); for (const c of r.casos) { const q = guarda(c); if (q.ok) { n++; alGuardar && alGuardar(aEscena(q.caso), q.caso); } else error = q.error; }
      if (n === 1 && !error) { abre(r.casos[0], 'Caso traído y guardado.'); return; } pintaCab(); pintaLista(); di(`${n ? `${n} casos traídos. ` : ''}${error}`); } });
    const fila = x => {
      const bB = bot('Borrar', () => { if (bB.textContent === 'Borrar') { bB.textContent = '¿Seguro?'; bB.className = 'on'; setTimeout(() => { bB.textContent = 'Borrar'; bB.className = ''; }, 3500); return; } if (!borra(x.id)) return di('No se ha podido borrar.'); if (caso.id === x.id) { caso = nuevoCaso('cruce'); borr = null; sel = 0; t = 0; sitioAntes = ''; ajusta(); pinta(); } alBorrar && alBorrar(x.id); pintaCab(); pintaLista(); di(`Borrado: ${tituloDe(x)}.`); });
      return h('div', { className: 'linea' }, bot(tituloDe(x), () => abre(x)), bot('Copiar', () => { const q = guarda(duplica(x)); if (!q.ok) return di(q.error); alGuardar && alGuardar(aEscena(q.caso), q.caso); pintaCab(); pintaLista(); di(`Copia hecha: ${tituloDe(q.caso)}.`); }), bot('Archivo', () => baja(`caso-${tituloDe(x)}`, exporta(x)), { 'aria-label': 'Guardar en un archivo' }), bB);
    };
    mis.replaceChildren(h('div', { className: 'cab' }, bot('+ Caso nuevo', () => abre(nuevoCaso('cruce')), { className: 'on' }), ...(alCopiar && puesta && puesta() ? [bot('Copiar la escena puesta', () => { di('Mirando si se puede…'); alCopiar(porque => di(porque)); }, { title: puesta() })] : []), bot('Traer de un archivo', () => archivo.click()), ...(L.length > 1 ? [bot('Todos a un archivo', () => baja('mis-casos', exportaTodos()))] : []), archivo),
      ...(ultimo ? [h('h4', { textContent: 'Lo último que viste sin guardar' }), h('div', { className: 'linea' }, bot(tituloDe(ultimo), () => abre(ultimo)))] : []), ...(L.length ? [h('h4', { textContent: 'Guardados en este aparato' }), ...L.map(fila)] : []),
      h('h4', { textContent: 'Ejemplos para empezar' }), ...EJEMPLOS.map(x => h('div', { className: 'linea' }, bot(x.nombre, () => abre(x.caso())))));
  }
  function baja(nombre, texto) {
    const a = h('a', { href: URL.createObjectURL(new Blob([texto], { type: 'application/json' })), download: nombre.normalize('NFD').replace(/[^\w -]/g, '').trim().replace(/\s+/g, '-').slice(0, 60).toLowerCase() + '.json' }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); di('Archivo guardado en las descargas de este aparato.');
  }

  // ---- pintar ----
  // El croquis, al momento; lo que va a pasar, un poco después (hay que pasar el caso por el motor).
  function mira() { parar(); fig = null; an = null; anM = null; pintaCroquis(); clearTimeout(reloj); reloj = setTimeout(piensa, coge ? 60 : 30); }
  function piensa() {
    an = analiza(caso); anM = an.sim ? analizaMal(an) : null; sinM(); const mal = !an.sim; fig = mal ? null : figuras(an.caso, viva().sim);
    elVer.hidden = !anM; elVer.replaceChildren(...(anM ? [['Bien', 0], ['Mal', 1]].map(([x, k]) => bot(x, () => { if (ver === k) return; ver = k; parar(); piensa(); }, { className: ver === k ? 'on ' + (k ? 'mal' : 'bien') : '', 'aria-pressed': String(ver === k) })) : [])); if (!trazo) pintaCroquis();
    const M = ver && anM; dice.className = 'dice ' + (M ? M.tono : an.tono); const mas = mal ? [] : an.avisos.filter(a => a.tipo === 'aviso' && a.txt !== an.cab);
    dice.replaceChildren(h('b', { textContent: mal ? an.frase : M ? M.cab : (anM ? 'Bien: ' : '') + (an.cab || 'Solo va uno.') }), h('span', { className: 'sr', textContent: SIN_REVISAR }), ...(mal || !an.frase || M ? [] : [h('p', { textContent: an.frase })]), ...(!M && anM ? [h('p', { textContent: `Mal: ${anM.cab}` })] : []), ...(anM && an.golpe ? [h('p', { className: 'aviso', textContent: 'Ojo: en «Bien» también chocan.' })] : []), ...mas.map(a => h('p', { className: 'aviso', textContent: a.txt })));
    for (const b of [bProbar, bGuardar, bPasa]) b.disabled = mal; bAnda.disabled = mal; pintaTira();
  }
  function pinta() { pintaCab(); pintaPanel(); mira(); }
  izq.append(dibujo, orden, h('div', { className: 'reloj' }, bAnda, tira), elVer, h('p', { className: 'guia', textContent: 'Arrastra una letra o la punta de una flecha para cambiar el camino.' }));
  el.append(cab, izq, der, ordenes, mis, h('div', { className: 'pie' }, nota, dice, h('div', { className: 'bots' }, bPasa, bGuardar, bProbar)));
  el.addEventListener('keydown', e => { if (e.key !== 'Escape') e.stopPropagation(); });      // escribir aquí no mueve la escena
  contenedor.classList.add('propiosCaja'); contenedor.replaceChildren(el); ajusta(); pinta();
  return { el, abre(c, txt = '') { const r = valida(c); if (r.ok) abre(r.caso, txt); return r.ok; }, refresca: pinta, caso: () => structuredClone(caso) };
}

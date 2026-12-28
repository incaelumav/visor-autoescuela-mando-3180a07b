// permisos.js — la misma escena, con el vehículo de cada permiso. Sin three.js: sirve igual en el navegador y en Node.
//
// PERMISOS: los siete que se pueden elegir. Con «B», o sin elegir nada, no se toca nada: la escena sale tal cual está escrita.
//   lin    lo que deja llevar, en una línea; de: de qué texto sale (Reglamento General de Conductores, art. 4.2; BOE-A-2009-9481, texto consolidado)
//   vel    límite propio del vehículo en autopista o autovía y en carretera convencional, km/h (Reglamento General de Circulación, art. 48.1). En poblado
//          (art. 50) no hay límite por clase de vehículo, salvo el tope del ciclomotor (48.1.e).
//   din    ac: m/s² acelerando; fr: qué parte de la frenada del coche alcanza (1 = la misma). ORIENTATIVO: no sale de ninguna norma.
// viste(esc, i, permiso) → la versión i de la escena con «tú» (esc.yo) en ese vehículo, o la original si no toca cambiarla.
// vale(esc, permiso)     → { si, por, propia }: si se ofrece con ese permiso y, si no, por qué, en una frase. Lo decide tabla_permisos.mjs simulando
//                          (permisos_tabla.js); los textos se han repasado a mano (permisos_textos.js).
// Una escena nueva que aún no esté en la tabla se queda con su vehículo de siempre. PENDIENTE DE REVISAR POR UN PROFESOR DE AUTOESCUELA.
import { TABLA } from './permisos_tabla.js?v=d799836d9d';
import { cambiaPalabras } from './permisos_textos.js?v=d799836d9d';

export const PERMISOS = [
  { id: 'AM', nombre: 'Ciclomotor', corto: 'AM', un: 'un ciclomotor', tipo: 'ciclomotor', vel: { auto: 0, conv: 45 }, din: { ac: 1.2, fr: 0.8 },
    lin: 'Ciclomotores de dos o tres ruedas y cuatriciclos ligeros. Desde los 15 años. Como mucho, a 45 km/h; ni autopistas ni autovías.' },
  { id: 'A', nombre: 'Moto', corto: 'A', un: 'una moto', tipo: 'moto', vel: { auto: 120, conv: 90 }, din: { ac: 3, fr: 1 },
    lin: 'Motos y triciclos de motor. Desde los 20 años y con dos años de A2.' },
  { id: 'B', nombre: 'Coche', corto: 'B', un: 'un coche', tipo: null, vel: { auto: 120, conv: 90 }, din: null,
    lin: 'Coches y furgonetas de hasta 3.500 kg y ocho pasajeros. Desde los 18 años.' },
  { id: 'BR', nombre: 'Coche con remolque', corto: 'B + rem.', un: 'un coche con remolque', tipo: 'turismo_remolque', vel: { auto: 90, conv: 80 }, din: { ac: 1.6, fr: 0.88 },
    lin: 'Con el B, remolque de hasta 750 kg; si pesa más, el conjunto, hasta 4.250 kg (pasando de 3.500, con otra prueba o un curso). Por encima, B + E.' },
  { id: 'C', nombre: 'Camión rígido', corto: 'C', un: 'un camión', tipo: 'rigido', vel: { auto: 90, conv: 80 }, din: { ac: 0.9, fr: 0.78 },
    lin: 'Camiones de más de 3.500 kg, con remolque de hasta 750 kg. Desde los 21 años (18 con el CAP ordinario).' },
  { id: 'CR', nombre: 'Camión articulado', corto: 'C + E', un: 'un camión articulado', tipo: 'camion', vel: { auto: 90, conv: 80 }, din: { ac: 0.7, fr: 0.72 },
    lin: 'Camión con remolque o semirremolque de más de 750 kg. Desde los 21 años (18 con el CAP ordinario).' },
  { id: 'D', nombre: 'Autobús', corto: 'D', un: 'un autobús', tipo: 'bus', vel: { auto: 80, conv: 80 }, din: { ac: 1, fr: 0.75 },      // 100 y 90 si lleva cinturones y nadie va de pie; este es urbano: 80 (48.1.b)
    lin: 'Autobuses de más de ocho pasajeros. Desde los 24 años, o antes con el CAP. Este es urbano, sin cinturones: a 80 como mucho en carretera.' },
];
export const NORMA_PERMISOS = 'Reglamento General de Conductores, art. 4.2 (BOE)';
const POR = Object.fromEntries(PERMISOS.map(p => [p.id, p]));
export const permisoDe = id => POR[id] || null;

// De quién es una escena que ya nació con otro vehículo (o que lo dice: esc.permiso)
const DE_TIPO = { moto: 'A', moto_sidecar: 'A', ciclomotor: 'AM', camion: 'CR', tren: 'CR', gondola: 'CR', casa: 'CR', pala: 'CR', grua: 'C', hormigonera: 'C', camion_ganado: 'C', rigido: 'C', bus: 'D', bus_articulado: 'D', bus_remolque: 'D' };
export const yoDe = esc => esc.yo || 'A';
export function propiaDe(esc) {      // permiso del que es propia, '' si se lleva sin permiso (bici, patinete) y null si es de coche
  if (esc.permiso) return esc.permiso; const a = esc.variantes[0].actores.find(x => x.id === yoDe(esc)); if (!a) return null;
  if (a.tipo === 'ciclista' || a.tipo === 'patinete' || a.tipo === 'peaton') return ''; if (/^(turismo|furgo)_/.test(a.tipo)) return 'BR'; return DE_TIPO[a.tipo] ?? null;
}
const FRASE = {      // por qué no se ofrece: lo que devuelve la simulación, dicho en una frase ({un}: un camión, una moto…)
  auto: 'Los ciclomotores no pueden ir por autopista ni autovía.', arcen: 'En carretera, el ciclomotor va por el arcén, y ahí esta escena ya no es la misma.',
  carril: 'Por ese carril no puede ir {un}.', izq: 'Con tres carriles, {un} no puede usar el de la izquierda.', cabe: 'Aquí no cabe {un} sin pisar la acera o el carril contrario.',
  golpe: 'Con {un}, hasta la versión buena acabaría en golpe.', nogolpe: 'Con {un}, la versión mala ya no acaba igual.', otro: 'Con {un} pasan otras cosas y dejaría de explicar lo mismo.',
  tiempo: 'A la velocidad de {un}, la escena ya no coincide.', lejos: 'Con {un}, no se guardarían los 50 metros con el de delante.', texto: 'Habla de cosas propias de un coche.', pilar: 'Va de lo que tapa el pilar del coche.',
  frena: 'Da los metros que necesita un coche para parar, y con {un} son otros.', nieve: 'Va de cómo se lleva un coche cuando el suelo resbala.', repasar: 'Todavía no se han repasado sus textos para {un}.',
  parada: 'Va de un sitio que es justo para el autobús.', electrico: 'Va de un coche eléctrico.', tunel: 'En un túnel, {un} tiene que dejar más distancia: 150 metros o 6 segundos.', descanso: 'Camiones y autobuses tienen sus propias normas de descanso.', furgo: 'Va de una furgoneta.',
  traccion: 'Va de qué ruedas empujan en un coche.', ayudas: 'Va de los sistemas de ayuda de un coche.', luna: 'Va del parabrisas, y {un} no lleva.', aparca: 'Es una maniobra de aparcar pensada para un coche.', averia: 'Va de una avería o de la carga de un coche.', vel: 'Va de la velocidad de un coche, y {un} no puede ir tan deprisa.', sinmirar: 'Todavía no se ha comprobado con {un}.',
};
export const frase = (cual, p) => (FRASE[cual] || cual || FRASE.sinmirar).replace(/\{un\}/g, POR[p].un).replace(/^./, c => c.toUpperCase());
export function vale(esc, p) {
  const P = POR[p]; if (!P || !esc) return { si: true, propia: false };
  const propia = propiaDe(esc); if (propia === p) return { si: true, propia: true };
  if (propia === '') return { si: false, por: 'Aquí vas en bici o en patinete: no hace falta permiso.' };
  if (propia) return { si: false, por: `Es una escena propia del permiso ${POR[propia].corto} (${POR[propia].nombre.toLowerCase()}).` };
  if (!P.tipo) return { si: true, propia: false };
  const T = TABLA[esc.id]; if (!T || !(p in T)) return { si: false, por: frase('sinmirar', p) };
  return typeof T[p] === 'string' ? { si: false, por: frase(T[p], p) } : { si: true, propia: false };
}

// ---------- El cambio de vehículo ----------
const copia = o => (Array.isArray(o) ? o.map(copia) : o && typeof o === 'object' ? Object.fromEntries(Object.entries(o).map(([k, v]) => [k, copia(v)])) : o);
// límite de este vehículo en esta escena
export function topeDe(esc, P) { if (P.id === 'AM') return 45; const via = esc.via, campo = via ? via.clase !== 'calle' : true; return !campo ? 1e9 : via && via.clase === 'autovia' ? P.vel.auto : P.vel.conv; }
const vias = esc => { const c = esc.via; return c ? c.vmax ?? (c.clase === 'autovia' ? 120 : c.clase === 'calle' ? ((Array.isArray(c.carriles) ? c.carriles[0] : c.carriles ?? 1) >= 2 ? 50 : 30) : 90) : 1e9; };
// velocidad que lleva «tú» en la escena → la que le toca con este vehículo. Quien iba por encima del límite de la vía se pasa en la misma proporción.
export const nuevaVel = (v, tope, via) => (v == null || !isFinite(v) || v <= tope || tope >= via ? v : v > via * 1.03 ? Math.round(tope * v / via) : tope);
// aj: el ajuste que ha hecho falta para que la escena siga saliendo igual: { m: metros que sale más adelante (negativo, más atrás), hueco, distancia }
export function visteVariante(esc, v, P, aj = {}) {
  const yo = yoDe(esc), tope = topeDe(esc, P), via = vias(esc), f = x => nuevaVel(x, Math.min(tope, 1e9), via), pone = (o, ...ks) => { for (const k of ks) if (typeof o[k] === 'number') o[k] = f(o[k]); };
  const actores = v.actores.map(a => {
    if (a.id !== yo) return a; const n = copia({ ...a, ruta: null, tipo: P.tipo, din: P.din }); n.ruta = a.ruta; delete n.modelo; if (a.pedales) n.pedales = a.pedales;
    pone(n, 'v', 'v0'); if (typeof n.vel === 'number') n.vel = f(n.vel); else if (n.vel) for (const k in n.vel) n.vel[k] = f(n.vel[k]);
    for (const o of n.ordenes || []) pone(o, 'v'); for (const p of n.plan || []) { if (p.haz === 'vel') pone(p, 'v'); if (p.haz === 'adelanta') pone(p, 'vel', 'despues', 'apura'); }
    if (esc.via) { if (tope < 1e8) n.vMax = tope; if (n.vel == null && !n.parado) n.vel = Math.min(tope, via); if (aj.m && !n.camino) n.u = (n.u || 0) + (n.sentido === -1 ? -1 : 1) * aj.m; }
    else if (aj.m) { if (n.dLin != null) n.dLin -= aj.m; else if (n.ruta.libre || n.ruta.traza || n.s0 != null || !esc.cruce) n.s0 = (n.s0 || 0) + aj.m; }
    if (aj.arcen) n.carril = 'arcen';
    if (aj.hueco) n.hueco = (n.hueco ?? (esc.glorieta ? 3.5 : 2)) + aj.hueco; if (aj.distancia) n.distancia = Math.max(n.distancia ?? 2, aj.distancia);
    return n;
  });
  return { ...v, actores, permiso: P.id };
}
// ---------- Los textos ----------
// Donde el texto habla de «tú» como de un coche se cambia la palabra (permisos_textos.js), y donde da la velocidad que llevabas, la nueva.
const saca = a => [a.v, a.v0, ...(a.vel && typeof a.vel === 'object' ? Object.values(a.vel) : [a.vel]), ...(a.ordenes || []).map(o => o.v), ...(a.plan || []).flatMap(p => [p.haz === 'espera' ? null : p.v, p.vel, p.despues])].filter(x => typeof x === 'number');
function numeros(esc, P, vs) {      // [de, a, si es solo tuya esa velocidad]
  const yo = yoDe(esc), via = vias(esc), tope = topeDe(esc, P), m = new Map();
  for (const v of vs) { const otros = new Set(v.actores.filter(a => a.id !== yo).flatMap(saca)); for (const x of saca(v.actores.find(a => a.id === yo))) { const y = nuevaVel(x, tope, via); if (y !== x && x > 9) m.set(x, [x, y, x !== via && !otros.has(x)]); } }
  return [...m.values()];
}
const cifras = (s, N) => { for (const [x, y, sola] of N) s = s.replace(sola ? new RegExp(`(?<=\\b[Aa] (?:casi )?)${x}(?!\\d| m\\b| metros)`, 'g') : new RegExp(`(?<=\\b(?:[Vv]as?|[Vv]oy|[Ss]igue|[Ss]igues|[Ss]igo|[Ee]ntras?|[Ee]ntro|[Pp]asa|[Pp]aso|[Ll]lega|iba|rozando y|yendo|Yendo) (?:casi )?a )${x}(?!\\d| m\\b| metros)|(?<=^a |^A )${x}(?!\\d| m\\b| metros)`, 'g'), y); return s; };
// cualquier texto suelto de la escena (título, nombre de la versión, pregunta), dicho para este permiso
export function dice(esc, p, s) { const P = POR[p]; if (typeof s !== 'string' || !P || !P.tipo) return s; const q = vale(esc, p); return !q.si || q.propia ? s : cifras(cambiaPalabras(esc.id, p, s), numeros(esc, P, esc.variantes)); }
function visteTextos(esc, v, P) { const N = numeros(esc, P, [v]); return v.textos && Object.fromEntries(Object.entries(v.textos).map(([k, s]) => [k, typeof s === 'string' ? cifras(cambiaPalabras(esc.id, P.id, s), N) : s])); }
const hechas = new WeakMap();
export function viste(esc, i, p) {
  const v = esc.variantes[i], P = POR[p]; if (!v || !P || !P.tipo) return v; const q = vale(esc, p); if (!q.si || q.propia || v.actores.find(a => a.id === yoDe(esc))?.tipo === P.tipo) return v;      // (la que ya va con ese vehículo se queda como está: modo_error.js añade versiones hechas sobre la vestida)
  let m = hechas.get(v); if (!m) hechas.set(v, m = {}); if (m[p]) return m[p];
  const T = TABLA[esc.id][p], aj = Array.isArray(T) ? T[i] || {} : typeof T === 'object' ? T : {}, n = visteVariante(esc, v, P, aj); n.textos = visteTextos(esc, v, P); n.n = dice(esc, p, v.n); return (m[p] = n);
}

// ---------- El permiso puesto ahora ----------
// Va en globalThis para que sea uno solo aunque el módulo se cargue dos veces. En Node nadie lo pone: todo sale como está escrito.
const PUESTO = globalThis.__permisoAutoescuela ||= { id: '' };
export const permisoPuesto = () => PUESTO.id || 'B';
export const ponPermisoPuesto = id => { PUESTO.id = POR[id] ? id : ''; };
export const ahora = (esc, i) => viste(esc, i, PUESTO.id);      // la versión que toca enseñar
export const diceAhora = (esc, s) => (PUESTO.id ? dice(esc, PUESTO.id, s) : s);
// Las preguntas, dichas para el permiso puesto. trae(id): la escena. Con «B» devuelve las mismas de siempre.
export const preguntasVestidas = base => new Proxy(base, { get(o, id) {
  const q = o[id], p = PUESTO.id, esc = q && p && globalThis.__escenaDe ? globalThis.__escenaDe(id) : null; if (!esc || !POR[p].tipo || !q.op) return q;
  return { ...q, p: dice(esc, p, q.p), porque: dice(esc, p, q.porque), op: q.op.map(x => [dice(esc, p, x[0]), ...x.slice(1)]) };
} });
// Dibujos de 24 × 24, de línea, como los de los grupos
const R2 = (...l) => l.map(([x, r = 2]) => `<circle cx="${x}" cy="${19 - r}" r="${r}"/>`).join('');
export const ICONO_PERMISO = {
  AM: R2([6, 2.6], [18.5, 2.6]) + '<path d="M8.600 16.200h5.900l2.500-8.700h-2.500M6 13.800c0-2 1.500-3 3.500-3h2.500M5.500 10.800h5"/>',
  A: R2([5, 3.2], [19, 3.2]) + '<path d="M5 15.800l4.500-5h6l3.500 5M9.500 10.800l2.500 5H8.200M15.500 10.800L14 6.500h3M6.500 9.300h4"/>',
  B: R2([7], [17]) + '<path d="M5 17H2.500v-4l2-1 2.500-4.500h7.500L18 12l3.500 1v4H19M9 17h6M5 12h12.500M11 7.500V12"/>',
  BR: R2([4.5, 1.7], [11, 1.7], [19, 1.7]) + '<path d="M6.200 17.300h3.100M2.800 17.300H1.500v-3.300L3 13l1.500-3h5l2.500 3.200 1.500.8v3.300h-.8M13.500 16.500h2v-5h7v5.800h-1.800M17.300 17.300h-1.800v-.8"/>',
  C: R2([6], [18]) + '<path d="M4 17H1.500V5.500h13V17M8 17h8M14.500 8.500h4l3.500 4V17h-2M17 8.500v4h5"/>',
  CR: R2([3.500, 1.5], [7, 1.5], [15, 1.5], [21, 1.5]) + '<path d="M2 17.500H.8V6h13v9.500H5M8.500 17.500h5M13.800 9.500h.1M15.500 15.500v-7h4l3.300 3.800v5.200h-.3M16.500 17.500h3M19 8.500v3.800h3.800"/>',
  D: R2([6], [17.5]) + '<path d="M4 17H2V6a1.500 1.500 0 0 1 1.500-1.500h17A1.500 1.500 0 0 1 22 6v11h-2.500M8 17h7.500M2 11h20M7 4.500V11M12 4.500V11M17 4.500V11"/>',
};

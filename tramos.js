// tramos.js — tramos de carretera para la línea autoescuela (escenas con esc.via): geometría, lo pintado y simulación.
// Sin three.js: sirve igual en el navegador y en Node. Lo usa sim.js (geomDe y simula) y suelo_tramo.js (el dibujo).
//
// Coordenadas de la vía: u = metros a lo largo del eje (u = 0 cae cerca del centro de la escena; el sentido «+» va hacia u creciente),
// lat = metros a la IZQUIERDA del eje mirando en el sentido «+». Los que van en sentido «+» circulan por lat < 0 y los del «−», por lat > 0.
// Cada actor piensa en su propio marco: der = metros a la DERECHA del eje según su sentido de marcha (lat = −sentido · der).
// Carriles: se numeran desde la derecha (1 = el derecho). Valen también medios carriles (1.5 = sobre la línea entre el 1 y el 2)
// y los nombres 'contrario' (el carril del otro sentido pegado al eje), 'arcen', 'arcenIzq', 'bici', 'acera' y el de cada carril añadido
// ('acel', 'decel', 'lento', 'bus', 'apartadero', 'aparca').
//
// Los actores y los sucesos que devuelve simulaTramo tienen la misma forma que los de simula() de sim.js: el recorrido de cada actor
// (ru: X, Y, H, ds, nS, len, ints) se saca DESPUÉS de simular, de por dónde ha pasado, así que estado(), pos(), rects() y queVe()
// de sim.js valen sin cambios. Marcha atrás: el recorrido sigue creciendo (S no baja), H es el rumbo del vehículo y V sale negativa.
//
// Normas que aplica el motor (PENDIENTE DE REVISAR POR UN PROFESOR DE AUTOESCUELA):
//  · adelantar (RGC arts. 82 a 89): por la izquierda; antes de salir se mira la línea del propio lado (anexo I, marcas M-2 y M-3), que la
//    visibilidad alcance (87.1.a), que no venga nadie (84.1), que el de delante no haya señalizado (84.2) y que el de detrás no haya
//    empezado (84.3); se desiste si surge peligro (85.2); el adelantado no acelera, se ciñe a la derecha y afloja si hay peligro (86);
//  · al adelantar a peatones, ciclistas, patinetes, animales…, 1,5 m y, fuera de poblado, 20 km/h menos que el límite (85.4, desde el 1/10/2026);
//    lo mismo al rebasar un vehículo inmovilizado por avería o accidente (88.1): el motor avisa con los sucesos «pasaCerca» y «pasaRapido» (en ciudad, «pasaRapido» solo si la escena lleva mide88: true);
//  · incorporación: cede quien entra (72.4); carriles que se acaban: quien va por ellos se detiene antes del final si no ha podido cambiarse;
//  · estrechamientos: pasa quien tiene la prioridad señalizada (R-5 / R-6) o, sin señal, quien entra primero (60.1); en cuesta de gran
//    pendiente, quien sube (63.1); en obras con semáforo, quien lo tiene en verde; quien está metido en un apartadero no cuenta;
//  · en poblado, con carriles delimitados, pasar por la derecha a otro no se apunta como «adelantaDerecha» (82.3);
//  · pasos de peatones: se deja pasar al peatón (65.1).
// Los números de física (frenada según el firme, empuje del viento) son ilustrativos, no un cálculo exacto.
import { DT, TIPOS, AVISO, pos, esquinas, solapan, wrap, preparaRemolque } from './sim.js?v=252f47eb68';   // (solo se usan dentro de funciones: sim.js importa este archivo)

import { TIPOS_ESPECIALES, DIN_ESPECIALES, LENTOS } from './tipos_especiales.js?v=252f47eb68';
import { geomFrenado, preparaEstado, pasoEstado, sigueEstado, creaCargas, pasoCargas } from './malestado_sim.js?v=252f47eb68';      // frenos calientes, lecho de grava y carga suelta
import { pasoFisica, apuntaFisica, ponAvisos } from './averias_sim.js?v=252f47eb68';      // coches con sus cuatro ruedas de verdad (averías, tracción y frenadas)
import { curva, alturas, rumboDe, creaCintas } from './cintas.js?v=252f47eb68';      // calzadas sueltas: ramales, puentes y caminos (via.cintas)
import { creaDerrame, gotea, pasoDerrape, apunta, remDe } from './derrapes_sim.js?v=252f47eb68';      // aceite, tijera y coletazo
const G = 9.81, hyp = Math.hypot, PI = Math.PI;
const lim = (x, a, b) => Math.max(a, Math.min(b, x));
const sstep = x => { x = lim(x, 0, 1); return x * x * (3 - 2 * x); };

// Remolques de los vehículos largos (tipos_especiales.js): el eje de cada uno persigue a su enganche, como en preparaRemolque() de sim.js, así que se ve y
// cuenta para los choques lo que recorta por dentro y lo que barre la cola. Los demás remolques siguen, como siempre, la huella de quien tira.
const LARGOS = Object.fromEntries(Object.entries(TIPOS_ESPECIALES).filter(([, T]) => T.rem));
function sigueRem(a, R, enTraza) {
  const q = a.colas || (a.colas = []); let px = a.px, py = a.py, ph = a.ph, sal = null, ult = null, i = 0;
  for (let r = R; r; r = r.rem, i++) {
    const hx = px - Math.cos(ph) * r.eng, hy = py - Math.sin(ph) * r.eng, c = q[i] || (q[i] = { x: hx, y: hy, h: a.sig > 0.01 ? enTraza(r.eng + r.eje)[2] : ph }), d = hyp(hx - c.x, hy - c.y);
    if (r.fijo) c.h = ph;      // apero colgado del enganche de tres puntos: gira con el tractor, no lo persigue
    else if (d > 1e-6) c.h += d / r.eje * Math.sin(wrap(Math.atan2(hy - c.y, hx - c.x) - c.h)); c.x = hx; c.y = hy;
    const k = r.L / 2 - r.del, w = [hx - Math.cos(c.h) * k, hy - Math.sin(c.h) * k, c.h]; if (ult) ult.rem = w; else sal = w; ult = w; px = w[0]; py = w[1]; ph = c.h;
  }
  return sal;
}
// ---------- medidas y dinámica de cada tipo ----------
// Medidas de reserva para los tipos que todavía no estén en TIPOS de sim.js.
export const RESERVA = {
  peaton: { L: 0.5, W: 0.5, alto: false, nombre: 'Peatón' }, ciclista: { L: 1.8, W: 0.6, alto: false, nombre: 'Ciclista' },
  moto: { L: 2.1, W: 0.8, alto: false, nombre: 'Moto' }, patinete: { L: 1.2, W: 0.5, alto: false, nombre: 'Patinete' },
  jinete: { L: 2.4, W: 0.8, alto: false, nombre: 'Jinete' }, tractor: { L: 4.5, W: 2.2, alto: true, nombre: 'Tractor' },
  ambulancia: { L: 5.6, W: 2.1, alto: true, nombre: 'Ambulancia' }, policia: { L: 4.3, W: 1.8, alto: false, nombre: 'Policía' },
  oveja: { L: 1.2, W: 0.5, alto: false, nombre: 'Oveja' }, ciervo: { L: 1.8, W: 0.6, alto: false, nombre: 'Ciervo' },
};
export const medidasDe = tipo => TIPOS[tipo] || RESERVA[tipo] || { L: 4.3, W: 1.8, alto: false, nombre: tipo };
// A quién hay que adelantar con 1,5 m y 20 km/h menos (RGC 85.4). La moto no está en la lista del artículo.
export const VULNERABLES = ['peaton', 'ciclista', 'patinete', 'jinete', 'oveja', 'ciervo', 'ciclomotor', 'peaton_perro', 'silla_ruedas', 'perro', 'jabali', 'vaca', 'caballo', 'carruaje'];
// acel: m/s² al acelerar; vA / vC: tope genérico en autovía y en carretera convencional, km/h (RGC 48.1.a: turismos y motos 120 y 90;
// autobuses 100 y 90; camiones y furgonetas 90 y 80); viento: cuánto lo mueve el viento de lado (turismo = 1). Lo demás es orientativo.
const DIN = {
  turismo: { acel: 2.6, vA: 120, vC: 90, viento: 1 }, policia: { acel: 2.8, vA: 120, vC: 90, viento: 1 },
  quitanieves: { acel: 0.8, vA: 80, vC: 80, viento: 0.5 }, especial: { acel: 0.5, vA: 70, vC: 60, viento: 0.5 }, conservacion: { acel: 1.5, vA: 90, vC: 80, viento: 1.4 },
  ...DIN_ESPECIALES,
  furgo: { acel: 1.5, vA: 90, vC: 80, viento: 1.4 }, ambulancia: { acel: 1.8, vA: 120, vC: 90, viento: 1.4 },
  bus: { acel: 1.0, vA: 100, vC: 90, viento: 1.1 }, camion: { acel: 0.7, vA: 90, vC: 80, viento: 0.5 },
  tractor: { acel: 0.6, vA: 40, vC: 40, viento: 0.5 }, moto: { acel: 3.0, vA: 120, vC: 90, viento: 1.6 }, ciclomotor: { acel: 1.2, vA: 45, vC: 45, viento: 1.8 },
  ciclista: { acel: 0.6, vA: 25, vC: 25, viento: 2 }, patinete: { acel: 0.8, vA: 25, vC: 25, viento: 2 },
  peaton: { acel: 1.5, vA: 5, vC: 5, viento: 0 }, jinete: { acel: 0.6, vA: 8, vC: 8, viento: 0.5 },
  oveja: { acel: 1.5, vA: 4, vC: 4, viento: 0 }, ciervo: { acel: 3, vA: 30, vC: 30, viento: 0 },
  perro: { acel: 3, vA: 25, vC: 25, viento: 0 }, jabali: { acel: 3, vA: 30, vC: 30, viento: 0 }, vaca: { acel: 0.8, vA: 5, vC: 5, viento: 0 },
  peaton_perro: { acel: 1.5, vA: 5, vC: 5, viento: 0 }, silla_ruedas: { acel: 0.8, vA: 5, vC: 5, viento: 0 }, bomberos: { acel: 1.1, vA: 100, vC: 90, viento: 0.8 },
};
// Rozamiento orientativo neumático-asfalto según el firme (los mismos números que usa el visor para «seco» y «mojado»).
export const FIRMES = { seco: 0.75, mojado: 0.45, nieve: 0.22, hielo: 0.12 };

// ---------- Geometría ----------
// via: {
//   clase: 'convencional' (doble sentido) | 'autovia' (dos calzadas con mediana) | 'calle' (urbana, con aceras) | 'estrecha' (sin línea central),
//   carriles: 1 | 2 | [sentido +, sentido −]  (por sentido),  w: ancho de carril,  arcen, arcenIzq (autovía), mediana, acera,
//   vmax: límite de la vía en km/h,  firme: 'seco' | 'mojado' | 'nieve' | 'hielo',  noche: true,
//   linea: [[hastaU, tipo], …]  línea del eje por tramos, de menor a mayor u (el último vale hasta el final). tipo: 'discontinua' | 'preaviso'
//          | 'continua' | 'doble' | 'mixta+' (discontinua del lado del sentido +: solo él puede adelantar) | 'mixta-' | 'ninguna',
//   curva: { u0, u1, radio, lado: 'izq' | 'der', vision: metros que se ven a través de ella }   (o curvas: […]),
//   obstaculos: [{ tipo: 'farola' | 'muro' | 'bolardo' | 'quitamiedos' | 'arbol', u, lado: 1 (a la derecha del sentido +) | -1, fuera: metros
//                  desde el borde del asfalto, largo (muro y quitamiedos, a lo largo de la vía), lat: sitio exacto (para ponerlo en la calzada), id,
//                  especie: 'redondo' | 'chopo' | 'pino' (solo el árbol: cuál de los del paisaje; si no se dice, el de copa redonda), talla: 1,1 (del árbol; un naranjo, 0,5) }]
//                  cosas fijas contra las que se choca: suceso «choque» con con: id del obstáculo y fijo: su tipo.
//   cuesta: 6                 solo relieve: la vía sube ese tanto por ciento hacia +u (negativo: baja). Sin señales ni prioridad. Con «pendiente»
//                             y con «rasante» el relieve sale solo. g.alturaEn(x, y) da la altura del suelo y g.cabeceoEn(x, y, rumbo) lo que
//                             levanta el morro un vehículo; g.altura solo existe si hay relieve (app.js lo usa para subir los vehículos).
//   rasante: { u, vision }   cambio de rasante: dos que están a distinto lado no se ven hasta estar a menos de «vision» metros,
//   vaguada: { u, hondo: 3.5, ancho: 60 }   hondonada en una recta: baja «hondo» metros en u y vuelve a subir. Quien está dentro no se ve desde lejos: se calcula con el
//                             perfil de la carretera (ojos y techo a 1,3 m),
//   aceleracion: { u0, u1, cuna, ramal }   carril de aceleración (a la derecha del sentido +): llega el ramal hasta u0, va paralelo de u0 a u1
//                                           y se acaba en cuña en «cuna» metros;   tope: [m, m] = el ramal toca otra calzada: hasta dónde llegan sus líneas izquierda y derecha, desde la nariz;   deceleracion: { u0, u1, cuna, ramal }  (el ramal sale en u1),
//                             Con sigue: true el carril del ramal no es de aceleración: se queda como un carril más hasta u1 (línea normal entre carriles, sin ceda el paso)
//                             y solo se acaba allí, con sus flechas y su señal de estrechamiento 140 m antes,
//   trenzado: { u0, u1, ramal }   carril auxiliar que une una entrada (llega en u0) con una salida (se va en u1): carril «trenza» en los planes; quien no se
//                             cambia sale por el ramal,
//   lento: { u0, u1, cuna }  carril adicional para lentos;   bus: { u0, u1 }  parada de autobús en apartadero;   aparca: { u0, u1 }  aparcamiento en línea,
//   extras: [{ tipo, nombre, u0, u1, cuna, w }]   (otra forma de dar los carriles añadidos),
//   pierde: { carril, u0, cuna }   el carril (1 o el de más a la izquierda) se acaba a partir de u0,
//   estrecho: { u0, u1, ancho, prioridad: 1 | -1 | 0, puente: true }   estrechamiento o puente de un solo carril; prioridad = sentido que la tiene
//             señalizada (R-5 / R-6); puente: se dibuja con pretiles y un río. Un «apartadero» puede caer dentro del estrechamiento,
//   obra: { u0, u1, lado: 1 | -1, trans, prioridad, semaforo: { fases: [[seg, '+' | '-' | '0'], …], ambar: 2 } }   obra que corta el carril del sentido
//             «lado» (vías de un carril por sentido): los de ese sentido pasan por el carril contrario y el tramo funciona como un paso de un
//             solo carril. semaforo: semáforo de obra en cada extremo; las fases se repiten ('+' = verde para el sentido +, '0' = todos en rojo),
//   pendiente: { sube: 1 | -1, pct }   tramo en cuesta (con relieve y con sus señales P-16): con el 7 % o más, en un paso de un solo carril
//             sin señal de prioridad pasa primero el que sube (art. 63.1),
//   reservado: { carril: 1, tipo: 'bus', u0, u1, paso: [u0, u1] }   carril reservado (bus) del sentido +: línea continua gruesa, rótulo BUS y señal S-51;
//             «paso» = trozo con línea discontinua por donde los demás pueden cruzarlo. Quien circula por él sin poder da el suceso «porReservado»,
//             Con tipo: 'vao' lleva pintado el rombo alargado (M-6.16) y no pone señal: va en las piezas de la escena. Pueden usarlo sin dar «porReservado»
//             los de PUEDE_VAO y quien lleve en el actor ocupantes: 2 (o más) o autorizado: true,
//   trasvase: [{ u0, u1 }, …]   (autovía) pasos de mediana abiertos: ahí la mediana está asfaltada y sin barrera, para cruzar a la otra calzada (con un paso
//             «carril» del plan y der negativo: der: −4.25 es el carril izquierdo de la otra calzada),
//   reversible: true   (con carriles: [2, 1]) el carril 2 del sentido + es reversible: lleva a los dos lados doble línea discontinua (art. 40 y marca M-1.4
//             del catálogo) y la flecha de dos puntas (M-5.1h); quien venga del otro sentido por él lleva der: −(w / 2),
//   separa: [[hastaU, 'discontinua' | 'continua'], …]   línea entre carriles del mismo sentido (sentido +), por tramos; cruzar la continua da «pisaContinua»,
//   central: true   (con carriles: [2, 1]) calzada de doble sentido con tres carriles: el 2 del sentido + es el carril central, que los dos
//             sentidos comparten para adelantar (art. 30.1.b); quien sale a adelantar por él mira antes que no venga nadie usándolo,
//   arcenMotos: { u0, u1 }   tramo donde las motos pueden ir por el arcén derecho con el tráfico detenido (art. 36.3): cartel de aviso; la moto
//             que va por ese arcén a más de 30 km/h da el suceso «exceso» (la señal oficial de estos tramos está pendiente de confirmar),
//   pasoNivel: { u, tipo: 'barreras' | 'semibarreras' | 'sin', trenes: [{ t: segundo en que el morro llega al eje de la carretera, dir: 1 (hacia lat
//              creciente) | -1, v: km/h, L: metros }], aviso: segundos que las luces rojas se adelantan al tren (18), arma: segundos de luces antes de que
//              la barrera empiece a bajar (4), baja: lo que tarda (6), sube: lo que tarda en levantarse (5) }   vía férrea perpendicular a la carretera.
//              Se para ante la línea con las luces encendidas o la barrera en movimiento (arts. 95.2 y 96.1) y no se entra si al otro lado no se cabe
//              (95.3); sin barreras, además, si viene el tren (96.2). Los tiempos son orientativos: no salen de ninguna norma,
//   tunel: { u0, u1, alto: metros, nombre }   túnel: las paredes van a 1 m del asfalto; con un carril por sentido, adelantar da «adelantaTunel» (95.6 y 87.1.d),
//   pasos: [u, …]  pasos de peatones;   bici: { lado: 1 | -1 | 0 (los dos), ancho }  carril bici,
//   frenado: { u0, u1, cuna, asf, largo, w, k, sube }   carril de frenado de emergencia con su lecho de grava (ver malestado_sim.js); carril «frenado» en los planes,
//   cuestaLargo: 110   metros a cada lado del centro en los que la cuesta mantiene su pendiente,
//   viento: { de: 'der' | 'izq' (respecto al sentido +), a: m/s² sobre un turismo, zona: [u0, u1], racha: { t0, t1, a } },
//   senales: [{ tipo, u, s, texto }]   señales verticales de más (las habituales se ponen solas),
//   vista: medio largo de la zona donde pasa la escena (quien la deja da el suceso «fuera»),  encuadre: radio que se da a la cámara y al plano
//          (Rout; si no se da, la mitad de «vista»: la vista desde arriba enseña cerca del doble de ese radio a cada lado),  largo: metros de vía que se calculan }
const veHasta = (v, t) => { if (!Array.isArray(v)) return v ?? 1e9; let m = v[0][1]; for (const [s, k] of v) if (t >= s) m = k; return m; };      // «alcance»: un número o [[desde el segundo, metros], …]
//   cintas: [{ p: [[u, der, alto], …], ini, fin, ancho }]   calzadas sueltas que van por su sitio y a su altura (ver cintas.js): un paso «ruta» sube por ellas solo
//   ensancha: [{ s: 1 | -1 | 0 (los dos lados), u0, u1, cuna, ancho }]   asfalto de más por fuera del arcén; con fijo: true, los carriles añadidos no lo empujan hacia fuera (una playa de peaje, una vía de servicio pegada, un área),
//   sinHitos: true   sin hitos de arista en el borde (un camino);   sinLineas: [[u0, u1], …]   trozos sin nada pintado ([u0, u1, lat0, lat1]: solo las líneas que van entre esos lat);   marcas: [{ k: 'linea' | 'poli', … }]   marcas de más, como las que da marcasTramo(g)
export const PUEDE_VAO = ['bus', 'moto', 'ambulancia', 'policia', 'bomberos', 'conservacion', 'quitanieves'];
export function geomTramo(c = {}) {
  const clase = ['convencional', 'autovia', 'calle', 'estrecha'].includes(c.clase) ? c.clase : 'convencional';
  const auto = clase === 'autovia', urb = clase === 'calle';
  const nc = c.carriles ?? (auto ? 2 : 1), n = typeof nc === 'number' ? [nc, nc] : [nc[0], nc[1] ?? nc[0]];
  const w = c.w ?? (auto ? 3.5 : urb ? 3.2 : clase === 'estrecha' ? 2.5 : 3.5);
  const arcen = c.arcen ?? (auto ? 2.5 : urb ? 0 : clase === 'estrecha' ? 0.5 : 1.5), arcenIzq = auto ? (c.arcenIzq ?? 1.0) : 0;
  const mediana = auto ? (c.mediana ?? 5) : 0, lat0 = mediana / 2, acera = urb ? (c.acera ?? 2.4) : 0;
  // límite genérico: autovía 120; convencional 90; calle de un carril por sentido 30 y de dos o más 50 (RGC 48.1.a y 50.1)
  const vmax = c.vmax ?? (auto ? 120 : urb ? (n[0] >= 2 ? 50 : 30) : 90);
  const firme = FIRMES[c.firme] ? c.firme : 'seco', mu = c.agarre > 0 ? c.agarre : FIRMES[firme];      // agarre: el del tiempo puesto a mano (agarre.js)
  const vista = lim(c.vista ?? (auto ? 150 : urb ? 60 : 150), 20, 260);
  const L = Math.max(vista + 200, (c.largo ?? (urb ? 800 : 2400)) / 2);

  // --- eje: recto, con curvas suaves (la curvatura entra y sale poco a poco). Se integra desde u = 0 hacia los dos lados ---
  const curvas = (c.curvas || (c.curva ? [c.curva] : [])).map(q => ({ u0: q.u0, u1: q.u1, radio: q.radio, lado: q.lado === 'der' ? 'der' : 'izq', k: (q.lado === 'der' ? -1 : 1) / q.radio, clot: Math.max(1, Math.min(q.clot ?? 30, (q.u1 - q.u0) / 2)), vision: q.vision, senal: q.senal, ...(q.cuneta ? { cuneta: true } : {}) }));      // cuneta: true = sin barrera por fuera, con cuneta (la dibuja piezas_n_curvas.js)
  const kap = u => { let k = 0; for (const q of curvas) if (u > q.u0 && u < q.u1) k += q.k * Math.min(1, (u - q.u0) / q.clot, (q.u1 - u) / q.clot); return k; };
  const nE = 2 * Math.round(L) + 1, i0 = Math.round(L), EX = new Float64Array(nE), EY = new Float64Array(nE), EH = new Float64Array(nE);
  for (const sg of [1, -1]) {
    let x = 0, y = 0, h = 0;
    for (let i = 1; i <= i0; i++) {
      for (let m = 0; m < 4; m++) { const du = sg * 0.25, um = sg * (i - 1) + du * (m + 0.5), dh = kap(um) * du; x += Math.cos(h + dh / 2) * du; y += Math.sin(h + dh / 2) * du; h += dh; }
      EX[i0 + sg * i] = x; EY[i0 + sg * i] = y; EH[i0 + sg * i] = h;
    }
  }
  { // la zona que importa, centrada en el origen del plano
    const a = i0 - Math.round(vista), b = i0 + Math.round(vista), cx = (EX[a] + EX[b] + EX[i0] * 2) / 4, cy = (EY[a] + EY[b] + EY[i0] * 2) / 4;
    for (let i = 0; i < nE; i++) { EX[i] -= cx; EY[i] -= cy; }
  }
  const eje = u => {                          // → [x, y, rumbo] del eje en la estación u
    const f = u + i0;
    if (f <= 0) return [EX[0] + Math.cos(EH[0]) * f, EY[0] + Math.sin(EH[0]) * f, EH[0]];
    if (f >= nE - 1) { const e = f - (nE - 1), m = nE - 1; return [EX[m] + Math.cos(EH[m]) * e, EY[m] + Math.sin(EH[m]) * e, EH[m]]; }
    const i = Math.floor(f), t = f - i;
    return [EX[i] + (EX[i + 1] - EX[i]) * t, EY[i] + (EY[i + 1] - EY[i]) * t, EH[i] + (EH[i + 1] - EH[i]) * t];
  };
  const xy = (u, lat) => { const p = eje(u); return [p[0] - Math.sin(p[2]) * lat, p[1] + Math.cos(p[2]) * lat, p[2]]; };

  // --- carriles añadidos a la derecha del sentido + ---
  const extras = [];
  const mete = (tipo, e) => { if (!e) return; const bahia = tipo === 'bus' || tipo === 'apartadero' || tipo === 'aparca'; extras.push({ tipo, nombre: e.nombre || tipo, u0: e.u0, u1: e.u1, w: e.w ?? (tipo === 'aparca' ? 2.2 : bahia ? 3 : w), cuna: e.cuna ?? (tipo === 'aparca' ? 0 : bahia ? 12 : auto ? 80 : 50), k: e.pendiente ?? 0.075, ramal: e.ramal ?? 320, ...(e.sigue ? { sigue: true } : {}), ...(e.tope ? { tope: e.tope } : {}) }); };
  mete('acel', c.aceleracion); mete('decel', c.deceleracion); mete('lento', c.lento); mete('bus', c.bus); mete('apartadero', c.apartadero); mete('aparca', c.aparca);
  for (const e of c.extras || []) mete(e.tipo || 'lento', e);
  if (c.trenzado) { mete('trenza', { cuna: 0, ...c.trenzado }); const e = extras.at(-1); e.partes = [{ ...e, tipo: 'acel', sigue: true, trenza: true }, { ...e, tipo: 'decel', u0: e.u1, trenza: true }]; }      // sus dos ramales: el de entrada y el de salida
  // carril de frenado de emergencia (ver malestado_sim.js): se abre como una salida y acaba en un lecho de grava
  let frenado = null; if (c.frenado) { const q = c.frenado; mete('decel', { u0: q.u0, u1: q.u1, w: q.w ?? 4.5, cuna: q.cuna ?? 60, pendiente: q.k ?? 0.13, nombre: 'frenado', ramal: (q.asf ?? 24) + (q.largo ?? 130) + 4 }); frenado = geomFrenado(q, extras.at(-1)); }
  const abre = d => 0.9 * d * d / (d + 40);        // cuánto se ha separado el ramal a d metros de la nariz (empieza suave)
  const anchoExtra = (e, u) => {               // ancho de calzada que añade el carril e en la estación u
    const sube = e.cuna > 0 ? sstep((u - (e.u0 - e.cuna)) / e.cuna) : (u >= e.u0 ? 1 : 0), baja = e.cuna > 0 ? 1 - lim((u - e.u1) / e.cuna, 0, 1) : (u <= e.u1 ? 1 : 0);
    if (e.tipo === 'trenza') return u < e.u0 || u > e.u1 ? 0 : e.w;
    if (e.tipo === 'acel') return u < e.u0 ? 0 : e.w * baja;
    if (e.tipo === 'decel') return u > e.u1 ? 0 : e.w * (e.cuna > 0 ? lim((u - (e.u0 - e.cuna)) / e.cuna, 0, 1) : (u >= e.u0 ? 1 : 0));
    return u < e.u0 - e.cuna || u > e.u1 + e.cuna ? 0 : e.w * Math.min(sube, baja);
  };
  const derExtra = (e, u) => {                 // centro del carril añadido (metros a la derecha del eje)
    if (estrecho && e.tipo === 'apartadero') return bordeBase(u, 1) + e.w / 2;
    const base = lat0 + n[0] * w + e.w / 2;
    if ((e.tipo === 'acel' || e.tipo === 'trenza') && u < e.u0) return base + e.k * abre(e.u0 - u);
    if ((e.tipo === 'decel' || e.tipo === 'trenza') && u > e.u1) return base + e.k * abre(u - e.u1);
    return base;
  };
  const ramales = extras.flatMap(e => e.partes || [e]).filter(e => e.tipo === 'acel' || e.tipo === 'decel').map(e => ({ e, u0: e.tipo === 'acel' ? e.u0 - e.ramal : e.u1, u1: e.tipo === 'acel' ? e.u0 : e.u1 + e.ramal }));

  // --- carril que se pierde y estrechamiento ---
  const pierde = c.pierde ? { carril: c.pierde.carril ?? n[0], u0: c.pierde.u0, cuna: c.pierde.cuna ?? 100 } : null;
  const perdido = u => (pierde ? lim((u - pierde.u0) / pierde.cuna, 0, 1) : 0);        // de 0 a 1: cuánto se ha cerrado el carril que se pierde
  const estrecho = c.estrecho ? { u0: c.estrecho.u0, u1: c.estrecho.u1, ancho: c.estrecho.ancho ?? 3.5, prioridad: c.estrecho.prioridad || 0, trans: c.estrecho.trans ?? 20, puente: !!c.estrecho.puente } : null;
  const tE = u => (estrecho ? sstep((u - (estrecho.u0 - estrecho.trans)) / estrecho.trans) * (1 - sstep((u - estrecho.u1) / estrecho.trans)) : 0);
  // obra que corta un carril (solo con un carril por sentido y sin estrechamiento): los del sentido «lado» pasan por el carril contrario
  const obra = c.obra && !auto && !estrecho && n[0] === 1 && n[1] === 1 ? { u0: c.obra.u0, u1: c.obra.u1, lado: c.obra.lado === -1 ? -1 : 1, trans: c.obra.trans ?? 16, prioridad: c.obra.prioridad || 0,
    semaforo: c.obra.semaforo ? { fases: (c.obra.semaforo.fases || [[12, '+'], [4, '0'], [12, '-'], [4, '0']]).map(f => [Math.max(0.5, f[0]), f[1]]), ambar: c.obra.semaforo.ambar ?? 2 } : null } : null;
  const tO = u => (obra ? sstep((u - (obra.u0 - obra.trans)) / obra.trans) * (1 - sstep((u - obra.u1) / obra.trans)) : 0);
  // luz del semáforo de obra para el sentido s en el instante t: 'verde' | 'ambar' | 'rojo'
  const luzObra = (s, t) => {
    const S = obra && obra.semaforo; if (!S) return 'verde';
    const total = S.fases.reduce((m, f) => m + f[0], 0); let x = ((t % total) + total) % total;
    for (const [seg, quien] of S.fases) { if (x < seg) return quien === (s > 0 ? '+' : '-') ? (seg - x <= S.ambar ? 'ambar' : 'verde') : 'rojo'; x -= seg; }
    return 'rojo';
  };
  const pendiente = c.pendiente ? { sube: c.pendiente.sube === -1 ? -1 : 1, pct: c.pendiente.pct ?? 10 } : null;
  // paso de un solo carril (estrechamiento u obra): quién tiene la prioridad. Señalizada (R-5 / R-6) o, en cuesta del 7 % o más, quien sube (art. 63.1)
  const pasoBase = estrecho || obra;
  const paso = pasoBase ? { u0: pasoBase.u0, u1: pasoBase.u1, trans: pasoBase.trans, senalizada: pasoBase.prioridad, prioridad: pasoBase.prioridad || (pendiente && pendiente.pct >= 7 ? pendiente.sube : 0), semaforo: !!(obra && obra.semaforo) } : null;
  // carril reservado (bus) y línea entre carriles del mismo sentido, para el sentido +
  const trasvase = auto && c.trasvase ? c.trasvase.map(q => ({ u0: q.u0, u1: q.u1 })).sort((a, b) => a.u0 - b.u0) : null, enTrasvase = u => !!trasvase && trasvase.some(q => u >= q.u0 && u <= q.u1);
  const reversible = !auto && !!c.reversible && n[0] === 2 && n[1] === 1;
  const reservado = c.reservado && n[0] > 1 ? { carril: c.reservado.carril ?? 1, tipo: c.reservado.tipo || 'bus', u0: c.reservado.u0 ?? -L, u1: c.reservado.u1 ?? L, paso: c.reservado.paso || null } : null;
  const enPasoReservado = u => !!reservado && !!reservado.paso && u >= reservado.paso[0] && u <= reservado.paso[1];
  const central = !auto && !!c.central && n[0] === 2 && n[1] === 1;
  const arcenMotos = c.arcenMotos ? { u0: c.arcenMotos.u0 ?? -L, u1: c.arcenMotos.u1 ?? L } : null;
  const separa = c.separa ? c.separa.map(([hasta, tipo]) => [Math.min(L, hasta), tipo === 'continua' ? 'continua' : 'discontinua']) : null;
  const sepContinua = u => { if (separa) for (const [hasta, tipo] of separa) if (u < hasta) return tipo === 'continua'; return false; };
  const bici = c.bici ? { lado: c.bici.lado || 0, ancho: c.bici.ancho ?? 1.6 } : null;
  const hayBici = s => !!bici && (bici.lado === 0 || bici.lado === s);

  // --- anchos: borde de los carriles (donde va la línea de borde) y borde del asfalto, a la derecha de cada sentido ---
  // los apartaderos de una vía con estrechamiento se suman DESPUÉS de estrechar (pueden caer dentro del tramo estrecho); lo demás, antes
  const anchoBahias = (u, s) => { let x = 0; if (s > 0 && estrecho) for (const e of extras) if (e.tipo === 'apartadero') x += anchoExtra(e, u); return x; };
  const bordeBase = (u, s = 1) => {             // borde de los carriles de siempre, sin apartaderos, ya estrechado
    let b = lat0 + (s > 0 ? n[0] : n[1]) * w;
    if (s > 0) { for (const e of extras) if (!(estrecho && e.tipo === 'apartadero')) b += anchoExtra(e, u); if (pierde && pierde.carril === 1) b -= w * perdido(u); }
    const t = tE(u); return t > 0 ? b + (estrecho.ancho / 2 - 0.25 - b) * t : b;
  };
  const bordeDer = (u, s = 1) => bordeBase(u, s) + anchoBahias(u, s);
  const ENS = c.ensancha || null, deMas = (u, s) => { let m = 0; for (const e of ENS) if (!e.s || e.s === s) { const k = e.cuna ?? 40; m = Math.max(m, e.ancho * sstep((u - e.u0 + k) / k) * (1 - sstep((u - e.u1) / k)) - (e.fijo ? anchoBahias(u, s) : 0)); } return m; };
  const pavDer = (u, s = 1) => {             // fuera del estrechamiento, borde + carril bici + arcén; dentro, 25 cm más allá de la línea de borde
    const t = tE(u), fuera = (hayBici(s) ? bici.ancho + 0.3 : 0) + arcen + (ENS ? deMas(u, s) : 0);
    return bordeBase(u, s) + (t > 0 ? fuera * (1 - t) + 0.25 * t : fuera) + anchoBahias(u, s);
  };
  const bordeIzq = (u, s = 1) => (auto ? lat0 + (s > 0 && pierde && pierde.carril !== 1 ? w * perdido(u) : 0) : 0);   // línea de borde izquierda de cada calzada (autovía)
  // centro de un carril: metros a la derecha del eje para quien va en el sentido s
  const der = (carril, u, s = 1) => {
    const ns = s > 0 ? n[0] : n[1]; let d;
    if (typeof carril === 'number') d = lat0 + w * (ns - carril + 0.5);
    else if (carril === 'contrario') d = -(lat0 + w * 0.5);
    else if (carril === 'arcen') return bordeDer(u, s) + (hayBici(s) ? bici.ancho + 0.3 : 0) + arcen / 2;
    else if (carril === 'arcenIzq') return lat0 - arcenIzq / 2;
    else if (carril === 'bici') return bordeDer(u, s) + 0.3 + (bici ? bici.ancho : 1.6) / 2;
    else if (carril === 'acera') return pavDer(u, s) + 0.25 + Math.max(acera, 1.2) / 2;
    else { const e = extras.find(x => x.nombre === carril && (s > 0 || x.tipo === 'decel')); if (e && s < 0) return -derExtra(e, u);      // quien entra al revés por el ramal de salida (RC-02)
      if (!e) throw new Error(`tramos.js: no existe el carril «${carril}» en esta vía`); return derExtra(e, u); }
    const t = tE(u); if (t > 0) return d * (1 - t);                      // en el estrechamiento todos pasan por el centro
    if (obra && s === obra.lado) { const o = tO(u); if (o > 0) return d * (1 - o) - (lat0 + w * 0.5) * o; }      // en la obra, los del carril cortado pasan por el contrario
    return d;
  };
  // dónde se acaba un carril para quien va en sentido + (Infinity si no se acaba)
  const finCarril = carril => {
    if (pierde && carril === pierde.carril) return pierde.u0 + pierde.cuna * 0.35;
    const e = extras.find(x => x.nombre === carril);
    return e && e.tipo !== 'decel' && e.tipo !== 'trenza' ? e.u1 + e.cuna * 0.3 : Infinity;
  };
  const enCalzada = (u, lat, m = 0) => {          // ¿ese punto pisa asfalto? (m = margen)
    const d = -lat;
    if (trasvase && Math.abs(lat) <= lat0 && enTrasvase(u)) return true;
    if (auto ? (d >= lat0 - arcenIzq - m && d <= pavDer(u, 1) + m) || (-d >= lat0 - arcenIzq - m && -d <= pavDer(u, -1) + m) : (d <= pavDer(u, 1) + m && -d <= pavDer(u, -1) + m)) return true;
    for (const r of ramales) if (u >= r.u0 && u <= r.u1 && Math.abs(d - derExtra(r.e, u)) <= r.e.w / 2 + 1 + m) return true;
    return false;
  };

  // --- línea del eje (vías de doble sentido) ---
  const TL = ['discontinua', 'preaviso', 'continua', 'doble', 'mixta+', 'mixta-', 'ninguna', 'reversible'];
  const tramosLinea = []; { let desde = -L; for (const [hasta, tipo] of (c.linea || [[Infinity, reversible ? 'reversible' : clase === 'estrecha' ? 'ninguna' : 'discontinua']])) { const h = Math.min(L, hasta); if (h > desde) tramosLinea.push({ u0: desde, u1: h, tipo: TL.includes(tipo) ? tipo : 'continua' }); desde = h; } if (desde < L) tramosLinea.push({ u0: desde, u1: L, tipo: tramosLinea.length ? tramosLinea[tramosLinea.length - 1].tipo : 'discontinua' }); }
  const linea = u => { for (const t of tramosLinea) if (u < t.u1) return t.tipo; return tramosLinea[tramosLinea.length - 1].tipo; };
  // ¿puede cruzar la línea del eje para adelantar quien va en el sentido s? (solo cuenta la línea de su lado: anexo I, marcas M-3)
  const cruzable = (tipo, s) => tipo === 'discontinua' || tipo === 'preaviso' || tipo === 'ninguna' || tipo === 'reversible' || tipo === (s > 0 ? 'mixta+' : 'mixta-');
  const puedeAdelantar = (u, s) => !auto && cruzable(linea(u), s);

  // --- visibilidad: zonas a través de las cuales no se ve más allá de «vision» metros (curvas con arbolado, cambios de rasante) ---
  const zonas = [];
  for (const q of curvas) if (q.vision) zonas.push({ u0: q.u0, u1: q.u1, vision: q.vision, de: 'curva' });
  const rasante = c.rasante ? { u: c.rasante.u, vision: c.rasante.vision ?? 150 } : null;
  if (rasante) zonas.push({ u0: rasante.u - 1, u1: rasante.u + 1, vision: rasante.vision, de: 'rasante' });
  for (const z of c.ocultos || []) zonas.push({ u0: z.u0, u1: z.u1, vision: z.vision, de: 'oculto' });
  // hondonada: la recta de los ojos al techo del otro, contra el perfil de la carretera
  const vaguada = c.vaguada ? { u: c.vaguada.u, hondo: c.vaguada.hondo ?? 3.5, ancho: c.vaguada.ancho ?? 60 } : null, tapaHondo = (a, b) => { const V = vaguada; if (b < V.u - 2.2 * V.ancho || a > V.u + 2.2 * V.ancho) return false; const ha = alto(a) + 1.3, hb = alto(b) + 1.3; for (let x = a + 4; x < b; x += 4) if (alto(x) > ha + (hb - ha) * (x - a) / (b - a)) return true; return false; };
  const seVen = (ua, ub) => { const a = Math.min(ua, ub), b = Math.max(ua, ub); for (const z of zonas) if (b > z.u0 && a < z.u1 && b - a > z.vision) return false; return !vaguada || !tapaHondo(a, b); };
  const vision = (u, s) => { for (let d = 10; d <= 1500; d += 10) if (!seVen(u, u + s * d)) return d - 10; return 1500; };   // metros de vía que ve quien está en u mirando en el sentido s

  // --- pasos de peatones, viento y señales ---
  const pasos = (c.pasos || []).map(p => (typeof p === 'number' ? { u: p, ancho: 4 } : { u: p.u, ancho: p.ancho ?? 4 }));
  // paso a nivel: el tren y las barreras, según el segundo
  const PN = c.pasoNivel ? { u: c.pasoNivel.u ?? 0, tipo: ['barreras', 'semibarreras', 'sin'].includes(c.pasoNivel.tipo) ? c.pasoNivel.tipo : 'barreras', aviso: c.pasoNivel.aviso ?? 18, arma: c.pasoNivel.arma ?? 4, baja: c.pasoNivel.baja ?? 6, sube: c.pasoNivel.sube ?? 5, trenes: [], ...(c.pasoNivel.doble ? { doble: 2.1 } : {}) } : null;      // doble: true = dos vías; cada tren lleva via: -1 (la del lado de u menor) | 1. para: { a: metros del eje, dec } = el tren frena y se queda ahí
  if (PN) {
    PN.barrera = 4.6; PN.linea = PN.tipo === 'sin' ? 5.2 : 6.6; PN.libre = 4.2;      // metros del eje de la vía férrea a la barrera, a la línea de detención y a donde ya no estorba quien ha pasado
    PN.W = 2.9;                                                                 // ancho del tren
    if (PN.doble) { PN.barrera += PN.doble; PN.linea += PN.doble; PN.libre += PN.doble; }
    for (const q of c.pasoNivel.trenes || []) { const v = (q.v ?? 60) / 3.6, Lt = q.L ?? 46; PN.trenes.push({ t: q.t, dir: q.dir === -1 ? -1 : 1, v, L: Lt, luz: q.t - PN.aviso, abre: q.t + (Lt + PN.barrera + 6) / v }); const z = PN.trenes.at(-1); if (PN.doble) z.x = (q.via === -1 ? -1 : 1) * PN.doble; if (q.para) { z.para = { a: q.para.a ?? 10, dec: q.para.dec ?? 1 }; z.para.m = v * v / 2 / z.para.dec; z.para.t = q.t - (z.para.a + z.para.m) / v; z.para.fin = z.para.t + v / z.para.dec; z.abre = Infinity; } }
    // dónde está cada tren: lat del centro (hacia dir), o null si está muy lejos
    PN.tren = (q, t) => { if (q.para && t > q.para.t) { const r = Math.max(0, q.v - q.para.dec * (t - q.para.t)); return q.dir * (-q.para.a - r * r / 2 / q.para.dec - q.L / 2); } const c0 = q.dir * ((t - q.t) * q.v - q.L / 2); return Math.abs(c0) < 700 ? c0 : null; };
    PN.rojas = t => PN.tipo !== 'sin' && PN.trenes.some(q => t >= q.luz && t < q.abre + PN.sube);
    // lo levantada que está la barrera: 1 arriba (vertical), 0 abajo (atravesada)
    PN.alza = t => { let k = 1; if (PN.tipo !== 'sin') for (const q of PN.trenes) { const b0 = q.luz + PN.arma; if (t > b0 && t < q.abre + PN.sube) k = Math.min(k, t < q.abre ? 1 - sstep((t - b0) / PN.baja) : sstep((t - q.abre) / PN.sube)); } return k; };
  }
  const tunel = c.tunel ? { u0: c.tunel.u0, u1: c.tunel.u1, alto: c.tunel.alto ?? 6.2, hastial: c.tunel.hastial ?? 1, nombre: c.tunel.nombre || '' } : null;      // hastial: metros del asfalto a la pared
  const enTunel = u => !!tunel && u >= tunel.u0 && u <= tunel.u1;
  // sitio donde no puede haber plantas: la vía férrea y el hueco y las paredes del túnel (m: lo que abulta la planta)
  const sinPl = c.sinPlantas || null;      // sinPlantas: [[u0, u1, lat0, lat1]]: rectángulos sin árboles ni matas (un desmonte, un camino, agua)
  const sinPlantas = PN || tunel || sinPl ? (x, y, m = 0) => { const u = uDe(x, y), p = xy(u, 0), la = -(x - p[0]) * Math.sin(p[2]) + (y - p[1]) * Math.cos(p[2]); return (!!sinPl && sinPl.some(q => u > q[0] - m && u < q[1] + m && la > q[2] - m && la < q[3] + m)) || (!!PN && Math.abs(u - PN.u) < 5.5 + (PN.doble || 0) + m) || (!!tunel && u > tunel.u0 - 17 - m && u < tunel.u1 + 17 + m && Math.abs(la) < pavDer(u, la < 0 ? 1 : -1) + tunel.hastial + 66 + m); } : null;
  const viento = c.viento ? { de: c.viento.de === 'izq' ? 'izq' : 'der', a: c.viento.a ?? 1.2, zona: c.viento.zona || null, racha: c.viento.racha || null } : null;
  const senales = [];
  const pon = (tipo, u, s, x = {}) => senales.push({ tipo, u, s, ...x });
  if (c.senalVmax !== false) { pon('R-301', -vista - 30, 1, { texto: String(vmax) }); if (!auto) pon('R-301', vista + 30, -1, { texto: String(vmax) }); }
  for (const q of curvas) if (q.senal !== false) { pon(q.lado === 'izq' ? 'P-13b' : 'P-13a', q.u0 - 110, 1); if (!auto) pon(q.lado === 'izq' ? 'P-13a' : 'P-13b', q.u1 + 110, -1); }
  if (!auto && c.senalAdelantar !== false) for (const s of [1, -1]) {      // R-305 donde empieza cada tramo sin adelantar de más de 60 m, y R-502 donde acaba
    let ini = null;
    const T = s > 0 ? tramosLinea : [...tramosLinea].reverse();
    T.forEach((t, i) => {
      const ok = cruzable(t.tipo, s), a = s > 0 ? t.u0 : t.u1, b = s > 0 ? t.u1 : t.u0;
      if (!ok && ini == null) ini = a;
      if (ini != null && (ok || i === T.length - 1)) { const fin = ok ? a : b; if (Math.abs(fin - ini) > 60 && Math.abs(ini) < L - 5) { pon('R-305', ini, s); if (Math.abs(fin) < L - 5) pon('R-502', fin, s); } ini = null; }
    });
  }
  if (estrecho) for (const s of [1, -1]) {
    const ent = s > 0 ? estrecho.u0 - estrecho.trans : estrecho.u1 + estrecho.trans;
    pon('P-17', ent - s * 90, s);
    if (estrecho.prioridad) pon(estrecho.prioridad === s ? 'R-6' : 'R-5', ent - s * 14, s);
  }
  if (obra) for (const s of [1, -1]) {
    const ent = s > 0 ? obra.u0 - obra.trans : obra.u1 + obra.trans;
    pon('P-18', ent - s * 70, s, { obra: true });
    if (obra.prioridad) pon(obra.prioridad === s ? 'R-6' : 'R-5', ent - s * 14, s, { obra: true });
  }
  if (pendiente) for (const s of [1, -1]) pon(s === pendiente.sube ? 'P-16b' : 'P-16a', pasoBase ? (s > 0 ? pasoBase.u0 - pasoBase.trans : pasoBase.u1 + pasoBase.trans) - s * 50 : -s * vista * 0.7, s, { texto: pendiente.pct + ' %' });
  if (reservado && reservado.tipo === 'bus') pon('S-51', Math.max(reservado.u0, -vista * 0.8), 1);
  if (arcenMotos) pon('cartel', Math.max(arcenMotos.u0, -vista * 0.8), 1, { texto: c.arcenMotos.texto || 'MOTOS: ARCÉN|con retención|máx. 30' });
  for (const p of pasos) for (const s of [1, -1]) { pon('S-13', p.u - s * (p.ancho / 2 + 0.6), s); if (!urb) pon('P-20a', p.u - s * 90, s); }
  for (const e of extras.flatMap(e => e.partes || [e])) { if (e.sigue && !e.trenza) pon('P-17a', e.u1 - 170, 1); else if (e.tipo === 'acel') pon('R-1', e.u0 - 12, 1, { ramal: e.nombre }); if (e.tipo === 'decel' && e.nombre === 'frenado') pon('S-16', e.u0 - e.cuna * 0.6, 1); else if (e.tipo === 'decel') pon('salida', e.trenza ? e.u1 - 60 : e.u0 - e.cuna - 40, 1); if (e.tipo === 'bus') pon('S-19', e.u1, 1); }
  if (pierde) pon(pierde.carril === 1 ? 'P-17a' : 'P-17b', pierde.u0 - 150, 1);      // estrechamiento por la derecha / por la izquierda
  if (viento) pon('P-29', (viento.zona ? viento.zona[0] : -vista) - 60, 1);
  if (rasante) { pon('P-50', rasante.u - 160, 1, { texto: 'cambio de rasante' }); if (!auto) pon('P-50', rasante.u + 160, -1, { texto: 'cambio de rasante' }); }
  const nSolas = senales.length;
  for (const x of c.senales || []) pon(x.tipo, x.u, x.s === -1 ? -1 : 1, { texto: x.texto, panel: x.panel, textoPanel: x.textoPanel, obra: x.obra, izq: x.izq, lat: x.lat, bajo: x.bajo });      // ver senales.js
  if (c.sinSenales) for (let i = senales.length - 1; i >= 0; i--) if (i < nSolas && c.sinSenales.includes(senales[i].tipo)) senales.splice(i, 1);      // sinSenales: ['P-17', …] quita las que se ponen solas

  const mitad = Math.max(pavDer(0, 1), pavDer(0, -1));
  // --- obstáculos fijos junto a la vía (o en ella, con «lat»): se dibujan y se puede chocar contra ellos ---
  const MED_OBS = { farola: [0.3, 0.3, 0.9], muro: [8, 0.4, 1.2], bolardo: [0.25, 0.25, 0.3], quitamiedos: [16, 0.3, 0.6], arbol: [0.5, 0.5, 1.8], tronco: [0.6, 7.5, 0], roca: [0.9, 0.8, 0.6] };   // largo, ancho y a cuánto del borde, si la escena no lo dice
  const obstaculos = (c.obstaculos || []).map((o, i) => {
    const tipo = MED_OBS[o.tipo] ? o.tipo : 'bolardo', m = MED_OBS[tipo], sO = o.lado === -1 || o.lado === 'izq' ? -1 : 1;
    const largo = o.largo ?? m[0], ancho = o.ancho ?? m[1], nP = Math.max(1, Math.ceil(largo / 4)), Lp = largo / nP, piezas = [];
    const latEn = u => o.lat != null ? o.lat : -sO * (pavDer(u, sO) + (o.fuera ?? m[2]) + ancho / 2);
    for (let j = 0; j < nP; j++) { const u = o.u - largo / 2 + (j + 0.5) * Lp, q = xy(u, latEn(u)); piezas.push({ u, x: q[0], y: q[1], h: q[2], L: Lp, W: ancho }); }
    return { id: o.id || tipo + (i + 1), tipo, u: o.u, lat: latEn(o.u), lado: sO, largo, ancho, piezas, especie: o.especie, ...(o.talla ? { talla: o.talla } : {}) };
  });
  // --- relieve: altura de la calzada en cada estación (0 si la vía es llana). Sube con «pendiente», con «cuesta» (% hacia +u, solo relieve,
  //     sin señales ni prioridad) y hace una loma en el cambio de «rasante». Nada de esto cambia la simulación: solo el dibujo. ---
  const cuesta = pendiente ? pendiente.sube * pendiente.pct : (typeof c.cuesta === 'number' ? c.cuesta : 0);
  const LC = c.cuestaLargo ?? 110;            // cuestaLargo: a cuántos metros del centro se empieza a allanar (110); con un puerto, 300 o más
  const relieve = !!(cuesta || rasante || vaguada);
  const alto = u => {
    let h = 0;
    if (cuesta) h += Math.abs(cuesta) / 100 * LC * (1 + Math.tanh(Math.sign(cuesta) * u / LC));   // nunca por debajo del llano de alrededor; se allana lejos
    if (rasante) { const d = (u - rasante.u) / 90; h += 4 * Math.exp(-d * d); }
    if (vaguada) { const d = (u - vaguada.u) / vaguada.ancho; h += vaguada.hondo * (1 - Math.exp(-d * d)); }
    return h;
  };
  const recta = frenado && !curvas.length;      // en una recta, el punto más cercano del eje sale directo
  const uDe = (x, y) => {                      // estación del eje más cercana al punto (x, y)
    if (recta) { latSg = y; latDe = Math.abs(y); rumboDe = 0; return uSg = x; }
    let m = 0, dm = Infinity;
    for (let i = 0; i < nE; i += 4) { const d = (EX[i] - x) ** 2 + (EY[i] - y) ** 2; if (d < dm) { dm = d; m = i; } }
    for (let i = Math.max(0, m - 4); i <= Math.min(nE - 1, m + 4); i++) { const d = (EX[i] - x) ** 2 + (EY[i] - y) ** 2; if (d < dm) { dm = d; m = i; } }
    latSg = -(x - EX[m]) * Math.sin(EH[m]) + (y - EY[m]) * Math.cos(EH[m]); latDe = Math.abs(latSg); rumboDe = EH[m];
    return uSg = m - i0 + (x - EX[m]) * Math.cos(EH[m]) + (y - EY[m]) * Math.sin(EH[m]);
  };
  let latDe = 0, latSg = 0, uSg = 0, rumboDe = 0;       // del último punto mirado con uDe: distancia al eje, la misma con signo (izquierda +) y rumbo del eje allí
  // altura del suelo en el punto (x, y) del plano: lejos de la carretera baja hasta el llano de alrededor (entera hasta 90 m del eje; nada a partir de 300 m)
  const R_LLENO = 90, R_NADA = 300;
  // lo que se levanta el lecho de frenado sobre la carretera: sube poco a poco y baja en talud a los dos lados
  const lecho = (u, lat) => { const F = frenado; if (!F || lat > 0 || u < F.a - 20 || u > F.b + 46) return 0; const d = -lat, pav = pavDer(u, 1), dc = derExtra(F.e, Math.min(u, F.b)), i = Math.max(pav + 0.3, dc - F.w / 2 - 0.3), o = dc + F.w / 2 + 1.2; return F.sube * sstep((u - F.a - 22) / (F.b - F.a - 22)) * (1 - sstep((u - F.b - 6) / 38)) * sstep((d - pav - 0.2) / Math.max(0.5, i - pav - 0.2)) * (1 - sstep((d - o) / 17)); };
  const alturaBase = (x, y) => { const u = uDe(x, y), k = Math.max(0, Math.min(1, (R_NADA - latDe) / (R_NADA - R_LLENO))); return alto(u) * k * k * (3 - 2 * k); };      // sin lo que se levanta el lecho
  const alturaEn = (x, y) => { if (!relieve) return 0; if (frenado) { const h = alturaBase(x, y); return h + lecho(uSg, latSg); } const h = alto(uDe(x, y)), k = Math.max(0, Math.min(1, (R_NADA - latDe) / (R_NADA - R_LLENO))); return h * k * k * (3 - 2 * k); };
  // relieveEn(x, y) → [altura, pendiente hacia x, pendiente hacia y]: para subir cada vértice del suelo e inclinar su normal
  const relieveEn = (x, y) => {
    if (!relieve) return [0, 0, 0];
    if (frenado) { const h = alturaEn(x, y); return [h, (alturaEn(x + 0.4, y) - alturaEn(x - 0.4, y)) / 0.8, (alturaEn(x, y + 0.4) - alturaEn(x, y - 0.4)) / 0.8]; }
    const u = uDe(x, y), sg = latSg < 0 ? -1 : 1, c = Math.cos(rumboDe), sn = Math.sin(rumboDe), A = alto(u), dA = alto(u + 0.5) - alto(u - 0.5);
    const k = Math.max(0, Math.min(1, (R_NADA - latDe) / (R_NADA - R_LLENO))), F = k * k * (3 - 2 * k), dF = k > 0 && k < 1 ? -6 * k * (1 - k) / (R_NADA - R_LLENO) : 0;
    return [A * F, dA * F * c - A * dF * sg * sn, dA * F * sn + A * dF * sg * c];
  };
  const cabeceoEn = (x, y, h) => {             // cuánto levanta el morro (rad) un vehículo en (x, y) con rumbo h
    if (!relieve) return 0;
    if (frenado) { const c = Math.cos(h) * 1.5, s = Math.sin(h) * 1.5; return Math.atan((alturaEn(x + c, y + s) - alturaEn(x - c, y - s)) / 3); }
    const u = uDe(x, y); return Math.atan((alto(u + 1) - alto(u - 1)) / 2) * Math.cos(h - eje(u)[2]);
  };
  // hondo: { u0, u1, H, trans }: la vía pasa por un viaducto y el terreno baja H metros entre u0 y u1 (vía recta). hueco: { u0, u1, s, fuera }: sin terreno en ese
  // rectángulo, al lado s de la vía (lo pone la escena en sus piezas). pisos: [{ u0, u1, d0, d1, h0, h1 }]: suelo a otra altura (de h0 en d0 a h1 en d1, der en el sentido +)
  const valle = c.hondo ? u => { const q = c.hondo, T = q.trans ?? 60; return q.H * sstep(Math.min(u - q.u0, q.u1 - u) / T); } : null;
  const enPiso = c.pisos ? (x, y) => { const u = uDe(x, y), d = -latSg; for (const q of c.pisos) if (u >= q.u0 && u <= q.u1 && d >= q.d0 && d <= q.d1) return q.h0 + ((q.h1 ?? q.h0) - q.h0) * (d - q.d0) / Math.max(1e-6, q.d1 - q.d0); return 0; } : null;
  return {
    tipo: 'tramo', clase, auto, urb, N: n[0], n, w, lat0, arcen, arcenIzq, mediana, acera, vmax, firme, mu, noche: !!c.noche, viento, vista, L,
    Rout: lim(c.encuadre ?? vista * 0.5, 25, 140), R0: Math.max(3, Math.min(mitad, 12)), largo: 60, L0: 10, brazos: 0,
    eje, xy, der, bordeDer, bordeBase, bordeIzq, pavDer, enCalzada, finCarril, anchoExtra, derExtra, perdido, tE, tO,
    relieve, alto, uDe, ulDe: (x, y) => { const u = uDe(x, y); return [u, latDe, -latSg]; }, alturaEn, relieveEn, cabeceoEn, altura: relieve ? alturaEn : null, obstaculos,
    cintas: c.cintas ? creaCintas(c.cintas) : null, obra, paso, pendiente, cuesta, luzObra, reservado, trasvase, enTrasvase, reversible, enPasoReservado, separa, sepContinua, central, arcenMotos,
    ...(frenado ? { frenado, lecho, alturaBase } : {}), ...(PN ? { pasoNivel: PN } : {}), ...(tunel ? { tunel, enTunel } : {}), ...(vaguada ? { vaguada } : {}), ...(sinPlantas ? { sinPlantas } : {}),
    extras, ramales, pierde, estrecho, bici, hayBici, curvas, rasante, zonas, pasos, senales, tramosLinea, linea, cruzable, puedeAdelantar, seVen, vision,
    ...(c.sinLineas ? { sinLineas: c.sinLineas } : {}), ...(c.marcas ? { marcas: c.marcas } : {}), ...(c.sinHitos ? { sinHitos: true } : {}),
    ...(c.bordes ? { bordes: c.bordes } : {}), ...(c.sinBionda ? { sinBionda: true } : {}),      // cunetas, taludes, zanjas e isletas, y quitar las vallas de siempre (barreras.js)
    ...(c.hondo ? { hondo: { trans: 60, ...c.hondo, baja: valle } } : {}), ...(c.hueco ? { hueco: c.hueco } : {}), ...(c.pisos && !relieve ? { altura: enPiso, alturaEn: enPiso } : {}),
  };
}

// ---------- Lo pintado y las superficies (en coordenadas de la vía; las dibuja suelo_tramo.js) ----------
// bandasTramo(g) → [{ mat, u0, u1, a(u), b(u) }]  superficies entre dos líneas laterales (lat): 'asfalto' | 'acera' | 'mediana' | 'bici' | 'aparca'
export function bandasTramo(g) {
  const B = [], { L, lat0, arcenIzq, acera } = g;
  if (g.auto) {
    { let u = -L; for (const q of [...(g.trasvase || []), null]) {      // la mediana, cortada en los pasos abiertos (que van asfaltados)
      const fin = q ? q.u0 : L; if (fin > u) B.push({ mat: 'mediana', u0: u, u1: fin, a: () => -(lat0 - arcenIzq), b: () => lat0 - arcenIzq });
      if (q) { B.push({ mat: 'asfalto', u0: q.u0, u1: q.u1, a: () => -(lat0 - arcenIzq), b: () => lat0 - arcenIzq }); u = q.u1; } } }
    B.push({ mat: 'asfalto', u0: -L, u1: L, a: u => -g.pavDer(u, 1), b: () => -(lat0 - arcenIzq) });
    B.push({ mat: 'asfalto', u0: -L, u1: L, a: () => lat0 - arcenIzq, b: u => g.pavDer(u, -1) });
  } else { let u0 = -L; const a = u => -g.pavDer(u, 1), b = u => g.pavDer(u, -1); for (const q of (g.bordes || []).filter(q => q.tipo === 'zanja').sort((p, q) => p.u0 - q.u0)) { B.push({ mat: 'asfalto', u0, u1: q.u0, a, b }, { mat: 'asfalto', u0: q.u0, u1: q.u1, a, b: () => -q.der1 }, { mat: 'asfalto', u0: q.u0, u1: q.u1, a: () => -q.der0, b }); u0 = q.u1; } B.push({ mat: 'asfalto', u0, u1: L, a, b }); }      // con una zanja (via.bordes), el hueco
  for (const r of g.ramales) B.push({ mat: 'asfalto', u0: r.u0, u1: r.u1, a: u => -(g.derExtra(r.e, u) + r.e.w / 2 + 1), b: u => -Math.max(g.derExtra(r.e, u) - r.e.w / 2 - 0.6, g.bordeDer(u, 1) - 0.1) });
  if (acera > 0) { B.push({ mat: 'acera', u0: -L, u1: L, a: u => -(g.pavDer(u, 1) + acera), b: u => -g.pavDer(u, 1) }); B.push({ mat: 'acera', u0: -L, u1: L, a: u => g.pavDer(u, -1), b: u => g.pavDer(u, -1) + acera }); }
  if (g.bici) for (const s of [1, -1]) if (g.hayBici(s)) B.push({ mat: 'bici', u0: -L, u1: L, a: u => -s * (g.bordeDer(u, s) + 0.3 + g.bici.ancho), b: u => -s * (g.bordeDer(u, s) + 0.3) });
  return B;
}
// marcasTramo(g) → lista de marcas viales:
//   { k: 'linea', lat: número o función de u, u0, u1, an: ancho, tr: [trazo, vano] o null, col: 'b' (blanco) | 'a' (amarillo), fase }
//   { k: 'poli', pts: [[u, lat], …], col }   relleno (flechas, franjas del paso de peatones, cebreados)
// Medidas orientativas (anexo I del RGC, catálogo vigente): discontinua de autovía M-1.1 (5 + 12 m), de convencional M-1.2 (4 + 8,5 m),
// urbana M-1.3 (2 + 5,5 m), de preaviso M-1.9 (3,5 + 1,5 m), de carriles de aceleración y deceleración M-1.6 / M-1.7 (1 + 1 m).
export function marcasTramo(g) {
  const M = [], { L, w, lat0, n, auto, urb } = g;
  const disc = auto ? [5, 12] : urb ? [2, 5.5] : [4, 8.5], an = auto ? 0.15 : 0.1, anB = auto ? 0.2 : 0.15;
  const lin = (lat, u0, u1, x = {}) => { if (u1 > u0) M.push({ k: 'linea', lat, u0, u1, an, tr: null, col: 'b', fase: 0, ...x }); };
  const poli = (pts, col = 'b') => M.push({ k: 'poli', pts, col });
  // tramos de u en los que NO hay un carril añadido abierto junto al carril 1 (ahí va la línea de borde normal; donde lo hay, la de trazos cortos)
  const EX = g.extras.flatMap(e => e.partes || [e]);      // el carril de trenzado se pinta como una entrada y una salida
  const abiertos = EX.map(e => (e.tipo === 'acel' ? [e.u0, e.u1 + e.cuna] : e.tipo === 'decel' ? [e.u0 - e.cuna, e.u1] : [e.u0 - e.cuna, e.u1 + e.cuna])).sort((a, b) => a[0] - b[0]);
  { // bordes del sentido + : la línea de borde de los carriles de siempre, cortada donde hay carril añadido, y la de fuera de cada añadido
    let u = -L; const base = x => -(lat0 + n[0] * w - (g.pierde && g.pierde.carril === 1 ? w * g.perdido(x) : 0)), est = x => { const t = g.tE(x); return t > 0 ? -g.bordeDer(x, 1) : base(x); };
    for (const [a, b] of abiertos) { lin(est, u, a, { an: anB }); u = b; }
    lin(est, u, L, { an: anB });
    for (const e of EX) {
      const a = e.tipo === 'acel' ? e.u0 - e.ramal : e.u0 - e.cuna, b = e.tipo === 'decel' ? (e.nombre === 'frenado' && g.frenado ? g.frenado.a : e.u1 + e.ramal) : e.u1 + e.cuna;      // en el carril de frenado, las rayas acaban donde empieza la grava
      const ac = e.tipo === 'acel', corta = (x, k) => (e.tope ? (ac ? Math.max(x, e.u0 - e.tope[k]) : Math.min(x, e.u1 + e.tope[k])) : x);      // tope: el ramal acaba en otra calzada y sus líneas llegan hasta ahí
      lin(x => -(x < e.u0 && e.tipo === 'acel' ? g.derExtra(e, x) + e.w / 2 : x > e.u1 && e.tipo === 'decel' ? g.derExtra(e, x) + e.w / 2 : g.bordeDer(x, 1)), ac ? corta(a, 1) : a, ac ? b : corta(b, 1), { an: anB });
      // separación con el carril 1: trazos cortos y gruesos; en el ramal, la línea izquierda del ramal (que cierra la nariz)
      const sep = x => -(g.estrecho && e.tipo === 'apartadero' ? g.bordeBase(x, 1) : lat0 + n[0] * w);
      if (e.tipo === 'aparca') lin(sep, e.u0, e.u1, { tr: [1, 1] });
      else if (e.tipo === 'bus' || e.tipo === 'apartadero') lin(sep, e.u0 - e.cuna, e.u1 + e.cuna, { tr: [1, 1], an: 0.15 });
      else if (e.sigue && !e.trenza) lin(sep, e.u0, e.u1, { tr: disc });      // carril que se queda: la línea de siempre entre carriles
      else lin(sep, e.tipo === 'acel' ? e.u0 : e.u0 - e.cuna, e.tipo === 'decel' ? e.u1 : e.u1 + e.cuna, { tr: [1, 1], an: auto ? 0.3 : 0.2 });
      if (e.tipo === 'acel' || e.tipo === 'decel') {
        const r0 = e.tipo === 'acel' ? e.u0 - e.ramal : e.u1, r1 = e.tipo === 'acel' ? e.u0 : e.nombre === 'frenado' && g.frenado ? g.frenado.a : e.u1 + e.ramal, izq = x => -(g.derExtra(e, x) - e.w / 2);
        lin(izq, ac ? corta(r0, 0) : r0, ac ? r1 : corta(r1, 0), { an: anB });
        // cebreado de la nariz (M-7.1b): rayas entre el borde de la autovía y el del ramal, donde aún están a menos de 4,5 m
        const sg = e.tipo === 'acel' ? -1 : 1, uN = e.tipo === 'acel' ? e.u0 : e.u1;
        for (let d = 6; d < 120; d += 4) {
          const x = uN + sg * d, a0 = lat0 + n[0] * w + 0.25, a1 = Math.min(g.derExtra(e, x) - e.w / 2 - 0.25, g.frenado && e === g.frenado.e && x > g.frenado.a - 6 ? Math.min(g.derExtra(e, x) - e.w / 2 - 1, g.pavDer(x, 1) - 0.2) : 1e9);
          if (a1 - a0 < (g.frenado && e === g.frenado.e ? 1.3 : 0.5)) continue; if (a1 - a0 > 4.5 || (g.frenado && e === g.frenado.e && x > g.frenado.a + 34)) break;
          poli([[x, -a0], [x + sg * 1.0, -a0], [x + sg * (1.0 + (a1 - a0) * 0.8), -a1], [x + sg * (a1 - a0) * 0.8, -a1]]);
        }
      }
      if (e.tipo === 'aparca') for (let x = e.u0; x <= e.u1 + 0.01; x += 5.5) { const xa = Math.max(e.u0, x - 0.06), xb = Math.min(e.u1, x + 0.06); poli([[xa, -(lat0 + n[0] * w)], [xb, -(lat0 + n[0] * w)], [xb, -(lat0 + n[0] * w + e.w)], [xa, -(lat0 + n[0] * w + e.w)]]); }      // (la primera y la última raya, sin salirse del aparcamiento)
      if (e.tipo === 'bus') { // zigzag amarillo (M-7.9) a lo largo de la parada
        const a0 = lat0 + n[0] * w + 0.5, a1 = a0 + e.w - 1; let k = 0;
        for (let x = e.u0; x < e.u1 - 2; x += 3, k++) { const ya = k % 2 ? a1 : a0, yb = k % 2 ? a0 : a1; poli([[x, -ya - 0.07], [x + 3, -yb - 0.07], [x + 3, -yb + 0.07], [x, -ya + 0.07]], 'a'); }
      }
      if (e.sigue) { if (!e.trenza) for (const d of [140, 90, 40]) flecha(M, e.u1 - d, -(lat0 + n[0] * w + e.w / 2), -1, 0.28); }
      else if (e.tipo === 'acel') for (const f of [0.45, 0.8]) flecha(M, e.u0 + (e.u1 - e.u0) * f, -(lat0 + n[0] * w + e.w / 2), -1, 0.28);   // flechas de fin de carril (M-5.4b)
    }
  }
  // borde del otro lado y, en autovía, bordes interiores
  lin(x => g.bordeDer(x, -1), -L, L, { an: anB });
  if (auto) { let u = -L; for (const q of [...(g.trasvase || []), { u0: L, u1: L }]) { lin(x => -g.bordeIzq(x, 1), u, q.u0, { an: anB }); lin(() => lat0, u, q.u0, { an: anB }); u = q.u1; } }
  // separación entre carriles del mismo sentido
  for (const s of [1, -1]) for (let j = 1; j < (s > 0 ? n[0] : n[1]); j++) {
    const lat = -s * (lat0 + j * w), cortes = g.estrecho ? [[-L, g.estrecho.u0 - g.estrecho.trans], [g.estrecho.u1 + g.estrecho.trans, L]] : [[-L, L]];
    for (const [a, b] of cortes) {
      if (s > 0 && g.pierde && ((g.pierde.carril === 1 && j === n[0] - 1) || (g.pierde.carril !== 1 && j === 1))) { lin(lat, a, Math.min(b, g.pierde.u0), { tr: disc }); continue; }
      if (s > 0 && g.reversible) { lin(lat + 0.1, a, b, { tr: disc }); lin(lat - 0.1, a, b, { tr: disc });      // carril reversible: doble discontinua a cada lado (M-1.4) y flechas de dos puntas (M-5.1h)
        for (let u = Math.ceil((a + 40) / 90) * 90; u < b - 40; u += 90) { const y = lat + w / 2; poli([[u - 1.3, y - 0.08], [u + 1.3, y - 0.08], [u + 1.3, y + 0.08], [u - 1.3, y + 0.08]]); for (const q of [1, -1]) poli([[u + q * 1.3, y - 0.4], [u + q * 2.8, y], [u + q * 1.3, y + 0.4]]); } continue; }
      if (s > 0 && g.reservado && j === (g.reservado.carril > 1 ? n[0] - g.reservado.carril + 1 : n[0] - 1)) {      // carril reservado: continua gruesa (M-2.4) y, donde se puede cruzar, discontinua gruesa
        const R = g.reservado, r0 = Math.max(a, R.u0), r1 = Math.min(b, R.u1), p = R.paso;
        lin(lat, a, r0, { tr: disc }); lin(lat, r1, b, { tr: disc });
        if (p) { lin(lat, r0, Math.min(r1, p[0]), { an: 0.3 }); lin(lat, Math.max(r0, p[0]), Math.min(r1, p[1]), { an: 0.3, tr: [1, 1] }); lin(lat, Math.max(r0, p[1]), r1, { an: 0.3 }); } else lin(lat, r0, r1, { an: 0.3 });
        continue;
      }
      if (s > 0 && g.separa) { let desde = a; for (const [hasta, tipo] of g.separa) { const h = Math.min(b, hasta); if (h > desde) { lin(lat, desde, h, tipo === 'continua' ? {} : { tr: disc }); desde = h; } } if (desde < b) lin(lat, desde, b, { tr: disc }); continue; }
      lin(lat, a, b, { tr: disc });
    }
  }
  // rótulo BUS en el carril reservado, cada 60 m (letras alargadas, hechas con rectángulos, para leerlas desde el coche)
  if (g.reservado) {
    const R = g.reservado, latC = -(lat0 + (n[0] - R.carril + 0.5) * w), LET = { B: ['##.', '#.#', '##.', '#.#', '##.'], U: ['#.#', '#.#', '#.#', '#.#', '###'], S: ['###', '#..', '###', '..#', '###'] };
    if (R.tipo === 'vao') for (let u = Math.ceil(Math.max(R.u0, -L + 30) / 60) * 60 - 20; u < Math.min(R.u1, L - 30) - 5; u += 60) {      // rombo alargado (M-6.16), cada 60 m: cuatro lados
      const a = g.auto ? 3.6 : 2.4, b = g.auto ? 0.9 : 0.62, k = 0.68, uc = u + a;
      for (const [sx, sy] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) poli([[uc + sx * a, latC], [uc, latC + sy * b], [uc, latC + sy * b * k], [uc + sx * a * k, latC]]);
    }
    const cw = 0.24, ch = 0.8, sepL = 0.2, ancho = 3 * (3 * cw) + 2 * sepL;
    if (R.tipo === 'bus') for (let u = Math.ceil(Math.max(R.u0, -L + 30) / 60) * 60 - 20; u < Math.min(R.u1, L - 30) - 5; u += 60) {
      if (R.paso && u > R.paso[0] - 6 && u < R.paso[1] + 2) continue;
      [...R.tipo.toUpperCase()].slice(0, 3).forEach((letra, i) => {
        const F = LET[letra]; if (!F) return;
        const izq = latC + ancho / 2 - i * (3 * cw + sepL);            // borde izquierdo de la letra (lat mayor = más a la izquierda de quien la lee)
        F.forEach((fila, r) => [...fila].forEach((c, k) => { if (c !== '#') return; const l1 = izq - k * cw, l0 = l1 - cw, u1 = u + (5 - r) * ch, u0 = u1 - ch; poli([[u0, l0], [u1, l0], [u1, l1], [u0, l1]]); }));
      });
    }
  }
  // cebreado donde se pierde un carril por la izquierda y flechas de fin de carril (M-5.4)
  if (g.pierde) {
    const p = g.pierde, izq = p.carril !== 1, latC = -(izq ? lat0 + w / 2 : lat0 + (n[0] - 0.5) * w);
    for (const d of [140, 90, 40]) flecha(M, p.u0 - d, latC, izq ? 1 : -1, 0.28);
    if (izq) for (let x = p.u0 + 6; x < p.u0 + p.cuna + 60; x += 5) { const a = w * g.perdido(x) - 0.3; if (a > 0.5) poli([[x, -(lat0 + 0.25)], [x + 1, -(lat0 + 0.25)], [x + 1 + a * 0.8, -(lat0 + a)], [x + a * 0.8, -(lat0 + a)]]); }
  }
  // eje de las vías de doble sentido
  if (!auto) for (const t of g.tramosLinea) {
    // en el estrechamiento no hay línea de eje
    const trozos = g.estrecho ? [[t.u0, Math.min(t.u1, g.estrecho.u0 - g.estrecho.trans)], [Math.max(t.u0, g.estrecho.u1 + g.estrecho.trans), t.u1]] : [[t.u0, t.u1]];
    for (const [a, b] of trozos) {
      if (t.tipo === 'discontinua') lin(0, a, b, { tr: disc });
      else if (t.tipo === 'preaviso') lin(0, a, b, { tr: urb ? [2, 1] : [3.5, 1.5] });
      else if (t.tipo === 'continua') lin(0, a, b);
      else if (t.tipo === 'doble') { lin(0.1, a, b); lin(-0.1, a, b); }
      else if (t.tipo === 'reversible') { lin(0.1, a, b, { tr: disc }); lin(-0.1, a, b, { tr: disc }); }
      else if (t.tipo === 'mixta+') { lin(0.1, a, b); lin(-0.1, a, b, { tr: disc }); }
      else if (t.tipo === 'mixta-') { lin(-0.1, a, b); lin(0.1, a, b, { tr: disc }); }
    }
  }
  // flechas de retorno (M-5.5): antes de que la línea deje de poder cruzarse, para el sentido al que se le acaba
  if (!auto) for (const s of [1, -1]) for (let i = 0; i < g.tramosLinea.length; i++) {
    const t = g.tramosLinea[i], sig = g.tramosLinea[i + s];
    if (!sig || !g.cruzable(t.tipo, s) || g.cruzable(sig.tipo, s) || t.tipo === 'ninguna') continue;
    const fin = s > 0 ? t.u1 : t.u0;
    for (const d of [18, 48, 78]) if (d < t.u1 - t.u0) flecha(M, fin - s * d, -s * 0.75, 1, 0.2, s);
  }
  // pasos de peatones (M-4.3) con su línea de detención (M-4.1)
  for (const p of g.pasos) {
    const a = -g.bordeDer(p.u, 1), b = g.bordeDer(p.u, -1);
    for (let y = a + 0.5; y < b - 0.3; y += 1) if (!auto || Math.abs(y) > lat0) poli([[p.u - p.ancho / 2, y - 0.25], [p.u + p.ancho / 2, y - 0.25], [p.u + p.ancho / 2, y + 0.25], [p.u - p.ancho / 2, y + 0.25]]);
    for (const s of [1, -1]) { const x = p.u - s * (p.ancho / 2 + 0.9), y0 = -s * (lat0 + 0.1), y1 = -s * (g.bordeDer(p.u, s) - 0.1); poli([[x - 0.2, y0], [x + 0.2, y0], [x + 0.2, y1], [x - 0.2, y1]]); }
  }
  // carril bici: línea que lo separa
  if (g.bici) for (const s of [1, -1]) if (g.hayBici(s)) { lin(x => -s * (g.bordeDer(x, s) + 0.3), -L, L, { an: 0.1 }); lin(x => -s * (g.bordeDer(x, s) + 0.3 + g.bici.ancho), -L, L, { an: 0.1 }); }
  if (g.sinLineas) {      // trozos sin pintar: cada raya, cortada en ellos (los trazos siguen donde caían)
    const S = []; for (const m of M) {
      if (m.k !== 'linea') { if (!g.sinLineas.some(([a, b, l0]) => l0 == null && m.pts.some(p => p[0] > a && p[0] < b))) S.push(m); continue; }
      let T = [[m.u0, m.u1]]; const en = u => (typeof m.lat === 'function' ? m.lat(u) : m.lat); for (const [a, b, l0, l1] of g.sinLineas) if (l0 == null || (en((a + b) / 2) > l0 && en((a + b) / 2) < l1)) T = T.flatMap(([x, y]) => (b <= x || a >= y ? [[x, y]] : [...(a > x ? [[x, a]] : []), ...(b < y ? [[b, y]] : [])]));
      for (const [x, y] of T) if (y - x > 0.05) S.push({ ...m, u0: x, u1: y });
    }
    M.length = 0; M.push(...S);
  }
  if (g.marcas) for (const m of g.marcas) M.push({ an, tr: null, col: 'b', fase: 0, ...m });
  const Lo = (g.bordes || []).find(q => q.tipo === 'losa'); if (Lo) return M.flatMap(m => (m.k !== 'linea' ? (m.pts.some(p => p[0] > Lo.u0 && p[0] < Lo.u1) ? [] : [m]) : [{ ...m, u1: Math.min(m.u1, Lo.u0) }, { ...m, u0: Math.max(m.u0, Lo.u1) }].filter(q => q.u1 > q.u0)));      // la explanada tapa lo pintado
  return M;
}
// Flecha pintada en el carril: punta hacia el sentido s y torcida hacia «hacia» (1 = a la derecha de quien la mira, −1 = a la izquierda).
function flecha(M, u, lat, hacia, ancho, s = 1) {
  const P = (a, b) => [u + s * a, lat - s * hacia * b];        // a: hacia delante; b: hacia el lado al que apunta
  // astil recto de 3 m y punta torcida
  M.push({ k: 'poli', col: 'b', pts: [P(0, -ancho / 2), P(3, -ancho / 2), P(4.6, 0.75 - ancho / 2), P(4.6, 0.75 + ancho / 2), P(2.9, ancho / 2), P(0, ancho / 2)] });
  M.push({ k: 'poli', col: 'b', pts: [P(4.1, 0.2), P(5.9, 1.25), P(4.5, 1.25)] });
}

// ---------- Simulación ----------
// Actor: { id, nombre, tipo, color, reserva: tipo que se usa si «tipo» todavía no está en TIPOS (si no se da, se simula con medidas de reserva),
//   sentido: 1 | -1,  carril: 1 | 2 | 1.5 | 'acel' | 'arcen' | 'contrario'…,  orilla: metros hacia la derecha dentro del carril (negativo, a la izquierda),
//   der: metros a la derecha del eje (en vez de carril),  u: estación al empezar,  v: km/h al empezar,  vel: km/h de crucero,  parado: true,
//   t0: segundos de retraso,  distancia: segundos que deja con el de delante (2),  hueco0: metros que deja al parar detrás de otro (2,5),  alcance: metros a los que empieza a ver a los de delante (o [[desde el segundo, metros], …]),  reac: segundos que tarda en reaccionar (0,8),
//   luz: 'emerg' | 'izq' | 'der' (intermitentes puestos desde el principio),  averiado: true (vehículo inmovilizado: art. 88.1),
//   dentro: id = sube o baja de ese vehículo (no cuenta como golpe estar dentro de él),
//   camino: [[u, der], …] para peatones y animales (van de punto a punto a «vel» km/h, con «cuando» para empezar; der en el marco del sentido +),
//   tFrente / tPeligro: segundos antes del encuentro a los que empieza a frenar (5) y frena a fondo (2,5) si le viene uno de frente por su sitio,
//   y, para las versiones «mal»: atento: false (no frena por nadie), cede: false (no cede en pasos ni estrechamientos), semaforo: false (se salta el de obra),
//   saltaVia: true (entra en el paso a nivel aunque no deba), bloquea: true (entra en él aunque al otro lado no quepa), facilita: false (no colabora cuando lo adelantan), manos: segundos que tarda en corregir el viento (0,6), exceso: true (no respeta el límite),
//   plan: [ paso, paso… ]  (se hacen en orden; cada uno empieza cuando se cumple su «cuando») }
//   ordenes: [{ u, v }] = al pasar por u se pone a v km/h, o [{ u, seg }] = se detiene en u esos segundos (van aparte del plan)
// Paso: { cuando: { u, t, tras: 'B:suceso', mas: seg, cerca: ['B', m], lejos: ['B', m], delante: ['B', m] (le saco m metros), pasa: 'B' (B me ha pasado), parado: 'B', libre: { carril, det, del } },
//         haz: 'carril' | 'adelanta' | 'vel' | 'para' | 'frena' | 'atras' | 'luces', …, suceso: nombre del suceso al empezar, sucesoFin: al acabar }
//   carril:   { a: carril de destino, orilla, dur, int: false = sin intermitente, avisa: seg de intermitente antes de moverse (1,5),
//               cede: false = no espera hueco, hueco: { del, det } (1 = normal), ajusta: true = acomoda la velocidad para encontrar hueco,
//               sigue: true = pasa al paso siguiente sin esperar a terminar el desplazamiento }
//   adelanta: { a: 'B' o ['B', 'C'], por: carril por el que pasa ('contrario' o el de la izquierda), lateral: metros de separación lateral
//               (en vez de cambiar de carril entero), vel: km/h mientras adelanta, vuelve: metros de hueco al volver (false = no vuelve),
//               mira: false = sale sin comprobar nada (o { linea, vision, frente, atras, delante, hueco } para quitar comprobaciones sueltas),
//               despues: km/h a los que se queda al volver, vuelveA: carril al que vuelve, dur / durVuelta: segundos de cada desplazamiento,
//               desiste: false = no desiste aunque venga alguien, apura: km/h a los que se pone si viene alguien y no desiste, reintenta: false, avisa }
//   vel:      { v: km/h }       para: { u: estación donde detiene el morro | ya: true, dec, hasta: condición, seg }   (sin «hasta» ni «seg» se queda parado)
//   ruta:     { p: [[u, der, alto = 0, km/h], …], v: km/h, int: 'izq' | 'der', para: true, sigue: true }   curva suave por esos puntos (der, en el marco del sentido +), por donde no hay carril:
//               un enlace, una gasolinera, una media vuelta. «alto»: metros sobre la calzada (un puente). No mira a nadie: los tiempos los pone la escena. para: se detiene al final;
//               sin ella, al acabar se queda con ese «der», o en el carril que diga «carril». atras: true = marcha atrás. fin: rumbo al acabar, en grados a la derecha del sentido +. mira: true = sí frena por quien lleve delante
//   frena:    { dec: m/s², hasta: km/h }      atras: { m: metros, v: km/h }      luces: { que: 'emerg' | 'izq' | 'der' | null }
// Sucesos: choque, frenazo, para, alcanza (tiene que aflojar por el de delante), cambiaN (cada cambio de carril), cedeCarril (espera hueco para cambiarse),
//   cede (ante un paso de peatones o un estrechamiento), afloja (el adelantado reduce porque hay peligro), deFrente (tiene que frenar porque le viene uno de frente por su carril), entra / sale (del estrechamiento), fuera (deja la zona de la escena);
//   del adelantamiento: espera, esperaLinea, esperaVision, esperaFrente, esperaAtras, esperaDelante, esperaHueco, intermitente, saleAdelantar, alLado, pasa,
//   vuelve, adelantado, desiste, detras, apura;   de las normas: pisaContinua, adelantaDerecha, pasaCerca, pasaRapido, exceso, porReservado, saltaRojo;
//   del paso a nivel: esperaTren, noCabe, cruzaVia, libraVia, saltaBarrera, sobreVia (se queda parado encima) y, con id 'tren', luces, baja, cerrado, llega, pasado, sube,
//   abierto;   del túnel: entraTunel, saleTunel, pegado, adelantaTunel;
//   del viento: tapado, rafaga, seDesvia;   de los peatones: cruza, llega;   marcha atrás: atras, atrasFin;   y los que nombre cada paso (suceso, sucesoFin).
export function simulaTramo(esc, variante, desf = {}) {
  const g = geomTramo({ ...esc.via, ...(variante.cond || {}), ...(esc.agarre > 0 ? { agarre: esc.agarre } : null) });
  const nT = Math.round((variante.dur || esc.dur || 24) / DT) + 1;
  const aLim = Math.min(7.5, g.mu * G), bConf = Math.min(2.2, aLim * 0.6);         // frenada máxima que da el firme y frenada cómoda
  const eventos = [];
  const evento = (t, tipo, a, extra) => { eventos.push({ t, tipo, id: a.d.id, ...extra }); (a.ocurrido[tipo] ??= t); };
  const una = (t, a, nombre, cond, extra) => { if (cond && !a.ev[nombre]) { a.ev[nombre] = 1; evento(t, nombre, a, extra); } };
  const latDe = a => -a.dir * a.der;
  const objetivo = a => (a.derFijo != null ? a.derFijo : g.der(a.carril, a.u, a.dir)) + a.orilla;

  const A = variante.actores.map(d0 => {
    const d = !TIPOS[d0.tipo] && d0.reserva && TIPOS[d0.reserva] ? { ...d0, tipo: d0.reserva } : d0;
    const T = medidasDe(d.tipo), din = d0.din ? { ...(DIN[d0.tipo] || DIN.turismo), acel: d0.din.ac } : DIN[d0.tipo] || DIN[d.tipo] || DIN.turismo, dir = d.sentido === -1 ? -1 : 1;
    const tope = Math.min(g.vmax, g.auto ? din.vA : din.vC), parado = !!d.parado;
    const vel = parado ? 0 : (d.vel ?? tope) / 3.6, v0 = parado || d.camino ? 0 : (d.v ?? d.vel ?? tope) / 3.6;
    const a = { d, T, din, dir, vel, v: v0, a: 0, u: (d.u ?? 0) - dir * v0 * ((d.t0 || 0) + (desf[d.id] || 0)), carril: d.carril ?? 1, orilla: d.orilla || 0, derFijo: d.der ?? null,
      W2: Math.max(T.W, T.rem ? T.rem.W : 0) / 2, Lf: T.L / 2, Lr: T.rem ? T.rem.eng + T.rem.L - T.rem.del + (T.rem.rem ? T.rem.rem.eng - T.rem.L / 2 + T.rem.rem.L - T.rem.rem.del : 0) : T.L / 2,      // (rem.rem: segundo remolque)
      r0: 0, q: 1, durLat: 3, dz: 0, vdz: 0, cmp: 0, om: d.firmeza ?? 1.4, maniobra: false,
      plan: d.plan || [], iPaso: 0, ps: null, tPlan: (d.plan && d.plan.length) || d.camino ? -1 : 0, luz: d.luz || null, int: null, atras: false, nCambios: 0, adel: null, cenido: false, peligro: false,
      orden: (d.ordenes || []).map(o => ({ ...o })), tOrd: d.ordenes && d.ordenes.length ? -1 : 0, vulnerable: VULNERABLES.includes(d0.tipo), inmovil: !!d.averiado, libre: !!d.camino, sc: 0, enMarcha: false,
      choque: -1, fin: false, ev: {}, ocurrido: {}, visto: {}, movs: [], sig: 0, rem: null, cedePaso: !!g.paso && d.cede !== false && d.atento !== false,
      S: new Float32Array(nT), V: new Float32Array(nT), AC: new Float32Array(nT), U: new Float32Array(nT), D: new Float32Array(nT), EMP: new Float32Array(nT), I: new Uint8Array(nT),
      PX: new Float64Array(nT), PY: new Float64Array(nT), PH: new Float64Array(nT), SG: new Float64Array(nT) };
    if (a.libre) { a.cam = d.camino.map(p => [p[0], p[1]]); a.u = a.cam[0][0]; a.der = a.cam[0][1]; a.dir = 1; a.derFijo = a.der; a.camL = [0]; for (let i = 1; i < a.cam.length; i++) a.camL.push(a.camL[i - 1] + hyp(a.cam[i][0] - a.cam[i - 1][0], a.cam[i][1] - a.cam[i - 1][1])); a.t0 = (d.t0 || 0) + (desf[d.id] || 0); }
    else a.der = objetivo(a);
    const p = g.xy(a.u, latDe(a));
    a.px = p[0]; a.py = p[1]; a.ph = wrap(p[2] + (a.dir < 0 ? PI : 0) + (d.giro || 0) * PI / 180);
    if (a.libre && a.cam.length > 1) { const q = g.xy(a.cam[1][0], -a.cam[1][1]); a.ph = Math.atan2(q[1] - p[1], q[0] - p[0]); }
    return a;
  });
  const porId = id => A.find(a => a.d.id === id);
  for (const a of A) preparaEstado(a, nT); const cargas = creaCargas(A, nT);      // frenos con temperatura y carga suelta (malestado_sim.js)
  const SUELOS_V = [...(esc.suelos || []), ...(variante.suelos || [])]; let kAhora = 0; const derrame = creaDerrame(g, esc, variante);

  // ---- condiciones de los pasos del plan ----
  const cumple = (a, c, t) => {
    if (c.t != null && t < c.t) return false;
    if (c.u != null && (a.u - c.u) * a.dir < 0) return false;
    if (c.tras != null) { const [id, tipo] = c.tras.split(':'), o = porId(id); const tt = o ? o.ocurrido[tipo] : undefined; if (tt == null || t < tt + (c.mas || 0)) return false; }
    if (c.cerca) { const o = porId(c.cerca[0]); if (!o || Math.abs(o.u - a.u) > c.cerca[1]) return false; }
    if (c.lejos) { const o = porId(c.lejos[0]); if (o && Math.abs(o.u - a.u) < c.lejos[1]) return false; }
    if (c.pasa) { const o = porId(c.pasa); if (o && !((o.u - a.u) * o.dir - (o.dir === a.dir ? o.Lr : o.Lf) > a.Lf)) return false; }
    if (c.delante) { const o = porId(c.delante[0]); if (o && (a.u - o.u) * a.dir - a.Lr - (o.dir === a.dir ? o.Lf : o.Lr) < c.delante[1]) return false; }
    if (c.parado) { const o = porId(c.parado); if (o && Math.abs(o.v) > 0.1) return false; }
    if (c.libre) { const dd = g.der(c.libre.carril ?? 1, a.u, a.dir); for (const j of A) { if (j === a || j.fin || Math.abs(latDe(j) + a.dir * dd) > a.W2 + j.W2 + 0.4) continue; const dj = (j.u - a.u) * a.dir; if (dj > -(c.libre.det ?? 100) && dj < (c.libre.del ?? 30)) return false; } }
    return true;
  };
  // ¿cabe a en la posición lateral derD? → null si cabe; si no, quien estorba
  const huecoEn = (a, derD, h = {}) => {
    const latD = -a.dir * derD; let peor = null;
    for (const j of A) {
      if (j === a || j.fin) continue;
      if (Math.min(Math.abs(latDe(j) - latD), Math.abs(-j.dir * objetivo(j) - latD)) > a.W2 + j.W2 + 0.4) continue;
      const dj = (j.u - a.u) * a.dir;
      if (j.dir === a.dir || j.libre) {
        if (dj >= 0) { if (dj - j.Lr - a.Lf < Math.max(2, (h.del ?? 1) * (2 + 0.4 * a.v + Math.max(0, a.v - j.v) * 2))) peor = j; }
        else if (-dj - a.Lr - j.Lf < Math.max(3, (h.det ?? 1) * (2 + 0.6 * Math.max(0, j.v) + Math.max(0, j.v - a.v) * 3))) peor = j;
      } else if (dj > 0 && g.seVen(a.u, j.u) && (dj - j.Lf - a.Lf) / Math.max(1, a.v + j.v) < (h.frente ?? 8)) peor = j;
    }
    return peor;
  };
  // empieza un desplazamiento lateral (cambio de carril o de sitio dentro del carril)
  const mueve = (a, carril, orilla, dur, derFijo = null) => {
    const suCarril = a.carril === carril && derFijo == null && a.derFijo == null && Math.abs(orilla) < 1.1;      // se arrima a un lado sin salirse de su carril
    a.carril = carril; a.orilla = orilla; a.derFijo = derFijo; a.obAnt = objetivo(a);
    if (a.movs.length && a.movs.at(-1).k1 == null) a.movs.at(-1).k1 = kAhora;
    a.r0 = a.der - a.obAnt - a.dz; a.movs.push({ k0: kAhora, k1: null, lado: a.r0 < 0 ? 'der' : 'izq', m: Math.abs(a.r0), suCarril });
    a.q = Math.abs(a.r0) < 0.02 ? 1 : 0; a.durLat = dur ?? lim(1.4 + 0.45 * Math.abs(a.r0), 1.8, 4.5); a.maniobra = a.q < 1; if (a.q >= 1) a.movs.at(-1).k1 = kAhora;
  };
  const vulnerableOInmovil = j => j.vulnerable || j.inmovil;
  // A quién se puede adelantar donde está prohibido adelantar (art. 88.2 del Reglamento General de Circulación, redacción en vigor desde el
  // 1/10/2026): al vehículo inmovilizado y, «con idénticos requisitos», a bicicletas y demás ciclos, ciclomotores, vehículos de movilidad personal,
  // peatones, animales, vehículos de tracción animal y «vehículos especiales agrícolas y sus conjuntos» cuando por su velocidad se les pueda
  // adelantar sin riesgo. Por eso entra el tractor, sin contarlo como vulnerable (no se le aplican el metro y medio ni los 20 km/h del 85.4).
  const exentoLinea = j => j.vulnerable || j.inmovil || j.d.tipo === 'tractor' || LENTOS.includes(j.d.tipo);
  // En un paso de un solo carril, el que viene en sentido contrario no es un peligro «de frente» si yo estoy esperando fuera,
  // o si él está fuera, antes de su entrada, y parado, reculando o cediendo (cada uno saldrá por su carril).
  const noViene = (a, j) => {
    const E = g.paso; if (typeof j.carril !== 'number' || j.adel || a.adel) return false;
    const ent = (a.dir > 0 ? E.u0 - E.trans : E.u1 + E.trans) * a.dir, entJ = (j.dir > 0 ? E.u0 - E.trans : E.u1 + E.trans) * j.dir;
    if (a.cedePaso && a.u * a.dir + a.Lf < ent) return true;
    return j.u * j.dir + j.Lf < entJ && (j.cedePaso || j.v <= 0.05);
  };

  // ---- los pasos del plan: devuelven en ctl lo que piden a la marcha ----
  function planifica(a, ctl, t) {
    for (let vueltas = 0; vueltas < 6; vueltas++) {
      const paso = a.plan[a.iPaso]; if (!paso) return;
      if (!a.ps) { if (paso.cuando && !cumple(a, paso.cuando, t)) return; a.ps = { t0: t, fase: 0 }; }
      const ps = a.ps;
      const hecho = () => { a.ps = null; a.iPaso++; if (paso.sucesoFin) evento(t, paso.sucesoFin, a); if (a.iPaso >= a.plan.length && a.tPlan < 0) a.tPlan = t; };
      const empieza = () => { if (paso.suceso && !ps.dicho) { ps.dicho = true; evento(t, paso.suceso, a); } };
      if (paso.haz === 'vel') { empieza(); a.vel = paso.v / 3.6; if (paso.acel) a.din = { ...a.din, acel: paso.acel }; hecho(); continue; }
      if (paso.haz === 'luces') { empieza(); a.luz = paso.que || null; hecho(); continue; }
      if (paso.haz === 'carril') {
        if (ps.fase === 0) {
          const dest = paso.a ?? a.carril, orilla = paso.orilla ?? (paso.a != null ? 0 : a.orilla);
          const derD = (paso.der ?? g.der(dest, a.u, a.dir)) + orilla, lado = derD > a.der ? 'der' : 'izq', conInt = paso.int ?? (paso.a != null || paso.der != null);
          if (conInt) { a.int = lado; a.apaga = false; if (a.luz === lado) a.luz = null; }      // el que llevaba puesto con un paso «luces» pasa a ser el de esta maniobra: se apaga al acabarla
          ps.tAviso ??= t;
          const estorba = paso.cede === false ? null : huecoEn(a, derD, paso.hueco);
          if (estorba) {
            una(t, a, 'cedeCarril', true);
            if (paso.ajusta) ctl.v0 = (a.u - estorba.u) * a.dir > 0 && a.v >= estorba.v - 1 ? Math.max(ctl.v0, estorba.v + 2) : Math.min(ctl.v0, Math.max(estorba.v - 4, 6));
            return;
          }
          ctl.sinFin = true;
          if (t - ps.tAviso < (paso.avisa ?? (conInt ? AVISO : 0))) return;
          mueve(a, dest, orilla, paso.dur, paso.der ?? null); if (paso.tarde) a.movs.at(-1).tarde = true; ps.fase = 1; ps.conInt = conInt; empieza();
          evento(t, 'cambia' + a.nCambios++, a, { lado });
          if (paso.sigue) { a.apaga = conInt; hecho(); continue; }      // (el paso acaba ya; el intermitente se apaga al terminar de moverse)
          return;
        }
        if (a.q >= 1) { if (ps.conInt) a.int = null; hecho(); continue; }
        ctl.sinFin = true;
        return;
      }
      if (paso.haz === 'para') {
        if (ps.fase === 0) {
          empieza();
          if (paso.u != null) ctl.para.push(paso.u * a.dir); else ctl.aFija = -(paso.dec ?? bConf);
          if (a.v < 0.05 && (paso.u == null || paso.u * a.dir - (a.u * a.dir + a.Lf) < 1.5)) { ps.fase = 1; ps.tPar = t; una(t, a, 'para', true); }
          else return;
        }
        ctl.v0 = 0; ctl.quieto = true;
        if (paso.hasta == null && paso.seg == null) { a.vel = 0; hecho(); return; }
        if ((paso.seg == null || t - ps.tPar >= paso.seg) && (paso.hasta == null || cumple(a, paso.hasta, t))) { hecho(); continue; }
        return;
      }
      if (paso.haz === 'frena') {
        empieza(); ctl.aFija = -(paso.dec ?? 6);
        if (a.v <= (paso.hasta ?? 0) / 3.6 + 0.05) { if (paso.queda !== false) a.vel = Math.min(a.vel, (paso.hasta ?? 0) / 3.6); hecho(); continue; }
        return;
      }
      if (paso.haz === 'atras') {
        if (ps.fase === 0) { ctl.v0 = 0; ctl.quieto = true; if (Math.abs(a.v) > 0.05) return; ps.fase = 1; ps.sig0 = a.sig; a.atras = true; empieza(); evento(t, 'atras', a); }
        if (ps.fase === 1) { ctl.vAtras = (paso.v ?? 8) / 3.6; ctl.quedan = (paso.m ?? 10) - (a.sig - ps.sig0); if (ctl.quedan <= 0.05 && Math.abs(a.v) < 0.05) { a.atras = false; evento(t, 'atrasFin', a); hecho(); continue; } }
        return;
      }
      if (paso.haz === 'gira') {      // sale de la vía por un camino: arco de «radio» metros hacia «lado» y luego recto, «largo» metros en total. vuelta: true, media vuelta y sigue por donde venía
        if (!a.gira) { empieza(); if (paso.int !== false) a.int = paso.lado === 'der' ? 'der' : 'izq'; a.gira = { u: a.u, der: a.der, r: paso.radio ?? 6, sg: paso.lado === 'der' ? 1 : -1, s: 0, largo: paso.largo ?? 24, arco: PI * (paso.radio ?? 6) * (paso.vuelta ? 1 : 0.5), vuelta: !!paso.vuelta }; }
        if (a.gira.s > a.gira.arco) a.int = null; if (a.gira.largo - a.gira.s < a.v * a.v / 4 + 0.2) ctl.aFija = -2; if (a.v < 0.05 && a.gira.s > 3) { a.vel = 0; hecho(); } return;
      }
      if (paso.haz === 'ruta') {
        if (!a.ruta) { empieza(); a.ruta = creaRutaLibre(a, paso); a.int = paso.int || null; if (a.int && a.luz !== 'emerg') a.luz = null; a.q = 1; a.maniobra = false; }
        const Q = a.ruta; ctl.sinFin = true;
        if (Q.s < Q.len - (paso.para ? 0.25 : 0.05)) { ctl.v0 = 1e3; ctl.aFija = lim((rutaV(Q, Q.s + a.v * 0.12) - a.v) / 0.25, -Math.min(7, aLim, Math.max(4.4, (paso.dec ?? 1.7) * 1.4)), paso.acel ?? a.din.acel); return; }
        if (paso.para) { ctl.v0 = 0; ctl.aFija = -6; ctl.quieto = true; if (a.v > 0.02) return; una(t, a, 'para', true); a.vel = 0; }
        a.ruta = null; a.derFijo = a.der; a.orilla = 0; a.r0 = 0; a.q = 1; a.dz = 0; if (paso.carril != null) { a.carril = paso.carril; a.derFijo = null; a.r0 = a.der - g.der(a.carril, a.u, a.dir); a.q = 0; a.durLat = 2; } a.obAnt = null; if (!paso.para && a.vel < 1) a.vel = a.v; a.int = null; hecho(); if (paso.para) return; continue;
      }
      if (paso.haz === 'adelanta') { if (adelanta(a, paso, ps, ctl, t, hecho, empieza)) continue; return; }
      hecho();      // paso desconocido: se salta
    }
  }
  // la curva de un paso «ruta»: por los puntos, sin esquinas (Hermite con las tangentes de Catmull-Rom), y a qué velocidad se puede ir en cada sitio
  function creaRutaLibre(a, paso) {
    const h0 = a.ph - g.xy(a.u, 0)[2], s0 = paso.atras ? -1 : 1, q = paso.p.slice(); while (q.length > 1 && ((q[0][0] - a.u) * Math.cos(h0) - (q[0][1] - a.dir * a.der) * Math.sin(h0)) * s0 < 0.8 && Math.hypot(q[0][0] - a.u, q[0][1] - a.dir * a.der) < 4) q.shift();      // el primer punto, si ya lo ha pasado, sobra
    const P = [[a.u, a.dir * a.der, a.z ?? a.d.z ?? 0, null], ...q], { U, E, S, K, J } = curva(P, [Math.cos(h0) * s0, -Math.sin(h0) * s0], paso.fin != null ? rumboDe(paso.fin) : null);
    const vB = (paso.v ?? Math.max(5, a.v * 3.6)) / 3.6, VL = S.map((_, i) => (i ? (P[J[i]][3] != null ? P[J[i]][3] / 3.6 : vB) : 1e3)); let Z = g.cintas ? [] : alturas(P, { S, K });
    if (g.cintas) { let z = P[0][2]; const R = []; for (let i = 0; i < S.length; i += 4) { z = g.cintas.alto(U[i], E[i], z) ?? g.cintas.campo(U[i], E[i], g.pavDer(U[i], E[i] < 0 ? -1 : 1)); R.push(z); } const s = i => { let m = 0, n = 0; for (let k = Math.max(0, i - 3); k <= Math.min(R.length - 1, i + 3); k++) { m += R[k]; n++; } return m / n; }, M = R.map((_, i) => s(i)); Z = S.map((_, i) => { const k = Math.min(M.length - 1, i >> 2), q = Math.min(M.length - 1, k + 1); return M[k] + (M[q] - M[k]) * (i % 4) / 4; }); }
    const N = S.length, V = VL.slice(), b = paso.dec ?? 1.7; V[0] = 1e3; if (paso.para) V[N - 1] = 0; for (let i = N - 2; i >= 0; i--) V[i] = Math.min(V[i], Math.sqrt(V[i + 1] ** 2 + 2 * b * (S[i + 1] - S[i])));
    return { U, E, Z, S, V, len: S[N - 1], s: 0, i: 0, paso };
  }
  const rutaV = (Q, s) => { let i = Q.i; while (i < Q.S.length - 1 && Q.S[i] < s) i++; return s >= Q.len && Q.paso.para ? 0 : Q.V[i]; };
  // Adelantamiento. fases: 0 espera a poder salir · 1 avisa · 2 sale · 3 pasa · 4 vuelve · 5 desiste (frena) · 6 vuelve detrás
  function adelanta(a, paso, ps, ctl, t, hecho, empieza) {
    const obj = (Array.isArray(paso.a) ? paso.a : [paso.a]).map(porId).filter(Boolean);
    if (!obj.length) { hecho(); return true; }
    const p = x => x.u * a.dir;
    const ult = obj.reduce((m, x) => (p(x) > p(m) ? x : m)), pri = obj.reduce((m, x) => (p(x) < p(m) ? x : m));
    const mira = paso.mira === false ? {} : { linea: true, vision: true, frente: true, atras: true, delante: true, hueco: true, ...(typeof paso.mira === 'object' ? paso.mira : {}) };
    const exento = obj.every(exentoLinea);        // arts. 88.1 y 88.2: a estos se les puede adelantar aunque haya línea continua
    const hueco = paso.vuelve === false ? 0 : (typeof paso.vuelve === 'number' ? paso.vuelve : Math.max(10, ult.v * 1.0));
    if (ps.fase === 0) {
      ps.carril0 = a.carril; ps.orilla0 = a.orilla;
      const nIzq = typeof a.carril === 'number' && a.carril < (a.dir > 0 ? g.n[0] : g.n[1]);
      ps.por = paso.por ?? (nIzq ? a.carril + 1 : 'contrario');
      const porCentral = g.central && a.dir > 0 && ps.por === 2;        // el carril central de una calzada de tres carriles con doble sentido
      ps.contra = ps.por === 'contrario' || (paso.lateral != null && !nIzq) || porCentral;
      // dónde se pone: en el carril de al lado o, con «lateral», a esa distancia del adelantado
      if (paso.lateral != null) ps.derD = Math.min(...obj.map(x => -a.dir * latDe(x) - x.W2)) - paso.lateral - a.W2;
      else ps.derD = g.der(ps.por, a.u, a.dir);
      ps.invade = (ps.derD - a.W2 < g.lat0 && !g.auto) || porCentral;      // ¿pisa la parte del sentido contrario (o el carril que comparten)?
      const vAd = Math.min(paso.vel != null ? paso.vel / 3.6 : a.vel, a.d.exceso ? 99 : g.vmax / 3.6);
      ps.vAd = vAd;
      const ganar = (p(ult) + ult.Lf + hueco) - (p(a) - a.Lr), dv = Math.max(0.5, vAd - ult.v);
      const tNec = ganar / dv + Math.max(0, vAd - a.v) / a.din.acel * 0.5 + 1.5, cerca = p(pri) - pri.Lr - (p(a) + a.Lf) < a.v * ((a.d.distancia ?? 2) + 0.8) + 8;
      let motivo = '', del = null;                                               // del = el que va justo delante por mi carril
      for (const j of A) { if (j === a || j.fin || j.dir !== a.dir || j.libre) continue; const dj = p(j) - p(a); if (dj > 0 && dj < 90 && Math.abs(latDe(j) - latDe(a)) < a.W2 + j.W2 && (!del || p(j) < p(del))) del = j; }
      const cercaDe = del && p(del) - del.Lr - (p(a) + a.Lf) < a.v * ((a.d.distancia ?? 2) + 0.8) + 8;
      if (!cerca && !cercaDe) return false;                                      // todavía no lo ha alcanzado: sigue como iba
      if (mira.delante && !ps.cansado) {
        if (del && (del.int === 'izq' || del.luz === 'izq')) motivo = 'Delante';
        for (const j of A) if (j !== a && !j.fin && j.dir === a.dir && j.adel && j.adel.fase >= 1 && j.adel.fase <= 4 && p(j) > p(a) && p(j) - p(a) < 150) motivo = 'Delante';
      }
      if (!motivo && mira.atras) for (const j of A) { if (j === a || j.fin || j.dir !== a.dir || obj.includes(j)) continue; const dj = p(j) - p(a); if (dj < 2 && dj > -120 && (Math.abs(-j.dir * latDe(j) - ps.derD) < a.W2 + j.W2 + 0.4 || (j.adel && j.adel.fase >= 1 && j.adel.fase <= 3))) motivo = 'Atras'; }
      if (!motivo && ps.contra && ps.invade) {
        if (mira.linea && !exento && !(g.puedeAdelantar(a.u, a.dir) && g.puedeAdelantar(a.u + a.dir * 30, a.dir))) motivo = 'Linea';
        if (!motivo && mira.vision && g.vision(a.u, a.dir) < Math.min(1400, (vAd + g.vmax / 3.6) * tNec)) motivo = 'Vision';
        if (!motivo && mira.frente) for (const j of A) { if (j.fin || j.dir === a.dir || j.libre) continue; const dj = (j.u - a.u) * a.dir; if (dj > 0 && g.seVen(a.u, j.u) && Math.abs(latDe(j) + a.dir * ps.derD) < a.W2 + j.W2 + (j.vulnerable ? 1.5 : 0.5) && dj < (vAd + j.v) * (tNec + 5)) motivo = 'Frente'; }      // art. 85.4: prohibido adelantar poniendo en peligro o entorpeciendo a quien viene de frente, «incluso si circula por el arcén»; a la bici (o al peatón) que viene por su borde se la cuenta si quedaría a menos de 1,5 m (esa medida es criterio nuestro: el artículo la da para el adelantado, no para el que viene de frente)
      }
      if (!motivo && !ps.contra && mira.hueco && huecoEn(a, ps.derD)) motivo = 'Hueco';
      if (!motivo && mira.hueco && paso.vuelve !== false) for (const j of A) { if (j === a || j.fin || j.dir !== a.dir || obj.includes(j)) continue; const dj = p(j) - j.Lr - (p(ult) + ult.Lf); if (dj > -1 && dj < a.T.L + hueco * 1.6 && Math.abs(latDe(j) - latDe(ult)) < j.W2 + ult.W2 + 0.4) motivo = 'Hueco'; }
      if (motivo) { una(t, a, 'espera', true, { motivo }); una(t, a, 'espera' + motivo, true); if (motivo === 'Delante') { ps.tDel ??= t; if (t - ps.tDel > (paso.paciencia ?? 12)) ps.cansado = true; } ps.tOk = null; return false; }
      ps.tOk ??= t; ctl.saliendo = obj; ctl.tSal = (paso.avisa ?? AVISO - 0.4) + 0.4 - (t - ps.tOk) + 2; if (t - ps.tOk < 0.4) return false;       // lo ve claro durante un momento antes de decidirse
      ps.fase = 1; ps.tAviso = t; a.adel = { obj, fase: 1 }; if (a.luz === 'izq') a.luz = null; if (paso.int !== false) { a.int = 'izq'; evento(t, 'intermitente', a); }
    }
    a.adel.fase = ps.fase;
    const ganarQueda = (p(ult) + ult.Lf + hueco) - (p(a) - a.Lr);
    if (ps.fase === 1) {
      if (t - ps.tAviso < (paso.avisa ?? AVISO - 0.4)) { ctl.saliendo = obj; ctl.tSal = (paso.avisa ?? AVISO - 0.4) - (t - ps.tAviso) + 2; return false; }
      ps.fase = 2; a.adel.fase = 2; empieza(); evento(t, 'saleAdelantar', a); evento(t, 'cambia' + a.nCambios++, a, { lado: 'izq' });
      if (paso.lateral != null) mueve(a, a.carril, 0, paso.dur, ps.derD); else mueve(a, ps.por, 0, paso.dur); if (paso.tarde) a.movs.at(-1).tarde = true;
    }
    if (ps.fase === 2 || ps.fase === 3) {
      ctl.v0 = ps.vAd; ctl.pasando = obj;
      // mientras sale, y hasta que deja de tenerlo delante, no se le echa encima: gana velocidad según se abre el hueco
      for (const o of obj) { const h = p(o) - o.Lr - (p(a) + a.Lf); if (h > -1 && h < 12 && Math.abs(latDe(o) - latDe(a)) < a.W2 + o.W2 + 0.3) ctl.v0 = Math.min(ctl.v0, o.v + Math.max(0, h - 3) * 0.5); }
      if (ps.fase === 2 && a.q >= 1) { ps.fase = 3; ps.tPor = t; if (paso.int !== false) a.int = null; }      // ya va por el otro carril: se apaga (art. 109.2.a)
      una(t, a, 'alLado', p(a) + a.Lf > p(pri) - pri.Lr);
      // ¿viene alguien de frente y no da tiempo? (85.2: desistir)
      a.peligro = false;
      if (ps.contra) for (const j of A) {
        if (j.fin || j.dir === a.dir || j.libre) continue;
        const dj = (j.u - a.u) * a.dir - j.Lf - a.Lf; if (dj <= 0 || !g.seVen(a.u, j.u)) continue;
        if (Math.abs(latDe(j) - latDe(a)) > a.W2 + j.W2 + 0.5 && Math.abs(latDe(j) + a.dir * ps.derD) > a.W2 + j.W2 + 0.5) continue;
        const ttc = dj / Math.max(1, a.v + j.v), tRest = Math.max(0, ganarQueda) / Math.max(0.5, a.v - ult.v) + 2;
        if (ttc > Math.min(tRest + 4, 9)) continue;
        a.peligro = true;
        if (paso.desiste !== false && p(a) + a.Lf < p(ult) + ult.Lf) { ps.fase = 5; a.adel.fase = 5; a.peligro = false; evento(t, 'desiste', a); if (paso.int !== false) a.int = 'der'; }
        else { una(t, a, 'apura', true); if (paso.apura != null) ps.vAd = paso.apura / 3.6; }
        break;
      }
      // no le gana terreno (el otro ha acelerado): también es motivo para desistir
      if ((ps.fase === 2 || ps.fase === 3) && a.v - ult.v < 1.5 && a.v > ps.vAd - 0.6 && ganarQueda > 0) { ps.tSin ??= t; if (t - ps.tSin > 1.5 && paso.desiste !== false && ps.fase !== 5) { ps.fase = 5; a.adel.fase = 5; a.peligro = false; evento(t, 'desiste', a); if (paso.int !== false) a.int = 'der'; } } else ps.tSin = null;
      if ((ps.fase === 2 || ps.fase === 3) && paso.vuelve !== false && ganarQueda <= 0 && !(variante.ok && !a.peligro && paso.int !== false && !(t - (ps.tPor ?? t) >= 2))) {      // (dos segundos por el otro carril, como poco: para que dé tiempo a apagar uno y avisar con el otro)
        evento(t, 'pasa', a); ps.fase = 4; a.adel.fase = 4; a.peligro = false; if (paso.int !== false) a.int = 'der'; evento(t, 'vuelve', a); evento(t, 'cambia' + a.nCambios++, a, { lado: 'der' });
        mueve(a, paso.vuelveA ?? ps.carril0, ps.orilla0, paso.durVuelta); if (paso.despues != null) a.vel = paso.despues / 3.6;
      } else if (ps.fase === 3 && paso.vuelve === false && p(a) - a.Lr > p(ult) + ult.Lf) { evento(t, 'pasa', a); a.int = null; a.adel = null; hecho(); return true; }
      return false;
    }
    if (ps.fase === 4) {
      ctl.v0 = paso.despues != null ? a.vel : Math.max(a.vel, Math.min(ps.vAd, a.v));
      if (a.q >= 1) { a.int = null; a.adel = null; evento(t, 'adelantado', a); hecho(); return true; }
      return false;
    }
    if (ps.fase === 5) {         // frena para quedarse detrás del primero y, en cuanto cabe, vuelve a su carril
      const detras = p(pri) - pri.Lr - (p(a) + a.Lf);
      if (detras < Math.max(6, pri.v * 0.7) || a.v > pri.v + 0.5) { if (a.v > Math.max(2, pri.v - 6)) ctl.aFija = -Math.min(4, aLim * 0.8); else ctl.v0 = Math.max(2, pri.v - 6); return false; }
      ps.fase = 6; a.adel.fase = 6; mueve(a, ps.carril0, ps.orilla0, 2.4); evento(t, 'cambia' + a.nCambios++, a, { lado: 'der' });
    }
    if (ps.fase === 6) {
      ctl.v0 = Math.min(a.vel, pri.v);
      if (a.q < 1) return false;
      a.int = null; a.adel = null; evento(t, 'detras', a);
      if (paso.reintenta === false) { hecho(); return true; }
      ps.fase = 0; ps.tOk = null; ps.esperaHasta = t + 2;
      return false;
    }
    return false;
  }

  // ---- bucle ----
  let tChoque = -1;
  const OBS = g.obstaculos.flatMap(o => o.piezas.map(q => ({ o, x: q.x, y: q.y, c: esquinas(q.x, q.y, q.h, q.L, q.W) })));      // lo fijo contra lo que se choca
  for (let k = 0; k < nT; k++) {
    const t = k * DT; kAhora = k;
    // remolques (de por dónde ha pasado la tractora) y cuerpos
    for (const a of A) {
      a.PX[k] = a.px; a.PY[k] = a.py; a.PH[k] = a.ph; a.SG[k] = a.sig;
      if (a.T.rem) {
        const enTraza = atras => { const s = a.sig - atras; let m = k;
        while (m > 0 && a.SG[m - 1] >= s) m--;
        if (m === 0 || a.SG[m] <= s) return [a.PX[m] - Math.cos(a.PH[m]) * Math.max(0, a.SG[m] - s), a.PY[m] - Math.sin(a.PH[m]) * Math.max(0, a.SG[m] - s), a.PH[m]];
        else { const f = (s - a.SG[m - 1]) / Math.max(1e-9, a.SG[m] - a.SG[m - 1]); return [a.PX[m - 1] + (a.PX[m] - a.PX[m - 1]) * f, a.PY[m - 1] + (a.PY[m] - a.PY[m - 1]) * f, a.PH[m - 1] + wrap(a.PH[m] - a.PH[m - 1]) * f]; } }, R = a.T.rem, d1 = R.eng + R.L / 2 - R.del;
        if (LARGOS[a.d.tipo]) a.rem = sigueRem(a, R, enTraza);      // vehículos largos: cada remolque va detrás de su enganche y recorta en la curva
        else a.rem = enTraza(d1);
      }
      if (a.fis) { (a.fis.propia ? apuntaFisica : apunta)(a, k); if (a.T.rem) a.rem = remDe(a.fis); }      // va suelto: lo mueve derrapes_sim.js
      if (a.d.gotea && !a.fin) gotea(derrame, a, { x: a.px, y: a.py, h: a.ph, u: a.u, mov: k ? a.SG[k] - a.SG[k - 1] : 0 }, t, DT, c => { const [id, q] = c.split(':'), o = porId(id); return o && o.ocurrido[q]; });
      a.cuerpos = [esquinas(a.px, a.py, a.ph, a.T.L, a.T.W)]; if (a.rem) a.cuerpos.push(esquinas(a.rem[0], a.rem[1], a.rem[2], a.T.rem.L, a.T.rem.W)); if (a.rem && a.rem.rem) a.cuerpos.push(esquinas(...a.rem.rem, a.T.rem.rem.L, a.T.rem.rem.W));
    }
    // choques
    for (let i = 0; i < A.length; i++) for (let j = i + 1; j < A.length; j++) {
      const a = A[i], c = A[j]; if (a.fin || c.fin || Math.abs((a.z || 0) - (c.z || 0)) > 3 || a.d.dentro === c.d.id || c.d.dentro === a.d.id || (a.choque >= 0 && c.choque >= 0) || hyp(a.px - c.px, a.py - c.py) > Math.max(40, a.Lr + c.Lf + 6, c.Lr + a.Lf + 6)) continue;
      let toca = false;
      for (const p of a.cuerpos) for (const q of c.cuerpos) if (!toca && solapan(p, q)) toca = true;
      if (toca) {
        eventos.push({ t, tipo: 'choque', id: a.d.id, con: c.d.id, x: (a.px + c.px) / 2, y: (a.py + c.py) / 2 });
        if (tChoque < 0) tChoque = t;
        for (const q of [a, c]) if (q.choque < 0) { q.choque = t; q.v = 0; }
      }
    }
    // paso a nivel: sucesos del tren y de las barreras, y golpe contra el tren
    if (g.pasoNivel) {
      const N = g.pasoNivel, dice = (tipo, tq) => { if (tq >= 0 ? t >= tq && t < tq + DT - 1e-9 : false) eventos.push({ t, tipo, id: 'tren' }); };
      for (const q of N.trenes) {
        const ya = N.doble && N.trenes.some(z => z !== q && z.luz < q.luz && z.abre > q.luz), sig = N.doble && N.trenes.some(z => z !== q && z.luz < q.abre && z.abre > q.abre);      // dos vías: la barrera ya estaba abajo, o no llega a subir
        if (N.tipo !== 'sin') { if (!ya) { dice('luces', q.luz); dice('baja', q.luz + N.arma); dice('cerrado', q.luz + N.arma + N.baja); } if (!sig) { dice('sube', q.abre); dice('abierto', q.abre + N.sube); } }
        if (q.para) { dice('frena', q.para.t); dice('quieto', q.para.fin); } else dice('llega', q.t - 0.5); if (!q.para) dice('pasado', q.t + (q.L + 6) / q.v);
        const c0 = N.tren(q, t); if (c0 == null || Math.abs(c0) > q.L / 2 + 30) continue;
        const p = g.xy(N.u + (q.x || 0), c0), ct = esquinas(p[0], p[1], p[2] + PI / 2, q.L, N.W);
        for (const a of A) if (!a.fin && a.choque < 0 && a.cuerpos.some(c => solapan(c, ct))) { eventos.push({ t, tipo: 'choque', id: a.d.id, con: 'tren', fijo: 'tren', x: a.px, y: a.py }); if (tChoque < 0) tChoque = t; a.choque = t; a.v = 0; }
      }
    }
    // choques contra lo que no se mueve (farolas, muros, bolardos, quitamiedos, árboles)
    if (OBS.length) for (const a of A) {
      if (a.fin || a.choque >= 0 || a.libre) continue;
      for (const q of OBS) if (hyp(a.px - q.x, a.py - q.y) < 30 && a.cuerpos.some(c => solapan(c, q.c))) {
        eventos.push({ t, tipo: 'choque', id: a.d.id, con: q.o.id, fijo: q.o.tipo, x: q.x, y: q.y });
        if (tChoque < 0) tChoque = t; a.choque = t; a.v = 0; break;
      }
    }
    // normas que se ven de dos en dos: adelantar por la derecha (82.1) y pasar cerca o deprisa de un vulnerable o de un inmovilizado (85.4 y 88.1)
    for (const a of A) {
      if (a.fin || a.choque >= 0 || a.libre || a.v < 1) continue;
      for (const j of A) {
        if (j === a || j.fin) continue;
        const dj = (j.u - a.u) * a.dir, lado = Math.abs(latDe(a) - latDe(j)) - a.W2 - j.W2;
        if (vulnerableOInmovil(j) && !a.vulnerable && (j.dir === a.dir || j.libre || j.inmovil) && Math.abs(dj) < a.Lf + j.Lf && lado < 8 && (j.vulnerable || Math.abs(j.v) < 0.3)) {      // (al que viene de frente por su carril no se le adelanta: no cuenta)
          una(t, a, 'pasaCerca', lado < 1.45, { con: j.d.id, m: +lado.toFixed(2) });
          una(t, a, 'pasaRapido', (!g.urb || (esc.mide88 && j.inmovil && j.dir === a.dir)) && a.v * 3.6 > g.vmax - 20 + 1.5, { con: j.d.id, kmh: Math.round(a.v * 3.6) });
        }
        if (j.dir === a.dir && !j.libre && g.N > 1 && !g.urb && a.dir > 0 && a.der - j.der > 1.5 && j.v > 8 && a.v > j.v + 1 && Math.abs(dj) < 3 && a.der < g.lat0 + g.N * g.w && j.der > g.lat0 && !j.vulnerable && a.ladoAnt?.[j.d.id] === undefined) { (a.ladoAnt ??= {})[j.d.id] = 1; evento(t, 'adelantaDerecha', a, { con: j.d.id }); }
      }
    }
    // decisiones
    for (const a of A) {
      if (a.z != null) (a.Z ??= new Float32Array(nT))[k] = a.z;
      a.S[k] = a.sig; a.V[k] = a.ruta && a.ruta.paso.atras ? -a.v : a.v; a.AC[k] = a.a; a.U[k] = a.u; a.D[k] = a.der;
      const luz = a.luz || a.int; a.I[k] = luz === 'izq' ? 1 : luz === 'der' ? 2 : luz === 'emerg' ? 3 : 0;
      a.acc = 0; a.emp = 0;
      if (a.fre) sigueEstado(a, k);
      if (a.choque >= 0) { a.v = 0; a.a = 0; continue; }
      if (a.libre) continue;
      if (a.sale) { a.acc = a.v > 0.05 ? -a.sale.fren : 0; if (a.v <= 0.05 && a.tPlan < 0) a.tPlan = t; continue; }      // se ha salido de la vía: ya solo se va parando
      const d = a.d, ctl = { v0: a.vel, para: [], tope: [], sinFin: false, pasando: null, saliendo: null, aFija: null, tSeg: {}, tSal: 3, quieto: false, vAtras: 0, quedan: 0 };
      if (a.ps && a.ps.esperaHasta && t < a.ps.esperaHasta) { /* acaba de desistir: respira antes de volver a intentarlo */ } else planifica(a, ctl, t);
      if (a.tOrd < 0) {      // órdenes puestas en un punto de la vía
        for (const o of a.orden) {
          if (o.hecha) continue; const falta = (o.u - a.u) * a.dir;
          if (o.v != null) { if (falta <= 0) { o.hecha = true; a.vel = o.v / 3.6; ctl.v0 = a.vel; } continue; }
          if (falta < -1.5 && o.t == null) { o.hecha = true; continue; }
          ctl.para.push(o.u * a.dir + a.Lf);
          if (a.v < 0.05 && falta < 1.5) { o.t ??= t; if (t - o.t >= o.seg) o.hecha = true; else ctl.quieto = true; }
        }
        if (a.orden.every(o => o.hecha)) a.tOrd = t;
      }
      if (!d.exceso) ctl.v0 = Math.min(ctl.v0, Math.min(g.vmax, d.vMax ?? 1e9) / 3.6);      // vMax: el límite propio del vehículo, si es menor que el de la vía (permisos.js)
      if (ctl.saliendo) ctl.v0 = Math.min(ctl.v0, Math.max(a.v, Math.min(...ctl.saliendo.map(o => o.v))));      // mientras avisa no acelera hacia el que va a adelantar: acelera al salir
      const pA = a.u * a.dir, atento = d.atento !== false && !(a.ruta && !a.ruta.paso.mira);
      // me están adelantando (art. 86): no acelero, me ciño a la derecha y, si hay peligro, aflojo
      if (d.facilita !== false && !a.adel) {
        const quien = A.find(i => i.adel && i.adel.obj.includes(a) && i.adel.fase >= 2 && i.adel.fase <= 4);
        if (quien && quien.adel.fase < 4) { ctl.v0 = Math.min(ctl.v0, Math.max(a.v, 1)); if (quien.peligro) { ctl.aFija = -2; una(t, a, 'afloja', true); } }
        if (!!quien !== a.cenido && a.q >= 1 && typeof a.carril === 'number' && !a.vulnerable && g.tE(a.u) === 0 && g.tO(a.u) === 0) { a.cenido = !!quien; mueve(a, a.carril, (a.orillaAntes ??= a.orilla) + (quien ? Math.min(0.4, Math.max(0, g.w / 2 - a.W2 - 0.15)) : 0), 2.2, a.derFijo); if (!quien) a.orillaAntes = undefined; }
      }
      // el carril se acaba y sigo en él: no paso del final
      if (a.dir > 0 && a.v >= 0 && !ctl.sinFin) { const f = g.finCarril(a.carril); if (f < 1e8) ctl.tope.push(f - 1.5); }
      let cediendo = false;
      // paso de peatones: dejar pasar a quien cruza o va a cruzar
      if (atento && d.cede !== false) for (const ps of g.pasos) {
        const linea = (ps.u - a.dir * (ps.ancho / 2 + 1.1)) * a.dir, dist = linea - (pA + a.Lf);
        if (dist < -0.6 || dist > 120 || dist < a.v * a.v / (2 * aLim)) continue;
        for (const j of A) {
          if (!j.libre || j.fin || Math.abs(j.u - ps.u) > ps.ancho / 2 + 0.8) continue;
          const rel = latDe(j) - latDe(a), fuera = Math.abs(latDe(j)) > Math.max(g.pavDer(ps.u, 1), g.pavDer(ps.u, -1)) + 0.9;
          if (fuera || (j.vlat * rel > 0 && Math.abs(rel) > a.W2 + 1.2) || (!j.enMarcha && j.tPlan >= 0)) continue;       // aún lejos del bordillo, ya se aleja de mi carril o ya ha llegado
          ctl.para.push(linea); cediendo = cediendo || dist < 40;
        }
      }
      // paso a nivel: con las luces rojas o la barrera en movimiento no se entra (95.2 y 96.1); sin barreras, tampoco si viene el tren (96.2);
      // y nunca si al otro lado no se cabe (95.3). saltaVia: true = no hace caso ni a las luces ni al tren; bloquea: true = entra aunque no quepa
      if (g.pasoNivel && a.v >= 0 && !a.atras) {
        const N = g.pasoNivel, linea = (N.u - a.dir * N.linea) * a.dir, dist = linea - (pA + a.Lf);
        if (dist > -0.4 && dist < 160) {
          let motivo = null;
          if (atento && !d.saltaVia && N.rojas(t)) motivo = 'esperaTren';
          else if (atento && !d.saltaVia && N.tipo === 'sin') { const tS = (dist + 2 * N.linea + a.Lf + a.Lr) / Math.max(a.v, 4) + 4; for (const q of N.trenes) if (t > q.t - tS - 2 && t < q.t + (q.L + 8) / q.v) motivo = 'esperaTren'; }
          if (!motivo && !d.bloquea && atento && dist < 45) {
            const fin = N.u * a.dir + N.libre + a.Lf + a.Lr + 1;      // hasta dónde llegaría el morro con la cola ya fuera de la vía
            for (const j of A) { if (j === a || j.fin || j.dir !== a.dir || j.libre || Math.abs(latDe(j) - latDe(a)) > a.W2 + j.W2) continue; const cj = j.u * j.dir - j.Lr; if (cj > pA && cj < fin + 2 && j.v < 3) motivo = 'noCabe'; }
          }
          if (motivo && (dist >= a.v * a.v / (2 * aLim * 0.6) - 0.3 || dist < 0.6)) { ctl.para.push(linea); una(t, a, motivo, dist < 45); a.ante = motivo; } else a.ante = null;
        }
        una(t, a, 'saltaBarrera', N.rojas(t) && pA + a.Lf > linea + 0.6 && pA + a.Lf < linea + 0.6 + Math.max(1, a.v * DT * 2) && a.v > 0.5);
        una(t, a, 'cruzaVia', pA + a.Lf > N.u * a.dir - 1); una(t, a, 'libraVia', pA - a.Lr > N.u * a.dir + N.libre);
        const encima = pA + a.Lf > N.u * a.dir - 2 && pA - a.Lr < N.u * a.dir + 2; a.tVia = encima && a.v < 0.1 ? (a.tVia || 0) + DT : 0; una(t, a, 'sobreVia', a.tVia > 0.6);
      }
      // túnel: entra, sale, se pega al de delante (95.6: 100 m o 4 s; más de 3.500 kg, 150 m o 6 s) y adelanta donde no se puede
      if (g.tunel) {
        const T0 = g.tunel, e0 = (a.dir > 0 ? T0.u0 : T0.u1) * a.dir, e1 = (a.dir > 0 ? T0.u1 : T0.u0) * a.dir, den = pA + a.Lf > e0 && pA - a.Lr < e1;
        una(t, a, 'entraTunel', pA + a.Lf > e0); una(t, a, 'saleTunel', pA - a.Lr > e1);
        una(t, a, 'adelantaTunel', den && !!a.adel && a.adel.fase === 2 && (a.dir > 0 ? g.n[0] : g.n[1]) === 1);
        if (den && a.v > 5 && !a.adel) { let h = 1e9; for (const j of A) if (j !== a && !j.fin && j.dir === a.dir && !j.libre && j.v > 5 && Math.abs(latDe(j) - latDe(a)) < a.W2 + j.W2) { const x = (j.u - a.u) * a.dir - j.Lr - a.Lf; if (x > -1) h = Math.min(h, x); }
          const pesado = a.d.tipo === 'camion' || a.d.tipo === 'bus' || a.d.tipo === 'rigido'; una(t, a, 'pegado', h < (pesado ? 150 : 100) && h < (pesado ? 6 : 4) * a.v * 0.9, { m: Math.round(h) }); }
      }
      // paso de un solo carril (estrechamiento u obra que corta un carril): quién pasa
      const enVia = typeof a.carril === 'number' || a.carril === 'contrario';      // quien va por un apartadero, una parada o el arcén no entra en la cuenta
      a.cedePaso = false;
      if (g.paso && enVia && a.v >= 0 && !a.atras) {
        const E = g.paso, ent = (a.dir > 0 ? E.u0 - E.trans : E.u1 + E.trans) * a.dir, sal = (a.dir > 0 ? E.u1 + E.trans : E.u0 - E.trans) * a.dir, dist = ent - 6 - (pA + a.Lf);
        // semáforo de obra: en rojo no se entra; en ámbar, solo si ya no da tiempo a parar con suavidad
        if (E.semaforo && dist > -0.5 && dist < 150) {
          const luz = g.luzObra(a.dir, t);
          if (atento && d.semaforo !== false && luz !== 'verde' && dist >= a.v * a.v / (2 * (luz === 'rojo' ? aLim : bConf)) - 0.5) { ctl.para.push(ent - 6); a.cedePaso = true; cediendo = cediendo || dist < 60; }
        }
        if (E.semaforo && !a.ev.saltaRojo && pA + a.Lf > ent - 5 && pA + a.Lf < ent - 5 + Math.max(1, a.v * DT * 2) && a.v > 0.5 && g.luzObra(a.dir, t) === 'rojo') una(t, a, 'saltaRojo', true);
        if (atento && d.cede !== false && dist > -0.5 && dist < 150 && dist >= a.v * a.v / (2 * aLim) - 0.5) for (const j of A) {
          if (j === a || j.fin || j.dir === a.dir || j.libre || !(typeof j.carril === 'number' || j.carril === 'contrario')) continue;
          const pj = j.u * j.dir, entJ = (j.dir > 0 ? E.u0 - E.trans : E.u1 + E.trans) * j.dir, salJ = (j.dir > 0 ? E.u1 + E.trans : E.u0 - E.trans) * j.dir;
          if (pj - j.Lr > salJ) continue;                                   // ya ha salido
          const dentro = pj + j.Lf > entJ - 1, tJ = (entJ - pj - j.Lf) / Math.max(j.v, 2), tA = (ent - pA - a.Lf) / Math.max(a.v, 2), tSalgo = (sal - pA + a.Lr) / Math.max(a.v, 4);
          const cedo = dentro || (E.semaforo ? false : E.prioridad === a.dir ? false : E.prioridad === j.dir ? tJ < tSalgo + 3 : tJ < tA - 0.3 || (Math.abs(tJ - tA) <= 0.3 && j.d.id < d.id));
          if (cedo && (dentro || entJ - pj < 200)) { ctl.para.push(ent - 6); a.cedePaso = true; cediendo = cediendo || dist < 60; }
        }
      }
      if (g.paso && enVia) { const E = g.paso; una(t, a, 'entra', pA + a.Lf > (a.dir > 0 ? E.u0 - E.trans : E.u1 + E.trans) * a.dir); una(t, a, 'sale', pA - a.Lr > (a.dir > 0 ? E.u1 + E.trans : E.u0 - E.trans) * a.dir); }
      una(t, a, 'cede', cediendo);
      // ---- aceleración ----
      let acc, frenoPorOtro = false;
      if (a.atras) {       // marcha atrás: despacio y hasta donde diga el plan
        const vObj = ctl.quedan > 0.05 ? -Math.min(ctl.vAtras, Math.sqrt(2 * 1.0 * ctl.quedan) + 0.15) : 0;
        acc = lim((vObj - a.v) / 0.5, -1.5, 2.5);
      } else {
        let v0 = ctl.v0;
        for (const pp of ctl.para) { const dist = pp - (pA + a.Lf); if (dist > -1) v0 = Math.min(v0, Math.sqrt(2 * bConf * 0.7 * Math.max(0, dist)) + 0.3); }
        if (ctl.quieto) v0 = 0;
        acc = a.v < v0 ? Math.min(a.din.acel, (v0 - a.v) / 1.2) : Math.max(-bConf, (v0 - a.v) / 1.2);
        if (v0 < 0.05 && a.v < 0.3) acc = -Math.min(3, a.v / DT);
        // quien va delante por mi mismo sitio
        const libre = acc;
        if (atento) for (const j of A) {
          if (j === a || j.fin || Math.abs((a.z || 0) - (j.z || 0)) > 3) continue;
          const dj = (j.u - a.u) * a.dir; if (dj <= 0) { delete a.visto[j.d.id]; continue; }
          const igual = j.dir === a.dir || j.libre, hueco = dj - (igual ? j.Lr : j.Lf) - a.Lf;
          if (!igual && g.paso && noViene(a, j)) { delete a.visto[j.d.id]; continue; }
          if (hueco > 400 || hueco > veHasta(d.alcance, t) || Math.abs(latDe(a) - latDe(j)) - a.W2 - j.W2 > (d.margen ?? 0.3) || !g.seVen(a.u, j.u)) { delete a.visto[j.d.id]; continue; }
          if (a.visto[j.d.id] === undefined) a.visto[j.d.id] = k === 0 ? -99 : t;
          if (t - a.visto[j.d.id] < (d.reac ?? 0.8)) continue;
          if (ctl.pasando && ctl.pasando.includes(j) && hueco > 2.5 + Math.max(0, a.v - j.v)) continue;
          if (ctl.saliendo && ctl.saliendo.includes(j) && hueco > 4 + Math.max(0, a.v - j.v) * (ctl.tSal + 0.5)) continue;      // va a salir a adelantarlo y le da tiempo a quitarse de detrás: no frena todavía
          let ac;
          if (igual) {
            const vj = j.libre ? 0 : j.v, T = ctl.saliendo && ctl.saliendo.includes(j) ? Math.min(d.distancia ?? 2, 1.2) : ctl.tSeg[j.d.id] ?? d.distancia ?? 2;      // va a salir a adelantarlo: se le acerca algo, sin echarse encima
            const sx = (d.hueco0 ?? 2.5) + Math.max(0, a.v * T + a.v * (a.v - vj) / (2 * Math.sqrt(2 * bConf)));
            ac = Math.min(libre, a.din.acel) - 2 * Math.max(0, (sx / Math.max(hueco, 0.3)) ** 2 - 1);
            if (vj > a.v + 0.5 && hueco > 2) ac = Math.max(ac, -1.5);                 // el de delante se aleja: basta con levantar el pie
            else if (hueco > 2) {      // y si no se le echa encima, frena lo que haga falta (contando con que el otro esté frenando), no más
              const dv = Math.max(0, a.v - vj), nec = dv * dv / (2 * Math.max(hueco - 2, 0.5)), nec2 = !j.libre && j.a < -1 ? a.v * a.v / (2 * Math.max(hueco - 2 + vj * vj / (2 * -j.a), 0.5)) : 0;
              ac = Math.max(ac, -(1.2 + 1.4 * Math.max(nec, nec2)));
            }
            una(t, a, 'alcanza', a.v > 0.5 && hueco < sx * 1.5 && (ac < -0.8 || (ac < libre - 0.1 && a.v < ctl.v0 - 1.4)), { con: j.d.id });      // frena por él, o ya ha perdido 5 km/h por su culpa
          } else {              // viene de frente por donde voy yo: frenar a fondo cuando el encuentro está cerca
            const ttc = hueco / Math.max(1, a.v + j.v);
            ac = ttc < (d.tPeligro ?? 2.5) ? -aLim * 0.95 : ttc < (d.tFrente ?? 5) ? -2.5 : libre;
            una(t, a, 'deFrente', ttc < (d.tFrente ?? 5), { con: j.d.id });
          }
          if (ac < acc) { acc = ac; frenoPorOtro = true; }
        }
        // puntos donde hay que quedar parado
        for (const pp of [...ctl.para, ...ctl.tope]) {
          const dist = pp - (pA + a.Lf); if (dist < -1) continue;
          if (dist <= 0.15) acc = Math.min(acc, -Math.min(3, a.v / DT));
          else { const nec = a.v * a.v / (2 * dist); if (nec > bConf * 0.75) acc = Math.min(acc, -nec); }
        }
        if (ctl.aFija != null) acc = Math.min(acc, ctl.aFija);
        acc = lim(acc, -aLim * (d.goma ?? 1) * (d.din ? d.din.fr : 1), a.din.acel); if (d.pedales) acc = lim(d.pedales(t, a.v, acc, 99), -aLim, a.din.acel);      // lo conduce una persona (conduce.js)
        if (a.fre || g.frenado) acc = pasoEstado(a, acc, g, t, k, una, aLim);      // la cuesta, el motor, los frenos calientes y la grava
        if (a.v <= 0 && acc < 0) acc = 0;
      }
      a.acc = acc;
      // ---- viento de lado: empuja, y el conductor tarda en corregir ----
      if (g.viento && a.din.viento > 0 && Math.abs(a.v) > 1) {
        const V = g.viento, sg = V.de === 'der' ? 1 : -1;          // sg > 0: sopla desde la derecha del sentido + (empuja hacia lat creciente)
        let tapa = 0;
        for (const j of A) {
          if (j === a || j.fin || !j.T.alto) continue;
          const dl = (latDe(a) - latDe(j)) * sg; if (dl < 0.5 || dl > 8) continue;       // j tiene que estar del lado de donde viene el viento
          const j0 = Math.min(j.u - j.dir * j.Lr, j.u + j.dir * j.Lf) - 1, j1 = Math.max(j.u - j.dir * j.Lr, j.u + j.dir * j.Lf) + 1;
          tapa = Math.max(tapa, lim((Math.min(a.u + a.Lf, j1) - Math.max(a.u - a.Lf, j0)) / a.T.L, 0, 1));
        }
        let fuerza = V.a * (V.zona ? (a.u >= V.zona[0] && a.u <= V.zona[1] ? 1 : 0) : 1);
        if (V.racha && t >= V.racha.t0 && t <= V.racha.t1) fuerza += V.racha.a;
        const aW = fuerza * a.din.viento * (1 - 0.92 * tapa);
        if (k === 0) a.cmp = aW;
        a.cmp += (aW - a.cmp) * Math.min(1, DT / (d.manos ?? 0.6));
        a.emp = -a.dir * sg * (aW - a.cmp);                                              // en el marco del actor: + hacia su derecha
        a.EMP[k] = a.dir * sg * aW;                                                      // empuje del viento hacia la izquierda del actor (para dibujarlo)
        if (tapa > 0.6) { una(t, a, 'tapado', true); a.tapado = true; }
        if (a.tapado && tapa < 0.15) { a.tapado = false; una(t, a, 'rafaga', true); }
      }
    }
    if (cargas) pasoCargas(cargas, A, t, k, eventos, una, (o, c) => { una(t, o, 'pisaCarga', true, { con: c.a.d.id }); if (c.masa >= 35) { eventos.push({ t, tipo: 'choque', id: o.d.id, con: 'carga', fijo: 'carga', x: o.px, y: o.py }); if (tChoque < 0) tChoque = t; o.choque = t; o.v = 0; } });
    // integración
    for (const a of A) {
      if (a.choque >= 0 || a.fin) continue;
      if (a.d.fisica && !a.libre && pasoFisica(a, { g, t, k, DT, una, porId, nT, suelos: SUELOS_V })) continue;      // averías y tracción: averias_sim.js
      if (derrame && pasoDerrape(a, { g, D: derrame, t, k, DT, evento, una, porId })) continue;      // pisa aceite o lleva ruedas bloqueadas
      const x0 = a.px, y0 = a.py, der0 = a.der;
      if (a.libre) {            // peatones y animales: de punto a punto
        const fin = a.camL[a.camL.length - 1];
        if (!a.enMarcha && a.sc < fin && t >= a.t0 && (!a.d.cuando || cumple(a, a.d.cuando, t))) { a.enMarcha = true; evento(t, 'cruza', a); }
        const vObj = a.enMarcha ? a.vel : 0; a.a = lim((vObj - a.v) / 0.4, -3, a.din.acel); a.v = Math.max(0, a.v + a.a * DT);
        a.sc = Math.min(fin, a.sc + a.v * DT);
        let i = 1; while (i < a.camL.length - 1 && a.camL[i] < a.sc) i++;
        const f = (a.sc - a.camL[i - 1]) / Math.max(1e-9, a.camL[i] - a.camL[i - 1]);
        a.u = a.cam[i - 1][0] + (a.cam[i][0] - a.cam[i - 1][0]) * f; a.der = a.cam[i - 1][1] + (a.cam[i][1] - a.cam[i - 1][1]) * f; a.derFijo = a.der;
        if (a.enMarcha && a.sc >= fin) { a.enMarcha = false; a.v = 0; a.tPlan = t; evento(t, 'llega', a); }
      } else {
        if (a.d.saleVia && !a.sale && a.v > 3) {      // pierde la trayectoria: en una curva, si va más deprisa de lo que aguanta el firme; o donde diga la escena
          const sv = a.d.saleVia, kc = wrap(g.eje(a.u + 1)[2] - g.eje(a.u - 1)[2]) / 2, forz = typeof sv === 'object' && sv.u != null && (a.u - sv.u) * a.dir >= 0;
          if (forz || (Math.abs(kc) > 1e-4 && a.v * a.v * Math.abs(kc) > g.mu * 9.81 * (a.d.goma ?? 1))) {
            const lado = typeof sv === 'object' && sv.lado ? (sv.lado === 'izq' ? -1 : 1) : Math.abs(kc) > 1e-4 ? Math.sign(kc) * a.dir : 1;
            a.sale = { lado, vl: 0, d: 0, fren: Math.max(2.5, g.mu * 9.81 * 0.7), k: Math.abs(kc) };
            evento(t, 'saleVia', a, { kmh: Math.round(a.v * 3.6), lado: lado > 0 ? 'der' : 'izq' });
          }
        }
        const frenazo = !a.sale && (a.acc < -4.5 || (g.mu < 0.5 && a.acc <= -aLim * 0.9));
        if (frenazo && a.v > 2 && !a.ev.frenazo) { a.ev.frenazo = 1; evento(t, 'frenazo', a); }
        a.a = a.acc;
        a.v = a.atras ? Math.min(0, a.v + a.a * DT) : Math.max(0, a.v + a.a * DT);
        if (a.atras && a.a > 0 && a.v > -0.02) a.v = 0;
        a.u += a.dir * a.v * DT;
        // desplazamiento lateral previsto (cambio de carril) y desvío por el viento
        if (a.q < 1) { a.q = Math.min(1, a.q + Math.min(DT / a.durLat, 0.5 * Math.abs(a.v) * DT / Math.max(1e-6, 1.5 * Math.abs(a.r0)))); if (a.q >= 1) { a.maniobra = false; if (a.movs.length) a.movs.at(-1).k1 ??= k + 1; if (a.apaga) { a.int = null; a.apaga = false; } } }
        if (Math.abs(a.v) > 0.3) { a.vdz += (-a.om * a.om * a.dz - 2 * a.om * a.vdz + a.emp) * DT; a.dz += a.vdz * DT; } else a.vdz = 0;
        const ob = objetivo(a);
        if (a.obAnt != null && Math.abs(ob - a.obAnt) > 0.6) { a.r0 = der0 - a.dz - ob; a.q = 0; a.durLat = lim(1.4 + 0.45 * Math.abs(a.r0), 1.8, 4.5); }      // el sitio ha cambiado de golpe: va hacia él poco a poco
        a.obAnt = ob;
        a.der = ob + a.r0 * (1 - sstep(a.q)) + a.dz;
        if (a.gira) { const Q = a.gira, L = Q.arco; Q.s += a.v * DT; const x = Math.min(Q.s, L), z = Math.max(0, Q.s - L); a.u = Q.u + a.dir * (Q.r * Math.sin(x / Q.r) - (Q.vuelta ? z : 0)); a.der = Q.der + Q.sg * (Q.r * (1 - Math.cos(x / Q.r)) + (Q.vuelta ? 0 : z)); }
        if (a.ruta) { const Q = a.ruta; Q.s = Math.min(Q.len, Q.s + a.v * DT); while (Q.i < Q.S.length - 2 && Q.S[Q.i + 1] < Q.s) Q.i++; const i = Q.i, f = lim((Q.s - Q.S[i]) / Math.max(1e-9, Q.S[i + 1] - Q.S[i]), 0, 1); a.u = Q.U[i] + (Q.U[i + 1] - Q.U[i]) * f; a.der = a.dir * (Q.E[i] + (Q.E[i + 1] - Q.E[i]) * f); a.z = Q.Z[i] + (Q.Z[i + 1] - Q.Z[i]) * f; }
        if (a.sale) {                            // se va hacia fuera de la curva hasta quedarse en la cuneta, a unos metros del asfalto
          const S = a.sale, tope = S.lado > 0 ? g.pavDer(a.u, a.dir) + 2.8 : -(g.pavDer(a.u, -a.dir) + 2.8);
          S.vl = Math.min(S.vl + Math.max(1.5, a.v * a.v * S.k - 0.5 * g.mu * 9.81) * DT, 0.45 * Math.abs(a.v)); S.d += S.lado * S.vl * DT; a.der += S.d;
          if ((a.der - tope) * S.lado > 0) { S.d -= a.der - tope; a.der = tope; S.fren = 9; }
        }
        a.dzMax = Math.max(a.dzMax || 0, Math.abs(a.dz));
        una(t, a, 'seDesvia', Math.abs(a.dz) > 0.5, { lado: a.dz > 0 ? 'der' : 'izq' });
        // pisar la línea continua del eje para ponerse a la izquierda (salvo para adelantar a quien la norma deja: art. 88)
        if (!g.auto && der0 - a.W2 >= 0 && a.der - a.W2 < 0 && !g.puedeAdelantar(a.u, a.dir) && g.tE(a.u) === 0 && g.tO(a.u) === 0 && !(a.adel && a.adel.obj.every(exentoLinea))) una(t, a, 'pisaContinua', true);
        // línea continua entre carriles del mismo sentido (via.separa): cruzarla con el centro del vehículo
        if (g.separa && a.dir > 0 && g.sepContinua(a.u)) { const k0 = Math.floor((der0 - g.lat0) / g.w), k1 = Math.floor((a.der - g.lat0) / g.w); if (k0 !== k1 && Math.min(k0, k1) >= 0 && Math.max(k0, k1) < g.N) una(t, a, 'pisaContinua', true); }
        // carril reservado (via.reservado): circular por él sin ser de los autorizados, fuera del trozo donde se puede cruzar
        if (g.reservado && a.dir > 0 && !(g.reservado.tipo === 'vao' ? PUEDE_VAO.includes(a.d.tipo) || a.d.ocupantes >= 2 || a.d.autorizado : ['bus', 'ambulancia', 'policia', 'bomberos'].includes(a.d.tipo))) {
          const R = g.reservado, dentroR = a.u >= R.u0 && a.u <= R.u1 && !g.enPasoReservado(a.u) && Math.abs(a.der - (g.lat0 + (g.N - R.carril + 0.5) * g.w)) < g.w / 2 - 0.3 && a.v > 1.4;
          a.tRes = dentroR ? (a.tRes || 0) + DT : 0; una(t, a, 'porReservado', a.tRes > 1);
        }
        una(t, a, 'exceso', a.v * 3.6 > Math.min(g.vmax, a.d.vMax ?? 1e9) * 1.03 + 1 || (!!g.arcenMotos && a.d.tipo === 'moto' && a.dir > 0 && a.der > g.bordeDer(a.u, 1) && a.v * 3.6 > 32), { kmh: Math.round(a.v * 3.6) });
        if (a.v > 0.5) a.movido = true;
        una(t, a, 'para', a.movido && a.v < 0.05 && a.acc <= 0 && !a.atras);
      }
      const p = g.xy(a.u, latDe(a)), dx = p[0] - x0, dy = p[1] - y0, mov = hyp(dx, dy);
      a.px = p[0]; a.py = p[1]; a.vlat = (latDe(a) + a.dir * der0) / DT;
      if (mov > 1e-4) { const hm = Math.atan2(dy, dx); a.ph = a.v < 0 || a.atras || (a.ruta && a.ruta.paso.atras) ? wrap(hm + PI) : hm; a.sig += mov; }
      una(t, a, 'fuera', a.u * a.dir > g.vista + 25 && !a.libre);
      if (Math.abs(a.u) > g.L - 20) a.fin = true;
    }
  }

  // ---- recorrido de cada actor, sacado de por dónde ha pasado ----
  for (const a of A) {
    avisaAntes(a, eventos);
    a.ru = rutaDe(a, nT);
    if (a.Z) { const R = a.ru, Z = R.Z = new Float32Array(R.nS); for (let i = 0, k = 0; i < R.nS; i++) { while (k < nT - 1 && a.SG[k] < i * R.ds) k++; Z[i] = a.Z[k]; } }
    if (a.T.rem) preparaRemolque(a.ru, a.T.rem);
    a.p = pos(a.ru, a.S[nT - 1]); a.s = a.S[nT - 1];
  }
  // ---- duración útil ----
  let dur = (nT - 1) * DT;
  if (tChoque >= 0) dur = Math.min(dur, tChoque + 5);
  else if (A.some(a => a.plan.length || a.libre || a.orden.length) && A.every(a => a.tPlan >= 0 && a.tOrd >= 0)) dur = Math.min(dur, Math.max(Math.max(...A.map(a => Math.max(a.tPlan, a.tOrd))) + (variante.cola ?? esc.cola ?? 4), esc.durMin ?? 8));
  eventos.sort((x, y) => x.t - y.t); ponAvisos(A, eventos);      // cuándo se enciende cada luz del cuadro (actor.enciende)
  return { g, actores: A, eventos, dur, nT, derrame, ...(cargas ? { cargas } : {}) };
}

// El intermitente se enciende con «antelación suficiente» (RGC art. 109.1; la norma no da segundos: AVISO, en sim.js, es criterio nuestro). Quien lo puso más
// tarde lo lleva ya encendido desde AVISO segundos antes de moverse, sin pisar otra señal ni el desplazamiento anterior. No cambia por dónde ni cuándo se mueve.
// Un movimiento con «tarde: true» en su paso (el error de una versión «mal») se queda como está.
function avisaAntes(a, eventos) {
  a.movs.forEach((m, i) => {
    const cod = m.lado === 'izq' ? 1 : 2, k0 = m.k0; if (m.tarde || a.I[k0] !== cod && a.I[k0 + 1] !== cod) return;
    const antes = a.movs[i - 1], tope = Math.max(0, k0 - Math.round(AVISO / DT), antes ? (antes.k1 ?? antes.k0) + Math.round(0.4 / DT) : 0);
    let k = k0; while (k > tope && (a.I[k - 1] === 0 || a.I[k - 1] === cod)) k--;
    for (let j = k; j <= k0; j++) a.I[j] = cod;
    const e = eventos.filter(e => e.id === a.d.id && e.tipo === 'intermitente' && e.t <= k0 * DT + 1e-6).at(-1); if (e && e.t > k * DT) e.t = k * DT;
  });
}

// Recorrido (como creaRuta de sim.js) a partir de las posiciones de cada instante: puntos cada 0,25 m de camino andado.
function rutaDe(a, nT) {
  const sg = [a.SG[0]], xs = [a.PX[0]], ys = [a.PY[0]], hs = [a.PH[0]];
  for (let k = 1; k < nT; k++) if (a.SG[k] > sg[sg.length - 1] + 1e-4) { sg.push(a.SG[k]); xs.push(a.PX[k]); ys.push(a.PY[k]); hs.push(a.PH[k]); }
  { // un metro y medio más, siguiendo como iba, para que el último instante no caiga fuera del recorrido
    const m = sg.length - 1; let dx = Math.cos(hs[m]), dy = Math.sin(hs[m]);
    if (m > 0) { const L = hyp(xs[m] - xs[m - 1], ys[m] - ys[m - 1]) || 1; dx = (xs[m] - xs[m - 1]) / L; dy = (ys[m] - ys[m - 1]) / L; }
    sg.push(sg[m] + 1.5); xs.push(xs[m] + dx * 1.5); ys.push(ys[m] + dy * 1.5); hs.push(hs[m]);
  }
  const len = sg[sg.length - 1], ds = 0.25, nS = Math.floor(len / ds) + 1;
  const X = new Float32Array(nS), Y = new Float32Array(nS), H = new Float32Array(nS);
  for (let i = 0, j = 0; i < nS; i++) {
    const s = i * ds; while (j < sg.length - 2 && sg[j + 1] < s) j++;
    const f = lim((s - sg[j]) / Math.max(1e-9, sg[j + 1] - sg[j]), 0, 1);
    X[i] = xs[j] + (xs[j + 1] - xs[j]) * f; Y[i] = ys[j] + (ys[j + 1] - ys[j]) * f; H[i] = hs[j] + wrap(hs[j + 1] - hs[j]) * f;
  }
  // intermitentes: tramos del recorrido en los que van puestos (si está parado, solo valen los de ese mismo punto)
  const ints = [], LADO = [null, 'izq', 'der', 'emerg'];
  for (let k = 0, k0 = 0; k <= nT; k++) {
    if (k < nT && a.I[k] === a.I[k0]) continue;
    if (a.I[k0]) {
      const s0 = a.S[k0], s1 = a.S[k - 1], quieto0 = k0 + 1 < k && a.S[k0 + 1] - s0 < 1e-4, quieto1 = k - 2 >= k0 && s1 - a.S[k - 2] < 1e-4;
      ints.push({ a: k0 === 0 || quieto0 || s1 - s0 < 0.05 ? s0 - 0.012 : s0 + 0.02, b: quieto1 || s1 - s0 < 0.05 ? s1 + 0.012 : s1 - 0.02, lado: LADO[a.I[k0]] });
    }
    k0 = k;
  }
  let sFuera = len; { const e = a.ocurrido.fuera; if (e != null) sFuera = a.S[Math.min(nT - 1, Math.round(e / DT))]; }
  return { X, Y, H, ds, len, nS, ints, HR: null, def: a.d, cams: [], sCeda: 0, sAn0: 0, sAn1: len, sFuera };
}

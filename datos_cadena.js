// datos_cadena.js — «Fallos encadenados» (modo_cadena.js): viajes de cuatro escenas. Lo que la clase decide en una se arrastra a las siguientes: el cristal, la distancia, la velocidad,
// lo que tarda en reaccionar quien conduce y lo que frena el coche. El choque, si llega, sale de la simulación con todo eso junto; no está escrito de antemano.
// Lo que se arrastra (est): reac: segundos hasta que pisa el freno; dec: m/s² frenando a fondo; mas: km/h de más por las prisas; hueco: segundos con el de delante; cristal; trae: rótulos.
// CIFRAS ORIENTATIVAS, puestas para que se vea el encadenamiento (1 s de reacción normal; 7 m/s² en seco y 5 en mojado). No salen de ninguna norma. PENDIENTE DE REVISAR POR UN PROFESOR.
const AZUL = 0x2f6fde, ROJO = 0xd6453a, VERDE = 0x3aa655, GRIS = 0x8a8f98, NARANJA = 0xe08a1e, BLANCO = 0xe9e9ee;
export const BASE = { reac: 1, dec: 7, mas: 0, hueco: 2.5, cristal: { agua: 0, sucio: 0, pelicula: 0 }, atrezo: ['cinturon'], trae: [] };
const trae = (e, ...t) => { e.trae = [...e.trae, ...t]; };

// Quien conduce: va a «v0» hasta que se decide, luego a «v» y, desde que el peligro está a la vista (tV), tarda «reac» en frenar con «dec» hasta pararse.
// Con «sigue» (gap en segundos, posición y velocidad del de delante) lleva la distancia elegida.
function mano({ u, v0, v, para, tV, reac, dec, sigue }) {
  let s = u, ant = -1; return (t, w) => {
    if (t <= ant) s = u; else if (ant >= 0) s += w * (t - ant); ant = t; if (t >= tV + reac) return w > 0.05 ? -dec : 0; let q = (t < para ? v0 : v) / 3.6;
    if (sigue && t >= para) { const [ub, vb] = sigue.donde(t), g = ub - s - 4.4, quiero = sigue.hueco * (w || 1); return Math.max(-2.5, Math.min(2.4, (g - quiero) * 0.45 + (vb - w) * 1.3)); } return Math.max(-2.2, Math.min(2.2, (q - w) * 1.4));
  };
}
const A = (e, m, x = {}) => ({ id: 'A', nombre: 'A (tú)', tipo: 'turismo', modelo: 'qashqai', color: AZUL, faros: 'cruce', u: m.u, v: m.v0, vel: 140, atento: false, cede: false, exceso: true, pedales: mano(m), ...x });
// Cuándo llega A a un sitio si no pasa nada, y a qué velocidad: el peligro está siempre en el mismo sitio y se ve a la misma distancia
const llega = (m, hasta) => { const f = mano({ ...m, tV: 1e9 }); let s = m.u, w = m.v0 / 3.6, k = 0; for (; k < 60 && s < hasta; k += 0.05) { w += f(k, w) * 0.05; s += w * 0.05; } return [k, w]; };
const parado = (id, u, x = {}) => ({ id, nombre: 'Coche', tipo: 'turismo', color: GRIS, u, parado: true, faros: 'cruce', ...x });
const aparcados = L => L.map(([id, tipo, color, u]) => ({ id, nombre: tipo === 'furgo' ? 'Furgoneta' : 'Coche', tipo, color, u, carril: 'aparca', parado: true, faros: 'no' }));

// ---- un paso de peatones en una calle: el peatón sale cuando a A le faltan «d» metros ----
function paso(e, { v0, v, para, d, u = -90, peaton = {}, K = [], pega }) {
  const m = { u, v0, v, para, reac: e.reac, dec: e.dec }, [tV, w] = llega(m, pega - 1.2 - 2.2 - d), falta = d, pide = w * e.reac + w * w / 2 / e.dec, sobra = falta - pide, susto = sobra < 3;
  return { tV, d: falta, sobra, obst: { id: 'P', u: pega - 0.6 }, w: { n: 'Viaje', ok: sobra > 0, actores: [A(e, { ...m, tV }), { id: 'P', nombre: 'Peatón', tipo: 'peaton', modelo: 'adulto3', color: NARANJA, u: pega, camino: susto ? [[pega, 4.9], [pega, 1.9]] : [[pega, 4.9], [pega, -6.5]], cuando: { t: tV - 0.25 }, vel: susto ? 6.5 : 5.2, ...peaton }, ...K], cristal: e.cristal, atrezo: { A: e.atrezo } } };
}
// ---- cola parada: aparece a «d» metros ----
function cola(e, { v0, v, para, d, u, uc, x = [] }) { const m = { u, v0, v, para, reac: e.reac, dec: e.dec }, [tV, w] = llega(m, uc - 4.4 - d), falta = d, pide = w * e.reac + w * w / 2 / e.dec; return { tV, d: falta, sobra: falta - pide, obst: { id: 'Q', u: uc - 2.2 }, w: { n: 'Viaje', ok: falta > pide, cristal: e.cristal, atrezo: { A: e.atrezo }, actores: [A(e, { ...m, tV }), parado('Q', uc, { color: ROJO }), parado('Q2', uc + 7.4, { color: BLANCO }), parado('Q3', uc + 14.8, { color: VERDE }), ...x] } }; }
// ---- el de delante frena de golpe hasta pararse ----
function frenazo(e, { v0, vb, para, tV, u, ub, decB, B = {}, x = [], nombre = 'el coche de delante' }) { const b = vb / 3.6, hasta = ub + b * tV, q = t => (t < tV ? [ub + b * t, b] : [hasta, 0]), m = { u, v0, v: vb, para, tV, reac: e.reac, dec: e.dec, sigue: { hueco: e.hueco, donde: q } };
  return { tV, nombre, sobra: null, obst: { id: 'B', delante: true }, w: { n: 'Viaje', ok: true, cristal: e.cristal, atrezo: { A: e.atrezo }, actores: [A(e, m), { id: 'B', nombre: 'B', tipo: 'turismo', color: ROJO, u: ub, v: vb, vel: vb, exceso: true, faros: 'cruce', pedales: (t, w) => (t < tV ? Math.max(-1, Math.min(1, (b - w) * 2)) : w > 0.05 ? -decB : 0), ...B }, ...x] } }; }

const CALLE = { clase: 'calle', carriles: 1, vista: 90, vmax: 30 };
const HELADA = { escarcha: 0.9, hueco: true };
export const VIAJES = [
  { id: 'V1', titulo: 'Llego tarde', sitio: 'Invierno, de casa al trabajo', pasos: [
    { id: 'hielo', donde: 'En la calle de casa', para: 0.6, cristal: { escarcha: 1 }, esc: { ambiente: 'amanecer', dur: 20, via: { ...CALLE, pasos: [-20] , aparca: { u0: -92, u1: -34 } } },
      p: 'Ha helado y vas con prisa. El cristal está blanco. ¿Qué haces?', op: ['Rasco el cristal entero, aunque llegue tarde', 'Hago un hueco para mirar y salgo ya'],
      mal: { corto: 'Saliste mirando por un hueco en el hielo', luego: 'Ves menos: tardas medio segundo más en darte cuenta', aplica: e => { e.reac += 0.6; e.cristal = HELADA; trae(e, 'Cristal helado'); } }, bien: 'Rascaste el cristal entero',
      haz: e => paso(e, { u: -84, v0: 8, v: 25, para: 0.6, pega: -20, d: 17, K: aparcados([['K1', 'turismo', GRIS, -70], ['K2', 'turismo', VERDE, -58.5], ['K3', 'furgo', BLANCO, -40]]) }) },
    { id: 'calle', donde: 'Una calle de 30', para: 2.2, esc: { ambiente: 'amanecer', dur: 18, limite: 30, via: { ...CALLE, vista: 110, pasos: [20], aparca: { u0: -80, u1: 10 }, senales: [{ tipo: 'R-301', texto: '30', u: -74, s: 1 }] } },
      p: 'Llegas diez minutos tarde. La calle es de 30. ¿A cuánto vas?', op: ['A 30, aunque llegue tarde', 'A 45, que no hay nadie'],
      mal: { corto: 'Fuiste a 45 en una calle de 30', luego: 'Sigues con prisa: vas más rápido y más cerca de los demás', aplica: e => { e.mas = 15; e.prisa = true; e.hueco = 1.8; trae(e, 'Con prisa'); } }, bien: 'Fuiste a 30',
      haz: (e, a) => paso(e, { u: -96, v0: 28 + a.mas, v: 30 + e.mas, para: 2.2, pega: 20, d: 25, K: aparcados([['K1', 'turismo', NARANJA, -66], ['K2', 'turismo', GRIS, -52], ['K3', 'turismo', BLANCO, -33]]) }) },
    { id: 'pegado', donde: 'La carretera', para: 2.4, esc: { ambiente: 'dia', dur: 20, via: { clase: 'convencional', vmax: 90, vista: 200, linea: [[null, 'continua']] } },
      p: 'B va a 70 y no puedes adelantar. ¿Cómo lo sigues?', op: ['Dejando más de dos segundos', 'Cerca, a ver si se aparta'],
      mal: { corto: 'Te pegaste a B', luego: 'Te has quedado sin metros delante', aplica: e => { e.hueco = e.prisa ? 0.9 : 1.1; e.pegado = true; trae(e, 'Pegado'); } }, bien: 'Dejaste sitio delante',
      entra: e => { if (e.cristal === HELADA) { e.cristal = { vaho: 0.7 }; e.reac -= 0.2; e.trae = e.trae.map(q => (q === 'Cristal helado' ? 'Cristal empañado' : q)); } },
      haz: (e, a) => { void a; return frenazo(e, { u: -190, ub: -146, v0: 70, vb: 70, para: 2.4, tV: 10, decB: 7 }); } },
    { id: 'colegio', donde: 'Al llegar, el colegio', final: true, esc: { ambiente: 'dia', dur: 20, limite: 30, via: { ...CALLE, vista: 110, pasos: [30], aparca: { u0: -80, u1: 20 }, senales: [{ tipo: 'P-21', u: -60, s: 1 }, { tipo: 'R-301', texto: '30', u: -74, s: 1 }] } },
      haz: e => paso(e, { u: -96, v0: 30 + e.mas, v: 30 + e.mas, para: 0, pega: 30, d: e.pegado ? 20.5 : 25, peaton: { modelo: 'nino', nombre: 'Niño' }, K: aparcados([['K1', 'furgo', BLANCO, -60], ['K2', 'turismo', GRIS, -42]]) }) }] },
  { id: 'V2', titulo: 'De vuelta a casa', sitio: 'Autovía, anocheciendo y con lluvia', pasos: [
    { id: 'sueno', donde: 'Dos horas conduciendo', para: 1.4, esc: { ambiente: 'atardecer', dur: 22, via: { clase: 'autovia', carriles: 2, vmax: 120, vista: 240 } },
      p: 'Llevas más de dos horas conduciendo y bostezas. ¿Qué haces?', op: ['Paro en la próxima área y descanso', 'Sigo, que quedan 100 kilómetros'],
      mal: { corto: 'Seguiste con sueño', luego: 'Tardas casi un segundo más en reaccionar', aplica: e => { e.reac += 0.8; trae(e, 'Con sueño'); } }, bien: 'Paraste a descansar',
      haz: e => frenazo(e, { u: -300, ub: -214, v0: 100, vb: 100, para: 1.4, tV: 8, decB: 6 }) },
    { id: 'lluvia', donde: 'Empieza a llover', para: 2, esc: { ambiente: { hora: 'atardecer', tiempo: { lluvia: 0.8 } }, dur: 26, via: { clase: 'autovia', carriles: 2, vmax: 120, vista: 260, firme: 'mojado' } },
      p: 'Empieza a llover fuerte. El límite es 120. ¿A cuánto vas?', op: ['Bajo a 80', 'Sigo a 110, que el límite es 120'],
      mal: { corto: 'No bajaste la velocidad con la lluvia', luego: 'Necesitas muchos más metros para parar', aplica: e => { e.vel = 110; trae(e, 'Deprisa'); } }, bien: 'Bajaste la velocidad con la lluvia',
      entra: e => { e.dec = 5; e.cristal = { agua: 0.7, limpia: 2 }; },
      haz: e => cola(e, { u: -330, v0: 100, v: e.vel || 80, para: 2, uc: 70, d: 163 }) },
    { id: 'camion', donde: 'Detrás de un camión', para: 2.4, cristal: { agua: 1, cortina: 0.5, limpia: 2 }, esc: { ambiente: { hora: 'atardecer', tiempo: { lluvia: 0.8 } }, dur: 24, via: { clase: 'autovia', carriles: 2, vmax: 120, vista: 240, firme: 'mojado' } },
      p: 'Un camión te echa el agua encima y casi no ves. ¿Qué haces?', op: ['Me quedo lejos, hasta ver bien', 'Me pego a sus luces, que me guían'],
      mal: { corto: 'Te pegaste al camión para guiarte', luego: 'Sus ruedas te tapan el cristal de agua', aplica: e => { e.hueco = e.vel ? 1.3 : 1.5; e.cristal = { agua: 1, cortina: 0.75, limpia: 2 }; e.reac += 0.2; trae(e, 'Pegado al camión'); } }, bien: 'Te quedaste lejos del camión', entra: e => { e.hueco = e.vel ? 2.2 : 3; },
      haz: e => frenazo(e, { u: -260, ub: -190, v0: 80, vb: 80, para: 2.4, tV: 10, decB: 4.5, nombre: 'el camión', B: { nombre: 'Camión', tipo: 'camion', color: BLANCO } }) },
    { id: 'cola', donde: 'Ya casi en casa', final: true, esc: { ambiente: { hora: 'atardecer', tiempo: { lluvia: 0.9 } }, dur: 24, via: { clase: 'autovia', carriles: 2, vmax: 120, vista: 260, firme: 'mojado' } },
      entra: e => { if (e.cristal.cortina) { e.cristal = { agua: 0.9, limpia: 2 }; e.reac -= 0.2; } }, haz: e => cola(e, { u: -300, v0: e.vel || 80, v: e.vel || 80, para: 0, uc: 40, d: 142 }) }] },
  { id: 'V3', titulo: 'Coche cargado y puerto', sitio: 'De vacaciones, bajando un puerto', pasos: [
    { id: 'ruedas', donde: 'Salís de vacaciones', para: 0.8, esc: { ambiente: 'dia', dur: 22, via: { clase: 'convencional', vmax: 90, vista: 200, linea: [[null, 'continua']] } },
      p: 'Vais cargados y las ruedas están muy gastadas. ¿Qué haces?', op: ['Las cambio antes de salir', 'Ya las cambiaré a la vuelta'],
      mal: { corto: 'Saliste con las ruedas gastadas', luego: 'Agarran menos: necesitas más metros para parar', aplica: e => { e.dec -= 1.6; trae(e, 'Ruedas gastadas'); } }, bien: 'Cambiaste las ruedas', entra: e => { e.atrezo = ['cinturon', 'cajasAtadas']; },
      haz: e => cola(e, { u: -200, v0: 70, v: 80, para: 0.8, uc: 20, d: 72 }) },
    { id: 'ninos', donde: 'Pelea en el asiento de atrás', para: 2.4, esc: { ambiente: 'dia', dur: 20, via: { clase: 'convencional', vmax: 90, vista: 200, linea: [[null, 'continua']] } },
      p: 'Los niños se pelean detrás. ¿Qué haces?', op: ['Paro en un sitio seguro y lo arreglo', 'Voy mirando por el espejo y les riño'],
      mal: { corto: 'Fuiste pendiente de la pelea de atrás', luego: 'Miras menos la carretera: tardas un segundo más', aplica: e => { e.reac += 0.9; trae(e, 'Distraído'); } }, bien: 'Paraste a poner paz',
      haz: e => frenazo(e, { u: -220, ub: -160, v0: 75, vb: 75, para: 2.4, tV: 9, decB: 5 }) },
    { id: 'puerto', donde: 'Bajando el puerto', para: 2.2, esc: { ambiente: 'dia', dur: 24, via: { clase: 'convencional', vmax: 90, vista: 220, linea: [[null, 'continua']], pendiente: { sube: -1, pct: 8 } } },
      p: 'Bajada larga, del 8 %, y vais cargados. ¿Cómo bajas?', op: ['En marcha corta y despacio', 'En marcha larga, pisando el freno'],
      mal: { corto: 'Bajaste el puerto pisando el freno', luego: 'Los frenos se han calentado y agarran menos', aplica: e => { e.dec *= 0.72; e.vel = 80; trae(e, 'Frenos calientes'); } }, bien: 'Bajaste en marcha corta', entra: e => { e.vel = 60; },
      haz: e => cola(e, { u: -230, v0: 70, v: e.vel, para: 2.2, uc: 50, d: 108 }) },
    { id: 'rebano', donde: 'Al final de la bajada', final: true, esc: { ambiente: 'atardecer', dur: 22, via: { clase: 'convencional', vmax: 90, vista: 200, linea: [[null, 'continua']], pendiente: { sube: -1, pct: 6 } } },
      haz: e => cola(e, { u: -190, v0: e.vel, v: e.vel, para: 0, uc: 20, d: 88 }) }] },
];

// Lo que trae puesto quien conduce al empezar la escena k, y lo que lleva después de decidir. d: decisiones, 0 bien, 1 mal
export function estados(viaje, d, k) { const e = { ...BASE, trae: [] }; let antes; for (let j = 0; j <= k; j++) { const p = viaje.pasos[j]; if (p.entra) p.entra(e); if (j === k) antes = { ...e, trae: [...e.trae] }; if (p.mal && d[j] === 1) p.mal.aplica(e); } return { antes, e }; }
// La escena k con las decisiones d: { esc (para el visor), sobra, d }
export function monta(viaje, d, k) { const p = viaje.pasos[k], { antes, e } = estados(viaje, d, k), r = p.haz(e, antes); if (p.cristal && d[k] == null) r.w.cristal = p.cristal; /* antes de decidir */ return { ...r, e, antes, esc: { id: `${viaje.id}-${k + 1}`, titulo: `${viaje.titulo}: ${p.donde}`, yo: 'A', golpe: p.final || k ? 'Choque' : 'Golpe', ...p.esc, variantes: [r.w] } }; }

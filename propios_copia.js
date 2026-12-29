// propios_copia.js — «Hacer una copia y cambiarla»: pasa una de nuestras escenas a un caso del creador, si con sus piezas se puede montar.
// No se da por buena sin comprobarla: la copia se simula y tiene que pasar lo mismo que en la escena (quién pasa antes, si chocan, si adelanta…).
// Si no se puede, dice por qué, con palabras corrientes. Lo que se pierde por el camino (coches aparcados, la noche…) va en «avisos».
import { simula, geomDe, velCalle, creaRuta } from './sim.js?v=a8226eda75';
import { SENALES_PONER, CIFRAS, MAX_PIEZAS } from './propios_piezas.js?v=a8226eda75';

const no = porque => ({ ok: false, caso: null, avisos: [], porque }), r1 = n => Math.round(n * 10) / 10, hex = n => '#' + (n >>> 0).toString(16).padStart(6, '0').slice(-6), entre = (n, a, b) => Math.max(a, Math.min(b, n));
const DE_PIE = ['peaton', 'peaton_perro', 'silla_ruedas'], VA = { luces: 1, avisa: 1 };
// Lo que cambia de verdad lo que pasa y el creador no tiene. El resto de lo que lleve la escena son detalles de dibujo.
const RARO = { agente: 'hay un agente dirigiendo', tranvia: 'hay un tranvía', bici: 'hay un carril bici', pasoBici: 'hay un paso para bicis', avanza: 'hay una línea adelantada', avanzaMotos: 'hay una línea adelantada', retrasa: 'la línea está retrasada', tierra: 'hay un camino de tierra', unico: 'hay una calle de un solo sentido', cebra: 'la glorieta tiene un paso de peatones', interior: 'la glorieta es especial',
  curva: 'la carretera tiene curvas', pendiente: 'hay cuestas', rasante: 'hay un cambio de rasante', cuesta: 'hay cuestas', apartadero: 'hay un apartadero', deceleracion: 'hay un carril de salida', estrecho: 'la calzada se estrecha', reservado: 'hay un carril reservado', bus: 'hay un carril bus', viento: 'hay viento fuerte', tunel: 'hay un túnel', aparca: 'hay sitios para aparcar', trasvase: 'hay un paso al otro lado de la autovía', pasoNivel: 'hay un paso a nivel', obra: 'la obra corta un carril con paso alterno', pierde: 'se acaba un carril', reversible: 'hay un carril reversible', central: 'hay un carril central', separa: 'hay carriles separados', pasos: 'la carretera tiene paso de peatones', bicis: 'hay un carril bici', frenado: 'hay un lecho de frenado', lento: 'hay un carril lento' };
const RARO_ESC = { charco: 'hay charcos', derrame: 'hay aceite en el suelo', suelos: 'el suelo cambia por el camino', compara: 'compara varias versiones a la vez', testigo: 'va de los testigos del coche', mecanico: 'va de una avería del coche', ruedas: 'va de las ruedas', cristal: 'va del parabrisas', agente: 'hay un agente dirigiendo', gente: 'hay gente haciendo cosas en la calle' };
const RARO_ACT = { libre: 'maniobra marcha atrás o aparca', fisica: 'derrapa, vuelca o lleva una avería', giro: 'está cruzado en la calzada', puerta: 'abre una puerta', paraEn: 'se para a esperar', manos: 'lucha con el viento', carga: 'lleva la carga suelta', deja: 'renuncia a pasar', bloquea: 'se queda parado en medio del cruce', saltaAgente: 'no hace caso al agente', saltaVia: 'se salta el paso a nivel', oye: 'oye una sirena', emerg: 'lleva las emergencias', avisos: 'hace algo que hay que ir contando (un gesto, algo que cae)', pasaAmbar: 'pasa en ámbar', cruzaEnRojo: 'cruza en rojo' };

// Suceso a suceso, lo que cuenta de una escena: quién pasa y en qué orden, los golpes y las maniobras.
function firma(sim, ids) {
  const N = id => ids[id], E = sim.eventos.filter(e => N(e.id)), g = sim.eventos.find(e => e.tipo === 'choque'), hasta = g ? g.t : 1e9, S = {};
  const de = (tipo) => E.filter(e => e.tipo === tipo && e.t < hasta).map(e => N(e.id));
  S.choque = g ? [N(g.id) || '?', N(g.con) || '?'].sort().join('+') : ''; S.orden = g ? '' : [...new Set(de('entra'))].join('>');
  for (const k of ['adelantado', 'desiste', 'cedePeaton']) S[k] = [...new Set(de(k))].sort().join();
  return S;
}
const DICE = { choque: 'no chocan los mismos', orden: 'no pasan en el mismo orden', adelantado: 'los adelantamientos salen distintos', desiste: 'los adelantamientos salen distintos', cedePeaton: 'no ceden igual al peatón' };

// H: { valida, aEscena, letra, velMax, velMaxVia, VEH_CASO, MAX_VEHICULOS, MAX_PEATONES, MAX_SITIO, MAX_RETRASO, limpiaNombre } de propios.js
export function copiaDe(esc, H) {
  if (!esc) return no('No hay ninguna escena puesta.'); if (esc.propio) return no('Ya es un caso propio: ábrelo y cámbialo.');
  const via = !!esc.via, cr = !!esc.cruce, o = esc.via || esc.cruce || esc.glorieta || {}, B = esc.variantes.find(v => v.ok) || esc.variantes[0], M = esc.variantes.find(v => v.ok === false), avisos = [];
  for (const k in RARO_ESC) if (esc[k]) return no(`No se puede copiar: ${RARO_ESC[k]}, y el creador no lo tiene.`);
  for (const k in RARO) if (o[k] && (!Array.isArray(o[k]) || o[k].length)) { if (k === 'pasos' && cr) continue; return no(`No se puede copiar: ${RARO[k]}, y el creador no lo tiene.`); }
  if (B.cond && Object.keys(B.cond).some(k => k !== 'firme')) return no('No se puede copiar: la carretera cambia de una versión a otra.');
  const c = { v: 1, nombre: H.limpiaNombre((esc.corto || esc.titulo).slice(0, 50) + ' (copia)'), senal: '', peatones: [], vehiculos: [] }; let giro = 0;
  if (via) {
    if (!['convencional', 'autovia'].includes(o.clase)) return no('No se puede copiar: es una calle o un camino, y el creador solo tiene carretera de doble sentido y autovía.');
    if (o.clase === 'autovia' ? (o.carriles ?? 2) !== 2 : o.carriles) return no('No se puede copiar: la vía tiene más carriles de los que sabe hacer el creador.');
    if (o.linea && !o.linea.every(l => l[1] === 'discontinua')) return no('No se puede copiar: lleva línea continua, y el creador solo tiene línea discontinua.');
    if (o.sinSenales === false) return no('No se puede copiar.'); c.tipo = 'carretera'; c.forma = o.clase !== 'autovia' ? 'doble' : o.aceleracion ? 'acel' : 'autovia';
  } else if (cr) {
    if (typeof (o.carriles ?? 1) !== 'number' || (o.carriles ?? 1) !== 1) return no('No se puede copiar: alguna calle tiene más de un carril por sentido, y el cruce del creador solo tiene uno.');
    if (o.semaforo) c.senal = 'semaforo'; c.tipo = 'cruce'; c.forma = o.forma === 'T' ? 'T' : 'cruz'; if (c.forma === 'T') giro = 1 - (o.falta ?? 1);
    const S = (o.senal || []).map(x => x || ''), en = [0, 1, 2, 3].filter(q => S[q]);
    if (en.length) {
      const s = S[en[0]]; if (en.some(q => S[q] !== s)) return no('No se puede copiar: cada calle tiene una señal distinta, y en el creador es la misma para las dos.');
      if (c.forma !== 'T' && en[0] % 2 === 0) giro = 1; const G = en.map(q => (q + giro + 4) % 4).sort().join();
      if (!(c.forma === 'T' ? G === '3' : G === '1,3')) { if (en.length === 1 && c.forma !== 'T') avisos.push('La señal queda en las dos calles enfrentadas.'); else return no('No se puede copiar: la señal está en una calle en la que el creador no la pone.'); }
      c.senal = s;
    }
  } else if (esc.glorieta) { c.tipo = (o.carriles ?? 1) === 2 ? 'glorieta2' : 'glorieta1'; c.forma = 'cruz'; if ((o.carriles ?? 1) > 2) return no('No se puede copiar: la glorieta tiene más de dos carriles.'); } else return no('No se puede copiar: no es un cruce, una glorieta ni una carretera.');
  const Q = q => ((q + giro) % 4 + 4) % 4, amb = esc.ambiente, tiempo = typeof amb === 'string' ? amb : amb && amb.tiempo && (amb.tiempo.nieve ? 'nieve' : amb.tiempo.lluvia ? 'lluvia' : '');
  const firme = o.firme || (B.cond || {}).firme || (o.mojado ? 'mojado' : ''); if (firme && firme !== 'seco') { c.suelo = { mojado: 'lluvia', nieve: 'nieve', hielo: 'hielo' }[firme]; if (!c.suelo) return no('No se puede copiar: el suelo es especial.'); }
  else if (tiempo === 'lluvia' || tiempo === 'nieve') { c.suelo = tiempo; } else if (amb) avisos.push('La copia es de día y con buen tiempo.');

  // ---- quién va ----
  const ids = {}, L = [...B.actores].sort((a, b) => (b.id === esc.yo) - (a.id === esc.yo)), piezas = [], g = geomDe(esc); let apar = 0;
  for (const a of L) {
    const R = a.ruta || {}, tuerce = Object.keys(RARO_ACT).find(k => (k === 'emerg' ? false : a[k] || R[k]) && !(Array.isArray(a[k]) && !a[k].length));
    if (R.camina != null || R.pts) { avisos.push('Sin la gente que solo pasea.'); continue; }
    if (R.fijo || (via && a.parado)) {
      if (via) { if (!a.averiado) { apar++; continue; } piezas.push({ que: 'averiado', sitio: entre(Math.round(a.u), -H.MAX_SITIO, H.MAX_SITIO), sentido: a.sentido === -1 ? -1 : 1, donde: a.carril === 'arcen' ? 'arcen' : 'carril' }); if (a.carril !== 'arcen' && (a.carril ?? 1) !== 1) return no('No se puede copiar: hay un coche parado en un carril en el que el creador no lo pone.'); }
      else apar++; continue;
    }
    if (tuerce) return no(`No se puede copiar: ${a.id === esc.yo ? 'tu vehículo' : a.nombre} ${RARO_ACT[tuerce]}, y el creador no sabe hacerlo.`);
    if (DE_PIE.includes(a.tipo)) {
      if (cr && R.cruza != null) { c.peatones.push({ cruza: Q(R.cruza), lado: R.lado === 'izq' ? 'izq' : 'der', retraso: ((a.dLin ?? 6) - 6) / 1.3 + (a.t0 || 0), ...(a.tipo !== 'peaton' ? { quien: a.tipo } : {}) }); ids[a.id] = 'P' + c.peatones.length; continue; }
      return no('No se puede copiar: hay alguien a pie que hace algo que el creador no sabe hacer.');
    }
    if (!H.VEH_CASO.includes(a.tipo)) return no(`No se puede copiar: lleva «${String(a.nombre).toLowerCase()}», y el creador no tiene ese vehículo.`);
    if (a.tipo === 'bomberos' && a.urgencia !== false) return no('No se puede copiar: hay un vehículo de urgencias en servicio.');
    const i = c.vehiculos.length, d = { tipo: a.tipo, color: hex(a.color), cede: a.cede !== false && a.atento !== false }; ids[a.id] = H.letra(i);
    if (i >= H.MAX_VEHICULOS) return no(`No se puede copiar: lleva más de ${H.MAX_VEHICULOS} vehículos.`);
    if (via) {
      const s = a.sentido === -1 ? -1 : 1, vM = H.velMaxVia(a.tipo, c.forma), v = a.vel ?? a.v ?? o.vmax ?? 90, u = a.u ?? 0; Object.assign(d, { sentido: s, carril: a.carril === 'acel' ? 'acel' : a.carril === 2 && c.forma !== 'doble' ? 'izq' : 'der', hace: 'sigue', vel: entre(Math.round(v), 10, vM) });
      if (![undefined, 1, 2, 'acel'].includes(a.carril) || (a.carril === 2 && c.forma === 'doble')) return no('No se puede copiar: alguien va por un sitio (el arcén, por ejemplo) en el que el creador no lo pone.');
      if (Math.round(v) > vM) avisos.push(`${ids[a.id]} va a ${vM} km/h: es lo máximo del creador.`);
      for (const p of a.plan || []) {
        if (p.haz === 'luces' && p.suceso) return no('No se puede copiar: la escena va contando cosas (una luz, un gesto) que el creador no sabe contar.'); if (VA[p.haz]) continue; const en = p.cuando && p.cuando.u, O = d.ordenes || [];
        if (p.haz === 'vel' && !p.cuando) d.vel = entre(Math.round(p.v), 10, vM);
        else if (p.haz === 'vel' && typeof en === 'number') d.ordenes = [...O, { en: r1(en), vel: entre(Math.round(p.v), 5, vM) }];
        else if (p.haz === 'para' && p.u != null && p.seg) d.ordenes = [...O, { en: r1(p.u), para: entre(p.seg, 0.5, 20) }];
        else if (p.haz === 'adelanta' && p.lateral == null && !Array.isArray(p.a) && d.hace === 'sigue') { d.hace = 'adelanta'; d.aQuien = p.a; }
        else if (p.haz === 'carril' && d.carril === 'acel' && p.a === 1 && d.hace === 'sigue') d.hace = 'incorpora';
        else return no(`No se puede copiar: ${a.id === esc.yo ? 'tu vehículo' : a.nombre} hace una maniobra que el creador no sabe hacer.`);
      }
      if (d.carril === 'acel' && d.hace !== 'incorpora') return no('No se puede copiar: alguien se queda en el carril de entrada.');
      const fuera = Math.max(0, -s * u - H.MAX_SITIO); d.sitio = r1(entre(u + s * fuera, -H.MAX_SITIO, H.MAX_SITIO)); d.t = (a.t0 || 0) + fuera / (v / 3.6); if (Math.abs(u + s * fuera) > H.MAX_SITIO) return no('No se puede copiar: alguien empieza demasiado lejos.');
    } else {
      if (R.entra == null || R.traza) return no('No se puede copiar: alguien hace un recorrido que el creador no sabe hacer.');
      const e = Q(R.entra), sal = cr ? { der: 1, recto: 2, izq: 3 }[R.gira || 'recto'] : R.salidas; if (!sal || sal > 4) return no('No se puede copiar: alguien hace un recorrido que el creador no sabe hacer.');
      const ru = cr ? null : creaRuta(g, R), vel = { ...velCalle(esc, g, { entra: R.entra, sale: (R.entra + sal) % 4 }), ...(a.vel || {}) }, vM = H.velMax(a.tipo), v = entre(Math.round(vel.llega), 10, vM), d0 = cr ? a.dLin : ru.sCeda - (a.s0 || 0); if (cr && d0 == null) return no('No se puede copiar: alguien empieza ya dentro del cruce.');
      if (!cr && a.ang0 != null || (!cr && d0 < 2)) return no('No se puede copiar: alguien empieza ya dentro de la glorieta, y en el creador todos llegan desde fuera.');
      if (Math.round(vel.llega) > vM) return no(`No se puede copiar: van a más de ${vM} km/h, y en el creador no se puede en un cruce o una glorieta.`);
      Object.assign(d, { entra: e, sale: (e + sal) % 4, carril: c.tipo === 'glorieta2' && R.cEnt === 0 ? 'int' : 'ext', vel: v }); d.t = (a.t0 || 0) + (d0 - (cr ? 70 : ru.sCeda)) / (v / 3.6);
      if (a.ordenes) d.ordenes = a.ordenes.map(q => (q.seg != null ? { en: q.en, para: q.seg } : { en: q.en, vel: q.v }));
    }
    c.vehiculos.push(d);
  }
  if (!c.vehiculos.length) return no('No se puede copiar: no hay ningún vehículo en marcha.'); if (c.peatones.length > H.MAX_PEATONES) return no(`No se puede copiar: hay más de ${H.MAX_PEATONES} peatones.`);
  for (const d of c.vehiculos) if (d.aQuien) { const j = c.vehiculos[H.letra(0) && [...'ABCDEF'].indexOf(ids[d.aQuien])]; if (!j || j.sentido !== d.sentido || j.carril !== d.carril) return no('No se puede copiar: adelanta a alguien que el creador no puede poner.'); delete d.aQuien; }
  if (apar) avisos.push(apar === 1 ? 'Sin el vehículo aparcado.' : 'Sin los vehículos aparcados.');
  const S = via ? o.senales || [] : esc.senales || []; let quitadas = 0;      // las señales que también tiene el creador
  for (const s of S) { const cif = +s.texto, bien = Object.hasOwn(SENALES_PONER, s.tipo) && (s.tipo !== 'R-301' || CIFRAS.includes(cif)) && !s.sale && !s.junto && (!via || Math.abs(s.u) <= H.MAX_SITIO) && piezas.length < MAX_PIEZAS; if (!bien) { quitadas++; continue; } piezas.push({ que: 'senal', cod: s.tipo, ...(s.tipo === 'R-301' ? { cifra: cif } : {}), ...(via ? { sitio: Math.round(s.u), sentido: s.s === -1 ? -1 : 1 } : { brazo: Q(s.q ?? 3) }) }); }
  if (quitadas) avisos.push('Faltan algunas señales.'); if (piezas.length > MAX_PIEZAS) return no('No se puede copiar: lleva demasiadas cosas en la calle.'); if (piezas.length) c.piezas = piezas;
  const t0 = Math.min(...c.vehiculos.map(d => d.t), ...(cr ? c.peatones.map(p => p.retraso) : [])); for (const d of c.vehiculos) { d.retraso = r1(d.t - t0); delete d.t; } for (const p of c.peatones) p.retraso = r1(p.retraso - t0);
  if ([...c.vehiculos, ...c.peatones].some(d => d.retraso > H.MAX_RETRASO)) return no('No se puede copiar: unos salen demasiado después que otros.');

  // ---- ¿pasa lo mismo? ----
  const prueba = (caso, k) => { const r = H.valida(caso); if (!r.ok) return null; const e = H.aEscena(r.caso); return e.variantes[k] ? firma(simula(e, e.variantes[k], {}), Object.fromEntries(e.variantes[k].actores.map(a => [a.id, a.id]))) : null; };
  const quiere = firma(simula(esc, B, {}), ids), dif = (f, q) => Object.keys(DICE).find(k => f[k] !== q[k]); let f = prueba(c, 0); if (!f) return no('No se puede copiar: ' + (H.valida(c).errores[0] || 'no encaja en el creador.').replace(/^./, x => x.toLowerCase()));
  // el creador acelera y frena a su manera: si no sale igual a la primera, se prueba a mover un poco a uno
  const plazo = performance.now() + 1200;
  if (dif(f, quiere)) busca: for (const m of [0.5, -0.5, 1, -1, 1.5, -1.5, 2.5]) for (const d of c.vehiculos) { const r = d.retraso; if (performance.now() > plazo) break busca; if (r + m < 0) continue; d.retraso = r1(r + m); f = prueba(c, 0); if (f && !dif(f, quiere)) break busca; d.retraso = r; f = prueba(c, 0); }
  const k = dif(f, quiere); if (k) return no(`No se puede copiar: al montarla con las piezas del creador no pasa lo mismo (${DICE[k]}).`);
  // ---- la versión «Mal»: el error típico que da el mismo resultado ----
  if (M) {
    const malo = firma(simula(esc, M, {}), ids), cambia = a => { const b = M.actores.find(x => x.id === a.id); return !!b && JSON.stringify({ ...a, vel: a.vel, avisos: 0 }) !== JSON.stringify({ ...b, vel: b.vel, avisos: 0 }); }, X = B.actores.filter(a => /^[A-F]$/.test(ids[a.id] || '') && cambia(a)).sort((a, b) => (b.id === esc.yo) - (a.id === esc.yo)); let puesto = false;
    if (malo.choque || !X.length) for (const a of X) {
      const b = M.actores.find(x => x.id === a.id), E = [...(b.frenaTarde ? ['tarde'] : []), ...(b.cede === false || b.stop === false || b.saltaRojo ? ['nocede'] : []), ...(b.atento === false || b.mira === false ? ['nomira', 'nocede'] : []), ...(b.exceso || (b.vel && JSON.stringify(b.vel) !== JSON.stringify(a.vel)) ? ['deprisa'] : []), ...(b.cedePie != null && b.cedePie !== a.cedePie ? ['nocede', 'nomira'] : []), ...(b.hueco != null ? ['justo'] : []), ...(b.reac > (a.reac ?? 0.8) ? ['tarde'] : [])];
      for (const error of new Set(E)) { const mal = { i: [...'ABCDEF'].indexOf(ids[a.id]), error }, da = m => { const z = prueba({ ...c, mal: m }, 1); return !!z && z.choque === malo.choque; }; if (E.length && malo.choque) for (const mas of [0, -0.5, 0.5, -1, 1, -1.5, 1.5, -2, 2, -3, 3]) { const m = { ...mal, ...(mas ? { mas } : {}) }; if (da(m)) { c.mal = m; puesto = true; break; } } else if (da(mal)) { c.mal = mal; puesto = true; } if (puesto) break; } if (puesto) break;
    }
    if (!puesto) avisos.push('Sin la versión «Mal»: ponla tú en «Bien y mal».');
  }
  const r = H.valida(c); return r.ok ? { ok: true, caso: r.caso, avisos: [...new Set(avisos)], porque: '' } : no('No se puede copiar: no encaja en el creador.');
}

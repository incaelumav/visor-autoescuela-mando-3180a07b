// choque.js — las cuentas de un golpe: con qué velocidad se dan, cuánto cambia la velocidad de cada uno, la energía y qué supone para
// quien va dentro. Sin three.js (vale en Node). Lo usa app.js para la ficha «El golpe» y para abollar los vehículos.
//
// OJO, dos clases de dato que no se mezclan (ver Autoescuela\DATOS_choques.md):
//  · FÍSICA: aritmética con supuestos sencillos (choque sin rebote, pesos típicos, distancias de parada del cuerpo). ORIENTATIVA.
//  · RIESGO PARA LAS PERSONAS: solo cifras publicadas por la DGT o la OMS, con su cita (FUENTES). No se interpola ni se inventa ninguna.
// PENDIENTE DE REVISAR POR UN PROFESOR DE AUTOESCUELA.
import { estado, TIPOS } from './sim.js?v=878f00c0b1';

const G = 9.81, KMH = 3.6, hyp = Math.hypot;

// Pesos típicos, en kg, con conductor (supuestos nuestros para las cuentas; no son de ninguna ficha técnica).
export const MASAS = {
  turismo: 1400, furgo: 2600, bus: 14000, camion: 26000, rigido: 12000, ciclomotor: 170, moto: 280, ciclista: 90, patinete: 95, peaton: 75, jinete: 600,
  tractor: 6000, ambulancia: 3300, policia: 1700, oveja: 60, ciervo: 120,
  perro: 28, jabali: 90, vaca: 650, peaton_perro: 75, silla_ruedas: 95, bomberos: 14000, tranvia: 30000, quitanieves: 18000, conservacion: 2800, especial: 45000,      // la silla, manual y con la persona; el de bomberos, una autobomba urbana con agua
  // con remolque: vehículo + remolque con algo de carga (supuestas, como las demás; no son masas máximas autorizadas)
  turismo_remolque: 2000, turismo_caravana: 2700, turismo_caballos: 2900, turismo_motos: 2000, turismo_barca: 2400,
  furgo_remolque: 3200, furgo_caballos: 4100, bus_remolque: 15500, moto_sidecar: 420,
};
const claseDe = tipo => (TIPOS[tipo] && TIPOS[tipo].clase) || 'vehiculo';
const esPersona = tipo => ['peaton', 'ciclista', 'patinete', 'moto', 'ciclomotor', 'jinete', 'peaton_perro', 'silla_ruedas'].includes(tipo);     // quien no lleva carrocería que lo proteja
const aPie = tipo => claseDe(tipo) === 'persona';                         // a pie, con su perro o en silla de ruedas
const esAnimal = tipo => claseDe(tipo) === 'animal';

// Lo que dicen las fuentes oficiales (texto para enseñar tal cual, con quién lo dice).
export const FUENTES = {
  peaton50: { txt: 'Atropellada a 50 km/h, una persona tiene un 80 % de probabilidad de morir.', de: 'DGT, 16/05/2025' },
  peaton30: { txt: 'Atropellada a 30 km/h, esa probabilidad baja al 10 %.', de: 'DGT, 16/05/2025' },
  // Otros estudios dan bastante menos (AAA Foundation, EE. UU., 2011: 25 % a 51 km/h y 50 % a 68), y la propia DGT pide cautela con estas cifras.
  peatonOjo: { txt: 'Son cifras aproximadas: cambian según el estudio, la edad de la persona y el vehículo. En lo que todos coinciden es en que, a más velocidad, mucho más riesgo.', de: 'DGT, Manual II de seguridad vial, 2025, y AAA Foundation (EE. UU.), 2011' },
  peaton65: { txt: 'De 50 a 65 km/h, el riesgo de muerte en un atropello frontal se multiplica por 4,5.', de: 'OMS' },
  cinturon: { txt: 'El cinturón reduce hasta un 50 % el riesgo de muerte en un siniestro.', de: 'DGT, citando a la OMS' },
  cinturonNorma: { txt: 'El cinturón es obligatorio para todos los que van en el coche, delante y detrás, en ciudad y en carretera.', de: 'RGC art. 117.1' },
  reposacabezas: { txt: 'El reposacabezas protege el cuello si su parte de arriba llega tan alto como la cabeza y no queda a más de unos 4 cm de ella.', de: 'DGT, Manual II de seguridad vial, 2025' },
  vuelco: { txt: 'En un vuelco, el cinturón reduce un 77 % el riesgo de muerte.', de: 'DGT' },
  piso: { txt: 'A 50 km/h y sin cinturón, dar contra el parabrisas equivale a caer desde lo alto de un edificio de tres pisos.', de: 'DGT, 30/04/2024 (comparación divulgativa)' },
  sillita: { txt: 'Una sillita bien usada puede reducir entre un 55 y un 60 % el riesgo de muerte o de lesiones graves del niño.', de: 'DGT, 09/03/2026' },
  sillitaNorma: { txt: 'Los menores que miden 135 cm o menos tienen que ir en su sillita y en los asientos de atrás, salvo excepciones.', de: 'RGC art. 117' },
  casco: { txt: 'El casco reduce a la mitad la probabilidad de sufrir lesiones graves en la cabeza.', de: 'DGT, Manual II de seguridad vial, 2025' },
  cascoRoce: { txt: 'También evita la abrasión de la cara y la cabeza al arrastrarse por el suelo.', de: 'DGT, Manual II de seguridad vial, 2025' },
  equipoMoto: { txt: 'En moto son obligatorios el casco homologado y abrochado y el calzado cerrado en todas las vías, y los guantes de protección fuera de poblado.', de: 'RGC art. 118.1' },
  cascoBici: { txt: 'En bici, el casco es obligatorio fuera de poblado. Para los menores de 16 años, en todas las vías.', de: 'RGC art. 118.2' },
  cascoPatinete: { txt: 'En patinete, el casco es obligatorio, y bien abrochado.', de: 'RGC art. 118.3, desde el 1/10/2026' },
  tropiezo: { txt: 'La gran mayoría de los vuelcos empiezan por un tropiezo: un bordillo, un arcén blando, una cuneta, grava suelta o un quitamiedos.', de: 'NHTSA (EE. UU.), con datos de los años noventa' },
  volverVia: { txt: 'Si te sales, no frenes de golpe ni intentes volver enseguida a la calzada: podrías volcar.', de: 'Asepeyo, recomendaciones prácticas' },
  dentroVuelco: { txt: 'Sin cinturón, en un vuelco el cuerpo puede golpear cualquier parte del interior o a los demás ocupantes, y salir despedido.', de: 'DGT, Manual II de seguridad vial, 2025' },
  frontal: { txt: 'Dos coches iguales que chocan de frente a la misma velocidad se frenan igual que contra un muro rígido a esa velocidad, no al doble.', de: 'Universidad de Illinois (EE. UU.), 2007, y km77' },
  atras: { txt: 'Sin cinturón, a 80 km/h quien va detrás sale lanzado contra los de delante y puede matarlos o herirlos de gravedad.', de: 'DGT' },
};

// De qué lado le llega el golpe a un vehículo: ángulo (en su propio marco) hacia el otro en el momento del golpe.
function ladoDe(e, ox, oy) {
  const dx = ox - e.x, dy = oy - e.y, c = Math.cos(e.h), s = Math.sin(e.h), del = dx * c + dy * s, izq = -dx * s + dy * c;
  const ang = Math.atan2(izq, del) * 180 / Math.PI;         // 0 = por delante, 90 = por la izquierda, ±180 = por detrás
  const lado = Math.abs(ang) < 40 ? 'delante' : Math.abs(ang) > 140 ? 'detras' : ang > 0 ? 'izquierda' : 'derecha';
  return { ang, lado, del, izq };
}
const NOMBRE_TIPO = (a, b, la, lb) => {
  if (esPersona(b.tipo) || esPersona(a.tipo)) { const p = aPie(b.tipo) || !esPersona(a.tipo) ? b : a; return aPie(p.tipo) ? 'Atropello' : 'Golpe a ' + ({ ciclista: 'un ciclista', patinete: 'un patinete', moto: 'una moto', ciclomotor: 'un ciclomotor', jinete: 'un jinete' })[p.tipo]; }
  if (esAnimal(a.tipo) || esAnimal(b.tipo)) return 'Golpe contra un animal';
  if (la === 'delante' && lb === 'delante') return 'Choque frontal';
  if ((la === 'delante' && lb === 'detras') || (la === 'detras' && lb === 'delante')) return 'Alcance por detrás';
  if (la === 'delante' || lb === 'delante') return 'Choque frontolateral';
  return 'Golpe lateral';
};

// Supuestos de la sillita y la sobrecarga (nuestros, para las cuentas; no salen de ninguna fuente).
export const NINO_KG = 15;                    // peso del niño del ejemplo
export const FRENO_SECO = 0.75 * G;           // frenada a fondo en asfalto seco, m/s² (el mismo rozamiento 0,75 que usan las escenas)
// Metros que se recorren frenando a fondo desde v (km/h), sin contar el tiempo de reacción. SUPUESTO: el coche con su peso normal frena a
// FRENO_SECO y los frenos no pueden hacer más fuerza que esa, así que con más peso la distancia crece en la misma proporción que el peso.
// Es el caso desfavorable (con frenos de sobra el peso apenas la cambiaría) y no hay cifra oficial: enseñarlo siempre como orientativo.
export const metrosFrenando = (v, masa, extra = 0) => (v / KMH) ** 2 / (2 * FRENO_SECO) * (masa + extra) / masa;

// Cuánto se hunde la chapa, en metros. ES PARA EL DIBUJO, no una medida: crece con el cambio de velocidad (dv, km/h) y con lo que pesa el otro
// respecto a uno mismo. otro: masa del otro vehículo, o null si es algo fijo (poste: true si es estrecho). La usan la ficha y tras_golpe.js.
export const hundido = (dv, masa, otro, poste = false) => Math.min(1.25, 0.012 * dv * (otro == null ? (poste ? 1.6 : 1.1) : Math.min(1.6, 0.6 + 0.4 * Math.sqrt(otro / masa))));

// Golpe contra algo que no se mueve (via.obstaculos de tramos.js; el suceso trae «fijo» con su tipo y «con» no es ningún actor).
// SUPUESTOS NUESTROS, orientativos: el objeto ni se mueve ni cede (en la calle, una farola o un bolardo pueden doblarse), así que toda la energía
// se la queda el vehículo. Si es un poste, engancha y para el vehículo del todo, en una franja estrecha de chapa; si es una superficie larga, solo
// quita la velocidad que va contra ella y el golpe se reparte por todo el ancho que toca.
export const FIJOS = {
  farola: { nombre: 'una farola', poste: true }, arbol: { nombre: 'un árbol', poste: true }, bolardo: { nombre: 'un bolardo', poste: true },
  muro: { nombre: 'un muro', poste: false }, carga: { nombre: 'la carga caída', poste: false }, quitamiedos: { nombre: 'un quitamiedos', poste: false },
  // las de barreras.js (el suceso trae además «contra»: el rumbo de la valla y el cambio de velocidad que ha salido)
  simple: { nombre: 'un quitamiedos', poste: false }, doble: { nombre: 'un quitamiedos doble', poste: false }, triple: { nombre: 'un quitamiedos de tres chapas', poste: false }, tripleonda: { nombre: 'un quitamiedos de triple onda', poste: false }, pretil: { nombre: 'el pretil del puente', poste: false },
  hormigon: { nombre: 'una barrera de hormigón', poste: false }, mamparo: { nombre: 'una barrera de obra', poste: false }, atenuador: { nombre: 'un atenuador', poste: false }, bordillo: { nombre: 'un bordillo', poste: false }, zanja: { nombre: 'el borde de la zanja', poste: false },
};
// Dónde toca el vehículo (e: estado; T: medidas) al obstáculo «o» de geomTramo: punto, dirección de la cara que toca y ancho del contacto.
function contacto(e, T, o, ev, marcha) {
  const P = o && o.piezas && o.piezas.length ? o.piezas : [{ x: ev.x, y: ev.y, h: 0, L: 0.3, W: 0.3 }];
  let q = P[0]; for (const p of P) if (hyp(p.x - ev.x, p.y - ev.y) < hyp(q.x - ev.x, q.y - ev.y)) q = p;
  const c = Math.cos(e.h), s = Math.sin(e.h), qc = Math.cos(q.h), qs = Math.sin(q.h), lim = (v, m) => Math.max(-m, Math.min(m, v));
  // de los puntos del contorno del vehículo que tocan la pieza, el centro de los que van más adelantados en la marcha (si no toca ninguno, el más cercano)
  const sg = marcha < 0 ? -1 : 1, tocan = []; let mejor = 1e9, x = ev.x, y = ev.y;
  for (let i = 0; i <= 40; i++) for (const [l, w] of [[T.L / 2, (i / 40 - 0.5) * T.W], [-T.L / 2, (i / 40 - 0.5) * T.W], [(i / 40 - 0.5) * T.L, T.W / 2], [(i / 40 - 0.5) * T.L, -T.W / 2]]) {
    const px = e.x + l * c - w * s, py = e.y + l * s + w * c, dx = px - q.x, dy = py - q.y, u = dx * qc + dy * qs, v = -dx * qs + dy * qc;
    const d = Math.max(Math.abs(u) - q.L / 2, Math.abs(v) - q.W / 2); if (d < mejor - 1e-6) { mejor = d; x = px; y = py; } if (d <= 0.02) tocan.push([sg * l, px, py]);
  }
  if (tocan.length) { const mx = Math.max(...tocan.map(p => p[0])), dl = tocan.filter(p => p[0] > mx - 0.03); x = dl.reduce((z, p) => z + p[1], 0) / dl.length; y = dl.reduce((z, p) => z + p[2], 0) / dl.length; }
  // cara que toca: a lo largo de la pieza, o por la punta (de las piezas largas solo cuentan las puntas de verdad, no las juntas)
  const dx = e.x - q.x, dy = e.y - q.y, u = dx * qc + dy * qs, v = -dx * qs + dy * qc, i = P.indexOf(q);
  const punta = Math.abs(u) - q.L / 2 > Math.abs(v) - q.W / 2 && (u > 0 ? i === P.length - 1 : i === 0);
  const n = punta ? [qc * Math.sign(u || 1), qs * Math.sign(u || 1)] : [-qs * Math.sign(v || 1), qc * Math.sign(v || 1)];
  return { x, y, n, ancho: punta ? q.W : P.length * q.L };
}

// Cuánto sitio tiene el cuerpo para pararse, en metros (SUPUESTOS). Con cinturón: lo que se arruga la chapa más lo que cede el cinturón; de lado hay
// mucha menos chapa. Sin él: lo que ceden el volante, el salpicadero, el cristal o la puerta. Ese dato no lo publica nadie con esas palabras: 0,25 m
// cuadra con lo que dice la DGT de quien va sin cinturón (a 50 km/h, 70 kg pasan a más de 3.000: 43 veces; a 80, 80 veces: salen 0,23 y 0,31 m).
// Por detrás da igual: a quien para es el respaldo.
const SITIO = { delante: [0.75, 0.25], detras: [0.55, 0.55], izquierda: [0.3, 0.25], derecha: [0.3, 0.25] };
const fuerza = (dv, lado) => SITIO[lado].map(d => dv * dv / (2 * d) / G);      // dv en m/s → veces el peso del cuerpo, media: [con cinturón, sin él]
const LADO = { delante: 'por delante', detras: 'por detrás', izquierda: 'por su izquierda', derecha: 'por su derecha' };
const km = x => String(Math.round(x));
const pesos = g => (g >= 100 ? 'una fuerza de más de <b>100 veces</b> su peso' : g >= 1.5 ? `una fuerza de unas <b>${Math.round(g)} veces</b> su peso` : g >= 1 ? 'una fuerza algo mayor que su peso' : 'una fuerza menor que su peso');
// Lo que se cuenta de quien va dentro de un vehículo (r). Lo enseñan tal cual la ficha y el mando del móvil.
function cuentaCoche(r, cint) {
  const f = pesos(cint ? r.gCon : r.gSin), iba = r.v < 1 ? 'Estaba <b>parado</b>' : `Iba a <b>${km(r.v)} km/h</b>${r.atras ? ' marcha atrás' : ''}`;
  const cuerpo = r.dv < 5 ? 'Dentro apenas se nota.'
    : r.lado === 'detras' ? `El respaldo empuja el cuerpo con ${f}.${cint ? '' : ' Sin cinturón, después nada lo sujeta en el asiento.'}`
    : r.lado !== 'delante' ? (cint ? `De lado hay poca chapa entre el golpe y quien va dentro. El cinturón sujeta solo en parte: el cuerpo aguanta ${f}.` : `Sin cinturón, el cuerpo puede dar contra la puerta o contra quien va al lado, con ${f}.`)
    : cint ? `Con cinturón, el cuerpo se frena a la vez que el vehículo: aguanta ${f}.`
    : `Sin cinturón, el cuerpo sigue como iba y puede dar contra el volante, el salpicadero o el cristal a unos ${km(r.dv)} km/h: aguanta ${f}, y en poca superficie.`;
  return `${iba} y el golpe le llega ${LADO[r.lado]}. Su velocidad cambia de golpe en <b>${km(r.dv)} km/h</b>${r.dv >= 8 ? `, la misma con la que se llega al suelo al caer desde <b>${r.caida.toFixed(1).replace('.', ',')} m</b>` : ''}. ${cuerpo}`;
}
// Y de quien va a pie, sobre dos ruedas o a caballo, y de los animales: sin cuentas del cuerpo.
function cuentaCuerpo(r, o, vRel) {
  const va = o.v < 1 ? 'estaba <b>parado</b>' : `iba a <b>${km(o.v)} km/h</b>`, solo = ' No lleva carrocería que le proteja: el golpe lo recibe su cuerpo.';
  if (o.fijo) return `Iba a <b>${km(r.v)} km/h</b> y da contra ${o.nombre}.${solo}`;
  if ((r.animal && !r.persona) || aPie(r.tipo)) return `Le da ${o.tipo === 'ciclista' ? 'una bici' : o.tipo === 'patinete' ? 'un patinete' : o.tipo === 'moto' ? 'una moto' : o.tipo === 'ciclomotor' ? 'un ciclomotor' : 'un vehículo'} que ${va}.${r.animal ? '' : solo}`;
  if (aPie(o.tipo)) return `Iba a <b>${km(r.v)} km/h</b> y le da a ${o.tipo === 'silla_ruedas' ? 'una persona en silla de ruedas' : 'una persona que va a pie'}. También puede caer.`;
  return `${r.v < 1 ? 'Estaba <b>parado</b>' : `Iba a <b>${km(r.v)} km/h</b>`} y el otro vehículo ${va}. Se dan a <b>${km(vRel)} km/h</b>.${solo}`;
}
// El bulto suelto: hacia dónde se va depende de por dónde llega el golpe
const bulto = (r, kg) => ({ id: r.id, kg, v: r.dv, caida: r.caida, txt: r.dv < 4 ? `Un bulto suelto de ${kg} kg apenas se mueve.` : `Un bulto suelto de ${kg} kg ` + (r.lado === 'detras' ? 'se va hacia atrás, contra el respaldo, y después puede salir hacia delante.'
  : `sigue como iba${r.lado === 'delante' ? '' : ' y se va hacia el lado del golpe'}: puede dar a quien vaya dentro a unos ${km(r.dv)} km/h, como si le cayera desde ${r.caida.toFixed(1).replace('.', ',')} m.`) });
const NOTAS_CASCO = { moto: [FUENTES.casco, FUENTES.equipoMoto], ciclomotor: [FUENTES.casco, FUENTES.equipoMoto], ciclista: [FUENTES.cascoBici], patinete: [FUENTES.cascoPatinete] };
// Las notas de quien va dentro. rs: los vehículos del golpe.
function notasDentro(rs, op) {
  const n = [FUENTES.cinturon]; if (op.cinturon === false) n.push(FUENTES.cinturonNorma);
  if (rs.some(r => r.lado === 'delante' && r.dv >= 35)) n.push(FUENTES.piso);
  if (rs.some(r => r.lado === 'detras' && r.dv >= 8)) n.push(FUENTES.reposacabezas);
  if (op.sillita) n.push(FUENTES.sillita, FUENTES.sillitaNorma); if (op.atras) n.push(FUENTES.atras); return n;
}

// El estado de cada uno, contando con lo que pasa después del primer golpe (tras_golpe.js), si la escena lo lleva: para los golpes siguientes
const est = (sim, a, t) => (sim.tras && t >= sim.tras.t0 && sim.tras.estado(a, t)) || estado(sim, a, t);

// Analiza el golpe de una simulación. op: { cinturon: true, carga: 0 (kg sueltos dentro), pasajeros: 1,
//   (el bulto, el niño y la sobrecarga van en el vehículo «propio»)
//   sillita: true = va un niño en su sillita | 'sin' = va un niño sin ella (si no se pone, no va ningún niño),
//   sobrecarga: kg de más que lleva el vehículo,  propio: id del vehículo al que se refieren las tres (por defecto 'A'; si no está en el golpe, el primero) }
// Con sillita devuelve además «nino» y con sobrecarga, «sobrecarga» (ver abajo). La sobrecarga cambia el peso y, con él, la energía y el
// cambio de velocidad de los dos; la velocidad del golpe es la de la simulación, que no se repite.
// Devuelve null si no hay golpe. Velocidades en km/h, energía en kJ, distancias en m.
export function analizaChoque(sim, ev, op = {}) {
  if (!ev || ev.tipo !== 'choque') return null;
  const A = sim.actores.find(a => a.d.id === ev.id), B = sim.actores.find(a => a.d.id === ev.con);
  if (A && (ev.fijo === 'suelo' || ev.fijo === 'terreno')) return contraSuelo(sim, ev, A, op);
  if (ev.fijo && A) return contraFijo(sim, ev, A, op);
  if (!A || !B) return null;
  const tA = Math.max(0, ev.t - 0.08);                                    // un instante antes de tocarse (después se quedan clavados)
  const conCarroceria = [A, B].filter(q => !esPersona(q.d.tipo) && !esAnimal(q.d.tipo));
  const propio = conCarroceria.find(q => q.d.id === (op.propio || 'A')) || conCarroceria[0] || null, extra = propio && +op.sobrecarga > 0 ? +op.sobrecarga : 0;
  const uno = a => {
    const e = est(sim, a, tA), e1 = est(sim, a, ev.t), v = e.v || 0, m = (MASAS[a.d.tipo] || 1400) + (a === propio ? extra : 0);
    return { id: a.d.id, tipo: a.d.tipo, m, e: e1, v, vx: v * Math.cos(e.h), vy: v * Math.sin(e.h), persona: esPersona(a.d.tipo), animal: esAnimal(a.d.tipo) };
  };
  const a = uno(A), b = uno(B), M = a.m + b.m;
  const rx = a.vx - b.vx, ry = a.vy - b.vy, vRel = hyp(rx, ry);           // con qué velocidad se acercan
  const cx = (a.m * a.vx + b.m * b.vx) / M, cy = (a.m * a.vy + b.m * b.vy) / M;   // choque sin rebote: los dos acaban con la misma velocidad
  const la = ladoDe(a.e, b.e.x, b.e.y), lb = ladoDe(b.e, a.e.x, a.e.y);
  // Contra una persona o un animal, que ocupan poco, manda hacia dónde empujan al vehículo: si iba hacia ellos, el golpe es de frente aunque les dé con una esquina.
  for (const [x, o, l] of [[a, b, la], [b, a, lb]]) if ((o.persona || o.animal) && !x.persona && !x.animal) { const c = Math.cos(x.e.h), s = Math.sin(x.e.h), wx = o.vx - x.vx, wy = o.vy - x.vy, dx = wx * c + wy * s, dz = -wx * s + wy * c; if (Math.abs(dx) > 1.5 * Math.abs(dz) && dx * l.del < 0) l.lado = l.del > 0 ? 'delante' : 'detras'; }
  const kJ = 0.5 * (a.m * b.m / M) * vRel * vRel / 1000;                   // energía que se gasta en deformar
  const lado = x => (x === a ? la : lb);
  const de = (x, otro) => {
    const dv = hyp(cx - x.vx, cy - x.vy);                                   // cambio brusco de velocidad: lo que de verdad «nota» quien va dentro
    const caida = dv * dv / (2 * G);                                       // altura desde la que habría que caer para llegar al suelo a esa velocidad
    const lz = lado(x).lado, [gCon, gSin] = fuerza(dv, lz);
    // Abolladura para el dibujo (no es una medida): crece con el cambio de velocidad y con lo que pesa el otro respecto a uno mismo.
    const hondo = x.persona || x.animal ? 0 : hundido(dv * KMH, x.m, otro.m);
    // Para el dibujo: dónde le da (en su propio marco: x hacia delante, z a su derecha) y hacia dónde empuja el otro.
    const T = TIPOS[x.tipo] || { L: 4.3, W: 1.8 }, L = lado(x), c = Math.cos(x.e.h), s = Math.sin(x.e.h);
    const px = Math.max(-T.L / 2, Math.min(T.L / 2, L.del)), pz = -Math.max(-T.W / 2, Math.min(T.W / 2, L.izq));
    const wx = otro.vx - x.vx, wy = otro.vy - x.vy, dirx = wx * c + wy * s, dirz = -(-wx * s + wy * c);
    return { px, pz, dirx, dirz, id: x.id, tipo: x.tipo, masa: x.m, v: Math.abs(x.v) * KMH, atras: x.v < -0.05, dv: dv * KMH, caida, pisos: caida / 3, gCon, gSin, lado: lz, ang: lado(x).ang, hondo,
      ancho: lz === 'delante' || lz === 'detras' ? 1.3 : 1.5, persona: x.persona, animal: x.animal };
  };
  const ra = de(a, b), rb = de(b, a);
  // Persona a pie o sobre dos ruedas: lo que cuenta es la velocidad del vehículo que le da.
  const debil = aPie(b.tipo) ? rb : a.persona ? ra : b.persona ? rb : null,      // si una bici atropella a alguien, quien va a pie
    fuerte = debil === ra ? rb : debil === rb ? ra : null;
  const vAtropello = debil ? (fuerte.persona ? vRel * KMH : fuerte.v) : 0;
  const notas = [];
  if (debil && aPie(debil.tipo)) {
    if (!fuerte.persona) { notas.push(FUENTES.peaton50, FUENTES.peaton30); if (vAtropello > 52) notas.push(FUENTES.peaton65); notas.push(FUENTES.peatonOjo); }      // son datos de atropellos de coche
  } else if (debil) notas.push(...(NOTAS_CASCO[debil.tipo] || []));
  else notas.push(...notasDentro([ra, rb].filter(r => !r.animal), op));
  for (const [r, o] of [[ra, rb], [rb, ra]]) r.txt = r.persona || r.animal ? cuentaCuerpo(r, o, vRel * KMH) : cuentaCoche(r, op.cinturon !== false);
  // De frente se acercan a la suma de las dos velocidades, pero ese cambio se lo reparten: con el mismo peso, cada uno pierde la suya; si no, el ligero cambia más (y puede acabar yendo hacia atrás: por eso no se dice «pierde»).
  let cabecera = debil || ra.animal || rb.animal ? `Se dan a ${km(vRel * KMH)} km/h` : null; const nomb = q => (q.id.length < 3 ? q.id : 'el otro');
  if (!debil && !ra.animal && !rb.animal && la.lado === 'delante' && lb.lado === 'delante' && Math.cos(a.e.h - b.e.h) < -0.7) {
    const k = x => Math.round(x); cabecera = `Se acercan a ${k(vRel * KMH)} km/h y el cambio se lo reparten: ${nomb(ra)}, ${k(ra.dv)} km/h, y ${nomb(rb)}, ${k(rb.dv)} · ${k(kJ)} kJ que se van en deformar`;
    if (Math.min(ra.v, rb.v) > 10 && Math.max(ra.masa, rb.masa) < 1.15 * Math.min(ra.masa, rb.masa)) notas.push(FUENTES.frontal);
    const [li, pe] = ra.masa < rb.masa ? [ra, rb] : [rb, ra];
    if (pe.masa > li.masa * 1.15) notas.push({ txt: `${li.id} pesa menos que ${pe.id} (${li.masa} kg frente a ${pe.masa}) y por eso cambia más de velocidad: ${k(li.dv)} km/h frente a ${k(pe.dv)}.`, de: 'cuenta orientativa de este simulador, con pesos típicos' });
  }
  const rc = propio && rb.id === propio.d.id ? rb : ra;                    // el bulto va en el vehículo propio (A, si participa en el golpe)
  const carga = +op.carga > 0 ? bulto(rc, +op.carga) : null;      // un bulto suelto sigue a la velocidad que llevaba el coche
  const mas = {}, rp = propio && (ra.id === propio.d.id ? ra : rb);
  Object.assign(mas, opcionales(sim, propio, !debil && rp, extra, tA, op, rp));
  return { t: ev.t, x: ev.x, y: ev.y, nombre: NOMBRE_TIPO(a, b, la.lado, lb.lado), vRel: vRel * KMH, kJ, a: ra, b: rb, debil, vAtropello, notas, carga, ...(cabecera ? { cabecera } : {}), ...mas, propio: propio ? propio.d.id : null, cinturon: op.cinturon !== false,      // (las dos últimas, para ocupante.js)
    aviso: 'Cuentas orientativas: pesos típicos, choque sin rebote y fuerzas medias. En un golpe real cambian mucho. Los porcentajes son de la fuente que se cita, no un cálculo de este caso.' };
}

// El golpe de un solo vehículo contra algo fijo. Devuelve lo mismo que analizaChoque (a: el vehículo; b: el objeto, con fijo: true, nombre
// y todo lo demás a cero) y además «fijo»: { tipo, nombre, poste, ancho (m de carrocería que tocan), kJm (kJ por metro de ancho), txt }.
function contraFijo(sim, ev, A, op) {
  const F = FIJOS[ev.fijo] || { nombre: 'un obstáculo', poste: true }, tipo = A.d.tipo, persona = esPersona(tipo), animal = esAnimal(tipo), T = TIPOS[tipo] || { L: 4.3, W: 1.8 };
  const tA = Math.max(0, ev.t - 0.08), e0 = est(sim, A, tA), e = est(sim, A, ev.t), v = e0.v || 0, vx = v * Math.cos(e.h), vy = v * Math.sin(e.h);
  const extra = !persona && !animal && +op.sobrecarga > 0 ? +op.sobrecarga : 0, normal = MASAS[tipo] || 1400, m = normal + extra;
  const o = ev.contra ? { piezas: [{ x: ev.x, y: ev.y, h: ev.contra.h, L: 14, W: 0.3 }] } : ((sim.g && sim.g.obstaculos) || []).find(q => q.id === ev.con), k = contacto(e, T, o, ev, v), poste = F.poste || k.ancho < 1;
  const vn = Math.max(0, -(vx * k.n[0] + vy * k.n[1]));                      // velocidad contra la cara
  const dx = ev.contra ? k.n[0] * ev.contra.dv / KMH : poste ? -vx : k.n[0] * vn, dy = ev.contra ? k.n[1] * ev.contra.dv / KMH : poste ? -vy : k.n[1] * vn, dv = hyp(dx, dy), kJ = 0.5 * m * dv * dv / 1000;
  const L = ladoDe(e, k.x, k.y), c = Math.cos(e.h), s = Math.sin(e.h);
  const lado = L.del * (v < 0 ? -1 : 1) > 0.3 * T.L ? (v < 0 ? 'detras' : 'delante') : L.izq > 0 ? 'izquierda' : 'derecha';      // va marchando hacia ello: si toca cerca del morro, es un golpe de frente (aunque sea con una esquina)
  const [gCon, gSin] = fuerza(dv, lado), caida = dv * dv / (2 * G);
  const ancho = Math.min(k.ancho, lado === 'delante' || lado === 'detras' ? T.W : T.L);
  const a = { px: L.del, pz: -L.izq, dirx: dx * c + dy * s, dirz: -(-dx * s + dy * c), id: A.d.id, tipo, masa: m, v: Math.abs(v) * KMH, atras: v < -0.05, dv: dv * KMH, caida, pisos: caida / 3, gCon, gSin, lado, ang: L.ang,
    hondo: persona || animal ? 0 : hundido(dv * KMH, m, null, poste), ancho, persona, animal };
  const b = { id: ev.con, tipo: ev.fijo, nombre: F.nombre, fijo: true, masa: null, px: 0, pz: 0, dirx: 0, dirz: 0, v: 0, atras: false, dv: 0, caida: 0, pisos: 0, gCon: 0, gSin: 0, lado: 'delante', ang: 0, hondo: 0, persona: false, animal: false };
  const notas = [], mas = {};
  a.txt = persona || animal ? cuentaCuerpo(a, b, a.v) : cuentaCoche(a, op.cinturon !== false); if (persona) notas.push(...(NOTAS_CASCO[tipo] || []));
  if (!persona && !animal) { notas.push(...notasDentro([a], op)); Object.assign(mas, opcionales(sim, A, a, extra, tA, op)); }
  return { t: ev.t, x: k.x, y: k.y, nombre: 'Choque contra ' + F.nombre, vRel: a.v, kJ, a, b, debil: persona ? a : null, vAtropello: persona ? a.v : 0, notas,
    carga: +op.carga > 0 && !persona && !animal ? bulto(a, +op.carga) : null, ...mas, propio: persona || animal ? null : a.id, cinturon: op.cinturon !== false,
    fijo: { tipo: ev.fijo, nombre: F.nombre, poste, ancho, kJm: kJ / Math.max(0.1, ancho),
      txt: ev.contra && ev.contra.cede ? 'Cede: la energía se reparte entre lo que se dobla y el vehículo, y el golpe dura más.' : poste ? 'No se mueve ni reparte nada: toda la energía se la queda el vehículo, y en una franja estrecha.' : 'No se mueve: la energía se la queda el vehículo, repartida por todo el ancho que toca.' },
    aviso: ev.contra && ev.contra.cede ? 'Cuentas orientativas: pesos típicos y una valla que cede según lo que se le empuja. En un golpe real cambian mucho.' : 'Cuentas orientativas: pesos típicos, fuerzas medias y un objeto que ni se mueve ni cede. En un golpe real cambian mucho. Los porcentajes son de la fuente que se cita, no un cálculo de este caso.' };
}

// La caída de una moto y el vuelco de un coche (sim.tras de tras_golpe.js). La misma forma que los demás, con los textos ya escritos en «txt» y
// «cabecera», porque aquí no hay un cambio brusco de velocidad que contar. Metros y vueltas: ESTIMACIÓN con los rozamientos supuestos de tras_golpe.js.
export const CABEZA_MOTO = 1.5;               // altura supuesta de la cabeza de quien va en moto, en metros
const com = (x, d = 0) => x.toFixed(d).replace('.', ',');
function contraSuelo(sim, ev, A, op) {
  const T = sim.tras || { v0: 0, metros: {} }, tipo = A.d.tipo, m = MASAS[tipo] || 1400, v = T.v0 / KMH, caida = v * v / (2 * G), caidaMoto = ev.fijo === 'suelo', cint = op.cinturon !== false;
  const cero = { px: 0, pz: 0, dirx: 0, dirz: 0, atras: false, dv: 0, caida: 0, pisos: 0, gCon: 0, gSin: 0, lado: 'derecha', ang: 0, hondo: 0, ancho: 0, animal: false };
  const base = { t: ev.t, x: ev.x, y: ev.y, vRel: T.v0, kJ: 0.5 * m * v * v / 1000, carga: null };
  if (caidaMoto) {
    const pat = tipo === 'patinete', LA = pat ? 'el patinete' : 'la moto', QUIEN = pat ? 'quien lo lleva' : 'el motorista', gx = sim.g && sim.g.eje, uG = gx && A.U ? A.U[Math.round((T.t0 || 0) / 0.05)] : null, recta = uG != null && Math.abs(gx(uG + 1)[2] - gx(uG - 1)[2]) < 1e-3;
    const vCabeza = Math.sqrt(2 * G * (pat ? 1.75 : CABEZA_MOTO)) * KMH;
    const a = { ...cero, id: A.d.id, tipo, masa: m, v: T.v0, persona: true, txt: `Iba a <b>${com(T.v0)} km/h</b> cuando ${LA} perdió el agarre. No da contra nada: la velocidad se va resbalando, unos <b>${com(T.metros.persona)} m</b> ${QUIEN} y unos <b>${com(T.metros.moto)} m</b> ${LA} (estimación). Si nada más caer hubiera algo fijo, darle a esa velocidad sería como caer desde <b>${com(caida, 1)} m</b>.` };
    const b = { ...cero, id: 'suelo', tipo: 'suelo', nombre: 'el suelo', fijo: true, masa: null, v: 0, persona: false, txt: `Desde ${LA}, la cabeza cae de una altura de ${pat ? 'algo más de metro y medio' : 'metro y medio'}: llega al suelo a unos <b>${com(vCabeza)} km/h</b>, aunque ${LA} vaya despacio. Para eso está el casco, y los guantes y la ropa, para lo que se resbala después.` };
    return { ...base, rotulo: '¡Al suelo!', nombre: pat ? 'Caída del patinete' : 'Caída de la moto', cabecera: `Pierde el agarre a ${com(T.v0)} km/h${recta ? '' : ' en la curva'}`, a, b, debil: a, vAtropello: T.v0, vCabeza, caida, metros: T.metros, notas: [FUENTES.casco, FUENTES.cascoRoce, FUENTES.equipoMoto], propio: null, cinturon: cint,
      fijo: { tipo: 'suelo', nombre: 'el suelo', poste: false, ancho: 0, kJm: 0, txt: '' }, aviso: 'Cuentas orientativas: los metros salen de rozamientos supuestos (metal y ropa sobre asfalto) y pueden cambiar mucho. Los datos con nombre son de la fuente que se cita.' };
  }
  const n = Math.round(T.vueltas * 4), VUELTAS = n % 4 === 0 ? (n === 4 ? 'una vuelta entera' : n / 4 + ' vueltas') : n < 4 ? ['', 'un cuarto de vuelta', 'media vuelta', 'tres cuartos de vuelta'][n] : `${n >> 2 === 1 ? 'una vuelta' : (n >> 2) + ' vueltas'} y ${['', 'un cuarto', 'media', 'tres cuartos'][n % 4]}`;
  const a = { ...cero, id: A.d.id, tipo, masa: m, v: T.v0, persona: false, txt: `Perdió el agarre a <b>${com(T.v0)} km/h</b> y llegó a la cuneta cruzado, de lado, a unos <b>${com(T.vLado)} km/h</b>. Allí las ruedas se clavan y el coche sigue: da ${VUELTAS} (estimación). ${cint ? 'Con el cinturón puesto, el cuerpo se queda en el asiento y gira con el coche.' : 'Sin cinturón, el cuerpo no gira con el coche: da contra las puertas, el techo y los demás en cada vuelta.'}` };
  const b = { ...cero, id: 'terreno', tipo: 'terreno', nombre: 'la cuneta', fijo: true, masa: null, v: 0, persona: false, txt: `Con las ruedas clavadas, un turismo puede volcar si entra de lado a más de unos <b>${com(T.vNecesaria)} km/h</b> (estimación). En llano y sobre el asfalto no: antes de levantarse, patina.` };
  return { ...base, rotulo: '¡Vuelca!', nombre: 'Vuelco', cabecera: `Pierde el agarre a ${com(T.v0)} km/h y entra de lado en la cuneta`, a, b, debil: null, vAtropello: 0, notas: [FUENTES.vuelco, FUENTES.dentroVuelco, FUENTES.tropiezo, FUENTES.volverVia], propio: a.id, cinturon: cint,
    vuelco: { v0: T.v0, vLado: T.vLado, vNecesaria: T.vNecesaria, vueltas: T.vueltas, metros: T.metros, t0: T.tCuneta - ev.t, fin: T.fin - ev.t, giro: s => (T.giro ? T.giro(ev.t + s) : 0) },
    fijo: { tipo: 'terreno', nombre: 'la cuneta', poste: false, ancho: 0, kJm: 0, txt: '' }, aviso: 'Cuentas orientativas: un cuerpo rígido con medidas típicas y el agarre supuesto de la tierra. Los datos con nombre son de la fuente que se cita, no un cálculo de este caso.' };
}

// Datos de la sobrecarga y del niño. rp: el vehículo propio en el resultado; nino: el mismo, o false si no se enseña a nadie dentro (atropellos).
function opcionales(sim, actor, nino, extra, tA, op, rp = nino) {
  const mas = {};
  if (extra) {
    let vMarcha = rp.v;                                                     // la velocidad más alta que llevó antes del golpe: desde ahí se cuenta la frenada
    for (let t = 0; t < tA; t += 0.1) vMarcha = Math.max(vMarcha, Math.abs(est(sim, actor, t).v || 0) * KMH);
    if (vMarcha >= 5) {      // si estaba parado no hay frenada que contar
    const normal = rp.masa - extra, ec = m => 0.5 * m * (vMarcha / KMH) ** 2 / 1000;
    mas.sobrecarga = { id: rp.id, kg: extra, masa: rp.masa, masaNormal: normal, vMarcha, kJ: ec(rp.masa), kJNormal: ec(normal),      // kJ: la energía que lleva y que los frenos tienen que quitarle
      frenada: metrosFrenando(vMarcha, normal, extra), frenadaNormal: metrosFrenando(vMarcha, normal),
      aviso: 'Cuenta orientativa del peor caso: supone que los frenos no dan más fuerza aunque haya más peso. Con buenos frenos la diferencia es menor. No cuenta el tiempo de reacción y no hemos encontrado una cifra oficial.' };
    }
  }
  if (op.sillita && nino) {
    const lleva = op.sillita !== 'sin';
    mas.nino = { id: rp.id, sillita: lleva, kg: NINO_KG, v: rp.lado === 'detras' ? 0 : rp.dv, caida: rp.caida, kgEnBrazos: NINO_KG * rp.gCon,      // lo que «pesaría» para quien quisiera sujetarlo; en un golpe por detrás (v: 0) no se va hacia delante y no se cuenta
      txt: rp.lado === 'detras' ? (lleva ? 'En su sillita, bien sujeto, el niño se mueve con el coche.' : 'Suelto o en brazos, nada sujeta al niño: el golpe lo empuja contra el respaldo o contra quien lo lleva, y después puede salir hacia delante.')
        : lleva ? 'En su sillita, bien sujeto, el niño se frena a la vez que el coche.'
        : 'Suelto o en brazos, el niño sigue a la velocidad que llevaba el coche hasta que algo lo para.',
      aviso: `Cuenta orientativa con un niño de ${NINO_KG} kg.` };
  }
  return mas;
}

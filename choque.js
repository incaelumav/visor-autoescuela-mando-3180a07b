// choque.js — las cuentas de un golpe: con qué velocidad se dan, cuánto cambia la velocidad de cada uno, la energía y qué supone para
// quien va dentro. Sin three.js (vale en Node). Lo usa app.js para la ficha «El golpe» y para abollar los vehículos.
//
// OJO, dos clases de dato que no se mezclan (ver Autoescuela\DATOS_choques.md):
//  · FÍSICA: aritmética con supuestos sencillos (choque sin rebote, pesos típicos, distancias de parada del cuerpo). ORIENTATIVA.
//  · RIESGO PARA LAS PERSONAS: solo cifras publicadas por la DGT o la OMS, con su cita (FUENTES). No se interpola ni se inventa ninguna.
// PENDIENTE DE REVISAR POR UN PROFESOR DE AUTOESCUELA.
import { estado, TIPOS } from './sim.js';

const G = 9.81, KMH = 3.6, hyp = Math.hypot;

// Pesos típicos, en kg, con conductor (supuestos nuestros para las cuentas; no son de ninguna ficha técnica).
export const MASAS = {
  turismo: 1400, furgo: 2600, bus: 14000, camion: 26000, moto: 280, ciclista: 90, patinete: 95, peaton: 75, jinete: 600,
  tractor: 6000, ambulancia: 3300, policia: 1700, oveja: 60, ciervo: 120,
};
const claseDe = tipo => (TIPOS[tipo] && TIPOS[tipo].clase) || 'vehiculo';
const esPersona = tipo => ['peaton', 'ciclista', 'patinete', 'moto', 'jinete'].includes(tipo);     // quien no lleva carrocería que lo proteja
const esAnimal = tipo => claseDe(tipo) === 'animal';

// Lo que dicen las fuentes oficiales (texto para enseñar tal cual, con quién lo dice).
export const FUENTES = {
  peaton50: { txt: 'Atropellada a 50 km/h, una persona tiene un 80 % de probabilidad de morir.', de: 'DGT, 2025 y 2026' },
  peaton30: { txt: 'Atropellada a 30 km/h, esa probabilidad baja al 10 %.', de: 'DGT, 2025 y 2026' },
  peaton65: { txt: 'De 50 a 65 km/h, el riesgo de muerte en un atropello frontal se multiplica por 4,5.', de: 'OMS' },
  cinturon: { txt: 'El cinturón reduce hasta un 50 % el riesgo de muerte en un siniestro.', de: 'DGT, citando a la OMS' },
  vuelco: { txt: 'En un vuelco, el cinturón reduce un 77 % el riesgo de muerte.', de: 'DGT' },
  piso: { txt: 'Un choque a 50 km/h es similar a caer desde un segundo piso.', de: 'DGT (comparación divulgativa)' },
  sillita: { txt: 'Una sillita bien usada reduce entre un 55 y un 60 % el riesgo de muerte o de lesiones graves del niño.', de: 'DGT, 2026' },
  atras: { txt: 'Sin cinturón, a 80 km/h quien va detrás sale despedido contra los de delante: el golpe puede ser mortal o muy grave.', de: 'DGT' },
};

// De qué lado le llega el golpe a un vehículo: ángulo (en su propio marco) hacia el otro en el momento del golpe.
function ladoDe(e, ox, oy) {
  const dx = ox - e.x, dy = oy - e.y, c = Math.cos(e.h), s = Math.sin(e.h), del = dx * c + dy * s, izq = -dx * s + dy * c;
  const ang = Math.atan2(izq, del) * 180 / Math.PI;         // 0 = por delante, 90 = por la izquierda, ±180 = por detrás
  const lado = Math.abs(ang) < 40 ? 'delante' : Math.abs(ang) > 140 ? 'detras' : ang > 0 ? 'izquierda' : 'derecha';
  return { ang, lado, del, izq };
}
const NOMBRE_TIPO = (a, b, la, lb) => {
  if (esPersona(b.tipo) || esPersona(a.tipo)) { const p = esPersona(a.tipo) ? a : b; return p.tipo === 'peaton' ? 'Atropello' : 'Golpe a ' + ({ ciclista: 'un ciclista', patinete: 'un patinete', moto: 'una moto', jinete: 'un jinete' })[p.tipo]; }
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
  if (!A || !B) return null;
  const tA = Math.max(0, ev.t - 0.08);                                    // un instante antes de tocarse (después se quedan clavados)
  const conCarroceria = [A, B].filter(q => !esPersona(q.d.tipo) && !esAnimal(q.d.tipo));
  const propio = conCarroceria.find(q => q.d.id === (op.propio || 'A')) || conCarroceria[0] || null, extra = propio && +op.sobrecarga > 0 ? +op.sobrecarga : 0;
  const uno = a => {
    const e = estado(sim, a, tA), e1 = estado(sim, a, ev.t), v = e.v || 0, m = (MASAS[a.d.tipo] || 1400) + (a === propio ? extra : 0);
    return { id: a.d.id, tipo: a.d.tipo, m, e: e1, v, vx: v * Math.cos(e.h), vy: v * Math.sin(e.h), persona: esPersona(a.d.tipo), animal: esAnimal(a.d.tipo) };
  };
  const a = uno(A), b = uno(B), M = a.m + b.m;
  const rx = a.vx - b.vx, ry = a.vy - b.vy, vRel = hyp(rx, ry);           // con qué velocidad se acercan
  const cx = (a.m * a.vx + b.m * b.vx) / M, cy = (a.m * a.vy + b.m * b.vy) / M;   // choque sin rebote: los dos acaban con la misma velocidad
  const la = ladoDe(a.e, b.e.x, b.e.y), lb = ladoDe(b.e, a.e.x, a.e.y);
  const kJ = 0.5 * (a.m * b.m / M) * vRel * vRel / 1000;                   // energía que se gasta en deformar
  const lado = x => (x === a ? la : lb);
  const de = (x, otro) => {
    const dv = hyp(cx - x.vx, cy - x.vy);                                   // cambio brusco de velocidad: lo que de verdad «nota» quien va dentro
    const caida = dv * dv / (2 * G);                                       // altura desde la que habría que caer para llegar al suelo a esa velocidad
    // Cuánto sitio tiene el cuerpo para pararse (supuestos): con cinturón, lo que se arruga el morro más lo que cede el cinturón; sin él, lo que cede
    // aquello contra lo que da (volante, salpicadero, parabrisas). De lado hay mucha menos chapa que de frente.
    const lz = lado(x).lado, dCon = lz === 'delante' ? 0.75 : lz === 'detras' ? 0.55 : 0.3, dSin = 0.06;
    const gCon = dv * dv / (2 * dCon) / G, gSin = dv * dv / (2 * dSin) / G;
    // Abolladura para el dibujo (no es una medida): crece con el cambio de velocidad y con lo que pesa el otro respecto a uno mismo.
    const hondo = x.persona || x.animal ? 0 : Math.min(1.25, 0.012 * dv * KMH * Math.min(1.6, 0.6 + 0.4 * Math.sqrt(otro.m / x.m)));
    // Para el dibujo: dónde le da (en su propio marco: x hacia delante, z a su derecha) y hacia dónde empuja el otro.
    const T = TIPOS[x.tipo] || { L: 4.3, W: 1.8 }, L = lado(x), c = Math.cos(x.e.h), s = Math.sin(x.e.h);
    const px = Math.max(-T.L / 2, Math.min(T.L / 2, L.del)), pz = -Math.max(-T.W / 2, Math.min(T.W / 2, L.izq));
    const wx = otro.vx - x.vx, wy = otro.vy - x.vy, dirx = wx * c + wy * s, dirz = -(-wx * s + wy * c);
    return { px, pz, dirx, dirz, id: x.id, tipo: x.tipo, masa: x.m, v: Math.abs(x.v) * KMH, atras: x.v < -0.05, dv: dv * KMH, caida, pisos: caida / 3, gCon, gSin, lado: lz, ang: lado(x).ang, hondo,
      persona: x.persona, animal: x.animal };
  };
  const ra = de(a, b), rb = de(b, a);
  // Persona a pie o sobre dos ruedas: lo que cuenta es la velocidad del vehículo que le da.
  const debil = a.persona ? ra : b.persona ? rb : null, fuerte = debil === ra ? rb : debil === rb ? ra : null;
  const vAtropello = debil ? (fuerte.persona ? vRel * KMH : fuerte.v) : 0;
  const notas = [];
  if (debil && debil.tipo === 'peaton') {
    notas.push(FUENTES.peaton50, FUENTES.peaton30);
    if (vAtropello > 52) notas.push(FUENTES.peaton65);
  } else if (!debil) {
    notas.push(FUENTES.cinturon);
    if (Math.max(ra.dv, rb.dv) >= 35) notas.push(FUENTES.piso);
    if (op.sillita) notas.push(FUENTES.sillita);
    if (op.atras) notas.push(FUENTES.atras);
  }
  const rc = propio && rb.id === propio.d.id ? rb : ra;                    // el bulto va en el vehículo propio (A, si participa en el golpe)
  const carga = +op.carga > 0 ? { id: rc.id, kg: +op.carga, v: rc.dv, caida: rc.caida } : null;      // un bulto suelto sigue a la velocidad que llevaba el coche
  const mas = {}, rp = propio && (ra.id === propio.d.id ? ra : rb);
  if (extra) {
    let vMarcha = rp.v;                                                     // la velocidad más alta que llevó antes del golpe: desde ahí se cuenta la frenada
    for (let t = 0; t < tA; t += 0.1) vMarcha = Math.max(vMarcha, Math.abs(estado(sim, propio, t).v || 0) * KMH);
    const normal = rp.masa - extra, ec = m => 0.5 * m * (vMarcha / KMH) ** 2 / 1000;
    mas.sobrecarga = { id: rp.id, kg: extra, masa: rp.masa, masaNormal: normal, vMarcha, kJ: ec(rp.masa), kJNormal: ec(normal),      // kJ: la energía que lleva y que los frenos tienen que quitarle
      frenada: metrosFrenando(vMarcha, normal, extra), frenadaNormal: metrosFrenando(vMarcha, normal),
      aviso: 'Cuenta orientativa: supone que los frenos hacen la misma fuerza con más peso y no incluye el tiempo de reacción. No hemos encontrado una cifra oficial.' };
  }
  if (op.sillita && !debil && rp) {
    const lleva = op.sillita !== 'sin';
    mas.nino = { id: rp.id, sillita: lleva, kg: NINO_KG, v: rp.dv, caida: rp.caida, kgEnBrazos: NINO_KG * rp.gCon,      // lo que «pesaría» para quien quisiera sujetarlo
      txt: lleva ? 'En su sillita, bien sujeto, el niño se frena a la vez que el coche.'
        : 'Suelto o en brazos, el niño sigue a la velocidad que llevaba el coche hasta que algo lo para.',
      aviso: `Cuenta orientativa con un niño de ${NINO_KG} kg.` };
  }
  return { t: ev.t, x: ev.x, y: ev.y, nombre: NOMBRE_TIPO(a, b, la.lado, lb.lado), vRel: vRel * KMH, kJ, a: ra, b: rb, debil, vAtropello, notas, carga, ...mas, propio: propio ? propio.d.id : null, cinturon: op.cinturon !== false,      // (las dos últimas, para ocupante.js)
    aviso: 'Cuentas orientativas (choque sin rebote, pesos típicos). Los porcentajes son de la fuente que se cita, no un cálculo de este caso.' };
}

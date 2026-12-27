// gente.js — las personas del visor, hechas por código (sin modelos descargados): peatones, ciclistas, motoristas, quien va en patinete o en silla de
// ruedas, jinetes, el conductor que se ve por la luna y los agentes. Aquí están los aspectos (cuerpo, cara, pelo y ropa), el esculpido y el esqueleto.
// Cómo andan, esperan, pedalean o miran está en andares.js.
//
// Cada persona son dos mallas (cuerpo con huesos y cabeza), comparte geometría con las de su mismo aspecto y se elige siempre igual para la misma
// escena y el mismo actor (personaje).
import * as THREE from 'three';
import { V3, tras, rgb, huella, TAU, clamp, suave, ABAJO, EJE_Y, BL, _f1, _f2, _f3, _f4, _f5, _fq, AC, Pieza, matrizDe, fig, conPrenda, matFig, rasgosDe, mallaFig, mechon, cap, eli, campo, piel, entre, geoHuesos, mallaHuesos, hueso } from './figuras_base.js?v=42b7ad05a6';

// ---------- Medidas y aspectos ----------
// Adulto de 1,74 m. El cuerpo tiene el origen en el centro de las caderas (x delante, y arriba, z a su derecha). Es una sola piel con
// huesos (ropa, manos y calzado, esculpidos) y, aparte, la cabeza. Huesos: 0 cadera; por cada lado, brazo y antebrazo; muslo, pierna y pie; 11 pecho.
// Cada hueso de las extremidades tiene el origen en su articulación y cuelga hacia −Y.
export const HOM = { cadera: 0.92, musl: 0.42, pant: 0.42, zCad: 0.088, hombroY: 0.478, hombroZ: 0.178, brazo: 0.28, ante: 0.26, cuelloY: 0.565, craneo: 0.135, cintura: 0.1 };
const PIELES = { clara: 0xc08e70, media: 0xb07c5c, morena: 0x94613f, oscura: 0x5f3d2a, negra: 0x452c20, rosada: 0xc4937a };
const PELOS = { negro: 0x17120f, castano: 0x33221a, claro: 0x5a3d26, rubio: 0x8f7046, gris: 0x7f7d7a, blanco: 0xb9b8b5, rojizo: 0x5b2d18 }, CASCOS = [0xe9e9e6, 0x202226, 0xb8322a, 0x2a5ab0];
// Complexiones: h grosor del hombro; pe, pf medio ancho y medio fondo del pecho; ci, cf de la cintura; ca de la cadera; ba barriga; bu pecho de mujer; pi grosor de la pierna
const TALLES = {
  normal: { h: 0.047, pe: 0.156, pf: 0.108, ci: 0.14, cf: 0.1, ca: 0.154, ba: 0, bu: 0, pi: 1 }, delgado: { h: 0.0425, pe: 0.146, pf: 0.099, ci: 0.126, cf: 0.09, ca: 0.146, ba: 0, bu: 0, pi: 0.92 },
  fuerte: { h: 0.0515, pe: 0.166, pf: 0.118, ci: 0.158, cf: 0.12, ca: 0.162, ba: 0.02, bu: 0, pi: 1.06 }, grueso: { h: 0.054, pe: 0.17, pf: 0.124, ci: 0.176, cf: 0.138, ca: 0.17, ba: 0.045, bu: 0, pi: 1.1 },
  mujer: { h: 0.0395, pe: 0.136, pf: 0.094, ci: 0.119, cf: 0.088, ca: 0.156, ba: 0, bu: 1, pi: 0.97 }, mujerD: { h: 0.037, pe: 0.13, pf: 0.089, ci: 0.112, cf: 0.083, ca: 0.147, ba: 0, bu: 0.8, pi: 0.9 },
  mujerG: { h: 0.0455, pe: 0.151, pf: 0.112, ci: 0.15, cf: 0.115, ca: 0.174, ba: 0.02, bu: 1.15, pi: 1.1 }, nino: { h: 0.0425, pe: 0.14, pf: 0.1, ci: 0.13, cf: 0.1, ca: 0.14, ba: 0.008, bu: 0, pi: 0.93 },
};
const pers = (clave, nombre, x) => ({ clave, nombre, talla: 1, zancada: 1, encorva: 0, cuerpo: 'normal', pelo: PELOS.castano, piel: PIELES.media, peinado: 'corto', ropa: 'camiseta', piernas: 'vaquero', pata: 'recto', pant: 0x2c3b57, zap: 0x1b1b1d, casco: CASCOS[0], mochila: null, ...x });
export const ASPECTOS = {
  adulto1: pers('a0', 'adulto', { cuerpo: 'normal', piel: PIELES.media, pelo: PELOS.negro, ropa: 'sudadera', pant: 0x2c3b57, zap: 0x1b1b1d, casco: CASCOS[0] }),
  adulto2: pers('a1', 'adulto', { cuerpo: 'mujer', talla: 0.95, piel: PIELES.clara, pelo: PELOS.rubio, peinado: 'melena', ropa: 'camiseta', piernas: 'vaquero', pata: 'pitillo', pant: 0x33455f, zap: 0xd8d8d4, casco: CASCOS[1] }),
  adulto3: pers('a2', 'adulto', { cuerpo: 'delgado', talla: 1.03, piel: PIELES.rosada, pelo: PELOS.castano, ropa: 'chaqueta', piernas: 'pantalon', pant: 0x26282c, zap: 0x3a2418, casco: CASCOS[2] }),
  adulto4: pers('a3', 'adulto', { cuerpo: 'mujerD', talla: 0.93, piel: PIELES.oscura, pelo: PELOS.negro, peinado: 'melena', ropa: 'sudadera', pata: 'pitillo', pant: 0x1d2027, zap: 0xd8d8d4, casco: CASCOS[3] }),
  adulto5: pers('a4', 'adulto', { cuerpo: 'fuerte', talla: 0.98, piel: PIELES.media, pelo: PELOS.gris, ropa: 'camisa', piernas: 'pantalon', pant: 0x6c5c47, zap: 0x5a3a22, casco: CASCOS[0], mochila: 0x30343c, gafas: true }),
  adulto6: pers('a5', 'adulto', { cuerpo: 'mujer', talla: 0.97, piel: PIELES.clara, pelo: PELOS.castano, peinado: 'coleta', ropa: 'chaqueta', piernas: 'vaquero', pata: 'pitillo', pant: 0x1c2942, zap: 0x1b1b1d, casco: CASCOS[1] }),
  adulto7: pers('b0', 'adulto', { cuerpo: 'delgado', talla: 1.01, piel: PIELES.morena, pelo: PELOS.negro, peinado: 'gorra', gorra: 0x23303f, ropa: 'camiseta', piernas: 'corto', pant: 0x4b5148, zap: 0xd8d8d4, casco: CASCOS[2], mochila: 0x3a4a40 }),
  adulto8: pers('b1', 'adulto', { cuerpo: 'mujerD', talla: 0.96, piel: PIELES.media, pelo: PELOS.claro, peinado: 'coleta', ropa: 'camisa', piernas: 'vaquero', pata: 'recto', pant: 0x3f5674, zap: 0x5a3a22, casco: CASCOS[3], gafas: true }),
  adulto9: pers('b2', 'adulto', { cuerpo: 'grueso', talla: 1.0, piel: PIELES.rosada, pelo: PELOS.castano, peinado: 'calvo', ropa: 'camiseta', piernas: 'pantalon', pata: 'ancho', pant: 0x3c4651, zap: 0x1b1b1d, casco: CASCOS[1] }),
  adulto10: pers('b3', 'adulto', { cuerpo: 'mujer', talla: 0.92, piel: PIELES.morena, pelo: PELOS.negro, peinado: 'mono', ropa: 'sudadera', piernas: 'pantalon', pata: 'pitillo', pant: 0x202126, zap: 0xd8d8d4, casco: CASCOS[0] }),
  adulto11: pers('b4', 'adulto', { cuerpo: 'normal', talla: 1.04, piel: PIELES.negra, pelo: PELOS.negro, peinado: 'rapado', ropa: 'camisa', piernas: 'vaquero', pant: 0x27344c, zap: 0x1b1b1d, casco: CASCOS[2] }),
  adulto12: pers('b5', 'adulto', { cuerpo: 'mujerG', talla: 0.94, piel: PIELES.clara, pelo: PELOS.rojizo, peinado: 'media', ropa: 'abrigo', piernas: 'pantalon', pant: 0x2b2b30, zap: 0x3a2418, casco: CASCOS[3], gafas: true }),
};
ASPECTOS.nino = pers('nino', 'niño', { cuerpo: 'nino', talla: 0.72, cabezon: 1.18, piel: PIELES.clara, pelo: PELOS.claro, ropa: 'rayas', piernas: 'corto', pant: 0x2c3b57, zap: 0xd8d8d4, mochila: 0xa8402f, infantil: true });
ASPECTOS.nina = pers('nina', 'niña', { cuerpo: 'nino', talla: 0.7, cabezon: 1.19, piel: PIELES.media, pelo: PELOS.castano, peinado: 'coleta', ropa: 'camiseta', piernas: 'vaquero', pata: 'pitillo', pant: 0x3f5674, zap: 0xd8d8d4, infantil: true });
ASPECTOS.mayor = pers('mayor', 'persona mayor', { cuerpo: 'fuerte', talla: 0.94, zancada: 0.78, encorva: 0.3, piel: PIELES.rosada, pelo: PELOS.blanco, peinado: 'calvo', ropa: 'chaqueta', piernas: 'pantalon', pata: 'ancho', pant: 0x4a4640, zap: 0x2a1c12, gafas: true });
ASPECTOS.mayora = pers('mayora', 'persona mayor', { cuerpo: 'mujerG', talla: 0.89, zancada: 0.76, encorva: 0.3, piel: PIELES.clara, pelo: PELOS.blanco, peinado: 'media', ropa: 'abrigo', piernas: 'pantalon', pata: 'ancho', pant: 0x3a3540, zap: 0x2a1c12, gafas: true });
for (const k in ASPECTOS) { const a = ASPECTOS[k]; a.larga = /sudadera|chaqueta|abrigo/.test(a.ropa); a.manga = a.larga; }
// Solo si se piden: persona ciega con su bastón blanco, y quien anda mirando el móvil con los cascos puestos (extra: lo que lleva; lo dibuja llevaEnLaMano)
ASPECTOS.baston = { ...ASPECTOS.adulto3, clave: 'baston', nombre: 'persona ciega con bastón blanco', extra: 'baston', zancada: 0.88, talla: 1, ropa: 'camisa', gafas: 'negras' };
ASPECTOS.movil = { ...ASPECTOS.adulto4, clave: 'movil', nombre: 'adulto con el móvil', extra: 'movil' };
const ADULTOS = Object.keys(ASPECTOS).filter(c => c.startsWith('adulto')), esMujer = a => !!rasgosDe(a).mujer, MUJERES = ADULTOS.filter(c => esMujer(ASPECTOS[c])), HOMBRES = ADULTOS.filter(c => !esMujer(ASPECTOS[c]));
export { ADULTOS };
const TURNO_FIG = {};
export const turno = (tipo, n) => (TURNO_FIG[tipo] = (TURNO_FIG[tipo] ?? -1) + 1) % n;
export function aspectoDe(tipo, pedido, salto = 0) { return ASPECTOS[pedido] || ASPECTOS[ADULTOS[(turno(tipo, ADULTOS.length) + salto) % ADULTOS.length]]; }

// Quién sale en cada escena: casi todas piden «adulto2» sin más, y salía siempre la misma persona. Aquí se reparte según la escena y el orden del actor
// (la versión buena y la mala, con la misma gente), y si su nombre o el texto dicen «señora», «niña», «viajero»…, se hace caso. id: el actor.
const GENTE = /^(peaton|peaton_perro|ciclista|patinete|moto|moto_sidecar|silla_ruedas|jinete)$/;
export function personaje(esc, d) {
  if (!esc || !d || !esc.variantes) return null; const m = d.modelo, tx = String(d.nombre || '');
  if (m && !/^(adulto\d*|nino|nina|mayor|mayora)$/.test(m)) return null;
  let ella = /señora|niña|viajera|mujer|chica|madre|abuela|peatona|corredora/i.test(tx), el = /señor\b|niño|viajero|hombre|chico|padre|abuelo|corredor\b/i.test(tx);
  if (!ella && !el && !m && d.tipo === 'ciclista') ella = esc.variantes.some(v => /una ciclista/i.test((v.textos && v.textos.inicio) || ''));
  if (!ella && !el && d.tipo === 'peaton') { const t = esc.variantes.map(v => (v.textos && v.textos.inicio) || '').join(' '); el = /\bun (señor|hombre)\b/i.test(t) && !/\buna (señora|mujer)\b/i.test(t); ella = !el && /\buna (señora|mujer)\b/i.test(t) && !/\bun (señor|hombre)\b/i.test(t); }
  if (m === 'nino' || m === 'nina') return ella || m === 'nina' ? 'nina' : 'nino';
  if (m === 'mayor' || m === 'mayora') return ella || m === 'mayora' ? 'mayora' : 'mayor';
  const ids = []; for (const v of esc.variantes) for (const a of v.actores || []) if (GENTE.test(a.tipo) && !ids.includes(a.id)) ids.push(a.id);
  const k = Math.max(0, ids.indexOf(d.id)), l = ella ? MUJERES : el ? HOMBRES : ADULTOS;
  const c = l[(huella('gente' + esc.id) + k * 5) % l.length]; return /^corredor/i.test(tx) ? c + ':corre' : c;
}
// quien se pone un chaleco encima (el agente, los que bajan de un coche) lleva debajo un jersey justo, que no asome
for (const c of ADULTOS) Object.defineProperty(ASPECTOS, c + ':justo', { enumerable: false, value: { ...ASPECTOS[c], clave: ASPECTOS[c].clave + 'j', cuerpo: { fuerte: 'normal', grueso: 'normal', mujerG: 'mujer' }[ASPECTOS[c].cuerpo] || ASPECTOS[c].cuerpo, ropa: 'jersey', mochila: null } });
// en una carrera popular se va en camiseta, pantalón corto y zapatillas (no sale en las listas)
for (const c of ADULTOS) Object.defineProperty(ASPECTOS, c + ':corre', { enumerable: false, value: { ...ASPECTOS[c], clave: ASPECTOS[c].clave + 'r', ropa: 'camiseta', larga: false, manga: false, piernas: 'corto', pant: 0x1d2027, zap: 0xd8d8d4, mochila: null } });

// Al crear la figura: quién va a ser, si ya se sabe la escena (el primer actor igual que aún no tiene figura; el visor las crea en ese orden)
export function adivina(tipo, color, modelo) {
  if (color === 0xd4f01c && ASPECTOS[modelo + ':justo']) return modelo + ':justo';      // el agente
  const v = typeof window !== 'undefined' && window.visor, E = v && v.E; if (!E || !E.sim || !v.veh) return modelo;
  const a = E.sim.actores.find(q => q.d.tipo === tipo && q.d.color === color && (!q.d.modelo || q.d.modelo === modelo) && !v.veh[q.d.id]); return (a && personaje(E.esc, a.d)) || modelo;
}

// ---------- Esqueleto y pesos ----------
// Se esculpe con los brazos algo abiertos (para que no se peguen al cuerpo): ABRE radianes desde la vertical
export const ABRE = 0.45, HU = { tronco: 0, brI: 1, anI: 2, brD: 3, anD: 4, muI: 5, paI: 6, piI: 7, muD: 8, paD: 9, piD: 10, pecho: 11, maI: 12, maD: 13 };      // las manos solo llevan hueso propio en quien agarra algo (un manillar)
const enBrazo = (s, t, x = 0, u = 0) => [x, HOM.hombroY - t * Math.cos(ABRE) + u * Math.sin(ABRE), s * (HOM.hombroZ + t * Math.sin(ABRE) + u * Math.cos(ABRE))];      // t: a lo largo del brazo; x: hacia delante; u: hacia fuera
function inversasPersona(manos) {
  return fig('huesos:persona' + (manos ? 'M' : ''), () => {
    const H = HOM, l = [new THREE.Matrix4()], g = s => new THREE.Matrix4().makeRotationX(-s * ABRE);
    for (const s of [-1, 1]) { const h = tras(0, H.hombroY, s * H.hombroZ).multiply(g(s)); l.push(h, h.clone().multiply(tras(0, -H.brazo, 0))); }
    for (const s of [-1, 1]) l.push(tras(0, 0, s * H.zCad), tras(0, -H.musl, s * H.zCad), tras(0, -H.musl - H.pant, s * H.zCad));
    l.push(new THREE.Matrix4());
    if (manos) for (const s of [-1, 1]) l.push(tras(0, H.hombroY, s * H.hombroZ).multiply(g(s)).multiply(tras(0, -H.brazo - H.ante, 0)));
    return l.map(m => m.invert());
  });
}
const alPecho = y => entre(0.0, 0.26, y);
// lo que la pierna se lleva de la ropa a la altura de la cadera: igual en la prenda de arriba y en el pantalón, para que no asome uno por la otra
const deCadera = (x, y) => entre(0.06, -0.13, y - Math.abs(x) * 0.25), aDerecha = (y, z) => { const w = 0.004 + 0.06 * entre(-0.17, -0.08, y); return entre(-w, w, z); };
function pesosTorso(x, y, z) {
  const s = z < 0 ? -1 : 1, az = Math.abs(z) - HOM.hombroZ, t = az * Math.sin(ABRE) - (y - HOM.hombroY) * Math.cos(ABRE), b = entre(-0.045, 0.075, t) * entre(-0.07, 0.012, az) * entre(-0.16, -0.075, az * Math.cos(ABRE) + (y - HOM.hombroY) * Math.sin(ABRE)), a = b * entre(-0.045, 0.045, t - HOM.brazo), i = s < 0 ? HU.brI : HU.brD;
  const m = deCadera(x, y) * (1 - b), d = aDerecha(y, z), r = 1 - b - m, c = r * alPecho(y);
  return [[0, r - c], [HU.pecho, c], [i, b - a], [i + 1, a], [HU.muI, m * (1 - d)], [HU.muD, m * d]];
}
// un abrigo largo cuelga de la cadera: cada pierna lo empuja, pero no se lo lleva entero
const pesosAbrigo = (x, y, z) => { const l = pesosTorso(x, y, z); if (y > -0.02) return l; const m = 0.96 * deCadera(x, y), d = entre(-0.115, 0.115, z); return [[0, 1 - m], [HU.muI, m * (1 - d)], [HU.muD, m * d]]; };
function pesosPierna(x, y, z) {
  const m = deCadera(x, y), d = aDerecha(y, z), p = entre(0.055, -0.055, y + HOM.musl + x * 0.25);
  return [[0, 1 - m], [HU.muI, m * (1 - d) * (1 - p)], [HU.paI, m * (1 - d) * p], [HU.muD, m * d * (1 - p)], [HU.paD, m * d * p]];
}
export const plano = (d, e, k = 0.012) => { const h = Math.max(k - Math.abs(d - e), 0) / k; return Math.max(d, e) + h * h * k / 4; };      // corta con el canto matado
// Bultos de la tela en el volumen (los pliegues finos los dibuja el material): se notan en el perfil
const bulto = (x, y, z, f, a) => a * Math.sin(y * f + Math.sin(x * f * 0.45 + z * f * 0.3) * 1.6) * (0.55 + 0.45 * Math.sin(x * f * 0.4 - z * f * 0.55 + 1.3));

// ---------- Tronco: secciones a cada altura ----------
// Tabla [medio ancho, medio fondo, centro x] cada centímetro, de y = −0,42 a 0,64, suavizada. ropa: holgura g, caída (0 pegada … 1 cuelga recta del pecho) y bajo.
const Y0 = -0.42, NY = 107;
function tablaTronco(T, g, caida, bajo, canale) {
  const cw = g > 0 ? Math.max(T.ca, 0.082 + 0.08 * T.pi) : T.ca, cd = g > 0 ? 0.126 : 0.112, S = [[-0.42, cw * 0.98, cd, -0.004], [-0.08, cw, cd, -0.012], [0.05, T.ca * 0.96 + T.ba * 0.2, 0.11 + T.ba * 0.5, -0.006 + T.ba * 0.45], [0.14, T.ci, T.cf + T.ba * 0.35, 0.004 + T.ba * 0.5], [0.25, T.ci * 0.45 + T.pe * 0.55, (T.cf + T.pf) / 2 + T.ba * 0.15, 0.004 + T.ba * 0.25], [0.35, T.pe, T.pf, 0],
    [0.42, T.pe * 0.99, T.pf * 0.93, -0.009], [0.47, T.pe * 0.82, T.pf * 0.79, -0.014], [0.505, 0.092, 0.07, -0.018], [0.54, 0.066, 0.06, -0.017], [0.64, 0.06, 0.056, -0.012]];
  let L = []; for (let i = 0; i < NY; i++) { const y = Y0 + i * 0.01; let k = 0; while (k < S.length - 2 && S[k + 1][0] < y) k++; const f = clamp((y - S[k][0]) / (S[k + 1][0] - S[k][0]), 0, 1); L.push([1, 2, 3].map(c => S[k][c] + (S[k + 1][c] - S[k][c]) * f)); }
  for (let v = 0; v < 3; v++) L = L.map((q, i) => q.map((_, c) => ((L[i - 2] || q)[c] + 2 * (L[i - 1] || q)[c] + 2 * q[c] + 2 * (L[i + 1] || q)[c] + (L[i + 2] || q)[c]) / 8));
  let pw = 0, pd = 0; for (let i = NY - 1; i >= 0; i--) {
    const y = Y0 + i * 0.01, q = L[i], gy = g * entre(0.52, 0.4, y); let w = q[0] + gy, d = q[1] + gy; if (y < 0.36) { w += caida * Math.max(0, pw - w); d += caida * Math.max(0, pd - d); } pw = w - 0.0002; pd = d - 0.0002;
    if (canale) { const r = entre(bajo + 0.066, bajo + 0.05, y); w += 0.011 * entre(bajo + 0.04, bajo + 0.075, y) * entre(bajo + 0.2, bajo + 0.09, y); d += 0.012 * entre(bajo + 0.04, bajo + 0.075, y) * entre(bajo + 0.2, bajo + 0.09, y); w += (L[i][0] + g * 0.35 - w) * r; d += (L[i][1] + g * 0.35 - d) * r; }
    q[0] = w; q[1] = d;
  }
  return L;
}
function dTronco(L) {
  return (x, y, z) => {
    const u = clamp((y - Y0) * 100, 0, NY - 1.001), i = u | 0, f = u - i, a = L[i], b = L[i + 1], W = a[0] + (b[0] - a[0]) * f, D = a[1] + (b[1] - a[1]) * f; x -= a[2] + (b[2] - a[2]) * f;
    const X = Math.abs(x) / D, Z = Math.abs(z) / W, k0 = Math.pow(Math.pow(X, 2.25) + Math.pow(Z, 2.25), 1 / 2.25); if (k0 < 0.05) return -Math.min(W, D) * 0.95; const p = X / D, q = Z / W; return Math.max(-0.09, Math.min(0.5, (k0 - 1) * Math.hypot(X, Z) / Math.hypot(p, q)));
  };
}

// Por debajo de la entrepierna, los muslos que se tocan salen cosidos y al dar la zancada hacían de falda: se corta por el centro y se cierra cada pernera
function separa(g) {
  const P = g.attributes.position, N = g.attributes.normal, I = g.index.array, pos = [...P.array], nor = [...N.array], ix = [], E = 0.005;
  const pon = (x, y, z, a, b, c) => { pos.push(x, y, z); nor.push(a, b, c); return pos.length / 3 - 1; };
  const corte = (a, b, s) => { const za = P.getZ(a), k = za / (za - P.getZ(b)), m = q => q.getX(a) + (q.getX(b) - q.getX(a)) * k, h = q => q.getY(a) + (q.getY(b) - q.getY(a)) * k; const v = pon(m(P), h(P), s * E, m(N), h(N), 0); de[v] = s > 0 === za > 0 ? a : b; return v; }, de = {}, altos = {};
  const borde = { 1: [], '-1': [] };
  for (let i = 0; i < I.length; i += 3) {
    const t = [I[i], I[i + 1], I[i + 2]], l = t.map(v => P.getZ(v) > 0);
    if (Math.max(...t.map(v => P.getY(v))) > -0.165 || (l[0] === l[1] && l[1] === l[2])) { ix.push(...t); continue; }
    for (const s of [1, -1]) {
      const f = [], c = []; for (let k = 0; k < 3; k++) { const a = t[k], b = t[(k + 1) % 3]; if (l[k] === s > 0) f.push(a); if (l[k] !== l[(k + 1) % 3]) { const v = corte(a, b, s); f.push(v); c.push(v); } }
      for (let k = 2; k < f.length; k++) ix.push(f[0], f[k - 1], f[k]); borde[s].push(c);
    }
  }
  for (const s of [1, -1]) {
    const l = borde[s]; if (l.length < 3) continue; let x = 0, y = 0; for (const c of l) for (const v of c) { x += pos[v * 3]; y += pos[v * 3 + 1]; } x /= l.length * 2; y /= l.length * 2;
    const fin = new Map(), K = v => Math.round(pos[v * 3] * 1e5) + ',' + Math.round(pos[v * 3 + 1] * 1e5); for (const c of l) for (const v of c) fin.has(K(v)) ? fin.delete(K(v)) : fin.set(K(v), v);
    const e = [...fin.values()].sort((a, b) => pos[b * 3 + 1] - pos[a * 3 + 1]); for (let k = 1; k < e.length; k += 2) l.push([e[k - 1], e[k]]); altos[s] = e;      // el borde de arriba, por donde sigue la cadera
    const m = pon(x, y, s * E, 0, 0, -s); for (const [a, b] of l) { const A = pon(pos[a * 3], pos[a * 3 + 1], s * E, 0, 0, -s), B = pon(pos[b * 3], pos[b * 3 + 1], s * E, 0, 0, -s), gz = (pos[A * 3] - x) * (pos[B * 3 + 1] - y) - (pos[A * 3 + 1] - y) * (pos[B * 3] - x); if (gz * -s > 0) ix.push(m, A, B); else ix.push(m, B, A); }
  }
  // el fondillo: une los dos bordes de arriba (y cada uno con la cadera), por las dos caras
  const A = altos[1], B = altos[-1], dos = (a, b, c) => { for (const [h, t] of [[-1, [a, b, c]], [1, [a, c, b]]]) ix.push(...t.map(v => pon(pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2], 0, h, 0))); };
  if (A && B) for (let k = 0; k + 1 < Math.min(A.length, B.length); k += 2) { dos(A[k], A[k + 1], B[k]); dos(B[k], A[k + 1], B[k + 1]); for (const j of [k, k + 1]) { dos(de[A[j]], A[j], B[j]); dos(de[A[j]], B[j], de[B[j]]); } }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); G.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(nor), 3)); G.setIndex(ix); return G;
}

// ---------- Geometrías ----------
// casco: 'bici' | 'moto' | 'hipica' | nada. ropa: color fijo de la ropa de arriba (si no, la tiñe el color de la figura). guantes: color de las manos.
// o: { agarra: manos cerradas, corto: pantalón corto, botas: color, cuero: ropa de piel }
const PRENDAS = {      // g holgura, caida, bajo, larga (manga), manga corta hasta t
  jersey: { g: 0.004, caida: 0.25, bajo: -0.064, larga: true },
  camiseta: { g: 0.012, caida: 0.72, bajo: -0.088, manga: 0.205 }, rayas: { g: 0.012, caida: 0.72, bajo: -0.088, manga: 0.205 }, camisa: { g: 0.014, caida: 0.66, bajo: -0.115, manga: 0.235 }, maillot: { g: 0.002, caida: 0.1, bajo: -0.06, manga: 0.19 },
  sudadera: { g: 0.021, caida: 0.8, bajo: -0.078, larga: true, canale: true }, chaqueta: { g: 0.02, caida: 0.78, bajo: -0.135, larga: true }, abrigo: { g: 0.026, caida: 0.85, bajo: -0.36, larga: true }, cuero: { g: 0.013, caida: 0.35, bajo: -0.07, larga: true },
};
const PATAS = { recto: [0.081, 0.064, 0.0625, 0.0615], pitillo: [0.079, 0.057, 0.055, 0.046], ancho: [0.083, 0.068, 0.067, 0.064] };      // radios del pantalón: ingle, rodilla, pantorrilla y bajo
export function geosPersona(a, casco, ropa, guantes, o = {}) {
  return fig('per:' + [a.clave, casco, ropa, guantes, !!o.agarra, !!o.corto, o.botas, !!o.cuero].join(':'), () => {
    const H = HOM, T = TALLES[a.cuerpo] || TALLES.normal, f = T.bu > 0, deCiclista = casco === 'bici' && !!o.corto, corto = !!o.corto || (a.piernas === 'corto' && o.botas == null && !o.cuero);
    const pr = o.cuero ? 'cuero' : deCiclista ? 'maillot' : /chaqueta|abrigo/.test(a.ropa) && casco === 'hipica' ? 'camisa' : a.ropa, R = PRENDAS[pr], g = R.g, cT = ropa ?? BL, aT = conPrenda(ropa == null ? AC.telaT : o.cuero ? AC.cuero : AC.tela, pr === 'abrigo' ? 'chaqueta' : pr), larga = !!R.larga, partes = [], abierta = pr === 'chaqueta' || pr === 'abrigo';
    // --- ropa de arriba: tronco y mangas en una pieza
    const alto = larga ? H.brazo + H.ante - 0.004 : R.manga, bajo = casco && !o.cuero && pr !== 'maillot' ? Math.max(R.bajo, -0.1) : R.bajo, F = [{ t: 'f', k: 0.02, d: dTronco(tablaTronco(T, g, f ? R.caida * 0.62 : R.caida, bajo, R.canale)) }];
    if (f) for (const s of [-1, 1]) F.push(eli([0.058 + 0.012 * T.bu, 0.34, s * 0.06], [0.052, 0.058 * T.bu ** 0.5, 0.056], 0.05)); else for (const s of [-1, 1]) F.push(eli([0.055, 0.395, s * 0.066], [0.05, 0.045, 0.066], 0.05));
    for (const s of [-1, 1]) {
      F.push(cap([-0.016, 0.497, s * 0.055], [-0.006, 0.474, s * 0.15], 0.043, T.h * 0.95 + g * 0.3, 0.045), cap(enBrazo(s, 0.012, 0, f ? -0.026 : -0.012), enBrazo(s, 0.13), T.h * 1.02 + g * 0.25, T.h * 0.9 + g * 0.5, 0.05));
      if (larga) F.push(cap(enBrazo(s, 0.12), enBrazo(s, H.brazo), T.h * 0.91 + g * 0.55, T.h * 0.8 + g * 0.6, 0.03), cap(enBrazo(s, H.brazo), enBrazo(s, alto - 0.03), T.h * 0.8 + g * 0.6, 0.0325 + g * 0.45, 0.03), ...(R.canale ? [] : [cap(enBrazo(s, alto - 0.04), enBrazo(s, alto + 0.02), 0.033 + g * 0.44, 0.034 + g * 0.47, 0.02)]));
      else F.push(cap(enBrazo(s, 0.1), enBrazo(s, alto + 0.02), T.h * 0.93 + g * 0.7, T.h * 0.93 + g * 1.0, 0.03));
    }
    if (pr === 'camiseta' || pr === 'rayas' || (f && pr !== 'cuero' && pr !== 'maillot' && pr !== 'jersey')) for (const s of [-1, 1]) F.push(eli([-0.041, -0.04, s * 0.069], [0.07 * T.pi + 0.017, 0.105, 0.07 * T.pi + 0.019], 0.05));      // que tape las nalgas del pantalón
    if (a.ropa === 'sudadera' && !casco) F.push(cap([-0.088, 0.5, -0.05], [-0.088, 0.5, 0.05], 0.041, 0.041, 0.03), cap([-0.045, 0.545, -0.058], [-0.092, 0.52, -0.02], 0.03, 0.04, 0.03), cap([-0.045, 0.545, 0.058], [-0.092, 0.52, 0.02], 0.03, 0.04, 0.03));
    if (o.cuero) F.push(cap([-0.02, 0.53, 0], [-0.012, 0.59, 0], 0.072, 0.066, 0.02));
    const cuelloA = o.cuero ? 0.6 : 0.546;
    const camisa = campo(F, (d, x, y, z) => {
      const az = Math.abs(z), t = (az - H.hombroZ) * Math.sin(ABRE) - (y - H.hombroY) * Math.cos(ABRE), br = az > 0.19 ? 1 : 0, codo = Math.exp(-(((t - H.brazo) / 0.075) ** 2)) * br, pu = larga ? entre(0.36, 0.5, t) * br : 0, cint = Math.exp(-(((y - 0.05) / 0.1) ** 2)) * (1 - br);
      if (pr !== 'maillot' && pr !== 'jersey') d += bulto(x, br ? t : y, z, 78, larga ? 0.0042 * codo + 0.0036 * pu : 0) + bulto(x, y, z, 62, 0.0034 * cint) + 0.004 * Math.sin(Math.atan2(z, x) * 5 + y * 6 + 1) * entre(0.16, -0.06, y) * (1 - br);
      if (abierta && x > 0 && !br) { const w = 0.02 + 0.042 * entre(-0.05, 0.5, y); d += 0.013 * entre(w + 0.007, w - 0.004, az); }
      const bj = bajo + (pr === 'sudadera' || pr === 'cuero' || pr === 'maillot' ? 0 : 0.006 * Math.sin(Math.atan2(z, x) * 3 + 0.7) - (pr === 'camisa' ? 0.02 * Math.cos(Math.atan2(z, x) * 2) : 0));
      d = plano(d, bj - y); if (az > 0.184 + Math.max(0, 0.3 - y) * 0.2) d = plano(d, t - alto); return plano(d, y - cuelloA + (o.cuero ? 0 : (x + 0.016) * 0.34));
    });
    partes.push({ geo: piel(camisa, [-0.2, bajo - 0.03, -0.6, 0.23, 0.64, 0.6], 0.0305), color: cT, ac: aT, pesos: pr === 'abrigo' ? pesosAbrigo : pesosTorso });
    // --- pantalón
    const pa = PATAS[a.pata] || PATAS.recto, pi = T.pi, largoP = corto ? -0.37 : -H.musl - H.pant + (o.botas != null ? 0.105 : a.pata === 'pitillo' ? 0.0 : -0.012), v = o.botas != null ? -0.012 : 0, P = [{ t: 'f', k: 0.03, d: ((d0) => (x, y, z) => plano(d0(x, y, z), -0.055 - y, 0.05))(dTronco(tablaTronco(T, casco && o.cuero ? -0.002 : -0.009, 0, 0))) }];
    for (const s of [-1, 1]) {
      const z = s * H.zCad; P.push(eli([-0.04, -0.04, s * 0.066], [0.07 * pi, 0.08, 0.07 * pi], 0.05), cap([0.0, -0.03, z * 0.97], [0.005, -H.musl, z], pa[0] * pi, pa[1] * pi + v * 0.3, 0.035), eli([0.004, -0.13, s * 0.062], [0.066, 0.1, 0.05], 0.04));
      if (corto) P.push(cap([0.002, -0.2, z], [0.004, -0.4, z], pa[0] * pi, 0.08, 0.02));
      else P.push(eli([0.016, -H.musl + 0.01, z], [0.052 * pi, 0.06, 0.05 * pi], 0.03), cap([0.004, -H.musl, z], [-0.004, -H.musl - H.pant - 0.03, z], pa[1] * pi * 0.97 + v * 0.3, pa[3] + v * 0.6, 0.03), eli([-0.02, -0.54, z], [pa[2] * pi * 0.9 + v * 0.4, 0.11, pa[2] * pi * 0.93 + v * 0.4], 0.04));
    }
    const pantalon = campo(P, (d, x, y, z) => {
      const rod = Math.exp(-(((y + H.musl) / 0.08) ** 2)), baj = o.botas != null || corto ? 0 : entre(-0.66, -0.8, y) * (a.pata === 'pitillo' ? 0.6 : 1), ing = Math.exp(-(((y + 0.08) / 0.06) ** 2));
      d += bulto(x, y, z, 72, 0.0036 * rod + 0.0055 * baj + 0.0025 * ing); d = Math.max(d, 0.007 * entre(-0.11, -0.16, y) - Math.abs(z) - 0.02 * entre(-0.15, -0.1, y)); return plano(plano(d, largoP - y - (corto ? 0 : 0.2 * x)), y - 0.05);      // una pernera no se pega a la otra
    });
    partes.push({ geo: separa(piel(pantalon, [-0.19, largoP - 0.05, -0.24, 0.17, 0.11, 0.24], 0.033)), color: deCiclista ? 0x17181b : a.pant, ac: o.cuero ? conPrenda(AC.cuero, 0) : deCiclista ? AC.tela : conPrenda(AC.tela, a.piernas === 'vaquero' ? 'vaquero' : 'pantalon'), pesos: pesosPierna });
    for (const s of [-1, 1]) {
      const z = s * H.zCad, iB = s < 0 ? HU.brI : HU.brD, iP = s < 0 ? HU.paI : HU.paD, L = H.brazo + H.ante;
      // --- piel de las piernas, con pantalón corto (y calcetín)
      if (corto) partes.push({ geo: piel(campo([cap([0.004, -0.3, z], [0.004, -H.musl + 0.03, z], 0.061 * pi, 0.051 * pi, 0.03), eli([0.018, -H.musl, z], [0.04, 0.045, 0.042], 0.025), cap([0.002, -H.musl - 0.03, z], [-0.006, -0.84, z], 0.046 * pi, 0.033, 0.03), eli([-0.025, -0.53, z], [0.044 * pi, 0.1, 0.046 * pi], 0.04)]), [-0.09, -0.88, z - 0.085, 0.085, -0.22, z + 0.085], 0.021),
        color: (x, y) => (y < -0.735 ? [0xd4d4d0, AC.tela] : [a.piel, AC.piel]), pesos: pesosPierna });
      // --- antebrazo, si la manga es corta
      if (!larga) partes.push({ geo: piel(campo([cap(enBrazo(s, 0.14), enBrazo(s, H.brazo), T.h * 0.9, 0.0375 * (f ? 0.92 : 1), 0.03), cap(enBrazo(s, H.brazo), enBrazo(s, L), 0.037 * (f ? 0.92 : 1), 0.0265, 0.03), eli(enBrazo(s, H.brazo + 0.055, 0.004), [0.041, 0.055, 0.0385], 0.04)]), [-0.07, -0.09, s < 0 ? -0.52 : 0.17, 0.07, 0.42, s < 0 ? -0.17 : 0.52], 0.0225), color: a.piel, ac: AC.piel, pesos: pesosTorso });
      // --- mano: la palma mira al cuerpo; relajada, con los dedos algo recogidos, o cerrada alrededor de un puño
      const q = (t, x, u = 0) => enBrazo(s, L + t, x, u), M = [cap(q(-0.03, 0), q(0.02, 0), 0.0265, 0.0255, 0.02)];
      if (o.agarra) { M.push(cap(q(0.03, -0.018), q(0.075, -0.016), 0.021, 0.022, 0.015), cap(q(0.03, 0.02), q(0.075, 0.022), 0.021, 0.022, 0.015)); for (let i = 0; i < 4; i++) { const x = -0.032 + i * 0.0215; M.push(cap(q(0.085, x, 0.006), q(0.098, x, -0.024), 0.0115, 0.011, 0.006), cap(q(0.098, x, -0.024), q(0.068, x, -0.04), 0.011, 0.0105, 0.006)); } M.push(cap(q(0.035, 0.036, -0.008), q(0.072, 0.03, -0.04), 0.013, 0.011, 0.01)); }
      else { M.push(cap(q(0.03, -0.018), q(0.078, -0.022), 0.0168, 0.0148, 0.015), cap(q(0.03, 0.016), q(0.08, 0.021), 0.0178, 0.0148, 0.015)); for (let i = 0; i < 4; i++) { const x = -0.03 + i * 0.0195, l = [0.047, 0.061, 0.066, 0.058][i], c = [1.25, 1.1, 1, 0.8][i]; M.push(cap(q(0.083, x), q(0.083 + l * 0.5, x * 0.93, -0.014 * c), 0.0104, 0.0097, 0.005), cap(q(0.083 + l * 0.5, x * 0.93, -0.014 * c), q(0.083 + l * 0.86, x * 0.86, -0.04 * c), 0.0096, 0.0083, 0.004)); } M.push(cap(q(0.028, 0.028, -0.006), q(0.064, 0.042, -0.02), 0.0135, 0.0113, 0.01), cap(q(0.064, 0.042, -0.02), q(0.092, 0.036, -0.032), 0.011, 0.009, 0.006)); }
      const c0 = q(-0.05, -0.07, -0.06), c1 = q(0.17, 0.08, 0.05), lo = i => Math.min(c0[i], c1[i]) - 0.03, hi = i => Math.max(c0[i], c1[i]) + 0.03;
      partes.push({ geo: piel(campo(M), [-0.06, lo(1), lo(2), 0.075, hi(1), hi(2)], 0.0165), color: guantes ?? a.piel, ac: guantes != null ? AC.cuero : AC.piel, pesos: o.agarra ? (x, y, z) => { const t = (Math.abs(z) - H.hombroZ) * Math.sin(ABRE) - (y - H.hombroY) * Math.cos(ABRE), w = entre(-0.03, 0.02, t - L); return [[iB + 1, 1 - w], [s < 0 ? HU.maI : HU.maD, w]]; } : iB + 1 });
      // --- calzado: suela, puntera y empeine (o bota)
      const yT = -H.musl - H.pant, dep = a.zap === 0xd8d8d4 && o.botas == null, suela = o.botas != null ? 0x101012 : dep ? 0xcfcfca : a.zap === 0x1b1b1d ? 0x2a2a2c : 0x20150e, K = [cap([0.135, yT - 0.05, z + s * 0.006], [0.075, yT - 0.043, z + s * 0.004], 0.034, 0.037, 0.03, [1, 1, 1.12]), cap([0.08, yT - 0.042, z], [0.0, yT - 0.012, z], 0.034, 0.04, 0.04), eli([-0.024, yT - 0.036, z], [0.048, 0.048, 0.037], 0.03), cap([-0.008, yT - 0.02, z], [-0.012, yT + (o.botas != null ? 0.12 : 0.02), z], 0.041, o.botas != null ? 0.052 : 0.042, 0.03)];
      const zapato = campo(K, (d, x, y) => { const e = y - yT; if (e < -0.055) d = Math.min(d, 1) - 0.0045; return plano(plano(d, -0.08 - e, 0.006), e - (o.botas != null ? 0.13 : 0.028 - Math.max(0, x) * 0.15)); });
      partes.push({ geo: piel(zapato, [-0.1, yT - 0.1, z - 0.075, 0.21, yT + (o.botas != null ? 0.15 : 0.05), z + 0.075], 0.021), color: (x, y) => (y < yT - 0.054 ? [suela, AC.goma] : [o.botas ?? a.zap, dep ? AC.tela : AC.cuero]), pesos: o.botas != null ? (x, y) => { const w = entre(0.02, 0.07, y - yT); return [[iP + 1, 1 - w], [iP, w]]; } : iP + 1 });
    }
    // --- complementos: mochila, y el cuello de cada prenda
    const X = new Pieza();
    if (a.mochila != null && !o.cuero && casco !== 'hipica') {
      const m = a.mochila, e = a.infantil ? 1.12 : 1, at = -0.012 - T.pf - g;
      partes.push({ geo: piel(campo([eli([at - 0.066, 0.3, 0], [0.08 * e, 0.19 * e, 0.13 * e], 0.03), cap([at - 0.052, 0.41, -0.055], [at - 0.052, 0.41, 0.055], 0.07, 0.07, 0.04), cap([at - 0.125, 0.22, -0.05], [at - 0.125, 0.22, 0.05], 0.045 * e, 0.045 * e, 0.03)], (d, x) => plano(d, x - at - 0.025)), [-0.35, 0.06, -0.19, -0.04, 0.56, 0.19], 0.036), color: m, ac: AC.tela, pesos: HU.pecho });
      for (const s of [-1, 1]) { const dl = T.pf + g + 0.004, p = [[-0.085, 0.5, 0.085], [-0.012, 0.532, 0.092], [dl * 0.62, 0.485, 0.096], [dl * 0.97, 0.4, 0.1], [dl * 0.93, 0.28, 0.115], [0.01, 0.17, T.pe + g + 0.002], [-0.09, 0.15, 0.13]]; for (let i = 0; i < 6; i++) X.capsula(rgb(m, 0.55), AC.tela, [p[i][0], p[i][1], s * p[i][2]], [p[i + 1][0], p[i + 1][1], s * p[i + 1][2]], 0.014, 0.014, 4, 1); }
    }
    if (!o.cuero) {
      const aro = (y, rx, rz, gr, col, ac, incl = -0.33) => X.pon(new THREE.TorusGeometry(1, 0.1 * gr, 6, 20), new THREE.Matrix4().compose(V3(-0.013, y, 0), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, incl)).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0))), V3(rx, rz, 0.055)), col, ac), pd = pr === 'camiseta' || pr === 'rayas' || pr === 'maillot';
      if (pd || pr === 'sudadera') aro(0.542, 0.064, 0.068, 1.1, ropa ?? 0xe2e2e2, ropa == null ? AC.telaT : AC.tela);
      if (pr === 'camisa' || abierta) {      // cuello vuelto, abierto por delante
        const c = pr === 'camisa' ? (ropa ?? 0xf0f0f0) : 0xc9c9c4, ac = pr === 'camisa' && ropa == null ? AC.telaT : AC.tela, N = 22, pos = [], nor = [], ix = [];
        for (let i = 0; i <= N; i++) { const w = (i / N - 0.5) * 2 * 2.78, co = -Math.cos(w), se = Math.sin(w), dl = entre(-0.2, 0.9, co), P0 = [[0.056, 0.578 - 0.02 * dl], [0.061, 0.583 - 0.022 * dl], [0.073, 0.55 - 0.045 * dl], [0.07, 0.535 - 0.05 * dl]]; for (const [r, y] of P0) { pos.push(-0.015 + co * r * 1.02 + 0.006 * dl, y, se * r); nor.push(co * 0.9, 0.35, se * 0.9); } if (i) for (let j = 0; j < 3; j++) { const p = (i - 1) * 4 + j, q2 = i * 4 + j; ix.push(p, p + 1, q2, q2, p + 1, q2 + 1, p, q2, p + 1, q2, q2 + 1, p + 1); } }
        const gc = new THREE.BufferGeometry(); gc.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); gc.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); gc.setIndex(ix); X.pon(gc, null, c, ac);
      }
      if (abierta) for (const s of [-1, 1]) X.capsula(ropa ?? 0xe8e8e8, ropa == null ? AC.telaT : AC.tela, [-0.07, 0.552, s * 0.045], [0.03, 0.525, s * 0.075], 0.013, 0.012, 7);
    }
    if (X.l.length) partes.push({ hecha: X.cierra(), pesos: HU.pecho });
    return { cuerpo: geoHuesos(partes), cabeza: geoCabeza(a, casco) };
  });
}
// Cabeza (origen en la base del cuello): cara, orejas, ojos, cejas, labios y pelo o casco
function geoCabeza(a, casco) {
  const cy = HOM.craneo, pe = a.peinado, f = pe === 'melena' || (pe === 'coleta' && !!casco) || pe === 'media' && !!casco, mj = !!rasgosDe(a).mujer || !!rasgosDe(a).nino, partes = [], X = new Pieza();
  if (casco !== 'moto') {
    const R = rasgosDe(a), j = R.j, na = R.na, mn = R.nino ? 0.011 : 0, F = [eli([-0.014, cy + 0.02, 0], [0.098, 0.093, 0.077], 0.02), eli([0.024, cy - 0.032, 0], [0.064, 0.084, 0.0545 * j], 0.04), eli([0.056 - mn * 0.4, cy - 0.093 + mn, 0], [0.025 * j, 0.0185, 0.0225 * j], 0.03), cap([0.0, cy - 0.066, -0.045 * j], [0.046, cy - 0.092 + mn, -0.015 * j], 0.016, 0.0145, 0.03), cap([0.0, cy - 0.066, 0.045 * j], [0.046, cy - 0.092 + mn, 0.015 * j], 0.016, 0.0145, 0.03),
      eli([R.mujer || R.nino ? 0.07 : 0.074, cy + 0.022, 0], [0.018, 0.011, 0.046], 0.02), eli([0.056, cy - 0.019, -0.04], [0.02, 0.0135, 0.0165], 0.03), eli([0.056, cy - 0.019, 0.04], [0.02, 0.0135, 0.0165], 0.03),
      ...[-1, 1].map(s => ({ ...eli([0.1, cy + 0.001, s * 0.032], [0.02, 0.012, 0.019], 0.014), resta: true })), ...[-1, 1].map(s => eli([0.0775, cy + 0.0015, s * 0.031], [0.0118, 0.0112, 0.0142], 0.005)),
      cap([0.087, cy + 0.006, 0], [0.09 + 0.0145 * na, cy - 0.031, 0], 0.0062, 0.0092 * (0.6 + 0.4 * na), 0.011), ...[-1, 1].map(s => eli([0.091, cy - 0.036, s * 0.0095 * (0.7 + 0.3 * na)], [0.009, 0.007, 0.0066], 0.006)), eli([0.0835, cy - 0.0575, 0], [0.0088, 0.0052 * (0.6 + 0.4 * R.la), 0.0205], 0.011), eli([0.0815, cy - 0.0665, 0], [0.009, 0.0055 * (0.6 + 0.4 * R.la), 0.0175], 0.014),
      cap([-0.022, 0.085, 0], [-0.016, -0.03, 0], mj ? 0.041 : 0.05, mj ? 0.046 : 0.056, 0.022), cap([-0.016, -0.03, 0], [-0.014, -0.075, 0], mj ? 0.046 : 0.056, mj ? 0.06 : 0.068, 0.03)];
    partes.push({ geo: piel(campo(F, (d, x, y, z) => plano(d, -0.075 - y)), [-0.13, -0.1, -0.1, 0.13, cy + 0.13, 0.1], 0.0128), color: a.piel, ac: AC.piel, pesos: 0 });
    for (const s of [-1, 1]) {
      X.esfera(a.piel, AC.piel, [-0.008, cy - 0.008, s * 0.077], [0.019, 0.031, 0.009], [0, s * 0.35, 0.15]);
      X.esfera(rgb(a.piel, 0.62), AC.piel, [0.0, cy - 0.006, s * 0.083], [0.0105, 0.019, 0.0055], [0, s * 0.35, 0.15]);
    }
  }
  const hebras = (d, x, y, z) => d + 0.0022 * Math.sin(z * 240 + Math.sin(y * 40) * 1.5) * entre(-0.02, 0.04, cy + 0.12 - y);
  const MELENA = [eli([-0.045, cy - 0.02, 0], [0.078, 0.11, 0.09], 0.05), cap([-0.06, cy - 0.06, 0], [-0.062, 0.0, 0], 0.07, 0.05, 0.03, [0.8, 1, 1.15])], cuelga = () => partes.push({ geo: piel(campo([eli([-0.045, cy - 0.02, 0], [0.078, 0.11, 0.09], 0.03), cap([-0.06, cy - 0.06, 0], [-0.062, 0.0, 0], 0.07, 0.05, 0.03, [0.8, 1, 1.15])], (d, x, y, z) => plano(hebras(d, x, y, z), x - 0.03 + Math.max(0, 0.02 - y) * 0.6)), [-0.16, -0.09, -0.13, 0.06, cy + 0.1, 0.13], 0.0155), color: a.pelo, ac: AC.pelo, pesos: 0 });
  if (casco === 'moto') {      // integral, del color de la moto: calota, mentonera, hueco y pantalla oscura
    const c = campo([eli([-0.006, cy + 0.012, 0], [0.142, 0.138, 0.121], 0.02), eli([0.035, cy - 0.06, 0], [0.108, 0.07, 0.102], 0.05), cap([0.06, cy - 0.085, -0.05], [0.06, cy - 0.085, 0.05], 0.052, 0.052, 0.05), { ...eli([0.13, cy + 0.008, 0], [0.09, 0.05, 0.13], 0.012), resta: true }], (d, x, y) => plano(d, cy - 0.142 - y));
    partes.push({ geo: piel(c, [-0.18, cy - 0.17, -0.15, 0.18, cy + 0.18, 0.15], 0.0165), color: (x, y, z) => (y < cy - 0.128 ? [0x141518, AC.goma] : [BL, AC.lacaT]), pesos: 0 });
    partes.push({ geo: piel(campo([eli([-0.004, cy + 0.006, 0], [0.1435, 0.139, 0.1225], 0.02)], (d, x, y) => plano(plano(d, Math.abs(y - cy - 0.004) - 0.056, 0.006), 0.012 - x, 0.006)), [-0.01, cy - 0.075, -0.135, 0.16, cy + 0.085, 0.135], 0.0165), color: 0x07090d, ac: AC.visera, pesos: 0 });
    X.capsula(0x1b1c1f, AC.tela, [-0.012, 0.03, 0], [-0.016, -0.03, 0], 0.062, 0.064, 10);
    for (const s of [-1, 1]) X.esfera(0x1b1c1f, AC.plast, [0.02, cy + 0.012, s * 0.119], [0.018, 0.018, 0.008]);
  } else if (casco === 'bici') {
    const r = [-0.006, cy + 0.036, 0];
    partes.push({ geo: piel(campo([eli(r, [0.135, 0.098, 0.1], 0.02, -0.12)], (d, x, y, z) => { d = plano(d, r[1] - 0.012 + x * 0.12 - y); const surco = Math.min(Math.abs(Math.abs(z) - 0.034), Math.abs(z) > 0.05 ? Math.abs(Math.abs(z) - 0.066) : 1); return surco < 0.0075 && y > cy + 0.07 && Math.abs(x) < 0.1 ? d + 0.011 : d; }), [-0.16, cy, -0.12, 0.15, cy + 0.15, 0.12], 0.0115), color: (x, y, z) => { const u = Math.min(Math.abs(Math.abs(z) - 0.034), Math.abs(Math.abs(z) - 0.066)); return u < 0.008 && y > cy + 0.07 && Math.abs(x) < 0.105 ? [0x131416, AC.plast] : [a.casco, AC.plast]; }, pesos: 0 });
    for (const s of [-1, 1]) X.capsula(0x16171a, AC.tela, [0.02, cy + 0.02, s * 0.083], [0.032, cy - 0.105, s * 0.02], 0.004, 0.004, 5);
    if (f) cuelga(); else partes.push({ geo: piel(campo([eli([-0.028, cy - 0.005, 0], [0.09, 0.07, 0.081], 0.02)], (d, x, y, z) => plano(hebras(d, x, y, z), x - 0.02 + (cy - y) * 0.3)), [-0.13, cy - 0.09, -0.1, 0.05, cy + 0.08, 0.1], 0.0155), color: a.pelo, ac: AC.pelo, pesos: 0 });
  } else if (casco === 'hipica') {
    partes.push({ geo: piel(campo([eli([-0.004, cy + 0.03, 0], [0.122, 0.106, 0.098], 0.02), eli([0.105, cy + 0.034, 0], [0.06, 0.011, 0.062], 0.012)], (d, x, y) => plano(d, cy + 0.012 - y)), [-0.15, cy, -0.12, 0.18, cy + 0.15, 0.12], 0.0135), color: 0x17171a, ac: AC.tela, pesos: 0 });
    for (const s of [-1, 1]) X.capsula(0x101113, AC.cuero, [0.015, cy + 0.02, s * 0.084], [0.03, cy - 0.105, s * 0.02], 0.004, 0.004, 5);
    if (f) cuelga(); else partes.push({ geo: piel(campo([eli([-0.028, cy - 0.01, 0], [0.09, 0.07, 0.081], 0.02)], (d, x, y, z) => plano(hebras(d, x, y, z), x - 0.02)), [-0.13, cy - 0.09, -0.1, 0.05, cy + 0.08, 0.1], 0.0155), color: a.pelo, ac: AC.pelo, pesos: 0 });
  } else {
    if (pe === 'gorra') {      // gorra con visera, y el pelo que asoma por la nuca
      partes.push({ geo: piel(campo([eli([-0.016, cy + 0.03, 0], [0.111, 0.096, 0.089], 0.02)], (d, x, y) => plano(d, cy + 0.038 - x * 0.12 - y)), [-0.15, cy, -0.11, 0.12, cy + 0.15, 0.11], 0.015), color: a.gorra ?? 0x23303f, ac: AC.tela, pesos: 0 });
      partes.push({ geo: piel(campo([{ ...eli([0.095, cy + 0.036, 0], [0.078, 0.02, 0.07], 0.01) }], (d, x, y, z) => plano(plano(d, y - (cy + 0.045) + 2.4 * z * z), (cy + 0.036) - 2.4 * z * z - y)), [0.02, cy - 0.01, -0.09, 0.19, cy + 0.07, 0.09], 0.0105), color: rgb(a.gorra ?? 0x23303f, 0.8), ac: AC.tela, pesos: 0 });
    }
    // pelo: una capa algo mayor que el cráneo, recortada por la línea del nacimiento
    const base = campo([eli([-0.018, cy + 0.024, 0], pe === 'calvo' || pe === 'rapado' ? [0.1005, 0.0965, 0.0805] : pe === 'gorra' ? [0.1035, 0.1, 0.082] : pe === 'media' ? [0.109, 0.108, 0.09] : [0.106, 0.105, 0.0845], 0.02), eli([-0.034, cy - 0.03, 0], [0.08, 0.075, 0.073], 0.03), ...(f ? MELENA : [])], (d, x, y, z) => {
      if (f) { const r = plano(hebras(d, x, y, z), cy + 0.063 + 0.024 * entre(0.03, 0.09, x) * (1 - 0.5 * entre(0.02, 0.05, Math.abs(z - 0.02))) - y - 0.2 * Math.max(0, 0.012 - x) * 12); return plano(r, -0.045 + 0.35 * Math.max(0, Math.abs(z) - 0.05) - y); }
      const linea = cy - 0.085 - (pe === 'media' ? 0.035 * entre(0.03, -0.03, x) : 0) + (pe === 'media' ? 0.02 : 0.062) * entre(-0.07, -0.015, x) + 0.075 * entre(-0.004, 0.034, x) + 0.024 * entre(0.03, 0.09, x) * (1 - 0.5 * entre(0.02, 0.05, Math.abs(z - 0.012))); d = plano(hebras(d, x, y, z) + 0.0095 * (1 - entre(0.0, 0.045, y - linea)), linea - y); return pe === 'gorra' ? plano(d, y - cy - 0.05) : pe === 'calvo' ? plano(d, y - cy - 0.055 - Math.max(0, -x) * 0.25) : d;
    });
    partes.push({ geo: piel(base, [-0.16, f ? -0.07 : cy - 0.12, -0.13, 0.12, cy + 0.15, 0.13], 0.0185), color: a.pelo, ac: AC.pelo, pesos: 0 });
    if (pe !== 'calvo' && pe !== 'rapado' && pe !== 'gorra') partes.push({ hecha: mechonesPelo(a, base, cy), pesos: 0 });
    if (pe === 'coleta') partes.push({ geo: piel(campo([eli([-0.115, cy + 0.045, 0], [0.026, 0.026, 0.024], 0.02), cap([-0.13, cy + 0.04, 0], [-0.158, cy - 0.03, 0.004], 0.021, 0.027, 0.02), cap([-0.158, cy - 0.03, 0.004], [-0.142, cy - 0.125, 0.008], 0.027, 0.01, 0.02)], hebras), [-0.21, cy - 0.16, -0.06, -0.07, cy + 0.09, 0.06], 0.0135), color: a.pelo, ac: AC.pelo, pesos: 0 });
    if (pe === 'mono') partes.push({ geo: piel(campo([eli([-0.1, cy + 0.085, 0], [0.043, 0.04, 0.043], 0.02)], hebras), [-0.17, cy + 0.02, -0.06, -0.04, cy + 0.15, 0.06], 0.0135), color: a.pelo, ac: AC.pelo, pesos: 0 });
  }
  if (a.gafas && casco !== 'moto') { const n = a.gafas === 'negras', q = n ? 0x0c0d10 : 0x1c1a1a; for (const s of [-1, 1]) { X.pon(new THREE.TorusGeometry(1, 0.085, 5, 18), matrizDe([0.0985, cy + 0.0005, s * 0.031], [0.0215, 0.0175, 0.02], [0, Math.PI / 2 - s * 0.12, 0]), q, AC.plast); if (n) X.pon(new THREE.CylinderGeometry(0.0205, 0.0205, 0.002, 16), matrizDe([0.0985, cy + 0.0005, s * 0.031], [1, 1, 0.85], [0, 0, Math.PI / 2]), q, AC.visera); X.capsula(q, AC.plast, [0.094, cy + 0.005, s * 0.052], [0.0, cy + 0.008, s * 0.08], 0.0022, 0.0022, 4); } X.capsula(q, AC.plast, [0.1035, cy + 0.003, -0.011], [0.1035, cy + 0.003, 0.011], 0.002, 0.002, 4); }
  if (X.l.length) partes.push({ hecha: X.cierra(), pesos: 0 });
  const g = geoHuesos(partes); g.deleteAttribute('skinIndex'); g.deleteAttribute('skinWeight'); return g;
}
// Mechones sueltos sobre el volumen del pelo: salen de la coronilla (corto) o de la raya (melena), siguen la cabeza y acaban en punta donde empieza la
// piel, así que el borde queda deshilachado y el perfil, irregular. f: el volumen; se busca su superficie en cada dirección desde el centro del cráneo.
function mechonesPelo(a, f, cy) {
  let s0 = huella('pelo' + a.clave); const az = () => (s0 = Math.imul(s0 ^ s0 >>> 15, 2246822519) + 0x9e3779b9 >>> 0) / 4294967296, P = new Pieza(), C = V3(-0.018, cy + 0.012, 0), larga = a.peinado === 'melena';
  const sup = (u, alza) => { let b = -1; for (let r = 0.2; r > 0.05; r -= 0.006) if (f(C.x + u.x * r, C.y + u.y * r, C.z + u.z * r) < 0) { b = r; break; } if (b < 0) return null; const r = b + 0.003 + alza; return V3(C.x + u.x * r, C.y + u.y * r, C.z + u.z * r); };
  const tono = () => rgb(a.pelo).map((q => v => v * q)(0.62 + 0.75 * az())), pon = (dirs, ancho, alza) => {
    const pts = [], U = []; for (let i = 0; i < dirs.length; i++) { const p = sup(dirs[i], alza * Math.sin(Math.PI * (0.15 + 0.75 * i / (dirs.length - 1)))); if (!p) break; pts.push(p); U.push(dirs[i]); }
    if (pts.length < 3) return; if (pts.length < dirs.length || !larga) { const l = pts[pts.length - 1], k = pts[pts.length - 2]; pts.push(l.clone().addScaledVector(l.clone().sub(k), 0.55).addScaledVector(U[U.length - 1], -0.004)); }
    mechon(P, pts, ancho, U[U.length >> 1].clone(), tono(), AC.pelo, 4);
  };
  if (!larga) {
    const K = V3(-0.42, 0.9, 0.12).normalize(), lado = az() < 0.5 ? -1 : 1;
    for (let i = 0; i < 74; i++) {      // peinado desde la coronilla; por delante, algo de lado
      const y = 1 - 1.28 * ((i + 0.5) / 74), h = Math.sqrt(1 - y * y), an = i * 2.39996 + 0.3 * az(), u = V3(Math.cos(an) * h, y, Math.sin(an) * h), t = u.clone().sub(K); t.addScaledVector(u, -t.dot(u)); if (t.lengthSq() < 1e-4) t.set(1, 0, 0); t.normalize();
      if (u.x > 0.2) t.add(V3(0, 0.1, lado * 0.55)).addScaledVector(u, 0).normalize(); const largo = 0.42 + 0.3 * az(), D = []; for (let j = 0; j < 5; j++) D.push(u.clone().addScaledVector(t, largo * j / 4).add(V3(0, 0, 0.05 * Math.sin(i + j))).normalize());
      pon(D, 0.021 + 0.011 * az(), 0.0015 + 0.0035 * az());
    }
  } else {
    const raya = 0.12;
    for (let i = 0; i < 70; i++) {      // de la raya hacia los lados y abajo, rodeando la cara
      const s = i % 2 ? 1 : -1, q = (i >> 1) / 34, x0 = 0.72 - 1.5 * q, fi0 = 0.32 + q * 2.35 + 0.1 * (az() - 0.5), D = [], fin = 1.75 + 0.75 * az(); for (let j = 0; j < 7; j++) {
        const t = j / 6, fi = fi0 + (q < 0.45 ? (0.95 - 1.2 * q) * Math.min(1, t * 1.5) : 0.1 * t) + 0.03 * Math.sin(i * 1.7 + j), po = 0.1 + fin * t, w = Math.min(1, t * 2.2); D.push(V3(Math.cos(fi) * Math.sin(po), Math.cos(po), s * Math.abs(Math.sin(fi)) * Math.sin(po)).lerp(V3(x0, 0.9, raya + s * 0.06), 1 - w).normalize()); }
      pon(D, 0.024 + 0.012 * az(), 0.002 + 0.004 * az());
    }
  }
  return P.cierra();
}
// ---------- Montaje ----------
export function creaPersona(a, color, casco, ropa, guantes, o) {
  const G = geosPersona(a, casco, ropa, guantes, o), m = matFig(color), H = HOM, huesos = [];
  const cuerpo = new THREE.Group(); cuerpo.name = 'persona';
  const b = (padre, x, y, z) => { const h = hueso(padre, x, y, z); huesos.push(h); return h; };
  const cadera = b(cuerpo, 0, 0, 0);
  const brazo = s => { const br = b(cuerpo, 0, H.hombroY, s * H.hombroZ); return { brazo: br, ante: b(br, 0, -H.brazo, 0) }; }, bI = brazo(-1), bD = brazo(1);
  const pierna = s => { const muslo = b(cuerpo, 0, 0, s * H.zCad), pant = b(muslo, 0, -H.musl, 0); return { muslo, pant, pie: b(pant, 0, -H.pant, 0) }; }, pI = pierna(-1), pD = pierna(1);
  const pecho = b(cuerpo, 0, 0, 0);
  if (o && o.agarra) for (const l of [bI, bD]) l.mano = b(l.ante, 0, -H.ante, 0);
  const cabeza = mallaFig(G.cabeza, casco === 'moto' ? m : matFig(0xffffff, false, a), cuerpo, 0, H.cuelloY, 0); cabeza.userData.sinAbollar = true; cabeza.raycast = () => {};
  if (a.cabezon) cabeza.scale.setScalar(a.cabezon);
  const malla = mallaHuesos(G.cuerpo, matFig(color, true), cuerpo, huesos, inversasPersona(!!(o && o.agarra)), 1.05, [0, -0.1, 0]);
  const p = { cuerpo, malla, cabeza, cadera, pecho, pI, pD, bI, bD, mat: m, a };
  // cambia de persona sin deshacer la figura (al pasar a otra escena con la misma figura)
  p.viste = b2 => { const g = geosPersona(b2, casco, ropa, guantes, o); malla.geometry = g.cuerpo; cabeza.geometry = g.cabeza; if (casco !== 'moto') cabeza.material = matFig(0xffffff, false, b2); cabeza.scale.setScalar(b2.cabezon || 1); p.a = b2; };
  return p;
}
const _t1 = V3(0, 0, 0), _tq = new THREE.Quaternion(), _te = new THREE.Euler(), CINT = V3(0, HOM.cintura, 0);
// Coloca la cadera y el pecho (giros [x, y, z] en el cuerpo) y lleva con ellos hombros, caderas y cuello. alza: lo que suben los hombros al respirar.
export function tronco(p, cx, cy, cz, px, py, pz, alza = 0) {
  p.cadera.quaternion.setFromEuler(_te.set(cx, cy, cz)); for (const [l, s] of [[p.pI, -1], [p.pD, 1]]) l.muslo.position.set(0, 0, s * HOM.zCad).applyQuaternion(p.cadera.quaternion);
  const q = p.pecho.quaternion.setFromEuler(_te.set(px, py, pz)); p.pecho.position.copy(CINT).sub(_t1.copy(CINT).applyQuaternion(q));
  for (const [l, s] of [[p.bI, -1], [p.bD, 1]]) l.brazo.position.set(0, HOM.hombroY + alza, s * HOM.hombroZ).applyQuaternion(q).add(p.pecho.position);
  p.cabeza.position.set(0, HOM.cuelloY + alza * 0.5, 0).applyQuaternion(q).add(p.pecho.position);
}
// Deja la planta del pie con la inclinación «ang» (0 = plana, negativo = de puntillas) en las coordenadas de quien lleva el cuerpo
export const _q1 = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), EJE_Z = V3(0, 0, 1);
export function planta(p, pr, ang = 0, abre = 0) { _q1.copy(p.cuerpo.quaternion).multiply(pr.muslo.quaternion).multiply(pr.pant.quaternion).invert(); pr.pie.quaternion.copy(_q1).multiply(_q2.setFromAxisAngle(EJE_Z, ang)); if (abre) pr.pie.quaternion.multiply(_q2.setFromAxisAngle(EJE_Y, abre)); }
// Dobla una extremidad de dos tramos (arriba, con el origen en la articulación, y abajo, hija suya) para que la punta llegue a
// "meta". Todo en las coordenadas del padre de "arriba". codo: hacia dónde saca el codo o la rodilla.
export function alcanza(arriba, abajo, la, lb, meta, codo) {
  const o = arriba.position, n = _f1.subVectors(meta, o);
  const d = clamp(n.length(), Math.abs(la - lb) + 1e-3, (la + lb) * 0.999); n.normalize();
  const cosA = clamp((la * la + d * d - lb * lb) / (2 * la * d), -1, 1), sinA = Math.sqrt(1 - cosA * cosA);
  const m = _f2.copy(codo).addScaledVector(n, -codo.dot(n));
  if (m.lengthSq() < 1e-8) m.set(1, 0, 0).addScaledVector(n, -n.x);
  m.normalize();
  const u = _f3.copy(n).multiplyScalar(cosA).addScaledVector(m, sinA);      // hacia dónde va el tramo de arriba
  arriba.quaternion.setFromUnitVectors(ABAJO, u);
  const l = _f4.copy(n).multiplyScalar(d).addScaledVector(u, -la).normalize();      // del codo a la punta
  abajo.quaternion.setFromUnitVectors(ABAJO, l.applyQuaternion(_fq.copy(arriba.quaternion).invert()));
}
// Un punto (o una dirección) del vehículo, en las coordenadas del cuerpo de la persona
export const alCuerpo = (cuerpo, v, esDir) => { if (!esDir) v.sub(cuerpo.position); return v.applyQuaternion(_fq.copy(cuerpo.quaternion).invert()); };
// Pierna en el plano de la marcha (pedalear): la cadera en (hx, hy), el tobillo en (tx, ty); giroPadre: lo que va echado el cuerpo
export function piernaPlana(pr, hx, hy, tx, ty, giroPadre) {
  const la = HOM.musl, lb = HOM.pant, dx = tx - hx, dy = ty - hy, d = clamp(Math.hypot(dx, dy), 0.05, (la + lb) * 0.999);
  const psi = Math.atan2(dy, dx), am = psi + Math.acos(clamp((la * la + d * d - lb * lb) / (2 * la * d), -1, 1));      // rumbo del muslo: la rodilla, por delante
  const ap = Math.atan2(d * Math.sin(psi) - la * Math.sin(am), d * Math.cos(psi) - la * Math.cos(am));
  pr.muslo.rotation.z = am + Math.PI / 2 - giroPadre;
  pr.pant.rotation.z = ap - am;
}
// Brazos y piernas quietos donde se diga: metas y codos en coordenadas del vehículo → { [-1]: [x, y, z], 1: [...] } o una función de lado
export function posa(p, cual, meta, codo, pie = 0) {
  const H = HOM, la = cual === 'brazo' ? H.brazo : H.musl, lb = cual === 'brazo' ? H.ante : H.pant;
  for (const s of [-1, 1]) {
    const e = cual === 'brazo' ? (s < 0 ? p.bI : p.bD) : (s < 0 ? p.pI : p.pD), arriba = cual === 'brazo' ? e.brazo : e.muslo, abajo = cual === 'brazo' ? e.ante : e.pant;
    const mt = meta(s), cd = codo(s);
    alcanza(arriba, abajo, la, lb, alCuerpo(p.cuerpo, _f5.set(mt[0], mt[1], mt[2])), alCuerpo(p.cuerpo, V3(cd[0], cd[1], cd[2]), true));
    if (cual !== 'brazo') planta(p, e, pie, -s * 0.1);
  }
}
// Lo que lleva en la mano derecha quien va a pie: 'baston' (blanco, barre el suelo de lado a lado, al ritmo del paso) o 'movil' (lo mira, con los cascos puestos).
// Devuelve la función que recoloca el brazo y la cosa en cada postura.
export function llevaEnLaMano(que, p, grupo, e) {
  const M = (c, r, em) => new THREE.MeshStandardMaterial({ color: c, roughness: r, ...(em ? { emissive: em, emissiveIntensity: 0.9 } : {}) }), pon = (geo, m, padre) => { const o = new THREE.Mesh(geo, m); o.castShadow = true; o.userData.sinAbollar = true; padre.add(o); return o; }, G = new THREE.Group(); G.name = que; grupo.add(G);
  const brazo = (x, y, z, codo) => alcanza(p.bD.brazo, p.bD.ante, HOM.brazo, HOM.ante, alCuerpo(p.cuerpo, _f5.set(x * e, y * e, z * e)).divideScalar(e), alCuerpo(p.cuerpo, codo, true));
  if (que === 'baston') {
    const L = 1.22, bl = M(0xf6f6f2, 0.35), ne = M(0x17181a, 0.8), palo = pon(new THREE.CylinderGeometry(0.0075, 0.0085, L - 0.2, 10), bl, G), puno = pon(new THREE.CylinderGeometry(0.0145, 0.0125, 0.24, 12), ne, G), bola = pon(new THREE.SphereGeometry(0.02, 14, 10), bl, G); palo.position.y = -L / 2 - 0.05; puno.position.y = -0.03; bola.position.y = -L + 0.01;
    const a = V3(0, 0, 0), d = V3(0, 0, 0);
    return f => { const y = 0.98, z = 0.13, dz = 0.36 * Math.sin(f); brazo(0.3, y, z, V3(-0.7, -0.7, 0.35)); a.set(0.34 * e, y * e, z * e); d.set(Math.sqrt(Math.max(0.01, L * L - (a.y - 0.03) ** 2 - dz * dz)), 0.03 - a.y, dz); G.position.copy(a); G.quaternion.setFromUnitVectors(ABAJO, d.normalize()); };
  }
  const tel = pon(new THREE.BoxGeometry(0.009, 0.15, 0.074), M(0x15171b, 0.35), G), pan = pon(new THREE.PlaneGeometry(0.066, 0.138), M(0xbfd6ff, 0.4, 0x9fc0ff), tel); pan.position.x = -0.0052; pan.rotation.y = -Math.PI / 2; pan.castShadow = false;
  const neg = M(0x1c1d21, 0.6), aro = pon(new THREE.TorusGeometry(0.108, 0.0085, 8, 30, Math.PI), neg, p.cabeza); aro.rotation.y = Math.PI / 2; aro.position.set(-0.012, 0.135, 0); for (const s of [-1, 1]) { const c = pon(new THREE.CylinderGeometry(0.036, 0.034, 0.03, 20), neg, p.cabeza); c.rotation.x = Math.PI / 2; c.position.set(-0.012, 0.125, s * 0.1); }
  return () => { brazo(0.27, 1.16, 0.09, V3(-0.25, -1, 0.3)); G.position.set(0.32 * e, 1.24 * e, 0.075 * e); G.rotation.z = -0.55; p.cabeza.rotation.z -= 0.42; };
}
// Lleva las manos a los puños del manillar. punho: [x, y, z a un lado], el centro de la empuñadura con la dirección recta; codo: hacia dónde lo saca; cae: lo
// que baja la mano respecto a la horizontal (rad). El hueco del puño cerrado queda en el eje de la empuñadura, con los nudillos delante y el pulgar por dentro;
// la muñeca sale de ahí, y el giro se reparte entre la muñeca y el antebrazo.
export const _m1 = new THREE.Matrix4(), _qm = new THREE.Quaternion(), _qa = new THREE.Quaternion(), _hx = V3(0, 0, 0), _hy = V3(0, 0, 0), _hz = V3(0, 0, 0), HUECO = [0.004, -0.074, 0.026];
export function hazBrazos(p, ejeM, punho, codo, cae = 0.35, abre = 0.12) {
  const inv = ejeM.clone().invert(), loc = [-1, 1].map(s => V3(punho[0], punho[1], s * punho[2]).applyMatrix4(inv));
  let ult = 9;
  return (dir, ya) => {
    if (!ya && Math.abs(dir - ult) < 0.004) return;
    ult = dir;
    [-1, 1].forEach((s, i) => {
      const e = s < 0 ? p.bI : p.bD;
      _hx.set(-Math.sin(abre), 0, -s * Math.cos(abre)).applyAxisAngle(EJE_Y, dir);      // de los nudillos del meñique al índice: hacia el centro del manillar
      _hy.set(-Math.cos(cae), Math.sin(cae), 0).applyAxisAngle(EJE_Y, dir); _hy.addScaledVector(_hx, -_hy.dot(_hx)).normalize(); _hz.crossVectors(_hx, _hy);
      _qm.setFromRotationMatrix(_m1.makeBasis(_hx, _hy, _hz));      // la mano, en coordenadas del vehículo
      const w = _f5.set(HUECO[0], HUECO[1], -s * HUECO[2]).applyQuaternion(_qm).negate().add(V3(0, 0, 0).copy(loc[i]).applyAxisAngle(EJE_Y, dir).applyMatrix4(ejeM));
      alcanza(e.brazo, e.ante, HOM.brazo, HOM.ante, alCuerpo(p.cuerpo, w), alCuerpo(p.cuerpo, V3(codo[0], codo[1], s * codo[2]), true));
      _qa.copy(p.cuerpo.quaternion).multiply(e.brazo.quaternion).multiply(e.ante.quaternion).invert().multiply(_qm);      // de la mano respecto al antebrazo
      let g = 2 * Math.atan2(_qa.y, _qa.w); if (g > Math.PI) g -= TAU; else if (g < -Math.PI) g += TAU; g *= 0.55;
      e.ante.quaternion.multiply(_q2.setFromAxisAngle(EJE_Y, g)); e.mano.quaternion.setFromAxisAngle(EJE_Y, -g).multiply(_qa);
    });
  };
}

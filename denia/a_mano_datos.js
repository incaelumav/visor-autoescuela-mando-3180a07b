// a_mano_datos.js — los sitios de Dénia hechos a mano (Patricio Ferrándiz, les Marines y plaça Jaume I): lo que se dibujó para los cruces LR-01 a LR-03, llevado a su sitio de la ciudad.
// Cada sitio va en los ejes de su cruce (metros): o = punto del mundo donde cae su origen, g = giro en grados. Casado con los contornos del Catastro (error medio 0,2 m).
import { DETALLES } from '../detalle_denia.js?v=5b26c4c451';
import { ENTORNOS } from '../entorno_denia.js?v=5b26c4c451';
import { CASAS_DENIA } from '../lugar_denia.js?v=5b26c4c451';
import { CASAS } from '../lugar_casas.js?v=5b26c4c451';
import { MAR, JAU } from './a_mano_costa.js?v=5b26c4c451';
import { corrige } from './detalle_amano.js?v=5b26c4c451';
const X = (n, f) => Array.from({ length: n }, (_, i) => f(i));
// ---------- Patricio Ferrándiz con Pintor Llorens ----------
const PIEDRA = 0xeceae4, NEGRO = 0x15171a, TURQ = '#1c7f82', CRIS = 0x11181d, AZ = 0x2b83c4;
const banda = (s0, s1, z, t, n = 1) => X(n, i => ['rotulo', s0 + (s1 - s0) * i / n, s0 + (s1 - s0) * (i + 1) / n, z, 0.84, t, TURQ, '#ffffff', 0.2]);
// bajos de una acera larga: persianas, portales y ventanas con reja, uno cada 4,2 m
const bajos = (s0, s1, sem = 3) => { const o = [], C = [0x8b857c, 0xa9a499, 0x6d7a72, 0x7d6450, 0x93989a]; for (let s = s0, i = sem; s + 3.6 < s1; s += 4.2, i++) { const k = (i * 7) % 5; if (k === 1) o.push(['puerta', s + 1.2, 1.15, 2.4, 0x3a2f28], ['sale', s + 0.8, s + 2.8, 2.75, 0.12, 0.5, 0xd8d2c6]); else if (k === 3) o.push(['vent', s + 0.7, 1.5, 1.05, 1.3, 0xe6e2d8, 0x3b3e40], ['aire', s + 2.5, 2.7]); else o.push(['persiana', s + 0.45, 2.7, 2.6, C[i % 5]], ['sale', s + 0.3, s + 3.3, 2.72, 0.5, 0.06, C[(i + 2) % 5]]); } return o; };
const MUROS_F = [
  // banco: mármol claro, zócalo negro, cristales oscuros y rótulo turquesa corrido que da la vuelta a la esquina
  { a: [-83.3, 6], b: [-14, 5.5], z: 0, of: 0, f: [...bajos(0.6, 44.6), ['pano', 45.3, 69.3, 0.5, 2.45, PIEDRA], ['sale', 45.3, 69.33, -0.4, 0.95, 0.06, NEGRO], ...[46.1, 51, 55.9, 60.8].flatMap((s, i) => [['cristal', s, s + 4.2, 0.55, 2.3, CRIS, 3, 0x23272a]]), ['cristal', 66.6, 67.7, 0.55, 2.35, 0x2b5b5d, 1, 0x1c7f82], ['pinta', 68.0, 68.95, 2.2, 0.42, 'CARRER DE|PATRICIO FERRÁNDIZ', '#efe6cd', '#2c4f7c'], ...banda(45.3, 69.45, 2.95, 'BANCO', 4), ['bajante', 66, 3, 0x6c7074, 0.04]] },
  { a: [-14, 5.5], b: [-13.9, 8.3], z: 0, of: 0, f: [['pano', 0, 2.8, 0.5, 2.45, PIEDRA], ['sale', -0.03, 2.8, -0.4, 0.95, 0.06, NEGRO], ['cristal', 1.1, 2.1, 0.55, 2.35, 0x24494b, 1, 0x1c7f82], ...banda(-0.2, 2.8, 2.95, 'BANCO')] },
  { a: [-13.9, 8.3], b: [-14.3, 9.4], z: 0, f: [['pano', 0, 1.17, 0.4, 2.55, PIEDRA], ...banda(0, 1.2, 2.95, '')] },
  { a: [-14.3, 9.4], b: [-15.6, 11.6], z: 0.45, of: 0, f: [['cristal', 0.05, 2.5, 0, 2.5, 0x1a2a30, 2, 0x9aa3a6], ['sale', 1.18, 1.24, 0.9, 0.5, 0.14, 0xc9ced1], ['sale', 1.34, 1.4, 0.9, 0.5, 0.14, 0xc9ced1], ...banda(0, 2.55, 2.5, 'BANCO')] },
  { a: [-15.6, 11.6], b: [-16.6, 12.6], z: 0, f: [['pano', 0, 1.4, 0.4, 2.55, PIEDRA], ...banda(0, 1.42, 2.95, '')] },
  { a: [-16.6, 12.6], b: [-22, 15.6], z: 0, of: 0, f: [['pano', 0, 6.2, 0.5, 2.45, PIEDRA], ['sale', 0, 6.2, -0.4, 0.95, 0.06, NEGRO], ['cristal', 0.9, 5.3, 0.55, 2.3, CRIS, 3, 0x23272a], ...banda(0, 6.2, 2.95, 'BANCO')] },
  { a: [-30.8, 19.4], b: [-42.8, 23.6], z: 0, f: bajos(0.3, 12.6, 4) }, { a: [-42.8, 23.6], b: [-59.9, 27.3], z: 0, f: bajos(0.6, 17.3, 2) }, { a: [-59.9, 27.3], b: [-83.2, 31.2], z: 0, f: bajos(0.4, 23.4, 6) },
  // tienda de pesca: paños azules, vitrinas y rótulo blanco de letra azul en la cara de la rampa, el chaflán y Ferrándiz; toldos verdes
  { a: [12.3, 20.7], b: [11.3, 9.3], z: 0, of: 1, f: [['pano', 0.2, 11.44, -0.3, 3.2, AZ], ['sale', 0.2, 11.44, -0.3, 0.75, 0.05, 0xb9b4aa], ...[1.2, 4.7, 8.2].map(s => ['cristal', s, s + 2.7, 0.6, 1.95, 0x1c2b33, 2, 0xe6e9ea]), ['rotulo', 0.6, 11.4, 2.72, 0.72, 'ARTÍCULOS DE PESCA', '#f3f5f7', '#27518f', 0.14], ['toldo', 7.2, 11, 9.35, 0.9, 0x2f7a57]] },
  { a: [11.3, 9.3], b: [15.4, 5.6], z: 0, of: 1, f: [['pano', 0, 3.55, -0.3, 3.2, AZ], ['pano', 3.55, 5.52, -0.3, 3.2, 0xe6dcc4], ['cristal', 0.3, 2.1, 0.02, 2.5, 0x1c2b33, 2, 0xe6e9ea], ['sale', 1.16, 1.2, 0.95, 0.4, 0.13, 0xc9ced1], ['cristal', 2.35, 3.35, 0.6, 1.92, 0x1c2b33, 1, 0xe6e9ea], ['puerta', 3.95, 1.05, 2.45, 0x2c2a28, 0xcfc4ac], ['sale', 3.75, 5.2, 2.6, 0.1, 0.35, 0xd8ccb2], ['rotulo', 0, 5.52, 2.78, 0.95, 'ARTÍCULOS DE PESCA', '#f3f5f7', '#27518f', 0.3], ...[1, 2, 3].map(p => ['toldo', 0.4, 5.1, 3.9 + 3 * p + 2.45, 1.25, 0x2f7a57])] },
  { a: [15.4, 5.6], b: [26.2, 5.5], z: 0, marca: 1, f: [['rotulo', 0, 6.4, 2.78, 0.8, 'ARTÍCULOS DE PESCA', '#f3f5f7', '#27518f', 0.24], ...[[0.6, 4.4, 2], [0.4, 4.8, 3], [6, 9.6, 1], [6.2, 9.4, 3]].map(([a, b, p]) => ['toldo', a, b, 3.9 + 3 * p + 2.45, 1.1, 0x2f7a57])] },
  // edificio rosa del museo (la antigua estación): cara a la plaza, con zócalo y arcos crema de cristal verdoso, ventanas arriba y cornisa
  { a: [-32.6, 46], b: [13, 42.2], z: 0, f: [['pano', 0, 45.7, 0, 3.55, 0xe3cfa6], ['sale', 0, 45.7, -0.4, 0.95, 0.09, 0xb9a27c], ['sale', 0, 45.7, 3.55, 0.22, 0.16, 0xeadcbc], ['sale', 0, 45.7, 6.35, 0.28, 0.24, 0xeadcbc], ...X(12, i => ['arco', 1.3 + i * 3.72, 1.5, i % 3 === 1 ? 0 : 0.75, i % 3 === 1 ? 3 : 2.25, 0xf0e4c6, i % 3 === 1 ? 0x35534c : 0x4c6a63]), ...X(12, i => ['vent', 1.35 + i * 3.72, 1.4, 4.35, 1.45, 0xf0e4c6, 0, 2, 0x40565a]), ...X(13, i => ['sale', 0.1 + i * 3.72, 0.62 + i * 3.72, 0, 6.35, 0.08, 0xdba489])] },
  // hotel: paño liso con ventanales oscuros a pie de calle y puerta en la cara de Ferrándiz
  { a: [9.4, -8.8], b: [8.3, -22.4], z: 0, hotel: 1, of: 3, f: [['cristal', 1.6, 4.8, 0.75, 1.9, 0x171c20, 2, 0x3b302a], ['cristal', 6.4, 9.8, 0.75, 1.9, 0x171c20, 2, 0x3b302a], ['cristal', 11, 13.2, 0.75, 1.9, 0x171c20, 1, 0x3b302a], ['sale', 0, 13.6, -0.4, 0.75, 0.05, 0xb7aaa0]] },
  { a: [8.3, -22.4], b: [7.7, -29.3], z: 0, f: [['vent', 0.8, 1.5, 0.9, 1.6, 0xefe4d0, 0x4a3a30], ['vent', 3.6, 1.5, 0.9, 1.6, 0xefe4d0, 0x4a3a30], ['sale', 0, 6.9, -0.4, 0.75, 0.05, 0xb7aaa0]] },
  { a: [16, -19.1], b: [11.2, -8.7], z: 0, of: 3, f: [['cristal', 0.8, 3.6, 0.75, 1.9, 0x171c20, 2, 0x3b302a], ['puerta', 4.6, 1.8, 2.45, 0x5a3d2c], ['cristal', 7.4, 10.4, 0.75, 1.9, 0x171c20, 2, 0x3b302a], ['toldo', 4, 7, 3.15, 1.2, 0xe9dfca], ['sale', 0, 4.5, -0.4, 0.75, 0.05, 0xb7aaa0], ['sale', 6.5, 11.4, -0.4, 0.75, 0.05, 0xb7aaa0]] },
  // centro social: paño crema liso, zócalo de piedra y ventanas altas
  { a: [55.6, 21.5], b: [50.8, 22.3], z: 0, marca: 1, f: [] },
];
const FERR = { id: 'ferrandiz', o: [458.44, 15.82], g: 35, lugar: 'denia_patricio', casas: [...CASAS_DENIA, ...ENTORNOS.denia_patricio.casas, ['llorens1', 0, [[-19.9, -105.9], [-18.6, -91.9], [-27.5, -91.5], [-28.8, -105.9]]], ['llorens2', 0, [[-28.8, -105.9], [-30, -119.3], [-21.2, -119.4], [-19.9, -105.9]]]], muros: MUROS_F, oficios: { 2: 2, 7: 2, 9: 3, 11: 3, 12: 3 }, fuera: { 0: 0.17, 1: 0.17, 3: 0.32, 4: 0.17, 5: 0.3, 8: 0.15, 10: 0.3 }, caja: [-125, -105, 128, 98],
  // lo genérico que sobra: [x, y, radio, tipos]
  quitaCalle: [[-6, 28, 9, /columpio|tobogan|balancin/], [-3.3, 17.5, 1.5, /alc/], [-3.9, 6.8, 1, /maceta/], [0.1, 4.6, 1, /maceta/], [-11.3, 21, 1, /maceta/], [-12.7, 2.9, 1, /^v/], [-12.9, -3, 1, /^v/], [9.4, 13.5, 2, /mesa/], [2, 58.5, 14, /k:alc/], [11.7, -61.2, 3, /banco/], [16.2, -68.7, 2, /cont/]],
  quitaVida: [[6, -13.8, 4, /soterrado/], [-6.1, 14.7, 2, /banco/], [9.4, 13.6, 3, /mesa|gente/], [-11.3, 21, 1, /maceta/], [-14.9, 15, 2, /gente/], [11.7, -61.2, 3, /banco/]],
  quitaArbol: [[-3.2, 17.5, 1.5], [2, 54.8, 6], [12, 54.5, 5], [2, 63, 5], [-3.6, 55.4, 2]],
  // árboles propios: [x, y, radio, especie]: 1 palmera alta, 4 palmera canaria, 6 naranjo
  arboles: [[-5.8, 22.3, 2, 1], [-9, 17.7, 1.05, 6], [-7.1, 18.1, 0.95, 6], ...[-18.6, -31, -42, -53, -64, -75].map(x => [x, 4.75, 1.15, 6]), [11, -64, 2, 1], [18.8, -63.8, 2, 1], [25.9, -63.4, 2, 1], [31.8, -63.9, 2, 1]],
  calle: [['seto', [0, 18.2], [1.8, 18.5], 0.5, 0.95], ['parada', 75.7, -5.6, 90], ...X(9, i => ['seto', [6.75 - i * 0.05, -12.8 - i * 2.75], [6.75 - i * 0.05, -11.6 - i * 2.75], 0.5, 0.8]), ...[-18.6, -31, -42, -53, -64, -75].map(x => ['alc', x, 4.75, 0.7]),
    ['persona', -0.4, 24.7, 160, 18, 0.72], ['persona', -9.9, 26.4, 60, 16, 1], ['persona', -8.4, 25.9, 80, 23, 0.68], ['persona', -5.4, 28.9, -60, 18, 1], ['persona', -2.4, 30.3, 200, 23, 0.7]],
  // aparcados: los de la calle, la batería y el aparcamiento de la estación están siempre; junto al banco, motos en vez de coches
  plazas: { llena: [[-95, -5, -10, 5], [-12, -48, 3, -10], [24, -62, 110, -3]], quita: [[-31, -0.5, -13, 5], [86.5, -14, 100.5, -8]], pon: [/* las 8 que antes eran scooters dibujadas */ [-17.4, 2.8, 258, 2], [-19.9, 2.72, 265, 2], [-21.2, 2.85, 83, 2], [-23.7, 2.75, 261, 2], [-24.9, 2.8, 266, 2], [-27.3, 2.8, 80, 2], [97.6, -10.6, 72, 2], [96.3, -10.5, 66, 2], ...[-17.4, -18.7, -19.9, -21.2, -22.3, -23.7, -24.9, -26.2, -27.3].flatMap((x, i) => (i % 3 === 1 ? [[x, 2.75, 262 + (i * 7) % 9 - 4, 2, 7, [0, 0x23262a, 0, 0, 0x8e1f22, 0, 0, 0x2f4f7a][i]]] : [])),
    ...[[98.8, -10.6, 70, 0x20232e], [95, -10.4, 70, 0x8e1f22], [91.4, -10.6, 100, 0x20232e], [90.3, -10.8, 96, 0x4a4e52], [88.2, -11, 84, 0xe4e4e0], [0.4, -81.2, 20, 0xe9e8e6]].map(([x, y, h, c]) => [x, y, h, 2, 7, c])] },
  // traje de cada finca: tono, balcón (0-3 como en ciudad.js), tb antepecho (1 reja, 2 peto, 3 vidrio)
  traje: {
    '9331112.1': { tono: [0.98, 0.74, 0.44], bal: 1, tb: 2 }, '9331111.1': { tono: [0.82, 0.36, 0.17], bal: 1, tb: 2, pb: 1 }, '9331110.1': { tono: [0.9, 0.62, 0.34], bal: 1, tb: 2 }, '9331113.1': { tono: [0.96, 0.8, 0.55], bal: 1, tb: 1 },
    '9332002.1': { tono: [0.93, 0.87, 0.8], bal: 0 }, '9433411.1': { muro: 'ladrillo', bal: 3, tb: 1, toldoV: true }, '9433410.1': { tono: [0.95, 0.88, 0.74], bal: 3, tb: 1, toldoV: true }, '9433409.1': { tono: [0.95, 0.88, 0.74], bal: 3, tb: 1, toldoV: true },
    '9433401.1': { tono: [1.0, 0.95, 0.8], bal: 0, liso: 1, pretil: 0.05 }, '9433401.2': { tono: [1.0, 0.95, 0.8], bal: 0, liso: 1 },
    ...Object.fromEntries(['9432001.1', '9432001.3', '9432001.4', '9432001.5'].map(k => [k, { tono: [0.8, 0.73, 0.71], bal: k === '9432001.3' ? 1 : 0, tb: 1, pbx: 6 }])),
    '9332005.1': { tono: [0.9, 0.58, 0.46], bal: 0, liso: 1 },
    'llorens1': { tono: [1.0, 0.9, 0.68], bal: 0, ciego: [-23.05, -91.7] }, 'llorens2': { tono: [1.0, 0.9, 0.68], bal: 0 },      // primer bloque de Pintor Llorens: amarillo claro, con la medianera del cartel
  },
};
export const SITIOS = [FERR, MAR, JAU];
for (const S of SITIOS) {
  const N = ENTORNOS[S.lugar], G = S.g * Math.PI / 180, c = Math.cos(G), s = Math.sin(G); S.G = G; S.c = c; S.s = s; S.N = N; S.D ||= DETALLES[S.lugar]; S.D = { ...S.D, cosas: corrige(S.id, S.D.cosas, 1) }; if (S.cosas) S.cosas = corrige(S.id, S.cosas); if (S.calle) S.calle = corrige(S.id, S.calle); S.r2 = Math.max(...[[0, 1], [2, 1], [0, 3], [2, 3]].map(([i, j]) => Math.hypot(S.caja[i], S.caja[j])));
  for (const k in N.traje) S.traje[k] ||= (t => ({ tono: t.estilo ? undefined : t.tono, muro: t.estilo === 'ladrillo' ? 'ladrillo' : undefined, bal: t.balcon, tb: t.reja === 'reja' ? 1 : 2 }))(N.traje[k]);
}
export const aMundo = (S, x, y) => [S.o[0] + x * S.c - y * S.s, S.o[1] + x * S.s + y * S.c], aLocal = (S, X, Y) => { const x = X - S.o[0], y = Y - S.o[1]; return [x * S.c + y * S.s, -x * S.s + y * S.c]; };
export const sitioDe = (X, Y) => { for (const S of SITIOS) { const p = aLocal(S, X, Y), b = S.caja; if (p[0] > b[0] && p[0] < b[2] && p[1] > b[1] && p[1] < b[3]) return [S, ...p]; } return null; };
// el edificio de Pintor Llorens con Saladar lleva ahora sus fajas blancas en los ejes de ventana, como en la foto: sobran las cuatro pilastras grises puestas a ojo entre ellas
const sinPilastras = m => { if (m.a[0] === 6.2 && m.a[1] === -50.7) m.f = m.f.filter(q => q[6] !== 0xb4b2ae); return m; };
export const TODOS_MUROS = S => [...S.muros, ...(S.D?.muros || []).map(sinPilastras)];

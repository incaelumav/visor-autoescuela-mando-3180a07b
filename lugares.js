// lugares.js — «Lugares reales»: cruces de verdad con los contornos y las plantas de sus edificios y con lo que se ve en la calle. Los locales, sin marcas.
// Datos: edificios, Dirección General del Catastro (transformados, en lugar_*.js); calles y sentidos, © colaboradores de OpenStreetMap; foto aérea, PNOA (IGN, CC BY 4.0 scne.es).
// Colores, bajos y señales: a mano, según la ficha de cada lugar (Autoescuela\Lugares reales). Nada de relleno: lo que no consta, no se pone. PENDIENTE DE CONFIRMAR EN LA CALLE.
import { CASAS_DENIA } from './lugar_denia.js?v=ad0ccd16cc';
import { CASAS } from './lugar_casas.js?v=ad0ccd16cc';
import { PLANTAS } from './lugar_plantas.js?v=ad0ccd16cc';
import { montaPlanta } from './planta.js?v=ad0ccd16cc';
import { aparcados } from './aparcados.js?v=ad0ccd16cc';
import { montaDetalle } from './detalle.js?v=ad0ccd16cc';
import { DETALLES } from './detalle_denia.js?v=ad0ccd16cc';
import { ENTORNOS as ENTORNOS_D } from './entorno_denia.js?v=ad0ccd16cc';
import { GANDIA } from './lugar_gandia.js?v=ad0ccd16cc';
import { LUGAR as MANZANA } from './lugar_manzana.js?v=ad0ccd16cc';
import { DETALLES_GANDIA } from './detalle_gandia.js?v=ad0ccd16cc';
import { juntaPlanta, juntaArboles, juntaEntorno, juntaDetalle, TRAJE_PARIS } from './plaza_paris_datos.js?v=ad0ccd16cc';
import { cosasParis } from './plaza_paris_cosas.js?v=ad0ccd16cc';
// Plaza París entera (plaça de Jaume I). Con ?sinparis en la dirección vuelve la plaza de antes, con solo el lado del Saladar.
const PARIS = !(typeof location !== 'undefined' && /[?&]sinparis\b/.test(location.search));
const ENTORNOS = { ...ENTORNOS_D, ...Object.fromEntries(Object.entries(GANDIA).map(([k, q]) => [k, q.entorno])), manzana: MANZANA.entorno };
if (PARIS) ENTORNOS.denia_jaume = juntaEntorno(ENTORNOS.denia_jaume);
const LISO = ['muroPB'], TIENDA = ['oficina'], PEATONAL = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
// Traje de cada finca: el que no está en la lista va de color neutro y con los bajos lisos
const DENIA = {
  '9331112.1': { tonoPB: [0.96, 0.94, 0.9], tono: [0.98, 0.74, 0.44], balcon: 1, reja: 'liso', pb: ['muroPB', 'muroPB', 'portal0', 'muroPB'], rotulos: [{ a: [-23.5, -6.4], b: [-12.6, -6.4], texto: 'AUTOESCUELA', alto: '#d3202e', fondo: '#1f2f86' }, { a: [-12.6, -6.4], b: [-13.2, -15], texto: 'AUTOESCUELA', alto: '#d3202e', fondo: '#1f2f86' }] },
  '9331111.1': { tono: [0.82, 0.36, 0.17], balcon: 1, reja: 'liso', pb: ['muroPB', 'portal1', 'muroPB'] },
  '9331110.1': { tono: [0.9, 0.62, 0.34], balcon: 1, reja: 'liso', pb: ['muroPB', 'portal0', 'muroPB'] },
  '9331113.1': { tono: [0.96, 0.8, 0.55], balcon: 1, reja: 'reja', pb: ['muroPB', 'portal0', 'muroPB'] },
  '9332002.1': { tono: [0.9, 0.8, 0.72], balcon: 0, pb: TIENDA, franjas: '#b9684e', rotulos: [{ a: [-14.6, 7.4], b: [-40, 7.45], texto: 'BANCO', fondo: '#1c7f82' }, { a: [-14.4, 8.6], b: [-14.6, 7.4], texto: '', fondo: '#1c7f82' }, { a: [-15.4, 11], b: [-14.4, 8.6], texto: 'BANCO', fondo: '#1c7f82' }] },
  '9433411.1': { estilo: 'ladrillo', tono: [1, 0.9, 0.8], balcon: 3, reja: 'reja', pb: TIENDA, rotulos: [{ a: [11.2, 9.3], b: [15.4, 5.6], texto: 'ARTÍCULOS DE PESCA', fondo: '#f3f5f7', letra: '#27518f' }, { a: [15.4, 5.6], b: [26.2, 5.5], texto: 'ARTÍCULOS DE PESCA', fondo: '#f3f5f7', letra: '#27518f' }, { a: [12.3, 20.6], b: [11.2, 9.3], texto: '', fondo: '#f3f5f7', letra: '#27518f' }] },
  '9433410.1': { tono: [0.95, 0.88, 0.74], balcon: 3, reja: 'reja', pb: TIENDA }, '9433409.1': { tono: [0.95, 0.88, 0.74], balcon: 3, reja: 'reja', pb: ['muroPB', 'persiana'] },
  '9433401.1': { tono: [0.97, 0.85, 0.52], balcon: 0, pb: LISO, cristal: [[[11.2, 38.1], [10.4, 31.2]], [[10.4, 31.2], [5.3, 28.2]], [[5.3, 28.2], [9.7, 24.5]], [[9.7, 24.5], [9.2, 21]]] },
  '9432001.1': { tono: [0.92, 0.85, 0.81], balcon: 0, pb: LISO }, '9432001.3': { tono: [0.92, 0.85, 0.81], balcon: 0, pb: LISO, bandera: { x: 9.7, y: -8.0, texto: 'HOTEL', fondo: '#3f86c9' } },
  '9432001.4': { tono: [0.92, 0.85, 0.81], balcon: 0, pb: LISO }, '9432001.5': { tono: [0.92, 0.86, 0.82], balcon: 0, pb: LISO },
};
// Plaça Jaume I: el bloque de terrazas naranja y amarillo, con los locales a pie de calle; los demás, neutros
const NARANJA = { tono: [0.98, 0.72, 0.36], balcon: 1, reja: 'liso', pb: TIENDA };
const JAUME = { '8826201.3': { plantas: 5, tono: [0.96, 0.95, 0.93], pb: LISO, balcon: 0, lamas: '#5d6064' }, '8828601.8': NARANJA, '8828601.23': NARANJA, '8828601.9': NARANJA, '8828601.21': NARANJA, '8828601.13': { tono: [0.95, 0.88, 0.76], pb: TIENDA } };
const BLANCA = { tono: [0.99, 0.98, 0.95], pb: LISO }, MARINES = { '8541302.1': BLANCA, '8541303.1': BLANCA, '8541303.2': BLANCA, '8541303.3': BLANCA, '8541303.4': BLANCA };
export const LUGARES = {
  manzana: MANZANA,      // «La manzana»: barrio inventado para el mundo abierto (no es un sitio real)
  ...GANDIA,      // Gandia: Grau, Policía Nacional y N-332 (scripts\\gandia)
  // Dénia: carretera de les Marines (CV-730) con la calle que sube desde la partida Marines. Acceso en T con isleta.
  denia_marines: { plaza: 15, chaflan: 3, casas: CASAS.denia_marines, traje: MARINES, planta: PLANTAS.denia_marines, arboles: [[-20, 30, 0.8], [-32, 34, 0.9], [-44, 38, 0.8], [38, 30, 0.7], [52, 20, 0.8], [30, -30, 0.7], [46, -22, 0.8], [58, -36, 0.9], [14, -44, 0.7]], coches: [] },
  // Dénia: plaça Jaume I con la avenida Juan Chabás y el paseo del Saladar
  denia_jaume: { plaza: 15, chaflan: 3, casas: CASAS.denia_jaume, traje: JAUME, planta: PLANTAS.denia_jaume, coches: [],
    arboles: [[-3, -8, 1.15], [3.4, -12, 1.2], [9.6, -13.6, 1.1], [-3.6, -14, 1.05], [13.6, -16.6, 1.05], [-4.4, 14.6, 1], [-23, 2.6, 1.15], [-28.4, 7, 1.05], [-47, 13, 0.95], [-46, -17, 1.05], [-38, -21, 1], [-52, -20, 0.95], [-30, 37, 0], [27.6, 8, 1], [30, -4, 0.9], [40, 7, 0.95], [39.6, -12, 1], [44, 18, 0.9], [52, -22, 0.95], [-6, -30, 1.05], [2, -31, 1], [10, -33, 1.05], [22, -38, 1], [33, -42, 1], [-18, -46, 1.05], [-30, 58, 0.9], [57, 37, 0.8], [30, 22.4, 0.7]].filter(q => q[2]) },
  // Dénia: Patricio Ferrándiz (de oeste a este aquí; en el mapa va del suroeste al nordeste) con Pintor Llorens (sur). El tramo oeste, un solo carril y un solo sentido hacia la esquina.
  denia_patricio: {
    plaza: 15, chaflan: 3, casas: CASAS_DENIA, traje: DENIA,
    // hileras: la plaza (detrás de los juegos y junto al edificio largo de tejado naranja), la acera del banco y el aparcamiento de la estación
    arboles: [[-34, 33, 1.05], [-27, 34, 1.1], [-20, 36, 1.1], [-13, 38, 1.05], [-6, 39, 1.1], [1, 38, 1], [-8, 21, 0.55], [2.5, 25, 0.6], [-18, 5.6, 0.42], [-28, 5.6, 0.42], [-38, 5.6, 0.42], [-48, 5.6, 0.42], [-58, 5.6, 0.42], [24, -9, 0.95], [32, -10, 1], [40, -9, 0.95], [48, -10, 1], [30, -19, 1], [38, -20, 0.95], [47, -19, 1], [34, -30, 0.95], [44, -31, 1], [54, -20, 0.95], [56, -9, 0.9]],
    coches: [...[-36.4, -39.2, -42, -44.8].map((y, i) => [-6.6, y, 0.12, ['plata', 'negro', 'blanco', 'gris', 'blanco'][i % 5]]), ...[35.6, 41.3, 47].map((x, i) => [x, -5.55, 0, ['blanco', 'granate', 'plata', 'negro'][i % 4]])],
  },
};
if (PARIS) { const J = LUGARES.denia_jaume; J.planta = juntaPlanta(J.planta); J.arboles = juntaArboles(J.arboles); J.centro = [-30, 8]; J.traje = { ...J.traje, ...TRAJE_PARIS }; J.tapa = 'rasilla'; }
const FOTO_PARIS = ['8528702.5', '8625608.2', '8728001.3'];      // las casas de Plaza París con foto de fachada (paris/fotos.json)
const DETALLE_JAUME = PARIS ? juntaDetalle(DETALLES.denia_jaume) : DETALLES.denia_jaume;
// Casas de alrededor sin foto propia: tonos y bajos corrientes de la zona, repartidos siempre igual. Es una aproximación, no un dato
const TONO_V = [[0.96, 0.94, 0.9], [0.95, 0.88, 0.76], [0.9, 0.8, 0.68], [0.97, 0.93, 0.86], [0.88, 0.74, 0.62], [0.82, 0.8, 0.77], [0.94, 0.9, 0.82]], BAJO_V = [['oficina'], ['persiana', 'muroPB', 'portal0'], ['muroPB', 'portal1', 'persiana'], ['oficina', 'portal0'], ['muroPB', 'persiana']];
const variado = (i, l) => ({ tono: l === 'denia_marines' ? TONO_V[(i * 5) % 4 === 2 ? 3 : (i * 5) % 4] : TONO_V[(i * 5) % 7], pb: l === 'denia_marines' ? LISO : BAJO_V[(i * 3) % 5], balcon: (i * 7) % 4, reja: i % 3 ? 'reja' : 'liso' });
/** Pone en el plano de ciudad.js los edificios de verdad del lugar y quita todo lo que era relleno. */
export function visteLugar(pl) {
  const L = LUGARES[pl.g && pl.g.lugar]; if (!L) return pl;
  // el entorno (entorno_denia.js) va detrás del núcleo: más casas, más árboles y coches aparcados. Lo de cerca de las fotos lleva fachada completa; el resto, sencilla
  const N = ENTORNOS[pl.g.lugar], nl = L.casas.length, traje = N ? { ...N.traje, ...L.traje } : L.traje; if (N) pl.entorno = N;
  pl.edif = [...L.casas, ...(N ? N.casas : [])].map(([id, n, pts, calle], i) => { const c = pts.reduce((s, p) => [s[0] + p[0] / pts.length, s[1] + p[1] / pts.length], [0, 0]), d = Math.hypot(c[0] - (L.centro ? L.centro[0] : 0), c[1] - (L.centro ? L.centro[1] : 0));
    return { k: 0, real: true, foto: PARIS && pl.g.lugar === 'denia_jaume' && FOTO_PARIS.includes(id), pts, calle: traje[id] ? (traje[id].lamas ? calle.map(() => 0) : calle) : calle.map(q => (d > 75 && q === 2 ? 1 : q)), plantas: n, bajo: false, estilo: 'yeso', tono: [0.93, 0.87, 0.78], balcon: 0, reja: 'reja', teja: false, pb: LISO, semilla: 101 + i * 7919, fondo: (d > 75 || i >= nl) && !(N && N.traje[id]) && !L.traje[id], lados: calle, ...(L.tapa ? { tapa: L.tapa } : null), ...(i >= nl && !traje[id] ? variado(i, pl.g.lugar) : null), ...traje[id] }; });
  pl.arboles = [...L.arboles, ...(N ? N.arboles : [])].map(([x, y, s, al], i) => ({ x, y, s, al, giro: i * 1.7, fijo: i >= L.arboles.length })); pl.mob = N ? [] : L.coches.map(([x, y, giro, c]) => ({ t: 'coche', x, y, giro, c, alto: 0.15 })); pl.aparcados = N ? [...L.coches.map(([x, y, g, c]) => [x, y, g, c, 0.15]), ...N.coches] : [];
  pl.parterres = []; pl.lejos = []; pl.focos = []; pl.patio = []; pl.calles = [];
  return pl;
}
const quita = o => { o.raycast = () => {}; return o; };
/** Rótulos, letrero de bandera, franjas de los antepechos y cristaleras de un edificio. h: { THREE, mat, tex, geos, PB, PISO, Z0 }. */
export function adornosDe(e, h) {
  if (!e.rotulos && !e.bandera && !e.franjas && !e.cristal && !e.lamas) return null; const { THREE, mat, tex, geos, PB, PISO, Z0 } = h, g = new THREE.Group(), H = PB + PISO * (e.plantas - 1);
  const tira = (a, b, y0, y1, out, m, sep = 0) => { let L = Math.hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], n = [t[1], -t[0]], cx = (a[0] + b[0]) / 2, cy = (a[1] + b[1]) / 2;
    const den = e.pts.reduce((o, p, i) => { const q = e.pts[(i + 1) % e.pts.length], X = cx + n[0] * 0.4, Y = cy + n[1] * 0.4; return (p[1] > Y) !== (q[1] > Y) && X < (q[0] - p[0]) * (Y - p[1]) / (q[1] - p[1]) + p[0] ? !o : o; }, false); if (den) { t = [-t[0], -t[1]]; n = [-n[0], -n[1]]; }
    const geo = new THREE.BoxGeometry(L + out * 0.8, y1 - y0, out); geos.push(geo); const o = quita(new THREE.Mesh(geo, typeof m === 'function' ? m(L) : m)); o.position.set(cx + n[0] * (out / 2 + sep), Z0 + (y0 + y1) / 2, -(cy + n[1] * (out / 2 + sep))); o.rotation.y = Math.atan2(t[1], t[0]); o.castShadow = o.receiveShadow = true; g.add(o); };
  const lienzo = (w, a, f) => { const c = document.createElement('canvas'); c.width = w; c.height = a; f(c.getContext('2d')); return c; };
  const letras = (r, L) => { const w = Math.min(2048, Math.round(128 * L / 0.95)), c = lienzo(w, 128, x => { x.fillStyle = r.fondo; x.fillRect(0, 0, w, 128); if (r.alto) { x.fillStyle = r.alto; x.fillRect(0, 0, w, 44); } x.fillStyle = r.letra || '#fff'; x.font = '700 64px "Segoe UI", system-ui, sans-serif'; x.textBaseline = 'middle'; const m = x.measureText(r.texto).width; if (!r.texto) return; if (m > w * 0.94) { x.setTransform(w * 0.94 / m, 0, 0, 1, 0, 0); x.textAlign = 'left'; x.fillText(r.texto, m * 0.03, r.alto ? 88 : 66); } else { x.textAlign = 'center'; const v = Math.max(1, Math.floor(w / (m * 2.6))); for (let i = 0; i < v; i++) x.fillText(r.texto, w * (i + 0.5) / v, r.alto ? 88 : 66); } }); return mat({ map: tex(c, true), roughness: 0.5 }); };
  for (const r of e.rotulos || []) tira(r.a, r.b, PB - 1.0, PB - 0.05, 0.3, L => letras(r, L));
  if (e.franjas) { const m = mat({ color: e.franjas, roughness: 0.8 }); e.calle.forEach((c, i) => { if (c === 2) for (let p = 0; p < e.plantas - 1; p++) tira(e.pts[i], e.pts[(i + 1) % e.pts.length], PB + PISO * p - 0.02, PB + PISO * p + 1.0, 0.75, m); }); }
  if (e.lamas) { const m = mat({ color: e.lamas, roughness: 0.7 }), v = mat({ color: 0x2f7d46, roughness: 0.6 }); e.lados.forEach((c, i) => { const a = e.pts[i], b = e.pts[(i + 1) % e.pts.length]; if (!c || Math.hypot(b[0] - a[0], b[1] - a[1]) < 6) return; tira(a, b, 0.2, 1.5, 0.08, v); for (let p = 0; p < e.plantas - 1; p++) tira(a, b, PB + PISO * p + 1.2, PB + PISO * p + 1.85, 0.07, m); }); }
  if (e.cristal) { const c = lienzo(256, 512, x => { const s = x.createLinearGradient(0, 0, 0, 512); s.addColorStop(0, '#4f8fd6'); s.addColorStop(0.55, '#9cc4ea'); s.addColorStop(1, '#4b5a63'); x.fillStyle = s; x.fillRect(0, 0, 256, 512); x.strokeStyle = 'rgba(235,240,245,.75)'; x.lineWidth = 5; for (let i = 0; i <= 3; i++) { x.beginPath(); x.moveTo(i * 256 / 3, 0); x.lineTo(i * 256 / 3, 512); x.stroke(); } for (let i = 0; i <= 5; i++) { x.beginPath(); x.moveTo(0, i * 102.4); x.lineTo(256, i * 102.4); x.stroke(); } }), m = mat({ map: tex(c, true), roughness: 0.12, metalness: 0.3 }); for (const [a, b] of e.cristal) tira(a, b, 0.6, H - 0.4, 0.12, m); }
  if (e.bandera) { const r = e.bandera, c = lienzo(128, 640, x => { x.fillStyle = r.fondo; x.fillRect(0, 0, 128, 640); x.fillStyle = '#fff'; x.font = '700 92px "Segoe UI", system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; [...r.texto].forEach((q, k, l) => x.fillText(q, 64, 320 + (k - (l.length - 1) / 2) * 116)); }), geo = new THREE.BoxGeometry(0.95, 4.8, 0.22); geos.push(geo); const o = quita(new THREE.Mesh(geo, mat({ map: tex(c, true), roughness: 0.4 }))); o.position.set(r.x, Z0 + H - 4.2, -r.y); o.rotation.y = Math.PI / 2; o.castShadow = true; g.add(o); }
  return g;
}
/** El edificio al que pertenece un punto de fachada [x, y]: el que lo contiene o el que lo tiene a menos de 2 m. */
export function duenoDe(pl, x, y) {
  let mejor = null, dm = 2; for (const e of pl.edif) { if (!e.real) continue; let den = false, d = 1e9; e.pts.forEach((p, i) => { const q = e.pts[(i + 1) % e.pts.length], u = [q[0] - p[0], q[1] - p[1]], t = Math.max(0, Math.min(1, ((x - p[0]) * u[0] + (y - p[1]) * u[1]) / (u[0] * u[0] + u[1] * u[1] || 1))); d = Math.min(d, Math.hypot(p[0] + u[0] * t - x, p[1] + u[1] * t - y)); if ((p[1] > y) !== (q[1] > y) && x < u[0] * (y - p[1]) / u[1] + p[0]) den = !den; }); if (den) return e; if (d < dm) { dm = d; mejor = e; } } return mejor;
}
/** Lo que hay en el suelo y en la acera: plaza, juegos, rampa del aparcamiento, escalones, batería, zigzag, señales de los postes, maceteros. */
/** El suelo de los alrededores: calles, aparcamientos, vallas, palmeras... Va en el mismo grupo que la ciudad y se suelta con ella. */
export function entornoDe(pl, h) {
  const N = pl.entorno; if (!N) return null; const P = montaPlanta({ suelto: true, ...N }, { nivel: h.nivel ?? 2, anis: h.anis }); P.grupo.name = 'lugar'; P.grupo.position.y = N.alto; P.grupo.updateMatrix(); P.grupo.updateMatrixWorld(true); const A = aparcados(pl.aparcados, N.alto - 0.01), G = new h.THREE.Group(); const Dd = pl.g.lugar === 'denia_jaume' ? DETALLE_JAUME : DETALLES[pl.g.lugar] || DETALLES_GANDIA[pl.g.lugar], De = Dd ? montaDetalle(Dd, { dueno: (x, y) => duenoDe(pl, x, y) }) : null; if (De) G.userData.baja = De.baja; G.name = 'lugar'; G.add(P.grupo, A.grupo); if (De) G.add(De.grupo); const Pa = PARIS && pl.g.lugar === 'denia_jaume' ? cosasParis(h) : null; if (Pa) G.add(Pa.grupo); h.geos.push({ dispose() { P.libera(); A.libera(); if (De) De.libera(); if (Pa) Pa.libera(); } }); return G;
}
export function decoradoDe(pl, h) {
  if (!pl.g || pl.g.lugar !== 'denia_patricio') return null; const { THREE, mat, tex, geos, Z0 } = h, g = new THREE.Group(); g.name = 'lugar';
  const liso = (color, r = 0.9) => mat({ color, roughness: r }), pinta = (w, a, f) => { const c = document.createElement('canvas'); c.width = w; c.height = a; f(c.getContext('2d')); return c; };
  const trama = (base, junta, w, a, metros) => { const t = tex(pinta(256, 256, x => { x.fillStyle = junta; x.fillRect(0, 0, 256, 256); for (let j = 0, k = 0; j < 256; j += a, k++) for (let i = -w; i < 256; i += w) { const v = 0.9 + ((i * 7 + j * 13 + 991) % 17) / 90; x.fillStyle = `rgb(${base.map(q => Math.min(255, q * v | 0)).join()})`; x.fillRect(i + (k % 2 ? w / 2 : 0) + 1, j + 1, w - 2, a - 2); } }), true, true); t.repeat.set(1 / metros, 1 / metros); return mat({ map: t, roughness: 0.92 }); };
  const placa = (pts, m, y) => { const s = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1]))), geo = new THREE.ShapeGeometry(s); geo.rotateX(-Math.PI / 2); geos.push(geo); const o = quita(new THREE.Mesh(geo, m)); o.position.y = y; o.receiveShadow = true; g.add(o); return o; };
  const caja = (x, y, z, a, f, al, m, giro = 0) => { const geo = new THREE.BoxGeometry(a, al, f); geos.push(geo); const o = quita(new THREE.Mesh(geo, m)); o.position.set(x, z + al / 2, -y); o.rotation.y = giro; o.castShadow = o.receiveShadow = true; g.add(o); return o; };
  const cil = (x, y, z, r, al, m, n = 28) => { const geo = new THREE.CylinderGeometry(r, r, al, n); geos.push(geo); const o = quita(new THREE.Mesh(geo, m)); o.position.set(x, z + al / 2, -y); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
  const adoq = trama([150, 156, 162], '#7d8288', 32, 16, 2.4), roja = trama([176, 112, 98], '#8c5c52', 32, 32, 1.6), asf = liso(0x55575a, 0.95), blanca = liso(0xe9e9e4), amar = liso(0xd8a72c), acero = mat({ color: 0x9aa0a5, roughness: 0.4, metalness: 0.7 });
  // suelos: plaza adoquinada en gris, aceras de baldosa rojiza y aparcamiento de la estación
  placa([[-13.4, 4.3], [11, 4.3], [11, 8], [11, 20], [5, 28], [10, 41], [-33, 45], [-36, 22.5], [-22, 16.5], [-16, 13]], adoq, Z0 + 0.006);
  placa([[-83, 4.3], [-13.4, 4.3], [-13.4, 8], [-83, 8]], roja, Z0 + 0.007); placa([[-61, -6.5], [-12.4, -6.5], [-13, -16], [-10.4, -16], [-9.4, -9.6], [-8.2, -6.2], [-9.8, -4.3], [-61, -4.3]], roja, Z0 + 0.007);
  placa([[11, 4.3], [64, 4.3], [64, 5.6], [15, 5.6], [11.6, 8.6]], roja, Z0 + 0.007); placa([[9.6, -4.3], [17, -4.3], [17, -17], [11.3, -8.7], [9.2, -8.7], [8.2, -22], [7, -50], [4.3, -50], [4.3, -9.6]], roja, Z0 + 0.006);
  placa([[17, -4.3], [62, -4.3], [62, -44], [24, -44], [17.6, -20]], asf, Z0 + 0.008);
  // Pintor Llorens: aparcamiento en batería junto a la autoescuela
  placa([[-9.6, -17.4], [-4.3, -17.4], [-4.3, -47], [-9.6, -47]], asf, Z0 + 0.012); for (let i = 0; i <= 10; i++) caja(-6.9, -18.2 - i * 2.8, Z0 + 0.013, 5, 0.12, 0.006, blanca, 0.12);
  // Patricio Ferrándiz: las rayas de las plazas dejan un solo carril en medio
  for (const s of [1, -1]) for (let x = -16.5; x > -84; x -= 2) caja(x, s * 1.62, 0.012, 1, 0.12, 0.006, blanca);
  // zigzag amarillo junto al bordillo de la plaza
  for (let i = 0; i < 9; i++) caja(-7.6 + i * 1.15, 3.35, 0.012, 1.5, 0.12, 0.006, amar, i % 2 ? 0.7 : -0.7);
  // escalones redondos del banco
  for (const [i, r] of [3.4, 2.9, 2.4].entries()) cil(-15.2, 10.4, Z0 + i * 0.15, r, 0.15, liso(0xcfc6b4)); 
  // rampa del aparcamiento subterráneo: boca oscura, muretes y barandilla de cristal
  const vidrio = mat({ color: 0xbfd3da, roughness: 0.1, transparent: true, opacity: 0.35 }), teja = liso(0x8c4a3a); placa(PEATONAL(1.6, 6.2, 5.6, 18.4), mat({ color: 0x232427, roughness: 1 }), Z0 + 0.015);
  for (const x of [1.4, 5.8]) { caja(x, 12.3, Z0, 0.25, 12.4, 0.55, teja); caja(x, 12.3, Z0 + 0.55, 0.04, 12.4, 0.6, vidrio); } caja(3.6, 18.5, Z0, 4.6, 0.25, 0.55, teja); caja(3.6, 18.5, Z0 + 0.55, 4.6, 0.04, 0.6, vidrio);
  // juegos: suelo verde de caucho, murete, tobogán y columpio
  placa([[-12.4, 32.6], [-10.8, 23.4], [-4.3, 17], [1, 20.5], [3.6, 24], [-3.8, 34.2]], liso(0x3f8a5e), Z0 + 0.016); caja(-4.6, 16.4, Z0, 9.5, 0.45, 0.5, liso(0xc9bfae), 0.2);
  { const az = liso(0x2a6fc0, 0.5), ve = liso(0x7fc142, 0.5), ro = liso(0xc8402f, 0.5); for (const [x, y] of [[-3.6, 24.4], [-2.2, 24.4], [-3.6, 25.8], [-2.2, 25.8]]) cil(x, y, Z0, 0.06, 2.6, az, 10); caja(-2.9, 25.1, Z0 + 1.2, 1.5, 1.5, 0.1, ro); caja(-2.9, 25.1, Z0 + 2.5, 1.7, 1.7, 0.12, ro); const t = caja(-0.6, 25.1, Z0 + 0.55, 3.2, 0.6, 0.08, ve); t.rotation.z = -0.42; for (const [x, s] of [[-9.6, 1], [-6.6, 1]]) for (const k of [-1, 1]) { const p = cil(x, 27 + k * 0.6, Z0, 0.05, 2.5, acero, 8); p.rotation.x = k * 0.24; } caja(-8.1, 27, Z0 + 2.4, 3.2, 0.07, 0.07, acero); for (const x of [-9, -7.4]) { caja(x, 27, Z0 + 0.5, 0.45, 0.2, 0.05, liso(0x222222)); for (const k of [-0.2, 0.2]) caja(x + k, 27, Z0 + 0.5, 0.015, 0.015, 1.9, acero); } }
  // banco: pasamanos de los escalones. Autoescuela: filete rojo del zócalo. Ladrillo: toldos verdes. Y el cable que cruza la calle
  { const barra = (p, R, m) => { const geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map(q => new THREE.Vector3(q[0], Z0 + q[2], -q[1]))), 24, R, 6); geos.push(geo); const o = quita(new THREE.Mesh(geo, m)); o.castShadow = true; g.add(o); };
    for (const k of [0, 0.13]) barra([[-12, 9.9 + k, 0], [-12, 9.9 + k, 0.86], [-12.3, 9.95 + k, 1.02], [-13.1, 10.1 + k, 1.32], [-13.1, 10.1 + k, 0.42]], 0.022, acero);
    barra([[-0.4, 4.8, 7.4], [4.5, 0, 6.7], [9.6, -7.6, 7.2]], 0.014, liso(0x222222)); cil(-0.4, 4.8, Z0, 0.05, 7.5, acero, 10);
    const filete = liso(0xb52a34); for (const [x, l] of [[-20.8, 5.2], [-14.2, 3.2]]) caja(x, -6.36, Z0 + 0.95, l, 0.05, 0.05, filete).userData.casa = true; for (const [x, y, l] of [[-12.63, -7, 1.1], [-12.98, -12.2, 5.2]]) caja(x, y, Z0 + 0.95, 0.05, l, 0.05, filete, 0.07).userData.casa = true;
    const verde = liso(0x2f7a57); for (const [x, y, L2, an, pisos] of [[13.3, 7.45, 4.6, 0.722, [1, 2, 3]], [18.4, 5.55, 5, 0, [2, 3]], [23.6, 5.52, 4, 0, [1, 3]]]) for (const p of pisos) { const t = caja(x + Math.sin(-an) * 0.62, y - Math.cos(an) * 0.62, Z0 + 3.9 + 3 * p + 2.42, L2, 1.15, 0.05, verde, an ? -an : 0); t.rotation.order = 'YXZ'; t.rotation.x = 0.3; t.userData.casa = true; } }
  // plaza: palmera del parterre, jardinera blanca con mata y poste de direcciones junto al hotel (sin nombres)
  { const P = montaPlanta({ suelto: true, palmeras: [[-5.6, 21.6, 6.4, 1]], matas: [[-0.9, 17.4, 0.62, 0.55], [0.1, 17.3, 0.55, 0.5], [-7.4, 19.6, 0.7, 0.5]] }); g.add(P.grupo); geos.push({ dispose: () => P.libera() }); caja(-0.4, 17.3, Z0, 2.3, 0.7, 0.5, liso(0xe6e4dd));
    cil(9.9, -5, Z0, 0.055, 3.1, liso(0xa8262c), 12); [0xe9ecee, 0x27518f, 0xd9b23a, 0xe9ecee].forEach((c, i) => caja(9.9, -5, Z0 + 3 - i * 0.27, 1.25, 0.05, 0.22, liso(c, 0.5), Math.PI / 2)); }
  // maceteros del hotel
  for (let y = -12; y > -38; y -= 2.6) { caja(6.9 - (y + 12) * 0.02, y, Z0, 1.3, 0.45, 0.45, liso(0x2c2d2f), Math.PI / 2); }
  { const m = []; for (let y = -12; y > -38; y -= 2.6) m.push([6.9 - (y + 12) * 0.02, y, 0.42, 0.62]); const P = montaPlanta({ suelto: true, matas: m }); P.grupo.position.y = 0.3; P.grupo.updateMatrixWorld(true); g.add(P.grupo); geos.push({ dispose: () => P.libera() }); }
  // señales: discos y placa dibujados aquí porque van en fachada o en postes que no son los de las esquinas de siempre. hacia: ángulo del plano al que mira la cara
  const disco = (t) => mat({ map: tex(pinta(256, 256, x => { x.clearRect(0, 0, 256, 256); const c = (r, f) => { x.fillStyle = f; x.beginPath(); x.arc(128, 128, r, 0, 7); x.fill(); };
    if (t === 'P') { x.fillStyle = '#1b56a8'; x.fillRect(4, 4, 248, 248); x.fillStyle = '#fff'; x.font = '700 200px Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('P', 128, 138); }
    else if (t === 'R-101') { c(126, '#fff'); c(121, '#c8141e'); x.fillStyle = '#fff'; x.fillRect(28, 104, 200, 48); } else if (t === 'R-100') { c(126, '#c8141e'); c(94, '#fff'); }
    else if (t === 'R-307') { c(126, '#c8141e'); c(100, '#1b56a8'); x.strokeStyle = '#c8141e'; x.lineWidth = 26; x.beginPath(); x.moveTo(60, 60); x.lineTo(196, 196); x.moveTo(196, 60); x.lineTo(60, 196); x.stroke(); } }), true), transparent: true, alphaTest: 0.5, roughness: 0.4 });
  const cara = (x, y, z, t, hacia, s = 0.6) => { const geo = new THREE.PlaneGeometry(s, s); geos.push(geo); for (const k of [0, 1]) { const o = quita(new THREE.Mesh(geo, k ? mR ||= mat({ color: 0x8b9094, roughness: 0.6, transparent: true, alphaTest: 0.5, alphaMap: mask() }) : disco(t))), d = k ? -0.012 : 0.012; o.position.set(x + Math.cos(hacia) * d, Z0 + z, -(y + Math.sin(hacia) * d)); o.rotation.y = hacia + Math.PI / 2 + (k ? Math.PI : 0); g.add(o); } }; let mR = null; const mask = () => tex(pinta(64, 64, x => { x.fillStyle = '#000'; x.fillRect(0, 0, 64, 64); x.fillStyle = '#fff'; x.beginPath(); x.arc(32, 32, 31, 0, 7); x.fill(); }));
  cara(-13.6, -6.34, 2.25, 'R-101', Math.PI / 2); 
  cil(-9.9, 5.2, Z0, 0.035, 3.3, acero, 10); cara(-9.83, 5.15, 2.35, 'R-101', -0.5); cara(-9.83, 5.15, 3.0, 'R-100', -0.5);
  cil(-3.4, 5.6, Z0, 0.05, 3.3, acero, 10); cara(-3.4, 5.53, 2.85, 'P', -Math.PI / 2, 0.85);
  cil(-0.4, 4.8, Z0, 0.045, 4.6, acero, 10); cara(-0.4, 4.74, 2.9, 'R-100', -Math.PI / 2); cara(-0.4, 4.74, 2.25, 'R-307', -Math.PI / 2);
  return g;
}

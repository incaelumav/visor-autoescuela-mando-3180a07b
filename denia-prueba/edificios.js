// edificios.js — los edificios de «Dénia libre»: 23.630 piezas de Catastro (d/edificios.bin), de lejos toda la ciudad y de cerca con fachadas de verdad.
//   const ed = creaEdificios({ THREE, renderer, calidad: 'alta'|'media'|'baja', anis, alto(x, y), base? })
//   ed.grupo                       va a la escena (en metros, sin mover). Mejor añadirlo después de await ed.listo: ambiente.js viste los materiales al entrar, y si entra vacío hay un tirón de 250 ms
//   await ed.listo                 datos cargados y ciudad lejana montada (se monta a trocitos: no para la página)
//   ed.paso(cam, ms)               cada fotograma; cam en coordenadas de three. Construye lo cercano sin gastar más de ms milisegundos
//   ed.prepara(cam)                Promise: construye de golpe lo que rodea a cam (al entrar o al saltar a otro sitio)
//   ed.ponFoto(i, j, textura)      foto a 25 cm del trozo (i, j) para las cubiertas; null la quita. ponFoto(-1, -1, t): la foto entera (base.jpg).
//                                  La v de la textura va hacia el norte (como la da TextureLoader). Las texturas son de quien las pasa: aquí no se sueltan
//   ed.traje(quien, cual)          deja de dibujar una finca que viste otro módulo; devuelve su planta y sus lados. ed.fincas(quien) solo los da
//   ed.piezaEn(x, y)               { k, plantas, inmueble, tipo, base, techo } o null        (x al este, y al norte)
//   ed.choca(x, y, r)              null, o { x, y }: cuánto hay que apartarse para no entrar en la pared
//   ed.alturaTecho(x, y)           cota de la cubierta, o null si no hay edificio
//   ed.ponHora(noche, minuto)      0 día … 1 noche: ventanas y locales encendidos; el minuto del día dice cuántas casas siguen despiertas
//   ed.ponVer({ techosFoto })      cubiertas con la foto aérea o dibujadas
//   ed.datos()   ed.libera()
// De lejos cada fachada es un solo rectángulo: el sombreador pone en cada hueco su dibujo (de una pila de texturas), con el mismo sorteo que usa la
// construcción de cerca; por eso al cambiar de una a otra están las mismas ventanas, con la misma persiana y la misma luz. Las cubiertas son siempre las de lejos.
// Las paredes detalladas salen de ciudad.js (copiado: construye, Malla, CRISTAL y el atlas).
import * as T3 from 'three';
import { detalleFachada } from '../foto_suelo.js?v=af1db97ff3';
import { pintaInteriores, pintaRotulos, GLSL_LOCAL, OFICIOS, LETRAS } from './escaparates.js?v=d722a7b168';
import { viste as visteAMano } from './trajes.js?v=d722a7b168'; import { GLSL_HORARIO, U_ABRE, PLUMA, ponHorario, claseDe, aparte, turno } from './horario.js?v=d722a7b168';
import { creaReales } from './fachadas_reales.js?v=d722a7b168';

const TAU = Math.PI * 2, PB = 3.9, PISO = 3.0, MOD = 3.3, ACERA = 0.13;
const X0 = -2100, Y1 = 1900, AX = 350, AY = 380, NI = 12, NJ = 10;
export const ALTURA = n => PB + PISO * (n - 1);
const azar = semilla => { let t = semilla >>> 0; return () => { t += 0x6D2B79F5; let r = Math.imul(t ^ (t >>> 15), 1 | t); r ^= r + Math.imul(r ^ (r >>> 7), 61 | r); return ((r ^ (r >>> 14)) >>> 0) / 4294967296; }; };
const h32 = a => { a = Math.imul(a ^ (a >>> 16), 0x45d9f3b); a = Math.imul(a ^ (a >>> 16), 0x45d9f3b); return (a ^ (a >>> 16)) >>> 0; };      // el mismo que en el sombreador
const lin1 = v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4, lin = c => c.map(lin1);
const hex = c => [(c >> 16 & 255) / 255, (c >> 8 & 255) / 255, (c & 255) / 255];

// ---------- qué hay en cada hueco: lo deciden igual JS (de cerca) y GLSL (de lejos) ----------
const BL = 0, VEN = 1, BAL = 2, PBL = 3, VREJA = 4, PCASA = 5, COCH = 6, PERS = 7, LOCA = 8, LOCB = 9, PORTAL = 10, OFI = 11, ARCO = 12, LOCC = 13, PTEC = 14;      // LOCC: local sin uso; PTEC: puertas de contadores
const sorteo = (sem, j, f) => h32((sem + j * 7919 + f * 104729) >>> 0);
const nivelDe = h => { const r = h >>> 4 & 15; return r < 5 ? 0 : r < 9 ? 1 : r < 12 ? 2 : 3; };      // persiana: subida, un tercio, dos tercios, bajada
function tipoPiso(cl, bal, j, nB, n, h) {
  const r = h & 15; if (cl === 1) return r < 3 ? BL : r < 5 && n >= 3 ? BAL : VEN;
  return (bal === 1 ? j % 2 === 0 : bal === 2 ? nB < 3 || (j > 0 && j < nB - 1) : bal === 3) ? BAL : r === 15 ? BL : VEN;
}
function tipoBajo(pb, j, nB, sem, h) {
  const r = h & 15, p = sem % nB;
  if (pb === 0) return j === p ? PCASA : nB > 2 && r < 3 ? COCH : r === 3 ? PBL : VREJA;
  if (pb === 1) return j === p ? PORTAL : r < 9 ? (h >>> 4 & 1 ? LOCB : LOCA) : r < 12 ? PERS : r < 13 ? OFI : PBL;
  if (pb === 2) return j === p ? PORTAL : r < 4 ? PERS : r < 6 ? COCH : r < 9 ? PBL : r < 13 ? VREJA : r < 14 ? LOCA : PBL;
  if (pb === 3) return r < 6 ? VEN : r < 8 ? VREJA : r === 8 ? PCASA : PBL;
  if (pb === 4) return ARCO;
  return j === p ? PCASA : VEN;
}
const GLSL_SORTEO = `
uint h32( uint a ) { a = ( a ^ ( a >> 16 ) ) * 0x45d9f3bu; a = ( a ^ ( a >> 16 ) ) * 0x45d9f3bu; return a ^ ( a >> 16 ); }
int nivelDe( uint h ) { uint r = ( h >> 4 ) & 15u; return r < 5u ? 0 : r < 9u ? 1 : r < 12u ? 2 : 3; }
int tipoPiso( uint cl, uint bal, int j, int nB, uint n, uint h ) {
  uint r = h & 15u; if ( cl == 1u ) return r < 3u ? 0 : ( r < 5u && n >= 3u ) ? 2 : 1;
  bool b = bal == 1u ? ( j & 1 ) == 0 : bal == 2u ? ( nB < 3 || ( j > 0 && j < nB - 1 ) ) : bal == 3u; return b ? 2 : r == 15u ? 0 : 1;
}
int tipoBajo( uint pb, int j, int nB, uint sem, uint h ) {
  uint r = h & 15u; int p = int( sem % uint( nB ) );
  if ( pb == 0u ) return j == p ? 5 : ( nB > 2 && r < 3u ) ? 6 : r == 3u ? 3 : 4;
  if ( pb == 1u ) return j == p ? 10 : r < 9u ? ( ( ( h >> 4 ) & 1u ) == 1u ? 9 : 8 ) : r < 12u ? 7 : r < 13u ? 11 : 3;
  if ( pb == 2u ) return j == p ? 10 : r < 4u ? 7 : r < 6u ? 6 : r < 9u ? 3 : r < 13u ? 4 : r < 14u ? 8 : 3;
  if ( pb == 3u ) return r < 6u ? 1 : r < 8u ? 4 : r == 8u ? 5 : 3;
  if ( pb == 4u ) return 12;
  return j == p ? 5 : 1;
}`;
// planta baja de una fachada a la calle. Tiendas, solo las de OpenStreetMap (d/locales.json): lo demás es vivienda, persiana echada, local sin uso o cuarto de contadores. Las cocheras no se mueven: de ellas dependen los vados
function sinTienda(pb, tp, h) {
  const q = h >>> 4 & 7; if (pb === 0) return tp === PBL ? VREJA : tp; if (pb !== 1 && pb !== 2) return tp;
  if (tp === LOCA || tp === LOCB) return q < 3 ? PERS : q < 5 ? LOCC : VREJA; if (tp === OFI) return VREJA; if (tp === PBL) return q < 3 ? PTEC : q < 6 ? VREJA : PERS; return tp;
}
// clases de superficie de la malla lejana (las de 8 en adelante no se cambian nunca por las de cerca)
const CIEGA = 0, TRASERA = 1, CALLE = 2, NAVE = 3, PIEDRA = 4, LISA = 5, TEJA = 8, BALDOSA = 9, GRAVA = 10, CHAPA = 11, FIJA = 12, CUPULA = 13;
// pila de texturas: un hueco de 3,3 m por capa
const CAPA = { lisa: 0, ven: 1, bal: 9, bajo: 41, ciega: 53, nave: 56, porton: 57, piedra: 58, teja: 59, baldosa: 60, grava: 61, chapa: 62, nCapas: 63 };      // bal: 4 barandillas × 8; bajo: PBL…PTEC (12)

// ---------- atlas de cerca (de ciudad.js, sin rótulos): mismas filas de abajo, que son las que conoce foto_suelo.js ----------
const COLS = 16, FILS = 8, CEL = {};
['portal0', 'portal1', 'puerta0', 'puerta1', 'cochera', 'persiana', 'porton', 'sillar'].forEach((n, i) => { CEL[n] = [i * 2, 0, 2, 2]; });
['lamas', 'lamasV', 'aplacado', 'frente', 'hojas', 'hojas2'].forEach((n, i) => { CEL[n] = [i * 2, 2, 2, 2]; });
for (let i = 0; i < 4; i++) { CEL['vent' + i] = [i, 4, 1, 1]; CEL['balc' + i] = [4 + i, 4, 1, 1]; }
['rejaV', 'vidrioB', 'barrotes', 'toldoL', 'puertaM', 'celosia'].forEach((n, i) => { CEL[n] = [8 + i, 4, 1, 1]; });
['yeso', 'ladrillo', 'ocre', 'piedra', 'zocalo', 'medianera', 'grava', 'rasilla', 'teja', 'liso', 'toldoR', 'toldoV', 'toldoA', 'metal', 'reja', 'rejaB'].forEach((n, i) => { CEL[n] = [i, 5, 1, 1]; });
CEL.azulejo = [0, 6, 1, 1]; CEL.balaustre = [1, 6, 1, 1]; CEL.aire = [12, 6, 1, 1]; CEL.chapa = [13, 6, 1, 1]; CEL.ladriC = [2, 6, 1, 1]; CEL.mampo = [3, 6, 1, 1];
['medLad', 'medRev'].forEach((n, i) => { CEL[n] = [i, 7, 1, 1]; });

function lienzo(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
const PERSIANAS = ['#dcd7ca', '#82634a'];
function pintaAtlas(U) {
  const rng = azar(4177), c = lienzo(COLS * U, FILS * U), x = c.getContext('2d'), r = lienzo(c.width / 2, c.height / 2), xr = r.getContext('2d');
  xr.fillStyle = 'rgb(0,226,0)'; xr.fillRect(0, 0, r.width, r.height);
  const en = (n, f) => { const [cx, cy, w, h] = CEL[n], W = w * U, H = h * U; for (const [k, ctx] of [[1, x], [0.5, xr]]) { ctx.save(); ctx.setTransform(W * k, 0, 0, H * k, cx * U * k, cy * U * k); ctx.beginPath(); ctx.rect(0, 0, 1, 1); ctx.clip(); } f(W, H); x.restore(); xr.restore(); };
  const R = (col, a, b, w, h, ctx = x) => { ctx.fillStyle = col; ctx.fillRect(a, b, w, h); };
  const ruido = (n, k = 0.1, s = 0.012) => { for (let i = 0; i < n; i++) { const v = rng(); R(v < 0.5 ? `rgba(40,34,26,${rng() * k})` : `rgba(255,252,244,${rng() * k})`, rng(), rng(), s * (0.4 + rng()), s * (0.4 + rng())); } };
  const manchas = (n, k = 0.07) => { for (let i = 0; i < n; i++) { const a = rng(), b = rng(), q = 0.08 + rng() * 0.25, g = x.createRadialGradient(a, b, 0, a, b, q), v = rng() < 0.6 ? '70,60,48' : '255,250,240'; g.addColorStop(0, `rgba(${v},${k * rng()})`); g.addColorStop(1, `rgba(${v},0)`); x.fillStyle = g; x.fillRect(a - q, b - q, 2 * q, 2 * q); } };
  const pared = t => {
    if (t === 'yeso') { R('#ebe7de', 0, 0, 1, 1); manchas(8); ruido(900, 0.09, 0.008); }
    else if (t === 'ladrillo' || t === 'ocre') {
      const T = t === 'ladrillo' ? [[168, 92, 66], [150, 78, 56], [180, 104, 74], [138, 72, 54]] : [[206, 172, 122], [196, 160, 110], [214, 184, 138], [186, 150, 102]];
      R(t === 'ladrillo' ? '#b9a48f' : '#d8cbb4', 0, 0, 1, 1); const nf = 46, nc = 13;
      for (let i = 0; i < nf; i++) for (let j = -1; j < nc; j++) { const q = T[rng() * 4 | 0], f = 0.92 + rng() * 0.16; R(`rgb(${q.map(v => v * f | 0)})`, (j + (i % 2) * 0.5) / nc + 0.002, i / nf + 0.0022, 1 / nc - 0.0052, 1 / nf - 0.0056); }
      manchas(5, 0.12);
    } else { R('#a79f90', 0, 0, 1, 1); for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) { const v = 198 + rng() * 26; R(`rgb(${v | 0},${v * 0.965 | 0},${v * 0.9 | 0})`, j / 3 + (i % 2) * 0.166 + 0.003, i / 5 + 0.003, 1 / 3 - 0.006, 1 / 5 - 0.006); if (i % 2 && !j) R(`rgb(${v | 0},${v * 0.965 | 0},${v * 0.9 | 0})`, 0, i / 5 + 0.003, 0.163, 1 / 5 - 0.006); } manchas(9, 0.09); ruido(700, 0.08, 0.008); }
  };
  // cristal: arriba el cielo, abajo la casa de enfrente; visillo o cortina detrás
  const cristal = (a, b, w, h, cortina = 0.5, oscuro = 0) => {
    const g = x.createLinearGradient(a, b, a + w * 0.25, b + h); g.addColorStop(0, '#8fa3b2'); g.addColorStop(0.4, '#65798a'); g.addColorStop(1, '#3f4b55'); x.fillStyle = g; x.fillRect(a, b, w, h);
    const g2 = x.createLinearGradient(0, b, 0, b + h); g2.addColorStop(0, `rgba(28,31,34,${0.25 + oscuro * 0.3})`); g2.addColorStop(0.5, 'rgba(28,31,34,0.6)'); g2.addColorStop(1, 'rgba(28,31,34,0.8)'); x.fillStyle = g2; x.fillRect(a, b, w, h);
    R('rgb(0,26,168)', a, b, w, h, xr);
    if (cortina) for (const s of [0, 1]) { const cw = w * (0.08 + cortina * 0.42); for (let i = 0; i < 7; i++) { const v = 214 - (i % 2) * 34 - rng() * 14 | 0; R(`rgba(${v},${v - 4},${v - 16},${0.42 + cortina * 0.2})`, a + (s ? w - cw : 0) + cw * i / 7, b, cw / 7 + 0.001, h); R('rgb(0,50,90)', a + (s ? w - cw : 0) + cw * i / 7, b, cw / 7 + 0.001, h, xr); } }
    x.fillStyle = 'rgba(255,255,255,0.05)'; x.beginPath(); x.moveTo(a + w * 0.1, b + h); x.lineTo(a + w * 0.45, b); x.lineTo(a + w * 0.62, b); x.lineTo(a + w * 0.27, b + h); x.fill();
  };
  const marco = (a, b, w, h, col, hojas, e = 0.035) => { const L = [[a, b, w, e], [a, b + h - e, w, e], [a, b, e, h], [a + w - e, b, e, h]]; for (let i = 1; i < hojas; i++) L.push([a + w * i / hojas - e * 0.7, b, e * 1.4, h]); for (const q of L) { R(col, ...q); R('rgb(0,130,0)', ...q, xr); } x.strokeStyle = 'rgba(0,0,0,0.35)'; x.lineWidth = 0.008; for (let i = 0; i < hojas; i++) x.strokeRect(a + w * i / hojas + e, b + e, w / hojas - 2 * e, h - 2 * e); };
  const MARCOS = ['#e4e2dc', '#5d432c', '#dcdad4', '#4a4f52'];
  for (let i = 0; i < 4; i++) {
    en('vent' + i, () => { cristal(0, 0, 1, 1, [0.25, 0.7, 0, 0.45][i], i & 1); marco(0, 0, 1, 1, MARCOS[i], 2, 0.05); });
    en('balc' + i, () => { cristal(0, 0, 1, 1, [0.55, 0.2, 0.8, 0][i], i & 1); marco(0, 0, 1, 1, MARCOS[i], 2, 0.045); if (i === 1) R(MARCOS[i], 0.03, 0.74, 0.94, 0.24); });
  }
  for (const t of ['yeso', 'ladrillo', 'ocre', 'piedra']) en(t, () => pared(t));
  // persiana enrollable de lamas: clara, para teñirla
  en('lamas', () => { R('#e9e7e0', 0, 0, 1, 1); R('rgb(0,160,0)', 0, 0, 1, 1, xr); for (let i = 0; i < 44; i++) { const y = i / 44; R('rgba(20,18,14,0.42)', 0, y, 1, 0.0042); R('rgba(255,255,255,0.35)', 0, y + 0.0045, 1, 0.003); R('rgba(30,26,20,0.10)', 0, y + 0.014, 1, 0.009); if (rng() < 0.12) R(`rgba(60,50,38,${rng() * 0.1})`, 0, y, 1, 1 / 44); } manchas(6, 0.1); });
  // contraventana de librillo
  en('lamasV', () => { R('#dedbd2', 0, 0, 1, 1); for (const a of [0, 0.5]) { R('rgba(0,0,0,0.5)', a + 0.495, 0, 0.01, 1); for (const [b, h] of [[0.05, 0.42], [0.53, 0.42]]) { R('rgba(30,26,20,0.35)', a + 0.06, b, 0.38, h); for (let i = 0; i < 18; i++) { R('#d6d3ca', a + 0.065, b + h * i / 18, 0.37, h / 18 * 0.62); R('rgba(255,255,255,0.25)', a + 0.065, b + h * i / 18, 0.37, 0.003); } } } R('rgb(0,190,0)', 0, 0, 1, 1, xr); });
  en('zocalo', () => { R('#7c7a74', 0, 0, 1, 1); manchas(8, 0.15); ruido(1200, 0.18, 0.01); });
  en('medianera', () => { R('#b3a68f', 0, 0, 1, 1); manchas(16, 0.2); for (let i = 0; i < 7; i++) R(`rgba(66,54,40,${0.03 + rng() * 0.05})`, rng(), 0, 0.006 + rng() * 0.02, 1); ruido(1500, 0.16, 0.009); });
  en('medLad', () => { R('#a99a86', 0, 0, 1, 1); for (let i = 0; i < 40; i++) for (let j = -1; j < 15; j++) { const f = 0.8 + rng() * 0.32, q = rng() < 0.8 ? [158, 98, 72] : [176, 122, 92]; R(`rgb(${q.map(v => v * f | 0)})`, (j + (i % 2) * 0.5) / 15 + rng() * 0.004, i / 40 + 0.004, 1 / 15 - 0.009, 1 / 40 - 0.009); } for (let i = 0; i < 26; i++) R(`rgba(178,168,150,${0.15 + rng() * 0.3})`, rng(), rng(), 0.02 + rng() * 0.12, 0.004 + rng() * 0.012); R('#a8a298', 0, 0.93, 1, 0.07); R('rgba(40,34,28,0.35)', 0, 0.925, 1, 0.008); manchas(12, 0.22); ruido(900, 0.14, 0.008); });
  en('medRev', () => { R('#d6cab4', 0, 0, 1, 1); manchas(18, 0.2); for (let i = 0; i < 9; i++) { const a = rng(), h = 0.2 + rng() * 0.7, g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, `rgba(70,60,46,${0.08 + rng() * 0.1})`); g.addColorStop(1, 'rgba(70,60,46,0)'); x.fillStyle = g; x.fillRect(a, 0, 0.01 + rng() * 0.03, h); } ruido(1300, 0.13, 0.008); });
  en('grava', () => { R('#a39e94', 0, 0, 1, 1); ruido(5200, 0.32, 0.012); manchas(7, 0.16); });
  en('ladriC', () => { R('#f4f1ec', 0, 0, 1, 1); const nf = 46, nc = 13; for (let i = 0; i < nf; i++) for (let j = -1; j < nc; j++) { const v = 222 + ((i * 7 + j * 13) % 9) * 3; R(`rgb(${v},${v},${v})`, (j + (i % 2) * 0.5) / nc + 0.002, i / nf + 0.0022, 1 / nc - 0.0052, 1 / nf - 0.0056); } });      // ladrillo claro: en gris, se tiñe con el color de la ficha
  en('mampo', () => { const q = azar(911), n = 9, m = 13; R('#c9bfae', 0, 0, 1, 1); for (let k = 0; k < 2; k++) for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) { const a = (j + 0.5 + (i % 2) * 0.5 + (q() - 0.5) * 0.5) / n, b = (i + 0.5 + (q() - 0.5) * 0.5) / m, r = (k ? 0.24 : 0.44) + q() * 0.16, v = 178 + q() * 62, t = q(), an = q() * 6.28, L = Array.from({ length: 7 }, (_, z) => { const d = an + z / 7 * 6.28, e = 0.8 + q() * 0.4; return [Math.cos(d) * r * e / n * 1.05, Math.sin(d) * r * e / m * 1.05]; }); if (k && t < 0.45) continue; for (const X of [-1, 0, 1]) for (const Y of [-1, 0, 1]) { if (Math.abs(a + X - 0.5) > 0.6 || Math.abs(b + Y - 0.5) > 0.6) continue; for (const [s, c] of [[1.12, 'rgba(70,58,44,0.4)'], [1, `rgb(${v | 0},${v * (0.93 + t * 0.05) | 0},${v * (0.8 + t * 0.14) | 0})`]]) { x.fillStyle = c; x.beginPath(); L.forEach((p, z) => x[z ? 'lineTo' : 'moveTo'](a + X + p[0] * s, b + Y + p[1] * s)); x.closePath(); x.fill(); } } } });      // mampostería: piedra menuda de cualquier forma; en claro, se tiñe con la ficha
  en('rasilla', () => { R('#8d6a55', 0, 0, 1, 1); for (let i = 0; i < 12; i++) for (let j = 0; j < 12; j++) { const f = 0.88 + rng() * 0.22; R(`rgb(${176 * f | 0},${112 * f | 0},${84 * f | 0})`, j / 12 + 0.004, i / 12 + 0.004, 1 / 12 - 0.008, 1 / 12 - 0.008); } manchas(9, 0.2); });
  en('teja', () => {      // 14 canales en 3,3 m; las hiladas, algo movidas
    for (let j = 0; j < 14; j++) { const g = x.createLinearGradient(j / 14, 0, (j + 1) / 14, 0); g.addColorStop(0, '#4c382c'); g.addColorStop(0.25, '#a57f66'); g.addColorStop(0.5, '#c7a283'); g.addColorStop(0.75, '#957058'); g.addColorStop(1, '#463328'); x.fillStyle = g; x.fillRect(j / 14, 0, 1 / 14 + 0.002, 1); }
    for (let i = 0; i < 9; i++) for (let j = 0; j < 14; j++) { const d = rng() * 0.02; R('rgba(40,20,10,0.5)', j / 14, i / 9 + d, 1 / 14, 0.012); const q = rng(); R(q < 0.4 ? `rgba(60,40,28,${rng() * 0.3})` : q < 0.75 ? `rgba(226,196,160,${rng() * 0.3})` : `rgba(196,110,70,${rng() * 0.3})`, j / 14, i / 9 + d + 0.012, 1 / 14, 1 / 9 - 0.012); } });
  en('liso', () => { R('#f4f2ec', 0, 0, 1, 1); ruido(300, 0.05, 0.01); });
  for (const [n, a, b] of [['toldoR', '#9e2f2a', '#ece6d8'], ['toldoV', '#2d5a45', '#ece6d8'], ['toldoA', '#c9a23a', '#ece6d8']]) en(n, () => { for (let i = 0; i < 8; i++) R(i % 2 ? b : a, i / 8, 0, 0.126, 1); R('rgba(0,0,0,0.12)', 0, 0.86, 1, 0.14); });
  en('toldoL', () => { R('#efece4', 0, 0, 1, 1); for (let i = 0; i < 24; i++) R('rgba(40,40,36,0.10)', i / 24, 0, 0.012, 1); R('rgba(0,0,0,0.14)', 0, 0.86, 1, 0.02); manchas(5, 0.12); });
  en('metal', () => { R('#8e9397', 0, 0, 1, 1); R('rgb(0,110,190)', 0, 0, 1, 1, xr); });
  const barras = (n, an, col, arriba, abajo) => { x.clearRect(0, 0, 1, 1); R(col, 0, 0, 1, arriba); R(col, 0, 1 - abajo - 0.05, 1, abajo); for (let i = 0; i < n; i++) R(col, (i + 0.5) / n - an / 2, 0, an, 1); R('rgb(0,120,0)', 0, 0, 1, 1, xr); };
  en('reja', () => barras(16, 0.026, '#f2f2f0', 0.06, 0.05)); en('barrotes', () => { barras(14, 0.022, '#f2f2f0', 0.05, 0.05); for (const y of [0.3, 0.62]) R('#f2f2f0', 0, y, 1, 0.022); });
  en('rejaV', () => { barras(9, 0.034, '#f2f2f0', 0.04, 0.04); for (const y of [0.33, 0.64]) R('#f2f2f0', 0, y, 1, 0.03); });
  en('rejaB', () => { R('#eceae4', 0, 0, 1, 1); R('rgba(0,0,0,0.25)', 0, 0.985, 1, 0.015); manchas(5, 0.12); });
  en('vidrioB', () => { const g = x.createLinearGradient(0, 0, 0.3, 1); g.addColorStop(0, '#a9bcc4'); g.addColorStop(1, '#7f949c'); x.fillStyle = g; x.fillRect(0, 0, 1, 1); R('#c9ccce', 0, 0, 1, 0.045); R('#b8bcbe', 0, 0.94, 1, 0.06); R('rgba(255,255,255,0.4)', 0.496, 0, 0.008, 1); R('rgb(0,30,150)', 0, 0.045, 1, 0.895, xr); });
  en('celosia', () => { R('#e6e0d2', 0, 0, 1, 1); for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) { R('rgba(30,26,22,0.75)', (i + 0.14) / 6, (j + 0.14) / 6, 0.12, 0.12); } });
  en('puertaM', () => { R('#cfd0cc', 0, 0, 1, 1); R('rgba(0,0,0,0.4)', 0.02, 0.01, 0.96, 0.012); for (const b of [0.1, 0.55]) { R('rgba(0,0,0,0.12)', 0.1, b, 0.8, 0.36); R('rgba(255,255,255,0.18)', 0.12, b + 0.012, 0.76, 0.33); } R('#77797a', 0.84, 0.5, 0.05, 0.03); R('rgb(0,130,40)', 0, 0, 1, 1, xr); });
  en('aire', () => { R('#dcdcd6', 0, 0, 1, 1); x.fillStyle = '#4c5054'; x.beginPath(); x.arc(0.42, 0.5, 0.33, 0, 7); x.fill(); x.strokeStyle = '#8d9296'; x.lineWidth = 0.016; for (let i = 1; i < 7; i++) { x.beginPath(); x.arc(0.42, 0.5, 0.048 * i, 0, 7); x.stroke(); } R('rgba(0,0,0,0.2)', 0.8, 0.1, 0.01, 0.8); });
  en('chapa', () => { for (let j = 0; j < 12; j++) { const g = x.createLinearGradient(j / 12, 0, (j + 1) / 12, 0); g.addColorStop(0, '#b9bbb8'); g.addColorStop(0.45, '#e6e7e4'); g.addColorStop(0.55, '#e6e7e4'); g.addColorStop(1, '#a4a6a4'); x.fillStyle = g; x.fillRect(j / 12, 0, 1 / 12 + 0.002, 1); } R('rgba(0,0,0,0.25)', 0, 0.5, 1, 0.006); manchas(8, 0.12); });
  // planta baja
  en('frente', () => { R('#8c867a', 0, 0, 1, 1); for (let i = 0; i < 9; i++) for (let j = 0; j < 4; j++) { const v = 180 + rng() * 22; R(`rgb(${v | 0},${v * 0.96 | 0},${v * 0.9 | 0})`, j / 4 + 0.002, i / 9 + 0.002, 0.246, 1 / 9 - 0.004); } ruido(900, 0.08, 0.006); manchas(8, 0.1); });
  en('aplacado', () => { R('#6f6a62', 0, 0, 1, 1); for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) { const v = 206 + rng() * 14; R(`rgb(${v | 0},${v * 0.985 | 0},${v * 0.95 | 0})`, j / 3 + 0.0015, i / 6 + 0.0015, 1 / 3 - 0.003, 1 / 6 - 0.003); } ruido(2600, 0.1, 0.005); manchas(10, 0.1); });
  en('sillar', () => { R('#94897a', 0, 0, 1, 1); let y = 0; while (y < 1) { const h = 0.05 + rng() * 0.05; let a = -rng() * 0.1; while (a < 1) { const w = 0.07 + rng() * 0.13, f = 0.88 + rng() * 0.18, q = [206, 194, 170].map(v => Math.min(240, v * f) | 0); x.fillStyle = `rgb(${q})`; x.beginPath(); x.roundRect(a + 0.003, y + 0.003, w - 0.006, h - 0.006, 0.012); x.fill(); a += w; } y += h; } manchas(18, 0.2); ruido(2600, 0.2, 0.007); });
  const SOMBRA = 'rgba(20,16,12,0.5)';
  for (const [n, col] of [['portal0', '#5a3d26'], ['portal1', '#4b5254']]) en(n, () => { R('#cfc8ba', 0, 0, 1, 1); R(SOMBRA, 0.28, 0.2, 0.44, 0.76); R(col, 0.3, 0.22, 0.4, 0.74); cristal(0.33, 0.24, 0.34, 0.12, 0); for (const a of [0.33, 0.515]) { cristal(a, 0.4, 0.155, 0.4, 0); } });
  // puerta de casa, entera: de tablero y con cuarterones, o con reja y cristal
  en('puerta0', () => { R('#6a4729', 0, 0, 1, 1); for (let i = 0; i < 40; i++) R(`rgba(30,16,6,${rng() * 0.12})`, rng(), 0, 0.004 + rng() * 0.008, 1); R('#3b2614', 0.492, 0, 0.016, 1); R('#4b3018', 0, 0.2, 1, 0.02); cristal(0.05, 0.03, 0.9, 0.155, 0); for (const y of [0.05, 0.1, 0.15]) R('#1c1c1c', 0.05, y, 0.9, 0.006); for (const a of [0.06, 0.55]) for (const [b, h] of [[0.26, 0.3], [0.61, 0.32]]) { R('rgba(20,10,4,0.5)', a, b, 0.39, h); R('#74502f', a + 0.02, b + 0.012, 0.35, h - 0.02); R('rgba(255,220,170,0.12)', a + 0.02, b + 0.012, 0.35, 0.006); } R('#c2a558', 0.54, 0.56, 0.03, 0.02); R('rgb(0,150,0)', 0, 0.2, 1, 0.8, xr); });
  en('puerta1', () => { R('#d8d6d0', 0, 0, 1, 1); cristal(0.06, 0.04, 0.41, 0.9, 0.8, 1); cristal(0.53, 0.04, 0.41, 0.9, 0.8, 1); for (const a of [0.06, 0.53]) { for (let i = 1; i < 5; i++) R('#d8d6d0', a + 0.41 * i / 5, 0.04, 0.012, 0.9); for (const y of [0.32, 0.66]) R('#d8d6d0', a, y, 0.41, 0.014); } R('#77797a', 0.5, 0.52, 0.03, 0.05); });
  en('cochera', () => { R('#7a5a3c', 0, 0, 1, 1); for (let i = 0; i < 7; i++) { R('rgba(30,18,8,0.55)', 0, i / 7, 1, 0.01); for (let j = 0; j < 4; j++) { R('rgba(30,18,8,0.3)', 0.03 + j * 0.24, i / 7 + 0.028, 0.215, 0.09); R('rgba(255,230,190,0.10)', 0.035 + j * 0.24, i / 7 + 0.034, 0.205, 0.08); } } ruido(500, 0.08, 0.01); R('rgb(0,170,0)', 0, 0, 1, 1, xr); });
  en('persiana', () => { R('#b9bcba', 0, 0, 1, 1); R('rgb(0,130,90)', 0, 0, 1, 1, xr); for (let y = 0; y < 1; y += 0.034) { R('rgba(20,22,24,0.35)', 0, y, 1, 0.006); R('rgba(255,255,255,0.22)', 0, y + 0.007, 1, 0.006); R('rgba(20,22,24,0.10)', 0, y + 0.02, 1, 0.012); } manchas(10, 0.16); R('#7e8180', 0, 0.96, 1, 0.04); });
  en('porton', () => { for (let j = 0; j < 20; j++) { R(j % 2 ? '#c9ccc9' : '#b4b7b4', j / 20, 0, 0.051, 1); R('rgba(0,0,0,0.25)', j / 20, 0, 0.004, 1); } R('rgba(0,0,0,0.4)', 0.498, 0, 0.004, 1); for (const y of [0, 0.5, 0.98]) R('#9b9e9b', 0, y, 1, 0.02); R('rgb(0,130,70)', 0, 0, 1, 1, xr); manchas(9, 0.14); });
  // hojas de las macetas, recortadas
  for (const [n, flor] of [['hojas', 0], ['hojas2', 1]]) en(n, () => { x.clearRect(0, 0, 1, 1); for (let i = 0; i < 620; i++) { const a = 0.5 + (rng() - 0.5) * (0.5 + rng() * 0.45), b = 0.98 - rng() * (0.9 - Math.abs(a - 0.5) * 0.9), v = 0.55 + rng() * 0.6, q = [70 * v, 104 * v, 48 * v]; x.save(); x.translate(a, b); x.rotate(rng() * TAU); x.fillStyle = `rgb(${q.map(t => t | 0)})`; x.beginPath(); x.ellipse(0, 0, 0.035 + rng() * 0.02, 0.012 + rng() * 0.008, 0, 0, TAU); x.fill(); x.restore(); if (flor && rng() < 0.2) { x.fillStyle = ['#b8303a', '#d2566e', '#e9e2dc'][rng() * 2.3 | 0]; x.beginPath(); x.arc(a, b, 0.014 + rng() * 0.014, 0, TAU); x.fill(); } } });
  // para las fachadas leídas de foto: azulejo claro, que se tiñe, y balaustres
  en('azulejo', () => { R('#c9c6be', 0, 0, 1, 1); for (let i = 0; i < 20; i++) for (let j = 0; j < 22; j++) { const v = 228 + rng() * 20 | 0; R(`rgb(${v},${v - 1},${v - 5})`, j / 22 + 0.002, i / 20 + 0.0022, 1 / 22 - 0.004, 1 / 20 - 0.0044); } R('rgb(0,120,0)', 0, 0, 1, 1, xr); manchas(5, 0.08); });
  en('balaustre', () => { x.clearRect(0, 0, 1, 1); R('#f2f2f0', 0, 0, 1, 0.14); R('#f2f2f0', 0, 0.88, 1, 0.12); for (let i = 0; i < 9; i++) { const a = (i + 0.5) / 9; x.fillStyle = '#f2f2f0'; for (const [y, h, w] of [[0.12, 0.12, 0.026], [0.22, 0.2, 0.02], [0.38, 0.4, 0.036], [0.76, 0.14, 0.028]]) { x.beginPath(); x.ellipse(a, y + h / 2, w, h / 2 + 0.03, 0, 0, TAU); x.fill(); } } });
  return { c, r };
}
// color medio (lineal) de cada pieza de pared del atlas: para teñirla y que salga justo el color de la ficha
function mideCeldas(at) { const c = lienzo(24, 24), x = c.getContext('2d', { willReadFrequently: true }), U = at.width / COLS, o = {}; x.imageSmoothingQuality = 'high'; for (const n of ['yeso', 'mampo', 'piedra', 'sillar', 'aplacado', 'azulejo', 'chapa', 'lamas', 'lamasV', 'persiana', 'porton', 'cochera', 'puerta0', 'puerta1', 'puertaM', 'aire', 'metal', 'celosia']) { const [a, b, w, h] = CEL[n]; x.fillStyle = '#fff'; x.fillRect(0, 0, 24, 24); x.drawImage(at, a * U + 2, b * U + 2, w * U - 4, h * U - 4, 0, 0, 24, 24); const D = x.getImageData(0, 0, 24, 24).data, s = [0, 0, 0]; for (let i = 0; i < D.length; i += 4) for (let q = 0; q < 3; q++) s[q] += lin1(D[i + q] / 255); o[n] = s.map(v => v / 576); } return o; }

// ---------- pila de texturas de lejos: un hueco entero por capa, dibujado con las piezas del atlas ----------
// En rgb va lo que tiene color propio (carpintería, cristal, forja) y en el canal alfa cuánta pared hay y con qué luz: así al reducirse la imagen el color sale bien. Aparte, el cristal.
function pintaCapas(n, atlas, avisa) {
  const c = lienzo(n, n), x = c.getContext('2d', { willReadFrequently: true }), m = lienzo(n, n), y = m.getContext('2d', { willReadFrequently: true }), N = CAPA.nCapas, D = new Uint8Array(n * n * 4 * N), G = new Uint8Array(n * n * N), U = atlas.width / COLS, L = new Float32Array(256).map((_, i) => lin1(i / 255)), med = [];
  let H = PISO; const rng = azar(99);
  const X = a => (a / MOD + 0.5) * n, Y = b => n - b / H * n;      // metros desde el centro del hueco y desde el suelo del piso
  const F = (col, a, b, a1, b1) => { x.fillStyle = col; x.fillRect(X(a), Y(b1), X(a1) - X(a), Y(b) - Y(b1)); }, M = (col, a, b, a1, b1) => { y.fillStyle = col; y.fillRect(X(a), Y(b1), X(a1) - X(a), Y(b) - Y(b1)); };
  const cosa = (col, ...q) => { F(col, ...q); M('#000', ...q); }, foto = (cel, a, b, a1, b1, vid = 0, rec = [0, 0, 1, 1]) => { const [cx, cy, w, h] = CEL[cel]; x.drawImage(atlas, (cx + w * rec[0]) * U, (cy + h * rec[1]) * U, w * U * (rec[2] - rec[0]), h * U * (rec[3] - rec[1]), X(a), Y(b1), X(a1) - X(a), Y(b) - Y(b1)); M(vid ? '#0f0' : '#000', a, b, a1, b1); };
  const pared = (cel = 'yeso') => { const [cx, cy, w, h] = CEL[cel]; x.drawImage(atlas, cx * U + 2, cy * U + 2, w * U - 4, h * U - 4, 0, 0, n, n); y.fillStyle = '#f00'; y.fillRect(0, 0, n, n); };
  const guarda = (k, modo) => {
    const A = x.getImageData(0, 0, n, n).data, B = y.getImageData(0, 0, n, n).data, o = k * n * n; let s0 = 0, s1 = 0, s2 = 0, s3 = 0;
    for (let f = 0; f < n; f++) for (let q = 0; q < n; q++) { const i = ((n - 1 - f) * n + q) * 4, d = o + f * n + q, w = modo ? 1 : B[i] / 255, l = L[A[i]] * 0.3 + L[A[i + 1]] * 0.55 + L[A[i + 2]] * 0.15; const e = 1 - w; for (let t = 0; t < 3; t++) D[d * 4 + t] = e > 0.98 ? A[i + t] : e < 0.02 ? 0 : A[i + t] * Math.pow(e, 0.45); D[d * 4 + 3] = l * w * 255; G[d] = B[i + 1]; s0 += L[A[i]] * e; s1 += L[A[i + 1]] * e; s2 += L[A[i + 2]] * e; s3 += l * w; }
    const t = n * n; med[k] = [s0 / t, s1 / t, s2 / t, s3 / t]; if (modo) { const v = s3 / t, f = 0.5 / v; for (let i = 0; i < t; i++) D[(o + i) * 4 + 3] = Math.min(255, D[(o + i) * 4 + 3] * f); }      // cubiertas: la media, a la mitad
  };
  const hueco = (w, b, h) => { F('rgba(40,32,24,0.30)', -w / 2 - 0.03, b - 0.02, w / 2 + 0.03, b + h + 0.03); };
  const persiana = (w, b, h, lev, pc) => { if (!lev) return; const a = b + h * (1 - [0, 0.34, 0.68, 1][lev]); foto('lamas', -w / 2 + 0.03, a, w / 2 - 0.03, b + h, 0, [0, 0, 1, h * [0, 0.34, 0.68, 1][lev] / 2.4]); x.globalCompositeOperation = 'multiply'; F(PERSIANAS[pc], -w / 2 + 0.03, a, w / 2 - 0.03, b + h); x.globalCompositeOperation = 'source-over'; F('rgba(0,0,0,0.35)', -w / 2 + 0.03, b + h - 0.12, w / 2 - 0.03, b + h); };
  const T = [() => { pared(); guarda(0); }];
  for (let pc = 0; pc < 2; pc++) for (let lev = 0; lev < 4; lev++) T.push(() => {
    const k = pc * 4 + lev; pared(); hueco(1.25, 0.95, 1.35); foto('vent' + lev, -0.625, 0.95, 0.625, 2.3, 1); F('rgba(10,10,12,0.45)', -0.625, 2.16, 0.625, 2.3); persiana(1.25, 0.95, 1.35, lev, pc); cosa('#cfcabd', -0.7, 0.87, 0.7, 0.95); F('rgba(30,24,18,0.35)', -0.7, 0.8, 0.7, 0.87); guarda(CAPA.ven + k);
    for (let tb = 0; tb < 4; tb++) {      // 0 balcón suelto de forja, 1 corrido de barrotes, 2 corrido de obra, 3 corrido de vidrio
      pared(); const an = tb ? MOD / 2 : 1.17; F('rgba(24,20,16,0.42)', -an, 2.5, an, 2.98); F('rgba(24,20,16,0.16)', -an, 0, an, 2.5); foto('balc' + lev, -0.85, 0.02, 0.85, 2.22, 1); F('rgba(10,10,12,0.5)', -0.85, 2.02, 0.85, 2.22); persiana(1.7, 0.02, 2.2, lev, pc);
      if (tb < 2) { const col = tb ? '#d9d8d3' : '#2b2d2f', p = tb ? 22 : 16; for (let i = 0; i <= p; i++) cosa(col, -an + 2 * an * i / p - 0.012, 0.05, -an + 2 * an * i / p + 0.012, 1.0); cosa(col, -an, 0.97, an, 1.03); }
      else if (tb === 2) { F('#dedad0', -an, 0, an, 1.03); M('#f00', -an, 0, an, 1.03); F('rgba(255,255,255,0.5)', -an, 0.98, an, 1.03); }
      else { foto('vidrioB', -an, 0.05, an, 1.03, 0); }
      cosa('#c9c4b8', -an, 0, an, 0.08); F('rgba(20,16,12,0.35)', -an, 2.92, an, 3.0); guarda(CAPA.bal + tb * 8 + k);
    }
  });
  const bajo = (t, f) => T.push(() => { H = PB; pared(); F('rgba(60,50,40,0.18)', -MOD, 0, MOD, 0.55); f(); guarda(CAPA.bajo + t - PBL); H = PISO; });
  const reja = (a, b, a1, b1) => { for (let i = 0; i <= 9; i++) cosa('#33363a', a + (a1 - a) * i / 9 - 0.012, b, a + (a1 - a) * i / 9 + 0.012, b1); for (const v of [0.02, 0.5, 0.98]) cosa('#33363a', a, b + (b1 - b) * v - 0.012, a1, b + (b1 - b) * v + 0.012); };
  const obra = () => { x.drawImage(atlas, CEL.frente[0] * U, CEL.frente[1] * U, 2 * U, 2 * U, 0, 0, n, n); M('#000', -MOD, 0, MOD, PB); };
  bajo(PBL, () => {}); bajo(VREJA, () => { hueco(1.05, 0.95, 1.35); foto('vent0', -0.52, 0.95, 0.52, 2.3, 1); reja(-0.55, 0.92, 0.55, 2.34); });
  bajo(PCASA, () => { hueco(1.15, 0, 2.3); foto('puerta0', -0.575, 0, 0.575, 2.3); F('rgba(10,8,6,0.4)', -0.575, 2.16, 0.575, 2.3); }); bajo(COCH, () => { hueco(2.5, 0, 2.4); foto('cochera', -1.25, 0, 1.25, 2.4); F('rgba(10,8,6,0.45)', -1.25, 2.2, 1.25, 2.4); });
  bajo(PERS, () => { hueco(2.5, 0, 2.8); foto('persiana', -1.25, 0, 1.25, 2.8); F('rgba(10,8,6,0.45)', -1.25, 2.6, 1.25, 2.8); });
  for (const t of [LOCA, LOCB]) bajo(t, () => { obra(); cosa('#1c1f22', -1.37, 0, 1.37, 2.88); foto('vent2', -1.3, 0.5, 0.3, 2.8, 1); foto('vent2', 0.4, 0.1, 1.3, 2.8, 1); F('rgba(18,17,16,0.45)', -1.37, 0, 1.37, 2.88); cosa(t === LOCA ? '#e8e4da' : '#4a4d4f', -1.37, 2.9, 1.37, 3.5); });
  bajo(PORTAL, () => { obra(); cosa('#17191b', -0.75, 0, 0.75, 2.62); foto('puerta0', -0.7, 0, 0.7, 2.5, 0, [0, 0.2, 1, 1]); F('rgba(10,10,12,0.35)', -0.75, 0, 0.75, 2.62); });
  bajo(OFI, () => { obra(); for (const a of [-1.3, 0.04]) { foto('vent1', a, 0.6, a + 1.26, 2.9, 1); } });
  bajo(ARCO, () => { obra(); const w = 1.05; x.fillStyle = '#2a2724'; x.beginPath(); x.moveTo(X(-w), Y(0)); x.lineTo(X(-w), Y(2.2)); x.ellipse(X(0), Y(2.2), X(w) - X(0), Y(0) - Y(w), 0, Math.PI, 0); x.lineTo(X(w), Y(0)); x.fill(); });
  bajo(LOCC, () => { obra(); cosa('#2a2c2e', -1.37, 0, 1.37, 2.88); F('#a89678', -1.3, 0.5, 0.3, 2.8); F('#9d8b6d', 0.4, 0.1, 1.3, 2.8); cosa('#8f918f', -1.37, 2.9, 1.37, 3.5); });
  bajo(PTEC, () => { obra(); foto('puertaM', -0.9, 0, 0, 2.05); foto('puertaM', 0.4, 0.5, 1.0, 1.25); });
  for (const [k, cel] of [[CAPA.ciega, 'medRev'], [CAPA.ciega + 1, 'medLad'], [CAPA.ciega + 2, 'medianera']]) T.push(() => { pared(cel); y.fillStyle = '#000'; y.fillRect(0, 0, n, n); guarda(k); });
  T.push(() => { pared(); guarda(CAPA.nave); }, () => { pared(); foto('porton', -1.6, 0, 1.6, 3); guarda(CAPA.porton); }, () => { pared('sillar'); y.fillStyle = '#000'; y.fillRect(0, 0, n, n); guarda(CAPA.piedra); });
  for (const [k, cel] of [[CAPA.teja, 'teja'], [CAPA.baldosa, 'rasilla'], [CAPA.grava, 'grava'], [CAPA.chapa, 'chapa']]) T.push(() => { pared(cel); guarda(k, 1); });
  return { T, D, G, med };
}

// ---------- acumuladores de vértices en matrices que crecen ----------
class Lejana {      // malla de lejos: posición, normal, (metros a lo largo, metros de alto), color y cuatro enteros: pieza, sorteo, clase y ancho en cm
  constructor(n = 60000) { this.n = this.i = 0; this.bj = 0; this.reserva(n); this.ix = new Uint32Array(n * 2); }
  reserva(n) { const c = (T, k, a) => { const b = new T(n * k); if (a) b.set(a); return b; }; this.p = c(Float32Array, 3, this.p); this.nm = c(Int8Array, 4, this.nm); this.u = c(Float32Array, 2, this.u); this.c = c(Uint8Array, 4, this.c); this.a = c(Uint16Array, 4, this.a); this.o = c(Uint32Array, 1, this.o); this.cabe = n; }
  hueco(v, k) { if (this.n + v > this.cabe) this.reserva(Math.max(this.cabe * 2, this.n + v)); if (this.i + k > this.ix.length) { const b = new Uint32Array(Math.max(this.ix.length * 2, this.i + k)); b.set(this.ix); this.ix = b; } }
  v(x, y, z, nx, ny, nz, u, w, col, a0, a1, a2, a3) {
    const n = this.n++, q = n * 3, r = n * 4; this.p[q] = x; this.p[q + 1] = y; this.p[q + 2] = z; this.nm[r] = nx * 127; this.nm[r + 1] = ny * 127; this.nm[r + 2] = nz * 127; this.u[n * 2] = u; this.u[n * 2 + 1] = w;
    this.c[r] = col[0]; this.c[r + 1] = col[1]; this.c[r + 2] = col[2]; this.a[r] = a0; this.a[r + 1] = a1; this.a[r + 2] = a2; this.a[r + 3] = a3; this.o[n] = this.bj; return n;
  }
  tri(a, b, c) { this.ix[this.i++] = a; this.ix[this.i++] = b; this.ix[this.i++] = c; }
}
class Malla {      // malla de cerca (de ciudad.js). Lo que vuela de la pared va aparte: es lo único que da sombra (la de la pared la da la malla de lejos)
  constructor(n = 90000) { this.cabe = 0; this.reserva(n); this.i0 = new Uint32Array(n * 2); this.i1 = new Uint32Array(n * 2); this.vacia(0, 0); this.t = [1, 1, 1]; this.f = null; this.q = null; this.mu = null; this.vuela = false; this.k = 0; }
  vacia(ox, oz) { this.n = this.m0 = this.m1 = 0; this.ox = ox; this.oz = oz; }
  reserva(n) { const c = (T, k, a) => { const b = new T(n * k); if (a) b.set(a); return b; }; this.p = c(Float32Array, 3, this.p); this.nm = c(Int8Array, 4, this.nm); this.u = c(Uint16Array, 2, this.u); this.c = c(Uint8Array, 4, this.c); this.cr = c(Int16Array, 4, this.cr); this.pk = c(Uint16Array, 1, this.pk); this.cabe = n; }
  cuad(a, b, c, d, uv) {
    if (this.n + 4 > this.cabe) this.reserva(this.cabe * 2);
    const ax = b[0] - a[0], ay = b[1] - a[1], az = b[2] - a[2], bx = d[0] - a[0], by = d[1] - a[1], bz = d[2] - a[2];
    let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx, L = Math.hypot(nx, ny, nz); if (L < 1e-6) { const cx = c[0] - b[0], cy = c[1] - b[1], cz = c[2] - b[2]; nx = ay * cz - az * cy; ny = az * cx - ax * cz; nz = ax * cy - ay * cx; L = Math.hypot(nx, ny, nz) || 1; } L = 127 / L; const o = this.n; nx *= L; ny *= L; nz *= L;
    const f0 = this.f ? this.f[0] : 1, f1 = this.f ? this.f[1] : 1, t = this.t;
    for (let k = 0; k < 4; k++) {
      const V = k === 0 ? a : k === 1 ? b : k === 2 ? c : d, n = o + k, r = n * 4, f = 255 * (k > 1 ? f1 : f0);
      this.p[n * 3] = V[0] - this.ox; this.p[n * 3 + 1] = V[1]; this.p[n * 3 + 2] = V[2] - this.oz; this.nm[r] = nx; this.nm[r + 1] = ny; this.nm[r + 2] = nz;
      this.u[n * 2] = uv[k === 1 || k === 2 ? 2 : 0] * 65535; this.u[n * 2 + 1] = uv[k > 1 ? 3 : 1] * 65535;
      this.c[r] = Math.min(255, t[0] * f); this.c[r + 1] = Math.min(255, t[1] * f); this.c[r + 2] = Math.min(255, t[2] * f); this.c[r + 3] = 255;
      if (this.q) { const q = this.q[k]; this.cr[r] = q[0] * 1000; this.cr[r + 1] = q[1] * 1000; this.cr[r + 2] = q[2] * 1000; this.cr[r + 3] = q[3] * 1000; } else if (this.mu) { const m = this.mu, w = (V[0] - m.x) * m.tx - (V[2] - m.z) * m.ty, tt = w < 0 ? 0 : w > m.L ? m.L : w; this.cr[r] = Math.min(32, tt) * 1000; this.cr[r + 1] = Math.max(-3, Math.min(32, V[1] - m.y0 - (m.y1 - m.y0) * tt / m.L)) * 1000; this.cr[r + 2] = 50 + Math.min(40, m.L) * 10; this.cr[r + 3] = Math.min(32, m.top) * 1000; } else this.cr[r] = this.cr[r + 1] = this.cr[r + 2] = this.cr[r + 3] = 0;
      this.pk[n] = this.k;
    }
    this.n += 4; let I = this.vuela ? this.i1 : this.i0, m = this.vuela ? this.m1 : this.m0; if (m + 6 > I.length) { const b = new Uint32Array(I.length * 2); b.set(I); I = b; if (this.vuela) this.i1 = b; else this.i0 = b; }
    I[m] = o; I[m + 1] = o + 1; I[m + 2] = o + 2; I[m + 3] = o; I[m + 4] = o + 2; I[m + 5] = o + 3; if (this.vuela) this.m1 = m + 6; else this.m0 = m + 6;
  }
  caja(x0, y0, z0, x1, y1, z1, uv) {
    this.cuad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], uv); this.cuad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], uv);
    this.cuad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], uv); this.cuad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], uv); this.cuad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], uv);
  }
}
const uvDe = (n, e = 0.012) => { const [cx, cy, w, h] = CEL[n]; return [(cx + e) / COLS, 1 - (cy + h - e) / FILS, (cx + w - e) / COLS, 1 - (cy + e) / FILS]; };
const trozo = (uv, a, b, c, d) => [uv[0] + (uv[2] - uv[0]) * a, uv[1] + (uv[3] - uv[1]) * b, uv[0] + (uv[2] - uv[0]) * c, uv[1] + (uv[3] - uv[1]) * d];
const UV = {}; for (const n in CEL) UV[n] = uvDe(n); const LISO = trozo(UV.liso, 0, 0, 0.1, 0.5), LUNA = trozo(UV.liso, 0.45, 0.45, 0.55, 0.55);

// ---------- cristales con fondo (de ciudad.js): 1 tienda, 2 oficina, 3 portal; y 4, la ventana de una casa, que de noche se enciende o no ----------
const CARPINTERIA = [[0.17, 0.19, 0.2], [0.33, 0.22, 0.14], [0.14, 0.25, 0.2], [0.8, 0.79, 0.75], [0.2, 0.23, 0.32], [0.4, 0.13, 0.12]];
const GLSL_LUZ = 'vec3 luzCasa( float r ) { return mix( vec3( 1.0, 0.47, 0.15 ), r > 0.93 ? vec3( 0.62, 0.78, 1.0 ) : vec3( 1.0, 0.68, 0.36 ), fract( r * 7.0 ) ) * ( 0.6 + 0.4 * fract( r * 13.0 ) ); }';
const CRISTAL = {
  v0: 'attribute vec4 cristal;\nvarying vec2 vCp;\nflat varying vec2 vCz;\nvarying vec3 vCd;',
  v1: `vCp = cristal.xy * 0.001; vCz = cristal.zw * 0.001; vCd = vec3( 0.0, 0.0, 1.0 );
if ( vCz.x > 0.04 && vCz.x < 0.5 ) { vec3 dC = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz; vCd = vec3( dot( dC, vec3( normal.z, 0.0, - normal.x ) ), dC.y, 0.0 ); }
else if ( vCz.x > 0.5 && vCz.x < 29.5 ) { vec3 dC = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz - cameraPosition; vCd = vec3( dot( dC, vec3( normal.z, 0.0, - normal.x ) ), dC.y, - dot( dC, normal ) ); }`,
  f0: `precision highp sampler2DArray; uniform sampler2DArray tInt; uniform sampler2D tRot; uniform vec2 uCuarto; uniform float uNoche, uEnc;
${GLSL_HORARIO}
int claseC( float c, bool x ) { return x ? ( c > 16.5 ? 0 : 3 ) : c > 4.5 && c < 6.5 || c > 17.5 ? 3 : c > 1.5 && c < 2.5 ? 2 : 1; }
varying vec2 vCp;
flat varying vec2 vCz;
varying vec3 vCd;
float rotC = 0.0; vec4 rotT = vec4( 0.0 );
${GLSL_LUZ}
float azC( vec2 p ) { p = fract( p * vec2( 0.1031, 0.1137 ) ); p += dot( p, p.yx + 33.33 ); return fract( ( p.x + p.y ) * p.x * 7.13 ); }
float nzC( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( azC( i ), azC( i + vec2( 1.0, 0.0 ) ), f.x ), mix( azC( i + vec2( 0.0, 1.0 ) ), azC( i + 1.0 ), f.x ), f.y ); }
vec3 colC( float h ) { float k = fract( h * 5.3 ); vec3 c = k < 0.34 ? vec3( 0.62, 0.52, 0.38 ) : k < 0.56 ? vec3( 0.72, 0.7, 0.64 ) : k < 0.7 ? vec3( 0.5, 0.17, 0.11 ) : k < 0.82 ? vec3( 0.16, 0.28, 0.42 ) : k < 0.92 ? vec3( 0.2, 0.34, 0.2 ) : vec3( 0.66, 0.48, 0.16 ); return c * ( 0.4 + 0.6 * fract( h * 17.0 ) ); }`,
  // rótulos: la letra sale de su lámina; con .6 la letra va suelta sobre la pared y con .3 se enciende de noche
  map: `if ( vCz.x > 29.5 && vCz.x < 30.95 ) {
  float aR = texture2D( tRot, vCp / 32.0 ).r, mR = fract( vCz.x ); int nR = int( vCz.y * 1000.0 + 0.5 ); vec3 ti = pow( vec3( nR >> 10, ( nR >> 5 ) & 31, nR & 31 ) / 31.0, vec3( 2.2 ) );
  if ( mR > 0.45 && aR < 0.42 ) discard; rotT = vec4( ti, mR > 0.45 ? 1.0 : smoothstep( 0.25, 0.7, aR ) ); rotC = mR > 0.2 && mR < 0.45 ? 1.0 : mR < 0.2 ? 0.45 * smoothstep( 0.25, 0.7, aR ) : 0.0;
  { int rC = int( mR * 1000.0 + 0.5 ); rC -= rC >= 590 ? 600 : rC >= 440 ? 450 : rC >= 290 ? 300 : 0; if ( rC > 0 ) rotC *= abreC( rC / 20, float( rC % 20 ) ); }      // cerrado, el rótulo se apaga
} else {
#include <map_fragment>
}`,
  f1: `if ( vCz.x > 30.95 ) totalEmissiveRadiance += diffuseColor.rgb * ( 0.35 + 2.2 * uNoche ); else if ( vCz.x > 29.5 ) totalEmissiveRadiance += diffuseColor.rgb * rotC * ( 0.1 + 0.95 * uNoche ) / ( 0.75 + 0.9 * dot( diffuseColor.rgb, vec3( 0.33 ) ) );
else if ( vCz.x > 9.5 ) ${GLSL_LOCAL}
else if ( vCz.x >= 4.0 ) {      // ventana de casa: detrás del cristal hay un cuarto, con su visillo, sus cortinas o su estor
  float viC = 1.0 - smoothstep( 0.2, 0.34, roughnessFactor );
  if ( viC > 0.01 ) {
    float rC = vCz.x - 4.0, sC = vCz.y, luC = smoothstep( 0.0, 0.04, uEnc - rC ), hw = vCp.y > 9.0 ? 0.85 : 0.625, yV = vCp.y > 9.0 ? vCp.y - 10.0 : vCp.y, a1 = fract( sC * 11.3 ), a2 = fract( sC * 47.7 ), a3 = fract( sC * 193.1 ), a4 = fract( sC * 71.9 );
    vec3 dC = normalize( vCd ), iC = 1.0 / max( abs( dC ), vec3( 1e-4 ) ), luz = luzCasa( sC ) * uNoche * 2.3; float W = 3.0 + a1, H = 2.62, D = 2.8 + a2; vec3 q0 = vec3( vCp.x + W * ( 0.35 + 0.3 * a3 ), yV, 0.0 );
    float tx = ( dC.x > 0.0 ? W - q0.x : q0.x ) * iC.x, ty = ( dC.y > 0.0 ? H - q0.y : q0.y ) * iC.y, tz = D * iC.z, tC = min( tz, min( tx, ty ) ), lamp = 0.0; vec3 h = q0 + dC * tC, pared = mix( vec3( 0.7, 0.66, 0.58 ), mix( vec3( 0.5, 0.6, 0.6 ), vec3( 0.68, 0.5, 0.36 ), a2 ), a1 * 0.7 ), col;
    if ( ty <= tC ) { if ( dC.y > 0.0 ) { col = vec3( 0.72 ); lamp = smoothstep( 0.24, 0.18, length( h.xz - vec2( W, D ) * 0.5 ) ); } else col = mix( vec3( 0.34, 0.21, 0.12 ), vec3( 0.46, 0.42, 0.37 ), step( 0.5, a3 ) ); }
    else if ( tx <= tC ) { col = pared * 0.86; if ( h.y < 2.1 && h.z > 1.0 && h.z < 2.5 && a4 > 0.4 ) col = mix( vec3( 0.3, 0.18, 0.1 ), vec3( 0.7, 0.68, 0.64 ), step( 0.7, a1 ) ) * ( 1.0 - 0.6 * step( abs( h.z - 1.75 ), 0.012 ) ); }
    else { col = pared; float u = h.x - W * ( 0.3 + 0.4 * a4 ); if ( a1 < 0.45 && h.y < 2.03 && abs( u ) < 0.42 ) col = vec3( 0.42, 0.27, 0.15 ) * ( 1.0 - 0.35 * step( 0.36, abs( u ) ) ); else if ( a1 >= 0.45 && abs( u ) < 0.45 && abs( h.y - 1.65 ) < 0.28 ) col = abs( u ) > 0.4 || abs( h.y - 1.65 ) > 0.24 ? vec3( 0.12, 0.08, 0.05 ) : colC( a3 ); if ( h.y < 0.85 && a2 > 0.4 && abs( h.x - W * 0.5 ) < 0.95 ) col = colC( a2 * 3.1 ) * 0.8; }
    vec3 dentro = col * ( uCuarto.x * ( 0.05 + 0.42 * exp( - h.z * 0.7 ) ) + luC * luz * ( 0.35 + 0.5 * exp( - 0.35 * distance( h, vec3( W * 0.5, H, D * 0.5 ) ) ) ) ) + lamp * luC * luz * 2.0;
    float px = vCp.x + dC.x * iC.z * 0.1, k = floor( a4 * 8.0 ), pl = 0.8 + 0.2 * sin( px * 41.0 + 2.0 * sin( px * 9.0 + a1 * 6.0 ) ), ab = hw * ( 0.42 + 0.5 * a3 ), caido = smoothstep( ab, ab + 0.04, abs( px ) ), ca = 0.0; vec3 cu = vec3( 0.8, 0.78, 0.72 ) * pl;
    if ( k > 0.5 && k < 3.5 ) ca = 0.5 + 0.3 * pl; else if ( k > 3.5 && k < 5.5 ) { ca = mix( 0.62, 0.96, caido ); cu = mix( cu, mix( vec3( 0.62, 0.55, 0.42 ), colC( a2 ), step( 0.55, a1 ) ) * pl, caido ); } else if ( k > 5.5 && k < 6.5 ) { ca = 0.94 * caido; cu = mix( vec3( 0.62, 0.55, 0.42 ), colC( a2 ), step( 0.5, a1 ) ) * pl; } else if ( k > 6.5 ) { ca = 0.93 * smoothstep( 0.0, 0.02, yV - ( hw > 0.7 ? 0.9 : 1.35 ) - 0.5 * a3 ); cu = mix( vec3( 0.78, 0.74, 0.64 ), vec3( 0.5, 0.52, 0.52 ), step( 0.6, a2 ) ); }
    float frC = 0.09 + 0.85 * pow( 1.0 - clamp( dC.z, 0.0, 1.0 ), 5.0 ); dentro = mix( dentro, cu * luC * luz * 0.55, ca );
    diffuseColor.rgb = mix( diffuseColor.rgb, mix( vec3( frC ), cu * 0.62 * vColor.rgb, ca ), viC ); metalnessFactor = mix( metalnessFactor, 1.0 - ca, viC ); roughnessFactor = mix( roughnessFactor, 0.07, viC ); totalEmissiveRadiance += dentro * ( 1.0 - frC ) * viC;
  }
}
else if ( vCz.x > 0.04 && vCz.x < 0.5 ) {      // suciedad: salpicado abajo, regueros desde arriba, esquinas gastadas y chorretones bajo los alféizares
  vec2 wC = vCd.xy; float n1 = nzC( wC * vec2( 2.1, 1.7 ) ), n2 = nzC( wC * vec2( 11.0, 7.0 ) ), sucio, esq = 0.0;
  if ( vCz.x > 0.47 ) { float bo = smoothstep( 0.17, 0.0, abs( abs( vCp.x ) - vCz.y ) ); sucio = exp( - 1.9 * vCp.y ) * ( 0.42 * bo * ( 0.45 + 0.75 * nzC( vec2( wC.x * 26.0, wC.y * 0.8 ) ) ) + 0.3 * smoothstep( 0.45, 0.9, nzC( vec2( wC.x * 17.0, wC.y * 0.5 ) ) ) * step( abs( vCp.x ), vCz.y ) ); }
  else { float dT = vCz.y - vCp.y, LC = ( vCz.x - 0.05 ) * 100.0, re = nzC( vec2( wC.x * 6.5, wC.y * 0.21 ) ) * 0.7 + 0.3 * nzC( vec2( wC.x * 23.0, wC.y * 0.4 ) );
    sucio = 0.4 * smoothstep( 0.8, 0.0, vCp.y + ( n1 - 0.5 ) * 0.9 + ( n2 - 0.5 ) * 0.3 ) + smoothstep( 0.55, 0.9, re ) * smoothstep( 0.35, 0.75, nzC( wC * vec2( 0.55, 0.12 ) + 7.3 ) ) * ( 0.08 + 0.36 * exp( - ( 0.5 + 1.2 * n1 ) * max( dT, 0.0 ) ) ) + 0.16 * ( nzC( wC * 0.37 ) - 0.42 );
    esq = LC < 39.0 ? smoothstep( 0.05, 0.01, min( vCp.x, LC - vCp.x ) + ( n2 - 0.3 ) * 0.12 ) * smoothstep( 2.3, 0.4, vCp.y ) * ( 1.0 - smoothstep( 0.02, 0.2, metalnessFactor ) ) : 0.0; }
  diffuseColor.rgb *= 1.0 - clamp( sucio, -0.08, 0.6 ) * vec3( 0.86, 0.95, 1.06 ); diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * 0.6 + vec3( 0.14, 0.13, 0.11 ), 0.6 * esq );
}
else if ( vCz.x > 0.5 ) {
  vec3 dC = normalize( vCd ); float clC = floor( vCz.x ), sC = fract( vCz.x ), W = vCz.y, H = 2.95, D = clC > 2.5 ? 6.0 : 4.2; vec3 q0 = vec3( vCp, 0.0 ), iC = 1.0 / max( abs( dC ), vec3( 1e-4 ) );
  float tx = ( dC.x > 0.0 ? W - q0.x : q0.x ) * iC.x, ty = ( dC.y > 0.0 ? H - q0.y : q0.y ) * iC.y, tz = D * iC.z, tC = min( tz, min( tx, ty ) ); vec3 h = q0 + dC * tC;
  vec3 pared = mix( vec3( 0.62, 0.55, 0.44 ), mix( vec3( 0.36, 0.45, 0.44 ), vec3( 0.52, 0.36, 0.28 ), fract( sC * 13.0 ) ), fract( sC * 7.0 ) * 0.8 ), col; float tiC = clC < 1.5 ? fract( sC * 37.0 ) : 9.0;      // qué negocio es: estanterías, ropa, bar, oficina o local cerrado (de adorno)
  float lamp = 0.0, finoC = clamp( 1.0 - 5.0 * fwidth( vCp.x ) , 0.0, 1.0 );
  if ( ty <= tC ) {
    if ( dC.y > 0.0 ) { col = vec3( 0.62 ); lamp = step( abs( fract( h.z / 1.4 ) - 0.5 ), 0.07 ) * step( abs( abs( h.x / W - 0.5 ) - 0.24 ), 0.14 ); }
    else { vec2 b = floor( h.xz / 0.45 ); col = mix( vec3( 0.34, 0.31, 0.27 ), vec3( 0.42, 0.38, 0.33 ), mix( 0.5, mod( b.x + b.y, 2.0 ), finoC ) ); }
  } else {
    vec2 u = tz <= tC ? h.xy : vec2( h.z + 20.0, h.y ); col = pared;
    if ( tiC > 0.28 && tiC < 0.5 && h.y > 0.7 && h.y < 1.95 ) {      // ropa colgada de una barra
      vec2 e = vec2( u.x / 0.075, 0.0 ), ce = floor( e ); float id = azC( ce + sC * 77.0 ), gr = floor( ce.x / 9.0 ), baja = 0.85 + 0.35 * azC( vec2( gr, sC * 19.0 ) ), v = step( baja, h.y ) * step( h.y, 1.82 ) * step( 0.12, azC( vec2( gr, 5.0 ) ) );
      col = mix( pared, mix( vec3( 0.3 ), colC( id * 0.6 + 0.3 * azC( vec2( gr, 2.0 ) ) ) * ( 0.7 + 0.3 * sin( fract( e.x ) * 3.14 ) ), finoC ), v ); if ( abs( h.y - 1.86 ) < 0.02 ) col = vec3( 0.5 );
    } else if ( tiC >= 0.5 && tiC < 0.72 ) {      // bar: zócalo de madera, barra y botellas
      if ( h.y < 1.12 ) col = vec3( 0.23, 0.14, 0.08 ) * ( 0.75 + 0.35 * step( 0.06, fract( u.x / 0.42 ) ) ); else if ( tz <= tC && h.y > 1.45 && h.y < 2.3 && abs( u.x / W - 0.5 ) < 0.38 ) { vec2 e = u / vec2( 0.095, 0.4 ), ce = floor( e ), fe = fract( e ); float id = azC( ce + sC * 33.0 ), ho = step( fe.y, 0.5 + 0.25 * id ) * step( abs( fe.x - 0.5 ), fe.y > 0.45 ? 0.14 : 0.34 ) * step( 0.06, fe.y ); col = mix( vec3( 0.16, 0.11, 0.08 ), mix( vec3( 0.2, 0.16, 0.12 ), colC( id * 0.9 ) * 1.2, ho ), finoC ); if ( fe.y < 0.06 ) col = vec3( 0.45, 0.35, 0.22 ); }
    } else if ( tiC >= 0.72 && tiC < 0.88 ) {      // despacho: pared clara y láminas enmarcadas
      col = mix( pared, vec3( 0.68, 0.67, 0.63 ), 0.7 ); vec2 e = u / vec2( 1.3, 1.0 ), fe = fract( e ); if ( h.y > 1.2 && h.y < 2.0 && abs( fe.x - 0.5 ) < 0.28 ) { float ma = step( abs( fe.x - 0.5 ), 0.25 ) * step( abs( h.y - 1.6 ), 0.36 ); col = mix( vec3( 0.12 ), mix( vec3( 0.8 ), colC( azC( floor( e ) + sC ) ), 0.55 * step( abs( fe.x - 0.5 ), 0.17 ) * step( abs( h.y - 1.6 ), 0.26 ) ), ma ); }
    } else if ( clC < 1.5 && h.y > 0.25 && h.y < 2.35 ) {      // estanterías
      vec2 e = u / vec2( 0.21, 0.42 ), ce = floor( e ), fe = fract( e ); float id = azC( ce + sC * 91.0 ), hay = step( fe.y, 0.35 + 0.45 * id ) * step( abs( fe.x - 0.5 ), 0.43 ) * step( 0.1, fe.y );
      col = mix( pared * 0.55, mix( pared * 0.22, colC( id ), hay ), finoC ); if ( fe.y < 0.09 ) col = mix( col, vec3( 0.5, 0.42, 0.3 ), finoC );
    } else if ( clC > 2.5 ) { float pt = step( abs( u.x - W * 0.62 ), 0.45 ) * step( u.y, 2.05 ); if ( tz <= tC ) col = mix( col, vec3( 0.2, 0.13, 0.08 ), pt ); else if ( u.y > 1.0 && u.y < 1.7 && u.x > 21.5 && u.x < 23.0 ) { vec2 bz = fract( u / vec2( 0.25, 0.175 ) ); col = vec3( 0.4, 0.38, 0.34 ) * ( 0.5 + 0.5 * step( 0.12, bz.x ) * step( 0.14, bz.y ) ); } if ( u.y < 1.0 ) col *= 0.72; }
  }
  float fondo = exp( - 0.42 * h.z ); fondo *= 0.55 + 0.45 * smoothstep( 0.0, 0.5, min( h.y, min( h.x, W - h.x ) ) );
  if ( tiC >= 0.88 && tiC < 1.0 ) {      // local cerrado: cristal tapado con papel por dentro
    vec2 e = vCp / vec2( 1.15, 0.92 ), ce = floor( e ), fe = fract( e ); col = mix( vec3( 0.5, 0.39, 0.26 ), vec3( 0.6, 0.58, 0.53 ), step( 0.5, fract( sC * 61.0 ) ) ) * ( 0.82 + 0.18 * azC( ce + sC * 9.0 ) ) * ( 1.0 - 0.35 * step( 0.985, max( fe.x, fe.y ) ) ); fondo = 0.62; lamp = 0.0; sC = 0.0;
  } else if ( tiC >= 0.5 && tiC < 0.88 ) {      // bar o despacho: mesas o una mesa de trabajo cerca del cristal
    vec3 g = q0 + dC * 0.9 * iC.z; float an = tiC < 0.72 ? 1.25 : 2.2, fx = abs( fract( g.x / an ) - 0.5 ) * an; vec3 md = tiC < 0.72 ? vec3( 0.42, 0.28, 0.16 ) : vec3( 0.66, 0.63, 0.57 ); if ( g.x > 0.1 && g.x < W - 0.1 && ( abs( g.y - 0.74 ) < 0.025 && fx < an * 0.32 || g.y < 0.74 && fx < 0.03 || g.y < 0.98 && g.y > 0.42 && abs( fx - an * 0.4 ) < 0.04 ) ) { col = md; fondo = 0.7; lamp = 0.0; }
  } else if ( tiC > 0.28 && tiC < 0.5 ) {      // maniquíes
    vec3 g = q0 + dC * 0.55 * iC.z; float an = 0.95, cx = floor( g.x / an ), id = azC( vec2( cx, sC * 57.0 ) ), fx = abs( g.x / an - cx - 0.5 ) * an, y = g.y - 0.3, an2 = y < 0.75 ? 0.10 + 0.05 * step( 0.4, id ) * ( 1.0 - y ) : y < 1.0 ? 0.125 : y < 1.32 ? 0.15 + 0.06 * smoothstep( 1.0, 1.3, y ) : y < 1.4 ? 0.05 : y < 1.62 ? 0.085 : 0.0;
    if ( g.y < 0.3 ) { col = pared * 0.7; fondo = 0.55; } else if ( id > 0.2 && fx < an2 && g.x < W * 0.62 ) { col = y > 1.33 ? vec3( 0.7, 0.66, 0.6 ) : y > 0.8 ? colC( id ) : colC( id * 0.5 + 0.41 ) * 0.7; col *= 1.0 - 1.6 * fx; fondo = 0.85; lamp = 0.0; }
  } else if ( clC < 1.5 ) {      // el género, a medio metro del cristal, sobre una tarima
    vec3 g = q0 + dC * 0.5 * iC.z; float an = 0.3 + 0.16 * fract( sC * 5.0 ), cx = floor( g.x / an ), id = azC( vec2( cx, sC * 57.0 ) ), fx = abs( g.x / an - cx - 0.5 ), alto = 0.62 + 0.2 + 0.62 * id;
    if ( g.x > 0.05 && g.x < W * 0.6 ) { if ( g.y < 0.62 ) { col = pared * 0.7; fondo = 0.55; } else if ( g.y < alto && fx < 0.2 + 0.22 * fract( id * 9.0 ) && id > 0.16 ) { col = colC( id * 0.77 + 0.1 ) * ( 0.75 + 0.4 * ( g.y - 0.62 ) ) * ( 1.0 - 0.7 * fx ); fondo = 0.85; lamp = 0.0; } }
  } else if ( clC < 2.5 ) { float l = mix( 0.6, 0.35 + 0.5 * smoothstep( 0.15, 0.45, fract( vCp.y / 0.055 ) ), clamp( 1.0 - 40.0 * fwidth( vCp.y ), 0.0, 1.0 ) ); if ( azC( vec2( floor( vCp.x / 1.1 ), sC * 31.0 ) ) < 0.65 ) { col = vec3( 0.72, 0.72, 0.68 ) * l; fondo = 0.7; lamp = 0.0; } }
  float tuC = floor( fract( vCz.x ) * 16.0 ), abC = clC > 2.5 ? 1.0 : abreC( tiC >= 0.5 && tiC < 0.72 ? 3 : 1, tuC ), luA = max( abC, mediaC( tuC ) ), luzC = step( 0.24, fract( sC * 23.0 ) ), noC = uCuarto.y * luzC * luA;
  vec3 dentro = col * ( uCuarto.x * fondo * ( 0.55 + 0.45 * abC ) * vec3( 1.0, 1.02, 1.06 ) + noC * ( clC > 2.5 ? 0.45 : 0.8 ) * vec3( 1.0, 0.8, 0.55 ) ) + lamp * vec3( 1.0, 0.86, 0.66 ) * ( 0.35 * uCuarto.x * abC + 1.6 * noC * abC ) * luzC;
  float ele = dC.y / max( length( dC.xz ), 1e-3 ), rumbo = atan( dC.x, dC.z ) * 5.0, teja = 0.5 + 0.22 * azC( vec2( floor( rumbo ), 3.0 ) ), frC = 0.16 + 0.84 * pow( 1.0 - clamp( dC.z, 0.0, 1.0 ), 5.0 );
  float cieloC = smoothstep( teja, teja + 0.04, ele ); frC *= mix( 0.42, 1.25, cieloC );
  diffuseColor.rgb = vec3( min( frC, 1.0 ) ); metalnessFactor = 1.0; roughnessFactor = 0.09; totalEmissiveRadiance = dentro * ( 1.0 - 0.8 * min( frC, 1.0 ) ) * vec3( 0.93, 1.0, 0.97 );
}`,
};

// ---------- estilo de cada inmueble, siempre el mismo por su número ----------
const TONOS = {      // como se ven (sRGB)
  bloque: [0xeee6d6, 0xf1ece1, 0xe6d6ba, 0xdecaaa, 0xefe9de, 0xe2cdb0, 0xd9d3c7, 0xf3efe6, 0xe8dcc6, 0xd2bd9e, 0xdabfab, 0xe9e2d2],
  casco: [0xf2ede2, 0xefe4cd, 0xe6d5b2, 0xdec496, 0xf4f1ea, 0xd8b595, 0xe8dcc6, 0xdabd9d, 0xf0e9da, 0xcca38b, 0xe3dccf, 0xd9d6c4, 0xefdcb8],
  mar: [0xf4f1ea, 0xeedfb8, 0xdcb98c, 0xcb9a80, 0xb4c3c8, 0xe6cf9a, 0xd8c3b0, 0xf0e8d6, 0xb9796a, 0xa3b6be, 0xe8d6ba, 0xddb8a0, 0xc3c8b2, 0xf2ecdf, 0xf5f2ec, 0xefe6d4],
  chalet: [0xf5f3ec, 0xf3efe6, 0xf6f4ef, 0xefe5d2, 0xe8d7b9, 0xf2ede2, 0xe9cfa8, 0xf4f2ec, 0xddbf98],
  nave: [0xe6e4de, 0xd6d6d2, 0xefece4, 0xd9cfbd, 0xc3c9cb, 0xe3dac8],
};
const estiloDe = (I, zona) => {
  const r = azar(h32(I.id * 31 + 7)), e = { sem: h32(I.id * 977 + 13) }, n = I.n, de = l => l[r() * l.length | 0]; e.rnd = r();
  e.ped = 0; e.tb = 0; e.bal = 0; e.pc = r() < 0.72 ? 0 : 1; e.dado = r() * 5 | 0; e.canto = 0;
  if (zona === 'casco' || zona === 'mar') {      // casa de pueblo: poca altura, balcón suelto de forja, puerta de madera y zócalo
    e.tono = hex(de(TONOS[zona])); e.muro = 'yeso'; e.bal = r() < 0.6 ? 1 + (r() * 3 | 0) : 0; e.tb = 0; e.pb = I.L3 > 0 && r() < 0.35 ? 2 : 0; if (n >= 4) { e.pb = I.L3 > 0 && r() < 0.6 ? 1 : 2; e.tb = r() < 0.6 ? 0 : 1; e.bal = 1 + (r() * 3 | 0); } if (r() < 0.55) e.pc = 1;
  } else if (zona === 'chalet') { e.tono = hex(de(TONOS.chalet)); e.muro = 'yeso'; e.bal = r() < 0.45 ? 1 + (r() * 2 | 0) : 0; e.tb = r() < 0.5 ? 2 : 1; e.pb = 3; }
  else {
    const q = r(); e.muro = q < 0.6 ? 'yeso' : q < 0.8 ? 'ladrillo' : 'ocre'; e.tono = e.muro === 'yeso' ? hex(de(TONOS.bloque)) : e.muro === 'ladrillo' ? [0.62, 0.38, 0.29] : [0.79, 0.67, 0.49];
    e.tb = [1, 0, 1, 2, 2, 3, 1, 2][r() * 8 | 0];      // el corrido de vidrio, uno de cada ocho: salía en todas partes
    if (zona === 'costa') { e.muro = 'yeso'; e.tono = hex(de(TONOS.chalet)); e.tb = 1 + (r() * 3 | 0); e.bal = 3; e.pb = 3; } else { e.bal = [0, 1, 2, 2, 3, 3, 3][r() * 7 | 0]; e.pb = I.L3 > 0 ? (r() < 0.62 ? 1 : 2) : r() < 0.22 ? 1 : 2; }
  }
  return e;
};

export function creaEdificios({ THREE = T3, renderer, calidad = 'alta', anis = 8, alto, base = null }) {
  const alta = calidad === 'alta', baja = calidad === 'baja', RV = globalThis.__RV || {}, RADIO = RV.fino ? RV.fachadas || 230 : alta ? 135 : baja ? 60 : 95, CEL_M = 56, TOPE = (RV.fino ? 800 : alta ? 260 : baja ? 70 : 140) * 1e6;
  const grupo = new THREE.Group(); grupo.name = 'edificios'; grupo.matrixAutoUpdate = false; const sinRayo = () => {}, mats = [], texs = []; let vivo = true, noche = 0, conFoto = true, total = { cierres: 0, tri: 0, piezas: 0, carga: 0, obra: 0, obraMax: 0 };
  const url = f => new URL('../denia/d/' + f, import.meta.url).href, respira = () => new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = () => r(); c.port2.postMessage(0); });
  const FR = creaReales({ THREE, calidad, url });      // las fincas con ficha leída de su foto, y las casas que faltaban
  const punto = (c, srgb) => { const t = new THREE.DataTexture(new Uint8Array(c), 1, 1); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; texs.push(t); return t; };

  // ---------- datos ----------
  let E = [], N = 0, idFR = 1e9; const REJ = 24, RW = Math.ceil(4400 / REJ), rej = new Map(), clave = (x, y) => Math.floor((x + 2200) / REJ) + Math.floor((y + 2000) / REJ) * RW;
  const dentroDe = (r, x, y) => { let d = false; for (let q = 0, z = r.length - 1; q < r.length; z = q++) { const a = r[q], b = r[z]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) d = !d; } return d; };
  const esta = (e, x, y) => { if (x < e.x0 || x > e.x1 || y < e.y0 || y > e.y1 || !dentroDe(e.an[0], x, y)) return false; for (let i = 1; i < e.an.length; i++) if (dentroDe(e.an[i], x, y)) return false; return true; };
  const pieza = (x, y, no) => { const l = rej.get(clave(x, y)); let m = null; if (l) for (const k of l) { const e = E[k]; if (e !== no && esta(e, x, y) && (!m || e.Y0 + e.H > m.Y0 + m.H)) m = e; } return m; };
  const faldon = (e, x, y) => { const f = e.falda; if (!f) { if (!e.hip) return 0; let m = e.hip.tope; for (const [a, b, c] of e.hip.N) m = Math.min(m, Math.max(0, (c - x * a - y * b) * e.hip.s)); return m; } const d = Math.abs(x * f.nx + y * f.ny - f.c); return Math.max(-0.6, f.hc * (1 - d / f.m)); };
  const techoDe = (e, x, y) => e.Y0 + e.H + faldon(e, x, y);

  function lee(buf, S) {
    const cab = new Int32Array(buf, 0, 3), nb = new Int32Array(buf, 12, cab[0]), fb = new Float32Array(buf, 12 + cab[0] * 4, cab[1]); let i = 0, f = 0;
    const pon = (n, id, t, an, bd, tipo) => {
      const r = an[0]; let A = 0, x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, cx = 0, cy = 0;
      for (const a of an) for (let q = 0; q < a.length; q++) { const p = a[q], w = a[(q + 1) % a.length], c = p[0] * w[1] - w[0] * p[1]; A += c / 2; if (a === r) { cx += (p[0] + w[0]) * c; cy += (p[1] + w[1]) * c; } }
      for (const p of r) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
      let a0 = 0; for (let q = 0; q < r.length; q++) { const p = r[q], w = r[(q + 1) % r.length]; a0 += p[0] * w[1] - w[0] * p[1]; } cx /= 3 * a0 || 1; cy /= 3 * a0 || 1; if (!(cx >= x0 && cx <= x1)) cx = (x0 + x1) / 2; if (!(cy >= y0 && cy <= y1)) cy = (y0 + y1) / 2;
      const e = { k: E.length, n, id, t, an, bd, tipo, A, x0, x1, y0, y1, cx, cy }; E.push(e); return e;
    };
    while (i < cab[0]) { const n = nb[i++], id = nb[i++], t = nb[i++]; let q = nb[i++]; const an = [], bd = []; while (q--) { const m = nb[i++], r = [], b = []; for (let j = 0; j < m; j++) { r.push([fb[f], fb[f + 1]]); f += 2; b.push(nb[i++]); } an.push(r); bd.push(b); } pon(n, id, t, an, bd, (S.tipos || {})[E.length] || null); }
    for (let q = 0; q < (S.frentes || []).length; q += 3) { const [k, a, l] = S.frentes.slice(q, q + 3); if (E[k] && E[k].bd[a] && E[k].bd[a][l] === 1) E[k].bd[a][l] = 2; }
    let id = cab[2]; for (const x of S.extras || []) { const e = pon(x.n, id++, x.tono, [x.pts], [x.pts.map(() => 1)], x.tipo); e.Hx = x.alto; }
    FR.mete(E, pon, idFR = id); FR.antes(E, pon);      // siempre al final: los números de las demás piezas no cambian
    N = E.length;
  }
  // alturas, zona, estilo, cubierta y tejado de cada pieza
  function viste() {
    const I = new Map();
    for (const e of E) {
      let g = I.get(e.id); if (!g) I.set(e.id, g = { id: e.id, n: 0, A: 0, L2: 0, L3: 0, Lm: 0, L: 0, Lc: 0, z: [], ps: [], cx: 0, cy: 0 }); g.ps.push(e); g.n = Math.max(g.n, e.n); g.A += e.A; g.cx += e.cx * e.A; g.cy += e.cy * e.A;
      e.zc = -1e9; e.zb = 1e9; e.za = -1e9; e.an.forEach((r, a) => r.forEach((p, i) => { const z = alto(p[0], p[1]), q = r[(i + 1) % r.length], b = e.bd[a][i], L = Math.hypot(q[0] - p[0], q[1] - p[1]); e.zb = Math.min(e.zb, z); e.za = Math.max(e.za, z); g.L += L; if (b === 2 || b === 3) { e.zc = Math.max(e.zc, z, alto(q[0], q[1])); const w = (e.frs || []).some(s => s.a === a && s.p === p) ? 3 : b === 3 ? 2 : 1, nx = (q[1] - p[1]) / (L || 1), ny = -(q[0] - p[0]) / (L || 1), y = [0.1, 0.5, 0.9].map(t => alto(p[0] + (q[0] - p[0]) * t + nx, p[1] + (q[1] - p[1]) * t + ny)); if (!e.zp || w > e.zp[0] || w === e.zp[0] && L > e.zp[1]) e.zp = [w, L, Math.max(...y), Math.min(...y)]; if (b === 3) g.L3 += L; else g.L2 += L; if (e.n > 2) g.Lc = Math.max(g.Lc, L); } else if (b === 9 || b >= 10 || b === 0) g.Lm += L; }));
      if (e.zp && e.zc - e.zp[2] > 1.2) e.zc = e.zp[2];      // manda la acera de su fachada, no la de la calle de detrás
      if (e.zc > -1e8) g.z.push(e.zc);
    }
    for (const g of I.values()) {
      const z1 = Math.max(...g.z), z0 = Math.min(...g.z), junta = g.z.length && z1 - z0 < 1.6; g.cx /= g.A || 1; g.cy /= g.A || 1;
      const enMar = g.cx > 100 && g.cx < 450 && g.cy > 350 && g.cy < 700, enCasco = g.cx > -420 && g.cx < 330 && g.cy > -260 && g.cy < 440, suelta = g.Lm < 0.42 * g.L || g.L2 + g.L3 === 0;
      let med = 0; for (const e of g.ps) if (e.n === g.n) med += e.A; const zona = enMar && g.n <= 4 ? 'mar' : enCasco && g.n <= 4 ? 'casco' : g.n <= 3 ? (g.n === 3 && (g.A > 700 || g.Lc > 12 && (g.A > 240 || g.Lm > 5)) ? 'bloque'      // tres plantas y una fachada larga a la calle: finca, no chalé (Pintor Llorens)
         : suelta && !enCasco ? 'chalet' : g.A < 420 ? 'casco' : 'chalet') : g.cy > 720 || g.cx > 800 ? 'costa' : 'bloque';
      const est = estiloDe(g, zona);
      for (const e of g.ps) {
        e.zona = zona; e.est = est; e.sem = est.sem; e.Y0 = (junta ? (e.za - 1 > z1 + 0.8 && e.zp && (e.zp[0] === 3 || e.n > 1) ? z1 : Math.max(z1, e.za - 1)) : e.zc > -1e8 ? e.zc : e.za) + ACERA; e.base = e.zb - 0.35; e.pc = est.pc; e.col = e.tipo || (e.n === 1 && g.n < 4 && e.A > 420 && e.bd[0].some(b => b === 2 || b === 3) ? 'nave' : null);
        const t = hex(e.t), rg = t[0] - t[1], gb = t[1] - t[2], T = e.col;
        e.H = e.Hx || (T === 'iglesia' ? (e.n > 1 ? 9.5 : e.A > 300 ? 11.5 : 8) : T === 'campanario' ? 24 : T === 'cupula' ? 14 : T === 'nave' ? (e.n > 1 ? ALTURA(e.n) : e.A > 900 ? 7 : 5.4) : T === 'marquesina' ? 3.2 : T === 'mercado' ? 6.5 : ALTURA(e.n));
        e.cub = gb < 0.035 && rg > 0.11 ? BALDOSA : gb >= 0.03 && rg > 0.025 && t[0] < 0.82 ? TEJA : GRAVA; if (e.n === 1 && g.n > 3) e.cub = BALDOSA; if (T === 'nave' && e.cub !== TEJA) e.cub = CHAPA; if (T === 'iglesia') e.cub = TEJA; if (T === 'ruina' || T === 'campanario' || T === 'marquesina') e.cub = GRAVA; if (T === 'museo') e.cub = BALDOSA;
        if (e.cub === TEJA && T !== 'ruina') teja(e);
        e.pretil = e.cub === TEJA || T === 'ruina' || T === 'marquesina' || T === 'cupula' || (e.n === 1 && e.A < 25) ? 0 : T === 'campanario' ? 0.6 : e.n === 1 ? 0.55 : 1.05;
        const [i0, i1, j0, j1] = [Math.floor((e.x0 + 2200) / REJ), Math.floor((e.x1 + 2200) / REJ), Math.floor((e.y0 + 2000) / REJ), Math.floor((e.y1 + 2000) / REJ)]; for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const c = i + j * RW; let l = rej.get(c); if (!l) rej.set(c, l = []); l.push(e.k); }
      }
    }
    FR.forma(E);      // chaflanes, lados que se abren y cuerpos volados: con el suelo ya puesto, para no moverlo
  }
  // tejado a dos aguas con la cumbrera paralela a la fachada, si la planta se deja
  function teja(e) {
    if (e.an.length > 1 || e.A < 9) return; const r = e.an[0]; let m = -1, dx = 1, dy = 0; r.forEach((p, i) => { const q = r[(i + 1) % r.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]), b = e.bd[0][i], w = L * (b === 3 ? 3 : b === 2 ? 2.6 : 1); if (w > m) { m = w; dx = (q[0] - p[0]) / L; dy = (q[1] - p[1]) / L; } });
    const nx = -dy, ny = dx; let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9; for (const p of r) { const a = p[0] * nx + p[1] * ny, b = p[0] * dx + p[1] * dy; a0 = Math.min(a0, a); a1 = Math.max(a1, a); b0 = Math.min(b0, b); b1 = Math.max(b1, b); }
    if (e.A < 0.62 * (a1 - a0) * (b1 - b0) || a1 - a0 < 2.4) return; const m2 = (a1 - a0) / 2; e.falda = { nx, ny, dx, dy, c: (a0 + a1) / 2, m: m2, hc: Math.min(e.col === 'iglesia' ? 3.4 : 2.5, m2 * 0.33) };
  }
  // lados de una pieza con lo que se ve de cada uno: { p, q, L, cl, z0 (abajo), lado }. Lo tapado por el vecino no sale; si el vecino queda más bajo (calle en cuesta, tejado), sí
  const claseLibre = e => { const T = e.col; return T === 'nave' || T === 'marquesina' ? NAVE : T === 'ruina' || T === 'museo' ? PIEDRA : T === 'iglesia' || T === 'campanario' || T === 'cupula' ? LISA : 0; };
  /** Un lado que toca a otra pieza: se corta donde el vecino empieza, acaba o cambia, y se levanta lo que cada tramo deja a la vista. */
  function tapado(e, a, i, p, q, L, nx, ny, b, propia, out) {
    const O = 0.45, ux = (q[0] - p[0]) / L, uy = (q[1] - p[1]) / L, ox = p[0] + nx * O, oy = p[1] + ny * O, V = new Set(), T = [0, L], cima = t => e.Y0 + e.H + e.pretil + (e.falda || e.hip ? faldon(e, p[0] + ux * t, p[1] + uy * t) : 0);
    const n = Math.ceil(L / (REJ / 2)); for (let k = 0; k <= n; k++) for (const v of rej.get(clave(ox + ux * L * k / n, oy + uy * L * k / n)) || []) V.add(v);
    const x0 = Math.min(ox, ox + ux * L), x1 = Math.max(ox, ox + ux * L), y0 = Math.min(oy, oy + uy * L), y1 = Math.max(oy, oy + uy * L), al = [];
    for (const v of V) { const o = E[v]; if (o === e || o.x1 < x0 - 6 || o.x0 > x1 + 6 || o.y1 < y0 - 6 || o.y0 > y1 + 6) continue; o.an.forEach((r, h) => r.forEach((A, j) => { const B = r[(j + 1) % r.length], da = (A[0] - ox) * nx + (A[1] - oy) * ny, db = (B[0] - ox) * nx + (B[1] - oy) * ny; if (da > 0 !== db > 0) { const t = da / (da - db), s = (A[0] + (B[0] - A[0]) * t - ox) * ux + (A[1] + (B[1] - A[1]) * t - oy) * uy; if (s > 0.02 && s < L - 0.02) T.push(s); } const c = o.bd[h][j]; if (c >= 1 && c <= 3) { const w = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1; if (((B[1] - A[1]) * nx - (B[0] - A[0]) * ny) / w > 0.7 && (da + db) / 2 > -1 && (da + db) / 2 < 6) { const s = ((A[0] - ox) * ux + (A[1] - oy) * uy), z = ((B[0] - ox) * ux + (B[1] - oy) * uy); al.push([c, Math.min(s, z), Math.max(s, z)]); } } })); }
    T.sort((s, t) => s - t); let S = [];
    for (let k = 0; k + 1 < T.length; k++) { const s = T[k], t = T[k + 1]; if (t - s < 0.03) { if (S.length) S[S.length - 1].t = t; continue; } let m = 1e9, v = null; for (const f of t - s > 1.5 ? [0.08, 0.5, 0.92] : [0.5]) { const w = s + (t - s) * f, x = p[0] + ux * w, y = p[1] + uy * w; const o = pieza(x + nx * O, y + ny * O, e); if (!o) continue; if (f === 0.5) v = o; m = Math.min(m, techoDe(o, x, y)); }
      S.push({ s: S.length ? s : 0, t, z: v ? m : -1e9, v, mismo: !!v && v.id === e.id }); }
    // lo que sobra entre dos vecinos y no llega a un palmo no es un hueco: se cierra con el de al lado
    S = S.filter((x, k) => { if (x.v || x.t - x.s > 0.12) return true; const o = S[k - 1], u = S[k + 1]; if (!o?.v && !u?.v) return true; if (o && o.v) { o.t = x.t; if (u) u.s = x.t; } else u.s = x.s; return false; });
    const J = []; for (const x of S) { const o = J[J.length - 1]; if (o && !!o.v === !!x.v && o.mismo === x.mismo && Math.abs(o.z - x.z) < 0.7) { o.t = x.t; o.z = Math.min(o.z, x.z); } else J.push({ ...x }); }
    J.forEach((x, k) => {
      const w = x.t - x.s; if (w < 0.06) return; const C = Math.max(cima(x.s), cima(x.t), cima((x.s + x.t) / 2)); let z0 = x.v ? Math.max(e.base, x.z - 0.35) : e.base; if (z0 >= C - 0.4) return;
      let c = CIEGA, bb = b; if (x.v) { if (x.mismo && C - z0 > 2.9) c = TRASERA; } else { let me = 0, d = 4; for (const [g, s, t] of al) { const h = Math.max(s - x.t, x.s - t, 0); if (h < d - 0.01 || h < d + 0.01 && g > me) { d = h; me = g; } } if (me > 1) { bb = me; c = CALLE; } else { bb = me || (b === 9 ? 9 : 1); c = bb === 1 ? TRASERA : CIEGA; } }      // da a la calle si la dan los cuerpos que tiene a los lados
      if (propia) c = propia; else if (w < 1.7) c = b === 0 || !x.mismo && x.v ? CIEGA : LISA;
      const P = x.s < 0.01 ? p : [p[0] + ux * x.s, p[1] + uy * x.s], Q = x.t > L - 0.01 ? q : [p[0] + ux * x.t, p[1] + uy * x.t]; out.push({ p: P, q: Q, L: w, nx, ny, cl: c, b: bb, z0, sem: h32(e.sem + i * 613 + a * 7717 + k * 3301) & 65535, i, a, parte: k });
    });
  }
  /** Plantas que caben de verdad en la altura de la casa, y lo que mide cada una: si no, quedaba cielo entre la última y el tejado. */
  const plantas = (n, H, Hx) => { const G = H - PB; if (n < 2 || !Hx && Math.abs(G - PISO * (n - 1)) < 0.15) return { n, h: PISO }; let h = G / (n - 1); if (h >= 2.6 && h <= 3.7) return { n, h }; if (G < 1.6) return { n: 1, h: PISO }; const m = Math.max(1, Math.round(G / 3.05)); return { n: m + 1, h: G / m }; };
  /** La casa vista desde ese lado: si su calle está mucho más alta o más baja que la principal, la planta baja sale de esa acera. */
  function desde(e, l) {
    if (l.e) return l.e; let Y0 = e.Y0, H = e.H, n = e.n, otra = false; if ((l.cl === CALLE || l.cl === TRASERA || l.fr) && l.z0 < e.Y0 + 0.5 && H > 5.5) { const z = [0.1, 0.5, 0.9].map(t => alto(l.p[0] + (l.q[0] - l.p[0]) * t + l.nx * 0.9, l.p[1] + (l.q[1] - l.p[1]) * t + l.ny * 0.9)), me = (z[0] + z[1] + z[2]) / 3, g = Math.min(Math.max(...z), me + 0.6) + ACERA, d = g - Y0; if (Math.abs(d) > 1.6 || Y0 - me > (l.fr && n > 1 && Y0 - me + H * PB / (PB + PISO * (n - 1)) > 5.4 ? 0.8 : 1.6)) { const T = Y0 + H; if (T - g > 3.2) { Y0 = Math.min(g, T - PB); H = T - Y0; n = H < 5.4 ? 1 : l.fr ? e.n : Math.max(2, Math.round((H - PB) / 3.05) + 1); otra = true; } } }
    const P = l.fr ? { n, h: PISO } : plantas(n, H, otra || e.Hx); return l.e = Object.assign(Object.create(e), { Y0, H, n: P.n, h: P.h });
  }
  /** Los tejados y las alturas de las fichas llegan después de contar los lados: lo que tapa el vecino se vuelve a mirar con todo ya en su sitio. */
  function repasa() {
    for (const e of E) { if (!e.lados || !e.bd.some(r => r.some(b => b >= 9))) continue; const S = e.lados.filter(l => l.parte === undefined || l.fr || l.limpio), suyo = new Map(), propia = claseLibre(e); for (const l of S) if (l.a !== undefined) { const c = l.a * 4096 + l.i; suyo.set(c, [...suyo.get(c) || [], l]); }
      e.an.forEach((r, a) => r.forEach((p, i) => { const b = e.bd[a][i], ya = suyo.get(a * 4096 + i) || []; if (b < 9 || ya.some(l => l.parte === undefined)) return; const q = r[(i + 1) % r.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]); if (L < 0.06) return; const O = [], ux = (q[0] - p[0]) / L, uy = (q[1] - p[1]) / L, en = c => (c[0] - p[0]) * ux + (c[1] - p[1]) * uy; tapado(e, a, i, p, q, L, uy, -ux, b, propia, O); for (const l of O) if (!ya.some(k => Math.min(en(k.q), en(l.q)) - Math.max(en(k.p), en(l.p)) > l.L * 0.5)) S.push(l); })); e.lados = S.sort((x, y) => x.a - y.a || x.i - y.i || (x.parte || 0) - (y.parte || 0)); }
  }
  function ladosDe(e) {
    if (e.lados) return e.lados; const out = [], propia = claseLibre(e);
    e.an.forEach((r, a) => r.forEach((p, i) => {
      const q = r[(i + 1) % r.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]); if (L < 0.06) return; const b = e.bd[a][i], nx = (q[1] - p[1]) / L, ny = -(q[0] - p[0]) / L; let z0 = e.base, cl = b === 1 ? TRASERA : b === 2 || b === 3 ? CALLE : CIEGA;
      if (b >= 9) { tapado(e, a, i, p, q, L, nx, ny, b, propia, out); return; }
      if (propia) cl = propia; else if (L < 1.7) cl = b === 0 ? CIEGA : LISA;
      out.push({ p, q, L, nx, ny, cl, b, z0, sem: h32(e.sem + i * 613 + a * 7717) & 65535, i, a });
    })); return e.lados = out;
  }
  const nMod = (L, cl) => Math.max(1, Math.round(L / (cl === NAVE ? 5 : MOD)));
  const pbDe = (e, l) => { if (l.pbx) return l.pbx; const T = e.col, L = nMod(l.L); if (T === 'ajuntament') return l.b === 2 && L > 3 && l.ny < -0.8 ? 4 : 5;      // el pórtico, solo en la fachada que da a la plaça de la Constitució
    if (T === 'escuela' || T === 'publico' || T === 'hotel') return 5; if (T === 'mercado') return l.b > 1 ? 1 : 3; if (l.cl === TRASERA) return 3; const pb = e.est.pb; return pb === 1 && l.b === 2 && L > 6 && e.est.rnd < 0.5 ? 2 : pb === 1 && L < 2 ? 2 : pb; };
  const balDe = (e, l) => { if (l && l.balx != null) return l.balx; const T = e.col; return T === 'escuela' || T === 'publico' || T === 'mercado' ? 0 : T === 'ajuntament' ? 3 : e.est.bal; };
  const tbDe = e => e.col === 'ajuntament' ? 0 : e.est.tb, ciegaDe = (e, l) => l.b === 1 || l.b === 2 || l.b === 3 ? 3 : [3, 0, 1, 2, 3, 0][(l.sem + e.sem) % 6];
  const tonoDe = e => { if (e.tl) return e.tl; const T = e.col, r = azar(e.sem); let c = e.est.tono; if (T === 'nave' || T === 'marquesina') c = hex(TONOS.nave[r() * TONOS.nave.length | 0]); else if (T === 'iglesia' || T === 'campanario' || T === 'museo') c = [0.88, 0.83, 0.74]; else if (T === 'cupula') c = [0.9, 0.84, 0.72]; else if (T === 'ruina') c = [0.84, 0.79, 0.69]; else if (T === 'ajuntament') c = [0.93, 0.85, 0.69]; else if (T === 'escuela' || T === 'publico' || T === 'mercado') c = hex(TONOS.bloque[r() * 8 | 0]); return e.tl = lin(c); };

  // ---------- planta baja: qué hay en cada hueco, y los locales de OpenStreetMap llevados a su fachada ----------
  const bajosDe = (e, l) => { if (l.mods) return l.mods; const pb = pbDe(e, l), nB = nMod(l.L), o = []; for (let j = 0; j < nB; j++) { const h = sorteo(l.sem, j, 0); o.push({ tp: pb === 6 ? PBL : sinTienda(pb, tipoBajo(pb, j, nB, l.sem, h), h), h }); } return l.mods = o; };
  const MARCAS = [[0x2b3731, 0], [0x57393a, 0], [0xeeebe2, 1], [0x343f4c, 0], [0x2d2d2e, 0], [0x46574d, 0], [0x7b6253, 0], [0xe2d8c2, 6], [0x4f3d2f, 0], [0xa9b2b3, 1], [0x454d50, 0], [0xf0eee7, 1], [0xc3b594, 1], [0x4c4049, 0]];      // color del rótulo y de la letra
  const TINTAS = [0xeeece4, 0x151515, 0xcfb16f, 0xbc3030, 0x198650, 0x274b90, 0x613f27], tinta5 = v => { const c = v < 8 ? TINTAS[v] : v; return ((c >> 19 & 31) << 10 | (c >> 11 & 31) << 5 | c >> 3 & 31) / 1000 + 0.0002; };      // la letra lleva su color exacto, en 5 bits por canal
  let LO = { r: [], l: [], p: [], n: [], c: [] }, cuentaL = {}, cuentaEsq = 0, sitios = [];
  function reparteLocales() {
    const deFR = [], fachadas = (x, y, R, conFR) => {      // fachadas a la calle cerca de un punto, de la más probable a la menos
      const o = [], vis = new Set(), dn = pieza(x, y); for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) for (const k of rej.get(clave(x, y) + i + j * RW) || []) { if (vis.has(k)) continue; vis.add(k); const e = E[k]; if (e.col && e.col !== 'nave' && e.col !== 'mercado' && e.col !== 'hotel' && e.col !== 'publico' || x < e.x0 - R || x > e.x1 + R || y < e.y0 - R || y > e.y1 + R) continue;
        for (const l of ladosDe(e)) { if (l.limpio || !conFR && l.fr || l.b !== 2 && l.b !== 3 || l.cl !== CALLE && l.cl !== NAVE || l.L < 2.3 || l.z0 - e.Y0 > 0.4) continue; const ax = l.q[0] - l.p[0], ay = l.q[1] - l.p[1], t = Math.max(0, Math.min(1, ((x - l.p[0]) * ax + (y - l.p[1]) * ay) / (l.L * l.L))), d = Math.hypot(x - l.p[0] - ax * t, y - l.p[1] - ay * t); if (d < R) o.push([d + (dn && dn.id !== e.id ? 5 : 0) + (l.b === 2 ? 1.5 : 0) + (l.L < 3 ? 1 : 0), e, l, t]); } }
      return o.sort((a, b) => a[0] - b[0]);
    }, hazCalle = l => { if (l.cl === NAVE) { l.cl = CALLE; l.pbx = 6; l.mods = null; } }, cerca = (n, j0) => [...Array(n).keys()].sort((a, b) => Math.abs(a - j0) - Math.abs(b - j0));
    let puestos = 0, perdidos = 0; const L = [];
    for (const [x, y, rot, fl, w, as] of LO.l) {
      const r = LO.r[rot], F0 = fachadas(x, y, 32, 1)[0]; if (F0 && F0[2].fr) { const l = F0[2], t = F0[3]; FR.local(l, t, r, 'r' + rot); puestos++; deFR.push([r[0], l.p[0] + (l.q[0] - l.p[0]) * t, l.p[1] + (l.q[1] - l.p[1]) * t, l.nx, l.ny, 1]); continue; } const F = fachadas(x, y, 32).slice(0, 7); let ok = false;      // la ficha ya dice qué comercio hay: no se empuja a la casa de al lado
      for (const paso of [0, 1]) { for (const [, e, l, t] of F) { const nave = l.cl === NAVE; if (paso === 0 && l.L < 2.6) continue; hazCalle(l); const m = bajosDe(e, l), j0 = Math.min(m.length - 1, Math.floor(t * m.length)); for (const j of cerca(m.length, j0)) { if (Math.abs(j - j0) > (paso ? 6 : 3) || m[j].loc || m[j].tp === PORTAL && m.length > 1 || m[j].tp === PCASA && m.length > 1 || m[j].tp === COCH && !paso) continue; const h = h32(Math.round(x * 100) * 31 + Math.round(y * 100) * 7 + rot); let mar = MARCAS[h % MARCAS.length]; if (r[2] === 1) mar = [0xf4f6f3, 4]; else if (r[2] === 2) mar = MARCAS[[3, 1, 10][h % 3]]; else if (r[1] === 7) mar = MARCAS[[2, 5, 11][h % 3]];
            const z = as >= 0 && LO.e ? LO.e[as] : null; if (z) mar = [z[0], Math.max(8, z[1])];
            const loc = { rot, z, clave: z ? 'e' + as + 'r' + rot : 'r' + rot, cat: r[1], ex: r[2], cls: claseDe(r[1], r[0], r[2]), ap: aparte(r[1], r[0]), h, mar, fl, n: 1, w: w || (r[0] === 'SUPERMERCADO' || r[1] === 13 ? 9 : 0), toldo: r[2] !== 3 && r[2] !== 2 && (h >>> 9 & 15) < (r[1] === 5 || r[1] === 6 || r[1] === 3 || fl & 1 ? 10 : r[1] === 10 || r[1] === 11 || r[1] === 17 ? 1 : 5) }; if (z && z[4] !== -1) loc.toldo = z[4] >= 0; if (z && z[5] === 5) loc.toldo = true; m[j].tp = LOCA; m[j].loc = loc; L.push([m, j, loc, l, e]); if (z && z[11] >= 0) { e.tl = lin(hex(z[11])); e.est.muro = 'yeso'; if (z[9] >= 0) e.bajo = lin(hex(z[9])); } ok = true; break; } if (ok) break; if (nave && !l.mods.some(q => q.loc)) { l.cl = NAVE; l.pbx = undefined; l.mods = null; } } if (ok) break; }
      if (ok) puestos++; else perdidos++;
    }
    for (const [m, j, loc, l] of L) {      // el local ocupa el hueco de al lado si está libre
      const bw = l.L / m.length, quiere = loc.w ? Math.min(6, Math.max(2, Math.round(loc.w / bw))) : (loc.h >>> 14 & 7) < 4 || loc.z || loc.ex === 2 ? 2 : 1; let a = j, b = j; const corre = (i, d) => { const x = m[i], y = m[i + d]; if (!x || !y || x.loc || y.loc || x.tp !== PORTAL || y.tp === PORTAL || y.tp === COCH || y.tp === PCASA) return; y.tp = PORTAL; x.tp = PBL; }; if (loc.z || loc.ex === 2 || loc.w) { corre(b + 1, 1); if (b + 1 >= m.length || m[b + 1].tp === PORTAL) corre(a - 1, -1); }      // el portal es supuesto: si estorba a un local que consta, se corre un hueco
      while (b - a + 1 < quiere) { const libre = i => i >= 0 && i < m.length && !m[i].loc && m[i].tp !== PORTAL && m[i].tp !== PCASA && m[i].tp !== COCH; if (libre(b + 1)) { b++; } else if (libre(a - 1)) a--; else break; m[b].loc = m[a].loc = loc; m[a].tp = m[b].tp = LOCA; } loc.j0 = a; loc.n = b - a + 1;
    }
    for (const [m, j, loc, l, e] of L) if (loc.z && loc.z[8] & 2) {      // el que hace esquina: llega hasta ella y sigue por la otra calle
      const F = ladosDe(e).filter(q => q !== l && !q.limpio && !q.fr && q.cl === CALLE && q.L > 2.2), une = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.4, quita = q => { if (q.loc && q.loc !== loc) return false; return true; }; let me = null; for (const q of F) for (const [fin, otro] of [[une(l.q, q.p), 0], [une(l.p, q.q), 1]]) if (fin) { const d = otro ? loc.j0 : m.length - loc.j0 - loc.n; if (!me || d < me.d) me = { q, otro, d }; } if (!me || me.d > 3) continue;
      let a = loc.j0, b = a + loc.n - 1; while (me.otro ? a > 0 && quita(m[a - 1]) : b < m.length - 1 && quita(m[b + 1])) { const i = me.otro ? --a : ++b; m[i].loc = loc; m[i].tp = LOCA; } loc.j0 = a; loc.n = b - a + 1; const m2 = bajosDe(e, me.q), l2 = { ...loc, h: loc.h ^ 0x40, n: 0 }, k = Math.min(2, m2.length); for (let i = 0; i < k; i++) { const de = q => m2[me.otro ? m2.length - 1 - q : q], x = de(i), y = de(k); if (x.tp === PORTAL && !x.loc && m2.length > k && !y.loc) { Object.assign(y, { tp: PORTAL, num: x.num, placas: x.placas }); x.tp = PBL; x.num = x.placas = undefined; } if (x.loc || x.tp === PORTAL && i) break; x.loc = l2; x.tp = LOCA; l2.n++; } l2.j0 = me.otro ? m2.length - l2.n : 0; if (l2.n) cuentaEsq++;
    }
    const portal = (x, y, R, vale) => { let me = null, d0 = R; for (const [d, e, l] of fachadas(x, y, R).slice(0, 8)) { if (l.cl === NAVE) continue; const m = bajosDe(e, l); m.forEach((q, j) => { if (!vale(q)) return; const f = (j + 0.5) / m.length, w = Math.hypot(l.p[0] + (l.q[0] - l.p[0]) * f - x, l.p[1] + (l.q[1] - l.p[1]) * f - y) + d * 0.3; if (w < d0) { d0 = w; me = q; } }); } return me; };
    let pl = 0, nu = 0, ca = 0; for (const [x, y, rot] of LO.p) { const q = portal(x, y, 26, q => q.tp === PORTAL || q.tp === PCASA); if (q && (q.placas = q.placas || []).length < 4 && !q.placas.includes(rot)) { q.placas.push(rot); pl++; } }
    for (const [x, y, n] of LO.n) { const q = portal(x, y, 18, q => (q.tp === PORTAL || q.tp === PCASA) && !q.num); if (q) { q.num = n; nu++; } }
    for (const [x, y] of LO.c) { const b = portal(x, y, 22, q => q.loc && q.loc.ex === 2 && !q.caj && q === q.loc && 0) || portal(x, y, 22, q => !q.loc && !q.caj && (q.tp === PERS || q.tp === VREJA || q.tp === PTEC || q.tp === LOCC)); if (b) { b.tp = PTEC; b.caj = 1; ca++; } }
    sitios = L.map(([m, j, loc, l]) => { const f = (loc.j0 + loc.n / 2) / m.length; return [LO.r[loc.rot][0], l.p[0] + (l.q[0] - l.p[0]) * f, l.p[1] + (l.q[1] - l.p[1]) * f, l.nx, l.ny, loc.z ? 1 : 0]; }); sitios.push(...deFR);
    cuentaL = { puestos, perdidos, placas: pl, numeros: nu, cajeros: ca, esquinas: cuentaEsq };
  }

  // ---------- materiales ----------
  const uBajo = { value: null }, uInt = { value: null }, uRot = { value: null }; { const t = new THREE.DataTexture(new Uint8Array(4), 1, 1, THREE.RGBAIntegerFormat, THREE.UnsignedByteType); t.internalFormat = 'RGBA8UI'; t.needsUpdate = true; uBajo.value = t; texs.push(t); }
  const uEnc = { value: 0 }, uNoche = { value: 0 }, uFoto = { value: 1 }, uCuarto = { value: new THREE.Vector2(0.42, 0.1) }, uBase = { value: punto([150, 135, 118, 255], true) }, uHayBase = { value: 0 }; const uOc = { value: null }; let uVe = { value: null }, ocD = null, tCap = null, tVid = null, tA = null, tR = null, mFach = null, mLejos = null, medias = null, medCel = null, veD = null, cajaR = new Map();
  const GRANO = 'float granoE() { return fract( 52.9829189 * fract( dot( floor( gl_FragCoord.xy ), vec2( 0.06711056, 0.00583715 ) ) ) ); }';
  function materialLejos(trozo) {
    const m = new THREE.MeshStandardMaterial({ roughness: 0.92, metalness: 0, vertexColors: true }); mats.push(m);
    const U = { tBajo: uBajo, tCap: { value: tCap }, tVid: { value: tVid }, tVe: uVe, tOc: uOc, uNoche, uEnc, uAb: U_ABRE, uFoto, tFr: FR.tFr, uBase, uHayBase, uOrto: { value: uBase.value }, uHayOrto: { value: 0 }, uTrozo: { value: new THREE.Vector4(X0 + trozo[0] * AX, Y1 - (trozo[1] + 1) * AY, 1 / AX, 1 / AY) }, uMed: { value: medias } }; m.userData.U = U;
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, U);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
uniform sampler2D tVe, tOc; attribute vec2 aU; attribute uvec4 aI; attribute uint aO; flat varying uint vO; varying vec2 vU; varying vec2 vXY; flat varying uvec4 vA; flat varying float vVe;`)
        .replace('#include <begin_vertex>', `#include <begin_vertex>
vU = aU; vA = aI; vO = aO; vXY = vec2( position.x, - position.z ); uint clV = aI.z & 15u; vVe = clV > 7u ? 0.0 : texelFetch( tVe, ivec2( int( aI.x ) & 255, int( aI.x ) >> 8 ), 0 ).r; float ocV = texelFetch( tOc, ivec2( int( aI.x ) & 255, int( aI.x ) >> 8 ), 0 ).r; if ( vVe > 0.996 || ocV > 0.75 || ocV > 0.25 && clV < 8u ) transformed = vec3( 0.0, -900.0, 0.0 );`);
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
precision highp sampler2DArray; uniform sampler2DArray tCap, tVid; uniform sampler2D uBase, uOrto, tFr; uniform float uNoche, uEnc, uFoto, uHayBase, uHayOrto; ${GLSL_HORARIO} uniform vec4 uTrozo, uMed[ 14 ];
varying vec2 vU; varying vec2 vXY; flat varying uvec4 vA; flat varying uint vO; uniform highp usampler2D tBajo; flat varying float vVe; float vidE = 0.0, luzE = 0.0, brE = 0.92, meE = 0.0;
${GRANO}\n${GLSL_SORTEO}\n${GLSL_LUZ}`)
        .replace('#include <color_fragment>', `
{
  if ( vVe > 0.004 && granoE() < vVe ) discard;
  uint cl = vA.z & 15u, sem = vA.y; vec3 tin = vColor.rgb * vColor.rgb; vec2 dx = dFdx( vU ), dy = dFdy( vU ); vec4 c; float cristalE = 0.0, localE = -1.0; uint hE = 0u; uvec4 rotE = uvec4( 0u );
  if ( cl < 3u ) {      // fachadas
    float n = float( ( vA.z >> 4 ) & 15u ), L = float( vA.w ) * 0.01, H = ${PB.toFixed(1)} + ${PISO.toFixed(1)} * ( n - 1.0 ), h = vU.y; int nB = max( 1, int( floor( L / ${MOD} + 0.5 ) ) ); float bw = L / float( nB ); int j = clamp( int( floor( vU.x / bw ) ), 0, nB - 1 ); float fx = vU.x - ( float( j ) + 0.5 ) * bw, alt = ${PISO.toFixed(1)}, fy;
    int f = h < ${PB.toFixed(1)} ? 0 : 1 + int( floor( ( h - ${PB.toFixed(1)} ) / ${PISO.toFixed(1)} ) ), tipo, capa = 0; uint bal = ( vA.z >> 8 ) & 3u, tb = ( vA.z >> 10 ) & 3u, pc = ( vA.z >> 12 ) & 1u, pb = ( vA.z >> 13 ) & 7u; hE = h32( sem + uint( j ) * 7919u + uint( f ) * 104729u ); int lev = nivelDe( hE );
    vec4 med = uMed[ 0 ]; float vidM = 0.0;
    if ( cl == 0u ) { fy = fract( h / 3.0 ); capa = pb < 3u ? ${CAPA.ciega} + int( pb ) : 0; med = uMed[ 10 + int( min( pb, 3u ) ) ]; fx = mod( vU.x, ${MOD} ) - ${MOD / 2}; if ( pb < 3u ) tin = vec3( 0.0 ); }
    else if ( h > H || h < 0.0 ) { fy = 0.5; capa = 0; if ( h < 0.0 ) tin *= 0.72; }
    else if ( f == 0 ) { uvec4 bj = uvec4( 0u ); if ( vO > 0u ) { uint o = vO - 1u + uint( j ); bj = texelFetch( tBajo, ivec2( int( o & 1023u ), int( o >> 10 ) ), 0 ); tipo = int( bj.r & 15u ); rotE = bj; } else tipo = tipoBajo( pb, j, nB, sem, hE ); alt = ${PB.toFixed(1)}; fy = h / alt; capa = tipo == 1 ? ${CAPA.ven} + int( pc ) * 4 + lev : ${CAPA.bajo - PBL} + tipo; if ( tipo == 1 ) { fy = h / 3.0; if ( fy > 1.0 ) { capa = 0; fy = 0.5; } } med = uMed[ 9 ]; vidM = 0.2; }
    else { fy = fract( ( h - ${PB.toFixed(1)} ) / ${PISO.toFixed(1)} ); tipo = tipoPiso( cl, bal, j, nB, uint( n ), hE ); capa = tipo == 0 ? 0 : tipo == 1 ? ${CAPA.ven} + int( pc ) * 4 + lev : ${CAPA.bal} + int( tb ) * 8 + int( pc ) * 4 + lev; med = mix( uMed[ 1 ], uMed[ 2 + int( tb ) ], cl == 1u ? 0.1 : bal == 0u ? 0.0 : bal == 1u ? 0.5 : bal == 2u ? 0.7 : 1.0 ); vidM = 0.15; }
    vec3 uv = vec3( fx / ${MOD} + 0.5, fy, float( capa ) ); vec2 k = vec2( 1.0 / ${MOD}, 1.0 / alt ); vec2 gx = dx * k, gy = dy * k; c = textureGrad( tCap, uv, gx, gy );
    float lejE = smoothstep( 0.35, 1.0, max( length( vec2( dx.x, dy.x ) ) / bw, length( vec2( dx.y, dy.y ) ) / 3.0 ) ); c = mix( c, med, lejE );
    if ( cl != 0u ) cristalE = mix( textureGrad( tVid, uv, gx, gy ).r, vidM, lejE ); luzE = mix( float( ( hE >> 8 ) & 255u ) / 255.0, 0.21, lejE ); 
    if ( f == 0 && h >= 0.0 && h <= H && ( tipo == ${LOCA} || tipo == ${LOCB} || tipo == ${OFI} ) ) { float tuE = rotE.a > 0u ? float( ( rotE.b & 3u ) << 2 | rotE.a & 3u ) : float( hE >> 28 ); localE = max( abreC( rotE.a > 0u ? max( 1, int( rotE.r >> 6 ) ) : 1, tuE ), mediaC( tuE ) ); }
    if ( rotE.a > 0u ) { float ci = ( vU.y - 2.9 ) / 0.62; if ( ci > 0.0 && ci < 1.0 && abs( fx ) < bw * 0.5 - ( ( rotE.r & 32u ) > 0u ? 0.0 : 0.22 ) ) { c = vec4( pow( vec3( rotE.gba ) / 255.0, vec3( 2.2 ) ), 0.0 ); totalE = c.rgb * uNoche * 0.8 * abreC( int( rotE.r >> 6 ), float( ( rotE.b & 3u ) << 2 | rotE.a & 3u ) ); cristalE = 0.0; } else if ( ( rotE.r & 16u ) > 0u && vU.y > 2.3 && vU.y < 2.9 ) { c = vec4( pow( vec3( rotE.gba ) / 255.0, vec3( 2.2 ) ) * 0.8 + 0.06, 0.0 ); cristalE = 0.0; } }
    float cor = smoothstep( 0.06, 0.02, abs( h - H - 0.02 ) - 0.1 ) * float( cl == 2u ); c.rgb *= 1.0 - cor; c.a = mix( c.a, 0.85, cor ); tin = mix( tin, vec3( 0.82, 0.78, 0.7 ), cor );
    float s = 1.0 - 0.3 * exp( - max( h, 0.0 ) * 0.9 ) - 0.35 * smoothstep( 0.45, 0.0, H - h ) * step( h, H - 0.1 ) * float( cl == 2u ); c *= s;
  } else if ( cl == 3u ) { float bw = 5.0, u = mod( vU.x, bw ); int j = int( floor( vU.x / bw ) ); hE = h32( sem + uint( j ) * 7919u ); bool p = ( hE & 7u ) < 2u && vU.y < 4.0 && vU.y > 0.0 && ( vA.z >> 13 ) == 1u; vec2 e = p ? vec2( ( u - 2.5 ) / 4.4 + 0.5, vU.y / 4.4 ) : vec2( vU.x / 3.3, 0.5 ); c = textureGrad( tCap, vec3( clamp( e, 0.01, 0.99 ), p ? ${CAPA.porton}.0 : ${CAPA.nave}.0 ), dx / 4.4, dy / 4.4 ); c *= 1.0 - 0.3 * exp( - max( vU.y, 0.0 ) ); }
  else if ( cl == 4u ) { c = textureGrad( tCap, vec3( vU / 2.4, ${CAPA.piedra}.0 ), dx / 2.4, dy / 2.4 ); c.rgb *= tin * 1.5; }
  ${FR.GLSL}else if ( cl == 5u ) { c = vec4( 0.0, 0.0, 0.0, 0.8 ) * ( 1.0 - 0.3 * exp( - max( vU.y, 0.0 ) ) ); }
  else if ( cl < 12u ) {      // cubiertas: la foto da el color y el dibujo, el grano
    float g = textureGrad( tCap, vec3( vU / ${MOD}, float( ${CAPA.teja} + int( cl ) - 8 ) ), dx / ${MOD}, dy / ${MOD} ).a * 2.0; vec2 uv = ( vXY - uTrozo.xy ) * uTrozo.zw; vec3 fo = texture2D( uBase, ( vXY + vec2( ${-X0}.0, ${Y1}.0 ) ) / vec2( ${NI * AX}.0, ${NJ * AY}.0 ) ).rgb, fi = texture2D( uOrto, uv ).rgb; vec2 b = step( vec2( 0.001 ), uv ) * step( uv, vec2( 0.999 ) );
    fo = mix( fo, fi, uHayOrto * b.x * b.y ); fo = mix( tin * 0.62, fo * 0.6, uFoto * max( uHayBase, uHayOrto * b.x * b.y ) ); c = vec4( fo * mix( 1.0, g, cl == 8u ? 0.75 : 0.45 ), 0.0 );
  } else if ( cl == 13u ) { c = vec4( tin, 0.0 ); brE = 0.42; } else c = vec4( tin, 0.0 );
  diffuseColor.rgb = c.rgb + c.a * tin; { float mN = max( diffuseColor.r, max( diffuseColor.g, diffuseColor.b ) ), sN = mN > 0.0 ? 1.0 - min( diffuseColor.r, min( diffuseColor.g, diffuseColor.b ) ) / mN : 0.0; diffuseColor.rgb = mix( diffuseColor.rgb, vec3( dot( diffuseColor.rgb, vec3( 0.2126, 0.7152, 0.0722 ) ) ), uNoche * 0.62 * smoothstep( 0.45, 0.95, sN ) ); }      // de noche los colores vivos se apagan: un revoco rojo no parece encendido
  vidE = cristalE; brE = mix( brE, 0.12, cristalE ); meE = 0.62 * cristalE;
  luzE = cl < 3u && uNoche > 0.01 ? cristalE * uNoche * ( localE >= 0.0 ? localE : smoothstep( 0.0, 0.04, uEnc - luzE ) ) : 0.0;
  if ( luzE > 0.0 ) totalE = luzCasa( float( ( hE >> 16 ) & 255u ) / 255.0 ) * luzE;
}`)
        .replace('void main() {', 'vec3 totalE = vec3( 0.0 );\nvoid main() {')
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = brE;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = meE;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += totalE * 1.1;');
    };
    m.customProgramCacheKey = () => 'edificios-lejos'; return m;
  }
  function materialCerca() {
    const m = new THREE.MeshStandardMaterial({ map: tA, roughnessMap: tR, metalnessMap: tR, roughness: 1, metalness: 1, vertexColors: true, alphaTest: 0.45, side: THREE.DoubleSide }); mats.push(m);
    m.onBeforeCompile = sh => {
      sh.uniforms.uCuarto = uCuarto; sh.uniforms.tInt = uInt; sh.uniforms.tRot = uRot; sh.uniforms.uNoche = uNoche; sh.uniforms.uEnc = uEnc; sh.uniforms.uAb = U_ABRE; sh.uniforms.tVe = uVe;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform sampler2D tVe; attribute uint aP; flat varying float vVe;\n' + CRISTAL.v0).replace('#include <project_vertex>', '#include <project_vertex>\nvVe = texelFetch( tVe, ivec2( int( aP ) & 255, int( aP ) >> 8 ), 0 ).r;\n' + CRISTAL.v1);
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nflat varying float vVe;\n' + GRANO + '\n' + CRISTAL.f0).replace('#include <map_fragment>', 'if ( vVe < 0.996 && granoE() >= vVe ) discard;\n' + CRISTAL.map).replace('#include <color_fragment>', '#include <color_fragment>\nif ( vCz.x > 29.5 && vCz.x < 30.95 ) diffuseColor.rgb = mix( vColor.rgb * vColor.rgb, rotT.rgb, rotT.a ); else if ( vCz.x < 29.5 ) { float mN = max( diffuseColor.r, max( diffuseColor.g, diffuseColor.b ) ), sN = mN > 0.0 ? 1.0 - min( diffuseColor.r, min( diffuseColor.g, diffuseColor.b ) ) / mN : 0.0; diffuseColor.rgb = mix( diffuseColor.rgb, vec3( dot( diffuseColor.rgb, vec3( 0.2126, 0.7152, 0.0722 ) ) ), uNoche * 0.62 * smoothstep( 0.45, 0.95, sN ) ); }').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + CRISTAL.f1);
    };
    m.customProgramCacheKey = () => 'edificios-cerca'; if (!baja) { detalleFachada(m, anis); FR.ladrilloClaro(m); } return m;
  }
  async function texturas(L) {
    const at = pintaAtlas(alta ? 256 : 128); medCel = mideCeldas(at.c); await respira(); const n = alta ? 256 : 128, cp = pintaCapas(n, at.c); let t0 = performance.now(); for (const f of cp.T) { f(); if (performance.now() - t0 > 14) { await respira(); if (!vivo) return; t0 = performance.now(); } }
    const de = (cv, srgb) => { const t = new THREE.CanvasTexture(cv); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = anis; t.onUpdate = () => { t.onUpdate = null; cv.width = cv.height = 1; }; texs.push(t); return t; }; tA = de(at.c, true); tR = de(at.r);
    const pila = (d, F, srgb) => { const t = new THREE.DataArrayTexture(d, n, n, CAPA.nCapas); t.format = F; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = Math.min(4, anis); t.unpackAlignment = 1; t.needsUpdate = true; t.onUpdate = () => { t.onUpdate = null; t.image.data = null; }; texs.push(t); return t; };
    tCap = pila(cp.D, THREE.RGBAFormat, true); tVid = pila(cp.G, THREE.RedFormat, false);
    const it = await pintaInteriores(alta ? 512 : baja ? 128 : 256, respira); if (!vivo) return; const ti = new THREE.DataArrayTexture(it.data, it.n, it.n, it.capas); ti.colorSpace = THREE.SRGBColorSpace; ti.wrapS = THREE.RepeatWrapping; ti.minFilter = THREE.LinearMipmapLinearFilter; ti.magFilter = THREE.LinearFilter; ti.generateMipmaps = true; ti.anisotropy = Math.min(4, anis); ti.needsUpdate = true; ti.onUpdate = () => { ti.onUpdate = null; ti.image.data = null; }; texs.push(ti); uInt.value = ti;
    const ro = pintaRotulos([...FR.textos(), ...L.r.map((q, i) => ['r' + i, q[0]]), ...[...new Set(L.l.filter(q => q[5] >= 0).map(q => q[5] + 'r' + q[2]))].map(k => { const [i, j] = k.split('r').map(Number), z = L.e[i], t = L.r[j][0]; return ['e' + k, z[7] ? t.toLowerCase() : t, z[6] >= 0 ? LETRAS[z[6]] : undefined]; }), ...'0123456789ABCD'.split('').map(q => ['n' + q, q, 0]), ['cajero', 'CAJERO', 1], ['menu', 'MENÚ DEL DÍA', 5]]), tr = new THREE.CanvasTexture(ro.lienzo); tr.generateMipmaps = true; tr.minFilter = THREE.LinearMipmapLinearFilter; tr.anisotropy = Math.max(4, anis); tr.onUpdate = () => { tr.onUpdate = null; ro.lienzo.width = ro.lienzo.height = 1; }; texs.push(tr); uRot.value = tr; cajaR = ro.caja;
    const M = cp.med, media = (a, k) => { const s = [0, 0, 0, 0]; for (let i = 0; i < k; i++) for (let c = 0; c < 4; c++) s[c] += M[a + i][c] / k; return new THREE.Vector4(...s); };
    medias = [media(0, 1), media(CAPA.ven, 8), ...[0, 1, 2, 3].map(t => media(CAPA.bal + t * 8, 8)), media(0, 1), media(0, 1), media(0, 1), media(CAPA.bajo, 9), media(CAPA.ciega, 1), media(CAPA.ciega + 1, 1), media(CAPA.ciega + 2, 1), media(0, 1)];
  }

  // ---------- de lejos ----------
  const raiz = c => c.map(v => Math.sqrt(Math.max(0, Math.min(1, v))) * 255), aTeja = (p, q, f) => { const a = p[0] * f.nx + p[1] * f.ny - f.c, b = q[0] * f.nx + q[1] * f.ny - f.c; return a * b < -1e-6 ? a / (a - b) : 0; };      // dónde corta la cumbrera a un lado
  const parte = (r, f, s) => { const o = []; for (let i = 0; i < r.length; i++) { const p = r[i], q = r[(i + 1) % r.length], a = (p[0] * f.nx + p[1] * f.ny - f.c) * s, b = (q[0] * f.nx + q[1] * f.ny - f.c) * s; if (a >= 0) o.push(p); if (a > 0 && b < 0 || a < 0 && b > 0) { const t = a / (a - b); o.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } } return o; };
  const DECIMOS = Array.from({ length: 11 }, (_, i) => i / 10); function lejosPieza(e, W) {
    const col = raiz(tonoDe(e)), cub = raiz(lin(hex(e.t)).map(v => v * 1.15)), T = e.col, C = e.Y0 + e.H, L = ladosDe(e), bal = balDe(e, null);
    const tC = tonoDe(e), gC = (tC[0] + tC[1] + tC[2]) / 3, claro = raiz(tC.map(v => 0.25 + (gC + (v - gC) * 0.35) * 0.62));      // remates casi neutros: sobre ladrillo salían rosados
    W.hueco(L.length * (e.hip ? 48 : 20) + 60, L.length * (e.hip ? 140 : 36) + 120);
    for (const l of L) {
      const { p, q, L: an, nx, ny } = l, x = p[0], y = p[1], dx = (q[0] - x) / an, dy = (q[1] - y) / an, tm = e.falda ? aTeja(p, q, e.falda) : 0, pb = l.cl === CIEGA ? ciegaDe(e, l) : l.cl === NAVE ? (T === 'nave' ? 1 : 0) : pbDe(e, l), el = desde(e, l), eh = el.h, vy = z => { const v = z - el.Y0; return eh !== PISO && !l.fr && v > PB ? PB + (v - PB) * PISO / eh : v; };
      const bits = (l.fr ? 6 : l.cl) | Math.min(15, el.n) << 4 | balDe(e, l) << 8 | tbDe(e) << 10 | e.pc << 12 | pb << 13, cm = Math.min(65535, an * 100), z0 = T === 'marquesina' ? C - 0.45 : l.z0; let a = -1, b = -1, u = -1;
      W.bj = 0; if (l.fr) { while ((tabla.length / 4 & 1023) > 1021) tabla.push(0, 0, 0, 0); W.bj = tabla.length / 4 + 1; tabla.push(...FR.tabla(l)); } else if (l.cl === CALLE) { const m = bajosDe(e, l); W.bj = tabla.length / 4 + 1; for (const q of m) { const lo = q.loc, c = lo ? lo.mar[0] : 0; const tu = lo ? turnoDe(lo) : 0; tabla.push(q.tp | (lo && lo.toldo ? 16 : 0) | (lo && lo.n > 1 ? 32 : 0) | (lo ? lo.cls << 6 : 0), ...(lo ? [Math.max(1, c >> 16 & 255), c >> 8 & 252 | tu >> 2, Math.max(4, c & 252) | tu & 3] : [0, 0, 0]));      /* en los bits bajos del color va el turno del local: no se nota */ } }
      for (const t of e.hip && an > 2 ? DECIMOS : tm ? [0, tm, 1] : [0, 1]) { const X = x + dx * an * t, Y = y + dy * an * t, z = C + e.pretil + faldon(e, X, Y), M = eh !== PISO && !l.fr && z0 < el.Y0 + PB - 0.1 && z > el.Y0 + PB + 0.1, yM = M ? el.Y0 + PB : z, c = W.v(X, z0, -Y, nx, 0, -ny, an * t, vy(z0), col, e.k, l.sem, bits, cm), d = W.v(X, yM, -Y, nx, 0, -ny, an * t, vy(yM), col, e.k, l.sem, bits, cm), g = M ? W.v(X, z, -Y, nx, 0, -ny, an * t, vy(z), col, e.k, l.sem, bits, cm) : -1; if (a >= 0) { W.tri(a, c, d); W.tri(a, d, b); if (g >= 0 && u >= 0) { W.tri(b, d, g); W.tri(b, g, u); } } a = c; b = d; u = g; }
      if (l.fr && l.g && (l.fr.cor || l.fr.tor !== undefined)) FR.coronaLejos(W, el, l, FIJA);
      if (e.pretil && an > 0.5) {      // cara de dentro y remate del pretil
        W.bj = 0; const g = 0.2, z = C + e.pretil, P = (t, o, w, m0, m1, m2) => W.v(x + dx * t - nx * o, w, -(y + dy * t - ny * o), m0, m1, m2, 0, 0, claro, e.k, 0, FIJA, 0);
        let i = P(an, g, C - 0.05, -nx, 0, ny); P(0, g, C - 0.05, -nx, 0, ny); P(0, g, z, -nx, 0, ny); P(an, g, z, -nx, 0, ny); W.tri(i, i + 1, i + 2); W.tri(i, i + 2, i + 3); i = P(0, 0, z, 0, 1, 0); P(an, 0, z, 0, 1, 0); P(an, g, z, 0, 1, 0); P(0, g, z, 0, 1, 0); W.tri(i, i + 1, i + 2); W.tri(i, i + 2, i + 3);
      }
    }
    W.bj = 0;
    // cubierta
    if (T === 'marquesina') techoBajo(e, W, C - 0.43, claro);
    const f = e.falda, V2 = l => l.map(p => new THREE.Vector2(p[0], p[1])), tapa = (r, hu, u, v, N, zz, clase, c) => {
      const pts = [r, ...hu].flat(), caras = THREE.ShapeUtils.triangulateShape(V2(r), hu.map(V2)), o = W.n; W.hueco(pts.length, caras.length * 3); for (const p of pts) W.v(p[0], zz(p[0], p[1]), -p[1], N[0], N[1], N[2], u(p), v(p), c, e.k, 0, clase, 0);
      for (const [a, b, d] of caras) { const A = pts[a], B = pts[b], D = pts[d]; if ((B[0] - A[0]) * (D[1] - A[1]) - (B[1] - A[1]) * (D[0] - A[0]) > 0) W.tri(o + a, o + b, o + d); else W.tri(o + a, o + d, o + b); }
    };
    if (T === 'cupula') cupula(e, W, C, cub); else if (e.hip) for (const [r, a, b, c] of FR.panos(e)) { const s = c === null ? 0 : e.hip.s, n = Math.hypot(s, 1); tapa(r, [], p => p[1] * (a || 1) - p[0] * b, p => (p[0] * a + p[1] * b) * n, [a * s / n, 1 / n, -b * s / n], (x, y) => C + faldon(e, x, y), TEJA, cub); } else if (f) for (const s of [1, -1]) { const r = parte(e.an[0], f, s); if (r.length < 3) continue; const k = f.hc / f.m, n = Math.hypot(k, 1); tapa(r, [], p => p[0] * f.dx + p[1] * f.dy, p => -(p[0] * f.nx + p[1] * f.ny - f.c) * s * n, [f.nx * s * k / n, 1 / n, -f.ny * s * k / n], (x, y) => C + faldon(e, x, y), TEJA, cub); }
    else { const L0 = L[0] || { p: [0, 0], q: [1, 0], L: 1 }, dx = (L0.q[0] - L0.p[0]) / L0.L, dy = (L0.q[1] - L0.p[1]) / L0.L; tapa(e.an[0], e.an.slice(1), p => p[0] * dx + p[1] * dy, p => p[1] * dx - p[0] * dy, [0, 1, 0], () => C + 0.02, e.cub, cub); if (!T && e.n >= 4 && e.A > 90) caseton(e, W, C, claro, cub, dx, dy); }
  }
  /** Porches y marquesinas: su techo visto desde abajo, con la viga del canto por dentro. */
  function techoBajo(e, W, z, col) {
    e.bajoM = 0; const V2 = l => l.map(p => new THREE.Vector2(p[0], p[1])), pts = e.an.flat(), o = W.n; W.hueco(pts.length + 1, pts.length * 6); W.bj = 0; const gris = col.map(v => v * 0.86); for (const p of pts) W.v(p[0], z, -p[1], 0, -1, 0, 0, 0, gris, e.k, 0, 13, 0);
    for (const [a, b, d] of THREE.ShapeUtils.triangulateShape(V2(e.an[0]), e.an.slice(1).map(V2))) { const A = pts[a], B = pts[b], D = pts[d]; const S = (B[0] - A[0]) * (D[1] - A[1]) - (B[1] - A[1]) * (D[0] - A[0]); e.bajoM += Math.abs(S) / 2; if (S > 0) W.tri(o + a, o + d, o + b); else W.tri(o + a, o + b, o + d); }
  }
  // casetón de la escalera en la azotea: solo si el Catastro no trae ya un cuerpo más alto en la finca. Sitio y medidas, supuestos
  let masAlto = null; function caseton(e, W, C, col, cub, dx, dy) {
    if (!masAlto) { masAlto = new Map(); for (const q of E) masAlto.set(q.id, Math.max(masAlto.get(q.id) || 0, q.Y0 + q.H)); } if (masAlto.get(e.id) > C + 0.5 || (e.sem & 7) === 0) return;
    const r = azar(e.sem ^ 0x3c5a), a = 1.35 + r() * 0.3, b = 1.7 + r() * 0.5, h = 2.3 + r() * 0.35, calles = ladosDe(e).filter(l => l.b === 2 || l.b === 3); let me = null;
    for (let i = 0; i < 24; i++) { const x = e.x0 + (e.x1 - e.x0) * r(), y = e.y0 + (e.y1 - e.y0) * r(), m = 1.1; if (![[-1, -1], [1, -1], [1, 1], [-1, 1], [0, 0]].every(([u, v]) => { const U = u * (a + m), V = v * (b + m); return esta(e, x + dx * U - dy * V, y + dy * U + dx * V); })) continue; let d = 6; for (const l of calles) d = Math.min(d, Math.abs((x - l.p[0]) * l.nx + (y - l.p[1]) * l.ny)); if (!me || d > me[0]) me = [d, x, y]; } if (!me) return;
    const [, x, y] = me, Q = [[-a, -b], [a, -b], [a, b], [-a, b]].map(([u, v]) => [x + dx * u - dy * v, y + dy * u + dx * v]), osc = [22, 20, 18], cara = (p, q, z0, z1, o, c) => { const L = Math.hypot(q[0] - p[0], q[1] - p[1]), nx = (q[1] - p[1]) / L, ny = -(q[0] - p[0]) / L, V = (t, z) => W.v(p[0] + t[0] + nx * o, z, -(p[1] + t[1] + ny * o), nx, 0, -ny, 0, 0, c, e.k, 0, FIJA, 0), z = [0, 0], w = [q[0] - p[0], q[1] - p[1]]; const i = V(z, z0); V(w, z0); V(w, z1); V(z, z1); W.tri(i, i + 1, i + 2); W.tri(i, i + 2, i + 3); };
    W.hueco(44, 66); W.bj = 0; for (let i = 0; i < 4; i++) cara(Q[i], Q[(i + 1) % 4], C, C + h, 0, col); const [p, q] = [Q[0], Q[1]], t = (p, q, k) => [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]; cara(t(p, q, 0.3), t(p, q, 0.62), C + 0.02, C + 2.02, 0.012, osc);
    const T4 = Q.map(([u, v]) => [x + (u - x) * 1.09, y + (v - y) * 1.09]); for (let i = 0; i < 4; i++) cara(T4[i], T4[(i + 1) % 4], C + h, C + h + 0.14, 0, col); for (const [z, ny] of [[C + h + 0.14, 1], [C + h, -1]]) { const i = W.n; for (const v of T4) W.v(v[0], z, -v[1], 0, ny, 0, 0, 0, ny > 0 ? cub : col, e.k, 0, FIJA, 0); if (ny > 0) { W.tri(i, i + 1, i + 2); W.tri(i, i + 2, i + 3); } else { W.tri(i, i + 2, i + 1); W.tri(i, i + 3, i + 2); } } total.casetones = (total.casetones || 0) + 1;
  }
  // media naranja de teja vidriada azul con sus nervios blancos (se ven en la foto): la Assumpció y las Agustines
  function cupula(e, W, C) {
    const r = Math.sqrt(e.A / Math.PI) * 1.02, azul = raiz([0.03, 0.045, 0.13]), nervio = raiz([0.66, 0.66, 0.68]), S = 32, F = 9; W.hueco((S + 1) * (F + 1) * 2 + 60, S * F * 6 + 60); const o = W.n, a0 = Math.atan2(e.an[0][0][1] - e.cy, e.an[0][0][0] - e.cx);
    for (let j = 0; j <= F; j++) for (let i = 0; i <= S; i++) { const a = a0 + i / S * TAU, b = j / F * Math.PI / 2, m = i % 4 === 0, q = r * (m ? 1.03 : Math.cos(Math.PI / 8) / Math.cos(((i % 4) / 4 - 0.5) * TAU / 8) * 1.01), R = q * Math.cos(b); W.v(e.cx + Math.cos(a) * R, C + r * 0.86 * Math.sin(b), -(e.cy + Math.sin(a) * R), Math.cos(a) * Math.cos(b), Math.sin(b), -Math.sin(a) * Math.cos(b), 0, 0, m ? nervio : azul, e.k, 0, CUPULA, 0); }
    for (let j = 0; j < F; j++) for (let i = 0; i < S; i++) { const a = o + j * (S + 1) + i; W.tri(a, a + 1, a + S + 2); W.tri(a, a + S + 2, a + S + 1); }
    const y = C + r * 0.86, n = W.n, w = 0.5; for (const [z, k] of [[y - 0.2, 1], [y + 1.5, 1], [y + 2.6, 0.02]]) for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) W.v(e.cx + a * w * k, z, -(e.cy + b * w * k), a * 0.7, 0.1, -b * 0.7, 0, 0, nervio, e.k, 0, FIJA, 0); for (let j = 0; j < 2; j++) for (let i = 0; i < 4; i++) { const a = n + j * 4 + i, b = n + j * 4 + (i + 1) % 4; W.tri(a, b, b + 4); W.tri(a, b + 4, a + 4); }      // linterna
  }
  const trozos = new Map(), geos = [], tabla = [];
  async function montaLejos() {
    FR.reserva(E, ladosDe, faldon, desde); const horno = FR.hornea(kFR, respira).then(t => texs.push(t));
    const por = new Map(); for (const e of E) { const c = Math.max(0, Math.min(NI - 1, Math.floor((e.cx - X0) / AX))) + '_' + Math.max(0, Math.min(NJ - 1, Math.floor((Y1 - e.cy) / AY))); if (!por.has(c)) por.set(c, []); por.get(c).push(e); }
    const W = new Lejana(120000); let t0 = performance.now();
    for (const [c, l] of por) {
      W.n = W.i = 0; for (const e of l) { lejosPieza(e, W); if (performance.now() - t0 > 12) { await respira(); if (!vivo) return; t0 = performance.now(); } }
      const g = new THREE.BufferGeometry(), at = (n, a, k, nor, ent) => { const b = new THREE.BufferAttribute(a.slice(0, W.n * k), k, nor); if (ent) b.gpuType = THREE.IntType; b.onUpload(function () { this.array = null; }); g.setAttribute(n, b); return b; };
      const cab = new THREE.Box3(); for (let i = 0; i < W.n; i++) { const x = W.p[i * 3], y = W.p[i * 3 + 1], z = W.p[i * 3 + 2]; if (x < cab.min.x) cab.min.x = x; if (y < cab.min.y) cab.min.y = y; if (z < cab.min.z) cab.min.z = z; if (x > cab.max.x) cab.max.x = x; if (y > cab.max.y) cab.max.y = y; if (z > cab.max.z) cab.max.z = z; }
      at('position', W.p, 3); at('normal', W.nm, 4, true); at('aU', W.u, 2); at('color', W.c, 4, true); at('aI', W.a, 4, false, true); at('aO', W.o, 1, false, true); const ix = new THREE.BufferAttribute(W.ix.slice(0, W.i), 1); g.setIndex(ix); ix.onUpload(function () { this.array = null; }); g.boundingBox = cab; g.boundingSphere = cab.getBoundingSphere(new THREE.Sphere()); total.tri += W.i / 3; geos.push(g); total.memL = (total.memL || 0) + W.n * 36 + W.i * 4;
      const [i, j] = c.split('_').map(Number), m = materialLejos([i, j]), o = new THREE.Mesh(g, m); o.name = 'edificios-' + c; o.matrixAutoUpdate = false; o.castShadow = o.receiveShadow = true; o.raycast = sinRayo; grupo.add(o); trozos.set(c, { o, m, U: m.userData.U, meta: 0 }); const f = fotos.get(c); if (f) ponFoto(i, j, f);
    }
    const alt2 = Math.max(1, Math.ceil(tabla.length / 4096)), D = new Uint8Array(alt2 * 4096); D.set(tabla); tabla.length = 0; const t = new THREE.DataTexture(D, 1024, alt2, THREE.RGBAIntegerFormat, THREE.UnsignedByteType); t.internalFormat = 'RGBA8UI'; t.needsUpdate = true; texs.push(t); uBajo.value = t; await horno;
  }
  const kFR = { sorteo, nivel: nivelDe, anchoTxt: (k, alto, ancho) => { const c = cajaR.get(k); return c ? Math.min(alto, ancho / c[4]) * c[4] : 0; } }, LUNAC = trozo(UV.vent2, 0.1, 0.1, 0.42, 0.9);

  // ---------- de cerca: una pieza ----------
  const DADO = [[0.62, 0.6, 0.56], [0.72, 0.52, 0.34], [0.46, 0.5, 0.52], [0.8, 0.76, 0.68], [0.56, 0.36, 0.28]], BLANCO = [1, 1, 1], CLARO = lin([0.93, 0.91, 0.86]), HIERRO = [0.03, 0.031, 0.034], PER = [[0.80, 0.77, 0.69], [0.25, 0.14, 0.08]];
  function* cerca(e, A) {      // cede el turno en cada lado de la casa: una manzana grande ya no se lleva 14 ms de un golpe
    if (e.oc) return;
    A.k = e.k; const Y0 = e.Y0, tinte = tonoDe(e), T = e.col, H = e.H, est = e.est, casa = est.pb === 0 || est.pb === 3, muro = T && T !== 'mercado' && T !== 'escuela' ? 'yeso' : est.muro, tM = muro === 'yeso' ? tinte : BLANCO, MU = UV[muro], liso = LISO, rs = azar(e.sem ^ e.k * 977);
    const vb = h32(e.sem ^ 0x51f3), recerco = (T === '' || !T) && (vb & 7) < (casa ? 3 : 1), tRec = [CLARO, [0.62, 0.6, 0.56], CLARO, tinte.map(v => Math.min(1, v * 1.35)), [0.5, 0.34, 0.24]][(vb >>> 3) % 5], postigo = casa && (vb >>> 6 & 7) === 0 && [[0.05, 0.16, 0.1], [0.16, 0.08, 0.04], [0.1, 0.2, 0.3], [0.5, 0.5, 0.48]][vb >>> 9 & 3], forja = !casa && e.n > 2 ? vb >>> 11 & 3 : 3, toldoV = est.toldoV ?? (!casa && e.n > 2 && (vb >>> 13 & 7) < 3), colT = [[0.12, 0.3, 0.2], [0.55, 0.42, 0.2], [0.42, 0.1, 0.07], [0.14, 0.24, 0.42], [0.62, 0.58, 0.48]][(vb >>> 16) % 5];
    const carp = est.pc ? [0.16, 0.1, 0.06] : [0.72, 0.71, 0.68], hierro = est.tb === 1 ? [[0.62, 0.62, 0.6], [0.1, 0.07, 0.05], [0.5, 0.49, 0.46]][e.sem % 3] : HIERRO, tb = tbDe(e);
    for (const l of ladosDe(e)) {
      yield; const { p, L, nx, ny, cl, sem } = l, bal = balDe(e, l), limpio = l.limpio, tx = (l.q[0] - p[0]) / L, ty = (l.q[1] - p[1]) / L, el = desde(e, l), Y0 = el.Y0, H = el.H, nP = el.n, PI = el.h, b0 = l.z0 - Y0, rng = azar(sem * 31 + 5);
      const P = (t, o, y) => [p[0] + tx * t + nx * o, Y0 + y, -(p[1] + ty * t + ny * o)];
      const pl = (t0, t1, y0, y1, u, o = 0) => A.cuad(P(t0, o, y0), P(t1, o, y0), P(t1, o, y1), P(t0, o, y1), u);
      const cj = (t0, t1, o0, o1, y0, y1, u, quieto) => { A.vuela = !quieto; A.cuad(P(t0, o1, y0), P(t1, o1, y0), P(t1, o1, y1), P(t0, o1, y1), u); A.cuad(P(t0, o1, y1), P(t1, o1, y1), P(t1, o0, y1), P(t0, o0, y1), u); A.cuad(P(t0, o0, y0), P(t1, o0, y0), P(t1, o1, y0), P(t0, o1, y0), u); A.cuad(P(t0, o0, y0), P(t0, o1, y0), P(t0, o1, y1), P(t0, o0, y1), u); A.cuad(P(t1, o1, y0), P(t1, o0, y0), P(t1, o0, y1), P(t1, o1, y1), u); A.vuela = false; };
      const suelo = t => Math.max(b0 + 0.05, Math.min(0, alto(p[0] + tx * t + nx * 0.4, p[1] + ty * t + ny * 0.4) + ACERA - Y0));      // la acera delante de cada hueco, en calle en cuesta
      { const y0 = Y0 + suelo(0.3), y1 = Y0 + suelo(L - 0.3); A.mu = { x: p[0], z: -p[1], tx, ty, L, y0, y1, top: Y0 + H - (y0 + y1) / 2 }; }
      const tm = e.falda ? aTeja(p, l.q, e.falda) : 0, cima = t => H + e.pretil + (e.falda || e.hip ? faldon(e, p[0] + tx * t, p[1] + ty * t) : 0), cortes = e.hip && L > 2 ? Array.from({ length: Math.ceil(L) + 1 }, (_, i) => L * i / Math.ceil(L)) : tm ? [0, tm * L, L] : [0, L];
      const remate = (y, M) => { for (let i = 0; i + 1 < cortes.length; i++) { const a = cortes[i], b = cortes[i + 1]; if (Math.max(cima(a), cima(b)) > y + 0.02) { const n = Math.max(1, Math.round((b - a) / MOD)); for (let j = 0; j < n; j++) { const s = a + (b - a) * j / n, w = a + (b - a) * (j + 1) / n; A.cuad(P(s, 0, y), P(w, 0, y), P(w, 0, Math.max(y, cima(w))), P(s, 0, Math.max(y, cima(s))), trozo(M, 0, 0, 1, 0.35)); } } } };
      const alero = () => {      // vuelo de la teja, con su canto y su sombra
        if (!e.falda || cl === CIEGA) return; const f = e.falda, d = (nx * f.nx + ny * f.ny), o = Math.abs(d) > 0.5 ? 0.42 : 0.18, u = UV.teja; for (let i = 0; i + 1 < cortes.length; i++) { const a = cortes[i], b = cortes[i + 1], za = cima(a), zb = cima(b), c = Math.abs(d) > 0.5 ? f.hc / f.m * o : 0; A.vuela = true; A.f = null; const n = Math.max(1, Math.round((b - a) / MOD));
          for (let j = 0; j < n; j++) { const s = a + (b - a) * j / n, w = a + (b - a) * (j + 1) / n, zs = za + (zb - za) * j / n, zw = za + (zb - za) * (j + 1) / n; A.t = [0.82, 0.82, 0.82]; A.cuad(P(s, o, zs - c + 0.09), P(w, o, zw - c + 0.09), P(w, -0.04, zw + 0.09), P(s, -0.04, zs + 0.09), trozo(u, 0, 0, 1, 0.12)); A.t = [0.55, 0.47, 0.4]; A.cuad(P(s, o, zs - c + 0.02), P(w, o, zw - c + 0.02), P(w, o, zw - c + 0.09), P(s, o, zs - c + 0.09), trozo(u, 0, 0.05, 1, 0.08)); A.t = CLARO.map(v => v * 0.7); A.cuad(P(s, 0, zs - 0.1), P(w, 0, zw - 0.1), P(w, o, zw - c + 0.02), P(s, o, zs - c + 0.02), liso); }
          A.vuela = false; }
      };
      if (l.fr) { yield* FR.cerca(A, el, l, { P, suelo, K: kFR, U: UV, trozo, LISO, letras, media: medCel, cristalUV: LUNAC }); const [m, t] = FR.muro(l, medCel); A.t = t; A.f = null; remate(H, UV[m]); if (FR.conAlero(l)) alero(); A.t = BLANCO; continue; }      // fachada leída de su foto
      if (T === 'marquesina') { A.t = tinte; pl(0, L, H - 0.45, H, liso); A.t = [0.4, 0.4, 0.42]; cj(0.05, 0.17, -0.16, -0.04, b0, H - 0.45, UV.metal); continue; }
      if (cl === CIEGA) {      // medianera: revoco viejo, ladrillo tosco o la misma pintura
        const m = ciegaDe(e, l), base = m === 3 ? MU : UV[['medRev', 'medLad', 'medianera'][m]]; A.t = m === 3 ? tM : BLANCO; const J = Math.max(1, Math.round(L / 3.6)), K = Math.max(1, Math.round((H - b0) / 3)), y1 = (H - b0) / K;
        if (H > b0 + 0.05) for (let k = 0; k < K; k++) for (let j = 0; j < J; j++) { A.f = k ? null : [0.72, 1]; const u = (j * 7 + k * 3 + e.sem) % 2 ? [base[2], base[1], base[0], base[3]] : base; pl(L * j / J, L * (j + 1) / J, b0 + y1 * k, b0 + y1 * (k + 1), u); } A.f = null; remate(Math.max(H, b0), base);
        if (H - b0 > 3.5 && L > 3.5) { const q = rng(), ladr = UV.medLad, cap = (x0, x1, y0, y1, u, c, o) => { x1 = Math.min(L - 0.05, x1); y1 = Math.min(H - 0.1, y1); if (x1 - x0 < 0.2 || y1 - y0 < 0.1) return; const J = Math.max(1, Math.round((x1 - x0) / 3.3)), K = Math.max(1, Math.round((y1 - y0) / 3.3)); A.t = c; for (let j = 0; j < J; j++) for (let k = 0; k < K; k++) pl(x0 + (x1 - x0) * j / J, x0 + (x1 - x0) * (j + 1) / J, y0 + (y1 - y0) * k / K, y0 + (y1 - y0) * (k + 1) / K, u, o); };
          if (q < 0.45) { const h1 = b0 + (H - b0) * (0.35 + rng() * 0.35), h2 = h1 - 0.4 - rng() * 1.4, a = L * rng() * 0.25, b = L * (0.7 + rng() * 0.3), g = 0.14, c = m === 1 ? CLARO.map(v => v * 0.85) : [0.16, 0.14, 0.12], mm = (a + b) / 2, dos = rng() < 0.5; A.t = c; const tira = (x0, y0, x1, y1) => A.cuad(P(x0, 0.012, y0), P(x1, 0.012, y1), P(x1, 0.012, y1 + g), P(x0, 0.012, y0 + g), liso); if (dos) { tira(a, h2, mm, h1); tira(mm, h1, b, h2); } else tira(a, h2, b, h1); if (m !== 1 && !dos && rng() < 0.6) { A.t = [0.86, 0.82, 0.74]; A.cuad(P(a, 0.008, b0), P(b, 0.008, b0), P(b, 0.008, h1), P(a, 0.008, h2), trozo(UV.medRev, 0, 0, 1, 1)); } }      // línea del tejado que hubo pegado
          if (m !== 1) for (let i = 0, n = 1 + rng() * 3 | 0; i < n; i++) { const x = rng() * L * 0.8, y = b0 + rng() * (H - b0) * 0.8, w = 0.5 + rng() * 1.5, k = 0.3 + rng() * 1.2; if (rng() < 0.45) desconche(A, P, x + w / 2, y + k / 2, w / 2, k / 2, rng); else cap(x, x + w, y, y + k, trozo(UV.medRev, 0.1, 0.1, 0.5, 0.4), [0.7 + rng() * 0.3, 0.7 + rng() * 0.2, 0.68], 0.01); }
          if (rng() < 0.35) { A.t = [0.55, 0.53, 0.5]; const x = L * (0.15 + rng() * 0.7); cj(x, x + 0.11, 0.01, 0.12, Math.max(b0, 0), H - 0.2, UV.metal); } if (rng() < 0.4) { const n = nP - 1, x = L * (0.2 + rng() * 0.6); for (let f = 1; f <= n; f++) { const y = PB + (f - 1) * PI + 1.9; if (y < b0 + 0.3) continue; A.t = [0.2, 0.2, 0.2]; pl(x, x + 0.24, y, y + 0.24, UV.celosia, 0.012); } } A.f = null; }
        if (L > 5 && nP > 2 && rng() < 0.4 && H - b0 > 3) { A.t = [0.8, 0.8, 0.78]; const a = L * (0.25 + rng() * 0.5), y = H - 2.2; cj(a, a + 0.85, 0.05, 0.36, y, y + 0.6, UV.aire); } continue;
      }
      if (cl === LISA || cl === PIEDRA || cl === NAVE) {
        const M = cl === PIEDRA ? UV.sillar : cl === NAVE && e.sem % 3 === 0 ? UV.chapa : MU, g = cl === NAVE ? 5 : cl === PIEDRA ? 2.6 : 3.3, J = Math.max(1, Math.round(L / g)), K = Math.max(1, Math.round((H - b0) / (cl === PIEDRA ? 2.6 : 3.2))), y1 = (H - b0) / K, w = L / J; A.t = cl === LISA || cl === NAVE ? tM : tinte.map(v => Math.min(1, v * 1.25));
        const pt = []; if (cl === NAVE) for (let j = 0; j < J; j++) { const h = sorteo(sem, j, 0); if ((h & 7) < 2 && w > 3.6 && b0 < 0.5 && T === 'nave') pt.push(j); }
        for (let j = 0; j < J; j++) for (let k = 0; k < K; k++) { A.f = k ? null : [0.7, 1]; if (pt.includes(j) && k === 0) { const a = j * w, b = a + w, s = suelo(a + w / 2), h = Math.min(4, H - 0.8), i = Math.min(0.6, w * 0.14); pl(a, a + i, b0, b0 + y1 * K, trozo(M, 0, 0, 0.2, 1)); pl(b - i, b, b0, b0 + y1 * K, trozo(M, 0.8, 0, 1, 1)); pl(a + i, b - i, s + h, b0 + y1 * K, trozo(M, 0.2, 0.8, 0.8, 1)); A.t = [[0.6, 0.62, 0.62], [0.3, 0.42, 0.52], [0.5, 0.5, 0.48], [0.36, 0.44, 0.38]][(sem + j) % 4]; A.f = [0.8, 0.8]; pl(a + i, b - i, s, s + h, UV.porton, -0.25); A.t = CLARO; A.f = [0.6, 0.6]; A.cuad(P(a + i, 0, s), P(a + i, -0.25, s), P(a + i, -0.25, s + h), P(a + i, 0, s + h), liso); A.cuad(P(b - i, -0.25, s), P(b - i, 0, s), P(b - i, 0, s + h), P(b - i, -0.25, s + h), liso); A.cuad(P(a + i, -0.25, s + h), P(b - i, -0.25, s + h), P(b - i, 0, s + h), P(a + i, 0, s + h), liso); A.t = tM; } else if (!(pt.includes(j) && k > 0)) pl(j * w, (j + 1) * w, b0 + y1 * k, b0 + y1 * (k + 1), M); }
        A.f = null; remate(H, M);
        if (T === 'iglesia' || T === 'campanario' || T === 'cupula' || T === 'museo') {      // huecos altos y pocos; en la torre, el de las campanas
          const vano = (t, w, y, h, arco) => { A.t = [0.09, 0.085, 0.08]; A.f = null; pl(t - w / 2, t + w / 2, y, y + h, LUNA, 0.012); if (arco) for (let i = 0; i < 6; i++) { const a = Math.PI * i / 6, b = Math.PI * (i + 1) / 6, r = w / 2; A.cuad(P(t + Math.cos(a) * r, 0.012, y + h), P(t + Math.cos(a) * r, 0.012, y + h + Math.sin(a) * r), P(t + Math.cos(b) * r, 0.012, y + h + Math.sin(b) * r), P(t + Math.cos(b) * r, 0.012, y + h), LUNA); } A.t = CLARO.map(v => v * 0.9); cj(t - w / 2 - 0.12, t - w / 2, 0, 0.07, y, y + h, liso); cj(t + w / 2, t + w / 2 + 0.12, 0, 0.07, y, y + h, liso); cj(t - w / 2 - 0.16, t + w / 2 + 0.16, 0, 0.1, y - 0.12, y, liso); };
          if (T === 'campanario') { if (L > 3) { vano(L / 2, 1.3, H - 5.2, 2.2, 1); } A.t = CLARO; for (const y of [8, 16, H - 6.4, H - 0.4]) cj(-0.05, L + 0.05, 0, 0.22, y, y + 0.3, liso); }
          else if (T === 'cupula') { if (L > 2) vano(L / 2, 1.1, 12.2, 0.7, 1); }
          else if (T === 'museo') { for (let t = 2.4; t < L - 1.5; t += 4.2) { vano(t, 0.9, 3.9, 1.1, 0); if ((t * 10 | 0) % 3 === 0) vano(t, 1.1, 0.9, 1.4, 0); } }
          else { const n = Math.floor(L / 5.5); for (let i = 0; i < n; i++) if (H > 7) vano(L * (i + 0.5) / n, 1.05, H * 0.56, 1.5, 1); if (l.b > 1 && L > 7) { const t = L / 2, s = suelo(t); vano(t, 2.1, s, 2.9, 1); A.t = [0.8, 0.8, 0.8]; pl(t - 0.98, t + 0.98, s, s + 2.85, UV.puerta0, 0.03); } }
          if (T !== 'cupula' && T !== 'museo') { A.t = CLARO; cj(0, L, 0, 0.24, H - 0.25, H, liso); }
        } alero(); if (cl === LISA) { A.t = CLARO; if (l.b > 1 && !e.falda && T !== 'ruina') cj(0, L, 0, 0.2, H - 0.14, H + 0.06, liso); } continue;
      }
      // ---- fachadas con huecos ----
      const nB = nMod(L, cl), bw = L / nB, pb = pbDe(e, l), calle = cl === CALLE, pt = l.sem % nB;
      const rejaDe = (a, b, y0, y1, o) => { A.t = HIERRO; A.f = null; A.vuela = true; pl(a, b, y0, y1, UV.rejaV, o); A.vuela = false; };
      const MB = e.bajo ? UV.aplacado : pb === 1 || pb === 2 ? UV[['yeso', 'aplacado', 'frente', 'yeso', 'aplacado'][est.dado]] : MU, tB = e.bajo ? e.bajo : pb === 1 || pb === 2 ? (est.dado % 3 === 0 ? (muro === 'yeso' ? tinte : CLARO) : [0.86, 0.84, 0.8]) : tM;
      // hueco con su grueso de muro. y: suelo del piso; alt: su alto; sy: antepecho. Devuelve [a, b, y0, y1]
      const hueco = (t0, y, alt, w, h, sy, celda, som, op = {}) => {
        const M = op.M || MU, tt = op.t || tM, a = (bw - w) / 2, b = a + w, k = t => t / bw, v = z => Math.min(1, z / alt), d = -0.2, y0 = y + sy, y1 = y0 + h, pie = op.pie || 1, x0 = t0 + a, x1 = t0 + b, qy = (sy > 0.02 ? 0 : 10) - y; A.t = tt;
        A.f = [pie, som]; pl(t0, x0, y, y + alt, trozo(M, 0, 0, k(a), 1)); pl(x1, t0 + bw, y, y + alt, trozo(M, k(b), 0, 1, 1)); if (sy > 0.02) { if (op.alf) { const hw = w / 2, c = z => [[-hw, y0 - z, 0.48, hw], [hw, y0 - z, 0.48, hw]]; A.q = [...c(y), c(y0)[1], c(y0)[0]]; } pl(x0, x1, y, y0, trozo(M, k(a), 0, k(b), v(sy))); A.q = null; } pl(x0, x1, y1, y + alt, trozo(M, k(a), v(sy + h), k(b), 1));
        A.t = tt === BLANCO ? CLARO : tt; A.f = [0.78, 0.6]; A.cuad(P(x0, 0, y0), P(x0, d, y0), P(x0, d, y1), P(x0, 0, y1), liso); A.cuad(P(x1, d, y0), P(x1, 0, y0), P(x1, 0, y1), P(x1, d, y1), liso); A.f = [0.5, 0.55]; A.cuad(P(x0, d, y1), P(x1, d, y1), P(x1, 0, y1), P(x0, 0, y1), liso);
        A.t = op.tc || BLANCO; A.f = [1, 0.62]; if (op.luz) A.q = [[-w / 2, qy + y0, 4 + op.luz[0], op.luz[1]], [w / 2, qy + y0, 4 + op.luz[0], op.luz[1]], [w / 2, qy + y1, 4 + op.luz[0], op.luz[1]], [-w / 2, qy + y1, 4 + op.luz[0], op.luz[1]]]; pl(x0, x1, y0, y1, celda, d); A.q = null;
        if (op.lev != null) {      // persiana enrollable y su cajón
          const jj = op.az || 0, q = op.lev === 3 ? 1 : op.lev ? [0, 0.34, 0.68][op.lev] + (jj - 0.5) * 0.3 : jj < 0.5 ? 0 : (jj - 0.5) * 0.24, c = PER[e.pc].map(v => v * (0.9 + jj * 0.16)); A.t = c; if (q) { A.f = [0.95, 0.62]; pl(x0 + 0.03, x1 - 0.03, y1 - h * q, y1, trozo(UV.lamas, 0, 0, 1, Math.min(1, h * q / 2.4)), -0.1); if (q < 1) { A.t = c.map(v => v * 0.45); A.f = null; pl(x0 + 0.03, x1 - 0.03, y1 - h * q - 0.035, y1 - h * q, liso, -0.095); } }
        }
        A.f = null; if (op.lev != null && recerco && y > PB - 0.1) { const g = 0.13, o = 0.035; A.t = tRec; cj(x0 - g, x0, 0, o, y0, y1 + g, liso, 1); cj(x1, x1 + g, 0, o, y0, y1 + g, liso, 1); cj(x0, x1, 0, o, y1, y1 + g, liso, 1); }
        if (op.lev != null && postigo && a > 0.62 && y > PB - 0.1) { const g = Math.min(0.62, w / 2); A.t = postigo; for (const [z, u] of [[x0 - g - 0.02, 0], [x1 + 0.02, 0.5]]) cj(z, z + g, 0.02, 0.06, y0, y1, trozo(UV.lamasV, u, 0, u + 0.5, 1), 1); }
        if (op.alf) { A.t = CLARO.map(v => v * 0.92); cj(x0 - 0.07, x1 + 0.07, d, 0.06, y0 - 0.06, y0, liso, 1); } return [x0, x1, y0, y1];
      };
      const luzDe = h => [Math.min(0.998, (h >>> 8 & 255) / 255), (h >>> 16 & 255) / 255 * 0.998 + 0.001];
      const ventana = (t0, y, alt, h, som, op = {}) => { const lev = nivelDe(h); return hueco(t0, y, alt, Math.min(1.25, bw - 0.5), 1.35, (op.sy || 0.95), UV['vent' + lev], som, { alf: 1, lev, az: (h >>> 24 & 15) / 15, luz: lev < 3 ? luzDe(h) : null, ...op }); };
      const col = i => { const d = lin(DADO[est.dado]); return d; }, mods = calle ? bajosDe(e, l) : null;
      // planta baja: cada hueco sale de la acera que tiene delante
      let zoc = -9, zmin = 9; for (let j = 0; j < nB; j++) { const s = suelo((j + 0.5) * bw); zoc = Math.max(zoc, s); zmin = Math.min(zmin, s); } if (zoc - zmin > 0.7) zoc = null;      // el zócalo, a nivel si la calle apenas cae
      if (b0 >= PB - 0.6 && b0 < PB - 0.02 && nP > 1) { A.t = tM; pl(0, L, b0, PB, trozo(MU, 0, 0, 1, Math.min(1, (PB - b0) / 3.3))); }      // lo que asoma del bajo por encima del vecino
      if (b0 < PB - 0.6) for (let j = 0; j < nB; j++) {
        const mod = mods ? mods[j] : null, lo = mod && mod.loc; if (lo && lo.j0 !== j) continue;
        const t0 = j * bw, h = sorteo(sem, j, 0), s = suelo(t0 + bw / 2), alt = PB - s, tp = mod ? mod.tp : tipoBajo(pb, j, nB, sem, h);
        if (lo) { let sl = s; for (let i = 1; i < lo.n; i++) sl = Math.max(sl, suelo(t0 + (i + 0.5) * bw)); tienda(A, { P, pl, cj, b0, t0, t1: t0 + bw * lo.n, s: sl, lo, MB, tB, est, muro: tM }); continue; }
        const op = { M: MB, t: tB, pie: 0.7 }; let a = -1, b = -1, f = 0.28;
        if (tp === PBL) { A.t = tB; A.f = [0.7, 0.96]; pl(t0, t0 + bw, s, PB, MB); }
        else if (tp === VEN) ventana(t0, s, alt, h, 0.96, { ...op, sy: 0.95 - s });
        else if (tp === VREJA) { const [x0, x1, y0, y1] = hueco(t0, s, alt, Math.min(1.05, bw - 0.6), 1.35, 0.95 - s, UV['vent' + (h >>> 5 & 3)], 0.96, { ...op, alf: 1, luz: luzDe(h) }); rejaDe(x0 - 0.04, x1 + 0.04, y0 - 0.03, y1 + 0.05, 0.05); }
        else if (tp === PCASA) { const v = est.pc || h & 32 ? 'puerta0' : 'puerta1'; [a, b] = hueco(t0, s, alt, Math.min(1.15, bw - 0.4), 2.3, 0.02, UV[v], 0.96, { ...op, tc: v === 'puerta0' ? [[1, 1, 1], [0.7, 0.6, 0.55], [0.55, 0.8, 0.75], [1.1, 0.95, 0.85]][h >>> 9 & 3] : BLANCO }); A.t = CLARO.map(v => v * 0.8); cj(a - 0.06, b + 0.06, -0.2, 0.14, s - 0.02, s + 0.08, liso); if (mod && !limpio) { if (mod.num) numero(A, P, mod.num, (a + b) / 2, s + 2.5, 0.02); placas(A, P, mod, b + 0.12, s, 0.012); } }
        else if (tp === PERS || tp === LOCC || tp === PTEC) { cerrado(A, { P, pl, cj, t0, t1: t0 + bw, s, h, tp, MB, tB, caj: mod && mod.caj }); if (tp !== PTEC) { a = t0 + 0.3; b = t0 + bw - 0.3; } }
        else if (tp === COCH) { const w = Math.min(2.5, bw - 0.5); [a, b] = hueco(t0, s, alt, w, tp === COCH ? 2.4 : 2.8, 0, UV[tp === COCH ? 'cochera' : 'persiana'], 0.96, { ...op, tc: tp === COCH ? [[1, 1, 1], [0.6, 0.55, 0.5], [1, 0.9, 0.8]][h >>> 9 & 3] || BLANCO : [[0.9, 0.9, 0.88], [0.5, 0.42, 0.34], [0.7, 0.72, 0.74], [0.95, 0.93, 0.88]][h >>> 9 & 3] }); }
        else if (tp === ARCO) {      // arcada: pilar, medio punto y el soportal en sombra detrás
          const w = Math.min(2.3, bw - 0.8), r = w / 2, m = t0 + bw / 2, D = -1.7, ys = PB - 0.5 - r, n = 10; A.t = tB; A.f = [0.75, 1]; pl(t0, m - r, s, PB, trozo(UV.piedra, 0, 0, 0.3, 1)); pl(m + r, t0 + bw, s, PB, trozo(UV.piedra, 0.7, 0, 1, 1));
          for (let i = 0; i < n; i++) { const c0 = -Math.cos(Math.PI * i / n) * r, c1 = -Math.cos(Math.PI * (i + 1) / n) * r, z0 = ys + Math.sin(Math.PI * i / n) * r, z1 = ys + Math.sin(Math.PI * (i + 1) / n) * r; A.t = tB; A.f = null; A.cuad(P(m + c0, 0, z0), P(m + c1, 0, z1), P(m + c1, 0, PB), P(m + c0, 0, PB), trozo(UV.piedra, 0.3, 0.6, 0.7, 1)); A.t = CLARO; A.f = [0.6, 0.6]; A.cuad(P(m + c0, D, z0), P(m + c1, D, z1), P(m + c1, 0, z1), P(m + c0, 0, z0), liso); }
          A.f = [0.6, 0.5]; for (const x of [m - r, m + r]) A.cuad(P(x, 0, s), P(x, D, s), P(x, D, ys), P(x, 0, ys), liso); A.t = tB.map(v => v * 0.45); A.f = [0.7, 0.5]; pl(m - r - 0.4, m + r + 0.4, s, PB, MU, D); A.t = [0.35, 0.33, 0.3]; pl(m - r, m + r, s, s + 0.01, liso, D); A.cuad(P(m - r, 0, s + 0.01), P(m + r, 0, s + 0.01), P(m + r, D, s + 0.01), P(m - r, D, s + 0.01), liso); A.t = [0.5, 0.45, 0.42]; pl(m - 0.65, m + 0.65, s, s + 2.5, UV.puerta0, D + 0.03);
        } else {      // local, oficina o portal: carpintería con su hueco y un cuarto detrás del cristal
          const S = PB - 0.35, z = MB, se = 0.1 + 0.8 * ((e.sem * 13 + j * 29) % 97) / 97; a = t0 + f; b = t0 + bw - f; const an = b - a, K = 2.9 / (2.9 - s), Yc = y => (y - s) * K;
          const vidrio = (t0, t1, y0, y1, o, c) => { A.q = [[t0 - a, Yc(y0), c + se, an], [t1 - a, Yc(y0), c + se, an], [t1 - a, Yc(y1), c + se, an], [t0 - a, Yc(y1), c + se, an]]; pl(t0, t1, y0, y1, liso, o); A.q = null; };
          const pie = (t0, w, y0, y1, o0, o1) => { const t1 = t0 + w; pl(t0, t1, y0, y1, liso, o1); A.cuad(P(t0, o0, y0), P(t0, o1, y0), P(t0, o1, y1), P(t0, o0, y1), liso); A.cuad(P(t1, o1, y0), P(t1, o0, y0), P(t1, o0, y1), P(t1, o1, y1), liso); };
          const tumba = (t0, t1, y0, y1, o0, o1, up = true, ab = true, u = liso) => { pl(t0, t1, y0, y1, u, o1); if (up) A.cuad(P(t0, o1, y1), P(t1, o1, y1), P(t1, o0, y1), P(t0, o0, y1), liso); if (ab) A.cuad(P(t0, o0, y0), P(t1, o0, y0), P(t1, o1, y0), P(t0, o1, y0), liso); };
          const cr = lin(CARPINTERIA[(e.sem + j * 5) % CARPINTERIA.length]);
          if (tp === LOCA || tp === LOCB) {
            const m = a + an * 0.63, D = -0.27; vidrio(a, b, s + 0.05, 2.86, D, 1); A.t = cr; A.f = [0.8, 0.8];
            pie(a, 0.07, s, 2.8, D, D + 0.1); pie(b - 0.07, 0.07, s, 2.8, D, D + 0.1); pie(m - 0.05, 0.1, s, 2.8, D, D + 0.12); if (an > 2.2) pie((a + m) / 2 - 0.02, 0.05, s + 0.5, 2.8, D, D + 0.07); tumba(a, b, 2.76, 2.88, D, D + 0.13); tumba(a, m - 0.05, s, s + 0.5, D, D + 0.17, true, false); tumba(m, b, s, s + 0.12, D, D + 0.08, true, false);
            A.t = [0.8, 0.8, 0.78]; pl(m + 0.1, m + 0.135, s + 0.95, s + 1.4, liso, D + 0.09);
            A.f = [0.9, 0.9]; A.t = lin([[0.93, 0.92, 0.88], [0.22, 0.23, 0.25], [0.35, 0.2, 0.14], [0.86, 0.84, 0.78], [0.16, 0.26, 0.24], [0.42, 0.44, 0.45]][(h >>> 9) % 6]); cj(a, b, -0.22, 0.05, 2.88, S - 0.03, liso);      // el paño del rótulo, sin rótulo
          } else if (tp === OFI) { const D = -0.24, k = Math.max(2, Math.round(an / 1.1)); vidrio(a, b, 0.6, 2.9, D, 2); A.t = lin([0.86, 0.87, 0.86]); A.f = [0.85, 0.85]; for (let i = 0; i <= k; i++) pie(a + (an - 0.06) * i / k, 0.06, 0.6, 2.9, D, D + 0.09); tumba(a, b, 2.84, S, D, D + 0.1, false); A.t = CLARO; A.f = [0.6, 0.8]; tumba(a, b, s, 0.62, D, D + 0.2, true, false); }
          else {
            const w = Math.min(1.5, an - 0.3), q0 = (a + b - w) / 2, q1 = q0 + w, D = -0.55, F = -0.06, hp = 2.62, k = v => (v - a) / an; A.t = tB; A.f = [0.7, 0.95]; pl(a, q0, s, S, trozo(z, 0, 0, k(q0), 0.9), F); pl(q1, b, s, S, trozo(z, k(q1), 0, 1, 0.9), F); pl(q0, q1, hp, S, trozo(z, k(q0), 0.66, k(q1), 0.9), F);
            A.t = CLARO; A.f = [0.62, 0.55]; A.cuad(P(q0, F, s), P(q0, D, s), P(q0, D, hp), P(q0, F, hp), liso); A.cuad(P(q1, D, s), P(q1, F, s), P(q1, F, hp), P(q1, D, hp), liso); A.f = [0.4, 0.4]; A.cuad(P(q0, D, hp), P(q1, D, hp), P(q1, F, hp), P(q0, F, hp), liso); A.f = [0.8, 0.8]; tumba(q0, q1, s, s + 0.07, D, F + 0.03, true, false);
            vidrio(q0, q1, s + 0.07, hp, D, 3); A.t = lin(est.pc ? [0.42, 0.27, 0.16] : [0.3, 0.32, 0.33]); A.f = [0.8, 0.8]; const o = D + 0.06; for (const v of [q0, q1 - 0.09, (q0 + q1) / 2 - 0.07]) pie(v, v > q0 && v < q1 - 0.1 ? 0.14 : 0.09, s + 0.07, hp, D, o); tumba(q0, q1, s + 0.07, s + 0.46, D, o, true, false); tumba(q0, q1, 2.08, 2.18, D, o); tumba(q0, q1, hp - 0.09, hp, D, o, false);
            if (h >>> 11 & 1) { A.t = CLARO.map(v => v * 0.9); cj(q0 - 0.18, q1 + 0.18, 0, 0.5, 2.76, 2.86, liso); }
            if (!limpio) placas(A, P, mod, q1 + 0.1, s, F + 0.012); if (!limpio && mod && mod.num) numero(A, P, mod.num, q0 - 0.2, s + 2.2, F + 0.02);
            A.t = [0.75, 0.62, 0.3]; pl((q0 + q1) / 2 + 0.09, (q0 + q1) / 2 + 0.13, s + 0.95, s + 1.3, liso, o + 0.03); A.t = [0.6, 0.6, 0.58]; if (b - q1 > 0.3) tumba(q1 + 0.1, q1 + 0.26, s + 1.3, s + 1.62, F, F + 0.03);
          }
          // el muro a los lados y encima, con su grueso
          A.t = tB; A.f = [0.7, 1]; pl(t0, a, s, PB, trozo(z, 0, 0, 0.1, 1)); pl(b, t0 + bw, s, PB, trozo(z, 0.9, 0, 1, 1)); A.f = null; pl(a, b, S, PB, trozo(z, 0.1, 0.9, 0.9, 1)); const R = -0.27; A.f = [0.55, 0.7]; A.cuad(P(a, 0, s), P(a, R, s), P(a, R, S), P(a, 0, S), trozo(z, 0, 0, 0.1, 1)); A.cuad(P(b, R, s), P(b, 0, s), P(b, 0, S), P(b, R, S), trozo(z, 0, 0, 0.1, 1)); A.f = [0.5, 0.5]; A.cuad(P(a, R, S), P(b, R, S), P(b, 0, S), P(a, 0, S), liso);
          if ((tp === LOCA || tp === LOCB) && (h >>> 13 & 3) === 0) { A.f = null; A.t = BLANCO; const u = UV[['toldoL', 'toldoV', 'toldoA', 'toldoL', 'toldoR'][e.sem % 5]], y1 = 2.86, y0 = 2.35, o = 1.05; A.vuela = true; A.cuad(P(t0 + 0.35, o, y0), P(t0 + bw - 0.35, o, y0), P(t0 + bw - 0.35, 0.02, y1), P(t0 + 0.35, 0.02, y1), trozo(u, 0, 0.2, 1, 1)); pl(t0 + 0.35, t0 + bw - 0.35, y0 - 0.22, y0, trozo(u, 0, 0, 1, 0.2), o); A.vuela = false; }
          b = b; }
        // zócalo y lo que baja hasta el terreno
        A.f = [0.65, 0.95]; const dz = pb === 0 ? 0.82 : 0.4, uz = pb === 0 ? liso : trozo(UV.zocalo, 0, 0, 1, 0.3); if (pb !== 4 && !limpio) { A.t = pb === 0 ? col() : pb === 3 ? lin([0.72, 0.68, 0.6]) : [1.0, 0.94, 0.85]; const zt = (zoc ?? s) + dz, tira = (x0, x1) => { if (x1 - x0 < 0.03) return; pl(x0, x1, s, zt, uz, 0.022); A.cuad(P(x0, 0.022, zt), P(x1, 0.022, zt), P(x1, 0, zt), P(x0, 0, zt), liso); }; if (a < 0) tira(t0, t0 + bw); else { tira(t0, a); tira(b, t0 + bw); } }
        if (s - b0 > 0.02) { A.t = [0.9, 0.87, 0.8]; A.f = [0.6, 0.7]; pl(t0, t0 + bw, b0, s, uz, pb === 4 ? 0 : 0.022); } A.f = null;
      }
      // pisos
      for (let f = 1; f < nP && PB + f * PI <= H + 0.1; f++) {
        const y = PB + (f - 1) * PI; if (y + PI < b0 + 0.3) continue; let corre = -1; const ult = f === nP - 1;
        if (forja < 2 && y > b0) { A.f = null; if (forja) { A.t = CLARO.map(v => v * 0.92); cj(0, L, 0, 0.03, y - 0.26, y, liso, 1); } else { A.t = tM.map(v => v * 0.55); pl(0, L, y - 0.012, y + 0.006, liso, 0.006); } }
        for (let j = 0; j <= nB; j++) {
          const h = sorteo(sem, j, f), tp = j < nB ? tipoPiso(cl, bal, j, nB, nP, h) : -1, t0 = j * bw, som = ult ? 0.86 : tp === BAL && calle ? 0.7 : 0.97;
          if (tp === BL) { A.t = tM; A.f = [1, som]; pl(t0, t0 + bw, y, y + PI, MU); A.f = null; if (calle && (h >>> 20 & 7) === 0) { A.t = [0.82, 0.82, 0.8]; cj(t0 + bw / 2 - 0.42, t0 + bw / 2 + 0.42, 0.04, 0.34, y + 1.6, y + 2.2, UV.aire); } }
          else if (tp === VEN) { const [a, b] = ventana(t0, y, PI, h, som); if ((h >>> 20 & 15) === 0 && nP > 1) { A.t = [0.82, 0.82, 0.8]; cj(b - 0.5, b + 0.34, 0.04, 0.34, y + 0.18, y + 0.76, UV.aire); A.t = [0.75, 0.75, 0.72]; cj(b + 0.24, b + 0.275, 0.004, 0.03, Math.max(b0, y - 0.9 - (h >>> 24 & 3) * 0.7), y + 0.2, liso, 1); } else if (calle && (h >>> 20 & 7) === 1) maceta(A, P, a, b, 0.02, y + 0.95, h); else if (toldoV && (h >>> 20 & 7) < 5 && !recerco) { const o = 0.62, y1 = y + 2.42, yb = y1 - 0.62 - (h >>> 24 & 3) * 0.08, u = UV.toldoL; A.t = colT; A.f = [1, 0.85]; A.vuela = true; A.cuad(P(a - 0.08, o, yb), P(b + 0.08, o, yb), P(b + 0.08, 0.03, y1), P(a - 0.08, 0.03, y1), trozo(u, 0, 0.2, 0.5, 1)); A.f = null; pl(a - 0.08, b + 0.08, yb - 0.14, yb, trozo(u, 0, 0, 0.5, 0.15), o); A.vuela = false; } else if ((h >>> 20 & 15) === 7) { A.t = [0.6, 0.6, 0.58]; for (const x of [a - 0.05, b + 0.05]) cj(x - 0.01, x + 0.01, 0, 0.5, y + 0.72, y + 0.74, liso, 1); let x = a; const rr = azar(h); while (x < b - 0.2) { const w = 0.22 + rr() * 0.26, k = 0.3 + rr() * 0.42; A.t = lin([[0.93, 0.93, 0.9], [0.42, 0.52, 0.66], [0.72, 0.42, 0.38], [0.9, 0.84, 0.7], [0.25, 0.27, 0.32]][rr() * 5 | 0]); A.vuela = true; pl(x, Math.min(b, x + w), y + 0.74 - k, y + 0.74, LISO, 0.4); A.vuela = false; x += w + 0.05; } } }
          let g0 = -1, g1 = -1; const hb = tp === BAL ? hueco(t0, y, PI, Math.min(1.7, bw - 0.7), 2.2, 0.02, UV['balc' + nivelDe(h)], som, { lev: nivelDe(h), az: (h >>> 24 & 15) / 15, luz: nivelDe(h) < 3 ? luzDe(h) : null }) : null;
          if (tb === 0) { if (hb) { g0 = Math.max(0.04, hb[0] - 0.3); g1 = Math.min(L - 0.04, hb[1] + 0.3); } } else if (tp === BAL) { if (corre < 0) corre = j; } else if (corre >= 0) { g0 = corre * bw + 0.06; g1 = j * bw - 0.06; corre = -1; }
          if (g0 >= 0) {
            const o = tb === 0 ? 0.55 : 1.05, yb = y + 0.02, n = Math.max(1, Math.round((g1 - g0) / 1.5)), u = UV[tb === 0 ? 'barrotes' : tb === 1 ? 'reja' : tb === 2 ? 'rejaB' : 'vidrioB'], tr = tb < 2 ? hierro : tb === 2 ? (est.rnd < 0.5 ? tM === BLANCO ? CLARO : tinte : CLARO) : BLANCO;
            A.t = tb === 0 ? CLARO.map(v => v * 0.85) : est.rnd < 0.3 && muro !== 'yeso' ? [0.36, 0.12, 0.09] : CLARO; A.f = null; cj(g0, g1, 0, o, yb - (tb ? 0.24 : 0.12), yb, liso); A.t = tr; A.vuela = true;
            for (let i = 0; i < n; i++) pl(g0 + (g1 - g0) * i / n, g0 + (g1 - g0) * (i + 1) / n, yb, yb + 1.02, u, o - 0.03); const lat = trozo(u, 0, 0, Math.min(1, o / 1.5), 1); A.cuad(P(g0, 0, yb), P(g0, o - 0.03, yb), P(g0, o - 0.03, yb + 1.02), P(g0, 0, yb + 1.02), lat); A.cuad(P(g1, o - 0.03, yb), P(g1, 0, yb), P(g1, 0, yb + 1.02), P(g1, o - 0.03, yb + 1.02), lat); A.vuela = false;
            if (tb === 2) { A.t = CLARO; cj(g0, g1, o - 0.13, o, yb + 1.0, yb + 1.06, liso); A.t = tr; A.cuad(P(g1, o - 0.13, yb), P(g0, o - 0.13, yb), P(g0, o - 0.13, yb + 1.02), P(g1, o - 0.13, yb + 1.02), liso); } else cj(g0 - 0.01, g1 + 0.01, o - 0.055, o - 0.005, yb + 1.0, yb + 1.05, UV.metal);
            if (calle && tb !== 2 && T !== 'ajuntament') adorna(A, P, cj, g0, g1, yb, o, sem + f * 131 + j * 17);
            if (tb && !ult && (sorteo(sem, j, 77) & 7) === 0 && g1 - g0 > 2) { A.t = BLANCO; A.f = [0.95, 0.85]; const uu = UV[['toldoL', 'toldoV', 'toldoL', 'toldoA'][e.sem & 3]], x1 = Math.min(g1, g0 + 3); A.vuela = true; A.cuad(P(g0 + 0.1, o + 0.12, y + 1.95), P(x1, o + 0.12, y + 1.95), P(x1, 0.03, y + 2.62), P(g0 + 0.1, 0.03, y + 2.62), trozo(uu, 0, 0.2, 1, 1)); pl(g0 + 0.1, x1, y + 1.75, y + 1.95, trozo(uu, 0, 0, 1, 0.18), o + 0.12); A.vuela = false; A.f = null; }
          }
        }
      }
      // bajante, impostas, cornisa, cables y pretil
      if (calle && !limpio && L > 3 && l.i % 2 === 0) { A.t = e.sem & 2 ? [0.62, 0.56, 0.48] : [0.7, 0.7, 0.68]; cj(0.1, 0.19, 0.01, 0.1, suelo(0.2), H - 0.1, UV.metal); }
      A.t = tb === 0 || casa ? CLARO : muro === 'yeso' ? tinte.map(v => v * 0.9) : CLARO; if (calle && nP > 1 && b0 < PB) cj(0, L, 0, 0.07, PB - 0.1, PB + 0.06, liso); if (calle && !e.falda) cj(0, L, 0, casa ? 0.2 : 0.28, H - 0.12, H + 0.1, liso);
      if (calle && !limpio && L > 2.6 && b0 < 1 && (vb >>> 19 & 3) && !(mods && mods[vb >>> 21 & 1 ? 0 : nB - 1].loc)) { const x = vb >>> 21 & 1 ? 0.34 : L - 0.62, y = 2.95 + (vb >>> 22 & 3) * 0.08; A.t = [0.6, 0.6, 0.57]; cj(x, x + 0.28, 0, 0.13, y, y + 0.36, UV.puertaM, 1); A.t = [0.05, 0.05, 0.05]; cj(x + 0.12, x + 0.145, 0.004, 0.03, y + 0.36, PB - 0.3, LUNA, 1); if (nP > 1) cj(x + 0.17, x + 0.19, 0.004, 0.025, y + 0.36, Math.min(H - 0.3, PB + PI * (1 + (vb >>> 24 & 1))), LUNA, 1); }
      if (calle && !limpio && (casa || (vb >>> 25 & 3) < 3) && L > 2.4) { A.t = [0.03, 0.03, 0.03]; const y = PB - 0.32 - (e.sem % 3) * 0.05, n = Math.max(2, Math.round(L / 2.2)); let v = 0; for (let i = 0; i < n; i++) { const w = i === n - 1 ? 0 : -0.05 * (i % 2 ? 0 : 1); A.cuad(P(L * i / n, 0.05, y + v), P(L * (i + 1) / n, 0.05, y + w), P(L * (i + 1) / n, 0.05, y + w + 0.035), P(L * i / n, 0.05, y + v + 0.035), LUNA); v = w; } }
      if (nP === 1 && H > PB + 0.05) { A.t = pb === 6 ? tB : tM; A.f = [0.97, 0.9]; pl(0, L, Math.max(b0, PB), H, trozo(MU, 0, 0, 1, Math.min(1, (H - PB) / 3.3))); A.f = null; }
      A.t = tM; remate(Math.max(H, b0), MU); alero();
    }
    A.mu = null;
    // en la cubierta: chimenea en las casas de teja; aparatos y antenas en las azoteas
    if (T && T !== 'escuela' && T !== 'publico' && T !== 'hotel' && T !== 'ajuntament' || e.A < 26) return; const cabe = (x, y, m) => [[-m, -m], [m, -m], [m, m], [-m, m]].every(([i, j]) => esta(e, x + i, y + j)), C = Y0 + H;
    const sitio = m => { for (let i = 0; i < 6; i++) { const x = e.x0 + (e.x1 - e.x0) * (0.15 + 0.7 * rs()), y = e.y0 + (e.y1 - e.y0) * (0.15 + 0.7 * rs()); if (cabe(x, y, m)) return [x, y]; } return null; }; A.f = null; A.vuela = true;
    if (e.falda) { if (rs() < 0.6) { const s = sitio(0.6); if (s) { const z = techoDe(e, ...s); A.t = tinte.map(v => v * 0.9); A.caja(s[0] - 0.28, z - 0.5, -s[1] - 0.28, s[0] + 0.28, z + 0.95, -s[1] + 0.28, UV.yeso); A.t = [0.5, 0.3, 0.2]; A.caja(s[0] - 0.36, z + 0.95, -s[1] - 0.36, s[0] + 0.36, z + 1.05, -s[1] + 0.36, liso); } } }
    else if (e.cub !== CHAPA && !e.hip) { const n = Math.min(4, 1 + e.A / 70 | 0); for (let i = 0; i < n; i++) { if (rs() < 0.4) continue; const s = sitio(0.8); if (s) { A.t = [0.8, 0.8, 0.78]; A.caja(s[0] - 0.42, C + 0.12, -s[1] - 0.17, s[0] + 0.42, C + 0.78, -s[1] + 0.17, UV.aire); } } }
    if (rs() < (e.n > 1 ? 0.7 : 0.2)) { const s = sitio(0.4); if (s) { const z = techoDe(e, ...s), m = UV.metal; A.t = [0.5, 0.52, 0.54]; A.caja(s[0], z, -s[1], s[0] + 0.04, z + 2.7, -s[1] + 0.04, m); for (let i = 0; i < 6; i++) { const w = 0.5 - i * 0.05; A.caja(s[0] - w, z + 1.9 + i * 0.12, -s[1], s[0] + w, z + 1.915 + i * 0.12, -s[1] + 0.015, m); } } }
    if (!e.falda && !e.hip && e.cub !== CHAPA && e.n > 1) {
      if (rs() < 0.3) { const s = sitio(0.9); if (s) { const z = C + 0.1, R = 0.55, N = 10; A.t = rs() < 0.6 ? [0.72, 0.72, 0.68] : [0.1, 0.16, 0.24]; for (let i = 0; i < N; i++) { const a = i / N * TAU, b = (i + 1) / N * TAU, X = q => s[0] + Math.cos(q) * R, Z = q => -s[1] - Math.sin(q) * R; A.cuad([X(a), z, Z(a)], [X(b), z, Z(b)], [X(b), z + 1.15, Z(b)], [X(a), z + 1.15, Z(a)], liso); A.cuad([X(a), z + 1.15, Z(a)], [X(b), z + 1.15, Z(b)], [s[0], z + 1.3, -s[1]], [s[0], z + 1.3, -s[1]], liso); } } }
      if (rs() < 0.22) { const s = sitio(1.2); if (s) { const z = C + 0.12; for (const d of [0, 1.15]) { const x = s[0] - 0.95 + d; A.t = [0.03, 0.05, 0.1]; A.cuad([x, z, -s[1] + 0.8], [x + 1.05, z, -s[1] + 0.8], [x + 1.05, z + 1.05, -s[1] - 0.6], [x, z + 1.05, -s[1] - 0.6], LUNA); A.t = [0.6, 0.6, 0.6]; A.caja(x, z, -s[1] - 0.64, x + 0.05, z + 1.05, -s[1] - 0.58, UV.metal); A.caja(x + 1, z, -s[1] - 0.64, x + 1.05, z + 1.05, -s[1] - 0.58, UV.metal); } } }
    }
    if (rs() < 0.35) { const s = sitio(0.5); if (s) { const z = techoDe(e, ...s) + 0.75, R = 0.38, N = 10, c = [s[0], z, -s[1]], q = (a, r, o) => { const u = Math.cos(a) * r, v = Math.sin(a) * r; return [c[0] + u * 0.8 + (v * 0.5 + o) * 0.6, c[1] + v * 0.86 - o * 0.5 + 0.1, c[2] - u * 0.6 + (v * 0.5 + o) * 0.8]; }; A.t = [0.74, 0.74, 0.72]; A.caja(s[0] - 0.02, z - 0.8, -s[1] - 0.02, s[0] + 0.02, z, -s[1] + 0.02, UV.metal); for (let i = 0; i < N; i++) { const a = i / N * TAU, b = (i + 1) / N * TAU; A.cuad(q(a, R, 0.1), q(b, R, 0.1), q(b, 0.04, 0), q(a, 0.04, 0), liso); } } }
    A.vuela = false;
  }
  // revoco caído: mancha irregular con el ladrillo a la vista y su borde
  function desconche(A, P, x, y, w, k, r) { const N = 9, B = []; for (let i = 0; i < N; i++) { const a = i / N * TAU, q = 0.62 + r() * 0.42; B.push([Math.cos(a) * w * q, Math.sin(a) * k * q]); } const f = A.f; A.f = null; for (const [e, c, o] of [[1.12, [0.62, 0.58, 0.5], 0.006], [1, [0.92, 0.88, 0.84], 0.011]]) { A.t = c; for (let i = 0; i < N; i++) { const p = B[i], q = B[(i + 1) % N]; A.cuad(P(x, o, y), P(x + p[0] * e, o, y + p[1] * e), P(x + q[0] * e, o, y + q[1] * e), P(x, o, y), trozo(e > 1 ? UV.liso : UV.medLad, 0.1, 0.1, 0.1 + Math.min(0.3, w / 3), 0.1 + Math.min(0.3, k / 3))); } } A.f = f; }
  // ---------- los bajos de cerca ----------
  const seDe = lo => 0.02 + 0.96 * ((lo.h >>> 3 & 1023) / 1023), vidDe = lo => { const se = seDe(lo), taller = lo.ex === 3; return Math.min(0.995, taller ? 0.5 + se * 0.49 : lo.cat === 14 ? se * 0.49 : se); }, turnoDe = lo => turno(vidDe(lo));
  const letras = (A, P, clave, xc, yc, alto, ancho, o, fondo, tinta, modo, cara = 0) => {      // rótulo con su fondo: modo 0 pintado, 0.3 luminoso, 0.6 letra suelta. cara ±1: en banderola, mirando a un lado
    const c = cajaR.get(clave); if (!c) return 0; const hh = Math.min(alto, ancho / c[4]), w = hh * c[4] / 2, u = v => v * 32, z = 30 + modo + PLUMA.c * 0.001, q = tinta5(tinta); A.t = fondo.map(Math.sqrt); A.f = null; A.q = [[u(c[0]), u(c[1]), z, q], [u(c[2]), u(c[1]), z, q], [u(c[2]), u(c[3]), z, q], [u(c[0]), u(c[3]), z, q]];
    if (!cara) A.cuad(P(xc - w, o, yc - hh / 2), P(xc + w, o, yc - hh / 2), P(xc + w, o, yc + hh / 2), P(xc - w, o, yc + hh / 2), LISO); else { const a = cara > 0 ? o + w : o - w, b = cara > 0 ? o - w : o + w; A.cuad(P(xc, a, yc - hh / 2), P(xc, b, yc - hh / 2), P(xc, b, yc + hh / 2), P(xc, a, yc + hh / 2), LISO); } A.q = null; return w;
  };
  function numero(A, P, n, xc, y, o) { const w = 0.085 * n.length + 0.07; A.t = [0.82, 0.83, 0.8]; A.f = null; A.cuad(P(xc - w, o, y - 0.09), P(xc + w, o, y - 0.09), P(xc + w, o, y + 0.09), P(xc - w, o, y + 0.09), LISO); [...n].forEach((c, i) => letras(A, P, 'n' + c, xc + (i - (n.length - 1) / 2) * 0.1, y, 0.15, 0.2, o + 0.006, [0.82, 0.83, 0.8], 5, 0.6)); }
  function placas(A, P, mod, x, s, o) { if (!mod || !mod.placas) return; mod.placas.forEach((k, i) => { const y = s + 1.72 - i * 0.24, f = i & 1 ? [0.75, 0.76, 0.76] : [0.6, 0.47, 0.22]; A.t = f; A.f = null; A.cuad(P(x, o + 0.012, y - 0.1), P(x + 0.4, o + 0.012, y - 0.1), P(x + 0.4, o + 0.012, y + 0.1), P(x, o + 0.012, y + 0.1), LISO); letras(A, P, 'r' + k, x + 0.2, y + 0.01, 0.075, 0.34, o + 0.018, f, 1, 0); }); }
  const linH = c => lin(hex(c));
  function tienda(A, { P, pl, cj, b0, t0, t1, s, lo, MB, tB, est, muro }) {      // un local abierto: carpintería, cristal con su oficio detrás, rótulo genérico, toldo y lo que cuelga de la fachada
    PLUMA.c = lo.cls ? lo.cls * 20 + turnoDe(lo) : 0; const cP = PLUMA.c * 0.001;
    const h = lo.h, Z = lo.z, forma = Z ? Z[5] : -1, franjas = Z && Z[8] & 1, st = lo.ex === 3 ? 4 : franjas ? 0 : forma >= 0 ? [0, 3, 2, 2, 1, 2][forma] : lo.ex === 2 ? 0 : [0, 1, 2, 3, 0, 1, 3, 2][h >>> 4 & 7], m = 0.2 + (h >>> 7 & 3) * 0.04, a = t0 + m, b = t1 - m, W = b - a, S = PB - 0.3, top = 2.84, D = st === 1 ? -0.12 : -0.2, fr = linH(lo.mar[0]), K = 2.9 / (2.9 - s), Yc = y => Math.max(0, (y - s) * K), se = 0.02 + 0.96 * ((h >>> 3 & 1023) / 1023), q = (x0, x1, o0, o1, y0, y1, c, u = LISO) => { A.t = c; A.f = null; cj(x0, x1, o0, o1, y0, y1, u, 1); };
    const C = 10 + Math.min(OFICIOS - 1, lo.cat) + Math.min(0.995, st === 4 ? 0.5 + se * 0.49 : lo.cat === 14 ? se * 0.49 : se), Wq = W <= 32 && lo.ap ? W + 32 : W, vid = (x0, x1, y0, y1, o) => { A.t = BLANCO; A.f = null; A.q = [[x0 - a, Yc(y0), C, Wq], [x1 - a, Yc(y0), C, Wq], [x1 - a, Yc(y1), C, Wq], [x0 - a, Yc(y1), C, Wq]]; pl(x0, x1, y0, y1, LISO, o); A.q = null; };
    const metal = Z && Z[3] >= 0 ? linH(Z[3]) : [[0.045, 0.047, 0.05], [0.5, 0.51, 0.52], [0.72, 0.72, 0.7], [0.1, 0.06, 0.035]][h >>> 17 & 3], piedra = Z && Z[9] >= 0 ? linH(Z[9]) : [[0.5, 0.48, 0.44], [0.2, 0.19, 0.18], [0.62, 0.57, 0.48], [0.33, 0.27, 0.22]][h >>> 19 & 3];
    // muro a los lados y encima
    if (Z && Z[9] >= 0) tB = piedra;
    A.t = tB; A.f = [0.75, 1]; const nM = Math.max(1, Math.round((t1 - t0) / MOD)); pl(t0, a, s, PB, trozo(MB, 0, 0, 0.12, 1)); pl(b, t1, s, PB, trozo(MB, 0.88, 0, 1, 1)); A.f = null; for (let i = 0; i < nM; i++) pl(a + W * i / nM, a + W * (i + 1) / nM, top, PB, trozo(MB, 0.02, 0.72, 0.98, 1));
    A.t = tB; A.f = [0.6, 0.75]; A.cuad(P(a, 0, s), P(a, D - 0.05, s), P(a, D - 0.05, top), P(a, 0, top), trozo(MB, 0, 0, 0.1, 0.7)); A.cuad(P(b, D - 0.05, s), P(b, 0, s), P(b, 0, top), P(b, D - 0.05, top), trozo(MB, 0, 0, 0.1, 0.7)); A.f = [0.45, 0.5]; A.cuad(P(a, D, top), P(b, D, top), P(b, 0, top), P(a, 0, top), LISO);
    if (s - b0 > 0.02) { A.t = [0.5, 0.48, 0.44]; A.f = [0.6, 0.7]; pl(t0, t1, b0, s, UV.zocalo, 0.004); }
    A.t = piedra; A.f = null; if (st !== 1) for (const [x0, x1] of [[t0, a], [b, t1]]) cj(x0, x1, 0, 0.025, s, s + 0.45, UV.zocalo, 1); q(a, b, D, 0.03, s - 0.02, s + 0.035, [0.5, 0.49, 0.46]);      // zócalo y umbral
    if (st === 4) {      // taller: hueco abierto con la persiana recogida arriba
      vid(a, b, s + 0.02, top, D); q(a, a + 0.07, D, D + 0.08, s, top, metal); q(b - 0.07, b, D, D + 0.08, s, top, metal); A.t = [0.62, 0.63, 0.62]; pl(a, b, top - 0.34 - (h >>> 6 & 3) * 0.12, top, trozo(UV.persiana, 0, 0.7, 1, 1), D + 0.05);
    } else {
      const dw = Math.min(1.02, W * 0.42), dx = b - dw, pie = st === 0 ? 0.12 : st === 3 ? 0.06 : st === 1 ? 0.5 : 0.62, mc = st === 1 && !(Z && Z[3] >= 0) ? fr : metal, g = st === 1 ? 0.07 : 0.05, ty = 2.18; vid(a, b, s + 0.04, top, D);
      const n = Math.max(1, Math.round((dx - a) / (st === 3 ? 2.2 : 1.45))); for (let i = 0; i <= n; i++) { const x = a + (dx - a) * i / n; q(Math.max(a, x - g / 2), Math.min(b, x + g / 2 + (i === n ? 0.03 : 0)), D, D + (st === 1 ? 0.1 : 0.06), s, top, mc); }
      q(b - g, b, D, D + 0.06, s, top, mc); q(a, b, D, D + 0.07, top - 0.07, top, mc); if (st !== 3) q(a, dx, D, D + 0.05, ty + s * 0, ty + 0.05, mc);
      if (st === 2) { A.t = tB; A.f = [0.75, 0.9]; pl(a, dx, s, s + pie, trozo(MB, 0, 0, 1, 0.2), D + 0.12); A.f = null; q(a, dx, D, D + 0.17, s + pie, s + pie + 0.05, piedra); } else { q(a, dx, D, D + (st === 1 ? 0.1 : 0.05), s, s + pie, mc); if (st === 1) for (let i = 0; i < n; i++) { const x0 = a + (dx - a) * i / n + 0.13, x1 = a + (dx - a) * (i + 1) / n - 0.13; q(x0, x1, D + 0.1, D + 0.118, s + 0.1, s + pie - 0.09, mc.map(v => v * 1.25)); } }
      // la puerta
      q(dx + 0.03, dx + 0.1, D, D + 0.05, s + 0.03, ty, mc); q(b - 0.12, b - g, D, D + 0.05, s + 0.03, ty, mc); q(dx + 0.03, b - g, D, D + 0.05, ty - 0.08, ty + 0.05, mc); q(dx + 0.03, b - g, D, D + 0.05, s + 0.03, s + (st === 1 ? 0.42 : 0.16), mc); q(dx + 0.13, dx + 0.16, D + 0.06, D + 0.1, s + 0.85, s + 1.35, [0.6, 0.6, 0.6], UV.metal);
      if ((h >>> 21 & 3) === 0) { A.t = [0.66, 0.67, 0.66]; pl(a + g, dx - g, top - 0.4, top - 0.07, trozo(UV.persiana, 0, 0.7, 1, 1), D + 0.08); }
    }
    // rótulo
    const yr = (top + 0.06 + S) / 2 + 0.03, clave = lo.clave, xc = (a + b) / 2, al = Z && Z[7] ? 0.54 : 0.46, banda = (x0, x1, o) => { if (!Z || Z[2] < 0) return; A.t = linH(Z[2]).map(Math.sqrt); A.f = null; A.q = [0, 1, 2, 3].map(() => [0, 0, 30 + (st === 3 ? 0.3 : 0) + cP, 0.5]); pl(x0, x1, top + 0.08, top + 0.15, LISO, o + 0.004); A.q = null; }, panel = (x0, x1, y0, y1, o, modo) => { A.t = fr.map(Math.sqrt); A.f = null; A.q = [0, 1, 2, 3].map(() => [0, 0, 30 + modo + cP, 0.5]); pl(x0, x1, y0, y1, LISO, o); A.q = null; };      // el panel lleva la misma clase que la letra: así no se nota el recuadro
    if (franjas) {      // faldón corrido de dos colores, que en la esquina se junta con el de la otra calle
      const o = 0.17, y0 = top + 0.02, y1 = PB - 0.1, ym = (y0 + y1) / 2, c2 = linH(Z[2]), x0 = t0 - o + 0.002, x1 = t1 + o - 0.002; for (const [ya, yb, c] of [[ym, y1, fr], [y0, ym, c2]]) { const k = A.mu; A.mu = null; q(x0, x1, 0, o, ya, yb, c); A.t = c.map(Math.sqrt); A.q = [0, 1, 2, 3].map(() => [0, 0, 30 + cP, 0.5]); pl(x0, x1, ya, yb, LISO, o + 0.003); A.q = null; A.mu = k; }
      const hh = (ym - y0) * 1.0, caj = cajaR.get(clave), w = Math.min(W * 0.62, hh * (caj ? caj[4] : 5)); letras(A, P, clave, a + 0.12 + w / 2, (y0 + ym) / 2, hh, w, o + 0.01, c2, lo.mar[1], 0);
      if (Z[10] >= 0) { const c = linH(Z[10]); for (const [p0, p1] of [[t0, a], [b, t1]]) q(p0, p1, 0, 0.012, s + 0.52, s + 0.57, c); q(a, b - Math.min(1.02, W * 0.42), D + 0.05, D + 0.06, s + 0.09, s + 0.12, c); } }
    else if (st === 1) { q(a - 0.14, a + 0.02, 0, 0.07, s, S + 0.03, fr); q(b - 0.02, b + 0.14, 0, 0.07, s, S + 0.03, fr); q(a - 0.14, b + 0.14, 0, 0.1, top + 0.02, S + 0.06, fr); q(a - 0.2, b + 0.2, 0, 0.2, S + 0.06, S + 0.13, fr.map(v => v * 1.15)); q(a - 0.16, b + 0.16, 0, 0.14, top - 0.02, top + 0.04, fr.map(v => v * 1.15)); panel(a - 0.12, b + 0.12, top + 0.05, S + 0.05, 0.104, 0); banda(a - 0.1, b + 0.1, 0.104); letras(A, P, clave, xc, yr + 0.02, al, W * 0.9, 0.11, fr, lo.mar[1], 0); }
    else if (st === 2) { if (forma === 5) letras(A, P, clave, xc, top - 0.51, 0.17, W * 0.8, 1.0 + (h >>> 24 & 3) * 0.12 + 0.008, BLANCO, lo.mar[1], 0.6); else if (forma === 3) letras(A, P, clave, xc - 0.4, s + 1.95, 0.26, Math.max(0.8, W - 1.6), D + 0.03, BLANCO, lo.mar[1], 0.6); else if (forma === 2) { if ((fr[0] + fr[1] + fr[2]) / 3 < 0.8) { panel(a - 0.05, b + 0.05, top + 0.05, S + 0.03, 0.02, 0); banda(a - 0.05, b + 0.05, 0.02); } const m2 = lo.mar[1], ca = (m2 >> 1 & 0x7f7f7f) | 8; for (const [o, c] of [[0.05, ca], [0.065, ca], [0.08, m2]]) letras(A, P, clave, xc, yr, al, W * 0.86, o, BLANCO, c, 0.6); }
      const oscuro = (tB[0] + tB[1] + tB[2]) / 3 < 0.35; if (!Z || forma < 2) letras(A, P, clave, xc, yr, al, W * 0.9, 0.045, BLANCO, oscuro ? 0 : lo.mar[1] === 0 ? 1 : lo.mar[1], 0.6); }
    else if (st === 4) { q(a - 0.1, b + 0.1, 0, 0.06, top + 0.05, S + 0.05, fr); panel(a - 0.09, b + 0.09, top + 0.06, S + 0.04, 0.063, 0); banda(a - 0.08, b + 0.08, 0.063); letras(A, P, clave, xc, yr, al, W * 0.86, 0.069, fr, lo.mar[1], 0); }
    else { const f = st === 3 ? 0.2 : 0.1; q(a - 0.06, b + 0.06, 0, f - 0.004, top + 0.04, S + 0.04, metal); panel(a - 0.03, b + 0.03, top + 0.07, S + 0.01, f, st === 3 ? 0.3 : 0); banda(a - 0.03, b + 0.03, f); letras(A, P, clave, xc, yr + (Z && Z[2] >= 0 ? 0.03 : 0), al, W * 0.88, f + 0.008, fr, lo.mar[1], st === 3 ? 0.3 : 0); }
    if ((st === 1 || st === 2) && h >>> 23 & 1) for (let i = 0, n = Math.max(2, Math.round(W / 1.3)); i < n; i++) { const x = a + W * (i + 0.5) / n; q(x - 0.012, x + 0.012, 0.1, 0.42, S + 0.16, S + 0.185, [0.03, 0.03, 0.03]); q(x - 0.06, x + 0.06, 0.34, 0.48, S + 0.06, S + 0.17, [0.03, 0.03, 0.03]); }      // focos de brazo
    // toldo
    if (lo.toldo) { const y1 = top + 0.02, vu = 1.0 + (h >>> 24 & 3) * 0.12, y0 = y1 - 0.42, u = Z ? UV.toldoL : UV[['toldoL', 'toldoL', 'toldoL', 'toldoV', 'toldoR', 'toldoA'][(h >>> 10) % 6]], tl = Z ? linH(Z[4] >= 0 ? Z[4] : Z[0]) : u === UV.toldoL ? (Math.max(...fr) > 0.6 ? [0.62, 0.55, 0.42] : fr.map(v => v * 1.2 + 0.015)) : BLANCO, x0 = a - 0.05, x1 = b + 0.05, n = Math.max(1, Math.round(W / 2.2)); A.vuela = true; for (let i = 0; i < n; i++) { const c = x0 + (x1 - x0) * i / n, d = x0 + (x1 - x0) * (i + 1) / n; A.t = tl; A.f = [1, 0.86]; A.cuad(P(c, vu, y0), P(d, vu, y0), P(d, 0.03, y1), P(c, 0.03, y1), trozo(u, 0, 0.2, 1, 1)); A.f = null; A.t = tl.map(v => v * 0.92); pl(c, d, y0 - 0.2, y0, trozo(u, 0, 0, 1, 0.18), vu); } A.t = tl.map(v => v * 0.8); for (const x of [x0, x1]) { A.cuad(P(x, 0.03, y0 - 0.02), P(x, vu, y0 - 0.02), P(x, vu, y0), P(x, 0.03, y1), trozo(u, 0.02, 0.3, 0.1, 0.9)); } A.vuela = false; q(x0, x1, vu - 0.03, vu, y0 - 0.02, y0 + 0.015, [0.6, 0.6, 0.6], UV.metal); }
    // banderola, cruz, carta, macetas y cajero
    if (lo.ex === 1) { const x = t1 - 0.1, y = S + 0.55, o = 0.62, v = [0.02, 0.5, 0.12]; q(x - 0.02, x + 0.02, 0, 0.3, y - 0.02, y + 0.02, [0.3, 0.3, 0.3]); A.q = [0, 1, 2, 3].map(() => [0, 0, 31, 0]); A.t = v; for (const [w, k] of [[0.13, 0.4], [0.4, 0.13]]) { A.vuela = true; A.cuad(P(x + 0.07, o + w, y - k), P(x + 0.07, o - w, y - k), P(x + 0.07, o - w, y + k), P(x + 0.07, o + w, y + k), LISO); A.cuad(P(x - 0.07, o - w, y - k), P(x - 0.07, o + w, y - k), P(x - 0.07, o + w, y + k), P(x - 0.07, o - w, y + k), LISO); A.vuela = false; } A.q = null; for (const [w, k] of [[0.135, 0.405], [0.405, 0.135]]) q(x - 0.065, x + 0.065, o - w, o + w, y - k, y + k, [0.2, 0.22, 0.2]); }
    else if (!franjas && !(Z && Z[5] === 5) && (h >>> 26 & 3) === 0 && t1 - t0 > 2.5) { const x = t0 + 0.12, y = S + 0.5, f = Math.max(...fr) > 0.6 ? fr : fr, k = cajaR.get(clave); if (k) { const an = Math.min(0.42, 0.19 * k[4] / 2 + 0.05), o = 0.16 + an; A.vuela = true; q(x - 0.035, x + 0.035, o - an, o + an, y - 0.2, y + 0.2, f); A.vuela = false; q(x - 0.012, x + 0.012, 0, o, y + 0.2, y + 0.225, [0.05, 0.05, 0.05]); for (const c of [1, -1]) letras(A, P, clave, x + c * 0.042, y, 0.2, an * 1.84, o, f, lo.mar[1], 0.3, c); } }
    if (lo.cat === 5 || lo.cat === 6) { const y = s + 1.25, x = t1 - m * 0.5; if (m > 0.22) { q(x - 0.11, x + 0.11, 0.01, 0.05, y, y + 0.44, [0.08, 0.05, 0.03]); A.t = [0.78, 0.75, 0.66]; pl(x - 0.09, x + 0.09, y + 0.02, y + 0.42, LISO, 0.056); letras(A, P, 'menu', x, y + 0.36, 0.05, 0.16, 0.06, [0.78, 0.75, 0.66], 1, 0); } }
    if (lo.cat === 16 || (h >>> 28 & 3) === 0 && lo.cat !== 14) for (const x of lo.cat === 16 ? [a + 0.05, a + 0.6, a + 1.15] : [a - 0.02]) { if (x > b - 1.5) break; tiesto(A, P, x, s, h + x * 100 | 0); }
    PLUMA.c = 0; if (lo.ex === 2 || lo.fl & 2) cajero(A, P, pl, cj, a + 0.55, s, D + 0.14, Z ? fr.map(v => Math.min(0.3, v)) : undefined);
    if (h >>> 30 & 1 && !franjas) { A.t = [0.82, 0.82, 0.8]; A.f = null; const x = a + W * 0.12; if (!lo.toldo && st !== 1) cj(x, x + 0.86, 0.04, 0.36, S + 0.14, S + 0.74, UV.aire); }
  }
  function tiesto(A, P, x, s, h) { const r = azar(h), w = 0.3 + r() * 0.1, k = 0.3 + r() * 0.14; A.vuela = true; A.f = null; A.t = [[0.3, 0.1, 0.05], [0.12, 0.12, 0.12], [0.55, 0.52, 0.46]][r() * 3 | 0]; const o0 = 0.06, o1 = o0 + w; A.cuad(P(x + 0.03, o1 - 0.03, s), P(x + w - 0.03, o1 - 0.03, s), P(x + w, o1, s + k), P(x, o1, s + k), LISO); A.cuad(P(x + 0.03, o0, s), P(x + 0.03, o1 - 0.03, s), P(x, o1, s + k), P(x, o0, s + k), LISO); A.cuad(P(x + w - 0.03, o1 - 0.03, s), P(x + w - 0.03, o0, s), P(x + w, o0, s + k), P(x + w, o1, s + k), LISO); A.t = [0.08, 0.06, 0.04]; A.cuad(P(x, o1, s + k - 0.03), P(x + w, o1, s + k - 0.03), P(x + w, o0, s + k - 0.03), P(x, o0, s + k - 0.03), LISO); const v = 0.6 + r() * 0.5, z = 0.45 + r() * 0.5, u = UV[r() < 0.3 ? 'hojas2' : 'hojas'], c = x + w / 2, oc = (o0 + o1) / 2; A.t = [v, v, v]; for (const [dx, dy] of [[0.3, 0], [0.12, 0.26], [0.12, -0.26]]) A.cuad(P(c - dx, oc - dy, s + k - 0.06), P(c + dx, oc + dy, s + k - 0.06), P(c + dx, oc + dy, s + k + z), P(c - dx, oc - dy, s + k + z), u); A.vuela = false; }
  function cajero(A, P, pl, cj, x, s, o, col = [0.03, 0.09, 0.22]) { const q = (a, b, y0, y1, d, c) => { A.t = c; A.f = null; cj(x + a, x + b, o, o + d, s + y0, s + y1, LISO, 1); }; q(-0.42, 0.42, 0.55, 2.05, 0.05, col); q(-0.34, 0.34, 0.75, 1.6, 0.07, [0.45, 0.47, 0.49]); A.q = [0, 1, 2, 3].map(() => [0, 0, 31, 0]); A.t = [0.08, 0.22, 0.42]; pl(x - 0.24, x + 0.12, s + 1.2, s + 1.5, LISO, o + 0.075); A.q = null; q(-0.24, 0.12, 0.96, 1.1, 0.1, [0.2, 0.21, 0.22]); q(0.18, 0.28, 1.2, 1.48, 0.085, [0.12, 0.12, 0.13]); letras(A, P, 'cajero', x, s + 1.83, 0.15, 0.7, o + 0.056, col, 0, 0.3); }
  function cerrado(A, { P, pl, cj, t0, t1, s, h, tp, MB, tB, caj }) {      // lo que no es tienda: persiana echada, local sin uso, contadores
    const bw = t1 - t0, q = (x0, x1, o0, o1, y0, y1, c, u = LISO) => { A.t = c; A.f = null; cj(x0, x1, o0, o1, y0, y1, u, 1); }, M = (x0, x1, y0, y1, f0 = 0.8) => { if (x1 - x0 < 0.01 || y1 - y0 < 0.01) return; A.t = tB; A.f = [f0, 1]; const k = v => Math.max(0, Math.min(1, (v - t0) / bw)), z = v => Math.max(0, Math.min(1, (v - s) / (PB - s))); pl(x0, x1, y0, y1, trozo(MB, k(x0), z(y0), k(x1), z(y1))); A.f = null; };
    if (tp === PTEC) {
      M(t0, t1, s, PB, 0.72); if (caj) { cajero(A, P, pl, cj, (t0 + t1) / 2, s, 0.0); return; } const x = t0 + bw * 0.24, w = Math.min(0.95, bw * 0.34), gr = [[0.42, 0.44, 0.44], [0.62, 0.6, 0.54], [0.2, 0.23, 0.22], [0.5, 0.42, 0.32]][h >>> 9 & 3]; q(x - 0.05, x + w + 0.05, 0, 0.02, s, s + 2.12, gr.map(v => v * 0.6)); A.t = gr; pl(x, x + w, s + 0.05, s + 2.06, UV.puertaM, 0.026); A.t = [0.05, 0.05, 0.05]; for (let i = 0; i < 5; i++) pl(x + 0.12, x + w - 0.12, s + 1.7 + i * 0.05, s + 1.72 + i * 0.05, LISO, 0.03);
      const y = x + w + 0.35; if (y + 0.6 < t1) { q(y, y + 0.55, 0, 0.03, s + 0.55, s + 1.3, [0.66, 0.66, 0.62]); A.t = [0.55, 0.56, 0.54]; pl(y + 0.03, y + 0.52, s + 0.58, s + 1.27, UV.puertaM, 0.036); if (h >>> 12 & 1) { q(y + 0.05, y + 0.4, 0, 0.03, s + 1.55, s + 1.95, [0.7, 0.62, 0.2]); } } if (h >>> 13 & 1) q(t0 + 0.12, t0 + 0.42, 0, 0.012, 2.9, 3.2, [0.16, 0.16, 0.16], UV.celosia); return;
    }
    const w = Math.min(bw - 0.55, 2.2 + (h >>> 7 & 7) * 0.12), a = (t0 + t1 - w) / 2, b = a + w, top = 2.62 + (h >>> 11 & 3) * 0.08, D = -0.16; M(t0, a, s, PB, 0.72); M(b, t1, s, PB, 0.72); M(a, b, top, PB); A.t = tB; A.f = [0.55, 0.7]; A.cuad(P(a, 0, s), P(a, D, s), P(a, D, top), P(a, 0, top), trozo(MB, 0, 0, 0.1, 0.7)); A.cuad(P(b, D, s), P(b, 0, s), P(b, 0, top), P(b, D, top), trozo(MB, 0, 0, 0.1, 0.7)); A.f = [0.45, 0.5]; A.cuad(P(a, D, top), P(b, D, top), P(b, 0, top), P(a, 0, top), LISO); A.f = null; q(a, b, D, 0.03, s - 0.02, s + 0.03, [0.48, 0.46, 0.43]);
    const tono = [[0.62, 0.63, 0.62], [0.24, 0.18, 0.13], [0.42, 0.45, 0.47], [0.74, 0.71, 0.64], [0.13, 0.2, 0.17], [0.5, 0.36, 0.26], [0.3, 0.33, 0.38], [0.68, 0.68, 0.66]][h >>> 14 & 7], baja = (y, o) => { A.t = tono; A.f = [0.78, 0.92]; const v = 1 - (top - y) / 2.9; pl(a + 0.05, b - 0.05, y, top - 0.02, trozo(UV.persiana, 0, Math.max(0, v), 1, 1), o); A.f = null; q(a + 0.05, b - 0.05, o, o + 0.03, y, y + 0.07, tono.map(v => v * 0.6)); };
    if (tp === PERS) { baja(s + 0.03, D + 0.03); if (h >>> 17 & 1) { const x = (a + b) / 2; q(x - 0.07, x + 0.07, D + 0.05, D + 0.1, s + 0.08, s + 0.16, [0.3, 0.3, 0.28], UV.metal); } if ((h >>> 18 & 3) === 0) { const x = b - 0.95; q(x, x + 0.03, D + 0.03, D + 0.05, s + 0.1, s + 1.95, tono.map(v => v * 0.55)); q(x + 0.78, x + 0.81, D + 0.03, D + 0.05, s + 0.1, s + 1.95, tono.map(v => v * 0.55)); q(x, x + 0.81, D + 0.03, D + 0.05, s + 1.95, s + 1.98, tono.map(v => v * 0.55)); } }
    else { const an = b - a, K = 2.9 / (2.9 - s), Y = y => (y - s) * K, c = 1 + ((h >>> 20 & 31) + 0.91 + 0.06 * ((h >>> 9 & 7) / 8)) / 37, me = [[0.05, 0.052, 0.055], [0.55, 0.55, 0.54], [0.17, 0.09, 0.05]][(h >>> 25) % 3]; A.t = BLANCO; A.q = [[0, Y(s), c, an], [an, Y(s), c, an], [an, Y(top), c, an], [0, Y(top), c, an]]; pl(a, b, s + 0.04, top, LISO, D); A.q = null; const dx = b - Math.min(1, an * 0.42); for (const x of [a, (a + dx) / 2, dx, b - 0.06]) q(x, x + 0.06, D, D + 0.07, s, top, me); q(a, b, D, D + 0.07, top - 0.07, top, me); q(a, b, D, D + 0.07, s, s + 0.14, me); q(dx, b, D, D + 0.06, 2.1, 2.17, me); if (h >>> 27 & 1) baja(top - 0.7 - (h >>> 28 & 3) * 0.3, D + 0.09); }
    if ((h >>> 5 & 3) === 0) { q(a - 0.04, b + 0.04, 0, 0.07, top + 0.1, Math.min(PB - 0.2, top + 0.66), [[0.6, 0.58, 0.52], [0.36, 0.37, 0.37], [0.5, 0.42, 0.32], [0.66, 0.66, 0.64]][h >>> 22 & 3], UV.rejaB); }      // el cajón de un rótulo viejo, sin letras
  }
  function maceta(A, P, g0, g1, o, y, h) {      // jardinera con plantas recortadas
    const r = azar(h), t = A.t; A.vuela = true; A.t = r() < 0.6 ? [0.42, 0.13, 0.07] : [0.6, 0.58, 0.54]; const c = (a, b) => { A.cuad(P(a, o + 0.2, y), P(b, o + 0.2, y), P(b, o + 0.2, y + 0.17), P(a, o + 0.2, y + 0.17), LISO); A.cuad(P(a, o, y), P(a, o + 0.2, y), P(a, o + 0.2, y + 0.17), P(a, o, y + 0.17), LISO); A.cuad(P(b, o + 0.2, y), P(b, o, y), P(b, o, y + 0.17), P(b, o + 0.2, y + 0.17), LISO); }; const a = g0 + 0.08, b = Math.min(g1 - 0.08, a + 1.3); c(a, b);
    const v = 0.7 + r() * 0.5; A.t = [v, v, v]; const u = UV[r() < 0.6 ? 'hojas2' : 'hojas'], z = 0.3 + r() * 0.25; for (const d of [0.05, 0.15]) A.cuad(P(a - 0.06, o + d, y + 0.08), P(b + 0.06, o + d, y + 0.08), P(b + 0.06, o + d + 0.05, y + 0.14 + z), P(a - 0.06, o + d + 0.05, y + 0.14 + z), u); A.t = t; A.vuela = false;
  }
  function adorna(A, P, cj, g0, g1, yb, o, s) {      // lo que la gente tiene en el balcón: macetas o ropa tendida
    const r = azar(s * 2654435761 >>> 0), f = r(), t = A.t; if (f < 0.2) maceta(A, P, g0 + r() * (g1 - g0) * 0.5, g1, o - 0.26, yb + 0.02 + (r() < 0.5 ? 0.75 : 0), s); else if (f < 0.29) { let a = g0 + 0.1; const fin = Math.min(g1 - 0.4, a + 2.4); while (a < fin) { const w = 0.3 + r() * 0.34, h = 0.42 + r() * 0.5; A.t = lin([[0.93, 0.93, 0.9], [0.42, 0.52, 0.66], [0.72, 0.42, 0.38], [0.9, 0.84, 0.7], [0.62, 0.68, 0.62], [0.25, 0.27, 0.32]][r() * 6 | 0]); cj(a, a + w, o + 0.05, o + 0.065, yb + 1.0 - h, yb + 1.04, LISO); a += w + 0.06 + r() * 0.1; } } A.t = t;
  }

  // ---------- de cerca: por celdas, a trocitos ----------
  const celdas = new Map(); let obra = null, A = null, ult = [1e9, 1e9, 1e9], cola = [], tAnt = 0, memC = 0;
  function reparte() { for (const e of E) { const i = Math.floor(e.cx / CEL_M), j = Math.floor(e.cy / CEL_M), c = i + '_' + j; let z = celdas.get(c); if (!z) celdas.set(c, z = { i, j, ps: [], x: (i + 0.5) * CEL_M, y: (j + 0.5) * CEL_M, z: 0, m: null, f: 0, meta: 0, uso: 0, mem: 0 }); z.ps.push(e); z.z = Math.max(z.z, e.Y0 + e.H); } }
  const lejania = (z, x, y, h) => { const dx = Math.max(0, Math.abs(x - z.x) - CEL_M / 2), dy = Math.max(0, Math.abs(y - z.y) - CEL_M / 2); return Math.hypot(dx, dy, Math.max(0, h - z.z)); };
  const ponVe = (z, f) => { z.f = f; for (const e of z.ps) veD[e.k] = Math.round(f * 255); veS = 1; };      // la tabla se sube como mucho cada 60 ms (subeVe): subirla en cada imagen hacía esperar a la gráfica cuando va cargada
  let veS = 0, veT = 0; const subeVe = t => { if (!veS || t - veT < 60) return; veS = 0; veT = t; uVe.value.needsUpdate = true; };
  function cierra(z) {
    const g = new THREE.BufferGeometry(), n = A.n, at = (nom, a, k, nor, ent) => { const b = new THREE.BufferAttribute(a.slice(0, n * k), k, nor); if (ent) b.gpuType = THREE.IntType; b.onUpload(function () { this.array = null; }); g.setAttribute(nom, b); };
    at('position', A.p, 3); at('normal', A.nm, 4, true); at('uv', A.u, 2, true); at('color', A.c, 4, true); at('cristal', A.cr, 4); at('aP', A.pk, 1, false, true);
    const ix = new Uint32Array(A.m0 + A.m1); ix.set(A.i1.subarray(0, A.m1)); ix.set(A.i0.subarray(0, A.m0), A.m1); const bi = new THREE.BufferAttribute(ix, 1), vuelo = A.m1; bi.onUpload(function () { this.array = null; }); g.setIndex(bi);
    let y0 = 1e9, y1 = -1e9, r = CEL_M; for (const e of z.ps) { y0 = Math.min(y0, e.base); y1 = Math.max(y1, e.Y0 + e.H + 5); r = Math.max(r, Math.abs(e.x0 - z.x), Math.abs(e.x1 - z.x), Math.abs(e.y0 - z.y), Math.abs(e.y1 - z.y)); } g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, (y0 + y1) / 2, 0), Math.hypot(r * 1.42, (y1 - y0) / 2)); g.boundingBox = new THREE.Box3(new THREE.Vector3(-r - 2, y0, -r - 2), new THREE.Vector3(r + 2, y1, r + 2));
    const m = new THREE.Mesh(g, mFach); m.name = 'edificios-cerca'; m.position.set(z.x, 0, -z.y); m.matrixAutoUpdate = false; m.updateMatrix(); m.raycast = sinRayo; m.castShadow = vuelo > 0 && !baja; m.receiveShadow = true; m.onBeforeShadow = () => { g.setDrawRange(0, vuelo); }; m.onAfterShadow = () => { g.setDrawRange(0, Infinity); };      // en la sombra, solo lo que vuela
    z.m = m; z.tri = ix.length / 3; z.mem = n * 38 + ix.length * 4; memC += z.mem; ponVe(z, 0); grupo.add(m); m.updateMatrixWorld(true);
  }
  const suelta = z => { if (!z.m) return; grupo.remove(z.m); z.m.geometry.dispose(); z.m = null; memC -= z.mem; z.mem = 0; if (z.f) ponVe(z, 0); };
  function elige(cam) {
    const x = cam.x, y = -cam.z, h = cam.y; if (Math.hypot(x - ult[0], y - ult[1], h - ult[2]) < 3) return; ult = [x, y, h]; cola = []; const R = RADIO + 30, ii = Math.floor(x / CEL_M), jj = Math.floor(y / CEL_M), k = Math.ceil(R / CEL_M), ahora = performance.now();
    for (const z of celdas.values()) z.meta = z.m && z.meta && lejania(z, x, y, h) < RADIO + 28 ? 1 : 0;
    for (let i = ii - k; i <= ii + k; i++) for (let j = jj - k; j <= jj + k; j++) { const z = celdas.get(i + '_' + j); if (!z) continue; const d = lejania(z, x, y, h); if (d > RADIO) continue; z.meta = 1; z.uso = ahora; if (!z.m) cola.push([d, z]); }
    cola.sort((a, b) => a[0] - b[0]); if (memC > TOPE) for (const z of [...celdas.values()].filter(z => z.m && !z.meta && !z.f).sort((a, b) => a.uso - b.uso)) { suelta(z); if (memC < TOPE * 0.8) break; }
  }
  function trabaja(hasta) {      // devuelve false si no queda nada por hacer
    if (!obra) { while (cola.length && (cola[0][1].m || !cola[0][1].meta)) cola.shift(); if (!cola.length) return false; const z = cola.shift()[1]; obra = { z, n: 0 }; A.vacia(z.x, -z.y); }
    for (;;) { if (!obra.g) { if (obra.n >= obra.z.ps.length) break; obra.g = cerca(obra.z.ps[obra.n++], A); } if (obra.g.next().done) obra.g = null; if (performance.now() > hasta) return true; }
    if (!obra.fin) { obra.fin = 1; return true; } cierra(obra.z); total.cierres++; obra = null; return true;      // cerrar un trozo (copiarlo para la gráfica) se lleva su propio turno
  }
  let hecho = false;
  function paso(cam, ms = 3) {
    if (!hecho || !vivo) return; const t0 = performance.now(), dt = Math.min(0.1, (t0 - tAnt) / 1000); tAnt = t0; elige(cam);
    for (const z of celdas.values()) { if (!z.m) continue; const f = z.meta ? Math.min(1, z.f + dt / 0.45) : Math.max(0, z.f - dt / 0.45); if (f !== z.f) ponVe(z, f); z.m.visible = z.f > 0 || z.meta > 0; }
    for (const t of trozos.values()) if (t.U.uHayOrto.value !== t.meta) { const v = t.U.uHayOrto.value; t.U.uHayOrto.value = t.meta > v ? Math.min(t.meta, v + dt / 0.5) : t.meta; }
    if (uHayBase.value > 0 && uHayBase.value < 1) uHayBase.value = Math.min(1, uHayBase.value + dt / 0.5);
    subeVe(t0); if (cola.length || obra) { const c = total.cierres; if (RV.fino) while (trabaja(Infinity)); else trabaja(t0 + ms); const d = performance.now() - t0; total.obra = d; if (total.cierres > c) total.cierraMax = Math.max(total.cierraMax || 0, d); else total.obraMax = Math.max(total.obraMax, d); }
  }
  async function prepara(cam) { await listo; if (!vivo) return; ult = [1e9, 1e9, 1e9]; elige(cam); let t0 = performance.now(); while (vivo && trabaja(t0 + 14)) if (performance.now() - t0 > 14) { await respira(); t0 = performance.now(); } for (const z of celdas.values()) if (z.m) ponVe(z, z.meta); veT = -1e9; subeVe(performance.now()); }

  // ---------- fotos de las cubiertas ----------
  const fotos = new Map();
  function ponFoto(i, j, t) { if (i < 0) { if (t) { uBase.value = t; uHayBase.value = Math.max(uHayBase.value, 0.01); } else uHayBase.value = 0; return; } const c = i + '_' + j; if (t) fotos.set(c, t); else fotos.delete(c); const z = trozos.get(c); if (!z) return; if (t) { z.U.uOrto.value = t; z.meta = 1; const v = z.U.uTrozo.value; if (t.flipY) { v.y = Y1 - (j + 1) * AY; v.w = 1 / AY; } else { v.y = Y1 - j * AY; v.w = -1 / AY; } } else { z.meta = 0; z.U.uHayOrto.value = 0; z.U.uOrto.value = uBase.value; } }

  // ---------- montaje ----------
  const listo = (async () => {
    const t0 = performance.now(), leeLoc = fetch(url('locales.json')).then(r => r.ok ? r.json() : LO).catch(() => LO), [b, s, loc] = await Promise.all([fetch(url('edificios.bin')).then(r => { if (!r.ok) throw new Error('edificios.bin'); return r.arrayBuffer(); }), fetch(url('singulares.json')).then(r => r.ok ? r.json() : {}).catch(() => ({})), leeLoc, Promise.all([leeLoc, FR.lista]).then(q => texturas(q[0]))]); if (!vivo) return;
    lee(b, s); await respira(); viste(); LO = loc; const est0 = new Map(E.filter(e => e.frs).map(e => [e, e.est])); try { visteAMano(E, { ladosDe, pieza, hex, CALLE, LISA, TRASERA }); } catch (x) { console.warn('trajes', x); } FR.viste(E, { esta, ladosDe, desde, teja, est0, CALLE, TEJA, BALDOSA }); repasa(); reparteLocales(); await respira(); veD = new Uint8Array(256 * Math.ceil(N / 256)); uVe.value = new THREE.DataTexture(veD, 256, veD.length / 256, THREE.RedFormat); uVe.value.unpackAlignment = 1; uVe.value.needsUpdate = true; texs.push(uVe.value); total.piezas = N; ocD = new Uint8Array(veD.length); uOc.value = new THREE.DataTexture(ocD, 256, veD.length / 256, THREE.RedFormat); uOc.value.unpackAlignment = 1; for (const e of E) if (e.oc) ocD[e.k] = e.oc; uOc.value.needsUpdate = true; texs.push(uOc.value);
    if (base) Promise.resolve(base).then(t => vivo && ponFoto(-1, -1, t)); else new THREE.TextureLoader().load(url('base.jpg'), t => { if (!vivo) return t.dispose(); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = Math.min(4, anis); texs.push(t); ponFoto(-1, -1, t); });
    mFach = materialCerca(); { const gm = new THREE.BufferGeometry(), at = (n, T, k, nor) => gm.setAttribute(n, new THREE.BufferAttribute(new T(3 * k), k, nor)); at('position', Float32Array, 3); at('normal', Int8Array, 4, true); at('uv', Uint16Array, 2, true); at('color', Uint8Array, 4, true); at('cristal', Int16Array, 4); { const b = new THREE.BufferAttribute(new Uint16Array(3), 1); b.gpuType = THREE.IntType; gm.setAttribute('aP', b); }      // con los mismos atributos que las celdas de verdad: sin el color de cuatro canales, three preparaba otro programa y el bueno se hacía al bajar a la calle
      const o = new THREE.Mesh(gm, mFach); o.name = 'edificios-muestra'; o.visible = false; o.raycast = sinRayo; geos.push(o.geometry); grupo.add(o); }      // siempre presente: así ambiente.js viste de nieve el material antes de que salga la primera celda (si no, tirón de 250 ms al compilarlo otra vez)
    A = new Malla(); reparte(); await montaLejos(); hecho = vivo; total.carga = performance.now() - t0;
  })();

  // ---------- preguntas ----------
  // ---------- trajes propios: otro módulo dibuja la finca y aquí se deja de dibujar ----------
  // cual: 'todo' (paredes y cubierta) · 'fachada' (solo paredes: se queda la cubierta con su foto) · null (vuelve la genérica)
  // quien: '9331112' (la finca entera), '9331112.1' (una parte), la referencia de 14, { x, y } o el número de pieza. Choques y alturas no cambian.
  let refs = null; const cogeRefs = () => refs || (refs = fetch(url('refs.json')).then(r => { if (!r.ok) throw new Error('refs.json'); return r.json(); }).then(j => { const m = new Map(); j.i.forEach((q, i) => m.set(q.slice(0, 7), i)); return { j, m }; }));
  async function fincas(quien) { await listo; if (typeof quien === 'number') return E[quien] ? [E[quien]] : []; if (typeof quien === 'object') { const e = pieza(quien.x, quien.y); return e ? E.filter(q => q.id === e.id) : []; } const { j, m } = await cogeRefs(), [a, parte] = String(quien).split(/[._]/), id = m.get(a.slice(0, 7)), nv = FR.refs(); if (id === undefined && nv) return E.filter((q, i) => nv[1][i - nv[0]]?.[0] === a.slice(0, 7) && (!parte || nv[1][i - nv[0]][1] === +parte.replace(/\D/g, ''))); if (id === undefined || a.length > 7 && j.i[id] !== a) return []; return E.filter(q => q.id === id && q.k < j.k.length && (!parte || j.k[q.k] === +parte.replace(/\D/g, ''))); }
  async function traje(quien, cual = 'todo') {
    const L = await fincas(quien); if (!vivo || !L.length) return []; const v = cual === 'todo' ? 255 : cual === 'fachada' ? 128 : 0; for (const e of L) { e.oc = v; ocD[e.k] = v; }
    uOc.value.needsUpdate = true; for (const z of celdas.values()) if (z.ps.some(e => L.includes(e))) rehaz(z); return L.map(ficha);
  }
  const rehaz = z => { if (obra && obra.z === z) obra = null; suelta(z); ult = [1e9, 1e9, 1e9]; };
  const ficha = e => ({ k: e.k, plantas: e.n, base: e.Y0, alto: e.H, pretil: e.pretil || 0, anillo: e.an[0].map(p => [p[0], p[1]]), lados: ladosDe(e).map(l => ({ p: l.p, q: l.q, largo: l.L, nx: l.nx, ny: l.ny, suelo: l.z0, calle: l.b === 2 || l.b === 3 })) });      // x al este, y al norte, metros; en three (x, alto, −y)
  const piezaEn = (x, y) => { const e = pieza(x, y); return e ? { k: e.k, plantas: e.n, inmueble: e.id, tipo: e.col || e.zona, base: e.Y0, techo: techoDe(e, x, y) } : null; };
  const alturaTecho = (x, y) => { const e = pieza(x, y); return e ? techoDe(e, x, y) : null; };
  function choca(x, y, r) {
    let sx = 0, sy = 0, toca = false;
    for (let v = 0; v < 8; v++) {      // en un rincón empujan dos paredes: se repite
      const px = x + sx, py = y + sy, i0 = Math.floor((px - r + 2200) / REJ), i1 = Math.floor((px + r + 2200) / REJ), j0 = Math.floor((py - r + 2000) / REJ), j1 = Math.floor((py + r + 2000) / REJ), den = pieza(px, py), dentro = !!den && den.col !== 'marquesina'; let m = 1e9, mx = 0, my = 0; const R = dentro ? 1e9 : r;
      for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) for (const k of rej.get(i + j * RW) || []) { const e = E[k]; if (e.col === 'marquesina' || !dentro && (px < e.x0 - r || px > e.x1 + r || py < e.y0 - r || py > e.y1 + r)) continue; for (let a = 0; a < e.an.length; a++) { const q = e.an[a], b = e.bd[a]; for (let n = 0; n < q.length; n++) { if (b[n] >= 9) continue; const p = q[n], w = q[(n + 1) % q.length], ax = w[0] - p[0], ay = w[1] - p[1], L2 = ax * ax + ay * ay || 1, t = Math.max(0, Math.min(1, ((px - p[0]) * ax + (py - p[1]) * ay) / L2)), dx = px - p[0] - ax * t, dy = py - p[1] - ay * t, d = Math.hypot(dx, dy); if (d < m && d < R) { m = d; const L = Math.sqrt(L2), nx = ay / L, ny = -ax / L; if (dentro) { mx = nx * (d + r); my = ny * (d + r); } else if (d > 1e-4) { mx = dx / d * (r - d); my = dy / d * (r - d); } else { mx = nx * r; my = ny * r; } } } } }
      if (m > 1e8) break; toca = true; sx += mx; sy += my;
    }
    return toca ? { x: sx, y: sy } : null;
  }
  // puertas de garaje que dan a una calle: [x, y, normal x, normal y, ancho]. Las usa prep.mjs para rebajar el bordillo y dejar libre la salida (visual/cocheras.mjs)
  function cocheras() { const o = []; for (const e of E) for (const l of ladosDe(e)) { if (l.fr || l.cl !== CALLE || l.b < 2 || l.b > 3) continue; const pb = pbDe(e, l), nB = nMod(l.L), bw = l.L / nB; for (let j = 0; j < nB; j++) if (bajosDe(e, l)[j].tp === COCH) { const f = (j + 0.5) / nB; o.push([l.p[0] + (l.q[0] - l.p[0]) * f, l.p[1] + (l.q[1] - l.p[1]) * f, l.nx, l.ny, Math.min(2.5, bw - 0.5)].map(v => Math.round(v * 100) / 100)); } } return o; }
  const DESPIERTOS = [[0, 0.55], [60, 0.3], [120, 0.13], [180, 0.08], [300, 0.08], [375, 0.24], [430, 0.55], [480, 0.6], [1080, 0.6], [1200, 0.95], [1290, 1], [1380, 0.92], [1440, 0.62]];      // cuánta gente sigue con la luz dada, por minuto del día
  function ponHora(v, min = 1290) { ponHorario(min); noche = Math.max(0, Math.min(1, v)); const i = Math.max(1, DESPIERTOS.findIndex(q => q[0] >= min)), a = DESPIERTOS[i - 1], b = DESPIERTOS[i]; uEnc.value = 0.82 * noche * (a[1] + (b[1] - a[1]) * (min - a[0]) / (b[0] - a[0])); uNoche.value = noche; uCuarto.value.set(0.42 + (0.015 - 0.42) * noche, 0.1 + 0.9 * noche); }
  const datos = () => { const v = [...celdas.values()].filter(z => z.m && z.m.visible); return { triLejos: total.tri, llamadasLejos: trozos.size, triCerca: v.reduce((a, z) => a + z.tri, 0), llamadasCerca: v.length, celdas: v.length, guardadas: [...celdas.values()].filter(z => z.m).length, piezas: total.piezas, locales: cuentaL, reales: FR.datos(), memLejosMB: Math.round((total.memL || 0) / 1e6), memCercaMB: Math.round(memC / 1e6), carga: Math.round(total.carga), msObra: +total.obra.toFixed(1), casetones: total.casetones || 0, msCierraMax: total.cierraMax || 0, msObraMax: +total.obraMax.toFixed(1), cola: cola.length + (obra ? 1 : 0) }; };
  function libera() { vivo = false; for (const z of celdas.values()) suelta(z); geos.forEach(g => g.dispose()); mats.forEach(m => m.dispose()); texs.forEach(t => t.dispose()); grupo.removeFromParent(); grupo.clear(); E = []; rej.clear(); celdas.clear(); trozos.clear(); fotos.clear(); A = null; }
  /** Para lugares/herramientas/casas_sanas.mjs: lo que se dibuja de cerca de una pieza, cara a cara, sin subirlo a la gráfica. */
  function prueba(k) { const e = E[k], q = []; if (!e || e.oc) return null; const A = { t: [1, 1, 1], f: null, q: null, mu: null, vuela: false, k, cuad(a, b, c, d) { q.push([this.mu, a, b, c, d, this.t, this.vuela, this.q ? this.q[0][2] : 0]); }, caja() {} }; for (const x of cerca(e, A)) void x; return { k, n: e.n, tipo: e.col, Y0: e.Y0, H: e.H, base: e.base, pretil: e.pretil, falda: !!(e.falda || e.hip), bajoM: e.bajoM || 0, techo: (x, y) => techoDe(e, x, y), an: e.an, bd: e.bd, lados: ladosDe(e).map(l => ({ p: l.p, q: l.q, L: l.L, nx: l.nx, ny: l.ny, i: l.i, a: l.a, cl: l.cl, b: l.b, z0: l.z0, fr: l.fr ? l.fr.xy : null, alt: l.g ? l.g.alt : 0, Y: l.g?.Y || null, Y0: l.e ? l.e.Y0 : e.Y0, H: l.e ? l.e.H : e.H, nl: l.e ? l.e.n : e.n })), q }; }
  return { grupo, listo, prueba, paso, prepara, ponFoto, piezaEn, traje, fincas: async q => (await fincas(q)).map(ficha), choca, cocheras, locales: () => sitios, alturaTecho, ponHora, ponVer(o) { if (o && 'techosFoto' in o) { conFoto = !!o.techosFoto; uFoto.value = conFoto ? 1 : 0; } }, datos, libera, sinObra: () => { total.obraMax = 0; } };
}

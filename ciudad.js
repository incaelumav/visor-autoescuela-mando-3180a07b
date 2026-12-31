// ciudad.js — el pueblo que rodea a los cruces y glorietas urbanos: manzanas de edificios, aceras de baldosa, árboles en alcorque,
// parterres, farolas y mobiliario. Lo llama suelo.js; y suelo_tramo.js en las calles rectas (via.clase 'calle'). La carretera sigue en el campo.
//
//   esUrbana(esc)          → true si la escena pasa en ciudad. Manda esc.urbana (true / false) si está puesto; si no, se calcula:
//                            los cruces, salvo con brazos de tierra o a más de 50 km/h; las glorietas, salvo con camión articulado.
//   planCiudad(g, esc)     → null (campo) o dónde va cada cosa. g = geomDe(esc). Sin esc se busca qué escenas usan esa geometría.
//                            En una calle recta (planTramo): dos hileras de casas, de pueblo si la calle es estrecha o tiene bolardos, y pasajes
//                            peatonales entre ellas en vez de bocacalles: un cruce sin señales cambiaría la lección (adelantar, estacionar…).
//   montaCiudad(plan, c)   → { ponAmbiente(a), libera(), listo }. c: { grupo, renderer, calidad, M (materiales de suelo.js), anis, tDetalle, cadena }
//
// Plano de sim.js: x al este, y al norte; en three, (x, alto, −y). «Marco del cuadrante» k (entre el brazo k y el k+1): p a lo largo del
// brazo k y q a lo largo del k+1; se pasa al plano con gira([p, q], k).
//
// Que se entienda la clase: antes de cada fotograma se mira qué edificios y árboles quedan entre la cámara y lo que hay que ver (los
// vehículos y la calzada a la que se mira) y esos se hunden en el suelo; vuelven a subir cuando la cámara se va a otro lado. Desde dentro de un
// vehículo no se hunde nada. Las zonas de visión no salen de aquí (sim.js): por eso las fachadas van a 7 m del bordillo y las esquinas en
// chaflán, y desde la línea de detención no tapan nada que las zonas den por visto.
import * as THREE from 'three';
import { ESCENAS } from './escenas.js?v=af1db97ff3';
import { geomDe } from './sim.js?v=af1db97ff3';
import { LUGARES, visteLugar, duenoDe, adornosDe, decoradoDe, entornoDe } from './lugares.js?v=af1db97ff3';
import { detalleFachada } from './foto_suelo.js?v=af1db97ff3';
import { hundeCasas } from './hundir.js?v=af1db97ff3';
import { atlasPlantas, textura, comun, bosque, siembra, geoMata, geoSeto, sombreaHojas, materialSombraCopas } from './plantas.js?v=af1db97ff3';

const TAU = Math.PI * 2;
const ARCEN = 0.5, BORD = 0.25;                    // las de suelo.js
export const ANCHO_ACERA = 7, ALTO_ACERA = 0.152;  // del bordillo a las fachadas, y altura de la acera
const MANZANA = 90, CALLE = 14, FONDO = 12;        // lado de la manzana, calle de detrás y fondo de los edificios
const PB = 3.9, PISO = 3.0;                        // alto de la planta baja y de cada piso
const gira = (p, q) => { q = ((q % 4) + 4) % 4; return q === 0 ? [p[0], p[1]] : q === 1 ? [-p[1], p[0]] : q === 2 ? [-p[0], -p[1]] : [p[1], -p[0]]; };
function azar(semilla) { let t = semilla >>> 0; return () => { t += 0x6D2B79F5; let r = Math.imul(t ^ (t >>> 15), 1 | t); r ^= r + Math.imul(r ^ (r >>> 7), 61 | r); return ((r ^ (r >>> 14)) >>> 0) / 4294967296; }; }
const resumen = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };

// ---------- qué escenas son urbanas ----------
export function esUrbana(esc) {
  if (typeof esc.urbana === 'boolean') return esc.urbana;
  if (esc.via || !(esc.cruce || esc.glorieta)) return false;
  if (esc.cruce && Array.isArray(esc.cruce.tierra) && esc.cruce.tierra.length) return false;
  const act = (esc.variantes || []).flatMap(v => v.actores || []).filter(a => !/ambulancia|policia|bomberos/.test(a.tipo));      // los de urgencias corren más
  if (esc.glorieta && act.some(a => a.tipo === 'camion')) return false;
  return !act.some(a => [a.v0, ...Object.values(a.vel || {})].some(v => typeof v === 'number' && v > 50));
}
// Las escenas que comparten este suelo (app.js no lo rehace entre ellas): la ciudad vale para todas.
const mismas = g => { const k = JSON.stringify(g), t = g.tipo; return ESCENAS.filter(e => { if (!(t === 'tramo' ? e.via && e.via.clase === g.clase : t === 'cruce' ? e.cruce : e.glorieta)) return false; try { return JSON.stringify(geomDe(e)) === k; } catch (x) { return false; } }); };

const TONOS = [[0.93, 0.86, 0.72], [0.96, 0.93, 0.86], [0.88, 0.72, 0.52], [0.82, 0.58, 0.44], [0.9, 0.8, 0.6], [0.78, 0.8, 0.78], [0.95, 0.88, 0.8], [0.74, 0.66, 0.56], [0.86, 0.84, 0.8]];
const casero = rng => ({
  nuevo(x) {
    const est = rng(), pl = x.plantas ?? 3 + Math.floor(rng() * 3.6);
    return { plantas: Math.min(6, pl), estilo: est < 0.5 ? 'yeso' : est < 0.76 ? 'ladrillo' : est < 0.9 ? 'ocre' : 'piedra', tono: TONOS[rng() * TONOS.length | 0], balcon: rng() < 0.8 ? 1 + (rng() * 3 | 0) : 0, reja: rng() < 0.7 ? 'reja' : 'liso', teja: rng() < 0.4, semilla: rng() * 1e9 | 0, ...x };
  },
  reparte(a, b, an = 12.5) { const n = Math.max(1, Math.round((b - a) / an)), w = []; for (let i = 0; i < n; i++) w.push(0.8 + rng() * 0.4); const s = w.reduce((x, y) => x + y, 0); let x = a; return w.map(v => { const y = x + (b - a) * v / s, r = [x, y]; x = y; return r; }); },
});

// ---------- calle recta ----------
// Marco de cada lado: p a lo largo de la calle y q hacia fuera, desde el eje (en([p, q]) lo pasa al plano). s = 1: a la derecha de quien va hacia +u.
function planTramo(g, esc) {
  if (g.tunel || g.pasoNivel) return null;      // ni en un túnel ni con la vía del tren cruzando: ahí no hay calle con casas
  if (!g.urb || g.relieve || (g.ramales || []).length) return null;
  const l = mismas(g); if (esc && !l.includes(esc)) l.push(esc); if (l.some(e => e.urbana === false)) return null;
  const semilla = resumen(JSON.stringify([g.L, g.w, g.n, g.extras, g.estrecho, g.obstaculos, g.pasos, g.N])), rng = azar(semilla ^ 0x51ed), { nuevo, reparte } = casero(rng), L = g.L;
  const pueblo = !!(g.estrecho || (g.obstaculos || []).length), avenida = !pueblo && g.pavDer(L - 5, 1) > 5, AC = pueblo ? 3.9 : avenida ? 5.4 : 4.8, FO = pueblo ? 10 : FONDO, ancho = pueblo ? 8.6 : 12.5;
  const edif = [], arboles = [], mob = [], parterres = [], losas = [], vias = [], patio = [], lejos = [], tiras = [], calzada = [];
  // lo que tiene que quedar despejado en la acera, en metros de u: pasos, gente, bolardos, apartadero y señales (la copa de un árbol las taparía)
  const libres = [[-14, 14, 0]];
  for (const u of g.pasos || []) { const a = u.u ?? u; libres.push([a - 14, a + 14, 0]); }
  for (const o of g.obstaculos || []) libres.push([o.u - 9, o.u + 9, 0]);
  for (const e of g.extras || []) if (e.tipo === 'bus') libres.push([e.u0 - 14, e.u1 + 14, 1]);
  for (const e of l) for (const v of e.variantes || []) for (const a of v.actores || []) if (/peaton|nino|niña|niño/.test(a.tipo) && typeof a.u === 'number') libres.push([a.u - 13, a.u + 13, 0]);
  for (const sn of g.senales || []) { const s = sn.s === -1 ? -1 : 1; libres.push(s > 0 ? [sn.u - 26, sn.u + 4, 1] : [sn.u - 4, sn.u + 26, -1]); }
  for (const u of [-75, -25, 25, 75]) libres.push([u - 3.2, u + 3.2, u % 50 === 25 ? 1 : -1]);      // las farolas de suelo_tramo.js
  for (let u = -96; u <= 96; u += 6) for (const s of [1, -1]) { const p = g.xy(u, -s * g.pavDer(u, s) * 0.6); calzada.push([p[0], 0.4, -p[1]]); }
  for (const s of [1, -1]) {
    const en = s < 0 ? ([p, q]) => g.xy(p, q) : ([p, q]) => g.xy(-p, -q), U = p => (s < 0 ? p : -p), giroDe = p => g.xy(U(p), 0)[2] + (s > 0 ? Math.PI : 0);
    const libre = (p, d = 0) => { const u = U(p); return !libres.some(z => (!z[2] || z[2] === s) && u > z[0] - d && u < z[1] + d); };
    let hw = 0; for (let u = -L; u <= L; u += 2) hw = Math.max(hw, g.pavDer(u, s));
    const F = hw + AC, Q2 = F + FO + (pueblo ? 18 : 24), Q3 = Q2 + FO + 12, Q4 = Q3 + FO + 24, FIN = Q4 + FO + 4, TOPE = L - 8;
    tiras.push({ en, U, s, F: F + 0.3, fuera: p => g.pavDer(U(p), s) + g.acera });
    // pasajes: huecos de 6 a 8 m, con sus bolardos
    const pas = []; for (let p = -TOPE + 40 + rng() * 40; p < TOPE - 40; p += 62 + rng() * 44) { const an = pueblo ? 5.5 : 7.5; if (Math.abs(p) < 22) p = 24; pas.push([p, p + an]); }
    const tramos = []; let a = -TOPE; for (const [x, y] of pas) { tramos.push([a, x]); a = y; } tramos.push([a, TOPE]);
    // del lado del que viene el sol de día (sureste), casas más bajas: así la calzada queda al sol y se ve lo que pasa
    const o0 = en([0, 0]), o1 = en([0, 1]), alSol = (o1[0] - o0[0]) * 0.57 - (o1[1] - o0[1]) * 0.82 > 0.2 ? 1 : 0;
    const casa = () => pueblo ? { casa: true, plantas: rng() < 0.25 ? 1 : rng() < 0.75 ? 2 : 3, teja: rng() < 0.86, estilo: rng() < 0.8 ? 'yeso' : 'piedra', tono: [[0.97, 0.96, 0.92], [0.96, 0.93, 0.85], [0.95, 0.88, 0.7], [0.93, 0.8, 0.66], [0.97, 0.95, 0.9]][rng() * 5 | 0], balcon: rng() < 0.5 ? 1 + (rng() * 2 | 0) : 0, reja: 'reja', dado: rng() * 4 | 0 } : avenida ? { plantas: (alSol ? 2 : 4) + (rng() * (alSol ? 2.2 : 2.9) | 0), teja: rng() < 0.18 } : { plantas: (alSol ? 2 : 3) + (rng() * (alSol ? 1.9 : 2.6) | 0), teja: rng() < 0.45 };
    const caja = (p0, q0, p1, q1, n) => lejos.push({ en, r: [p0, q0, p1, q1], n: n ?? (pueblo ? 1 + (rng() * 2.2 | 0) : 3 + (rng() * 2.8 | 0)), tono: pueblo ? [0.95, 0.92, 0.85] : TONOS[rng() * TONOS.length | 0], lad: !pueblo && rng() < 0.3, teja: rng() < (pueblo ? 0.9 : 0.4), eje: true, u: rng() * 4 | 0 });
    for (const [x, y] of tramos) reparte(x, y, ancho).forEach(([u, v], i, t) => {
      const m = Math.abs((u + v) / 2), q0 = F + (pueblo && rng() < 0.12 ? 0.5 : 0); if (m > 236) return caja(u, F, v, F + FO);
      edif.push(nuevo({ pts: [[u, q0], [v, q0], [v, F + FO], [u, F + FO]].map(p => en(p)), calle: [2, i === t.length - 1 ? 1 : 0, 1, i ? 0 : 1], ...casa(), fondo: m > 118 }));
    });
    // detrás: patio con árboles, otra hilera (las de cerca también se pueden quitar de en medio), una calle y dos hileras más
    for (const [x, y] of reparte(-TOPE, TOPE, pueblo ? 11 : 15)) { if (rng() < 0.1) continue; const m = Math.abs((x + y) / 2); if (m > 120) caja(x, Q2, y, Q2 + FO); else edif.push(nuevo({ pts: [[x, Q2], [y, Q2], [y, Q2 + FO], [x, Q2 + FO]].map(p => en(p)), calle: [1, 0, 1, 0], ...casa(), casa: false, fondo: true })); }
    for (const q of [Q3, Q4]) for (const [x, y] of reparte(-TOPE, TOPE, 16)) if (rng() < 0.88) caja(x, q, y, q + FO);
    for (let p = -L; p < L; p += 40) { losas.push({ en, a: [p, F + 0.28, Math.min(L, p + 40), FIN] }); vias.push({ en, a: [p, Q2 + FO + 2.5, Math.min(L, p + 40), Q3 - 2.5] }); }
    for (const [x, y] of tramos) for (const [u, v] of reparte(x, y, 40)) { patio.push({ en, a: [u + 0.6, F + FO + 1.5, v - 0.6, Q2 - 1.5] }); patio.push({ en, a: [u + 0.6, Q3 + FO + 1.5, v - 0.6, Q4 - 1.5] }); }
    for (let p = -190; p < 190; p += 11 + rng() * 12) { const w = en([p, F + FO + 4 + rng() * (Q2 - F - FO - 8)]); if (!pas.some(z => p > z[0] - 3 && p < z[1] + 3)) arboles.push({ x: w[0], y: w[1], s: 0.6 + rng() * 0.35, lejos: true }); }
    // acera: árboles en alcorque, farolas (de ±75 en adelante), parterres, bancos y papeleras
    const P = (p, d) => en([p, g.pavDer(U(p), s) + BORD + d]), paso = pueblo ? 15 : 9.5; let i = 0;
    for (let p = -232; p <= 232; p += paso, i++) {
      const w = P(p, 0.95), m = Math.abs(p), giro = giroDe(p); if (!libre(p, 1)) continue;
      if (m > 96 && i % 4 === 1) { mob.push({ t: 'farola', x: w[0], y: w[1], giro: giro + Math.PI }); continue; }
      if (m > 135 && i % 2) continue;      // a lo lejos, uno sí y otro no: no se nota y pesa la mitad
      arboles.push({ x: w[0], y: w[1], s: pueblo ? 0.44 + rng() * 0.06 : 0.66 + rng() * 0.16, giro: rng() * TAU, cerca: m < 62 }); mob.push({ t: 'alcorque', x: w[0], y: w[1], giro });
    }
    if (!pueblo) for (let p = -232 + paso / 2; p < 232; p += paso) {
      if (!libre(p, 4)) continue; const giro = giroDe(p), t = rng(), m = Math.abs(p);
      if (t < 0.5 && m > 30 && m < 125) { const c = P(p, 0.95); parterres.push({ cen: c, giro, largo: 5.6, an: 1.1 }); }
      else if (t < 0.66) { const w = P(p, 1.0), z = P(p + 1.5, 0.9); mob.push({ t: 'banco', x: w[0], y: w[1], giro }, { t: 'papelera', x: z[0], y: z[1], giro }); }
      else if (t < 0.76) { const w = P(p, 0.8); mob.push({ t: 'papelera', x: w[0], y: w[1], giro }); }
    } else for (const p of [-58, -31, 34, 61]) if (libre(p, 2)) for (const d of [0, 1.25]) { const w = en([p + d, F - 0.42]); mob.push({ t: 'jardinera', x: w[0], y: w[1], giro: giroDe(p) }); }
    for (const [x, y] of pas) if (Math.abs(x) < 200) { for (let p = x + 0.9; p < y - 0.3; p += 1.45) { const w = en([p, F - 0.1]); mob.push({ t: 'bolardo', x: w[0], y: w[1], giro: 0 }); } if (!pueblo) { const c = en([(x + y) / 2, F + 8]); arboles.push({ x: c[0], y: c[1], s: 0.6, giro: rng() * TAU, cerca: Math.abs(x) < 62 }); mob.push({ t: 'alcorque', x: c[0], y: c[1], giro: giroDe(x) }); } }
    if (!pueblo) { const p = [-46, 44, -84].find(q => libre(q, 5) && !pas.some(z => q > z[0] - 6 && q < z[1] + 6)); if (p != null) for (let j = 0; j < 3; j++) { const w = en([p + j * 3.1, F - 1.7]); mob.push({ t: 'terraza', x: w[0], y: w[1], giro: giroDe(p) + j, c: s > 0 ? 'crudo' : 'rojo' }); } }
    for (let j = 0; j < 12; j++) { const p = (rng() - 0.5) * 2 * (L - 30), w = en([p, rng() < 0.5 ? Q2 + FO + 4 : Q3 - 4]); mob.push({ t: 'coche', x: w[0], y: w[1], giro: giroDe(p) + (rng() < 0.5 ? Math.PI : 0), c: ['blanco', 'plata', 'negro', 'azul', 'granate', 'blanco'][rng() * 6 | 0], alto: 0.17 }); }
  }
  const lado = Math.max(...tiras.map(t => t.F)) + 130;
  return { g, X: false, tramo: true, pueblo, AC, CUAD: [], edif, arboles, mob, parterres, losas, vias, calles: [], patio, lejos, tiras, calzada, focos: [], patios: [], radio: L, lado, semilla, media: () => hwMedia(g) };
}
const hwMedia = g => g.pavDer(0, 1);

export function planCiudad(g, esc) {
  if (g.tipo === 'tramo') return planTramo(g, esc);
  const l = mismas(g); if (esc && !l.includes(esc)) l.push(esc);
  if (!l.length || !(esc ? esUrbana(esc) : l.filter(esUrbana).length * 2 >= l.length)) return null;
  const X = g.tipo === 'cruce', rng = azar(resumen(JSON.stringify(g)) ^ 0x51ed), hay = q => !X || g.hay(((q % 4) + 4) % 4), AC = X ? ANCHO_ACERA : 6;
  // mitad de la calzada del brazo q, por el lado de los que llegan (+1) y por el de los que se van (−1)
  const media = (q, sg) => { q = ((q % 4) + 4) % 4; return X ? g.hw[q] : g.med + (sg > 0 ? g.nEnt : g.nSal) * g.w; };
  const linea = (q, sg) => media(q, sg) + ARCEN + BORD + AC;      // de eje a fachada
  // Sitios que hay que dejar libres en la acera: marcas de aparcamiento, vados, paradas, garajes y por donde cruza gente a media calle.
  const marcas = l.flatMap(e => e.marcas || []), patios = [], libres = [];
  for (const m of marcas) {
    const q = m.brazo ?? 3, sg = m.lado === 'sale' ? -1 : 1;
    if (m.tipo === 'garaje') { const v = patios.find(p => p.q === q && p.sg === sg && Math.abs(p.a - m.a) < 6), f = (m.fondo ?? 3.4) + (m.largo || 6); if (v) { v.fondo = Math.max(v.fondo, f); v.boca = Math.max(v.boca, m.boca || 2.8); } else patios.push({ q, sg, a: m.a, fondo: f, boca: m.boca || 2.8 }); libres.push([q, sg, m.a - 6, m.a + 6]); }
    else if (m.tipo === 'vado') libres.push([q, sg, m.a - 3, m.a + 3]);
    else if (m.tipo === 'bus') libres.push([q, sg, m.a0 - 1, m.a1 + 1]);
  }
  for (const sn of (esc && esc.senales) || []) { const q = sn.q ?? 3, d = sn.d ?? 2, a = (X ? g.aLin[q] : g.Rout) + d; if (hay(q)) libres.push([((q % 4) + 4) % 4, !!sn.sale !== !!sn.izq ? -1 : 1, a - (sn.sale ? 24 : 2), a + (sn.sale ? 2 : 24)]); }      // que ningún árbol tape las señales de la escena (senales.js)
  for (const e of l) for (const v of e.variantes) for (const a of v.actores) {
    const r = a.ruta || {}; if (r.cruza != null && r.a != null) for (const sg of [1, -1]) libres.push([r.cruza, sg, r.a - 4, r.a + 4]);
    if (r.libre && Math.abs(r.libre.b || 0) > media(r.libre.brazo ?? 3, 1)) for (const sg of [1, -1]) libres.push([3, sg, 24, 36]);
  }
  if (g.biciDoble != null) for (const [q, sg] of [[g.biciDoble + 1, -1], [g.biciDoble + 3, 1]]) libres.push([q % 4, sg, 0, 300]);      // por esa acera va la vía ciclista
  const libre = (q, sg, a, d = 0) => !libres.some(z => z[0] === ((q % 4) + 4) % 4 && z[1] === sg && a > z[2] - d && a < z[3] + d);
  const aLin = q => X ? g.aLin[((q % 4) + 4) % 4] : g.Rout + 12;

  const lug = LUGARES[g.lugar], HUE = lug ? lug.plaza : 0;      // cruce real (lugares.js)
  const edif = [], arboles = [], mob = [], parterres = [], losas = [], calles = [], patio = [], lejos = [], focos = [];
  const CUAD = [];
  // --- edificios de la primera manzana de cada cuadrante ---
  const { nuevo, reparte } = casero(rng);
  for (let k = 0; k < 4; k++) {
    const k1 = (k + 1) % 4, h0 = hay(k), h1 = hay(k1); if (!h0 && !h1) continue;
    const f0 = h0 ? linea(k, 1) : 0, f1 = h1 ? linea(k1, -1) : 0, esq = h0 && h1;
    const P1 = f1 + MANZANA, Q1 = f0 + MANZANA;
    // chaflán: a 10 m por cada lado de la esquina; en una glorieta, lo que haga falta para no comerse la acera del anillo
    let c = lug ? lug.chaflan : 10; if (!X) c = Math.max(10, (g.Rout + ARCEN + BORD + AC + 1.5) * Math.SQRT2 - f0 - f1);
    const LE = Math.max(c + 5, 15.5);
    CUAD.push({ k, f0, f1, P1, Q1, c, esq });
    const pon = (pts, calle, x) => edif.push(nuevo({ k, pts: pts.map(p => gira(p, k)), calle, ...x }));      // pts en sentido antihorario; calle[i]: qué da el lado i a la calle (2 = principal, 1 = de atrás, 0 = medianera)
    if (esq) pon([[f1 + c, f0], [f1 + LE, f0], [f1 + LE, f0 + FONDO], [f1 + FONDO, f0 + LE], [f1, f0 + LE], [f1, f0 + c]], [2, 0, 1, 0, 2, 2], { plantas: 4 + (rng() * 2.4 | 0), teja: false, esquina: true });
    // fila que da al brazo k (fachada en q = f0) y fila que da al k+1 (fachada en p = f1), dejando los patios de los garajes
    const fila = (q, sg, ini, fin, hace) => {
      const cortes = patios.filter(p => p.q === q && p.sg === sg).sort((a, b) => a.a - b.a); let a = ini;
      for (const p of cortes) { const x0 = p.a - 6.5, x1 = p.a + 6.5; if (x0 - a > 5) for (const [u, v] of reparte(a, x0)) hace(u, v); p.k = k; p.x0 = Math.max(a, x0); p.x1 = x1; a = x1; }
      for (const [u, v] of reparte(a, fin)) hace(u, v);
    };
    if (h0) fila(k, 1, esq ? f1 + LE : HUE, P1, (u, v) => pon([[u, f0], [v, f0], [v, f0 + FONDO], [u, f0 + FONDO]], [2, v > P1 - 0.1 ? 2 : 0, 1, HUE && u === HUE ? 2 : 0]));
    if (h1) fila(k1, -1, esq ? f0 + LE : HUE, Q1, (u, v) => pon([[f1, v], [f1, u], [f1 + FONDO, u], [f1 + FONDO, v]], [2, HUE && u === HUE ? 2 : 0, 1, v > Q1 - 0.1 ? 2 : 0]));
    // las otras dos caras de la manzana, sin detalle
    const p0 = h1 ? f1 + FONDO : 0, q0 = h0 ? f0 + FONDO : 0;
    for (const [u, v] of reparte(q0, Q1)) pon([[P1, u], [P1, v], [P1 - FONDO, v], [P1 - FONDO, u]], [1, 0, 1, 0], { fondo: true });
    for (const [u, v] of reparte(p0, P1 - FONDO)) pon([[v, Q1], [u, Q1], [u, Q1 - FONDO], [v, Q1 - FONDO]], [1, 0, 1, 0], { fondo: true });
    // patio de la manzana: césped con árboles y alguna nave baja
    patio.push({ k, a: [p0 + 3 + (h1 ? 0 : HUE && HUE + FONDO), q0 + 3 + (h0 ? 0 : HUE && HUE + FONDO), P1 - FONDO - 3, Q1 - FONDO - 3] });
    for (let i = 0; i < 9; i++) { const p = p0 + 9 + rng() * (P1 - FONDO - p0 - 18), q = q0 + 9 + rng() * (Q1 - FONDO - q0 - 18), w = gira([p, q], k); arboles.push({ x: w[0], y: w[1], s: 0.8 + rng() * 0.35, lejos: true }); }
    for (let i = 0; i < 2; i++) { const p = p0 + 10 + rng() * 34, q = q0 + 12 + i * 30, a = 9 + rng() * 8, b = 7 + rng() * 5; edif.push({ k, bajo: true, plantas: 0, pts: [[p, q], [p + a, q], [p + a, q + b], [p, q + b]].map(z => gira(z, k)), calle: [1, 1, 1, 1], estilo: 'yeso', tono: TONOS[1], semilla: rng() * 1e9 | 0 }); }

    // --- acera: árboles en alcorque, farolas, parterres y mobiliario, a los dos lados del cuadrante ---
    const lado = (q, sg, desde, hasta) => {
      const b0 = media(q, sg) + ARCEN + BORD, P = (a, d) => gira([a, sg * (b0 + d)], q), giro = q * Math.PI / 2 + (sg > 0 ? 0 : Math.PI);      // d: metros por detrás del bordillo; giro: mirando a la fachada
      const a0 = Math.max(aLin(q) + 8, desde + 4); let i = 0;
      for (let a = a0; a < hasta - 3; a += 9.5, i++) {
        if (!libre(q, sg, a, 1.2)) continue;
        const p = P(a, 0.95);
        if (i % 3 === 1) { mob.push({ t: 'farola', x: p[0], y: p[1], giro: giro + Math.PI, off: !!g.farolas && !g.farolas.includes(sg > 0 ? q : (q + 3) % 4) }); if (a < 75) focos.push(p); }
        else { arboles.push({ x: p[0], y: p[1], s: 0.7 + rng() * 0.16, giro: rng() * TAU }); mob.push({ t: 'alcorque', x: p[0], y: p[1], giro }); }
      }
      // parterre corrido junto al bordillo, solo donde no aparca ni cruza nadie
      for (let a = Math.max(a0, 64) + 4.75; a < Math.min(hasta - 6, 112); a += 9.5) if (libre(q, sg, a, 4)) parterres.push({ q, sg, a0: a - 3.1, a1: a + 3.1, b: b0 + 0.95, an: 1.1 });
      for (let a = a0 + 4.7; a < 62; a += 9.5) {
        if (!libre(q, sg, a, 3)) continue; const t = rng(), p = P(a, t < 0.5 ? 1.0 : 0.75);
        if (t < 0.34 && a > 36) { mob.push({ t: 'banco', x: p[0], y: p[1], giro }); const w = P(a + 1.5, 0.9); mob.push({ t: 'papelera', x: w[0], y: w[1], giro }); }
        else if (t < 0.5) mob.push({ t: 'papelera', x: p[0], y: p[1], giro });
        else if (t < 0.62) for (let j = 0; j < 3; j++) { const w = P(a - 1.4 + j * 1.4, 0.8); mob.push({ t: 'jardinera', x: w[0], y: w[1], giro }); }
      }
      return { P, giro };
    };
    const L0 = h0 ? lado(k, 1, f1, P1) : null, L1 = h1 ? lado(k1, -1, f0, Q1) : null;
    // contenedores de reciclaje, una terraza y bolardos en la esquina
    if (L0 && k % 2) { const a = [52, 57.5, 70].find(x => libre(k, 1, x + 2, 4)); if (a) ['verde', 'azul', 'amarillo', 'gris'].forEach((c, i) => { const p = L0.P(a + i * 1.75, 5.9); mob.push({ t: 'contenedor', x: p[0], y: p[1], giro: L0.giro, c }); }); }
    if (esq) {
      const cen = [f1 + c / 2, f0 + c / 2], u = Math.SQRT1_2;      // delante del chaflán: jardinera corrida
      parterres.push({ diag: k, cen: gira([cen[0] - 1.6 * u, cen[1] - 1.6 * u], k), giro: k * Math.PI / 2 - Math.PI / 4, largo: Math.min(9, c * Math.SQRT2 - 6.5), an: 1.5 });
      if (X && !h0 === !h1) for (const s of [-1, 1]) { const r = g.rc - ARCEN - BORD - 0.45; for (const t of [0.2, 0.5, 0.8]) { if (s > 0) continue; const an = Math.PI + t * Math.PI / 2, w = gira([g.hw[k1] + g.rc + r * Math.cos(an), g.hw[k] + g.rc + r * Math.sin(an)], k); mob.push({ t: 'bolardo', x: w[0], y: w[1], giro: 0 }); } }
    }
    if (L1 && k % 2 === 0) { const a0 = [22, 40, 74].find(x => [0, 3, 6].every(d => libre(k1, -1, x + d, 2))); if (a0) for (let i = 0; i < 3; i++) { const p = L1.P(a0 + i * 3.1, 4.7); mob.push({ t: 'terraza', x: p[0], y: p[1], giro: L1.giro + i, c: k ? 'rojo' : 'crudo' }); } }

    // --- alrededor: calles de detrás y manzanas lejanas, muy sencillas ---
    const filas = [[P1 + CALLE, P1 + CALLE + 84], [P1 + 2 * CALLE + 84, P1 + 2 * CALLE + 168]], colu = [[Q1 + CALLE, Q1 + CALLE + 84], [Q1 + 2 * CALLE + 84, Q1 + 2 * CALLE + 168]], E = 4;
    const xp = [[h1 ? f1 - (AC - E) : 0, P1], ...filas], xq = [[h0 ? f0 - (AC - E) : 0, Q1], ...colu];
    calles.push({ k, a: [h1 ? f1 - (AC - E) : 0, h0 ? f0 - (AC - E) : 0, filas[1][1] + 6, colu[1][1] + 6], hueco: [P1 + 2.5, Q1 + 2.5] });
    xp.forEach((px, i) => xq.forEach((qx, j) => {
      if (!i && !j) return;
      losas.push({ k, a: [px[0] - (i ? 2.5 : 0), qx[0] - (j ? 2.5 : 0), px[1] + 2.5, qx[1] + 2.5] });
      const A0 = [i ? px[0] : f1, j ? qx[0] : f0], A1 = [px[1], qx[1]];
      const caja = (p0, q0, p1, q1) => lejos.push({ k, r: [p0, q0, p1, q1], n: 2 + Math.floor(rng() * 4.4), tono: TONOS[rng() * TONOS.length | 0], lad: rng() < 0.35, teja: rng() < 0.5, eje: p1 - p0 > q1 - q0, u: rng() * 4 | 0 });
      for (const [u, v] of reparte(A0[0], A1[0])) { caja(u, A0[1], v, A0[1] + FONDO); caja(u, A1[1] - FONDO, v, A1[1]); }
      for (const [u, v] of reparte(A0[1] + FONDO, A1[1] - FONDO)) { caja(A0[0], u, A0[0] + FONDO, v); caja(A1[0] - FONDO, u, A1[0], v); }
      patio.push({ k, a: [A0[0] + FONDO + 2, A0[1] + FONDO + 2, A1[0] - FONDO - 2, A1[1] - FONDO - 2] });
    }));
    // coches aparcados en las calles de detrás (a más de 90 m del cruce: no se confunden con los de la escena)
    for (let i = 0; i < 16; i++) { const u = 20 + rng() * (Q1 - 30), s = rng() < 0.5 ? 4.6 : CALLE - 4.6, w = i % 2 ? gira([P1 + s, u], k) : gira([u, Q1 + s], k); mob.push({ t: 'coche', x: w[0], y: w[1], giro: (k + (i % 2 ? 1 : 0)) * Math.PI / 2 + (rng() < 0.5 ? Math.PI : 0), c: ['blanco', 'plata', 'negro', 'azul', 'granate', 'blanco'][rng() * 6 | 0], bajo: true }); }
  }
  const radio = Math.max(...CUAD.map(c => Math.max(c.P1, c.Q1))) + 2 * CALLE + 168;
  return visteLugar({ g, X, AC, CUAD, edif, arboles, mob, parterres, losas, calles, patio, lejos, focos, patios: patios.filter(p => p.k != null), radio, semilla: resumen(JSON.stringify(g)), media });
}

// ---------- texturas: un atlas para fachadas y cubiertas, la baldosa de la acera y la fachada repetida de lo lejano ----------
const COLS = 16, FILS = 8;
const CEL = {};      // nombre → [columna, fila, ancho, alto] en celdas
['PANADERÍA', 'FRUTERÍA', 'CAFETERÍA', 'FARMACIA', 'FERRETERÍA', 'LIBRERÍA', 'PELUQUERÍA', 'ZAPATERÍA'].forEach((n, i) => { CEL['local' + i] = [i * 2, 0, 2, 2]; });
['portal0', 'portal1', 'persiana', 'cochera', 'oficina', 'local8', 'local9', 'muroPB'].forEach((n, i) => { CEL[n] = [i * 2, 2, 2, 2]; });
for (let i = 0; i < 8; i++) { CEL['vent' + i] = [i, 4, 1, 1]; CEL['balc' + i] = [8 + i, 4, 1, 1]; }
['yeso', 'ladrillo', 'ocre', 'piedra', 'zocalo', 'medianera', 'grava', 'rasilla', 'teja', 'liso', 'toldoR', 'toldoV', 'toldoA', 'metal', 'reja', 'rejaB'].forEach((n, i) => { CEL[n] = [i, 5, 1, 1]; });
['yeso', 'ladrillo', 'ocre', 'piedra'].forEach((n, i) => { for (let j = 0; j < 3; j++) CEL['mod' + n + j] = [i * 3 + j, 6, 1, 1]; });
['medLad', 'medLadV', 'medRev', 'medRevV'].forEach((n, i) => { CEL[n] = [i, 7, 1, 1]; });
CEL.medianeraV = [14, 6, 1, 1]; CEL.aire = [12, 6, 1, 1]; CEL.placaSolar = [13, 6, 1, 1];

function lienzo(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function pintaAtlas(U) {      // U: lado de la celda en píxeles
  const rng = azar(4177), c = lienzo(COLS * U, FILS * U), x = c.getContext('2d'), l = lienzo(c.width / 2, c.height / 2), xl = l.getContext('2d'), r = lienzo(c.width / 2, c.height / 2), xr = r.getContext('2d');
  xl.fillStyle = '#000'; xl.fillRect(0, 0, l.width, l.height); xr.fillStyle = 'rgb(0,226,0)'; xr.fillRect(0, 0, r.width, r.height);
  // en cada celda se dibuja con coordenadas de 0 a 1 (y hacia abajo)
  const en = (n, f) => { const [cx, cy, w, h] = CEL[n], W = w * U, H = h * U; for (const [k, ctx] of [[1, x], [0.5, xl], [0.5, xr]]) { ctx.save(); ctx.setTransform(W * k, 0, 0, H * k, cx * U * k, cy * U * k); ctx.beginPath(); ctx.rect(0, 0, 1, 1); ctx.clip(); } f(W, H); x.restore(); xl.restore(); xr.restore(); };
  const R = (col, a, b, w, h, ctx = x) => { ctx.fillStyle = col; ctx.fillRect(a, b, w, h); };
  const ruido = (n, k = 0.1, s = 0.012) => { for (let i = 0; i < n; i++) { const v = rng(); R(v < 0.5 ? `rgba(40,34,26,${rng() * k})` : `rgba(255,252,244,${rng() * k})`, rng(), rng(), s * (0.4 + rng()), s * (0.4 + rng())); } };
  const manchas = (n, k = 0.07) => { for (let i = 0; i < n; i++) { const a = rng(), b = rng(), q = 0.08 + rng() * 0.25, g = x.createRadialGradient(a, b, 0, a, b, q), v = rng() < 0.6 ? '70,60,48' : '255,250,240'; g.addColorStop(0, `rgba(${v},${k * rng()})`); g.addColorStop(1, `rgba(${v},0)`); x.fillStyle = g; x.fillRect(a - q, b - q, 2 * q, 2 * q); } };
  const pared = (t) => {
    if (t === 'yeso') { R('#ebe7de', 0, 0, 1, 1); manchas(8); ruido(900, 0.09, 0.008); }
    else if (t === 'ladrillo' || t === 'ocre') {
      const T = t === 'ladrillo' ? [[168, 92, 66], [150, 78, 56], [180, 104, 74], [138, 72, 54]] : [[206, 172, 122], [196, 160, 110], [214, 184, 138], [186, 150, 102]];
      R(t === 'ladrillo' ? '#b9a48f' : '#d8cbb4', 0, 0, 1, 1); const nf = 46, nc = 13;
      for (let i = 0; i < nf; i++) for (let j = -1; j < nc; j++) { const q = T[rng() * 4 | 0], f = 0.92 + rng() * 0.16; R(`rgb(${q.map(v => v * f | 0)})`, (j + (i % 2) * 0.5) / nc + 0.002, i / nf + 0.0022, 1 / nc - 0.0052, 1 / nf - 0.0056); }
      manchas(5, 0.12);
    } else if (t === 'piedra') { R('#a79f90', 0, 0, 1, 1); for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) { const v = 198 + rng() * 26; R(`rgb(${v | 0},${v * 0.965 | 0},${v * 0.9 | 0})`, j / 3 + (i % 2) * 0.166 - (i % 2 && j === 2 ? 0 : 0) + 0.003, i / 5 + 0.003, 1 / 3 - 0.006, 1 / 5 - 0.006); if (i % 2 && !j) R(`rgb(${v | 0},${v * 0.965 | 0},${v * 0.9 | 0})`, 0, i / 5 + 0.003, 0.163, 1 / 5 - 0.006); } manchas(9, 0.09); ruido(700, 0.08, 0.008); }
  };
  // cristal: oscuro, algo metálico (refleja el cielo), con cortina; de noche, a veces con luz
  const cristal = (a, b, w, h, { cortina = 0.5, luz = 0, tono = '#ffcf8f' } = {}) => {
    // arriba, el cielo; abajo, la casa de enfrente reflejada, con su línea de tejados
    const g = x.createLinearGradient(a, b, a + w * 0.25, b + h); g.addColorStop(0, '#a9bccb'); g.addColorStop(0.45, '#8198a9'); g.addColorStop(1, '#5c6c78'); x.fillStyle = g; x.fillRect(a, b, w, h);
    { const g2 = x.createLinearGradient(0, b, 0, b + h); g2.addColorStop(0, 'rgba(38,42,46,0.15)'); g2.addColorStop(0.45, 'rgba(38,42,46,0.45)'); g2.addColorStop(0.62, 'rgba(38,42,46,0.68)'); g2.addColorStop(1, 'rgba(38,42,46,0.75)'); x.fillStyle = g2; x.fillRect(a, b, w, h); }      // abajo, más oscuro: la casa de enfrente
    x.fillStyle = 'rgba(255,255,255,0.10)'; x.beginPath(); x.moveTo(a + w * 0.1, b + h); x.lineTo(a + w * 0.45, b); x.lineTo(a + w * 0.62, b); x.lineTo(a + w * 0.27, b + h); x.fill();
    R('rgb(0,26,178)', a, b, w, h, xr);
    if (cortina) { for (const s of [0, 1]) { const cw = w * (0.12 + cortina * 0.3); for (let i = 0; i < 6; i++) { R(`rgba(${226 - (i % 2) * 26},${222 - (i % 2) * 26},${208 - (i % 2) * 24},0.6)`, a + (s ? w - cw : 0) + cw * i / 6, b, cw / 6 + 0.001, h); R('rgb(0,60,70)', a + (s ? w - cw : 0) + cw * i / 6, b, cw / 6 + 0.001, h, xr); } } }
    if (luz) { const q = xl.createLinearGradient(0, b, 0, b + h); q.addColorStop(0, tono); q.addColorStop(1, '#8a5a24'); xl.globalAlpha = luz; xl.fillStyle = q; xl.fillRect(a, b, w, h); xl.globalAlpha = 1; }
  };
  const marco = (a, b, w, h, col, hojas, e = 0.035) => { x.strokeStyle = xl.strokeStyle = col; x.fillStyle = col; const L = [[a, b, w, e], [a, b + h - e, w, e], [a, b, e, h], [a + w - e, b, e, h]]; for (let i = 1; i < hojas; i++) L.push([a + w * i / hojas - e * 0.7, b, e * 1.4, h]); for (const q of L) { R(col, ...q); R('rgb(0,130,0)', ...q, xr); R('#000', ...q, xl); } };
  const persiana = (a, b, w, h, col = '#cfc8b8') => { R(col, a, b, w, h); R('rgb(0,170,0)', a, b, w, h, xr); R('#000', a, b, w, h, xl); for (let y = b; y < b + h; y += 0.032) R('rgba(30,26,20,0.28)', a, y, w, 0.008); };
  const MARCOS = ['#e9e7e1', '#5d432c', '#e9e7e1', '#3c4348', '#e9e7e1', '#6a4c31', '#cfd2d2', '#3c4348'];
  for (let i = 0; i < 8; i++) {
    const luz = i % 3 === 1 ? 0.95 : i === 6 ? 0.6 : 0, baja = [0.12, 0, 0.45, 0.2, 0.8, 0.1, 0.3, 0][i];
    en('vent' + i, () => { cristal(0, 0, 1, 1, { cortina: i % 4 / 4 + 0.15, luz, tono: i === 6 ? '#bcd3ff' : '#ffcf8f' }); marco(0, 0, 1, 1, MARCOS[i], 2, 0.045); if (baja) persiana(0.04, 0, 0.92, baja, i % 2 ? '#a99b84' : '#d8d3c6'); });
    en('balc' + i, () => { cristal(0, 0, 1, 1, { cortina: (i + 2) % 4 / 4 + 0.1, luz, tono: i === 6 ? '#bcd3ff' : '#ffcf8f' }); marco(0, 0, 1, 1, MARCOS[i], 2, 0.045); R(MARCOS[i], 0, 0.72, 1, 0.03); if (baja) persiana(0.04, 0, 0.92, baja * 0.8, i % 2 ? '#a99b84' : '#d8d3c6'); });
  }
  const SOMBRA = 'rgba(20,16,12,0.5)';
  for (const t of ['yeso', 'ladrillo', 'ocre', 'piedra']) {
    en(t, () => pared(t));
    for (let j = 0; j < 3; j++) en('mod' + t + j, () => {      // módulo pintado entero: pared con su ventana (fachadas de atrás)
      pared(t); const w = j === 2 ? 0.26 : 0.4, a = 0.5 - w / 2, b = 0.23, h = j === 1 ? 0.7 : 0.45;
      R('#d9d3c6', a - 0.025, b - 0.025, w + 0.05, h + 0.05); R(SOMBRA, a - 0.008, b - 0.012, w + 0.016, h + 0.016); cristal(a, b, w, h, { cortina: 0.4, luz: j === 0 ? 0 : j === 1 ? 0.9 : 0 }); marco(a, b, w, h, j === 1 ? '#5d432c' : '#e9e7e1', j === 2 ? 1 : 2, 0.018); if (j !== 1) persiana(a + 0.015, b, w - 0.03, j ? 0.3 : 0.12); R('rgba(0,0,0,0.35)', a, b, w, 0.03); R('#cfc9bb', a - 0.04, b + h, w + 0.08, 0.025);
    });
  }
  en('zocalo', () => { R('#7c7a74', 0, 0, 1, 1); manchas(8, 0.15); ruido(1200, 0.18, 0.01); });
  const medianera = () => { R('#b3a68f', 0, 0, 1, 1); manchas(16, 0.2); for (let i = 0; i < 7; i++) R(`rgba(66,54,40,${0.03 + rng() * 0.05})`, rng(), 0, 0.006 + rng() * 0.02, 1); R('rgba(60,50,38,0.22)', 0, 0.985, 1, 0.015); R('rgba(60,50,38,0.14)', 0.49, 0, 0.008, 1); ruido(1500, 0.16, 0.009); };
  // ladrillo tosco con la rebaba del mortero, y el canto del forjado a la vista
  const medLad = () => { R('#a99a86', 0, 0, 1, 1); for (let i = 0; i < 40; i++) for (let j = -1; j < 15; j++) { const f = 0.8 + rng() * 0.32, q = rng() < 0.8 ? [158, 98, 72] : [176, 122, 92]; R(`rgb(${q.map(v => v * f | 0)})`, (j + (i % 2) * 0.5) / 15 + rng() * 0.004, i / 40 + 0.004, 1 / 15 - 0.009, 1 / 40 - 0.009); } for (let i = 0; i < 26; i++) R(`rgba(178,168,150,${0.15 + rng() * 0.3})`, rng(), rng(), 0.02 + rng() * 0.12, 0.004 + rng() * 0.012); R('#a8a298', 0, 0.93, 1, 0.07); R('rgba(40,34,28,0.35)', 0, 0.925, 1, 0.008); manchas(12, 0.22); ruido(900, 0.14, 0.008); };
  // revoco teñido por la edad: parches, regueros bajo la albardilla y una grieta
  const medRev = () => { R('#cdbfa6', 0, 0, 1, 1); manchas(18, 0.2); for (let i = 0; i < 5; i++) { x.fillStyle = `rgba(${rng() < 0.5 ? '226,214,190' : '176,160,134'},${0.08 + rng() * 0.14})`; x.beginPath(); const a = rng(), b = rng(), q = 0.05 + rng() * 0.13; for (let k = 0; k < 9; k++) { const an = k * TAU / 9, d = q * (0.7 + rng() * 0.5); x.lineTo(a + Math.cos(an) * d * 1.3, b + Math.sin(an) * d); } x.fill(); } for (let i = 0; i < 9; i++) { const a = rng(), h = 0.2 + rng() * 0.7, g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, `rgba(70,60,46,${0.1 + rng() * 0.12})`); g.addColorStop(1, 'rgba(70,60,46,0)'); x.fillStyle = g; x.fillRect(a, 0, 0.01 + rng() * 0.03, h); } x.strokeStyle = 'rgba(70,60,48,0.4)'; x.lineWidth = 0.004; x.beginPath(); let a = 0.2 + rng() * 0.6, b = 0; x.moveTo(a, b); while (b < 0.8) { a += (rng() - 0.5) * 0.07; b += 0.05 + rng() * 0.06; x.lineTo(a, b); } x.stroke(); R('rgba(60,50,38,0.18)', 0, 0.985, 1, 0.015); ruido(1300, 0.13, 0.008); };
  const patioV = (f, marca) => () => { f(); R('rgba(28,22,16,0.4)', 0.345, 0.285, 0.31, 0.34); R(marca, 0.36, 0.3, 0.28, 0.3); cristal(0.38, 0.32, 0.24, 0.26, { cortina: 0.3, luz: 0.7 }); marco(0.38, 0.32, 0.24, 0.26, '#e4e1da', 2, 0.014); R('#b9b0a0', 0.34, 0.6, 0.32, 0.022); R('rgba(40,32,24,0.32)', 0.35, 0.622, 0.3, 0.012); for (const q of [0.37, 0.62]) { const g = x.createLinearGradient(0, 0.63, 0, 0.95); g.addColorStop(0, 'rgba(56,46,34,0.3)'); g.addColorStop(1, 'rgba(56,46,34,0)'); x.fillStyle = g; x.fillRect(q, 0.63, 0.025, 0.32); } };
  en('medianera', medianera); en('medianeraV', patioV(medianera, '#8f8676')); en('medLad', medLad); en('medLadV', patioV(medLad, '#cfc6b4')); en('medRev', medRev); en('medRevV', patioV(medRev, '#9c8f7a'));
  en('grava', () => { R('#827e76', 0, 0, 1, 1); ruido(5200, 0.32, 0.012); manchas(7, 0.16); });
  en('rasilla', () => { R('#8d6a55', 0, 0, 1, 1); for (let i = 0; i < 12; i++) for (let j = 0; j < 12; j++) { const f = 0.88 + rng() * 0.22; R(`rgb(${176 * f | 0},${112 * f | 0},${84 * f | 0})`, j / 12 + 0.004, i / 12 + 0.004, 1 / 12 - 0.008, 1 / 12 - 0.008); } manchas(9, 0.2); });
  en('teja', () => {
    for (let j = 0; j < 14; j++) { const g = x.createLinearGradient(j / 14, 0, (j + 1) / 14, 0); g.addColorStop(0, '#3c1d13'); g.addColorStop(0.25, '#a35a3b'); g.addColorStop(0.5, '#bd7450'); g.addColorStop(0.75, '#8a4830'); g.addColorStop(1, '#35180f'); x.fillStyle = g; x.fillRect(j / 14, 0, 1 / 14 + 0.002, 1); }
    for (let i = 0; i < 8; i++) { R('rgba(40,18,10,0.3)', 0, i / 8, 1, 0.009); for (let j = 0; j < 14; j++) R(rng() < 0.5 ? `rgba(40,20,12,${rng() * 0.16})` : `rgba(230,190,150,${rng() * 0.1})`, j / 14, i / 8 + 0.009, 1 / 14, 1 / 8 - 0.009); }
  });
  en('liso', () => { R('#f4f2ec', 0, 0, 1, 1); ruido(300, 0.05, 0.01); });
  for (const [n, a] of [['toldoR', '#9e2f2a'], ['toldoV', '#2d5a45'], ['toldoA', '#c9a23a']]) en(n, () => { for (let i = 0; i < 8; i++) R(i % 2 ? '#ece6d8' : a, i / 8, 0, 0.126, 1); R('rgba(0,0,0,0.12)', 0, 0.86, 1, 0.14); });
  en('metal', () => { R('#8e9397', 0, 0, 1, 1); R('rgb(0,110,190)', 0, 0, 1, 1, xr); });
  en('reja', () => { x.clearRect(0, 0, 1, 1); R('#23272a', 0, 0, 1, 0.07); R('#23272a', 0, 0.9, 1, 0.05); for (let i = 0; i < 16; i++) R('#23272a', i / 16 + 0.018, 0, 0.026, 1); R('rgb(0,120,0)', 0, 0, 1, 1, xr); });
  en('rejaB', () => { x.clearRect(0, 0, 1, 1); R('#4b3c30', 0, 0, 1, 0.08); R('#c8c2b4', 0, 0.16, 1, 0.84); for (let i = 0; i < 5; i++) R('rgba(60,50,40,0.25)', 0, 0.3 + i * 0.14, 1, 0.012); });      // antepecho macizo
  en('aire', () => { R('#dcdcd6', 0, 0, 1, 1); x.fillStyle = '#4c5054'; x.beginPath(); x.arc(0.42, 0.5, 0.33, 0, 7); x.fill(); x.fillStyle = '#7d8286'; for (let i = 0; i < 7; i++) x.fillRect(0.1, 0.2 + i * 0.09, 0.64, 0.02); });
  en('placaSolar', () => { R('#c9ccd0', 0, 0, 1, 1); for (let i = 0; i < 4; i++) for (let j = 0; j < 6; j++) R('#16253f', i / 4 + 0.01, j / 6 + 0.008, 0.23, 0.15); R('rgb(0,60,90)', 0, 0, 1, 1, xr); });
  // planta baja: locales con su rótulo (nombres de oficio, sin marcas), portales y persianas
  const ROT = [['PANADERÍA', '#6b3d1e', '#f6e6c4'], ['FRUTERÍA', '#1f5a34', '#f4f1dc'], ['CAFETERÍA', '#3a2a22', '#e8c98c'], ['FARMACIA', '#f2f4f2', '#0b7a3c'], ['FERRETERÍA', '#1f3f6d', '#f2d24a'], ['LIBRERÍA', '#5a1f2c', '#f1e4d2'], ['PELUQUERÍA', '#e9e4dc', '#3a3a3e'], ['ZAPATERÍA', '#2b2f33', '#e6e6e2'], ['MERCERÍA', '#6d5a86', '#f4eefa'], ['PAPELERÍA', '#c9622a', '#fff3e4']];
  const frente = () => { R('#8c867a', 0, 0, 1, 1); for (let i = 0; i < 9; i++) for (let j = 0; j < 4; j++) { const v = 176 + rng() * 22; R(`rgb(${v | 0},${v * 0.96 | 0},${v * 0.9 | 0})`, j / 4 + 0.002, i / 9 + 0.002, 0.246, 1 / 9 - 0.004); } R('#6e6a62', 0, 0.94, 1, 0.06); };
  const texto = (t, col, a, b, w, h) => { for (const [ctx, cc] of [[x, col], [xl, '#ffe9c4']]) { ctx.save(); ctx.translate(a + w / 2, b + h * 0.76); ctx.scale(1 / 400, 1 / 400 * (ctx === x || true ? 1 : 1)); ctx.font = `bold ${h * 300 | 0}px Arial, sans-serif`; ctx.textAlign = 'center'; ctx.fillStyle = cc; ctx.fillText(t, 0, 0, w * 370); ctx.restore(); } };
  ROT.forEach(([t, f, col], i) => en('local' + i, () => {
    frente(); const noche = i % 5 !== 4;
    R(f, 0.05, 0.1, 0.9, 0.17); R(noche ? '#0c0a07' : '#000', 0.05, 0.1, 0.9, 0.17, xl); texto(t, col, 0.08, 0.115, 0.84, 0.15); if (!noche) R('#000', 0.05, 0.1, 0.9, 0.17, xl);
    R('#22262a', 0.07, 0.29, 0.86, 0.65);
    cristal(0.09, 0.31, 0.5, 0.5, { cortina: 0, luz: noche ? 0.85 : 0, tono: '#ffe2b4' }); cristal(0.64, 0.31, 0.26, 0.61, { cortina: 0, luz: noche ? 0.7 : 0, tono: '#ffe2b4' });
    for (let k = 0; k < 12; k++) { const q = [[190, 150, 90], [150, 80, 60], [90, 120, 90], [200, 190, 170]][rng() * 4 | 0], a = 0.1 + rng() * 0.44, b = 0.56 + rng() * 0.2; R(`rgba(${q},0.55)`, a, b, 0.03 + rng() * 0.05, 0.8 - b); }      // el género del escaparate
    R('#3b3f43', 0.09, 0.81, 0.5, 0.13); R('#c9ccce', 0.66, 0.6, 0.012, 0.12); marco(0.09, 0.31, 0.5, 0.5, '#2d3236', 2, 0.012); marco(0.64, 0.31, 0.26, 0.61, '#2d3236', 1, 0.014);
    if (i === 3) { x.fillStyle = '#12a152'; x.fillRect(0.83, 0.02, 0.03, 0.08); x.fillRect(0.805, 0.047, 0.08, 0.026); R('#1cff7a', 0.83, 0.02, 0.03, 0.08, xl); R('#1cff7a', 0.805, 0.047, 0.08, 0.026, xl); }
  }));
  for (const [n, col] of [['portal0', '#5a3d26'], ['portal1', '#2f3a3a']]) en(n, () => {
    frente(); R('#d8d1c2', 0.24, 0.16, 0.52, 0.8); R(SOMBRA, 0.28, 0.2, 0.44, 0.76); R(col, 0.3, 0.22, 0.4, 0.72); cristal(0.33, 0.24, 0.34, 0.12, { cortina: 0, luz: 0.8 });
    for (const a of [0.33, 0.515]) { cristal(a, 0.4, 0.155, 0.32, { cortina: 0, luz: 0.5 }); R('rgba(0,0,0,0.25)', a, 0.76, 0.155, 0.14); for (let i = 1; i < 4; i++) R(col, a + 0.155 * i / 4, 0.4, 0.008, 0.32); }
    R('#c9b46a', 0.485, 0.66, 0.03, 0.02); R('#e4e4e0', 0.82, 0.5, 0.05, 0.09); R('#e8e4da', 0.1, 0.42, 0.07, 0.05);
  });
  en('persiana', () => { frente(); R('#55595c', 0.06, 0.12, 0.88, 0.14); R('#9aa0a2', 0.08, 0.26, 0.84, 0.69); R('rgb(0,130,90)', 0.08, 0.26, 0.84, 0.69, xr); for (let y = 0.26; y < 0.94; y += 0.022) R('rgba(20,22,24,0.3)', 0.08, y, 0.84, 0.007); });
  en('cochera', () => { frente(); R(SOMBRA, 0.05, 0.2, 0.9, 0.76); R('#7a5a3c', 0.07, 0.22, 0.86, 0.73); for (let i = 0; i < 6; i++) { R('rgba(30,18,8,0.45)', 0.07, 0.22 + i * 0.122, 0.86, 0.01); for (let j = 0; j < 4; j++) R('rgba(255,230,190,0.08)', 0.1 + j * 0.21, 0.25 + i * 0.122, 0.17, 0.07); } });
  en('oficina', () => { frente(); for (const a of [0.08, 0.54]) { cristal(a, 0.2, 0.38, 0.66, { cortina: 0.7, luz: 0.25, tono: '#dfe9ff' }); marco(a, 0.2, 0.38, 0.66, '#d9dbda', 2, 0.014); } });
  en('muroPB', () => { R('#e4ded2', 0, 0, 1, 1); R('#c6beb0', 0, 0.9, 1, 0.1); for (const a of [0.14, 0.58]) { R(SOMBRA, a - 0.01, 0.26, 0.3, 0.42); cristal(a, 0.28, 0.28, 0.4, { cortina: 0.5 }); marco(a, 0.28, 0.28, 0.4, '#e9e7e1', 2, 0.012); for (let i = 0; i < 9; i++) R('#2a2d30', a + 0.28 * i / 9 + 0.01, 0.27, 0.008, 0.42); } });
  return { c, l, r };
}
// Baldosa de acera: 8 × 8 losetas de 20 cm con sus cuatro tacos, en 1,6 m. Color y relieve.
function pintaBaldosa(n) {
  const rng = azar(88), c = lienzo(n, n), x = c.getContext('2d'), b = lienzo(n, n), y = b.getContext('2d'), s = n / 8;
  x.fillStyle = '#625f58'; x.fillRect(0, 0, n, n); y.fillStyle = '#404040'; y.fillRect(0, 0, n, n);
  for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) {
    const v = 138 + rng() * 24, e = s * 0.02; x.fillStyle = `rgb(${v | 0},${v * 0.985 | 0},${v * 0.95 | 0})`; x.fillRect(i * s + e, j * s + e, s - 2 * e, s - 2 * e); y.fillStyle = '#a0a0a0'; y.fillRect(i * s + e, j * s + e, s - 2 * e, s - 2 * e);
    x.strokeStyle = 'rgba(70,66,58,0.55)'; x.lineWidth = s * 0.022; y.strokeStyle = '#606060'; y.lineWidth = s * 0.03;
    for (const ctx of [x, y]) for (const [a, d] of [[0.27, 0.27], [0.73, 0.27], [0.27, 0.73], [0.73, 0.73]]) { ctx.beginPath(); ctx.arc((i + a) * s, (j + d) * s, s * 0.17, 0, TAU); ctx.stroke(); }
  }
  for (let i = 0; i < n * 9; i++) { x.fillStyle = rng() < 0.6 ? `rgba(40,36,30,${rng() * 0.22})` : `rgba(255,252,244,${rng() * 0.2})`; const r = 1 + rng() * 2; x.fillRect(rng() * n, rng() * n, r, r); }
  return { c, b };
}
// Tapa de registro de fundición: cerco, junta y rombos en relieve. Color y relieve.
function pintaTapa(n) {
  const rng = azar(12), c = lienzo(n, n), x = c.getContext('2d'), b = lienzo(n, n), y = b.getContext('2d'), R = (a, d, col, rel) => { x.fillStyle = col; x.fillRect(a, a, d, d); y.fillStyle = rel; y.fillRect(a, a, d, d); };
  R(0, n, '#6d6a66', '#909090'); R(n * 0.05, n * 0.9, '#1b1a19', '#101010'); R(n * 0.065, n * 0.87, '#5a5755', '#707070');
  x.save(); y.save(); for (const q of [x, y]) { q.beginPath(); q.rect(n * 0.11, n * 0.11, n * 0.78, n * 0.78); q.clip(); }
  const m = n / 13; for (let i = 0; i < 14; i++) for (let j = 0; j < 14; j++) for (const [q, col, d] of [[x, '#33312f', 1.5], [x, '#7d7975', 0], [y, '#e0e0e0', 0]]) { q.save(); q.translate((i + 0.5) * m, (j + 0.5) * m + d); q.rotate((i + j) % 2 ? Math.PI / 4 : -Math.PI / 4); q.fillStyle = col; q.beginPath(); q.ellipse(0, 0, m * 0.46, m * 0.15, 0, 0, TAU); q.fill(); q.restore(); } x.restore(); y.restore();
  for (const a of [0.2, 0.8]) { x.fillStyle = '#161514'; x.fillRect(n * a - n * 0.035, n * 0.47, n * 0.07, n * 0.06); y.fillStyle = '#000'; y.fillRect(n * a - n * 0.035, n * 0.47, n * 0.07, n * 0.06); }
  for (let i = 0; i < n * 6; i++) { x.fillStyle = rng() < 0.6 ? `rgba(84,58,36,${rng() * 0.25})` : `rgba(210,200,188,${rng() * 0.14})`; const r = 1 + rng() * 3; x.fillRect(rng() * n, rng() * n, r, r); }
  return { c, b };
}
// Fachada lejana: 4 × 4 módulos de 3,3 × 3 m que se repiten; blanca, para teñirla. Devuelve color y luces.
function pintaLejana(n) {
  const rng = azar(61), c = lienzo(n, n), x = c.getContext('2d'), l = lienzo(n / 2, n / 2), y = l.getContext('2d'), m = n / 4;
  x.fillStyle = '#e8e4da'; x.fillRect(0, 0, n, n); y.fillStyle = '#000'; y.fillRect(0, 0, n, n);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
    const w = (i % 2 ? 0.34 : 0.46) * m, h = (i % 2 ? 0.46 : 0.66) * m, a = (i + 0.5) * m - w / 2, b = (j + 0.2) * m;
    if (i % 2 === 0) { x.fillStyle = 'rgba(50,42,34,0.35)'; x.fillRect(a - m * 0.12, b + h + m * 0.06, w + m * 0.24, m * 0.06); x.fillStyle = '#b9b4aa'; x.fillRect(a - m * 0.14, b + h, w + m * 0.28, m * 0.06); }
    x.fillStyle = '#c9c2b4'; x.fillRect(a - 5, b - 5, w + 10, h + 10); x.fillStyle = '#2b3640'; x.fillRect(a, b, w, h); x.fillStyle = 'rgba(150,175,200,0.35)'; x.fillRect(a, b, w, h * 0.35);
    const p = rng() * 0.7; x.fillStyle = '#c4bcab'; x.fillRect(a, b, w, h * p); x.fillStyle = '#d9d4c8'; x.fillRect(a + w / 2 - 2, b, 4, h);
    if (i % 2 === 0) { x.strokeStyle = 'rgba(30,32,34,0.75)'; x.lineWidth = 1.5; for (let k = 0; k <= 14; k++) { const u = a - m * 0.13 + (w + m * 0.26) * k / 14; x.beginPath(); x.moveTo(u, b + h - m * 0.3); x.lineTo(u, b + h); x.stroke(); } x.fillStyle = '#2b2e31'; x.fillRect(a - m * 0.13, b + h - m * 0.31, w + m * 0.26, 3); }
    if (rng() < 0.4) { y.fillStyle = rng() < 0.8 ? '#ffc985' : '#c2d6ff'; y.fillRect(a / 2, (b + h * p) / 2, w / 2, h * (1 - p) / 2); }
  }
  return { c, l };
}

// ---------- acumulador de cuadriláteros ----------
class Malla {
  constructor(conColor = true) { this.p = []; this.n = []; this.u = []; this.c = conColor ? [] : null; this.i = []; this.t = [1, 1, 1]; this.f = null; this.q = null; this.cr = null; }      // q: de quién es el cristal que se está poniendo (ver CRISTAL)
  // a, b, c, d: [x, alto, z] en orden (la normal sale de ese orden); uv: [u0, v0, u1, v1]
  cuad(a, b, c, d, [u0, v0, u1, v1]) {
    const ax = b[0] - a[0], ay = b[1] - a[1], az = b[2] - a[2], bx = d[0] - a[0], by = d[1] - a[1], bz = d[2] - a[2];
    let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx; const L = Math.hypot(nx, ny, nz) || 1, o = this.p.length / 3; nx /= L; ny /= L; nz /= L;
    this.p.push(...a, ...b, ...c, ...d); this.n.push(nx, ny, nz, nx, ny, nz, nx, ny, nz, nx, ny, nz); this.u.push(u0, v0, u1, v0, u1, v1, u0, v1); if (this.c) for (let k = 0; k < 4; k++) { const f = this.f ? this.f[k > 1 ? 1 : 0] : 1; this.c.push(this.t[0] * f, this.t[1] * f, this.t[2] * f); }      // f: [luz de abajo, luz de arriba], la sombra de los rincones
    if (this.cr) for (let k = 0; k < 4; k++) if (this.q) this.cr.push(...this.q[k]); else this.cr.push(0, 0, 0, 0);
    this.i.push(o, o + 1, o + 2, o, o + 2, o + 3);
  }
  caja(x0, y0, z0, x1, y1, z1, uv, base = false) {
    const V = (x, y, z) => [x, y, z];
    this.cuad(V(x0, y0, z1), V(x1, y0, z1), V(x1, y1, z1), V(x0, y1, z1), uv); this.cuad(V(x1, y0, z0), V(x0, y0, z0), V(x0, y1, z0), V(x1, y1, z0), uv);
    this.cuad(V(x1, y0, z1), V(x1, y0, z0), V(x1, y1, z0), V(x1, y1, z1), uv); this.cuad(V(x0, y0, z0), V(x0, y0, z1), V(x0, y1, z1), V(x0, y1, z0), uv);
    this.cuad(V(x0, y1, z1), V(x1, y1, z1), V(x1, y1, z0), V(x0, y1, z0), uv); if (base) this.cuad(V(x0, y0, z0), V(x1, y0, z0), V(x1, y0, z1), V(x0, y0, z1), uv);
  }
  suma(geo, m, uv) {      // una geometría de three, con toda la textura en un punto
    if (m) geo.applyMatrix4(m); const P = geo.attributes.position, N = geo.attributes.normal, o = this.p.length / 3, U = [(uv[0] + uv[2]) / 2, (uv[1] + uv[3]) / 2];
    for (let k = 0; k < P.count; k++) { this.p.push(P.getX(k), P.getY(k), P.getZ(k)); this.n.push(N.getX(k), N.getY(k), N.getZ(k)); this.u.push(...U); if (this.c) this.c.push(...this.t); }
    if (geo.index) for (let k = 0; k < geo.index.count; k++) this.i.push(o + geo.index.getX(k)); else for (let k = 0; k < P.count; k++) this.i.push(o + k);
    geo.dispose();
  }
  geo() {
    const g = new THREE.BufferGeometry(), F = THREE.Float32BufferAttribute; g.setAttribute('position', new F(this.p, 3)); g.setAttribute('normal', new F(this.n, 3)); g.setAttribute('uv', new F(this.u, 2)); if (this.c) g.setAttribute('color', new F(this.c, 3)); if (this.cr) g.setAttribute('cristal', new F(this.cr, 4));
    g.setIndex(this.i); return g;
  }
}
const uvDe = (n, s = 0.012) => { const [cx, cy, w, h] = CEL[n], e = s; return [(cx + e) / COLS, 1 - (cy + h - e) / FILS, (cx + w - e) / COLS, 1 - (cy + e) / FILS]; };
const trozo = (uv, a, b, c, d) => [uv[0] + (uv[2] - uv[0]) * a, uv[1] + (uv[3] - uv[1]) * b, uv[0] + (uv[2] - uv[0]) * c, uv[1] + (uv[3] - uv[1]) * d];
const lin = c => c.map(v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);      // los colores se escriben como se ven; el material los quiere lineales

// ---------- cristales con fondo ----------
// Escaparates, oficinas y portales no son un dibujo: el sombreador calcula en cada punto qué se vería de un cuarto que hubiera detrás (paredes, techo con
// luces, estanterías y el género junto al cristal), así que cambia al moverse, sin gastar geometría. Encima, el reflejo: el cielo y la acera de enfrente.
// cristal: x, y en metros dentro del cuarto; clase (1 tienda, 2 oficina, 3 portal) + semilla; ancho del cuarto.
const CARPINTERIA = [[0.17, 0.19, 0.2], [0.33, 0.22, 0.14], [0.14, 0.25, 0.2], [0.8, 0.79, 0.75], [0.2, 0.23, 0.32], [0.4, 0.13, 0.12]];
const CRISTAL = {
  v0: 'attribute vec4 cristal;\nvarying vec2 vCp;\nflat varying vec2 vCz;\nvarying vec3 vCd;',
  v1: `vCp = cristal.xy; vCz = cristal.zw; vCd = vec3( 0.0, 0.0, 1.0 );
if ( cristal.z > 0.5 ) { vec4 wC = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
wC = batchingMatrix * wC;
#endif
vec3 dC = ( modelMatrix * wC ).xyz - cameraPosition; vCd = vec3( dot( dC, vec3( normal.z, 0.0, - normal.x ) ), dC.y, - dot( dC, normal ) ); }`,
  f0: `uniform vec2 uCuarto;
varying vec2 vCp;
flat varying vec2 vCz;
varying vec3 vCd;
float azC( vec2 p ) { p = fract( p * vec2( 0.1031, 0.1137 ) ); p += dot( p, p.yx + 33.33 ); return fract( ( p.x + p.y ) * p.x * 7.13 ); }
vec3 colC( float h ) { float k = fract( h * 5.3 ); vec3 c = k < 0.34 ? vec3( 0.62, 0.52, 0.38 ) : k < 0.56 ? vec3( 0.72, 0.7, 0.64 ) : k < 0.7 ? vec3( 0.5, 0.17, 0.11 ) : k < 0.82 ? vec3( 0.16, 0.28, 0.42 ) : k < 0.92 ? vec3( 0.2, 0.34, 0.2 ) : vec3( 0.66, 0.48, 0.16 ); return c * ( 0.4 + 0.6 * fract( h * 17.0 ) ); }`,
  f1: `if ( vCz.x > 0.5 ) {
  vec3 dC = normalize( vCd ); float clC = floor( vCz.x ), sC = fract( vCz.x ), W = vCz.y, H = 2.95, D = clC > 2.5 ? 6.0 : 4.2; vec3 q0 = vec3( vCp, 0.0 ), iC = 1.0 / max( abs( dC ), vec3( 1e-4 ) );
  float tx = ( dC.x > 0.0 ? W - q0.x : q0.x ) * iC.x, ty = ( dC.y > 0.0 ? H - q0.y : q0.y ) * iC.y, tz = D * iC.z, tC = min( tz, min( tx, ty ) ); vec3 h = q0 + dC * tC;
  vec3 pared = mix( vec3( 0.62, 0.55, 0.44 ), mix( vec3( 0.36, 0.45, 0.44 ), vec3( 0.52, 0.36, 0.28 ), fract( sC * 13.0 ) ), fract( sC * 7.0 ) * 0.8 ), col; float lamp = 0.0, finoC = clamp( 1.0 - 5.0 * fwidth( vCp.x ) , 0.0, 1.0 );
  if ( ty <= tC ) {
    if ( dC.y > 0.0 ) { col = vec3( 0.62 ); lamp = step( abs( fract( h.z / 1.4 ) - 0.5 ), 0.07 ) * step( abs( abs( h.x / W - 0.5 ) - 0.24 ), 0.14 ); }
    else { vec2 b = floor( h.xz / 0.45 ); col = mix( vec3( 0.34, 0.31, 0.27 ), vec3( 0.42, 0.38, 0.33 ), mix( 0.5, mod( b.x + b.y, 2.0 ), finoC ) ); }
  } else {
    vec2 u = tz <= tC ? h.xy : vec2( h.z + 20.0, h.y ); col = pared;
    if ( clC < 1.5 && h.y > 0.25 && h.y < 2.35 ) {      // estanterías
      vec2 e = u / vec2( 0.21, 0.42 ), ce = floor( e ), fe = fract( e ); float id = azC( ce + sC * 91.0 ), hay = step( fe.y, 0.35 + 0.45 * id ) * step( abs( fe.x - 0.5 ), 0.43 ) * step( 0.1, fe.y );
      col = mix( pared * 0.55, mix( pared * 0.22, colC( id ), hay ), finoC ); if ( fe.y < 0.09 ) col = mix( col, vec3( 0.5, 0.42, 0.3 ), finoC );
    } else if ( clC > 2.5 ) { float pt = step( abs( u.x - W * 0.62 ), 0.45 ) * step( u.y, 2.05 ); if ( tz <= tC ) col = mix( col, vec3( 0.2, 0.13, 0.08 ), pt ); else if ( u.y > 1.0 && u.y < 1.7 && u.x > 21.5 && u.x < 23.0 ) { vec2 bz = fract( u / vec2( 0.25, 0.175 ) ); col = vec3( 0.4, 0.38, 0.34 ) * ( 0.5 + 0.5 * step( 0.12, bz.x ) * step( 0.14, bz.y ) ); } if ( u.y < 1.0 ) col *= 0.72; }
  }
  float fondo = exp( - 0.42 * h.z ); fondo *= 0.55 + 0.45 * smoothstep( 0.0, 0.5, min( h.y, min( h.x, W - h.x ) ) );
  if ( clC < 1.5 ) {      // el género, a medio metro del cristal, sobre una tarima
    vec3 g = q0 + dC * 0.5 * iC.z; float an = 0.3 + 0.16 * fract( sC * 5.0 ), cx = floor( g.x / an ), id = azC( vec2( cx, sC * 57.0 ) ), fx = abs( g.x / an - cx - 0.5 ), alto = 0.62 + 0.2 + 0.62 * id;
    if ( g.x > 0.05 && g.x < W * 0.6 ) { if ( g.y < 0.62 ) { col = pared * 0.7; fondo = 0.55; } else if ( g.y < alto && fx < 0.2 + 0.22 * fract( id * 9.0 ) && id > 0.16 ) { col = colC( id * 0.77 + 0.1 ) * ( 0.75 + 0.4 * ( g.y - 0.62 ) ) * ( 1.0 - 0.7 * fx ); fondo = 0.85; lamp = 0.0; } }
  } else if ( clC < 2.5 ) { float l = mix( 0.6, 0.35 + 0.5 * smoothstep( 0.15, 0.45, fract( vCp.y / 0.055 ) ), clamp( 1.0 - 40.0 * fwidth( vCp.y ), 0.0, 1.0 ) ); if ( azC( vec2( floor( vCp.x / 1.1 ), sC * 31.0 ) ) < 0.65 ) { col = vec3( 0.72, 0.72, 0.68 ) * l; fondo = 0.7; lamp = 0.0; } }
  float luzC = step( 0.24, fract( sC * 23.0 ) ), noC = uCuarto.y * luzC;
  vec3 dentro = col * ( uCuarto.x * fondo * vec3( 1.0, 1.02, 1.06 ) + noC * ( clC > 2.5 ? 0.45 : 0.8 ) * vec3( 1.0, 0.8, 0.55 ) ) + lamp * vec3( 1.0, 0.86, 0.66 ) * ( 0.35 * uCuarto.x + 1.6 * noC ) * luzC;
  // reflejo: el cielo por encima de los tejados de enfrente; por debajo, las casas y la acera, más oscuras
  float ele = dC.y / max( length( dC.xz ), 1e-3 ), rumbo = atan( dC.x, dC.z ) * 5.0, teja = 0.5 + 0.22 * azC( vec2( floor( rumbo ), 3.0 ) ), frC = 0.16 + 0.84 * pow( 1.0 - clamp( dC.z, 0.0, 1.0 ), 5.0 );
  float cieloC = smoothstep( teja, teja + 0.04, ele ); frC *= mix( 0.42, 1.25, cieloC );
  diffuseColor.rgb = vec3( min( frC, 1.0 ) ); metalnessFactor = 1.0; roughnessFactor = 0.09; totalEmissiveRadiance = dentro * ( 1.0 - 0.8 * min( frC, 1.0 ) ) * vec3( 0.93, 1.0, 0.97 );
}`,
};

// ---------- un edificio ----------
// e: { pts (contorno en el plano, antihorario), calle: [2 | 1 | 0 por lado], plantas, estilo, tono, balcon, reja, teja, semilla }. nivel: 2 con huecos y balcones, 1 ventanas pintadas.
const DADO = [[0.62, 0.6, 0.56], [0.72, 0.5, 0.3], [0.36, 0.44, 0.52], [0.8, 0.76, 0.68]];      // zócalos pintados de las casas de pueblo
// Lo que la gente tiene en el balcón: macetas en la barandilla, una planta grande o ropa tendida. Sorteo aparte: la casa no cambia
function adorna(A, P, cj, g0, g1, yb, o, u, semilla) {
  const r = azar(semilla * 2654435761 >>> 0), f = r(), t = A.t, F = A.f; A.f = null; if (f > 0.62) return void (A.t = t, A.f = F);
  const verde = () => { const k = 0.7 + r() * 0.5; return lin([0.24 * k + 0.05, 0.42 * k + 0.05, 0.17 * k]); }, an = g1 - g0;
  if (f < 0.34) { A.t = lin([0.68, 0.36, 0.24]); cj(g0 + 0.12, g1 - 0.12, o - 0.02, o + 0.16, yb + 0.8, yb + 0.95, u); const flor = [[0.82, 0.12, 0.16], [0.9, 0.35, 0.55], [0.95, 0.9, 0.85], [0.88, 0.45, 0.1]][r() * 4 | 0];
    const roja = flor[0] < 0.94 && flor[1] < 0.5, n = Math.max(1, Math.round((an - 0.24) / 0.24)); for (let k = 0; k < n; k++) A.fl.push([P(g0 + 0.24 + (an - 0.48) * (n > 1 ? k / (n - 1) : 0.5), o + 0.07, yb + 0.86), 0.2 + r() * 0.07, 0.24 + r() * 0.12, roja || r() < 0.4 ? 1 : 0]); }
  else if (f < 0.46) { const a = r() < 0.5 ? g0 + 0.08 : g1 - 0.42; A.t = lin([0.62, 0.34, 0.24]); cj(a, a + 0.32, 0.3, 0.6, yb, yb + 0.32, u); for (let k = 0; k < 2; k++) A.fl.push([P(a + 0.16, 0.45, yb + 0.28 + k * 0.34), 0.3 - k * 0.06, 0.52, 0]); }
  else { let a = g0 + 0.1; while (a < g1 - 0.4) { const w = 0.3 + r() * 0.34, h = 0.42 + r() * 0.5, c = [[0.93, 0.93, 0.9], [0.3, 0.42, 0.62], [0.78, 0.3, 0.28], [0.9, 0.82, 0.62], [0.5, 0.62, 0.55], [0.2, 0.22, 0.28]][r() * 6 | 0]; A.t = lin(c); if (a + w < g1 - 0.05) cj(a, a + w, o + 0.05, o + 0.075, yb + 1.0 - h, yb + 1.04, u); a += w + 0.06 + r() * 0.1; } }
  A.t = t; A.f = F;
}
// lejos: la misma casa con la carpintería de los bajos sin cantos (se pone sola a partir de 40 m de la cámara)
function construye(e, nivel, Y0 = ALTO_ACERA, lejos = false) {
  const PB = e.casa ? 3.05 : 3.9, A = new Malla(), rng = azar(e.semilla), H = e.bajo ? 4.2 : PB + PISO * (e.plantas - 1), claro = lin([0.93, 0.91, 0.86]), blanco = [1, 1, 1], tinte = e.estilo === 'yeso' ? lin(e.tono) : blanco, tejado = e.teja && e.pts.length === 4 && !e.bajo;
  A.cr = []; A.fl = []; const pretil = tejado ? 0 : 1.05, U = {}; const uv = n => U[n] || (U[n] = uvDe(n));
  e.pts.forEach((p, i) => {
    const q = e.pts[(i + 1) % e.pts.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]), tx = (q[0] - p[0]) / L, ty = (q[1] - p[1]) / L, nx = ty, ny = -tx;
    const P = (t, o, y) => [p[0] + tx * t + nx * o, Y0 + y, -(p[1] + ty * t + ny * o)];
    const pl = (t0, t1, y0, y1, u, o = 0) => A.cuad(P(t0, o, y0), P(t1, o, y0), P(t1, o, y1), P(t0, o, y1), u);
    const cj = (t0, t1, o0, o1, y0, y1, u) => { A.cuad(P(t0, o1, y0), P(t1, o1, y0), P(t1, o1, y1), P(t0, o1, y1), u); A.cuad(P(t0, o1, y1), P(t1, o1, y1), P(t1, o0, y1), P(t0, o0, y1), u); A.cuad(P(t0, o0, y0), P(t1, o0, y0), P(t1, o1, y0), P(t0, o1, y0), u); A.cuad(P(t0, o0, y0), P(t0, o1, y0), P(t0, o1, y1), P(t0, o0, y1), u); A.cuad(P(t1, o1, y0), P(t1, o0, y0), P(t1, o0, y1), P(t1, o1, y1), u); };
    const tipo = e.calle[i];
    const baja = (t, o = 0) => { const z = uv('metal'); A.t = e.semilla & 2 ? [0.95, 0.88, 0.78] : [1.25, 1.25, 1.22]; cj(t, t + 0.1, o, o + 0.1, 0.15, H + (tejado ? -0.1 : 0.2), z); };      // bajante
    if (!tipo) {      // medianera: revoco viejo o ladrillo tosco, alguna ventana de patio y su bajante
      const T = e.real ? e.estilo : ['medianera', 'medLad', 'medRev'][e.semilla % 3], V = e.real ? uv(T) : U[T + 'V'] || uv(T + 'V'), base = uv(T); A.t = e.real ? tinte : e.estilo === 'yeso' && T !== 'medLad' ? tinte.map(v => 0.45 + v * 0.55) : blanco; const gr = nivel > 1 ? 1 : 2, K = Math.max(1, Math.round((H + pretil) / 3 / gr)), J = Math.max(1, Math.round(L / 4 / gr)), y1 = (H + pretil) / K, col = rng() * J | 0, vent = rng() < 0.8, otra = rng() < 0.4 ? (col + 2) % J : -1;
      for (let k = 0; k < K; k++) for (let j = 0; j < J; j++) { const v = vent && k && k < K - (tejado ? 0 : 1) && (j === col || (j === otra && (k + e.semilla) % 3)), u = v ? V : base, f = (j + k * 3 + e.semilla) % 2; A.f = k ? null : [0.62, 1]; pl(L * j / J, L * (j + 1) / J, y1 * k, y1 * (k + 1), f && !v ? [u[2], u[1], u[0], u[3]] : u); }
      A.f = null; if (nivel > 1) { baja(L * (0.12 + rng() * 0.2)); if (rng() < 0.5 && !e.casa) { A.t = [0.86, 0.86, 0.84]; const a = L * (0.55 + rng() * 0.3), y = PB + PISO * (rng() * Math.max(1, e.plantas - 2) | 0) + 0.7; cj(a, a + 0.85, 0.05, 0.36, y, y + 0.6, uv('aire')); } } return;
    }
    const nB = Math.max(1, Math.round(L / 3.3)), bw = L / nB, fino = tipo === 2 && nivel > 1;
    if (e.bajo) { A.t = claro; A.f = [0.7, 1]; for (let j = 0; j < nB; j++) pl(j * bw, (j + 1) * bw, 0, 4.9, uv(j % 3 ? 'yeso' : 'mod' + e.estilo + '0')); A.f = null; return; }
    // planta baja
    const tBajo = e.tonoPB ? lin(e.tonoPB) : tinte, MU = uv(e.estilo), liso = trozo(uv('liso'), 0, 0, 0.1, 0.5);
    // un hueco con su grueso de muro (jambas, dintel y alféizar), del piso que empieza en y y mide alto; clase: 'ventana' | 'balcon' | 'puerta'
    const hueco = (t0, y, alto, w, h, sy, celda, clase, sombra, M = MU) => {
      const a = (bw - w) / 2, b = a + w, k = t => t / bw, v = z => Math.min(1, z / alto), d = -0.2, y0 = y + sy, y1 = y0 + h, pie = y < 0.1 ? 0.66 : 1; A.t = y < 0.1 ? tBajo : tinte;
      A.f = [pie, sombra]; pl(t0, t0 + a, y, y + alto, trozo(M, 0, 0, k(a), 1)); pl(t0 + b, t0 + bw, y, y + alto, trozo(M, k(b), 0, 1, 1)); const luz = z => pie + (sombra - pie) * v(z); if (sy > 0.02) { A.f = [pie, luz(sy)]; pl(t0 + a, t0 + b, y, y0, trozo(M, k(a), 0, k(b), v(sy))); } A.f = [luz(sy + h), sombra]; pl(t0 + a, t0 + b, y1, y + alto, trozo(M, k(a), v(sy + h), k(b), 1));
      A.t = claro; A.f = [0.8, 0.62]; A.cuad(P(t0 + a, 0, y0), P(t0 + a, d, y0), P(t0 + a, d, y1), P(t0 + a, 0, y1), liso); A.cuad(P(t0 + b, d, y0), P(t0 + b, 0, y0), P(t0 + b, 0, y1), P(t0 + b, d, y1), liso); A.f = [0.55, 0.6]; A.cuad(P(t0 + a, d, y1), P(t0 + b, d, y1), P(t0 + b, 0, y1), P(t0 + a, 0, y1), liso);
      A.t = blanco; A.f = [1, 0.7]; pl(t0 + a, t0 + b, y0, y1, celda, d); A.f = null; A.t = claro; if (lejos) { if (clase === 'ventana') pl(t0 + a - 0.08, t0 + b + 0.08, y0 - 0.07, y0, liso, 0.07); } else if (clase === 'ventana') cj(t0 + a - 0.08, t0 + b + 0.08, d, 0.07, y0 - 0.07, y0, liso); else if (clase === 'puerta') cj(t0 + a - 0.05, t0 + b + 0.05, d, 0.12, 0, 0.1, liso);
      return [t0 + a, t0 + b, y0, y1];
    };
    const portal = nB > 1 ? (rng() * nB | 0) : e.casa ? 0 : -1; let toldo = 0;
    if (e.casa && fino) for (let j = 0; j < nB; j++) {      // casa de pueblo: puerta de madera, ventanas con reja y zócalo pintado
      const t0 = j * bw, puerta = j === portal, cochera = !puerta && nB > 2 && rng() < 0.22, q = puerta ? trozo(uv('portal' + (e.semilla & 1)), 0.24, 0.05, 0.76, 0.83) : cochera ? trozo(uv('cochera'), 0.07, 0.05, 0.93, 0.78) : uv('vent' + (rng() * 8 | 0));
      const [a, b, y0, y1] = puerta ? hueco(t0, 0, PB, 1.15, 2.25, 0, q, 'puerta', 0.9) : cochera ? hueco(t0, 0, PB, Math.min(2.5, bw - 0.5), 2.35, 0, q, 'nada', 0.9) : hueco(t0, 0, PB, 1.05, 1.35, 0.95, q, 'ventana', 0.9);
      if (!puerta && !cochera) { A.t = [0.5, 0.5, 0.5]; pl(a - 0.03, b + 0.03, y0 - 0.02, y1 + 0.04, uv('reja'), 0.05); }
      A.t = lin(DADO[e.dado || 0]); A.f = [0.6, 1]; const dado = (x0, x1) => { pl(x0, x1, 0, 0.82, liso, 0.025); A.cuad(P(x0, 0.025, 0.82), P(x1, 0.025, 0.82), P(x1, 0, 0.82), P(x0, 0, 0.82), liso); }; dado(t0, a - (puerta || cochera ? 0.02 : 0)); dado(b + (puerta || cochera ? 0.02 : 0), t0 + bw); if (!puerta && !cochera) dado(a, b); A.f = null;
    } else if (e.casa) { A.t = tinte; for (let j = 0; j < nB; j++) { A.f = [0.66, 1]; pl(j * bw, (j + 1) * bw, 0, PB, uv(j === portal ? 'portal' + (e.semilla & 1) : 'mod' + e.estilo + (rng() * 3 | 0))); } A.f = null; }
    else for (let j = 0; j < nB; j++) {
      const t = rng(), n = e.pb ? (tipo === 1 ? 'muroPB' : e.pb[j % e.pb.length]) : tipo === 1 ? (t < 0.5 ? 'muroPB' : t < 0.8 ? 'persiana' : 'cochera') : j === portal ? 'portal' + (e.semilla & 1) : t < 0.72 ? 'local' + (rng() * 10 | 0) : t < 0.84 ? 'persiana' : t < 0.94 ? 'oficina' : 'muroPB';
      A.t = blanco; A.f = [0.68, 1];
      if (!fino) pl(j * bw, (j + 1) * bw, 0, PB, uv(n));
      else if (n === 'muroPB') { const [a, b, y0, y1] = hueco(j * bw, 0, PB, Math.min(1.5, bw - 0.9), 1.5, 1.05, uv('vent' + ((e.semilla + j) & 7)), 'ventana', 0.9, uv(e.real ? 'yeso' : 'piedra')); A.t = [0.5, 0.5, 0.5]; pl(a - 0.03, b + 0.03, y0 - 0.02, y1 + 0.04, uv('reja'), 0.05); }
      else {
        const f = 0.28, a = j * bw + f, b = (j + 1) * bw - f, S = PB - 0.35, z = uv('piedra'), sem = 0.1 + 0.8 * ((e.semilla * 13 + j * 29) % 97) / 97;
        // piezas: cristal (con su cuarto detrás), listón de pie y listón tumbado (solo las caras que se ven)
        const vidrio = (t0, t1, y0, y1, o, clase) => { A.q = [[t0, y0], [t1, y0], [t1, y1], [t0, y1]].map(p => [p[0] - a, p[1], clase + sem, b - a]); pl(t0, t1, y0, y1, liso, o); A.q = null; };
        const pie = (t0, an, y0, y1, o0, o1) => { const t1 = t0 + an; pl(t0, t1, y0, y1, liso, o1); if (lejos) return; A.cuad(P(t0, o0, y0), P(t0, o1, y0), P(t0, o1, y1), P(t0, o0, y1), liso); A.cuad(P(t1, o1, y0), P(t1, o0, y0), P(t1, o0, y1), P(t1, o1, y1), liso); };
        const tumba = (t0, t1, y0, y1, o0, o1, arriba = true, abajo = true, u = liso) => { pl(t0, t1, y0, y1, u, o1); if (lejos) return; if (arriba) A.cuad(P(t0, o1, y1), P(t1, o1, y1), P(t1, o0, y1), P(t0, o0, y1), liso); if (abajo) A.cuad(P(t0, o0, y0), P(t1, o0, y0), P(t1, o1, y0), P(t0, o1, y0), liso); };
        const local = n.startsWith('local'), carp = lin(CARPINTERIA[(e.semilla + j * 5) % CARPINTERIA.length]);
        if (local) {
          const m = a + (b - a) * 0.63, D = -0.27; vidrio(a, b, 0.05, 2.86, D, 1); A.t = carp; A.f = [0.8, 0.8];
          pie(a, 0.07, 0, 2.8, D, D + 0.1); pie(b - 0.07, 0.07, 0, 2.8, D, D + 0.1); pie(m - 0.05, 0.1, 0, 2.8, D, D + 0.12); if (b - a > 2.2) pie((a + m) / 2 - 0.02, 0.05, 0.5, 2.8, D, D + 0.07); tumba(a, b, 2.76, 2.88, D, D + 0.13); tumba(a, m - 0.05, 0, 0.5, D, D + 0.17, true, false); tumba(m, b, 0, 0.12, D, D + 0.08, true, false);
          A.t = [0.8, 0.8, 0.78]; pl(m + 0.1, m + 0.135, 0.95, 1.4, liso, D + 0.09);
          const u = trozo(uv(n), 0.05, 0.735, 0.95, 0.895), o = 0.05; A.t = blanco; A.f = null; pl(a, b, 2.88, S - 0.03, u, o); A.t = [0.3, 0.3, 0.3]; if (!lejos) { A.cuad(P(a, -0.22, 2.88), P(b, -0.22, 2.88), P(b, o, 2.88), P(a, o, 2.88), liso); A.cuad(P(a, -0.05, 2.88), P(a, o, 2.88), P(a, o, S - 0.03), P(a, -0.05, S - 0.03), liso); A.cuad(P(b, o, 2.88), P(b, -0.05, 2.88), P(b, -0.05, S - 0.03), P(b, o, S - 0.03), liso); A.cuad(P(a, o, S - 0.03), P(b, o, S - 0.03), P(b, 0, S - 0.03), P(a, 0, S - 0.03), liso); }
        } else if (n === 'oficina') {
          const D = -0.24, k = Math.max(2, Math.round((b - a) / 1.1)); vidrio(a, b, 0.6, 2.9, D, 2); A.t = lin([0.86, 0.87, 0.86]); A.f = [0.85, 0.85]; for (let i = 0; i <= k; i++) pie(a + (b - a - 0.06) * i / k, 0.06, 0.6, 2.9, D, D + 0.09); tumba(a, b, 2.84, S, D, D + 0.1, false); A.t = claro; A.f = [0.6, 0.8]; tumba(a, b, 0, 0.62, D, D + 0.2, true, false, trozo(z, 0, 0, 1, 0.2));
        } else if (n.startsWith('portal')) {      // puerta de cristal y madera al fondo de un zaguán; detrás se ve el vestíbulo
          const w = Math.min(1.5, b - a - 0.3), q0 = (a + b - w) / 2, q1 = q0 + w, D = -0.55, F = -0.06, hp = 2.62, k = v => (v - a) / (b - a); A.t = blanco; A.f = [0.68, 0.95];
          pl(a, q0, 0, S, trozo(z, 0, 0, k(q0), 0.9), F); pl(q1, b, 0, S, trozo(z, k(q1), 0, 1, 0.9), F); pl(q0, q1, hp, S, trozo(z, k(q0), 0.66, k(q1), 0.9), F);
          A.t = claro; A.f = [0.62, 0.55]; A.cuad(P(q0, F, 0), P(q0, D, 0), P(q0, D, hp), P(q0, F, hp), liso); A.cuad(P(q1, D, 0), P(q1, F, 0), P(q1, F, hp), P(q1, D, hp), liso); A.f = [0.4, 0.4]; A.cuad(P(q0, D, hp), P(q1, D, hp), P(q1, F, hp), P(q0, F, hp), liso); A.f = [0.8, 0.8]; tumba(q0, q1, 0, 0.07, D, F + 0.03, true, false);
          vidrio(q0, q1, 0.07, hp, D, 3); A.t = lin(e.semilla & 1 ? [0.2, 0.24, 0.24] : [0.42, 0.27, 0.16]); A.f = [0.8, 0.8]; const o = D + 0.06; for (const v of [q0, q1 - 0.09, (q0 + q1) / 2 - 0.07]) pie(v, v > q0 && v < q1 - 0.1 ? 0.14 : 0.09, 0.07, hp, D, o); tumba(q0, q1, 0.07, 0.46, D, o, true, false); tumba(q0, q1, 2.08, 2.18, D, o); tumba(q0, q1, hp - 0.09, hp, D, o, false);
          A.t = [0.75, 0.62, 0.3]; pl((q0 + q1) / 2 + 0.09, (q0 + q1) / 2 + 0.13, 0.95, 1.3, liso, o + 0.03); A.t = [0.6, 0.6, 0.58]; if (b - q1 > 0.3) tumba(q1 + 0.1, q1 + 0.26, 1.3, 1.62, F, F + 0.03);
        } else { A.f = [0.66, 0.72]; pl(a, b, 0, S, trozo(uv(n), f / bw, 0, 1 - f / bw, 0.92), -0.22); }
        // pilastras de piedra a los lados, y el dintel
        A.t = claro; A.f = [0.62, 1]; pl(j * bw, a, 0, PB, trozo(z, 0, 0, 0.1, 1)); pl(b, (j + 1) * bw, 0, PB, trozo(z, 0.9, 0, 1, 1)); A.f = null; pl(a, b, S, PB, trozo(z, 0, 0.9, 1, 1)); const R = -0.27;
        A.f = [0.55, 0.7]; A.cuad(P(a, 0, 0), P(a, R, 0), P(a, R, S), P(a, 0, S), trozo(z, 0, 0, 0.1, 1)); A.cuad(P(b, R, 0), P(b, 0, 0), P(b, 0, S), P(b, R, S), trozo(z, 0, 0, 0.1, 1)); A.f = [0.5, 0.5]; A.cuad(P(a, R, S), P(b, R, S), P(b, 0, S), P(a, 0, S), liso);
        if (local && rng() < 0.55) { A.f = null; A.t = blanco; const u = uv(['toldoR', 'toldoV', 'toldoA'][(toldo += 1) && (e.semilla >> 3) % 3]), y1 = 2.86, y0 = 2.35, o = 1.25; A.cuad(P(j * bw + 0.35, o, y0), P((j + 1) * bw - 0.35, o, y0), P((j + 1) * bw - 0.35, 0.02, y1), P(j * bw + 0.35, 0.02, y1), trozo(u, 0, 0.2, 1, 1)); pl(j * bw + 0.35, (j + 1) * bw - 0.35, y0 - 0.22, y0, trozo(u, 0, 0, 1, 0.2), o); }
      }
      A.f = null;
    }
    // pisos
    const col = j => e.balcon === 1 ? j % 2 === 0 : e.balcon === 2 ? j > 0 && j < nB - 1 : e.balcon === 3 ? true : false;
    for (let f = 1; f < e.plantas; f++) {
      const y = PB + (f - 1) * PISO;
      for (let j = 0; j < nB; j++) {
        const t0 = j * bw; A.t = tinte;
        if (!fino) { pl(t0, t0 + bw, y, y + PISO, uv('mod' + e.estilo + (rng() * 3 | 0))); continue; }
        const B = col(j), arriba = B && f < e.plantas - 1, [a, b] = hueco(t0, y, PISO, B ? Math.min(1.7, bw - 0.9) : 1.25, B ? 2.25 : 1.35, B ? 0.08 : 0.95, uv((B ? 'balc' : 'vent') + (rng() * 8 | 0)), B ? 'balcon' : 'ventana', arriba ? 0.68 : f === e.plantas - 1 ? 0.82 : 1);
        if (B) {
          const z = liso;
          A.t = claro; const o = 0.85, g0 = a - 0.32, g1 = b + 0.32, r = uv(e.reja === 'reja' ? 'reja' : 'rejaB'), yb = y + 0.02; cj(g0, g1, 0, o, yb - 0.14, yb, z); A.t = blanco;
          pl(g0, g1, yb, yb + 1.02, r, o - 0.03); const rl = trozo(r, 0, 0, 0.36, 1); A.cuad(P(g0, 0, yb), P(g0, o - 0.03, yb), P(g0, o - 0.03, yb + 1.02), P(g0, 0, yb + 1.02), rl); A.cuad(P(g1, o - 0.03, yb), P(g1, 0, yb), P(g1, 0, yb + 1.02), P(g1, o - 0.03, yb + 1.02), rl);
          if (!lejos) adorna(A, P, cj, g0, g1, yb, o, z, e.semilla + i * 977 + f * 131 + j * 17);
        }
      }
    }
    if (fino && !e.esquina) baja(0.14);
    // cornisa, imposta y pretil
    A.t = claro; const z = uv('liso');
    if (tipo === 2) { if (!e.casa) cj(0, L, 0, 0.16, PB - 0.12, PB + 0.1, z); if (!tejado) cj(0, L, 0, 0.32, H - 0.14, H + 0.12, z); }
    if (!tejado) { A.t = tinte; const nP = Math.max(1, Math.round(L / 3.3)); for (let j = 0; j < nP; j++) pl(L * j / nP, L * (j + 1) / nP, H + (tipo === 2 ? 0.12 : 0), H + pretil, trozo(MU, 0, 0, 1, 0.33)); }
  });
  // cubierta
  const xs = e.pts.map(p => p[0]), ys = e.pts.map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), T = Y0 + H;
  if (tejado) {      // a dos aguas, con la cumbrera paralela a la fachada y alero
    const [p, q] = e.pts, L = Math.hypot(q[0] - p[0], q[1] - p[1]), s = e.pts[2], F = Math.hypot(s[0] - q[0], s[1] - q[1]), t = [(q[0] - p[0]) / L, (q[1] - p[1]) / L], n = [t[1], -t[0]], al = 0.55, hc = F * 0.17, kp = hc / (F / 2);
    const P = (a, o, y) => [p[0] + t[0] * a + n[0] * o, T + y, -(p[1] + t[1] * a + n[1] * o)], N = Math.max(1, Math.round(L / 3.3)), u = uv('teja'); A.t = [1, 1, 1].map(() => 0.8 + rng() * 0.3);
    for (let j = 0; j < N; j++) for (const [o0, o1] of [[al, -F / 2], [-F - al, -F / 2]]) for (let k = 0; k < 2; k++) {
      const oa = o0 + (o1 - o0) * k / 2, ob = o0 + (o1 - o0) * (k + 1) / 2, ya = hc - Math.abs(oa + F / 2) * kp, yb = hc - Math.abs(ob + F / 2) * kp, a0 = L * j / N, a1 = L * (j + 1) / N;
      if (o0 > 0) A.cuad(P(a0, oa, ya + 0.1), P(a1, oa, ya + 0.1), P(a1, ob, yb + 0.1), P(a0, ob, yb + 0.1), u); else A.cuad(P(a1, oa, ya + 0.1), P(a0, oa, ya + 0.1), P(a0, ob, yb + 0.1), P(a1, ob, yb + 0.1), u);
    }
    A.t = claro; A.cuad(P(0, al, -al * kp - 0.06), P(L, al, -al * kp - 0.06), P(L, al, -al * kp + 0.1), P(0, al, -al * kp + 0.1), uv('liso')); A.cuad(P(0, 0, -0.02), P(L, 0, -0.02), P(L, al, -al * kp - 0.06), P(0, al, -al * kp - 0.06), uv('liso'));
    const m = uv('medianera'); A.t = [0.8, 0.8, 0.8]; for (const a of [0, L]) { A.cuad(P(a, 0, -0.05), P(a, -F, -0.05), P(a, -F / 2, hc + 0.06), P(a, -F / 2, hc + 0.06), m); }      // hastiales
    const ch = 0.35 + rng() * 0.3; A.t = claro; const c = P(L * ch, -F * 0.62, 0); A.caja(c[0] - 0.35, T + hc * 0.4, c[2] - 0.35, c[0] + 0.35, T + hc + 0.9, c[2] + 0.35, uv('yeso'));
  } else {
    const u = uv(e.tapa || (e.bajo ? 'grava' : (e.semilla >> 5) % 5 < 2 ? 'rasilla' : 'grava')), yT = T + (e.bajo ? 0.4 : 0.05), inset = 0.22; A.t = blanco;
    if (e.pts.length === 4) { const [a, b, c, d] = e.pts, nx = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 4)), ny = Math.max(1, Math.round(Math.hypot(d[0] - a[0], d[1] - a[1]) / 4)), Q = (i, j) => { const s = i / nx, t = j / ny, f = z => (a[z] * (1 - s) + b[z] * s) * (1 - t) + (d[z] * (1 - s) + c[z] * s) * t; return [f(0), yT, -f(1)]; }; for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) A.cuad(Q(i, j), Q(i + 1, j), Q(i + 1, j + 1), Q(i, j + 1), u); }
    else if (e.real) for (const f of THREE.ShapeUtils.triangulateShape(e.pts.map(p => new THREE.Vector2(p[0], p[1])), [])) { const [a, b, c] = f.map(i => [e.pts[i][0], yT, -e.pts[i][1]]), giro = (b[0] - a[0]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[0] - a[0]) > 0; A.cuad(a, ...(giro ? [c, b, b] : [b, c, c]), u); }
    else for (let i = 1; i + 1 < e.pts.length; i++) { const [a, b, c] = [e.pts[0], e.pts[i], e.pts[i + 1]].map(p => [p[0], yT, -p[1]]); A.cuad(a, b, c, c, u); }
    // la cara de dentro del pretil y su albardilla
    if (!e.bajo) e.pts.forEach((p, i) => { const q = e.pts[(i + 1) % e.pts.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]), n = [(q[1] - p[1]) / L, -(q[0] - p[0]) / L], P = (r, o, y) => [r[0] - n[0] * o, T + y, -(r[1] - n[1] * o)]; A.t = [0.78, 0.76, 0.72]; A.cuad(P(q, inset, 0), P(p, inset, 0), P(p, inset, 1.05), P(q, inset, 1.05), uv('yeso')); A.t = [0.86, 0.85, 0.82]; A.cuad(P(p, -0.05, 1.07), P(q, -0.05, 1.07), P(q, inset, 1.07), P(p, inset, 1.07), uv('liso')); });
    if (!e.bajo) {      // casetón de la escalera, aparatos de aire, placas solares y antena
      const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, w = 1.7, k = uv('yeso'); A.t = tinte.map(v => v * 0.92); const ox = (rng() - 0.5) * Math.max(0, x1 - x0 - 7), oy = (rng() - 0.5) * Math.max(0, y1 - y0 - 7), cabe = (x, y, m) => !e.real || [[-m, -m], [m, -m], [m, m], [-m, m], [0, 0]].every(([i, j]) => { let d = false; for (let q = 0, z = e.pts.length - 1; q < e.pts.length; z = q++) { const a = e.pts[q], b = e.pts[z]; if ((a[1] > y + j) !== (b[1] > y + j) && x + i < (b[0] - a[0]) * (y + j - a[1]) / (b[1] - a[1]) + a[0]) d = !d; } return d; }); let X = cx + ox * 0.6, Y = cy + oy * 0.6, hay = cabe(X, Y, w + 0.3);
      // una planta en L o en U tiene el centro fuera del tejado: el casetón se lleva al sitio más cercano donde cabe entero, y si no cabe no se pone
      if (!hay) { let m = 1e9; const X0 = X, Y0 = Y; for (let i = 1; i < 14; i++) for (let j = 1; j < 14; j++) { const a = x0 + (x1 - x0) * i / 14, b = y0 + (y1 - y0) * j / 14, d = Math.hypot(a - X0, b - Y0); if (d < m && cabe(a, b, w + 0.3)) { m = d; X = a; Y = b; hay = true; } } }
      if (hay) A.caja(X - w, T, -Y - w, X + w, T + 2.7, -Y + w, k); A.t = claro; if (hay) A.caja(X - w - 0.15, T + 2.7, -Y - w - 0.15, X + w + 0.15, T + 2.86, -Y + w + 0.15, uv('grava'));
      for (let i = 0; i < (nivel > 1 ? 3 : 0); i++) { const a = cx + (rng() - 0.5) * (x1 - x0 - 3.5), b = cy + (rng() - 0.5) * (y1 - y0 - 3.5); if (Math.abs(a - X) < 2.4 && Math.abs(b - Y) < 2.4 || !cabe(a, b, 1.1)) continue; if (rng() < 0.6) { A.t = [0.8, 0.8, 0.78]; A.caja(a - 0.45, T, -b - 0.2, a + 0.45, T + 0.75, -b + 0.2, uv('aire')); } else { A.t = blanco; for (let j = 0; j < 2; j++) A.cuad([a - 1 + j * 1.1, T + 0.3, -b + 0.8], [a + j * 1.1, T + 0.3, -b + 0.8], [a + j * 1.1, T + 1.1, -b - 0.6], [a - 1 + j * 1.1, T + 1.1, -b - 0.6], uv('placaSolar')); } }
      if (nivel > 1 && hay) { A.t = [0.6, 0.62, 0.64]; const m = uv('metal'); A.caja(X + 0.6, T + 2.8, -Y, X + 0.65, T + 5.6, -Y + 0.05, m); for (let i = 0; i < 4; i++) A.caja(X + 0.1, T + 4.6 + i * 0.25, -Y, X + 1.15, T + 4.63 + i * 0.25, -Y + 0.03, m); }
    }
  }
  if (!lejos) e.flores = A.fl;
  return { geo: A.geo(), caja: [x0 - 0.9, 0, -y1 - 0.9, x1 + 0.9, T + (tejado ? 2.2 : 1.4), -y0 + 0.9] };
}

// ---------- mobiliario (en el origen, con la fachada hacia +z… el bordillo hacia −z) ----------
function piezas() {
  const u = [0, 0, 1, 1], G = {}, haz = (n, f) => { const A = new Malla(); f(A); G[n] = A; }, C = (...c) => lin(c), cil = (A, r0, r1, h, x, y, z, n = 8) => A.suma(new THREE.CylinderGeometry(r1, r0, h, n), new THREE.Matrix4().setPosition(x, y + h / 2, z), u);
  haz('farola', A => { A.t = C(0.13, 0.17, 0.16); cil(A, 0.16, 0.12, 0.5, 0, 0, 0); cil(A, 0.075, 0.05, 5.2, 0, 0.5, 0); A.suma(new THREE.CylinderGeometry(0.03, 0.035, 0.9, 6).rotateX(Math.PI / 2), new THREE.Matrix4().setPosition(0, 5.62, 0.45), u); cil(A, 0.34, 0.1, 0.22, 0, 5.5, 0.9, 12); });
  haz('alcorque', A => { A.t = C(0.62, 0.61, 0.58); for (const s of [-1, 1]) { A.caja(-0.62, -0.02, s * 0.56 - 0.06, 0.62, 0.03, s * 0.56 + 0.06, u); A.caja(s * 0.56 - 0.06, -0.02, -0.5, s * 0.56 + 0.06, 0.03, 0.5, u); } });
  haz('banco', A => { A.t = C(0.52, 0.34, 0.2); for (let i = 0; i < 4; i++) A.caja(-0.95, 0.42, -0.24 + i * 0.13, 0.95, 0.46, -0.14 + i * 0.13, u, true); for (let i = 0; i < 3; i++) A.caja(-0.95, 0.56 + i * 0.14, 0.27, 0.95, 0.66 + i * 0.14, 0.31, u); A.t = C(0.16, 0.17, 0.18); for (const x of [-0.75, 0.75]) { A.caja(x - 0.03, 0, -0.22, x + 0.03, 0.42, -0.16, u); A.caja(x - 0.03, 0, 0.24, x + 0.03, 0.95, 0.3, u); A.caja(x - 0.03, 0.36, -0.22, x + 0.03, 0.42, 0.3, u); } });
  haz('papelera', A => { A.t = C(0.2, 0.26, 0.24); cil(A, 0.2, 0.23, 0.62, 0, 0.22, 0, 10); cil(A, 0.04, 0.04, 1.05, 0, 0, 0.24, 6); A.t = C(0.07, 0.08, 0.08); cil(A, 0.2, 0.2, 0.02, 0, 0.83, 0, 10); });
  haz('bolardo', A => { A.t = C(0.16, 0.18, 0.19); cil(A, 0.06, 0.06, 0.82, 0, 0, 0, 8); cil(A, 0.075, 0.05, 0.08, 0, 0.82, 0, 8); A.t = C(0.85, 0.85, 0.83); cil(A, 0.064, 0.064, 0.07, 0, 0.66, 0, 8); });
  haz('jardinera', A => { A.t = C(0.66, 0.62, 0.56); A.caja(-0.5, 0, -0.28, 0.5, 0.48, 0.28, u); A.t = C(0.2, 0.34, 0.12); A.t = C(0.2, 0.14, 0.1); A.cuad([-0.46, 0.482, 0.24], [0.46, 0.482, 0.24], [0.46, 0.482, -0.24], [-0.46, 0.482, -0.24], u); });      // las matas, en montaCiudad
  haz('contenedor', A => { A.t = [1, 1, 1]; A.caja(-0.8, 0.15, -0.55, 0.8, 1.25, 0.55, u, true); A.t = [0.8, 0.8, 0.8]; A.cuad([-0.83, 1.25, -0.6], [-0.83, 1.25, 0.58], [-0.4, 1.62, 0.3], [-0.4, 1.62, -0.3], u); A.caja(-0.83, 1.25, -0.6, 0.83, 1.34, 0.6, u); A.caja(-0.6, 1.34, -0.42, 0.6, 1.55, 0.42, u); A.t = [0.08, 0.08, 0.08]; A.caja(-0.25, 1.0, -0.58, 0.25, 1.14, -0.54, u); for (const x of [-0.6, 0.6]) A.caja(x - 0.08, 0, -0.4, x + 0.08, 0.15, 0.4, u); });
  haz('terraza', A => {      // mesa, cuatro sillas y sombrilla
    A.t = C(0.2, 0.21, 0.22); cil(A, 0.2, 0.2, 0.04, 0, 0, 0, 10); cil(A, 0.03, 0.03, 2.5, 0, 0, 0, 6); A.t = C(0.8, 0.8, 0.78); cil(A, 0.4, 0.4, 0.03, 0, 0.72, 0, 14);
    A.t = C(0.62, 0.5, 0.34); for (let i = 0; i < 4; i++) { const m = new THREE.Matrix4().makeRotationY(i * Math.PI / 2 + 0.5), v = new THREE.Vector3(), b = new Malla(); b.t = A.t; b.caja(-0.2, 0.42, 0.55, 0.2, 0.46, 0.95, u, true); b.caja(-0.2, 0.46, 0.92, 0.2, 0.86, 0.95, u); for (const x of [-0.17, 0.17]) for (const z of [0.58, 0.92]) b.caja(x - 0.015, 0, z - 0.015, x + 0.015, 0.42, z + 0.015, u); A.suma(b.geo(), m, u); }
    A.t = [1, 1, 1]; A.suma(new THREE.ConeGeometry(1.45, 0.5, 8, 1, true), new THREE.Matrix4().setPosition(0, 2.45, 0), u);
  });
  haz('coche', A => {      // solo para las calles de detrás
    A.t = [1, 1, 1]; const L = 2.1, W = 0.88; A.caja(-L, 0.28, -W, L, 0.82, W, u); const t = 0.68; for (const s of [-1, 1]) { }
    const P = [[-1.7, 0.82], [-1.15, 1.42], [0.45, 1.42], [1.15, 0.82]]; A.cuad([P[1][0], P[1][1], t], [P[2][0], P[2][1], t], [P[2][0], P[2][1], -t], [P[1][0], P[1][1], -t], u); A.t = C(0.12, 0.15, 0.18);
    A.cuad([P[2][0], P[2][1], t], [P[3][0], P[3][1], W], [P[3][0], P[3][1], -W], [P[2][0], P[2][1], -t], u); A.cuad([P[0][0], P[0][1], W], [P[1][0], P[1][1], t], [P[1][0], P[1][1], -t], [P[0][0], P[0][1], -W], u);
    A.cuad([P[0][0], P[0][1], W], [P[3][0], P[3][1], W], [P[2][0], P[2][1], t], [P[1][0], P[1][1], t], u); A.cuad([P[3][0], P[3][1], -W], [P[0][0], P[0][1], -W], [P[1][0], P[1][1], -t], [P[2][0], P[2][1], -t], u);
    A.t = C(0.06, 0.06, 0.07); for (const x of [-1.3, 1.3]) for (const z of [-W + 0.08, W - 0.08]) A.suma(new THREE.CylinderGeometry(0.31, 0.31, 0.2, 6).rotateX(Math.PI / 2), new THREE.Matrix4().setPosition(x, 0.31, z), u);
  });
  return G;
}
const PINTURA = { verde: 0x2f6a3c, azul: 0x1f4f8f, amarillo: 0xd9a81c, gris: 0x565b5e, rojo: 0x9a322b, crudo: 0xe8dfca, blanco: 0xe6e6e4, plata: 0xa6abaf, negro: 0x1c1d20, granate: 0x5e1a20 };

// ---------- montaje ----------
export function montaCiudad(pl, c) {
  const { M, calidad } = c, alta = calidad === 'alta', baja = calidad === 'baja', grupo = new THREE.Group(), Z0 = pl.tramo ? 0.14 : pl.g && pl.g.plataforma ? 0.02 : ALTO_ACERA, W = (p, o) => o.en ? o.en(p) : gira(p, o.k); grupo.name = 'ciudad'; c.grupo.add(grupo);      // W: del marco de cada cosa (cuadrante o lado de la calle) al plano
  const texs = [], mats = [], geos = [], sinRayo = () => {};
  const mat = x => { const m = new THREE.MeshStandardMaterial({ roughness: 0.9, metalness: 0, ...x }); mats.push(m); return m; };
  const tex = (cv, srgb, repite) => { const t = new THREE.CanvasTexture(cv); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = c.anis; if (repite) t.wrapS = t.wrapT = THREE.RepeatWrapping; texs.push(t); return t; };
  // el rayo con el que app.js coloca la cámara no cuenta con la ciudad: lo que estorbe se hunde (ver mira)
  const pon = (geo, m, nombre, sombra, recibe = true) => { geos.push(geo); const o = new THREE.Mesh(geo, m); o.name = 'ciudad-' + nombre; o.castShadow = !!sombra; o.receiveShadow = recibe; o.raycast = sinRayo; grupo.add(o); return o; };

  // --- materiales ---
  // Se pintan una vez y se quedan para las demás escenas de ciudad; el lienzo se suelta en cuanto la tarjeta tiene su copia.
  const compartida = (cv, srgb, repite) => { const t = new THREE.CanvasTexture(cv); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = c.anis; if (repite) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.onUpdate = () => { t.onUpdate = null; cv.width = cv.height = 1; }; return t; };
  const { tA, tL, tR, tB, tBb, tF, tFl } = comun('ciudad' + alta + c.anis, () => { const at = pintaAtlas(alta ? 256 : 128), bal = pintaBaldosa(alta ? 1024 : 512), le = pintaLejana(alta ? 1024 : 512); return { tA: compartida(at.c, true), tL: compartida(at.l, true), tR: compartida(at.r), tB: compartida(bal.c, true, true), tBb: compartida(bal.b, false, true), tF: compartida(le.c, true, true), tFl: compartida(le.l, true, true) }; });
  const mFach = mat({ map: tA, emissiveMap: tL, emissive: 0xffffff, emissiveIntensity: 0, roughnessMap: tR, metalnessMap: tR, roughness: 1, metalness: 1, vertexColors: true, alphaTest: 0.45, side: THREE.DoubleSide });
  const uCuarto = { value: new THREE.Vector2(0.5, 0) };      // luz de dentro de los locales: la que entra de la calle y la suya de noche
  mFach.onBeforeCompile = sh => {
    sh.uniforms.uCuarto = uCuarto; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + CRISTAL.v0).replace('#include <project_vertex>', '#include <project_vertex>\n' + CRISTAL.v1);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + CRISTAL.f0).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + CRISTAL.f1);
  };
  mFach.customProgramCacheKey = () => 'ciudad-fachada'; if (alta) detalleFachada(mFach, c.anis);
  for (const t of [tB, tBb]) t.repeat.set(1 / 1.6, 1 / 1.6);
  const mAcera = mat({ map: tB, bumpMap: tBb, bumpScale: 1.2, roughness: 0.88 }), mCalle = mat({ color: 0x3a3b3d, roughness: 0.95 }), mMob = mat({ vertexColors: true, roughness: 0.55, metalness: 0.05, side: THREE.DoubleSide });
  const mLejos = mat({ map: tF, emissiveMap: tFl, emissive: 0xffffff, emissiveIntensity: 0, vertexColors: true });
  const uH = { value: 0 };
  mAcera.onBeforeCompile = sh => {      // manchas grandes para que no se note la repetición, y mojada cuando llueve
    sh.uniforms.tDetalle = c.tDetalle; sh.uniforms.uHumedo = uH;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vM;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvM = uv;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tDetalle;\nuniform float uHumedo;\nvarying vec2 vM;')
      .replace('#include <map_fragment>', '#include <map_fragment>\nfloat mG = texture2D( tDetalle, vM / 37.0 ).g + texture2D( tDetalle, vM.yx / 9.3 ).g - 1.0;\ndiffuseColor.rgb *= clamp( 1.0 + 0.7 * mG, 0.72, 1.2 ) * ( 1.0 - 0.32 * uHumedo );')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp( roughnessFactor - uHumedo * ( 0.5 + 0.5 * mG ), 0.12, 1.0 );');
  };
  mAcera.customProgramCacheKey = () => 'ciudad-acera';
  // césped de parterres y jardines (el de suelo.js si lo hay) y tierra cubierta de corteza
  const liso1 = comun('punto', () => { const t = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; });
  const cesped = M.cesped || mat({ color: 0x5c7a3a, map: liso1, roughness: 1 }), mTierra = mat({ color: 0x5a4433, map: liso1, roughness: 1 }), hojas = mat({ color: 0xffffff, map: liso1, vertexColors: true, roughness: 0.78, side: THREE.DoubleSide, alphaTest: 0.4 }); sombreaHojas(hojas);
  const sombraCopas = materialSombraCopas(); mats.push(sombraCopas); let vivo = true;

  // --- suelo: acera y manzana de la esquina en una pieza, calles de detrás y losas de las demás ---
  {
    const S = new Malla(false), U = new Malla(false), Z = pl.g && pl.g.plataforma ? 0.02 : ALTO_ACERA, B = new Malla(false);
    for (const q of pl.CUAD) {
      const borde = c.cadena(q.k, -(ARCEN + BORD), Math.max(q.P1, q.Q1) + 60), lim = [q.P1 + 2.5, q.Q1 + 2.5];
      // el borde de la calzada, recortado a la manzana, y las esquinas de fuera
      const loc = borde.map(p => gira(p, 4 - q.k)), pts = loc.map(p => [Math.min(p[0], lim[0]), Math.min(p[1], lim[1])]), h0 = pl.X ? pl.g.hay(q.k) : true, h1 = pl.X ? pl.g.hay((q.k + 1) % 4) : true;
      const con = [...(h1 ? [] : [[0, 0]]), ...pts, ...(h0 ? [] : [[0, 0]])].filter((p, i, l) => !i || Math.hypot(p[0] - l[i - 1][0], p[1] - l[i - 1][1]) > 1e-3);
      if (!h1) { con.length = 0; con.push(...pts.filter(p => p[0] >= -1e-6), [0, lim[1]]); } if (!h0) { con.length = 0; con.push([lim[0], 0], ...pts.filter(p => p[1] >= -1e-6)); }
      con.push(lim);
      const v = con.map(p => { const w = gira(p, q.k); return new THREE.Vector2(w[0], w[1]); }), caras = THREE.ShapeUtils.triangulateShape(v, []), o = S.p.length / 3;
      for (const p of v) { S.p.push(p.x, Z, -p.y); S.n.push(0, 1, 0); S.u.push(p.x, p.y); }
      for (const [a, b, d] of caras) { const s = (v[b].x - v[a].x) * (v[d].y - v[a].y) - (v[b].y - v[a].y) * (v[d].x - v[a].x); S.i.push(o + a, ...(s > 0 ? [o + b, o + d] : [o + d, o + b])); }
    }
    const llano = (A, k, [p0, q0, p1, q1], y) => { const w = [[p0, q0], [p1, q0], [p1, q1], [p0, q1]].map(p => gira(p, k)), o = A.p.length / 3; for (const p of w) { A.p.push(p[0], y, -p[1]); A.n.push(0, 1, 0); A.u.push(p[0], p[1]); } A.i.push(o, o + 1, o + 2, o, o + 2, o + 3); };
    const canto = (k, [p0, q0, p1, q1]) => { const w = [[p0, q0], [p1, q0], [p1, q1], [p0, q1]].map(p => gira(p, k)); w.forEach((p, i) => { const q = w[(i + 1) % 4], L = Math.hypot(q[0] - p[0], q[1] - p[1]); B.cuad([p[0], 0, -p[1]], [q[0], 0, -q[1]], [q[0], Z, -q[1]], [p[0], Z, -p[1]], [0, 0, L, 0.15]); }); };
    for (const q of pl.calles) { const [p0, q0, p1, q1] = q.a; llano(U, q.k, [q.hueco[0], q0, p1, q1], 0.03); llano(U, q.k, [p0, q.hueco[1], q.hueco[0], q1], 0.03); }
    if (!pl.tramo) for (const l of pl.losas) { llano(S, l.k, l.a, Z); canto(l.k, l.a); }
    for (const q of pl.CUAD) canto(q.k, [q.f1, q.f0, q.P1 + 2.5, q.Q1 + 2.5]);
    // acera de los brazos a lo largo de las calles que quedan entre manzanas
    for (const q of pl.calles) { const [p0, q0] = q.a, e = 4; llano(S, q.k, [q.hueco[0], q0 - e, q.a[2], q0 + 0.02], Z); if (p0 > 0) llano(S, q.k, [p0 - e, q.hueco[1], p0 + 0.02, q.a[3]], Z); }
    if (pl.tramo) {      // de la acera de suelo_tramo.js a las fachadas, y las manzanas de detrás a trozos de 40 m
      const pieza = (A, o, [p0, q0, p1, q1], y) => { const w = [[p0, q0], [p1, q0], [p1, q1], [p0, q1]].map(p => o.en(p)), i = A.p.length / 3; for (const p of w) { A.p.push(p[0], y, -p[1]); A.n.push(0, 1, 0); A.u.push(p[0], p[1]); } A.i.push(i, i + 1, i + 2, i, i + 2, i + 3); };
      for (const t of pl.tiras) { let a = null; const P = []; for (let p = -pl.radio - 150; p <= pl.radio + 150; p += Math.abs(p) < 72 ? 2 : 13) P.push(p); P.push(pl.radio + 150); for (const p of P) { if (a != null) { const w = [[a, t.fuera(a)], [p, t.fuera(p)], [p, t.F], [a, t.F]].map(q => t.en(q)), i = S.p.length / 3; for (const q of w) { S.p.push(q[0], Z0, -q[1]); S.n.push(0, 1, 0); S.u.push(q[0], q[1]); } S.i.push(i, i + 1, i + 2, i, i + 2, i + 3); } a = p; } }
      for (const l of pl.losas) { pieza(S, l, l.a, Z0); const [p0, , p1, q1] = l.a, w = [[p0, q1], [p1, q1]].map(p => l.en(p)); B.cuad([w[1][0], -0.4, -w[1][1]], [w[0][0], -0.4, -w[0][1]], [w[0][0], Z0, -w[0][1]], [w[1][0], Z0, -w[1][1]], [0, 0, 20, 0.5]); }
      for (const v of pl.vias) pieza(U, v, v.a, Z0 + 0.03);
    }
    const suelo = pon(S.geo(), mAcera, 'aceras'); suelo.frustumCulled = false; suelo.onBeforeRender = (r, e, cam) => anota(cam, e);
    pon(U.geo(), mCalle, 'calles'); pon(B.geo(), M.bordillo, 'cantos');
  }
  // patios de manzana: césped
  if (!baja) { const G = new Malla(false); for (const o1 of pl.patio) { const [p0, q0, p1, q1] = o1.a, w = [[p0, q0], [p1, q0], [p1, q1], [p0, q1]].map(p => W(p, o1)), o = G.p.length / 3; for (const p of w) { G.p.push(p[0], Z0 + 0.04, -p[1]); G.n.push(0, 1, 0); G.u.push(p[0], p[1]); } G.i.push(o, o + 1, o + 2, o, o + 2, o + 3); } pon(G.geo(), cesped, 'patios'); }

  // --- edificios cercanos: cada uno por separado dentro de la misma malla, para poder hundirlo ---
  const esReal = !!(pl.g && pl.g.lugar), ojo = [0, 0];      // la última cámara que ha pintado (también a ras de suelo y desde dentro de un vehículo)
  const adornos = new Map(); let bajaDetalle = null, deco = null; if (pl.g && pl.g.lugar) { const n = entornoDe(pl, { geos, THREE, nivel: baja ? 0 : alta ? 2 : 1, anis: c.anis }); if (n) { grupo.add(n); bajaDetalle = n.userData.baja; } const d = deco = decoradoDe(pl, { THREE, mat, tex, geos, Z0 }); if (d) grupo.add(d); } if (pl.g && pl.g.lugar) for (const e of pl.edif) { const a = adornosDe(e, { THREE, mat, tex, geos, PB, PISO, Z0 }); if (a) { adornos.set(e, a); grupo.add(a); } }
  if (deco) for (const o of deco.children.filter(o => o.userData.casa)) { const e = duenoDe(pl, o.position.x, -o.position.z); if (!e) continue; let a = adornos.get(e); if (!a) { a = new THREE.Group(); adornos.set(e, a); grupo.add(a); } a.add(o); }      // lo pegado a una fachada, con su edificio
  const tapa = [];      // lo que se puede hundir: { caja, alto, k (0 fuera, 1 hundido), meta, aplica(k) }
  const m4 = new THREE.Matrix4();
  const hazCasa = (e, n) => ({ e, ...construye(e, n, Z0), geoL: n > 1 ? construye(e, n, Z0, true).geo : null }), casas = pl.edif.map(e => hazCasa(e, alta && !e.fondo ? 2 : 1));
  // detrás de cada garaje, una casa baja con su tapia: el garaje de la escena (extras_calle.js) queda en el patio de delante
  for (const p of pl.patios) {
    const b0 = pl.media(p.q, p.sg) + ARCEN + p.fondo + 0.9, R = (a, b) => gira([a, p.sg * b], p.q), an = p.sg > 0 ? [[p.x0, b0], [p.x1, b0], [p.x1, b0 + 9], [p.x0, b0 + 9]] : [[p.x1, b0], [p.x0, b0], [p.x0, b0 + 9], [p.x1, b0 + 9]];
    const e = { pts: an.map(q => R(...q)), calle: [2, 0, 1, 0], plantas: 2, estilo: 'yeso', tono: [0.95, 0.9, 0.8], balcon: 0, reja: 'reja', teja: true, semilla: 77 }; casas.push(hazCasa(e, alta ? 2 : 1));
  }
  // sombra de contacto: donde la pared toca la acera, una franja oscura que se va en metro y medio
  const lzC = lienzo(4, 64); { const x = lzC.getContext('2d'), g = x.createLinearGradient(0, 64, 0, 0); g.addColorStop(0, 'rgba(18,14,10,0.62)'); g.addColorStop(0.18, 'rgba(18,14,10,0.36)'); g.addColorStop(0.5, 'rgba(18,14,10,0.12)'); g.addColorStop(1, 'rgba(18,14,10,0)'); x.fillStyle = g; x.fillRect(0, 0, 4, 64); }
  const mCont = new THREE.MeshBasicMaterial({ map: tex(lzC, true), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }); mats.push(mCont);
  const pies = casas.map(({ e }) => { const A = new Malla(false), y = Z0 + 0.012; e.pts.forEach((p, i) => { if (!e.calle[i]) return; const q = e.pts[(i + 1) % e.pts.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, n = [(q[1] - p[1]) / L * 1.5, -(q[0] - p[0]) / L * 1.5]; A.cuad([p[0] + n[0], y, -p[1] - n[1]], [q[0] + n[0], y, -q[1] - n[1]], [q[0], y, -q[1]], [p[0], y, -p[1]], [0, 1, 1, 0]); const d = [n[0] * -0.2, n[1] * -0.2]; A.cuad([p[0], y, -p[1]], [q[0], y, -q[1]], [q[0] + d[0], y, -q[1] - d[1]], [p[0] + d[0], y, -p[1] - d[1]], [0, 0.01, 1, 0]); }); /* y 30 cm hacia dentro: el suelo del hueco de los escaparates */ return A.p.length ? A.geo() : null; });
  const cont = new THREE.BatchedMesh(casas.length, Math.max(4, pies.reduce((n, g) => n + (g ? g.attributes.position.count : 0), 0)), Math.max(6, pies.reduce((n, g) => n + (g ? g.index.count : 0), 0)), mCont); cont.name = 'ciudad-contacto'; cont.raycast = sinRayo; cont.sortObjects = false; cont.renderOrder = 1; if (!baja) grupo.add(cont);
  // En marcha las sombras se rehacen en cada fotograma: de lo que está lejos de la cámara (LEJOS metros) la sombra la da un bloque liso, sin balcones ni molduras.
  const LEJOS = 28, distCam = (x, z) => Math.hypot(x - ojo[0], z - ojo[1]);
  const bloque = o => {
    const n = o.e.pts.length, cx = o.e.pts.reduce((a, p) => a + p[0], 0) / n, cy = o.e.pts.reduce((a, p) => a + p[1], 0) / n, P = [], I = [], y = o.caja[4] - (o.e.teja ? 1.1 : 0.15);
    for (const p of o.e.pts) { const d = Math.hypot(p[0] - cx, p[1] - cy) || 1, f = 1 - 0.15 / d, X = cx + (p[0] - cx) * f, W1 = -(cy + (p[1] - cy) * f); P.push(X, Z0, W1, X, y, W1); }
    for (let i = 0; i < n; i++) { const a = i * 2, b = (i + 1) % n * 2; I.push(a, b, b + 1, a, b + 1, a + 1); if (i > 1) I.push(1, a - 1, a + 1); }
    const g = new THREE.BufferGeometry(); for (const k in o.geo.attributes) { const t = o.geo.attributes[k]; g.setAttribute(k, new THREE.BufferAttribute(new t.array.constructor(n * 2 * t.itemSize), t.itemSize, t.normalized)); }
    g.attributes.position.array.set(P); g.setIndex(I); return g;
  };
  const sombraDeLejos = (m, lista) => {      // lista: [id, geometría de verdad, la de la sombra de lejos, x, z]
    const base = m.onBeforeShadow, cambia = v => { for (const l of lista) if (!v || distCam(l[3], l[4]) > (l[5] || (alta ? LEJOS : 18))) m.setGeometryIdAt(l[0], v ? l[2] : l[1]); };
    m.onBeforeShadow = function (...a) { cambia(true); base.apply(this, a); }; m.onAfterShadow = () => cambia(false);
  };
  let vt = 0, ix = 0; const bloques = casas.map(bloque), sombraEdif = []; for (const o of casas) for (const g of [o.geo, o.geoL]) if (g) { vt += g.attributes.position.count; ix += g.index.count; } for (const g of bloques) { vt += g.attributes.position.count; ix += g.index.count; }
  const conFoto = casas.map(o => o.e.foto ? construye({ ...o.e, balcon: 0, franjas: null }, alta ? 2 : 1, Z0).geo : null); for (const g of conFoto) if (g) { vt += g.attributes.position.count; ix += g.index.count; }      // para llevar delante una foto de la fachada: la misma casa sin balcones
  const edif = new THREE.BatchedMesh(casas.length, vt, ix, mFach); edif.name = 'ciudad-edificios'; edif.castShadow = edif.receiveShadow = true; edif.raycast = sinRayo; edif.sortObjects = false; grupo.add(edif);
  const lejanas = []; casas.forEach((o, i) => {
    const gi = edif.addGeometry(o.geo), id = edif.addInstance(gi); sombraEdif.push([id, gi, edif.addGeometry(bloques[i]), (o.caja[0] + o.caja[3]) / 2, (o.caja[2] + o.caja[5]) / 2]); bloques[i].dispose(); const alto = o.caja[4] + 0.3; edif.setMatrixAt(id, m4.identity()); o.geo.dispose(); if (o.geoL) { lejanas.push([id, gi, edif.addGeometry(o.geoL), (o.caja[0] + o.caja[3]) / 2, (o.caja[2] + o.caja[5]) / 2, Math.hypot(o.caja[3] - o.caja[0], o.caja[5] - o.caja[2]) / 2]); o.geoL.dispose(); } let pie = null; if (pies[i]) { pie = cont.addInstance(cont.addGeometry(pies[i])); cont.setMatrixAt(pie, m4.identity()); pies[i].dispose(); }
    tapa.push({ jardin: o.e, caja: o.caja, k: 0, meta: 0, aplica: k => { const ad = adornos.get(o.e); if (ad) { ad.position.y = -alto * k; ad.visible = k < 0.3 && !ad.userData.fuera; } if (o.e.bajaFlores) o.e.bajaFlores(o.e.sinFlores ? 1 : k); if (bajaDetalle) bajaDetalle(o.e, k * alto + 3 * k * k); edif.setMatrixAt(id, m4.makeTranslation(0, -alto * k, 0)); edif.setVisibleAt(id, k < 0.999); if (pie != null) cont.setVisibleAt(pie, k < 0.35); } });
  });
  sombraDeLejos(edif, sombraEdif);
  // fachadas.lisas(true): las casas marcadas con «foto» dejan de tener balcones (plaza_paris.js pone delante la fotografía); false: como estaban
  { const lis = []; conFoto.forEach((g, i) => { if (!g) return; const id = sombraEdif[i][0]; lis.push({ id, e: casas[i].e, foto: edif.addGeometry(g), suya: sombraEdif[i][1], s: sombraEdif[i], l: lejanas.find(q => q[0] === id), leja: 0 }); g.dispose(); }); for (const q of lis) if (q.l) q.leja = q.l[2];
    grupo.userData.fachadas = { tapa, lisas(si) { for (const q of lis) { const g = si ? q.foto : q.suya; q.s[1] = g; if (q.l) { q.l[1] = g; q.l[2] = si ? q.foto : q.leja; } edif.setGeometryIdAt(q.id, g); const ad = adornos.get(q.e); if (ad) ad.userData.fuera = si; q.e.sinFlores = si; if (q.e.bajaFlores) q.e.bajaFlores(si ? 1 : 0); } } }; }
  { const base = edif.onBeforeRender, sh = edif.onBeforeShadow; let enSombra = false; edif.onBeforeShadow = function (...a) { enSombra = true; sh.apply(this, a); enSombra = false; };
    edif.onBeforeRender = function (r, s, cam, ...a) { if (enSombra) return base.call(this, r, s, cam, ...a); if (esReal) anota(cam, s);      // en un lugar real las aceras de aquí van ocultas: la cuenta de las cámaras cuelga de los edificios
      const p = cam.matrixWorld.elements, k = cam.isPerspectiveCamera ? 1 / Math.max(0.3, Math.tan(cam.fov * Math.PI / 360) / 0.4663) : 1, van = lejanas.filter(l => Math.hypot(l[3] - p[12], l[4] - p[14], p[13]) - l[5] > 40 * k); for (const l of van) edif.setGeometryIdAt(l[0], l[2]); base.call(this, r, s, cam, ...a); for (const l of van) edif.setGeometryIdAt(l[0], l[1]); }; }
  // Debajo de cada edificio hay un jardín (bordillo, tierra, césped y matas): es lo que se ve en el solar cuando el edificio se quita de en medio.
  if (!baja) {
    const B = new Malla(false), T = new Malla(false), C = new Malla(false), Z = Z0;
    for (const t of tapa) {
      const e = t.jardin, n = e.pts.length, cx = e.pts.reduce((a, p) => a + p[0], 0) / n, cy = e.pts.reduce((a, p) => a + p[1], 0) / n, K = f => e.pts.map(p => [cx + (p[0] - cx) * f, cy + (p[1] - cy) * f]), a = K(0.86), b = K(0.835), c1 = K(0.6), rng = azar(e.semilla ^ 9), V = (p, y) => [p[0], Z + y, -p[1]];
      for (let i = 0; i < n; i++) { const j = (i + 1) % n, L = Math.hypot(a[j][0] - a[i][0], a[j][1] - a[i][1]), u = [0, 0.27, L, 0.47]; B.cuad(V(a[i], 0), V(a[j], 0), V(a[j], 0.14), V(a[i], 0.14), u); B.cuad(V(a[i], 0.14), V(a[j], 0.14), V(b[j], 0.14), V(b[i], 0.14), u); T.cuad(V(b[i], 0.09), V(b[j], 0.09), V(c1[j], 0.11), V(c1[i], 0.11), [0, 0, 1, 1]); }
      for (let i = 1; i + 1 < n; i++) { const o = C.p.length / 3; for (const p of [c1[0], c1[i], c1[i + 1]]) { C.p.push(...V(p, 0.115)); C.n.push(0, 1, 0); C.u.push(p[0], p[1]); } C.i.push(o, o + 1, o + 2); }
      // alrededor, seto recortado; por dentro, matas y flores
      e.matas = []; e.setos = []; const seto = K(0.79), flor = K(0.67);
      for (let i = 0; i < n; i++) { const p = seto[i], q = seto[(i + 1) % n], L = Math.hypot(q[0] - p[0], q[1] - p[1]), m = Math.max(1, Math.round(L / 2)), dx = (q[0] - p[0]) / L, dy = (q[1] - p[1]) / L; for (let j = 0; j < m; j++) { const d = (j + 0.5) * L / m; e.setos.push({ x: p[0] + dx * d, z: -(p[1] + dy * d), L: L / m, giro: Math.atan2(dy, dx) }); } }
      for (let i = 0; i < n; i++) { const p = flor[i], q = flor[(i + 1) % n], L = Math.hypot(q[0] - p[0], q[1] - p[1]); for (let d = rng(); d < L; d += 1.15) { const f = rng(), k = d / L; e.matas.push({ x: p[0] + (q[0] - p[0]) * k, z: -(p[1] + (q[1] - p[1]) * k), s: 0.42 + rng() * 0.2, h: 0.36 + rng() * 0.22, giro: rng() * TAU, flor: f < 0.42, c: [0.62 + f * 0.2, 0.86 + f * 0.12, 0.44] }); } }
    }
    pon(B.geo(), M.bordillo, 'jardin-borde'); pon(T.geo(), mTierra, 'jardin-tierra'); pon(C.geo(), cesped, 'jardin-cesped');
  }
  // --- manzanas lejanas: cajas con la fachada repetida ---
  {
    // en seis gajos alrededor del centro: los que quedan fuera de la vista no se dibujan
    const gajos = [0, 1, 2, 3, 4, 5].map(() => [new Malla(), new Malla()]), V = (p, k, y) => { const w = W(p, k); return [w[0], y, -w[1]]; };
    for (const k of pl.lejos) {
      const { r: [p0, q0, p1, q1], n, tono, lad, teja, eje, u } = k, wc = W([(p0 + p1) / 2, (q0 + q1) / 2], k), [F, T] = gajos[Math.floor((Math.atan2(wc[1], wc[0]) / TAU + 1) * 6) % 6];
      const H = PB + PISO * (n - 1) + ALTO_ACERA, P = [[p0, q0], [p1, q0], [p1, q1], [p0, q1]]; F.t = lad ? lin([0.74, 0.5, 0.4]) : lin(tono);
      P.forEach((a, i) => { const b = P[(i + 1) % 4], L = Math.hypot(b[0] - a[0], b[1] - a[1]), nb = Math.max(1, Math.round(L / 3.3)); F.cuad(V(a, k, 0), V(b, k, 0), V(b, k, H + (pl.pueblo ? 0.05 : 0.9)), V(a, k, H + (pl.pueblo ? 0.05 : 0.9)), [u / 4, 0, (u + nb) / 4, (n + (pl.pueblo ? 0.25 : 0.55)) / 4]); });
      if (teja) { const uv = uvDe('teja'), a = 0.4, h = 2.1, W = (a0, b0, y) => V([a0, b0], k, H + (pl.pueblo ? 0.05 : 0.9) + y); T.t = [0.9, 0.9, 0.9];
        if (eje) { const m = (q0 + q1) / 2; T.cuad(W(p0, q0 - a, -0.15), W(p1, q0 - a, -0.15), W(p1, m, h), W(p0, m, h), uv); T.cuad(W(p1, q1 + a, -0.15), W(p0, q1 + a, -0.15), W(p0, m, h), W(p1, m, h), uv); T.t = [0.7, 0.66, 0.6]; for (const p of [p0, p1]) T.cuad(W(p, q0, 0), W(p, q1, 0), W(p, m, h), W(p, m, h), uvDe('medianera')); }
        else { const m = (p0 + p1) / 2; T.cuad(W(p0 - a, q1, -0.15), W(p0 - a, q0, -0.15), W(m, q0, h), W(m, q1, h), uv); T.cuad(W(p1 + a, q0, -0.15), W(p1 + a, q1, -0.15), W(m, q1, h), W(m, q0, h), uv); T.t = [0.7, 0.66, 0.6]; for (const q of [q0, q1]) T.cuad(W(p0, q, 0), W(p1, q, 0), W(m, q, h), W(m, q, h), uvDe('medianera')); }
      } else { T.t = [0.95, 0.94, 0.92]; T.cuad(V(P[0], k, H + 0.1), V(P[1], k, H + 0.1), V(P[2], k, H + 0.1), V(P[3], k, H + 0.1), uvDe(u % 2 ? 'grava' : 'rasilla')); const cx = (p0 + p1) / 2, cy = (q0 + q1) / 2, w = W([cx, cy], k); T.t = [0.8, 0.77, 0.7]; T.caja(w[0] - 1.6, H, -w[1] - 1.6, w[0] + 1.6, H + 2.8, -w[1] + 1.6, uvDe('yeso')); }
    }
    mLejos.side = THREE.DoubleSide; for (const [F, T] of gajos) { if (F.i.length) pon(F.geo(), mLejos, 'lejos'); if (T.i.length) pon(T.geo(), mFach, 'lejos-cubiertas'); }
  }

  // --- mobiliario ---
  const detalle = [];      // lo que se quita en calidad baja
  {
    const G = piezas(), usa = pl.mob, ids = {}; let v = 0, i = 0; for (const k in G) { v += G[k].p.length / 3; i += G[k].i.length; }
    const mob = new THREE.BatchedMesh(usa.length, v + 3, i + 3, mMob), sombraMob = []; mob.name = 'ciudad-mobiliario'; mob.castShadow = mob.receiveShadow = true; mob.raycast = sinRayo; mob.sortObjects = false; grupo.add(mob); detalle.push(mob);
    for (const k in G) { const g = G[k].geo(); ids[k] = mob.addGeometry(g); if (ids.nada == null) { const z = new THREE.BufferGeometry(); for (const a in g.attributes) { const t = g.attributes[a]; z.setAttribute(a, new THREE.BufferAttribute(new t.array.constructor(3 * t.itemSize), t.itemSize, t.normalized)); } z.setIndex([0, 1, 2]); ids.nada = mob.addGeometry(z); } g.dispose(); }
    const q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), col = new THREE.Color(), uno = new THREE.Vector3(1, 1, 1);
    const postes = [], ALTO = { terraza: 2.6, contenedor: 1.6, banco: 1, papelera: 1 };
    for (const o of usa) { const id = mob.addInstance(ids[o.t]); sombraMob.push([id, ids[o.t], ids.nada, o.x, -o.y, o.t === 'farola' ? (alta ? 60 : 40) : o.t === 'coche' ? 40 : 0]); if (o.t === 'farola') postes.push([o, id]);
      else if (o.t in ALTO) tapa.push({ arbol: true, fino: true, mueble: true, caja: [o.x - 0.8, 0, -o.y - 0.8, o.x + 0.8, ALTO[o.t], -o.y + 0.8], k: 0, meta: 0, aplica: k => mob.setVisibleAt(id, k < 0.5) }); mob.setMatrixAt(id, new THREE.Matrix4().compose(new THREE.Vector3(o.x, o.alto ?? (o.bajo ? 0.03 : Z0), -o.y), q.setFromAxisAngle(Y, o.giro + (o.t === 'coche' ? 0 : Math.PI)), uno)); mob.setColorAt(id, col.set(o.c ? PINTURA[o.c] : 0xffffff)); }
    sombraDeLejos(mob, sombraMob);
    { const base = mob.onBeforeRender, sh = mob.onBeforeShadow, lejos = v => { for (const l of sombraMob) if (!l[5] && (!v || distCam(l[3], l[4]) > (alta ? 85 : 45))) mob.setGeometryIdAt(l[0], v ? l[2] : l[1]); }; let enSombra = false;
      mob.onBeforeShadow = function (...a) { enSombra = true; sh.apply(this, a); enSombra = false; };
      mob.onBeforeRender = function (...a) { if (!enSombra) lejos(true); base.apply(this, a); if (!enSombra) lejos(false); }; }
    // la luz de las farolas de la acera: el globo se enciende y en el suelo cae una mancha (sin foco de verdad, que costaría mucho)
    if (postes.length) {
      const n = postes.length, lz = lienzo(128, 128), x = lz.getContext('2d'), g = x.createRadialGradient(64, 64, 2, 64, 64, 64); g.addColorStop(0, 'rgba(255,214,150,0.85)'); g.addColorStop(0.35, 'rgba(255,205,140,0.4)'); g.addColorStop(1, 'rgba(255,200,130,0)'); x.fillStyle = '#000'; x.fillRect(0, 0, 128, 128); x.fillStyle = g; x.fillRect(0, 0, 128, 128);
      const mL = new THREE.MeshBasicMaterial({ map: tex(lz, true), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, color: 0x8a7048, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 }); mats.push(mL);
      mL.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <fog_fragment>', THREE.ShaderChunk.fog_fragment.replace('fogColor', 'vec3( 0.0 )')); }; mL.customProgramCacheKey = () => 'ciudad-charco';      // suma luz: con la niebla se apaga, no se vuelve del color de la niebla
      const g1 = new THREE.SphereGeometry(0.17, 7, 4), g2 = new THREE.PlaneGeometry(15, 15).rotateX(-Math.PI / 2), luz = new THREE.InstancedMesh(g1, M.lente, n), mancha = new THREE.InstancedMesh(g2, mL, n); geos.push(g1, g2);
      luz.name = 'ciudad-farolas-luz'; mancha.name = 'ciudad-charcos-luz'; mancha.renderOrder = 1; mancha.visible = false; for (const o of [luz, mancha]) { o.raycast = sinRayo; o.frustumCulled = false; grupo.add(o); } detalle.push(luz); grupo.userData.charcos = mancha;
      postes.forEach(([o, id], i) => {
        const X = o.x + Math.sin(o.giro + Math.PI) * 0.9, Z = -o.y + Math.cos(o.giro + Math.PI) * 0.9; const v = o.off ? 1e-4 : 1; mancha.setMatrixAt(i, m4.makeScale(v, v, v).setPosition(X, 0.17, Z)); luz.setMatrixAt(i, m4.makeScale(1.4 * v, 0.6 * v, 1.4 * v).setPosition(X, Z0 + 5.46, Z));
        tapa.push({ arbol: true, fino: true, caja: [o.x - 0.3, 0, -o.y - 0.3, o.x + 0.3, 5.8, -o.y + 0.3], k: 0, meta: 0, aplica: k => { mob.setVisibleAt(id, k < 0.5); const e = k < 0.5 && !o.off ? 1 : 1e-4; luz.setMatrixAt(i, m4.makeScale(1.4 * e, 0.6 * e, 1.4 * e).setPosition(X, Z0 + 5.46, Z)); luz.instanceMatrix.needsUpdate = true; } });
      });
    }
  }
  // --- parterres: bordillo, tierra, seto bajo y flores ---
  const matas = [], setos = [];
  for (const o of pl.mob) if (o.t === 'jardinera') for (const d of [-0.26, 0.24]) matas.push({ x: o.x + Math.cos(o.giro) * d, z: -(o.y + Math.sin(o.giro) * d), y: 0.4, s: 0.3, h: 0.34, giro: d * 9 + o.x, flor: (Math.round(o.x + o.y) + (d > 0 ? 1 : 0)) % 2 === 0, c: [0.7, 0.94, 0.5] });
  {
    const B = new Malla(false), T = new Malla(false), C = new Malla(false), rng = azar(pl.semilla ^ 77), w = 0.14, al = 0.16;
    for (const p of pl.parterres) {
      const cen = p.cen || gira([(p.a0 + p.a1) / 2, p.sg * p.b], p.q), giro = p.giro ?? p.q * Math.PI / 2, L = p.largo || p.a1 - p.a0, c0 = Math.cos(giro), s0 = Math.sin(giro), y = Z0;
      const P = (a, b, h) => [cen[0] + a * c0 - b * s0, y + h, -(cen[1] + a * s0 + b * c0)], cj = (a0, a1, b0, b1) => { const t = [0, 0.27, a1 - a0, 0.47]; B.cuad(P(a0, b0, 0), P(a1, b0, 0), P(a1, b0, al), P(a0, b0, al), t); B.cuad(P(a1, b1, 0), P(a0, b1, 0), P(a0, b1, al), P(a1, b1, al), t); B.cuad(P(a0, b0, al), P(a1, b0, al), P(a1, b1, al), P(a0, b1, al), t); B.cuad(P(a0, b1, 0), P(a0, b0, 0), P(a0, b0, al), P(a0, b1, al), t); B.cuad(P(a1, b0, 0), P(a1, b1, 0), P(a1, b1, al), P(a1, b0, al), t); };
      const a = L / 2, b = p.an / 2; if (L < 1.5) continue;
      cj(-a, a, -b, -b + w); cj(-a, a, b - w, b); cj(-a, -a + w, -b + w, b - w); cj(a - w, a, -b + w, b - w); T.cuad(P(-a + w, -b + w, al - 0.05), P(a - w, -b + w, al - 0.05), P(a - w, b - w, al - 0.05), P(-a + w, b - w, al - 0.05), [0, 0, L, p.an]);
      // tres clases: seto recortado de lado a lado, césped con flores en las puntas, o matas sobre corteza
      const clase = p.cen && !pl.tramo ? 1 : rng() * 3 | 0, mata = (t, u, s, flor) => { const z = P(t, u, 0), f = rng(); matas.push({ x: z[0], z: z[2], y: al - 0.06, s: s * (0.9 + rng() * 0.25), h: s * (0.8 + rng() * 0.3), giro: rng() * TAU, flor, c: [0.6 + f * 0.22, 0.84 + f * 0.14, 0.42 + f * 0.08] }); };
      if (clase === 0) { const m = Math.max(1, Math.round((L - 0.5) / 2)), lm = (L - 0.5) / m; for (let j = 0; j < m; j++) { const z = P(-a + 0.25 + (j + 0.5) * lm, 0, 0); setos.push({ x: z[0], z: z[2], y: al - 0.06, L: lm, an: Math.min(1.3, (p.an - 0.42) / 0.5), giro }); } }
      else if (clase === 1) {
        const o = C.p.length / 3, h = al - 0.02; for (const [u, v] of [[-a + w, -b + w], [a - w, -b + w], [a - w, b - w], [-a + w, b - w]]) { const z = P(u, v, h); C.p.push(...z); C.n.push(0, 1, 0); C.u.push(z[0], -z[2]); } C.i.push(o, o + 1, o + 2, o, o + 2, o + 3);
        for (const sg of [-1, 1]) for (let j = 0; j < 3; j++) mata(sg * (a - 0.5 - j * 0.42), (j % 2 - 0.5) * (b - 0.4) * 0.9, 0.3, j !== 1); if (L > 7) for (let t = -1.5; t < 1.6; t += 0.75) mata(t, 0, 0.32, true);
      } else for (let t = -a + 0.5; t < a - 0.3; t += 0.5) mata(t + (rng() - 0.5) * 0.12, (rng() - 0.5) * (b - 0.3), 0.36 + rng() * 0.12, rng() < 0.3);
    }
    if (pl.parterres.length) { detalle.push(pon(B.geo(), M.bordillo, 'parterres', alta)); detalle.push(pon(T.geo(), mTierra, 'tierra')); if (C.i.length) detalle.push(pon(C.geo(), cesped, 'parterres-cesped')); }
  }

  // alcorques: tierra con corteza, algo levantada en medio y oscura contra el bordillo; en algunos ha salido hierba
  const mAlc = mat({ color: 0x5a4433, map: liso1, vertexColors: true, roughness: 1 }), llanas = [];
  if (!baja) {
    const al = pl.mob.filter(o => o.t === 'alcorque'), A = new Malla(), F = (x, z, o) => [x, o, z], v = (p, c, u) => { A.p.push(...p); A.n.push(p[0] * 0.3, 1, p[2] * 0.3); A.u.push(p[0] + 0.5, p[2] + 0.5); A.c.push(c, c, c); };
    for (const [r, y, c] of [[0.5, 0.006, 0.3], [0.41, 0.022, 0.85], [0.16, 0.06, 1.05]]) for (const [a, b] of [[-1, 1], [1, 1], [1, -1], [-1, -1]]) v(F(a * r, b * r, y), c);
    for (const k of [0, 4]) for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; A.i.push(k + i, k + j, k + 4 + j, k + i, k + 4 + j, k + 4 + i); } A.i.push(8, 9, 10, 8, 10, 11);
    const pq = (o, n) => m4.compose(new THREE.Vector3(o.x, Z0, -o.y), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), o.giro + n * Math.PI / 2), new THREE.Vector3(1, 1, 1));
    if (al.length) { const g = A.geo(), im = new THREE.InstancedMesh(g, mAlc, al.length); geos.push(g); im.name = 'ciudad-alcorques'; al.forEach((o, i) => im.setMatrixAt(i, pq(o, i % 4))); llanas.push(im); al.forEach((o, i) => { if (i % 3 === 1) matas.push({ x: o.x + 0.26, z: -o.y + 0.24, y: 0.02, s: 0.2, h: 0.17, giro: i, flor: false, c: [0.6, 0.8, 0.36] }); }); }
    // tapas de registro de hierro fundido, a ras de la acera y donde no pisan nada
    const libre = (x, y) => pl.mob.every(o => Math.hypot(o.x - x, o.y - y) > 1.3) && pl.parterres.every(p => { const cen = p.cen || gira([(p.a0 + p.a1) / 2, p.sg * p.b], p.q); return Math.hypot(cen[0] - x, cen[1] - y) > (p.largo || p.a1 - p.a0) / 2 + 0.9; }), T = [];
    al.forEach((o, i) => { if (i % 2) return; for (const d of [2.3, -2.3, 3.4]) { const x = o.x + Math.cos(o.giro) * d, y = o.y + Math.sin(o.giro) * d; if (libre(x, y)) { T.push({ x, y, giro: o.giro }); break; } } });
    if (T.length) {
      const [tT, tTb] = comun('tapas', () => { const { c: a, b } = pintaTapa(256); return [compartida(a, true), compartida(b)]; }), g = new THREE.PlaneGeometry(0.62, 0.62).rotateX(-Math.PI / 2).translate(0, 0.004, 0); geos.push(g);
      const im = new THREE.InstancedMesh(g, mat({ map: tT, bumpMap: tTb, bumpScale: 2.5, roughness: 0.5, metalness: 0.55, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6 }), T.length); im.name = 'ciudad-registros'; T.forEach((o, i) => im.setMatrixAt(i, pq(o, 0))); llanas.push(im);
    }
    for (const im of llanas) { im.raycast = sinRayo; im.receiveShadow = true; im.frustumCulled = false; grupo.add(im); detalle.push(im); }
  }

  let jardines = null, crecido = false;
  // --- árboles, setos y matas: se enseñan cuando llega el atlas de hojas ---
  {
    const q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), col = new THREE.Color(), rng = azar(pl.semilla ^ 5), P = new THREE.Vector3(), S = new THREE.Vector3(), gr = new THREE.Group(); gr.name = 'ciudad-arboles'; gr.visible = false; grupo.add(gr);
    const inst = (geo, m, n, nom) => { const o = new THREE.InstancedMesh(geo, m, n); o.name = 'ciudad-' + nom; o.raycast = sinRayo; o.receiveShadow = true; o.castShadow = false; gr.add(o); return o; };
    {      // árboles: de cerca, enteros; a media distancia y de lejos, con menos hojas (plantas.js)
      const lista = pl.arboles.filter(a => !a.lejos || !baja), B = lista.map(a => {
        const f = 0.8 + rng() * 0.36, v = rng() - 0.5; a.g = a.giro ?? rng() * TAU; a.h = (a.al || a.s) * (0.92 + rng() * 0.16); a.q = rng() * 0.08 - 0.04;      // tono: unos más amarillos y otros más azulados
        return { m: new THREE.Matrix4(), c: [(0.7 + v * 0.3) * f, (0.86 + v * 0.06) * f, (0.42 - v * 0.12) * f], sombra: !a.lejos };
      });
      const M1 = (a, k, m) => m.compose(P.set(a.x, Z0, -a.y), q.setFromEuler(new THREE.Euler(a.q, a.g, a.q * 0.7)), S.set(a.s, a.h, a.s).multiplyScalar(Math.max(1e-4, 1 - k)));
      lista.forEach((a, i) => M1(a, 0, B[i].m));
      if (lista.length) {
        const bq = bosque('redondo', B, { corteza: M.corteza, hojas, sombraCopas }, { nombre: 'ciudad' }); gr.add(bq.grupo);
        lista.forEach((a, i) => { const r = 3.1 * a.s; tapa.push({ arbol: true, fijo: a.fijo, caja: [a.x - r, 2.4 * a.s, -a.y - r, a.x + r, 8.2 * (a.al || a.s), -a.y + r], k: 0, meta: 0, aplica: k => bq.pon(i, M1(a, k, m4)) }); });
      }
    }
    if (!alta) for (let i = matas.length - 1; i >= 0; i--) if (i % 2) matas.splice(i, 1); else matas[i].s *= 1.35;
    const g1 = (n, f) => comun('mata|' + n, f), gV = [g1('v0', () => geoMata(azar(3), true)), g1('v1', () => geoMata(azar(4), false))], gR = [g1('r0', () => geoMata(azar(5), true, 'roja')), g1('r1', () => geoMata(azar(6), false, 'roja'))], gA = [g1('a0', () => geoMata(azar(7), true, 'amarilla')), g1('a1', () => geoMata(azar(8), false, 'amarilla'))], gS = [g1('s0', () => geoSeto(azar(9), 2, 0.5, 0.6, 60)), g1('s1', () => geoSeto(azar(10), 2, 0.5, 0.6, 14))];
    const mMata = (a, y) => m4.compose(P.set(a.x, Z0 + (a.y ?? y), a.z), q.setFromAxisAngle(Y, a.giro), S.set(a.s, a.h, a.s)), mSeto = (a, i, y) => m4.compose(P.set(a.x, Z0 + (a.y ?? y), a.z), q.setFromAxisAngle(Y, a.giro + (i % 2 ? Math.PI : 0)), S.set(a.L / 2, a.al || 1, a.an || 1)), cSeto = i => { const t = 0.94 + (i * 7 % 5) * 0.03; return [0.7 * t, 0.92 * t, 0.46 * t]; };
    for (const [l, g, n] of [[matas.filter(a => !a.flor), gV, 'matas'], [matas.filter((a, i) => a.flor && i % 3), gR, 'flores-rojas'], [matas.filter((a, i) => a.flor && !(i % 3)), gA, 'flores-amarillas']]) if (l.length) gr.add(siembra({ nombre: 'ciudad-' + n, hasta: [15, 1e9], media: 0.5, lista: l.map(a => ({ m: mMata(a, 0.08).clone(), c: a.c })), piezas: [{ nombre: 'ciudad-' + n, mat: hojas, geos: g }] }).grupo);
    if (setos.length) gr.add(siembra({ nombre: 'ciudad-setos', hasta: [18, 1e9], lista: setos.map((a, i) => ({ m: mSeto(a, i, 0.08).clone(), c: cSeto(i) })), piezas: [{ nombre: 'ciudad-setos', mat: hojas, geos: gS }] }).grupo);
    if (!baja) for (const [tipo, geos2] of [[0, gV], [1, gR]]) {      // macetas de los balcones: bajan con su edificio
      const l = [], de = []; for (const { e } of casas) for (const f of e.flores || []) if (f[3] === tipo) { const t = 0.85 + rng() * 0.3; l.push({ m: new THREE.Matrix4().compose(P.set(...f[0]), q.setFromAxisAngle(Y, rng() * TAU), S.set(f[1], f[2], f[1])), c: [0.66 * t, 0.9 * t, 0.42 * t] }); de.push(e); }
      if (!l.length) continue; const si = siembra({ nombre: 'ciudad-macetas' + tipo, hasta: [9, 1e9], media: 0.5, lista: l.map(a => ({ m: a.m.clone(), c: a.c })), piezas: [{ nombre: 'ciudad-macetas', mat: hojas, geos: geos2 }] }); gr.add(si.grupo);
      for (const e of new Set(de)) { const mios = de.map((d, i) => d === e ? i : -1).filter(i => i >= 0), antes = e.bajaFlores; let ya = 0; e.bajaFlores = k => { if (antes) antes(k); if (k === ya) return; ya = k; for (const i of mios) si.pon(i, k > 0.02 ? m4.makeScale(0, 0, 0) : l[i].m); }; }
    }
    if (!baja) {      // las plantas de los jardines: solo las de los solares a la vista; las de cerca, tupidas
      const N = alta ? 90 : 45, C = alta ? 26 : 1, L = [[inst(gV[0], hojas, C, 'jardin-matas'), inst(gV[1], hojas, N, 'jardin-matas-2')], [inst(gR[0], hojas, C, 'jardin-flores'), inst(gR[1], hojas, N, 'jardin-flores-2')], [inst(gS[0], hojas, C, 'jardin-setos'), inst(gS[1], hojas, N, 'jardin-setos-2')]]; for (const im of L.flat()) { im.setColorAt(0, col); im.count = 0; im.frustumCulled = false; }
      jardines = () => {
        const n = L.map(() => [0, 0]), [px, , pz] = vistas.length ? vistas[0].p : [0, 0, 0], d = o => Math.hypot((o.caja[0] + o.caja[3]) / 2 - px, (o.caja[2] + o.caja[5]) / 2 - pz);
        const mete = (j, a, m, c) => { const v = Math.hypot(a.x - px, a.z - pz) < (alta ? 24 : 0) && n[j][0] < C ? 0 : 1; if (v && n[j][1] >= N) return; const im = L[j][v], i = n[j][v]++; im.setMatrixAt(i, m); im.setColorAt(i, col.setRGB(...c)); };
        for (const t of tapa.filter(t => t.jardin && t.k > 0.5 && t.jardin.matas).sort((a, b) => d(a) - d(b))) { for (const a of t.jardin.matas) mete(a.flor ? 1 : 0, a, mMata(a, 0.06), a.c); t.jardin.setos.forEach((a, i) => mete(2, a, mSeto(a, i, 0.06), cSeto(i))); }
        L.forEach((q, j) => q.forEach((im, v) => { im.count = n[j][v]; im.instanceMatrix.needsUpdate = im.instanceColor.needsUpdate = true; }));
      };
    }
    detalle.push(gr);
  }
  // lo que llega después: el atlas de hojas, la corteza de los parterres y, en la calle recta, el césped
  const listo = Promise.all([
    atlasPlantas(c.anis).then(a => { if (!vivo) return; hojas.map = a.tex; crecido = true; if (c.renderer) c.renderer.shadowMap.needsUpdate = true; }),
    textura('bark_brown_02_diff_1k.jpg', true, c.anis).then(t => { if (vivo) { mTierra.map = mAlc.map = t; mTierra.color.set(0x8f7460); mAlc.color.set(0x857566); } }),
    M.cesped ? null : textura('grass_ground_diff_1k.jpg', true, c.anis).then(t => { if (vivo) { t.repeat.set(1 / 2.5, 1 / 2.5); cesped.map = t; cesped.color.setRGB(0.68, 0.98, 0.5); } }),
  ]).catch(e => console.warn('ciudad.js:', e));

  // ---------- lo que tapa, se hunde ----------
  // Para que no moleste al mover la cámara a mano: baja en cuanto va a estorbar (se mira también dónde estará la cámara dentro de un tercio de
  // segundo) y vuelve a subir solo si lleva un rato sin estorbar, con holgura, y la cámara se ha parado. Así un edificio en el límite no sube y baja.
  // Puntos de la calzada que interesan (el centro y los brazos); de ellos cuentan los que quedan cerca de donde mira la cámara, y siempre los vehículos.
  const calzada = pl.calzada || []; if (!pl.tramo) { const g = pl.g; for (let q = 0; q < 4; q++) if (!pl.X || g.hay(q)) for (let a = 0; a < 74; a += 6) for (const sg of [-1, 1]) { const p = gira([a, sg * pl.media(q, sg) * 0.7], q); calzada.push([p[0], 0.4, -p[1]]); } }
  const vistas = []; let ultimo = 0, nacido = performance.now(), nuevaVista = false; const V = new THREE.Vector3(), D = new THREE.Vector3();
  function anota(cam, escena) {      // qué cámaras han pintado este fotograma (las sombras no pasan por aquí)
    if (cam.isPerspectiveCamera && cam.fov >= 25) { ojo[0] = cam.matrixWorld.elements[12]; ojo[1] = cam.matrixWorld.elements[14]; }
    if (!cam.isPerspectiveCamera || cam.near < 0.1 || cam.fov < 25) return;      // desde dentro de un vehículo y en los retrovisores no se hunde nada
    V.setFromMatrixPosition(cam.matrixWorld); if (V.y < 2.6) return; cam.getWorldDirection(D);
    let v = vistas.find(z => z.cam === cam); if (!v) { v = { cam, p: [1e9, 0, 0], d: [0, 0, 0], ya: 0, n: 0 }; vistas.push(v); }
    const ahora = performance.now(), dt = Math.max(1, ahora - v.ya) / 1000, mira = Math.hypot(D.x - v.d[0], D.y - v.d[1], D.z - v.d[2]);
    v.salto = Math.hypot(V.x - v.p[0], V.y - v.p[1], V.z - v.p[2]); v.mov = (v.mov || 0) + v.salto + mira * 20; if (v.salto > 0.02 || mira > 0.002) v.quieta = ahora;
    if (v.salto > 8) { nuevaVista = true; v.vel = [0, 0, 0]; } else { const f = Math.min(1, dt * 8), w = v.vel || [0, 0, 0]; v.vel = [V.x - v.p[0], V.y - v.p[1], V.z - v.p[2]].map((q, i) => w[i] + (q / dt - w[i]) * f); }
    v.p = [V.x, V.y, V.z]; v.d = [D.x, D.y, D.z]; v.ya = ahora; v.escena = escena;
  }
  const corta = (p, q, c) => { let k0 = 0, k1 = 1; for (let i = 0; i < 3; i++) { const d = q[i] - p[i], a = c[i], b = c[i + 3]; if (Math.abs(d) < 1e-9) { if (p[i] < a || p[i] > b) return false; continue; } let u = (a - p[i]) / d, w = (b - p[i]) / d; if (u > w) [u, w] = [w, u]; if (u > k0) k0 = u; if (w < k1) k1 = w; if (k0 > k1) return false; } return true; };
  const engorda = (c, m) => [c[0] - m, c[1], c[2] - m, c[3] + m, c[4] + m * 0.6, c[5] + m];
  // en un lugar real las casas no son rectangulares: se mira su planta de verdad. ¿La recta de p a q entra en ella por debajo del tejado?
  const cruza = (p, q, P, alto) => { for (let k = 0; k < P.length; k++) { const a = P[k], b = P[(k + 1) % P.length], rx = q[0] - p[0], rz = -q[2] + p[2], sx = b[0] - a[0], sz = b[1] - a[1], den = rx * sz - rz * sx; if (Math.abs(den) < 1e-9) continue; const ax = a[0] - p[0], az = a[1] + p[2], t = (ax * sz - az * sx) / den, u = (ax * rz - az * rx) / den; if (t >= 0 && t <= 1 && u >= 0 && u <= 1 && p[1] + (q[1] - p[1]) * t < alto) return true; } return false; };
  const metido = (x, z, P) => P.reduce((s, p, k) => { const q = P[(k + 1) % P.length]; return (p[1] > -z) !== (q[1] > -z) && x < (q[0] - p[0]) * (-z - p[1]) / (q[1] - p[1]) + p[0] ? !s : s; }, false);
  function mira(ahora) {
    const casasSi = hundeCasas(esReal);      // el interruptor «Edificios que se hunden» (hundir.js)
    let hay = false, parada = true;
    for (let i = vistas.length - 1; i >= 0; i--) if (ahora - vistas[i].ya > 600) { vistas.splice(i, 1); hay = true; }
    const nec = new Uint8Array(tapa.length);
    for (const v of vistas) {
      const [x, y, z] = v.p, d = v.d, t = d[1] < -0.03 ? Math.min(140, y / -d[1]) : 60, T = [x + d[0] * t, 0, z + d[2] * t], R = Math.min(34, Math.max(12, t * 0.55)), w = v.vel || [0, 0, 0], corre = Math.hypot(...w) > 1.5;
      if (ahora - (v.quieta || 0) < 350) parada = false;
      const ver = calzada.filter(p => Math.hypot(p[0] - T[0], p[2] - T[2]) < R).map(p => [p, false]);
      for (const o of v.escena.children) if (o.userData.actor != null && o.visible && o.isGroup) { const p = o.position, q = [p.x, 0.7, p.z], l = Math.hypot(p.x - x, p.z - z); if (l < 130 && (q[0] - x) * d[0] + (q[1] - y) * d[1] + (q[2] - z) * d[2] > 0) { ver.push([q, true]); if (l < 70) { const c = Math.cos(o.rotation.y) * 1.9, s = Math.sin(o.rotation.y) * 1.9; ver.push([[p.x + c, 0.9, p.z - s], true], [[p.x - c, 0.9, p.z + s], true]); } } }
      const ojos = corre ? [v.p, v.p.map((p, i) => p + Math.max(-12, Math.min(12, w[i] * 0.33)))] : [v.p];
      tapa.forEach((o, i) => {
        if (nec[i]) return; const abajo = o.meta === 1, c = abajo ? engorda(o.caja, o.arbol ? 1 : 2.5) : o.caja, mas = abajo ? 3 : 0;
        if (!casasSi && (o.jardin || esReal)) return;      // apagado en un sitio real, tampoco se apartan farolas ni árboles
        if (o.jardin && o.jardin.real) { const P = o.jardin.pts; if (ojos.some(([x, y, z]) => (y < c[4] + 1 && metido(x, z, P)) || ver.some(([p]) => corta([x, y, z], p, c) && cruza([x, y, z], p, P, c[4])))) nec[i] = 1; return; }
        for (const [px, py, pz] of ojos) {
          if (px > c[0] - 1 && px < c[3] + 1 && pz > c[2] - 1 && pz < c[5] + 1 && py < c[4] + 2) { nec[i] = 1; return; }      // la cámara está metida en él
          if (o.fijo) continue;      // el arbolado de alrededor de un lugar real no se aparta
          if (o.arbol && py > 4 && Math.hypot(px - (c[0] + c[3]) / 2, pz - (c[2] + c[5]) / 2, py - 5) < (o.fino ? 13 : 15) + mas) { nec[i] = 1; return; }      // un árbol pegado a la cámara llena la pantalla
          if (o.mueble) continue;      // el mobiliario solo se quita si está pegado a la cámara
          for (const [p, coche] of ver) if ((coche || !o.arbol || Math.hypot(p[0] - T[0], p[2] - T[2]) < 13 + mas) && corta([px, py, pz], p, c)) { nec[i] = 1; return; }
        }
      });
      if (v.mov > 1.5) { hay = true; v.mov = 0; }
    }
    if (!casasSi) for (const o of tapa) if (o.jardin || esReal) o.meta = 0;      // apagado: arriba enseguida, sin esperar a que pare la cámara
    // «libre»: la cámara se ha movido desde que dejó de estorbar (si no, subirían y bajarían mientras corre la escena)
    tapa.forEach((o, i) => { if (nec[i]) { o.meta = 1; o.libre = 0; o.ult = ahora; } else { if (hay || !vistas.length) o.libre = 1; if (o.libre && ahora - (o.ult || 0) > (parada || !vistas.length ? 900 : 3000)) o.meta = 0; } });
  }
  function paso() {
    const ahora = performance.now(), dt = ahora - ultimo; if (dt < 7) return; ultimo = ahora;
    const r = c.renderer; if (r) { const b = !baja && r.shadowMap.enabled; for (const o of detalle) { const v = b && (crecido || o.name !== 'ciudad-arboles'); if (o.visible !== v && o !== grupo.userData.charcos) o.visible = v; } }      // calidad baja (sin sombras): solo volúmenes
    const salta = nuevaVista || ahora - nacido < 900; if (salta) for (const o of tapa) { o.ult = 0; o.libre = 1; if (nuevaVista) o.meta = 0; }
    mira(ahora); nuevaVista = false; let toca = false;
    for (const o of tapa) { if (o.k === o.meta) continue; const s = salta ? 1 : Math.min(0.05, dt / 1000) / (o.meta > o.k ? 0.5 : 0.95); o.k = o.meta > o.k ? Math.min(o.meta, o.k + s) : Math.max(o.meta, o.k - s); o.aplica(o.k * o.k * (3 - 2 * o.k)); toca = true; }
    if (toca) { if (r) r.shadowMap.needsUpdate = true; if (jardines) jardines(); }
  }
  const base = grupo.updateMatrixWorld; grupo.updateMatrixWorld = function (f) { paso(); base.call(this, f); };

  function ponAmbiente(a, T) {      // T: como en suelo.js
    const noche = a === 'noche', gris = T ? T.tapado : a === 'niebla' || a === 'lluvia' ? 1 : 0;
    mFach.emissiveIntensity = noche ? (pl.g.farolas ? 0.3 : 0.7) : 0.35 * gris; mLejos.emissiveIntensity = noche ? 0.65 : 0.25 * gris;
    uCuarto.value.set(...({ noche: [0.015, 1], atardecer: [0.3, 0.75], amanecer: [0.27, 0.8], niebla: [0.3, 0.45], lluvia: [0.25, 0.5], nieve: [0.35, 0.35] }[a] || [0.42, 0.1]));
    if (T && !noche) uCuarto.value.set(0.42 - 0.16 * gris, 0.1 + 0.4 * gris);
    uH.value = T ? T.mojado : a === 'lluvia' ? 1 : a === 'niebla' ? 0.45 : 0; if (grupo.userData.charcos) grupo.userData.charcos.visible = noche && !baja;
  }
  function libera() {
    vivo = false; grupo.traverse(o => { if (o.isInstancedMesh || o.isBatchedMesh) o.dispose(); });
    geos.forEach(g => g.dispose()); mats.forEach(m => m.dispose()); texs.forEach(t => { t.dispose(); if (t.image && t.image.getContext) t.image.width = t.image.height = 0; }); vistas.length = tapa.length = 0; grupo.removeFromParent(); grupo.clear();
  }
  return { grupo, ponAmbiente, libera, tapa, vistas, plan: pl, acera: mAcera, listo };
}

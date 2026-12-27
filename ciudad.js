// ciudad.js — el pueblo que rodea a los cruces y glorietas urbanos: manzanas de edificios, aceras de baldosa, árboles en alcorque,
// parterres, farolas y mobiliario. Lo llama suelo.js; las escenas de carretera siguen en el campo.
//
//   esUrbana(esc)          → true si la escena pasa en ciudad. Manda esc.urbana (true / false) si está puesto; si no, se calcula:
//                            los cruces, salvo con brazos de tierra o a más de 50 km/h; las glorietas, salvo con camión articulado.
//   planCiudad(g, esc)     → null (campo) o dónde va cada cosa. g = geomDe(esc). Sin esc se busca qué escenas usan esa geometría.
//   montaCiudad(plan, c)   → { ponAmbiente(a), planta(geoTronco, geoCopa, …), libera() }. c: { grupo, renderer, calidad, M (materiales de suelo.js), anis }
//
// Plano de sim.js: x al este, y al norte; en three, (x, alto, −y). «Marco del cuadrante» k (entre el brazo k y el k+1): p a lo largo del
// brazo k y q a lo largo del k+1; se pasa al plano con gira([p, q], k).
//
// Que se entienda la clase: antes de cada fotograma se mira qué edificios y árboles quedan entre la cámara y lo que hay que ver (los
// vehículos y la calzada a la que se mira) y esos se hunden en el suelo; vuelven a subir cuando la cámara se va a otro lado. Desde dentro de un
// vehículo no se hunde nada. Las zonas de visión no salen de aquí (sim.js): por eso las fachadas van a 7 m del bordillo y las esquinas en
// chaflán, y desde la línea de detención no tapan nada que las zonas den por visto.
import * as THREE from 'three';
import { ESCENAS } from './escenas.js?v=f2082f04b9';
import { geomDe } from './sim.js?v=f2082f04b9';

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
const mismas = g => { const k = JSON.stringify(g), t = g.tipo; return ESCENAS.filter(e => { if (!(t === 'cruce' ? e.cruce : e.glorieta)) return false; try { return JSON.stringify(geomDe(e)) === k; } catch (x) { return false; } }); };

export function planCiudad(g, esc) {
  if (g.tipo === 'tramo') return null;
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
  for (const e of l) for (const v of e.variantes) for (const a of v.actores) {
    const r = a.ruta || {}; if (r.cruza != null && r.a != null) for (const sg of [1, -1]) libres.push([r.cruza, sg, r.a - 4, r.a + 4]);
    if (r.libre && Math.abs(r.libre.b || 0) > media(r.libre.brazo ?? 3, 1)) for (const sg of [1, -1]) libres.push([3, sg, 24, 36]);
  }
  const libre = (q, sg, a, d = 0) => !libres.some(z => z[0] === ((q % 4) + 4) % 4 && z[1] === sg && a > z[2] - d && a < z[3] + d);
  const aLin = q => X ? g.aLin[((q % 4) + 4) % 4] : g.Rout + 12;

  const edif = [], arboles = [], mob = [], parterres = [], losas = [], calles = [], patio = [], lejos = [], focos = [];
  const CUAD = [];
  // --- edificios de la primera manzana de cada cuadrante ---
  const TONOS = [[0.93, 0.86, 0.72], [0.96, 0.93, 0.86], [0.88, 0.72, 0.52], [0.82, 0.58, 0.44], [0.9, 0.8, 0.6], [0.78, 0.8, 0.78], [0.95, 0.88, 0.8], [0.74, 0.66, 0.56], [0.86, 0.84, 0.8]];
  const nuevo = (x) => {
    const est = rng(), pl = x.plantas ?? 3 + Math.floor(rng() * 3.6);
    return { plantas: Math.min(6, pl), estilo: est < 0.5 ? 'yeso' : est < 0.76 ? 'ladrillo' : est < 0.9 ? 'ocre' : 'piedra', tono: TONOS[rng() * TONOS.length | 0], balcon: rng() < 0.8 ? 1 + (rng() * 3 | 0) : 0, reja: rng() < 0.7 ? 'reja' : 'liso', teja: rng() < 0.4, semilla: rng() * 1e9 | 0, ...x };
  };
  const reparte = (a, b) => { const n = Math.max(1, Math.round((b - a) / 12.5)), w = []; for (let i = 0; i < n; i++) w.push(0.8 + rng() * 0.4); const s = w.reduce((x, y) => x + y, 0); let x = a; return w.map(v => { const y = x + (b - a) * v / s, r = [x, y]; x = y; return r; }); };
  for (let k = 0; k < 4; k++) {
    const k1 = (k + 1) % 4, h0 = hay(k), h1 = hay(k1); if (!h0 && !h1) continue;
    const f0 = h0 ? linea(k, 1) : 0, f1 = h1 ? linea(k1, -1) : 0, esq = h0 && h1;
    const P1 = f1 + MANZANA, Q1 = f0 + MANZANA;
    // chaflán: a 10 m por cada lado de la esquina; en una glorieta, lo que haga falta para no comerse la acera del anillo
    let c = 10; if (!X) c = Math.max(10, (g.Rout + ARCEN + BORD + AC + 1.5) * Math.SQRT2 - f0 - f1);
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
    if (h0) fila(k, 1, esq ? f1 + LE : 0, P1, (u, v) => pon([[u, f0], [v, f0], [v, f0 + FONDO], [u, f0 + FONDO]], [2, v > P1 - 0.1 ? 2 : 0, 1, 0]));
    if (h1) fila(k1, -1, esq ? f0 + LE : 0, Q1, (u, v) => pon([[f1, v], [f1, u], [f1 + FONDO, u], [f1 + FONDO, v]], [2, 0, 1, v > Q1 - 0.1 ? 2 : 0]));
    // las otras dos caras de la manzana, sin detalle
    const p0 = h1 ? f1 + FONDO : 0, q0 = h0 ? f0 + FONDO : 0;
    for (const [u, v] of reparte(q0, Q1)) pon([[P1, u], [P1, v], [P1 - FONDO, v], [P1 - FONDO, u]], [1, 0, 1, 0], { fondo: true });
    for (const [u, v] of reparte(p0, P1 - FONDO)) pon([[v, Q1], [u, Q1], [u, Q1 - FONDO], [v, Q1 - FONDO]], [1, 0, 1, 0], { fondo: true });
    // patio de la manzana: césped con árboles y alguna nave baja
    patio.push({ k, a: [p0 + 3, q0 + 3, P1 - FONDO - 3, Q1 - FONDO - 3] });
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
      for (let a = Math.max(a0, 64) + 4.75; a < hasta - 6; a += 9.5) if (libre(q, sg, a, 4)) parterres.push({ q, sg, a0: a - 3.1, a1: a + 3.1, b: b0 + 0.95, an: 1.1 });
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
  return { g, X, AC, CUAD, edif, arboles, mob, parterres, losas, calles, patio, lejos, focos, patios: patios.filter(p => p.k != null), radio, semilla: resumen(JSON.stringify(g)), media };
}

// ---------- texturas: un atlas para fachadas y cubiertas, la baldosa de la acera y la fachada repetida de lo lejano ----------
const COLS = 16, FILS = 8;
const CEL = {};      // nombre → [columna, fila, ancho, alto] en celdas
['PANADERÍA', 'FRUTERÍA', 'CAFETERÍA', 'FARMACIA', 'FERRETERÍA', 'LIBRERÍA', 'PELUQUERÍA', 'ZAPATERÍA'].forEach((n, i) => { CEL['local' + i] = [i * 2, 0, 2, 2]; });
['portal0', 'portal1', 'persiana', 'cochera', 'oficina', 'local8', 'local9', 'muroPB'].forEach((n, i) => { CEL[n] = [i * 2, 2, 2, 2]; });
for (let i = 0; i < 8; i++) { CEL['vent' + i] = [i, 4, 1, 1]; CEL['balc' + i] = [8 + i, 4, 1, 1]; }
['yeso', 'ladrillo', 'ocre', 'piedra', 'zocalo', 'medianera', 'grava', 'rasilla', 'teja', 'liso', 'toldoR', 'toldoV', 'toldoA', 'metal', 'reja', 'rejaB'].forEach((n, i) => { CEL[n] = [i, 5, 1, 1]; });
['yeso', 'ladrillo', 'ocre', 'piedra'].forEach((n, i) => { for (let j = 0; j < 3; j++) CEL['mod' + n + j] = [i * 3 + j, 6, 1, 1]; });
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
    const g = x.createLinearGradient(a, b, a + w * 0.4, b + h); g.addColorStop(0, '#5d6f80'); g.addColorStop(0.5, '#33414e'); g.addColorStop(1, '#222b34'); x.fillStyle = g; x.fillRect(a, b, w, h);
    R('rgb(0,34,120)', a, b, w, h, xr);
    if (cortina) { for (const s of [0, 1]) { const cw = w * (0.12 + cortina * 0.3); for (let i = 0; i < 6; i++) R(`rgba(${226 - (i % 2) * 26},${222 - (i % 2) * 26},${208 - (i % 2) * 24},0.62)`, a + (s ? w - cw : 0) + cw * i / 6, b, cw / 6 + 0.001, h); } }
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
  en('medianera', medianera); en('medianeraV', () => { medianera(); R('#8f8676', 0.36, 0.3, 0.28, 0.3); cristal(0.38, 0.32, 0.24, 0.26, { cortina: 0.3, luz: 0.7 }); marco(0.38, 0.32, 0.24, 0.26, '#e4e1da', 2, 0.014); R('#a39a88', 0.34, 0.6, 0.32, 0.02); });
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
  en('muroPB', () => { frente(); for (const a of [0.14, 0.58]) { R(SOMBRA, a - 0.01, 0.26, 0.3, 0.42); cristal(a, 0.28, 0.28, 0.4, { cortina: 0.5 }); marco(a, 0.28, 0.28, 0.4, '#e9e7e1', 2, 0.012); for (let i = 0; i < 9; i++) R('#2a2d30', a + 0.28 * i / 9 + 0.01, 0.27, 0.008, 0.42); } });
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
  constructor(conColor = true) { this.p = []; this.n = []; this.u = []; this.c = conColor ? [] : null; this.i = []; this.t = [1, 1, 1]; }
  // a, b, c, d: [x, alto, z] en orden (la normal sale de ese orden); uv: [u0, v0, u1, v1]
  cuad(a, b, c, d, [u0, v0, u1, v1]) {
    const ax = b[0] - a[0], ay = b[1] - a[1], az = b[2] - a[2], bx = d[0] - a[0], by = d[1] - a[1], bz = d[2] - a[2];
    let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx; const L = Math.hypot(nx, ny, nz) || 1, o = this.p.length / 3; nx /= L; ny /= L; nz /= L;
    this.p.push(...a, ...b, ...c, ...d); this.n.push(nx, ny, nz, nx, ny, nz, nx, ny, nz, nx, ny, nz); this.u.push(u0, v0, u1, v0, u1, v1, u0, v1); if (this.c) for (let k = 0; k < 4; k++) this.c.push(...this.t);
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
    const g = new THREE.BufferGeometry(), F = THREE.Float32BufferAttribute; g.setAttribute('position', new F(this.p, 3)); g.setAttribute('normal', new F(this.n, 3)); g.setAttribute('uv', new F(this.u, 2)); if (this.c) g.setAttribute('color', new F(this.c, 3));
    g.setIndex(this.i); return g;
  }
}
const uvDe = (n, s = 0.012) => { const [cx, cy, w, h] = CEL[n], e = s; return [(cx + e) / COLS, 1 - (cy + h - e) / FILS, (cx + w - e) / COLS, 1 - (cy + e) / FILS]; };
const trozo = (uv, a, b, c, d) => [uv[0] + (uv[2] - uv[0]) * a, uv[1] + (uv[3] - uv[1]) * b, uv[0] + (uv[2] - uv[0]) * c, uv[1] + (uv[3] - uv[1]) * d];
const lin = c => c.map(v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);      // los colores se escriben como se ven; el material los quiere lineales

// ---------- un edificio ----------
// e: { pts (contorno en el plano, antihorario), calle: [2 | 1 | 0 por lado], plantas, estilo, tono, balcon, reja, teja, semilla }. nivel: 2 con huecos y balcones, 1 ventanas pintadas.
function construye(e, nivel) {
  const A = new Malla(), rng = azar(e.semilla), H = e.bajo ? 4.2 : PB + PISO * (e.plantas - 1), claro = lin([0.93, 0.91, 0.86]), blanco = [1, 1, 1], tinte = e.estilo === 'yeso' ? lin(e.tono) : blanco, tejado = e.teja && e.pts.length === 4 && !e.bajo;
  const Y0 = ALTO_ACERA, pretil = tejado ? 0 : 1.05, U = {}; const uv = n => U[n] || (U[n] = uvDe(n));
  e.pts.forEach((p, i) => {
    const q = e.pts[(i + 1) % e.pts.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]), tx = (q[0] - p[0]) / L, ty = (q[1] - p[1]) / L, nx = ty, ny = -tx;
    const P = (t, o, y) => [p[0] + tx * t + nx * o, Y0 + y, -(p[1] + ty * t + ny * o)];
    const pl = (t0, t1, y0, y1, u, o = 0) => A.cuad(P(t0, o, y0), P(t1, o, y0), P(t1, o, y1), P(t0, o, y1), u);
    const cj = (t0, t1, o0, o1, y0, y1, u) => { A.cuad(P(t0, o1, y0), P(t1, o1, y0), P(t1, o1, y1), P(t0, o1, y1), u); A.cuad(P(t0, o1, y1), P(t1, o1, y1), P(t1, o0, y1), P(t0, o0, y1), u); A.cuad(P(t0, o0, y0), P(t1, o0, y0), P(t1, o1, y0), P(t0, o1, y0), u); A.cuad(P(t0, o0, y0), P(t0, o1, y0), P(t0, o1, y1), P(t0, o0, y1), u); A.cuad(P(t1, o1, y0), P(t1, o0, y0), P(t1, o0, y1), P(t1, o1, y1), u); };
    const tipo = e.calle[i];
    if (!tipo) {      // medianera
      A.t = e.estilo === 'yeso' ? tinte.map(v => 0.5 + v * 0.5) : blanco; const gr = nivel > 1 ? 1 : 2, K = Math.max(1, Math.round((H + pretil) / 3 / gr)), J = Math.max(1, Math.round(L / 4 / gr)), y1 = (H + pretil) / K, col = rng() * J | 0, vent = rng() < 0.7;
      for (let k = 0; k < K; k++) for (let j = 0; j < J; j++) { const u = uv(vent && j === col && k && k < K - 1 ? 'medianeraV' : 'medianera'), f = (j + k * 3 + e.semilla) % 2; pl(L * j / J, L * (j + 1) / J, y1 * k, y1 * (k + 1), f && u !== U.medianeraV ? [u[2], u[1], u[0], u[3]] : u); } return;
    }
    const nB = Math.max(1, Math.round(L / 3.3)), bw = L / nB, fino = tipo === 2 && nivel > 1;
    if (e.bajo) { A.t = claro; for (let j = 0; j < nB; j++) pl(j * bw, (j + 1) * bw, 0, 4.9, uv(j % 3 ? 'yeso' : 'mod' + e.estilo + '0')); return; }
    // planta baja
    const portal = nB > 1 ? (rng() * nB | 0) : -1; let toldo = 0;
    for (let j = 0; j < nB; j++) {
      const t = rng(), n = tipo === 1 ? (t < 0.5 ? 'muroPB' : t < 0.8 ? 'persiana' : 'cochera') : j === portal ? 'portal' + (e.semilla & 1) : t < 0.72 ? 'local' + (rng() * 10 | 0) : t < 0.84 ? 'persiana' : t < 0.94 ? 'oficina' : 'muroPB';
      A.t = blanco;
      if (!fino) pl(j * bw, (j + 1) * bw, 0, PB, uv(n));
      else { const f = 0.28; pl(j * bw + f, (j + 1) * bw - f, 0, PB - 0.35, trozo(uv(n), f / bw, 0, 1 - f / bw, 0.92), -0.22);      // metido 22 cm entre pilastras
        A.t = claro; const z = uv('piedra'); pl(j * bw, j * bw + f, 0, PB, trozo(z, 0, 0, 0.1, 1)); pl((j + 1) * bw - f, (j + 1) * bw, 0, PB, trozo(z, 0.9, 0, 1, 1)); pl(j * bw + f, (j + 1) * bw - f, PB - 0.35, PB, trozo(z, 0, 0.9, 1, 1));
        A.cuad(P(j * bw + f, 0, 0), P(j * bw + f, -0.22, 0), P(j * bw + f, -0.22, PB - 0.35), P(j * bw + f, 0, PB - 0.35), trozo(z, 0, 0, 0.1, 1)); A.cuad(P((j + 1) * bw - f, -0.22, 0), P((j + 1) * bw - f, 0, 0), P((j + 1) * bw - f, 0, PB - 0.35), P((j + 1) * bw - f, -0.22, PB - 0.35), trozo(z, 0, 0, 0.1, 1));
        if (n.startsWith('local') && rng() < 0.55) { A.t = blanco; const u = uv(['toldoR', 'toldoV', 'toldoA'][(toldo += 1) && (e.semilla >> 3) % 3]), y1 = 2.86, y0 = 2.35, o = 1.25; A.cuad(P(j * bw + 0.35, o, y0), P((j + 1) * bw - 0.35, o, y0), P((j + 1) * bw - 0.35, 0.02, y1), P(j * bw + 0.35, 0.02, y1), trozo(u, 0, 0.2, 1, 1)); pl(j * bw + 0.35, (j + 1) * bw - 0.35, y0 - 0.22, y0, trozo(u, 0, 0, 1, 0.2), o); }
      }
    }
    // pisos
    const M = uv(e.estilo), col = j => e.balcon === 1 ? j % 2 === 0 : e.balcon === 2 ? j > 0 && j < nB - 1 : e.balcon === 3 ? true : false;
    for (let f = 1; f < e.plantas; f++) {
      const y = PB + (f - 1) * PISO;
      for (let j = 0; j < nB; j++) {
        const t0 = j * bw; A.t = tinte;
        if (!fino) { pl(t0, t0 + bw, y, y + PISO, uv('mod' + e.estilo + (rng() * 3 | 0))); continue; }
        const B = col(j), w = B ? Math.min(1.7, bw - 0.9) : 1.25, h = B ? 2.25 : 1.35, s = B ? 0.08 : 0.95, a = (bw - w) / 2, b = a + w, k = t => t / bw, v = z => z / PISO;
        pl(t0, t0 + a, y, y + PISO, trozo(M, 0, 0, k(a), 1)); pl(t0 + b, t0 + bw, y, y + PISO, trozo(M, k(b), 0, 1, 1)); pl(t0 + a, t0 + b, y, y + s, trozo(M, k(a), 0, k(b), v(s))); pl(t0 + a, t0 + b, y + s + h, y + PISO, trozo(M, k(a), v(s + h), k(b), 1));
        const d = -0.2, y0 = y + s, y1 = y0 + h, z = trozo(uv('liso'), 0, 0, 0.1, 0.5); A.t = claro;      // el hueco: jambas, dintel y alféizar
        A.cuad(P(t0 + a, 0, y0), P(t0 + a, d, y0), P(t0 + a, d, y1), P(t0 + a, 0, y1), z); A.cuad(P(t0 + b, d, y0), P(t0 + b, 0, y0), P(t0 + b, 0, y1), P(t0 + b, d, y1), z); A.cuad(P(t0 + a, d, y1), P(t0 + b, d, y1), P(t0 + b, 0, y1), P(t0 + a, 0, y1), z);
        A.t = blanco; pl(t0 + a, t0 + b, y0, y1, uv((B ? 'balc' : 'vent') + (rng() * 8 | 0)), d);
        A.t = claro; if (!B) cj(t0 + a - 0.08, t0 + b + 0.08, d, 0.07, y0 - 0.07, y0, z);
        else {
          const o = 0.85, g0 = t0 + a - 0.32, g1 = t0 + b + 0.32, r = uv(e.reja === 'reja' ? 'reja' : 'rejaB'), yb = y + 0.02; cj(g0, g1, 0, o, yb - 0.14, yb, z); A.t = blanco;
          pl(g0, g1, yb, yb + 1.02, r, o - 0.03); const rl = trozo(r, 0, 0, 0.36, 1); A.cuad(P(g0, 0, yb), P(g0, o - 0.03, yb), P(g0, o - 0.03, yb + 1.02), P(g0, 0, yb + 1.02), rl); A.cuad(P(g1, o - 0.03, yb), P(g1, 0, yb), P(g1, 0, yb + 1.02), P(g1, o - 0.03, yb + 1.02), rl);
        }
      }
    }
    // cornisa, imposta y pretil
    A.t = claro; const z = uv('liso');
    if (tipo === 2) { cj(0, L, 0, 0.16, PB - 0.12, PB + 0.1, z); if (!tejado) cj(0, L, 0, 0.32, H - 0.14, H + 0.12, z); }
    if (!tejado) { A.t = tinte; const nP = Math.max(1, Math.round(L / 3.3)); for (let j = 0; j < nP; j++) pl(L * j / nP, L * (j + 1) / nP, H + (tipo === 2 ? 0.12 : 0), H + pretil, trozo(M, 0, 0, 1, 0.33)); }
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
    const u = uv(e.bajo ? 'grava' : (e.semilla >> 5) % 5 < 2 ? 'rasilla' : 'grava'), yT = T + (e.bajo ? 0.4 : 0.05), inset = 0.22; A.t = blanco;
    if (e.pts.length === 4) { const nx = Math.max(1, Math.round((x1 - x0) / 4)), ny = Math.max(1, Math.round((y1 - y0) / 4)); for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const a = x0 + (x1 - x0) * i / nx, b = x0 + (x1 - x0) * (i + 1) / nx, c = y0 + (y1 - y0) * j / ny, d = y0 + (y1 - y0) * (j + 1) / ny; A.cuad([a, yT, -c], [b, yT, -c], [b, yT, -d], [a, yT, -d], u); } }
    else for (let i = 1; i + 1 < e.pts.length; i++) { const [a, b, c] = [e.pts[0], e.pts[i], e.pts[i + 1]].map(p => [p[0], yT, -p[1]]); A.cuad(a, b, c, c, u); }
    // la cara de dentro del pretil y su albardilla
    if (!e.bajo) e.pts.forEach((p, i) => { const q = e.pts[(i + 1) % e.pts.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]), n = [(q[1] - p[1]) / L, -(q[0] - p[0]) / L], P = (r, o, y) => [r[0] - n[0] * o, T + y, -(r[1] - n[1] * o)]; A.t = [0.78, 0.76, 0.72]; A.cuad(P(q, inset, 0), P(p, inset, 0), P(p, inset, 1.05), P(q, inset, 1.05), uv('yeso')); A.t = [0.86, 0.85, 0.82]; A.cuad(P(p, -0.05, 1.07), P(q, -0.05, 1.07), P(q, inset, 1.07), P(p, inset, 1.07), uv('liso')); });
    if (!e.bajo) {      // casetón de la escalera, aparatos de aire, placas solares y antena
      const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, w = 1.7, k = uv('yeso'); A.t = tinte.map(v => v * 0.92); const ox = (rng() - 0.5) * Math.max(0, x1 - x0 - 7), oy = (rng() - 0.5) * Math.max(0, y1 - y0 - 7), X = cx + ox * 0.6, Y = cy + oy * 0.6;
      A.caja(X - w, T, -Y - w, X + w, T + 2.7, -Y + w, k); A.t = claro; A.caja(X - w - 0.15, T + 2.7, -Y - w - 0.15, X + w + 0.15, T + 2.86, -Y + w + 0.15, uv('grava'));
      for (let i = 0; i < (nivel > 1 ? 3 : 0); i++) { const a = cx + (rng() - 0.5) * (x1 - x0 - 3.5), b = cy + (rng() - 0.5) * (y1 - y0 - 3.5); if (Math.abs(a - X) < 2.4 && Math.abs(b - Y) < 2.4) continue; if (rng() < 0.6) { A.t = [0.8, 0.8, 0.78]; A.caja(a - 0.45, T, -b - 0.2, a + 0.45, T + 0.75, -b + 0.2, uv('aire')); } else { A.t = blanco; for (let j = 0; j < 2; j++) A.cuad([a - 1 + j * 1.1, T + 0.3, -b + 0.8], [a + j * 1.1, T + 0.3, -b + 0.8], [a + j * 1.1, T + 1.1, -b - 0.6], [a - 1 + j * 1.1, T + 1.1, -b - 0.6], uv('placaSolar')); } }
      if (nivel > 1) { A.t = [0.6, 0.62, 0.64]; const m = uv('metal'); A.caja(X + 0.6, T + 2.8, -Y, X + 0.65, T + 5.6, -Y + 0.05, m); for (let i = 0; i < 4; i++) A.caja(X + 0.1, T + 4.6 + i * 0.25, -Y, X + 1.15, T + 4.63 + i * 0.25, -Y + 0.03, m); }
    }
  }
  return { geo: A.geo(), caja: [x0 - 0.9, 0, -y1 - 0.9, x1 + 0.9, T + (tejado ? 2.2 : 1.4), -y0 + 0.9] };
}

// ---------- mobiliario (en el origen, con la fachada hacia +z… el bordillo hacia −z) ----------
function piezas() {
  const u = [0, 0, 1, 1], G = {}, haz = (n, f) => { const A = new Malla(); f(A); G[n] = A; }, C = (...c) => lin(c), cil = (A, r0, r1, h, x, y, z, n = 8) => A.suma(new THREE.CylinderGeometry(r1, r0, h, n), new THREE.Matrix4().setPosition(x, y + h / 2, z), u);
  haz('farola', A => { A.t = C(0.13, 0.17, 0.16); cil(A, 0.16, 0.12, 0.5, 0, 0, 0); cil(A, 0.075, 0.05, 5.2, 0, 0.5, 0); A.suma(new THREE.CylinderGeometry(0.03, 0.035, 0.9, 6).rotateX(Math.PI / 2), new THREE.Matrix4().setPosition(0, 5.62, 0.45), u); cil(A, 0.34, 0.1, 0.22, 0, 5.5, 0.9, 12); });
  haz('alcorque', A => { A.t = C(0.62, 0.61, 0.58); for (const s of [-1, 1]) { A.caja(-0.62, -0.02, s * 0.56 - 0.06, 0.62, 0.03, s * 0.56 + 0.06, u); A.caja(s * 0.56 - 0.06, -0.02, -0.5, s * 0.56 + 0.06, 0.03, 0.5, u); } A.t = C(0.25, 0.18, 0.13); A.cuad([-0.5, 0.012, 0.5], [0.5, 0.012, 0.5], [0.5, 0.012, -0.5], [-0.5, 0.012, -0.5], u); });
  haz('banco', A => { A.t = C(0.52, 0.34, 0.2); for (let i = 0; i < 4; i++) A.caja(-0.95, 0.42, -0.24 + i * 0.13, 0.95, 0.46, -0.14 + i * 0.13, u, true); for (let i = 0; i < 3; i++) A.caja(-0.95, 0.56 + i * 0.14, 0.27, 0.95, 0.66 + i * 0.14, 0.31, u); A.t = C(0.16, 0.17, 0.18); for (const x of [-0.75, 0.75]) { A.caja(x - 0.03, 0, -0.22, x + 0.03, 0.42, -0.16, u); A.caja(x - 0.03, 0, 0.24, x + 0.03, 0.95, 0.3, u); A.caja(x - 0.03, 0.36, -0.22, x + 0.03, 0.42, 0.3, u); } });
  haz('papelera', A => { A.t = C(0.2, 0.26, 0.24); cil(A, 0.2, 0.23, 0.62, 0, 0.22, 0, 10); cil(A, 0.04, 0.04, 1.05, 0, 0, 0.24, 6); A.t = C(0.07, 0.08, 0.08); cil(A, 0.2, 0.2, 0.02, 0, 0.83, 0, 10); });
  haz('bolardo', A => { A.t = C(0.16, 0.18, 0.19); cil(A, 0.06, 0.06, 0.82, 0, 0, 0, 8); cil(A, 0.075, 0.05, 0.08, 0, 0.82, 0, 8); A.t = C(0.85, 0.85, 0.83); cil(A, 0.064, 0.064, 0.07, 0, 0.66, 0, 8); });
  haz('jardinera', A => { A.t = C(0.62, 0.6, 0.56); A.caja(-0.5, 0, -0.28, 0.5, 0.48, 0.28, u); A.t = C(0.2, 0.34, 0.12); for (const [x, s] of [[-0.3, 0.27], [0, 0.32], [0.3, 0.26]]) A.suma(new THREE.IcosahedronGeometry(s, 1), new THREE.Matrix4().makeScale(1, 0.8, 0.9).setPosition(x, 0.56, 0), u); });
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
    A.t = C(0.06, 0.06, 0.07); for (const x of [-1.3, 1.3]) for (const z of [-W + 0.08, W - 0.08]) A.suma(new THREE.CylinderGeometry(0.31, 0.31, 0.2, 10).rotateX(Math.PI / 2), new THREE.Matrix4().setPosition(x, 0.31, z), u);
  });
  return G;
}
const PINTURA = { verde: 0x2f6a3c, azul: 0x1f4f8f, amarillo: 0xd9a81c, gris: 0x565b5e, rojo: 0x9a322b, crudo: 0xe8dfca, blanco: 0xe6e6e4, plata: 0xa6abaf, negro: 0x1c1d20, granate: 0x5e1a20 };

// ---------- montaje ----------
export function montaCiudad(pl, c) {
  const { M, calidad } = c, alta = calidad === 'alta', baja = calidad === 'baja', grupo = new THREE.Group(); grupo.name = 'ciudad'; c.grupo.add(grupo);
  const texs = [], mats = [], geos = [], sinRayo = () => {};
  const mat = x => { const m = new THREE.MeshStandardMaterial({ roughness: 0.9, metalness: 0, ...x }); mats.push(m); return m; };
  const tex = (cv, srgb, repite) => { const t = new THREE.CanvasTexture(cv); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = c.anis; if (repite) t.wrapS = t.wrapT = THREE.RepeatWrapping; texs.push(t); return t; };
  // el rayo con el que app.js coloca la cámara no cuenta con la ciudad: lo que estorbe se hunde (ver mira)
  const pon = (geo, m, nombre, sombra, recibe = true) => { geos.push(geo); const o = new THREE.Mesh(geo, m); o.name = 'ciudad-' + nombre; o.castShadow = !!sombra; o.receiveShadow = recibe; o.raycast = sinRayo; grupo.add(o); return o; };

  // --- materiales ---
  const at = pintaAtlas(alta ? 256 : 128), tA = tex(at.c, true), tL = tex(at.l, true), tR = tex(at.r), bal = pintaBaldosa(alta ? 1024 : 512), le = pintaLejana(alta ? 1024 : 512);
  const mFach = mat({ map: tA, emissiveMap: tL, emissive: 0xffffff, emissiveIntensity: 0, roughnessMap: tR, metalnessMap: tR, roughness: 1, metalness: 1, vertexColors: true, alphaTest: 0.45, side: THREE.DoubleSide });
  const tB = tex(bal.c, true, true), tBb = tex(bal.b, false, true); for (const t of [tB, tBb]) t.repeat.set(1 / 1.6, 1 / 1.6);
  const mAcera = mat({ map: tB, bumpMap: tBb, bumpScale: 1.2, roughness: 0.88 }), mCalle = mat({ color: 0x3a3b3d, roughness: 0.95 }), mMob = mat({ vertexColors: true, roughness: 0.55, metalness: 0.05, side: THREE.DoubleSide });
  const tF = tex(le.c, true, true), tFl = tex(le.l, true, true), mLejos = mat({ map: tF, emissiveMap: tFl, emissive: 0xffffff, emissiveIntensity: 0, vertexColors: true });
  const uH = { value: 0 };
  mAcera.onBeforeCompile = sh => {      // manchas grandes para que no se note la repetición, y mojada cuando llueve
    sh.uniforms.tDetalle = c.tDetalle; sh.uniforms.uHumedo = uH;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vM;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvM = uv;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tDetalle;\nuniform float uHumedo;\nvarying vec2 vM;')
      .replace('#include <map_fragment>', '#include <map_fragment>\nfloat mG = texture2D( tDetalle, vM / 37.0 ).g + texture2D( tDetalle, vM.yx / 9.3 ).g - 1.0;\ndiffuseColor.rgb *= clamp( 1.0 + 0.7 * mG, 0.72, 1.2 ) * ( 1.0 - 0.32 * uHumedo );')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp( roughnessFactor - uHumedo * ( 0.5 + 0.5 * mG ), 0.12, 1.0 );');
  };
  mAcera.customProgramCacheKey = () => 'ciudad-acera';

  // --- suelo: acera y manzana de la esquina en una pieza, calles de detrás y losas de las demás ---
  {
    const S = new Malla(false), U = new Malla(false), Z = ALTO_ACERA, B = new Malla(false);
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
    for (const l of pl.losas) { llano(S, l.k, l.a, Z); canto(l.k, l.a); }
    for (const q of pl.CUAD) canto(q.k, [q.f1, q.f0, q.P1 + 2.5, q.Q1 + 2.5]);
    // acera de los brazos a lo largo de las calles que quedan entre manzanas
    for (const q of pl.calles) { const [p0, q0] = q.a, e = 4; llano(S, q.k, [q.hueco[0], q0 - e, q.a[2], q0 + 0.02], Z); if (p0 > 0) llano(S, q.k, [p0 - e, q.hueco[1], p0 + 0.02, q.a[3]], Z); }
    const suelo = pon(S.geo(), mAcera, 'aceras'); suelo.frustumCulled = false; suelo.onBeforeRender = (r, e, cam) => anota(cam, e);
    pon(U.geo(), mCalle, 'calles'); pon(B.geo(), M.bordillo, 'cantos');
  }
  // patios de manzana: césped
  if (!baja) { const G = new Malla(false); for (const { k, a: [p0, q0, p1, q1] } of pl.patio) { const w = [[p0, q0], [p1, q0], [p1, q1], [p0, q1]].map(p => gira(p, k)), o = G.p.length / 3; for (const p of w) { G.p.push(p[0], ALTO_ACERA + 0.03, -p[1]); G.n.push(0, 1, 0); G.u.push(p[0], p[1]); } G.i.push(o, o + 1, o + 2, o, o + 2, o + 3); } pon(G.geo(), M.cesped, 'patios'); }

  // --- edificios cercanos: cada uno por separado dentro de la misma malla, para poder hundirlo ---
  const tapa = [];      // lo que se puede hundir: { caja, alto, k (0 fuera, 1 hundido), meta, aplica(k) }
  const m4 = new THREE.Matrix4();
  const casas = pl.edif.map(e => ({ e, ...construye(e, alta && !e.fondo ? 2 : 1) }));
  // detrás de cada garaje, una casa baja con su tapia: el garaje de la escena (extras_calle.js) queda en el patio de delante
  for (const p of pl.patios) {
    const b0 = pl.media(p.q, p.sg) + ARCEN + p.fondo + 0.9, R = (a, b) => gira([a, p.sg * b], p.q), an = p.sg > 0 ? [[p.x0, b0], [p.x1, b0], [p.x1, b0 + 9], [p.x0, b0 + 9]] : [[p.x1, b0], [p.x0, b0], [p.x0, b0 + 9], [p.x1, b0 + 9]];
    const e = { pts: an.map(q => R(...q)), calle: [2, 0, 1, 0], plantas: 2, estilo: 'yeso', tono: [0.95, 0.9, 0.8], balcon: 0, reja: 'reja', teja: true, semilla: 77 }; casas.push({ e, ...construye(e, alta ? 2 : 1) });
  }
  let vt = 0, ix = 0; for (const o of casas) { vt += o.geo.attributes.position.count; ix += o.geo.index.count; }
  const edif = new THREE.BatchedMesh(casas.length, vt, ix, mFach); edif.name = 'ciudad-edificios'; edif.castShadow = edif.receiveShadow = true; edif.raycast = sinRayo; edif.sortObjects = false; grupo.add(edif);
  for (const o of casas) {
    const id = edif.addInstance(edif.addGeometry(o.geo)), alto = o.caja[4] + 0.3; edif.setMatrixAt(id, m4.identity()); o.geo.dispose();
    tapa.push({ jardin: o.e, caja: o.caja, k: 0, meta: 0, aplica: k => { edif.setMatrixAt(id, m4.makeTranslation(0, -alto * k, 0)); edif.setVisibleAt(id, k < 0.999); } });
  }
  // Debajo de cada edificio hay un jardín (bordillo, tierra, césped y matas): es lo que se ve en el solar cuando el edificio se quita de en medio.
  if (!baja) {
    const B = new Malla(false), T = new Malla(false), C = new Malla(false), Z = ALTO_ACERA;
    for (const t of tapa) {
      const e = t.jardin, n = e.pts.length, cx = e.pts.reduce((a, p) => a + p[0], 0) / n, cy = e.pts.reduce((a, p) => a + p[1], 0) / n, K = f => e.pts.map(p => [cx + (p[0] - cx) * f, cy + (p[1] - cy) * f]), a = K(0.86), b = K(0.835), c1 = K(0.6), rng = azar(e.semilla ^ 9), V = (p, y) => [p[0], Z + y, -p[1]];
      for (let i = 0; i < n; i++) { const j = (i + 1) % n, L = Math.hypot(a[j][0] - a[i][0], a[j][1] - a[i][1]), u = [0, 0.27, L, 0.47]; B.cuad(V(a[i], 0), V(a[j], 0), V(a[j], 0.14), V(a[i], 0.14), u); B.cuad(V(a[i], 0.14), V(a[j], 0.14), V(b[j], 0.14), V(b[i], 0.14), u); T.cuad(V(b[i], 0.09), V(b[j], 0.09), V(c1[j], 0.11), V(c1[i], 0.11), [0, 0, 1, 1]); }
      for (let i = 1; i + 1 < n; i++) { const o = C.p.length / 3; for (const p of [c1[0], c1[i], c1[i + 1]]) { C.p.push(...V(p, 0.115)); C.n.push(0, 1, 0); C.u.push(p[0], p[1]); } C.i.push(o, o + 1, o + 2); }
      e.matas = []; const seto = K(0.8), flor = K(0.68);
      for (const [l, paso, alto] of [[seto, 0.78, 0.5], [flor, 1.25, 0.34]]) for (let i = 0; i < n; i++) { const p = l[i], q = l[(i + 1) % n], L = Math.hypot(q[0] - p[0], q[1] - p[1]); for (let d = rng() * paso; d < L; d += paso) { const f = rng(), k = d / L; e.matas.push({ x: p[0] + (q[0] - p[0]) * k, z: -(p[1] + (q[1] - p[1]) * k), s: paso * (0.72 + rng() * 0.16), h: alto * (0.85 + rng() * 0.35), giro: rng() * TAU, c: l === flor && f < 0.45 ? (f < 0.2 ? [2.3, 0.5, 0.45] : f < 0.33 ? [2.3, 1.8, 0.55] : [1.5, 0.8, 1.9]) : [0.5 + f * 0.2, 0.82 + f * 0.16, 0.34] }); } }
    }
    const mT = mat({ color: 0x3d2b1f, roughness: 1 }); pon(B.geo(), M.bordillo, 'jardin-borde'); pon(T.geo(), mT, 'jardin-tierra'); pon(C.geo(), M.cesped, 'jardin-cesped');
  }
  // --- manzanas lejanas: cajas con la fachada repetida ---
  {
    const F = new Malla(), T = new Malla(), V = (p, k, y) => { const w = gira(p, k); return [w[0], y, -w[1]]; };
    for (const { k, r: [p0, q0, p1, q1], n, tono, lad, teja, eje, u } of pl.lejos) {
      const H = PB + PISO * (n - 1) + ALTO_ACERA, P = [[p0, q0], [p1, q0], [p1, q1], [p0, q1]]; F.t = lad ? lin([0.74, 0.5, 0.4]) : lin(tono);
      P.forEach((a, i) => { const b = P[(i + 1) % 4], L = Math.hypot(b[0] - a[0], b[1] - a[1]), nb = Math.max(1, Math.round(L / 3.3)); F.cuad(V(a, k, 0), V(b, k, 0), V(b, k, H + 0.9), V(a, k, H + 0.9), [u / 4, 0, (u + nb) / 4, (n + 0.55) / 4]); });
      if (teja) { const uv = uvDe('teja'), a = 0.4, h = 2.1, W = (a0, b0, y) => V([a0, b0], k, H + 0.9 + y); T.t = [0.9, 0.9, 0.9];
        if (eje) { const m = (q0 + q1) / 2; T.cuad(W(p0, q0 - a, -0.15), W(p1, q0 - a, -0.15), W(p1, m, h), W(p0, m, h), uv); T.cuad(W(p1, q1 + a, -0.15), W(p0, q1 + a, -0.15), W(p0, m, h), W(p1, m, h), uv); T.t = [0.7, 0.66, 0.6]; for (const p of [p0, p1]) T.cuad(W(p, q0, 0), W(p, q1, 0), W(p, m, h), W(p, m, h), uvDe('medianera')); }
        else { const m = (p0 + p1) / 2; T.cuad(W(p0 - a, q1, -0.15), W(p0 - a, q0, -0.15), W(m, q0, h), W(m, q1, h), uv); T.cuad(W(p1 + a, q0, -0.15), W(p1 + a, q1, -0.15), W(m, q1, h), W(m, q0, h), uv); T.t = [0.7, 0.66, 0.6]; for (const q of [q0, q1]) T.cuad(W(p0, q, 0), W(p1, q, 0), W(m, q, h), W(m, q, h), uvDe('medianera')); }
      } else { T.t = [0.95, 0.94, 0.92]; T.cuad(V(P[0], k, H + 0.1), V(P[1], k, H + 0.1), V(P[2], k, H + 0.1), V(P[3], k, H + 0.1), uvDe(u % 2 ? 'grava' : 'rasilla')); const cx = (p0 + p1) / 2, cy = (q0 + q1) / 2, w = gira([cx, cy], k); T.t = [0.8, 0.77, 0.7]; T.caja(w[0] - 1.6, H, -w[1] - 1.6, w[0] + 1.6, H + 2.8, -w[1] + 1.6, uvDe('yeso')); }
    }
    mLejos.side = THREE.DoubleSide; pon(F.geo(), mLejos, 'lejos'); pon(T.geo(), mFach, 'lejos-cubiertas');
  }

  // --- mobiliario ---
  const detalle = [];      // lo que se quita en calidad baja
  {
    const G = piezas(), usa = pl.mob, ids = {}; let v = 0, i = 0; for (const k in G) { v += G[k].p.length / 3; i += G[k].i.length; }
    const mob = new THREE.BatchedMesh(usa.length, v, i, mMob); mob.name = 'ciudad-mobiliario'; mob.castShadow = mob.receiveShadow = true; mob.raycast = sinRayo; mob.sortObjects = false; grupo.add(mob); detalle.push(mob);
    for (const k in G) { const g = G[k].geo(); ids[k] = mob.addGeometry(g); g.dispose(); }
    const q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), col = new THREE.Color(), uno = new THREE.Vector3(1, 1, 1);
    const postes = [], ALTO = { terraza: 2.6, contenedor: 1.6, jardinera: 0.9, banco: 1, papelera: 1 };
    for (const o of usa) { const id = mob.addInstance(ids[o.t]); if (o.t === 'farola') postes.push([o, id]);
      else if (o.t in ALTO) tapa.push({ arbol: true, fino: true, mueble: true, caja: [o.x - 0.8, 0, -o.y - 0.8, o.x + 0.8, ALTO[o.t], -o.y + 0.8], k: 0, meta: 0, aplica: k => mob.setVisibleAt(id, k < 0.5) }); mob.setMatrixAt(id, new THREE.Matrix4().compose(new THREE.Vector3(o.x, o.bajo ? 0.03 : ALTO_ACERA, -o.y), q.setFromAxisAngle(Y, o.giro + (o.t === 'coche' ? 0 : Math.PI)), uno)); mob.setColorAt(id, col.set(o.c ? PINTURA[o.c] : 0xffffff)); }
    // la luz de las farolas de la acera: el globo se enciende y en el suelo cae una mancha (sin foco de verdad, que costaría mucho)
    if (postes.length) {
      const n = postes.length, lz = lienzo(128, 128), x = lz.getContext('2d'), g = x.createRadialGradient(64, 64, 2, 64, 64, 64); g.addColorStop(0, 'rgba(255,214,150,0.85)'); g.addColorStop(0.35, 'rgba(255,205,140,0.4)'); g.addColorStop(1, 'rgba(255,200,130,0)'); x.fillStyle = '#000'; x.fillRect(0, 0, 128, 128); x.fillStyle = g; x.fillRect(0, 0, 128, 128);
      const mL = new THREE.MeshBasicMaterial({ map: tex(lz, true), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, color: 0x8a7048, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 }); mats.push(mL);
      const g1 = new THREE.SphereGeometry(0.17, 7, 4), g2 = new THREE.PlaneGeometry(15, 15).rotateX(-Math.PI / 2), luz = new THREE.InstancedMesh(g1, M.lente, n), mancha = new THREE.InstancedMesh(g2, mL, n); geos.push(g1, g2);
      luz.name = 'ciudad-farolas-luz'; mancha.name = 'ciudad-charcos-luz'; mancha.renderOrder = 1; mancha.visible = false; for (const o of [luz, mancha]) { o.raycast = sinRayo; o.frustumCulled = false; grupo.add(o); } detalle.push(luz); grupo.userData.charcos = mancha;
      postes.forEach(([o, id], i) => {
        const X = o.x + Math.sin(o.giro + Math.PI) * 0.9, Z = -o.y + Math.cos(o.giro + Math.PI) * 0.9; const v = o.off ? 1e-4 : 1; mancha.setMatrixAt(i, m4.makeScale(v, v, v).setPosition(X, 0.17, Z)); luz.setMatrixAt(i, m4.makeScale(1.4 * v, 0.6 * v, 1.4 * v).setPosition(X, ALTO_ACERA + 5.46, Z));
        tapa.push({ arbol: true, fino: true, caja: [o.x - 0.3, 0, -o.y - 0.3, o.x + 0.3, 5.8, -o.y + 0.3], k: 0, meta: 0, aplica: k => { mob.setVisibleAt(id, k < 0.5); const e = k < 0.5 && !o.off ? 1 : 1e-4; luz.setMatrixAt(i, m4.makeScale(1.4 * e, 0.6 * e, 1.4 * e).setPosition(X, ALTO_ACERA + 5.46, Z)); luz.instanceMatrix.needsUpdate = true; } });
      });
    }
  }
  // --- parterres: bordillo, tierra, seto bajo y flores ---
  const matas = [];
  {
    const B = new Malla(false), T = new Malla(false), rng = azar(pl.semilla ^ 77), w = 0.14, al = 0.16;
    for (const p of pl.parterres) {
      const cen = p.cen || gira([(p.a0 + p.a1) / 2, p.sg * p.b], p.q), giro = p.giro ?? p.q * Math.PI / 2, L = p.largo || p.a1 - p.a0, c0 = Math.cos(giro), s0 = Math.sin(giro), y = ALTO_ACERA;
      const P = (a, b, h) => [cen[0] + a * c0 - b * s0, y + h, -(cen[1] + a * s0 + b * c0)], cj = (a0, a1, b0, b1) => { const t = [0, 0.27, a1 - a0, 0.47]; B.cuad(P(a0, b0, 0), P(a1, b0, 0), P(a1, b0, al), P(a0, b0, al), t); B.cuad(P(a1, b1, 0), P(a0, b1, 0), P(a0, b1, al), P(a1, b1, al), t); B.cuad(P(a0, b0, al), P(a1, b0, al), P(a1, b1, al), P(a0, b1, al), t); B.cuad(P(a0, b1, 0), P(a0, b0, 0), P(a0, b0, al), P(a0, b1, al), t); B.cuad(P(a1, b0, 0), P(a1, b1, 0), P(a1, b1, al), P(a1, b0, al), t); };
      const a = L / 2, b = p.an / 2; if (L < 1.5) continue;
      cj(-a, a, -b, -b + w); cj(-a, a, b - w, b); cj(-a, -a + w, -b + w, b - w); cj(a - w, a, -b + w, b - w); T.cuad(P(-a + w, -b + w, al - 0.05), P(a - w, -b + w, al - 0.05), P(a - w, b - w, al - 0.05), P(-a + w, b - w, al - 0.05), [0, 0, L, p.an]);
      for (let t = -a + 0.5; t < a - 0.3; t += 0.62) { const z = P(t + (rng() - 0.5) * 0.15, (rng() - 0.5) * (b - 0.3), 0), f = rng(); matas.push({ x: z[0], z: z[2], s: 0.42 + rng() * 0.16, h: 0.36 + rng() * 0.14, giro: rng() * TAU, c: f < 0.13 ? [2.1, 0.5, 0.45] : f < 0.2 ? [2.2, 1.7, 0.5] : [0.5 + rng() * 0.2, 0.8 + rng() * 0.15, 0.34] }); }
    }
    if (pl.parterres.length) { detalle.push(pon(B.geo(), M.bordillo, 'parterres', alta)); const m = mat({ color: 0x4a3526, roughness: 1 }); detalle.push(pon(T.geo(), m, 'tierra')); }
  }

  let jardines = null;
  // --- árboles y matas: los planta suelo.js cuando tiene hechas sus especies ---
  function planta(cerca, lejos, geoMata) {
    const q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), col = new THREE.Color(), rng = azar(pl.semilla ^ 5), P = new THREE.Vector3(), S = new THREE.Vector3(), gr = new THREE.Group(); gr.name = 'ciudad-arboles';
    for (const [lista, e, nom] of [[pl.arboles.filter(a => !a.lejos && Math.hypot(a.x, a.y) < 48), cerca, 'cerca'], [pl.arboles.filter(a => (a.lejos && alta) || (!a.lejos && Math.hypot(a.x, a.y) >= 48)), lejos, 'medio']]) {
      if (!lista.length) continue;
      const tr = new THREE.InstancedMesh(e.tronco, M.corteza, lista.length), co = new THREE.InstancedMesh(e.copa, M.hojas, lista.length);
      lista.forEach((a, i) => {
        const giro = a.giro ?? rng() * TAU, h = a.s * (0.92 + rng() * 0.12), f = 0.85 + rng() * 0.3;
        const aplica = k => { m4.compose(P.set(a.x, ALTO_ACERA, -a.y), q.setFromAxisAngle(Y, giro), S.set(a.s, h, a.s).multiplyScalar(Math.max(1e-4, 1 - k))); tr.setMatrixAt(i, m4); co.setMatrixAt(i, m4); tr.instanceMatrix.needsUpdate = co.instanceMatrix.needsUpdate = true; };
        aplica(0); co.setColorAt(i, col.setRGB(0.62 * f, 0.8 * f, 0.44 * f)); const r = 3.1 * a.s; tapa.push({ arbol: true, caja: [a.x - r, 2.4 * a.s, -a.y - r, a.x + r, 8.2 * a.s, -a.y + r], k: 0, meta: 0, aplica });
      });
      tr.name = 'ciudad-troncos-' + nom; co.name = 'ciudad-copas-' + nom; co.castShadow = alta || nom === 'cerca'; tr.castShadow = alta; tr.receiveShadow = co.receiveShadow = true; co.customDepthMaterial = M.sombraCopas; tr.raycast = co.raycast = sinRayo; tr.frustumCulled = co.frustumCulled = false; gr.add(tr, co);
    }
    if (!alta) for (let i = matas.length - 1; i >= 0; i--) if (i % 3) matas.splice(i, 1); else matas[i].s *= 1.6;
    if (matas.length && geoMata) { const im = new THREE.InstancedMesh(geoMata, M.hojas, matas.length); matas.forEach((a, i) => { im.setMatrixAt(i, m4.compose(P.set(a.x, ALTO_ACERA + 0.08, a.z), q.setFromAxisAngle(Y, a.giro), S.set(a.s, a.h, a.s))); im.setColorAt(i, col.setRGB(...a.c)); }); im.name = 'ciudad-matas'; im.receiveShadow = true; im.castShadow = false; im.raycast = sinRayo; gr.add(im); }
    if (geoMata) {      // las matas de los jardines: solo las de los solares a la vista
      const N = alta ? 900 : 220, im = new THREE.InstancedMesh(geoMata, M.hojas, N); im.setColorAt(0, col); im.count = 0; im.name = 'ciudad-matas-jardin'; im.receiveShadow = true; im.castShadow = false; im.raycast = sinRayo; im.frustumCulled = false; gr.add(im);
      jardines = () => { let i = 0; const [px, , pz] = vistas.length ? vistas[0].p : [0, 0, 0]; for (const t of tapa.filter(t => t.jardin && t.k > 0.5).sort((a, b) => Math.hypot(a.caja[0] - px, a.caja[2] - pz) - Math.hypot(b.caja[0] - px, b.caja[2] - pz))) for (const a of t.jardin.matas || []) { if (i >= N) break; im.setMatrixAt(i, m4.compose(P.set(a.x, ALTO_ACERA + 0.06, a.z), q.setFromAxisAngle(Y, a.giro), S.set(a.s, a.h, a.s))); im.setColorAt(i++, col.setRGB(...a.c)); } im.count = i; im.instanceMatrix.needsUpdate = im.instanceColor.needsUpdate = true; };
    }
    detalle.push(gr); return gr;
  }

  // ---------- lo que tapa, se hunde ----------
  // Puntos de la calzada que interesan (el centro y los brazos); de ellos cuentan los que quedan cerca de donde mira la cámara, y siempre los vehículos.
  const calzada = []; { const g = pl.g; for (let q = 0; q < 4; q++) if (!pl.X || g.hay(q)) for (let a = 0; a < 74; a += 6) for (const sg of [-1, 1]) { const p = gira([a, sg * pl.media(q, sg) * 0.7], q); calzada.push([p[0], 0.4, -p[1]]); } }
  const vistas = []; let ultimo = 0, nacido = performance.now(), nuevaVista = false; const V = new THREE.Vector3(), D = new THREE.Vector3();
  function anota(cam, escena) {      // qué cámaras han pintado este fotograma (las sombras no pasan por aquí)
    if (!cam.isPerspectiveCamera || cam.near < 0.1 || cam.fov < 25) return;      // desde dentro de un vehículo y en los retrovisores no se hunde nada
    V.setFromMatrixPosition(cam.matrixWorld); if (V.y < 2.6) return; cam.getWorldDirection(D);
    let v = vistas.find(z => z.cam === cam); if (!v) { v = { cam, p: [1e9, 0, 0], d: [0, 0, 0], ya: 0, n: 0 }; vistas.push(v); }
    v.salto = Math.hypot(V.x - v.p[0], V.y - v.p[1], V.z - v.p[2]); v.mov = (v.mov || 0) + v.salto + Math.hypot(D.x - v.d[0], D.y - v.d[1], D.z - v.d[2]) * 20;
    v.p = [V.x, V.y, V.z]; v.d = [D.x, D.y, D.z]; v.ya = performance.now(); v.escena = escena; if (v.salto > 8) nuevaVista = true;
  }
  const corta = (p, q, c) => { let k0 = 0, k1 = 1; for (let i = 0; i < 3; i++) { const d = q[i] - p[i], a = c[i], b = c[i + 3]; if (Math.abs(d) < 1e-9) { if (p[i] < a || p[i] > b) return false; continue; } let u = (a - p[i]) / d, w = (b - p[i]) / d; if (u > w) [u, w] = [w, u]; if (u > k0) k0 = u; if (w < k1) k1 = w; if (k0 > k1) return false; } return true; };
  function mira(ahora) {
    let hay = false; const quieta = [];
    for (let i = vistas.length - 1; i >= 0; i--) if (ahora - vistas[i].ya > 600) { vistas.splice(i, 1); hay = true; }
    const nec = new Uint8Array(tapa.length);
    for (const v of vistas) {
      const [x, y, z] = v.p, d = v.d, t = d[1] < -0.03 ? Math.min(140, y / -d[1]) : 60, T = [x + d[0] * t, 0, z + d[2] * t], R = Math.min(34, Math.max(12, t * 0.55));
      const ver = calzada.filter(p => Math.hypot(p[0] - T[0], p[2] - T[2]) < R).map(p => [p, false]);
      for (const o of v.escena.children) if (o.userData.actor != null && o.visible && o.isGroup) { const p = o.position, q = [p.x, 0.7, p.z], l = Math.hypot(p.x - x, p.z - z); if (l < 130 && (q[0] - x) * d[0] + (q[1] - y) * d[1] + (q[2] - z) * d[2] > 0) ver.push([q, true]); }
      tapa.forEach((o, i) => {
        if (nec[i]) return; const c = o.caja;
        if (x > c[0] - 1 && x < c[3] + 1 && z > c[2] - 1 && z < c[5] + 1 && y < c[4] + 2) { nec[i] = 1; return; }      // la cámara está metida en él
        if (o.arbol && y > 4 && Math.hypot(x - (c[0] + c[3]) / 2, z - (c[2] + c[5]) / 2, y - 5) < (o.fino ? 13 : 15)) { nec[i] = 1; return; }      // un árbol pegado a la cámara llena la pantalla
        if (o.mueble) return;      // el mobiliario solo se quita si está pegado a la cámara
        for (const [p, coche] of ver) if ((coche || !o.arbol || Math.hypot(p[0] - T[0], p[2] - T[2]) < 13) && corta(v.p, p, c)) { nec[i] = 1; return; }
      });
      if (v.mov > 1.5) { hay = true; v.mov = 0; }
    }
    // se hunde en cuanto estorba; vuelve a salir solo si la cámara se ha movido (así no suben y bajan mientras corre la escena)
    tapa.forEach((o, i) => { if (nec[i]) { o.meta = 1; o.libre = 0; } else if (hay || !vistas.length) o.libre = 1; if (!nec[i] && o.libre) o.meta = 0; });
  }
  function paso() {
    const ahora = performance.now(), dt = ahora - ultimo; if (dt < 7) return; ultimo = ahora;
    const r = c.renderer; if (r) { const b = !baja && r.shadowMap.enabled; for (const o of detalle) if (o.visible !== b && !(o === grupo.userData.charcos)) o.visible = b; }      // calidad baja (sin sombras): solo volúmenes
    mira(ahora); const salta = nuevaVista || ahora - nacido < 900; nuevaVista = false; let toca = false;
    for (const o of tapa) { if (o.k === o.meta) continue; const s = salta ? 1 : Math.min(0.1, dt / 1000) / 0.45; o.k = o.meta > o.k ? Math.min(o.meta, o.k + s) : Math.max(o.meta, o.k - s); o.aplica(o.k * o.k * (3 - 2 * o.k)); toca = true; }
    if (toca) { if (r) r.shadowMap.needsUpdate = true; if (jardines) jardines(); }
  }
  const base = grupo.updateMatrixWorld; grupo.updateMatrixWorld = function (f) { paso(); base.call(this, f); };

  function ponAmbiente(a) {
    const noche = a === 'noche', gris = a === 'niebla' || a === 'lluvia';
    mFach.emissiveIntensity = noche ? (pl.g.farolas ? 0.3 : 0.7) : gris ? 0.35 : 0; mLejos.emissiveIntensity = noche ? 0.65 : gris ? 0.25 : 0;
    uH.value = a === 'lluvia' ? 1 : a === 'niebla' ? 0.45 : 0; if (grupo.userData.charcos) grupo.userData.charcos.visible = noche && !baja;
  }
  function libera() {
    grupo.traverse(o => { if (o.isInstancedMesh || o.isBatchedMesh) o.dispose(); });
    geos.forEach(g => g.dispose()); mats.forEach(m => m.dispose()); texs.forEach(t => { t.dispose(); if (t.image && t.image.getContext) t.image.width = t.image.height = 0; }); vistas.length = tapa.length = 0; grupo.removeFromParent(); grupo.clear();
  }
  return { grupo, ponAmbiente, planta, libera, tapa, vistas, plan: pl };
}

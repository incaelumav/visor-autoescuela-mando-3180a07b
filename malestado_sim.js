// malestado_sim.js — física de «El coche en mal estado» para los tramos de carretera (tramos.js la llama en cada paso). Sin three.js.
//   · frenos que se calientan y pierden fuerza (actor.frenos) y freno motor según la marcha,
//   · lecho de grava del carril de frenado de emergencia (via.frenado),
//   · carga suelta que resbala, cae y rueda (actor.carga),
//   · neumáticos con menos agarre (actor.goma: 1 = nuevos; 0,6 = muy gastados en mojado).
// Los números son ORIENTATIVOS: enseñan el efecto, no son un cálculo de un vehículo concreto. PENDIENTE DE REVISAR POR UN PROFESOR DE AUTOESCUELA.
//
//   actor.frenos: { temp: grados al empezar (300), marcha: 'corta' | 'media' | 'larga' | 'punto', masa: kg, cap: J por grado, rotos: true (sin freno de servicio) }
//     deja en el actor TF (temperatura de los discos o tambores, °C, en cada instante) y FF (0 a 1: fuerza de frenado que les queda),
//     y da los sucesos «humea» (400 °C), «pierdeFreno» (queda menos del 45 %) y «sinFreno» (menos del 20 %).
//   via.frenado: { u0, u1: tramo en paralelo (u1 = la nariz), cuna, asf: metros de asfalto entre la nariz y la grava (24), largo: metros de grava (130), w, k: lo que se abre, sube: metros
//     que gana la grava sobre la carretera }. Carril «frenado» para los planes. Sucesos «entraGrava» y «paraGrava» (con sus metros).
//   actor.carga: [{ que, en: 'baca' | 'dentro', x, y (metros respecto al centro, delante e izquierda), L, W, H, masa, mu, atada: true, lat: m/s hacia la izquierda al salirse,
//     vuela: { t } (se rompe la cuerda y se la lleva el aire) }]   Sucesos del que la lleva: «cargaSuelta», «cargaCae», «cargaGolpea» (dentro, contra el salpicadero) y «cargaPara».
import { DT, TIPOS } from './sim.js?v=6b53272b4a';
const G = 9.81, lim = (x, a, b) => Math.max(a, Math.min(b, x)), hyp = Math.hypot;
const sst = x => { x = lim(x, 0, 1); return x * x * (3 - 2 * x); };

// ---------- Carril de frenado de emergencia: geometría ----------
export function geomFrenado(c, e) {
  const asf = c.asf ?? 24, a = e.u1 + asf, b = a + (c.largo ?? 130);
  return { e, a, b, w: e.w + 1, sube: c.sube ?? 3.6, hondo: 0.18, aviso: c.aviso !== false };
}
// metros de grava bajo la rueda: la capa empieza en nada y crece poco a poco, para que la frenada no sea un golpe
export const hondoGrava = (F, u) => F.hondo * sst((u - F.a) / 30);

// ---------- Frenos ----------
const MASA = { turismo: 1400, furgo: 2600, bus: 14000, camion: 38000, turismo_caravana: 2700, turismo_remolque: 2000 };
// J por grado de todos los discos juntos; aire: lo que frena el aire (m/s² por (m/s)²); motor: lo que retiene en cada marcha (m/s²)
const TREN = {
  camion: { cap: 190e3, aire: 9e-5, motor: { corta: 0.72, media: 0.34, larga: 0.12, punto: 0 } },
  bus: { cap: 75e3, aire: 2.1e-4, motor: { corta: 0.78, media: 0.36, larga: 0.14, punto: 0 } },
  coche: { cap: 14e3, aire: 5e-4, motor: { corta: 0.75, media: 0.45, larga: 0.22, punto: 0 } },
};
// fuerza que les queda según la temperatura: hasta unos 300 °C, toda; a partir de ahí caen deprisa
const CAE = [[0, 1], [300, 1], [380, 0.82], [450, 0.6], [520, 0.38], [600, 0.2], [700, 0.1], [2000, 0.06]];
export function fuerzaFrenos(T) { for (let i = 1; i < CAE.length; i++) if (T <= CAE[i][0]) { const [a, x] = CAE[i - 1], [b, y] = CAE[i]; return x + (y - x) * (T - a) / (b - a); } return 0.06; }

export function preparaEstado(a, nT) {
  const q = a.d.frenos; if (!q) return;
  const tr = TREN[a.d.tipo] || TREN.coche;
  a.fre = { T: q.temp ?? 300, marcha: q.marcha || 'larga', masa: q.masa ?? MASA[a.d.tipo] ?? 1600, cap: q.cap ?? tr.cap, aire: tr.aire, motor: tr.motor, rotos: !!q.rotos, enfria: q.enfria ?? 0.0022 };
  a.TF = new Float32Array(nT); a.FF = new Float32Array(nT); a.PF = new Float32Array(nT);      // PF: lo que está pisando el freno (m/s²)
}
// acc: lo que el conductor quiere (m/s²). Devuelve lo que el vehículo hace de verdad: la cuesta empuja, el motor retiene lo que da la marcha y el freno pone el resto… mientras pueda.
export function pasoEstado(a, acc, g, t, k, una, aLim) {
  const f = a.fre, grava = enGrava(a, g);
  if (!f) { if (!grava) return acc; una(t, a, 'entraGrava', a.v > 0.5); a.uGr ??= a.u; const r = Math.min(acc, -grava); una(t, a, 'paraGrava', a.v < 0.1 && a.uGr != null && a.ev.entraGrava, { m: Math.round(Math.abs(a.u - a.uGr)) }); return r; }
  const sen = Math.sin(g.relieve ? g.cabeceoEn(a.px, a.py, a.ph) : 0), solo = -G * sen - (a.v > 0.1 ? 0.07 + f.aire * a.v * a.v + f.motor[f.marcha] * lim(a.v / 6, 0, 1) : 0) - grava;
  let r = acc, b = 0;
  if (acc < solo) { const F = f.rotos ? 0 : fuerzaFrenos(f.T); b = Math.min(solo - acc, aLim * F); r = solo - b; }
  else if (f.marcha === 'punto' || grava || f.rotos) r = solo;      // en punto muerto, en la grava o ya sin frenos nadie acelera
  if (a.v < 0.15 && r < 0.6) r = -a.v / DT;      // parado se queda (freno de mano, grava)
  f.T += (f.masa * b * a.v * 0.92 / f.cap - f.enfria * (f.T - 20)) * DT;
  a.TF[k] = f.T; a.FF[k] = f.rotos ? 0 : fuerzaFrenos(f.T); a.PF[k] = acc < solo ? Math.max(b, solo - acc) : 0;
  una(t, a, 'humea', f.T > 400); una(t, a, 'pierdeFreno', a.FF[k] < 0.45); una(t, a, 'sinFreno', a.FF[k] < 0.2);
  if (grava) { una(t, a, 'entraGrava', a.v > 0.5); a.uGr ??= a.u; una(t, a, 'paraGrava', a.v < 0.1, { m: Math.round(Math.abs(a.u - a.uGr)) }); }
  return r;
}
export function sigueEstado(a, k) { if (a.TF && !a.TF[k]) { a.TF[k] = a.fre.T; a.FF[k] = a.fre.rotos ? 0 : fuerzaFrenos(a.fre.T); } }      // tras un choque ya no pasa por pasoEstado
function enGrava(a, g) {
  const F = g.frenado; if (!F || a.dir < 0) return 0; const u = a.u + a.Lf * 0.7; if (u < F.a || u > F.b + 45) return 0;
  const pisa = lim((F.w / 2 + a.W2 - Math.abs(a.der - g.derExtra(F.e, a.u))) / (2 * a.W2), 0, 1);      // qué parte del ancho va por la grava
  if (u > F.b + 1) return pisa > 0.1 ? (u < F.b + 9 ? 0.95 : 0.6) * G : 0;      // el caballón de arena del fondo
  return pisa * G * (0.05 + 0.31 * sst((u - F.a) / 34));
}

// ---------- Carga suelta ----------
// Perfil de lo que hay debajo, a cada x del coche que la lleva: [x, alto]. Fuera de él, el suelo.
const PERFIL = {
  turismo: { morro: 2.15, techo: 1.6, baca: [-1.15, 0.42], p: [[-1.15, 1.6], [0.42, 1.6], [0.5, 1.42], [1.2, 1.0], [1.3, 0.96], [2.05, 0.74], [2.15, 0.6]] },
  furgo: { morro: 2.7, techo: 2.42, baca: [-2.4, 1.45], p: [[-2.6, 2.42], [1.45, 2.42], [1.6, 2.2], [2.2, 1.3], [2.62, 1.05], [2.7, 0.7]] },
};
const altoPerfil = (P, x) => { if (x < P[0][0] || x > P.at(-1)[0]) return 0; for (let i = 1; i < P.length; i++) if (x <= P[i][0]) return P[i - 1][1] + (P[i][1] - P[i - 1][1]) * (x - P[i - 1][0]) / (P[i][0] - P[i - 1][0]); return 0; };
// dentro del coche: la bandeja del maletero, los asientos, el salpicadero y la luna
const DENTRO = { p: [[-1.9, 0.82], [-0.45, 0.86], [-0.3, 0.72], [0.35, 0.66], [0.42, 0.9], [1.3, 0.93]], luna: 1.02 };

export function creaCargas(A, nT) {
  const L = [];
  for (const a of A) for (const [i, q] of (a.d.carga || []).entries()) {
    const P0 = PERFIL[a.d.tipo] || PERFIL[(TIPOS[a.d.tipo] || {}).alto ? 'furgo' : 'turismo'], kT = (q.techo ?? P0.techo) / P0.techo, P = kT === 1 ? P0 : { ...P0, techo: P0.techo * kT, p: P0.p.map(([x, y]) => [x, y * kT]) },      // techo: alto del techo del modelo, si no es el corriente
      dentro = q.en === 'dentro';
    const z0 = q.z ?? (dentro ? DENTRO.p[0][1] : P.techo + 0.05) + (q.sobre || 0), m = nT + 1;
    L.push({ a, i, q, P, dentro, x0: q.x ?? -0.4, L: q.L ?? 1, W: q.W ?? 0.5, H: q.H ?? 0.4, masa: q.masa ?? 20, x: q.x ?? -0.4, y: q.y ?? 0, z: z0, vx: 0, vy: 0, vz: 0, giro: 0, vg: 0, cab: 0, vc: 0, fase: q.atada ? 'atada' : 'puesta', u: 0, lat: 0, vu: 0,
      U: new Float32Array(m), LAT: new Float32Array(m), Z: new Float32Array(m), GIRO: new Float32Array(m), CAB: new Float32Array(m), F: new Uint8Array(m) });      // F: 0 en su sitio, 1 suelta encima, 2 en el aire o en el suelo
  }
  return L.length ? L : null;
}
// lat: metros a la izquierda del sentido +. Todo se lleva en la vía (u, lat) y en alto sobre la calzada.
export function pasoCargas(C, A, t, k, eventos, una, choca) {
  const N = 5, h = DT / N;
  for (const c of C) {
    const a = c.a, s = a.dir, q = c.q, vA = a.v, lA = -s * a.der;
    if (c.fase === 'atada' || c.fase === 'puesta') {
      c.u = a.u + s * c.x; c.lat = lA + s * c.y; c.vu = vA;
      if (c.fase === 'puesta') {
        const mu = q.mu ?? 0.32;
        if (q.vuela && t >= (typeof q.vuela.t === 'number' ? q.vuela.t : a.ocurrido[q.vuela.tras] ?? 1e9)) { c.fase = 'vuela'; c.vz = q.vuela.vz ?? 3.4; c.vy = (q.lat || 0); c.vg = q.gira ?? 1.4; c.vc = 2.6; una(t, a, 'cargaSuelta', true); }
        else if (a.choque >= 0 || -a.a > mu * G) { if (a.choque >= 0 && a.choque === t) c.vu = a.vPre ?? c.vu; c.fase = 'resbala'; una(t, a, 'cargaSuelta', true); }
      }
    }
    if (c.fase === 'resbala') for (let n = 0; n < N; n++) {      // encima (o dentro): el coche frena y ella sigue; el roce la frena menos que los frenos al coche
      const P = c.dentro ? DENTRO.p : c.P.p, mu = (q.mu ?? 0.32) * 0.8, rel = c.vu - vA; c.vu = Math.max(0, c.vu - (rel > 0.02 ? mu * G * (c.z > altoPerfil(P, c.x) + 0.03 ? 0.05 : 1) * h : rel < -0.02 ? -mu * G * h : 0));
      c.x += rel * h; c.y += c.vy * h;
      const sup = altoPerfil(P, c.x + (c.dentro ? 0 : Math.min(0.2, c.L * 0.1))); c.vz -= G * h; c.z += c.vz * h;
      const fuera = !c.dentro && c.x > c.P.baca[1]; if (fuera) { if (!c.sale) { c.sale = true; c.vy = q.lat ?? 0.3; c.vg = q.gira ?? 1.1; c.vc = -(q.cabecea ?? 1.4); } c.giro += c.vg * h; c.cab = Math.max(-0.62, c.cab + c.vc * h); }
      if (c.z < sup) { c.z = sup; c.vz = Math.abs(c.vz) > 1.2 && !c.dentro ? -c.vz * 0.22 : 0; }
      if (c.dentro) {
        const tope = DENTRO.luna - c.L / 2; if (c.x > tope) { if (rel > 1) una(t, a, 'cargaGolpea', true, { kmh: Math.round(rel * 3.6) }); c.x = tope; c.vu = vA - Math.max(0, rel) * 0.18; c.vz = Math.min(1.6, rel * 0.2); c.vg = 0.9; }
        if (Math.abs(rel) > 0.4) { c.giro += (c.vg || 0.25) * h; c.cab += (c.x > -0.3 ? -0.9 : 0) * h * (c.cab > -0.7 ? 1 : 0); }
      }
      c.u = a.u + s * c.x; c.lat = lA + s * c.y;
      if (!c.dentro && c.x - c.L * 0.35 > c.P.morro) { c.fase = 'cae'; c.vy = (c.vy || 0) * 1; break; }
    }
    else if (c.fase === 'vuela') for (let n = 0; n < N; n++) {      // se la lleva el aire: se frena de golpe respecto al coche y cae detrás dando vueltas
      const kD = q.vuela.aire ?? 0.045; c.vu = Math.max(0, c.vu - kD * c.vu * c.vu * h); c.vz = Math.max(-4.5, c.vz - G * 0.62 * h); c.u += s * c.vu * h; c.lat += s * c.vy * h; c.z += c.vz * h; c.giro += c.vg * h; c.cab += c.vc * h;
      if (c.z <= 0) { c.z = 0; c.fase = 'cae'; c.vz = 0; }
    }
    if (c.fase === 'cae') for (let n = 0; n < N; n++) {
      const muS = q.muSuelo ?? 0.5; c.vz -= G * h; c.z += c.vz * h; c.u += s * c.vu * h; c.lat += s * c.vy * h; c.giro += c.vg * h; c.cab += c.vc * h;
      if (c.z <= 0) {
        una(t, a, 'cargaCae', true, { m: 0 }); c.z = 0; c.vz = c.vz < -1.4 ? -c.vz * 0.24 : 0; const v0 = hyp(c.vu, c.vy);
        if (v0 > 0.05) { const f = Math.max(0, v0 - muS * G * h) / v0; c.vu *= f; c.vy *= f; c.vg *= 1 - 1.1 * h; } else { c.vu = c.vy = c.vg = 0; una(t, a, 'cargaPara', true); }
        c.vc = 0; const giros = Math.round(c.cab / Math.PI) * Math.PI; c.cab += (giros - c.cab) * Math.min(1, h * 9);
      }
      // el propio coche la alcanza: la lleva por delante
      const dx = (c.u - a.u) * s, tope = c.P.morro + c.L / 2; if (dx > 0 && dx < tope && c.z < 0.7 && Math.abs(c.lat - lA) < a.W2 + c.W / 2 - 0.1) { c.u = a.u + s * tope; c.vu = Math.max(c.vu, a.v); }
      for (const o of A) {      // y otro que se la encuentra
        if (o === a || o.fin || o.choque >= 0 || c.z > 0.6 || o.v < 1.5) continue; const d = Math.abs(o.u - c.u), l = Math.abs(-o.dir * o.der - c.lat);
        if (d < o.Lf + c.L / 2 && l < o.W2 + c.W / 2 - 0.05) choca(o, c, t);
      }
    }
    c.U[k] = c.u; c.LAT[k] = c.lat; c.Z[k] = c.z; c.GIRO[k] = c.giro; c.CAB[k] = c.cab; c.F[k] = c.fase === 'atada' || c.fase === 'puesta' ? 0 : c.fase === 'resbala' ? 1 : 2;
  }
}

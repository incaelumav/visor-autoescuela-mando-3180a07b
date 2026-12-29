// tras_golpe.js — lo que pasa DESPUÉS: cómo se aplastan, se empujan, giran y se paran los vehículos tras un golpe, la caída de una moto y el
// vuelco de un coche. Sin three.js (vale en Node). Lo llama app.js al calcular, en todas las escenas que acaban en golpe (las demás no cambian).
// Una escena se queda como estaba, con los vehículos parados en el sitio del golpe, si lleva «tras: false» o está en SIN_TRAS.
//
//   trasGolpe(sim, esc) añade sim.tras = { t0, fin, golpes, estado(a, t), postura(id, t), mellas(id), … }
//   estadoTras(sim, a, t) es el estado() de sim.js, que desde t0 pregunta a sim.tras. app.js lo usa en lugar de estado(): así la cámara, los
//   nombres, el plano del mando y las ventanas pequeñas ven lo mismo sin saber nada de esto.
//
// Cómo lo hace (SUPUESTOS NUESTROS, orientativos; las cifras de la ficha «El golpe» salen de choque.js con las mismas cuentas):
//  · CHOQUE: sin rebote. Los dos acaban con la velocidad común (masa por velocidad), no de repente sino mientras se aplasta la chapa: dura lo que
//    tardan en recorrer lo que se hunden. Si el empuje no pasa por el centro, el vehículo gira. Después patinan hasta pararse con el rozamiento del
//    firme. Quien solo ha notado un roce se queda con el control y frena por su carril. Quien no ha chocado y está atento frena un segundo después.
//    En un toque los conductores conservan el control: cada uno sigue su recorrido y se para. Los remolques van detrás de su enganche. Los bordillos,
//    las medianas, los quitamiedos y la isleta de la glorieta (bordes) frenan a quien se va contra ellos: nadie llega a árboles ni fachadas.
//  · PERSONAS Y ANIMALES: no se enseña el golpe. Si el vehículo les llega a más de 15 km/h, en el último medio segundo se echan a un lado y caen (un
//    jinete se aparta sin caer); si llega más despacio, caen en el sitio. Es una decisión de dibujo: las cuentas de la ficha son las del golpe.
//  · TREN: la escena se corta en el instante anterior.
//  · CAÍDA (actor con pierde: 'caida'): empieza en el suceso «saleVia» de tramos.js, o sea, cuando la curva pide más agarre del que da el firme.
//    La moto se tumba hacia dentro de la curva y las dos cosas siguen rectas: la moto resbala más (metal) y el motorista menos (ropa).
//  · VUELCO (pierde: 'vuelco'): igual, pero el coche se cruza por un volantazo y entra de lado en la cuneta. Si vuelca o no, NO está escrito: sale de
//    mover un cuerpo rígido con su ancho de vía, su centro de gravedad y el agarre del suelo (seccion). En llano y sobre asfalto, un turismo patina
//    y no vuelca; con las ruedas clavadas en la tierra, sí. prueba_choques.mjs lo comprueba.  pierde: 'recto' = se sale sin volantazo.
// PENDIENTE DE REVISAR POR UN PROFESOR DE AUTOESCUELA.
import { trasAgua, riadaDe } from './flota.js?v=878f00c0b1';
import { estado, pos, TIPOS, DT, wrap } from './sim.js?v=878f00c0b1';
import { MASAS, FIJOS, hundido } from './choque.js?v=878f00c0b1';
import { caidaMoto } from './caida_moto.js?v=878f00c0b1';      // la caída de una moto con el cuerpo de quien la lleva (actor.caida)
import { hayAMano, trasBarrera } from './barreras.js?v=878f00c0b1';      // el coche que da contra una valla que se deforma (actor.aMano)

const G = 9.81, hyp = Math.hypot, lim = (x, a, b) => Math.max(a, Math.min(b, x)), suave = x => { x = lim(x, 0, 1); return x * x * (3 - 2 * x); };
const PASO = 0.005, GUARDA = 0.01;            // paso de la cuenta y cada cuánto se guarda (en segundos)
const DOS = ['moto', 'ciclomotor', 'ciclista', 'patinete'], esPersona = t => ['peaton', 'peaton_perro', 'silla_ruedas'].includes(t) || t === 'jinete' || DOS.includes(t);
// Rozamientos supuestos al resbalar tumbado. Una moto sobre asfalto: los ensayos publicados van de 0,3 a 0,6 (recopilación de segunda mano).
export const ROCE = { motoTumbada: 0.4, motoTierra: 0.55, ropa: 0.6, ropaTierra: 0.7, chapa: 0.5, ruedaClavada: 2 };
// Perfil que dibuja suelo_tramo.js fuera de lo pavimentado: metros desde el borde y altura (berma, cuneta y campo).
const PD = [0, 1.2, 2.6, 4, 6.5, 11, 16, 22], PH = [0, -0.05, -0.22, -0.21, -0.32, -0.34, -0.35, -0.38];
export const perfil = d => { if (d <= 0) return 0; if (d >= 22) return -0.38; let k = 1; while (PD[k] < d) k++; return PH[k - 1] + (PH[k] - PH[k - 1]) * (d - PD[k - 1]) / (PD[k] - PD[k - 1]); };
// Cómo se apoya un vehículo que tiene ruedas fuera de lo pavimentado: cuánto baja y cuánto se ladea según el suelo que hay bajo cada una (null: en llano).
export function apoyo(g, x, y, h, L, W) {
  if (!g || !g.ulDe || !g.pavDer || g.acera > 0) return null;
  const c = Math.cos(h), s = Math.sin(h), a = L * 0.31, b = W * 0.43, z = [[a, b], [a, -b], [-a, b], [-a, -b]].map(([u, l]) => { const [q, d] = g.ulDe(x + c * u - s * l, y + s * u + c * l); return perfil(Math.max(d - g.pavDer(q, 1), g.auto ? 0 : -d - g.pavDer(q, -1))); });
  if (!z.some(v => v < -0.002)) return null;
  return { sube: (z[0] + z[1] + z[2] + z[3]) / 4, alabeo: Math.atan((z[0] + z[2] - z[1] - z[3]) / (4 * b)), cabeceo: Math.atan((z[0] + z[1] - z[2] - z[3]) / (4 * a)) };      // izquierda: +
}

export function estadoTras(sim, a, t) {
  const T = sim.tras; if (T && (t >= T.t0 || (T.pre && t >= T.pre[a.d.id]))) { const e = T.estado(a, t); if (e) return e; }
  const e = estado(sim, a, t); if (T && T.antes && t > T.antes && e.chocado !== true) { const v = T.vAntes(a.d.id); if (v != null) e.v = v; }      // en el último cuadro antes de tocarse, el motor ya los da por parados
  return e;
}

// ---------- rectángulos ----------
const esq = c => { const u = Math.cos(c.h), v = Math.sin(c.h), a = c.L / 2, b = c.W / 2; return [[c.x + u * a - v * b, c.y + v * a + u * b], [c.x - u * a - v * b, c.y - v * a + u * b], [c.x - u * a + v * b, c.y - v * a - u * b], [c.x + u * a + v * b, c.y + v * a - u * b]]; };
// cuánto se meten uno en otro y hacia dónde hay que apartar a P (null si no se tocan)
export function mete(P, Q) {
  const A = esq(P), B = esq(Q); let m = 1e9, nx = 0, ny = 0;
  for (const h of [P.h, P.h + Math.PI / 2, Q.h, Q.h + Math.PI / 2]) {
    const x = Math.cos(h), y = Math.sin(h); let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9;
    for (const q of A) { const v = q[0] * x + q[1] * y; a0 = Math.min(a0, v); a1 = Math.max(a1, v); } for (const q of B) { const v = q[0] * x + q[1] * y; b0 = Math.min(b0, v); b1 = Math.max(b1, v); }
    const d1 = b1 - a0, d2 = a1 - b0; if (d1 <= 0 || d2 <= 0) return null;
    if (d1 < m) { m = d1; nx = x; ny = y; } if (d2 < m) { m = d2; nx = -x; ny = -y; }
  }
  return { m, nx, ny };
}
// el trozo común de los dos rectángulos (polígono)
function comun(P, Q) {
  let R = esq(P); const B = esq(Q);
  for (let i = 0; i < 4 && R.length; i++) {
    const a = B[i], b = B[(i + 1) % 4], den = q => (b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0]), S = [];
    R.forEach((p, j) => { const q = R[(j + 1) % R.length], dp = den(p), dq = den(q); if (dp >= 0) S.push(p); if (dp * dq < 0) { const t = dp / (dp - dq); S.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } });
    R = S;
  }
  return R;
}
const aLocal = (c, x, y) => { const u = Math.cos(c.h), v = Math.sin(c.h), dx = x - c.x, dy = y - c.y; return [dx * u + dy * v, -dx * v + dy * u]; };
// La mella de P: por qué cara, dónde, cómo de ancha y hacia dónde, en su marco (x delante, z a su derecha), con el trozo que comparte con Q.
function mella(P, Q, urx, ury, hondo, t0, t1, poste) {
  const pol = comun(P, Q); if (pol.length < 3) return null;
  const L = pol.map(p => aLocal(P, p[0], p[1])), c = Math.cos(P.h), s = Math.sin(P.h), ux = urx * c + ury * s, uy = -urx * s + ury * c, U = hyp(ux, uy) || 1;
  const xs = L.map(p => p[0]), ys = L.map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const caras = [[1, 0, P.L / 2 - x0], [-1, 0, x1 + P.L / 2], [0, 1, P.W / 2 - y0], [0, -1, y1 + P.W / 2]].filter(f => (ux * f[0] + uy * f[1]) / U < -0.1).sort((a, b) => a[2] - b[2]);
  const f = caras[0]; if (!f) return null;
  const deLargo = f[0] !== 0, ancho = Math.max(poste ? 0.25 : 0.35, deLargo ? y1 - y0 : x1 - x0), tang = lim((deLargo ? uy : ux) / U, -0.6, 0.6) * 0.45;
  const px = deLargo ? f[0] * P.L / 2 : (x0 + x1) / 2, py = deLargo ? (y0 + y1) / 2 : f[1] * P.W / 2;
  return { px, pz: -py, nx: -f[0] || 0, nz: f[1] || 0, tx: deLargo ? 0 : tang, tz: deLargo ? -tang : 0, ancho, hondo, t0, t1, poste: !!poste };
}

// ---------- vuelco: la sección del coche, vista desde atrás ----------
// Medidas supuestas: b = media vía, hg = altura del centro de gravedad, k2 = radio de giro al cuadrado. b / hg es el «factor de estabilidad» que
// usa la NHTSA de EE. UU.: cuanto mayor, menos vuelca. Mientras el agarre lateral sea menor que ese número, el coche patina antes de levantarse.
export const SECCION = {
  turismo: { b: 0.76, hg: 0.54, k2: 0.36, ancho: 0.9, alto: 1.46, techo: 0.62 },
  policia: { b: 0.76, hg: 0.54, k2: 0.36, ancho: 0.9, alto: 1.46, techo: 0.62 },
  furgo: { b: 0.82, hg: 0.85, k2: 0.6, ancho: 1, alto: 2.5, techo: 0.85 },
};
// Velocidad de lado (m/s) a partir de la cual vuelca si las ruedas se clavan de golpe: la energía de giro que le queda tiene que subir el centro de
// gravedad hasta ponerlo encima de las ruedas. (Cuerpo rígido, tropiezo perfecto: es el caso más desfavorable.)
export function vVuelco(tipo) { const S = SECCION[tipo] || SECCION.turismo, r2 = S.b ** 2 + S.hg ** 2; return Math.sqrt(2 * G * (Math.sqrt(r2) - S.hg) * (S.k2 + r2)) / S.hg; }
// Mueve la sección con velocidad de lado v0. suelo(q) → { z, mu, blando }: altura y agarre del suelo a q metros hacia el lado al que resbala.
// Devuelve una lista de { q, z, th } cada GUARDA segundos (q y z del centro de gravedad; th = lo que ha girado) y los toques de la carrocería.
export function seccion(tipo, v0, suelo, tMax = 9) {
  const S = SECCION[tipo] || SECCION.turismo, dt = 0.0005, cada = Math.round(GUARDA / dt), P = [];
  for (const s of [-1, 1]) P.push([s * S.b, -S.hg, 1, 'rueda']);
  for (const s of [-1, 1]) P.push([s * S.ancho, 0.36 - S.hg, 0, 'costado'], [s * S.ancho, 0.62 * S.alto - S.hg, 0, 'costado'], [s * S.techo, S.alto - S.hg, 0, 'techo']);
  let q = 0, z = S.hg + suelo(0).z - G / 2 / 130, th = 0, vq = v0, vz = 0, w = 0, quieto = 0; const L = [], toques = [], visto = {};
  for (let i = 0; i * dt < tMax; i++) {
    if (i % cada === 0) { L.push({ q, z, th, vq, w }); if (Math.abs(vq) < 0.06 && Math.abs(w) < 0.06 && Math.abs(vz) < 0.06) { if (++quieto > 25) break; } else quieto = 0; }
    let aq = 0, az = -G, al = 0; const c = Math.cos(th), s = Math.sin(th);
    for (const p of P) {
      const rx = p[0] * c + p[1] * s, rz = -p[0] * s + p[1] * c, px = q + rx, pz = z + rz; if (pz > 0.001) continue; const E = suelo(px), hondo = E.z - pz; if (hondo <= 0) continue;      // th > 0: gira hacia el lado al que resbala
      const vx = vq + w * rz, vy = vz - w * rx, rueda = p[2] === 1, kn = rueda ? 130 : 900, cn = rueda ? 9 : 34;
      const N = Math.max(0, kn * hondo - cn * vy), mu = rueda ? (Math.abs(th) < 1.2 ? E.mu : 0.6) : E.blando ? ROCE.chapa + 0.1 : ROCE.chapa, F = -mu * N * Math.tanh(vx / 0.25);
      aq += F; az += N; al += (F * rz - N * rx) / S.k2;
      if (!rueda && !visto[p[0] + p[3]]) { visto[p[0] + p[3]] = 1; toques.push({ t: i * dt, lado: Math.sign(p[0]), que: p[3] }); }
    }
    vq += aq * dt; vz += az * dt; w += al * dt; q += vq * dt; z += vz * dt; th += w * dt;
  }
  return { S, L, toques, vuelca: L.some(p => Math.abs(p.th) > 1.2) };
}

// ---------- hasta dónde se puede ir: bordillos, medianas, quitamiedos, túnel e isleta de la glorieta ----------
// bordes(g, rutas) → f(x, y): [metros que ese punto se ha salido (negativo o cero: está dentro), nx, ny hacia dentro, dureza], o null si no hay nada
// que lo impida (una carretera con cuneta). dureza 1 = barrera, 0 = bordillo (el morro vuela por encima un poco antes de que toque la rueda).
// Sale solo de la geometría de la escena; es la forma simplificada de lo que dibujan suelo.js, suelo_cruce.js y suelo_tramo.js.
export function bordes(g, rutas = []) {
  if (g.tipo === 'cruce') {
    const M = 0.5, C = [1, 0, -1, 0], Z = [0, 1, 0, -1];
    return (x, y) => {
      let k = 0; for (; k < 3; k++) { const p = x * C[k] + y * Z[k], q = -x * Z[k] + y * C[k]; if (p >= 0 && q >= 0) break; }
      const k1 = (k + 1) % 4, p = x * C[k] + y * Z[k], q = -x * Z[k] + y * C[k], a = g.hw[k] + M, b = g.hw[k1] + M, sale = (d, np, nq) => [d, np * C[k] - nq * Z[k], np * Z[k] + nq * C[k], 0];
      if (!g.hay(k1)) return sale(q - a, 0, -1); if (!g.hay(k)) return sale(p - b, -1, 0);
      const cp = g.hw[k1] + g.rc, cq = g.hw[k] + g.rc, r = g.rc - M;
      if (p < cp && q < cq) { if (p <= b || q <= a) return sale(Math.max(-1, Math.min(p - b, q - a)), 0, -1); const u = p - cp, v = q - cq, d = hyp(u, v) || 1; return sale(r - d, u / d, v / d); }
      return p - b < q - a ? sale(p - b, -1, 0) : sale(q - a, 0, -1);
    };
  }
  if (g.tipo === 'glorieta') {
    const bE = g.med + g.nEnt * g.w + 0.5, bS = g.med + g.nSal * g.w + 0.5, Re = g.Rout + 0.5, Ri = g.R0 - 0.3, mi = Math.max(0.3, g.med - 0.3);
    return (x, y) => {
      const r = hyp(x, y) || 1e-6; let m = [r - Re, -x / r, -y / r, 0]; if (r < Ri + 1) { m = [Ri - r, x / r, y / r, 0]; if (!g.partida || m[0] <= 0) return m; } else if (m[0] <= 0) return m;      // glorieta partida: por el centro pasa una avenida o un tranvía, y también es calzada
      const k = Math.round(Math.atan2(y, x) / (Math.PI / 2)), c = Math.round(Math.cos(k * Math.PI / 2)), s = Math.round(Math.sin(k * Math.PI / 2)), a = x * c + y * s, b = -x * s + y * c, sg = b < 0 ? -1 : 1, d = Math.abs(b) - (b > 0 ? bE : bS);
      if (a > g.Rout + 1.2 && Math.abs(b) < mi) return [mi - Math.abs(b), -s * sg, c * sg, 0];      // la isleta que separa la entrada de la salida
      if (r >= Ri + 1 && d < m[0]) m = [d, s * sg, -c * sg, 0]; if (m[0] <= 0) return m;
      for (const ru of rutas) for (let i = 0; i < ru.nS; i += 4) { const u = ru.X[i] - x, v = ru.Y[i] - y, z = hyp(u, v); if (z - 1.9 < m[0]) m = [z - 1.9, u / (z || 1), v / (z || 1), 0]; }      // la boca se abre en curva: por donde pasa alguien hay asfalto
      return m;
    };
  }
  const urb = g.urb, auto = g.lat0 > 0.5, T = g.tunel, curva = (u, s) => (g.curvas || []).some(q => q.radio <= 350 && (q.lado === 'izq') === (s > 0) && u > q.u0 - 16 && u < q.u1 + 16 && !(g.obstaculos || []).some(o => o.lado === s && Math.abs(o.u - (q.u0 + q.u1) / 2) < (q.u1 - q.u0) / 2 + 16));
  return (x, y) => {
    const [u, l] = g.ulDe(x, y), e = g.eje(u), izq = -(x - e[0]) * Math.sin(e[2]) + (y - e[1]) * Math.cos(e[2]), s = izq > 0 ? -1 : 1, nx = -Math.sin(e[2]) * s, ny = Math.cos(e[2]) * s;      // (nx, ny): hacia el eje
    if (auto && l < g.lat0 + 1) return [0.3 - l, -nx, -ny, 1];
    const pav = g.pavDer(u, s); if (T && u > T.u0 - 2 && u < T.u1 + 2) return [l - pav - 0.5, nx, ny, 1];
    if (urb) return [l - pav - 0.25, nx, ny, 0]; if (g.estrecho && g.estrecho.puente && u > g.estrecho.u0 && u < g.estrecho.u1) return [l - pav, nx, ny, 1];
    return curva(u, s) ? [l - pav - (g.acera || 0) - 0.65, nx, ny, 1] : null;
  };
}

// ---------- lo principal ----------
// Escenas que acaban en golpe y se quedan como estaban, con el motivo.
export const SIN_TRAS = {};
export function trasGolpe(sim, esc) {
  if (!esc || esc.tras === false || SIN_TRAS[esc.id]) return sim;
  if (riadaDe(sim, esc)) return trasAgua(sim, esc);      // el agua se lleva los coches (flota.js)
  if (sim.actores.some(a => a.d.caida)) return caidaMoto(sim, esc, choca, perfil);
  if (hayAMano(sim)) return trasBarrera(sim, esc);
  const ev = sim.eventos.find(e => e.tipo === 'choque'), pi = sim.actores.find(a => a.d.pierde), ep = pi && sim.eventos.find(e => e.tipo === 'saleVia' && e.id === pi.d.id);
  if (ep && (!ev || ep.t < ev.t)) return pierde(sim, pi, ep);
  if (ev && ev.con === 'tren') { sim.dur = Math.max(0, ev.t - 2 * DT); sim.eventos = sim.eventos.filter(e => e.t <= sim.dur); return sim; }      // contra un tren no se enseña nada: se para justo antes
  return ev ? choca(sim, ev) : sim;
}

const LEVE = 12;                               // km/h de cambio de velocidad hasta los que se conserva el control (supuesto)
const AIRE = 0.45, AVISO = 15 / 3.6;           // con cuánto tiempo se aparta quien va a pie, y desde qué velocidad del vehículo (m/s)
function choca(sim, ev) {
  const g = sim.g, mu = g.mu || 0.75, OBS = (g.obstaculos || []).flatMap(o => (o.piezas || []).map(q => ({ o, x: q.x, y: q.y, h: q.h, L: q.L, W: q.W, vx: 0, vy: 0, w: 0, fijo: true, m: Infinity, F: FIJOS[o.tipo] || { poste: true } })));
  const recta = (a, t) => { const e = estado(sim, a, t), R = [{ x: e.x, y: e.y, h: e.h, L: a.T.L, W: a.T.W }]; if (e.rem) R.push({ x: e.rem[0], y: e.rem[1], h: e.rem[2], L: a.T.rem.L, W: a.T.rem.W }); return R; };
  const pega = (R, Q) => R.some(p => Q.some(q => mete(p, q)));
  // --- el instante exacto en que se tocan (el motor mira cada 0,05 s, y en ese tiempo dos coches de frente se meten dos metros uno en otro) ---
  const A = sim.actores.find(a => a.d.id === ev.id), B = sim.actores.find(a => a.d.id === ev.con); if (!A) return sim;
  const toca = t => (B ? pega(recta(A, t), recta(B, t)) : OBS.some(o => o.o.id === ev.con && pega(recta(A, t), [o])));
  let t0 = ev.t; if (toca(ev.t)) { let a = Math.max(0, ev.t - DT), b = ev.t; if (!toca(a)) { for (let i = 0; i < 18; i++) { const m = (a + b) / 2; if (toca(m)) b = m; else a = m; } t0 = b; } }
  const kA = Math.max(0, Math.ceil(t0 / DT - 1e-6) - 1), antes = kA * DT;      // último instante guardado antes de tocarse: de ahí se coge la velocidad
  // --- los cuerpos ---
  const C = sim.actores.map(a => {
    const e = estado(sim, a, t0), v = a.V[Math.min(kA, sim.nT - 1)] || 0, tipo = a.d.tipo, p0 = estado(sim, a, antes), p1 = estado(sim, a, Math.max(0, antes - DT)), mov = hyp(p0.x - p1.x, p0.y - p1.y) / DT, cr = Math.abs(v) > 0.2 && mov > 0.1 ? Math.atan2(p0.y - p1.y, p0.x - p1.x) : e.h + (v < 0 ? Math.PI : 0), an = (TIPOS[tipo] && TIPOS[tipo].clase) === 'animal';
    const c = { a, id: a.d.id, tipo, x: e.x, y: e.y, h: e.h, L: a.T.L, W: a.T.W, vx: Math.cos(cr) * Math.abs(v), vy: Math.sin(cr) * Math.abs(v), w: 0, m: MASAS[tipo] || 1400, k2: (a.T.L ** 2 + a.T.W ** 2) / 12, persona: esPersona(tipo) || an, blando: an || (esPersona(tipo) && tipo !== 'moto' && tipo !== 'ciclomotor'), sinCaer: tipo === 'jinete',
      libre: false, s: e.s, v: Math.abs(v), v0: v, sg: v < -0.05 ? -1 : 1, dv: 0, tG: null, T: [], mellas: [], rem: null, R: a.T.L / 2 };
    if (e.rem) { const R = a.T.rem; c.rem = { L: R.L, W: R.W, x: e.rem[0], y: e.rem[1], h: e.rem[2], k: R.L / 2 - R.del, eng: R.eng, eje: R.eje, hx: e.x - Math.cos(e.h) * R.eng, hy: e.y - Math.sin(e.h) * R.eng }; c.R = R.L + a.T.L; }
    c.cajas = c.rem ? [c, c.rem] : [c]; return c;
  });
  for (const o of OBS) { o.cajas = [o]; o.R = Math.max(o.L, o.W) / 2; }
  const tira = c => { const r = c.rem; if (!r) return; const hx = c.x - Math.cos(c.h) * r.eng, hy = c.y - Math.sin(c.h) * r.eng, d = hyp(hx - r.hx, hy - r.hy); if (d > 1e-7) { r.h += d / r.eje * Math.sin(wrap(Math.atan2(hy - r.hy, hx - r.hx) - r.h)); r.hx = hx; r.hy = hy; } r.x = hx - Math.cos(r.h) * r.k; r.y = hy - Math.sin(r.h) * r.k; };      // el remolque sigue a su enganche, como en sim.js
  const roza = (p, q) => { let m = null; for (const a of p.cajas) for (const b of q.cajas) { const k = mete(a, b); if (k && (!m || k.m > m.m)) { m = k; m.a = a; m.b = b; } } return m; };      // el contacto más hondo entre dos cuerpos
  const borde = bordes(g, sim.actores.map(a => a.ru)), pide = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
  const salido = q => { let m = null; for (const [a, b] of pide) { const u = Math.cos(q.h), v = Math.sin(q.h), f = borde(q.x + u * a * q.L / 2 - v * b * q.W / 2, q.y + v * a * q.L / 2 + u * b * q.W / 2); if (f && (!m || f[0] > m[0])) m = f; } return m; };
  for (const c of C) for (const q of c.cajas) { const f = salido(q); q.base = f ? Math.max(0, f[0]) : 0; }      // lo que ya se salía antes del golpe (quien sale de un garaje, un remolque que recorta…)
  const golpes = [], pares = new Map(), clave = (p, q) => [p.id, q.fijo ? q.o.id : q.id].sort().join('|'), eventos = [], pre = {};
  const suelta = (c, t) => { if (!c.libre && !c.fijo) { c.libre = true; c.tG = t; } };
  // --- quien va a pie, en bici o es un animal se echa a un lado antes de que llegue el vehículo V ---
  const aparta = (c, V, ts, x, y, solo) => {      // solo: se aparta a tiempo y no cae
    const vr = hyp(V.vx, V.vy) || 1, ux = V.vx / vr, uy = V.vy / vr, H = hyp(c.vx, c.vy), dh = c.h - Math.atan2(uy, ux), ext = (Math.abs(Math.sin(dh)) * c.L + Math.abs(Math.cos(dh)) * c.W) / 2, fila = V.cajas[0], lat = -(x - fila.x) * uy + (y - fila.y) * ux + 0.45 * (-c.vx * uy + c.vy * ux); let mejor = null;
    for (const s of [1, -1]) {      // a la izquierda o a la derecha del vehículo: por donde haya menos y no estorbe nadie
     for (const mas of [0, 0.9, 1.8]) {
      const D = Math.max(0, V.W / 2 + ext + 0.35 - s * lat) + mas, px = x - uy * s * D + c.vx * 0.5, py = y + ux * s * D + c.vy * 0.5, hueco = { x: px - uy * s * 0.4, y: py + ux * s * 0.4, h: Math.atan2(uy, ux), L: c.L + 1.6, W: Math.max(1.6, 2 * ext) }; let n = D - 0.3 * Math.sign(s * (-c.vx * uy + c.vy * ux));
      for (const o of [...C, ...OBS]) if (o !== c && o !== V) for (const q of o.ap ? [{ ...o, x: o.ap.fx, y: o.ap.fy }] : o.cajas) if (mete(hueco, q)) n += 5; if (!mejor || n < mejor.n - 1e-9) mejor = { n, s, D, px, py };
     }
    }
    const lx = -uy * mejor.s, ly = ux * mejor.s, der = lx * Math.sin(c.h) - ly * Math.cos(c.h);
    c.ap = { ts, x, y, vx: c.vx, vy: c.vy, H, lx, ly, D: mejor.D, fx: mejor.px, fy: mejor.py }; if (solo) c.sinCaer = true; c.lado = Math.abs(der) > 0.35 ? (der >= 0 ? 1 : -1) : ux * Math.sin(c.h) - uy * Math.cos(c.h) >= 0 ? 1 : -1; suelta(c, ts); c.tG = ts; if (ts < t0) pre[c.id] = ts;      // cae hacia fuera; si va cruzando, hacia donde va el vehículo
  };
  const enAire = (c, t) => { const p = c.ap, d = Math.max(0, t - p.ts), k = suave(d / (AIRE * 1.05)), f = p.H > 0.05 ? Math.min(d, 0.9) - Math.min(d, 0.9) ** 2 / 1.8 : 0; return [p.x + p.vx * f + p.lx * p.D * k, p.y + p.vy * f + p.ly * p.D * k]; };      // lo que llevaba se le pasa en 0,9 s
  // empieza un golpe entre P y Q (Q puede ser un obstáculo): cambio de velocidad de cada uno y en cuánto tiempo
  const golpea = (P, Q, t, K) => {
    const ux = Q.vx - P.vx, uy = Q.vy - P.vy, vr = hyp(ux, uy); let dP, dQ = [0, 0];
    const cP = K ? K.a : P, cQ = K ? K.b : Q;      // las cajas que se tocan (la tractora o el remolque)
    if (Q.fijo) {
      if (Q.F.poste || Math.min(Q.L, Q.W) > 0.8 * Math.max(Q.L, Q.W)) dP = [-P.vx, -P.vy];
      else { const n = mete(P, Q), vn = n ? Math.max(0, -(P.vx * n.nx + P.vy * n.ny)) : 0; dP = n ? [n.nx * vn, n.ny * vn] : [-P.vx, -P.vy]; }
    } else { const M = P.m + Q.m, cx = (P.m * P.vx + Q.m * Q.vx) / M, cy = (P.m * P.vy + Q.m * Q.vy) / M; dP = [cx - P.vx, cy - P.vy]; dQ = [cx - Q.vx, cy - Q.vy]; }
    const dvP = hyp(...dP) * 3.6, dvQ = hyp(...dQ) * 3.6, hP = P.persona ? 0 : hundido(dvP, P.m, Q.fijo ? null : Q.m, Q.fijo && Q.F.poste), hQ = Q.fijo || Q.persona ? 0 : hundido(dvQ, Q.m, P.m);
    const debil = !Q.fijo && P.persona !== Q.persona ? (P.persona ? P : Q) : null, coche = debil === P ? Q : P, seAparta = debil && debil.ap; if (debil) coche.frena = true;      // a quien va a pie el coche no lo empuja: se ha echado a un lado, y el coche frena a fondo
    if (debil && !seAparta) { const q = debil === P ? dP : dQ; q[0] *= debil.tipo === 'moto' ? 1 : 0.8; q[1] *= debil.tipo === 'moto' ? 1 : 0.8; } if (seAparta) { const q = debil === P ? dP : dQ; q[0] = q[1] = 0; }
    const D = Math.max(0.03, hP + hQ), dur = lim(2 * D / Math.max(0.5, vr), 0.02, 0.16);
    const pol = comun(cP, cQ); let x = (cP.x + cQ.x) / 2, y = (cP.y + cQ.y) / 2; if (pol.length) { x = pol.reduce((s, p) => s + p[0], 0) / pol.length; y = pol.reduce((s, p) => s + p[1], 0) / pol.length; }
    const gira = (c, d) => { if (c.fijo || c.persona || seAparta) return 0; const w = ((x - c.x) * d[1] - (y - c.y) * d[0]) / c.k2 * (Q.fijo ? 0.3 : 0.5); return lim(w, -2.6, 2.6); };      // el brazo se queda en parte: mientras se aplasta, la chapa cede
    const k = { P, Q, cP, cQ, t0: t, t1: t + dur, dP, dQ, wP: gira(P, dP), wQ: gira(Q, dQ), hP, hQ, ux, uy, x, y, dvP, dvQ };
    P.dv = Math.max(P.dv, dvP); Q.dv = Math.max(Q.dv || 0, dvQ); suelta(P, t); suelta(Q, t); golpes.push(k); pares.set(clave(P, Q), { golpe: k, deja: 0 });
    if (seAparta) for (const [c, q, h, sx, sy] of [[P, K && K.q, hP, ux, uy], [Q, K && K.q, hQ, -ux, -uy]]) if (!c.persona && h >= 0.03 && q) { const m = mella(c, q, sx, sy, h, t, t + dur); if (m) c.mellas.push(m); }      // la marca en la chapa, por donde le habría dado
    eventos.push({ t, tipo: 'choque', id: P.id, con: Q.fijo ? Q.o.id : Q.id, x: Q.fijo ? Q.x : (P.x + Q.x) / 2, y: Q.fijo ? Q.y : (P.y + Q.y) / 2, ...(Q.fijo ? { fijo: Q.o.tipo } : {}) });
  };
  { const P = C.find(c => c.id === ev.id), Q = B ? C.find(c => c.id === ev.con) : OBS.filter(o => o.o.id === ev.con).sort((p, q) => hyp(p.x - ev.x, p.y - ev.y) - hyp(q.x - ev.x, q.y - ev.y))[0]; if (!P || !Q) return sim;
    const K = roza(P, Q) || {}, d = !Q.fijo && P.persona !== Q.persona ? (P.persona ? P : Q) : null, V = d === P ? Q : P;
    if (d && d.blando && hyp(V.vx, V.vy) > AVISO && V.sg > 0) { K.q = { x: d.x + (V.x - d.x) * 0.08, y: d.y + (V.y - d.y) * 0.08, h: d.h, L: d.L, W: d.W }; const e = estado(sim, d.a, Math.max(0, t0 - AIRE)); aparta(d, V, Math.max(0, t0 - AIRE), e.x, e.y); [d.x, d.y] = enAire(d, t0); }
    golpea(P, Q, t0, K.a || K.q ? { a: K.a || P, b: K.b || Q, q: K.q } : null); }
  // --- movimiento ---
  const fuera = c => { if (g.tipo !== 'tramo') return 0; const [u, l] = g.ulDe(c.x, c.y), e = g.eje(u); return l - g.pavDer(u, -(c.x - e[0]) * Math.sin(e[2]) + (c.y - e[1]) * Math.cos(e[2]) > 0 ? -1 : 1); };
  // hacia dónde lleva el coche quien conserva el control: por su carril en una carretera; por su recorrido en un cruce; en el anillo, siguiendo la curva
  const rumboVia = c => {
    if (g.tipo === 'tramo') { const h = g.eje(g.uDe(c.x, c.y))[2]; return Math.cos(h - c.h) < 0 ? h + Math.PI : h; }
    const h = pos(c.a.ru, c.s + 0.6)[2]; if (g.tipo === 'glorieta' && hyp(c.x, c.y) < g.Rout) { const q = Math.atan2(c.y, c.x) + Math.PI / 2 + 0.02; if (Math.abs(wrap(q - h)) < 0.6) return q; } return h;
  };
  // quien no ha chocado mira si tiene a alguien parado en su camino y frena lo que haga falta
  const estorbo = c => { const m1 = c.v * c.v / 11 + c.v * 0.5 + 3; for (let m = 1.5; m < m1; m += 1.5) { const p = pos(c.a.ru, c.s + m), q = { x: p[0], y: p[1], h: p[2] + (c.sg < 0 ? Math.PI : 0), L: c.L, W: c.W + 0.4 }; for (const o of C) if (o !== c && (o.libre || o.v < 0.5) && hyp(o.x - q.x, o.y - q.y) < o.R + c.L && o.cajas.some(b => mete(q, b))) return m; } return null; };
  const tMax = Math.min(t0 + 10, 40); let t = t0, n = 0, tFin = t0; const guarda = c => { const r = c.rem; c.T.push(c.x, c.y, c.h, c.libre ? hyp(c.vx, c.vy) * (c.dv < LEVE ? c.sg : 1) : c.v * c.sg, c.s, r ? r.h : 0); };
  for (; t <= tMax + 1e-9; n++, t = t0 + n * PASO) {
    if (n % 2 === 0) for (const c of C) guarda(c);
    const activos = new Set(golpes.filter(k => t < k.t1).flatMap(k => [k.P, k.Q])); let mueve = false;
    for (const k of golpes) if (t < k.t1 - 1e-9) {
      const f = Math.min(PASO, k.t1 - t) / (k.t1 - k.t0); k.P.vx += k.dP[0] * f; k.P.vy += k.dP[1] * f; k.P.w += k.wP * f; if (!k.Q.fijo) { k.Q.vx += k.dQ[0] * f; k.Q.vy += k.dQ[1] * f; k.Q.w += k.wQ * f; }
    } else if (!k.hecho) {      // ya se han aplastado: quedan las mellas y lo que se han metido uno en otro
      k.hecho = true; const p = pares.get(clave(k.P, k.Q)), m = roza(k.P, k.Q); p.deja = (m ? m.m : 0) + 0.02; if ((k.P.persona && k.P.ap) || (k.Q.persona && k.Q.ap)) continue;
      if (k.hP >= 0.03 && k.cP === k.P) { const q = mella(k.P, k.cQ, k.ux, k.uy, k.hP, k.t0, k.t1, k.Q.fijo && k.Q.F.poste); if (q) k.P.mellas.push(q); }
      if (k.hQ >= 0.03 && k.cQ === k.Q) { const q = mella(k.Q, k.cP, -k.ux, -k.uy, k.hQ, k.t0, k.t1); if (q) k.Q.mellas.push(q); }
    }
    // a quien va a pie y tiene un coche encima, que se aparte también
    if (n % 10 === 0) for (const V of C) { const v = V.persona ? 0 : hyp(V.vx, V.vy); if (v < AVISO || V.sg < 0) continue; const m = v * (AIRE + 0.1), q = { x: V.x + V.vx / v * m / 2, y: V.y + V.vy / v * m / 2, h: Math.atan2(V.vy, V.vx), L: V.L + m, W: V.W + 0.2 }; for (const c of C) if (c.blando && !c.libre && hyp(c.x - V.x, c.y - V.y) < V.L + m + 2 && mete(q, c)) aparta(c, V, t, c.x, c.y, true); }
    for (const c of C) {
      const a = c.a;
      if (c.ap) { const [x, y] = enAire(c, t); c.vx = (x - c.x) / PASO; c.vy = (y - c.y) / PASO; c.x = x; c.y = y; if (t - c.ap.ts < 1) mueve = true; continue; }
      if (!c.libre) {                          // aún no ha chocado: sigue su recorrido; si está atento, frena un segundo después
        const raw = a.choque >= 0 && t >= a.choque - DT, cerca = hyp(c.x - ev.x, c.y - ev.y) < 90;
        if (a.d.atento !== false && n % 20 === 0) { const m = c.v > 0.3 && hyp(c.x - ev.x, c.y - ev.y) < 90 + c.v * 4 ? estorbo(c) : null; c.pisa = m == null ? 0 : lim(c.v * c.v / 2 / Math.max(0.3, m - 1.5), c.pisa || 3, 0.95 * mu * G); }
        if (c.blando && cerca) c.v = Math.max(0, c.v - 2.5 * PASO);      // quien va a pie y los animales se paran del susto
        else if (c.pisa) c.v = Math.max(0, c.v - c.pisa * PASO);
        else if (a.d.atento !== false && cerca && t > t0 + 1) c.v = Math.max(0, c.v - Math.min(5, 0.8 * mu * G) * PASO); else if (!raw && t < (sim.nT - 2) * DT) c.v = Math.min(cerca && !c.persona ? c.v : 99, Math.abs(estado(sim, a, t).v || 0));
        if (c.v > 0) { c.s += c.v * PASO; const p = pos(a.ru, c.s); c.x = p[0]; c.y = p[1]; c.h = p[2]; tira(c); mueve = mueve || cerca; }
        c.vx = Math.cos(c.h) * c.v * c.sg; c.vy = Math.sin(c.h) * c.v * c.sg; continue;
      }
      const V = hyp(c.vx, c.vy);
      if (!activos.has(c) && (V > 0 || c.w)) {
        if (n % 20 === 0) c.hierba = fuera(c) > 0.5; const m = c.hierba ? Math.min(mu, 0.55) : mu, enPie = !c.persona || (DOS.includes(c.tipo) && !cae(c));
        if (enPie && c.dv < LEVE && V > 0.6) {      // un roce: conserva el control, endereza y frena
          const gir = c.sg < 0 ? Math.PI : 0, dh = lim(wrap(rumboVia(c) - c.h), -0.5, 0.5), v1 = Math.max(0, V - (c.frena ? (t > c.tG + 0.25 ? 0.9 * m * G : 1) : t > c.tG + (c.dv > 4 ? 0.35 : 0.7) ? Math.min(4.2, 0.8 * m * G) : 0.8) * PASO); c.w = 0; c.h += dh * Math.min(1, PASO * (g.tipo === 'tramo' ? 2.2 : 5)); c.s += V * PASO;
          const cr = Math.atan2(c.vy, c.vx), nc = cr + wrap(c.h + gir - cr) * Math.min(1, PASO * 5); c.vx = Math.cos(nc) * v1; c.vy = Math.sin(nc) * v1;
        } else {
          const u = Math.cos(c.h), s = Math.sin(c.h), l = c.vx * u + c.vy * s, q = -c.vx * s + c.vy * u, ml = c.persona ? (c.tipo === 'moto' || c.tipo === 'ciclomotor' ? 0.45 : 0.6) : 0.7 * m, mt = c.persona ? ml : m, V1 = Math.max(V, 0.05), quita = PASO * G;
          const l1 = l - quita * ml * l / V1, q1 = q - quita * mt * q / V1;
          c.vx = l1 * u - q1 * s; c.vy = l1 * s + q1 * u; if (V < quita) c.vx = c.vy = 0; c.s += Math.max(0, l * c.sg) * PASO;
          const fr = m * G * (c.persona ? 0.2 : 1.2) / c.k2 * PASO * (V < 0.05 ? 2 : 1); c.w = Math.abs(c.w) <= fr ? 0 : c.w - Math.sign(c.w) * fr;
        }
      }
      // bordillos y barreras: frenan lo que va contra ellos
      if (n % 4 === 0 && !c.persona) for (const q of c.cajas) {
        const f = salido(q); if (!f) continue; const d = f[0] - q.base - (f[3] ? 0 : 0.35); if (d <= 0) continue;
        if (f[3]) { const vn = -(c.vx * f[1] + c.vy * f[2]), e = Math.min(d, 0.04) * 0.6; if (vn > 0) { c.vx += f[1] * vn; c.vy += f[2] * vn; c.w *= 0.8; } c.x += f[1] * e; c.y += f[2] * e; mueve = mueve || d > 0.05; continue; }      // una barrera no se atraviesa
        if (V <= 0.05 && !c.w) continue;
        const vn = -(c.vx * f[1] + c.vy * f[2]), quita = d > 0.6 ? vn : Math.min(vn, 30 * (0.3 + d * 2) * PASO * 4); if (vn > 0) { c.vx += f[1] * quita; c.vy += f[2] * quita; c.w *= 0.9; } if (d > 0.6) { c.x += f[1] * 0.02; c.y += f[2] * 0.02; }
      }
      c.x += c.vx * PASO; c.y += c.vy * PASO; c.h += c.w * PASO; tira(c); if (hyp(c.vx, c.vy) > 0.03 || Math.abs(c.w) > 0.02) mueve = true;
    }
    // contactos: uno nuevo es otro golpe; los de antes no dejan que se metan más de lo que ya se han aplastado
    for (let i = 0; i < C.length; i++) for (const q of [...C.slice(i + 1), ...OBS]) {
      const p = C[i]; if (!(p.libre || q.libre) || (q.fijo && !p.libre) || hyp(p.x - q.x, p.y - q.y) > p.R + q.R + 2) continue;
      const m = roza(p, q); if (!m || (p.ap && t - p.ap.ts < 1) || (q.ap && t - q.ap.ts < 1)) continue; let par = pares.get(clave(p, q)); if (par && par.golpe && !par.golpe.hecho) continue;
      const vr = -((p.vx - q.vx) * m.nx + (p.vy - q.vy) * m.ny);      // con qué velocidad se acercan
      if (!par) { if (vr > 1.2) { golpea(p, q, t, m); continue; } par = { deja: 0.02 }; pares.set(clave(p, q), par); suelta(p, t); if (!q.fijo) suelta(q, t); }
      const pasa = m.m - par.deja, sobra = pasa * 0.25; if (pasa <= 0) continue;      // poco a poco, para que no dé un tirón
      const ip = p.libre && !p.ap ? 1 / p.m : 0, iq = q.fijo || !q.libre || q.ap ? 0 : 1 / q.m, I = ip + iq; if (!I) continue;
      p.x += m.nx * sobra * ip / I; p.y += m.ny * sobra * ip / I; if (iq) { q.x -= m.nx * sobra * iq / I; q.y -= m.ny * sobra * iq / I; }
      if (vr > 0) { p.vx += m.nx * vr * ip / I; p.vy += m.ny * vr * ip / I; if (iq) { q.vx -= m.nx * vr * iq / I; q.vy -= m.ny * vr * iq / I; } }
    }
    if (mueve) tFin = t; else if (t > t0 + 3) break;
  }
  // --- lo que cambia en la simulación: el golpe pasa en su instante exacto y los que se dan después, cuando de verdad se tocan ---
  sim.eventos = [...sim.eventos.filter(e => e.t < t0 - 1e-9 && e.tipo !== 'choque'), ...eventos].sort((a, b) => a.t - b.t);
  sim.dur = Math.max(t0 + 5, tFin + 1.5);
  const porId = Object.fromEntries(C.map(c => [c.id, c])), dato = (c, t) => {
    if (c.ap && t < t0) { const [x, y] = enAire(c, t); return [x, y, c.h, c.v, c.s, 0]; }
    const N = c.T.length / 6 - 1, f = lim((t - t0) / GUARDA, 0, N), i = Math.max(0, Math.min(N - 1, Math.floor(f))), k = f - i, q = j => c.T[i * 6 + j] + (c.T[i * 6 + 6 + j] - c.T[i * 6 + j]) * k; return [q(0), q(1), q(2), q(3), q(4), c.rem ? q(5) : null];
  };
  // de qué lado cae: hacia donde lo lleva el empujón, salvo que ahí haya un vehículo y del otro lado no
  const tumbado = (c, l) => ({ x: c.x + Math.sin(c.h) * l * 0.85, y: c.y - Math.cos(c.h) * l * 0.85, h: c.h, L: Math.max(1.2, c.L * 0.9), W: 1.7 }), pisado = (c, l) => { let m = 0; const q = tumbado(c, l); for (const o of [...C, ...OBS]) if (o !== c && (o.fijo || !o.persona)) for (const b of o.cajas) { const k = mete(q, b); if (k) m = Math.max(m, k.m); } return m; };
  for (const c of C) if (c.persona && c.tG != null) { const i = pisado(c, 1), d = pisado(c, -1); if (Math.abs(i - d) > 0.15) c.caeA = i < d ? 1 : -1; }
  const T = sim.tras = {
    t0, fin: tFin, tipo: 'choque', antes, pre, vAntes: id => (porId[id] && porId[id].tG === t0 ? porId[id].v0 : null), golpes: golpes.map(k => ({ t0: k.t0, t1: k.t1, a: k.P.id, b: k.Q.fijo ? k.Q.o.id : k.Q.id, x: k.x, y: k.y, vr: hyp(k.ux, k.uy) * 3.6, dv: [k.dvP, k.dvQ], ux: k.ux, uy: k.uy })),
    mellas: id => (porId[id] ? porId[id].mellas : []), seAparta: id => !!(porId[id] && porId[id].ap),
    caeEn: id => { const c = porId[id]; return !c || !c.persona || c.tG == null || c.sinCaer ? null : c.ap ? c.tG + 0.2 : cae(c) ? c.tG : null; },      // cuándo empieza a caer al suelo, si cae
    estado: (a, t) => { const c = porId[a.d.id]; if (!c) return null; const e = armado(sim, T, a, t, dato(c, t), c.tG != null && t >= Math.max(t0, c.tG)); if (t < t0) e.chocado = false; return e; },
    // quien va a pie o sobre dos ruedas cae al suelo; un coche solo se balancea un poco al recibir el golpe
    postura: (id, t) => {
      const c = porId[id]; if (!c) return null; let e = null, A = null;      // fuera del asfalto, el suelo baja: el coche va con él, no por el aire
      if (!c.ap) { e = t >= t0 ? dato(c, t) : (q => [q.x, q.y, q.h])(estado(sim, c.a, t)); A = apoyo(g, e[0], e[1], e[2], c.a.T.L, c.a.T.W); }
      const p = T.meneo(c, t); if (!A) return p; if (p && p.cae != null) return { ...p, sube: A.sube }; return { ...p, sube: A.sube, alabeo: ((p && p.alabeo) || 0) + A.alabeo, cabeceo: ((p && p.cabeceo) || 0) + A.cabeceo };
    },
    meneo: (c, t) => {
      if (c.tG == null || t < c.tG) return null; const d = t - c.tG;
      if (c.ap) return c.sinCaer ? {} : { cae: suave((d - 0.2) / 0.6), alabeo: c.caeA ?? c.lado };
      const k = golpes.find(q => q.P === c || q.Q === c); if (!k) return null; const u = k.P === c ? k.dP : k.dQ, del = u[0] * Math.cos(c.h) + u[1] * Math.sin(c.h), der = u[0] * Math.sin(c.h) - u[1] * Math.cos(c.h), F = lim(c.dv / 60, 0, 1);
      if (c.persona) { if (cae(c)) return { cae: Math.min(1, d / 0.55), alabeo: c.caeA ?? (der >= 0 ? 1 : -1) }; return DOS.includes(c.tipo) ? { alabeo: 0.16 * Math.exp(-d * 2.2) * Math.sin(d * 9) * (der >= 0 ? 1 : -1) } : {}; }      // un toque flojo: se tambalea y pone el pie
      const onda = Math.exp(-d * 3.2) * Math.sin(d * 11) * F, U = hyp(del, der) || 1; return { alabeo: -0.07 * onda * der / U, cabeceo: 0.05 * onda * del / U };      // el cuerpo del coche se queda atrás
    },
  };
  for (const c of C) c.a.choque = c.tG != null ? Math.max(t0, c.tG) : -1;
  return sim;
}
// ¿Cae al suelo? A pie y los animales, siempre; en bici o patinete, si el empujón pasa de 5 km/h, y en moto, de 13 (supuestos). Un jinete no cae.
const cae = c => !c.sinCaer && (c.tipo === 'moto' || c.tipo === 'ciclomotor' ? c.dv >= 13 : DOS.includes(c.tipo) ? c.dv >= 5 : true);
// Estado con la misma forma que estado() de sim.js, a partir de [x, y, rumbo, velocidad, metros recorridos]
function armado(sim, T, a, t, q, dado) {
  const e = estado(sim, a, Math.min(t, (sim.nT - 2) * DT));
  const r = { ...e, x: q[0], y: q[1], h: q[2], s: q[4], v: q[3], a: 0, chocado: dado, atras: !dado && q[3] < -0.05, freno: !dado && (Math.abs(q[3]) < 0.2 ? e.freno : t > T.t0 + 1 && a.d.atento !== false ? true : e.freno), inter: dado ? 'emerg' : e.inter };
  if (e.rem && q[5] != null) { const R = a.T.rem, X = q[0] - Math.cos(q[2]) * R.eng, Y = q[1] - Math.sin(q[2]) * R.eng, k = R.L / 2 - R.del; r.rem = [X - Math.cos(q[5]) * k, Y - Math.sin(q[5]) * k, q[5]]; }
  else if (e.rem) { const b = estado(sim, a, T.t0), d = q[2] - b.h, x = b.rem[0] - b.x, y = b.rem[1] - b.y; r.rem = [q[0] + x * Math.cos(d) - y * Math.sin(d), q[1] + x * Math.sin(d) + y * Math.cos(d), b.rem[2] + d]; }
  return r;
}

// ---------- pérdida de agarre: caída de una moto, vuelco o salida recta ----------
function pierde(sim, a, ep) {
  const g = sim.g, t0 = ep.t, e0 = estado(sim, a, t0), k0 = Math.round(t0 / DT), v0 = Math.max(1, a.V[Math.max(0, k0 - 1)]), mu = g.mu || 0.75, clase = a.d.pierde;
  const cr = e0.h, ux = Math.cos(cr), uy = Math.sin(cr), izq = ep.lado === 'der' ? 1 : -1;      // sale por la derecha = la curva es a izquierdas
  const fuera = (x, y) => { const [u, l] = g.ulDe(x, y); return l - g.pavDer(u, 1); }, porLado = (x, y) => perfil(fuera(x, y));
  const radio = 1 / Math.max(1e-4, Math.abs(wrap(g.eje(a.U[k0] + 1)[2] - g.eje(a.U[k0] - 1)[2]) / 2)), T = [], eventos = [], N = () => T.length - 1;
  const en = (t, L = T) => { const n = L.length - 1, f = lim((t - t0) / GUARDA, 0, n), i = Math.max(0, Math.min(n - 1, Math.floor(f))), k = f - i, p = L[i], q = L[i + 1] || p, r = {}; for (const c in p) r[c] = p[c] + (q[c] - p[c]) * k; return r; };
  let tras = null;
  if (clase === 'caida') {
    // La moto va inclinada hacia dentro; al perder agarre acaba de tumbarse hacia ese lado (izq > 0: a la izquierda) y todo sigue recto.
    const inclina = Math.atan(v0 * v0 / radio / G), TUMBA = 0.55, R = [], cae = 1.36, moja = Math.min(1, 0.55 + 0.6 * mu);      // en mojado se resbala algo más
    let x = e0.x, y = e0.y, v = v0, jx = e0.x, jy = e0.y, jv = v0, d = 0, jd = 0, tFin = t0, tV = 0;
    const B = a.d.tope ? bordes(g) : null, para = (px, py, m, vv) => { const b = B && B(px, py); return b && b[3] > 0.5 && b[0] > -m ? [px + b[1] * (b[0] + m), py + b[2] * (b[0] + m), Math.max(0, vv - 7 * GUARDA)] : null; };      // tope: true en el actor = no pasa del guardarraíl: resbala junto a él y se frena antes
    for (let i = 0; i < 1200; i++) {
      const t = i * GUARDA, k = lim(t / TUMBA, 0, 1), th = inclina + (cae - inclina) * k * k, tierra = i % 5 === 0 ? +(fuera(x, y) > 0.3) : T[i - 1].tierra, jt = i % 5 === 0 ? +(fuera(jx, jy) > 0.3) : R[i - 1].tierra;
      T.push({ x, y, h: cr + izq * 1.25 * suave(t / 1.3) * lim(v0 / 14, 0.5, 1.2), v, d, th: -izq * th, sube: porLado(x, y), tierra });
      const kj = suave((t - 0.14) / 0.5), sx = -izq * uy * 0.75 * kj - ux * 0.7 * kj, sy = izq * ux * 0.75 * kj - uy * 0.7 * kj;      // cae al lado de la moto, hacia dentro de la curva, y algo por detrás
      R.push({ x: jx + sx, y: jy + sy, v: jv, d: jd, k: kj, sube: porLado(jx, jy), tierra: jt });
      const m = (k < 1 ? 0.25 + 0.75 * k : 1) * (tierra ? ROCE.motoTierra : ROCE.motoTumbada * moja), mj = suave((t - 0.2) / 0.3) * (jt ? ROCE.ropaTierra : ROCE.ropa * moja);
      v = Math.max(0, v - m * G * GUARDA); jv = Math.max(0, jv - mj * G * GUARDA); d += v * GUARDA; jd += jv * GUARDA;
      x += ux * v * GUARDA; y += uy * v * GUARDA; jx += ux * jv * GUARDA; jy += uy * jv * GUARDA;
      if (B) { let q = para(x, y, 0.85, v); if (q) [x, y, v] = q; q = para(jx, jy, a.d.tope === 'pantalla' ? 0.75 : a.d.tope === 'poste' ? -0.75 : 1.7, jv); if (q) { [jx, jy, jv] = q; if (a.d.tope === 'poste') jv = 0; if (typeof a.d.tope === 'string' && !tV) { tV = t0 + t; eventos.push({ t: tV, tipo: 'valla', id: a.d.id, x: jx, y: jy }); } } }      // tope: 'pantalla' = el motorista sigue resbalando a lo largo; 'poste' = se cuela por debajo de la chapa y se para en un poste

      if (v > 0 || jv > 0) tFin = t0 + t; else if (t > 1) break;
    }
    const tS = t0 + TUMBA, p = en(tS); eventos.push({ t: tS, tipo: 'choque', id: a.d.id, con: 'suelo', fijo: 'suelo', x: p.x, y: p.y });
    tras = { t0, fin: tFin, tipo: 'caida', v0: v0 * 3.6, inclina: inclina * 180 / Math.PI, tSuelo: tS, metros: { moto: T[N()].d, persona: R[R.length - 1].d }, jinete: t => ({ ...en(t, R), dir: cr }), postura: (id, t) => (id === a.d.id && t >= t0 ? { ...en(t), caida: true } : null), mellas: () => [] };
  } else {
    // Primero patina por el asfalto (cruzándose si ha dado un volantazo) hasta que las ruedas de fuera llegan a la cuneta.
    const cruza = clase === 'vuelco' ? 1.5 : 0.1, S = SECCION[a.d.tipo] || SECCION.turismo; let x = e0.x, y = e0.y, v = v0, h = cr, i = 0, d = 0, w = 0;
    for (; i < 900 && v > 0.05; i++) {
      const t = i * GUARDA, h1 = cr + izq * cruza * suave((t - 0.1) / 1.15), beta = Math.abs(Math.sin(h1 - cr)), f = fuera(x, y); w = (h1 - h) / GUARDA; h = h1;
      T.push({ x, y, h, v, d, th: 0.05 * suave(t / 0.5) * beta * izq, z: 0, q: 0, sube: clase === 'vuelco' ? 0 : porLado(x, y) });
      if (clase === 'vuelco' && f + S.b * beta > 0.9) break;
      const m = f > 0.5 ? 0.45 : clase === 'vuelco' ? mu * (0.35 + 0.65 * beta) : Math.min(0.45, mu); v = Math.max(0, v - m * G * GUARDA); d += v * GUARDA; x += ux * v * GUARDA; y += uy * v * GUARDA;
    }
    const tC = t0 + i * GUARDA; let sec = null, lat = 0;
    if (clase === 'vuelco' && v > 0.05) {
      // De aquí en adelante, la sección: el lado que va delante es el contrario al volantazo.
      const sg = izq, rx = Math.sin(h) * sg, ry = -Math.cos(h) * sg, vl = v * (ux * rx + uy * ry), vd = v * (ux * Math.cos(h) + uy * Math.sin(h)), f0 = fuera(x, y), pend = (fuera(x + rx * 4, y + ry * 4) - f0) / 4;
      sec = seccion(a.d.tipo, vl, q => { const f = f0 + q * pend; return { z: perfil(f), mu: f > 0.5 ? ROCE.ruedaClavada : mu, blando: f > 0.5 }; }); lat = vl;
      let gx = 0, vx = vd, h2 = h, wy = w; const x0 = x, y0 = y, c = Math.cos(h), s = Math.sin(h);
      sec.L.forEach((p, j) => {
        if (j) { vx = Math.abs(vx) < 0.5 * G * GUARDA ? 0 : vx - Math.sign(vx) * 0.5 * G * GUARDA; gx += vx * GUARDA; wy *= 0.97; h2 += wy * GUARDA; }
        const X = x0 + rx * p.q + c * gx, Y = y0 + ry * p.q + s * gx, u = T[T.length - 1], o = { x: X, y: Y, h: h2, v: hyp(p.vq, vx), d: j ? u.d + hyp(X - u.x, Y - u.y) : u.d, th: p.th * sg, z: p.z, q: 1, sube: 0 }; if (j) T.push(o); else T[T.length - 1] = o;
      });
      const tV = sec.L.findIndex(p => p.th > 0.45); if (sec.vuelca && tV >= 0) eventos.push({ t: tC + tV * GUARDA, tipo: 'vuelca', id: a.d.id, x: T[i + tV].x, y: T[i + tV].y, kmh: Math.round(vl * 3.6) });
      const q = sec.toques[0]; if (sec.vuelca && q) { const p = en(tC + q.t); eventos.push({ t: tC + q.t, tipo: 'choque', id: a.d.id, con: 'terreno', fijo: 'terreno', x: p.x, y: p.y }); }
      // la chapa se hunde algo por donde va tocando: puertas y techo
      sec.mellas = !sec.vuelca ? [] : sec.toques.filter((q, j, l) => l.findIndex(r => r.que === q.que && r.lado === q.lado) === j).map(q => ({ px: q.que === 'techo' ? 0.1 : 0, pz: q.lado * sg * (q.que === 'techo' ? S.techo : S.ancho), nx: 0, nz: -q.lado * sg, tx: 0, tz: 0, ancho: 2.2, hondo: q.que === 'techo' ? 0.13 : 0.08, t0: tC + q.t, t1: tC + q.t + 0.12, techo: q.que === 'techo' }));
    }
    const U = T[N()], vueltas = sec ? Math.abs(U.th) / (2 * Math.PI) : 0; let tQ = N(); while (tQ > 1 && T[tQ - 1].v < 0.08 && Math.abs(T[tQ - 1].th - U.th) < 0.02) tQ--;
    tras = { t0, tCuneta: tC, fin: t0 + tQ * GUARDA, tipo: sec && sec.vuelca ? 'vuelco' : 'salida', v0: v0 * 3.6, vLado: Math.abs(lat) * 3.6, vNecesaria: vVuelco(a.d.tipo) * 3.6, vueltas, metros: { coche: U.d, rodando: sec ? U.d - T[i].d : 0 }, hg: S.hg,
      mellas: id => (id === a.d.id && sec ? sec.mellas : []), giro: t => en(t).th,
      postura: (id, t) => { if (id !== a.d.id || t < t0) return null; const p = en(t), rueda = p.q > 0.5, ap = rueda ? null : apoyo(g, p.x, p.y, p.h, a.T.L, a.T.W); return { alabeo: p.th + (ap ? ap.alabeo : 0), cabeceo: ap ? ap.cabeceo : 0, sube: ap ? ap.sube : rueda ? p.z - S.hg * Math.cos(p.th) + G / 2 / 130 * Math.max(0, Math.cos(p.th)) : p.sube, lado: rueda ? -S.hg * Math.sin(p.th) : 0 }; } };
  }
  tras.quien = a.d.id; tras.golpes = eventos.filter(e => e.tipo === 'choque').map(e => ({ t0: e.t, t1: e.t + 0.1, a: a.d.id, b: e.con, x: e.x, y: e.y, vr: 0, dv: [0, 0], ux: ux * 3, uy: uy * 3 }));
  tras.estado = (b, t) => { if (b !== a) return null; const p = en(t); return armado(sim, tras, a, t, [p.x, p.y, p.h, p.v, e0.s], true); };
  sim.eventos = [...sim.eventos.filter(e => e.t <= t0 + 1e-9), ...eventos].sort((p, q) => p.t - q.t); sim.tras = tras; sim.dur = Math.max(t0 + 5, tras.fin + 2.5); a.choque = t0;
  return sim;
}
// ¿Está este vehículo cayendo, volcando o tumbado en el instante t? Lo usa app.js para las zonas de visión: tumbado no hay retrovisor que valga. En un
// vuelco cuenta desde que empieza a inclinarse; si acaba sobre sus ruedas, deja de contar cuando se asienta.
export function tumbado(sim, id, t) {
  const T = sim.tras; if (!T) return false;
  if (T.tipo === 'choque' || T.aMano) { const d = T.caeEn && T.caeEn(id); return d != null && t >= d; }
  if (id !== T.quien || t < T.t0) return false; if (T.tipo === 'caida') return true; if (T.tipo !== 'vuelco') return false;
  if (!T.suelo) { const L = []; for (let u = T.t0; u <= T.fin + 0.5; u += GUARDA) if (Math.abs(wrap(T.giro(u))) > 0.15 || Math.abs(T.giro(u)) > 3) L.push(u); const pie = Math.cos(T.giro(T.fin + 0.5)) > 0.9; let i = L.length - 1; while (pie && i > 0 && Math.abs(wrap(T.giro(L[i]))) <= 0.15) i--; T.suelo = L.length ? [L[0], pie ? L[i] + GUARDA : Infinity] : [Infinity, Infinity]; }
  return t >= T.suelo[0] && t < T.suelo[1];
}

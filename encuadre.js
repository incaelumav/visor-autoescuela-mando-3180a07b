// encuadre.js — dónde se pone la cámara para que se vea la escena entera y nada más.
//   encuadra({ sim, estado, rects, yo, rotulos, choque, t, modo, aspecto, hueco, fov, alto, tapa }) → { p: [x, y, z], q: [x, y, z] } en metros de three
//   entrada(o, k) → si con esa cámara k no se ve al protagonista en t = 0 (aún viene de lejos): { p, q, hasta }, la cámara con la que se abre y el segundo en
//     el que ya entra en k; si se le ve, null. o: lo mismo que se le dio a encuadra
//   ladoLibre({ sim, estado, rects, yo, rotulos, choque, alto, lados }) → el lado desde el que seguir a «yo» sin que otro vehículo tape la acción
// modo: 'libre' (se elige el giro y la altura) o 'planta' (desde arriba, con el norte arriba). hueco: { i, d, s, b }, la fracción de la pantalla que
// tapan los paneles por cada lado. tapa(p, q): opcional, si algo del decorado se cruza entre dos puntos. No usa three ni el DOM: se prueba en Node.
const RAD = Math.PI / 180, hyp = Math.hypot, lim = (x, a, b) => Math.max(a, Math.min(b, x));
const altura = (a, i) => (i ? 3.2 : a.T.alto ? 3.3 : 1.7);
const quieto = (s, est, a) => { const p = est(s, a, 0); return [0.25, 0.5, 0.75, 1].every(k => { const q = est(s, a, s.dur * k); return hyp(q.x - p.x, q.y - p.y) < 0.5; }); };

// Los instantes que importan: donde cambia el texto (sin el de despedida) y el golpe.
export function sucesos({ sim, rotulos, choque }) {
  const l = rotulos.filter(r => r.t > 0.05 && !r.fin && (!choque || r.t <= choque.t + 0.1)).map(r => r.t);
  if (choque) l.push(choque.t); if (!l.length) l.push(sim.dur * 0.5);
  return [...new Set(l)].sort((a, b) => a - b);
}
// Qué vehículos cuentan y entre qué dos instantes.
function plan(o) {
  const { sim, estado, yo, choque, modo } = o, T = sucesos(o), tramo = sim.g.tipo === 'tramo', A = sim.actores, prot = A.find(a => a.d.id === yo) || A[0];
  const mueve = A.filter(a => a === prot || (choque && (a.d.id === choque.id || a.d.id === choque.con)) || !quieto(sim, estado, a));
  let t0, t1;
  if (!tramo) { t0 = Math.max(0, T[0] - 0.3); t1 = Math.min(sim.dur, choque ? choque.t + 0.4 : Math.max(T[T.length - 1] + 1.5, t0 + 2)); }
  else {      // en una carretera se recorren cientos de metros: lo que viene ahora, o el golpe si está cerca
    t0 = o.t; t1 = Math.min(sim.dur, t0 + (modo === 'planta' ? 6 : 4)); if (choque && t0 <= choque.t && choque.t - t0 < 9) t1 = choque.t + 0.4; else if (choque && t0 > choque.t) t1 = Math.min(sim.dur, t0 + 0.5);
  }
  const lejos = tramo ? 0 : sim.g.Rout + 14, tope = tramo ? (modo === 'planta' ? 150 : 85) : 1e9, golpeCerca = choque && t0 <= choque.t && t1 >= choque.t;
  for (let v = 0; ; v++) {
    const P = [], n = Math.max(2, Math.ceil((t1 - t0) / 0.3));
    for (let i = 0; i <= n; i++) { const t = t0 + (t1 - t0) * i / n, ep = estado(sim, prot, t);
      for (const a of mueve) {
        const e = a === prot ? ep : estado(sim, a, t);
        if (a !== prot && (tramo ? hyp(e.x - ep.x, e.y - ep.y) > (modo === 'planta' ? 75 : 45) : false)) continue;
        if (!tramo && hyp(e.x, e.y) > lejos && (Math.abs(e.v) > 4 || hyp(e.x, e.y) > lejos + 25) && !(Math.abs(ep.v) < 4 && hyp(e.x - ep.x, e.y - ep.y) < 20)) continue;      // los que aún vienen de lejos no cuentan, salvo que el protagonista esté allí parado
        P.push({ a, e, t });
      } }
    if (!P.length) P.push({ a: prot, e: estado(sim, prot, t0), t: t0 });
    const ancho = Math.max(Math.max(...P.map(p => p.e.x)) - Math.min(...P.map(p => p.e.x)), Math.max(...P.map(p => p.e.y)) - Math.min(...P.map(p => p.e.y)));
    if (ancho <= tope || v > 12 || t1 - t0 < 0.4) return { P, T: T.filter(t => t >= t0 - 0.1 && t <= t1 + 0.1), t0, t1, prot };
    if (golpeCerca) t0 += (t1 - t0) * 0.2; else t1 -= (t1 - t0) * 0.2;
  }
}
const esquinas = (r, m) => [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([i, j]) => { const u = i * (r.L / 2 + m), w = j * (r.W / 2 + m), c = Math.cos(r.h), s = Math.sin(r.h); return [r.x + u * c - w * s, r.y + u * s + w * c]; });
// ¿La recta de p a q (three) pasa por la caja de un vehículo? Se recorta contra sus seis caras.
function corta(p, q, R, y0, h) {
  const c = Math.cos(R.h), s = Math.sin(R.h), loc = v => { const x = v[0] - R.x, y = -v[2] - R.y; return [x * c + y * s, -x * s + y * c, v[1] - y0]; }, a = loc(p), b = loc(q);
  let k0 = 0, k1 = 0.98; const M = [[-R.L / 2, R.L / 2], [-R.W / 2, R.W / 2], [0, h]];
  for (let i = 0; i < 3; i++) { const d = b[i] - a[i]; if (Math.abs(d) < 1e-9) { if (a[i] < M[i][0] || a[i] > M[i][1]) return false; continue; } let u = (M[i][0] - a[i]) / d, w = (M[i][1] - a[i]) / d; if (u > w) [u, w] = [w, u]; k0 = Math.max(k0, u); k1 = Math.min(k1, w); if (k0 > k1) return false; }
  return true;
}
// Lo que hay que ver en cada instante clave: el protagonista y los que tiene cerca; en el golpe, los dos que se dan. Con las cajas que podrían taparlo.
function vistas(o, pl) {
  const { sim, estado, rects, choque, alto } = o, l = pl.T.length ? pl.T.slice(-4) : [(pl.t0 + pl.t1) / 2], S = [];
  for (const t of l) {
    const golpe = choque && Math.abs(t - choque.t) < 0.05, ep = estado(sim, pl.prot, t), cajas = [], ver = [];
    for (const a of sim.actores) {
      const e = estado(sim, a, t), rs = rects(a.d.tipo, e), y0 = alto(e.x, e.y); rs.forEach((r, i) => cajas.push({ a, r, y0, h: altura(a, i) }));
      const cuenta = golpe ? a.d.id === choque.id || a.d.id === choque.con : a === pl.prot || (hyp(e.x - ep.x, e.y - ep.y) < 28 && pl.P.some(p => p.a === a));
      if (cuenta) { const h = altura(a, 0), T = a.T; for (const u of T.L > 3 ? [0.32, -0.32] : [0]) ver.push({ a, p: [e.x + Math.cos(e.h) * T.L * u, y0 + h * 0.62, -(e.y + Math.sin(e.h) * T.L * u)] }); }
    }
    if (golpe) ver.push({ a: null, p: [choque.x, alto(choque.x, choque.y) + 0.9, -choque.y], golpe: true });
    S.push({ t, cajas, ver, peso: golpe ? 3 : 1 });
  }
  return S;
}
const tapado = (S, C) => { let m = 0, n = 0; for (const s of S) for (const v of s.ver) { if (v.golpe) continue; n += s.peso; if (s.cajas.some(c => c.a !== v.a && corta(C, v.p, c.r, c.y0, c.h))) m += s.peso; } return n ? m / n : 0; };
// El golpe tiene que verse: puntos repartidos por cada uno de los dos que se dan, y las cajas de los demás. noSeVe: del que peor se ve, qué parte falta (0 a 1).
function golpeado(o) {
  const { sim, estado, rects, choque, alto } = o; if (!choque) return null; const cajas = [], G = [];
  for (const a of sim.actores) { const e = estado(sim, a, choque.t), y0 = alto(e.x, e.y); rects(a.d.tipo, e).forEach((r, i) => cajas.push({ a, r, y0, h: altura(a, i) })); }
  for (const a of sim.actores) if (a.d.id === choque.id || a.d.id === choque.con) {
    const l = []; for (const c of cajas) if (c.a === a) for (const u of [-0.42, 0, 0.42]) for (const w of [-0.4, 0.4]) for (const h of [0.35, 0.9]) { const s = Math.cos(c.r.h), n = Math.sin(c.r.h); l.push([c.r.x + c.r.L * u * s - c.r.W * w * n, c.y0 + c.h * h, -(c.r.y + c.r.L * u * n + c.r.W * w * s)]); }
    G.push({ l, otras: cajas.filter(c => c.a !== a) });
  }
  return G;
}
const noSeVe = (G, C, q, o) => Math.max(0, ...G.map(g => g.l.filter(p => (o && !enCuadro(C, q, p, o)) || g.otras.some(c => corta(C, p, c.r, c.y0, c.h))).length / g.l.length));

export function encuadra(o) {
  const { sim, rects, alto, modo } = o, pl = o.pl || plan(o), fov = (o.fov || 50) * RAD, tv = Math.tan(fov / 2), th = tv * o.aspecto, H = o.hueco || { i: 0, d: 0, s: 0, b: 0 };
  // Lo que se puede usar de la pantalla, en tangentes desde el centro, con un respiro por cada lado (arriba, más: ahí van los nombres).
  const a = (-1 + 2 * H.i + 0.08) * th, b = (1 - 2 * H.d - 0.08) * th, c = (-1 + 2 * H.b + 0.08) * tv, d = (1 - 2 * H.s - 0.16) * tv;
  const pts = []; for (const { a: ac, e } of pl.P) rects(ac.d.tipo, e).forEach((r, i) => { const y = alto(e.x, e.y), h = altura(ac, i); for (const [x, z] of esquinas(r, 1.2)) pts.push([x, y, -z], [x, y + h, -z]); });
  const cen = [0, 1, 2].map(i => (Math.max(...pts.map(p => p[i])) + Math.min(...pts.map(p => p[i]))) / 2), min = modo === 'planta' ? 30 : 17;
  const cabe = (r, u, f) => {      // la cámara más cercana, mirando hacia f, en la que entran todos los puntos: sale de los cuatro planos de la pantalla
    let L = 1e9, R = -1e9, D = 1e9, U = -1e9; const pe = (p, v) => p[0] * v[0] + p[1] * v[1] + p[2] * v[2];
    for (const p of pts) { const x = pe(p, r), y = pe(p, u), z = pe(p, f); L = Math.min(L, x - a * z); R = Math.max(R, x - b * z); D = Math.min(D, y - c * z); U = Math.max(U, y - d * z); }
    let cz = Math.min((L - R) / (b - a), (D - U) / (d - c)); cz = Math.min(cz, pe(cen, f) - min); if (o.foco) cz = Math.min(cz, pe(o.foco, f) - 13);
    const cx = (L + a * cz + R + b * cz) / 2, cy = (D + c * cz + U + d * cz) / 2; return [0, 1, 2].map(i => cx * r[i] + cy * u[i] + cz * f[i]);
  };
  const suelo = (C, f) => { let y = cen[1], q = null; for (let i = 0; i < 4; i++) { const k = f[1] < -0.02 ? (y - C[1]) / f[1] : 60, m = lim(k, 6, 400); q = [C[0] + f[0] * m, C[1] + f[1] * m, C[2] + f[2] * m]; y = alto(q[0], -q[2]); } return q; };
  if (modo === 'planta') { const C = cabe([1, 0, 0], [0, 0, -1], [0, -1, 0]), y = alto(C[0], -C[2]); return { p: [C[0], C[1], C[2] + 0.01], q: [C[0], y, C[2]], t0: pl.t0, t1: pl.t1 }; }
  const S = vistas(o, pl), G = o.choque && pl.t0 <= o.choque.t && pl.t1 >= o.choque.t ? golpeado(o) : null, h0 = o.estado(sim, pl.prot, pl.T[0] ?? pl.t0).h, cands = [], foco = o.foco || cen, desde = o.desde ? Math.atan2(o.desde.q[2] - o.desde.p[2], o.desde.q[0] - o.desde.p[0]) : null;
  for (const el of o.foco ? [18, 27, 36] : [27, 36, 48]) for (let k = 0; k < 24; k++) {
    const az = h0 + k * 15 * RAD, ce = Math.cos(el * RAD), se = Math.sin(el * RAD), f = [Math.cos(az) * ce, -se, -Math.sin(az) * ce], r = [Math.sin(az), 0, Math.cos(az)], u = [Math.cos(az) * se, ce, -Math.sin(az) * se];
    const C = cabe(r, u, f), lejos = hyp(C[0] - foco[0], C[1] - foco[1], C[2] - foco[2]), giro = Math.abs(((k * 15 + 180) % 360) - 180);
    // De lado se entiende mejor quién llega a quién; justo por detrás o de cara, los vehículos se tapan. Se prefiere ir con el sentido de la marcha.
    const vira = desde == null ? 0 : Math.abs(Math.atan2(Math.sin(-az - desde), Math.cos(-az - desde))) / Math.PI;      // en la de entrada, cuanto menos haya que girar después, mejor
    const oculta = G ? Math.max(0, noSeVe(G, C) - 0.25) : 0;
    cands.push({ C, f, lejos, el, oculta, nota: 0.5 * vira + 3 * oculta + 1.7 * tapado(S, C) + (giro > 90 ? 0.12 + (giro - 90) / 300 : 0) + Math.abs(giro - 35) / 500 + (el === 48 ? 0.16 : el === 27 ? 0.03 : 0) });
  }
  const cerca = Math.min(...cands.map(x => x.lejos)); for (const x of cands) x.nota += 0.75 * (x.lejos / cerca - 1);
  cands.sort((x, y) => x.nota - y.nota);
  if (o.tapa) { const ver = S.flatMap(s => s.ver.filter(v => v.golpe || s.peso === 1).map(v => v.p)).slice(-7); for (const x of cands.slice(0, 7)) x.nota += 4 * x.oculta + 1.3 * ver.filter(p => o.tapa(x.C, p)).length / Math.max(1, ver.length); const l = cands.slice(0, 7).sort((x, y) => x.nota - y.nota); cands.splice(0, 7, ...l); }
  const m = cands[0]; return { p: m.C, q: suelo(m.C, m.f), t0: pl.t0, t1: pl.t1, nota: m.nota, tapado: tapado(S, m.C) };
}

// ¿Se ve el punto P (three) desde p mirando a q, en la parte de la pantalla que no tapan los paneles?
export function enCuadro(p, q, P, o) {
  const f = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], n = hyp(...f), d = [P[0] - p[0], P[1] - p[1], P[2] - p[2]], pe = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; for (let i = 0; i < 3; i++) f[i] /= n;
  const m = hyp(f[0], f[2]), r = m < 1e-3 ? [1, 0, 0] : [-f[2] / m, 0, f[0] / m], u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]], z = pe(d, f); if (z <= 0) return false;
  const tv = Math.tan((o.fov || 50) * RAD / 2), x = pe(d, r) / z / (tv * o.aspecto), y = pe(d, u) / z / tv, H = o.hueco || { i: 0, d: 0, s: 0, b: 0 };
  return x > -1 + 2 * H.i + 0.03 && x < 1 - 2 * H.d - 0.03 && y > -1 + 2 * H.b + 0.03 && y < 1 - 2 * H.s - 0.05;
}
// En cruces y glorietas el protagonista sale a 50 o 100 m: con la cámara puesta donde pasa todo, al abrir no se vería a nadie. Se abre con él delante y el cruce al fondo.
export function entrada(o, k) {
  const { sim, estado, alto } = o; if (sim.g.tipo === 'tramo') return null;
  const prot = sim.actores.find(a => a.d.id === o.yo) || sim.actores[0], en = t => estado(sim, prot, t), pt = e => [e.x, alto(e.x, e.y) + 0.8, -e.y], ve = t => enCuadro(k.p, k.q, pt(en(t)), o);
  if (ve(0)) return null; let hasta = 0; while (hasta < k.t1 && !ve(hasta)) hasta += 0.1; hasta = Math.max(hasta, Math.min(2.5, k.t0 - 1), 0.6);      // si ya entra enseguida, se espera un poco: que la cámara no se mueva nada más empezar
  if (o.choque) hasta = Math.min(hasta, Math.max(0.6, o.choque.t - 1.8));      // y que no esté aún viajando en el golpe
  const P = []; for (let i = 0; i <= 8; i++) P.push({ a: prot, e: en(hasta * i / 8), t: hasta * i / 8 });
  const m = encuadra({ ...o, pl: { P, T: [0], t0: 0, t1: hasta, prot }, foco: pt(en(0)), desde: k });
  return { p: m.p, q: m.q, hasta };
}

// Siguiendo a «yo»: lados = { T: [x, y, z], D: …, I: …, A: …, F: … }, dónde va la cámara respecto a él (x hacia delante, y arriba, z a su derecha).
// Por detrás mientras se vea lo que pasa; si no, por un lado, desde arriba o de frente, por ese orden de gusto.
const GUSTO = { T: 0, D: 0.22, I: 0.22, A: 0.4, F: 0.5 };
export function ladoLibre(o) {
  const { sim, estado, alto, choque } = o; if (!choque) return 'T';
  const prot = sim.actores.find(a => a.d.id === o.yo) || sim.actores[0], T = sucesos(o), t0 = choque ? Math.max(0, choque.t - 1.2) : Math.max(0, T[0] - 0.5);
  const S = vistas(o, { prot, T: choque ? [t0, choque.t] : T, t0, t1: T[T.length - 1], P: sim.actores.map(a => ({ a })) }), G = golpeado(o); let mejor = 'T', nota = 1e9;
  for (const [l, v] of Object.entries(o.lados)) {
    let m = 0, n = 0; const pon = t => { const e = estado(sim, prot, t), c = Math.cos(e.h), q = Math.sin(e.h), y = alto(e.x, e.y) + 0.8; return [[e.x + v[0] * c + v[2] * q, y + v[1], -(e.y + v[0] * q - v[2] * c)], [e.x, y, -e.y]]; };
    for (const s of S) { m += tapado([s], pon(s.t)[0]) * s.peso; n += s.peso; }
    const x = m / n + (GUSTO[l] || 0) + (G ? 3 * Math.max(0, noSeVe(G, ...pon(choque.t), o.aspecto ? o : null) - 0.45) : 0); if (x < nota - 1e-6) { nota = x; mejor = l; }
  }
  return mejor;
}

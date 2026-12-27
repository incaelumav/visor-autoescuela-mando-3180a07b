// encuadre.js — dónde se pone la cámara para que se vea lo que pasa, grande y en medio.
//   guion({ sim, estado, rects, yo, rotulos, choque, modo, aspecto, hueco, fov, alto, est, tapa }) → { en(t) → { p: [x, y, z], q: [x, y, z] }, az, el, nota, claves }
//     La cámara mira toda la escena en la misma dirección y se va moviendo con la acción: en cada instante encierra al protagonista, lo que tiene delante, los que
//     van a cruzarse con él y su señal, semáforo, agente o barrera, siempre que él no salga demasiado pequeño. en(t) solo depende de t: vale igual hacia atrás.
//   ladoLibre({ sim, estado, rects, yo, rotulos, choque, alto, lados }) → el lado desde el que seguir a «yo» sin que otro vehículo tape la acción
// modo: 'libre' (se elige el giro y la altura) o 'planta' (desde arriba, con el norte arriba). hueco: { i, d, s, b }, la fracción de la pantalla que tapan los
// paneles por cada lado. estrecho: true en un teléfono o una tableta: queda poca pantalla libre, así que el protagonista manda más (nunca por debajo del 7 % del ancho) y se huye más de los edificios. est: lo que estorba o hay que ver del decorado, { finos: [{ x, z, r, y0, y1, k }], copas: [{ x, y, z, r }], cajas: [[x0, y0, z0, x1, y1, z1]],
// senales: [{ x, y, z, fx, fz }] } en metros de three (fx, fz: hacia dónde mira la señal; k: cuánto molesta, de 0 a 1). agente: { x, y } del que regula, si hay. tapa(p, q): opcional, si alguna pieza
// suelta se cruza entre dos puntos. No usa three ni el DOM: se prueba en Node.
const RAD = Math.PI / 180, hyp = Math.hypot, lim = (x, a, b) => Math.max(a, Math.min(b, x));
const altura = (a, i) => (i ? 3.2 : a.T.alto ? 3.3 : 1.7);

// Los instantes que importan: donde cambia el texto (sin el de despedida) y el golpe.
export function sucesos({ sim, rotulos, choque }) {
  const l = rotulos.filter(r => r.t > 0.05 && !r.fin && (!choque || r.t <= choque.t + 0.1)).map(r => r.t);
  if (choque) l.push(choque.t); if (!l.length) l.push(sim.dur * 0.5);
  return [...new Set(l)].sort((a, b) => a - b);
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

// ---------- El guion de la cámara ----------
const PASO = 0.25, MINIMO = 0.088;      // cada cuánto se calcula; y lo que debe ocupar el protagonista, como poco, en fracción del ancho (algo más del 7 % pedido: luego se suaviza)
const pe = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const caja8 = (l, r, y, h, m) => { for (const [x, z] of esquinas(r, m)) l.push([x, y, -z], [x, y + h, -z]); };
// ¿Pasa la recta de p a q por un poste (o tronco)? ¿Y por una copa? ¿Y por una caja?
const poste = (p, q, f, m) => { const dx = q[0] - p[0], dz = q[2] - p[2], L = dx * dx + dz * dz; if (L < 1e-6) return false; const k = ((f.x - p[0]) * dx + (f.z - p[2]) * dz) / L; if (k < 0.01 || k > 0.99) return false; const y = p[1] + (q[1] - p[1]) * k; return y > f.y0 && y < f.y1 && hyp(p[0] + dx * k - f.x, p[2] + dz * k - f.z) < f.r + m * k; };
const copa = (p, q, c) => { const d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], v = [c.x - p[0], c.y - p[1], c.z - p[2]], k = lim(pe(v, d) / pe(d, d), 0, 1); return hyp(v[0] - d[0] * k, v[1] - d[1] * k, v[2] - d[2] * k) < c.r; };
const bloque = (p, d, c, tope) => { let k0 = 0, k1 = tope; for (let i = 0; i < 3; i++) { if (Math.abs(d[i]) < 1e-9) { if (p[i] < c[i] || p[i] > c[i + 3]) return false; continue; } let u = (c[i] - p[i]) / d[i], w = (c[i + 3] - p[i]) / d[i]; if (u > w) [u, w] = [w, u]; k0 = Math.max(k0, u); k1 = Math.min(k1, w); if (k0 > k1) return false; } return true; };

// Lo que hay que meter en el cuadro en cada instante, por orden de importancia. Lo primero es obligatorio; lo demás entra mientras el protagonista no quede pequeño.
function temas(o) {
  const { sim, estado, rects, yo, choque, alto, est } = o, A = sim.actores, prot = A.find(a => a.d.id === yo) || A[0], planta = o.modo === 'planta', N = Math.max(1, Math.ceil(sim.dur / PASO)), g = sim.g;
  const E = A.map(a => { const l = []; for (let i = 0; i <= N; i++) l.push(estado(sim, a, Math.min(sim.dur, i * PASO))); return l; }), ip = A.indexOf(prot), P = E[ip], fijo = A.map((a, k) => hyp(E[k][N].x - E[k][0].x, E[k][N].y - E[k][0].y) < 0.5 && hyp(E[k][N >> 1].x - E[k][0].x, E[k][N >> 1].y - E[k][0].y) < 0.5);
  const cajas = (a, e, m) => { const l = [], y = alto(e.x, e.y); rects(a.d.tipo, e).forEach((r, i) => caja8(l, r, y, altura(a, i), m)); return l; }, en = k => lim(k, 0, N), ic = choque ? Math.round(choque.t / PASO) : 1e9, L = [];
  for (let i = 0; i <= N; i++) {
    const e = P[i], c = Math.cos(e.h), s = Math.sin(e.h), ajeno = choque && i > ic - 7 && prot.d.id !== choque.id && prot.d.id !== choque.con && hyp(choque.x - e.x, choque.y - e.y) > 26;      // el golpe es de otros dos y le pilla lejos: mandan ellos
    const l = [{ pts: cajas(prot, e, 1), ya: !ajeno, n: 0, falta: 0.3, a: prot }]; l[0].suyo = l[0].pts.length;
    { const hasta = (j, m) => { while (j && hyp(P[en(i + j)].x - e.x, P[en(i + j)].y - e.y) > m) j -= Math.sign(j); return P[en(i + j)]; }, f = hasta(4, 13), b = hasta(-2, 5); l[0].pts.push(...cajas(prot, f, 0.3), ...cajas(prot, b, 0)); const u = prot.T.L / 2 + (prot.T.L > 3 ? 8 : 2.5), x = e.x + c * u, y = e.y + s * u; if (!e.chocado) l[0].pts.push([x, alto(x, y), -y]); }
    A.forEach((a, k) => {
      if (k === ip) return; const x = E[k], d = hyp(x[i].x - e.x, x[i].y - e.y), pareja = choque && i > ic - 12 && ((a.d.id === choque.con && prot.d.id === choque.id) || (a.d.id === choque.id && prot.d.id === choque.con)), otro = choque && i > ic - 12 && (a.d.id === choque.id || a.d.id === choque.con);
      let cerca = d; for (let j = 1; j <= 16; j += 3) cerca = Math.min(cerca, hyp(x[en(i + j)].x - P[en(i + j)].x, x[en(i + j)].y - P[en(i + j)].y)); for (let j = 2; j <= 8; j += 3) cerca = Math.min(cerca, hyp(x[en(i - j)].x - P[en(i - j)].x, x[en(i - j)].y - P[en(i - j)].y) + 3);
      const lado = Math.abs(-(x[i].x - e.x) * s + (x[i].y - e.y) * c);
      if (!pareja && !otro && (cerca > (planta ? 45 : 24) || (fijo[k] && (cerca > 14 || lado > 9)))) return;
      l.push({ pts: cajas(a, x[i], 0.8), a, ya: (pareja || otro) && i > ic - 7, n: (pareja ? -20 : otro ? -15 : 0) + cerca + d * 0.35 + (fijo[k] ? 8 : 0), falta: pareja || otro ? 1.2 : cerca < 12 ? 0.5 : 0.2 });
      if (!fijo[k]) l[l.length - 1].pts.push(...cajas(a, x[en(i + 3)], 0));
    });
    const mas = (x, y, z, n, falta, fx, fz, m = 0.5) => l.push({ pts: [[x - m, y - 0.6, z - m], [x + m, y + 0.6, z + m], [x - m, y - 0.6, z + m], [x + m, y + 0.6, z - m]], n, falta, cara: fx == null ? null : [fx, fz], p: [x, y, z] });
    for (const q of (est && est.senales) || []) {      // la señal o el semáforo de él: delante, de cara y cerca
      const dx = q.x - e.x, dy = -q.z - e.y, u = dx * c + dy * s, w = -dx * s + dy * c; if (u < -3 || u > 30 || Math.abs(w) > 12 || q.fx * c - q.fz * s > -0.6) continue; mas(q.x, q.y, q.z, 3 + u * 0.3, 0.45, q.fx, q.fz);
    }
    { const q = o.agente || g.agente; if (q && hyp(q.x - e.x, q.y - e.y) < 45) mas(q.x, alto(q.x, q.y) + 1.2, -q.y, -8, 1, null, null, 0.7); }
    if (g.pasoNivel && g.xy) { const q = g.xy(g.pasoNivel.u, 0), d = hyp(q[0] - e.x, q[1] - e.y); if (d < 50) for (const w of [-5, 5]) { const x = q[0] - Math.sin(q[2]) * w, y = q[1] + Math.cos(q[2]) * w; mas(x, alto(x, y) + 1.4, -y, -6 + d * 0.1, 0.6); } }
    L.push(l.sort((a, b) => (b.ya ? 1 : 0) - (a.ya ? 1 : 0) || a.n - b.n));
  }
  return { L, E, P, prot, N, A };
}
export function guion(o) {
  const { sim, rects, alto, modo } = o, planta = modo === 'planta', fov = (o.fov || 50) * RAD, tv = Math.tan(fov / 2), th = tv * o.aspecto, H = o.hueco || { i: 0, d: 0, s: 0, b: 0 }, M = temas(o), { P, N, prot } = M;
  // Lo que se puede usar de la pantalla, en tangentes desde el centro, con un respiro por cada lado (arriba, más: ahí van los nombres).
  const estr = !!o.estrecho, lx = 1 - H.i - H.d, ly = 1 - H.s - H.b, mx = estr ? 0.07 * lx : 0.08, mb = estr ? Math.min(0.08, 0.09 * ly) : 0.08, ms = estr ? Math.min(0.16, 0.26 * ly) : 0.16;
  const a = (-1 + 2 * H.i + mx) * th, b = (1 - 2 * H.d - mx) * th, c = (-1 + 2 * H.b + mb) * tv, d = (1 - 2 * H.s - ms) * tv, cerca = planta ? 26 : 15, largo = Math.max(3, prot.T.L + (prot.T.rem ? prot.T.rem.L : 0)), ancho = Math.max(1.8, prot.T.W);
  // La cámara a la distancia cz, lo más centrada posible en C pero con lo primero de la lista siempre dentro; lo demás, mientras quepa.
  const centra = (C, cz, l, { r, u, f }) => {
    let I = [-1e9, 1e9, -1e9, 1e9]; const mete = pts => { const Y = I.slice(); for (const p of pts) { const z = pe(p, f) - cz, x = pe(p, r), y = pe(p, u); if (z < 1) return false; Y[0] = Math.max(Y[0], x - b * z); Y[1] = Math.min(Y[1], x - a * z); Y[2] = Math.max(Y[2], y - d * z); Y[3] = Math.min(Y[3], y - c * z); } if (Y[0] > Y[1] || Y[2] > Y[3]) return false; I = Y; return true; };
    const el = l.find(q => q.a === prot), suyo = el && el.pts.slice(0, el.suyo); for (let k = 0; suyo && k < 40 && !mete(suyo); k++) cz -= 0.5;      // si ni él cabe entero, un poco más lejos
    for (const q of l) if (q.ya && q !== el) mete(q.pts.slice(0, 8)); for (const q of l) mete(q.pts);
    return [I[0] > I[1] ? C[0] : lim(C[0], I[0], I[1]), I[2] > I[3] ? C[1] : lim(C[1], I[2], I[3]), cz];
  };
  // La cámara de un instante mirando en la dirección f: se van añadiendo temas y se queda con los que caben sin que el protagonista baje de tamaño.
  const camara = (i, D) => {
    const { r, u, f, az } = D, e = P[i], pp = [e.x, alto(e.x, e.y) + 0.8, -e.y], g = az - e.h, w = planta ? largo : Math.abs(Math.sin(g)) * largo + Math.abs(Math.cos(g)) * ancho, tope = Math.max(cerca, w / (2 * (estr ? th : Math.max(th, tv)) * (estr ? 0.105 : MINIMO))), zp = pe(pp, f), rel = largo > 8 ? 13 + largo * 0.9 : cerca;
    let X = [1e9, -1e9, 1e9, -1e9], C = null, falta = 0; const dentro = [];
    for (const q of M.L[i]) {
      const Y = X.slice(); for (const p of q.pts) { const x = pe(p, r), y = pe(p, u), z = pe(p, f); Y[0] = Math.min(Y[0], x - a * z); Y[1] = Math.max(Y[1], x - b * z); Y[2] = Math.min(Y[2], y - c * z); Y[3] = Math.max(Y[3], y - d * z); }
      const cz = Math.min((Y[0] - Y[1]) / (b - a), (Y[2] - Y[3]) / (d - c), zp - rel);
      if (!q.ya && zp - cz > tope) { falta += q.falta; continue; }      // con esto dentro, él saldría demasiado pequeño
      X = Y; C = [(Y[0] + a * cz + Y[1] + b * cz) / 2, (Y[2] + c * cz + Y[3] + d * cz) / 2, cz]; dentro.push(q); if (q.cara && q.cara[0] * f[0] + q.cara[1] * f[2] > -0.15) falta += q.falta * 0.5;      // se ve la señal, pero por detrás
    }
    if (estr) { const m = w / (2 * th * 0.092); if (zp - C[2] > m) { falta += 0.5 * lim((zp - C[2]) / m - 1, 0, 1); C = centra(C, zp - m, dentro, D); } }      // lo obligatorio no cabe con él a buen tamaño: se acerca y se deja fuera lo menos importante
    return { C, falta, dentro, tam: w / (2 * (estr ? th : Math.max(th, tv)) * (zp - C[2])) };      // C en los ejes de la cámara
  };
  const mundo = (C, D) => [0, 1, 2].map(i => C[0] * D.r[i] + C[1] * D.u[i] + C[2] * D.f[i]);
  const claves = sucesos(o), ks = claves.map(t => lim(Math.round(t / PASO), 0, N)), eje = (az, el) => { const ce = Math.cos(el), se = Math.sin(el); return { az, el, f: [Math.cos(az) * ce, -se, -Math.sin(az) * ce], r: [Math.sin(az), 0, Math.cos(az)], u: [Math.cos(az) * se, ce, -Math.sin(az) * se] }; };
  let D, nota = 0;
  if (planta) D = { az: Math.PI / 2, el: Math.PI / 2, r: [1, 0, 0], u: [0, 0, -1], f: [0, -1, 0] };
  else {
    const S = vistas(o, { prot, T: claves, t0: 0, t1: sim.dur, P: M.A.map(a => ({ a })) }), G = o.choque ? golpeado(o) : null, est = o.est || {}, finos = est.finos || [], copas = est.copas || [], cabezas = copas.filter(q => q.cabeza), cajas = est.cajas || [], h0 = P[ks[ks.length - 1]].h, cands = [];
    const mira = [...new Set([0, ...ks.slice(-4).flatMap(k => [k - 2, k, k + 2]), ...ks.slice(0, -4)].map(k => lim(k, 0, N)))], pesoDe = i => (o.choque && Math.abs(i * PASO - o.choque.t) < 0.7 ? 3 : i === 0 ? 0.6 : 1);
    const paso = []; for (let i = Math.max(0, ks[0] - 8); i <= Math.min(N, ks[ks.length - 1] + 8); i += 4) paso.push(i);      // y entre medias, que tampoco se cruce nada con él
    const ver = mira.map(i => { const l = []; for (const q of M.L[i]) if (q.a && (q.a === prot || q.ya || q.n < 14)) { const e = M.E[M.A.indexOf(q.a)][i], y = alto(e.x, e.y); for (const r of rects(q.a.d.tipo, e)) for (const u of q.a.T.L > 3 ? [-0.42, -0.15, 0.15, 0.42] : [0]) l.push([r.x + Math.cos(r.h) * r.L * u, y + altura(q.a, 0) * 0.6, -(r.y + Math.sin(r.h) * r.L * u)]); } return l; });
    const minT = estr ? 0.088 : 0.075;
    // rayos con los que se mira si un edificio llena la imagen: en pantallas estrechas, solo por la parte que se ve
    const rx = estr ? [0.06, 0.28, 0.5, 0.72, 0.94].map(k => -1 + 2 * H.i + 2 * lx * k) : [-0.85, -0.45, 0, 0.45, 0.85], ry = estr ? [0.1, 0.5, 0.9].map(k => -1 + 2 * H.b + 2 * ly * k) : [-0.75, 0, 0.6];
    for (const el of estr ? [26, 34, 43, 52] : [26, 34, 43]) for (let k = 0; k < 24; k++) {
      const D = eje(h0 + k * 15 * RAD, el * RAD), giro = Math.abs(((k * 15 + 180) % 360) - 180); let n = 0, W = 0, peor = 1; const cams = {};
      mira.forEach((i, j) => {
        const m = camara(i, D), C = mundo(m.C, D), w = pesoDe(i), l = ver[j]; cams[i] = C; let x = m.falta * 0.5; if (i || !o.choque) peor = Math.min(peor, m.tam);
        x += 5 * Math.max(0, minT - m.tam) / minT * 0.4 - 1.2 * Math.min(0.14, m.tam);
        // un poste o una luminaria pegados a la cámara llenan la imagen aunque no tapen a nadie
        for (const q of finos) if (q.k > 0.5 && q.y1 > C[1] - 6) { const dx = q.x - C[0], dz = q.z - C[2], z = dx * D.f[0] + dz * D.f[2], m = hyp(dx, dz); if (m < 9 && z > m * 0.75) x += 0.3 * (1 - m / 12); }
        for (const q of cabezas) { const v = [q.x - C[0], q.y - C[1], q.z - C[2]], m = hyp(...v); if (m < 14 && pe(v, D.f) > m * 0.72) x += 0.9 * (1 - m / 16); }
        if (l.length) { let t = 0; for (const p of l) { let v = 0; for (const q of finos) if (v < q.k && poste(C, p, q, 0.5)) v = q.k; if (v < 0.5) for (const q of copas) if (copa(C, p, q)) { v = Math.max(v, q.k); break; } t += v; } x += 2.2 * t / l.length; }
        // edificios: que la cámara no esté dentro ni pegada a uno, y que ninguno llene la imagen
        let tapan = 0, dist = hyp(C[0] - P[i].x, C[2] + P[i].y); for (const q of cajas) if (hyp(Math.max(q[0] - C[0], 0, C[0] - q[3]), Math.max(q[2] - C[2], 0, C[2] - q[5])) < 1.5 && C[1] < q[4] + 2) { x += 0.5; break; }
        const cc = cajas.filter(q => hyp(Math.max(q[0] - C[0], 0, C[0] - q[3]), Math.max(q[2] - C[2], 0, C[2] - q[5])) < dist);
        if (cc.length) for (const sx of rx) for (const sy of ry) { const v = [0, 1, 2].map(q => D.f[q] + D.r[q] * sx * th + D.u[q] * sy * tv); if (cc.some(q => bloque(C, v, q, dist * 0.95))) tapan++; }
        x += (estr ? 3.2 : 1.8) * tapan / 15; n += x * w; W += w;
      });
      n /= W; { let t = 0; for (const i of paso) { const e = P[i], C = mundo(camara(i, D).C, D), y = alto(e.x, e.y) + 0.9; for (const u of [-0.3, 0.3]) { const p = [e.x + Math.cos(e.h) * prot.T.L * u, y, -(e.y + Math.sin(e.h) * prot.T.L * u)]; if (finos.some(q => q.k > 0.5 && poste(C, p, q, 0.3)) || copas.some(q => q.k >= 1 && copa(C, p, q.cabeza ? q : { ...q, r: q.r * 1.25 }))) t++; } if (copas.some(q => { if (q.cabeza || q.k < 1) return false; const v = [q.x - C[0], q.y - C[1], q.z - C[2]], m = hyp(...v); return m < q.r * 4 && pe(v, D.f) > m * 0.6; })) t += 1.5; } n += 1.6 * t / Math.max(1, paso.length); }
      if (peor < 0.07) n += 0.5 * (0.07 - peor) / 0.07;
      // De lado se entiende mejor quién llega a quién; justo por detrás o de cara, los vehículos se tapan. Se prefiere ir con el sentido de la marcha.
      let tp = 0, tw = 0; for (const s of S) { const i = lim(Math.round(s.t / PASO), 0, N), C = cams[i] || (cams[i] = mundo(camara(i, D).C, D)); tp += tapado([s], C) * s.peso; tw += s.peso; }
      const kc = G ? lim(Math.round(o.choque.t / PASO), 0, N) : 0, Cg = G ? cams[kc] || mundo(camara(kc, D).C, D) : null;
      n += 1.7 * tp / Math.max(1, tw) + (G ? 3 * Math.max(0, noSeVe(G, Cg) - 0.25) : 0) + (giro > 90 ? 0.12 + (giro - 90) / 300 : 0) + Math.abs(giro - 40) / 500 + (el === 43 ? 0.1 : el === 26 ? 0.02 : 0);
      cands.push({ D, n, cams });
    }
    cands.sort((x, y) => x.n - y.n);
    if (o.tapa) { const l = cands.slice(0, 5); for (const x of l) { let m = 0, t = 0; mira.forEach((i, j) => { for (const p of ver[j].slice(0, 4)) { t++; if (o.tapa(x.cams[i], p)) m++; } }); x.n += 1.3 * m / Math.max(1, t); } l.sort((x, y) => x.n - y.n); cands.splice(0, 5, ...l); }
    D = cands[0].D; nota = cands[0].n;
  }
  // El recorrido entero, suavizado: primero, que nunca se acerque de más justo antes de tener que alejarse; luego, una media móvil.
  const R = []; for (let i = 0; i <= N; i++) R.push(camara(i, D).C);
  const media = (l, m) => l.map((_, i) => { const n = Math.min(m, i, N - i); let s = 0, w = 0; for (let j = -n; j <= n; j++) { const k = n + 1 - Math.abs(j); s += l[i + j] * k; w += k; } return s / w; });      // en los extremos se estrecha: al abrir, él está en su sitio
  const X = media(R.map(q => q[0]), 5), Y = media(R.map(q => q[1]), 5), Zm = R.map((_, i) => Math.min(...R.slice(Math.max(0, i - 2), i + 3).map(q => q[2] - zDe(i, D)))), Z = media(Zm, 5).map((z, i) => z + zDe(i, D)), pc = [], qc = [];
  if (estr) {      // el suavizado no puede ni alejarla de más ni sacarle del cuadro
    const Q = Z.map((z, i) => { const e = P[i], g = D.az - e.h, w = planta ? largo : Math.abs(Math.sin(g)) * largo + Math.abs(Math.cos(g)) * ancho, zp = pe([e.x, alto(e.x, e.y) + 0.8, -e.y], D.f); return centra([X[i], Y[i], z], Math.max(z, M.L[i][0].a === prot && M.L[i][0].ya ? zp - w / (2 * th * 0.083) : z), M.L[i].filter(q => (q.a === prot && M.L[i][0].ya) || q.ya), D); });
    [X, Y, Z].forEach((l, j) => media(Q.map(q => q[j]), 1).forEach((v, i) => { l[i] = v; }));
  }
  function zDe(i, D) { const e = P[i]; return pe([e.x, alto(e.x, e.y), -e.y], D.f); }
  for (let i = 0; i <= N; i++) { const C = mundo([X[i], Y[i], Z[i]], D); let q = null, y = alto(P[i].x, P[i].y); for (let j = 0; j < 3; j++) { const m = D.f[1] < -0.02 ? lim((y - C[1]) / D.f[1], 6, 400) : 60; q = [C[0] + D.f[0] * m, C[1] + D.f[1] * m, C[2] + D.f[2] * m]; if (sim.g.tipo === 'tramo') y = alto(q[0], -q[2]); } if (planta) C[2] += 0.01; pc.push(C); qc.push(q); }
  const en = t => { const x = lim(t / PASO, 0, N), i = Math.min(N - 1, Math.floor(x)), k = x - i, m = (l) => [0, 1, 2].map(j => l[i][j] + (l[i + 1][j] - l[i][j]) * k); return { p: m(pc), q: m(qc) }; };
  return { en, az: D.az, el: D.el, nota, claves, prot };
}

// ¿Se ve el punto P (three) desde p mirando a q, en la parte de la pantalla que no tapan los paneles?
export function enCuadro(p, q, P, o) {
  const f = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], n = hyp(...f), d = [P[0] - p[0], P[1] - p[1], P[2] - p[2]], pe = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; for (let i = 0; i < 3; i++) f[i] /= n;
  const m = hyp(f[0], f[2]), r = m < 1e-3 ? [1, 0, 0] : [-f[2] / m, 0, f[0] / m], u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]], z = pe(d, f); if (z <= 0) return false;
  const tv = Math.tan((o.fov || 50) * RAD / 2), x = pe(d, r) / z / (tv * o.aspecto), y = pe(d, u) / z / tv, H = o.hueco || { i: 0, d: 0, s: 0, b: 0 };
  return x > -1 + 2 * H.i + 0.03 && x < 1 - 2 * H.d - 0.03 && y > -1 + 2 * H.b + 0.03 && y < 1 - 2 * H.s - 0.05;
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

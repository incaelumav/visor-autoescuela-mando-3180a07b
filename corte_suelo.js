// corte_suelo.js — abre sitio en el suelo de un cruce o de una glorieta para una calle que los motores no dibujan: una raqueta, una diagonal, la trinchera de un túnel. No importa three.
//   cruce.corte / glorieta.corte = { huecos: [{ pts: [[x, y], …] (convexo, en el plano), h (altura de la calzada nueva: 0) }], libre: [polígonos convexos sin edificios ni árboles; además de los huecos], casas: [edificios nuevos] }
//     calles: [{ pts: [[x, y], …], ancho, acera: metros sin edificios a cada lado (6), topes: [[nx, ny, d], …] }] (solo vale lo que cumple nx·x + ny·y < d: para no levantar la avenida) = una calle dibujada: se convierte sola en huecos (la pinta calle_nueva.js)
//     diagonales: [{ k, ancho, acera, hasta }] = una calle a 45° por la esquina del cuadrante k (entre el brazo k y el siguiente): pone sola su calle, deja sitio y levanta edificios en cuña a los dos lados
//     tunel: { boca, rampa, hondo, medio } = una trinchera por el eje este-oeste que baja de |x| = rampa a |x| = boca y pasa por debajo del centro (medio: media anchura)
//   Aquí solo se quita: el asfalto nuevo, los bordillos y los muros los pone piezas_x_masivo.js.
const dentro = (P, x, y, m = 0) => { for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; if (((b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0])) / L < -m) return false; } return true; };
const antihorario = P => { let s = 0; P.forEach((a, i) => { const b = P[(i + 1) % P.length]; s += a[0] * b[1] - b[0] * a[1]; }); return s < 0 ? [...P].reverse() : P; };
const tocan = (P, Q) => { for (const [A, B] of [[P, Q], [Q, P]]) for (let i = 0; i < A.length; i++) { const a = A[i], b = A[(i + 1) % A.length], nx = b[1] - a[1], ny = a[0] - b[0]; if (B.every(p => (p[0] - a[0]) * nx + (p[1] - a[1]) * ny >= 0)) return false; } return true; };      // dos convexos

// Una línea de puntos con su ancho → cuadriláteros seguidos (solapan un poco para que no queden rendijas).
export function trozos(pts, ancho, mas = 0) {
  const n = pts.length, h = ancho / 2 + mas, L = pts.map((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, x = -(b[1] - a[1]) / l * h, y = (b[0] - a[0]) / l * h; return [[p[0] + x, p[1] + y], [p[0] - x, p[1] - y]]; });
  return L.slice(1).map((b, i) => [L[i][1], b[1], b[0], L[i][0]]);
}
export function recorta(P, topes = []) { for (const [a, b, d] of topes) { const S = []; P.forEach((p, i) => { const q = P[(i + 1) % P.length], u = d - a * p[0] - b * p[1], w = d - a * q[0] - b * q[1]; if (u >= 0) S.push(p); if ((u >= 0) !== (w >= 0)) { const f = u / (u - w); S.push([p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f]); } }); P = S; } return P; }
// Altura de la calzada del túnel a x metros del centro: recta con los dos cambios de pendiente suaves.
export function hondoEn(u, x) { const f = Math.min(1, Math.max(0, (u.rampa - Math.abs(x)) / (u.rampa - u.boca - 2))), e = 0.14; return -u.hondo * (f < e ? f * f / (2 * e) : f > 1 - e ? 1 - e - (1 - f) * (1 - f) / (2 * e) : f - e / 2) / (1 - e); }
// La geometría con el corte puesto: en los huecos, la altura es la de la calzada nueva.
export function conCorte(g, c) {
  if (!c || !c.corte) return g;
  const U = c.corte.tunel; if (U) { const a = U.boca, b = U.fin || 150, m = U.medio, caja = s => ({ pts: [[s * a, -m], [s * b, -m], [s * b, m], [s * a, m]] }); c = { ...c, corte: { ...c.corte, huecos: [...(c.corte.huecos || []), caja(1), caja(-1)] } }; }
  const DG = c.corte.diagonales || [], K = [...(c.corte.calles || []), ...DG.map(d => { const u = [Math.SQRT1_2, Math.SQRT1_2], a = (g.hw ? Math.max(g.hw[d.k], g.hw[(d.k + 1) % 4]) : g.Rout) * Math.SQRT2 + 1, b = d.hasta || 150; return { pts: [a, (a + b) / 2, b].map(s => gira([u[0] * s, u[1] * s], d.k)), eje: d.eje, ancho: d.ancho, acera: 0.5 }; })], H = [...(c.corte.huecos || []), ...K.flatMap(k => trozos(k.pts, k.ancho).map(P => recorta(P, k.topes)).filter(P => P.length > 2).map(pts => ({ pts })))].map(h => ({ h: 0, ...h, pts: antihorario(h.pts) })), L = [...(U ? [] : H.map(h => h.pts)), ...[...(c.corte.libre || []), ...K.flatMap(k => trozos(k.pts, k.ancho, k.acera ?? 6))].map(antihorario)], antes = g.altura || (() => 0);
  if (U) {      // el mismo punto está arriba (el anillo) y abajo (el túnel): decide el rumbo de quien pasa
    const eje = h => h != null && Math.abs(Math.sin(h)) < 0.35, abajo = (x, y, h) => Math.abs(y) < U.medio && (Math.abs(x) >= U.boca || eje(h));
    return { ...g, bajo: U, corte: { huecos: H, calles: K, diagonales: DG, libre: L, casas: [] }, altura: (x, y, h) => (abajo(x, y, h) ? hondoEn(U, x) : antes(x, y)), cabeceoEn: (x, y, h) => (abajo(x, y, h) ? Math.atan((hondoEn(U, x + 0.5) - hondoEn(U, x - 0.5)) * Math.cos(h)) : 0) };
  }
  return { ...g, corte: { huecos: H, calles: K, diagonales: DG, libre: L, casas: c.corte.casas || [] }, altura: (x, y) => { for (const h of H) if (dentro(h.pts, x, y)) return h.h; return antes(x, y); } };
}

// Quita del plan de la ciudad lo que caiga dentro y añade los edificios nuevos.
function gira(p, k) { k = ((k % 4) + 4) % 4; return k === 0 ? p : k === 1 ? [-p[1], p[0]] : k === 2 ? [-p[0], -p[1]] : [p[1], -p[0]]; }
export function cortaPlan(pl) {
  const c = pl && pl.g && pl.g.corte; if (!c) return pl;
  const Q = c.libre, punto = m => o => !Q.some(P => dentro(P, o.x, o.y, m)), caja = (k, [a, b, d, e]) => antihorario([[a, b], [d, b], [d, e], [a, e]].map(p => gira(p, k))), poli = P => !Q.some(q => tocan(antihorario(P), q));
  const bloque = o => { const [p0, q0, p1, q1] = o.r || o.a; return poli(caja(o.k, [p0, q0, p1, q1])); };
  const nuevas = [...c.casas], F = 12; for (const d of c.diagonales) nuevas.push(...cunia(pl, d, F, Q));
  pl.edif = [...pl.edif.filter(e => poli(e.pts)), ...nuevas.map((e, i) => ({ k: 0, plantas: 5, estilo: 'yeso', tono: [0.95, 0.9, 0.8], balcon: 1, reja: 'reja', teja: false, semilla: 900 + i * 37, ...e }))];
  pl.arboles = pl.arboles.filter(punto(1.6)); pl.mob = pl.mob.filter(punto(0.9)); pl.focos = pl.focos.filter(([x, y]) => punto(0.9)({ x, y })); pl.lejos = pl.lejos.filter(bloque); pl.patio = pl.patio.filter(bloque);
  pl.parterres = pl.parterres.filter(p => { const w = p.cen || gira([(p.a0 + p.a1) / 2, p.sg * p.b], p.q); return punto(3.4)({ x: w[0], y: w[1] }); });
  return pl;
}

// Edificios a los dos lados de una diagonal: la cuña de cada avenida y una fila en paralelogramos hacia dentro. Añade a Q lo que hay que despejar.
function cunia(pl, d, F, Q) {
  const q = pl.CUAD.find(x => x.k === d.k); if (!q) return []; const s = (d.ancho / 2 + (d.acera ?? 4.6)) * Math.SQRT2, R = [], TON = [[0.95, 0.9, 0.8], [0.86, 0.72, 0.55], [0.9, 0.88, 0.84], [0.8, 0.62, 0.5]], EST = ['yeso', 'ladrillo', 'ocre', 'piedra']; let i = d.k * 5;
  for (const esp of [false, true]) {      // un lado y su espejo
    const f = esp ? q.f1 : q.f0, M = P => { const L = P.map(p => gira(esp ? [p[1], p[0]] : p, d.k)); return esp ? L.reverse() : L; }, C = c => (esp ? [c[2], c[1], c[0], c[3]] : c), mete = (P, c) => { R.push({ pts: M(P), calle: C(c), k: d.k, plantas: 4 + (i * 7 % 3), estilo: EST[i % 4], tono: TON[i % 4], semilla: 500 + i * 41 }); i++; };
    const x0 = f + s, fin = (esp ? q.Q1 : q.P1) - F, atras = gira([1, 0], 0) && pl.edif.filter(e => e.k === d.k && !e.bajo).map(e => e.pts.map(p => { const w = gira(p, 4 - d.k); return esp ? [w[1], w[0]] : w; })).filter(P => Math.min(...P.map(p => p[1])) < f + 0.5 && Math.min(...P.map(p => p[0])) > x0 + 15).map(P => Math.min(...P.map(p => p[0])));
    const X = Math.min(fin, ...atras), n = Math.max(1, Math.round((X - x0) / 15)), an = (X - x0) / n; Q.push(antihorario(M([[(esp ? q.f0 : q.f1) - 2, f - 1], [X - 0.3, f - 1], [X - 0.3, f + F + 0.5], [(esp ? q.f0 : q.f1) - 2, f + F + 0.5]])));
    for (let j = 0; j < n; j++) { const a = x0 + an * j, b = a + an; mete(j ? [[a, f], [b, f], [b, f + F], [a, f + F]] : [[a, f], [b, f], [b, f + F], [a + F, f + F]], j ? [2, 0, 1, 0] : [2, 0, 1, 2]); }
    const y0 = f + F, L = 12, m = Math.max(0, Math.floor((fin - 2 - 14 - s - y0) / L)); if (m) Q.push(antihorario(M([[y0 - 2, y0 + 0.6], [y0 + s + 15, y0 + 0.6], [y0 + m * L + s + 15, y0 + m * L], [y0 + m * L - 2, y0 + m * L]])));
    for (let j = 0; j < m; j++) { const y = y0 + j * L; mete([[y + L + s, y + L], [y + s, y], [y + s + 14, y], [y + L + s + 14, y + L]], [2, j ? 0 : 1, 1, j < m - 1 ? 0 : 2]); }
  }
  return R;
}
// El campo lejano (el disco enorme de ambiente.js) asoma dentro de una trinchera honda: se le abre el mismo hueco. Devuelve cómo dejarlo como estaba.
export function cortaCampo(escena, corte) {
  const o = escena && escena.getObjectByName('campo lejano'); if (!o) return () => {}; const antes = o.geometry, g = antes.clone(); g.userData = {};
  for (const h of corte.huecos) corta(g, { pts: h.pts, x0: Math.min(...h.pts.map(p => p[0])), x1: Math.max(...h.pts.map(p => p[0])), y0: Math.min(...h.pts.map(p => p[1])), y1: Math.max(...h.pts.map(p => p[1])) }); o.geometry = g; return () => { o.geometry = antes; g.dispose(); };
}
// Recorta de las mallas del suelo lo que caiga dentro de los huecos (triángulo a triángulo, con todos sus atributos). Se puede llamar otra vez cuando llega lo que tarda: cada geometría se corta una sola vez.
export function cortaSuelo(grupo, corte) {
  if (!corte) return;
  const P = corte.huecos.map(h => ({ pts: h.pts, x0: Math.min(...h.pts.map(p => p[0])), x1: Math.max(...h.pts.map(p => p[0])), y0: Math.min(...h.pts.map(p => p[1])), y1: Math.max(...h.pts.map(p => p[1])) }));
  grupo.traverse(o => {
    if (o.isBatchedMesh || !o.geometry) return;
    if (o.isInstancedMesh) { if (o.userData.corte) return; o.userData.corte = true; const e = o.instanceMatrix.array; let toca = false; for (let i = 0; i < o.count; i++) { const x = e[i * 16 + 12], y = -e[i * 16 + 14]; if (P.some(p => dentro(p.pts, x, y, 0.3))) { for (let k = 0; k < 12; k++) e[i * 16 + k] = 0; toca = true; } } if (toca) o.instanceMatrix.needsUpdate = true; return; }
    const g = o.geometry; if (!o.isMesh || !g.attributes.position || g.userData.corte || /^ciudad-(edif|fach|lejos|casas)/.test(o.name)) return; g.userData.corte = true;
    if (o.parent !== grupo && o.parent.parent !== grupo) return; o.updateMatrix(); if (o.matrix.elements.some((v, i) => Math.abs(v - (i % 5 ? 0 : 1)) > 1e-6)) { o.geometry = g.clone().applyMatrix4(o.matrix); o.geometry.userData.corte = true; o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.set(1, 1, 1); for (const p of P) corta(o.geometry, p); return; }
    for (const p of P) corta(g, p);
  });
}
export function corta(g, P) {
  const N = Object.keys(g.attributes), A = N.map(n => g.attributes[n]), pos = g.attributes.position, idx = g.index, n = idx ? idx.count : pos.count, I = [], mas = N.map(() => []); if (A.some(a => a.isInterleavedBufferAttribute)) return;
  let V = pos.count, toca = false; const grupos = g.groups.length ? g.groups.map(q => ({ ...q })) : null, X = i => pos.getX(i), Y = i => -pos.getZ(i), lee = i => A.map(a => Array.from(a.array.slice(i * a.itemSize, (i + 1) * a.itemSize)));
  const lista = grupos || [{ start: 0, count: n }], tope = 1.4;
  for (const q of lista) {
    const ini = I.length, fin = Math.min(n, q.start + q.count);
    for (let t = q.start; t < fin; t += 3) {
      const a = idx ? idx.getX(t) : t, b = idx ? idx.getX(t + 1) : t + 1, c = idx ? idx.getX(t + 2) : t + 2, xs = [X(a), X(b), X(c)], ys = [Y(a), Y(b), Y(c)];
      if (Math.max(...xs) <= P.x0 || Math.min(...xs) >= P.x1 || Math.max(...ys) <= P.y0 || Math.min(...ys) >= P.y1 || Math.min(pos.getY(a), pos.getY(b), pos.getY(c)) > tope) { I.push(a, b, c); continue; }
      let dent = [{ x: xs[0], y: ys[0], v: [1, 0, 0] }, { x: xs[1], y: ys[1], v: [0, 1, 0] }, { x: xs[2], y: ys[2], v: [0, 0, 1] }]; const fuera = [];
      for (let i = 0; i < P.pts.length && dent.length > 2; i++) {
        const p = P.pts[i], r = P.pts[(i + 1) % P.pts.length], d = w => (r[0] - p[0]) * (w.y - p[1]) - (r[1] - p[1]) * (w.x - p[0]), D = [], F = [];
        for (let k = 0; k < dent.length; k++) { const u = dent[k], w = dent[(k + 1) % dent.length], du = d(u), dw = d(w); (du >= 0 ? D : F).push(u); if ((du >= 0) !== (dw >= 0)) { const f = du / (du - dw), m = { x: u.x + (w.x - u.x) * f, y: u.y + (w.y - u.y) * f, v: u.v.map((z, j) => z + (w.v[j] - z) * f) }; D.push(m); F.push(m); } }
        if (F.length > 2) fuera.push(F); dent = D;
      }
      if (dent.length < 3) { I.push(a, b, c); continue; }
      toca = true; const L = [lee(a), lee(b), lee(c)];
      for (const F of fuera) { const base = V; for (const w of F) { A.forEach((at, j) => { for (let k = 0; k < at.itemSize; k++) mas[j].push(L[0][j][k] * w.v[0] + L[1][j][k] * w.v[1] + L[2][j][k] * w.v[2]); }); V++; } for (let k = 1; k < F.length - 1; k++) I.push(base, base + k, base + k + 1); }
    }
    q.nIni = ini; q.nCount = I.length - ini;
  }
  if (!toca) return;
  A.forEach((a, j) => { const T = new a.array.constructor(V * a.itemSize); T.set(a.array.subarray(0, pos.count * a.itemSize)); T.set(mas[j], pos.count * a.itemSize); g.setAttribute(N[j], new a.constructor(T, a.itemSize, a.normalized)); });
  g.setIndex(I); if (grupos) { g.clearGroups(); for (const q of grupos) g.addGroup(q.nIni, q.nCount, q.materialIndex); }
}

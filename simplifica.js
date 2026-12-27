// simplifica.js — quita triángulos a una malla conservando su forma. Lo usa niveles.js; trabaja en segundo plano (como «worker») para no parar la imagen.
// Simplifica una geometría juntando vértices vecinos por orden de lo que se nota (cuádricas de error). metas: triángulos de cada versión, de más a
// menos. Devuelve [{ indice, error, normales }]; error, en metros: lo que se ha movido la
// superficie, sin contar las piezas sueltas diminutas que desaparecen.
// g: { pos, nor, col, uv, indice } como listas de números (nor, col, uv e indice pueden faltar).
// Normales nuevas, una por esquina: con tan pocos triángulos las de antes ya no casan con la forma y salían manchas negras.
function normales(P, N, E, nt, suelda) {
  const F = new Float32Array(nt * 9), cara = new Float32Array(nt * 4), de = new Map();
  for (let t = 0; t < nt; t++) {
    const a = E[t * 3] * 3, b = E[t * 3 + 1] * 3, c = E[t * 3 + 2] * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], wx = P[c] - P[a], wy = P[c + 1] - P[a + 1], wz = P[c + 2] - P[a + 2];
    let x = uy * wz - uz * wy, y = uz * wx - ux * wz, z = ux * wy - uy * wx; const m = Math.hypot(x, y, z) || 1e-12;
    const s = N && x * (N[a] + N[b] + N[c]) + y * (N[a + 1] + N[b + 1] + N[c + 1]) + z * (N[a + 2] + N[b + 2] + N[c + 2]) < 0 ? -1 : 1;
    cara[t * 4] = x * s / m; cara[t * 4 + 1] = y * s / m; cara[t * 4 + 2] = z * s / m; cara[t * 4 + 3] = m;
    for (let k = 0; k < 3; k++) { const w = suelda[E[t * 3 + k]]; let l = de.get(w); if (!l) de.set(w, l = []); l.push(t); }
  }
  for (let t = 0; t < nt; t++) for (let k = 0; k < 3; k++) {
    let x = 0, y = 0, z = 0; const q = t * 4;
    for (const o of de.get(suelda[E[t * 3 + k]])) { const p = o * 4; if (cara[p] * cara[q] + cara[p + 1] * cara[q + 1] + cara[p + 2] * cara[q + 2] > 0.6) { x += cara[p] * cara[p + 3]; y += cara[p + 1] * cara[p + 3]; z += cara[p + 2] * cara[p + 3]; } }
    const m = Math.hypot(x, y, z) || 1; F[t * 9 + k * 3] = x / m; F[t * 9 + k * 3 + 1] = y / m; F[t * 9 + k * 3 + 2] = z / m;
  }
  return F;
}
export function simplifica(g, metas) {
  const P = g.pos, N = g.nor, C = g.col, T = g.uv, nv = P.length / 3, ix = g.indice, nt0 = (ix ? ix.length : nv) / 3 | 0;
  // vértices que están en el mismo sitio cuentan como uno
  const suelda = new Int32Array(nv), sitio = new Map(), X = [];
  for (let i = 0; i < nv; i++) { const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], k = Math.round(x * 5000) + ',' + Math.round(y * 5000) + ',' + Math.round(z * 5000); let w = sitio.get(k); if (w === undefined) { w = X.length / 3; sitio.set(k, w); X.push(x, y, z); } suelda[i] = w; }
  const n = X.length / 3, ini = new Int32Array(n + 1), lista = new Int32Array(nv);
  for (let i = 0; i < nv; i++) ini[suelda[i] + 1]++; for (let i = 0; i < n; i++) ini[i + 1] += ini[i]; { const c = ini.slice(); for (let i = 0; i < nv; i++) lista[c[suelda[i]]++] = i; }
  let E = new Int32Array(nt0 * 3), nt = 0;                        // esquinas de cada triángulo (vértice original)
  for (let t = 0; t < nt0; t++) { const a = ix ? ix[t * 3] : t * 3, b = ix ? ix[t * 3 + 1] : t * 3 + 1, c = ix ? ix[t * 3 + 2] : t * 3 + 2; if (suelda[a] === suelda[b] || suelda[b] === suelda[c] || suelda[a] === suelda[c]) continue; E[nt * 3] = a; E[nt * 3 + 1] = b; E[nt * 3 + 2] = c; nt++; }
  const Q = new Float64Array(n * 11);                             // cuádrica (10) y peso
  const plano = (w, a, b, c, d, p) => { const o = w * 11; Q[o] += p * a * a; Q[o + 1] += p * a * b; Q[o + 2] += p * a * c; Q[o + 3] += p * a * d; Q[o + 4] += p * b * b; Q[o + 5] += p * b * c; Q[o + 6] += p * b * d; Q[o + 7] += p * c * c; Q[o + 8] += p * c * d; Q[o + 9] += p * d * d; Q[o + 10] += p; };
  const vale = (o, x, y, z) => Q[o] * x * x + 2 * Q[o + 1] * x * y + 2 * Q[o + 2] * x * z + 2 * Q[o + 3] * x + Q[o + 4] * y * y + 2 * Q[o + 5] * y * z + 2 * Q[o + 6] * y + Q[o + 7] * z * z + 2 * Q[o + 8] * z + Q[o + 9];
  const dC = (a, b) => Math.abs(C[a * 3] - C[b * 3]) + Math.abs(C[a * 3 + 1] - C[b * 3 + 1]) + Math.abs(C[a * 3 + 2] - C[b * 3 + 2]);
  const colorDistinto = (a, b) => C && dC(a, b) > 0.06;
  {
    const lados = new Map(), nor = new Float64Array(nt * 3);
    for (let t = 0; t < nt; t++) {
      const a = suelda[E[t * 3]] * 3, b = suelda[E[t * 3 + 1]] * 3, c = suelda[E[t * 3 + 2]] * 3, ux = X[b] - X[a], uy = X[b + 1] - X[a + 1], uz = X[b + 2] - X[a + 2], wx = X[c] - X[a], wy = X[c + 1] - X[a + 1], wz = X[c + 2] - X[a + 2];
      let x = uy * wz - uz * wy, y = uz * wx - ux * wz, z = ux * wy - uy * wx; const m = Math.hypot(x, y, z) || 1e-12; x /= m; y /= m; z /= m; nor[t * 3] = x; nor[t * 3 + 1] = y; nor[t * 3 + 2] = z;
      const d = -(x * X[a] + y * X[a + 1] + z * X[a + 2]); for (const w of [a, b, c]) plano(w / 3, x, y, z, d, m / 2);
      for (let k = 0; k < 3; k++) { const p = E[t * 3 + k], q = E[t * 3 + (k + 1) % 3], i = suelda[p], j = suelda[q], K = i < j ? i * n + j : j * n + i, l = lados.get(K); if (!l) lados.set(K, [t, p, q, i, j, 1]); else { l[5]++; if (colorDistinto(p, l[3] === i ? l[1] : l[2]) || colorDistinto(q, l[3] === i ? l[2] : l[1])) l[5] = 9; } }
    }
    for (const [t, , , i, j, veces] of lados.values()) if (veces !== 2) {      // bordes y cambios de color: que no se muevan de sitio
      const a = i * 3, b = j * 3, ux = X[b] - X[a], uy = X[b + 1] - X[a + 1], uz = X[b + 2] - X[a + 2], L = Math.hypot(ux, uy, uz) || 1e-9, nx = nor[t * 3], ny = nor[t * 3 + 1], nz = nor[t * 3 + 2];
      let x = uy * nz - uz * ny, y = uz * nx - ux * nz, z = ux * ny - uy * nx; const m = Math.hypot(x, y, z) || 1; x /= m; y /= m; z /= m; const d = -(x * X[a] + y * X[a + 1] + z * X[a + 2]);
      plano(i, x, y, z, d, L * L * 10); plano(j, x, y, z, d, L * L * 10);
    }
  }
  // de los vértices que hay en un sitio, el que más se parece al que se quita (normal, color y textura)
  const parecido = (a, w) => {
    let mejor = lista[ini[w]], md = Infinity;
    for (let i = ini[w]; i < ini[w + 1]; i++) {
      const b = lista[i]; let d = 0;
      if (N) d += 1 - (N[a * 3] * N[b * 3] + N[a * 3 + 1] * N[b * 3 + 1] + N[a * 3 + 2] * N[b * 3 + 2]);
      if (C) d += 6 * dC(a, b);
      if (T) d += 2 * (Math.abs(T[a * 2] - T[b * 2]) + Math.abs(T[a * 2 + 1] - T[b * 2 + 1]));
      if (d < md) { md = d; mejor = b; }
    }
    return mejor;
  };
  const salida = []; let peor = 0, suma = 0, area = 0; for (let i = 0; i < n; i++) area += Q[i * 11 + 10];
  for (const meta of metas) {
    for (let vuelta = 0; vuelta < 40 && nt > meta; vuelta++) {
      // triángulos de cada vértice y lados con su coste
      const cab = new Int32Array(n + 1); for (let i = 0; i < nt * 3; i++) cab[suelda[E[i]] + 1]++; for (let i = 0; i < n; i++) cab[i + 1] += cab[i];
      const deV = new Int32Array(nt * 3), c = cab.slice(); for (let i = 0; i < nt * 3; i++) deV[c[suelda[E[i]]]++] = i / 3 | 0;
      const vistos = new Set(), U = [], V = [], K = [];
      for (let t = 0; t < nt; t++) for (let k = 0; k < 3; k++) {
        const i = suelda[E[t * 3 + k]], j = suelda[E[t * 3 + (k + 1) % 3]], key = i < j ? i * n + j : j * n + i; if (vistos.has(key)) continue; vistos.add(key);
        const oi = i * 11, oj = j * 11, a = vale(oi, X[j * 3], X[j * 3 + 1], X[j * 3 + 2]) + vale(oj, X[j * 3], X[j * 3 + 1], X[j * 3 + 2]), b = vale(oi, X[i * 3], X[i * 3 + 1], X[i * 3 + 2]) + vale(oj, X[i * 3], X[i * 3 + 1], X[i * 3 + 2]);
        if (a <= b) { U.push(i); V.push(j); K.push(a); } else { U.push(j); V.push(i); K.push(b); }
      }
      const orden = new Uint32Array(K.length); for (let i = 0; i < orden.length; i++) orden[i] = i;
      const Kf = Float64Array.from(K); orden.sort((p, q) => Kf[p] - Kf[q]);
      const fijo = new Uint8Array(n), muere = new Uint8Array(nt); let quita = nt - meta, hechos = 0; const tope = Math.max(60, orden.length * 0.35);
      for (let o = 0; o < orden.length && quita > 0 && o < tope * 2; o++) {
        const e = orden[o], u = U[e], v = V[e]; if (fijo[u] || fijo[v]) continue;
        const vx = X[v * 3], vy = X[v * 3 + 1], vz = X[v * 3 + 2]; let bien = true;
        for (let i = cab[u]; i < cab[u + 1] && bien; i++) {      // ¿alguna cara se daría la vuelta?
          const t = deV[i] * 3, a = suelda[E[t]], b = suelda[E[t + 1]], d = suelda[E[t + 2]]; if (a === v || b === v || d === v) continue;
          const g = (w, k) => X[w * 3 + k], ax = g(a, 0), ay = g(a, 1), az = g(a, 2), bx = g(b, 0), by = g(b, 1), bz = g(b, 2), dx = g(d, 0), dy = g(d, 1), dz = g(d, 2);
          const n1x = (by - ay) * (dz - az) - (bz - az) * (dy - ay), n1y = (bz - az) * (dx - ax) - (bx - ax) * (dz - az), n1z = (bx - ax) * (dy - ay) - (by - ay) * (dx - ax);
          const a2x = a === u ? vx : ax, a2y = a === u ? vy : ay, a2z = a === u ? vz : az, b2x = b === u ? vx : bx, b2y = b === u ? vy : by, b2z = b === u ? vz : bz, d2x = d === u ? vx : dx, d2y = d === u ? vy : dy, d2z = d === u ? vz : dz;
          const n2x = (b2y - a2y) * (d2z - a2z) - (b2z - a2z) * (d2y - a2y), n2y = (b2z - a2z) * (d2x - a2x) - (b2x - a2x) * (d2z - a2z), n2z = (b2x - a2x) * (d2y - a2y) - (b2y - a2y) * (d2x - a2x);
          const l1 = Math.hypot(n1x, n1y, n1z), l2 = Math.hypot(n2x, n2y, n2z); if (n1x * n2x + n1y * n2y + n1z * n2z < 0.25 * l1 * l2) bien = false;
        }
        if (!bien) continue;
        for (let i = cab[u]; i < cab[u + 1]; i++) {
          const t = deV[i]; let toca = false;
          for (let k = 0; k < 3; k++) { const w = suelda[E[t * 3 + k]]; fijo[w] = 1; if (w === v) toca = true; }
          if (toca) { if (!muere[t]) { muere[t] = 1; quita--; } } else for (let k = 0; k < 3; k++) if (suelda[E[t * 3 + k]] === u) E[t * 3 + k] = parecido(E[t * 3 + k], v);
        }
        for (let i = cab[v]; i < cab[v + 1]; i++) for (let k = 0; k < 3; k++) fijo[suelda[E[deV[i] * 3 + k]]] = 1;
        for (let k = 0; k < 11; k++) Q[v * 11 + k] += Q[u * 11 + k];
        const er = Math.sqrt(Math.max(0, Kf[e]) / (Q[v * 11 + 10] || 1)); if (er > peor) peor = er; suma += Kf[e]; hechos++;
      }
      let m = 0; for (let t = 0; t < nt; t++) if (!muere[t]) { if (m !== t) { E[m * 3] = E[t * 3]; E[m * 3 + 1] = E[t * 3 + 1]; E[m * 3 + 2] = E[t * 3 + 2]; } m++; } nt = m;
      if (!hechos) break;
    }
    salida.push({ indice: nv < 65535 ? Uint16Array.from(E.subarray(0, nt * 3)) : Uint32Array.from(E.subarray(0, nt * 3)), error: Math.min(peor, 5 * Math.sqrt(suma / (area || 1))), normales: normales(P, N, E, nt, suelda) });
  }
  return salida;
}
// en segundo plano: llega { id, g, metas } y vuelve { id, l }
if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) self.onmessage = e => {
  const { id, g, metas } = e.data; let l = null; try { l = simplifica(g, metas); } catch (x) { l = null; }
  self.postMessage({ id, l }, l ? l.flatMap(v => [v.indice.buffer, v.normales.buffer]) : []);
};

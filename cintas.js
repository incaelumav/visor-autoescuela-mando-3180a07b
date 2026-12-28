// cintas.js — calzadas sueltas que no siguen la vía recta: los ramales y el puente de un enlace, un lazo, un camino de tierra. Solo cuentas (sin three): lo usan tramos.js
// (por dónde y a qué altura va un paso «ruta»), enlace_puente.js y tierra.js (que las dibujan).
//   via.cintas: [{ p: [[u, der, alto], …], ini, fin, ancho: 5, … }]     por los puntos, sin esquinas. alto: solo donde se quiera fijar; entre medias, rampa seguida.
//        ini y fin: rumbo al empezar y al acabar, en grados a la derecha del sentido +. Lo demás (líneas, tierra, puente…) lo explica quien la dibuja.
const hyp = Math.hypot, PI = Math.PI;
// Hermite con las tangentes de Catmull-Rom. P: [[u, der], …]; t0 y t1: tangentes de los extremos o null. → { U, E, S, I }  (I: en qué tramo cae cada muestra; las del punto i van en K[i])
export function curva(P, t0, t1, paso = 0.25) {
  const n = P.length, D = (i, j) => hyp(P[i][0] - P[j][0], P[i][1] - P[j][1]) || 1e-6, T = P.map((p, i) => {
    if (i === 0 && t0) return t0; if (i === n - 1 && t1) return t1;
    if (i === 0) { const k = D(0, 1); return [(P[1][0] - p[0]) / k, (P[1][1] - p[1]) / k]; }
    if (i === n - 1) { const k = D(i, i - 1); return [(p[0] - P[i - 1][0]) / k, (p[1] - P[i - 1][1]) / k]; }
    const k0 = D(i, i - 1), k1 = D(i + 1, i), x = ((p[0] - P[i - 1][0]) / k0 * k1 + (P[i + 1][0] - p[0]) / k1 * k0), y = ((p[1] - P[i - 1][1]) / k0 * k1 + (P[i + 1][1] - p[1]) / k1 * k0), m = hyp(x, y) || 1; return [x / m, y / m];
  });
  const U = [P[0][0]], E = [P[0][1]], S = [0], K = [0], J = [0];
  for (let i = 1; i < n; i++) { const k = D(i, i - 1), m = Math.max(2, Math.ceil(k / paso)), o = P[i - 1], q = P[i];
    for (let j = 1; j <= m; j++) { const f = j / m, f2 = f * f, f3 = f2 * f, b1 = 2 * f3 - 3 * f2 + 1, b2 = f3 - 2 * f2 + f, b3 = 3 * f2 - 2 * f3, b4 = f3 - f2;
      const u = b1 * o[0] + b2 * k * T[i - 1][0] + b3 * q[0] + b4 * k * T[i][0], e = b1 * o[1] + b2 * k * T[i - 1][1] + b3 * q[1] + b4 * k * T[i][1]; S.push(S.at(-1) + hyp(u - U.at(-1), e - E.at(-1))); U.push(u); E.push(e); J.push(i); } K.push(S.length - 1); }
  return { U, E, S, K, J };
}
export const rumboDe = g => [Math.cos(g * PI / 180), Math.sin(g * PI / 180)];
const suaveRampa = f => { const a = 0.22, k = 1 / (1 - a); return f < a ? k * f * f / (2 * a) : f > 1 - a ? 1 - k * (1 - f) * (1 - f) / (2 * a) : k * (f - a / 2); };      // pendiente seguida, con los extremos redondeados
export function alturas(P, C) {      // altura de cada muestra a partir de las de los puntos que la dicen
  const Z = new Array(C.S.length).fill(0), F = P.map((p, i) => [C.S[C.K[i]], p[2]]).filter(x => x[1] != null); if (!F.length) return Z;
  C.S.forEach((s, i) => { let k = F.findIndex(x => x[0] >= s); if (k < 0) Z[i] = F.at(-1)[1]; else if (k === 0) Z[i] = F[0][1]; else { const [s0, z0] = F[k - 1], [s1, z1] = F[k]; Z[i] = z0 + (z1 - z0) * suaveRampa((s - s0) / (s1 - s0 || 1)); } }); return Z;
}
export function creaCintas(lista) {
  const L = lista.map(q => { const C = curva(q.p, q.ini != null ? rumboDe(q.ini) : null, q.fin != null ? rumboDe(q.fin) : null, 1); return { ...C, Z: alturas(q.p, C), w: q.ancho ?? 5, q }; });
  // altura del piso en (u, der) para quien viene a la altura z: la cinta que pisa, si está a menos de un metro de esa altura; si no, el suelo (quien pasa por debajo del puente)
  const alto = (u, e, z) => { let m = null; for (const c of L) { let b = 1e9, k = -1; for (let i = 0; i < c.U.length; i++) { const d = hyp(c.U[i] - u, c.E[i] - e); if (d < b) { b = d; k = i; } } if (b < c.w / 2 + 0.6 && Math.abs(c.Z[k] - z) < 1.2 && (m == null || Math.abs(c.Z[k] - z) < Math.abs(m - z))) m = c.Z[k]; } return m ?? (Math.abs(z) < 1.2 ? null : z); };
  return { L, alto, campo: (u, e, pav) => { const f = Math.max(0, Math.min(1, (Math.abs(e) - pav - 0.4) / 2)); return -0.24 * f * f * (3 - 2 * f); } };
}

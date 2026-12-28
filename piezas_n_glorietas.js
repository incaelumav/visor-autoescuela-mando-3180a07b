// piezas_n_glorietas.js — lo que se ve en «Glorietas especiales» y no estaba en las demás piezas. Lo llama piezas_nuevas.js. No importa three: se le pasa.
//   esc.semGlorieta: [{ donde: 'anillo', brazo: q, verde: [[t0, t1], …] }      la línea del anillo que hay antes del brazo q (la de la glorieta partida, o a «grados» del brazo): a los dos lados, y se repite al otro lado de la vía
//                      { donde: 'entrada', brazo: q, verde }                   la entrada de ese brazo
//                      { donde: 'via', brazo: q, luz: [[t, 'h' | 'v'], …] }]     el tranvía que llega por ese brazo: franja blanca
import { creaSemaforos } from './semaforos_piezas.js?v=3033a333ca';
import { taller } from './piezas_util.js?v=3033a333ca';
import { aceraDe } from './glorietas_especiales.js?v=3033a333ca';
const RAD = Math.PI / 180;
//   esc.guiaEntre: { pts: [[x, y], …] }     guía discontinua en el suelo (carriles que salen juntos)
export const hay = (sim, esc) => sim.g.tipo === 'glorieta' && !!(esc.semGlorieta || esc.guiaEntre);
export function sitiosSem(g, lista) {
  const S = [];
  for (const s of lista) {
    const c = Math.cos(s.brazo * Math.PI / 2), n = Math.sin(s.brazo * Math.PI / 2), en = (a, b) => [a * c - b * n, a * n + b * c], P = g.partida;
    const lin = s.grados ?? (P && P.linea);
    if (s.donde === 'anillo') for (const [r, d] of [[aceraDe(g, lin + 3) + 1.4, 3], [g.R0 - 1, 4], [g.R0 - 1, -2 * lin - 4]]) { const G = (s.brazo * 90 - lin - d) * RAD; S.push({ tipo: 'circular', verde: s.verde, x: r * Math.cos(G), y: r * Math.sin(G), hacia: [Math.sin(G), -Math.cos(G)], alto: r < g.R0 ? 0.16 : 0.1 }); }
    if (s.donde === 'entrada') { const [x, y] = en(g.Rout + 7.5, g.med + g.w * g.nEnt + 2.6); S.push({ tipo: 'circular', verde: s.verde, x, y, hacia: [c, n], alto: 0.1 }); }
    if (s.donde === 'via') { const [x, y] = en(g.Rout + 3.5, 0); S.push({ tipo: 'franja', luz: s.luz, x, y, hacia: [c, n], alto: 0.02 }); }
  }
  return S;
}
export function monta(sim, esc, v, THREE, grupo) {
  const L = [], S = (v && v.semGlorieta) || esc.semGlorieta; if (S) L.push(creaSemaforos(THREE, grupo, sitiosSem(sim.g, S)));
  if (esc.guiaEntre) L.push(guia(THREE, grupo, esc.guiaEntre.pts));
  return { ponTiempo(t) { for (const x of L) x.ponTiempo(t); }, libera() { for (const x of L) x.libera(); } };
}
function guia(THREE, padre, F) {      // trazos de 1 m con huecos de 1 m por una línea de puntos
  const G = new THREE.Group(); G.name = 'guia-salida'; padre.add(G); const T = taller(THREE, G), c = [0]; for (let i = 1; i < F.length; i++) c.push(c[i - 1] + Math.hypot(F[i][0] - F[i - 1][0], F[i][1] - F[i - 1][1]));
  const en = s => { let i = 1; while (i < F.length - 1 && c[i] < s) i++; const k = Math.min(1, (s - c[i - 1]) / (c[i] - c[i - 1])), a = F[i - 1], b = F[i], l = c[i] - c[i - 1]; return { p: [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k], n: [-(b[1] - a[1]) / l, (b[0] - a[0]) / l] }; };
  T.mat('blanca', () => T.std(0xf2f2ee, { roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 }));
  for (let s = 0; s < c[c.length - 1] - 1; s += 2) for (const [u, w] of [[s, s + 0.5], [s + 0.5, s + 1]]) { const a = en(u), b = en(w), q = (o, d) => [o.p[0] + o.n[0] * d, 0.03, -(o.p[1] + o.n[1] * d)]; T.cuad('blanca', [q(a, -0.075), q(b, -0.075), q(b, 0.075), q(a, 0.075)]); }
  T.cierra(G, 'guia-'); return { ponTiempo() {}, libera() { T.libera(); G.removeFromParent(); } };
}

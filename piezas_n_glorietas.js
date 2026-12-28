// piezas_n_glorietas.js — lo que se ve en «Glorietas especiales» y no estaba en las demás piezas. Lo llama piezas_nuevas.js. No importa three: se le pasa.
//   esc.semGlorieta: [{ donde: 'anillo', brazo: q, verde: [[t0, t1], …] }      la línea del anillo que hay antes del brazo q (glorieta partida): a los dos lados, y se repite al otro lado de la vía
//                      { donde: 'entrada', brazo: q, verde }                   la entrada de ese brazo
//                      { donde: 'via', brazo: q, luz: [[t, 'h' | 'v'], …] }]     el tranvía que llega por ese brazo: franja blanca
import { creaSemaforos } from './semaforos_piezas.js?v=b1ab9f6d64';
import { aceraDe } from './glorietas_especiales.js?v=b1ab9f6d64';
const RAD = Math.PI / 180;
export const hay = (sim, esc) => sim.g.tipo === 'glorieta' && !!esc.semGlorieta;
export function sitiosSem(g, lista) {
  const S = [];
  for (const s of lista) {
    const c = Math.cos(s.brazo * Math.PI / 2), n = Math.sin(s.brazo * Math.PI / 2), en = (a, b) => [a * c - b * n, a * n + b * c], P = g.partida;
    if (s.donde === 'anillo') for (const [r, d] of [[aceraDe(g, P.linea + 3) + 1.4, 3], [g.R0 - 1, 4], [g.R0 - 1, -2 * P.linea - 4]]) { const G = (s.brazo * 90 - P.linea - d) * RAD; S.push({ tipo: 'circular', verde: s.verde, x: r * Math.cos(G), y: r * Math.sin(G), hacia: [Math.sin(G), -Math.cos(G)], alto: r < g.R0 ? 0.16 : 0.1 }); }
    if (s.donde === 'entrada') { const [x, y] = en(g.Rout + 7.5, g.med + g.w * g.nEnt + 2.6); S.push({ tipo: 'circular', verde: s.verde, x, y, hacia: [c, n], alto: 0.1 }); }
    if (s.donde === 'via') { const [x, y] = en(g.Rout + 3.5, 0); S.push({ tipo: 'franja', luz: s.luz, x, y, hacia: [c, n], alto: 0.02 }); }
  }
  return S;
}
export function monta(sim, esc, v, THREE, grupo) { return creaSemaforos(THREE, grupo, sitiosSem(sim.g, (v && v.semGlorieta) || esc.semGlorieta)); }

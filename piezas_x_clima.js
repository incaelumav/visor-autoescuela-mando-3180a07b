// piezas_x_clima.js — lo que se ve en «Tiempo extremo y desvíos» y no estaba en las demás piezas. Lo llama piezas_nuevas.js. No importa three: se le pasa. Todo sale del segundo t.
//   riada, sueltos      → flota.js (las cuentas) y agua_viva.js (el agua y lo que arrastra)
//   lo demás (temporal.js): escalinata, pasoInferior, ventisca, calima, hojas, arbolCae, rayos, salpica, piedra, indica, puenteAlto. Cada uno se explica en ese archivo.
import { riadaDe } from './flota.js?v=5b26c4c451';
import { montaRiada } from './agua_viva.js?v=5b26c4c451';
import { PIEZAS } from './temporal.js?v=5b26c4c451';
const de = (esc, v, k) => (v && v[k] !== undefined ? v[k] : esc && esc[k]), todo = q => q !== undefined && q !== null && q !== false;
export const hay = (sim, esc, v) => !!riadaDe(sim, esc, v || {}) || Object.keys(PIEZAS).some(k => todo(de(esc, v, k)));      // true si esta escena usa alguna pieza de aquí
export function monta(sim, esc, v, THREE, grupo, VEH, cuando) {
  const G = new THREE.Group(); G.name = 'x_clima'; grupo.add(G); const c = { sim, g: sim.g, esc, v, THREE, G, VEH, cuando }, r = riadaDe(sim, esc, v || {});
  const L = [...(r ? [montaRiada(sim, r, THREE, G)] : []), ...Object.keys(PIEZAS).filter(k => todo(de(esc, v, k))).map(k => PIEZAS[k](de(esc, v, k), c))];
  return { ponTiempo(t) { for (const x of L) if (x.ponTiempo) x.ponTiempo(t); }, sobre(t, q) { for (const x of L) if (x.sobre) x.sobre(t, q); }, libera() { for (const x of L) if (x.libera) x.libera(); G.removeFromParent(); } };
}

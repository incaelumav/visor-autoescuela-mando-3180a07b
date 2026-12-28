// piezas_x_vias.js — lo que se ve en «Caminos de tierra y fincas», «Peajes» y «Túneles, vías de servicio y cambios de sentido» y no estaba en las demás piezas.
// Lo llama piezas_nuevas.js. No importa three: se le pasa. Cada campo (de la escena o de la versión) lo explica el archivo que lo dibuja:
//   peaje, portico, brazos  → playa_peaje.js      separador, isletas, postes → via_servicio.js      via.cintas, discos → enlace_puente.js      tierra, polvo, rastro, cancela → tierra.js
import { montaSeparador, montaIsletas, montaPostes } from './via_servicio.js?v=7ac0c1ee3d';
import { montaEnlace, montaDiscos } from './enlace_puente.js?v=7ac0c1ee3d';
import { montaTierra, montaPolvo, montaRastro, montaCancela } from './tierra.js?v=7ac0c1ee3d';
import { montaPeaje, montaPortico, montaBrazos } from './playa_peaje.js?v=7ac0c1ee3d';
const HAZ = { peaje: montaPeaje, portico: montaPortico, brazos: montaBrazos, separador: montaSeparador, isletas: montaIsletas, postes: montaPostes, discos: montaDiscos, polvo: montaPolvo, rastro: montaRastro, cancela: montaCancela };
const de = (esc, v, k) => { const a = esc[k], b = v && v[k]; return a && b && typeof a === 'object' && !Array.isArray(a) ? { ...a, ...b } : b !== undefined ? b : a; };
export const hay = (sim, esc, v) => sim.g.tipo === 'tramo' && !!sim.g.cintas || sim.g.tipo === 'tramo' && Object.keys(HAZ).some(k => de(esc, v, k)) || !!esc.tierra;      // true si esta escena usa alguna pieza de aquí
export function monta(sim, esc, v, THREE, grupo, VEH, cuando) {
  const L = [...(sim.g.cintas ? [montaEnlace(sim, null, THREE, grupo)] : []), ...(esc.tierra || (sim.g.cintas && sim.g.cintas.L.some(c => c.q.tierra)) ? [montaTierra(sim, esc.tierra, THREE, grupo)] : []), ...Object.keys(HAZ).map(k => [k, de(esc, v, k)]).filter(x => x[1]).map(([k, q]) => HAZ[k](sim, q, THREE, grupo, cuando, VEH, esc))];
  return { ponTiempo(t) { for (const x of L) x.ponTiempo(t); }, sobre(t, q) { for (const x of L) if (x.sobre) x.sobre(t, q); }, libera() { for (const x of L) x.libera(); } };
}

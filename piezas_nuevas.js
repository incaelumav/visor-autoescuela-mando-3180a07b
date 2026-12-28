// piezas_nuevas.js — junta las piezas de los ocho grupos nuevos. Lo llama piezas_temario.js.
import * as luces from './piezas_n_luces.js?v=d354d7f03d';
import * as glorietas from './piezas_n_glorietas.js?v=d354d7f03d';
import * as peatones from './piezas_n_peatones.js?v=d354d7f03d';
import * as dosruedas from './piezas_n_dosruedas.js?v=d354d7f03d';
import * as enlaces from './piezas_n_enlaces.js?v=d354d7f03d';
import * as curvas from './piezas_n_curvas.js?v=d354d7f03d';
import * as maniobras from './piezas_n_maniobras.js?v=d354d7f03d';
import * as apuros from './piezas_n_apuros.js?v=d354d7f03d';
const P = [luces, glorietas, peatones, dosruedas, enlaces, curvas, maniobras, apuros];
export const hayNuevas = (sim, esc, v) => P.some(p => p.hay(sim, esc, v));
export const montaNuevas = (sim, esc, v, THREE, grupo, VEH, cuando) => P.filter(p => p.hay(sim, esc, v)).map(p => p.monta(sim, esc, v, THREE, grupo, VEH, cuando));

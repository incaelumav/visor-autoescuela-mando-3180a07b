// piezas_nuevas.js — junta las piezas de los ocho grupos nuevos. Lo llama piezas_temario.js.
import * as luces from './piezas_n_luces.js?v=9b09d381bc';
import * as glorietas from './piezas_n_glorietas.js?v=9b09d381bc';
import * as peatones from './piezas_n_peatones.js?v=9b09d381bc';
import * as dosruedas from './piezas_n_dosruedas.js?v=9b09d381bc';
import * as enlaces from './piezas_n_enlaces.js?v=9b09d381bc';
import * as curvas from './piezas_n_curvas.js?v=9b09d381bc';
import * as maniobras from './piezas_n_maniobras.js?v=9b09d381bc';
import * as apuros from './piezas_n_apuros.js?v=9b09d381bc';
const P = [luces, glorietas, peatones, dosruedas, enlaces, curvas, maniobras, apuros];
export const hayNuevas = (sim, esc, v) => P.some(p => p.hay(sim, esc, v));
export const montaNuevas = (sim, esc, v, THREE, grupo, VEH, cuando) => P.filter(p => p.hay(sim, esc, v)).map(p => p.monta(sim, esc, v, THREE, grupo, VEH, cuando));

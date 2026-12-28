// piezas_nuevas.js — junta las piezas de los ocho grupos nuevos. Lo llama piezas_temario.js.
import * as luces from './piezas_n_luces.js?v=b1ab9f6d64';
import * as glorietas from './piezas_n_glorietas.js?v=b1ab9f6d64';
import * as peatones from './piezas_n_peatones.js?v=b1ab9f6d64';
import * as dosruedas from './piezas_n_dosruedas.js?v=b1ab9f6d64';
import * as enlaces from './piezas_n_enlaces.js?v=b1ab9f6d64';
import * as curvas from './piezas_n_curvas.js?v=b1ab9f6d64';
import * as maniobras from './piezas_n_maniobras.js?v=b1ab9f6d64';
import * as apuros from './piezas_n_apuros.js?v=b1ab9f6d64';
const P = [luces, glorietas, peatones, dosruedas, enlaces, curvas, maniobras, apuros];
export const hayNuevas = (sim, esc, v) => P.some(p => p.hay(sim, esc, v));
export const montaNuevas = (sim, esc, v, THREE, grupo, VEH, cuando) => P.filter(p => p.hay(sim, esc, v)).map(p => p.monta(sim, esc, v, THREE, grupo, VEH, cuando));

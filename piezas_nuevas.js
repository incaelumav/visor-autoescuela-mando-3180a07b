// piezas_nuevas.js — junta las piezas de los ocho grupos nuevos. Lo llama piezas_temario.js.
import * as luces from './piezas_n_luces.js?v=fead3ab5d6';
import * as glorietas from './piezas_n_glorietas.js?v=fead3ab5d6';
import * as peatones from './piezas_n_peatones.js?v=fead3ab5d6';
import * as dosruedas from './piezas_n_dosruedas.js?v=fead3ab5d6';
import * as enlaces from './piezas_n_enlaces.js?v=fead3ab5d6';
import * as curvas from './piezas_n_curvas.js?v=fead3ab5d6';
import * as maniobras from './piezas_n_maniobras.js?v=fead3ab5d6';
import * as apuros from './piezas_n_apuros.js?v=fead3ab5d6';
const P = [luces, glorietas, peatones, dosruedas, enlaces, curvas, maniobras, apuros];
export const hayNuevas = (sim, esc, v) => P.some(p => p.hay(sim, esc, v));
export const montaNuevas = (sim, esc, v, THREE, grupo, VEH, cuando) => P.filter(p => p.hay(sim, esc, v)).map(p => p.monta(sim, esc, v, THREE, grupo, VEH, cuando));

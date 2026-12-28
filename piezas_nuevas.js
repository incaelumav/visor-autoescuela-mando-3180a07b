// piezas_nuevas.js — junta las piezas de los ocho grupos nuevos. Lo llama piezas_temario.js.
import * as luces from './piezas_n_luces.js?v=54cf7c144e';
import * as glorietas from './piezas_n_glorietas.js?v=54cf7c144e';
import * as peatones from './piezas_n_peatones.js?v=54cf7c144e';
import * as dosruedas from './piezas_n_dosruedas.js?v=54cf7c144e';
import * as enlaces from './piezas_n_enlaces.js?v=54cf7c144e';
import * as curvas from './piezas_n_curvas.js?v=54cf7c144e';
import * as maniobras from './piezas_n_maniobras.js?v=54cf7c144e';
import * as apuros from './piezas_n_apuros.js?v=54cf7c144e';
import * as xcoche from './piezas_x_coche.js?v=54cf7c144e';
import * as xbordes from './piezas_x_bordes.js?v=54cf7c144e';
import * as xvias from './piezas_x_vias.js?v=54cf7c144e';
import * as xmotos from './piezas_x_motos.js?v=54cf7c144e';
import * as xorden from './piezas_x_orden.js?v=54cf7c144e';
import * as xmasivo from './piezas_x_masivo.js?v=54cf7c144e';
import * as xcadena from './piezas_x_cadena.js?v=54cf7c144e';
const P = [luces, glorietas, peatones, dosruedas, enlaces, curvas, maniobras, apuros, xcoche, xbordes, xvias, xmotos, xorden, xmasivo, xcadena];
export const hayNuevas = (sim, esc, v) => P.some(p => p.hay(sim, esc, v));
export const montaNuevas = (sim, esc, v, THREE, grupo, VEH, cuando) => P.filter(p => p.hay(sim, esc, v)).map(p => p.monta(sim, esc, v, THREE, grupo, VEH, cuando));

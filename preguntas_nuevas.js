// preguntas_nuevas.js — junta las preguntas de los ocho grupos nuevos.
import { PREGUNTAS_N_LUCES } from './preguntas_n_luces.js?v=54cf7c144e';
import { PREGUNTAS_N_GLORIETAS } from './preguntas_n_glorietas.js?v=54cf7c144e';
import { PREGUNTAS_N_PEATONES } from './preguntas_n_peatones.js?v=54cf7c144e';
import { PREGUNTAS_N_DOSRUEDAS } from './preguntas_n_dosruedas.js?v=54cf7c144e';
import { PREGUNTAS_N_ENLACES } from './preguntas_n_enlaces.js?v=54cf7c144e';
import { PREGUNTAS_N_CURVAS } from './preguntas_n_curvas.js?v=54cf7c144e';
import { PREGUNTAS_N_MANIOBRAS } from './preguntas_n_maniobras.js?v=54cf7c144e';
import { PREGUNTAS_N_APUROS } from './preguntas_n_apuros.js?v=54cf7c144e';
import { PREGUNTAS_VISTA } from './escenas_vista.js?v=54cf7c144e';
import { PREGUNTAS_X_COCHE } from './preguntas_x_coche.js?v=54cf7c144e';
import { PREGUNTAS_X_BORDES } from './preguntas_x_bordes.js?v=54cf7c144e';
import { PREGUNTAS_X_VIAS } from './preguntas_x_vias.js?v=54cf7c144e';
import { PREGUNTAS_X_MOTOS } from './preguntas_x_motos.js?v=54cf7c144e';
import { PREGUNTAS_X_ORDEN } from './preguntas_x_orden.js?v=54cf7c144e';
import { PREGUNTAS_X_MASIVO } from './preguntas_x_masivo.js?v=54cf7c144e';
import { PREGUNTAS_X_CADENA } from './preguntas_x_cadena.js?v=54cf7c144e';
export const PREGUNTAS_NUEVAS = { ...PREGUNTAS_N_LUCES, ...PREGUNTAS_N_GLORIETAS, ...PREGUNTAS_N_PEATONES, ...PREGUNTAS_N_DOSRUEDAS, ...PREGUNTAS_N_ENLACES, ...PREGUNTAS_N_CURVAS, ...PREGUNTAS_N_MANIOBRAS, ...PREGUNTAS_N_APUROS, ...PREGUNTAS_VISTA, ...PREGUNTAS_X_COCHE, ...PREGUNTAS_X_BORDES, ...PREGUNTAS_X_VIAS, ...PREGUNTAS_X_MOTOS, ...PREGUNTAS_X_ORDEN, ...PREGUNTAS_X_MASIVO, ...PREGUNTAS_X_CADENA };

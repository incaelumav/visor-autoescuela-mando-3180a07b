// escenas_nuevas.js — junta los ocho grupos nuevos del 28/12/2026 (uno por archivo escenas_n_*.js).
import { ESCENAS_N_LUCES, GRUPOS_N_LUCES } from './escenas_n_luces.js?v=54cf7c144e';
import { ESCENAS_N_GLORIETAS, GRUPOS_N_GLORIETAS } from './escenas_n_glorietas.js?v=54cf7c144e';
import { ESCENAS_N_PEATONES, GRUPOS_N_PEATONES } from './escenas_n_peatones.js?v=54cf7c144e';
import { ESCENAS_N_DOSRUEDAS, GRUPOS_N_DOSRUEDAS } from './escenas_n_dosruedas.js?v=54cf7c144e';
import { ESCENAS_N_ENLACES, GRUPOS_N_ENLACES } from './escenas_n_enlaces.js?v=54cf7c144e';
import { ESCENAS_N_CURVAS, GRUPOS_N_CURVAS } from './escenas_n_curvas.js?v=54cf7c144e';
import { ESCENAS_N_MANIOBRAS, GRUPOS_N_MANIOBRAS } from './escenas_n_maniobras.js?v=54cf7c144e';
import { ESCENAS_N_APUROS, GRUPOS_N_APUROS } from './escenas_n_apuros.js?v=54cf7c144e';
import { ESCENAS_VISTA, GRUPOS_VISTA } from './escenas_vista.js?v=54cf7c144e';
import { ESCENAS_X_COCHE, GRUPOS_X_COCHE } from './escenas_x_coche.js?v=54cf7c144e';
import { ESCENAS_X_BORDES, GRUPOS_X_BORDES } from './escenas_x_bordes.js?v=54cf7c144e';
import { ESCENAS_X_VIAS, GRUPOS_X_VIAS } from './escenas_x_vias.js?v=54cf7c144e';
import { ESCENAS_X_MOTOS, GRUPOS_X_MOTOS } from './escenas_x_motos.js?v=54cf7c144e';
import { ESCENAS_X_ORDEN, GRUPOS_X_ORDEN } from './escenas_x_orden.js?v=54cf7c144e';
import { ESCENAS_X_MASIVO, GRUPOS_X_MASIVO } from './escenas_x_masivo.js?v=54cf7c144e';
import { ESCENAS_X_CADENA, GRUPOS_X_CADENA } from './escenas_x_cadena.js?v=54cf7c144e';
const G = [...GRUPOS_N_LUCES, ...GRUPOS_N_GLORIETAS, ...GRUPOS_N_PEATONES, ...GRUPOS_N_DOSRUEDAS, ...GRUPOS_N_ENLACES, ...GRUPOS_N_CURVAS, ...GRUPOS_N_MANIOBRAS, ...GRUPOS_N_APUROS, ...GRUPOS_VISTA, ...GRUPOS_X_COCHE, ...GRUPOS_X_BORDES, ...GRUPOS_X_VIAS, ...GRUPOS_X_MOTOS, ...GRUPOS_X_ORDEN, ...GRUPOS_X_MASIVO, ...GRUPOS_X_CADENA], E = [...ESCENAS_N_LUCES, ...ESCENAS_N_GLORIETAS, ...ESCENAS_N_PEATONES, ...ESCENAS_N_DOSRUEDAS, ...ESCENAS_N_ENLACES, ...ESCENAS_N_CURVAS, ...ESCENAS_N_MANIOBRAS, ...ESCENAS_N_APUROS, ...ESCENAS_VISTA, ...ESCENAS_X_COCHE, ...ESCENAS_X_BORDES, ...ESCENAS_X_VIAS, ...ESCENAS_X_MOTOS, ...ESCENAS_X_ORDEN, ...ESCENAS_X_MASIVO, ...ESCENAS_X_CADENA];
export { G as NUEVOS_GRUPOS, E as NUEVAS_ESCENAS };

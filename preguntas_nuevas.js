// preguntas_nuevas.js — junta las preguntas de los ocho grupos nuevos.
import { PREGUNTAS_N_LUCES } from './preguntas_n_luces.js?v=c878b34a08';
import { PREGUNTAS_N_GLORIETAS } from './preguntas_n_glorietas.js?v=c878b34a08';
import { PREGUNTAS_N_PEATONES } from './preguntas_n_peatones.js?v=c878b34a08';
import { PREGUNTAS_N_DOSRUEDAS } from './preguntas_n_dosruedas.js?v=c878b34a08';
import { PREGUNTAS_N_ENLACES } from './preguntas_n_enlaces.js?v=c878b34a08';
import { PREGUNTAS_N_CURVAS } from './preguntas_n_curvas.js?v=c878b34a08';
import { PREGUNTAS_N_MANIOBRAS } from './preguntas_n_maniobras.js?v=c878b34a08';
import { PREGUNTAS_N_APUROS } from './preguntas_n_apuros.js?v=c878b34a08';
export const PREGUNTAS_NUEVAS = { ...PREGUNTAS_N_LUCES, ...PREGUNTAS_N_GLORIETAS, ...PREGUNTAS_N_PEATONES, ...PREGUNTAS_N_DOSRUEDAS, ...PREGUNTAS_N_ENLACES, ...PREGUNTAS_N_CURVAS, ...PREGUNTAS_N_MANIOBRAS, ...PREGUNTAS_N_APUROS };

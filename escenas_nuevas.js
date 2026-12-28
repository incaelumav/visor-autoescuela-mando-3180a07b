// escenas_nuevas.js — junta los ocho grupos nuevos del 28/12/2026 (uno por archivo escenas_n_*.js).
import { ESCENAS_N_LUCES, GRUPOS_N_LUCES } from './escenas_n_luces.js?v=70ad083e74';
import { ESCENAS_N_GLORIETAS, GRUPOS_N_GLORIETAS } from './escenas_n_glorietas.js?v=70ad083e74';
import { ESCENAS_N_PEATONES, GRUPOS_N_PEATONES } from './escenas_n_peatones.js?v=70ad083e74';
import { ESCENAS_N_DOSRUEDAS, GRUPOS_N_DOSRUEDAS } from './escenas_n_dosruedas.js?v=70ad083e74';
import { ESCENAS_N_ENLACES, GRUPOS_N_ENLACES } from './escenas_n_enlaces.js?v=70ad083e74';
import { ESCENAS_N_CURVAS, GRUPOS_N_CURVAS } from './escenas_n_curvas.js?v=70ad083e74';
import { ESCENAS_N_MANIOBRAS, GRUPOS_N_MANIOBRAS } from './escenas_n_maniobras.js?v=70ad083e74';
import { ESCENAS_N_APUROS, GRUPOS_N_APUROS } from './escenas_n_apuros.js?v=70ad083e74';
const G = [...GRUPOS_N_LUCES, ...GRUPOS_N_GLORIETAS, ...GRUPOS_N_PEATONES, ...GRUPOS_N_DOSRUEDAS, ...GRUPOS_N_ENLACES, ...GRUPOS_N_CURVAS, ...GRUPOS_N_MANIOBRAS, ...GRUPOS_N_APUROS], E = [...ESCENAS_N_LUCES, ...ESCENAS_N_GLORIETAS, ...ESCENAS_N_PEATONES, ...ESCENAS_N_DOSRUEDAS, ...ESCENAS_N_ENLACES, ...ESCENAS_N_CURVAS, ...ESCENAS_N_MANIOBRAS, ...ESCENAS_N_APUROS];
export { G as NUEVOS_GRUPOS, E as NUEVAS_ESCENAS };

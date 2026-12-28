// preguntas.js — una pregunta por escena (repartidas en dos archivos). Formato: { p, op: [[texto, versión que se ve si se elige]], para: segundo en que se para, porque }
import { PREGUNTAS_1 } from './preguntas_1.js?v=b40e90f3d2';
import { PREGUNTAS_2 } from './preguntas_2.js?v=b40e90f3d2';
import { PREGUNTAS_3 } from './preguntas_3.js?v=b40e90f3d2';
import { PREGUNTAS_AHORA } from './preguntas_ahora.js?v=b40e90f3d2';
import { PREGUNTAS_LARGOS } from './preguntas_largos.js?v=b40e90f3d2';
import { PREGUNTAS_MALESTADO } from './preguntas_malestado.js?v=b40e90f3d2';
import { PREGUNTAS_PERMISOS } from './preguntas_permisos.js?v=b40e90f3d2';
import { preguntasVestidas } from './permisos.js?v=b40e90f3d2';      // con otro permiso puesto, la pregunta habla de su vehículo
import { PREGUNTAS_AVERIAS } from './preguntas_averias.js?v=b40e90f3d2';
import { PREGUNTAS_NUEVAS } from './preguntas_nuevas.js?v=b40e90f3d2';
export const PREGUNTAS = preguntasVestidas({ ...PREGUNTAS_1, ...PREGUNTAS_2, ...PREGUNTAS_3, ...PREGUNTAS_AHORA, ...PREGUNTAS_LARGOS, ...PREGUNTAS_MALESTADO, ...PREGUNTAS_PERMISOS, ...PREGUNTAS_AVERIAS, ...PREGUNTAS_NUEVAS });

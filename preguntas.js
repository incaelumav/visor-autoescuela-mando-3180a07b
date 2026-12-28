// preguntas.js — una pregunta por escena (repartidas en dos archivos). Formato: { p, op: [[texto, versión que se ve si se elige]], para: segundo en que se para, porque }
import { PREGUNTAS_1 } from './preguntas_1.js?v=eaf0de44ca';
import { PREGUNTAS_2 } from './preguntas_2.js?v=eaf0de44ca';
import { PREGUNTAS_3 } from './preguntas_3.js?v=eaf0de44ca';
import { PREGUNTAS_AHORA } from './preguntas_ahora.js?v=eaf0de44ca';
import { PREGUNTAS_LARGOS } from './preguntas_largos.js?v=eaf0de44ca';
import { PREGUNTAS_MALESTADO } from './preguntas_malestado.js?v=eaf0de44ca';
import { PREGUNTAS_PERMISOS } from './preguntas_permisos.js?v=eaf0de44ca';
import { preguntasVestidas } from './permisos.js?v=eaf0de44ca';      // con otro permiso puesto, la pregunta habla de su vehículo
import { PREGUNTAS_AVERIAS } from './preguntas_averias.js?v=eaf0de44ca';
import { PREGUNTAS_NUEVAS } from './preguntas_nuevas.js?v=eaf0de44ca';
export const PREGUNTAS = preguntasVestidas({ ...PREGUNTAS_1, ...PREGUNTAS_2, ...PREGUNTAS_3, ...PREGUNTAS_AHORA, ...PREGUNTAS_LARGOS, ...PREGUNTAS_MALESTADO, ...PREGUNTAS_PERMISOS, ...PREGUNTAS_AVERIAS, ...PREGUNTAS_NUEVAS });

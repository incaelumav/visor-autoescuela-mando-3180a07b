// preguntas.js — una pregunta por escena (repartidas en dos archivos). Formato: { p, op: [[texto, versión que se ve si se elige]], para: segundo en que se para, porque }
import { PREGUNTAS_1 } from './preguntas_1.js?v=3ef31fdc13';
import { PREGUNTAS_2 } from './preguntas_2.js?v=3ef31fdc13';
import { PREGUNTAS_3 } from './preguntas_3.js?v=3ef31fdc13';
import { PREGUNTAS_AHORA } from './preguntas_ahora.js?v=3ef31fdc13';
import { PREGUNTAS_LARGOS } from './preguntas_largos.js?v=3ef31fdc13';
import { PREGUNTAS_MALESTADO } from './preguntas_malestado.js?v=3ef31fdc13';
export const PREGUNTAS = { ...PREGUNTAS_1, ...PREGUNTAS_2, ...PREGUNTAS_3, ...PREGUNTAS_AHORA, ...PREGUNTAS_LARGOS, ...PREGUNTAS_MALESTADO };

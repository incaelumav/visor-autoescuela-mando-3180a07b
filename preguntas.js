// preguntas.js — una pregunta por escena (repartidas en dos archivos). Formato: { p, op: [[texto, versión que se ve si se elige]], para: segundo en que se para, porque }
import { PREGUNTAS_1 } from './preguntas_1.js?v=9329d656f8';
import { PREGUNTAS_2 } from './preguntas_2.js?v=9329d656f8';
export const PREGUNTAS = { ...PREGUNTAS_1, ...PREGUNTAS_2 };

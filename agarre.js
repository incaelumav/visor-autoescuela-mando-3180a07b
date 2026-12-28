// agarre.js — cuánto agarra el suelo según el tiempo que hace ahora (lluvia, nieve y granizo, de 0 a 1). Sin dibujo.
// Cada escena trae su suelo (firme) y ese manda mientras no se toque el tiempo. Si se cambia (más o menos lluvia, nieve…), se frena con lo que agarre ese suelo.
// Son números orientativos, los mismos de siempre en sus puntos conocidos: seco 0,75 · mojado 0,45 · nieve 0,22 · hielo 0,12 (FIRMES de tramos.js). Entre medias, a ojo; no son una medida.
export const TABLA = {
  lluvia: [[0, 0.75], [0.04, 0.6], [0.2, 0.52], [0.5, 0.45], [1, 0.36]],      // con cuatro gotas ya resbala: el agua se mezcla con el polvo y la grasa
  nieve: [[0, 0.75], [0.04, 0.5], [0.2, 0.34], [0.5, 0.22], [1, 0.17]],
  granizo: [[0, 0.75], [0.04, 0.55], [0.3, 0.4], [1, 0.25]],
};
export const SUELO = { seco: 0.75, mojado: 0.45, nieve: 0.22, hielo: 0.12 };
const lee = (T, x) => { for (let i = 1; i < T.length; i++) if (x <= T[i][0]) { const [a, p] = T[i - 1], [b, q] = T[i]; return p + (q - p) * (x - a) / (b - a); } return T[T.length - 1][1]; };
/** Agarre con ese tiempo, de 0,17 a 0,75. */
export const agarreCon = t => Math.min(...Object.keys(TABLA).map(k => lee(TABLA[k], Math.min(1, Math.max(0, (t && t[k]) || 0)))));
const cerca = (a, b) => Object.keys(TABLA).every(k => Math.abs(((a && a[k]) || 0) - ((b && b[k]) || 0)) < 0.03);
/** Agarre que hay que usar en vez del de la escena, o null si el tiempo es el que ella trae. suyo: su tiempo de partida; firme: su suelo. El hielo no se va porque deje de nevar. */
export function agarreCambiado(ahora, suyo, firme) {
  if (cerca(ahora, suyo)) return null; const m = agarreCon(ahora), r = Math.round((firme === 'hielo' ? Math.min(m, SUELO.hielo) : m) * 100) / 100; return r === (SUELO[firme || 'seco']) ? null : r;
}
/** Metros para parar desde esa velocidad (km/h), sin contar la reacción. */
export const metrosFreno = (kmh, mu) => (kmh / 3.6) ** 2 / (2 * Math.min(7.5, mu * 9.81));
export const nombreSuelo = mu => (mu > 0.68 ? 'Suelo seco' : mu > 0.55 ? 'Suelo húmedo' : mu > 0.4 ? 'Suelo mojado' : mu > 0.3 ? 'Suelo muy resbaladizo' : mu > 0.14 ? 'Nieve en el suelo' : 'Hielo');

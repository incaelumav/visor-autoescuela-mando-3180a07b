// visera_cuentas.js — las cuentas de la visera del casco, sin dibujo: qué casco lleva cada uno, cuánto está subida y cómo está de mojada, sucia o empañada. Las usan visera.js, app.js y prueba_visera.mjs.
import { LIMPIO, valorEn } from './parabrisas_cuentas.js?v=252f47eb68';
export const CASCOS = [['integral', 'Integral'], ['jet', 'Abierto con pantalla'], ['sin', 'Abierto sin pantalla']];
const DE = { moto: 'integral', moto_sidecar: 'integral', ciclomotor: 'jet' };
/** El casco que se supone a quien conduce ese vehículo; null si no lleva pantalla de casco (coche, bici, a pie). */
export const cascoDe = tipo => DE[tipo] || null;
export const VISERA = { casco: 'integral', sube: 0, tinte: 0 };
const suave = (a, b, x) => { const q = Math.min(1, Math.max(0, (x - a) / (b - a))); return q * q * (3 - 2 * q); };
/** Cómo está ahora. q: lo que pide la escena o se ha puesto a mano ({ casco, sube, tinte }; sube y tinte pueden ser listas de momentos); a mano manda sobre la escena. */
export function viseraDe(tipo, escena, mano, sim, t) {
  const c = cascoDe(tipo); if (!c) return null; const q = { ...VISERA, casco: c, ...escena, ...mano };
  const r = { casco: CASCOS.some(x => x[0] === q.casco) ? q.casco : c, sube: Math.min(1, Math.max(0, valorEn(q.sube, sim, t))), tinte: Math.min(1, Math.max(0, valorEn(q.tinte, sim, t))) }; if (r.casco === 'sin') { r.sube = 1; r.tinte = 0; } return r;
}
/** Agua, suciedad… sobre la pantalla. cr: lo que pide la escena o se ha puesto a mano; si no hay nada, lo pone el tiempo. v: km/h.
 *  El vaho sale solo: con la pantalla cerrada, despacio y con frío o lluvia, el aliento la empaña; al abrir una rendija o coger velocidad, se va. En el casco abierto casi no pasa. */
export function sobreLaPantalla(cr, vis, tiempo, v) {
  const f = (tiempo && tiempo.lluvia) || 0, n = (tiempo && tiempo.nieve) || 0, o = { ...LIMPIO, ...(cr || (f + n > 0.03 ? { agua: Math.min(1, 0.15 + 0.6 * f + 0.35 * n) } : null)) }, aire = Math.min(1, vis.sube * 6 + suave(12, 45, v));
  if (!cr) o.vaho = (vis.casco === 'integral' ? 0.75 : 0.2) * Math.min(1, f * 1.2 + n) * (1 - aire); else o.vaho *= 1 - 0.85 * Math.min(1, vis.sube * 4);
  return o;
}

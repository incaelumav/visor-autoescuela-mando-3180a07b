// parabrisas_cuentas.js — las cuentas de la luna del coche, sin nada de dibujo: qué luna lleva cada vehículo y cuánta agua, barro o escarcha hay en cada segundo. Las usan parabrisas.js y prueba_cristal.mjs.
export const ESTADOS = ['agua', 'sucio', 'pelicula', 'escarcha', 'vaho', 'nieve', 'cortina', 'desgaste', 'grieta'];
export const LIMPIO = { agua: 0, sucio: 0, pelicula: 0, escarcha: 0, hueco: false, vaho: 0, nieve: 0, cortina: 0, limpia: 0, desgaste: 0, grieta: 0 };
// La luna de cada clase de vehículo, respecto al ojo: d = metros por delante a la altura del ojo; inc = grados desde la horizontal; w = media anchura; cint = cuánto baja del ojo el borde de las ventanillas; baja = metros de luna por debajo del ojo;
// sube = por encima; ejes = dónde giran las escobillas (metros desde el centro; - = izquierda) y cuánto barren (metros). peso: con cuánto aire empieza el agua a subir en vez de caer.
export const LUNAS = {
  turismo: { d: 0.72, inc: 31, w: 0.80, cint: 0.25, baja: 0.31, sube: 0.21, ejes: [[-0.60, 0.88], [0.04, 0.76]], peso: 1 },
  furgo: { d: 0.98, inc: 44, w: 0.92, cint: 0.36, baja: 0.38, sube: 0.44, ejes: [[-0.74, 0.98], [0.02, 0.86]], peso: 1.3 },
  camion: { d: 0.74, inc: 82, w: 1.16, cint: 0.55, baja: 0.55, sube: 0.62, ejes: [[-1.0, 1.02], [-0.06, 1.02]], peso: 2 },
  bus: { d: 0.86, inc: 84, w: 1.2, cint: 0.6, baja: 0.60, sube: 0.85, ejes: [[-1.05, 1.2], [0.02, 1.2]], peso: 2.2 },
  tractor: { d: 0.86, inc: 86, w: 0.70, cint: 0.8, baja: 0.75, sube: 0.40, ejes: [[0.02, 0.60]], peso: 2.2 },
};
const DE = { policia: 'turismo', ambulancia: 'furgo', conservacion: 'furgo', bomberos: 'camion', quitanieves: 'camion', especial: 'camion', tranvia: 'bus', autocar: 'bus', rigido: 'camion' };
export function lunaDe(tipo, V) {      // null: quien no va detrás de un cristal (a pie, en bici, en moto, los animales)
  const n = DE[tipo] || tipo; if (LUNAS[n]) return LUNAS[n]; if (!V || !(V.pilares || []).length) return null;
  return V.alto > 2.1 ? LUNAS.camion : V.alto > 1.4 ? LUNAS.furgo : LUNAS.turismo;
}
// ---------- valores a lo largo de la escena ----------
export function segundoDe(sim, k) {      // un segundo, o «A:suceso», con «+1.5» o «-2» detrás
  if (typeof k === 'number') return k; const m = /^(.+?)([+-][\d.]+)?$/.exec(k), [id, tipo] = m[1].split(':'), e = tipo ? sim.eventos.find(q => q.id === id && q.tipo === tipo) : sim.eventos.find(q => q.tipo === id);
  return (e ? e.t : 1e6) + (+m[2] || 0);
}
export function valorEn(v, sim, t, salta) {
  if (!Array.isArray(v)) return v === true ? 1 : +v || 0; let a = null;
  for (const [k, x] of v) { const s = segundoDe(sim, k); if (s > t) { if (!a) return +x; if (salta || s > 9e5) return a[1]; return a[1] + (x - a[1]) * (t - a[0]) / Math.max(1e-6, s - a[0]); } a = [s, +x]; }
  return a ? a[1] : 0;
}
export const PERIODO = [0, 1.45, 0.86];      // segundos de ida y vuelta de las escobillas: lento y rápido
// Vueltas que llevan dadas las escobillas en el segundo t, y desde cuándo están en marcha
export function vueltas(v, sim, t) {
  if (!Array.isArray(v)) return { k: +v || 0, n: v ? t / PERIODO[v] : 0, desde: v ? -99 : null };
  const l = v.map(([k, x]) => [segundoDe(sim, k), +x]); let n = 0, desde = null, k = 0;
  l.forEach(([s, x], i) => { const a = i ? s : Math.min(s, 0), b = Math.min(t, i + 1 < l.length ? l[i + 1][0] : 1e9); if (b < a || a > t) return; if (x) { n += (b - Math.max(0, a)) / PERIODO[x]; if (desde == null) desde = a <= 0 ? -99 : a; } else { n = 0; desde = null; } k = x; });
  return { k, n, desde };
}

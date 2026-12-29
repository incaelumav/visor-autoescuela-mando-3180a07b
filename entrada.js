// entrada.js — en qué segundo se abre una situación: cerca de lo que pasa, no desde que salen los vehículos. El principio no se quita: sigue en la línea de tiempo.
//   entradaDe(esc, iVar) → segundos.   Con golpe (o frenazo de los que salvan el golpe) en la mala, unos segundos antes; en la buena, el mismo sitio, sin comerse lo primero que hace.
//   Sin golpe, justo antes de lo primero que se cuenta.
import { simula, conCambio } from './sim.js?v=543fcaa555';
const ANTES = 5, LEE = 2.5, guardado = new WeakMap();
function cuenta(esc) {
  const V = esc.variantes.map(v => {
    const s = simula(conCambio(esc, v), v), tx = v.textos || {}, hay = s.eventos.filter(e => e.t > 0.05 && e.t < s.dur && tx[e.id + ':' + e.tipo]), t = l => Math.min(...l.map(e => e.t));
    const golpe = s.eventos.filter(e => e.tipo === 'choque'), susto = v.ok ? [] : s.eventos.filter(e => e.tipo === 'frenazo' || e.tipo === 'saleVia');
    return { ts: hay.map(e => e.t), dur: s.dur, malo: golpe.length ? t(golpe) : susto.length ? t(susto) : null };
  });
  const M = V.map(v => v.malo).filter(x => x != null), comun = M.length ? Math.min(...M) - ANTES : null;
  return V.map(v => {
    if (esc.dentroHasta != null) return v.ts.length ? Math.max(0, Math.round((Math.min(...v.ts) - LEE) * 20) / 20) : 0;      // se enciende un testigo: desde antes de la luz, que es lo que hay que ver
    let t = v.malo != null ? v.malo - ANTES : comun;
    if (t == null) t = v.ts.length ? Math.min(...v.ts) - LEE : 0;
    else if (v.malo == null) { const c = v.ts.filter(x => x > t - 3); if (c.length) t = Math.min(t, Math.min(...c) - 1.5); }      // la buena: que se vea entero cómo cede o frena
    t = Math.min(t, v.dur - ANTES);
    return t < 1 ? 0 : Math.round(t * 20) / 20;
  });
}
export function entradaDe(esc, iVar) {
  let l = guardado.get(esc); if (!l || l.n !== esc.variantes.length) { try { l = cuenta(esc); } catch (e) { console.warn('Entrada:', e); l = esc.variantes.map(() => 0); } l.n = esc.variantes.length; guardado.set(esc, l); }
  return l[iVar] || 0;
}

// conduce.js — la escena, conducida por una persona: el recorrido (la dirección) es el de la versión buena y el gas y el freno los pone quien conduce.
// Los demás reaccionan de verdad: cada décima se vuelve a calcular la escena desde el principio con lo que se ha pisado hasta ahora (unos 2-8 ms).
//   puedeConducir(esc, i)                                   ¿hay algo que decidir? (a fondo sale mal y frenando a tiempo no)
//   creaPedales({ esc, i, desde })                          → { pisa(t, g, f), sim(hasta), falta(sim, hasta) }      sin pantalla: se prueba en Node
//   conduce({ v, i, desde, entrada, sigue, alCambiar })     → promesa { fin: 'llega' | 'choque' | 'tiempo' | 'fuera', faltas, t }
import { ahora } from './permisos.js?v=42b7ad05a6';      // con el vehículo del permiso elegido
import { simula, estado, DT } from './sim.js?v=42b7ad05a6';
import { FRENO as AGARRE } from './cruces.js?v=42b7ad05a6';
import { trasGolpe } from './tras_golpe.js?v=42b7ad05a6';
export const FALTAS = { pasaRojo: 'te has saltado el semáforo', saltaStop: 'no has hecho el stop', saltaAgente: 'no has hecho caso al agente', noCedePeaton: 'no has dejado pasar al peatón', pisaContinua: 'has pisado la línea continua', exceso: 'ibas demasiado deprisa', corta: 'has hecho frenar fuerte a otro' };
const GAS = 2.6, FRENO = -7, SUELTA = -0.7;
export function creaPedales({ esc, i, desde }) {
  const V = ahora(esc, i), yo = esc.yo, tope = -(AGARRE[esc.firme] ?? 99), FR = Math.max(FRENO, tope), H = [];      // H[k]: lo pisado en el paso k (1 gas, 2 freno, 0 nada). FR: con lluvia, nieve o hielo (casos propios) el freno agarra menos
  const pedales = (t, v, auto, vTraza) => {
    const k = Math.round((t - desde) / DT); if (k < 0) return auto; const h = H[Math.min(k, H.length - 1)] ?? 0;
    if (v > vTraza * 1.3 + 1) return h === 2 ? FR : Math.max(-4.5, tope);      // en una curva cerrada no se puede ir a fondo: el coche se frena solo
    return h === 2 ? (v > 0 ? FR : 0) : h === 1 ? (v > 36 ? 0 : GAS) : v > 0.3 ? SUELTA : 0;
  };
  const va = { ...V, finCon: undefined, actores: V.actores.map(a => a.id === yo ? { ...a, pedales } : a) };
  const ref = simula(esc, V); return {
    H, pisa(t, g, f) { const k = Math.max(0, Math.round((t - desde) / DT)), x = f ? 2 : g ? 1 : 0; while (H.length <= k) H.push(H.length ? H[H.length - 1] : 0); H[k] = x; },
    sim(hasta) { const e = hasta == null ? esc : { ...esc, dur: hasta }, w = hasta == null || !va.dur ? va : { ...va, dur: hasta }; return simula(e, w); },
    falta(s, hasta = 1e9) {
      const l = new Set(s.eventos.filter(e => e.id === yo && FALTAS[e.tipo] && e.t <= hasta && e.t >= desde).map(e => e.tipo)), n = Math.min(Math.round(hasta / DT), Math.round(s.dur / DT));
      // alguien frena fuerte por culpa de quien conduce (en la versión buena no frenaba así)
      for (const a of s.actores) { const b = a.d.id !== yo && !a.pie && !a.libre && ref.actores.find(q => q.d.id === a.d.id); if (!b) continue; for (let k = Math.round(desde / DT) + 1; k < n; k++) if (a.AC[k] < -4 && a.V[k] > 1.5 && !((b.AC[k] || 0) < -2.5)) { l.add('corta'); break; } }
      return [...l];
    },
    ref,
    choque: s => s.eventos.find(e => e.tipo === 'choque' && (e.id === yo || e.con === yo)) || null,
  };
}
// Se puede conducir si a fondo acaba en golpe o en falta, y si hay alguna manera de salir bien (el piloto automático, o frenar antes y seguir).
export function puedeConducir(esc, i, desde) {
  if (!esc.yo || !esc.variantes[i].actores.some(a => a.id === esc.yo)) return false;
  const p = creaPedales({ esc, i, desde }); p.pisa(desde, 1, 0); const s = p.sim(); return !!(p.choque(s) || p.falta(s).some(f => f !== 'exceso'));
}

// Conducir en el visor. entrada(): { g, f } de ahora mismo. sigue(): false para dejarlo. ve(datos): 10 veces por segundo, { t, kmh, metros }.
export async function conduce({ v, i, desde, entrada, sigue = () => true, ve = () => {} }) {
  const E = v.E, esc = E.esc, yo = esc.yo, p = creaPedales({ esc, i, desde }), espera = ms => new Promise(r => setTimeout(r, ms)), refA = p.ref.actores.find(a => a.d.id === yo), recorre = (a, t) => estado({ ...p.ref }, a, Math.min(t, p.ref.dur)).s;
  const finRef = p.ref.eventos.find(e => e.id === yo && e.tipo === 'fuera'), tope = Math.min(75, Math.max(desde + 18, (finRef ? finRef.t : p.ref.dur) + 12)), meta = recorre(refA, finRef ? finRef.t : p.ref.dur), s0 = recorre(refA, desde);
  // Hay escenas que acaban parados (una cola, una retención). Ahí, quien se queda quieto cerca del final ya ha llegado: no se espera al tope. Si la versión buena para y luego sigue (un stop, un ceda), no vale.
  const seQueda = !finRef && Math.abs(estado({ ...p.ref }, refA, p.ref.dur).v) < 0.3, buenaParada = t => seQueda && meta - recorre(refA, t) < 0.5;
  E.bucle = 'no'; E.vel = 1; E.t = desde; let s = null, fin = null, tFin = 0, quieto = null;
  const pon = (t, x) => { s = p.sim(t + x); E.sim = s; };
  p.pisa(desde, 0, 0); pon(desde, 0.8); E.play = true;
  while (!fin) {
    await espera(80); if (!sigue()) { E.play = false; return { fin: 'fuera', faltas: [], t: E.t }; }
    const t = E.t, m = entrada() || {}; p.pisa(t, m.g, m.f); pon(t, 0.8); if (!E.play) E.play = true;
    const a = s.actores.find(q => q.d.id === yo), e = estado(s, a, t), c = p.choque(s); ve({ t, kmh: Math.round(Math.abs(e.v) * 3.6), falta: Math.max(0, meta - e.s) });
    if (Math.abs(e.v) > 0.2) quieto = null; else quieto ??= t;
    if (c && t >= c.t - 0.05) { fin = 'choque'; tFin = c.t; }
    else if (s.eventos.some(q => q.id === yo && ['fuera', 'saleVia'].includes(q.tipo) && q.t <= t)) { fin = s.eventos.some(q => q.id === yo && q.tipo === 'saleVia') ? 'choque' : 'llega'; tFin = t; }
    else if (e.s >= meta - 1 && !c) { fin = 'llega'; tFin = t; }      // con un golpe a la vista aún no ha llegado
    else if (quieto != null && t - quieto >= 1.5 && e.s - s0 >= 0.85 * (meta - s0) && buenaParada(t)) { fin = 'llega'; tFin = t; }
    else if (t >= tope) { fin = (e.s - s0) > 0.6 * (meta - s0) ? 'llega' : 'tiempo'; tFin = t; }
  }
  if (fin === 'choque') { E.sim = trasGolpe(p.sim(tFin + 5), esc); E.simN++; E.play = true; const t0 = performance.now(); while (E.t < tFin + 2.2 && performance.now() - t0 < 6000 && sigue()) await espera(40); }
  E.play = false; return { fin, faltas: p.falta(s, tFin), t: tFin };
}

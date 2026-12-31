// trajes.js — las fincas hechas a mano mandan sobre el sorteo de edificios.js. viste(E, h) se llama con las piezas ya leídas y antes de repartir los locales.
// Cada finca se busca por su contorno del Catastro (a_mano_datos.js). Los bajos que dibuja a_mano.js dejan aquí la pared lisa y sin locales.
import { SITIOS, aMundo, TODOS_MUROS } from './a_mano_datos.js?v=5b26c4c451';
let dice; /** Se cumple con el suelo de cada muro a mano: Map(muro → cota del bajo). */ export const cotas = new Promise(ok => { dice = ok; });
export function viste(E, { ladosDe, pieza, LISA }) {
  const base = new Map();
  for (const S of SITIOS) {
    const P = new Map(), dentro = (x, y) => pieza(...aMundo(S, x, y));
    for (const [id, , pts] of S.casas) { const t = S.traje[id]; if (!t) continue; const v = new Set(); pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]); if (L < 2.2) return; for (const f of [0.25, 0.5, 0.75]) for (const s of [1.3, -1.3]) { const x = p[0] + (q[0] - p[0]) * f - (q[1] - p[1]) / L * s, y = p[1] + (q[1] - p[1]) * f + (q[0] - p[0]) / L * s; if (!en(pts, x, y)) continue; const e = dentro(x, y); if (e) v.add(e); } }); for (const e of v) if (!P.has(e)) P.set(e, t); }
    for (const [e, t] of P) { e.est = { ...e.est, ...(t.tono ? { tono: t.tono, muro: 'yeso' } : null), ...(t.muro ? { muro: t.muro } : null), ...(t.bal != null ? { bal: t.bal } : null), ...(t.tb != null ? { tb: t.tb } : null), ...(t.pb != null ? { pb: t.pb } : null), ...(t.toldoV ? { toldoV: true } : null) }; e.tl = undefined; e.col = null; if (t.pretil != null) e.pretil = t.pretil; if (t.liso || t.pbx) for (const l of ladosDe(e)) { if (t.liso && l.cl === 2) l.cl = LISA; if (t.pbx) { l.pbx = t.pbx; l.limpio = true; } } if (t.ciego) { const [X, Y] = aMundo(S, ...t.ciego); for (const l of ladosDe(e)) if (Math.hypot((l.p[0] + l.q[0]) / 2 - X, (l.p[1] + l.q[1]) / 2 - Y) < 2) { l.cl = LISA; l.limpio = true; } } }      // ciego: el punto medio de una medianera sin ventanas
   
    for (const m of TODOS_MUROS(S)) {      // la pared de cada bajo a mano: la pieza que hay detrás y su lado más cercano
      const L = Math.hypot(m.b[0] - m.a[0], m.b[1] - m.a[1]), u = [(m.b[0] - m.a[0]) / L, (m.b[1] - m.a[1]) / L]; let Y0 = -1e9;
      for (const f of [0.08, 0.3, 0.5, 0.7, 0.92]) { const x = m.a[0] + u[0] * L * f, y = m.a[1] + u[1] * L * f, e = dentro(x - u[1] * 0.9, y + u[0] * 0.9); if (!e) continue; Y0 = Math.max(Y0, e.Y0); if (m.marca) continue; const [X, Y] = aMundo(S, x, y); let me = null, d0 = 1.6; for (const l of ladosDe(e)) { const dx = l.q[0] - l.p[0], dy = l.q[1] - l.p[1], t = Math.max(0, Math.min(1, ((X - l.p[0]) * dx + (Y - l.p[1]) * dy) / (l.L * l.L))), d = Math.hypot(X - l.p[0] - dx * t, Y - l.p[1] - dy * t); if (d < d0) { d0 = d; me = l; } } if (me) { me.pbx = 6; me.limpio = true; } }
      if (Y0 > -1e8) base.set(m, Y0);
    }
  }
  dice(base);
}
const en = (p, x, y) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };

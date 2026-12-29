// planos_accion.js — la cámara que se acerca a quien baja del coche y hace algo. La usa piezas_x_coche.js y la aplica app.js (una línea) solo cuando la cámara va sola:
// en cuanto se mueve la vista a mano, manda la mano. Sale del segundo t, así que también va hacia atrás. No importa three.
//
//   const P = creaPlanos(personas, c)       personas: [{ p, g }] de persona_guion.js · c: lo mismo que recibe ponGuion
//   P.en(t) → { p: [x, alto, z], q: [x, alto, z], w: 0…1 } o null      w: cuánto manda sobre la cámara de siempre
//
// Cada paso del guion tiene su encuadre (ENC). Para cambiarlo, en el paso: cam: [delante, alto, derecha], ve: [delante, alto, derecha] (marco del vehículo; con «suya: true», el de
// la persona: delante de ella, alto, a su derecha), o cam: false para no acercarse; corte: true salta a ese encuadre sin barrido. Un «espera» con cam también vale de plano. En la persona: planos: false (nunca) · lado: 1 | -1 (desde qué lado se la mira al andar).
import { suave } from './persona_guion.js?v=6f33fce730';
const LADO = { cond: -1, tizq: -1, cop: 1, tder: 1 };
export function creaPlanos(Ps, c) {
  const L = [], cortes = [];      // [t0, t1, encuadre]; cortes: momentos en que se salta de un encuadre a otro (corte: true en el paso)
  for (const { p, g } of Ps) {
    if (p.planos === false) continue;
    const pasos = [...g.capas.filter(q => q.haz !== 'espera' || q.cam), ...g.base.filter(q => ['baja', 'sube', 'anda', 'salta', 'gira'].includes(q.tipo))].map(q => ({ t0: q.t0, t1: q.t1, q, k: q.haz || q.tipo })).sort((a, b) => a.t0 - b.t0 || a.t1 - b.t1);
    for (const x of pasos) {
      const q = x.q, id = q.de || q.deCam || p.de; if (q.cam === false) continue; let e = null; const s = LADO[q.puerta] || LADO[q.plaza] || -1, cam = c.tipo && id && c.tipo(id) === 'camion', moto = c.tipo && id && c.tipo(id) === 'moto', L2 = id ? c.media(id).L / 2 : 2;
      if (q.cam) e = { m: q.suya ? 'P' : 'V', id, cam: q.cam, ve: q.ve || [0, 1, 0] };
      else if (x.k === 'mira' && q.dentro) e = { m: 'V', id, cam: cam ? [5.6, 2.9, -1.9] : [2.4, 1.7, -1.8], ve: cam ? [1.9, 2.3, -0.5] : [0, 1.02, -0.3] };
      else if (x.k === 'v16') e = { m: 'V', id, cam: cam ? [5.4, 3.4, -2] : [2.0, 1.95, -1.8], ve: cam ? [1.7, 2.6, -0.8] : [-0.1, 1.22, -0.4] };
      else if (x.k === 'chaleco' && q.dentro) e = { m: 'V', id, cam: cam ? [5.4, 3, -1.9] : [1.55, 1.75, -1.75], ve: cam ? [1.8, 2.3, -0.5] : [0.05, 1.05, -0.3] };
      else if ((x.k === 'abre' || x.k === 'cierra') && !s0(q)) e = { m: 'V', id, cam: [-L2 - 2.9, 1.8, 2.6], ve: [-L2 - 0.2, 0.95, 0.1] };
      else if (moto && (x.k === 'baja' || x.k === 'sube')) e = { m: 'V', id, cam: [2.9, 1.7, s * 2.7], ve: [0, 0.85, s * 0.3] };
      else if (['abre', 'cierra', 'baja', 'sube'].includes(x.k)) e = cam ? { m: 'V', id, cam: [-1.6, 2.4, s * 5.2], ve: [2, 1.6, s * 1.1] } : /^t/.test(q.puerta || '') ? { m: 'V', id, cam: [1.7, 1.75, s * 3.4], ve: [-0.85, 0.85, s * 0.9] } : { m: 'V', id, cam: s < 0 ? [-2.7, 1.75, s * 2.7] : [-3.0, 1.75, s * 3.4], ve: [0, 0.85, s * 0.7] };
      else if (x.k === 'coge' || x.k === 'coloca' || x.k === 'agacha' || x.k === 'chaleco') e = { m: 'P', cam: [1.6, 1.5, (p.lado || 1) * 2.9], ve: [0.35, 0.75, 0] };
      else if (x.k === 'telefono' || x.k === 'senala' || x.k === 'mira') e = { m: 'P', cam: [2.6, 1.65, (p.lado || 1) * 1.9], ve: [0, 1.15, 0] };
      else if (x.k === 'salta') e = { m: 'P', cam: [2.2, 1.7, (p.lado || 1) * 3.2], ve: [0.4, 0.85, 0] };
      else if (x.k === 'anda' && x.t1 - x.t0 > 1.3) e = { m: 'P', cam: [2.4, 1.75, (p.lado || 1) * 3.4], ve: [0, 0.95, 0] };
      if (e && q.corte) cortes.push(x.t0 - 0.3); if (e) L.push({ ...e, t0: x.t0, t1: x.t1, p, g, h: x.k === 'anda' ? null : q.h });
    }
  }
  function s0(q) { return LADO[q.puerta]; }
  L.sort((a, b) => a.t0 - b.t0); if (!L.length) return { en: () => null, L };
  // grupos de pasos seguidos: entre acciones a menos de 4 s no se vuelve a la vista general
  const G = []; for (const x of L) { const u = G[G.length - 1]; if (u && x.t0 - u.t1 < 4) u.t1 = Math.max(u.t1, x.t1); else G.push({ t0: x.t0, t1: x.t1 }); }
  const rumbo = (x, t) => { const b = x.g.tramo(t); if (b.tipo === 'anda') { const f = Math.min(1, Math.max(0, (t - b.t0) / (b.t1 - b.t0))); return b.C.H[Math.round(f * (b.C.n - 1))]; } return b.h != null ? b.h : b.h1 != null ? b.h1 : 0; };
  const fijo = t => {      // el encuadre que toca, sin suavizar
    let x = null; for (const q of L) if (t >= q.t0 - 0.3) { if (!x || q.t1 >= x.t1 || t > x.t1) x = q; } if (!x) x = L[0]; const u = Math.max(x.t0, Math.min(x.t1, t)); let o, h, y0;
    if (x.m === 'V') { o = c.pose(x.id, t); h = o.h; } else { o = x.g.en(t); h = rumbo(x, u); } y0 = c.suelo ? c.suelo(o.x, o.y) : 0; const C = Math.cos(h), S = Math.sin(h), w = a => [o.x + C * a[0] + S * a[2], y0 + a[1], -(o.y + S * a[0] - C * a[2])];
    return [...w(x.cam), ...w(x.ve)];
  };
  const N = 9, ANCHO = 0.75, junto = (t, u) => { for (const c of cortes) { if (t >= c && u < c) u = c; else if (t < c && u >= c) u = c - 1e-3; } return u; };
  function en(t) {
    let w = 0; for (const q of G) w = Math.max(w, suave((t - q.t0 + 0.9) / 1.3) * suave((q.t1 + 1.6 - t) / 1.3)); if (w <= 0) return null;
    const r = [0, 0, 0, 0, 0, 0]; let s = 0; for (let i = 0; i < N; i++) { const d = (i / (N - 1) * 2 - 1), k = 1 - d * d, f = fijo(junto(t, t + d * ANCHO)); s += k; for (let j = 0; j < 6; j++) r[j] += f[j] * k; } for (let j = 0; j < 6; j++) r[j] /= s;
    return { p: r.slice(0, 3), q: r.slice(3), w };
  }
  return { en, L };
}

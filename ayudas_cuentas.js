// ayudas_cuentas.js — las cuentas de ayudas.js, sin nada de dibujo: qué mira y qué se pierde quien conduce, y qué detecta el coche. Las usan ayudas.js y prueba_ahora.mjs.
// Todo sale del segundo de la escena: vale hacia atrás y a saltos.
import { DT, estado } from './sim.js?v=aea6db8815';
import { segundoDe, valorEn } from './parabrisas_cuentas.js?v=aea6db8815';
export { segundoDe, valorEn };
export const LADOS = ['pantalla', 'abajo', 'copiloto', 'atras', 'espejo', 'cerrados'];
// Hacia dónde se va la cabeza en cada caso: [grados a la izquierda (negativo: a la derecha), grados hacia arriba]
export const CABEZA = { pantalla: [-30, -24], abajo: [-10, -46], copiloto: [-64, -10], atras: [-128, -10], espejo: [-34, 6], cerrados: [0, -9] };
const lim = (x, a, b) => Math.max(a, Math.min(b, x)), suave = x => { x = lim(x, 0, 1); return x * x * (3 - 2 * x); };
const enS = (a, t) => { const n = a.S.length, x = lim(t / DT, 0, n - 1.001), k = Math.floor(x); return a.S[k] + (a.S[k + 1] - a.S[k]) * (x - k); };
export const fin = (sim, a) => (a.choque >= 0 ? Math.min(sim.dur, a.choque) : sim.dur);      // a partir del golpe ya no se cuenta nada
// mirada: [[desde, hasta, lado, qué mira], …] → tramos con sus segundos y sus metros (los que recorre de verdad en la simulación)
export function miradas(sim, a, lista) {
  const f = fin(sim, a); return (lista || []).map(([k0, k1, lado, que]) => { const t0 = segundoDe(sim, k0), t1 = Math.min(f, segundoDe(sim, k1)); if (!(t0 < t1)) return null; const s0 = enS(a, t0), s1 = enS(a, t1); return { t0, t1, lado, que, s0, s1, seg: t1 - t0, m: s1 - s0 }; }).filter(Boolean);
}
// cuánto lleva sin mirar en el segundo t: { m: tramo, seg, metros } o null
export function sinMirar(M, a, t) { const m = M.find(q => t >= q.t0 && t <= q.t1 + 1e-6); return m ? { m, seg: t - m.t0, metros: enS(a, t) - m.s0 } : null; }
export function cabeza(M, t) { let y = 0, p = 0; for (const m of M) { const c = CABEZA[m.lado], k = suave((t - m.t0) / 0.3) * (1 - suave((t - m.t1) / 0.3)); y += c[0] * k; p += c[1] * k; } return [y, p]; }
// lo cerrados que están los párpados (0 abiertos, 1 cerrados)
export function parpados(sim, M, lista, t) { let k = lista ? valorEn(lista, sim, t) : 0; for (const m of M) if (m.lado === 'cerrados') k = Math.max(k, suave((t - m.t0) / 0.35) * (1 - suave((t - m.t1) / 0.2))); return lim(k, 0, 1); }
// reaccion: { peligro: 'B:frena', atento: 1 } → dónde empieza el peligro, dónde empezaría a frenar alguien atento (1 s, lo que usa el resto del programa) y dónde empieza A en la simulación
export function reaccion(sim, a, r) {
  const e = r && segundoDe(sim, r.peligro); if (!r || e > 9e5) return null; const k0 = Math.round(e / DT), kf = Math.round(fin(sim, a) / DT) - 1; let kF = -1; for (let k = k0; k < kf; k++) if ((a.V[k] - a.V[k + 1]) / DT > 2) { kF = k; break; }
  const at = r.atento ?? 1, m = a.T.L / 2, s0 = a.S[k0]; return { t0: e, tF: kF < 0 ? null : kF * DT, seg: kF < 0 ? null : (kF - k0) * DT, sP: s0 + m, sA: s0 + a.V[k0] * at + m, sF: kF < 0 ? null : a.S[kF] + m, tA: e + at };
}
const local = (e, o) => { const c = Math.cos(e.h), s = Math.sin(e.h), dx = o.x - e.x, dy = o.y - e.y; return [dx * c + dy * s, -dx * s + dy * c]; };      // [delante, a la izquierda]
const otros = (sim, a, t) => sim.actores.filter(o => o !== a).map(o => ({ o, e: estado(sim, o, t) }));
// aviso de ángulo muerto: la zona que mira el sensor de cada lado y si hay alguien dentro
export const ZONA = q => ({ del: 0.4, det: q.atras ?? 5, ancho: q.ancho ?? 3, sep: 0.35 });
export function anguloMuerto(sim, a, q, t) {
  const r = { izq: false, der: false }, z = ZONA(q), e = estado(sim, a, t);
  for (const { o, e: p } of otros(sim, a, t)) { if (o.T.L < 1 || o.fijo) continue; const [x, y] = local(e, p), m = o.T.L / 2, w = o.T.W / 2, y0 = a.T.W / 2 + z.sep; if (x - m > z.del || x + m < -a.T.L / 2 - z.det) continue; if ((y + w > y0 || y > 0.5) && y - w < y0 + z.ancho) r.izq = true; if ((-y + w > y0 || y < -0.5) && -y - w < y0 + z.ancho) r.der = true; }      // (0,5 m: si A ya se le está echando encima, sigue encendido)
  return r;
}
// radar de la frenada automática: a cuántos metros del morro tiene al primero que hay en su franja (null: a nadie)
export function radar(sim, a, q, t) { const e = estado(sim, a, t); let d = null; for (const { o, e: p } of otros(sim, a, t)) { const [x, y] = local(e, p), g = x - a.T.L / 2 - o.T.L / 2; if (x > 0 && g < q.m && Math.abs(y) < (q.ancho ?? 2.4) / 2 + o.T.W / 2 && (d === null || g < d)) d = Math.max(0, g); } return d; }
// el valor que toca en una lista de estados por momentos: [[desde, valor], …]
export function estadoEn(lista, sim, t) { let v = null, s0 = 0; for (const [k, x] of lista || []) { const s = segundoDe(sim, k); if (s <= t) { v = x; s0 = s; } } return { v, desde: s0 }; }
export const metrosDesde = (a, t0, t) => enS(a, t) - enS(a, t0);

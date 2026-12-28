// flota.js — coches y cosas que el agua levanta y se lleva: cuánta agua hay en cada sitio, desde cuándo flota cada uno, hacia dónde va, cómo gira y contra quién se amontona.
// Sin three.js: vale en Node. Lo llama tras_golpe.js en las escenas (o versiones) con «riada». El agua la dibuja agua_viva.js con las mismas cuentas (hondoEn).
//
//   riada: { corre: true,  hacia: 1 | -1 (sentido de la corriente a lo largo de la vía), vel: 3 (m/s), nivel: [[segundo, metros], …],
//            frente: { u, v, t, largo } (el agua llega como una lengua: en el segundo t su punta está en u y avanza a v m/s; «largo» metros de rampa),
//            u0, u1, d0, d1 (hasta dónde hay agua; der en el sentido +),  pared: metros desde el asfalto hasta los que un coche puede irse (0,5: lo paran farolas y árboles) }
//   riada: { cota: [[segundo, metros], …], u0, u1, d0, d1 }     agua quieta en una hondonada: altura de la superficie sobre el punto más bajo de la vía
//   sueltos: [{ id, tipo: 'contenedor' | 'tronco' | 'palet' | 'caja' | 'bidon' | 'rueda', u, der, giro }]     cosas que también flotan
//   en un actor:  flota: false (no se mueve: pesa mucho) · calado: metros de agua con los que empieza a flotar
// Sucesos: «flota» (el agua levanta ese vehículo) y «topa» (se queda amontonado contra otro).
// VALORES ORIENTATIVOS, elegidos para que se entienda. No es un cálculo exacto.
// PENDIENTE DE REVISAR POR UN PROFESOR DE AUTOESCUELA.
import { estado, wrap } from './sim.js?v=35e1e4330b';
import { MASAS } from './choque.js?v=35e1e4330b';
const lim = (x, a, b) => Math.max(a, Math.min(b, x)), suave = x => { x = lim(x, 0, 1); return x * x * (3 - 2 * x); }, hyp = Math.hypot, G = 9.81, PASO = 0.05, SUB = 2;
export const enLista = (l, t) => { if (!Array.isArray(l)) return +l || 0; let a = l[0]; for (const b of l) { if (b[0] > t) return b === a ? b[1] : a[1] + (b[1] - a[1]) * suave((t - a[0]) / Math.max(1e-6, b[0] - a[0])); a = b; } return a[1]; };
export const varianteDe = (sim, esc) => (esc.variantes || []).find(v => v.actores && v.actores.length && v.actores.every(d => sim.actores.some(a => a.d === d))) || {};
export const riadaDe = (sim, esc, v) => (sim.g.tipo !== 'tramo' || !esc ? null : (v || varianteDe(sim, esc)).riada || esc.riada || null);
export const CAL = { turismo: 0.36, furgo: 0.46, moto: 0.3, camion: 1.1, bus: 1.0, bomberos: 1.1, contenedor: 0.2, tronco: 0.12, palet: 0.06, caja: 0.08, bidon: 0.14, rueda: 0.12 };
export const MED = { contenedor: [1.35, 1.05, 90], tronco: [2.6, 0.35, 120], palet: [1.2, 0.8, 20], caja: [0.55, 0.4, 6], bidon: [0.85, 0.55, 25], rueda: [0.62, 0.62, 12] };

// la punta de la lengua de agua en el segundo t
export const frenteEn = (q, t) => (q.frente ? q.frente.u + (q.hacia || 1) * q.frente.v * (t - q.frente.t) : null);
// metros de agua sobre la calzada en la estación u
export function hondoEn(q, g, u, t) {
  if (q.u0 != null && u < q.u0 || q.u1 != null && u > q.u1) return 0;
  if (q.cota) { const p = g.xy(u, 0); return Math.max(0, enLista(q.cota, t) - (g.alturaEn ? g.alturaEn(p[0], p[1]) || 0 : 0)); }
  const n = enLista(q.nivel, t), f = frenteEn(q, t); return f == null ? n : n * suave((f - u) * (q.hacia || 1) / (q.frente.largo || 14));
}

function solapa(P, Q) {
  const esq = c => { const u = Math.cos(c.h), v = Math.sin(c.h), a = c.L / 2, b = c.W / 2; return [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([i, j]) => [c.x + u * a * i - v * b * j, c.y + v * a * i + u * b * j]); }, A = esq(P), B = esq(Q); let m = 1e9, nx = 0, ny = 0;
  for (const h of [P.h, P.h + Math.PI / 2, Q.h, Q.h + Math.PI / 2]) { const x = Math.cos(h), y = Math.sin(h), p = A.map(q => q[0] * x + q[1] * y), r = B.map(q => q[0] * x + q[1] * y), d1 = Math.max(...r) - Math.min(...p), d2 = Math.max(...p) - Math.min(...r); if (d1 <= 0 || d2 <= 0) return null; if (d1 < m) { m = d1; nx = x; ny = y; } if (d2 < m) { m = d2; nx = -x; ny = -y; } }
  return { m, nx, ny };
}

export function trasAgua(sim, esc) {
  const V = varianteDe(sim, esc), q = riadaDe(sim, esc, V), g = sim.g, hacia = q.hacia === -1 ? -1 : 1, mu = 0.45, eventos = [], fin = sim.dur, tM = (sim.nT - 2) * PASO, PERS = /peaton|ciclista|patinete|silla|perro|jinete/;
  // --- los cuerpos ---
  const C = sim.actores.filter(a => !PERS.test(a.d.tipo)).map((a, i) => ({ a, id: a.d.id, tipo: a.d.tipo, L: a.T.L, W: a.T.W, m: MASAS[a.d.tipo] || 1400, cal: a.d.calado ?? CAL[a.d.tipo] ?? 0.4, fijo: a.d.flota === false, sem: i * 2.7 + 1 }));
  for (const [i, s] of [...(esc.sueltos || []), ...(V.sueltos || [])].entries()) { const p = g.xy(s.u, -s.der), M = MED[s.tipo] || MED.caja; C.push({ suelto: s, id: s.id || 's' + i, tipo: s.tipo, L: M[0], W: M[1], m: M[2], cal: s.calado ?? CAL[s.tipo] ?? 0.15, sem: i * 1.9 + 40, x: p[0], y: p[1], h: p[2] + (s.giro || 0) * Math.PI / 180, sobre: Math.abs(s.der) > g.pavDer(s.u, s.der < 0 ? -1 : 1) ? 0.15 : 0 }); }
  for (const c of C) { c.vx = c.vy = c.w = 0; c.T = []; c.t0 = null; c.sube = 0; c.f = 0; }
  const borde = q.pared ?? 0.5, ut = (x, y) => { const p = g.ulDe ? g.ulDe(x, y) : [x, y]; return [p[0], p[2] ?? -p[1]]; };
  const n = Math.ceil(fin / PASO) + 2, dt = PASO / SUB;
  for (let k = 0; k < n; k++) {
    const t = k * PASO;
    for (const c of C) {      // lo que sube y cabecea: el motor pesa y hunde el morro; el agua lo mece
      if (c.t0 == null && c.a) { const e = estado(sim, c.a, Math.min(t, tM)); c.x = e.x; c.y = e.y; c.h = e.h; c.v = e.v; c.vx = Math.cos(e.h) * e.v; c.vy = Math.sin(e.h) * e.v; } if (c.H == null) c.H = 0; const f = c.f, su = Math.max(0, c.H - c.cal - (c.dentro || 0)), o = c.t0 == null ? 0 : f; c.T.push([c.x, c.y, c.h, hyp(c.vx, c.vy), o ? su + o * 0.03 * Math.sin(t * 1.7 + c.sem) : 0, o * (c.a ? -0.055 - 0.11 * (c.dentro || 0) : 0) * Math.min(1, su / 0.12 + 0.3) + o * 0.016 * Math.sin(t * 1.25 + c.sem * 2), o * 0.028 * Math.sin(t * 0.95 + c.sem * 3), c.H]);
    }
    for (let s = 0; s < SUB; s++) {
      const ts = t + s * dt;
      for (const c of C) {
        if (c.t0 == null) {
          if (c.a) { const e = estado(sim, c.a, Math.min(ts, tM)); c.x = e.x; c.y = e.y; c.h = e.h; c.v = e.v; }
          const [u] = ut(c.x, c.y), H = hondoEn(q, g, u, ts) - (c.sobre || 0); c.H = H; if (c.fijo || H < c.cal * (q.cota ? 0.62 : 0.86)) continue;
          c.t0 = ts; if (c.a) { c.vx = Math.cos(c.h) * c.v; c.vy = Math.sin(c.h) * c.v; eventos.push({ t: ts, tipo: 'flota', id: c.id, x: c.x, y: c.y }); }
        }
        const [u, d] = ut(c.x, c.y), H = Math.max(0, hondoEn(q, g, u, ts) - (c.sobre || 0)), dentro = c.a ? (q.cota ? Math.min(0.42, 0.075 * Math.max(0, ts - c.t0 - 1)) : Math.min(0.2, 0.015 * (ts - c.t0))) : 0, cal = c.cal + dentro, f = suave((H / cal - 0.8) / 0.45); c.dentro = dentro; c.H = H; c.f = f; const eje = g.xy(u, 0)[2];
        // el agua: a lo largo de la calle, con remolinos que lo ladean un poco
        const vw = q.cota ? 0 : (q.vel ?? 3) * hacia * suave(H / 0.3) * (1 - 0.18 * Math.min(1, Math.abs(d) / 6)), lado = q.cota ? 0.10 * Math.sin(ts * 0.5 + c.sem) : 0.5 * Math.sin(ts * 0.55 + c.sem * 1.7 + u * 0.12);
        const wx = Math.cos(eje) * vw + Math.sin(eje) * lado, wy = Math.sin(eje) * vw - Math.cos(eje) * lado, rx = wx - c.vx, ry = wy - c.vy, ar = 0.35 + 0.9 * f, r = hyp(rx, ry); let ax = rx * ar * (0.5 + 0.35 * r) * Math.min(1, H / 0.3), ay = ry * ar * (0.5 + 0.35 * r) * Math.min(1, H / 0.3);
        const v = hyp(c.vx, c.vy), ag = mu * G * (1 - f); if (v > 0.02) { const k2 = Math.min(ag, v / dt) / v; ax -= c.vx * k2; ay -= c.vy * k2; } else if (hyp(ax, ay) < ag) { ax = ay = 0; }
        c.vx += ax * dt; c.vy += ay * dt; if (hyp(c.vx, c.vy) < 0.03 && f < 0.5) c.vx = c.vy = 0;
        const wM = f * (q.cota ? 0.05 : 0.30) * Math.sin(ts * 0.33 + c.sem * 2.3) + f * (q.cota ? 0 : 0.16) * Math.sin(2 * (eje + Math.PI / 2 - c.h)); c.w += (wM - c.w) * Math.min(1, dt * 0.9) - (1 - f) * c.w * Math.min(1, dt * 6);
        c.x += c.vx * dt; c.y += c.vy * dt; c.h += c.w * dt;
        // las farolas, los árboles y las fachadas no le dejan salirse de la calle
        const [u2, d2] = ut(c.x, c.y), co = Math.abs(Math.cos(c.h - eje)), si = Math.abs(Math.sin(c.h - eje)), med = c.W / 2 * co + c.L / 2 * si, tope = c.a ? borde : borde + 2.2;
        for (const l of [1, -1]) { const m = g.pavDer(u2, l) + tope, p = d2 * l + med - m; if (p > 0 && f > 0.15) { const nx = Math.sin(eje) * l, ny = -Math.cos(eje) * l; const k3 = Math.min(p, 1.2 * dt + p * 0.12); c.x -= nx * k3; c.y -= ny * k3; const vn = c.vx * nx + c.vy * ny; if (vn > 0) { c.vx -= nx * vn * 1.15; c.vy -= ny * vn * 1.15; c.vx *= 0.995; c.vy *= 0.995; c.w += -l * hacia * 0.10 * Math.min(1, vn); } } }
      }
      for (let i = 0; i < C.length; i++) for (let j = i + 1; j < C.length; j++) {
        const P = C[i], Q = C[j]; if ((P.t0 == null && Q.t0 == null) || hyp(P.x - Q.x, P.y - Q.y) > (hyp(P.L, P.W) + hyp(Q.L, Q.W)) / 2) continue; const m = solapa(P, Q); if (!m) continue;
        const iP = P.t0 == null || P.fijo ? (P.suelto ? 1 / P.m : 0) : 1 / (P.m * (1 + 5 * (1 - P.f))), iQ = Q.t0 == null || Q.fijo ? (Q.suelto ? 1 / Q.m : 0) : 1 / (Q.m * (1 + 5 * (1 - Q.f))), I = iP + iQ; if (!I) continue;
        const a = Math.min(m.m, 0.004 + m.m * 0.35); P.x += m.nx * a * iP / I; P.y += m.ny * a * iP / I; Q.x -= m.nx * a * iQ / I; Q.y -= m.ny * a * iQ / I;
        const vr = -((P.vx - Q.vx) * m.nx + (P.vy - Q.vy) * m.ny); if (vr <= 0) continue; const J = vr * 1.05 / I, cx = (P.x + Q.x) / 2, cy = (P.y + Q.y) / 2, gi = (c, s, iM) => { const k2 = (c.L ** 2 + c.W ** 2) / 12; c.vx += s * m.nx * J * iM; c.vy += s * m.ny * J * iM; c.w = lim(c.w + s * ((cx - c.x) * m.ny - (cy - c.y) * m.nx) * J * iM / k2 * 0.35, -0.7, 0.7); }; gi(P, 1, iP); gi(Q, -1, iQ);
        if (vr > 0.22) for (const c of [P, Q]) if (c.a && c.t0 != null && c.topa == null) { c.topa = ts; eventos.push({ t: ts, tipo: 'topa', id: c.id, con: c === P ? Q.id : P.id, x: cx, y: cy }); }
      }
    }
  }
  const de = (c, t) => { const f = lim(t / PASO, 0, c.T.length - 1.001), i = Math.floor(f), a = c.T[i], b = c.T[i + 1], k = f - i; return a.map((x, j) => (j === 2 ? x + wrap(b[2] - x) * k : x + (b[j] - x) * k)); };
  const porId = Object.fromEntries(C.map(c => [c.id, c])), L0 = C.filter(c => c.a && c.t0 != null).map(c => c.t0); sim.eventos = [...sim.eventos, ...eventos].sort((a, b) => a.t - b.t);
  sim.tras = { t0: L0.length ? Math.min(...L0) : 1e9, fin, tipo: 'agua', aMano: true, golpes: [], pre: {}, metros: { coche: 0, rodando: 0 }, vueltas: 0, v0: 0, mellas: () => [], caeEn: () => null, seAparta: () => false,
    sueltos: C.filter(c => c.suelto).map(c => ({ ...c.suelto, id: c.id, L: c.L, W: c.W, sobre: c.sobre, en: t => de(c, t) })), en: (id, t) => (porId[id] ? de(porId[id], t) : null),
    estado: (a, t) => { const c = porId[a.d.id]; if (!c || c.t0 == null || t < c.t0) return null; const e = estado(sim, a, Math.min(t, c.t0, tM)), p = de(c, t); return { ...e, x: p[0], y: p[1], h: p[2], v: p[3], a: 0, rod: e.s, volante: 0, chocado: false, freno: e.freno && t < c.t0 + 6, atras: false, rem: null }; },
    postura: (id, t) => { const c = porId[id]; if (!c || c.t0 == null || t < c.t0) return null; const p = de(c, t); return { alabeo: p[6], cabeceo: p[5], sube: p[4] }; } };
  return sim;
}

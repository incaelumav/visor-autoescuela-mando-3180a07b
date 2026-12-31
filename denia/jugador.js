// jugador.js — quien recorre «Dénia libre»: a pie, en bici o en el coche de prácticas. Suelo, choques, túnel del Castell y vuelta al último sitio bueno.
//   creaJugador({ relieve, suelo, cosas, verde, ed(), tr() }) → { x, y, z, h, v, modo, pon(modo, x, y, h), paso(dt, k), libreHasta(x, y, dx, dy, d, z), dentroTunel, atascado, vuelve(), avisos }
//   k: { ade, lado, corre, freno, giro (−1…1, izquierda +) }
import { ACERA } from './relieve.js?v=252f47eb68';
const lim = (v, a, b) => Math.max(a, Math.min(b, v)), hyp = Math.hypot, wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
export const OJOS = 1.65, VEH = { coche: { L: 4.3, W: 1.8, bat: 2.6, tope: 25, a: 2.9, giro: 0.56, lat: 5.2, tipo: 'turismo' }, bici: { L: 1.7, W: 0.55, bat: 1.05, tope: 7.6, a: 1.1, giro: 0.6, lat: 3.2, tipo: 'bici' } };
export function creaJugador({ relieve, suelo, cosas, verde, ed, tr }) {
  const J = { x: 0, y: 0, z: 0, h: 0, v: 0, modo: 'andar', dir: 0, cab: 0, bal: 0, dentroTunel: false, atascado: 0, rod: 0, golpe: 0, sobre: 'acera', freno: false, avisos: [], pasos: 0 }, B = []; let tB = 0;
  const di = (k, x) => { if (J.avisos.length < 6) J.avisos.push([k, x]); };
  // empuje para salir de lo que se toca, en metros
  function empuje(x, y, r) { let mx = 0, my = 0; const suma = p => { if (!p) return; if (typeof p !== 'object') return; const a = p.x ?? p[0] ?? 0, b = p.y ?? p[1] ?? 0; if (Math.abs(a) > Math.abs(mx)) mx = a; if (Math.abs(b) > Math.abs(my)) my = b; }; suma(ed()?.choca(x, y, r)); suma(cosas.choca(x, y, r)); suma(verde.troncos(x, y, r)); return mx || my ? [mx, my] : null; }
  const seco = (x, y) => { const d = suelo.dist(x, y); return d.hay && d.agua > 0.35; }, dentro = (x, y) => Math.abs(x) < 2085 && Math.abs(y) < 1885;
  const cota = (x, y) => { if (J.dentroTunel) { const q = cosas.tunel.en(x, y); if (q) return q.z + 0.01; } return suelo.nivelDe(x, y); };
  J.cota = cota; J.empuje = empuje;
  J.pon = (modo, x, y, h) => { J.modo = modo; J.x = x; J.y = y; J.h = h; J.v = J.dir = J.cab = J.bal = 0; J.dentroTunel = false; J.atascado = 0; B.length = 0; const q = cosas.tunel.en(x, y); if (q && modo !== 'coche' && q.s > 0 && Math.abs(relieve.alto(x, y) - q.z) < 1) J.dentroTunel = true; J.z = cota(x, y); };
  // el sitio libre más cercano a un punto (para bajar del mapa a la calle)
  J.cabe = (x, y, h) => { const d = suelo.dist(x, y); return d.hay && d.agua > 3 && d.calzada < -0.9 && !empuje(x, y, 1.1) && !tr()?.choca(x, y, h, 4.4, 1.9); };
  J.sitio = (x, y, coche, h) => {
    if (coche && h != null && J.cabe(x, y, h)) return [x, y];
    // primero, calle o acera a menos de 60 m; si no hay (un muelle, el campo), la tierra firme y llana más cercana
    const prueba = (R, paso, vale) => { for (let r = 0; r < R; r += paso) for (let k = 0, n = Math.max(1, Math.round(r * 2.4 / paso * 1.5)); k < n; k++) { const a = k / n * 6.2832, u = x + Math.cos(a) * r, w = y + Math.sin(a) * r, d = suelo.dist(u, w); if (d.hay && dentro(u, w) && vale(d) && !empuje(u, w, coche ? 1.4 : 0.35) && !tr()?.choca(u, w, 0, coche ? 5 : 0.5, coche ? 2.4 : 0.5)) return [u, w]; } return null; };
    return prueba(60, 1.5, d => d.agua > 3 && d.edificio > 0.6 && (coche ? d.calzada < -1.3 && !d.losas : d.calzada < 9 && d.calzada > 0.2)) || prueba(220, 3, d => d.agua > 4 && d.edificio > (coche ? 3 : 0.8)) || [x, y];
  };
  J.vuelve = () => { const b = B.length > 1 ? B[B.length - 2] : B[0]; if (!b) return false; [J.x, J.y, J.h, J.z, J.dentroTunel] = b; J.v = 0; J.atascado = 0; return true; };
  function guarda(dt) { tB += dt; if (tB > 0.5 && !J.atascado) { tB = 0; const u = B[B.length - 1]; if (!u || hyp(u[0] - J.x, u[1] - J.y) > 1.2) { B.push([J.x, J.y, J.h, J.z, J.dentroTunel]); if (B.length > 40) B.shift(); } } }
  function anda(dt, k) {
    const v = (k.corre ? 5.2 : 1.9) * lim(hyp(k.ade, k.lado), 0, 1), a = Math.atan2(k.lado, k.ade), obj = [Math.cos(J.h - a) * v, Math.sin(J.h - a) * v], s = 1 - Math.exp(-dt * 9); J.vx = (J.vx || 0) + (obj[0] - (J.vx || 0)) * s; J.vy = (J.vy || 0) + (obj[1] - (J.vy || 0)) * s; J.v = hyp(J.vx, J.vy); if (J.v < 0.01) { J.v = 0; }
    let x = J.x + J.vx * dt, y = J.y + J.vy * dt; const T = cosas.tunel, q = T.en(x, y);
    if (J.dentroTunel) { if (!q || q.s < 0.05 || q.s > T.L - 0.05) J.dentroTunel = false; else { const m = q.R - 0.35, d = lim(q.d, -m, m); x += T.nx * (d - q.d); y += T.ny * (d - q.d); } }
    else if (q && Math.abs(q.d) < q.R - 0.1 && (q.s > 0 && q.s < 2.5 || q.s > T.L - 2.5 && q.s < T.L) && Math.abs(J.z - q.z) < 1.2) J.dentroTunel = true;
    if (!J.dentroTunel) for (let i = 0; i < 3; i++) { const e = empuje(x, y, 0.32); if (!e) break; x += e[0]; y += e[1]; }
    if (!J.dentroTunel) { const c = tr()?.choca(x, y, 0, 0.5, 0.5); if (c && !tr()?.choca(J.x, J.y, 0, 0.5, 0.5)) { x = J.x; y = J.y; } }
    if (!dentro(x, y)) { x = lim(x, -2084, 2084); y = lim(y, -1884, 1884); di('limite'); }
    if (!J.dentroTunel && !seco(x, y)) { if (seco(x, J.y)) y = J.y; else if (seco(J.x, y)) x = J.x; else { x = J.x; y = J.y; } }
    const d = hyp(x - J.x, y - J.y); J.pasos += d; J.x = x; J.y = y; J.atascado = !J.dentroTunel && (empuje(x, y, 0.2) || !seco(x, y)) ? J.atascado + dt : 0; const z = cota(x, y); J.z += (z - J.z) * (1 - Math.exp(-dt * 14)); if (Math.abs(z - J.z) > 2.5) J.z = z;
  }
  function rueda(dt, k) {
    const T = VEH[J.modo], tope = T.tope * (k.corre && J.modo === 'coche' ? 1.35 : 1); let a = 0; J.freno = false;
    if (k.freno) { a = -8 * Math.sign(J.v); J.freno = true; } else if (k.ade > 0) a = J.v < -0.1 ? 6 : T.a * k.ade * (1 - 0.45 * lim(J.v / tope, 0, 1)) * (J.v < tope ? 1 : 0); else if (k.ade < 0) { if (J.v > 0.15 && !J.atras) { a = 6 * k.ade; J.freno = true; } else { J.atras = true; a = J.v > -(J.modo === 'bici' ? 0.8 : 4.2) ? 2.2 * k.ade : 0; } } else { J.atras = false; a = -0.35 * Math.sign(J.v) - J.v * 0.05; }
    if (k.ade >= 0) J.atras = J.v < -0.1 && k.ade === 0; const v0 = J.v; J.v += a * dt; if ((k.freno || !k.ade) && v0 * J.v < 0) J.v = 0; if (k.freno && Math.abs(J.v) < 0.1) J.v = 0;
    const maxC = Math.min(Math.tan(T.giro) / T.bat, T.lat / Math.max(4, J.v * J.v)), obj = k.giro * maxC, cr = (k.giro === 0 ? 3.4 : 2.1) * (J.modo === 'bici' ? 1.3 : 1) * maxC; J.cur = (J.cur || 0) + lim(obj - (J.cur || 0), -cr * dt, cr * dt); J.cur = lim(J.cur, -maxC, maxC); J.dir = Math.atan(J.cur * T.bat);
    const h0 = J.h; J.h = wrap(J.h + J.cur * J.v * dt); const eje = (T.bat || 0) * 0.5; /* un coche gira sobre el eje de atrás: el morro se abre */ let x = J.x + Math.cos(J.h) * J.v * dt + eje * (Math.cos(J.h) - Math.cos(h0)), y = J.y + Math.sin(J.h) * J.v * dt + eje * (Math.sin(J.h) - Math.sin(h0)); const c = Math.cos(J.h), s = Math.sin(J.h), r = T.W / 2, tx = T.L / 2 - r;
    let px = 0, py = 0, par = 0; for (const u of [tx, 0, -tx]) { const e = empuje(x + c * u, y + s * u, r); if (e) { if (Math.abs(e[0]) > Math.abs(px)) px = e[0]; if (Math.abs(e[1]) > Math.abs(py)) py = e[1]; par += (c * e[1] - s * e[0]) * Math.sign(u); } }
    if (px || py) { const l = hyp(px, py), nx = px / l, ny = py / l, vn = (c * nx + s * ny) * J.v; x += px; y += py; if (vn < 0) { if (vn < -1.4) { di('golpe', Math.round(-vn * 3.6)); J.golpe = 0.4; } const re = 1 - Math.min(1, Math.abs(vn / (Math.abs(J.v) + 1e-6))); J.v *= re * 0.96; } J.h = wrap(J.h + lim(par, -0.04, 0.04) * Math.min(1, Math.abs(J.v))); }
    const o = tr()?.choca(x, y, J.h, T.L, T.W); if (o && !J.yaToca) { const vr = Math.abs(J.v - (o.v || 0) * Math.cos((o.h || 0) - J.h)); di(o.con === 'persona' ? 'persona' : o.con === 'barrera' ? 'golpe' : 'vehiculo', Math.round(vr * 3.6)); J.golpe = 0.5; } if (o) { const hacia = (o.x - x) * c + (o.y - y) * s; if (hacia * J.v > 0) { x = J.x; y = J.y; J.h = h0; J.v = 0; } } J.yaToca = !!o;
    if (!seco(x + c * tx, y + s * tx) || !seco(x - c * tx, y - s * tx)) { x = J.x; y = J.y; J.h = h0; if (Math.abs(J.v) > 1 && suelo.dist(x + c * tx, y + s * tx).hay) di('agua'); J.v = 0; } if (!dentro(x, y)) { x = lim(x, -2084, 2084); y = lim(y, -1884, 1884); J.v = 0; di('limite'); }
    J.rod += hyp(x - J.x, y - J.y) * Math.sign(J.v || 1); J.x = x; J.y = y;
    J.atascado = empuje(x, y, 0.3) ? J.atascado + dt : 0; const d = suelo.dist(x, y); J.sobre = d.calzada < 0.2 ? (d.losas ? 'plataforma' : 'calzada') : 'acera'; if (J.sobre === 'acera' && J.modo === 'coche' && d.hay && Math.abs(J.v) > 9) J.v *= 1 - dt * 0.8;
    const b = T.bat / 2, w = T.W * 0.42, zd = cota(x + c * b, y + s * b), zt = cota(x - c * b, y - s * b), zi = cota(x - s * w, y + c * w), zo = cota(x + s * w, y - c * w), f = 1 - Math.exp(-dt * 11); J.z += ((zd + zt) / 2 - J.z) * f; J.cab += (Math.atan2(zd - zt, T.bat) + lim(-a * 0.004, -0.02, 0.02) - J.cab) * f; J.bal += (Math.atan2(zi - zo, 2 * w) * (J.modo === 'bici' ? 0 : 1) + (J.modo === 'bici' ? -lim(J.cur * J.v * J.v / 9.8, -0.4, 0.4) : lim(J.cur * J.v * J.v * 0.004, -0.02, 0.02)) - J.bal) * f;
  }
  J.paso = (dt, k) => { dt = Math.min(dt, 0.05); J.golpe = Math.max(0, J.golpe - dt); (J.modo === 'andar' ? anda : rueda)(dt, k); if (J.atascado > 1.2 && J.vuelve()) di('rescate'); guarda(dt); };
  // hasta dónde llega la vista desde un punto en una dirección sin dar con una fachada (para que la cámara no las cruce)
  J.libreHasta = (x, y, dx, dy, d, r = 0.45) => { if (J.dentroTunel) return Math.min(d, 1.5); const e = ed(); for (let s = 0.9; s <= d; s += 0.45) { if (e?.choca(x + dx * s, y + dy * s, r) || cosas.choca(x + dx * s, y + dy * s, 0.2)) return Math.max(0.4, s - 0.5); } return d; };
  return J;
}

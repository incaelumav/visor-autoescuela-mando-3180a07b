// barreras.js — vallas, muros y bordes contra los que se da un coche: la chapa se hunde mientras la empuja y se queda hundida, el hormigón no se mueve, los
// postes se tumban, el atenuador se pliega. Y el coche que da en ellos: se apoya, se endereza, se cruza, vuelca o pasa por encima según llegue.
// Sin three.js (vale en Node). El dibujo está en barreras_dibujo.js; piezas_x_bordes.js lo monta en cualquier escena que lleve «contencion» o «via.bordes».
//
// CÓMO SE PIDE (en la escena; si cambia de una versión a otra, en la versión)
//   contencion: [{ id, tipo, … }]
//     tipo        simple | doble | triple (una, dos o tres chapas en altura) | tripleonda (una chapa más alta, con tres ondas) | hormigon (perfil New Jersey) |
//                 pretil (de puente) | muro (de contención, liso) | atenuador (cajones que se pliegan) | mamparo (barrera baja de obra, de hormigón)
//     dónde       en carretera:  u0, u1 y   lado: 1 (a la derecha del sentido +) | -1  con  fuera: metros desde el asfalto (0,75)
//                                o bien     der: metros a la derecha del eje (sentido +), o [al empezar, al acabar],  y  cara: 1 = el tráfico va por la izquierda de la valla | -1 = por la derecha
//                 en cualquier sitio (ciudad, glorieta):  pts: [[x, y], …]  y  cara: 1 = el tráfico queda a la izquierda según se recorre | -1
//                 atenuador:  u, der, sentido (1 | -1)  o  x, y, h (rumbo de quien llega);  largo (5), ancho (0,9)
//     dosCaras    true = chapa por los dos lados (mediana)
//     pantalla    true = pantalla baja para motoristas
//     poste       metros entre postes (2)
//     extremos    [el de u0, el de u1]:  'abatido' (baja hasta el suelo) | 'corte' (sin rematar) | 'absorbe' (cabezal que se come la chapa) | 'sigue'
//     fuerza      multiplica lo que aguanta (1)
//   via.sinBionda: true   no se dibuja la bionda de siempre de suelo_tramo.js (para no tener dos)
//   via.bordes: [{ tipo: 'cuneta' | 'talud' | 'zanja' | 'bordillo', … }]   lo que hay en el suelo (en carretera). Altura para las ruedas y dibujo:
//     cuneta     { u0, u1, lado, fuera: 0.6, ancho: 2.4, hondo: 0.65 }            necesita via.hueco en ese lado (quita el terreno de siempre)
//     talud      { u0, u1, lado, fuera: 1, alto: 5, pend: 0.62 }                  hacia abajo; también con via.hueco
//     zanja      { u0, u1, der0, der1, hondo: 0.9 }                              en la calzada, con sus paredes
//     losa       { u0, u1, der0, der1, rayas: [[der, ancho], …] }                explanada de asfalto liso, a la altura de la calzada (para ver varios golpes a la vez)
//     bordillo   { pts: [[u, der], …] (cerrado), alto: 0.15 }                    isleta elevada
//
// EL COCHE (en el actor):   aMano: { cuando: { t } | { u } , pos: { u, der, ang, v } (o { x, y, h, v }), pasos: [ … ] }
//   Desde ese momento lo mueve este archivo, con sus cuatro ruedas, su agarre y lo que tenga delante; hasta entonces, el motor de la escena. «pos» lo coloca de golpe
//   (solo para empezar en t = 0). ang: grados hacia su derecha respecto a la vía.
//   paso: { cuando: { t (desde el principio) | mas (segundos desde el paso anterior) | u | toca: s (desde el primer contacto) | suelta: s | revienta: s | para: s | v: km/h (ya va a menos) },
//           va:     { der: 5.2, mira: 1.1 }      sigue esa línea (metros a la derecha del eje, en el sentido +); mira = segundos que se adelanta con la vista
//                   { camino: [[x, y], …] }      lo mismo por unos puntos del plano
//           gira:   grados de rueda (+ a la izquierda)  |  suelta: true  las ruedas rectas
//           rapido: true   mueve el volante de golpe
//           freno:  0 a 1 (1 = a fondo)          vel: km/h que mantiene
//           luces:  'der' | 'izq' | 'emerg' | null       suceso: nombre }
//   Sucesos que salen solos:  toca (primer contacto), suelta (se separa), rebasa (pasa por encima), trepa (una rueda sube por el hormigón), revienta (rueda contra un bordillo), cae (una rueda a la zanja),
//   pliega (atenuador), vuelca, para. Un golpe fuerte (más de «golpeDesde», 14 km/h de cambio de velocidad en la escena) da además «choque», con su ficha.
//
// LO QUE SALE   sim.tras (la misma forma que en tras_golpe.js) con tras.contencion = { lista, estado(id, t) → cuánto está hundido cada metro }.
//   Suelto, para otros motores:  creaContencion(g, lista) y empuja(B, puntos, …) (cuánto aguanta y cuánto cede); medida(B, s, t) dice lo hundida que está en s.
//
// VALORES. ORIENTATIVOS, elegidos para el dibujo. Referencia: un proyecto oficial del Ministerio de Transportes que aplica la Orden Circular 35/2014 da una deflexión de 1,1 m
// (metálica H2, W4), 0,9 m (metálica H1, W3) y 0 m (hormigón H2, W1). Son cifras del ensayo de cada sistema, no de cualquier golpe: aquí lo que cede sale de la masa, la
// velocidad y el ángulo. PENDIENTE DE REVISAR POR UN PROFESOR DE AUTOESCUELA.
import { estado, wrap, TIPOS } from './sim.js?v=252f47eb68';
import { MASAS } from './choque.js?v=252f47eb68';
import { seccion, perfil, vVuelco } from './tras_golpe.js?v=252f47eb68';
const G = 9.81, hyp = Math.hypot, lim = (x, a, b) => Math.max(a, Math.min(b, x)), suave = x => { x = lim(x, 0, 1); return x * x * (3 - 2 * x); };
export const NODO = 0.5;                         // metros entre dos medidas de la chapa
const DT2 = 0.002, GUARDA = 0.01, FOTO = 0.02;

// F: lo que aguanta (kN) cuando ya cede del todo; rompe: metros hundida a partir de los que la supera; alto: borde de arriba; roza: rozamiento
export const SISTEMAS = {
  simple: { F: 62, rompe: 1.25, alto: 0.75, roza: 0.24, chapas: [0.58], onda: 2, nombre: 'una valla metálica' },
  doble: { F: 118, rompe: 1.7, alto: 1.02, roza: 0.24, chapas: [0.46, 0.84], onda: 2, nombre: 'una valla metálica doble' },
  triple: { F: 180, rompe: 2, alto: 1.32, roza: 0.24, chapas: [0.4, 0.77, 1.14], onda: 2, nombre: 'una valla metálica de tres chapas' },
  tripleonda: { F: 112, rompe: 1.6, alto: 0.9, roza: 0.24, chapas: [0.62], onda: 3, nombre: 'una valla de triple onda' },
  pretil: { F: 330, rompe: 9, alto: 1.15, roza: 0.27, chapas: [0.52, 0.94], onda: 0, nombre: 'el pretil del puente' },
  hormigon: { rigido: true, alto: 0.81, roza: 0.3, base: 0.2, nombre: 'una barrera de hormigón' },
  mamparo: { rigido: true, alto: 0.81, roza: 0.3, base: 0.2, nombre: 'una barrera de obra' },
  muro: { rigido: true, alto: 2.4, roza: 0.42, base: 0, nombre: 'un muro' },
  atenuador: { F: 118, alto: 0.95, cajon: true, nombre: 'un atenuador de impactos' },
};
const TERMINAL = 0.55;                           // por dónde se dobla la punta: medio ancho de lo que da en ella

// ---------- las vallas: por dónde van y cuánto están hundidas ----------
export function creaContencion(g, lista) {
  return (lista || []).map((q, i) => {
    const S = SISTEMAS[q.tipo] || SISTEMAS.simple, B = { ...q, S, id: q.id || q.tipo + (i + 1), i };
    if (S.cajon) {
      const s = q.sentido === -1 ? -1 : 1, p = q.x != null ? [q.x, q.y, q.h || 0] : g.xy(q.u, -(q.der ?? 0)), h = q.x != null ? p[2] : p[2] + (s < 0 ? Math.PI : 0);
      return Object.assign(B, { x: p[0], y: p[1], h, largo: q.largo ?? 5, ancho: q.ancho ?? 0.9, cede: 0, fotos: [] });      // (x, y): la punta que mira a quien llega
    }
    const P = []; let cara = q.cara === -1 ? -1 : 1;
    if (q.pts) { for (let k = 1; k < q.pts.length; k++) { const a = q.pts[k - 1], b = q.pts[k], L = hyp(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / NODO)); for (let j = k === 1 ? 0 : 1; j <= n; j++) P.push([a[0] + (b[0] - a[0]) * j / n, a[1] + (b[1] - a[1]) * j / n]); } }
    else {
      const lado = q.lado === -1 ? -1 : 1, d = Array.isArray(q.der) ? u => q.der[0] + (q.der[1] - q.der[0]) * (u - q.u0) / (q.u1 - q.u0) : q.der != null ? () => q.der : u => lado * (g.pavDer(u, lado) + (g.acera || 0) + (q.fuera ?? 0.75)); if (q.der == null) cara = lado;
      const n = Math.max(1, Math.round((q.u1 - q.u0) / NODO)); for (let j = 0; j <= n; j++) { const u = q.u0 + (q.u1 - q.u0) * j / n; const p = g.xy(u, -d(u)); P.push([p[0], p[1]]); }
    }
    const n = P.length, X = new Float64Array(n), Y = new Float64Array(n), H = new Float64Array(n), s = new Float64Array(n);
    for (let k = 0; k < n; k++) { X[k] = P[k][0]; Y[k] = P[k][1]; const a = P[Math.max(0, k - 1)], b = P[Math.min(n - 1, k + 1)]; H[k] = Math.atan2(b[1] - a[1], b[0] - a[0]); if (k) s[k] = s[k - 1] + hyp(X[k] - X[k - 1], Y[k] - Y[k - 1]); }
    return Object.assign(B, { n, X, Y, H, s, len: s[n - 1], cara, D: S.rigido ? null : new Float32Array(n), toca: new Float32Array(n).fill(1e9), fotos: [], a: 1e9, b: -1e9, rebasada: null, come: 0 });
  });
}
// el punto (x, y) visto desde la valla: s a lo largo, q metros hacia el tráfico (negativo: ya la ha empujado). null si cae lejos. B.i0 guarda por dónde iba
export function enValla(B, x, y, hint) {
  const n = B.n; let m = hint ?? -1, d = 1e18;
  if (m < 0) { for (let k = 0; k < n; k += 4) { const q = (B.X[k] - x) ** 2 + (B.Y[k] - y) ** 2; if (q < d) { d = q; m = k; } } }
  for (; ;) { const q = (B.X[m] - x) ** 2 + (B.Y[m] - y) ** 2, a = m > 0 ? (B.X[m - 1] - x) ** 2 + (B.Y[m - 1] - y) ** 2 : 1e18, b = m < n - 1 ? (B.X[m + 1] - x) ** 2 + (B.Y[m + 1] - y) ** 2 : 1e18; if (a < q && a <= b) m--; else if (b < q) m++; else break; }
  const h = B.H[m], c = Math.cos(h), v = Math.sin(h), dx = x - B.X[m], dy = y - B.Y[m], del = dx * c + dy * v; return { k: m, s: B.s[m] + del, q: (-dx * v + dy * c) * B.cara, nx: -v * B.cara, ny: c * B.cara, h };
}
const hundida = (B, s) => { const f = lim(s / B.len * (B.n - 1), 0, B.n - 1.001), i = Math.floor(f); return B.D[i] + (B.D[i + 1] - B.D[i]) * (f - i); };
// a cuántos metros a cada lado llega el hundimiento de d metros: la chapa tira de los postes vecinos
const largoDe = d => 1.3 + 3.6 * Math.sqrt(d);
function hunde(B, s, d, t) {
  const R = largoDe(d), i0 = Math.max(0, Math.floor((s - R) / NODO)), i1 = Math.min(B.n - 1, Math.ceil((s + R) / NODO));
  for (let i = i0; i <= i1; i++) { const x = Math.abs(B.s[i] - s) / R; if (x >= 1) continue; const f = d * (0.5 + 0.5 * Math.cos(Math.PI * x)) ** 1.15; if (f > B.D[i]) { B.D[i] = f; B.a = Math.min(B.a, i); B.b = Math.max(B.b, i); B.sucia = true; } }
  const c = Math.round(s / NODO); for (let i = Math.max(0, c - 1); i <= Math.min(B.n - 1, c + 1); i++) B.toca[i] = Math.min(B.toca[i], t);
}
// Los puntos p = { x, y, vx, vy, w: reparto, id } de un cuerpo contra la valla: lo que empuja cada uno (N) en la dirección (fx, fy). Hunde la chapa. mem: memoria del cuerpo con esta valla.
export function empuja(B, pts, mem, t, blando = 1) {
  const S = B.S, sale = []; let max = 0; const H = [];
  for (const p of pts) {
    const h = mem.h[p.id] = enValla(B, p.x, p.y, mem.h[p.id]?.k); if (h.s < 0 || h.s > B.len || h.q > 0.02 || h.q < -3 || (B.rebasada != null && mem.pasa)) continue;
    const pen = -h.q, vn = -(p.vx * h.nx + p.vy * h.ny), vt = p.vx * Math.cos(h.h) + p.vy * Math.sin(h.h); H.push({ p, h, pen, vn, vt }); if (pen > max) max = pen;
  }
  if (!H.length) return sale;
  if (!S.rigido && max > S.rompe * (B.rompe ?? 1)) { mem.pasa = true; B.rebasada = t; B.sRoto = H.find(q => q.pen === max).h.s; return sale; }
  let peso = 0; const L = [];
  for (const q of H) {
    let f;
    if (S.rigido) { const c = Math.max(mem.c[q.p.id] || 0, q.pen); if (q.pen > (mem.c[q.p.id] || 0)) mem.c[q.p.id] = q.pen; f = (38 + 520 * c) * lim(1 - (c - q.pen) / (0.035 + 0.1 * c), 0, 1) * blando; if (q.vn > 0) f += Math.min(30, 9 * q.vn); }      // no cede: lo que se hunde es el coche
    else { const D = hundida(B, q.h.s), el = 0.035 + 0.045 * D; f = (B.fuerza ?? 1) * S.F * (0.3 + 0.7 * Math.min(1, Math.max(D, q.pen) / 0.45)) * lim(1 - (D - q.pen) / el, 0, 1); if (q.pen > D) hunde(B, q.h.s, q.pen, t); else if (f > 0) { const c = Math.round(q.h.s / NODO); if (B.toca[c] > t) B.toca[c] = t; } }
    if (f > 0) { L.push({ ...q, f }); peso += f; }
  }
  const tope = S.rigido ? 1e9 : (B.fuerza ?? 1) * S.F * 1.15, k = peso > tope ? tope / peso : 1;
  for (const q of L) { const f = q.f * k * 1000, r = S.roza * f * Math.tanh(q.vt / 0.6), c = Math.cos(q.h.h), s = Math.sin(q.h.h); sale.push({ p: q.p, h: q.h, f, vt: q.vt, vn: q.vn, pen: q.pen, fx: q.h.nx * f - c * r, fy: q.h.ny * f - s * r }); }
  return sale;
}
// guarda cómo está la chapa en este instante, si ha cambiado
const foto = (B, t) => { if (B.S.cajon) { const u = B.fotos.at(-1); if (!u || u.v !== B.cede) { if (u && u.t < t - FOTO * 1.5) B.fotos.push({ t: t - FOTO, v: u.v }); B.fotos.push({ t, v: B.cede }); } return; } if (!B.sucia && !(B.come && B.fotos.at(-1)?.come !== B.come)) return; B.sucia = false; if (!B.fotos.length) B.fotos.push({ t: t - FOTO, i0: 0, d: null, come: 0 }); else { const u = B.fotos.at(-1); if (u.t < t - FOTO * 1.5) B.fotos.push({ ...u, t: t - FOTO }); } const a = Math.min(B.a, B.n - 1), b = Math.max(B.b, 0); B.fotos.push({ t, i0: a, d: b >= a ? B.D.slice(a, b + 1) : null, come: B.come }); };
const dosFotos = (B, t) => { const F = B.fotos; let i = F.length - 1; while (i > 0 && F[i].t > t) i--; const a = F[i], b = F[Math.min(F.length - 1, i + 1)]; return [a, b, b !== a && t > a.t ? lim((t - a.t) / (b.t - a.t), 0, 1) : 0]; };
/** Metros hundida la valla B en el nodo i en el instante t (atenuador: metros plegado). */
export function creaMedida(B) {
  const de = (F, i) => (F && F.d && i >= F.i0 && i < F.i0 + F.d.length ? F.d[i - F.i0] : 0);
  return t => { if (!B.fotos.length || t < B.fotos[0].t) return B.S.cajon ? 0 : { d: () => 0, come: 0, clave: 0 }; const [a, b, k] = dosFotos(B, t); if (B.S.cajon) return a.v + (b.v - a.v) * k; return { d: i => { const x = de(a, i); return x + (de(b, i) - x) * k; }, come: a.come + (b.come - a.come) * k, clave: B.fotos.indexOf(a) + k + 1 }; };
}
export const medida = (B, s, t) => { const m = creaMedida(B)(t); return B.S.cajon ? m : m.d(Math.round(lim(s / NODO, 0, B.n - 1))); };

// ---------- el suelo: alturas bajo las ruedas ----------
const dentro = (P, u, d) => { let r = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > d) !== (P[j][1] > d) && u < (P[j][0] - P[i][0]) * (d - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) r = !r; return r; };
export const perfilCuneta = (q, x) => { const a = q.ancho ?? 2.4, H = q.hondo ?? 0.65, f = x - (q.fuera ?? 0.6); return f <= 0 ? -0.03 * suave(x / 0.6) : f < a * 0.4 ? -0.03 - H * suave(f / (a * 0.4)) : f < a * 0.6 ? -0.03 - H : f < a ? -0.03 - H + (H - 0.12) * suave((f - a * 0.6) / (a * 0.4)) : -0.15 - Math.min(0.2, (f - a) * 0.03); };
export const perfilTalud = (q, x) => { const H = q.alto ?? 5, p = q.pend ?? 0.62, f = x - (q.fuera ?? 1), L = H / p; return f <= 0 ? -0.04 * suave(x) : f < L ? -0.04 - (f < 0.6 ? p * f * f / 1.2 : p * (f - 0.3)) : -0.04 - H + p * 0.3 - 0.02 * Math.min(8, f - L); };
const ondaU = (q, u) => { const T = q.trans ?? (q.tipo === 'talud' ? 26 : 8); return suave((u - q.u0) / T) * suave((q.u1 - u) / T); };      // entra y sale poco a poco
/** Altura del suelo a d metros del asfalto, en la estación u, con la cuneta o el talud q (lo usa suelo_tramo.js para dibujarlo). fuera: hasta dónde llega el hueco. */
export function alturaBorde(q, u, d, fuera = 60) {
  const n = Math.max(-0.24, perfil(d)); let e = q.tipo === 'cuneta' ? perfilCuneta(q, d) : perfilTalud(q, d); if (q.tipo === 'talud') e += (-0.24 - e) * suave((d - (fuera - 30)) / 28); const k = ondaU(q, u); return n + (e - n) * k;
}
/** suelo(x, y) → { z, blando }: altura del suelo respecto a la calzada en ese punto (con lo de via.bordes). */
export function creaSuelo(g, lista, contencion = []) {
  if (g.tipo !== 'tramo') return () => ({ z: 0, blando: false });
  const Lo = (lista || []).filter(q => q.tipo === 'losa'), Bo = (lista || []).filter(q => q.tipo === 'bordillo'), Z = (lista || []).filter(q => q.tipo === 'zanja'), F = (lista || []).filter(q => q.tipo === 'cuneta' || q.tipo === 'talud'), base = contencion.filter(B => B.S.base);
  let ku = null;
  return (x, y, memo) => {
    const [u, , der] = g.ulDe(x, y), s = der < 0 ? -1 : 1, d = Math.abs(der) - g.pavDer(u, s); let z = 0, blando = false;
    if (d > 0 && !g.urb && !(g.hondo && u < g.hondo.u1 && u > g.hondo.u0)) { const q = F.find(q => (q.lado ?? 1) === s && u >= q.u0 && u <= q.u1); z = q ? alturaBorde(q, u, d, g.hueco ? g.hueco.fuera : 60) : perfil(d); blando = d > 0.5; if (q) blando = d > 0.35; }
    if (g.auto && Math.abs(der) < g.lat0 - g.arcenIzq) { z = -0.04; blando = g.lat0 - g.arcenIzq > 0.5; }
    for (const q of Lo) if (u > q.u0 && u < q.u1 && der > q.der0 && der < q.der1) { z = 0.03; blando = false; }
    for (const q of Z) if (u > q.u0 && u < q.u1 && der > q.der0 && der < q.der1) { z = -Math.min(0.3, q.hondo ?? 0.9); blando = true; }
    for (const q of Bo) if (dentro(q.pts, u, der)) { z = q.alto ?? 0.15; }
    for (const B of base) { const h = enValla(B, x, y, memo && memo[B.i]); if (memo) memo[B.i] = h.k; if (h.s > 0 && h.s < B.len && h.q < B.S.base && h.q > -0.6) z = Math.max(z, 0.06 + Math.min(0.3, (B.S.base - h.q) * 1.35)); }      // la base inclinada del hormigón, por la que trepa la rueda
    return { z, blando, u, der };
  };
}

// ---------- el coche, a mano ----------
const PLANO = (T, W = T.W) => { const a = T.L / 2, b = W / 2; return [[a - 0.3, b, 1], [a - 0.3, -b, 1], [a - 0.05, b - 0.35, 1], [a - 0.05, 0.35 - b, 1], [a, 0, 1], [a * 0.35, b, 0.6], [a * 0.35, -b, 0.6], [-a * 0.4, b, 0.6], [-a * 0.4, -b, 0.6], [-a + 0.25, b, 1], [-a + 0.25, -b, 1], [-a, b - 0.3, 1], [-a, 0.3 - b, 1]]; };
export const varianteDe = (sim, esc) => (esc.variantes || []).find(v => v.actores && v.actores.length && v.actores.every(d => sim.actores.some(a => a.d === d))) || {};
export const hayAMano = sim => sim.actores.some(a => a.d.aMano);

export function trasBarrera(sim, esc) {
  const g = sim.g, V = varianteDe(sim, esc), lista = V.contencion || esc.contencion || [], C = creaContencion(g, lista), bordesV = g.bordes || [], suelo = creaSuelo(g, bordesV, C.filter(B => !B.S.cajon)), mu = g.mu || 0.75, eventos = [], golpes = [], R = [], desde = V.golpeDesde ?? esc.golpeDesde ?? 14;
  const tramo = g.tipo === 'tramo', tFinMotor = (sim.nT - 2) * 0.05;
  const cuerpos = sim.actores.filter(a => a.d.aMano).map(a => {
    const q = a.d.aMano, w = q.cuando || { t: 0 }; let t0 = w.t ?? 0; if (w.u != null) { const dir = a.d.sentido === -1 ? -1 : 1; let k = 0; while (k < sim.nT - 2 && (a.U[k] - w.u) * dir < 0) k++; t0 = k * 0.05; }
    const e = estado(sim, a, t0), T = a.T, P = q.pos; let x = e.x, y = e.y, h = e.h, v = Math.abs(e.v);
    if (P) { if (P.x != null) { x = P.x; y = P.y; h = P.h ?? h; } else { const p = g.xy(P.u, -P.der), s = a.d.sentido === -1 ? Math.PI : 0; x = p[0]; y = p[1]; h = p[2] + s - (P.ang || 0) * Math.PI / 180; } v = (P.v ?? v * 3.6) / 3.6; }
    return { a, id: a.d.id, T, t0, x, y, h, vx: Math.cos(h) * v, vy: Math.sin(h) * v, w: 0, m: MASAS[a.d.tipo] || 1400, k2: (T.L ** 2 + T.W ** 2) / 12 * 1.05, La: T.L * 0.3, vel: v, giro: 0, meta: 0, freno: 0, pasos: q.pasos || [], ip: 0, tp: t0, ctrl: { suelta: true }, inter: null, mem: C.map(() => ({ h: {}, c: {} })), memS: [], pts: PLANO(T),
      ev: {}, z: 0, vz: 0, al: 0, wal: 0, ca: 0, wca: 0, rod: 0, T_: [], tFin: t0, golpe: null, marcas: [], sec: null, rota: null, ult: -9, pico: {}, picos: [], otras: [], dvS: [0, 0], chis: [], fuerza: 0 };
  });
  const evento = (c, t, tipo, x = {}) => { if (c.ev[tipo] == null) { c.ev[tipo] = t; eventos.push({ t, tipo, id: c.id, ...x }); } };
  const cumple = (c, w, t) => { if (!w) return true; if (w.t != null && t < w.t) return false; if (w.mas != null && t < c.tp + w.mas) return false; if (w.u != null && tramo) { const d = c.a.d.sentido === -1 ? -1 : 1; if ((c.u - w.u) * d < 0) return false; } for (const k of ['toca', 'suelta', 'revienta', 'para', 'rebasa', 'pliega', 'cae']) if (w[k] != null && !(t >= (c.ev[k] ?? 1e9) + w[k])) return false; if (w.v != null && hyp(c.vx, c.vy) * 3.6 > w.v) return false; return true; };
  // hacia dónde pone las ruedas para seguir su línea
  const apunta = c => {
    const q = c.ctrl.va, v = hyp(c.vx, c.vy), Ld = Math.max(5, v * (q.mira ?? 1.1)); let px, py;
    if (q.camino) { let m = 0, d = 1e9; q.camino.forEach((p, i) => { const k = hyp(p[0] - c.x, p[1] - c.y); if (k < d) { d = k; m = i; } }); let L = 0; while (m < q.camino.length - 1 && L < Ld) { L += hyp(q.camino[m + 1][0] - q.camino[m][0], q.camino[m + 1][1] - q.camino[m][1]); m++; } [px, py] = q.camino[m]; }
    else { const s = c.a.d.sentido === -1 ? -1 : 1, p = g.xy(c.u + s * Ld, -q.der); px = p[0]; py = p[1]; }
    const al = wrap(Math.atan2(py - c.y, px - c.x) - c.h), d = hyp(px - c.x, py - c.y); return lim(Math.atan(2 * 2 * c.La * Math.sin(al) / Math.max(3, d)), -0.5, 0.5) ;
  };
  const Lpiso = c => { const co = Math.cos(c.h), s = Math.sin(c.h), a = c.La, b = c.T.W * 0.43; return [[a, b], [a, -b], [-a, b], [-a, -b]].map(([u, l], i) => { const q = suelo(c.x + co * u - s * l, c.y + s * u + co * l, c.memS[i] ||= []); return q; }); };

  const tMax = Math.min(60, Math.max(...cuerpos.map(c => c.t0)) + 45);
  const T0 = Math.min(...cuerpos.map(c => c.t0));
  for (let n = 0; T0 + n * DT2 <= tMax; n++) {
    const t = T0 + n * DT2; let mueve = false;
    for (const c of cuerpos) {
      if (t < c.t0 - 1e-9) { mueve = true; continue; }
      const v = hyp(c.vx, c.vy);
      if (n % 5 === 0) {
        if (tramo) { const q = g.ulDe(c.x, c.y); c.u = q[0]; c.der = q[2]; }
        c.piso = Lpiso(c); c.zR = c.piso.map((q, i) => q.z - (c.rota === i ? 0.055 : 0));
      }
      if (!c.sec) {
        // --- lo que hace quien conduce ---
        while (c.ip < c.pasos.length && cumple(c, c.pasos[c.ip].cuando, t)) { const p = c.pasos[c.ip++]; c.tp = t; if (p.va) c.ctrl = { va: p.va }; else if (p.gira != null) c.ctrl = { gira: p.gira }; else if (p.suelta) c.ctrl = { suelta: true }; if (p.rapido != null) c.rapido = p.rapido; if (p.freno != null) { c.freno = p.freno; if (p.freno > 0) c.vel = null; } if (p.vel != null) { c.vel = p.vel / 3.6; c.freno = 0; } if (p.luces !== undefined) c.inter = p.luces; if (p.suceso) evento(c, t, p.suceso); }
        if (n % 5 === 0) c.meta = c.ctrl.va ? apunta(c) : c.ctrl.gira != null ? c.ctrl.gira * Math.PI / 180 : 0;
        const rap = (c.rapido ? 1.3 : 0.5) * DT2; c.giro += lim(c.meta + (c.rota != null ? c.tira : 0) - c.giro, -rap, rap);
        // --- las cuatro ruedas ---
        const co = Math.cos(c.h), s = Math.sin(c.h), fl = [c.piso[0].blando, c.piso[1].blando, c.piso[2].blando, c.piso[3].blando], b = c.T.W * 0.43; let fx = 0, fy = 0, mz = 0, pat = 0;
        const vl0 = c.vx * co + c.vy * s, gas = c.vel != null && c.vel > 0.1 ? lim((c.vel - vl0) * 1.6, -1.2, 2.6) : 0, z = c.zR;
        for (let i = 0; i < 4; i++) {
          const rx = i < 2 ? c.La : -c.La, ry = i % 2 ? -b : b, vx = c.vx * co + c.vy * s - c.w * ry, vy = -c.vx * s + c.vy * co + c.w * rx, dl = i < 2 ? c.giro : 0, cd = Math.cos(dl), sd = Math.sin(dl), vl = vx * cd + vy * sd, vt = -vx * sd + vy * cd;
          const mr = mu * (fl[i] ? 0.72 : 1) * (c.rota === i ? 0.8 : 1), al = Math.atan(vt / Math.max(Math.abs(vl), 0.4)), N = G / 4; let ft = -mr * N * Math.sin(1.45 * Math.atan(8.5 * al)), fb = c.freno; if (c.rota === i) fb = Math.max(fb, 0.45); if (fl[i]) fb = Math.max(fb, 0.12);
          const k = Math.min(1, v / 0.6); let flg = -Math.sign(vl) * fb * mr * N * Math.min(1, Math.abs(vl) / 0.3); if (i < 2) flg += gas / 2; ft *= Math.sqrt(Math.max(0.12, 1 - Math.min(1, fb) ** 2 * 0.85)) * k; if (fb >= 0.95) { const q = Math.min(1, 1); ft *= q; }
          const X = flg * cd - ft * sd, Y = flg * sd + ft * cd; fx += X; fy += Y; mz += rx * Y - ry * X; if (Math.abs(al) > 0.16 && v > 3) pat |= 1 << i;
        }
        // el suelo inclinado tira cuesta abajo
        const pl = lim(-(z[0] + z[1] - z[2] - z[3]) / (4 * c.La), -0.7, 0.7), pt = lim(-(z[0] + z[2] - z[1] - z[3]) / (4 * b), -0.7, 0.7); if (v > 0.3 || Math.abs(pl) + Math.abs(pt) > 0.5) { fx += G * pl * 0.9; fy += G * pt * 0.9; }
        let ax = fx * co - fy * s, ay = fx * s + fy * co, aw = mz / c.k2; if (c.vel == null && !c.freno) { ax -= 0.35 * c.vx / Math.max(1, v); ay -= 0.35 * c.vy / Math.max(1, v); }
        // --- la valla ---
        let F = 0, dentroV = null; const P = c.pts.map((p, i) => ({ id: i, x: c.x + co * p[0] - s * p[1], y: c.y + s * p[0] + co * p[1], vx: c.vx - c.w * (s * p[0] + co * p[1]), vy: c.vy + c.w * (co * p[0] - s * p[1]) }));
        for (const B of C) {
          if (B.S.cajon) { atenua(B, c, P, t, (px, py, X, Y) => { ax += X / c.m; ay += Y / c.m; aw += ((px - c.x) * Y - (py - c.y) * X) / c.m / c.k2 * 0.25; F += hyp(X, Y); dentroV = B; }); continue; }
          if (B.extremos && punta(B, c, P, t, (px, py, X, Y) => { ax += X / c.m; ay += Y / c.m; aw += ((px - c.x) * Y - (py - c.y) * X) / c.m / c.k2 * 0.2; F += hyp(X, Y); dentroV = B; })) continue;
          const mem = c.mem[B.i], antes = mem.pasa, E = empuja(B, P, mem, t);
          if (mem.pasa && !antes) { evento(c, t, 'rebasa'); c.salto = t; }
          if (mem.pasa && mem.h[4]) { const h = enValla(B, c.x, c.y, mem.h[4].k); if (h.q > -1.6 && v > 0.5) { ax -= 3.2 * c.vx / v; ay -= 3.2 * c.vy / v; } }      // arrastra la chapa por debajo
          for (const q of E) {
            if (q.f > 400 && c.ev.toca != null && t > c.ult + 0.5) { c.picos.push(c.pico); c.pico = {}; c.ult = t; c.otras.push({ t, B, dvS: [0, 0], v: v * 3.6 }); }      // vuelve a dar, más tarde: otro golpe
            { const o = c.otras.at(-1); if (o && t < o.t + 0.7) { o.dvS[0] += q.h.nx * q.f / c.m * DT2; o.dvS[1] += q.h.ny * q.f / c.m * DT2; } }
            ax += q.fx / c.m; ay += q.fy / c.m; aw += ((q.p.x - c.x) * q.fy - (q.p.y - c.y) * q.fx) / c.m / c.k2; F += q.f; dentroV = B; if (c.ev.suelta == null && t < (c.ev.toca ?? t) + 0.7) { c.dvS[0] += q.h.nx * q.f / c.m * DT2; c.dvS[1] += q.h.ny * q.f / c.m * DT2; }
            const k = c.pico[q.p.id] ||= { f: 0, t0: t, t1: t, pen: 0, B }; if (q.f > k.f * 1.02) { k.f = q.f; k.t1 = t; k.nx = q.h.nx; k.ny = q.h.ny; k.h = c.h; } if (B.S.rigido) k.pen = Math.max(k.pen, q.pen);
            if (n % 5 === 0 && Math.abs(q.vt) > 5 && q.f > 1500) c.chis.push({ t, x: q.p.x + q.h.nx * 0.03, y: q.p.y + q.h.ny * 0.03, vx: c.vx, vy: c.vy, nx: q.h.nx, ny: q.h.ny, f: q.f, tipo: B.tipo });
          }
        }
        if (F > 400) {
          if (c.ev.toca == null) { evento(c, t, 'toca', { con: dentroV.id }); c.v0 = v * 3.6; c.valla = dentroV; c.a0 = [c.vx, c.vy]; c.tToca = t; c.hToca = c.h; const q = !dentroV.S.cajon && enValla(dentroV, c.x, c.y), an = q ? Math.asin(lim(-(c.vx * q.nx + c.vy * q.ny) / Math.max(0.1, v), -1, 1)) : Math.PI / 2; c.angulo = an * 180 / Math.PI; }
          c.ult = t;
        } else if (c.ev.toca != null && c.ev.suelta == null && t > c.ult + 0.25) evento(c, t, 'suelta');
        c.F = F;
        // --- bordillos y escalones: una rueda que sube de golpe ---
        if (n % 5 === 0) { if (c.zA) for (let i = 0; i < 4; i++) { const sube = z[i] - c.zA[i]; if (sube < -0.12 && bordesV.some(o => o.tipo === 'zanja' && c.u > o.u0 - 3 && c.u < o.u1 + 3) && c.ev.cae == null) { evento(c, t, 'cae'); c.golpeBordillo = 'zanja'; c.w += (i % 2 ? -0.25 : 0.25); c.vx *= 0.7; c.vy *= 0.7; } if (sube > 0.07 && v > 1.5 && !c.piso[i].base) { const rx = i < 2 ? c.La : -c.La, ry = i % 2 ? -b : b, k = lim(sube / 0.15, 0.4, 2), q = Math.min(0.3 * v, 0.55 * k); c.vx -= c.vx / v * q; c.vy -= c.vy / v * q; c.w -= Math.sign(ry) * 0.05 * k * Math.min(1, v / 8) * -1; if (v * 3.6 > 32 && c.rota == null && i < 2 && bordesV.some(o => o.tipo === 'bordillo' || o.tipo === 'zanja')) { c.rota = i; c.tira = (i % 2 ? -1 : 1) * 0.1; evento(c, t, 'revienta'); c.golpeBordillo ||= 'bordillo'; } } } c.zA = z.slice(); }
        c.vx += ax * DT2; c.vy += ay * DT2; c.w += aw * DT2; c.w *= 1 - 0.25 * DT2;
        if (hyp(c.vx, c.vy) < 0.22 && (c.freno > 0 || c.vel === 0 || c.vel == null) && F < 6000 && Math.abs(pt) + Math.abs(pl) < 0.75) { c.vx = c.vy = 0; c.w = 0; if (c.ev.para == null && t > c.t0 + 0.2) evento(c, t, 'para'); }
        c.x += c.vx * DT2; c.y += c.vy * DT2; c.h += c.w * DT2; c.rod += (c.vx * co + c.vy * s) * DT2 * (c.freno >= 1 ? 0 : 1);
        // --- la carrocería sobre sus muelles ---
        const alF = (fx * -s + fy * co) ; void alF; const zt = (z[0] + z[1] + z[2] + z[3]) / 4, rt = Math.atan((z[0] + z[2] - z[1] - z[3]) / (4 * b)) + lim(-(-ax * s + ay * co) * -0.0062, -0.09, 0.09), ct = Math.atan((z[0] + z[1] - z[2] - z[3]) / (4 * c.La)) + lim((ax * co + ay * s) * 0.0052, -0.07, 0.05);
        const aire = c.salto != null ? 0.32 * Math.sin(Math.PI * lim((t - c.salto) / 0.75, 0, 1)) : 0, W2 = 130, Z2 = 9;
        c.vz += ((zt + aire - c.z) * W2 - c.vz * Z2 * 1.3) * DT2; c.z += c.vz * DT2; c.wal += ((rt - c.al) * W2 - c.wal * Z2) * DT2; c.al += c.wal * DT2; c.wca += ((ct - c.ca) * W2 - c.wca * Z2) * DT2; c.ca += c.wca * DT2;
        if (Math.max(...z) > 0.1 && C.some(B => B.S.base) && c.F > 0 && bordesV.length === 0) evento(c, t, 'trepa');
        c.pat = pat | (c.freno >= 0.85 && v > 1.5 ? 15 : 0);
        // --- ¿vuelca? las dos ruedas de un lado clavadas en tierra y el coche cruzado: la sección de tras_golpe.js lo decide ---
        const lat = -c.vx * s + c.vy * co;
        if (n % 5 === 0 && c.sinVuelco == null && Math.abs(lat) > 2.2 && !c.a.d.aMano.noVuelca) {
          const sd = lat > 0 ? 0 : 1; if (c.piso[sd].blando && c.piso[sd + 2].blando && Math.min(z[sd], z[sd + 2]) < -0.18) vuelca(c, t, lat, co, s);
        }
      } else {
        const j = Math.min(c.sec.L.length - 1, Math.round((t - c.sec.t0) / 0.01)), p = c.sec.L[j], S = c.sec; if (n % 5 === 0) { S.vd = Math.abs(S.vd) < 0.5 * G * GUARDA ? 0 : S.vd - Math.sign(S.vd) * 0.5 * G * GUARDA; S.g += S.vd * GUARDA; S.w *= 0.97; c.h += S.w * GUARDA; const X = S.x + S.rx * p.q + S.c * S.g, Y = S.y + S.ry * p.q + S.s * S.g; c.vx = (X - c.x) / GUARDA; c.vy = (Y - c.y) / GUARDA; c.x = X; c.y = Y; c.th = p.th * S.sg; c.zg = p.z; if (j >= c.sec.L.length - 1 && S.vd === 0) { c.vx = c.vy = 0; if (c.ev.para == null) evento(c, t, 'para'); } if (Math.abs(p.th) > 0.45) evento(c, t, 'vuelca'); }
      }
      if (n % 5 === 0) { const L = c.T_; L.push(c.x, c.y, c.h, c.sec ? hyp(c.vx, c.vy) : (c.vx * Math.cos(c.h) + c.vy * Math.sin(c.h)), c.rod, c.sec ? c.th : c.al, c.ca, c.sec ? c.zg : c.z, c.giro, c.freno, c.sec ? 1 : 0, c.pat || 0, c.F || 0, hyp(c.vx, c.vy), c.inter == null ? 0 : c.inter === 'izq' ? 1 : c.inter === 'der' ? 2 : 3); }
      if (v > 0.05 || (!c.sec && (Math.abs(c.w) > 0.02 || Math.abs(c.wal) > 0.01)) || c.ev.para == null || (!c.sec && c.ip < c.pasos.length)) { mueve = true; c.tFin = t; }
      if (tramo && Math.abs(c.u) > g.L - 30 || (v > 0.05 && c.a.d.aMano.hasta && t > c.a.d.aMano.hasta)) { c.vx = c.vy = 0; c.ev.para ??= t; c.pasos = []; }
    }
    // dos coches llevados a mano que se dan
    if (cuerpos.length > 1 && n % 5 === 0) chocan(cuerpos, t);
    if (n % Math.round(FOTO / DT2) === 0) for (const B of C) foto(B, t);
    if (!mueve) break;
  }
  for (const B of C) foto(B, tMax);
  function vuelca(c, t, lat, co, s) {
    const sg = lat > 0 ? -1 : 1, rx = lat > 0 ? -s : s, ry = lat > 0 ? co : -co, x0 = c.x, y0 = c.y, vd = c.vx * co + c.vy * s, m = [];      // (rx, ry): hacia donde va de lado
    const sec = seccion(c.a.d.tipo, Math.abs(lat), q => { const p = suelo(x0 + rx * q, y0 + ry * q, m); return { z: p.z, mu: p.blando ? 2 : mu, blando: p.blando }; }, 12);
    if (!sec.vuelca) { c.sinVuelco = true; return; }
    const z0 = sec.L[0].z; void z0; c.sec = { ...sec, t0: t, sg, rx, ry, x: x0, y: y0, c: co, s, vd, g: 0, w: c.w, vLado: Math.abs(lat) * 3.6 }; c.th = c.al; c.zg = sec.L[0].z;
  }
  // los cajones del atenuador: se pliegan con una fuerza casi constante, a lo largo
  function atenua(B, c, P, t, pon) {
    const co = Math.cos(B.h), s = Math.sin(B.h), v = hyp(c.vx, c.vy); if (v < 0.01 && B.cede > 0) return; let max = -1e9, m = null;
    for (const p of P) { const dx = p.x - B.x, dy = p.y - B.y, a = dx * co + dy * s, l = -dx * s + dy * co; if (Math.abs(l) < B.ancho / 2 + 0.12 && a > max && a < B.largo + 1) { max = a; m = { p, l }; } }
    if (!m || max <= 0) return; const tope = B.largo * 0.86, va = c.vx * co + c.vy * s; if (max > B.cede) { B.cede = Math.min(tope, max); B.tToca ??= t; if (B.cede > 0.35) evento(c, t, 'pliega'); c.empotra = B; }
    if (va <= 0 || max < B.cede - 0.1) return; const f = max > tope ? 900 : B.S.F * (B.fuerza ?? 1) * (0.55 + 0.45 * Math.min(1, B.cede / 1.2)) * (c.m / 1400) ** 0.35, F = f * 1000 * Math.min(1, va / 0.5);
    pon(m.p.x, m.p.y, -co * F, -s * F); const k = c.pico[4] ||= { f: 0, t0: t, t1: t, pen: 0, B, nx: -co, ny: -s, h: c.h }; if (F > k.f) { k.f = F; k.t1 = t; } c.dvS[0] -= co * F / c.m * DT2; c.dvS[1] -= s * F / c.m * DT2;
    if (((t / GUARDA) | 0) % 2 === 0 && v > 6) c.chis.push({ t, x: m.p.x, y: m.p.y, vx: c.vx * 0.5, vy: c.vy * 0.5, nx: -co, ny: -s, f: F, tipo: 'atenuador' });
  }
  // la punta de una valla: quien llega de frente al extremo. 'corte': no cede apenas; 'absorbe': el cabezal corre por la chapa y se la va comiendo
  function punta(B, c, P, t, pon) {
    if (B.S.rigido || c.mem[B.i].pasa) return false; const e = B.extremos[0]; if (e !== 'corte' && e !== 'absorbe') return false;
    const h = B.H[0], co = Math.cos(h), s = Math.sin(h), x0 = B.X[0], y0 = B.Y[0]; let max = -1e9, m = null;
    for (const p of P) { const dx = p.x - x0, dy = p.y - y0, a = dx * co + dy * s, l = -dx * s + dy * co; if (Math.abs(l) < TERMINAL && p.id <= 4 && a > max && a < 14) { max = a; m = { p, l }; } }
    if (c.punta !== B) { if (!m || max <= 0 || max > 1.2) return false; c.punta = B; } if (!m) return true;
    const va = c.vx * co + c.vy * s, tope = e === 'absorbe' ? 9 : 1.1; if (max > B.come) { B.come = Math.min(tope, max); B.sucia = true; }
    if (va <= 0 || max < B.come - 0.1) return true; const F = (e === 'absorbe' ? 78 : 190 + 260 * Math.min(1, B.come)) * 1000 * Math.min(1, va / 0.5) * (max > tope ? 4 : 1);
    if (e === 'corte' && B.come > 0.25) hunde(B, Math.max(1, B.come + 1), Math.min(0.5, B.come * 0.5), t);
    pon(m.p.x, m.p.y, -co * F, -s * F); const k = c.pico[4] ||= { f: 0, t0: t, t1: t, pen: 0, B, poste: true, nx: -co, ny: -s, h: c.h }; if (F > k.f) { k.f = F; k.t1 = t; } if (e === 'corte') { k.pen = Math.max(k.pen, Math.min(0.85, max)); k.t1 = t; } c.dvS[0] -= co * F / c.m * DT2; c.dvS[1] -= s * F / c.m * DT2;
    if (((t / GUARDA) | 0) % 2 === 0 && va > 5) c.chis.push({ t, x: m.p.x, y: m.p.y, vx: c.vx * 0.4, vy: c.vy * 0.4, nx: -co, ny: -s, f: F, tipo: B.tipo });
    return true;
  }
  // --- las mellas del coche: por dónde ha dado y con cuánta fuerza ---
  for (const c of cuerpos) {
    c.mellas = []; for (const K of [...c.picos, c.pico]) { const W = c.T.W / 2, L = c.T.L / 2, mete = (x, y, nx, ny, ancho, hondo, t0, t1, mas = {}) => { if (hondo >= 0.03) c.mellas.push({ px: x, pz: -y, nx, nz: -ny, tx: 0, tz: 0, ancho, hondo, t0, t1: Math.max(t1, t0 + 0.05), poste: false, ...mas }); };
    const cede = k => (k ? (k.B.S.rigido ? Math.min(0.55, k.pen) : k.pen > 0 ? k.pen : Math.min(0.3, k.f / 1000 / 430) * lim(hyp(...c.dvS) * 3.6 / 42, 0.35, 1)) : 0);
    for (const [e, sd] of [[[0, 2], 1], [[1, 3], -1]]) {      // las dos esquinas del morro
      const k = e.map(i => K[i]).filter(Boolean).sort((a, b) => b.f - a.f)[0]; if (!k) continue; const d = Math.cos(k.h) * k.nx + Math.sin(k.h) * k.ny, frontal = d < -0.62, h = Math.max(...e.map(i => cede(K[i])));
      if (frontal) mete(L, sd * (W - 0.45), -1, 0, 1.1, Math.min(0.6, h * (k.B.S.rigido ? 1.8 : 1.1)), k.t0, k.t1); else { mete(L - 0.55, sd * W, 0, -sd, 1.0, h * 0.95, k.t0, k.t1, { tx: -0.25 }); mete(L, sd * (W - 0.2), -1, 0, 0.5, h * 0.7, k.t0, k.t1); }
    }
    if (K[4] && (K[4].B.S.cajon || K[4].poste || K[4].B.S.rigido)) mete(L, 0, -1, 0, K[4].poste ? 0.6 : 1.5, K[4].B.S.cajon ? 0.16 : cede(K[4]), K[4].t0, K[4].t1, { poste: !!K[4].poste });
    for (const [i, sd] of [[5, 1], [6, -1], [7, 1], [8, -1]]) if (K[i]) mete(i < 7 ? 0.7 : -0.9, sd * W, 0, -sd, 1.3, Math.min(0.09, cede(K[i]) * 0.5), K[i].t0, K[i].t1);
    for (const [i, sd] of [[9, 1], [10, -1]]) if (K[i]) mete(-L + 0.45, sd * W, 0, -sd, 0.9, Math.min(0.3, cede(K[i]) * 0.8), K[i].t0, K[i].t1);
    for (const [e, sd] of [[11, 1], [12, -1]]) if (K[e] && Math.cos(K[e].h) * K[e].nx + Math.sin(K[e].h) * K[e].ny > 0.62) mete(-L, sd * (W - 0.45), 1, 0, 1.1, Math.min(0.5, cede(K[e])), K[e].t0, K[e].t1); }
    if (c.sec) { const S = c.sec, d = { ancho: 0.9, techo: 0.62 }; for (const q of S.toques.filter((q, j, l) => l.findIndex(r => r.que === q.que && r.lado === q.lado) === j)) c.mellas.push({ px: q.que === 'techo' ? 0.1 : 0, pz: q.lado * S.sg * (q.que === 'techo' ? d.techo : d.ancho), nx: 0, nz: -q.lado * S.sg, tx: 0, tz: 0, ancho: 2.2, hondo: q.que === 'techo' ? 0.13 : 0.08, t0: S.t0 + q.t, t1: S.t0 + q.t + 0.12, techo: q.que === 'techo' }); }
    c.mellas.sort((a, b) => a.t0 - b.t0);
    // --- el golpe, si lo es: cuánto ha cambiado su velocidad contra la valla en el primer medio segundo ---
    if (c.ev.toca != null) { const B = c.valla, i = k => Math.round((k - c.t0) / GUARDA) * 15, T = c.T_, a = i(c.ev.toca), b = Math.min(T.length - 15, i(c.ev.toca + 0.7)); void a; void b; c.dv = hyp(...c.dvS) * 3.6; const seco = B.S.cajon || c.punta || c.dv >= desde, o = !seco && c.otras.find(o => hyp(...o.dvS) * 3.6 >= desde); if (o) { c.dv2 = hyp(...o.dvS) * 3.6; c.tSeco = o.t; const h = enValla(o.B, c.x, c.y), x = o.B.X[h.k], y = o.B.Y[h.k]; eventos.push({ t: o.t, tipo: 'choque', id: c.id, con: o.B.id, fijo: o.B.tipo, v: o.v / 3.6, x, y, contra: { h: h.h, dv: c.dv2, nombre: o.B.S.nombre, cede: !o.B.S.rigido } }); golpes.push({ t0: o.t, t1: o.t + 0.15, a: c.id, b: o.B.id, x, y, vr: o.v, dv: [c.dv2, 0], ux: c.a0[0], uy: c.a0[1] }); } if (seco) { c.tSeco = c.ev.toca; const q = B.S.cajon ? [B.x, B.y, B.h] : (h => [B.X[h.k], B.Y[h.k], h.h])(enValla(B, c.x, c.y)); eventos.push({ t: c.ev.toca, tipo: 'choque', id: c.id, con: B.id, fijo: B.tipo, v: c.v0 / 3.6, x: q[0], y: q[1], contra: { h: B.S.cajon ? B.h + Math.PI / 2 : c.punta ? B.H[0] + Math.PI / 2 : q[2], dv: c.dv, nombre: B.S.nombre, cede: !B.S.rigido } }); golpes.push({ t0: c.ev.toca, t1: c.ev.toca + 0.15, a: c.id, b: B.id, x: q[0], y: q[1], vr: c.v0, dv: [c.dv, 0], ux: c.a0[0], uy: c.a0[1] }); } }
    if (c.golpeBordillo) { const t = Math.min(c.ev.revienta ?? 1e9, c.ev.cae ?? 1e9), d = c.a.d.id, k = c.golpeBordillo; golpes.push({ t0: t, t1: t + 0.1, a: d, b: k, x: c.x, y: c.y, vr: 0, dv: [0, 0], ux: 1, uy: 0 }); eventos.push({ t, tipo: 'choque', id: d, con: k, fijo: k, x: c.x, y: c.y }); }
    if (c.sec) { const q = c.sec.toques[0]; if (q && !eventos.some(e => e.tipo === 'choque' && e.id === c.id)) eventos.push({ t: c.sec.t0 + q.t, tipo: 'choque', id: c.id, con: 'terreno', fijo: 'terreno', x: c.x, y: c.y }); }
  }
  const porId = Object.fromEntries(cuerpos.map(c => [c.id, c])), LUZ = [null, 'izq', 'der', 'emerg'];
  const en = (c, t) => { const L = c.T_, N = L.length / 15 - 1, f = lim((t - c.t0) / GUARDA, 0, N), i = Math.max(0, Math.min(N - 1, Math.floor(f))), k = f - i; return j => { const a = L[i * 15 + j], b = L[i * 15 + 15 + j]; return j < 10 && b !== undefined ? a + (b - a) * k : a; }; };
  const fin = Math.max(...cuerpos.map(c => c.tFin)), ids = new Set(cuerpos.map(c => c.id));
  sim.eventos = [...sim.eventos.filter(e => !ids.has(e.id) || e.t < porId[e.id].t0 - 1e-9), ...eventos].sort((a, b) => a.t - b.t);
  const cola = V.cola ?? 3.5; sim.dur = V.hastaT ?? Math.min(fin + cola, Math.max(tFinMotor, fin + 1));
  for (const c of cuerpos) c.a.choque = -1;
  const primero = cuerpos.find(c => c.sec), T = sim.tras = {
    t0: T0, fin, tipo: 'valla', aMano: true, golpes, pre: {}, contencion: { lista: C, bordes: bordesV, suelo }, cuerpos: porId, v0: primero ? primero.sec.vLado : 0, vLado: primero ? primero.sec.vLado : 0, vNecesaria: primero ? vVuelco(primero.a.d.tipo) * 3.6 : 0, metros: { coche: 0, rodando: 0 }, vueltas: primero ? Math.abs(primero.sec.L.at(-1).th) / (2 * Math.PI) : 0,
    mellas: id => (porId[id] ? porId[id].mellas : []), caeEn: id => (porId[id] && porId[id].sec ? porId[id].ev.vuelca ?? null : null), seAparta: () => false,
    en: (id, t) => { const c = porId[id]; return c && t >= c.t0 ? en(c, t) : null; },
    estado: (a, t) => {
      const c = porId[a.d.id]; if (!c || t < c.t0) return null; const q = en(c, t), e = estado(sim, a, Math.min(t, tFinMotor)), v = q(3), tG = c.ev.revienta ?? c.ev.cae ?? (c.tSeco ?? (c.sec ? c.sec.t0 : null)), dado = tG != null && t >= tG;
      return { ...e, x: q(0), y: q(1), h: q(2), v, a: 0, rod: q(4) + e.s * 0, volante: q(8), freno: q(9) > 0.05 || Math.abs(v) < 0.15, atras: false, chocado: false, inter: LUZ[q(14)] || (dado && c.a.d.sinEmerg !== true ? 'emerg' : null), rem: null };
    },
    postura: (id, t) => { const c = porId[id]; if (!c || t < c.t0) return null; const q = en(c, t); if (q(10)) { const hg = c.sec.S.hg, th = q(5); return { alabeo: th, cabeceo: 0, sube: q(7) - hg * Math.cos(th) + G / 2 / 130 * Math.max(0, Math.cos(th)), lado: -hg * Math.sin(th) }; } return { alabeo: q(5), cabeceo: q(6), sube: q(7) }; },
  };
  void T; void R; return sim;
}
// Dos coches que se dan: acaban moviéndose juntos por donde se tocan (sin rebote) y giran si no les da en el centro.
function chocan(L, t) {
  for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
    const p = L[i], q = L[j]; if (t < p.t0 || t < q.t0 || hyp(p.x - q.x, p.y - q.y) > (p.T.L + q.T.L) / 2) continue; const m = solapa(p, q); if (!m) continue;
    const cx = (p.x + q.x) / 2, cy = (p.y + q.y) / 2, vr = -((p.vx - q.vx) * m.nx + (p.vy - q.vy) * m.ny), I = 1 / p.m + 1 / q.m, a = m.m * 0.3; p.x += m.nx * a / p.m / I; p.y += m.ny * a / p.m / I; q.x -= m.nx * a / q.m / I; q.y -= m.ny * a / q.m / I; if (vr <= 0) continue;
    const J = vr / I; p.vx += m.nx * J / p.m; p.vy += m.ny * J / p.m; q.vx -= m.nx * J / q.m; q.vy -= m.ny * J / q.m; p.w += ((cx - p.x) * m.ny - (cy - p.y) * m.nx) * J / p.m / p.k2 * 0.5; q.w -= ((cx - q.x) * m.ny - (cy - q.y) * m.nx) * J / q.m / q.k2 * 0.5;
    if (vr > 1.2 && p.ev['da_' + q.id] == null) p.ev['da_' + q.id] = t;
  }
}
function solapa(P, Q) {
  const esq = c => { const u = Math.cos(c.h), v = Math.sin(c.h), a = c.T.L / 2, b = c.T.W / 2; return [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([i, j]) => [c.x + u * a * i - v * b * j, c.y + v * a * i + u * b * j]); }, A = esq(P), B = esq(Q); let m = 1e9, nx = 0, ny = 0;
  for (const h of [P.h, P.h + Math.PI / 2, Q.h, Q.h + Math.PI / 2]) { const x = Math.cos(h), y = Math.sin(h), p = A.map(q => q[0] * x + q[1] * y), r = B.map(q => q[0] * x + q[1] * y), d1 = Math.max(...r) - Math.min(...p), d2 = Math.max(...p) - Math.min(...r); if (d1 <= 0 || d2 <= 0) return null; if (d1 < m) { m = d1; nx = x; ny = y; } if (d2 < m) { m = d2; nx = -x; ny = -y; } }
  return { m, nx, ny };
}

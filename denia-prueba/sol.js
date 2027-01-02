// sol.js — dónde está el sol en Dénia (38,84 N · 0,106 E) a cualquier hora de cualquier día. Sin three: vale en el navegador, en node y en un trabajador.
//   solEn(dia 1…365, minutos de reloj, año = 2026) → { az, alt, altReal, orto, ocaso, mediodia, civilIni, civilFin, verano, decl, ecuacion }
//      az: rad, antihorario desde el ESTE (como el resto del programa)      alt: rad, la que se ve (con refracción)      altReal: sin refracción
//      orto, ocaso, mediodia, civilIni, civilFin: minutos de la hora oficial española (reloj)
//   diaDe(mes, día, año) → 1…366      fechaDe(dia, año) → { mes, dia, texto }      utcMas(dia, minutos, año) → 60 (invierno) o 120 (verano)      hhmm(min) → '18:05'
// Cuentas: ecuaciones solares de la NOAA (Global Monitoring Laboratory, hoja «NOAA Solar Calculations», según Meeus, «Astronomical Algorithms»), con su refracción. Orto y ocaso: centro del sol a −0,833°.
// Hora oficial: UTC+1; del último domingo de marzo al último de octubre, UTC+2 (cambios a la 1:00 UTC: Directiva 2000/84/CE y Real Decreto 236/2002).
// Comprobación: lugares/herramientas/sol_prueba.mjs. El horizonte es el del mar: el relieve lo cuenta deslumbra.js.
export const LAT = 38.84, LON = 0.106; const R = Math.PI / 180, sen = g => Math.sin(g * R), cos = g => Math.cos(g * R), mod = (a, n) => ((a % n) + n) % n;
const julio = (a, m, d) => { if (m <= 2) { a--; m += 12; } const A = Math.floor(a / 100); return Math.floor(365.25 * (a + 4716)) + Math.floor(30.6001 * (m + 1)) + d + 2 - A + Math.floor(A / 4) - 1524.5; };
const bis = a => (a % 4 === 0 && a % 100 !== 0) || a % 400 === 0, MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'], LAR = a => [31, bis(a) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
export const diaDe = (mes, d, a = 2026) => LAR(a).slice(0, mes - 1).reduce((s, x) => s + x, 0) + d;
export function fechaDe(n, a = 2026) { let m = 0, d = Math.max(1, Math.min(bis(a) ? 366 : 365, Math.round(n))); const L = LAR(a); while (d > L[m]) d -= L[m++]; return { mes: m + 1, dia: d, texto: `${d} de ${MES[m]}` }; }
const ultimoDomingo = (a, mes) => { const n = LAR(a)[mes - 1], w = mod(Math.floor(julio(a, mes, n) + 1.5), 7); return diaDe(mes, n - w, a); };      // w: 0 = domingo
export function utcMas(n, min, a = 2026) { const i = ultimoDomingo(a, 3), f = ultimoDomingo(a, 10); return n > i && n < f || n === i && min >= 120 || n === f && min < 180 ? 120 : 60; }      // el día del cambio de octubre, de 2 a 3 se cuenta como verano
export const hhmm = m => { m = mod(Math.round(m), 1440); return Math.floor(m / 60) + ':' + String(m % 60).padStart(2, '0'); };
function astro(jd) {
  const T = (jd - 2451545) / 36525, L0 = mod(280.46646 + T * (36000.76983 + T * 0.0003032), 360), M = 357.52911 + T * (35999.05029 - 0.0001537 * T), e = 0.016708634 - T * (0.000042037 + 0.0000001267 * T);
  const C = sen(M) * (1.914602 - T * (0.004817 + 0.000014 * T)) + sen(2 * M) * (0.019993 - 0.000101 * T) + sen(3 * M) * 0.000289, om = 125.04 - 1934.136 * T, lam = L0 + C - 0.00569 - 0.00478 * sen(om), eps = 23 + (26 + (21.448 - T * (46.815 + T * (0.00059 - T * 0.001813))) / 60) / 60 + 0.00256 * cos(om);
  const decl = Math.asin(sen(eps) * sen(lam)) / R, y = Math.tan(eps / 2 * R) ** 2, ec = 4 / R * (y * sen(2 * L0) - 2 * e * sen(M) + 4 * e * y * sen(M) * cos(2 * L0) - 0.5 * y * y * sen(4 * L0) - 1.25 * e * e * sen(2 * M)); return { decl, ec };
}
function refraccion(h) { if (h > 85) return 0; const t = Math.tan(h * R); return (h > 5 ? 58.1 / t - 0.07 / t ** 3 + 0.000086 / t ** 5 : h > -0.575 ? 1735 + h * (-518.2 + h * (103.4 + h * (-12.79 + h * 0.711))) : -20.774 / t) / 3600; }
const horario = (decl, alt) => { const c = (sen(alt) - sen(LAT) * sen(decl)) / (cos(LAT) * cos(decl)); return Math.acos(Math.max(-1, Math.min(1, c))) / R; };
const guarda = new Map();
function delDia(n, a) {      // lo que vale para todo el día; afinado con una segunda pasada a la hora del suceso
  const k = a * 1000 + n; let q = guarda.get(k); if (q) return q; const f = fechaDe(n, a), j0 = julio(a, f.mes, f.dia), sale = (alt, s) => { let t = 720; for (let i = 0; i < 3; i++) { const z = astro(j0 + t / 1440); t = 720 - 4 * LON - z.ec + s * 4 * (alt == null ? 0 : horario(z.decl, alt)); } return t; }, off = utcMas(n, 720, a);
  q = { j0, orto: sale(-0.833, -1) + off, ocaso: sale(-0.833, 1) + off, mediodia: sale(null, 0) + off, civilIni: sale(-6, -1) + off, civilFin: sale(-6, 1) + off }; if (guarda.size > 800) guarda.clear(); guarda.set(k, q); return q;
}
export function solEn(dia, minutos, a = 2026) {
  const n = Math.max(1, Math.min(bis(a) ? 366 : 365, Math.round(dia))), D = delDia(n, a), off = utcMas(n, minutos, a), ut = minutos - off, z = astro(D.j0 + ut / 1440), H = mod(ut + z.ec + 4 * LON, 1440) / 4 - 180;      // ángulo horario: negativo por la mañana
  const s = sen(LAT) * sen(z.decl) + cos(LAT) * cos(z.decl) * cos(H), h = Math.asin(Math.max(-1, Math.min(1, s))) / R, e = -cos(z.decl) * sen(H), nN = cos(LAT) * sen(z.decl) - sen(LAT) * cos(z.decl) * cos(H);      // hacia el este y hacia el norte
  return { az: Math.atan2(nN, e), alt: (h + refraccion(h)) * R, altReal: h * R, orto: D.orto, ocaso: D.ocaso, mediodia: D.mediodia, civilIni: D.civilIni, civilFin: D.civilFin, verano: off === 120, decl: z.decl * R, ecuacion: z.ec };
}

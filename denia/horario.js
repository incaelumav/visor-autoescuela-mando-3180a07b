// horario.js — la ciudad según la hora del reloj: comercios abiertos, terrazas llenas y gente en la calle.
// Horarios SIMULADOS (los habituales, no los de cada comercio). De cada local se sabe el oficio, no a qué hora abre.
//   ponHorario(minuto)            lo llama edificios.ponHora; sin llamarlo, todo abierto y lleno
//   HORA.m / HORA.ocupa / HORA.gente   minuto, terrazas (0-1) y gente en la calle (0-1)
//   claseDe(oficio, texto, extra) 0 siempre encendido, 1 tienda, 2 supermercado, 3 bar o restaurante
//   GLSL_HORARIO                  uniform uAb y las dos funciones que usan los cristales y los rótulos
const H = 60, tramo = (l, m) => { let i = 1; while (i < l.length - 1 && l[i][0] < m) i++; const a = l[i - 1], b = l[i], k = Math.max(0, Math.min(1, (m - a[0]) / (b[0] - a[0] || 1))); return a[1] + (b[1] - a[1]) * k; };
const TIENDA = [[0, 0], [9.2 * H, 0], [9.75 * H, 1], [13.85 * H, 1], [14.3 * H, 0], [16.75 * H, 0], [17.2 * H, 1], [20.3 * H, 1], [20.8 * H, 0], [24 * H, 0]];
const SUPER = [[0, 0], [8.8 * H, 0], [9.1 * H, 1], [21.35 * H, 1], [21.75 * H, 0], [24 * H, 0]];
const BAR = [[0, 1], [0.6 * H, 1], [1.3 * H, 0], [7.4 * H, 0], [8 * H, 1], [24 * H, 1]];
const TERRAZA = [[0, 0.2], [1 * H, 0.08], [1.5 * H, 0], [7 * H, 0], [8 * H, 0.15], [9 * H, 0.45], [12.6 * H, 0.55], [13.1 * H, 1], [16 * H, 1], [16.7 * H, 0.55], [19.6 * H, 0.55], [20.2 * H, 1], [22.9 * H, 1], [23.5 * H, 0.4], [24 * H, 0.2]];
const CALLE = [[0, 0.25], [1 * H, 0.15], [4 * H, 0.05], [6 * H, 0.2], [8 * H, 0.9], [11 * H, 0.75], [14 * H, 0.8], [16 * H, 0.7], [18 * H, 1], [20 * H, 1], [23 * H, 0.35], [24 * H, 0.25]];
export const HORA = { m: -1, ocupa: 1, gente: 1 }, U_ABRE = { value: [1, 1, 1, 1] };
export function ponHorario(min) { const m = ((min % 1440) + 1440) % 1440; if (m === HORA.m) return; HORA.m = m; HORA.ocupa = tramo(TERRAZA, m); HORA.gente = tramo(CALLE, m); const v = U_ABRE.value; v[1] = tramo(TIENDA, m); v[2] = tramo(SUPER, m); v[3] = tramo(BAR, m); }
// sombrillas recogidas de la 1:15-1:45 a las 7:00-7:30, cada terraza a su minuto
export const recogida = u => HORA.m >= 75 + 30 * u && HORA.m < 420 + 30 * u;
export function claseDe(cat, texto = '', ex = 0) {
  const t = String(texto).toUpperCase(); if (ex === 1 || ex === 2 || /FARMACIA|BANCO|CAJERO|HOTEL|HOSTAL|GASOLIN|HOSPITAL|URGENCIAS/.test(t)) return 0;
  if (cat === 5 || cat === 6 || cat === 18 || /^(PUB|BAR|CAF[EÉ]|CAFETER|CERVEC|RESTAUR|TAPAS|PIZZ|TRATTOR|KEBAB|SUSHI|MARISQ|ARROCER|ASADOR|HAMBURG|MES[OÓ]N|TAQUER|COCINA (CHINA|INDIA|ASI|TAI)|HELADER|APUESTAS|SAL[OÓ]N DE JUEGO)/.test(t)) return 3;
  return cat === 2 || /^SUPERM/.test(t) ? 2 : 1;
}
/** Oficios cuyo cristal no sigue el horario de su dibujo: el hotel (17) no cierra y el salón de juego (11) va con los bares. */
export const aparte = (cat, texto = '') => cat === 17 && /HOTEL|HOSTAL|HOSPITAL|URGENC/i.test(texto) || cat === 11 && /APUESTAS|JUEGO/i.test(texto);
// número de cada local (0-15): decide su minuto de abrir y si deja el escaparate a media luz
export const turno = f => Math.max(0, Math.min(15, Math.floor(f * 16)));
// lo que lleva el rótulo que se está dibujando: clase × 20 + número (0 = siempre encendido)
export const PLUMA = { c: 0 };
export const GLSL_HORARIO = `
#define HORARIO
uniform float uAb[ 4 ];
float abreC( int c, float h ) { float v = c == 1 ? uAb[ 1 ] : c == 2 ? uAb[ 2 ] : c == 3 ? uAb[ 3 ] : 1.0; return smoothstep( 0.0, 0.1, v * 1.05 - h / 16.0 ); }
float mediaC( float h ) { return mod( h, 4.0 ) > 0.5 && mod( h, 4.0 ) < 1.5 ? 0.3 : 0.0; }
`;

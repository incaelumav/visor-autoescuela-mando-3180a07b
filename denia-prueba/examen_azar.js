// El sorteo del examen de aparcar: qué hueco, qué dificultades, qué tipo de sitio y en qué momento pasa cada cosa.
// Sin pantalla ni three.js, para poder probarlo en cuentas: lugares/herramientas/exa_azar.mjs. Todos los pesos son elección nuestra.
export const DIFS = ['trafico', 'peaton', 'torcidos', 'lluvia', 'noche'];      // más «trampas», que va aparte: cambia el sitio, no el rato
export const AZAR = { hueco: 'azar', tipo: 'azar', lado: 'azar', trampas: 'azar', quincenas: 'azar', ...Object.fromEntries(DIFS.map(k => [k, 'azar'])) };
const CUANTAS = [0.3, 0.38, 0.24, 0.08], PESO = { trafico: 1.3, peaton: 1.3, torcidos: 1.1, lluvia: 0.7, noche: 0.7 }, HUECOS = [0.4, 0.38, 0.22], TRAMPA = 0.2, QUINCENA = 0.16, SOLO_MIRA = 0.25, TIPOS = { linea: 0.5, bateria: 0.28, cuesta: 0.22 };
export const semilla = () => { const a = new Uint32Array(1); globalThis.crypto.getRandomValues(a); return a[0]; };
export const dado = s => { s >>>= 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const elige = (r, w) => { let u = r() * w.reduce((a, b) => a + b, 0); for (let i = 0; i < w.length; i++) if ((u -= w[i]) < 0) return i; return w.length - 1; };
export const firma = o => [o.hueco, o.trampas ? 1 : 0, o.quincenas ? 1 : 0, ...DIFS.map(k => (o[k] ? 1 : 0))].join('');

// pref: cada cosa es 'azar' o un valor puesto a mano · antes: firma del intento anterior → todo ya decidido, con su semilla
export function sortea(pref, antes = '', sem0 = semilla()) {
  let o; for (let n = 0; n < 40; n++) { const sem = (sem0 + n * 7919) >>> 0, r = dado(sem), p = { ...AZAR, ...pref }; o = { sem };
    const puestas = DIFS.filter(k => p[k] === true).length, libres = DIFS.filter(k => p[k] === 'azar'), van = new Set(); let k = Math.min(elige(r, CUANTAS), Math.max(0, 3 - puestas), libres.length); while (k-- > 0) { const q = libres.filter(d => !van.has(d)); van.add(q[elige(r, q.map(d => PESO[d]))]); }
    for (const d of DIFS) o[d] = p[d] === 'azar' ? van.has(d) : !!p[d]; const cuantas = puestas + van.size; o.hueco = p.hueco === 'azar' ? elige(r, cuantas >= 3 ? [HUECOS[0], HUECOS[1], 0] : HUECOS) : +p.hueco; const u = r(); o.trampas = p.trampas === 'azar' ? u < TRAMPA && (p.tipo === 'azar' || p.tipo === 'linea') : !!p.trampas; o.tipo = p.tipo; o.lado = p.lado;
    // cuándo pasa cada cosa: no se puede prever. pea: segundos que tarda en echar a andar · solo: está ahí y al final no cruza · tra: cuándo aparece cada coche por detrás
    o.t = { pea: +(r() * r() * 5).toFixed(2), desde: r() < 0.35 ? 1 : 0, ahi: +(r() * 2.6 - 2).toFixed(2), solo: p.peaton === 'azar' && r() < SOLO_MIRA, tra: [+(r() * 16).toFixed(1), ...(r() < 0.5 ? [+(8 + r() * 18).toFixed(1)] : [])], hora: Math.round(1270 + r() * 110) }; const w = r(); o.quincenas = p.quincenas === 'azar' ? w < QUINCENA && !o.trampas && (p.tipo === 'azar' || p.tipo === 'linea') : !!p.quincenas; if (o.quincenas && p.trampas === 'azar') o.trampas = false;
    if (firma(o) !== antes || Object.keys(AZAR).every(d => d === 'tipo' || d === 'lado' || p[d] !== 'azar')) break; } return o; }

// de los sitios que hay cerca, uno: primero la clase (para que salgan todas) y después el sitio. ult: los últimos que han salido [{ id, x, y }]
export const claseDe = S => (S.tipo !== 'linea' ? 'bateria' : Math.abs(S.pen || 0) > 0.045 ? 'cuesta' : 'linea');
export function escoge(op, L, TR, ult = []) {
  const r = dado(op.sem ^ 0x5bd1e995), lejos = q => ult.every((u, i) => u.id !== q.id && Math.hypot(u.x - q.x, u.y - q.y) > (i ? 14 : 45)), lado = q => op.lado === 'azar' || (op.lado === 'der' ? q.sg < 0 : q.sg > 0), uno = l => l[Math.floor(r() * l.length)], grupo = (Q, f) => { const m = {}; for (const q of Q) (m[f(q)] ||= []).push(q); return m; }, filtra = Q => { const a = Q.filter(lado); return a.filter(lejos).length ? a.filter(lejos) : a; };
  if (op.trampas) { const g = grupo(filtra(TR), q => q.tr), k = Object.keys(g); if (k.length) return uno(g[uno(k)]); }
  const g = grupo(filtra(L.filter(q => op.tipo === 'azar' || claseDe(q) === op.tipo)), claseDe), k = Object.keys(g).sort(); if (!k.length) return null; let l = g[k[elige(r, k.map(q => TIPOS[q]))]]; const s = grupo(l, q => q.sg), ks = Object.keys(s).sort(); l = s[uno(ks)]; const c = grupo(l, q => q.cl), kc = Object.keys(c).sort(); return uno(r() < 0.6 ? c[uno(kc)] : l); }

const NH = ['amplio', 'normal', 'justo'], ND = { trafico: 'llegan coches detrás', peaton: 'alguien cruza', torcidos: 'coches mal puestos', lluvia: 'lluvia', noche: 'noche' };
export const cuenta = (op, S) => [`hueco ${NH[op.hueco]}`, S && !S.tr && claseDe(S) !== 'linea' ? (claseDe(S) === 'cuesta' ? 'en cuesta' : 'en batería') : S?.tr ? '' : 'en línea', S && (S.sg < 0 ? 'a la derecha' : 'a la izquierda'), S?.tr && 'sitio prohibido', S?.quin && 'calle con señales de quincena', ...DIFS.filter(k => op[k]).map(k => (k === 'peaton' && op.t?.solo ? 'alguien en la acera que no cruza' : ND[k]))].filter(Boolean).join(', ');

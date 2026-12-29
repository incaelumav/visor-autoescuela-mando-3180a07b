// reconstruccion_cuentas.js — ¿hasta cuándo bastaba con frenar? Para cualquier escena que acaba en golpe. Sin pantalla: se prueba en Node (prueba_reconstruccion.mjs).
//   reconstruye(esc, i, op)   la versión i de la escena, con las cuentas del simulador:
//     { t, id, con, quien, tu, ultimo, antes, v, evita, para, sobra, porque, otro, frase, vuelta }   o null si no hay golpe
//     t: instante del golpe · quien: el que podía evitarlo frenando (tú, si estás en el golpe) · ultimo: último instante en que pisar a fondo aún lo evitaba
//     antes: segundos entre ese instante y el golpe · para: se detiene antes de llegar al sitio del golpe · sobra: metros que le sobran
//     vuelta: a qué instante se rebobina (el último útil o, si frenar no servía, tres segundos antes)
//   frena(esc, i, quien, T, F)   la misma versión, igual hasta T, y desde T frenando a fondo hasta pararse (es una variante: vale para simula())
//   textoFin(R, sim)          la frase del final cuando se frena ahí
// No hay nada escrito a mano: se simula la escena una y otra vez pisando el freno cada vez antes, y se afina hasta la centésima que usa el motor (0,05 s).
// «Frenar a fondo» es ya con el pie en el freno: quien conduce tarda antes cerca de un segundo en reaccionar. Las frenadas son las de cuentas_modos.js (orientativas).
// PENDIENTE DE REVISAR POR UN PROFESOR DE AUTOESCUELA.
import { simula, estado, DT, TIPOS, VISION } from './sim.js?v=20f5df1032';
import { FRENO } from './cruces.js?v=20f5df1032';
import { trasGolpe } from './tras_golpe.js?v=20f5df1032';
import { ahora } from './permisos.js?v=20f5df1032';
import { frenada } from './cuentas_modos.js?v=20f5df1032';

const LARGO = /^(bus|camion|rigido|gondola|hormigonera|especial|tren|quitanieves|bomberos|grua|tranvia)/, coma = (x, n = 1) => x.toFixed(n).replace('.', ',');
let DESF = {}; const sale = (esc, v) => simula(esc, v, DESF);
export const MIRA = 9;      // cuántos segundos antes del golpe se busca, como mucho
const freno = (esc, tipo) => { let F = frenada(esc); if (esc.cruce && esc.cruce.mojado) F = Math.min(F, FRENO.mojado); return LARGO.test(tipo) ? Math.min(F, 5.5) : F; };
export const puedeFrenar = a => !!a && !a.fijo && !a.pie && !a.d.parado && !a.d.sinConductor && !!a.V && !/^(peaton|perro|jabali|vaca|oveja|ciervo|caballo|silla)/.test(a.d.tipo);

// Una caída o una salida llevadas por un guion (caida_moto.js, barreras.js) no «ven» el freno: si se frena antes de que empiece, se quita el guion y cuenta como evitada
// solo si se para antes del sitio donde empezaba. A partir de ahí ya no hay vuelta atrás.
const deGuion = d => !!(d.aMano || (d.caida && d.caida.en));
export function frena(esc, i, quien, T, F) {
  const V = ahora(esc, i); return { ...V, finCon: undefined, actores: V.actores.map(a => { if (a.id !== quien) return a; if (deGuion(a)) { a = { ...a }; delete a.aMano; delete a.caida; } if (a.ruta && a.ruta.libre) return { ...a, pisa: { t: T, F } }; const suyos = a.pedales; return { ...a, pedales: (t, v, auto, x) => (t < T ? (suyos ? suyos(t, v, auto, x) : auto) : v > 0 ? -F : 0) }; }) };
}
const choques = s => s.eventos.filter(e => e.tipo === 'choque').sort((a, b) => a.t - b.t), es = (e, id) => e.id === id || e.con === id, PIERDE = ['saleVia', 'vuelca', 'cae'];
// ¿Qué pasa si «quien» pisa a fondo en T? 'libre' | 'golpe' (el mismo) | 'otro' (evita ese y le pasa otro)
function prueba(esc, i, quien, T, F, c, conTras, s0, guion) {
  if (guion) { if (T >= guion.t) return 'golpe'; const s = sale(esc, frena(esc, i, quien, T, F)), A = s.actores.find(a => a.d.id === quien); for (let t = T; t <= Math.max(s.dur, T + 0.1); t += DT) { const e = estado(s, A, t); if (e.s > guion.s) return 'golpe'; if (Math.abs(e.v) < 0.06) return choques(s).some(q => es(q, quien) && q.t <= t + 1) ? 'otro' : 'libre'; } return 'golpe'; }
  let s = sale(esc, frena(esc, i, quien, T, F)); if (conTras) s = trasGolpe(s, esc); const l = choques(s).filter(e => es(e, quien)), rival = c.id === quien ? c.con : c.id;
  if (l.some(e => es(e, rival) && e.id !== undefined) || (conTras && l.length)) return 'golpe'; if (l.length) return 'otro';
  if (s.eventos.some(e => e.id === quien && e.t > T && PIERDE.includes(e.tipo) && !s0.eventos.some(q => q.id === quien && q.tipo === e.tipo && q.t < c.t))) return 'golpe'; return 'libre';
}
// El último instante útil de uno. null si frenando no lo evita nunca
function ultimoDe(esc, i, s0, c, quien, conTras) {
  const A = s0.actores.find(a => a.d.id === quien); if (!puedeFrenar(A)) return { ultimo: null, por: 'nofrena' }; const F = freno(esc, A.d.tipo), ve = d => Math.abs(estado(s0, A, Math.max(0, c.t - d)).v);
  if (Math.max(ve(3), ve(2), ve(1), ve(0.3)) < 1.2) return { ultimo: null, por: 'parado' };
  const g = deGuion(A.d) && s0.tras ? { t: s0.tras.t0, s: estado(s0, A, s0.tras.t0).s } : null; if (g && A.d.caida && /:frena$/.test(A.d.caida.en.tras || '')) return { ultimo: null, por: 'frenada' };
  const T0 = Math.max(0.2, c.t - MIRA); let hay = null, otro = false;
  for (let T = c.t - 0.1; T >= T0; T -= 0.3) { const r = prueba(esc, i, quien, T, F, c, conTras, s0, g); if (r === 'libre') { hay = T; break; } if (r === 'otro') otro = true; }
  if (hay == null) return { ultimo: null, por: g ? 'antes' : otro ? 'otro' : 'tarde', desde: c.t - T0, F };
  let k = Math.floor(hay / DT + 1e-6), tope = Math.min(k + 7, Math.floor((c.t - 0.05) / DT)); for (let q = tope; q > k; q--) if (prueba(esc, i, quien, q * DT, F, c, conTras, s0, g) === 'libre') { k = q; break; }
  return { ultimo: +(k * DT).toFixed(3), F, por: null, guion: !!g };
}
export const hayGolpe = (esc, s) => choques(s)[0] || null;
export function reconstruye(esc, i, op = {}) {      // op: { sim: la que ya se está viendo, desf: los desfases puestos a mano, nombre: a => cómo se le llama en pantalla }
  DESF = op.desf || {}; if (esc.sinReconstruir) return null;      // el golpe es de otro y no lo causa la frenada: la cuenta no enseñaría nada
  const V = ahora(esc, i); let s = op.sim || trasGolpe(sale(esc, V), esc); const c = choques(s)[0]; if (!c) return null;
  const conTras = !choques(sale(esc, V)).some(e => Math.abs(e.t - c.t) < 0.02), act = id => s.actores.find(a => a.d.id === id), nombre = id => { const a = act(id); return a ? (op.nombre ? op.nombre(a) : a.d.nombre) : 'el otro'; };
  // tú primero, si estás en el golpe; si no, o si frenando no lo arreglas, el otro
  const dos = [c.id, c.con].filter(id => act(id)), orden = dos.includes(esc.yo) ? [esc.yo, ...dos.filter(id => id !== esc.yo)] : dos; let mejor = null, primero = null;
  for (const id of orden) { const u = ultimoDe(esc, i, s, c, id, conTras); primero = primero || { id, ...u }; if (u.ultimo != null && c.t - u.ultimo >= 0.04) { if (id === esc.yo) { mejor = { id, ...u }; break; } if (!mejor || u.ultimo > mejor.ultimo) mejor = { id, ...u }; } }
  const R = { t: c.t, id: c.id, con: c.con, golpe: c, evita: !!mejor, quien: mejor ? mejor.id : orden[0], porque: mejor ? null : (primero && primero.por) || 'justo' }; R.tu = R.quien === esc.yo; R.otro = otroCon(s, c, dos.includes(esc.yo) ? esc.yo : R.quien);      // el otro lo es para ti: aunque quien pudiera frenar fuera él
 
  const A = act(R.quien), N = conArticulo(nombre(R.quien));
  if (!mejor) {
    R.vuelta = Math.max(0, c.t - 3); const k = primero && primero.desde ? Math.floor(primero.desde) : 0;
    R.frase = R.porque === 'otro' ? `Frenando ${R.tu ? 'evitabas' : N + ' evitaba'} este golpe, pero venía otro. No bastaba con frenar.` : R.porque === 'tarde' ? (k >= 2 ? `Ni frenando ${k} s antes se evitaba. El fallo venía de antes.` : 'Ni frenando desde el principio se evitaba.') : R.porque === 'antes' ? 'Aquí no era cuestión de frenar: el fallo empezó antes.' : R.porque === 'frenada' ? 'Aquí el fallo fue cómo frenó, no cuándo.' : 'Este golpe no se evitaba frenando: el fallo fue otro.';
    return R;
  }
  R.ultimo = mejor.ultimo; R.antes = c.t - mejor.ultimo; R.F = mejor.F; R.vuelta = mejor.ultimo; R.v = Math.abs(estado(s, A, mejor.ultimo).v) * 3.6; R.variante = frena(esc, i, R.quien, R.ultimo, R.F);
  let f = trasGolpe(sale(esc, R.variante), esc); const B = f.actores.find(a => a.d.id === R.quien), sG = estado(s, A, Math.max(0, c.t - 0.01)).s; let tp = null;
  for (let t = R.ultimo; t <= f.dur; t += DT) if (Math.abs(estado(f, B, t).v) < 0.06) { tp = t; break; }
  R.tPara = tp; R.sobra = tp == null ? null : sG - estado(f, B, tp).s; R.para = tp != null && R.sobra > -0.05; const p = coma(R.antes), adj = R.tu ? '' : ' ' + N, tuNo = !R.tu && dos.includes(esc.yo) ? 'Frenando tú no se evitaba. ' : '';
  R.frase = tuNo + (R.para ? `Hasta aquí, a ${p} s,${adj} aún paraba${R.tu ? 's' : ''}${mejor.guion ? ' antes de donde empezó todo' : ''}.` : `Hasta aquí, a ${p} s,${adj ? adj + ' aún lo evitaba' : ' aún lo evitabas'} frenando.`);
  R.fin = R.para ? `Frenando ahí, ${R.tu ? 'paras' : N + ' para'} ${R.sobra < 0.3 ? 'justo antes de' : `${coma(R.sobra, R.sobra < 10 ? 1 : 0)} m antes de`} donde fue el golpe.` : `Frenando ahí, ${R.tu ? 'no llegas' : N + ' no llega'} a chocar.`;
  // la versión que se enseña: sin los textos de la mala, que ya no vendrían a cuento
  R.variante = { ...R.variante, n: 'Reconstrucción', ok: undefined, res: undefined, textos: { inicio: R.frase, fin: R.fin } };
  return R;
}
// Para meter en una frase el nombre de quien no eres tú: «B», «la moto», «el camión», «una vecina»
const ELLA = /^(moto|furgoneta|bici|ambulancia|policía|grúa|cosechadora|góndola|asistencia|cisterna|señora|persona|niña|peatona|vecina|madre|viajera|conductora|dueña|clienta|monitora|pasajera|oveja|vaca|cola|fila|máquina|hormigonera|conservación)/i;
export function conArticulo(n) { if (/^[A-Z]\d*(\b|,|$)/.test(n)) return n.replace(/,.*$/, '').replace(/ \(.*$/, ''); if (/^(una?|otr[oa]|tus?|su) /i.test(n)) return n[0].toLowerCase() + n.slice(1); const s = n.replace(/,.*$/, '').replace(/ \(.*$/, ''), l = s[0].toLowerCase() + s.slice(1); return (ELLA.test(s) ? 'la ' : 'el ') + l; }
// Con los ojos de quién: el otro del golpe, si en él va alguien mirando. null contra un muro, un coche vacío o un animal
export function otroCon(s, c, quien) {
  const id = c.id === quien ? c.con : c.id, a = s.actores.find(q => q.d.id === id); if (!a || !VISION[a.d.tipo] || a.fijo || a.d.averiado || a.d.vacio || a.d.parado || /^(perro|jabali|vaca|oveja|ciervo|caballo)$/.test(a.d.tipo)) return null; return id;
}

// cuentas_mirada.js — «Primera mirada», sin pantalla (se prueba en Node con prueba_mirada.mjs): qué escenas valen, en qué segundo se paran, cuál es la pista,
// las frases de «¿qué puede pasar?» y los puntos.
//   miradaDe(esc, P)          la ficha de una escena { t, i, m, pista, donde, conflicto, falsas, nada } o null si no vale. Manda lo que trae la escena (esc.mirada); si no, datos_mirada.js
//   tranquila(id)             la ficha de una ocasión en la que no pasa nada (datos_mirada.js)
//   candidata(esc, P)         la cuenta con la que se hace datos_mirada.js (la comprueba después el visor: que la pista se vea de verdad en la imagen)
//   eligeRonda({...})         las escenas de una tanda, mezclando las tranquilas
//   puntos(r, f)              los cuatro puntos de lo que ha contestado alguien;  guarda(p) / saca(o)  para la ficha
import { simula, estado, VISION, DT } from './sim.js?v=5b26c4c451';
import { comoLoVe } from './cuentas_modos.js?v=5b26c4c451';
import { baraja, eligeAlAzar } from './juego.js?v=5b26c4c451';
import { MIRADAS, TRANQUILAS } from './datos_mirada.js?v=5b26c4c451';

// ---------- cómo se llama cada uno ----------
const NOM = { turismo: 'un coche', furgo: 'una furgoneta', camion: 'un camión', rigido: 'un camión', bus: 'un autobús', bus_articulado: 'un autobús', moto: 'una moto', moto_sidecar: 'una moto', ciclomotor: 'un ciclomotor', ciclista: 'una bici', patinete: 'un patinete', peaton: 'un peatón', peaton_perro: 'un peatón', silla_ruedas: 'una persona en silla de ruedas', tractor: 'un tractor', tractor_remolque: 'un tractor', cosechadora: 'una cosechadora',
  jinete: 'un caballo', caballo: 'un caballo', carruaje: 'un coche de caballos', oveja: 'una oveja', vaca: 'una vaca', ciervo: 'un ciervo', perro: 'un perro', jabali: 'un jabalí', policia: 'un coche de policía', ambulancia: 'una ambulancia', bomberos: 'un camión de bomberos', tranvia: 'un tranvía', quitanieves: 'una quitanieves', conservacion: 'una furgoneta de obras', piloto: 'un coche piloto', acompanamiento: 'una furgoneta', casa: 'un transporte especial', pala: 'un transporte especial', especial: 'un transporte especial', gondola: 'un camión', tren: 'un camión muy largo', hormigonera: 'una hormigonera', camion_ganado: 'un camión', grua: 'una grúa',
  turismo_remolque: 'un coche con remolque', turismo_caravana: 'un coche con caravana', turismo_caballos: 'un coche con remolque', turismo_motos: 'un coche con remolque', turismo_barca: 'un coche con remolque', furgo_remolque: 'una furgoneta', furgo_caballos: 'una furgoneta', bus_remolque: 'un autobús' };
const GENTE = { Niño: 'un niño', Niña: 'una niña', 'Un niño': 'un niño', 'Su hijo': 'un niño', Señora: 'una señora', 'Señora mayor': 'una persona mayor', 'Señor mayor': 'una persona mayor', 'Persona mayor': 'una persona mayor', 'Una madre': 'una mujer', 'Persona ciega': 'una persona ciega', Operario: 'un operario', Escolar: 'un niño', Repartidor: 'un repartidor' };
export const un = d => (d.tipo === 'peaton' && GENTE[d.nombre]) || NOM[d.tipo] || 'un vehículo';
export const el = d => un(d).replace(/^una /, 'la ').replace(/^un /, 'el ');
const PIES = /^(peaton|peaton_perro|silla_ruedas)$/, BICHO = /^(oveja|vaca|ciervo|perro|jabali|caballo|jinete)$/, DOS = /^(ciclista|patinete|moto|moto_sidecar|ciclomotor)$/;
export const mayus = t => (t ? t[0].toUpperCase() + t.slice(1) : t);

// ---------- cuentas sobre la simulación ----------
const gira = a => { a = (a + Math.PI) % (2 * Math.PI); if (a < 0) a += 2 * Math.PI; return a - Math.PI; }, G = 180 / Math.PI;
const act = (s, id) => s.actores.find(a => a.d.id === id), en = (s, id, t) => estado(s, act(s, id), Math.max(0, Math.min(s.dur, t)));
// dónde está b visto desde a: d delante, i a la izquierda, dh diferencia de rumbo (grados), ang hacia dónde queda
export function desde(ea, eb) { const c = Math.cos(ea.h), s = Math.sin(ea.h), x = eb.x - ea.x, y = eb.y - ea.y, d = x * c + y * s, i = -x * s + y * c; return { d, i, dh: gira(eb.h - ea.h) * G, ang: Math.atan2(i, d) * G, lejos: Math.hypot(x, y) }; }
export const buenaDe = (esc, P) => { const b = P && (P.buena != null ? P.op[P.buena][1] : (P.op.find(o => o[1] != null && esc.variantes[o[1]] && esc.variantes[o[1]].ok) || [])[1]); return b != null ? b : esc.variantes.findIndex(v => v.ok); };
export const malaDe = (esc, P) => { const o = P && P.op.find(q => q[1] != null && esc.variantes[q[1]] && !esc.variantes[q[1]].ok); return o ? o[1] : esc.variantes.findIndex(v => !v.ok); };
const conQuien = (s, yo) => { const c = s.eventos.find(q => q.tipo === 'choque' && (q.id === yo || q.con === yo)); return c ? { t: c.t, con: c.id === yo ? c.con : c.id } : null; };

// Lo que se dice de la pista al descubrirla: quién es y por dónde está
export function dondeEsta(s, yo, id, t) {
  const d = act(s, id).d, q = desde(en(s, yo, t), en(s, id, t)), v = Math.abs(en(s, id, t).v), n = mayus(un(d)), lado = q.i > 0 ? 'izquierda' : 'derecha';
  if (v < 0.4) return `${n}${PIES.test(d.tipo) || BICHO.test(d.tipo) ? '' : /^una /.test(un(d)) ? ' parada' : ' parado'}${Math.abs(q.i) > 2.2 ? ' a la ' + lado : ' delante'}`;
  if (Math.abs(q.dh) > 145) return `${n} que viene de frente`; if (Math.abs(q.dh) < 35) return Math.abs(q.i) > 2.4 ? `${n} delante, por la ${lado}` : `${n} delante`;
  return `${n} por la ${lado}`;
}
// «¿Qué puede pasar?», a partir de cómo acaba la versión mala. → { clase, txt } o null si no se sabe decir
export function suceso(s, yo, id, t0, tc) {
  const D = act(s, id).d, n = un(D), ya = en(s, yo, tc - 0.15), eb = en(s, id, tc - 0.15), a0 = en(s, yo, t0), b0 = en(s, id, t0), q0 = desde(a0, b0), q = desde(ya, eb), giro = Math.abs(gira(ya.h - a0.h)) * G, vb = Math.max(...[0.2, 0.7, 1.2].map(k => Math.abs(en(s, id, tc - k).v))), va = Math.abs(ya.v);
  const lat = (e0, e1) => -(e1.x - e0.x) * Math.sin(a0.h) + (e1.y - e0.y) * Math.cos(a0.h), mio = lat(a0, ya), suyo = lat(b0, eb), lado = q0.i > 0 ? 'izquierda' : 'derecha', quieto = vb < 0.4;
  if (PIES.test(D.tipo)) return { clase: 'pie', txt: quieto ? `Que le dé a ${n}` : giro > 35 ? `Que ${n} esté cruzando justo donde giro` : `Que ${n} cruce y no me dé tiempo a parar` };
  if (BICHO.test(D.tipo)) return { clase: 'bicho', txt: D.tipo === 'jinete' ? (quieto ? 'Que le dé a un caballo' : 'Que un caballo se asuste y se me cruce') : `Que ${n} se cruce delante de mí` };
  if (quieto) return { clase: 'parado', txt: `Que le dé a ${n} que está ${/^una /.test(n) ? 'parada' : 'parado'}` };
  if (Math.abs(q.dh) > 140) return { clase: 'frente', txt: giro > 35 ? `Que al girar le corte el paso a ${n} que viene de frente` : `Que choque de frente con ${n}` };
  if (Math.abs(q.dh) < 38 && giro < 35) {
    if (Math.abs(suyo) > 1.3 && Math.abs(q0.i) > 1.6 && Math.abs(suyo) > Math.abs(mio)) return { clase: 'cierra', txt: `Que ${n} se meta en mi carril` };
    if (Math.abs(mio) > 1.3 && Math.abs(q0.i) > 1.6) return { clase: 'lado', txt: `Que al echarme a la ${lado} le dé a ${n}` };
    if (q0.d > 2 && va > Math.abs(eb.v) - 0.5) return { clase: 'alcance', txt: `Que ${n} frene y le dé por detrás` }; return null;
  }
  if (giro > 35) return { clase: 'giro', txt: `Que al girar choque con ${n}` };
  if (Math.abs(q.dh) >= 38) return { clase: 'cruza', txt: `Que ${n} salga por la ${lado} y choquemos` }; return null;
}
// Las otras dos frases: cosas que allí no pueden pasar, porque no hay nadie que las haga
const FALSAS = [
  ['pie', 'Que un peatón cruce por donde no lo espero', 'Un peatón cruza por donde no lo esperas'], ['frente', 'Que alguien venga de frente por mi carril', 'Alguien viene de frente por tu carril'], ['dos', 'Que una bici me adelante por la derecha', 'Una bici te adelanta por la derecha'], ['bicho', 'Que un animal cruce la carretera', 'Un animal cruza la carretera'],
  ['alcance', 'Que el coche de delante frene de golpe', 'El coche de delante frena de golpe'], ['parado', 'Que alguien abra la puerta de un coche aparcado', 'Alguien abre la puerta de un coche aparcado'], ['cruza', 'Que un coche salga marcha atrás de un garaje', 'Un coche sale marcha atrás de un garaje'], ['detras', 'Que el de detrás venga pegado y me dé', 'El de detrás viene pegado y te da'],
  ['solo', 'Que se me cale el motor en marcha', 'Se te cala el motor en marcha'], ['solo2', 'Que me salga de la vía en una curva', 'Te sales de la vía en una curva']];
export function falsasDe(s, yo, t, clase, semilla = 0, n = 2, llana = false) {
  const o = s.actores.filter(a => a.d.id !== yo).map(a => ({ d: a.d, q: desde(en(s, yo, t), en(s, a.d.id, t)), v: Math.max(...[0, 1, 2].map(k => Math.abs(en(s, a.d.id, t + k).v))) })), hay = f => o.some(f), curva = Math.abs(gira(en(s, yo, t + 5).h - en(s, yo, t).h)) * G > 12;
  const no = { pie: hay(a => PIES.test(a.d.tipo)), dos: hay(a => DOS.test(a.d.tipo)), bicho: hay(a => BICHO.test(a.d.tipo)) || !!s.g.centro, frente: hay(a => Math.abs(a.q.dh) > 120 && a.q.d > -5 && a.v > 0.5), alcance: hay(a => Math.abs(a.q.dh) < 60 && a.q.d > 0 && a.q.d < 90 && Math.abs(a.q.i) < 6), parado: hay(a => a.v < 0.4 && !PIES.test(a.d.tipo)), cruza: hay(a => Math.abs(a.q.dh) >= 38 && Math.abs(a.q.dh) <= 142), detras: hay(a => a.q.d < 0 && Math.abs(a.q.dh) < 60 && Math.abs(a.q.i) < 3), solo: Math.abs(en(s, yo, t).v) < 3, solo2: curva };
  if (/frente|giro/.test(clase)) no.frente = true; if (/cruza|giro/.test(clase)) no.cruza = true; if (clase === 'alcance' || clase === 'cierra' || clase === 'lado') no.alcance = true; if (clase === 'parado') no.parado = no.alcance = true;
  const L = FALSAS.filter(f => !no[f[0]]).map(f => f[llana ? 2 : 1]), a = L.length ? semilla % L.length : 0; return Array.from({ length: Math.min(n, L.length) }, (_, k) => L[(a + k) % L.length]);
}
export const semillaDe = id => [...id].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 9973, 7);

// ---------- las escenas que ya había: solo si la cuenta sale clara ----------
// Vale si en la mala hay un golpe con el protagonista (o le obliga a otro a frenar a fondo), si el otro ya está a la vista antes de decidir, y si hasta ahí la buena y la mala son iguales.
export function candidata(esc, P, soloT = null) {
  if (!P || esc.propio) return { no: 'sin pregunta' }; const yo = esc.yo, i = buenaDe(esc, P), m = malaDe(esc, P); if (i < 0 || m < 0) return { no: 'sin mala' };
  const B = simula(esc, esc.variantes[i]), M = simula(esc, esc.variantes[m]); let c = conQuien(M, yo), tipo = 'choque';
  if (!c) { const f = M.eventos.find(q => q.tipo === 'frenazo' && q.id !== yo && q.t > P.para && !B.eventos.some(z => z.tipo === 'frenazo' && z.id === q.id)); if (!f || M.eventos.some(q => q.tipo === 'choque')) return { no: 'sin golpe ni frenazo' }; c = { t: f.t, con: f.id }; tipo = 'frenazo'; }
  if (!act(M, c.con) || !act(B, c.con)) return { no: 'el otro no es de la escena' };
  // La primera pasada va con la mala: quien conduce confiado no frena, y así nada avisa de lo que viene. Si en la mala no se ve a tiempo, con la buena
  const lejosDe = t => { const q = c.t - t - 2.9; return q >= 0 ? q : -1.6 * q; }, fase = (S, va) => {      // lo mejor, unos tres segundos antes del golpe: ya se ve y aún da tiempo
    const ts = []; for (let t = P.para + (va === m ? 4 : 0); t >= Math.max(1.2, P.para - 5) - 1e-6; t -= 0.25) {
      t = Math.round(t / DT) * DT; if (c.t - t < 2) continue; const a = en(S, yo, t), x = en(S, c.con, t), p = en(S, yo, Math.max(0, P.para)), q = desde(a, x), z = comoLoVe(S, yo, c.con, t);
      if (!z || !/directo|parte/.test(z.z) || Math.abs(q.ang) > 46 || q.d < 3 || q.lejos > 150) continue; if (a.v < en(S, yo, Math.max(0, t - 1.2)).v - 1.5) continue;      // el frenazo delataría
      if (t > P.para && (Math.abs(gira(a.h - p.h)) * G > 6 || (tipo === 'frenazo' && t > P.para + 1))) continue; ts.push(Math.round(t * 100) / 100);
    } return ts.sort((a, b) => lejosDe(a) - lejosDe(b));
  };
  let va = m, ts = fase(M, m); if (!ts.length) { va = i; ts = fase(B, i).filter(t => { const e = en(B, yo, t), x = en(B, c.con, t), y = en(M, c.con, t); return Math.hypot(x.x - y.x, x.y - y.y) < 6 && e.v > 0.5; }); } const por = 'no se ve antes de decidir';
  if (soloT != null) ts = ts.filter(t => Math.abs(t - soloT) < 0.03); if (!ts.length) return { no: por }; let S = suceso(M, yo, c.con, ts[0], c.t); if (tipo === 'frenazo') S = { clase: 'corta', txt: PIES.test(act(M, c.con).d.tipo) ? `Que ${un(act(M, c.con).d)} se tenga que parar por mí` : `Que ${un(act(M, c.con).d)} tenga que frenar de golpe por mí` }; if (!S) return { no: 'golpe difícil de contar' };
  const falsas = falsasDe(va === m ? M : B, yo, ts[0], S.clase, semillaDe(esc.id)); if (falsas.length < 2) return { no: 'sin otras respuestas' };
  return { ts, va, i, m, donde: c.con, clase: S.clase, conflicto: S.txt, falsas, tc: c.t, pista: dondeEsta(va === m ? M : B, yo, c.con, ts[0]) };
}
// Un rato de la versión buena en el que se puede seguir sin más: de día, sin nadie que se cruce ni a pie cerca, sin frenar y con sitio. → [[segundo donde parar, cuántos se ven]]
export function ratosTranquilos(esc, P) {
  const am = JSON.stringify(esc.ambiente || ''), yo = esc.yo, i = buenaDe(esc, P); if (i < 0 || esc.propio || !esc.via || /noche|lluvia|niebla|nieve|granizo|tormenta|viento|amanec|ocaso|atardec/.test(am) || esc.desdeDentro || esc.solAtras || esc.via.noche || esc.via.firme || esc.via.obras) return [];
  const s = simula(esc, esc.variantes[i]), a = act(s, yo); if (!a || a.T.L > 6 || a.pie || esc.variantes[i].actores.find(q => q.id === yo).averiado) return []; const sale = [];
  for (let t = 2.5; t < s.dur - 5; t += 1) {
    const v0 = Math.abs(en(s, yo, t).v), h0 = en(s, yo, t).h; if (v0 < 7) continue; let va = true;
    for (let k = -2; k <= 5 && va; k += 0.5) {
      const e = en(s, yo, t + k), u = en(s, yo, t + k - 0.5); if ((e.v - u.v) / 0.5 < -0.55 || Math.abs(gira(e.h - h0)) * G > 25) { va = false; break; }
      for (const o of s.actores) { if (o.d.id === yo) continue; const b = estado(s, o, Math.max(0, Math.min(s.dur, t + k))), q = desde(e, b), alg = PIES.test(o.d.tipo) || BICHO.test(o.d.tipo) || DOS.test(o.d.tipo);
        if (alg && q.d > -4 && q.d < 75 && Math.abs(q.i) < 14) va = false; else if (q.d > -1 && Math.abs(q.dh) < 40 && Math.abs(q.i) < 2.4 && (q.d - 4.5) / Math.max(1, e.v) < 2.1) va = false; /* a menos de dos segundos y pico del de delante */
        else if (q.d > -3 && q.d < 80 && Math.abs(q.dh) >= 40 && Math.abs(q.dh) <= 140) va = false; else if (q.d > -5 && q.d < 12 && Math.abs(q.i) < 2.3) va = false; else if (Math.abs(b.v) < 0.4 && q.d > -2 && q.d < 60 && Math.abs(q.i) < 5.5) va = false; else if (b.inter && q.d > 0 && q.d < 60 && Math.abs(q.dh) < 40) va = false; }
    }
    if (va && !s.eventos.some(q => q.id === yo && q.t > t - 1 && q.t < t + 5.5 && !/pasa|fuera|alcanza|loVe/.test(q.tipo)) && !s.eventos.some(q => q.t > t && q.t < t + 5 && /choque|frenazo|frena|seCruza/.test(q.tipo))) sale.push([t, s.actores.filter(o => { if (o.d.id === yo) return false; const q = desde(en(s, yo, t), estado(s, o, t)); return q.d > 5 && q.d < 130 && Math.abs(q.ang) < 42; }).length]);
  }
  return sale.sort((a, b) => b[1] - a[1] || a[0] - b[0]);      // primero, los ratos con más gente a la vista: que «no pasa nada» no sea siempre una carretera vacía
}

// ---------- la ficha con la que se juega ----------
const SIN_RIESGO = /^(nada|ninguno|ningún|no pasa nada|no hay)\b/i;
export const TRANQUILO = ['Sigo como voy, mirando lejos', 'Freno fuerte, por si acaso', 'Me paro y miro bien'];      // lo que se puede hacer cuando no pasa nada: la primera es la buena
// Todas llevan tres respuestas en «conf», con la buena la primera (en las tranquilas, ninguna es buena). En las escenas que traen lo suyo, «falsas» son otras pistas:
// salen en el mando del profesor. Las otras respuestas de «¿qué puede pasar?» van en «otros» (dos frases); si no vienen, se hacen aquí.
export function miradaDe(esc, P) {
  const m = esc.mirada, i = buenaDe(esc, P), j = malaDe(esc, P); if (i < 0) return null;
  if (m && typeof m === 'object' && Number.isFinite(m.t)) {
    const nada = m.nada === true || SIN_RIESGO.test((m.conflicto || '').trim()), S = simula(esc, esc.variantes[i]), llana = !nada && !/^que /i.test(m.conflicto || ''), F = m.otros || (!llana && (m.falsas || []).length > 1 && m.falsas.every(q => /^que /i.test(q)) ? m.falsas : []), con = typeof m.donde === 'string' && act(S, m.donde) ? m.donde : null;
    let clase = ''; if (con) { const d = act(S, con).d; clase = PIES.test(d.tipo) ? 'pie' : BICHO.test(d.tipo) ? 'bicho' : 'giro'; } const otras = F.slice(0, nada ? 3 : 2); for (const q of falsasDe(S, esc.yo, Math.min(m.t, S.dur), clase, semillaDe(esc.id), 6, llana)) if (otras.length < (nada ? 3 : 2) && !otras.includes(q) && !parecida(q, m)) otras.push(q);
    // la primera pasada, con la mala, si hasta ahí va igual y sin haber frenado (se notaría); si no, con la buena
    let va = i; if (!nada && j >= 0) { const M = simula(esc, esc.variantes[j]), c = M.eventos.find(q => q.tipo === 'choque'), p = en(M, esc.yo, m.t), b = en(S, esc.yo, m.t); if ((!c || c.t > m.t + 1.2) && M.dur > m.t + 1 && Math.hypot(p.x - b.x, p.y - b.y) < 4 && p.v > b.v - 1.2) va = j; }
    return { id: esc.id, t: m.t, va, i, m: j, pista: (m.pista || '').replace(/\.$/, ''), confunde: m.falsas || [], donde: m.donde, conf: (nada ? otras : [m.conflicto || '', ...otras]).map(q => mayus(q.replace(/\.$/, ''))), nada, suya: true };
  }
  const d = MIRADAS[esc.id]; if (!d) return null; const [t, va, donde, pista, ...conf] = d; return { id: esc.id, t, va: va ? j : i, i, m: j, donde, pista, conf, nada: false };
}
// las frases hechas no pueden decir lo mismo que la buena: si las dos hablan de lo mismo, fuera
const TEMAS = [/peat|niñ|señor|persona|cruz(a|e) (un|la)/i, /bici|ciclist|patinet/i, /animal|oveja|vaca|perro|ciervo|caballo/i, /de frente|sentido contrario/i, /detr[áa]s|pegado/i, /puerta/i, /marcha atr[áa]s|garaje/i, /frena|alcan/i, /curva|patina|derrap/i];
const parecida = (q, m) => TEMAS.some(r => r.test(q) && r.test((m.conflicto || '') + ' ' + (m.pista || '')));
export function tranquila(esc, P) { const t = TRANQUILAS[esc.id], i = buenaDe(esc, P); if (t == null || i < 0) return null; const s = simula(esc, esc.variantes[i]); return { id: esc.id, t, va: i, i, m: -1, pista: '', donde: null, conf: falsasDe(s, esc.yo, t, '', semillaDe(esc.id), 3), nada: true, sola: true }; }
// Cuántas tranquilas en una tanda de n: de cada diez, tres
export const cuantasTranquilas = n => (n < 3 ? 0 : Math.max(1, Math.round(n * 0.3)));
// conRiesgo, sinRiesgo: identificadores; temaDe reparte entre temas. → [{ id, sola }]: sola, la ocasión tranquila de esa escena
export function eligeRonda({ conRiesgo, sinRiesgo, n = 10, temaDe = () => '', azar = Math.random }) {
  const k = Math.min(cuantasTranquilas(Math.min(n, conRiesgo.length + sinRiesgo.length)), sinRiesgo.length), T = eligeAlAzar(sinRiesgo, temaDe, k, azar), usa = new Set(T), R = eligeAlAzar(conRiesgo.filter(id => !usa.has(id)), temaDe, n - T.length, azar);
  return baraja([...R.map(id => ({ id, sola: false })), ...T.map(id => ({ id, sola: true }))], azar);
}

// ---------- los puntos ----------
export const PUNTOS = ['Ver la pista', 'Prever qué puede pasar', 'Elegir lo seguro', 'Contestar con margen'];
// r: lo que ha contestado { riesgo: true | false | null, dio: true | false | null, conf: 0-2 | null, hace: n | null, tarde: se le ha pasado el tiempo en algún paso }
// f: { nada, conf (la buena), hace (la buena), pasos: { riesgo, donde, conf, hace } los que se han llegado a preguntar }
// → { p: [1, 0 o null si no se ha preguntado, ×4], n, de }
export function puntos(r, f) {
  const Q = f.pasos, p = [null, null, null, null];
  if (f.nada) { if (Q.riesgo) p[0] = p[1] = r.riesgo === false ? 1 : 0; }      // no había nada: verlo es decir que se puede seguir
  else { if (Q.donde) p[0] = r.dio === true ? 1 : 0; else if (Q.riesgo) p[0] = r.riesgo === true ? 1 : 0; if (Q.conf) p[1] = r.conf != null && r.conf === f.conf ? 1 : 0; }
  if (Q.hace) p[2] = r.hace != null && r.hace === f.hace ? 1 : 0; if (Q.riesgo || Q.donde || Q.conf || Q.hace) p[3] = r.tarde || (r.riesgo == null && r.dio == null && r.conf == null && r.hace == null) ? 0 : 1;
  return { p, n: p.reduce((a, q) => a + (q || 0), 0), de: p.filter(q => q != null).length };
}
export const bienHecho = q => q.de > 0 && q.n / q.de >= 0.75;      // para las cuentas de siempre de la ficha (acierto o fallo)
// En la ficha ocupa el sitio de «respuesta»: 256 + preguntados × 16 + acertados. Así lo guardado antes no cambia
export const guarda = p => 256 + p.reduce((a, q, i) => a + (q != null ? 16 << i : 0) + (q ? 1 << i : 0), 0);
export const saca = o => (Number.isInteger(o) && o >= 256 && o < 512 ? [0, 1, 2, 3].map(i => ((o >> (4 + i)) & 1 ? (o >> i) & 1 : null)) : null);
// ¿Ha tocado donde es? x, y y la caja [x0, y0, x1, y1], en partes de la imagen (0 a 1)
export const acierta = (x, y, c) => !!c && x >= c[0] && x <= c[2] && y >= c[1] && y <= c[3];
// La caja donde se da por bueno el toque: la del objeto, con un margen, y nunca más pequeña que un dedo
export function holgura([x0, y0, x1, y1], minX = 0.11, minY = 0.17) { const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, w = Math.max(minX, (x1 - x0) * 1.25 + 0.03) / 2, h = Math.max(minY, (y1 - y0) * 1.25 + 0.05) / 2; return [cx - w, cy - h, cx + w, cy + h].map(q => Math.max(0, Math.min(1, q))); }

// sonido.js — lo que se oye en «Dénia libre», hecho por programa con WebAudio: nada grabado ni descargado. Son imitaciones, no grabaciones de vehículos reales.
//   const so = creaSonido({ alta: true });      no suena nada hasta so.activa(true), que hay que llamar dentro de un toque o una tecla de la persona (lo exige el navegador)
//   so.activa(si) · so.activo · so.ponVolumen(grupo, 0…1) · so.volumen(grupo)      grupos en GRUPOS: general, yo, trafico, gente, sirenas, clima, ciudad
//   so.paso(dt, o)      en cada imagen. o: { cam: { x, y, z, h }, dentro, noche, yo: { modo, v, a, x, y, z, h, inter, freno, pasos, tipo, golpe }, coches: [{ id, x, y, h, v, tipo, ac, sirena, inter, oculto }],
//                       gente: [{ id, x, y, v, oculto }], lluvia (0…1), mojado (0…1), tapa(x0, y0, x1, y1) → 0 a la vista … 1 tapado del todo }
//   so.una(nombre, { x, y, z, v })      un sonido suelto: 'claxon', 'golpe', 'puerta', 'aire' (puertas y frenos de un autobús), 'silbato'. Sin sitio, suena en el propio vehículo
//   so.avisosVisuales      [{ id, tipo, texto, rumbo (rad, 0 delante, + a la izquierda), donde, dist, nivel (0…1), acerca }]: lo que suena ahora y desde dónde, para quien no oye. Va aunque el sonido esté quitado
//   creaCaja(tipo) → { paso(dt, v, a), rpm, marcha }      vueltas y marcha: lo comparten el ruido del motor y el cuadro de cabina.js
// Coordenadas del plano: x al este, y al norte, rumbo antihorario desde el este.
// Reglas para no dar pistas: lo que tapa un edificio se oye flojo, sordo y solo de cerca; los pasos, solo a la vista y a pocos metros; lo que venga con «oculto» no suena ni sale en los avisos
// hasta que se pueda ver. La sirena es la excepción: su función es oírse antes de verse, y también le quitan fuerza los edificios.
const lim = (x, a, b) => Math.max(a, Math.min(b, x)), TAU = Math.PI * 2, wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
export const GRUPOS = [['general', 'Todo'], ['yo', 'Tu vehículo'], ['trafico', 'Tráfico'], ['gente', 'Pasos'], ['sirenas', 'Sirenas'], ['clima', 'Lluvia'], ['ciudad', 'Murmullo de la calle']];

// ---------- la caja de cambios ---------- km: km/h por cada mil vueltas en cada marcha
const CAJAS = {
  turismo: { km: [7.6, 14, 21.5, 29, 37, 45], ral: 820, sube: 2350, brio: 1700, baja: 1250, tope: 6200, cil: 4 }, furgo: { km: [6.6, 12.5, 20, 28, 37, 45], ral: 800, sube: 2200, brio: 1100, baja: 1200, tope: 4400, cil: 4 },
  camion: { km: [5, 8, 13, 21, 32, 46, 62], ral: 580, sube: 1350, brio: 420, baja: 880, tope: 2100, cil: 6 }, bus: { km: [8, 15, 24, 35, 50, 66], ral: 620, sube: 1450, brio: 500, baja: 880, tope: 2300, cil: 6 },
  moto: { km: [7.5, 11, 14.5, 18, 21.500, 25], ral: 1250, sube: 4300, brio: 3000, baja: 2500, tope: 10500, cil: 2 },
};
export function creaCaja(tipo = 'turismo') {
  const C = CAJAS[tipo] || CAJAS.turismo, G = { rpm: C.ral, marcha: 0, carga: 0, cil: C.cil, C }; let cambia = 0, quieto = 9;
  G.paso = (dt, v, a = 0) => {
    const k = Math.abs(v) * 3.6, vm = m => k / C.km[(m < 1 ? 1 : m) - 1] * 1000, br = lim(a / 2.4, 0, 1); cambia = Math.max(0, cambia - dt);
    if (k < 0.8) { quieto += dt; if (a > 0.25) G.marcha = v < 0 ? -1 : 1; else if (quieto > 1.6) G.marcha = 0; }
    else { quieto = 0; if (v < -0.2) G.marcha = -1; else { if (G.marcha < 1) { G.marcha = 1; while (G.marcha < C.km.length && vm(G.marcha) > C.sube) G.marcha++; } if (!cambia) { if (vm(G.marcha) > C.sube + C.brio * br && G.marcha < C.km.length) { G.marcha++; cambia = 0.55; } else if (vm(G.marcha) < C.baja * (1 + 0.25 * br) && G.marcha > 1) { G.marcha--; cambia = 0.45; } } } }
    let q = !G.marcha || k < 0.5 && a < 0.25 ? C.ral : vm(G.marcha); if (Math.abs(G.marcha) === 1 && a > 0.2) q = Math.max(q, C.ral + (C.sube - C.ral) * 0.45 * lim(a / 1.6, 0.3, 1)); if (cambia > 0.28 && a > 0.2) q *= 0.86;      // al salir patina el embrague; al cambiar caen las vueltas
    q = lim(q, C.ral, C.tope); G.rpm += (q - G.rpm) * (1 - Math.exp(-dt / 0.11)); G.carga += (lim(0.12 + a / 2.6, 0, 1) - G.carga) * (1 - Math.exp(-dt / 0.14)); return G;
  };
  return G;
}

// ---------- los materiales: trozos de sonido calculados una vez ----------
const FS = 24000; let semilla = 11; const azar = () => (semilla = (semilla * 16807) % 2147483647) / 2147483647;
function bucle(d, n = 1200) { const L = d.length - n, r = new Float32Array(L); r.set(d.subarray(0, L)); for (let i = 0; i < n; i++) { const k = i / n; r[i] = d[i] * Math.sqrt(k) + d[L + i] * Math.sqrt(1 - k); } return r; }      // el final se funde con el principio: no se nota la vuelta
const nivela = (d, v) => { let s = 0; for (const x of d) s += x * x; const k = v / Math.sqrt(s / d.length || 1); for (let i = 0; i < d.length; i++) d[i] *= k; return d; };
// un motor: explosiones con su resonancia del escape, ninguna igual a la de antes. f0: explosiones por segundo
function motor({ f0, cil, res, seco, ruido, irreg, seg = 2.6 }) {
  const n = Math.round(f0 * seg / cil) * cil, per = FS / f0, L = Math.round(n * per), d = new Float32Array(L), cada = Array.from({ length: cil }, () => 1 + (azar() - 0.5) * irreg);
  for (let i = 0; i < n; i++) { const t0 = i * per + (azar() - 0.5) * per * 0.035, g = cada[i % cil] * (1 + (azar() - 0.5) * 0.18), N = Math.min(L, Math.round(FS * 0.075)); for (let k = 0; k < N; k++) { const t = k / FS; let v = 0; for (const [f, a, q] of res) v += a * Math.sin(TAU * f * t) * Math.exp(-t * q); v += (azar() * 2 - 1) * ruido * Math.exp(-t * 90) + seco * Math.sin(TAU * 2100 * t) * Math.exp(-t * 520); d[(Math.round(t0) + k + L) % L] += g * v * Math.min(1, k / 9); } }
  return nivela(d, 0.2);
}
const blanco = s => Float32Array.from({ length: Math.round(FS * s) }, () => azar() * 2 - 1);
function rosa(s, k = 1) { let a = 0, b = 0, c = 0; return bucle(nivela(blanco(s).map(w => { a = 0.997 * a + 0.0299 * w; b = 0.963 * b + 0.105 * w; c = 0.57 * c + 0.4 * w; return a * k + b + c + w * 0.12; }), 0.2)); }
function gotas(s, porS, f, q) { const d = blanco(s); for (let i = 0; i < d.length; i++) d[i] *= 0.012; for (let i = 0; i < s * porS; i++) { const t0 = Math.floor(azar() * d.length), F = f * (0.6 + azar() * 1.1), g = azar() ** 3; for (let k = 0; k < 500; k++) { const t = k / FS; d[(t0 + k) % d.length] += g * Math.sin(TAU * F * t) * Math.exp(-t * q); } } return bucle(nivela(d, 0.16)); }
const golpeS = (s, fn) => Float32Array.from({ length: Math.round(FS * s) }, (_, i) => fn(i / FS));
const HAZ = {
  gasolina: () => motor({ f0: 50, cil: 4, res: [[92, 1, 26], [185, 0.55, 34], [410, 0.2, 60], [900, 0.07, 110]], seco: 0.03, ruido: 0.1, irreg: 0.12 }), diesel: () => motor({ f0: 40, cil: 4, res: [[78, 1, 24], [160, 0.6, 36], [520, 0.28, 90], [1500, 0.2, 260]], seco: 0.24, ruido: 0.22, irreg: 0.24 }),
  grande: () => motor({ f0: 36, cil: 6, res: [[56, 1, 18], [118, 0.7, 26], [330, 0.3, 60], [1250, 0.16, 240]], seco: 0.2, ruido: 0.26, irreg: 0.2 }), moto: () => motor({ f0: 60, cil: 2, res: [[120, 1, 30], [260, 0.7, 40], [700, 0.34, 70], [1700, 0.14, 160]], seco: 0.06, ruido: 0.2, irreg: 0.5 }),
  rosa: () => rosa(4), blanco: () => bucle(nivela(blanco(3), 0.2)), lluvia: () => gotas(4, 900, 3200, 420), chapa: () => gotas(4, 150, 420, 130),
  clic: () => golpeS(0.03, t => Math.exp(-t * 420) * (Math.sin(TAU * 2300 * t) + 0.6 * Math.sin(TAU * 3900 * t)) * 0.5), clac: () => golpeS(0.035, t => Math.exp(-t * 340) * (Math.sin(TAU * 1500 * t) + 0.5 * Math.sin(TAU * 2700 * t)) * 0.42),
  paso1: () => { let a = 0; return golpeS(0.16, t => { a += ((azar() * 2 - 1) - a) * 0.34; return a * (Math.exp(-t * 70) + 0.5 * Math.exp(-(((t - 0.075) / 0.018) ** 2))) * 0.9 + Math.sin(TAU * 88 * t) * Math.exp(-t * 60) * 0.35; }); },
  paso2: () => { let a = 0; return golpeS(0.17, t => { a += ((azar() * 2 - 1) - a) * 0.26; return a * (Math.exp(-t * 62) + 0.42 * Math.exp(-(((t - 0.082) / 0.02) ** 2))) + Math.sin(TAU * 76 * t) * Math.exp(-t * 55) * 0.35; }); },
  golpe: () => { let a = 0; return golpeS(0.6, t => { a += ((azar() * 2 - 1) - a) * 0.5; return 0.9 * Math.sin(TAU * (62 - 30 * t) * t) * Math.exp(-t * 11) + a * Math.exp(-t * 24) * 0.8 + 0.18 * Math.sin(TAU * 740 * t) * Math.exp(-t * 30); }); },
  puerta: () => { let a = 0; return golpeS(0.35, t => { a += ((azar() * 2 - 1) - a) * 0.2; return 0.8 * Math.sin(TAU * 95 * t) * Math.exp(-t * 26) + a * Math.exp(-t * 60) + 0.25 * (t > 0.03 ? Math.sin(TAU * 1300 * t) * Math.exp(-(t - 0.03) * 150) : 0); }); },
  charco: () => { let a = 0, b = 0; return golpeS(0.55, t => { const w = azar() * 2 - 1; a += (w - a) * 0.22; b += (a - b) * 0.05; return (a - b) * 1.5 * Math.min(1, t * 45) * Math.exp(-t * 7.5) * (0.75 + 0.25 * Math.sin(t * 190 + 6 * Math.sin(t * 47))); }); },
  aire: () => golpeS(0.9, t => (azar() * 2 - 1) * 0.4 * Math.min(1, t * 60) * Math.exp(-t * 4.6)),
  claxon: () => golpeS(0.75, t => { const e = Math.min(1, t * 60) * Math.min(1, (0.75 - t) * 22); let v = 0; for (let k = 1; k < 9; k++) v += (Math.sin(TAU * 415 * k * t) + Math.sin(TAU * 502 * k * t)) / k ** 0.8; return v * e * 0.09; }),
  gong: () => golpeS(1.9, t => { let v = 0; for (const [a, k] of [[0, 1], [0.34, 0.85]]) { const u = t - a; if (u > 0) for (const [p, g, q] of [[1, 1, 2.6], [2.02, 0.6, 3.6], [2.99, 0.42, 5.5], [4.17, 0.25, 8], [5.4, 0.14, 13]]) v += k * g * Math.sin(TAU * 655 * p * u) * Math.exp(-u * q) * Math.min(1, u * 900); } return v * 0.27; }),
  silbato: () => golpeS(0.55, t => { const e = Math.min(1, t * 50) * Math.min(1, (0.55 - t) * 25); return e * (Math.sin(TAU * 2850 * t + 5 * Math.sin(TAU * 34 * t)) * 0.4 + (azar() * 2 - 1) * 0.05); }),
  pajaro: () => golpeS(0.5, t => { let v = 0; for (const [a, f] of [[0, 4100], [0.11, 4600], [0.2, 3900], [0.33, 4900]]) { const u = t - a; if (u > 0 && u < 0.07) v += Math.sin(TAU * (f + 900 * Math.sin(u * 60)) * u) * Math.sin(Math.PI * u / 0.07); } return v * 0.3; }),
};
// tipo → [motor, vueltas del trozo grabado, fuerza del motor, fuerza de las ruedas, tono]
const CLASE = { turismo: ['gasolina', 1500, 0.55, 1, 'turismo'], diesel: ['diesel', 1200, 0.62, 1, 'turismo'], furgo: ['diesel', 1200, 0.8, 1.15, 'furgo'], camion: ['grande', 720, 1.7, 1.9, 'camion'], bus: ['grande', 720, 1.45, 1.6, 'bus'], moto: ['moto', 3600, 1.15, 0.55, 'moto'], bici: [null, 1, 0, 0.12, null], tranvia: ['grande', 720, 1.0, 2.6, null] };
const claseDe = (c, id = 0) => { const t = c.tipo || 'turismo', n = typeof id === 'number' ? id : [...String(id)].reduce((s, q) => s + q.charCodeAt(0), 0); return t === 'tranvia' ? 'tranvia' : /^(bici|cicl|patin)/.test(t) ? 'bici' : /^(moto|ciclom)/.test(t) ? 'moto' : /bus|autocar/.test(t) ? 'bus' : /camion|rigido|bomb|gondola|hormig|grua/.test(t) ? 'camion' : /furgo|ambul|reparto/.test(t) ? 'furgo' : n % 5 < 2 ? 'diesel' : 'turismo'; };
const NOMBRE = { turismo: 'Coche', diesel: 'Coche', furgo: 'Furgoneta', camion: 'Camión', bus: 'Autobús', moto: 'Moto', bici: 'Bicicleta', tranvia: 'Tranvía' };
export const dondeEsta = r => { const g = Math.abs(r) * 180 / Math.PI; return g < 25 ? 'delante' : g > 155 ? 'detrás' : (r > 0 ? 'a la izquierda' : 'a la derecha') + (g < 65 ? ', delante' : g > 115 ? ', detrás' : ''); };
const VOCES = 8, OIDO = 1.0;      // vehículos a la vez

export function creaSonido({ alta = true, contexto = null } = {}) {
  const vol = { general: 0.8, yo: 0.8, trafico: 0.8, gente: 0.7, sirenas: 0.85, clima: 0.7, ciudad: 0.45 }, G = {}, B = {}; let c = contexto, listo = false, quiere = false, muerto = false, preparando = null, fallo = '';
  const cajaYo = {}; let yoS = null, V = [], SI = [], GE = [], CL = null, T = 0, tV = 0, tA = 0, ultPaso = null, ultInter = null, pasoG = 0, VX = 0, VY = 0, tPajaro = 4, turnoTapa = 0; const tapado = new Map(), vBus = new Map(), S = { avisosVisuales: [] };
  const pon = (p, v, tau = 0.06) => { if (Number.isFinite(v)) p.setTargetAtTime(v, c.currentTime, tau); };
  const gan = (v, a) => { const g = c.createGain(); g.gain.value = v; if (a) g.connect(a); return g; }, fil = (tipo, f, q, a) => { const b = c.createBiquadFilter(); b.type = tipo; b.frequency.value = f; b.Q.value = q; if (a) b.connect(a); return b; };
  const son = (n, a, rep = true) => { const s = c.createBufferSource(); s.buffer = B[n]; s.loop = rep; s.connect(a); s.start(0, rep ? azar() * B[n].duration : 0); return s; };
  const panner = a => { const p = c.createPanner(); p.panningModel = alta ? 'HRTF' : 'equalpower'; p.distanceModel = 'linear'; p.rolloffFactor = 0; p.connect(a); return p; };      // la distancia la llevamos nosotros: así entran también los edificios
  const sitio = (p, x, y, z) => { if (p.positionX) { const t = c.currentTime; p.positionX.setTargetAtTime(x, t, 0.03); p.positionY.setTargetAtTime(z, t, 0.03); p.positionZ.setTargetAtTime(-y, t, 0.03); } else p.setPosition(x, z, -y); };
  const respira = () => new Promise(r => setTimeout(r, 0));
  async function prepara() {      // los trozos se calculan de uno en uno, sin parar la página
    if (preparando) return preparando; return preparando = (async () => {
      const A = globalThis.AudioContext || globalThis.webkitAudioContext; if (!c) { if (!A) throw Error('este navegador no tiene sonido'); c = new A({ latencyHint: 'interactive' }); }
      for (const k in HAZ) { if (muerto) return; const d = HAZ[k](), b = c.createBuffer(1, d.length, FS); b.copyToChannel(d, 0); B[k] = b; if (!contexto) await respira(); }
      const final = c.createDynamicsCompressor(); final.threshold.value = -10; final.ratio.value = 8; final.attack.value = 0.004; final.release.value = 0.2; final.connect(c.destination); G.general = gan(0, gan(1.9, final)); for (const [k] of GRUPOS) if (k !== 'general') G[k] = gan(vol[k], G.general);
      montaYo(); montaVoces(); montaClima(); listo = true;
    })().catch(e => { fallo = e.message; console.info('sonido:', e.message); });
  }

  // ---------- el vehículo propio ----------
  function montaYo() {
    const y = yoS = { bus: gan(1, G.yo), clase: '', m: null }; y.corte = fil('lowpass', 900, 0.4, y.bus); y.gM = gan(0, y.corte); y.gR = gan(0, y.bus); y.fR = fil('lowpass', 500, 0.3, y.gR); y.rod = son('rosa', y.fR); y.gG = gan(0, y.bus); y.fG = fil('bandpass', 1000, 0.8, y.gG); y.grano = son('blanco', y.fG);
    y.gV = gan(0, y.bus); y.vie = son('rosa', fil('bandpass', 420, 0.5, y.gV)); y.gA = gan(0, y.bus); y.agu = son('blanco', fil('highpass', 2400, 0.4, y.gA)); y.gF = gan(0, y.bus); y.fre = son('blanco', fil('bandpass', 1700, 2.5, y.gF));
    y.gC = gan(0, y.bus); y.ch = [[820, 1], [1240, 0.5], [1660, 0.28]].map(([f, v]) => { const o = c.createOscillator(); o.type = 'triangle'; o.frequency.value = f; o.connect(gan(v, y.gC)); o.start(); return o; }); y.gCr = gan(0, y.bus); son('blanco', fil('bandpass', 2300, 1.2, y.gCr));      // el chirrido de las ruedas
  }
  function pasoYo(dt, o) {
    const y = yoS, q = o.yo || {}, modo = q.modo, conMotor = modo === 'coche' || q.tipo && modo !== 'bici' && modo !== 'andar' && modo !== 'vuelo', cl = conMotor ? claseDe({ tipo: q.tipo || 'turismo' }, 3) : modo === 'bici' ? 'bici' : '', v = Math.abs(q.v || 0), k = v * 3.6, de = o.dentro && cl !== 'moto' && cl !== 'bici';
    if (cl !== y.clase) { if (y.m) { const m = y.m; pon(y.gM.gain, 0, 0.05); setTimeout(() => { try { m.stop(); } catch (e) { /* ya parado */ } }, 200); y.m = null; } y.clase = cl; const C = CLASE[cl]; if (C && C[0]) y.m = son(C[0], y.gM); }
    const C = CLASE[cl]; if (C && C[4]) { const G2 = cajaYo[C[4]] ||= creaCaja(C[4]); G2.paso(dt, q.v || 0, q.a || 0); if (y.m) { pon(y.m.playbackRate, lim(G2.rpm / C[1], 0.3, 4), 0.03); const f = 0.35 + 0.65 * G2.carga; pon(y.gM.gain, C[2] * (de ? 0.34 : 0.5) * (0.45 + 0.55 * f) * (0.75 + 0.5 * G2.rpm / G2.C.tope), 0.05); pon(y.corte.frequency, (de ? 330 : 1500) + (de ? 620 : 4200) * f * (0.4 + G2.rpm / G2.C.tope), 0.06); } } else pon(y.gM.gain, 0);
    const ru = C ? C[3] : 0, r = lim(k / 90, 0, 1.4); pon(y.gR.gain, ru * (de ? 0.55 : 0.32) * r ** 1.3); pon(y.fR.frequency, (de ? 170 : 420) + (de ? 330 : 1500) * r); pon(y.gG.gain, ru * (de ? 0.05 : 0.16) * r ** 1.2 * (cl === 'bici' ? 3 : 1)); pon(y.fG.frequency, 700 + 500 * r); pon(y.gV.gain, lim((k - (cl === 'moto' || cl === 'bici' ? 12 : 45)) / 90, 0, 1) * (cl === 'moto' ? 0.6 : 0.3)); pon(y.gA.gain, (C ? 1 : 0) * (o.mojado || 0) * r ** 1.1 * (de ? 0.1 : 0.3));
    const fr = C && q.freno && v > 0.6 ? lim(-(q.a || 0) / 7, 0.1, 1) : 0, pat = C && cl !== 'bici' ? lim((-(q.a || 0) - 6.2) / 2, 0, 1) * lim(v / 3, 0, 1) * (1 - 0.6 * (o.mojado || 0)) : 0; pon(y.gF.gain, 0.05 * fr * lim(1.4 - v / 14, 0.2, 1) * (de ? 0.5 : 1), 0.08); pon(y.gC.gain, pat * 0.055, 0.03); pon(y.gCr.gain, pat * 0.12, 0.03); y.ch.forEach((x, i) => pon(x.frequency, [820, 1240, 1660][i] * (0.86 + 0.1 * lim(v / 14, 0, 1) + 0.02 * Math.sin(T * 31 + i)), 0.04));
    if (C && q.inter) { const f = performance.now() / 1000 * 1.5 % 1 < 0.5; if (f !== ultInter) { ultInter = f; suelta(f ? 'clic' : 'clac', G.yo, de ? 0.5 : 0.12); } } else ultInter = null;      // el mismo compás que el testigo del cuadro
    if (modo === 'andar' && v > 0.25) { const L = v > 3 ? 1.15 : 0.74, n = Math.floor((q.pasos || 0) / L); if (ultPaso != null && n !== ultPaso) suelta(n % 2 ? 'paso1' : 'paso2', G.yo, (v > 3 ? 0.42 : 0.26) * (0.85 + 0.3 * azar()), 0.92 + 0.16 * azar()); ultPaso = n; } else ultPaso = null;
    if (q.golpe) suelta('golpe', G.yo, lim(q.golpe / 30, 0.25, 1));
  }
  function suelta(n, a, v = 1, tono = 1) { if (!B[n]) return; const s = c.createBufferSource(), g = gan(v, a); s.buffer = B[n]; s.playbackRate.value = tono; s.connect(g); s.start(); s.onended = () => g.disconnect(); }

  // ---------- los demás: ocho voces que se reparten los que más se oyen ----------
  function montaVoces() {
    for (let i = 0; i < VOCES; i++) { const v = { id: null, clase: '', m: null, sal: 0 }; v.pan = panner(G.trafico); v.f = fil('lowpass', 8000, 0.3, v.pan); v.g = gan(0, v.f); v.gM = gan(0, v.g); v.gR = gan(0, v.g); v.fR = fil('bandpass', 900, 0.45, v.gR); v.r = son('rosa', v.fR); v.gA = gan(0, v.g); v.a = son('blanco', fil('highpass', 2600, 0.4, v.gA)); V.push(v); }
    for (let i = 0; i < 2; i++) { const s = { id: null, pan: panner(G.sirenas) }; s.f = fil('lowpass', 6000, 0.3, s.pan); s.g = gan(0, s.f); s.o = c.createOscillator(); s.o.type = 'sawtooth'; s.o.frequency.value = 700; const b = fil('bandpass', 1300, 0.7, s.g); s.o.connect(b); s.o.start(); SI.push(s); }
    for (let i = 0; i < 2; i++) { const g = { id: null, pan: panner(G.gente), fase: 0 }; GE.push(g); }
  }
  const oye = (c0, d) => 1 / (1 + (d / 7) ** 1.7);
  function reparte(o) {      // quién se oye, de más a menos
    const e = o.cam, L = [], vivos = new Set();
    for (const q of o.coches || []) { const dx = q.x - e.x, dy = q.y - e.y, d = Math.hypot(dx, dy); if (d > (q.sirena ? 420 : 110)) continue; const id = q.id ?? q; vivos.add(id); const cl = claseDe(q, id), t = tapado.get(id) ?? { v: d < 14 ? 0 : 0.7, m: d < 14 ? 0 : 0.7 }; tapado.set(id, t);
      if (q.oculto && t.m > 0.35) continue; const C = CLASE[cl], k = Math.abs(q.v || 0) * 3.6; let n = oye(q, d) * (C[2] * 0.6 * (k < 1 ? 0.45 : 1) + C[3] * lim(k / 50, 0, 1.3)) * (1 - 0.86 * t.v); if (t.v > 0.8 && d > 26) n *= lim(1 - (d - 26) / 14, 0, 1); n *= lim((110 - d) / 25, 0, 1); L.push({ q, id, cl, d, dx, dy, t, n, sir: q.sirena ? lim(1 - d / 420, 0, 1) ** 2 * (1 - 0.6 * t.v) : 0 }); }
    for (const id of tapado.keys()) if (!vivos.has(id)) { tapado.delete(id); vBus.delete(id); }
    if (o.tapa && L.length) { const l = L.filter(x => x.d > 3).sort((a, b) => a.d - b.d); for (let i = 0; i < 2 && l.length; i++) { const x = l[turnoTapa++ % l.length]; let r = 0; try { r = o.tapa(e.x, e.y, x.q.x, x.q.y) || 0; } catch (z) { r = 0; } x.t.m = lim(+r, 0, 1); } }      // dos por imagen: mirar si hay un edificio en medio cuesta
    for (const x of L) if (!o.tapa) x.t.m = 0; return L.sort((a, b) => b.n - a.n);
  }
  function pasoVoces(dt, o, L) {
    const e = o.cam, de = o.dentro ? 0.42 : 1, quien = L.filter(x => x.n > 0.012).slice(0, VOCES), hay = new Map(quien.map(x => [x.id, x]));
    for (const v of V) if (v.id != null && !hay.has(v.id)) { pon(v.g.gain, 0, 0.12); v.sal += dt; if (v.sal > 0.4) { if (v.m) { try { v.m.stop(); } catch (z) { /* parado */ } v.m = null; } v.id = null; } }
    for (const x of quien) {
      let v = V.find(q => q.id === x.id); if (!v) { v = V.find(q => q.id == null); if (!v) continue; v.id = x.id; v.sal = 0; v.clase = x.cl; const C = CLASE[x.cl]; v.caja = C[4] ? creaCaja(C[4]) : null; if (C[0]) { v.m = son(C[0], v.gM); v.m.playbackRate.value = 0.7; } sitio(v.pan, x.q.x, x.q.y, (x.q.z || 0) + 0.8); }
      v.sal = 0; const C = CLASE[x.cl], q = x.q, vv = q.v || 0, k = Math.abs(vv) * 3.6, vr = x.d > 1 ? ((Math.cos(q.h) * vv - VX) * x.dx + (Math.sin(q.h) * vv - VY) * x.dy) / x.d : 0, dop = lim(343 / (343 + vr), 0.85, 1.2);
      if (v.caja) { v.caja.paso(dt, vv, q.ac ?? q.a ?? 0); if (v.m) pon(v.m.playbackRate, lim(v.caja.rpm / C[1] * dop, 0.3, 4), 0.05); pon(v.gM.gain, C[2] * (0.4 + 0.6 * v.caja.carga)); } else if (x.cl === 'tranvia' && v.m) { const g = lim((q.ac || 0), 0, 1); pon(v.m.playbackRate, (0.92 + 0.34 * g) * dop, 0.6); pon(v.gM.gain, C[2] * (0.34 + 0.5 * g), 0.4); } const r = lim(k / 60, 0, 1.5); pon(v.gR.gain, C[3] * 0.75 * r ** 1.15); pon(v.fR.frequency, (620 + 420 * r) * dop); pon(v.gA.gain, (o.mojado || 0) * 0.45 * r);
      x.t.v += (x.t.m - x.t.v) * (1 - Math.exp(-dt * 3.2)); pon(v.g.gain, OIDO * de * x.n / (C[2] * 0.6 * (k < 1 ? 0.45 : 1) + C[3] * lim(k / 50, 0, 1.3) || 1) * 1.15, 0.08); pon(v.f.frequency, Math.min(o.dentro ? 900 : 12000, 14000 / (1 + x.d / 22)) * (1 - 0.93 * x.t.v) + 260, 0.1); sitio(v.pan, q.x, q.y, (q.z || 0) + 0.8);
      if (x.cl === 'bus' || x.cl === 'tranvia') { const a = vBus.get(x.id); if (a > 1 && k < 0.5) una('aire', { x: q.x, y: q.y, z: 1, v: 0.7, tapa: x.t.v }); vBus.set(x.id, k < 0.5 ? 0 : k > 5 ? k : a || 0); }
    }
    const sir = L.filter(x => x.sir > 0.002).sort((a, b) => b.sir - a.sir).slice(0, 2);
    for (const s of SI) { const x = sir.find(q => q.id === s.id) || (sir.find(q => !SI.some(z => z.id === q.id)) || null); if (!x) { pon(s.g.gain, 0, 0.15); s.id = null; continue; } s.id = x.id; const vv = x.q.v || 0, vr = x.d > 1 ? (Math.cos(x.q.h) * vv * x.dx + Math.sin(x.q.h) * vv * x.dy) / x.d : 0, dop = 343 / (343 + vr), f = T % 8 < 5 ? 640 + 760 * (0.5 - 0.5 * Math.cos(TAU * T / 2.5)) : 720 + 640 * (0.5 - 0.5 * Math.cos(TAU * T * 3.1)); pon(s.o.frequency, f * dop, 0.02); pon(s.g.gain, x.sir * 0.55 * (o.dentro ? 0.5 : 1), 0.1); pon(s.f.frequency, (o.dentro ? 1500 : 6500) * (1 - 0.8 * x.t.v) + 300, 0.1); sitio(s.pan, x.q.x, x.q.y, 2); }      // dos tonos que se alternan, como las electrónicas
  }
  function pasoGente(dt, o) {      // pasos: solo a la vista, cerca y con las ventanillas fuera de por medio
    const e = o.cam, L = o.dentro ? [] : (o.gente || []).map(p => ({ p, d: Math.hypot(p.x - e.x, p.y - e.y) })).filter(x => x.d < 11 && !x.p.oculto && Math.abs(x.p.v || 0) > 0.3).sort((a, b) => a.d - b.d).slice(0, 2);
    L.forEach((x, i) => { const g = GE[i]; if ((pasoG = (pasoG + 1) % 20) === 0 || x.tapa == null) x.tapa = o.tapa ? o.tapa(e.x, e.y, x.p.x, x.p.y) : 0; g.fase += Math.abs(x.p.v) * dt / 0.72; if (g.fase >= 1) { g.fase %= 1; if (x.tapa < 0.4) { sitio(g.pan, x.p.x, x.p.y, 0.1 + (x.p.z || 0)); suelta(azar() < 0.5 ? 'paso1' : 'paso2', g.pan, 0.3 * lim(1 - x.d / 11, 0, 1) ** 1.4, 0.9 + 0.2 * azar()); } } }); return L;
  }

  // ---------- la lluvia y el fondo de la calle ----------
  function montaClima() { CL = { g: gan(0, G.clima), gc: gan(0, G.clima), m: gan(0, G.ciudad) }; CL.f = fil('lowpass', 9000, 0.3, CL.g); son('lluvia', CL.f); son('chapa', fil('lowpass', 1500, 0.4, CL.gc)); CL.fm = fil('lowpass', 240, 0.3, CL.m); son('rosa', CL.fm); }
  function pasoClima(dt, o) {
    const l = o.lluvia || 0, de = o.dentro && o.yo?.tipo !== 'moto', vue = o.yo?.modo === 'vuelo', alto = vue ? lim(1 - (o.cam.alto ?? o.cam.z ?? 0) / 220, 0, 1) : 1; pon(CL.g.gain, l ** 0.7 * (de ? 0.22 : 0.62) * alto, 0.25); pon(CL.f.frequency, de ? 900 : 9000, 0.1); pon(CL.gc.gain, de ? l ** 0.8 * 0.75 : 0, 0.15); pon(CL.m.gain, (de ? 0.1 : 0.34) * (o.noche > 0.6 ? 0.5 : 1) * (0.35 + 0.65 * alto), 0.4);
    tPajaro -= dt; if (tPajaro < 0) { tPajaro = 3 + azar() * 9; if (!de && !vue && !(o.noche > 0.4) && l < 0.05) { const a = azar() * TAU; una('pajaro', { x: o.cam.x + Math.cos(a) * 14, y: o.cam.y + Math.sin(a) * 14, z: (o.cam.z || 0) + 5, v: 0.16, grupo: 'ciudad' }); } }
  }
  function una(n, q = {}) { if (!listo || !quiere || !B[n]) return false; if (q.x == null) { suelta(n, G.yo, q.v ?? 0.7); return true; } const p = panner(G[q.grupo || (n === 'silbato' ? 'gente' : 'trafico')]), d = Math.hypot(q.x - S.cam.x, q.y - S.cam.y), s = c.createBufferSource(), f = fil('lowpass', (14000 / (1 + d / 25)) * (1 - 0.9 * (q.tapa || 0)) * (S.dentro ? 0.2 : 1) + 250, 0.3, p), g = gan((q.v ?? 1) / (1 + (d / 12) ** 1.6) * (n === 'pajaro' ? 2 : 1) * (S.dentro ? 0.5 : 1), f); sitio(p, q.x, q.y, q.z ?? 1); s.buffer = B[n]; s.connect(g); s.start(); s.onended = () => p.disconnect(); return true; }

  // ---------- lo mismo, para verlo ----------
  function avisos(o, L, ge) {
    const e = o.cam, h = o.yo && o.yo.modo !== 'vuelo' && o.dentro ? o.yo.h : e.h ?? o.yo?.h ?? 0, r = [];
    for (const x of L) { const n = Math.max(x.n, x.sir); if (n < (x.sir ? 0.01 : 0.075)) continue; const vv = x.q.v || 0, vr = x.d > 1 ? ((Math.cos(x.q.h) * vv - VX) * x.dx + (Math.sin(x.q.h) * vv - VY) * x.dy) / x.d : 0, ru = wrap(Math.atan2(x.dy, x.dx) - h), t = x.sir ? 'sirena' : x.cl === 'diesel' ? 'turismo' : x.cl, D = Math.round(x.d / 5) * 5 || 3; if (x.sir && x.t.v > 0.6) { r.push({ id: x.id, tipo: t, texto: 'Sirena cerca, sin ver de dónde', rumbo: null, donde: 'sin verse', dist: null, nivel: lim(n * 1.6, 0, 1), acerca: vr < -0.8 }); continue; } r.push({ id: x.id, tipo: t, texto: `${x.sir ? 'Sirena' : NOMBRE[x.cl]} ${dondeEsta(ru)}, a unos ${D} m${vr < -0.8 ? ', se acerca' : vr > 0.8 ? ', se aleja' : ''}`, rumbo: ru, donde: dondeEsta(ru), dist: x.d, nivel: lim(n * 1.6, 0, 1), acerca: vr < -0.8 }); }
    for (const x of ge) { const ru = wrap(Math.atan2(x.p.y - e.y, x.p.x - e.x) - h); r.push({ id: 'p' + (x.p.id ?? Math.round(x.p.x)), tipo: 'pasos', texto: 'Pasos ' + dondeEsta(ru), rumbo: ru, donde: dondeEsta(ru), dist: x.d, nivel: 0.3 * (1 - x.d / 11), acerca: false }); }
    if (o.yo?.inter) r.push({ id: 'inter', tipo: 'intermitente', texto: o.yo.inter === 'emerg' ? 'Suenan tus luces de emergencia' : 'Suena tu intermitente', rumbo: o.yo.inter === 'izq' ? 0.6 : o.yo.inter === 'der' ? -0.6 : 0, donde: 'en tu vehículo', dist: 0, nivel: 0.3, acerca: false });
    if (o.lluvia > 0.05) r.push({ id: 'lluvia', tipo: 'lluvia', texto: 'Llueve', rumbo: null, donde: 'alrededor', dist: null, nivel: 0.2 + 0.5 * o.lluvia, acerca: false });
    S.avisosVisuales = r.sort((a, b) => (b.tipo === 'sirena') - (a.tipo === 'sirena') || b.nivel - a.nivel).slice(0, 8);
  }

  let geUlt = [];
  Object.defineProperties(S, Object.getOwnPropertyDescriptors({
    cam: { x: 0, y: 0, z: 0, h: 0 }, dentro: false, una, dondeEsta,
    get activo() { return quiere && listo && !fallo; }, get fallo() { return fallo; }, get suenan() { return V.filter(v => v.id != null).length; }, get contexto() { return c; },
    async activa(si) { quiere = !!si; if (muerto) return false; if (si) { const p = prepara(); if (c && c.state === 'suspended' && !contexto) c.resume().catch(() => {}); await p; if (fallo || muerto) return false; if (c.state === 'suspended' && !contexto) await c.resume().catch(() => {}); } if (listo && G.general) pon(G.general.gain, quiere ? vol.general : 0, 0.12); if (!si && c && !contexto) setTimeout(() => { if (!quiere && c && c.state === 'running') c.suspend().catch(() => {}); }, 700); return S.activo; },
    ponVolumen(k, v) { if (!(k in vol)) return; vol[k] = lim(+v || 0, 0, 1); if (listo) pon(G[k].gain, k === 'general' && !quiere ? 0 : vol[k], 0.05); }, volumen: k => vol[k],
    paso(dt, o) {
      if (muerto || !o || !o.cam) return; dt = lim(dt, 0, 0.1); T += dt; S.cam = o.cam; S.dentro = !!o.dentro; VX = Math.cos(o.yo?.h || 0) * (o.yo?.v || 0); VY = Math.sin(o.yo?.h || 0) * (o.yo?.v || 0);
      const suena = quiere && listo && !fallo; tV += dt; tA += dt; if (suena) pasoYo(dt, o);
      if (tV > 0.045) {      // unas veinte veces por segundo basta: el oído no nota más
        const L = reparte(o); if (suena) { const h = o.cam.h || 0, l = c.listener; if (l.forwardX) { const t = c.currentTime; for (const [p, v] of [[l.positionX, o.cam.x], [l.positionY, o.cam.z || 0], [l.positionZ, -o.cam.y], [l.forwardX, Math.cos(h)], [l.forwardY, 0], [l.forwardZ, -Math.sin(h)], [l.upX, 0], [l.upY, 1], [l.upZ, 0]]) p.setTargetAtTime(v, t, 0.03); } else { l.setPosition(o.cam.x, o.cam.z || 0, -o.cam.y); l.setOrientation(Math.cos(h), 0, -Math.sin(h), 0, 1, 0); }
          pasoVoces(tV, o, L); geUlt = pasoGente(tV, o); pasoClima(tV, o); } else { for (const x of L) x.t.v += (x.t.m - x.t.v) * (1 - Math.exp(-tV * 3.2)); geUlt = o.dentro ? [] : (o.gente || []).map(p => ({ p, d: Math.hypot(p.x - o.cam.x, p.y - o.cam.y) })).filter(x => x.d < 11 && !x.p.oculto && Math.abs(x.p.v || 0) > 0.3 && !(o.tapa && o.tapa(o.cam.x, o.cam.y, x.p.x, x.p.y) > 0.4)).slice(0, 2); }
        tV = 0; if (tA > 0.2) { tA = 0; avisos(o, L, geUlt); } }
    },
    libera() { muerto = true; quiere = false; if (c && !contexto) { const x = c; c = null; x.close().catch(() => {}); } V = []; SI = []; GE = []; },
  }));
  return S;
}

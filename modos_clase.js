// modos_clase.js — los modos de clase de la sala: «Aquí hay 5 fallos» (este archivo), «¿Dónde estaba el error?» (modo_error.js), «El mismo accidente, visto por todos»
// (modo_vistas.js), «Fallos encadenados» (modo_cadena.js) y «Primera mirada» (modo_mirada.js). Los abre sala.js, desde la pestaña «Jugar» y desde el mando del profesor.
// La lista de fallos es solo del profesor: sale en su mando (mando_modos.js) o en la chuleta (otra ventana de este navegador). Nunca pasa por el canal de los alumnos,
// ni se escribe en la pantalla antes de tiempo.
import { FALLOS, buscaFallos, escenaDe, segundo } from './datos_fallos.js?v=c841c89929';
import { REVISIONES, vueltaEn, segundoDesde, dura } from './datos_revision.js?v=c841c89929';      // «Antes de un viaje»: el mismo juego, dando la vuelta a un coche parado
import { creaCamara } from './camara_modos.js?v=c841c89929';
import { creaAtrezo } from './atrezo_fallos.js?v=c841c89929';
import { creaError } from './modo_error.js?v=c841c89929';
import { creaVistas } from './modo_vistas.js?v=c841c89929';
import { creaCadena } from './modo_cadena.js?v=c841c89929';
import { creaMirada } from './modo_mirada.js?v=c841c89929';
import { creaTarjetas } from './modo_tarjetas.js?v=c841c89929';
const ESTILO = `
#mBarra { position: absolute; left: 50%; bottom: 2.4vh; transform: translateX(-50%); display: flex; gap: 10px; align-items: center; padding: 10px 14px; border-radius: 16px; background: rgba(12,16,21,.82); pointer-events: auto; max-width: 96vw; }
#mBarra button, .mBot { font: 600 clamp(15px, 1.15vw, 21px) "Segoe UI", system-ui, sans-serif; padding: .55em .9em; border-radius: 10px; border: 1px solid #4a5560; background: #26303a; color: #fff; white-space: nowrap; pointer-events: auto; cursor: pointer; } #mBarra button.on { background: #6fb0ff; color: #0c1420; border-color: #6fb0ff; } .mBot.ya, #mBarra button.ya { background: #2e9d57; border-color: #2e9d57; }
#mBarra input[type=range] { width: clamp(120px, 17vw, 320px); accent-color: #ffb224; } #mBarra .sep { width: 1px; height: 28px; background: rgba(255,255,255,.2); } #mBarra[hidden], #mCinta[hidden], #mTar[hidden], #mGrande[hidden], #mLupa[hidden], #mVel[hidden] { display: none; }
#mCab { position: absolute; left: 50%; top: 2.2vh; transform: translateX(-50%); display: grid; justify-items: center; gap: 1vh; } #mCab > div { display: flex; gap: 1em; align-items: center; padding: .35em 1em .42em; border-radius: 40px; background: rgba(12,16,21,.84); font-weight: 700; font-size: clamp(24px, 2.7vw, 52px); white-space: nowrap; } #mCab .p { display: flex; gap: .3em; } #mCab .p i { width: .62em; height: .62em; border-radius: 50%; background: rgba(255,255,255,.2); } #mCab .p i.ok { background: #ffb224; } #mCab[hidden] { display: none; }
#mCinta { display: flex; flex-wrap: wrap; gap: .5em; justify-content: center; max-width: 88vw; font-size: clamp(17px, 1.6vw, 30px); font-weight: 600; } #mCinta span { background: #ffb224; color: #14100a; padding: .22em .75em .3em; border-radius: 9px; }
#mTar { position: absolute; left: 50%; bottom: 11.5vh; transform: translateX(-50%); width: max-content; max-width: min(1250px, 90vw); padding: 1.5vh 1.5em 1.9vh; border-radius: 18px; background: rgba(12,16,21,.9); border-left: 9px solid #ffb224; font-size: clamp(20px, 2vw, 38px); line-height: 1.25; text-wrap: balance; } #mTar.bien { border-color: #3fc06f; } #mTar small { display: block; font-size: .62em; font-weight: 600; color: #ffb224; margin-bottom: .1em; } #mTar.bien small { color: #5fd38a; } #mTar strong { display: block; font-size: 1.45em; line-height: 1.12; margin-bottom: .18em; } #mTar .nor { display: block; font-size: .5em; color: #aeb8c2; margin-top: .5em; }
#mGrande { position: absolute; left: 50%; top: 40%; transform: translate(-50%, -50%); padding: .35em .9em .45em; border-radius: 20px; background: rgba(12,16,21,.86); font-weight: 700; font-size: clamp(38px, 5vw, 96px); text-align: center; line-height: 1.05; max-width: 90vw; } #mGrande small { display: block; font-size: .42em; font-weight: 600; color: #c9d2da; margin-top: .3em; }
#mVel { position: absolute; right: 22px; top: 9.5vh; border: 4px solid transparent; padding: .1em .5em .16em; border-radius: 14px; background: rgba(12,16,21,.82); font-size: clamp(28px, 3vw, 56px); font-weight: 700; font-variant-numeric: tabular-nums; } #mVel.ojo { border-color: #ffb224; transform: scale(1.35); transform-origin: 100% 0; } #mVel { transition: transform .3s; } #mVel small { font-size: .5em; font-weight: 600; color: #c3ccd5; }
#mLupa { position: absolute; left: 4vw; top: 17vh; width: min(30vw, 440px); padding: 12px 14px 10px; border-radius: 16px; background: rgba(12,16,21,.9); text-align: center; font-size: clamp(15px, 1.2vw, 23px); font-weight: 600; } #mLupa svg { width: 100%; display: block; }
body.enJuego #rotulos.mSin { display: none; }`;
// El dibujo de la rueda, de cerca y en corte: con dibujo o lisa. Sin letras mientras se adivina.
const corte = (x, h, t, c) => { let s = `<path d="M${x} 46h132v62H${x}z" fill="#4a4f57"/>`; for (let i = 0; i < 4; i++) s += `<path d="M${x + 13 + i * 30} ${109 - h}h15v${h}h-15z" fill="#10151b"/>`; return s + `<path d="M${x} 109h132" stroke="#9aa4ae" stroke-width="5"/>` + (t ? `<text x="${x + 66}" y="34" fill="${c}" font-size="19" font-weight="700" text-anchor="middle" font-family="Segoe UI, sans-serif">${t}</text>` : ''); };
const lupaRueda = (bien, dice) => (dice ? `<svg viewBox="0 0 320 124">${corte(14, bien ? 40 : 6, bien ? 'La de A' : 'La de A: lisa', bien ? '#5fd38a' : '#ffb224')}${corte(174, bien ? 9 : 40, bien ? 'Mínimo legal' : 'Con dibujo', '#c3ccd5')}</svg>` : `<svg viewBox="0 0 160 124">${corte(14, 6)}</svg>`);

export function creaModos(X) {      // X: lo que presta sala.js
  const { v, el, espera, jd } = X, E = v.E; document.head.append(el('style', { textContent: ESTILO }));
  const capa = el('div', { id: 'mCapa' }), cab = el('div', { id: 'mCab', hidden: true }), cinta = el('div', { id: 'mCinta', hidden: true }), tar = el('div', { id: 'mTar', hidden: true }), barra = el('div', { id: 'mBarra', hidden: true }), grande = el('div', { id: 'mGrande', hidden: true }), vel = el('div', { id: 'mVel', hidden: true }), lupa = el('div', { id: 'mLupa', hidden: true });
  capa.style.cssText = 'position:absolute;inset:0;pointer-events:none'; capa.append(cab, tar, grande, vel, lupa, barra); jd.prepend(capa);
  let metros0 = null; const C = creaCamara(v, capa), Z = creaAtrezo(v), prestadas = []; let S = null;      // S: lo que está en marcha; { modo, … }
  const boton = (t, f, c = '') => el('button', { textContent: t, onclick: f, class: c }), rotulos = document.querySelector('#rotulos');

  // ---------- lo común a los cuatro modos ----------
  const K = {
    ...X, C, Z, tar, cab, grande, barra, boton, capa,
    // montar una escena que no está en la lista (se quita al salir). limpia: sin nombres, zonas ni caminos que ayuden
    presta(esc) { const i = v.ESCENAS.findIndex(e => e.id === esc.id); if (i >= 0) v.ESCENAS[i] = esc; else { v.ESCENAS.push(esc); } if (!prestadas.includes(esc.id)) prestadas.push(esc.id); },
    pon(id, i, { limpia = false, zonas = false } = {}) { C.suelta(); Z.quita(); metros0 ||= { x: E.metros }; E.metros = 'no'; /* las bandas de la frenada, aquí, estorban */ X.pon(id, i); E.zonasAMano = true; for (const a of E.sim.actores) { const d = v.D(a.d.id); d.zonas = zonas && a.d.id === E.esc.yo; d.ruta = false; d.nombre = !limpia; } if (rotulos) rotulos.classList.toggle('mSin', limpia); Z.pon(E.esc.variantes[E.iVar]); },
    tarjeta(t, { num = '', txt = '', norma = '', bien = false } = {}) { tar.className = bien ? 'bien' : ''; tar.replaceChildren(...[num ? el('small', { textContent: num }) : null, t ? el('strong', { textContent: t }) : null, txt || null, norma ? el('span', { class: 'nor', textContent: norma }) : null].filter(Boolean)); tar.hidden = false; },
    grita(t, s = '') { grande.replaceChildren(t, ...(s ? [el('small', { textContent: s })] : [])); grande.hidden = false; }, calla() { grande.hidden = tar.hidden = lupa.hidden = true; },
    cabeza(...h) { cab.replaceChildren(...h.filter(Boolean)); cab.hidden = !h.length; },
    kmh(si) { vel.hidden = !si; }, golpe: () => { const c = E.sim.eventos.find(q => q.tipo === 'choque'); return c ? c.t : null; },
    // deja correr la escena hasta t. ritmo: velocidad. corta(): si devuelve true, se para ahí
    async rueda(n, t, ritmo = 1, corta) { E.vel = ritmo; E.play = true; const t0 = performance.now(), tope = Math.min(t, E.sim.dur); let gasto = 0, ant = t0; while (n === X.corre()) { const ya = performance.now(); if (E.play) gasto += ya - ant; ant = ya; if (E.t >= tope - 0.001 || (corta && corta()) || gasto > 90000) break; if (!E.play && !S.quieto) { if (E.t >= tope - 0.05) break; E.play = true; } await espera(0.02); } if (n !== X.corre()) return false; E.play = false; E.vel = 1; if (E.t > tope) E.t = tope; return true; },
    // lleva el tiempo de donde está a t en dur segundos, suave (para volver atrás a la vista)
    async lleva(n, t, dur) { const a = E.t, t0 = performance.now(); E.play = false; for (;;) { const k = Math.min(1, (performance.now() - t0) / 1000 / dur); if (n !== X.corre()) return false; E.t = a + (t - a) * (k * k * (3 - 2 * k)); if (k >= 1) return true; await espera(0.012); } },
    // espera s segundos, o a que pulsen siguiente (1) o anterior (-1). Con «Seguir solo» apagado, o en pausa, espera siempre
    aguanta(n, s) { return new Promise(r => { const t0 = performance.now(); let ya = false, queda = s; const fin = q => { if (ya) return; ya = true; clearInterval(i); K.salta = null; r(n === X.corre() ? q : 0); }; let ant = t0; const i = setInterval(() => { const h = performance.now(); if ((!S || !S.quieto) && !v.preparando) queda -= Math.min(0.12, (h - ant) / 1000); ant = h; if (n !== X.corre()) fin(0); else if (queda <= 0) fin(1); }, 50); K.salta = q => fin(q); }); },
    arranca: () => arranca(), salta: null, get S() { return S; }, empieza(s) { const n = X.empieza(); S = s; return n; }, avisaMando() { pintaChuleta(); },
  };
  let reloj = 0; const tic = () => { if (!S) { reloj = 0; return; } reloj = requestAnimationFrame(tic); if (!vel.hidden && E.sim) { const a = E.sim.actores.find(q => q.d.id === E.esc.yo); vel.innerHTML = `${Math.round(Math.abs(v.estado(E.sim, a, E.t).v) * 3.6)} <small>km/h</small>`; } if (S.tic) S.tic(); };
  const arranca = () => { if (!reloj) reloj = requestAnimationFrame(tic); };
  // Lo llama sala.js al salir: antes de devolver el visor a como estaba, y después
  function sale() { if (!S) return; S = null; if (metros0) { E.metros = metros0.x; metros0 = null; } if (K.salta) K.salta(0); C.suelta(); Z.quita(); K.calla(); cab.hidden = barra.hidden = vel.hidden = true; vel.classList.remove('ojo'); if (rotulos) rotulos.classList.remove('mSin'); for (const m of [error, vistas, cadena, tarjetas, mirada]) if (m.limpia) m.limpia(); if (chuleta && !chuleta.closed) pintaChuleta(); }
  function saleDespues() { for (const id of prestadas.splice(0)) { const i = v.ESCENAS.findIndex(e => e.id === id); if (i >= 0 && E.esc.id !== id) v.ESCENAS.splice(i, 1); delete E.marcDe[id]; } }

  // ========== Aquí hay 5 fallos ==========
  function pintaCuenta() {
    if (!S || S.modo !== 'fallos') return; const f = S.f, hechos = S.fase === 'adivina' ? S.ok.size : f.fallos.length;
    cab.replaceChildren(el('div', {}, el('span', { textContent: S.fase === 'buena' ? (esRev() ? 'El mismo coche, arreglado' : 'Lo mismo, bien hecho') : S.fase === 'pasada' ? 'Con los 5 fallos a la vez' : 'Aquí hay 5 fallos' }), ...(S.fase === 'adivina' ? [el('span', { class: 'p' }, ...f.fallos.map((_, i) => el('i', { class: i < hechos ? 'ok' : '' })))] : [])), cinta); cab.hidden = false;
    cinta.replaceChildren(...(S.fase === 'adivina' ? f.fallos.filter(q => S.ok.has(q.id)).map(q => el('span', { textContent: q.n })) : [])); cinta.hidden = !cinta.children.length;
  }
  const hayMando = () => { const m = window.__enlaceMando; try { return !!(m && (m.enlazado ? (typeof m.enlazado === 'function' ? m.enlazado() : m.enlazado) : false)); } catch (e) { return false; } };
  function pintaBarra() {
    if (!S || S.modo !== 'fallos') { return; } const B = [], ad = S.fase === 'adivina';
    if (ad) {
      B.push(boton(S.quieto ? '▶ Seguir' : '❚❚ Parar', pausa), boton('⟲ Desde el principio', () => { E.t = 0; S.quieto = false; pintaBarra(); }), S.linea ||= el('input', { type: 'range', min: 0, max: 1000, value: 0, title: 'Mover en el tiempo', oninput: e => { S.quieto = true; E.play = false; if (esRev()) { S.vista = 'fuera'; aMano(e.target.value / 1000 * S.tope); S.suelto = null; } else E.t = e.target.value / 1000 * S.tope; pintaBarra(); } }), el('i', { class: 'sep' }));
      for (const [k, t] of [['fuera', esRev() ? 'La vuelta' : 'Fuera'], ['dentro', 'Dentro'], ['arriba', 'Arriba']]) B.push(boton(t, () => vista(k), S.vista === k ? 'on' : ''));
      B.push(el('i', { class: 'sep' })); if (!hayMando()) B.push(boton('Chuleta del profesor', abreChuleta)); B.push(boton('Enseñar los fallos', () => ensena(false), 'ya'));
    } else {
      B.push(boton('‹ Anterior', () => K.salta && K.salta(-1)), boton(S.quieto ? '▶ Seguir' : '❚❚ Parar', pausa), boton('Siguiente ›', () => K.salta && K.salta(1)), el('i', { class: 'sep' }));
      B.push(boton('Los fallos', () => ensena(false), S.fase === 'mala' || S.fase === 'pasada' ? 'on' : ''), boton('Ver la buena', () => ensena(true), S.fase === 'buena' ? 'on' : 'ya'), boton('Otra escena', otra));
    }
    barra.replaceChildren(...B); barra.hidden = false;
  }
  function pausa() { if (!S) return; if (esRev() && S.fase === 'adivina') return pausaVuelta(); S.quieto = !S.quieto; if (S.fase === 'adivina' || S.rodando) E.play = !S.quieto; if (S.modo === 'fallos') pintaBarra(); K.avisaMando(); }
  function vista(k) { S.vista = k; C.suelta(); lupa.hidden = true; if (k === 'dentro') { v.ponModo('dentro', true); v.ponMirar('F'); } else if (k === 'arriba') v.ponModo('planta', true, true); else if (esRev()) { S.quieto = false; vuelta(); } else { v.ponLado('T', true); E.autoSeguir = true; } pintaBarra(); K.avisaMando(); }
  const otra = () => { const L = esRev() ? REVISIONES : FALLOS, i = L.indexOf(S.f); fallos(L[(i + 1) % L.length].id); };

  async function fallos(id) {
    const f = buscaFallos(id) || REVISIONES.find(q => q.id === id) || FALLOS[0]; if (S && S.modo !== 'fallos') X.para(); let n; if (S) { n = X.renueva(); C.suelta(); K.calla(); } else n = K.empieza({}); S = { modo: 'fallos', f, fase: 'adivina', ok: new Set(), quieto: false, vista: 'fuera', i: -1 }; arranca();
    X.todos({ t: 'espera', titulo: 'Aquí hay 5 fallos', texto: 'Búscalos en la pantalla grande y dilos en voz alta.' }); K.presta(escenaDe(f)); if (hayMando() || (chuleta && !chuleta.closed)) K.avisaMando();
    await monta(n, 0); if (n !== X.corre()) return; adivina(n);
  }
  async function monta(n, i) { X.congela(); K.pon(S.f.id, i, { limpia: true }); if (esRev()) E.sim.dur = 60; /* con todo parado, la simulación no dura nada */ E.t = 0; S.malT ||= S.f.fallos.map(q => segundo(E.sim, q.t)); if (S.fase === 'adivina') vista(S.vista); else v.ponModo('libre', true, true); await X.listoVisor(); for (let i = 0; i < 120 && !Z.listo && n === X.corre(); i++) await espera(0.05); if (n !== X.corre()) return; if (esRev()) await espera(0.25); await X.descongela(); K.kmh(!esRev()); }
  // Adivinar: la escena mala, una y otra vez, y se para justo antes de que pase nada
  async function adivina(n) {
    S.fase = 'adivina'; S.tope = esRev() ? dura(S.f) : Math.max(3, (K.golpe() ?? E.sim.dur) - 0.75); pintaCuenta(); pintaBarra(); K.avisaMando(); S.tic = () => { if (esRev()) return cuadroVuelta(); if (S.linea && document.activeElement !== S.linea) S.linea.value = E.t / S.tope * 1000; else if (S.linea && !S.quieto) S.linea.value = E.t / S.tope * 1000; };
    E.t = 0; let para = 0; while (n === X.corre() && S && S.fase === 'adivina') { if (!S.quieto) { if (E.t >= S.tope) { E.play = false; E.t = S.tope; para ||= performance.now(); if (performance.now() - para > 1400) { E.t = 0; para = 0; } } else { para = 0; E.play = true; } } else para = 0; await espera(0.03); }
  }
  function marca(id, si) { if (!S || S.modo !== 'fallos' || !S.f.fallos.some(q => q.id === id)) return; if (si ?? !S.ok.has(id)) S.ok.add(id); else S.ok.delete(id); pintaCuenta(); K.avisaMando(); }
  // «Enseñar dónde mirar»: la cámara se acerca, sin decir qué hay
  async function pistaEn(id) {
    const i = S.f.fallos.findIndex(q => q.id === id), q = S.f.fallos[i]; if (!q || S.fase !== 'adivina') return; S.quieto = true; E.play = false; pintaBarra(); const n = X.corre(), m = S.mirando = {}; lupa.hidden = true; await K.lleva(n, S.malT[i], 0.5); if (n !== X.corre() || !S || S.mirando !== m) return;
    if (q.mira.dentro) { C.suelta(); S.vista = 'dentro'; v.ponModo('dentro', true); v.ponMirar('F'); } else { S.vista = ''; if (E.modo === 'dentro') v.ponModo('libre', true, true); C.va(q.mira, { anillo: false, sube: 0.05 }); if (q.mira.lupa) { lupa.innerHTML = lupaRueda(false, false); lupa.hidden = false; } } pintaBarra();
  }
  // Los fallos, uno detrás de otro: la cámara va hasta cada uno. Con bien = true, la versión buena, con los mismos encuadres.
  async function ensena(bien, desde = 0) {
    if (!S || S.modo !== 'fallos') return; const n = X.renueva(), f = S.f; S.fase = bien ? 'buena' : 'mala'; S.quieto = false; S.rodando = false; S.i = -1; K.calla(); C.suelta(); pintaCuenta(); pintaBarra(); K.avisaMando(); X.todos({ t: 'espera', titulo: 'Mira la pantalla', texto: bien ? 'Ahora, bien hecho.' : 'Vamos a ver los fallos.' });
    await monta(n, bien ? 1 : 0); if (n !== X.corre()) return; const T = f.fallos.map(q => segundo(E.sim, bien ? q.tb : q.t)), orden = f.fallos.map((_, i) => i).sort((a, b) => T[a] - T[b]); let k = desde, ant = -1;
    while (k < orden.length) {
      const i = orden[k], q = f.fallos[i], m = (bien && q.miraB) || q.mira; S.i = i; K.avisaMando(); tar.hidden = lupa.hidden = true; if (E.modo === 'dentro') { X.congela(); v.ponModo('libre', true, true); C.va({ de: E.esc.yo }, { dur: 0.01, anillo: false }); await espera(0.08); X.descongela(); }
      const vuela = async (mm, dur) => { const ya = C.va(mm, { bien, dur }); const salto = Math.abs(T[i] - E.t); if (salto > dur * 1.6 || T[i] < E.t) await K.lleva(n, T[i], dur * 0.95); else if (salto > 0.03) await K.lleva(n, T[i], Math.min(dur, Math.max(0.4, salto))); await ya; };
      const D2 = v.D(E.esc.yo); D2.zonas = !!m.zonas; await vuela(m.dentro ? { de: m.de, p: [0.62, 1.12, -0.3], ojo: [2.7, 1.62, -0.62], fov: 40 } : m, ant < 0 ? 1.9 : 1.6); if (n !== X.corre()) return;
      if (m.dentro) { X.congela(); C.suelta(); E.fovDentro = m.dentro[2] || 62; v.ponModo('dentro', true); E.mirar = ''; E.yaw = E.yawV = m.dentro[0]; E.pitch = E.pitchV = m.dentro[1]; await espera(0.06); X.descongela(); }
      if (m.lupa) { lupa.innerHTML = lupaRueda(bien, true); lupa.hidden = false; }
      K.tarjeta(bien ? q.bien : q.n, { num: `${k + 1} de ${orden.length}${bien ? ' · Arreglado' : ' · ' + { coche: 'El coche', conductor: 'Quien conduce', calle: 'La calle' }[q.de]}`, txt: bien ? '' : q.porque, norma: q.norma, bien }); let r;
      vel.classList.toggle('ojo', !!m.vel);
      if (m.dentro) { S.rodando = true; E.vel = 0.5; E.play = !S.quieto; }      // dentro, la escena sigue un poco: el agua y la escobilla se mueven
      r = await K.aguanta(n, bien ? 3.2 : 4.2); if (n !== X.corre()) return; S.rodando = false; E.play = false; E.vel = 1; vel.classList.remove('ojo'); ant = i; k = Math.max(0, k + r);
    }
    v.D(E.esc.yo).zonas = false; await final(n, bien);
  }
  async function final(n, bien) {
    S.i = -1; tar.hidden = lupa.hidden = true; if (!bien) S.fase = 'pasada'; pintaCuenta(); pintaBarra(); K.avisaMando(); const g = K.golpe();
    if (esRev()) { if (E.modo === 'dentro') v.ponModo('libre', true, true); const z = S.f.modelo === 'furgon' ? 1.3 : 1; C.va({ de: 'A', p: [0, 0.75 * z, 0], ojo: [5.6 * z, 2.1 * z, -4.1 * z], fov: 44 }, { bien, dur: 2.2, anillo: false, sube: 0.12 }); await espera(1.6); if (n !== X.corre()) return; K.tarjeta(bien ? 'Ahora sí, nos vamos' : 'Cinco fallos antes de arrancar', { txt: bien ? S.f.finBien : S.f.final, bien }); S.acabado = bien; pintaBarra(); K.avisaMando(); return; }
    X.congela(); C.suelta(); E.t = bien ? Math.max(0, Math.min(E.t, E.sim.dur - 4)) : 0; v.ponModo('libre', true, true); await espera(0.1); if (n !== X.corre()) return; await X.descongela(); S.rodando = true; const acaba = bien ? E.sim.dur : Math.min(E.sim.dur, (g ?? E.sim.dur - 2) + 2.4), largo = acaba - E.t;
    if (!await K.rueda(n, acaba, largo > 14 ? largo / 12 : 1)) return; S.rodando = false; K.tarjeta(bien ? 'Así, no pasa nada' : 'Cinco fallos a la vez', { txt: bien ? S.f.finBien : S.f.final, bien }); S.acabado = bien; pintaBarra(); K.avisaMando();
  }

  // ---------- «Antes de un viaje»: la vuelta al coche ----------
  // El tiempo de la escena lleva la cámara (vueltaEn). Al parar, la vista queda suelta para girarla a mano; al seguir, retoma la vuelta desde ese lado.
  const esRev = () => !!(S && S.modo === 'fallos' && S.f.modelo && S.f.id.startsWith('RV'));
  function ponDentro(D) { if (E.modo !== 'dentro') { C.suelta(); v.ponModo('dentro', true); } E.fovDentro = D[2]; E.mirar = ''; E.yaw = E.yawV = D[0]; E.pitch = E.pitchV = D[1]; }
  function vuelta() { S.vista = 'fuera'; if (E.modo !== 'libre') v.ponModo('libre', true, true); if (vueltaEn(S.f, E.t).dentro) return; C.acompana(() => { const q = S && vueltaEn(S.f, E.t); return q && !q.dentro ? q : null; }); }
  function cuadroVuelta() {      // en cada cuadro, mientras buscan
    if (!esRev() || S.fase !== 'adivina' || S.vista !== 'fuera') return; if (S.linea && !S.quieto) S.linea.value = E.t / S.tope * 1000; if (S.quieto) return; const q = vueltaEn(S.f, E.t); if (q.dentro) { if (E.modo !== 'dentro') ponDentro(q.dentro); } else if (!C.puesta) vuelta();
  }
  function aMano(t) { E.t = t; const q = vueltaEn(S.f, t); if (q.dentro) { ponDentro(q.dentro); return; } C.suelta(); if (E.modo !== 'libre') v.ponModo('libre', true, true); E.tocada = true; v.cam.position.copy(C.mundo(q.ojo)); v.ctl.target.copy(C.mundo(q.mira)); v.ctl.update(); }
  function pausaVuelta() {
    S.quieto = !S.quieto; E.play = !S.quieto; if (S.quieto) { if (E.modo !== 'dentro') C.suelta(); S.suelto = E.modo === 'libre' ? v.cam.position.clone() : null; }
    else { S.mirando = null; if (S.vista !== 'fuera' || (S.suelto && S.suelto.distanceTo(v.cam.position) > 0.25)) { const p = E.modo === 'libre' ? C.local() : null; if (p) E.t = segundoDesde(S.f, p.x, p.z); vuelta(); } else if (E.modo !== 'dentro') vuelta(); }
    pintaBarra(); K.avisaMando();
  }
  v.renderer.domElement.addEventListener('pointerdown', () => { if (esRev() && S.fase === 'adivina' && S.vista === 'fuera' && !S.quieto) pausaVuelta(); }, true);      // el profesor coge la vista: se para sola

  // ---------- la chuleta: la lista del profesor en otra ventana ----------
  let chuleta = null, destapada = false;
  function abreChuleta() {
    if (chuleta && !chuleta.closed) { chuleta.focus(); return; } destapada = false; chuleta = window.open('', 'chuleta_autoescuela', 'popup=1,width=470,height=780'); if (!chuleta) { K.tarjeta('El navegador no deja abrir la chuleta', { txt: 'Permite las ventanas emergentes de esta página, o enlaza el mando del móvil.' }); setTimeout(() => { if (S && S.fase === 'adivina') tar.hidden = true; }, 6000); return; }
    const d = chuleta.document; d.title = 'Solo para el profesor'; d.head.innerHTML = '<meta charset="utf-8"><style>body{margin:0;padding:18px;background:#10151b;color:#fff;font:17px/1.35 "Segoe UI",system-ui,sans-serif}h1{font-size:22px;margin:0 0 4px}p{margin:6px 0}.av{background:#5a3a08;border-radius:10px;padding:10px 12px;font-weight:600}label{display:grid;grid-template-columns:30px 1fr;gap:4px 10px;padding:11px 0;border-top:1px solid #2c3640;cursor:pointer}label b{font-size:18px}label.ok b{color:#ffb224}label small{grid-column:2;color:#b9c4ce;font-size:15px}input{width:24px;height:24px;margin:2px 0;accent-color:#ffb224}button{font:600 16px "Segoe UI",sans-serif;padding:10px 13px;margin:8px 8px 0 0;border-radius:10px;border:1px solid #4a5560;background:#26303a;color:#fff;cursor:pointer}button.ya{background:#2e9d57}.m{margin:4px 0 0;padding:5px 9px;font-size:14px}</style>'; pintaChuleta();
    chuleta.addEventListener('pagehide', () => { chuleta = null; if (S && S.modo === 'fallos') pintaBarra(); });
  }
  function pintaChuleta() {
    if (!chuleta || chuleta.closed) return; const d = chuleta.document, W = (t, p = {}, ...h) => { const o = d.createElement(t); for (const k in p) k in o ? o[k] = p[k] : o.setAttribute(k, p[k]); o.append(...h); return o; };
    if (!destapada) { d.body.replaceChildren(W('h1', { textContent: 'Solo para el profesor' }), W('p', { className: 'av', textContent: 'Aquí salen los fallos. No pongas esta ventana en la pantalla de la clase. Si el proyector enseña lo mismo que este ordenador, los alumnos la verán.' }), W('button', { className: 'ya', textContent: 'No la ve nadie más: enseñar la lista', onclick: () => { destapada = true; pintaChuleta(); } })); return; }
    if (!S || S.modo !== 'fallos') { d.body.replaceChildren(W('h1', { textContent: 'Solo para el profesor' }), W('p', { textContent: 'Cuando empieces «Aquí hay 5 fallos», la lista sale aquí.' })); return; }
    d.body.replaceChildren(W('h1', { textContent: S.f.titulo }), W('p', { textContent: `${S.ok.size} de ${S.f.fallos.length} encontrados. Marca los que diga la clase.` }), ...S.f.fallos.map(q => W('label', { className: S.ok.has(q.id) ? 'ok' : '' }, W('input', { type: 'checkbox', checked: S.ok.has(q.id), onchange: e => marca(q.id, e.target.checked) }), W('b', { textContent: q.n }), W('small', { textContent: 'Si se atascan: ' + q.pista }), S.fase === 'adivina' ? W('small', {}, W('button', { className: 'm', textContent: 'Acercar la cámara, sin decirlo', onclick: e => { e.preventDefault(); pistaEn(q.id); } })) : '')),
      W('button', { className: S.fase === 'adivina' ? 'ya' : '', textContent: 'Enseñar los fallos', onclick: () => ensena(false) }), W('button', { className: S.fase === 'adivina' ? '' : 'ya', textContent: 'Ver la buena', onclick: () => ensena(true) }), W('button', { textContent: 'Tapar la lista', onclick: () => { destapada = false; pintaChuleta(); } }));
  }

  const error = creaError(K), vistas = creaVistas(K), cadena = creaCadena(K), tarjetas = creaTarjetas(K), mirada = creaMirada(K);
  // ---------- lo que ve y pide el mando del profesor ----------
  // Va dentro del estado del mando (enlace_mando.js), por su canal privado. En «f», cada fallo: [id, nombre, pista, encontrado, de]
  function mando() {
    if (!S) return null; if (S.modo === 'fallos') return { m: 'fallos', esc: S.f.id, t: S.f.titulo, ...(esRev() ? { rv: 1 } : {}), fase: S.fase, q: !!S.quieto, i: S.i, f: S.f.fallos.map(q => [q.id, q.n, q.pista, S.ok.has(q.id) ? 1 : 0, q.de]) };
    return { m: S.modo, q: !!S.quieto, ...(S.mando ? S.mando() : {}) };
  }
  function orden(q, x) {
    if (q === 'fallos' || q === 'viaje') return fallos(x); if (q === 'error') return error.empieza(x); if (q === 'vistas') return vistas.empieza(x); if (q === 'cadena') return cadena.empieza(x); if (q === 'limites') return tarjetas.limites(x); if (q === 'tarjetas') return tarjetas.tarjetas(x); if (q === 'mirada') return mirada.empieza(x); if (!S) return;
    if (q === 'pausa') pausa(); else if (q === 'sigue') { if (S.sigue) S.sigue(); if (K.salta) K.salta(1); } else if (q === 'atras') K.salta && K.salta(-1);
    else if (S.modo === 'fallos') { if (q === 'marca') marca(x); else if (q === 'pista') pistaEn(x); else if (q === 'ensena') ensena(false); else if (q === 'buena') ensena(true); else if (q === 'otra') otra(); else if (q === 'vista' && ['fuera', 'dentro', 'arriba'].includes(x) && S.fase === 'adivina') vista(x); else if (q === 'principio' && S.fase === 'adivina') { E.t = 0; S.quieto = false; pintaBarra(); } }
    else if (S.orden) S.orden(q, x);
  }
  // Teclas con un modo en marcha (sala.js le pregunta antes): true si la ha usado
  function tecla(e) {
    if (!S) return false; if (S.tecla && S.tecla(e)) return true; if (e.code === 'Space') { if (S.espacio) S.espacio(); else pausa(); return true; }
    if (S.modo === 'fallos' && S.fase === 'adivina' && /^[1-5]$/.test(e.key)) { const q = S.f.fallos[+e.key - 1]; if (q) marca(q.id); return true; }
    if (e.key === 'ArrowRight' || e.key === 'PageDown') { K.salta ? K.salta(1) : S.sigue && S.sigue(); return true; } if (e.key === 'ArrowLeft' || e.key === 'PageUp') { if (K.salta) K.salta(-1); return true; } return true;
  }
  return { get S() { return S; }, K, C, Z, sale, saleDespues, mando, orden, tecla, recibe(a, m) { if (S && S.recibe) S.recibe(a, m); }, alumno: id => (S && S.alumno ? S.alumno(id) : S && S.modo === 'fallos' ? { t: 'espera', titulo: 'Aquí hay 5 fallos', texto: 'Búscalos en la pantalla grande y dilos en voz alta.' } : null),
    arranca, FALLOS, fallos, marca, ensena, pistaEn, abreChuleta, error, vistas, cadena, tarjetas, mirada,
    // La lista para la pestaña «Jugar» y para el mando: qué modos hay y con qué escenas
    lista: () => ({ fallos: FALLOS.map(f => [f.id, f.titulo, f.sitio]), viaje: REVISIONES.map(f => [f.id, f.titulo, f.sitio]), error: error.lista(), vistas: vistas.lista(), cadena: cadena.lista(), limites: tarjetas.listaLimites(), tarjetas: tarjetas.listaTarjetas(), mirada: mirada.lista() }) };
}

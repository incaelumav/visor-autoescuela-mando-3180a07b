// libre.js — «Conducir aquí»: llevas tú el coche por la calle de la escena, con coches y peatones que deciden sobre la marcha (mundo_libre.js).
// Los mandos son los de «Conducir» del visor del coche: flechas o W A S D, Espacio frena, Mayús corre, C cambia la cámara, R rebobina, Esc sale; arrastrando se mira alrededor.
// Aquí hay además intermitentes (Q y E; X, emergencia). En el móvil, botones en la pantalla. También se puede llevar desde el mando (enlace_mando.js → manda()).
import { creaMundo, puedeLibre } from './mundo_libre.js?v=252f47eb68';
import { LUGARES } from './lugares.js?v=252f47eb68';
import { creaAbierto } from './mundo_abierto.js?v=252f47eb68';
import { MANZANAS, BORDE, NUDOS, GLO } from './lugar_manzana.js?v=252f47eb68';
import { cosasManzana } from './mundo_dibujo.js?v=252f47eb68';
const CAMS = [['detras', 'detrás'], ['dentro', 'desde dentro'], ['arriba', 'desde arriba']], TRAFICO = [['poco', 'tranquilo'], ['normal', 'normal'], ['mucho', 'mucho']], lim = (x, a, b) => Math.max(a, Math.min(b, x)), wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const PORQUE = {
  stop: 'Se para del todo en la línea, venga o no venga nadie.', rojo: 'Con la luz roja no se pasa de la línea.', sinInter: 'Avisa antes de girar: los demás creían que seguías recto.', interMal: 'Has avisado hacia un lado y has ido al otro.',
  contra: 'Esta calle es de un solo sentido y vienes por el contrario.', carril: 'Vuelve a tu derecha.', peaton: 'En el paso de peatones, quien va a pie pasa primero.', corta: 'Tenía que frenar por ti: espera un hueco más grande.', acera: 'La acera es de quien va a pie.', parado: 'Si puedes pasar, no te quedes parado.', salidaG: 'En la glorieta se avisa a la derecha antes de salir.', bici: 'Con una bici, 1,5 metros de lado como poco. Si no caben, espera detrás.', estorbaAmb: 'Arrímate a la derecha y, si hace falta, párate.', sirena: 'Míralo por el espejo, arrímate a la derecha y déjale pasar.', lluvia: 'El suelo resbala más: deja más distancia y frena antes.' };
const FLECHA = d => `<svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><path fill="currentColor" d="${d < 0 ? 'M12 4 3 12l9 8v-5h9V9h-9z' : 'M12 4l9 8-9 8v-5H3V9h9z'}"/></svg>`, TRIANG = '<svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" d="M12 3.5 21.5 20h-19zM12 10l4 7H8z"/></svg>';
const CSS = `
body.libre #arriba, body.libre #abajo, body.libre #panel, body.libre #filaR, body.libre #mira, body.libre #avisoDentro, body.libre #fichaGolpe, body.libre .ventana, body.libre #vSala, body.libre .mPC, body.libre.menuPC #marcoMando { display: none !important; }
#lbBarra, #lbInter, #lbAvisos, #lbCarta, #lbVel, .lbPad { position: absolute; z-index: 7; }
#lbBarra { left: 50%; top: calc(10px + env(safe-area-inset-top, 0px)); transform: translateX(-50%); display: flex; gap: 6px; align-items: center; padding: 6px 8px 6px 12px; max-width: calc(100vw - 16px); white-space: nowrap; }
#lbBarra b { font-weight: 600; } #lbBarra .dato { color: var(--suave); font-variant-numeric: tabular-nums; margin-right: 4px; }
#lbBarra button, #lbCarta button, #lbInter button, .lbPad button { touch-action: none; -webkit-user-select: none; user-select: none; }
#lbVel { left: 50%; bottom: calc(14px + env(safe-area-inset-bottom, 0px)); transform: translateX(-50%); display: flex; align-items: center; gap: 12px; padding: 7px 12px; }
#lbVel .kmh { min-width: 62px; text-align: center; font-variant-numeric: tabular-nums; line-height: 1; } #lbVel .kmh b { font-size: 27px; font-weight: 650; display: block; } #lbVel .kmh small { color: var(--suave); font-size: 11px; }
#lbVel .kmh.pasa b { color: #ff8a80; } #lbVel .lim { width: 34px; height: 34px; border-radius: 50%; border: 4px solid #d8352c; background: #fff; color: #111; font-weight: 700; font-size: 14px; display: grid; place-items: center; flex: none; }
#lbVel .in { width: 46px; height: 42px; display: grid; place-items: center; padding: 0; color: #6f7a8a; } #lbVel .in.da { color: #46e07c; border-color: #46e07c; } #lbVel .in.em.da { color: #ffb224; border-color: #ffb224; }
#lbAvisos { left: 50%; top: calc(62px + env(safe-area-inset-top, 0px)); transform: translateX(-50%); display: flex; flex-direction: column; gap: 6px; align-items: center; pointer-events: none; width: min(92vw, 460px); }
#lbAvisos div { padding: 8px 14px; border-radius: 10px; background: var(--fondo); border: 1px solid var(--borde); text-align: center; animation: lbEntra .22s ease-out; transition: opacity .35s; } #lbAvisos div b { display: block; font-weight: 600; } #lbAvisos div small { color: #c5cedb; font-size: 12.5px; }
#lbAvisos .mal { border-color: #ff6b6b; } #lbAvisos .mal b { color: #ff9c94; } #lbAvisos .bien { border-color: #46c878; } #lbAvisos .bien b { color: #7fe3a4; } @keyframes lbEntra { from { opacity: 0; transform: translateY(-8px); } }
#lbCarta { left: 50%; bottom: calc(96px + env(safe-area-inset-bottom, 0px)); transform: translateX(-50%); padding: 14px 18px; text-align: center; width: min(92vw, 420px); } #lbCarta h3 { margin: 0 0 4px; font-size: 18px; font-weight: 650; } #lbCarta p { margin: 0 0 11px; color: #c5cedb; } #lbCarta .fila { justify-content: center; }
#lbTapa { position: absolute; inset: 0; background: #0c0f14; opacity: 0; pointer-events: none; z-index: 6; transition: opacity .28s; } #lbTapa.si { opacity: 1; }
.lbPad { bottom: calc(18px + env(safe-area-inset-bottom, 0px)); display: flex; gap: 10px; } #lbIzq { left: calc(14px + env(safe-area-inset-left, 0px)); } #lbDer { right: calc(14px + env(safe-area-inset-right, 0px)); }
.lbPad button { width: 74px; height: 74px; font-size: 25px; border-radius: 18px; background: rgba(18, 22, 30, .62); } .lbPad button.on { background: rgba(79, 156, 255, .62); } .lbPad small { display: block; font-size: 11px; opacity: .8; }
#lbPlano { position: absolute; z-index: 6; right: calc(12px + env(safe-area-inset-right, 0px)); top: calc(66px + env(safe-area-inset-top, 0px)); width: 186px; height: 126px; border-radius: 12px; border: 1px solid var(--borde); background: rgba(18, 22, 30, .72); pointer-events: none; }
@media (max-width: 760px), (max-height: 460px) { #lbPlano { width: 124px; height: 84px; right: calc(8px + env(safe-area-inset-right, 0px)); } } @media (max-width: 560px) and (orientation: portrait) { #lbPlano { top: calc(150px + env(safe-area-inset-top, 0px)); } }
#lbPlano[hidden] { display: none; }
#lbBarra .corto { display: none; } #lbBarra[hidden], #lbVel[hidden], #lbCarta[hidden], .lbPad[hidden] { display: none; }
@media (max-width: 940px) { #lbBarra b, #lbBarra .largo { display: none; } #lbBarra { padding: 5px 7px; gap: 4px; } #lbBarra .dato { font-size: 12px; } #lbBarra .corto { display: inline; } #lbBarra button { padding: 4px 9px; } }
@media (max-width: 560px) { #lbBarra { flex-wrap: wrap; justify-content: center; width: calc(100vw - 16px); white-space: normal; } #lbBarra button { flex: 0 1 auto; } }
@media (max-width: 560px) and (orientation: portrait) { #lbVel { bottom: calc(108px + env(safe-area-inset-bottom, 0px)); } #lbCarta { bottom: calc(180px + env(safe-area-inset-bottom, 0px)); } .lbPad button { width: 80px; height: 80px; } }
@media (max-height: 460px) { #lbVel { padding: 4px 9px; } #lbCarta { bottom: 74px; padding: 9px 14px; } #lbAvisos { top: 50px; } #lbAvisos div { padding: 5px 12px; } }`;

export function creaLibre({ v, E, calcula, ctl, analizaChoque, eligeV, varAhora, abreEscena, scene, THREE }) {
  const el = (t, p = {}, ...h) => { const e = document.createElement(t); for (const k in p) if (k === 'html') e.innerHTML = p[k]; else if (k.startsWith('on') || k in e) e[k] = p[k]; else e.setAttribute(k, p[k]); e.append(...h); return e; };
  document.head.append(el('style', { textContent: CSS }));
  const bt = (t, f, title, cl = '') => el('button', { type: 'button', textContent: t, onclick: f, title: title || '', className: cl }), $ = s => document.querySelector(s);
  const T = {}, pad = { gas: 0, atras: 0, izq: 0, der: 0, reb: 0 }, lejos = { gas: 0, atras: 0, vol: null, fuerte: 0, t: 0 }; let M = null, cam = 'detras', nivel = 'normal', camH = 0, quietoCam = false, vistos = 0, vChoque = 0, auto = 0, tapa = 0, antes = null, tHud = 0, zonas = false, escuela = true, zAntes = null, semilla = (Date.now() % 9973) | 0;
  try { nivel = localStorage.getItem('autoescuela-trafico') || 'normal'; } catch (e) { /* sin almacén */ } if (!TRAFICO.some(q => q[0] === nivel)) nivel = 'normal'; try { escuela = localStorage.getItem('si3d-escuela') !== '0'; } catch (e) { /* sin almacén */ }      // autoescuela: con avisos · libre: sin ellos

  // ---------- lo que se ve encima ----------
  const dato = el('span', { className: 'dato' }), bCam = bt('', () => ponCam(), 'Cambia desde dónde se ve (tecla C). Arrastrando sobre la calle miras alrededor sin dejar de conducir'), bReb = bt('↶ Rebobinar', () => 0, 'Mantenlo pulsado (o la tecla R): vuelve todo atrás, también los demás, y sigues desde ahí'), bTra = bt('', () => ponNivel(), 'Cuántos coches y peatones hay');
  const bZon = bt('', () => { zonas = !zonas; ponZonas(); }, 'Pinta en el suelo lo que ves, lo que ves por los espejos y lo que no ves');
  const bEsc = bt('', () => ponEscuela(), 'Modo autoescuela: te avisa de lo que haces mal y de lo que haces bien. Modo libre: conduces sin avisos (tecla L)');
  const barra = el('div', { id: 'lbBarra', className: 'caja', hidden: true }, el('b', { textContent: 'Conduciendo' }), dato, bEsc, bCam, bReb, bZon, bTra, bt('Salir', () => sale(), 'Dejar de conducir (Esc) y volver a la escena'));
  const inI = el('button', { type: 'button', className: 'in', html: FLECHA(-1), title: 'Intermitente izquierdo (Q)', onclick: () => pulsa('izq') }), inD = el('button', { type: 'button', className: 'in', html: FLECHA(1), title: 'Intermitente derecho (E)', onclick: () => pulsa('der') }), inE = el('button', { type: 'button', className: 'in em', html: TRIANG, title: 'Emergencia (X)', onclick: () => pulsa('emerg') });
  const kmh = el('div', { className: 'kmh', html: '<b>0</b><small>km/h</small>' }), limite = el('div', { className: 'lim', title: 'Límite de esta calle' }), vel = el('div', { id: 'lbVel', className: 'caja', hidden: true }, inI, limite, kmh, inE, inD);
  const avisos = el('div', { id: 'lbAvisos', role: 'status' }), carta = el('div', { id: 'lbCarta', className: 'caja', hidden: true }), telon = el('div', { id: 'lbTapa' });
  const boton = (t, k, title) => { const b = el('button', { type: 'button', html: t, title, 'aria-label': title }), fin = () => { pad[k] = 0; b.classList.remove('on'); }; b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); pad[k] = 1; b.classList.add('on'); try { b.setPointerCapture(e.pointerId); } catch (x) { /* puntero de prueba */ } }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(n, fin); b.addEventListener('contextmenu', e => e.preventDefault()); return b; };
  const pI = el('div', { id: 'lbIzq', className: 'lbPad', hidden: true }, boton('◀', 'izq', 'Volante a la izquierda'), boton('▶', 'der', 'Volante a la derecha')), pD = el('div', { id: 'lbDer', className: 'lbPad', hidden: true }, boton('▼<small>freno</small>', 'atras', 'Frenar. Ya parado, suelta y vuelve a pisar para ir marcha atrás'), boton('▲<small>gas</small>', 'gas', 'Acelerar'));
  bReb.addEventListener('pointerdown', e => { e.preventDefault(); pad.reb = 1; }); for (const n of ['pointerup', 'pointercancel', 'pointerleave']) bReb.addEventListener(n, () => { pad.reb = 0; });
  const plano = el('canvas', { id: 'lbPlano', width: 372, height: 252, hidden: true, title: 'Plano del barrio: la flecha eres tú' }); let cosas = null, llueve = 0, tiempo0 = null, sir = null;
  document.body.append(telon, plano, barra, vel, avisos, carta, pI, pD);

  // en un teléfono de pie no cabe el rótulo entero: se ve el corto
  const rotula = (b, largo, x, corto = '') => { b.replaceChildren(el('span', { className: 'largo', textContent: largo }), el('span', { className: 'corto', textContent: corto }), x); };
  function di(txt, sub, cl = '', seg = 3.4) { for (const n of [...avisos.children]) if (n.dataset.t === txt) n.remove(); while (avisos.children.length > 2) avisos.firstChild.remove(); const n = el('div', { className: cl, html: `<b></b>${sub ? '<small></small>' : ''}` }); n.dataset.t = txt; n.firstChild.textContent = txt; if (sub) n.lastChild.textContent = sub; avisos.style.top = Math.round(barra.getBoundingClientRect().bottom + 8) + 'px'; avisos.append(n); setTimeout(() => { n.style.opacity = 0; setTimeout(() => n.remove(), 400); }, seg * 1000); }
  // el claxon de los demás: dos notas cortas
  let au = null; function pita() { try { au ||= new (window.AudioContext || window.webkitAudioContext)(); const t = au.currentTime, g = au.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.055, t + 0.02); g.gain.setValueAtTime(0.055, t + 0.32); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.42); g.connect(au.destination); for (const f of [415, 523]) { const o = au.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.connect(g); o.start(t); o.stop(t + 0.45); } } catch (e) { /* sin sonido */ } }

  // ---------- entrar y salir ----------
  const tocable = () => matchMedia('(pointer: coarse)').matches;
  function mundoNuevo() {
    const esc = E.esc, va = varAhora(), L = LUGARES[esc.cruce.lugar], mio = va.actores.find(a => a.id === esc.yo) || {}, T0 = v.TIPOS[mio.tipo], vale = T0 && T0.W > 1.4 && !T0.rem && T0.L < 7.5 && !T0.clase, { ruta, dLin, vel, avisos: _a, ...d } = vale ? mio : { id: esc.yo || 'A', tipo: 'turismo', modelo: 'peugeot_308', color: 0x2f6fde };
    if (esc.abierto) return creaAbierto({ esc, nivel, semilla: semilla += 101, yo: { ...d, nombre: 'Tú' } });
    return creaMundo({ esc, casas: ((L && L.casas) || []).map(c => c[2]), nivel, semilla: semilla += 101, yo: { ...d, nombre: 'Tú' }, aparcados: va.actores.filter(a => a.ruta && a.ruta.fijo && a.id !== esc.yo) });
  }
  function arranca() {
    M = E.mundo = mundoNuevo(); vistos = 0; vChoque = 0; auto = 0; tapa = 0; carta.hidden = true; avisos.textContent = ''; telon.classList.remove('si');
    if (M.abierto && !cosas) { cosas = cosasManzana(THREE); scene.add(cosas.grupo); } plano.hidden = !M.abierto; if (llueve) moja(0);
    calcula(); E.sel = M.yo.d.id; E.t = M.t; E.play = true; E.vel = 1; camH = M.yo.m.h; ponCam(cam, true); ponZonas(); ponEscuela(escuela, true); pintaHud(true);
  }
  function empieza() {
    if (M || !puedeLibre(E.esc)) return false; if (v.comparador.abierto) v.comparador.cierra(); if (v.taller && v.taller.activo) return false;
    antes = { id: E.esc.id, i: E.iVar, pan: ctl.enablePan, vel: E.vel }; ctl.enablePan = false; for (const s of ['#vEscenas', '#vSenales', '#vTestigos', '#vPropios', '#vTaller']) { const n = $(s); if (n) n.hidden = true; }
    zAntes = Object.keys(v.veh).map(i => [i, v.D(i).zonas]); document.body.classList.add('libre'); barra.hidden = vel.hidden = false; pI.hidden = pD.hidden = !tocable(); if (cam === 'arriba') cam = 'detras'; arranca(); window.dispatchEvent(new Event('resize'));
    di('Llevas tú el coche', tocable() ? 'Izquierda: volante. Derecha: gas y freno. Las flechas verdes son los intermitentes.' : 'Flechas o W A S D · Espacio frena · Q y E, intermitentes · C, cámara · R, rebobinar · Esc, salir', '', 7); return true;
  }
  // deja de conducir sin abrir nada (lo pide app.js cuando se abre otra escena)
  function suelta() {
    if (!M) return; if (cosas) { scene.remove(cosas.grupo); cosas.libera(); cosas = null; } plano.hidden = true; if (llueve) moja(0); tiempo0 = null; calla(); M = E.mundo = null; E.play = false; E.choque = E.golpe = null; for (const k in T) T[k] = 0; for (const k in pad) pad[k] = 0; if (antes) { ctl.enablePan = antes.pan; E.vel = antes.vel; }
    for (const [i, z] of zAntes || []) v.D(i).zonas = z; document.body.classList.remove('libre'); barra.hidden = vel.hidden = pI.hidden = pD.hidden = carta.hidden = true; avisos.textContent = ''; telon.classList.remove('si'); window.dispatchEvent(new Event('resize'));
  }
  function sale() { if (!M) return; const a = antes; suelta(); calcula(); abreEscena(a.id, a.i); }
  function otra() { arranca(); }

  // ---------- cámara ----------
  function ponCam(c, salto) {
    if (!M) return; if (c == null) { const gira = (cam === 'detras' && E.lado !== 'T') || (cam === 'dentro' && E.mirar !== 'F'); c = gira ? cam : CAMS[(CAMS.findIndex(q => q[0] === cam) + 1) % 3][0]; } cam = c;
    if (c === 'dentro') { v.ponModo('dentro', true); v.ponMirar('F'); } else { v.ponLado(c === 'arriba' ? 'A' : 'T', !!salto); } rotula(bCam, 'Cámara: ', CAMS.find(q => q[0] === c)[1]);
  }
  // el rumbo que sigue la cámara: el del coche, con un poco de retraso, para que los giros sean suaves
  function rumboCam(h, dt) { camH += wrap(h - camH) * (quietoCam ? 1 : 1 - Math.exp(-dt * 3.6)); quietoCam = false; return camH; }
  function ponEscuela(si = !escuela, calla) { escuela = !!si; if (!calla) { try { localStorage.setItem('si3d-escuela', escuela ? '1' : '0'); } catch (e) { /* sin almacén */ } avisos.textContent = ''; di(escuela ? 'Modo autoescuela' : 'Modo libre', escuela ? 'Te avisa de lo que haces mal y de lo que haces bien.' : 'Conduces sin avisos.', '', 2.4); } rotula(bEsc, 'Modo ', escuela ? 'autoescuela' : 'libre', ''); bEsc.classList.toggle('on', escuela); pintaHud(); }
  function ponZonas() { if (!M) return; v.D(M.yo.d.id).zonas = zonas; rotula(bZon, 'Zonas de visión: ', zonas ? 'sí' : 'no', 'Zonas: '); bZon.classList.toggle('on', zonas); }
  // si detrás hay una fachada, la cámara se queda de este lado y mira desde más arriba
  let hueco = 1; function ajusta(p, q, dt) { if (!M || cam === 'arriba') return; const dx = p.x - q.x, dz = p.z - q.z, d = Math.hypot(dx, dz); if (d < 1) return; const f = Math.min(1, Math.max(0.09, (M.libreHasta(q.x, -q.z, dx / d, -dz / d, d + 0.8) - 0.8) / d)); hueco += (f - hueco) * (1 - Math.exp(-dt * (f < hueco ? 9 : 2.2))); if (hueco > 0.995) return; const alto = p.y - q.y, r2 = d * d + alto * alto, n = d * hueco; p.x = q.x + dx * hueco; p.z = q.z + dz * hueco; p.y = q.y + Math.sqrt(Math.max(alto * alto, r2 - n * n)); }
  function ponNivel(n) { nivel = n || TRAFICO[(TRAFICO.findIndex(q => q[0] === nivel) + 1) % 3][0]; try { localStorage.setItem('autoescuela-trafico', nivel); } catch (e) { /* no se guarda */ } if (M) arranca(); }
  const pulsa = l => { if (M && !M.w.choque) { M.ponInter(l); pintaHud(true); } };

  // ---------- cada imagen ----------
  function cuadro(dt) {
    if (!M) return; if (E.sel !== M.yo.d.id) E.sel = M.yo.d.id; const w = M.w;
    if (tapa) { tapa += dt; if (tapa > 0.32 && w.fin) { M.vuelve(); w.fin = 0; camH = M.yo.m.h; quietoCam = true; if (cam !== 'dentro') ponCam(cam, true); } if (tapa > 0.55) { telon.classList.remove('si'); tapa = 0; } if (w.fin) { E.t = M.paso(dt, { gas: 1 }); return; } }
    if (w.fin && !tapa) { tapa = 0.001; telon.classList.add('si'); }
    if (T.r || pad.reb || auto > 0) { const d = dt * 2.4; if (auto > 0) auto -= d; E.t = M.retrocede(d); if (auto <= 0 && auto > -1 && !T.r && !pad.reb) auto = 0; vistos = Math.min(vistos, M.avisos.length); }
    else {
      const vivo = performance.now() - lejos.t < 700, k = { gas: T.arrowup || T.w || pad.gas || (vivo && lejos.gas) ? 1 : 0, atras: T.arrowdown || T.s || pad.atras || (vivo && lejos.atras) ? 1 : 0, giro: (T.arrowright || T.d || pad.der ? 1 : 0) - (T.arrowleft || T.a || pad.izq ? 1 : 0), corre: T.shift, fuerte: T[' '] || (vivo && lejos.fuerte), vol: vivo ? lejos.vol : null };
      E.t = M.paso(dt, k);
    }
    // un golpe: se abolla y se ofrece volver atrás
    if (w.choque && !E.choque) { const con = M.A.find(a => a.d.id === w.con); if (con) { E.choque = { id: M.yo.d.id, con: con.d.id, tipo: 'choque', t: w.choque }; try { E.golpe = analizaChoque(E.sim, E.choque, E.opGolpe); } catch (e) { E.golpe = null; console.warn('Golpe:', e); } } vChoque = w.choque; } else if (!w.choque && E.choque) { E.choque = E.golpe = null; }
    if (w.choque && carta.hidden && w.t > w.choque + 1.3) ponCarta(); else if (!w.choque && !carta.hidden) carta.hidden = true;
    for (; vistos < M.avisos.length; vistos++) { const a = M.avisos[vistos]; if (a.k === 'choque' || a.k === 'atropello' || !escuela) continue; di(a.k === 'rapido' ? `Vas a más de ${a.lim} km/h` : a.k === 'toque' ? 'Has tocado ' + a.con : a.txt, a.sub ? a.sub : a.k === 'rapido' ? 'Es el máximo de esta calle.' : PORQUE[a.k], a.bien ? 'bien' : a.leve ? '' : 'mal', a.bien && !a.sub ? 2.2 : a.sub ? 4.4 : 3.8); }
    if (w.pita && w.t - w.pita < 0.2 && w.pita !== cuadro.pito) { cuadro.pito = w.pita; pita(); }
    if (M.abierto) { const H = M.enEl(E.t); cosas.pon(H, M.est.find(o => o.est === 'obra')); if (Math.abs(H.lluvia - llueve) > 0.09 || (H.lluvia !== llueve && (H.lluvia === 0 || H.lluvia === 1))) moja(H.lluvia); sirena(); }
    const ya = performance.now(); if (ya - tHud > 90) { tHud = ya; pintaHud(); }
  }
  function ponCarta() {
    const w = M.w, a = M.A.find(q => q.d.id === w.con), pie = !!w.conPie; carta.textContent = ''; carta.append(el('h3', { textContent: pie ? 'Has atropellado a una persona' : 'Has chocado' }), el('p', { textContent: `${a ? (pie ? 'Ibas' : `Con ${a.d.tipo === 'perro' ? 'un perro' : a.bici ? 'una bici' : a.amb ? 'la ambulancia' : a.est ? 'un vehículo parado' : a.fijo ? 'uno aparcado' : a.d.tipo === 'moto' ? 'una moto' : a.d.tipo === 'furgo' ? 'una furgoneta' : 'otro coche'}. El golpe ha sido`) : `Contra ${w.contra || 'un edificio'}. Ibas`} a ${Math.round(w.vGolpe)} km/h.` }),
      el('div', { className: 'fila' }, bt('↶ Volver a antes', () => { auto = Math.min(5.5, M.memoria - 0.1) + (w.t - w.choque); }, 'Rebobina unos segundos y sigues tú', 'on'), bt('Empezar otra vez', otra), bt('Salir', sale))); carta.hidden = false;
  }
  function pintaHud(todo) {
    if (!M) return; const w = M.w, m = M.yo.m, k = Math.abs(m.v) * 3.6, L = M.limite(), dest = (performance.now() / 1000 * 1.5) % 1 < 0.5; kmh.firstChild.textContent = Math.round(k); kmh.lastChild.textContent = m.v < -0.05 ? 'atrás' : 'km/h'; if (L) limite.textContent = L; kmh.classList.toggle('pasa', !!L && k > L + 3);
    inI.classList.toggle('da', (w.inter === 'izq' || w.inter === 'emerg') && dest); inD.classList.toggle('da', (w.inter === 'der' || w.inter === 'emerg') && dest); inE.classList.toggle('da', w.inter === 'emerg' && dest);
    if (M.abierto) { pintaPlano(); const c = M.calle(); if (c) calle = c; }
    dato.textContent = !escuela ? (M.abierto ? calle : '') : M.abierto ? `${calle} · Resueltos: ${w.resueltos} · Fallos: ${w.faltas}` : w.cruces || w.faltas ? `Cruces: ${w.cruces} · Fallos: ${w.faltas}` : ''; if (todo) { rotula(bTra, 'Tráfico: ', TRAFICO.find(q => q[0] === nivel)[1], 'Tráfico '); rotula(bCam, 'Cámara: ', CAMS.find(q => q[0] === cam)[1]); }
  }

  // ---------- lo propio del barrio: lluvia, sirena y plano ----------
  let calle = ''; function moja(x) { tiempo0 ||= { ...E.tiempo }; llueve = x; v.ponTiempo({ lluvia: Math.min(1, Math.max(tiempo0.lluvia || 0, x * 0.62)) }); }
  // la sirena: dos tonos, más fuerte cuanto más cerca
  function calla() { if (sir) { try { sir.o.stop(); } catch (e) { /* ya parada */ } sir = null; } }
  function sirena() { const a = M.A.find(q => q.amb), fuera = !a || a.m.fuera || !!M.w.choque || !E.play; if (fuera) { calla(); return; } try { au ||= new (window.AudioContext || window.webkitAudioContext)(); if (!sir) { const o = au.createOscillator(), g = au.createGain(), f = au.createBiquadFilter(); o.type = 'square'; f.type = 'lowpass'; f.frequency.value = 1500; g.gain.value = 0; o.connect(f); f.connect(g); g.connect(au.destination); o.start(); sir = { o, g }; } const d = Math.hypot(a.m.x - M.yo.m.x, a.m.y - M.yo.m.y), t = au.currentTime; sir.o.frequency.setTargetAtTime((M.t * 1.6) % 1 < 0.5 ? 660 : 880, t, 0.012); sir.g.gain.setTargetAtTime(0.035 / (1 + (d / 16) ** 2), t, 0.08); } catch (e) { /* sin sonido */ } }
  let fondo = null; function pintaPlano() {
    const W = plano.width, H = plano.height, k = Math.min(W / 316, H / 206), X = x => W / 2 + x * k, Y = y => H / 2 - y * k, c = plano.getContext('2d');
    if (!fondo) { fondo = document.createElement('canvas'); fondo.width = W; fondo.height = H; const f = fondo.getContext('2d'), pinta = (P, col) => { f.fillStyle = col; f.beginPath(); P.forEach((p, i) => (i ? f.lineTo(X(p[0]), Y(p[1])) : f.moveTo(X(p[0]), Y(p[1])))); f.fill(); }; pinta(BORDE, '#79828f'); for (const m of MANZANAS) pinta(m.acera, m.i === 1 && m.j === 1 ? '#3d6b47' : '#2a313c'); f.fillStyle = '#3d6b47'; f.beginPath(); f.arc(X(NUDOS[5].x), Y(NUDOS[5].y), GLO.isla * k, 0, 7); f.fill(); for (const N of NUDOS) if (N.luces) { f.fillStyle = '#ffd34d'; f.beginPath(); f.arc(X(N.x), Y(N.y), 3.4, 0, 7); f.fill(); } }
    c.clearRect(0, 0, W, H); c.drawImage(fondo, 0, 0); for (const a of M.coches) if (!a.m.fuera) { c.fillStyle = a.amb ? '#ff5b50' : '#dfe5ee'; c.beginPath(); c.arc(X(a.m.x), Y(a.m.y), a.amb ? 5 : 3, 0, 7); c.fill(); } for (const a of M.est) if (!a.m.fuera) { c.fillStyle = '#ffb224'; c.beginPath(); c.arc(X(a.m.x), Y(a.m.y), 4.4, 0, 7); c.fill(); }
    const m = M.yo.m; c.save(); c.translate(X(m.x), Y(m.y)); c.rotate(-m.h); c.fillStyle = '#4f9cff'; c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.moveTo(12, 0); c.lineTo(-8, 7.5); c.lineTo(-4, 0); c.lineTo(-8, -7.5); c.closePath(); c.fill(); c.stroke(); c.restore();
  }

  // ---------- teclas ----------
  const escribe = () => { const a = document.activeElement; return a && /INPUT|TEXTAREA|SELECT/.test(a.tagName) && a.type !== 'range'; };
  addEventListener('keydown', e => {
    if (!M || escribe() || e.ctrlKey || e.metaKey) return; const k = e.key.toLowerCase();
    if (/^(arrow(up|down|left|right)|[wasdr]| |shift)$/.test(k)) { T[k] = 1; e.preventDefault(); } else if (!e.repeat) { if (k === 'escape') sale(); else if (k === 'c') ponCam(); else if (k === 'l') ponEscuela(); else if (k === 'q') pulsa('izq'); else if (k === 'e') pulsa('der'); else if (k === 'x') pulsa('emerg'); else return; } else return; e.stopPropagation();
  }, true);
  addEventListener('keyup', e => { T[e.key.toLowerCase()] = 0; }, true); addEventListener('blur', () => { for (const k in T) T[k] = 0; });

  function pintaBoton() { const b = $('#bLibre'); b.hidden = !puedeLibre(E.esc); }
  return {
    get activo() { return !!M; }, get mundo() { return M; }, empieza, suelta, sale, otra, cuadro, rumboCam, ajusta, ponCam, ponNivel, boton: pintaBoton, alterna: () => (M ? sale() : empieza()),
    // lo que manda el teléfono que hace de mando: q = 'maneja' con { gas, atras, vol, fuerte }, o una orden suelta
    manda(q, x) { if (q === 'entra') { empieza(); return; } if (!M) return; if (q === 'maneja') Object.assign(lejos, { gas: x.gas ? 1 : 0, atras: x.atras ? 1 : 0, vol: x.vol == null ? null : lim(+x.vol || 0, -1, 1), fuerte: x.fuerte ? 1 : 0, t: performance.now() }); else if (q === 'reb') pad.reb = x ? 1 : 0; else if (q === 'antes') auto = Math.min(5.5, M.memoria - 0.1) + (M.w.choque ? M.w.t - M.w.choque : 0); else if (q === 'inter') pulsa(x); else if (q === 'cam') ponCam(); else if (q === 'zonas') { zonas = !!x; ponZonas(); } else if (q === 'escuela') ponEscuela(!!x); else if (q === 'nivel') ponNivel(x); else if (q === 'otra') otra(); else if (q === 'sale') sale(); },
    // lo que enseña el mando
    resumen() { if (!M) return null; const w = M.w, m = M.yo.m; return { v: Math.round(Math.abs(m.v) * 3.6), atras: m.v < -0.05 ? 1 : 0, lim: M.limite(), inter: w.inter || '', cam, nivel, zonas: zonas ? 1 : 0, esc: escuela ? 1 : 0, choque: w.choque && w.t > w.choque + 1 ? (w.conPie ? 2 : 1) : 0, cruces: w.cruces, faltas: w.faltas, ...(M.abierto ? { calle, res: w.resueltos } : {}), av: escuela && M.avisos.length ? [M.avisos.length, M.avisos[M.avisos.length - 1].txt, M.avisos[M.avisos.length - 1].bien ? 1 : 0] : null }; },
  };
}

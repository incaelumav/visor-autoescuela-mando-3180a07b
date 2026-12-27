// enlace_mando.js — lado de la pantalla grande del «mando desde el móvil» del visor de autoescuela.
// Pone el botón «Móvil» arriba. Al pulsarlo sale una ventanita con un código QR: el móvil lo lee, abre mando.html y se enlaza
// con esta pantalla. Desde ahí el móvil elige escena, mueve la línea de tiempo, cambia de vista y de vehículo, enciende luces
// y mueve la cámara. Lleva su propia copia del «cable» del mando del otro visor (canal.js y repetidor.js, copiados tal cual).
//
// Del mando a la pantalla:                              De la pantalla al mando:
//   { t:'hola' }                                          { t:'cat', escenas:[{id, titulo, variantes:[{n, ok}]}] }   al enlazar
//   { t:'escena', id, v }                                 { t:'estado', ... }   cuando algo cambia (ver estado())
//   { t:'play' } { t:'ini' } { t:'paso', d } { t:'ir', x }   (x: 0-1 de la duración)   { t:'t', x, s, dur, play }   varias veces por segundo
//   { t:'vel', v }  { t:'modo', m }  { t:'sel', id }  { t:'amb', a }  { t:'cal', q }       { t:'pos', l:[[id, x, z, g, rx, rz, rg]], fr }   dónde está cada vehículo (y su remolque) y el frente del elegido
//   { t:'luz', k }  { t:'prueba', k }  { t:'ver', k, si }   (k: zonas | rutas | nombres | giraCon)   { t:'cam', az, pol, r, tx, tz }   cómo mira la pantalla
//   { t:'cam', az, pol, r }   la vista como la lleva la bola: giro, altura y distancia            { t:'mapa', url, lado }   la glorieta vista desde arriba, para el plano
//   { t:'pan', g, sx, sy }    desplaza: lo arrastrado desde que empezó el gesto g, en alturas de pantalla   { t:'pong', n }
//   { t:'vista', eje:'F|T|D|I|A' }   de frente, trasera, derecha, izquierda o desde arriba del vehículo elegido
//   { t:'cabeza', dx, dy }  { t:'zoom', f }  { t:'mira', y }   desde dentro: girar la cabeza, acercar, mirar a un lado
//   { t:'desf', id, d }  { t:'desfCero' }  { t:'ping', n }  { t:'recarga' }
// Lo nuevo de la versión 6 (lados al seguir, retrovisores, cosas por vehículo, marcadores, capturas, ajustes, reglas) está en PROTOCOLO_mando_v6.md,
// con lo de la versión 7 (favoritos y ficha del golpe) al final.
// La pantalla comprueba cada orden; lo que no está en esta lista no hace nada. Las órdenes de botones se hacen pulsando
// el mismo botón de la pantalla, así el mando y el ratón hacen siempre lo mismo.
import { abreCanal, nuevaSala, limpiaSala, salaBonita, cargaGuion } from './canal.js';

const AMBS = ['dia', 'atardecer', 'noche', 'niebla', 'lluvia'];
const VERSION_MANDO = 8;   // súbelo al cambiar mando.html o mando_movil.js: va en el QR para que el móvil no use el programa guardado
// Dónde está publicada la página del mando. Vacío: la de al lado de esta página (vale si el visor está en una web; en «localhost» el móvil no llega).
const WEB_MANDO = 'https://incaelumav.github.io/visor-autoescuela-mando-3180a07b/';   // repositorio aparte, solo con el mando (copia en Visor3D_trabajo\\github_autoescuela_mando)
const QR_URL = 'https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.js';
const QR_SRI = 'sha384-8FWZA6BGMXhsfO+BLtrJK0We6gg5o1JyO8xQm6peWDEUs17ACA5ziE/NIAkl9z2k';
const GUARDA = 'autoescuela-mando-sala', GUARDA_WEB = 'autoescuela-mando-web';
const PAR = new URLSearchParams(location.search);
const PROY = PAR.has('proyeccion');           // solo el 3D y el QR: para el proyector del aula
const VIA = PAR.get('via') === 'bc' ? 'bc' : 'peer';
const LOCAL = PAR.has('mandolocal');     // usa la página del mando de al lado en vez de la publicada: para probar en dos pestañas
const EN_CASA = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);

const ESTILO = `
#bMovil { white-space: nowrap; }
#bMovil.on { background: #2e9d57; border-color: #2e9d57; color: #fff; }
#vMovil { position: absolute; left: 10px; top: 64px; z-index: 8; width: 270px; padding: 12px 13px; display: none; }
#vMovil.abierta { display: block; }
#vMovil h4 { margin: 0 0 6px; font-size: 14px; }
#vMovil canvas { display: block; width: 100%; height: auto; background: #fff; border-radius: 8px; image-rendering: pixelated; }
#vMovil .cod { font: 600 17px ui-monospace, Consolas, monospace; letter-spacing: 1px; text-align: center; margin: 8px 0 4px; }
#vMovil .est { font-size: 12.5px; text-align: center; padding: 4px 6px; border-radius: 7px; background: rgba(255,255,255,.07); }
#vMovil .est.si { background: #2e9d57; color: #fff; }
#vMovil .nota { margin-top: 8px; }
#vMovil .fila { margin-top: 8px; }
#vMovil a { color: #8fc1ff; }
#vMovilOtro { position: absolute; left: 50%; top: 12px; transform: translateX(-50%); z-index: 9; max-width: min(560px, calc(100% - 24px)); padding: 10px 14px; border-radius: 10px; background: #b96a12; color: #fff; font-size: 13.5px; line-height: 1.35; box-shadow: 0 4px 16px rgba(0,0,0,.45); display: none; }
#vMovilOtro.si { display: block; }
body.proy #panel, body.proy #arriba, body.proy #mira { display: none !important; }
body.proy #abajo { right: 10px; }
body.proy #vMovil { display: block; left: auto; right: 14px; top: 14px; }
body.proy.enlazado #vMovil { display: none; }
`;

export function iniciaMando(v) {
  const $ = s => document.querySelector(s), E = v.E;
  const st = document.createElement('style'); st.textContent = ESTILO; document.head.appendChild(st);
  if (PROY) document.body.classList.add('proy');

  // botón y ventanita
  const b = document.createElement('button'); b.id = 'bMovil'; b.textContent = 'Móvil'; b.title = 'Manejar el visor desde el móvil';
  $('#arriba').appendChild(b);
  const w = document.createElement('div'); w.id = 'vMovil'; w.className = 'caja';
  w.innerHTML = `<h4>Manejarlo desde el móvil</h4><canvas width="10" height="10"></canvas><div class="cod"></div><div class="est">Preparando…</div>
    <div class="nota" id="vMovilNota"></div>
    <div class="fila"><button id="vMovilCopia">Copiar enlace</button><button id="vMovilNuevo" title="Cambia el código: el móvil enlazado deja de mandar">Código nuevo</button><button id="vMovilCierra">Cerrar</button></div>`;
  document.body.appendChild(w);
  const cv = w.querySelector('canvas'), est = w.querySelector('.est');
  // Aviso de «mando equivocado»: el teléfono ha enlazado con la página del mando del otro visor (el del BMW), que entiende el código pero no las opciones de aquí.
  const otro = document.createElement('div'); otro.id = 'vMovilOtro'; document.body.appendChild(otro);
  otro.innerHTML = '<b>Ese no es el mando de educación vial.</b> El teléfono ha enlazado con el mando del otro visor (el del BMW): mueve la vista, pero no trae las opciones de aquí. En el teléfono, cierra esa aplicación y <b>lee este QR con la cámara normal</b> (no con «Escanear el QR» de la aplicación Mando). Arriba tiene que poner «Mando v' + VERSION_MANDO + '».';
  const AVISO_OTRO = 'Este es el mando del otro visor (BMW): por eso faltan opciones. Para el de educación vial, sal de esta aplicación y lee el QR con la cámara del teléfono.';
  let otroMando = false, avisoOtro = '';
  function ponOtro(si) {
    if (si === otroMando) return; otroMando = si; otro.classList.toggle('si', si);
    if (si) { clearTimeout(tCierra); w.classList.add('abierta'); coloca(); avisoOtro = ' '; setTimeout(() => { if (otroMando) { avisoOtro = AVISO_OTRO; cuenta(false); } }, 700); }
  }
  const coloca = () => { if (!PROY) w.style.top = Math.round($('#arriba').getBoundingClientRect().bottom + 8) + 'px'; };   // justo debajo de la barra de arriba, ocupe una línea o dos
  b.onclick = () => { w.classList.toggle('abierta'); if (w.classList.contains('abierta')) { coloca(); arranca(); } };
  addEventListener('resize', coloca);
  $('#vMovilCierra').onclick = () => w.classList.remove('abierta');

  let tCierra = 0, canal = null, sala = limpiaSala(PAR.get('sala') || PAR.get('s') || localStorage.getItem(GUARDA) || ''), enlazado = false;
  if (sala.length < 8) sala = nuevaSala();
  // dirección de la página del mando: la que se diga en ?mandoen= (se recuerda), la publicada o la de al lado
  if (PAR.get('mandoen')) localStorage.setItem(GUARDA_WEB, PAR.get('mandoen'));
  const base = () => { const g = LOCAL ? '' : (localStorage.getItem(GUARDA_WEB) || WEB_MANDO); try { return new URL('mando.html', g || location.href); } catch (e) { return new URL('mando.html', location.href); } };
  const enlace = () => { const u = base(); u.search = '?sala=' + sala + '&v=' + VERSION_MANDO + (VIA === 'bc' ? '&via=bc' : ''); return u.href; };

  async function pintaQR() {
    w.querySelector('.cod').textContent = salaBonita(sala);
    const u = enlace(), sinPaso = EN_CASA && !(localStorage.getItem(GUARDA_WEB) || WEB_MANDO) && !LOCAL;
    $('#vMovilNota').innerHTML = sinPaso
      ? 'Esta página está abierta en «localhost» y el móvil no puede entrar ahí: falta publicar la página del mando en una web. Para probarlo en este ordenador: <a href="' + u.replace(/"/g, '') + '" target="_blank">abrir el mando en otra pestaña</a>.'
      : 'Lee el código con la cámara del móvil. Si los dos aparatos están en la misma wifi enlaza directo.';
    try {
      await cargaGuion(QR_URL, QR_SRI); const q = window.qrcode(0, 'M'); q.addData(u); q.make();
      const n = q.getModuleCount(), m = 4, px = 6; cv.width = cv.height = (n + m * 2) * px;
      const c = cv.getContext('2d'); c.fillStyle = '#fff'; c.fillRect(0, 0, cv.width, cv.height); c.fillStyle = '#000';
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) c.fillRect((x + m) * px, (y + m) * px, px, px);
    } catch (e) { console.warn('Mando: no se pudo dibujar el QR', e); }
  }
  $('#vMovilCopia').onclick = async () => { try { await navigator.clipboard.writeText(enlace()); $('#vMovilCopia').textContent = 'Copiado'; setTimeout(() => { $('#vMovilCopia').textContent = 'Copiar enlace'; }, 1500); } catch (e) { prompt('Enlace del mando:', enlace()); } };
  $('#vMovilNuevo').onclick = () => { if (canal) canal.cierra(); canal = null; sala = nuevaSala(); arranca(); };

  function arranca() {
    localStorage.setItem(GUARDA, sala); pintaQR();
    if (canal) return;
    canal = abreCanal({ sala, papel: 'visor', via: VIA, recibe, estado: (txt, si) => {
      enlazado = si; if (!si) ponOtro(false); est.textContent = txt; est.classList.toggle('si', si); b.classList.toggle('on', si); document.body.classList.toggle('enlazado', si);
      if (si) { ultimo = ''; cuenta(true); clearTimeout(tCierra); tCierra = setTimeout(() => { if (enlazado && !otroMando) w.classList.remove('abierta'); }, 1600); }   // enlazado: la ventanita se quita sola
    } });
  }

  // ---------- lo que se le cuenta al mando ----------
  const cat = () => ({ t: 'cat', v: VERSION_MANDO, grupos: v.GRUPOS.filter(g => v.ESCENAS.some(e => v.grupoDe(e) === g.id)).map(g => ({ id: g.id, nombre: g.nombre })),
    escenas: v.ESCENAS.map(e => ({ id: e.id, titulo: e.titulo, corto: v.cortoDe(e), grupo: v.grupoDe(e), n: v.nDe(e), variantes: e.variantes.map(x => ({ n: x.n, ok: !!x.ok })) })) });
  const r2 = x => +(+x).toFixed(2);
  // La ficha del golpe en números: las frases las monta el mando. null: en esta escena no hay golpe. undefined (no viaja): este visor no lo tiene.
  function golpe() {
    const G = E.golpe; if (G === undefined) return undefined; if (!G) return null;
    try {
      const op = E.opGolpe || {}, uno = (r, o) => ({ id: r.id, fijo: r.fijo ? { nombre: r.nombre, txt: G.fijo ? `${G.fijo.txt} Son unos ${Math.round(G.fijo.kJm)} kJ por metro de ancho.` : '' } : undefined, blando: r.persona ? 1 : r.animal ? 2 : 0, deBlando: o.persona ? 1 : 0, conFijo: o.fijo ? 1 : undefined, vDa: r2(G.debil === r ? G.vAtropello : o.v), v: r2(r.v), atras: r.atras ? 1 : 0, lado: r.lado, dv: r2(r.dv), caida: r2(r.caida), gCon: r2(r.gCon), gSin: r2(r.gSin) });
      return { nombre: G.nombre, x: +(G.t / E.sim.dur).toFixed(4), vRel: r2(G.vRel), kJ: r2(G.kJ), a: uno(G.a, G.b), b: uno(G.b, G.a), opc: G.debil ? 0 : 1, cint: op.cinturon !== false ? 1 : 0, carga: +op.carga || 0,
        bulto: G.carga && !G.a.persona ? { kg: G.carga.kg, v: r2(G.carga.v), caida: r2(G.carga.caida) } : null, abolla: E.verGolpe !== false ? 1 : 0, ficha: $('#fichaGolpe') && !$('#fichaGolpe').hidden ? 1 : 0,
        nino: op.sillita === true ? 'si' : op.sillita || '', sobre: +op.sobrecarga || 0,
        dNino: G.nino ? { txt: G.nino.txt, aviso: G.nino.aviso, sillita: G.nino.sillita ? 1 : 0, v: r2(G.nino.v), kg: G.nino.kg, brazos: r2(G.nino.kgEnBrazos) } : null,
        dSobre: G.sobrecarga && !G.debil ? { kg: G.sobrecarga.kg, v: r2(G.sobrecarga.vMarcha), d0: r2(G.sobrecarga.frenadaNormal), d: r2(G.sobrecarga.frenada), aviso: G.sobrecarga.aviso } : null,
        notas: (G.notas || []).map(n => ({ txt: n.txt, de: n.de })), aviso: G.aviso };
    } catch (err) { console.warn('Mando: sin ficha del golpe', err); return undefined; }
  }
  function estado() {
    const s = E.sim, hex = c => '#' + c.toString(16).padStart(6, '0');
    const ve = [];      // (la hoja «Qué ve el conductor» del mando ya no existe: eso se mira en la pantalla grande)
    const des = {}; for (const a of s.actores) des[a.d.id] = -(E.desf[a.d.id] || 0);
    // al mando del otro visor se le pone el aviso donde él sabe enseñarlo: el nombre de la cabecera y un mensaje en pantalla
    const paraOtro = otroMando ? { mando: base().href, obj: { nombre: 'Mando equivocado: lee el QR con la cámara', largo: 4.3, ancho: 1.8, coche: 1 }, ver: { texto: avisoOtro, ok: 0 } } : {};
    const de = {}; for (const a of s.actores) { const d = v.D(a.d.id), o = de[a.d.id] = {}; for (const k of v.CLAVES) o[k] = d[k] ? 1 : 0; }
    const tr = E.bucle === 'marc' ? (E.tramo || v.tramoDe(E.t)).map(x => +(x / s.dur).toFixed(4)) : null;
    return { ...paraOtro, t: 'estado', esc: E.esc.id, iVar: E.iVar, dur: +s.dur.toFixed(2), vel: E.vel, modo: E.modo, lado: E.lado, mirar: E.mirar, espejo: E.espejo, sel: E.sel, amb: E.amb, cal: String(E.calidad),
      espejos: (v.VISION[(s.actores.find(a => a.d.id === E.sel) || s.actores[0]).d.tipo].espejos || []).map(e => e.n),
      actores: s.actores.map(a => { const T = v.TIPOS[a.d.tipo], o = v.veh[a.d.id]; return { id: a.d.id, nombre: v.nombreDe(a), nombre0: a.d.nombre, tipo: T.nombre, color: hex(a.d.color), modelo: (o && o.v.modelo) || '', L: T.L, W: T.W, rem: T.rem ? [T.rem.L, T.rem.W] : 0, z: (a.d.id !== E.sel && o && o.ve && o.ve.z) || '' }; }),
      R: s.g.Rout, R0: s.g.R0, lim: { polMin: 0.02, polMax: +v.ctl.maxPolarAngle.toFixed(3), rMin: v.ctl.minDistance, rMax: v.ctl.maxDistance },
      de, zonas: v.alguno('zonas') ? 1 : 0, rutas: v.alguno('ruta') ? 1 : 0, nombres: v.alguno('nombre') ? 1 : 0, des,
      ambs: AMBS, marc: E.marc.filter(m => m <= s.dur).map(m => +(m / s.dur).toFixed(4)), bucle: E.bucle, tramo: tr, fotos: E.fotos.map(f => +f.t.toFixed(2)),
      aj: { brillo: r2(v.amb.aj.brillo), niebla: r2(v.amb.aj.niebla), farolas: r2(v.amb.aj.farolas), sol: r2(v.amb.aj.sol) },
      reglas: E.reglas.map(r => [r2(r.a[0]), r2(r.a[1]), r2(r.b[0]), r2(r.b[1]), r2(r.m)]),
      frenos: E.frenos.map(f => ({ id: f.id, p: f.p, m: r2(f.m), v0: Math.round(f.v0), v1: Math.round(f.v1), x0: +(f.t0 / s.dur).toFixed(4), x1: +(f.t1 / s.dur).toFixed(4) })),
      rotulo: $('#rotulo').textContent, rotMal: $('#rotulo').className === 'mal', res: $('#resultado').textContent, resMal: $('#resultado').className === 'mal',
      marcas: (E.rotulos || []).filter(r => r.t > 0).map(r => +(r.t / s.dur).toFixed(4)), choque: E.choque ? +(E.choque.t / s.dur).toFixed(4) : -1,
      titulo: E.esc.titulo, corto: v.cortoDe(E.esc), grupo: v.grupoDe(E.esc), n: v.nDe(E.esc), norma: E.esc.norma, fuente: E.esc.fuente, ve,
      favs: Array.isArray(v.favs) ? v.favs : undefined, golpe: golpe(), clase: v.clase ? v.clase.sitio() : undefined, letra: document.body.classList.contains('grande') ? 1 : 0 };
  }
  let ultimo = '', tAnt = -1, playAnt = null, ultPos = '', ultCam = '', mapaDe = '', mapaUrl = '';
  const r3 = x => +x.toFixed(3);
  // La glorieta vista desde arriba, en pequeño, para el plano del mando. Sale del lienzo de colores lisos del suelo (norte arriba).
  function mapa() {
    const su = v.suelo, ud = su && su.grupo.userData, clave = claveMapa(); if (!ud || !ud.info) return null;
    if (mapaDe !== clave) {
      const L = ud.lienzo; if (!L) return null;
      const lado = Math.min(ud.info.lado, 2 * (E.sim.g.Rout + 85)), px = lado * ud.info.ppm, T = Math.round(Math.max(640, Math.min(1600, px))), c = document.createElement('canvas'); c.width = c.height = T;      // tan grande como dé el dibujo del suelo (hasta 1600): al acercar el plano en el móvil no se ve a cuadros
      const g2 = c.getContext('2d'); g2.imageSmoothingQuality = 'high'; g2.drawImage(L, (L.width - px) / 2, (L.height - px) / 2, px, px, 0, 0, T, T);
      mapaUrl = JSON.stringify({ t: 'mapa', url: c.toDataURL('image/jpeg', 0.86), lado: r3(lado) }); mapaDe = clave; c.width = c.height = 0;
    }
    return JSON.parse(mapaUrl);
  }
  let mapaEnviado = '', catEnviado = '';
  const claveMapa = () => E.esc.id + JSON.stringify(E.esc.glorieta || E.esc.cruce || E.esc.via || 0), huellaCat = () => v.ESCENAS.map(e => e.id + e.titulo + e.variantes.length).join();      // los casos propios cambian con el móvil enlazado
  function cuenta(todo) {
    if (!canal || !enlazado) return;
    if (!todo && huellaCat() !== catEnviado) { catEnviado = huellaCat(); canal.manda(cat()); }
    if (todo) { catEnviado = huellaCat(); canal.manda(cat()); mapaEnviado = ''; ultimo = ultPos = ultCam = ''; }   // el mando acaba de llegar (o se ha recargado): se le cuenta todo otra vez
    const e = estado(), j = JSON.stringify(e);
    if (j !== ultimo) { ultimo = j; canal.manda(e); }
    if (mapaEnviado !== claveMapa()) { try { const m = mapa(); if (m) { canal.manda(m); mapaEnviado = claveMapa(); } } catch (err) { console.warn('Mando: sin mapa para el plano', err); mapaEnviado = claveMapa(); } }
    rapido(todo);
  }
  // Lo que cambia sin parar (tiempo, vehículos, cámara) sale más a menudo y, si se pierde uno, vale el siguiente.
  function rapido(todo) {
    if (!canal || !enlazado) return;
    if (E.t !== tAnt || E.play !== playAnt || todo) { tAnt = E.t; playAnt = E.play; canal.manda({ t: 't', x: +(E.t / E.sim.dur).toFixed(4), s: +E.t.toFixed(2), dur: +E.sim.dur.toFixed(2), play: E.play }, !todo && E.play); }
    const l = v.manejo.posiciones();
    const p = { t: 'pos', l, fr: r3(v.manejo.frente()) }, jp = JSON.stringify(p); if (jp !== ultPos) { ultPos = jp; canal.manda(p, !todo && E.play); }
    const c = v.manejo.leeCam(), q = { t: 'cam', az: r3(c.az), pol: r3(c.pol), r: +c.r.toFixed(2), tx: +c.tx.toFixed(2), tz: +c.tz.toFixed(2) }, jc = JSON.stringify(q); if (jc !== ultCam) { ultCam = jc; canal.manda(q, !todo); }
  }
  setInterval(() => cuenta(false), 200); setInterval(() => rapido(false), 80);

  // ---------- órdenes del mando ----------
  const pulsa = sel => { const x = $(sel); if (x) x.click(); };
  // Pulsa un botón de la ficha del golpe. Esos botones solo existen con la ficha abierta: si no lo está, se abre, se pulsa y se deja todo como estaba.
  function pulsaFicha(sel) {
    const F = $('#fichaGolpe'), L = $('#vEscenas'); if (!F || !v.abreGolpe) return; const f = F.hidden, l = L && L.hidden;
    if (f) v.abreGolpe(true); const x = F.querySelector(sel); if (x) x.click(); if (f) { F.hidden = true; if (L) L.hidden = l; }
  }
  let panG = { g: 0, sx: 0, sy: 0 };
  const esId = x => typeof x === 'string' && /^[\w-]{1,24}$/.test(x), num = x => typeof x === 'number' && isFinite(x);
  function recibe(m) {
    if (!m || typeof m.t !== 'string') return;
    switch (m.t) {
      case 'hola': ponOtro(m.app !== 'vial'); cuenta(true); break;
      case 'ping': if (num(m.n)) canal.manda({ t: 'pong', n: m.n }, true); return;
      case 'recarga': setTimeout(() => location.reload(), 150); return;
      case 'escena': if (esId(m.id) && v.ESCENAS.some(e => e.id === m.id)) { const e = v.ESCENAS.find(q => q.id === m.id); v.montaEscena(m.id, num(m.v) && e.variantes[m.v | 0] ? m.v | 0 : v.ordenVar(e)[0]); } break;      // sin decir la variante: la bien hecha
      case 'play': pulsa('#bPlay'); break;
      case 'ini': pulsa('#bIni'); break;
      case 'paso': v.paso(m.d < 0 ? -1 : 1, !!m.f); break;
      case 'ir': if (num(m.x)) v.manejo.ir(Math.max(0, Math.min(1, m.x)) * E.sim.dur); break;
      case 'vel': if ([0.1, 0.25, 0.5, 1, 2].includes(m.v)) { $('#velo').value = String(m.v); $('#velo').dispatchEvent(new Event('change')); } break;
      case 'modo': if (['libre', 'planta', 'seguir', 'dentro', 'retro'].includes(m.m)) v.ponModo(m.m, true); break;
      case 'lado': if (['F', 'T', 'D', 'I', 'A', 'fijo'].includes(m.l)) v.ponLado(m.l); break;
      case 'mirar': if (['F', 'T', 'D', 'I'].includes(m.l)) v.ponMirar(m.l); break;
      case 'espejo': if (['izq', 'int', 'der'].includes(m.n)) v.ponEspejo(m.n); break;
      case 'sel': if (esId(m.id) && E.sim.actores.some(a => a.d.id === m.id)) v.elige(m.id); break;
      case 'amb': if (AMBS.includes(m.a)) v.ponAmbiente(m.a); break;
      case 'aj': if (['brillo', 'niebla', 'farolas', 'sol'].includes(m.k) && num(m.v)) v.ponAjuste(m.k, Math.max(0, Math.min(2, m.v))); break;
      case 'ajCero': v.ajustesCero(); break;
      case 'cal': if (['auto', '2', '1', '0'].includes(m.q)) v.ponCalidad(m.q); break;
      case 'pon': if (v.CLAVES.includes(m.k) && (m.id === 'todos' || (esId(m.id) && E.sim.actores.some(a => a.d.id === m.id)))) v.pon(m.k, m.id); break;
      case 'nombre': if (esId(m.id) && typeof m.txt === 'string') v.ponNombre(m.id, m.txt.slice(0, 24)); break;
      case 'ver': { const k = { zonas: 'zonas', rutas: 'ruta', nombres: 'nombre' }[m.k]; if (k) v.pon(k, 'todos', !!m.si); break; }      // interruptor general (todos los vehículos)
      case 'marca': v.marca(); break;
      case 'marcaIr': v.marcaIr(m.d < 0 ? -1 : 1); break;
      case 'marcasFuera': v.marcasFuera(); break;
      case 'bucle': if (['no', 'todo', 'marc'].includes(m.b)) v.ponBucle(m.b); break;
      case 'foto': v.foto(); break;
      case 'fotoIr': if (num(m.i)) v.irFoto(m.i | 0); break;
      case 'fotoQuita': if (num(m.i)) v.quitaFoto(m.i < 0 ? -1 : m.i | 0); break;
      case 'regla': if (Array.isArray(m.a) && Array.isArray(m.b) && [m.a[0], m.a[1], m.b[0], m.b[1]].every(num)) v.ponRegla(m.a[0], m.a[1], m.b[0], m.b[1]); break;
      case 'reglaQuita': if (num(m.i)) v.quitaRegla(m.i < 0 ? -1 : m.i | 0); break;
      case 'fav': if (v.ponFav && esId(m.id) && v.ESCENAS.some(e => e.id === m.id) && typeof m.si === 'boolean') v.ponFav(m.id, m.si); break;
      case 'golpe': if (!E.golpe) break;      // la ficha del golpe: cinturón, bulto suelto, niño, sobrecarga, abolladura, ir al instante del golpe y enseñarla en la pantalla grande
        if (typeof m.cint === 'boolean') pulsaFicha('[data-c="' + (m.cint ? 1 : 0) + '"]');
        if ([0, 10, 25].includes(m.carga)) pulsaFicha('[data-k="' + m.carga + '"]');
        if (['', 'si', 'sin'].includes(m.nino)) pulsaFicha('[data-s="' + m.nino + '"]');
        if ([0, 300].includes(m.sobre)) pulsaFicha('[data-m="' + m.sobre + '"]');
        if (typeof m.abolla === 'boolean' && m.abolla !== (E.verGolpe !== false)) pulsaFicha('#gAbolla');
        if (m.ir) pulsaFicha('#gIr');
        if (typeof m.ficha === 'boolean' && v.abreGolpe) v.abreGolpe(m.ficha);
        break;
      case 'clase': if (v.clase) { if (m.q === 'mom') v.clase.momento(); else if (m.q === 'ant') v.clase.anterior(); else if (m.q === 'esc') v.clase.escena(1); } break;      // los tres pasos del modo clase
      case 'letra': if (v.ponLetra && typeof m.si === 'boolean') v.ponLetra(m.si); break;
      case 'cam': if (num(m.az) && num(m.pol) && num(m.r)) { v.manejo.camara(m.az, m.pol, m.r); ultCam = ''; } return;
      case 'cabeza': if (num(m.dx) && num(m.dy)) v.manejo.orbita(m.dx, m.dy); return;
      case 'vista': if (['F', 'T', 'D', 'I', 'A'].includes(m.eje)) v.manejo.vista(m.eje); break;
      case 'zoom': if (num(m.f) && m.f > 0) v.manejo.zoom(m.f); return;
      case 'pan': if (num(m.g) && num(m.sx) && num(m.sy)) { if (panG.g !== m.g) panG = { g: m.g, sx: 0, sy: 0 }; v.manejo.desplaza(m.sx - panG.sx, m.sy - panG.sy); panG.sx = m.sx; panG.sy = m.sy; } return;
      case 'mira': if (num(m.y)) v.manejo.mira(Math.max(-175, Math.min(175, m.y))); break;
      case 'desf': { const i = esId(m.id) && $('#desfases input[data-id="' + m.id + '"]'); if (i && num(m.d)) { i.value = String(Math.max(-4, Math.min(4, m.d))); i.dispatchEvent(new Event('input')); } break; }
      case 'desfCero': pulsa('#desfCero'); break;
    }
    cuenta(false);
  }

  if (PROY || PAR.has('movil')) { w.classList.add('abierta'); coloca(); arranca(); }
  else if (localStorage.getItem(GUARDA)) arranca();   // si ya hubo un móvil enlazado, se le espera sin abrir la ventana: vuelve a engancharse solo
  return { enlace, sala: () => sala, enlazado: () => enlazado };
}

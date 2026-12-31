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
// con lo de las versiones 7 a 9 al final (la 9: plano con edificios, tren, túnel y gente; «Mi clase»; vistas pequeñas; metros de frenada).
// La pantalla comprueba cada orden; lo que no está en esta lista no hace nada. Las órdenes de botones se hacen pulsando
// el mismo botón de la pantalla, así el mando y el ratón hacen siempre lo mismo.
import { abreCanal, nuevaSala, limpiaSala, salaBonita, cargaGuion } from './canal.js';
import { yoSoy, creaPanel, vale as valeAp, NOMBRE } from './aparatos.js?v=252f47eb68';
import { creaMarco } from './marco.js?v=252f47eb68';
import { creaMenuPC } from './menu_pc.js?v=252f47eb68';
import { U, grabadora, conLienzoDeMentira, prepara, pinta as pintaLineas } from './plano_lineas.js?v=252f47eb68';

const VERSION_MANDO = 45;   // súbelo al cambiar mando.html o mando_movil.js: va en el QR para que el móvil no use el programa guardado
// Dónde está publicada la página del mando. Vacío: la de al lado de esta página (vale si el visor está en una web; en «localhost» el móvil no llega).
const WEB_MANDO = 'https://incaelumav.github.io/visor-autoescuela-mando-3180a07b/';   // repositorio aparte, solo con el mando (copia en Visor3D_trabajo\\github_autoescuela_mando)
const QR_URL = 'motor/qrcode.js';
const QR_SRI = 'sha384-8FWZA6BGMXhsfO+BLtrJK0We6gg5o1JyO8xQm6peWDEUs17ACA5ziE/NIAkl9z2k';
const GUARDA = 'autoescuela-mando-sala', GUARDA_WEB = 'autoescuela-mando-web';
const PAR = new URLSearchParams(location.search);
const COPIA = limpiaSala(PAR.get('copia') || ''), VISOR = PAR.has('visor') || !!COPIA, PROY = PAR.has('proyeccion') || VISOR;      // copia: esta es una segunda pantalla (copia.js)           // solo el 3D y el QR: para el proyector del aula
const VIA = PAR.get('via') === 'bc' ? 'bc' : 'peer';
const TEL = matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 1030;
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
body.vis #abajo, body.vis #vMovil h4, body.vis #vMovil .fila, body.vis #arranca { display: none !important; }
body.vis #vMovil { width: auto; height: auto; max-width: none; max-height: none; right: 0; left: 0; bottom: 0 !important; top: 0 !important; border: 0; border-radius: 0; background: rgba(8,11,16,.55); display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 10px; padding: 14px; }
body.vis #vMovil canvas { width: min(74vw, 52vh); flex: none; } body.vis #vMovil .lado { max-width: 420px; text-align: center; }
body.vis #vMovil .lado p { margin: 0 0 8px; font-size: 17px; line-height: 1.35; } body.vis #vMovil .lado button { font-size: 17px; padding: 11px 18px; margin-top: 10px; background: var(--marca); border-color: var(--marca); color: #fff; }
@media (orientation: landscape) { body.vis #vMovil { flex-direction: row; gap: 26px; } body.vis #vMovil canvas { width: min(82vh, 42vw); } }
#bLlena { position: fixed; right: 12px; bottom: 12px; z-index: 9; font-size: 16px; padding: 10px 14px; background: rgba(18,22,30,.86); display: none; } body.vis.enlazado #bLlena.si { display: flex; gap: 8px; }
#bLlena { padding: 0; background: none; } #bLlena button { font-size: 16px; padding: 10px 14px; background: rgba(18,22,30,.86); }
#copiaEst { position: fixed; left: 50%; top: 50%; transform: translate(-50%,-50%); z-index: 9; padding: 14px 20px; font-size: 17px; text-align: center; max-width: 80vw; } body.copia #lienzo { pointer-events: none; } body.vis #tallerUI button, body.vis #tallerUI .guiasL { display: none !important; } body.copia #tallerUI { pointer-events: none; }
`;

export function iniciaMando(v) {
  const $ = s => document.querySelector(s), E = v.E;
  const st = document.createElement('style'); st.textContent = ESTILO; document.head.appendChild(st);
  if (PROY) document.body.classList.add('proy'); if (VISOR) document.body.classList.add('vis');

  const AMBS = [...document.querySelectorAll('#ambiente [data-a]')].map(x => x.dataset.a);      // los ambientes que ofrece el panel: si mañana hay uno más, el mando lo enseña solo

  // botón y ventanita
  const b = document.createElement('button'); b.id = 'bMovil'; b.textContent = 'Móvil'; b.title = 'Manejar el visor desde el móvil';
  $('#arriba').appendChild(b);
  const w = document.createElement('div'); w.id = 'vMovil'; w.className = 'caja';
  w.innerHTML = `<h4>Mando y más pantallas</h4><canvas width="10" height="10"></canvas><div class="cod"></div><div class="est">Preparando…</div>
    <div class="nota" id="vMovilNota"></div><div class="nota" id="vMovilPant" hidden></div>
    <div class="fila"><button id="vMovilCopia">Copiar enlace</button><button id="vMovilNuevo" title="Cambia el código: el móvil enlazado deja de mandar">Código nuevo</button><button id="vMovilAps">Aparatos</button><button id="vMovilCierra">Cerrar</button></div>`;
  document.body.appendChild(w);
  const cv = w.querySelector('canvas'), est = w.querySelector('.est');
  // «Solo pantalla»: se quitan los menús y queda la calle. Lo elige quien coge el mando, al enlazar o después (Menú › Pantalla); aquí se vuelve con «Botones».
  let tLimpia = 0; const limpia = si => { if (PROY) return; if (si) w.classList.remove('abierta'); document.body.classList.toggle('proy', si); document.body.classList.toggle('vis', si); dispatchEvent(new Event('resize')); };
  if (VISOR || !PROY) pantallaMovil();
  // ?visor: este móvil (o tableta) es la pantalla y otro hace de mando. Solo se ve la calle; el QR se quita al enlazar.
  function pantallaMovil() {
    const L = document.createElement('div'), D = document.documentElement, pide = D.requestFullscreen || D.webkitRequestFullscreen, llena = () => !!(document.fullscreenElement || document.webkitFullscreenElement), suelta = matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches || navigator.standalone;
    if (VISOR) { L.className = 'lado'; L.innerHTML = '<p>Este móvil es la <b>pantalla</b>.<br>Lee el código con la cámara del <b>otro móvil</b>: será el mando.</p>'; cv.after(L); L.append(w.querySelector('.cod'), est, w.querySelector('#vMovilNota')); }
    const B = document.createElement('div'); B.id = 'bLlena'; B.innerHTML = '<button data-b>' + (COPIA ? 'Aparatos' : 'Botones') + '</button><button data-p>Pantalla completa</button>'; document.body.appendChild(B); const bP = B.querySelector('[data-p]'), bB = B.querySelector('[data-b]'); bB.hidden = VISOR && !COPIA; bB.onclick = () => { if (COPIA) panel.abre(); else { limpia(false); cuenta(false); } }; let tB = 0; const asoma = () => { bP.hidden = llena() || !pide || !!suelta || window.top !== window; B.classList.toggle('si', !bP.hidden || !bB.hidden); clearTimeout(tB); tB = setTimeout(() => B.classList.remove('si'), 6000); };
    let luz = null; const despierto = async () => { try { if (navigator.wakeLock && !document.hidden) luz = await navigator.wakeLock.request('screen'); } catch (e) { /* sin permiso se apaga como siempre */ } };
    const va = async () => { despierto(); try { if (pide && !llena()) await pide.call(D, { navigationUI: 'hide' }); } catch (e) { /* el navegador no quiere */ } try { await screen.orientation.lock('landscape'); } catch (e) { /* en iPhone no se puede */ } B.classList.remove('si'); };
    if (!VISOR) { /* solo los botones de la esquina */ } else if (pide && !suelta) { const b1 = document.createElement('button'); b1.id = 'vMovilLlena'; b1.textContent = 'Pantalla completa'; b1.onclick = va; L.appendChild(b1); }
    else if (!suelta) { const p = document.createElement('div'); p.className = 'nota'; p.textContent = 'Para verlo sin barras en iPhone: Compartir, «Añadir a pantalla de inicio» y ábrelo desde ese icono.'; L.appendChild(p); }
    bP.onclick = va; addEventListener('pointerdown', e => { if (!B.contains(e.target)) asoma(); }); document.addEventListener('visibilitychange', () => { if (document.body.classList.contains('vis')) despierto(); }); if (VISOR) despierto(); let ya = false; new MutationObserver(() => { const si = document.body.classList.contains('enlazado') && document.body.classList.contains('vis'); if (si && !ya) { asoma(); despierto(); } ya = si; }).observe(document.body, { attributes: true, attributeFilter: ['class'] });
  }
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
  b.onclick = () => { if (!w.classList.contains('abierta') && aparatos().length > 1) { panel.abre(); return; } w.classList.toggle('abierta'); if (w.classList.contains('abierta')) { coloca(); arranca(); } };
  addEventListener('resize', coloca);
  $('#vMovilAps').onclick = () => { w.classList.remove('abierta'); panel.abre(); };
  $('#vMovilCierra').onclick = () => w.classList.remove('abierta');

  // Los aparatos conectados y qué hace cada uno. La principal lleva la escena siempre, aunque haga de mando: entonces el mando va encima, enlazado con ella misma (marco.js).
  const YO = yoSoy(), numeros = new Map(), SALA_YO = nuevaSala(); let mandoAp = null, lejos = null, hayLejos = false, hayYo = false, origen = '', suyo = null, delCopia = [];
  const enPaso = new Map();      // los que están cambiando de papel: se enseñan ya con el nuevo mientras vuelven a entrar
  const nombra = l => {      // «Móvil 1», «Móvil 2»…: el número más bajo libre, y no cambia mientras sigan conectados
    for (const a of l) if (!numeros.has(a.id)) { for (const id of [...numeros.keys()]) if (!l.some(x => x.id === id)) numeros.delete(id); const usa = [...numeros.values()].filter(x => x.tipo === a.tipo).map(x => x.n); let n = 1; while (usa.includes(n)) n++; numeros.set(a.id, { tipo: a.tipo, n }); }
    const pcs = l.filter(a => a.tipo === 'pc').length; return l.map(a => ({ ...a, n: NOMBRE[a.tipo] + (a.tipo !== 'pc' || pcs > 1 ? ' ' + numeros.get(a.id).n : '') })).sort((a, b) => (b.pral || 0) - (a.pral || 0) || (a.n < b.n ? -1 : 1));
  };
  function aparatos() {
    if (COPIA) return delCopia; const l = [{ ...YO, pral: 1, papel: marco.modo === 'mando' ? 'mando' : document.body.classList.contains('vis') ? 'solo' : 'todo' }], mio = hayLejos && mandoAp;
    if (mio) l.push({ id: mio.id, tipo: mio.tipo, papel: 'mando' }); if (reparto) for (const a of reparto.quienes()) if (!l.some(x => x.id === a.id)) l.push({ id: a.id, tipo: a.tipo, papel: 'pantalla' });
    for (const [id, p] of enPaso) { const x = l.find(q => q.id === id); if (performance.now() > p.hasta || (p.papel === 'mando' && x && x.papel === 'mando') || (p.papel === 'pantalla' && x && x.papel === 'pantalla' && !mio)) enPaso.delete(id); else if (x) x.papel = p.papel; else l.push({ id, tipo: p.tipo, papel: p.papel }); }
    return nombra(l);
  }
  function asigna(id, papel) {
    if (COPIA) { if (suyo) suyo.manda(id === 'qr' ? { t: 'qr' } : { t: 'rol', id, p: papel }); return; }
    if (id === 'qr') { if (marco.modo === 'mando') marco.pon(elMenu()); limpia(false); w.classList.add('abierta'); coloca(); arranca(); return; }
    const l = aparatos(), a = l.find(x => x.id === id), ant = l.find(x => x.papel === 'mando' && x.id !== id); if (!a || a.papel === papel || !(a.pral ? ['todo', 'solo', 'mando'] : ['pantalla', 'mando']).includes(papel)) return;
    const paso = (x, p) => enPaso.set(x.id, { tipo: x.tipo, papel: p, hasta: performance.now() + 8000 });
    const quita = x => { if (x.pral) marco.pon(elMenu()); else { lejos.manda({ t: 'papel', p: 'pantalla' }); paso(x, 'pantalla'); mandoAp = null; } };
    if (papel === 'mando') { if (ant) quita(ant); if (a.pral) { w.classList.remove('abierta'); limpia(false); marco.pon('mando'); } else { reparto.di(id, { t: 'papel', p: 'mando' }); paso(a, 'mando'); } }
    else if (a.pral) { marco.pon(elMenu()); limpia(papel === 'solo'); } else quita(a);
    setTimeout(() => cuenta(false), 50);
  }
  const panel = creaPanel({ lista: aparatos, pon: asigna, masUno: () => asigna('qr') }), conMenu = !(PROY || TEL || PAR.has('promo') || PAR.has('sinmenu')), ancho = matchMedia('(min-width: 1000px) and (min-height: 520px)'), marco = creaMarco({ sala: SALA_YO, version: VERSION_MANDO, v });
  const canal = { manda: (m, c) => { if (m.t === 'pong') { (origen === 'yo' ? marco : lejos).manda(m, c); return; } if (hayLejos && lejos) lejos.manda(m, c); if (hayYo) marco.manda(m, c); } };
  function elMenu() { return conMenu && ancho.matches ? 'menu' : ''; }
  let tCierra = 0, sala = limpiaSala(PAR.get('sala') || PAR.get('s') || localStorage.getItem(GUARDA) || ''), enlazado = false;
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
      : VISOR ? 'Los dos móviles en <b>la misma wifi</b>. Sin wifi: que uno comparta internet y el otro se conecte a él.' : 'Léelo con la cámara de otro aparato y elige: <b>Mando</b>, para manejar esto, o <b>Pantalla</b>, para verlo también ahí. Todos en <b>la misma wifi</b>.';
    try {
      await cargaGuion(QR_URL, QR_SRI); const q = window.qrcode(0, 'M'); q.addData(u); q.make();
      const n = q.getModuleCount(), m = 4, px = 6; cv.width = cv.height = (n + m * 2) * px;
      const c = cv.getContext('2d'); c.fillStyle = '#fff'; c.fillRect(0, 0, cv.width, cv.height); c.fillStyle = '#000';
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) c.fillRect((x + m) * px, (y + m) * px, px, px);
    } catch (e) { console.warn('Mando: no se pudo dibujar el QR', e); }
  }
  $('#vMovilCopia').onclick = async () => { try { await navigator.clipboard.writeText(enlace()); $('#vMovilCopia').textContent = 'Copiado'; setTimeout(() => { $('#vMovilCopia').textContent = 'Copiar enlace'; }, 1500); } catch (e) { prompt('Enlace del mando:', enlace()); } };
  $('#vMovilNuevo').onclick = () => { if (lejos) lejos.cierra(); lejos = null; hayLejos = false; sala = nuevaSala(); arranca(); };

  // Las otras pantallas: quien lee el QR y elige «Pantalla»
  let reparto = null, repSala = ''; function pantallas() {
    if (repSala === sala) return; repSala = sala; if (reparto) reparto.cierra(); reparto = null;
    import('./copia.js?v=252f47eb68').then(m => { if (repSala === sala) reparto = m.repartePantallas(v, { sala, via: VIA, alRol: asigna, aps: aparatos, alCambiar: n => { const x = $('#vMovilPant'); x.hidden = !n; x.innerHTML = '<b>' + n + (n === 1 ? ' pantalla más' : ' pantallas más') + '</b> viendo lo mismo'; } }); }).catch(e => { repSala = ''; console.warn('Pantallas:', e); });
  }
  function arranca() {
    localStorage.setItem(GUARDA, sala); pintaQR(); pantallas();
    if (lejos) return;
    lejos = abreCanal({ sala, papel: 'visor', via: VIA, recibe: m => { origen = 'lejos'; recibe(m); }, estado: (txt, si) => {
      hayLejos = si; enlazado = si || hayYo; if (!si) { ponOtro(false); mandoAp = null; } est.textContent = txt; est.classList.toggle('si', si); b.classList.toggle('on', si); document.body.classList.toggle('enlazado', si); if (!PROY) { clearTimeout(tLimpia); if (!si) tLimpia = setTimeout(() => limpia(false), 6000); }      // si el mando se va, vuelven los menús
      if (si) { ultimo = ''; mandoViejo = mandoLineas = false; esperaMapa = performance.now() + 1500; cuenta(true); clearTimeout(tCierra); tCierra = setTimeout(() => { if (hayLejos && !otroMando && !mandoViejo) w.classList.remove('abierta'); }, 1600); }   // enlazado: la ventanita se quita sola
    } });
  }

  // ---------- lo que se le cuenta al mando ----------
  // Señales (visor.senales): las familias van con el catálogo de escenas; los nombres, cuando el mando los pide; los dibujos los pinta el móvil con senales.js.
  // Al abrir una señal desde el mando se recuerda cuál era: algunas no tienen caso propio y enseñan una escena de otra.
  let senPedida = null, senN = 0; const sitioSen = {};
  // La tarjeta de la pantalla (#tarjetaSenal, de menu_senales.js): qué señal explica y si deja volver a donde se estaba. Así también cuenta lo que se pincha en la propia pantalla.
  const tarjeta = () => { const J = $('#tarjetaSenal'); return J && !J.hidden ? J : null; }, enTarjeta = () => { const b = tarjeta() && tarjeta().querySelector('b'), c = b ? b.textContent.split('. ')[0].replace(' excepto', '-excepto') : ''; return esCod(c) ? c : ''; };
  const esCod = x => typeof x === 'string' && /^[PRS]-[\w-]{1,20}$/.test(x);
  function senal() {
    const X = v.senales; if (!X) return undefined; const e = E.esc, c = enTarjeta() || (senPedida && senPedida.esc === e.id ? senPedida.cod : e.senal); if (!c) return null;
    if (!sitioSen[c]) { const T = []; for (const f of X.familias) X.lista(f.i).forEach((q, i, l) => T.push(sitioSen[q.cod] = { cod: q.cod, nombre: q.nombre, f: f.i, i: i + 1, n: l.length })); T.forEach((q, i) => { q.ant = i ? T[i - 1].cod : ''; q.sig = i < T.length - 1 ? T[i + 1].cod : ''; }); } if (!sitioSen[c]) return null;
    const sn = [...((e.via && e.via.senales) || []), ...(e.senales || [])].find(q => q.tipo === c || q.panel === c) || {}, tx = sn.panel === c ? sn.textoPanel : sn.texto; return { ...sitioSen[c], tx: tx == null ? undefined : String(tx).slice(0, 60), obra: sn.obra ? 1 : undefined };      // tx: la cifra que lleva en la escena, para que el dibujo del mando sea el mismo
  }
  async function abreSenal(cod, id) {      // la señal en la pantalla: su caso o, si se dice, otra escena en la que sale
    const X = v.senales, n = ++senN; if (!X) return;
    if (!id && X.ejemplo) { if (enTarjeta() !== cod) { senPedida = null; X.ejemplo(cod); if (E.esc.senal !== cod) senPedida = { cod, esc: E.esc.id }; } cuenta(false); return; }      // su ejemplo, con la tarjeta que lo explica y deja volver; si ya se está viendo, nada
    let f; try { f = await X.ficha(cod); } catch (err) { return; } if (n !== senN || !f || !f.casos.length) return;
    const k = f.casos.find(q => q.id === id) || f.casos[0], ant = senPedida; senPedida = { cod, esc: k.id }; if (!X.abre(k.id)) senPedida = ant; cuenta(false);
  }
  // El Taller y los Rayos X: con una guía abierta, la barra del tiempo, el play y la cámara del mando la manejan a ella
  const TA = () => (v.taller && v.taller.activo ? v.taller : null), man = () => (TA() || v).manejo, tallerE = () => { const T = TA(); if (!T) return 0; const e = T.estado(), x = e.texto || {}; return { g: e.guia, t: e.titulo, i: e.paso + 1, n: e.pasos, tt: x.t, x: x.x, no: x.no ? 1 : 0, solo: e.solo ? 1 : 0, son: e.son ? 1 : 0, oye: e.oye ? 1 : 0, mudo: e.mudo ? 1 : undefined, sem: e.sem || undefined }; };
  const cat = () => ({ t: 'cat', v: VERSION_MANDO, senales: v.senales ? v.senales.familias.map(f => [f.nombre, f.n, f.muestra]) : undefined, grupos: v.GRUPOS.filter(g => v.ESCENAS.some(e => v.grupoDe(e) === g.id)).map(g => ({ id: g.id, nombre: g.nombre, fam: g.id === 'propios' ? '' : g.fam || '' })), familias: v.FAMILIAS ? v.FAMILIAS.map(f => ({ id: f.id, nombre: f.nombre })) : undefined,
    escenas: v.ESCENAS.map(e => ({ id: e.id, titulo: e.titulo, corto: v.cortoDe(e), grupo: v.grupoDe(e), n: v.nDe(e), variantes: e.variantes.map(x => ({ n: x.n, ok: x.ok == null ? null : !!x.ok })), pm: v.permisos ? v.permisos.PERMISOS.filter(p => v.permisos.vale(e, p.id).si).map(p => p.id).join(' ') : undefined })),
    permisos: v.permisos ? v.permisos.PERMISOS.map(p => ({ id: p.id, nombre: p.nombre, corto: p.corto, lin: p.lin })) : undefined });      // pm: con qué permisos se ofrece cada escena
  const r2 = x => +(+x).toFixed(2);
  // Los metros de frenada: '' si en esta escena no se pueden pintar; si no, lo que hay puesto (no | si | comp).
  const metros = () => { const x = $('#bMetros'); if (!x || x.hidden) return ''; return /comparar/.test(x.textContent) ? 'comp' : x.classList.contains('on') ? 'si' : 'no'; };
  const conMuneco = G => { try { return cocheDe && cocheDe(G) ? ($('#gDentro') && $('#gDentro').classList.contains('on') ? 1 : 0) : undefined; } catch (err) { return undefined; } };      // «Ver dentro» de la ficha del golpe
  // La ficha del golpe en números: las frases las monta el mando. null: en esta escena no hay golpe. undefined (no viaja): este visor no lo tiene.
  function golpe() {
    const G = E.golpe; if (G === undefined) return undefined; if (!G || (G.cabecera && mandoViejo)) return null;      // una caída o un vuelco traen sus frases ya escritas (cab y txt): un mando antiguo no las conoce y las contaría como un choque
    try {
      const op = E.opGolpe || {}, uno = (r, o) => ({ id: r.id, txt: r.txt, fijo: r.fijo ? { nombre: r.nombre, txt: G.fijo ? `${G.fijo.txt} Son unos ${Math.round(G.fijo.kJm)} kJ por metro de ancho.` : '' } : undefined, blando: r.persona ? 1 : r.animal ? 2 : 0, deBlando: o.persona ? 1 : 0, conFijo: o.fijo ? 1 : undefined, vDa: r2(G.debil === r ? G.vAtropello : o.v), v: r2(r.v), atras: r.atras ? 1 : 0, lado: r.lado, dv: r2(r.dv), caida: r2(r.caida), gCon: r2(r.gCon), gSin: r2(r.gSin) });
      return { nombre: G.nombre, cab: G.cabecera, x: +(G.t / E.sim.dur).toFixed(4), vRel: r2(G.vRel), kJ: r2(G.kJ), a: uno(G.a, G.b), b: uno(G.b, G.a), opc: G.debil ? 0 : G.vuelco ? 2 : 1, cint: op.cinturon !== false ? 1 : 0, carga: +op.carga || 0,
        bulto: G.carga && !G.a.persona ? { kg: G.carga.kg, v: r2(G.carga.v), caida: r2(G.carga.caida), txt: G.carga.txt } : null, abolla: E.verGolpe !== false ? 1 : 0, ficha: $('#fichaGolpe') && !$('#fichaGolpe').hidden ? 1 : 0,
        nino: op.sillita === true ? 'si' : op.sillita || '', sobre: +op.sobrecarga || 0,
        dNino: G.nino ? { txt: G.nino.txt, aviso: G.nino.aviso, sillita: G.nino.sillita ? 1 : 0, v: r2(G.nino.v), kg: G.nino.kg, brazos: r2(G.nino.kgEnBrazos) } : null,
        dSobre: G.sobrecarga && !G.debil ? { kg: G.sobrecarga.kg, v: r2(G.sobrecarga.vMarcha), d0: r2(G.sobrecarga.frenadaNormal), d: r2(G.sobrecarga.frenada), aviso: G.sobrecarga.aviso } : null,
        notas: (G.notas || []).map(n => ({ txt: n.txt, de: n.de })), aviso: G.aviso, dentro: conMuneco(G) };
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
    return { ...paraOtro, paris: v.paris && v.paris.dentro && !E.mundo ? [v.paris.foto ? 1 : 0, v.paris.detalle ? 1 : 0, v.paris.lidar ? 1 : 0, v.paris.modo || ''] : undefined, libre: v.puedeLibre && v.puedeLibre() ? (E.mundo ? 1 : 0) : undefined, vida: v.vida ? (v.vida.hay() ? 1 : 0) : undefined, casas: v.casas ? v.casas.hay() : undefined, ojos: v.ojosAhora ? { ...v.ojosAhora(), mano: v.E.ojosMano ? 1 : 0 } : undefined, pideVista: v.pideVista ? v.pideVista() : 0.5, aps: aparatos(), limpia: PROY ? undefined : document.body.classList.contains('vis') ? 1 : 0, ta: tallerE(), hayTa: v.traeTaller ? 1 : 0, rx: v.traeRayos ? (v.rayos && v.rayos.si ? 1 : 0) : undefined, t: 'estado', esc: E.esc.id, iVar: E.iVar, dur: +s.dur.toFixed(2), vel: E.vel, modo: E.modo, lado: E.lado, mirar: E.mirar, espejo: E.espejo, regula: v.reguladoDe ? v.reguladoDe(E.espejo) || [0, 0] : undefined, espPan: v.ponEspPan ? (E.espPan ? 1 : 0) : undefined, cuadro: v.cuadro ? (v.cuadro.abierto ? 1 : 0) : undefined, pestana: v.tienePestana && v.tienePestana(s.actores.find(a => a.d.id === E.sel) || s.actores[0]) ? (E.pestana ? 1 : 0) : undefined, tocada: E.tocada ? 1 : 0, sel: E.sel, amb: E.amb, hora: E.hora, tiempo: Object.fromEntries(Object.entries(E.tiempo).map(([k, x]) => [k, r2(x)])), suelo: v.sueloTxt || '', visera: v.viseraAhora ? (q => (q ? { c: q.casco, s: r2(q.sube), t: r2(q.tinte), mano: E.viseraMano ? 1 : 0 } : null))(v.viseraAhora()) : null, cristal: v.cristalAhora ? (c => ({ ...Object.fromEntries(['agua', 'sucio', 'pelicula', 'escarcha', 'vaho', 'desgaste'].map(k => [k, E.cristalMano ? r2(c[k]) : Math.round(c[k] * 10) / 10])), hueco: c.hueco ? 1 : 0, limpia: c.limpia, mano: E.cristalMano ? 1 : 0 }))(v.cristalAhora()) : undefined, aviso: E.avisoDentro ? 1 : 0, cal: String(E.calidad), ocl: E.nivel === 0 ? undefined : E.oclusion ? 1 : 0,
      espejos: (v.VISION[(s.actores.find(a => a.d.id === E.sel) || s.actores[0]).d.tipo].espejos || []).map(e => e.n),
      actores: s.actores.map(a => { const T = v.TIPOS[a.d.tipo], o = v.veh[a.d.id]; return { id: a.d.id, nombre: v.nombreDe(a), nombre0: a.d.nombre, tipo: T.nombre, color: hex(a.d.color), modelo: (o && o.v.modelo) || '', L: T.L, W: T.W, rem: T.rem ? [T.rem.L, T.rem.W] : 0, cl: T.clase || '', quieto: a.fijo || a.d.parado ? 1 : undefined, z: (a.d.id !== E.sel && o && o.ve && o.ve.z) || '' }; }),
      R: s.g.Rout, R0: s.g.R0, suelo: s.g.tipo || 'glorieta', fijos: fijos(), lim: TA() ? { polMin: 0.05, polMax: 1.62, rMin: TA().ctl.minDistance, rMax: 12 } : { polMin: 0.02, polMax: +v.ctl.maxPolarAngle.toFixed(3), rMin: v.ctl.minDistance, rMax: v.ctl.maxDistance },
      de, zonas: v.alguno('zonas') ? 1 : 0, rutas: v.alguno('ruta') ? 1 : 0, nombres: v.alguno('nombre') ? 1 : 0, des,
      ambs: AMBS, marc: E.marc.filter(m => m <= s.dur).map(m => +(m / s.dur).toFixed(4)), bucle: E.bucle, tramo: tr, fotos: E.fotos.map(f => +f.t.toFixed(2)),
      aj: { brillo: r2(v.amb.aj.brillo), niebla: r2(v.amb.aj.niebla), farolas: r2(v.amb.aj.farolas), sol: r2(v.amb.aj.sol) },
      reglas: E.reglas.map(r => [r2(r.a[0]), r2(r.a[1]), r2(r.b[0]), r2(r.b[1]), r2(r.m)]),
      frenos: E.frenos.map(f => ({ id: f.id, p: f.p, m: r2(f.m), v0: Math.round(f.v0), v1: Math.round(f.v1), x0: +(f.t0 / s.dur).toFixed(4), x1: +(f.t1 / s.dur).toFixed(4) })),
      rotulo: $('#rotulo').textContent, rotMal: $('#rotulo').className === 'mal', res: $('#resultado').textContent, resMal: $('#resultado').classList.contains('mal'),
      marcas: (E.rotulos || []).filter(r => r.t > 0).map(r => +(r.t / s.dur).toFixed(4)), choque: E.choque ? +(E.choque.t / s.dur).toFixed(4) : -1,
      modos: v.modosMando && v.modosMando() || undefined,      // el modo de clase en marcha (modos_clase.js): la lista de fallos solo viaja por aquí
      permiso: v.permiso, permisoNo: v.permisos ? v.permisos.vale(E.esc, v.permiso).por || '' : undefined,
      titulo: v.permisos ? v.permisos.diceAhora(E.esc, E.esc.titulo) : E.esc.titulo, corto: v.cortoDe(E.esc), grupo: v.grupoDe(E.esc), n: v.nDe(E.esc), norma: E.esc.norma, fuente: E.esc.fuente, ve,
      favs: Array.isArray(v.favs) ? v.favs : undefined, golpe: golpe(), clase: v.clase ? v.clase.sitio() : undefined, letra: document.body.classList.contains('grande') ? 1 : 0,
      mia: v.clase ? v.clase.ids() : undefined, enClase: $('#clase') ? ($('#clase').hidden ? 0 : 1) : undefined, vent: v.ventanas ? v.ventanas.vistas() : undefined, metros: metros(), sen: senal(), enEsc: v.senales && v.senales.enEscena ? v.senales.enEscena().slice(0, 40).map(q => [q.cod, q.nombre]) : undefined, volver: tarjeta() && tarjeta().querySelector('.vol') ? 1 : 0, tes: v.testigos ? v.testigos.actual() : undefined, tesV: v.testigos && v.testigos.volver() ? 1 : undefined, comp: v.comparador ? v.comparador.estado() : undefined, rec: v.recon ? v.recon.estado() : undefined };
  }
  let ultimo = '', tAnt = -1, playAnt = null, ultPos = '', ultCam = '', mapaDe = '', mapaUrl = '';
  const r3 = x => +x.toFixed(3);
  // ---------- El plano del mando ----------
  // Sale del dibujo de colores lisos del suelo (norte arriba), con lo demás pintado encima en metros: edificios como bloques suaves, aparcamientos, vía del
  // tren, túnel y obstáculos. Va en líneas (plano_lineas.js) y lo dibuja el móvil; a un mando anterior a la versión 10, o si algo no se deja apuntar, en una foto. Lo que se mueve (tren, barrera, gente que baja) va con las posiciones.
  const TAU = Math.PI * 2, gira = ([a, b], k) => (k = ((k % 4) + 4) % 4, k === 0 ? [a, b] : k === 1 ? [-b, a] : k === 2 ? [-a, -b] : [b, -a]);
  let planC = null, cocheDe = null, estadoDe = null;      // planCiudad (ciudad.js), cocheDe (ocupante.js) y estadoTras (tras_golpe.js, que sabe lo que pasa después del golpe): se cogen del mismo archivo que ya ha cargado el visor, sea cual sea su número
  const cargado = f => { const l = performance.getEntriesByType('resource').map(e => e.name).filter(n => n.split('?')[0].endsWith('/' + f)); return l.length ? l[l.length - 1] : './' + f; };
  Promise.all([import(cargado('ciudad.js')).then(m => { planC = m.planCiudad; }, () => {}), import(cargado('tras_golpe.js')).then(m => { estadoDe = m.estadoTras; }, () => {}), import(cargado('ocupante.js')).then(m => { cocheDe = m.cocheDe; }, () => {})]).then(() => { planC = planC || (() => null); });
  const variante = () => E.esc.variantes[E.iVar] || {}, tramo = () => E.sim.g.tipo === 'tramo';
  // Hasta dónde llega el plano: los recorridos de esta versión y lo de alrededor, en metros [x0, z0, x1, z1].
  function zona() {
    const g = E.sim.g, m = g.Rout + 75, c = tramo() ? [Infinity, Infinity, -Infinity, -Infinity] : [-m - 45, -m, m + 45, m], mg = tramo() ? 60 : 12;
    for (const a of E.sim.actores) for (let i = 0; i <= 24; i++) { const e = estadoDe(E.sim, a, E.sim.dur * i / 24); if (!isFinite(e.x + e.y) || e.x < -800) continue; c[0] = Math.min(c[0], e.x - mg); c[2] = Math.max(c[2], e.x + mg); c[1] = Math.min(c[1], -e.y - mg); c[3] = Math.max(c[3], -e.y + mg); }
    const tope = tramo() ? 1200 : 260; return [Math.max(c[0], -tope), Math.max(c[1], -tope), Math.min(c[2], tope), Math.min(c[3], tope)].map(Math.round);
  }
  function pintaPiezas(q, plan, Z) {      // q: lienzo en metros de three (x, z)
    const g = E.sim.g, esc = E.esc, poli = (l, col, borde, an = 0.35) => { q.beginPath(); l.forEach((p, i) => (i ? q.lineTo(p[0], -p[1]) : q.moveTo(p[0], -p[1]))); q.closePath(); if (col) { q.fillStyle = col; q.fill(); } if (borde) { q.strokeStyle = borde; q.lineWidth = an; q.stroke(); } };
    const raya = (l, col, an, tr) => { q.beginPath(); l.forEach((p, i) => (i ? q.lineTo(p[0], -p[1]) : q.moveTo(p[0], -p[1]))); q.strokeStyle = col; q.lineWidth = an; q.setLineDash(tr || []); q.stroke(); q.setLineDash([]); };
    const cae = l => l.some(p => p[0] > Z[0] - 30 && p[0] < Z[2] + 30 && -p[1] > Z[1] - 30 && -p[1] < Z[3] + 30), rect = ([a0, b0, a1, b1]) => [[a0, b0], [a1, b0], [a1, b1], [a0, b1]];
    if (plan) {      // la ciudad: acera hasta las fachadas y los edificios, sin detalle
      const SUELO = '#8f918a', CALLE = '#5a5e63', en = o => p => (o.en ? o.en(p) : gira(p, o.k));
      for (const o of plan.CUAD || []) { const d = plan.AC - 2.3, a = o.f1 - d, b = o.f0 - d, k = o.esq ? o.c : 0; poli([[a + k, b], [o.P1 + 2.5, b], [o.P1 + 2.5, o.Q1 + 2.5], [a, o.Q1 + 2.5], [a, b + k]].map(en(o)), SUELO); }
      for (const o of plan.tiras || []) { const P = []; for (let p = -plan.radio; p <= plan.radio; p += 8) P.push(p); poli([...P.map(p => o.en([p, o.fuera(p)])), ...P.reverse().map(p => o.en([p, o.F]))], SUELO); }
      for (const o of plan.losas || []) { const l = rect(o.a).map(en(o)); if (cae(l)) poli(l, SUELO, SUELO, 0.6); }
      for (const o of plan.vias || []) { const l = rect(o.a).map(en(o)); if (cae(l)) poli(l, CALLE, CALLE, 0.4); }
      const casas = [...plan.edif.map(e => e.pts), ...(plan.lejos || []).map(o => rect(o.r).map(en(o)))].filter(cae);
      for (const l of casas) poli(l.map(p => [p[0] + 0.9, p[1] - 0.9]), 'rgba(20,24,28,0.22)');      // una sombra corta, para que se lean como bloques
      for (const l of casas) poli(l, '#6f767d', '#7f868d', 0.5);
    }
    if (g.tipo === 'cruce') {
      if (g.tierra) for (let k = 0; k < 4; k++) if (g.tierra[k]) poli([[g.caja[k] + 0.5, -g.hw[k]], [300, -g.hw[k]], [300, g.hw[k]], [g.caja[k] + 0.5, g.hw[k]]].map(p => gira(p, k)), '#7a6750');
      for (const m of esc.marcas || []) {      // aparcamientos, vados, paradas y líneas amarillas (las medidas, las de extras_calle.js)
        const k = m.brazo ?? 3, sg = m.lado === 'sale' ? -1 : 1, hw = g.hw[k], b1 = hw + 0.4, P = (a, b) => gira([a, sg * b], k), B = '#eef0ee', A = '#e8bb1c', caja = (a0, a1, b0, bb) => [P(a0, b0), P(a1, b0), P(a1, bb), P(a0, bb)];
        if (m.tipo === 'linea') { const b = m.b ?? hw - 1.8, l = m.cortes; if (l) { raya([P(l[0], b), P(l[l.length - 1], b)], B, 0.16); for (const a of l) raya([P(a, b), P(a, b1)], B, 0.16); } else raya([P(m.a0, b), P(m.a1, b)], B, 0.16, [1, 1]); }
        else if (m.tipo === 'bateria') for (const a of m.cortes) raya([P(a, m.b ?? hw - 3.9), P(a, b1)], B, 0.16);
        else if (m.tipo === 'amarilla') raya([P(m.a0, b1), P(m.a1, b1)], A, 0.3, m.continua ? null : [1, 1]);
        else if (m.tipo === 'zigzag' || m.tipo === 'bus') { const n = Math.max(2, Math.round((m.a1 - m.a0) / 1.6)), l = []; for (let i = 0; i <= n; i++) l.push(P(m.a0 + (m.a1 - m.a0) * i / n, i % 2 ? hw - 0.2 : hw - 2.4)); raya(l, A, 0.2); if (m.tipo === 'bus') poli(caja(m.a0 + 3, m.a1 - 3, hw + 1.2, hw + 2.6), '#3f73b8'); }
        else if (m.tipo === 'vado') poli(caja(m.a - (m.ancho || 3.4) / 2, m.a + (m.ancho || 3.4) / 2, hw + 0.3, hw + 3), '#c9c4b6');
        else if (m.tipo === 'garaje') { const h = (m.boca || 2.8) / 2, f = hw + 0.5 + (m.fondo ?? 3.4); poli(caja(m.a - h, m.a + h, f, f + (m.largo || 6)), '#33373c', '#d9d2c4', 0.4); }
      }
    }
    const N = g.pasoNivel, T = g.tunel;
    if (N) {      // la vía férrea: balasto, traviesas y dos carriles; en la calzada, solo los carriles
      const P = (du, lat) => { const p = g.xy(N.u, 0), co = Math.cos(p[2]), si = Math.sin(p[2]); return [p[0] + co * du - si * lat, p[1] + si * du + co * lat]; }, b = [g.pavDer(N.u, 1), g.pavDer(N.u, -1)];
      for (const [l0, l1] of [[-330, -b[0] - 0.4], [b[1] + 0.4, 330]]) { poli([P(-2.4, l0), P(2.4, l0), P(2.4, l1), P(-2.4, l1)], '#8b8478'); q.lineCap = 'butt'; raya([P(0, l0), P(0, l1)], '#5f564c', 2.6, [0.3, 0.5]); }
      for (const du of [-0.75, 0.75]) raya([P(du, -330), P(du, 330)], '#d7dbde', 0.16);
      for (const du of [-N.linea, N.linea]) raya(du < 0 ? [P(du, -b[0] + 0.3), P(du, 0)] : [P(du, 0), P(du, b[1] - 0.3)], '#f2f2f2', 0.4);
    }
    if (T) {      // el túnel, como en el visor: se ve por dentro. Las paredes y, por fuera, el monte
      const us = []; for (let i = 0; i <= 40; i++) us.push(T.u0 + (T.u1 - T.u0) * i / 40);
      const borde = (s, d) => us.map(u => g.xy(u, -s * (g.pavDer(u, s) + T.hastial + d)).slice(0, 2)), D = borde(1, 0), I = borde(-1, 0);
      for (const s of [1, -1]) poli([...borde(s, 0), ...borde(s, 16).reverse()], 'rgba(74,84,62,0.85)');
      poli([...D, ...I.slice().reverse()], 'rgba(255,214,140,0.16)'); for (const l of [D, I]) raya(l, '#c9c6bd', 1.1);
    }
    for (const o of g.obstaculos || []) for (const p of o.piezas) {
      q.save(); q.translate(p.x, -p.y); q.rotate(-p.h);
      if (o.tipo === 'arbol') { q.beginPath(); q.arc(0, 0, 2.2, 0, TAU); q.fillStyle = 'rgba(38,84,38,0.75)'; q.fill(); q.beginPath(); q.arc(0, 0, 0.5, 0, TAU); q.fillStyle = '#6b4a2c'; q.fill(); }
      else if (o.tipo === 'farola' || o.tipo === 'bolardo') { q.beginPath(); q.arc(0, 0, o.tipo === 'farola' ? 0.7 : 0.45, 0, TAU); q.fillStyle = o.tipo === 'farola' ? '#dfe3e6' : '#e0772a'; q.fill(); q.lineWidth = 0.2; q.strokeStyle = '#23282d'; q.stroke(); }
      else { q.fillStyle = o.tipo === 'muro' ? '#b9a58c' : '#dde1e4'; q.fillRect(-p.L / 2, -Math.max(p.W, 0.6) / 2, p.L, Math.max(p.W, 0.6)); }
      q.restore();
    }
  }
  // El suelo y lo de encima, apuntado en líneas: { u, c: colores, a: el suelo, r: trozos que se repiten al final de las calles, b: lo de encima }. null: no se ha podido.
  const apuntados = new WeakMap();      // el dibujo de cada suelo (en glorietas y cruces solo se puede pedir una vez)
  function lineas(ud, plan, Z, fino, lado) {
    let q = apuntados.get(ud);
    if (!q) {
      q = grabadora();
      if (fino) { const S = 40000, m = lado / S; q.canvas.width = q.canvas.height = S; q.setTransform(m, 0, 0, m, -lado / 2, -lado / 2); ud.pintaPlano(q, S); }
      else { const m = 1 / ud.info.ppm, L = (q.setTransform(m, 0, 0, m, -lado / 2, -lado / 2), conLienzoDeMentira(q, () => ud.lienzo)); if (!L || L.apuntado !== q) return null; }
      q.n = q.lista.length; if (!q.n) return null;
      if (!fino && ud.info.finBrazo) { const f = Math.round(ud.info.finBrazo * U); q.lista[0].splice(2, Infinity, [1, -f, -f, 2 * f, 0, 0, 2 * f, -2 * f, 0]); }      // lo primero es la hierba: llega hasta donde llegan las calles
      apuntados.set(ud, q);
    }
    q.lista.length = q.n; q.setTransform(1, 0, 0, 1, 0, 0); q.setLineDash([]); q.lineJoin = 'round'; pintaPiezas(q, plan, Z);
    const r = []; if (!fino && ud.info.finBrazo) {      // las calles siguen más allá de lo dibujado: lo pintado en ellas se repite cada 30 m
      const f = ud.info.finBrazo - 1, P = 30, H = lado / 2, n = x => Math.round(x * U); for (let d = 0; d < 60; d += P) for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = f + d, b = a + P, x = i ? [Math.min(i * a, i * b), -H, Math.max(i * a, i * b), H] : [-H, Math.min(j * a, j * b), H, Math.max(j * a, j * b)]; if (x[0] < Z[2] && x[2] > Z[0] && x[1] < Z[3] && x[3] > Z[1]) r.push([...x.map(n), n(i * (d + P)), n(j * (d + P))]); }
    }
    return { u: U, c: q.cols, a: q.lista.slice(0, q.n), r, b: q.lista.slice(q.n) };
  }
  let mapaZona = null, pedida = [], mapaComo = '';
  function mapa() {
    const su = v.suelo, ud = su && su.grupo.userData, clave = claveMapa(), como = mandoLineas ? 'lineas' : 'foto'; if (!ud || !ud.info || !planC || !estadoDe) return null;
    const Z = zona(), dentro = mapaZona && mapaDe === clave && mapaComo === como && Z.every((x, i) => (i < 2 ? x >= pedida[i] - 5 : x <= pedida[i] + 5));
    if (!dentro) {
      pedida = [...Z];
      const fino = typeof ud.pintaPlano === 'function';      // pintaPlano (suelo_tramo.js): el mismo dibujo, a la escala que se pida
      let plan = null; try { plan = planC(E.sim.g, E.esc); } catch (err) { console.warn('Mando: plano sin edificios', err); }
      const lado = ud.info.lado, m2 = lado / 2, largo = !fino && !tramo() ? 60 : 0, hasta = fino ? lado * 0.75 + 80 : m2 + largo; Z[0] = Math.max(Z[0], -hasta); Z[1] = Math.max(Z[1], -hasta); Z[2] = Math.min(Z[2], hasta); Z[3] = Math.min(Z[3], hasta);
      const an = Z[2] - Z[0], al = Z[3] - Z[1]; if (!(an > 1 && al > 1)) return null;
      if (mandoLineas) {
        try { const lin = lineas(ud, plan, Z, fino, lado); if (lin) { mapaUrl = JSON.stringify({ t: 'mapa', lin, x0: Z[0], z0: Z[1], an, al, fondo: plan ? '#8f918a' : lin.c[lin.a[0][1]] }); mapaZona = Z; mapaDe = clave; mapaComo = como; return JSON.parse(mapaUrl); } }
        catch (err) { console.warn('Mando: el plano no se ha podido apuntar en líneas; va como foto', err); }
      }
      let L = fino ? null : ud.lienzo; if (L && L.apuntado) { const Q = L.apuntado; L = document.createElement('canvas'); L.width = L.height = Math.round(lado * ud.info.ppm); pintaLineas(L.getContext('2d'), prepara({ u: U, c: Q.cols, a: Q.lista.slice(0, Q.n), r: [], b: [] }), ud.info.ppm, -lado / 2, -lado / 2, L.width, L.height); }      // un mando antiguo después de uno nuevo: la foto se saca de lo apuntado
       if (!fino && !L) return null;
      const ppm = Math.min(9, 4096 / an, 4096 / al, Math.sqrt(3.6e6 / (an * al))), c = document.createElement('canvas'); c.width = Math.round(an * ppm); c.height = Math.round(al * ppm);
      const q = c.getContext('2d'); q.imageSmoothingQuality = 'high'; let fondo = '';
      try { const u = document.createElement('canvas'); u.width = u.height = 1; const w = u.getContext('2d'); if (fino) { w.translate(-2, -2); ud.pintaPlano(w, lado * ppm); } else w.drawImage(L, 0, 0, 2, 2, 0, 0, 1, 1); const d = w.getImageData(0, 0, 1, 1).data; fondo = `rgb(${d[0]},${d[1]},${d[2]})`; } catch (err) { /* sin color de fondo */ }      // el césped, para lo que quede fuera de la imagen
      if (fondo) { q.fillStyle = fondo; q.fillRect(0, 0, c.width, c.height); }
      if (fino) { q.setTransform(1, 0, 0, 1, -(m2 + Z[0]) * ppm, -(m2 + Z[1]) * ppm); ud.pintaPlano(q, lado * ppm); }
      else {      // fuera del lienzo las calles siguen: lo pintado en ellas se repite cada 30 m (PERIODO de suelo.js), así que se repite el último trozo
        const k = ud.info.ppm, P = 30, s = L.width; q.setTransform(ppm, 0, 0, ppm, -Z[0] * ppm, -Z[1] * ppm); q.drawImage(L, -m2, -m2, lado, lado);
        for (let d = 0; d < largo; d += P) { const o = 0.05; q.drawImage(L, s - P * k, 0, P * k, s, m2 + d - o, -m2, P + o, lado); q.drawImage(L, 0, 0, P * k, s, -m2 - d - P, -m2, P + o, lado); q.drawImage(L, 0, s - P * k, s, P * k, -m2, m2 + d - o, lado, P + o); q.drawImage(L, 0, 0, s, P * k, -m2, -m2 - d - P, lado, P + o); }
      }
      q.setTransform(ppm, 0, 0, ppm, -Z[0] * ppm, -Z[1] * ppm); try { pintaPiezas(q, plan, Z); } catch (err) { console.warn('Mando: plano a medias', err); }
      mapaUrl = JSON.stringify({ t: 'mapa', url: c.toDataURL('image/jpeg', 0.84), x0: Z[0], z0: Z[1], an, al, fondo: plan ? '#8f918a' : fondo }); mapaZona = Z; mapaDe = clave; mapaComo = como; c.width = c.height = 0;
    }
    return JSON.parse(mapaUrl);
  }
  // Quien no es un vehículo de la escena y está quieto: el agente que regula. Va suelto para que en el móvil se vea también con el plano pequeño.
  function fijos() {
    const g = E.sim.g, l = [], ag = variante().agente || E.esc.agente; if (g.agente) l.push([r2(g.agente.x), r2(-g.agente.y), 'Agente']);
    if (ag && tramo()) { const p = g.xy(ag.u, -ag.der); l.push([r2(p[0]), r2(-p[1]), 'Agente']); } return l;
  }
  // Lo que se mueve sin ser vehículo de la escena: el tren, si la barrera está bajada y la gente que baja y anda (piezas_temario.js).
  function sueltos() {
    const g = E.sim.g, N = g.pasoNivel, o = {}; let hay = false;
    if (N) { const p = g.xy(N.u, 0), en = lat => [p[0] - Math.sin(p[2]) * lat, p[1] + Math.cos(p[2]) * lat]; hay = true; o.tren = [];
      for (const q of N.trenes) { const c = N.tren(q, E.t); if (c != null && Math.abs(c) < 340) { const w = en(c); o.tren.push([r2(w[0]), r2(-w[1]), +(p[2] + Math.PI / 2 * q.dir).toFixed(3), q.L, N.W]); } }
      o.bar = []; if (N.tipo !== 'sin') { const co = Math.cos(p[2]), si = Math.sin(p[2]), baja = N.alza(E.t) < 0.5 ? 1 : 0, roja = N.rojas(E.t) ? 1 : 0; for (const s of [-1, 1]) { const f = lat => [r2(p[0] + co * s * N.barrera - si * lat), r2(-(p[1] + si * s * N.barrera + co * lat))], der = -g.pavDer(N.u, 1), izq = g.pavDer(N.u, -1), media = N.tipo === 'semibarreras', a = media ? (s < 0 ? der : izq) : der, b = media ? 0 : izq; o.bar.push([...f(a), ...f(b), baja, roja]); } } }
    const gente = variante().gente || E.esc.gente;
    if (gente && tramo()) { hay = true; o.gente = []; for (const q of gente) { const e = q.tras && E.sim.eventos.find(x => x.id + ':' + x.tipo === q.tras), t0 = q.tras ? (e ? e.t + (q.mas || 0) : Infinity) : q.t ?? 0; if (!(E.t >= t0)) continue;
      const C = q.camino.map(([u, der]) => g.xy(u, -der)); let s = (E.t - t0) * (q.vel ?? 5) / 3.6, i = 1; for (; i < C.length - 1; i++) { const d = Math.hypot(C[i][0] - C[i - 1][0], C[i][1] - C[i - 1][1]); if (s <= d) break; s -= d; }
      const A = C[i - 1], B = C[i]; if (!B) continue; const f = Math.min(1, s / (Math.hypot(B[0] - A[0], B[1] - A[1]) || 1)); if (q.entra && f >= 1) continue; o.gente.push([r2(A[0] + (B[0] - A[0]) * f), r2(-(A[1] + (B[1] - A[1]) * f))]); } }
    return hay ? o : undefined;
  }
  let ultLb = '', tLb = 0, mapaEnviado = '', catEnviado = '', mandoViejo = false, mandoLineas = false, esperaMapa = 0;      // mandoLineas: el mando que hay enlazado sabe dibujar el plano él solo (desde la versión 10)
  const claveMapa = () => E.esc.id + JSON.stringify(E.esc.glorieta || E.esc.cruce || E.esc.via || 0).replace(/\|/g, ''), huellaCat = () => v.ESCENAS.map(e => e.id + e.titulo + (e.propio ? e.variantes.map(x => x.n) : e.variantes.length)).join();      // los casos propios cambian con el móvil enlazado
  function cuenta(todo) {
    if (!canal || !enlazado) return;
    if (!todo && huellaCat() !== catEnviado) { catEnviado = huellaCat(); canal.manda(cat()); }
    if (todo) { catEnviado = huellaCat(); canal.manda(cat()); mapaEnviado = ''; ultimo = ultPos = ultCam = ''; }   // el mando acaba de llegar (o se ha recargado): se le cuenta todo otra vez
    const e = estado(), j = JSON.stringify(e);
    if (j !== ultimo) { ultimo = j; canal.manda(e); }
    const kM = claveMapa() + '|' + E.iVar; if ((hayLejos || marco.modo === 'mando') && mapaEnviado !== kM && performance.now() > esperaMapa) { try { const antes = mapaUrl, m = mapa(); if (m) { if (mapaUrl !== antes || mapaEnviado.split('|')[0] !== claveMapa()) canal.manda(m); mapaEnviado = kM; } } catch (err) { console.warn('Mando: sin mapa para el plano', err); mapaEnviado = kM; } }
    rapido(todo);
  }
  // Lo que cambia sin parar (tiempo, vehículos, cámara) sale más a menudo y, si se pierde uno, vale el siguiente.
  function rapido(todo) {
    if (!canal || !enlazado) return;
    if (E.mundo && v.libre) {      // conduciendo: solo el cuadro (el plano no hace falta)
      const q = { t: 'lb', ...v.libre.resumen() }, j = JSON.stringify(q), ya = performance.now(); if (j !== ultLb || ya - tLb > 1500) { const de = ya - tLb > 900; if (de) tLb = ya; ultLb = j; canal.manda(q, !todo && !de); } return;
    }
    const ta = TA(); if (ta) { const e = ta.estado(), k = e.guia + e.t.toFixed(2); if (k !== tAnt || e.anda !== playAnt || todo) { tAnt = k; playAnt = e.anda; canal.manda({ t: 't', x: +(e.t / (e.dur || 1)).toFixed(4), s: +e.t.toFixed(2), dur: +e.dur.toFixed(2), play: e.anda }, !todo && e.anda); } }
    else if (E.t !== tAnt || E.play !== playAnt || todo) { tAnt = E.t; playAnt = E.play; canal.manda({ t: 't', x: +(E.t / E.sim.dur).toFixed(4), s: +E.t.toFixed(2), dur: +E.sim.dur.toFixed(2), play: E.play }, !todo && E.play); }
    const l = v.manejo.posiciones();
    const p = { t: 'pos', l, fr: r3(v.manejo.frente()), s: r3(E.t), ex: sueltos() }, jp = JSON.stringify(p); if (jp !== ultPos) { ultPos = jp; canal.manda(p, !todo && E.play); }
    const c = man().leeCam(), q = { t: 'cam', az: r3(c.az), pol: r3(c.pol), r: +c.r.toFixed(2), tx: +c.tx.toFixed(2), tz: +c.tz.toFixed(2) }, jc = JSON.stringify(q); if (jc !== ultCam) { ultCam = jc; canal.manda(q, !todo); }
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
    if (!m || typeof m.t !== 'string') return; if (reparto) reparto.reenvia(m);
    switch (m.t) {
      case 'rol': asigna(m.id, m.p); return;      // un aparato cambia de papel, dicho desde el mando
      case 'qr': asigna('qr'); return;
      case 'hola': if (origen === 'yo') { cuenta(true); break; } mandoAp = valeAp(m.ap) ? m.ap : { id: 'mando-suelto', tipo: 'movil' }; ponOtro(m.app !== 'vial'); mandoViejo = m.app === 'vial' && !(m.vm >= VERSION_MANDO); mandoLineas = m.app === 'vial' && m.vm >= 10; esperaMapa = 0; if (mandoViejo) est.textContent = 'Enlazado. El teléfono tiene un mando antiguo: en él, Menú › Refrescar › Este mando'; cuenta(true); break;
      case 'ping': if (num(m.n)) canal.manda({ t: 'pong', n: m.n }, true); return;
      case 'limpia': if (typeof m.v === 'boolean') limpia(m.v); break;      // la pantalla: normal o solo la calle
      case 'recarga': setTimeout(() => location.reload(), 150); return;
      case 'escena': if (TA()) TA().cierra(); if (esId(m.id) && v.ESCENAS.some(e => e.id === m.id)) { const e = v.ESCENAS.find(q => q.id === m.id); v.abreEscena(m.id, num(m.v) && e.variantes[m.v | 0] ? m.v | 0 : v.ordenVar(e)[0]); } break;      // sin decir la variante: la bien hecha
      case 'senLista': if (v.senales) canal.manda({ t: 'senLista', l: v.senales.familias.map(f => v.senales.lista(f.i).map(q => [q.cod, q.nombre])) }); return;      // los nombres de todas, por familias (una sola vez)
      case 'testigo': if (v.testigos && typeof m.k === 'string') v.testigos.ejemplo(m.k, typeof m.id === 'string' ? m.id : undefined); break;      // una luz del cuadro: su ejemplo en la pantalla
      case 'tesVolver': if (v.testigos) v.testigos.vuelve(); break;
      case 'compara': if (v.compara) v.compara(); break;      // las versiones a la vez
      case 'senFicha': if (v.senales && esCod(m.cod)) v.senales.ficha(m.cod).then(f => canal && canal.manda({ t: 'senFicha', f })).catch(() => {}); return;
      case 'senal': if (v.senales && esCod(m.cod)) abreSenal(m.cod, esId(m.id) ? m.id : ''); return;
      case 'senVolver': { const b = tarjeta() && tarjeta().querySelector('.vol'); if (b) b.click(); break; }      // vuelve a la escena, el momento y la vista de antes
      case 'senPaso': { const q = senal(), c = q && (m.d < 0 ? q.ant : q.sig); if (c) abreSenal(c); return; }      // la señal anterior o la siguiente (al acabar una familia sigue con la próxima)
      case 'taller': {      // guías del Taller: lista, abre (x: su nombre), ant, sig, solo, oye (el ruido), camara (la del paso), salir
        if (m.q === 'lista' && v.traeTaller) v.traeTaller().then(T => { if (T && canal) canal.manda({ t: 'tallerLista', gr: T.GRUPOS.filter(g => g.n).map(g => [g.id, g.nombre]), g: T.lista('').map(g => [g.id, g.titulo, g.corto, g.grupo, g.icono, g.pide || '']) }); });
        else if (m.q === 'abre' && v.traeTaller && esId(m.x)) v.traeTaller().then(T => T && T.abre(m.x, 0)).then(() => cuenta(false));
        else { const T = TA(); if (T) { if (m.q === 'ant') T.anterior(); else if (m.q === 'sig') T.siguiente(); else if (m.q === 'solo') T.alterna(); else if (m.q === 'camara') T.suelta(); else if (m.q === 'salir') T.cierra(); else if (m.q === 'oye' && T.S && T.S.oye) T.S.oye(); } } break; }
      case 'rayos': if (v.traeRayos && !TA()) v.traeRayos().then(R => { if (R) R.alterna(typeof m.v === 'boolean' ? m.v : undefined); cuenta(false); }); break;
      case 'play': if (TA()) { TA().alterna(); break; } pulsa('#bPlay'); break;
      case 'ini': if (TA()) { TA().ir(0); break; } pulsa('#bIni'); break;
      case 'paso': if (TA()) { TA().ir(TA().estado().t + (m.d < 0 ? -1 : 1) * (m.f || m.n ? 0.04 * (m.n === 5 || m.f === 5 ? 5 : 1) : 0.5)); break; } v.paso(m.d < 0 ? -1 : 1, m.f === true || m.f === 1 ? 1 : m.n === 5 || m.f === 5 ? 5 : 0); break;      // de uno (f) o de cinco fotogramas (n: 5; el mando 10 decía f: 5); sin nada, medio segundo (mandos anteriores)
      case 'ir': if (TA()) { if (num(m.x)) TA().ir(Math.max(0, Math.min(1, m.x)) * TA().estado().dur); break; } if (num(m.x)) v.manejo.ir(Math.max(0, Math.min(1, m.x)) * E.sim.dur); break;
      case 'vel': if ([0.1, 0.25, 0.5, 1, 2].includes(m.v)) { $('#velo').value = String(m.v); $('#velo').dispatchEvent(new Event('change')); } break;
      case 'modo': if (['libre', 'planta', 'seguir', 'dentro', 'retro'].includes(m.m)) v.ponModo(m.m, true); break;
      case 'lado': if (['F', 'T', 'D', 'I', 'A', 'fijo'].includes(m.l)) v.ponLado(m.l); break;
      case 'mirar': if (['F', 'T', 'D', 'I', 'O'].includes(m.l)) v.ponMirar(m.l); break;
      case 'espPan': if (typeof m.v === 'boolean' && v.ponEspPan) { v.ponEspPan(m.v); if (m.v && E.modo !== 'dentro' && E.modo !== 'retro') v.ponEspejo(['izq', 'int', 'der'].includes(E.espejo) ? E.espejo : 'izq'); } break;      // desde fuera del coche, además entra en él      // «Espejos en pantalla»: el reflejo va siempre en el cristal; esto lo saca además en recuadros
      case 'cuadro': if (typeof m.v === 'boolean' && v.ponCuadroPan) v.ponCuadroPan(m.v); break;      // el cuadro de mandos, en grande
      case 'pestana': if (typeof m.v === 'boolean' && v.ponPestana) { v.ponPestana(m.v); if (m.v && E.modo !== 'dentro' && E.modo !== 'retro') v.ponEspejo('int'); } break;      // la palanquita antideslumbrante del espejo de dentro
      case 'regula': if (['izq', 'int', 'der'].includes(m.n) && v.regula) v.regula(m.n, num(m.h) ? Math.max(-5, Math.min(5, m.h)) : 0, num(m.v) ? Math.max(-5, Math.min(5, m.v)) : 0, m.cero === true); break;      // regular un retrovisor: grados a la izquierda y hacia arriba
      case 'espejo': if (['izq', 'int', 'der'].includes(m.n)) v.ponEspejo(m.n); break;
      case 'ojos': if (esId(m.id) && v.ponOjos) v.ponOjos(m.id); break;      // la vista desde dentro de otro: del conductor al peatón
      case 'sel': if (esId(m.id) && E.sim.actores.some(a => a.d.id === m.id)) v.elige(m.id); break;
      case 'amb': if (AMBS.includes(m.a)) (m.a in E.tiempo ? v.alternaTiempo : v.ponHora)(m.a); break;      // un tiempo por su nombre: solo ese, en su cantidad normal; otra vez, lo quita. La hora se queda
      case 'permiso': if (v.ponPermiso && typeof m.p === 'string') v.ponPermiso(m.p); break;
      case 'hora': if (['dia', 'amanecer', 'atardecer', 'noche'].includes(m.h)) v.ponHora(m.h); break;
      case 'tiempo': { const q = {}; if (m.q && typeof m.q === 'object') for (const k in E.tiempo) if (num(m.q[k])) q[k] = Math.max(0, Math.min(1, m.q[k])); if (Object.keys(q).length) v.ponTiempo(q); break; }      // { lluvia, granizo, niebla, nieve }, de 0 a 1: solo los que cambian
      case 'cristal': if (m.q && typeof m.q === 'object') { const q = {}; for (const k of ['agua', 'sucio', 'pelicula', 'escarcha', 'vaho', 'desgaste', 'limpia']) if (num(m.q[k])) q[k] = Math.max(0, Math.min(k === 'limpia' ? 2 : 1, m.q[k])); if (typeof m.q.hueco === 'boolean') q.hueco = m.q.hueco; v.ponCristal(q); } break;      // la luna del coche: solo lo que cambia
      case 'vista': if (v.ponProblemas && m.q && typeof m.q === 'object') { const q = {}; for (const k in v.ojosAhora()) if (num(m.q[k])) q[k] = Math.max(0, Math.min(1, m.q[k])); else if (typeof m.q[k] === 'boolean') q[k] = m.q[k]; v.ponProblemas(q); } break;      // la vista del conductor: solo lo que cambia
      case 'vistaCero': if (v.ponProblemas) v.ponProblemas(null); break;
      case 'tiempoSuyo': v.tiempoSuyo(); break;
      case 'visera': if (m.q === null) v.ponVisera(null); else if (m.q && typeof m.q === 'object') { if (num(m.q.a)) v.subeVisera(Math.max(0, Math.min(1, m.q.a))); else v.ponVisera(m.q); } break;      // el casco de la moto
      case 'cristalCero': v.ponCristal(m.limpio === true ? { agua: 0, sucio: 0, pelicula: 0, escarcha: 0, hueco: false, vaho: 0, nieve: 0, cortina: 0, limpia: 0, desgaste: 0 } : null); break;      // limpia del todo, o como la pide la escena
      case 'ocl': v.ponOclusion(!!m.v); break;
      case 'vida': if (v.vida) v.vida.pon(!!m.v); break;
      case 'libre': {      // conducir tú: entrar, los pedales y el volante, intermitentes, cámara, rebobinar, tráfico, zonas y salir
        if (m.q === 'entra') { if (v.traeLibre && v.puedeLibre()) v.traeLibre().then(L => L && L.empieza()); break; } const L = v.libre; if (!L || !L.activo) break;
        if (m.q === 'maneja') { L.manda('maneja', { gas: !!m.g, atras: !!m.a, vol: num(m.v) ? m.v : null, fuerte: !!m.f }); return; }
        if (m.q === 'inter' && ['izq', 'der', 'emerg'].includes(m.v)) L.manda('inter', m.v); else if (m.q === 'nivel' && (m.v === undefined || ['poco', 'normal', 'mucho'].includes(m.v))) L.manda('nivel', m.v); else if (m.q === 'reb' || m.q === 'zonas' || m.q === 'escuela') L.manda(m.q, !!m.v); else if (['cam', 'antes', 'otra', 'sale'].includes(m.q)) L.manda(m.q); break; }
      case 'paris': { const P = v.paris; if (P && P.dentro && !E.mundo) P.manda(m.q, !!m.v); break; }      // Plaza París: foto real, detalle, LiDAR, fotos de calle y a pie
      case 'casas': if (v.casas) v.casas.pon(!!m.v); break;      // edificios que se hunden si tapan
      case 'aj': if (['brillo', 'niebla', 'farolas', 'sol'].includes(m.k) && num(m.v)) v.ponAjuste(m.k, Math.max(0, Math.min(2, m.v))); break;
      case 'ajCero': v.ajustesCero(); break;
      case 'cal': if (['auto', '2', '1', '0'].includes(m.q)) v.ponCalidad(m.q); break;
      case 'pon': if (v.CLAVES.includes(m.k) && (m.id === 'todos' || (esId(m.id) && E.sim.actores.some(a => a.d.id === m.id)))) v.pon(m.k, m.id, typeof m.v === 'boolean' ? m.v : undefined); break;      // v: cómo tiene que quedar; sin ella (mandos anteriores), lo cambia
      case 'nombre': if (esId(m.id) && typeof m.txt === 'string') v.ponNombre(m.id, m.txt.slice(0, 24)); break;
      case 'ver': { const k = { zonas: 'zonas', rutas: 'ruta', nombres: 'nombre' }[m.k]; if (k) v.pon(k, 'todos', !!m.si); break; }      // interruptor general (todos los vehículos)
      case 'marca': v.marca(); break;
      case 'marcaIr': v.marcaIr(m.d < 0 ? -1 : 1); break;
      case 'marcasFuera': v.marcasFuera(); break;
      case 'bucle': if (['no', 'todo', 'marc'].includes(m.b)) v.ponBucle(m.b); break;
      case 'foto': v.foto(); break;
      case 'fotoIr': if (num(m.i)) v.irFoto(m.i | 0); break;
      case 'fotoQuita': if (num(m.i)) v.quitaFoto(m.i < 0 ? -1 : m.i | 0); break;
      case 'mide': if (!E.midiendo) pulsa('#bRegla'); break;
      case 'regla': if (Array.isArray(m.a) && Array.isArray(m.b) && [m.a[0], m.a[1], m.b[0], m.b[1]].every(num)) v.ponRegla(m.a[0], m.a[1], m.b[0], m.b[1]); break;
      case 'reglaQuita': if (num(m.i)) v.quitaRegla(m.i < 0 ? -1 : m.i | 0); break;
      case 'fav': if (v.ponFav && esId(m.id) && v.ESCENAS.some(e => e.id === m.id) && typeof m.si === 'boolean') v.ponFav(m.id, m.si); break;
      case 'recon': if (v.recon && ['empieza', 'frena', 'otro', 'cierra'].includes(m.q)) v.recon.orden(m.q); break;      // hasta cuándo se evitaba el golpe (reconstruccion.js)
      case 'golpe': if (!E.golpe) break;      // la ficha del golpe: cinturón, bulto suelto, niño, sobrecarga, abolladura, ir al instante del golpe y enseñarla en la pantalla grande
        if (typeof m.cint === 'boolean') pulsaFicha('[data-c="' + (m.cint ? 1 : 0) + '"]');
        if ([0, 10, 25].includes(m.carga)) pulsaFicha('[data-k="' + m.carga + '"]');
        if (['', 'si', 'sin'].includes(m.nino)) pulsaFicha('[data-s="' + m.nino + '"]');
        if ([0, 300].includes(m.sobre)) pulsaFicha('[data-m="' + m.sobre + '"]');
        if (typeof m.abolla === 'boolean' && m.abolla !== (E.verGolpe !== false)) pulsaFicha('#gAbolla');
        if (m.ir) pulsaFicha('#gIr');
        if (typeof m.dentro === 'boolean' && v.abreGolpe && m.dentro !== !!conMuneco(E.golpe)) { if (m.dentro) v.abreGolpe(true); pulsa('#gDentro'); }      // el maniquí vive dentro de la ficha: se abre y se deja abierta
        if (typeof m.ficha === 'boolean' && v.abreGolpe) v.abreGolpe(m.ficha);
        break;
      case 'clase': if (TA()) { if (m.q === 'mom') TA().siguiente(); else if (m.q === 'ant') TA().anterior(); break; } if (v.clase) { if (m.q === 'mom') v.clase.momento(); else if (m.q === 'ant') v.clase.anterior(); else if (m.q === 'esc') v.clase.escena(1); else if (m.q === 'escAnt') v.clase.escena(-1); } break;      // los tres pasos del modo clase
      case 'miClase': if (v.clase && esId(m.id) && typeof m.si === 'boolean') { v.clase.pon(m.id, m.si); } break;      // la lista de escenas que prepara el profesor
      case 'sala': if (v.traeSala && ['abre', 'una', 'conduce', 'azar', 'hoy', 'sigue', 'salir'].includes(m.q)) v.traeSala().then(s => s && s.orden(m.q)); break;      // la clase juega (sala.js), sin volver a la mesa
      case 'modos': if (v.traeSala && typeof m.q === 'string') v.traeSala().then(s => { if (!s || !s.modos) return; if (m.q === 'lista') canal.manda({ t: 'modosLista', l: s.modos.lista() }); else if (m.q === 'salir') s.orden('salir'); else s.modos.orden(m.q, typeof m.x === 'string' ? m.x.slice(0, 24) : undefined); }); break;      // los modos de clase
      case 'modoClase': if (v.ponClase && typeof m.si === 'boolean') v.ponClase(m.si); break;
      case 'ventana': if (v.ventanas) { const V = v.ventanas, i = V.vistas().indexOf(m.q); if (m.q === '') V.cierraTodas(); else if (m.q === 'planta' || (esId(m.q) && E.sim.actores.some(a => a.d.id === m.q))) { if (i >= 0) V.cierra(i); else { if (V.llena) V.cierra(0); V.abre(m.q); } } } break;      // vistas pequeñas: poner o quitar
      case 'metros': if (['no', 'si', 'comp'].includes(m.m) && metros()) { E.metros = { si: 'no', comp: 'si', no: 'comp' }[m.m]; pulsa('#bMetros'); } break;      // el botón de la pantalla va dando la vuelta: se deja en el anterior y se pulsa
      case 'letra': if (v.ponLetra && typeof m.si === 'boolean') v.ponLetra(m.si); break;
      case 'cam': if (num(m.az) && num(m.pol) && num(m.r)) { man().camara(m.az, m.pol, m.r); ultCam = ''; } return;
      case 'cabeza': if (num(m.dx) && num(m.dy)) man().orbita(m.dx, m.dy); return;
      case 'vista': if (['F', 'T', 'D', 'I', 'A'].includes(m.eje)) man().vista(m.eje); break;
      case 'zoom': if (num(m.f) && m.f > 0) man().zoom(m.f); return;
      case 'pan': if (num(m.g) && num(m.sx) && num(m.sy)) { if (panG.g !== m.g) panG = { g: m.g, sx: 0, sy: 0 }; man().desplaza(m.sx - panG.sx, m.sy - panG.sy); panG.sx = m.sx; panG.sy = m.sy; } return;
      case 'mira': if (num(m.y)) v.manejo.mira(Math.max(-175, Math.min(175, m.y))); break;
      case 'desf': { const i = esId(m.id) && $('#desfases input[data-id="' + m.id + '"]'); if (i && num(m.d)) { i.value = String(Math.max(-4, Math.min(4, m.d))); i.dispatchEvent(new Event('input')); } break; }
      case 'desfCero': pulsa('#desfCero'); break;
    }
    cuenta(false);
  }

  if (COPIA) {
    const c = document.createElement('div'); c.id = 'copiaEst'; c.className = 'caja'; c.textContent = 'Buscando la pantalla principal…'; document.body.appendChild(c); document.body.classList.add('copia', 'enlazado');
    import('./copia.js?v=252f47eb68').then(m => m.copiaPantalla(v, { sala: COPIA, via: VIA, orden: recibe, aps: l => { delCopia = l; panel.pinta(); }, papel: p => { try { window.parent.papelAutoescuela(p); } catch (e) { console.warn('Papel:', e); } }, estado: (t, si) => { c.hidden = c.style.display = ''; c.style.display = si ? 'none' : ''; c.textContent = t.replace('la sala. Mira que el código esté bien y que el profesor la tenga abierta', 'la pantalla principal. Mira que siga abierta y con el botón «Móvil» pulsado').replace('la sala', 'la pantalla principal'); } })).then(q => { suyo = q; });
  } else if (PROY || PAR.has('movil')) { w.classList.add('abierta'); coloca(); arranca(); }
  else if (localStorage.getItem(GUARDA)) arranca();   // si ya hubo un móvil enlazado, se le espera sin abrir la ventana: vuelve a engancharse solo
  marco.alHablar(m => { origen = 'yo'; recibe(m); }, si => { hayYo = si; enlazado = si || hayLejos; if (si) { ultimo = ''; cuenta(true); } }); if (conMenu) { const M = creaMenuPC({ marco }), va = () => { if (marco.modo !== 'mando') { marco.pon(elMenu()); M.alPoner(); } }; setTimeout(va, 600); ancho.addEventListener('change', va); }
  return { mapaDe: () => { mapaUrl = ""; mapaZona = null; mandoLineas = true; return mapa(); }, enlace, sala: () => sala, enlazado: () => hayLejos, aparatos, asigna, panel, marco };
}

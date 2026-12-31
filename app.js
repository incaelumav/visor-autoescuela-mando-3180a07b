// app.js — visor de educación vial (prototipo).
// Plano de la simulación: x al este, y al norte. En three: (x, altura, −y).
import { creaElige } from './elige_vehiculo.js?v=5b26c4c451';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import * as SIM from './sim.js?v=5b26c4c451';
import * as ESC from './escenas.js?v=5b26c4c451';
import * as VEH from './vehiculos.js?v=5b26c4c451';
globalThis.__VEH = VEH;      // para los coches aparcados de los lugares reales (aparcados.js)
import { creaSuelo } from './suelo.js?v=5b26c4c451';
import { esUrbana } from './ciudad.js?v=5b26c4c451';      // el mismo ?v= que en suelo.js, o se carga dos veces
import { creaSueloTramo } from './suelo_tramo.js?v=5b26c4c451';
import { montaCreador, escenasPropias, GRUPO_PROPIOS, deEscena, abreEnlace, aEscena, guarda as guardaPropio, SIN_REVISAR } from './propios.js?v=5b26c4c451';
import { creaCuentaMetros } from './cuenta_metros.js?v=5b26c4c451';
import { ventanaOcupante, cocheDe } from './ocupante.js?v=5b26c4c451';
import * as PERM from './permisos.js?v=5b26c4c451';      // el vehículo de cada permiso (AM, A, B, C, D…)
import { creaVentanas } from './ventanas.js?v=5b26c4c451';
import { creaClase } from './clase.js?v=5b26c4c451';
import { creaReglas, MARCAS } from './regla.js?v=5b26c4c451';
import { creaRetrovisores, limitaEspejo } from './retrovisor.js?v=5b26c4c451';
import { guion, seguimiento } from './encuadre.js?v=5b26c4c451';
import { creaExtras } from './extras_calle.js?v=5b26c4c451';
import { creaPiezas } from './piezas_temario.js?v=5b26c4c451';
import { analizaChoque } from './choque.js?v=5b26c4c451';
import { mini, lupa, cierraLupa } from './minis.js?v=5b26c4c451';
import { entradaDe } from './entrada.js?v=5b26c4c451';
import { ponDanos, liberaAbolladura } from './deforma.js?v=5b26c4c451';
import { trasGolpe, estadoTras as estado, tumbado } from './tras_golpe.js?v=5b26c4c451';      // lo que pasa después del golpe (en todas las escenas que acaban en golpe)
import { creaAmbiente, nombreCorto, TIEMPOS } from './ambiente.js?v=5b26c4c451';
import { escenaSenal } from './escenas_senales.js?v=5b26c4c451';
import { creaMenuSenales, completa } from './menu_senales.js?v=5b26c4c451';      // el botón «Señales»
import { escenaTestigo } from './escenas_testigos.js?v=5b26c4c451';      // el ejemplo de cada luz del cuadro (TE-…)
import { creaMenuTestigos } from './menu_testigos.js?v=5b26c4c451';      // el botón «Testigos»
import { creaCuadro, creaMotor, perfilDe, valorEn as valorA } from './cuadro.js?v=5b26c4c451';      // velocímetro, cuentarrevoluciones y testigos
import { creaVistaLuz } from './vista_luz.js?v=5b26c4c451';      // en los testigos se entra por dentro y luego se sale a ver la reacción
import { creaVisera, juntaPases, viseraDe, sobreLaPantalla, cascoDe, CASCOS } from './visera.js?v=5b26c4c451';      // la pantalla del casco, en moto
import { agarreCambiado, agarreCon, metrosFreno, nombreSuelo } from './agarre.js?v=5b26c4c451';
import { creaDeslumbre } from './deslumbre.js?v=5b26c4c451';      // las largas de frente, vistas desde dentro
import { creaOjos, PROBLEMAS, SANO, tiene as malVe, corregible, limpia as ponSano, juicio } from './vista_ojos.js?v=5b26c4c451';      // astigmatismo, miopía, cataratas…: cómo lo ve quien conduce
import { creaParabrisas, LIMPIO, valorEn } from './parabrisas.js?v=5b26c4c451';      // la luna del coche: agua, suciedad, escarcha, vaho…
import { creaAyudas } from './ayudas.js?v=5b26c4c451';      // lo que ve y nota quien conduce, y lo que miran las ayudas del coche
import { creaClicSenales } from './clic_senales.js?v=5b26c4c451';      // pinchar una señal de la calle
import { hundeCasas, ponHundeCasas } from './hundir.js?v=5b26c4c451';      // el mismo ?v= que en ciudad.js
import { hayVida, ponVida } from './vida.js?v=5b26c4c451';      // el mismo ?v= que en suelo.js y suelo_tramo.js
import { visteNieve } from './nieve.js?v=5b26c4c451';      // el mismo ?v= que en ambiente.js
import { creaComparador } from './comparador.js?v=5b26c4c451';      // dos o tres versiones a la vez, en pantallas partidas
import { creaReconstruccion } from './reconstruccion.js?v=5b26c4c451';      // hasta cuándo se evitaba el golpe frenando, y con los ojos del otro
import { puedeLibre } from './mundo_libre.js?v=5b26c4c451';      // conducir tú, con tráfico vivo
import { creaPanelRuedas } from './panel_ruedas.js?v=5b26c4c451';      // qué hace cada rueda (tracción, ABS, reventón)
import { ruedasEn } from './averias_sim.js?v=5b26c4c451';
const { TIPOS, VISION, simula, rects, queVe, geom, pos, wrap, DT } = SIM;
const { creaVehiculo, ponNoche } = VEH;
import { FAMILIAS, grupoMenu, gruposMenu, familiaDe } from './familias.js?v=5b26c4c451';      // familia → grupo → casos
const ESCENAS = ESC.ESCENAS, GRUPOS = ESC.GRUPOS ? gruposMenu(ESC.GRUPOS) : [{ id: 'glorietas', nombre: 'Glorietas' }];
GRUPOS.push(GRUPO_PROPIOS); ESCENAS.push(...escenasPropias());
// Los casos por señal (SE-R-205…) no están en la lista: se fabrican al pedirlos. trae(id): la escena, esté o no; los guardados en favoritos o en la clase, desde el principio.
const trae = id => { let e = ESCENAS.find(x => x.id === id); if (!e && (e = escenaTestigo(id))) ESCENAS.push(e); if (!e && (e = escenaSenal(id))) ESCENAS.push(completa(e, () => { if (E.esc === e) montaEscena(id, E.iVar, true); })); return e; };
for (const k of ['autoescuela-favoritos', 'autoescuela-clase']) try { for (const id of JSON.parse(localStorage.getItem(k) || '[]')) if (/^(SE|TE)-/.test(id)) trae(id); } catch (e) { /* nada guardado */ }
const geomDe = SIM.geomDe || (esc => geom(esc.glorieta));              // la geometría del suelo según la clase de escena (glorieta, cruce…)
const claveSuelo = esc => JSON.stringify(esc.glorieta || esc.cruce || esc.via || {}) + (esc.senales ? JSON.stringify(esc.senales) : '') + (esc.via ? '' : esUrbana(esc) ? 'ciudad' : 'campo');

const $ = s => document.querySelector(s);
const RAD = Math.PI / 180, UP = THREE.Object3D.DEFAULT_UP, FOT = 1 / 30;   // FOT: un fotograma de la línea de tiempo
const PAR = new URLSearchParams(location.search);
window.addEventListener('error', e => { const d = $('#error'); d.style.display = 'block'; d.textContent = 'Fallo del programa: ' + (e.message || e.error); });
const lim = (x, a, b) => Math.max(a, Math.min(b, x));
const coma = (x, n) => (+x).toFixed(n).replace('.', ',');

// ---------- Estado ----------
// En un teléfono o una tableta la calidad automática empieza en media, o en la que se vio que aguanta la última vez; si el aparato es muy justo, en baja. En un ordenador, en alta.
const TELEFONO = matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 1030;
const NIVEL0 = (() => { if (!TELEFONO) return 2; let g = null; try { g = localStorage.getItem('autoescuela-nivel'); } catch (e) { /* sin almacén */ } return g === '0' || (g == null && ((navigator.deviceMemory || 8) <= 2 || (navigator.hardwareConcurrency || 8) <= 4)) ? 0 : 1; })();
const mqChico = matchMedia('(max-width: 760px), (max-width: 1023px) and (max-height: 480px)'), chico = () => mqChico.matches;      // pantalla de teléfono: la misma regla que en index.html
const E = {
  esc: null, iVar: 0, sim: null, simN: 0, t: 0, play: false, vel: 1,
  modo: 'libre', sel: 'A',
  lado: '',        // siguiendo: 'F', 'T', 'D', 'I', 'A' (siempre desde ese lado), 'fijo' (posición fijada) o '' (va con él, sin girar)
  mirar: 'F',      // desde dentro: hacia dónde mira ('' si se ha girado la cabeza a mano)
  espejo: 'int',   // vista de retrovisores: cuál va en grande
  de: {},          // lo de cada vehículo: zonas de visión y sus sectores, recorrido, nombre, luces y señales (ver D)
  para: 'todos', zonasAMano: false,
  amb: 'dia', hora: 'dia', tiempo: {},      // amb: nombre corto (la hora, o el tiempo si es de día y hay uno solo); hora y tiempo ({ lluvia, granizo, niebla, nieve }, de 0 a 1): lo puesto de verdad
  marc: [], marcDe: {}, bucle: 'no', tramo: null,   // marcadores del usuario (segundos) y repetición
  fotos: [], frenos: [], reglas: [], regla: -1, midiendo: null,
  desf: {}, yaw: 0, pitch: -4, fovDentro: 72,
  calidad: 'auto', nivel: NIVEL0, pr: Math.min(devicePixelRatio, NIVEL0 >= 2 ? 2 : NIVEL0 ? 1.5 : 1),
};
E.opGolpe = { cinturon: true, carga: 0 };
try { E.marcDe = JSON.parse(localStorage.getItem('autoescuela-marcas') || '{}') || {}; } catch (e) { E.marcDe = {}; }

const fluidez = { ms: 16, espera: 240 };   // tiempo medio por fotograma y espera hasta el próximo ajuste

// ---------- Lo de cada vehículo ----------
const LUCES = ['pos', 'cruce', 'carretera', 'nieblaDel', 'nieblaTras'], SENALES = ['intIzq', 'intDer', 'emerg', 'freno', 'atras'];
const CLAVES = ['zonas', 'zDel', 'zLat', 'zTras', 'ruta', 'nombre', 'auto', 'sin', ...LUCES, ...SENALES];
const D = id => E.de[id] || (E.de[id] = { zonas: false, zDel: true, zLat: true, zTras: true, ruta: false, nombre: true, alias: '', auto: true,
  pos: false, cruce: false, carretera: false, nieblaDel: false, nieblaTras: false, intIzq: false, intDer: false, emerg: false, freno: false, atras: false,
  get sin() { return !this.auto && !LUCES.some(k => this[k]); } });      // «Sin luces»: ni automáticas ni ninguna puesta a mano
const ids = () => (E.sim ? E.sim.actores.map(a => a.d.id) : []);
const quienes = id => (id === 'todos' ? ids() : ids().includes(id) ? [id] : []);
const vale = (k, id = E.para) => { const q = quienes(id); return q.length > 0 && q.every(i => !!D(i)[k]); };
const alguno = k => ids().some(i => !!D(i)[k]);
// Enciende o apaga una cosa en un vehículo o en todos. Sin valor: la cambia (con «todos»: si todos la tienen se apaga; si no, se enciende en todos).
function pon(k, id = E.para, v) {
  if (!CLAVES.includes(k)) return;
  if (v === undefined) v = k === 'zonas' ? !quienes(id).some(i => D(i).zonas) : !vale(k, id);      // las zonas: si alguno las lleva, se ven, así que el botón está encendido y las quita
  for (const i of quienes(id)) {
    const d = D(i);
    if (k === 'sin') { for (const l of LUCES) d[l] = false; d.auto = !v; continue; }      // todas apagadas; al quitarlo, vuelven las automáticas
    if (LUCES.includes(k) && d.auto) { d.auto = false; for (const l of LUCES) d[l] = false; }   // al tocar una luz se sale del automático
    d[k] = !!v;
    if (v && k === 'auto') for (const l of LUCES) d[l] = false;      // de vuelta al automático: fuera lo puesto a mano
    if (v && k === 'cruce') d.carretera = false; if (v && k === 'carretera') d.cruce = false;      // cortas y largas: o unas u otras
    if (v && k === 'intIzq') d.intDer = false; if (v && k === 'intDer') d.intIzq = false;          // un intermitente quita el otro (para los dos está la emergencia)
  }
  if (k === 'zonas') E.zonasAMano = true;
  ultVe = ''; marcaBotones();
}
const nombreDe = a => D(a.d.id).alias || a.d.nombre;
function ponNombre(id, txt) { if (!ids().includes(id)) return; D(id).alias = String(txt || '').replace(/[<>]/g, '').trim().slice(0, 24); if (veh[id]) veh[id].nombre.textContent = nombreDe(E.sim.actores.find(a => a.d.id === id)); montaChips(); ultVe = ''; }
function lucesDe(id) {
  const d = D(id);
  if (d.auto) {
    const T = E.tiempo; if (T.niebla >= 0.3) return { pos: true, cruce: true, nieblaDel: true, nieblaTras: T.niebla >= 0.5 };      // la trasera, solo con niebla cerrada
    return E.hora !== 'dia' || TIEMPOS.some(k => T[k] > 0.05) ? { pos: true, cruce: true } : {};
  }
  return { pos: d.pos || d.cruce || d.carretera || d.nieblaDel || d.nieblaTras, cruce: d.cruce, carretera: d.carretera, nieblaDel: d.nieblaDel, nieblaTras: d.nieblaTras };
}

// ---------- Escena de three ----------
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(E.pr);
renderer.autoClear = false;
$('#lienzo').appendChild(renderer.domElement);
const scene = new THREE.Scene();
const cam = new THREE.PerspectiveCamera(50, 1, 0.3, 3000);
const ctl = new OrbitControls(cam, renderer.domElement);
ctl.maxPolarAngle = Math.PI / 2 - 0.03; ctl.minDistance = 2.5; ctl.maxDistance = 420; ctl.enableDamping = true; ctl.dampingFactor = 0.09;
ctl.zoomToCursor = true; ctl.screenSpacePanning = false; ctl.rotateSpeed = 0.85; ctl.zoomSpeed = 1.1;
const amb = creaAmbiente(renderer, scene, cam);   // cielo, sol, sombras, bruma, farolas y postproceso

// Mientras baja el cielo se pone uno liso del mismo tamaño: si no, al llegar el de verdad la tarjeta tenía que rehacer todos los sombreadores y la página se paraba unos 3 s.
{ const W0 = 1024, H0 = 512, d = new Uint16Array(W0 * H0 * 4).fill(THREE.DataUtils.toHalfFloat(0.45)), t = new THREE.DataTexture(d, W0, H0, THREE.RGBAFormat, THREE.HalfFloatType); t.mapping = THREE.EquirectangularReflectionMapping; t.needsUpdate = true;
  const g = new THREE.PMREMGenerator(renderer); scene.environment = g.fromEquirectangular(t).texture; t.dispose(); }
// ---------- Cambiar de escena sin parones ----------
// Lo que más tardaba no era dibujar, sino volver a compilar los mismos sombreadores en cada escena. Tres causas y su arreglo:
//  · three borra un sombreador cuando deja de usarlo el último material: al quitar el suelo de antes se iban todos. Aquí se guardan (fijaProgramas).
//  · cada número distinto de luces pide sombreadores nuevos, y cada vehículo lleva un foco, aunque esté apagado. Las apagadas se quitan y las encendidas se completan
//    hasta un número redondo (cuentaLuces): casi todas las escenas comparten sombreadores, y de paso se dibuja más rápido.
//  · las texturas llegaban después del suelo y cambiaban los materiales. Las ya bajadas se dan en el acto y comparten su copia en la tarjeta (cargador de texturas).
renderer.debug.checkShaderErrors = PAR.has('depura');      // mirar si un sombreador ha fallado obliga a esperarlo
const fijaProgramas = () => { for (const p of renderer.info.programs) if (!p.fijo) { p.fijo = true; p.usedTimes++; } };
{ const L = THREE.TextureLoader.prototype, baja = L.load, ya = new Map();
  // En un teléfono no se bajan los relieves de hierba, grava, adoquín, corteza y hormigón: son 4,5 MB que en esa pantalla no se notan. En su lugar va uno liso de 4 puntos.
  // Con internet lento (window.LIGERO, lo decide index.html), texturas y cielos se piden de menos peso: archivos …_512.jpg de texturas\ y …_512.hdr y …_2k.jpg de cielos\.
  if (window.LIGERO == null) window.LIGERO = performance.now() > 5000; const menor = window.MENOR || (u => u);      // más de 5 s en bajar el programa: internet lento
  const nl = $('#notaLigero'); if (nl) { nl.hidden = !window.LIGERO; $('#bPesadas').onclick = () => { const u = new URL(location.href); u.searchParams.set('ligero', '0'); location.replace(u); }; }
  const deMas = /\/texturas\/(grass_ground|gravelly_sand|rectangular_paving|bark_brown_02|concrete_floor_02)_nor_gl_1k\.jpg$/, liso = document.createElement('canvas'); liso.width = liso.height = 4; { const x = liso.getContext('2d'); x.fillStyle = 'rgb(128,128,255)'; x.fillRect(0, 0, 4, 4); }
  if (TELEFONO || window.LIGERO) { const de = window.fetch; window.fetch = function (u, ...r) { const d = typeof u === 'string' ? u : u && u.url || ''; if (TELEFONO && deMas.test(d)) return new Promise(ok => liso.toBlob(b => ok(new Response(b)), 'image/png')); const m = menor(d); return de.call(window, m === d ? u : m, ...r); }; }      // plantas.js y el cargador de cielos las piden así
  L.load = function (url, bien, va, mal) {
    const k = (this.path || '') + url; if (TELEFONO && deMas.test(k)) { const t = new THREE.CanvasTexture(liso); if (bien) setTimeout(() => bien(t), 0); return t; } url = menor(url); if (!/\/texturas\/|^texturas\//.test(k)) return baja.call(this, url, bien, va, mal);
    const da = t => { const v = t.source.version, c = t.clone(); t.source.version = v; if (bien) bien(c); return c; };      // clonar no debe volver a subir la imagen
    if (ya.has(k)) { const t = ya.get(k); setTimeout(() => da(t), 0); return t; }      // una por turno: lo que hace el suelo con cada una no se junta en un solo parón
    return baja.call(this, url, t => { ya.set(k, t); da(t); }, va, mal);
  }; }
// Los suelos ya hechos se guardan (el de ahora, el de antes y el siguiente): volver a uno es inmediato. En un teléfono o un equipo justo, solo el de ahora.
const suelos = new Map(), topeSuelos = () => (TELEFONO || E.nivel === 0 ? 1 : E.nivel === 1 || (navigator.deviceMemory || 8) < 8 ? 2 : 3);
function traeSuelo(esc) {
  const cal = E.nivel >= 2 ? 'alta' : E.nivel ? 'media' : 'baja', k = cal + claveSuelo(esc); let s = suelos.get(k); suelos.delete(k);
  if (!s) { const g = geomDe(esc); s = (g.tipo === 'tramo' ? creaSueloTramo : creaSuelo)(g, renderer, { esc, calidad: cal }); }
  suelos.set(k, s); return s;
}
function podaSuelos() { for (const [k, s] of suelos) { if (suelos.size <= topeSuelos()) return; if (s !== suelo) { suelos.delete(k); if (s.libera) s.libera(); } } }
// Con la escena parada y sin tocar nada unos segundos, se va haciendo la siguiente: suelo, texturas y sombreadores.
let quietoDesde = performance.now(), prepSig = '', libre = null, libreP = null, paris = null, parisP = null;
// Plaza París de Dénia: foto real, LiDAR, fotos de calle, paseo a pie y fotos 360 propias (plaza_paris.js). Solo se carga en las escenas de ese sitio.
const enParis = () => !!(E.esc && E.esc.cruce && E.esc.cruce.lugar === 'denia_jaume') && !PAR.has('sinparis'),
  traeParis = () => parisP ||= import('./plaza_paris.js?v=5b26c4c451').then(m => (paris = m.creaParis({ v: window.visor, scene, cam, ctl, renderer, lienzo, E, THREE, amb, alto, vuela, ponModo, suelta: () => { vuelo = null; aMano(); if (E.modo === 'seguir') sueltaLado(); else if (E.modo !== 'libre') ponModo('libre', true, true); E.tocada = true; } }))).catch(e => { parisP = null; console.warn('Plaza París: no se pudo cargar', e); });
for (const n of ['pointerdown', 'pointermove', 'keydown', 'wheel']) addEventListener(n, () => { quietoDesde = performance.now(); }, { passive: true, capture: true });
function preparaSiguiente() {
  if (E.play || preparando || document.hidden || topeSuelos() < 2 || performance.now() - quietoDesde < 2500 || enCabina()) return;
  const m = suelo.grupo.userData.info && suelo.grupo.userData.info.ms; if (m && m.todo == null) return;      // el de ahora aún se está terminando
  const id = clase.siguiente(), esc = id && ESCENAS.find(e => e.id === id); if (!esc || prepSig === E.esc.id + id) return; prepSig = E.esc.id + id;
  if (claveSuelo(esc) === claveSuelo(E.esc)) return;
  const de = E.esc; let s; try { s = traeSuelo(esc); } catch (e) { console.warn('Preparar la siguiente:', e); return; } { const k = [...suelos].find(x => x[1] === suelo); if (k) { suelos.delete(k[0]); suelos.set(...k); } } podaSuelos();
  if (s.listo) s.listo.then(async () => {
    const T = new Set(); s.grupo.traverse(o => { for (const m of [].concat(o.material || [])) for (const k in m) if (m[k] && m[k].isTexture) T.add(m[k]); });
    if (![...suelos.values()].includes(s)) return; try { await compilaTodo(s.grupo); } catch (e) { /* se compilará al entrar */ }
    for (const t of T) { await new Promise(r => setTimeout(r, 60)); if (E.esc !== de || E.play || ![...suelos.values()].includes(s)) return; if (t.image && !t.isRenderTargetTexture) renderer.initTexture(t); }
  });
}
setInterval(preparaSiguiente, 700);
// Manda compilar lo que falte y avisa cuando está. (compileAsync de three falla si a media espera se quita un vehículo o un suelo: aquí se miran los programas, que no se borran.)
async function compilaTodo(obj) {
  const rt = renderer.getRenderTarget(); try { renderer.setRenderTarget(E.nivel > 0 ? amb.comp.readBuffer : null); renderer.compile(obj, cam, scene); } finally { renderer.setRenderTarget(rt); }
  fijaProgramas(); while (!renderer.info.programs.every(p => p.isReady())) await new Promise(r => setTimeout(r, 15));
}
if (E.nivel < 2) amb.calidad(E.nivel);      // aquí, ya puesto el cargador de texturas: lo primero que hace es pedir el cielo
const rellenoLuz = { foco: [], punto: [] }; let clvLuces = '';
const seVe = l => { for (let x = l; x; x = x.parent) if (!x.visible) return false; return true; };
// El número de luces no debe cambiar a media escena: se cuenta también a quien aún no ha salido (invisible) y las de relleno ocupan su sitio hasta que sale. Igual con los faros que dan sombra.
const avisaFocos = { type: 'childadded', child: { userData: { actor: 'aviso' } } };      // ambiente.js reparte entonces las sombras de los faros, antes de contarlas
function cuentaLuces() {
  let f = 0, p = 0, fV = 0, pV = 0, som = 0; const N = { foco: 0, punto: 0 }, sombra = E.nivel >= 2 && amb.datos.noche > 0.7; if (sombra) scene.dispatchEvent(avisaFocos);
  for (const id in veh) { const o = veh[id]; if (!o.luces) { o.luces = []; for (const g of [o.v.grupo, o.v.remolque]) if (g) g.traverse(x => { if (x.isLight) o.luces.push(x); }); }
    for (const l of o.luces) if (l.isSpotLight) { l.visible = l.intensity > 0 && (E.hora !== 'dia' || !!(suelo && suelo.grupo.userData.techo));      // de día no alumbran nada que se note (salvo en un túnel): sin ellos, poner lluvia o niebla no cambia el número de luces y no hay que preparar nada
      if (l.visible) { f++; if (seVe(l)) { fV++; if (l.castShadow) som++; } } } else if (l.isPointLight && l.visible) { p++; if (seVe(l)) pV++; } }
  for (const l of scene.children) if (l.isPointLight && l.visible && !l.userData.relleno) { p++; pV++; }
  const hasta = n => (n ? [4, 8, 16, 24, 32].find(x => x >= n) || n : 0), faltaS = sombra && f ? 2 - som : 0;
  N.foco = Math.max(hasta(f) - fV, faltaS); N.punto = hasta(p) - pV;
  for (const [k, C] of [['foco', THREE.SpotLight], ['punto', THREE.PointLight]]) {
    const r = rellenoLuz[k], n = N[k]; while (r.length < n) { const l = new C(0, 0, 0.1); l.position.set(0, -50, 0); l.userData.relleno = true; if (l.shadow) l.shadow.mapSize.set(64, 64); scene.add(l); r.push(l); }
    r.forEach((l, i) => { l.visible = i < n; if (l.isSpotLight) l.castShadow = i < faltaS; });
  }
  const c = (fV + N.foco) + ' ' + (pV + N.punto) + ' ' + (sombra && f ? 2 : 0); if (c !== clvLuces) { const primera = !clvLuces; clvLuces = c; if (!primera && !preparando) preparaDibujo(); }      // luces encendidas o apagadas a mano
}
// Lo mismo para el comparador: en cada franja se ven unos coches distintos, pero el número de luces tiene que ser siempre el mismo, o se rehacen todos los sombreadores en cada franja.
const lucFranjas = { f: 0, p: 0, de: '' };
function lucesPase(L, de) {      // L: los vehículos de cada franja → función que deja puestas las de relleno de la franja i
  if (lucFranjas.de !== de) Object.assign(lucFranjas, { f: 0, p: 0, de }); const dia = E.hora === 'dia' && !(suelo && suelo.grupo.userData.techo), hasta = n => (n ? [4, 8, 16, 24, 32].find(x => x >= n) || n : 0), sombra = E.nivel >= 2 && amb.datos.noche > 0.7, base = scene.children.filter(l => l.isPointLight && l.visible && !l.userData.relleno).length;
  const N = L.map(v => { const n = { f: 0, p: base, s: 0 }; for (const id in v) { const o = v[id]; if (!o.luces) { o.luces = []; for (const g of [o.v.grupo, o.v.remolque]) if (g) g.traverse(x => { if (x.isLight) o.luces.push(x); }); } for (const l of o.luces) if (l.isSpotLight) { l.visible = l.intensity > 0 && !dia; if (l.visible) { n.f++; if (l.castShadow) n.s++; } } else if (l.isPointLight && l.visible) n.p++; } return n; });
  const c = clvLuces.split(' '); lucFranjas.f = Math.max(lucFranjas.f, +c[0] || 0, hasta(Math.max(...N.map(n => n.f)))); lucFranjas.p = Math.max(lucFranjas.p, +c[1] || 0, hasta(Math.max(...N.map(n => n.p))));
  return i => { const n = N[i], fs = sombra && lucFranjas.f ? Math.max(0, 2 - n.s) : 0; for (const [k, C, q] of [['foco', THREE.SpotLight, lucFranjas.f - n.f], ['punto', THREE.PointLight, lucFranjas.p - n.p]]) { const r = rellenoLuz[k]; while (r.length < q) { const l = new C(0, 0, 0.1); l.position.set(0, -50, 0); l.userData.relleno = true; if (l.shadow) l.shadow.mapSize.set(64, 64); scene.add(l); r.push(l); } r.forEach((l, j) => { l.visible = j < q; if (l.isSpotLight) l.castShadow = j < fs; }); } };
}
// Los sombreadores que falten se preparan todos a la vez y sin parar la página: hasta que estén (como mucho 20 s) no se dibuja, pero los botones responden.
let preparando = 0, nPrep = 0;
function preparaTardios() {      // solo los materiales que aún no tienen sombreador, de uno en uno
  const l = []; scene.traverse(o => { if ((o.isMesh || o.isPoints || o.isSprite) && o.material) for (const m of [].concat(o.material)) if (!l.some(q => q.m === m) && !renderer.properties.get(m).currentProgram) l.push({ o, m }); });
  const n = nPrep, uno = () => { const q = l.shift(); if (!q || n !== nPrep || preparando) return; const k = q.o.children; q.o.children = []; try { compilaTodo(q.o).catch(() => 0); } finally { q.o.children = k; } setTimeout(uno, 60); }; uno();
}
// Lo que llega a media escena (el modelo de un coche que acaba de bajar, su conductor…) no se dibuja hasta que sus sombreadores están: dibujarlo antes paraba la página más de un segundo.
let hayNuevos = true; { const mete = THREE.Object3D.prototype.add; THREE.Object3D.prototype.add = function (...a) { hayNuevos = true; return mete.apply(this, a); };
  Object.defineProperty(THREE.Material.prototype, 'needsUpdate', { configurable: true, set(v) { if (v === true) { this.version++; hayNuevos = true; } } }); }      // también los que cambian después de dibujados (les llega su textura)
// ambiente.js prepara para la nieve lo que va llegando una vez por segundo y en pleno dibujo, y eso rehacía sus sombreadores con la página parada: aquí se adelanta.
const vistePronto = () => { for (const o of scene.children) if (o.userData.actor == null && !o.isLight) visteNieve(o); };
const esperan = new Set(), hechos = new WeakMap();
function esperaNuevos() {
  if (!hayNuevos) return; vistePronto(); hayNuevos = false; const l = [];
  scene.traverseVisible(o => { if ((o.isMesh || o.isPoints || o.isSprite) && o.material && !esperan.has(o) && [].concat(o.material).some(m => { if (!m.visible) return false; const q = renderer.properties.get(m); return !q.currentProgram || (q.__version !== m.version && hechos.get(m) !== m.version); })) l.push(o); });
  if (!l.length) return; const suelto = new THREE.Group(); suelto.children = l;      // en un grupo de mentira, para mandarlos compilar de una vez sin sacarlos de su sitio
  const k = renderer.info.programs.length; renderer.setRenderTarget(E.nivel > 0 ? amb.comp.readBuffer : null); try { renderer.compile(suelto, cam, scene); } finally { renderer.setRenderTarget(null); }
  for (const o of l) for (const m of [].concat(o.material)) hechos.set(m, m.version);
  const faltan = renderer.info.programs.slice(k).filter(p => !p.isReady()); fijaProgramas(); if (!faltan.length) return;
  if (suelo && l.some(o => { for (let x = o; x; x = x.parent) if (x === suelo.grupo) return true; return false; })) { preparaDibujo(); return; }      // si lo que falta es la calle, se deja la imagen anterior con el aviso: sin ella el coche salía sobre la hierba
  const mascaras = l.map(o => o.layers.mask), t0 = performance.now(); for (const o of l) { esperan.add(o); o.layers.mask = 0; }
  const mira = () => { if (performance.now() - t0 < 8000 && !faltan.every(p => p.isReady())) { setTimeout(mira, 30); return; } l.forEach((o, i) => { o.layers.mask = mascaras[i]; esperan.delete(o); }); amb.sombras(4); }; mira();
}
function preparaDibujo() {
  const n = ++nPrep, fin = () => { if (preparando === n) { preparando = 0; $('#prepara').hidden = true; setTimeout(podaSuelos, 1500); } }; preparando = n; setTimeout(fin, 20000);
  for (const ms of [2500, 6000]) setTimeout(() => { if (nPrep === n && !preparando) preparaTardios(); }, ms);      // lo que llega más tarde y aún no se ve (quien sale andando a media escena): preparado antes de que aparezca
  setTimeout(() => { if (preparando === n) $('#prepara').hidden = false; }, 500);
  const s = suelo, t0 = performance.now(), v0 = pinta.vez, compila = () => {
    if (preparando === n) { vistePronto(); cuentaLuces(); const con = clvLuces, luna = conCristal(E.esc) ? preparaLuna() : 0;      // si la escena va de la luna del coche, no se enseña hasta que la luna esté lista
      Promise.all([compilaTodo(scene), luna]).then(() => { if (preparando === n && clvLuces !== con) compila(); else fin(); }, fin); }      // con las luces de esta escena ya contadas; si han cambiado mientras tanto, otra vez: si no, se rehacía todo al dibujar
  };
  // con las texturas ya puestas se compila una sola vez; si tardan en bajar, se dibuja sin ellas
  const mira = () => { if (pinta.vez === v0 && performance.now() - t0 < 300) { setTimeout(mira, 25); return; } const m = s && s.grupo.userData.info && s.grupo.userData.info.ms; if (!m || m.texturas != null || performance.now() - t0 > 1200) compila(); else setTimeout(mira, 25); }; setTimeout(mira, 0);
}

// Retrovisores (retrovisor.js): el reflejo va siempre en el cristal del coche; «Espejos en pantalla» (E.espPan) lo saca además en recuadros
const NOMBRE_ESPEJO = { izq: 'Retrovisor izquierdo', der: 'Retrovisor derecho', int: 'Retrovisor interior' };
const retrov = creaRetrovisores({ renderer, scene, alTocar: n => ponEspejo(n), contenedor: $('#rotulos'), nombres: NOMBRE_ESPEJO }), ESPEJOS = retrov.S;

let suelo = null, extras = null, piezas = null, clicSenal = null;
const veh = {};          // id → { v (creaVehiculo), tipo, halo, haloRem, nombre }
const grupoRutas = new THREE.Group(); scene.add(grupoRutas);
const grupoFotos = new THREE.Group(); scene.add(grupoFotos);
const grupoFrenos = new THREE.Group(); scene.add(grupoFrenos);
const zonasDe = {};      // id → { malla, tipo, cx, cy, n, col, fade, sec, clave }
const golpe = document.createElement('div'); golpe.className = 'golpe'; golpe.textContent = '¡Golpe!'; golpe.style.display = 'none'; $('#rotulos').appendChild(golpe);
const rotulo = (clase, txt) => { const d = document.createElement('div'); d.className = clase; d.innerHTML = txt || ''; d.style.display = 'none'; $('#rotulos').appendChild(d); return d; };
// pone un rótulo de pantalla sobre un punto de la escena
const v3 = new THREE.Vector3();
function cuelga(d, x, y, z) {
  v3.set(x, y, z).project(cam);
  if (v3.z > 1 || Math.abs(v3.x) > 1.08 || Math.abs(v3.y) > 1.08) { d.style.display = 'none'; d._ya = false; return; }
  const xP = (v3.x + 1) / 2 * innerWidth, yP = (1 - v3.y) / 2 * innerHeight; if (retrov.tapado(xP, yP)) { d.style.display = 'none'; d._ya = false; return; }
  cola.push({ d, x: xP, y: yP });
}
// Los rótulos no se pisan. Se colocan por importancia (golpe, frenazo, medidas y el vehículo elegido, los demás nombres, las capturas) y el que choca con otro
// ya puesto se aparta en vertical, con una línea fina hasta su sitio. El de «¡Golpe!» va siempre por encima del punto, para que se vea dónde ha sido.
// Desde poco antes del golpe, el sitio donde ocurre se deja libre (veda[0]), y el rótulo del frenazo, que es el más grande, tampoco tapa a los que se dan (el resto de «veda»).
let cola = [], nRot = 0, veda = [];
const bordes = { s: 0, b: 0, n: 0 };      // hasta dónde llegan las barras de arriba y de abajo; se mira de vez en cuando
function ponVeda(estados) {
  veda = []; const c = E.choque && E.t >= E.choque.t - 1.2 ? E.choque : null, F = E.frenos.filter(f => E.t >= f.t0).map(f => f.id); if (!c && !F.length) return;      // el del frenazo, además, no se pone encima de quien frena, del elegido ni de quien va a pie
  const px = (x, y, z) => { v3.set(x, y, z).project(cam); return v3.z > 1 ? null : [(v3.x + 1) / 2 * innerWidth, (1 - v3.y) / 2 * innerHeight]; }, p = c && px(c.x, 0.7 + alto(c.x, c.y), -c.y);
  veda.push(p ? { x: p[0] - 32, y: p[1] - 26, w: 64, h: 52 } : { x: -9, y: -9, w: 0, h: 0 });
  for (const a of E.sim.actores) if ((c && (a.d.id === c.id || a.d.id === c.con)) || a.d.id === E.sel || F.includes(a.d.id) || a.T.L < 2.3) for (const r of rects(a.d.tipo, estados[a.d.id])) {
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, mal = false; const y = alto(r.x, r.y), s = Math.cos(r.h), n = Math.sin(r.h);
    for (const u of [-0.5, 0.5]) for (const w of [-0.5, 0.5]) for (const h of [0, a.T.alto ? 2.6 : 1.4]) { const q = px(r.x + r.L * u * s - r.W * w * n, y + h, -(r.y + r.L * u * n + r.W * w * s)); if (!q) { mal = true; continue; } x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); }
    if (mal) continue; const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, w = Math.min(x1 - x0, 260), h = Math.min(y1 - y0, 170); veda.push({ x: cx - w / 2, y: cy - h / 2, w, h });
  }
}
const ordenRot = d => (d === golpe ? 0 : d.classList.contains('freno') ? 1 : d.classList.contains('foto') ? 4 : d.classList.contains('regla') || d.dataset.sel ? 2 : 3);
function colocaRotulos() {
  for (const q of cola) { q.d.style.display = 'block'; q.o = ordenRot(q.d); if (!q.d._n) q.d._n = ++nRot; }
  if (bordes.n-- <= 0) { bordes.n = 15; const a = $('#arriba').getBoundingClientRect(), b = $('#abajo').getBoundingClientRect(); bordes.s = a.height ? a.bottom : 0; bordes.b = b.height ? b.top : innerHeight; }
  const corto = E.play || $('#rotulos').classList.contains('enGolpe'); if (corto !== colocaRotulos.corto) { colocaRotulos.corto = corto; $('#rotulos').classList.toggle('corto', corto); }      // en marcha y en el golpe, el del frenazo va sin la letra pequeña
  for (const q of cola) { const k = q.d.className + corto + q.d.textContent; if (q.d._k !== k) { q.d._k = k; q.d._w = q.d.offsetWidth; q.d._h = q.d.offsetHeight; } q.w = q.d._w; q.h = q.d._h; }      // solo se mide si ha cambiado el texto
  cola.sort((a, b) => a.o - b.o || a.d._n - b.d._n); const ya = [], G = 3;
  for (const q of cola) {
    const { d, w, h } = q, x0 = q.x - w / 2, y0 = d !== golpe ? q.y - h : q.y - h - 34 < bordes.s && q.y > bordes.s - 20 ? Math.max(q.y, bordes.s) + 30 : q.y - h - 34, ve = d === golpe ? [] : q.o === 1 ? veda : veda.slice(0, 1), choca = y => [...ve, ...ya].find(c => x0 < c.x + c.w + G && x0 + w + G > c.x && y < c.y + c.h + G && y + h + G > c.y);
    let arr = y0, aba = y0, c, i = 0; while ((c = choca(arr)) && i++ < 20) arr = c.y - h - G; i = 0; while ((c = choca(aba)) && i++ < 20) aba = c.y + c.h + G;
    const baja = (aba - y0) * (d._lado > 0 ? 1 : 1.8) < (y0 - arr) * (d._lado < 0 ? 1 : 1.2) || arr < bordes.s, y = baja ? aba : arr; d._lado = y === y0 ? 0 : baja ? 1 : -1;
    const dy = y - y0; d._dy = d._ya ? d._dy + (dy - d._dy) * 0.3 : dy; if (Math.abs(dy - d._dy) < 0.5) d._dy = dy; d._ya = true;      // se aparta deprisa, pero sin saltos
    if (q.o === 3 && Math.abs(dy) > 80) { d.style.display = 'none'; continue; }      // tan lejos de su vehículo, un nombre confunde: mejor no ponerlo
    ya.push({ x: x0, y, w, h }); const hilo = Math.round(q.y - (y0 + d._dy) - h);
    d.style.transform = `translate(${x0.toFixed(1)}px, ${(y0 + d._dy).toFixed(1)}px)`; d.style.setProperty('--hilo', (hilo > 7 ? hilo : 0) + 'px'); if (d === golpe) d.style.setProperty('--hiloA', Math.max(0, Math.round(y0 + d._dy - q.y)) + 'px');
  }
  cola = [];
}

// ---------- Ambiente ----------
// La hora (día, atardecer, noche) por un lado y el tiempo (lluvia, granizo, niebla, nieve, de 0 a 1) por otro. Solo cambia lo que se ve: la simulación no se entera.
amb.alCambiar = () => { ponNoche(amb.datos.noche); if (VEH.ponBruma) VEH.ponBruma(amb.datos.bruma); if (suelo && suelo.ponAmbiente) suelo.ponAmbiente(...amb.paraSuelo()); };
amb.altoDe = (x, z) => alto(x, -z);
function ponAmbiente(a) {      // a: 'dia', 'noche', 'lluvia' (de día)… o { hora, tiempo }
  const q = amb.entiende(a) || amb.entiende('dia'), pide = E.esc && amb.entiende(E.esc.ambiente);
  Object.assign(E, q, { amb: nombreCorto(q) }); amb.pon(q, undefined, pide && pide.hora === q.hora ? E.esc.solAz : undefined);
  marcaBotones(); firmePropio(true);
}
// En un caso propio el tiempo no es solo un dibujo: con lluvia, nieve o hielo se frena peor (FRENO de cruces.js, FIRMES de tramos.js). Si se cambia aquí, se vuelve a calcular.
// En las demás escenas manda su suelo mientras no se toque el tiempo; si se cambia, se frena según lo que llueva, nieve o granice (agarre.js).
const agarreHoy = () => { const e = E.esc; if (!e || e.propio) return null; const v = e.variantes[E.iVar] || {}, q = amb.entiende(e.ambiente), f = (v.cond || {}).firme || (e.via || {}).firme || e.firme || ((e.cruce || {}).mojado ? 'mojado' : ''); return agarreCambiado(E.tiempo, q ? q.tiempo : null, f); };
const escHoy = () => { const m = agarreHoy(); return m ? { ...E.esc, agarre: m } : E.esc; };
let esperaSuelo = 0;
function pintaSuelo() {
  const e = E.esc, m = e && E.sim ? E.sim.agarre || null : null, d = $('#sueloDice'); if (!d) return; const x = agarreCon(E.tiempo), n = v => Math.round(metrosFreno(v, m || x));
  d.textContent = m || x < 0.7 ? `${nombreSuelo(m || x)}: a 50 km/h, ${n(50)} m de frenada (en seco, ${Math.round(metrosFreno(50, 0.75))}); a 90, ${n(90)} m (en seco, ${Math.round(metrosFreno(90, 0.75))}). Sin contar la reacción.` : 'Suelo seco. Sube la lluvia o la nieve y verás que se tarda más en frenar.';
  const s = $('#avisoSuelo'); s.hidden = !m; if (m) s.textContent = m < 0.75 ? `${nombreSuelo(m)}: frena ${Math.round((1 - Math.min(7.5, m * 9.81) / 7.36) * 100)} % menos que en seco` : 'Suelo seco: frena mejor que como venía el caso';
}
function sueloDelTiempo() {      // al mover el deslizador se espera un momento y se vuelve a calcular en el mismo segundo
  clearTimeout(esperaSuelo); esperaSuelo = setTimeout(() => { if (!E.sim || E.simDe !== E.esc || E.esc.propio) { pintaSuelo(); return; } if ((agarreHoy() || 0) !== (E.sim.agarre || 0)) { calcula(); montaResultado(); ultRot = null; otroGuion(); } pintaSuelo(); }, 220);
}
function firmePropio(rehaz) {
  if (rehaz) sueloDelTiempo();
  const e = E.esc; if (!e || !e.propio || (rehaz && E.simDe !== e)) return; const T = E.tiempo, f = e.suelo === 'hielo' ? 'hielo' : T.nieve > 0.2 ? 'nieve' : T.lluvia > 0.2 || T.granizo > 0.2 ? 'mojado' : '';
  if (f !== (e.firme || '')) { e.firme = f; if (rehaz) { calcula(); montaResultado(); } }
}
const ponHora = h => ponAmbiente({ hora: h, tiempo: E.tiempo });
function ponTiempo(t) { if (!amb.tiempo(t)) return; const q = amb.puesto; E.tiempo = q.tiempo; E.amb = nombreCorto(q); marcaBotones(); firmePropio(true); }      // solo cantidades: ponTiempo({ lluvia: 0.8 }); en vivo, sin parar nada
const tiempoSuyo = () => { const q = E.esc && amb.entiende(E.esc.ambiente); ponTiempo({ lluvia: 0, granizo: 0, niebla: 0, nieve: 0, ...(q ? q.tiempo : null) }); };      // el tiempo con el que está pensado el caso
const despeja = () => ponTiempo({ lluvia: 0, granizo: 0, niebla: 0, nieve: 0 });
// Al tocar el nombre de un tiempo: solo ese, en su cantidad de costumbre; otra vez, se quita. Para mezclar varios están los deslizadores.
function alternaTiempo(k) { const solo = E.tiempo[k] > 0 && TIEMPOS.every(q => q === k || !E.tiempo[q]); ponTiempo(Object.fromEntries(TIEMPOS.map(q => [q, q === k && !solo ? 0.6 : 0]))); }
// Sombra de los rincones (oclusion.js). En un teléfono viene quitada, porque le cuesta; se recuerda lo elegido.
function ponOclusion(si, guarda = true) { E.oclusion = !!si; amb.oclusion(E.oclusion); if (guarda) try { localStorage.setItem('autoescuela-oclusion', si ? '1' : '0'); } catch (e) { /* sin almacén */ } marcaBotones(); }
function ponAjuste(k, v) { if (k in amb.aj && isFinite(v)) { amb.ajusta({ [k]: +v }); pintaAjustes(); } }
function ajustesCero() { amb.ajusta({ brillo: 1, niebla: 1, farolas: 1, sol: 1 }); pintaAjustes(); }
function pintaAjustes() { document.querySelectorAll('#ajustes input').forEach(i => { if (document.activeElement !== i) i.value = amb.aj[i.dataset.k]; const o = i.parentElement.querySelector('output'); if (o) o.textContent = Math.round(amb.aj[i.dataset.k] * 100) + ' %'; }); }

// ---------- Zonas de visión (malla en abanico centrada en el ojo del conductor; una por vehículo que las tenga encendidas) ----------
const COL = { directo: [0.24, 0.78, 0.39, 0.12], espejo: [0.27, 0.55, 1.0, 0.3], ciego: [0.94, 0.24, 0.24, 0.32], tapado: [0.59, 0.59, 0.63, 0.36] };
function quitaZonas(id) { const z = zonasDe[id]; if (!z) return; scene.remove(z.malla); z.malla.geometry.dispose(); z.malla.material.dispose(); delete zonasDe[id]; }
function creaZonas(id, tipo) {
  quitaZonas(id);
  const V = VISION[tipo], T = TIPOS[tipo], nA = 300, nR = 34, r0 = 0.5, k = 1.14;
  const n = nA * nR, pos = new Float32Array(n * 18), col = new Float32Array(n * 24), cx = new Float32Array(n), cy = new Float32Array(n), fade = new Float32Array(n), sec = new Uint8Array(n);
  let c = 0;
  for (let i = 0; i < nR; i++) {
    const ra = r0 * k ** i, rb = r0 * k ** (i + 1), rm = (ra + rb) / 2;
    for (let j = 0; j < nA; j++) {
      const a0 = (j / nA) * 2 * Math.PI - Math.PI, a1 = ((j + 1) / nA) * 2 * Math.PI - Math.PI, am = (a0 + a1) / 2;
      const P = (r, a) => [V.ojo[0] + r * Math.cos(a), V.ojo[1] + r * Math.sin(a)];
      const q = [P(ra, a0), P(rb, a0), P(rb, a1), P(ra, a0), P(rb, a1), P(ra, a1)];
      for (let m = 0; m < 6; m++) { pos[c * 18 + m * 3] = q[m][0]; pos[c * 18 + m * 3 + 1] = 0; pos[c * 18 + m * 3 + 2] = -q[m][1]; }
      const [x, y] = P(rm, am); cx[c] = x; cy[c] = y;
      const dentro = Math.abs(x) < T.L / 2 + 0.05 && Math.abs(y) < T.W / 2 + 0.05;
      fade[c] = dentro ? 0 : Math.max(0, 1 - (rm / 44) ** 2.2);
      sec[c] = Math.abs(am) < 45 * RAD ? 0 : Math.abs(am) < 135 * RAD ? 1 : 2;   // sector: delante, lados o detrás
      c++;
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 4));
  const malla = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  // en la acera, que está más alta, las zonas quedaban tapadas: se acercan un poco a la cámara sin moverse de sitio en la pantalla
  malla.material.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nmvPosition.xyz *= 1.0 - 0.11 / max( 0.5, cameraPosition.y - ( modelMatrix * vec4( transformed, 1.0 ) ).y ); gl_Position = projectionMatrix * mvPosition;'); };
  malla.renderOrder = 3; malla.frustumCulled = false; scene.add(malla);
  return (zonasDe[id] = { malla, tipo, cx, cy, n, col, fade, sec, clave: '' });
}
function pintaZonas(a, eo, tapan, clave) {
  let z = zonasDe[a.d.id]; if (!z || z.tipo !== a.d.tipo) z = creaZonas(a.d.id, a.d.tipo);
  z.malla.position.set(eo.x, 0.06 + (eo.z ?? alto(eo.x, eo.y)), -eo.y); z.malla.rotation.set(0, eo.h, eo.cz ?? cuesta(eo.x, eo.y, eo.h));      // en una cuesta, inclinada como el vehículo: vale cerca de él
  if (z.clave === clave) return;      // nada ha cambiado desde la última vez: no se recalcula
  const ya = performance.now(); if (E.play && z.simN === E.simN && ya - z.hecho < 40) return;      // en marcha, 25 veces por segundo bastan (la malla ya va con el vehículo)
  z.hecho = ya; z.simN = E.simN; z.clave = clave;
  const d = D(a.d.id), ve = [d.zDel, d.zLat, d.zTras], c = Math.cos(eo.h), s = Math.sin(eo.h), col = z.col;
  for (let i = 0; i < z.n; i++) {
    let alfa = 0, k = COL.directo;
    if (z.fade[i] > 0 && ve[z.sec[i]]) {
      const x = eo.x + z.cx[i] * c - z.cy[i] * s, y = eo.y + z.cx[i] * s + z.cy[i] * c;
      k = COL[queVe(a.d.tipo, eo, x, y, tapan).z]; alfa = k[3] * z.fade[i];
    }
    for (let m = 0; m < 6; m++) { const o = i * 24 + m * 4; col[o] = k[0]; col[o + 1] = k[1]; col[o + 2] = k[2]; col[o + 3] = alfa; }
  }
  z.malla.geometry.attributes.color.needsUpdate = true;
}

// ¿Cómo ve el conductor de "a" al vehículo "b"?
function comoVe(a, ea, b, eb, estados) {
  const tapan = [];
  for (const o of E.sim.actores) {
    if (o === b) continue;
    const eo = estados[o.d.id];
    if (o === a) { if (eo.rem) tapan.push({ x: eo.rem[0], y: eo.rem[1], h: eo.rem[2], L: o.T.rem.L, W: o.T.rem.W, de: 'su propio remolque' }); if (eo.rem && eo.rem.rem) tapan.push({ x: eo.rem.rem[0], y: eo.rem.rem[1], h: eo.rem.rem[2], L: o.T.rem.rem.L, W: o.T.rem.rem.W, de: 'su propio remolque' }); continue; }
    if (o.T.alto) for (const R of rects(o.d.tipo, eo)) tapan.push({ ...R, de: nombreDe(o) });
  }
  const n = { directo: 0, espejo: 0, ciego: 0, tapado: 0 }, porque = { pilar: 0, cerca: 0, angulo: 0 }; let via = '', tapa = '', tot = 0;
  for (const R of rects(b.d.tipo, eb)) {
    const c = Math.cos(R.h), s = Math.sin(R.h);
    for (const ux of [-0.9, 0, 0.9]) for (const uy of [-0.9, 0, 0.9]) {
      const x = R.x + c * ux * R.L / 2 - s * uy * R.W / 2, y = R.y + s * ux * R.L / 2 + c * uy * R.W / 2;
      const r = queVe(a.d.tipo, ea, x, y, tapan); n[r.z]++; tot++;
      if (r.z === 'espejo') via = r.via; if (r.z === 'tapado') tapa = r.via; if (r.z === 'ciego') porque[r.via]++;
    }
  }
  if (n.directo >= tot * 0.5) return { z: 'directo', txt: 'lo ve' };
  if (n.directo > 0) return { z: 'parte', txt: 'lo ve solo en parte' };
  if (n.espejo > 0) return { z: 'espejo', txt: 'solo por el ' + NOMBRE_ESPEJO[via].toLowerCase() };
  if (n.tapado > 0) return { z: 'tapado', txt: 'no lo ve: se lo tapa ' + tapa };
  if (porque.pilar >= porque.angulo && porque.pilar >= porque.cerca) return { z: 'ciego', txt: 'NO lo ve: se lo tapa el pilar del parabrisas' };
  if (porque.cerca > porque.angulo) return { z: 'ciego', txt: 'NO lo ve: lo tiene pegado, por debajo de su vista' };
  return { z: 'ciego', txt: 'NO lo ve: ángulo muerto' };
}
const COLHALO = { directo: 0x3cc864, parte: 0xc8c83c, espejo: 0x468cff, ciego: 0xf03c3c, tapado: 0x9696a0 };

// ---------- Cintas pintadas en el suelo: recorridos, marcas de frenazo y reglas ----------
// Altura de la calzada en un punto de la simulación (solo cambia en los tramos con cuesta). En metros de three: altoZ(x, z).
const alto = (x, y, h) => (E.sim && E.sim.g.altura ? E.sim.g.altura(x, y, h) || 0 : 0), altoZ = (x, z) => alto(x, -z), cuesta = (x, y, h) => (E.sim && E.sim.g.cabeceoEn ? E.sim.g.cabeceoEn(x, y, h) || 0 : 0);
const altoCam = (x, y, h) => (E.sim && (E.sim.g.tipo === 'tramo' || (E.sim.g.bajo && alto(x, y, h) < 0)) ? alto(x, y, h) : 0);      // para la cámara: en los cruces «altura» es solo el bordillo, y no debe dar un salto al pisarlo
const hex = c => '#' + c.toString(16).padStart(6, '0');
function vacia(g) { while (g.children.length) { const o = g.children.pop(); o.traverse(x => { if (x.geometry) x.geometry.dispose(); if (x.material) x.material.dispose(); }); } }
const matSuelo = (color, op, orden) => { const m = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: op, depthWrite: false, fog: false, toneMapped: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4 - orden, polygonOffsetUnits: -4 - orden }); return m; };
// Cinta a lo largo de una lista de puntos [x, y(sim), rumbo]: ancho w, desplazada "lado" metros a la izquierda. Los triángulos van en orden, para poder enseñar solo el principio.
function geoCinta(pts, w, lado = 0, sube = 0.09) {
  const n = pts.length, p = new Float32Array(n * 6), ix = [];
  for (let i = 0; i < n; i++) {
    const [x, y, h] = pts[i], nx = -Math.sin(h), ny = Math.cos(h);
    const y0 = sube + (pts[i][3] ?? alto(x, y)); p[i * 6] = x + nx * (lado + w / 2); p[i * 6 + 1] = y0; p[i * 6 + 2] = -(y + ny * (lado + w / 2));
    p[i * 6 + 3] = x + nx * (lado - w / 2); p[i * 6 + 4] = y0; p[i * 6 + 5] = -(y + ny * (lado - w / 2));
    if (i) { const a = (i - 1) * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setIndex(ix); return g;
}
// El recorrido de un vehículo: una cinta de su color con borde oscuro y puntas de flecha blancas cada pocos metros. No se pierde de vista y no tapa.
function creaRuta(a) {
  const ru = a.ru, pts = []; for (let i = 0; i < ru.nS; i += 2) pts.push(ru.Z ? [ru.X[i], ru.Y[i], ru.H[i], ru.Z[i]] : [ru.X[i], ru.Y[i], ru.H[i]]);
  const g = new THREE.Group(); g.userData.id = a.d.id;
  const borde = new THREE.Mesh(geoCinta(pts, 0.62, 0, 0.085), matSuelo(0x0b0d10, 0.55, 0)); borde.renderOrder = 4;
  const cinta = new THREE.Mesh(geoCinta(pts, 0.36, 0, 0.09), matSuelo(a.d.color, 0.95, 1)); cinta.renderOrder = 5;
  // puntas de flecha: un triángulo cada 7 m, mirando hacia donde va
  const fl = [], cada = Math.max(2, Math.round(7 / ru.ds));
  for (let i = cada; i < ru.nS - 2; i += cada) {
    const x = ru.X[i], y = ru.Y[i], h = ru.H[i], c = Math.cos(h), s = Math.sin(h), q = 0.1 + (ru.Z ? ru.Z[i] : alto(x, y));
    fl.push(x + c * 0.75, q, -(y + s * 0.75), x - c * 0.45 - s * 0.6, q, -(y - s * 0.45 + c * 0.6), x - c * 0.45 + s * 0.6, q, -(y - s * 0.45 - c * 0.6));
  }
  const gf = new THREE.BufferGeometry(); gf.setAttribute('position', new THREE.BufferAttribute(new Float32Array(fl), 3));
  const flechas = new THREE.Mesh(gf, matSuelo(0xffffff, 0.95, 2)); flechas.renderOrder = 6;
  for (const m of [borde, cinta, flechas]) { m.frustumCulled = false; m.raycast = () => {}; g.add(m); }
  return g;
}
// Marcas de frenazo: dónde frena a fondo cada vehículo (lo dice la simulación) → dos rodadas oscuras que se van pintando, humo y los metros.
const MU = { seco: 0.75, mojado: 0.45 };      // rozamiento orientativo neumático-asfalto
const parada = (kmh, mu) => (kmh / 3.6) ** 2 / (2 * mu * 9.81);   // metros para parar del todo frenando a fondo (sin contar el tiempo de reacción)
function creaFrenos() {
  for (const f of E.frenos) f.rot.remove(); E.frenos = []; vacia(grupoFrenos);
  const sim = E.sim;
  for (const a of sim.actores) {
    if (!a.V || !a.S || a.fis) continue;      // si resbala, sus huellas y su humo son los de piezas_derrapes.js, por donde pasa de verdad
    let k0 = -1;
    for (let k = 0; k < sim.nT; k++) {
      const dec = k < sim.nT - 1 ? (a.V[k] - a.V[k + 1]) / DT : 0, fuerte = dec > (k0 < 0 ? 4.4 : 4) && dec < 15 && a.V[k] > 0.8;      // frena a fondo (el parón del golpe no cuenta)
      if (fuerte && k0 < 0) k0 = k;
      if (k0 >= 0 && (!fuerte || k === sim.nT - 1)) {
        if (k - k0 >= 2 && a.S[k] - a.S[k0] > 0.4) {
          const eje = a.T.L * 0.3, sIni = a.S[k0] - eje, sFin = a.S[k] + eje, paso = 0.25, pts = [], p = [];
          for (let s = sIni; s <= sFin + 1e-6; s += paso) pts.push(pos(a.ru, s));
          for (let s = a.S[k0]; s <= a.S[k] + 1e-6; s += 1) { const q = pos(a.ru, s); p.push([+q[0].toFixed(2), +(-q[1]).toFixed(2)]); }
          const g = new THREE.Group(), tr = a.T.W / 2 - 0.24;
          for (const lado of [-tr, tr]) { const m = new THREE.Mesh(geoCinta(pts, 0.2, lado, 0.075), matSuelo(0x08080a, 0.7, 0)); m.material.toneMapped = true; m.material.fog = true; m.renderOrder = 2; m.frustumCulled = false; m.raycast = () => {}; g.add(m); }
          grupoFrenos.add(g);
          E.frenos.push({ a, id: a.d.id, t0: k0 * DT, t1: k * DT, s0: a.S[k0], s1: a.S[k], m: a.S[k] - a.S[k0], v0: a.V[k0] * 3.6, v1: Math.max(0, a.V[k]) * 3.6, g, sIni, paso, nSeg: pts.length - 1, p, rot: rotulo('medida freno') });
        }
        k0 = -1;
      }
    }
  }
}
// humo de los frenazos: unas bolas blandas que crecen y se apagan; salen del instante, así valen también parado y yendo hacia atrás
let texHumo = null; const humos = [];
function humo(i) {
  if (!texHumo) { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 2, 32, 32, 31); r.addColorStop(0, 'rgba(255,255,255,0.9)'); r.addColorStop(0.5, 'rgba(235,235,235,0.35)'); r.addColorStop(1, 'rgba(230,230,230,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); texHumo = new THREE.CanvasTexture(c); }
  while (humos.length <= i) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: texHumo, transparent: true, depthWrite: false, opacity: 0 })); s.visible = false; s.renderOrder = 7; s.raycast = () => {}; scene.add(s); humos.push(s); }
  return humos[i];
}
// Metros de frenada en la calzada (cuenta_metros.js): los de reacción y los de frenado. E.metros: 'no', 'si', 'comp' (con la otra versión, en gris al lado)
// o null (sin tocar: salen solos en las escenas que están hechas para medir).
let metros = [], metrosId = null;
const queMetros = () => E.metros || (varAhora().mide ? 'si' : 'no');
function montaMetros() {
  for (const m of metros) m.libera(); metros = []; metrosId = null; const b = $('#bMetros'), v = varAhora(), q = queMetros();
  const quien = v.mide ? v.mide.quien : E.frenos.length ? (E.frenos.find(f => f.id === (E.esc.yo || 'A')) || E.frenos[0]).id : null; let hay = false;
  if (quien) try {
    const m = creaCuentaMetros(E.sim, quien, THREE, { desde: v.mide && v.mide.desde, reac: v.mide && v.mide.reac }); hay = !!m.datos;
    if (!hay || q === 'no') m.libera(); else { metros.push(m); metrosId = quien; }
    if (hay && q === 'comp') { const w = E.esc.variantes.find(x => x !== v && !!x.ok !== !!v.ok); if (w) { const md = w.mide || v.mide, m2 = creaCuentaMetros(simula(E.esc, w), md ? md.quien : quien, THREE, { desde: md && md.desde, reac: md && md.reac, gris: true, junto: m.datos }); if (m2.datos) metros.push(m2); else m2.libera(); } }
  } catch (e) { console.warn('Metros de frenada:', e); }
  for (const m of metros) scene.add(m.grupo);
  b.hidden = !hay; b.classList.toggle('on', q !== 'no'); b.textContent = 'Metros de frenada: ' + { no: 'no', si: 'sí', comp: 'comparar' }[q];
}
function pintaFrenos(estados, t) {
  let nH = 0;
  for (const f of E.frenos) {
    const e = estados[f.id], ya = t >= f.t0, sAhora = Math.min(e.s, f.s1), eje = f.a.T.L * 0.3;
    const seg = ya ? lim(Math.ceil((sAhora + eje - f.sIni) / f.paso), 0, f.nSeg) : 0;
    for (const m of f.g.children) m.geometry.setDrawRange(0, seg * 6);
    f.g.visible = seg > 0;
    if (ya) {
      const hecho = Math.max(0, sAhora - f.s0), fin = t >= f.t1, q = pos(f.a.ru, f.s0 + hecho / 2);
      const txt = `<b>Frenazo: ${coma(hecho, 1)} m</b> · de ${Math.round(f.v0)} a ${Math.round(fin ? f.v1 : Math.abs(e.v) * 3.6)} km/h<small>Parar del todo desde ${Math.round(f.v0)} km/h frenando a fondo: unos ${coma(parada(f.v0, MU.seco), 1)} m en seco y ${coma(parada(f.v0, MU.mojado), 1)} m en mojado (orientativo)</small>`;
      if (f.txt !== txt) { f.txt = txt; f.rot.innerHTML = txt; }
      if (f.id === metrosId || hecho < 0.5 || sinChivatos()) f.rot.style.display = 'none'; else cuelga(f.rot, q[0], alto(q[0], q[1]) + 0.5, -q[1]);
    } else f.rot.style.display = 'none';
    if (t >= f.t0 && t <= f.t1 + 1) for (let j = 0; j < 12; j++) {
      const tb = Math.floor(t / 0.08) * 0.08 - j * 0.08; if (tb < f.t0 || tb > f.t1) continue;
      const edad = t - tb, eb = estado(E.sim, f.a, tb), c = Math.cos(eb.h), s = Math.sin(eb.h);
      for (const lado of [-1, 1]) {
        const sp = humo(nH++), x = eb.x - c * eje - s * lado * f.a.T.W * 0.4, y = eb.y - s * eje + c * lado * f.a.T.W * 0.4, tam = 0.6 + edad * 2.6;
        sp.visible = true; sp.position.set(x, alto(x, y) + 0.3 + edad * 0.9, -y); sp.scale.set(tam, tam, 1); sp.material.opacity = 0.34 * (1 - edad) ** 1.5 * (1 - 0.5 * amb.datos.noche);
      }
    }
  }
  for (let i = nH; i < humos.length; i++) humos[i].visible = false;
}
// La regla (regla.js): se crea más abajo, cuando ya está todo lo que necesita
let reglas = null; const ponRegla = (...a) => reglas.pon(...a), quitaRegla = i => reglas && reglas.quita(i), mide = si => reglas.mide(si);

// ---------- Capturas de momentos: copias translúcidas de los vehículos tal como estaban, para ver varios instantes a la vez ----------
function copia(obj, mat) {
  // three.js copia userData pasándolo a texto, y los espejos guardan ahí datos que se citan entre sí: se aparta mientras se copia
  const datos = []; obj.traverse(o => { datos.push([o, o.userData]); o.userData = {}; }); let c; try { c = obj.clone(true); } finally { for (const [o, u] of datos) o.userData = u; } const fuera = [];
  c.traverse(o => {
    if (!o.visible || o.isLight || o.isSprite || /^(haz|cono|espejo):|^foco$/.test(o.name) || (o.material && [].concat(o.material).some(m => m.blending === THREE.AdditiveBlending))) fuera.push(o);
    else if (o.isMesh) { o.material = mat; o.castShadow = false; o.receiveShadow = false; }
  });
  for (const o of fuera) o.removeFromParent();
  return c;
}
function foto() {
  if (E.fotos.some(f => Math.abs(f.t - E.t) < 0.05)) return;
  if (E.fotos.length >= 6) quitaFoto(0);
  const g = new THREE.Group(), rots = [], t = +E.t.toFixed(3);
  for (const a of E.sim.actores) {
    const o = veh[a.d.id], e = estado(E.sim, a, E.t), m = new THREE.MeshStandardMaterial({ color: a.d.color, transparent: true, opacity: 0.45, roughness: 0.55, metalness: 0 });
    o.v.grupo.updateMatrixWorld(true); g.add(copia(o.v.grupo, m)); if (o.v.remolque) { o.v.remolque.updateMatrixWorld(true); g.add(copia(o.v.remolque, m)); }
    const r = rotulo('nombre foto', nombreDe(a) + ' · ' + coma(t, 1) + ' s'); r.style.borderColor = hex(a.d.color); rots.push({ r, x: e.x, y: alto(e.x, e.y, e.h) + (a.T.alto ? 3.6 : 1.9), z: -e.y });
  }
  g.traverse(o => { o.userData.foto = t; });
  grupoFotos.add(g); E.fotos.push({ t, g, rots }); E.fotos.sort((a, b) => a.t - b.t); amb.sombras(4); montaFotos();
}
function quitaFoto(i) {
  const l = i < 0 ? E.fotos.splice(0) : E.fotos.splice(i, 1);
  for (const f of l) { grupoFotos.remove(f.g); const vistos = new Set(); f.g.traverse(x => { if (x.material && !vistos.has(x.material)) { vistos.add(x.material); x.material.dispose(); } }); for (const q of f.rots) q.r.remove(); }
  montaFotos();
}
function irFoto(i) { const f = E.fotos[i]; if (f) ir(f.t); }
function montaFotos() {
  $('#fotos').innerHTML = E.fotos.map((f, i) => `<span class="foto"><button data-i="${i}" title="Ir a ese momento">${coma(f.t, 1)} s</button><button data-q="${i}" title="Quitar esta captura">×</button></span>`).join('');
  document.querySelectorAll('#fotos [data-i]').forEach(b => b.onclick = () => irFoto(+b.dataset.i));
  document.querySelectorAll('#fotos [data-q]').forEach(b => b.onclick = () => quitaFoto(+b.dataset.q));
}

// ---------- Montar una escena ----------
function halo(L, W) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(L + 1.1, W + 1.1), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
  m.rotation.x = -Math.PI / 2; m.renderOrder = 4; const g = new THREE.Group(); g.add(m); g.userData.m = m; scene.add(g); return g;
}
const grupoDe = e => grupoMenu(e);
const nDe = e => ESCENAS.filter(x => grupoDe(x) === grupoDe(e)).indexOf(e) + 1;      // número de orden dentro de su grupo
const cortoDe = e => e.corto || e.titulo;
const ordenVar = e => e.variantes.map((v, i) => i).sort((a, b) => (e.variantes[b].ok ? 1 : 0) - (e.variantes[a].ok ? 1 : 0) || a - b);   // la bien hecha, siempre primero (a la izquierda)
function montaEscena(id, iVar = 0, conserva = false, encuadra = false) {      /* si se estaba conduciendo, se deja */ if (E.mundo) libre.suelta();      // encuadra: también entre «Bien» y «Mal» se vuelve a colocar la cámara (solo lo pide el vídeo)
  const esc0 = trae(id) || ESCENAS[0], esc = SIM.conCambio(esc0, esc0.variantes[Math.min(iVar, esc0.variantes.length - 1)]);      // una versión puede cambiar la señal o el semáforo del sitio (variante.cambia)
  const cambiaSuelo = !E.esc || claveSuelo(E.esc) !== claveSuelo(esc);
  guardaMarcas(); recon.suelta();
  const otra = !E.esc || E.esc.id !== esc.id, eraTramo = !!E.sim && E.sim.g.tipo === 'tramo';
  const quieta = !otra && (!cambiaSuelo || !!esc.base || !!E.esc.base) && !conserva && !encuadra, selAntes = E.sel;      // entre «Bien» y «Mal» no se toca la cámara: mismo sitio, mismo modo y mismo vehículo
  E.esc = esc; E.iVar = Math.min(iVar, esc.variantes.length - 1);
  if (otra) { E.marc = (E.marcDe[esc.id] || []).filter(isFinite); E.tramo = null; quitaRegla(-1); if (E.midiendo) mide(false); }
  if (!conserva) {
    E.desf = {}; E.t = E.tEnt = 0; E.play = false; E.parada = null; E.tramo = null; quitaFoto(-1);
    for (const i in E.de) { const d = E.de[i]; for (const k of SENALES) d[k] = false; if (otra) { d.alias = ''; d.zonas = false; d.zDel = d.zLat = d.zTras = true; d.auto = true; for (const k of LUCES) d[k] = false; } }      // el nombre puesto se queda entre «Bien» y «Mal»
    if (otra) E.zonasAMano = false;
  }
  if (cambiaSuelo) {
    fluidez.ms = 16; fluidez.espera = 240; fluidez.bien = 0;      // montar una escena va a tirones: no cuenta para la calidad
    if (suelo) { scene.remove(suelo.grupo); if (topeSuelos() < 2) { suelos.clear(); if (suelo.libera) suelo.libera(); } }
    const gS = geomDe(esc), s = suelo = traeSuelo(esc); scene.add(s.grupo); quietoDesde = performance.now();
    if (gS.tipo !== 'tramo') amb.centra(0, 0);
    amb.ponFarolas(s.grupo.userData.farolas || []);   // luz y cono de las farolas (solo de noche, al atardecer y con niebla)
    if (s.listo) s.listo.then(() => { s.estorbos = null; if (suelo === s) { amb.ponFarolas(s.grupo.userData.farolas || []); amb.sombras(90); if (!E.tocada && E.modo === 'libre') ponEncuadre('libre', false); else if (autoS && !E.tocada && E.modo === 'seguir') ladoAuto(false); } });      // ya están los árboles: puede que alguno tape
    amb.alCambiar(); amb.sombras(90);      // el suelo nuevo se entera de la hora y del tiempo
  }
  // Una escena puede pedir su ambiente (de noche…): se pone al entrar y al salir vuelve el que había.
  if (otra) { if (amb.entiende(esc.ambiente)) { if (E.ambAntes == null) E.ambAntes = { hora: E.hora, tiempo: { ...E.tiempo } }; ponAmbiente(esc.ambiente); } else if (E.ambAntes != null) { const a = E.ambAntes; E.ambAntes = null; ponAmbiente(a); } }
  if (otra) { if (conCristal(esc)) { if (E.cristalAntes === undefined) E.cristalAntes = E.cristalMano || null; E.cristalMano = null; } else if (E.cristalAntes !== undefined) { E.cristalMano = E.cristalAntes; E.cristalAntes = undefined; } }      // lo mismo con la luna del coche
  calcula();
  // esc.lado ('I', 'D', 'A', 'F'): la escena se abre siguiendo al protagonista desde ese lado, para que se vea bien en «Bien» y en «Mal» sin tocar la cámara (tijeras).
  // En una carretera los coches recorren cientos de metros: se abre siguiendo al protagonista por detrás (y al volver a un cruce o una glorieta, vista libre).
  if ((otra || cambiaSuelo) && !conserva && !enCabina()) { const tr = E.sim.g.tipo === 'tramo' || !!esc.senal || !!esc.lado; if (tr && (E.modo !== 'seguir' || (esc.lado && otra) || (E.ladoEsc && otra && E.lado === E.ladoEsc))) { E.sel = esc.yo || E.sel; ponLado(esc.lado || 'T', true); E.autoSeguir = true; } else if (!tr && (E.autoSeguir || eraTramo)) { const auto = E.autoSeguir; E.autoSeguir = false; if (E.modo !== 'seguir' || auto) { E.sel = esc.yo || E.sel; ponModo(E.modo === 'seguir' ? 'libre' : E.modo, true, true); } } }
  E.ladoEsc = esc.lado || null;      // el lado que puso la escena: al salir de ella se vuelve al automático, si nadie lo ha cambiado
  const l = ids(); let salta = otra;
  if (!l.includes(E.sel)) E.sel = esc.yo || l[0];
  if (!conserva && !quieta) { E.sel = esc.yo || l[0]; const p = posActor(E.sel).v; salta = cambiaSuelo || otra || p.distanceTo(ctl.target) > 25; if (E.modo === 'seguir' || enCabina()) ponModo(E.modo, true, salta); }      // si está lejos, la cámara va de golpe: arrastrarla cien metros deja la escena vacía un rato
  if (!E.zonasAMano && !alguno('zonas') && PAR.get('zonas') !== '0' && !esc.sinZonas) D(E.sel).zonas = true;      // de entrada, las zonas del protagonista
  if (E.para !== 'todos' && !l.includes(E.para)) E.para = 'todos';
  if (otra) E.avisoDentro = !!esc.desdeDentro && !enCabina();      // «Se entiende mejor desde dentro»: solo se propone
  if (otra) ventanas.deEscena(esc.ventana);      // la vista pequeña desde dentro que pide la escena; entre «Bien» y «Mal» no se toca
  if (otra) { const q = !!esc.testigo; if (q && E.cuadroAntes == null) { E.cuadroAntes = cuadro.abierto; if (!cuadro.abierto && !chico()) { cuadro.abre(true); colocaCuadro(); } } else if (!q && E.cuadroAntes != null) { if (!E.cuadroAntes && cuadro.abierto) cuadro.abre(false); E.cuadroAntes = null; } }      // en «Testigos y averías» se abre el cuadro para ver la luz; al salir, como estaba
  montaUI(); mideZona();
  // La cámara de entrada. En una escena nueva se calcula siempre; entre «Bien» y «Mal», solo si no se ha movido a mano.
  if (cambiaSuelo) preparaDibujo();
  if (otra || cambiaSuelo) { const s = enParis(); if (s || paris) traeParis().then(P => { if (P) P.pon(enParis()); }); }
  if (otra) { E.tocada = false; E.aparcada = false; }
  if (quieta) {
    if (E.modo === 'libre' || E.modo === 'planta') { E.aparcada = !E.tocada || !!E.aparcada; vuelo = null; enc = null; E.tocada = true; fueraDesde = 0; }      // la cámara se queda donde está; si nadie la ha tocado, vuelve a seguir la acción cuando esta se salga de la imagen (vuelveSola)
    else if (E.modo === 'seguir' && autoS) { autoS = null; vuelo = null; relTO.copy(relT); relO.copy(relS); }      // sigue al coche desde donde lo estaba mirando
    else if (enCabina() && E.sel !== selAntes) ponModo(E.modo, true);
    marcaBotones();
  } else if (!conserva && !E.tocada) { if (E.modo === 'libre' || E.modo === 'planta') ponModo(E.modo, true, cambiaSuelo); else if (E.modo === 'seguir' && E.sim.g.tipo === 'tramo' && ['T', E.ladoAuto].includes(E.lado)) ladoAuto(salta); }
  else if (!conserva && E.modo === 'libre' && posActor(E.sel).v.distanceTo(ctl.target) > 45) { E.tocada = false; if (E.sim.g.tipo === 'tramo') ladoAuto(true); else ponModo('libre', true, true); }      // se había movido la vista a mano y él empieza muy lejos de ahí
}
// Abrir una situación para verla: cerca de lo que pasa (entrada.js) y siguiendo ya al protagonista. Los juegos y el modo clase usan montaEscena y llevan sus propios tiempos.
function abreEscena(id, iVar = 0) {
  const antes = E.esc && E.esc.id; vistaLuz.deja(id); montaEscena(id, iVar); const otra = antes !== E.esc.id;
  E.t = E.tEnt = Math.min(entradaDe(trae(E.esc.id) || E.esc, E.iVar), E.sim.dur);
  if (otra && E.modo === 'planta') ponModo('planta', true, true);
  else if (otra && !enCabina()) { E.sel = E.esc.yo || E.sel; if (E.esc.lado) ponLado(E.esc.lado, true); else ladoAuto(true); E.autoSeguir = true; }
  vistaLuz.entra(); ultRot = null; marcaBotones();
  if (otra && E.esc.abierto && !PAR.has('quieta')) setTimeout(() => traeLibre().then(L => { if (L && E.esc.abierto && !E.mundo) L.empieza(); }), 0);      // el mundo abierto se abre ya conduciendo
}
// Los aparcados y los de la cola, que están de relleno, van sin nombre, salvo que se elijan o que el texto de ese momento hable de ellos (y entonces, solo el más cercano).
const relleno = new Map();
function buscaRelleno() {
  relleno.clear(); const s = E.sim, y = s.actores.find(a => a.d.id === E.esc.yo) || s.actores[0];
  for (const a of s.actores) {
    const n = a.d.nombre || a.d.id; if (a === y || (E.choque && (a.d.id === E.choque.id || a.d.id === E.choque.con)) || !/aparcad|^[A-Z]\d+$/i.test(n)) continue;
    const p = estado(s, a, 0); if (![0.3, 0.6, 1].every(k => { const q = estado(s, a, s.dur * k); return Math.hypot(q.x - p.x, q.y - p.y) < 0.5; })) continue;
    relleno.set(a, { n, x: p.x, y: p.y, yo: y });
  }
}
// En los casos que van de no ver (cristal sucio, sol…), desde dentro no se ponen los rótulos ni se pintan las zonas del suelo: chivarían a quien no se ve. Desde fuera, todo como siempre.
const sinChivatos = () => enCabina() && !!E.esc.desdeDentro && !E.esc.variantes.some(v => v.actores.some(a => a.sinEspejo));
// sinRotulo: { C: [2.5, 6.5] } en la escena o en la versión: entre esos segundos ese vehículo va sin nombre, para no delatar dónde está el que no se ve. El momento también puede ser 'C:suceso'.
const sinRotulo = (a, t) => { const q = ((E.esc.variantes[E.iVar] || {}).sinRotulo || E.esc.sinRotulo || {})[a.d.id], s = x => typeof x === 'number' ? x : (E.sim.eventos.find(e => `${e.id}:${e.tipo}` === x) || { t: Infinity }).t; return !!q && t >= s(q[0]) && t < s(q[1]); };
function callado(a) {
  if (sinChivatos()) return true;
  const r = relleno.get(a); if (!r || a.d.id === E.sel || D(a.d.id).alias) return false;
  const txt = ultRot ? ultRot.txt : ''; if (!(r.n.length > 3 ? txt.toLowerCase().includes(r.n.toLowerCase()) : new RegExp('\\b' + r.n + '\\b').test(txt))) return true;
  const e = estado(E.sim, r.yo, E.t), d = q => Math.hypot(q.x - e.x, q.y - e.y); for (const q of relleno.values()) if (q !== r && q.n === r.n && d(q) < d(r)) return true;
  return false;
}
const eligeV = creaElige({ VEH, permiso: () => PERM.permisoPuesto(), avisa: t => { console.warn(t); const n = $('#cocheNo'); n.textContent = t; n.hidden = false; setTimeout(() => { n.hidden = true; }, 9000); },
  alCambiar: esc => { if (esc && E.esc && (E.esc.base || E.esc).id === esc.id && E.sim) { const t = E.t, va = E.play; E.desf = {}; montaEscena(E.esc.id, E.iVar, true); E.t = Math.min(t, E.sim.dur); E.play = va; if (enCabina()) ponModo(E.modo, true); marcaBotones(); } else if (!esc && E.esc && $('#coches')) eligeV.tira($('#coches'), E.esc); } });
const varAhora = () => recon.variante(E.esc, E.iVar) || PERM.ahora(E.esc, E.iVar);      // la versión que se enseña, con el vehículo del permiso elegido
function calcula() {
  firmePropio(false); E.simDe = E.esc; const v = varAhora();
  { const q = escHoy(); E.sim = E.mundo ? E.mundo.sim : trasGolpe(simula(q, v, E.desf), q); E.sim.agarre = q.agarre || 0; } E.simN++; pintaSuelo();
  if (extras) { extras.libera(); extras = null; }
  if (E.esc.cruce) { try { extras = creaExtras(E.sim, E.esc, THREE); scene.add(extras.grupo); } catch (e) { console.warn('Marcas de la calle:', e); } }
  if (piezas) { piezas.libera(); piezas = null; }
  try { piezas = creaPiezas(E.sim, E.esc, v, THREE, VEH); if (piezas) scene.add(piezas.grupo); } catch (e) { console.warn('Piezas de la escena:', e); }
  ayudas.pon(E.sim, E.esc, v);
  if (suelo && suelo.ponSim) suelo.ponSim(E.sim, [extras && extras.grupo, piezas && piezas.grupo], estado);      // el campo con vida deja libre por donde va a pasar alguien
  if (v.finCon) { const f = E.sim.eventos.find(e => e.id === v.finCon && e.tipo === 'fuera'); if (f) E.sim.dur = Math.min(E.sim.dur, f.t + 3.5); } // la escena acaba cuando sale el protagonista
  E.t = Math.min(E.t, E.sim.dur); E.tramo = null;
  // vehículos
  const usados = new Set(), cuenta = {}, iEsc = ESCENAS.indexOf(E.esc.base || E.esc);
  for (const a of E.sim.actores) {
    // cada actor lleva siempre el mismo modelo en la misma escena (se reparten por orden, empezando en uno distinto según la escena)
    const lista = (VEH.MODELOS && VEH.MODELOS[a.d.tipo]) || [], k = cuenta[a.d.tipo] = (cuenta[a.d.tipo] ?? -1) + 1;
    const el = eligeV.para(E.esc, a.d), color = el ? el.color : a.d.color, modelo = el ? el.modelo : a.d.modelo || (VEH.modeloPara ? VEH.modeloPara(E.esc, a.d) : lista.length ? lista[(k + iEsc) % lista.length].clave : undefined);      // la versión buena y la mala, con el mismo coche
    const id = a.d.id, clave = a.d.tipo + ':' + color + ':' + modelo + (el ? ':' + el.id : '') + (a.d.sinEspejo ? ':sin ' + a.d.sinEspejo : '') + (a.d.faroFundido ? ':sin-' + a.d.faroFundido : ''); usados.add(id);
    if (veh[id] && veh[id].clave !== clave) quitaVeh(id);
    if (!veh[id]) {
      const o = creaVehiculo(a.d.tipo, color, { escuela: !!(el && el.escuela), chofer: [...a.d.id].reduce((s, c) => s + c.charCodeAt(0), 2) /* quien conduce, siempre el mismo */, modelo, maqueta: PAR.has('maqueta'), faroFundido: a.d.faroFundido });
      o.grupo.traverse(x => { x.userData.actor = id; }); scene.add(o.grupo);
      if (o.remolque) { o.remolque.traverse(x => { x.userData.actor = id; }); scene.add(o.remolque); }
      if (el && o.listo) o.listo.then(ok => { if (ok === false && veh[id] && veh[id].v === o) eligeV.falla(E.esc, el.id); }).catch(() => 0);
      if (o.listo) o.listo.then(() => { o.grupo.traverse(x => { x.userData.actor = id; }); if (o.remolque) o.remolque.traverse(x => { x.userData.actor = id; }); if (veh[id]) { veh[id].dentro = null; veh[id].luces = null; veh[id].cargado = true; if (veh[id].abo) { liberaAbolladura(veh[id].abo.lista); veh[id].abo = null; } } amb.sombras(60); }).catch(e => console.warn('modelo', e));
      const nombre = document.createElement('div'); nombre.className = 'nombre'; nombre.style.borderColor = hex(a.d.color); $('#rotulos').appendChild(nombre);
      veh[id] = { cargado: !o.listo, v: o, clave, tipo: a.d.tipo, halo: halo(a.T.L, a.T.W), haloRem: a.T.rem ? halo(a.T.rem.L, a.T.rem.W) : null, nombre };
    }
    veh[id].nombre.textContent = nombreDe(a);
  }
  for (const id of Object.keys(veh)) if (!usados.has(id)) quitaVeh(id);
  for (const id of Object.keys(zonasDe)) if (!usados.has(id)) quitaZonas(id);
  amb.sombras(30);
  // recorridos y marcas de frenazo
  vacia(grupoRutas); for (const a of E.sim.actores) grupoRutas.add(creaRuta(a));
  creaFrenos(); montaMetros();
  // rótulos de la escena
  const tx = v.textos || {}, R = [{ t: 0, txt: tx.inicio || '' }]; let hayChoque = false;
  for (const e of E.sim.eventos) {
    const k = e.id + ':' + e.tipo;
    if (tx[k] && e.t <= E.sim.dur) R.push({ t: e.t, txt: tx[k] });      // los sucesos de después de cortar la escena no cuentan: retrasaban el texto de despedida, que no llegaba a salir
    if (e.tipo === 'choque' && !hayChoque) { hayChoque = true; R.push({ t: e.t, txt: E.sim.agarre && E.sim.agarre < 0.7 && varAhora().ok !== false && !tx.choque ? 'Golpe. Con este suelo, a esa velocidad y a esa distancia ya no da tiempo.' : tx.choque || 'Golpe.', mal: true }); }
  }
  // Desde el golpe, cada texto está el tiempo de leerlo (15 letras por segundo y no menos de 2 s); si no cabe, la escena dura más: ya está todo parado.
  const lee = r => Math.max(2, r.txt.length / 15); R.sort((a, b) => a.t - b.t);
  for (let i = 1, ya = false; i < R.length; i++) { ya = ya || !!R[i - 1].mal; if (ya) R[i].t = Math.max(R[i].t, R[i - 1].t + lee(R[i - 1])); }
  // Antes del golpe, el que está puesto se queda lo justo para leerlo si el siguiente deja sitio; el del golpe espera como mucho 0,9 s (el cartel «¡Golpe!» no se mueve).
  for (let i = 1; i < R.length; i++) {
    const r = R[i], de = R[i - 1].t + Math.min(2.4, lee(R[i - 1])); if (R[i - 1].mal || r.t >= de) continue;
    const tope = r.mal ? r.t + 0.9 : Math.max(r.t, Math.min(de, (R[i + 1] ? R[i + 1].t : E.sim.dur) - 1.6)); r.t = Math.max(r.t, Math.min(de, tope));
  }
  const ult = R[R.length - 1]; if (tx.fin) R.push({ t: Math.max(E.sim.dur - 3, (ult.t || 0) + (hayChoque ? lee(ult) : 1.5)), txt: tx.fin, mal: hayChoque, fin: true });
  if (hayChoque) { const u = R[R.length - 1]; E.sim.dur = Math.max(E.sim.dur, u.t + lee(u)); }
  E.rotulos = R; E.choque = E.sim.eventos.find(e => e.tipo === 'choque') || null;
  buscaRelleno();
  E.golpe = analizaChoque(E.sim, E.choque, E.opGolpe);      // las cuentas del golpe (choque.js): para la ficha y para abollar
  golpe.textContent = (E.golpe && E.golpe.rotulo) || '¡Golpe!';
  comparador.alCalcular(); recon.alCalcular();
}
// El golpe en los vehículos: quien va a pie o en dos ruedas cae al suelo; los demás se abollan por donde les han dado (deforma.js).
// Antes del instante del golpe (o al rebobinar) todo vuelve a estar entero.
function ponGolpe(o, id, t) { if (ponDanos(o, id, t, E.sim, E.golpe, { ver: E.verGolpe !== false, simN: E.simN })) amb.sombras(4); }
const kmh0 = x => coma(x, 0), veces = g => (g >= 100 ? 'más de 100' : g >= 10 ? coma(Math.round(g), 0) : coma(g, 1));
let ocup = null;      // el maniquí («Ver dentro»): vive dentro de la ficha y se cierra con ella
function cierraOcup() { if (ocup) { ocup.cierra(); ocup = null; } }
function montaGolpe() {
  const G = E.golpe, b = $('#bGolpe'), F = $('#fichaGolpe'); b.hidden = !G; if (!G) { F.hidden = true; return; }
  if (F.hidden) return;
  const nom = id => { const a = E.sim.actores.find(x => x.d.id === id); return `<i class="punto" style="background:${hex(a.d.color)}"></i> <b>${nombreDe(a)}</b> · ${a.T.nombre.toLowerCase()}`; };
  const LADO = { delante: 'por delante', detras: 'por detrás', izquierda: 'por su izquierda', derecha: 'por su derecha' }, cint = E.opGolpe.cinturon !== false;
  const uno = (r, o) => {
    if (r.txt) return `<div class="quien">${r.fijo ? `<b>${r.nombre[0].toUpperCase() + r.nombre.slice(1)}</b>` : nom(r.id)}<p>${r.txt}</p></div>`;      // una caída o un vuelco: lo cuenta choque.js
    if (r.fijo) return `<div class="quien"><b>${r.nombre[0].toUpperCase() + r.nombre.slice(1)}</b><p>${G.fijo ? `${G.fijo.txt} Son unos <b>${kmh0(G.fijo.kJm)} kJ</b> por metro de ancho.` : 'No se mueve.'}</p></div>`;      // farola, árbol, muro…
    if (o.fijo && r.persona) return `<div class="quien">${nom(r.id)}<p>Iba a <b>${kmh0(r.v)} km/h</b>. No lleva carrocería que le proteja: todo el golpe es para su cuerpo.</p></div>`;
    if (r.persona || r.animal) return `<div class="quien">${nom(r.id)}<p>${r.animal ? 'Recibe el golpe' : 'Le da'} ${o.persona ? 'el otro' : 'un vehículo'} que va a <b>${kmh0(G.debil === r ? G.vAtropello : o.v)} km/h</b>. No lleva carrocería que le proteja: todo el golpe es para su cuerpo.</p></div>`;
    const cuerpo = r.dv < 4 ? 'Dentro apenas se nota.' : cint
      ? `Con el cinturón puesto, el cuerpo se frena a la vez que el coche: durante un instante pesa unas <b>${veces(r.gCon)} veces</b> más.`
      : `Sin cinturón, el cuerpo sigue a ${kmh0(r.dv)} km/h hasta dar contra el volante, el salpicadero o el cristal: ahí pesa unas <b>${veces(r.gSin)} veces</b> más, y en un solo punto.`;
    return `<div class="quien">${nom(r.id)}<p>Iba a <b>${kmh0(r.v)} km/h</b>${r.atras ? ' marcha atrás' : ''} y el golpe le llega ${LADO[r.lado]}. Cambia de velocidad de golpe en <b>${kmh0(r.dv)} km/h</b>${r.dv >= 8 ? `: para quien va dentro, como caer desde <b>${coma(r.caida, 1)} m</b> de altura` : ''}. ${cuerpo}</p></div>`;
  };
  const carga = G.carga && !G.a.persona ? `<p class="carga">${G.carga.txt}</p>` : '';
  F.innerHTML = `<div class="cab"><b>${G.nombre}</b><span>${G.cabecera || `Se dan a ${kmh0(G.vRel)} km/h · ${kmh0(G.kJ)} kJ que se van en deformar`}</span><button id="gCierra" title="Cerrar">×</button></div>`
    + uno(G.a, G.b) + uno(G.b, G.a)
    + (G.debil ? '' : G.vuelco ? `<div class="fila ops"><button data-c="1" class="${cint ? 'on' : ''}">Con cinturón</button><button data-c="0" class="${cint ? '' : 'on'}">Sin cinturón</button></div>` : `<div class="fila ops"><button data-c="1" class="${cint ? 'on' : ''}">Con cinturón</button><button data-c="0" class="${cint ? '' : 'on'}">Sin cinturón</button><span>Bulto suelto:</span>${[0, 10, 25].map(k => `<button data-k="${k}" class="${(+E.opGolpe.carga || 0) === k ? 'on' : ''}">${k ? k + ' kg' : 'no'}</button>`).join('')}<span>Niño:</span>${[['', 'no'], ['si', 'con sillita'], ['sin', 'sin sillita']].map(([k, t]) => `<button data-s="${k}" class="${(E.opGolpe.sillita === true ? 'si' : E.opGolpe.sillita || '') === k ? 'on' : ''}">${t}</button>`).join('')}<span>Sobrecarga:</span>${[0, 300].map(k => `<button data-m="${k}" class="${(+E.opGolpe.sobrecarga || 0) === k ? 'on' : ''}">${k ? k + ' kg' : 'no'}</button>`).join('')}</div>`)
    + carga
    + (G.nino ? `<p class="carga">${G.nino.txt}${!G.nino.sillita && G.nino.v >= 8 ? ` Para sujetar en brazos a un niño de ${G.nino.kg} kg habría que aguantar unos ${kmh0(G.nino.kgEnBrazos)} kg.` : ''} <small>${G.nino.aviso}</small></p>` : '')
    + (G.sobrecarga && !G.debil ? `<p class="carga">Con ${G.sobrecarga.kg} kg de más, frenar a fondo desde ${kmh0(G.sobrecarga.vMarcha)} km/h pasa de ${coma(G.sobrecarga.frenadaNormal, 1)} a ${coma(G.sobrecarga.frenada, 1)} m. <small>${G.sobrecarga.aviso}</small></p>` : '')
    + `<div class="fila ops"><button id="gAbolla" class="${E.verGolpe !== false ? 'on' : ''}">Abolladura</button><button id="gIr">Ir al golpe</button>${cocheDe(G) ? `<button id="gDentro" class="${ocup && ocup.vivo() ? 'on' : ''}">Ver dentro</button>` : ''}</div><div id="gCaja"></div>`
    + G.notas.map(n => `<p class="dato">${n.txt} <small>${n.de}</small></p>`).join('')
    + `<p class="aviso">${G.aviso}</p>`;
  if (ocup && ocup.vivo()) { if (cocheDe(G)) { $('#gCaja').appendChild(ocup.el); ocup.pon(G); } else cierraOcup(); }
  if ($('#gDentro')) $('#gDentro').onclick = () => { if (ocup && ocup.vivo()) cierraOcup(); else { ocup = ventanaOcupante(THREE, $('#gCaja')); ocup.pon(G); } $('#gDentro').classList.toggle('on', !!ocup); };
  $('#gCierra').onclick = () => { F.hidden = true; cierraOcup(); reencuadra(); };
  F.querySelectorAll('[data-c]').forEach(x => x.onclick = () => { E.opGolpe.cinturon = x.dataset.c === '1'; E.golpe = analizaChoque(E.sim, E.choque, E.opGolpe); montaGolpe(); });
  F.querySelectorAll('[data-k]').forEach(x => x.onclick = () => { E.opGolpe.carga = +x.dataset.k; E.golpe = analizaChoque(E.sim, E.choque, E.opGolpe); montaGolpe(); });
  F.querySelectorAll('[data-s]').forEach(x => x.onclick = () => { E.opGolpe.sillita = x.dataset.s === 'si' ? true : x.dataset.s || undefined; E.golpe = analizaChoque(E.sim, E.choque, E.opGolpe); montaGolpe(); });
  F.querySelectorAll('[data-m]').forEach(x => x.onclick = () => { E.opGolpe.sobrecarga = +x.dataset.m; E.golpe = analizaChoque(E.sim, E.choque, E.opGolpe); montaGolpe(); });
  $('#gAbolla').onclick = () => { E.verGolpe = E.verGolpe === false; montaGolpe(); };
  $('#gIr').onclick = () => { E.play = false; E.t = Math.min(E.sim.dur, G.t + 0.6); };
}
function abreGolpe(si) { const F = $('#fichaGolpe'); F.hidden = si == null ? !F.hidden : !si; if (!F.hidden) { const y0 = Math.round($('#arriba').getBoundingClientRect().bottom + 8); F.style.top = y0 + 'px'; F.style.maxHeight = innerWidth > 1023 ? Math.max(200, Math.round($('#abajo').getBoundingClientRect().top - y0 - 8)) + 'px' : innerWidth > innerHeight ? Math.max(150, Math.round($('#abajo').getBoundingClientRect().top - y0 - 8)) + 'px' : ''; $('#vEscenas').hidden = true; montaGolpe(); } reencuadra(); }
function quitaVeh(id) {
  const o = veh[id]; if (o.abo) { liberaAbolladura(o.abo.lista); o.abo = null; } scene.remove(o.v.grupo); if (o.v.remolque) scene.remove(o.v.remolque);
  for (const h of [o.halo, o.haloRem]) if (h) { scene.remove(h); h.userData.m.geometry.dispose(); h.userData.m.material.dispose(); }
  o.v.grupo.traverse(x => { if (x.isSkinnedMesh) x.skeleton.dispose(); });      // cada esqueleto lleva su textura
  o.nombre.remove(); delete veh[id];
}

// ---------- Cámaras ----------
const vT = new THREE.Vector3(), vA = new THREE.Vector3();
const enCabina = () => E.modo === 'dentro' || E.modo === 'retro';
const actorSel = () => E.sim.actores.find(x => x.d.id === E.sel) || E.sim.actores[0];
let previo = null; // posición del vehículo seguido en el fotograma anterior
function posActor(id, sube = 1) { const a = E.sim.actores.find(x => x.d.id === id) || E.sim.actores[0], e = estado(E.sim, a, E.t); return { a, e, v: new THREE.Vector3(e.x, (e.z ?? altoCam(e.x, e.y, e.h)) + sube, -e.y) }; }
let vuelo = null;   // paso suave de la cámara de un sitio a otro
function vuela(p, q, salto, dur) {
  if (salto) { cam.position.copy(p); ctl.target.copy(q); vuelo = null; return; }
  vuelo = { t0: performance.now(), dur: dur || 0.85, p0: cam.position.clone(), q0: ctl.target.clone(), p1: p.clone(), q1: q.clone() };
}
// Seguir desde un lado: la cámara va atada al vehículo. Se guarda dónde está respecto a él (x hacia delante, y arriba, z a su derecha),
// en giro, altura y distancia (relS: ahora; relO: adonde va) y adónde mira respecto a su centro (relT → relTO).
const relS = new THREE.Spherical(), relO = new THREE.Spherical(), relT = new THREE.Vector3(), relTO = new THREE.Vector3();
function ladoLocal(l, a) {
  const L = a.T.L + (a.T.rem ? a.T.rem.L * 0.6 : 0), k = !chico() ? 1 : innerWidth > innerHeight ? 0.78 : 1.3, d = (8 + L * 1.1) * k, h = (2.4 + L * 0.3) * k;      // en un teléfono tumbado, más cerca; de pie, más lejos, que a lo ancho cabe poco
  return l === 'F' ? vA.set(d, h, 0) : l === 'D' ? vA.set(0, h, d) : E.mundo && l === 'T' ? vA.set(-(3.6 + L) * k, 2.9 * k, 0) : l === 'I' ? vA.set(0, h, -d) : l === 'A' ? vA.set(-0.4, (16 + L * 1.6) * k, 0) : vA.set(-d, h, 0);
}
function ponLado(l, salto, mismo) {      // mismo: conserva la posición fijada (al cambiar de vehículo)
  if (!['F', 'T', 'D', 'I', 'A', 'fijo'].includes(l)) return;
  const { a, e } = posActor(E.sel);
  if (E.modo !== 'seguir') {      // se entra en «Seguir» sin mover la cámara de donde está
    if (enCabina()) { cam.getWorldDirection(vA); ctl.target.copy(cam.position).addScaledVector(vA, 10); }
    E.modo = 'seguir'; ctl.enabled = true; ctl.enableRotate = true; cam.fov = 50; cam.near = 0.3; cam.updateProjectionMatrix(); $('#mira').style.display = 'none'; amb.sombras(10);
  }
  if (vuelo) { cam.position.copy(vuelo.p1); ctl.target.copy(vuelo.q1); vuelo = null; }
  // dónde está ahora la cámara respecto al vehículo
  relS.setFromVector3(vA.copy(cam.position).sub(ctl.target).applyAxisAngle(UP, -e.h));
  relT.set(ctl.target.x - e.x, ctl.target.y - 0.8 - (e.z ?? altoCam(e.x, e.y, e.h)), ctl.target.z + e.y).applyAxisAngle(UP, -e.h);
  if (l === 'fijo') { if (!(mismo && E.lado === 'fijo')) { relO.copy(relS); relTO.copy(relT); if (relTO.length() > 7 + a.T.L) { relTO.set(0, 0, 0); relO.radius = Math.min(relO.radius, 60); } } }      // se queda como está mirando ahora; si él ya se ha ido, la cámara va a buscarlo con ese mismo ángulo
  else { relO.setFromVector3(ladoLocal(l, a)); relTO.set(0, 0, 0); }
  if (salto && l !== 'fijo') { relS.copy(relO); relT.copy(relTO); }
  E.lado = l; previo = null; autoS = null; marcaBotones();
}
// La cámara de «Libre» y «Desde arriba»: el guion de encuadre.js, que sigue la acción. Cuenta con lo que tapan los paneles y con lo que estorba del decorado.
const rayoE = new THREE.Raycaster(), pE = new THREE.Vector3(), qE = new THREE.Vector3();
// El túnel, visto desde encima, se abre como una casa de muñecas (tunel.js), pero sus lámparas se quedaban flotando delante de la cámara: por encima de la bóveda, fuera también.
const rBoca = new THREE.Raycaster(), vBoca = new THREE.Vector3();
function abreTunel() {
  const N = E.sim.g.tunel; if (!N || !piezas) return; const alta = cam.position.y > N.alto + 0.2;
  if (!piezas.lamparas) { piezas.lamparas = []; piezas.grupo.traverse(o => { if (o.name === 'tunel-boca') piezas.boca = o; if (!o.isMesh || !/^tunel-(lampara|color)$/.test(o.name) ) return;
    const p = o.geometry.attributes.position, ix = o.geometry.index, l = [], n = ix ? ix.count : p.count, v = i => (ix ? ix.getX(i) : i); for (let i = 0; i < n; i += 3) { const a = v(i), b = v(i + 1), c = v(i + 2); if (Math.min(p.getY(a), p.getY(b), p.getY(c)) - altoZ(p.getX(a), p.getZ(a)) < N.alto * 0.62) l.push(a, b, c); }
    piezas.lamparas.push({ o, todo: ix, bajo: new THREE.BufferAttribute(new Uint32Array(l), 1) }); }); }
  // y el muro de la boca, solo mientras tape al vehículo elegido
  const b = piezas.boca, o = veh[E.sel] && veh[E.sel].v.grupo; if (b && o) {
    let tapa = false; if (alta) for (const x of [-1.9, 0, 1.9]) { vBoca.set(x, 0.9, 0).applyMatrix4(o.matrixWorld).sub(cam.position); rBoca.far = vBoca.length(); rBoca.set(cam.position, vBoca.normalize()); if (rBoca.intersectObject(b, false).length) { tapa = true; break; } }
    if (tapa) piezas.tapo = performance.now(); const ve = !(alta && performance.now() - (piezas.tapo ?? -1e9) < 500); if (b.visible !== ve) { b.visible = ve; amb.sombras(2); }
  }
  if (piezas.alta !== alta) { piezas.alta = alta; for (const q of piezas.lamparas) q.o.geometry.setIndex(alta ? q.bajo : q.todo); amb.sombras(2); }
}
function tapaDecorado(p, q) {      // solo las piezas sueltas (extras de la calle, túnel, tren…): lo del suelo va por cuentas, en estorbosDe
  const l = [...(extras ? [extras.grupo] : []), ...(piezas ? [piezas.grupo] : [])]; if (!l.length) return false;
  pE.set(...p); qE.set(...q).sub(pE); const L = qE.length(); rayoE.set(pE, qE.divideScalar(L)); rayoE.near = 0.5; rayoE.far = L - 1.5; rayoE.camera = cam;
  try { return rayoE.intersectObjects(l, true).some(h => h.object.isMesh && !h.object.name.startsWith('cono') && h.point.y > altoZ(h.point.x, h.point.z) + 0.4); } catch (e) { return false; }
}
// Lo que estorba o hay que ver del suelo, sacado de lo que ya está montado: postes, farolas, troncos, copas, edificios y señales (en metros de three).
function estorbosDe(s) {
  const d = s.grupo.userData, finos = [], copas = [], cajas = [], senales = [], m = new THREE.Matrix4(), caja = new THREE.Box3(), suela = (x, z) => altoZ(x, z);
  s.grupo.traverse(o => {
    if (!o.isMesh || /cono|haz|luz|mancha|matas|hierb|lejan/.test(o.name)) return;
    if (/^(farolas|semaforos|semaforos-obra)$/.test(o.name) && !o.isInstancedMesh) {      // van todas en una malla: se agrupan sus puntos por sitio
      const p = o.geometry.attributes.position, C = [], y0 = o.position.y; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i) + y0, z = p.getZ(i); let c = C.find(q => Math.hypot(q.x - x, q.z - z) < 0.8); if (!c) { c = { x, z, y0: y, y1: y, n: 0, sx: 0, sz: 0 }; C.push(c); } c.y0 = Math.min(c.y0, y); c.y1 = Math.max(c.y1, y); c.sx += x; c.sz += z; c.n++; }
      for (const c of C) { const x = c.sx / c.n, z = c.sz / c.n, y = suela(x, z); if (c.y0 > y + 5 && c.n > 20) copas.push({ x, y: (c.y0 + c.y1) / 2, z, r: 0.7, k: 1, cabeza: true }); else if (c.y0 < y + 1.2 && c.y1 > y + 1.5) finos.push({ x, z, r: o.name === 'farolas' ? 0.14 : 0.2, y0: y, y1: c.y1, k: 1 }); }
    } else if (o.isInstancedMesh && /tronco|copa|postes/.test(o.name)) {
      if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); const poste = o.name === 'postes', ciudad = o.name.startsWith('ciudad');
      for (let i = 0; i < o.count; i++) {
        o.getMatrixAt(i, m); caja.copy(o.geometry.boundingBox).applyMatrix4(m); const e = m.elements, al = caja.max.y - caja.min.y; if (al < 1.6 || al !== al) continue; const x = (caja.min.x + caja.max.x) / 2, z = (caja.min.z + caja.max.z) / 2;
        if (poste) { finos.push({ x, z, r: 0.05, y0: caja.min.y, y1: caja.max.y, k: 0.4 }); if (al > 2) senales.push({ x, y: caja.max.y - 0.4, z, fx: e[8] / Math.hypot(e[8], e[10]), fz: e[10] / Math.hypot(e[8], e[10]) }); }
        else if (/tronco/.test(o.name)) finos.push({ x: e[12], z: e[14], r: 0.25, y0: caja.min.y, y1: Math.min(caja.max.y, caja.min.y + 4), k: 1 });
        else copas.push({ x, y: (caja.min.y + caja.max.y) / 2, z, r: Math.min(caja.max.x - caja.min.x, al) * 0.42, k: ciudad ? 0.6 : 1 });      // las de la ciudad se quitan solas si tapan, pero dejan un hueco raro
      }
    }
  });
  for (const q of d.semaforos || []) { const x = Math.abs(q.x) > Math.abs(q.z); let fx = 0, fz = 0; const b = [[1, 0], [0, -1], [-1, 0], [0, 1]][q.q]; if (b) [fx, fz] = b; else if (x) fx = Math.sign(q.x); else fz = Math.sign(q.z); senales.push({ x: q.x, y: q.y, z: q.z, fx, fz }); }
  if (d.ciudad) for (const t of d.ciudad.tapa || []) { const c = t.caja; if (!t.arbol) cajas.push(c); else if (t.fino && !t.mueble) finos.push({ x: (c[0] + c[3]) / 2, z: (c[2] + c[5]) / 2, r: 0.1, y0: 0, y1: c[4], k: 1 }); }
  return { finos, copas, cajas, senales, fijos: !!(d.ciudad && d.ciudad.plan && !hundeCasas(!!d.ciudad.plan.g.lugar)) };
}
// En un teléfono los menús tapan mucho: la imagen se descentra (pinta) para que el centro de la vista caiga en el centro de lo que queda libre, y el encuadre cuenta solo con eso.
let zona = null;
function mideZona() {
  if (!chico() && !TELEFONO) { zona = null; return; }
  const W = innerWidth, H = innerHeight, c = s => $(s).getBoundingClientRect(), a = c('#arriba'), b = c('#abajo'), z = { x0: 0, y0: a.height ? a.bottom : 0, x1: W, y1: b.height ? b.top : H }, tumbado = W > H;
  { const R = $('#rotulo'), txt = R.textContent, h0 = R.offsetHeight; let h = h0; if (E.rotulos) { for (const r of E.rotulos) { R.textContent = r.txt; h = Math.max(h, R.offsetHeight); } R.textContent = txt; } z.y1 -= h - h0; }      // la barra crece con los textos largos: se cuenta con el más largo de la escena
  const quita = (s, si) => { const e = $(s); if (!e || !si(e)) return; const w = { l: e.offsetLeft, t: e.offsetTop, w: e.offsetWidth, h: e.offsetHeight }; if (!tumbado && w.w > W * 0.5) z.y0 = Math.max(z.y0, w.t + w.h); else if (w.l > W * 0.4) z.x1 = Math.min(z.x1, w.l); else z.x0 = Math.max(z.x0, w.l + w.w); };
  quita('#panel', e => !e.classList.contains('cerrado')); quita('#fichaGolpe', e => !e.hidden);
  for (const e of document.querySelectorAll('.ventana')) { if (tumbado) z.x0 = Math.max(z.x0, e.offsetLeft + e.offsetWidth); else z.y1 = Math.min(z.y1, e.offsetTop); }
  if (z.x1 - z.x0 < W * 0.3) { z.x0 = 0; z.x1 = W; } if (z.y1 - z.y0 < H * 0.18) { const m = (z.y0 + z.y1) / 2; z.y0 = m - H * 0.09; z.y1 = m + H * 0.09; }
  zona = z;
}
// Al abrir o cerrar algo que tapa, o al girar el teléfono, la vista se vuelve a colocar (si no se ha movido a mano).
let tReenc = 0;
function reencuadra(siempre) {
  if (!siempre && !chico() && !TELEFONO) return; clearTimeout(tReenc);
  tReenc = setTimeout(() => { if (!E.sim) return; mideZona(); if (E.tocada) return; if (E.modo === 'libre' || E.modo === 'planta') ponEncuadre(E.modo, false); else if (E.modo === 'seguir' && autoS) ladoAuto(false); else if (E.modo === 'seguir' && E.lado && E.lado !== 'fijo') ponLado(E.lado); }, 60);
}
function hueco() {
  mideZona(); if (zona) { const x = (1 - (zona.x1 - zona.x0) / innerWidth) / 2, y = (1 - (zona.y1 - zona.y0) / innerHeight) / 2; return { i: x, d: x, s: y, b: y }; }
  const W = innerWidth, H = innerHeight, c = s => $(s).getBoundingClientRect(), a = c('#arriba'), b = c('#abajo'), p = c('#panel');
  const abierto = p.width && !$('#panel').classList.contains('cerrado'), corr = abierto && W > 900 ? 168 / W : 0;      // con el panel abierto, pinta() ya descentra la imagen: se descuenta
  return { i: corr, s: a.height ? Math.min(0.3, a.bottom / H) : 0, b: b.height ? Math.min(0.36, (H - b.top) / H) : 0, d: abierto && p.width < W * 0.5 ? (W - p.left) / W - corr : 0 };
}
function datosEnc() {
  const g = E.sim.g, a = E.esc.variantes[E.iVar].agente || E.esc.agente, q = g.agente ? [g.agente.x, g.agente.y] : a && g.xy ? g.xy(a.u, -a.der) : null;      // el agente que regula, en el cruce o al borde de la carretera
  return { sim: E.sim, estado, rects, yo: E.sel, rotulos: E.rotulos, choque: E.choque, t: E.t, alto, cerca: E.esc.cerca, agente: q && { x: q[0], y: q[1] }, hacia: E.esc.variantes[E.iVar].camaraHacia ?? E.esc.camaraHacia };
}
const pantalla = () => ({ aspecto: innerWidth / innerHeight, fov: 50, hueco: hueco(), estrecho: TELEFONO || chico() });
const guionDe = modo => guion({ ...datosEnc(), ...pantalla(), modo, est: suelo.estorbos || (suelo.estorbos = estorbosDe(suelo)), tapa: modo === 'libre' ? tapaDecorado : null });
function ponEncuadre(modo, salto) { if (salto) pinta.corr = null; enc = { G: guionDe(modo), t: null, visto: null }; guionCam(salto); }
// La cámara va donde dice el guion para este instante, también hacia atrás; en cuanto se mueve la vista a mano, se queda donde la dejen.
let enc = null, autoS = null;
function guionCam(salto) {
  if (!enc || E.tocada || (E.modo !== 'libre' && E.modo !== 'planta')) return;
  const k = enc.G.en(E.t), nuevo = enc.t == null, brinco = !nuevo && Math.abs(E.t - enc.t) > 0.45; enc.t = E.t; pE.set(...k.p); qE.set(...k.q);
  if (nuevo || (brinco && pE.distanceTo(cam.position) > 1.5)) vuela(pE, qE, salto || (brinco && pE.distanceTo(cam.position) > 30), brinco ? 0.5 : 0);      // al saltar en la línea de tiempo, un paso corto y suave; si es lejos, de golpe: volando se cruzaba con muros y edificios
  else if (vuelo) { vuelo.p1.copy(pE); vuelo.q1.copy(qE); } else { cam.position.copy(pE); ctl.target.copy(qE); }
}
// Tras cambiar entre «Bien» y «Mal» la cámara no se mueve; pero si iba sola (nadie la había tocado) y lo que importa se sale de la imagen, vuelve a seguirlo ella.
let fueraDesde = 0;
function vuelveSola() {
  if (!E.aparcada || !E.play || !E.sim || (E.modo !== 'libre' && E.modo !== 'planta')) return;
  const q = E.choque && Math.abs(E.t - E.choque.t + 0.6) < 2 ? [E.choque.id, E.choque.con].filter(i => ids().includes(i)) : [], h = hueco();
  const fuera = [...new Set([E.sel, ...q])].some(i => { vA.copy(posActor(i).v); vA.y += 0.8; if (vA.distanceTo(cam.position) > 95) return true; vA.project(cam); return vA.z > 1 || vA.x < -1 + 2 * h.i + 0.04 || vA.x > 1 - 2 * h.d - 0.04 || vA.y > 1 - 2 * h.s - 0.04 || vA.y < -1 + 2 * h.b + 0.04; });
  const a = performance.now(); if (!fuera) { fueraDesde = 0; return; } if (!fueraDesde) { fueraDesde = a; return; }
  if (a - fueraDesde > 250) { fueraDesde = 0; E.aparcada = false; E.tocada = false; ponEncuadre(E.modo, false); marcaBotones(); }
}
let encV = null, clvV = '';      // la ventana pequeña «Desde arriba» lleva su propio guion, con sus proporciones
function plantaV(aspecto) { const k = E.simN + E.sel + aspecto; if (k !== clvV) { clvV = k; encV = guion({ ...datosEnc(), modo: 'planta', aspecto, fov: 50 }); } return encV.en(E.t); }
// Siguiendo por carretera, sin tocar nada: la cámara va con él por detrás y se mueve ella sola a donde haga falta para que se vea a quien nombra el texto y a quien va a chocar.
function ladoAuto(salto) {
  if (E.modo !== 'seguir') ponLado('T', true);
  autoS = { G: seguimiento({ ...datosEnc(), ...pantalla(), estrecho: chico() || TELEFONO, est: suelo.estorbos || (suelo.estorbos = estorbosDe(suelo)) }), salto, oP: new THREE.Vector3(), oQ: new THREE.Vector3(), t: null };
  E.lado = E.ladoAuto = autoS.G.en(E.t).lado; marcaBotones();
}
function sigueAuto(pv, dt) {
  const A = autoS, k = A.G.en(E.t); vA.set(k.p[0] - pv.x, k.p[1] - pv.y, k.p[2] - pv.z); vT.set(k.q[0] - pv.x, k.q[1] - pv.y, k.q[2] - pv.z);
  const nuevo = A.t == null; if (nuevo) { A.oP.copy(cam.position).sub(pE.set(pv.x, pv.y, pv.z)); A.oQ.copy(ctl.target).sub(pE); }
  const brinco = !nuevo && Math.abs(E.t - A.t) > 0.45, f = (nuevo && A.salto) || ((nuevo || brinco) && A.oP.distanceTo(vA) > 25) ? 1 : 1 - Math.exp(-dt * 8); A.t = E.t;
  A.oP.lerp(vA, f); A.oQ.lerp(vT, f); cam.position.set(pv.x, pv.y, pv.z).add(A.oP); ctl.target.set(pv.x, pv.y, pv.z).add(A.oQ);
  relS.setFromVector3(vA.copy(cam.position).sub(ctl.target).applyAxisAngle(UP, -pv.h)); relO.copy(relS); relT.copy(ctl.target).sub(vT.set(pv.x, pv.y + 0.8, pv.z)).applyAxisAngle(UP, -pv.h); relTO.copy(relT);      // por si se suelta o se elige un lado: parte de aquí
  if (k.lado !== E.lado) { E.lado = E.ladoAuto = k.lado; marcaBotones(); }
}
// Se ha desplazado la vista: pasa a «Libre» y la cámara se queda donde la dejen; «Fijar posición» respira, y al pulsarlo se vuelve a seguir con ese ángulo.
function sueltaLado() { if (E.modo === 'seguir') { E.modo = 'libre'; E.lado = ''; E.tocada = true; previo = null; autoS = null; enc = null; marcaBotones(); } }
// Mirar alrededor sin dejar de seguirlo: la cámara sigue atada a él, con el ángulo que se le dé. Solo se suelta (sueltaLado) al desplazarse.
let girando = false;
function giraSiguiendo() { if (E.lado === 'fijo') return; if (!E.lado) { ponLado('fijo'); return; } autoS = null; vuelo = null; relO.copy(relS); relTO.copy(relT); E.lado = 'fijo'; marcaBotones(); }
function aMano() { E.aparcada = false; if (!E.tocada) { E.tocada = true; marcaBotones(); } }
function ponModo(m, forzar, salto) {
  if (!['libre', 'planta', 'seguir', 'dentro', 'retro'].includes(m)) return;
  if (m === 'retro' && E.sim && !VISION[actorSel().d.tipo].espejos.length) { m = 'dentro'; forzar = true; }      // a pie, en bici o un animal: no hay retrovisores que enseñar
  if (m === E.modo && !forzar) return;
  if (m === 'seguir') { ponLado(['F', 'T', 'D', 'I', 'A'].includes(E.lado) ? E.lado : 'T', salto); return; }
  if (enCabina() && m !== 'dentro' && m !== 'retro') { cam.getWorldDirection(vA); ctl.target.copy(cam.position).addScaledVector(vA, 10); }   // al salir del coche, la cámara parte de donde estaba
  const eraCabina = enCabina();
  E.modo = m; E.lado = ''; previo = null; vuelo = null; E.tocada = false; E.aparcada = false; autoS = null;
  const cab = enCabina();
  ctl.enabled = !cab; ctl.enableRotate = m !== 'planta';
  cam.fov = cab ? E.fovDentro : 50; cam.near = cab ? 0.06 : 0.3; cam.updateProjectionMatrix();
  if (E.sim && !cab) ponEncuadre(m, salto);
  if (m === 'retro') { if (E.fovDentro > 45) E.fovAntes = E.fovDentro; miraEspejo(); } else if (cab && (!eraCabina || E.fovAntes)) { if (E.fovAntes) { E.fovDentro = cam.fov = E.fovAntes; E.fovAntes = 0; cam.updateProjectionMatrix(); } ponMirar('F'); } else if (E.fovAntes) { E.fovDentro = E.fovAntes; E.fovAntes = 0; }
  if (cab && m !== 'retro') vistaMoto();
  $('#mira').style.display = m === 'dentro' ? 'flex' : 'none';
  amb.sombras(10);
  marcaBotones();
}
// A quién mira quien presta sus ojos: el conductor, a quien va a pie (o al más cercano); los demás, al protagonista.
function aQuienMira() {
  if (!ids().includes(E.sel) || !ids().includes(E.esc.yo)) return null;      // a medio cambiar de escena
  if (E.sel !== E.esc.yo) return E.esc.yo; const l = conOjos().filter(a => a.d.id !== E.sel); if (!l.length) return null;
  const c = E.choque && [E.choque.id, E.choque.con].find(i => i && i !== E.sel); if (c && l.some(a => a.d.id === c)) return c;
  return (l.find(a => a.pie) || l.reduce((m, a) => { const q = i => { const p = posActor(i).v; return p.distanceTo(posActor(E.sel).v); }; return q(a.d.id) < q(m.d.id) ? a : m; })).d.id;
}
// En moto se mira algo hacia abajo y más abierto, para que se vean el manillar y los espejos (no hay parabrisas ni techo).
const DE_MOTO = ['moto', 'ciclomotor', 'moto_sidecar', 'patinete'];
// Al sentarse se mira un poco hacia abajo donde el puesto es alto (camión, autobús, tractor, tranvía): así entran a la vez la carretera y el cuadro
const bajaVista = t => (t === 'patinete' ? -31 : DE_MOTO.includes(t) ? -24 : /^(bus|tranvia)/.test(t) ? -13 : /^(camion|rigido|gondola|tren|hormigonera|pala|especial|quitanieves|bomberos|grua|cosechadora|tractor)/.test(t) ? -12 : -4);
function vistaMoto() {
  const si = E.modo === 'dentro' && E.mirar === 'F' && DE_MOTO.includes(actorSel().d.tipo); if (enCabina() && E.modo === 'dentro' && E.mirar === 'F') E.pitch = bajaVista(actorSel().d.tipo); if (si === !!E.vMoto) return;
  E.vMoto = si; E.fovDentro = si ? 88 : 72; if (enCabina() && E.modo !== 'retro') { cam.fov = E.fovDentro; cam.updateProjectionMatrix(); }
}
const YAW = { F: 0, I: 80, D: -80, T: 150 };
function ponMirar(l) { if (l === 'O' && aQuienMira()) { if (!enCabina()) ponModo('dentro', true); E.mirar = 'O'; marcaBotones(); return; } if (!(l in YAW)) return; if (!enCabina()) ponModo('dentro', true); E.mirar = l; E.yaw = YAW[l]; E.pitch = -4; vistaMoto(); marcaBotones(); }
function ponEspejo(n) { if (!['izq', 'int', 'der'].includes(n)) return; E.espejo = n; if (E.modo !== 'retro') ponModo('retro', true); else { miraEspejo(); marcaBotones(); } }
function miraEspejo() {
  const a = actorSel(), V = VISION[a.d.tipo]; if (!V.espejos.length) return; if (!V.espejos.some(e => e.n === E.espejo)) E.espejo = V.espejos[0].n;
  const o = veh[a.d.id]; retrov.prepara(o, a.d.tipo, V); const q = retrov.mira(E.espejo); if (!q) return; E.miraDe = a.d.id + E.espejo + !!o.cargado; E.yaw = q.yaw * 0.94; E.pitch = q.pitch; cam.fov = E.fovDentro = E.espejo === 'int' ? 30 : V.alto > 1.4 ? 36 : 28; cam.updateProjectionMatrix();
}
// Regular los retrovisores: cada espejo guarda cuánto se ha girado (grados a la izquierda y hacia arriba), por tipo de vehículo. Lo usan la imagen del cristal, la zona azul y «Qué ve y qué no ve».
const GUARDA_REG = 'autoescuela-regula', REG_H = 20, REG_V = 10; let regN = 0;
for (const t in VISION) VISION[t] = { ...VISION[t], espejos: (VISION[t].espejos || []).map(e => ({ ...e, dir0: e.dir, reg: [0, 0] })) };      // cada tipo, con los suyos
const espejoDe = (tipo, n) => VISION[tipo].espejos.find(e => e.n === n);
function giraEspejo(e, h, v) { e.reg = [lim(Math.round(h) || 0, -REG_H, REG_H), lim(Math.round(v) || 0, -REG_V, REG_V)]; e.dir = e.dir0 - e.reg[0]; limitaEspejo(e); }      // hacia la izquierda, el ángulo baja
try { const g = JSON.parse(localStorage.getItem(GUARDA_REG) || '{}'); for (const t in g) if (Object.hasOwn(VISION, t)) for (const n in g[t]) { const e = espejoDe(t, n), q = g[t][n]; if (e && Array.isArray(q)) giraEspejo(e, +q[0], +q[1]); } } catch (e) { /* sin almacén, o lo guardado no vale */ }
function regula(n, dh, dv, cero) {
  if (!E.sim) return; const t = actorSel().d.tipo, e = espejoDe(t, n); if (!e) return;
  if (cero) giraEspejo(e, 0, 0); else giraEspejo(e, e.reg[0] + (+dh || 0), e.reg[1] + (+dv || 0));
  regN++; ultVe = ''; const g = {}; for (const k in VISION) for (const q of VISION[k].espejos) if (q.reg[0] || q.reg[1]) (g[k] = g[k] || {})[q.n] = q.reg;
  try { localStorage.setItem(GUARDA_REG, JSON.stringify(g)); } catch (err) { /* sin sitio: vale hasta cerrar */ }
  marcaBotones();
}
// Pestaña antideslumbrante del espejo de dentro: E.pestana la pide y pestV la mueve poco a poco (0 de día, 1 de noche). Hay coches que no la llevan: su espejo se oscurece solo
let pestV = 0;
const tienePestana = a => { const o = a && veh[a.d.id]; return !!o && VISION[a.d.tipo].espejos.some(e => e.n === 'int') && !(o.v.espejoSolo && o.v.espejoSolo()); }, espejoSolo = a => { const o = a && veh[a.d.id]; return !!(o && o.v.espejoSolo && o.v.espejoSolo()); };
// Cuadro de mandos (cuadro.js): en el salpicadero cuando se va dentro y, si se pide, también en grande en la pantalla
const cuadro = creaCuadro({ THREE, contenedor: $('#rotulos'), alCambiar: () => marcaBotones() });
const vistaLuz = creaVistaLuz({ E, version: () => E.esc.variantes[E.iVar], enCabina, ocupado: () => comparador.abierto || !!preparando, ponDentro: () => { E.sel = E.esc.yo; ponModo('dentro', true, true); E.pitch = Math.min(E.pitch, -11); }, ponFuera: () => ponLado(E.esc.lado || 'T', true) });
function ponCuadroPan(si) { cuadro.abre(si); if (si) colocaCuadro(); try { localStorage.setItem('autoescuela-cuadro', si ? '1' : ''); } catch (e) { /* sin sitio: no pasa nada */ } }
function colocaCuadro() {      // en la esquina de abajo a la izquierda, sin tapar los botones; si no cabe al lado de los de mirar, encima de ellos
  const ab = $('#abajo').getBoundingClientRect(), mi = $('#mira'), m = mi && !mi.hidden ? mi.getBoundingClientRect() : null, hay = m && m.width > 0, k = cuadro.caja.style, lado = hay && m.left > 380, W = Math.min(500, lado ? m.left - 20 : innerWidth - 16), abre = ab.height ? ab.top : innerHeight;
  k.width = W + 'px'; k.left = (lado || !hay ? 8 : (innerWidth - W) / 2) + 'px'; k.bottom = Math.max(8, innerHeight - (hay && !lado ? m.top : abre) + 8) + 'px'; tCuadro = performance.now();
}
let tCuadro = 0;
addEventListener('resize', () => { if (cuadro.abierto) colocaCuadro(); });
// El comparador (comparador.js): lo que necesita de aquí para enseñar otras versiones de la escena al lado de la que está puesta.
const paraComparar = { THREE, renderer, scene, cam, ctl, E, amb, DT: SIM.DT, estado, alto: (x, y) => alto(x, y), cuesta: (x, y, h) => cuesta(x, y, h), luces: id => lucesDe(id), ordenVar: esc => ordenVar(esc), analiza: sim => analizaChoque(sim, sim.eventos.find(e => e.tipo === 'choque') || null, E.opGolpe), liberaAbolladura,
  simula: v => { const q = escHoy(), s = trasGolpe(simula(q, v, E.desf), q); if (v.finCon) { const f = s.eventos.find(e => e.id === v.finCon && e.tipo === 'fuera'); if (f) s.dur = Math.min(s.dur, f.t + 3.5); } return s; },
  creaPiezas: (sim, esc, v) => { const p = creaPiezas(sim, esc, v, THREE, VEH); if (p) scene.add(p.grupo); return p; }, veh: () => veh, piezas: () => piezas, frenos: () => grupoFrenos, enCabina: () => enCabina(),
  creaVeh: a => { const d = a.d, el = eligeV.para(E.esc, d), o = creaVehiculo(d.tipo, el ? el.color : d.color, { escuela: !!(el && el.escuela), chofer: [...d.id].reduce((s, c) => s + c.charCodeAt(0), 2), modelo: el ? el.modelo : d.modelo || (VEH.modeloPara ? VEH.modeloPara(E.esc, d) : undefined), maqueta: PAR.has('maqueta'), faroFundido: d.faroFundido }); scene.add(o.grupo); if (o.remolque) scene.add(o.remolque); if (o.listo) o.listo.then(() => amb.sombras(60)).catch(e => console.warn('modelo', e)); return { v: o, tipo: d.tipo }; },
  ponDanos: (o, id, t, sim, golpe, simN) => ponDanos(o, id, t, sim, golpe, { ver: E.verGolpe !== false, simN }), ocultos: () => { const l = [grupoRutas]; for (const id in veh) { l.push(veh[id].halo); if (veh[id].haloRem) l.push(veh[id].haloRem); } for (const id in zonasDe) l.push(zonasDe[id].malla); if (cuadro.malla.parent) l.push(cuadro.malla); l.push(...metros.map(m => m.grupo)); return l; }, metrosDe: (sim, v) => { if (!v.mide) return null; try { const m = creaCuentaMetros(sim, v.mide.quien, THREE, { desde: v.mide.desde, reac: v.mide.reac, rotulos: false }); if (!m.datos) { m.libera(); return null; } scene.add(m.grupo); return m; } catch (e) { return null; } },
  compila: () => compilaTodo(scene), ocupado: () => !!preparando, lucesPase, suyos: () => [grupoFrenos, extras && extras.grupo].filter(Boolean), libre: () => { const h = hueco(), y0 = $('#arriba').getBoundingClientRect(), y1 = $('#abajo').getBoundingClientRect(), p = $('#panel'), pr = p.classList.contains('cerrado') || innerWidth <= 900 ? innerWidth : p.getBoundingClientRect().left; void h; return { x0: 0, x1: pr, y0: y0.height ? Math.round(y0.bottom + 6) : 0, y1: y1.height && y1.top > innerHeight / 2 ? Math.round(y1.top - 6) : innerHeight }; },
  ponVar: i => montaEscena(E.esc.id, i), sal: () => ponModo('seguir', true, true), alCambiar: () => { montaResultado(); ultRot = null; marcaBotones(); reencuadra(); botonCompara(); } }, comparador = creaComparador(paraComparar);
// La reconstrucción (reconstruccion.js) usa lo mismo que el comparador para el fantasma, y las cámaras de siempre para «Desde el otro».
const recon = creaReconstruccion({ ...paraComparar, calcula: () => calcula(), nombreDe, hex, rotulo, versionDe: (e, i) => PERM.ahora(e, i), elige: id => elige(id), ponOjos: id => ponOjos(id), ponMirar: l => ponMirar(l), ponModo: (...a) => ponModo(...a), ponLado: (...a) => ponLado(...a), ocupado: () => !!preparando || comparador.abierto, comparando: () => comparador.abierto,
  dejaCam: (p, q) => { vuelo = null; aMano(); if (E.modo === 'seguir') sueltaLado(); cam.position.copy(p); ctl.target.copy(q); }, alCambiar: () => { montaResultado(); ultRot = null; ultVe = ''; marcaBotones(); if (recon.fase) { const r = $('#resultado'); r.className = 'mal medio'; r.textContent = 'Reconstrucción'; } } });
function botonCompara() { const b = $('#bCompara'); b.hidden = !comparador.puede(); b.classList.toggle('on', comparador.abierto); b.textContent = comparador.abierto ? 'Una sola' : 'Comparar'; }
const panRuedas = creaPanelRuedas(document.body);
function pintaRuedasDe(a, t) {      // las ruedas del elegido, en las escenas que lo piden (esc.ruedas), siempre que no se esté comparando: entonces cada franja lleva el suyo
  const si = !!E.esc.ruedas && !comparador.abierto && !!(a.fis && a.fis.propia) && !preparando; panRuedas.ver(si); if (!si) return;
  if (performance.now() - (pintaRuedasDe.t || 0) > 400) { pintaRuedasDe.t = performance.now(); const p = $('#panel'), r = p.classList.contains('cerrado') || innerWidth <= 900 ? innerWidth : p.getBoundingClientRect().left, s = panRuedas.el.style; s.position = 'fixed'; s.left = (enCabina() ? 10 : r - (chico() ? 180 : 262)) + 'px'; s.top = Math.round($('#arriba').getBoundingClientRect().bottom + 10) + 'px'; }
  panRuedas.pon(ruedasEn(a, t, SIM.DT));
}
const sinArrancar = (sim, d, t) => { const e = (q, x) => { if (q == null) return x; if (typeof q === 'number') return q; const w = sim.eventos.find(w => w.id + ':' + w.tipo === q); return w ? w.t : Infinity; }; return (d.sinMotor || []).some(q => t >= e(q.desde, 0) && t < e(q.hasta, Infinity)); };      // sinMotor: [{ desde, hasta }] = contacto dado y motor parado (segundos o 'A:suceso')
function pintaCuadro(sim, a, e, t, chica) {      // chica: solo en la cabina, para una vista pequeña
  if (cuadro.abierto && performance.now() - tCuadro > 400) colocaCuadro();
  const o = veh[a.d.id], va = E.esc.variantes[E.iVar], d = a.d, ap = D(d.id), pf = perfilDe(d.tipo, o.v.clave); if (!pf) { cuadro.pon(null); return; }
  const de = k => d[k] ?? va[k] ?? E.esc[k], quieto = !!(a.fijo || d.parado), apagado = (quieto && !d.enMarcha) || !!d.averiado || d.sinConductor || (d.motorApagado && sim.eventos.some(q => q.id + ':' + q.tipo === d.motorApagado && t >= q.t)), RU = a.fis && a.fis.propia ? ruedasEn(a, t, SIM.DT) : null, suelto = RU ? RU.esp || RU.tcs : !!a.fis && t >= a.fis.k0 * SIM.DT && Math.abs(e.v) > 0.6, fuerte = RU ? RU.abs : e.a < -6.3 && Math.abs(e.v) > 2 && !e.chocado, sinAbs = !!(d.agarre && d.agarre.abs === false) || d.abs === false || !!(d.fisica && d.fisica.abs === false);
  const inter = ap.emerg ? 'emerg' : e.inter || (ap.intIzq ? 'izq' : ap.intDer ? 'der' : null);
  const letra = (d.selector || []).reduce((x, [k, l]) => (typeof k === 'number' ? t >= k : sim.eventos.some(q => q.id + ':' + q.tipo === k && t >= q.t)) ? l : x, '');      // selector: [[0, 'D'], ['A:repite', 'R']], lo que pone el cuadro de un automático
  cuadro.pon({ v: o.v, letra, tipo: d.tipo, t, chica, vel: e.v, acel: e.a, motor: sinArrancar(sim, d, t) ? null : creaMotor(sim, a, pf.motor), aire: d.aire && valorA(d.aire, t, 9.4), encendido: !apagado, parado: quieto, noche: amb.datos.noche, luces: (ap.auto && e.luces) || lucesDe(d.id), inter,
    frenoMano: quieto && Math.abs(e.v) < 0.1, puerta: a.ptaT != null && t >= a.ptaT, cinturon: d.cinturon, absRoto: sinAbs, patina: suelto, absActua: fuerte && !sinAbs, mensaje: suelto ? (RU ? (RU.esp ? 'El ESP corrige' : 'Control de tracción') : 'Las ruedas patinan') : fuerte && !sinAbs ? 'ABS actuando' : '',
    temp: valorA(de('temperatura'), t, 90), comb: valorA(de('combustible'), t, 0.62), forzados: [E.esc.testigos, va.testigos, d.testigos, a.encendidos] });
}
function ponPestana(si) { E.pestana = !!si; marcaBotones(); }
function opEspejos(a) {
  const q = E.pestana && tienePestana(a) ? 1 : 0; pestV += (q - pestV) * (1 - Math.exp(-(pinta.dt || 0.016) * 9)); if (Math.abs(q - pestV) < 0.004) pestV = q;
  return { camara: cam, recuadros: E.espPan, pestana: pestV, luz: 1 - 0.72 * amb.datos.noche };
}
const pEspejo = new THREE.Vector3();
function reflejoDe(a) {      // por dónde le entran al conductor las luces de quien viene detrás: el espejo de dentro (si lo tiene) y cuánto devuelve ahora mismo
  const p = retrov.puestos; if (!p) return null; const q = p.l.find(x => x.n === 'int') || p.l[0]; if (!q || !q.reflejo.material) return null; veh[a.d.id].v.grupo.localToWorld(pEspejo.copy(q.c));
  return { p: pEspejo, k: q.n !== 'int' ? 0.5 : espejoSolo(a) ? 0.28 : 1 - 0.95 * pestV };
}
function reguladoDe(n) { const e = E.sim && espejoDe(actorSel().d.tipo, n); return e ? e.reg : null; }
function ponAvisoEspejo() {      // lo que se cuenta debajo de los botones de los retrovisores
  const a = E.sim && enCabina() ? actorSel() : null, hay = !!a && VISION[a.d.tipo].espejos.length > 0, int = hay && VISION[a.d.tipo].espejos.some(e => e.n === 'int'), solo = int && espejoSolo(a);
  $('#bPestana').hidden = !int || solo; $('#bPestana').classList.toggle('on', !!E.pestana); $('#notaEspejo').hidden = !hay;
  if (hay) $('#notaEspejo').textContent = (E.espPan ? 'En el espejo del coche se ve deformado, como en el de verdad; aquí, sin deformar.' : 'Los de fuera son curvos: enseñan más calle, pero todo parece más pequeño y más lejos de lo que está.') + (solo ? ' El espejo interior de este modelo se oscurece solo de noche: no lleva pestaña.' : int && E.pestana ? ' Pestaña en posición de noche: las luces de detrás casi no molestan, pero se ve peor lo que viene.' : '');
}
function ponEspPan(si) { E.espPan = !!si; try { localStorage.setItem('autoescuela-espejos', si ? '1' : ''); } catch (e) { /* sin sitio: no pasa nada */ } marcaBotones(); }
function elige(id) {
  if (id === E.sel || !ids().includes(id)) return;
  const antes = E.sel; E.sel = id; previo = null;
  if (!E.zonasAMano && ids().every(i => !!D(i).zonas === (i === antes))) { D(antes).zonas = false; D(id).zonas = true; }   // las zonas van con el elegido mientras no se hayan repartido a mano
  if (E.modo === 'seguir' && autoS && !E.tocada) ladoAuto(false); else if (E.modo === 'seguir' && E.lado) ponLado(E.lado, false, true);
  if (E.modo === 'retro' && !VISION[actorSel().d.tipo].espejos.length) ponModo('dentro', true);
  montaChips(); ultVe = ''; marcaBotones();
}

// ---------- Tiempo: pasos, marcadores y repetición ----------
function ir(t) { E.play = false; E.parada = null; E.tramo = null; E.t = lim(+t || 0, 0, E.sim.dur); }
function paso(d, q) { ir(q ? Math.round(E.t / FOT + d * q) * FOT : E.t + d * 0.5); }      // q: cuántos fotogramas (true, uno); sin decirlo, medio segundo
const marcas = () => E.marc.filter(m => m <= E.sim.dur);      // las que caben en esta versión (las demás se guardan, por si la otra dura más)
function guardaMarcas() { if (!E.esc) return; E.marcDe[E.esc.id] = E.marc; try { localStorage.setItem('autoescuela-marcas', JSON.stringify(E.marcDe)); } catch (e) { /* sin sitio: no pasa nada */ } }
function marca() {
  const i = E.marc.findIndex(m => Math.abs(m - E.t) < 0.12);
  if (i >= 0) E.marc.splice(i, 1); else { E.marc.push(+E.t.toFixed(3)); E.marc.sort((a, b) => a - b); }
  guardaMarcas(); E.tramo = null; montaResultado(); marcaBotones();
}
function marcaIr(d) { const x = d > 0 ? marcas().find(m => m > E.t + 0.02) : marcas().reverse().find(m => m < E.t - 0.02); if (x != null) ir(x); }
function marcasFuera() { E.marc = []; guardaMarcas(); E.tramo = null; montaResultado(); marcaBotones(); }
const tramoDe = t => { const M = marcas(), n = M.length; if (n > 1 && (t < M[0] - 1e-6 || t >= M[n - 1] - 1e-6)) return [M[n - 2], M[n - 1]];      // con el cursor fuera de las marcas (recién puesta la segunda, por ejemplo): el trozo entre las dos últimas
  let a = 0, b = E.sim.dur; for (const m of marcas()) { if (m <= t + 1e-6) a = m; else { b = m; break; } } return [a, b]; };   // el trozo entre los dos marcadores que rodean a t
function ponBucle(b) { if (!['no', 'todo', 'marc'].includes(b)) return; E.bucle = b; E.tramo = null; montaResultado(); marcaBotones(); }

// ---------- Pintar un fotograma ----------
// Desde dentro, los cristales de los retrovisores del modelo (metal pulido) devolvían el sol o la luna como una pantalla blanca: mientras se va dentro, menos pulidos.
const mates = new WeakMap();
function apagaBrillo(g, si) {
  g.traverse(m => {
    if (!m.isMesh || m.name !== 'metal' || Array.isArray(m.material)) return; const u = m.userData;
    if (!si) { if (u.pulido) { m.material = u.pulido; u.pulido = null; } return; }
    if (u.pulido) return; let c = mates.get(m.material);
    if (!c) { c = m.material.clone(); c.onBeforeCompile = m.material.onBeforeCompile; c.customProgramCacheKey = m.material.customProgramCacheKey; c.roughness = Math.max(0.65, c.roughness); c.color.multiplyScalar(0.45); mates.set(m.material, c); }
    u.pulido = m.material; m.material = c;
  });
}
function pinta() {
  pinta.vez = (pinta.vez || 0) + 1; recon.tic();
  if (extras) extras.ponTiempo(E.t); if (piezas) piezas.ponTiempo(E.t); for (const m of metros) m.ponTiempo(E.t);
  ayudas.ponTiempo(E.t, enCabina());
  if (suelo && suelo.ponTiempo) suelo.ponTiempo(E.t);      // las luces de los semáforos, como están en este instante
  const sim = E.sim, t = E.t, W = innerWidth, H = innerHeight; vistaLuz.paso(t);
  const estados = {}; for (const a of sim.actores) { estados[a.d.id] = estado(sim, a, t); }
  const aSel = actorSel(), eSel = estados[aSel.d.id], cab = enCabina(), zSel = D(aSel.d.id).zonas;
  const dest = (performance.now() / 1000 * 1.5) % 1 < 0.5;

  for (const a of sim.actores) {
    const e = estados[a.d.id], o = veh[a.d.id], es = a === aSel; o.cab = e.cab; const p = D(a.d.id), gen = (p.auto && e.luces) || lucesDe(a.d.id);      // hay escenas que dicen qué luces lleva cada uno
    o.v.grupo.position.set(e.x, e.z ?? alto(e.x, e.y, e.h), -e.y); o.v.grupo.rotation.y = e.h; o.v.grupo.rotation.z = e.cz ?? cuesta(e.x, e.y, e.h);
    const dentro = cab && es && !(piezas && piezas.ojos && piezas.ojos(a.d.id, t));   // (si quien conduce ha bajado, se le sigue fuera) desde dentro se enseña la cabina; desde fuera, el modelo real
    if (o.v.ponInterior && o.dentro !== dentro) { o.dentro = dentro; o.v.ponInterior(dentro); apagaBrillo(o.v.grupo, dentro); amb.sombras(4); }
    if (o.v.ponRuedas) { const k = wrap(pos(a.ru, e.s + 1.5)[2] - pos(a.ru, e.s - 1.5)[2]) / 3; o.v.ponRuedas(e.rod ?? e.s, e.volante ?? Math.atan((a.T.rem ? 3.8 : a.T.L * 0.62) * k), e.v); }
    if (E.mundo && !a.fijo) o.v.grupo.visible = e.x > -800;      // el que ahora no está en la calle
    ponGolpe(o, a.d.id, t);      // después de las ruedas: en una caída, la moto ya no se inclina por la curva
    if (o.v.remolque && e.rem) { o.v.remolque.position.set(e.rem[0], alto(e.rem[0], e.rem[1]), -e.rem[1]); o.v.remolque.rotation.y = e.rem[2]; o.v.remolque.rotation.z = cuesta(e.rem[0], e.rem[1], e.rem[2]); if (o.v.ponCola) o.v.ponCola(e.rem, e.h); }
    const izq = e.inter === 'izq' || e.inter === 'emerg' || p.intIzq || p.emerg, der = e.inter === 'der' || e.inter === 'emerg' || p.intDer || p.emerg;
    o.v.ponLuces({ emergenciaAzul: a.d.urgencia !== false, rotativo: a.d.rotativo !== false, pos: !!gen.pos, cruce: !!gen.cruce, carretera: !!gen.carretera, nieblaDel: !!gen.nieblaDel, nieblaTras: !!gen.nieblaTras,
      freno: e.freno || !!p.freno, atras: e.atras || !!p.atras, intIzq: !!izq && dest, intDer: !!der && dest });
    if (o.v.ponV16) o.v.ponV16(!!e.v16);      // la baliza de avería
    // color bajo el vehículo según lo vea o no el conductor elegido
    let z = null; if (!es && zSel && !sinChivatos()) z = comoVe(aSel, eSel, a, e, estados);
    o.halo.visible = !!z; if (z) { o.halo.userData.m.material.opacity = 0.5 - 0.25 * amb.datos.noche; if (o.haloRem) o.haloRem.userData.m.material.opacity = 0.5 - 0.25 * amb.datos.noche; o.halo.position.set(e.x, 0.07 + (e.z ?? alto(e.x, e.y, e.h)), -e.y); o.halo.rotation.set(0, e.h, e.cz ?? cuesta(e.x, e.y, e.h)); o.halo.userData.m.material.color.setHex(COLHALO[z.z]); }
    if (o.haloRem) { o.haloRem.visible = !!z && !!e.rem; if (z && e.rem) { o.haloRem.position.set(e.rem[0], 0.07 + alto(e.rem[0], e.rem[1]), -e.rem[1]); o.haloRem.rotation.set(0, e.rem[2], cuesta(e.rem[0], e.rem[1], e.rem[2])); o.haloRem.userData.m.material.color.setHex(COLHALO[z.z]); } }
    o.ve = z;
  }

  if (piezas && piezas.sobre) piezas.sobre(t, { veh, cabina: cab ? aSel.d.id : null });      // lo que va pegado a un vehículo (medidor de los frenos)

  if (rayosE) { const a = aSel, e = eSel, k = wrap(pos(a.ru, e.s + 1.5)[2] - pos(a.ru, e.s - 1.5)[2]) / 3, t0 = Math.max(0, t - 0.12), t1 = Math.min(sim.dur ?? 1e9, t + 0.12); rayosE.cuadro({ id: a.d.id, estado: e, antes: estado(sim, a, t0), despues: estado(sim, a, t1), lapso: Math.max(0.05, t1 - t0), dt: pinta.dt || 0.016, dentro: cab, volante: e.volante ?? Math.atan((a.T.rem ? 3.8 : a.T.L * 0.62) * k), avance: e.rod ?? e.s }); }
  // zonas de visión de cada vehículo que las tenga encendidas
  for (const a of sim.actores) {
    const d = D(a.d.id), z = zonasDe[a.d.id];
    const rueda = tumbado(sim, a.d.id, t);      // quien cae, vuelca o está tumbado no mira a ningún sitio; los demás, siempre encendidas
    if (!d.zonas || rueda || sinChivatos()) { if (z) z.malla.visible = false; continue; }
    const tapan = [];
    for (const o of sim.actores) {
      const eo = estados[o.d.id];
      if (o === a) { if (eo.rem) tapan.push({ x: eo.rem[0], y: eo.rem[1], h: eo.rem[2], L: o.T.rem.L, W: o.T.rem.W, de: 'su remolque' }); if (eo.rem && eo.rem.rem) tapan.push({ x: eo.rem.rem[0], y: eo.rem.rem[1], h: eo.rem.rem[2], L: o.T.rem.rem.L, W: o.T.rem.rem.W, de: 'su remolque' }); }
      else if (o.T.alto) for (const R of rects(o.d.tipo, eo)) tapan.push({ ...R, de: nombreDe(o) });
    }
    pintaZonas(a, estados[a.d.id], tapan, E.simN + '|' + t + '|' + (d.zDel ? 1 : 0) + (d.zLat ? 1 : 0) + (d.zTras ? 1 : 0) + '|' + regN);
    const m = zonasDe[a.d.id].malla; m.visible = true; m.material.opacity = 1 - 0.5 * amb.datos.noche;   // de noche las zonas se apagan para no deslumbrar
  }
  for (const g of grupoRutas.children) g.visible = !!D(g.userData.id).ruta;
  pintaFrenos(estados, t);

  // cámara
  vuelveSola(); guionCam(false);
  const pv = { x: eSel.x, y: eSel.z ?? altoCam(eSel.x, eSel.y, eSel.h), z: -eSel.y, h: E.mundo ? libre.rumboCam(eSel.h, pinta.dt || 0.016) : eSel.rumbo ?? eSel.h };      // en una tijera, el rumbo del remolque: la cabina gira de golpe
  if (E.modo === 'seguir') {
    if (girando && previo && E.lado) {      // OrbitControls ya ha girado la cámara alrededor de lo que mira: ese es el ángulo nuevo respecto al vehículo
      esf.setFromVector3(vA.copy(cam.position).sub(ctl.target).applyAxisAngle(UP, -previo.h)); relS.theta = relO.theta = esf.theta; relS.phi = relO.phi = esf.phi; relS.radius = relO.radius = esf.radius;
    }
    girando = false;
    if (autoS && E.lado && !E.tocada) sigueAuto(pv, pinta.dt || 0.016);
    else if (E.lado) {      // atada al vehículo: va con él y gira con él
      const k = 1 - Math.exp(-(pinta.dt || 0.016) * 7);
      relS.radius += (relO.radius - relS.radius) * k; relS.phi += (relO.phi - relS.phi) * k; relS.theta += wrap(relO.theta - relS.theta) * k; relT.lerp(relTO, k);
      vT.copy(relT).applyAxisAngle(UP, pv.h); ctl.target.set(pv.x + vT.x, pv.y + 0.8 + vT.y, pv.z + vT.z);
      cam.position.copy(ctl.target).add(vA.setFromSpherical(relS).applyAxisAngle(UP, pv.h)); if (E.mundo) libre.ajusta(cam.position, ctl.target, pinta.dt || 0.016);
    } else if (previo) {      // sin lado: va con él, pero no gira
      vT.set(pv.x - previo.x, pv.y - previo.y, pv.z - previo.z); cam.position.add(vT); ctl.target.add(vT);
      if (vuelo) { vuelo.p0.add(vT); vuelo.q0.add(vT); vuelo.p1.add(vT); vuelo.q1.add(vT); }
    }
    previo = pv;
  }
  if (!cab && piezas && piezas.plano && !E.tocada && !vuelo && ((E.modo === 'libre' && enc) || (E.modo === 'seguir' && E.lado && E.lado !== 'fijo'))) piezas.plano(t, cam.position, ctl.target);      // se acerca a quien baja y hace algo (planos_accion.js)
  if (cab) {
    const o = veh[aSel.d.id], V = VISION[aSel.d.tipo];
    const ojo = o.v.ojo ? v3.copy(o.v.ojo) : v3.set(V.ojo[0], V.alto, -V.ojo[1]); if (o.cab) { ojo.x += o.cab[0]; ojo.z -= o.cab[1]; }      // la cabeza, movida (sim.js, cabeza)
    o.v.grupo.updateMatrixWorld(); cam.position.copy(o.v.grupo.localToWorld(ojo));
    if (E.modo === 'retro' && E.miraDe !== aSel.d.id + E.espejo + !!o.cargado) miraEspejo();
    if (E.mirar === 'O') { const o = estados[aQuienMira()]; if (o) { const dx = o.x - eSel.x, dy = o.y - eSel.y, d = Math.hypot(dx, dy); if (d > 1) { E.yaw = lim(wrap(Math.atan2(dy, dx) - eSel.h) / RAD, -150, 150); E.pitch = lim(-Math.atan2(0.5, d) / RAD, -20, -2); } } }      // la cabeza sigue al otro
    const kf = 1 - Math.exp(-(pinta.dt || 0.016) * (E.mirar === 'O' ? 7 : 18)); E.yawV = (E.yawV ?? E.yaw) + (E.yaw - (E.yawV ?? E.yaw)) * kf; E.pitchV = (E.pitchV ?? E.pitch) + (E.pitch - (E.pitchV ?? E.pitch)) * kf;   // la cabeza gira suave
    const gi = E.mirar === 'F' ? (piezas && piezas.giro && piezas.giro(aSel.d.id, t)) || ayudas.giro(aSel.d.id, t) : null, yG = E.yawV + (gi ? gi[0] : 0), pG = E.pitchV + (gi ? gi[1] : 0);      // la cabeza de quien conduce se va a otra cosa (ayudas.js)
    const ya = eSel.h + yG * RAD, pi = pG * RAD + (eSel.cz ?? cuesta(eSel.x, eSel.y, eSel.h)) * Math.cos(yG * RAD);
    cam.up.set(0, 1, 0); const oj = piezas && piezas.ojos && piezas.ojos(aSel.d.id, t);      // ha bajado del coche: se ve lo que ve al andar (persona_actua.js)
    if (oj) { const y2 = oj.h + yG * RAD, p2 = (E.pitchV + oj.alto) * RAD; cam.position.set(...oj.p); cam.lookAt(oj.p[0] + Math.cos(y2) * Math.cos(p2), oj.p[1] + Math.sin(p2), oj.p[2] - Math.sin(y2) * Math.cos(p2)); }
    else cam.lookAt(cam.position.x + Math.cos(ya) * Math.cos(pi), cam.position.y + Math.sin(pi), cam.position.z - Math.sin(ya) * Math.cos(pi));
  } else {
    if (paris && paris.camara(pinta.dt || 0.016)) { /* a pie, en una foto de calle o en una 360: la cámara la lleva plaza_paris.js */ } else {
    if (vuelo) { const k = Math.min(1, (performance.now() - vuelo.t0) / 1000 / vuelo.dur), q = k * k * (3 - 2 * k); cam.position.lerpVectors(vuelo.p0, vuelo.p1, q); if (vuelo.arco) cam.position.y += vuelo.arco * Math.sin(Math.PI * q); ctl.target.lerpVectors(vuelo.q0, vuelo.q1, q); if (k >= 1) vuelo = null; }
    ctl.update();
    { const n = cam.position.y > 28 ? Math.min(7, cam.position.y * 0.028) : 0.3; if (Math.abs(n - cam.near) > cam.near * 0.08) { cam.near = n; cam.updateProjectionMatrix(); } }      // de lejos, el corte cercano se aparta: así no parpadean los suelos que casi se tocan
    }
    if (E.modo === 'seguir' && E.lado) {      // la rueda solo acerca (se conserva el lado); girar o desplazar la suelta (sueltaLado)
      const r = cam.position.distanceTo(ctl.target);
      if (Math.abs(r - relS.radius) > 1e-3) { relO.radius = lim(relO.radius + r - relS.radius, ctl.minDistance, ctl.maxDistance); relS.radius = r; }
    }
  }

  if (paris) paris.paso(pinta.dt || 0.016);
  // el panel tapa la derecha: se descentra la imagen para que lo importante quede en la parte libre
  const chi = chico(), corr = zona ? W / 2 - (zona.x0 + zona.x1) / 2 : (!$('#panel').classList.contains('cerrado') && W > 900) ? 168 : 0, corrY = zona ? H / 2 - (zona.y0 + zona.y1) / 2 : 0;
  if (corr !== pinta.corr || corrY !== pinta.corrY) {
    const k = zona && pinta.corr != null && Math.abs(corr - pinta.corr) + Math.abs(corrY - pinta.corrY) > 1 ? 1 - Math.exp(-(pinta.dt || 0.016) * 9) : 1;      // en el teléfono, de un sitio a otro sin salto
    pinta.corr = k === 1 ? corr : pinta.corr + (corr - pinta.corr) * k; pinta.corrY = k === 1 ? corrY : pinta.corrY + (corrY - pinta.corrY) * k;
    if (pinta.corr || pinta.corrY) cam.setViewOffset(W, H, pinta.corr, pinta.corrY, W, H); else cam.clearViewOffset();
  }
  // dibujo principal
  if (sim.g.tipo === 'tramo' || E.esc.abierto) amb.centra(ctl.target.x, ctl.target.z);
  if (t !== pinta.tAnt) { pinta.tAnt = t; amb.sombras(2); }
  cuentaLuces(); abreTunel();
  if (preparando) { colocaRotulos.fuera = true; $('#rotulos').style.visibility = 'hidden'; pintaUI(estados, aSel); return; }
  if (colocaRotulos.fuera) { colocaRotulos.fuera = false; $('#rotulos').style.visibility = ''; }
  esperaNuevos(); if (preparando) return;
  for (const a of sim.actores) if (a.d.sinEspejo && !veh[a.d.id].roto && veh[a.d.id].cargado) { veh[a.d.id].roto = true; retrov.rompe(veh[a.d.id], a.d.tipo, VISION[a.d.tipo], a.d.sinEspejo); }      // el espejo que falta se ve también desde fuera
  const Vsel = VISION[aSel.d.tipo], conEsp = cab && Vsel.espejos.length > 0;
  if (conEsp) retrov.pinta(veh[aSel.d.id], aSel.d.tipo, Vsel, eSel.h, g => cuesta(eSel.x, eSel.y, eSel.h) * Math.cos(g * RAD), E.modo === 'retro' ? E.espejo : '', aSel.d.sinEspejo, opEspejos(aSel)); else retrov.fuera();
  if (cab || cuadro.abierto) pintaCuadro(sim, aSel, eSel, t); else if (cuadro.malla.parent) cuadro.pon(null);
  if (cuadro.malla.parent) cuadro.malla.visible = cab;
  deslumbre.pon({ sim, yo: aSel, t, dentro: cab, espejo: conEsp ? reflejoDe(aSel) : null, noche: amb.datos.noche, sol: solEnCara(), frio: E.hora === 'amanecer', atras: !!E.esc.solAtras, siempre: !!E.esc.brillo || (E.esc.real || []).some(q => q.que === 'sol') });
  if (E.tiempo.lluvia + E.tiempo.nieve + E.tiempo.granizo > 0 || amb.P.mojado > 0) amb.ponCoches(cerrados(t));
  ponLuna(cab, aSel, eSel, t); ojos.pon(ojosAhora(), amb.datos.noche); ayudas.antes();
  if (cab && comparador.abierto) comparador.cierra();
  renderer.setViewport(0, 0, W, H); const partida = comparador.pinta(); if (!partida) amb.pinta(); pintaRuedasDe(aSel, t); if (renderer.info.programs.length !== pinta.nProg) { fijaProgramas(); pinta.nProg = renderer.info.programs.length; }

  // retrovisores en pantalla
  if (conEsp && E.espPan) {
    const areaW = W - (!$('#panel').classList.contains('cerrado') && W > 900 ? 336 : 0), y0 = Math.round($('#arriba').getBoundingClientRect().bottom) + 12;
    retrov.pantalla(W, H, areaW, y0, chi ? bordes.b - 34 : H - (H < 520 ? 100 : 170), E.modo === 'retro' ? E.espejo : '');
  } else retrov.sinPantalla();

  // nombres, capturas, reglas y marca del golpe
  ponVeda(estados);
  for (const a of sim.actores) {
    const e = estados[a.d.id], n = veh[a.d.id].nombre;
    if (E.mundo || !D(a.d.id).nombre || (cab && a === aSel) || callado(a) || sinRotulo(a, t)) { n.style.display = 'none'; n._ya = false; continue; }
    if (a === aSel) n.dataset.sel = 1; else delete n.dataset.sel;
    const yN = (e.z ?? alto(e.x, e.y, e.h)) + (a.T.alto ? 3.6 : 1.9), enE = conEsp && E.espPan && E.modo === 'retro' && retrov.enEspejo(e.x, yN, -e.y, E.espejo);
    if (enE) cola.push({ d: n, x: enE[0], y: enE[1] }); else cuelga(n, e.x, yN, -e.y);
  }
  for (const f of E.fotos) for (const q of f.rots) cuelga(q.r, q.x, q.y, q.z);
  reglas.pinta(cuelga); recon.rotula(cuelga);
  if (E.choque && t >= E.choque.t) {
    const ea = estados[E.choque.id], eb = estados[E.choque.con] || ea;
    let bx = eb.x, by = eb.y; if (eb.rem && Math.hypot(eb.rem[0] - ea.x, eb.rem[1] - ea.y) < Math.hypot(bx - ea.x, by - ea.y)) { bx = eb.rem[0]; by = eb.rem[1]; }
    v3.set((ea.x + bx) / 2, 1.2 + alto((ea.x + bx) / 2, (ea.y + by) / 2), -(ea.y + by) / 2);
    cuelga(golpe, v3.x, v3.y, v3.z);
  } else { golpe.style.display = 'none'; golpe._ya = false; }
  $('#rotulos').classList.toggle('enGolpe', !!E.choque && t >= E.choque.t && t < E.choque.t + 1.2);      // en el golpe, los nombres se atenúan
  colocaRotulos();

  if (ayudas.hay) { const r = $('#abajo').getBoundingClientRect(); ayudas.pinta({ W, H, der: !$('#panel').classList.contains('cerrado') && W > 900 ? W - 336 : W, abajo: r.height ? r.top : H, tapado: !$('#vEscenas').hidden, espejos: n => { const s = conEsp && E.espPan ? retrov.S.find(q => q.n === n && q.caja) : null; return s ? s.marco.getBoundingClientRect() : null; } }); }
  if (ventanas.hay && !partida) ventanas.pinta();
  if (ocup && $('#fichaGolpe').hidden) cierraOcup();
  pintaUI(estados, aSel);
}

// ---------- Ventanas pequeñas y modo clase (ventanas.js y clase.js) ----------
const deslumbre = creaDeslumbre({ scene, cam, sol: amb.sol, estado, largas: (a, e) => { const p = D(a.d.id); return !!((p.auto && e.luces) || lucesDe(a.d.id)).carretera; } });
// ---------- La luna del coche (parabrisas.js) ----------
// Manda lo puesto a mano; si no, lo que pide la versión (Bien o Mal) o la escena; y si no pide nada, con lluvia se moja y andan las escobillas.
const lunaCoche = creaParabrisas({ renderer, scene, cam, sol: amb.sol }); const visera = creaVisera({ cam }); amb.ponCristal(juntaPases(lunaCoche.pase, visera.pase)); let lunaLista = 0, lunaPromesa = null;
// Los habitáculos de ahora mismo, para que no llueva dentro: del coche, de la luna trasera al arranque del parabrisas; de los altos, todo
const AL_AIRE = /^(peaton|ciclista|moto|ciclomotor|patinete|jinete|caballo|oveja|vaca|perro|ciervo|jabali|silla|carruaje|tranvia|tren)/;
function cerrados(t) {
  const l = []; for (const a of E.sim.actores) { const T = TIPOS[a.d.tipo]; if (!T || AL_AIRE.test(a.d.tipo)) continue; const e = posActor(a.d.id).e; if (!e) continue; const V = VISION[a.d.tipo], y = alto(e.x, e.y, e.h), ojo = (V && V.alto) || (T.alto ? 2.2 : 1.2);
    l.push({ x: e.x, z: -e.y, h: e.h, y, x0: -T.L * 0.48, x1: T.L * (T.alto ? 0.5 : 0.29), w: T.W / 2, alto: ojo + (T.alto ? 0.75 : 0.32) });
    if (a.d.tipo === 'bus_articulado' && e.rem) l.push({ x: e.rem[0], z: -e.rem[1], h: e.rem[2], y, x0: -T.rem.L * 0.48, x1: T.rem.L * 0.5, w: T.rem.W / 2, alto: ojo + 0.75 }); } return l;
}
// Los problemas de vista: manda lo puesto a mano; si no, lo que pide la versión o la escena (vista: { astig: 0.4 })
const ojos = creaOjos({ cam }); amb.ponOjos(ojos.pase); const ojosEscena = () => { const e = E.esc, v = e && e.variantes[E.iVar], q = (v && v.vista) || (e && e.vista); return q ? ponSano(q) : null; };
const ojosAhora = () => E.ojosMano || ojosEscena() || SANO;
function ponProblemas(q) { E.ojosMano = q ? ponSano(q, ojosAhora()) : null; marcaBotones(); }      // ponProblemas({ astig: 0.5 }) cambia lo que nombra; ponProblemas(null) vuelve a lo de la escena
const grande05 = () => /camion|rigido|bus|gondola|hormig|especial/.test(actorSel()?.d.tipo || '') ? 0.8 : 0.5; let ultOjos = '';
function pintaOjos() {
  const v = ojosAhora(), k = JSON.stringify(v) + !!E.ojosMano + grande05(); if (k === ultOjos) return; ultOjos = k;
  document.querySelectorAll('#vistaC input').forEach(i => { const p = PROBLEMAS.find(q => q.k === i.dataset.o), x = v[p.k]; if (document.activeElement !== i && Math.abs(+i.value - x) > 0.01) i.value = x; i.nextElementSibling.textContent = p.sub ? p.txt(x) : x > 0.004 ? p.txt(x) : 'no'; if (p.sub) i.parentElement.hidden = !(v[p.sub] > 0.004); });
  $('#ojosGafas').classList.toggle('on', v.gafas); $('#ojosGafas').disabled = !corregible(v); $('#ojosMitad').classList.toggle('on', v.mitad); $('#ojosSano').classList.toggle('on', !malVe(v)); $('#ojosEscena').classList.toggle('on', !E.ojosMano); $('#ojosDice').textContent = juicio(v, grande05()); $('#vistaC summary').textContent = malVe(v) ? 'Vista del conductor: puesta' : 'Vista del conductor';
}
function preparaLuna() { return lunaPromesa || (lunaLista = 1, lunaPromesa = lunaCoche.prepara().then(() => { lunaLista = 2; fijaProgramas(); })); }
const ayudas = creaAyudas({ THREE, renderer, scene, cam, alto, veh, espejo: n => retrov.mira(n), oculta: () => [grupoRutas, ...Object.values(zonasDe).map(z => z.malla), ...Object.values(veh).flatMap(o => [o.halo, o.haloRem])] });      // oculta: lo pintado en el suelo que no sale en la cámara de atrás
const cristalEscena = () => { const e = E.esc, v = e && e.variantes[E.iVar]; return (v && v.cristal) || (e && e.cristal) || null; };
const conCristal = e => !!e && (!!e.cristal || e.variantes.some(v => v.cristal));
// Lo que moja el cristal ahora mismo: lluvia, nieve que se derrite o granizo, más cuanto más cae. Con las gotas van solas las escobillas, más deprisa si aprieta.
function aguaDelTiempo() { const f = E.tiempo.lluvia || 0, n = E.tiempo.nieve || 0, g = E.tiempo.granizo || 0, x = Math.max(f > 0.03 ? 0.12 + 0.55 * f : 0, n > 0.03 ? 0.1 + 0.32 * n : 0, g > 0.03 ? 0.08 + 0.3 * g : 0); return x ? { agua: x, limpia: f > 0.65 || n > 0.75 ? 2 : 1, ...(n > 0.4 ? { vaho: 0.18 * n } : null) } : null; }
const tiempoTocado = () => { const q = E.esc && amb.entiende(E.esc.ambiente), t = q ? q.tiempo : {}; return ['lluvia', 'nieve', 'granizo'].some(k => Math.abs((E.tiempo[k] || 0) - (t[k] || 0)) > 0.03); };
function cristalDe() {      // a mano manda; si no, lo de la escena; y si se ha cambiado el tiempo, el agua del cristal va con él
  if (E.cristalMano) return E.cristalMano; const q = cristalEscena(), w = aguaDelTiempo(); if (!q) return w; if (!tiempoTocado()) return q; return { ...q, agua: w ? w.agua : 0, ...(q.limpia != null || w ? { limpia: q.limpia === 0 ? 0 : w ? w.limpia : 0 } : null) };
}
// De dónde viene la luz que molesta: el sol bajo, o el reflejo del sol en un cristal (brillo: { x, y, z, t0, t1 } de la escena, en metros del plano, o { de: actor, dx, dy, z }: pegado a ese vehículo)
const dirBrillo = new THREE.Vector3();
function solEnCara() {
  if (!(E.hora === 'atardecer' || E.hora === 'amanecer') || amb.P.tapado >= 0.3) return null; const b = E.esc.brillo; if (!b) return amb.dirSol;
  if (E.t < (b.t0 || 0) || E.t > (b.t1 || 1e9)) return null;
  if (b.de) { const a = E.sim.actores.find(o => o.d.id === b.de), e = a && estado(E.sim, a, E.t); if (!e) return null; const c = Math.cos(e.h), s = Math.sin(e.h), dx = b.dx || 0, dy = b.dy || 0; return dirBrillo.set(e.x + c * dx - s * dy, (b.z || 1.2) + alto(e.x, e.y, e.h), -(e.y + s * dx + c * dy)).sub(cam.position).normalize(); }
  return dirBrillo.set(b.x, b.z || 1.4, -b.y).sub(cam.position).normalize();
}
const colLuna = new THREE.Color();
// El casco de quien conduce la moto: casco, pantalla subida y tinte. Manda lo puesto a mano; si no, lo que pide la versión o la escena (visera: { casco, sube, tinte }).
const viseraEscena = () => { const e = E.esc, v = e && e.variantes[E.iVar]; return (v && v.visera) || (e && e.visera) || null; };
const viseraAhora = () => { const a = actorSel(); return a ? viseraDe(a.d.tipo, viseraEscena(), E.viseraMano, E.sim, E.t) : null; };
function ponVisera(q) { if (!q) E.viseraMano = null; else { const n = { ...(E.viseraMano || {}) }; if (CASCOS.some(c => c[0] === q.casco)) n.casco = q.casco; for (const k of ['sube', 'tinte']) if (Number.isFinite(q[k])) n[k] = lim(q[k], 0, 1); E.viseraMano = n; } marcaBotones(); }
let visLista = false, vMueve = 0;
function subeVisera(a) {      // sube o baja poco a poco, como con la mano
  const v = viseraAhora(); if (!v) return; const de = v.sube, t0 = performance.now(), yo = ++vMueve; const paso = () => { if (yo !== vMueve) return; const k = Math.min(1, (performance.now() - t0) / 420), q = k * k * (3 - 2 * k); ponVisera({ sube: de + (a - de) * q }); if (k < 1) requestAnimationFrame(paso); }; paso(); }
function ponVis(cab, a, e, t) {
  const vis = cab ? viseraDe(a.d.tipo, viseraEscena(), E.viseraMano, E.sim, t) : null; if (!vis) { visera.pon(null); return false; } const v = (Math.abs(e.v) || 0) * 3.6, q = E.cristalMano || (cristalEscena() ? cristalDe() : null), c = q ? (() => { const n = { ...LIMPIO }; for (const k in n) n[k] = k === 'hueco' ? !!valorEn(q[k], E.sim, t, true) : valorEn(q[k], E.sim, t, k === 'limpia'); return n; })() : null;
  visera.pon({ vis, cr: sobreLaPantalla(c, vis, E.tiempo, v), t, s: e.s || 0, v, lluvia: Math.min(1, (E.tiempo.lluvia || 0) + 0.7 * (E.tiempo.nieve || 0)), noche: amb.datos.noche, sol: E.hora === 'noche' ? null : amb.dirSol, fSol: Math.min(1, amb.P.sol / 3.2) * (1 - amb.P.tapado) }); if (!visLista) { visLista = true; requestAnimationFrame(fijaProgramas); } return true;
}
function ponLuna(cab, a, e, t) {
  if (ponVis(cab, a, e, t)) { lunaCoche.pase.enabled = false; return; }
  const c = cab ? cristalDe() : null; if (!c) { lunaCoche.pase.enabled = false; return; }
  preparaLuna(); if (lunaLista < 2) { lunaCoche.pase.enabled = false; return; }      // los sombreadores se preparan aparte, sin parar la página
  const o = veh[a.d.id], V = VISION[a.d.tipo], q = v3.copy(o.v.ojo || vA.set(V.ojo[0], V.alto, -V.ojo[1])); if (o.cab) { q.x += o.cab[0]; q.z -= o.cab[1]; } cam.updateMatrixWorld(); const br = E.esc.brillo && solEnCara();      // un reflejo del sol da menos que el sol
  lunaCoche.pon({ dentro: cab, sim: E.sim, yo: a, t, grupo: o.v.grupo, ojo: q, V, v: Math.abs(e.v) || 0, cristal: c, estado, noche: amb.datos.noche, dirSol: E.hora === 'noche' ? null : br || amb.dirSol, colSol: colLuna.copy(amb.P.colSol).multiplyScalar(2.4), fSol: Math.min(1, amb.P.sol / 3.2) * (1 - amb.P.tapado) * (br ? 0.35 : 1) });
}
function ponCristal(c) {      // a mano: ponCristal({ agua: 0.8 }) cambia lo que nombra; ponCristal(null) vuelve a lo de la escena y el tiempo
  if (!c) E.cristalMano = null; else { const b = E.cristalMano || cristalAhora(), n = { ...LIMPIO, ...b }; for (const k in c) if (k in LIMPIO) n[k] = k === 'hueco' ? !!c[k] : lim(+c[k] || 0, 0, k === 'limpia' ? 2 : 1); if (n.limpia) n.limpia = Math.round(n.limpia); E.cristalMano = n; }
  marcaBotones();
}
let ultLuna = '', ultVis = '';
function pintaVisera() {      // los botones del casco, en el mismo apartado que el parabrisas
  const v = viseraAhora(), k = JSON.stringify(v) + !!E.viseraMano; if (k === ultVis) return; ultVis = k; $('#visera').hidden = !v; $('#luna summary').textContent = v ? 'Visera del casco' : 'Parabrisas'; if (!v) return;
  document.querySelectorAll('#visera [data-c0]').forEach(b => b.classList.toggle('on', b.dataset.c0 === v.casco)); document.querySelectorAll('#visera [data-s]').forEach(b => { b.disabled = v.casco === 'sin'; b.classList.toggle('on', v.casco !== 'sin' && (+b.dataset.s === 0 ? v.sube < 0.04 : +b.dataset.s === 1 ? v.sube > 0.8 : v.sube >= 0.04 && v.sube <= 0.8)); });
  const i = $('#viSube'); if (document.activeElement !== i) i.value = v.sube; i.disabled = v.casco === 'sin'; i.nextElementSibling.textContent = v.sube < 0.02 ? 'cerrada' : Math.round(v.sube * 100) + ' %'; $('#viTinte').classList.toggle('on', v.tinte > 0.3); $('#viTinte').disabled = v.casco === 'sin'; $('#viEscena').classList.toggle('on', !E.viseraMano);
}
function pintaLuna() {
  pintaVisera();      // los deslizadores del panel, como está la luna en este momento
  const c = cristalAhora(), k = JSON.stringify(c) + !!E.cristalMano; if (k === ultLuna) return; ultLuna = k;
  document.querySelectorAll('#luna input').forEach(i => { const x = c[i.dataset.c] || 0; if (document.activeElement !== i && Math.abs(+i.value - x) > 0.02) i.value = x; i.nextElementSibling.textContent = x > 0.005 ? Math.round(x * 100) + ' %' : 'nada'; });
  document.querySelectorAll('#luna [data-l]').forEach(b => b.classList.toggle('on', +b.dataset.l === c.limpia)); $('#lunaHueco').classList.toggle('on', c.hueco); $('#lunaLimpia').classList.toggle('on', !Object.values(c).some(Boolean)); $('#lunaEscena').classList.toggle('on', !E.cristalMano);
}
function cristalAhora() { const c = cristalDe(), n = { ...LIMPIO }; if (c) for (const k in n) n[k] = k === 'hueco' ? !!valorEn(c[k], E.sim, E.t, true) : valorEn(c[k], E.sim, E.t, k === 'limpia'); return n; }
const cuadroChico = (o, si) => { const a = E.sim.actores.find(x => veh[x.d.id] === o); if (si && a) { const t = E.t, e = estado(E.sim, a, t); pintaCuadro(E.sim, a, e, t, true); cuadro.malla.visible = true; } else cuadro.malla.visible = false; };      // el cuadro, también en las vistas pequeñas desde dentro
const ventanas = creaVentanas({ cuadro: cuadroChico, THREE, renderer, scene, E, veh, VISION, nombreDe, planta: plantaV, actores: () => E.sim.actores, pocas: () => TELEFONO || E.nivel === 0,
  hueco: () => { const r = $('#abajo').getBoundingClientRect(); return [r.left, r.top, r.width]; }, alCambiar: () => { const b = $('#bVentana'); b.disabled = ventanas.llena; b.classList.toggle('on', ventanas.hay > 0); reencuadra(); }, tactil: () => chico() || TELEFONO });
const clase = creaClase({ E, ESCENAS, montaEscena: abreEscena, ordenVar, grupoDe, almacen: { getItem: k => localStorage.getItem(k), setItem: (k, v) => localStorage.setItem(k, v) },
  alCambiar: () => { if (!$('#vEscenas').hidden) montaEscenas(); pintaClase(); } });
let panelAntes = false;      // si el panel estaba abierto al entrar en el modo clase
function pintaClase() { if (!E.esc) return; const s = clase.sitio(); $('#claseSitio').textContent = (s.lista ? 'Mi clase' : 'Grupo') + ': ' + (s.i || '–') + ' de ' + s.n; }
function ponClase(si) {
  if (si === !$('#clase').hidden) return; const cerrado = $('#panel').classList.contains('cerrado');
  if (si) { panelAntes = !cerrado; if (!cerrado) $('#pliega').onclick(); } else if (panelAntes && cerrado) $('#pliega').onclick();
  document.body.classList.toggle('clase', si); $('#clase').hidden = !si; $('#bClase').classList.toggle('on', si); pintaClase(); ventanas.coloca(); reencuadra();
}
function ponLetra(si) { document.body.classList.toggle('grande', si); $('#bLetra').classList.toggle('on', si); try { localStorage.setItem('autoescuela-letra', si ? '1' : ''); } catch (e) { /* no se guarda */ } ventanas.coloca(); }

// ---------- Interfaz ----------
let ultParada = null, ultRot = null, ultVe = '', ultReloj = '', ultTramo = '';
function pintaUI(estados, aSel) {
  const sim = E.sim, t = E.t;
  let r = E.rotulos[0]; for (const x of E.rotulos) if (x.t <= t + 1e-6) r = x;
  if (E.tEnt && t >= E.tEnt - 1e-6 && t < E.tEnt + 2.5 && r.t < E.tEnt) r = E.rotulos[0];      // se ha entrado a media escena: primero, de qué va
  if (r !== ultRot) { ultRot = r; $('#rotulo').textContent = r.txt; $('#rotulo').className = r.mal ? 'mal' : ''; }
  const rel = coma(t, 2) + ' / ' + coma(sim.dur, 1) + ' s';
  if (rel !== ultReloj) { ultReloj = rel; $('#reloj').textContent = rel; if (document.activeElement !== $('#barra') || E.play) $('#barra').value = Math.round(t / sim.dur * 1000); }
  $('#bPlay').textContent = E.play ? '⏸' : '▶';
  if (E.play !== ultParada) { ultParada = E.play; document.body.classList.toggle('parada', !E.play); ventanas.coloca(); }      // parada: con «Letra grande», el texto crece
  if (E.bucle === 'marc') { const q = (E.tramo || tramoDe(t)).join(); if (q !== ultTramo) { ultTramo = q; montaResultado(); } }
  if ($('#panel').classList.contains('cerrado')) return;      // con el panel plegado no se ve: no se calcula
  if ($('#luna').open) pintaLuna(); if ($('#vistaC').open) pintaOjos();
  // lista "qué ve"
  let h = '';
  const estadoTxt = e => `${Math.round(Math.abs(e.v) * 3.6)} km/h` + (e.inter === 'izq' ? ' · intermitente izq.' : e.inter === 'der' ? ' · intermitente der.' : e.inter === 'emerg' ? ' · emergencia' : '') + (e.freno && !e.chocado ? ' · frena' : '');
  h += `<div class="nota"><b>${nombreDe(aSel)}</b> (${TIPOS[aSel.d.tipo].nombre.toLowerCase()}): ${estadoTxt(estados[aSel.d.id])}</div>`;
  if (D(aSel.d.id).zonas) {
    if (sim.actores.length > 1) h += `<div class="nota">Lo que ve el conductor de ${nombreDe(aSel)}:</div>`;
    for (const a of sim.actores) if (a !== aSel && veh[a.d.id].ve) { const z = veh[a.d.id].ve; h += `<div class="ve"><b>a ${nombreDe(a)}</b><span class="q ${z.z}">${z.txt}</span></div>`; }
    if (sim.actores.length > 1) h += `<div class="nota">Cómo ven los demás a ${nombreDe(aSel)}:</div>`;
    for (const a of sim.actores) if (a !== aSel) { const z = comoVe(a, estados[a.d.id], aSel, estados[aSel.d.id], estados); h += `<div class="ve"><b>${nombreDe(a)}</b><span class="q ${z.z}">${z.txt}</span></div>`; }
  }
  if (h !== ultVe) { ultVe = h; $('#queVe').innerHTML = h; }
}
const TXT_BUCLE = { no: 'Sin repetir', todo: 'Repite todo', marc: 'Repite entre marcas' };
function marcaBotones() {
  const en = (sel, f) => document.querySelectorAll(sel).forEach(b => b.classList.toggle('on', !!f(b)));
  en('#modos button', b => b.dataset.m === E.modo);
  en('#lados button', b => E.modo === 'seguir' && b.dataset.l === E.lado);
  en('#miras button, #mira button', b => enCabina() && b.dataset.k === E.mirar);
  en('#espejos button', b => E.modo === 'retro' && b.dataset.n === E.espejo);
  $('#lados').hidden = E.modo !== 'seguir'; $('#miras').hidden = $('#ojosPan').hidden = E.modo !== 'dentro'; { const q = E.sim && aQuienMira(), n = q && nombreDe(E.sim.actores.find(a => a.d.id === q)); document.querySelectorAll('[data-k="O"]').forEach(b => { b.hidden = !q; b.textContent = 'Seguir a ' + (n || '').replace(' (tú)', ''); }); } en('.ojosDe button', b => enCabina() && b.dataset.id === E.sel); $('#espejos').hidden = E.modo !== 'retro'; $('#regula').hidden = E.modo !== 'retro'; ponAvisoEspejo(); { const q = E.sim && perfilDe(actorSel().d.tipo, ''); $('#bCuadro').hidden = !q; $('#bCuadro').classList.toggle('on', cuadro.abierto); if (cuadro.abierto) colocaCuadro(); } { const r = reguladoDe(E.espejo), txt = (n, a, b) => (n ? Math.abs(n) + '° ' + (n > 0 ? a : b) : ''); $('#regTxt').textContent = r && (r[0] || r[1]) ? [txt(r[0], 'a la izquierda', 'a la derecha'), txt(r[1], 'hacia arriba', 'hacia abajo')].filter(Boolean).join(' y ') + '. Guardado para este tipo de vehículo.' : 'Como viene de serie. Lo que cambies se guarda.'; $('#regCero').disabled = !r || !(r[0] || r[1]); } { const b = $('#bEspPan'); b.hidden = !enCabina() || !(E.sim && VISION[actorSel().d.tipo].espejos.length); b.classList.toggle('on', !!E.espPan); b.setAttribute('aria-pressed', !!E.espPan); }
  if (E.sim) { const l = VISION[actorSel().d.tipo].espejos.map(e => e.n); document.querySelectorAll('#espejos button').forEach(b => { b.hidden = !l.includes(b.dataset.n); }); }
  const bf = $('#bFijar'); bf.classList.toggle('on', E.modo === 'seguir' && E.lado === 'fijo'); bf.classList.toggle('respira', E.modo === 'libre' && !!E.tocada); bf.disabled = enCabina() || E.modo === 'planta';
  en('#ambiente button[data-a]', b => b.dataset.a === E.hora || E.tiempo[b.dataset.a] > 0); $('#bDespejado').classList.toggle('on', !TIEMPOS.some(k => E.tiempo[k] > 0));
  document.querySelectorAll('#ambiente input').forEach(i => { const x = E.tiempo[i.dataset.t] || 0; if (+i.value !== x) i.value = x; i.nextElementSibling.textContent = x ? Math.round(x * 100) + ' %' : 'nada'; });
  $('#avisoDentro').hidden = !E.avisoDentro || enCabina(); if (enCabina()) E.avisoDentro = false;
  if (E.sim) { pintaLuna(); pintaOjos(); }
  $('#bVida').classList.toggle('on', hayVida()); { const c = casasHoy(); $('#bCasas').classList.toggle('on', !!c); $('#bCasas').hidden = c === undefined; }
  $('#bOcl').classList.toggle('on', !!E.oclusion && E.nivel > 0); $('#bOcl').disabled = E.nivel === 0;
  en('#calidad button', b => b.dataset.q === String(E.calidad));
  en('#para button', b => b.dataset.id === E.para);
  en('#vehiculos [data-k]', b => (b.dataset.k === 'zonas' ? quienes(E.para).some(i => D(i).zonas) : vale(b.dataset.k)));
  en('#chips button', b => b.dataset.id === E.sel);
  $('#bAlias').disabled = E.para === 'todos';
  $('#bBucle').textContent = '⟲ ' + TXT_BUCLE[E.bucle]; $('#bBucle').classList.toggle('on', E.bucle !== 'no');
  $('#bMarca').classList.toggle('on', !!E.sim && E.marc.some(m => Math.abs(m - E.t) < 0.12));
  $('#bRegla').classList.toggle('on', !!E.midiendo); $('#reglaOps').hidden = !E.midiendo && E.regla < 0; if (reglas) en('#reglaOps [data-r]', b => b.dataset.r === reglas.marcaHoy);
  $('#bRegla1').hidden = E.regla < 0; $('#bReglaQ').hidden = !E.reglas.length;
}
// Quién puede prestar sus ojos: todos los que se mueven en la escena (los aparcados, no). El elegido va siempre.
const conOjos = () => E.sim.actores.filter(a => a.d.id === E.sel || a.d.id === E.esc.yo || !(a.fijo || a.d.parado)).slice(0, 5);
function ponOjos(id) { if (!ids().includes(id)) return; if (id !== E.sel) elige(id); if (E.modo !== 'dentro') ponModo('dentro', true); else ponMirar('F'); }
function montaChips() {
  const fila = (a, extra) => `<button class="chip" data-id="${a.d.id}"><i class="punto" style="background:${hex(a.d.color)}"></i>${nombreDe(a)}${extra ? ' · ' + TIPOS[a.d.tipo].nombre.toLowerCase() : ''}</button>`;
  $('#chips').innerHTML = E.sim.actores.map(a => fila(a, true)).join('');
  document.querySelectorAll('#chips button').forEach(b => b.onclick = () => elige(b.dataset.id));
  const mira = conOjos(), tx = mira.length < 2 ? '' : '<b>Con los ojos de</b>' + mira.map(a => fila(a, false)).join('');      // de conductor a peatón, sin mover el tiempo
  for (const c of document.querySelectorAll('.ojosDe')) { c.innerHTML = tx; c.querySelectorAll('button').forEach(b => b.onclick = () => ponOjos(b.dataset.id)); }
  $('#para').innerHTML = '<button data-id="todos">Todos</button>' + E.sim.actores.map(a => fila(a, false)).join('');
  document.querySelectorAll('#para button').forEach(b => b.onclick = () => { E.para = b.dataset.id; marcaBotones(); });
}
$('#bGolpe').onclick = () => abreGolpe();
function montaResultado() {
  const ch = !!E.choque, fr = E.sim.eventos.some(e => e.tipo === 'frenazo'), bl = E.sim.eventos.some(e => e.tipo === 'bloquea'), sv = E.sim.eventos.some(e => e.tipo === 'saleVia');
  // si el que frena no eres tú, se dice quién es
  const fs = E.sim.eventos.filter(e => e.tipo === 'frenazo'), deQuien = fr && !fs.some(e => e.id === E.esc.yo) ? E.sim.actores.find(a => a.d.id === fs[0].id) : null;
  const R = $('#resultado'); const va = E.esc.variantes[E.iVar]; R.className = sv || ch || bl || va.res ? 'mal' : va.ok === false ? 'mal medio' : 'ok';      // una versión «Mal» sin choque no sale en verde
  R.textContent = va.res && !ch ? va.res : sv ? (va.actores.some(a => a.pierde === 'caida') ? 'Se cae' : 'Se sale de la vía') : ch ? 'Acaba en golpe' : bl ? 'Cruce bloqueado' : fr ? 'Sin golpe, con frenazo' + (deQuien ? ' de ' + nombreDe(deQuien) : '') : 'Sin golpe';
  montaGolpe();
  const M = $('#marcas'); M.innerHTML = ''; const dur = E.sim.dur;
  if (E.bucle === 'marc') { const [a, b] = E.tramo || tramoDe(E.t), d = document.createElement('b'); d.style.left = (a / dur * 100) + '%'; d.style.width = ((b - a) / dur * 100) + '%'; M.appendChild(d); }
  for (const r of E.rotulos) if (r.t > 0) { const i = document.createElement('i'); i.style.left = (r.t / dur * 100) + '%'; if (r.mal && E.choque && Math.abs(r.t - E.choque.t) < 1) i.className = 'choque'; M.appendChild(i); }
  for (const m of marcas()) { const i = document.createElement('i'); i.className = 'mia'; i.style.left = (m / dur * 100) + '%'; M.appendChild(i); }
}
function montaDesfases() {
  $('#desfases').innerHTML = E.sim.actores.map(a => `<div class="desf"><span><i class="punto" style="background:${hex(a.d.color)}"></i> ${a.d.id}</span><input type="range" min="-4" max="4" step="0.1" value="${-(E.desf[a.d.id] || 0)}" data-id="${a.d.id}"><span data-v="${a.d.id}"></span></div>`).join('');
  const ponTxt = () => document.querySelectorAll('#desfases [data-v]').forEach(s => { const d = -(E.desf[s.dataset.v] || 0); s.textContent = d === 0 ? 'previsto' : coma(Math.abs(d), 1) + (d > 0 ? ' s antes' : ' s después'); });
  document.querySelectorAll('#desfases input').forEach(i => i.oninput = () => { E.desf[i.dataset.id] = -(+i.value) || 0; calcula(); montaResultado(); ponTxt(); ultRot = null; otroGuion(); });
  ponTxt();
}
// Escenas: una tarjeta por grupo (con su dibujo) y, debajo, las del grupo abierto, numeradas y con su nombre.
const ICONO_GRUPO = {
  m_trenes: '<rect x="6" y="3" width="12" height="13" rx="3"/><path d="M6 10h12M9 20l-2 2M15 20l2 2M8 16l-2 4h12l-2-4M9 13h.1M15 13h.1"/>',
  m_patinetes: '<circle cx="5" cy="18.500" r="2"/><circle cx="18" cy="18.500" r="2"/><path d="M7 18.500h9L13.500 4H10"/>',
  m_moto_perm: '<circle cx="5.500" cy="17" r="3"/><circle cx="18.500" cy="17" r="3"/><path d="M8.500 17h7l-3-7H8M12.500 10l1-4H17"/>',
  m_tuneles: '<path d="M3 20V12a9 9 0 0 1 18 0v8M7 20v-7a5 5 0 0 1 10 0v7M12 20v-2M12 15v-1.500"/>',
  m_bajadas: '<path d="M3 6l18 12M3 6v12h18"/><path d="M15 6c-1-1 1-1.500 0-3M19 8c-1-1 1-1.500 0-3"/>',
  m_carga: '<path d="M3 17h18M5 17v-4h10v4"/><circle cx="7" cy="19" r="1.700"/><circle cx="17" cy="19" r="1.700"/><path d="M13 4l6 2-1.500 5-6-2z"/>',
  m_camion: '<path d="M2 6h12v10H2zM14 10h4l4 3v3h-8z"/><circle cx="6.500" cy="18" r="2"/><circle cx="17.500" cy="18" r="2"/>',
  m_bus: '<rect x="3" y="5" width="18" height="12" rx="2"/><path d="M3 11h18M9 5v6M15 5v6"/><circle cx="7.500" cy="19" r="1.700"/><circle cx="16.500" cy="19" r="1.700"/>',

  imprevistos: '<path d="M3 17h2.5M9 17h6M18.5 17H21v-4l-4-1.500-3-4H7l-2 4.500-2 .8z"/><circle cx="7.200" cy="17.500" r="1.800"/><circle cx="16.800" cy="17.500" r="1.800"/><path d="M10 4.500L8.500 2M14 4.500L15.500 2M12 4V1.500"/>',
  nieve: '<path d="M12 2v20M3.300 7l17.400 10M20.700 7L3.300 17M9.500 3.800L12 6l2.500-2.200M9.500 20.200L12 18l2.500 2.200M3.600 10.500l3.200-1-.8-3.200M20.400 13.500l-3.200 1 .8 3.200M20.400 10.500l-3.200-1 .8-3.200M3.600 13.500l3.200 1-.8 3.200"/>',
  especiales: '<path d="M4 2v20M20 2v20M12 5l3.500 7L12 19l-3.500-7z"/>',
  manda: '<path d="M12 21v-7M8 21h8"/><circle cx="12" cy="4.500" r="2.300"/><path d="M12 7v7M4 9.500h16M20 9.500V6"/>',
  marcas: '<path d="M7 2L3 22M17 2l4 20"/><path d="M12 21v-9M9 14.500l3-4 3 4M12 3v3"/>',
  sinsenales: '<path d="M12 22v-8"/><circle cx="12" cy="8.500" r="5.500"/><path d="M4 2l16 20"/>',
  dosruedas: '<circle cx="5.500" cy="16" r="3.500"/><circle cx="18.500" cy="16" r="3.500"/><path d="M5.500 16l4-7h6l3 7M9.500 9L12 16h-6.500M15.500 9l-1-3h3"/>',
  carretera: '<path d="M8.500 3L3 21M15.500 3L21 21M12 4v2.500M12 9.500v3M12 16v4"/>',
  ciudad: '<path d="M3 21h18M5 21V8l6-3v16M11 10h8v11M7.500 11h1M7.500 14.500h1M7.500 18h1M14 13.500h2M14 17h2"/>',
  derrapes: '<path d="M3 5l12 5-1.600 4L1.400 9zM15.500 11l4.500-3.500 2.400 3.200-4.500 3.500z"/><path d="M9 16c-1.500 1.900-2.200 2.900-2.200 3.900a2.200 2.200 0 0 0 4.400 0c0-1-.7-2-2.200-3.900z"/>',
  averias: '<path d="M4 9.5h3V7h5l2 2.5h3V13h2v-2.5h2v7h-2V15h-2v3H9l-2-2.5H4z"/>',
  traccion: '<rect x="3" y="4" width="4" height="6" rx="1"/><rect x="3" y="14" width="4" height="6" rx="1"/><rect x="17" y="4" width="4" height="6" rx="1"/><rect x="17" y="14" width="4" height="6" rx="1"/><path d="M7 7h10M7 17h10M12 7v10"/>',
  tresfrenadas: '<rect x="3" y="3.5" width="18" height="4.6" rx="1"/><rect x="3" y="9.7" width="18" height="4.6" rx="1"/><rect x="3" y="15.9" width="18" height="4.6" rx="1"/><path d="M6 5.8h9M6 12h5M6 18.2h11"/>',
  malestado: '<path d="M12 2.5l1.7 3.4 3.8-.9.1 3.9 3.5 1.7-2.3 3.1 1.6 3.5-3.8.8-.8 3.8-3.4-1.8-3.1 2.3-1.6-3.5-3.9-.1.9-3.8L2 12.5l3-2.4-1-3.7 3.9-.2z"/><path d="M12 8v5M12 16.2v.3"/>',
  n_luces: '<rect x="7.5" y="2.5" width="9" height="19" rx="2.5"/><circle cx="12" cy="7" r="1.6"/><path d="M12 10.4v3.4M9.8 17.2h4.4"/>',
  n_glorietas: '<circle cx="12" cy="12" r="8.8"/><path d="M12 3.2v6M12 14.8v6"/><path d="M9.4 9.2a4 4 0 0 0 0 5.6M14.6 9.2a4 4 0 0 1 0 5.6"/>',
  n_peatones: '<circle cx="8.5" cy="4.8" r="1.9"/><path d="M8.5 7.6v6l-2.6 6M8.5 13.6l2.8 6M5.4 11.2l3.1-2.6 3 2.4"/><path d="M15.5 9.5h5.5M15.5 13.5h5.5M15.5 17.5h5.5"/>',
  n_dosruedas: '<circle cx="5.4" cy="16.4" r="3.6"/><circle cx="18.6" cy="16.4" r="3.6"/><path d="M5.4 16.4 9 9.6h6l3.6 6.8M9 9.6l3.4 6.8h-7M14.2 6.6h2.4"/>',
  n_enlaces: '<path d="M5 21.5v-19M11.5 21.5v-19"/><path d="M20.5 21.5c0-6-4-6.500-4-12v-7"/><path d="M8.200 5v3M8.200 11v3M8.200 17v3"/>',
  n_curvas: '<path d="M6 21.5c0-6 11-6 11-11 0-3.800-5-4-5-8"/><path d="M11.500 21.500c0-4 10-5.500 10-11.500 0-4-4-4.500-4-7.500"/>',
  n_maniobras: '<path d="M4 20V4h5a4.200 4.200 0 0 1 0 8.400H4"/><path d="M14.500 20h6.500M17.800 17l3.200 3-3.200 3" transform="translate(0 -3)"/>',
  vistas: '<path d="M2 12s3.600-6.500 10-6.500S22 12 22 12s-3.600 6.500-10 6.500S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  x_coche: '<path d="M3 16v-3.500l2.200-5h9l3.800 5H21V16"/><circle cx="7" cy="16.500" r="2"/><circle cx="16.500" cy="16.500" r="2"/><path d="M11 7.500 13.500 3"/>',
  x_bordes: '<path d="M2 8.500h20M2 13h20M5 8.500V20M12 8.500V20M19 8.500V20"/><path d="M2 10.700h20"/>',
  x_tierra: '<path d="M7 21.500 10 3M17 21.500 14 3"/><path d="M12 6v.5M11.500 11v.5M12.500 15.500v.5M11.500 19.500v.5M3 9l1.500-3L6 9M18.500 13l1.500-3 1.500 3"/>',
  x_peajes: '<path d="M4 21V9h6v12M3 9h8M7 9V5"/><path d="M10 13h11M14 11.500l-1.500 3M18 11.500l-1.500 3"/>',
  x_vias: '<path d="M7 21.500V9a4.500 4.500 0 0 1 9 0v6"/><path d="M12.800 12l3.200 3.500 3.200-3.500"/>',
  x_motos: '<circle cx="5.400" cy="16.400" r="3.400"/><circle cx="18.600" cy="16.400" r="3.400"/><path d="M5.400 16.400 9 10h5l4.600 6.400M14 10l-1-3h3M3 6l2 1M2 10l2.500.3"/>',
  x_orden: '<path d="M12 2.500 19.500 5v6c0 5-3.200 8.500-7.500 10.500C7.700 19.500 4.500 16 4.500 11V5z"/><path d="M12 7.500v5M12 15.500v.5"/>',
  abierto: '<path d="M3 8h18M3 16h18M8 3v18M16 3v18"/><circle cx="12" cy="12" r="1.600"/>',
  lugares: '<path d="M12 21.5s6.500-6.200 6.500-11.200a6.500 6.500 0 1 0-13 0c0 5 6.500 11.200 6.500 11.200z"/><circle cx="12" cy="10" r="2.300"/>',
  x_control: '<path d="M3 20h18M12 20v-7"/><rect x="6" y="3" width="12" height="10" rx="1.500"/><circle cx="12" cy="8" r="2.500"/><path d="M5 20l1.500-4M19 20l-1.500-4"/>',
  x_clima: '<path d="M7 13a4 4 0 0 1 .5-8 5 5 0 0 1 9.300 1.500A3.300 3.300 0 0 1 17 13z"/><path d="M12.500 10.500 10.500 15h3l-2 4"/><path d="M2 21c1.700-1.300 3.300-1.300 5 0s3.300 1.300 5 0 3.300-1.300 5 0 3.300 1.300 5 0"/>',
  x_testigos: '<circle cx="12" cy="12" r="6"/><path d="M12 8.800v4M12 15v.2M3.500 7a10 10 0 0 0 0 10M20.500 7a10 10 0 0 1 0 10"/>',
  x_masivo: '<path d="M9 2v7H2M15 2v7h7M9 22v-7H2M15 22v-7h7"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M12 11v2M11 12h2"/>',
  x_cadena: '<circle cx="6" cy="6" r="3"/><circle cx="18" cy="9" r="3"/><circle cx="9" cy="18" r="3"/><path d="M8.900 6.700 15 8.300M16.300 11.500 10.800 15.700"/>',
  n_apuros: '<path d="M3 21V12a9 9 0 0 1 18 0v9"/><path d="M8.500 21v-7.500a3.500 3.500 0 0 1 7 0V21M12 15.500v1.500M12 19v2"/>',
  permisos: '<rect x="2.5" y="5" width="19" height="14" rx="2.2"/><circle cx="8" cy="10.6" r="2.1"/><path d="M4.8 16c.6-1.9 1.8-2.8 3.2-2.8s2.6 .9 3.2 2.8M14.2 9.5h4.3M14.2 12.5h4.3M14.2 15.5h2.5"/>',
  despues: '<path d="M4 16l1.5-5h9l1.5 5M3 16h14v3H3zM6 19v2M14 19v2M20 5v6M17 8h6"/>',
  cristal: '<path d="M2.5 18L6.5 6h11l4 12z"/><path d="M12 8.5c1.6 2 2.4 3.1 2.4 4.3a2.4 2.4 0 0 1-4.8 0c0-1.2.8-2.3 2.4-4.3z"/>',
  ahora: '<path d="M3 15.500v-3l2.500-.8L8 7.500h8l2.500 4.200 2.500.8v3z"/><circle cx="7.500" cy="16" r="1.700"/><circle cx="16.500" cy="16" r="1.700"/><path d="M8.500 4.500a5 5 0 0 1 7 0M10.300 2a9 9 0 0 1 3.400 0M9 20.500h6"/>',
  conductor: '<circle cx="12" cy="7" r="3.500"/><path d="M4.500 21a7.500 7.500 0 0 1 15 0"/><path d="M9 21a3 3 0 0 1 6 0"/>',
  solbajo: '<path d="M7.5 17a4.5 4.5 0 0 1 9 0M2 17h20M7 21h10M12 6.500v3M4.600 10l2 1.900M19.400 10l-2 1.900"/><path d="M9 3h6"/>',
  largos: '<path d="M1.5 9.5h13V14h-13zM16 9h3.2l3.3 3v3H16zM14.5 13H16"/><path d="M4 9.5 6 6h4.5l2 3.5"/><circle cx="4.5" cy="16.5" r="1.7"/><circle cx="9" cy="16.5" r="1.7"/><circle cx="19" cy="17" r="1.8"/>',
  noche: '<path d="M15.5 3.5a7 7 0 1 0 5 9.5 5.5 5.5 0 0 1-5-9.5z"/><path d="M3 19h9M3 21.5h6"/>',
  pilar: '<path d="M3 19L9 5h12M9 5l-2.5 14M3 19h18"/><circle cx="15" cy="10" r="1.6"/><path d="M15 12v5"/>',
  sorpresas: '<circle cx="7" cy="16" r="4"/><path d="M4 14l6 4M17 4v9M17 17v1.5M11 8l2 2"/>',
  glorietas: '<circle cx="12" cy="12" r="6.5"/><circle cx="12" cy="12" r="2.2"/><path d="M12 2v3.5M12 18.5V22M2 12h3.5M18.5 12H22"/>',
  cruces: '<path d="M9 2v7H2M15 2v7h7M9 22v-7H2M15 22v-7h7"/>',
  peatones: '<path d="M3 20l3-16M9 20l1.5-16M15 20L13.5 4M21 20L18 4"/>',
  semaforos: '<rect x="8" y="2" width="8" height="20" rx="3"/><circle cx="12" cy="7" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="12" cy="17" r="1.6"/>',
  adelantamientos: '<path d="M6 21V9a4 4 0 0 1 8 0v3a4 4 0 0 0 4 4M16 13l2 3-3 1"/>',
  senales: '<path d="M8.5 3h7L20 7.5v7L15.5 19h-7L4 14.5v-7z"/><path d="M12 19v3M8.5 11h7"/>',
  estrechos: '<path d="M5 2v6l4 4v10M19 2v6l-4 4v10"/>',
  bicis: '<circle cx="6" cy="16" r="3.5"/><circle cx="18" cy="16" r="3.5"/><path d="M6 16l4-7h5l3 7M10 9l3 7M9 7h3"/>',
  remolques: '<path d="M2 7h9v8H2zM11 12h4M15 9h4l3 3v3h-7z"/><circle cx="6" cy="17" r="2"/><circle cx="18.5" cy="17" r="2"/>',
  temario: '<circle cx="8" cy="5" r="2.5"/><path d="M8 8v8M8 10l6-4M5 22l3-6 3 6M15 13h6v6h-6zM15 16h6M16 22l1-3M20 22l-1-3"/>',
  propios: '<path d="M4 20l1-5L16 4l4 4L9 19zM13 7l4 4"/>',
  choques: '<path d="M12 2l2.2 5.2L20 5l-2.2 5.3L22 13l-5.6 1.2L17 20l-5-3.4L7 20l.6-5.8L2 13l4.2-2.7L4 5l5.8 2.2z"/>',
  urgencias: '<path d="M7 18v-5a5 5 0 0 1 10 0v5M5 18h14v3H5zM12 3v2M4.5 6L6 7.5M19.5 6L18 7.5"/>',
  animales: '<circle cx="7" cy="10" r="1.8"/><circle cx="11" cy="6.5" r="1.8"/><circle cx="16" cy="7.5" r="1.8"/><circle cx="18.5" cy="12" r="1.8"/><path d="M8.5 17.5c0-3 2-5 4.5-5s4 2 4 4.5-2 3-4.2 3-4.3-.5-4.3-2.5z"/>',
  carriles: '<path d="M4 2v20M20 2v20M12 3v3M12 9v3M12 15v3M12 21v1"/>',
  incorporaciones: '<path d="M8 22V2M18 22v-5c0-5-10-5-10-11M5 5l3-3 3 3"/>',
  adelantar: '<path d="M6 21V9a4 4 0 0 1 8 0v3a4 4 0 0 0 4 4M16 13l2 3-3 1"/>',
  lentos: '<path d="M12 3l9.5 17h-19zM12 10v5M12 17.5v.5"/>',
  autovia: '<path d="M3 2v20M10 2v20M14 2v20M21 2v20M6.5 4v3M6.5 10v3M6.5 16v3M17.5 4v3M17.5 10v3M17.5 16v3"/>',
  giros: '<path d="M7 22V9a5 5 0 0 1 10 0v6M14 12l3 3 3-3"/>',
  estacionar: '<rect x="4" y="3" width="16" height="18" rx="3"/><path d="M9.5 17V7H13a3 3 0 0 1 0 6H9.5"/>',
  frenada: '<path d="M4 17a8 8 0 1 1 16 0M12 17l4-6M3 20h18"/>',
  fisica: '<path d="M3 8h10a3 3 0 1 0-3-3M3 12h15a3 3 0 1 1-3 3M3 16h7"/>',
  visibilidad: '<path d="M2 12s3.5-6.5 10-6.5S22 12 22 12s-3.5 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="2.8"/>',
  '*clase': '<path d="M3 5h18v11H3zM8 21l4-5 4 5M7 9h6M7 12h9"/>',
  '*fav': '<path d="M12 3l2.7 5.6 6.1.8-4.5 4.3 1.1 6.1L12 16.9l-5.4 2.9 1.1-6.1-4.5-4.3 6.1-.8z"/>',
  otro: '<path d="M4 20L10 4M20 20L14 4M12 6v3M12 12v3M12 18v2"/>',
};
// Favoritos: las escenas que el profesor marca con la estrella. Se guardan en este navegador y salen en un grupo aparte, el primero.
let FAVS = []; try { FAVS = (JSON.parse(localStorage.getItem('autoescuela-favoritos') || '[]') || []).filter(id => ESCENAS.some(e => e.id === id)); } catch (e) { FAVS = []; }
const esFav = id => FAVS.includes(id);
function ponFav(id, si) {
  if (!ESCENAS.some(e => e.id === id)) return;
  if (si == null) si = !esFav(id);
  FAVS = FAVS.filter(x => x !== id); if (si) FAVS.push(id);
  try { localStorage.setItem('autoescuela-favoritos', JSON.stringify(FAVS)); } catch (e) { /* sin sitio: no pasa nada */ }
  if (!$('#vEscenas').hidden) montaEscenas();
  window.dispatchEvent(new Event('favoritos'));
}
const icono = g => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${ICONO_GRUPO[g] || ICONO_GRUPO.otro}</svg>`;
let grupoAbierto = '';
let famAbierta = null;      // null: la del grupo abierto; '': todas plegadas
function montaEscenas() {
  const gs = GRUPOS.filter(g => g.id === 'propios' || ESCENAS.some(e => grupoDe(e) === g.id)); if (FAVS.length) gs.unshift({ id: '*fav', nombre: 'Favoritos' }); const mia = clase.ids(); if (mia.length) gs.unshift({ id: '*clase', nombre: 'Mi clase' });
  let gA = grupoAbierto || grupoDe(E.esc); if ((gA === '*fav' && !FAVS.length) || (gA === '*clase' && !mia.length)) gA = grupoDe(E.esc); if (!gs.some(g => g.id === gA)) gA = gs[0].id;
  const pS = PERM.permisoPuesto(), mira = E.soloPerm && pS !== 'B', cabe = e => !mira || PERM.vale(e, pS).si, porque = e => { const q = pS === 'B' ? null : PERM.vale(e, pS); return !q ? '' : !q.si ? `<small class="noP">${q.por}</small>` : q.propia ? '<small class="suP">Propia de este permiso</small>' : ''; };      // el filtro «Con este permiso»
  const deG = g => (g === '*clase' ? mia.map(id => ESCENAS.find(e => e.id === id)) : g === '*fav' ? FAVS.map(id => ESCENAS.find(e => e.id === id)) : ESCENAS.filter(e => grupoDe(e) === g && cabe(e)));
  const nomG = e => { const g = GRUPOS.find(x => x.id === grupoDe(e)); return (g ? g.nombre : '') + ' ' + nDe(e); };
  const boG = g => `<button class="grupo${g.id === gA ? ' on' : ''}${g.fam ? ' dentro' : ''}" data-g="${g.id}">${icono(g.id)}<span>${g.nombre}</span><small>${deG(g.id).length}</small></button>`;      // un grupo; con familia, metido dentro de ella
  const fA = gA[0] === '*' ? famAbierta : famAbierta === '' ? '' : (gs.find(g => g.id === gA) || {}).fam;
  $('#vEscenas').innerHTML = `<div class="grupos"><button id="bMapa" class="grupo"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round"><path d="M3 6.500 9 4l6 2.500L21 4v13.500L15 20l-6-2.500L3 20z"/><path d="M9 4v13.500M15 6.500V20"/></svg><span>Mapa</span></button>${gs.filter(g => !g.fam || g.id === 'propios').map(g => boG({ ...g, fam: '' })).join('')}${FAMILIAS.map(f => { const l = gs.filter(g => g.fam === f.id && g.id !== 'propios'); return !l.length ? '' : `<button class="fam${f.id === fA ? ' on' : ''}" data-f="${f.id}" aria-expanded="${f.id === fA}"><span>${f.nombre}</span><small>${l.reduce((a, g) => a + deG(g.id).length, 0)}</small></button>${f.id === fA ? l.map(boG).join('') : ''}`; }).join('')}</div>`
    + `<div class="lista">${pS === 'B' ? '' : `<label class="soloP"><input type="checkbox" id="soloPerm"${E.soloPerm ? ' checked' : ''}> Con este permiso (${PERM.permisoDe(pS).nombre.toLowerCase()})</label>`}${gA === 'propios' ? '<button id="bCrear">+ Crear o cambiar un caso</button>' : ''}${deG(gA).map((e, i) => `<div class="fila"><button class="esc${e === E.esc ? ' on' : ''}" data-id="${e.id}">${mini(e.id)}<b>${gA === '*clase' ? i + 1 : nDe(e)}</b><span>${e.titulo}${gA[0] === '*' ? `<small>${nomG(e)}</small>` : ''}${porque(e)}</span></button>${gA === '*clase' ? `<button class="cla" data-c="${e.id}" data-m="-1" title="Subir">▲</button><button class="cla" data-c="${e.id}" data-m="1" title="Bajar">▼</button>` : ''}<button class="cla${clase.tiene(e.id) ? ' on' : ''}" data-c="${e.id}" title="${clase.tiene(e.id) ? 'Quitar de mi clase' : 'Añadir a mi clase'}">${gA === '*clase' ? '×' : clase.tiene(e.id) ? '✓' : '+'}</button><button class="fav${esFav(e.id) ? ' on' : ''}" data-f="${e.id}" title="${esFav(e.id) ? 'Quitar de favoritos' : 'Guardar en favoritos'}">${esFav(e.id) ? '★' : '☆'}</button></div>`).join('')}</div>`;
  lupa($('#vEscenas'), { fila: '.esc', nombre: id => { const e = ESCENAS.find(x => x.id === id); return e ? e.titulo : ''; } }); cierraLupa();
  document.querySelectorAll('#vEscenas .fav').forEach(b => b.onclick = () => { if (gA === '*fav') grupoAbierto = '*fav'; ponFav(b.dataset.f); });
  document.querySelectorAll('#vEscenas .cla').forEach(b => b.onclick = () => { grupoAbierto = gA; if (b.dataset.m) clase.mueve(b.dataset.c, +b.dataset.m); else clase.pon(b.dataset.c); });
  $('#bMapa').onclick = abreMapa;
  document.querySelectorAll('#vEscenas .grupo:not(#bMapa)').forEach(b => b.onclick = () => { grupoAbierto = b.dataset.g; famAbierta = null; montaEscenas(); });
  document.querySelectorAll('#vEscenas .fam').forEach(b => b.onclick = () => { const f = b.dataset.f, y = $('#vEscenas .grupos').scrollTop; if (f === fA) { famAbierta = ''; grupoAbierto = gA; } else { famAbierta = null; grupoAbierto = familiaDe(grupoDe(E.esc)) === f ? grupoDe(E.esc) : gs.find(g => g.fam === f && g.id !== 'propios').id; } montaEscenas(); $('#vEscenas .grupos').scrollTop = y; const o = $('#vEscenas .fam.on'); if (o) o.scrollIntoView({ block: 'nearest' }); });
  document.querySelectorAll('#vEscenas .esc').forEach(b => b.onclick = () => { cierraLupa(); $('#vEscenas').hidden = true; abreEscena(b.dataset.id, ordenVar(ESCENAS.find(e => e.id === b.dataset.id))[0]); });
  if ($('#bCrear')) $('#bCrear').onclick = abreCreador; if ($('#soloPerm')) $('#soloPerm').onchange = ev => { E.soloPerm = ev.target.checked; grupoAbierto = gA; montaEscenas(); };
}
// ---------- Mapa ----------
let mapa = null; const traeMapa = () => mapa ||= import('./mapa.js?v=5b26c4c451').then(m => window.visor.mapa = m.creaMapa(window.visor)).catch(e => { mapa = null; console.warn('Mapa: no se pudo cargar', e); });
async function abreMapa() { const b = $('#bMapa'); if (b) b.disabled = true; const m = await traeMapa(); if (b) b.disabled = false; if (!m) return; { const q = (E.esc.base || E.esc).geo; let c = q ? q.ciudad || 'denia' : null; if (!c) try { c = localStorage.getItem('autoescuela-localidad'); } catch (e) { /* sin almacén */ } if (c && c !== m.ciudad) await m.ponCiudad(c); } cierraLupa(); m.abre(() => { $('#vEscenas').hidden = false; montaEscenas(); }); $('#vEscenas').hidden = true; }
// ---------- El permiso ----------
// «Tú» llevas el vehículo de ese permiso en todas las escenas que lo admiten. Se recuerda en este navegador y no mueve ni la cámara ni el momento.
E.soloPerm = false; globalThis.__escenaDe = id => ESCENAS.find(e => e.id === id);
function pintaPermiso() {
  eligeV.tira($('#coches'), E.esc);
  const p = PERM.permisoPuesto(), P = PERM.permisoDe(p), q = PERM.vale(E.esc, p), caja = $('#permisos'); if (!caja) return;
  if (!caja.children.length) { caja.innerHTML = PERM.PERMISOS.map(x => `<button data-p="${x.id}" title="${x.nombre}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${PERM.ICONO_PERMISO[x.id]}</svg><span>${x.corto}</span></button>`).join(''); for (const b of caja.children) b.onclick = () => ponPermiso(b.dataset.p); }
  for (const b of caja.children) b.classList.toggle('on', b.dataset.p === p);
  $('#permisoTxt').innerHTML = `<b>${P.nombre}.</b> ${P.lin}`; const n = $('#permisoNo'); n.hidden = !!q.si && !q.propia; n.classList.toggle('su', !!q.propia); n.textContent = q.propia ? 'Esta escena es propia de este permiso.' : q.si ? '' : q.por + ' Se ve con su vehículo de siempre.';
}
function ponPermiso(id) {
  if (!PERM.permisoDe(id)) return; const antes = PERM.permisoPuesto(); PERM.ponPermisoPuesto(id); try { localStorage.setItem('autoescuela-permiso', id === 'B' ? '' : id); } catch (e) { /* no se guarda */ }
  if (antes === id) return; const t = E.t, va = E.play; E.desf = {}; montaEscena(E.esc.id, E.iVar, true); E.t = Math.min(t, E.sim.dur); E.play = va; if (enCabina()) ponModo(E.modo, true); marcaBotones();
}
try { PERM.ponPermisoPuesto(PAR.get('permiso') || localStorage.getItem('autoescuela-permiso') || ''); } catch (e) { /* sin almacén */ }
function montaUI() {
  const g = GRUPOS.find(x => x.id === grupoDe(E.esc));
  $('#bEscena').innerHTML = `${icono(grupoDe(E.esc))}<span><small>${E.esc.senal ? 'Señal' : /^TE-/.test(E.esc.id) ? 'Testigo del cuadro' : (g ? g.nombre : '') + ' ' + nDe(E.esc)}</small>${PERM.diceAhora(E.esc, E.esc.titulo)}</span>`; if (E.esc.senal) $('#bEscena svg').replaceWith(menuSenales.icono(E.esc)); requestAnimationFrame(() => { menuSenales.grande(E.esc); menuTestigos.cambia(E.esc); });
  grupoAbierto = ''; if (!$('#vEscenas').hidden) montaEscenas();
  $('#variantes').innerHTML = ordenVar(E.esc).map(i => { const v = E.esc.variantes[i]; return `<button class="var ${v.ok == null ? '' : v.ok ? 'ok' : 'mal'} ${i === E.iVar ? 'on' : ''}" data-i="${i}">${PERM.diceAhora(E.esc, v.n)}</button>`; }).join('') + (E.esc.propio ? (E.esc.variantes.length > 1 ? `<small class="suyo">${SIN_REVISAR}</small>` : '') + '<button id="bSuyo" title="Abrir este caso en el creador">Cambiarlo</button>' : '');
  if ($('#bSuyo')) $('#bSuyo').onclick = () => { abreCreador(structuredClone(E.esc.caso)); };
  document.querySelectorAll('#variantes button.var').forEach(b => b.onclick = () => { if (comparador.abierto) comparador.cierra(); abreEscena(E.esc.id, +b.dataset.i); });
  { const b = $('#variantes .on'); if (b) for (const c of [$('#variantes'), $('#arriba')]) if (c.scrollWidth > c.clientWidth + 1) { const r = b.getBoundingClientRect(), k = c.getBoundingClientRect(); if (r.right > k.right || r.left < k.left) c.scrollLeft += r.right > k.right ? r.right - k.right + 12 : r.left - k.left - 12; } }      // en el teléfono la fila se desliza: que se vea la versión abierta
  $('#norma').innerHTML = `<b>${PERM.diceAhora(E.esc, E.esc.titulo)}</b><br>Norma: ${E.esc.norma}.<br>De dónde sale: ${E.esc.fuente}.<br><br>Pendiente de revisar por un profesor de autoescuela${E.esc.mecanico ? ' y por un mecánico' : ''} antes de enseñarlo a alumnos.${E.esc.propio ? '' : '<br><br><button id="bCopia">Hacer una copia y cambiarla</button><span id="copiaNo" role="status"></span>'}`;
  if ($('#bCopia')) $('#bCopia').onclick = copiaEsta;
  pintaPermiso(); botonCompara(); if (libre) libre.boton(); else $('#bLibre').hidden = !puedeLibre(E.esc);
  montaChips(); montaDesfases(); montaResultado(); montaFotos(); marcaBotones(); ultRot = null; ultVe = ''; bordes.n = 0; ventanas.refresca(); pintaClase();
}
// ---------- Casos propios (propios.js) ----------
let creador = null;
function ponPropia(esc) { const i = ESCENAS.findIndex(e => e.id === esc.id); if (i >= 0) ESCENAS[i] = esc; else ESCENAS.push(esc); }
// Copiar la escena que está puesta: si con las piezas del creador no se puede montar igual, se dice por qué y ya está.
function copiaEsta(ev, enCreador) {
  const no = $('#copiaNo'), esc = E.esc; if (no) no.textContent = ' Mirando si se puede…';
  setTimeout(() => { let r; try { r = deEscena(esc); } catch (e) { console.warn('Copia:', e); r = { ok: false, porque: 'No se puede copiar esta escena.' }; } if (no) no.textContent = r.ok ? '' : ' ' + r.porque; if (r.ok) abreCreador(r.caso, ['Copia sin guardar: cambia lo que quieras.', ...r.avisos].join(' ')); else if (enCreador) enCreador(r.porque); }, 30);
}
function abreCreador(caso, txt) {
  const v = $('#vPropios'), y = Math.round($('#arriba').getBoundingClientRect().bottom + 8);
  $('#vEscenas').hidden = true; v.hidden = false; v.style.top = y + 'px'; v.style.maxHeight = Math.max(200, innerHeight - y - 12) + 'px';
  if (!creador) creador = montaCreador(v, {
    alProbar: (esc, c, i = 0) => { const antes = E.esc.id === esc.id ? JSON.stringify(E.esc.ambiente) : null; ponPropia(esc); v.hidden = true; montaEscena(esc.id, i); if (antes !== null && antes !== JSON.stringify(esc.ambiente)) ponAmbiente(esc.ambiente || 'dia'); E.t = 0; E.play = true; },
    alGuardar: (esc, c) => { ponPropia(esc); if (E.esc.id === esc.id) montaEscena(esc.id, E.iVar); },
    alCopiar: no => copiaEsta(null, no), puesta: () => (E.esc.propio ? '' : E.esc.titulo), alPreguntar: async () => { v.hidden = true; const S = await window.visor.traeSala(); if (S) S.orden('una'); },
    alBorrar: id => { ponFav(id, false); clase.pon(id, false); const i = ESCENAS.findIndex(e => e.id === id); if (i >= 0) ESCENAS.splice(i, 1); if (E.esc.id === id) montaEscena(ESCENAS[0].id, 0); },
  });
  if (caso && caso.vehiculos) creador.abre(caso, txt);
}
// Un caso que llega en un enlace (#caso=…). Es texto de fuera: abreEnlace lo rehace campo a campo y aquí solo se pinta como texto. Se ve, y se ofrece guardarlo.
async function traeCompartido() {
  if (!/^#caso=/.test(location.hash)) return; const r = await abreEnlace(location.hash); history.replaceState(null, '', location.pathname + location.search);
  const B = $('#vCompartido') || document.body.appendChild(Object.assign(document.createElement('div'), { id: 'vCompartido', className: 'caja' })), txt = document.createElement('span'), bot = (t, f, c = '') => Object.assign(document.createElement('button'), { textContent: t, onclick: f, className: c }), cierra = () => { B.hidden = true; };
  B.hidden = false; B.setAttribute('role', 'status'); if (!r.ok) { txt.textContent = r.errores[0]; B.replaceChildren(txt, bot('Cerrar', cierra)); return; }
  const esc = aEscena(r.caso); ponPropia(esc); abreEscena(esc.id, 0); txt.textContent = `Te han pasado un caso: «${esc.titulo}». ${SIN_REVISAR}.`;
  B.replaceChildren(txt, bot('Guardarlo', () => { const q = guardaPropio(r.caso); if (!q.ok) { txt.textContent = q.error; return; } txt.textContent = 'Guardado. Lo tienes en Escenas, en «Propios».'; B.replaceChildren(txt, bot('Cerrar', cierra)); if (creador) creador.refresca(); setTimeout(cierra, 6000); }, 'on'), bot('Cambiarlo', () => { cierra(); abreCreador(r.caso, 'Caso recibido, sin guardar.'); }), bot('✕', cierra));
}
addEventListener('hashchange', traeCompartido);
addEventListener('pointerdown', e => { const v = $('#vPropios'); if (!v.hidden && !v.contains(e.target)) v.hidden = true; });

$('#bEscena').onclick = () => { const v = $('#vEscenas'); v.hidden = !v.hidden; if (!v.hidden) { const y = Math.round($('#arriba').getBoundingClientRect().bottom + 8); v.style.top = y + 'px'; v.style.maxHeight = Math.max(200, innerHeight - y - 12) + 'px'; montaEscenas(); const on = v.querySelector('.grupo.on'); if (on) on.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } };
addEventListener('pointerdown', e => { const v = $('#vEscenas'); if (!v.hidden && !v.contains(e.target) && !$('#bEscena').contains(e.target)) v.hidden = true; });
const menuSenales = creaMenuSenales({ caja: $('#vSenales'), boton: $('#bSenales'), ESCENAS, E, trae, clase, fav: { es: esFav, pon: id => ponFav(id) }, barra: () => $('#arriba').getBoundingClientRect().bottom, abreEscena: (id, anda) => { abreEscena(id, ordenVar(trae(id))[0]); if (anda) E.play = true; marcaBotones(); }, enEscena: () => (clicSenal ? clicSenal.lista() : []), guarda: guardaSitio, vuelve: vuelveSitio });
const menuTestigos = creaMenuTestigos({ caja: $('#vTestigos'), boton: $('#bTestigos'), E, trae, barra: () => $('#arriba').getBoundingClientRect().bottom, abreEscena: (id, anda) => { abreEscena(id, 0); if (anda) E.play = true; marcaBotones(); }, guarda: guardaSitio, vuelve: vuelveSitio });
// Al ver el ejemplo de una señal se guarda dónde se estaba (escena, versión, momento y cámara) para poder volver.
function guardaSitio() { return E.esc && { id: E.esc.id, iVar: E.iVar, t: E.t, sel: E.sel, modo: E.modo, lado: E.lado, suelta: E.tocada || (E.modo === 'seguir' && !E.lado), p: cam.position.clone(), q: ctl.target.clone() }; }
function vuelveSitio(s) {
  if (!s || !trae(s.id)) return; montaEscena(s.id, s.iVar); if (E.sim.actores.some(a => a.d.id === s.sel)) elige(s.sel); if (E.modo !== s.modo) ponModo(s.modo, true, true); if (s.modo === 'seguir' && s.lado) ponLado(s.lado, true);
  manejo.ir(Math.min(s.t, E.sim.dur)); if (s.suelta && !enCabina()) { vuelo = null; aMano(); if (s.modo === 'seguir') sueltaLado(); cam.position.copy(s.p); ctl.target.copy(s.q); } marcaBotones();
}
document.querySelectorAll('#modos button').forEach(b => b.onclick = () => ponModo(b.dataset.m, true));
document.querySelectorAll('#lados button').forEach(b => b.onclick = () => ponLado(b.dataset.l));
document.querySelectorAll('#miras button, #mira button').forEach(b => b.onclick = () => ponMirar(b.dataset.k));
document.querySelectorAll('#espejos button').forEach(b => b.onclick = () => ponEspejo(b.dataset.n));
document.querySelectorAll('#regula button[data-h]').forEach(b => {      // un toque, un grado; mantenido, sigue girando
  let t = 0; const da = () => regula(E.espejo, +b.dataset.h, +b.dataset.v), para = () => { clearTimeout(t); clearInterval(t); t = 0; };
  b.onpointerdown = ev => { if (ev.button) return; da(); para(); t = setTimeout(() => { t = setInterval(da, 70); }, 350); }; for (const n of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(n, para);
  b.onclick = ev => { if (!ev.detail) da(); };      // con el teclado
});
$('#regCero').onclick = () => regula(E.espejo, 0, 0, true);
try { E.espPan = !!localStorage.getItem('autoescuela-espejos'); } catch (e) { /* sin almacén */ }
$('#bEspPan').onclick = () => ponEspPan(!E.espPan);
$('#bPestana').onclick = () => ponPestana(!E.pestana);
$('#bCuadro').onclick = () => ponCuadroPan(!cuadro.abierto);
try { if (PAR.has('cuadro') ? PAR.get('cuadro') !== '0' : localStorage.getItem('autoescuela-cuadro')) ponCuadroPan(true); } catch (e) { /* sin almacén */ }
$('#bFijar').onclick = () => ponLado('fijo');
document.querySelectorAll('#ambiente button[data-a]').forEach(b => b.onclick = () => (TIEMPOS.includes(b.dataset.a) ? alternaTiempo(b.dataset.a) : ponHora(b.dataset.a)));
document.querySelectorAll('#ambiente input').forEach(i => i.oninput = () => ponTiempo({ [i.dataset.t]: +i.value })); $('#bDespejado').onclick = despeja; $('#bTiempoSuyo').onclick = tiempoSuyo;
$('#ojosLista').innerHTML = PROBLEMAS.map(p => `<div class="aj tmp"${p.sub ? ' hidden' : ''}><span title="${p.que}">${p.n}</span><input type="range" min="0" max="1" step="0.02" value="0" data-o="${p.k}" aria-label="${p.n}"><output></output></div>`).join('');
document.querySelectorAll('#vistaC input').forEach(i => i.oninput = () => ponProblemas({ [i.dataset.o]: +i.value })); $('#ojosGafas').onclick = () => ponProblemas({ gafas: !ojosAhora().gafas }); $('#ojosMitad').onclick = () => ponProblemas({ mitad: !ojosAhora().mitad }); $('#ojosSano').onclick = () => ponProblemas({ ...SANO }); $('#ojosEscena').onclick = () => ponProblemas(null);
document.querySelectorAll('#luna input').forEach(i => i.oninput = () => ponCristal({ [i.dataset.c]: +i.value })); document.querySelectorAll('#luna [data-l]').forEach(b => b.onclick = () => ponCristal({ limpia: +b.dataset.l }));
document.querySelectorAll('#visera [data-c0]').forEach(b => b.onclick = () => ponVisera({ casco: b.dataset.c0 })); document.querySelectorAll('#visera [data-s]').forEach(b => b.onclick = () => subeVisera(+b.dataset.s)); $('#viSube').oninput = ev => ponVisera({ sube: +ev.target.value }); $('#viTinte').onclick = () => ponVisera({ tinte: (viseraAhora() || {}).tinte > 0.3 ? 0 : 1 }); $('#viEscena').onclick = () => ponVisera(null);
$('#lunaHueco').onclick = () => ponCristal({ hueco: !cristalAhora().hueco }); $('#lunaLimpia').onclick = () => ponCristal({ ...LIMPIO }); $('#lunaEscena').onclick = () => ponCristal(null);
$('#avisoVa').onclick = () => { ponOjos(E.esc.yo || E.sel); }; $('#avisoNo').onclick = () => { E.avisoDentro = false; marcaBotones(); };
$('#bOcl').onclick = () => ponOclusion(!E.oclusion);
// Edificios que se hunden cuando tapan la vista (hundir.js). undefined: en esta escena no hay edificios
const ciudadHoy = () => suelo && suelo.grupo.userData.ciudad, enReal = () => !!ciudadHoy().plan.g.lugar, casasHoy = () => (ciudadHoy() && ciudadHoy().tapa.some(t => t.jardin) ? (hundeCasas(enReal()) ? 1 : 0) : undefined);
const ponCasas = si => { if (casasHoy() === undefined) return; ponHundeCasas(si, enReal()); suelo.estorbos = null; marcaBotones(); }; $('#bCasas').onclick = () => ponCasas(!casasHoy());
const entornoVivo = si => { ponVida(si); amb.sombras(20); marcaBotones(); }; $('#bVida').onclick = () => entornoVivo(!hayVida());      // vida.js
{ let q = null; try { q = localStorage.getItem('autoescuela-oclusion'); } catch (e) { /* sin almacén */ } ponOclusion(q ? q === '1' : !TELEFONO, false); }
document.querySelectorAll('#ajustes input').forEach(i => i.oninput = () => ponAjuste(i.dataset.k, +i.value));
$('#ajCero').onclick = ajustesCero;
// Calidad de imagen: nivel 2 alta, 1 media, 0 baja; la nitidez (píxeles por punto de pantalla) baja con el nivel.
const prMax = () => Math.min(devicePixelRatio, E.nivel >= 2 ? 2 : E.nivel === 1 ? 1.5 : 1);
function ponNivel(n) {
  if (n !== E.nivel) {
    E.nivel = n; amb.calidad(n);
    // las sombras de los faros van con la calidad: se reparten ya y se preparan los sombreadores aparte, o al dibujar se rehacían todos de golpe (hasta 15 s parado, de noche)
    if (n < 2) for (const id in veh) for (const l of veh[id].luces || []) if (l.isSpotLight) l.castShadow = false;
    if (n >= 2) { const q = new THREE.Object3D(); q.userData.actor = 'aviso'; scene.add(q); scene.remove(q); }
    if (suelo) preparaDibujo();
  }
  E.pr = prMax(); ajusta();
}
function ponCalidad(q) { E.calidad = q; ponNivel(q === 'auto' ? NIVEL0 : +q); fluidez.espera = 180; marcaBotones(); }
document.querySelectorAll('#calidad button').forEach(b => b.onclick = () => ponCalidad(b.dataset.q));
document.querySelectorAll('#vehiculos [data-k]').forEach(b => b.onclick = () => pon(b.dataset.k));
$('#bAlias').onclick = () => { const a = E.sim.actores.find(x => x.d.id === E.para); if (!a) return; const n = prompt('Nombre para ' + a.d.nombre + ' (vacío: el de siempre):', nombreDe(a)); if (n !== null) ponNombre(a.d.id, n === a.d.nombre ? '' : n); };
$('#desfCero').onclick = () => { E.desf = {}; calcula(); montaDesfases(); montaResultado(); ultRot = null; otroGuion(); };
let tGuion = 0; function otroGuion() { clearTimeout(tGuion); tGuion = setTimeout(() => { if (E.tocada) return; if (E.modo === 'libre' || E.modo === 'planta') ponEncuadre(E.modo, false); else if (autoS) ladoAuto(false); }, 250); }      // han cambiado los tiempos: la cámara tiene que saberlo
// Barra de arriba: «Consultar» y «Clase» se despliegan; al elegir algo o tocar fuera, se cierran.
for (const d of document.querySelectorAll('.desp')) { const b = d.querySelector('.abre'), h = d.querySelector('.hoja'), pon = si => { h.hidden = !si; b.setAttribute('aria-expanded', String(si)); if (si) { const r = b.getBoundingClientRect(), k = d.closest('.caja').getBoundingClientRect(), fijo = getComputedStyle(d.closest('.caja')).backdropFilter !== 'none'; h.style.top = r.bottom + 5 - (fijo ? k.top : 0) + 'px'; h.style.left = Math.max(6, Math.min(r.left, innerWidth - h.offsetWidth - 8)) - (fijo ? k.left : 0) + 'px'; } };
  b.onclick = () => pon(h.hidden); h.addEventListener('click', () => pon(false)); addEventListener('pointerdown', e => { if (!d.contains(e.target)) pon(false); }, true); addEventListener('keydown', e => { if (e.key === 'Escape') pon(false); }); }
// Los apartados del panel se recuerdan abiertos o cerrados en este navegador.
{ const K = 'autoescuela-apartados', L = [...document.querySelectorAll('#panelIn details')], n = d => d.querySelector('summary').textContent.trim(); let g = {}; try { g = JSON.parse(localStorage.getItem(K) || '{}'); } catch (e) { /* sin almacén */ } for (const d of L) { if (n(d) in g) d.open = g[n(d)]; d.addEventListener('toggle', () => { g[n(d)] = d.open; try { localStorage.setItem(K, JSON.stringify(g)); } catch (e) { /* no se guarda */ } }); } }
$('#pliega').onclick = () => { const c = $('#panel').classList.toggle('cerrado'); $('#pliega').textContent = c ? '‹' : '›'; reencuadra(); };
$('#bMas').onclick = () => { $('#bMas').classList.toggle('on', document.body.classList.toggle('mas')); ventanas.coloca(); reencuadra(); };
if (innerWidth <= 760 || innerHeight <= 480 || (TELEFONO && innerWidth < 1100)) $('#pliega').onclick();   // en un teléfono el panel taparía la escena: empieza plegado
$('#bPlay').onclick = () => { if (!E.play && E.t >= E.sim.dur - 0.05) E.t = E.tEnt || 0; E.play = !E.play; E.tramo = null; E.parada = null; };
$('#bIni').onclick = () => ir(0);
// los botones de paso repiten mientras se mantienen pulsados
function repite(sel, hace) {
  const b = $(sel); let tA = 0, tB = 0, hecho = false;
  const para = () => { clearTimeout(tA); clearInterval(tB); };
  b.addEventListener('pointerdown', e => { if (e.button) return; const f = () => hace(e); hecho = true; f(); para(); tA = setTimeout(() => { tB = setInterval(f, 70); }, 380); });
  for (const n of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(n, para);
  b.addEventListener('click', e => { if (!hecho) hace(e); hecho = false; });      // con el teclado o desde el mando (no hay puntero)
}
repite('#bAtr', e => paso(-1, e.shiftKey ? 0 : 5)); repite('#bDel', e => paso(1, e.shiftKey ? 0 : 5)); repite('#bAtrF', () => paso(-1, true)); repite('#bDelF', () => paso(1, true));
$('#barra').oninput = e => ir(+e.target.value / 1000 * E.sim.dur);
// Con el dedo, la línea de tiempo se coge en cualquier punto (en un iPhone la del navegador solo responde si se acierta en la bolita).
if (matchMedia('(pointer: coarse)').matches) {
  const P = $('#pista'); let id = null; const va = e => { const r = P.getBoundingClientRect(); ir(lim((e.clientX - r.left - 8) / (r.width - 16), 0, 1) * E.sim.dur); };
  P.addEventListener('pointerdown', e => { if (id != null) return; id = e.pointerId; try { P.setPointerCapture(id); } catch (x) { /* sin captura también vale */ } va(e); });
  P.addEventListener('pointermove', e => { if (e.pointerId === id) va(e); }); for (const n of ['pointerup', 'pointercancel']) P.addEventListener(n, e => { if (e.pointerId === id) id = null; });
  // el panel se cierra arrastrándolo hacia la derecha y se abre tirando de su pestaña hacia la izquierda
  const A = $('#panel'); let g = null; A.addEventListener('pointerdown', e => { g = e.isPrimary && !e.target.closest('input') ? { x: e.clientX, y: e.clientY, pest: !!e.target.closest('#pliega') } : null; });
  A.addEventListener('pointermove', e => { if (!g || !e.isPrimary) return; const dx = e.clientX - g.x, dy = Math.abs(e.clientY - g.y), c = A.classList.contains('cerrado'); if ((!c && dx > 56 && dx > dy * 2) || (c && g.pest && dx < -24)) { g = null; $('#pliega').onclick(); } });
  for (const n of ['pointerup', 'pointercancel']) A.addEventListener(n, () => { g = null; });
  // al escribir, que el teclado no tape la casilla
  addEventListener('focusin', e => { if (e.target.matches('input[type=text], input[type=search], input:not([type]), textarea')) setTimeout(() => e.target.scrollIntoView({ block: 'center' }), 350); });
}
$('#velo').onchange = e => { E.vel = +e.target.value; };
$('#bMarca').onclick = marca; $('#bMarcaA').onclick = () => marcaIr(-1); $('#bMarcaD').onclick = () => marcaIr(1);
$('#bVentana').onclick = () => { ventanas.abre(ventanas.vistas().includes('planta') ? E.sel : 'planta'); };
$('#bClase').onclick = () => ponClase($('#clase').hidden);
$('#cAnt').onclick = () => clase.anterior(); $('#cMom').onclick = () => clase.momento(); $('#cEsc').onclick = () => clase.escena(1); $('#cSale').onclick = () => ponClase(false);
$('#bLetra').onclick = () => ponLetra(!document.body.classList.contains('grande'));
try { if (localStorage.getItem('autoescuela-letra')) ponLetra(true); } catch (e) { /* sin almacén */ }
$('#bBucle').onclick = () => ponBucle({ no: 'todo', todo: 'marc', marc: 'no' }[E.bucle]);
$('#bFoto').onclick = foto;
$('#bMetros').onclick = () => { E.metros = { no: 'si', si: 'comp', comp: 'no' }[queMetros()]; montaMetros(); };
$('#bRegla').onclick = () => mide(!E.midiendo); $('#bReglaQ').onclick = () => quitaRegla(-1); $('#bRegla1').onclick = () => { if (E.regla >= 0) quitaRegla(E.regla); };
$('#reglaMarcas').innerHTML = MARCAS.map(([k, n]) => `<button data-r="${k}">${n}</button>`).join(''); document.querySelectorAll('#reglaMarcas button').forEach(b => b.onclick = () => reglas.marca(b.dataset.r));
addEventListener('keydown', e => {
  if (E.mundo) return;      // conduciendo, las teclas son del coche (libre.js)
  if (['SELECT', 'INPUT', 'TEXTAREA'].includes(e.target.tagName) && e.target.type !== 'range') return;
  if (e.code === 'Space') { e.preventDefault(); $('#bPlay').onclick(); }
  if (e.code === 'ArrowLeft') { e.preventDefault(); paso(-1, !e.shiftKey); }      // flechas: un fotograma; con mayúsculas, medio segundo
  if (e.code === 'ArrowRight') { e.preventDefault(); paso(1, !e.shiftKey); }
  if (e.code === 'PageDown') { e.preventDefault(); clase.momento(); }      // las teclas que mandan los pasadiapositivas
  if (e.code === 'PageUp') { e.preventDefault(); clase.anterior(); }
  if (e.code === 'KeyM') marca();
  if (e.code === 'Comma') marcaIr(-1); if (e.code === 'Period') marcaIr(1);
  if (e.code === 'Escape') { if (E.midiendo) mide(false); else reglas.elige(-1); }
  if ((e.code === 'Delete' || e.code === 'Backspace') && E.regla >= 0) { e.preventDefault(); quitaRegla(E.regla); }      // Supr quita solo la regla elegida
});

// Ratón: pinchar un vehículo lo elige; desde dentro, arrastrar gira la cabeza y la rueda acerca. Midiendo, los dos clics marcan los extremos.
const lienzo = renderer.domElement, rayo = new THREE.Raycaster(); clicSenal = creaClicSenales({ THREE, cam, lienzo, raices: () => [suelo && suelo.grupo, extras && extras.grupo, piezas && piezas.grupo], vehiculos: () => Object.entries(veh).filter(([id]) => !(enCabina() && id === E.sel)).map(x => x[1]).flatMap(o => [o.v.grupo, o.v.remolque].filter(Boolean)), nombre: k => k + '. ' + menuSenales.datos.nombre(k), libre: () => !E.midiendo && !abajo }); const planoSuelo = new THREE.Plane(UP, 0); let abajo = null;
const enSuelo = e => { rayo.setFromCamera(new THREE.Vector2(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1), cam); planoSuelo.constant = 0; let p = rayo.ray.intersectPlane(planoSuelo, new THREE.Vector3());
  if (E.sim.g.altura) for (let i = 0; i < 8 && p; i++) { planoSuelo.constant = -altoZ(p.x, p.z); p = rayo.ray.intersectPlane(planoSuelo, p); }      // en cuesta: se afina hasta dar con la calzada
  return p && p.length() < 3000 ? [p.x, p.z] : null; };
reglas = creaReglas({ THREE, scene, E, cam, lienzo, enSuelo, altoZ, rotulo, coma, geoCinta, matSuelo, alCambiar: () => marcaBotones(), alCoger: () => { if (!E.play) return; vuelo = null; aMano(); if (E.modo === 'seguir') sueltaLado(); },      // con la cámara en marcha no hay quien la estire
  tapado: e => { rayo.setFromCamera(new THREE.Vector2(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1), cam); return rayo.intersectObjects(Object.values(veh).flatMap(o => [o.v.grupo, o.v.remolque].filter(Boolean)), true).some(h => h.object.isMesh && h.object.userData.actor); } });
// Con los dedos: uno gira (desde arriba, desplaza), dos desplazan y acercan, un toque elige y dos seguidos siguen al vehículo.
const dedos = new Map(); let pinza = null, toque = null;
const centroDedos = () => { const [a, b] = [...dedos.values()]; return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.hypot(a.x - b.x, a.y - b.y) }; };
addEventListener('pointerdown', () => { ctl.touches.ONE = E.modo === 'planta' ? THREE.TOUCH.PAN : THREE.TOUCH.ROTATE; }, true);      // antes de que lo reciba OrbitControls
// El vehículo que hay bajo el dedo. Con el dedo no hace falta acertar en la chapa: vale su nombre o un poco al lado.
function vehEn(x, y) {
  for (const m of [4, 16]) for (const a of E.sim.actores) {
    const n = veh[a.d.id].nombre, r = n.style.display !== 'none' && n.getBoundingClientRect(); if (r && r.width && x > r.left - m && x < r.right + m && y > r.top - m && y < r.bottom + m) return a.d.id;
    if (enCabina() && a.d.id === E.sel) continue; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, mal = false;
    for (const q of rects(a.d.tipo, estado(E.sim, a, E.t))) for (const u of [-0.5, 0.5]) for (const w of [-0.5, 0.5]) for (const h of [0, a.T.alto ? 3 : 1.5]) { const c = Math.cos(q.h), s = Math.sin(q.h), X = q.x + q.L * u * c - q.W * w * s, Y = q.y + q.L * u * s + q.W * w * c; v3.set(X, alto(X, Y) + h, -Y).project(cam); if (v3.z > 1) { mal = true; continue; } const px = (v3.x + 1) / 2 * innerWidth, py = (1 - v3.y) / 2 * innerHeight; x0 = Math.min(x0, px); x1 = Math.max(x1, px); y0 = Math.min(y0, py); y1 = Math.max(y1, py); }
    if (!mal && x > x0 - m && x < x1 + m && y > y0 - m && y < y1 + m) return a.d.id;
  }
  return null;
}
lienzo.addEventListener('pointerdown', e => {
  vuelo = null; if (e.pointerType !== 'mouse') dedos.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (dedos.size > 1) { if (abajo) abajo.movido = true; pinza = { ...centroDedos(), fov: E.fovDentro, r: relO.radius }; toque = null; return; }
  abajo = { id: e.pointerId, x: e.clientX, y: e.clientY, yaw: E.yaw, pitch: E.pitch, movido: false, pan: e.button > 0 || e.ctrlKey || e.metaKey || e.shiftKey, tope: e.pointerType === 'mouse' ? 5 : 11 };
});
addEventListener('pointermove', e => {
  if (dedos.has(e.pointerId)) dedos.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pinza) {
    if (dedos.size < 2) return; const c = centroDedos(), va = Math.hypot(c.x - pinza.x, c.y - pinza.y); if (va + Math.abs(c.d - pinza.d) > 8) aMano();
    if (enCabina()) { E.fovDentro = lim(pinza.fov * pinza.d / Math.max(30, c.d), 35, 95); cam.fov = E.fovDentro; cam.updateProjectionMatrix(); } else if (E.modo === 'seguir' && E.lado) { if (va > 26) sueltaLado(); else relO.radius = relS.radius = lim(pinza.r * pinza.d / Math.max(30, c.d), ctl.minDistance, ctl.maxDistance); }      // siguiendo: con dos dedos se acerca sin soltarlo; si se desplaza, se suelta
    return;
  }
  if (abajo && e.pointerId !== abajo.id) return;
  if (E.midiendo && E.midiendo.a && e.target === lienzo && !(abajo && abajo.movido)) reglas.previa(enSuelo(e));
  if (!abajo) return;
  const dx = e.clientX - abajo.x, dy = e.clientY - abajo.y; if (Math.abs(dx) + Math.abs(dy) > abajo.tope) { abajo.movido = true; aMano(); }
  if (abajo.movido && E.modo === 'seguir') { if (abajo.pan) sueltaLado(); else { giraSiguiendo(); girando = true; } }      // arrastrar gira y sigue con él; con el botón derecho (o Ctrl) se desplaza y queda libre
  if (enCabina() && abajo.movido) { E.yaw = Math.max(-175, Math.min(175, abajo.yaw + dx * 0.22)); E.pitch = Math.max(-45, Math.min(35, abajo.pitch + dy * 0.16)); if (E.mirar) { E.mirar = ''; marcaBotones(); } }
});
function sueltaDedo(e) {      // true si era uno de varios dedos: no cuenta como toque
  const varios = !!pinza; dedos.delete(e.pointerId); if (!varios) return false;
  if (dedos.size === 1) { const [id, p] = [...dedos][0]; abajo = { id, x: p.x, y: p.y, yaw: E.yaw, pitch: E.pitch, movido: true, tope: 11 }; pinza = null; } else if (!dedos.size) { pinza = null; abajo = null; } else pinza = { ...centroDedos(), fov: E.fovDentro, r: relO.radius };
  return true;
}
addEventListener('pointercancel', e => { if (!sueltaDedo(e)) abajo = null; });
let tocado = '';
addEventListener('pointerup', e => {
  if (sueltaDedo(e)) return; if (abajo && e.pointerId !== abajo.id) return;
  const S = abajo && !abajo.movido && enCabina() && e.pointerType !== 'mouse' && ESPEJOS.find(s => { if (!s.n) return false; const r = s.marco.getBoundingClientRect(); return e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom + 24; });
  if (S) ponEspejo(S.n);      // con el dedo, los retrovisores no recogen el toque (así se puede girar la cabeza empezando encima de uno): se mira aquí si era para ellos
  else if (abajo && !abajo.movido && e.target === lienzo && !E.mundo) {
    if (E.midiendo) {
      reglas.punto(enSuelo(e));
    } else if (enCabina() && (tocado = retrov.toca(new THREE.Vector2(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1), cam))) ponEspejo(tocado);
    else {
      rayo.setFromCamera(new THREE.Vector2(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1), cam);
      const cosas = [grupoFotos]; for (const o of Object.values(veh)) { cosas.push(o.v.grupo); if (o.v.remolque) cosas.push(o.v.remolque); }
      const h = rayo.intersectObjects(cosas, true).find(x => x.object.isMesh && (x.object.userData.actor || x.object.userData.foto != null));
      const conDedo = e.pointerType !== 'mouse', sn = clicSenal.en(e.clientX, e.clientY, conDedo);
      if (h && h.object.userData.foto != null) ir(h.object.userData.foto);      // tocar una captura lleva a ese momento
      else if (sn && (sn.exacta || !((h && !(enCabina() && h.object.userData.actor === E.sel)) || (conDedo && vehEn(e.clientX, e.clientY))))) { toque = null; clicSenal.suelta(); menuSenales.ejemplo(sn.cod); }      // pinchar una señal pone su ejemplo
      else {
        const dedo = e.pointerType !== 'mouse', id = h ? h.object.userData.actor : dedo ? vehEn(e.clientX, e.clientY) : null, suyo = enCabina() && id === E.sel, ya = performance.now(); if (id && !suyo) elige(id);
        if (dedo && id && !suyo) { if (toque && toque.id === id && ya - toque.t < 400 && Math.hypot(e.clientX - toque.x, e.clientY - toque.y) < 40) { toque = null; if (E.modo === 'seguir') ponLado('T'); else ponModo('seguir', true); } else toque = { id, t: ya, x: e.clientX, y: e.clientY }; } else toque = null;      // doble toque: a seguirlo
      }
    }
  }
  abajo = null;
});
lienzo.addEventListener('wheel', e => { vuelo = null; aMano(); if (E.modo === 'seguir' && E.lado) relO.radius = lim(relO.radius * (e.deltaY > 0 ? 1.12 : 1 / 1.12), ctl.minDistance, ctl.maxDistance); if (!enCabina()) return; e.preventDefault(); E.fovDentro = Math.max(35, Math.min(95, E.fovDentro + Math.sign(e.deltaY) * 4)); cam.fov = E.fovDentro; cam.updateProjectionMatrix(); }, { passive: false });

function ajusta() { renderer.setPixelRatio(E.pr); renderer.setSize(innerWidth, innerHeight); amb.tamano(innerWidth, innerHeight, E.pr); cam.aspect = innerWidth / innerHeight; pinta.corr = null; cam.clearViewOffset(); cam.updateProjectionMatrix(); }
addEventListener('resize', () => { ajusta(); mideZona(); ventanas.coloca(); reencuadra(true); }); ajusta();

// ---------- Arranque ----------
if (VEH.precarga && !PAR.has('maqueta')) VEH.precarga();
{ const q = amb.entiende(PAR.get('amb') || 'dia') || amb.entiende('dia'); for (const k of TIEMPOS) if (PAR.has(k)) q.tiempo[k] = lim(+PAR.get(k) || 0, 0, 1); ponAmbiente(q); }      // ?amb=noche&lluvia=0.8
{ const e0 = trae(PAR.get('e')) || ESCENAS.find(e => e.id === 'B-01') || ESCENAS[0]; abreEscena(e0.id, PAR.has('v') ? +PAR.get('v') : ordenVar(e0)[0]); traeCompartido(); }      // sin decir cuál, se abre la forma correcta; y sin decir escena, una en la que se ve todo desde la primera imagen (gira y a su derecha lleva una bici)
if (PAR.get('sel')) elige(PAR.get('sel'));
if (PAR.get('t')) E.t = Math.min(E.sim.dur, +PAR.get('t'));
if (PAR.get('modo')) ponModo(PAR.get('modo'), true, true); else if (PAR.get('t') && !E.esc.lado) ladoAuto(true);      // sin decir nada, ya va siguiendo al protagonista (abreEscena)
if (PAR.get('lado')) ponLado(PAR.get('lado'), true);
if (PAR.get('espejos')) ponEspPan(PAR.get('espejos') !== '0');
if (PAR.get('espejo')) ponEspejo(PAR.get('espejo'));
if (PAR.get('cal')) ponCalidad(PAR.get('cal'));
if (PAR.get('t')) E.t = Math.min(E.sim.dur, +PAR.get('t'));
if (PAR.get('yaw')) { E.yaw = +PAR.get('yaw'); E.mirar = ''; }
if (PAR.has('rutas')) pon('ruta', 'todos', true);
montaChips(); marcaBotones(); pintaAjustes();

// Fluidez: se mide el tiempo por fotograma y, en calidad automática, si va justo se baja primero la nitidez y luego el nivel.
let antes = performance.now();
function cargado() { const m = suelo && suelo.grupo.userData.info && suelo.grupo.userData.info.ms; if (m && m.texturas == null) return false; for (const id in veh) if (!veh[id].cargado) return false; return true; }
function bucle(ahora) {
  requestAnimationFrame(bucle);      // lo primero: si algo falla al pintar, el visor sigue vivo
  const real = ahora - antes, dt = Math.min(0.1, real / 1000); antes = ahora; pinta.dt = dt;
  if (real < 250 && !document.hidden) fluidez.ms += (real - fluidez.ms) * 0.04;
  if (preparando) { fluidez.ms = 16; fluidez.espera = Math.max(fluidez.espera, 90); }      // mientras se prepara una escena los cuadros largos no cuentan: bajaban la calidad sin motivo
  if (TELEFONO && !cargado()) { fluidez.ms = 16; fluidez.espera = Math.max(fluidez.espera, 150); }      // en el teléfono tampoco cuentan los tirones de cuando aún están llegando las texturas y los coches
  if (E.calidad === 'auto' && --fluidez.espera < 0 && fluidez.ms > (TELEFONO ? 38 : 25) && !document.hidden) {
    if (TELEFONO) {      // una sola bajada, no a trompicones: a poco que no llegue, la nitidez; si va muy justo, calidad baja de una vez, y se recuerda para la próxima
      if (fluidez.ms > 55 || E.pr <= 1) { if (E.nivel > 0) { ponNivel(0); try { localStorage.setItem('autoescuela-nivel', '0'); } catch (e) { /* no se guarda */ } } } else { E.pr = 1; ajusta(); }
    } else if (E.pr > 1) { E.pr = Math.max(1, E.pr - 0.25); ajusta(); } else if (E.nivel > 0) ponNivel(E.nivel - 1);
    fluidez.espera = 150; fluidez.bien = 0; fluidez.bajas = (fluidez.bajas || 0) + 1;
  }
  // Si va sobrado unos 15 s seguidos, sube un paso; tras varias bajadas se deja como está, para que no oscile.
  if (E.calidad === 'auto' && !document.hidden && (fluidez.bajas || 0) < (TELEFONO ? 1 : 6)) {
    fluidez.bien = fluidez.ms < 18.5 ? (fluidez.bien || 0) + 1 : 0;
    if (fluidez.bien > 900) { fluidez.bien = 0; fluidez.espera = 240; if (E.pr < prMax()) { E.pr = Math.min(prMax(), E.pr + 0.25); ajusta(); } else if (E.nivel < (TELEFONO ? 1 : 2)) ponNivel(E.nivel + 1); }
  }
  if (taller && taller.activo) { taller.cuadro(dt); return; }      // con el Taller abierto, la calle se queda parada
  if (E.mundo) { if (!preparando) libre.cuadro(dt); } else if (E.play && !preparando) avanza(dt * E.vel);
  if (E.oculto && (bucle.n = (bucle.n || 0) + 1) % 10) return;      // esta pantalla está haciendo de mando: la escena sigue, pero casi no se dibuja
  pinta();
}
// Avanza el tiempo: al llegar al final para, vuelve a empezar (repite todo) o vuelve al marcador de antes (repite entre marcas).
function avanza(d) {
  const t0 = E.t; E.t += d;
  if (E.parada != null) { if (!clase.alAvanzar() && E.t >= E.sim.dur) { E.t = E.sim.dur; E.play = false; clase.suelta(); } return; }      // «Siguiente momento»: hasta allí, sin repeticiones
  if (E.bucle === 'marc') { if (!E.tramo) E.tramo = tramoDe(t0); if (E.t >= E.tramo[1]) E.t = E.tramo[0]; }
  else if (E.t >= E.sim.dur) { if (E.bucle === 'todo') E.t = 0; else { E.t = E.sim.dur; E.play = false; } }
}
// Rayos X en la escena: la primera vez que se pulsa se carga
let rayosE = null, rayosP = null; const traeRayos = () => rayosP ||= import('./rayos_escena.js?v=5b26c4c451').then(m => (rayosE = m.creaRayosEscena({ veh, boton: $('#bRayos'), avisa: s => avisaRayos(s) }))).catch(e => { rayosP = null; console.warn('Rayos X: no se pudo cargar', e); });
const avisaRayos = s => { let a = $('#avisoRayos'); if (!a) { a = document.createElement('div'); a.id = 'avisoRayos'; a.className = 'caja'; a.style.cssText = 'position:absolute;left:50%;top:70px;transform:translateX(-50%);z-index:9;padding:8px 14px'; document.body.append(a); } a.textContent = s; a.hidden = false; clearTimeout(avisaRayos.t); avisaRayos.t = setTimeout(() => { a.hidden = true; }, 4000); };
$('#bRayos').onclick = async () => { const R = await traeRayos(); if (R) R.alterna(); };
// El Taller (guías del coche paso a paso): se carga la primera vez que se pide
let taller = null, tallerP = null; const traeTaller = () => tallerP ||= import('./taller.js?v=5b26c4c451').then(m => (taller = m.creaTaller({ renderer, VEH, caja: $('#vTaller'), boton: $('#bTaller'), viaje: () => traeSala().then(S => S && S.abreViaje()), barra: () => $('#arriba').getBoundingClientRect().bottom, alCambiar: si => { if (si) { taller.play0 = E.play; E.play = false; } else { ajusta(); marcaBotones(); } } }))).catch(e => { tallerP = null; console.warn('Taller: no se pudo cargar', e); });
$('#bTaller').onclick = async () => { const T = await traeTaller(); if (T) T.ventana(true); };
requestAnimationFrame(bucle);
// ---------- Manejo desde fuera (el mando del móvil): mover la cámara sin ratón ----------
const esf = new THREE.Spherical();
const ponPoseO = { v: null };
const manejo = {
  // dx, dy: lo arrastrado, en fracciones del ancho de la zona táctil
  orbita(dx, dy) {
    vuelo = null; aMano();
    if (enCabina()) { E.yaw = lim(E.yaw + dx * 150, -175, 175); E.pitch = lim(E.pitch + dy * 80, -45, 35); if (E.mirar) { E.mirar = ''; marcaBotones(); } return; }
    if (E.modo === 'planta') return manejo.desplaza(dx, dy);
    sueltaLado();
    vA.copy(cam.position).sub(ctl.target); esf.setFromVector3(vA);
    esf.theta -= dx * 4.2; esf.phi = lim(esf.phi - dy * 2.6, 0.06, ctl.maxPolarAngle);
    cam.position.copy(ctl.target).add(vA.setFromSpherical(esf));
  },
  zoom(f) {   // f > 1 acerca
    vuelo = null; aMano(); f = lim(f, 0.5, 2);
    if (enCabina()) { E.fovDentro = lim(E.fovDentro / f, 35, 95); cam.fov = E.fovDentro; cam.updateProjectionMatrix(); return; }
    if (E.modo === 'seguir' && E.lado) { relO.radius = lim(relO.radius / f, ctl.minDistance, ctl.maxDistance); return; }      // atada al vehículo: se acerca sin soltarse
    vA.copy(cam.position).sub(ctl.target); const r = lim(vA.length() / f, ctl.minDistance, ctl.maxDistance);
    cam.position.copy(ctl.target).add(vA.setLength(r));
  },
  desplaza(dx, dy) {   // mueve la vista por el suelo
    if (enCabina()) return; vuelo = null; aMano(); sueltaLado();
    const r = cam.position.distanceTo(ctl.target) * 1.1;
    cam.getWorldDirection(vA); vA.y = 0; if (vA.lengthSq() < 1e-6) vA.set(0, 0, -1); vA.normalize();
    vT.set(-vA.z, 0, vA.x);   // derecha de la cámara, sobre el suelo
    const m = vT.multiplyScalar(-dx * r).addScaledVector(vA, dy * r);
    cam.position.add(m); ctl.target.add(m);
  },
  ir,
  // La cámara como la lleva la bola del mando: giro (az), altura (pol, 0 = desde arriba) y distancia (r) alrededor de lo que mira.
  leeCam() {
    if (enCabina()) { cam.getWorldDirection(vA); return { az: Math.atan2(-vA.x, -vA.z), pol: Math.acos(lim(-vA.y, -1, 1)), r: 5, tx: cam.position.x, tz: cam.position.z }; }
    const q = vuelo ? vuelo.q1 : ctl.target; vA.copy(vuelo ? vuelo.p1 : cam.position).sub(q); esf.setFromVector3(vA);
    return { az: esf.theta, pol: esf.phi, r: esf.radius, tx: q.x, tz: q.z };
  },
  camara(az, pol, r) {
    if (enCabina()) return; vuelo = null; aMano();
    if (E.modo === 'seguir' && E.lado) {      // atada al vehículo: gira y se acerca alrededor de él, sin soltarse
      giraSiguiendo(); const e = posActor(E.sel).e; relS.set(lim(r, ctl.minDistance, ctl.maxDistance), lim(pol, 0.02, ctl.maxPolarAngle), wrap(az - (e.rumbo ?? e.h))); relO.copy(relS); return;
    }
    if (E.modo === 'planta' && pol > 0.12) { E.modo = 'libre'; ctl.enableRotate = true; marcaBotones(); }   // girar la vista desde arriba la convierte en vista libre, sin saltos
    esf.set(lim(r, ctl.minDistance, ctl.maxDistance), lim(pol, 0.02, ctl.maxPolarAngle), az);
    cam.position.copy(ctl.target).add(vA.setFromSpherical(esf));
  },
  // Dónde está ahora cada vehículo (y su remolque), para el plano del mando: sale de la simulación, no de lo pintado.
  posiciones() { const r3 = x => +x.toFixed(3); return E.sim.actores.map(a => { const e = estado(E.sim, a, E.t), q = [a.d.id, r3(e.x), r3(-e.y), r3(e.h)]; if (e.rem) q.push(r3(e.rem[0]), r3(-e.rem[1]), r3(e.rem[2])); return q; }); },
  // Frente del vehículo elegido, como giro de cámara: desde ahí se le ve de cara.
  frente() { const h = estado(E.sim, actorSel(), E.t).h; return Math.atan2(Math.cos(h), -Math.sin(h)); },
  // Vistas de la bola: de frente (F), trasera (T), derecha (D), izquierda (I) y desde arriba (A) del vehículo elegido.
  // Desde dentro giran la cabeza; siguiendo, cambian el lado desde el que se sigue; en vista libre, la cámara vuela a ese lado y se queda.
  vista(eje) {
    if (enCabina()) { if (eje in YAW) ponMirar(eje); return; }
    aMano(); if (E.modo === 'seguir') { ponLado(eje); return; }
    const { v } = posActor(E.sel), f = manejo.frente(), c = manejo.leeCam();
    const az = f + ({ F: 0, T: Math.PI, D: -Math.PI / 2, I: Math.PI / 2, A: Math.PI }[eje] || 0), arriba = eje === 'A';
    if (E.modo === 'planta') { E.modo = 'libre'; ctl.enableRotate = true; marcaBotones(); }
    esf.set(arriba ? Math.max(c.r, 26) : lim(c.r, 9, 30), arriba ? 0.03 : 1.3, az);
    const q = new THREE.Vector3(v.x, v.y - 0.2, v.z); vuela(q.clone().add(vA.setFromSpherical(esf)), q, false); previo = null;
  },
  // La cámara tal cual, para las otras pantallas (copia.js). Desde dentro: cabeza y abertura. Siguiendo a un vehículo, medida desde él.
  pose() { if (enCabina()) return [E.yaw, E.pitch, E.fovDentro]; const o = E.modo === 'seguir' ? posActor(E.sel).v : null, p = cam.position, q = ctl.target; return o ? [p.x - o.x, p.y - o.y, p.z - o.z, q.x - o.x, q.y - o.y, q.z - o.z] : [p.x, p.y, p.z, q.x, q.y, q.z]; },
  ponPose(c, k, conEl, aspecto) {
    if (enCabina()) { if (c.length !== 3) return; E.yaw += (c[0] - E.yaw) * k; E.pitch += (c[1] - E.pitch) * k; const f = Math.min(98, Math.max(c[2], 2 * Math.atan(Math.tan(c[2] * RAD / 2) * lim(aspecto / (innerWidth / innerHeight), 1, 4)) / RAD)); if (Math.abs(E.fovDentro - f) > 0.05) { E.fovDentro = f; cam.fov = f; cam.updateProjectionMatrix(); } return; }
    if (c.length !== 6) return; vuelo = null; E.tocada = true; E.aparcada = false; const o = conEl ? posActor(E.sel).v : vA.set(0, 0, 0).clone(), q = new THREE.Vector3(c[3], c[4], c[5]).add(o), p = new THREE.Vector3(c[0], c[1], c[2]).add(o).sub(q);
    p.multiplyScalar(lim(aspecto / (innerWidth / innerHeight), 1, 2.2)).add(q);      // en una pantalla más estrecha, algo más lejos: que quepa lo mismo
    if (conEl) { if (!ponPoseO.v || k === 1) ponPoseO.v = [p.clone().sub(o), q.clone().sub(o)]; ponPoseO.v[0].lerp(p.sub(o), k); ponPoseO.v[1].lerp(q.sub(o), k); cam.position.copy(ponPoseO.v[0]).add(o); ctl.target.copy(ponPoseO.v[1]).add(o); return; }
    ponPoseO.v = null; if (cam.position.distanceTo(p) > 40) k = 1; cam.position.lerp(p, k); ctl.target.lerp(q, k);
  },
  mira(y) { E.yaw = +y || 0; E.pitch = -4; E.mirar = ''; marcaBotones(); },
};
// Para pruebas desde la consola y para el mando del móvil.
$('#bCompara').onclick = () => { comparador.alterna(); montaUI(); };
window.visor = { VEH, eligeV, vida: { hay: hayVida, pon: entornoVivo }, casas: { hay: casasHoy, pon: ponCasas }, recon, FAMILIAS, agarreHoy, tiempoSuyo, get sueloTxt() { const s = $('#avisoSuelo'); return s.hidden ? '' : s.textContent; }, viseraAhora, ponVisera, subeVisera, get deslumbre() { return deslumbre; }, ponProblemas, ojosAhora, pideVista: grande05, E, D, pinta, comparador, panRuedas, testigos: menuTestigos, compara: () => { comparador.alterna(); montaUI(); }, ponCristal, cristalAhora, cristalEscena, lunaCoche, ponModo, ponLado, ponMirar, ponOjos, ponEspejo, ponEspPan, cuadro, ponCuadroPan, ponPestana, tienePestana, espejoSolo, regula, reguladoDe, retrov, elige, montaEscena, abreEscena, ponAmbiente, ponHora, ponTiempo, alternaTiempo, despeja, ponOclusion, ponAjuste, ajustesCero, ponCalidad, pon, vale, alguno, ponNombre, nombreDe,
  paso, marca, marcaIr, marcasFuera, ponBucle, tramoDe, foto, quitaFoto, irFoto, ponRegla, quitaRegla, mide, get reglas() { return reglas; }, avanza,
  veh, cam, ctl, scene, renderer, amb, estado: SIM.estado, get preparando() { return preparando > 0; }, ordenVar, permisos: PERM, ponPermiso, get permiso() { return PERM.permisoPuesto(); }, fluidez, THREE, manejo, abreGolpe, get golpe() { return E.golpe; }, clase, ventanas, ponClase, ponLetra, get metros() { return metros; }, ponFav, esFav, get favs() { return FAVS.slice(); }, ESCENAS, GRUPOS, senales: menuSenales.datos, menuSenales, clicSenal, TIPOS, VISION, grupoDe, nDe, cortoDe, CLAVES, get suelo() { return suelo; } };
window.visor.VEH = VEH; window.visor.traeTaller = traeTaller; window.visor.traeRayos = traeRayos; Object.defineProperty(window.visor, 'rayos', { get: () => rayosE }); Object.defineProperty(window.visor, 'taller', { get: () => taller }); if (PAR.has('taller')) traeTaller().then(T => T && T.abre(PAR.get('taller') || null, +(PAR.get('paso') || 1) - 1));
// La sala de la clase (preguntas, «Llegar vivos» y fichas de alumnos): se carga la primera vez que se pide
let sala = null; const traeSala = () => sala ||= import('./sala.js?v=5b26c4c451').then(m => m.iniciaSala(window.visor)).catch(e => { sala = null; console.warn('Sala: no se pudo cargar', e); });
window.visor.traeSala = traeSala; $('#bSala').onclick = async () => { const S = await traeSala(); if (S) S.alterna(); }; if (PAR.has('sala')) traeSala().then(S => S && S.abreCaja());
// «Conducir aquí»: el coche lo llevas tú y la calle está viva. Se carga la primera vez que se pide.
const traeLibre = () => libreP ||= import('./libre.js?v=5b26c4c451').then(m => (libre = m.creaLibre({ v: window.visor, scene, THREE, E, calcula, ctl, lienzo, analizaChoque, montaUI, eligeV, varAhora, abreEscena, conductor: () => PERM.permisoPuesto() }))).catch(e => { libreP = null; console.warn('Conducir: no se pudo cargar', e); });
window.visor.traeLibre = traeLibre; window.visor.puedeLibre = () => puedeLibre(E.esc); Object.defineProperty(window.visor, 'libre', { get: () => libre }); $('#bLibre').onclick = async () => { const L = await traeLibre(); if (L) L.alterna(); }; if (PAR.has('conducir')) traeLibre().then(L => L && L.empieza());
Object.defineProperty(window.visor, 'paris', { get: () => paris }); if (enParis()) traeParis().then(P => { if (P) P.pon(enParis()); });
window.visor.traeMapa = traeMapa; import('./enlace_mando.js?v=5b26c4c451').then(m => { window.__enlaceMando = m.iniciaMando(window.visor); }).catch(e => console.warn('Mando del móvil: no se pudo cargar', e));
if (PAR.has('promo')) import('./promo.js?v=5b26c4c451' + Date.now()).then(m => m.iniciaPromo(window.visor)).catch(e => console.warn('Vídeo: no se pudo cargar', e));      // el recorrido del vídeo explicativo (solo en este ordenador)
// «Dénia libre» (experimental): si se ha entrado al caso desde allí, un botón para volver al mismo punto del mapa. Se quita borrando esta línea.
if (PAR.get('volver') === 'denia') { const b = document.createElement('button'); b.id = 'bDenia'; b.textContent = '‹ Dénia libre'; b.title = 'Volver al mapa de Dénia, donde estabas'; b.onclick = () => { location.href = 'denia/index.html?sigue=1'; }; $('#arriba').prepend(b); }

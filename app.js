// app.js — visor de educación vial (prototipo).
// Plano de la simulación: x al este, y al norte. En three: (x, altura, −y).
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import * as SIM from './sim.js';
import * as ESC from './escenas.js';
import * as VEH from './vehiculos.js?v=9';
import { creaSuelo } from './suelo.js?v=7';
import { creaSueloTramo } from './suelo_tramo.js?v=2';
import { analizaChoque } from './choque.js?v=2';
import { abolla, ponAbolladura, liberaAbolladura } from './deforma.js?v=1';
import { creaAmbiente, AMBIENTES } from './ambiente.js?v=8';
const { TIPOS, VISION, simula, estado, rects, queVe, geom, pos, wrap, DT } = SIM;
const { creaVehiculo, ponNoche } = VEH;
const ESCENAS = ESC.ESCENAS, GRUPOS = ESC.GRUPOS || [{ id: 'glorietas', nombre: 'Glorietas' }];
const geomDe = SIM.geomDe || (esc => geom(esc.glorieta));              // la geometría del suelo según la clase de escena (glorieta, cruce…)
const claveSuelo = esc => JSON.stringify(esc.glorieta || esc.cruce || esc.via || {});

const $ = s => document.querySelector(s);
const RAD = Math.PI / 180, UP = THREE.Object3D.DEFAULT_UP, FOT = 1 / 30;   // FOT: un fotograma de la línea de tiempo
const PAR = new URLSearchParams(location.search);
window.addEventListener('error', e => { const d = $('#error'); d.style.display = 'block'; d.textContent = 'Fallo del programa: ' + (e.message || e.error); });
const lim = (x, a, b) => Math.max(a, Math.min(b, x));
const coma = (x, n) => (+x).toFixed(n).replace('.', ',');

// ---------- Estado ----------
// En un teléfono la calidad automática empieza en media (va más holgado); en un ordenador, en alta.
const TELEFONO = matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 820;
const E = {
  esc: null, iVar: 0, sim: null, simN: 0, t: 0, play: false, vel: 1,
  modo: 'libre', sel: 'A',
  lado: '',        // siguiendo: 'F', 'T', 'D', 'I', 'A' (siempre desde ese lado), 'fijo' (posición fijada) o '' (va con él, sin girar)
  mirar: 'F',      // desde dentro: hacia dónde mira ('' si se ha girado la cabeza a mano)
  espejo: 'int',   // vista de retrovisores: cuál va en grande
  de: {},          // lo de cada vehículo: zonas de visión y sus sectores, recorrido, nombre, luces y señales (ver D)
  para: 'todos', zonasAMano: false,
  amb: 'dia',
  marc: [], marcDe: {}, bucle: 'no', tramo: null,   // marcadores del usuario (segundos) y repetición
  fotos: [], frenos: [], reglas: [], midiendo: null,
  desf: {}, yaw: 0, pitch: -4, fovDentro: 72,
  calidad: 'auto', nivel: TELEFONO ? 1 : 2, pr: Math.min(devicePixelRatio, TELEFONO ? 1.5 : 2),
};
E.opGolpe = { cinturon: true, carga: 0 };
try { E.marcDe = JSON.parse(localStorage.getItem('autoescuela-marcas') || '{}') || {}; } catch (e) { E.marcDe = {}; }

const fluidez = { ms: 16, espera: 240 };   // tiempo medio por fotograma y espera hasta el próximo ajuste

// ---------- Lo de cada vehículo ----------
const LUCES = ['pos', 'cruce', 'carretera', 'nieblaDel', 'nieblaTras'], SENALES = ['intIzq', 'intDer', 'emerg', 'freno', 'atras'];
const CLAVES = ['zonas', 'zDel', 'zLat', 'zTras', 'ruta', 'nombre', 'auto', ...LUCES, ...SENALES];
const D = id => E.de[id] || (E.de[id] = { zonas: false, zDel: true, zLat: true, zTras: true, ruta: false, nombre: true, alias: '', auto: true,
  pos: false, cruce: false, carretera: false, nieblaDel: false, nieblaTras: false, intIzq: false, intDer: false, emerg: false, freno: false, atras: false });
const ids = () => (E.sim ? E.sim.actores.map(a => a.d.id) : []);
const quienes = id => (id === 'todos' ? ids() : ids().includes(id) ? [id] : []);
const vale = (k, id = E.para) => { const q = quienes(id); return q.length > 0 && q.every(i => !!D(i)[k]); };
const alguno = k => ids().some(i => !!D(i)[k]);
// Enciende o apaga una cosa en un vehículo o en todos. Sin valor: la cambia (con «todos»: si todos la tienen se apaga; si no, se enciende en todos).
function pon(k, id = E.para, v) {
  if (!CLAVES.includes(k)) return;
  if (v === undefined) v = !vale(k, id);
  for (const i of quienes(id)) {
    const d = D(i);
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
    if (E.amb === 'noche' || E.amb === 'atardecer') return { pos: true, cruce: true };
    if (E.amb === 'niebla') return { pos: true, cruce: true, nieblaDel: true, nieblaTras: true };
    return {};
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

// Retrovisores: cada uno se pinta en una imagen aparte y se enseña volteado (como un espejo). El que va en grande, en una imagen mayor.
const camEsp = new THREE.PerspectiveCamera(14, 2, 0.45, 1500);
const hud = new THREE.Scene(), camHud = new THREE.OrthographicCamera(0, 1, 1, 0, -1, 1);
const rtGrande = new THREE.WebGLRenderTarget(1536, 768, { samples: 4, type: THREE.HalfFloatType });
const ESPEJOS = [0, 1, 2].map(() => {
  const rt = new THREE.WebGLRenderTarget(768, 384, { samples: 4, type: THREE.HalfFloatType });
  const geo = new THREE.PlaneGeometry(1, 1); const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i));
  const malla = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: rt.texture, depthTest: false }));
  malla.visible = false; hud.add(malla);
  const marco = document.createElement('div'); marco.className = 'marco'; marco.innerHTML = '<span></span>'; $('#rotulos').appendChild(marco);
  const S = { rt, malla, marco, n: '' };
  marco.onclick = () => { if (S.n) ponEspejo(S.n); };   // tocar un retrovisor lo pone en grande
  return S;
});
const NOMBRE_ESPEJO = { izq: 'Retrovisor izquierdo', der: 'Retrovisor derecho', int: 'Retrovisor interior' };

let suelo = null;
const veh = {};          // id → { v (creaVehiculo), tipo, halo, haloRem, nombre }
const grupoRutas = new THREE.Group(); scene.add(grupoRutas);
const grupoFotos = new THREE.Group(); scene.add(grupoFotos);
const grupoFrenos = new THREE.Group(); scene.add(grupoFrenos);
const grupoReglas = new THREE.Group(); scene.add(grupoReglas);
const zonasDe = {};      // id → { malla, tipo, cx, cy, n, col, fade, sec, clave }
const golpe = document.createElement('div'); golpe.className = 'golpe'; golpe.textContent = '¡Golpe!'; golpe.style.display = 'none'; $('#rotulos').appendChild(golpe);
const rotulo = (clase, txt) => { const d = document.createElement('div'); d.className = clase; d.innerHTML = txt || ''; d.style.display = 'none'; $('#rotulos').appendChild(d); return d; };
// pone un rótulo de pantalla sobre un punto de la escena
const v3 = new THREE.Vector3();
function cuelga(d, x, y, z) {
  v3.set(x, y, z).project(cam);
  if (v3.z > 1 || Math.abs(v3.x) > 1.08 || Math.abs(v3.y) > 1.08) { d.style.display = 'none'; return; }
  d.style.display = 'block'; d.style.left = ((v3.x + 1) / 2 * innerWidth) + 'px'; d.style.top = ((1 - v3.y) / 2 * innerHeight) + 'px';
}

// ---------- Ambiente ----------
function ponAmbiente(a) {
  if (!AMBIENTES[a]) a = 'dia';
  E.amb = a; amb.pon(a);
  ponNoche(amb.datos.noche); if (VEH.ponBruma) VEH.ponBruma(amb.datos.bruma);
  if (suelo && suelo.ponAmbiente) suelo.ponAmbiente(a === 'atardecer' ? 'noche' : a);
  marcaBotones();
}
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
  malla.renderOrder = 3; malla.frustumCulled = false; scene.add(malla);
  return (zonasDe[id] = { malla, tipo, cx, cy, n, col, fade, sec, clave: '' });
}
function pintaZonas(a, eo, tapan, clave) {
  let z = zonasDe[a.d.id]; if (!z || z.tipo !== a.d.tipo) z = creaZonas(a.d.id, a.d.tipo);
  z.malla.position.set(eo.x, 0.06, -eo.y); z.malla.rotation.y = eo.h;
  if (z.clave === clave) return;      // nada ha cambiado desde la última vez: no se recalcula
  z.clave = clave;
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
    if (o === a) { if (eo.rem) tapan.push({ x: eo.rem[0], y: eo.rem[1], h: eo.rem[2], L: o.T.rem.L, W: o.T.rem.W, de: 'su propio remolque' }); continue; }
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
const hex = c => '#' + c.toString(16).padStart(6, '0');
function vacia(g) { while (g.children.length) { const o = g.children.pop(); o.traverse(x => { if (x.geometry) x.geometry.dispose(); if (x.material) x.material.dispose(); }); } }
const matSuelo = (color, op, orden) => { const m = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: op, depthWrite: false, fog: false, toneMapped: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4 - orden, polygonOffsetUnits: -4 - orden }); return m; };
// Cinta a lo largo de una lista de puntos [x, y(sim), rumbo]: ancho w, desplazada "lado" metros a la izquierda. Los triángulos van en orden, para poder enseñar solo el principio.
function geoCinta(pts, w, lado = 0, alto = 0.09) {
  const n = pts.length, p = new Float32Array(n * 6), ix = [];
  for (let i = 0; i < n; i++) {
    const [x, y, h] = pts[i], nx = -Math.sin(h), ny = Math.cos(h);
    p[i * 6] = x + nx * (lado + w / 2); p[i * 6 + 1] = alto; p[i * 6 + 2] = -(y + ny * (lado + w / 2));
    p[i * 6 + 3] = x + nx * (lado - w / 2); p[i * 6 + 4] = alto; p[i * 6 + 5] = -(y + ny * (lado - w / 2));
    if (i) { const a = (i - 1) * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setIndex(ix); return g;
}
// El recorrido de un vehículo: una cinta de su color con borde oscuro y puntas de flecha blancas cada pocos metros. No se pierde de vista y no tapa.
function creaRuta(a) {
  const ru = a.ru, pts = []; for (let i = 0; i < ru.nS; i += 2) pts.push([ru.X[i], ru.Y[i], ru.H[i]]);
  const g = new THREE.Group(); g.userData.id = a.d.id;
  const borde = new THREE.Mesh(geoCinta(pts, 0.62, 0, 0.085), matSuelo(0x0b0d10, 0.55, 0)); borde.renderOrder = 4;
  const cinta = new THREE.Mesh(geoCinta(pts, 0.36, 0, 0.09), matSuelo(a.d.color, 0.95, 1)); cinta.renderOrder = 5;
  // puntas de flecha: un triángulo cada 7 m, mirando hacia donde va
  const fl = [], cada = Math.max(2, Math.round(7 / ru.ds));
  for (let i = cada; i < ru.nS - 2; i += cada) {
    const x = ru.X[i], y = ru.Y[i], h = ru.H[i], c = Math.cos(h), s = Math.sin(h);
    fl.push(x + c * 0.75, 0.1, -(y + s * 0.75), x - c * 0.45 - s * 0.6, 0.1, -(y - s * 0.45 + c * 0.6), x - c * 0.45 + s * 0.6, 0.1, -(y - s * 0.45 - c * 0.6));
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
    if (!a.V || !a.S) continue;
    let k0 = -1;
    for (let k = 0; k < sim.nT; k++) {
      const dec = k < sim.nT - 1 ? (a.V[k] - a.V[k + 1]) / DT : 0, fuerte = dec > 4.4 && dec < 15 && a.V[k] > 0.8;      // frena a fondo (el parón del golpe no cuenta)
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
      cuelga(f.rot, q[0], 0.5, -q[1]);
    } else f.rot.style.display = 'none';
    if (t >= f.t0 && t <= f.t1 + 1) for (let j = 0; j < 12; j++) {
      const tb = Math.floor(t / 0.08) * 0.08 - j * 0.08; if (tb < f.t0 || tb > f.t1) continue;
      const edad = t - tb, eb = estado(E.sim, f.a, tb), c = Math.cos(eb.h), s = Math.sin(eb.h);
      for (const lado of [-1, 1]) {
        const sp = humo(nH++), x = eb.x - c * eje - s * lado * f.a.T.W * 0.4, y = eb.y - s * eje + c * lado * f.a.T.W * 0.4, tam = 0.6 + edad * 2.6;
        sp.visible = true; sp.position.set(x, 0.3 + edad * 0.9, -y); sp.scale.set(tam, tam, 1); sp.material.opacity = 0.34 * (1 - edad) ** 1.5 * (1 - 0.5 * amb.datos.noche);
      }
    }
  }
  for (let i = nH; i < humos.length; i++) humos[i].visible = false;
}
// Regla (cinta métrica) entre dos puntos del suelo, en metros de three (x, z)
function geoRegla(ax, az, bx, bz) {
  const h = Math.atan2(-(bz - az), bx - ax), pts = [[ax, -az, h], [bx, -bz, h]], g = new THREE.Group();
  const linea = new THREE.Mesh(geoCinta(pts, 0.16, 0, 0.11), matSuelo(0xffd21f, 1, 3));
  const nx = -Math.sin(h), ny = Math.cos(h);      // de través a la regla
  const tope = (x, z) => new THREE.Mesh(geoCinta([[x - nx * 0.55, -z - ny * 0.55, h + Math.PI / 2], [x + nx * 0.55, -z + ny * 0.55, h + Math.PI / 2]], 0.16, 0, 0.11), matSuelo(0xffd21f, 1, 3));
  for (const m of [linea, tope(ax, az), tope(bx, bz)]) { m.renderOrder = 6; m.frustumCulled = false; m.raycast = () => {}; g.add(m); }
  return g;
}
function ponRegla(ax, az, bx, bz) {
  const m = Math.hypot(bx - ax, bz - az); if (![ax, az, bx, bz].every(isFinite) || m < 0.05 || m > 2000) return;
  if (E.reglas.length >= 8) quitaRegla(0);
  const g = geoRegla(ax, az, bx, bz); grupoReglas.add(g);
  E.reglas.push({ a: [ax, az], b: [bx, bz], m, g, rot: rotulo('medida regla', coma(m, m < 10 ? 2 : 1) + ' m') }); marcaBotones();
}
function quitaRegla(i) {
  const l = i < 0 ? E.reglas.splice(0) : E.reglas.splice(i, 1);
  for (const r of l) { grupoReglas.remove(r.g); r.g.traverse(x => { if (x.geometry) x.geometry.dispose(); if (x.material) x.material.dispose(); }); r.rot.remove(); }
  marcaBotones();
}
let previa = null; const rotPrevia = rotulo('medida regla');
function pintaPrevia(b) {
  if (previa) { grupoReglas.remove(previa); previa.traverse(x => { if (x.geometry) x.geometry.dispose(); if (x.material) x.material.dispose(); }); previa = null; }
  const m = E.midiendo; rotPrevia.style.display = 'none'; if (!m || !m.a || !b) return;
  previa = geoRegla(m.a[0], m.a[1], b[0], b[1]); grupoReglas.add(previa); m.b = b; rotPrevia.textContent = coma(Math.hypot(b[0] - m.a[0], b[1] - m.a[1]), 2) + ' m';
}
function mide(si) { E.midiendo = si ? { a: null, b: null } : null; pintaPrevia(null); renderer.domElement.style.cursor = si ? 'crosshair' : ''; marcaBotones(); }

// ---------- Capturas de momentos: copias translúcidas de los vehículos tal como estaban, para ver varios instantes a la vez ----------
function copia(obj, mat) {
  const c = obj.clone(true), fuera = [];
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
    const r = rotulo('nombre foto', nombreDe(a) + ' · ' + coma(t, 1) + ' s'); r.style.borderColor = hex(a.d.color); rots.push({ r, x: e.x, y: a.T.alto ? 3.6 : 1.9, z: -e.y });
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
const grupoDe = e => e.grupo || 'glorietas';
const nDe = e => ESCENAS.filter(x => grupoDe(x) === grupoDe(e)).indexOf(e) + 1;      // número de orden dentro de su grupo
const cortoDe = e => e.corto || e.titulo;
const ordenVar = e => e.variantes.map((v, i) => i).sort((a, b) => (e.variantes[b].ok ? 1 : 0) - (e.variantes[a].ok ? 1 : 0) || a - b);   // la bien hecha, siempre primero (a la izquierda)
function montaEscena(id, iVar = 0, conserva = false) {
  const esc = ESCENAS.find(e => e.id === id) || ESCENAS[0];
  const cambiaSuelo = !E.esc || claveSuelo(E.esc) !== claveSuelo(esc);
  if (E.esc) { E.marcDe[E.esc.id] = E.marc; try { localStorage.setItem('autoescuela-marcas', JSON.stringify(E.marcDe)); } catch (e) { /* sin sitio: no pasa nada */ } }
  const otra = !E.esc || E.esc.id !== esc.id;
  E.esc = esc; E.iVar = Math.min(iVar, esc.variantes.length - 1);
  if (otra) { E.marc = (E.marcDe[esc.id] || []).filter(isFinite); E.tramo = null; quitaRegla(-1); }
  if (!conserva) {
    E.desf = {}; E.t = 0; E.play = false; E.tramo = null; quitaFoto(-1);
    for (const i in E.de) { const d = E.de[i]; for (const k of SENALES) d[k] = false; d.alias = ''; if (otra) d.zonas = false; }
    if (otra) E.zonasAMano = false;
  }
  if (cambiaSuelo) {
    if (suelo) { scene.remove(suelo.grupo); suelo.libera && suelo.libera(); }
    const gS = geomDe(esc), s = suelo = (gS.tipo === 'tramo' ? creaSueloTramo : creaSuelo)(gS, renderer, { calidad: E.nivel >= 2 ? 'alta' : 'media' }); scene.add(s.grupo);
    if (gS.tipo !== 'tramo') amb.centra(0, 0);
    amb.ponFarolas(s.grupo.userData.farolas || []);   // luz y cono de las farolas (solo de noche, al atardecer y con niebla)
    if (s.listo) s.listo.then(() => { if (suelo === s) { amb.ponFarolas(s.grupo.userData.farolas || []); amb.sombras(90); } });
    ponAmbiente(E.amb);
  }
  // Una escena puede pedir su ambiente (de noche…): se pone al entrar y al salir vuelve el que había.
  if (otra) { if (esc.ambiente && AMBIENTES[esc.ambiente]) { if (E.ambAntes == null) E.ambAntes = E.amb; ponAmbiente(esc.ambiente); } else if (E.ambAntes != null) { const a = E.ambAntes; E.ambAntes = null; ponAmbiente(a); } }
  calcula();
  // En una carretera los coches recorren cientos de metros: se abre siguiendo al protagonista por detrás (y al volver a un cruce o una glorieta, vista libre).
  if (otra && !conserva && !enCabina()) { const tr = E.sim.g.tipo === 'tramo'; if (tr && E.modo !== 'seguir') { E.modo = 'seguir'; E.lado = 'T'; E.autoSeguir = true; } else if (!tr && E.autoSeguir) { E.autoSeguir = false; if (E.modo === 'seguir') { E.sel = esc.yo || E.sel; ponModo('libre', true, true); } } }
  const l = ids();
  if (!l.includes(E.sel)) E.sel = esc.yo || l[0];
  if (!conserva) { E.sel = esc.yo || l[0]; if (E.modo === 'seguir' || enCabina()) ponModo(E.modo, true); }
  if (!E.zonasAMano && !alguno('zonas') && PAR.get('zonas') !== '0') D(E.sel).zonas = true;      // de entrada, las zonas del protagonista
  if (E.para !== 'todos' && !l.includes(E.para)) E.para = 'todos';
  montaUI();
}
function calcula() {
  const v = E.esc.variantes[E.iVar];
  E.sim = simula(E.esc, v, E.desf); E.simN++;
  if (v.finCon) { const f = E.sim.eventos.find(e => e.id === v.finCon && e.tipo === 'fuera'); if (f) E.sim.dur = Math.min(E.sim.dur, f.t + 3.5); } // la escena acaba cuando sale el protagonista
  E.t = Math.min(E.t, E.sim.dur); E.marc = E.marc.filter(m => m <= E.sim.dur); E.tramo = null;
  // vehículos
  const usados = new Set(), cuenta = {}, iEsc = ESCENAS.indexOf(E.esc);
  for (const a of E.sim.actores) {
    // cada actor lleva siempre el mismo modelo en la misma escena (se reparten por orden, empezando en uno distinto según la escena)
    const lista = (VEH.MODELOS && VEH.MODELOS[a.d.tipo]) || [], k = cuenta[a.d.tipo] = (cuenta[a.d.tipo] ?? -1) + 1;
    const modelo = a.d.modelo || (lista.length ? lista[(k + iEsc) % lista.length].clave : undefined);
    const id = a.d.id, clave = a.d.tipo + ':' + a.d.color + ':' + modelo; usados.add(id);
    if (veh[id] && veh[id].clave !== clave) quitaVeh(id);
    if (!veh[id]) {
      const o = creaVehiculo(a.d.tipo, a.d.color, { modelo, maqueta: PAR.has('maqueta') });
      o.grupo.traverse(x => { x.userData.actor = id; }); scene.add(o.grupo);
      if (o.remolque) { o.remolque.traverse(x => { x.userData.actor = id; }); scene.add(o.remolque); }
      if (o.listo) o.listo.then(() => { o.grupo.traverse(x => { x.userData.actor = id; }); if (o.remolque) o.remolque.traverse(x => { x.userData.actor = id; }); if (veh[id]) { veh[id].dentro = null; veh[id].cargado = true; if (veh[id].abo) { liberaAbolladura(veh[id].abo.lista); veh[id].abo = null; } } amb.sombras(60); }).catch(e => console.warn('modelo', e));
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
  creaFrenos();
  // rótulos de la escena
  const tx = v.textos || {}, R = [{ t: 0, txt: tx.inicio || '' }]; let hayChoque = false;
  for (const e of E.sim.eventos) {
    const k = e.id + ':' + e.tipo;
    if (tx[k]) R.push({ t: e.t, txt: tx[k] });
    if (e.tipo === 'choque' && !hayChoque) { hayChoque = true; R.push({ t: e.t, txt: tx.choque || 'Golpe.', mal: true }); }
  }
  if (tx.fin) R.push({ t: Math.max(E.sim.dur - 3, (R[R.length - 1].t || 0) + 1.5), txt: tx.fin, mal: hayChoque });
  E.rotulos = R; E.choque = E.sim.eventos.find(e => e.tipo === 'choque') || null;
  E.golpe = analizaChoque(E.sim, E.choque, E.opGolpe);      // las cuentas del golpe (choque.js): para la ficha y para abollar
}
// El golpe en los vehículos: quien va a pie o en dos ruedas cae al suelo; los demás se abollan por donde les han dado (deforma.js).
// Antes del instante del golpe (o al rebobinar) todo vuelve a estar entero.
function ponGolpe(o, id, t) {
  const G = E.golpe, r = G && (G.a.id === id ? G.a : G.b.id === id ? G.b : null), tras = !!r && t >= G.t, gr = o.v.grupo;
  if (r && (r.persona || r.animal)) { const k = tras ? Math.min(1, (t - G.t) / 0.45) : 0; gr.rotation.order = 'YXZ'; gr.rotation.x = (r.ang > 0 ? 1 : -1) * 1.45 * k * k; if (k) gr.position.y += 0.1 * k; }
  else if (gr.rotation.x) gr.rotation.x = 0;
  const toca = !!r && r.hondo >= 0.03 && E.verGolpe !== false;
  if (o.abo && (!toca || o.abo.simN !== E.simN)) { liberaAbolladura(o.abo.lista); o.abo = null; amb.sombras(4); }
  if (!toca) return;
  if (!o.abo && tras && o.cargado !== false) {
    const lista = abolla(gr, new THREE.Vector3(r.px, 0.55, r.pz), new THREE.Vector3(r.dirx, 0, r.dirz), r.hondo, 0.75 + r.hondo * 1.5);
    o.abo = { simN: E.simN, lista, puesto: false };
  }
  if (o.abo && o.abo.puesto !== tras) { ponAbolladura(o.abo.lista, tras); o.abo.puesto = tras; amb.sombras(4); }
}
const kmh0 = x => coma(x, 0), veces = g => (g >= 100 ? 'más de 100' : g >= 10 ? coma(Math.round(g), 0) : coma(g, 1));
function montaGolpe() {
  const G = E.golpe, b = $('#bGolpe'), F = $('#fichaGolpe'); b.hidden = !G; if (!G) { F.hidden = true; return; }
  if (F.hidden) return;
  const nom = id => { const a = E.sim.actores.find(x => x.d.id === id); return `<i class="punto" style="background:${hex(a.d.color)}"></i> <b>${nombreDe(a)}</b> · ${a.T.nombre.toLowerCase()}`; };
  const LADO = { delante: 'por delante', detras: 'por detrás', izquierda: 'por su izquierda', derecha: 'por su derecha' }, cint = E.opGolpe.cinturon !== false;
  const uno = (r, o) => {
    if (r.persona || r.animal) return `<div class="quien">${nom(r.id)}<p>${r.animal ? 'Recibe el golpe' : 'Le da'} ${o.persona ? 'el otro' : 'un vehículo'} que va a <b>${kmh0(G.debil === r ? G.vAtropello : o.v)} km/h</b>. No lleva carrocería que le proteja: todo el golpe es para su cuerpo.</p></div>`;
    const cuerpo = r.dv < 4 ? 'Dentro apenas se nota.' : cint
      ? `Con el cinturón puesto, el cuerpo se frena a la vez que el coche: durante un instante pesa unas <b>${veces(r.gCon)} veces</b> más.`
      : `Sin cinturón, el cuerpo sigue a ${kmh0(r.dv)} km/h hasta dar contra el volante, el salpicadero o el cristal: ahí pesa unas <b>${veces(r.gSin)} veces</b> más, y en un solo punto.`;
    return `<div class="quien">${nom(r.id)}<p>Iba a <b>${kmh0(r.v)} km/h</b>${r.atras ? ' marcha atrás' : ''} y el golpe le llega ${LADO[r.lado]}. Cambia de velocidad de golpe en <b>${kmh0(r.dv)} km/h</b>${r.dv >= 8 ? `: para quien va dentro, como caer desde <b>${coma(r.caida, 1)} m</b> de altura` : ''}. ${cuerpo}</p></div>`;
  };
  const carga = G.carga && !G.a.persona ? `<p class="carga">Un bulto suelto de ${G.carga.kg} kg sigue hacia delante a ${kmh0(G.carga.v)} km/h: llega a quien tenga delante como si le cayera desde ${coma(G.carga.caida, 1)} m.</p>` : '';
  F.innerHTML = `<div class="cab"><b>${G.nombre}</b><span>Se dan a ${kmh0(G.vRel)} km/h · ${kmh0(G.kJ)} kJ que se van en deformar</span><button id="gCierra" title="Cerrar">×</button></div>`
    + uno(G.a, G.b) + uno(G.b, G.a)
    + (G.debil ? '' : `<div class="fila ops"><button data-c="1" class="${cint ? 'on' : ''}">Con cinturón</button><button data-c="0" class="${cint ? '' : 'on'}">Sin cinturón</button><span>Bulto suelto:</span>${[0, 10, 25].map(k => `<button data-k="${k}" class="${(+E.opGolpe.carga || 0) === k ? 'on' : ''}">${k ? k + ' kg' : 'no'}</button>`).join('')}<span>Niño:</span>${[['', 'no'], ['si', 'con sillita'], ['sin', 'sin sillita']].map(([k, t]) => `<button data-s="${k}" class="${(E.opGolpe.sillita === true ? 'si' : E.opGolpe.sillita || '') === k ? 'on' : ''}">${t}</button>`).join('')}<span>Sobrecarga:</span>${[0, 300].map(k => `<button data-m="${k}" class="${(+E.opGolpe.sobrecarga || 0) === k ? 'on' : ''}">${k ? k + ' kg' : 'no'}</button>`).join('')}</div>`)
    + carga
    + (G.nino ? `<p class="carga">${G.nino.txt}${!G.nino.sillita && G.nino.v >= 8 ? ` Para sujetar en brazos a un niño de ${G.nino.kg} kg habría que aguantar unos ${kmh0(G.nino.kgEnBrazos)} kg.` : ''} <small>${G.nino.aviso}</small></p>` : '')
    + (G.sobrecarga && !G.debil ? `<p class="carga">Con ${G.sobrecarga.kg} kg de más, frenar a fondo desde ${kmh0(G.sobrecarga.vMarcha)} km/h pasa de ${coma(G.sobrecarga.frenadaNormal, 1)} a ${coma(G.sobrecarga.frenada, 1)} m. <small>${G.sobrecarga.aviso}</small></p>` : '')
    + `<div class="fila ops"><button id="gAbolla" class="${E.verGolpe !== false ? 'on' : ''}">Abolladura</button><button id="gIr">Ir al golpe</button></div>`
    + G.notas.map(n => `<p class="dato">${n.txt} <small>${n.de}</small></p>`).join('')
    + `<p class="aviso">${G.aviso}</p>`;
  $('#gCierra').onclick = () => { F.hidden = true; };
  F.querySelectorAll('[data-c]').forEach(x => x.onclick = () => { E.opGolpe.cinturon = x.dataset.c === '1'; E.golpe = analizaChoque(E.sim, E.choque, E.opGolpe); montaGolpe(); });
  F.querySelectorAll('[data-k]').forEach(x => x.onclick = () => { E.opGolpe.carga = +x.dataset.k; E.golpe = analizaChoque(E.sim, E.choque, E.opGolpe); montaGolpe(); });
  F.querySelectorAll('[data-s]').forEach(x => x.onclick = () => { E.opGolpe.sillita = x.dataset.s === 'si' ? true : x.dataset.s || undefined; E.golpe = analizaChoque(E.sim, E.choque, E.opGolpe); montaGolpe(); });
  F.querySelectorAll('[data-m]').forEach(x => x.onclick = () => { E.opGolpe.sobrecarga = +x.dataset.m; E.golpe = analizaChoque(E.sim, E.choque, E.opGolpe); montaGolpe(); });
  $('#gAbolla').onclick = () => { E.verGolpe = E.verGolpe === false; montaGolpe(); };
  $('#gIr').onclick = () => { E.play = false; E.t = Math.min(E.sim.dur, G.t + 0.6); };
}
function abreGolpe(si) { const F = $('#fichaGolpe'); F.hidden = si == null ? !F.hidden : !si; if (!F.hidden) { F.style.top = Math.round($('#arriba').getBoundingClientRect().bottom + 8) + 'px'; $('#vEscenas').hidden = true; montaGolpe(); } }
function quitaVeh(id) {
  const o = veh[id]; if (o.abo) { liberaAbolladura(o.abo.lista); o.abo = null; } scene.remove(o.v.grupo); if (o.v.remolque) scene.remove(o.v.remolque);
  scene.remove(o.halo); if (o.haloRem) scene.remove(o.haloRem); o.nombre.remove(); delete veh[id];
}

// ---------- Cámaras ----------
const vT = new THREE.Vector3(), vA = new THREE.Vector3();
const enCabina = () => E.modo === 'dentro' || E.modo === 'retro';
const actorSel = () => E.sim.actores.find(x => x.d.id === E.sel) || E.sim.actores[0];
let previo = null; // posición del vehículo seguido en el fotograma anterior
function posActor(id, alto = 1) { const a = E.sim.actores.find(x => x.d.id === id) || E.sim.actores[0], e = estado(E.sim, a, E.t); return { a, e, v: new THREE.Vector3(e.x, alto, -e.y) }; }
let vuelo = null;   // paso suave de la cámara de un sitio a otro
function vuela(p, q, salto) {
  if (salto) { cam.position.copy(p); ctl.target.copy(q); vuelo = null; return; }
  vuelo = { t0: performance.now(), dur: 0.85, p0: cam.position.clone(), q0: ctl.target.clone(), p1: p.clone(), q1: q.clone() };
}
// Seguir desde un lado: la cámara va atada al vehículo. Se guarda dónde está respecto a él (x hacia delante, y arriba, z a su derecha),
// en giro, altura y distancia (relS: ahora; relO: adonde va) y adónde mira respecto a su centro (relT → relTO).
const relS = new THREE.Spherical(), relO = new THREE.Spherical(), relT = new THREE.Vector3(), relTO = new THREE.Vector3();
function ladoLocal(l, a) {
  const L = a.T.L + (a.T.rem ? a.T.rem.L * 0.6 : 0), d = 8 + L * 1.1, h = 2.4 + L * 0.3;
  return l === 'F' ? vA.set(d, h, 0) : l === 'D' ? vA.set(0, h, d) : l === 'I' ? vA.set(0, h, -d) : l === 'A' ? vA.set(-0.4, 16 + L * 1.6, 0) : vA.set(-d, h, 0);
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
  relT.set(ctl.target.x - e.x, ctl.target.y - 0.8, ctl.target.z + e.y).applyAxisAngle(UP, -e.h);
  if (l === 'fijo') { if (!(mismo && E.lado === 'fijo')) { relO.copy(relS); relTO.copy(relT); } }      // se queda como está mirando ahora
  else { relO.setFromVector3(ladoLocal(l, a)); relTO.set(0, 0, 0); }
  if (salto && l !== 'fijo') { relS.copy(relO); relT.copy(relTO); }
  E.lado = l; previo = null; marcaBotones();
}
function sueltaLado() { if (E.modo === 'seguir' && E.lado) { E.lado = ''; previo = null; marcaBotones(); } }   // se ha movido la vista a mano: sigue con él, pero ya sin lado
function ponModo(m, forzar, salto) {
  if (!['libre', 'planta', 'seguir', 'dentro', 'retro'].includes(m)) return;
  if (m === E.modo && !forzar) return;
  if (m === 'seguir') { ponLado(['F', 'T', 'D', 'I', 'A'].includes(E.lado) ? E.lado : 'T', salto); return; }
  if (enCabina() && m !== 'dentro' && m !== 'retro') { cam.getWorldDirection(vA); ctl.target.copy(cam.position).addScaledVector(vA, 10); }   // al salir del coche, la cámara parte de donde estaba
  const eraCabina = enCabina();
  E.modo = m; E.lado = ''; previo = null; vuelo = null;
  const cab = enCabina();
  ctl.enabled = !cab; ctl.enableRotate = m !== 'planta';
  cam.fov = cab ? E.fovDentro : 50; cam.near = cab ? 0.06 : 0.3; cam.updateProjectionMatrix();
  const R = E.sim ? E.sim.g.Rout : 20, O = new THREE.Vector3();
  const tramo = E.sim && E.sim.g.tipo === 'tramo';
  if (tramo) { const e = estado(E.sim, actorSel(), E.t); O.set(e.x, 0, -e.y);      // carretera: la vista parte de donde está el vehículo elegido
    if (m === 'libre') { const c = Math.cos(e.h), s = Math.sin(e.h); vuela(new THREE.Vector3(e.x - 38 * c + 18 * s, 17, -(e.y - 38 * s - 18 * c)), new THREE.Vector3(e.x + 30 * c, 0, -(e.y + 30 * s)), salto); }
    if (m === 'planta') vuela(new THREE.Vector3(O.x, Math.min(ctl.maxDistance, Math.max(R * 2.4 + 34, (E.sim.g.vista || 180) / (Math.tan(25 * Math.PI / 180) * Math.max(0.4, cam.aspect)))), O.z + 0.01), O, salto);
  } else {
  if (m === 'libre') vuela(new THREE.Vector3(R * 1.25 + 10, R * 1.0 + 16, R * 2.0 + 30), O, salto);
  if (m === 'planta') vuela(new THREE.Vector3(0, R * 2.4 + 34, 0.01), O, salto);
  }      // lo justo para que quepa la zona de la escena
  if (cab && !eraCabina) ponMirar('F');
  $('#mira').style.display = m === 'dentro' ? 'flex' : 'none';
  amb.sombras(10);
  marcaBotones();
}
const YAW = { F: 0, I: 80, D: -80, T: 150 };
function ponMirar(l) { if (!(l in YAW)) return; if (!enCabina()) ponModo('dentro', true); E.mirar = l; E.yaw = YAW[l]; E.pitch = -4; marcaBotones(); }
function ponEspejo(n) { if (!['izq', 'int', 'der'].includes(n)) return; E.espejo = n; if (E.modo !== 'retro') ponModo('retro', true); else marcaBotones(); }
function elige(id) {
  if (id === E.sel || !ids().includes(id)) return;
  const antes = E.sel; E.sel = id; previo = null;
  if (!E.zonasAMano && ids().every(i => !!D(i).zonas === (i === antes))) { D(antes).zonas = false; D(id).zonas = true; }   // las zonas van con el elegido mientras no se hayan repartido a mano
  if (E.modo === 'seguir' && E.lado) ponLado(E.lado, false, true);
  montaChips(); ultVe = ''; marcaBotones();
}

// ---------- Tiempo: pasos, marcadores y repetición ----------
function ir(t) { E.play = false; E.tramo = null; E.t = lim(+t || 0, 0, E.sim.dur); }
function paso(d, fot) { ir(fot ? Math.round(E.t / FOT + d) * FOT : E.t + d * 0.5); }
function marca() {
  const i = E.marc.findIndex(m => Math.abs(m - E.t) < 0.12);
  if (i >= 0) E.marc.splice(i, 1); else { E.marc.push(+E.t.toFixed(3)); E.marc.sort((a, b) => a - b); }
  E.tramo = null; montaResultado(); marcaBotones();
}
function marcaIr(d) { const x = d > 0 ? E.marc.find(m => m > E.t + 0.02) : [...E.marc].reverse().find(m => m < E.t - 0.02); if (x != null) ir(x); }
function marcasFuera() { E.marc = []; E.tramo = null; montaResultado(); marcaBotones(); }
const tramoDe = t => { let a = 0, b = E.sim.dur; for (const m of E.marc) { if (m <= t + 1e-6) a = m; else { b = m; break; } } return [a, b]; };   // el trozo entre los dos marcadores que rodean a t
function ponBucle(b) { if (!['no', 'todo', 'marc'].includes(b)) return; E.bucle = b; E.tramo = null; montaResultado(); marcaBotones(); }

// ---------- Pintar un fotograma ----------
function pinta() {
  if (suelo && suelo.ponTiempo) suelo.ponTiempo(E.t);      // las luces de los semáforos, como están en este instante
  const sim = E.sim, t = E.t, W = innerWidth, H = innerHeight;
  const estados = {}; for (const a of sim.actores) estados[a.d.id] = estado(sim, a, t);
  const aSel = actorSel(), eSel = estados[aSel.d.id], cab = enCabina(), zSel = D(aSel.d.id).zonas;
  const dest = (performance.now() / 1000 * 1.5) % 1 < 0.5;

  for (const a of sim.actores) {
    const e = estados[a.d.id], o = veh[a.d.id], es = a === aSel, p = D(a.d.id), gen = lucesDe(a.d.id);
    o.v.grupo.position.set(e.x, sim.g.altura ? sim.g.altura(e.x, e.y) : 0, -e.y); o.v.grupo.rotation.y = e.h;
    ponGolpe(o, a.d.id, t);
    const dentro = cab && es;   // desde dentro se enseña la cabina; desde fuera, el modelo real
    if (o.v.ponInterior && o.dentro !== dentro) { o.dentro = dentro; o.v.ponInterior(dentro); amb.sombras(4); }
    if (o.v.ponRuedas) { const k = wrap(pos(a.ru, e.s + 1.5)[2] - pos(a.ru, e.s - 1.5)[2]) / 3; o.v.ponRuedas(e.s, Math.atan((a.T.rem ? 3.8 : a.T.L * 0.62) * k), e.v); }
    if (o.v.remolque && e.rem) { o.v.remolque.position.set(e.rem[0], 0, -e.rem[1]); o.v.remolque.rotation.y = e.rem[2]; }
    const izq = e.inter === 'izq' || e.inter === 'emerg' || p.intIzq || p.emerg, der = e.inter === 'der' || e.inter === 'emerg' || p.intDer || p.emerg;
    o.v.ponLuces({ emergenciaAzul: a.d.urgencia !== false, rotativo: a.d.rotativo !== false, pos: !!gen.pos, cruce: !!gen.cruce, carretera: !!gen.carretera, nieblaDel: !!gen.nieblaDel, nieblaTras: !!gen.nieblaTras,
      freno: e.freno || !!p.freno, atras: e.atras || !!p.atras, intIzq: !!izq && dest, intDer: !!der && dest });
    // color bajo el vehículo según lo vea o no el conductor elegido
    let z = null; if (!es && zSel) z = comoVe(aSel, eSel, a, e, estados);
    o.halo.visible = !!z; if (z) { o.halo.userData.m.material.opacity = 0.5 - 0.25 * amb.datos.noche; if (o.haloRem) o.haloRem.userData.m.material.opacity = 0.5 - 0.25 * amb.datos.noche; o.halo.position.set(e.x, 0.07, -e.y); o.halo.rotation.y = e.h; o.halo.userData.m.material.color.setHex(COLHALO[z.z]); }
    if (o.haloRem) { o.haloRem.visible = !!z && !!e.rem; if (z && e.rem) { o.haloRem.position.set(e.rem[0], 0.07, -e.rem[1]); o.haloRem.rotation.y = e.rem[2]; o.haloRem.userData.m.material.color.setHex(COLHALO[z.z]); } }
    o.ve = z;
  }

  // zonas de visión de cada vehículo que las tenga encendidas
  for (const a of sim.actores) {
    const d = D(a.d.id), z = zonasDe[a.d.id];
    if (!d.zonas) { if (z) z.malla.visible = false; continue; }
    const tapan = [];
    for (const o of sim.actores) {
      const eo = estados[o.d.id];
      if (o === a) { if (eo.rem) tapan.push({ x: eo.rem[0], y: eo.rem[1], h: eo.rem[2], L: o.T.rem.L, W: o.T.rem.W, de: 'su remolque' }); }
      else if (o.T.alto) for (const R of rects(o.d.tipo, eo)) tapan.push({ ...R, de: nombreDe(o) });
    }
    pintaZonas(a, estados[a.d.id], tapan, E.simN + '|' + t + '|' + (d.zDel ? 1 : 0) + (d.zLat ? 1 : 0) + (d.zTras ? 1 : 0));
    const m = zonasDe[a.d.id].malla; m.visible = true; m.material.opacity = 1 - 0.5 * amb.datos.noche;   // de noche las zonas se apagan para no deslumbrar
  }
  for (const g of grupoRutas.children) g.visible = !!D(g.userData.id).ruta;
  pintaFrenos(estados, t);

  // cámara
  const pv = { x: eSel.x, z: -eSel.y, h: eSel.h };
  if (E.modo === 'seguir') {
    if (E.lado) {      // atada al vehículo: va con él y gira con él
      const k = 1 - Math.exp(-(pinta.dt || 0.016) * 7);
      relS.radius += (relO.radius - relS.radius) * k; relS.phi += (relO.phi - relS.phi) * k; relS.theta += wrap(relO.theta - relS.theta) * k; relT.lerp(relTO, k);
      vT.copy(relT).applyAxisAngle(UP, pv.h); ctl.target.set(pv.x + vT.x, 0.8 + vT.y, pv.z + vT.z);
      cam.position.copy(ctl.target).add(vA.setFromSpherical(relS).applyAxisAngle(UP, pv.h));
    } else if (previo) {      // sin lado: va con él, pero no gira
      vT.set(pv.x - previo.x, 0, pv.z - previo.z); cam.position.add(vT); ctl.target.add(vT);
      if (vuelo) { vuelo.p0.add(vT); vuelo.q0.add(vT); vuelo.p1.add(vT); vuelo.q1.add(vT); }
    }
    previo = pv;
  }
  if (cab) {
    const o = veh[aSel.d.id], V = VISION[aSel.d.tipo];
    const ojo = o.v.ojo ? v3.copy(o.v.ojo) : v3.set(V.ojo[0], V.alto, -V.ojo[1]);
    o.v.grupo.updateMatrixWorld(); cam.position.copy(o.v.grupo.localToWorld(ojo));
    const kf = 1 - Math.exp(-(pinta.dt || 0.016) * 18); E.yawV = (E.yawV ?? E.yaw) + (E.yaw - (E.yawV ?? E.yaw)) * kf; E.pitchV = (E.pitchV ?? E.pitch) + (E.pitch - (E.pitchV ?? E.pitch)) * kf;   // la cabeza gira suave
    const ya = eSel.h + E.yawV * RAD, pi = E.pitchV * RAD;
    cam.up.set(0, 1, 0); cam.lookAt(cam.position.x + Math.cos(ya) * Math.cos(pi), cam.position.y + Math.sin(pi), cam.position.z - Math.sin(ya) * Math.cos(pi));
  } else {
    if (vuelo) { const k = Math.min(1, (performance.now() - vuelo.t0) / 1000 / vuelo.dur), q = k * k * (3 - 2 * k); cam.position.lerpVectors(vuelo.p0, vuelo.p1, q); ctl.target.lerpVectors(vuelo.q0, vuelo.q1, q); if (k >= 1) vuelo = null; }
    ctl.update();
    if (E.modo === 'seguir' && E.lado) {      // ¿se ha movido la vista a mano? La rueda solo acerca (se conserva el lado); girar la suelta
      vA.copy(cam.position).sub(ctl.target).applyAxisAngle(UP, -pv.h); const r = vA.length(), fi = Math.acos(lim(vA.y / r, -1, 1)), th = Math.atan2(vA.x, vA.z);
      if (abajo && abajo.movido && Math.abs(wrap(th - relS.theta)) + Math.abs(fi - relS.phi) > 0.004) sueltaLado();
      else if (Math.abs(r - relS.radius) > 1e-3) { relO.radius = lim(relO.radius + r - relS.radius, ctl.minDistance, ctl.maxDistance); relS.radius = r; }
    }
  }

  // el panel tapa la derecha: se descentra la imagen para que lo importante quede en la parte libre
  const corr = (!$('#panel').classList.contains('cerrado') && W > 900) ? 168 : 0;
  if (corr !== pinta.corr) { pinta.corr = corr; if (corr) cam.setViewOffset(W, H, corr, 0, W, H); else cam.clearViewOffset(); }
  // dibujo principal
  if (sim.g.tipo === 'tramo') amb.centra(ctl.target.x, ctl.target.z);
  if (t !== pinta.tAnt) { pinta.tAnt = t; amb.sombras(2); }
  renderer.setViewport(0, 0, W, H); amb.pinta();

  // retrovisores
  const panelAbierto = !$('#panel').classList.contains('cerrado'), areaW = W - (panelAbierto && W > 900 ? 336 : 0);
  let nEsp = 0;
  if (cab) {
    const V = VISION[aSel.d.tipo], o = veh[aSel.d.id], lista = V.espejos, retro = E.modo === 'retro';
    if (retro && !lista.some(e => e.n === E.espejo)) { E.espejo = lista[0].n; marcaBotones(); }
    const caja = {}, y1 = Math.round($('#arriba').getBoundingClientRect().bottom) + 12;      // retrovisor → [x, y, ancho] en pantalla; debajo de la barra de arriba
    if (!retro) { const an = Math.max(150, Math.min(330, areaW * 0.21)); caja.izq = [14, y1, an]; caja.der = [areaW - an - 14, y1, an]; caja.int = [areaW / 2 - an / 2, y1, an]; }
    else {      // el elegido, en grande; los otros, pequeños: arriba si el grande es el del centro, y a su lado si es el derecho o el izquierdo
      const g = E.espejo, otros = lista.filter(e => e.n !== g), ch = Math.max(110, Math.min(240, areaW * 0.17)), yb = H - (H < 520 ? 100 : 170);
      if (g === 'int' || !otros.length) {
        const top = otros.length ? y1 + ch / 2 + 30 : y1, an = Math.max(160, Math.min(areaW - 28, (yb - top) * 2));
        caja[g] = [(areaW - an) / 2, top, an]; for (const e of otros) caja[e.n] = [e.n === 'izq' ? 14 : areaW - ch - 14, y1, ch];
      } else {
        const libre = areaW - ch - 42, an = Math.max(160, Math.min(libre, (yb - y1) * 2)), aDer = g === 'der';
        caja[g] = [aDer ? 14 + (libre - an) / 2 : ch + 28 + (libre - an) / 2, y1, an];
        otros.forEach((e, i) => { caja[e.n] = [aDer ? areaW - ch - 14 : 14, y1 + i * (ch / 2 + 30), ch]; });
      }
    }
    for (const e of lista) {
      const S = ESPEJOS[nEsp++], [x, y, an] = caja[e.n], al = an / 2, grande = retro && e.n === E.espejo, rt = grande ? rtGrande : S.rt;
      if (o.v.ponInterior) o.v.ponInterior(e.n === 'int');   // los de fuera ven el costado del modelo real; el interior, la cabina
      o.v.grupo.updateMatrixWorld();
      const dir = eSel.h + e.dir * RAD;
      camEsp.position.copy(o.v.grupo.localToWorld(v3.set(e.pos[0], e.alto, -e.pos[1])));
      camEsp.lookAt(camEsp.position.x + Math.cos(dir), camEsp.position.y - 0.045, camEsp.position.z - Math.sin(dir));
      camEsp.aspect = 2; camEsp.fov = 2 * Math.atan(Math.tan((e.semi + 2) * RAD) / 2) / RAD * 1.15; camEsp.near = e.n === 'int' ? 0.25 : 0.5; camEsp.updateProjectionMatrix();
      renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, camEsp);
      if (S.malla.material.map !== rt.texture) { S.malla.material.map = rt.texture; S.malla.material.needsUpdate = true; }
      S.n = e.n; S.malla.visible = true; S.malla.scale.set(an, al, 1); S.malla.position.set(x + an / 2, H - y - al / 2, 0);
      S.marco.style.cssText = `display:block;left:${x - 3}px;top:${y - 3}px;width:${an + 6}px;height:${al + 6}px`;
      S.marco.firstChild.textContent = NOMBRE_ESPEJO[e.n];
    }
    if (o.v.ponInterior) o.v.ponInterior(true);
    renderer.setRenderTarget(null); renderer.setViewport(0, 0, W, H);
    camHud.right = W; camHud.top = H; camHud.updateProjectionMatrix();
    renderer.clearDepth(); renderer.render(hud, camHud);
  }
  for (let i = nEsp; i < 3; i++) { ESPEJOS[i].malla.visible = false; ESPEJOS[i].marco.style.display = 'none'; ESPEJOS[i].n = ''; }

  // nombres, capturas, reglas y marca del golpe
  for (const a of sim.actores) {
    const e = estados[a.d.id], n = veh[a.d.id].nombre;
    if (!D(a.d.id).nombre || (cab && a === aSel)) { n.style.display = 'none'; continue; }
    cuelga(n, e.x, (a.T.alto ? 3.6 : 1.9), -e.y);
  }
  for (const f of E.fotos) for (const q of f.rots) cuelga(q.r, q.x, q.y, q.z);
  for (const r of E.reglas) cuelga(r.rot, (r.a[0] + r.b[0]) / 2, 0.4, (r.a[1] + r.b[1]) / 2);
  if (E.midiendo && E.midiendo.a && E.midiendo.b) cuelga(rotPrevia, (E.midiendo.a[0] + E.midiendo.b[0]) / 2, 0.4, (E.midiendo.a[1] + E.midiendo.b[1]) / 2);
  if (E.choque && t >= E.choque.t) {
    const ea = estados[E.choque.id], eb = estados[E.choque.con] || ea;
    let bx = eb.x, by = eb.y; if (eb.rem && Math.hypot(eb.rem[0] - ea.x, eb.rem[1] - ea.y) < Math.hypot(bx - ea.x, by - ea.y)) { bx = eb.rem[0]; by = eb.rem[1]; }
    v3.set((ea.x + bx) / 2, 2.2, -(ea.y + by) / 2).project(cam);
    golpe.style.display = v3.z < 1 ? 'block' : 'none'; golpe.style.left = ((v3.x + 1) / 2 * W) + 'px'; golpe.style.top = ((1 - v3.y) / 2 * H) + 'px';
  } else golpe.style.display = 'none';

  pintaUI(estados, aSel);
}

// ---------- Interfaz ----------
let ultRot = null, ultVe = '', ultReloj = '', ultTramo = '';
function pintaUI(estados, aSel) {
  const sim = E.sim, t = E.t;
  let r = E.rotulos[0]; for (const x of E.rotulos) if (x.t <= t + 1e-6) r = x;
  if (r !== ultRot) { ultRot = r; $('#rotulo').textContent = r.txt; $('#rotulo').className = r.mal ? 'mal' : ''; }
  const rel = coma(t, 2) + ' / ' + coma(sim.dur, 1) + ' s';
  if (rel !== ultReloj) { ultReloj = rel; $('#reloj').textContent = rel; if (document.activeElement !== $('#barra') || E.play) $('#barra').value = Math.round(t / sim.dur * 1000); }
  $('#bPlay').textContent = E.play ? '⏸' : '▶';
  if (E.bucle === 'marc') { const q = (E.tramo || tramoDe(t)).join(); if (q !== ultTramo) { ultTramo = q; montaResultado(); } }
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
  $('#lados').hidden = E.modo !== 'seguir'; $('#miras').hidden = E.modo !== 'dentro'; $('#espejos').hidden = E.modo !== 'retro';
  if (E.sim) { const l = VISION[actorSel().d.tipo].espejos.map(e => e.n); document.querySelectorAll('#espejos button').forEach(b => { b.hidden = !l.includes(b.dataset.n); }); }
  const bf = $('#bFijar'); bf.classList.toggle('on', E.modo === 'seguir' && E.lado === 'fijo'); bf.classList.toggle('respira', E.modo === 'seguir' && E.lado === ''); bf.disabled = enCabina() || E.modo === 'planta';
  en('#ambiente button', b => b.dataset.a === E.amb);
  en('#calidad button', b => b.dataset.q === String(E.calidad));
  en('#para button', b => b.dataset.id === E.para);
  en('#vehiculos [data-k]', b => vale(b.dataset.k));
  en('#chips button', b => b.dataset.id === E.sel);
  $('#bAlias').disabled = E.para === 'todos';
  $('#bBucle').textContent = '⟲ ' + TXT_BUCLE[E.bucle]; $('#bBucle').classList.toggle('on', E.bucle !== 'no');
  $('#bMarca').classList.toggle('on', !!E.sim && E.marc.some(m => Math.abs(m - E.t) < 0.12));
  $('#bRegla').classList.toggle('on', !!E.midiendo); $('#bReglaQ').hidden = !E.reglas.length;
}
function montaChips() {
  const fila = (a, extra) => `<button class="chip" data-id="${a.d.id}"><i class="punto" style="background:${hex(a.d.color)}"></i>${nombreDe(a)}${extra ? ' · ' + TIPOS[a.d.tipo].nombre.toLowerCase() : ''}</button>`;
  $('#chips').innerHTML = E.sim.actores.map(a => fila(a, true)).join('');
  document.querySelectorAll('#chips button').forEach(b => b.onclick = () => elige(b.dataset.id));
  $('#para').innerHTML = '<button data-id="todos">Todos</button>' + E.sim.actores.map(a => fila(a, false)).join('');
  document.querySelectorAll('#para button').forEach(b => b.onclick = () => { E.para = b.dataset.id; marcaBotones(); });
}
$('#bGolpe').onclick = () => abreGolpe();
function montaResultado() {
  const ch = !!E.choque, fr = E.sim.eventos.some(e => e.tipo === 'frenazo'), bl = E.sim.eventos.some(e => e.tipo === 'bloquea');
  const R = $('#resultado'); R.className = ch || bl ? 'mal' : 'ok';
  R.textContent = ch ? 'Acaba en golpe' : bl ? 'Cruce bloqueado' : fr ? 'Sin golpe, con frenazo' : 'Sin golpe';
  montaGolpe();
  const M = $('#marcas'); M.innerHTML = ''; const dur = E.sim.dur;
  if (E.bucle === 'marc') { const [a, b] = E.tramo || tramoDe(E.t), d = document.createElement('b'); d.style.left = (a / dur * 100) + '%'; d.style.width = ((b - a) / dur * 100) + '%'; M.appendChild(d); }
  for (const r of E.rotulos) if (r.t > 0) { const i = document.createElement('i'); i.style.left = (r.t / dur * 100) + '%'; if (r.mal && E.choque && Math.abs(r.t - E.choque.t) < 0.01) i.className = 'choque'; M.appendChild(i); }
  for (const m of E.marc) { const i = document.createElement('i'); i.className = 'mia'; i.style.left = (m / dur * 100) + '%'; M.appendChild(i); }
}
function montaDesfases() {
  $('#desfases').innerHTML = E.sim.actores.map(a => `<div class="desf"><span><i class="punto" style="background:${hex(a.d.color)}"></i> ${a.d.id}</span><input type="range" min="-4" max="4" step="0.1" value="${-(E.desf[a.d.id] || 0)}" data-id="${a.d.id}"><span data-v="${a.d.id}"></span></div>`).join('');
  const ponTxt = () => document.querySelectorAll('#desfases [data-v]').forEach(s => { const d = -(E.desf[s.dataset.v] || 0); s.textContent = d === 0 ? 'previsto' : coma(Math.abs(d), 1) + (d > 0 ? ' s antes' : ' s después'); });
  document.querySelectorAll('#desfases input').forEach(i => i.oninput = () => { E.desf[i.dataset.id] = -(+i.value) || 0; calcula(); montaResultado(); ponTxt(); ultRot = null; });
  ponTxt();
}
// Escenas: una tarjeta por grupo (con su dibujo) y, debajo, las del grupo abierto, numeradas y con su nombre.
const ICONO_GRUPO = {
  glorietas: '<circle cx="12" cy="12" r="6.5"/><circle cx="12" cy="12" r="2.2"/><path d="M12 2v3.5M12 18.5V22M2 12h3.5M18.5 12H22"/>',
  cruces: '<path d="M9 2v7H2M15 2v7h7M9 22v-7H2M15 22v-7h7"/>',
  peatones: '<path d="M3 20l3-16M9 20l1.5-16M15 20L13.5 4M21 20L18 4"/>',
  semaforos: '<rect x="8" y="2" width="8" height="20" rx="3"/><circle cx="12" cy="7" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="12" cy="17" r="1.6"/>',
  adelantamientos: '<path d="M6 21V9a4 4 0 0 1 8 0v3a4 4 0 0 0 4 4M16 13l2 3-3 1"/>',
  senales: '<path d="M8.5 3h7L20 7.5v7L15.5 19h-7L4 14.5v-7z"/><path d="M12 19v3M8.5 11h7"/>',
  estrechos: '<path d="M5 2v6l4 4v10M19 2v6l-4 4v10"/>',
  bicis: '<circle cx="6" cy="16" r="3.5"/><circle cx="18" cy="16" r="3.5"/><path d="M6 16l4-7h5l3 7M10 9l3 7M9 7h3"/>',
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
function montaEscenas() {
  const gs = GRUPOS.filter(g => ESCENAS.some(e => grupoDe(e) === g.id)); if (FAVS.length) gs.unshift({ id: '*fav', nombre: 'Favoritos' });
  let gA = grupoAbierto || grupoDe(E.esc); if (gA === '*fav' && !FAVS.length) gA = grupoDe(E.esc);
  const deG = g => (g === '*fav' ? FAVS.map(id => ESCENAS.find(e => e.id === id)) : ESCENAS.filter(e => grupoDe(e) === g));
  const nomG = e => { const g = GRUPOS.find(x => x.id === grupoDe(e)); return (g ? g.nombre : '') + ' ' + nDe(e); };
  $('#vEscenas').innerHTML = `<div class="grupos">${gs.map(g => `<button class="grupo${g.id === gA ? ' on' : ''}" data-g="${g.id}">${icono(g.id)}<span>${g.nombre}</span><small>${deG(g.id).length}</small></button>`).join('')}</div>`
    + `<div class="lista">${deG(gA).map(e => `<div class="fila"><button class="esc${e === E.esc ? ' on' : ''}" data-id="${e.id}"><b>${nDe(e)}</b><span>${e.titulo}${gA === '*fav' ? `<small>${nomG(e)}</small>` : ''}</span></button><button class="fav${esFav(e.id) ? ' on' : ''}" data-f="${e.id}" title="${esFav(e.id) ? 'Quitar de favoritos' : 'Guardar en favoritos'}">${esFav(e.id) ? '★' : '☆'}</button></div>`).join('')}</div>`;
  document.querySelectorAll('#vEscenas .fav').forEach(b => b.onclick = () => { if (gA === '*fav') grupoAbierto = '*fav'; ponFav(b.dataset.f); });
  document.querySelectorAll('#vEscenas .grupo').forEach(b => b.onclick = () => { grupoAbierto = b.dataset.g; montaEscenas(); });
  document.querySelectorAll('#vEscenas .esc').forEach(b => b.onclick = () => { $('#vEscenas').hidden = true; montaEscena(b.dataset.id, ordenVar(ESCENAS.find(e => e.id === b.dataset.id))[0]); });
}
function montaUI() {
  const g = GRUPOS.find(x => x.id === grupoDe(E.esc));
  $('#bEscena').innerHTML = `${icono(grupoDe(E.esc))}<span><small>${g ? g.nombre : ''} ${nDe(E.esc)}</small>${E.esc.titulo}</span>`;
  grupoAbierto = ''; if (!$('#vEscenas').hidden) montaEscenas();
  $('#variantes').innerHTML = ordenVar(E.esc).map(i => { const v = E.esc.variantes[i]; return `<button class="var ${v.ok ? 'ok' : 'mal'} ${i === E.iVar ? 'on' : ''}" data-i="${i}">${v.n}</button>`; }).join('');
  document.querySelectorAll('#variantes button').forEach(b => b.onclick = () => { montaEscena(E.esc.id, +b.dataset.i); });
  $('#norma').innerHTML = `<b>${E.esc.titulo}</b><br>Norma: ${E.esc.norma}.<br>De dónde sale: ${E.esc.fuente}.<br><br>Pendiente de revisar por un profesor de autoescuela antes de enseñarlo a alumnos.`;
  montaChips(); montaDesfases(); montaResultado(); montaFotos(); marcaBotones(); ultRot = null; ultVe = '';
}

$('#bEscena').onclick = () => { const v = $('#vEscenas'); v.hidden = !v.hidden; if (!v.hidden) { const y = Math.round($('#arriba').getBoundingClientRect().bottom + 8); v.style.top = y + 'px'; v.style.maxHeight = Math.max(200, innerHeight - y - 12) + 'px'; montaEscenas(); const on = v.querySelector('.grupo.on'); if (on) on.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } };
addEventListener('pointerdown', e => { const v = $('#vEscenas'); if (!v.hidden && !v.contains(e.target) && !$('#bEscena').contains(e.target)) v.hidden = true; });
document.querySelectorAll('#modos button').forEach(b => b.onclick = () => ponModo(b.dataset.m, true));
document.querySelectorAll('#lados button').forEach(b => b.onclick = () => ponLado(b.dataset.l));
document.querySelectorAll('#miras button, #mira button').forEach(b => b.onclick = () => ponMirar(b.dataset.k));
document.querySelectorAll('#espejos button').forEach(b => b.onclick = () => ponEspejo(b.dataset.n));
$('#bFijar').onclick = () => ponLado('fijo');
document.querySelectorAll('#ambiente button').forEach(b => b.onclick = () => ponAmbiente(b.dataset.a));
document.querySelectorAll('#ajustes input').forEach(i => i.oninput = () => ponAjuste(i.dataset.k, +i.value));
$('#ajCero').onclick = ajustesCero;
// Calidad de imagen: nivel 2 alta, 1 media, 0 baja; la nitidez (píxeles por punto de pantalla) baja con el nivel.
const prMax = () => Math.min(devicePixelRatio, E.nivel >= 2 ? 2 : E.nivel === 1 ? 1.5 : 1);
function ponNivel(n) { if (n !== E.nivel) { E.nivel = n; amb.calidad(n); } E.pr = prMax(); ajusta(); }
function ponCalidad(q) { E.calidad = q; ponNivel(q === 'auto' ? (TELEFONO ? 1 : 2) : +q); fluidez.espera = 180; marcaBotones(); }
document.querySelectorAll('#calidad button').forEach(b => b.onclick = () => ponCalidad(b.dataset.q));
document.querySelectorAll('#vehiculos [data-k]').forEach(b => b.onclick = () => pon(b.dataset.k));
$('#bAlias').onclick = () => { const a = E.sim.actores.find(x => x.d.id === E.para); if (!a) return; const n = prompt('Nombre para ' + a.d.nombre + ' (vacío: el de siempre):', nombreDe(a)); if (n !== null) ponNombre(a.d.id, n === a.d.nombre ? '' : n); };
$('#desfCero').onclick = () => { E.desf = {}; calcula(); montaDesfases(); montaResultado(); ultRot = null; };
$('#pliega').onclick = () => { const c = $('#panel').classList.toggle('cerrado'); $('#pliega').textContent = c ? '‹' : '›'; };
if (innerWidth <= 760 || innerHeight <= 480) $('#pliega').onclick();   // en un teléfono el panel taparía la escena: empieza plegado
$('#bPlay').onclick = () => { if (!E.play && E.t >= E.sim.dur - 0.05) E.t = 0; E.play = !E.play; E.tramo = null; };
$('#bIni').onclick = () => ir(0);
// los botones de paso repiten mientras se mantienen pulsados
function repite(sel, hace) {
  const b = $(sel); let tA = 0, tB = 0, hecho = false;
  const para = () => { clearTimeout(tA); clearInterval(tB); };
  b.addEventListener('pointerdown', e => { if (e.button) return; hecho = true; hace(); para(); tA = setTimeout(() => { tB = setInterval(hace, 70); }, 380); });
  for (const n of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(n, para);
  b.addEventListener('click', () => { if (!hecho) hace(); hecho = false; });      // con el teclado o desde el mando (no hay puntero)
}
repite('#bAtr', () => paso(-1)); repite('#bDel', () => paso(1)); repite('#bAtrF', () => paso(-1, true)); repite('#bDelF', () => paso(1, true));
$('#barra').oninput = e => ir(+e.target.value / 1000 * E.sim.dur);
$('#velo').onchange = e => { E.vel = +e.target.value; };
$('#bMarca').onclick = marca; $('#bMarcaA').onclick = () => marcaIr(-1); $('#bMarcaD').onclick = () => marcaIr(1);
$('#bBucle').onclick = () => ponBucle({ no: 'todo', todo: 'marc', marc: 'no' }[E.bucle]);
$('#bFoto').onclick = foto;
$('#bRegla').onclick = () => mide(!E.midiendo); $('#bReglaQ').onclick = () => quitaRegla(-1);
addEventListener('keydown', e => {
  if (['SELECT', 'INPUT', 'TEXTAREA'].includes(e.target.tagName) && e.target.type !== 'range') return;
  if (e.code === 'Space') { e.preventDefault(); $('#bPlay').onclick(); }
  if (e.code === 'ArrowLeft') { e.preventDefault(); paso(-1, !e.shiftKey); }      // flechas: un fotograma; con mayúsculas, medio segundo
  if (e.code === 'ArrowRight') { e.preventDefault(); paso(1, !e.shiftKey); }
  if (e.code === 'KeyM') marca();
  if (e.code === 'Comma') marcaIr(-1); if (e.code === 'Period') marcaIr(1);
  if (e.code === 'Escape' && E.midiendo) mide(false);
});

// Ratón: pinchar un vehículo lo elige; desde dentro, arrastrar gira la cabeza y la rueda acerca. Midiendo, los dos clics marcan los extremos.
const lienzo = renderer.domElement, rayo = new THREE.Raycaster(), planoSuelo = new THREE.Plane(UP, 0); let abajo = null;
const enSuelo = e => { rayo.setFromCamera(new THREE.Vector2(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1), cam); const p = rayo.ray.intersectPlane(planoSuelo, new THREE.Vector3()); return p && p.length() < 3000 ? [p.x, p.z] : null; };
lienzo.addEventListener('pointerdown', e => { vuelo = null; abajo = { x: e.clientX, y: e.clientY, yaw: E.yaw, pitch: E.pitch, movido: false }; });
addEventListener('pointermove', e => {
  if (E.midiendo && E.midiendo.a && e.target === lienzo && !(abajo && abajo.movido)) pintaPrevia(enSuelo(e));
  if (!abajo) return;
  const dx = e.clientX - abajo.x, dy = e.clientY - abajo.y; if (Math.abs(dx) + Math.abs(dy) > 5) abajo.movido = true;
  if (enCabina() && abajo.movido) { E.yaw = Math.max(-175, Math.min(175, abajo.yaw + dx * 0.22)); E.pitch = Math.max(-45, Math.min(35, abajo.pitch + dy * 0.16)); if (E.mirar) { E.mirar = ''; marcaBotones(); } }
});
addEventListener('pointerup', e => {
  if (abajo && !abajo.movido && e.target === lienzo) {
    if (E.midiendo) {
      const p = enSuelo(e);
      if (p) { if (!E.midiendo.a) E.midiendo.a = p; else { const a = E.midiendo.a; mide(false); ponRegla(a[0], a[1], p[0], p[1]); } }
    } else {
      rayo.setFromCamera(new THREE.Vector2(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1), cam);
      const cosas = [grupoFotos]; for (const o of Object.values(veh)) { cosas.push(o.v.grupo); if (o.v.remolque) cosas.push(o.v.remolque); }
      const h = rayo.intersectObjects(cosas, true).find(x => x.object.isMesh && (x.object.userData.actor || x.object.userData.foto != null));
      if (h && h.object.userData.foto != null) ir(h.object.userData.foto);      // tocar una captura lleva a ese momento
      else if (h && !(enCabina() && h.object.userData.actor === E.sel)) elige(h.object.userData.actor);
    }
  }
  abajo = null;
});
lienzo.addEventListener('wheel', e => { vuelo = null; if (!enCabina()) return; e.preventDefault(); E.fovDentro = Math.max(35, Math.min(95, E.fovDentro + Math.sign(e.deltaY) * 4)); cam.fov = E.fovDentro; cam.updateProjectionMatrix(); }, { passive: false });

function ajusta() { renderer.setPixelRatio(E.pr); renderer.setSize(innerWidth, innerHeight); amb.tamano(innerWidth, innerHeight, E.pr); cam.aspect = innerWidth / innerHeight; pinta.corr = -1; cam.clearViewOffset(); cam.updateProjectionMatrix(); }
addEventListener('resize', ajusta); ajusta();

// ---------- Arranque ----------
if (VEH.precarga && !PAR.has('maqueta')) VEH.precarga();
ponAmbiente(PAR.get('amb') || 'dia');
{ const e0 = ESCENAS.find(e => e.id === PAR.get('e')) || ESCENAS[0]; montaEscena(e0.id, PAR.has('v') ? +PAR.get('v') : ordenVar(e0)[0]); }      // sin decir cuál, se abre la forma correcta
if (PAR.get('sel')) elige(PAR.get('sel'));
if (PAR.get('t')) E.t = Math.min(E.sim.dur, +PAR.get('t'));
if (!PAR.get('modo') && E.sim.g.tipo === 'tramo') { E.autoSeguir = true; ponModo('seguir', true, true); } else ponModo(PAR.get('modo') || 'libre', true, true);
if (PAR.get('lado')) ponLado(PAR.get('lado'), true);
if (PAR.get('espejo')) ponEspejo(PAR.get('espejo'));
if (PAR.get('cal')) ponCalidad(PAR.get('cal'));
else if (TELEFONO) { amb.calidad(1); E.pr = prMax(); ajusta(); }
if (PAR.get('t')) E.t = Math.min(E.sim.dur, +PAR.get('t'));
if (PAR.get('yaw')) { E.yaw = +PAR.get('yaw'); E.mirar = ''; }
if (PAR.has('rutas')) pon('ruta', 'todos', true);
montaChips(); marcaBotones(); pintaAjustes();

// Fluidez: se mide el tiempo por fotograma y, en calidad automática, si va justo se baja primero la nitidez y luego el nivel.
let antes = performance.now();
function bucle(ahora) {
  const real = ahora - antes, dt = Math.min(0.1, real / 1000); antes = ahora; pinta.dt = dt;
  if (real < 250 && !document.hidden) fluidez.ms += (real - fluidez.ms) * 0.04;
  if (E.calidad === 'auto' && --fluidez.espera < 0 && fluidez.ms > 25 && !document.hidden) {
    if (E.pr > 1) { E.pr = Math.max(1, E.pr - 0.25); ajusta(); } else if (E.nivel > 0) ponNivel(E.nivel - 1);
    fluidez.espera = 150;
  }
  if (E.play) avanza(dt * E.vel);
  pinta();
  requestAnimationFrame(bucle);
}
// Avanza el tiempo: al llegar al final para, vuelve a empezar (repite todo) o vuelve al marcador de antes (repite entre marcas).
function avanza(d) {
  const t0 = E.t; E.t += d;
  if (E.bucle === 'marc') { if (!E.tramo) E.tramo = tramoDe(t0); if (E.t >= E.tramo[1]) E.t = E.tramo[0]; }
  else if (E.t >= E.sim.dur) { if (E.bucle === 'todo') E.t = 0; else { E.t = E.sim.dur; E.play = false; } }
}
requestAnimationFrame(bucle);
// ---------- Manejo desde fuera (el mando del móvil): mover la cámara sin ratón ----------
const esf = new THREE.Spherical();
const manejo = {
  // dx, dy: lo arrastrado, en fracciones del ancho de la zona táctil
  orbita(dx, dy) {
    vuelo = null;
    if (enCabina()) { E.yaw = lim(E.yaw + dx * 150, -175, 175); E.pitch = lim(E.pitch + dy * 80, -45, 35); if (E.mirar) { E.mirar = ''; marcaBotones(); } return; }
    if (E.modo === 'planta') return manejo.desplaza(dx, dy);
    sueltaLado();
    vA.copy(cam.position).sub(ctl.target); esf.setFromVector3(vA);
    esf.theta -= dx * 4.2; esf.phi = lim(esf.phi - dy * 2.6, 0.06, ctl.maxPolarAngle);
    cam.position.copy(ctl.target).add(vA.setFromSpherical(esf));
  },
  zoom(f) {   // f > 1 acerca
    vuelo = null; f = lim(f, 0.5, 2);
    if (enCabina()) { E.fovDentro = lim(E.fovDentro / f, 35, 95); cam.fov = E.fovDentro; cam.updateProjectionMatrix(); return; }
    if (E.modo === 'seguir' && E.lado) { relO.radius = lim(relO.radius / f, ctl.minDistance, ctl.maxDistance); return; }      // atada al vehículo: se acerca sin soltarse
    vA.copy(cam.position).sub(ctl.target); const r = lim(vA.length() / f, ctl.minDistance, ctl.maxDistance);
    cam.position.copy(ctl.target).add(vA.setLength(r));
  },
  desplaza(dx, dy) {   // mueve la vista por el suelo
    if (enCabina()) return; vuelo = null; sueltaLado();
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
    if (enCabina()) return; vuelo = null;
    if (E.modo === 'seguir' && E.lado) {      // atada al vehículo: si solo cambia la distancia, se acerca; si se gira, se suelta
      const c = manejo.leeCam(); if (Math.abs(wrap(az - c.az)) + Math.abs(pol - c.pol) < 0.01) { relO.radius = lim(r, ctl.minDistance, ctl.maxDistance); return; }
      sueltaLado();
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
    if (E.modo === 'seguir') { ponLado(eje); return; }
    const { v } = posActor(E.sel), f = manejo.frente(), c = manejo.leeCam();
    const az = f + ({ F: 0, T: Math.PI, D: -Math.PI / 2, I: Math.PI / 2, A: Math.PI }[eje] || 0), arriba = eje === 'A';
    if (E.modo === 'planta') { E.modo = 'libre'; ctl.enableRotate = true; marcaBotones(); }
    esf.set(arriba ? Math.max(c.r, 26) : lim(c.r, 9, 30), arriba ? 0.03 : 1.3, az);
    const q = new THREE.Vector3(v.x, 0.8, v.z); vuela(q.clone().add(vA.setFromSpherical(esf)), q, false); previo = null;
  },
  mira(y) { E.yaw = +y || 0; E.pitch = -4; E.mirar = ''; marcaBotones(); },
};
// Para pruebas desde la consola y para el mando del móvil.
window.visor = { E, D, pinta, ponModo, ponLado, ponMirar, ponEspejo, elige, montaEscena, ponAmbiente, ponAjuste, ajustesCero, ponCalidad, pon, vale, alguno, ponNombre, nombreDe,
  paso, marca, marcaIr, marcasFuera, ponBucle, tramoDe, foto, quitaFoto, irFoto, ponRegla, quitaRegla, mide, avanza,
  veh, cam, ctl, scene, renderer, amb, ordenVar, fluidez, THREE, manejo, abreGolpe, get golpe() { return E.golpe; }, ponFav, esFav, get favs() { return FAVS.slice(); }, ESCENAS, GRUPOS, TIPOS, VISION, grupoDe, nDe, cortoDe, CLAVES, get suelo() { return suelo; } };
import('./enlace_mando.js?v=10').then(m => { window.__enlaceMando = m.iniciaMando(window.visor); }).catch(e => console.warn('Mando del móvil: no se pudo cargar', e));
if (PAR.has('promo')) import('./promo.js?v=' + Date.now()).then(m => m.iniciaPromo(window.visor)).catch(e => console.warn('Vídeo: no se pudo cargar', e));      // el recorrido del vídeo explicativo (solo en este ordenador)

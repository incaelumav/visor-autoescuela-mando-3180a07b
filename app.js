// app.js — visor de educación vial (prototipo: 10 escenas de glorieta).
// Plano de la simulación: x al este, y al norte. En three: (x, altura, −y).
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { TIPOS, VISION, simula, estado, rects, queVe, geom, pos, wrap } from './sim.js';
import { ESCENAS } from './escenas.js';
import * as VEH from './vehiculos.js?v=7';
import { creaSuelo } from './suelo.js?v=6';
import { creaAmbiente, AMBIENTES } from './ambiente.js?v=6';
const { creaVehiculo, ponNoche } = VEH;

const $ = s => document.querySelector(s);
const RAD = Math.PI / 180;
const PAR = new URLSearchParams(location.search);
window.addEventListener('error', e => { const d = $('#error'); d.style.display = 'block'; d.textContent = 'Fallo del programa: ' + (e.message || e.error); });

// ---------- Estado ----------
// En un teléfono la calidad automática empieza en media (va más holgado); en un ordenador, en alta.
const TELEFONO = matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 820;
const E = {
  esc: null, iVar: 0, sim: null, t: 0, play: false, vel: 1,
  modo: 'libre', sel: 'A', giraCon: false,
  zonas: true, rutas: false, nombres: true,
  amb: 'dia', luces: { auto: true, pos: false, cruce: false, carretera: false, nieblaDel: false, nieblaTras: false },
  prueba: {}, desf: {}, yaw: 0, pitch: -4, fovDentro: 72,
  calidad: 'auto', nivel: TELEFONO ? 1 : 2, pr: Math.min(devicePixelRatio, TELEFONO ? 1.5 : 2),
};

const fluidez = { ms: 16, espera: 240 };   // tiempo medio por fotograma y espera hasta el próximo ajuste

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

// Retrovisores: cada uno se pinta en una imagen aparte y se enseña volteado (como un espejo).
const camEsp = new THREE.PerspectiveCamera(14, 2, 0.45, 1500);
const hud = new THREE.Scene(), camHud = new THREE.OrthographicCamera(0, 1, 1, 0, -1, 1);
const ESPEJOS = [0, 1, 2].map(() => {
  const rt = new THREE.WebGLRenderTarget(768, 384, { samples: 4, type: THREE.HalfFloatType });
  const geo = new THREE.PlaneGeometry(1, 1); const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i));
  const malla = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: rt.texture, depthTest: false }));
  malla.visible = false; hud.add(malla);
  const marco = document.createElement('div'); marco.className = 'marco'; marco.innerHTML = '<span></span>'; $('#rotulos').appendChild(marco);
  return { rt, malla, marco };
});
const NOMBRE_ESPEJO = { izq: 'Retrovisor izquierdo', der: 'Retrovisor derecho', int: 'Retrovisor interior' };

let suelo = null;
const veh = {};          // id → { v (creaVehiculo), tipo, halo, haloRem, nombre }
const grupoRutas = new THREE.Group(); scene.add(grupoRutas);
let zonas = null;        // { malla, tipo, cx, cy, n, col }
const golpe = document.createElement('div'); golpe.className = 'golpe'; golpe.textContent = '¡Golpe!'; golpe.style.display = 'none'; $('#rotulos').appendChild(golpe);

// ---------- Ambiente ----------
function ponAmbiente(a) {
  if (!AMBIENTES[a]) a = 'dia';
  E.amb = a; amb.pon(a);
  ponNoche(amb.datos.noche); if (VEH.ponBruma) VEH.ponBruma(amb.datos.bruma);
  if (suelo && suelo.ponAmbiente) suelo.ponAmbiente(a === 'atardecer' ? 'noche' : a);
  marcaBotones();
}
function lucesGenerales() {
  const L = E.luces;
  if (L.auto) {
    if (E.amb === 'noche' || E.amb === 'atardecer') return { pos: true, cruce: true };
    if (E.amb === 'niebla') return { pos: true, cruce: true, nieblaDel: true, nieblaTras: true };
    return {};
  }
  return { pos: L.pos || L.cruce || L.carretera || L.nieblaDel || L.nieblaTras, cruce: L.cruce, carretera: L.carretera, nieblaDel: L.nieblaDel, nieblaTras: L.nieblaTras };
}

// ---------- Zonas de visión (malla en abanico centrada en el ojo del conductor) ----------
const COL = { directo: [0.24, 0.78, 0.39, 0.12], espejo: [0.27, 0.55, 1.0, 0.3], ciego: [0.94, 0.24, 0.24, 0.32], tapado: [0.59, 0.59, 0.63, 0.36] };
function creaZonas(tipo) {
  if (zonas) { scene.remove(zonas.malla); zonas.malla.geometry.dispose(); zonas.malla.material.dispose(); }
  const V = VISION[tipo], T = TIPOS[tipo], nA = 300, nR = 34, r0 = 0.5, k = 1.14;
  const n = nA * nR, pos = new Float32Array(n * 18), col = new Float32Array(n * 24), cx = new Float32Array(n), cy = new Float32Array(n), fade = new Float32Array(n);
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
      c++;
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 4));
  const malla = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  malla.renderOrder = 3; malla.frustumCulled = false; scene.add(malla);
  zonas = { malla, tipo, cx, cy, n, col, fade };
}
function pintaZonas(a, eo, tapan) {
  if (!zonas || zonas.tipo !== a.d.tipo) creaZonas(a.d.tipo);
  const z = zonas, c = Math.cos(eo.h), s = Math.sin(eo.h), col = z.col;
  for (let i = 0; i < z.n; i++) {
    let alfa = 0, k = COL.directo;
    if (z.fade[i] > 0) {
      const x = eo.x + z.cx[i] * c - z.cy[i] * s, y = eo.y + z.cx[i] * s + z.cy[i] * c;
      k = COL[queVe(a.d.tipo, eo, x, y, tapan).z]; alfa = k[3] * z.fade[i];
    }
    for (let m = 0; m < 6; m++) { const o = i * 24 + m * 4; col[o] = k[0]; col[o + 1] = k[1]; col[o + 2] = k[2]; col[o + 3] = alfa; }
  }
  z.malla.geometry.attributes.color.needsUpdate = true;
  z.malla.position.set(eo.x, 0.06, -eo.y); z.malla.rotation.y = eo.h;
}

// ¿Cómo ve el conductor de "a" al vehículo "b"?
function comoVe(a, ea, b, eb, estados) {
  const tapan = [];
  for (const o of E.sim.actores) {
    if (o === b) continue;
    const eo = estados[o.d.id];
    if (o === a) { if (eo.rem) tapan.push({ x: eo.rem[0], y: eo.rem[1], h: eo.rem[2], L: o.T.rem.L, W: o.T.rem.W, de: 'su propio remolque' }); continue; }
    if (o.T.alto) for (const R of rects(o.d.tipo, eo)) tapan.push({ ...R, de: o.d.nombre });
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

// ---------- Montar una escena ----------
function hex(c) { return '#' + c.toString(16).padStart(6, '0'); }
function halo(L, W) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(L + 1.1, W + 1.1), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
  m.rotation.x = -Math.PI / 2; m.renderOrder = 4; const g = new THREE.Group(); g.add(m); g.userData.m = m; scene.add(g); return g;
}
function montaEscena(id, iVar = 0, conserva = false) {
  const esc = ESCENAS.find(e => e.id === id) || ESCENAS[0];
  const cambiaSuelo = !E.esc || E.esc.glorieta.carriles !== esc.glorieta.carriles;
  E.esc = esc; E.iVar = Math.min(iVar, esc.variantes.length - 1);
  if (!conserva) { E.desf = {}; E.t = 0; E.play = false; E.prueba = {}; }
  if (cambiaSuelo) {
    if (suelo) { scene.remove(suelo.grupo); suelo.libera && suelo.libera(); }
    const s = suelo = creaSuelo(geom(esc.glorieta), renderer, { calidad: E.nivel >= 2 ? 'alta' : 'media' }); scene.add(s.grupo);
    amb.ponFarolas(s.grupo.userData.farolas || []);   // luz y cono de las farolas (solo de noche, al atardecer y con niebla)
    if (s.listo) s.listo.then(() => { if (suelo === s) { amb.ponFarolas(s.grupo.userData.farolas || []); amb.sombras(90); } });
    ponAmbiente(E.amb);
  }
  calcula();
  const ids = E.sim.actores.map(a => a.d.id);
  if (!ids.includes(E.sel)) E.sel = esc.yo || ids[0];
  if (!conserva) { E.sel = esc.yo || ids[0]; if (E.modo === 'seguir' || E.modo === 'dentro') ponModo(E.modo, true); }
  montaUI();
}
function calcula() {
  const v = E.esc.variantes[E.iVar];
  E.sim = simula(E.esc, v, E.desf);
  if (v.finCon) { const f = E.sim.eventos.find(e => e.id === v.finCon && e.tipo === 'fuera'); if (f) E.sim.dur = Math.min(E.sim.dur, f.t + 3.5); } // la escena acaba cuando sale el protagonista
  E.t = Math.min(E.t, E.sim.dur);
  // vehículos
  const usados = new Set(), cuenta = {}, iEsc = ESCENAS.indexOf(E.esc);
  for (const a of E.sim.actores) {
    // cada actor lleva siempre el mismo modelo en la misma escena (se reparten por orden, empezando en uno distinto según la escena)
    const lista = (VEH.MODELOS && VEH.MODELOS[a.d.tipo]) || [], k = cuenta[a.d.tipo] = (cuenta[a.d.tipo] ?? -1) + 1;
    const modelo = a.d.modelo || (lista.length ? lista[(k + iEsc) % lista.length].clave : undefined);
    const id = a.d.id, clave = a.d.tipo + ':' + a.d.color + ':' + modelo; usados.add(id);
    if (veh[id] && veh[id].clave !== clave) quitaVeh(id);
    if (!veh[id]) {
      const v3 = creaVehiculo(a.d.tipo, a.d.color, { modelo, maqueta: PAR.has('maqueta') });
      v3.grupo.traverse(o => { o.userData.actor = id; }); scene.add(v3.grupo);
      if (v3.remolque) { v3.remolque.traverse(o => { o.userData.actor = id; }); scene.add(v3.remolque); }
      if (v3.listo) v3.listo.then(() => { v3.grupo.traverse(o => { o.userData.actor = id; }); if (v3.remolque) v3.remolque.traverse(o => { o.userData.actor = id; }); if (veh[id]) veh[id].dentro = null; amb.sombras(60); }).catch(e => console.warn('modelo', e));
      const nombre = document.createElement('div'); nombre.className = 'nombre'; nombre.style.borderColor = hex(a.d.color); $('#rotulos').appendChild(nombre);
      veh[id] = { v: v3, clave, tipo: a.d.tipo, halo: halo(a.T.L, a.T.W), haloRem: a.T.rem ? halo(a.T.rem.L, a.T.rem.W) : null, nombre };
    }
    veh[id].nombre.textContent = a.d.nombre;
  }
  for (const id of Object.keys(veh)) if (!usados.has(id)) quitaVeh(id);
  amb.sombras(30);
  // recorridos
  while (grupoRutas.children.length) { const l = grupoRutas.children.pop(); l.geometry.dispose(); l.material.dispose(); }
  for (const a of E.sim.actores) {
    const pts = []; for (let i = 0; i < a.ru.nS; i += 3) pts.push(new THREE.Vector3(a.ru.X[i], 0.09, -a.ru.Y[i]));
    grupoRutas.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: a.d.color, fog: false })));
  }
  // rótulos de la escena
  const tx = v.textos || {}, R = [{ t: 0, txt: tx.inicio || '' }]; let hayChoque = false;
  for (const e of E.sim.eventos) {
    const k = e.id + ':' + e.tipo;
    if (tx[k]) R.push({ t: e.t, txt: tx[k] });
    if (e.tipo === 'choque' && !hayChoque) { hayChoque = true; R.push({ t: e.t, txt: tx.choque || 'Golpe.', mal: true }); }
  }
  if (tx.fin) R.push({ t: Math.max(E.sim.dur - 3, (R[R.length - 1].t || 0) + 1.5), txt: tx.fin, mal: hayChoque });
  E.rotulos = R; E.choque = E.sim.eventos.find(e => e.tipo === 'choque') || null;
}
function quitaVeh(id) {
  const o = veh[id]; scene.remove(o.v.grupo); if (o.v.remolque) scene.remove(o.v.remolque);
  scene.remove(o.halo); if (o.haloRem) scene.remove(o.haloRem); o.nombre.remove(); delete veh[id];
}

// ---------- Cámaras ----------
const vT = new THREE.Vector3(), vA = new THREE.Vector3();
let previo = null; // posición y rumbo del vehículo seguido en el fotograma anterior
function posActor(id, alto = 1) { const a = E.sim.actores.find(x => x.d.id === id), e = estado(E.sim, a, E.t); return { e, v: new THREE.Vector3(e.x, alto, -e.y) }; }
let vuelo = null;   // paso suave de la cámara de un sitio a otro
function vuela(p, q, salto) {
  if (salto) { cam.position.copy(p); ctl.target.copy(q); vuelo = null; return; }
  vuelo = { t0: performance.now(), dur: 0.85, p0: cam.position.clone(), q0: ctl.target.clone(), p1: p.clone(), q1: q.clone() };
}
function ponModo(m, forzar, salto) {
  if (m === E.modo && !forzar) return;
  if (E.modo === 'dentro' && m !== 'dentro') { cam.getWorldDirection(vA); ctl.target.copy(cam.position).addScaledVector(vA, 10); }   // al salir del coche, la cámara parte de donde estaba
  E.modo = m; previo = null; vuelo = null;
  ctl.enabled = m !== 'dentro'; ctl.enableRotate = m !== 'planta';
  cam.fov = m === 'dentro' ? E.fovDentro : 50; cam.near = m === 'dentro' ? 0.06 : 0.3; cam.updateProjectionMatrix();
  const R = E.sim ? E.sim.g.Rout : 20, O = new THREE.Vector3();
  if (m === 'libre') vuela(new THREE.Vector3(R * 1.25 + 10, R * 1.0 + 16, R * 2.0 + 30), O, salto);
  if (m === 'planta') vuela(new THREE.Vector3(0, R * 4.2 + 60, 0.01), O, salto);
  if (m === 'seguir') { const { e, v } = posActor(E.sel); vuela(new THREE.Vector3(v.x - Math.cos(e.h) * 13, 6.5, v.z + Math.sin(e.h) * 13), v, salto); previo = { x: v.x, z: v.z, h: e.h }; }
  if (m === 'dentro') { E.yaw = 0; E.pitch = -4; E.yawV = 0; E.pitchV = -4; }
  $('#mira').style.display = m === 'dentro' ? 'flex' : 'none';
  amb.sombras(10);
  marcaBotones();
}
function elige(id) { if (id === E.sel) return; E.sel = id; previo = null; E.prueba = {}; if (E.modo === 'seguir') ponModo('seguir', true); montaChips(); marcaBotones(); }

// ---------- Pintar un fotograma ----------
const v3 = new THREE.Vector3();
function pinta() {
  const sim = E.sim, t = E.t, W = innerWidth, H = innerHeight;
  const estados = {}; for (const a of sim.actores) estados[a.d.id] = estado(sim, a, t);
  const aSel = sim.actores.find(a => a.d.id === E.sel) || sim.actores[0], eSel = estados[aSel.d.id];
  const gen = lucesGenerales(), dest = (performance.now() / 1000 * 1.5) % 1 < 0.5;

  for (const a of sim.actores) {
    const e = estados[a.d.id], o = veh[a.d.id], es = a === aSel, p = es ? E.prueba : {};
    o.v.grupo.position.set(e.x, 0, -e.y); o.v.grupo.rotation.y = e.h;
    const dentro = E.modo === 'dentro' && es;   // desde dentro se enseña la cabina; desde fuera, el modelo real
    if (o.v.ponInterior && o.dentro !== dentro) { o.dentro = dentro; o.v.ponInterior(dentro); amb.sombras(4); }
    if (o.v.ponRuedas) { const k = wrap(pos(a.ru, e.s + 1.5)[2] - pos(a.ru, e.s - 1.5)[2]) / 3; o.v.ponRuedas(e.s, Math.atan((a.T.rem ? 3.8 : a.T.L * 0.62) * k)); }
    if (o.v.remolque && e.rem) { o.v.remolque.position.set(e.rem[0], 0, -e.rem[1]); o.v.remolque.rotation.y = e.rem[2]; }
    const izq = e.inter === 'izq' || e.inter === 'emerg' || p.intIzq || p.emerg, der = e.inter === 'der' || e.inter === 'emerg' || p.intDer || p.emerg;
    o.v.ponLuces({ pos: !!gen.pos, cruce: !!gen.cruce, carretera: !!gen.carretera, nieblaDel: !!gen.nieblaDel, nieblaTras: !!gen.nieblaTras,
      freno: e.freno || !!p.freno, atras: e.atras || !!p.atras, intIzq: !!izq && dest, intDer: !!der && dest });
    // color bajo el vehículo según lo vea o no el conductor elegido
    let z = null; if (!es && E.zonas) z = comoVe(aSel, eSel, a, e, estados);
    o.halo.visible = !!z; if (z) { o.halo.userData.m.material.opacity = 0.5 - 0.25 * amb.datos.noche; if (o.haloRem) o.haloRem.userData.m.material.opacity = 0.5 - 0.25 * amb.datos.noche; o.halo.position.set(e.x, 0.07, -e.y); o.halo.rotation.y = e.h; o.halo.userData.m.material.color.setHex(COLHALO[z.z]); }
    if (o.haloRem) { o.haloRem.visible = !!z && !!e.rem; if (z && e.rem) { o.haloRem.position.set(e.rem[0], 0.07, -e.rem[1]); o.haloRem.rotation.y = e.rem[2]; o.haloRem.userData.m.material.color.setHex(COLHALO[z.z]); } }
    o.ve = z;
  }

  // zonas del vehículo elegido
  if (E.zonas) {
    const tapan = [];
    for (const o of sim.actores) {
      const eo = estados[o.d.id];
      if (o === aSel) { if (eo.rem) tapan.push({ x: eo.rem[0], y: eo.rem[1], h: eo.rem[2], L: o.T.rem.L, W: o.T.rem.W, de: 'su remolque' }); }
      else if (o.T.alto) for (const R of rects(o.d.tipo, eo)) tapan.push({ ...R, de: o.d.nombre });
    }
    pintaZonas(aSel, eSel, tapan);
  }
  if (zonas) { zonas.malla.visible = E.zonas; zonas.malla.material.opacity = 1 - 0.5 * amb.datos.noche; }   // de noche las zonas se apagan para no deslumbrar
  grupoRutas.visible = E.rutas;

  // cámara
  const pv = { x: eSel.x, z: -eSel.y, h: eSel.h };
  if (E.modo === 'seguir') {
    if (previo) {
      vT.set(pv.x - previo.x, 0, pv.z - previo.z); cam.position.add(vT); ctl.target.add(vT);
      if (vuelo) { vuelo.p0.add(vT); vuelo.q0.add(vT); vuelo.p1.add(vT); vuelo.q1.add(vT); }
      if (E.giraCon) { const d = pv.h - previo.h; vA.copy(cam.position).sub(ctl.target).applyAxisAngle(THREE.Object3D.DEFAULT_UP, d); cam.position.copy(ctl.target).add(vA); }
    }
    previo = pv;
  }
  if (E.modo === 'dentro') {
    const o = veh[aSel.d.id], V = VISION[aSel.d.tipo];
    const ojo = o.v.ojo ? v3.copy(o.v.ojo) : v3.set(V.ojo[0], V.alto, -V.ojo[1]);
    o.v.grupo.updateMatrixWorld(); cam.position.copy(o.v.grupo.localToWorld(ojo));
    const kf = 1 - Math.exp(-(pinta.dt || 0.016) * 18); E.yawV = (E.yawV ?? E.yaw) + (E.yaw - (E.yawV ?? E.yaw)) * kf; E.pitchV = (E.pitchV ?? E.pitch) + (E.pitch - (E.pitchV ?? E.pitch)) * kf;   // la cabeza gira suave
    const ya = eSel.h + E.yawV * RAD, pi = E.pitchV * RAD;
    cam.up.set(0, 1, 0); cam.lookAt(cam.position.x + Math.cos(ya) * Math.cos(pi), cam.position.y + Math.sin(pi), cam.position.z - Math.sin(ya) * Math.cos(pi));
  } else {
    if (vuelo) { const k = Math.min(1, (performance.now() - vuelo.t0) / 1000 / vuelo.dur), q = k * k * (3 - 2 * k); cam.position.lerpVectors(vuelo.p0, vuelo.p1, q); ctl.target.lerpVectors(vuelo.q0, vuelo.q1, q); if (k >= 1) vuelo = null; }
    ctl.update();
  }

  // el panel tapa la derecha: se descentra la imagen para que lo importante quede en la parte libre
  const corr = (!$('#panel').classList.contains('cerrado') && W > 900) ? 168 : 0;
  if (corr !== pinta.corr) { pinta.corr = corr; if (corr) cam.setViewOffset(W, H, corr, 0, W, H); else cam.clearViewOffset(); }
  // dibujo principal
  if (t !== pinta.tAnt) { pinta.tAnt = t; amb.sombras(2); }
  renderer.setViewport(0, 0, W, H); amb.pinta();

  // retrovisores
  const panelAbierto = !$('#panel').classList.contains('cerrado'), areaW = W - (panelAbierto && W > 900 ? 336 : 0);
  let nEsp = 0;
  if (E.modo === 'dentro') {
    const V = VISION[aSel.d.tipo], o = veh[aSel.d.id], lista = V.espejos;
    const an = Math.max(150, Math.min(330, areaW * 0.21)), al = an / 2, y0 = 70;
    const xs = { izq: 14, der: areaW - an - 14, int: areaW / 2 - an / 2 };
    const nombresVis = []; for (const id of Object.keys(veh)) { nombresVis.push(veh[id].nombre.style.display); }
    for (const e of lista) {
      const S = ESPEJOS[nEsp++];
      if (o.v.ponInterior) o.v.ponInterior(e.n === 'int');   // los de fuera ven el costado del modelo real; el interior, la cabina
      o.v.grupo.updateMatrixWorld();
      const dir = eSel.h + e.dir * RAD;
      camEsp.position.copy(o.v.grupo.localToWorld(v3.set(e.pos[0], e.alto, -e.pos[1])));
      camEsp.lookAt(camEsp.position.x + Math.cos(dir), camEsp.position.y - 0.045, camEsp.position.z - Math.sin(dir));
      camEsp.aspect = 2; camEsp.fov = 2 * Math.atan(Math.tan((e.semi + 2) * RAD) / 2) / RAD * 1.15; camEsp.near = e.n === 'int' ? 0.25 : 0.5; camEsp.updateProjectionMatrix();
      renderer.setRenderTarget(S.rt); renderer.clear(); renderer.render(scene, camEsp);
      S.malla.visible = true; S.malla.scale.set(an, al, 1); S.malla.position.set(xs[e.n] + an / 2, H - y0 - al / 2, 0);
      S.marco.style.cssText = `display:block;left:${xs[e.n] - 3}px;top:${y0 - 3}px;width:${an + 6}px;height:${al + 6}px`;
      S.marco.firstChild.textContent = NOMBRE_ESPEJO[e.n];
    }
    if (o.v.ponInterior) o.v.ponInterior(true);
    renderer.setRenderTarget(null); renderer.setViewport(0, 0, W, H);
    camHud.right = W; camHud.top = H; camHud.updateProjectionMatrix();
    renderer.clearDepth(); renderer.render(hud, camHud);
  }
  for (let i = nEsp; i < 3; i++) { ESPEJOS[i].malla.visible = false; ESPEJOS[i].marco.style.display = 'none'; }

  // nombres y marca del golpe
  for (const a of sim.actores) {
    const e = estados[a.d.id], o = veh[a.d.id], n = o.nombre;
    if (!E.nombres || (E.modo === 'dentro' && a === aSel)) { n.style.display = 'none'; continue; }
    v3.set(e.x, (a.T.alto ? 3.6 : 1.9), -e.y).project(cam);
    if (v3.z > 1 || Math.abs(v3.x) > 1.05 || Math.abs(v3.y) > 1.05) { n.style.display = 'none'; continue; }
    n.style.display = 'block'; n.style.left = ((v3.x + 1) / 2 * W) + 'px'; n.style.top = ((1 - v3.y) / 2 * H) + 'px';
  }
  if (E.choque && t >= E.choque.t) {
    const ea = estados[E.choque.id], eb = estados[E.choque.con] || ea;
    let bx = eb.x, by = eb.y; if (eb.rem && Math.hypot(eb.rem[0] - ea.x, eb.rem[1] - ea.y) < Math.hypot(bx - ea.x, by - ea.y)) { bx = eb.rem[0]; by = eb.rem[1]; }
    v3.set((ea.x + bx) / 2, 2.2, -(ea.y + by) / 2).project(cam);
    golpe.style.display = v3.z < 1 ? 'block' : 'none'; golpe.style.left = ((v3.x + 1) / 2 * W) + 'px'; golpe.style.top = ((1 - v3.y) / 2 * H) + 'px';
  } else golpe.style.display = 'none';

  pintaUI(estados, aSel);
}

// ---------- Interfaz ----------
let ultRot = null, ultVe = '', ultReloj = '';
function pintaUI(estados, aSel) {
  const sim = E.sim, t = E.t;
  let r = E.rotulos[0]; for (const x of E.rotulos) if (x.t <= t + 1e-6) r = x;
  if (r !== ultRot) { ultRot = r; $('#rotulo').textContent = r.txt; $('#rotulo').className = r.mal ? 'mal' : ''; }
  const rel = t.toFixed(1).replace('.', ',') + ' / ' + sim.dur.toFixed(1).replace('.', ',') + ' s';
  if (rel !== ultReloj) { ultReloj = rel; $('#reloj').textContent = rel; if (document.activeElement !== $('#barra') || E.play) $('#barra').value = Math.round(t / sim.dur * 1000); }
  $('#bPlay').textContent = E.play ? '⏸' : '▶';
  // lista "qué ve"
  let h = '';
  const estadoTxt = e => `${Math.round(Math.abs(e.v) * 3.6)} km/h` + (e.inter === 'izq' ? ' · intermitente izq.' : e.inter === 'der' ? ' · intermitente der.' : e.inter === 'emerg' ? ' · emergencia' : '') + (e.freno && !e.chocado ? ' · frena' : '');
  h += `<div class="nota"><b>${aSel.d.nombre}</b> (${TIPOS[aSel.d.tipo].nombre.toLowerCase()}): ${estadoTxt(estados[aSel.d.id])}</div>`;
  if (E.zonas) {
    if (sim.actores.length > 1) h += `<div class="nota">Lo que ve el conductor de ${aSel.d.nombre}:</div>`;
    for (const a of sim.actores) if (a !== aSel && veh[a.d.id].ve) { const z = veh[a.d.id].ve; h += `<div class="ve"><b>a ${a.d.nombre}</b><span class="q ${z.z}">${z.txt}</span></div>`; }
    if (sim.actores.length > 1) h += `<div class="nota">Cómo ven los demás a ${aSel.d.nombre}:</div>`;
    for (const a of sim.actores) if (a !== aSel) { const z = comoVe(a, estados[a.d.id], aSel, estados[aSel.d.id], estados); h += `<div class="ve"><b>${a.d.nombre}</b><span class="q ${z.z}">${z.txt}</span></div>`; }
  }
  if (h !== ultVe) { ultVe = h; $('#queVe').innerHTML = h; }
}
function marcaBotones() {
  document.querySelectorAll('#modos button').forEach(b => b.classList.toggle('on', b.dataset.m === E.modo));
  document.querySelectorAll('#ambiente button').forEach(b => b.classList.toggle('on', b.dataset.a === E.amb));
  document.querySelectorAll('#calidad button').forEach(b => b.classList.toggle('on', b.dataset.q === String(E.calidad)));
  document.querySelectorAll('#luces button').forEach(b => b.classList.toggle('on', b.dataset.l === 'auto' ? E.luces.auto : (!E.luces.auto && E.luces[b.dataset.l])));
  document.querySelectorAll('#prueba button').forEach(b => b.classList.toggle('on', !!E.prueba[b.dataset.p]));
  document.querySelectorAll('#chips button').forEach(b => b.classList.toggle('on', b.dataset.id === E.sel));
}
function montaChips() {
  $('#chips').innerHTML = E.sim.actores.map(a => `<button class="chip" data-id="${a.d.id}"><i class="punto" style="background:${hex(a.d.color)}"></i>${a.d.nombre} · ${TIPOS[a.d.tipo].nombre.toLowerCase()}</button>`).join('');
  document.querySelectorAll('#chips button').forEach(b => b.onclick = () => elige(b.dataset.id));
}
function montaResultado() {
  const ch = !!E.choque, fr = E.sim.eventos.some(e => e.tipo === 'frenazo');
  const R = $('#resultado'); R.className = ch ? 'mal' : 'ok';
  R.textContent = ch ? 'Acaba en golpe' : fr ? 'Sin golpe, con frenazo' : 'Sin golpe';
  const M = $('#marcas'); M.innerHTML = '';
  for (const r of E.rotulos) if (r.t > 0) { const i = document.createElement('i'); i.style.left = (r.t / E.sim.dur * 100) + '%'; if (r.mal && E.choque && Math.abs(r.t - E.choque.t) < 0.01) i.className = 'choque'; M.appendChild(i); }
}
function montaDesfases() {
  $('#desfases').innerHTML = E.sim.actores.map(a => `<div class="desf"><span><i class="punto" style="background:${hex(a.d.color)}"></i> ${a.d.id}</span><input type="range" min="-4" max="4" step="0.1" value="${-(E.desf[a.d.id] || 0)}" data-id="${a.d.id}"><span data-v="${a.d.id}"></span></div>`).join('');
  const pon = () => document.querySelectorAll('#desfases [data-v]').forEach(s => { const d = -(E.desf[s.dataset.v] || 0); s.textContent = d === 0 ? 'previsto' : Math.abs(d).toFixed(1).replace('.', ',') + (d > 0 ? ' s antes' : ' s después'); });
  document.querySelectorAll('#desfases input').forEach(i => i.oninput = () => { E.desf[i.dataset.id] = -(+i.value) || 0; calcula(); montaResultado(); pon(); ultRot = null; });
  pon();
}
function montaUI() {
  $('#selEscena').value = E.esc.id;
  $('#variantes').innerHTML = E.esc.variantes.map((v, i) => `<button class="var ${v.ok ? 'ok' : 'mal'} ${i === E.iVar ? 'on' : ''}" data-i="${i}">${v.n}</button>`).join('');
  document.querySelectorAll('#variantes button').forEach(b => b.onclick = () => { montaEscena(E.esc.id, +b.dataset.i); });
  $('#norma').innerHTML = `<b>${E.esc.titulo}</b><br>Norma: ${E.esc.norma}.<br>De dónde sale: ${E.esc.fuente}.<br><br>Pendiente de revisar por un profesor de autoescuela antes de enseñarlo a alumnos.`;
  montaChips(); montaDesfases(); montaResultado(); marcaBotones(); ultRot = null; ultVe = '';
}

$('#selEscena').innerHTML = ESCENAS.map(e => `<option value="${e.id}">${e.id} · ${e.titulo}</option>`).join('');
$('#selEscena').onchange = e => montaEscena(e.target.value, 0);
document.querySelectorAll('#modos button').forEach(b => b.onclick = () => ponModo(b.dataset.m, true));
document.querySelectorAll('#ambiente button').forEach(b => b.onclick = () => ponAmbiente(b.dataset.a));
// Calidad de imagen: nivel 2 alta, 1 media, 0 baja; la nitidez (píxeles por punto de pantalla) baja con el nivel.
const prMax = () => Math.min(devicePixelRatio, E.nivel >= 2 ? 2 : E.nivel === 1 ? 1.5 : 1);
function ponNivel(n) { if (n !== E.nivel) { E.nivel = n; amb.calidad(n); } E.pr = prMax(); ajusta(); }
function ponCalidad(q) { E.calidad = q; ponNivel(q === 'auto' ? (TELEFONO ? 1 : 2) : +q); fluidez.espera = 180; marcaBotones(); }
document.querySelectorAll('#calidad button').forEach(b => b.onclick = () => ponCalidad(b.dataset.q));
document.querySelectorAll('#luces button').forEach(b => b.onclick = () => {
  const k = b.dataset.l;
  if (k === 'auto') E.luces.auto = !E.luces.auto;
  else { if (E.luces.auto) { E.luces.auto = false; Object.assign(E.luces, { pos: false, cruce: false, carretera: false, nieblaDel: false, nieblaTras: false }); } E.luces[k] = !E.luces[k]; }
  marcaBotones();
});
document.querySelectorAll('#prueba button').forEach(b => b.onclick = () => { E.prueba[b.dataset.p] = !E.prueba[b.dataset.p]; marcaBotones(); });
document.querySelectorAll('#mira button').forEach(b => b.onclick = () => { E.yaw = +b.dataset.y; E.pitch = -4; });
$('#giraCon').onchange = e => { E.giraCon = e.target.checked; };
$('#verZonas').onchange = e => { E.zonas = e.target.checked; ultVe = ''; };
$('#verRutas').onchange = e => { E.rutas = e.target.checked; };
$('#verNombres').onchange = e => { E.nombres = e.target.checked; };
$('#desfCero').onclick = () => { E.desf = {}; calcula(); montaDesfases(); montaResultado(); ultRot = null; };
$('#pliega').onclick = () => { const c = $('#panel').classList.toggle('cerrado'); $('#pliega').textContent = c ? '‹' : '›'; };
if (innerWidth <= 760 || innerHeight <= 480) $('#pliega').onclick();   // en un teléfono el panel taparía la escena: empieza plegado
$('#bPlay').onclick = () => { if (!E.play && E.t >= E.sim.dur - 0.05) E.t = 0; E.play = !E.play; };
$('#bIni').onclick = () => { E.t = 0; E.play = false; };
$('#bAtr').onclick = () => { E.play = false; E.t = Math.max(0, E.t - 0.5); };
$('#bDel').onclick = () => { E.play = false; E.t = Math.min(E.sim.dur, E.t + 0.5); };
$('#barra').oninput = e => { E.play = false; E.t = +e.target.value / 1000 * E.sim.dur; };
$('#velo').onchange = e => { E.vel = +e.target.value; };
addEventListener('keydown', e => {
  if (e.target.tagName === 'SELECT' || e.target.type === 'text') return;
  if (e.code === 'Space') { e.preventDefault(); $('#bPlay').onclick(); }
  if (e.code === 'ArrowLeft') $('#bAtr').onclick();
  if (e.code === 'ArrowRight') $('#bDel').onclick();
});

// Ratón: pinchar un vehículo lo elige; desde dentro, arrastrar gira la cabeza y la rueda acerca.
const lienzo = renderer.domElement, rayo = new THREE.Raycaster(); let abajo = null;
lienzo.addEventListener('pointerdown', e => { vuelo = null; abajo = { x: e.clientX, y: e.clientY, yaw: E.yaw, pitch: E.pitch, movido: false }; });
addEventListener('pointermove', e => {
  if (!abajo) return;
  const dx = e.clientX - abajo.x, dy = e.clientY - abajo.y; if (Math.abs(dx) + Math.abs(dy) > 5) abajo.movido = true;
  if (E.modo === 'dentro') { E.yaw = Math.max(-175, Math.min(175, abajo.yaw + dx * 0.22)); E.pitch = Math.max(-45, Math.min(35, abajo.pitch + dy * 0.16)); }
});
addEventListener('pointerup', e => {
  if (abajo && !abajo.movido && e.target === lienzo) {
    rayo.setFromCamera(new THREE.Vector2(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1), cam);
    const cosas = []; for (const o of Object.values(veh)) { cosas.push(o.v.grupo); if (o.v.remolque) cosas.push(o.v.remolque); }
    const h = rayo.intersectObjects(cosas, true).find(x => x.object.isMesh && x.object.userData.actor);
    if (h && !(E.modo === 'dentro' && h.object.userData.actor === E.sel)) elige(h.object.userData.actor);
  }
  abajo = null;
});
lienzo.addEventListener('wheel', e => { vuelo = null; if (E.modo !== 'dentro') return; e.preventDefault(); E.fovDentro = Math.max(35, Math.min(95, E.fovDentro + Math.sign(e.deltaY) * 4)); cam.fov = E.fovDentro; cam.updateProjectionMatrix(); }, { passive: false });

function ajusta() { renderer.setPixelRatio(E.pr); renderer.setSize(innerWidth, innerHeight); amb.tamano(innerWidth, innerHeight, E.pr); cam.aspect = innerWidth / innerHeight; pinta.corr = -1; cam.clearViewOffset(); cam.updateProjectionMatrix(); }
addEventListener('resize', ajusta); ajusta();

// ---------- Arranque ----------
if (VEH.precarga && !PAR.has('maqueta')) VEH.precarga();
ponAmbiente(PAR.get('amb') || 'dia');
montaEscena(PAR.get('e') || 'G-01', +(PAR.get('v') || 0));
if (PAR.get('sel')) E.sel = PAR.get('sel');
ponModo(PAR.get('modo') || 'libre', true, true);
if (PAR.get('cal')) ponCalidad(PAR.get('cal'));
else if (TELEFONO) { amb.calidad(1); E.pr = prMax(); ajusta(); }
if (PAR.get('t')) E.t = Math.min(E.sim.dur, +PAR.get('t'));
if (PAR.get('yaw')) E.yaw = +PAR.get('yaw');
if (PAR.has('rutas')) { E.rutas = true; $('#verRutas').checked = true; }
montaChips(); marcaBotones();

// Fluidez: se mide el tiempo por fotograma y, en calidad automática, si va justo se baja primero la nitidez y luego el nivel.
let antes = performance.now();
function bucle(ahora) {
  const real = ahora - antes, dt = Math.min(0.1, real / 1000); antes = ahora; pinta.dt = dt;
  if (real < 250 && !document.hidden) fluidez.ms += (real - fluidez.ms) * 0.04;
  if (E.calidad === 'auto' && --fluidez.espera < 0 && fluidez.ms > 25 && !document.hidden) {
    if (E.pr > 1) { E.pr = Math.max(1, E.pr - 0.25); ajusta(); } else if (E.nivel > 0) ponNivel(E.nivel - 1);
    fluidez.espera = 150;
  }
  if (E.play) { E.t += dt * E.vel; if (E.t >= E.sim.dur) { E.t = E.sim.dur; E.play = false; } }
  pinta();
  requestAnimationFrame(bucle);
}
requestAnimationFrame(bucle);
// ---------- Manejo desde fuera (el mando del móvil): mover la cámara sin ratón ----------
const lim = (x, a, b) => Math.max(a, Math.min(b, x)), esf = new THREE.Spherical();
const manejo = {
  // dx, dy: lo arrastrado, en fracciones del ancho de la zona táctil
  orbita(dx, dy) {
    vuelo = null;
    if (E.modo === 'dentro') { E.yaw = lim(E.yaw + dx * 150, -175, 175); E.pitch = lim(E.pitch + dy * 80, -45, 35); return; }
    if (E.modo === 'planta') return manejo.desplaza(dx, dy);
    vA.copy(cam.position).sub(ctl.target); esf.setFromVector3(vA);
    esf.theta -= dx * 4.2; esf.phi = lim(esf.phi - dy * 2.6, 0.06, ctl.maxPolarAngle);
    cam.position.copy(ctl.target).add(vA.setFromSpherical(esf));
  },
  zoom(f) {   // f > 1 acerca
    vuelo = null; f = lim(f, 0.5, 2);
    if (E.modo === 'dentro') { E.fovDentro = lim(E.fovDentro / f, 35, 95); cam.fov = E.fovDentro; cam.updateProjectionMatrix(); return; }
    vA.copy(cam.position).sub(ctl.target); const r = lim(vA.length() / f, ctl.minDistance, ctl.maxDistance);
    cam.position.copy(ctl.target).add(vA.setLength(r));
  },
  desplaza(dx, dy) {   // mueve la vista por el suelo
    if (E.modo === 'dentro') return; vuelo = null;
    const r = cam.position.distanceTo(ctl.target) * 1.1;
    cam.getWorldDirection(vA); vA.y = 0; if (vA.lengthSq() < 1e-6) vA.set(0, 0, -1); vA.normalize();
    vT.set(-vA.z, 0, vA.x);   // derecha de la cámara, sobre el suelo
    const m = vT.multiplyScalar(-dx * r).addScaledVector(vA, dy * r);
    cam.position.add(m); ctl.target.add(m);
  },
  ir(t) { E.play = false; E.t = lim(+t || 0, 0, E.sim.dur); },
  // La cámara como la lleva la bola del mando: giro (az), altura (pol, 0 = desde arriba) y distancia (r) alrededor de lo que mira.
  leeCam() {
    if (E.modo === 'dentro') { cam.getWorldDirection(vA); return { az: Math.atan2(-vA.x, -vA.z), pol: Math.acos(lim(-vA.y, -1, 1)), r: 5, tx: cam.position.x, tz: cam.position.z }; }
    const q = vuelo ? vuelo.q1 : ctl.target; vA.copy(vuelo ? vuelo.p1 : cam.position).sub(q); esf.setFromVector3(vA);
    return { az: esf.theta, pol: esf.phi, r: esf.radius, tx: q.x, tz: q.z };
  },
  camara(az, pol, r) {
    if (E.modo === 'dentro') return; vuelo = null;
    if (E.modo === 'planta' && pol > 0.12) { E.modo = 'libre'; ctl.enableRotate = true; marcaBotones(); }   // girar la vista desde arriba la convierte en vista libre, sin saltos
    esf.set(lim(r, ctl.minDistance, ctl.maxDistance), lim(pol, 0.02, ctl.maxPolarAngle), az);
    cam.position.copy(ctl.target).add(vA.setFromSpherical(esf));
  },
  // Dónde está ahora cada vehículo (y su remolque), para el plano del mando: sale de la simulación, no de lo pintado.
  posiciones() { const r3 = x => +x.toFixed(3); return E.sim.actores.map(a => { const e = estado(E.sim, a, E.t), q = [a.d.id, r3(e.x), r3(-e.y), r3(e.h)]; if (e.rem) q.push(r3(e.rem[0]), r3(-e.rem[1]), r3(e.rem[2])); return q; }); },
  // Frente del vehículo elegido, como giro de cámara: desde ahí se le ve de cara.
  frente() { const a = E.sim.actores.find(x => x.d.id === E.sel) || E.sim.actores[0], h = estado(E.sim, a, E.t).h; return Math.atan2(Math.cos(h), -Math.sin(h)); },
  // Vistas de la bola: de frente (F), trasera (T), derecha (D), izquierda (I) y desde arriba (A) del vehículo elegido.
  vista(eje) {
    if (E.modo === 'dentro') { const y = { F: 0, T: 150, D: -80, I: 80 }[eje]; if (y != null) manejo.mira(y); return; }
    const { v } = posActor(E.sel), f = manejo.frente(), c = manejo.leeCam();
    const az = f + ({ F: 0, T: Math.PI, D: -Math.PI / 2, I: Math.PI / 2, A: Math.PI }[eje] || 0), arriba = eje === 'A';
    if (E.modo === 'planta') { E.modo = 'libre'; ctl.enableRotate = true; marcaBotones(); }
    esf.set(arriba ? Math.max(c.r, 26) : lim(c.r, 9, 30), arriba ? 0.03 : 1.3, az);
    const q = new THREE.Vector3(v.x, 0.8, v.z); vuela(q.clone().add(vA.setFromSpherical(esf)), q, false); previo = null;
  },
  mira(y) { E.yaw = +y || 0; E.pitch = -4; },
};
// Para pruebas desde la consola.
window.visor = { E, pinta, ponModo, elige, montaEscena, ponAmbiente, ponCalidad, veh, cam, ctl, scene, renderer, amb, fluidez, THREE, manejo, ESCENAS, TIPOS, get suelo() { return suelo; } };
import('./enlace_mando.js?v=6').then(m => m.iniciaMando(window.visor)).catch(e => console.warn('Mando del móvil: no se pudo cargar', e));

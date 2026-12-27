// plantas.js — árboles, setos, matas y flores de hoja fina, para suelo.js, suelo_tramo.js y ciudad.js. Todo hecho por programa, con las hojas
// de la foto de Poly Haven (texturas/island_tree_02_leaves_diff_1k.jpg).
//
//   atlasPlantas(anis)          → Promise<{ tex, seto }>  (se hace una vez y vale para todas las escenas)
//   creaArbol(tipo, rng, nivel) → { tronco, copa, lado }  un árbol de pie en el origen: 'redondo' | 'chopo' | 'pino'. nivel: 0 de cerca (true vale por 0),
//                                 1 a media distancia (false), 2 de lejos, 'sombra' el que da la sombra
//   bosque(tipo, lista, M, op)  → siembra con todos los árboles de una clase, cada uno en la versión que pide su distancia (ver siembra)
//   siembra({ … })              → muchas copias de una planta con versiones de cerca, de media distancia y de lejos
//   geoMata(rng, fina, flor)    → mata de radio 1 y alto 1 (flor: 'roja' | 'amarilla' | 'blanca' | 'lila', o nada)
//   geoSeto(rng, L, an, al, n)  → seto recortado de L × an × al metros
//   sombreaHojas(mat), materialSombraCopas()
//   imagen(archivo), textura(archivo, srgb, anis)  → bajadas una sola vez y descodificadas sin parar la página
import * as THREE from 'three';

const TAU = Math.PI * 2, DIR = new URL('./texturas/', import.meta.url).href;
const V3 = (x, y, z) => new THREE.Vector3(x, y, z), ARRIBA = V3(0, 1, 0);
function azar(semilla) { let t = semilla >>> 0; return () => { t += 0x6D2B79F5; let r = Math.imul(t ^ (t >>> 15), 1 | t); r ^= r + Math.imul(r ^ (r >>> 7), 61 | r); return ((r ^ (r >>> 14)) >>> 0) / 4294967296; }; }
const lienzo = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

// ---------- texturas compartidas entre escenas ----------
const GUARDADO = new Map();
export function comun(clave, hace) { if (!GUARDADO.has(clave)) { const p = hace(); GUARDADO.set(clave, p); if (p && p.catch) p.catch(() => GUARDADO.delete(clave)); } return GUARDADO.get(clave); }
// La imagen se descodifica en otro hilo (createImageBitmap): con <img> la página se paraba unos 90 ms por cada textura de 2048.
export const imagen = (archivo, volteada = true) => comun('img|' + archivo + volteada, async () => {
  const b = await (await fetch(DIR + archivo)).blob();
  return createImageBitmap(b, { imageOrientation: volteada ? 'flipY' : 'none', premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
});
export const textura = (archivo, srgb, anis) => comun('tex|' + archivo + anis, async () => {
  const t = new THREE.Texture(await imagen(archivo)); t.flipY = false; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = anis; t.needsUpdate = true;
  return t;
});

// ---------- acumulador ----------
class Acu {
  constructor(col) { this.pos = []; this.nor = []; this.uv = []; this.idx = []; this.col = col ? [] : null; this.c = [1, 1, 1]; }
  get n() { return this.pos.length / 3; }
  v(x, y, z, nx, ny, nz, u, v) { this.pos.push(x, y, z); this.nor.push(nx, ny, nz); this.uv.push(u, v); if (this.col) this.col.push(...this.c); }
  suma(geo, m, uvDe) {
    if (m) geo.applyMatrix4(m); const P = geo.attributes.position, N = geo.attributes.normal, U = geo.attributes.uv, i0 = this.n;
    for (let i = 0; i < P.count; i++) this.v(P.getX(i), P.getY(i), P.getZ(i), N.getX(i), N.getY(i), N.getZ(i), ...uvDe(U.getX(i), U.getY(i)));
    if (geo.index) for (let i = 0; i < geo.index.count; i++) this.idx.push(i0 + geo.index.getX(i)); else for (let i = 0; i < P.count; i++) this.idx.push(i0 + i); geo.dispose();
  }
  geo() { const g = new THREE.BufferGeometry(), F = THREE.Float32BufferAttribute; g.setAttribute('position', new F(this.pos, 3)); g.setAttribute('normal', new F(this.nor, 3)); g.setAttribute('uv', new F(this.uv, 2)); if (this.col) g.setAttribute('color', new F(this.col, 3)); g.setIndex(this.idx); return g; }
}
function cil(A, a, b, r0, r1, seg) {
  const d = V3().subVectors(b, a), L = d.length(), m = new THREE.Matrix4().compose(V3().addVectors(a, b).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(ARRIBA, d.normalize()), V3(1, 1, 1));
  A.suma(new THREE.CylinderGeometry(r1, r0, L, seg, 1, true), m, (u, v) => [u * 2, v * L]);
}

// ---------- celdas del atlas (2048 × 1536; v hacia abajo, como lo lee DataTexture) ----------
const AW = 2048, AH = 1536, uvC = (x, y, w, h, e = 4) => [(x + e) / AW, (y + e) / AH, (x + w - e) / AW, (y + h - e) / AH];
// Hojas de árbol, agujas y hoja menuda van de cuatro en cuatro: dos ramilletes vistos de frente y dos ramas vistas de lado (el pie abajo, la punta arriba).
const cuatro = (x, y, w) => [uvC(x, y, w, w), uvC(x + w, y, w, w), uvC(x, y + w, w, w), uvC(x + w, y + w, w, w)];
const UV = { hoja: cuatro(0, 0, 512), aguja: cuatro(1024, 0, 512), menuda: cuatro(0, 1024, 256), prieta: uvC(512, 1024, 512, 512, 8), roja: uvC(1024, 1024, 256, 256), amarilla: uvC(1280, 1024, 256, 256), blanca: uvC(1024, 1280, 256, 256), lila: uvC(1280, 1280, 256, 256) };

// Tarjetas de hojas repartidas por un elipsoide. La normal se «hincha» hacia fuera: la copa se sombrea como un volumen. Por dentro y por abajo, más oscuras.
function follaje(A, rng, { n, c, r, lado, uv, soloArriba, dentro = 0.5, claro = 1 }) {
  const d = V3(), nr = V3(), t = V3(), b = V3(), p = V3(), q = V3(), esq = [[uv[0], uv[1]], [uv[2], uv[1]], [uv[2], uv[3]], [uv[0], uv[3]]];
  for (let i = 0; i < n; i++) {
    const th = rng() * TAU, ph = Math.acos(soloArriba ? rng() : 1 - 2 * rng()), rr = dentro + (1 - dentro) * Math.sqrt(rng());
    d.set(Math.sin(ph) * Math.cos(th), Math.cos(ph), Math.sin(ph) * Math.sin(th)); p.set(c[0] + d.x * r[0] * rr, c[1] + d.y * r[1] * rr, c[2] + d.z * r[2] * rr);
    nr.set(d.x + (rng() - 0.5) * 1.3, d.y * 0.7 + (rng() - 0.5) * 1.3 + 0.1, d.z + (rng() - 0.5) * 1.3).normalize(); if (nr.dot(d) < 0) nr.negate();
    t.set(rng() - 0.5, rng() - 0.5, rng() - 0.5).cross(nr); if (t.lengthSq() < 1e-6) t.set(1, 0, 0).cross(nr); t.normalize(); b.crossVectors(nr, t);
    const h = lado * (0.7 + 0.6 * rng()) / 2, i0 = A.n, g0 = rng() * 4 | 0, o = claro * (0.5 + 0.62 * Math.max(0, (rr - dentro) / (1 - dentro)) ** 1.3) * (0.86 + 0.24 * d.y) * (0.86 + 0.28 * rng()), m = rng() * 0.2;
    A.c = [o * (1 + m), o * (1 + m * 0.4), o * (1 - m)];
    for (let e = 0; e < 4; e++) {
      const st = e === 0 || e === 3 ? -1 : 1, sb = e < 2 ? -1 : 1, u = esq[(e + g0) % 4]; q.copy(p).addScaledVector(t, st * h).addScaledVector(b, sb * h);
      const nx = (q.x - c[0]) / r[0], ny = (q.y - c[1]) / r[1] + 0.25, nz = (q.z - c[2]) / r[2], L = Math.hypot(nx, ny, nz) || 1;
      A.v(q.x, q.y, q.z, nx / L * 0.75 + nr.x * 0.25, ny / L * 0.75 + nr.y * 0.25, nz / L * 0.75 + nr.z * 0.25, u[0], u[1]);
    }
    A.idx.push(i0, i0 + 1, i0 + 2, i0, i0 + 2, i0 + 3);
  }
}

// Una tarjeta de hojas: centro p, eje «arriba» b y normal n (perpendiculares), medio lado h. La normal con la que se sombrea es nor(q).
function tarjeta(A, p, b, n, h, uv, giros, nor) {
  const t = V3().crossVectors(b, n), i0 = A.n, q = V3(), E = [[-1, -1, uv[0], uv[3]], [1, -1, uv[2], uv[3]], [1, 1, uv[2], uv[1]], [-1, 1, uv[0], uv[1]]];
  for (let e = 0; e < 4; e++) { const [st, sb] = E[e], u = E[(e + giros) % 4]; q.copy(p).addScaledVector(t, st * h).addScaledVector(b, sb * h); const m = nor(q); A.v(q.x, q.y, q.z, m.x, m.y, m.z, u[2], u[3]); }
  A.idx.push(i0, i0 + 1, i0 + 2, i0, i0 + 2, i0 + 3);
}
const alAzar = (rng, v) => { do v.set(rng() * 2 - 1, rng() * 2 - 1, rng() * 2 - 1); while (v.lengthSq() > 1 || v.lengthSq() < 0.01); return v.normalize(); };
// La copa: puñados de hojas al final de las ramas, sin repartirlos por igual, con entrantes por los que se ve el cielo. En cada puñado, unas tarjetas
// miran a cualquier lado y otras son ramas que asoman hacia fuera: son las que rompen la silueta. Los puñados salen siempre en el mismo sitio, así
// que la versión de lejos y la que da la sombra tienen la misma forma que la de cerca.
// c, r: centro y radios. suelo: hasta dónde baja (−1 … 1). bultos: lo irregular que es. nivel: ver creaArbol.
const TUPE = { 0: { paso: 1, k: 7, lado: 1 }, 1: { paso: 2, k: 4, lado: 1.75 }, 2: { paso: 4, k: 4, lado: 2.5 }, sombra: { paso: 2, k: 3, lado: 1.8 } };
function copa(A, rng, { n, c, r, suelo = -0.6, bultos = 0.25, gordo = 0.7, lado = 0.92, uv, claro = 1, nivel = 0 }) {
  const B = []; for (let i = 0; i < 11; i++) B.push([alAzar(rng, V3()), (i % 3 === 2 ? -1.25 : 0.8) * bultos * (0.55 + 0.6 * rng()), 4 + rng() * 6]);
  const radio = d => { let s = 1; for (const [e, a, k] of B) s += a * Math.exp(k * (d.dot(e) - 1)); return s; };
  const P = []; for (let i = 0; i < n; i++) {      // espiral de Fibonacci con vaivén: cubre sin hacer dibujo
    const y = 1 - (i + 0.5) / n * (1 - suelo), a = i * 2.39996 + (rng() - 0.5) * 0.9, d = V3(Math.cos(a) * Math.sqrt(1 - y * y), y + (rng() - 0.5) * 0.12, Math.sin(a) * Math.sqrt(1 - y * y)).normalize(), dentro = i % 5 === 4, f = dentro ? 0.35 + rng() * 0.2 : (0.74 + rng() * 0.2) * radio(d);
    P.push({ d, f, p: V3(c[0] + d.x * r[0] * f, c[1] + d.y * r[1] * f, c[2] + d.z * r[2] * f), o: rng(), s: 0.85 + rng() * 0.35 });
  }
  const T = TUPE[nivel], e = V3(), p = V3(), b = V3(), nr = V3(), m = V3();
  for (let i = 0; i < n; i += T.paso) {
    const g = P[i], az = azar(i * 7919 + 13), R = gordo * g.s * (T.paso > 1 ? 1.12 : 1);
    for (let j = 0; j < T.k; j++) {
      alAzar(az, e).addScaledVector(g.d, 0.55).normalize(); const asoma = j % 2 === 1; p.copy(g.p).addScaledVector(e, R * (asoma ? 0.55 + 0.35 * az() : 0.25 + 0.55 * az()));
      if (asoma) { b.copy(g.d).multiplyScalar(0.9).addScaledVector(alAzar(az, m), 0.65).addScaledVector(ARRIBA, 0.1).normalize(); alAzar(az, nr); nr.addScaledVector(b, -nr.dot(b)); }
      else { alAzar(az, nr).addScaledVector(g.d, 0.35).normalize(); alAzar(az, b).addScaledVector(nr, -b.dot(nr)); }
      nr.normalize(); b.normalize();
      const fuera = Math.min(1, V3((p.x - c[0]) / r[0], (p.y - c[1]) / r[1], (p.z - c[2]) / r[2]).length()), o = claro * (0.34 + 0.78 * fuera ** 2) * (0.8 + 0.24 * g.d.y) * (0.84 + 0.32 * az()) * (0.9 + 0.22 * g.o), w = (az() - 0.35) * 0.3;
      A.c = [o * (1 + w), o * (1 + w * 0.25), o * (1 - w)];
      const E = e.clone(), N = nr.clone(); if (N.dot(g.d) < 0) N.negate();
      tarjeta(A, p, b, nr, lado * T.lado * (0.8 + 0.4 * az()) / 2, uv[asoma ? 2 + (az() * 2 | 0) : az() * 2 | 0], asoma ? 0 : az() * 4 | 0, q => m.set((q.x - c[0]) / r[0], (q.y - c[1]) / r[1] + 0.2, (q.z - c[2]) / r[2]).normalize().multiplyScalar(0.42).addScaledVector(E, 0.42).addScaledVector(N, 0.3).normalize());
    }
  }
  return P;
}
export function creaArbol(tipo, rng, nivel = 1) {
  if (nivel === true) nivel = 0; else if (nivel === false) nivel = 1;
  const T = new Acu(), H = new Acu(true), fino = nivel === 0, S = fino ? [8, 5, 3] : nivel === 1 ? [5, 3, 0] : nivel === 'sombra' ? [4, 3, 0] : [4, 0, 0], rama = (a, b, r0, r1, s = S[0]) => { if (s) cil(T, a, b, r0, r1, s); }; let lado = 10;
  // ramas: del tronco a los puñados, en dos tramos (el segundo se abre)
  const ramas = (c0, P, cuantas, gr, sube = 0.35) => { for (let i = 0; i < cuantas; i++) { const q = P[Math.floor((i + 0.5) * P.length / cuantas)], m = c0.clone().lerp(q.p, 0.45); m.y += sube; rama(c0, m, gr, gr * 0.6, S[1]); rama(m, q.p, gr * 0.6, gr * 0.22, S[1]); if (fino) for (const k of [1, 3]) { const z = P[(Math.floor((i + 0.5) * P.length / cuantas) + k * 5) % P.length]; if (z.p.distanceTo(m) < 2.3) rama(m, z.p, gr * 0.36, gr * 0.12, S[2]); } } };
  if (tipo === 'redondo') {          // frondosa de copa redonda (plátano, morera…), unos 8,5 m
    const c0 = V3(0.1, 3.3, 0.05), P = copa(H, rng, { n: 80, c: [0, 5.75, 0], r: [2.95, 2.5, 2.95], suelo: -0.62, bultos: 0.2, gordo: 0.85, uv: UV.hoja, nivel });
    if (fino) rama(V3(0, -0.3, 0), V3(0.01, 0.35, 0), 0.33, 0.235); rama(V3(0.01, fino ? 0.35 : -0.3, 0), V3(0.06, 1.7, 0.02), 0.235, 0.18); rama(V3(0.06, 1.7, 0.02), c0, 0.18, 0.15); ramas(c0, P, fino ? 9 : 5, 0.11); lado = 9.4;
  } else if (tipo === 'chopo') {     // chopo de copa estrecha, unos 14 m
    rama(V3(0, -0.3, 0), V3(0.05, 4.2, 0), 0.24, 0.16); rama(V3(0.05, 4.2, 0), V3(0, 12.4, 0.05), 0.16, 0.03);
    copa(H, rng, { n: 58, c: [0, 8.1, 0], r: [1.35, 5.5, 1.35], suelo: -0.95, bultos: 0.2, gordo: 0.6, lado: 0.95, uv: UV.hoja, nivel }); lado = 14.6;
  } else {                           // pino piñonero: tronco largo y copa en parasol, unos 10 m
    const c0 = V3(0.35, 6.3, 0.1); rama(V3(0, -0.3, 0), V3(0.2, 3.2, 0.05), 0.26, 0.2); rama(V3(0.2, 3.2, 0.05), c0, 0.2, 0.15);
    const P = copa(H, rng, { n: 72, c: [0.2, 8.1, 0], r: [3.5, 1.4, 3.5], suelo: -0.4, bultos: 0.15, gordo: 0.8, lado: 1.02, uv: UV.aguja, nivel }); ramas(c0, P, fino ? 10 : 6, 0.1, 0.1); lado = 10.6;
  }
  return { tronco: T.geo(), copa: H.geo(), lado };
}

// ---------- muchas copias de una planta, cada una en la versión que toca ----------
// lista: [{ m: Matrix4, c: [r, g, b] | null, sombra: bool }]. piezas: [{ nombre, mat, geos: [cerca, media, lejos], sombra: geometría | null, prof: material de profundidad }].
// hasta: [metros de la versión de cerca, metros de la de media]. En calidad media (scene.userData.nivel, lo pone ambiente.js) se acortan.
// Los sitios se guardan en una malla que no se dibuja, con el nombre de la pieza: la lee app.js para que la cámara no se ponga detrás de un árbol, y
// suelo_tramo.js la sube en las cuestas. pon(i, matriz) mueve una copia (ciudad.js hunde las que estorban).
const vista = { cams: new Map(), sol: null }, SIN_DIBUJO = new THREE.MeshBasicMaterial();
function anotaVista(r, escena, cam) { if (cam.isPerspectiveCamera) { let v = vista.cams.get(cam); if (!v) { vista.cams.set(cam, v = { cam, p: V3(), d: V3(), d0: V3(), ya: 0, f: 1, a: 0, nivel: 2, sol: null }); vista.nueva++; } v.ya = performance.now(); v.nivel = escena.userData.nivel ?? 2; v.sol = escena.userData.sol || null; } }
vista.nueva = 0;
// dónde está ahora cada cámara, hacia dónde mira y cuánto abarca (medio ángulo de esquina a esquina)
function pontePuesto(v) { const c = v.cam; if (!c.parent) { v.p.copy(c.position); v.d.set(0, 0, -1).applyQuaternion(c.quaternion); } else { v.p.setFromMatrixPosition(c.matrixWorld); v.d.set(0, 0, -1).transformDirection(c.matrixWorld); } const t = Math.tan(c.fov * Math.PI / 360); v.f = t / 0.4663; v.a = Math.atan(t * Math.hypot(1, c.aspect)) + 0.2; }
export function siembra({ nombre, lista, piezas, hasta = [34, 80], media = 0.4 }) {
  const gr = new THREE.Group(), N = lista.length, m = new THREE.Matrix4(), col = new THREE.Color(), nv = new Uint8Array(N).fill(9), sitio = V3(); gr.name = nombre;
  const nada = () => {}, hazla = (geo, mat, n, nom) => { const o = new THREE.InstancedMesh(geo, mat, n); o.name = nom; o.raycast = nada; o.frustumCulled = false; return o; };
  const L = piezas.map(p => {
    const reg = hazla(p.sombra || p.geos[p.geos.length - 1], SIN_DIBUJO, N, p.nombre), color = lista[0].c && p.color !== false; reg.visible = false; lista.forEach((a, i) => reg.setMatrixAt(i, a.m)); gr.add(reg);
    const vs = p.geos.map((g, k) => { const o = hazla(g, p.mat, N, 'planta-' + k); o.count = 0; o.receiveShadow = true; o.castShadow = false; o.userData.subido = true; if (color) o.setColorAt(0, col.setRGB(1, 1, 1)); gr.add(o); return o; });
    vs[0].onBeforeRender = anotaVista;
    let so = null; if (p.sombra) { so = hazla(p.sombra, p.mat, N, 'planta-sombra'); so.castShadow = true; so.userData.subido = true; if (color) so.setColorAt(0, col.setRGB(1, 1, 1)); if (p.prof) so.customDepthMaterial = p.prof; let n = 0; so.count = 0; so.onBeforeShadow = () => { so.count = so.userData.n || 0; }; so.onAfterShadow = () => { so.count = 0; }; gr.add(so); }
    return { reg, vs, so, color };
  });
  const cols = lista.map(a => a.c), sitios = new Float32Array(N * 3); let sucia = true, ver = -1, nueva = -1, hubo = -1, puestos = [], nivelA = -1, f0 = [1e9, 0, 0];
  function paso() {
    const ahora = performance.now(), r0 = L[0].reg.instanceMatrix; let v0 = null; const ojos = []; for (const [c, v] of vista.cams) if (ahora - v.ya > 1500) vista.cams.delete(c); else { pontePuesto(v); ojos.push(v); if (!v0 || v.f > v0.f) v0 = v; }
    const nivel = v0 ? v0.nivel : 2, S = v0 && v0.sol, foco = S ? S.target.position : null, medio = S ? S.shadow.camera.right : 105;
    if (!sucia && r0.version === ver && nivel === nivelA && nueva === vista.nueva && ojos.length === hubo && ojos.every((v, i) => puestos[i].p.distanceTo(v.p) < 1.2 && puestos[i].d.dot(v.d) > 0.995 && Math.abs(puestos[i].a - v.a) < 0.05) && (!foco || (Math.abs(foco.x - f0[0]) < 0.5 && Math.abs(foco.z - f0[1]) < 0.5 && f0[2] === medio))) return;
    sucia = false; ver = r0.version; nivelA = nivel; nueva = vista.nueva; hubo = ojos.length; ojos.forEach((v, i) => { const q = puestos[i] || (puestos[i] = { p: V3(), d: V3() }); q.p.copy(v.p); q.d.copy(v.d); q.a = v.a; }); if (foco) f0 = [foco.x, foco.z, medio]; const k = nivel >= 2 ? 1 : media, n = [0, 0, 0], total = L[0].vs.length; let ns = 0; const orden = [];
    const E = r0.array; for (let i = 0; i < N; i++) {
      const o = i * 16; if (Math.abs(E[o + 5]) < 0.01) { nv[i] = 9; continue; }      // hundido
      let d = 1e9, seVe = !ojos.length; for (const v of ojos) { const l = sitio.set(E[o + 12], E[o + 13] + 3 * Math.abs(E[o + 5]), E[o + 14]).sub(v.p).length(); d = Math.min(d, l * v.f); if (!seVe && (l < 16 || Math.acos(Math.max(-1, Math.min(1, sitio.dot(v.d) / l))) < v.a + 8 / l)) seVe = true; } if (!ojos.length) d = 50;
      const ya = nv[i], c = total - 1; let q = nivel < 2 && c > 0 ? 1 : 0; while (q < c && d > hasta[q] * k * (ya <= q ? 1.08 : 1)) q++; nv[i] = q;      // 8 % de margen: en el límite no salta de una a otra
      if (seVe) { for (const p of L) { p.vs[q].instanceMatrix.array.set(p.reg.instanceMatrix.array.subarray(o, o + 16), n[q] * 16); if (p.color) p.vs[q].instanceColor.setXYZ(n[q], ...cols[i]); } n[q]++; }
      if (lista[i].sombra && (!foco || (Math.abs(E[o + 12] - foco.x) < medio * 1.35 + 12 && Math.abs(E[o + 14] - foco.z) < medio * 1.35 + 12)) && (nivel >= 2 || d < 45)) { for (const p of L) if (p.so) p.so.instanceMatrix.array.set(p.reg.instanceMatrix.array.subarray(o, o + 16), ns * 16); ns++; }
    }
    for (const p of L) { p.vs.forEach((o, q) => { o.count = n[q]; o.instanceMatrix.needsUpdate = true; if (o.instanceColor) o.instanceColor.needsUpdate = true; }); if (p.so) { p.so.userData.n = ns; p.so.instanceMatrix.needsUpdate = true; } }
  }
  const base = gr.updateMatrixWorld; gr.updateMatrixWorld = function (f) { paso(); base.call(this, f); };
  return { grupo: gr, pon(i, mt) { for (const p of L) { p.reg.setMatrixAt(i, mt); p.reg.instanceMatrix.needsUpdate = true; } sucia = true; } };
}
const especie = (t, nivel) => comun('arbol|' + t + nivel, () => creaArbol(t, azar(31 + t.length), nivel));
// M: { corteza, hojas, sombraCopas }. lista: como en siembra. op: { nombre, hasta }
export function bosque(tipo, lista, M, op = {}) {
  const E = [0, 1, 2].map(k => especie(tipo, k)), so = especie(tipo, 'sombra'), n = op.nombre || tipo, nom = p => n === 'ciudad' ? 'ciudad-' + p : p + '-' + n;      // app.js distingue por el nombre los de la ciudad
  return siembra({ nombre: 'arboles-' + n, lista, hasta: op.hasta, piezas: [{ nombre: nom('copas'), mat: M.hojas, geos: E.map(e => e.copa), sombra: so.copa, prof: M.sombraCopas }, { nombre: nom('troncos'), mat: M.corteza, color: false, geos: E.map(e => e.tronco), sombra: so.tronco }] });
}
export const modeloArbol = tipo => especie(tipo, 0);      // para los carteles de los árboles lejanos: no hay que soltarlo
// Una mata de radio 1 y alto 1 (la escala de cada una es su tamaño en metros). Dentro lleva un bulto oscuro: no se transparenta.
export function geoMata(rng, fina, flor) {
  const A = new Acu(true); A.c = [0.3, 0.33, 0.28]; const u = UV.prieta, e = V3(), b = V3(), nr = V3(), p = V3(), m = V3();
  A.suma(new THREE.SphereGeometry(0.66, 6, 2, 0, TAU, 0, Math.PI / 2), new THREE.Matrix4().makeScale(1, 0.86, 1), (a, b) => [u[0] + (u[2] - u[0]) * a, u[1] + (u[3] - u[1]) * b]);
  const n = fina ? 26 : 14, l = fina ? 0.62 : 0.86; for (let i = 0; i < n; i++) {
    const y = 1 - (i + 0.5) / n * 0.95, a = i * 2.39996 + (rng() - 0.5) * 0.7, asoma = i % 2 === 1; e.set(Math.cos(a) * Math.sqrt(1 - y * y), y, Math.sin(a) * Math.sqrt(1 - y * y)); const R = 0.62 + 0.2 * rng(); p.set(e.x * R, e.y * R * 0.92 + 0.08, e.z * R);
    if (asoma) { b.copy(e).addScaledVector(alAzar(rng, m), 0.5).addScaledVector(ARRIBA, 0.35).normalize(); alAzar(rng, nr).addScaledVector(e, 0.5); nr.addScaledVector(b, -nr.dot(b)); } else { alAzar(rng, nr).multiplyScalar(0.7).add(e).normalize(); alAzar(rng, b); b.addScaledVector(nr, -b.dot(nr)); }
    nr.normalize(); b.normalize(); const o = (0.62 + 0.5 * y) * (0.82 + 0.36 * rng()), w = rng() * 0.22; A.c = [o * (1 + w), o * (1 + w * 0.3), o * (1 - w)]; const E = e.clone(), N = nr.clone(); if (N.dot(E) < 0) N.negate();
    tarjeta(A, p, b, nr, l * (0.8 + 0.4 * rng()) / 2, UV.menuda[(asoma ? 2 : 0) + (rng() * 2 | 0)], asoma ? 0 : rng() * 4 | 0, q => m.copy(E).multiplyScalar(0.7).addScaledVector(N, 0.35).addScaledVector(ARRIBA, 0.2).normalize());
  }
  if (flor) follaje(A, rng, { n: fina ? 10 : 6, c: [0, 0.16, 0], r: [0.86, 0.84, 0.86], lado: fina ? 0.42 : 0.6, uv: UV[flor], soloArriba: true, dentro: 0.94, claro: 1.35 });
  return A.geo();
}
// Seto recortado: caja de hoja prieta y, por encima, ramitas casi pegadas a las caras que le rompen el filo.
export function geoSeto(rng, L, an, al, n) {
  const A = new Acu(true), u = UV.prieta, P = 0.8, x = L / 2, z = an / 2, cara = (p, e1, e2, w, h, nr) => {      // a trozos de como mucho 0,8 m: cada uno, una celda del atlas
    const ni = Math.max(1, Math.round(w / P)), nj = Math.max(1, Math.round(h / P));
    for (let i = 0; i < ni; i++) for (let j = 0; j < nj; j++) { const o = A.n, f = Math.min(1, w / ni / P), g = Math.min(1, h / nj / P), v = 0.9 + rng() * 0.12;
      for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { const s = (i + a) / ni * w, t = (j + b) / nj * h, k = nr[1] ? 0.95 : 0.42 + 0.42 * t / h; A.c = [k * v, k, k * 0.9]; A.v(p[0] + e1[0] * s + e2[0] * t, p[1] + e1[1] * s + e2[1] * t, p[2] + e1[2] * s + e2[2] * t, nr[0], nr[1] + 0.25, nr[2], u[0] + (u[2] - u[0]) * a * f, u[1] + (u[3] - u[1]) * b * g); }
      A.idx.push(o, o + 1, o + 2, o, o + 2, o + 3); } };
  cara([-x, 0, z], [1, 0, 0], [0, 1, 0], L, al, [0, 0, 1]); cara([x, 0, -z], [-1, 0, 0], [0, 1, 0], L, al, [0, 0, -1]); cara([x, 0, z], [0, 0, -1], [0, 1, 0], an, al, [1, 0, 0]); cara([-x, 0, -z], [0, 0, 1], [0, 1, 0], an, al, [-1, 0, 0]); cara([-x, al, z], [1, 0, 0], [0, 0, -1], L, an, [0, 1, 0]);
  const e = V3(), f = V3(), nr = V3(), sup = [[L * an, 0], [L * al * 0.8, 1], [L * al * 0.8, -1]], tot = sup.reduce((a, s) => a + s[0], 0);
  for (let i = 0; i < n; i++) {
    let k = rng() * tot, c = 0; for (const s of sup) { if (k < s[0]) { c = s[1]; break; } k -= s[0]; }
    const m = UV.menuda[rng() * 4 | 0], h = 0.17 * (0.7 + rng() * 0.6), px = (rng() - 0.5) * L, py = c ? al * (0.2 + rng() * 0.8) : al + 0.005, pz = c ? c * (z + 0.005) : (rng() - 0.5) * an, giro = rng() * TAU, o = A.n;
    nr.set((rng() - 0.5) * 0.5, (c ? 0.1 : 1) + (rng() - 0.5) * 0.3, c + (rng() - 0.5) * 0.4).normalize(); e.set(Math.cos(giro), Math.sin(giro), 0.3).cross(nr).normalize(); f.crossVectors(nr, e);
    const q = (c ? 0.55 + 0.45 * py / al : 1.08) * (0.84 + rng() * 0.32), w = rng() * 0.14; A.c = [q * (1 + w), q, q * (1 - w)];
    for (const [a, b, r, s] of [[-1, -1, m[0], m[1]], [1, -1, m[2], m[1]], [1, 1, m[2], m[3]], [-1, 1, m[0], m[3]]]) A.v(px + (e.x * a + f.x * b) * h, Math.max(0.02, py + (e.y * a + f.y * b) * h), pz + (e.z * a + f.z * b) * h, nr.x * 0.5, c ? 0.3 : 1, c || nr.z * 0.5, r, s);
    A.idx.push(o, o + 1, o + 2, o, o + 2, o + 3);
  }
  return A.geo();
}

// ---------- el atlas ----------
// Uno solo para todas las calidades (con uno por calidad, el segundo encontraba ya cerrada la foto de las hojas y la calle salía sin árboles).
// Se pinta a ratos: de una sola vez paraba la página.
const pausa = () => new Promise(r => setTimeout(r, 0));
export const atlasPlantas = anis => comun('atlas', async () => {
  const img = await imagen('island_tree_02_leaves_diff_1k.jpg', false); const a = await pinta(img, azar(17)); img.close?.(); GUARDADO.delete('img|island_tree_02_leaves_diff_1k.jpgfalse');
  const t = new THREE.DataTexture(a.niveles[0].data, AW, AH, THREE.RGBAFormat); t.mipmaps = a.niveles; t.generateMipmaps = false; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = Math.min(4, anis); t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true;
  const s = new THREE.CanvasTexture(a.seto); s.colorSpace = THREE.SRGBColorSpace; s.wrapS = s.wrapT = THREE.RepeatWrapping; s.anisotropy = anis;
  return { tex: t, seto: s };
});
// Versiones reducidas de la imagen. Al reducir, la transparencia media se queda por debajo del corte y la copa se deshace de lejos (o, si se sube a
// ojo, se vuelve un bulto macizo): en cada tamaño y en cada celda se corrige para que tape justo lo mismo que de cerca.
const CORTE = 102, CELDAS = [];
for (const [x, y, w] of [[0, 0, 512], [1024, 0, 512], [0, 1024, 256]]) for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) CELDAS.push([x + i * w, y + j * w, w, w]);
for (const [x, y] of [[1024, 1024], [1280, 1024], [1024, 1280], [1280, 1280]]) CELDAS.push([x, y, 256, 256]);
async function reduce(datos) {
  const tapa = CELDAS.map(([X, Y, W, H]) => { let n = 0; for (let j = Y; j < Y + H; j++) for (let k = (j * AW + X) * 4 + 3, f = k + W * 4; k < f; k += 4) if (datos[k] >= CORTE) n++; return n / (W * H); }), N = [{ data: datos, width: AW, height: AH }]; let A = datos, w = AW, h = AH;
  while (w > 1 || h > 1) {
    const w2 = Math.max(1, w >> 1), h2 = Math.max(1, h >> 1), B = new Uint8Array(w2 * h2 * 4), dx = w > 1 ? 4 : 0, dy = h > 1 ? w * 4 : 0;
    for (let j = 0; j < h2; j++) for (let i = 0; i < w2; i++) { const a = ((h > 1 ? j * 2 : 0) * w + (w > 1 ? i * 2 : 0)) * 4, o = (j * w2 + i) * 4; for (let k = 0; k < 4; k++) B[o + k] = A[a + k] + A[a + dx + k] + A[a + dy + k] + A[a + dx + dy + k] + 2 >> 2; }
    const f = AW / w2, S = new Uint8Array(B); if (f <= 64) CELDAS.forEach(([X, Y, W, H], c) => {
      const x0 = X / f, y0 = Y / f, cw = W / f, ch = H / f, hs = new Uint32Array(256); for (let j = y0; j < y0 + ch; j++) for (let i = x0; i < x0 + cw; i++) hs[B[(j * w2 + i) * 4 + 3]]++;
      let q = 255, n = 0; const meta = tapa[c] * cw * ch; while (q > 8 && (n += hs[q]) < meta) q--; const s = CORTE / q; for (let j = y0; j < y0 + ch; j++) for (let i = x0; i < x0 + cw; i++) { const k = (j * w2 + i) * 4 + 3; S[k] = Math.min(255, B[k] * s); }
    });
    N.push({ data: S, width: w2, height: h2 }); A = B; w = w2; h = h2; if (w2 > 256) await pausa();
  }
  return N;
}
const CAJAS = [[15, 20, 135, 392], [168, 20, 178, 382], [368, 35, 128, 336], [528, 50, 138, 322], [710, 22, 127, 402], [18, 645, 168, 357], [222, 592, 140, 414], [432, 618, 144, 388]];
async function pinta(img, rng) {
  const c = lienzo(AW, AH), x = c.getContext('2d', { willReadFrequently: true });
  // las ocho hojas de la foto, recortadas del fondo negro y reducidas (a la medida a la que se van a usar: así no se pierden sus nervios), de la sombra al sol
  const f = lienzo(1024, 1024), xf = f.getContext('2d', { willReadFrequently: true }); xf.drawImage(img, 0, 0, 1024, 1024);
  const im = xf.getImageData(0, 0, 1024, 1024), d = im.data; for (let i = 0; i < d.length; i += 4) { const m = Math.max(d[i], d[i + 1], d[i + 2]); d[i + 3] = m < 16 ? 0 : Math.min(255, (m - 16) * 14); } xf.putImageData(im, 0, 0);
  const tinta = (col, modo = 'source-atop') => { const o = lienzo(1024, 1024), y = o.getContext('2d'); y.drawImage(f, 0, 0); y.globalCompositeOperation = modo; y.fillStyle = col; y.fillRect(0, 0, 1024, 1024); return o; };
  const osc = tinta('rgba(8,24,8,0.62)'), cla = tinta('rgba(188,208,62,0.2)'), sol = tinta('rgba(222,232,96,0.42)'), neg = tinta('rgba(6,14,4,1)'), TODAS = [c, f, osc, cla, sol, neg]; await pausa();
  const hoja = (px, py, ang, largo, src, gordo = 1) => { const [bx, by, bw, bh] = CAJAS[rng() * 8 | 0], an = largo * bw / bh * gordo; x.save(); x.translate(px, py); x.rotate(ang); if (src !== osc) { x.globalAlpha = 0.5; x.drawImage(neg, bx, by, bw, bh, -an / 2 + largo * 0.06, -largo * 0.96, an, largo); x.globalAlpha = 1; } x.drawImage(src, bx, by, bw, bh, -an / 2, -largo, an, largo); x.restore(); };
  const cual = pasada => { if (!pasada) return osc; const v = rng(); return v < 0.45 ? f : v < 0.78 ? cla : v < 0.92 ? sol : osc; };
  // una ramita con hojas a los dos lados, desde (px, py); LH: largo de la hoja
  const ramita = (px, py, dir, pasos, LH, vale, pasada, gordo) => {
    const P = []; x.strokeStyle = '#4a3b26'; x.lineWidth = Math.max(1.5, LH * 0.05); x.beginPath(); x.moveTo(px, py);
    for (let n = pasos; n > 0; n--) { px += Math.cos(dir) * LH * 0.42; py += Math.sin(dir) * LH * 0.42; dir += (rng() - 0.5) * 0.45; if (!vale(px, py)) break; x.lineTo(px, py); P.push([px, py, dir]); } x.stroke();
    for (const [qx, qy, dd] of P) for (const s of [-1, 1]) if (rng() < 0.9) hoja(qx, qy, dd + Math.PI / 2 + s * (0.55 + rng() * 0.75), LH * (0.65 + rng() * 0.55), cual(pasada), gordo);
    if (P.length) { const q = P[P.length - 1]; hoja(q[0], q[1], q[2] + Math.PI / 2, LH, cual(pasada), gordo); }
  };
  // ramillete visto de frente: ramitas sueltas que se abren desde cerca del centro, con huecos entre ellas y el borde desigual
  const ramillete = (X, Y, L, LH, ramas, gordo) => { const cx = X + L / 2, cy = Y + L / 2, tope = L / 2 - LH * 1.15, F = rng() * TAU, borde = a => tope * (0.74 + 0.17 * Math.sin(a * 3 + F) + 0.13 * Math.sin(a * 5 + F * 2.3)); x.save(); x.beginPath(); x.rect(X, Y, L, L); x.clip();
    for (let pasada = 0; pasada < 2; pasada++) for (let i = 0; i < ramas; i++) { const a = (i + rng()) / ramas * TAU, r0 = tope * 0.5 * rng(); ramita(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0, a + (rng() - 0.5) * 0.9, 12, LH, (u, v) => Math.hypot(u - cx, v - cy) < borde(Math.atan2(v - cy, u - cx)), pasada, gordo); } x.restore(); };
  // rama vista de lado: el pie abajo, en el centro; la punta arriba
  const deLado = (X, Y, L, LH, brazos, gordo) => { x.save(); x.beginPath(); x.rect(X, Y, L, L); x.clip(); const vale = (u, v) => u > X + LH && u < X + L - LH && v > Y + LH * 1.1 && v < Y + L, curva = (rng() - 0.5) * 0.35;
    for (let pasada = 0; pasada < 2; pasada++) for (let i = 0; i < brazos; i++) { const t = i / brazos, py = Y + L * (0.94 - 0.66 * t), px = X + L / 2 + curva * L * t, s = i % 2 ? 1 : -1; ramita(px, py, -Math.PI / 2 + s * (0.95 - 0.5 * t) + (rng() - 0.5) * 0.35, Math.round(L * (0.42 - 0.2 * t) / (LH * 0.42) * (0.7 + 0.5 * rng())), LH, vale, pasada, gordo); }
    ramita(X + L / 2, Y + L - 4, -Math.PI / 2 + curva, Math.round(L * 0.86 / (LH * 0.42)), LH, vale, 1, gordo); x.restore(); };
  ramillete(0, 0, 512, 50, 17, 1.15); ramillete(512, 0, 512, 46, 15, 1.15); await pausa(); deLado(0, 512, 512, 50, 11, 1.15); deLado(512, 512, 512, 46, 13, 1.15); await pausa();
  ramillete(0, 1024, 256, 34, 13, 1.3); ramillete(256, 1024, 256, 30, 14, 1.3); deLado(0, 1280, 256, 34, 9, 1.3); deLado(256, 1280, 256, 30, 10, 1.3); await pausa();      // hoja menuda (setos y matas)
  // agujas de pino: brochas en la punta de cada ramita
  x.lineCap = 'round'; const brocha = (px, py, dir, L, o) => { for (let a = 0; a < 44; a++) { const an = dir + (rng() + rng() - 1) * 1.5, l = L * (0.65 + rng() * 0.45), v = rng(); x.strokeStyle = `rgb(${(40 + v * 62) * o | 0},${(74 + v * 66) * o | 0},${(28 + v * 26) * o | 0})`; x.lineWidth = 1.5; x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(an) * l, py + Math.sin(an) * l); x.stroke(); } };
  const palo = (a, b, u, v, g) => { x.strokeStyle = '#3f3122'; x.lineWidth = g; x.beginPath(); x.moveTo(a, b); x.lineTo(u, v); x.stroke(); };
  for (const [X, Y, pie] of [[1024, 0, 0], [1536, 0, 0], [1024, 512, 1], [1536, 512, 1]]) { x.save(); x.beginPath(); x.rect(X, Y, 512, 512); x.clip(); const cx = X + 256, cy = pie ? Y + 500 : Y + 256;
    for (let pasada = 0; pasada < 2; pasada++) for (let i = 0; i < 15; i++) { const a = pie ? -Math.PI / 2 + (rng() - 0.5) * 1.7 : rng() * TAU, R = (pie ? 380 : 178) * (0.35 + 0.65 * rng()) * (pie ? 1 - 0.35 * Math.abs(a + Math.PI / 2) : 1), px = cx + Math.cos(a) * R, py = cy + Math.sin(a) * R; palo(cx, cy, px, py, 4); for (const k of [0.62, 0.82, 1]) brocha(cx + Math.cos(a) * R * k, cy + Math.sin(a) * R * k, a, 58, pasada ? 1 : 0.5); } x.restore(); }
  await pausa();
  // hoja prieta y opaca, la misma para el seto del campo (casa por los bordes)
  x.save(); x.beginPath(); x.rect(512, 1024, 512, 512); x.clip(); x.fillStyle = '#141f0d'; x.fillRect(512, 1024, 512, 512);
  for (let pasada = 0; pasada < 3; pasada++) for (let i = 0; i < 620; i++) { const px = rng() * 512, py = rng() * 512, an = rng() * TAU, L = 26 + rng() * 14, s = pasada ? (rng() < 0.4 ? cla : f) : osc, sem = rng; for (const ox of px < 40 ? [0, 512] : px > 472 ? [0, -512] : [0]) for (const oy of py < 40 ? [0, 512] : py > 472 ? [0, -512] : [0]) hoja(512 + px + ox, 1024 + py + oy, an, L, s, 1.3); }
  x.restore(); await pausa();
  // flores: ramilletes con alguna hoja
  for (const [n, X, Y, C] of [['roja', 1152, 1152, ['#c4161c', '#e0332c', '#a80f18']], ['amarilla', 1408, 1152, ['#f0c020', '#f7d84a', '#dca312']], ['blanca', 1152, 1408, ['#f4f1ea', '#e6e2da', '#ffffff']], ['lila', 1408, 1408, ['#8f5bb0', '#a977c8', '#73449a']]]) {
    for (let i = 0; i < 26; i++) { const a = rng() * TAU, r = 84 * Math.sqrt(rng()); hoja(X + Math.cos(a) * r, Y + Math.sin(a) * r, rng() * TAU, 30, i < 13 ? osc : f, 1.3); }
    for (let i = 0; i < 24; i++) { const a = rng() * TAU, r = 104 * Math.sqrt(rng()), px = X + Math.cos(a) * r, py = Y + Math.sin(a) * r, R = 7 + rng() * 4.5, g = rng() * TAU; x.fillStyle = 'rgba(20,14,8,0.35)'; x.beginPath(); x.arc(px + 1, py + 2, R * 1.5, 0, TAU); x.fill(); for (let k = 0; k < 5; k++) { x.fillStyle = C[(k + i) % 3]; x.beginPath(); x.arc(px + Math.cos(g + k * TAU / 5) * R * 0.85, py + Math.sin(g + k * TAU / 5) * R * 0.85, R * 0.72, 0, TAU); x.fill(); } x.fillStyle = n === 'amarilla' ? '#a86a10' : '#f2d24a'; x.beginPath(); x.arc(px, py, R * 0.32, 0, TAU); x.fill(); }
  }
  // lo transparente se rellena del color medio de su celda (si no, de lejos sale un cerco oscuro) y el borde se endurece
  await pausa(); const D = x.getImageData(0, 0, AW, AH).data; await pausa();
  for (const [X, Y, W, H] of CELDAS) {
    let r = 0, g = 0, b = 0, n = 0; for (let j = Y; j < Y + H; j += 3) for (let i = X; i < X + W; i += 3) { const k = (j * AW + i) * 4; if (D[k + 3] > 200) { r += D[k]; g += D[k + 1]; b += D[k + 2]; n++; } } n = n || 1; r = r / n | 0; g = g / n | 0; b = b / n | 0;
    for (let j = Y; j < Y + H; j++) for (let k = (j * AW + X) * 4, fin = k + W * 4; k < fin; k += 4) { const a = D[k + 3]; if (a < 24) { D[k] = r; D[k + 1] = g; D[k + 2] = b; D[k + 3] = 0; } else { if (a < 250) { const q = (250 - a) / 226 * 0.9; D[k] += (r - D[k]) * q; D[k + 1] += (g - D[k + 1]) * q; D[k + 2] += (b - D[k + 2]) * q; } D[k + 3] = Math.min(255, a * 2); } }
  }
  await pausa(); const seto = lienzo(512, 512); seto.getContext('2d').drawImage(c, 512, 1024, 512, 512, 0, 0, 512, 512);
  for (const q of TODAS) q.width = q.height = 0;
  return { niveles: await reduce(new Uint8Array(D.buffer)), seto };
}

// ---------- materiales ----------
// La normal «hinchada» vale para las dos caras (three le da la vuelta en la de atrás y salían tarjetas negras) y la hoja deja pasar algo de luz.
// Además, luz filtrada: la hoja a contraluz se enciende en amarillo verdoso, y el lado que ya no mira al sol recibe un resto cálido (solo donde no hay sombra).
export function sombreaHojas(mat) {
  // el borde de cada hoja, suavizado (con el corte a secas salía dentado); la transparencia del lienzo no se toca, o quedarían agujeros en la imagen
  mat.alphaToCoverage = true; mat.blending = THREE.CustomBlending; mat.blendSrc = THREE.OneFactor; mat.blendDst = THREE.ZeroFactor; mat.blendSrcAlpha = THREE.ZeroFactor; mat.blendDstAlpha = THREE.OneFactor;
  mat.onBeforeCompile = sh => {
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize( vNormal );\nnonPerturbedNormal = normal;')
      .replace('#include <map_fragment>', `#include <map_fragment>
#ifdef USE_MAP
{ vec3 gN = normalize( cross( dFdx( vViewPosition ), dFdy( vViewPosition ) ) ); diffuseColor.a *= smoothstep( 0.05, 0.28, abs( dot( gN, normalize( vViewPosition ) ) ) ); }      // una tarjeta vista de canto delata el truco: fuera
#endif`)
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= 1.3;')
      .replace('#include <lights_fragment_begin>', `#include <lights_fragment_begin>
#if NUM_DIR_LIGHTS > 0
{      // directLight se queda con la última luz: el sol, ya con su sombra
  float nlH = dot( normal, directLight.direction ), contraH = clamp( dot( normalize( vViewPosition ), - directLight.direction ), 0.0, 1.0 );
  float pasaH = 0.3 * ( smoothstep( -0.8, 0.5, nlH ) - 0.8 * clamp( nlH, 0.0, 1.0 ) ) + 0.75 * contraH * contraH;
  reflectedLight.directDiffuse += directLight.color * diffuseColor.rgb * vec3( 1.25, 1.12, 0.42 ) * max( pasaH, 0.0 ) * RECIPROCAL_PI;
}
#endif`);
  };
  mat.customProgramCacheKey = () => 'plantas-hojas';
}
// Sombra de las copas: con claros por los que pasa el sol (si no, cada árbol da una mancha maciza). Los claros se calculan en el plano que ve el sol.
export function materialSombraCopas() {
  const mat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  mat.onBeforeCompile = sh => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vSol;').replace('#include <project_vertex>', '#include <project_vertex>\nvSol = mvPosition.xy;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
varying vec2 vSol;
float azS( vec2 p ) { p = fract( p * vec2( 0.1031, 0.1137 ) ); p += dot( p, p.yx + 33.33 ); return fract( ( p.x + p.y ) * p.x * 7.13 ); }
float ruS( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( azS( i ), azS( i + vec2( 1.0, 0.0 ) ), f.x ), mix( azS( i + vec2( 0.0, 1.0 ) ), azS( i + vec2( 1.0, 1.0 ) ), f.x ), f.y ); }`)
      .replace('#include <alphatest_fragment>', '#include <alphatest_fragment>\nif ( ruS( vSol * 2.2 ) * 0.5 + ruS( vSol * 6.3 + 7.0 ) * 0.5 < 0.4 ) discard;');
  };
  mat.customProgramCacheKey = () => 'plantas-sombra';
  return mat;
}

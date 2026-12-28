// trafico_dibujo.js — dibuja el tráfico de fondo (trafico_fondo.js). No importa three: se le pasa. Todos los coches del mismo modelo van en una sola malla repetida
// (InstancedMesh), con un único material: una de cerca y otra de lejos. Las versiones ligeras salen de los modelos que ya había (generador/hornea_fondo.mjs) y viajan
// en modelos/fondo.bin; mientras llega, cajas sencillas. A quien va a pie se le anima en la tarjeta: sus posturas van en una textura.
//   montaTrafico(T, THREE, padre, { alto(x, y), cabeceo(x, y, rumbo) }) → { ponTiempo(t), libera() }
import { sitio } from './trafico_fondo.js?v=35e1e4330b';
const CERCA = 26, URL_BIN = new URL('./modelos/fondo.bin?v=1', import.meta.url).href;
let bin = null; const HECHO = new Map();
const trae = () => bin || (bin = fetch(URL_BIN).then(r => { if (!r.ok) throw new Error('fondo.bin ' + r.status); return r.arrayBuffer(); }).then(b => { const n = new DataView(b).getUint32(0, true); return { b, o: 4 + n, cab: JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))) }; }).catch(e => { bin = null; throw e; }));

function geometrias(THREE, B, clave) {      // se hacen una vez y se quedan: las comparten todas las escenas
  if (HECHO.has(clave)) return HECHO.get(clave); const E = B.cab.find(x => x.clave === clave); if (!E) return null;
  const r = { E, lod: E.lod.map(l => {
    const g = new THREE.BufferGeometry(), at = (n, a, k, nor) => g.setAttribute(n, new THREE.BufferAttribute(a, k, nor)), P = new Int16Array(B.b, B.o + l.pos, l.nv * 3), F = new Float32Array(l.nv * 3); for (let i = 0; i < F.length; i++) F[i] = P[i] / 4096 * E.esc;
    const C = new Uint8Array(B.b, B.o + l.col, l.nv * 3), G = new Float32Array(l.nv * 3); for (let i = 0; i < G.length; i++) G[i] = (C[i] / 255) ** 2;
    const N0 = new Int8Array(B.b, B.o + l.nor, l.nv * 3), N = new Float32Array(l.nv * 3); for (let i = 0; i < N.length; i++) N[i] = N0[i] / 127; at('position', F, 3); at('normal', N, 3); at('color', G, 3); at('aTipo', new Uint8Array(B.b, B.o + l.tipo, l.nv * 4), 4, true); g.setIndex(new THREE.BufferAttribute(new Uint16Array(B.b, B.o + l.ind, l.ni), 1)); g.computeBoundingSphere(); g.computeBoundingBox();
    if (l.nf) {      // posturas: una fila por postura y dentro los vértices
      const M = new Int16Array(B.b, B.o + l.marcos, l.nf * l.nv * 3), an = 1024, filas = Math.ceil(l.nv / an), T = new Float32Array(an * filas * l.nf * 4), id = new Float32Array(l.nv); for (let i = 0; i < l.nv; i++) id[i] = i;
      for (let f = 0; f < l.nf; f++) for (let i = 0; i < l.nv; i++) { const o = (f * filas * an + i) * 4; for (let c = 0; c < 3; c++) T[o + c] = M[(f * l.nv + i) * 3 + c] / 4096; }
      const t = new THREE.DataTexture(T, an, filas * l.nf, THREE.RGBAFormat, THREE.FloatType); t.needsUpdate = true; at('aId', id, 1); return { g, t, filas, nf: l.nf };
    }
    return { g };
  }) };
  HECHO.set(clave, r); return r;
}
const VERT = `
attribute vec4 aTipo; attribute vec3 iCol; attribute vec4 iLuz; varying vec3 vTipo; varying vec3 vPin; varying vec3 vEm; varying float vPi;`;
const LUCES = `
  vTipo = vec3(aTipo.y, aTipo.z, 0.0); vPin = iCol; vPi = aTipo.x; vEm = vec3(0.0);
  { float id = floor(aTipo.w * 255.0 + 0.5), tapa = step(9.5, id); id -= 10.0 * tapa; float k = 0.0; vec3 c = vec3(0.0);
    if (id > 0.5) { if (id < 1.5) { k = iLuz.x; c = vec3(2.6, 0.08, 0.04); } else if (id < 2.5) { k = iLuz.y; c = vec3(2.8, 1.05, 0.05); } else if (id < 3.5) { k = iLuz.z; c = vec3(2.8, 1.05, 0.05); } else if (id < 4.5) { k = iLuz.w; c = vec3(1.6, 1.55, 1.4); }
      vEm = c * k; if (tapa > 0.5 && k < 0.02) transformed *= 0.0; } }`;
const GENTE = `
  { float fz = iFase.x, a0 = floor(fz), k = fract(fz), a1 = iFase.y > 0.5 ? a0 : mod(a0 + 1.0, uNf - 1.0); float fila = floor(aId / 1024.0), x = aId - fila * 1024.0;
    vec3 q0 = texelFetch(tPos, ivec2(int(x), int(a0 * uFilas + fila)), 0).xyz, q1 = texelFetch(tPos, ivec2(int(x), int(a1 * uFilas + fila)), 0).xyz; transformed = mix(q0, q1, k); }`;
function materiales(THREE, L) {
  const pers = !!L.t, U = pers ? { tPos: { value: L.t }, uFilas: { value: L.filas }, uNf: { value: L.nf } } : {}, decl = pers ? '\nattribute float aId; attribute vec2 iFase; uniform sampler2D tPos; uniform float uFilas, uNf;' : '', post = pers ? GENTE : '';
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0, side: THREE.DoubleSide });
  m.onBeforeCompile = sh => { Object.assign(sh.uniforms, U); sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>' + VERT + decl).replace('#include <begin_vertex>', '#include <begin_vertex>' + post + LUCES);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vTipo; varying vec3 vPin; varying vec3 vEm; varying float vPi;').replace('#include <color_fragment>', '#include <color_fragment>\n  diffuseColor.rgb *= mix(vec3(1.0), vPin, vPi); if (!gl_FrontFacing) diffuseColor.rgb *= ' + (pers ? '1.0' : '0.12') + ';')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n  roughnessFactor = vTipo.x;').replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n  metalnessFactor = vTipo.y;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance += vEm;'); };
  m.customProgramCacheKey = () => 'fondo' + (pers ? 'P' : 'C'); let d = null;
  if (pers) { d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); d.onBeforeCompile = sh => { Object.assign(sh.uniforms, U); sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>' + decl).replace('#include <begin_vertex>', '#include <begin_vertex>' + post); }; d.customProgramCacheKey = () => 'fondoP-sombra'; }
  return [m, d];
}
// cajas para mientras llega el archivo
function cajaDe(THREE, L, W, tipo) { const P = [], N = [], C = [], T = [], I = [], H = { turismo: [0.75, 1.42], furgo: [1.0, 2.2], bus: [1.0, 2.9] }[tipo] || [0.9, 1.5]; const pon = (x0, x1, y0, y1, w, col, pin) => { const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, w), p = g.attributes.position, n = g.attributes.normal, o = P.length / 3; for (let i = 0; i < p.count; i++) { P.push(p.getX(i) + (x0 + x1) / 2, p.getY(i) + (y0 + y1) / 2, p.getZ(i)); N.push(n.getX(i), n.getY(i), n.getZ(i)); C.push(col, col, col); T.push(pin * 255, 110, 20, 0); } for (const i of g.index.array) I.push(o + i); g.dispose(); };
  if (tipo === 'gente') pon(-0.12, 0.12, 0, 1.7, 0.4, 1, 1); else { pon(-L / 2, L / 2, 0.3, H[0], W, 1, 1); pon(-L * (tipo === 'turismo' ? 0.36 : 0.5), L * (tipo === 'turismo' ? 0.2 : 0.42), H[0], H[1], W * 0.88, 0.06, 0); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('aTipo', new THREE.BufferAttribute(new Uint8Array(T), 4, true)); g.setIndex(I); return g; }

export function montaTrafico(T, THREE, padre, op = {}) {
  const G = new THREE.Group(); G.name = 'trafico-de-fondo'; padre.add(G); const grupos = new Map(), suelto = [], alto = op.alto || (() => 0), cabeceo = op.cabeceo || null; let vivo = true, ult = NaN; const ojo = new THREE.Vector3(0, 40, 0); let hayOjo = false;
  for (const a of T.autos) { let q = grupos.get(a.modelo); if (!q) grupos.set(a.modelo, q = { l: [], tipo: a.tipo, L: a.L, W: a.W }); q.l.push(a); }
  for (const a of T.gente) { let q = grupos.get(a.modelo); if (!q) grupos.set(a.modelo, q = { l: [], tipo: 'gente', L: 0.5, W: 0.5 }); q.l.push(a); }
  const malla = (g, m, d, n, pers) => {
    const h = new THREE.BufferGeometry(); for (const k in g.attributes) h.setAttribute(k, g.attributes[k]); h.setIndex(g.index); h.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);      // la misma geometría con sus datos por coche
    const c = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3), l = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4), f = pers ? new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 2) : null; for (const x of [c, l, f]) if (x) x.setUsage(THREE.DynamicDrawUsage);
    h.setAttribute('iCol', c); h.setAttribute('iLuz', l); if (f) h.setAttribute('iFase', f); const o = new THREE.InstancedMesh(h, m, n); o.instanceMatrix.setUsage(THREE.DynamicDrawUsage); o.name = 'fondo'; o.frustumCulled = false; o.castShadow = true; o.receiveShadow = true; o.count = 0; o.raycast = () => {}; if (d) o.customDepthMaterial = d;
    o.onBeforeRender = (r, s, cam) => { if (cam.isPerspectiveCamera && !cam.userData.espejo) { ojo.setFromMatrixPosition(cam.matrixWorld); hayOjo = true; } }; G.add(o); return { o, c, l, f };
  };
  const quita = q => { for (const x of q.m || []) { G.remove(x.o); x.o.geometry.dispose(); x.o.dispose(); } for (const m of q.mat || []) if (m) m.dispose(); if (q.geo) q.geo.dispose(); q.m = q.mat = q.geo = null; };
  const viste = (q, B, clave) => { quita(q); if (B) { const R = geometrias(THREE, B, clave); if (R) { const ms = R.lod.map(l => materiales(THREE, l)); q.mat = [ms[0][0], ms[0][1], ...(ms[1] || [])]; q.m = R.lod.map((l, i) => malla(l.g, ms[0][0], ms[0][1], q.l.length, !!l.t)); if (ms[1]) for (const m of ms[1]) if (m) m.dispose(); q.mat = [ms[0][0], ms[0][1]]; q.nf = R.lod[0].nf; return; } }
    q.geo = cajaDe(THREE, q.L, q.W, q.tipo); const m = materiales(THREE, {})[0]; q.mat = [m]; q.m = [malla(q.geo, m, null, q.l.length, false)]; };
  for (const [k, q] of grupos) viste(q, null, k);
  const listo = trae().then(B => { if (!vivo) return; for (const [k, q] of grupos) viste(q, B, k); ult = NaN; if (op.alLlegar) op.alLlegar(); }).catch(e => console.warn('Tráfico de fondo:', e));
  const p = [], Mx = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YZX'), Ps = new THREE.Vector3(), Uno = new THREE.Vector3(1, 1, 1), Co = new THREE.Color(), INT = [0, 1, 0.55];
  return { grupo: G, listo, cuantos: () => { let n = 0; for (const q of grupos.values()) for (const x of q.m) n += x.o.count; return n; },
    ponTiempo(t) {
      const on = (t * 1.45) % 1 < 0.55 ? 1 : 0;
      for (const q of grupos.values()) {
        const n = q.m.map(() => 0);
        for (const a of q.l) {
          if (!sitio(a, t, T.dt, p)) continue; const x = p[0], y = p[1], h = alto(x, y, p[2]), i = q.m.length < 2 ? 0 : hayOjo && (ojo.x - x) ** 2 + (ojo.z + y) ** 2 + (ojo.y - h) ** 2 < CERCA * CERCA ? 0 : 1, z = q.m[i], k = n[i]++;
          Ps.set(x, h, -y); E.set(0, p[2], cabeceo ? cabeceo(x, y, p[2], a) : 0); Q.setFromEuler(E); z.o.instanceMatrix.array.set(Mx.compose(Ps, Q, Uno).elements, k * 16); Co.setHex(a.color); z.c.setXYZ(k, Co.r, Co.g, Co.b); const L = p[5]; z.l.setXYZW(k, L & 1 ? 1 : 0, L & 2 ? on : 0, L & 4 ? on : 0, op.faros ? 1 : 0.25);
          if (z.f) { const quieta = p[4] < 0, nf = q.nf - 1; z.f.setXY(k, quieta ? nf : (((p[4] / 1.4) % 1 + 1) % 1) * nf, quieta ? 1 : 0); }
        }
        q.m.forEach((z, i) => { z.o.count = n[i]; z.o.visible = n[i] > 0; if (!n[i]) return; z.o.instanceMatrix.needsUpdate = z.c.needsUpdate = z.l.needsUpdate = true; if (z.f) z.f.needsUpdate = true; });
      }
    },
    libera() { vivo = false; for (const q of grupos.values()) quita(q); G.removeFromParent(); } };
}

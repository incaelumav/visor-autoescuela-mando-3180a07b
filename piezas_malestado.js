// piezas_malestado.js — lo que se ve en «El coche en mal estado»: el lecho de grava del carril de frenado, el humo y el brillo de los frenos calientes con su
// medidor, y la carga suelta. Lo llama piezas_temario.js; la física está en malestado_sim.js.
//   montaMalEstado(sim, esc, variante, THREE, grupo) → { ponTiempo(t), sobre(t, { veh, cabina }), libera() } o null
// Todo sale del segundo t: vale hacia atrás y a cámara lenta. No pone luces de verdad ni estorba al pulsar. No importa three: se le pasa.
import { DT } from './sim.js?v=a8226eda75';
import { estadoTras as estado } from './tras_golpe.js?v=a8226eda75';      // el estado de siempre y, después de un golpe, dónde acaba cada uno
import { taller } from './piezas_util.js?v=a8226eda75';
import { hondoGrava } from './malestado_sim.js?v=a8226eda75';
import { montaPegado } from './piezas_pegadas.js?v=a8226eda75';
import { montaAverias, hayAverias } from './piezas_averias.js?v=a8226eda75';      // ruedas una a una, reventón, vapor, barro y flechas
const lim = (x, a, b) => Math.max(a, Math.min(b, x)), suave = x => { x = lim(x, 0, 1); return x * x * (3 - 2 * x); };
const azar = n => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
const ruido = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = suave(x - i), g = suave(y - j), h = (a, b) => azar(a * 57.3 + b * 131.9); return (h(i, j) * (1 - f) + h(i + 1, j) * f) * (1 - g) + (h(i, j + 1) * (1 - f) + h(i + 1, j + 1) * f) * g; };
const RUIDO = `float hz(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float rz(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hz(i), hz(i + vec2(1, 0)), f.x), mix(hz(i + vec2(0, 1)), hz(i + vec2(1, 1)), f.x), f.y); }
  float rf(vec2 p){ return rz(p) * 0.55 + rz(p * 2.3 + 7.1) * 0.3 + rz(p * 5.1 + 3.7) * 0.15; }`;
const SALIDA = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
// ejes de cada tipo: [x, mitad del ancho entre ruedas, radio, ancho de la rodada, ¿del remolque?]
const EJES = {
  camion: [[1.4, 1.03, 0.55, 0.34], [-2.24, 0.93, 0.55, 0.6], [-1.19, 1.05, 0.5, 0.4, 1], [-2.5, 1.05, 0.5, 0.4, 1], [-3.81, 1.05, 0.5, 0.4, 1]],
  bus: [[3.3, 1.08, 0.5, 0.32], [-2.9, 0.98, 0.5, 0.55]], furgo: [[1.78, 0.86, 0.35, 0.24], [-1.62, 0.86, 0.35, 0.24]], turismo: [[1.32, 0.77, 0.32, 0.22], [-1.32, 0.77, 0.32, 0.22]],
};
const ejesDe = tipo => EJES[tipo] || (/^furgo/.test(tipo) ? EJES.furgo : /^bus/.test(tipo) ? EJES.bus : EJES.turismo);

export const hayMalEstado = (sim, esc = {}, v = {}) => hayAverias(sim, esc, v) || !!((sim.g && sim.g.frenado) || sim.cargas || sim.actores.some(a => a.TF || a.d.floja || a.d.humo || a.d.portabicis || a.d.dibujo != null || a.d.bota || a.d.tumbada || a.d.baja));

export function montaMalEstado(sim, esc, variante, THREE, raiz, VEH, cuando) {
  const g = sim.g, G = new THREE.Group(); G.name = 'mal-estado'; raiz.add(G); const T = taller(THREE, G), L = [], S = [], tira = [], guarda = x => { tira.push(x); return x; }, uT = { value: 0 }, noche = !!g.noche;
  const alto = (x, y) => (g.altura ? g.altura(x, y) || 0 : 0), pend = (x, y, h) => (g.cabeceoEn ? g.cabeceoEn(x, y, h) || 0 : 0);
  // sitio de una rueda en el mundo: [x, alto del suelo, z, rumbo]
  const rueda = (e, eje, lado) => { const r = eje[4] ? e.rem : [e.x, e.y, e.h]; if (!r) return null; const c = Math.cos(r[2]), s = Math.sin(r[2]), x = r[0] + c * eje[0] - s * eje[1] * lado, y = r[1] + s * eje[0] + c * eje[1] * lado; return [x, alto(x, y), -y, r[2]]; };

  // ---------- partículas que nacen: cada una sabe cuándo, dónde y con qué velocidad ----------
  // P: [t0, x, y, z, vx, vy, vz, vida, r0, r1, fuerza]
  const nacen = (P, q) => {
    if (!P.length) return; const n = P.length, geo = new THREE.InstancedBufferGeometry(); geo.instanceCount = n; geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); geo.setIndex([0, 1, 2, 0, 2, 3]);
    const A = new Float32Array(n * 4), B = new Float32Array(n * 4), C = new Float32Array(n * 4); P.forEach((p, i) => { A.set([p[1], p[2], p[3], p[0]], i * 4); B.set([p[4], p[5], p[6], p[7]], i * 4); C.set([p[8], p[9], p[10], azar(i + 3.3)], i * 4); });
    geo.setAttribute('aA', new THREE.InstancedBufferAttribute(A, 4)); geo.setAttribute('aB', new THREE.InstancedBufferAttribute(B, 4)); geo.setAttribute('aC', new THREE.InstancedBufferAttribute(C, 4));
    const m = guarda(new THREE.ShaderMaterial({ uniforms: { uT, uC: { value: new THREE.Color(q.color) }, uV: { value: new THREE.Vector3(...(q.viento || [0.5, 0, 0.35])) } }, transparent: true, depthWrite: false,
      vertexShader: `attribute vec4 aA, aB, aC; uniform float uT; uniform vec3 uV; varying vec2 vP; varying vec4 vD;
        void main(){ float s = uT - aA.w, e = s / aB.w; vP = position.xy; if (e < 0.0 || e > 1.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); vD = vec4(0.0); return; }
          float k = ${(q.roce ?? 1.1).toFixed(2)}, d = (1.0 - exp(-k * s)) / k; vec3 p = aA.xyz + vec3(aB.x, 0.0, aB.z) * d + uV * s * (0.3 + 0.7 * e); p.y += ${q.cae ? `aB.y * s - ${q.cae.toFixed(1)} * s * s` : 'aB.y * (d * 0.5 + s * 0.5)'};
          float r = mix(aC.x, aC.y, pow(e, 0.6)); vec4 c = viewMatrix * vec4(p, 1.0); float a = aC.w * 6.3 + s * (aC.w - 0.5) * 0.8; mat2 R = mat2(cos(a), sin(a), -sin(a), cos(a)); c.xy += R * position.xy * r;
          vD = vec4(aC.z * smoothstep(0.0, 0.07, e) * pow(1.0 - e, 1.25) * smoothstep(0.6, 3.2, -c.z), aC.w * 37.0, e, s); gl_Position = projectionMatrix * c; }`,
      fragmentShader: `uniform vec3 uC; uniform float uT; varying vec2 vP; varying vec4 vD;\n${RUIDO}
        void main(){ float r = length(vP); if (r > 1.0 || vD.x < 0.004) discard; float n = rf(vP * 1.7 + vD.y + vec2(0.0, -vD.w * 0.25)), a = smoothstep(1.0, 0.1, r + (n - 0.5) * 1.0) * vD.x; if (a < 0.004) discard;
          gl_FragColor = vec4(uC * (0.7 + 0.5 * n + 0.12 * vP.y), a);${SALIDA}}` }));
    const o = new THREE.Mesh(guarda(geo), m); o.name = q.nombre; o.frustumCulled = false; o.raycast = () => {}; o.renderOrder = q.orden ?? 7; G.add(o); return o;
  };

  // ==================== Lecho de grava ====================
  if (g.frenado) {
    const F = g.frenado, e = F.e, W = F.w + 0.35, c0 = u => g.derExtra(e, Math.min(u, F.b)), en = (u, der, y = 0) => { const p = g.xy(u, -der); return [p[0], alto(p[0], p[1]) + y, -p[1]]; };
    // por dónde y cuándo pasa cada rueda: PASA[fila] = [[der, medio ancho, segundo], …]
    const du = 0.36, nU = Math.round((F.b + 3 - (F.a - 0.8)) / du), nJ = 46, u0 = F.a - 0.8, PASA = Array.from({ length: nU + 1 }, () => []), piedras = [], polvo = [], den = (u, d) => u > F.a - 0.6 && u < F.b + 2 && Math.abs(d - c0(u)) < W / 2;
    for (const a of sim.actores) {
      if (a.dir < 0) continue; const J = ejesDe(a.d.tipo), ant = J.map(() => [null, null]); let na = 0;
      for (let k = 0; k * DT < sim.dur && k < sim.nT - 1; k++) {
        const t = k * DT, E = estado(sim, a, t), ul = g.ulDe(E.x, E.y); if (ul[0] < F.a - 14 || ul[0] > F.b + 26) { for (const q of ant) q[0] = q[1] = null; continue; }
        J.forEach((j, i) => [-1, 1].forEach((s, l) => {
          const r = rueda(E, j, s); if (!r) return; const q = g.ulDe(r[0], -r[2]), u = q[0], d = q[2] ?? -q[1], w = j[3] / 2 + 0.05, b = ant[i][l]; ant[i][l] = [u, d];
          if (b && u > b[0]) for (let f = Math.max(0, Math.ceil((b[0] - u0) / du)); f <= Math.min(nU, Math.floor((u - u0) / du)); f++) { const x = (u0 + f * du - b[0]) / (u - b[0] || 1); PASA[f].push([b[1] + (d - b[1]) * x, w, t - DT + DT * x]); }
          if (!den(u, d) || E.v < 0.6) return; const hon = hondoGrava(F, u) / F.hondo, c = Math.cos(r[3]), sn = -Math.sin(r[3]);
          const cuantas = Math.min(4, E.v * 0.16) * (0.35 + 0.65 * hon) * (i === 0 ? 1.5 : 1); for (let n = 0; n < cuantas; n++) { const z = azar(++na * 1.7 + k), z2 = azar(na * 2.9 + 5), z3 = azar(na * 0.7 + 9), lat = (z - 0.5) * 2 * (1 + E.v * 0.12) + s * (0.5 + 0.1 * E.v), atr = E.v * (0.25 + 0.55 * z2); piedras.push([t + DT * z3, r[0] - c * 0.2, r[1] + 0.2, r[2] - sn * 0.2, c * atr + sn * lat, 0.7 + (0.4 + 0.12 * E.v) * z2, sn * atr - c * lat, 0.014 + 0.026 * z3]); }
          if ((k + i) % 2 === 0) { const f = lim(E.v / 18, 0.12, 1); polvo.push([t, r[0], r[1] + 0.35, r[2], c * E.v * 0.35 + (azar(na + k) - 0.5) * 2.4 - sn * s * 0.0, 0.5 + 1.1 * f * azar(k + i * 7), sn * E.v * 0.35 + (azar(na + k + 9) - 0.5) * 2.4, 2 + 2.6 * f, 0.4, 1.3 + 2.6 * f, 0.34 * f * (0.4 + 0.6 * hon)]); }
        }));
      }
    }
    // superficie: la de antes de pasar nadie y la de después (rodadas con su reborde); el sombreador pasa de una a otra cuando toca
    const antes = [], despues = [], cuando = [], uv = [], ix = [], tono = [], perfil = (u, x) => { const b = Math.abs(x) * 2; return hondoGrava(F, u) * (1 - suave((b - 0.86) / 0.14)) - 0.05 * suave((b - 0.93) / 0.07) + 0.012; };
    for (let i = 0; i <= nU; i++) {
      const u = u0 + i * du, c = c0(u), fin = 1 - suave((u - F.b) / 3);
      for (let j = 0; j <= nJ; j++) {
        const x = j / nJ - 0.5, d = c + x * W, on = (ruido(u * 0.8, d * 1.1) - 0.5) * 0.05 + (ruido(u * 2.6 + 9, d * 3.1) - 0.5) * 0.028, k = lim(hondoGrava(F, u) / F.hondo + 0.15, 0, 1), h = perfil(u, x) * fin + on * k * (Math.abs(x) > 0.46 ? 0.3 : 1);
        let t1 = 1e6, baja = 0, sube = 0; for (const [pd, pw, pt] of PASA[i]) { const z = Math.abs(d - pd); if (z < pw + 0.02) { baja = Math.max(baja, 1 - 0.35 * (z / pw) ** 4); t1 = Math.min(t1, pt); } else if (z < pw + 0.3) { sube = Math.max(sube, 1 - Math.abs(z - pw - 0.13) / 0.17); t1 = Math.min(t1, pt); } }
        const hon = hondoGrava(F, u), h2 = baja ? h - baja * hon * 0.78 : h + sube * hon * 0.34, p = en(u, d); antes.push(p[0], p[1] + h, p[2]); despues.push(p[0], p[1] + h2, p[2]); cuando.push(t1); uv.push(u / 1.5, d / 1.5); tono.push(baja);
      }
    }
    for (let i = 0; i < nU; i++) for (let j = 0; j < nJ; j++) { const a = i * (nJ + 1) + j, b = a + nJ + 1; ix.push(a, a + 1, b, b, a + 1, b + 1); }
    const nor = P => { const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setIndex(ix); q.computeVertexNormals(); const N = q.attributes.normal; if (N.getY(0) < 0) for (let i = 0; i < N.count; i++) N.setXYZ(i, -N.getX(i), -N.getY(i), -N.getZ(i)); q.dispose(); return N; };
    const geo = guarda(new THREE.BufferGeometry()), N1 = nor(antes), alReves = N1.getY(0) < 0; geo.setAttribute('position', new THREE.Float32BufferAttribute(antes, 3)); geo.setAttribute('normal', N1); geo.setAttribute('aP2', new THREE.Float32BufferAttribute(despues, 3)); geo.setAttribute('aN2', nor(despues)); geo.setAttribute('aT', new THREE.Float32BufferAttribute(cuando, 1)); geo.setAttribute('aB', new THREE.Float32BufferAttribute(tono, 1)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(ix);
    const mG = guarda(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.97, map: gravilla(T), side: THREE.DoubleSide })), rel = gravilla(T, true); if (rel) { mG.bumpMap = rel; mG.bumpScale = 2.2; }
    mG.onBeforeCompile = s => { s.uniforms.uT = uT; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aP2, aN2; attribute float aT, aB; uniform float uT; varying float vB;').replace('#include <beginnormal_vertex>', 'float kR = smoothstep(aT - 0.02, aT + 0.09, uT); vB = aB * kR; vec3 objectNormal = normalize(mix(normal, aN2, kR));').replace('#include <begin_vertex>', 'vec3 transformed = mix(position, aP2, kR);');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vB;\n' + RUIDO).replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb *= (0.86 + 0.28 * rf(vMapUv * 0.35)) * (1.0 - 0.24 * vB);'); };
    mG.customProgramCacheKey = () => 'lecho-grava'; const lecho = new THREE.Mesh(geo, mG); lecho.name = 'lecho-grava'; lecho.receiveShadow = true; lecho.raycast = () => {}; G.add(lecho);
    // guijarros sueltos por encima (los de una rodada se hunden al pasar la rueda) y desperdigados en los bordes
    const GEO = guarda(new THREE.IcosahedronGeometry(0.5, 0)), mP = guarda(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95, flatShading: true })), COL = [0xa9a298, 0x8f8a82, 0xb9b2a4, 0x9c8f7e, 0xc4bfb4].map(c => new THREE.Color(c)), nP = 5200, I = new THREE.InstancedMesh(GEO, mP, nP), aT = new Float32Array(nP), M = new THREE.Matrix4(), q = new THREE.Quaternion(), eu = new THREE.Euler();
    for (let i = 0; i < nP; i++) {
      const u = u0 + (F.b - u0) * azar(i + 0.11) ** 1.35, x = i % 6 === 0 ? (azar(i + 0.7) < 0.5 ? -1 : 1) * (0.47 + 0.09 * azar(i + 0.4)) : (azar(i + 0.27) - 0.5) * 0.93, d = c0(u) + x * W, f = Math.round((u - u0) / du), s = (0.028 + 0.045 * azar(i + 0.9) ** 2), p = en(u, d); let t = 1e6; for (const [pd, pw, pt] of PASA[lim(f, 0, nU)]) if (Math.abs(d - pd) < pw + 0.04) t = Math.min(t, pt);
      M.compose(new THREE.Vector3(p[0], p[1] + Math.max(0, perfil(u, lim(x, -0.5, 0.5))) + s * 0.2, p[2]), q.setFromEuler(eu.set(azar(i) * 6, azar(i + 1) * 6, azar(i + 2) * 6)), new THREE.Vector3(s, s * 0.7, s * 0.85)); I.setMatrixAt(i, M); I.setColorAt(i, COL[i % 5]); aT[i] = t;
    }
    const gI = I.geometry = GEO.clone(); guarda(gI); gI.setAttribute('aT', new THREE.InstancedBufferAttribute(aT, 1)); mP.onBeforeCompile = s => { s.uniforms.uT = uT; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aT; uniform float uT;').replace('#include <begin_vertex>', 'vec3 transformed = position * (1.0 - step(aT, uT));'); }; mP.customProgramCacheKey = () => 'guijarros'; I.name = 'guijarros'; I.receiveShadow = true; I.frustumCulled = false; I.raycast = () => {}; G.add(I);
    // grava que salta: tiro parabólico hasta que vuelve a caer
    if (piedras.length) {
      const n = piedras.length, K = new THREE.InstancedMesh(GEO.clone(), guarda(new THREE.MeshStandardMaterial({ color: 0xb3aca0, roughness: 0.95, flatShading: true })), n), A = new Float32Array(n * 4), B = new Float32Array(n * 4); guarda(K.geometry); M.identity();
      piedras.forEach((p, i) => { K.setMatrixAt(i, M); A.set([p[1], p[2], p[3], p[0]], i * 4); B.set([p[4], p[5], p[6], p[7]], i * 4); }); K.geometry.setAttribute('aA', new THREE.InstancedBufferAttribute(A, 4)); K.geometry.setAttribute('aV', new THREE.InstancedBufferAttribute(B, 4));
      K.material.onBeforeCompile = s => { s.uniforms.uT = uT; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aA, aV; uniform float uT;').replace('#include <begin_vertex>', 'float s = uT - aA.w, dura = (aV.y + 0.6) / 4.905; vec3 transformed = position * aV.w * 2.0 * step(0.0, s) * step(s, dura); float gi = s * 14.0 + aV.w * 900.0; transformed.xy = mat2(cos(gi), sin(gi), -sin(gi), cos(gi)) * transformed.xy; transformed += aA.xyz + vec3(aV.x, aV.y, aV.z) * s - vec3(0.0, 4.905 * s * s, 0.0);'); };
      K.material.customProgramCacheKey = () => 'grava-salta'; K.name = 'grava-salta'; K.frustumCulled = false; K.raycast = () => {}; G.add(K);
    }
    nacen(polvo, { color: 0xb8ab94, nombre: 'polvo-grava', viento: [0.7, 0.12, 0.4], roce: 1.6 });
    damero(F, en, c0); fondo(F, en, c0);
  }
  // Damero blanco y rojo de la marca M-7.11, en el asfalto justo antes de la grava
  function damero(F, en, c0) {
    const lado = 1.0, W = F.e.w, nC = Math.round(W / lado), nF = 9, a = F.a - 1.2 - nF * lado, P = { damB: [], damR: [] };
    for (let i = 0; i < nF; i++) for (let j = 0; j < nC; j++) { const u = a + i * lado, w = W / nC, q = (x, k) => en(x, c0(x) - W / 2 + k * w, 0.016), A = P[(i + j) % 2 ? 'damB' : 'damR']; const p = [q(u, j), q(u + lado, j), q(u + lado, j + 1), q(u, j + 1)]; A.push(p[0], p[1], p[2], p[0], p[2], p[3]); }
    for (const [k, col] of [['damB', 0xe4e2da], ['damR', 0xb3201c]]) { const q = guarda(new THREE.BufferGeometry()); q.setAttribute('position', new THREE.Float32BufferAttribute(P[k].flat(), 3)); const n = []; for (let i = 0; i < P[k].length; i++) n.push(0, 1, 0); q.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); const m = guarda(new THREE.MeshStandardMaterial({ color: col, roughness: 0.7, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })), o = new THREE.Mesh(q, m); o.name = 'damero-M-7.11'; o.receiveShadow = true; o.raycast = () => {}; G.add(o); }
  }
  // Al fondo, un caballón de arena y bidones de protección; a los lados, bordillo bajo y balizas
  function fondo(F, en, c0) {
    T.mat('plas', () => T.std(0xffffff, { vertexColors: true, roughness: 0.6 })); T.mat('horm', () => T.std(0xaaa79f, { roughness: 0.95 }));
    const arr = []; for (let i = 0; i <= 12; i++) { const f = [], u = F.b + 0.5 + i * 0.55; for (let j = 0; j <= 20; j++) { const x = j / 20 - 0.5, k = Math.sin(Math.PI * i / 12) * (1 - suave((Math.abs(x) * 2 - 0.55) / 0.45)); f.push(en(u, c0(F.b) + x * (F.w + 2.6), 1.25 * k * (0.85 + 0.3 * ruido(i * 0.6, j * 0.5)) - 0.03)); } arr.push(f); }
    T.mat('arena', () => T.std(0xffffff, { map: gravilla(T), color: 0xc9b48c, roughness: 1, side: THREE.DoubleSide })); T.piel('arena', arr, (i, j) => [i * 0.4, j * 0.4]);
    // bidones con agua: si alguien llega hasta ellos, salen rodando
    for (let i = 0; i < 5; i++) {
      const O = new THREE.Group(), Q = taller(THREE, O), d = c0(F.b) - 2.4 + i * 1.2, p = en(F.b + 7.8, d); O.name = 'bidon'; G.add(O); Q.mat('plas', () => Q.std(0xffffff, { vertexColors: true, roughness: 0.6 })); for (const [y, h, c] of [[-0.33, 0.44, 0xc3231d], [0.07, 0.36, 0xe8e6de], [0.4, 0.3, 0xc3231d]]) Q.mete('plas', new THREE.CylinderGeometry(0.3, 0.31, h, 18), new THREE.Matrix4().makeTranslation(0, y, 0), c); Q.cierra(O);
      let t0 = 1e9, v0 = 0; for (const a of sim.actores) if (a.dir > 0) for (let k = 0; k < sim.nT - 1 && k * DT < Math.min(t0, sim.dur); k++) { const e = estado(sim, a, k * DT), q = g.ulDe(e.x, e.y); if (q[0] + a.Lf > F.b + 7.5 && q[0] < F.b + 8 && Math.abs((q[2] ?? 0) - d) < a.W2 + 0.4) { t0 = k * DT; v0 = e.v; } }
      L.push(Object.assign(t => { const s = Math.max(0, t - t0), m = v0 * 1.15 * (1 - Math.exp(-1.1 * s)) / 1.1, l = (i - 2) * 0.5 * (1 - Math.exp(-s)), w = en(F.b + 7.8 + m, d + l), vz = Math.min(3.2, v0 * 0.3), y = Math.max(0, vz * s - 4.9 * s * s), k = suave(s * 2.5); O.position.set(s ? w[0] : p[0], (s ? w[1] : p[1]) + 0.55 - 0.24 * k + y, s ? w[2] : p[2]); O.rotation.set(k * Math.PI / 2, 0, -m / 0.31 * k, 'XZY'); }, { libera: () => Q.libera() }));
    }
    for (const s of [-1, 1]) for (let u = F.a; u < F.b; u += 12.5) { const p = en(u, c0(u) + s * (F.w / 2 + 1.15)), y = p[1] - 0.05; T.mete('plas', new THREE.BoxGeometry(0.05, 1.0, 0.12), new THREE.Matrix4().makeTranslation(p[0], y + 0.5, p[2]), 0xe9e7df); T.mete('plas', new THREE.BoxGeometry(0.055, 0.16, 0.125), new THREE.Matrix4().makeTranslation(p[0], y + 0.84, p[2]), 0xc3231d); }
    T.cierra(G, 'frenado-');
  }

  // ==================== Frenos calientes ====================
  for (const a of sim.actores) if (a.TF) {
    const J = ejesDe(a.d.tipo), pesado = !!a.T.rem || a.d.tipo === 'bus', P = [], tK = (t, X) => { const k = lim(t / DT, 0, sim.nT - 1.001), i = Math.floor(k); return X[i] + (X[Math.min(sim.nT - 1, i + 1)] - X[i]) * (k - i); }; let n = 0;
    // humo: a partir de unos 380 °C, y cada vez más. Parado, sube recto; en marcha, se queda atrás
    for (let k = 0; k * DT < sim.dur && k < sim.nT - 1; k++) {
      const t = k * DT, h = a.TF[k], q = suave((h - 370) / 260); if (q < 0.02) continue; const e = estado(sim, a, t);
      J.forEach((j, i) => { for (const s of [-1, 1]) { if (azar(++n * 0.77) > (pesado ? 0.34 : 0.4) * (0.3 + 0.7 * q)) continue; const r = rueda(e, j, s); if (!r) continue; const c = Math.cos(r[3]), sn = -Math.sin(r[3]), z = azar(n + 0.4), w = 0.45 + 0.75 * z;
        P.push([t + DT * z, r[0] + sn * -s * 0.12 * 0, r[1] + j[2] * (0.9 + 0.5 * z), r[2], c * e.v * 0.42 + sn * s * w * -1, 0.7 + 0.7 * z, sn * e.v * 0.42 - c * s * w * 1, 2.6 + 2.4 * q * z + (e.v < 2 ? 1.2 : 0), pesado ? 0.3 : 0.18, ((pesado ? 1.0 : 0.6) + (pesado ? 1.9 : 1.1) * q) * (e.v < 2 ? 0.7 : 1), (0.12 + 0.34 * q) * (e.v < 2 ? 0.5 : 1)]); } });
    }
    nacen(P, { color: noche ? 0x4d5054 : 0xb9bcc0, nombre: 'humo-frenos', viento: [0.35, 0.15, 0.3], roce: 0.9 });
    // al rojo: una corona de luz en cada rueda desde unos 470 °C
    const mB = guarda(new THREE.ShaderMaterial({ uniforms: { uK: { value: 0 }, uC: { value: new THREE.Color() } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform float uK; uniform vec3 uC; varying vec2 vP; void main(){ float r = length(vP), a = smoothstep(0.24, 0.36, r) * smoothstep(0.64, 0.46, r) + 0.28 * smoothstep(1.0, 0.2, r); gl_FragColor = vec4(uC * a * uK, 1.0);${SALIDA}}` })), gB = guarda(new THREE.CircleGeometry(1, 40)), D = [];
    for (const j of J) for (const s of [-1, 1]) { const o = new THREE.Mesh(gB, mB); o.name = 'freno-al-rojo'; o.scale.setScalar(j[2] * 0.72); o.raycast = () => {}; o.renderOrder = 4; G.add(o); D.push([o, j, s]); }
    L.push(t => {
      const h = tK(t, a.TF), k = suave((h - 450) / 240); mB.uniforms.uK.value = k * (noche ? 2.0 : 0.95); mB.uniforms.uC.value.setRGB(1.6, 0.16 + 0.55 * suave((h - 560) / 240), 0.03 + 0.1 * suave((h - 650) / 200)); const e = k > 0.01 && estado(sim, a, t);
      for (const [o, j, s] of D) { const r = e && rueda(e, [j[0], j[1] + j[3] / 2 + (pesado ? 0.05 : 0.02), ...j.slice(2)], s); o.visible = !!r; if (r) { o.position.set(r[0], r[1] + j[2], r[2]); o.rotation.set(0, r[3], 0); } }
    });
    S.push(medidor(a, tK));
  }
  // Medidor: temperatura de los frenos y fuerza que les queda. Encima del vehículo; desde dentro, sobre el salpicadero
  function medidor(a, tK) {
    if (typeof document === 'undefined' || a.d.frenos.sinMedidor) return () => {};
    const cv = document.createElement('canvas'), x = cv.getContext('2d'); cv.width = 512; cv.height = 190; const tx = guarda(new THREE.CanvasTexture(cv)); tx.colorSpace = THREE.SRGBColorSpace; const m = guarda(new THREE.SpriteMaterial({ map: tx, transparent: true, depthWrite: false, depthTest: false, fog: false, toneMapped: false })), sp = new THREE.Sprite(m); sp.name = 'medidor-frenos'; sp.renderOrder = 30; sp.raycast = () => {}; G.add(sp); let ult = '';
    const color = h => (h < 300 ? '#3ecf6d' : h < 420 ? '#ffc53d' : h < 520 ? '#ff8a2b' : '#ff4b3a');
    const pinta = (h, f) => {
      const k = Math.round(h / 5) * 5 + '|' + Math.round(f * 100); if (k === ult) return; ult = k; x.clearRect(0, 0, 512, 190); x.fillStyle = 'rgba(12,17,24,.86)'; x.beginPath(); x.roundRect(4, 4, 504, 182, 30); x.fill(); const c = color(h);
      // icono: disco con su pinza
      x.lineWidth = 9; x.strokeStyle = c; x.beginPath(); x.arc(62, 62, 30, 0, 7); x.stroke(); x.beginPath(); x.arc(62, 62, 11, 0, 7); x.stroke(); x.lineWidth = 11; x.beginPath(); x.arc(62, 62, 43, -0.75, 0.75); x.stroke();
      x.textBaseline = 'middle'; x.textAlign = 'left'; x.fillStyle = '#ffffff'; x.font = 'bold 62px "Segoe UI", Arial, sans-serif'; x.fillText(Math.round(h / 5) * 5 + ' °C', 124, 62); x.textAlign = 'right'; x.font = '600 32px "Segoe UI", Arial, sans-serif'; x.fillStyle = c; x.fillText(h < 300 ? 'Bien' : h < 420 ? 'Calientes' : h < 520 ? 'Se queman' : 'Quemados', 486, 156);
      const g = x.createLinearGradient(28, 0, 484, 0); g.addColorStop(0, '#3ecf6d'); g.addColorStop(0.42, '#c9d14a'); g.addColorStop(0.62, '#ffb02e'); g.addColorStop(1, '#ff3b2f'); x.fillStyle = 'rgba(255,255,255,.16)'; x.beginPath(); x.roundRect(28, 108, 456, 16, 8); x.fill(); x.save(); x.beginPath(); x.roundRect(28, 108, 456 * lim(h / 700, 0.03, 1), 16, 8); x.clip(); x.fillStyle = g; x.fillRect(28, 108, 456, 16); x.restore();
      x.textAlign = 'left'; x.font = '600 32px "Segoe UI", Arial, sans-serif'; x.fillStyle = '#dfe6ee'; x.fillText(`Frenan al ${Math.max(0, Math.round(f * 20) * 5)} %`, 28, 156); tx.needsUpdate = true;
    };
    return (t, { veh, cabina }) => {
      const o = veh[a.d.id]; if (!o) { sp.visible = false; return; } sp.visible = !cabina || cabina === a.d.id; if (!sp.visible) return; pinta(tK(t, a.TF), tK(t, a.FF)); const G0 = o.v.grupo; G0.updateMatrixWorld();
      if (cabina) { const j = o.v.ojo; sp.position.set(j.x + 0.95, j.y - 0.3, j.z + (a.d.tipo === 'turismo' ? 0.36 : 0.5)).applyMatrix4(G0.matrixWorld); sp.scale.set(0.34, 0.34 * 190 / 512, 1); }
      else { sp.position.set(a.T.rem ? 1.2 : 0, a.T.rem || a.d.tipo === 'bus' ? 4.9 : 2.7, 0).applyMatrix4(G0.matrixWorld); const an = a.T.rem || a.d.tipo === 'bus' ? 3.6 : 2.6; sp.scale.set(an, an * 190 / 512, 1); }
    };
  }

  // ==================== Carga suelta ====================
  if (sim.cargas) for (const c of sim.cargas) {
    const O = new THREE.Group(), Q = taller(THREE, O); O.name = 'carga:' + c.q.que; G.add(O); (CARGAS[c.q.que] || CARGAS.caja)(Q, THREE, c); Q.cierra(O, 'carga-');
    // lo que la sujeta: una cuerda floja, o dos cinchas con su carraca
    const R = new THREE.Group(), QR = taller(THREE, R); if (!c.dentro) { R.name = 'baca'; G.add(R); baca(QR, c); QR.cierra(R, 'baca-'); }
    const cuerdas = new THREE.Group(), QC = taller(THREE, cuerdas); if (!c.dentro && c.q.ata !== false) { G.add(cuerdas); atado(QC, c); QC.cierra(cuerdas, 'atado-'); }
    const E1 = new THREE.Euler(), mv = new THREE.Vector3(), rozaduras = arrastre(c);
    L.push(Object.assign(t => {
      const k = lim(t / DT, 0, sim.nT - 1.001), i = Math.floor(k), f = k - i, mz = X => X[i] + (X[i + 1] - X[i]) * f, fa = c.F[i], e = estado(sim, c.a, t), co = Math.cos(e.h), sn = Math.sin(e.h), pe = pend(e.x, e.y, e.h);
      const enCoche = (o, x, y, z, giro = 0) => { const X = e.x + co * x - sn * y, Y = e.y + sn * x + co * y; o.position.set(X, alto(e.x, e.y) + z + Math.sin(pe) * x, -Y); o.rotation.set(0, e.h + giro, pe, 'YXZ'); };
      if (R.children.length) enCoche(R, 0, 0, 0);
      cuerdas.visible = !fa; if (!fa && cuerdas.children.length) enCoche(cuerdas, 0, 0, 0);
      if (!fa && !(i + 1 < sim.nT && c.F[i + 1])) { enCoche(O, c.x0, c.q.y ?? 0, c.Z[0]); }
      else { const u = mz(c.U), la = mz(c.LAT), p = g.xy(u, la), h = c.a.dir > 0 ? p[2] : p[2] + Math.PI; O.position.set(p[0], alto(p[0], p[1]) + mz(c.Z), -p[1]); O.rotation.set(0, h + mz(c.GIRO), mz(c.CAB) + pend(p[0], p[1], h), 'YXZ'); }
      const cab = O.rotation.z - pe; if (Math.abs(cab) > 0.02) { const l = Math.abs(Math.sin(cab)) * c.L / 2 * (c.F[i] === 1 ? 0.35 : 1), vuelta = 1 - Math.cos(cab); O.position.y += l + vuelta * c.H / 2; }      // al dar vueltas, apoya en el canto
      rozaduras(t);
    }, { libera: () => { Q.libera(); QR.libera(); QC.libera(); } }));
  }
  // rayas y polvo que deja al arrastrarse por el asfalto
  function arrastre(c) {
    const P = [], tt = [], ix = [], polvo = []; let n = 0; for (let k = 1; k < sim.nT; k++) { if (c.F[k] !== 2 || c.Z[k] > 0.02 || Math.hypot(c.U[k] - c.U[k - 1], c.LAT[k] - c.LAT[k - 1]) < 0.02) { n = 0; continue; }
      for (const s of [-0.3, 0.34]) { const a = c.GIRO[k], p = g.xy(c.U[k] + Math.sin(a) * s * c.L * 0.4, c.LAT[k] + s * c.W * (Math.cos(a) + 0.4)); for (const w of [-0.018, 0.018]) { P.push(p[0], alto(p[0], p[1]) + 0.012, -p[1] + w); tt.push(k * DT); } }
      const b = P.length / 3 - 4; if (n) ix.push(b - 4, b, b - 3, b - 3, b, b + 1, b - 2, b + 2, b - 1, b - 1, b + 2, b + 3); if (n % 2 === 0) { const p = g.xy(c.U[k], c.LAT[k]); polvo.push([k * DT, p[0], alto(p[0], p[1]) + 0.15, -p[1], (azar(k) - 0.5) * 1.6, 0.5, (azar(k + 7) - 0.5) * 1.6, 1.8, 0.2, 1.1, 0.16]); } n++; }
    if (!ix.length) return () => {}; const geo = guarda(new THREE.BufferGeometry()); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('aT', new THREE.Float32BufferAttribute(tt, 1)); geo.setIndex(ix);
    const m = guarda(new THREE.ShaderMaterial({ uniforms: { uT }, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, vertexShader: 'attribute float aT; varying float vT; void main(){ vT = aT; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: `uniform float uT; varying float vT; void main(){ if (vT > uT) discard; gl_FragColor = vec4(vec3(${noche ? '0.12' : '0.55'}), 0.3);${SALIDA}}` }));
    const o = new THREE.Mesh(geo, m); o.name = 'arrastre'; o.raycast = () => {}; o.renderOrder = 2; G.add(o); nacen(polvo, { color: 0xa8a49c, nombre: 'polvo-carga' }); return () => {};
  }
  if (hayAverias(sim, esc, variante || {})) montaAverias({ sim, esc, variante: variante || {}, g, G, THREE, cuando: cuando || (() => 0), alto, nacen, L, S, T, estado });
  montaPegado({ sim, g, G, THREE, VEH, cuando, alto, nacen, L, S, T, estado });      // rueda floja, humo del motor, portabicis, dibujo de los neumáticos, amortiguadores
  return { ponTiempo(t) { uT.value = t; for (const f of L) f(t); }, sobre(t, q) { for (const f of S) f(t, q); }, libera() { for (const f of L) if (f.libera) f.libera(); T.libera(); for (const x of tira) x.dispose(); G.removeFromParent(); } };
}

// ---------- Textura de gravilla: guijarros redondeados pintados uno a uno (relieve: la misma en gris) ----------
let gravaC = null;
function gravilla(T, relieve) {
  if (typeof document === 'undefined') return null;
  if (!gravaC) {
    const n = 1024, a = document.createElement('canvas'), b = document.createElement('canvas'); a.width = a.height = b.width = b.height = n; const x = a.getContext('2d'), y = b.getContext('2d'); x.fillStyle = '#59534b'; x.fillRect(0, 0, n, n); y.fillStyle = '#101010'; y.fillRect(0, 0, n, n);
    const C = [[168, 161, 150], [143, 137, 129], [188, 180, 166], [156, 142, 124], [198, 193, 183], [126, 122, 118], [176, 158, 134]];
    for (let i = 0; i < 9000; i++) {
      const r = 5 + 9 * azar(i + 0.2) ** 2, px = azar(i * 1.37) * n, py = azar(i * 2.71 + 4) * n, an = azar(i + 0.6) * 3.14, k = 0.62 + 0.38 * azar(i + 0.8), c = C[Math.floor(azar(i + 0.33) * 7)], br = 0.55 + 0.5 * (i / 9000) * (0.7 + 0.3 * azar(i + 0.5));
      for (const dx of [0, px < 20 ? n : px > n - 20 ? -n : null]) for (const dy of [0, py < 20 ? n : py > n - 20 ? -n : null]) { if (dx === null || dy === null) continue;
        x.save(); x.translate(px + dx, py + dy); x.rotate(an); const gr = x.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r); gr.addColorStop(0, `rgb(${c.map(v => Math.round(Math.min(255, v * br * 1.14))).join()})`); gr.addColorStop(0.7, `rgb(${c.map(v => Math.round(v * br)).join()})`); gr.addColorStop(1, `rgb(${c.map(v => Math.round(v * br * 0.55)).join()})`); x.fillStyle = gr; x.beginPath(); x.ellipse(0, 0, r, r * k, 0, 0, 7); x.fill(); x.restore();
        y.save(); y.translate(px + dx, py + dy); y.rotate(an); const g2 = y.createRadialGradient(0, 0, 0, 0, 0, r), v = 110 + Math.round(145 * i / 9000); g2.addColorStop(0, `rgb(${v},${v},${v})`); g2.addColorStop(0.6, `rgb(${v * 0.85 | 0},${v * 0.85 | 0},${v * 0.85 | 0})`); g2.addColorStop(1, 'rgba(20,20,20,.9)'); y.fillStyle = g2; y.beginPath(); y.ellipse(0, 0, r, r * k, 0, 0, 7); y.fill(); y.restore(); }
    }
    gravaC = [a, b];
  }
  const o = gravaC[relieve ? 1 : 0], t = T.lienzo(o.width, o.height, c => c.drawImage(o, 0, 0)); t.wrapS = t.wrapT = 1000; if (relieve) t.colorSpace = ''; return t;
}

// ---------- La baca y lo que ata ----------
const HB = 0.1;      // lo que levantan las barras de la baca sobre el techo
function baca(Q, c) {
  const z = c.P.techo + HB * 0.55 - 0.03, W = Math.min(0.6, c.a.W2 - 0.16), cx = c.q.x ?? -0.4, d = Math.min(0.55, c.L * 0.32); Q.mat('barra', () => Q.std(0x2b2d30, { roughness: 0.45, metalness: 0.6 }));
  for (const s of [-1, 1]) { Q.caja('barra', cx + s * d, z, 0, 0.055, 0.032, W * 2); for (const l of [-1, 1]) Q.caja('barra', cx + s * d, z - 0.05, l * (W - 0.03), 0.09, 0.1, 0.05); }
}
function atado(Q, c) {
  const b = c.q.atada, z0 = c.P.techo + 0.03, z1 = c.Z[0] + c.H + 0.006, w = c.W / 2 + 0.006, y = -(c.q.y ?? 0), W = Math.min(0.57, c.a.W2 - 0.2), cx = c.q.x ?? -0.4, d = Math.min(0.5, c.L * 0.3);
  if (b) {
    Q.mat('cincha', () => Q.std(0xe0641a, { roughness: 0.75 })); Q.mat('carraca', () => Q.std(0x9da2a6, { roughness: 0.35, metalness: 0.8 }));
    for (const s of [-1, 1]) { const x = cx + s * d; Q.caja('cincha', x, z1, y, 0.05, 0.006, w * 2); for (const l of [-1, 1]) { const zz = y + l * w, zb = l * W, h = Math.hypot(z1 - z0, zb - zz); Q.caja('cincha', x, (z0 + z1) / 2, (zz + zb) / 2, 0.05, h, 0.006, null, [Math.atan2(zb - zz, -(z1 - z0)), 0, 0]); } Q.caja('carraca', x, z1 - 0.12, y + w + 0.03, 0.07, 0.16, 0.035); }
  } else {
    Q.mat('cuerda', () => Q.std(0x9c8a63, { roughness: 0.95 })); const x = cx - 0.05, P = [[x - 0.06, z0, -W], [x + 0.02, (z0 + z1) / 2, y - w - 0.05], [x + 0.05, z1 + 0.004, y - w * 0.94], [x + 0.03, z1 + 0.012, y], [x - 0.02, z1 + 0.004, y + w * 0.95], [x + 0.04, (z0 + z1) / 2 - 0.05, y + w + 0.06], [x + 0.08, z0, W]];
    for (let i = 1; i < P.length; i++) Q.tubo('cuerda', P[i - 1], P[i], 0.006, null, 8);
  }
}

// ---------- Las cosas que se caen. Origen: centro de la base; x a lo largo (L), alto (H), z a lo ancho (W) ----------
const CARGAS = {
  // una nevera tumbada: la espalda abajo y las puertas arriba
  nevera(Q, THREE, c) {
    const { L, W, H } = c, r = 0.035, bl = Q.mat('blanco', () => Q.std(0xe9ecee, { roughness: 0.28, metalness: 0.05 })); Q.mat('gris', () => Q.std(0x53585d, { roughness: 0.6 })); Q.mat('cromo', () => Q.std(0xb6bcc1, { roughness: 0.25, metalness: 0.85 })); Q.mat('goma', () => Q.std(0x33373b, { roughness: 0.9 })); void bl;
    const redonda = (x0, x1, y0, y1) => { const f = new THREE.Shape(), w = W / 2 - r, a = (y1 - y0) / 2 - Math.min(r, (y1 - y0) / 4), R = Math.min(r, (y1 - y0) / 4); f.moveTo(-w, -a - R); f.lineTo(w, -a - R); f.absarc(w, -a, R, -Math.PI / 2, 0); f.lineTo(w + R, a); f.absarc(w, a, R, 0, Math.PI / 2); f.lineTo(-w, a + R); f.absarc(-w, a, R, Math.PI / 2, Math.PI); f.lineTo(-w - R, -a); f.absarc(-w, -a, R, Math.PI, Math.PI * 1.5); const b = 0.012, q = new THREE.ExtrudeGeometry(f, { depth: x1 - x0 - 2 * b, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 2, curveSegments: 5 }); q.rotateY(Math.PI / 2); q.translate(x0 + b, (y0 + y1) / 2, 0); return q; };
    Q.mete('blanco', redonda(-L / 2, L / 2, 0.03, H - 0.075)); Q.caja('goma', 0, H - 0.07, 0, L - 0.05, 0.02, W - 0.05); const xm = L / 2 - L * 0.32;      // puertas: congelador y nevera
    Q.mete('blanco', redonda(-L / 2 + 0.004, xm - 0.006, H - 0.062, H)); Q.mete('blanco', redonda(xm + 0.006, L / 2 - 0.004, H - 0.062, H));
    for (const [x, l] of [[xm - 0.24, 0.36], [xm + 0.18, 0.26]]) { Q.tubo('cromo', [x - l / 2, H + 0.035, W / 2 - 0.07], [x + l / 2, H + 0.035, W / 2 - 0.07], 0.011); for (const s of [-1, 1]) Q.tubo('cromo', [x + s * l * 0.42, H - 0.01, W / 2 - 0.07], [x + s * l * 0.42, H + 0.035, W / 2 - 0.07], 0.008); }
    for (let i = 0; i < 16; i++) Q.tubo('gris', [-L / 2 + 0.2 + i * (L - 0.45) / 15, 0.014, -W / 2 + 0.07], [-L / 2 + 0.2 + i * (L - 0.45) / 15, 0.014, W / 2 - 0.07], 0.005, null, 6); Q.caja('gris', -L / 2 + 0.1, 0.02, 0, 0.17, 0.05, W - 0.1);      // rejilla y compresor
    for (const x of [-1]) for (const z of [-1, 1]) Q.tubo('goma', [x * L / 2, 0.08 + 0.4 * (z > 0 ? 1 : 0), z * (W / 2 - 0.08)], [x * (L / 2 + 0.025), 0.08 + 0.4 * (z > 0 ? 1 : 0), z * (W / 2 - 0.08)], 0.02);
  },
  caja(Q, THREE, c) {
    const { L, W, H } = c, d = c.i; const t = Q.lienzo(512, 512, (x, w) => { x.fillStyle = '#b58a57'; x.fillRect(0, 0, w, w); for (let i = 0; i < 2600; i++) { x.fillStyle = `rgba(${azar(i) < 0.5 ? '90,60,30' : '225,190,140'},${0.05 + 0.07 * azar(i + 0.2)})`; x.fillRect(azar(i + 0.4) * w, azar(i + 0.6) * w, 2 + 26 * azar(i + 0.8), 1.4); } x.strokeStyle = 'rgba(70,45,22,.55)'; x.lineWidth = 5; x.strokeRect(3, 3, w - 6, w - 6);
      x.fillStyle = 'rgba(45,32,20,.8)'; for (const p of [350, 410]) { x.beginPath(); x.moveTo(p, 350); x.lineTo(p + 22, 385); x.lineTo(p + 8, 385); x.lineTo(p + 8, 440); x.lineTo(p - 8, 440); x.lineTo(p - 8, 385); x.lineTo(p - 22, 385); x.fill(); } x.fillRect(325, 452, 112, 6); });
    Q.mat('carton', () => Q.std(0xffffff, { map: t, roughness: 0.92 })); Q.mat('celo', () => Q.std(0xc9a876, { roughness: 0.3 }));
    Q.caja('carton', 0, H / 2, 0, L, H, W); Q.caja('celo', 0, H + 0.001, 0, L * 1.001, 0.003, 0.06); for (const s of [-1, 1]) Q.caja('celo', s * (L / 2 + 0.001), H - 0.07, 0, 0.003, 0.14, 0.06); void d;
  },
  tablones(Q, THREE, c) {
    const { L, W, H } = c, t = Q.lienzo(1024, 128, (x, w, h) => { x.fillStyle = '#c79d63'; x.fillRect(0, 0, w, h); for (let i = 0; i < 90; i++) { x.strokeStyle = `rgba(${azar(i) < 0.6 ? '120,78,38' : '232,200,150'},${0.12 + 0.2 * azar(i + 0.3)})`; x.lineWidth = 0.8 + 2 * azar(i + 0.5); x.beginPath(); const y = azar(i + 0.7) * h; x.moveTo(0, y); for (let k = 0; k <= 10; k++) x.lineTo(k * w / 10, y + 5 * Math.sin(k * 0.7 + i)); x.stroke(); } for (let i = 0; i < 6; i++) { x.fillStyle = 'rgba(92,56,26,.75)'; x.beginPath(); x.ellipse(azar(i + 9) * w, azar(i + 9.4) * h, 9, 6, 0, 0, 7); x.fill(); } });
    Q.mat('madera', () => Q.std(0xffffff, { map: t, roughness: 0.85, vertexColors: true })); const nz = 4, ny = Math.max(1, Math.round(H / 0.05)), a = W / nz; for (let j = 0; j < ny; j++) for (let i = 0; i < nz; i++) { const n = j * 9 + i, l = L * (0.94 + 0.06 * azar(n + 0.2)); Q.caja('madera', (azar(n) - 0.5) * 0.12, (j + 0.5) * H / ny, (i + 0.5) * a - W / 2, l, H / ny - 0.004, a - 0.008, new THREE.Color().setScalar(0.82 + 0.25 * azar(n + 0.6)), [0, (azar(n + 0.8) - 0.5) * 0.012, 0]); }
  },
  maleta(Q, THREE, c) {
    const { L, W, H } = c; Q.mat('tela', () => Q.std(c.q.color ?? 0x7a1f2b, { roughness: 0.55 })); Q.mat('negro', () => Q.std(0x1b1c1e, { roughness: 0.7 })); const b = 0.03, f = new THREE.Shape(), w = W / 2 - 0.06, l = L / 2 - 0.06; f.absarc(l, w, 0.06, 0, Math.PI / 2); f.absarc(-l, w, 0.06, Math.PI / 2, Math.PI); f.absarc(-l, -w, 0.06, Math.PI, Math.PI * 1.5); f.absarc(l, -w, 0.06, Math.PI * 1.5, Math.PI * 2);
    const q = new THREE.ExtrudeGeometry(f, { depth: H - 2 * b, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 3, curveSegments: 6 }); q.rotateX(-Math.PI / 2); q.translate(0, b, 0); Q.mete('tela', q); for (let i = -2; i <= 2; i++) Q.caja('tela', 0, H + 0.004, i * W * 0.17, L * 0.8, 0.014, 0.03); Q.caja('negro', 0, H / 2, 0, L + 0.066, 0.014, W + 0.066); Q.tubo('negro', [L / 2 + 0.05, H / 2, -0.1], [L / 2 + 0.05, H / 2, 0.1], 0.013);
  },
  colchon(Q, THREE, c) {
    const { L, W, H } = c, F = [], n = 26, m = 20; Q.mat('tela', () => Q.std(0xf0ede4, { roughness: 0.9, side: THREE.DoubleSide })); Q.mat('ribete', () => Q.std(0x7d93b5, { roughness: 0.8 }));
    for (let i = 0; i <= n; i++) { const f = []; for (let j = 0; j <= m; j++) { const x = i / n * 2 - 1, z = j / m * 2 - 1, e = Math.min(1 - Math.abs(x), 1 - Math.abs(z)); f.push([x * L / 2, H - 0.03 + 0.03 * suave(e * 9) - 0.022 * Math.abs(Math.cos(i * Math.PI / 4) * Math.cos(j * Math.PI / 4)), z * W / 2]); } F.push(f); }
    Q.piel('tela', F); Q.caja('tela', 0, H / 2 - 0.02, 0, L, H - 0.05, W); for (const y of [0.02, H - 0.035]) { for (const s of [-1, 1]) { Q.tubo('ribete', [-L / 2, y, s * W / 2], [L / 2, y, s * W / 2], 0.012, null, 8); Q.tubo('ribete', [s * L / 2, y, -W / 2], [s * L / 2, y, W / 2], 0.012, null, 8); } }
  },
};

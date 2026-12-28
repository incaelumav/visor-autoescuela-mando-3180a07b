// piezas_carretera_real.js — lo que se ve en «Accidentes reales: carretera» y no estaba en las demás piezas. Lo llama piezas_temario.js:
//   montaReal(sim, lista, THREE, grupo, cuando) → { ponTiempo(t), libera() }      lista: campo «real» de la escena o de la versión
//   agua:    { u0, u1, hacia: 1 (hacia la derecha del sentido +) | -1, alto, sube: metros por segundo, tope }      riada que cruza la carretera
//   piedras: { pts: [[u, der, tamaño, giro], …], barro: [u, der, radio] }      desprendimiento (los golpes son via.obstaculos de tipo «roca»)
//   talud:   { u0, u1, lado: 1 | -1, alto, fuera }      desmonte de roca junto a la carretera
//   humo:    { u0, u1, der (del fuego), v }      incendio en el campo y su humo, que cruza la carretera
//   granizo: { u0, u1, bajo: [u0, u1] (tramo a cubierto) }      cae y cuaja
//   rueda:   { tras: 'K:suelta', de: 'K', camino: [[segundos, metros por delante, der], …] }      rueda suelta rodando
//   sol:     { az, el }      resplandor del sol bajo, visto de frente
//   camino:  { u, lado: 1 (derecha) | -1 (izquierda), ancho, largo, radio }      camino de tierra que sale de la carretera
// Todo depende solo del segundo t (la línea de tiempo puede ir hacia atrás o saltar). No pone luces de verdad. No importa three: se le pasa.
import { DT } from './sim.js?v=eaf0de44ca';
import { taller } from './piezas_util.js?v=eaf0de44ca';
const lim = (x, a, b) => Math.max(a, Math.min(b, x)), suave = x => { x = lim(x, 0, 1); return x * x * (3 - 2 * x); };
const azar = n => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
const ruido = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = suave(x - i), g = suave(y - j), h = (a, b) => azar(a * 57.3 + b * 131.9); return (h(i, j) * (1 - f) + h(i + 1, j) * f) * (1 - g) + (h(i, j + 1) * (1 - f) + h(i + 1, j + 1) * f) * g; };
const RUIDO = `float hz(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float rz(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hz(i), hz(i + vec2(1, 0)), f.x), mix(hz(i + vec2(0, 1)), hz(i + vec2(1, 1)), f.x), f.y); }
  float rf(vec2 p){ return rz(p) * 0.55 + rz(p * 2.3 + 7.1) * 0.3 + rz(p * 5.1 + 3.7) * 0.15; }`;

export function montaReal(sim, lista, THREE, raiz, cuando) {
  const g = sim.g, G = new THREE.Group(); G.name = 'carretera-real'; raiz.add(G); const T = taller(THREE, G), L = [], tira = [], uT = { value: 0 }, guarda = x => { tira.push(x); return x; };
  const alto = (x, y) => (g.altura ? g.alturaEn(x, y) : 0), en = (u, der, y = 0) => { const p = g.xy(u, -der); return [p[0], alto(p[0], p[1]) + y, -p[1]]; }, rumbo = u => g.eje(u)[2];
  const pon = (geo, m, n, sombra = false) => { const o = new THREE.Mesh(guarda(geo), m); o.name = n; o.castShadow = sombra; o.receiveShadow = true; G.add(o); return o; };
  // malla de una rejilla de puntos [x, y, z]; uv y color opcionales
  const rejilla = (F, uv, color, tam = 4) => {
    const n = F[0].length, P = [], U = [], C = [], ix = []; F.forEach((f, i) => f.forEach((p, j) => { P.push(...p); if (uv) U.push(...uv(i, j)); if (color) C.push(...color(i, j)); }));
    for (let i = 0; i < F.length - 1; i++) for (let j = 0; j < n - 1; j++) { const a = i * n + j, b = a + n; ix.push(a, b, a + 1, b, b + 1, a + 1); }
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); if (uv) q.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); if (color) q.setAttribute('color', new THREE.Float32BufferAttribute(C, tam)); q.setIndex(ix); q.computeVertexNormals(); return q;
  };
  const haciaArriba = q => { const N = q.attributes.normal; for (let i = 0; i < N.count; i++) N.setXYZ(i, 0, 1, 0); return q; };
  // carteles (caras que miran a la cámara) movidos en el sombreador; ini: por cada uno, dos vec4
  const nube = (n, ini, vertex, fragment, extra = {}, orden = 7, suma = false) => {
    const q = new THREE.InstancedBufferGeometry(); q.instanceCount = n; q.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); q.setIndex([0, 1, 2, 0, 2, 3]);
    const A = new Float32Array(n * 4), B = new Float32Array(n * 4); for (let i = 0; i < n; i++) { const [a, b] = ini(i); A.set(a, i * 4); B.set(b, i * 4); } q.setAttribute('aA', new THREE.InstancedBufferAttribute(A, 4)); q.setAttribute('aB', new THREE.InstancedBufferAttribute(B, 4));
    const m = guarda(new THREE.ShaderMaterial({ uniforms: { uT, ...extra }, vertexShader: 'attribute vec4 aA, aB; uniform float uT; varying vec2 vP; varying vec4 vD;\n' + vertex, fragmentShader: 'uniform float uT; varying vec2 vP; varying vec4 vD;\n' + RUIDO + fragment, transparent: true, depthWrite: false, ...(suma ? { blending: THREE.AdditiveBlending } : {}) }));
    const o = pon(q, m, 'nube'); o.frustumCulled = false; o.raycast = () => {}; o.renderOrder = orden; o.receiveShadow = false; return o;
  };
  const SALIDA = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
  // piedra: una bola con cortes planos
  const piedra = (sem, detalle = 3) => {
    const q = new THREE.IcosahedronGeometry(0.5, detalle), P = q.attributes.position, V = new THREE.Vector3(), corte = [0, 1, 2, 3, 4, 5, 6, 7].map(i => [new THREE.Vector3(azar(sem + i) - 0.5, azar(sem + i + 0.3) - 0.5, azar(sem + i + 0.6) - 0.5).normalize(), 0.3 + 0.12 * azar(sem + i + 0.9)]);
    for (let i = 0; i < P.count; i++) { V.fromBufferAttribute(P, i); for (const [n, d] of corte) { const x = V.dot(n); if (x > d) V.addScaledVector(n, d - x); } V.multiplyScalar(0.97 + 0.07 * ruido(V.x * 9 + sem, V.y * 9 + V.z * 7)); P.setXYZ(i, V.x, V.y, V.z); }
    q.computeVertexNormals(); return q;
  };

  const HAZ = {
    agua(q) {
      const W = 75, nU = 40, nL = 110, hacia = q.hacia === -1 ? -1 : 1, um = (q.u0 + q.u1) / 2, r0 = (q.u1 - q.u0) / 2, D0 = Math.max(g.pavDer(um, 1), 4), F = [], C = [];
      const ancho = lat => r0 * (1 + 0.16 * Math.sin(lat * 0.13 + 1) + 0.1 * Math.sin(lat * 0.31)) * (1 + lim((Math.abs(lat) - D0 - 2) * 0.03, 0, 0.5));
      for (let j = 0; j <= nL; j++) { const der = -W + 2 * W * j / nL, f = [], R = ancho(der); for (let i = 0; i <= nU; i++) { const x = i / nU * 2 - 1, b = 1 - x * x; f.push(en(um + x * R * 1.06, der, (q.alto ?? 0.3) - 0.34 * (1 - suave(b * 2.4)) + 0.025 * (ruido(i * 0.7, j * 0.9) - 0.5) * Math.min(1, b * 3))); C.push(x, der); } F.push(f); }
      const m = guarda(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.22, metalness: 0, transparent: true, depthWrite: false, envMapIntensity: 0.55, side: THREE.DoubleSide }));
      const X = `vQ.x * ${r0.toFixed(1)}`, Y = v => `(vQ.y - ${(hacia * v).toFixed(2)} * uT)`;
      m.onBeforeCompile = s => { s.uniforms.uT = uT; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aQ; varying vec2 vQ;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvQ = aQ;');
        s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uT; varying vec2 vQ;\n' + RUIDO).replace('#include <color_fragment>', `#include <color_fragment>
          float onda = rf(vec2(${X} * 1.5, ${Y(2.6)} * 0.45)), fina = rf(vec2(${X} * 4.5, ${Y(1.7)} * 1.3) + 9.0), orilla = 1.0 - abs(vQ.x);
          float espuma = smoothstep(0.62, 0.78, onda * 0.55 + fina * 0.5) * 0.5 + smoothstep(0.16, 0.0, abs(orilla - 0.09 - 0.05 * onda)) * smoothstep(0.42, 0.62, fina) * 0.5;
          diffuseColor.rgb = mix(mix(vec3(0.17, 0.105, 0.052), vec3(0.30, 0.205, 0.115), onda), vec3(0.62, 0.55, 0.45), espuma);
          diffuseColor.a = smoothstep(0.0, 0.14, orilla + (fina - 0.5) * 0.06) * (0.93 + 0.07 * onda);`).replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
          { vec2 a = vec2(${X} * 2.2, ${Y(2.2)} * 1.1); float e = 0.12, n0 = rf(a), nx = rf(a + vec2(e, 0.0)) - n0, ny = rf(a + vec2(0.0, e)) - n0; normal = normalize(normal + (viewMatrix * vec4(nx, 0.0, ny, 0.0)).xyz * 1.6); }`); };
      m.customProgramCacheKey = () => 'riada' + r0.toFixed(1) + hacia; const geo = rejilla(F); geo.setAttribute('aQ', new THREE.Float32BufferAttribute(C, 2)); const o = pon(geo, m, 'riada'); o.renderOrder = 5; o.raycast = () => {};
      L.push(t => { o.position.y = Math.min(q.tope ?? 0.2, (q.sube || 0) * t); });
      T.mat('rama', () => T.std(0x4a3320, { roughness: 0.95 })); const R = []; for (let i = 0; i < 7; i++) { const c = guarda(new THREE.CylinderGeometry(0.03, 0.06, 0.8 + 1.6 * azar(i + 3), 6)); c.rotateZ(Math.PI / 2); const x = new THREE.Mesh(c, T.mats.rama); x.name = 'rama'; x.castShadow = true; G.add(x); R.push([x, azar(i + 20), (azar(i + 40) - 0.5) * 1.1, azar(i + 60)]); }      // ramas que arrastra
      L.push(t => { for (const [x, f, k, a] of R) { const d = ((f * 2 * W + t * (2 + 0.5 * a)) % (2 * W)) - W; x.position.set(...en(um + k * r0, hacia * d, (q.alto ?? 0.3) + o.position.y)); x.rotation.y = rumbo(um) + a * 6 + 0.5 * Math.sin(t * 0.6 + a * 9); x.visible = Math.abs(d) < W - 4; } });
    },
    piedras(q) {
      T.mat('piedra', () => T.std(0xffffff, { vertexColors: true, roughness: 0.96, flatShading: true })); const COL = [0x8d8172, 0x7a6f63, 0x9a8c78, 0x6d655c], E = (x, y, z) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z)), Mz = (p, r, s) => new THREE.Matrix4().compose(new THREE.Vector3(...p), r, new THREE.Vector3(...s));
      q.pts.forEach(([u, der, tam, giro], i) => T.mete('piedra', piedra(i * 13.7 + 2), Mz(en(u, der, tam * 0.3), E(azar(i) * 0.6, giro ?? azar(i + 5) * 6, azar(i + 8) * 0.5), [tam, tam * 0.78, tam * 0.92]), COL[i % 4]));
      if (!q.barro) return; const [u, der, r] = q.barro, F = []; for (let j = 0; j <= 7; j++) { const f = []; for (let i = 0; i <= 40; i++) { const a = i / 40 * 2 * Math.PI, k = r * (0.8 + 0.4 * ruido(Math.cos(a) * 2 + 5, Math.sin(a) * 2 + 5)) * j / 7; f.push(en(u + Math.cos(a) * k * 1.5, der + Math.sin(a) * k, 0.016)); } F.push(f); }
      const m = guarda(new THREE.MeshStandardMaterial({ color: 0x5d4a35, roughness: 0.75, transparent: true, vertexColors: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, side: THREE.DoubleSide })); pon(haciaArriba(rejilla(F, null, j => [1, 1, 1, 0.85 * (1 - (j / 7) ** 2)])), m, 'barro').renderOrder = 2;
      for (let i = 0; i < 70; i++) { const a = azar(i + 70) * 6.283, k = r * 1.25 * Math.sqrt(azar(i + 200)), s = 0.05 + 0.13 * azar(i + 300) ** 2; T.mete('piedra', piedra(i, 1), Mz(en(u + Math.cos(a) * k * 1.5, der + Math.sin(a) * k, s * 0.25), E(azar(i) * 3, azar(i + 1) * 6, 0), [s, s, s]), COL[i % 4]); }
    },
    talud(q) {
      const s = q.lado === -1 ? -1 : 1, H = q.alto ?? 7, a0 = q.fuera ?? 2, nU = Math.round((q.u1 - q.u0) / 1.1), K = [[0, -0.45], [0.35, 0.05], [0.9, 0.2], [1.4, 0.36], [2.1, 0.52], [2.7, 0.68], [3.5, 0.84], [4.3, 0.97], [6, 1.04], [9, 1.0], [14, 0.62], [20, 0.16], [25, -0.1]], F = [];
      for (let i = 0; i <= nU; i++) { const u = q.u0 + (q.u1 - q.u0) * i / nU, k = suave(Math.min(u - q.u0, q.u1 - u) / 16), h = H * k * (0.82 + 0.36 * ruido(u * 0.09, 3)); F.push(K.map(([d, y], j) => { const roca = j > 0 && j < 9 ? 1 : 0.25, n = ruido(u * 0.6, j * 1.7) - 0.5, n2 = ruido(u * 0.23 + 9, j * 0.8) - 0.5; return en(u + roca * n * 0.7, s * (g.pavDer(u, s) + a0 + Math.max(0, d * (0.55 + 0.45 * k) - roca * (n * 1.1 + n2 * 1.3) * k * (j > 1 ? 1 : 0.3))), (y < 0 ? y : y * h) + (j > 0 && j < 12 ? roca * n2 * 0.9 * k : 0) - (1 - k) * 0.5); })); }
      const hierba = new THREE.Color(0x6f7446), CR = [0x9b8a72, 0x8a7a66, 0xa89678, 0x7c7060].map(c => new THREE.Color(c)), c = new THREE.Color(), geo = guarda(rejilla(F, null, (i, j) => { c.copy(CR[Math.floor(azar(Math.floor(j * 0.9 + ruido(i * 0.12, 5) * 2.5) * 7.7) * 4)]).multiplyScalar(0.72 + 0.5 * ruido(i * 0.8, j * 1.3)); c.lerp(hierba, suave((j - 7) / 2)); return [c.r, c.g, c.b]; }, 3)).toNonIndexed(); geo.computeVertexNormals();
      pon(geo, guarda(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true, side: THREE.DoubleSide })), 'talud', true);
    },
    humo(q) {
      const V = q.v ?? 4.5, sg = q.der > 0 ? -1 : 1, um = (q.u0 + q.u1) / 2, [x0, , z0] = en(um, 0), a = rumbo(um), Lu = (q.u1 - q.u0) / 2, vida = 17, v2 = (x, y) => `vec2(${x.toFixed(5)}, ${y.toFixed(5)})`, du = v2(Math.cos(a), -Math.sin(a)), dl = v2(Math.sin(a) * sg, Math.cos(a) * sg), D = Math.abs(q.der).toFixed(1);
      // el humo: nace en el frente del fuego y el viento lo tumba sobre la carretera
      nube(q.n ?? 520, i => [[azar(i) * 2 - 1, azar(i + 0.31), azar(i + 0.62), azar(i + 0.17)], [azar(i + 0.77), azar(i + 0.49), azar(i + 0.93), azar(i + 0.05)]], `
        void main(){ float e = fract(uT / ${vida.toFixed(1)} + aA.y), s = e * ${vida.toFixed(1)}, l = -${D} + (${V.toFixed(2)} * (0.75 + 0.5 * aB.x)) * s, uu = aA.x * ${Lu.toFixed(1)} * (1.0 + 0.25 * e) + sin(s * 0.5 + aB.y * 6.3) * 1.5, r = 1.8 + 6.6 * sqrt(e) * (0.7 + 0.6 * aA.w);
          vec2 b = ${v2(x0, z0)} + ${du} * uu + ${dl} * l; vec3 p = vec3(b.x, r * 0.35 + (0.15 + 0.85 * aA.z * aA.z) * s * 1.15, b.y);
          vP = position.xy; vec4 c = viewMatrix * vec4(p, 1.0); float d = -c.z; vD = vec4(smoothstep(0.0, 0.05, e) * pow(1.0 - e, 0.8) * smoothstep(1.5, 7.0, d), aB.z * 40.0, e, p.y); c.xy += position.xy * r; gl_Position = projectionMatrix * c; }`,
        `uniform vec3 uC; uniform float uA; void main(){ float r = length(vP); if (r > 1.0) discard; vec2 q = vP * 1.5 + vD.y + vec2(uT * 0.05, -uT * 0.07); float n = rf(q), a = smoothstep(1.0, 0.15, r + (n - 0.5) * 0.9) * vD.x * uA; if (a < 0.004) discard; gl_FragColor = vec4(uC * (0.62 + 0.55 * n + 0.15 * vP.y) * mix(0.72, 1.0, smoothstep(0.0, 0.35, vD.z)), a);${SALIDA}}`, { uC: { value: new THREE.Color(q.color ?? 0xa8a29b) }, uA: { value: q.denso ?? 0.46 } }, 8).name = 'humo';
      // las llamas y el suelo quemado
      nube(200, i => [[azar(i + 9) * 2 - 1, azar(i + 9.3), azar(i + 9.6), azar(i + 9.9)], [azar(i + 8.1), 0, 0, 0]], `
        void main(){ float e = fract(uT * (0.9 + aA.w) + aA.y), l = -${D} - 2.5 * aA.z + e * 0.7, uu = aA.x * ${Lu.toFixed(1)}, h = 0.8 + 1.8 * aB.x; vec2 b = ${v2(x0, z0)} + ${du} * uu + ${dl} * l; vP = position.xy; vD = vec4((1.0 - e) * smoothstep(0.0, 0.15, e), aB.x * 30.0, e, 0.0);
          vec4 c = viewMatrix * vec4(b.x, e * h * 0.8, b.y, 1.0); c.xy += position.xy * vec2(0.42, 0.75) * h * (1.0 - 0.5 * e); gl_Position = projectionMatrix * c; }`,
        `void main(){ float n = rf(vP * vec2(2.2, 1.2) + vec2(vD.y, -uT * 2.2)), r = length(vP * vec2(1.0 + 0.6 * max(vP.y, 0.0), 1.0)), a = smoothstep(1.0, 0.3, r + (n - 0.5) * 1.0) * vD.x; if (a < 0.01) discard; gl_FragColor = vec4(mix(vec3(2.6, 0.55, 0.08), vec3(3.2, 1.7, 0.35), a), a * 0.8);${SALIDA}}`, {}, 7, true).name = 'llamas';
      const F = []; for (let i = 0; i <= 40; i++) { const u = q.u0 - 5 + (q.u1 - q.u0 + 10) * i / 40, f = []; for (let j = 0; j <= 8; j++) f.push(en(u, q.der - sg * (-2.5 + 17 * j / 8 + 2 * (ruido(i * 0.4, j) - 0.5)), -0.19)); F.push(f); }
      pon(haciaArriba(rejilla(F, null, (i, j) => [1, 1, 1, 0.92 * lim(Math.min(i / 4, (40 - i) / 4, j / 1.5, (8 - j) / 2), 0, 1)])), guarda(new THREE.MeshStandardMaterial({ color: 0x17130f, roughness: 1, transparent: true, vertexColors: true, depthWrite: false, side: THREE.DoubleSide })), 'quemado');
    },
    granizo(q) {
      const [b0, b1] = q.bajo || [1e6, 1e6], n = q.n ?? 5200, I = new THREE.InstancedMesh(guarda(new THREE.IcosahedronGeometry(0.5, 0)), guarda(new THREE.MeshStandardMaterial({ color: 0xf2f6fa, roughness: 0.35 })), n), M = new THREE.Matrix4(), D = Math.max(g.pavDer(0, 1), g.pavDer(0, -1)) + 3; let k = 0;
      for (let i = 0; k < n && i < n * 3; i++) { const u = q.u0 + (q.u1 - q.u0) * azar(i + 0.13), der = (azar(i + 0.57) * 2 - 1) * D; if (u > b0 && u < b1) continue; const s = 0.018 + 0.03 * azar(i + 0.8); M.makeScale(s, s, s); M.setPosition(...en(u, der, s * 0.4)); I.setMatrixAt(k++, M); }
      I.count = k; I.name = 'granizo-suelo'; I.frustumCulled = false; I.raycast = () => {}; G.add(I); tira.push({ dispose: () => I.dispose() });
      const F = [], U = []; for (let i = 0; i <= 120; i++) { const u = q.u0 + (q.u1 - q.u0) * i / 120, f = []; for (let j = 0; j <= 24; j++) { const d = (j / 12 - 1) * D; f.push(en(u, d, 0.013)); U.push(u, d); } F.push(f); }      // capa blanquecina
      const h = guarda(new THREE.MeshStandardMaterial({ color: 0xe9eef2, roughness: 0.7, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, side: THREE.DoubleSide }));
      h.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aQ; varying vec2 vQ;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvQ = aQ;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vQ;\n' + RUIDO).replace('#include <color_fragment>', `#include <color_fragment>
        float ab = smoothstep(${(b0 - 1).toFixed(1)}, ${(b0 + 1).toFixed(1)}, vQ.x) * (1.0 - smoothstep(${(b1 - 1).toFixed(1)}, ${(b1 + 1).toFixed(1)}, vQ.x)), gr = rz(vQ * 26.0), mz = rf(vQ * vec2(0.25, 1.4)); diffuseColor.a = (1.0 - ab) * smoothstep(0.42, 0.9, mz * 0.7 + gr * 0.45) * 0.75;`); }; h.customProgramCacheKey = () => 'granizo' + b0 + b1;
      const geo2 = haciaArriba(rejilla(F)); geo2.setAttribute('aQ', new THREE.Float32BufferAttribute(U, 2)); pon(geo2, h, 'granizo-capa').renderOrder = 2;
      // lo que cae y rebota: una caja que va con la cámara; bajo el puente no cae
      const p0 = en(b0 < 1e5 ? (b0 + b1) / 2 : 0, 0), a = rumbo(0), mitad = (b1 - b0) / 2 || -1;
      nube(2600, i => [[azar(i + 0.21), azar(i + 0.43), azar(i + 0.65), azar(i + 0.87)], [azar(i + 0.11), azar(i + 0.33), 0, 0]], `
        void main(){ float T = 1.5, x = uT / T + aA.y, e = fract(x), vez = floor(x); vec2 p = vec2(fract(aA.x + vez * 0.371), fract(aA.z + vez * 0.713)) * 34.0; p = mod(p - cameraPosition.xz + 17.0, 34.0) - 17.0 + cameraPosition.xz;
          float s = e * T, h = s < 1.0 ? 13.0 * (1.0 - s) : (aB.x * 1.6 + 0.6) * (s - 1.0) * (1.0 - (s - 1.0) * 2.0) * 2.0; vec2 rb = s < 1.0 ? vec2(0.0) : (aB.xy - 0.5) * 2.2 * (s - 1.0); vec3 w = vec3(p.x + rb.x, h + 0.02, p.y + rb.y);
          vec2 r = w.xz - vec2(${p0[0].toFixed(2)}, ${p0[2].toFixed(2)}); float al = abs(r.x * ${Math.cos(a).toFixed(5)} - r.y * ${Math.sin(a).toFixed(5)}); vP = position.xy; vec4 c = viewMatrix * vec4(w, 1.0); float d = -c.z; vD = vec4(smoothstep(1.2, 3.0, d) * (1.0 - smoothstep(13.0, 17.0, d)) * step(${mitad.toFixed(2)}, al), 0.0, 0.0, 0.0);
          float t = 0.013 + 0.012 * aA.w; c.xy += position.xy * vec2(t, s < 1.0 ? t * 4.5 : t) * max(1.0, d * 0.09); gl_Position = projectionMatrix * c; }`,
        `void main(){ float r = length(vP), a = smoothstep(1.0, 0.5, r) * vD.x; if (a < 0.01) discard; gl_FragColor = vec4(vec3(0.93, 0.96, 1.0), a * 0.9);${SALIDA}}`, {}, 7).name = 'granizo';
    },
    rueda(q) {
      const O = new THREE.Group(), Q = taller(THREE, O), EJE = () => new THREE.Matrix4().makeRotationX(Math.PI / 2), R = 0.5, w = 0.14, V2 = p => new THREE.Vector2(...p); O.name = 'rueda-suelta'; G.add(O); Q.mat('goma', () => Q.std(0x151515, { roughness: 0.92 })); Q.mat('llanta', () => Q.std(0xb9bdc1, { roughness: 0.4, metalness: 0.7, side: THREE.DoubleSide }));
      Q.mete('goma', new THREE.LatheGeometry([[0.29, -w], [0.42, -w], [0.48, -w * 0.92], [R, -w * 0.7], [R, w * 0.7], [0.48, w * 0.92], [0.42, w], [0.29, w]].map(V2), 40), EJE());
      for (let i = 0; i < 40; i++) for (const z of [-0.06, 0.06]) Q.mete('goma', new THREE.BoxGeometry(0.018, 0.045, 0.085), new THREE.Matrix4().makeRotationZ(i / 40 * 2 * Math.PI).multiply(new THREE.Matrix4().makeTranslation(R - 0.002, 0, z)));
      Q.mete('llanta', new THREE.LatheGeometry([[0.05, 0.03], [0.17, 0.03], [0.2, -0.05], [0.27, -0.08], [0.29, -0.13], [0.3, -0.13], [0.3, 0.13], [0.28, 0.13], [0.27, 0.0], [0.17, 0.05], [0.05, 0.05]].map(V2), 32), EJE());
      for (let i = 0; i < 10; i++) { const a = i / 10 * 2 * Math.PI, x = Math.cos(a) * 0.125, y = Math.sin(a) * 0.125; Q.tubo('goma', [x, y, 0.02], [x, y, 0.085], 0.016, null, 8); } Q.cierra(O, 'rueda-');
      const sitio = sitioRueda(sim, q, cuando); L.push(Object.assign(t => { const p = sitio(t); O.visible = !!p; if (!p) return; const [x, y, z] = en(p.u, p.der), i = p.cae * 1.45; O.position.set(x, y + p.h + 0.5 * Math.cos(i) + 0.14 * Math.sin(i), z); O.rotation.set(0, 0, 0); O.rotateY(rumbo(p.u) + p.giro); O.rotateX(i); O.rotateZ(-p.m / 0.5); }, { libera: () => Q.libera() }));
    },
    sol(q) {
      const az = (q.az ?? 205) * Math.PI / 180, el = (q.el ?? 9) * Math.PI / 180, d = new THREE.Vector3(Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el));
      const halo = T.lienzo(256, 256, (c, w) => { const r = c.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); r.addColorStop(0, 'rgba(255,244,220,1)'); r.addColorStop(0.06, 'rgba(255,236,196,.95)'); r.addColorStop(0.2, 'rgba(255,206,140,.42)'); r.addColorStop(0.5, 'rgba(255,180,110,.13)'); r.addColorStop(1, 'rgba(255,170,100,0)'); c.fillStyle = r; c.fillRect(0, 0, w, w); });
      const m = guarda(new THREE.ShaderMaterial({ uniforms: { uM: { value: halo }, uD: { value: d }, uF: { value: q.fuerza ?? 1 } }, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, toneMapped: false,
        vertexShader: `uniform vec3 uD; varying vec2 vU; varying float vF; void main(){ vU = uv; vec4 c = viewMatrix * vec4(uD, 0.0); vF = smoothstep(0.35, 0.95, -c.z) * (1.0 - smoothstep(4.0, 14.0, cameraPosition.y)); if (c.z > -0.05) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; } vec4 p = projectionMatrix * vec4(c.xyz * 300.0, 1.0); p.xy += position.xy * vec2(projectionMatrix[0][0], projectionMatrix[1][1]) * 1.5 * p.w; gl_Position = vec4(p.xy / p.w, 0.0, 1.0); }`,
        fragmentShader: 'uniform sampler2D uM; uniform float uF; varying vec2 vU; varying float vF; void main(){ vec4 c = texture2D(uM, vU); gl_FragColor = vec4(c.rgb * c.a * vF * uF * 0.85, 1.0); }' })), o = pon(new THREE.PlaneGeometry(1, 1), m, 'sol-bajo'); o.frustumCulled = false; o.renderOrder = 9; o.raycast = () => {};
    },
    camino(q) {
      const s = q.lado === -1 ? -1 : 1, W = (q.ancho ?? 4.5) / 2, D = g.pavDer(q.u, s) - 0.05, l = q.largo ?? 70, r = q.radio ?? 5, F = [], U = [], n = 60, tex = T.textura(new URL('./texturas/gravelly_sand_diff_1k.jpg', import.meta.url).href), nor = T.textura(new URL('./texturas/gravelly_sand_nor_gl_1k.jpg', import.meta.url).href, 1, false);
      for (let i = 0; i <= n; i++) { const d = l * (i / n) ** 1.7, mitad = W + r * (1 - Math.sqrt(1 - (1 - Math.min(1, d / r)) ** 2)), y = 0.022 - 0.16 * suave((d - 3) / 9), f = []; for (let j = 0; j <= 10; j++) { const x = j / 5 - 1, borde = Math.abs(x) === 1, rodada = Math.exp(-(((Math.abs(x) - 0.42) / 0.16) ** 2)) * 0.035; f.push(en(q.u + x * (mitad + (borde ? 0.7 : 0)), s * (D + d), borde ? y - 0.45 : y - (d > 2 ? rodada : 0))); U.push([x * mitad / 2.4, d / 2.4]); } F.push(f); }
      pon(rejilla(F, (i, j) => U[i * 11 + j]), guarda(new THREE.MeshStandardMaterial({ color: 0xd8c7a8, map: tex, normalMap: nor, roughness: 1, side: THREE.DoubleSide })), 'camino').renderOrder = 1;
    },
  };
  for (const q of lista) { if (!HAZ[q.que]) { console.warn('piezas_carretera_real: no existe', q.que); continue; } HAZ[q.que](q); }
  T.cierra(G, 'real-');
  return { ponTiempo(t) { uT.value = t; for (const f of L) f(t); }, libera() { for (const f of L) if (f.libera) f.libera(); for (const x of tira) x.dispose(); T.libera(); } };
}

// Por dónde va la rueda suelta en el segundo t → { u, der, h: altura del bote, m: metros rodados, giro, cae: 0 de pie, 1 tumbada } o null si aún no se ha soltado.
// La usa también la prueba, para ver que no atraviesa a nadie. camino: [[segundos desde que se suelta, metros por delante de donde iba «de», der], …]
export function sitioRueda(sim, q, cuando) {
  const t0 = cuando(q.tras), K = sim.actores.find(a => a.d.id === q.de), C = q.camino; if (!(t0 < 1e8) || !K) return () => null;
  const uK = K.U[Math.min(sim.nT - 1, Math.round(t0 / DT))], dir = K.dir, M = [0]; for (let i = 1; i < C.length; i++) M.push(M[i - 1] + Math.hypot(C[i][1] - C[i - 1][1], C[i][2] - C[i - 1][2]));
  const spl = (i, f, c) => { const p = j => C[lim(j, 0, C.length - 1)][c], t = j => C[lim(j, 0, C.length - 1)][0], h = t(i + 1) - t(i), pend = j => (p(j + 1) - p(j - 1)) / Math.max(1e-6, t(j + 1) - t(j - 1)) * h, a = p(i), b = p(i + 1), m0 = pend(i), m1 = i + 1 === C.length - 1 ? 0 : pend(i + 1); return a + m0 * f + (3 * (b - a) - 2 * m0 - m1) * f * f + (2 * (a - b) + m0 + m1) * f * f * f; };
  return t => { const s = t - t0; if (s < 0) return null; const fin = C.at(-1)[0]; let i = 0; while (i < C.length - 2 && C[i + 1][0] <= s) i++; const f = lim((s - C[i][0]) / (C[i + 1][0] - C[i][0]), 0, 1), u = spl(i, f, 1), der = spl(i, f, 2), f0 = Math.min(f, 0.97), du = spl(i, f0 + 0.02, 1) - spl(i, f0, 1), dd = spl(i, f0 + 0.02, 2) - spl(i, f0, 2);
    return { u: uK + dir * u, der: dir * der, m: M[i] + (M[i + 1] - M[i]) * f, h: s < 2.4 ? Math.abs(Math.sin(s * 5.2)) * 0.28 * Math.exp(-s * 0.9) : 0, giro: Math.atan2(-dd, du), cae: suave((s - fin + 0.9) / 0.9) }; };
}

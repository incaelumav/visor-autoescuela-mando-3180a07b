// piezas_n_apuros.js — lo que se ve en «Túneles, trenes y apuros» y no estaba en las demás piezas. Lo llama piezas_nuevas.js. No importa three: se le pasa.
//   humoTunel:       { u, der, t0, v, hasta }      fuego en ese punto del túnel; el humo sale en el segundo t0 y corre pegado al techo hacia u decreciente a v m/s
//   puertasAbiertas: [{ de: 'A', desde: 'A:salen' }]      las dos puertas de delante, abiertas desde ese suceso
//   vacios:          [{ de: 'A', desde: 'A:salen', hasta: s }]      ese vehículo se queda sin nadie al volante en ese rato
//   garajeAgua:      { u, ancho, d0, d1, hondo, fondo }      casa con garaje abajo, su rampa y el agua que entra (con via.hueco y via.pisos)
//   crecida:         { u0, u1, desde: s | suceso, hacia, vel }      cauce seco que cruza la carretera y, desde ese momento, el agua que baja por él
//   aguaCruce:       [{ brazo, a0, a1, medio }]      agua que cubre un trozo de calle, en un cruce
//   bocaTunel:       { u, ambar: s, rojo: s, texto, antes }      dos semáforos y un panel a la entrada de un túnel (luz ámbar y roja desde esos segundos; en ellos cambia el panel)
//   cisterna:        { de: 'K', numeros: ['33', '1203'], charco: { u, der, r } }      a ese camión le cambia el semirremolque por una cisterna con su panel naranja, y lo derramado
//   sinPretil: 1 | -1   con viaducto, sin el pretil de ese lado (el que se deforma lo pone barreras.js)
//   viaducto: true   el puente, sus pilas y sus pretiles sobre el valle de via.hondo
// Todo sale del segundo t: vale hacia atrás y a cámara lenta. No pone luces de verdad ni estorba al pulsar.
import { DT } from './sim.js?v=ad0ccd16cc';
import { taller } from './piezas_util.js?v=ad0ccd16cc';
const lim = (x, a, b) => Math.max(a, Math.min(b, x)), suave = x => { x = lim(x, 0, 1); return x * x * (3 - 2 * x); };
const azar = n => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
const RUIDO = `float hz(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float rz(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hz(i), hz(i + vec2(1, 0)), f.x), mix(hz(i + vec2(0, 1)), hz(i + vec2(1, 1)), f.x), f.y); }
  float rf(vec2 p){ return rz(p) * 0.55 + rz(p * 2.3 + 7.1) * 0.3 + rz(p * 5.1 + 3.7) * 0.15; }`;
const SALIDA = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
const CLAVES = ['humoTunel', 'puertasAbiertas', 'vacios', 'garajeAgua', 'viaducto', 'crecida', 'bocaTunel', 'cisterna'], EN_CRUCE = ['aguaCruce'], de = (esc, v, k) => (v && v[k] !== undefined ? v[k] : esc && esc[k]);
export const hay = (sim, esc, v) => (sim.g.tipo === 'tramo' && CLAVES.some(k => de(esc, v, k))) || (sim.g.tipo === 'cruce' && EN_CRUCE.some(k => de(esc, v, k)));

export function monta(sim, esc, v, THREE, raiz, VEH, cuando) {
  const g = sim.g, G = new THREE.Group(); G.name = 'apuros'; raiz.add(G); const T = taller(THREE, G), L = [], S = [], tira = [], uT = { value: 0 }, guarda = x => { tira.push(x); return x; };
  const en = (u, der, y = 0) => { const p = g.xy(u, -der); return [p[0], y, -p[1]]; }, seg = (q, no) => (q == null ? no : typeof q === 'number' ? q : cuando(q));
  const nube = (n, ini, vertex, fragment, extra = {}, orden = 8, suma = false) => {
    const q = new THREE.InstancedBufferGeometry(); q.instanceCount = n; q.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); q.setIndex([0, 1, 2, 0, 2, 3]);
    const A = new Float32Array(n * 4); for (let i = 0; i < n; i++) A.set(ini(i), i * 4); q.setAttribute('aA', new THREE.InstancedBufferAttribute(A, 4));
    const m = guarda(new THREE.ShaderMaterial({ uniforms: { uT, ...extra }, vertexShader: 'attribute vec4 aA; uniform float uT; varying vec2 vP; varying vec4 vD;\n' + vertex, fragmentShader: 'uniform float uT; varying vec2 vP; varying vec4 vD;\n' + RUIDO + fragment, transparent: true, depthWrite: false, ...(suma ? { blending: THREE.AdditiveBlending } : {}) }));
    const o = new THREE.Mesh(guarda(q), m); o.frustumCulled = false; o.raycast = () => {}; o.renderOrder = orden; G.add(o); return o;
  };

  // ---------- humo en el túnel: una capa pegada al techo que avanza y poco a poco baja ----------
  const H = de(esc, v, 'humoTunel');
  if (H && g.tunel) {
    const p0 = g.xy(H.u, 0), c = Math.cos(p0[2]).toFixed(5), s = Math.sin(p0[2]).toFixed(5), LM = 122, ancho = (g.pavDer(H.u, 1) + g.pavDer(H.u, -1)) / 2 - 0.4, techo = g.tunel.alto - 0.7, largo = H.u - (H.hasta ?? g.tunel.u0);
    nube(1000, i => [azar(i), azar(i + 0.31), azar(i + 0.62), azar(i + 0.17)], `
      void main(){ float s = fract(aA.x + uT * ${(H.v * 0.85 / LM).toFixed(5)}) * ${LM.toFixed(1)}, front = clamp((uT - ${(H.t0 ?? 0).toFixed(2)}) * ${H.v.toFixed(2)}, 0.0, ${largo.toFixed(1)}), edad = max(0.0, front - s) / ${H.v.toFixed(2)};
        float r = 1.1 + 1.0 * aA.w, grueso = min(3.7, 0.7 + 0.1 * edad) , y = ${techo.toFixed(2)} - 0.25 * r - grueso * aA.z * aA.z, lat = (aA.y * 2.0 - 1.0) * ${ancho.toFixed(2)} * (1.0 - 0.32 * smoothstep(3.4, ${techo.toFixed(2)}, y));
        float u = -s + sin(uT * 0.6 + aA.w * 40.0) * 0.5; vec3 p = vec3(${p0[0].toFixed(3)} + ${c} * u - ${s} * lat, y + 0.12 * sin(uT * 0.8 + aA.y * 30.0), ${(-p0[1]).toFixed(3)} - ${s} * u - ${c} * lat);
        vec4 q = viewMatrix * vec4(p, 1.0); float d = -q.z; vP = position.xy; vD = vec4(smoothstep(0.0, 9.0, front - s) * smoothstep(0.0, 2.0, s) * (1.0 - smoothstep(${(LM - 6).toFixed(1)}, ${LM.toFixed(1)}, s)) * smoothstep(0.6, 3.2, d) * (cameraPosition.y > ${(g.tunel.alto + 1).toFixed(1)} ? 0.34 : 1.0), aA.w * 40.0, aA.z, 0.0);
        q.xy += position.xy * vec2(1.35, 0.8) * r; gl_Position = projectionMatrix * q; }`,
      `void main(){ float r = length(vP); if (r > 1.0 || vD.x < 0.004) discard; float n = rf(vP * 1.6 + vD.y + vec2(uT * 0.09, -uT * 0.05)), a = smoothstep(1.0, 0.1, r + (n - 0.5) * 0.9) * vD.x * 0.62; if (a < 0.004) discard; gl_FragColor = vec4(vec3(0.05, 0.047, 0.044) * (0.6 + 1.1 * n), a);${SALIDA}}`).name = 'humo-tunel';
    const f = en(H.u + 1.5, H.der ?? 1.75, 0);      // el fuego: solo un resplandor bajo, detrás del camión
    nube(46, i => [azar(i + 9) * 2 - 1, azar(i + 9.3), azar(i + 9.6), azar(i + 9.9)], `
      void main(){ float e = fract(uT * (0.8 + aA.w) + aA.y); vP = position.xy; vD = vec4((1.0 - e) * smoothstep(0.0, 0.15, e), aA.w * 30.0, e, 0.0); vec4 q = viewMatrix * vec4(${f[0].toFixed(2)} + aA.x * 0.8, 0.5 + e * 1.9, ${f[2].toFixed(2)} + (aA.z - 0.5) * 2.2, 1.0); q.xy += position.xy * vec2(0.42, 0.7) * (1.0 - 0.5 * e); gl_Position = projectionMatrix * q; }`,
      `void main(){ float n = rf(vP * vec2(2.2, 1.2) + vec2(vD.y, -uT * 2.2)), a = smoothstep(1.0, 0.3, length(vP) + (n - 0.5)) * vD.x; if (a < 0.01) discard; gl_FragColor = vec4(mix(vec3(2.2, 0.5, 0.08), vec3(2.8, 1.5, 0.35), a), a * 0.8);${SALIDA}}`, {}, 7, true).name = 'llamas';
  }

  // ---------- puertas abiertas ----------
  for (const q of de(esc, v, 'puertasAbiertas') || []) {
    const a = sim.actores.find(x => x.d.id === q.de), t0 = seg(q.desde, 0); if (!a || !(t0 < 1e8)) continue;
    const C = new THREE.Group(), W2 = a.T.W / 2, hojas = [], K = taller(THREE, C); C.name = 'puertas'; G.add(C); K.mat('chapa', () => K.std(a.d.color, { roughness: 0.35, metalness: 0.2 })); K.mat('oscuro', () => K.std(0x24272b)); K.mat('luna', () => K.std(0xbfd6e0, { roughness: 0.1, transparent: true, opacity: 0.28, depthWrite: false }));
    for (const s of q.lados || [1, -1]) {      // lados: [-1] = solo la de quien conduce
      K.caja('oscuro', 0.31, 0.58, s * (W2 - 0.008), 0.96, 0.52, 0.03); K.cierra(C, 'hueco-');
      const h = new THREE.Group(); h.position.set(0.82, 0, s * W2); C.add(h);
      K.caja('chapa', -0.51, 0.57, 0, 1.02, 0.6, 0.07); K.caja('oscuro', -0.51, 0.57, -s * 0.045, 0.88, 0.48, 0.03); K.caja('chapa', -0.995, 1.1, 0, 0.05, 0.48, 0.04); K.caja('chapa', -0.4, 1.1, 0, 0.05, 0.48, 0.04); K.caja('chapa', -0.7, 1.33, 0, 0.64, 0.05, 0.04); K.caja('luna', -0.7, 1.1, 0, 0.55, 0.43, 0.012); K.cierra(h, 'puerta-'); hojas.push([h, s]);
    }
    S.push((t, { veh }) => { const o = veh[q.de]; C.visible = t >= t0 && !!o; if (!C.visible) return; C.position.copy(o.v.grupo.position); C.quaternion.copy(o.v.grupo.quaternion); const k = suave((t - t0) / 0.6); for (const [h, s] of hojas) h.rotation.y = s * k * 1.05; });
    L.push({ libera: () => K.libera() });
  }
  // ---------- nadie al volante ----------
  for (const q of de(esc, v, 'vacios') || []) {
    const t0 = seg(q.desde, -1), t1 = seg(q.hasta, 1e9); let F = null, dueno = null;
    S.push((t, { veh }) => { const o = veh[q.de]; if (!o) return; if (dueno !== o || !F.length) { dueno = o; F = []; o.v.grupo.traverse(x => { if (x.name === 'chofer') F.push(x); }); } const fuera = t >= t0 && t < t1; for (const x of F) if (fuera) x.visible = false; else if (x.userData.vacio) x.visible = true; for (const x of F) x.userData.vacio = fuera; });
  }

  // ---------- viaducto ----------
  if (de(esc, v, 'viaducto') && g.hondo) {
    const V = g.hondo, a = Math.max(V.u0, -g.L), b = V.u1, B = g.pavDer(0, 1), h = u => g.eje(u)[2]; T.mat('hormigon', () => T.std(0xb7b2a6, { roughness: 0.9 })); T.mat('pila', () => T.std(0xa7a297, { roughness: 0.92 })); T.mat('acero', () => T.std(0xa9afb3, { roughness: 0.42, metalness: 0.7 })); T.mat('junta', () => T.std(0x2b2c2e));
    const caja = (k, u, der, y, lu, sy, sd) => { const p = en(u, der, y); T.caja(k, p[0], p[1], p[2], lu, sy, sd, null, [0, h(u), 0]); };
    for (let u = a; u < b; u += 20) { const n = Math.min(20, b - u); caja('hormigon', u + n / 2, 0, -0.55, n, 0.5, 2 * B + 1.1); caja('pila', u + n / 2, 0, -1.35, n, 1.2, 2 * B - 7);
      for (const s of [1, -1]) { if (de(esc, v, 'sinPretil') === s) continue; caja('hormigon', u + n / 2, s * (B + 0.3), -0.02, n, 0.72, 0.5); caja('hormigon', u + n / 2, s * (B + 0.3), 0.5, n, 0.4, 0.26); for (const y of [0.86, 1.1]) caja('acero', u + n / 2, s * (B + 0.3), y, n, 0.09, 0.09); for (let x = u + 1; x < u + n; x += 2) caja('acero', x, s * (B + 0.3), 0.9, 0.08, 0.5, 0.08); } }
    for (let u = b - 42; u > a + 10; u -= 42) { const H2 = V.baja(u); if (H2 < 2) continue; caja('pila', u, 0, -2.4, 2.2, 1.1, 2 * B - 5); for (const d of [-B * 0.5, B * 0.5]) caja('pila', u, d, -2 - H2 / 2, 1.7, H2 + 1.4, 3); }
    caja('hormigon', b - 0.6, 0, -1.6, 2.4, 3.2, 2 * B + 1.4); caja('junta', b - 0.2, 0, 0.012, 0.25, 0.01, 2 * B - 0.6);
    // el cauce, al fondo del valle
    const w = guarda(new THREE.MeshStandardMaterial({ color: 0x3f5f5c, roughness: 0.25, metalness: 0.1 })), F = []; for (let i = 0; i <= 40; i++) { const d = -150 + 300 * i / 40, m = -10 + 5 * Math.sin(d * 0.035); F.push([en(m - 6, d, -V.H - 0.08), en(m + 6, d, -V.H - 0.08)]); } T.mats.cauce = w; T.piel('cauce', F, null, null, false); T.mats.cauce.side = THREE.DoubleSide;
  }

  // el agua: [a lo ancho −1…1, metros recorridos] y un frente que avanza
  const agua = (F, C, x) => {
    const n = F[0].length, p = [], q = [], ix = []; F.forEach((f, i) => f.forEach((w, j) => { p.push(...w); q.push(...C[i][j]); })); for (let i = 0; i < F.length - 1; i++) for (let j = 0; j < n - 1; j++) { const k = i * n + j, b = k + n; ix.push(k, b, k + 1, b, b + 1, k + 1); }
    const geo = guarda(new THREE.BufferGeometry()); geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); geo.setAttribute('aQ', new THREE.Float32BufferAttribute(q, 2)); geo.setIndex(ix); geo.computeVertexNormals();
    const m = guarda(new THREE.MeshPhongMaterial({ color: 0xffffff, specular: 0x4a4f52, shininess: 70, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    m.onBeforeCompile = s => { s.uniforms.uT = uT; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aQ; varying vec2 vQ;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvQ = aQ;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uT; varying vec2 vQ;\n' + RUIDO).replace('#include <color_fragment>', `#include <color_fragment>
        vec2 a = vec2(vQ.x * ${x.an.toFixed(2)}, vQ.y - uT * ${x.v.toFixed(2)}); float onda = rf(a * vec2(1.6, 0.55)), fina = rf(a * vec2(5.0, 1.8) + 9.0), orilla = 1.0 - abs(vQ.x), esp = smoothstep(0.6, 0.82, onda * 0.5 + fina * 0.55) * ${x.espuma.toFixed(2)};
        diffuseColor.rgb = mix(mix(vec3(0.36, 0.235, 0.12), vec3(0.62, 0.45, 0.26), onda), vec3(0.95, 0.86, 0.7), esp) * ${(x.tono ?? 1).toFixed(2)};
        diffuseColor.a = (${x.alfa}) * (0.86 + 0.14 * onda) * smoothstep(0.0, 1.6, ${x.frente ? `(uT - ${x.frente[0].toFixed(1)}) * ${x.frente[1].toFixed(2)} - vQ.y + (onda - 0.5) * 2.0` : '2.0'});`).replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance += diffuseColor.rgb * ${(x.luz ?? 0.04).toFixed(2)};`).replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { vec2 b = vec2(vQ.x * ${x.an.toFixed(2)}, vQ.y - uT * ${(x.v * 0.8).toFixed(2)}) * vec2(2.4, 1.6); float e = 0.12, n0 = rf(b), nx = rf(b + vec2(e, 0.0)) - n0, ny = rf(b + vec2(0.0, e)) - n0; normal = normalize(normal + (viewMatrix * vec4(nx, 0.0, ny, 0.0)).xyz * ${x.rizo.toFixed(2)}); }`); };
    m.customProgramCacheKey = () => 'garaje' + x.nombre + (x.tono ?? ''); const o = new THREE.Mesh(geo, m); o.name = x.nombre; o.renderOrder = 5; o.raycast = () => {}; o.receiveShadow = true; G.add(o); return o;
  };
  const franja = (n, m, sitio, dist) => { const F = [], C = []; for (let i = 0; i <= n; i++) { const f = [], c = []; for (let j = 0; j <= m; j++) { const w = j / m * 2 - 1; f.push(sitio(i / n, w)); c.push([w, dist(i / n)]); } F.push(f); C.push(c); } return [F, C]; };

  // ---------- un cauce seco y la crecida que baja por él ----------
  const cr = de(esc, v, 'crecida');
  if (cr) {
    const hacia = cr.hacia === -1 ? -1 : 1, t0 = seg(cr.desde, 1e6), W = 60, D0 = 26, um = (cr.u0 + cr.u1) / 2, r0 = (cr.u1 - cr.u0) / 2, borde = g.pavDer(um, 1) + 0.6, an = d => r0 * (1 + 0.14 * Math.sin(d * 0.17 + 1) + 0.08 * Math.sin(d * 0.41)), LEJOS = Math.min(t0, 1e5);
    const lecho = T.lienzo(512, 512, (c, w, h) => { c.fillStyle = '#c2b397'; c.fillRect(0, 0, w, h); for (let i = 0; i < 2600; i++) { const q = 2 + 7 * azar(i + 9) ** 3, x = azar(i) * w, y = azar(i + 5000) * h; c.fillStyle = ['#8f7f68', '#c8b595', '#77695a', '#d8c8aa'][i % 4]; c.beginPath(); c.ellipse(x, y, q, q * 0.7, azar(i + 77) * 3, 0, 7); c.fill(); } }); if (lecho) lecho.wrapS = lecho.wrapT = THREE.RepeatWrapping;
    T.mat('lecho', () => T.std(0xffffff, { map: lecho, roughness: 0.97, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, side: THREE.DoubleSide })); T.mat('canto', () => T.std(0x9a8a74, { roughness: 0.95, flatShading: true }));
    for (const lado of [-1, 1]) { const F = []; for (let i = 0; i <= 26; i++) { const d = lado * (borde + (W - borde) * i / 26), R1 = an(d), f = []; for (let j = 0; j <= 4; j++) f.push(en(um + (j / 2 - 1) * R1, d, 0.02)); F.push(f); } T.piel('lecho', F, (i, j) => [j * r0 / 8, i * 0.55], null, lado > 0); }
    for (let i = 0; i < 46; i++) { const l = i % 2 ? 1 : -1, d = l * (borde + 0.8 + (30 - borde) * azar(i + 31)), z = 0.14 + 0.42 * azar(i + 90) ** 2, q = new THREE.IcosahedronGeometry(z, 0), m = new THREE.Matrix4().makeRotationY(azar(i) * 6); m.setPosition(...en(um + (azar(i + 60) * 1.7 - 0.85) * an(d), d, z * 0.25)); T.mete('canto', q, m); }
    const F = [], C = [], n = 70; for (let i = 0; i <= n; i++) { const d = -W + 2 * W * i / n, f = [], c = [], R1 = an(d) * 1.05; for (let j = 0; j <= 16; j++) { const w = j / 8 - 1; f.push(en(um + w * R1, hacia * d, 0.13 - 0.1 * w * w)); c.push([w, d + D0]); } F.push(f); C.push(c); }
    const o = agua(F, C, { nombre: 'crecida' + LEJOS.toFixed(1), an: r0, v: 3.2, espuma: 0.55, rizo: 1.6, luz: 0.05, tono: 0.55, frente: [LEJOS, cr.vel ?? 9], alfa: 'smoothstep(0.0, 0.16, orilla + (fina - 0.5) * 0.08) * 0.96' });
    L.push({ pon: t => { o.visible = t >= t0; o.position.y = 0.16 * suave((t - t0 - 3) / 7); } });
  }

  // ---------- agua que tapa un trozo de calle, en un cruce ----------
  for (const q of de(esc, v, 'aguaCruce') || []) {
    const Pq = (a, b) => { const p = [[a, b], [-b, a], [-a, -b], [b, -a]][q.brazo]; return [p[0], 0.05, -p[1]]; }, M = q.medio ?? 10, l = q.a1 - q.a0;
    agua(...franja(40, 16, (f, w) => Pq(q.a0 + l * f + 1.1 * Math.sin(w * 3.1 + 1), w * M), f => l * f), { nombre: 'agua-calle-' + q.brazo, an: M, v: 0.5, espuma: 0.3, rizo: 0.8, luz: 0.05, tono: 0.55, alfa: `smoothstep(0.0, 2.2, vQ.y + (onda - 0.5) * 1.6) * smoothstep(0.0, 3.0, ${l.toFixed(1)} - vQ.y) * 0.95` });
  }

  // ---------- semáforos y panel a la entrada de un túnel ----------
  const bt = de(esc, v, 'bocaTunel');
  if (bt) {
    const u = bt.u, d1 = g.pavDer(u, 1) + 0.9, d0 = -g.pavDer(u, -1) - 0.9, giro = (p => Math.atan2(-(p[2] - en(u, 0)[2]), p[0] - en(u, 0)[0]))(en(u - 1, 0)) + Math.PI / 2; T.mat('negro', () => T.std(0x15181b, { roughness: 0.6 })); T.mat('galva', () => T.std(0x9aa0a5, { roughness: 0.5, metalness: 0.5 }));
    const COL = [0xff2a1c, 0xffa21a, 0x23d160], luces = [];
    for (const d of [d0, d1]) { const p = en(u, d); T.tubo('galva', p, [p[0], 3.5, p[2]], 0.07); T.caja('negro', p[0], 3.05, p[2], 0.42, 1.2, 0.26, null, [0, giro, 0]);
      COL.forEach((c, i) => { const m = guarda(new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0, roughness: 0.4 })), o = new THREE.Mesh(guarda(new THREE.CircleGeometry(0.155, 24)), m), q = en(u - 0.145, d); o.position.set(q[0], 3.43 - 0.38 * i, q[2]); o.rotation.y = giro; o.raycast = () => {}; G.add(o); luces.push([m, i]); }); }
    const W = 5.2, H = 1.2, pag = (a, c) => T.lienzo(1040, 240, (x, w, h) => { x.fillStyle = '#0b0d0f'; x.fillRect(0, 0, w, h); if (!a) return; x.fillStyle = c; x.textAlign = 'center'; x.textBaseline = 'middle'; let k = 150; do { x.font = `700 ${k--}px "Segoe UI", Arial, sans-serif`; } while (x.measureText(a).width > w - 90); x.fillText(a, w / 2, h / 2 + 6); });
    const mP = [pag(bt.antes || '', '#ffb43a'), pag(bt.texto || 'TÚNEL CERRADO', '#ff5030')].map(tx => guarda(new THREE.MeshBasicMaterial({ map: tx, toneMapped: false }))), a = en(u, d0 - 0.2), b = en(u, d1 + 0.2), c = en(u - 0.2, bt.der ?? g.w / 2); for (const p of [a, b]) T.tubo('galva', p, [p[0], 6.9, p[2]], 0.13); T.tubo('galva', [a[0], 5.7, a[2]], [b[0], 5.7, b[2]], 0.08); T.tubo('galva', [a[0], 6.8, a[2]], [b[0], 6.8, b[2]], 0.08); T.caja('negro', c[0], 6.25, c[2], W + 0.2, H + 0.2, 0.24, null, [0, giro, 0]);
    const q = en(u - 0.34, bt.der ?? g.w / 2), o = new THREE.Mesh(guarda(new THREE.PlaneGeometry(W, H)), mP[0]); o.position.set(q[0], 6.25, q[2]); o.rotation.y = giro; o.raycast = () => {}; G.add(o);
    L.push({ pon: t => { const i = t >= bt.rojo ? 0 : t >= bt.ambar ? 1 : 2; for (const [m, k] of luces) m.emissiveIntensity = k === i ? 3 : 0.03; o.material = mP[t >= bt.ambar ? 1 : 0]; } });
  }

  // ---------- cisterna con panel naranja y lo que ha perdido ----------
  const ci = de(esc, v, 'cisterna');
  if (ci) {
    const O = new THREE.Group(), Q = taller(THREE, O), l = 13.2; O.name = 'cisterna'; O.matrixAutoUpdate = false; G.add(O);
    Q.mat('inox', () => Q.std(0xc9ced3, { roughness: 0.28, metalness: 0.75 })); Q.mat('chasis', () => Q.std(0x23262a, { roughness: 0.7 })); Q.mat('goma', () => Q.std(0x141517, { roughness: 0.95 })); Q.mat('llanta', () => Q.std(0xa8adb2, { roughness: 0.4, metalness: 0.6 })); Q.mat('piloto', () => Q.std(0xb3161a, { roughness: 0.4, emissive: 0x6a0a0c })); Q.mat('parach', () => Q.std(0xe8e9e8, { roughness: 0.6 }));
    const tanque = new THREE.CylinderGeometry(1.16, 1.16, l - 1, 40, 1); tanque.rotateZ(Math.PI / 2); tanque.scale(1, 0.94, 1.06); tanque.translate(0, 2.42, 0); Q.mete('inox', tanque); for (const x of [-1, 1]) { const t = new THREE.SphereGeometry(1.16, 32, 18); t.scale(0.38, 0.94, 1.06); t.translate(x * (l / 2 - 0.5), 2.42, 0); Q.mete('inox', t); }
    for (const x of [-4.2, -1.4, 1.4, 4.2]) { const t = new THREE.TorusGeometry(1.17, 0.035, 8, 40); t.rotateY(Math.PI / 2); t.scale(1, 0.94, 1.06); t.translate(x, 2.42, 0); Q.mete('chasis', t); Q.caja('chasis', x - 0.6, 3.56, 0, 0.5, 0.14, 0.5); } Q.caja('chasis', 0, 3.54, 0.45, l - 2, 0.04, 0.4);
    for (const z of [-0.5, 0.5]) Q.caja('chasis', -0.2, 1.16, z, l - 1, 0.24, 0.14); for (const x of [-2, -3.35, -4.7]) for (const z of [-1, 1]) { const w = new THREE.CylinderGeometry(0.52, 0.52, 0.36, 28); w.rotateX(Math.PI / 2); w.translate(x, 0.52, z * 1.06); Q.mete('goma', w); const y = new THREE.CylinderGeometry(0.29, 0.29, 0.38, 20); y.rotateX(Math.PI / 2); y.translate(x, 0.52, z * 1.06); Q.mete('llanta', y); }
    for (const z of [-0.8, 0.8]) Q.caja('chasis', 3.2, 0.55, z, 0.14, 1.1, 0.14); Q.caja('parach', -l / 2 + 0.1, 0.72, 0, 0.12, 0.16, 2.4); for (const z of [-1, 1]) Q.caja('piloto', -l / 2 + 0.02, 0.95, z * 0.98, 0.06, 0.16, 0.36);
    const tx = Q.lienzo(480, 360, (c, w, h) => { c.fillStyle = '#ff7a12'; c.fillRect(0, 0, w, h); c.strokeStyle = c.fillStyle = '#111'; c.lineWidth = 14; c.strokeRect(7, 7, w - 14, h - 14); c.fillRect(0, h / 2 - 7, w, 14); c.font = '700 150px Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText((ci.numeros || ['33', '1203'])[0], w / 2, 96); c.fillText((ci.numeros || ['33', '1203'])[1], w / 2, 274); });
    Q.mat('naranja', () => Q.std(0xffffff, { map: tx, roughness: 0.5, emissive: 0xffffff, emissiveMap: tx, emissiveIntensity: 0.12 })); { const q = new THREE.PlaneGeometry(0.8, 0.6); q.rotateY(-Math.PI / 2); q.translate(-l / 2 - 0.02, 1.32, -0.55); Q.mete('naranja', q); const z = new THREE.PlaneGeometry(0.8, 0.6); z.translate(2.4, 1.3, 1.26); Q.mete('naranja', z); }
    Q.cierra(O, 'cisterna-'); tira.push({ dispose: () => Q.libera() });
    S.push((t, { veh }) => { const o = veh[ci.de]; O.visible = !!(o && o.v.remolque); if (!O.visible) return; const R1 = o.v.remolque; R1.updateMatrixWorld(); O.matrix.copy(R1.matrixWorld); O.matrixWorldNeedsUpdate = true; for (const x of R1.children) x.visible = false; });
    const q = ci.charco; if (q) { const F = [], P1 = 46; for (let j = 0; j <= 6; j++) { const f = []; for (let i = 0; i <= P1; i++) { const a = i / P1 * 6.2832, k = q.r * (0.75 + 0.18 * Math.sin(a * 3 + 1) + 0.1 * Math.sin(a * 5)) * j / 6; f.push(en(q.u + Math.cos(a) * k * 1.7, q.der + Math.sin(a) * k, 0.02)); } F.push(f); }
      T.mat('derrame', () => T.std(0x2b2a22, { roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.82, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, side: THREE.DoubleSide })); T.piel('derrame', F, null, null, true); }
  }

  // ---------- la casa, la rampa y el agua ----------
  const R = de(esc, v, 'garajeAgua');
  if (R) {
    const { d0, d1, hondo } = R, h2 = R.ancho / 2, y0 = -0.1, yG = y0 - hondo, d2 = d1 + R.fondo, D = 0.05;
    T.mat('hierba', () => T.std(0xc6ea9a, { map: T.textura('./texturas/grass_ground_diff_1k.jpg'), normalMap: T.textura('./texturas/grass_ground_nor_gl_1k.jpg', 1, false), roughness: 1 }));
    const pavimento = T.lienzo(256, 256, (c, w, h) => { c.fillStyle = '#a29d92'; c.fillRect(0, 0, w, h); for (let i = 0; i < 4200; i++) { c.fillStyle = i % 2 ? 'rgba(40,36,30,.09)' : 'rgba(255,252,244,.09)'; c.fillRect(azar(i) * w, azar(i + 0.4) * h, 2, 2); } c.fillStyle = 'rgba(48,44,38,.5)'; for (let i = 0; i < 4; i++) { c.fillRect(i * 64, 0, 1.5, h); c.fillRect(0, i * 64, w, 1.5); } }); if (pavimento) pavimento.wrapS = pavimento.wrapT = THREE.RepeatWrapping;
    T.mat('suelo', () => T.std(0xffffff, { map: pavimento, roughness: 0.75 })); T.mat('rampa', () => T.std(0x77746d, { roughness: 0.85 })); T.mat('muro', () => T.std(0xc9c3b5, { roughness: 0.92, side: THREE.DoubleSide })); T.mat('garaje', () => T.std(0xb9b6ae, { roughness: 0.9, side: THREE.DoubleSide, emissive: 0xb9b6ae, emissiveIntensity: 0.2 }));
    T.mat('fachada', () => T.std(0xe6d9bf, { roughness: 0.92 })); T.mat('zocalo', () => T.std(0x9b8f7c, { roughness: 0.9 })); T.mat('cristal', () => T.std(0x26323b, { roughness: 0.12, metalness: 0.3 })); T.mat('marco', () => T.std(0xf0eee8, { roughness: 0.6 })); T.mat('hierro', () => T.std(0x2f3336, { roughness: 0.5, metalness: 0.5 })); T.mat('madera', () => T.std(0x6b4a30, { roughness: 0.7 })); T.mat('lampara', () => T.std(0xffffff, { emissive: 0xfff1d2, emissiveIntensity: 2.4 })); T.mat('raya', () => T.std(0xe3b417, { roughness: 0.7 }));
    const P = (u, d, y) => en(R.u + u, d, y), llano = (k, u0, u1, a, b, y, e = 2) => T.cuad(k, [P(u0, b, y), P(u1, b, y), P(u1, a, y), P(u0, a, y)], [[u0 / e, b / e], [u1 / e, b / e], [u1 / e, a / e], [u0 / e, a / e]]), rumbo = g.eje(R.u)[2];
    const caja = (k, u0, u1, a, b, ya, yb) => { const p = P((u0 + u1) / 2, (a + b) / 2, (ya + yb) / 2); T.caja(k, p[0], p[1], p[2], u1 - u0, yb - ya, b - a, null, [0, rumbo, 0]); };
    // terreno donde el suelo de siempre deja el hueco, y la explanada
    const HU = g.hueco, X = 66, yH = -0.262; llano('hierba', HU.u0 - X, HU.u1 + X, -60, 3.4, yH, 5); llano('hierba', HU.u0 - X, -14, 3.4, d2 + 60, yH, 5); llano('hierba', 14, HU.u1 + X, 3.4, d2 + 60, yH, 5); llano('hierba', -14, 14, d2, d2 + 60, yH, 5);
    T.cuad('suelo', [P(-14, d0 - 1.6, y0), P(14, d0 - 1.6, y0), P(14, 3.42, -0.012), P(-14, 3.42, -0.012)], [[0, 1], [14, 1], [14, 0], [0, 0]]);      // de la calzada a la explanada
    for (const s of [-1, 1]) T.cuad('hierba', s < 0 ? [P(HU.u0 - 2, 5, yH), P(-14, 5, yH), P(-14, 3.42, -0.012), P(HU.u0 - 2, 3.42, -0.012)] : [P(14, 5, yH), P(HU.u1 + 2, 5, yH), P(HU.u1 + 2, 3.42, -0.012), P(14, 3.42, -0.012)], [[0, 1], [3, 1], [3, 0], [0, 0]]);
    llano('suelo', -14, 14, d0 - 1.6, d0, y0); llano('suelo', -14, -h2 - 0.25, d0, d1, y0); llano('suelo', h2 + 0.25, 14, d0, d1, y0); llano('suelo', -14, -9, d1, d2, y0); llano('suelo', 9, 14, d1, d2, y0); for (const s of [-1, 1]) caja('zocalo', s < 0 ? -14.2 : 14, s < 0 ? -14 : 14.2, 5, d2, -0.5, 0.25);
    // rampa con sus muros y su barandilla
    T.cuad('rampa', [P(-h2, d1, yG), P(h2, d1, yG), P(h2, d0, y0), P(-h2, d0, y0)]); for (let i = 1; i < 26; i++) { const f = i / 26; caja('zocalo', -h2 + 0.1, h2 - 0.1, d0 + (d1 - d0) * f - 0.03, d0 + (d1 - d0) * f + 0.03, y0 - hondo * f - 0.02, y0 - hondo * f + 0.012); }
    for (const s of [-1, 1]) { const u0 = s < 0 ? -h2 - 0.25 : h2, u1 = u0 + 0.25; caja('muro', u0, u1, d0, d1, yG - 0.1, y0 + 0.12); caja('hierro', u0 + 0.09, u1 - 0.09, d0 + 0.3, d1, y0 + 0.98, y0 + 1.04); caja('hierro', u0 + 0.1, u1 - 0.1, d0 + 0.3, d1, y0 + 0.52, y0 + 0.56); for (let d = d0 + 0.3; d < d1; d += 1.45) caja('hierro', u0 + 0.09, u1 - 0.09, d, d + 0.06, y0 + 0.1, y0 + 1.0); }
    // garaje: caja abierta por la boca
    const A0 = -9, A1 = 5, lin = -0.42; llano('rampa', A0, A1, d1, d2, yG); caja('garaje', A0, A1, d2 - 0.2, d2, yG, lin); caja('garaje', A0 - 0.2, A0, d1, d2, yG, lin); caja('garaje', A1, A1 + 0.2, d1, d2, yG, lin); caja('garaje', A0, -h2, d1, d1 + 0.25, yG, lin); caja('garaje', h2, A1, d1, d1 + 0.25, yG, lin); T.cuad('garaje', [P(A0, d1, lin), P(A1, d1, lin), P(A1, d2, lin), P(A0, d2, lin)]); caja('fachada', -9, 9, d1, d2, lin, 0.05);
    caja('raya', -h2, h2, d1 - 0.02, d1, lin - 0.02, lin + 0.16); for (const u of [-5.5, 0, 3.6]) caja('lampara', u - 0.6, u + 0.6, d1 + 4.6, d1 + 4.85, lin - 0.08, lin - 0.02); for (const u of [-6, -3, 1.6]) caja('marco', u - 0.05, u + 0.05, d1 + 2.6, d1 + 7.6, yG, yG + 0.012); for (const [u, d] of [[-4.6, d1 + 1.6], [-4.6, d2 - 2.2]]) caja('garaje', u - 0.2, u + 0.2, d, d + 0.4, yG, lin);
    // la casa: tres plantas, portal a la izquierda y balcones a la derecha
    caja('fachada', -9, 9, d1, d2, 0.05, 9.7); caja('zocalo', -9.06, -h2 - 0.3, d1 - 0.05, d1 + 0.2, -0.12, 0.75); caja('zocalo', h2 + 0.3, 9.06, d1 - 0.05, d1 + 0.2, -0.12, 0.75); caja('zocalo', -9.25, 9.25, d1 - 0.25, d2 + 0.2, 9.7, 9.95); for (const y of [3.2, 6.4]) caja('marco', -9.05, 9.05, d1 - 0.06, d1, y, y + 0.12);
    const hueco = (u, y, an, al) => { caja('marco', u - an / 2 - 0.08, u + an / 2 + 0.08, d1 - 0.07, d1, y - 0.08, y + al + 0.08); caja('cristal', u - an / 2, u + an / 2, d1 - 0.09, d1 - 0.02, y, y + al); caja('marco', u - 0.03, u + 0.03, d1 - 0.11, d1, y, y + al); };
    for (const u of [-6.4, -2.6, 1.2]) for (const y of [4.3, 7.5]) hueco(u, y, 1.3, 1.35); hueco(6.4, 1.0, 1.5, 1.4); for (const y of [3.35, 6.55]) { hueco(6.8, y + 0.02, 2.0, 2.15); caja('muro', 4.2, 9.4, d1 - 2, d1, y - 0.16, y); caja('hierro', 4.2, 9.4, d1 - 2, d1 - 1.95, y + 0.98, y + 1.04); for (const u of [4.2, 9.36]) caja('hierro', u, u + 0.04, d1 - 2, d1, y + 0.98, y + 1.04); for (let u = 4.22; u < 9.4; u += 0.13) caja('hierro', u, u + 0.018, d1 - 1.985, d1 - 1.965, y, y + 1.0); }
    caja('marco', -6.65, -5.35, d1 - 0.08, d1, -0.1, 2.35); caja('madera', -6.55, -5.45, d1 - 0.1, d1 - 0.02, -0.08, 2.25); caja('muro', -7.1, -4.9, d1 - 1.1, d1, 2.6, 2.74);

    agua(...franja(50, 8, (f, w) => { const u = -40 + 80 * f; return P(u, 1.7 + 2.2 * w + 0.5 * Math.sin(u * 0.3), 0.022); }, f => 80 * f), { nombre: 'agua-calle', an: 2.2, v: 1.5, espuma: 0.3, rizo: 1.0, alfa: 'smoothstep(0.0, 0.7, orilla + (fina - 0.5) * 0.5) * 0.72' });      // la que corre por la calle
    agua(...franja(12, 14, (f, w) => { const d = 3.3 + (d0 + 0.05 - 3.3) * f, an = 7.5 + (h2 - 7.5) * suave(f); return P(w * an, d, d < 4.6 ? 0.03 - 0.08 * (d - 3.3) / 1.3 : -0.05 - 0.03 * (d - 4.6)); }, f => 3 * f), { nombre: 'agua-entrada', an: 4, v: 1.5, espuma: 0.4, rizo: 1.0, frente: [0.2, 1.6], alfa: 'smoothstep(0.0, 0.35, orilla + (fina - 0.5) * 0.3) * 0.85' });
    agua(...franja(30, 8, (f, w) => P(w * (h2 - 0.02), d0 + (d1 - d0) * f, y0 - hondo * f + D), f => 3 + 12.3 * f), { nombre: 'agua-rampa', luz: 0.3, an: h2, v: 2.6, espuma: 0.4, rizo: 1.5, frente: [0.2, 1.6], alfa: '0.94' });
    const charco = agua(...franja(16, 12, (f, w) => P((A0 + A1) / 2 + w * (A1 - A0) / 2, d1 + 0.25 + (d2 - d1 - 0.45) * f, 0), f => 11 * f), { nombre: 'agua-garaje', luz: 0.3, an: 7, v: 0.35, espuma: 0.22, rizo: 0.7, alfa: '0.93' }), boca = agua(...franja(8, 6, (f, w) => P(w * (h2 - 0.02), d1 + 0.27 - 3.4 * (1 - f), 0), f => 3.4 * f), { nombre: 'agua-boca', luz: 0.3, an: h2, v: 0.5, espuma: 0.5, rizo: 1.0, alfa: '0.93' });
    const nivel = t => 0.62 * suave((t - 7) / 24) ** 0.8; L.push({ pon(t) { const n = nivel(t); charco.visible = boca.visible = n > 0.004; charco.position.y = boca.position.y = yG + n; } });
  }
  T.cierra(G, 'apuros-'); G.traverse(o => { if (o.material && o.material === T.mats.cauce) o.castShadow = o.receiveShadow = false; });
  // el disco verde del horizonte (ambiente.js) está a −0,4 m: con un valle o un garaje debajo, taparía el hueco. Se baja mientras dura la escena
  const bajo = g.hondo ? -g.hondo.H - 2 : R ? -R.hondo - 0.4 : 0; let disco = null, y0D = 0; const ponDisco = y => { disco.position.y = y; disco.updateMatrix(); disco.updateMatrixWorld(true); };
  if (bajo) L.push({ pon() { if (disco) return; let e = G; while (e.parent) e = e.parent; disco = e.getObjectByName('campo lejano') || null; if (disco) { y0D = disco.position.y; ponDisco(bajo); } }, libera() { if (disco) ponDisco(y0D); disco = null; } });
  return { ponTiempo(t) { uT.value = t; for (const f of L) if (f.pon) f.pon(t); }, sobre(t, q) { for (const f of S) f(t, q); }, libera() { for (const f of L) if (f.libera) f.libera(); T.libera(); for (const x of tira) x.dispose(); G.removeFromParent(); } };
}

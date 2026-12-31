// piezas_derrapes.js — lo que se ve cuando las ruedas pierden agarre: el aceite (mancha oscura, brillante y con colores en el borde), el gasóleo (película de
// colores), la sepiolita, las gotas que va soltando un vehículo, la huella sucia de quien lo pisa, las marcas de goma y el humo o el agua de una rueda bloqueada.
//   hayDerrapes(sim), montaDerrapes(sim, esc, THREE, grupo) → { ponTiempo(t), libera() }. Lo llama piezas_temario.js. Todo sale de sim.derrame y de a.fis
// (derrapes_sim.js) y del segundo t: la línea de tiempo puede ir hacia atrás o saltar. No pone luces ni sombras.
import { DT, estado } from './sim.js?v=5b26c4c451';
import { borde } from './derrapes_sim.js?v=5b26c4c451';
const lim = (x, a, b) => Math.max(a, Math.min(b, x)), azar = n => { const x = Math.sin(n * 91.7 + 3.1) * 24634.6345; return x - Math.floor(x); };
export const hayDerrapes = sim => !!sim.derrame;

export function montaDerrapes(sim, esc, THREE, grupo) {
  const D = sim.derrame, g = sim.g, uT = { value: 0 }, tira = [], mojado = !!(g.mu && g.mu < 0.6) || !!esc.mojado, alto = (x, y) => (g.altura ? g.altura(x, y) : 0), guarda = x => { tira.push(x); return x; };
  const pon = (geo, mat, orden, nombre) => { const m = new THREE.Mesh(guarda(geo), mat); m.name = nombre; m.raycast = () => {}; m.renderOrder = orden; m.frustumCulled = false; m.receiveShadow = true; grupo.add(m); return m; };
  const base = { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5, side: THREE.DoubleSide };
  const RUIDO = `float hz(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float rz(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hz(i), hz(i + vec2(1, 0)), f.x), mix(hz(i + vec2(0, 1)), hz(i + vec2(1, 1)), f.x), f.y); }
    float rf(vec2 p){ return rz(p) * 0.55 + rz(p * 2.3 + 7.1) * 0.3 + rz(p * 5.1 + 3.7) * 0.15; }
    vec3 iris(float h){ return 0.5 + 0.5 * cos(6.28318 * (h * vec3(1.0, 1.22, 1.5) + vec3(0.0, 0.36, 0.68))); }`;
  // suelo mojado por algo: aq = sitio dentro de la mancha (largo 1 = el borde), aD = [segundo en que aparece, clase, grosor], aM = metros de verdad
  const conDatos = (mat, cuerpo, normal = '') => { mat.onBeforeCompile = s => {
    s.uniforms.uT = uT;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aq, aM; attribute vec3 aD; varying vec2 vQ, vM; varying vec3 vD;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvQ = aq; vM = aM; vD = aD;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uT; varying vec2 vQ, vM; varying vec3 vD;\n' + RUIDO).replace('#include <color_fragment>', '#include <color_fragment>\nif (uT < vD.x) discard;\n' + cuerpo).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + normal);
  }; mat.customProgramCacheKey = () => 'derrape' + cuerpo.length + normal.length; return guarda(mat); };
  const ACEITE = conDatos(new THREE.MeshPhysicalMaterial({ ...base, color: 0xffffff, roughness: 0.09, metalness: 0, clearcoat: 0.7, clearcoatRoughness: 0.03, envMapIntensity: 0.6 }), `
    float r = length(vQ), n = rf(vM * 1.7), fino = rf(vM * 6.0 + 20.0), gas = step(0.5, vD.y), g0 = clamp((1.0 - r) * 2.2 + (n - 0.5) * 0.9, 0.0, 1.0) * vD.z; g0 = min(g0, 1.0);      // g0: grosor (en el borde, casi nada)
    vec3 mira = normalize(vViewPosition); float ras = 1.0 - abs(dot(mira, normalize(vNormal)));
    float bandas = g0 * 1.7 + n * mix(1.5, 1.1, gas) + fino * 0.3 + ras * 0.8 + rz(vM * 0.6 + 9.0) * 1.6; vec3 col = iris(bandas); col = mix(vec3(dot(col, vec3(0.333))), col, mix(0.85, 0.62, gas));
    float peli = mix(smoothstep(0.62, 0.12, g0) * 0.65 + 0.05, 0.25 + 0.75 * smoothstep(0.35, 0.7, n), gas);      // dónde se ven los colores: en el aceite, donde es fino; en el gasóleo, en todo
    vec3 oscuro = mix(vec3(0.010, 0.008, 0.006), vec3(0.035, 0.036, 0.040), gas);
    diffuseColor.rgb = mix(oscuro, col * col * mix(0.30, 0.42, gas), peli);
    float bordeS = smoothstep(1.0, 0.86, r + (fino - 0.5) * 0.16);
    diffuseColor.a = bordeS * mix(mix(0.55, 0.9, smoothstep(0.03, 0.35, g0)), 0.34 + 0.3 * n, gas);`, `roughnessFactor = mix(0.07, 0.2, rf(vM * 3.0));`);
  const POLVO = conDatos(new THREE.MeshStandardMaterial({ ...base, color: 0xffffff, roughness: 1, metalness: 0 }), `
    float r = length(vQ), n = rf(vM * 2.2), gr = hz(floor(vM * 55.0)), gr2 = rz(vM * 28.0);
    diffuseColor.rgb = mix(vec3(0.42, 0.34, 0.24), vec3(0.74, 0.66, 0.52), clamp(gr2 * 0.7 + gr * 0.5 - 0.1, 0.0, 1.0)) * (0.78 + 0.35 * n);
    float mancha = smoothstep(0.50, 0.68, rf(vM * 1.1 + 40.0)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.13, 0.10, 0.07), mancha * 0.6);      // donde ha chupado el aceite
    diffuseColor.a = smoothstep(1.03, 0.72, r + (gr2 - 0.5) * 0.35) * (0.72 + 0.28 * step(0.35, gr + n * 0.5));`);

  // ---- manchas: abanico con el mismo borde que usa la cuenta ----
  const deTipo = { aceite: [], polvo: [] };
  for (const m of D.manchas) if (!m.oculta) deTipo[m.tipo === 'sepiolita' ? 'polvo' : 'aceite'].push(m);
  const abanico = (L, mat, nombre, orden) => { if (!L.length) return; const P = [], Q = [], DD = [], MM = [], ix = [], N = 96, AN = [0, 0.25, 0.5, 0.75, 0.9, 1.04];
    for (const m of L) { const o = P.length / 3; for (const k of AN) for (let i = 0; i <= N; i++) { const th = i / N * 2 * Math.PI, b = borde(m, th) * k, p = Math.cos(th) * b * m.la, q = Math.sin(th) * b * m.lb, x = m.x + p * m.c - q * m.s, y = m.y + p * m.s + q * m.c; P.push(x, 0.022 + alto(x, y), -y); Q.push(Math.cos(th) * k, Math.sin(th) * k); DD.push(-9, m.tipo === 'gasoil' ? 1 : 0, 1); MM.push(p + (m.semilla || 1) * 13, q); }
      for (let a = 0; a < AN.length - 1; a++) for (let i = 0; i < N; i++) { const c = o + a * (N + 1) + i, d = c + N + 1; ix.push(c, d, c + 1, c + 1, d, d + 1); } }
    monta(P, Q, DD, MM, ix, mat, nombre, orden); };
  function monta(P, Q, DD, MM, ix, mat, nombre, orden) { const geo = new THREE.BufferGeometry(), n = P.length / 3, nor = new Float32Array(n * 3); for (let i = 0; i < n; i++) nor[i * 3 + 1] = 1; geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); geo.setAttribute('aq', new THREE.Float32BufferAttribute(Q, 2)); geo.setAttribute('aD', new THREE.Float32BufferAttribute(DD, 3)); geo.setAttribute('aM', new THREE.Float32BufferAttribute(MM, 2)); geo.setIndex(ix); return pon(geo, mat, orden, nombre); }
  abanico(deTipo.aceite, ACEITE, 'aceite', 4); abanico(deTipo.polvo, POLVO, 'sepiolita', 2);
  if (D.gotas.length) { const P = [], Q = [], DD = [], MM = [], ix = [], N = 12;      // gotas: cada una aparece en su segundo
    D.gotas.forEach((c, j) => { const o = P.length / 3, y0 = 0.021 + alto(c.x, c.y); P.push(c.x, y0, -c.y); Q.push(0, 0); DD.push(c.t, 0, c.charco ? 6 : 0.9); MM.push(c.x, c.y); for (let i = 0; i <= N; i++) { const th = i / N * 6.28318, b = c.r * (1.12 + 0.2 * Math.sin(3 * th + j) + 0.12 * Math.sin(5 * th + j * 2)); P.push(c.x + Math.cos(th) * b, y0, -(c.y + Math.sin(th) * b)); Q.push(Math.cos(th) * 1.02, Math.sin(th) * 1.02); DD.push(c.t, 0, c.charco ? 6 : 0.9); MM.push(c.x + Math.cos(th) * b, c.y + Math.sin(th) * b); if (i < N) ix.push(o, o + 1 + i, o + 2 + i); } });
    monta(P, Q, DD, MM, ix, ACEITE, 'gotas', 4); }

  // ---- huellas: por dónde ha pasado cada rueda ----
  const P = [], DD = [], ix = [], M = [], fum = []; const marca = (x, y, h, W) => { const s = -Math.sin(h) * W, c = Math.cos(h) * W; return [[x + s, y + c], [x - s, y - c]]; };
  for (const a of sim.actores) { const f = a.fis; if (!f || !f.S2 && !a.PX) continue; const kC = a.choque >= 0 ? Math.floor(a.choque / DT) : sim.nT - 1, camion = !!f.HR;
    f.B.ru.forEach((r, i) => { let ant = -1, largo = 0, xa = 0, ya = 0; const dob = camion && !r[3] && r[5] === 1, W = camion ? (dob ? 0.27 : 0.16) : 0.095;
      for (let k = f.k0; k <= Math.min(kC, sim.nT - 1); k++) {
        const rem = r[5] === 2, h = rem ? f.HR[k] : f.H[k], bx = f.X[k] - (camion ? Math.cos(f.H[k]) * f.B.rem.eng : 0), by = f.Y[k] - (camion ? Math.sin(f.H[k]) * f.B.rem.eng : 0), x = bx + Math.cos(h) * r[0] - Math.sin(h) * r[1], y = by + Math.sin(h) * r[0] + Math.cos(h) * r[1];
        const des = f.DES[i][k], pel = f.PEL[i][k], d = Math.hypot(x - xa, y - ya); if (k > f.k0 && d < 0.02) { ant = d < 1e-6 ? ant : ant; continue; }
        const goma = pel > 0.4 ? 0 : lim((des - 0.4) / 2.5, 0, 1) * (mojado ? 0.55 : 0.8), suc = pel > 0.04 ? 0.75 * Math.sqrt(pel) : 0, al = Math.max(goma, suc);
        if (al > 0.02) { const dir = k > f.k0 && d > 0.02 ? Math.atan2(y - ya, x - xa) : h, an = lim(Math.abs(Math.sin(h - dir)) * 0.12, 0, 0.12), [p, q] = marca(x, y, dir, W + an), o = P.length / 3; largo += d;
          for (const [z, u] of [[p, 1], [q, -1]]) { P.push(z[0], 0.026 + alto(z[0], z[1]), -z[1]); DD.push(k * DT, suc > goma ? 1 : 0, al); M.push(u * (dob ? 2 : 1), largo); } if (ant >= 0) ix.push(ant, ant + 1, o, o, ant + 1, o + 1); ant = o; } else ant = -1;
        // humo de goma en seco, agua en mojado: solo donde la rueda va clavada o de lado con ganas, y no sobre el aceite
        if (des > 1.6 && pel < 0.12) { const n = camion ? 2 : 1, F = lim(des / 12, 0.15, 1); for (let j = 0; j < n; j++) { const z = k * 7.3 + i * 3.1 + j; fum.push([x + (azar(z) - 0.5) * 0.5, y + (azar(z + 0.3) - 0.5) * 0.5, k * DT + azar(z + 0.7) * DT, Math.cos(f.DIR[k]) * a.V[k] * 0.35 + (azar(z + 1) - 0.5) * 1.6, Math.sin(f.DIR[k]) * a.V[k] * 0.35 + (azar(z + 2) - 0.5) * 1.6, F, azar(z + 4)]); } }
        xa = x; ya = y; } }); }
  if (ix.length) {
    const mat = conDatos(new THREE.MeshStandardMaterial({ ...base, polygonOffsetFactor: -6, polygonOffsetUnits: -6, color: 0xffffff, roughness: 0.55, metalness: 0 }), `
      float lado = abs(vQ.x), doble = step(1.02, max(vD.z, 0.0) * 0.0 + vM.x), tira1 = smoothstep(1.0, 0.8, lado), hueco = mix(1.0, smoothstep(0.03, 0.16, lado), vM.x), surco = 0.72 + 0.28 * step(0.35, fract(vQ.x * 3.5)), gr = 0.7 + 0.3 * hz(floor(vM.y * vec2(40.0, 40.0) + vQ.x * 9.0));
      diffuseColor.rgb = mix(vec3(0.012), mix(vec3(0.016, 0.013, 0.012), iris(vM.y * 0.35 + vQ.x * 0.5) * 0.16, 0.30 * vD.y), vD.y); diffuseColor.a = vD.z * tira1 * hueco * surco * gr;`, 'roughnessFactor = mix(0.75, 0.16, vD.y);');
    const q = [], mm = []; for (let i = 0; i < M.length; i += 2) { const dob = Math.abs(M[i]) > 1.5 ? 1 : 0; q.push(Math.sign(M[i]), 0); mm.push(dob, M[i + 1]); } monta(P, q, DD, mm, ix, mat, 'huellas', 4);
  }
  // ---- humo o agua ----
  if (fum.length) {
    const n = fum.length, geo = new THREE.InstancedBufferGeometry(), S = new Float32Array(n * 4), V = new Float32Array(n * 4); geo.instanceCount = n; geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); geo.setIndex([0, 1, 2, 0, 2, 3]);
    fum.forEach((p, i) => { S.set([p[0], 0.12 + alto(p[0], p[1]), -p[1], p[2]], i * 4); V.set([p[3], -p[4], p[5], p[6]], i * 4); });
    geo.setAttribute('aS', new THREE.InstancedBufferAttribute(S, 4)); geo.setAttribute('aV', new THREE.InstancedBufferAttribute(V, 4)); const vida = mojado ? 0.75 : 1.9;
    const mat = guarda(new THREE.ShaderMaterial({ uniforms: { uT, uC: { value: new THREE.Color(mojado ? 0xc3ccd3 : 0xd8d8d6) }, uA: { value: mojado ? 0.2 : 0.13 }, uB: { value: g.noche ? 0.35 : 1 } }, transparent: true, depthWrite: false,
      vertexShader: `attribute vec4 aS, aV; uniform float uT; varying vec2 vP; varying float vA, vS; void main(){ float e = (uT - aS.w) / ${vida.toFixed(2)}; vP = position.xy; vS = aV.w;
        if (e < 0.0 || e > 1.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); vA = 0.0; return; }
        float s = e * ${vida.toFixed(2)}, k = (1.0 - exp(-2.2 * s)) / 2.2; vec3 p = aS.xyz + vec3(aV.x, 0.0, aV.y) * k; p.y += ${mojado ? '(1.9 * aV.z + 0.5 * aV.w) * s - 2.6 * s * s' : '(0.5 + 0.6 * aV.w) * s'}; float r = ${mojado ? '(0.16 + 0.75 * e) * (0.5 + 0.6 * aV.z)' : '(0.18 + 1.25 * sqrt(e)) * (0.55 + 0.6 * aV.z)'};
        vA = smoothstep(0.0, 0.08, e) * (1.0 - e) * (0.35 + 0.65 * aV.z); vec4 c = viewMatrix * vec4(p, 1.0); c.xy += position.xy * r; gl_Position = projectionMatrix * c; }`,
      fragmentShader: `uniform vec3 uC; uniform float uA, uB; varying vec2 vP; varying float vA, vS; ${RUIDO} void main(){ float r = length(vP), n = rf(vP * 2.0 + vS * 30.0), a = smoothstep(1.0, 0.1, r + (n - 0.5) * 0.7) * vA * uA; if (a < 0.004) discard; gl_FragColor = vec4(uC * uB * (0.85 + 0.25 * n), a);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` }));
    pon(geo, mat, 7, mojado ? 'agua-ruedas' : 'humo-ruedas');
  }
  return { ponTiempo(t) { uT.value = t; }, libera() { for (const x of tira) x.dispose(); } };
}

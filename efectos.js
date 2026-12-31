// efectos.js — que se vea lo que la escena cuenta: el viento, la balsa de agua, la cuesta y hasta dónde alumbran los faros.
//   creaEfectos(sim, esc, variante, THREE) → { grupo, ponTiempo(t), libera() } o null si la escena no lleva ninguno. Lo llama piezas_temario.js.
// Todo sale del segundo t (sin memoria de un fotograma a otro): la línea de tiempo puede ir hacia atrás o saltar. Nada proyecta sombra ni estorba al pulsar.
// Lo que mira:
//   sim.g.viento (tramos.js)      manga en su poste, polvo y hierba que cruzan solo donde sopla, una flecha en el suelo que empuja a cada vehículo y la huella del
//                                 protagonista junto a la línea por la que iba, para ver cuánto se ha ido
//   charco: { u0, u1, carril }    (escena o versión, en carretera) balsa de agua en ese carril y el agua que levantan las ruedas
//   sim.g.relieve con cuesta      una cuña con lo que sube la vía respecto a una línea a nivel, y su tanto por ciento. cuestaEn: u (0) dónde se pone; cuestaEn: false, no; cuestaBaja: true, contada para quien baja
//   cuesta: { brazo, a0, a1, pct }  (escena, en un cruce, donde el suelo es llano) la misma cuña como indicador: sube hacia el centro del cruce
//   alcances: ['A', …]            de noche: hasta dónde alumbran las luces que lleva cada uno, con sus metros. 40 y 100 son cifras orientativas
// PENDIENTE DE REVISAR POR UN PROFESOR DE AUTOESCUELA.
import { DT, estado } from './sim.js?v=5b26c4c451';

const lim = (x, a, b) => Math.max(a, Math.min(b, x)), suave = x => { x = lim(x, 0, 1); return x * x * (3 - 2 * x); }, CORTAS = 40, LARGAS = 100;

export function creaEfectos(sim, esc, variante, THREE) {
  const g = sim.g, v = variante || {}, tramo = g.tipo === 'tramo', de = k => (v[k] !== undefined ? v[k] : esc[k]);
  const charco = tramo && de('charco'), cuestaPct = tramo ? (g.pendiente ? g.pendiente.sube * g.pendiente.pct : g.cuesta || 0) : 0, enCruce = !tramo && g.tipo === 'cruce' && de('cuesta');
  const hayCuesta = (tramo && cuestaPct && de('cuestaEn') !== false) || enCruce, alcances = tramo && de('alcances');
  if (!(tramo && g.viento) && !charco && !hayCuesta && !alcances) return null;
  const grupo = new THREE.Group(); grupo.name = 'efectos'; const tira = [], L = [];
  const guarda = x => { tira.push(x); return x; };
  const pon = (geo, mat, orden = 3) => { const o = new THREE.Mesh(guarda(geo), mat); o.raycast = () => {}; o.renderOrder = orden; o.frustumCulled = false; grupo.add(o); return o; };
  const plano = (color, opacity = 1) => guarda(new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide, fog: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
  const alto = (x, y) => (g.altura ? g.altura(x, y) : 0), P = (u, lat, h) => { const p = g.xy(u, lat); return [p[0], h + alto(p[0], p[1]), -p[1]]; };
  // malla de triángulos que se vuelve a escribir: pinta(lista de cuadriláteros [a, b, c, d])
  const tiras = (n, mat, orden) => {
    const geo = new THREE.BufferGeometry(), p = new Float32Array(n * 12), ix = []; for (let i = 0; i < n; i++) { const o = i * 4; ix.push(o, o + 1, o + 2, o, o + 2, o + 3); }
    geo.setAttribute('position', new THREE.BufferAttribute(p, 3).setUsage(THREE.DynamicDrawUsage)); geo.setIndex(ix); const m = pon(geo, mat, orden);
    m.pinta = Q => { const k = Math.min(n, Q.length); for (let i = 0; i < k; i++) for (let j = 0; j < 4; j++) p.set(Q[i][j], i * 12 + j * 3); geo.setDrawRange(0, k * 6); geo.attributes.position.needsUpdate = true; m.visible = k > 0; }; return m;
  };
  // rótulo que siempre mira a la cámara, con su fondo oscuro para que se lea de día y de noche
  const rotulo = (texto, h = 1, color = '#ffffff') => {
    if (typeof document === 'undefined') return null;
    const c = document.createElement('canvas'), x = c.getContext('2d'), f = 'bold 60px "Segoe UI", Arial, sans-serif'; x.font = f; c.width = Math.ceil(x.measureText(texto).width) + 52; c.height = 88;
    x.fillStyle = 'rgba(14,20,28,.82)'; x.beginPath(); x.roundRect(0, 0, c.width, c.height, 26); x.fill(); x.font = f; x.fillStyle = color; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(texto, c.width / 2, 47);
    const t = guarda(new THREE.CanvasTexture(c)); t.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(guarda(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, fog: false, toneMapped: false })));
    s.scale.set(h * c.width / c.height, h, 1); s.renderOrder = 9; s.raycast = () => {}; const an = c.width / c.height; s.onBeforeRender = (r, e, cam) => { s.material.opacity = cam.userData.espejo ? 0 : 1; if (cam.userData.espejo) return; const k = Math.min(h, s.position.distanceTo(cam.position) * 0.045); if (Math.abs(k - s.scale.y) > 0.01) { s.scale.set(k * an, k, 1); s.updateMatrixWorld(true); } };      // de cerca no crece: llenaba media pantalla
    grupo.add(s); return s;
  };
  const enK = t => { const k = lim(Math.floor(t / DT), 0, sim.nT - 2); return [k, lim(t / DT - k, 0, 1)]; }, mezcla = (A, [k, f]) => A[k] + (A[k + 1] - A[k]) * f;
  const uv = (a, t) => { const q = enK(t); return [mezcla(a.U, q), -a.dir * mezcla(a.D, q), mezcla(a.V, q)]; };      // sitio en la vía: [u, lat (a la izquierda del sentido +), m/s]

  // ---------- Viento ----------
  if (tramo && g.viento) {
    const V = g.viento, sg = V.de === 'der' ? 1 : -1, z = V.zona || [-1e4, 1e4], a = Math.max(z[0], -g.vista - 20), b = Math.min(z[1], g.vista + 20), um = (a + b) / 2, F = lim(V.a / 1.7, 0.55, 1.3), LAT = 46;
    // polvo y briznas: cada uno cruza la vía de lado a lado y vuelve a empezar; los mueve la tarjeta gráfica
    const n = Math.round(lim((b - a) * 2.4, 160, 620)), geo = new THREE.InstancedBufferGeometry(); geo.instanceCount = n;
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0]), 3)); geo.setIndex([0, 1, 2, 0, 2, 3]);
    const s = new Float32Array(n * 4), o = new Float32Array(n * 3), w = new Float32Array(n * 2); let r = 7; const azar = () => (r = (r * 16807) % 2147483647) / 2147483647;      // siempre el mismo viento en la misma escena
    for (let i = 0; i < n; i++) { const u = a + (b - a) * azar(), p = g.xy(u, 0); o.set([p[0], alto(p[0], p[1]), -p[1]], i * 3); w.set([-Math.sin(p[2]) * sg, -Math.cos(p[2]) * sg], i * 2); for (let j = 0; j < 4; j++) s[i * 4 + j] = azar(); }
    geo.setAttribute('sitio', new THREE.InstancedBufferAttribute(o, 3)); geo.setAttribute('hacia', new THREE.InstancedBufferAttribute(w, 2)); geo.setAttribute('semilla', new THREE.InstancedBufferAttribute(s, 4));
    const U = { uT: { value: 0 }, uV: { value: 13 * F }, uA: { value: g.noche ? 0.3 : 0.75 } };
    const mat = guarda(new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: `attribute vec3 sitio; attribute vec2 hacia; attribute vec4 semilla; uniform float uT, uV; varying vec2 vP; varying float vA, vB;
      void main(){
        float brizna = step(0.8, semilla.w), rapido = 0.7 + 0.6 * semilla.z, x = mod(semilla.y * ${LAT.toFixed(1)} + uT * uV * rapido, ${LAT.toFixed(1)}) - ${(LAT / 2).toFixed(1)};
        vec3 d = vec3(hacia.x, 0.0, hacia.y); float y = 0.12 + 2.3 * semilla.x * semilla.x + 0.16 * sin(x * 0.7 + semilla.z * 40.0) * (0.3 + semilla.x);
        vec3 p = sitio + d * x; p.y += y; vec3 eje = normalize(d + vec3(0.0, 0.10 * cos(x * 0.7 + semilla.z * 40.0) + brizna * 0.8 * sin(uT * 9.0 + semilla.z * 60.0), 0.0));
        vec3 ojo = cameraPosition - p; float lejos = length(ojo); vec3 lado = normalize(cross(eje, ojo));
        float largo = mix(1.1 + 1.7 * semilla.z, 0.16 + 0.12 * semilla.z, brizna), ancho = mix(max(0.016, lejos * 0.0009), max(0.03, lejos * 0.0013), brizna);
        vP = vec2(position.x, position.y); vB = brizna; vA = smoothstep(0.0, 5.0, ${(LAT / 2).toFixed(1)} - abs(x)) * smoothstep(2.0, 5.0, lejos) * (1.0 - smoothstep(110.0, 190.0, lejos));
        gl_Position = projectionMatrix * viewMatrix * vec4(p + eje * (position.x - 0.5) * largo + lado * position.y * ancho, 1.0);
      }`, fragmentShader: `uniform float uA; varying vec2 vP; varying float vA, vB; void main(){ float a = (1.0 - vP.y * vP.y) * mix(sin(3.14159 * vP.x) * uA, 0.95, vB) * vA; if (a < 0.01) discard; gl_FragColor = vec4(mix(vec3(0.93, 0.95, 0.96), vec3(0.42, 0.40, 0.16), vB), a); }` }));
    const nube = pon(geo, mat, 6); nube.name = 'viento';
    // mangas: una al empezar el viento y otra más adelante, del lado de donde sopla. Se escriben sus anillos en cada fotograma: ondean
    const lona = guarda(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide })), poste = guarda(new THREE.MeshStandardMaterial({ color: 0xb9bec2, roughness: 0.4, metalness: 0.6 })), gp = guarda(new THREE.CylinderGeometry(0.045, 0.06, 4.6, 10)), N = 10, K = 14;
    const mangas = (V.zona ? [a + 10, a + 62, a + 118] : [-34, 24, 82]).filter(u => u < b).map((u, i) => {
      const lado = -sg, p = g.xy(u, lado * (g.pavDer(u, -lado) + 2.4)), y = alto(p[0], p[1]), dir = [-Math.sin(p[2]) * sg, -Math.cos(p[2]) * sg], pos = new Float32Array((N * 2) * K * 3), col = new Float32Array(pos.length), ix = [];
      const m = new THREE.Mesh(gp, poste); m.position.set(p[0], y + 2.3, -p[1]); m.raycast = () => {}; m.castShadow = true; grupo.add(m);
      for (let q = 0; q < N * 2; q++) for (let k = 0; k < K; k++) col.set((q >> 1) % 4 < 2 ? [0.75, 0.05, 0.05] : [0.92, 0.92, 0.9], (q * K + k) * 3);      // anillos dobles: cada franja, de un solo color
      for (let q = 0; q < N * 2 - 1; q++) for (let k = 0; k < K; k++) { const c = q * K + k, d = q * K + (k + 1) % K; ix.push(c, d, c + K, d, d + K, c + K); }
      const h = new THREE.BufferGeometry(); h.setAttribute('position', new THREE.BufferAttribute(pos, 3)); h.setAttribute('color', new THREE.BufferAttribute(col, 3)); h.setIndex(ix); const tela = pon(h, lona, 0); tela.castShadow = true; tela.name = 'manga';
      return { h, pos, x: p[0], y: y + 4.5, z: -p[1], dir, i };
    });
    const ondea = t => { for (const m of mangas) {
      let x = m.x, y = m.y, z = m.z; const paso = 2.3 / (N - 1);
      for (let q = 0; q < N; q++) {
        const f = q / (N - 1), cae = 0.10 / F + 0.10 * f + 0.10 * f * Math.sin(t * 8.5 - q * 0.9 + m.i * 2), tuerce = 0.16 * f * Math.sin(t * 6.1 - q * 0.8 + m.i), R = 0.3 - 0.17 * f, cx = m.dir[0], cz = m.dir[1], dx = cx * Math.cos(tuerce) - cz * Math.sin(tuerce), dz = cx * Math.sin(tuerce) + cz * Math.cos(tuerce);
        if (q) { x += dx * paso * Math.cos(cae); z += dz * paso * Math.cos(cae); y -= paso * Math.sin(cae); }
        for (let k = 0; k < K; k++) { const w = k / K * 6.28318, c = Math.cos(w) * R, s = Math.sin(w) * R; for (const e of [0, 1]) m.pos.set([x - dz * c, y + s, z + dx * c], ((q * 2 + e) * K + k) * 3); }
      }
      m.h.attributes.position.needsUpdate = true; m.h.computeVertexNormals();
    } };
    // la flecha que empuja a cada vehículo, en el suelo, del lado de donde viene el viento; crece con la fuerza (al abrigo de un camión se encoge)
    const llevan = sim.actores.filter(q => q.EMP && !['camion', 'tractor', 'bus', 'bomberos', 'oveja', 'ciervo', 'perro', 'jabali', 'vaca', 'peaton', 'peaton_perro', 'silla_ruedas', 'jinete'].includes(q.d.tipo) && !q.d.parado).slice(0, 4), azul = plano(0x9fe0ff, 0.9);
    const flechas = tiras(llevan.length * 3, azul, 5), fuerza = (q, t) => { let s = 0; for (let i = 0; i < 6; i++) s += Math.abs(mezcla(q.EMP, enK(t - i * 0.05))); return s / 6; };
    const pintaFlechas = t => { const Q = []; for (const q of llevan) {
      const e = fuerza(q, t); if (e < 0.12 || (q.choque >= 0 && t > q.choque)) continue; const [u, lat] = uv(q, t), l = lim(e / 1.6, 0.35, 1.5) * 1.7, c = lat - sg * (q.T.W / 2 + 0.25), w = 0.17, x0 = c - sg * (l + 0.75), xm = c - sg * 0.7;
      Q.push([P(u - w, x0, 0.05), P(u + w, x0, 0.05), P(u + w, xm, 0.05), P(u - w, xm, 0.05)], [P(u - 0.55, xm, 0.05), P(u + 0.55, xm, 0.05), P(u, c, 0.05), P(u, c, 0.05)]);
    } flechas.pinta(Q); };
    // la huella del protagonista: por dónde ha pasado, y la línea por la que iba al entrar el viento
    const yo = sim.actores.find(q => q.d.id === esc.yo && q.EMP), cambia = yo && sim.eventos.some(e => e.id === yo.d.id && /^cambia\d/.test(e.tipo)), color = new THREE.Color(yo ? yo.d.color : 0xffffff).lerp(new THREE.Color(0xffffff), 0.12), M = 44;
    const huella = yo && tiras(M, plano(color, 0.9), 4), guia = yo && !cambia && tiras(30, plano(0xffffff, 0.85), 4);
    let t0 = 0; if (guia) for (let k = 0; k < sim.nT; k++) if (Math.abs(yo.EMP[k]) > 0.05) { t0 = k * DT; break; }
    const ref = guia ? uv(yo, t0) : null;
    const pintaHuella = t => {
      if (!yo) return; const Q = [], fin = yo.choque >= 0 ? Math.min(t, yo.choque) : t, [uA, , vA] = uv(yo, fin), dt = 46 / Math.max(6, Math.abs(vA)) / M; let ant = null;
      for (let i = 0; i <= M; i++) { const ti = fin - i * dt; if (ti < 0) break; const [u, l] = uv(yo, ti), w = 0.13, q = [P(u, l - w, 0.035), P(u, l + w, 0.035)]; if (ant) Q.push([ant[0], ant[1], q[1], q[0]]); ant = q; }
      huella.pinta(t > t0 + 0.2 ? Q : []);
      if (guia) { const G = []; if (t > t0) for (let i = 0; i < 26; i++) { const u = ref[0] + yo.dir * i * 5; if ((uA + yo.dir * 24 - u) * yo.dir < 0) break; if (Math.abs(u - uA) > 75) continue; G.push([P(u, ref[1] - 0.045, 0.032), P(u, ref[1] + 0.045, 0.032), P(u + yo.dir * 2.4, ref[1] + 0.045, 0.032), P(u + yo.dir * 2.4, ref[1] - 0.045, 0.032)]); } guia.pinta(G); }
    };
    L.push(t => { U.uT.value = t; ondea(t); pintaFlechas(t); pintaHuella(t); });
  }

  // ---------- Balsa de agua ----------
  if (charco) {
    const { u0, u1 } = charco, c = -(g.lat0 + (g.N - (charco.carril || 1) + 0.5) * g.w), w = charco.ancho || g.w / 2 + 0.5, B = 64, C = 6, p = [], ix = [], borde = a => 0.9 + 0.06 * Math.sin(3 * a + 1) + 0.035 * Math.sin(7 * a + 2.3) + 0.02 * Math.sin(13 * a);
    const um = (u0 + u1) / 2, ru = (u1 - u0) / 2, forma = a => { const x = Math.cos(a), y = Math.sin(a), k = 1 / (x ** 4 + y ** 4) ** 0.25; return [x * k * (0.985 + 0.015 * Math.sin(5 * a)), y * k * borde(a)]; };
    const capa = (k, h, m) => { const p = [...P(um, c, h)], ix = []; for (let j = 1; j <= C; j++) for (let i = 0; i < B; i++) { const f = forma(i / B * 2 * Math.PI); p.push(...P(um + f[0] * ru * k * j / C, c + f[1] * w * k * j / C, h)); }
      for (let i = 0; i < B; i++) { const n = (i + 1) % B; ix.push(0, 1 + n, 1 + i); for (let j = 0; j < C - 1; j++) { const a = 1 + j * B + i, b = 1 + j * B + n; ix.push(a, b, a + B, b, b + B, a + B); } }
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); geo.setIndex(ix); geo.computeVertexNormals(); const N = geo.attributes.normal; for (let i = 0; i < N.count; i++) N.setXYZ(i, 0, 1, 0); return pon(geo, m, 1); };
    const agua = (color, opacity, roughness) => guarda(new THREE.MeshStandardMaterial({ color, roughness, metalness: 0, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 0.8, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    const orla = capa(1.05, 0.014, agua(0x14191d, 0.55, 0.3)), lamina = capa(1, 0.02, agua(0x2f4a5e, 0.82, 0.12)); orla.receiveShadow = lamina.receiveShadow = true; lamina.name = 'balsa';
    // el agua que echan las ruedas: gotas que salen hacia los lados y caen, y una cortina baja junto a cada rueda. Cada gota sabe cuándo salió
    const X = sim.actores.filter(q => q.U && !q.d.parado).filter(q => { for (let k = 0; k < sim.nT; k += 8) if (q.U[k] > u0 && q.U[k] < u1 && Math.abs(-q.dir * q.D[k] - c) < w) return true; return false; }).slice(0, 3);
    const G = 420, nG = G * Math.max(1, X.length), geo = new THREE.BufferGeometry(), pos = new Float32Array(nG * 3), dat = new Float32Array(nG * 2), S = Array.from({ length: G * 5 }, (_, i) => { const x = Math.sin((i + 1) * 91.7) * 43758.5453; return x - Math.floor(x); });
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('dato', new THREE.BufferAttribute(dat, 2));
    const gotas = new THREE.Points(guarda(geo), guarda(new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uH: { value: 900 } }, vertexShader: 'attribute vec2 dato; uniform float uH; varying float vA; void main(){ vec4 q = viewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * q; gl_PointSize = clamp(dato.x * uH * projectionMatrix[1][1] / max(0.5, -q.z), 1.0, 90.0); vA = dato.y; }',
      fragmentShader: 'varying float vA; void main(){ float r = length(gl_PointCoord - 0.5) * 2.0, a = (1.0 - r * r) * vA; if (r > 1.0 || a < 0.01) discard; gl_FragColor = vec4(0.86, 0.92, 0.96, a); }' }))); gotas.frustumCulled = false; gotas.raycast = () => {}; gotas.renderOrder = 7; gotas.onBeforeRender = r => { gotas.material.uniforms.uH.value = r.domElement.height / 2; }; grupo.add(gotas);
    L.push(t => {
      let n = 0;
      for (const a of X) for (let i = 0; i < G; i++) {
        const s = j => S[i * 5 + j], niebla = i % 3 === 0, dura = niebla ? 0.85 : 0.6, edad = (t / dura + s(0)) % 1 * dura, te = t - edad; if (te < 0 || (a.choque >= 0 && te > a.choque)) continue;
        const [u, lat, V] = uv(a, te), atr = i % 4 === 0 ? -1 : 1, ue = u + a.dir * atr * a.T.L * 0.31; if (ue < u0 + 0.6 || ue > u1 - 0.6 || V < 3 || Math.abs(lat - c) > w) continue;
        const k = lim(V / 25, 0.2, 1.4), l = i & 1 ? 1 : -1, sale = l * (niebla ? 1.6 + 2.6 * s(1) : 2.4 + 4.6 * s(1)) * k, sube = (niebla ? 0.9 + 1.6 * s(2) : 1.6 + 3 * s(2)) * k, va = a.dir * V * (niebla ? 0.62 : 0.4) * (0.8 + 0.3 * s(3)), h = 0.08 + sube * edad - (niebla ? 2 : 4.9) * edad * edad; if (h < 0.02) continue;
        const q = P(ue + va * edad, lat + l * a.T.W * 0.46 + sale * edad, h), f = edad / dura; pos.set(q, n * 3); dat[n * 2] = niebla ? 0.24 + 0.8 * f : 0.05 + 0.07 * s(4); dat[n * 2 + 1] = (niebla ? 0.26 : 0.95) * (1 - f * f) * suave(k * 1.6); n++;
      }
      geo.setDrawRange(0, n); geo.attributes.position.needsUpdate = geo.attributes.dato.needsUpdate = true; gotas.visible = n > 0;
    });
  }

  // ---------- Cuesta ----------
  if (hayCuesta) {
    // dos perfiles al lado de la vía: el del suelo y una línea a nivel. Donde el dibujo tiene relieve, el nivel sale del punto alto; donde es llano, lo inclinado es la línea
    let pct, base, techo, n = 24; const pts = [];
    if (tramo) {
      pct = cuestaPct; const uc = typeof de('cuestaEn') === 'number' ? de('cuestaEn') : 0, s = Math.sign(pct), l = 34, lat = u => (g.pavDer(u, -1) + 2.2), arriba = P(uc + s * l / 2, lat(uc + s * l / 2), 0)[1] + 0.12;
      for (let i = 0; i <= n; i++) { const u = uc - s * l / 2 + s * l * i / n, q = P(u, lat(u), 0.12); pts.push([q, [q[0], arriba, q[2]]]); }
    } else {
      const E = enCruce, u = [[1, 0], [0, 1], [-1, 0], [0, -1]][E.brazo], b = g.hw[E.brazo] + 1.7, X = a => [u[0] * a - u[1] * b, u[1] * a + u[0] * b]; pct = E.pct;
      for (let i = 0; i <= n; i++) { const a = E.a1 + (E.a0 - E.a1) * i / n, q = X(a); pts.push([[q[0], 0.17, -q[1]], [q[0], 0.17 + Math.abs(E.a1 - a) * E.pct / 100, -q[1]]]); }
    }
    const cara = tiras(n, plano(0xffb300, 0.42), 4), raya = tiras(n * 2 + 2, plano(0xffffff, 0.95), 5), Q = [], R = [], sube = (q, d) => [q[0], q[1] + d, q[2]];
    for (let i = 0; i < n; i++) { const [a, b] = pts[i], [c, d] = pts[i + 1]; Q.push([a, c, d, b]); R.push([a, c, sube(c, 0.1), sube(a, 0.1)], [b, d, sube(d, 0.1), sube(b, 0.1)]); }
    for (const [i, k] of [[0, 1], [n, -1]]) { const [a, b] = pts[i], c = pts[i + k][0], f = 0.1 / Math.hypot(c[0] - a[0], c[2] - a[2]), x = (c[0] - a[0]) * f, z = (c[2] - a[2]) * f; R.push([a, [a[0] + x, a[1], a[2] + z], [b[0] + x, b[1], b[2] + z], b]); }
    cara.pinta(Q); raya.pinta(R); cara.name = 'cuesta';
    const baja = !!de('cuestaBaja'), pie = pts[tramo ? 0 : 17], r = rotulo(`${tramo ? (baja ? 'Baja' : 'Sube') : 'Cuesta del'} ${Math.abs(pct)} %`, 1.5, '#ffd36b'); if (r) r.position.set(pie[1][0], pie[1][1] + 1.1, pie[1][2]);
    { const m = tiras(6, plano(0xffd36b, 0.95), 5), F = []; const alza = 0.55, una = (i, k) => { const p = pts[i], q = pts[i + k], y = tramo ? 0 : 1; return [[p[y][0], p[y][1] + (tramo ? -0.02 : alza), p[y][2]], [q[y][0], q[y][1] + (tramo ? -0.02 : alza), q[y][2]]]; };      // flecha cuesta arriba (o abajo), a lo largo de la línea inclinada
      const [a, b] = baja ? una(12, -6) : una(3, 6), [, c] = baja ? una(12, -9) : una(3, 9), g1 = 0.13, g2 = 0.42, y0 = tramo ? 0.45 : 0; F.push([sube(a, y0 - g1), sube(b, y0 - g1), sube(b, y0 + g1), sube(a, y0 + g1)], [sube(b, y0 - g2), sube(c, y0), sube(c, y0), sube(b, y0 + g2)]); m.pinta(F); }
  }

  // ---------- Hasta dónde alumbran los faros ----------
  if (alcances) for (const id of alcances) {
    const a = sim.actores.find(q => q.d.id === id); if (!a || !a.U) continue;
    const col = { cruce: 0xffdf8a, carretera: 0x7fd4ff }, M = { cruce: tiras(80, plano(col.cruce, 0.9), 5), carretera: tiras(80, plano(col.carretera, 0.9), 5) }, R = { cruce: rotulo('Cortas: unos 40 m (orientativo)', 1.5, '#ffdf8a'), carretera: rotulo('Largas: 100 m o más (orientativo)', 1.25, '#8fd8ff') };
    const nivel = (q, t) => { let s = 0; for (let i = 0; i < 6; i++) { const l = estado(sim, a, Math.max(0, t - i * 0.05)).luces; s += !l ? (g.noche ? CORTAS : 0) : l.carretera > 0 ? LARGAS : l.cruce > 0 ? CORTAS : 0; } return s / 6; };      // al cambiar de luces, la marca se corre en un cuarto de segundo
    L.push(t => {
      const d = a.choque >= 0 && t > a.choque ? 0 : nivel(a, t), k = d > (CORTAS + LARGAS) / 2 ? 'carretera' : 'cruce', [u, lat] = uv(a, t), s = a.dir, ini = u + s * a.T.L / 2;
      for (const q of ['cruce', 'carretera']) if (q !== k || d < 3) { M[q].pinta([]); if (R[q]) R[q].visible = false; } if (d < 3) return;
      const ancho = x => 0.95 + (k === 'cruce' ? 1.1 : 1.9) * Math.min(1, x / 25), Q = [], w = 0.07, h = 0.05, paso = d / 24;      // dos bordes, una raya cada 20 m y el final, gruesa
      const raya = (x, g) => { const b = ancho(x); for (let j = 0; j < 4; j++) { const p = -b + b * j / 2, q = -b + b * (j + 1) / 2; Q.push([P(ini + s * (x - g), lat + p, h), P(ini + s * x, lat + p, h), P(ini + s * x, lat + q, h), P(ini + s * (x - g), lat + q, h)]); } };
      for (let i = 0; i < 24; i++) for (const l of [1, -1]) { const x = i * paso, y = x + paso, b = ancho(x) * l, c = ancho(y) * l; Q.push([P(ini + s * x, lat + b - w, h), P(ini + s * y, lat + c - w, h), P(ini + s * y, lat + c + w, h), P(ini + s * x, lat + b + w, h)]); }
      for (let x = 20; x < d - 4; x += 20) raya(x, 0.16); raya(d, 0.6); M[k].pinta(Q);
      if (R[k]) { const p = P(ini + s * d, lat - s * (ancho(d) + 0.4), 1.5); if (k === 'carretera') p.splice(0, 3, ...P(ini + s * d * 0.3, lat + s * (ancho(45) + 1.6), 1.5)); R[k].position.set(...p); R[k].visible = true; }
    });
  }
  const ponTiempo = t => { for (const f of L) f(t); }; ponTiempo(0);
  return { grupo, ponTiempo, libera() { grupo.removeFromParent(); for (const x of tira) if (!x.isMaterial && !x.isTexture) x.dispose(); setTimeout(() => { for (const x of tira) if (x.isMaterial || x.isTexture) x.dispose(); }, 6000); } };
}

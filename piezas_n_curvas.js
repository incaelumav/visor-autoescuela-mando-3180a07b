// piezas_n_curvas.js — lo que se ve en «Curvas y caminos» y no estaba en las demás piezas. Lo llama piezas_nuevas.js. No importa three: se le pasa.
//   cuneta   en las curvas con cuneta: true (via.curva), una cuneta de hormigón por fuera, donde suele ir la barrera (con caminoRecto no se dibuja: por ahí entra el camino)
//   perfil:  { de: 'A', a: 'C', u0, u1, desde }  (escena, con via.vaguada) la carretera vista de lado, en un recuadro, con lo que «de» no ve; y ese mismo trozo, en rojo, en el suelo.
//            «desde»: a partir de qué segundo sale (después de la pregunta, para no chivar la respuesta).
//            Lo que no se ve sale de g.seVen, lo mismo que usa la simulación: no es un dibujo aparte.
//   caminoRecto: { u, radio, der, ancho, largo }  un camino de tierra que sigue recto donde la carretera empieza a girar a la izquierda en «u»
//   barro: { u0, u1, der }  dos rodadas de barro que salen de un camino en u0, siguen por el carril y se van borrando hasta u1
//   cargaLado: { de, mu, hueco, atada, desde }  (escena o versión) un recuadro con la furgoneta cortada y una caja suelta. Lo que se desliza sale de los
//            frenazos de «de» (desliza()): el agarre es orientativo, para una caja de plástico sobre madera.
import { DT } from './sim.js?v=02b538803d';
const lim = (x, a, b) => Math.max(a, Math.min(b, x)), hex = c => '#' + (c ?? 0x888888).toString(16).padStart(6, '0');
const conCuneta = g => g.tipo === 'tramo' && g.curvas.some(q => q.cuneta);
const ladoDe = (esc, v) => (esc.cargaLado ? { ...esc.cargaLado, ...(v && v.cargaLado) } : null);
// la caja suelta: cuánto se ha ido hacia delante en cada instante (X, en metros) y cuándo da contra la mampara (golpe)
export function desliza(sim, q) {
  const a = sim.actores.find(x => x.d.id === q.de), X = new Float32Array(sim.nT); let x = 0, v = 0, golpe = null; if (q.atada) return { X, golpe };
  for (let k = 1; k < sim.nT; k++) { const ac = (a.V[k] - a.V[k - 1]) / DT, r = (q.mu ?? 0.35) * 9.81; if (v === 0 && Math.abs(ac) <= r) { X[k] = x; continue; } const s = v === 0 ? -Math.sign(ac) : Math.sign(v), v2 = v + (-ac - s * r) * DT; v = v !== 0 && v2 * v < 0 ? 0 : v2; x += v * DT; if (x >= q.hueco) { x = q.hueco; if (v > 0.3) golpe ??= k * DT; v = 0; } if (x < 0) { x = 0; v = 0; } X[k] = x; }
  return { X, golpe };
}
export const hay = (sim, esc, v) => sim.g.tipo === 'tramo' && (conCuneta(sim.g) || !!(esc.caminoRecto || esc.barro || esc.cargaLado) || !!(sim.g.vaguada && esc.perfil));
// de qué estación a qué estación no ve quien está en u (mirando hacia +u, hasta «hasta»): [desde, hasta] o null
export function tapado(g, u, hasta, paso = 5) { let a = null, b = null; for (let x = u + paso; x <= hasta; x += paso) if (!g.seVen(u, x)) { a ??= x; b = x; } return a == null ? null : [a, b]; }

export function monta(sim, esc, v, THREE, grupo, VEH, cuando) {
  const g = sim.g, G = new THREE.Group(), tira = []; G.name = 'curvas-y-caminos'; grupo.add(G);
  const en = (u, der, y) => { const p = g.xy(u, -der); return [p[0], (g.altura ? g.alturaEn(p[0], p[1]) : 0) + y, -p[1]]; };
  const cinta = (u0, u1, paso, filas, color, m) => {      // filas: [[der(u), altura], …]; color(j) → [r, g, b]
    const P = [], C = [], ix = [], n = filas.length, nU = Math.max(1, Math.round((u1 - u0) / paso));
    for (let i = 0; i <= nU; i++) { const u = u0 + (u1 - u0) * i / nU; filas.forEach(([d, y], j) => { P.push(...en(u, d(u), y)); C.push(...color(j)); }); }
    for (let i = 0; i < nU; i++) for (let j = 0; j < n - 1; j++) { const a = i * n + j, b = a + n; ix.push(a, a + 1, b, b, a + 1, b + 1); }
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); q.setIndex(ix); q.computeVertexNormals(); tira.push(q, m); const o = new THREE.Mesh(q, m); G.add(o); return o;
  };
  if (conCuneta(g) && !esc.caminoRecto) for (const q of g.curvas) if (q.cuneta) {
    const s = q.lado === 'izq' ? 1 : -1, d = x => u => s * (g.pavDer(u, s) + x), H = [[0.5, 0.0], [0.62, 0.03], [1.05, -0.03], [1.12, -0.03], [1.62, 0.12], [1.76, 0.12], [1.9, -0.14]], T = [0.4, 0.4, 0.17, 0.17, 0.3, 0.4, 0.3];      // hormigón: el fondo, más oscuro
    const o = cinta(q.u0 - 30, q.u1 + 30, 3, H.map(([x, y]) => [d(x), y]), j => [T[j], T[j] * 0.985, T[j] * 0.95], new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide })); o.name = 'cuneta'; o.receiveShadow = true;
  }
  const azar = n => { const x = Math.sin(n * 91.7 + 3.1) * 24634.6345; return x - Math.floor(x); }, sua = x => { x = lim(x, 0, 1); return x * x * (3 - 2 * x); };
  if (esc.caminoRecto) {      // la tangente a la curva: la distancia s de recta cae en u = u0 + R·atan(s/(R + d)) y a √(s² + (R + d)²) − R del eje
    const q = esc.caminoRecto, R = q.radio, P = [], C = [], ix = [], M = 10, N = 60, pav = g.pavDer(q.u + 20, 1) + 0.15;
    for (let i = 0; i <= N; i++) for (let j = 0; j <= M; j++) {
      const d = q.der + (j / M - 0.5) * (q.ancho + 1.2), s0 = Math.sqrt(Math.max(0, (R + pav) ** 2 - (R + d) ** 2)), s = s0 + (q.largo - s0) * (i / N) ** 1.4, x = Math.abs(j / M - 0.5) * 2, rod = Math.exp(-(((x - 0.4) / 0.14) ** 2)), w = 0.82 + 0.3 * azar(i * 13 + j);
      P.push(...en(q.u + R * Math.atan2(s, R + d), Math.hypot(s, R + d) - R, x > 0.95 ? -0.12 : 0.07 - rod * 0.03)); const c = (0.36 + rod * 0.16 - (x < 0.2 ? 0.08 : 0)) * w; C.push(c * 1.05, c * 0.78, c * 0.5);
    }
    for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = i * (M + 1) + j, b = a + M + 1; ix.push(a, a + 1, b, b, a + 1, b + 1); }
    const q2 = new THREE.BufferGeometry(), m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: THREE.DoubleSide }); q2.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q2.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); q2.setIndex(ix); q2.computeVertexNormals(); tira.push(q2, m); const o = new THREE.Mesh(q2, m); o.name = 'camino-recto'; o.receiveShadow = true; G.add(o);
  }
  if (esc.barro) {
    const q = esc.barro, P = [], C = [], ix = [], M = 8, paso = 0.22, N = Math.round((q.u1 - q.u0) / paso), dU = u => q.der + (g.pavDer(q.u0, 1) + 0.6 - q.der) * (1 - sua((u - q.u0) / 11));
    for (const s of [-1, 1]) { const b0 = P.length / 3; for (let i = 0; i <= N; i++) for (let j = 0; j <= M; j++) { const u = q.u0 + i * paso, x = j / M * 2 - 1, f = 1 - sua((u - q.u0) / (q.u1 - q.u0)); P.push(...en(u, dU(u) + s * 0.82 + x * 0.36, 0.022 + 0.018 * f * azar(i * 7 + j * 3 + s))); const c = 0.085 + 0.05 * azar(i + j * 17 + s * 5), taco = Math.sin(i * 0.95 + Math.abs(x) * 2.2) > -0.2 ? 1 : 0.55; C.push(c, c * 0.72, c * 0.46, lim((1 - Math.abs(x) ** 4) * (0.25 + 0.95 * f) * taco * (0.55 + 0.6 * azar(i * 3 + j + s * 9)), 0, 1)); }
      for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = b0 + i * (M + 1) + j, b = a + M + 1; ix.push(a, a + 1, b, b, a + 1, b + 1); } }
    const q2 = new THREE.BufferGeometry(), m = new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, depthWrite: false, roughness: 0.55, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 }); q2.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q2.setAttribute('color', new THREE.Float32BufferAttribute(C, 4)); q2.setIndex(ix); q2.computeVertexNormals(); tira.push(q2, m); const o = new THREE.Mesh(q2, m); o.name = 'barro'; o.renderOrder = 3; o.receiveShadow = true; o.raycast = () => {}; G.add(o);
    const nT = 170, gt = new THREE.IcosahedronGeometry(1, 0), mt = new THREE.MeshStandardMaterial({ color: 0x4a3422, roughness: 0.9, flatShading: true }), I = new THREE.InstancedMesh(gt, mt, nT), M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(); tira.push(gt, mt); I.name = 'terrones';
    for (let i = 0; i < nT; i++) { const u = q.u0 + (q.u1 - q.u0) * azar(i) ** 2.1, r = 0.02 + 0.055 * azar(i + 300) ** 3, d = dU(u) + (azar(i + 100) < 0.5 ? -1 : 1) * 0.82 + (azar(i + 200) - 0.5) * 1.1; I.setMatrixAt(i, M4.compose(new THREE.Vector3(...en(u, d, r * 0.35)), Q.setFromEuler(E.set(azar(i + 1) * 6, azar(i + 2) * 6, 0)), new THREE.Vector3(r * 1.3, r * 0.7, r))); } I.castShadow = true; G.add(I); tira.push(I);
  }
  const L = ladoDe(esc, v), dz = L && sim.actores.some(a => a.d.id === L.de) ? desliza(sim, L) : null; let cl = null, cvL = null, ultL = '', nL = 0;
  if (dz && typeof document !== 'undefined') {
    document.getElementById('cargaLado')?.remove(); cl = document.createElement('div'); cl.id = 'cargaLado'; cl.setAttribute('role', 'img'); cl.setAttribute('aria-label', 'La furgoneta por dentro, vista de lado: la caja de herramientas y el hueco que tiene delante');
    cl.style.cssText = 'position:fixed;z-index:3;pointer-events:none;background:rgba(18,22,31,.86);border:1px solid #39445a;border-radius:10px;overflow:hidden;box-shadow:0 4px 14px rgba(0,0,0,.35)'; cvL = document.createElement('canvas'); cvL.style.cssText = 'display:block;width:100%;height:100%'; cl.append(cvL); document.body.append(cl);
  }
  const dibujaCarga = (k, t) => {
    if (nL++ % 20 === 0) { const r = document.getElementById('arriba')?.getBoundingClientRect(), W = Math.min(330, innerWidth - 16), H = 150; Object.assign(cl.style, { left: Math.max(8, r ? r.left : 8) + 'px', top: (r && r.height ? r.bottom : 8) + 8 + 'px', width: W + 'px', height: H + 'px' }); const e = Math.min(2, devicePixelRatio || 1); if (cvL.width !== Math.round(W * e)) { cvL.width = Math.round(W * e); cvL.height = Math.round(H * e); ultL = ''; } }
    const atada = L.atada && t >= (L.desde ?? 0) + 2.4, da = dz.golpe != null && t >= dz.golpe && t < dz.golpe + 1.6, clave = [dz.X[k].toFixed(3), atada, da, cvL.width].join(); if (clave === ultL) return; ultL = clave;
    const W = cvL.width, H = cvL.height, e = W / parseFloat(cl.style.width), x = cvL.getContext('2d'), m = W / 5.9, X = p => W / 2 - 0.05 * m + p * m, Y = h => H - 16 * e - h * m, caja = (a, b, w, h, col, r = 0.03) => { x.fillStyle = col; x.beginPath(); x.roundRect(X(a), Y(b + h), w * m, h * m, r * m); x.fill(); };
    x.clearRect(0, 0, W, H); x.font = `600 ${12 * e}px system-ui`; x.fillStyle = '#dfe6f2'; x.textBaseline = 'top'; x.textAlign = 'left'; x.fillText('Por dentro', 9 * e, 7 * e);
    x.fillStyle = '#e9e9ee'; x.beginPath(); [[-2.6, 0.35], [-2.6, 1.95], [-2.45, 2.05], [1.1, 2.05], [1.75, 1.25], [2.45, 1.05], [2.6, 0.75], [2.6, 0.35]].forEach(([a, b], i) => x[i ? 'lineTo' : 'moveTo'](X(a), Y(b))); x.closePath(); x.fill();
    caja(-2.48, 0.55, 3.0, 1.4, '#2a3140'); x.fillStyle = '#a9c4dc'; x.beginPath(); [[0.72, 1.25], [0.72, 1.9], [1.06, 1.9], [1.58, 1.25]].forEach(([a, b], i) => x[i ? 'lineTo' : 'moveTo'](X(a), Y(b))); x.closePath(); x.fill();
    caja(0.8, 0.95, 0.3, 0.34, '#46506a', 0.1); x.fillStyle = '#46506a'; x.beginPath(); x.arc(X(1.0), Y(1.5), 0.13 * m, 0, 7); x.fill(); caja(-2.48, 0.5, 3.0, 0.05, '#8a6b45'); caja(0.5, 0.52, 0.06, 1.46, da ? '#ff5a4a' : '#9aa3b5', 0);
    for (const a of [-1.7, 1.75]) { x.fillStyle = '#14171d'; x.beginPath(); x.arc(X(a), Y(0.33), 0.33 * m, 0, 7); x.fill(); x.fillStyle = '#8a8f98'; x.beginPath(); x.arc(X(a), Y(0.33), 0.17 * m, 0, 7); x.fill(); }
    for (const [a, b, w, h] of [[-2.44, 0.55, 0.55, 0.42], [-2.44, 0.97, 0.45, 0.34], [-1.86, 0.55, 0.42, 0.5]]) { caja(a, b, w, h, '#c39a66'); caja(a, b + h / 2 - 0.02, w, 0.04, '#e2cba6', 0); }
    const l = 0.62, c0 = 0.5 - L.hueco - l + dz.X[k]; if (dz.X[k] < 0.02) { x.strokeStyle = '#ffd36b'; x.setLineDash([4 * e, 3 * e]); x.lineWidth = 1.4 * e; x.strokeRect(X(c0 + l + 0.03), Y(1.02), (L.hueco - 0.06) * m, 0.44 * m); x.setLineDash([]); x.font = `600 ${11 * e}px system-ui`; x.fillStyle = '#ffd36b'; x.textAlign = 'center'; x.fillText('hueco', X(c0 + l + L.hueco / 2), Y(1.24)); }
    caja(c0, 0.56, l, 0.36, '#d9482f', 0.04); caja(c0 + 0.2, 0.92, 0.22, 0.07, '#2b2e33', 0.02); caja(c0 + 0.08, 0.72, l - 0.16, 0.05, '#7c2114', 0);
    if (atada) { x.strokeStyle = '#ff9d2e'; x.lineWidth = 3 * e; x.beginPath(); x.moveTo(X(c0 - 0.16), Y(0.56)); x.lineTo(X(c0 + 0.03), Y(0.95)); x.lineTo(X(c0 + l - 0.03), Y(0.95)); x.lineTo(X(c0 + l + 0.16), Y(0.56)); x.stroke(); }
    x.font = `600 ${11 * e}px system-ui`; x.textAlign = 'left'; x.fillStyle = '#dfe6f2'; x.fillText(atada ? 'caja con la cinta puesta' : da ? 'golpe contra la mampara' : dz.X[k] > 0.02 ? 'la caja se va hacia delante' : 'caja de herramientas, suelta', 84 * e, 7.5 * e);
  };
  let banda = null, cv = null, caja = null, ult = '', n = 0; const q = esc.perfil, de = q && g.vaguada && sim.actores.find(a => a.d.id === q.de), PASO = 5;
  if (de) {
    const w = g.n[0] * g.w; banda = cinta(q.u0, q.u1, PASO, [[() => -w + 0.15, 0.05], [() => w - 0.15, 0.05]], () => [1, 0.2, 0.14], new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.42, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -8 }));
    banda.name = 'no-se-ve'; banda.visible = false; banda.renderOrder = 6; banda.raycast = () => {};
    if (typeof document !== 'undefined') {
      document.getElementById('perfilLado')?.remove(); caja = document.createElement('div'); caja.id = 'perfilLado'; caja.setAttribute('role', 'img'); caja.setAttribute('aria-label', 'La carretera vista de lado: en rojo, el trozo que no se ve desde tu coche');
      caja.style.cssText = 'position:fixed;z-index:3;pointer-events:none;background:rgba(18,22,31,.86);border:1px solid #39445a;border-radius:10px;overflow:hidden;box-shadow:0 4px 14px rgba(0,0,0,.35)'; cv = document.createElement('canvas'); cv.style.cssText = 'display:block;width:100%;height:100%'; caja.append(cv); document.body.append(caja);
    }
  }
  const dibuja = (k, z) => {
    if (n++ % 20 === 0) { const r = document.getElementById('arriba')?.getBoundingClientRect(), W = Math.min(440, innerWidth - 16), H = 126; Object.assign(caja.style, { left: Math.max(8, r ? r.left : 8) + 'px', top: (r && r.height ? r.bottom : 8) + 8 + 'px', width: W + 'px', height: H + 'px' }); const e = Math.min(2, devicePixelRatio || 1); if (cv.width !== Math.round(W * e)) { cv.width = Math.round(W * e); cv.height = Math.round(H * e); ult = ''; } }
    const clave = sim.actores.map(a => a.U[k].toFixed(1)).join(); if (clave === ult) return; ult = clave;
    const W = cv.width, H = cv.height, e = W / parseFloat(caja.style.width), x = cv.getContext('2d'), X = u => (u - q.u0) / (q.u1 - q.u0) * (W - 16 * e) + 8 * e, hondo = g.vaguada.hondo, Y = h => H - 14 * e - h / hondo * (H * 0.36);      // la altura va exagerada
    x.clearRect(0, 0, W, H); x.font = `600 ${12 * e}px system-ui`; x.fillStyle = '#dfe6f2'; x.textBaseline = 'top'; x.textAlign = 'left'; x.fillText('Visto de lado', 9 * e, 7 * e); x.font = `${11 * e}px system-ui`; x.fillStyle = '#9fabc0'; x.textAlign = 'right'; x.fillText('altura exagerada', W - 9 * e, 7.5 * e);
    const suelo = (a, b, col) => { x.fillStyle = col; x.beginPath(); x.moveTo(X(a), H); for (let u = a; u <= b + 0.01; u += PASO) x.lineTo(X(u), Y(g.alto(u))); x.lineTo(X(b), H); x.closePath(); x.fill(); };
    suelo(q.u0, q.u1, '#4c5563'); if (z) suelo(Math.max(q.u0, z[0]), Math.min(q.u1, z[1]), '#e5342b');
    const uA = de.U[k], puestos = [];
    if (z && uA > q.u0) { x.strokeStyle = '#ffd36b'; x.lineWidth = 1.6 * e; x.setLineDash([5 * e, 4 * e]); x.beginPath(); x.moveTo(X(uA), Y(g.alto(uA) + 1.3)); x.lineTo(X(z[1]), Y(g.alto(z[1]) + 1.3)); x.stroke(); x.setLineDash([]); }
    for (const a of sim.actores) { const u = a.U[k]; if (u < q.u0 + 4 || u > q.u1 - 4) continue; const px = X(u), py = Y(g.alto(u)), l = (a.T.alto ? 9 : 7.5) * e, h = (a.T.alto ? 9 : 4.5) * e, no = z && a !== de && !g.seVen(uA, u);
      x.fillStyle = hex(a.d.color); x.beginPath(); x.roundRect(px - l, py - h - 1.5 * e, l * 2, h, 1.5 * e); x.fill(); if (!a.T.alto) { x.beginPath(); x.roundRect(px - l * 0.55, py - h - 5 * e, l * 1.1, 4.5 * e, 1.5 * e); x.fill(); } if (no) { x.strokeStyle = '#fff'; x.lineWidth = 1.2 * e; x.strokeRect(px - l - 2 * e, py - h - 6.5 * e, l * 2 + 4 * e, h + 7 * e); }
      x.font = `600 ${11 * e}px system-ui`; x.textAlign = 'center'; x.textBaseline = 'bottom'; const tx = a === de ? 'Tú' : no ? a.d.nombre + ': no lo ves' : a.d.nombre, m = x.measureText(tx).width / 2 + 3 * e, cx = lim(px, m + 4 * e, W - m - 4 * e); let cy = py - h - 7 * e;
      while (puestos.some(p => Math.abs(p[0] - cx) < p[2] + m && Math.abs(p[1] - cy) < 14 * e)) cy -= 14 * e;      // un rótulo encima de otro: sube un renglón
      puestos.push([cx, cy, m]); x.fillStyle = 'rgba(18,22,31,.8)'; x.fillRect(cx - m, cy - 13 * e, m * 2, 14 * e); x.fillStyle = '#fff'; x.fillText(tx, cx, cy); }
  };
  return {
    ponTiempo(t) {
      if (cl) dibujaCarga(lim(Math.round(t / DT), 0, sim.nT - 1), t);
      if (!de) return; const callado = t < (q.desde || 0); if (caja) caja.style.display = callado ? 'none' : ''; if (callado) { banda.visible = false; return; } const k = lim(Math.round(t / DT), 0, sim.nT - 1), u = de.U[k], z = u < g.vaguada.u ? tapado(g, u, q.u1, PASO) : null;
      const i0 = z ? Math.max(0, Math.round((z[0] - q.u0) / PASO)) : 0, i1 = z ? Math.round((Math.min(q.u1, z[1]) - q.u0) / PASO) : 0; banda.visible = i1 > i0; if (banda.visible) banda.geometry.setDrawRange(i0 * 6, (i1 - i0) * 6);
      if (caja) dibuja(k, z);
    },
    libera() { for (const x of tira) x.dispose(); G.removeFromParent(); if (caja) { caja.remove(); caja = null; } if (cl) { cl.remove(); cl = null; } },
  };
}

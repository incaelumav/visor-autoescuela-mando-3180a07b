// playa_peaje.js — la playa de peaje de las escenas «Peajes» (x_peajes): isletas, cabinas, máquinas de pago, barreras, marquesina y paneles sobre cada carril.
// Lo llama piezas_x_vias.js. No importa three: se le pasa. Medidas orientativas, elegidas para que se lea bien; no salen de ninguna norma.
//   esc.peaje: { u: estación de la barrera, carriles: ['tele', 'tele', 'tarjeta', 'todo', '!efectivo'], contra: igual, para el otro sentido }      de izquierda a derecha; «!» = cerrado (aspa roja)
//     barrera:  { 3: [[abre, cierra], …] }     segundos o sucesos ('A:paga'); si no se da, sale de por dónde pasa cada uno (barreras())
//     pantalla: { 2: [[desde, 'TEXTO', color], …] }     lo que dice la máquina de ese carril
//     apoya:    { 0: 0.42 }     esa barrera, al bajar, se queda a ese ángulo (ha dado en un capó)
//   esc.brazos: [{ de: 'A', desde: 'A:para', mas: 0, dura: 3, tarjeta: true }]     el brazo de quien conduce, por la ventanilla, hacia la máquina
//   esc.portico: { u, contra: true }     peaje sin cabinas: el arco con cámaras y antenas
// Carriles en metros a la derecha del eje: DER(i). Los usan las escenas y las pruebas.
import { DT } from './sim.js?v=a8226eda75';
import { taller } from './piezas_util.js?v=a8226eda75';
import { prepara, dibuja } from './senales.js?v=a8226eda75';
export const segundo = (x, cuando) => { if (typeof x === 'number') return x; const [e, m] = x.split('+'); return cuando(e) + (+m || 0); };      // 3.5 | 'A:para' | 'A:para+2.2'
const lim = (x, a, b) => Math.max(a, Math.min(b, x)), suave = x => { x = lim(x, 0, 1); return x * x * (3 - 2 * x); };
export const PASO = 5, DER = i => 4.6 + i * PASO, ISLETA = i => 2.1 + i * PASO;      // isleta i: a la izquierda del carril i
const ROT = { tele: ['TELEPEAJE'], tarjeta: ['TARJETAS'], efectivo: ['EFECTIVO'], todo: ['EFECTIVO', 'Y TARJETA'] };
export const via = (n = 5) => ({ clase: 'autovia', vmax: 120, vista: 235, senalVmax: false, ensancha: [{ s: 0, u0: -70, u1: 72, cuna: 95, ancho: (n - 5) * PASO + 17.4 }], sinLineas: [[-168, 168]], marcas: marcas(n) });
// lo pintado: bordes que se abren, guías hasta cada isleta, picos rayados y el damero M-8.3 de aviso, en los dos sentidos
export function marcas(n = 5) {
  const M = [], ss = x => suave(x), borde = u => 9.5 + ((n - 5) * PASO + 17.4) * ss((u + 165) / 95) * (1 - ss((u - 72) / 95)) * 0.985, poli = pts => M.push({ k: 'poli', pts, col: 'b' });
  for (const s of [1, -1]) {
    const q = (u, d) => [s * u, -s * d], raya = (u0, d0, u1, d1, an = 0.16) => poli([q(u0, d0 - an / 2), q(u1, d1 - an / 2), q(u1, d1 + an / 2), q(u0, d0 + an / 2)]);
    for (let u = -168; u < 168; u += 4) { raya(u, borde(u), u + 4, borde(u + 4), 0.2); raya(u, 2.5, u + 4, 2.5, 0.2); }
    for (let u = -168; u < -96; u += 17) raya(u, 6, u + 5, 6, 0.15);      // la línea de carriles sigue hasta que se abre
    for (let u = 100; u < 168; u += 17) raya(u, 6, u + 5, 6, 0.15);
    for (let i = 1; i < n; i++) { const d = ISLETA(i); for (let u = -62; u < -30; u += 7) raya(u, d, u + 3.5, d, 0.15); for (const e of [-1, 1]) raya(-29, d, -13, d + e * 0.9, 0.15); for (let u = -26; u < -14; u += 2.6) { const a = (u + 29) / 16 * 0.9; poli([q(u, d - a), q(u + 0.9, d - a), q(u + 1.5, d + a), q(u + 0.6, d + a)]); } for (const e of [-1, 1]) raya(15, d + e * 0.9, 27, d, 0.15); }
    for (let f = 0; f < 6; f++) for (let c = f % 2; c < 14; c += 2) poli([q(-205 + f * 0.5, 2.5 + c * 0.5), q(-204.5 + f * 0.5, 2.5 + c * 0.5), q(-204.5 + f * 0.5, 3 + c * 0.5), q(-205 + f * 0.5, 3 + c * 0.5)]);      // damero de 50 cm (M-8.3)
  }
  return M;
}
// cuándo sube y baja la barrera de cada carril del sentido +: el que para, arranca con ella arriba; el del telepeaje, si va despacio, se la encuentra subiendo
export function barreras(sim, q, cuando) {
  const B = {}, uB = q.u ?? 0, seg = x => segundo(x, cuando);
  (q.carriles || []).forEach((_, i) => {
    if (q.barrera && q.barrera[i]) { B[i] = q.barrera[i].map(([a, b]) => [seg(a), b == null ? 1e9 : seg(b)]); return; }
    const L = [];
    for (const a of sim.actores) {
      if (a.dir < 0 || !a.U) continue; let pasa = -1, sale = -1, quieto = -1, cerca = -1;
      for (let k = 0; k < sim.nT; k++) {
        const f = a.U[k] + a.Lf - uB, d = a.D[k]; if (Math.abs(d - DER(i)) > 1.9 || f < -18) continue; if (cerca < 0) cerca = k;
        if (f < 0.2 && f > -9 && Math.abs(a.V[k]) < 0.05) quieto = k; if (pasa < 0 && f >= -0.2 && k && a.U[k] > a.U[k - 1] + 1e-5) pasa = k; if (a.U[k] - a.Lr > uB + 0.6) { sale = k; break; }
      }
      if (pasa >= 0) L.push([Math.max(0, quieto >= 0 ? quieto * DT - 1.3 : Math.min(cerca * DT + 0.25, pasa * DT - 0.9)), sale >= 0 ? sale * DT + 0.5 : 1e9]);
    }
    L.sort((x, y) => x[0] - y[0]); B[i] = L.reduce((R, x) => { const u = R.at(-1); if (u && x[0] < u[1] + 1.4) u[1] = Math.max(u[1], x[1]); else R.push(x); return R; }, []);
  });
  return B;
}
export const alza = (L, t, dur = 0.9) => { let k = 0; for (const [a, b] of L || []) if (t > a) k = Math.max(k, t < b ? suave((t - a) / dur) : 1 - suave((t - b) / dur)); return k; };      // 0 abajo · 1 arriba

export function montaPeaje(sim, q, THREE, raiz, cuando) {
  const g = sim.g, G = new THREE.Group(); G.name = 'playa-peaje'; raiz.add(G); const T = taller(THREE, G), L = [], uB = q.u ?? 0, n = q.carriles.length, geo = x => { T.geos.push(x); return x; };
  const en = (u, der, y = 0) => { const p = g.xy(uB + u, -der); return [p[0], y, -p[1]]; }, rum = g.eje(uB)[2];
  T.mat('hormigon', () => T.std(0xa9a69e, { roughness: 0.92 })); T.mat('blanco', () => T.std(0xe9ebec, { roughness: 0.5 })); T.mat('gris', () => T.std(0x5a6066, { roughness: 0.55, metalness: 0.3 })); T.mat('techo', () => T.std(0xd4d8da, { roughness: 0.6 })); T.mat('azul', () => T.std(0x12407c, { roughness: 0.5 }));
  T.mat('luna', () => T.std(0x26343d, { roughness: 0.12, metalness: 0.3 })); T.mat('luz', () => T.std(0xffffff, { emissive: 0xfff6e2, emissiveIntensity: 1.1 }));
  T.mat('cebra', () => T.std(0xffffff, { roughness: 0.6, map: T.lienzo(64, 256, (c, w, h) => { c.fillStyle = '#f2c400'; c.fillRect(0, 0, w, h); c.fillStyle = '#131313'; for (let y = -64; y < h + 64; y += 64) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y + 40); c.lineTo(w, y + 72); c.lineTo(0, y + 32); c.fill(); } }) }));
  T.mat('brazo', () => T.std(0xffffff, { roughness: 0.45, emissive: 0xffffff, emissiveIntensity: 0.06, map: T.lienzo(512, 32, (c, w, h) => { c.fillStyle = '#f6f6f2'; c.fillRect(0, 0, w, h); c.fillStyle = '#d3121a'; for (let x = 0; x < w; x += 128) c.fillRect(x, 0, 64, h); }) }));
  const letrero = (an, al, W, H, pinta, cods, luz = 0.35) => { const t = T.lienzo(an, al, pinta); if (t && cods) prepara(cods).then(() => { pinta(t.image.getContext('2d'), an, al); t.needsUpdate = true; }).catch(() => {}); const k = 'let' + Object.keys(T.mats).length, m = T.mat(k, () => T.std(0xffffff, { map: t, roughness: 0.5, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: luz })), o = new THREE.Mesh(geo(new THREE.PlaneGeometry(W, H)), m); o.name = 'letrero'; return o; };
  const pant = {};
  const lado = (s, carriles) => {
    const P = (u, d, y) => en(s * u, s * d, y), giro = rum + (s < 0 ? Math.PI : 0), caja = (k, u, d, y, lu, ly, ld) => { const p = P(u, d, y); T.caja(k, p[0], p[1], p[2], lu, ly, ld, null, [0, giro, 0]); }, m = carriles.length;
    const mira = (o, u, d, y, vuelta = -Math.PI / 2) => { const p = P(u, d, y); o.position.set(...p); o.rotation.y = giro + vuelta; G.add(o); return o; };      // de cara a quien llega
    for (let i = 0; i <= m; i++) {
      const d = ISLETA(i); caja('hormigon', 0.5, d, 0.1, 25, 0.2, 1.8); caja('cebra', -12.6, d, 0.55, 0.9, 1.1, 1.3); caja('hormigon', -11.4, d, 0.45, 1.5, 0.7, 1.4);
      for (const u of [-8, 7]) { const a = P(u, d, 0.2), b = P(u, d, 5.7); T.tubo('blanco', a, b, 0.16, null, 16); }
      if (i === m) continue; const tipo = carriles[i].replace('!', ''), cerrado = carriles[i][0] === '!', dc = DER(i), an = d + 0.86;
      if (tipo === 'efectivo' || tipo === 'todo') { caja('blanco', -5.1, d, 0.72, 2.5, 1.05, 1.3); caja('luna', -5.1, d, 1.72, 2.4, 0.95, 1.22); caja('blanco', -5.1, d, 2.32, 2.8, 0.25, 1.6); for (const [x, z] of [[-1.2, -0.6], [1.2, -0.6], [-1.2, 0.6], [1.2, 0.6]]) caja('gris', -5.1 + x, d + z, 1.72, 0.07, 0.95, 0.07); }
      // la máquina: a la izquierda de quien paga, a la altura de la ventanilla
      if (tipo !== 'tele') { caja('gris', -3.2, an - 0.22, 0.85, 0.5, 1.3, 0.36); caja('azul', -3.2, an - 0.2, 1.52, 0.56, 0.1, 0.42); caja('luna', -3.2, an - 0.03, 0.95, 0.3, 0.1, 0.02); }
      else { caja('gris', -6, an - 0.25, 1.4, 0.12, 2.6, 0.12); caja('blanco', -6, an - 0.1, 2.72, 0.3, 0.42, 0.42); }      // la antena que lee el aparato
      caja('gris', 0.2, an - 0.24, 0.6, 0.36, 0.85, 0.34);      // el mueble de la barrera
      const br = new THREE.Group(), B0 = P(0.2, an - 0.05, 0.92); br.position.set(...B0); br.rotation.y = giro - Math.PI / 2; G.add(br);
      const arm = new THREE.Group(); br.add(arm); const la = 3.05, bo = new THREE.Mesh(geo(new THREE.BoxGeometry(la, 0.1, 0.05).translate(la / 2, 0, 0)), T.mats.brazo); bo.castShadow = true; bo.name = 'barrera'; arm.add(bo);
      // semáforo de la isleta: rojo con la barrera abajo
      const sem = [0xff2a1a, 0x1dff6a].map((c, j) => { const mm = new THREE.MeshBasicMaterial({ color: 0x222222, toneMapped: false }); T.mats['sem' + s + i + j] = mm; const o = new THREE.Mesh(geo(new THREE.CircleGeometry(0.1, 24)), mm); mira(o, 1.14, an - 0.24, 2.2 - j * 0.27); return [mm, c]; });
      caja('gris', 1.25, an - 0.24, 1.2, 0.09, 2.1, 0.09); caja('gris', 1.24, an - 0.24, 2.07, 0.16, 0.62, 0.3);
      if (s > 0) L.push(t => { const k = alza(barr[i], t), y = q.apoya && q.apoya[i] != null && t > (barr[i][0] || [0])[0] + 1 ? Math.max(k, q.apoya[i]) : k; arm.rotation.z = y * 1.48; const v = k > 0.55; sem[0][0].color.setHex(v ? 0x2a0a08 : sem[0][1]); sem[1][0].color.setHex(v ? sem[1][1] : 0x08210f); }); else { arm.rotation.z = 0; sem[0][0].color.setHex(sem[0][1]); }
      // encima del carril: flecha verde o aspa roja, y cómo se paga
      const R = ROT[tipo], pin = (c, w, h) => {
        c.fillStyle = '#0c2f66'; c.fillRect(0, 0, w, h); c.strokeStyle = '#fff'; c.lineWidth = 8; c.strokeRect(10, 10, w - 20, h - 20); c.fillStyle = '#050607'; c.fillRect(26, 26, h - 52, h - 52); c.lineWidth = 26; c.lineCap = 'round'; c.lineJoin = 'round'; const x0 = 26, l = h - 52, X = f => x0 + l * f, Y = f => 26 + l * f;
        c.strokeStyle = cerrado ? '#ff2a1a' : '#1dff6a'; c.beginPath(); if (cerrado) { c.moveTo(X(0.22), Y(0.22)); c.lineTo(X(0.78), Y(0.78)); c.moveTo(X(0.78), Y(0.22)); c.lineTo(X(0.22), Y(0.78)); } else { c.moveTo(X(0.5), Y(0.15)); c.lineTo(X(0.5), Y(0.82)); c.moveTo(X(0.24), Y(0.56)); c.lineTo(X(0.5), Y(0.83)); c.lineTo(X(0.76), Y(0.56)); } c.stroke();
        c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; const cx = (x0 + l + w) / 2 + 6, an2 = w - x0 - l - 50;
        if (tipo === 'tele') { dibuja(c, 'S-32', cx - 74, 28, 148, 148); c.font = '700 60px Arial'; c.fillText(R[0], cx, 214, an2); }
        else { const e = 1; if (tipo !== 'efectivo') { c.fillRect(cx - 66 + (tipo === 'todo' ? 50 : 0), 48, 132, 84); c.fillStyle = '#0c2f66'; c.fillRect(cx - 66 + (tipo === 'todo' ? 50 : 0), 66, 132, 18); c.fillStyle = '#fff'; } if (tipo !== 'tarjeta') { c.beginPath(); c.arc(cx - (tipo === 'todo' ? 78 : 0), 90, 44, 0, 7); c.fill(); c.fillStyle = '#0c2f66'; c.font = '700 64px Arial'; c.fillText('€', cx - (tipo === 'todo' ? 78 : 0), 94); c.fillStyle = '#fff'; } c.font = `700 ${R.length > 1 ? 46 : 60}px Arial`; R.forEach((x, j) => c.fillText(x, cx, (R.length > 1 ? 170 : 200) + j * 50, an2)); }
      };
      mira(letrero(640, 256, 3.7, 1.48, pin, tipo === 'tele' ? ['S-32'] : null, 0.55), -8.75, dc, 6.55);
      if (s > 0 && tipo !== 'tele') { const pt = (tx, col) => (c, w, h) => { c.fillStyle = col; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; const W = tx.split('|'); W.forEach((x, j) => { c.font = '700 46px Arial'; c.fillText(x, w / 2, h / 2 + (j - (W.length - 1) / 2) * 54, w * 0.92); }); };
        const M = [[0, 'BUEN|VIAJE', '#12407c'], ...((q.pantalla && q.pantalla[i]) || [])].map(([t0, tx, col]) => [segundo(t0, cuando), mira(letrero(256, 192, 0.4, 0.3, pt(tx, col || '#12407c'), null, 0.9), -3.2, an - 0.02, 1.27, 0)]).sort((a, b) => a[0] - b[0]); pant[i] = M;         L.push(t => { let j = 0; M.forEach((x, k) => { if (t >= x[0]) j = k; }); M.forEach((x, k) => { x[1].visible = k === j; }); }); }
    }
  };
  const barr = barreras(sim, q, cuando), contra = q.contra || q.carriles; lado(1, q.carriles); lado(-1, contra);
  { // la marquesina, de lado a lado
    const a = -(ISLETA(contra.length) + 1.4), b = ISLETA(n) + 1.4, c = en(0.2, (a + b) / 2, 6.05); T.caja('techo', c[0], c[1], c[2], 16, 0.5, b - a, null, [0, rum, 0]); const c2 = en(0.2, (a + b) / 2, 6.45); T.caja('azul', c2[0], c2[1], c2[2], 16.6, 0.42, b - a + 0.6, null, [0, rum, 0]);
    for (const [k, i] of [...q.carriles.map((_, i) => [1, i]), ...contra.map((_, i) => [-1, i])]) for (const u of [-4, 4.5]) { const p = en(u, k * DER(i), 5.79); T.caja('luz', p[0], p[1], p[2], 1.8, 0.03, 0.4, null, [0, rum, 0]); }
  }
  T.cierra(G, 'peaje-');
  return { ponTiempo(t) { for (const f of L) f(t); }, libera() { T.libera(); } };
}
export function montaBrazos(sim, lista, THREE, raiz, cuando) {
  const G = new THREE.Group(); G.name = 'brazos'; raiz.add(G); const L = [];
  for (const r of lista) {      // la manga y la mano, con la tarjeta o el dedo hacia el botón
    const C = new THREE.Group(), K = taller(THREE, C); C.name = 'brazo-paga'; G.add(C); K.mat('manga', () => K.std(0x4a5f7a, { roughness: 0.9 })); K.mat('piel', () => K.std(0xc68f6d, { roughness: 0.7 })); K.mat('tarjeta', () => K.std(0xd8b24a, { roughness: 0.35, metalness: 0.2 }));
    const h = new THREE.Group(); C.add(h); K.tubo('manga', [0, 0, 0.5], [0, 0, 0.12], 0.055, null, 14, 0.045); K.tubo('piel', [0, 0, 0.14], [0, 0, -0.02], 0.033, null, 12); K.mete('piel', new THREE.SphereGeometry(1, 16, 12), new THREE.Matrix4().makeScale(0.045, 0.03, 0.07).setPosition(0, 0, -0.07)); K.mete('piel', new THREE.CapsuleGeometry(0.011, 0.06, 4, 8), new THREE.Matrix4().makeRotationX(Math.PI / 2).setPosition(0.02, 0.005, -0.15)); if (r.tarjeta !== false) K.caja('tarjeta', -0.012, 0.01, -0.16, 0.055, 0.004, 0.086); K.cierra(h, 'brazo-');
    const t0 = segundo(r.desde, cuando) + (r.mas || 0), t1 = t0 + (r.dura ?? 3), a = sim.actores.find(x => x.d.id === r.de), z = -(a ? a.T.W / 2 : 0.9);
    L.push((t, { veh }) => { const o = veh[r.de], k = suave((t - t0) / 0.7) * (1 - suave((t - t1 + 0.6) / 0.6)); C.visible = k > 0.01 && !!o; if (!C.visible) return; C.position.copy(o.v.grupo.position); C.quaternion.copy(o.v.grupo.quaternion); const alto = a && a.T.alto; h.position.set(r.x ?? 0.02, (alto ? 1.5 : 1.03) + 0.02 * Math.sin(t * 5) * k, z + 0.33 - 0.58 * k); });
    L.push({ libera: () => K.libera() });
  }
  return { ponTiempo() {}, sobre(t, q2) { for (const f of L) if (typeof f === 'function') f(t, q2); }, libera() { for (const x of L) if (x.libera) x.libera(); G.removeFromParent(); } };
}
// Peaje sin cabinas: un arco sobre los carriles, con cámaras, antenas y focos; destella al pasar cada uno
export function montaPortico(sim, q, THREE, raiz) {
  const g = sim.g, G = new THREE.Group(); G.name = 'portico-peaje'; raiz.add(G); const T = taller(THREE, G), rum = g.eje(q.u)[2], a = g.lat0 - g.arcenIzq + 0.35, b = g.pavDer(q.u, 1) + 1.2, L = [];
  const en = (u, der, y = 0) => { const p = g.xy(q.u + u, -der); return [p[0], y, -p[1]]; }, caja = (k, u, d, y, lu, ly, ld) => { const p = en(u, d, y); T.caja(k, p[0], p[1], p[2], lu, ly, ld, null, [0, rum, 0]); };
  T.mat('galv', () => T.std(0x9aa0a4, { roughness: 0.42, metalness: 0.75 })); T.mat('blanco', () => T.std(0xe9ebec, { roughness: 0.5 })); T.mat('luna', () => T.std(0x15191d, { roughness: 0.15 }));
  for (const u of [0, 5]) { for (const d of [a, b]) T.tubo('galv', en(u, d, -0.3), en(u, d, 6.9), 0.16, null, 16); for (const y of [6.2, 6.9]) T.tubo('galv', en(u, a, y), en(u, b, y), 0.09, null, 12); for (let d = a, i = 0; d < b - 0.4; d += 1.1, i++) T.tubo('galv', en(u, d, i % 2 ? 6.2 : 6.9), en(u, Math.min(b, d + 1.1), i % 2 ? 6.9 : 6.2), 0.035, null, 8); }
  for (let i = 0; i < g.N; i++) { const d = g.lat0 + (i + 0.5) * g.w; caja('blanco', 0, d, 5.86, 0.5, 0.14, 0.7); for (const [u, e] of [[0, -1], [5, 1]]) for (const x of [-0.8, 0.8]) { caja('blanco', u + e * 0.25, d + x, 5.95, 0.42, 0.2, 0.2); caja('luna', u + e * 0.47, d + x, 5.93, 0.02, 0.14, 0.14); } }
  T.cierra(G, 'portico-');
  const mf = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }); T.mats.flash = mf; const gf = new THREE.CircleGeometry(0.5, 20); T.geos.push(gf);
  for (const x of sim.actores) if (x.dir > 0 && x.U) { const k = x.U.findIndex(u => u + x.Lf > q.u - 3); if (k <= 0) continue; const m = mf.clone(); T.mats['fl' + x.d.id] = m; const o = new THREE.Mesh(gf, m); o.position.set(...en(-0.5, x.D[k], 5.95)); o.rotation.y = rum - Math.PI / 2; o.raycast = () => {}; G.add(o); L.push(t => { const d = t - k * DT; m.opacity = d > 0 && d < 0.35 ? 0.9 * (1 - d / 0.35) : 0; o.visible = m.opacity > 0; }); }
  return { ponTiempo(t) { for (const f of L) f(t); }, libera() { T.libera(); } };
}

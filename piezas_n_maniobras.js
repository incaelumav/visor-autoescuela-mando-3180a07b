// piezas_n_maniobras.js — lo que se ve en «Maniobras y coches automáticos» y no estaba en las demás piezas. Lo llama piezas_nuevas.js. No importa three: se le pasa.
//   barre: ['A', …] (escena o versión, en un cruce)      en el suelo, lo que va barriendo el morro de ese vehículo mientras da marcha atrás: en naranja lo ya barrido y,
//                                                        más claro, lo que le queda. Todo sale del segundo t: vale hacia atrás y a saltos.
//   tarjeta:   { de: 'A', alto, pasos: [[desde, título, texto, 'gris' | 'verde' | 'ambar' | 'rojo'], …] }   lo que pone el cuadro (marcha, sensor, ayuda en rampa…), junto al
//                                                        coche; desde: segundo o suceso. Con la cámara lejos se agranda para que se lea.
//   cotas:     [{ u, der0, der1 | brazo, pts: [[a, b], [a, b]], texto, desde, hasta }]     una medida pintada en el suelo, con sus dos topes
//   fondoCalle: { brazo, a, medio }  (cruce)             tapia que cierra una calle            cadena: { u, der0, der1, alto } (tramo)   cadena entre dos postes
//   bicisTecho: 'A'                                      dos bicis de pie en el techo          camaraZona: { u } (tramo)   poste con cámara
import { estado, DT } from './sim.js?v=78182037bd';
import { taller } from './piezas_util.js?v=78182037bd';
const de = (esc, v, k) => (v && v[k]) || (esc && esc[k]);
const MAS = ['tarjeta', 'cotas', 'fondoCalle', 'cadena', 'bicisTecho', 'camaraZona'];
const hayBarre = (sim, esc, v) => !!(de(esc, v, 'barre') && sim.g.tipo === 'cruce'), hayMas = (esc, v) => MAS.some(k => de(esc, v, k));
export const hay = (sim, esc, v) => hayBarre(sim, esc, v) || hayMas(esc, v);
export function monta(sim, esc, v, THREE, grupo, VEH, cuando) {
  const L = []; if (hayBarre(sim, esc, v)) L.push(barrido(sim, esc, v, THREE, grupo)); if (hayMas(esc, v)) L.push(detalles(sim, esc, v, THREE, grupo, VEH, cuando));
  return { ponTiempo(t) { for (const x of L) x.ponTiempo(t); }, sobre(t, q) { for (const x of L) if (x.sobre) x.sobre(t, q); }, libera() { for (const x of L) x.libera(); } };
}

const COLOR = { gris: '#aeb6bf', verde: '#3ecf6d', ambar: '#ffc02e', rojo: '#ff5a4a' }, LETRA = '"Segoe UI", Arial, sans-serif';
function detalles(sim, esc, v, THREE, grupo, VEH, cuando) {
  const g = sim.g, tramo = g.tipo === 'tramo', G = new THREE.Group(); G.name = 'detalles-maniobras'; grupo.add(G);
  const T = taller(THREE, G), S = [], L = [], tira = [], seg = (q, no) => (q == null ? no : typeof q === 'number' ? q : cuando(q)), guarda = x => { tira.push(x); return x; };
  const P = (q, a, b) => [[a, b], [-b, a], [-a, -b], [b, -a]][q], en = (u, der, y = 0) => { const p = g.xy(u, -der); return [p[0], y, -p[1]]; };
  const lienzo = (W, H, f) => { if (typeof document === 'undefined') return null; const c = document.createElement('canvas'); c.width = W; c.height = H; f(c.getContext('2d'), W, H); const t = guarda(new THREE.CanvasTexture(c)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  const cartel = (tx, ancho, prop, orden) => { const m = guarda(new THREE.SpriteMaterial({ map: tx, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, fog: false })), s = new THREE.Sprite(m); s.renderOrder = orden; s.raycast = () => {}; s.userData.ancho = ancho; s.userData.prop = prop;
    s.onBeforeRender = (r, e, cam) => { if (s.userData.fijo) return; const d = cam.position.distanceTo(s.position), k = ancho * Math.max(1, d / 17); s.scale.set(k, k * prop, 1); s.updateMatrixWorld(); }; s.scale.set(ancho, ancho * prop, 1); G.add(s); return s; };

  // ---------- lo que pone el cuadro ----------
  const tj = de(esc, v, 'tarjeta');
  if (tj && typeof document !== 'undefined') {
    const F = tj.pasos.map(([d, a, b, c]) => ({ t: seg(d, 0), s: cartel(lienzo(640, b ? 190 : 124, (x, W, H) => {
      x.fillStyle = 'rgba(18,22,28,.9)'; x.beginPath(); x.roundRect(4, 4, W - 8, H - 8, 24); x.fill(); x.fillStyle = COLOR[c || 'gris']; x.beginPath(); x.roundRect(20, 22, 12, H - 44, 6); x.fill(); x.textBaseline = 'middle';
      let k = 54; do { x.font = `700 ${k--}px ${LETRA}`; } while (x.measureText(a).width > W - 74); x.fillText(a, 50, b ? 66 : H / 2); if (b) { k = 42; do { x.font = `600 ${k--}px ${LETRA}`; } while (x.measureText(b).width > W - 74); x.fillStyle = '#eef2f6'; x.fillText(b, 50, 136); } }), 3.3, (b ? 190 : 124) / 640, 30) }));
    F.forEach(f => { f.s.name = 'tarjeta-cuadro'; f.s.visible = false; f.s.center.set(tj.lado === 'der' ? -0.3 : 1.3, 0); });
    const q = tj.de || 'A';
    S.push((t, { veh, cabina }) => { const o = veh[q]; let y = -1; F.forEach((f, i) => { if (f.t <= t) y = i; }); F.forEach((f, i) => { const ve = !!o && i === y && (!cabina || cabina === q); f.s.visible = ve; if (!ve) return; const M = o.v.grupo; M.updateMatrixWorld(); f.s.userData.fijo = !!cabina;
      if (cabina) { const j = o.v.ojo; f.s.position.set(j.x + 0.95, j.y - 0.34, j.z + 0.36).applyMatrix4(M.matrixWorld); f.s.center.set(0.5, 0.5); f.s.scale.set(0.34, 0.34 * f.s.userData.prop, 1); } else { f.s.center.set(tj.lado === 'der' ? -0.3 : 1.3, 0); f.s.position.set(0, tj.alto || 0.9, 0).applyMatrix4(M.matrixWorld); } }); });
  }

  // ---------- medida en el suelo ----------
  for (const c of de(esc, v, 'cotas') || []) {
    const [A, B] = tramo ? [en(c.u, c.der0), en(c.u1 ?? c.u, c.der1)] : c.pts.map(p => { const z = P(c.brazo, ...p); return [z[0], 0, -z[1]]; }), t0 = seg(c.desde, -1), t1 = seg(c.hasta, 1e9), O = new THREE.Group(); O.name = 'cota'; G.add(O);
    const a = new THREE.Vector3(...A), b = new THREE.Vector3(...B), d = b.clone().sub(a), l = d.length(), m = guarda(new THREE.MeshBasicMaterial({ color: 0xff8a1e, toneMapped: false, depthWrite: false, transparent: true, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -8 }));
    const raya = (p, largo, ancho, rot) => { const e = new THREE.Mesh(guarda(new THREE.PlaneGeometry(largo, ancho)), m); e.rotation.set(-Math.PI / 2, 0, rot, 'YXZ'); e.position.copy(p); e.position.y = 0.045; e.renderOrder = 4; e.raycast = () => {}; O.add(e); }, r = Math.atan2(-d.z, d.x);
    raya(a.clone().addScaledVector(d, 0.5), l, 0.16, r); for (const p of [a, b]) raya(p, 1.1, 0.16, r + Math.PI / 2);
    const tx = lienzo(256, 104, (x, W, H) => { x.fillStyle = 'rgba(18,22,28,.9)'; x.beginPath(); x.roundRect(3, 3, W - 6, H - 6, 20); x.fill(); x.fillStyle = '#ffb469'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `700 62px ${LETRA}`; x.fillText(c.texto, W / 2, H / 2 + 3); }); let s = null;
    if (tx) { s = cartel(tx, 1.15, 104 / 256, 29); s.position.copy(a).addScaledVector(d, 0.5); s.position.y = 0.55; }
    L.push(t => { O.visible = t >= t0 && t < t1; if (s) s.visible = O.visible; });
  }

  // ---------- tapia al fondo de una calle ----------
  const fc = de(esc, v, 'fondoCalle');
  if (fc && !tramo) {
    const w = fc.medio ?? 7.4, h = 2.3, O = new THREE.Group(), Q = taller(THREE, O); O.name = 'tapia'; const p = P(fc.brazo, fc.a + 0.15, 0); O.position.set(p[0], 0, -p[1]); O.rotation.y = [0, 1, 2, 3][fc.brazo] * Math.PI / 2; G.add(O);
    Q.mat('muro', () => Q.std(0xb9a58c, { roughness: 0.95 })); Q.mat('zocalo', () => Q.std(0x8c7c6a, { roughness: 0.95 })); Q.mat('teja', () => Q.std(0x9c5238, { roughness: 0.9 })); Q.mat('puerta', () => Q.std(0x4d6048, { roughness: 0.7 }));
    Q.caja('muro', 0, h / 2, 0, 0.3, h, 2 * w); Q.caja('zocalo', -0.02, 0.25, 0, 0.32, 0.5, 2 * w); Q.caja('teja', 0, h + 0.06, 0, 0.52, 0.12, 2 * w + 0.1); for (const z of [-w, w]) Q.caja('zocalo', 0, h / 2 + 0.1, z, 0.5, h + 0.2, 0.5); Q.caja('puerta', -0.14, 1, w - 1.3, 0.08, 2, 0.95); Q.cierra(O); tira.push({ dispose: () => Q.libera() });
  }

  // ---------- cadena entre dos postes ----------
  const ca = de(esc, v, 'cadena');
  if (ca && tramo) {
    const O = new THREE.Group(), Q = taller(THREE, O), h = ca.alto; O.name = 'cadena'; G.add(O); Q.mat('poste', () => Q.std(0xb23a2c, { roughness: 0.6 })); Q.mat('franja', () => Q.std(0xe9e9e4, { roughness: 0.6 }));
    for (const s of [ca.der0, ca.der1]) { const p = en(ca.u, s); Q.tubo('poste', p, [p[0], h + 0.22, p[2]], 0.055); Q.tubo('franja', [p[0], h - 0.12, p[2]], [p[0], h + 0.04, p[2]], 0.057); }
    Q.mat('roja', () => Q.std(0xc22f22, { roughness: 0.55 }));      // la típica de plástico, blanca y roja
    const n = 74, pt = i => { const k = i / n, x = 2 * k - 1; return en(ca.u, ca.der0 + (ca.der1 - ca.der0) * k, h - 0.17 * (1 - x * x)); }; for (let i = 0; i < n; i++) { const a = pt(i), b = pt(i + 1), s = i % 2 ? 0.026 : 0, y = i % 2 ? 0 : 0.017, c = i % 12 < 6 ? 'franja' : 'roja'; for (const k of [-1, 1]) Q.tubo(c, [a[0] - k * s, a[1] + k * y, a[2]], [b[0] - k * s, b[1] + k * y, b[2]], 0.017, null, 6); }
    Q.cierra(O); tira.push({ dispose: () => Q.libera() });
  }

  // ---------- cámara a la entrada de una zona ----------
  const cz = de(esc, v, 'camaraZona');
  if (cz && tramo) {
    const O = new THREE.Group(), Q = taller(THREE, O), d = g.pavDer(cz.u, 1) + 1.1, p = en(cz.u, d), x = en(cz.u, d - 3.2); O.name = 'camara-zona'; G.add(O); Q.mat('acero', () => Q.std(0x8f959b, { roughness: 0.5, metalness: 0.5 })); Q.mat('caja', () => Q.std(0xf0f1f0, { roughness: 0.5 })); Q.mat('lente', () => Q.std(0x101418, { roughness: 0.15 }));
    Q.tubo('acero', p, [p[0], 5.3, p[2]], 0.09); Q.tubo('acero', [p[0], 5.2, p[2]], [x[0], 5.4, x[2]], 0.055); const a = en(cz.u - 0.9, d - 3), b = en(cz.u + 0.05, d - 3); Q.tubo('caja', [b[0], 5.2, b[2]], [a[0], 5.02, a[2]], 0.19); Q.tubo('lente', [a[0], 5.02, a[2]], [a[0] + (a[0] - b[0]) * 0.03, 5.013, a[2] + (a[2] - b[2]) * 0.03], 0.14); Q.cierra(O); tira.push({ dispose: () => Q.libera() });
  }

  // ---------- bicis de pie en el techo ----------
  const bt = de(esc, v, 'bicisTecho');
  if (bt) {
    const O = new THREE.Group(), Q = taller(THREE, O); O.name = 'bicis-techo'; O.matrixAutoUpdate = false; G.add(O); Q.mat('barra', () => Q.std(0x25272a, { roughness: 0.45, metalness: 0.6 })); const y = 1.52, bicis = [];
    for (const x of [-0.55, 0.45]) { Q.caja('barra', x, y, 0, 0.06, 0.05, 1.2); for (const s of [-1, 1]) Q.caja('barra', x, y - 0.06, s * 0.55, 0.08, 0.12, 0.05); } for (const s of [-1, 1]) Q.caja('barra', -0.05, y + 0.05, s * 0.32, 1.5, 0.03, 0.09);
    [-1, 1].forEach((s, i) => { const b = VEH.creaVehiculo('ciclista', [0x8a2f2a, 0x1f4f8f][i], { modelo: 'adulto1', bici: i ? 1 : 2 }); b.grupo.traverse(m => { if (m.name === 'persona') m.visible = false; m.raycast = () => {}; }); if (b.ponLuces) b.ponLuces({}); b.grupo.position.set(-0.05, y + 0.07, s * 0.32); b.grupo.rotation.y = i ? Math.PI : 0; O.add(b.grupo); bicis.push(b); });
    Q.cierra(O); tira.push({ dispose: () => { Q.libera(); for (const b of bicis) if (b.libera) b.libera(); } });
    S.push((t, { veh }) => { const o = veh[bt]; O.visible = !!o; if (!o) return; o.v.grupo.updateMatrixWorld(); O.matrix.copy(o.v.grupo.matrixWorld); O.matrixWorldNeedsUpdate = true; });
  }
  T.cierra(); for (const f of L) f(0);
  return { ponTiempo(t) { for (const f of L) f(t); }, sobre(t, q) { for (const f of S) f(t, q); }, libera() { T.libera(); for (const x of tira) x.dispose(); G.removeFromParent(); } };
}

function barrido(sim, esc, v, THREE, grupo) {
  const G = new THREE.Group(); G.name = 'barrido'; grupo.add(G); const tira = [], L = [];
  for (const id of de(esc, v, 'barre')) {
    const a = sim.actores.find(q => q.d.id === id); if (!a || typeof document === 'undefined') continue;
    // la tira de delante del vehículo (del eje delantero al morro) en cada instante de la marcha atrás
    const l = a.T.L / 2, w = a.T.W / 2, F = []; for (let t = 0; t < sim.dur; t += Math.max(DT, 0.1)) { const e = estado(sim, a, t); if (!(e.v < -0.05)) continue; const c = Math.cos(e.h), s = Math.sin(e.h); F.push({ t, p: [[l, w], [l, -w], [l - 0.95, -w], [l - 0.95, w]].map(([x, y]) => [e.x + c * x - s * y, e.y + s * x + c * y]) }); }
    if (!F.length) continue;
    const X = F.flatMap(f => f.p.map(q => q[0])), Y = F.flatMap(f => f.p.map(q => q[1])), x0 = Math.min(...X) - 0.3, x1 = Math.max(...X) + 0.3, y0 = Math.min(...Y) - 0.3, y1 = Math.max(...Y) + 0.3, E = 72, cv = document.createElement('canvas'); cv.width = Math.ceil((x1 - x0) * E); cv.height = Math.ceil((y1 - y0) * E);
    const c = cv.getContext('2d'), tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4;
    const geo = new THREE.PlaneGeometry(x1 - x0, y1 - y0), mat = new THREE.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 }), m = new THREE.Mesh(geo, mat);
    m.rotation.x = -Math.PI / 2; m.position.set((x0 + x1) / 2, 0.035, -(y0 + y1) / 2); m.renderOrder = 3; m.raycast = () => {}; m.name = 'barrido-morro'; G.add(m); tira.push(geo, mat, tx);
    const forma = (A, B, color) => {      // unión de lo barrido entre dos posiciones seguidas: opaca en el lienzo, para que no se sume; la transparencia la pone el final
      c.fillStyle = c.strokeStyle = color; c.lineWidth = 1.5; const P = p => [(p[0] - x0) * E, (y1 - p[1]) * E];
      for (const Q of B ? [A.p, B.p, ...[0, 1, 2, 3].map(i => [A.p[i], A.p[(i + 1) % 4], B.p[(i + 1) % 4], B.p[i]])] : [A.p]) { c.beginPath(); Q.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](...P(p))); c.closePath(); c.fill(); c.stroke(); }
    };
    let ant = -1;
    L.push(t => {
      const k = F.filter(f => f.t <= t).length; m.visible = t >= F[0].t - 1.6; if (k === ant) return; ant = k;
      c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, cv.width, cv.height);
      for (let i = 0; i < F.length; i++) forma(F[i], F[i + 1], '#ffd9a8'); for (let i = 0; i < k; i++) forma(F[i], i + 1 < k ? F[i + 1] : null, '#ff7a1a');
      c.globalCompositeOperation = 'destination-in'; c.fillStyle = 'rgba(0,0,0,.62)'; c.fillRect(0, 0, cv.width, cv.height); tx.needsUpdate = true;
    });
  }
  return { ponTiempo(t) { for (const f of L) f(t); }, libera() { for (const x of tira) x.dispose(); G.removeFromParent(); } };
}

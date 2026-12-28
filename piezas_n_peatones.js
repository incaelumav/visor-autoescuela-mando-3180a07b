// piezas_n_peatones.js — lo que se ve en «Peatones: segunda mirada» y no estaba en las demás piezas. Lo llama piezas_nuevas.js. No importa three: se le pasa.
// La plataforma única (cruce.plataforma: true): adoquín de lado a lado a la altura de la acera, rigola de desagüe donde estaría el bordillo y bolardos sueltos.
import { taller } from './piezas_util.js?v=d799836d9d';
import { viste } from './agente.js?v=d799836d9d';
const PASILLO = [22.6, 30];      // tramo sin bolardos en el brazo sur: por ahí cruza la gente
const alzados = sim => sim.actores.filter(a => a.d.alza);
const llevan = sim => sim.actores.filter(a => a.d.tira || a.d.rampa || a.d.elevadora || a.d.basura || a.d.movil || a.d.hunde || a.d.chaleco);
export const hay = (sim, esc, v) => !!(sim.g && sim.g.plataforma) || alzados(sim).length > 0 || llevan(sim).length > 0 || !!esc.contenedores || !!esc.tapa || !!esc.zanja;      // true si esta escena usa alguna pieza de aquí
// alza: metros que va levantada la carrocería de un vehículo parado (una furgoneta de tracción total): sube todo y las ruedas crecen lo justo para seguir en el suelo
function levanta(sim) {
  const hecho = new Map();
  return { ponTiempo(t) {}, libera() { for (const [o, L] of hecho) { o.position.y -= L.h; for (const [r, s, y] of L.r) { r.scale.copy(s); r.position.y = y; } } hecho.clear(); },
    sobre(t, { veh }) {
      for (const a of alzados(sim)) {
        const q = veh[a.d.id], G = q && q.v && q.v.grupo, M = G && G.children.find(o => o.name.startsWith('modelo:')); if (!M || hecho.has(M)) continue;      // el modelo tarda en llegar: se mira en cada fotograma
        const h = a.d.alza, r = M.children.filter(o => o.name === 'rueda').map(o => [o, o.scale.clone(), o.position.y]); hecho.set(M, { h, r }); M.position.y += h;
        for (const [o, , y] of r) { const R = y + h * 0.4; o.scale.multiplyScalar(R / y); o.position.y = R - h; }
      }
    } };
}
// ---------- Lo que la gente lleva, lo que llevan los vehículos y lo que hay en la calle ----------
//   actor.tira { que: 'carro' | 'perchero' | 'remolque', d: metros por detrás (negativo: por delante), mete: [t, dur] lo arrima de un tirón }
//   actor.rampa { x, saca: [t0, t1], quita: [t0, t1] }     rampa de la puerta central del autobús, por su derecha
//   actor.elevadora [[t, alto], …]                         plataforma de carga en la trasera
//   actor.basura true                                      caja de recogida con dos estribos; los operarios que llegan a uno se suben (sube: id)
//   actor.movil { t0, t1, mano }                           la oferta que salta en el móvil, con su cuenta atrás
//   actor.hunde 'ID:suceso'                                la rueda delantera derecha cae en un hueco
//   esc.zanja { u0, u1, d0, d1 }: acera levantada, con barreras de plástico rojas y blancas por el lado de la calzada y vallas en los extremos
//   esc.contenedores [[u, der], …], esc.tapa { u, der }, esc.mercado { a0, a1, b, hueco: [a, a] } (brazo sur)
const tramoT = (t, [a, b]) => Math.min(1, Math.max(0, (t - a) / Math.max(0.01, b - a)));
const COL = [0xb8433a, 0x2f5f9e, 0xd9a92c, 0x3b7d52, 0x7a4c8f, 0xd8d4c8, 0x2b2d33, 0xc9743a];
function cosas(sim, esc, THREE, grupo) {
  const G = new THREE.Group(); G.name = 'cosas-peatones'; grupo.add(G); const T = taller(THREE, G), lista = [], suelto = [], movs = [], tex = [];
  const M = (k, c, x) => T.mat(k, () => T.std(c, x));
  M('metal', 0xb9bdc2, { roughness: 0.35, metalness: 0.7 }); M('goma', 0x17181a); M('oscuro', 0x0d0e10, { roughness: 0.95 }); M('ambarP', 0xe0a020); M('acero', 0x6a6e73, { roughness: 0.45, metalness: 0.6 }); COL.forEach((c, i) => M('tela' + i, c, { roughness: 0.95 }));
  M('verdeB', 0x2f7d4a, { roughness: 0.55 }); M('blancoB', 0xe6e8e6, { roughness: 0.55 }); M('madera', 0x9a7348, { roughness: 0.9 });
  T.mat('rayas', () => { const x = T.lienzo(64, 64, (c, w) => { for (let i = 0; i < 4; i++) { c.fillStyle = i % 2 ? '#f0ece0' : '#b8433a'; c.fillRect(i * w / 4, 0, w / 4, w); } }); return T.std(0xffffff, { map: x, roughness: 0.95, side: THREE.DoubleSide }); });
  T.mat('rojiblanco', () => { const x = T.lienzo(64, 16, (c, w, h) => { for (let i = 0; i < 4; i++) { c.fillStyle = i % 2 ? '#f0f0ec' : '#c8181e'; c.fillRect(i * w / 4, 0, w / 4, h); } }); return T.std(0xffffff, { map: x, roughness: 0.6 }); });
  // un grupo propio, con lo que «haz» meta en el taller, para colgarlo de una figura (x delante, y arriba, z a su derecha)
  const pieza = (nombre, haz, padre = G) => { const p = new THREE.Group(); p.name = nombre; padre.add(p); haz(); T.cierra(p, nombre + '-'); return p; };
  const HAZ = {
    carro() { T.caja('tela3', 0, 0.62, 0, 0.3, 0.62, 0.36); T.caja('tela6', 0, 0.95, 0, 0.32, 0.05, 0.38); T.tubo('metal', [0.17, 0.12, 0.13], [0.42, 1.02, 0.13], 0.011); T.tubo('metal', [0.17, 0.12, -0.13], [0.42, 1.02, -0.13], 0.011); T.tubo('goma', [0.42, 1.02, -0.15], [0.42, 1.02, 0.15], 0.016); for (const z of [-0.2, 0.2]) T.tubo('goma', [0.08, 0.09, z - 0.02], [0.08, 0.09, z + 0.02], 0.09, null, 18); T.caja('metal', 0, 0.29, 0, 0.32, 0.03, 0.34); },
    perchero() {
      for (const x of [-0.75, 0.75]) { T.tubo('metal', [x, 0.12, 0], [x, 1.72, 0], 0.018); T.tubo('metal', [x, 0.12, -0.28], [x, 0.12, 0.28], 0.018); for (const z of [-0.27, 0.27]) T.tubo('goma', [x, 0.05, z - 0.02], [x, 0.05, z + 0.02], 0.05, null, 14); }
      T.tubo('metal', [-0.78, 1.7, 0], [0.78, 1.7, 0], 0.018); T.tubo('metal', [-0.75, 0.14, 0], [0.75, 0.14, 0], 0.014);
      for (let i = 0; i < 17; i++) { const x = -0.68 + i * 0.085, l = 0.8 + 0.35 * ((i * 7) % 5) / 4; T.caja('tela' + (i * 3) % 8, x, 1.6 - l / 2, 0, 0.06, l, 0.46 + 0.06 * (i % 3), null, [0, 0.12 * ((i % 3) - 1), 0]); }
    },
    // remolque de bici para niños: bajo, con capota y banderín, enganchado a la rueda de atrás
    remolque() {
      for (const z of [-0.38, 0.38]) { T.tubo('goma', [0, 0.25, z - 0.025], [0, 0.25, z + 0.025], 0.25, null, 26); T.tubo('metal', [0, 0.25, z - 0.03], [0, 0.25, z + 0.03], 0.19, null, 22); }
      T.caja('tela6', 0, 0.3, 0, 0.95, 0.12, 0.62); T.caja('tela2', 0, 0.44, 0, 0.92, 0.2, 0.62); T.caja('tela2', -0.12, 0.72, 0, 0.6, 0.38, 0.6); T.caja('tela6', 0.27, 0.68, 0, 0.32, 0.28, 0.54, null, [0, 0, -0.5]); T.caja('tela6', -0.1, 0.72, 0, 0.38, 0.2, 0.62); T.caja('rojiblanco', -0.49, 0.42, 0, 0.02, 0.1, 0.6);
      T.tubo('metal', [0.45, 0.28, -0.2], [1.15, 0.33, -0.1], 0.014); T.tubo('metal', [-0.42, 0.5, -0.32], [-0.42, 1.55, -0.32], 0.007); T.caja('ambarP', -0.55, 1.46, -0.32, 0.24, 0.17, 0.006);
    },
  };
  for (const a of llevan(sim)) {
    const d = a.d, L = a.T.L, W = a.T.W;
    if (d.tira) { const p = pieza('tira', HAZ[d.tira.que]); lista.push({ a, p, pon(t) { const m = d.tira.mete ? tramoT(t, [d.tira.mete[0], d.tira.mete[0] + d.tira.mete[1]]) : 0, f = m * m * (3 - 2 * m); p.position.set(-d.tira.d * (1 - f * 0.55), 0, f * 0.34); } }); }
    if (d.rampa) {
      const z0 = W / 2 + 0.01, q = d.rampa, hueco = pieza('puerta', () => { T.caja('oscuro', 0, 1.28, 0, 1.15, 1.95, 0.03); T.caja('ambarP', 0, 0.33, 0.012, 1.1, 0.05, 0.03); for (const x of [-0.5, 0.5]) T.tubo('ambarP', [x, 0.5, 0.04], [x, 1.9, 0.04], 0.016); }), p = pieza('rampa', () => { T.caja('acero', 0, 0, 0.55, 0.92, 0.035, 1.1); for (const x of [-0.45, 0.45]) T.caja('ambarP', x, 0.03, 0.55, 0.03, 0.05, 1.1); T.caja('ambarP', 0, 0.02, 1.07, 0.9, 0.012, 0.06); });
      lista.push({ a, p: hueco, pon(t) { const f = tramoT(t, q.saca) * (1 - tramoT(t, q.quita)); hueco.position.set(q.x, 0, z0); hueco.visible = f > 0.001; } });
      lista.push({ a, p, pon(t) { const f = tramoT(t, q.saca) * (1 - tramoT(t, q.quita)); p.visible = f > 0.001; p.scale.z = Math.max(0.01, f); p.position.set(q.x, 0.31, z0); p.rotation.x = 0.13; } });
    }
    if (d.elevadora) {
      const p = pieza('plataforma', () => { T.caja('acero', -0.78, 0, 0, 1.5, 0.05, 1.86); T.caja('rojiblanco', -1.54, 0.005, 0, 0.03, 0.07, 1.86); for (const z of [-0.94, 0.94]) T.caja('rojiblanco', -0.78, 0.005, z, 1.5, 0.07, 0.03); T.caja('madera', -0.5, 0.3, 0.3, 0.6, 0.52, 0.55); T.caja('madera', -0.45, 0.25, -0.4, 0.5, 0.42, 0.5); for (const z of [-0.7, 0.7]) T.caja('acero', 0.02, -0.12, z, 0.1, 0.34, 0.08); });
      const alto = t => { const q = d.elevadora; for (let i = 1; i < q.length; i++) if (t < q[i][0]) return q[i - 1][1] + (q[i][1] - q[i - 1][1]) * tramoT(t, [q[i - 1][0], q[i][0]]); return q[q.length - 1][1]; };
      const fondo = pieza('fondo', () => { T.caja('oscuro', 0, 1.42, 0, 0.03, 1.75, 1.66); });
      lista.push({ a, p, pon(t) { p.position.set(-L / 2, alto(t), 0); } }, { a, p: fondo, pon() { fondo.position.set(-L / 2 - 0.02, 0, 0); } });
    }
    if (d.basura) {
      const p = pieza('caja-basura', () => {
        const w = W + 0.1, x1 = L / 2 - 2.35, x0 = -L / 2 - 0.03, y0 = 0.98, y1 = 3.68, e = 0.62; T.caja('verdeB', (x0 + x1) / 2, (y0 + y1) / 2, 0, x1 - x0, y1 - y0, w); T.caja('blancoB', (x0 + x1) / 2 + 0.5, 2.5, 0, x1 - x0 - 1.9, 0.9, w + 0.02);
        for (let x = x0 + 0.3; x < x1; x += 0.85) for (const z of [-1, 1]) T.caja('verdeB', x, (y0 + y1) / 2, z * (w / 2 + 0.02), 0.08, y1 - y0, 0.05);
        const F = [[x0, 3.4], [x0 - e * 0.75, 2.85], [x0 - e, 1.25], [x0, 0.98]], h = w / 2 - 0.04; for (const z of [-1, 1]) { const q = F.map(p => [p[0], p[1], z * h]); T.cuad('verdeB', z > 0 ? q : [...q].reverse()); }      // la tolva de atrás
        for (let i = 0; i < 3; i++) { const p = F[i], r = F[i + 1]; T.cuad('verdeB', [[p[0], p[1], -h], [r[0], r[1], -h], [r[0], r[1], h], [p[0], p[1], h]]); }
        T.caja('oscuro', x0 - e * 0.9, 1.95, 0, 0.1, 1.0, w - 0.75, null, [0, 0, -0.1]); T.caja('rojiblanco', x0 - e - 0.02, 1.27, 0, 0.05, 0.14, w - 0.06);
        for (const z of [-1, 1]) { T.caja('acero', x0 - 0.86, 0.45, z * 0.98, 0.45, 0.04, 0.55); T.caja('rojiblanco', x0 - 1.09, 0.45, z * 0.98, 0.02, 0.07, 0.55); T.tubo('ambarP', [x0 - e - 0.06, 1.4, z * 1.16], [x0 - e + 0.06, 2.3, z * 1.16], 0.02); T.tubo('acero', [x0 - 0.66, 0.45, z * 1.2], [x0 - 0.6, 1.3, z * 1.2], 0.025); T.tubo('ambarP', [x0 + 0.4, y1, z * 0.8], [x0 + 0.4, y1 + 0.16, z * 0.8], 0.09, null, 16); }
      }); lista.push({ a, p, pon() {} });
    }
    if (d.movil) {
      const q = d.movil, p = new THREE.Group(); p.name = 'oferta'; G.add(p); const n = Math.ceil(q.t1 - q.t0), caras = [];
      if (typeof document !== 'undefined') for (let i = 0; i <= n; i++) { const tx = T.lienzo(512, 300, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = '#10151d'; c.beginPath(); c.roundRect(4, 4, w - 8, h - 8, 36); c.fill(); c.lineWidth = 6; c.strokeStyle = '#ffffff'; c.stroke(); c.textAlign = 'center'; c.fillStyle = '#ffffff'; c.font = 'bold 62px Arial, sans-serif'; c.fillText('Nuevo pedido', w / 2, 88); c.fillStyle = '#ffd24a'; c.font = 'bold 92px Arial, sans-serif'; c.fillText(q.mano || i < n ? `0:0${n - i}` : 'caducado', w / 2, 190); c.fillStyle = '#39424f'; c.fillRect(46, 222, w - 92, 34); c.fillStyle = '#35b36a'; c.fillRect(46, 222, (w - 92) * (1 - i / n), 34); }); caras.push(tx); tex.push(tx); }
      const mt = new THREE.SpriteMaterial({ map: caras[0] || null, transparent: true, depthWrite: false, toneMapped: false }), s = new THREE.Sprite(mt); s.scale.set(1.9, 1.11, 1); s.position.set(0, 2.75, 0); p.add(s); suelto.push(mt);
      const tel = pieza('telefono', () => { T.caja('oscuro', 0, 0, 0, 0.012, 0.15, 0.075); }, p), lz = new THREE.Mesh(new THREE.PlaneGeometry(0.066, 0.135), new THREE.MeshBasicMaterial({ color: 0xffd24a })); lz.position.x = -0.008; lz.rotation.y = -Math.PI / 2; tel.add(lz); suelto.push(lz.geometry, lz.material);
      lista.push({ a, p, pon(t) { const k = Math.floor((t - q.t0) / (q.t1 - q.t0) * n); s.visible = t >= q.t0 && t < q.t1 + (q.mano ? 0 : 0.8); if (caras.length) { const m = caras[Math.min(n, Math.max(0, k))]; if (mt.map !== m) mt.map = m; } if (q.mano && t < q.t1) tel.position.set(0.42, 1.24, -0.2); else tel.position.set(0.5, 1.06, 0); tel.rotation.z = 0.5; } });
    }
  }
  if (esc.contenedores) for (const [u, der] of esc.contenedores) { const w = sim.g.xy ? sim.g.xy(u, -der) : [u, -der, 0], p = pieza('contenedor', () => { T.caja('verdeB', 0, 0.72, 0, 1.2, 0.95, 0.95); T.caja('tela6', 0, 1.24, 0, 1.28, 0.12, 1.05); T.caja('verdeB', 0, 0.98, 0, 1.3, 0.06, 1.04); for (const x of [-0.5, 0.5]) for (const z of [-0.36, 0.36]) T.tubo('goma', [x, 0.1, z - 0.03], [x, 0.1, z + 0.03], 0.1, null, 14); T.caja('verdeB', 0, 0.22, 0, 1.0, 0.08, 0.8); }); p.position.set(w[0], 0.15, -w[1]); p.rotation.y = w[2] || 0; }
  if (esc.tapa) {
    const w = sim.g.xy(esc.tapa.u, -esc.tapa.der), p = new THREE.Group(); p.name = 'tapa'; p.position.set(w[0], 0, -w[1]); p.rotation.y = w[2] || 0; G.add(p);
    const cara = (nombre, r, mat, y, rad) => { const q = new THREE.Mesh(new THREE.CircleGeometry(r, 48), mat); q.name = nombre; q.rotation.x = -Math.PI / 2; q.position.y = y; if (rad) q.scale.set(rad, 1, 1); q.receiveShadow = true; p.add(q); suelto.push(q.geometry, mat); return q; };
    const capa = (c, x) => T.std(c, { polygonOffset: true, polygonOffsetFactor: -(x.n || 4), polygonOffsetUnits: -(x.n || 4), ...x.m });
    cara('agua', 1.05, capa(0x4a5458, { n: 4, m: { roughness: 0.06, metalness: 0.15, transparent: true, opacity: 0.86 } }), 0.012, 2.6);
    cara('marco', 0.43, capa(0x3c3f42, { n: 6, m: { roughness: 0.5, metalness: 0.5 } }), 0.02); cara('hueco', 0.36, new THREE.MeshBasicMaterial({ color: 0x050607, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -8 }), 0.024);
    const tx = T.lienzo(512, 512, (c, W0) => { c.clearRect(0, 0, W0, W0); c.translate(W0 / 2, W0 / 2); c.lineCap = 'round'; for (let b = 0; b < 5; b++) { c.beginPath(); for (let i = 0; i <= 90; i++) { const f = i / 90, r = W0 * (0.17 + 0.31 * f), an = b * 1.2566 + f * 3.4; i ? c.lineTo(r * Math.cos(an), r * Math.sin(an)) : c.moveTo(r * Math.cos(an), r * Math.sin(an)); } c.strokeStyle = 'rgba(222,232,236,.5)'; c.lineWidth = 6; c.stroke(); } });
    const giro = cara('remolino', 0.95, new THREE.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false, visible: !!tx, polygonOffset: true, polygonOffsetFactor: -7, polygonOffsetUnits: -7 }), 0.022); movs.push(t => { giro.rotation.z = -t * 2.6; });
    const r = pieza('rejilla', () => { T.caja('oscuro', 0, 0.012, 0, 0.8, 0.012, 0.42); for (let i = 0; i < 9; i++) T.caja('acero', -0.36 + i * 0.09, 0.026, 0, 0.035, 0.02, 0.42); }, p); r.position.set(-1.35, 0, 0.55);
  }
  if (esc.zanja) {
    const z = esc.zanja, P = (u, der, y) => { const w = sim.g.xy(u, -der); return [w[0], y, -w[1]]; }, tierra = [0x6e5236, 0x8a6a48]; M('tierra1', tierra[0], { roughness: 1 }); M('tierra2', tierra[1], { roughness: 1 }); M('rojoP', 0xc3271f, { roughness: 0.5 }); M('blancoP', 0xeeeeea, { roughness: 0.5 });
    const z1 = pieza('zanja', () => {
      for (let u = z.u0; u < z.u1 - 0.1; u += 2) { const v2 = Math.min(z.u1, u + 2), r = [P(u, z.d0 + 0.3, 0.17), P(v2, z.d0 + 0.3, 0.17), P(v2, z.d1, 0.17), P(u, z.d1, 0.17)]; T.cuad('tierra1', r); }
      for (let u = z.u0 + 0.75, i = 0; u < z.u1; u += 1.5, i++) { const c = P(u, z.d0 + 0.12, 0), w = sim.g.xy(u, -z.d0)[2] || 0, k = i % 2 ? 'blancoP' : 'rojoP'; T.caja(k, c[0], 0.3, c[2], 1.46, 0.32, 0.42, null, [0, w, 0]); T.caja(k, c[0], 0.68, c[2], 1.46, 0.46, 0.2, null, [0, w, 0]); }
      for (const u of [z.u0, z.u1]) for (let d = z.d0 + 0.8, i = 0; d < z.d1 + 0.3; d += 1.0, i++) { const c = P(u, d, 0), w = (sim.g.xy(u, -d)[2] || 0) + Math.PI / 2; T.caja(i % 2 ? 'blancoP' : 'rojoP', c[0], 0.3 + 0.15, c[2], 0.98, 0.32, 0.42, null, [0, w, 0]); T.caja(i % 2 ? 'blancoP' : 'rojoP', c[0], 0.68 + 0.15, c[2], 0.98, 0.46, 0.2, null, [0, w, 0]); }
      for (let i = 0; i < 9; i++) { const c = P(z.u0 + 4 + i * 4.4, (z.d0 + z.d1) / 2 + 0.55, 0.15), h = 0.5 + 0.25 * (i % 3); T.mete(i % 2 ? 'tierra1' : 'tierra2', new THREE.ConeGeometry(0.75 + 0.2 * (i % 2), h, 14), new THREE.Matrix4().setPosition(c[0], 0.15 + h / 2, c[2])); }
    }); z1.position.set(0, 0, 0);
  }
  if (esc.mercado) {
    const m = esc.mercado; let n = 0;
    for (const s of [-1, 1]) for (let a = m.a0 + 1.3; a < m.a1; a += 2.75) {
      if (a > m.hueco[0] - 1.2 && a < m.hueco[1] + 1.2) continue; n++; const p = pieza('puesto', () => {
        T.caja('tela5', 0, 0.45, 0, 2.3, 0.86, 0.82); T.caja('madera', 0, 0.9, 0, 2.4, 0.05, 0.95); for (const x of [-1.15, 1.15]) for (const z of [-0.5, 0.75]) T.tubo('metal', [x, 0, z], [x, z < 0 ? 2.1 : 2.5, z], 0.02);
        T.cuad('rayas', [[-1.3, 2.08, -0.8], [1.3, 2.08, -0.8], [1.3, 2.52, 0.85], [-1.3, 2.52, 0.85]].reverse(), [[1.5, 0], [1.5, 1], [0, 1], [0, 0]].map(q => [q[1] * 2, q[0]])); T.cuad('rayas', [[-1.3, 1.86, -0.8], [1.3, 1.86, -0.8], [1.3, 2.08, -0.8], [-1.3, 2.08, -0.8]].reverse(), [[2, 1], [0, 1], [0, 0], [2, 0]]);
        if (n % 3 === 1) for (let i = 0; i < 9; i++) T.caja('tela' + (i * 5 + n) % 8, -0.95 + i * 0.24, 1.55, 0.2, 0.17, 0.75, 0.05); else for (let i = 0; i < 4; i++) { const x = -0.84 + i * 0.56; T.caja('madera', x, 0.99, -0.05, 0.5, 0.14, 0.62); for (let j = 0; j < 12; j++) T.mete('tela' + [0, 2, 7, 3][(i + n) % 4], new THREE.SphereGeometry(0.075, 10, 8), new THREE.Matrix4().setPosition(x - 0.17 + (j % 3) * 0.17, 1.09, -0.27 + Math.floor(j / 3) * 0.15)); }
      }); p.position.set(s * m.b, 0.03, a); p.rotation.y = s > 0 ? Math.PI / 2 : -Math.PI / 2;
    }
  }
  const puestos = new Set(), caido = new Map();
  return {
    ponTiempo(t) { for (const f of movs) f(t); },
    sobre(t, { veh }) {
      for (const x of lista) { const q = veh[x.a.d.id], P = q && q.v && q.v.grupo; if (!P) continue; if (x.p.parent !== P) P.add(x.p); puestos.add(x.p); x.pon(t); }
      for (const a of sim.actores) {      // quien sube al estribo queda a su altura; la rueda que cae en el hueco baja con su esquina del coche
        const P = veh[a.d.id] && veh[a.d.id].v && veh[a.d.id].v.grupo; if (!P) continue;
        if (a.d.chaleco && !P.userData.conChaleco) P.userData.conChaleco = !!viste(THREE, { grupo: P }, T, false);
        if (a.d.estribo) { const e = sim.eventos.find(z => z.id === a.d.id && z.tipo === 'llega'); P.position.y += e ? 0.46 * tramoT(t, [e.t - 0.5, e.t]) : 0; }
        if (a.d.hunde) { const [id, s] = a.d.hunde.split(':'), e = sim.eventos.find(z => z.id === id && z.tipo === s), M0 = P.children.find(o => o.name.startsWith('modelo:')); if (e && M0) { if (!caido.has(M0)) caido.set(M0, [M0.position.y, M0.rotation.x, M0.rotation.z]); const c = caido.get(M0), f = tramoT(t, [e.t + 1.1, e.t + 1.35]); M0.position.y = c[0] - 0.05 * f; M0.rotation.x = c[1] + 0.045 * f; M0.rotation.z = c[2] - 0.035 * f; } }
      }
    },
    libera() { for (const p of puestos) p.removeFromParent(); for (const [m, c] of caido) { m.position.y = c[0]; m.rotation.x = c[1]; m.rotation.z = c[2]; } T.libera(); for (const x of suelto) x.dispose(); G.removeFromParent(); },
  };
}
export function monta(sim, esc, v, THREE, grupo, VEH, cuando) {
  const L = []; if (sim.g.plataforma) L.push(suelo(sim, THREE, grupo)); if (alzados(sim).length) L.push(levanta(sim)); if (llevan(sim).length || esc.contenedores || esc.tapa || esc.mercado || esc.zanja) L.push(cosas(sim, esc, THREE, grupo));
  return { ponTiempo(t) { for (const x of L) x.ponTiempo(t); }, sobre(t, q) { for (const x of L) if (x.sobre) x.sobre(t, q); }, libera() { for (const x of L) x.libera(); } };
}
function suelo(sim, THREE, grupo) {
  const g = sim.g, G = new THREE.Group(); G.name = 'plataforma-unica'; grupo.add(G); const T = taller(THREE, G), Y = 0.028, h = g.hw[3], LARGO = 118;
  const adoquin = (clave, tono, vario, an, al) => T.mat(clave, () => {
    const t = T.lienzo(512, 512, (x, w) => {
      let z = 17; const az = () => (z = (z * 16807) % 2147483647) / 2147483647; x.fillStyle = '#85807a'; x.fillRect(0, 0, w, w); const nx = an, ny = al, px = w / nx, py = w / ny;
      for (let j = 0; j < ny; j++) for (let i = -1; i < nx; i++) { const q = az() * vario - vario / 2, c = tono.map(k => Math.round(k + q)), x0 = (i + (j % 2) / 2) * px; x.fillStyle = `rgb(${c})`; x.fillRect(x0 + 1.5, j * py + 1.5, px - 3, py - 3); if (x0 + px > w) x.fillRect(x0 - w + 1.5, j * py + 1.5, px - 3, py - 3); }
      for (let i = 0; i < 3000; i++) { x.fillStyle = az() < 0.5 ? 'rgba(255,250,240,.06)' : 'rgba(40,36,32,.07)'; x.fillRect(az() * w, az() * w, 2, 2); }
    });
    if (t) t.wrapS = t.wrapT = THREE.RepeatWrapping; return T.std(0xffffff, { map: t, color: t ? 0xffffff : 0xa49c92, roughness: 0.92, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
  });
  adoquin('paso', [158, 146, 132], 22, 8, 16); adoquin('rigola', [112, 108, 104], 14, 4, 4); T.mat('bolardo', () => T.std(0x2b2f33, { roughness: 0.45, metalness: 0.55 })); T.mat('aro', () => T.std(0xd9dadb, { roughness: 0.35, metalness: 0.4 }));
  // rectángulo tumbado (x0..x1, y0..y1 del plano) con la textura a su tamaño: 2 m por repetición
  const losa = (k, x0, y0, x1, y1, y, m = 2) => T.cuad(k, [[x0, y, -y0], [x1, y, -y0], [x1, y, -y1], [x0, y, -y1]], [[x0 / m, y0 / m], [x1 / m, y0 / m], [x1 / m, y1 / m], [x0 / m, y1 / m]]);
  const b = h + 0.02; losa('paso', -b, -LARGO, b, LARGO, Y); losa('paso', -LARGO, -b, -b, b, Y); losa('paso', b, -b, LARGO, b, Y);
  const e = h + g.rc + 0.4; for (const s of [-1, 1]) for (const c of [-1, 1]) {      // la rigola, a los dos lados de cada calle, hasta la esquina; y el chaflán de cada esquina
    const o = (x0, y0, x1, y1) => losa('rigola', Math.min(x0, x1), Math.min(y0, y1), Math.max(x0, x1), Math.max(y0, y1), Y + 0.006, 0.8);
    o(s * (h - 0.05), c * e, s * (h + 0.35), c * LARGO); o(c * e, s * (h - 0.05), c * LARGO, s * (h + 0.35));
    losa('paso', Math.min(s * h, s * (e + 0.5)), Math.min(c * h, c * (e + 0.5)), Math.max(s * h, s * (e + 0.5)), Math.max(c * h, c * (e + 0.5)), Y - 0.002);      // la esquina, sin escalón
    for (const [d0, d1] of [[0.34, 0.85]]) { losa('paso', Math.min(s * (h + d0), s * (h + d1)), Math.min(c * e, c * LARGO), Math.max(s * (h + d0), s * (h + d1)), Math.max(c * e, c * LARGO), Y); losa('paso', Math.min(c * e, c * LARGO), Math.min(s * (h + d0), s * (h + d1)), Math.max(c * e, c * LARGO), Math.max(s * (h + d0), s * (h + d1)), Y); }
    for (let a = e + 1.5; a < 70; a += 3) for (const q of [0, 1]) { if (!q && c < 0 && a > PASILLO[0] && a < PASILLO[1]) continue; const d = s * (h + 1.05), x = q ? c * a : d, y = q ? d : c * a;
      T.tubo('bolardo', [x, 0, -y], [x, 0.86, -y], 0.055, null, 18, 0.05); T.tubo('aro', [x, 0.74, -y], [x, 0.8, -y], 0.0535, null, 18); T.tubo('bolardo', [x, 0.86, -y], [x, 0.9, -y], 0.05, null, 18, 0.02); }
  }
  T.cierra(G, 'plataforma-'); return { ponTiempo(t) {}, libera() { T.libera(); G.removeFromParent(); } };
}

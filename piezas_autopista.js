// piezas_autopista.js — lo que hay en la calzada y sobre ella en las escenas de autopista, nieve y carriles especiales (vías de tramos.js).
// Lo llama piezas_temario.js con la lista «vial» de la escena y de la versión:   vial: [{ que, … }, …]
// Sitios: u a lo largo de la vía, der a la derecha del eje en el marco del sentido «+» (negativo = al otro lado del eje). «tras»: 'B:suceso'.
//   conos      { pts: [[u, der], …], cada: 8, luz: true }           conos con bandas; con luz, una lámpara ámbar que corre de uno a otro
//   balizas    { pts, cada: 12, color: 'rojo' | 'amarillo' }        paneles verticales a franjas
//   barrera    { pts }                                              barrera de módulos rojos y blancos
//   flecha     { en: 'C' | u, der, hacia: 'izq' | 'der', alto }     flecha luminosa que se enciende por pasos: en el techo de un vehículo o en su remolque
//   rotativo   { en: 'B', x, y, z }                                 luz ámbar V-2 en un vehículo que no la trae
//   cartelon   { en: 'P', texto, x, y }                             cartel en el techo (vehículo piloto)
//   panel      { u, s, paginas: [{ luz: [símbolo, …], texto: [línea, …] }], seg: 3 }   panel de mensaje variable, con dos mensajes alternados como mucho
//   cartel     { u, s, lado, luz: símbolo, texto: […], fondo: 'amarillo' | 'blanco' | 'azul', bajo }     cartel fijo en postes
//   senal      { u, s, lado, tipos: ['R-301:80', …], obra: true, fuera }                 señales en su poste (la obra, con fondo amarillo)
//   galibo     { u, alto, s, texto, golpe: 'C:toca' }              pórtico con barra colgada a la altura del paso
//   puente     { u, alto, ancho }                                   paso superior bajo
//   objeto     { u, der, tipo: 'palet' | 'neumatico' | 'escalera' | 'cajas', giro }
//   aceite…    hielo { u0, u1, der0, der1 }                         placa de hielo
//   muroNieve  { u0, u1, lado: 1 | -1, alto }                       nieve amontonada en el borde
//   cota       { u0, u1 }                                           la nieve empieza entre esas dos estaciones (vía recta)
//   capa       { f }                                                cuánta nieve hay en la calzada (0,2 = empieza; 1 = la del ambiente)
//   limpia     { en: 'Q', ancho, desde }                            franja que va dejando limpia la quitanieves, con la nieve que echa a un lado
//   cadenas    { en: 'A', tras }                                    cadenas en las ruedas delanteras, desde ese suceso
//   pasajeros  { en: 'A', sitios: ['del', 'tras'] }                 quién va dentro, además de quien conduce
//   distintivo { en: 'A' }                                         V-15 (movilidad reducida) en la trasera
//   balizasLuz { u0, u1, lat, cada, fases: [{ t | tras, color: 'verde' | 'ambar' | null }] }      luces empotradas en la línea de un carril
//   cierre     { u, der0, der1 }                                    barrera de puerto cerrado, bajada
// Las luces son superficies que brillan y destellos, nunca luces de verdad: así no se rehacen sombreadores ni pesa más la escena.
// Medidas de paneles, flechas y pórticos: orientativas, elegidas para que se lean bien; no salen de ninguna norma.
import { taller } from './piezas_util.js?v=160803ba45';
import { ponCota, ponCapa, ponLimpio } from './nieve.js?v=160803ba45';
import { DT } from './sim.js?v=160803ba45';
import { creaSenales, prepara, dibuja } from './senales.js?v=160803ba45';

const AMBAR = '#ffb21a', lim = (x, a, b) => Math.max(a, Math.min(b, x)), reloj = () => performance.now() / 1000;
let halo = null;
function texHalo(THREE) {
  if (halo || typeof document === 'undefined') return halo; const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.18, 'rgba(255,255,255,.5)'); g.addColorStop(0.5, 'rgba(255,255,255,.12)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return (halo = new THREE.CanvasTexture(c));
}
const NIEVE_SUYA = { cota: false, capa: false, limpio: false };

// ---------- símbolos de los paneles luminosos (cuadro de 100 × 100) ----------
const cir = (c, x, y, r, col, l) => { c.beginPath(); c.arc(x, y, r, 0, 7); if (l) { c.strokeStyle = col; c.lineWidth = l; c.stroke(); } else { c.fillStyle = col; c.fill(); } };
const lin = (c, P, col, l) => { c.strokeStyle = col; c.lineWidth = l; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); P.forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p))); c.stroke(); };
const rel = (c, P, col) => { c.fillStyle = col; c.beginPath(); P.forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p))); c.closePath(); c.fill(); };
const cocheL = (c, x, y, e, col) => { rel(c, [[x - 11 * e, y + 8 * e], [x - 11 * e, y - 1 * e], [x - 7 * e, y - 9 * e], [x + 7 * e, y - 9 * e], [x + 11 * e, y - 1 * e], [x + 11 * e, y + 8 * e]], col); };
const copo = (c, x, y, r, col, l) => { for (let i = 0; i < 3; i++) { const a = i * Math.PI / 3 + Math.PI / 2, q = [Math.cos(a), Math.sin(a)]; lin(c, [[x - q[0] * r, y - q[1] * r], [x + q[0] * r, y + q[1] * r]], col, l); for (const s of [-1, 1]) for (const b of [-0.6, 0.6]) lin(c, [[x + s * q[0] * r * 0.55, y + s * q[1] * r * 0.55], [x + s * (q[0] * r * 0.55 + Math.cos(a + b) * r * 0.36), y + s * (q[1] * r * 0.55 + Math.sin(a + b) * r * 0.36)]], col, l * 0.8); } };
const LUZ = {
  triangulo(c) { lin(c, [[50, 12], [92, 86], [8, 86], [50, 12]], '#ff2a1a', 8); },
  prohibe(c) { cir(c, 50, 50, 41, '#ff2a1a', 9); },
  limite(c, x) { LUZ.prohibe(c); c.fillStyle = AMBAR; c.font = `700 ${x.length > 2 ? 34 : 46}px Arial`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(x, 50, 53); },
  peligro(c) { LUZ.triangulo(c); lin(c, [[50, 40], [50, 60]], AMBAR, 8); cir(c, 50, 74, 5, AMBAR); },
  accidente(c) { LUZ.triangulo(c); cocheL(c, 38, 72, 0.95, AMBAR); cocheL(c, 62, 72, 0.95, AMBAR); lin(c, [[50, 34], [50, 48]], AMBAR, 4); lin(c, [[42, 40], [46, 50]], AMBAR, 4); lin(c, [[58, 40], [54, 50]], AMBAR, 4); },
  retencion(c) { LUZ.triangulo(c); cocheL(c, 50, 44, 0.7, AMBAR); cocheL(c, 39, 72, 0.95, AMBAR); cocheL(c, 63, 72, 0.95, AMBAR); },
  nieve(c) { LUZ.triangulo(c); copo(c, 50, 63, 17, '#ffffff', 4); },
  obras(c) { LUZ.triangulo(c); cir(c, 47, 40, 5, AMBAR); lin(c, [[45, 48], [40, 62], [47, 78]], AMBAR, 6); lin(c, [[40, 62], [34, 78]], AMBAR, 6); lin(c, [[45, 50], [60, 66]], AMBAR, 5); rel(c, [[56, 80], [66, 66], [76, 80]], AMBAR); },
  viento(c) { LUZ.peligro(c); },
  adelantar(c) { LUZ.prohibe(c); cocheL(c, 34, 52, 1.05, '#ff2a1a'); cocheL(c, 66, 52, 1.05, AMBAR); },
  camion(c) { LUZ.prohibe(c); rel(c, [[22, 62], [22, 34], [56, 34], [56, 62]], AMBAR); rel(c, [[59, 62], [59, 42], [70, 42], [77, 52], [77, 62]], AMBAR); cir(c, 34, 65, 6, AMBAR); cir(c, 67, 65, 6, AMBAR); },
  cadenas(c) { cir(c, 50, 50, 43, '#2a7bff', 5); cir(c, 50, 50, 24, '#ffffff', 9); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; lin(c, [[50 + 18 * Math.cos(a), 50 + 18 * Math.sin(a)], [50 + 31 * Math.cos(a + 0.12), 50 + 31 * Math.sin(a + 0.12)]], AMBAR, 5); } },
  altura(c, x) { LUZ.prohibe(c); rel(c, [[40, 18], [60, 18], [50, 30]], AMBAR); rel(c, [[40, 82], [60, 82], [50, 70]], AMBAR); c.fillStyle = AMBAR; c.font = '700 26px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(x, 50, 51); },
  cerrado(c) { cir(c, 50, 50, 44, '#ff2a1a'); c.fillStyle = '#ffffff'; c.fillRect(22, 41, 56, 18); },
  vao(c, x) { lin(c, [[50, 6], [84, 50], [50, 94], [16, 50], [50, 6]], '#ffffff', 6); c.fillStyle = '#ffffff'; c.font = '700 40px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(x || '2+', 50, 53); },
  verde(c) { lin(c, [[50, 14], [50, 80]], '#1dff6a', 12); lin(c, [[26, 58], [50, 84], [74, 58]], '#1dff6a', 12); },
  aspa(c) { lin(c, [[20, 20], [80, 80]], '#ff2a1a', 12); lin(c, [[80, 20], [20, 80]], '#ff2a1a', 12); },
  izq(c) { lin(c, [[80, 20], [22, 78]], AMBAR, 12); lin(c, [[22, 40], [22, 78], [60, 78]], AMBAR, 12); },
  der(c) { lin(c, [[20, 20], [78, 78]], AMBAR, 12); lin(c, [[78, 40], [78, 78], [40, 78]], AMBAR, 12); },
};
for (const [k, col] of [['amarillo', '#ffd400'], ['naranja', '#ff8a00'], ['rojo', '#ff2a1a'], ['negro', '#9aa0a6']]) LUZ[k] = c => { c.fillStyle = col; c.beginPath(); c.roundRect(8, 8, 84, 84, 14); c.fill(); if (k === 'negro') { c.fillStyle = '#060708'; c.beginPath(); c.roundRect(15, 15, 70, 70, 9); c.fill(); } copo(c, 50, 50, 29, k === 'negro' ? '#e8edf2' : '#101214', 6); };
const simbolo = (c, clave, x, y, lado) => { const [k, q] = clave.split(':'); c.save(); c.translate(x, y); c.scale(lado / 100, lado / 100); (LUZ[k] || LUZ.peligro)(c, q); c.restore(); };
function pagina(c, w, h, p) {      // un mensaje: símbolos a los lados y texto en medio, todo hecho de puntos de luz
  c.fillStyle = '#050607'; c.fillRect(0, 0, w, h); const S = p.luz || [], T = p.texto || [], m = h * 0.06, lado = h - 2 * m; let x0 = m * 2, x1 = w - m * 2;
  if (S[0]) { simbolo(c, S[0], x0, m, lado); x0 += lado + m * 2; } if (S[1]) { simbolo(c, S[1], x1 - lado, m, lado); x1 -= lado + m * 2; }
  if (T.length) { const alto = Math.min(h / Math.max(2, T.length) * 0.86, h * 0.4); c.fillStyle = p.color || AMBAR; c.textAlign = 'center'; c.textBaseline = 'middle'; T.forEach((t, i) => { c.font = `700 ${alto}px "Arial Narrow", Arial, sans-serif`; c.fillText(t, (x0 + x1) / 2, h / 2 + (i - (T.length - 1) / 2) * alto * 1.12, x1 - x0); }); }
  const paso = h / 64; c.fillStyle = 'rgba(3,4,5,.62)'; for (let x = 0; x < w; x += paso) c.fillRect(x, 0, paso * 0.3, h); for (let y = 0; y < h; y += paso) c.fillRect(0, y, w, paso * 0.3);
}

export function montaAutopista(sim, lista, THREE, VEH, raiz, cuando) {
  let SE = null; const g = sim.g, G = new THREE.Group(); G.name = 'autopista'; raiz.add(G); const T = taller(THREE, G), L = [], colgados = [], V3 = (x, y, z) => new THREE.Vector3(x, y, z), B = new THREE.Color();
  const alto = (x, y) => (g.altura ? g.alturaEn(x, y) : 0), en = (u, der, y = 0) => { const p = g.xy(u, -der); return V3(p[0], alto(p[0], p[1]) + y, -p[1]); }, rumbo = u => g.eje(u)[2];
  const brilla = (color, op = 1) => { const m = new THREE.MeshBasicMaterial({ color, toneMapped: false, transparent: op < 1, opacity: op }); T.mats['b' + Object.keys(T.mats).length] = m; return m; };
  const destello = (color, tam) => { const m = new THREE.SpriteMaterial({ map: texHalo(THREE), color, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }); T.mats['s' + Object.keys(T.mats).length] = m; const s = new THREE.Sprite(m); s.scale.set(tam, tam, 1); s.renderOrder = 3; s.raycast = () => {}; return s; };
  const geo = q => { T.geos.push(q); return q; }, malla = (q, m, padre, n) => { const o = new THREE.Mesh(q, m); o.name = n || 'vial'; o.castShadow = !m.isMeshBasicMaterial; o.receiveShadow = true; (padre || G).add(o); return o; };
  T.mat('galv', () => T.std(0x9aa0a4, { roughness: 0.42, metalness: 0.75 })); T.mat('caja', () => T.std(0x121416, { roughness: 0.55, metalness: 0.2 })); T.mat('hormigon', () => T.std(0xa9a69e, { roughness: 0.92 }));
  // un dibujo oficial dentro de un lienzo propio: si aún no han llegado sus datos, se pinta al llegar
  const oficial = (f, cod) => { if (f()) return; prepara([cod.split(':')[0]]).then(() => { f(); for (const x of T.texs || []) x.needsUpdate = true; }, () => {}); };
  // puntos cada «cada» metros a lo largo de una línea quebrada
  const siembra = (pts, cada) => { const r = []; let resto = 0; for (let i = 1; i < pts.length; i++) { const [u0, d0] = pts[i - 1], [u1, d1] = pts[i], l = Math.hypot(u1 - u0, d1 - d0); let s = resto; for (; s <= l + 1e-6; s += cada) r.push([u0 + (u1 - u0) * s / l, d0 + (d1 - d0) * s / l]); resto = s - l; } return r; };
  // cuelga algo del vehículo «id» (o de su remolque) en cuanto app.js lo ha creado
  const cuelga = (id, grupo, rem) => { grupo.traverse(o => { o.userData.sinAbollar = true; }); const q = { busca() { if (grupo.parent && grupo.parent.parent) return grupo.parent; const e = raiz.parent; if (!e) return null; const v = e.children.find(o => o.userData.actor === id && (rem ? /^remolque/ : /^vehiculo/).test(o.name)); if (v) v.add(grupo); return v || null; } }; colgados.push(grupo); return q; };
  const actor = id => sim.actores.find(a => a.d.id === id) , uDe = (id, t) => { const a = actor(id), k = lim(Math.round(t / DT), 0, a.U.length - 1); return [a.U[k], a.dir * a.D[k]]; };

  // ---------- piezas repetidas ----------
  let geoCono = null;
  const cono = () => { if (geoCono) return geoCono; const S = new THREE.Group(), Q = taller(THREE, S); Q.mat('c', () => Q.std(0xffffff, { vertexColors: true, roughness: 0.55 })); const N = 0xf0480c, W = 0xf4f4ef; Q.caja('c', 0, 0.02, 0, 0.42, 0.045, 0.42, 0x1b1c1e); const y = [0.04, 0.24, 0.4, 0.5, 0.64, 0.78], rr = h => 0.155 - 0.125 * h / 0.78; for (let i = 1; i < y.length; i++) Q.tubo('c', [0, y[i - 1], 0], [0, y[i], 0], rr(y[i - 1]), i % 2 ? N : W, 18, rr(y[i])); geoCono = geo(Q.cierra(S).c.geometry); T.mat('cono', () => T.std(0xffffff, { vertexColors: true, roughness: 0.5 })); return geoCono; };
  const repite = (q, m, P, giro, n) => { const I = new THREE.InstancedMesh(q, m, P.length), M = new THREE.Matrix4(), e = new THREE.Euler(); P.forEach(([u, der], i) => { const p = en(u, der); M.makeRotationFromEuler(e.set(0, rumbo(u) + giro, 0)); M.setPosition(p); I.setMatrixAt(i, M); }); I.castShadow = true; I.receiveShadow = true; I.name = n; I.computeBoundingSphere(); G.add(I); return I; };
  // lámparas ámbar que se encienden una tras otra: cuatro turnos con su material
  const corre = (P, y) => { const m = [0, 1, 2, 3].map(() => brilla(0x5a3a06)), gl = geo(new THREE.SphereGeometry(0.055, 10, 8)), H = []; P.forEach(([u, der], i) => { const p = en(u, der, y), k = i % 4; const o = malla(gl, m[k], G, 'lampara'); o.position.copy(p); const s = destello(0xffa010, 1.1); s.position.copy(p); s.material.opacity = 0; H.push([s, k]); G.add(s); });
    L.push(() => { const f = (reloj() * 1.6) % 1 * 4; for (let k = 0; k < 4; k++) m[k].color.set(Math.floor(f) === k ? 0xffb52a : 0x4a3006); for (const [s, k] of H) s.material.opacity = Math.floor(f) === k ? 0.85 : 0; }); };
  // la luz V-2: cúpula que gira y destella
  const rotativo = (padre, x, y, z) => { const c = malla(geo(new THREE.CylinderGeometry(0.06, 0.07, 0.12, 16)), brilla(0xff9a10), padre, 'rotativo'), s = destello(0xff9a10, 1.4), b = malla(geo(new THREE.CylinderGeometry(0.08, 0.08, 0.03, 16)), T.mats.caja, padre); c.position.set(x, y + 0.08, z); b.position.set(x, y, z); s.position.set(x, y + 0.1, z); padre.add(s); const fase = Math.random(); L.push(() => { const k = Math.max(0, Math.cos((reloj() * 2.2 + fase) * 2 * Math.PI)) ** 4; c.material.color.setRGB(1, 0.36 + 0.3 * k, 0.03 + 0.2 * k); s.material.opacity = 0.12 + 0.88 * k; s.scale.setScalar(0.6 + 1.5 * k); }); };

  const HAZ = {
    conos(q) { const P = siembra(q.pts, q.cada || 8); repite(cono(), T.mats.cono, P, 0, 'conos'); if (q.luz) corre(P, 0.84); },
    balizas(q) {
      const k = 'baliza-' + (q.color || 'rojo'), t = T.lienzo(64, 256, (c, w, h) => { c.fillStyle = q.color === 'amarillo' ? '#f2c500' : '#f5f5f0'; c.fillRect(0, 0, w, h); c.fillStyle = q.color === 'amarillo' ? '#101010' : '#cf151c'; for (let y = -40; y < h + 40; y += 64) { c.beginPath(); c.moveTo(0, y + 36); c.lineTo(w, y); c.lineTo(w, y + 32); c.lineTo(0, y + 68); c.fill(); } });
      T.mat(k, () => T.std(0xffffff, { map: t, roughness: 0.45 })); const P = siembra(q.pts, q.cada || 12), b = geo(new THREE.BoxGeometry(0.03, 0.9, 0.24).translate(0, 0.62, 0)); repite(b, T.mats[k], P, 0, 'balizas'); repite(geo(new THREE.CylinderGeometry(0.17, 0.2, 0.14, 14).translate(0, 0.07, 0)), T.mats.caja, P, 0, 'balizas-pie'); if (q.luz) corre(P, 1.14);
    },
    barrera(q) {
      const P = siembra(q.pts, 2.02), a = Math.atan2(q.pts[1][1] - q.pts[0][1], q.pts[1][0] - q.pts[0][0]), Q = new THREE.Shape([[-0.24, 0], [0.24, 0], [0.22, 0.16], [0.1, 0.36], [0.08, 0.86], [-0.08, 0.86], [-0.1, 0.36], [-0.22, 0.16]].map(p => new THREE.Vector2(...p))), b = geo(new THREE.ExtrudeGeometry(Q, { depth: 1.98, bevelEnabled: false }).translate(0, 0, -0.99).rotateY(Math.PI / 2));
      T.mat('plastRojo', () => T.std(0xc8181c, { roughness: 0.5 })); T.mat('plastBlanco', () => T.std(0xeeeeea, { roughness: 0.5 })); for (const i of [0, 1]) repite(b, T.mats[i ? 'plastBlanco' : 'plastRojo'], P.filter((_, j) => j % 2 === i), -a, 'barrera'); if (q.luz) corre(P.filter((_, j) => j % 2 === 0), 0.94);
    },
    flecha(q) {
      const F = new THREE.Group(), sig = q.hacia === 'der' ? 1 : -1, y0 = q.alto ?? 0; F.name = 'flecha-luminosa'; const Q = taller(THREE, F); Q.mats.caja = T.mats.caja; Q.mats.galv = T.mats.galv; Q.mat('ambarPlaca', () => Q.std(0xe39a0c, { roughness: 0.5 }));
      Q.caja('ambarPlaca', 0, 1.0, 0, 0.05, 1.56, 2.16); Q.caja('caja', -0.03, 1.0, 0, 0.06, 1.44, 2.04); for (const z of [-0.8, 0.8]) Q.tubo('galv', [0.06, 0, z], [0.06, 1.75, z], 0.03, null, 8);
      if (q.en == null || q.remolque) { Q.caja('ambarPlaca', 0.6, -0.42, 0, 1.9, 0.16, 1.5); for (const z of [-0.85, 0.85]) Q.tubo('caja', [0.6, -0.68, z - 0.09], [0.6, -0.68, z + 0.09], 0.3, null, 20); Q.tubo('galv', [1.5, -0.45, 0], [2.6, -0.5, 0], 0.045, null, 8); for (const z of [-0.5, 0.5]) Q.tubo('galv', [0.1, -0.4, z], [0.1, 0.25, z], 0.05, null, 8); }
      Q.cierra(F, 'flecha-');
      // lámparas en el orden en que se encienden: el astil y la punta
      const P = [[[-0.78, 0]], [[-0.5, 0]], [[-0.22, 0]], [[0.06, 0], [0.02, 0.52], [0.02, -0.52]], [[0.34, 0], [0.24, 0.35], [0.24, -0.35]], [[0.7, 0], [0.47, 0.18], [0.47, -0.18]]], gl = geo(new THREE.CylinderGeometry(0.075, 0.075, 0.05, 16).rotateZ(Math.PI / 2)), M = [];
      P.forEach((l, i) => { const m = brilla(0x3a2404); M.push(m); for (const [h, v] of l) { const o = malla(gl, m, F, 'lampara-flecha'); o.position.set(-0.075, 1.0 + v, sig * h); } }); const s = destello(0xffa010, 3.4); s.position.set(-0.2, 1, 0); F.add(s);
      L.push(() => { const f = (reloj() * 0.62) % 1, n = f < 0.5 ? Math.floor(f / 0.5 * 6) + 1 : f < 0.8 ? 6 : 0; M.forEach((m, i) => m.color.set(i < n ? 0xffb21e : 0x3a2404)); s.material.opacity = 0.42 * n / 6; });
      if (q.en != null) { F.position.set(q.x ?? -1.75, y0 || 2.42, 0); const c = cuelga(q.en, F); L.push(() => c.busca()); } else { const p = en(q.u, q.der, 0.98); F.position.copy(p); F.rotation.y = rumbo(q.u) + (q.s === -1 ? Math.PI : 0); G.add(F); }
    },
    rotativo(q) { const F = new THREE.Group(); F.name = 'v2'; for (const z of q.z != null ? [].concat(q.z) : [0]) rotativo(F, q.x ?? 0, q.y ?? 1.5, z); const c = cuelga(q.en, F); L.push(() => c.busca()); },
    cartelon(q) { const F = new THREE.Group(), t = T.lienzo(1024, 256, (c, w, h) => { c.fillStyle = '#f2c500'; c.fillRect(0, 0, w, h); c.strokeStyle = '#111'; c.lineWidth = 12; c.strokeRect(10, 10, w - 20, h - 20); c.fillStyle = '#0c0c0c'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 116px Arial'; c.fillText(q.texto, w / 2, h / 2 + 6, w * 0.9); }), m = T.std(0xffffff, { map: t, roughness: 0.4, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.25 }); T.mats['cartelon' + q.texto] = m; for (const s of [1, -1]) { const o = malla(geo(new THREE.PlaneGeometry(1.5, 0.375)), m, F, 'cartelon'); o.position.set(s * 0.03, 0.22, 0); o.rotation.y = s * Math.PI / 2; } F.position.set(q.x ?? -0.2, q.y ?? 1.5, 0); const c = cuelga(q.en, F); L.push(() => c.busca()); },
    panel(q) {
      const s = q.s === -1 ? -1 : 1, W = q.ancho || (g.auto ? 7 : 5), H = q.altoPanel || 1.5, Y = 5.7, d0 = g.auto ? g.lat0 - 1.7 : -g.pavDer(q.u, -s) - 0.9, d1 = g.pavDer(q.u, s) + 1, a = en(q.u, s * d0), b = en(q.u, s * d1), h = rumbo(q.u), giro = h - s * Math.PI / 2, y = en(q.u, 0).y;
      for (const p of [a, b]) { T.tubo('galv', [p.x, y - 0.2, p.z], [p.x, y + Y + 1.7, p.z], 0.17, null, 14, 0.14); T.caja('hormigon', p.x, y + 0.1, p.z, 0.8, 0.35, 0.8, null, [0, h, 0]); }
      for (const k of [0.15, 1.35]) T.tubo('galv', [a.x, y + Y + k, a.z], [b.x, y + Y + k, b.z], 0.08); const n = Math.round(Math.abs(d1 - d0) / 1.3), pt = i => a.clone().lerp(b, i / n); for (let i = 0; i < n; i++) { const p = pt(i), r = pt(i + 1); T.tubo('galv', [p.x, y + Y + (i % 2 ? 1.35 : 0.15), p.z], [r.x, y + Y + (i % 2 ? 0.15 : 1.35), r.z], 0.035, null, 8); }
      const medio = en(q.u, s * (g.lat0 + g.N * g.w / 2)), hx = -s * Math.cos(h), hz = s * Math.sin(h), px = medio.x + hx * 0.42, pz = medio.z + hz * 0.42; T.caja('caja', px, y + Y + 0.75, pz, W + 0.24, H + 0.24, 0.5, null, [0, giro, 0]);
      const m = q.paginas.map(p => { const t = T.lienzo(1536, Math.round(1536 * H / W), (c, w, al) => pagina(c, w, al, p)), k = 'pag' + Object.keys(T.mats).length; return T.mats[k] = new THREE.MeshBasicMaterial({ map: t, toneMapped: false, color: B.setScalar(1.15).clone() }); }), o = malla(geo(new THREE.PlaneGeometry(W, H)), m[0], G, 'panel-variable'); o.position.set(px + hx * 0.262, y + Y + 0.75, pz + hz * 0.262); o.rotation.y = giro;
      if (m.length > 1) L.push(t => { o.material = m[Math.floor(t / (q.seg || 3)) % m.length]; });
    },
    cartel(q) {
      const s = q.s === -1 ? -1 : 1, lado = q.lado === 'izq' ? -1 : 1, W = q.ancho || 2.2, H = q.alto || 1.4, F = { amarillo: ['#f4c800', '#0c0c0c'], blanco: ['#f6f6f2', '#0c0c0c'], azul: ['#0a4fc4', '#f6f6f2'] }[q.fondo || 'amarillo'], d = lado > 0 ? g.pavDer(q.u, s) + (q.fuera ?? 0.6) + W / 2 : g.auto ? g.lat0 - g.arcenIzq - 0.2 : 0, p = en(q.u, s * d), giro = rumbo(q.u) - s * Math.PI / 2, C = new THREE.Group(), bajo = q.bajo ?? 1.5;
      C.position.copy(p); C.rotation.y = giro; G.add(C); const t = T.lienzo(1024, Math.round(1024 * H / W), (c, w, h) => { c.fillStyle = F[1]; c.fillRect(0, 0, w, h); c.fillStyle = F[0]; c.beginPath(); c.roundRect(10, 10, w - 20, h - 20, 26); c.fill(); let y0 = h * 0.08, al = h * 0.84; if (q.senal) { const l = h * 0.46; { const yy = y0; oficial(() => dibuja(c, q.senal.split(':')[0], w / 2 - l / 2, yy, l, l, { texto: q.senal.split(':')[1], obra: q.fondo !== 'blanco' }), q.senal); } al -= l + h * 0.02; y0 += l + h * 0.02; } const n = q.texto.length, k = Math.min(al / n, h * 0.3); c.fillStyle = F[1]; c.textAlign = 'center'; c.textBaseline = 'middle'; q.texto.forEach((x, i) => { c.font = `700 ${k * 0.78}px Arial`; c.fillText(x, w / 2, y0 + al / 2 + (i - (n - 1) / 2) * k, w * 0.9); }); }), k = 'cartel' + Object.keys(T.mats).length;
      T.mats[k] = T.std(0xffffff, { map: t, roughness: 0.45, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.05 }); const o = malla(geo(new THREE.PlaneGeometry(W, H)), T.mats[k], C, 'cartel'); o.position.set(0, bajo + H / 2, 0.04); const r = malla(o.geometry, T.mats.galv, C, 'cartel-dorso'); r.position.set(0, bajo + H / 2, 0.02); r.rotation.y = Math.PI; for (const x of [-W * 0.36, W * 0.36]) { const c = malla(geo(new THREE.CylinderGeometry(0.045, 0.045, bajo + H + 0.3, 12)), T.mats.galv, C, 'poste'); c.position.set(x, (bajo + H - 0.3) / 2, -0.03); }
    },
    senal(q) {      // con el dibujo y el tamaño oficiales (senales.js); 'R-301:80' lleva la cifra detrás de los dos puntos
      const s = q.s === -1 ? -1 : 1, lados = q.lado === 'dos' ? [1, -1] : [q.lado === 'izq' ? -1 : 1], h = rumbo(q.u) + (s < 0 ? Math.PI : 0), placas = q.tipos.map(x => { const [tipo, texto] = String(x).split(':'); return { tipo, texto, obra: !!q.obra }; });
      SE ||= creaSenales(THREE, { clase: g.auto ? 'autovia' : 'convencional', px: 512, aniso: 8 });
      for (const lado of lados) { const d = lado > 0 ? g.pavDer(q.u, s) + (q.fuera ?? 1.1) : g.auto ? Math.max(0.25, g.lat0 - g.arcenIzq - (q.fuera ?? 0.75)) : -g.pavDer(q.u, -s) - (q.fuera ?? 1.1), p = en(q.u, s * d); SE.pon({ x: p.x, z: p.z, y: p.y, hacia: [-Math.cos(h), -Math.sin(h)], placas, ...(q.bajo != null ? { bajo: q.bajo } : {}), ...(q.clase ? { clase: q.clase } : {}) }); }
    },
    galibo(q) {
      const s = q.s === -1 ? -1 : 1, d0 = g.auto ? g.lat0 - 1.6 : -0.3, d1 = g.pavDer(q.u, s) + 0.8, a = en(q.u, s * d0), b = en(q.u, s * d1), h = rumbo(q.u), Y = q.alto + 1.5, y = Math.min(a.y, b.y), giro = h - s * Math.PI / 2;
      T.mat('franjaRB', () => { const t = T.lienzo(1024, 64, (c, w, al) => { c.fillStyle = '#f4f4ee'; c.fillRect(0, 0, w, al); c.fillStyle = '#cf151c'; for (let x = -64; x < w + 64; x += 128) { c.beginPath(); c.moveTo(x, al); c.lineTo(x + 64, al); c.lineTo(x + 100, 0); c.lineTo(x + 36, 0); c.fill(); } }); return T.std(0xffffff, { map: t, roughness: 0.45 }); });
      T.tubo('galv', [b.x, y - 0.2, b.z], [b.x, y + Y + 0.1, b.z], 0.15, null, 14); T.tubo('galv', [a.x, y - 0.2, a.z], [a.x, y + Y + 0.1, a.z], 0.15, null, 14); T.tubo('galv', [a.x, y + Y, a.z], [b.x, y + Y, b.z], 0.11);
      const an = Math.abs(d1 - d0) - 0.9, C = new THREE.Group(); C.position.copy(a.clone().add(b).multiplyScalar(0.5)); C.position.y = y + Y; C.rotation.y = giro; G.add(C); const barra = malla(geo(new THREE.CylinderGeometry(0.11, 0.11, an, 16).rotateZ(Math.PI / 2)), T.mats.franjaRB, C, 'barra-galibo'); barra.position.y = q.alto - Y + 0.11; for (let x = -an / 2 + 0.4; x <= an / 2 - 0.3; x += (an - 0.8) / 4) { const l = malla(geo(new THREE.CylinderGeometry(0.018, 0.018, Y - q.alto - 0.2, 6)), T.mats.galv, C, 'cadena'); l.position.set(x, -(Y - q.alto - 0.2) / 2, 0); }
      const m = [brilla(0x4a3006), brilla(0x4a3006)], S = [], Ch = new THREE.Group(); Ch.position.copy(C.position); Ch.rotation.y = giro; G.add(Ch); [-an / 2 + 0.6, an / 2 - 0.6].forEach((x, i) => { const o = malla(geo(new THREE.SphereGeometry(0.15, 16, 12)), m[i], Ch, 'aviso-galibo'), sp = destello(0xffa010, 2.6); o.position.set(x, 0.35, 0.12); sp.position.set(x, 0.35, 0.2); Ch.add(sp); S.push(sp); });
      { const t = T.lienzo(1024, 200, (c, w, al) => { c.fillStyle = '#f4c800'; c.fillRect(0, 0, w, al); c.strokeStyle = '#111'; c.lineWidth = 10; c.strokeRect(8, 8, w - 16, al - 16); c.fillStyle = '#0c0c0c'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 116px Arial'; c.fillText(q.texto || 'ALTURA MÁX. ' + String(q.alto).replace('.', ',') + ' m', w / 2, al / 2 + 6, w * 0.93); }), k = 'cartelGalibo'; T.mat(k, () => T.std(0xffffff, { map: t, roughness: 0.45, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.12 })); const o = malla(geo(new THREE.PlaneGeometry(3.6, 0.7)), T.mats[k], Ch, 'cartel-galibo'); o.position.set(0, 0.52, 0.14); const r = malla(o.geometry, T.mats.galv, Ch); r.position.set(0, 0.52, 0.12); r.rotation.y = Math.PI; }
      const tG = q.golpe ? cuando(q.golpe) : Infinity, tA = q.aviso ? cuando(q.aviso) : 0; L.push(t => { const f = t >= tA ? (reloj() * 1.4) % 1 < 0.5 : null; [f === true, f === false].forEach((si, i) => { m[i].color.set(si ? 0xffb52a : 0x4a3006); S[i].material.opacity = si ? 0.95 : 0; }); const k = t - tG; C.rotation.x = k > 0 && k < 9 ? -0.95 * Math.exp(-k * 0.5) * Math.cos(k * 3.1) * Math.min(1, k * 5) : 0; });
    },
    puente(q) {
      const h = rumbo(q.u), an = q.ancho || 9, p = en(q.u, 0), D = Math.max(g.pavDer(q.u, 1), g.pavDer(q.u, -1)), W = 2 * D + 26, Y = q.alto; T.mat('petril', () => T.std(0x8f8c85, { roughness: 0.9 }));
      const caja = (k, du, y, lat, su, sy, sl) => { const c = en(q.u, -lat), x = c.x + Math.cos(h) * du, z = c.z - Math.sin(h) * du; T.caja(k, x, p.y + y, z, su, sy, sl, null, [0, h, 0]); };
      caja('hormigon', 0, Y + 0.55, 0, an, 1.1, W); for (const s of [-1, 1]) { caja('petril', s * (an / 2 - 0.12), Y + 1.55, 0, 0.24, 0.9, W); caja('hormigon', 0, Y / 2 - 0.2, s * (D + 1.6), an - 0.4, Y + 0.4, 1.4); }
      T.mat('talud', () => T.std(0x77804f, { roughness: 1 })); for (const s of [-1, 1]) { const z0 = s * (D + 2.2), z1 = s * (D + 15), P2 = (du, y, lat) => { const c = en(q.u, -lat); return [c.x + Math.cos(h) * du, p.y + y, c.z - Math.sin(h) * du]; }; const e = an / 2; for (const l of [1, -1]) { const F = [P2(l * e, -0.2, z0), P2(l * (e + 7), -0.2, z0 + s * 3), P2(l * (e + 7), -0.2, z1), P2(l * e, Y + 1.0, z1), P2(l * e, Y + 1.0, z0)], tri = (a, b, c) => { T.cuad('talud', [a, b, c, c]); T.cuad('talud', [c, b, a, a]); }; tri(F[0], F[1], F[4]); tri(F[1], F[2], F[3]); tri(F[1], F[3], F[4]); } }
      if (q.texto) { const t = T.lienzo(1024, 160, (c, w, al) => { c.fillStyle = '#f4c800'; c.fillRect(0, 0, w, al); for (let x = -80; x < w; x += 80) rel(c, [[x, al], [x + 40, al], [x + 80, 0], [x + 40, 0]], '#101010'); }), k = 'franjaPuente'; T.mat(k, () => T.std(0xffffff, { map: t, roughness: 0.5 })); for (const s of [1, -1]) { const o = malla(geo(new THREE.PlaneGeometry(2 * D, 0.42)), T.mats[k], G, 'franja-puente'), c = en(q.u, 0); o.position.set(c.x - s * Math.cos(h) * (an / 2 + 0.012), p.y + Y + 0.24, c.z + s * Math.sin(h) * (an / 2 + 0.012)); o.rotation.y = h - s * Math.PI / 2; } }
    },
    objeto(q) {
      const O = new THREE.Group(), Q = taller(THREE, O); O.position.copy(en(q.u, q.der)); O.rotation.y = rumbo(q.u) + (q.giro ?? 0.5); G.add(O); Q.mat('madera', () => Q.std(0xb0854e, { roughness: 0.85 })); Q.mat('goma', () => Q.std(0x141416, { roughness: 0.92 })); Q.mat('carton', () => Q.std(0xa97c4c, { roughness: 0.9 })); Q.mats.galv = T.mats.galv; const hm = q.tipo || 'palet';
      if (hm === 'palet') { for (let i = 0; i < 7; i++) Q.caja('madera', -0.51 + i * 0.17, 0.135, 0, 0.12, 0.022, 0.8); for (const z of [-0.36, 0, 0.36]) { Q.caja('madera', 0, 0.075, z, 1.2, 0.09, 0.09); Q.caja('madera', 0, 0.02, z, 1.2, 0.02, 0.1); } for (const [x, z, a] of [[1.1, 0.5, 0.4], [-0.9, -0.7, 1.1]]) Q.caja('madera', x, 0.02, z, 0.7, 0.022, 0.1, null, [0, a, 0]); }
      if (hm === 'cajas') for (const [x, z, l, a, y] of [[0, 0, 0.6, 0.2, 0.25], [0.75, 0.35, 0.5, 0.9, 0.2], [-0.6, 0.55, 0.45, 1.4, 0.18]]) Q.caja('carton', x, y, z, l, y * 2, l * 0.8, null, [0, a, 0]);
      if (hm === 'neumatico') { const m = malla(geo(new THREE.TorusGeometry(0.36, 0.13, 14, 30).rotateX(Math.PI / 2)), Q.mats.goma, O, 'neumatico'); m.position.y = 0.13; for (const [x, z, a] of [[0.9, 0.3, 0.3], [1.5, -0.4, 1.2], [-0.8, 0.5, 0.8]]) Q.caja('goma', x, 0.03, z, 0.55, 0.05, 0.16, null, [0.1, a, 0]); }
      if (hm === 'escalera') { for (const z of [-0.2, 0.2]) Q.caja('galv', 0, 0.05, z, 3, 0.07, 0.03); for (let i = 0; i < 10; i++) Q.tubo('galv', [-1.35 + i * 0.3, 0.05, -0.2], [-1.35 + i * 0.3, 0.05, 0.2], 0.015, null, 8); }
      Q.cierra(O, 'objeto-'); L.push(Object.assign(() => {}, { libera: Q.libera }));
    },
    hielo(q) {
      const F = [], n = 28, m = 6; for (let i = 0; i <= n; i++) { const f = i / n, on = 0.12 * Math.sin(f * 23) + 0.1 * Math.sin(f * 51 + 2), ap = Math.sin(Math.PI * lim(f * 6, 0, 0.5)) * Math.sin(Math.PI * lim((1 - f) * 6, 0, 0.5)), c = (q.der0 + q.der1) / 2, r = (q.der1 - q.der0) / 2; F.push(Array.from({ length: m + 1 }, (_, j) => { const p = en(q.u0 + (q.u1 - q.u0) * f, c + r * (j / m * 2 - 1) * (0.35 + 0.65 * ap) + on, 0.022); return [p.x, p.y, p.z]; })); }
      T.mat('hielo', () => new THREE.MeshPhysicalMaterial({ color: 0x9fb2bf, roughness: 0.03, metalness: 0, transparent: true, opacity: 0.26, clearcoat: 1, clearcoatRoughness: 0.02, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6, depthWrite: false, side: THREE.DoubleSide })); T.piel('hielo', F);
    },
    muroNieve(q) {
      const s = q.lado === -1 ? -1 : 1, F = [], n = Math.round((q.u1 - q.u0) / 1.5), H = q.alto || 0.7, az = (i, k) => { const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); }; for (let i = 0; i <= n; i++) { const u = q.u0 + (q.u1 - q.u0) * i / n, b = s * (g.pavDer(u, s) - (q.dentro ?? 0.5)), f = lim(Math.min(i, n - i) / 4, 0, 1); F.push([[0, 0], [0.25, 0.45], [0.7, 0.95], [1.2, 1], [1.9, 0.6], [2.8, 0]].map(([d0, y], j) => [d0 * (0.35 + 0.65 * Math.min(1, H / 0.6)), y]).map(([d, y], j) => { const p = en(u, b + s * (d + (j && j < 5 ? 0.34 * H ** 0.5 * (az(i, j) - 0.5) : 0)), -0.03 + H * f * y * (0.6 + 0.7 * az(i, j + 9))); return [p.x, p.y, p.z]; })); }
      T.mat('nieveMonton', () => T.std(0xdfe5ec, { roughness: 0.95, side: THREE.DoubleSide })); T.piel('nieveMonton', F, null, null, s > 0);
    },
    cota(q) { NIEVE_SUYA.cota = true; const h = rumbo(0), dx = Math.cos(h), dz = -Math.sin(h), o = en(0, 0), k = o.x * dx + o.z * dz; ponCota(dx, dz, k + q.u0, k + q.u1); },
    capa(q) { NIEVE_SUYA.capa = true; ponCapa(q.f); },
    limpia(q) {
      NIEVE_SUYA.limpio = true; const h = rumbo(0), dx = Math.cos(h), dz = -Math.sin(h), W = q.ancho || 3.1;
      // nieve que sale por la derecha de la cuchilla: puntos en arco, movidos en el sombreador
      const n = 260, gq = geo(new THREE.BufferGeometry()), S = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) S[i] = Math.random(); gq.setAttribute('position', new THREE.BufferAttribute(S, 3)); gq.boundingSphere = new THREE.Sphere(V3(0, 0, 0), 12);
      const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: { value: 0 }, uV: { value: 0 } }, vertexShader: 'uniform float uT; uniform float uV; varying float vA; void main(){ float e = fract( uT * ( 0.8 + 0.5 * position.y ) + position.x ); vec3 p = vec3( 3.0 - 0.9 * position.z - e * ( 1.2 + uV * 0.35 ), 0.35 + 0.5 * position.z + e * ( 2.6 + 1.6 * position.y ) - 3.4 * e * e, 0.7 + 0.8 * position.z + e * ( 2.6 + 2.2 * position.z ) ); vA = ( 1.0 - e ) * min( 1.0, uV * 0.25 ) * smoothstep( 0.0, 0.08, e ); vec4 v = modelViewMatrix * vec4( p, 1.0 ); gl_Position = projectionMatrix * v; gl_PointSize = ( 260.0 + 420.0 * e ) * ( 0.5 + position.y ) / max( 1.0, -v.z ); }', fragmentShader: 'varying float vA; void main(){ float r = length( gl_PointCoord - 0.5 ) * 2.0, a = ( 1.0 - smoothstep( 0.1, 1.0, r ) ) * vA * 0.42; if ( a < 0.01 ) discard; gl_FragColor = vec4( vec3( 0.9, 0.93, 0.97 ), a ); }' }); T.mats.chorro = m;
      const F = new THREE.Group(), P = new THREE.Points(gq, m); P.raycast = () => {}; P.name = 'nieve-que-echa'; P.frustumCulled = false; P.renderOrder = 6; F.add(P); const c = cuelga(q.en, F), a = actor(q.en); L.push(t => { c.busca(); const [u, der] = uDe(q.en, t), k = lim(Math.round(t / DT), 0, a.V.length - 1), lat = -der; m.uniforms.uT.value = reloj() % 1000; m.uniforms.uV.value = Math.abs(a.V[k]); ponLimpio(dx, dz, lat - W / 2, lat + W / 2, q.desde ?? -1e4, u + a.T.L / 2 - 0.6); });
    },
    cadenas(q) {
      const tC = q.tras ? cuando(q.tras) : 0, F = []; T.mat('cadena', () => T.std(0xb9bdc1, { roughness: 0.35, metalness: 0.9 })); let puesto = false;
      const c = { t: 0 }, monta = v => { const R = []; v.updateWorldMatrix(true, true); const inv = v.matrixWorld.clone().invert(); v.traverse(o => { if (!o.isMesh && !o.isGroup) return; if (!/^rueda/.test(o.name) || (o.parent && /^rueda/.test(o.parent.name))) return; const b = new THREE.Box3().setFromObject(o).applyMatrix4(inv), k = b.getCenter(V3()), s = b.getSize(V3()); if (k.x > 0.4 && s.y > 0.4 && s.y < 1.2) R.push({ o, k, r: Math.max(s.x, s.y) / 2, an: s.z, real: (() => { let p = o; while (p && p !== v) { if (p.name === 'maqueta') return 0; p = p.parent; } return 1; })() }); }); const real = R.filter(x => x.real); return real.length ? real : R; };
      L.push(t => { if (!puesto) { const e = raiz.parent, v = e && e.children.find(o => o.userData.actor === q.en && /^vehiculo/.test(o.name)); if (!v) return; const hay = monta(v); if (!hay.length || (!hay[0].real && ++c.t < 600)) return; puesto = true; for (const w of hay) { const piv = new THREE.Group(), gi = new THREE.Group(), Q = taller(THREE, gi), r = w.r + 0.012, z = Math.min(0.13, w.an / 2 * 0.95); Q.mats.cadena = T.mats.cadena; const n = 9; for (let i = 0; i < n; i++) { const a0 = i / n * 6.2832, a1 = (i + 0.5) / n * 6.2832, p = (a, zz, rr = r) => [Math.cos(a) * rr, Math.sin(a) * rr, zz]; Q.tubo('cadena', p(a0, -z), p(a1, z), 0.013, null, 6); Q.tubo('cadena', p(a1, z), p(a0 + 6.2832 / n, -z), 0.013, null, 6); for (const s of [-1, 1]) { Q.tubo('cadena', p(a0, s * z, r - 0.06), p(a1, s * z, r - 0.06), 0.011, null, 6); Q.tubo('cadena', p(a1, s * z, r - 0.06), p(a0 + 6.2832 / n, s * z, r - 0.06), 0.011, null, 6); Q.tubo('cadena', p(s > 0 ? a1 : a0, s * z), p(s > 0 ? a1 : a0, s * z, r - 0.06), 0.011, null, 6); } } Q.cierra(gi, 'cadena-'); piv.position.copy(w.k); piv.add(gi); piv.name = 'cadenas'; v.add(piv); colgados.push(piv); F.push([piv, gi, w.o, w.r, Q]); } }
        const a = actor(q.en), k = lim(Math.round(t / DT), 0, a.S.length - 1); for (const [piv, gi, o, r] of F) { piv.visible = t >= tC; gi.rotation.z = -a.S[k] / r; const pv = o.parent; piv.rotation.y = pv && Math.abs(pv.rotation.y) < 0.8 ? pv.rotation.y : 0; } });
    },
    pasajeros(q) {
      const F = new THREE.Group(); F.name = 'pasajeros'; const c = cuelga(q.en, F); let hecho = false; L.push(() => { const v = c.busca(); if (!v) return; const co = v.children.find(o => o.name === 'conductor') || v.children.flatMap(o => o.children).find(o => o.name === 'conductor'); if (!co) return; if (!hecho) { hecho = true; for (const s of q.sitios || ['del']) { const p = co.clone(); p.name = 'pasajero'; p.visible = true; p.position.z = s === 'trasIzq' ? co.position.z : -co.position.z; if (/^tras/.test(s)) p.position.x -= 0.82; F.add(p); } } F.visible = co.visible; });
    },
    distintivo(q) {      // V-15: persona con movilidad reducida, pegado en la trasera (el sitio exacto se busca con un rayo, que cada modelo es distinto)
      const chapa = (v, no) => { const M = [], baja = o => { if (o === no || !o.visible) return; if (o.isMesh && !/luz|halo/i.test(o.name)) M.push(o); for (const h of o.children) baja(h); }; baja(v); return M; };
      const F = new THREE.Group(), t = T.lienzo(256, 256, (c, w) => { c.fillStyle = '#0b4db3'; c.fillRect(0, 0, w, w); const B = '#f6f6f2'; cir(c, 112, 48, 19, B); lin(c, [[112, 74], [114, 140], [168, 140], [192, 204]], B, 18); lin(c, [[113, 102], [160, 102]], B, 14); c.beginPath(); c.arc(114, 168, 48, -2.6 + Math.PI * 2, 0.35 + Math.PI * 2, true); c.strokeStyle = B; c.lineWidth = 15; c.stroke(); });
      T.mat('v15', () => T.std(0xffffff, { map: t, roughness: 0.4, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.15, side: THREE.DoubleSide })); const o = malla(geo(new THREE.PlaneGeometry(0.26, 0.26)), T.mats.v15, F, 'V-15'); o.castShadow = false; o.position.set(-2.25, 0.85, 0.45); o.rotation.y = -Math.PI / 2; const c = cuelga(q.en, F); let n = 0;
      L.push(() => { const v = c.busca(); if (!v || ++n % 40 || n > 1300) return; const m = v.matrixWorld, a = V3(-4, 0.98, 0.42).applyMatrix4(m), d = V3(1, 0, 0).transformDirection(m), h = new THREE.Raycaster(a, d, 0, 4).intersectObjects(chapa(v, F), false)[0]; if (h) o.position.x = -4 + h.distance - 0.025; });
    },
    balizasLuz(q) {
      const P = siembra([[q.u0, -q.lat], [q.u1, -q.lat]], q.cada || 9), m = brilla(0x222222), I = repite(geo(new THREE.CylinderGeometry(0.11, 0.13, 0.035, 16).translate(0, 0.022, 0)), m, P, 0, 'balizas-luz'), H = P.map(([u, d]) => { const s = destello(0xffffff, 1.3); s.position.copy(en(u, d, 0.06)); G.add(s); return s; }); I.castShadow = false; const mh = H[0].material; H.forEach(s => { s.material = mh; });
      const F = q.fases.map(f => ({ t: f.tras ? cuando(f.tras) : f.t || 0, color: f.color })).sort((a, b) => a.t - b.t), C = { verde: 0x1dff6a, ambar: 0xffa61a }; L.push(t => { let f = F[0]; for (const x of F) if (t >= x.t) f = x; const c = f && f.color ? C[f.color] : null; m.color.set(c ?? 0x3a3d40); mh.color.set(c ?? 0); mh.opacity = c ? 0.9 : 0; });
    },
    cierre(q) {
      const a = en(q.u, q.der1), b = en(q.u, q.der0), y = a.y; T.mat('franjaCierre', () => { const t = T.lienzo(1024, 64, (c, w, al) => { c.fillStyle = '#f4f4ee'; c.fillRect(0, 0, w, al); c.fillStyle = '#cf151c'; for (let x = 0; x < w; x += 128) c.fillRect(x, 0, 64, al); }); return T.std(0xffffff, { map: t, roughness: 0.45 }); });
      T.caja('galv', a.x, y + 0.55, a.z, 0.4, 1.1, 0.4, null, [0, rumbo(q.u), 0]); const l = a.distanceTo(b), o = malla(geo(new THREE.BoxGeometry(l, 0.16, 0.06)), T.mats.franjaCierre, G, 'barrera-puerto'); o.position.copy(a.clone().add(b).multiplyScalar(0.5)); o.position.y = y + 0.98; o.rotation.y = Math.atan2(-(b.z - a.z), b.x - a.x); T.tubo('galv', [b.x, y - 0.1, b.z], [b.x, y + 0.95, b.z], 0.05, null, 10); corre([[q.u, q.der0 + 0.4], [q.u, (q.der0 + q.der1) / 2], [q.u, q.der1 - 0.6]], 1.14);
      const C = new THREE.Group(); C.position.copy(a.clone().add(b).multiplyScalar(0.5)); C.position.y = y; C.rotation.y = rumbo(q.u) - Math.PI / 2; G.add(C); const t = T.lienzo(512, 512, (c, w, h) => oficial(() => dibuja(c, 'R-100', 0, 0, w, h), 'R-100')), k = 'cierreR100'; T.mat(k, () => T.std(0xffffff, { map: t, alphaTest: 0.5, roughness: 0.45, side: THREE.DoubleSide })); const r = malla(geo(new THREE.PlaneGeometry(0.9, 0.9)), T.mats[k], C, 'placa:R-100'); r.position.set(0, 0.98, 0.06);
    },
  };
  for (const q of lista) { if (!HAZ[q.que]) { console.warn('piezas_autopista: no existe', q.que); continue; } HAZ[q.que](q); }
  T.cierra(G, 'vial-'); if (SE) SE.cierra(G);
  const ponTiempo = t => { for (const f of L) f(t); };
  return { grupo: G, ponTiempo, libera() { for (const f of L) if (f.libera) f.libera(); for (const c of colgados) c.removeFromParent(); if (NIEVE_SUYA.cota) { ponCota(); NIEVE_SUYA.cota = false; } if (NIEVE_SUYA.capa) { ponCapa(1); NIEVE_SUYA.capa = false; } if (NIEVE_SUYA.limpio) { ponLimpio(); NIEVE_SUYA.limpio = false; } T.libera(); } };
}

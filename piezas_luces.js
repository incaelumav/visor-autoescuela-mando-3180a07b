// piezas_luces.js — luces y marcas de la segunda tanda del temario que no dibujan los suelos. Las llama piezas_temario.js.
//   montaPortico   pórtico con semáforos de carril (cuadrados): Reglamento General de Circulación, anexo I, 4.3: aspa roja, flecha verde hacia
//                  abajo y flecha amarilla oblicua hacia el carril al que hay que irse.
//   montaFlecha    flecha verde de giro junto al semáforo de un brazo del cruce (sim.g.flechaVerde, cruces.js): anexo I, 4.2.g.
//   montaCebra     paso de peatones pintado en un brazo de la glorieta, con sus señales S-13 (sim.g.cebra, sim.js): marca M-4.3.
// Medidas del pórtico, de las cajas y de las flechas: orientativas, elegidas para que se vean bien; no salen de ninguna norma.
import { taller } from './piezas_util.js?v=ad0ccd16cc';
import { calculaCruce } from './suelo_cruce.js?v=ad0ccd16cc';      // el sitio del semáforo es el mismo que usa suelo.js

// símbolo de luz pintado en una textura de 256 × 256: 'aspa' | 'verde' (hacia abajo) | 'der' | 'izq' (oblicua, hacia abajo) | 'giroDer' | 'giroIzq'
const COLOR = { aspa: '#ff2a1a', verde: '#1dff6a', der: '#ffc21a', izq: '#ffc21a', giroDer: '#1dff6a', giroIzq: '#1dff6a' }, GIRO = { verde: 0, der: -Math.PI / 4, izq: Math.PI / 4, giroDer: -Math.PI / 2, giroIzq: Math.PI / 2 };
function simbolo(c, w, que) {
  c.fillStyle = '#050607'; c.fillRect(0, 0, w, w); c.save(); c.translate(w / 2, w / 2); c.scale(w / 256, w / 256); c.strokeStyle = c.fillStyle = COLOR[que]; c.lineCap = 'round'; c.lineJoin = 'round'; c.lineWidth = 34;
  if (que === 'aspa') { c.beginPath(); c.moveTo(-74, -74); c.lineTo(74, 74); c.moveTo(74, -74); c.lineTo(-74, 74); c.stroke(); }
  else { c.rotate(GIRO[que]); c.beginPath(); c.moveTo(0, -88); c.lineTo(0, 70); c.moveTo(-62, 20); c.lineTo(0, 84); c.lineTo(62, 20); c.stroke(); }
  c.restore();
}
const luz = (T, THREE, que) => T.mat('luz-' + que, () => { const t = T.lienzo(256, 256, (c, w) => simbolo(c, w, que)); return T.std(0x0a0b0c, { map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 2.4, roughness: 0.4 }); });

// q: { u, s: 1 | -1, luces: { 1: 'verde', 2: 'verde', 3: 'der' } }  (carriles contados desde la derecha)
export function montaPortico(g, THREE, G, q) {
  const grupo = new THREE.Group(); grupo.name = 'portico-carriles'; G.add(grupo); const T = taller(THREE, grupo), s = q.s === -1 ? -1 : 1, ALTO = 6.1, A = g.altura ? g.alturaEn : () => 0;
  T.mat('acero', () => T.std(0x8e959a, { roughness: 0.45, metalness: 0.7 })); T.mat('caja', () => T.std(0x101214, { roughness: 0.6 }));
  const en = der => { const p = g.xy(q.u, -s * der); return [p[0], -p[1], p[2]]; }, d0 = g.lat0 ? g.lat0 - 1.6 : -g.pavDer(q.u, -s) - 0.9, d1 = g.pavDer(q.u, s) + 0.9, a = en(d0), b = en(d1), h = a[2], base = A(...g.xy(q.u, 0).slice(0, 2)) || 0;
  for (const p of [a, b]) { T.tubo('acero', [p[0], base - 0.2, p[1]], [p[0], base + ALTO + 0.9, p[1]], 0.13, null, 14, 0.11); T.caja('acero', p[0], base + 0.02, p[1], 0.5, 0.06, 0.5, null, [0, h, 0]); }
  for (const y of [ALTO + 0.1, ALTO + 0.8]) T.tubo('acero', [a[0], base + y, a[1]], [b[0], base + y, b[1]], 0.06); const n = Math.max(4, Math.round(Math.abs(d1 - d0) / 1.1));
  for (let i = 0; i < n; i++) { const p = en(d0 + (d1 - d0) * i / n), r = en(d0 + (d1 - d0) * (i + 1) / n); T.tubo('acero', [p[0], base + ALTO + (i % 2 ? 0.8 : 0.1), p[1]], [r[0], base + ALTO + (i % 2 ? 0.1 : 0.8), r[1]], 0.028, null, 8); }
  const parpadea = [];
  for (const k in q.luces) {
    const p = en(g.der(+k, q.u, s)), giro = h - s * Math.PI / 2, atras = [-Math.cos(h) * s, Math.sin(h) * s];
    T.caja('caja', p[0] + atras[0] * 0.1, base + ALTO + 0.42, p[1] + atras[1] * 0.1, 1.1, 1.1, 0.2, null, [0, giro, 0]);
    const geo = new THREE.PlaneGeometry(0.96, 0.96); T.geos.push(geo); const m = new THREE.Mesh(geo, luz(T, THREE, q.luces[k])); m.position.set(p[0] + atras[0] * 0.215, base + ALTO + 0.42, p[1] + atras[1] * 0.215); m.rotation.y = giro; m.name = 'luz-carril-' + k; grupo.add(m);
    if (q.luces[k] === 'der' || q.luces[k] === 'izq') parpadea.push(m.material);
  }
  T.cierra(grupo, 'portico-');
  return { grupo, ponTiempo(t) { for (const m of parpadea) m.emissiveIntensity = t % 1 < 0.6 ? 2.6 : 0.08; }, libera: T.libera };
}

// Flecha verde de giro: una caja pegada a la derecha del semáforo del brazo, a la altura de la luz verde. La posición del poste es la de suelo.js.
export function montaFlecha(g, THREE, G) {
  const grupo = new THREE.Group(); grupo.name = 'flecha-verde'; G.add(grupo); const T = taller(THREE, grupo), L = [], B = calculaCruce(g); T.mat('caja', () => T.std(0x0e1411, { roughness: 0.6 }));
  for (const f of g.flechasVerdes) {
    const q = f.brazo, c = Math.cos(q * Math.PI / 2), s = Math.sin(q * Math.PI / 2), [px, py] = B.poste(q, 0.5), a = px * c + py * s, b = py * c - px * s, gira = (x, y) => [x * c - y * s, x * s + y * c], y = 0.14 + 2.74, giro = Math.atan2(c, -s), que = f.gira === 'izq' ? 'giroIzq' : 'giroDer';
    const lado = f.gira === 'izq' ? -0.36 : 0.36, p = gira(a + 0.17, b + lado), l = gira(a + 0.17 + 0.128, b + lado);      // b crece hacia la derecha de quien llega
    T.caja('caja', p[0], y, -p[1], 0.36, 0.36, 0.24, null, [0, giro, 0]);
    const geo = new THREE.CircleGeometry(0.15, 28); T.geos.push(geo); const m = new THREE.Mesh(geo, luz(T, THREE, que)); m.position.set(l[0], y, -l[1]); m.rotation.y = giro; m.name = 'flecha-verde-' + q; grupo.add(m); L.push([f, m.material]);
  }
  T.cierra(grupo, 'flecha-');
  return { grupo, ponTiempo(t) { for (const [f, m] of L) m.emissiveIntensity = g.flechaVerde(f.brazo, f.gira, t) ? 3 : 0.02; }, libera: T.libera };
}

export function montaCebra(g, THREE, G) {
  const grupo = new THREE.Group(); grupo.name = 'cebra-glorieta'; G.add(grupo); const T = taller(THREE, grupo), Z = g.cebra, c = Math.cos(Z.brazo * Math.PI / 2), s = Math.sin(Z.brazo * Math.PI / 2), en = (a, b) => [a * c - b * s, a * s + b * c];
  T.mat('pintura', () => T.std(0xe9e9e4, { roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); T.mat('paso', () => T.std(0x8f8c86, { roughness: 0.9 }));
  const plano = (k, a0, a1, b0, b1, y) => T.cuad(k, [[a0, b0], [a1, b0], [a1, b1], [a0, b1]].map(p => { const q = en(...p); return [q[0], y, -q[1]]; }));
  for (const lado of [1, -1]) for (let b = g.med + 0.35; b + 0.5 <= Z.borde - 0.1; b += 1) plano('pintura', Z.r - Z.ancho / 2, Z.r + Z.ancho / 2, ...(lado > 0 ? [b, b + 0.5] : [-b - 0.5, -b]), 0.012);
  const p0 = en(Z.r, 0); T.caja('paso', p0[0], 0.075, -p0[1], Z.ancho, 0.16, (g.med - 0.3) * 2 + 0.06, null, [0, Z.brazo * Math.PI / 2, 0]);      // refugio: el trozo de isleta por el que se cruza, enlosado
  T.cierra(grupo, 'cebra-'); const S = new THREE.Group(); S.name = 'senales-cebra'; grupo.add(S);
  // S-13 a la derecha de los que salen de la glorieta y de los que llegan
  for (const [a, b, mira] of [[Z.r - Z.ancho / 2 - 0.5, -(Z.borde + 1), Math.PI], [Z.r + Z.ancho / 2 + 0.5, Z.borde + 1, 0]]) { const p = en(a, b); T.placa(S, { x: p[0], y: 0.1, z: -p[1], giro: Z.brazo * Math.PI / 2 + mira + Math.PI / 2, placas: [{ tipo: 'S-13' }] }); }
  return { grupo, ponTiempo() {}, libera: T.libera };
}

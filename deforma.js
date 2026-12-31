// deforma.js — lo que se ve en un vehículo tras el golpe: la chapa hundida, el balanceo, la caída de quien va a pie o en dos ruedas y el vuelco.
// Es un DIBUJO para que se vea dónde y cuánto, no un cálculo de deformación real.
//
//   ponDanos(o, id, t, sim, G, { ver, simN })   deja el vehículo o (el de app.js: { v: { grupo }, cargado }) como está en el instante t. Hay que
//     llamarla en cada imagen DESPUÉS de colocar el grupo y de ponRuedas(). Devuelve true si ha cambiado la chapa (para rehacer sombras).
//   abolla(grupo, mellas) / ponAbolladura(lista, k) / liberaAbolladura(lista)   la chapa sola.
//
// Una mella (las hace tras_golpe.js; si la escena no lleva, sale una de la ficha G): { px, pz: punto de la cara; nx, nz: hacia dentro; tx, tz:
// arrastre de lado; ancho: metros de cara que tocan; hondo: metros que se hunde; t0, t1: mientras se aplasta; poste; techo }. En el marco del
// vehículo: x delante, y arriba, z a su derecha.
// La cara se aplasta como un acordeón: lo de delante se hunde entero y se va repartiendo hasta «largo» metros más adentro. Los modelos con pocos
// triángulos (la furgoneta) se parten antes en trozos pequeños, solo en la zona del golpe: si no, la chapa plana no tiene por dónde doblarse.
// Cada malla tocada guarda la geometría entera y la hundida, así que rebobinar deja el vehículo como nuevo.
import * as THREE from 'three';

const lim = (x, a, b) => Math.max(a, Math.min(b, x)), suave = x => { x = lim(x, 0, 1); return x * x * (3 - 2 * x); };
// ruido suave (sin saltos entre puntos vecinos: si no, la chapa sale a mechones), siempre el mismo en el mismo sitio
const azar = (i, j, k) => { const s = Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453; return (s - Math.floor(s)) * 2 - 1; };
function ruido(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), u = suave(x - i), v = suave(y - j), w = suave(z - k), m = (a, b, q) => a + (b - a) * q;
  return m(m(m(azar(i, j, k), azar(i + 1, j, k), u), m(azar(i, j + 1, k), azar(i + 1, j + 1, k), u), v), m(m(azar(i, j, k + 1), azar(i + 1, j, k + 1), u), m(azar(i, j + 1, k + 1), azar(i + 1, j + 1, k + 1), u), v), w);
}
// Cuánto se mueve el punto (x, y, z) con la mella M entera. alto: altura del vehículo. Deja el resultado en D.
const D = [0, 0, 0];
function campo(M, x, y, z, alto) {
  D[0] = D[1] = D[2] = 0; const H = M.hondo, lat = -M.nz * (x - M.px) + M.nx * (z - M.pz);
  const bl = lim((Math.abs(lat) - M.ancho / 2) / (M.poste ? 0.42 : 0.5), 0, 1), wl = 1 - suave(bl);
  if (wl <= 0) return 0;
  if (M.techo) {                                   // el techo baja, más por el lado que da en el suelo
    const w = wl * suave((y - 0.62 * alto) / (0.36 * alto)) * (0.45 + 0.55 * suave(0.5 + (z * Math.sign(M.pz || 1)) / 1.4)), n = ruido(x * 3.2, y * 3, z * 3.2);
    D[1] = -H * w * (1 + 0.45 * n); D[2] = -Math.sign(M.pz || 1) * H * 0.55 * w; return Math.abs(D[1]);
  }
  const s = Math.max(0, (x - M.px) * M.nx + (z - M.pz) * M.nz), R = largoDe(M); if (s >= R) return 0;
  const f = 1 - s / R, wy = y < 0.95 ? 1 : 1 - 0.75 * suave((y - 0.95) / 0.75), h = H * f * wl * wy, a = Math.min(H, 0.45);
  const n1 = ruido(x * 3.4, y * 3.4, z * 3.4), n2 = ruido(x * 3.4 + 40, y * 3.4, z * 3.4),      // (arrugas de más de un palmo: con otras más finas, las molduras y la chapa de debajo se cruzaban)
    n3 = ruido(x * 3 + 9, y * 3, z * 3), pl = Math.sin((s / R) * 9 + n3 * 2), g = wl * wy * Math.min(1, f * 2.2) * a;      // pliegues del acordeón
  const hd = h + g * (0.16 * n1 + 0.1 * pl);
  D[0] = M.nx * hd + (M.tx || 0) * h - M.nz * g * 0.16 * n2; D[2] = M.nz * hd + (M.tz || 0) * h + M.nx * g * 0.16 * n2;
  D[1] = g * (0.12 * n3 + (y > 0.55 && M.nx ? 0.3 * Math.sin(Math.PI * Math.min(1, s / R)) : 0));      // el capó se levanta por el medio
  if (y + D[1] < 0.03) D[1] = Math.max(D[1], 0.03 - y);
  return Math.hypot(D[0], D[1], D[2]);
}

// ¿Le llega la mella M a ese punto? (lo mismo que campo, sin calcular cuánto)
const largoDe = M => Math.max(M.hondo * 1.75 + 0.35, 0.6);
function llegaA(M, x, y, z, alto) {
  if (Math.abs(-M.nz * (x - M.px) + M.nx * (z - M.pz)) > M.ancho / 2 + (M.poste ? 0.4 : 0.47)) return false;
  return M.techo ? y > 0.64 * alto : (x - M.px) * M.nx + (z - M.pz) * M.nz < largoDe(M) * 0.97;
}

// Parte los triángulos grandes de la zona del golpe por la mitad de sus lados largos. Un lado se parte según su largo y dónde está, así que los
// dos triángulos que lo comparten lo parten igual y no se abren rendijas. Devuelve una geometría nueva (con índice y los mismos grupos).
const LADO = 0.1;
// Es un generador: devuelve el control cada pocos miles de pasos, para que ninguna pieza grande dé un tirón (yield no pide nada: solo deja parar).
const TROZO = 1500;
// lista de números que crece sin dejar basura en la memoria (con listas normales, el navegador se paraba de vez en cuando 0,1 s a limpiarla)
class Fila { constructor(Tipo, n) { this.a = new Tipo(Math.max(64, n)); this.n = 0; } cabe(n) { if (n > this.a.length) { const b = new this.a.constructor(Math.max(n, this.a.length * 2)); b.set(this.a.subarray(0, this.n)); this.a = b; } } push(...v) { this.cabe(this.n + v.length); for (let i = 0; i < v.length; i++) this.a[this.n++] = v[i]; } }
function* afina(g0, m, cerca, tope) {
  const A = [];
  for (const n of Object.keys(g0.attributes)) { const a = g0.attributes[n], k = a.itemSize, f = new Fila(Float32Array, a.count * k * 1.5 | 0), d = f.a; for (let i = 0; i < a.count; i++) { for (let j = 0; j < k; j++) d[i * k + j] = a.getComponent(i, j); if (i % (2 * TROZO) === 0) yield; } f.n = a.count * k; A.push({ n, k, f }); }
  let cuenta = g0.attributes.position.count, idx = g0.index ? g0.index.array : Uint32Array.from({ length: cuenta }, (_, i) => i);
  let grupos = g0.groups.length ? g0.groups.map(q => ({ ...q })) : null; const VF = new Fila(Float32Array, cuenta * 6), q = new THREE.Vector3(), pf = A.find(a => a.n === 'position').f;
  const punto = i => { VF.cabe(i * 4 + 4); VF.n = i * 4 + 4; const V = VF.a, pos = pf.a; q.set(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]).applyMatrix4(m); V[i * 4] = q.x; V[i * 4 + 1] = q.y; V[i * 4 + 2] = q.z; V[i * 4 + 3] = cerca(q.x, q.y, q.z) ? 1 : 0; };
  for (let i = 0; i < cuenta; i++) { punto(i); if (i % TROZO === 0) yield; }
  for (let ronda = 0; ronda < 5; ronda++) {
    const nT = idx.length / 3; let cab = 1024; while (cab < nT * 2) cab *= 2; const cA = new Uint32Array(cab), cB = new Uint32Array(cab), cI = new Uint32Array(cab), sale = new Fila(Uint32Array, idx.length * 1.3 | 0), nuevos = [];      // cA, cB → cI: el punto medio de cada lado ya partido
    let usados = 0; let hay = false;
    const parte = (a, b) => {
      const V = VF.a, dx = V[a * 4] - V[b * 4], dy = V[a * 4 + 1] - V[b * 4 + 1], dz = V[a * 4 + 2] - V[b * 4 + 2]; if (dx * dx + dy * dy + dz * dz < LADO * LADO) return -1;
      if (!V[a * 4 + 3] && !V[b * 4 + 3] && ![0.25, 0.5, 0.75].some(k => cerca(V[a * 4] - dx * k, V[a * 4 + 1] - dy * k, V[a * 4 + 2] - dz * k))) return -1;
      if (a > b) { const x = a; a = b; b = x; } let h = (Math.imul(a, 73856093) ^ Math.imul(b, 19349663)) >>> 0 & cab - 1; while (cI[h]) { if (cA[h] === a && cB[h] === b) return cI[h] - 1; h = h + 1 & cab - 1; }
      if (usados++ > cab * 0.9) return -1; let i;
      i = cuenta++; for (const t of A) { t.f.cabe((i + 1) * t.k); t.f.n = (i + 1) * t.k; const d = t.f.a; for (let j = 0; j < t.k; j++) d[i * t.k + j] = (d[a * t.k + j] + d[b * t.k + j]) / 2; } punto(i); cA[h] = a; cB[h] = b; cI[h] = i + 1; return i;
    };
    const tri = (i) => {
      const a = idx[i], b = idx[i + 1], c = idx[i + 2], ab = parte(a, b), bc = parte(b, c), ca = parte(c, a), n = (ab >= 0) + (bc >= 0) + (ca >= 0);
      if (!n) { sale.push(a, b, c); return; } hay = true;
      if (n === 3) sale.push(a, ab, ca, ab, b, bc, ca, bc, c, ab, bc, ca);
      else if (n === 1) { if (ab >= 0) sale.push(a, ab, c, ab, b, c); else if (bc >= 0) sale.push(a, b, bc, a, bc, c); else sale.push(a, b, ca, ca, b, c); }
      else if (ab < 0) sale.push(c, ca, bc, ca, a, b, ca, b, bc); else if (bc < 0) sale.push(a, ab, ca, ab, b, c, ab, c, ca); else sale.push(b, bc, ab, bc, c, a, bc, a, ab);
    };
    if (grupos) for (const r of grupos) { const i0 = sale.n; for (let i = r.start; i + 2 < Math.min(idx.length, r.start + r.count); i += 3) { tri(i); if (i % (3 * TROZO) === 0) yield; } nuevos.push({ start: i0, count: sale.n - i0, materialIndex: r.materialIndex }); }
    else { const fin = Math.min(idx.length, g0.drawRange.start + g0.drawRange.count); for (let i = g0.drawRange.start; i + 2 < fin; i += 3) { tri(i); if (i % (3 * TROZO) === 0) yield; } }
    if (!hay) break; idx = sale.a.subarray(0, sale.n); if (grupos) grupos = nuevos; if (idx.length / 3 > tope) break;
  }
  const g = new THREE.BufferGeometry(); for (const t of A) { yield; g.setAttribute(t.n, new THREE.BufferAttribute(t.f.a.slice(0, cuenta * t.k), t.k)); }
  g.setIndex(cuenta > 65535 ? new THREE.BufferAttribute(new Uint32Array(idx), 1) : new THREE.BufferAttribute(new Uint16Array(idx), 1)); if (grupos) for (const r of grupos) g.addGroup(r.start, r.count, r.materialIndex);
  return { g, V: VF.a };
}

// Molduras, rejillas y faros van a un dedo de la chapa pintada, por encima o por debajo, y al arrugarse se cruzaban con ella (dientes negros en el
// parachoques, manchas en el capó). separa(x, y, z, nx, ny, nz) → cuánto hay que apartar ese punto a lo largo de su normal para que no pase: mira si
// hay chapa muy cerca por un lado o por el otro. chapa: triángulos (9 números cada uno) en el marco del vehículo, repartidos en casillas.
const CASILLA = 0.12;
function* capas(piezas, cercaDe) {
  const tri = new Fila(Float32Array, 30000), donde = new Map(), m = new THREE.Matrix4(), q = new THREE.Vector3(), t = new Float32Array(9), clave = (i, j, k) => (i + 128) * 65536 + (j + 128) * 256 + k + 128;
  for (const { o, g, mo } of piezas) {
    if (o.name !== 'pintura') continue; m.copy(mo); const p = g.attributes.position, ix = g.index, n = ix ? ix.count : p.count;
    for (let i = 0; i + 2 < n; i += 3) {
      if (i % (3 * TROZO) === 0) yield; for (let j = 0; j < 3; j++) { q.fromBufferAttribute(p, ix ? ix.getX(i + j) : i + j).applyMatrix4(m); t[j * 3] = q.x; t[j * 3 + 1] = q.y; t[j * 3 + 2] = q.z; }
      if (!cercaDe(t[0], t[1], t[2]) && !cercaDe(t[3], t[4], t[5]) && !cercaDe(t[6], t[7], t[8]) && !cercaDe((t[0] + t[3] + t[6]) / 3, (t[1] + t[4] + t[7]) / 3, (t[2] + t[5] + t[8]) / 3)) continue;
      const a = [], b = []; for (let j = 0; j < 3; j++) { a[j] = Math.floor(Math.min(t[j], t[j + 3], t[j + 6]) / CASILLA); b[j] = Math.floor(Math.max(t[j], t[j + 3], t[j + 6]) / CASILLA); } if ((b[0] - a[0] + 1) * (b[1] - a[1] + 1) * (b[2] - a[2] + 1) > 600) continue;
      const id = tri.n / 9; tri.cabe(tri.n + 9); tri.a.set(t, tri.n); tri.n += 9;
      for (let x = a[0]; x <= b[0]; x++) for (let y = a[1]; y <= b[1]; y++) for (let z = a[2]; z <= b[2]; z++) { const c = clave(x, y, z), l = donde.get(c); if (l) l.push(id); else donde.set(c, [id]); }
    }
  }
  if (!tri.n) return null; const T = tri.a, C = v => Math.floor(v / CASILLA);
  const corta = (x, y, z, dx, dy, dz, max) => {      // distancia a la primera chapa en esa dirección (Möller-Trumbore), o max
    let d = max; const x1 = x + dx * max, y1 = y + dy * max, z1 = z + dz * max;
    for (let i = C(Math.min(x, x1)); i <= C(Math.max(x, x1)); i++) for (let j = C(Math.min(y, y1)); j <= C(Math.max(y, y1)); j++) for (let k = C(Math.min(z, z1)); k <= C(Math.max(z, z1)); k++) for (const id of donde.get(clave(i, j, k)) || []) {
      const a = id * 9, ux = T[a + 3] - T[a], uy = T[a + 4] - T[a + 1], uz = T[a + 5] - T[a + 2], vx = T[a + 6] - T[a], vy = T[a + 7] - T[a + 1], vz = T[a + 8] - T[a + 2], px = dy * vz - dz * vy, py = dz * vx - dx * vz, pz = dx * vy - dy * vx, D = ux * px + uy * py + uz * pz; if (Math.abs(D) < 1e-12) continue;
      const wx = x - T[a], wy = y - T[a + 1], wz = z - T[a + 2], u = (wx * px + wy * py + wz * pz) / D; if (u < 0 || u > 1) continue; const rx = wy * uz - wz * uy, ry = wz * ux - wx * uz, rz = wx * uy - wy * ux, v = (dx * rx + dy * ry + dz * rz) / D; if (v < 0 || u + v > 1) continue;
      const s = (vx * rx + vy * ry + vz * rz) / D; if (s > 1e-5 && s < d) d = s;
    }
    return d;
  };
  return (x, y, z, nx, ny, nz) => { const f = corta(x, y, z, nx, ny, nz, 0.06); return f < 0.06 ? -0.035 : corta(x, y, z, -nx, -ny, -nz, 0.035) < 0.035 ? 0.012 : 0; };
}

// Prepara la chapa hundida de un vehículo. Devuelve la lista de piezas tocadas, para ponAbolladura y liberaAbolladura.
export function abolla(grupo, mellas) { const lista = [], g = aRatos(grupo, mellas, lista); while (!g.next().done); return lista; }
// Lo mismo, pieza a pieza (generador): ponDanos lo reparte en varias imágenes para que no se note un tirón.
function* aRatos(grupo, mellas, lista) {
  grupo.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(grupo.matrixWorld).invert(), m = new THREE.Matrix4(), n3 = new THREE.Matrix3(), mi = new THREE.Matrix4(), q = new THREE.Vector3(), c = new THREE.Vector3(), piezas = [], enRueda = new Set(), mallas = []; let alto = 1;
  grupo.traverse(o => {
    if (o.name === 'rueda') o.traverse(x => enRueda.add(x));
    if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return; const g = o.userData.geoEntera || o.geometry;
    if (o.isSkinnedMesh || o.isInstancedMesh || o.userData.sinAbollar || g.attributes.position.count < 3 || Object.keys(g.morphAttributes).length) return; mallas.push([o, g, m.multiplyMatrices(inv, o.matrixWorld).clone()]);
  });
  for (const [o, g, mo] of mallas) {      // (la caja de cada pieza se mide una vez y queda guardada: de una en una, que las hay grandes)
    if (!g.boundingBox) { yield; g.computeBoundingBox(); }
    const b = g.boundingBox.clone().applyMatrix4(mo); if (!enRueda.has(o) && b.max.y < 5) alto = Math.max(alto, b.max.y); piezas.push({ o, g, b, mo });
  }
  // Las ruedas no se arrugan: se van un poco hacia dentro y la chapa que las rodea va con ellas; lo que venía detrás se amontona contra la goma, sin atravesarla.
  inv.copy(grupo.matrixWorld).invert(); const ruedas = [];
  for (const o of new Set([...enRueda].filter(x => x.name === 'rueda'))) {
    const caja = new THREE.Box3(), aqui = new THREE.Matrix4().copy(o.matrixWorld).invert(); o.traverse(x => { if (x.isMesh && x.geometry && !(x.parent && x.parent.name.startsWith('luz'))) { const g = x.geometry; if (!g.boundingBox) g.computeBoundingBox(); let rel = m.copy(x.matrixWorld); for (let y = x.parent; y && y !== o && y !== grupo; y = y.parent) if (Math.abs(y.rotation.z) > 1e-6) { const z = y.rotation.z; y.rotation.z = 0; y.updateMatrixWorld(true); rel = m.copy(x.matrixWorld); y.rotation.z = z; y.updateMatrixWorld(true); } caja.union(g.boundingBox.clone().applyMatrix4(rel.premultiply(aqui))); } });
    if (caja.isEmpty()) continue; const e = o.matrixWorld.getMaxScaleOnAxis() / grupo.matrixWorld.getMaxScaleOnAxis(), t = caja.getSize(new THREE.Vector3()).multiplyScalar(e); c.setFromMatrixPosition(o.matrixWorld).applyMatrix4(inv);
    const w = { o, x: c.x, y: c.y, z: c.z + (caja.min.z + caja.max.z) / 2 * e, R: Math.max(t.x, t.y) / 2, an: t.z / 2, s: Math.sign(c.z) || 1, mov: [] }; if (!(w.R > 0.12 && w.R < 1.2)) continue;
    let hay = false; for (const M of mellas) { campo(M, c.x - M.nx * 0.2, c.y, c.z, alto); const v = new THREE.Vector3(D[0], 0, D[2]); if (!M.nx) v.multiplyScalar(0.85); const tope = M.nx ? Math.max(0.13, M.hondo - (Math.abs(M.px - c.x) - w.R - 0.1)) : 0.2;      // en un golpe muy fuerte el morro no cabe delante de la rueda y se la lleva hacia la puerta
      if (v.length() > tope) v.setLength(tope); if (M.techo || v.length() < 0.01) w.mov.push(null); else { w.mov.push(v); hay = true; } } w.hay = hay; ruedas.push(w);
  }
  // cuánto le toca a un punto la vecindad de la rueda (de 0 a 1), a lo ancho: por fuera, siempre; hacia el centro del coche se acaba enseguida
  const aLoAncho = (r, z) => 1 - suave(((r.z - z) * r.s - r.an - 0.05) / 0.16);
  const conRueda = (j, x, y, z) => { for (const r of ruedas) { const d = Math.hypot(x - r.x, y - r.y) / r.R; if (d > 6) continue; const v = r.mov[j], tras = v && d > 0.01 ? Math.max(0, (x - r.x) * v.x) / (d * r.R * v.length()) : 0, a = (1 - suave((d - 1.14) / (0.72 + (v ? 0.9 * Math.max(0, v.length() - 0.13) / r.R * tras : 0)))) * aLoAncho(r, z); if (a <= 0) continue; D[0] += ((v ? v.x : 0) - D[0]) * a; D[1] *= 1 - a; D[2] += ((v ? v.z : 0) - D[2]) * a; } };
  const fueraDeRueda = (x, y, z, X, Y, Z, K) => {      // (x, y, z): donde estaba; (X, Y, Z): donde ha quedado. Deja en K lo que hay que apartarlo
    K[0] = K[1] = 0; for (const r of ruedas) {
      const r0 = Math.hypot(x - r.x, y - r.y); if (r0 < r.R * 1.0 || r0 > r.R + 1.6) continue; const a = aLoAncho(r, Math.abs(Z) < Math.abs(z) ? z : Z); if (a <= 0) continue; let cx = r.x, cz = 0; for (const v of r.mov) if (v) { cx += v.x; cz += v.z; }
      let dx = X - cx, dy = Y - r.y; const l = Math.hypot(dx, dy), meta = r.R * 1.05 + Math.min(0.1, 0.16 * Math.max(0, r0 - r.R * 1.05)); if (l >= meta) continue; const ox = x - r.x, oy = y - r.y; if (dx * ox + dy * oy < 0.35 * l * r0 || l < 1e-4) { dx = ox; dy = oy; } const n = Math.hypot(dx, dy); K[0] += (cx + dx / n * meta - X) * a; K[1] += (r.y + dy / n * meta - Y) * a; } return K[0] || K[1]; };
  lista.n = mellas.length; const zona = (x, y, z) => mellas.some(M => llegaA(M, x, y, z, alto)), separa = yield* capas(piezas.filter(p => !enRueda.has(p.o)), zona);
  for (const { o, g, b } of piezas) {
    if (enRueda.has(o)) continue;
    const cerca = mellas.filter(M => { const w = M.ancho / 2 + 0.5, R = largoDe(M); if (M.techo) return b.max.y > 0.6 * alto && b.min.x < M.px + w && b.max.x > M.px - w; const x0 = M.nx ? Math.min(M.px, M.px + M.nx * R) - 0.6 : M.px - w, x1 = M.nx ? Math.max(M.px, M.px + M.nx * R) + 0.6 : M.px + w, z0 = M.nz ? Math.min(M.pz, M.pz + M.nz * R) - 0.6 : M.pz - w, z1 = M.nz ? Math.max(M.pz, M.pz + M.nz * R) + 0.6 : M.pz + w; return b.max.x > x0 && b.min.x < x1 && b.max.z > z0 && b.min.z < z1; });
    if (!cerca.length) continue;
    yield; inv.copy(grupo.matrixWorld).invert(); m.multiplyMatrices(inv, o.matrixWorld); mi.copy(m).invert(); n3.setFromMatrix4(mi);
    const { g: g1, V } = yield* afina(g, m, (x, y, z) => cerca.some(M => llegaA(M, x, y, z, alto)), 260000), a = g1.attributes.position, n = a.count, P0 = a.array.slice(), dif = mellas.map(() => null), lleno = new Float32Array(n), nor = separa && o.name !== 'pintura' && g1.attributes.normal, ap = nor ? new Float32Array(n).fill(9) : null; let toca = false;
    for (const [j, M] of mellas.entries()) {
      if (!cerca.includes(M)) continue; const d = new Float32Array(n * 3); let hay = false;
      for (let i = 0; i < n; i++) {
        if (i % TROZO === 0) yield; let w = campo(M, V[i * 4], V[i * 4 + 1], V[i * 4 + 2], alto); conRueda(j, V[i * 4], V[i * 4 + 1], V[i * 4 + 2]); if (w <= 0 && !D[0] && !D[2]) continue; w = Math.hypot(D[0], D[1], D[2]); hay = hay || w > 0.004; lleno[i] = Math.min(1, lleno[i] + w / 0.06);
        let x = D[0], y = D[1], z = D[2]; const e = n3.elements;
        if (nor) { q.fromBufferAttribute(nor, i).transformDirection(m); if (ap[i] === 9) ap[i] = separa(V[i * 4], V[i * 4 + 1], V[i * 4 + 2], q.x, q.y, q.z); const s = ap[i] * Math.min(1, w / 0.05); if (s) { x += q.x * s; y += q.y * s; z += q.z * s; } } d[i * 3] = e[0] * x + e[3] * y + e[6] * z; d[i * 3 + 1] = e[1] * x + e[4] * y + e[7] * z; d[i * 3 + 2] = e[2] * x + e[5] * y + e[8] * z;
      }
      if (hay) { dif[j] = d; toca = true; }
    }
    if (!toca) { g1.dispose(); continue; }
    if (ruedas.length) { const T = m.elements, e = n3.elements, K = [0, 0]; for (let i = 0; i < n; i++) {      // con todas las mellas sumadas, nada queda metido en una rueda
      if (i % TROZO === 0) yield; let x = 0, y = 0, z = 0, cual = null, mas = 0; for (const d of dif) if (d) { const a = d[i * 3], b = d[i * 3 + 1], c = d[i * 3 + 2], l = a * a + b * b + c * c; x += a; y += b; z += c; if (l > mas) { mas = l; cual = d; } } if (!cual || mas < 1e-10) continue;
      const px = V[i * 4], py = V[i * 4 + 1], pz = V[i * 4 + 2]; if (!fueraDeRueda(px, py, pz, px + T[0] * x + T[4] * y + T[8] * z, py + T[1] * x + T[5] * y + T[9] * z, pz + T[2] * x + T[6] * y + T[10] * z, K)) continue;
      cual[i * 3] += e[0] * K[0] + e[3] * K[1]; cual[i * 3 + 1] += e[1] * K[0] + e[4] * K[1]; cual[i * 3 + 2] += e[2] * K[0] + e[5] * K[1]; } }
    // sentido de la luz en la chapa arrugada: el de los triángulos ya hundidos, mezclado con el de antes donde apenas se ha movido
    let N0 = null, N1 = null;
    if (g1.attributes.normal && g1.attributes.normal.itemSize === 3) {
      N0 = g1.attributes.normal.array.slice(); for (let i = 0; i < n * 3; i++) { let s = P0[i]; for (const d of dif) if (d) s += d[i]; a.array[i] = s; }
      yield; g1.computeVertexNormals(); yield; N1 = g1.attributes.normal.array.slice(); for (let i = 0; i < n; i++) { const w = lleno[i], v = N1[i * 3] * N0[i * 3] + N1[i * 3 + 1] * N0[i * 3 + 1] + N1[i * 3 + 2] * N0[i * 3 + 2] < -0.3 ? 0 : w; for (let j = 0; j < 3; j++) N1[i * 3 + j] = N0[i * 3 + j] * (1 - v) + N1[i * 3 + j] * v; }
      a.array.set(P0); g1.attributes.normal.array.set(N0);
    }
    yield; if (!g.boundingSphere) g.computeBoundingSphere(); g1.boundingSphere = g.boundingSphere.clone(); g1.boundingSphere.radius += 0.5; g1.boundingBox = g.boundingBox.clone().expandByScalar(0.3);
    o.userData.geoEntera = g; lista.push({ o, g0: g, g1, P0, N0, N1, dif, k: '' });
  }
  for (const r of ruedas) if (r.hay) lista.push({ rueda: r.o, p0: r.o.position.clone(), dif: r.mov, k: '' });
}
// k: lo hundida que está cada mella, de 0 a 1 (un número para todas o una lista). Devuelve true si cambia algo.
export function ponAbolladura(lista, k) {
  const K = Array.isArray(k) ? k : Array(lista.n || 1).fill(+k), clave = K.map(x => x.toFixed(3)).join(), nada = K.every(x => x <= 0), media = K.reduce((s, x) => s + x, 0) / K.length; if (lista.k === clave) return false; lista.k = clave;
  for (const x of lista) {
    if (x.rueda) { x.rueda.position.copy(x.p0); x.dif.forEach((d, j) => { if (d) x.rueda.position.addScaledVector(d, K[j]); }); continue; }
    x.o.geometry = nada ? x.g0 : x.g1; if (nada) continue;
    const a = x.g1.attributes.position, p = a.array; p.set(x.P0); x.dif.forEach((d, j) => { if (d && K[j] > 0) for (let i = 0; i < p.length; i++) p[i] += d[i] * K[j]; }); a.needsUpdate = true;
    if (x.N0) { let w = 0, n = 0; x.dif.forEach((d, j) => { if (d) { w += K[j]; n++; } }); w = n ? w / n : media; const b = x.g1.attributes.normal, r = b.array; for (let i = 0; i < r.length; i++) r[i] = x.N0[i] + (x.N1[i] - x.N0[i]) * w; b.needsUpdate = true; }
  }
  return true;
}
export function liberaAbolladura(lista) { for (const x of lista) { if (x.rueda) { x.rueda.position.copy(x.p0); continue; } x.g1.userData.suelta = x.g0; if (x.o.geometry === x.g1) x.o.geometry = x.g0.userData.suelta || x.g0; x.g1.dispose(); } lista.length = 0; }

// La mella de un golpe que no trae las suyas (las escenas en las que los vehículos se quedan parados en el sitio): sale de la ficha.
function deFicha(r, G) {
  const x = Math.abs(r.dirx) >= Math.abs(r.dirz) || r.lado === 'delante' || r.lado === 'detras', nx = x ? -Math.sign(r.px || 1) : 0, nz = x ? 0 : -Math.sign(r.pz || 1), U = Math.hypot(r.dirx, r.dirz) || 1;
  return { px: r.px, pz: r.pz, nx, nz, tx: x ? 0 : lim(r.dirx / U, -0.6, 0.6) * 0.45, tz: x ? lim(r.dirz / U, -0.6, 0.6) * 0.45 : 0, ancho: r.ancho || 1.2, hondo: r.hondo, t0: G.t, t1: G.t + 0.08, poste: !!(G.fijo && G.fijo.poste) };
}

const cuota = { simN: null, desde: 0, im: null, ms: 0 };      // lo que queda de esta imagen para preparar chapa
// Un vehículo que ya llega golpeado a la escena (actor.danado: { cara: 'delante' | 'detras' | 'izq' | 'der', hondo: 0.35, ancho: 1.3, donde: metros desde el centro de esa cara })
function deAntes(q, a) {
  const L = a.T.L / 2, W = a.T.W / 2, h = q.hondo ?? 0.35, d = q.donde ?? 0, c = { delante: [L, d, -1, 0], detras: [-L, d, 1, 0], izq: [d, -W, 0, 1], der: [d, W, 0, -1] }[q.cara || 'delante'];
  return { px: c[0], pz: c[1], nx: c[2], nz: c[3], tx: 0, tz: 0, ancho: q.ancho ?? 1.3, hondo: h, t0: -2, t1: -1, poste: !!q.poste };
}
export function ponDanos(o, id, t, sim, G, op = {}) {
  const gr = o.v.grupo, T = sim && sim.tras, r = G && (G.a.id === id ? G.a : G.b.id === id ? G.b : null), p = T ? T.postura(id, t) : null; let cambia = false;
  // --- postura ---
  let x = 0;
  if (p && p.cae != null) { x = p.alabeo * 1.45 * p.cae * p.cae; gr.position.y += 0.1 * p.cae + (p.sube || 0); }
  else if (p) { x = p.caida ? p.th : p.alabeo || 0; gr.position.y += p.sube || 0; if (p.cabeceo) gr.rotation.z += p.cabeceo; if (p.lado) { gr.position.x += Math.sin(gr.rotation.y) * p.lado; gr.position.z += Math.cos(gr.rotation.y) * p.lado; } }
  else if (!T && r && (r.persona || r.animal) && t >= G.t) { const k = Math.min(1, (t - G.t) / 0.45); x = (r.ang > 0 ? 1 : -1) * 1.45 * k * k; gr.position.y += 0.1 * k; }
  if (x || gr.rotation.x) { gr.rotation.order = 'YXZ'; gr.rotation.x = x; }
  if (T && T.jinete) motorista(o, p && p.caida ? T.jinete(t) : null); else if (o.jinete) motorista(o, null);
  // --- chapa ---
  const da = sim && sim.actores && sim.actores.find(a => a.d.id === id), ya0 = da && da.d.danado ? [].concat(da.d.danado).map(q => deAntes(q, da)) : null, M = op.ver === false ? [] : ya0 ? [...ya0, ...(T ? T.mellas(id) : [])] : T ? T.mellas(id) : r && r.hondo >= 0.03 && !r.persona && !r.animal ? [deFicha(r, G)] : [];
  if (o.abo && (!M.length || o.abo.simN !== op.simN)) { liberaAbolladura(o.abo.lista); o.abo = null; cambia = true; }
  if (!M.length || o.cargado === false) return cambia;
  // La chapa se prepara a ratos: se deja asentar la escena segundo y medio y luego unas milésimas por imagen, las mismas para todos los vehículos
  // juntos (algo más si el golpe está al caer). Si se salta al golpe antes de acabar, se termina de una vez.
  if (!o.abo) { const lista = []; o.abo = { simN: op.simN, lista, falta: aRatos(gr, M, lista) }; }
  if (o.abo.falta) {
    const ya = performance.now(), im = typeof document !== 'undefined' && document.timeline ? document.timeline.currentTime : ya, queda = M[0].t0 - t, prisa = queda <= 0.1;
    if (cuota.simN !== op.simN) { cuota.simN = op.simN; cuota.desde = ya; } if (cuota.im !== im) { cuota.im = im; cuota.ms = queda < 2.5 ? 5 : ya - cuota.desde > 1500 ? 3 : 0; }
    if (!prisa && cuota.ms <= 0) return cambia; gr.updateMatrixWorld(true); const fin = ya + cuota.ms;
    while (prisa || performance.now() < fin) if (o.abo.falta.next().done) { o.abo.falta = null; break; }
    cuota.ms -= performance.now() - ya; if (o.abo.falta) return cambia;
  }
  return ponAbolladura(o.abo.lista, M.map(q => suave((t - q.t0) / Math.max(0.01, q.t1 - q.t0)))) || cambia;
}

// El motorista que se separa de la moto: j = { x, y, sube, k, dir } (dónde está, y k de 0 = sentado a 1 = tumbado boca arriba, los pies por delante).
// Se mueve su grupo entero y se doblan sus huesos (los de vehiculos.js: 1-4 brazos, 5-10 piernas). j = null: vuelve a su sitio.
const m1 = new THREE.Matrix4(), m2 = new THREE.Matrix4(), qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), va = new THREE.Vector3(), vb = new THREE.Vector3(), ve = new THREE.Vector3(), eu = new THREE.Euler();
const TUMBADO = { 1: [1.0, 0, 0.02], 2: [0.35, 0, 0.12], 3: [-0.8, 0, 0], 4: [-0.3, 0, 0.15], 5: [0.2, 0, 0.42], 6: [0, 0, -0.62], 7: [0, 0, 0.1], 8: [-0.16, 0, 0.16], 9: [0, 0, -0.26], 10: [0, 0, 0.1] };
function motorista(o, j) {
  const c = o.persona || (o.persona = o.v.grupo.getObjectByName('persona')); if (!c || !c.parent) return;
  const tumba = c.parent, piel = c.children.find(x => x.isSkinnedMesh), H = piel ? piel.skeleton.bones : [], cab = c.children.find(x => x.isMesh && !x.isSkinnedMesh);
  if (!o.jinete) { if (!j) return; o.jinete = { p: c.position.clone(), q: c.quaternion.clone(), H: H.map(h => h.quaternion.clone()), cab: cab && cab.quaternion.clone() }; }
  const J = o.jinete;
  if (!j) { c.position.copy(J.p); c.quaternion.copy(J.q); H.forEach((h, i) => { if (i > 4) h.quaternion.copy(J.H[i]); }); if (cab) cab.quaternion.copy(J.cab); o.jinete = null; return; }      // los brazos los coloca la moto
  tumba.rotation.x = 0;                          // la inclinación ya la lleva el grupo entero
  o.v.grupo.updateMatrixWorld(true); m1.compose(J.p, J.q, ve.set(1, 1, 1)).premultiply(tumba.matrixWorld).decompose(va, qa, ve);      // dónde estaría sentado
  const gira = j.dir + 0.35 * j.k, dx = Math.cos(gira), dz = -Math.sin(gira);
  m2.makeBasis(new THREE.Vector3(0, 1, 0), new THREE.Vector3(-dx, 0, -dz), new THREE.Vector3(0, 1, 0).cross(new THREE.Vector3(-dx, 0, -dz))); qb.setFromRotationMatrix(m2);
  vb.set(j.x, (j.alto || 0) + j.sube + 0.13, -j.y); va.lerp(vb, j.k); qa.slerp(qb, j.k);
  m1.compose(va, qa, ve.set(1, 1, 1)).premultiply(m2.copy(tumba.matrixWorld).invert()).decompose(c.position, c.quaternion, ve);
  for (const i in TUMBADO) if (H[i]) H[i].quaternion.copy(J.H[i]).slerp(qb.setFromEuler(eu.set(...TUMBADO[i])), j.k);
  if (cab) cab.quaternion.copy(J.cab).slerp(qb.setFromEuler(eu.set(0, 0, -0.25)), j.k);
}

// «Dénia libre» (denia/golpes.js) reparte el trabajo en varias imágenes por su cuenta: es la misma abolla, a ratos.
export const abollaRatos = aRatos;

// agente.js — el agente que regula el tráfico y las personas que bajan de un vehículo (figuras de vehiculos.js con chaleco y gestos propios).
//
// Señales del agente: anexo I del Reglamento General de Circulación, 1.1 (texto en vigor desde el 1/7/2025):
//   'alto'      a) brazo levantado verticalmente: se detienen todos los que se acerquen, salvo los que ya no puedan hacerlo con seguridad; en una
//                  intersección, los que ya hayan entrado siguen.
//   'brazos'    b) brazo o brazos extendidos horizontalmente: se detienen los que se acerquen desde direcciones que corten la que indican los brazos.
//                  Sigue valiendo aunque los baje, mientras no cambie de posición ni haga otra señal (fase con «baja»).
//   'despacio'  d) brazo extendido moviéndolo alternativamente de arriba abajo: hay que disminuir la velocidad.
//   'pasoIzq' y 'pasoDer'   f) «cualquier otra indicación» hecha de forma clara: el brazo barre hacia el carril al que hay que irse (izquierda o derecha
//                  de quien llega, con el agente de cara a él).
// Prendas de colores llamativos y retrorreflectantes (art. 141). Uniforme genérico: sin escudos, nombres ni siglas.
import { taller } from './piezas_util.js?v=a8226eda75';

const lim = (x, a, b) => Math.max(a, Math.min(b, x)), suave = x => { x = lim(x, 0, 1); return x * x * (3 - 2 * x); };

// Viste una figura de peatón: chaleco amarillo con dos bandas retrorreflectantes y, si es agente, chaqueta entera con mangas propias, guantes blancos y gorra.
// Los huesos de la figura cuelgan hacia −Y: 1 y 2, brazo y antebrazo izquierdos; 3 y 4, los derechos (x delante, z a su derecha).
export function viste(THREE, o, T, agente) {
  let malla = null; o.grupo.traverse(x => { if (x.isSkinnedMesh && !malla) malla = x; }); if (!malla) return null;
  const cuerpo = malla.parent, H = malla.skeleton.bones, cabeza = cuerpo.children.find(x => x.isMesh && !x.isSkinnedMesh);
  const tela = T.mat('chaleco', () => T.std(0xd4f01c, { roughness: 0.75, emissive: 0xc8ee10, emissiveIntensity: 0.22, side: THREE.DoubleSide })), banda = T.mat('banda', () => T.std(0xdfe3e6, { roughness: 0.3, metalness: 0.35, emissive: 0xffffff, emissiveIntensity: 0.12, side: THREE.DoubleSide }));
  const pon = (geo, m, padre, x = 0, y = 0, z = 0) => { const q = new THREE.Mesh(geo, m); q.position.set(x, y, z); q.castShadow = true; q.userData.sinAbollar = true; padre.add(q); T.geos.push(geo); return q; };
  // contorno del chaleco a cada altura: [y, medio fondo, medio ancho, centro x]
  const SEC = [[-0.07, 0.158, 0.186, -0.002], [0.02, 0.15, 0.178, 0], [0.14, 0.138, 0.172, 0.002], [0.27, 0.142, 0.18, 0.004], [0.38, 0.138, 0.186, -0.004], [0.45, 0.118, 0.176, -0.01], [0.505, 0.094, 0.135, -0.014], [0.545, 0.078, 0.088, -0.016]];
  const aro = (y0, y1, mas) => {      // tubo de sección elíptica entre dos alturas
    const p = [], ix = [], n = 40, N = agente && y1 - y0 > 0.3 ? 36 : 10, F = []; for (let k = 0; k <= N; k++) { const y = y0 + (y1 - y0) * k / N; let i = 0; while (i < SEC.length - 2 && SEC[i + 1][0] < y) i++; const t = lim((y - SEC[i][0]) / (SEC[i + 1][0] - SEC[i][0]), 0, 1); F.push([y, ...[1, 2, 3].map(c => SEC[i][c] + (SEC[i + 1][c] - SEC[i][c]) * suave(t))]); }
    for (const [y, a, b, c] of F) for (let j = 0; j <= n; j++) { const w = j / n * 2 * Math.PI, e = 0.86; p.push(c + (a + mas) * Math.sign(Math.cos(w)) * Math.abs(Math.cos(w)) ** e, y, (b + mas) * Math.sign(Math.sin(w)) * Math.abs(Math.sin(w)) ** e); }
    for (let k = 0; k < N; k++) for (let j = 0; j < n; j++) { const a = k * (n + 1) + j; ix.push(a, a + n + 1, a + 1, a + 1, a + n + 1, a + n + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
  };
  if (agente) {      // chaqueta propia: hombro con más caída y cuello cerrado (la camisa de la figura se deforma con los brazos en cruz y no se dibuja)
    SEC.splice(5, 3, [0.44, 0.124, 0.19, -0.008], [0.485, 0.11, 0.187, -0.01], [0.512, 0.095, 0.17, -0.011], [0.532, 0.082, 0.137, -0.012], [0.55, 0.074, 0.098, -0.013], [0.568, 0.069, 0.07, -0.014]); }
  pon(aro(-0.07, SEC[SEC.length - 1][0], 0), tela, cuerpo); for (const y of [0.06, 0.24]) pon(aro(y, y + 0.055, 0.0035), banda, cuerpo);
  const manos = [];
  if (agente) {
    const blanco = T.mat('guante', () => T.std(0xf6f6f2, { roughness: 0.7, emissive: 0xffffff, emissiveIntensity: 0.1 })), azul = T.mat('gorra', () => T.std(0x141c30, { roughness: 0.7 }));
    // de la figura se quita lo que mueven los brazos y la camisa: quedan las piernas (el pantalón acaba en y = 0,085)
    const g0 = malla.geometry, A = g0.attributes, ix = g0.index, q = [];
    const fuera = w => { if (A.position.getY(w) > 0.1) return true; for (let c = 0; c < 4; c++) { const h = A.skinIndex.getComponent(w, c); if (h >= 1 && h <= 4 && A.skinWeight.getComponent(w, c) > 0.3) return true; } return false; };
    for (let k = 0; k < ix.count; k += 3) { const t = [ix.getX(k), ix.getX(k + 1), ix.getX(k + 2)]; if (!t.some(fuera)) q.push(...t); }
    const g1 = new THREE.BufferGeometry(); for (const n in A) g1.setAttribute(n, A[n]); g1.setIndex(q); g1.boundingBox = g0.boundingBox; g1.boundingSphere = g0.boundingSphere; malla.geometry = g1; T.geos.push(g1);
    // mangas torneadas, con una bola en el hombro y otra en el codo: al girar el brazo no se deforma nada
    const torno = (r0, L, r1, fin) => { const P = []; for (let k = 0; k <= 9; k++) { const w = k / 9 * Math.PI / 2; P.push(new THREE.Vector2(r0 * Math.sin(w), r0 * Math.cos(w))); } for (let k = 1; k <= 8; k++) P.push(new THREE.Vector2(r0 + (r1 - r0) * suave(k / 8), -L * k / 8)); if (fin) for (let k = 1; k <= 5; k++) { const w = k / 5 * Math.PI / 2; P.push(new THREE.Vector2(r1 * Math.cos(w), -L - r1 * Math.sin(w))); } return new THREE.LatheGeometry(P.reverse(), 28); };
    for (const i of [1, 3]) {
      const s = i === 1 ? -1 : 1, an = H[i + 1]; pon(torno(0.0615, 0.28, 0.0495, true), tela, H[i]); pon(torno(0.0485, 0.245, 0.038, false), tela, an);
      pon(new THREE.CylinderGeometry(0.0558, 0.0535, 0.045, 28, 1, true), banda, H[i], 0, -0.185, 0); pon(new THREE.CylinderGeometry(0.0478, 0.045, 0.04, 28, 1, true), banda, an, 0, -0.125, 0);
      // guante: puño, palma, cuatro dedos y pulgar. Con el brazo caído la palma mira al cuerpo y el pulgar va hacia delante (+x)
      const M = new THREE.Group(); M.position.y = -0.24; an.add(M); manos.push(M);
      pon(new THREE.CylinderGeometry(0.0382, 0.034, 0.075, 20), blanco, M, 0, 0.004, 0); const pal = pon(new THREE.SphereGeometry(1, 20, 14), blanco, M, 0.001, -0.075, 0); pal.scale.set(0.044, 0.056, 0.0175);
      [[-0.031, 0.05, 0.0085], [-0.0105, 0.066, 0.0092], [0.0105, 0.071, 0.0094], [0.0315, 0.063, 0.009]].forEach(([x, l, r], k) => { const d = pon(new THREE.CapsuleGeometry(r, l, 5, 12), blanco, M, x * 1.08, -0.112 - l / 2 + (k === 0 ? 0.012 : k === 3 ? 0.004 : 0), -s * 0.002); d.rotation.z = x * 1.1; });
      const pu = pon(new THREE.CapsuleGeometry(0.0105, 0.05, 5, 12), blanco, M, 0.049, -0.077, -s * 0.004); pu.rotation.z = 0.55;
    }
    if (cabeza) { const e = 0.135; const c = pon(new THREE.CylinderGeometry(0.128, 0.112, 0.055, 28), azul, cabeza, -0.012, e + 0.115, 0); c.scale.z = 0.88; const f = pon(new THREE.CylinderGeometry(0.112, 0.112, 0.05, 28), azul, cabeza, -0.012, e + 0.068, 0); f.scale.z = 0.86; const v = pon(new THREE.CylinderGeometry(0.085, 0.085, 0.012, 24, 1, false, 0, Math.PI), azul, cabeza, 0.075, e + 0.048, 0); v.rotation.z = -0.22; v.scale.set(0.95, 1, 0.98); }
  }
  return { cuerpo, H, cabeza, manos };
}

const ABAJO = [0, -1, 0];
// hacia dónde va cada brazo (coordenadas del cuerpo) en cada gesto: [izquierdo, derecho]
const POSE = { nada: [[0.05, -1, -0.09], [0.05, -1, 0.09]], alto: [[0.05, -1, -0.09], [0.06, 1, 0.05]], brazos: [[0.02, 0, -1], [0.02, 0, 1]], despacio: [[0.05, -1, -0.09], [0.12, 0, 1]], pasoIzq: [[0.05, -1, -0.09], [0.05, 0.02, 1]], pasoDer: [[0.05, 0.02, -1], [0.05, -1, 0.09]] };

// fases: [{ t, gesto, mira: rumbo en radianes (plano: 0 = este, antihorario), baja: segundos después baja los brazos }]
export function creaAgente(THREE, VEH, G, { x = 0, y = 0, alto = 0, fases }) {
  const grupo = new THREE.Group(); grupo.name = 'agente'; G.add(grupo); const T = taller(THREE, grupo);
  const o = VEH.creaVehiculo('peaton', 0xd4f01c, { modelo: 'adulto1' }), v = viste(THREE, o, T, true); grupo.add(o.grupo); grupo.position.set(x, alto, -y);
  const V = a => new THREE.Vector3(...a).normalize(), D = new THREE.Vector3(...ABAJO), q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion();
  const giroDe = d => { const w = V(d), q = new THREE.Quaternion(); if (w.y > 0.9) q.setFromEuler(new THREE.Euler(0, 0, Math.PI - 0.06)); else q.setFromUnitVectors(D, w); return q; };      // el brazo sube por delante, no por la espalda
  // al subir el brazo sube también el hombro, y con el brazo en alto la palma mira a quien llega: [arriba, hacia dentro, giro de la mano]
  const HOMBRO = { nada: [-0.004, 0.012, 0], alto: [0.02, 0.03, 1], brazos: [0.004, 0.018, 0], despacio: [0.004, 0.018, 0], pasoIzq: [0.004, 0.018, 0], pasoDer: [-0.004, 0.012, 0] }, base = v ? [1, 3].map(b => v.H[b].position.clone()) : [];
  const Q = {}; for (const k in POSE) Q[k] = POSE[k].map(giroDe);
  const F = [...fases].sort((a, b) => a.t - b.t), menor = d => Math.atan2(Math.sin(d), Math.cos(d));
  const pose = (f, t) => (!f || !f.gesto || (f.baja != null && t > f.t + f.baja) ? 'nada' : f.gesto);
  function ponTiempo(t) {
    let i = -1; while (i < F.length - 1 && F[i + 1].t <= t) i++;
    const f = F[Math.max(i, 0)], a = i > 0 ? F[i - 1] : f, tt = i < 0 ? 0 : t - f.t, k = i > 0 ? suave(tt / 0.7) : 1, h0 = a.mira ?? 0, h1 = f.mira ?? h0, h = h0 + menor(h1 - h0) * k;
    o.grupo.rotation.y = h; o.ponRuedas(0, 0, 0);
    if (!v) return;
    let de = pose(a, f.t), a2 = pose(f, t), kb = i > 0 ? suave((tt - 0.15) / 0.55) : 1; if (f.baja != null && tt > f.baja) { de = f.gesto; kb = suave((tt - f.baja) / 0.6); }
    const onda = a2 === 'despacio' ? Math.sin(t * 2 * Math.PI * 0.75) * 0.42 - 0.12 : 0, barre = a2 === 'pasoIzq' ? 1 : a2 === 'pasoDer' ? 0 : -1, giraB = 0.62 - 0.72 * Math.cos(t * 2 * Math.PI * 0.6);      // el brazo va de delante hacia fuera, una y otra vez
    [[1, 2, 0], [3, 4, 1]].forEach(([b, an, s]) => {
      q0.copy(Q[de][s]); q1.copy(Q[a2][s]); v.H[b].quaternion.copy(q0).slerp(q1, kb); if (onda && s === 1) { q1.setFromAxisAngle(new THREE.Vector3(1, 0, 0), -onda); v.H[b].quaternion.premultiply(q1); } if (s === barre) { q1.setFromAxisAngle(new THREE.Vector3(0, 1, 0), (s ? 1 : -1) * giraB * kb); v.H[b].quaternion.premultiply(q1); }
      const e0 = HOMBRO[de === 'brazos' || s === 1 ? de : 'nada'], e1 = HOMBRO[a2 === 'brazos' || s === 1 ? a2 : 'nada'], e = c => e0[c] + (e1[c] - e0[c]) * kb, sg = s ? 1 : -1; v.H[b].position.copy(base[s]); v.H[b].position.y += e(0); v.H[b].position.z -= sg * e(1); v.manos[s].rotation.y = sg * e(2) * Math.PI / 2;
      const recto = a2 !== 'nada' && !(a2 !== 'brazos' && s === 0); v.H[an].rotation.set(0, 0, recto ? 0.04 : 0.16);
    });
  }
  ponTiempo(0);
  return { grupo, ponTiempo, libera: T.libera };
}

// Postura al llegar (gente: pose): 'tumbado' (boca arriba), 'rodillas' (de rodillas junto a alguien), 'sentado' (en el suelo), 'telefono' (llamando) y
// 'triangulo' (lo lleva en la mano mientras anda y lo deja en el suelo al llegar). manta: true tapa a quien está tumbado, desde el segundo mantaT.
// Huesos: 1-2 brazo izquierdo, 3-4 derecho, 5-7 y 8-10 piernas; cada uno cuelga hacia -Y y el giro en z lo lleva hacia delante.
const POSTURA = {
  tumbado: { y: 0.13, z: Math.PI / 2, H: { 1: [-0.3, 0, 0.05], 2: [0, 0, 0.2], 3: [0.34, 0, 0.05], 4: [0, 0, 0.35], 5: [-0.06, 0, 0.06], 6: [0, 0, -0.1], 7: [0, 0, -0.35], 8: [0.1, 0, 0.3], 9: [0, 0, -0.5], 10: [0, 0, -0.1] }, cab: 0 },
  rodillas: { y: 0.5, z: -0.42, H: { 1: [-0.05, 0, 1.05], 2: [0, 0, 0.35], 3: [0.05, 0, 0.95], 4: [0, 0, 0.45], 5: [-0.12, 0, 0.45], 6: [0, 0, -1.6], 7: [0, 0, -0.75], 8: [0.12, 0, 0.42], 9: [0, 0, -1.57], 10: [0, 0, -0.75] }, cab: -0.3 },
  sentado: { y: 0.14, z: 0.12, H: { 1: [-0.2, 0, 0.65], 2: [0, 0, 0.9], 3: [0.2, 0, 0.65], 4: [0, 0, 0.9], 5: [-0.12, 0, 2.25], 6: [0, 0, -1.75], 7: [0, 0, 0.2], 8: [0.12, 0, 2.15], 9: [0, 0, -1.6], 10: [0, 0, 0.2] }, cab: -0.1 },
  telefono: { H: { 3: [0.42, 0, 0.75], 4: [-0.5, 0, 2.25] } }, triangulo: { H: {} },
};
function ponPose(THREE, o, T, p) {
  const Z = POSTURA[p.pose]; let piel = null; o.grupo.traverse(x => { if (x.isSkinnedMesh && !piel) piel = x; }); if (!Z || !piel) return null;
  const c = piel.parent, H = piel.skeleton.bones, cab = c.children.find(x => x.isMesh && !x.isSkinnedMesh), e = c.scale.x, q = new THREE.Quaternion(), eu = new THREE.Euler(), malla = (geo, mat, padre) => { const m = new THREE.Mesh(geo, mat); T.geos.push(geo); m.castShadow = m.receiveShadow = true; m.userData.sinAbollar = true; padre.add(m); return m; };
  let manta = null, movil = null, tri = null;
  if (p.manta) {      // una manta: cae sobre el cuerpo y se apoya a los lados
    const n = 30, m = 22, g = new THREE.PlaneGeometry(1.32, 1.2, n, m), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getY(i), a = Math.abs(z), b = 0.3 - 0.29 * suave((a - 0.17) / 0.24) - 0.05 * suave((x - 0.1) / 0.5); P.setXYZ(i, x - 0.18, Math.max(0.02, b + 0.014 * Math.sin(x * 17 + z * 6) * Math.cos(z * 21 - x * 5)), -z * (1 - 0.2 * suave((a - 0.17) / 0.2))); }
    g.computeVertexNormals(); manta = malla(g, T.mat('manta', () => T.std(p.manta === true ? 0x9a3f36 : p.manta, { roughness: 0.95, side: THREE.DoubleSide })), o.grupo); manta.rotation.y = Math.PI;
  }
  if (p.pose === 'telefono') { movil = malla(new THREE.BoxGeometry(0.075, 0.15, 0.01), T.mat('movil', () => T.std(0x16181c, { roughness: 0.3 })), H[4]); movil.position.set(0.02, -0.33, -0.03); movil.rotation.set(0.1, 0, 0.2); }
  if (p.pose === 'triangulo') { tri = new THREE.Group(); const f = (R, r, m) => { const s = new THREE.Shape(), h = new THREE.Path(), v = (k, a) => [k * Math.cos(a), k * Math.sin(a)]; [0, 1, 2].forEach(i => { const a = Math.PI / 2 + i * 2 * Math.PI / 3; s[i ? 'lineTo' : 'moveTo'](...v(R, a)); h[i ? 'lineTo' : 'moveTo'](...v(r, a)); }); s.holes.push(h); const g = new THREE.ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: false }); const M = malla(g, m, tri); M.rotation.y = Math.PI / 2; M.position.y = 0.15; }; f(0.29, 0.21, T.mat('tri', () => T.std(0xd8141c, { roughness: 0.35, emissive: 0xd8141c, emissiveIntensity: 0.35, side: THREE.DoubleSide }))); f(0.21, 0.15, T.mat('tri2', () => T.std(0xe8541c, { roughness: 0.6, emissive: 0xe8541c, emissiveIntensity: 0.25, side: THREE.DoubleSide }))); o.grupo.parent.add(tri); }
  return (k, t) => {
    if (tri) { const a = o.grupo.rotation.y, c = Math.cos(a), s = -Math.sin(a), d = 0.55 * k, l = 0.3 * (1 - k); tri.position.set(c * d - s * l, 0.55 * (1 - k), s * d + c * l); tri.rotation.y = a + (p.gira ?? 0); }
    if (manta) { const v = p.mantaT == null ? k : suave((t - p.mantaT) / 1.2); manta.visible = k > 0.98 && v > 0.01; manta.scale.set(Math.max(0.01, v), 1, 1); }
    if (movil) movil.visible = k > 0.3; if (!(k > 0)) return;
    if (Z.y != null) { c.position.y += (Z.y * e - c.position.y) * k; c.rotation.z += (Z.z - c.rotation.z) * k; if (cab) cab.rotation.z += (Z.cab - cab.rotation.z) * k; }
    for (const i in Z.H) { q.setFromEuler(eu.set(...Z.H[i])); H[i].quaternion.slerp(q, k); }
  };
}

// Alguien que baja de un vehículo y anda: no sale en escena hasta su momento. p: { t: segundo en que aparece, camino: [[x, y], …] en el plano, vel: km/h,
// modelo, color, chaleco, entra: true (al llegar, desaparece: ha salido por la puerta), hacia: rumbo al quedarse quieto }
export function creaPersonaQueAnda(THREE, VEH, G, p) {
  const grupo = new THREE.Group(); grupo.name = 'persona-a-pie'; G.add(grupo); const T = taller(THREE, grupo), o = VEH.creaVehiculo('peaton', p.color ?? 0x5b6f8a, { modelo: p.modelo || 'adulto3', casco: p.casco }); if (p.chaleco) viste(THREE, o, T, false); grupo.add(o.grupo);
  const postura = p.pose ? ponPose(THREE, o, T, p) : null, C = p.camino, L = [0]; for (let i = 1; i < C.length; i++) L.push(L[i - 1] + Math.hypot(C[i][0] - C[i - 1][0], C[i][1] - C[i - 1][1])); const v = (p.vel ?? 5) / 3.6, fin = L[L.length - 1], sE = p.espera ? L[Math.min(p.esperaEn ?? 1, L.length - 1)] : 0;      // espera: segundos que se queda en el punto «esperaEn» del camino
  const avance = t => { const d = (t - p.t) * v; return lim(p.espera && d > sE ? Math.max(sE, d - p.espera * v) : d, 0, fin); };
  function ponTiempo(t) {
    const s = avance(t); grupo.visible = t >= p.t && !(p.entra && s >= fin) && !(p.hasta != null && t >= p.hasta); if (!grupo.visible) return;
    let i = 1; while (i < L.length - 1 && L[i] < s) i++; const f = (s - L[i - 1]) / Math.max(1e-6, L[i] - L[i - 1]), a = C[i - 1], b = C[i]; { const x = a[0] + (b[0] - a[0]) * f, y = a[1] + (b[1] - a[1]) * f; grupo.position.set(x, (p.alto ? p.alto(s, fin) : 0) + (p.suelo ? p.suelo(x, y) : 0), -y); }      // suelo: alto del terreno donde hay cuesta
    o.grupo.rotation.y = s >= fin && p.hacia != null ? p.hacia : Math.atan2(b[1] - a[1], b[0] - a[0]); o.ponRuedas(s, 0, s > 0 && s < fin ? v : 0); if (postura) postura(suave((t - p.t - fin / v - (p.espera || 0)) / 0.8), t);
  }
  ponTiempo(0); return { grupo, ponTiempo, libera: T.libera, en: t => { const s = avance(t); if (t < p.t || (p.entra && s >= fin)) return null; let i = 1; while (i < L.length - 1 && L[i] < s) i++; const f = (s - L[i - 1]) / Math.max(1e-6, L[i] - L[i - 1]); return [C[i - 1][0] + (C[i][0] - C[i - 1][0]) * f, C[i - 1][1] + (C[i][1] - C[i - 1][1]) * f]; } };
}

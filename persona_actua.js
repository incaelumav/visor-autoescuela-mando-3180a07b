// persona_actua.js — una persona que baja de un vehículo y HACE cosas a la vista: mira, abre y cierra puertas, se pone el chaleco, saca el brazo y deja la V-16 en el
// techo, sale, anda, pasa la barrera, coge y coloca un triángulo, llama por teléfono, espera… Sirve para averías, accidentes, controles y grúas.
// El guion (qué pasos hay y cómo se piden) está explicado en la cabecera de persona_guion.js. En una escena basta con el campo «actuan» en la escena o en la versión:
//
//   actuan: [{ id: 'P', de: 'A', plaza: 'cond', modelo: 'adulto1', guion: [
//     { haz: 'mira', tras: 'A:para', mas: 0.4, giro: 60 }, { haz: 'v16' }, { haz: 'chaleco' }, { haz: 'abre', puerta: 'cop' }, { haz: 'baja', puerta: 'cop' },
//     { haz: 'cierra', puerta: 'cop' }, { haz: 'anda', a: [[12, 12.6]] }, { haz: 'salta', a: [12, 13.6] }, { haz: 'telefono', dur: 8 } ] }]
//
// Desde otro programa:  const q = creaActua(THREE, VEH, grupo, p, G, c)  con G = ponGuion(p, c);  q.sobre(t, { veh, cabina, puertas });  q.libera()
// Todo sale del segundo t: se puede ir adelante y atrás. Brazos y piernas se doblan solos hasta donde está el tirador, el suelo o el peldaño.
import { taller } from './piezas_util.js?v=73e5cbaac9';
import { viste } from './agente.js?v=73e5cbaac9';
import { avance, suave } from './persona_guion.js?v=73e5cbaac9';
import { creaGestos, esGesto } from './gestos_control.js?v=73e5cbaac9';
const lim = (x, a, b) => Math.max(a, Math.min(b, x)), mez = (a, b, f) => a + (b - a) * f, mez3 = (a, b, f) => [mez(a[0], b[0], f), mez(a[1], b[1], f), mez(a[2], b[2], f)];
const LADO = { cond: -1, tizq: -1, cop: 1, tder: 1 }, H = { zCad: 0.088, musl: 0.42, pant: 0.42, hombroY: 0.478, hombroZ: 0.178, brazo: 0.28, ante: 0.26, mano: 0.075, cuello: 0.565 };
// K: [[f, …valores], …] → valores en f, con cada tramo suavizado
const clave = (K, f) => { let i = 0; while (i < K.length - 2 && K[i + 1][0] < f) i++; const a = K[i], b = K[i + 1], k = suave((f - a[0]) / (b[0] - a[0])); return a.slice(1).map((x, j) => mez(x, b[j + 1], k)); };
// Peso de una acción: entra y sale en ese rato
const peso = (q, t, e = 0.35, s = 0.35) => suave((t - q.t0) / Math.min(e, (q.t1 - q.t0) / 2)) * suave((q.t1 - t) / Math.min(s, (q.t1 - q.t0) / 2));

// ---------- Las cosas que se llevan en la mano ----------
export function hazCosa(THREE, T, que, op = {}) {
  const G = new THREE.Group(), M = (k, c, x) => T.mat(k, () => T.std(c, x)), pon = (geo, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, m); T.geos.push(geo); o.position.set(x, y, z); o.castShadow = true; G.add(o); return o; };
  if (que === 'triangulo' || que === 'plegado') {      // el triángulo de emergencia (reglamento 27 de la ONU): 50 cm de lado, borde rojo reflectante y franja fluorescente por dentro
    const rojo = M('triR', 0xd8141c, { roughness: 0.3, emissive: 0xd8141c, emissiveIntensity: 0.4, side: THREE.DoubleSide }), flu = M('triF', 0xff5a1e, { roughness: 0.7, emissive: 0xff4a10, emissiveIntensity: 0.35, side: THREE.DoubleSide }), neg = M('triN', 0x1a1b1e, { roughness: 0.6, metalness: 0.4 });
    if (que === 'plegado') { const a = pon(new THREE.BoxGeometry(0.05, 0.055, 0.47), M('triC', 0xb3151b, { roughness: 0.55 })); a.name = 'funda'; pon(new THREE.BoxGeometry(0.052, 0.02, 0.2), M('triB', 0xf2f2ee, { roughness: 0.6 })); return { G, base: 0.03, mano: [0, 0, 0] }; }
    const aro = (R, r, m, d) => { const s = new THREE.Shape(), h = new THREE.Path(), v = (k, i) => { const a = Math.PI / 2 + i * 2 * Math.PI / 3; return [k * Math.cos(a), k * Math.sin(a)]; }; for (const i of [0, 1, 2]) { s[i ? 'lineTo' : 'moveTo'](...v(R, i)); h[i ? 'lineTo' : 'moveTo'](...v(r, i)); } s.holes.push(h); const o = pon(new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }), m, -d / 2, 0.19, 0); o.rotation.y = Math.PI / 2; };
    aro(0.3, 0.205, rojo, 0.012); aro(0.205, 0.145, flu, 0.008); for (const s of [-1, 1]) { const p = pon(new THREE.BoxGeometry(0.34, 0.012, 0.018), neg, 0, 0.012, s * 0.15); p.rotation.y = s * 0.35; } return { G, base: 0, mano: [0, 0.42, 0] };
  }
  if (que === 'bolsa') { const g = new THREE.SphereGeometry(0.2, 20, 14), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const y = P.getY(i), k = y > 0.06 ? 1 - (y - 0.06) * 4.2 : 1; P.setXYZ(i, P.getX(i) * k * (1 + 0.06 * Math.sin(i * 1.7)), Math.max(-0.16, y * 1.15), P.getZ(i) * k * 0.8 * (1 + 0.05 * Math.sin(i * 2.3))); } g.computeVertexNormals(); pon(g, M('bolsa' + (op.color || ''), op.color || 0x2f7d4a, { roughness: 0.75 }), 0, 0.16, 0); return { G, base: 0, mano: [0, 0.38, 0] }; }
  if (que === 'caja') { pon(new THREE.BoxGeometry(0.42, 0.3, 0.34), M('caja', 0xb08a58, { roughness: 0.9 }), 0, 0.15, 0); pon(new THREE.BoxGeometry(0.424, 0.302, 0.05), M('cinta', 0xcdb489, { roughness: 0.5 }), 0, 0.15, 0); return { G, base: 0, mano: [0, 0.16, 0], dos: 0.2 }; }
  if (que === 'garrafa') { pon(new THREE.BoxGeometry(0.2, 0.26, 0.13), M('garrafa' + (op.colorCosa || ''), op.colorCosa || 0x2f7fe0, { roughness: 0.35 }), 0, 0.13, 0); pon(new THREE.CylinderGeometry(0.022, 0.03, 0.05, 14), M('garrafaT', 0xf2f2ee, { roughness: 0.5 }), 0.06, 0.285, 0); pon(new THREE.BoxGeometry(0.11, 0.09, 0.132), M('garrafaE', 0xf4f4f0, { roughness: 0.6 }), 0, 0.13, 0); return { G, base: 0, mano: [0, 0.3, 0] }; }
  if (que === 'cono') { pon(new THREE.CylinderGeometry(0.025, 0.13, 0.46, 24), M('cono', 0xff5a14, { roughness: 0.6 }), 0, 0.26, 0); pon(new THREE.CylinderGeometry(0.062, 0.088, 0.1, 24), M('conoB', 0xf4f4f0, { roughness: 0.4 }), 0, 0.31, 0); pon(new THREE.BoxGeometry(0.32, 0.03, 0.32), M('cono', 0xff5a14), 0, 0.015, 0); return { G, base: 0, mano: [0, 0.48, 0] }; }
  if (que === 'v16') { pon(new THREE.CylinderGeometry(0.05, 0.054, 0.024, 24), M('v16n', 0x1a1b1e, { roughness: 0.6 }), 0, 0.012, 0); pon(new THREE.SphereGeometry(0.046, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), M('v16a', 0xffa31a, { roughness: 0.25, emissive: 0xff8a00, emissiveIntensity: 0.35 }), 0, 0.022, 0); return { G, base: 0, mano: [0, 0.05, 0] }; }
  pon(new THREE.BoxGeometry(0.36, 0.26, 0.12), M('maletin', op.color || 0x5a3b2a, { roughness: 0.6 }), 0, 0.13, 0); const a = pon(new THREE.TorusGeometry(0.055, 0.01, 8, 18, Math.PI), M('asa', 0x2a1c14, { roughness: 0.6 }), 0, 0.26, 0); a.rotation.y = 0; return { G, base: 0, mano: [0, 0.31, 0] };
}

export function creaActua(THREE, VEH, G, p, g, c) {
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), raiz = new THREE.Group(); raiz.name = 'actua:' + p.id; G.add(raiz); const cosas = new THREE.Group(); G.add(cosas);
  const T = taller(THREE, raiz), o = VEH.creaVehiculo('peaton', p.color ?? 0x5b6f8a, { modelo: p.modelo || 'adulto1', casco: p.casco }); raiz.add(o.grupo);
  let malla = null; o.grupo.traverse(x => { if (x.isSkinnedMesh && !malla) malla = x; });
  const cuerpo = malla.parent, B = malla.skeleton.bones, cabeza = cuerpo.children.find(x => x.isMesh && !x.isSkinnedMesh), e = cuerpo.scale.x; malla.frustumCulled = false;
  const brazos = [{ a: B[1], b: B[2] }, { a: B[3], b: B[4] }], piernas = [{ a: B[5], b: B[6], p: B[7] }, { a: B[8], b: B[9], p: B[10] }];
  if (p.agente) { const ag = viste(THREE, o, T, true), k = ag && ag.cabeza ? ag.cabeza.children.filter(x => x.material === T.mats.gorra) : []; if (k[0]) { k[0].scale.y = 0.5; k[0].position.y -= 0.022; } }      // uniforme genérico con chaleco, guantes y gorra (de cerca, la copa más baja)
  // cómo está de pie, quieta
  o.ponRuedas(0, 0, 0); o.grupo.updateMatrixWorld(true); const HIP = cuerpo.position.y, SUELA = 0.08 * e, ZP = 0.082 * e;

  // el chaleco: se abre por la espalda y se cierra por delante (los triángulos, en ese orden)
  const conCh = p.chaleco || g.capas.some(q => q.haz === 'chaleco'), tela = [];
  if (conCh) { const n0 = new Set(cuerpo.children); viste(THREE, o, T, false); for (const m of cuerpo.children) if (!n0.has(m) && m !== cabeza) { const ix = m.geometry.index, P = m.geometry.attributes.position, L = []; for (let i = 0; i < ix.count; i += 3) { const a = ix.getX(i), b = ix.getX(i + 1), d = ix.getX(i + 2), x = (P.getX(a) + P.getX(b) + P.getX(d)) / 3, z = (P.getZ(a) + P.getZ(b) + P.getZ(d)) / 3; L.push([Math.PI - Math.abs(Math.atan2(z, x)), a, b, d]); } L.sort((a, b) => a[0] - b[0]); m.geometry.setIndex(L.flatMap(q => q.slice(1))); m.frustumCulled = false; tela.push({ m, L: L.map(q => q[0]) }); } }
  const ponCh = k => { for (const { m, L } of tela) { m.visible = k > 0.001; if (!m.visible) continue; let i = 0, j = L.length; const w = k >= 1 ? 9 : k * Math.PI; while (i < j) { const h = i + j >> 1; if (L[h] < w) i = h + 1; else j = h; } m.geometry.setDrawRange(0, i * 3); } };
  // el chaleco doblado, en la mano mientras lo coge
  let bulto = null; if (g.capas.some(q => q.haz === 'chaleco')) { bulto = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.05, 0.16, 6, 1, 5), T.mat('chaleco', () => T.std(0xd4f01c))); T.geos.push(bulto.geometry); const P = bulto.geometry.attributes.position; for (let i = 0; i < P.count; i++) P.setY(i, P.getY(i) + 0.014 * Math.sin(P.getX(i) * 60 + P.getZ(i) * 35)); bulto.geometry.computeVertexNormals(); raiz.add(bulto); }
  let movil = null; if (g.capas.some(q => q.haz === 'telefono')) { movil = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.15, 0.01), T.mat('movil', () => T.std(0x16181c, { roughness: 0.3 }))); T.geos.push(movil.geometry); movil.position.set(0.012, -0.335, -0.028); movil.rotation.set(0.1, 0, 0.1); B[4].add(movil); }

  // el cinturón de seguridad, solo si el guion habla de él: cinturon: true (ya lo lleva) o el paso «cinturon»
  let banda = null; const tCint = p.cinturon ? -1 : (g.capas.find(q => q.haz === 'cinturon') || { t1: Infinity }).t1, tCint0 = p.cinturon ? -1 : (g.capas.find(q => q.haz === 'cinturon') || { t0: Infinity }).t0;
  const ponBanda = (S, t) => { if (tCint0 > 1e8) return; if (!banda) { const s = S.s || 1, [x, y, z] = S.hip, cu = new THREE.CatmullRomCurve3([[-0.24, 0.62, s * 0.27], [-0.03, 0.52, s * 0.15], [0.075, 0.38, s * 0.05], [0.12, 0.2, -s * 0.07], [0.1, 0.06, -s * 0.16], [0, -0.03, -s * 0.21]].map(q => V(x + q[0] * 1, y + q[1] * e, z + q[2]))), N = 26, P = [], I = []; for (let i = 0; i <= N; i++) { const q = cu.getPoint(i / N); for (const l of [-1, 1]) P.push(q.x + 0.004, q.y + l * 0.021, q.z + l * s * 0.018); if (i < N) { const a = i * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } } const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); ge.setIndex(I); ge.computeVertexNormals(); T.geos.push(ge); banda = new THREE.Mesh(ge, T.mat('banda', () => T.std(0xe2d9c3, { side: THREE.DoubleSide }))); banda.name = 'cinturon'; banda.raycast = () => {}; raiz.add(banda); } banda.visible = t >= tCint0; banda.geometry.setDrawRange(0, t >= tCint ? Infinity : 0); };

  // cada cosa: dónde está en cada momento (en su sitio, en la mano, colocada)
  const obj = {}; for (const q of g.capas) if (q.haz === 'coge' || q.haz === 'coloca' || q.haz === 'v16') { const k = q.haz === 'v16' ? 'v16' : q.que; const O = obj[k] ||= { ...hazCosa(THREE, T, k, p), pasos: [] }; if (!O.pasos.length) cosas.add(O.G); O.pasos.push(q); }

  const gest = p.lleva || g.capas.some(q => esGesto(q.haz)) ? creaGestos(THREE, T, p, g, c, H, cosas) : null;
  let calva = null; if (gest && g.capas.some(q => q.haz === 'casco')) { const o2 = VEH.creaVehiculo('peaton', p.color ?? 0x5b6f8a, { modelo: p.modelo || 'adulto1' }); let m2 = null; o2.grupo.traverse(x => { if (x.isSkinnedMesh && !m2) m2 = x; }); calva = m2.parent.children.find(x => x.isMesh && !x.isSkinnedMesh); cuerpo.add(calva); calva.visible = false; }      // la cabeza sin casco
  // ---------- articulaciones ----------
  const v1 = V(), v2 = V(), v3 = V(), v4 = V(), v5 = V(), q1 = Q(), q2 = Q(), ABAJO = V(0, -1, 0), Y = V(0, 1, 0), Z = V(0, 0, 1), X = V(1, 0, 0);
  const aCuerpo = (q, dir) => { v5.set(q[0], q[1], q[2]); if (!dir) v5.sub(cuerpo.position); v5.applyQuaternion(q2.copy(cuerpo.quaternion).invert()); return dir ? v5 : v5.divideScalar(e); };
  const dobla = (a, b, la, lb, meta, codo, qa, qb) => {      // deja en qa y qb los giros de los dos tramos para que la punta llegue a «meta» (coordenadas del cuerpo)
    const n = v1.subVectors(meta, a.position), d = lim(n.length(), 0.03, (la + lb) * 0.999); n.normalize(); const ca = lim((la * la + d * d - lb * lb) / (2 * la * d), -1, 1), sa = Math.sqrt(1 - ca * ca);
    const m = v2.copy(codo).addScaledVector(n, -codo.dot(n)); if (m.lengthSq() < 1e-6) m.set(1, 0, 0).addScaledVector(n, -n.x); m.normalize(); const u = v3.copy(n).multiplyScalar(ca).addScaledVector(m, sa); qa.setFromUnitVectors(ABAJO, u);
    const l = v4.copy(n).multiplyScalar(d).addScaledVector(u, -la).normalize(); qb.setFromUnitVectors(ABAJO, l.applyQuaternion(q1.copy(qa).invert()));
  };
  const qa = Q(), qb = Q(), mt = V(), cd = V();
  const ponBrazo = (i, meta, codo, w) => { if (w <= 0.002) return; const l = brazos[i]; mt.copy(aCuerpo(meta)); cd.copy(aCuerpo(codo, true)); dobla(l.a, l.b, H.brazo, H.ante + H.mano, mt, cd, qa, qb); l.a.quaternion.slerp(qa, w); l.b.quaternion.slerp(qb, w); };
  const ponPierna = (i, tob, rod, ang, giro) => { const l = piernas[i]; mt.copy(aCuerpo(tob)); cd.copy(aCuerpo(rod, true)); dobla(l.a, l.b, H.musl, H.pant, mt, cd, l.a.quaternion, l.b.quaternion); q1.copy(cuerpo.quaternion).multiply(l.a.quaternion).multiply(l.b.quaternion).invert(); l.p.quaternion.copy(q1).multiply(q2.setFromAxisAngle(Y, giro)).multiply(new THREE.Quaternion().setFromAxisAngle(Z, ang)); };
  const limpia = () => {      // tronco y brazos en reposo, sin la postura de andar
    B[0].quaternion.identity(); B[11].quaternion.identity(); B[11].position.set(0, 0, 0); brazos.forEach((l, i) => { const s = i ? 1 : -1; l.a.position.set(0, H.hombroY, s * H.hombroZ); l.a.quaternion.setFromEuler(new THREE.Euler(s * -0.07, 0, 0.02)); l.b.quaternion.setFromEuler(new THREE.Euler(0, 0, 0.2)); piernas[i].a.position.set(0, 0, s * H.zCad); }); if (cabeza) { cabeza.position.set(0, H.cuello, 0); cabeza.rotation.set(0, 0, 0); }
  };
  const ponCuerpo = (h, giro, echa, lado = 0) => { cuerpo.position.set(h[0], h[1], h[2]); cuerpo.quaternion.setFromAxisAngle(Y, giro).multiply(q1.setFromAxisAngle(Z, -echa)).multiply(q2.setFromAxisAngle(X, lado)); };

  // ---------- el sitio de cada uno dentro del vehículo ----------
  const sitio = (v, plaza, tipo) => {
    const j = v.ojo || { x: 0.1, y: 1.2, z: -0.37 }, ox = j.x ?? j[0], oy = j.y ?? j[1], oz = Math.abs(j.z ?? j[2]) || 0.37, s = LADO[plaza] || 0;
    if (tipo === 'moto') return { hip: [-0.12, 0.83, 0], echa: 0.12, piso: 0.08, s: 0, vol: [0.42, 1.02, 0] };
    const cam = tipo === 'camion', atras = plaza === 'tizq' || plaza === 'tder', hip = [ox - 0.08 - (atras ? 0.84 : 0), oy - 0.665 * e - 0.02, s * oz];
    return { hip, echa: -0.2, piso: cam ? 1.52 : 0.3, s, cam, vol: [ox + (cam ? 0.5 : 0.42), oy - (cam ? 0.42 : 0.26), s * oz], atras };
  };
  const W = id => (c.media && c.media(id).W) || 1.8;

  function sobre(t, { veh, cabina, puertas }) {
    const b = g.tramo(t), id = b.de, en = id && veh[id] && veh[id].v, tipo = id && c.tipo ? c.tipo(id) : '', dentroVista = !!cabina && cabina === id && (b.tipo === 'sentada' || b.tipo === 'baja' || b.tipo === 'sube');
    raiz.visible = !p.de || !id || !!en; const manos = [], fr = id ? en && en.grupo : null; let mira = null, marco = null, pie = null, giroCab = 0, altoCab = 0;      // manos: [i, meta, codo, peso] en el marco de «raiz»
    if (id) {
      if (!en) { cosas.visible = false; return; } en.grupo.updateWorldMatrix(true, false); en.grupo.matrixWorld.decompose(raiz.position, raiz.quaternion, raiz.scale); raiz.scale.setScalar(1); limpia(); const S = sitio(en, b.plaza, tipo), P = puertas(id);
      if (banda) banda.visible = false; if (b.tipo === 'sentada') { sienta(S, t, P, tipo); ponBanda(S, t); }
      else { const f = b.tipo === 'baja' ? (t - b.t0) / (b.t1 - b.t0) : 1 - (t - b.t0) / (b.t1 - b.t0); (tipo === 'moto' ? deMoto : S.cam ? deCabina : deCoche)(S, lim(f, 0, 1), b, P, c.fuera(id, b.puerta), manos); }
    } else {
      if (banda) banda.visible = false; let x = b.x, y = b.y, h = b.h, alto = 0; raiz.quaternion.identity();
      if (b.tipo === 'anda') {
        const [s, v] = avance(b.C.L, b.v, t - b.t0), f = Math.min(b.C.n - 1.001, s / b.C.PASO), i = f | 0, k = f - i; x = mez(b.C.X[i], b.C.X[i + 1], k); y = mez(b.C.Y[i], b.C.Y[i + 1], k); h = mez(b.C.H[i], b.C.H[i + 1], k); h = b.h0 + Math.atan2(Math.sin(h - b.h0), Math.cos(h - b.h0)) ; if (Math.abs(b.de0 - b.h0) > 0.01 && Math.abs(Math.sin((b.de0 - b.h0) / 2)) < 0.24) { const d = Math.atan2(Math.sin(b.de0 - b.h0), Math.cos(b.de0 - b.h0)); h -= d * (1 - suave((t - b.t0) / 0.5)); } o.ponRuedas(s, 0, v);
      } else if (b.tipo === 'gira') { const f = (t - b.t0) / (b.t1 - b.t0); h = mez(b.h0, b.h1, suave(f)); o.ponRuedas(0, 0, 0); const n = Math.max(1, Math.round(Math.abs(b.h1 - b.h0) / 0.9), Math.ceil(Math.hypot(b.x1 - b.x, b.y1 - b.y) / 0.45)), k = suave(f); x = mez(b.x, b.x1, k); y = mez(b.y, b.y1, k);
        pie = [0, 1].map(i => { const u = lim(f * n * 1.02 - (i ? 0.42 : 0), 0, n), j = Math.min(n - 1, Math.floor(u)), w = lim((u - j) / 0.58, 0, 1), r = (j + suave(w)) / n, a = mez(b.h0, b.h1, r), s = i ? 1 : -1, dx = mez(b.x, b.x1, r) + s * ZP * Math.sin(a) - x, dy = mez(b.y, b.y1, r) - s * ZP * Math.cos(a) - y; return { p: [dx * Math.cos(h) + dy * Math.sin(h), SUELA + 0.055 * Math.sin(Math.PI * w), dx * Math.sin(h) - dy * Math.cos(h)], g: a - h - s * 0.1 }; }); }
      else if (b.tipo === 'salta') { x = b.x0; y = b.y0; limpia(); raiz.position.set(x, 0, -y); }
      else o.ponRuedas(0, 0, 0);
      alto = c.suelo ? c.suelo(x, y) : 0; raiz.position.set(x, alto, -y); raiz.rotation.set(0, h, 0); if (b.tipo === 'salta') barrera(b, (t - b.t0) / (b.t1 - b.t0), manos); else baja_y_coge(t, pie, manos);
    }
    raiz.updateMatrixWorld(true); marco = raiz.matrixWorld.clone().invert(); const mundo = (x, y, z) => v1.set(x, y, z).applyMatrix4(marco).toArray();

    // ---------- lo que hacen las manos y la cabeza ----------
    let chal = p.chaleco ? 1 : 0; if (bulto) bulto.visible = false; if (movil) movil.visible = false;
    const K = gest && { manos, mundo, cuerpo, e, raiz, brazos, sentada: b.tipo === 'sentada', ve: !!en || !id, gira: (a, z) => { giroCab += a; altoCab += z; }, mira: (m, k) => { mira = [m, k]; }, descubre: calva ? si => { calva.visible = si && cabeza.visible; calva.position.copy(cabeza.position); calva.rotation.copy(cabeza.rotation); if (si) cabeza.visible = false; } : null }; if (gest) gest.lleva(t, K);
    for (const q of g.capas) {
      if (q.haz === 'chaleco' && t >= q.t1) chal = 1; if (t < q.t0 || t > q.t1) continue; const f = (t - q.t0) / (q.t1 - q.t0), w = peso(q, t);
      if (gest && esGesto(q.haz)) { gest.aplica(q, f, w, t, K); continue; }
      if (q.haz === 'mira') { const m = suave((t - q.t0) / 0.32) * suave((q.t1 - t) / 0.32); if (q.p) { const a = mundo(q.p[0], 1.1, -q.p[1]); giroCab += m * lim(Math.atan2(-(a[2] - cuerpo.position.z), a[0] - cuerpo.position.x), -1.35, 1.35); } else { giroCab += m * (q.giro || 0) * Math.PI / 180; altoCab += m * (q.alto || 0) * Math.PI / 180; } }
      else if (q.haz === 'chaleco') {      // lo coge, mete un brazo, mete el otro y lo cierra
        chal = f < 0.3 ? 0 : f < 0.72 ? 0.5 * suave((f - 0.3) / 0.42) + 0.02 : 0.52 + 0.48 * suave((f - 0.74) / 0.18); const C = (x, y, z) => { v1.set(x, y, z).multiplyScalar(e).applyQuaternion(cuerpo.quaternion).add(cuerpo.position); return v1.toArray(); }, N = q.dentro ? 0.84 : 1;
        const cg = q.dentro ? [cuerpo.position.x + 0.3, cuerpo.position.y + 0.12, cuerpo.position.z - (LADO[q.plaza] || -1) * 0.42] : C(0.32, 0.12, 0.1), D = clave([[0, ...C(0.26, 0.22, 0.17)], [0.13, ...cg], [0.28, ...C(0.28, 0.3, 0.12)], [0.42, ...C(0.02, 0.62 * N, 0.44)], [0.54, ...C(0.36, 0.24, 0.3)], [0.72, ...C(0.22, 0.3, 0.14)], [0.8, ...C(0.19, 0.12, 0.05)], [0.92, ...C(0.19, 0.38, 0.04)], [1, ...C(0.24, 0.16, 0.16)]], f), I = clave([[0, ...C(0.26, 0.22, -0.17)], [0.28, ...C(0.28, 0.28, -0.1)], [0.46, ...C(0.24, 0.42, -0.02)], [0.62, ...C(0.02, 0.62 * N, -0.42)], [0.74, ...C(0.22, 0.26, -0.14)], [0.8, ...C(0.19, 0.1, -0.04)], [0.92, ...C(0.19, 0.1, -0.05)], [1, ...C(0.24, 0.16, -0.16)]], f);
        manos.push([1, D, [-0.5, -0.8, 0.5], w], [0, I, [-0.5, -0.8, -0.5], w]); altoCab -= (dentroVista ? 0.85 : 0.4) * w; if (f > 0.08 && f < 0.36) { bulto.visible = true; bulto.position.set(...D); bulto.position.y -= 0.03; bulto.scale.setScalar(1 - 0.5 * suave((f - 0.28) / 0.08)); }
      } else if (q.haz === 'abre' || q.haz === 'cierra') {
        const P = puertas(q.de); if (q.sola) continue; const v = veh[q.de] && veh[q.de].v; if (!v) continue; const s = q.s, S = id ? 0 : 1; let m = P && (S && q.haz === 'cierra' && s ? P.borde(q.puerta, 1.02 - 0.0) : P.tirador(q.puerta, !S)); if (!m) continue;
        if (S) { v.grupo.updateWorldMatrix(true, false); v1.set(...m).applyMatrix4(v.grupo.matrixWorld).applyMatrix4(marco); m = v1.toArray(); }
        const i = S ? (s ? (s < 0 ? 1 : 0) : 1) : s < 0 ? 0 : 1, l = brazos[i].a; v2.copy(l.position).multiplyScalar(e).applyQuaternion(cuerpo.quaternion).add(cuerpo.position); const lejos = v2.distanceTo(v3.set(...m)), k = suave((1.0 - lejos) / 0.2);      // si se le va de la mano, la suelta
        manos.push([i, m, S ? [-0.3, -1, i ? 0.5 : -0.5] : [-0.2, -1, s * 0.4], w * k]); if (!s && S) manos.push([0, [m[0], m[1], m[2] - 0.3], [-0.3, -1, -0.5], w * k]); mira = [m, 0.7 * w];
        if (!S && !dentroVista) { const k2 = w * suave((lejos - 0.5) / 0.3); if (k2 > 0) { q1.setFromAxisAngle(X, -s * -0.22 * k2); cuerpo.quaternion.multiply(q1); } }
      } else if (q.haz === 'v16') { const s = LADO[q.plaza] || -1, i = s < 0 ? 0 : 1, V6 = techo(en), h = cuerpo.position; q1.setFromAxisAngle(X, s * 0.3 * suave((f - 0.3) / 0.2) * suave((0.95 - f) / 0.15)); cuerpo.quaternion.multiply(q1); cuerpo.position.z += s * 0.08 * suave((f - 0.3) / 0.2) * suave((0.95 - f) / 0.15);
        const hx = h.x, R = clave([[0, hx + 0.36, h.y + 0.24, h.z + s * 0.1], [0.14, hx + 0.52, h.y + 0.3, h.z - s * 0.22], [0.3, hx + 0.34, h.y + 0.5, h.z + s * 0.12], [0.44, hx + 0.2, V6[1] - 0.22, s * (W(id) / 2 + 0.12)], [0.58, mez(hx, V6[0], 0.6) + 0.06, V6[1] + 0.14, s * (W(id) / 2 - 0.02)], [0.7, V6[0], V6[1] + 0.05, V6[2]], [0.76, V6[0], V6[1] + 0.05, V6[2]], [0.88, hx + 0.2, V6[1] - 0.2, s * (W(id) / 2 + 0.12)], [1, hx + 0.36, h.y + 0.24, h.z + s * 0.1]], f); manos.push([i, R, [0.2, -0.35, s], w]); mira = [R, 0.85 * w]; obj.v16.mano3 = R; }
      else if (q.haz === 'cinturon') { const s = LADO[q.plaza] || 1, h = cuerpo.position, D = clave([[0, h.x + 0.3, h.y + 0.14, h.z + s * 0.1], [0.3, h.x - 0.12, h.y + 0.5, h.z + s * 0.3], [0.42, h.x - 0.12, h.y + 0.5, h.z + s * 0.3], [0.85, h.x + 0.14, h.y + 0.06, h.z - s * 0.2], [1, h.x + 0.14, h.y + 0.06, h.z - s * 0.2]], f); manos.push([s < 0 ? 1 : 0, D, [-0.2, -0.8, -s * 0.6], w]); giroCab += -s * 0.7 * suave((f - 0.05) / 0.2) * suave((0.55 - f) / 0.2); altoCab -= 0.4 * suave((f - 0.55) / 0.15) * w; if (banda) banda.geometry.setDrawRange(0, Math.round(26 * suave((f - 0.42) / 0.43)) * 6); }      // coge la cinta por encima del hombro, la cruza y la engancha
      else if (q.haz === 'adelante') { const s = LADO[q.plaza] || 1, k = suave((t - q.t0) / 0.3) * suave((q.t1 - t) / 0.9); q1.setFromAxisAngle(Z, -0.62 * k); cuerpo.quaternion.multiply(q1); cuerpo.position.x += 0.2 * k; for (const i of [0, 1]) manos.push([i, [cuerpo.position.x + 0.62, cuerpo.position.y + 0.38, cuerpo.position.z + (i ? 0.2 : -0.2)], [0, -0.7, i ? 0.7 : -0.7], k]); altoCab -= 0.3 * k; void s; }      // sin cinturón, el frenazo le echa contra el salpicadero
      else if (q.haz === 'telefono') { if (movil) movil.visible = w > 0.25; v1.set(0.075, 0.665, 0.15).multiplyScalar(e).applyQuaternion(cuerpo.quaternion).add(cuerpo.position); manos.push([1, v1.toArray(), [0.55, -0.9, 0.5], w]); giroCab += 0.16 * w * Math.sin(t * 0.7); altoCab -= 0.06 * w; }
      else if (q.haz === 'senala' && q.p) { const a = mundo(q.p[0], 1.2, -q.p[1]), d = Math.hypot(a[0], a[2]) || 1, i = a[2] > 0 ? 1 : 0, sy = H.hombroY * e + cuerpo.position.y; manos.push([i, [a[0] / d * 0.62, sy + 0.02, a[2] / d * 0.62 + (i ? 0.12 : -0.12)], [0, -1, 0], w]); mira = [[a[0], sy, a[2]], w]; }
      else if (q.haz === 'empuja' && q.p) { const a = mundo(q.p[0], q.alto ?? 1, -q.p[1]); for (const i of [0, 1]) manos.push([i, [a[0], a[1], a[2] + (i ? 0.16 : -0.16)], [-0.3, -1, i ? 0.5 : -0.5], w]); mira = [a, 0.6 * w]; }
    }
    // lo que lleva en la mano mientras anda
    for (const k in obj) { const O = obj[k]; if (k === 'v16') continue; const L = O.pasos; let m = null; for (let j = 0; j < L.length; j++) { const q = L[j], sig = L[j + 1]; if (q.haz === 'coge') { const tm = q.t0 + 0.5 * (q.t1 - q.t0), ts = sig ? sig.t0 + 0.55 * (sig.t1 - sig.t0) : 1e9; if (t >= tm && t < ts) m = { w: suave((t - tm) / 0.4) * (sig ? suave((sig.t0 + 0.12 - t) / 0.3) : 1) }; } else if (!j && t < q.t0 + 0.55 * (q.t1 - q.t0)) m = { w: suave((q.t0 + 0.12 - t) / 0.3) }; }
      O.enMano = !!m; if (m && m.w > 0) { const y = cuerpo.position.y, tri = k === 'triangulo'; if (tri) { manos.push([1, [0.4, y + 0.24, 0.05], [-0.3, -1, 0.4], m.w], [0, [0.4, y + 0.06, -0.14], [-0.3, -1, -0.4], m.w]); } else if (O.dos) for (const i of [0, 1]) manos.push([i, [0.36, y + 0.12, i ? 0.19 : -0.19], [-0.4, -0.9, i ? 0.5 : -0.5], m.w]); else manos.push([1, [0.06, y - 0.04, 0.26], [-0.6, -0.5, 0.4], m.w * 0.85]); } }

    // ---------- se aplica ----------
    for (const [i, m, cod, w] of manos) ponBrazo(i, m, cod, w);
    if (mira && cabeza) { v1.copy(aCuerpo(mira[0])); v1.y -= H.cuello + 0.12; giroCab += mira[1] * lim(Math.atan2(-v1.z, v1.x), -1.2, 1.2); altoCab += mira[1] * lim(Math.atan2(v1.y, Math.hypot(v1.x, v1.z)), -0.8, 0.5); }
    if (cabeza) { if (giroCab || altoCab) { cabeza.rotation.y += lim(giroCab, -1.4, 1.4); cabeza.rotation.z += lim(altoCab, -0.9, 0.6); } cabeza.visible = !dentroVista || !/cond|moto/.test(p.plaza || 'cond'); }
    ponCh(chal); raiz.updateMatrixWorld(true); mirada[0] = lim(giroCab, -1.4, 1.4) * 57.3; mirada[1] = lim(altoCab, -0.9, 0.6) * 57.3 * 0.6; fuera1 = !!cabina && cabina === p.de && !dentroVista; if (cabeza && fuera1 && (p.plaza || 'cond') !== 'cop') cabeza.visible = false;
    if (gest) gest.coloca(t, K);
    // las cosas, donde toque
    cosas.visible = true;
    for (const k in obj) {
      const O = obj[k], L = O.pasos, g3 = O.G; if (k === 'v16') { const q = L[0], f = (t - q.t0) / (q.t1 - q.t0); g3.visible = f > 0.12 && f < 0.72 && !!en; if (g3.visible) { const R = O.mano3 || [0, 0, 0]; g3.position.set(R[0], R[1] - 0.05, R[2]).applyMatrix4(raiz.matrixWorld); g3.quaternion.copy(raiz.quaternion); } continue; }
      if (O.enMano) {
        g3.visible = true; const i = 1, l = brazos[i].b; v1.set(0, -(H.ante + H.mano), 0).applyMatrix4(l.matrixWorld); if (O.dos) { v2.set(0, -(H.ante + H.mano), 0).applyMatrix4(brazos[0].b.matrixWorld); v1.lerp(v2, 0.5); } g3.quaternion.copy(raiz.quaternion); v2.set(...O.mano).applyQuaternion(g3.quaternion); g3.position.copy(v1).sub(v2);
      } else { let q = null, tras = false; for (const z of L) { const tm = z.t0 + (z.haz === 'coge' ? 0.5 : 0.55) * (z.t1 - z.t0); if (t >= tm) { q = z; tras = true; } else if (!q) { q = z; break; } } g3.visible = !!q && !!q.p && (tras ? q.haz === 'coloca' : q.haz === 'coge') && !(q.haz === 'coge' && q.de && t < q.t0 - (q.antes ?? 9)); if (g3.visible) { const a = q.alto || 0; g3.position.set(q.p[0], (c.suelo ? c.suelo(q.p[0], q.p[1]) : 0) + a + O.base, -q.p[1]); g3.rotation.set(0, q.giro != null ? q.giro * Math.PI / 180 : q.h, 0); } }
    }
  }

  // Sentada: caderas en el asiento, pies en el suelo del coche, manos en el volante (quien conduce) o en los muslos
  function sienta(S, t, P, tipo) {
    const [x, y, z] = S.hip; ponCuerpo(S.hip, 0, S.echa); const cond = S.s < 0 && !S.atras || tipo === 'moto';
    if (tipo === 'moto') { const a = c.pose(p.de, t), b = c.pose(p.de, Math.max(0, t - 0.2)), k = t < 0.2 ? 1 : suave(Math.hypot(a.x - b.x, a.y - b.y) / 0.2 / 1.6 - 0.15); for (const i of [0, 1]) { const s = i ? 1 : -1; ponPierna(i, [mez(x + 0.1, x - 0.02, k), mez(S.piso, 0.36, k), s * mez(0.3, 0.19, k)], [1, 0, s * 0.3], 0, -s * 0.2); ponBrazo(i, [S.vol[0], S.vol[1], s * 0.33], [-0.2, -0.6, s], 1); } return; }
    for (const i of [0, 1]) { const s = i ? 1 : -1; ponPierna(i, [x + (S.atras ? 0.5 : 0.68), S.piso + 0.03, z + s * 0.12], [0.3, 1, s * 0.12], 0.25, -s * 0.12); ponBrazo(i, cond ? [S.vol[0] - 0.02, S.vol[1] + 0.04, z + s * 0.17] : [x + 0.3, y + 0.14, z + s * 0.11], [-0.1, -1, s * 0.5], 1); }
  }
  // Del asiento a la acera: gira hacia la puerta, saca un pie, luego el otro, y se levanta agachando la cabeza
  function deCoche(S, f, b, P, F, manos) {
    const [x, y, z] = S.hip, s = b.s, W2 = W(b.de) / 2, bx = F[0], bz = F[1], yaw = -s * Math.PI / 2 * clave([[0, 0], [0.42, 0.8], [0.66, 1], [1, 1]], f)[0], z0 = S.s === s ? z : mez(z, s * Math.abs(z), suave(f / 0.25));      // si baja por el otro lado, antes se cambia de asiento
    ponCuerpo(clave([[0, x, y, z0], [0.26, x, y + 0.02, z0 + s * 0.06], [0.5, x + 0.04, y + 0.01, s * (W2 - 0.4)], [0.72, mez(x, bx, 0.75), Math.max(y + 0.1, 0.62), mez(s * W2, bz, 0.35)], [0.86, bx, HIP * 0.9, mez(s * W2, bz, 0.86)], [1, bx, HIP, bz]], f), yaw, clave([[0, S.echa], [0.28, 0.02], [0.5, 0.38], [0.72, 0.72], [0.86, 0.3], [1, 0]], f)[0]);
    const fi = i => { const l = i ? 1 : -1; return [bx - s * l * ZP, SUELA, bz]; };
    for (const i of [0, 1]) { const l = i ? 1 : -1, de = (l === s) ? 0 : 0.24, d0 = [x + (S.atras ? 0.42 : 0.68), S.piso + 0.03, z0 + l * 0.12], a = fi(i), K = clave([[0, ...d0], [0.1 + de, ...d0], [0.24 + de, mez(d0[0], a[0], 0.6), 0.47, s * (W2 - 0.12)], [0.4 + de, ...a], [1, ...a]], f); ponPierna(i, K, [Math.cos(yaw) * 0.6 + 0.2 * (1 - f), 0.7, -Math.sin(yaw) * 0.6 + l * 0.05], 0.22 * (1 - suave((f - 0.1 - de) / 0.3)), yaw - l * 0.1); }
    const i = s < 0 ? 0 : 1, m = P && P.borde(b.puerta, 1.0), w = suave((f - 0.08) / 0.15) * suave((0.62 - f) / 0.18); if (m) { v1.set(...m); v2.copy(brazos[i].a.position).multiplyScalar(e).applyQuaternion(cuerpo.quaternion).add(cuerpo.position); manos.push([i, m, [0, -1, s * 0.3], w * suave((0.95 - v1.distanceTo(v2)) / 0.2)]); }
    if (S.s === s) manos.push([1 - i, [S.vol[0] - 0.02, S.vol[1] + 0.04, z - s * 0.17], [-0.2, -1, 0], S.atras ? 0 : suave((0.4 - f) / 0.2)]); else manos.push([1 - i, [x + 0.1, y - 0.02, 0], [-0.3, -0.6, 0], suave((0.5 - f) / 0.2)]); giro(f, s);
  }
  const giro = (f, s) => { if (cabeza) { cabeza.rotation.y += s * -0.5 * Math.sin(Math.PI * lim(f / 0.4, 0, 1)); cabeza.rotation.z -= 0.25 * Math.sin(Math.PI * lim((f - 0.4) / 0.5, 0, 1)); } };
  // De la cabina de un camión: de cara a la cabina, agarrada a las dos asas y bajando los peldaños de uno en uno
  function deCabina(S, f, b, P, F, manos) {
    const [x, y, z] = S.hip, s = b.s, W2 = W(b.de) / 2, xb = F[0], zb = F[1], yaw = s * Math.PI / 2 * suave((f - 0.05) / 0.2), PE = [S.piso, 1.0, 0.52, SUELA], ZE = [W2 - 0.18, W2 + 0.0, W2 + 0.04, Math.abs(zb) - 0.0], z0 = S.s === s ? z : mez(z, s * Math.abs(z), suave(f / 0.2));
    const hy = k => (k ? PE[k] + HIP - SUELA * 0.4 : S.piso + HIP * 0.78); ponCuerpo(clave([[0, x, y, z0], [0.12, mez(x, xb, 0.4), y + 0.18, z0 + s * 0.1], [0.26, xb, hy(0), s * (W2 - 0.3)], [0.48, xb, hy(1) - 0.05, s * (W2 + 0.2)], [0.7, xb, hy(2) - 0.05, s * (W2 + 0.26)], [0.9, xb, HIP * 0.97, zb], [1, xb, HIP, zb]], f), yaw, clave([[0, S.echa], [0.2, 0.45], [0.35, 0.3], [0.8, 0.12], [1, 0]], f)[0]);
    for (const i of [0, 1]) { const l = i ? 1 : -1, px = xb + s * l * ZP * 1.2, d0 = [x + 0.55, S.piso + 0.03, z0 + l * 0.12], de = i ? 0.09 : 0, K = [[0, ...d0], [0.06 + de * 0.6, ...d0], [0.2 + de * 0.6, px, PE[0] + 0.04, s * ZE[0]], [0.27 + de, px, PE[0] + 0.04, s * ZE[0]]]; [1, 2, 3].forEach(k => { const a = 0.27 + (k - 1) * 0.215 + de; K.push([a + 0.07, px, PE[k - 1] - 0.1, s * (Math.max(ZE[k], ZE[k - 1]) + 0.14)], [a + 0.12, px, PE[k] + (k < 3 ? 0.06 : 0), s * ZE[k]]); if (k < 3) K.push([a + 0.2, px, PE[k] + 0.06, s * ZE[k]]); }); K.push([1.01, xb + s * l * ZP, SUELA, zb]); ponPierna(i, clave(K, f), [Math.cos(yaw), 0.5, -Math.sin(yaw) + 0.001], -0.1, yaw - l * 0.1); }
    for (const i of [0, 1]) { const l = i ? 1 : -1, y1 = Math.max(1.25, cuerpo.position.y + 0.5); manos.push([i, [xb + s * l * 0.42, y1, s * (W2 - 0.06)], [0, -1, s * 0.5], suave((f - 0.18) / 0.12) * suave((0.93 - f) / 0.08)]); }
  }
  // De la moto: pasa la pierna izquierda por detrás del asiento y queda de pie a la derecha
  function deMoto(S, f, b, P, F, manos) {
    const [x, y] = S.hip, s = b.s; ponCuerpo(clave([[0, x, y, 0], [0.3, x + 0.04, y + 0.12, s * 0.1], [0.62, x, y + 0.12, s * 0.3], [0.85, F[0], HIP * 0.98, F[1]], [1, F[0], HIP, F[1]]], f), 0, clave([[0, S.echa], [0.4, 0.42], [0.7, 0.3], [1, 0]], f)[0], -s * 0.12 * Math.sin(Math.PI * f));
    const ap = s > 0 ? 1 : 0, vu = 1 - ap; ponPierna(ap, clave([[0, x + 0.1, S.piso, s * 0.3], [0.72, x + 0.1, S.piso, s * 0.3], [0.8, x + 0.05, S.piso + 0.06, s * 0.45], [0.9, F[0], SUELA, F[1] + s * ZP], [1, F[0], SUELA, F[1] + s * ZP]], f), [1, 0, s * 0.3], 0, -s * 0.12);
    ponPierna(vu, clave([[0, x + 0.1, S.piso, -s * 0.3], [0.12, x + 0.05, S.piso, -s * 0.3], [0.3, x - 0.42, 0.62, -s * 0.4], [0.44, x - 0.68, 1.02, 0], [0.58, x - 0.42, 0.62, s * 0.42], [0.74, F[0] - 0.05, SUELA, F[1] - s * ZP], [1, F[0], SUELA, F[1] - s * ZP]], f), [0.7, 0.2, -s * 0.6], -0.5 * Math.sin(Math.PI * lim(f / 0.74, 0, 1)), s * 0.12);
    for (const i of [0, 1]) { const l = i ? 1 : -1; manos.push([i, [S.vol[0], S.vol[1], l * 0.33], [-0.2, -0.6, l], suave(((l === s ? 0.95 : 0.8) - f) / 0.15)]); }
  }
  // Por encima de la barrera: apoya la mano, pasa una pierna, se sienta casi en ella y pasa la otra
  function barrera(b, f, manos) {
    f = lim(f, 0, 1); const D = Math.hypot(b.x1 - b.x0, b.y1 - b.y0), m = D / 2, A = b.alto + 0.16; ponCuerpo(clave([[0, 0, HIP, 0], [0.28, m - 0.2, HIP, 0], [0.5, m, Math.max(HIP * 0.97, b.alto + 0.16), 0], [0.74, m + 0.2, HIP, 0], [1, D, HIP, 0]], f), clave([[0, 0], [0.3, 0.5], [0.7, 0.5], [1, 0]], f)[0], clave([[0, 0], [0.25, -0.1], [0.5, 0.2], [0.75, 0.25], [1, 0]], f)[0]);
    ponPierna(1, clave([[0, 0, SUELA, ZP], [0.1, 0, SUELA, ZP], [0.26, m - 0.16, A, ZP + 0.05], [0.34, m + 0.14, A, ZP], [0.48, m + 0.3, SUELA, ZP], [0.82, m + 0.3, SUELA, ZP], [0.9, mez(m + 0.3, D, 0.6), SUELA + 0.07, ZP], [1, D, SUELA, ZP]], f), [1, 0.4, 0.5], 0, -0.1); ponPierna(0, clave([[0, 0, SUELA, -ZP], [0.5, 0, SUELA, -ZP], [0.64, m - 0.18, A, -ZP - 0.05], [0.72, m + 0.14, A, -ZP], [0.86, D, SUELA, -ZP], [1, D, SUELA, -ZP]], f), [1, 0.4, -0.4], -0.35 * Math.sin(Math.PI * lim((f - 0.45) / 0.3, 0, 1)), 0.1);
    manos.push([0, [m, b.alto + 0.03, -0.34], [-0.4, -0.2, -1], suave((f - 0.08) / 0.12) * suave((0.85 - f) / 0.12)]); if (cabeza) cabeza.rotation.z -= 0.35 * Math.sin(Math.PI * f);
  }
  // De pie: agacharse a coger, a colocar o a mirar, con los pies quietos
  function baja_y_coge(t, pie, manos) {
    let k = 0, meta = null, dos = false; for (const q of g.capas) if ((q.haz === 'coge' || q.haz === 'coloca' || q.haz === 'agacha') && t > q.t0 && t < q.t1) { const D = q.t1 - q.t0, w = suave((t - q.t0) / Math.min(D * 0.42, 1.3)) * suave((q.t1 - t) / Math.min(D * 0.36, 1.2)); raiz.updateMatrixWorld(true); const O = obj[q.que], a = q.alto ?? (q.haz === 'agacha' ? 0.75 : 0); if (q.p) { v1.set(q.p[0], a + raiz.position.y, -q.p[1]).applyMatrix4(q0m.copy(raiz.matrixWorld).invert()); meta = [v1.x, a + (O ? O.mano[1] + O.base : 0.1), v1.z]; } k = w * lim((1.05 - (meta ? meta[1] : 0.5)) / 0.65, 0.12, 1) ; if (q.haz === 'agacha') k = 0.95 * w; if (q.haz !== 'agacha' && meta) { dos = O && O.dos; manos.push([1, dos ? [meta[0], meta[1], meta[2] + O.dos] : meta, [-0.4, -0.6, 0.6], w]); if (dos || q.que === 'triangulo') manos.push([0, [meta[0], meta[1] - (dos ? 0 : 0.12), meta[2] - (dos ? O.dos : 0.12)], [-0.4, -0.6, -0.6], w]); } else if (q.haz === 'agacha') for (const i of [0, 1]) manos.push([i, [0.36, 0.52, i ? 0.13 : -0.13], [-0.3, -0.5, i ? 0.6 : -0.6], w]); }
    if (!k && !pie) return; const P = pie || [0, 1].map(i => ({ p: [k * (i ? -0.16 : 0.1), SUELA + (i ? 0.03 * k : 0), (i ? 1 : -1) * ZP * (1 + 0.5 * k)], g: -(i ? 1 : -1) * 0.12 }));
    if (k) { cuerpo.position.y = mez(cuerpo.position.y, 0.5 * e, k); cuerpo.position.x -= 0.1 * k; cuerpo.quaternion.setFromAxisAngle(Z, -0.62 * k); if (cabeza) cabeza.rotation.z -= 0.15 * k; }
    for (const i of [0, 1]) ponPierna(i, P[i].p, [1, 0.3, (i ? 1 : -1) * 0.25], i && k ? -0.5 * k : 0, P[i].g);
  }
  const q0m = new THREE.Matrix4(), mirada = [0, 0]; let fuera1 = false;
  // los ojos de quien ha bajado: la altura es la de estar de pie o agachada, sin el vaivén del paso
  const ojos = () => { const m = cuerpo.matrixWorld, a = V(0.1, H.cuello + 0.15, 0).applyMatrix4(m), d = V(1, 0, 0).transformDirection(raiz.matrixWorld), y = 2 * Math.atan2(cuerpo.quaternion.y, cuerpo.quaternion.w); return { p: a.toArray(), h: Math.atan2(-d.z, d.x) + y, alto: 0 }; };
  // dónde se deja la luz: en el techo, hacia el lado de quien la pone, donde llega el brazo
  const techos = new WeakMap(); function techo(v) { let r = techos.get(v); if (r) return r; const s = LADO[p.plaza] || -1, S = sitio(v, p.plaza || 'cond', ''), z = s * (W(p.de) / 2 - 0.36), x = S.hip[0] - 0.02; v.grupo.updateWorldMatrix(true, true); const ra = new THREE.Raycaster(v1.set(x, 4.5, z).clone().applyMatrix4(v.grupo.matrixWorld), V(0, -1, 0)), L = []; for (const m of v.grupo.children) if (m.name.startsWith('modelo:')) m.traverse(o => { if (o.isMesh && !/^(espejo|haz|cono)/.test(o.name)) L.push(o); }); const q = ra.intersectObjects(L, false)[0]; r = [x, q ? v1.copy(q.point).applyMatrix4(v.grupo.matrixWorld.clone().invert()).y : 1.45, z]; techos.set(v, r); return r; }
  return { p, g, raiz, cuerpo, cabeza, sobre, mirada, ojos, techo, ventana: gest && gest.ventana, v16: g.capas.find(q => q.haz === 'v16') || null, libera() { malla.skeleton.dispose(); T.libera(); raiz.removeFromParent(); cosas.removeFromParent(); } };
}

// ---------- Para las escenas: monta todas las personas de «actuan» y las puertas que toquen ----------
// Sitios en el marco del vehículo, [delante, derecha]: donde queda de pie al bajar y desde donde se abre o se cierra cada puerta sin que la hoja le dé
// las puertas de un vehículo; si la cabina va colgada más adelante (camión rígido), las medidas se devuelven en el marco del vehículo entero
function puertasEn(THREE, creaPuertas, v, pide) {
  const g = v.grupo.children.some(o => o.name.startsWith('modelo:')) ? null : v.grupo.children.find(o => o.name === 'cabeza'); if (!g) return creaPuertas(THREE, v, pide);
  const P = creaPuertas(THREE, Object.assign(Object.create(v), { grupo: g, clave: 'man_tgx' }), pide), m = f => (...a) => { const r = f(...a); return r && [r[0] + g.position.x, r[1] + g.position.y, r[2]]; };
  return { ...P, borde: m(P.borde), tirador: m(P.tirador) };
}
export function sitios(sim) {
  const de = id => sim.actores.find(a => a.d.id === id), tipo = id => { const t = (de(id) || { d: { tipo: '' } }).d.tipo; return /^camion|^rigido/.test(t) ? 'camion' : /^moto|^ciclomotor/.test(t) ? 'moto' : t; };
  const media = id => (de(id) || { T: { L: 4.3, W: 1.8 } }).T, ancho = id => (tipo(id) === 'camion' ? 2.55 : media(id).W);
  const dx = id => (/^rigido/.test((de(id) || { d: { tipo: '' } }).d.tipo) ? 1.7 : 0);      // el rígido lleva la misma cabina, más adelante
  return { tipo, media: id => ({ L: media(id).L, W: ancho(id) }),
    fuera(id, pl) { const s = LADO[pl] || 1, W = ancho(id) / 2, k = tipo(id); return k === 'moto' ? [-0.1, s * 0.6] : k === 'camion' ? [2.3 + dx(id), s * (W + 0.5)] : [pl === 'tizq' || pl === 'tder' ? -0.8 : 0.02, s * (W + 0.42)]; },
    puesto(id, q) { const s = LADO[q], W = ancho(id) / 2; if (tipo(id) === 'camion') return s ? [1.32 + dx(id), s * (W + 0.42), 0] : null; if (q === 'porton') return [-media(id).L / 2 - 0.62, 0, 0]; return s ? [q[0] === 't' ? -1.56 : -0.62, s * (W + 0.4), s * 0.35] : null; } };
}
// amb: { cuando, pose(id, t) → { x, y, h }, punto(p, t) → [x, y], suelo(x, y) }
export function montaActuan(THREE, VEH, G, sim, lista, amb, creaPuertas, puertaEn, ponGuion, creaPlanos) {
  const c = { ...sitios(sim), ...amb }, Ps = lista.map(p => ({ p, g: ponGuion(p, c) })), pide = {}, orden = {}, hojas = {}, figs = []; let ult = 0;
  for (const { g } of Ps) for (const q of g.puertas) { (pide[q.de] ||= new Set()).add(q.puerta); (orden[q.de + ':' + q.puerta] ||= []).push(q); } for (const k in orden) orden[k].sort((a, b) => a.t0 - b.t0);
  const choferes = new WeakMap(), dentro = {}; for (const { p } of Ps) if (p.de && (p.plaza || 'cond') === 'cond' || p.plaza === 'moto') dentro[p.de] = p.id;
  const puertasDe = id => (hojas[id] && hojas[id].P) || null;
  function sobre(t, q) {
    const { veh, cabina } = q; for (const id in pide) { const o = veh[id]; if (!o) continue; let h = hojas[id]; if (!h || h.v !== o.v) { if (h && h.P) h.P.libera(); h = hojas[id] = { v: o.v, P: null, pend: true }; Promise.resolve(o.v.listo).then(() => { if (hojas[id] === h && !muerto) { h.P = puertasEn(THREE, creaPuertas, o.v, [...pide[id]]); h.pend = false; } }); } if (h.P) { const a = amb.pose(id, t), b = amb.pose(id, Math.max(0, t - 0.1)), v = Math.hypot(a.x - b.x, a.y - b.y) * 10; for (const k of pide[id]) { let w = puertaEn(orden[id + ':' + k] || [], t); if (w > 0.02 && v > 0.5) w += Math.min(1, v / 8) * (0.012 + w * 0.16) * (Math.sin(t * 11) * 0.6 + Math.sin(t * 17.3) * 0.4); h.P.pon(k, w); } } }      // suelta y en marcha, golpetea
    if (!figs.length) for (const { p, g } of Ps) figs.push(creaActua(THREE, VEH, G, p, g, c)); ult = t;
    for (const f of figs) { f.sobre(t, { veh, cabina, puertas: id => puertasDe(id) }); const V6 = f.v16, o = V6 && veh[f.p.de]; if (o) { const l = o.v.grupo.getObjectByName('v16'), P = puertasDe(f.p.de), s = f.p.plaza || 'cond', r = f.techo(o.v); if (l && t >= V6.t0) l.position.set(...r); if (P && P.ventanilla) P.ventanilla(s, suave((t - V6.t0) / 0.9) * suave((V6.t1 + 1 - t) / 0.9)); } if (f.ventana) { const P = puertasDe(f.p.de); if (P && P.ventanilla) P.ventanilla(f.p.plaza || 'cond', f.ventana(t)); } }
    // quien conduce de siempre se quita: su sitio lo ocupa la figura que actúa
    for (const id in dentro) { const o = veh[id]; if (!o) continue; let L = choferes.get(o.v); if (!L || (!L.length && Math.random() < 0.1)) { L = []; const moto = c.tipo(id) === 'moto'; o.v.grupo.traverse(x => { if (x.name === 'chofer' || moto && x.name === 'persona') L.push(x); }); choferes.set(o.v, L); } for (const x of L) x.visible = false; }
  }
  let muerto = false; const planos = creaPlanos ? creaPlanos(Ps, c) : null, mz = (a, b, f) => a + (b - a) * f;
  // la cámara de siempre se va acercando al encuadre de la acción
  const plano = (t, p, q) => { const k = planos && planos.en(t); if (!k) return; p.set(mz(p.x, k.p[0], k.w), mz(p.y, k.p[1], k.w), mz(p.z, k.p[2], k.w)); q.set(mz(q.x, k.q[0], k.w), mz(q.y, k.q[1], k.w), mz(q.z, k.q[2], k.w)); };
  // desde dentro: hacia dónde gira la cabeza quien conduce ([grados a la izquierda, arriba]) y, si ha bajado, sus ojos
  const deId = id => figs.find(f => dentro[id] === f.p.id);
  const giro = (id, t) => { const f = deId(id); return f && f.mirada && (f.mirada[0] || f.mirada[1]) ? f.mirada : null; };
  const ojos = (id, t) => { const f = deId(id); if (!f) return null; const b = f.g.tramo(t); if (b.tipo === 'sentada' || (b.tipo === 'baja' && t < b.t0 + 0.35 * (b.t1 - b.t0)) || (b.tipo === 'sube' && t > b.t1 - 0.35 * (b.t1 - b.t0))) return null; return f.ojos(); };
  return { Ps, hojas: puertasDe, plano, giro, ojos, planos, c, figs, ponTiempo() {}, sobre, hechos: Object.assign({}, ...Ps.map(({ p, g }) => Object.fromEntries(Object.entries(g.hechos).map(([k, v]) => [p.id + '.' + k, v])))), libera() { muerto = true; for (const f of figs) f.libera(); for (const id in hojas) if (hojas[id].P) hojas[id].P.libera(); } };
}

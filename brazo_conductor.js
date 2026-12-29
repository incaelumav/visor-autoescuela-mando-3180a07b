// brazo_conductor.js — señales con el brazo de quien conduce, sacándolo por la ventanilla (RGC art. 109.2 y 86.1), el pañuelo (art. 70.1) y la bandera que se
// lleva desde un vehículo (anexo I, 1.2). Quien conduce es la figura de persona_actua.js, sentada en su sitio: baja el cristal, se arrima a la puerta y saca el brazo.
// No importa three: se le pasa. Lo monta piezas_x_orden.js con el campo «avisaBrazo» de la escena o de la versión:
//
//   avisaBrazo: [{ de: 'B', plaza: 'cond' | 'cop', modelo: 'adulto2', color: 0x7a4038, bandera: 'roja' | 'verde' | 'amarilla',
//              gestos: [{ t: segundo, o tras: 'B:suceso' con mas: segundos, gesto, dur }] }]
//   gesto:  'izq'      brazo horizontal, palma hacia abajo: se va hacia ese lado (109.2.a)      'der'    doblado hacia arriba, palma extendida: se va al contrario (109.2.a)
//           'atras'    horizontal, palma hacia atrás: marcha atrás (109.2.b)                    'frena'  de arriba abajo, corto y rápido: va a frenar o a pararse (109.2.c)
//           'pasa'     de atrás adelante, con el dorso hacia atrás: «puedes adelantarme» (86.1)   'panuelo'  agita un pañuelo blanco (70.1)       'bandera'  la sostiene en alto
// Marco del vehículo: x delante, y arriba, z a su derecha. Todo sale del segundo t: vale hacia delante y hacia atrás.
import { creaActua } from './persona_actua.js?v=20f5df1032';
import { ponGuion, suave } from './persona_guion.js?v=20f5df1032';
import { creaPuertas, puertasDe } from './puertas.js?v=20f5df1032';
import { taller } from './piezas_util.js?v=20f5df1032';

export const GESTOS = ['izq', 'der', 'atras', 'frena', 'pasa', 'panuelo', 'bandera'];
const LADO = { cond: -1, cop: 1 }, H = { brazo: 0.28, ante: 0.26, hombroY: 0.478, hombroZ: 0.178 };
// → [brazo, antebrazo, palma]: hacia dónde va cada tramo y hacia dónde mira la palma, en el marco del vehículo (s: −1 izquierda, 1 derecha)
export function postura(gesto, t, s) {
  if (gesto === 'der') return [[0.04, -0.1, s], [0.1, 1, s * 0.1], [1, 0, 0]];
  if (gesto === 'atras') return [[-0.08, 0.02, s], [-0.12, 0.03, s], [-1, 0, 0]];
  if (gesto === 'frena') { const k = 0.3 * Math.sin(t * 2 * Math.PI * 2.1) - 0.12; return [[0.02, k * 0.75, s], [0.02, k * 1.25, s], [0, -1, 0]]; }
  if (gesto === 'pasa') { const k = -0.75 * Math.cos(t * 2 * Math.PI * 0.75); return [[k * 0.55 + 0.1, 0, s], [k, 0.02, s], [1, 0, 0]]; }
  if (gesto === 'panuelo') { const k = Math.sin(t * 2 * Math.PI * 1.25); return [[0.02, 0.3, s], [0.25 * k, 0.75 + 0.12 * Math.cos(t * 2 * Math.PI * 2.5), s * 0.75], [1, 0, 0]]; }
  if (gesto === 'bandera') { const k = Math.sin(t * 2 * Math.PI * 0.32); return [[0.06, 0.05, s], [0.1 + 0.06 * k, 0.62, s], [1, 0, 0]]; }
  return [[0, 0, s], [0, 0.02, s], [0, -1, 0]];
}
// qué gesto hay en t, y cuánto está sacado el brazo (0 dentro … 1 fuera del todo)
export function gestoEn(G, t) { let r = null, w = 0; for (const q of G) { const k = suave((t - q.t0) / 0.75) * suave((q.t1 - t) / 0.7); if (t > q.t0 && t < q.t1 && k >= w) { r = q; w = k; } } return r && { q: r, w }; }
export const ponGestos = (p, cuando) => (p.gestos || []).map(q => { const t0 = q.tras ? cuando(q.tras, q.mas || 0) : q.t ?? 0; return { gesto: q.gesto, t0, t1: t0 + (q.dur ?? 3) }; }).filter(q => q.t0 < 1e8).sort((a, b) => a.t0 - b.t0);

const COLOR = { roja: 0xd6121c, verde: 0x0f9a43, amarilla: 0xffd000, blanca: 0xf6f5f0 };
// Una tela que ondea: a × l metros, cogida por su lado «x = 0» (la bandera) o por una esquina (el pañuelo). ondea(t, viento)
export function hazTela(THREE, T, color, l, a, esquina) {
  const n = 18, m = 12, g = new THREE.PlaneGeometry(l, a, n, m), P = g.attributes.position, B = P.array.slice(), mat = T.mat('tela' + color, () => T.std(color, { roughness: 0.85, side: THREE.DoubleSide, emissive: color, emissiveIntensity: 0.16 })), o = new THREE.Mesh(g, mat); T.geos.push(g); o.castShadow = true; o.frustumCulled = false; o.userData.sinAbollar = true;
  const ondea = (t, viento = 1) => { for (let i = 0; i < P.count; i++) { const u = (B[i * 3] + l / 2) / l, v = B[i * 3 + 1] / a, d = esquina ? Math.hypot(u, 0.5 - v) : u, cae = (1 - Math.min(1, viento)) * d; P.setXYZ(i, l * u * (0.96 - 0.3 * cae), v * a * (esquina ? 0.5 + 0.5 * Math.min(1, d) : 1) - (0.16 + 0.75 * cae) * d * d * l, 0.13 * l * d * Math.sin(8 * u - t * (6 + 5 * viento) + 2.4 * v) + 0.05 * l * d * Math.sin(15 * u - t * 13 + v)); } P.needsUpdate = true; g.computeVertexNormals(); };
  ondea(0); return { o, ondea };
}

// La luna de una puerta, quitada (modelos sin puertas fichadas en puertas.js): los triángulos de cristal a la altura de esa plaza
function quitaLuna(THREE, v, s) {
  const L = [], g = v.grupo, inv = new THREE.Matrix4(), M = new THREE.Matrix4(), p = new THREE.Vector3(), ox = (v.ojo && v.ojo.x) ?? 0.1; g.updateWorldMatrix(true, true); inv.copy(g.matrixWorld).invert();
  g.traverse(o => { if (!o.isMesh || !/cristal/.test(o.name) || o.name.startsWith('espejo')) return; const G = o.geometry, P = G.attributes.position, ix = G.index, n = ix ? ix.count : P.count, q = []; M.multiplyMatrices(inv, o.matrixWorld);
    for (let i = 0; i < n; i += 3) { const k = [0, 1, 2].map(j => (ix ? ix.getX(i + j) : i + j)), c = [0, 0, 0]; let xa = -9, xb = 9; for (const j of k) { p.fromBufferAttribute(P, j).applyMatrix4(M); c[0] += p.x / 3; c[1] += p.y / 3; c[2] += p.z / 3; xa = Math.max(xa, p.x); xb = Math.min(xb, p.x); } if (c[2] * s > 0.42 && c[0] > ox - 0.5 && c[0] < ox + 0.62 && c[1] > 0.8 && xa < ox + 0.95) continue; q.push(...k); }
    if (q.length < n) { const h = new THREE.BufferGeometry(); for (const a in G.attributes) h.setAttribute(a, G.attributes[a]); h.setIndex(q); h.userData.version = true; L.push([o, G]); o.geometry = h; } });
  return { pon() {}, libera() { for (const [o, G] of L) { o.geometry.dispose(); o.geometry = G; } } };
}

// c: lo que piden persona_guion.js y persona_actua.js (sitios(sim) y ambiente(sim, cuando))
export function creaBrazo(THREE, VEH, grupo, p, c) {
  const plaza = p.plaza || 'cond', s = LADO[plaza], id = 'brazo-' + p.de + plaza, G = ponGestos(p, c.cuando), g = ponGuion({ id, de: p.de, plaza, guion: [] }, c);
  const f = creaActua(THREE, VEH, grupo, { id, de: p.de, plaza, modelo: p.modelo || 'adulto2', color: p.color ?? 0x7a4038, guion: [] }, g, c), T = taller(THREE, grupo);
  const cu = f.cuerpo, malla = cu.children.find(o => o.isSkinnedMesh), B = malla.skeleton.bones, e = cu.scale.x, mio = s < 0 ? [B[1], B[2]] : [B[3], B[4]], otro = s < 0 ? [B[3], B[4]] : [B[1], B[2]];
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), ABAJO = V(0, -1, 0), X = V(1, 0, 0), qi = Q(), qa = Q(), qb = Q(), qc = Q(), m4 = new THREE.Matrix4(), v1 = V(), v2 = V(), v3 = V(), v4 = V();
  // la mano abierta, con los dedos extendidos: la de la figura va floja y de lejos parece un puño. Se le quita y se pone esta, del color de su piel
  const abierta = new THREE.Group(); {
    const g0 = malla.geometry, A = g0.attributes, ix = g0.index, q = [], hueso = s < 0 ? 2 : 4, SA = Math.sin(0.45), CA = Math.cos(0.45), lejos = k => { const z = A.position.getZ(k); if (z * s < 0.1) return false; let w = 0; for (let j = 0; j < 4; j++) if (A.skinIndex.getComponent(k, j) === hueso) w += A.skinWeight.getComponent(k, j); return w > 0.5 && (Math.abs(z) - H.hombroZ) * SA - (A.position.getY(k) - H.hombroY) * CA > 0.535; };
    for (let k = 0; k < ix.count; k += 3) { const t = [ix.getX(k), ix.getX(k + 1), ix.getX(k + 2)]; if (!t.every(lejos)) q.push(...t); } if (q.length < ix.count) { const g1 = new THREE.BufferGeometry(); for (const n in A) g1.setAttribute(n, A[n]); g1.setIndex(q); g1.boundingSphere = g0.boundingSphere; g1.boundingBox = g0.boundingBox; malla.geometry = g1; T.geos.push(g1); }
    const piel = T.mat('piel', () => T.std(0xd9a183, { roughness: 0.62 })), pon = (geo, x, y, z) => { const o = new THREE.Mesh(geo, piel); T.geos.push(geo); o.position.set(x, y, z); o.castShadow = true; o.userData.sinAbollar = true; abierta.add(o); return o; };
    const mu = pon(new THREE.CylinderGeometry(0.03, 0.0275, 0.07, 20), 0, 0.012, 0); mu.scale.z = 0.8; pon(new THREE.SphereGeometry(1, 22, 16), 0.001, -0.062, 0).scale.set(0.047, 0.058, 0.0185);
    [[-0.033, 0.05, 0.0088], [-0.0112, 0.067, 0.0095], [0.0112, 0.072, 0.0097], [0.0335, 0.063, 0.0093]].forEach(([x, l, r], k) => { const d = pon(new THREE.CapsuleGeometry(r, l, 5, 12), x * 1.12, -0.1 - l / 2 + (k === 0 ? 0.012 : k === 3 ? 0.004 : 0), 0); d.rotation.z = x * 2.2; });
    const pu = pon(new THREE.CapsuleGeometry(0.0112, 0.052, 5, 12), 0.056, -0.064, -s * 0.004); pu.rotation.z = 0.75; abierta.position.y = -0.262; abierta.scale.setScalar(1.12); mio[1].add(abierta);
  }
  // giro que lleva −Y a «dir» con la palma (que en la figura mira hacia el cuerpo) hacia «palma»
  const base = (dir, palma, q) => { v1.set(...dir).applyQuaternion(qi).normalize(); v2.set(...palma).applyQuaternion(qi); v2.addScaledVector(v1, -v2.dot(v1)).normalize(); const y = v1.clone().negate(), z = v2.clone().multiplyScalar(-s), x = y.clone().cross(z); return q.setFromRotationMatrix(m4.makeBasis(x, y, z)); };
  // la mano que se queda en el volante, aunque el cuerpo se arrime a la puerta
  const alVolante = meta => { const l = otro, la = H.brazo, lb = 0.3; v1.set(...meta).sub(cu.position).applyQuaternion(qi).divideScalar(e).sub(l[0].position); const d = Math.min(v1.length(), (la + lb) * 0.999); v1.normalize(); const ca = Math.max(-1, Math.min(1, (la * la + d * d - lb * lb) / (2 * la * d))), sa = Math.sqrt(1 - ca * ca); v2.set(-0.1, -1, -s * 0.5).applyQuaternion(qi); v2.addScaledVector(v1, -v2.dot(v1)).normalize(); v3.copy(v1).multiplyScalar(ca).addScaledVector(v2, sa); qa.setFromUnitVectors(ABAJO, v3); v4.copy(v1).multiplyScalar(d).addScaledVector(v3, -la).normalize().applyQuaternion(qc.copy(qa).invert()); l[0].quaternion.copy(qa); l[1].quaternion.setFromUnitVectors(ABAJO, v4); };
  // el pañuelo o la bandera, en la mano
  let tela = null, asta = null; const color = p.bandera ? COLOR[p.bandera] : COLOR.blanca, conPa = G.some(q => q.gesto === 'panuelo');
  if (p.bandera) { tela = hazTela(THREE, T, color, 0.78, 0.56, false); asta = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 1.15, 10), T.mat('asta', () => T.std(0xe8e4da, { roughness: 0.5 }))); T.geos.push(asta.geometry); asta.castShadow = true; asta.position.y = 0.42; }
  else if (conPa) tela = hazTela(THREE, T, color, 0.38, 0.34, true);
  const mano = new THREE.Group(); mano.name = p.bandera ? 'bandera-' + p.bandera : 'panuelo'; if (tela) { if (asta) { mano.add(asta); tela.o.position.y = 0.7; } mano.add(tela.o); grupo.add(mano); }
  let luna = null, muerto = false, choferes = null;
  function sobre(t, q) {
    const o = q.veh[p.de]; f.sobre(t, { ...q, puertas: () => null }); if (!o) { mano.visible = false; return; }
    if (!luna || luna.v !== o.v) { if (luna && luna.P) luna.P.libera(); const l = luna = { v: o.v, P: null }; Promise.resolve(o.v.listo).then(() => { if (muerto || luna !== l) return; const ficha = puertasDe(o.v.clave); l.P = ficha.includes(plaza) ? creaPuertas(THREE, o.v, [plaza]) : quitaLuna(THREE, o.v, s); l.fichada = ficha.includes(plaza); }); }
    if (!choferes || choferes.v !== o.v || !choferes.L.length) { choferes = { v: o.v, L: [] }; if (plaza === 'cond') o.v.grupo.traverse(x => { if (x.name === 'chofer') choferes.L.push(x); }); } for (const x of choferes.L) x.visible = false;
    const k = gestoEn(G, t), w = k ? k.w : 0; if (luna.fichada && luna.P) { luna.P.pon(plaza, 0); let a = 0; for (const z of G) a = Math.max(a, suave((t - z.t0 + 1) / 0.9) * suave((z.t1 + 1.2 - t) / 0.9)); luna.P.ventanilla(plaza, a); }
    mano.visible = !!tela && w > 0.35; if (!k) return;
    const vol = [cu.position.x + 0.48, cu.position.y + 0.42, cu.position.z - s * 0.17], P = postura(k.q.gesto, t - k.q.t0, s);
    cu.position.z += s * 0.17 * w; cu.quaternion.premultiply(qa.setFromAxisAngle(X, s * 0.2 * w)); qi.copy(cu.quaternion).invert(); if (plaza === 'cond') alVolante(vol);
    const h = mio[0].position; h.set(0, H.hombroY + 0.012 * w, s * (H.hombroZ - 0.012 * w));
    base(P[1], P[2], qb); qa.setFromUnitVectors(ABAJO, v1.set(...P[0]).applyQuaternion(qi).normalize()); base(P[0], P[2], qc); qa.slerp(qc, 0.55); mio[0].quaternion.slerp(qa, w); mio[1].quaternion.slerp(qa.invert().multiply(qb), w);
    if (f.cabeza) f.cabeza.rotation.x += -s * 0.1 * w; f.raiz.updateMatrixWorld(true);
    if (tela) { v1.set(0, -0.33, 0).applyMatrix4(mio[1].matrixWorld); mano.position.copy(v1); const a = c.pose(p.de, t), b = c.pose(p.de, Math.max(0, t - 0.2)), vel = Math.hypot(a.x - b.x, a.y - b.y) / Math.max(0.05, Math.min(0.2, t || 0.2)); mano.rotation.set(0, a.h + Math.PI + (p.bandera ? 0.2 : 0.35) * -s, 0); if (asta) { mano.rotation.set(0, a.h + Math.PI, 0); mano.rotateX(-s * 0.12); } tela.ondea(t, Math.min(1.2, 0.35 + vel / 12)); mano.scale.setScalar(suave((w - 0.35) / 0.4) || 0.01); }
  }
  return { p, G, sobre, ponTiempo() {}, libera() { muerto = true; if (luna && luna.P) luna.P.libera(); f.libera(); T.libera(); mano.removeFromParent(); } };
}

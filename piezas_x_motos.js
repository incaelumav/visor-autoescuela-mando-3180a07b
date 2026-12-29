// piezas_x_motos.js — lo que se ve en «Motos al límite» (escenas_x_motos.js). Lo llama piezas_nuevas.js. No importa three: se le pasa.
//  · el cuerpo de quien cae: coloca los huesos de la figura donde dice caida_moto.js (sim.tras.cuerpo), con un paso suave desde que iba sentado;
//  · la moto antes de caer (actor.meneo): manillar que se sacude, rueda de atrás que patina o se bloquea;
//  · huellas de goma, rayón y chispas de la moto al resbalar, y polvo;
//  · el medidor de agarre: un círculo junto a la moto. El borde es lo que da la goma; el punto, lo que se le pide (a los lados, girar; arriba, gas; abajo, freno);
//  · lo que hay en el suelo (esc.motos.suelo): junta o raíl, zanja de obra, grietas selladas y parche.
// Todo sale del segundo t: la línea de tiempo puede ir hacia atrás o saltar.
import { estado, DT, wrap } from './sim.js?v=c841c89929';
import { instante } from './caida_moto.js?v=c841c89929';
import { taller } from './piezas_util.js?v=c841c89929';
const lim = (x, a, b) => Math.max(a, Math.min(b, x)), suave = x => { x = lim(x, 0, 1); return x * x * (3 - 2 * x); }, azar = n => { const x = Math.sin(n * 91.7 + 3.1) * 24634.6345; return x - Math.floor(x); }, hyp = Math.hypot, G = 9.81;
const H = { zCad: 0.088, hombroY: 0.478, hombroZ: 0.178, cuelloY: 0.565, cintura: 0.1 };
const deEsc = (esc, v) => ({ ...(esc.motos || {}), ...((v && v.motos) || {}), suelo: [...((esc.motos && esc.motos.suelo) || []), ...((v && v.motos && v.motos.suelo) || [])] });
export const hay = (sim, esc, v) => !!(esc.motos || (v && v.motos) || (sim.tras && sim.tras.cuerpo) || sim.actores.some(a => a.d.meneo || a.d.caida));

export function monta(sim, esc, v, THREE, grupo, VEH, cuando) {
  const op = deEsc(esc, v), L = [], g = new THREE.Group(); g.name = 'motos-limite'; grupo.add(g); const T = sim.tras && sim.tras.cuerpo ? sim.tras : null, tira = [], guarda = x => { tira.push(x); return x; };
  const D = { sim, esc, v, THREE, g, T, guarda, alto: (x, y) => (sim.g.altura ? sim.g.altura(x, y) || 0 : 0) };
  if (op.suelo.length) L.push(...suelos(D, op.suelo));
  if (T) L.push(pintaCuerpo(D), rozaduras(D));
  if (op.ropa && T) L.push(vestido(D, op.ropa));
  for (const a of sim.actores) if (a.d.meneo) L.push(meneo(D, a));
  const yo = sim.actores.find(a => a.d.caida || a.d.meneo) || sim.actores.find(a => a.d.id === (esc.yo || 'A')); if (op.agarre !== false && yo && yo.d.tipo === 'moto' && !(yo.d.caida && yo.d.caida.como === 'choque')) L.push(medidor(D, yo, op));
  return { ponTiempo(t) { for (const x of L) if (x.pon) x.pon(t); }, sobre(t, q) { for (const x of L) if (x.sobre) x.sobre(t, q); }, libera() { for (const x of L) if (x.libera) x.libera(); for (const x of tira) x.dispose(); g.removeFromParent(); } };
}

// ---------- la figura: grupo que se tumba, dirección y huesos ----------
const REFS = new WeakMap();
function figura(o) {
  let r = REFS.get(o.v.grupo); if (r) return r; const tumba = o.v.grupo.getObjectByName('tumba'), dir = o.v.grupo.getObjectByName('direccion'), p = o.v.grupo.getObjectByName('persona'); if (!tumba || !p) return null;
  const b = p.children.filter(x => x.isBone), h = (x, i) => x.children.filter(y => y.isBone)[i || 0]; if (b.length < 6) return null;
  r = { tumba, dir, p, cadera: b[0], pecho: b[5], cabeza: p.children.find(x => !x.isBone && !x.isSkinnedMesh), brazos: [b[1], b[2]].map(x => ({ a: x, b: h(x), c: h(h(x)) })), piernas: [b[3], b[4]].map(x => ({ a: x, b: h(x), c: h(h(x)) })) }; REFS.set(o.v.grupo, r); return r;
}
function pintaCuerpo({ T, THREE }) {
  const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion(), X = V(), Y = V(), Z = V(), O = V(), a = V(), b = V(), c = V(), M = new THREE.Matrix4(), I = new THREE.Matrix4(), W = new THREE.Matrix4(), q0 = Q(), q1 = Q(), q2 = Q(), qP = Q(), uno = V().set(1, 1, 1), ABAJO = V().set(0, -1, 0), CINT = V().set(0, H.cintura, 0), Zeje = V().set(0, 0, 1), pto = (B, i, o) => o.set(B[i * 3], B[i * 3 + 1], B[i * 3 + 2]);
  const marco = (B, l, d, arriba, mal, q) => { pto(B, l, a); pto(B, d, b); Z.subVectors(b, a).normalize(); pto(B, arriba, c); Y.addVectors(a, b).multiplyScalar(0.5); O.copy(Y); Y.subVectors(c, Y); if (mal) Y.negate(); Y.addScaledVector(Z, -Y.dot(Z)).normalize(); X.crossVectors(Y, Z); M.makeBasis(X, Y, Z); return q.setFromRotationMatrix(M); };
  const pB = V(), qB = Q(), P1 = V(), P2 = V(), P3 = V(), u = V(), qa = Q(), qb = Q(), qT = Q(), loc = (B, i, o) => pto(B, i, o).applyMatrix4(I), pon = (h, q, w) => { if (w >= 1) h.quaternion.copy(q); else h.quaternion.slerp(q, w); };
  return { sobre(t, { veh, cabina }) {
    const id = T.quien, o = veh[id], f = o && figura(o); if (!f) return; if (t > T.t0 - 0.45 && t < T.t0) f.tumba.rotation.x += (T.inclina(t) - f.tumba.rotation.x) * suave((t - T.t0 + 0.45) / 0.3); if (t < T.t0) return; f.tumba.rotation.x = 0;
    const B = T.cuerpo(t); if (!B) return; const w = suave((t - T.moto.suelta) / 0.16);
    o.v.grupo.updateMatrixWorld(true); W.copy(f.tumba.matrixWorld).invert(); marco(B, 0, 1, 2, false, q0); M.compose(O, q0, uno).premultiply(W); M.decompose(pB, qB, u);
    if (w >= 1) { f.p.position.copy(pB); f.p.quaternion.copy(qB); } else { f.p.position.lerp(pB, w); f.p.quaternion.slerp(qB, w); }
    I.compose(O, q0, uno).invert();      // del mundo al cuerpo
    marco(B, 4, 5, 2, true, q1); qP.copy(q0).invert().multiply(q1); pon(f.cadera, q2.identity(), w); pon(f.pecho, qP, w); f.pecho.position.copy(CINT).sub(u.copy(CINT).applyQuaternion(f.pecho.quaternion));
    for (const [i, s] of [[0, -1], [1, 1]]) {
      const br = f.brazos[i], pi = f.piernas[i]; br.a.position.set(0, H.hombroY, s * H.hombroZ).applyQuaternion(f.pecho.quaternion).add(f.pecho.position); pi.a.position.set(0, 0, s * H.zCad).applyQuaternion(f.cadera.quaternion);
      for (const [e, j, k] of [[br, 8 + i, 10 + i], [pi, 12 + i, 14 + i]]) { loc(B, j, P1); loc(B, k, P2); u.subVectors(P1, j < 12 ? loc(B, 4 + i, P3) : loc(B, i, P3)).normalize(); qa.setFromUnitVectors(ABAJO, u); u.subVectors(P2, P1).normalize().applyQuaternion(q2.copy(qa).invert()); qb.setFromUnitVectors(ABAJO, u); pon(e.a, qa, w); pon(e.b, qb, w); }
      if (br.c) pon(br.c, q2.identity(), w);
      // el pie, sin meterse en el suelo: si la puntera toca, se estira
      qT.copy(q0).multiply(qa).multiply(qb); let an = -0.15, y0 = B[(14 + i) * 3 + 1], h0 = y0 - T.suelo(B[(14 + i) * 3], -B[(14 + i) * 3 + 2]); for (; an > -1.2; an -= 0.1) { u.set(0.19, -0.05, 0).applyQuaternion(q2.setFromAxisAngle(Zeje, an)).applyQuaternion(qT); if (h0 + u.y > 0.035) break; } pon(pi.c, q2.setFromAxisAngle(Zeje, an), w);
    }
    // cabeza: hacia arriba según el cuello y mirando hacia donde mira el pecho
    if (f.cabeza) { f.cabeza.position.set(0, H.cuelloY, 0).applyQuaternion(f.pecho.quaternion).add(f.pecho.position); loc(B, 7, P1); Y.subVectors(P1, f.cabeza.position).normalize(); X.set(1, 0, 0).applyQuaternion(qP); X.addScaledVector(Y, -X.dot(Y)).normalize(); Z.crossVectors(X, Y); M.makeBasis(X, Y, Z); pon(f.cabeza, q2.setFromRotationMatrix(M), w); f.cabeza.visible = cabina !== id || w > 0; }
  } };
}

// ---------- MT-17: con equipo o en camiseta, y qué roza el suelo ----------
function vestido(D, ropa) {
  const { T, THREE, g, guarda } = D; if (typeof document === 'undefined') return {}; const malo = ropa === 'camiseta'; let geo = null, vieja = null, malla = null;
  if (malo) import('./gente.js?v=c841c89929').then(M => { geo = M.geosPersona({ ...M.ASPECTOS.adulto1, clave: 'mt17', ropa: 'camiseta', piernas: 'vaquero', pant: 0x3f5674, zap: 0xb9bcc0 }, 'moto', 0xd9d6cc, undefined, { agarra: true }).cuerpo; }).catch(() => {});
  const NOM = { manIzq: 'mano', manDer: 'mano', codIzq: 'codo', codDer: 'codo', cadIzq: 'cadera', cadDer: 'cadera', rodIzq: 'rodilla', rodDer: 'rodilla', cabeza: 'cabeza' }, QUE = malo ? { mano: 'piel', codo: 'piel', cadera: 'vaquero', rodilla: 'vaquero', cabeza: 'casco' } : { mano: 'guante', codo: 'chaqueta', cadera: 'pantalón', rodilla: 'pantalón', cabeza: 'casco' }, COL = { piel: '#ff4b3e', vaquero: '#ffb02e' };
  const F = []; for (const q of T.toques) { const n = q.que === 'suelo' && NOM[q.parte]; if (n && !F.some(f => f.n === n)) F.push({ n, t: q.t }); } F.sort((a, b) => a.t - b.t);
  const c = document.createElement('canvas'); c.width = 320; c.height = 300; const x = c.getContext('2d'), tex = guarda(new THREE.CanvasTexture(c)); tex.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(guarda(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, toneMapped: false }))); s.scale.set(1.7, 1.6, 1); s.center.set(0.5, 0); s.renderOrder = 40; s.raycast = () => {}; s.visible = false; g.add(s); let ult = -1;
  return { sobre(t, { veh, cabina }) {
    const o = veh[T.quien], f = o && figura(o); if (f && geo) { const m = f.p.children.find(q => q.isSkinnedMesh); if (m && m.geometry !== geo) { vieja = m.geometry; malla = m; m.geometry = geo; } }
    const B = T.cuerpo(t), n = F.filter(q => q.t <= t).length; s.visible = !!B && n > 0 && cabina !== T.quien; if (!s.visible) return; s.position.set(B[6], B[7] + 0.75, B[8]); if (n === ult) return; ult = n;
    x.clearRect(0, 0, 320, 300); const al = 44 * n + 50; x.fillStyle = 'rgba(14,17,22,.78)'; x.beginPath(); x.roundRect(4, 296 - al, 312, al, 18); x.fill(); x.font = '600 22px system-ui,sans-serif'; x.fillStyle = 'rgba(255,255,255,.8)'; x.fillText('Roza el suelo', 22, 296 - al + 33); F.slice(0, n).forEach((q, i) => { const y = 296 - al + 74 + i * 44, w = QUE[q.n], k = COL[w] || '#37d67a'; x.fillStyle = k; x.beginPath(); x.arc(34, y - 8, 9, 0, 7); x.fill(); x.fillStyle = '#fff'; x.font = '600 26px system-ui,sans-serif'; x.fillText(q.n[0].toUpperCase() + q.n.slice(1), 56, y); x.fillStyle = k; x.textAlign = 'right'; x.fillText(w, 300, y); x.textAlign = 'left'; }); tex.needsUpdate = true;
  }, libera() { if (malla && malla.geometry === geo && vieja) malla.geometry = vieja; } };
}

// ---------- la moto que se mueve sin caer ----------
export function meneoEn(sim, a) {      // [{ t0, t1, … }] con los segundos ya resueltos
  return (a.d.meneo || []).map(m => { const t0 = instante(sim, a, m.en); return t0 == null ? null : { ...m, t0, t1: t0 + m.dur }; }).filter(Boolean);
}
function meneo(D, a) {
  const { sim, T } = D, M = meneoEn(sim, a), tapa = T && T.quien === a.d.id ? T.t0 : 1e9, H = [];
  for (const m of M) if (m.que === 'patina') {      // la goma que deja la de atrás mientras patina
    const s = m.lado === 'der' ? -1 : 1, P = []; for (let t = m.t0; t <= Math.min(m.t1, tapa); t += 0.03) { const e = estado(sim, a, t), k = (t - m.t0) / m.dur, A = s * m.amp * (m.queda ? suave((t - m.t0) / 0.5) : Math.sin(Math.PI * k) ** 0.8), h = e.h + A, x = e.x + Math.cos(e.h) * 0.72 - Math.cos(h) * 1.42, y = e.y + Math.sin(e.h) * 0.72 - Math.sin(h) * 1.42; P.push({ x, y: D.alto(x, y) + 0.012, z: -y, t, k: 0.75 * (m.queda ? suave(k / 0.2) : Math.sin(Math.PI * Math.min(1, k)) ** 0.5) }); }
    if (P.length > 2) H.push(cinta(D, P, 0.11, matHuella(D, 0x0d0d0e, 0.7)));
  }
  return { pon(t) { for (const h of H) h.pon(t); }, sobre(t, { veh }) {
    const o = veh[a.d.id]; if (!o || t >= tapa) return; for (const m of M) if (t >= m.t0 && (t < m.t1 || (m.queda && t < tapa))) {
      const f = figura(o); if (!f) return; const e = estado(sim, a, t), d = t - m.t0, k = d / m.dur;
      if (m.que === 'sacude') { const A = m.amp * (m.acaba ? Math.sin(Math.PI * Math.min(1, k * 1.02 + 0.1) ** 0.6) : 0.12 + 0.88 * suave(k)) * suave(d / 0.1), s = Math.sin(d * 2 * Math.PI * 4.6); o.v.ponRuedas(e.s, A * s, e.v); f.tumba.rotation.x += -A * 0.22 * Math.sin(d * 2 * Math.PI * 4.6 - 0.9); o.v.grupo.rotation.y += A * 0.12 * Math.sin(d * 2 * Math.PI * 4.6 - 0.5); }
      else {      // la de atrás se va: la moto se cruza (hacia dentro) y el manillar apunta al otro lado
        const s = m.lado === 'der' ? -1 : 1, A = m.amp * (m.queda ? suave(d / 0.5) : Math.sin(Math.PI * Math.min(1, k)) ** 0.8) * (1 + 0.25 * Math.sin(d * 13) * (m.queda ? 1 - suave((d - m.dur + 0.35) / 0.3) : 1)), g = o.v.grupo, gi = s * A; o.v.ponRuedas(e.s, -gi * 0.9, e.v);
        const L = 0.72; g.position.x += (Math.cos(g.rotation.y) - Math.cos(g.rotation.y + gi)) * L; g.position.z += (-Math.sin(g.rotation.y) + Math.sin(g.rotation.y + gi)) * L; g.rotation.y += gi;      // gira sobre la rueda de delante
      } }
  } };
}

// ---------- huellas, rayón, chispas y polvo ----------
function cinta(D, pts, ancho, mat) {      // pts: [{ x, y, z, t, k }] en three; devuelve { pon(t) }: solo se ve lo ya recorrido
  const { THREE, g, guarda } = D, P = [], A = [], I = []; let n = 0; pts.forEach((p, i) => { const q = pts[Math.min(pts.length - 1, i + 1)], r = pts[Math.max(0, i - 1)]; let dx = q.x - r.x, dz = q.z - r.z; const l = hyp(dx, dz) || 1, w = ancho / 2 * (p.w || 1); dx /= l; dz /= l; P.push(p.x - dz * w, p.y, p.z + dx * w, p.x + dz * w, p.y, p.z - dx * w); A.push(p.k, p.k); if (i && !p.corta) I.push(n - 2, n, n - 1, n - 1, n, n + 1); n += 2; });
  const geo = guarda(new THREE.BufferGeometry()); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(A.flatMap(k => [1, 1, 1, k]), 4)); geo.setIndex(I);
  const m = new THREE.Mesh(geo, mat); m.raycast = () => {}; m.frustumCulled = false; m.renderOrder = 6; g.add(m); const tr = []; pts.forEach((p, i) => { if (i && !p.corta) tr.push(p.t); });
  return { pon(t) { let a = 0, b = tr.length; while (a < b) { const k = a + b >> 1; if (tr[k] <= t) a = k + 1; else b = k; } geo.setDrawRange(0, a * 6); } };
}
const matHuella = (D, color, opacity) => D.guarda(new D.THREE.MeshBasicMaterial({ color, transparent: true, opacity, vertexColors: true, depthWrite: false, side: D.THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 }));
const local = (F, p) => { const cp = Math.cos(F[5]), sp = Math.sin(F[5]), ct = Math.cos(F[4]), st = Math.sin(F[4]), ch = Math.cos(F[3]), sh = Math.sin(F[3]), X = p[0] * cp - p[1] * sp, y = p[0] * sp + p[1] * cp, Y = y * ct - p[2] * st, Z = y * st + p[2] * ct; return [F[0] + X * ch + Z * sh, F[1] + Y, F[2] - X * sh + Z * ch]; };
function rozaduras(D) {
  const { T, THREE, g, guarda, sim } = D, L = [], m = T.moto, z0 = (x, z) => T.suelo(x, -z), como = m.como, tFin = (() => { let t = T.t0; while (t < T.t0 + 8 && (t < m.tS || m.frame(t).v > 0.15)) t += 0.05; return t; })(), choque = como === 'choque';
  if (!choque && como !== 'carril' && como !== 'vence') {      // la rueda que se va, hasta que la moto está tumbada
    const del = ['delante', 'sacude', 'salta', 'bordillo', 'zanja'].includes(como), R = [], q = del ? [0.72, 0, 0] : [-0.7, 0, 0]; for (let t = T.t0; t <= m.tS; t += 0.02) { const F = m.frame(t).F, p = local([F[0], F[1], F[2], F[3], F[4] * 0.6, 0], q); R.push({ x: p[0], y: z0(p[0], p[2]) + 0.012, z: p[2], t, k: 0.8 * suave((t - T.t0) / 0.12) }); } L.push(cinta(D, R, 0.1, matHuella(D, 0x0d0d0e, 0.75)));
  }
  // por dónde roza el metal: la punta más baja de la moto en cada instante
  const roce = [], bajo = F => { let b = null; for (const p of m.puntas) { const q = local(F, p); if (!b || q[1] < b[1]) b = q; } return b; }; for (let t = m.tS; t <= tFin; t += 0.02) { const e = m.frame(t); if (e.F[1] > 0.6 && como === 'encima') continue; const b = bajo(e.F); roce.push({ x: b[0], z: b[2], y: z0(b[0], b[2]) + 0.012, t, v: e.v, h: e.F[3], k: lim(e.v / 5, 0.15, 0.8) * (0.55 + 0.45 * azar(Math.round(t * 50))) }); }
  for (let i = 1; i < roce.length; i++) if (hyp(roce[i].x - roce[i - 1].x, roce[i].z - roce[i - 1].z) > 0.02 * roce[i].v + 0.25) roce[i].corta = true;
  if (roce.length > 2 && !choque) { const cl = matHuella(D, 0xc9c6bf, 0.6); L.push(cinta(D, roce, 0.035, cl), cinta(D, roce.map(p => ({ ...p, x: p.x + 0.05, z: p.z + 0.06, k: p.k * 0.6 })), 0.02, cl)); }
  if (roce.length > 6 && !(sim.g.mu < 0.6)) {      // chispas: cada una nace en su sitio y a su hora
    const N = 260, geo = guarda(new THREE.BoxGeometry(1, 1, 1)), mat = guarda(new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })), I = new THREE.InstancedMesh(geo, mat, N), M = new THREE.Matrix4(), q = new THREE.Quaternion(), X = new THREE.Vector3(1, 0, 0), d = new THREE.Vector3(), p = new THREE.Vector3(), s = new THREE.Vector3(), co = new THREE.Color(); I.frustumCulled = false; I.raycast = () => {}; I.count = 0; g.add(I); tiraInst(D, I);
    const CADA = 0.0035, VIDA = 0.5; L.push({ pon(t) { let n = 0; const u = t - m.tS; if (u > 0 && t < tFin + VIDA) for (let k = Math.max(0, Math.ceil((u - VIDA) / CADA)); k * CADA < u && n < N; k++) {
      const tn = k * CADA, r = roce[Math.min(roce.length - 1, Math.floor(tn / 0.02))]; if (tn > (roce.length - 1) * 0.02 || r.v < 2.2 || azar(k) > lim(r.v / 13, 0.12, 1) * (0.35 + 0.65 * azar(Math.floor(tn * 9) + 7))) continue; const ed = u - tn, vi = VIDA * (0.35 + 0.65 * azar(k + 0.3)); if (ed > vi) continue;
      const e = m.frame(m.tS + tn), dir = roce[Math.min(roce.length - 1, Math.floor(tn / 0.02) + 1)], hx = dir.x - r.x, hz = dir.z - r.z, hl = hyp(hx, hz) || 1, k1 = r.v * (0.2 + 0.55 * azar(k + 0.1)), an = (azar(k + 0.5) - 0.5) * 1.5, vx = (hx * Math.cos(an) - hz * Math.sin(an)) / hl * k1, vz = (hx * Math.sin(an) + hz * Math.cos(an)) / hl * k1, vy = 0.5 + 2.6 * azar(k + 0.7) ** 2; let y = r.y + 0.02 + vy * ed - G / 2 * ed * ed; if (y < r.y) y = r.y + 0.004;
      d.set(vx, vy - G * ed, vz); const l = d.length() || 1; q.setFromUnitVectors(X, d.divideScalar(l)); p.set(r.x + vx * ed, y, r.z + vz * ed); s.set(Math.min(0.3, l * 0.018) + 0.02, 0.011, 0.011); I.setMatrixAt(n, M.compose(p, q, s)); const f = 1 - ed / vi; I.setColorAt(n, co.setRGB(1.6 * f + 0.4, 0.95 * f * f + 0.12, 0.35 * f * f * f)); n++; }
      I.count = n; if (n) { I.instanceMatrix.needsUpdate = true; I.instanceColor.needsUpdate = true; } } });
  }
  return { pon(t) { for (const x of L) x.pon(t); } };
}
const tiraInst = (D, I) => D.guarda({ dispose: () => I.dispose() });

// ---------- el medidor de agarre ----------
// Cuánto se gasta en girar (v² por la curva) y cuánto en frenar o acelerar, respecto a lo que da el firme. Se muestrea antes; al caer, el punto se sale del círculo.
export function gasto(sim, a, tT, mu0) {
  const n = Math.max(2, Math.floor((Math.min(tT, (sim.nT - 3) * DT)) / 0.05)), mu = mu0 || sim.g.mu || 0.75, R = []; for (let i = 0; i <= n; i++) { const t = i * 0.05, p = estado(sim, a, Math.max(0, t - 0.15)), q = estado(sim, a, t + 0.15), e = estado(sim, a, t), dt = 0.3 - Math.max(0, 0.15 - t); R.push([-e.v * wrap(q.h - p.h) / dt / G / mu, (q.v - p.v) / dt / G / mu]); }
  const S = R.map((_, i) => { let x = 0, y = 0, k = 0; for (let j = -3; j <= 3; j++) { const q = R[lim(i + j, 0, n)]; x += q[0]; y += q[1]; k++; } return [x / k, y / k]; }); return t => { const f = lim(t / 0.05, 0, n - 1e-6), i = Math.floor(f), k = f - i, p = S[i], q = S[Math.min(n, i + 1)]; return [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]; };
}
function medidor(D, a, op) {
  const { sim, THREE, g, T, guarda } = D; if (typeof document === 'undefined') return {}; const cae = T && T.quien === a.d.id ? T : null, F = gasto(sim, a, cae ? cae.t0 : sim.dur, op.mu), c = document.createElement('canvas'); c.width = 256; c.height = 300; const x = c.getContext('2d'), tex = guarda(new THREE.CanvasTexture(c)); tex.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(guarda(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, toneMapped: false }))); s.scale.set(1.28, 1.5, 1); s.renderOrder = 40; s.raycast = () => {}; g.add(s); let ult = '';
  const M = meneoEn(sim, a), pide = { delante: [0.75, -0.85], gas: [0.8, 0.8], encima: [0.8, 0.75], cruza: [0.35, -1.05], sacude: [0.4, -0.9], salta: [1, -0.3] }[(a.d.caida || {}).como];
  const en = t => { let [p, q] = F(cae ? Math.min(t, cae.t0) : t); if (cae && pide) { const k = suave((t - cae.t0 + 0.45) / 0.45), sg = cae.moto.lado; p += (sg * pide[0] - p) * k; q += (pide[1] - q) * k; } for (const m of M) if (m.que !== 'sacude' && t > m.t0 && t < m.t1) { const k = Math.sin(Math.PI * (t - m.t0) / m.dur); q += (m.que === 'bloquea' ? -1.05 - q : 0.75 - q) * k * 0.9; } return [p, q]; };
  return { sobre(t, { veh, cabina }) {
    const o = veh[a.d.id]; if (!o) return; const [p, q] = en(t), r = hyp(p, q), fin = cae && t > cae.t0 + 1.2; s.visible = !fin && cabina !== a.d.id; if (!s.visible) return; const e = o.v.grupo.position; s.position.set(e.x, e.y + 2.75, e.z);
    const k = p.toFixed(2) + q.toFixed(2); if (k === ult) return; ult = k; const cx = 128, cy = 128, R = 88, col = r > 1 ? '#ff4b3e' : r > 0.8 ? '#ffb02e' : '#37d67a';
    x.clearRect(0, 0, 256, 300); x.fillStyle = 'rgba(14,17,22,.72)'; x.beginPath(); x.arc(cx, cy, 122, 0, 7); x.fill(); x.strokeStyle = 'rgba(255,255,255,.18)'; x.lineWidth = 2; x.beginPath(); x.moveTo(cx - R, cy); x.lineTo(cx + R, cy); x.moveTo(cx, cy - R); x.lineTo(cx, cy + R); x.stroke();
    x.strokeStyle = col; x.lineWidth = 8; x.beginPath(); x.arc(cx, cy, R, 0, 7); x.stroke(); const f = Math.min(1.24, r) / (r || 1), X = cx + p * f * R, Y = cy - q * f * R; x.lineWidth = 9; x.lineCap = 'round'; x.beginPath(); x.moveTo(cx, cy); x.lineTo(X, Y); x.stroke(); x.fillStyle = col; x.beginPath(); x.arc(X, Y, 16, 0, 7); x.fill();
    x.fillStyle = 'rgba(255,255,255,.85)'; x.font = '600 17px system-ui,sans-serif'; x.textAlign = 'center'; x.fillText('gas', cx, 33); x.fillText('freno', cx, 236); x.fillStyle = 'rgba(14,17,22,.8)'; x.beginPath(); x.roundRect(48, 256, 160, 40, 12); x.fill(); x.fillStyle = col; x.font = '700 24px system-ui,sans-serif'; x.fillText(r > 1 ? 'Sin agarre' : 'Agarre', cx, 285); tex.needsUpdate = true;
  } };
}

// ---------- lo que hay en el suelo ----------
function suelos(D, lista) {
  const { sim, THREE, g } = D, Tm = taller(THREE, g), sal = [], G0 = sim.g, sitio = (u, der, z = 0) => { const p = G0.xy(u, -der); return [p[0], D.alto(p[0], p[1]) + z, -p[1]]; }, capa = n => ({ polygonOffset: true, polygonOffsetFactor: -n, polygonOffsetUnits: -n }); let s = 7; const az = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const cuad = (k, F, U) => { const u = [F[1][0] - F[0][0], F[1][2] - F[0][2]], w = [F[2][0] - F[0][0], F[2][2] - F[0][2]]; if (u[1] * w[0] - u[0] * w[1] < 0) { F = F.slice().reverse(); U = U && U.slice().reverse(); } Tm.cuad(k, F, U || F.map(p => [p[0] / 2, p[2] / 2])); };
  Tm.mat('ranura', () => Tm.std(0x0b0b0c, { roughness: 1, ...capa(7) })); Tm.mat('acero', () => Tm.std(0x8d9196, { roughness: 0.32, metalness: 0.85, ...capa(6) })); Tm.mat('brea', () => Tm.std(0x1d1e20, { roughness: 0.4, ...capa(6) })); Tm.mat('viejo', () => Tm.std(0x2b2c2e, { roughness: 1, ...capa(5) })); Tm.mat('hormigon', () => Tm.std(0x77746d, { roughness: 1, ...capa(4) }));
  const tira = (k, P, ancho, z, corre = 0) => { for (let i = 1; i < P.length; i++) { const [a, b] = [P[i - 1], P[i]], l = hyp(b[0] - a[0], b[1] - a[1]) || 1, n = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l], N = Math.max(1, Math.ceil(l / 1.5)); for (let j = 0; j < N; j++) { const q = f => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f], p = q(j / N), r = q((j + 1) / N), e = (c, d) => sitio(c[0] + n[0] * d, c[1] + n[1] * d, z); cuad(k, [e(p, corre - ancho / 2), e(r, corre - ancho / 2), e(r, corre + ancho / 2), e(p, corre + ancho / 2)]); } } };
  Tm.mat('tierra', () => Tm.std(0x7a5f42, { roughness: 1, ...capa(6) })); Tm.mat('tierraS', () => Tm.std(0x3f3122, { roughness: 1, ...capa(6) })); Tm.mat('grava', () => Tm.std(0xa39c8f, { roughness: 1 })); Tm.mat('cono', () => Tm.std(0xe8571a, { roughness: 0.6 })); Tm.mat('conoB', () => Tm.std(0xf2f2ee, { roughness: 0.5 }));
  const cono = p => { const q = (h, d = 0) => [p[0], p[1] + h, p[2]]; Tm.tubo('cono', q(0.03), q(0.62), 0.14, null, 14, 0.03); Tm.tubo('conoB', q(0.3), q(0.42), 0.096, null, 14, 0.072); Tm.caja('cono', p[0], p[1] + 0.02, p[2], 0.34, 0.04, 0.34); };
  for (const m of lista) {
    if (m.que === 'junta') { if (m.rail) { tira('hormigon', m.pts, 0.42, 0.006); tira('acero', m.pts, 0.06, 0.011, -0.055); tira('acero', m.pts, 0.03, 0.011, 0.045); tira('ranura', m.pts, 0.05, 0.012, 0); } else { tira('brea', m.pts, 0.16, 0.006); tira('ranura', m.pts, 0.055, 0.01); } }
    else if (m.que === 'parche') { const n = 3; for (let i = 0; i < n; i++) { const u = m.u + (i - 1) * m.largo / n, l = m.largo / n * (0.82 + az() * 0.3) / 2, w = m.ancho / 2 * (0.75 + az() * 0.3), d = m.der + (az() - 0.5) * 0.4, P = []; for (let j = 0; j < 14; j++) { const a = j / 14 * 6.283, r = 0.88 + az() * 0.2, c = Math.cos(a), t = Math.sin(a), sq = 1 / Math.max(Math.abs(c), Math.abs(t)) ** 0.75; P.push(sitio(u + c * sq * r * l, d + t * sq * r * w, 0.008 + i * 0.001)); } const C = sitio(u, d, 0.02); for (let j = 0; j < 14; j++) cuad('viejo', [C, P[j], P[(j + 1) % 14], C]); P.push(P[0]); } }
    else if (m.que === 'zanja') {      // el hueco, pintado sobre el suelo: lo que «entra» en él lo tapa el asfalto. Paredes de tierra con su sombra, canto roto, tierra amontonada y conos
      const [a, b, w] = [m.u0, m.u1, m.ancho / 2], n = Math.ceil((b - a) / 0.5), izq = [], der = []; for (let i = 0; i <= n; i++) { const u = a + (b - a) * i / n; izq.push([u, m.der - w - az() * 0.05]); der.push([u, m.der + w + az() * 0.05]); }
      for (let i = 0; i < n; i++) { const q = (P, d) => [sitio(P[i][0], P[i][1] + d, 0.004), sitio(P[i + 1][0], P[i + 1][1] + d, 0.004)], [A, B] = q(izq, -0.05), [Cc, D1] = q(der, 0.05); cuad('hormigon', [A, B, D1, Cc]); const f = (P, d) => [sitio(P[i][0], P[i][1] + d, 0.008), sitio(P[i + 1][0], P[i + 1][1] + d, 0.008)], [e, f1] = f(izq, 0), [h, k] = f(der, 0), [i1, i2] = f(izq, w * 0.35), [j1, j2] = f(der, -w * 0.6); cuad('tierra', [e, f1, i2, i1]); cuad('tierraS', [j1, j2, k, h]); cuad('ranura', [i1, i2, j2, j1]); }
      for (let i = 0; i < n * 2; i++) { const u = a + (b - a) * az(), p = sitio(u, m.der + w + 0.24 + az() * 0.12, 0), r = 0.07 + az() * 0.1; Tm.mete('tierra', new THREE.DodecahedronGeometry(r, 0), new THREE.Matrix4().makeRotationY(az() * 6).setPosition(p[0], p[1] + r * 0.25, p[2])); }
      for (let u = a; u <= b + 0.1; u += (b - a) / 4) { const p = sitio(u, m.der - w - 0.32, 0); cono(p); }
    }
    else if (m.que === 'gravilla') { const geo = new THREE.TetrahedronGeometry(1, 0); for (let i = 0; i < 620; i++) { const a = az() * 6.283, q = Math.sqrt(az()), p = sitio(m.u + Math.cos(a) * q * m.largo / 2, m.der + Math.sin(a) * q * m.ancho / 2, 0), r = 0.008 + az() * 0.016; Tm.mete('grava', geo.clone(), new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(az() * 6, az() * 6, 0)).scale(new THREE.Vector3(r, r, r)).setPosition(p[0], p[1] + r * 0.4, p[2])); } geo.dispose(); }
    else if (m.que === 'grietas') { for (let i = 0; i < (m.n || 7); i++) { let u = m.u0 + (m.u1 - m.u0) * (i + 0.3 * az()) / (m.n || 7), d = m.der0 + az() * 0.5; const P = [[u, d]], along = i % 3 === 2; while (along ? u < m.u1 && P.length < 14 : d < m.der1) { if (along) { u += 0.8 + az() * 0.7; d += (az() - 0.5) * 0.5; } else { d += 0.4 + az() * 0.4; u += (az() - 0.45) * 0.7; } P.push([u, Math.min(d, m.der1)]); } if (along) for (const p of P) p[1] += (m.der1 - m.der0) * (0.2 + 0.5 * azar(i)); tira('brea', P, 0.055 + 0.03 * az(), 0.008 + i * 0.0004); } }
  }
  Tm.cierra(g, 'motos-suelo-'); return [{ libera() { Tm.libera(); } }];
}

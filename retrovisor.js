// Retrovisores: la imagen que ve el conductor en cada espejo.
// Se pinta una sola vez por espejo y se enseña en dos sitios: siempre, en el cristal del retrovisor del propio coche (visto desde dentro),
// y, si se pide («Espejos en pantalla»), también en un recuadro de la pantalla.
//
// Cómo se calcula:
//  · La imagen va volteada (izquierda ↔ derecha), como en un espejo: los rótulos salen al revés y lo que está a la izquierda se queda a la izquierda.
//  · Los de fuera abarcan justo lo que la zona azul dice que se ve, y además el costado propio, que en un coche de verdad siempre asoma por el borde de dentro.
//  · En el de dentro, quien mira está más cerca del parabrisas que del espejo: la imagen se toma medio metro por delante, como si se viera a través de él.
//  · Cada espejo tiene la forma de su cristal: apaisado el de dentro, casi cuadrado el de un turismo, alto el de un camión.
import * as THREE from 'three';
const RAD = Math.PI / 180, V3 = (x, y, z) => new THREE.Vector3(x, y, z);

// Cristal de los modelos que enseñan su propia cabina: caja (x, y, |z| en el de fuera; z en el de dentro) y hacia dónde mira (x, y, |z|). Medido con rayos desde el asiento.
const CRISTAL = {
  tucson: { fuera: { x: [0.45, 0.60], y: [1.07, 1.21], z: [0.78, 1.04], n: [-0.85, 0.08, 0.50] }, int: { x: [0.30, 0.36], y: [1.365, 1.42], z: [-0.10, 0.09], n: [-0.97, -0.17, -0.17] } },
  duster: { fuera: { x: [0.62, 0.70], y: [1.045, 1.175], z: [0.78, 1.02], n: [-0.93, 0.08, 0.35] }, int: { x: [0.385, 0.445], y: [1.36, 1.418], z: [-0.10, 0.095], n: [-0.97, -0.17, -0.17] } },
  peugeot_308: { fuera: { x: [0.515, 0.60], y: [1.005, 1.14], z: [0.78, 1.01], n: [-0.92, 0.09, 0.38] }, int: { x: [0.36, 0.375], y: [1.258, 1.335], z: [-0.115, 0.115], n: [-1, 0, 0] } },
  qashqai: { fuera: { x: [0.45, 0.56], y: [1.05, 1.215], z: [0.78, 1.04], n: [-0.91, 0.02, 0.42] }, int: { x: [0.32, 0.35], y: [1.315, 1.40], z: [-0.19, 0.065], n: [-0.98, -0.17, 0] } },
  bus_urbano: { fuera: { x: [5.60, 5.67], y: [2.03, 2.38], z: [1.30, 1.49], n: [-0.97, 0, 0.25] } },
};
// Regulado hacia arriba o hacia abajo, un espejo deja de ver a partir de cierta distancia: muy bajo, solo el suelo de cerca; muy alto, solo el cielo. e.vert: grados que abarca por encima y por debajo del horizonte.
export function limitaEspejo(e) {
  const v = (e.reg && e.reg[1]) || 0; if (!e.vert) { const m = Math.atan(Math.tan(e.semi * 1.12 * RAD) / (e.n === 'int' ? 3.4 : 1.6)) / RAD, b = e.n === 'int' ? 0.1 : 0.28; e.vert = [m * (1 - b), m * (1 + b)]; }
  const sube = e.vert[0] + v, baja = v - e.vert[1]; e.max = sube < -0.05 ? e.alto / Math.tan(-sube * RAD) : baja > 0.05 ? Math.max(0.15, 1.45 - e.alto) / Math.tan(baja * RAD) : Infinity;
}
const plano = new THREE.PlaneGeometry(1, 1); { const uv = plano.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i)); }      // volteado
const sacados = new Map();      // clave del modelo + espejo → { geo, asp, c }

const seVe = o => { for (let x = o; x; x = x.parent) if (!x.visible) return false; return true; };
// El trozo del modelo que es cristal: sus triángulos dentro de la caja y mirando hacia donde debe, un pelo por delante y con la imagen volteada
function saca(grupo, real, B, lado, id) {
  if (sacados.has(id)) return sacados.get(id);
  const s = lado || 1, n0 = V3(B.n[0], B.n[1], lado ? -s * B.n[2] : B.n[2]).normalize(), inv = grupo.matrixWorld.clone().invert(), M = new THREE.Matrix4(), a = V3(), b = V3(), c = V3(), q = V3(), n = V3(), pts = [];
  const dentro = p => p.x > B.x[0] && p.x < B.x[1] && p.y > B.y[0] && p.y < B.y[1] && (lado ? p.z * s > B.z[0] && p.z * s < B.z[1] : p.z > B.z[0] && p.z < B.z[1]);
  real.traverse(m => {
    if (!m.isMesh || !seVe(m) || !m.geometry.attributes.position) return; const g = m.geometry, P = g.attributes.position, I = g.index, N = I ? I.count : P.count; M.multiplyMatrices(inv, m.matrixWorld);
    if (!g.boundingBox) g.computeBoundingBox(); const bb = g.boundingBox.clone().applyMatrix4(M); if (bb.max.x < B.x[0] || bb.min.x > B.x[1] || bb.max.y < B.y[0] || bb.min.y > B.y[1]) return;
    for (let i = 0; i + 2 < N; i += 3) {
      a.fromBufferAttribute(P, I ? I.getX(i) : i).applyMatrix4(M); if (Math.abs(a.x - B.x[0]) > 0.6) continue;
      b.fromBufferAttribute(P, I ? I.getX(i + 1) : i + 1).applyMatrix4(M); c.fromBufferAttribute(P, I ? I.getX(i + 2) : i + 2).applyMatrix4(M); if (!dentro(q.copy(a).add(b).add(c).divideScalar(3))) continue;
      n.crossVectors(q.copy(b).sub(a), c.clone().sub(a)); if (n.lengthSq() < 1e-16) continue; n.normalize(); if (Math.abs(n.dot(n0)) < 0.94) continue;
      for (const x of [a, b, c]) { const y = x.clone(); y.metal = m.name === 'metal'; pts.push(y); }
    }
  });
  const pm = pts.filter(p => p.metal); if (pm.length >= 6) pts.splice(0, pts.length, ...pm);      // si el cristal es de metal pulido, solo eso: el marco y la carcasa que lo rodean, no
  // y solo lo que está en el plano del cristal: el borde de la carcasa mira hacia el mismo sitio, pero queda más adelante o más atrás
  const tri = []; for (let i = 0; i < pts.length; i += 3) tri.push({ d: q.copy(pts[i]).add(pts[i + 1]).add(pts[i + 2]).dot(n0) / 3, a: n.crossVectors(b.copy(pts[i + 1]).sub(pts[i]), c.copy(pts[i + 2]).sub(pts[i])).length(), l: pts.slice(i, i + 3) });
  tri.sort((x, y) => x.d - y.d); let ac = 0, med = 0; const tot = tri.reduce((x, t) => x + t.a, 0); for (const t of tri) { ac += t.a; if (ac >= tot / 2) { med = t.d; break; } }
  pts.length = 0; for (const t of tri) if (Math.abs(t.d - med) < 0.009) pts.push(...t.l);
  let R = null;
  if (pts.length >= 6) {
    const der = V3().crossVectors(V3(0, 1, 0), n0).normalize(), arr = V3().crossVectors(n0, der).normalize(), u = pts.map(p => p.dot(der)), v = pts.map(p => p.dot(arr));
    const u0 = Math.min(...u), u1 = Math.max(...u), v0 = Math.min(...v), v1 = Math.max(...v), pos = [], uv = [];
    pts.forEach((p, i) => { pos.push(p.x + n0.x * 0.003, p.y + n0.y * 0.003, p.z + n0.z * 0.003); uv.push(1 - (u[i] - u0) / (u1 - u0), (v[i] - v0) / (v1 - v0)); });
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.computeBoundingSphere();
    R = { geo, asp: (u1 - u0) / (v1 - v0), c: geo.boundingSphere.center.clone() };
  }
  if (R) sacados.set(id, R); return R;
}
// Cuánto hay que girar hacia dentro para empezar a ver el costado propio (grados): por ahí se alarga la imagen
function costado(grupo, c, id) {
  const k = id + ':costado'; if (sacados.has(k)) return sacados.get(k);
  const inv = grupo.matrixWorld.clone().invert(), M = new THREE.Matrix4(), p = V3(), s = Math.sign(c.z) || 1; let min = 9;
  grupo.traverse(m => {
    if (!m.isMesh || !m.geometry.attributes.position || /^(haz|cono|espejo|reflejo|halo)/.test(m.name) || !seVe(m)) return; M.multiplyMatrices(inv, m.matrixWorld); const P = m.geometry.attributes.position, d = Math.max(1, Math.floor(P.count / 15000));
    for (let i = 0; i < P.count; i += d) { p.fromBufferAttribute(P, i).applyMatrix4(M); if (p.x > c.x - 0.6 || p.y < c.y - 0.4 || p.y > c.y + 0.1 || p.z * s < 0.3) continue; const g = Math.atan2(Math.abs(c.z) - p.z * s, c.x - p.x) / RAD; if (g < min) min = g; }
  });
  min = Math.min(6, Math.max(0, min)); sacados.set(k, min); return min;
}

export function creaRetrovisores({ renderer, scene, alTocar, contenedor, nombres }) {
  const cam = new THREE.PerspectiveCamera(14, 2, 0.45, 1500); cam.userData.espejo = true; const hud = new THREE.Scene(), camHud = new THREE.OrthographicCamera(0, 1, 1, 0, -1, 1);
  const S = [0, 1, 2].map(() => {
    const rt = new THREE.WebGLRenderTarget(768, 384, { samples: 4, type: THREE.HalfFloatType });
    const malla = new THREE.Mesh(plano, new THREE.MeshBasicMaterial({ map: rt.texture, depthTest: false })); malla.visible = false; hud.add(malla);
    const mat = new THREE.MeshBasicMaterial({ map: rt.texture, side: THREE.DoubleSide, fog: false, color: 0xe6eaee });      // un espejo se come algo de luz
    const marco = document.createElement('div'); marco.className = 'marco'; marco.innerHTML = '<span></span>'; contenedor.appendChild(marco);
    const s = { rt, malla, hud: malla.material, mat, marco, n: '', caja: null, vp: new THREE.Matrix4() }; marco.onclick = () => { if (s.n) alTocar(s.n); }; return s;
  });
  // Lo que hay donde falta un espejo: la carcasa vacía, con sus trozos y sus cables; y en el de dentro, las cajas de la carga, que no dejan ver nada
  const dibujos = {}; function dibujo(n) {
    const k = n === 'int' ? 'carga' : 'roto'; if (dibujos[k]) return dibujos[k]; const c = document.createElement('canvas'), W = c.width = 384, H = c.height = k === 'carga' ? 112 : 240, x = c.getContext('2d'); let s = 7; const az = () => (s = (s * 16807) % 2147483647) / 2147483647;
    if (k === 'carga') {
      x.fillStyle = '#2a221a'; x.fillRect(0, 0, W, H); for (const [a, b, w, h, q] of [[-6, 8, 138, 110, '#8a6a45'], [136, -8, 120, 74, '#9a784f'], [136, 69, 120, 50, '#7c5e3c'], [260, 14, 130, 104, '#8f6d46']]) { x.fillStyle = q; x.fillRect(a, b, w - 3, h - 3); x.fillStyle = 'rgba(0,0,0,.28)'; x.fillRect(a, b + h - 12, w - 3, 9); x.fillStyle = 'rgba(214,190,150,.55)'; x.fillRect(a + w * 0.42, b, 15, h - 3); }
    } else {
      x.fillStyle = '#0c0d0f'; x.fillRect(0, 0, W, H); x.strokeStyle = '#25282c'; x.lineWidth = 9; x.strokeRect(10, 10, W - 20, H - 20); x.fillStyle = '#1c1f23'; x.beginPath(); x.arc(W * 0.52, H * 0.5, 44, 0, 7); x.fill(); x.fillStyle = '#08090a'; x.beginPath(); x.arc(W * 0.52, H * 0.5, 21, 0, 7); x.fill();
      x.lineWidth = 4; for (const [q, a] of [['#a33327', 0.2], ['#2d4a7c', 0.32], ['#5a5d62', 0.42]]) { x.strokeStyle = q; x.beginPath(); x.moveTo(W * 0.52, H * 0.5); x.bezierCurveTo(W * a, H * 0.45, W * (a + 0.2), H * 0.8, W * (a + 0.05), H); x.stroke(); }
      for (const [a, b, d, e] of [[0, 0, 1, 1], [W, H, -1, -1], [W, 0, -1, 1]]) for (let i = 0; i < 4; i++) { x.fillStyle = `rgba(${150 + az() * 60},${165 + az() * 60},${180 + az() * 50},.8)`; x.beginPath(); const p = 12 + i * 26 + az() * 20; x.moveTo(a + d * (p + 8), b + e * 12); x.lineTo(a + d * (p + 34), b + e * 12); x.lineTo(a + d * (p + az() * 30), b + e * (30 + az() * 34)); x.fill(); }      // los picos de cristal que han quedado en el marco
    }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return dibujos[k] = { t, m: new THREE.MeshStandardMaterial({ map: t, roughness: 0.9, metalness: 0, side: THREE.DoubleSide }), hud: new THREE.MeshBasicMaterial({ map: t, depthTest: false }) };
  }
  // Se cuelga del vehículo una sola vez y ahí se queda, para verlo también desde fuera
  function rompe(o, tipo, V, n) {
    const antes = puestos; puestos = null; const g = o.v.grupo, dentro = o.dentro, q = prepara(o, tipo, V).find(x => x.n === n); if (!q) { quita(); puestos = antes; return; }
    const M = new THREE.Mesh(q.reflejo.geometry, dibujo(n).m); M.name = 'espejo que falta:' + n; M.raycast = () => {}; g.updateMatrixWorld(true); q.reflejo.updateMatrixWorld(true); M.matrix.copy(g.matrixWorld).invert().multiply(q.reflejo.matrixWorld); M.matrix.decompose(M.position, M.quaternion, M.scale); M.position.x -= 0.004; if (n !== 'int' && q.reflejo.geometry === plano) M.scale.multiplyScalar(1.04);
    if (q.extra) { const e = q.extra; e.removeFromParent(); e.children.length = 0; g.add(e); q.extra = null; }
    if (n === 'int') M.position.x -= 0.002; else { const mt = new THREE.MeshStandardMaterial({ color: 0x15171a, roughness: 0.8 }); for (const [dy, dz, l] of [[-0.10, 0.02, 0.10], [-0.11, -0.03, 0.14]]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, l, 6), mt); c.position.set(q.c.x - 0.01, q.c.y + dy - l / 2 + 0.04, q.c.z + dz); c.rotation.x = dz * 6; g.add(c); } }      // los cables que cuelgan
    g.add(M); quita(); puestos = antes; if (o.v.ponInterior && dentro != null) o.v.ponInterior(!!dentro); else if (o.v.ponInterior) o.v.ponInterior(false);
    if (n === 'int') {      // la carga hasta el techo, detrás de los asientos
      const m = [0x9a784f, 0x8a6a45, 0xa9875c].map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.95 })), T = V.alto > 1.4 ? [-1.9, -0.2, 0.75, 1.7] : [-1.75, -0.78, 0.55, 1.36]; let i = 0;
      for (let x = T[0]; x < T[1] - 0.2; x += 0.49) for (const z of [-0.4, 0.06, 0.45]) for (let y = T[2]; y < T[3] - 0.1; y += 0.405) { const al = Math.min(0.4, T[3] - y), k = new THREE.Mesh(new THREE.BoxGeometry(0.47, al, 0.41 + 0.03 * (i % 2)), m[i++ % 3]); k.position.set(x + 0.24, y + al / 2, z); k.name = 'carga'; g.add(k); }
    }
  }
  let puestos = null;      // { o, k, l: [{ n, e, reflejo, asp, c, a0, a1 }] }
  function quita() { if (!puestos) return; for (const q of puestos.l) { if (q.reflejo) q.reflejo.removeFromParent(); if (q.extra) { q.extra.removeFromParent(); q.extra.geometry.dispose(); q.extra.material.dispose(); } } puestos = null; }
  function prepara(o, tipo, V) {
    const k = tipo + '|' + o.v.clave + '|' + !!o.cargado;
    // si falta un cristal que el modelo sí trae, es que aún estaba puesta la versión sencilla, la de lejos: se busca otra vez al poco
    const igual = puestos && puestos.o === o && puestos.k === k; if (igual && !(puestos.otra && performance.now() > puestos.otra)) return puestos.l;
    const vez = igual ? puestos.vez + 1 : 0; let falta = false; quita(); const v = o.v, g = v.grupo; g.updateMatrixWorld(true); let real = null; g.traverse(x => { if (!real && /^modelo:/.test(x.name)) real = x; });
    const clave = real ? real.name.slice(7) : '', C = CRISTAL[clave], l = [];
    if (v.ponInterior) v.ponInterior(false); const lados = {};
    for (const e of V.espejos) if (e.n !== 'int') lados[e.n] = costado(g, V3(e.pos[0], e.alto, -e.pos[1]), tipo + ':' + clave + ':' + e.n);
    if (v.ponInterior) v.ponInterior(true); g.updateMatrixWorld(true);
    for (const e of V.espejos) {
      const q = { n: e.n, e, reflejo: null, asp: e.n === 'int' ? 3.4 : 1.6, c: V3(e.pos[0], e.alto, -e.pos[1]) }, base = v.espejos && v.espejos[e.n];
      if (base && seVe(base)) { q.reflejo = new THREE.Mesh(plano, null); q.reflejo.position.z = 0.003; base.add(q.reflejo); q.asp = Math.abs(base.scale.x / base.scale.y); base.getWorldPosition(q.c); g.worldToLocal(q.c); }
      else if (C && real) { const B = e.n === 'int' ? C.int : C.fuera, r = B && saca(g, real, B, e.n === 'int' ? 0 : e.n === 'izq' ? -1 : 1, clave + ':' + e.n); if (r) { q.reflejo = new THREE.Mesh(r.geo, null); g.add(q.reflejo); q.asp = r.asp; q.c.copy(r.c); } else if (B) falta = true; }
      if (!q.reflejo) {      // el modelo no trae ese espejo (el izquierdo del autobús): se le cuelga uno sencillo
        const otroB = C && C.fuera, s = e.n === 'izq' ? -1 : 1, an = e.n === 'int' ? 0.2 : 0.17, al = an / (otroB && e.n !== 'int' ? 0.55 : q.asp); if (otroB && e.n !== 'int') q.c.set((otroB.x[0] + otroB.x[1]) / 2, (otroB.y[0] + otroB.y[1]) / 2, s * (otroB.z[0] + otroB.z[1]) / 2);
        const caja = new THREE.Mesh(new THREE.BoxGeometry(an + 0.03, al + 0.03, 0.05), new THREE.MeshStandardMaterial({ color: 0x15171a, roughness: 0.7 })); caja.position.copy(q.c); caja.rotation.y = -Math.PI / 2 - s * 0.25; caja.name = 'espejo:' + e.n;
        q.reflejo = new THREE.Mesh(plano, null); q.reflejo.scale.set(an, al, 1); q.reflejo.position.z = 0.028; caja.add(q.reflejo); g.add(caja); q.extra = caja; q.asp = an / al;
      }
      if (q.reflejo) { q.reflejo.name = 'reflejo:' + e.n; q.reflejo.raycast = () => {}; q.reflejo.castShadow = q.reflejo.receiveShadow = false; }
      q.asp = Math.min(3.8, Math.max(0.5, q.asp));
      const dir0 = e.dir0 ?? e.dir;      // el encuadre, con el espejo como viene de serie; lo que se haya regulado se suma al pintar
      if (e.n === 'int') { q.a0 = dir0 - e.semi; q.a1 = dir0 + e.semi; }
      else {      // de fuera adentro: desde el borde de su zona hasta el costado propio, que ocupa más o menos una octava parte
        const s = e.n === 'izq' ? 1 : -1, d = s * dir0, ini = d - e.semi, t0 = Math.max(d + e.semi, 180 + (v.remolque ? Math.min(0.8, lados[e.n]) : lados[e.n])), fin = t0 + (t0 - ini) * 0.14; q.a0 = s * ini; q.a1 = s * fin;
      }
      { const m = Math.atan(Math.tan(Math.abs(q.a1 - q.a0) / 2 * RAD) / q.asp) / RAD, b = e.n === 'int' ? 0.1 : 0.28; e.vert = [m * (1 - b), m * (1 + b)]; limitaEspejo(e); }
      l.push(q);
    }
    puestos = { o, k, l, vez, otra: falta && vez < 6 ? performance.now() + 250 * (vez + 1) : 0 }; return l;
  }
  // Pinta lo que se ve en cada espejo. h: rumbo del vehículo; sube(rumbo): pendiente del suelo hacia ese lado; grande: el que se mira
  function pinta(o, tipo, V, h, sube, grande, falta) {
    const l = prepara(o, tipo, V), g = o.v.grupo; g.updateMatrixWorld(); for (const q of l) { if (q.reflejo) q.reflejo.visible = false; if (q.extra) q.extra.visible = false; }
    l.forEach((q, i) => {
      if (S[i].falta = !!falta && falta.includes(q.n)) { S[i].n = q.n; S[i].asp = q.asp; if (q.reflejo) q.reflejo.material = dibujo(q.n).m; return; }      // no hay espejo: nada que reflejar
      const s = S[i], e = q.e, reg = e.reg || [0, 0], mira = (q.a0 + q.a1) / 2 - reg[0], mitad = Math.abs(q.a1 - q.a0) / 2 * RAD, dir = h + mira * RAD, alto = Math.tan(mitad) / q.asp, area = q.n === grande ? 1.0e6 : 3.0e5, H = Math.round(Math.sqrt(area / q.asp) / 8) * 8, W = Math.round(H * q.asp / 8) * 8;
      if (s.rt.width !== W || s.rt.height !== H) s.rt.setSize(W, H);
      if (o.v.ponInterior) o.v.ponInterior(q.n === 'int');      // los de fuera ven el costado del modelo real; el de dentro, la cabina
      g.updateMatrixWorld(); const int = q.n === 'int';
      cam.position.copy(g.localToWorld(V3(q.c.x + (int ? 0.5 : 0), q.c.y, q.c.z)));
      const baja = Math.atan(alto) * (int ? 0.1 : 0.28);      // el horizonte, algo por encima del centro
      cam.up.set(0, 1, 0); cam.lookAt(cam.position.x + Math.cos(dir), cam.position.y + Math.tan(sube(mira) - baja + reg[1] * RAD), cam.position.z - Math.sin(dir));
      cam.aspect = q.asp; cam.fov = 2 * Math.atan(alto) / RAD; cam.near = int ? 0.72 : 0.5; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
      s.vp.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
      renderer.setRenderTarget(s.rt); renderer.clear(); renderer.render(scene, cam); s.n = q.n; s.asp = q.asp;
      if (q.reflejo) q.reflejo.material = s.mat;
    });
    if (o.v.ponInterior) o.v.ponInterior(true); renderer.setRenderTarget(null);
    for (const q of l) { if (q.reflejo) q.reflejo.visible = !(falta && falta.includes(q.n)); if (q.extra) q.extra.visible = !(falta && falta.includes(q.n)); }
    for (let i = l.length; i < 3; i++) S[i].n = '';
  }
  // Recuadros de la pantalla. grande: el elegido (o '' si van todos en pequeño)
  function pantalla(W, H, areaW, y0, y1, grande) {
    const l = S.filter(s => s.n), cabe = (s, w, h) => { const a = Math.min(w, h * s.asp); return [a, a / s.asp]; }, pon = (s, x, y, [w, h]) => { s.caja = [x, y, w, h]; };
    const de = n => l.find(s => s.n === n), G = grande && de(grande), M = 14, pie = areaW < 520, wS = G ? Math.max(100, Math.min(230, areaW * 0.16)) : pie ? (areaW - 3 * M) / 2 : Math.max(150, Math.min(320, areaW * 0.21)), hS = Math.max(70, Math.min(wS * 0.95, (y1 - y0) * 0.42));
    for (const s of l) if (s !== G) s.t = s.n === 'int' ? cabe(s, wS * 1.35, hS) : cabe(s, wS, hS);
    const izq = de('izq'), der = de('der'), int = de('int');
    if (!G) {
      if (izq) pon(izq, M, y0, izq.t); if (der) pon(der, areaW - der.t[0] - M, y0, der.t);
      if (int) pon(int, (areaW - int.t[0]) / 2, pie ? y0 + Math.max(izq.t[1], der.t[1]) + 30 : y0, int.t);
    } else {
      const o = l.filter(s => s !== G);
      if (G === int || !o.length) {
        const baja = o.length ? Math.max(...o.map(s => s.t[1])) + 30 : 0, junto = o.length && areaW - 2 * (o[0].t[0] + 2 * M) > 520, w = junto ? areaW - 2 * (o[0].t[0] + 2 * M) : areaW - 2 * M, top = junto ? y0 : y0 + baja, t = cabe(G, w, y1 - top); pon(G, (areaW - t[0]) / 2, top, t);
        for (const s of o) pon(s, s.n === 'izq' ? M : areaW - s.t[0] - M, y0, s.t);
      } else {
        const col = o.length ? Math.max(...o.map(s => s.t[0])) + M : 0, libre = areaW - col - 2 * M, t = cabe(G, libre, y1 - y0), aDer = G === der; pon(G, (aDer ? M : M + col) + (libre - t[0]) / 2, y0, t);
        let y = y0; for (const s of o) { pon(s, aDer ? areaW - s.t[0] - M : M, y, s.t); y += s.t[1] + 30; }
      }
    }
    for (const s of S) {
      if (!s.n) { oculta(s); continue; } const [x, y, w, h] = s.caja; s.malla.visible = true; s.malla.material = s.falta ? dibujo(s.n).hud : s.hud; s.marco.classList.toggle('falta', !!s.falta); s.malla.scale.set(w, h, 1); s.malla.position.set(x + w / 2, H - y - h / 2, 0);
      s.marco.style.cssText = `display:block;left:${x - 3}px;top:${y - 3}px;width:${w + 6}px;height:${h + 6}px`; s.marco.firstChild.textContent = nombres[s.n]; s.marco.dataset.falta = s.falta ? (s.n === 'int' ? 'Lo tapa la carga' : 'Falta este espejo') : '';
    }
    renderer.setViewport(0, 0, W, H); camHud.right = W; camHud.top = H; camHud.updateProjectionMatrix(); renderer.clearDepth(); renderer.render(hud, camHud);
  }
  function oculta(s) { s.malla.visible = false; s.marco.style.display = 'none'; s.caja = null; }
  const sinPantalla = () => { for (const s of S) oculta(s); };
  const fuera = () => { for (const s of S) { oculta(s); s.n = ''; } quita(); };
  // Rótulos: tapado(x, y) → ¿cae debajo de un recuadro?; enEspejo(punto) → dónde sale ese punto dentro del recuadro grande, o null
  const tapado = (x, y) => S.some(s => s.caja && x > s.caja[0] - 14 && x < s.caja[0] + s.caja[2] + 14 && y > s.caja[1] - 6 && y < s.caja[1] + s.caja[3] + 26);
  const p = V3();
  function enEspejo(x, y, z, n) { const s = S.find(q => q.n === n && q.caja); if (!s) return null; p.set(x, y, z).applyMatrix4(s.vp); if (p.z > 1 || p.z < -1 || Math.abs(p.x) > 0.97 || Math.abs(p.y) > 1) return null; return [s.caja[0] + (1 - p.x) / 2 * s.caja[2], s.caja[1] + (1 - p.y) / 2 * s.caja[3]]; }
  // Hacia dónde hay que mirar desde el asiento para ver un espejo (grados: giro a la izquierda y altura) y cuánto ocupa
  function mira(n) { const q = puestos && puestos.l.find(x => x.n === n); if (!q) return null; const o = puestos.o.v.ojo || V3(0, 1.2, 0), d = q.c.clone().sub(o), r = Math.hypot(d.x, d.z); return { yaw: Math.atan2(-d.z, d.x) / RAD, pitch: Math.atan2(d.y, r) / RAD, d: d.length() }; }
  // ¿Qué espejo del coche hay en ese punto de la pantalla?
  function toca(ndc, camara) { if (!puestos) return ''; const r = new THREE.Raycaster(); r.setFromCamera(ndc, camara); for (const q of puestos.l) if (q.reflejo) { const h = []; THREE.Mesh.prototype.raycast.call(q.reflejo, r, h); if (h.length) return q.n; } return ''; }
  return { pinta, rompe, pantalla, sinPantalla, fuera, prepara, tapado, enEspejo, mira, toca, S };
}

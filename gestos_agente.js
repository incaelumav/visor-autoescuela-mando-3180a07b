// gestos_agente.js — lo que hace un agente además de lo de agente.js: balancea una luz, toca el silbato, sostiene una bandera y manda parar desde la moto.
// También, las ondas que hacen VER un sonido (silbato, claxon, sirena que todavía no se ve), porque el visor no suena. No importa three: se le pasa.
//   Anexo I del Reglamento General de Circulación (texto en vigor desde el 1/7/2025): 1.1.c luz roja o amarilla que se balancea; 1.1.e silbato; 1.2.a a c banderas;
//   1.2.d brazo inclinado hacia abajo y fijo, desde un vehículo. Prendas de colores llamativos y retrorreflectantes: art. 141.1.
import { creaAgente, viste } from './agente.js?v=a8226eda75';
import { taller } from './piezas_util.js?v=a8226eda75';
import { hazTela } from './brazo_conductor.js?v=a8226eda75';
const lim = (x, a, b) => Math.max(a, Math.min(b, x)), suave = x => { x = lim(x, 0, 1); return x * x * (3 - 2 * x); };

// ---------- ondas de sonido ----------
// tipo: 'cortos' (pi, pi, pi: 1.1.e, detenerse) · 'largo' (piiii: seguir) · 'claxon' (a golpes: art. 70.1) · 'sirena' (se oye y aún no se ve)
export const TOQUES = { cortos: { cada: 0.42, dura: 0.2, texto: 'PI  PI  PI', color: '#ffffff', fondo: '#c8141c' }, largo: { cada: 9, dura: 2.2, texto: 'PIIIIIIII', color: '#ffffff', fondo: '#0b8a3c' }, claxon: { cada: 0.62, dura: 0.3, texto: '¡Pi, pi, pi!', color: '#1a1a1a', fondo: '#ffd23a' }, sirena: { cada: 0.8, dura: 0.7, texto: 'Se oye una sirena', color: '#ffffff', fondo: '#1c56c8' } };
export const suena = (tipo, tt) => { const Q = TOQUES[tipo], k = tt / Q.cada, f = (k - Math.floor(k)) * Q.cada; return tt >= 0 && f < Q.dura ? f / Q.dura : -1; };
export function creaOndas(THREE, T, G, tipo) {
  const Q = TOQUES[tipo], g = new THREE.Group(); g.name = 'ondas-' + tipo; G.add(g); g.visible = false;
  const sp = (tx, x) => { const m = new THREE.SpriteMaterial({ map: tx, transparent: true, depthWrite: false, toneMapped: false, ...x }), s = new THREE.Sprite(m); s.renderOrder = 8; s.raycast = () => {}; g.add(s); T.mats['s' + tipo + g.children.length] = m; return s; };
  const letra = sp(T.lienzo(512, 128, (c, w, h) => { c.font = '800 64px system-ui, Arial, sans-serif'; let f = 64; while (c.measureText(Q.texto).width > w - 70 && f > 20) c.font = `800 ${--f}px system-ui, Arial, sans-serif`; const a = c.measureText(Q.texto).width + 56; c.fillStyle = Q.fondo; c.beginPath(); c.roundRect((w - a) / 2, 14, a, h - 28, 44); c.fill(); c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 5; c.stroke(); c.fillStyle = Q.color; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(Q.texto, w / 2, h / 2 + 3); }));
  const aro = T.lienzo(256, 256, (c, w) => { c.strokeStyle = '#fff'; c.lineCap = 'round'; for (const [a, b] of [[-0.7, 0.7], [Math.PI - 0.7, Math.PI + 0.7]]) { c.lineWidth = 13; c.beginPath(); c.arc(w / 2, w / 2, w * 0.43, a, b); c.stroke(); } }), A = [0, 1, 2].map(() => sp(aro, { color: Q.fondo, opacity: 0 }));
  // tt: segundos desde que empezó; dura: cuánto está sonando; p: dónde (marco de G); alto del letrero; cam: distancia a la cámara
  return { g, pon(tt, dura, p, esc = 1) {
    const on = tt >= 0 && tt < dura; g.visible = on; if (!on) return; g.position.set(...p); const e = suena(tipo, tt), pul = tipo === 'largo' ? 1 : e >= 0 ? 1.08 : 0.94, w = suave(tt / 0.2) * suave((dura - tt) / 0.25);
    letra.scale.set(1.75 * esc * pul, 0.4375 * esc * pul, 1); letra.position.set(0, 0.62 * esc, 0); letra.material.opacity = w;
    A.forEach((s, i) => { const v = tipo === 'largo' ? ((tt * 1.1 + i / 3) % 1) : ((tt / Q.cada + i) % 3) / 3, r = (0.35 + 1.25 * v) * esc; s.scale.set(r, r, 1); s.material.opacity = w * 0.95 * (1 - v) * suave(v / 0.12); });
  } };
}

// ---------- el agente a pie: encima de la figura de agente.js ----------
// extra: [{ t0, t1, haz: 'luz' (color: 'roja' | 'ambar') | 'cortos' | 'largo' | 'bandera' (color) }]
export function creaExtraAgente(THREE, grupo, extra) {
  const T = taller(THREE, grupo), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), q = new THREE.Quaternion(), D = V(0, -1, 0), v = V(); let B = null, ant = null;
  const conLuz = extra.find(x => x.haz === 'luz'), conSil = extra.some(x => x.haz === 'cortos' || x.haz === 'largo'), conBan = extra.find(x => x.haz === 'bandera');
  let porra = null, halo = null, pito = null, ban = null; const ondas = {};
  const malla = (geo, m, p, y = 0) => { const o = new THREE.Mesh(geo, m); T.geos.push(geo); o.position.y = y; o.castShadow = true; o.userData.sinAbollar = true; p.add(o); return o; };
  if (conLuz) {      // linterna de señales: mango negro y tubo que luce
    const c = conLuz.color === 'ambar' ? 0xffa310 : 0xff1c14; porra = new THREE.Group(); porra.name = 'luz-agente'; malla(new THREE.CylinderGeometry(0.02, 0.02, 0.16, 16), T.mat('mango', () => T.std(0x17181b, { roughness: 0.5 })), porra, -0.02);
    malla(new THREE.CapsuleGeometry(0.029, 0.34, 6, 18), T.mat('tubo', () => { const m = new THREE.MeshBasicMaterial({ color: c }); m.color.multiplyScalar(2.2); m.toneMapped = false; return m; }), porra, -0.29);
    const tx = T.lienzo(128, 128, (k, w) => { const g = k.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,255,255,.45)'); g.addColorStop(1, 'rgba(255,255,255,0)'); k.fillStyle = g; k.fillRect(0, 0, w, w); });
    halo = new THREE.Sprite(T.mat('halo', () => new THREE.SpriteMaterial({ map: tx, color: c, transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }))); halo.scale.setScalar(1.1); halo.position.y = -0.29; halo.raycast = () => {}; porra.add(halo);
  }
  if (conSil) { pito = malla(new THREE.CylinderGeometry(0.014, 0.014, 0.05, 14), T.mat('pito', () => T.std(0xc9ccd0, { roughness: 0.25, metalness: 0.85 })), grupo); pito.name = 'silbato'; for (const k of ['cortos', 'largo']) if (extra.some(x => x.haz === k)) ondas[k] = creaOndas(THREE, T, grupo, k); }
  if (conBan) { const c = { roja: 0xd6121c, verde: 0x0f9a43, amarilla: 0xffd000 }[conBan.color]; ban = new THREE.Group(); ban.name = 'bandera-' + conBan.color; const tela = hazTela(THREE, T, c, 0.7, 0.52, false); malla(new THREE.CylinderGeometry(0.011, 0.011, 1.05, 10), T.mat('asta', () => T.std(0xe8e4da, { roughness: 0.5 })), ban, -0.36); tela.o.position.y = -0.6; ban.add(tela.o); ban.tela = tela; }
  const brazo = (i, dir, w, codo = 0.06) => { const b = B[i], a = B[i + 1]; if (!(w > 0)) return; q.setFromUnitVectors(D, v.set(...dir).normalize()); b.quaternion.slerp(q, w); q.setFromAxisAngle(v.set(0, 0, 1), codo); a.quaternion.slerp(q, w); };
  function sobre(t) {
    const g = grupo.getObjectByName('agente'); if (!g) return; let m = null; g.traverse(o => { if (o.isSkinnedMesh && !m) m = o; }); if (!m) return;
    if (ant !== m) { ant = m; B = m.skeleton.bones; if (porra) { B[4].add(porra); porra.position.set(0, -0.32, 0); } if (ban) { B[4].add(ban); ban.position.set(0, -0.32, 0); } if (pito) { const cab = m.parent.children.find(o => o.isMesh && !o.isSkinnedMesh); (cab || g).add(pito); pito.position.set(0.112, 0.062, 0); pito.rotation.set(0, 0, Math.PI / 2); } }
    for (const x of extra) {
      const w = suave((t - x.t0) / 0.5) * suave((x.t1 - t) / 0.5);
      if (x.haz === 'luz') { const k = Math.sin((t - x.t0) * 2 * Math.PI * 0.62); brazo(3, [0.55, -0.62 + 0.18 * Math.abs(k), 0.12 + 0.72 * k], w, 0.1); if (w > 0) { porra.rotation.set(0, 0, 0.5); } porra.visible = w > 0.2; }      // de lado a lado, por delante del cuerpo
      if (x.haz === 'bandera') { const k = Math.sin((t - x.t0) * 2 * Math.PI * 0.55); brazo(3, [0.5, 0.42, 0.55 + 0.35 * k], w, 0.1); ban.visible = w > 0.2; ban.tela.ondea(t, 0.8); }
      if (ondas[x.haz]) {      // se lleva el silbato a la boca con la mano izquierda
        const w2 = suave((t - x.t0 + 0.5) / 0.4) * suave((x.t1 + 0.35 - t) / 0.35); if (w2 > 0) { q.setFromUnitVectors(D, v.set(0.62, -0.62, -0.35).normalize()); B[1].quaternion.slerp(q, w2); q.setFromUnitVectors(D, v.set(0.02, 0.9, 0.5).normalize()); const p = B[1].quaternion.clone().invert().multiply(q); B[2].quaternion.slerp(p, w2); }
        const p = V(0.05, 2.1, 0).add(g.position); ondas[x.haz].pon(t - x.t0, x.t1 - x.t0, p.toArray(), 1.25);
      }
    }
  }
  return { sobre, ponTiempo() {}, libera() { if (porra) porra.removeFromParent(); if (ban) ban.removeFromParent(); if (pito) pito.removeFromParent(); for (const k in ondas) ondas[k].g.removeFromParent(); T.libera(); } };
}
// Otra figura de agente (o de la organización, con chaleco) aparte de la que regula
export const creaOtroAgente = (THREE, VEH, G, p) => { const g = new THREE.Group(); G.add(g); const a = creaAgente(THREE, VEH, g, p), x = p.extra ? creaExtraAgente(THREE, g, p.extra) : null; return { ponTiempo: a.ponTiempo, sobre(t) { a.ponTiempo(t); if (x) x.sobre(t); }, libera() { if (x) x.libera(); a.libera(); g.removeFromParent(); } }; };

// ---------- el agente en moto ----------
// p: { de: 'G', gestos: [{ t0, t1, gesto: 'baja' (1.2.d: brazo inclinado hacia abajo y fijo) | 'sigueme' }], azules: true }
export function creaAgenteMoto(THREE, grupo, p) {
  const T = taller(THREE, grupo); let hecho = null, X = null;
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), D = V(0, -1, 0), q = new THREE.Quaternion(), qi = new THREE.Quaternion(), qr = new THREE.Quaternion(), v = V();
  function monta(o) {
    let m = null; o.v.grupo.traverse(x => { if (x.isSkinnedMesh && !m) m = x; }); if (!m) return null; const cu = m.parent, cab = cu.children.find(x => x.isMesh && !x.isSkinnedMesh), geo = m.geometry, antes = new Set(), sale = []; cu.traverse(x => antes.add(x)); const R = viste(THREE, { grupo: cu.parent }, T, true);
    if (cab) for (const x of [...cab.children]) if (!antes.has(x)) x.removeFromParent();      // la gorra no: lleva casco
    cu.traverse(x => { if (!antes.has(x)) sale.push(x); }); const B = m.skeleton.bones; for (const i of [12, 13]) if (B[i]) B[i].scale.setScalar(0.01);      // las manos cerradas dejan su sitio a los guantes blancos
    // luces azules delante y detrás, y bandas de color en los costados
    const L = [], mat = T.mat('azul', () => { const k = new THREE.MeshBasicMaterial({ color: 0x1238c8 }); k.toneMapped = false; return k; }), tx = T.lienzo(64, 64, (c, w) => { const g = c.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); g.addColorStop(0, 'rgba(210,225,255,1)'); g.addColorStop(0.3, 'rgba(70,120,255,.6)'); g.addColorStop(1, 'rgba(40,80,255,0)'); c.fillStyle = g; c.fillRect(0, 0, w, w); });
    const F = new THREE.Group(); F.name = 'luces-azules'; cu.parent.add(F); for (const [x, y, z] of [[0.62, 1.02, -0.2], [0.62, 1.02, 0.2], [-0.86, 1.16, 0]]) { const s = new THREE.Mesh(new THREE.SphereGeometry(0.048, 16, 12), mat); T.geos.push(s.geometry); s.position.set(x, y, z); F.add(s); const h = new THREE.Sprite(T.mat('hazul' + L.length, () => new THREE.SpriteMaterial({ map: tx, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }))); h.raycast = () => {}; h.position.copy(s.position); F.add(h); L.push(h); } { const a = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.42, 8), T.mat('mastil', () => T.std(0x2a2c30, { roughness: 0.5 }))); T.geos.push(a.geometry); a.position.set(-0.86, 0.93, 0); F.add(a); }
    return { v: o.v, m, cu, geo, B, R, L, F, quita() { m.geometry = geo; for (const x of sale) x.removeFromParent(); F.removeFromParent(); for (const i of [12, 13]) if (B[i]) B[i].scale.setScalar(1); } };
  }
  function sobre(t, { veh }) {
    const o = veh[p.de]; if (!o) return; if (hecho !== o.v) { if (X) X.quita(); hecho = o.v; X = monta(o); } if (!X) return;
    X.L.forEach((h, i) => { const f = (t * 2.1 + (i === 1 ? 0.5 : i === 2 ? 0.25 : 0)) % 1, on = p.azules !== false && f < 0.42 && (f * 14 | 0) % 2 === 0; h.material.opacity = on ? 0.95 : 0.12; h.scale.setScalar(on ? 0.75 : 0.25); });
    qi.copy(X.cu.quaternion).invert();
    for (const g of p.gestos || []) { const w = suave((t - g.t0) / 0.7) * suave((g.t1 - t) / 0.6); if (!(w > 0)) continue; const d = g.gesto === 'sigueme' ? [0.05, 0.75 + 0.25 * Math.sin(t * 5), 0.55] : [0.1, -0.62, 0.78];      // hacia abajo, inclinado hacia la derecha y quieto
      q.setFromUnitVectors(D, v.set(...d).applyQuaternion(qi).normalize()); X.B[3].quaternion.slerp(q, w); X.B[4].quaternion.slerp(qr.identity(), w); if (X.cab) X.cab.rotation.y -= 0.6 * w; }
  }
  return { sobre, ponTiempo() {}, libera() { if (X) X.quita(); T.libera(); } };
}

// balon.js — el balón que rueda a la calzada delante de un niño. Solo dibujo: el motor no lo conoce (no choca con nadie).
// No importa three: se le pasa. creaBalones(sim, THREE, estado, altura) → { grupo, ponTiempo(t), libera() }. Lo usa extras_calle.js.
// En el actor a pie (ruta: { cruza, lado, a }): balon: { t: segundo en que se le escapa, b0: a cuántos metros del eje de la calle está (9,6), b1: dónde se para,
//   al otro lado (−7,2: contra el bordillo), da: metros más cerca (−) o más lejos (+) del cruce que el niño (−0,3), v: m/s con los que sale (5) }.
// Rueda frenándose (a velocidad v al salir y cero al llegar), bota un par de veces al bajar el bordillo y gira lo que anda. Si el niño llega hasta él, lo coge.
const R = 0.115, DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]];
export function creaBalones(sim, THREE, estado, altura) {
  const quienes = sim.actores.filter(a => a.d.balon && a.ru.pie); if (!quienes.length) return null;
  const grupo = new THREE.Group(), geo = new THREE.SphereGeometry(R, 40, 28), tex = textura(THREE);
  const mat = new THREE.MeshStandardMaterial({ map: tex, bumpMap: tex, bumpScale: 0.4, roughness: 0.42, metalness: 0 }), L = [];
  for (const a of quienes) {
    const q = a.d.balon, r = a.ru.def, u = DIRS[r.cruza], sg = r.lado === 'izq' ? -1 : 1, n = [-u[1] * sg, u[0] * sg], al = a.ru.aC + (q.da ?? -0.3), b0 = q.b0 ?? 9.6, b1 = q.b1 ?? -7.2, v = q.v ?? 5;
    const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.receiveShadow = true; grupo.add(m);
    const o = { a, m, q, u, n, al, b0, b1, v, T: 2 * (b0 - b1) / v, eje: new THREE.Vector3(-n[1], 0, -n[0]), coge: null }; L.push(o);
    // ¿cuándo lo alcanza? (si a él lo han atropellado, nunca)
    for (let t = q.t; t < sim.dur; t += 0.05) { const e = estado(sim, a, t), p = sitio(o, t); if (a.choque >= 0 && t >= a.choque) break; if (Math.hypot(e.x - p[0], e.y - p[1]) < 0.5) { o.coge = t; break; } }
  }
  function sitio(o, t) {      // → [x, y, metros rodados, segundos desde que se escapa]
    const w = Math.max(0, t - o.q.t), f = Math.min(1, w / o.T), s = (o.b0 - o.b1) * (1 - (1 - f) ** 2), b = o.b0 - s;
    return [o.u[0] * o.al + o.n[0] * b, o.u[1] * o.al + o.n[1] * b, s, w];
  }
  function ponTiempo(t) {
    for (const o of L) {
      const p = sitio(o, o.coge != null ? Math.min(t, o.coge) : t); let x = p[0], y = p[1], z = Math.max(0, altura(x, y)) + R;
      const w = p[3]; if (w > 0) z += 0.3 * Math.abs(Math.sin(Math.PI * w / 0.42)) * Math.exp(-2.4 * w);
      if (o.coge != null && t > o.coge) {      // lo lleva en las manos, delante del pecho
        const e = estado(sim, o.a, t), k = Math.min(1, (t - o.coge) / 0.35), hx = e.x + Math.cos(e.h) * 0.24, hy = e.y + Math.sin(e.h) * 0.24, hz = Math.max(0, altura(e.x, e.y)) + 0.78;
        x += (hx - x) * k; y += (hy - y) * k; z += (hz - z) * k;
      }
      o.m.position.set(x, z, -y); o.m.quaternion.setFromAxisAngle(o.eje, p[2] / R);
    }
  }
  ponTiempo(0);
  return { grupo, ponTiempo, libera() { geo.dispose(); mat.dispose(); tex.dispose(); } };
}
// Balón de fútbol: pentágonos oscuros en los 12 vértices de un icosaedro y las costuras entre ellos
export { textura as texturaBalon };
function textura(THREE) {
  const W = 512, H = 256, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), im = x.createImageData(W, H), g = (1 + Math.sqrt(5)) / 2, V = [];
  for (const i of [-1, 1]) for (const j of [-g, g]) V.push([0, i, j], [i, j, 0], [j, 0, i]);
  const l = Math.hypot(1, g); V.forEach(v => { v[0] /= l; v[1] /= l; v[2] /= l; });
  for (let i = 0; i < H; i++) for (let j = 0; j < W; j++) {
    const th = Math.PI * (i + 0.5) / H, ph = 2 * Math.PI * j / W, p = [-Math.cos(ph) * Math.sin(th), Math.cos(th), Math.sin(ph) * Math.sin(th)], d = V.map(v => Math.acos(Math.max(-1, Math.min(1, v[0] * p[0] + v[1] * p[1] + v[2] * p[2])))).sort((a, b) => a - b);
    const negro = d[0] < 0.36, costura = Math.abs(d[0] - 0.36) < 0.018 || (!negro && (d[1] - d[0] < 0.03) && d[0] > 0.36), k = (i * W + j) * 4, q = costura ? [92, 92, 96] : negro ? [30, 32, 38] : [238, 238, 234];
    im.data[k] = q[0]; im.data[k + 1] = q[1]; im.data[k + 2] = q[2]; im.data[k + 3] = 255;
  }
  x.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}

// deslumbre.js — lo que ve quien recibe unas largas (o el sol bajo) de frente, solo en la vista desde dentro.
// Mientras dura, un velo de luz alrededor del foco se come el contraste; después la vista tarda unos segundos en volver.
// Todo sale del segundo de la escena (se mira también lo que pasó en los segundos de antes), así que vale parado, hacia atrás o a cámara lenta.
// Es una recreación para entenderlo, no una medida: cada persona tarda distinto en recuperarse.
import * as THREE from 'three'; import { creaHuella, DURA, REJA } from './huella_luz.js?v=6f33fce730';

const RECUPERA = 1.7;       // segundos en que se va casi dos tercios de la ceguera de después
const ATRAS = 5, PASO = 0.4;
const suave = (a, b, x) => { const q = Math.min(1, Math.max(0, (x - a) / (b - a))); return q * q * (3 - 2 * q); };

// c: { scene, cam, sol (la luz, para mirar sus sombras), estado, largas(actor, estado) }
export function creaDeslumbre(c) {
  const U = { uP: { value: new THREE.Vector2() }, uAsp: { value: 1 }, uAhora: { value: 0 }, uResto: { value: 0 }, uSol: { value: 0 }, uTono: { value: new THREE.Color(1, 0.8, 0.52) }, tSomb: { value: null }, uSomb: { value: new THREE.Matrix4() }, uMira: { value: new THREE.Vector4() }, uAncho: { value: 1 } };
  let ahora = 0, resto = 0, marca = 0, tapa = false, solAtras = null; const vE = new THREE.Vector3(), dE = new THREE.Vector3();
  const mat = new THREE.ShaderMaterial({
    uniforms: U, transparent: true, depthTest: false, depthWrite: false, fog: false, toneMapped: false,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendEquation: THREE.AddEquation,
    // si entre los ojos y el sol hay una casa o un árbol, no deslumbra: se mira en el mapa de sombras, en unos cuantos puntos alrededor (uMira: el punto, y 1 si hay que mirarlo)
    vertexShader: `#include <packing>
      uniform sampler2D tSomb; uniform mat4 uSomb; uniform vec4 uMira; varying vec2 vP; varying float vDa;
      void main() { vP = position.xy; gl_Position = vec4(position.xy, 0.0, 1.0); vDa = 1.0;
        if (uMira.w > 0.5) { vec4 s = uSomb * vec4(uMira.xyz, 1.0); s.xyz /= s.w; vDa = 0.0; for (int j = -2; j < 3; j ++) for (int i = -2; i < 3; i ++) { vec2 q = s.xy + vec2(i, j) * 0.0022; vDa += (q.x < 0.0 || q.x > 1.0 || q.y < 0.0 || q.y > 1.0) ? 0.04 : 0.04 * step(s.z - 0.0012, unpackRGBAToDepth(texture2D(tSomb, q))); } } }`,
    fragmentShader: `uniform vec2 uP; uniform float uAsp; uniform float uAhora; uniform float uResto; uniform float uSol; uniform float uAncho; uniform vec3 uTono; varying vec2 vP; varying float vDa;
      void main() {
        vec2 q = (vP - uP) * vec2(uAsp, 1.0) * uAncho; float r2 = dot(q, q), r = sqrt(r2), ang = atan(q.y, q.x);
        float rayo = 0.82 + 0.18 * sin(ang * 14.0) * sin(ang * 9.0 + 1.7);
        float da = uAhora * vDa, velo = da * (1.7 * exp(-r2 * 30.0) + 0.042 / (r2 + 0.05) * exp(-r * 1.5) * rayo + mix(0.004, 0.03, uSol));
        float quema = uResto * (0.8 + 0.2 * exp(-r2 * 9.0));                       // después: todo oscuro, y una mancha donde estaba la luz
        vec3 luz = mix(vec3(1.0, 0.96, 0.86), uTono, uSol) * velo;
        gl_FragColor = vec4(luz, clamp(max(quema, da * (mix(0.62, 0.4, uSol) + 0.33 * exp(-r2 * 3.0))), 0.0, 0.97));
      }`,
  });
  const hoja = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat); hoja.name = 'deslumbre'; hoja.frustumCulled = false; hoja.renderOrder = 9999; hoja.raycast = () => {}; hoja.visible = false;
  // los espejos y las ventanitas miran la misma escena con otra cámara: el velo es solo de quien está sentado
  // (salvo el sol cuando da en el espejo: ahí el velo es del propio espejo)
  hoja.onBeforeRender = (r, s, cam) => {
    if (cam.userData.espejo && solAtras) { cam.getWorldDirection(dE); const f = suave(0.72, 0.97, solAtras.dot(dE)); if (f > 0) { vE.copy(solAtras).multiplyScalar(500).add(cam.position).project(cam); U.uP.value.set(vE.x, vE.y); U.uAsp.value = cam.aspect; U.uAhora.value = f; U.uResto.value = 0; U.uSol.value = 1; U.uAncho.value = 0.2; U.uMira.value.w = 0; mat.uniformsNeedUpdate = true; return; } }
    U.uP.value.copy(pY); U.uAsp.value = c.cam.aspect; U.uSol.value = solY; U.uAncho.value = 1; mat.uniformsNeedUpdate = true;
    const si = cam === c.cam; U.uAhora.value = si ? ahora : 0; U.uResto.value = si ? resto : 0; const m = tapa && c.sol && c.sol.castShadow && c.sol.shadow.map; U.uMira.value.w = m ? 1 : 0; if (m) { U.tSomb.value = m.texture; U.uSomb.value.copy(c.sol.shadow.matrix); } };
  const pY = new THREE.Vector2(); let solY = 0; c.scene.add(hoja);
  const v3 = new THREE.Vector3(), mira = new THREE.Vector3();

  // cuánto le da a «yo», en el segundo t, el que más le deslumbra: { k: 0..1, x, y }
  function luzEn(sim, yo, t) {
    const e = c.estado(sim, yo, t), fx = Math.cos(e.h), fy = Math.sin(e.h); let mejor = { k: 0 };
    for (const o of sim.actores) {
      if (o === yo) continue; const q = c.estado(sim, o, t); if (!c.largas(o, q)) continue;
      const cx = Math.cos(q.h), cy = Math.sin(q.h), L = (o.T && o.T.L || 4.2) / 2, x = q.x + cx * L, y = q.y + cy * L, dx = x - e.x, dy = y - e.y, d = Math.hypot(dx, dy); if (d < 1 || d > 190) continue;
      const frente = suave(0.86, 0.985, -(cx * dx + cy * dy) / d), ve = yo.d.tipo === 'peaton' ? 1 : suave(0.55, 0.93, (fx * dx + fy * dy) / d);
      let k = frente * ve / (1 + (d / 62) ** 2); if (k < 0.02 || k <= mejor.k) continue;
      for (const b of sim.actores) {      // un camión o una furgoneta por medio lo tapan
        if (b === yo || b === o || !b.T || !b.T.alto) continue; const w = c.estado(sim, b, t), cb = Math.cos(w.h), sb = Math.sin(w.h);
        for (let i = 1; i < 12 && k; i++) { const px = e.x + dx * i / 12 - w.x, py = e.y + dy * i / 12 - w.y; if (Math.abs(px * cb + py * sb) < b.T.L / 2 && Math.abs(-px * sb + py * cb) < b.T.W / 2) k = 0; }
      }
      if (k > mejor.k) mejor = { k, x, y, d, W: o.d.tipo === 'moto' || o.d.tipo === 'ciclomotor' ? 0 : (o.T && o.T.W || 1.8) * 0.35, cx, cy };
    }
    return mejor;
  }

  // las de quien viene detrás, con las largas o con las cortas pegado, que entran por el espejo de dentro
  function luzTras(sim, yo, t) {
    const e = c.estado(sim, yo, t), fx = Math.cos(e.h), fy = Math.sin(e.h); let mejor = 0;
    for (const o of sim.actores) {
      if (o === yo) continue; const q = c.estado(sim, o, t), L = c.largas(o, q); if (!L) continue; const cx = Math.cos(q.h), cy = Math.sin(q.h), l = (o.T && o.T.L || 4.2) / 2, dx = e.x - q.x - cx * l, dy = e.y - q.y - cy * l, d = Math.hypot(dx, dy); if (d < 1 || d > 120) continue;
      mejor = Math.max(mejor, suave(0.9, 0.99, (cx * dx + cy * dy) / d) * suave(0.86, 0.97, (fx * dx + fy * dy) / d) / (1 + (d / 45) ** 2));
    }
    return mejor;
  }

  // La huella: los momentos con luz de los últimos segundos y dónde caía cada faro en el ojo (se mira al frente). Se guardan en una rejilla de tiempo para no repetir cuentas.
  const huella = creaHuella(THREE, c.scene, c.cam), vistos = new Map(), miradas = new Map(); let deQue = null, vez = 0, caida = -0.03;
  // Dónde caía en el ojo algo que estaba delante (x: a la derecha, y: arriba, en tangentes, visto mirando al frente), con la mirada de aquel momento: si se giró la vista, la luz corrió por la retina.
  function enOjo(q, g) {
    const m = miradas.get(g) || miradas.get(g + 1) || [0, Math.atan(caida)], cy = Math.cos(m[0]), sy = Math.sin(m[0]), cp = Math.cos(m[1]), sp = Math.sin(m[1]), f = (x, y) => { const f1 = cy + x * sy, r1 = x * cy - sy, f2 = f1 * cp + y * sp; return f2 > 0.3 ? [r1 / f2, (y * cp - f1 * sp) / f2, f2 / Math.hypot(1, x, y)] : null; }, a = f(q.x1, q.y1), b = f(q.x2, q.y2);
    return a && b ? { ...q, k: q.k * suave(0.2, 0.8, a[2]), x1: a[0], y1: a[1], x2: b[0], y2: b[1] } : null;
  }
  function rastro(o) {
    const e = c.estado(o.sim, o.yo, o.t), ch = Math.cos(e.h), sh = Math.sin(e.h), P = c.cam.position, ex = (P.x - e.x) * ch + (-P.z - e.y) * sh, ey = -(P.x - e.x) * sh + (-P.z - e.y) * ch, ah = performance.now();
    if (mira.x * ch - mira.z * sh > 0.97) caida = mira.y;      // cuánto cae la vista cuando se mira al frente
    if (deQue !== o.sim || vistos.yo !== o.yo || ah - vez > 1500) { if (deQue !== o.sim || vistos.yo !== o.yo) miradas.clear(); vistos.clear(); vistos.yo = o.yo; deQue = o.sim; vez = ah; }      // y cada poco se repite, por si han cambiado las luces a mano
    miradas.set(Math.floor(o.t / REJA), [Math.atan2(mira.x * sh + mira.z * ch, mira.x * ch - mira.z * sh), Math.asin(Math.max(-1, Math.min(1, mira.y)))]);
    const l = [];
    for (let g = Math.floor(o.t / REJA); g >= 0 && o.t - g * REJA < DURA; g--) {
      let q = vistos.get(g);
      if (q === undefined) {
        const t = g * REJA, z = luzEn(o.sim, o.yo, t); q = null;
        if (z.k > 0.05) { const w = c.estado(o.sim, o.yo, t), cw = Math.cos(w.h), sw = Math.sin(w.h), X = w.x + ex * cw - ey * sw, Y = w.y + ex * sw + ey * cw;
          const en = m => { const dx = z.x - z.cy * m - X, dy = z.y + z.cx * m - Y, al = Math.max(0.6, dx * cw + dy * sw); return [-(-dx * sw + dy * cw) / al, -0.45 / al]; }, a = en(z.W), b = en(-z.W);
          q = { k: Math.min(1, z.k * 1.35), x1: a[0], y1: a[1], x2: b[0], y2: b[1], uno: !z.W, r: Math.min(0.05, 0.011 + 0.34 / z.d) }; }      // de lejos el resplandor los junta; de cerca, cada uno con su tamaño
        else if (o.espejo) { const k = luzTras(o.sim, o.yo, t) * o.espejo.k * 0.8; if (k > 0.05) { vE.copy(o.espejo.p).sub(P); const al = Math.max(0.2, vE.x * ch - vE.z * sh), x = (vE.x * sh + vE.z * ch) / al, y = vE.y / al; q = { k, x1: x - 0.022, y1: y, x2: x + 0.022, y2: y, r: 0.011 }; } }
        vistos.set(g, q);
      }
      const z = q && enOjo(q, g); if (z) l.push({ ...z, s: o.t - g * REJA });
    }
    return l;
  }

  return {
    // o: { sim, yo, t, dentro, espejo: { p: dónde está, k: cuánto devuelve }, noche (0..1), sol: dirección o null, siempre: aunque algo lo tape }
    pon(o) {
      ahora = resto = 0; solAtras = o.dentro && o.sol && o.atras ? o.sol : null; hoja.visible = huella.hoja.visible = false; marca = 0; if (!o.dentro) return;
      c.cam.getWorldDirection(mira); let donde = null;
      const deCara = o.sol ? suave(0.6, 0.97, o.sol.dot(mira)) : 0;
      if (o.noche > 0.3 && deCara < 0.02) {      // (al amanecer y al atardecer «noche» vale 0,5: ahí manda el sol)
        const q = luzEn(o.sim, o.yo, o.t); let antes = 0;
        for (let s = PASO; s <= ATRAS && o.t - s >= 0; s += PASO) antes = Math.max(antes, luzEn(o.sim, o.yo, o.t - s).k * Math.exp(-s / RECUPERA));
        if (q.k) { v3.set(q.x, c.cam.position.y - 0.45, -q.y); const f = suave(-0.1, 0.75, v3.clone().sub(c.cam.position).normalize().dot(mira)); ahora = Math.min(1, q.k * 1.35) * o.noche * f; donde = v3; }
        if (o.espejo) {
          const k = luzTras(o.sim, o.yo, o.t) * o.espejo.k * o.noche * 0.8; if (k > ahora) { const f = suave(0.2, 0.9, v3.copy(o.espejo.p).sub(c.cam.position).normalize().dot(mira)); ahora = Math.max(ahora, k * f); v3.copy(o.espejo.p); donde = v3; }
        }
        resto = Math.max(0, Math.min(0.93, antes * 1.25) * o.noche - ahora); U.uSol.value = 0; marca = huella.pon(rastro(o), o.noche, o.t);
        tapa = false;
      } else if (o.sol) { tapa = !o.siempre; if (o.frio) U.uTono.value.setRGB(1, 0.8, 0.74); else U.uTono.value.setRGB(1, 0.8, 0.52); U.uMira.value.set(c.cam.position.x + o.sol.x * 2.4, c.cam.position.y + o.sol.y * 2.4, c.cam.position.z + o.sol.z * 2.4, 0);
        const f = deCara; ahora = (o.fuerza ?? 0.62) * f; if (f) { v3.copy(o.sol).multiplyScalar(500).add(c.cam.position); donde = v3; } U.uSol.value = 1;
      }
      if (donde) { donde.project(c.cam); U.uP.value.set(donde.x, donde.y); } U.uAsp.value = c.cam.aspect; pY.copy(U.uP.value); solY = U.uSol.value; hoja.visible = ahora + resto > 0.012 || !!solAtras;
    },
    get ahora() { return ahora; }, get resto() { return resto; }, get marca() { return marca; },
  };
}

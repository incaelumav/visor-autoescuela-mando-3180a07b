// deslumbre.js — lo que ve quien recibe unas largas (o el sol bajo) de frente, solo en la vista desde dentro.
// Mientras dura, un velo de luz alrededor del foco se come el contraste; después la vista tarda unos segundos en volver.
// Todo sale del segundo de la escena (se mira también lo que pasó en los segundos de antes), así que vale parado, hacia atrás o a cámara lenta.
// Es una recreación para entenderlo, no una medida: cada persona tarda distinto en recuperarse.
import * as THREE from 'three';

const RECUPERA = 1.7;       // segundos en que se va casi dos tercios de la ceguera de después
const ATRAS = 5, PASO = 0.4;
const suave = (a, b, x) => { const q = Math.min(1, Math.max(0, (x - a) / (b - a))); return q * q * (3 - 2 * q); };

// c: { scene, cam, estado, largas(actor, estado) }
export function creaDeslumbre(c) {
  const U = { uP: { value: new THREE.Vector2() }, uAsp: { value: 1 }, uAhora: { value: 0 }, uResto: { value: 0 }, uSol: { value: 0 } };
  let ahora = 0, resto = 0;
  const mat = new THREE.ShaderMaterial({
    uniforms: U, transparent: true, depthTest: false, depthWrite: false, fog: false, toneMapped: false,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendEquation: THREE.AddEquation,
    vertexShader: 'varying vec2 vP; void main() { vP = position.xy; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `uniform vec2 uP; uniform float uAsp; uniform float uAhora; uniform float uResto; uniform float uSol; varying vec2 vP;
      void main() {
        vec2 q = (vP - uP) * vec2(uAsp, 1.0); float r2 = dot(q, q), r = sqrt(r2), ang = atan(q.y, q.x);
        float rayo = 0.82 + 0.18 * sin(ang * 14.0) * sin(ang * 9.0 + 1.7);
        float velo = uAhora * (1.7 * exp(-r2 * 30.0) + 0.042 / (r2 + 0.05) * exp(-r * 1.5) * rayo + mix(0.004, 0.03, uSol));
        float quema = uResto * (0.8 + 0.2 * exp(-r2 * 9.0));                       // después: todo oscuro, y una mancha donde estaba la luz
        vec3 luz = mix(vec3(1.0, 0.96, 0.86), vec3(1.0, 0.8, 0.52), uSol) * velo + vec3(0.05, 0.03, 0.07) * uResto * exp(-r2 * 14.0);
        gl_FragColor = vec4(luz, clamp(max(quema, uAhora * (mix(0.62, 0.4, uSol) + 0.33 * exp(-r2 * 3.0))), 0.0, 0.97));
      }`,
  });
  const hoja = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat); hoja.name = 'deslumbre'; hoja.frustumCulled = false; hoja.renderOrder = 9999; hoja.raycast = () => {}; hoja.visible = false;
  // los espejos y las ventanitas miran la misma escena con otra cámara: el velo es solo de quien está sentado
  hoja.onBeforeRender = (r, s, cam) => { const si = cam === c.cam; U.uAhora.value = si ? ahora : 0; U.uResto.value = si ? resto : 0; };
  c.scene.add(hoja);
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
      if (k > mejor.k) mejor = { k, x, y };
    }
    return mejor;
  }

  return {
    // o: { sim, yo, t, dentro, noche (0..1), sol: dirección o null }
    pon(o) {
      ahora = resto = 0; hoja.visible = false; if (!o.dentro) return;
      c.cam.getWorldDirection(mira); let donde = null;
      if (o.noche > 0.3) {
        const q = luzEn(o.sim, o.yo, o.t); let antes = 0;
        for (let s = PASO; s <= ATRAS && o.t - s >= 0; s += PASO) antes = Math.max(antes, luzEn(o.sim, o.yo, o.t - s).k * Math.exp(-s / RECUPERA));
        if (q.k) { v3.set(q.x, c.cam.position.y - 0.45, -q.y); const f = suave(-0.1, 0.75, v3.clone().sub(c.cam.position).normalize().dot(mira)); ahora = Math.min(1, q.k * 1.35) * o.noche * f; donde = v3; }
        resto = Math.max(0, Math.min(0.93, antes * 1.25) * o.noche - ahora); U.uSol.value = 0;
      } else if (o.sol) {
        const f = suave(0.6, 0.97, o.sol.dot(mira)); ahora = 0.85 * f; if (f) { v3.copy(o.sol).multiplyScalar(500).add(c.cam.position); donde = v3; } U.uSol.value = 1;
      }
      if (donde) { donde.project(c.cam); U.uP.value.set(donde.x, donde.y); } U.uAsp.value = c.cam.aspect; hoja.visible = ahora + resto > 0.012;
    },
    get ahora() { return ahora; }, get resto() { return resto; },
  };
}

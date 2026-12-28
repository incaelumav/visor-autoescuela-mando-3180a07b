// lluvia.js — gotas y salpicaduras alrededor de la cámara, movidas en el sombreador (sin trabajo por fotograma en el procesador).
//   const ll = creaLluvia(scene, { gotas: 5000, salpicaduras: 900 });      las que caen con la cantidad de siempre (0,6)
//   ll.cantidad(f, k)    f: cuánto llueve, de 0 (nada) a 1 (aguacero); 0,6 es la lluvia de siempre. k: parte que se dibuja según la calidad (1 = todas)
//   ll.pinta(dt)         mueve la lluvia dt segundos      ll.libera()   la quita y suelta la memoria
// De noche las gotas no se ven solas: solo las que cruzan la luz de un faro o de una farola (luz_gotas.js).
import * as THREE from 'three';
import { U_TECHO, GLSL_TECHO } from './techo.js?v=78182037bd';
import { U_LUZ, GLSL_LUZ, instancias } from './luz_gotas.js?v=78182037bd';

const AZAR = 'float azar(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }', TIRA = [-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], MAX = 1.9;

export function creaLluvia(scene, op = {}) {
  const nG = op.gotas || 5000, nS = op.salpicaduras || 900;
  const u = { uT: { value: 0 }, uLargo: { value: 1 }, uFuerza: { value: 1 }, uColor: { value: new THREE.Color(0xc9d3dc) }, ...U_LUZ, ...U_TECHO };
  const mat = (vertexShader, fragmentShader) => new THREE.ShaderMaterial({ uniforms: u, vertexShader, fragmentShader, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false });
  // gotas: una caja de 32 × 14 × 32 m que va con la cámara; las que salen por un lado entran por el otro, así no se arrastran al moverse
  const mG = mat(`${GLSL_TECHO}${GLSL_LUZ} attribute vec4 semilla; uniform float uT; uniform float uLargo; varying vec2 vP; varying float vA; varying vec3 vL;
    void main(){
      vec3 caja = vec3(32.0, 14.0, 32.0), cae = vec3(0.9, -(8.0 + 2.5 * semilla.w), 0.4);
      vec3 p = semilla.xyz * caja + cae * uT;
      p = mod(p - cameraPosition + caja * 0.5, caja) - caja * 0.5 + cameraPosition;
      vec3 eje = normalize(cae), ojo = cameraPosition - p; float d = length(ojo);
      vec3 lado = cross(eje, ojo); lado /= max(length(lado), 1e-4);
      float ancho = max(0.0022, d * 0.0007) * mix(0.8, 1.0, uLargo);
      vP = vec2(position.x, position.y); vA = smoothstep(1.6, 3.5, d) * (1.0 - smoothstep(10.0, 16.0, d)) * smoothstep(0.0, 0.15, p.y - ySuelo(p.xz)) * (1.0 - bajoTecho(p)) * (1.0 - bajoCoche(p)); vL = luzGota(p);
      gl_Position = projectionMatrix * viewMatrix * vec4(p + lado * position.x * ancho - eje * position.y * (0.22 + 0.2 * semilla.w) * uLargo, 1.0);
    }`, `uniform float uFuerza; uniform float uBase; uniform vec3 uColor; varying vec2 vP; varying float vA; varying vec3 vL;
    void main(){ float l = max(vL.r, vL.b), a = (1.0 - vP.x * vP.x) * sin(3.14159 * clamp(vP.y, 0.0, 1.0)) * vA * uFuerza * (0.32 * mix(0.4, 1.0, uBase) + 0.3 * min(l, 1.0)); if (a < 0.004) discard; gl_FragColor = vec4(uColor * uBase + vL * 0.9, a); }`);
  // salpicaduras: aros pequeños a ras de suelo que nacen, se abren y se apagan; cada vez en otro sitio
  const mS = mat(`${AZAR}${GLSL_TECHO}${GLSL_LUZ} attribute vec4 semilla; uniform float uT; varying vec2 vP; varying float vA; varying vec3 vL;
    void main(){
      float t = uT * (2.2 + semilla.z) + semilla.w * 10.0, vez = mod(floor(t), 512.0), edad = fract(t);
      vec2 p = vec2(azar(semilla.xy + vez * 0.017), azar(semilla.yx + vez * 0.031)) * 36.0;
      p = mod(p - cameraPosition.xz + 18.0, 36.0) - 18.0 + cameraPosition.xz;
      vP = vec2(position.x, position.y * 2.0 - 1.0);
      vec3 q = vec3(p.x, ySuelo(p) + 0.035, p.y); float d = distance(q, cameraPosition);
      vA = (1.0 - edad) * (1.0 - smoothstep(11.0, 20.0, d)) * (1.0 - bajoTecho(q)) * (1.0 - bajoCoche(q)); vL = luzGota(q + vec3(0.0, 0.3, 0.0));
      float r = 0.012 + 0.05 * edad; q.xz += vP * r;
      gl_Position = projectionMatrix * viewMatrix * vec4(q, 1.0);
    }`, `uniform float uFuerza; uniform float uBase; uniform vec3 uColor; varying vec2 vP; varying float vA; varying vec3 vL;
    void main(){ float r = length(vP), a = smoothstep(0.5, 0.8, r) * (1.0 - smoothstep(0.8, 1.0, r)) * vA * uFuerza * 0.35; if (a < 0.004) discard; gl_FragColor = vec4(uColor * uBase + vL * 0.6, a); }`);
  const grupo = new THREE.Group(); grupo.name = 'lluvia'; let vel = 1;
  const piezas = [[nG, mG, 7], [nS, mS, 6]].map(([n, m, orden]) => {
    const o = new THREE.Mesh(instancias(Math.ceil(n * MAX), TIRA), m); o.frustumCulled = false; o.renderOrder = orden; o.raycast = () => {}; grupo.add(o); return o;   // raycast vacío: no estorba al pulsar
  });
  scene.add(grupo);
  return {
    grupo,
    pinta(dt) { u.uT.value = (u.uT.value + dt * vel) % 3600; },
    cantidad(f, k = 1) {      // poca: gotas sueltas, cortas y lentas; mucha: cortina de rayas largas
      grupo.visible = f > 0.005 && k > 0; if (!grupo.visible) return; const q = f / 0.6, c = Math.min(MAX, q ** 1.25) * k;
      piezas[0].geometry.instanceCount = Math.ceil(nG * c); piezas[1].geometry.instanceCount = Math.ceil(nS * c);
      u.uFuerza.value = Math.min(1.25, 0.7 + 0.3 * q); u.uLargo.value = Math.min(1.45, 0.45 + 0.55 * q); vel = Math.min(1.2, 0.65 + 0.35 * q);
    },
    libera() { scene.remove(grupo); for (const o of piezas) { o.geometry.dispose(); o.material.dispose(); } },
  };
}

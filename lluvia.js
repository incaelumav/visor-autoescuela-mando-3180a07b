// lluvia.js — gotas y salpicaduras alrededor de la cámara, movidas en el shader (sin trabajo por fotograma en el procesador).
//   const ll = creaLluvia(scene, { gotas: 5000, salpicaduras: 900 });
//   ll.cantidad(gotas, salpicaduras)   menos de las que se crearon (calidad media)
//   ll.pinta(segundos)   mueve la lluvia      ll.fuerza(0..1)   cuánto se ve      ll.libera()   la quita y suelta la memoria
import * as THREE from 'three';
import { U_TECHO, GLSL_TECHO } from './techo.js?v=589dc9ce7e';

const AZAR = 'float azar(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }';

function instancias(n) {
  const g = new THREE.InstancedBufferGeometry(); g.instanceCount = n;
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  const s = new Float32Array(n * 4); for (let i = 0; i < s.length; i++) s[i] = Math.random();
  g.setAttribute('semilla', new THREE.InstancedBufferAttribute(s, 4)); return g;
}

export function creaLluvia(scene, op = {}) {
  const u = { uT: { value: 0 }, uFuerza: { value: 1 }, uColor: { value: new THREE.Color(0xc9d3dc) }, ...U_TECHO };
  const mat = (vertexShader, fragmentShader) => new THREE.ShaderMaterial({ uniforms: u, vertexShader, fragmentShader, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false });
  // gotas: una caja de 32 × 14 × 32 m que va con la cámara; las que salen por un lado entran por el otro, así no se arrastran al moverse
  const mG = mat(`${GLSL_TECHO} attribute vec4 semilla; uniform float uT; varying vec2 vP; varying float vA;
    void main(){
      vec3 caja = vec3(32.0, 14.0, 32.0), cae = vec3(0.9, -(8.0 + 2.5 * semilla.w), 0.4);
      vec3 p = semilla.xyz * caja + cae * uT;
      p = mod(p - cameraPosition + caja * 0.5, caja) - caja * 0.5 + cameraPosition;
      vec3 eje = normalize(cae), ojo = cameraPosition - p; float d = length(ojo);
      vec3 lado = cross(eje, ojo); lado /= max(length(lado), 1e-4);
      float ancho = max(0.0022, d * 0.0007);
      vP = vec2(position.x, position.y); vA = smoothstep(1.6, 3.5, d) * (1.0 - smoothstep(10.0, 16.0, d)) * smoothstep(0.0, 0.15, p.y) * (1.0 - bajoTecho(p));
      gl_Position = projectionMatrix * viewMatrix * vec4(p + lado * position.x * ancho - eje * position.y * (0.22 + 0.2 * semilla.w), 1.0);
    }`, `uniform float uFuerza; uniform vec3 uColor; varying vec2 vP; varying float vA;
    void main(){ float a = (1.0 - vP.x * vP.x) * sin(3.14159 * clamp(vP.y, 0.0, 1.0)) * vA * uFuerza * 0.32; if (a < 0.004) discard; gl_FragColor = vec4(uColor, a); }`);
  // salpicaduras: aros pequeños a ras de suelo que nacen, se abren y se apagan; cada vez en otro sitio
  const mS = mat(`${AZAR}${GLSL_TECHO} attribute vec4 semilla; uniform float uT; varying vec2 vP; varying float vA;
    void main(){
      float t = uT * (2.2 + semilla.z) + semilla.w * 10.0, vez = mod(floor(t), 512.0), edad = fract(t);
      vec2 p = vec2(azar(semilla.xy + vez * 0.017), azar(semilla.yx + vez * 0.031)) * 36.0;
      p = mod(p - cameraPosition.xz + 18.0, 36.0) - 18.0 + cameraPosition.xz;
      vP = vec2(position.x, position.y * 2.0 - 1.0);
      vec3 q = vec3(p.x, 0.035, p.y); float d = distance(q, cameraPosition);
      vA = (1.0 - edad) * (1.0 - smoothstep(11.0, 20.0, d)) * (1.0 - bajoTecho(q));
      float r = 0.012 + 0.05 * edad; q.xz += vP * r;
      gl_Position = projectionMatrix * viewMatrix * vec4(q, 1.0);
    }`, `uniform float uFuerza; uniform vec3 uColor; varying vec2 vP; varying float vA;
    void main(){ float r = length(vP), a = smoothstep(0.5, 0.8, r) * (1.0 - smoothstep(0.8, 1.0, r)) * vA * uFuerza * 0.35; if (a < 0.004) discard; gl_FragColor = vec4(uColor, a); }`);
  const grupo = new THREE.Group(); grupo.name = 'lluvia';
  const piezas = [[op.gotas || 5000, mG, 7], [op.salpicaduras || 900, mS, 6]].map(([n, m, orden]) => {
    const o = new THREE.Mesh(instancias(n), m); o.frustumCulled = false; o.renderOrder = orden; o.raycast = () => {}; grupo.add(o); return o;   // raycast vacío: no estorba al pulsar
  });
  scene.add(grupo);
  return {
    grupo,
    pinta(t) { u.uT.value = t % 3600; },
    fuerza(f) { u.uFuerza.value = f; grupo.visible = f > 0; },
    cantidad(g, s) { piezas[0].geometry.instanceCount = Math.min(g, op.gotas || 5000); piezas[1].geometry.instanceCount = Math.min(s, op.salpicaduras || 900); },
    libera() { scene.remove(grupo); for (const o of piezas) { o.geometry.dispose(); o.material.dispose(); } },
  };
}

// matriculas.js — matrículas inventadas en los coches cercanos: cuatro cifras y tres letras, siempre con una VOCAL al final.
// Las españolas de verdad no llevan vocales, así que ninguna de estas puede ser de nadie. Se dibujan todas al cargar en una sola textura y salen en una sola orden de dibujo.
//   const P = creaMatriculas({ THREE, nivel })   P.obj → a la escena   ·   P.ini(); P.mete(modelo, x, y, alto, rumbo, cabeceo, semilla); P.fin()   ·   P.pega(vehiculo, modelo, semilla)
const N = 128, COL = 8, FIL = 16;
// por modelo: [morro: x, alto, lado, inclinación, ancho, alto de placa], [cola]. Medido con rayos sobre cada modelo a su tamaño real
export const SITIO = {
  megane2: [[2.118, 0.537, 0, 0.22, 0.54, 0.135], [-2.093, 0.58, 0, -0.03, 0.54, 0.135]], tucson: [[2.151, 0.43, 0, 0.1, 0.56, 0.145], [-2.119, 0.706, 0, -0.24, 0.56, 0.145]],
  corolla: [[2.12, 0.341, 0, -0.47, 0.54, 0.155], [-2.057, 0.888, 0, -0.09, 0.54, 0.165]], peugeot_308: [[2.151, 0.51, 0, 0, 0.55, 0.14], [-2.063, 0.855, 0, -0.38, 0.54, 0.135]],
  ibiza_1996: [[2.149, 0.486, 0, 0.16, 0.56, 0.14], [-2.075, 0.86, 0, -0.2, 0.56, 0.14]], qashqai: [[2.152, 0.533, 0, 0, 0.54, 0.145], [-2.041, 0.87, 0, -0.09, 0.54, 0.145]],
  furgon: [[2.692, 0.397, 0, 0.1, 0.54, 0.135], [-2.655, 0.583, -0.42, -0.14, 0.54, 0.135]],
};
export function creaMatriculas({ THREE, nivel = 2, max = 420 }) {
  const e = nivel > 1 ? 1 : 0.5, W = 256 * e, H = 64 * e, c = document.createElement('canvas'); c.width = W * COL; c.height = H * FIL; const g = c.getContext('2d'); g.scale(e, e);
  let s = 20261230; const r = n => (s = s * 16807 % 2147483647) % n, CO = 'BCDFGHJLMNRSTVWXZ', VO = 'AEIOU';
  for (let i = 0; i < N; i++) { const x = i % COL * 256, y = (i / COL | 0) * 64; let t = ''; for (let k = 0; k < 4; k++) t += r(10); t += ' ' + CO[r(17)] + CO[r(17)] + VO[r(5)];
    g.fillStyle = '#15171a'; g.fillRect(x, y, 256, 64); g.fillStyle = '#e9e9e4'; g.fillRect(x + 6, y + 7, 244, 50); g.fillStyle = '#123c9c'; g.fillRect(x + 6, y + 7, 22, 50); g.strokeStyle = '#1b1b1b'; g.lineWidth = 1.5; g.strokeRect(x + 7.5, y + 8.5, 241, 47);
    g.fillStyle = '#e8c21c'; for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6; g.fillRect(x + 16 + Math.cos(a) * 6, y + 21 + Math.sin(a) * 6, 1.8, 1.8); } g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = 'bold 15px Arial'; g.fillText('E', x + 17, y + 45);
    g.fillStyle = '#141414'; g.font = 'bold 45px "Arial Narrow", "Roboto Condensed", Arial'; g.fillText(t, x + 139, y + 34, 206); }
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = nivel > 1 ? 8 : 4;
  const mat = new THREE.MeshStandardMaterial({ map: tx, roughness: 0.42, metalness: 0, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
  mat.onBeforeCompile = q => { q.vertexShader = 'attribute float aPla;\n' + q.vertexShader.replace('#include <uv_vertex>', `#include <uv_vertex>\n vMapUv = vec2((uv.x + mod(aPla, ${COL}.0)) / ${COL}.0, 1.0 - (1.0 - uv.y + floor(aPla / ${COL}.0)) / ${FIL}.0);`); };
  mat.customProgramCacheKey = () => 'matriculas';
  const geo = new THREE.PlaneGeometry(1, 1).rotateY(Math.PI / 2), aP = new THREE.InstancedBufferAttribute(new Float32Array(max), 1); geo.setAttribute('aPla', aP);      // mira hacia +x
  const obj = new THREE.InstancedMesh(geo, mat, max); obj.name = 'matriculas'; obj.count = 0; obj.frustumCulled = false; obj.castShadow = false; obj.receiveShadow = true; obj.raycast = () => {}; obj.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const local = {}, C = new THREE.Matrix4(), M = new THREE.Matrix4(), E = new THREE.Euler(0, 0, 0, 'YZX'), Q = new THREE.Quaternion(), S1 = new THREE.Vector3(1, 1, 1), P = new THREE.Vector3();
  for (const k in SITIO) local[k] = SITIO[k].map(([x, y, z, p, a, h], i) => new THREE.Matrix4().compose(new THREE.Vector3(x + (i ? -0.008 : 0.008), y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, i ? Math.PI : 0, Math.atan(p), 'ZYX')), new THREE.Vector3(1, h, a)));
  const cual = q => { const v = Math.abs(Math.sin(q * 12.9898 + 4.1) * 43758.5453); return Math.floor((v - Math.floor(v)) * N) % N; }; let n = 0, base = 0;
  const A = { obj, cual, get base() { return base; }, ini() { n = 0; }, corta() { base = n; }, vuelve() { n = base; },
    mete(m, x, y, al, h, cab, q, bal = 0) { const L = local[m]; if (!L || n > max - 2) return; C.compose(P.set(x, al, -y), Q.setFromEuler(E.set(Math.atan(bal), h, Math.atan(cab))), S1); for (const l of L) { M.multiplyMatrices(C, l).toArray(obj.instanceMatrix.array, n * 16); aP.array[n++] = cual(q); } },
    fin() { obj.count = n; obj.visible = n > 0; obj.instanceMatrix.clearUpdateRanges(); obj.instanceMatrix.addUpdateRange(0, n * 16); obj.instanceMatrix.needsUpdate = true; aP.clearUpdateRanges(); aP.addUpdateRange(0, n); aP.needsUpdate = true; },
    // para un vehículo suelto (el tuyo o uno chocado): dos placas que van dentro de su grupo
    pega(v, m, q) { const L = local[m], g = v?.grupo || v; if (!L || !g || g.userData.matricula) return; g.userData.matricula = true; const o = new THREE.InstancedMesh(geo.clone(), mat, 2); o.geometry.setAttribute('aPla', new THREE.InstancedBufferAttribute(new Float32Array([cual(q), cual(q)]), 1)); L.forEach((l, i) => o.setMatrixAt(i, l)); o.name = 'matricula'; o.userData.sinAbollar = true; o.receiveShadow = true; o.raycast = () => {}; g.add(o); return o; },
    libera() { geo.dispose(); mat.dispose(); tx.dispose(); } };
  return A;
}

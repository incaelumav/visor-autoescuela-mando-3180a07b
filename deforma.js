// deforma.js — abolla un vehículo donde ha recibido el golpe. Es un DIBUJO para que se vea dónde y cuánto, no un cálculo de deformación real.
// Cada malla tocada guarda dos geometrías (la entera y la abollada) y se cambia de una a otra al pasar por el instante del golpe, así que
// rebobinar deja el vehículo como nuevo.
import * as THREE from 'three';

const azar = (x, y, z) => { const s = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719) * 43758.5453; return s - Math.floor(s); };

// grupo: el vehículo (x hacia delante, y arriba, z a su derecha). p: punto del golpe y dir: hacia dónde empuja, los dos en ese marco.
// hondo: metros que se hunde en el centro; radio: hasta dónde llega. Devuelve la lista de mallas tocadas (para pon y libera).
export function abolla(grupo, p, dir, hondo, radio) {
  grupo.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(grupo.matrixWorld).invert(), m = new THREE.Matrix4(), mi = new THREE.Matrix4(), q = new THREE.Vector3(), lista = [];
  const d = new THREE.Vector3(dir.x, 0, dir.z); if (d.lengthSq() < 1e-6) d.set(-Math.sign(p.x || 1), 0, 0); d.normalize();
  const lat = new THREE.Vector3(-d.z, 0, d.x);                       // de lado respecto al empuje (para arrugar)
  grupo.traverse(o => {
    if (!o.isMesh || o.isSkinnedMesh || o.isInstancedMesh || !o.geometry || o.userData.sinAbollar) return;
    const g0 = o.userData.geoEntera || o.geometry, a0 = g0.attributes.position; if (!a0 || a0.count < 3) return;
    m.multiplyMatrices(inv, o.matrixWorld); mi.copy(m).invert();
    if (!g0.boundingSphere) g0.computeBoundingSphere();
    const c = q.copy(g0.boundingSphere.center).applyMatrix4(m), rs = g0.boundingSphere.radius * m.getMaxScaleOnAxis();
    if (Math.hypot(c.x - p.x, c.z - p.z) > radio + rs) return;        // esta pieza queda lejos del golpe
    const n = a0.count, arr = new Float32Array(n * 3); let tocada = false;
    for (let i = 0; i < n; i++) {
      q.fromBufferAttribute(a0, i).applyMatrix4(m);
      const dist = Math.hypot(q.x - p.x, (q.y - p.y) * 0.45, q.z - p.z);
      if (dist < radio) {
        const w = (1 - dist / radio) ** 2, h = hondo * w, r = azar(Math.round(q.x * 9), Math.round(q.y * 9), Math.round(q.z * 9)) - 0.5;
        q.addScaledVector(d, h * (0.82 + 0.36 * r)).addScaledVector(lat, h * 0.3 * r); q.y += h * 0.22 * (azar(Math.round(q.z * 7), Math.round(q.x * 7), 3) - 0.35);
        if (q.y < 0.02) q.y = 0.02;
        tocada = tocada || h > 0.004;
      }
      q.applyMatrix4(mi); arr[i * 3] = q.x; arr[i * 3 + 1] = q.y; arr[i * 3 + 2] = q.z;
    }
    if (!tocada) return;
    const g1 = g0.clone(); g1.setAttribute('position', new THREE.BufferAttribute(arr, 3)); g1.computeBoundingSphere(); g1.computeBoundingBox();
    if (g1.attributes.normal && !g1.attributes.normal.isInterleavedBufferAttribute && n < 400000) g1.computeVertexNormals();
    o.userData.geoEntera = g0; lista.push({ o, g0, g1 });
  });
  return lista;
}
export function ponAbolladura(lista, si) { for (const x of lista) x.o.geometry = si ? x.g1 : x.g0; }
export function liberaAbolladura(lista) { for (const x of lista) { if (x.o.geometry === x.g1) x.o.geometry = x.g0; x.g1.dispose(); } lista.length = 0; }

// aparcados.js — coches aparcados de escenografía con los modelos de verdad, repetidos en pocas mallas (los cientos de coches de una calle no pesan como los del ejercicio).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
const TINTA = { blanco: 0xe9e9e6, plata: 0xa9aeb2, negro: 0x17181b, gris: 0x55595d, azul: 0x1d3f73, granate: 0x5b1820, rojo: 0xa01c1c }, CUALES = ['ibiza_1996', 'megane2', 'ibiza_1996', 'bmw_e90', 'megane2'];
/** lista: [x, y, giro, color, alto]. Devuelve { grupo, libera }; los coches aparecen cuando llegan los modelos. */
export function aparcados(lista, alto = 0) {
  const g = new THREE.Group(), V = globalThis.__VEH, suelta = []; g.name = 'aparcados'; let fuera = false; if (!V || !lista.length) return { grupo: g, libera() {} };
  const deQue = i => CUALES[(i * 3 + (i >> 2)) % CUALES.length], M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), S = new THREE.Vector3(1, 1, 1), col = new THREE.Color();
  for (const k of new Set(CUALES)) { const mios = lista.map((c, i) => [c, i]).filter(([, i]) => deQue(i) === k); if (!mios.length) continue;
    const v = V.creaVehiculo('turismo', 0xffffff, { modelo: k, sinConductor: true, sinNiveles: true });
    Promise.resolve(v.listo).then(() => { if (fuera) return; v.grupo.position.set(0, 0, 0); v.grupo.rotation.set(0, 0, 0); v.grupo.updateMatrixWorld(true); const G = new Map();
      v.grupo.traverse(o => { if (!o.isMesh || !o.name || Array.isArray(o.material)) return; for (let p = o; p; p = p.parent) if (!p.visible) return; const m = o.material, q = new THREE.BufferGeometry(), n = o.geometry.attributes.position.count;
        for (const a of ['position', 'normal', 'uv']) { const s = o.geometry.attributes[a]; if (!s) { q.setAttribute(a, new THREE.Float32BufferAttribute(new Float32Array(n * (a === 'uv' ? 2 : 3)), a === 'uv' ? 2 : 3)); continue; } const f = new Float32Array(n * (a === 'uv' ? 2 : 3)), z = a === 'uv' ? 2 : 3; for (let i = 0; i < n; i++) for (let j = 0; j < z; j++) f[i * z + j] = s.getComponent(i, j); q.setAttribute(a, new THREE.BufferAttribute(f, z)); }
        const c = o.geometry.attributes.color; if (c && m.vertexColors) { const f = new Float32Array(n * 3); for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) f[i * 3 + j] = c.getComponent(i, j); q.setAttribute('color', new THREE.BufferAttribute(f, 3)); }
        const ix = o.geometry.index; q.setIndex(ix ? Array.from(ix.array) : [...Array(n).keys()]); q.applyMatrix4(o.matrixWorld); const kk = m.uuid + (q.attributes.color ? 'c' : ''); if (!G.has(kk)) G.set(kk, { m, l: [], pinta: o.name === 'pintura' }); G.get(kk).l.push(q); });
      for (const { m, l, pinta } of G.values()) { const q = l.length > 1 ? mergeGeometries(l) : l[0]; if (!q) continue; const I = new THREE.InstancedMesh(q, m, mios.length); suelta.push(q, I); mios.forEach(([c], i) => { M.compose(new THREE.Vector3(c[0], c[4] ?? alto, -c[1]), Q.setFromAxisAngle(Y, c[2]), S); I.setMatrixAt(i, M); if (pinta) I.setColorAt(i, col.set(TINTA[c[3]] ?? 0xcccccc)); }); I.castShadow = !m.transparent; I.receiveShadow = true; I.raycast = () => {}; I.computeBoundingSphere(); g.add(I); } }).catch(e => console.warn('Aparcados:', e)); }
  return { grupo: g, libera() { fuera = true; suelta.forEach(x => x.dispose()); } };
}

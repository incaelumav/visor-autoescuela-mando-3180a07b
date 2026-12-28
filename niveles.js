// niveles.js — versiones ligeras de los vehículos y las figuras: cerca se ven enteros; a media distancia, con la mitad de triángulos; lejos, con
// unos 3.000. Se calculan aquí, en ratos libres, la primera vez que sale cada modelo (no hay archivos nuevos que bajar).
//
//   conNiveles(grupo)                      busca las mallas del vehículo y les prepara sus versiones. Deja grupo.userData.ponDetalle:
//   grupo.userData.ponDetalle(metros, calidad, pxm)   elige la versión: metros a la cámara, calidad 2 alta · 1 media · 0 baja y cuántos puntos de
//                                          pantalla ocupa un metro a un metro de distancia. Lo llama ambiente.js antes de pintar.
//
// Cada versión es solo otra lista de triángulos sobre los mismos vértices: conserva medidas, colores, huesos, luces y ruedas, y gasta poca memoria.
// Se cambia de una a otra cuando lo que se pierde ocupa menos de un punto de pantalla, así que en calidad alta el cambio no se ve.
import * as THREE from 'three';
import { simplifica } from './simplifica.js?v=eaf0de44ca';

const LEJOS = 3000;                    // triángulos de la versión de lejos (el vehículo entero)
const turnoLibre = () => new Promise(ok => (typeof requestIdleCallback === 'function' ? requestIdleCallback(d => ok(d), { timeout: 400 }) : setTimeout(ok, 16)));

// El cálculo va en segundo plano; si el navegador no deja, se hace aquí.
let obrero = null, nId = 0; const espera = new Map();
export function pideSimple(g, metas) {
  if (obrero === null) {
    try {
      obrero = new Worker(new URL('./simplifica.js?v=1', import.meta.url), { type: 'module' });
      obrero.onmessage = e => { const f = espera.get(e.data.id); espera.delete(e.data.id); if (f) f[0](e.data.l); };
      obrero.onerror = () => { obrero = false; for (const [ok, g, m] of espera.values()) ok(simplifica(g, m)); espera.clear(); };
    } catch (e) { obrero = false; }
  }
  if (!obrero) return turnoLibre().then(() => simplifica(g, metas));
  return new Promise(ok => { const id = ++nId; espera.set(id, [ok, g, metas]); obrero.postMessage({ id, g, metas }); });
}
export const numeros = (a, n) => { if (!a) return null; if (!a.isInterleavedBufferAttribute && !a.normalized && a.itemSize === n) return a.array.slice(0, a.count * n); const r = new Float32Array(a.count * n); for (let i = 0; i < a.count; i++) for (let k = 0; k < n; k++) r[i * n + k] = a.getComponent(i, k); return r; };
// la versión de lejos lleva sus propios vértices (uno por esquina): son pocos y así las normales son las suyas
export function suelta(g, x) {
  const q = new THREE.BufferGeometry(), n = x.indice.length;
  for (const k in g.attributes) { const a = g.attributes[k], s = a.itemSize, r = k === 'normal' ? x.normales : new (a.isInterleavedBufferAttribute ? Float32Array : a.array.constructor)(n * s); if (k !== 'normal') for (let i = 0; i < n; i++) for (let c = 0; c < s; c++) r[i * s + c] = a.isInterleavedBufferAttribute ? a.getComponent(x.indice[i], c) : a.array[x.indice[i] * s + c]; q.setAttribute(k, new THREE.BufferAttribute(r, s, k !== 'normal' && a.normalized)); }
  return q;
}

const HECHAS = new WeakMap();          // geometría entera → { g: [entera, media, lejos], error: [0, …, …] } (o la promesa, mientras se hace)
const triDe = g => (g.index ? g.index.count : g.attributes.position.count) / 3 | 0;
function areaDe(g) { g.computeBoundingBox(); const s = g.boundingBox.getSize(new THREE.Vector3()); return s.x * s.y + s.y * s.z + s.x * s.z + 1e-4; }
function versiones(g, m1, m2) {
  let h = HECHAS.get(g); if (h) return h;
  h = pideSimple({ pos: numeros(g.attributes.position, 3), nor: numeros(g.attributes.normal, 3), col: numeros(g.attributes.color, 3), uv: numeros(g.attributes.uv, 2), indice: g.index ? g.index.array.slice() : null }, [m1, m2]).then(l => {
    if (!l) throw new Error('no se ha podido simplificar');
    const r = { g: [g], error: [0] };
    l.forEach((x, i) => { let q; if (i === 1) q = suelta(g, x); else { q = new THREE.BufferGeometry(); for (const k in g.attributes) q.setAttribute(k, g.attributes[k]); q.setIndex(new THREE.BufferAttribute(x.indice, 1)); } q.boundingSphere = g.boundingSphere; q.boundingBox = g.boundingBox; q.userData.version = true; r.g.push(q); r.error.push(x.error); });
    return r;
  });
  HECHAS.set(g, h); return h;
}
let cola = Promise.resolve();          // de uno en uno, para no dar tirones
export function conNiveles(grupo) {
  if (grupo.userData.ponDetalle) return;
  let partes = [], nivel = 0, vez = 0, error = [0, 1, 1];
  // elige versión: 0 entera, 1 media, 2 lejos
  grupo.userData.ponDetalle = (metros, calidad, pxm) => {
    if (!partes.length) return;
    const d = Math.max(metros, 0.5), px = i => error[i] * pxm / d * (i <= nivel ? 0.85 : 1);      // con algo de margen para que no vaya y venga
    const q = calidad >= 2 ? (px(2) < 0.9 && d > 25 ? 2 : px(1) < 0.3 && d > 12 ? 1 : 0) : calidad === 1 ? (px(2) < 1.1 && d > 22 ? 2 : d > (nivel ? 5 : 6) ? 1 : 0) : d > (nivel === 2 ? 11 : 13) && px(2) < 1.5 ? 2 : 1;      // en baja, la ligera en cuanto se aparta; lo muy grande (autobús, camión), algo más lejos
    if (q === nivel && ++vez % 40) return; nivel = q; pon();      // cada poco se repasa: al rebobinar un choque la pieza vuelve entera
  };
  grupo.userData.aEntero = () => { nivel = 0; pon(); };      // para quien vaya a copiar y deformar una pieza: que parta de la buena, no de la de lejos
  function pon() {
    for (const p of partes) {
      if (p.v.g.includes(p.o.geometry)) p.o.geometry = p.v.g[nivel];      // si la pieza está abollada (deforma.js) se deja como está
      if (p.chica) p.o.castShadow = nivel < 2;
    }
  }
  cola = cola.then(async () => {
    const l = [], real = grupo.children.some(o => o.name.startsWith('modelo:')) || grupo.children.some(h => h.children.some(o => o.name.startsWith('modelo:')));
    const busca = o => { if (real && o.name === 'maqueta') return;      // la maqueta por código solo se ve desde dentro: entera
      if (o.isMesh && !o.isInstancedMesh && !o.isBatchedMesh && o.geometry && !o.geometry.groups.length && !o.geometry.userData.version && o.geometry.attributes.position && !/^(haz|cono|velo|rotulo|espejo|destello|correa)/.test(o.name)) l.push(o); o.children.forEach(busca); }; busca(grupo);
    let total = 0; for (const o of l) total += triDe(o.geometry); if (total < LEJOS * 1.3) return;
        grupo.updateMatrixWorld(true); const e0 = grupo.matrixWorld.getMaxScaleOnAxis() || 1, esc = o => o.matrixWorld.getMaxScaleOnAxis() / e0, area = o => areaDe(o.geometry) * esc(o) ** 2;      // hay piezas hechas a tamaño 1 y encogidas (lentes)
    const enRueda = o => { for (let p = o; p && p !== grupo; p = p.parent) if (/^rueda/.test(p.name)) return true; return false; };
    const caja = new THREE.Box3(); for (const o of l) if (!o.isSkinnedMesh) caja.expandByObject(o); const largo = caja.isEmpty() ? 0 : caja.getSize(new THREE.Vector3()).length(), cupo = largo > 5.6 ? LEJOS * 1.5 : LEJOS;      // furgones, autobuses y camiones: 4.500
    // reparto de los triángulos de lejos: lo grande, más; las ruedas, siempre los justos para que sigan redondas
    const ruedas = l.filter(enRueda), RUEDA = Math.round(Math.min(420, Math.max(90, cupo * 0.34 / (ruedas.length || 1)))), pesa = o => triDe(o.geometry) ** 0.4 * area(o) ** 0.6;
    const queda = cupo - ruedas.reduce((x, o) => x + Math.min(RUEDA, triDe(o.geometry)), 0); let suma = 0; for (const o of l) if (!enRueda(o)) suma += pesa(o);
    const nuevas = [];
    for (const o of l) {
      const t = triDe(o.geometry); if (t < 60) continue;
      const m2 = Math.min(t, enRueda(o) ? RUEDA : Math.max(24, Math.round(queda * pesa(o) / suma))), m1 = Math.max(m2, Math.round(t * 0.48));
      nuevas.push({ o, v: await versiones(o.geometry, m1, m2), chica: o.castShadow && !o.isSkinnedMesh && area(o) < 0.35, area: area(o), esc: esc(o) });
    }
    // el error de cada versión: el de sus piezas, contando más las grandes
    const peor = i => { let a = 0, e = 0; for (const p of nuevas) { a += p.area; e += p.area * (p.v.error[i] * p.esc) ** 2; } return 1.5 * Math.sqrt(e / (a || 1)) || 0.01; };
    error = [0, peor(1), peor(2)];
    for (const p of nuevas) Object.defineProperty(p.o.userData, 'geoEntera', { value: p.v.g[0], writable: true, configurable: true, enumerable: false });      // las abolladuras salen siempre de la pieza entera
    partes = nuevas; if (nivel) pon(); grupo.userData.niveles = () => ({ nivel, error, ruedas: ruedas.length, tris: [0, 1, 2].map(i => partes.reduce((s, p) => s + triDe(p.v.g[i]), 0)) });
  }).catch(e => console.warn('niveles: ', e));
}

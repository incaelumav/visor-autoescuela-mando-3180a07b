// motos.js — carga las motos de esta carpeta y las deja listas para el tráfico: una sola geometría por moto, nivel y postura. Medidas y nudos, en LEEME.txt.
//   const m = await cargaMoto(THREE, GLTFLoader, 'naked_media');
//   m.geo('cerca', { aparcada: true })                 → BufferGeometry: position, normal, color (lineal, con su sombra propia) y aTipo (x pintura, y rugosidad, z metal, w luz: 1 freno, 2 izq, 3 der, 4 faro)
//   m.geo('media', { piloto: true })                   → en marcha, con su piloto
//   m.geo('media', { piloto: true, ropa: 'verano' })   → vestido de otra manera (nombres en ROPAS; sin decir nada, la ropa de la ficha de cada moto). Con cargaMoto(…, { ambos: true }) se puede pedir también mujer: true o false
//   m.geo(nivel, { …, baul: true, cristal: true })     → con maletas o baúl;  cristal: true devuelve solo la pantalla transparente (null si no lleva)
// Son los mismos atributos que usa denia/trafico.js. Ejes: +x delante, +y arriba, +z derecha; metros; apoyada en y = 0 y x = 0 en medio de los ejes.
//   L largo, W ancho, H alto (con espejos), bat batalla, R radios de las ruedas, sale parte del parque (para el sorteo), inc grados de inclinación aparcada, dir giro del manillar aparcada (radianes)
export const MOTOS = {
  scooter_ciudad_125: { t: 'Scooter 125 de rueda grande', sale: 30, colores: [0xe9e8e3, 0x1c1f24, 0x7d858c, 0x7a1418, 0x24405f, 0x9a8f7c], ropa: 'camisa_clara', dir: 0.32 },
  scooter_compacto: { t: 'Scooter compacto', sale: 22, colores: [0x5b626a, 0xe4e4e0, 0x17191c, 0x1f3f7a, 0x8d1a1c, 0x6f7f74], ropa: 'manga_corta', mujer: true, dir: 0.32 },
  maxi_tres_ruedas: { t: 'Maxiscooter de tres ruedas', sale: 7, colores: [0x26384f, 0xdededa, 0x1a1c1f, 0x6b6f73], ropa: 'chaleco', dir: 0.2 },
  naked_media: { t: 'Naked de media cilindrada', sale: 14, colores: [0xb3161b, 0x1a1c1f, 0x1d4a9a, 0xd9d9d4, 0x5d6b3a, 0xd0601a], ropa: 'cazadora_azul', dir: 0.5 },
  trail: { t: 'Trail', sale: 9, colores: [0xd8a21c, 0xe6e5df, 0x23272c, 0xa61d1d, 0x5e6b58], ropa: 'cazadora_arena', dir: 0.5 },
  custom: { t: 'Custom', sale: 5, colores: [0x4a0f14, 0x121315, 0x1a2b45, 0xc9c3b2], ropa: 'chaleco_cuero', dir: 0.45 },
  ciclomotor_50: { t: 'Ciclomotor de 50 con pedales', sale: 8, colores: [0x2f6f8f, 0x8f1d1a, 0xe0d9c4, 0x3b5a3f, 0xc77a1e], ropa: 'verano', dir: 0.4 },
  deportiva: { t: 'Deportiva', sale: 5, colores: [0x1450a8, 0xa81216, 0x15171a, 0xe2e2de, 0x3f8f2f], ropa: 'cazadora_roja', dir: 0.4 },
};
const MEDIDAS = {
  scooter_ciudad_125: {L: 2.0, W: 0.76, H: 1.27, x0: -1.02, x1: 0.98, bat: 1.34, R: [0.283, 0.299], asiento: 0.8, inc: 0},
  scooter_compacto: {L: 1.97, W: 0.78, H: 1.27, x0: -1.03, x1: 0.93, bat: 1.31, R: [0.243, 0.252], asiento: 0.77, inc: 0},
  maxi_tres_ruedas: {L: 2.14, W: 0.82, H: 1.29, x0: -1.11, x1: 1.03, bat: 1.49, R: [0.243, 0.285], asiento: 0.79, inc: 0},
  naked_media: {L: 2.05, W: 0.82, H: 1.28, x0: -1.05, x1: 1.0, bat: 1.41, R: [0.3, 0.312], asiento: 0.8, inc: -11},
  trail: {L: 2.2, W: 0.94, H: 1.39, x0: -1.07, x1: 1.13, bat: 1.53, R: [0.338, 0.328], asiento: 0.85, inc: -11},
  custom: {L: 2.39, W: 0.85, H: 1.2, x0: -1.18, x1: 1.22, bat: 1.64, R: [0.335, 0.322], asiento: 0.69, inc: -12},
  ciclomotor_50: {L: 1.78, W: 0.68, H: 1.22, x0: -0.91, x1: 0.87, bat: 1.14, R: [0.283, 0.283], asiento: 0.78, inc: 0},
  deportiva: {L: 2.03, W: 0.76, H: 1.09, x0: -1.03, x1: 1.0, bat: 1.4, R: [0.3, 0.315], asiento: 0.83, inc: -11},
};
// Ropa del piloto: solo cambia colores, el mismo archivo sirve para todas. t tronco, m manga, a antebrazo, g manos, c cuello, v cremallera, p pantalón, r de la rodilla abajo, b calzado; casco: su color, o null para que vaya del color de la moto.
const PIEL = [0xc79a7a, 0xb98a6c, 0x9a6a4a, 0xd6ab8c], NEG = 0x16171a, VAQ = 0x2f3f58, RO = (t, x = {}) => ({ t, m: t, a: t, g: NEG, c: t, v: 0x8f959b, p: VAQ, r: x.p ?? VAQ, b: 0x1b1a1b, casco: null, ...x });
export const ROPAS = {
  cazadora_negra: RO(0x1b1d21), cazadora_roja: RO(0x8a1f1c, { m: 0x26282c, a: 0x26282c, p: 0x1d1f23, casco: 0xe9e9e6 }), cazadora_arena: RO(0x9a8a6c, { c: 0x3a352b, p: 0x33383a, casco: 0x2b2e33 }), cazadora_azul: RO(0x2b4a72, { v: 0xc9cdd1, p: 0x23262b }),
  camisa_clara: RO(0xdfe3e6, { v: 0xc6cbd0, g: 'piel', p: 0x3b4048, b: 0x4a3020, casco: 0x1a1c20 }), camisa_celeste: RO(0x9db8d2, { v: 0x8aa6c2, g: 'piel', p: 0xa08e6e, b: 0x5a3b26, casco: 0xe9e9e6 }),
  manga_corta: RO(0x2f5f6b, { v: 0x2f5f6b, a: 'piel', g: 'piel', b: 0xe4e4e0 }), manga_corta_clara: RO(0xe7e2d6, { v: 0xe7e2d6, a: 'piel', g: 'piel', p: 0x4d5a72, b: 0xb9b9b4, casco: 0xb8322a }), verano: RO(0xc9683f, { v: 0xc9683f, a: 'piel', g: 'piel', p: 0x5d6147, r: 'piel', b: 0xe8e8e4, casco: 0xf0f0ec }),
  chaleco: RO(0x232c3a, { m: 0xd5d8da, a: 0xd5d8da, c: 0x232c3a, v: 0xb9bec4, p: 0x3a3f46, g: 'piel', casco: 0x8c9298 }), chaleco_reflectante: RO(0xc8d42a, { m: 0x2a2f37, a: 0x2a2f37, c: 0x2a2f37, v: 0xe6e8e8, p: 0x1f2226, casco: 0xe9e9e6 }), chaleco_cuero: RO(0x1a1714, { m: 0x4d5563, a: 'piel', g: 'piel', v: 0x9a9a96, casco: 0x111214 }),
};
const PRENDA = { cazadora: 't', manga: 'm', antebrazo: 'a', guante: 'g', cuello: 'c', vivo: 'v', pantalon: 'p', pernera: 'r', bota: 'b', casco: 'casco' }, PELO = [0x2a1a10, 0x4a2f1b, 0x14110f, 0x8a6236];
const LUZ = { luz_freno: 1, inter_izq: 2, inter_der: 3, luz_del: 4 };
export async function cargaMoto(THREE, GLTFLoader, nombre, { v = 2, ambos = false } = {}) {
  const L = new GLTFLoader(), u = f => new URL(f + '.glb?v=' + v, import.meta.url).href, ficha = { ...MOTOS[nombre], ...(MEDIDAS[nombre] || {}) }, el = ficha.mujer ? '_piloto_m' : '_piloto', otro = ficha.mujer ? '_piloto' : '_piloto_m', [M, P, P2] = await Promise.all([L.loadAsync(u(nombre)), L.loadAsync(u(nombre + el)), ambos ? L.loadAsync(u(nombre + otro)) : null]), X = new THREE.Vector3(), N = new THREE.Vector3();
  function geo(nivel, { aparcada = false, piloto = false, baul = false, cristal = false, ropa = ficha.ropa, mujer = !!ficha.mujer, tono = nombre.length, inclina = aparcada && ficha.inc ? ficha.inc * Math.PI / 180 : 0, dir = aparcada ? ficha.dir : 0 } = {}) {
    const raiz = M.scene.getObjectByName(nivel).clone(true), R = ROPAS[ropa] || ROPAS.cazadora_negra, C = new THREE.Color(), pi = piloto && (mujer !== !!ficha.mujer && P2 ? P2 : P).scene.getObjectByName(nivel).clone(true), g = new THREE.Group(); g.add(raiz); if (pi) g.add(pi);
    for (const k of ['direccion', 'mangueta_i', 'mangueta_d']) raiz.getObjectByName(nivel + '_' + k)?.rotateY(dir);      // el eje de la dirección es la y de su nudo
    const fuera = new Set([aparcada ? '' : 'pata', aparcada ? '' : 'caballete', baul ? '' : 'baul'].filter(Boolean).map(k => nivel + '_' + k)); g.rotation.x = inclina; g.updateMatrixWorld(true);
    const p = [], n = [], c = [], t = [], I = []; const pasa = o => { if (fuera.has(o.name)) return; if (o.isMesh && (o.material.name === 'cristal') === cristal) { const a = o.geometry.attributes, k = p.length / 3, m = o.material, q = R[PRENDA[m.name]], pin = m.name === 'pintura' || (m.name === 'casco' && q == null), K = q === 'piel' || m.name === 'piel' ? C.set(PIEL[tono % 4]) : m.name === 'pelo' ? C.set(PELO[tono % 4]) : q != null ? C.set(q) : m.color, nm = new THREE.Matrix3().getNormalMatrix(o.matrixWorld);
      for (let i = 0; i < a.position.count; i++) { X.fromBufferAttribute(a.position, i).applyMatrix4(o.matrixWorld); N.fromBufferAttribute(a.normal, i).applyMatrix3(nm).normalize(); const s = a.color ? a.color.getX(i) : 1; p.push(X.x, X.y, X.z); n.push(N.x, N.y, N.z); c.push(...(pin ? [s, s, s] : [K.r * s, K.g * s, K.b * s])); t.push(pin ? 255 : 0, Math.round(m.roughness * 255), Math.round(m.metalness * 255), LUZ[m.name] || 0); }
      for (let i = 0; i < o.geometry.index.count; i++) I.push(o.geometry.index.getX(i) + k); } o.children.forEach(pasa); }; pasa(g); if (!I.length) return null;
    const h = new THREE.BufferGeometry(); h.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); h.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); h.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); h.setAttribute('aTipo', new THREE.BufferAttribute(new Uint8Array(t), 4, true)); h.setIndex(new THREE.BufferAttribute(new Uint16Array(I), 1)); return h;
  }
  return { nombre, ficha, geo, escena: M.scene, piloto: P.scene };
}

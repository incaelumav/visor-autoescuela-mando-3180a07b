// Retrovisores: la imagen que ve el conductor en cada espejo.
// Se pinta una sola vez por espejo y se enseña en dos sitios:
//  · en el cristal del propio coche (visto desde dentro), con la deformación de verdad: los de fuera son convexos;
//  · si se pide («Espejos en pantalla»), en un recuadro de la pantalla, plana y sin deformar, para explicar la situación.
//
// Cómo se calcula:
//  · Cada punto del cristal tiene su normal: la de un espejo esférico de radio R (plano, en el de dentro). El rayo sale del ojo, rebota ahí (reflexión de toda la vida)
//    y su color se busca en la imagen que ha pintado una cámara puesta en el ojo reflejado, detrás del cristal: s' = 1 / (1/s + 2/R).
//  · R sale de la geometría: es el radio con el que, desde ese asiento, el borde del cristal enseña justo lo que la zona azul dice que se ve. Nunca por debajo del
//    mínimo de fabricación (Reglamento CEPE 46): 1,2 m los principales y 0,3 m los de gran angular y proximidad.
//  · La franja exterior de muchos retrovisores (asférica) se curva cada vez más desde una línea fina: lo que sale en ella parece aún más pequeño y más lejos.
//  · Los de fuera abarcan lo que la zona azul dice y además el costado propio, que en un coche de verdad siempre asoma por el borde de dentro.
//  · El gran angular comparte la imagen del principal de su lado (una sola pasada); el de acera del camión se pinta aparte, pequeño y uno de cada cuatro fotogramas.
//  · Pestaña de noche del de dentro: el espejo es una cuña. De día se mira en la plata de atrás; de noche la plata enseña el techo, a oscuras, y
//    lo de atrás solo lo devuelve la cara de delante del vidrio (algo más de un 4 %).
import * as THREE from 'three';
import { RADIO_MIN } from './espejos_fisicos.js?v=70ad083e74';
const RAD = Math.PI / 180, V3 = (x, y, z) => new THREE.Vector3(x, y, z);

// Regulado hacia arriba o hacia abajo, un espejo deja de ver a partir de cierta distancia: muy bajo, solo el suelo de cerca; muy alto, solo el cielo. e.vert: grados que abarca por encima y por debajo del horizonte.
export function limitaEspejo(e) {
  const v = (e.reg && e.reg[1]) || 0; if (!e.vert) { const m = Math.atan(Math.tan(e.semi * 1.12 * RAD) / (e.n === 'int' ? 3.4 : 1.6)) / RAD, b = e.n === 'int' ? 0.1 : 0.28; e.vert = [m * (1 - b), m * (1 + b)]; }
  const sube = e.vert[0] + v, baja = v - e.vert[1]; e.max = sube < -0.05 ? e.alto / Math.tan(-sube * RAD) : baja > 0.05 ? Math.max(0.15, 1.45 - e.alto) / Math.tan(baja * RAD) : Infinity;
}
const plano = new THREE.PlaneGeometry(1, 1); { const uv = plano.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i)); }      // volteado
const sacados = new Map();      // modelo + espejo → cuánto hay que girar para verse el costado

const seVe = o => { for (let x = o; x; x = x.parent) if (!x.visible) return false; return true; };
// Cuánto hay que girar hacia dentro para empezar a ver el costado propio (grados): por ahí se alarga la imagen
function costado(grupo, c, id) {
  const k = id + ':costado'; if (sacados.has(k)) return sacados.get(k);
  const inv = grupo.matrixWorld.clone().invert(), M = new THREE.Matrix4(), p = V3(), s = Math.sign(c.z) || 1; let min = 9;
  grupo.traverse(m => {
    if (!m.isMesh || !m.geometry.attributes.position || /^(haz|cono|espejo|reflejo|halo)/.test(m.name) || !seVe(m)) return; M.multiplyMatrices(inv, m.matrixWorld); const P = m.geometry.attributes.position, d = Math.max(1, Math.floor(P.count / 15000));
    for (let i = 0; i < P.count; i += d) { p.fromBufferAttribute(P, i).applyMatrix4(M); if (p.x > c.x - 0.6 || p.y < c.y - 0.4 || p.y > c.y + 0.1 || p.z * s < 0.3) continue; const g = Math.atan2(Math.abs(c.z) - p.z * s, c.x - p.x) / RAD; if (g < min) min = g; }
  });
  min = Math.min(6, Math.max(0, min)); sacados.set(k, min); return min;
}


// ---------- Óptica ----------
const EXTRA = 0.5, FRANJA = 0.045, PLANO_MAX = 2.2;      // radio en el borde de la franja asférica (el mínimo es 0,15 m), su ancho (el mínimo normal, 0,03 m) y el radio más plano que se deja en uno de fuera
const _n = V3(), _d = V3(), _p = V3();
// Un espejo en ejes del vehículo: C centro, e1 (derecha), e2 (arriba), D0 hacia dónde rebota la mirada en el centro, R (Infinity: plano), kA, uA, lado: franja
export function reflejaEn(E, ojo, u, v, sale) {      // punto del cristal (u, v) → dirección en la que se ve; en _p, el punto
  const cur = 1 / E.R; let a = u * cur; const b = v * cur; if (E.kA) { const t = Math.max(0, u * E.lado - E.uA); a += E.lado * E.kA * t * t; }
  _p.copy(E.C).addScaledVector(E.e1, u).addScaledVector(E.e2, v); _n.copy(E.N0).addScaledVector(E.t1, a).addScaledVector(E.t2, b).normalize();
  sale.copy(_p).sub(ojo).normalize(); return sale.addScaledVector(_n, -2 * sale.dot(_n));
}
function orienta(E, ojo) {      // normal del centro: a medio camino entre el ojo y lo que se quiere ver
  E.N0.copy(ojo).sub(E.C).normalize().add(E.D0).normalize(); if (E.N0.dot(E.eje) < 0) E.N0.negate(); E.t1.copy(E.e1).addScaledVector(E.N0, -E.e1.dot(E.N0)).normalize(); E.t2.crossVectors(E.N0, E.t1).normalize(); if (E.t2.y < 0) E.t2.negate();
}
const rumbo = d => Math.atan2(-d.z, d.x) / RAD, sube_ = d => Math.atan2(d.y, Math.hypot(d.x, d.z)) / RAD;
const cerca = (a, r) => { while (a - r > 180) a -= 360; while (a - r < -180) a += 360; return a; };
const haciaDe = (a, p, d) => d.set(Math.cos(a * RAD) * Math.cos(p * RAD), Math.sin(p * RAD), -Math.sin(a * RAD) * Math.cos(p * RAD));
// Radio y orientación con los que el borde de fuera del cristal enseña a0 y el de dentro a1
function resuelve(E, ojo, w0, w1, a0, a1, rMin) {      // w0, w1: u de los bordes de fuera y de dentro
  const d = V3(), prueba = cur => {      // con esa curvatura, el centro que clava el borde de fuera; devuelve por dónde sale el de dentro
    E.R = cur > 1e-4 ? 1 / cur : 1e4; if (E.asf) E.kA = Math.max(0, 1 / EXTRA - cur) / (2 * FRANJA); let c = (a0 + a1) / 2;
    for (let i = 0; i < 14; i++) { haciaDe(c, 0, E.D0); orienta(E, ojo); const x = cerca(rumbo(reflejaEn(E, ojo, w0, 0, d)), a0); c += a0 - x; }
    haciaDe(c, 0, E.D0); orienta(E, ojo); E.centro = c; return cerca(rumbo(reflejaEn(E, ojo, w1, 0, d)), a1);
  }, s = Math.sign(a1 - a0); let lo = 1 / PLANO_MAX, hi = 1 / rMin; if ((prueba(hi) - a1) * s < 0) return; if ((prueba(lo) - a1) * s > 0) return;
  for (let i = 0; i < 26; i++) { const m = (lo + hi) / 2; if ((prueba(m) - a1) * s > 0) hi = m; else lo = m; }
}

// El cristal: rebota la mirada punto por punto y busca el color en la imagen
const VERT = `attribute float borde; varying vec3 vP; varying float vB; uniform float uBorde; void main() { vec4 p = modelMatrix * vec4(position, 1.0); vP = p.xyz; vB = mix(1.0, borde, uBorde); gl_Position = projectionMatrix * viewMatrix * p; }`;
const FRAG = `uniform sampler2D map; uniform mat4 uVP; uniform vec3 uC, uE1, uE2, uN0, uT1, uT2, uOjo, uTinte; uniform float uCur, uK, uU, uLado, uLinea, uNoche, uGira, uFrente; varying vec3 vP; varying float vB;
  vec3 busca(vec3 N, vec3 I, float fuera) { vec3 D = reflect(I, N); vec4 q = uVP * vec4(vP + D * 20.0, 1.0); vec2 t = q.xy / max(q.w, 1e-3) * 0.5 + 0.5; vec2 k = clamp(t, 0.002, 0.998); float f = q.w <= 0.0 ? 1.0 : smoothstep(0.0, 0.06, max(abs(t.x - k.x), abs(t.y - k.y))); return texture2D(map, k).rgb * mix(1.0, fuera, f); }
  void main() {
    vec3 d = vP - uC; float u = dot(d, uE1), v = dot(d, uE2), t = max(0.0, u * uLado - uU); vec3 I = normalize(vP - uOjo);
    vec3 N = normalize(uN0 + uT1 * (u * uCur + uLado * uK * t * t) + uT2 * (v * uCur));
    vec3 c = busca(uNoche > 0.0 ? normalize(N + uT2 * uGira * uNoche) : N, I, uNoche > 0.0 ? 0.12 : 0.55) * mix(1.0, 0.30, uNoche);
    if (uNoche > 0.0) c = mix(c, c * 0.25 + busca(N, I, 0.3) * uFrente, uNoche);      // de noche: la plata mira al techo y lo de atrás lo devuelve solo la cara de delante
    c *= uTinte;
    if (uLinea > 0.0) { float a = u * uLado - uU, g = max(fwidth(a), 1e-6); c *= 1.0 - 0.55 * (1.0 - smoothstep(0.0004, 0.0004 + g, abs(a))); }      // la rayita que separa la franja curva
    c *= mix(0.32, 1.0, smoothstep(0.0, 0.7, vB)); c += vec3(0.02, 0.024, 0.026) * (1.0 - smoothstep(0.25, 0.9, vB));      // el canto rebajado
    gl_FragColor = vec4(c, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;
const hazCristal = rt => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide, fog: false, uniforms: { map: { value: rt.texture }, uVP: { value: new THREE.Matrix4() }, uC: { value: V3() }, uE1: { value: V3() }, uE2: { value: V3() }, uN0: { value: V3() }, uT1: { value: V3() }, uT2: { value: V3() }, uOjo: { value: V3() }, uTinte: { value: V3(0.84, 0.87, 0.885) }, uCur: { value: 0 }, uK: { value: 0 }, uU: { value: 9 }, uLado: { value: 1 }, uLinea: { value: 0 }, uNoche: { value: 0 }, uGira: { value: 0.082 }, uFrente: { value: 0.047 }, uBorde: { value: 1 } } });

export function creaRetrovisores({ renderer, scene, alTocar, contenedor, nombres }) {
  const cam = new THREE.PerspectiveCamera(14, 2, 0.45, 1500); cam.userData.espejo = true; const hud = new THREE.Scene(), camHud = new THREE.OrthographicCamera(0, 1, 1, 0, -1, 1);
  const hazRT = (w, h) => new THREE.WebGLRenderTarget(w, h, { samples: 4, type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  const S = [0, 1, 2].map(() => {
    const rt = hazRT(768, 384);
    const malla = new THREE.Mesh(plano.clone(), new THREE.MeshBasicMaterial({ map: rt.texture, depthTest: false })); malla.visible = false; hud.add(malla);
    const mat = hazCristal(rt), marco = document.createElement('div'); marco.className = 'marco'; marco.innerHTML = '<span></span>'; contenedor.appendChild(marco);
    const s = { rt, malla, hud: malla.material, mat, marco, n: '', caja: null, vp: new THREE.Matrix4(), luz: 1 }; marco.onclick = () => { if (s.n) alTocar(s.n); }; return s;
  });
  const acera = { rt: null, mat: null, vez: 0 };
  // Lo que hay donde falta un espejo: la carcasa vacía, con sus trozos y sus cables; y en el de dentro, las cajas de la carga, que no dejan ver nada
  const dibujos = {}; function dibujo(n) {
    const k = n === 'int' ? 'carga' : 'roto'; if (dibujos[k]) return dibujos[k]; const c = document.createElement('canvas'), W = c.width = 384, H = c.height = k === 'carga' ? 112 : 240, x = c.getContext('2d'); let s = 7; const az = () => (s = (s * 16807) % 2147483647) / 2147483647;
    if (k === 'carga') {
      x.fillStyle = '#2a221a'; x.fillRect(0, 0, W, H); for (const [a, b, w, h, q] of [[-6, 8, 138, 110, '#8a6a45'], [136, -8, 120, 74, '#9a784f'], [136, 69, 120, 50, '#7c5e3c'], [260, 14, 130, 104, '#8f6d46']]) { x.fillStyle = q; x.fillRect(a, b, w - 3, h - 3); x.fillStyle = 'rgba(0,0,0,.28)'; x.fillRect(a, b + h - 12, w - 3, 9); x.fillStyle = 'rgba(214,190,150,.55)'; x.fillRect(a + w * 0.42, b, 15, h - 3); }
    } else {
      x.fillStyle = '#0c0d0f'; x.fillRect(0, 0, W, H); x.strokeStyle = '#25282c'; x.lineWidth = 9; x.strokeRect(10, 10, W - 20, H - 20); x.fillStyle = '#1c1f23'; x.beginPath(); x.arc(W * 0.52, H * 0.5, 44, 0, 7); x.fill(); x.fillStyle = '#08090a'; x.beginPath(); x.arc(W * 0.52, H * 0.5, 21, 0, 7); x.fill();
      x.lineWidth = 4; for (const [q, a] of [['#a33327', 0.2], ['#2d4a7c', 0.32], ['#5a5d62', 0.42]]) { x.strokeStyle = q; x.beginPath(); x.moveTo(W * 0.52, H * 0.5); x.bezierCurveTo(W * a, H * 0.45, W * (a + 0.2), H * 0.8, W * (a + 0.05), H); x.stroke(); }
      for (const [a, b, d, e] of [[0, 0, 1, 1], [W, H, -1, -1], [W, 0, -1, 1]]) for (let i = 0; i < 4; i++) { x.fillStyle = `rgba(${150 + az() * 60},${165 + az() * 60},${180 + az() * 50},.8)`; x.beginPath(); const p = 12 + i * 26 + az() * 20; x.moveTo(a + d * (p + 8), b + e * 12); x.lineTo(a + d * (p + 34), b + e * 12); x.lineTo(a + d * (p + az() * 30), b + e * (30 + az() * 34)); x.fill(); }      // los picos de cristal que han quedado en el marco
    }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return dibujos[k] = { t, m: new THREE.MeshStandardMaterial({ map: t, roughness: 0.9, metalness: 0, side: THREE.DoubleSide }), hud: new THREE.MeshBasicMaterial({ map: t, depthTest: false }) };
  }
  const rotos = [], ponRotos = o => { for (const r of rotos) { for (const x of r.den) x.visible = r.o === o; for (const x of r.fue) x.visible = r.o !== o; } };
  // Se cuelga del vehículo una sola vez y ahí se queda, para verlo también desde fuera
  function rompe(o, tipo, V, n) {
    const antes = puestos; puestos = null; const g = o.v.grupo, dentro = o.dentro, q = prepara(o, tipo, V).find(x => x.n === n), mv = q && q.dato.mueve; if (!q) { quita(); puestos = antes; return; }
    const M = new THREE.Mesh(q.reflejo.geometry, dibujo(n).m); M.name = 'espejo que falta:' + n; M.raycast = () => {}; g.updateMatrixWorld(true); q.reflejo.updateMatrixWorld(true); M.matrix.copy(g.matrixWorld).invert().multiply(q.reflejo.matrixWorld); M.matrix.decompose(M.position, M.quaternion, M.scale); M.position.x -= 0.004; if (n !== 'int' && q.reflejo.geometry === plano) M.scale.multiplyScalar(1.04);
    if (q.extra) { const e = q.extra; e.removeFromParent(); e.children.length = 0; g.add(e); q.extra = null; }
    if (n === 'int') M.position.x -= 0.002; else { const mt = new THREE.MeshStandardMaterial({ color: 0x15171a, roughness: 0.8 }); for (const [dy, dz, l] of [[-0.10, 0.02, 0.10], [-0.11, -0.03, 0.14]]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, l, 6), mt); c.position.set(q.c.x - 0.01, q.c.y + dy - l / 2 + 0.075, q.c.z + dz); c.rotation.x = dz * 6; c.userData.cable = true; g.add(c); } }      // los cables que cuelgan
    g.add(M); quita(); puestos = antes;
    { const den = g.children.filter(x => x === M || (x.geometry && x.geometry.type === 'CylinderGeometry' && x.userData.cable)); if (mv && mv.length() > 0.03) { const fue = den.map(x => { const y = x.clone(); y.position.sub(mv); y.visible = true; g.add(y); return y; }); rotos.push({ o, den, fue }); ponRotos(null); } } if (o.v.ponInterior && dentro != null) o.v.ponInterior(!!dentro); else if (o.v.ponInterior) o.v.ponInterior(false);
    if (n === 'int') {      // la carga hasta el techo, detrás de los asientos
      const m = [0x9a784f, 0x8a6a45, 0xa9875c].map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.95 })), T = V.alto > 1.4 ? [-1.9, -0.2, 0.75, 1.7] : [-1.75, -0.78, 0.55, 1.36]; let i = 0;
      for (let x = T[0]; x < T[1] - 0.2; x += 0.49) for (const z of [-0.4, 0.06, 0.45]) for (let y = T[2]; y < T[3] - 0.1; y += 0.405) { const al = Math.min(0.4, T[3] - y), k = new THREE.Mesh(new THREE.BoxGeometry(0.47, al, 0.41 + 0.03 * (i % 2)), m[i++ % 3]); k.position.set(x + 0.24, y + al / 2, z); k.name = 'carga'; g.add(k); }
    }
  }
  let puestos = null;      // { o, k, l: [{ n, e, reflejo, asp, c, a0, a1, E: óptica }], mas: [los que comparten imagen o van aparte] }
  function quita() { if (!puestos) return; for (const q of [...puestos.l, ...puestos.mas]) { if (q.reflejo) q.reflejo.removeFromParent(); if (q.extra) { q.extra.removeFromParent(); q.extra.geometry.dispose(); q.extra.material.dispose(); } } puestos = null; }
  // La óptica de un cristal ya puesto: ejes, tamaño y punto medio, en ejes del vehículo
  function optica(g, malla, dato) {
    malla.updateMatrixWorld(true); const M = g.matrixWorld.clone().invert().multiply(malla.matrixWorld), x = V3(), y = V3(), z = V3(), C = V3().setFromMatrixPosition(M); M.extractBasis(x, y, z); if (!malla.geometry.boundingBox) malla.geometry.computeBoundingBox();
    const b = malla.geometry.boundingBox, sx = x.length(), sy = y.length(), w = [b.min.x * sx, b.max.x * sx], h = [b.min.y * sy, b.max.y * sy]; x.normalize(); y.normalize(); z.normalize(); if (z.x > 0) { z.negate(); x.negate(); }
    const lado = dato.lado || 1; return { C, e1: x, e2: y, eje: z, w, h, lado, clase: dato.clase, asf: !!dato.asf, uA: (lado > 0 ? w[1] : -w[0]) - FRANJA, kA: 0, R: Infinity, N0: V3(), t1: V3(), t2: V3(), D0: V3() };
  }
  function prepara(o, tipo, V) {
    const v = o.v, k = tipo + '|' + v.clave + '|' + !!o.cargado + '|' + (v.espejos ? Object.values(v.espejos).map(m => m.id).join() : ''); if (puestos && puestos.o === o && puestos.k === k) return puestos.l;
    quita(); const g = v.grupo; g.updateMatrixWorld(true); const l = [], mas = [], ojo = v.ojo ? v.ojo.clone() : V3(V.ojo[0], V.alto, -V.ojo[1]), clave = v.clave || '';
    if (v.ponInterior) v.ponInterior(false); const lados = {};
    for (const e of V.espejos) if (e.n !== 'int') lados[e.n] = costado(g, V3(e.pos[0], e.alto, -e.pos[1]), tipo + ':' + clave + ':' + !!o.cargado + ':' + e.n);
    if (v.ponInterior) v.ponInterior(true); g.updateMatrixWorld(true);
    const cuelga = (n, base) => { const m = new THREE.Mesh(base.geometry, null); m.position.z = 0.0025 / (base.scale.z || 1); m.name = 'reflejo:' + n; m.raycast = () => {}; base.add(m); return m; };
    for (const e of V.espejos) {
      const q = { n: e.n, e, reflejo: null }, lado = e.n === 'izq' ? -1 : e.n === 'der' ? 1 : 0; let base = v.espejos && v.espejos[e.n];
      if (!base || !seVe(base)) {      // el vehículo no trae ese espejo: se le cuelga uno sencillo
        const an = lado ? 0.17 : 0.22, al = lado ? (V.alto > 1.4 ? 0.3 : 0.11) : 0.062; base = new THREE.Mesh(new THREE.BoxGeometry(an + 0.03, al + 0.03, 0.05), new THREE.MeshStandardMaterial({ color: 0x15171a, roughness: 0.7 })); base.position.set(e.pos[0], e.alto, -e.pos[1]); base.rotation.y = -Math.PI / 2 - lado * 0.25; base.name = 'espejo:' + e.n; g.add(base); q.extra = base;
        q.reflejo = new THREE.Mesh(new THREE.PlaneGeometry(an, al), null); q.reflejo.geometry.attributes.uv = plano.attributes.uv; q.reflejo.position.z = 0.028; q.reflejo.name = 'reflejo:' + e.n; q.reflejo.raycast = () => {}; base.add(q.reflejo);
      } else q.reflejo = cuelga(e.n, base);
      const dato = base.userData.espejo || { lado, clase: lado ? 'principal' : 'interior' }, E = q.E = optica(g, q.reflejo, dato), dir0 = e.dir0 ?? e.dir; q.dato = dato; q.c = E.C.clone(); E.bisel = q.reflejo.geometry.attributes.borde ? 1 : 0;      // el encuadre, con el espejo como viene de serie; lo que se haya regulado se suma al pintar
      if (!lado) { q.a0 = dir0 - e.semi; q.a1 = dir0 + e.semi; E.centro = 180; haciaDe(180, 0, E.D0); orienta(E, ojo); }
      else {      // de fuera adentro: desde el borde de su zona hasta el costado propio, que ocupa más o menos una octava parte
        const s = -lado, d = s * dir0, ini = d - e.semi, t0 = Math.max(d + e.semi, 180 + (v.remolque ? Math.min(0.8, lados[e.n]) : lados[e.n])), fin = t0 + (t0 - ini) * 0.14; q.a0 = s * ini; q.a1 = s * fin;
        const [fu, de] = lado > 0 ? [E.w[1], E.w[0]] : [E.w[0], E.w[1]]; resuelve(E, ojo, fu * 0.985, de * 0.985, q.a0, q.a1, RADIO_MIN.principal);
      }
      // lo que abarca de alto, con el horizonte algo por encima del centro
      const d = V3(), hh = sube_(reflejaEn(E, ojo, 0, E.h[1], d)), hb = sube_(reflejaEn(E, ojo, 0, E.h[0], d)), m = Math.max(2, (hh - hb) / 2), b = lado ? 0.28 : 0.5; E.pitch = -b * m - (hh + hb) / 2; e.vert = [m * (1 - b), m * (1 + b)]; q.medio = -b * m; q.mV = m;
      q.asp = Math.min(3.8, Math.max(0.5, Math.tan(Math.abs(q.a1 - q.a0) / 2 * RAD) / Math.tan(m * RAD))); limitaEspejo(e); l.push(q);
    }
    if (v.espejos) for (const n of ['granIzq', 'granDer', 'acera']) {
      const base = v.espejos[n]; if (!base || !seVe(base)) continue; const q = { n, reflejo: cuelga(n, base), dato: base.userData.espejo }, E = q.E = optica(g, q.reflejo, q.dato), p = l.find(x => x.n === (n === 'granIzq' ? 'izq' : 'der')); E.bisel = 1; q.de = p; E.asf = false;
      if (n === 'acera') { E.R = 0.35; E.C && E.D0.set(0.12, -0.93, 0.36).normalize(); q.sola = true; }      // enseña el costado derecho de la cabina, junto a la acera
      else { E.R = 0.5; const s = -E.lado, d = V3(); let c = p.a1 - s * 26; for (let i = 0; i < 10; i++) { haciaDe(c, -15, E.D0); orienta(E, ojo); const x = cerca(rumbo(reflejaEn(E, ojo, (E.lado > 0 ? E.w[0] : E.w[1]) * 0.98, 0, d)), p.a1); c += p.a1 + s * 1.5 - x; } E.centro = c; E.pitch = -15; }      // el borde de dentro, en el costado; lo demás, hacia fuera y hacia el suelo
      mas.push(q);
    }
    puestos = { o, k, l, mas, ojo }; return l;
  }
  const inv = new THREE.Matrix4(), M = new THREE.Matrix4(), D = V3(), W3 = V3(), fr = new THREE.Frustum(), esf = new THREE.Sphere();
  // Pone los datos de un cristal en su material (todo en ejes del mundo)
  function ponDatos(mat, E, g, ojoM, VP, noche, luz) {
    const u = mat.uniforms, m3 = g.matrixWorld; u.uC.value.copy(E.C).applyMatrix4(m3); for (const [a, b] of [['uE1', E.e1], ['uE2', E.e2], ['uN0', E.N0], ['uT1', E.t1], ['uT2', E.t2]]) u[a].value.copy(b).transformDirection(m3); u.uOjo.value.copy(ojoM); u.uVP.value.copy(VP);
    u.uCur.value = isFinite(E.R) ? 1 / E.R : 0; u.uK.value = E.kA; u.uU.value = E.kA ? E.uA : 9; u.uLado.value = E.lado; u.uLinea.value = E.kA ? 1 : 0; u.uNoche.value = noche; u.uBorde.value = E.bisel; u.uTinte.value.set(0.84, 0.87, 0.885).multiplyScalar(luz);
  }
  // Pinta lo que se ve en cada espejo. h: rumbo del vehículo; sube(rumbo): pendiente del suelo hacia ese lado; grande: el que se mira; falta: los que no están
  // op: { camara, recuadros: si van en pantalla, pestana: 0 día … 1 noche, luz: de 0 a 1, para los que se oscurecen solos }
  function pinta(o, tipo, V, h, sube, grande, falta, op = {}) {
    if (rotos.length) ponRotos(o); const l = prepara(o, tipo, V), g = o.v.grupo, { mas, ojo } = puestos, todos = [...l, ...mas]; g.updateMatrixWorld(); if (o.v.pestana) o.v.pestana(op.pestana || 0);
    const cr = op.camara, eye = V3(); if (cr) { cr.updateMatrixWorld(); fr.setFromProjectionMatrix(M.multiplyMatrices(cr.projectionMatrix, cr.matrixWorldInverse)); inv.copy(g.matrixWorld).invert(); eye.copy(cr.position).applyMatrix4(inv); if (eye.distanceTo(ojo) > 0.6) eye.copy(ojo); } else eye.copy(ojo);
    const ojoM = g.localToWorld(eye.clone()), enCuadro = q => { if (!cr) return true; q.reflejo.updateWorldMatrix(true, false); if (!q.reflejo.geometry.boundingSphere) q.reflejo.geometry.computeBoundingSphere(); return fr.intersectsSphere(esf.copy(q.reflejo.geometry.boundingSphere).applyMatrix4(q.reflejo.matrixWorld)); };
    for (const q of todos) { q.ve = enCuadro(q); q.reflejo.visible = false; if (q.extra) q.extra.visible = false; }
    let dentro = true; const cabina = si => { if (si !== dentro && o.v.ponInterior) { o.v.ponInterior(si); g.updateMatrixWorld(); } dentro = si; };
    l.forEach((q, i) => {
      const s = S[i], e = q.e, E = q.E, reg = e.reg || [0, 0], int = q.n === 'int'; s.n = q.n; s.asp = q.asp;
      if (s.falta = !!falta && falta.includes(q.n)) { q.reflejo.material = dibujo(q.n).m; return; }      // no hay espejo: nada que reflejar
      const noche = int ? op.pestana || 0 : 0, solo = q.dato.auto ? op.luz ?? 1 : 1; s.luz = (1 - noche * 0.9) * solo;
      // el cristal, girado lo que se haya regulado
      const mira = (q.a0 + q.a1) / 2 - reg[0], cu = sube(mira) / RAD; haciaDe(E.centro - reg[0], E.pitch + reg[1] + cu, E.D0); orienta(E, ojo);
      const gran = mas.find(x => x.de === q && !x.sola && (x.ve || op.recuadros)); q.reflejo.material = s.mat;
      if (!q.ve && !op.recuadros && !(gran && gran.ve) && q.pintado) return;      // no sale en la imagen: no hace falta pintarlo
      // la cámara, en el ojo reflejado
      const d = Math.max(0.2, E.C.distanceTo(eye)), sv = isFinite(E.R) ? 1 / (1 / d + 2 / E.R) : d, near = sv + (int ? 0.16 : Math.max(0.42, (q.dato.mueve ? Math.abs(q.dato.mueve.x) : 0) + 0.25)); reflejaEn(E, eye, 0, 0, D);
      W3.copy(E.C).addScaledVector(D, -sv); cam.position.copy(g.localToWorld(W3)); const dir = h + mira * RAD, pd = (q.medio + reg[1] + cu) * RAD; cam.up.set(0, 1, 0); cam.lookAt(cam.position.x + Math.cos(dir) * Math.cos(pd), cam.position.y + Math.sin(pd), cam.position.z - Math.sin(dir) * Math.cos(pd)); cam.updateMatrixWorld();
      // encuadre: el del recuadro de la pantalla y todo lo que asoma en el cristal
      const tx = Math.tan(Math.abs(q.a1 - q.a0) / 2 * RAD), ty = tx / q.asp, P = [-tx, tx, -ty, ty], F = op.recuadros ? P.slice() : [9, -9, 9, -9];
      const mete = (E, m) => { for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2, c = Math.cos(a), z = Math.sin(a), k = 1 / Math.max(Math.abs(c), Math.abs(z)), u = E.w[c > 0 ? 1 : 0] * Math.abs(c) * k, w = E.h[z > 0 ? 1 : 0] * Math.abs(z) * k; reflejaEn(E, eye, u, w, D); W3.copy(_p).addScaledVector(D, 20); g.localToWorld(W3).applyMatrix4(cam.matrixWorldInverse); if (W3.z > -2) continue; const x = -W3.x / W3.z, y = -W3.y / W3.z; F[0] = Math.min(F[0], x - m); F[1] = Math.max(F[1], x + m); F[2] = Math.min(F[2], y - m); F[3] = Math.max(F[3], y + m); } };
      if (q.ve || !op.recuadros) mete(E, 0.012); if (gran) { haciaDe(gran.E.centro, gran.E.pitch + cu, gran.E.D0); orienta(gran.E, ojo); mete(gran.E, 0.02); }
      for (let i = 0; i < 4; i++) F[i] = Math.max(-2.2, Math.min(2.2, F[i]));
      const area = q.n === grande ? 1.0e6 : 3.0e5, H0 = Math.sqrt(area / q.asp), dens = H0 / (2 * ty) * (gran ? 0.8 : 1), tam = x => Math.min(1536, Math.max(128, Math.ceil(x / 128 - 0.15) * 128)), W = tam(dens * (F[1] - F[0])), H = tam(dens * (F[3] - F[2]));
      if (Math.abs(s.rt.width - W) > 128 || Math.abs(s.rt.height - H) > 128 || s.g !== q.n + area) { s.rt.setSize(W, H); s.g = q.n + area; }      // los cambios pequeños (mover la cabeza) no rehacen el lienzo
      cabina(int);      // los de fuera ven el costado del modelo real; el de dentro, la cabina
      cam.aspect = (F[1] - F[0]) / (F[3] - F[2]); cam.fov = 2 * Math.atan((F[3] - F[2]) / 2) / RAD; cam.near = near; cam.projectionMatrix.makePerspective(F[0] * near, F[1] * near, F[3] * near, F[2] * near, near, 1500, cam.coordinateSystem); cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
      s.cr = [(P[0] - F[0]) / (F[1] - F[0]), (P[1] - F[0]) / (F[1] - F[0]), (P[2] - F[2]) / (F[3] - F[2]), (P[3] - F[2]) / (F[3] - F[2])];
      renderer.setRenderTarget(s.rt); renderer.clear(); renderer.render(scene, cam); q.pintado = true;
      M.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); ponDatos(s.mat, E, g, ojoM, M, noche, solo); if (gran) { gran.mat = gran.mat || hazCristal(s.rt); gran.mat.uniforms.map.value = s.rt.texture; ponDatos(gran.mat, gran.E, g, ojoM, M, 0, 1); gran.reflejo.material = gran.mat; }
      s.vp.makePerspective(P[0] * near, P[1] * near, P[3] * near, P[2] * near, near, 1500, cam.coordinateSystem).multiply(cam.matrixWorldInverse);
    });
    // el de acera: enseña el suelo pegado a la cabina
    const ac = mas.find(q => q.sola); if (ac && ac.ve && !(falta && falta.includes('der'))) {
      const E = ac.E; orienta(E, ojo); if (!acera.rt) { acera.rt = hazRT(384, 256); acera.mat = hazCristal(acera.rt); } ac.reflejo.material = acera.mat;
      if (acera.vez++ % 4 === 0 || !ac.pintado) {
        const d = E.C.distanceTo(eye), sv = 1 / (1 / d + 2 / E.R); reflejaEn(E, eye, 0, 0, D); W3.copy(E.C).addScaledVector(D, -sv); cam.position.copy(g.localToWorld(W3)); W3.copy(E.C).add(D); g.localToWorld(W3); cam.up.set(Math.cos(h), 0, -Math.sin(h)); cam.lookAt(W3); cabina(false); cam.fov = 78; cam.aspect = 1.4; cam.near = sv + 0.12; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
        renderer.setRenderTarget(acera.rt); renderer.clear(); renderer.render(scene, cam); acera.vp = new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); acera.g = g.matrixWorld.clone().invert(); ac.pintado = true;
      }
      ponDatos(acera.mat, E, g, ojoM, M.copy(acera.vp).multiply(inv.copy(g.matrixWorld).multiply(acera.g).invert()), 0, 1);
    }
    cabina(true); renderer.setRenderTarget(null);
    for (const q of todos) { const no = falta && (falta.includes(q.n) || (q.de && falta.includes(q.de.n))), listo = q.reflejo.material && q.reflejo.material.visible !== false; q.reflejo.visible = !no && !!listo; if (q.extra) q.extra.visible = !no; }
    for (let i = l.length; i < 3; i++) S[i].n = '';
  }
  // Recuadros de la pantalla. grande: el elegido (o '' si van todos en pequeño)
  function pantalla(W, H, areaW, y0, y1, grande) {
    const l = S.filter(s => s.n), cabe = (s, w, h) => { const a = Math.min(w, h * s.asp); return [a, a / s.asp]; }, pon = (s, x, y, [w, h]) => { s.caja = [x, y, w, h]; };
    const de = n => l.find(s => s.n === n), G = grande && de(grande), M = 14, pie = areaW < 520, wS = G ? Math.max(100, Math.min(230, areaW * 0.16)) : pie ? (areaW - 3 * M) / 2 : Math.max(150, Math.min(320, areaW * 0.21)), hS = Math.max(70, Math.min(wS * 0.95, (y1 - y0) * 0.42));
    for (const s of l) if (s !== G) s.t = s.n === 'int' ? cabe(s, wS * 1.35, hS) : cabe(s, wS, hS);
    const izq = de('izq'), der = de('der'), int = de('int');
    if (!G) {
      if (izq) pon(izq, M, y0, izq.t); if (der) pon(der, areaW - der.t[0] - M, y0, der.t);
      if (int) pon(int, (areaW - int.t[0]) / 2, pie ? y0 + Math.max(izq.t[1], der.t[1]) + 30 : y0, int.t);
    } else {
      const o = l.filter(s => s !== G);
      if (G === int || !o.length) {
        const baja = o.length ? Math.max(...o.map(s => s.t[1])) + 30 : 0, junto = o.length && areaW - 2 * (o[0].t[0] + 2 * M) > 520, w = junto ? areaW - 2 * (o[0].t[0] + 2 * M) : areaW - 2 * M, top = junto ? y0 : y0 + baja, t = cabe(G, w, y1 - top); pon(G, (areaW - t[0]) / 2, top, t);
        for (const s of o) pon(s, s.n === 'izq' ? M : areaW - s.t[0] - M, y0, s.t);
      } else {
        const col = o.length ? Math.max(...o.map(s => s.t[0])) + M : 0, libre = areaW - col - 2 * M, t = cabe(G, libre, y1 - y0), aDer = G === der; pon(G, (aDer ? M : M + col) + (libre - t[0]) / 2, y0, t);
        let y = y0; for (const s of o) { pon(s, aDer ? areaW - s.t[0] - M : M, y, s.t); y += s.t[1] + 30; }
      }
    }
    for (const s of S) {
      if (!s.n) { oculta(s); continue; } const [x, y, w, h] = s.caja; s.malla.visible = true; s.malla.material = s.falta ? dibujo(s.n).hud : s.hud; s.marco.classList.toggle('falta', !!s.falta); { const c = s.falta || !s.cr ? [0, 1, 0, 1] : s.cr, uv = s.malla.geometry.attributes.uv, u0 = plano.attributes.uv; for (let i = 0; i < 4; i++) uv.setXY(i, c[0] + (c[1] - c[0]) * u0.getX(i), c[2] + (c[3] - c[2]) * u0.getY(i)); uv.needsUpdate = true; if (!s.falta) s.hud.color.setScalar(0.96 * (s.luz ?? 1)); } s.malla.scale.set(w, h, 1); s.malla.position.set(x + w / 2, H - y - h / 2, 0);
      s.marco.style.cssText = `display:block;left:${x - 3}px;top:${y - 3}px;width:${w + 6}px;height:${h + 6}px`; s.marco.firstChild.textContent = nombres[s.n]; s.marco.dataset.falta = s.falta ? (s.n === 'int' ? 'Lo tapa la carga' : 'Falta este espejo') : '';
    }
    renderer.setViewport(0, 0, W, H); camHud.right = W; camHud.top = H; camHud.updateProjectionMatrix(); renderer.clearDepth(); renderer.render(hud, camHud);
  }
  function oculta(s) { s.malla.visible = false; s.marco.style.display = 'none'; s.caja = null; }
  const sinPantalla = () => { for (const s of S) oculta(s); };
  const fuera = () => { if (rotos.length) ponRotos(null); for (const s of S) { oculta(s); s.n = ''; } quita(); };
  // Rótulos: tapado(x, y) → ¿cae debajo de un recuadro?; enEspejo(punto) → dónde sale ese punto dentro del recuadro grande, o null
  const tapado = (x, y) => S.some(s => s.caja && x > s.caja[0] - 14 && x < s.caja[0] + s.caja[2] + 14 && y > s.caja[1] - 6 && y < s.caja[1] + s.caja[3] + 26);
  const p = V3();
  function enEspejo(x, y, z, n) { const s = S.find(q => q.n === n && q.caja); if (!s) return null; p.set(x, y, z).applyMatrix4(s.vp); if (p.z > 1 || p.z < -1 || Math.abs(p.x) > 0.97 || Math.abs(p.y) > 1) return null; return [s.caja[0] + (1 - p.x) / 2 * s.caja[2], s.caja[1] + (1 - p.y) / 2 * s.caja[3]]; }
  // Hacia dónde hay que mirar desde el asiento para ver un espejo (grados: giro a la izquierda y altura) y cuánto ocupa
  function mira(n) { const q = puestos && puestos.l.find(x => x.n === n); if (!q) return null; const o = puestos.o.v.ojo || V3(0, 1.2, 0), d = q.c.clone().sub(o), r = Math.hypot(d.x, d.z); return { yaw: Math.atan2(-d.z, d.x) / RAD, pitch: Math.atan2(d.y, r) / RAD, d: d.length() }; }
  // ¿Qué espejo del coche hay en ese punto de la pantalla?
  function toca(ndc, camara) { if (!puestos) return ''; const r = new THREE.Raycaster(); r.setFromCamera(ndc, camara); for (const q of puestos.l) if (q.reflejo) { const h = []; if (!q.reflejo.material) continue; THREE.Mesh.prototype.raycast.call(q.reflejo, r, h); if (h.length) return q.n; } return ''; }
  return { pinta, rompe, pantalla, sinPantalla, fuera, prepara, tapado, enEspejo, mira, toca, S, get puestos() { return puestos; } };
}

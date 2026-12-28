// huella_luz.js — la mancha que se queda en el ojo después de unas largas: los dos faros (o el de la moto) con su forma y el rastro que dejaron al pasar por la retina.
// Si la luz no se mueve en la vista, quema un solo punto con su forma; si se desplaza por ella (pasa a tu lado, o mueves tú la mirada), deja una raya continua quemada por donde ha ido.
// Primero sigue la luz (blanca amarillenta), luego vira a verde, a rosa y a violeta mientras se apaga; sobre lo oscuro se ve de color y sobre lo claro, como un borrón oscuro.
// Va pegada a la mirada, no a la calle: si giras la cabeza, se va contigo. Todo sale del segundo de la escena: vale parado, hacia atrás y a cámara lenta.
// Es una recreación para entenderlo: cada persona la ve con otros colores y le dura distinto.
export const DURA = 9, REJA = 0.15, PUNTOS = 18;
const APAGA = 3.6;      // segundos en que pierde casi dos tercios
const FASES = [[0, 1, 0.93, 0.72], [0.45, 0.95, 0.98, 0.45], [1.5, 0.3, 0.85, 0.42], [3.2, 0.9, 0.24, 0.5], [5.5, 0.42, 0.26, 0.85], [DURA, 0.2, 0.16, 0.5]];
/** Color (0..1) de la huella cuando han pasado «a» segundos. */
export function colorDe(a) { let i = 0; while (i < FASES.length - 2 && a > FASES[i + 1][0]) i++; const A = FASES[i], B = FASES[i + 1], k = Math.min(1, Math.max(0, (a - A[0]) / (B[0] - A[0]))); return [1, 2, 3].map(j => A[j] + (B[j] - A[j]) * k); }
/** El camino de la luz por la retina, en pocos puntos. v: [{ s: hace cuánto, k, x1, y1, x2, y2, r }], de más nuevo a más viejo.
 *  Los momentos en que casi no se mueve se juntan en uno (cuanto más rato, más quema: rato, en segundos). une: va seguido con el siguiente, así que entre los dos queda raya. */
export function camino(v, n = PUNTOS) {
  const L = []; let ult = null;
  for (const q of v) {
    if (!(q.k > 0.05)) { ult = null; continue; } const p = L[L.length - 1], sigue = p && ult && q.s - ult.s < REJA * 2.5 && !q.uno === !p.uno, d = p ? Math.hypot(q.x1 - p.x1, q.y1 - p.y1) : 9;
    if (sigue && d < 0.45 * Math.max(p.r, q.r)) { p.rato += REJA; if (q.k > p.k) { p.k = q.k; p.r = Math.max(p.r, q.r); } } else { if (sigue) p.une = true; L.push({ ...q, rato: REJA, une: false }); } ult = q;
  }
  if (L.length <= n) return L;      // demasiados: se quedan los repartidos a lo largo de la raya, y siempre los extremos de cada tramo
  const largo = [0]; for (let i = 1; i < L.length; i++) largo[i] = largo[i - 1] + (L[i - 1].une ? Math.hypot(L[i].x1 - L[i - 1].x1, L[i].y1 - L[i - 1].y1) : 0.02) + 1e-4; const T = largo[L.length - 1], R = []; let j = 0;
  for (let i = 0; i < n; i++) { const x = T * i / (n - 1); while (j < L.length - 1 && largo[j] < x - 1e-9) j++; if (!R.includes(j)) R.push(j); }
  return R.map((i, m) => { const q = { ...L[i] }, s = R[m + 1]; q.une = s != null; for (let z = i; z < (s ?? i); z++) if (!L[z].une) q.une = false; for (let z = i + 1; z < (s ?? i); z++) q.rato = Math.max(q.rato, L[z].rato); return q; });
}
/** Cuánto quema cada punto: la luz que daba, el rato que estuvo encima (de paso, algo menos) y lo que se ha apagado desde entonces. */
export const fuerzaDe = q => Math.min(1, 1.35 * q.k ** 1.4) * (0.62 + 0.38 * Math.min(1, (q.rato || REJA) / 0.6)) * Math.exp(-q.s / APAGA) * Math.min(1, Math.max(0, (DURA - q.s) / 1.5));

export function creaHuella(THREE, scene, camYo) {
  const V = n => Array.from({ length: PUNTOS }, () => new THREE.Vector4(0, 0, 0, 0)), U = { uA: { value: V() }, uB: { value: V() }, uCol: { value: Array.from({ length: PUNTOS }, () => new THREE.Vector3()) }, uN: { value: 0 }, uAsp: { value: 1 }, uK: { value: 0 }, uCaja: { value: new THREE.Vector4() } };
  const mat = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthTest: false, depthWrite: false, fog: false, toneMapped: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendEquation: THREE.AddEquation,
    vertexShader: 'uniform vec4 uCaja; uniform float uAsp; varying vec2 vP; void main() { vec2 p = mix(uCaja.xy, uCaja.zw, position.xy * 0.5 + 0.5); vP = vec2(p.x * uAsp, p.y); gl_Position = vec4(p, 0.0, 1.0); }',      // solo se pinta el trozo de pantalla donde está la mancha
    fragmentShader: `uniform vec4 uA[${PUNTOS}]; uniform vec4 uB[${PUNTOS}]; uniform vec3 uCol[${PUNTOS}]; uniform int uN; uniform float uK; varying vec2 vP;
      float faro(float d) { return smoothstep(1.5, 0.4, d) + 0.38 * exp(-d * d * 0.3); }      // el óvalo del faro, con su halo
      // de un punto al siguiente: qué parte del camino queda más cerca (x) y a cuántos radios está (y)
      vec2 raya(vec2 a, vec2 b, float ra, float rb) { vec2 e = vec2(0.82, 1.0), p = (vP - a) * e, d = (b - a) * e; float h = clamp(dot(p, d) / max(dot(d, d), 1e-9), 0.0, 1.0); return vec2(h, length(p - d * h) / mix(ra, rb, h)); }
      void main() { vec3 c = vec3(0.0); float a = 0.0;
        for (int i = 0; i < ${PUNTOS}; i ++) { if (i >= uN) break; int j = uB[i].z > 0.5 ? min(i + 1, uN - 1) : i;
          vec2 q = raya(uA[i].xy, uA[j].xy, uB[i].x, uB[j].x); float f = mix(uB[i].w, uB[j].w, q.x) * faro(q.y), h = q.x;
          if (uB[i].y > 0.5) { q = raya(uA[i].zw, uA[j].zw, uB[i].x, uB[j].x); float g = mix(uB[i].w, uB[j].w, q.x) * faro(q.y); if (g > f) { f = g; h = q.x; } }
          c = max(c, mix(uCol[i], uCol[j], h) * f); a = max(a, f); }
        if (a < 0.004) discard; gl_FragColor = vec4(c * 0.66 * uK, min(0.8, a * 0.95) * uK); }` });
  const hoja = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat); hoja.name = 'huella-luz'; hoja.frustumCulled = false; hoja.renderOrder = 10000; hoja.raycast = () => {}; hoja.visible = false; scene.add(hoja);
  hoja.onBeforeRender = (r, s, cam) => { U.uK.value = cam === camYo ? 1 : 0; mat.uniformsNeedUpdate = true; };
  return { hoja,
    /** v: los momentos con luz, en ángulos (tangentes) respecto a la mirada; k: noche (0..1); t: segundo de la escena, para que titile un poco */
    pon(v, k, t) {
      const l = k > 0 ? camino(v) : []; hoja.visible = false; if (!l.length) return 0; const a = camYo.aspect, tg = Math.tan(camYo.fov * Math.PI / 360), c = [9, 9, -9, -9]; let max = 0, n = 0;
      for (const q of l) { const f = fuerzaDe(q) * k * (0.93 + 0.07 * Math.sin(t * 5.3 + 1.1 * Math.sin(t * 1.9))); if (f < 0.012) { if (n) U.uB.value[n - 1].z = 0; continue; } max = Math.max(max, f);
        const r = q.r / tg, x1 = q.x1 / tg, y1 = q.y1 / tg, x2 = q.x2 / tg, y2 = q.y2 / tg; U.uA.value[n].set(x1, y1, x2, y2); U.uB.value[n].set(r, q.uno ? 0 : 1, q.une ? 1 : 0, f); U.uCol.value[n].fromArray(colorDe(q.s)); n++;
        c[0] = Math.min(c[0], (Math.min(x1, x2) - r * 3.6) / a); c[1] = Math.min(c[1], Math.min(y1, y2) - r * 3.6); c[2] = Math.max(c[2], (Math.max(x1, x2) + r * 3.6) / a); c[3] = Math.max(c[3], Math.max(y1, y2) + r * 3.6); }
      if (!n) return 0; U.uB.value[n - 1].z = 0; U.uN.value = n; U.uAsp.value = a; U.uCaja.value.set(...c); hoja.visible = true; return max;
    } };
}

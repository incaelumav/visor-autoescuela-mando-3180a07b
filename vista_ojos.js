// vista_ojos.js — cómo ve el conductor con un problema de vista: astigmatismo, miopía, cataratas, campo reducido, daltonismo… con su nivel.
//
// El desenfoque no es un filtro a ojo: sale de las dioptrías sin corregir (D), del tamaño de la pupila (4 mm de día, 7 mm de noche) y de la distancia de
// cada punto (1/d): el círculo borroso mide D × pupila, en radianes. Por eso el miope ve bien el cuadro y mal la señal, y todos ven peor de noche.
// Va aumentado (GANA) porque la pantalla enseña la calle más pequeña que de verdad y, si no, apenas se notaría.
// En el astigmatismo solo se estira en una dirección (el eje). Los rayos de los faros, las cataratas y las pérdidas de campo son aproximaciones para dar una
// idea: cada persona ve distinto y no sirve para diagnosticar. La agudeza que da agudeza() también es orientativa.
// Norma: Reglamento General de Conductores (RD 818/2009), anexo IV, 1: agudeza con los dos ojos de 0,5 o más, si hace falta con gafas o lentillas (0,8 y 0,1
// en camión y autobús); campo visual normal; sin alteraciones al recuperarse del deslumbramiento ni con poca luz; la visión doble impide, salvo criterio
// del oftalmólogo; con un solo ojo, 0,5 o más, seis meses de adaptación y espejos a los dos lados. Los colores no los nombra ese apartado.
// PENDIENTE DE REVISAR POR UN ÓPTICO O UN OFTALMÓLOGO Y POR UN PROFESOR DE AUTOESCUELA.
import * as THREE from 'three';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { SANO, tiene, quedan } from './datos_vista.js?v=878f00c0b1';
export * from './datos_vista.js?v=878f00c0b1';

const lim = (x, a, b) => Math.max(a, Math.min(b, x));
const GANA = 1.6;
const FRAG = /* glsl */`
  precision highp float; varying vec2 vUv;
  uniform sampler2D tM; uniform sampler2D tDepth; uniform vec2 uTam; uniform float uPx; uniform float uGr; uniform vec2 uCerca; uniform float uPup; uniform float uNoche;
  uniform vec4 uD; uniform float uEje; uniform vec4 uA; uniform vec4 uB; uniform vec2 uCol; uniform float uMitad;
  #define TAPS 44
  float az(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float ru(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(az(i), az(i + vec2(1, 0)), f.x), mix(az(i + vec2(0, 1)), az(i + vec2(1, 1)), f.x), f.y); }
  float fondo(vec2 u){ float d = texture2D(tDepth, u).x; return uCerca.x * uCerca.y / (uCerca.y - d * (uCerca.y - uCerca.x)); }
  vec3 mira(vec2 u, float l){ return min(textureLod(tM, clamp(u, 0.001, 0.999), l).rgb, vec3(24.0)); }
  vec3 bruma(vec2 u, float r, float l){ vec3 s = mira(u, l) * 2.0; for (int i = 0; i < 12; i++) { float a = float(i) * 2.399963, q = sqrt((float(i) + 0.5) / 12.0) * r; s += mira(u + vec2(cos(a), sin(a)) * q / uTam, l); } return s / 14.0; }
  void main(){
    vec4 orig = textureLod(tM, vUv, 0.0); if (uMitad > 0.5 && vUv.x < 0.5) { gl_FragColor = vec4(mix(orig.rgb, vec3(1.0), step(0.5 - 1.5 / uTam.x, vUv.x)), orig.a); return; }
    vec2 u = vUv, cen = vec2(uMitad > 0.5 ? 0.75 : 0.5, 0.5), g = (u - cen) * uTam * uGr; float ecc = length(g);      // g: grados desde donde se mira
    // mácula: alrededor de la mancha, las líneas se tuercen
    float rm = 2.0 + 9.0 * uB.x; if (uB.x > 0.004) { float w = exp(-pow(ecc / (rm * 1.6), 2.0)) * uB.x; u += vec2(sin(g.y * 1.3 + 1.0) + 0.6 * sin(g.x * 0.9), sin(g.x * 1.1 + 2.0) + 0.5 * sin(g.y * 1.7)) * w * 0.55 / uGr / uTam; }
    // enfoque: dos direcciones, cada una con lo que le falta (uD: miopía, hipermetropía, astigmatismo, lo que aún acomoda)
    float V = 1.0 / max(fondo(u), 0.25), e = uD.x - uD.y, A = clamp(V - e - uD.z * 0.5, 0.0, uD.w), k = uPup * 0.0005 * uPx;
    float ra = max(abs(e + uD.z + A - V) * k, uA.x * 0.7 * k), rb = max(abs(e + A - V) * k, uA.x * 0.7 * k);      // en puntos de pantalla
    vec2 ej = vec2(cos(uEje), sin(uEje)), pe = vec2(-ej.y, ej.x), dob = vec2(uB.w * 5.0, uB.w * 0.9) / uGr / uTam; vec3 c;
    if (max(ra, rb) < 0.35 && uB.w < 0.004) c = mira(u, 0.0);
    else { ra = max(ra, 0.4); rb = max(rb, 0.4); float l = max(0.0, log2(max(sqrt(ra * rb * 3.1416 / float(TAPS)) * 1.25, max(ra, rb) * 2.0 / float(TAPS)))); c = vec3(0.0); float gi = az(gl_FragCoord.xy) * 0.7;
      for (int i = 0; i < TAPS; i++) { float a = float(i) * 2.399963 + gi, q = sqrt((float(i) + 0.5) / float(TAPS)); vec2 o = (ej * cos(a) * ra + pe * sin(a) * rb) * q / uTam; if (uB.w > 0.004 && (i / 2) * 2 == i) o += dob; c += mira(u + o, l); } c /= float(TAPS); }
    // rayos de las luces: con astigmatismo, uno largo por el eje y otros más flojos
    if (uD.z > 0.05 && uNoche > 0.02) { float L = (1.2 + 2.0 * pow(uD.z, 0.7)) * uNoche / uGr, um = 0.75; vec3 s = vec3(0.0);
      for (int j = 0; j < 3; j++) { float a = uEje + (j == 0 ? 0.0 : j == 1 ? 1.15 : -0.95), pj = j == 0 ? 1.0 : 0.3; vec2 dd = vec2(cos(a), sin(a)) * L * (j == 0 ? 1.0 : 0.6) / uTam;
        for (int i = 1; i <= 18; i++) { float x = float(i) / 18.0, q = pow(x, 1.5), l = log2(max(1.0, L * 0.09 * sqrt(x))), p = pj * exp(-3.2 * x) * (1.0 - x); s += p * (max(mira(u + dd * q, l) - um, 0.0) + max(mira(u - dd * q, l) - um, 0.0)); } }
      c += min(s * 0.55, vec3(5.0)); }
    // cataratas: velo, amarillo y mucha más luz repartida
    if (uA.x > 0.004) { vec3 v = bruma(u, 7.0 / uGr, 5.0) * 0.65 + bruma(u, 22.0 / uGr, 6.5) * 0.35; c = c * (1.0 - 0.5 * uA.x) + v * (0.55 + 0.75 * uNoche) * uA.x; c *= mix(vec3(1.0), vec3(1.0, 0.93, 0.7), uA.x); }
    // poca luz: lo oscuro desaparece y se va el color
    float lum = dot(c, vec3(0.2126, 0.7152, 0.0722)); if (uA.w * uNoche > 0.004) { float f = smoothstep(0.0, 0.55, lum); c = mix(c, mix(vec3(lum), c, f) * f, uA.w * uNoche * 0.78); }
    // lo que se ha perdido del campo: no se ve negro, sino borroso y apagado
    float p = 0.0; if (uA.y > 0.004) { float an = atan(g.y, g.x), r0 = mix(46.0, 7.0, pow(uA.y, 0.7)) * (0.82 + 0.4 * ru(vec2(an * 1.6 + 9.0, 3.0)) - 0.14 * sin(an)); p = max(p, smoothstep(r0, r0 * 1.35 + 2.0, ecc)); }
    if (uB.x > 0.004) p = max(p, (1.0 - smoothstep(rm * 0.55, rm * 1.25, ecc * (0.85 + 0.3 * ru(g * 0.35 + 4.0)))) * (0.55 + 0.45 * uB.x));
    if (uB.y > 0.004) { float m = ru(g * 0.16 + 11.0) * 0.65 + ru(g * 0.42 + 3.0) * 0.35; p = max(p, smoothstep(0.80 - 0.34 * uB.y, 0.88 - 0.34 * uB.y, m)); }
    if (uB.z > 0.004) p = max(p, smoothstep(0.0, 3.0, g.x - mix(34.0, 1.0, min(1.0, uB.z * 1.5)) + 1.5));
    if (p > 0.004) { vec3 v = bruma(u, 2.6 / uGr, 3.6); float y = dot(v, vec3(0.2126, 0.7152, 0.0722)); c = mix(c, mix(vec3(y), v, 0.5) * 0.6, p * 0.97); }
    // colores (Machado y otros, 2009)
    if (uCol.x > 0.004) c = mix(c, mat3(0.152286, 0.114503, -0.003882, 1.052583, 0.786281, -0.048116, -0.204868, 0.099216, 1.051998) * c, uCol.x);
    if (uCol.y > 0.004) c = mix(c, mat3(0.367322, 0.280085, -0.011820, 0.860646, 0.672501, 0.042940, -0.227968, 0.047413, 0.968881) * c, uCol.y);
    gl_FragColor = vec4(max(c, 0.0), orig.a);
  }`;

class PaseOjos extends Pass {
  constructor(cam) {
    super(); this.cam = cam; this.enabled = false; this.needsSwap = true; this.fondo = null; this.v = SANO; this.noche = 0;
    this.rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, depthBuffer: false });
    const vs = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', m = (f, u) => new THREE.ShaderMaterial({ uniforms: u, vertexShader: vs, fragmentShader: f, depthTest: false, depthWrite: false, toneMapped: false });
    this.uC = { tD: { value: null } }; this.copia = new FullScreenQuad(m('varying vec2 vUv; uniform sampler2D tD; void main(){ gl_FragColor = min(texture2D(tD, vUv), vec4(60.0)); }', this.uC));
    const n = (...x) => ({ value: x.length > 1 ? new THREE['Vector' + x.length](...x) : x[0] });
    this.u = { tM: n(null), tDepth: n(null), uTam: n(1, 1), uPx: n(1), uGr: n(1), uCerca: n(0.1, 1000), uPup: n(3), uNoche: n(0), uD: n(0, 0, 0, 4), uEje: n(0), uA: n(0, 0, 0, 0), uB: n(0, 0, 0, 0), uCol: n(0, 0), uMitad: n(0) };
    this.quad = new FullScreenQuad(m(FRAG, this.u));
  }
  setSize(w, h) { this.rt.setSize(w, h); this.u.uTam.value.set(w, h); }
  render(r, escribe, lee) {
    const v = this.v, u = this.u, c = this.cam, q = quedan(v), H = u.uTam.value.y, f = Math.tan(c.fov * Math.PI / 360) / (c.zoom || 1);
    this.uC.tD.value = lee.texture; r.setRenderTarget(this.rt); this.copia.render(r);
    const z = (this.fondo && this.fondo()) || lee, va = z === escribe ? lee : escribe; this.needsSwap = va === escribe;      // z: dónde se pintó la escena, por sus distancias; no se puede escribir en ese mismo
    u.tM.value = this.rt.texture; u.tDepth.value = z.depthTexture; u.uPx.value = H / 2 / f; u.uGr.value = 180 / Math.PI / (H / 2 / f); u.uCerca.value.set(c.near, c.far); u.uNoche.value = this.noche; u.uPup.value = (4 + 3 * this.noche) * GANA;
    u.uD.value.set(q.M, q.H, q.C, q.acomoda); u.uEje.value = v.eje * Math.PI; u.uA.value.set(v.catarata, v.glaucoma, 0, v.nocturna); u.uB.value.set(v.macula, v.retina, v.hemi, v.doble); u.uCol.value.set(v.rojo, v.verde); u.uMitad.value = v.mitad ? 1 : 0;
    r.setRenderTarget(va); this.quad.render(r);
  }
  dispose() { this.rt.dispose(); this.copia.material.dispose(); this.quad.material.dispose(); this.copia.dispose(); this.quad.dispose(); }
}
export function creaOjos({ cam }) { const pase = new PaseOjos(cam); return { pase, pon(v, noche) { pase.enabled = tiene(v); if (pase.enabled) { pase.v = v; pase.noche = lim(noche || 0, 0, 1); } } }; }

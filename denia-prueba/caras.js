// caras.js — cara, tono de piel, pelo y pantalón de la gente que anda por la calle (modelos ligeros p_adulto1…4 de modelos/fondo.bin, que venían con un óvalo liso por cara).
// Usa las 16 caras pintadas que ya hay en d/vida_caras.jpg (dibujadas por programa: no son de nadie). Se nota de 0 a unos 25 m; más lejos solo queda el tono.
//   marcaGente(THREE, g, marcos, nf)   añade a la geometría «aCab»: xyz dentro de la cabeza (metros, desde los ojos) y w = 1 piel, 2 pelo, 3 pantalón
//   parcheCara(THREE)                  { uniforms, vert, vertM, frag }: trozos para el material de la gente
//   rasgos(modelo, k, hex)             [cara 0-15, pantalón 0-7] siempre iguales para la misma persona
const ATL = new URL('../denia/d/vida_caras.jpg', import.meta.url).href, HOMBRES = [0, 2, 4, 6, 8, 10, 11, 12], MUJERES = [1, 3, 5, 7, 9, 13, 14, 15];
let U = null;
export function parcheCara(THREE) {
  if (!U) {
    U = { uCaras: { value: new THREE.DataTexture(new Uint8Array([190, 140, 110, 255]), 1, 1) }, uPiel: { value: Array.from({ length: 16 }, () => new THREE.Color(0.5, 0.28, 0.18)) }, uPelo: { value: Array.from({ length: 16 }, () => new THREE.Color(0.02, 0.015, 0.01)) }, uPan: { value: [0x27313f, 0x1d1f22, 0x4a5a70, 0x6d6355, 0x34383c, 0x8a7d68, 0x2d3a55, 0x55504a].map(c => new THREE.Color(c)) }, uHay: { value: 0 } }; U.uCaras.value.needsUpdate = true;
    new THREE.TextureLoader().load(ATL, t => {
      t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const im = t.image, c = document.createElement('canvas'), w = im.width / 4, h = im.height / 4; c.width = im.width; c.height = im.height; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0);
      const media = (a, b, l, n) => { const d = x.getImageData(a, b, l, n).data, s = [0, 0, 0]; for (let i = 0; i < d.length; i += 4) for (let k = 0; k < 3; k++) s[k] += d[i + k]; return new THREE.Color().setRGB(...s.map(v => v / (d.length / 4) / 255), THREE.SRGBColorSpace); };
      const oscuro = (a, b, l, n) => { const d = x.getImageData(a, b, l, n).data, L = []; for (let i = 0; i < d.length; i += 4) L.push([d[i] + d[i + 1] + d[i + 2], i]); L.sort((p, q) => p[0] - q[0]); const m = L.slice(0, Math.max(4, L.length >> 3)), s = [0, 0, 0]; for (const [, i] of m) for (let k = 0; k < 3; k++) s[k] += d[i + k]; return new THREE.Color().setRGB(...s.map(v => v / m.length / 255), THREE.SRGBColorSpace); };
      for (let i = 0; i < 16; i++) { const a = (i % 4) * w, b = Math.floor(i / 4) * h; U.uPiel.value[i].copy(media(a + w * 0.46, b + h * 0.36, w * 0.08, h * 0.06)); U.uPelo.value[i].copy(oscuro(a + w * 0.2, b + h * 0.32, w * 0.2, h * 0.06)).multiplyScalar(0.9); }      // piel: entre las cejas; pelo: la ceja
      U.uCaras.value = t; U.uHay.value = 1;
    });
  }
  return { uniforms: U,
    vert: '\nattribute vec4 aCab; varying vec4 vCab; flat varying vec2 vRas;', vertM: '\n  vCab = aCab; vRas = iLuz.xy;',
    frag: '\nvarying vec4 vCab; flat varying vec2 vRas; uniform sampler2D uCaras; uniform vec3 uPiel[16]; uniform vec3 uPelo[16]; uniform vec3 uPan[8]; uniform float uHay;',
    fragM: `
  if (vCab.w > 0.5) { int ic = int(vRas.x + 0.5); vec2 q = vCab.xy, w = vec2((q.x + 0.09) / 0.18, (q.y + 0.125) / 0.225), dx = dFdx(w), dy = dFdy(w);
    if (vCab.w < 1.5) { vec3 p = uPiel[ic]; if (vCab.z > -1.0) { float de = uHay * smoothstep(0.012, 0.04, vCab.z) * smoothstep(0.0, 0.04, w.y) * smoothstep(1.0, 0.94, abs(w.x - 0.5) * 2.0) * step(w.y, 0.985); vec2 c = vec2(mod(float(ic), 4.0), floor(float(ic) / 4.0 + 0.01));
        p = mix(p, textureGrad(uCaras, vec2((c.x + clamp(w.x, 0.02, 0.98)) / 4.0, 1.0 - (c.y + 1.0 - clamp(w.y, 0.02, 0.98)) / 4.0), dx / 4.0, dy / 4.0).rgb, de); p *= 1.0 - 0.16 * smoothstep(-0.095, -0.125, q.y); } diffuseColor.rgb = p; }
    else if (vCab.w < 2.5) { float m = fract(sin(dot(floor(vec2(vCab.x * 260.0, vCab.z * 60.0)), vec2(12.9, 78.2))) * 4375.5); diffuseColor.rgb = uPelo[ic] * (0.8 + 0.4 * m); }
    else diffuseColor.rgb = uPan[int(vRas.y + 0.5)]; }` };
}
export function rasgos(m, k, hex) { const s = Math.abs(Math.sin(k * 91731.7 + (hex & 1023) * 0.71) * 43758.5) % 1, L = m === 'p_adulto2' || m === 'p_adulto4' ? MUJERES : HOMBRES; return [L[Math.floor(s * 7.999)], Math.floor((s * 977) % 1 * 7.999)]; }
export function marcaGente(THREE, g, M, nf) {      // M: marcos en 1/4096 m; el último es de pie y quieto
  const n = g.attributes.position.count, T = g.attributes.aTipo.array, C = g.attributes.color.array, P = (i, c) => M[((nf - 1) * n + i) * 3 + c] / 4096, A = new Float32Array(n * 4); let top = 0; for (let i = 0; i < n; i++) top = Math.max(top, P(i, 1));
  let nz = -1; for (let i = 0; i < n; i++) if (T[i * 4] < 128 && P(i, 1) > top - 0.22 && (nz < 0 || P(i, 0) > P(nz, 0))) nz = i; if (nz < 0) { g.setAttribute('aCab', new THREE.BufferAttribute(A, 4)); return; }
  const x0 = P(nz, 0) - 0.1, y0 = P(nz, 1) + 0.036; let z0 = 0, k = 0; for (let i = 0; i < n; i++) if (T[i * 4] < 128 && P(i, 0) > P(nz, 0) - 0.012 && Math.abs(P(i, 1) - P(nz, 1)) < 0.02) { z0 += P(i, 2); k++; } z0 /= k;
  const lum = i => Math.sqrt(C[i * 3]) + Math.sqrt(C[i * 3 + 1]) + Math.sqrt(C[i * 3 + 2]), dif = (i, j) => Math.max(...[0, 1, 2].map(c => Math.abs(Math.sqrt(C[i * 3 + c]) - Math.sqrt(C[j * 3 + c])))), grupo = new Map(), kc = i => [0, 1, 2].map(c => Math.round(Math.sqrt(C[i * 3 + c]) * 255)).join();
  for (let i = 0; i < n; i++) { const q = grupo.get(kc(i)) || [9, -9]; q[0] = Math.min(q[0], P(i, 1)); q[1] = Math.max(q[1], P(i, 1)); grupo.set(kc(i), q); }
  for (let i = 0; i < n; i++) { if (T[i * 4] > 127) continue; const y = P(i, 1), q = grupo.get(kc(i)), cab = y > y0 - 0.2; let w = 0; if (dif(i, nz) < 0.16 && lum(i) > 0 && !(q[1] < 0.2)) w = 1; else if (y > y0 - 0.16 && q[1] > y0 + 0.05) w = 2; else if (y > 0.05 && q[1] > 0.7 && q[1] < 1.1) w = 3;
    A[i * 4] = P(i, 2) - z0; A[i * 4 + 1] = y - y0; A[i * 4 + 2] = cab ? P(i, 0) - x0 : -5; A[i * 4 + 3] = w; }
  g.setAttribute('aCab', new THREE.BufferAttribute(A, 4));
}

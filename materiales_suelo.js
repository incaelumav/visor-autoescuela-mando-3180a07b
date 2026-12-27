// materiales_suelo.js — detalle hecho por programa para los suelos de la línea autoescuela (asfalto, pintura, césped,
// bordillo). Lo usa suelo.js y vale para los demás suelos. No descarga nada y no hace cálculos por fotograma.
//
//   const tD = texturaDetalle(calidadAlta ? 1024 : 512, anis);     // una textura para todo; hay que liberarla con dispose()
//   En el sombreador:  uniform sampler2D tDetalle;  + GLSL_DETALLE  y después, dentro de map_fragment:
//     detalleAsfalto( diffuseColor.rgb, uvEnMetros, grano, grieta )      oscurece, da grano a dos escalas, manchas y grietas
//     pinturaGastada( mk, uvEnMetros, gris )                             desconchados y desgaste de una marca vial (mk = 0..1)
//     detalleCesped( diffuseColor.rgb, uvEnMetros )                      rodales claros, secos y oscuros
//   Con #define DETALLE_LIGERO antes de GLSL_DETALLE se lee la textura la mitad de veces (equipos flojos).
//
// Canales de la textura (casa por los bordes): R grano del árido · G manchas · B grietas (1 = sin grieta) · A desconchado
import * as THREE from 'three';

const TAU = Math.PI * 2;
function azar(semilla) {
  let t = semilla >>> 0;
  return () => { t += 0x6D2B79F5; let r = Math.imul(t ^ (t >>> 15), 1 | t); r ^= r + Math.imul(r ^ (r >>> 7), 61 | r); return ((r ^ (r >>> 14)) >>> 0) / 4294967296; };
}
// suma a «o» ruido de valor que casa por los bordes
function sumaRuido(o, n, celdas, peso, rng) {
  const v = new Float32Array(celdas * celdas); for (let i = 0; i < v.length; i++) v[i] = rng() - 0.5;
  const xa = new Int32Array(n), xb = new Int32Array(n), tx = new Float32Array(n), k = celdas / n;
  for (let x = 0; x < n; x++) { const f = x * k, i = Math.floor(f), t = f - i; xa[x] = i; xb[x] = (i + 1) % celdas; tx[x] = t * t * (3 - 2 * t); }
  for (let y = 0; y < n; y++) {
    const a = xa[y] * celdas, b = xb[y] * celdas, ty = tx[y];
    for (let x = 0; x < n; x++) {
      const p = v[a + xa[x]], q = v[b + xa[x]], s = p + (v[a + xb[x]] - p) * tx[x], r = q + (v[b + xb[x]] - q) * tx[x];
      o[y * n + x] += (s + (r - s) * ty) * peso;
    }
  }
}
// reparte los valores para que la media quede en 0,5 y la desviación en «desv»
function centra(o, desv) {
  let m = 0, d = 0; for (const x of o) m += x; m /= o.length; for (const x of o) d += (x - m) * (x - m); d = Math.sqrt(d / o.length) || 1;
  for (let i = 0; i < o.length; i++) o[i] = Math.max(0, Math.min(1, 0.5 + (o[i] - m) / d * desv));
  return o;
}
export function texturaDetalle(n = 1024, anis = 8, semilla = 2712) {
  const rng = azar(semilla), T = n * n, R = new Float32Array(T), G = new Float32Array(T), A = new Float32Array(T);
  // grano: ruido fino más piedrecitas claras y huecos oscuros
  for (let i = 0; i < T; i++) R[i] = (rng() - 0.5) * 0.7;
  sumaRuido(R, n, n / 4, 0.9, rng); sumaRuido(R, n, n / 8, 0.5, rng);
  for (let k = T / 90 | 0; k > 0; k--) {
    const cx = rng() * n | 0, cy = rng() * n | 0, r = 1 + rng() * 1.6, v = rng() < 0.55 ? 0.5 + rng() * 0.7 : -0.5 - rng() * 0.5;
    for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) if (x * x + y * y <= r * r) R[((cy + y + n) % n) * n + (cx + x + n) % n] += v;
  }
  centra(R, 0.17);
  for (const [c, p] of [[4, 1], [8, 0.7], [16, 0.45], [32, 0.3], [64, 0.2], [128, 0.12]]) sumaRuido(G, n, c, p, rng);
  centra(G, 0.17);
  for (const [c, p] of [[8, 0.5], [32, 0.7], [64, 0.8], [128, 0.8], [256, 0.6]]) sumaRuido(A, n, c, p, rng);
  centra(A, 0.17);
  // grietas: líneas quebradas con ramas, repetidas en los bordes para que casen
  const c = document.createElement('canvas'); c.width = c.height = n;
  const x = c.getContext('2d', { willReadFrequently: true }), e = n / 1024; x.fillStyle = '#fff'; x.fillRect(0, 0, n, n); x.lineCap = x.lineJoin = 'round';
  const grieta = (px, py, dir, pasos, ancho) => {
    const P = [[px, py]], ramas = [];
    for (let i = 0; i < pasos; i++) {
      dir += (rng() - 0.5) * 0.9; px += Math.cos(dir) * 13 * e; py += Math.sin(dir) * 13 * e; P.push([px, py]);
      if (ancho > 1.2 && rng() < 0.14) ramas.push([px, py, dir + (rng() < 0.5 ? 1 : -1) * (0.6 + rng() * 0.7), 4 + rng() * 9 | 0]);
    }
    x.strokeStyle = `rgba(0,0,0,${0.55 + rng() * 0.4})`; x.lineWidth = Math.max(0.8, ancho * e);
    for (const ox of [-n, 0, n]) for (const oy of [-n, 0, n]) { x.beginPath(); P.forEach((p, i) => i ? x.lineTo(p[0] + ox, p[1] + oy) : x.moveTo(p[0] + ox, p[1] + oy)); x.stroke(); }
    for (const r of ramas) grieta(...r, 1);
  };
  for (let i = 0; i < 16; i++) grieta(rng() * n, rng() * n, rng() * TAU, 14 + rng() * 26 | 0, 1.3 + rng() * 1.1);
  const g = x.getImageData(0, 0, n, n).data, D = new Uint8Array(T * 4);
  for (let i = 0; i < T; i++) { D[i * 4] = R[i] * 255; D[i * 4 + 1] = G[i] * 255; D[i * 4 + 2] = g[i * 4]; D[i * 4 + 3] = A[i] * 255; }
  c.width = c.height = 0;
  const t = new THREE.DataTexture(D, n, n, THREE.RGBAFormat, THREE.UnsignedByteType);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
  t.generateMipmaps = true; t.anisotropy = anis; t.needsUpdate = true;
  return t;
}

export const GLSL_DETALLE = `
const mat2 GIRA_D = mat2( 0.8, 0.6, -0.6, 0.8 );
void detalleAsfalto( inout vec3 col, vec2 m, out float granoD, out float grietaD ) {
  float a = texture2D( tDetalle, m / 1.43 ).r - 0.5;                    // árido: cerca
  vec4 gr = texture2D( tDetalle, GIRA_D * m / 47.0 );                   // manchas grandes
  granoD = a; grietaD = 1.0;
  float mancha = gr.g - 0.5;
  #ifndef DETALLE_LIGERO
    float b = texture2D( tDetalle, GIRA_D * m / 6.1 ).r - 0.5;          // árido: a media distancia
    vec4 me = texture2D( tDetalle, m / 14.3 );                          // manchas medianas y grietas
    granoD = a * 0.75 + b * 0.55;
    mancha = mancha * 0.75 + ( me.g - 0.5 ) * 0.5;
    grietaD = 1.0 - ( 1.0 - me.b ) * smoothstep( 0.5, 0.68, gr.g );     // las grietas solo salen en algunas zonas
  #endif
  col *= vec3( 0.68, 0.675, 0.68 );                                     // asfalto oscuro y neutro (el cielo ya lo azulea)
  col *= max( 0.3, 1.0 + 1.25 * granoD );
  col += 0.05 * smoothstep( 0.2, 0.42, a );                             // piedras claras que asoman
  col *= clamp( 1.0 + 0.75 * mancha, 0.76, 1.24 );
  col *= mix( 0.42, 1.0, grietaD );
}
// marca vial: se desconcha a trozos pequeños, más donde pisan las ruedas; nunca tanto como para no leerse
float pinturaGastada( float mk, vec2 m, float queda ) {
  float s = texture2D( tDetalle, GIRA_D * m / 2.3 ).a;
  float zona = texture2D( tDetalle, m / 19.0 ).g;
  float corte = mix( 0.33, 0.2, queda ) + 0.16 * ( zona - 0.5 );
  return mk * mix( 0.32, 1.0, smoothstep( corte - 0.05, corte + 0.07, s ) );
}
void detalleCesped( inout vec3 col, vec2 m ) {
  vec4 a = texture2D( tDetalle, m / 31.0 );
  float r = a.g - 0.5;
  #ifndef DETALLE_LIGERO
    vec4 b = texture2D( tDetalle, GIRA_D * m / 6.7 );
    r = r * 0.8 + ( b.g - 0.5 ) * 0.6;
    col *= 1.0 + 0.7 * ( texture2D( tDetalle, m / 2.9 ).a - 0.5 );      // matas y huecos
  #endif
  col *= mix( vec3( 0.68, 0.8, 0.66 ), vec3( 1.12, 1.12, 1.0 ), smoothstep( -0.28, 0.3, r ) );   // húmedo y oscuro ↔ seco y claro
}
`;

// Bordillo de hormigón prefabricado: 2 × 0,5 m, una junta por metro, base sucia y canto gastado.
// img = foto de hormigón (o null: se dibuja). Abajo del lienzo (v = 0) está el pie del bordillo.
export function lienzoBordillo(img, rng = azar(5)) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 256; const x = c.getContext('2d');
  if (img) x.drawImage(img, 0, 300, 1024, 256, 0, 0, 1024, 256); else { x.fillStyle = '#a8a69e'; x.fillRect(0, 0, 1024, 256); }
  for (let i = 0; i < 2; i++) {
    x.fillStyle = `rgba(${rng() < 0.5 ? '255,250,240' : '30,28,24'},${0.05 + rng() * 0.08})`; x.fillRect(i * 512, 0, 512, 256);
    for (let k = 0; k < 7; k++) { // chorretones y manchas
      const px = i * 512 + 30 + rng() * 450, py = rng() * 256, r = 12 + rng() * 42, g = x.createRadialGradient(px, py, 0, px, py, r), v = rng() < 0.7 ? '50,46,38' : '230,226,214';
      g.addColorStop(0, `rgba(${v},${0.1 + rng() * 0.14})`); g.addColorStop(1, `rgba(${v},0)`); x.fillStyle = g; x.fillRect(px - r, py - r, r * 2, r * 2);
    }
  }
  for (let i = 0; i < 2600; i++) { x.fillStyle = rng() < 0.6 ? `rgba(40,38,32,${rng() * 0.35})` : `rgba(255,252,240,${rng() * 0.3})`; const s = 1 + rng() * 2; x.fillRect(rng() * 1024, rng() * 256, s, s); }
  const pie = x.createLinearGradient(0, 256, 0, 196); pie.addColorStop(0, 'rgba(34,31,26,0.72)'); pie.addColorStop(1, 'rgba(34,31,26,0)'); x.fillStyle = pie; x.fillRect(0, 196, 1024, 60);   // suciedad del pie
  x.fillStyle = 'rgba(255,252,242,0.16)'; x.fillRect(0, 168, 1024, 14);                                                                                                                       // canto pulido
  for (const j of [0, 512, 1024]) {
    x.fillStyle = 'rgba(28,26,22,0.85)'; x.fillRect(j - 4, 0, 8, 256);
    x.fillStyle = 'rgba(28,26,22,0.25)'; x.fillRect(j - 10, 0, 20, 256); x.fillStyle = 'rgba(255,255,255,0.14)'; x.fillRect(j + 4, 0, 3, 256);
  }
  return c;
}

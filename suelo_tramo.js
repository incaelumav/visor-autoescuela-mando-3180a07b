// suelo_tramo.js — el suelo de los tramos de carretera (escenas con esc.via): calzada, arcenes, líneas, mediana, ramales,
// cunetas, señales, hitos, barreras, terreno y árboles. Hermano de suelo.js (glorietas y cruces): devuelve lo mismo.
//
//   import { creaSueloTramo } from './suelo_tramo.js?v=20f5df1032';
//   const s = creaSueloTramo(geomTramo(esc.via), renderer, { calidad: 'alta' });     // g = geomTramo() de ./tramos.js
//   escena.add(s.grupo);  await s.listo;  s.ponAmbiente('noche');  s.libera();
//
// Cómo está hecho (un tramo mide más de dos kilómetros: no vale pintarlo todo en una imagen como la glorieta):
//  · el asfalto y todo lo demás son cintas que siguen el eje de la vía (u = metros a lo largo, lat = metros a la izquierda);
//  · las marcas viales son geometría (cada trazo, un rectángulo a 4 mm del asfalto): quedan afiladas a cualquier distancia;
//  · el desgaste (rodadas, goteo de aceite, arcén más claro) es una imagen pequeña que se repite cada 96 m a lo largo;
//  · el terreno es una malla aparte: llano junto a la vía (la carretera va 24 cm por encima, con berma y cuneta) y con lomas
//    a partir de 330 m; los últimos metros de carretera se meten en la loma del fondo para que no se vea dónde acaba.
// Lo que NO hace: el cambio de rasante y las cuestas (via.pendiente) se dibujan llanos (el visor pone los vehículos a altura 0);
// solo llevan su señal y, el rasante, su línea.
// Además de la vía: el puente de un carril (via.estrecho.puente: pretiles y río), la obra (via.obra: conos, vallas, zanja)
// y los semáforos de obra, que cambian con ponTiempo(t).
// Las señales están dibujadas aquí a mano (formas y colores del catálogo oficial); no salen de ningún otro programa.
//
// Las utilidades marcadas como «copia de suelo.js» son las mismas funciones de ese archivo, que no las exporta.
import * as THREE from 'three';
import { bandasTramo, marcasTramo } from './tramos.js?v=20f5df1032';
import { texturaDetalle, GLSL_DETALLE, lienzoBordillo } from './materiales_suelo.js?v=20f5df1032';
import { U_TECHO, GLSL_TECHO, techoDe } from './techo.js?v=20f5df1032';
import { planCiudad, montaCiudad } from './ciudad.js?v=20f5df1032';
import { atlasPlantas, textura, comun, bosque, siembra, modeloArbol, geoMata, sombreaHojas, materialSombraCopas } from './plantas.js?v=20f5df1032';
import { visteNieve } from './nieve.js?v=20f5df1032';
import { CAT, creaSenales, placasDe, esSenal } from './senales.js?v=20f5df1032';
import { alturaBorde } from './barreras.js?v=20f5df1032';
import { conViento, conNubes, latido } from './vida.js?v=20f5df1032';
import { montaOtraCalzada } from './otra_calzada.js?v=20f5df1032';      // coches al otro lado de la mediana
import { montaGente } from './gente_calle.js?v=20f5df1032';      // la gente de las aceras
import { montaPaisaje, uniformesCampo, queCampo, semillaDe, GLSL_CAMPO, CAMPO_VIVO } from './paisaje.js?v=20f5df1032';      // el campo con vida

const TAU = Math.PI * 2;
const LIENZO = 2048;        // lado del lienzo «plano» (userData.lienzo), el que usa el mando del móvil
const CAMPO = 2600;         // lado que cubre el mapa de parcelas
const PER = 96, LATM = 24;  // la imagen de desgaste cubre 96 m a lo largo (y se repite) y de −24 a +24 m de lado a lado
const ALTO_PINT = 0.004;    // la pintura va 4 mm por encima del asfalto
const BASE = -0.24;         // altura del terreno llano junto a la vía (la carretera va en un terraplén bajo)
const EXT = 260;            // metros de más que se dibujan de cada ramal, para que no se vea dónde se corta
const COL = { hierba: [84, 120, 56], asfalto: [60, 62, 66], marca: 'rgba(236,236,230,0.94)', amarillo: 'rgba(226,178,28,0.95)' };
const DIR = new URL('./texturas/', import.meta.url).href;
const lim = (x, a, b) => Math.max(a, Math.min(b, x));
const sstep = x => { x = lim(x, 0, 1); return x * x * (3 - 2 * x); };
const suave = sstep;
const lienzoNuevo = (an, al) => { const c = document.createElement('canvas'); c.width = an; c.height = al; return c; };
const pausa = () => new Promise(r => setTimeout(r, 0));

// ---------- copia de suelo.js: utilidades ----------
// ---------- utilidades ----------
function azar(semilla) { // generador con semilla: el suelo sale siempre igual
  let t = semilla >>> 0;
  return () => { t += 0x6D2B79F5; let r = Math.imul(t ^ (t >>> 15), 1 | t); r ^= r + Math.imul(r ^ (r >>> 7), 61 | r); return ((r ^ (r >>> 14)) >>> 0) / 4294967296; };
}
// ruido de valor que casa por los bordes; valores en [0, 1]
function ruido(n, celdas, rng) {
  const v = new Float32Array(celdas * celdas); for (let i = 0; i < v.length; i++) v[i] = rng();
  const o = new Float32Array(n * n), k = celdas / n, s = t => t * t * (3 - 2 * t);
  for (let y = 0; y < n; y++) {
    const fy = y * k, y0 = Math.floor(fy), ty = s(fy - y0), y1 = (y0 + 1) % celdas;
    for (let x = 0; x < n; x++) {
      const fx = x * k, x0 = Math.floor(fx), tx = s(fx - x0), x1 = (x0 + 1) % celdas;
      const a = v[y0 * celdas + x0], b = v[y0 * celdas + x1], c = v[y1 * celdas + x0], d = v[y1 * celdas + x1];
      o[y * n + x] = a + (b - a) * tx + (c - a) * ty + (a - b - c + d) * tx * ty;
    }
  }
  return o;
}
// ---------- acumulador de geometría (para juntar muchas piezas en una sola malla) ----------
class Acu {
  constructor(conColor) { this.pos = []; this.nor = []; this.uv = []; this.idx = []; this.col = conColor ? [] : null; this.c = [1, 1, 1]; this.uvM = null; }
  get n() { return this.pos.length / 3; }
  v(x, y, z, nx, ny, nz, u, v) { this.pos.push(x, y, z); this.nor.push(nx, ny, nz); this.uv.push(u, v); if (this.col) this.col.push(this.c[0], this.c[1], this.c[2]); return this.pos.length / 3 - 1; }
  // cuadrilátero p0-p1-p2-p3 (en orden alrededor) con normal plana; doble = también la cara de atrás
  cuad(p0, p1, p2, p3, uvs, doble) {
    const ax = p1[0] - p0[0], ay = p1[1] - p0[1], az = p1[2] - p0[2], bx = p3[0] - p0[0], by = p3[1] - p0[1], bz = p3[2] - p0[2];
    let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx; const L = Math.hypot(nx, ny, nz) || 1; nx /= L; ny /= L; nz /= L;
    const u = uvs || [[0, 0], [1, 0], [1, 1], [0, 1]], P = [p0, p1, p2, p3];
    let i0 = this.n; for (let i = 0; i < 4; i++) this.v(P[i][0], P[i][1], P[i][2], nx, ny, nz, u[i][0], u[i][1]);
    this.idx.push(i0, i0 + 1, i0 + 2, i0, i0 + 2, i0 + 3);
    if (doble) { i0 = this.n; for (let i = 0; i < 4; i++) this.v(P[i][0], P[i][1], P[i][2], -nx, -ny, -nz, u[i][0], u[i][1]); this.idx.push(i0, i0 + 2, i0 + 1, i0, i0 + 3, i0 + 2); }
  }
  // añade una geometría de three (ya colocada con la matriz m); uvDe(u, v) → [u, v] por si hay que recolocar la textura
  suma(geo, m, uvDe) {
    if (m) geo.applyMatrix4(m);
    const P = geo.attributes.position, Nn = geo.attributes.normal, U = geo.attributes.uv, i0 = this.n;
    for (let i = 0; i < P.count; i++) {
      let u = U ? U.getX(i) : 0, v = U ? U.getY(i) : 0; if (uvDe) [u, v] = uvDe(u, v);
      this.v(P.getX(i), P.getY(i), P.getZ(i), Nn.getX(i), Nn.getY(i), Nn.getZ(i), u, v);
    }
    const ix = geo.index;
    if (ix) for (let i = 0; i < ix.count; i++) this.idx.push(i0 + ix.getX(i)); else for (let i = 0; i < P.count; i++) this.idx.push(i0 + i);
    geo.dispose();
  }
  // polígono llano (puntos [x, y] del plano de sim.js) a la altura y; la textura va en metros
  poligono(pts, y = 0) {
    const v = pts.map(p => new THREE.Vector2(p[0], p[1])), caras = THREE.ShapeUtils.triangulateShape(v, []), i0 = this.n;
    for (const p of v) this.v(p.x, y, -p.y, 0, 1, 0, p.x, p.y);
    for (const [a, b, c] of caras) {
      const s = (v[b].x - v[a].x) * (v[c].y - v[a].y) - (v[b].y - v[a].y) * (v[c].x - v[a].x);
      if (s > 0) this.idx.push(i0 + a, i0 + b, i0 + c); else this.idx.push(i0 + a, i0 + c, i0 + b);   // siempre mirando hacia arriba
    }
  }
  geo() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    if (this.col) g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    if (this.uvM) g.setAttribute('uvM', new THREE.Float32BufferAttribute(this.uvM, 2));
    g.setIndex(this.idx);
    return g;
  }
}
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const ARRIBA = V3(0, 1, 0);
// cilindro (o tronco de cono) entre dos puntos, metido en el acumulador; la textura va en metros a lo largo
function cil(A, a, b, r0, r1, seg = 8, tapas = false, vueltas = 1) {
  const d = new THREE.Vector3().subVectors(b, a), L = d.length();
  const m = new THREE.Matrix4().compose(new THREE.Vector3().addVectors(a, b).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(ARRIBA, d.normalize()), V3(1, 1, 1));
  A.suma(new THREE.CylinderGeometry(r1, r0, L, seg, 1, !tapas), m, (u, v) => [u * vueltas, v * L]);
}
function caja(A, x, y, z, sx, sy, sz, giroY = 0) {
  const m = new THREE.Matrix4().makeRotationY(giroY).setPosition(x, y, z);
  A.suma(new THREE.BoxGeometry(sx, sy, sz), m);
}
function lienzoDorso(c) { // la misma silueta en gris, para la cara de atrás
  const d = document.createElement('canvas'); d.width = c.width; d.height = c.height;
  const x = d.getContext('2d'); x.drawImage(c, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#8b9095'; x.fillRect(0, 0, d.width, d.height);
  return d;
}
// ---------- vegetación (árboles y matas: plantas.js) ----------
// Hierbajos: cuatro matas de hierba alta dibujadas a trazos (512 × 256, transparente). Devuelve los píxeles.
function atlasHierba(rng) {
  const W = 512, H = 256, c = lienzoNuevo(W, H), x = c.getContext('2d', { willReadFrequently: true });
  for (let m = 0; m < 4; m++) for (let i = 0; i < 80; i++) {
    const x0 = m * 128 + 64 + (rng() - 0.5) * 60, alto = 90 + rng() * 150, cae = (rng() - 0.5) * 90, x1 = Math.max(m * 128 + 5, Math.min(m * 128 + 123, x0 + cae)), an = 1.1 + rng() * 1.5, v = rng(), seca = rng() < 0.3;
    x.fillStyle = seca ? `rgb(${128 + v * 40 | 0},${118 + v * 34 | 0},${62 + v * 24 | 0})` : `rgb(${62 + v * 40 | 0},${88 + v * 40 | 0},${34 + v * 20 | 0})`;
    x.beginPath(); x.moveTo(x0 - an, H); x.quadraticCurveTo(x0 - an * 0.6 + cae * 0.2, H - alto * 0.6, x1, H - alto); x.quadraticCurveTo(x0 + an * 0.6 + cae * 0.2, H - alto * 0.6, x0 + an, H); x.fill();
  }
  const D = x.getImageData(0, 0, W, H).data;
  for (let i = 0; i < D.length; i += 4) { if (D[i + 3] < 24) { D[i] = 84; D[i + 1] = 104; D[i + 2] = 44; D[i + 3] = 0; } else D[i + 3] = Math.min(255, D[i + 3] * 2); }
  const datos = new Uint8Array(D.buffer.slice(0)); c.width = c.height = 0;
  return { datos, W, H };
}
// La textura de los hierbajos: se pinta una vez y vale para todas las escenas.
const hazHierba = anis => { const h = atlasHierba(azar(23)), t = new THREE.DataTexture(h.datos, h.W, h.H, THREE.RGBAFormat); t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = anis; t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; };
// ---------- copia de suelo.js: terreno ----------
// Terreno: de lejos la hierba repetida se funde con su color medio, y un mapa de parcelas le cambia el tono.
// «borde»: la misma hierba con el filo comido a mechones (atributo borde: 0 = tierra, 1 = hierba), para la tira que pisa la berma.
function sombreaTerreno(mat, U, ligero, borde) {
  mat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vUvW;' + (borde ? '\nattribute float borde;\nvarying float vBorde;' : ''))
      .replace('#include <uv_vertex>', '#include <uv_vertex>\nvUvW = uv;' + (borde ? '\nvBorde = borde;' : ''));
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform sampler2D tCampo;\nuniform sampler2D tDetalle;\nvarying vec2 vUvW;\n' + (borde ? 'varying float vBorde;\n' : '') + (ligero ? '#define DETALLE_LIGERO\n' : '') + GLSL_DETALLE + GLSL_CAMPO)
      .replace('#include <map_fragment>', `#include <map_fragment>
#ifdef USE_MAP
  vec3 mediaT = texture2D( map, vMapUv, 15.0 ).rgb;
  float lm = dot( mediaT, vec3( 0.3333 ) ) + 1e-4;
  float gran = dot( texture2D( map, vUvW * 0.0137 + 0.31, 2.0 ).rgb, vec3( 0.3333 ) ) / lm;
  float med = dot( texture2D( map, vUvW * 0.071 + 0.67, 1.0 ).rgb, vec3( 0.3333 ) ) / lm;
  diffuseColor.rgb = mix( diffuseColor.rgb, mediaT * diffuse, 0.8 * smoothstep( 30.0, 200.0, length( vViewPosition ) ) );
  float lejosT = smoothstep( 90.0, 420.0, length( vViewPosition ) );           // de lejos se quita lo que se repite: en las lomas se veía una cuadrícula
  diffuseColor.rgb *= clamp( 1.0 + 0.8 * ( gran - 1.0 ) + 0.4 * ( 1.0 - lejosT ) * ( med - 1.0 ), 0.8, 1.22 );
#else
  float lejosT = 0.0;
#endif
diffuseColor.rgb *= texture2D( tCampo, vUvW / ${CAMPO.toFixed(1)} + 0.5 ).rgb * 2.0;
vec3 sinDetalle = diffuseColor.rgb * vec3( 0.91, 0.97, 0.84 );
detalleCesped( diffuseColor.rgb, vUvW );
diffuseColor.rgb = mix( diffuseColor.rgb, sinDetalle, lejosT );${CAMPO_VIVO}` + (borde ? `
float mechon = ( texture2D( tDetalle, vUvW / 2.1 ).a - 0.5 ) * 1.5 + ( texture2D( tDetalle, vUvW / 7.3 ).g - 0.5 ) * 1.3, filo = 2.0 * vBorde - 1.0;
diffuseColor.a *= smoothstep( 0.44, 0.58, vBorde + mechon * ( 1.0 - filo * filo * filo * filo ) );` : ''));
  };
  mat.customProgramCacheKey = () => 'tramo-terreno-4' + (ligero ? 'l' : '') + (borde ? 'b' : '');
}

// ---------- sombreadores propios ----------
// Tierra de la berma: menos rojiza que la foto, con manchas de humedad y piedrecitas.
function sombreaGrava(mat, U) {
  mat.onBeforeCompile = sh => {
    sh.uniforms.tDetalle = U.tDetalle;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vUvW;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvUvW = uv;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform sampler2D tDetalle;\nvarying vec2 vUvW;')
      .replace('#include <map_fragment>', `#include <map_fragment>
float lumG = dot( diffuseColor.rgb, vec3( 0.3333 ) );
diffuseColor.rgb = mix( diffuseColor.rgb, lumG * vec3( 1.1, 1.0, 0.86 ), 0.6 );
diffuseColor.rgb *= ( 1.0 + 0.9 * ( texture2D( tDetalle, vUvW / 9.7 ).g - 0.5 ) ) * ( 1.0 + 0.9 * ( texture2D( tDetalle, vUvW / 2.2 ).r - 0.5 ) );`);
  };
  mat.customProgramCacheKey = () => 'tramo-grava';
}
// Asfalto: como el de suelo.js (manchas grandes que rompen la repetición, desgaste y el detalle de materiales_suelo.js:
// árido, manchas y grietas), pero sin máscara de marcas. «ligero» (calidad media) lee la textura de detalle la mitad de veces.
function sombreaAsfalto(mat, U, ligero) {
  mat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U, U_TECHO);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec2 uvM;\nvarying vec2 vUvM;\nvarying vec2 vUvW;')
      .replace('#include <uv_vertex>', '#include <uv_vertex>\nvUvM = uvM;\nvUvW = uv;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform sampler2D tDesgaste;\nuniform sampler2D tDetalle;\nuniform float uFrio;\nuniform float uHumedo;\nvarying vec2 vUvM;\nvarying vec2 vUvW;\n' + (ligero ? '#define DETALLE_LIGERO\n' : '') + GLSL_DETALLE + GLSL_TECHO)
      .replace('#include <map_fragment>', `#include <map_fragment>
vec4 dg = texture2D( tDesgaste, vUvM );
#ifdef USE_MAP
  float lm = dot( texture2D( map, vMapUv, 15.0 ).rgb, vec3( 0.3333 ) ) + 1e-4;
  float gran = dot( texture2D( map, vUvW * 0.0173 + 0.31, 3.0 ).rgb, vec3( 0.3333 ) ) / lm;
  float med = dot( texture2D( map, vUvW * 0.0619 + 0.67, 2.0 ).rgb, vec3( 0.3333 ) ) / lm;
  diffuseColor.rgb *= clamp( 1.0 + 0.6 * ( gran - 1.0 ) + 0.3 * ( med - 1.0 ), 0.86, 1.14 );
#endif
diffuseColor.rgb *= 1.0 + ( dg.r * 2.0 - 1.0 ) * 0.75;
float granoD, grietaD; detalleAsfalto( diffuseColor.rgb, vUvW, granoD, grietaD );
diffuseColor.rgb = mix( diffuseColor.rgb, dot( diffuseColor.rgb, vec3( 0.3333 ) ) * mix( vec3( 0.97, 1.0, 1.04 ), vec3( 0.82, 0.94, 1.13 ), uFrio ), 0.85 );      // la foto del asfalto tira a marrón
float humedoT = uHumedo * ( 1.0 - bajoTecho( cameraPosition - vViewPosition * mat3( viewMatrix ) ) );      // en el túnel, seco
diffuseColor.rgb *= 1.0 - 0.3 * humedoT;`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
roughnessFactor = clamp( roughnessFactor + ( dg.g - 0.5 ) * 0.9 + granoD * 0.2 - humedoT * 0.55, 0.07, 1.0 );`);
  };
  mat.customProgramCacheKey = () => 'tramo-asfalto-4b' + (ligero ? 'l' : '');
}
// Pintura: color liso por vértice; salta donde el árido del asfalto sobresale (se le pasa la misma textura del asfalto) y se
// desconcha a trozos (pinturaGastada de materiales_suelo.js; los uv del vértice van en metros del plano).
function sombreaPintura(mat, U, ligero) {
  mat.onBeforeCompile = sh => {
    sh.uniforms.uHumedo = U.uHumedo; sh.uniforms.tDetalle = U.tDetalle; Object.assign(sh.uniforms, U_TECHO);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vUvW;')
      .replace('#include <uv_vertex>', '#include <uv_vertex>\nvUvW = uv;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uHumedo;\nuniform sampler2D tDetalle;\nvarying vec2 vUvW;\n' + (ligero ? '#define DETALLE_LIGERO\n' : '') + GLSL_DETALLE + GLSL_TECHO)
      .replace('#include <map_fragment>', `float grano = 1.0;
#ifdef USE_MAP
  float lmP = dot( texture2D( map, vMapUv, 15.0 ).rgb, vec3( 0.3333 ) ) + 1e-4;
  grano = dot( texture2D( map, vMapUv ).rgb, vec3( 0.3333 ) ) / lmP;
#endif
float mk = ( 1.0 - 0.75 * smoothstep( 1.12, 1.6, grano ) ) * ( 1.0 - 0.3 * smoothstep( 0.86, 0.6, grano ) );
mk = pinturaGastada( mk, vUvW, 0.85 );
float aridoP = texture2D( tDetalle, vUvW / 1.43 ).r - 0.5;                // el mismo árido del asfalto, que asoma bajo la pintura
float humedoT = uHumedo * ( 1.0 - bajoTecho( cameraPosition - vViewPosition * mat3( viewMatrix ) ) );      // en el túnel, seco
diffuseColor.rgb *= ( 0.86 + 0.14 * grano ) * ( 1.0 + 0.3 * aridoP ) * ( 1.0 - 0.3 * humedoT );
diffuseColor.a *= mk;`);
  };
  mat.customProgramCacheKey = () => 'tramo-pintura-3' + (ligero ? 'l' : '');
}

// ---------- desgaste del asfalto ----------
// Imagen de 1024 × 512 que se repite a lo largo: r = brillo × 0,5; g = rugosidad (128 = igual); b = sin uso. Fila 0 = lat −24 m.
function pintaDesgaste(g, rng) {
  const W = 1024, H = 512, d = new Uint8Array(W * H * 4), n1 = ruido(256, 7, rng), n2 = ruido(256, 40, rng);
  const { w, lat0, n } = g, centros = [], juntas = [];
  for (let j = 0; j < n[0]; j++) centros.push(-(lat0 + w * (j + 0.5)));
  for (let j = 0; j < n[1]; j++) centros.push(lat0 + w * (j + 0.5));
  for (let j = 1; j < n[0]; j++) juntas.push(-(lat0 + w * j) - 0.35);
  for (let j = 1; j < n[1]; j++) juntas.push(lat0 + w * j + 0.35);
  const campana = (x, an) => Math.exp(-x * x / (an * an));
  for (let y = 0; y < H; y++) {
    const lat = (y + 0.5) / H * 2 * LATM - LATM, al = Math.abs(lat);
    let rodada = 0, aceite = 0, junta = 0;
    for (const c of centros) { rodada = Math.max(rodada, campana(Math.abs(lat - c) - 0.85, 0.3)); aceite = Math.max(aceite, campana(lat - c, 0.2)); }
    for (const c of juntas) junta = Math.max(junta, campana(lat - c, 0.05));
    const lado = lat < 0 ? 0 : 1, arcen = sstep((al - (lat0 + n[lado] * w)) / 0.6) + (g.auto ? sstep((lat0 - al) / 0.4) : 0);   // fuera de los carriles: sin rodadas, más claro
    for (let x = 0; x < W; x++) {
      const a = n1[(Math.floor(y / H * 128) % 256) * 256 + Math.floor(x / W * 256)], b = n2[(Math.floor(y / H * 128) % 256) * 256 + Math.floor(x / W * 256)], i = (y * W + x) * 4;
      d[i] = lim(128 + (a - 0.5) * 16 - 15 * rodada * (0.65 + 0.7 * a) - 8 * aceite * b + 10 * arcen - 10 * junta, 0, 255);
      d[i + 1] = lim(128 + (b - 0.5) * 12 - 26 * rodada - 12 * aceite + 12 * arcen, 0, 255);
      d[i + 2] = 255; d[i + 3] = 255;
    }
  }
  return { datos: d, W, H };
}

// ---------- señales (dibujos propios) ----------
// Cada señal se pinta en una casilla de 512 px. En discos, triángulos y cuadrados, 480 px son la placa entera.
// obra = true: señal de obras, con el fondo amarillo (las de peligro y la R-5).
function dibujaSenal(x, tipo, texto, obra) {
  const ROJO = '#d3161c', AZUL = '#0c4da2', NEGRO = '#141414', B = '#ffffff', FONDO = obra ? '#f5c400' : B;
  x.lineCap = 'butt'; x.lineJoin = 'miter';
  const tri = (R, cy, invertido, color, redondeo) => {           // triángulo equilátero de circunradio R con las esquinas redondeadas
    x.beginPath();
    for (let i = 0; i < 3; i++) { const an = (invertido ? Math.PI / 2 : -Math.PI / 2) + i * TAU / 3, X = 256 + R * Math.cos(an), Y = cy + R * Math.sin(an); i ? x.lineTo(X, Y) : x.moveTo(X, Y); }
    x.closePath(); x.fillStyle = x.strokeStyle = color; x.lineJoin = 'round'; x.lineWidth = redondeo * 2; x.fill(); x.stroke(); x.lineJoin = 'miter';
  };
  const circ = (r, color) => { x.fillStyle = color; x.beginPath(); x.arc(256, 256, r, 0, TAU); x.fill(); };
  const peligro = () => { const cy = 325.3; tri(245, cy, false, B, 16); tri(235, cy, false, ROJO, 14); tri(155, cy, false, FONDO, 5); };
  const disco = () => { circ(240, B); circ(231, ROJO); circ(184, FONDO); };
  const cuadro = () => { x.fillStyle = B; x.beginPath(); x.roundRect(16, 16, 480, 480, 38); x.fill(); x.fillStyle = AZUL; x.beginPath(); x.roundRect(27, 27, 458, 458, 28); x.fill(); };
  const flecha = (x0, y0, x1, y1, an, color) => {                // flecha recta
    const L = Math.hypot(x1 - x0, y1 - y0), ux = (x1 - x0) / L, uy = (y1 - y0) / L, c = an * 2.1, px = -uy, py = ux;
    x.fillStyle = color; x.beginPath();
    x.moveTo(x0 + px * an / 2, y0 + py * an / 2); x.lineTo(x1 - ux * c + px * an / 2, y1 - uy * c + py * an / 2); x.lineTo(x1 - ux * c + px * an * 1.3, y1 - uy * c + py * an * 1.3);
    x.lineTo(x1, y1); x.lineTo(x1 - ux * c - px * an * 1.3, y1 - uy * c - py * an * 1.3); x.lineTo(x1 - ux * c - px * an / 2, y1 - uy * c - py * an / 2); x.lineTo(x0 - px * an / 2, y0 - py * an / 2);
    x.closePath(); x.fill();
  };
  const coche = (cx, cy, s, color) => {                          // un turismo visto por detrás
    x.fillStyle = color;
    x.beginPath(); x.roundRect(cx - 50 * s, cy - 8 * s, 100 * s, 44 * s, 10 * s); x.fill();
    x.beginPath(); x.moveTo(cx - 38 * s, cy - 6 * s); x.lineTo(cx - 27 * s, cy - 44 * s); x.lineTo(cx + 27 * s, cy - 44 * s); x.lineTo(cx + 38 * s, cy - 6 * s); x.closePath(); x.fill();
    x.fillRect(cx - 46 * s, cy + 30 * s, 20 * s, 20 * s); x.fillRect(cx + 26 * s, cy + 30 * s, 20 * s, 20 * s);
    x.fillStyle = B; x.beginPath(); x.moveTo(cx - 28 * s, cy - 10 * s); x.lineTo(cx - 20 * s, cy - 36 * s); x.lineTo(cx + 20 * s, cy - 36 * s); x.lineTo(cx + 28 * s, cy - 10 * s); x.closePath(); x.fill();
  };
  const peaton = (cx, cy, s, color) => {                         // una persona andando
    x.strokeStyle = x.fillStyle = color; x.lineCap = 'round';
    x.beginPath(); x.arc(cx + 4 * s, cy - 62 * s, 11 * s, 0, TAU); x.fill();
    const raya = (a, b, c, d, an) => { x.lineWidth = an * s; x.beginPath(); x.moveTo(cx + a * s, cy + b * s); x.lineTo(cx + c * s, cy + d * s); x.stroke(); };
    raya(1, -44, -2, -6, 15); raya(1, -40, 22, -18, 8); raya(1, -40, -20, -22, 8); raya(-2, -6, 19, 36, 10); raya(-2, -6, -21, 36, 10);
    x.lineCap = 'butt';
  };
  const cifra = (t, y, alto, color) => { x.fillStyle = color; x.font = `bold ${alto}px Arial, Helvetica, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, 256, y); };
  if (tipo === 'R-301') { disco(); cifra(texto || '', 266, String(texto || '').length > 2 ? 176 : 216, NEGRO); }
  else if (tipo === 'R-305') { disco(); coche(190, 262, 1.05, ROJO); coche(322, 262, 1.05, NEGRO); }
  else if (tipo === 'R-502') {
    circ(240, B); x.strokeStyle = NEGRO; x.lineWidth = 9; x.beginPath(); x.arc(256, 256, 232, 0, TAU); x.stroke();
    coche(190, 262, 1.05, '#6b6f73'); coche(322, 262, 1.05, '#6b6f73');
    x.save(); x.beginPath(); x.arc(256, 256, 226, 0, TAU); x.clip(); x.translate(256, 256); x.rotate(-Math.PI / 4); x.fillStyle = NEGRO; for (let k = -2; k <= 2; k++) x.fillRect(-240, k * 13 - 3, 480, 6); x.restore();
  } else if (tipo === 'R-5') { disco(); flecha(194, 150, 194, 372, 34, NEGRO); flecha(318, 372, 318, 150, 26, ROJO); }
  else if (tipo === 'R-6') { cuadro(); flecha(318, 400, 318, 106, 46, B); flecha(190, 150, 190, 372, 26, ROJO); }
  else if (tipo === 'R-1') { const cy = 186.7; tri(245, cy, true, B, 16); tri(235, cy, true, ROJO, 14); tri(139, cy, true, B, 5); }
  else if (tipo === 'P-13a' || tipo === 'P-13b') {               // curva peligrosa: flecha que se tuerce (a = hacia la derecha)
    peligro(); x.save(); if (tipo === 'P-13b') { x.translate(512, 0); x.scale(-1, 1); }
    x.strokeStyle = x.fillStyle = NEGRO; x.lineWidth = 22; x.beginPath(); x.moveTo(226, 402); x.lineTo(226, 352); x.quadraticCurveTo(226, 300, 270, 290); x.stroke();
    x.beginPath(); x.moveTo(262, 262); x.lineTo(312, 284); x.lineTo(268, 318); x.closePath(); x.fill(); x.restore();
  } else if (tipo === 'P-17' || tipo === 'P-17a' || tipo === 'P-17b') {   // estrechamiento: los dos bordes (o uno) se cierran hacia delante
    peligro(); x.strokeStyle = NEGRO; x.lineWidth = 16; x.lineJoin = 'round';
    const borde = (sg, cierra) => { const x0 = 256 + sg * 44, x1 = 256 + sg * (cierra ? 20 : 44); x.beginPath(); x.moveTo(x0, 402); x.lineTo(x0, 366); x.lineTo(x1, 322); x.lineTo(x1, 262); x.stroke(); };
    borde(-1, tipo !== 'P-17a'); borde(1, tipo !== 'P-17b'); x.lineJoin = 'miter';
  } else if (tipo === 'P-16a' || tipo === 'P-16b') {               // pendiente fuerte: una cuña (a = bajada, cae hacia la derecha; b = subida) y el porcentaje
    peligro(); x.fillStyle = NEGRO; x.beginPath();
    if (tipo === 'P-16a') { x.moveTo(178, 398); x.lineTo(336, 398); x.lineTo(178, 322); } else { x.moveTo(176, 398); x.lineTo(334, 398); x.lineTo(334, 322); }
    x.closePath(); x.fill();
    if (texto) { x.font = 'bold 50px Arial, Helvetica, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(texto, tipo === 'P-16a' ? 276 : 236, 292); }
  } else if (tipo === 'P-18') {                                    // obras: una persona con una pala junto a un montón de tierra
    peligro(); x.strokeStyle = x.fillStyle = NEGRO; x.lineCap = 'round';
    x.beginPath(); x.ellipse(318, 400, 50, 30, 0, Math.PI, TAU); x.fill();
    x.beginPath(); x.arc(238, 262, 14, 0, TAU); x.fill();
    const raya = (a, b, c, d, an) => { x.lineWidth = an; x.beginPath(); x.moveTo(a, b); x.lineTo(c, d); x.stroke(); };
    raya(236, 286, 210, 338, 18); raya(210, 338, 190, 396, 12); raya(210, 338, 236, 396, 12); raya(238, 292, 272, 322, 9); raya(252, 296, 304, 376, 7);
    x.beginPath(); x.moveTo(294, 366); x.lineTo(318, 372); x.lineTo(306, 394); x.closePath(); x.fill();
    x.lineCap = 'butt';
  } else if (tipo === 'S-51') {                                    // carril reservado para autobuses: a la derecha el carril bus; a la izquierda, el de los demás
    cuadro(); x.fillStyle = B; x.fillRect(250, 96, 12, 320);
    flecha(150, 410, 150, 110, 40, B);
    x.beginPath(); x.roundRect(292, 110, 150, 190, 20); x.fill(); x.fillRect(306, 300, 30, 22); x.fillRect(398, 300, 30, 22);
    x.fillStyle = AZUL; x.beginPath(); x.roundRect(308, 130, 118, 76, 8); x.fill(); x.beginPath(); x.arc(320, 262, 11, 0, TAU); x.arc(414, 262, 11, 0, TAU); x.fill();
    x.fillStyle = B; x.font = 'bold 74px Arial, Helvetica, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('BUS', 367, 376);
  } else if (tipo === 'P-20' || tipo === 'P-20a') { peligro(); peaton(256, 338, 1.0, NEGRO); x.fillStyle = NEGRO; for (let k = -2; k <= 2; k++) x.fillRect(250 + k * 30, 384, 14, 16); }
  else if (tipo === 'P-29') {                                    // viento transversal: una manga de viento
    peligro(); x.strokeStyle = x.fillStyle = NEGRO; x.lineWidth = 10; x.beginPath(); x.moveTo(204, 402); x.lineTo(204, 288); x.stroke();
    x.beginPath(); x.moveTo(204, 282); x.lineTo(316, 300); x.lineTo(316, 326); x.lineTo(204, 338); x.closePath(); x.fill();
    x.fillStyle = B; x.fillRect(236, 280, 14, 62); x.fillRect(278, 286, 14, 50);
  } else if (tipo === 'P-19') {                                    // pavimento deslizante: un coche visto por detrás, torcido, y las dos huellas que deja al patinar
    peligro(); x.save(); x.translate(254, 282); x.rotate(0.5); coche(0, 0, 0.95, NEGRO); x.restore();
    x.strokeStyle = NEGRO; x.lineWidth = 9; x.lineJoin = 'round';
    x.beginPath(); x.moveTo(190, 312); x.bezierCurveTo(168, 322, 222, 340, 214, 366); x.quadraticCurveTo(212, 378, 196, 378); x.lineTo(160, 378); x.stroke();
    x.beginPath(); x.moveTo(222, 338); x.bezierCurveTo(262, 326, 262, 352, 292, 362); x.quadraticCurveTo(302, 366, 300, 388); x.stroke(); x.lineJoin = 'miter';
  } else if (tipo === 'P-23' || tipo === 'P-24') {                 // paso de animales: domésticos o ganado (una vaca) y en libertad (un ciervo que salta); los dos miran a la izquierda
    peligro(); x.fillStyle = NEGRO;
    const silueta = (pts, ox, oy, k, X0, Y0) => { x.beginPath(); pts.forEach(([X, Y], i) => { const a = ox + (X - X0) * k, b = oy + (Y - Y0) * k; i ? x.lineTo(a, b) : x.moveTo(a, b); }); x.closePath(); x.fill(); };
    if (tipo === 'P-23') silueta([[397, 657], [402, 668], [409, 669], [413, 656], [417, 671], [438, 679], [470, 686], [548, 685], [562, 683], [566, 696], [570, 730], [573, 745], [567, 752], [563, 742], [561, 755], [556, 772], [553, 785], [536, 785], [538, 768], [531, 758], [524, 764], [515, 758], [512, 750], [468, 750], [464, 762], [466, 785], [446, 785], [444, 752], [436, 738], [428, 718], [418, 712], [401, 713], [393, 706], [396, 694], [399, 684], [398, 672]], 186, 296, 0.8, 393, 655);
    else {
      silueta([[470, 598], [457, 592], [444, 588], [428, 590], [410, 593], [408, 601], [420, 611], [427, 626], [432, 646], [430, 672], [388, 677], [385, 684], [392, 694], [406, 699], [412, 716], [431, 722], [429, 707], [417, 701], [442, 700], [490, 712], [503, 720], [520, 735], [540, 747], [558, 772], [574, 789], [580, 776], [569, 764], [556, 738], [546, 714], [552, 700], [544, 682], [500, 668], [472, 652], [462, 628], [462, 606]], 195, 254, 0.62, 385, 555);
      silueta([[462, 596], [459, 566], [466, 561], [476, 574], [489, 567], [495, 555], [493, 588], [480, 592], [470, 598]], 195, 254, 0.62, 385, 555);
    }
  } else if (tipo === 'P-50') { peligro(); x.fillStyle = NEGRO; x.beginPath(); x.roundRect(244, 256, 24, 96, 8); x.fill(); x.beginPath(); x.arc(256, 384, 14, 0, TAU); x.fill(); }
  else if (tipo === 'S-13') { cuadro(); x.fillStyle = B; x.beginPath(); x.moveTo(256, 84); x.lineTo(424, 410); x.lineTo(88, 410); x.closePath(); x.fill(); peaton(256, 318, 1.25, NEGRO); x.fillStyle = NEGRO; for (let k = -3; k <= 3; k++) x.fillRect(246 + k * 34, 372, 18, 24); }
  else if (tipo === 'S-19') {                                    // parada de autobuses
    cuadro(); x.fillStyle = B; x.beginPath(); x.roundRect(96, 96, 320, 320, 20); x.fill();
    x.fillStyle = NEGRO; x.beginPath(); x.roundRect(168, 150, 176, 200, 22); x.fill(); x.fillRect(184, 350, 34, 26); x.fillRect(294, 350, 34, 26);
    x.fillStyle = B; x.beginPath(); x.roundRect(186, 172, 140, 84, 8); x.fill(); x.beginPath(); x.arc(200, 306, 12, 0, TAU); x.arc(312, 306, 12, 0, TAU); x.fill();
  } else if (tipo === 'salida') {                                // cartel de salida (casilla doble: 1024 × 512)
    x.fillStyle = B; x.beginPath(); x.roundRect(8, 8, 1008, 496, 44); x.fill(); x.fillStyle = '#0b3c86'; x.beginPath(); x.roundRect(24, 24, 976, 464, 32); x.fill();
    flecha(120, 400, 330, 130, 52, B);
    x.fillStyle = B; x.font = 'bold 170px Arial, Helvetica, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(texto || 'Salida', 680, 268);
  } else if (tipo === 'cartel') {                                // cartel de texto, sin dibujo oficial (casilla doble: 1024 × 512); las líneas van separadas por «|»
    x.fillStyle = NEGRO; x.beginPath(); x.roundRect(8, 8, 1008, 496, 40); x.fill(); x.fillStyle = B; x.beginPath(); x.roundRect(22, 22, 980, 468, 28); x.fill();
    const lineas = String(texto || '').split('|'); let alto = 150;
    const cabe = () => lineas.every((l, i) => { x.font = `bold ${i ? alto * 0.72 : alto}px Arial, Helvetica, sans-serif`; return x.measureText(l).width < 900; });
    while (alto > 40 && (!cabe() || alto * (1 + 0.86 * (lineas.length - 1)) > 420)) alto -= 6;
    x.fillStyle = NEGRO; x.textAlign = 'center'; x.textBaseline = 'middle';
    const paso = alto * 0.92, y0 = 256 - paso * (lineas.length - 1) / 2;
    lineas.forEach((l, i) => { x.font = `bold ${i ? alto * 0.72 : alto}px Arial, Helvetica, sans-serif`; x.fillText(l, 512, y0 + i * paso + (i ? alto * 0.06 : 0)); });
  } else if (tipo === 'panel') {                                 // panel direccional (casilla doble, mitad de arriba): galones blancos sobre azul, hacia la derecha
    x.fillStyle = B; x.fillRect(0, 0, 1024, 256); x.fillStyle = '#0b3c86'; x.fillRect(10, 10, 1004, 236); x.fillStyle = B;
    for (let k = 0; k < 4; k++) { const x0 = 95 + k * 225; x.beginPath(); x.moveTo(x0, 30); x.lineTo(x0 + 95, 30); x.lineTo(x0 + 190, 128); x.lineTo(x0 + 95, 226); x.lineTo(x0, 226); x.lineTo(x0 + 95, 128); x.closePath(); x.fill(); }
  } else if (tipo === 'cartela') {                               // panel complementario con texto, debajo de otra señal
    x.fillStyle = NEGRO; x.beginPath(); x.roundRect(16, 156, 480, 200, 18); x.fill(); x.fillStyle = B; x.beginPath(); x.roundRect(24, 164, 464, 184, 12); x.fill();
    let alto = 92; x.font = `bold ${alto}px Arial, Helvetica, sans-serif`; while (alto > 30 && x.measureText(texto).width > 430) { alto -= 4; x.font = `bold ${alto}px Arial, Helvetica, sans-serif`; }
    x.fillStyle = NEGRO; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(texto, 256, 258);
  } else { circ(240, B); x.strokeStyle = NEGRO; x.lineWidth = 9; x.beginPath(); x.arc(256, 256, 232, 0, TAU); x.stroke(); cifra(String(tipo), 262, 96, NEGRO); }
}

// ---------- parcelas del campo (tinte que multiplica a la hierba; 128 = igual). Cubre CAMPO metros de lado ----------
function pintaCampo(S, rng, eje) {
  const c = lienzoNuevo(S, S), x = c.getContext('2d'), k = S / CAMPO;
  x.fillStyle = 'rgb(128,128,128)'; x.fillRect(0, 0, S, S);
  const tintes = [[156, 150, 104], [108, 142, 90], [140, 122, 102], [128, 130, 120], [166, 158, 112], [116, 136, 98], [150, 138, 100], [100, 128, 84]];
  x.save(); x.translate(S / 2, S / 2); x.rotate(0.23);
  const parte = (x0, y0, x1, y1, n) => {
    const an = x1 - x0, al = y1 - y0;
    if (n === 0 || (Math.max(an, al) < 150 * k && rng() < 0.5)) {
      const t = tintes[rng() * tintes.length | 0], f = 0.92 + rng() * 0.16;
      x.fillStyle = `rgb(${t[0] * f | 0},${t[1] * f | 0},${t[2] * f | 0})`; x.fillRect(x0, y0, an, al);
      x.strokeStyle = 'rgba(92,104,76,0.8)'; x.lineWidth = 1.2; x.strokeRect(x0, y0, an, al);
      return;
    }
    const f = 0.35 + rng() * 0.3;
    if (an > al) { parte(x0, y0, x0 + an * f, y1, n - 1); parte(x0 + an * f, y0, x1, y1, n - 1); } else { parte(x0, y0, x1, y0 + al * f, n - 1); parte(x0, y0 + al * f, x1, y1, n - 1); }
  };
  parte(-S * 0.75, -S * 0.75, S * 0.75, S * 0.75, 7);
  x.restore();
  const n = 128, m = ruido(n, 9, rng), cr = lienzoNuevo(n, n), xr = cr.getContext('2d'), im = xr.createImageData(n, n);
  for (let i = 0; i < n * n; i++) { const v = 90 + m[i] * 76; im.data[i * 4] = v; im.data[i * 4 + 1] = v + 4; im.data[i * 4 + 2] = v - 6; im.data[i * 4 + 3] = 90; }
  xr.putImageData(im, 0, 0); x.imageSmoothingQuality = 'high'; x.drawImage(cr, 0, 0, S, S);
  // a los lados de la carretera, hierba de cuneta sin parcelar
  x.strokeStyle = 'rgba(126,130,112,0.3)'; x.lineCap = 'butt'; x.lineJoin = 'round';
  for (const an of [110, 84, 60, 42]) { x.lineWidth = an * k; x.beginPath(); eje.forEach((p, i) => { const X = S / 2 + p[0] * k, Y = S / 2 - p[1] * k; i ? x.lineTo(X, Y) : x.moveTo(X, Y); }); x.stroke(); }
  cr.width = cr.height = 0;
  return c;
}

// ---------- lo que se exporta ----------
// g = geomTramo(esc.via) de ./tramos.js (o geomDe(esc) de sim.js cuando esté enchufado). Devuelve { grupo, libera, ponAmbiente, ponTiempo, listo },
// igual que creaSuelo de suelo.js:
//  · op.calidad: 'alta' (por defecto) o 'media' (texturas más pequeñas, menos árboles y menos tramo dibujado fino);
//  · ponAmbiente('dia' | 'noche' | 'niebla'): de noche enciende la lente de las farolas; con niebla (o si la vía dice firme mojado) moja el asfalto;
//  · ponTiempo(t): pone los semáforos de obra (via.obra.semaforo) como están en el segundo t; sin obra con semáforo no hace nada;
//  · listo: promesa que se cumple cuando han llegado las texturas y los árboles. El suelo se puede usar desde el primer momento.
// grupo.userData: isletas ([]), farolas (dónde está cada foco), semaforos ([]), info (lado y ppm del lienzo, tipo: 'tramo', clase…)
// y lienzo (canvas de 2048 px con colores lisos, norte arriba y centrado en el origen; se pinta la primera vez que se pide).
export function creaSueloTramo(g, renderer, op = {}) {
  const alta = op.calidad !== 'media';
  const { L, w, lat0, n, auto, urb } = g;
  const grupo = new THREE.Group(); grupo.name = 'suelo-tramo';
  const texturas = [], lienzos = [], blancos = [];
  const anisMax = renderer?.capabilities?.getMaxAnisotropy ? renderer.capabilities.getMaxAnisotropy() : 8, anis = Math.min(anisMax, alta ? 16 : 4);
  const rng = azar(11 + g.N * 7 + (auto ? 100 : 0) + Math.round(g.vista));
  let liberado = false;
  const guarda = t => { texturas.push(t); return t; };
  const texLienzo = (lienzo, repite) => {
    const t = new THREE.CanvasTexture(lienzo); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = anis;
    if (repite) t.wrapS = t.wrapT = THREE.RepeatWrapping;
    if (!lienzos.includes(lienzo)) lienzos.push(lienzo);
    return guarda(t);
  };
  const texDatos = (datos, an, al, formato, srgb) => {
    const t = new THREE.DataTexture(datos, an, al, formato, THREE.UnsignedByteType);
    t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = anis; t.unpackAlignment = 1;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.needsUpdate = true;
    return guarda(t);
  };
  const std = p => new THREE.MeshStandardMaterial({ metalness: 0, roughness: 1, ...p });
  const malla = (geo, mat, nombre, sombra, recibe = true) => { const m = new THREE.Mesh(geo, mat); m.name = nombre; m.receiveShadow = recibe; m.castShadow = !!sombra; grupo.add(m); return m; };

  // --- materiales (con colores lisos hasta que llegan las texturas) ---
  const humedoBase = g.firme === 'mojado' ? 0.45 : g.firme === 'nieve' || g.firme === 'hielo' ? 0.3 : 0;
  const U = { tDesgaste: { value: texDatos(new Uint8Array([128, 128, 255, 255]), 1, 1, THREE.RGBAFormat) }, uHumedo: { value: humedoBase }, uFrio: { value: 1 } };
  const tDetalle = { value: comun('detalle' + alta + anis, () => texturaDetalle(alta ? 1024 : 512, anis)) }; U.tDetalle = tDetalle;      // una sola textura de detalle para asfalto, pintura y terreno, la misma en todas las escenas
  const campo = queCampo(semillaDe(JSON.stringify((op.esc && op.esc.via) || g.clase)), op.esc || {}), UC = uniformesCampo(campo);      // qué paisaje y qué época le tocan a esta carretera
  const UT = { ...UC, tDetalle, tCampo: { value: texDatos(new Uint8Array([128, 128, 128, 255]), 1, 1, THREE.RGBAFormat) } };
  const M = {
    asfalto: std({ color: 0x5b5b5c, roughness: 0.9 }),
    pintura: std({ color: 0xffffff, vertexColors: true, roughness: 0.62, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
    bici: std({ color: 0x8a3b30, roughness: 0.88, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }),
    terreno: std({ color: 0x6d7244 }),
    hierbaBorde: std({ color: 0x6d7244, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }),   // hierba que se mete en la berma
    bordillo: std({ color: 0xa9a8a0, roughness: 0.86 }),
    adoquin: std({ color: 0x8c8780, roughness: 0.9 }),
    grava: std({ color: 0x8b8370 }),
    metal: std({ color: 0x9a9fa3, roughness: 0.5, metalness: 0.6 }),
    farola: std({ vertexColors: true, roughness: 0.45, metalness: 0.8 }),
    lente: std({ color: 0xdfe3e6, roughness: 0.25, emissive: 0xffe2b0, emissiveIntensity: 0 }),
    plastico: std({ vertexColors: true, roughness: 0.6 }),                                   // hitos de arista y de vértice, conos y vallas de obra
    agua: std({ color: 0x3f6f8a, roughness: 0.16, metalness: 0.1 }),                         // el río de debajo del puente
    placa: std({ roughness: 0.42, alphaTest: 0.5 }),
    dorso: std({ roughness: 0.5, metalness: 0.6, alphaTest: 0.5 }),
    corteza: std({ color: 0x5c4a38 }),
    hojas: std({ color: 0xffffff, vertexColors: true, roughness: 0.72, side: THREE.DoubleSide, alphaTest: 0.4 }),
    cartel: std({ color: 0xffffff, alphaTest: 0.5, vertexColors: true }),
    hierbajo: std({ color: 0xffffff, alphaTest: 0.4, transparent: true, forceSinglePass: true }),      // con los transparentes: así la oclusión (oclusion.js) no hace una mancha oscura de cada mata
  };
  sombreaAsfalto(M.asfalto, U, !alta); sombreaPintura(M.pintura, U, !alta); sombreaTerreno(M.terreno, UT, !alta); sombreaTerreno(M.hierbaBorde, UT, !alta, true); sombreaGrava(M.grava, UT); sombreaHojas(M.hojas); M.sombraCopas = materialSombraCopas();
  conNubes(conViento(M.hojas, 0.05, 6)); conViento(M.hierbajo, 0.13); conNubes(M.cartel);
  { const s = campo.Q.seco; M.hierbajo.color.setRGB(1 + 0.62 * s, 1 + 0.2 * s, 1 - 0.1 * s); }

  // hormigón prefabricado con sus juntas (el de los bordillos de suelo.js): solo si hay aceras o algún muro
  if (urb || g.obstaculos.some(o => o.tipo === 'muro')) { M.bordillo.map = texLienzo(lienzoBordillo(null, azar(5)), true); M.bordillo.color.set(0xffffff); }

  // --- por dónde va cada cosa ---
  const CI = op.ciudad === false ? null : planCiudad(g, op.esc);        // en calle recta, la ciudad de ciudad.js en vez del campo; null fuera de poblado
  const LV = L + 160;                                    // hasta dónde se dibuja la vía: los últimos 160 m se meten en la loma del fondo
  const CERCA = alta ? 420 : 280;                        // hasta aquí, estaciones cada 2 m; más lejos, cada 8 m (salvo en las curvas)
  const enCurva = u => g.curvas.some(q => u > q.u0 - 12 && u < q.u1 + 12);
  // ramales (carriles de aceleración y deceleración): se dibujan EXT metros más allá de donde acaba su recorrido
  const ramales = g.ramales.map(r => {
    const e = r.e, acel = e.tipo === 'acel', uN = acel ? e.u0 : e.u1;                         // uN = la nariz
    return {
      e, acel, uN, r, u0: acel ? Math.max(-LV, r.u0 - (e.tope ? 0 : EXT)) : r.u0, u1: acel ? r.u1 : Math.min(LV, r.u1 + (e.tope ? 0 : EXT)),
      fuera: u => g.derExtra(e, u) + e.w / 2 + 1 + 1.5 * (1 - sstep(Math.abs(u - uN) / 40)),   // borde de fuera del asfalto del ramal (metros a la derecha del eje)
      dentro: u => Math.max(g.derExtra(e, u) - e.w / 2 - 0.6, g.bordeDer(u, 1) - 0.1),         // borde de dentro
      // dónde empieza la tierra entre la vía y el ramal: hasta que se han separado 2 m todo es asfalto (ahí va el cebreado)
      tierra(u) { const a = g.pavDer(u, 1), hueco = this.dentro(u) - a; return hueco <= 0 ? a : a + hueco * sstep((hueco - 2) / 1.2); },
    };
  });
  // carril de frenado de emergencia (g.frenado, malestado_sim.js): el asfalto acaba donde empieza la grava, que la pone piezas_malestado.js encima de la tierra;
  // detrás del lecho, el borde vuelve poco a poco al de la carretera
  const FR = g.frenado;
  for (const r of ramales) if (FR && r.e === FR.e) {
    const f0 = r.fuera, t0 = r.tierra; r.borde = r.dentro; const tapa = u => sstep((u - FR.b - 8) / 40); r.frenado = true; r.u1 = Math.min(LV, FR.b + 50);
    r.fuera = u => { const a = g.pavDer(u, 1), q = Math.min(u, FR.b + 4); return a + (f0(q) + (u > FR.a ? 0.8 : 0) - a) * (1 - tapa(u)); };
    r.tierra = u => (u <= FR.a + 0.05 ? t0.call(r, u) : r.fuera(u));
  }
  // borde de fuera de todo lo pavimentado, a la derecha de cada sentido (s = 1: lado de lat negativa; s = −1: el otro)
  const fuera = (u, s) => {
    let f = g.pavDer(u, s) + g.acera;
    if (s > 0) for (const r of ramales) if (u >= r.u0 && u <= r.u1) f = Math.max(f, r.fuera(u));
    return f;
  };
  // estaciones a lo largo
  const UG = [];
  {
    const tope = 2 * Math.ceil(LV / 2), nudos = [-L, L, -LV, LV];
    for (let u = -tope; u <= tope; u += 2) if (u % 8 === 0 || Math.abs(u) < CERCA || enCurva(u) || enCurva(u + 6) || enCurva(u - 6)) UG.push(u);
    for (const e of g.extras) nudos.push(e.u0, e.u1, e.u0 - e.cuna, e.u1 + e.cuna);
    for (const r of ramales) nudos.push(r.u0, r.u1, r.r.u0, r.r.u1);
    if (FR) nudos.push(FR.a, FR.a + 0.4, FR.b);
    if (g.pierde) nudos.push(g.pierde.u0, g.pierde.u0 + g.pierde.cuna);
    if (g.estrecho) nudos.push(g.estrecho.u0 - g.estrecho.trans, g.estrecho.u0, g.estrecho.u1, g.estrecho.u1 + g.estrecho.trans);
    if (g.obra) nudos.push(g.obra.u0 - g.obra.trans, g.obra.u0, g.obra.u1, g.obra.u1 + g.obra.trans);
    for (const u of nudos) if (Math.abs(u) <= LV && !UG.some(v => Math.abs(v - u) < 0.05)) UG.push(u);
    UG.sort((a, b) => a - b);
  }
  // viaducto (via.hondo) y sitio que rellena la escena (via.hueco): ahí no hay berma ni cuneta
  const HO = g.hondo, HU = g.hueco, corta = s => { const q = HO || (HU && (HU.s ?? 1) === s && HU); return q ? [[-LV, q.u0], [q.u1, LV]] : [[-LV, LV]]; };
  const est = (a, b) => [a, ...UG.filter(u => u > a + 0.05 && u < b - 0.05), b];
  const P = (u, lat, h = 0) => { const p = g.xy(u, lat); return [p[0], h, -p[1]]; };
  // malla en rejilla: por cada estación, una fila de puntos [lat, alto] con lat de menor a mayor; la textura va en metros del plano
  const rejilla = (A, us, fila) => {
    const i0 = A.n; let m = 0;
    us.forEach((u, i) => {
      const F = fila(u); m = F.length;
      for (const [lat, h] of F) { const p = g.xy(u, lat); A.v(p[0], h, -p[1], 0, 1, 0, p[0], p[1]); if (A.uvM) A.uvM.push(u / PER, (lat + LATM) / (2 * LATM)); }
      if (i) for (let k = 0; k < m - 1; k++) { const a = i0 + (i - 1) * m + k, b = a + m; A.idx.push(a, b, b + 1, a, b + 1, a + 1); }
    });
  };
  const conNormales = geo => { geo.computeVertexNormals(); return geo; };

  // taludes: donde una curva no deja ver (curva.vision), el lado de dentro lleva un desmonte de 2,6 m con arbolado encima
  const taludes = g.curvas.filter(q => q.vision).map(q => ({ u0: q.u0, u1: q.u1, s: q.lado === 'izq' ? -1 : 1, H: 2.6 }));
  const altoTalud = (u, s) => { let h = 0; for (const t of taludes) if (t.s === s) h = Math.max(h, t.H * sstep((u - t.u0 + 20) / 30) * sstep((t.u1 + 20 - u) / 30)); return h; };
  // perfil de la franja de fuera: berma, cuneta y bajada hasta meterse bajo el terreno (d = metros desde el borde de lo pavimentado)
  const PD = [0, 1.2, 2.6, 4, 6.5, 11, 16, 22], PH = [0, -0.05, -0.22, -0.21, -0.32, -0.34, -0.35, -0.38], PB = [0, 0, 0, 0.3, 1, 1, 0.85, 0];
  const hAcera = g.acera > 0 ? 0.14 : 0;
  const altoFranjaK = (u, s, k, hT = altoTalud(u, s)) => PH[k] + (hT > 0 ? (hT + 0.34) * PB[k] : 0) + hAcera * (1 - lim(PD[k] / 2.6, 0, 1));
  const altoFranja = (u, s, d) => {                      // altura del suelo a d metros del borde pavimentado (para plantar cosas)
    if (HO) return BASE - HO.baja(u);
    if (d >= PD[PD.length - 1]) return BASE;
    let k = 1; while (PD[k] < d) k++;
    const t = (d - PD[k - 1]) / (PD[k] - PD[k - 1]), hT = altoTalud(u, s);
    return Math.max(BASE, altoFranjaK(u, s, k - 1, hT) * (1 - t) + altoFranjaK(u, s, k, hT) * t);
  };

  // --- 1. asfalto (y aceras, mediana y carril bici) ---
  const bandas = bandasTramo(g);
  {
    const A = new Acu(); A.uvM = [];
    const Aac = new Acu(), Abo = new Acu(), Ame = new Acu(), Agr = new Acu(), Abi = new Acu();
    for (const b of bandas) {
      const ram = b.mat === 'asfalto' && ramales.find(r => r.r.u0 === b.u0 && r.r.u1 === b.u1);
      const u0 = b.u0 <= -L ? -LV : b.u0, u1 = b.u1 >= L ? LV : b.u1;
      if (ram) rejilla(A, est(ram.u0, ram.frenado ? FR.a + 0.05 : ram.u1), u => { const f = ram.fuera(u); return [[-f, 0], [-Math.min(ram.tierra(u) - 0.05, f - 0.2), 0]]; });
      else if (b.mat === 'asfalto') rejilla(A, est(u0, u1), u => [[b.a(u), 0], [b.b(u), 0]]);
      else if (b.mat === 'bici') rejilla(Abi, est(u0, u1), u => [[b.a(u), 0.002], [b.b(u), 0.002]]);
      else if (b.mat === 'acera') {                      // bordillo de 14 cm y losa
        const izq = b.a(0) + b.b(0) > 0;                 // la acera del lado de lat positiva
        const usB = est(u0, u1), iB = Abo.n;
        rejilla(Abo, usB, u => (izq ? [[b.a(u), 0], [b.a(u) + 0.035, 0.14], [b.a(u) + 0.25, 0.14]] : [[b.b(u) - 0.25, 0.14], [b.b(u) - 0.035, 0.14], [b.b(u), 0]]));
        usB.forEach((u, i) => [0, 0.6, 1].forEach((v, k) => { const j = iB + i * 3 + (izq ? k : 2 - k); Abo.uv[j * 2] = u / 2; Abo.uv[j * 2 + 1] = v; }));      // la textura, a lo largo del bordillo
        rejilla(Aac, est(u0, u1), u => (izq ? [[b.a(u) + 0.25, 0.14], [b.b(u), 0.14]] : [[b.a(u), 0.14], [b.b(u) - 0.25, 0.14]]));
      } else if (b.mat === 'mediana') {                  // mediana: franja de tierra algo hundida, con grava en los bordes
        const an = b.b(0) - b.a(0), gr = Math.min(0.5, an / 4);
        rejilla(Agr, est(u0, u1), u => [[b.a(u), 0], [b.a(u) + gr, -0.05]]);
        rejilla(Agr, est(u0, u1), u => [[b.b(u) - gr, -0.05], [b.b(u), 0]]);
        rejilla(Ame, est(u0, u1), u => [[b.a(u) + gr, -0.05], [(b.a(u) + b.b(u)) / 2, -0.05 - Math.min(0.12, an * 0.04)], [b.b(u) - gr, -0.05]]);
      }
    }
    malla(A.geo(), M.asfalto, 'asfalto');
    if (Abi.n) malla(Abi.geo(), M.bici, 'carril-bici');
    if (Aac.n) { malla(Aac.geo(), M.adoquin, 'aceras'); malla(conNormales(Abo.geo()), M.bordillo, 'bordillo', true); }
    if (Ame.n) { malla(conNormales(Ame.geo()), M.terreno, 'mediana'); malla(conNormales(Agr.geo()), M.grava, 'mediana-grava'); }
  }

  // --- 2. franjas de fuera (berma, cuneta, talud) y la cuña de tierra entre la vía y cada ramal ---
  {
    const Ag = new Acu(), At = new Acu();
    for (const s of [1, -1]) for (const [ca, cb] of corta(s)) {
      const us = est(ca, cb);
      const fila = (u, k0, k1) => { const f = fuera(u, s), hT = altoTalud(u, s), F = []; for (let k = k0; k <= k1; k++) F.push([-s * (f + PD[k]), altoFranjaK(u, s, k, hT)]); if (g.relieve && k1 === PD.length - 1) F.push([-s * (f + PD[k1] + 2), BASE - 0.6]); return s > 0 ? F.reverse() : F; };      // con relieve, un faldón que se mete bajo el terreno: tapa la rendija entre las franjas y las celdas grandes del terreno
      rejilla(Ag, us, u => fila(u, 0, 1));
      rejilla(At, us, u => fila(u, 1, PD.length - 1));
    }
    for (const r of ramales) if (r.frenado) rejilla(At, est(r.u0, r.u1), u => { const a = g.pavDer(u, 1), b = Math.max(a, r.tierra(u)), hueco = b - a, F = []; for (let k = 0; k <= 16; k++) { const f = k / 16; F.push([-(b - hueco * f), -0.03 - 0.16 * Math.min(1, hueco / 6) * Math.sin(Math.PI * Math.min(1, Math.max(0, (f - (u > FR.a ? 0.55 : 0)) / (u > FR.a ? 0.45 : 1)))) + (k === 0 || k === 16 ? 0.03 : 0)]); } return F; });
    else rejilla(At, est(r.u0, r.u1), u => { const a = g.pavDer(u, 1), b = Math.max(a, r.tierra(u)), hueco = b - a; return [[-b, 0], [-(a + b) / 2, -0.14 * Math.min(1, hueco / 5)], [-a, 0]]; });
    for (const q of (g.bordes || []).filter(q => HU && (q.tipo === 'cuneta' || q.tipo === 'talud'))) {      // cuneta honda o talud (via.bordes): donde via.hueco ha quitado el terreno
      const s = q.lado === -1 ? -1 : 1, us = [], X = 27, DS = q.tipo === 'cuneta' ? [1.2, 1.5, 1.8, 2.1, 2.4, 2.7, 3, 3.3, 3.8, 5, 8, 14, 22] : [1.2, 1.6, 2, 2.6, 3.4, 4.4, 5.6, 7, 8.4, 9.6, 10.6, 12, 15, 20, 26, 32, 38, 44, 50, 56]; for (let u = HU.u0 - X; u <= HU.u1 + X; u += 1.5) us.push(u); while (DS.at(-1) < HU.fuera) DS.push(DS.at(-1) + 6); DS.push(HU.fuera + X);
      const z = (u, d) => (u < HU.u0 || u > HU.u1 ? -0.3 : alturaBorde(q, u, d, HU.fuera)), F = (u, L) => { const f = fuera(u, s), r = L.map(d => [-s * (f + d), z(u, d)]); return s > 0 ? r.reverse() : r; };
      rejilla(Ag, us, u => F(u, [0, 0.6, 1.2])); rejilla(At, us, u => F(u, DS));
    }
    malla(conNormales(Ag.geo()), M.grava, 'berma');
    malla(conNormales(At.geo()), M.terreno, 'cuneta', false);
    // la hierba no acaba en línea recta: una tira de 1 m que se mete en la berma a mechones
    const Ab = new Acu(), bordes = [], DB = [0.3, 1.2, 1.35];
    for (const s of [1, -1]) for (const [ca, cb] of corta(s)) {
      const us = est(ca, cb); rejilla(Ab, us, u => { const f = fuera(u, s), F = DB.map(d => [-s * (f + d), altoFranja(u, s, d) + 0.012]); return s > 0 ? F.reverse() : F; });
      const B3 = DB.map(d => (d - DB[0]) / (DB[2] - DB[0])); if (s > 0) B3.reverse();
      for (let i = 0; i < us.length; i++) bordes.push(...B3);
    }
    const geoB = conNormales(Ab.geo()); geoB.setAttribute('borde', new THREE.Float32BufferAttribute(bordes, 1));
    malla(geoB, M.hierbaBorde, 'borde-hierba');
  }

  // --- 3. terreno: malla alineada con el plano; llano junto a la vía y con lomas lejos ---
  const EJ = []; { const nS = Math.max(2, Math.ceil(2 * L / 20)); for (let i = 0; i <= nS; i++) { const p = g.eje(-L + 2 * L * i / nS); EJ.push([p[0], p[1]]); } }
  const dEje = (x, y) => {                               // distancia al eje y cuántos metros se pasa de sus extremos
    let mejor = Infinity, pasa = 0;
    for (let i = 1; i < EJ.length; i++) {
      const a = EJ[i - 1], b = EJ[i], dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy, t = ((x - a[0]) * dx + (y - a[1]) * dy) / l2, tc = lim(t, 0, 1), px = a[0] + dx * tc - x, py = a[1] + dy * tc - y, d2 = px * px + py * py;
      if (d2 < mejor) { mejor = d2; pasa = i === 1 && t < 0 ? -t * Math.sqrt(l2) : i === EJ.length - 1 && t > 1 ? (t - 1) * Math.sqrt(l2) : 0; }
    }
    return [Math.sqrt(mejor), pasa];
  };
  const CELDA = alta ? 25 : 40, MARGEN = 800;
  let anchoMax = 0; for (const u of UG) anchoMax = Math.max(anchoMax, fuera(u, 1), fuera(u, -1));
  const LLANO = CI ? CI.lado + CELDA : anchoMax + PD[PD.length - 1] + CELDA * 1.5;   // hasta aquí el terreno es llano del todo (así casa con las franjas)
  const alturaT = (x, y) => (HO ? alturaL(x, y) - HO.baja(g.ulDe(x, y)[0]) : alturaL(x, y));
  const alturaL = (x, y) => {
    const [d0, pasa] = dEje(x, y), d = d0 + 700 * suave(pasa / 160);
    if (d <= LLANO) return BASE;
    const ond = 0.5 + 0.5 * Math.sin(x * 0.013 + 1.1 + g.N) * Math.sin(y * 0.017 + 0.4);
    let h = BASE + suave((d - LLANO) / 90) * (0.14 + 1.5 * ond);
    const t = (d - 330) / 450;
    if (t > 0) { const o = 0.5 + 0.5 * Math.sin(x * 0.0041 + 1.3 + g.N) * Math.sin(y * 0.0053 + 0.4) + 0.22 * Math.sin((x + y) * 0.011 + 2.1); h += (22 + 30 * Math.max(0, o)) * suave(t) * (1 + 0.2 * Math.sin(x * 0.009 + y * 0.007)); }
    return h;
  };
  const enHueco = (x, y) => [0, 1].every(e => { const a = [x, y][e], L = [[HU.u0, 0], [HU.u1, 0], [HU.u0, HU.fuera], [HU.u1, HU.fuera]].map(([u, d]) => g.xy(u, -(HU.s ?? 1) * d)[e]); return a < Math.max(...L) && a + CELDA > Math.min(...L); });      // ¿la celda toca el rectángulo?
  let caja0 = [Infinity, Infinity, -Infinity, -Infinity];
  {
    for (const p of EJ) caja0 = [Math.min(caja0[0], p[0]), Math.min(caja0[1], p[1]), Math.max(caja0[2], p[0]), Math.max(caja0[3], p[1])];
    const x0 = Math.floor((caja0[0] - MARGEN) / CELDA) * CELDA, y0 = Math.floor((caja0[1] - MARGEN) / CELDA) * CELDA, nx = Math.ceil((caja0[2] + MARGEN - x0) / CELDA), ny = Math.ceil((caja0[3] + MARGEN - y0) / CELDA);
    const A = new Acu();
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const x = x0 + i * CELDA, y = y0 + j * CELDA, borde = i === 0 || j === 0 || i === nx || j === ny; A.v(x, borde ? -8 : alturaT(x, y), -y, 0, 1, 0, x, y); }
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + nx + 1; if (HU && enHueco(x0 + i * CELDA, y0 + j * CELDA)) continue; A.idx.push(a, a + 1, b + 1, a, b + 1, b); }
    malla(conNormales(A.geo()), M.terreno, 'terreno');
  }

  // --- 4. marcas viales, como geometría ---
  const marcas = marcasTramo(g);
  for (const r of ramales) if (!r.frenado) {                             // las dos líneas de borde del trozo de ramal que se dibuja de más
    const a = r.acel ? r.u0 : r.r.u1, b = r.acel ? r.r.u0 : r.u1;
    for (const sg of [-1, 1]) if (b > a) marcas.push({ k: 'linea', lat: x => -(g.derExtra(r.e, x) + sg * r.e.w / 2), u0: a, u1: b, an: auto ? 0.2 : 0.15, tr: null, col: 'b', fase: 0 });
  }
  {
    const A = new Acu(true), cb = new THREE.Color(0xdcdbd2), ca = new THREE.Color(0xe2b21c);
    const BL = [cb.r, cb.g, cb.b], AM = [ca.r, ca.g, ca.b];
    const tira = (m, a, b) => {
      const us = est(a, b), i0 = A.n, f = typeof m.lat === 'function';
      us.forEach((u, i) => {
        const lt = f ? m.lat(u) : m.lat;
        for (const sg of [-1, 1]) { const p = g.xy(u, lt + sg * m.an / 2); A.v(p[0], ALTO_PINT, -p[1], 0, 1, 0, p[0], p[1]); }
        if (i) { const k = i0 + i * 2 - 2; A.idx.push(k, k + 2, k + 3, k, k + 3, k + 1); }
      });
    };
    for (const m of marcas) {
      A.c = m.col === 'a' ? AM : BL;
      if (m.k === 'poli') { A.poligono(m.pts.map(([u, lat]) => g.xy(u, lat)), ALTO_PINT); continue; }
      if (!m.tr) { tira(m, m.u0, m.u1); continue; }
      const per = m.tr[0] + m.tr[1], fase = m.fase || 0;
      for (let k = Math.ceil((m.u0 - fase - m.tr[0]) / per); fase + k * per < m.u1; k++) { const a = Math.max(m.u0, fase + k * per), b = Math.min(m.u1, fase + k * per + m.tr[0]); if (b - a > 0.15) tira(m, a, b); }
    }
    const m = malla(A.geo(), M.pintura, 'marcas'); m.renderOrder = -1;    // antes que los demás transparentes (zonas de visión, halos…)
  }

  // --- 5. señales, paneles de curva, hitos y barreras ---
  // obstáculo plantado por fuera de una curva: en ese lado no se pone barrera (el coche que se sale la atravesaría) ni, cerca de él, panel ni hito
  const conObstaculo = (u, s, m) => (!!HO && u > HO.u0 - 4 && u < HO.u1 + 4) || (!!HU && s === (HU.s ?? 1) && u > HU.u0 && u < HU.u1) || (!!g.tunel && u > g.tunel.u0 - 6 && u < g.tunel.u1 + 6) || (!!g.pasoNivel && Math.abs(u - g.pasoNivel.u) < 9) || g.obstaculos.some(o => o.lat * -s > fuera(o.u, s) && Math.abs(o.u - u) < m);
  const postes = [];   // matrices de los postes (cilindro de 1 m de alto y 35 mm de radio)
  {
    // casillas del atlas: se van pintando según hacen falta
    const CEL = 512, AT = 2048, lz = lienzoNuevo(AT, AT), xa = lz.getContext('2d'), casillas = new Map(); let nCas = 0;
    const casilla = (tipo, texto, doble, obra) => {
      const clave = tipo + '|' + (texto || '') + (obra ? '|obra' : '');
      if (casillas.has(clave)) return casillas.get(clave);
      if (doble && nCas % 4 === 3) nCas++;
      if (nCas + (doble ? 2 : 1) > 16) return casillas.values().next().value;       // no caben más: se repite la primera
      const cx = (nCas % 4) * CEL, cy = (nCas / 4 | 0) * CEL; nCas += doble ? 2 : 1;
      xa.save(); xa.translate(cx, cy); dibujaSenal(xa, tipo, texto, obra); xa.restore();
      const c = [cx, cy, CEL * (doble ? 2 : 1), tipo === 'panel' ? 256 : CEL]; casillas.set(clave, c); return c;
    };
    const Af = new Acu(), Ad = new Acu(), o = new THREE.Object3D(), h = new THREE.Object3D(); o.add(h);
    const SE = creaSenales(THREE, { clase: auto ? 'autovia' : urb ? 'calle' : g.clase === 'estrecha' ? 'estrecha' : 'convencional', px: alta ? 512 : 256, aniso: anis });      // las del catálogo oficial (senales.js)
    const uvDe = (c, espejo) => (u, v) => [(c[0] + (espejo ? 1 - u : u) * c[2]) / AT, 1 - (c[1] + (1 - v) * c[3]) / AT];
    // señal en el punto (x, y) del plano, mirando hacia «hacia»; placas: [{ c: casilla, y, an, al, espejo }], pies: [[x, alto]]
    const senal = (x, y, hacia, placas, pies, suelo = 0) => {
      o.position.set(x, suelo, -y); o.rotation.y = Math.atan2(hacia[0], -hacia[1]);
      for (const [px, alto] of pies) { h.position.set(px, -0.3, -0.045); h.rotation.set(0, 0, 0); h.scale.set(1, alto + 0.3, 1); o.updateMatrixWorld(true); postes.push(h.matrixWorld.clone()); }
      h.scale.set(1, 1, 1);
      for (const pl of placas) {
        h.position.set(0, pl.y, 0); h.rotation.set(0, 0, 0); o.updateMatrixWorld(true); Af.suma(new THREE.PlaneGeometry(pl.an, pl.al), h.matrixWorld, uvDe(pl.c, pl.espejo));
        h.position.set(0, pl.y, -0.008); h.rotation.set(0, Math.PI, 0); o.updateMatrixWorld(true); Ad.suma(new THREE.PlaneGeometry(pl.an, pl.al), h.matrixWorld, uvDe(pl.c, pl.espejo));
      }
    };
    // 5a. las señales que trae la vía: a la derecha de quien va en el sentido s, de cara a él
    const puestas = [], lado = auto ? 1.3 : 0.96, yC = auto ? 2.55 : 2.25;
    for (const sn of g.senales) {
      const s = sn.s === -1 ? -1 : 1; let u = sn.u;
      const e = sn.ramal && g.extras.find(x => x.nombre === sn.ramal);
      for (let k = 0; k < 4 && puestas.some(p => p.s === s && !!p.e === !!e && Math.abs(p.u - u) < 9); k++) u -= s * 14;   // dos señales no van en el mismo poste: la segunda, un poco antes
      puestas.push({ u, s, e });
      if (sn.tipo === 'S-51') sn.tipo = 'S-51a';      // el código de antes de 2025
      const oficial = esSenal(sn.tipo), ancha = oficial ? CAT[sn.tipo][0] / 2000 : 0, doble = sn.tipo === 'salida' || sn.tipo === 'cartel', d = doble ? 2.3 : urb ? -g.acera + 0.7 : Math.max(1.5, ancha + 0.7);
      const dentro = sn.tipo === 'R-301' || sn.tipo === 'P-16a' || sn.tipo === 'P-16b';      // señales que llevan su cifra dentro
      const der = e ? g.derExtra(e, u) + e.w / 2 + 1 + 1.4 : fuera(u, s) + d, p = g.xy(u, -s * der), hacia = [-s * Math.cos(p[2]), -s * Math.sin(p[2])];
      const suelo = urb ? hAcera : altoFranja(u, s, Math.max(0, der - fuera(u, s))) - 0.02;
      if (oficial) {      // con su dibujo, su tamaño y su panel; izq: en el lado izquierdo (en la mediana, en autovía)
        let x = p[0], y = p[1], h0 = suelo; if (sn.izq) { const q = g.xy(u, -s * (auto ? (lat0 - g.arcenIzq) * 0.5 : -(fuera(u, -s) + d))); x = q[0]; y = q[1]; h0 = auto ? -0.05 : urb ? hAcera : altoFranja(u, -s, d) - 0.02; }
        if (sn.lat != null) { const q = g.xy(u, sn.lat); x = q[0]; y = q[1]; h0 = -0.02; }      // en medio de la calzada (isletas y obras)
        SE.pon({ x, z: -y, y: h0, hacia, placas: placasDe(sn), bajo: sn.bajo }); continue;
      }
      if (doble) senal(p[0], p[1], hacia, [{ c: casilla(sn.tipo, sn.texto, true), y: 2.7, an: 2.6, al: 1.3 }], [[-0.95, 3.3], [0.95, 3.3]], suelo);
      else {
        const placas = [{ c: casilla(sn.tipo, dentro ? sn.texto : '', false, sn.obra), y: yC, an: lado, al: lado }];
        if (sn.texto && !dentro) placas.push({ c: casilla('cartela', sn.texto), y: yC - lado / 2 - 0.24, an: lado, al: lado });
        senal(p[0], p[1], hacia, placas, [[0, yC + lado * 0.42]], suelo);
      }
    }
    // 5b. paneles direccionales por fuera de las curvas cerradas (radio de 350 m o menos), para los dos sentidos
    for (const q of g.curvas) {
      if (q.radio > 350) continue;
      const sF = q.lado === 'izq' ? 1 : -1, c = casilla('panel', '', true), largo = q.u1 - q.u0;      // sF = lado de fuera de la curva
      for (const s of [1, -1]) for (const f of (largo > 90 ? [0.25, 0.5, 0.75] : [0.35, 0.65])) {
        const u = q.u0 + largo * (s > 0 ? f : 1 - f) + s * 6, d = 1.6; if (conObstaculo(u, sF, 22)) continue; const p = g.xy(u, -sF * (fuera(u, sF) + d));
        // el galón apunta hacia donde tuerce la carretera para quien lo mira: el dibujo apunta a su derecha; si tuerce a la izquierda, en espejo
        const tuerceIzq = (q.lado === 'izq') === (s > 0);
        senal(p[0], p[1], [-s * Math.cos(p[2]), -s * Math.sin(p[2])], [{ c, y: 1.0, an: 1.6, al: 0.4, espejo: tuerceIzq }], [[-0.55, 1.15], [0.55, 1.15]], altoFranja(u, sF, d) - 0.02);
      }
    }
    SE.cierra(grupo);
    if (Af.n) {
      M.placa.map = texLienzo(lz); M.dorso.map = texLienzo(lienzoDorso(lz));
      malla(Af.geo(), M.placa, 'senales', true, false); malla(Ad.geo(), M.dorso, 'senales-dorso', false, false);
    }
  }
  {
    // 5c. hitos de arista cada 50 m (fuera de poblado): blancos con franja negra; captafaros ámbar de cara a su sentido y blanco por detrás
    const A = new Acu(true), BLANCO = [0.9, 0.9, 0.88], NEGRO = [0.02, 0.02, 0.02], AMBAR = [0.9, 0.42, 0.02], CLARO = [0.95, 0.95, 0.95], VERDE = [0.02, 0.2, 0.06];
    const pieza = (p, giro, dx, dy, dz, sx, sy, sz, c, base) => { A.c = c; const co = Math.cos(giro), si = Math.sin(giro); caja(A, p[0] + dx * co + dz * si, base + dy, -p[1] - dx * si + dz * co, sx, sy, sz, giro); };
    if (!urb && !g.sinHitos) for (let u = -Math.floor(L / 50) * 50; u <= L; u += 50) for (const s of [1, -1]) {
      if ((g.bordes || []).some(q => q.tipo === 'losa' && u > q.u0 && u < q.u1) || conObstaculo(u, s, 22) || g.curvas.some(q => q.cuneta && s === (q.lado === 'izq' ? 1 : -1) && u > q.u0 - 30 && u < q.u1 + 30)) continue; const d = 0.5, p = g.xy(u, -s * (fuera(u, s) + d)), base = altoFranja(u, s, d) - 0.05;
      // giro: la cara de delante (z local positiva) mira a quien llega en el sentido s
      const hx = -s * Math.cos(p[2]), hy = -s * Math.sin(p[2]), giro = Math.atan2(hx, -hy);
      pieza(p, giro, 0, 0.55, 0, 0.12, 1.1, 0.05, BLANCO, base);
      pieza(p, giro, 0, 0.86, 0, 0.125, 0.18, 0.055, NEGRO, base);
      pieza(p, giro, 0, 0.86, 0.03, 0.05, 0.13, 0.012, AMBAR, base);
      pieza(p, giro, 0, 0.86, -0.03, 0.05, 0.13, 0.012, CLARO, base);
    }
    // 5d. hito de vértice (verde) en la nariz de cada salida
    for (const r of ramales) if (!r.acel) {
      let u = r.uN + 4; while (u < r.uN + 120 && r.tierra(u) - g.pavDer(u, 1) < 1.7) u += 2;
      if (r.frenado) u = Math.min(u, FR.a + 34); const a = g.pavDer(u, 1), b = r.frenado ? r.borde(u) : r.tierra(u), p = g.xy(u, -(a + b) / 2);
      A.c = VERDE; cil(A, V3(p[0], -0.14, -p[1]), V3(p[0], 1.05, -p[1]), 0.42, 0.42, 16, true);
      A.c = CLARO; cil(A, V3(p[0], 0.6, -p[1]), V3(p[0], 0.82, -p[1]), 0.425, 0.425, 16);
    }
    if (A.n) malla(A.geo(), M.plastico, 'hitos', true);
  }
  {
    // 5e. barreras de seguridad (bionda): en la mediana, por fuera de las curvas cerradas y en algunos trozos del borde de la autovía
    const A = new Acu(), PERFIL = [[0, 0.46], [0.05, 0.5], [0.05, 0.55], [0, 0.61], [0.05, 0.67], [0.05, 0.72], [0, 0.76]];
    // latF(u) = por dónde va; cara = +1 si la chapa mira hacia lat creciente, −1 al revés; h0 = altura del suelo
    const bionda = (latF, u0, u1, cara, h0 = 0) => {
      const us = []; for (let u = u0; u < u1 - 1; u += Math.abs(u) < CERCA || enCurva(u) ? 4 : 8) us.push(u); us.push(u1);
      const E = [[u0 - 4, -0.46], ...us.map(u => [u, 0]), [u1 + 4, -0.46]];
      for (let i = 1; i < E.length; i++) for (let k = 1; k < PERFIL.length; k++) {
        const [uA, hA] = E[i - 1], [uB, hB] = E[i], [d0, y0] = PERFIL[k - 1], [d1, y1] = PERFIL[k], lA = latF(lim(uA, u0, u1)), lB = latF(lim(uB, u0, u1));
        A.cuad(P(uA, lA + cara * d0, y0 + hA + h0), P(uB, lB + cara * d0, y0 + hB + h0), P(uB, lB + cara * d1, y1 + hB + h0), P(uA, lA + cara * d1, y1 + hA + h0), [[uA, y0 * 3], [uB, y0 * 3], [uB, y1 * 3], [uA, y1 * 3]], true);
      }
      for (const u of us) { const p = g.xy(u, latF(u) - cara * 0.07); postes.push(new THREE.Matrix4().makeScale(1.5, 0.76 + 0.3, 1.5).setPosition(p[0], h0 - 0.3, -p[1])); }
    };
    if (auto && lat0 - g.arcenIzq > 0.4 && !g.sinBionda) { let u = -L; for (const q of [...(g.trasvase || []), { u0: L, u1: L }]) { if (q.u0 > u + 8) { bionda(() => 0.13, u, q.u0, 1, -0.1); bionda(() => -0.13, u, q.u0, -1, -0.1); } u = q.u1; } }      // abierta en los pasos de mediana
    for (const q of g.curvas) if (q.radio <= 350 && !g.sinBionda) { const sF = q.lado === 'izq' ? 1 : -1; if (q.cuneta || conObstaculo((q.u0 + q.u1) / 2, sF, (q.u1 - q.u0) / 2 + 16)) continue; bionda(u => -sF * (fuera(u, sF) + 0.75), q.u0 - 16, q.u1 + 16, sF, -0.03); }
    if (auto && !g.sinBionda) for (const [u0, u1, s] of [[240, 440, 1], [-560, -330, -1], [520, 760, -1], [-900, -640, 1]]) {
      if (s > 0 && ramales.some(r => r.u1 > u0 - 30 && r.u0 < u1 + 30)) continue;
      bionda(u => -s * (fuera(u, s) + 0.75), u0, u1, s, -0.03);
    }
    if (A.n) malla(A.geo(), M.metal, 'bionda', true);
    const im = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.035, 0.035, 1, 10).translate(0, 0.5, 0), M.metal, Math.max(1, postes.length));
    postes.forEach((m, i) => im.setMatrixAt(i, m)); im.count = postes.length; im.name = 'postes'; im.castShadow = true; im.receiveShadow = true; grupo.add(im);
  }
  // 5f. puente de un carril (pretiles y río), obra (conos, vallas, zanja) y semáforos de obra
  const lucesObra = [];                                  // { s, rojo, ambar, verde }: los materiales de las tres lentes de cada semáforo
  {
    const rumbo = p => Math.atan2(Math.cos(p[2]), -Math.sin(p[2]));       // giro de una caja para que su lado largo (z) siga la vía
    const E = g.estrecho;
    if (E && E.puente) {
      const A = new Acu(), Ar = new Acu(), a = E.u0 - 1.5, b = E.u1 + 1.5, nSeg = Math.max(1, Math.round((b - a) / 4)), paso = (b - a) / nSeg;
      for (const sg of [-1, 1]) for (let i = 0; i < nSeg; i++) {          // pretiles: un murete a cada lado, pegado al borde del asfalto
        const u = a + (i + 0.5) * paso, p = g.xy(u, sg * (g.pavDer(u, -sg) + 0.14));
        caja(A, p[0], 0.4, -p[1], 0.3, 1.1, paso + 0.03, rumbo(p));
        if (i === 0 || i === nSeg - 1) { const q = g.xy(i ? b : a, sg * (g.pavDer(u, -sg) + 0.14)); caja(A, q[0], 0.5, -q[1], 0.42, 1.3, 0.42, rumbo(q)); }
      }
      malla(A.geo(), M.bordillo, 'pretiles', true);
      Ar.cuad(P(E.u0 + 1.5, -90, -0.07), P(E.u1 - 1.5, -90, -0.07), P(E.u1 - 1.5, 90, -0.07), P(E.u0 + 1.5, 90, -0.07), [[0, 0], [1, 0], [1, 1], [0, 1]], true);
      malla(Ar.geo(), M.agua, 'rio', false);
    }
    const O = g.obra;
    if (O) {
      const A = new Acu(true), NAR = [0.92, 0.34, 0.04], BL = [0.93, 0.93, 0.9], RO = [0.74, 0.07, 0.05], TIERRA = [0.4, 0.34, 0.25], GRAVA = [0.27, 0.26, 0.25], GRIS = [0.2, 0.2, 0.21];
      const sL = O.lado, pt = (u, d) => g.xy(u, -sL * d);               // d = metros hacia el lado del carril cortado
      const cono = (u, d) => {
        const p = pt(u, d);
        A.c = GRIS; caja(A, p[0], 0.015, -p[1], 0.36, 0.03, 0.36, rumbo(p));
        A.c = NAR; cil(A, V3(p[0], 0.03, -p[1]), V3(p[0], 0.55, -p[1]), 0.15, 0.03, 12, true);
        A.c = BL; cil(A, V3(p[0], 0.24, -p[1]), V3(p[0], 0.36, -p[1]), 0.107, 0.079, 12);
      };
      const dBorde = w - 0.15;                                            // junto a la línea de borde del carril cortado
      for (let k = 0; k <= 5; k++) { const f = k / 5; cono(O.u0 - O.trans * (1 - f), dBorde * (1 - f) + 0.3 * f); cono(O.u1 + O.trans * (1 - f), dBorde * (1 - f) + 0.3 * f); }
      for (let u = O.u0 + 4; u < O.u1 - 2; u += 4) cono(u, 0.3);
      for (const [u, haciaObra] of [[O.u0 + 1.2, 1], [O.u1 - 1.2, -1]]) {   // una valla a rayas en cada punta, atravesada en el carril cortado
        const an = w - 1.1, nT = 6, p0 = pt(u, 0.75 + an / 2), giro = rumbo(p0);
        for (let k = 0; k < nT; k++) { const p = pt(u, 0.75 + an * (k + 0.5) / nT); A.c = k % 2 ? BL : RO; caja(A, p[0], 0.9, -p[1], an / nT + 0.005, 0.24, 0.05, giro); }
        for (const d of [0.95, 0.55 + an]) { const p = pt(u, d); A.c = GRIS; caja(A, p[0], 0.45, -p[1], 0.06, 0.9, 0.06, giro); caja(A, p[0], 0.03, -p[1], 0.08, 0.06, 0.6, giro); }
        void haciaObra;
      }
      const um = (O.u0 + O.u1) / 2, largo = Math.max(2, O.u1 - O.u0 - 9), pm = pt(um, w / 2 + 0.1);
      A.c = GRAVA; caja(A, pm[0], 0.02, -pm[1], w - 1.5, 0.05, largo, rumbo(pm));                 // la zanja tapada con grava
      const pt2 = pt(um + Math.min(5, largo / 3), w / 2 + 0.2); A.c = TIERRA; cil(A, V3(pt2[0], 0.04, -pt2[1]), V3(pt2[0], 0.8, -pt2[1]), 1.15, 0.2, 14, true);
      malla(A.geo(), M.plastico, 'obra', true);
    }
    const Sm = g.paso && g.paso.semaforo ? g.paso : null;
    if (Sm) {
      const A = new Acu(true), NEGRO = [0.05, 0.05, 0.05], AMAR = [0.85, 0.66, 0.05], GRIS = [0.3, 0.31, 0.32];
      const lente = new THREE.CircleGeometry(0.085, 20);
      for (const s of [1, -1]) {
        const ent = s > 0 ? Sm.u0 - Sm.trans : Sm.u1 + Sm.trans, u = ent - s * 4, d = 0.7, der = fuera(u, s) + d, p = g.xy(u, -s * der);
        const hx = -s * Math.cos(p[2]), hy = -s * Math.sin(p[2]), giro = Math.atan2(hx, -hy), base = altoFranja(u, s, d) - 0.02;      // la cara mira a quien llega en el sentido s
        A.c = AMAR; caja(A, p[0], base + 0.09, -p[1], 0.6, 0.18, 0.6, giro);
        A.c = GRIS; cil(A, V3(p[0], base + 0.1, -p[1]), V3(p[0], base + 2.0, -p[1]), 0.045, 0.045, 10);
        A.c = NEGRO; caja(A, p[0], base + 2.42, -p[1], 0.32, 0.9, 0.2, giro);
        A.c = AMAR; caja(A, p[0], base + 2.42, -p[1] , 0.4, 0.98, 0.04, giro);
        const luz = { s };
        [['rojo', 0xff2a1a, 0.28], ['ambar', 0xffa200, 0], ['verde', 0x1fe04a, -0.28]].forEach(([nombre, color, dy]) => {
          const mat = std({ color: 0x1a1a1a, roughness: 0.35, emissive: color, emissiveIntensity: 0 });
          const m = new THREE.Mesh(lente, mat); m.name = 'luz-obra-' + nombre; m.position.set(p[0] + hx * 0.105, base + 2.42 + dy, -(p[1] + hy * 0.105)); m.rotation.y = giro; grupo.add(m);
          luz[nombre] = mat;
        });
        lucesObra.push(luz);
      }
      malla(A.geo(), M.plastico, 'semaforos-obra', true);
    }
  }

  // 5g. obstáculos fijos (via.obstaculos): muro, bolardo y quitamiedos, con los mismos materiales que lo demás (hormigón del bordillo y
  // metal de las farolas). La farola va con las demás farolas (6) y el árbol, con el arbolado (7). Son los rectángulos contra los que choca la simulación.
  if (g.obstaculos && g.obstaculos.length) {
    const Ame = new Acu(true), Amu = new Acu(), giroDe = h => Math.atan2(Math.cos(h), -Math.sin(h)), GRIS = [0.16, 0.17, 0.18], GALV = [0.56, 0.58, 0.6], CLARO = [0.82, 0.82, 0.8];
    for (const o of g.obstaculos) for (const q of o.piezas) {
      const x = q.x, z = -q.y, gi = giroDe(q.h);
      if (o.tipo === 'muro') { const j0 = Amu.n; caja(Amu, x, 0.4, z, q.W, 1.4, q.L + 0.02, gi); caja(Amu, x, 1.14, z, q.W + 0.1, 0.09, q.L + 0.02, gi); for (let j = j0; j < Amu.n; j++) Amu.uv[j * 2] *= q.L / 2; }      // murete de hormigón con su albardilla
      else if (o.tipo === 'quitamiedos') { Ame.c = GALV; caja(Ame, x, 0.6, z, 0.07, 0.31, q.L + 0.02, gi); caja(Ame, x, 0.2, z, 0.1, 0.9, 0.12, gi); }
      else if (o.tipo === 'bolardo') {                                       // bolardo de fundición con la banda clara
        Ame.c = GRIS; cil(Ame, V3(x, -0.1, z), V3(x, 0.86, z), 0.1, 0.09, 14, true); Ame.suma(new THREE.SphereGeometry(0.095, 12, 6), new THREE.Matrix4().setPosition(x, 0.86, z));
        Ame.c = CLARO; cil(Ame, V3(x, 0.6, z), V3(x, 0.72, z), 0.103, 0.101, 14);
      }
    }
    if (Amu.n) malla(Amu.geo(), M.bordillo, 'obstaculos-muro', true);
    if (Ame.n) malla(Ame.geo(), M.farola, 'obstaculos-metal', true);
  }

  // --- 6. farolas: solo donde las habría (enlaces de autovía y calles); pocas, porque cada una lleva una luz ---
  const farolas = [];
  {
    const A = new Acu(true), Lz = new Acu(), GALV = [0.56, 0.58, 0.6], GRIS = [0.16, 0.17, 0.18], sitios = [];   // [u, s]
    if (urb) for (const u of [-75, -25, 25, 75]) sitios.push([u, u % 50 === 25 ? 1 : -1]);
    else for (const r of ramales) if (!r.frenado) { const d = r.acel ? -1 : 1; for (const k of [-0.6, 0.4, 1.4]) sitios.push([r.uN + d * k * 36, 1]); }
    const puestos = sitios.slice(0, 6).map(([u, s]) => { const d = urb ? -g.acera + 0.5 : 1.7; return [g.xy(u, -s * (fuera(u, s) + d)), s, urb ? hAcera : altoFranja(u, s, d) - 0.05]; });
    // farolas-obstáculo (via.obstaculos): la misma farola, plantada justo donde choca la simulación
    for (const o of g.obstaculos || []) if (o.tipo === 'farola') for (const q of o.piezas) {
      const sL = o.lat < 0 ? 1 : -1, d = Math.abs(o.lat) - fuera(q.u, sL);
      puestos.push([[q.x, q.y, q.h], sL, d > 0 ? altoFranja(q.u, sL, Math.min(d, PD[PD.length - 1])) - 0.05 : 0]);
    }
    for (const [p, s, h0] of puestos) {
      const dx = Math.sin(p[2]) * -s, dy = -Math.cos(p[2]) * -s;                               // hacia la calzada
      const m = new THREE.Matrix4().makeRotationY(Math.atan2(dy, dx)).setPosition(p[0], h0, -p[1]), i0 = A.n, j0 = Lz.n;
      A.c = GALV;
      cil(A, V3(0, -0.3, 0), V3(0, 0.3, 0), 0.15, 0.13, 12, true);
      cil(A, V3(0, 0.3, 0), V3(0, 8, 0), 0.1, 0.06, 12);
      cil(A, V3(0, 7.86, 0), V3(0.5, 7.96, 0), 0.045, 0.042, 8); cil(A, V3(0.5, 7.96, 0), V3(1.5, 7.95, 0), 0.042, 0.04, 8);
      A.c = GRIS;
      A.suma(new THREE.SphereGeometry(1, 14, 8), new THREE.Matrix4().makeScale(0.43, 0.085, 0.17).setPosition(1.75, 7.92, 0));
      caja(A, 1.42, 7.94, 0, 0.16, 0.09, 0.1);
      Lz.suma(new THREE.BoxGeometry(0.5, 0.03, 0.2), new THREE.Matrix4().setPosition(1.75, 7.855, 0));
      const v = new THREE.Vector3();
      for (const [X, k0] of [[A, i0], [Lz, j0]]) for (let i = k0; i < X.n; i++) {
        v.set(X.pos[i * 3], X.pos[i * 3 + 1], X.pos[i * 3 + 2]).applyMatrix4(m); X.pos[i * 3] = v.x; X.pos[i * 3 + 1] = v.y; X.pos[i * 3 + 2] = v.z;
        v.set(X.nor[i * 3], X.nor[i * 3 + 1], X.nor[i * 3 + 2]).transformDirection(m); X.nor[i * 3] = v.x; X.nor[i * 3 + 1] = v.y; X.nor[i * 3 + 2] = v.z;
      }
      farolas.push({ x: p[0] + dx * 1.75, y: 7.82 + h0, z: -(p[1] + dy * 1.75) });
    }
    if (A.n) { malla(A.geo(), M.farola, 'farolas', true); malla(Lz.geo(), M.lente, 'farolas-lente', false, false); }
  }

  // --- 7. vegetación: dónde va cada cosa (las mallas se montan al llegar las texturas de hojas) ---
  // Regla: nada alto entre la cámara de partida (que mira desde el lado de lat negativa) y la zona donde pasa la escena.
  const arboles = { redondo: [], chopo: [], pino: [] }, lejanos = [], matas = [];
  {
    const TINTES = { redondo: [[0.62, 0.78, 0.5], [0.72, 0.84, 0.52], [0.55, 0.7, 0.46]], chopo: [[0.66, 0.84, 0.48], [0.76, 0.86, 0.46]], pino: [[0.8, 0.92, 0.78], [0.7, 0.85, 0.7]] };
    const tinte = t => TINTES[t][rng() * TINTES[t].length | 0], especie = () => (rng() < 0.45 ? 'redondo' : rng() < 0.6 ? 'pino' : 'chopo');
    const R = g.Rout, CERCA3D = alta ? 240 : 160;
    const despejado = (u, s, d) => s > 0 && Math.abs(u) < 2.2 * R + 60 && d < 2.6 * R + 70;       // la franja que tiene que quedar limpia
    // un árbol a d metros por fuera de lo pavimentado, en la estación u del lado s; cerca del centro va en 3D y lejos, en cartel
    const planta = (t, u, s, d, esc) => {
      const p = g.xy(u, -s * (fuera(u, s) + d)), a = { t, x: p[0], y: p[1], s: esc, giro: rng() * TAU, c: tinte(t), suelo: d < PD[PD.length - 1] ? altoFranja(u, s, d) - 0.05 : alturaT(p[0], p[1]) - 0.05 };
      (Math.hypot(p[0], p[1]) < CERCA3D ? arboles[t] : lejanos).push(a);
    };
    // 7a. arbolado sobre los taludes de las curvas sin visibilidad
    for (const t of taludes) for (let u = t.u0 - 10; u < t.u1 + 10; u += 5.5) { if (altoTalud(u, t.s) < 1.2) continue; planta(rng() < 0.6 ? 'pino' : 'redondo', u + (rng() - 0.5) * 2, t.s, 7.5 + rng() * 6.5, 0.8 + rng() * 0.4); if (rng() < 0.7) matas.push([u + rng() * 4, t.s, 5.5 + rng() * 9, 0.8 + rng() * 0.8, 0.5 + rng() * 0.5]); }
    // 7b. hileras junto a la carretera, a trozos
    for (const s of [-1, 1]) for (let u = -L + 40 + rng() * 120; u < L - 60;) {
      const largo = 110 + rng() * 190, t = rng() < 0.6 ? 'chopo' : 'pino', paso = t === 'chopo' ? 14 : 19;
      for (let x = u; x < u + largo && x < L - 20; x += paso) { const d = 7 + rng() * (t === 'pino' ? 7 : 1.2); if (despejado(x, s, d) || altoTalud(x, s) > 0.1 || (t === 'pino' && rng() < 0.3)) continue; planta(t, x + (rng() - 0.5) * 1.5, s, d, 0.85 + rng() * 0.3); }
      u += largo + 90 + rng() * 260;
    }
    // 7c. bosquetes y árboles sueltos en el llano
    for (let i = 0, nB = alta ? 150 : 80; i < nB; i++) {
      const s = rng() < 0.5 ? 1 : -1, u0 = (rng() * 2 - 1) * Math.min(L - 40, 900), d0 = 16 + rng() * rng() * 260, t = especie();
      for (let k = 1 + rng() * rng() * 9 | 0; k > 0; k--) { const u = u0 + (rng() + rng() - 1) * 22, d = d0 + (rng() + rng() - 1) * 20; if (d < 13 || despejado(u, s, d) || Math.abs(u) > L - 10) continue; planta(t, u, s, d, 0.8 + rng() * 0.5); }
    }
    // 7d. arbolado de las lomas y del fondo de la carretera
    for (let i = 0, nL = alta ? 900 : 480, k = 0; i < nL && k < 20000; k++) {
      const x = caja0[0] - 700 + rng() * (caja0[2] - caja0[0] + 1400), y = caja0[1] - 700 + rng() * (caja0[3] - caja0[1] + 1400), [d0, pasa] = dEje(x, y), d = d0 + 700 * suave(pasa / 160);
      if (d < 300 || (d > 520 && rng() < 0.5) || Math.hypot(x, y) < CERCA3D + 30) continue;
      lejanos.push({ t: especie(), x, y, s: 1.1 + rng() * 0.8, giro: rng() * TAU, c: [0.6 + rng() * 0.15, 0.78 + rng() * 0.08, 0.5], suelo: alturaT(x, y) - 0.2 }); i++;
    }
    // 7e. matas bajas por el campo (menos de 0,9 m: no tapan a nadie)
    for (let i = 0, nM = alta ? 260 : 110; i < nM; i++) { const s = rng() < 0.5 ? 1 : -1, u = (rng() * 2 - 1) * (CERCA3D + 40), d = 4.5 + rng() * 110; matas.push([u, s, d, 0.6 + rng() * 0.7, 0.45 + rng() * 0.4]); }
  }
  // En el puente de un carril no se planta nada dentro del río (ni tan cerca de la orilla que la copa quede encima del agua).
  const rio = g.estrecho && g.estrecho.puente ? (x, y, m) => { const q = g.ulDe(x, y); return q[1] < 92 + m && q[0] > g.estrecho.u0 + 1.5 - m && q[0] < g.estrecho.u1 - 1.5 + m; } : null;
  const enRio = g.sinPlantas ? (x, y, m) => !!(rio && rio(x, y, m)) || g.sinPlantas(x, y, m) : rio;      // ni en la vía férrea ni en el túnel
  const sinRio = (L, f) => { const q = L.filter(f); L.length = 0; L.push(...q); };
  if (enRio) {
    for (const t in arboles) sinRio(arboles[t], a => !enRio(a.x, a.y, 3.5));
    sinRio(lejanos, a => !enRio(a.x, a.y, 3.5)); if (rio) sinRio(matas, m => !(m[0] > g.estrecho.u0 + 0.5 && m[0] < g.estrecho.u1 - 0.5));
    if (g.sinPlantas) sinRio(matas, m => { const p = g.xy(m[0], -m[1] * (fuera(m[0], m[1]) + m[2])); return !g.sinPlantas(p[0], p[1], 1.5); });
  }
  // árboles-obstáculo (via.obstaculos de tipo 'arbol'): de la misma familia que el arbolado (plátano de carretera, o la «especie» que diga
  // la escena: 'redondo' | 'chopo' | 'pino'), con el tronco justo donde choca la simulación. No gasta el azar de lo demás.
  { const rO = azar(53);
    for (const o of g.obstaculos || []) if (o.tipo === 'arbol') for (const q of o.piezas) {
      const t = arboles[o.especie] ? o.especie : 'redondo', sL = o.lat < 0 ? 1 : -1, d = Math.abs(o.lat) - fuera(q.u, sL);
      arboles[t].push({ t, x: q.x, y: q.y, s: o.talla || 1.1, giro: rO() * TAU, c: [0.62, 0.78, 0.5], suelo: d <= 0 ? 0 : d < PD[PD.length - 1] ? altoFranja(q.u, sL, d) - 0.05 : alturaT(q.x, q.y) - 0.05 });
    }
  }
  if (CI) for (const l of [...Object.values(arboles), lejanos]) sinRio(l, a => { const q = g.ulDe(a.x, a.y); return Math.abs(q[1]) > CI.lado + 6 || Math.abs(q[0]) > CI.radio + 20; });      // los del campo que caen entre las casas sobran
  { const H = campo.Q.hoja, oto = campo.epoca === 'otono'; for (const l of [...Object.values(arboles), lejanos]) for (const a of l) a.c = oto && a.t === 'chopo' ? [1.5, 1.08, 0.3] : a.c.map((v, i) => v * H[i]); }
  const especies = {}, vegetales = new THREE.Group(); vegetales.name = 'vegetacion'; vegetales.visible = false; grupo.add(vegetales);
  {
    const mt = new THREE.Matrix4(), qt = new THREE.Quaternion(), rA = azar(31);
    // cada árbol y cada mata, en la versión que pide su distancia a la cámara (plantas.js)
    for (const t of ['redondo', 'chopo', 'pino']) {
      especies[t] = modeloArbol(t); const Ls = arboles[t]; if (!Ls.length) continue;
      vegetales.add(bosque(t, Ls.map((a, i) => ({ m: mt.compose(V3(a.x, a.suelo, -a.y), qt.setFromAxisAngle(ARRIBA, a.giro), V3(a.s, a.s * (0.92 + (i % 5) * 0.04), a.s)).clone(), c: a.c, sombra: true })), M).grupo);
    }
    if (matas.length && !CI) {
      const G = [comun('mata|v0', () => geoMata(azar(3), true)), comun('mata|v1', () => geoMata(azar(4), false))];
      vegetales.add(siembra({ nombre: 'matas', hasta: [18, 1e9], piezas: [{ nombre: 'matas', mat: M.hojas, geos: G, sombra: G[1] }], lista: matas.map(([u, s, d, an, al]) => {
        const p = g.xy(u, -s * (fuera(u, s) + d)), v = rA(), giro = rA() * TAU, k = 0.8 + rA() * 0.4;
        return { m: mt.compose(V3(p[0], (d < PD[PD.length - 1] ? altoFranja(u, s, d) : alturaT(p[0], p[1])) - 0.03, -p[1]), qt.setFromAxisAngle(ARRIBA, giro), V3(an, al, an * k)).clone(), c: [0.42 + v * 0.18, 0.54 + v * 0.12, 0.28 + v * 0.08], sombra: d < 45 };
      }) }).grupo);
    }
  }
  // hierbajos en la berma y la cuneta: tres rectángulos cruzados, de menos de 0,6 m de alto
  {
    const A = new Acu(), rH = azar(77), Ls = [], HASTA = alta ? 260 : 150;
    for (let k = 0; k < 3; k++) for (const sg of [1, -1]) {
      const c = Math.cos(k * 1.1), s = Math.sin(k * 1.1), i0 = A.n, u = k * 0.25;
      A.v(-0.5 * c, 0, -0.5 * s, 0, 1, 0, u, 1); A.v(0.5 * c, 0, 0.5 * s, 0, 1, 0, u + 0.25, 1); A.v(0.5 * c, 1, 0.5 * s, 0, 1, 0, u + 0.25, 0); A.v(-0.5 * c, 1, -0.5 * s, 0, 1, 0, u, 0);
      if (sg > 0) A.idx.push(i0, i0 + 1, i0 + 2, i0, i0 + 2, i0 + 3); else A.idx.push(i0, i0 + 2, i0 + 1, i0, i0 + 3, i0 + 2);
    }
    const paso = alta ? 0.8 : 1.7;
    for (const s of [1, -1]) for (let u = -HASTA + rH() * paso; u < HASTA; u += paso * (0.5 + rH())) { const d = (urb ? 0.3 : 0.9) + rH() * rH() * 7, p = g.xy(u, -s * (fuera(u, s) + d)); Ls.push([p[0], p[1], altoFranja(u, s, d)]); }
    for (const r of ramales) if (!r.frenado) for (let u = Math.max(r.u0, -HASTA); u < Math.min(r.u1, HASTA); u += paso * (0.5 + rH())) { const a = g.pavDer(u, 1), b = r.tierra(u); if (b - a < 2.4) continue; const p = g.xy(u, -(a + 0.9 + rH() * (b - a - 1.8))); Ls.push([p[0], p[1], -0.08]); }
    for (let i = 0, nS = alta ? 700 : 250; i < nS; i++) { const s = rH() < 0.5 ? 1 : -1, u = (rH() * 2 - 1) * HASTA, d = 8 + rH() * 120, p = g.xy(u, -s * (fuera(u, s) + d)); if (!ramales.some(r => u > r.u0 && u < r.u1 && s > 0 && d < 30)) Ls.push([p[0], p[1], d < 22 ? altoFranja(u, s, d) : alturaT(p[0], p[1])]); }
    if (enRio) sinRio(Ls, q => !enRio(q[0], q[1], 0.4));
    const im = new THREE.InstancedMesh(A.geo(), M.hierbajo, Ls.length), mt = new THREE.Matrix4(), qt = new THREE.Quaternion(), col = new THREE.Color();
    Ls.forEach(([x, y, h], i) => {
      const s = 0.6 + rH() * 0.7, v = rH();
      mt.compose(V3(x, h - 0.02, -y), qt.setFromAxisAngle(ARRIBA, rH() * TAU), V3(s, 0.24 + rH() * 0.26, s)); im.setMatrixAt(i, mt);
      im.setColorAt(i, col.setRGB(0.48 + v * 0.27, 0.58 + v * 0.24, 0.38 + v * 0.17));
    });
    im.name = 'hierbajos'; im.receiveShadow = true; vegetales.add(im);
  }
  // --- la ciudad: sobran la berma, la cuneta y las plantas del campo que caen dentro ---
  const ciudad = CI ? montaCiudad(CI, { grupo, renderer, calidad: op.calidad || 'alta', M, anis, tDetalle: UT.tDetalle }) : null;
  if (ciudad) grupo.traverse(o => { if (['berma', 'cuneta', 'borde-hierba', 'hierbajos', 'matas'].includes(o.name)) o.visible = false; else if (o.name === 'aceras') o.material = ciudad.acera; });

  // --- datos que se llevan con el grupo ---
  // El plano (para el mando del móvil): colores lisos, norte arriba, centrado en el origen; cubre «lado» metros.
  const lado = 2 * (g.Rout + 85);
  function pintaPlano(ctx, S) {
    const ppm = S / lado, X = x => S / 2 + x * ppm, Y = y => S / 2 - y * ppm, UM = lado * 0.75 + 80;
    ctx.fillStyle = `rgb(${COL.hierba})`; ctx.fillRect(0, 0, S, S);
    const cinta = (fa, fb, u0, u1, color) => {
      const us = est(Math.max(u0, -UM), Math.min(u1, UM)); if (us[us.length - 1] <= us[0]) return;
      ctx.fillStyle = color; ctx.beginPath();
      us.forEach((u, i) => { const p = g.xy(u, fa(u)); i ? ctx.lineTo(X(p[0]), Y(p[1])) : ctx.moveTo(X(p[0]), Y(p[1])); });
      for (let i = us.length - 1; i >= 0; i--) { const p = g.xy(us[i], fb(us[i])); ctx.lineTo(X(p[0]), Y(p[1])); }
      ctx.closePath(); ctx.fill();
    };
    const COLB = { asfalto: `rgb(${COL.asfalto})`, acera: '#a5a59d', mediana: '#6f8750', bici: '#8a3b30' };
    if (g.estrecho && g.estrecho.puente) cinta(() => -90, () => 90, g.estrecho.u0 + 1.5, g.estrecho.u1 - 1.5, '#4f86a6');      // el río, debajo de todo
    for (const b of bandas) {
      const ram = b.mat === 'asfalto' && ramales.find(r => r.r.u0 === b.u0 && r.r.u1 === b.u1);
      if (ram) cinta(u => -ram.fuera(u), u => -ram.tierra(u), ram.u0, ram.u1, COLB.asfalto);
      else cinta(b.a, b.b, b.u0 <= -L ? -LV : b.u0, b.u1 >= L ? LV : b.u1, COLB[b.mat] || COLB.asfalto);
    }
    for (const m of marcas) {
      const color = m.col === 'a' ? COL.amarillo : COL.marca;
      if (m.k === 'poli') { ctx.fillStyle = color; ctx.beginPath(); m.pts.forEach(([u, lat], i) => { const p = g.xy(u, lat); i ? ctx.lineTo(X(p[0]), Y(p[1])) : ctx.moveTo(X(p[0]), Y(p[1])); }); ctx.closePath(); ctx.fill(); continue; }
      const us = est(Math.max(m.u0, -UM), Math.min(m.u1, UM)); if (us[us.length - 1] <= us[0]) continue;
      ctx.strokeStyle = color; ctx.lineWidth = Math.max(1.3, m.an * ppm); ctx.lineCap = 'butt';
      ctx.setLineDash(m.tr ? [m.tr[0] * ppm, m.tr[1] * ppm] : []);
      ctx.beginPath(); us.forEach((u, i) => { const p = g.xy(u, typeof m.lat === 'function' ? m.lat(u) : m.lat); i ? ctx.lineTo(X(p[0]), Y(p[1])) : ctx.moveTo(X(p[0]), Y(p[1])); }); ctx.stroke();
    }
    ctx.setLineDash([]);
    if (g.obra) cinta(() => -g.obra.lado * 0.3, () => -g.obra.lado * (w - 0.15), g.obra.u0, g.obra.u1, 'rgba(232,120,24,0.8)');    // la obra, en naranja
    if (g.estrecho && g.estrecho.puente) for (const sg of [-1, 1]) cinta(u => sg * g.pavDer(u, -sg), u => sg * (g.pavDer(u, -sg) + 0.45), g.estrecho.u0 - 1.5, g.estrecho.u1 + 1.5, '#d9d6cc');   // pretiles
  }
  let lienzoPlano = null;
  const ud = { pintaPlano,
    ciudad, isletas: [], farolas, semaforos: [],
    info: { lado, ppm: LIENZO / lado, pxMarcas: 0, tipo: 'tramo', clase: g.clase, finCarretera: L, terreno: MARGEN, calidad: alta ? 'alta' : 'media', ms: {} },
  };
  Object.defineProperty(ud, 'lienzo', { enumerable: false, get() {
    if (!lienzoPlano && !liberado) { lienzoPlano = lienzoNuevo(LIENZO, LIENZO); pintaPlano(lienzoPlano.getContext('2d', { willReadFrequently: true }), LIENZO); lienzos.push(lienzoPlano); }
    return lienzoPlano;
  } });
  ud.techo = techoDe(g);      // el túnel, si lo hay: ambiente.js no deja que llueva ni nieve dentro
  grupo.userData = ud;

  // --- ambiente ---
  let paisaje = null, gentio = null, otra = null, simP = null; const ultimo = { amb: 'dia', T: null };
  function ponAmbiente(amb, T) {      // T: como en suelo.js
    ultimo.amb = amb; ultimo.T = T || null; if (paisaje) paisaje.ponAmbiente(T, amb); if (gentio) gentio.ponAmbiente(T, amb); if (otra) otra.ponAmbiente(T, amb);
    const a = amb === 'noche' || amb === 'niebla' ? amb : 'dia';
    M.lente.emissiveIntensity = a === 'noche' ? (CI ? 2.6 : 6) : T ? 1.2 * T.niebla : a === 'niebla' ? 1.2 : 0; if (ciudad) ciudad.ponAmbiente(amb, T);
    U.uFrio.value = T ? T.frio : amb === 'dia' ? 1 : 0;      // el sol de día es cálido: sin compensarlo el asfalto salía marrón
    U.uHumedo.value = Math.max(humedoBase, T ? T.mojado : 0, (amb === 'lluvia' && !T) || (a === 'noche' && g.firme === 'mojado') ? 1 : a === 'niebla' && !T ? 0.5 : 0);      // de noche y mojado, el suelo devuelve las luces
  }
  // semáforos de obra: cada uno enseña lo que le toca a su sentido en el segundo t (g.luzObra)
  function ponTiempo(t) {
    const T = ultimo.T; latido({ sol: T ? (T.hora === 'noche' ? 0 : T.hora === 'dia' ? 1 : 0.5) * (1 - (T.tapado || 0)) : 1, viento: g.viento ? 1.5 : T && (T.lluvia || T.nieve || T.granizo) ? 0.95 : 0.6 }); if (paisaje) paisaje.paso(t); if (gentio) gentio.paso(t); if (otra) otra.paso(t);
    for (const l of lucesObra) { const e = g.luzObra(l.s, t || 0); for (const k of ['rojo', 'ambar', 'verde']) l[k].emissiveIntensity = k === e ? 2.6 : 0; }
  }
  ponTiempo(0);

  // --- lo que llega después: texturas, árboles, desgaste y parcelas ---
  const pide = async (archivo, srgb) => { try { const t = await textura(archivo, srgb, anis); return liberado ? null : t; } catch (e) { console.warn('suelo_tramo.js: no se ha podido cargar ' + archivo); return null; } };      // se bajan una vez y se quedan para las demás escenas
  const viste = async (mat, base, res, tam, color, conRug, relieve = 1) => {
    const [d, nn, r] = await Promise.all([pide(`${base}_diff_${res}.jpg`, true), pide(`${base}_nor_gl_${res}.jpg`), conRug ? pide(`${base}_rough_${res}.jpg`) : null]);
    if (liberado || !d) return null;
    for (const t of [d, nn, r]) if (t) t.repeat.set(1 / tam, 1 / tam);
    mat.map = d; mat.color.set(color);
    if (nn) { mat.normalMap = nn; mat.normalScale.set(relieve, relieve); }
    if (r) { mat.roughnessMap = r; mat.roughness = 1; }
    mat.needsUpdate = true;
    return { d, n: nn, r };
  };
  // --- el campo con vida (paisaje.js): fincas, arbolado, cortijos, montes, pájaros… Aquí solo se le dice por dónde va la carretera ---
  async function poneCampo() {
    const p0 = g.xy(0, 0), R = g.Rout, sueltas = []; for (const q of (op.esc && op.esc.via && op.esc.via.cintas) || []) for (let i = 1; i < (q.p || []).length; i++) { const [a, b] = [q.p[i - 1], q.p[i]], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 8)); for (let k = 0; k <= n; k++) { const f = k / n, z = g.xy(a[0] + (b[0] - a[0]) * f, -(a[1] + (b[1] - a[1]) * f)); sueltas.push([z[0], z[1], (q.ancho || 7) / 2 + 5]); } }
    const dist = (x, y) => { const q = g.ulDe(x, y), s = q[2] > 0 ? 1 : -1; let d = q[1] - fuera(q[0], s); for (const z of sueltas) d = Math.min(d, Math.hypot(x - z[0], y - z[1]) - z[2] + 5); return d; };
    const libre = (x, y, m) => { if (enRio && enRio(x, y, m)) return false; for (const z of sueltas) if (Math.hypot(x - z[0], y - z[1]) < z[2] + m) return false; if (HU) { const q = g.ulDe(x, y); if (q[0] > HU.u0 - 5 && q[0] < HU.u1 + 5 && (q[2] > 0 ? 1 : -1) === (HU.s ?? 1) && q[1] < HU.fuera + 8) return false; } if (g.tunel) { const q = g.ulDe(x, y); if (q[0] > g.tunel.u0 - 12 && q[0] < g.tunel.u1 + 12 && q[1] < 60) return false; } return true; };
    // ¿cabe algo de h metros de alto ahí sin tapar? Del lado de la cámara de partida, solo si queda por debajo de su mirada; por dentro de una curva, lejos
    const cabe = (x, y, h) => { const q = g.ulDe(x, y), s = q[2] > 0 ? 1 : -1, d = q[1] - fuera(q[0], s); if (h <= 1.3) return true; if (d < 20 + h * 1.6) return false; if (s > 0 && Math.abs(q[0]) < 2.2 * R + 60 && d < 2.6 * R + 70 && h > 0.1 * d) return false; for (const c of g.curvas) if (c.radio < 600 && s === (c.lado === 'izq' ? -1 : 1) && q[0] > c.u0 - 60 && q[0] < c.u1 + 60 && d < 62) return false; return true; };
    const p = await montaPaisaje({ semilla: semillaDe(JSON.stringify((op.esc && op.esc.via) || g.clase)), campo, U: UC, dist, libre, cabe, M, soloLejos: !!CI, calidad: op.calidad || 'alta', anis: Math.min(8, anis), tTierra: M.grava.map, pausa, liberado: () => liberado, eje: [p0[0], p0[1], p0[2]], largo: Math.min(900, L - 40),
      alto: (x, y) => { const q = g.ulDe(x, y), s = q[2] > 0 ? 1 : -1, d = q[1] - fuera(q[0], s); return d < PD[PD.length - 1] ? altoFranja(q[0], s, Math.max(0, d)) : alturaT(x, y); }, altoReal: (x, y) => alturaT(x, y) + (g.relieve ? g.alturaEn(x, y) : 0), borde: (u, s, d) => g.xy(u, -s * (fuera(u, s) + d)) });
    if (!p) return; if (liberado) { p.libera(); return; } paisaje = p; grupo.add(p.grupo); visteNieve(p.grupo); p.ponAmbiente(ultimo.T, ultimo.amb);
  }
  const pueblaCalle = () => { if (!CI || gentio || liberado) return; try { gentio = montaGente(CI, { grupo, calidad: op.calidad || 'alta', z: CI.tramo ? 0.14 : g.plataforma ? 0.02 : 0.152 }); if (simP) gentio.ponSim(...simP); gentio.ponAmbiente(ultimo.T, ultimo.amb); } catch (e) { console.error('gente_calle.js:', e); } };
  function ponSim(...q) { simP = q; if (paisaje) paisaje.ponSim(...q); if (gentio) gentio.ponSim(...q); if (otra) otra.ponSim(...q); }      // app.js, al cambiar de versión: despeja por donde va a pasar alguien
  const t0 = performance.now(), ms = ud.info.ms;
  async function despues() {
    const R = alta ? '2k' : '1k', tareas = [];
    tareas.push(viste(M.asfalto, 'asphalt_04', R, 4.04, 0xbcbbb9, true, 1.1).then(t => {
      if (!t) return;                                    // la pintura lleva la misma textura: salta donde el árido sobresale
      M.pintura.map = t.d; if (t.n) { M.pintura.normalMap = t.n; M.pintura.normalScale.set(0.7, 0.7); } M.pintura.needsUpdate = true;
    }));
    tareas.push(viste(M.terreno, 'grass_ground', '1k', 2.5, 0xc6ea9a, false, 0.9).then(t => {
      if (!t) return; const m = M.hierbaBorde; m.map = t.d; m.normalMap = t.n; m.normalScale.copy(M.terreno.normalScale); m.color.copy(M.terreno.color); m.needsUpdate = true;
    }));
    tareas.push(viste(M.grava, 'gravelly_sand', '1k', 2.4, 0xb9c0c6, false, 1));
    if (urb) tareas.push(viste(M.adoquin, 'rectangular_paving', '1k', 2, 0xe2e6ee, false, 1));
    tareas.push(viste(M.corteza, 'bark_brown_02', '1k', 1, 0xb0a79c, false, 1).then(t => { if (t) { t.d.repeat.set(1, 1 / 1.6); t.n.repeat.set(1, 1 / 1.6); } }));
    tareas.push(atlasPlantas(anis).then(async h => {
      if (liberado || !h) return;
      M.hojas.map = h.tex; M.hojas.needsUpdate = true;
      M.hierbajo.map = comun('hierba', () => hazHierba(anis)); M.hierbajo.needsUpdate = true;
      vegetales.visible = true;
      await pausa(); if (liberado) return;
      if (renderer) carteles();
      ms.arboles = Math.round(performance.now() - t0);
    }));
    await Promise.all(tareas); if (liberado) return;
    if (CI) { await pausa(); pueblaCalle(); }
    else if (g.auto) { try { otra = montaOtraCalzada(g, { esc: op.esc, grupo, calidad: op.calidad || 'alta', alto: (x, y) => (g.relieve ? g.alturaEn(x, y) : 0) }); } catch (e) { console.error('otra_calzada.js:', e); } if (otra) { visteNieve(grupo.getObjectByName('lejana-otra-calzada')); otra.ponAmbiente(ultimo.T, ultimo.amb); if (simP) otra.ponSim(...simP); } }
    try { await poneCampo(); } catch (e) { console.error('paisaje.js:', e); } if (liberado) return;
    ms.texturas = Math.round(performance.now() - t0);
    await pausa(); if (liberado) return;
    { const dg = pintaDesgaste(g, azar(41 + g.N)), t = texDatos(dg.datos, dg.W, dg.H, THREE.RGBAFormat); t.wrapS = THREE.RepeatWrapping; t.needsUpdate = true; const v = U.tDesgaste.value; U.tDesgaste.value = t; v.dispose(); texturas.splice(texturas.indexOf(v), 1); }
    await pausa(); if (liberado) return;
    { const t = texLienzo(pintaCampo(1024, azar(53), EJ)); t.colorSpace = THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping; const v = UT.tCampo.value; UT.tCampo.value = t; v.dispose(); texturas.splice(texturas.indexOf(v), 1); }
    ms.desgaste = ms.todo = Math.round(performance.now() - t0);
  }
  // Carteles de los árboles lejanos (como en suelo.js): una foto de cada especie a una textura y rectángulos cruzados.
  function carteles() {
    if (!lejanos.length) return;
    const S = alta ? 1024 : 512, rt = new THREE.WebGLRenderTarget(S * 2, S * 2, { samples: 4, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter });
    rt.texture.anisotropy = Math.min(4, anis); blancos.push(rt);
    const esc = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 200), sol = new THREE.DirectionalLight(0xffffff, 1.5);
    sol.position.set(-0.6, 1, 0.7); esc.add(new THREE.HemisphereLight(0xffffff, 0x7b866a, 2.2), sol);
    cam.position.set(0, 0, 80);
    const antes = { rt: renderer.getRenderTarget(), color: renderer.getClearColor(new THREE.Color()), alfa: renderer.getClearAlpha(), auto: renderer.autoClear };
    const orden = ['redondo', 'chopo', 'pino', 'redondo'], celdas = {};
    const mezcla = M.hojas.blending; M.hojas.blending = THREE.NoBlending;      // aquí sí hace falta que la hoja escriba su transparencia (plantas.js la deja fuera)
    renderer.autoClear = false; renderer.setClearColor(0x33441f, 0);
    rt.scissorTest = false; rt.viewport.set(0, 0, S * 2, S * 2); renderer.setRenderTarget(rt); renderer.clear();
    rt.scissorTest = true;
    orden.forEach((t, i) => {
      const e = especies[t], a = new THREE.Mesh(e.tronco, M.corteza), b = new THREE.Mesh(e.copa, M.hojas);
      a.rotation.y = b.rotation.y = i === 3 ? 2.1 : 0; esc.add(a, b);
      cam.left = -e.lado / 2; cam.right = e.lado / 2; cam.bottom = 0; cam.top = e.lado; cam.updateProjectionMatrix();
      rt.viewport.set((i % 2) * S, (i >> 1) * S, S, S); rt.scissor.copy(rt.viewport);
      renderer.setRenderTarget(rt); renderer.render(esc, cam); esc.remove(a, b);
      (celdas[t] = celdas[t] || []).push([(i % 2) * 0.5, (i >> 1) * 0.5]);
    });
    renderer.setRenderTarget(antes.rt); renderer.setClearColor(antes.color, antes.alfa); renderer.autoClear = antes.auto; M.hojas.blending = mezcla;
    sol.dispose();
    const A = new Acu(true);
    for (const a of lejanos) {
      const e = especies[a.t], cs = celdas[a.t], [u0, v0] = cs[(a.x * 7 + a.y * 3 | 0) & 1 ? cs.length - 1 : 0], Lc = e.lado * a.s, y0 = a.suelo - 0.02 * Lc;
      A.c = [a.c[0] * 1.25, a.c[1] * 1.2, a.c[2] * 1.25];
      for (let k = 0; k < 2; k++) {
        const an = a.giro + k * Math.PI / 2, dx = Math.cos(an) * Lc / 2, dz = Math.sin(an) * Lc / 2;
        for (const s of [1, -1]) {
          const i0 = A.n;
          A.v(a.x - dx * s, y0, -a.y - dz * s, 0, 1, 0, u0 + 0.002, v0 + 0.002); A.v(a.x + dx * s, y0, -a.y + dz * s, 0, 1, 0, u0 + 0.498, v0 + 0.002);
          A.v(a.x + dx * s, y0 + Lc, -a.y + dz * s, 0, 1, 0, u0 + 0.498, v0 + 0.498); A.v(a.x - dx * s, y0 + Lc, -a.y - dz * s, 0, 1, 0, u0 + 0.002, v0 + 0.498);
          A.idx.push(i0, i0 + 1, i0 + 2, i0, i0 + 2, i0 + 3);
        }
      }
    }
    M.cartel.map = rt.texture; M.cartel.needsUpdate = true;
    malla(A.geo(), M.cartel, 'arboles-lejanos', false, false);
  }
  // --- relieve: cuando la vía tiene cuesta o cambio de rasante (g.relieve), todo lo construido se sube a la altura de la calzada
  //     en su sitio. En una vía llana no hace nada. Se llama al acabar lo inmediato y otra vez al acabar lo que llega después. ---
  let farolasSubidas = false;
  function subeTodo() {
    if (!g.relieve) return;
    const mt = new THREE.Matrix4();
    if (!farolasSubidas) { farolasSubidas = true; for (const f of farolas) f.y += g.alturaEn(f.x, -f.z); }
    grupo.traverse(o => {
      if (o === grupo || o.userData.subido) return;
      if (o.isInstancedMesh) {
        for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, mt); mt.elements[13] += g.alturaEn(mt.elements[12], -mt.elements[14]); o.setMatrixAt(i, mt); }
        o.instanceMatrix.needsUpdate = true; o.userData.subido = true;
      } else if (o.isMesh || o.isLine || o.isPoints) {
        o.userData.subido = true;
        if (o.position.lengthSq() > 0) { o.position.y += g.alturaEn(o.position.x, -o.position.z); return; }
        const Q = o.geometry && o.geometry.attributes.position; if (!Q || o.geometry.userData.subida) return;
        o.geometry.userData.subida = true;
        // cada vértice sube lo que toca en su sitio y su normal se inclina con la cuesta (así la luz casa en la rampa y en la loma).
        // El terreno general, de celdas grandes, va unos centímetros más bajo: entre dos vértices no llega a asomar por encima de la vía.
        const N = o.geometry.attributes.normal, VG = g.vaguada, honda = VG ? VG.hondo / VG.ancho ** 2 * CELDA * CELDA / 4 : 0, baja = o.name === 'terreno' ? (alta ? 0.05 : 0.14) + (honda > 0.3 ? honda * 1.1 : 0) : 0;      // honda: en una hondonada muy cerrada la cuerda entre dos vértices del terreno taparía la vía
        for (let i = 0; i < Q.count; i++) {
          const r = FR && o.name === 'terreno' ? [g.alturaBase(Q.getX(i), -Q.getZ(i)) - 0.1, 0, 0] : g.relieveEn(Q.getX(i), -Q.getZ(i)); Q.setY(i, Q.getY(i) + r[0] - baja);
          if (N) { const ny = N.getY(i), nx = N.getX(i) - r[1] * ny, nz = N.getZ(i) + r[2] * ny, l = Math.hypot(nx, ny, nz) || 1; N.setXYZ(i, nx / l, ny / l, nz / l); }
        }
        Q.needsUpdate = true; if (N) N.needsUpdate = true; o.geometry.computeBoundingSphere(); o.geometry.computeBoundingBox();
      }
    });
  }
  subeTodo();
  const listo = despues().then(() => { subeTodo(); if (simP) ponSim(...simP); }).catch(e => console.error('suelo_tramo.js:', e));

  function libera() {
    if (liberado) return; liberado = true; if (ciudad) ciudad.libera(); if (paisaje) paisaje.libera(); if (gentio) gentio.libera(); if (otra) otra.libera();
    const geos = new Set(), mts = new Set(Object.values(M));
    grupo.traverse(o => {
      if (o.geometry) geos.add(o.geometry);
      if (o.material) for (const m of (Array.isArray(o.material) ? o.material : [o.material])) mts.add(m);
      if (o.isInstancedMesh) o.dispose();
    });
    geos.forEach(x => x.dispose()); mts.forEach(x => x.dispose()); texturas.forEach(t => t.dispose()); blancos.forEach(t => t.dispose());
    for (const c of lienzos) c.width = c.height = 0;
    grupo.removeFromParent(); grupo.clear(); grupo.userData = {};
  }
  visteNieve(grupo);      // antes de que se preparen los sombreadores: si se hace al nevar, hay que prepararlos todos otra vez
  return { grupo, libera, ponAmbiente, ponTiempo, ponSim, listo };
}

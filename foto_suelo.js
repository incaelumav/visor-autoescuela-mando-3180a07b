// foto_suelo.js — detalle fotográfico para los suelos y muros de los «Lugares reales» (planta.js) y para las fachadas (ciudad.js).
// El color sigue siendo el de cada sitio; la foto (Poly Haven, CC0) pone encima el grano, las juntas, la suciedad y el relieve.
//   viste(mat, 'baldosa', { nivel, anis })   mat: MeshStandardMaterial cuyas uv van en metros. Hasta que llega la foto se ve como estaba.
//   HUMEDO.value                              0 seco … 1 mojado: oscurece y abrillanta todos estos suelos (lo pone suelo.js)
import * as THREE from 'three';
import { comun, textura } from './plantas.js?v=0bb116a565';
import { texturaDetalle, GLSL_DETALLE } from './materiales_suelo.js?v=0bb116a565';
export const HUMEDO = { value: 0 };
// foto, metros que cubre, fuerza del color, relieve, 1 si se puede girar para que no se repita, 1 si es asfalto
const FOTOS = {
  asfalto: ['asphalt_04', 4.04, 0.8, 1, 1, 1], baldosa: ['square_concrete_pavers', 1.2, 0.95, 1.1, 0, 0],
  hormigon: ['concrete_wall_006', 3.4, 0.6, 0.8, 1, 0], hormigonLiso: ['concrete_floor_02', 2, 0.75, 0.7, 1, 0], hierba: ['grass_ground', 2.5, 1, 1.5, 1, 3], solar: ['gravelly_sand', 2.6, 0.9, 1.1, 1, 0], tierra: ['dirt', 2.4, 0.95, 1.2, 1, 0],
  arena: ['gravelly_sand', 2, 0.6, 0.7, 1, 0], pintura: ['asphalt_04', 4.04, 0.4, 0.9, 1, 2], ladrillo: ['red_brick', 1.5, 1, 1.2, 0, 0], enfoscado: ['painted_plaster_wall', 2.6, 0.7, 0.7, 1, 0], corteza: ['bark_brown_02', 1, 0.95, 1.1, 1, 0], palmera: ['palm_tree_bark', 0.8, 0.9, 1.2, 0, 0],
};
const blanco = (c, srgb) => comun('foto|' + c + srgb, () => { const t = new THREE.DataTexture(new Uint8Array(c), 1, 1); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; });
export const detalleDe = (nivel, anis) => comun('detalle' + (nivel >= 2) + anis, () => texturaDetalle(nivel >= 2 ? 1024 : 512, anis));
// relieve de una foto cuyas uv son «uv»: la base sale de las derivadas, así vale para suelos, muros y taludes
export const GLSL_RELIEVE = `
vec3 relieveFoto( vec3 n, vec3 t, vec2 uv, vec3 ojo ) {
  vec3 q0 = dFdx( ojo ), q1 = dFdy( ojo ); vec2 s0 = dFdx( uv ), s1 = dFdy( uv );
  vec3 q1p = cross( q1, n ), q0p = cross( n, q0 ), T = q1p * s0.x + q0p * s1.x, B = q1p * s0.y + q0p * s1.y; float d = max( dot( T, T ), dot( B, B ) );
  if ( d <= 0.0 ) return n; return normalize( ( T * t.x + B * t.y ) * inversesqrt( d ) + n * t.z );
}`;
export function viste(mat, cual, { nivel = 2, anis = 8 } = {}) {
  const f = FOTOS[cual]; if (!f || nivel < 1) return mat; const [nom, m, k, rel, gira, asf] = f, liso = nivel < 2;
  const U = { tFo: { value: blanco([255, 255, 255, 255], true) }, tFoN: { value: blanco([128, 128, 255, 255], false) }, tDetalle: { value: detalleDe(nivel, anis) }, uFo: { value: new THREE.Vector3(1 / m, 0, 0) }, uFoH: HUMEDO };
  mat.userData.foto = [cual, { nivel, anis }]; const antes = mat.onBeforeCompile;
  mat.onBeforeCompile = (sh, r) => {
    if (antes) antes.call(mat, sh, r); Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vFo;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvFo = uv;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
uniform sampler2D tFo, tFoN, tDetalle; uniform vec3 uFo; uniform float uFoH; varying vec2 vFo;
${liso ? '#define DETALLE_LIGERO\n' : ''}${GLSL_DETALLE}${GLSL_RELIEVE}
float foW, foL, foM;`)
      .replace('#include <map_fragment>', `#include <map_fragment>
{
  vec2 a = vFo * uFo.x, b = GIRA_D * vFo * uFo.x * 0.71 + 0.37; vec4 g1 = texture2D( tDetalle, vFo / 37.0 ), g2 = texture2D( tDetalle, vFo.yx / 9.3 );
  foW = ${gira ? 'smoothstep( 0.4, 0.6, g2.g )' : '0.0'}; vec3 media = max( textureLod( tFo, vec2( 0.5 ), 14.0 ).rgb, vec3( 0.004 ) ), fo = texture2D( tFo, a ).rgb;
  ${gira ? 'fo = mix( fo, texture2D( tFo, b ).rgb, foW );' : ''}
  fo = clamp( fo / media, 0.0, 2.6 ); foL = mix( 1.0, dot( fo, vec3( 0.3, 0.55, 0.15 ) ), uFo.y ); foM = g1.g + g2.g - 1.0;
  diffuseColor.rgb *= mix( vec3( 1.0 ), fo, uFo.y );
  ${asf === 2 ? 'diffuseColor.rgb = mix( vec3( 0.16 ), diffuseColor.rgb, pinturaGastada( 1.0, vFo, 0.75 ) );' : ''}
  ${asf === 3 ? 'detalleCesped( diffuseColor.rgb, vFo );' : ''}
  ${asf === 1 ? `float grD, giD; vec3 cA = diffuseColor.rgb; detalleAsfalto( cA, vFo, grD, giD ); diffuseColor.rgb = mix( diffuseColor.rgb, cA * 1.16, min( 1.0, uFo.y * 0.62 ) );` : 'diffuseColor.rgb *= clamp( 1.0 + 0.26 * foM, 0.88, 1.1 );'}
  diffuseColor.rgb *= 1.0 - 0.38 * uFoH;
}`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp( roughnessFactor * mix( 1.0, 1.12 - 0.12 * foL, 0.8 ) - uFoH * ( 0.52 + 0.5 * foM ), 0.1, 1.0 );')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{ vec2 a = vFo * uFo.x; vec3 t = texture2D( tFoN, a ).xyz * 2.0 - 1.0;
  ${gira ? 'vec3 u = texture2D( tFoN, GIRA_D * a * 0.71 + 0.37 ).xyz * 2.0 - 1.0; u.xy = u.xy * GIRA_D; t = mix( t, u, foW );' : ''}
  t.xy *= uFo.z * ( 1.0 - 0.6 * uFoH ); normal = relieveFoto( normal, t, vFo, - vViewPosition ); }`);
  };
  const base = mat.customProgramCacheKey; mat.customProgramCacheKey = () => 'foto' + gira + asf + liso + (antes && antes.length ? base.call(mat) : '');
  Promise.all([textura(nom + '_diff_1k.jpg', true, anis), textura(nom + '_nor_gl_1k.jpg', false, anis)]).then(([d, n]) => { U.tFo.value = d; U.tFoN.value = n; U.uFo.value.set(1 / m, k, rel); }).catch(e => console.warn('foto_suelo.js: no ha llegado ' + nom, e));
  return mat;
}

// Fachadas (ciudad.js): el dibujo del atlas manda en huecos y carpintería; en el muro, el ladrillo es la foto a su tamaño y el enfoscado lleva su relieve y sus regueros de lluvia.
export function detalleFachada(mat, anis) {
  const U = { tLa: { value: blanco([255, 255, 255, 255], true) }, tLaN: { value: blanco([128, 128, 255, 255], false) }, tEn: { value: blanco([255, 255, 255, 255], true) }, tEnN: { value: blanco([128, 128, 255, 255], false) }, uFa: { value: 0 } };
  const antes = mat.onBeforeCompile, clave = mat.customProgramCacheKey;
  mat.onBeforeCompile = (sh, r) => {
    antes.call(mat, sh, r); Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vFm;\nvarying vec3 vFn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvFm = position; vFn = normal;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
uniform sampler2D tLa, tLaN, tEn, tEnN; uniform float uFa; varying vec3 vFm; varying vec3 vFn;${GLSL_RELIEVE}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{
  vec3 nF = normalize( vFn ); vec2 m = abs( nF.y ) > 0.5 ? vFm.xz : vec2( dot( vFm.xz, vec2( nF.z, - nF.x ) ), vFm.y ), uL = m / 1.5, uE = m / 2.6;
  vec3 la = texture2D( tLa, uL ).rgb, laN = texture2D( tLaN, uL ).xyz * 2.0 - 1.0, en = texture2D( tEn, uE ).rgb, enN = texture2D( tEnN, uE ).xyz * 2.0 - 1.0; float re = texture2D( tEn, vec2( m.x / 1.7, m.y / 13.0 ) + 0.31 ).g, gr = texture2D( tEn, m.yx / 11.0 ).g;
  vec3 mL = max( textureLod( tLa, vec2( 0.5 ), 14.0 ).rgb, vec3( 0.004 ) ), mE = max( textureLod( tEn, vec2( 0.5 ), 14.0 ).rgb, vec3( 0.004 ) );
  vec2 cF = floor( vMapUv * vec2( 16.0, 8.0 ) ); float fila = 7.0 - cF.y, muro = uFa * ( 1.0 - smoothstep( 0.02, 0.2, metalnessFactor ) ) * step( cristalZ(), 0.5 );
  bool lad = fila > 4.5 && fila < 5.5 && cF.x > 0.5 && cF.x < 2.5, medio = fila > 4.5 && ! ( fila < 5.5 && cF.x > 7.5 && cF.x != 9.0 );
  if ( lad ) { diffuseColor.rgb = mix( diffuseColor.rgb, ( cF.x < 1.5 ? vec3( 0.30, 0.118, 0.075 ) : vec3( 0.56, 0.37, 0.19 ) ) * clamp( la / mL, 0.0, 2.4 ) * vColor.rgb, uFa ); normal = relieveFoto( normal, vec3( laN.xy * 1.1 * uFa, laN.z ), uL, - vViewPosition ); }
  else if ( medio ) {
    float f = 1.0 + 0.55 * ( en.g / mE.g - 1.0 ) + 0.3 * ( re / mE.g - 1.0 ) + 0.4 * ( gr / mE.g - 1.0 );
    diffuseColor.rgb *= mix( 1.0, clamp( f, 0.72, 1.12 ), muro ); normal = relieveFoto( normal, vec3( enN.xy * 0.9 * muro, enN.z ), uE, - vViewPosition );
  }
}`).replace('cristalZ()', 'vCz.x');
  };
  mat.customProgramCacheKey = () => clave.call(mat) + '-foto';
  Promise.all([textura('red_brick_diff_1k.jpg', true, anis), textura('red_brick_nor_gl_1k.jpg', false, anis), textura('painted_plaster_wall_diff_1k.jpg', true, anis), textura('painted_plaster_wall_nor_gl_1k.jpg', false, anis)]).then(([a, b, c, d]) => { U.tLa.value = a; U.tLaN.value = b; U.tEn.value = c; U.tEnN.value = d; U.uFa.value = 1; }).catch(e => console.warn('foto_suelo.js: sin fotos de fachada', e));
}

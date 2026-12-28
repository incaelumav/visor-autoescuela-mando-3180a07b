// vida.js — lo común del «Entorno con vida»: el viento, las sombras de las nubes, el reloj y el interruptor. Lo usan suelo.js, suelo_tramo.js,
// paisaje.js (el campo) y gente_calle.js (la ciudad). Nada de esto entra en la simulación ni en las zonas de visión: solo se dibuja.
//
//   conViento(mat, k)       las hojas y las hierbas de ese material se mueven con el viento (k: cuánto; en tarjetas, el pie no se mueve)
//   conNubes(mat)           la sombra de las nubes le corre por encima (solo de lejos: cerca de la cámara no, porque a los coches no les cae)
//   latido(t, datos)        una vez por fotograma. t: segundo de la escena
//   ponVida(si), hayVida()  el interruptor; alCambiarVida(f) avisa a quien tenga algo que quitar o poner
//   reloj()                 segundos que no se paran ni saltan (window.relojVida() manda, si alguien graba a cámara lenta)
import * as THREE from 'three';

export const U_VIDA = { uReloj: { value: 0 }, uViento: { value: 1 }, uNube: { value: 0 }, uVida: { value: 1 } };
export const reloj = () => (typeof window !== 'undefined' && typeof window.relojVida === 'function' ? window.relojVida() : performance.now() / 1000) % 7200;
const oyen = new Set(); let puesta = true;
{ const P = typeof location !== 'undefined' ? new URLSearchParams(location.search) : null; let g = null; try { g = localStorage.getItem('autoescuela-vida'); } catch (e) { /* sin almacén */ } puesta = P && P.has('vida') ? P.get('vida') !== '0' : g !== '0'; U_VIDA.uVida.value = puesta ? 1 : 0; }
export const hayVida = () => puesta;
export function ponVida(si, guarda = true) { puesta = !!si; U_VIDA.uVida.value = puesta ? 1 : 0; if (guarda) try { localStorage.setItem('autoescuela-vida', puesta ? '1' : '0'); } catch (e) { /* sin almacén */ } for (const f of oyen) f(puesta); }
export function alCambiarVida(f) { oyen.add(f); return () => oyen.delete(f); }
// datos: { sol: 0..1 cuánto sol hay (sin sol no hay sombra de nubes), viento: 0..1 }
export function latido(datos = {}) { U_VIDA.uReloj.value = reloj(); const s = puesta ? datos.sol ?? 0 : 0, v = puesta ? datos.viento ?? 0.6 : 0; U_VIDA.uNube.value += (s - U_VIDA.uNube.value) * 0.05; U_VIDA.uViento.value += (v - U_VIDA.uViento.value) * 0.05; }

// ---------- sombreadores ----------
// Racha: un frente que cruza el campo; el temblor va aparte. El desplazamiento es en metros del mundo, igual para todas las copias.
const VIENTO = `
uniform float uReloj; uniform float uViento;
vec3 sopla( vec3 p, float alto, float k ) {
  float a = dot( p.xz, vec2( 0.8, 0.6 ) ), racha = 0.55 + 0.45 * sin( a * 0.055 - uReloj * 0.9 ) * sin( p.x * 0.021 + uReloj * 0.31 );
  float on = sin( a * 0.35 - uReloj * 2.1 ), te = sin( p.x * 2.3 + p.z * 1.7 + p.y * 1.9 + uReloj * 5.3 ) * 0.35;
  return vec3( 0.8, -0.12, 0.6 ) * ( ( 0.55 + 0.45 * on + te ) * racha * alto * k * uViento );
}`;
const encadena = (mat, clave, f) => {
  const antes = mat.onBeforeCompile, k0 = mat.customProgramCacheKey; mat.onBeforeCompile = function (sh, r) { antes.call(this, sh, r); f(sh); };
  mat.onBeforeCompile.toString = () => String(antes);      // nieve.js reconoce cada material por el texto de su sombreador
  mat.customProgramCacheKey = function () { return k0.call(this) + clave; };
  if (k0 === THREE.Material.prototype.customProgramCacheKey) { const s = String(antes); mat.customProgramCacheKey = () => s + clave; }
  return mat;
};
// metros: la altura (de la planta, sin escalar) que hace falta para moverse del todo; las tarjetas de hierba miden 1
export function conViento(mat, k = 0.05, metros = 1) {
  const n = x => x.toFixed(4);
  return encadena(mat, '|viento' + n(k) + n(metros), sh => {
    Object.assign(sh.uniforms, U_VIDA);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>' + VIENTO).replace('#include <project_vertex>', `#include <project_vertex>
{ vec4 pV = vec4( transformed, 1.0 );
#ifdef USE_INSTANCING
  pV = instanceMatrix * pV;
#endif
  pV = modelMatrix * pV; float altoV = clamp( position.y / ${n(metros)}, 0.0, 1.6 );
  mvPosition.xyz += mat3( viewMatrix ) * sopla( pV.xyz, altoV * altoV, ${n(k)} ); gl_Position = projectionMatrix * mvPosition; }`);
  });
}
export const GLSL_NUBE = `
uniform float uNube; uniform float uRelojN;
float azN( vec2 p ) { p = fract( p * vec2( 0.1031, 0.1137 ) ); p += dot( p, p.yx + 33.33 ); return fract( ( p.x + p.y ) * p.x * 7.13 ); }
float ruN( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( azN( i ), azN( i + vec2( 1.0, 0.0 ) ), f.x ), mix( azN( i + vec2( 0.0, 1.0 ) ), azN( i + vec2( 1.0, 1.0 ) ), f.x ), f.y ); }
float nubeN( vec3 p, float d ) { vec2 q = p.xz / 170.0 - vec2( 0.045, 0.034 ) * uRelojN; float n = ruN( q ) * 0.65 + ruN( q * 2.7 + 5.0 ) * 0.35; return 1.0 - 0.5 * uNube * smoothstep( 0.5, 0.66, n ) * smoothstep( 45.0, 130.0, d ); }`;
export function conNubes(mat) {
  return encadena(mat, '|nubes', sh => {
    sh.uniforms.uNube = U_VIDA.uNube; sh.uniforms.uRelojN = U_VIDA.uReloj;
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>' + GLSL_NUBE)
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= nubeN( cameraPosition - vViewPosition * mat3( viewMatrix ), length( vViewPosition ) );');
  });
}
export { encadena };

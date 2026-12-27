// nieve.js — nieve en cualquiera de los suelos del visor, sin que ellos tengan que saber nada.
//   visteNieve(objeto)       prepara los materiales de un suelo (los que ya lo están se los salta). Conserva lo que cada uno haga en su sombreador.
//   ponNieve(f)              0 = sin nieve … 1 = nevado. No recompila nada: es un número compartido por todos los materiales.
//   creaNevada(scene, { copos })   copos alrededor de la cámara, movidos en el sombreador; mismo manejo que creaLluvia (pinta, fuerza, libera).
// Dónde cae: en lo que mira hacia arriba (campo, arcenes, aceras, tejados, copas). La calzada lleva nieve pisada con las rodadas a medio
// limpiar, que salen de la imagen de desgaste de cada suelo, y las marcas viales se siguen adivinando debajo.
import * as THREE from 'three';
import { U_TECHO, GLSL_TECHO } from './techo.js?v=98123c2452';

// uCapa: cuánta nieve hay en la calzada (1 = la de siempre). uCota: [dirX, dirZ, desde, hasta] = la nieve empieza a lo largo de esa dirección del mundo.
// uLimpA: [dirX, dirZ, lat menor, lat mayor] y uLimpB: [cola, frente]: franja que ha dejado limpia la quitanieves (vía recta). Los pone piezas_autopista.js.
const U = { uNieve: { value: 0 }, uCapa: { value: 1 }, uCota: { value: new THREE.Vector4(0, 0, -2, -1) }, uLimpA: { value: new THREE.Vector4(1, 0, 1, -1) }, uLimpB: { value: new THREE.Vector2(0, 0) } };
export function ponCapa(f = 1) { U.uCapa.value = f; }
export function ponCota(x = 0, z = 0, a = -2, b = -1) { U.uCota.value.set(x, z, a, b); }
export function ponLimpio(x = 1, z = 0, lat0 = 1, lat1 = -1, cola = 0, frente = 0) { U.uLimpA.value.set(x, z, lat0, lat1); U.uLimpB.value.set(cola, frente); }
export function ponNieve(f) { U.uNieve.value = Math.max(0, Math.min(1, +f || 0)); }

const GLSL = GLSL_TECHO + `
uniform float uNieve; uniform float uCapa; uniform vec4 uCota; uniform vec4 uLimpA; uniform vec2 uLimpB;
float limpioN( vec2 p ) { float a = dot( p, uLimpA.xy ), l = dot( p, vec2( uLimpA.y, -uLimpA.x ) ); return smoothstep( uLimpA.z - 0.12, uLimpA.z + 0.12, l ) * ( 1.0 - smoothstep( uLimpA.w - 0.12, uLimpA.w + 0.12, l ) ) * step( uLimpB.x, a ) * ( 1.0 - smoothstep( uLimpB.y - 0.8, uLimpB.y, a ) ) * step( uLimpA.z, uLimpA.w ); }
float nvA( vec2 p ) { p = fract( p * vec2( 0.1031, 0.1137 ) ); p += dot( p, p.yx + 33.33 ); return fract( ( p.x + p.y ) * p.x * 7.13 ); }
float nvR( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( nvA( i ), nvA( i + vec2( 1.0, 0.0 ) ), f.x ), mix( nvA( i + vec2( 0.0, 1.0 ) ), nvA( i + vec2( 1.0, 1.0 ) ), f.x ), f.y ); }
`;
// pN: punto del mundo; nN: normal del mundo; gN: ruido grande; mN: ruido medio; fN: ruido fino (se apaga de lejos)
const COMUN = `
	vec3 pN = cameraPosition - vViewPosition * mat3( viewMatrix ), nN = normalize( nonPerturbedNormal * mat3( viewMatrix ) );
	float ctN = smoothstep( uCota.z, uCota.w, dot( pN.xz, uCota.xy ) + ( nvR( pN.xz * 0.05 ) - 0.5 ) * 14.0 * step( 0.01, abs( uCota.x ) + abs( uCota.y ) ) );
	float dN = length( vViewPosition ), gN = nvR( pN.xz * 0.17 ), mN = nvR( pN.xz * 0.9 + 7.0 ), fN = mix( nvR( pN.xz * 6.0 ), 0.5, smoothstep( 18.0, 60.0, dN ) );
`;
const POR_CLASE = {
  // general: todo lo que mira hacia arriba
  todo: `
	float cN = smoothstep( 0.3, 0.72, nN.y + ( mN - 0.5 ) * 0.35 ) * ( 0.9 + 0.1 * gN );
	cN = max( cN, 0.06 );
	vec3 blN = vec3( 0.80, 0.83, 0.88 ) * ( 0.9 + 0.1 * gN + 0.07 * ( mN - 0.5 ) + 0.09 * ( fN - 0.5 ) );
	diffuseColor.rgb = mix( diffuseColor.rgb, blN, cN * uNieve );
	roughnessFactor = mix( roughnessFactor, 0.88, cN * uNieve ); metalnessFactor *= 1.0 - cN * uNieve;
	normal = normalize( mix( normal, nonPerturbedNormal, cN * uNieve * 0.7 ) );`,
  // hojas y hierbas (tarjetas recortadas): la nieve se queda en lo alto, a rodales
  hojas: `
	float cN = smoothstep( 0.15, 0.75, nN.y + ( mN - 0.5 ) * 0.9 ) * 0.88;
	diffuseColor.rgb = mix( diffuseColor.rgb * 0.75, vec3( 0.78, 0.82, 0.88 ), cN * uNieve );`,
  // calzada: nieve pisada y rodadas (dg es la imagen de desgaste del propio suelo: su canal verde baja donde pisan las ruedas)
  calzada: `
	float rN = smoothstep( 0.488, 0.425, dg.g ), pisN = nvR( pN.xz * 2.3 + 3.0 );
	float cN = mix( 0.95, 0.3 + 0.45 * smoothstep( 0.25, 0.75, gN * 0.6 + mN * 0.4 ), rN );
	cN = uCapa < 1.0 ? cN * uCapa * smoothstep( 0.62 - uCapa, 1.1 - uCapa, gN * 0.45 + mN * 0.35 + 0.2 * ( 1.0 - rN ) ) : min( 1.0, cN * uCapa ); cN *= 1.0 - 0.93 * limpioN( pN.xz );
	cN *= 0.94 + 0.06 * pisN;
	vec3 blN = mix( vec3( 0.63, 0.655, 0.70 ), vec3( 0.45, 0.47, 0.51 ), rN * 0.85 ) * ( 0.88 + 0.16 * gN + 0.14 * ( pisN - 0.5 ) + 0.1 * ( fN - 0.5 ) );
	blN *= 1.0 - 0.3 * rN * ( 1.0 - rN ) * 2.0;                                                    // el borde de la rodada, en sombra
	diffuseColor.rgb = mix( diffuseColor.rgb * mix( 1.0, 0.7, uNieve ), blN, cN * uNieve );
	roughnessFactor = mix( roughnessFactor, mix( 0.38, 0.86, cN ), uNieve );
	normal = normalize( mix( normal, nonPerturbedNormal, cN * uNieve * 0.75 ) );MARCAS`,
  // pintura suelta sobre el asfalto (carreteras): se adivina bajo la nieve
  pintura: `
	diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.93, 0.95, 0.98 ), uNieve );
	diffuseColor.a *= mix( 1.0, 0.62 + 0.36 * smoothstep( 0.35, 0.7, mN ), uNieve );`,
};
const PREPARADO = new WeakSet();
function claseDe(m) {
  if (!m.isMeshStandardMaterial || m.isMeshPhysicalMaterial) return null;
  const s = String(m.onBeforeCompile);
  if (/tDesgaste|dg\b/.test(s)) return 'calzada';
  if (/pinturaGastada/.test(s)) return 'pintura';
  if (m.emissiveIntensity > 0 && m.emissive.getHex() && !m.emissiveMap && !m.map || (!m.map && m.roughness < 0.2)) return null;      // luces y agua
  return m.alphaTest > 0 ? (m.metalness > 0.3 || m.roughness < 0.5 ? null : 'hojas') : m.transparent && !/borde/.test(s) ? null : 'todo';      // las señales no se tapan
}
function visteMaterial(m) {
  if (PREPARADO.has(m)) return;
  const clase = claseDe(m); if (!clase) return; PREPARADO.add(m);      // los que no llevan nieve se vuelven a mirar: puede que aún no les haya llegado la textura
  const antes = m.onBeforeCompile, clave = m.customProgramCacheKey();
  m.onBeforeCompile = function (sh, r) {
    antes.call(this, sh, r); Object.assign(sh.uniforms, U); Object.assign(sh.uniforms, U_TECHO);
    const cuerpo = POR_CLASE[clase].replace('MARCAS', /float mk = /.test(sh.fragmentShader) ? `\n\tdiffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.93, 0.95, 0.98 ), mk * uNieve * ( 0.6 + 0.32 * pisN ) );      // las marcas se adivinan, más claras que la nieve pisada` : '');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>' + GLSL)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nif ( uNieve > 0.0 ) {' + COMUN + '\nfloat nieveN = uNieve * ctN * ( 1.0 - bajoTecho( pN ) );' + cuerpo.replaceAll('uNieve', 'nieveN') + '\n}');
  };
  m.customProgramCacheKey = () => clave + '|nieve-' + clase;
  m.needsUpdate = true;
}
export function visteNieve(objeto) { objeto.traverse(o => { if (o.isMesh && o.material && o.userData.actor == null) for (const m of [].concat(o.material)) visteMaterial(m); }); }

// ---------- copos ----------
export function creaNevada(scene, op = {}) {
  const n = op.copos || 4500, g = new THREE.InstancedBufferGeometry(); g.instanceCount = n;
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  const s = new Float32Array(n * 4); for (let i = 0; i < s.length; i++) s[i] = Math.random();
  g.setAttribute('semilla', new THREE.InstancedBufferAttribute(s, 4));
  const u = { uT: { value: 0 }, uFuerza: { value: 1 }, uCota: U.uCota, ...U_TECHO };
  // una caja de 34 × 14 × 34 m que va con la cámara: el copo que sale por un lado entra por el otro
  const m = new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, fog: false,
    vertexShader: `${GLSL_TECHO} uniform vec4 uCota; attribute vec4 semilla; uniform float uT; varying vec2 vP; varying float vA;
    void main(){
      vec3 caja = vec3( 34.0, 14.0, 34.0 ); float w = semilla.w, f = w * 6.283;
      vec3 p = semilla.xyz * caja + vec3( 0.55, -( 1.0 + 0.8 * w ), 0.25 ) * uT + vec3( sin( uT * ( 0.8 + w ) + f ), 0.0, cos( uT * ( 0.7 + 0.8 * w ) + f * 2.0 ) ) * 0.3;
      p = mod( p - cameraPosition + caja * 0.5, caja ) - caja * 0.5 + cameraPosition;
      vec4 v = viewMatrix * vec4( p, 1.0 ); float d = length( v.xyz ), r = max( 0.011 + 0.014 * fract( w * 7.7 ), d * 0.0011 );
      vP = position.xy; vA = smoothstep( 1.8, 3.6, d ) * ( 1.0 - smoothstep( 11.0, 17.0, d ) ) * smoothstep( 0.0, 0.2, p.y ) * ( 1.0 - bajoTecho( p ) ) * smoothstep( uCota.z, uCota.w, dot( p.xz, uCota.xy ) );
      v.xy += position.xy * r; gl_Position = projectionMatrix * v;
    }`,
    fragmentShader: `uniform float uFuerza; varying vec2 vP; varying float vA;
    void main(){ float a = ( 1.0 - smoothstep( 0.25, 1.0, length( vP ) ) ) * vA * uFuerza * 0.85; if ( a < 0.01 ) discard; gl_FragColor = vec4( vec3( 0.86, 0.9, 0.95 ), a ); }` });
  const o = new THREE.Mesh(g, m); o.name = 'nevada'; o.frustumCulled = false; o.renderOrder = 7; o.raycast = () => {}; scene.add(o);
  return { grupo: o, pinta(t) { u.uT.value = t % 3600; }, fuerza(f) { u.uFuerza.value = f; o.visible = f > 0; }, cantidad(k) { g.instanceCount = Math.min(k, n); }, libera() { scene.remove(o); g.dispose(); m.dispose(); } };
}

// luz_gotas.js — lo que comparten la lluvia, la nieve y el granizo: qué luces las alumbran y a qué altura está el suelo.
//   recogeLuces(scene, farolas, cam, noche)   una vez por imagen: los faros y las farolas encendidos más cercanos
//   ponSuelo(alto, x, z)                      el suelo cerca de la cámara, como un plano inclinado (alto: función (x, z) → altura; null = llano)
//   creaHaces(scene, { n })                   gotas, copos o piedras solo dentro de los haces de luz, para verlos también desde lejos
//   GLSL_LUZ    vec3 luzGota(vec3 p): luz que recibe algo que cae por p.   float ySuelo(vec2 xz): altura del suelo
import * as THREE from 'three';
import { U_TECHO, GLSL_TECHO } from './techo.js?v=543fcaa555';

const NF = 6, NL = 10, v4 = n => Array.from({ length: n }, () => new THREE.Vector4());
export const U_LUZ = {
  uFaroP: { value: v4(NF) }, uFaroD: { value: v4(NF) },      // posición y alcance · dirección y fuerza (0 = no hay)
  uFarolaP: { value: v4(NL) },                               // posición y fuerza
  uBase: { value: 1 },                                       // lo que se ve sin que la alumbre nada: 1 de día, casi 0 de noche
  uSuelo: { value: new THREE.Vector3() }, uSueloC: { value: new THREE.Vector2() },
};
export const GLSL_LUZ = `
uniform vec4 uFaroP[ ${NF} ]; uniform vec4 uFaroD[ ${NF} ]; uniform vec4 uFarolaP[ ${NL} ]; uniform float uBase; uniform vec3 uSuelo; uniform vec2 uSueloC;
float ySuelo( vec2 q ) { return uSuelo.x + dot( uSuelo.yz, q - uSueloC ); }
vec3 luzGota( vec3 p ) {
	float f = 0.0, l = 0.0;
	for ( int i = 0; i < ${NF}; i ++ ) {
		float w = uFaroD[ i ].w; if ( w <= 0.0 ) continue; vec3 d = p - uFaroP[ i ].xyz; float x = dot( d, uFaroD[ i ].xyz ); if ( x < 0.2 ) continue;
		vec3 e = d - x * uFaroD[ i ].xyz; e.y *= 1.9; float r = length( e ), hw = 0.75 + 0.24 * x, al = uFaroP[ i ].w; f += w * ( 1.0 - smoothstep( 0.3 * hw, hw, r ) ) * ( 1.0 - smoothstep( 0.3 * al, 0.9 * al, x ) ) / ( 1.0 + x * x * 0.006 );
	}
	for ( int i = 0; i < ${NL}; i ++ ) {
		float w = uFarolaP[ i ].w; if ( w <= 0.0 ) continue; vec3 d = p - uFarolaP[ i ].xyz; float h = - d.y; if ( h < 0.0 ) continue;
		l += w * ( 1.0 - smoothstep( 0.35, 1.0, length( d.xz ) / ( 0.5 + 0.95 * h ) ) ) / ( 1.0 + dot( d, d ) * 0.05 );
	}
	return min( f, 1.6 ) * vec3( 1.0, 0.95, 0.84 ) + min( l, 1.4 ) * vec3( 1.0, 0.83, 0.6 );
}
`;

const pF = new THREE.Vector3(), pT = new THREE.Vector3(), cand = [], candL = [];
export function recogeLuces(scene, farolas, cam, noche) {
  U_LUZ.uBase.value = 1 - 0.93 * Math.min(1, noche * noche);
  cand.length = candL.length = 0; const c = cam.position;
  if (noche > 0.2) {
    for (const o of scene.children) if (o.userData.actor != null && o.visible) for (const f of o.children) if (f.isSpotLight && f.name === 'foco' && f.intensity > 0) { f.getWorldPosition(pF); cand.push([pF.distanceToSquared(c), f]); }
    for (const l of farolas) if (l.intensity > 0) candL.push([l.position.distanceToSquared(c), l]);
    cand.sort((a, b) => a[0] - b[0]); candL.sort((a, b) => a[0] - b[0]);
  }
  for (let i = 0; i < NF; i++) {
    const q = cand[i] && cand[i][1], P = U_LUZ.uFaroP.value[i], D = U_LUZ.uFaroD.value[i]; if (!q) { D.w = 0; continue; }
    q.getWorldPosition(pF); q.target.getWorldPosition(pT).sub(pF).normalize(); P.set(pF.x, pF.y, pF.z, Math.min(q.distance, 60)); D.set(pT.x, pT.y - 0.03, pT.z, noche * (q.decay < 11.5 ? 1 : q.decay < 12.5 ? 1.25 : 0.55));
  }
  for (let i = 0; i < NL; i++) { const q = candL[i] && candL[i][1], P = U_LUZ.uFarolaP.value[i]; if (!q) P.w = 0; else P.set(q.position.x, q.position.y, q.position.z, Math.min(1.3, q.intensity / 30) * noche); }
  return [Math.min(NF, cand.length), Math.min(NL, candL.length)];
}
export function ponSuelo(alto, x, z) {
  const y = alto ? alto(x, z) : 0; U_LUZ.uSueloC.value.set(x, z);
  if (alto) U_LUZ.uSuelo.value.set(y, (alto(x + 6, z) - alto(x - 6, z)) / 12, (alto(x, z + 6) - alto(x, z - 6)) / 12); else U_LUZ.uSuelo.value.set(0, 0, 0);
}

// Una malla de n dibujos planos que miran a la cámara, con cuatro números al azar cada uno
export function instancias(n, forma) {
  const g = new THREE.InstancedBufferGeometry(); g.instanceCount = n;
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(forma || [-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  const s = new Float32Array(n * 4); for (let i = 0; i < s.length; i++) s[i] = Math.random();
  g.setAttribute('semilla', new THREE.InstancedBufferAttribute(s, 4)); return g;
}

// Lo que cae por delante de cada faro y debajo de cada farola. De cerca ya están las gotas de siempre: estas asoman a partir de unos 5 m.
export function creaHaces(scene, op = {}) {
  const n = op.n || 3200, g = instancias(n);
  // uCae: [lluvia, granizo, nieve] cuánto hay de cada uno; de ahí sale qué es cada dibujo. uN: cuántos faros y cuántas farolas hay
  const u = { uT: { value: 0 }, uCae: { value: new THREE.Vector3() }, uN: { value: new THREE.Vector2() }, ...U_LUZ, ...U_TECHO };
  const m = new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: `${GLSL_TECHO}${GLSL_LUZ} attribute vec4 semilla; uniform float uT; uniform vec3 uCae; uniform vec2 uN; varying vec2 vP; varying vec3 vC; varying float vR;
    void main() {
      float total = uCae.x + uCae.y + uCae.z, q = fract( semilla.w * 61.7 ) * total; bool gota = q < uCae.x, piedra = ! gota && q < uCae.x + uCae.y;
      float cuantos = uN.x * 2.0 + uN.y, k = semilla.w * cuantos; vec3 p; float alto, cae = gota ? 8.0 : piedra ? 13.0 : 1.4;      // a cada faro le tocan el doble que a cada farola
      if ( k < uN.x * 2.0 ) {
        int i = int( k * 0.5 ); vec3 d = uFaroD[ i ].xyz; vec2 h = normalize( d.xz ); float x = 0.6 + 17.0 * semilla.x * semilla.x + 3.0 * semilla.x, l = ( semilla.z - 0.5 ) * ( 1.5 + 0.5 * x );
        p = uFaroP[ i ].xyz + vec3( h.x * x - h.y * l, 0.0, h.y * x + h.x * l ); alto = 2.4;
      } else {
        int i = int( min( k - uN.x * 2.0, ${NL - 1}.0 ) ); alto = uFarolaP[ i ].y - ySuelo( uFarolaP[ i ].xz ); float a = semilla.x * 6.2832, r = sqrt( semilla.z ) * 0.8 * alto; p = uFarolaP[ i ].xyz + vec3( cos( a ) * r, 0.0, sin( a ) * r );
      }
      p.y = ySuelo( p.xz ) + mod( semilla.y * alto - uT * cae * ( 0.8 + 0.4 * fract( semilla.y * 17.3 ) ), max( alto, 0.1 ) );
      if ( ! gota && ! piedra ) p.xz += vec2( sin( uT * 0.9 + semilla.x * 40.0 ), cos( uT * 0.7 + semilla.z * 40.0 ) ) * 0.3;
      vec4 v = viewMatrix * vec4( p, 1.0 ); float d = length( v.xyz );
      vC = luzGota( p ) * smoothstep( 4.0, 9.0, d ) * ( 1.0 - smoothstep( 55.0, 95.0, d ) ) * ( 1.0 - bajoTecho( p ) ); vP = position.xy; vR = gota ? 0.0 : 1.0;
      if ( total <= 0.0 || cuantos <= 0.0 || vC.r < 0.01 ) { gl_Position = vec4( 2.0, 2.0, 2.0, 1.0 ); return; }
      vec2 r = gota ? vec2( max( 0.003, d * 0.00055 ), 0.13 ) : piedra ? vec2( max( 0.009, d * 0.0007 ), max( 0.03, d * 0.0009 ) ) : vec2( max( 0.013, d * 0.0009 ) );
      vC *= gota ? 0.34 : piedra ? 0.7 : 0.8; vec3 sube = ( viewMatrix * vec4( gota ? vec3( -0.1, 1.0, -0.05 ) : vec3( 0.0, 1.0, 0.0 ), 0.0 ) ).xyz; if ( ! gota && ! piedra ) sube = vec3( 0.0, 1.0, 0.0 );
      vec2 e = length( sube.xy ) > 0.05 ? normalize( sube.xy ) : vec2( 0.0, 1.0 ); float acorta = max( length( sube.xy ), 0.15 );      // mirando desde arriba, la raya se acorta
      v.xy += e * position.y * r.y * ( gota || piedra ? acorta : 1.0 ) + vec2( e.y, - e.x ) * position.x * r.x; gl_Position = projectionMatrix * v;
    }`,
    fragmentShader: `varying vec2 vP; varying vec3 vC; varying float vR;
    void main() { float a = vR > 0.5 ? 1.0 - smoothstep( 0.3, 1.0, length( vP ) ) : ( 1.0 - vP.x * vP.x ) * ( 1.0 - vP.y * vP.y ); if ( a < 0.01 ) discard; gl_FragColor = vec4( vC * a, 1.0 ); }` });
  const o = new THREE.Mesh(g, m); o.name = 'gotas en los faros'; o.frustumCulled = false; o.renderOrder = 7; o.raycast = () => {}; o.visible = false; scene.add(o);
  return {
    grupo: o,
    pinta(dt, faros, farolas, lluvia, granizo, nieve, k) {
      const t = Math.min(1, lluvia + granizo + nieve); o.visible = faros + farolas > 0 && t > 0.01; if (!o.visible) return;
      u.uT.value = (u.uT.value + dt) % 3600; u.uCae.value.set(lluvia, granizo, nieve); u.uN.value.set(faros, farolas); g.instanceCount = Math.round(n * k * Math.min(1, 0.12 + 0.95 * t));
    },
    libera() { scene.remove(o); g.dispose(); m.dispose(); },
  };
}

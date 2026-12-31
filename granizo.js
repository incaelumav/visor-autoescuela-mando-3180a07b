// granizo.js — piedras que caen deprisa, rebotan en el suelo y se quedan un momento. La capa blanca que dejan la pinta nieve.js en los suelos (ponGranizo).
//   const g = creaGranizo(scene);   g.cantidad(f, k)   f: de 0 a 1 · k: parte que se dibuja según la calidad   g.pinta(dt)   g.libera()
import * as THREE from 'three';
import { U_TECHO, GLSL_TECHO } from './techo.js?v=5b26c4c451';
import { U_LUZ, GLSL_LUZ, instancias } from './luz_gotas.js?v=5b26c4c451';

export function creaGranizo(scene, op = {}) {
  const nC = op.caen || 3600, nB = op.rebotan || 2600, u = { uT: { value: 0 }, uGordo: { value: 1 }, ...U_LUZ, ...U_TECHO };
  const mat = vertexShader => new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, fog: false, vertexShader,
    // una bolita: más clara por arriba, para que no sea un punto plano
    fragmentShader: `uniform float uBase; varying vec2 vP; varying float vA; varying vec3 vL;
    void main() { float r = length( vP ), a = ( 1.0 - smoothstep( 0.7, 1.0, r ) ) * vA; if ( a < 0.02 ) discard; gl_FragColor = vec4( vec3( 0.80, 0.85, 0.90 ) * ( 0.8 + 0.25 * vP.y ) * uBase + vL * vec3( 0.75, 0.8, 0.9 ), a ); }` });
  const CAB = `${GLSL_TECHO}${GLSL_LUZ} attribute vec4 semilla; uniform float uT; uniform float uGordo; varying vec2 vP; varying float vA; varying vec3 vL;`;
  // caída: una caja de 26 × 12 × 26 m que va con la cámara
  const mC = mat(`${CAB}
    void main() {
      vec3 caja = vec3( 26.0, 12.0, 26.0 ), p = semilla.xyz * caja + vec3( 0.8, -( 12.0 + 4.0 * semilla.w ), 0.3 ) * uT;
      p = mod( p - cameraPosition + caja * 0.5, caja ) - caja * 0.5 + cameraPosition;
      vec4 v = viewMatrix * vec4( p, 1.0 ); float d = length( v.xyz ), r = max( ( 0.0055 + 0.005 * fract( semilla.w * 9.7 ) ) * uGordo, d * 0.0008 );
      vP = position.xy; vA = smoothstep( 1.6, 3.2, d ) * ( 1.0 - smoothstep( 9.0, 13.0, d ) ) * smoothstep( 0.0, 0.1, p.y - ySuelo( p.xz ) ) * ( 1.0 - bajoTecho( p ) ) * ( 1.0 - bajoCoche( p ) ) * 0.85; vL = luzGota( p );
      vec2 e = ( viewMatrix * vec4( 0.0, 1.0, 0.0, 0.0 ) ).xy; v.xy += position.xy * r + e * position.y * r * 2.2; gl_Position = projectionMatrix * v;      // un poco estirada: va a unos 14 m/s
    }`);
  // rebotes: cada piedra toca el suelo, salta dos veces, rueda y se queda quieta hasta que se la da por perdida
  const mB = mat(`float azar( vec2 p ) { return fract( sin( dot( p, vec2( 12.9898, 78.233 ) ) ) * 43758.5453 ); } ${CAB}
    void main() {
      float t = uT * ( 0.55 + 0.3 * semilla.z ) + semilla.w * 10.0, vez = mod( floor( t ), 512.0 ), e = fract( t ), a1 = azar( semilla.xw + vez * 0.013 ), a2 = azar( semilla.wy + vez * 0.019 );
      vec2 q = vec2( azar( semilla.xy + vez * 0.017 ), azar( semilla.yx + vez * 0.031 ) ) * 30.0; q = mod( q - cameraPosition.xz + 15.0, 30.0 ) - 15.0 + cameraPosition.xz;
      float h1 = 0.10 + 0.26 * a1, y = 0.0, s; vec2 va = vec2( cos( a2 * 6.2832 ), sin( a2 * 6.2832 ) ) * ( 0.12 + 0.3 * a1 );
      if ( e < 0.26 ) { s = e / 0.26; y = 4.0 * h1 * s * ( 1.0 - s ); } else if ( e < 0.40 ) { s = ( e - 0.26 ) / 0.14; y = 4.0 * h1 * 0.28 * s * ( 1.0 - s ); }
      q += va * ( min( e, 0.26 ) / 0.26 + 0.45 * clamp( ( e - 0.26 ) / 0.14, 0.0, 1.0 ) + 0.2 * smoothstep( 0.40, 0.6, e ) );
      float r0 = ( 0.0055 + 0.005 * fract( semilla.w * 9.7 ) ) * uGordo; vec3 p = vec3( q.x, ySuelo( q ) + 0.03 + r0 + y, q.y );
      vec4 v = viewMatrix * vec4( p, 1.0 ); float d = length( v.xyz ), r = max( r0, d * 0.0007 );
      vP = position.xy; vA = ( 1.0 - smoothstep( 0.8, 1.0, e ) ) * smoothstep( 1.0, 2.0, d ) * ( 1.0 - smoothstep( 10.0, 15.0, d ) ) * ( 1.0 - bajoTecho( p ) ) * ( 1.0 - bajoCoche( p ) ) * 0.95; vL = luzGota( p + vec3( 0.0, 0.25, 0.0 ) );
      v.xy += position.xy * r; gl_Position = projectionMatrix * v;
    }`);
  const grupo = new THREE.Group(); grupo.name = 'granizo';
  const piezas = [[nC, mC, 7], [nB, mB, 6]].map(([n, m, orden]) => { const o = new THREE.Mesh(instancias(n), m); o.frustumCulled = false; o.renderOrder = orden; o.raycast = () => {}; grupo.add(o); return o; });
  scene.add(grupo);
  return {
    grupo, pinta(dt) { u.uT.value = (u.uT.value + dt) % 3600; },
    cantidad(f, k = 1) {      // con más granizo, además de más piedras, más gordas (hasta unos 2 cm)
      grupo.visible = f > 0.005 && k > 0; if (!grupo.visible) return; const c = Math.min(1, f ** 1.15 + 0.02) * k;
      piezas[0].geometry.instanceCount = Math.ceil(nC * c); piezas[1].geometry.instanceCount = Math.ceil(nB * c); u.uGordo.value = 0.75 + 0.6 * f;
    },
    libera() { scene.remove(grupo); for (const o of piezas) { o.geometry.dispose(); o.material.dispose(); } },
  };
}

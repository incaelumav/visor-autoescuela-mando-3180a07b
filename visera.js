// visera.js — lo que ve quien va en moto a través de la pantalla del casco (y el borde del propio casco). Solo en la vista desde dentro.
//   const vi = creaVisera({ renderer, cam });      amb.ponCristal(juntaPases(luna.pase, vi.pase))      vi.pon({ … }) en cada imagen
// La pantalla va a un palmo del ojo: ahí nada se ve nítido. Una gota no es una gota: es un redondel borroso que enturbia lo de detrás, y las luces se le abren dentro.
// Va con la cabeza (gira con la mirada). Subida, el viento y el agua dan en los ojos: se entornan y se ve a ratos. Todo sale del segundo de la escena.
// Es una recreación, no una medida. Casco, pantalla y tinte: visera_cuentas.js
import * as THREE from 'three';
import { Pass } from 'three/addons/postprocessing/Pass.js';
import { cascoDe, viseraDe, sobreLaPantalla, CASCOS } from './visera_cuentas.js?v=73e5cbaac9';
export { cascoDe, viseraDe, sobreLaPantalla, CASCOS };

const VS = 'varying vec2 vUv; void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4( position.xy, 0.0, 1.0 ); }';
export function creaVisera({ cam }) {
  const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const camQ = new THREE.Camera(), esc = m => { const s = new THREE.Scene(), o = new THREE.Mesh(tri, m); o.frustumCulled = false; s.add(o); return s; }, v4 = () => new THREE.Vector4();
  const rM = new THREE.WebGLRenderTarget(8, 8, { depthBuffer: false, type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter });
  const U = { tC: { value: null }, tProf: { value: null }, tM: { value: rM.texture }, uPx: { value: new THREE.Vector2() }, uTg: { value: new THREE.Vector2(1, 1) }, uE: { value: v4() }, uE2: { value: v4() }, uV: { value: v4() }, uT: { value: 0 }, uCorre: { value: 0 }, uVel: { value: 0 }, uGuante: { value: 99 }, uSol: { value: new THREE.Vector3() }, uNoche: { value: 0 }, uCielo: { value: 0 } };
  const mat = f => new THREE.ShaderMaterial({ uniforms: U, vertexShader: VS, fragmentShader: f, depthTest: false, depthWrite: false, fog: false, toneMapped: false });
  const mMitad = mat('uniform sampler2D tC; uniform vec2 uPx; varying vec2 vUv; void main() { vec3 s = vec3( 0.0 ); for ( int i = 0; i < 4; i ++ ) s += min( texture2D( tC, vUv + ( vec2( i & 1, i >> 1 ) - 0.5 ) * uPx ).rgb, vec3( 40.0 ) ); gl_FragColor = vec4( s * 0.25, 1.0 ); }');
  // uE: agua, sucio, arañazos, vaho · uE2: lluvia en los ojos, tinte, casco (0 sin pantalla, 1 jet, 2 integral), grasa · uV.x: altura del borde de la pantalla (en tangentes)
  const mVis = mat(`uniform sampler2D tC; uniform sampler2D tM; uniform highp sampler2D tProf; uniform vec2 uPx; uniform vec2 uTg; uniform vec4 uE; uniform vec4 uE2; uniform vec4 uV; uniform float uT; uniform float uCorre; uniform float uVel; uniform float uGuante; uniform vec3 uSol; uniform float uNoche; uniform float uCielo; varying vec2 vUv;
    vec4 az4( vec2 p ) { vec4 q = fract( p.xyxy * vec4( 0.1031, 0.1030, 0.0973, 0.1099 ) ); q += dot( q, q.wzxy + 33.33 ); return fract( ( q.xxyz + q.yzzw ) * q.zywx ); }
    float ru( vec2 p ) { vec2 c = floor( p ), f = p - c; f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( az4( c ).x, az4( c + vec2( 1, 0 ) ).x, f.x ), mix( az4( c + vec2( 0, 1 ) ).x, az4( c + 1.0 ).x, f.x ), f.y ); }
    vec3 bor( vec2 uv, float l ) { vec2 o = uPx * exp2( l + 1.0 ) * 0.7; return 0.25 * ( textureLod( tM, uv + o, l ).rgb + textureLod( tM, uv - o, l ).rgb + textureLod( tM, uv + vec2( o.x, - o.y ), l ).rgb + textureLod( tM, uv + vec2( - o.x, o.y ), l ).rgb ); }
    // redondeles borrosos en una cuadrícula; se miran las casillas de alrededor porque son más grandes que su casilla. D: hacia dónde tuercen la luz; w: cuánto tapan
    void gotas( vec2 p, float cel, float hay, float vida, float r, float sem, inout vec2 D, inout float w, inout float borde ) {
      vec2 q = p / cel, c = floor( q );
      for ( int j = -1; j < 2; j ++ ) for ( int i = -1; i < 2; i ++ ) {
        vec2 k = c + vec2( i, j ); vec4 h = az4( k + sem ); float tt = uT / vida + h.w + 40.0, g = floor( tt ), ed = ( tt - g ) * vida; vec4 z = az4( k + g * 7.31 + sem * 3.0 ); if ( z.w > hay || ed > uGuante ) continue;
        vec2 d = ( p - ( k + 0.2 + 0.6 * z.xy ) * cel ) / ( r * mix( 0.55, 1.25, z.z ) ); d.y *= mix( 1.0, 0.62, min( 1.0, uVel / 90.0 ) ); float l = length( d ), m = smoothstep( 1.25, 0.35, l ) * smoothstep( 0.0, 0.12, ed ) * smoothstep( vida, vida * 0.8, ed ); if ( m <= 0.0 ) continue;
        D += d * m; w = 1.0 - ( 1.0 - w ) * ( 1.0 - m * mix( 0.45, 0.85, h.y ) ); borde = max( borde, m * smoothstep( 0.45, 0.95, l ) );
      }
    }
    void main() {
      vec4 base = texture2D( tC, vUv ); vec2 p = ( vUv * 2.0 - 1.0 ) * uTg; vec3 am = textureLod( tM, vec2( 0.5, 0.55 ), 7.0 ).rgb, c = base.rgb;
      float filo = uV.x + 0.10 * p.x * p.x, cub = uE2.z < 0.5 ? 0.0 : smoothstep( filo - 0.045, filo + 0.045, p.y );      // 1: esto se mira a través de la pantalla
      if ( cub > 0.002 ) {
        vec3 v = c; float agua = uE.x; vec2 D = vec2( 0.0 ); float w = 0.0, bo = 0.0, turbio = 0.0;
        vec2 q = p + vec2( 0.0, - uCorre ); q.y += 0.18 * p.x * p.x * sign( uCorre + 1e-5 ) * 0.0;
        if ( agua > 0.004 ) {
          gotas( q, 0.105, agua * 0.85, 2.6, 0.062, 1.0, D, w, bo ); gotas( q * 1.02 + 0.31, 0.19, agua * 0.62, 3.6, 0.115, 5.0, D, w, bo );
          float cuaja = 1.0 - exp( - uGuante * 1.2 ), ond = ru( vec2( p.x * 5.0, ( p.y - uCorre * 1.7 ) * 2.2 ) ); turbio = cuaja * smoothstep( 0.35, 1.0, agua ) * ( 0.35 + 0.5 * ond ); D += vec2( ond - 0.5, 0.0 ) * turbio * 1.6;
        }
        vec2 uv = clamp( vUv - D * 0.035 / uTg, 0.002, 0.998 ); float tur = max( w, turbio * 0.8 );
        if ( tur > 0.002 ) { vec3 b = mix( bor( uv, 2.0 ), bor( uv, 4.3 ), w ); v = mix( v, b * ( 1.0 + 0.30 * bo * ( p.y > 0.0 ? 1.0 : 0.6 ) ) + am * 0.04 * w, tur ); vec3 lz = max( bor( uv, 3.4 ) - 0.9, 0.0 ); v += lz * ( 0.30 * w + 0.22 * bo + 0.12 * turbio ); }
        // arañazos y grasa: cada luz echa rayas en varias direcciones y un velo
        float ar = max( uE.z, uE2.w * 0.5 ); if ( ar > 0.004 ) { vec3 s = vec3( 0.0 ); for ( int k = 0; k < 5; k ++ ) { float a = 0.35 + float( k ) * 0.628 + 0.1 * sin( float( k ) * 7.0 ); vec2 d = vec2( cos( a ), sin( a ) ) * vec2( uPx.x / uPx.y, 1.0 ); for ( int i = 1; i < 9; i ++ ) { float x = float( i ) / 8.0; vec2 o = d * x * x * 0.17; s += ( max( textureLod( tM, vUv + o, 1.0 + 2.6 * x ).rgb - 0.85, 0.0 ) + max( textureLod( tM, vUv - o, 1.0 + 2.6 * x ).rgb - 0.85, 0.0 ) ) * exp( - 2.6 * x ); } }
          v += min( s, vec3( 14.0 ) ) * 0.085 * ar + max( bor( vUv, 5.0 ) - 0.12, 0.0 ) * 0.30 * uE2.w; float ry = smoothstep( 0.80, 1.0, ru( vec2( p.x * 46.0 + p.y * 9.0, p.y * 3.0 - p.x ) ) ) + smoothstep( 0.84, 1.0, ru( vec2( p.y * 52.0 - p.x * 13.0, p.x * 3.0 ) ) ); v += am * 0.10 * ry * uE.z; }
        // barro, polvo y mosquitos
        if ( uE.y > 0.004 ) { vec2 g = p / 0.30, k = floor( g ); float tapa = 0.0, bi = 0.0; for ( int j = -1; j < 2; j ++ ) for ( int i = -1; i < 2; i ++ ) { vec2 n = k + vec2( i, j ); vec4 h = az4( n + 21.0 ); if ( h.w > uE.y * 0.95 ) continue; vec2 d = ( p - ( n + 0.15 + 0.7 * h.xy ) * 0.30 ) / mix( 0.030, 0.085, h.z * h.z ); d.y *= 0.7; float l = length( d + 0.45 * ( ru( p * 34.0 ) - 0.5 ) ); float m = smoothstep( 1.3, 0.25, l ) * mix( 0.5, 0.92, h.y ); if ( m > tapa ) { tapa = m; bi = step( 0.6, h.z ); } }
          float pol = uE.y * ( 0.10 + 0.30 * ru( p * 3.1 + 4.0 ) ) * ( uGuante < 50.0 ? 0.5 : 1.0 ); v = mix( v, am * vec3( 0.62, 0.52, 0.38 ), pol ); v = mix( v, am * mix( vec3( 0.22, 0.17, 0.11 ), vec3( 0.42, 0.40, 0.20 ), bi ) * 0.8, tapa ); }
        // el sol en la pantalla con grasa, polvo o arañazos
        if ( uSol.z > 0.001 ) { float r = length( p - uSol.xy ); v += vec3( 1.0, 0.86, 0.62 ) * uSol.z * ( 0.9 * exp( - r * 1.6 ) + 0.12 ) * ( 0.10 + 0.7 * uE2.w + 0.55 * uE.y + 0.6 * uE.z + 0.25 * agua ); }
        // el vaho del aliento: nace abajo, delante de la boca y la nariz, y sube
        if ( uE.w > 0.004 ) { float n = ru( p * 2.6 ) * 0.5 + ru( p * 6.1 + 9.0 ) * 0.22, m = smoothstep( 0.25, - 0.55, p.y * 0.8 + 0.28 * p.x * p.x + 0.62 - 1.75 * uE.w + ( n - 0.36 ) * 0.7 ); m *= min( 1.0, uE.w * 3.0 ); vec3 b = bor( vUv, 4.6 ); v = mix( v, b * 0.72 + am * 0.42 + max( bor( vUv, 5.4 ) - 0.5, 0.0 ) * 0.7, 0.93 * m ); }
        v *= mix( vec3( 1.0 ), mix( vec3( 0.62, 0.60, 0.58 ), vec3( 0.20, 0.19, 0.19 ), uNoche ), uE2.y );
        c = mix( c, v, cub );
      }
      if ( uE2.z > 0.5 && filo > - 1.3 && filo < 1.2 ) { float d = ( p.y - filo ) / 0.05; c = mix( c, bor( vUv, 3.0 ) * 0.55, 0.65 * exp( - d * d ) ); c += am * 0.10 * exp( - ( d - 1.2 ) * ( d - 1.2 ) * 2.0 ); }      // el canto de la pantalla, borroso
      float oj = uE2.x * ( 1.0 - cub ); if ( oj > 0.004 ) {      // el agua y el aire en los ojos: se entornan y todo se emborrona a ratos
        float r = 0.5 + 0.5 * sin( uT * 2.3 + 1.7 * sin( uT * 0.9 ) ); c = mix( c, bor( vUv + vec2( ru( p * 3.0 + uT * 0.4 ) - 0.5, 0.0 ) * 0.012 * oj, 2.4 ), clamp( oj * ( 0.30 + 0.55 * r ), 0.0, 0.9 ) );
        float pa = 0.95 - oj * ( 0.24 + 0.16 * r ) - 0.12 * p.x * p.x; c *= mix( 1.0, 0.10, smoothstep( pa - 0.16, pa + 0.18, abs( p.y + 0.06 ) ) * min( 1.0, oj * 2.5 ) ); }
      if ( uE2.z > - 0.5 ) {      // el casco: la frente arriba, los lados y, si es integral, la mentonera
        float ci = max( smoothstep( 0.70, 0.90, p.y + 0.06 * p.x * p.x ), smoothstep( uE2.z > 1.5 ? 1.42 : 1.75, uE2.z > 1.5 ? 1.85 : 2.15, abs( p.x ) + 0.10 * p.y * p.y ) ); if ( uE2.z > 1.5 ) ci = max( ci, smoothstep( 0.80, 0.97, - p.y - 0.10 * p.x * p.x + 0.05 * cos( p.x * 2.6 ) ) );
        c = mix( c, am * 0.035 + 0.002, 0.985 * ci ); }
      gl_FragColor = vec4( c, uCielo > 0.5 ? step( 0.9999999, texture2D( tProf, vUv ).x ) : 1.0 );
    }`);
  const e1 = esc(mMitad), e2 = esc(mVis), pase = new Pass(); pase.enabled = false; pase.nombre = 'visera'; pase.setSize = () => {};
  pase.render = function (r, escribe, lee) {
    const de = r.getRenderTarget(), ac = r.autoClear, w = Math.max(2, lee.width >> 1), h = Math.max(2, lee.height >> 1); r.autoClear = false; U.tC.value = lee.texture; U.tProf.value = lee.depthTexture; U.uPx.value.set(1 / lee.width, 1 / lee.height); U.uCielo.value = this.conCielo ? 1 : 0; if (rM.width !== w || rM.height !== h) rM.setSize(w, h);
    r.setRenderTarget(rM); r.render(e1, camQ); r.setRenderTarget(this.renderToScreen ? null : escribe); r.render(e2, camQ); r.setRenderTarget(de); r.autoClear = ac;
  };
  const vS = new THREE.Vector3();
  return { pase, escenas: [e1, e2], ahora: null,
    /** o: { vis: viseraDe(…), cr: sobreLaPantalla(…), t, s: metros recorridos, v: km/h, lluvia: 0..1, noche: 0..1, sol: dirección o null, fSol } */
    pon(o) {
      this.ahora = o && o.vis; pase.enabled = !!(o && o.vis); if (!pase.enabled) return; const { vis, cr } = o, tg = Math.tan(cam.fov * Math.PI / 360);
      U.uTg.value.set(tg * cam.aspect, tg); U.uE.value.set(cr.agua, cr.sucio, Math.max(cr.desgaste, cr.escarcha * 0.6), Math.max(cr.vaho, cr.escarcha)); const ojos = Math.max(o.lluvia * 0.85, 0) * Math.min(1, 0.25 + o.v / 60) + 0.22 * Math.min(1, Math.max(0, o.v - 60) / 60); U.uE2.value.set(ojos, vis.tinte, vis.casco === 'integral' ? 2 : vis.casco === 'jet' ? 1 : 0, cr.pelicula);
      U.uV.value.x = -1.6 + 2.55 * Math.min(1, vis.sube) ** 0.55; U.uT.value = o.t; U.uVel.value = o.v; U.uCorre.value = (o.s || 0) * 0.0035 % 97; U.uGuante.value = cr.limpia > 0.5 ? (o.t + 1.2) % (cr.limpia > 1.5 ? 2.4 : 5) : 99; U.uNoche.value = o.noche;
      let k = 0; if (o.sol) { cam.updateMatrixWorld(); vS.copy(o.sol).transformDirection(cam.matrixWorldInverse); if (vS.z < -0.1) { k = o.fSol; U.uSol.value.set(-vS.x / vS.z, -vS.y / vS.z, k); } } if (!k) U.uSol.value.set(0, 0, 0);
    } };
}
/** El hueco del cristal en la cadena de dibujo es uno: va el de la luna del coche o el de la visera, que nunca coinciden. */
export function juntaPases(...l) {
  const p = new Pass(), viva = () => l.find(q => q.enabled); p.nombre = 'cristal'; p.setSize = () => {}; Object.defineProperty(p, 'enabled', { get: () => !!viva(), set() {} });
  p.render = (...a) => { const q = viva(); if (q) { q.conCielo = p.conCielo; q.renderToScreen = p.renderToScreen; q.render(...a); } }; return p;
}

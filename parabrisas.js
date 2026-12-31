// parabrisas.js — lo que hace una luna en malas condiciones con lo que se ve por ella. Solo en la vista desde dentro (nunca en los espejos de pantalla ni desde fuera).
//   const pb = creaParabrisas({ renderer, scene, cam, sol, estado });      amb.ponCristal(pb.pase)      pb.pon({ … }) en cada imagen      pb.libera()
//   Estados, de 0 a 1 y combinables: agua, sucio (barro, polvo y mosquitos), pelicula (grasa por dentro: solo se nota con una luz de cara), escarcha (hueco: solo un agujero
//   rascado), vaho (por dentro; se va abriendo desde abajo), nieve (la que resbala del techo; tapa desde arriba), cortina (el agua que echa encima otro vehículo),
//   limpia (0 parado, 1 lento, 2 rápido) y desgaste (escobilla vieja: deja rayas).
//   Cada uno puede ser un número o una lista de momentos: agua: [[0, 0.2], ['C:pasa', 0.2], ['C:pasa+0.4', 1]]. El momento es un segundo o un suceso de la simulación (más o menos segundos).
// Todo sale del segundo de la escena: vale parado, hacia atrás y a cámara lenta.
// Cómo va: 1) la imagen a la mitad, solo lo que queda al otro lado del cristal, con sus reducciones; 2) a la cuarta parte, los destellos de las luces;
// 3) la luna, a tamaño real: por cada punto se busca dónde corta la mirada al cristal, en metros, y ahí se mira qué hay. Lo del coche (pilares, salpicadero) no se toca.
import * as THREE from 'three';
import { Pass } from 'three/addons/postprocessing/Pass.js';

import { ESTADOS, LIMPIO, LUNAS, PERIODO, lunaDe, segundoDe, valorEn, vueltas } from './parabrisas_cuentas.js?v=af1db97ff3';
export { ESTADOS, LIMPIO, lunaDe, segundoDe, valorEn };

const AZAR = `
  vec2 az2( vec2 p ) { vec3 q = fract( p.xyx * vec3( 0.1031, 0.1130, 0.0973 ) ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.xx + q.yz ) * q.zy ); }
  vec4 az4( vec2 p ) { vec4 q = fract( p.xyxy * vec4( 0.1031, 0.1030, 0.0973, 0.1099 ) ); q += dot( q, q.wzxy + 33.33 ); return fract( ( q.xxyz + q.yzzw ) * q.zywx ); }`;
const VS = 'varying vec2 vUv; void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4( position.xy, 0.0, 1.0 ); }';
// Dónde corta la mirada a los cristales. uL: seno y coseno de la inclinación, distancia al plano y media anchura · uL2: altura del ojo sobre el pie de la luna, ojo respecto al centro, luna de atrás, largo de la luna
const CORTE = `
  uniform vec4 uL; uniform vec4 uL2; uniform float uCint; varying vec3 vDir;
  // p: metros en el cristal (x a la derecha, y hacia arriba); devuelve a qué fracción de vDir está. cual: 0 parabrisas, 1 ventanilla, 2 luna de atrás
  float corta( vec3 d, out vec2 p, out float cual ) {
    float n = d.x * uL.x + d.y * uL.y, a = n > 1e-4 ? uL.z / n : 1e9, b = abs( d.z ) > 1e-4 ? ( uL.w * sign( d.z ) - uL2.y ) / d.z : 1e9, c = d.x < -1e-4 ? uL2.z / d.x : 1e9, t = min( a, min( b, c ) );
    p = vec2( uL2.y + d.z * t, uL2.x + ( d.y * t ) / max( uL.x, 0.2 ) ); if ( t == a && p.y > uL2.w * 1.03 ) t = min( b, c );      // por encima de la luna ya es techo o ventanilla
    if ( t == a ) cual = 0.0;
    else if ( t == b ) { cual = 1.0; p = vec2( d.x * t * sign( d.z ) + 3.7, d.y * t + 0.4 ); }
    else { cual = 2.0; p = vec2( - d.z * t + 7.1, d.y * t + 0.4 ); }
    if ( cual > 0.5 && d.y * t < - uCint ) t = 1e6;      // por debajo de la ventanilla está la puerta
    return t;
  }`;
const VSD = `uniform mat4 uAlCoche; varying vec2 vUv; varying vec3 vDir;
  void main() { vUv = position.xy * 0.5 + 0.5; vec4 q = uAlCoche * vec4( position.xy, 1.0, 1.0 ); vDir = q.xyz / q.w; gl_Position = vec4( position.xy, 0.0, 1.0 ); }`;
const PROF = `uniform highp sampler2D tProf; uniform vec4 uP2;      // uP2: P22, P32, lejos
  float hondo( vec2 uv ) { float d = texture2D( tProf, uv ).x; return d >= 0.9999999 ? 1.0 : min( 1.0, uP2.y / ( d * 2.0 - 1.0 + uP2.x ) / uP2.z ); }`;

export function creaParabrisas({ renderer, scene, cam, sol }) {
  const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const camQ = new THREE.Camera(), esc = m => { const s = new THREE.Scene(), o = new THREE.Mesh(tri, m); o.frustumCulled = false; s.add(o); return s; };
  const rt = (w, h, o) => new THREE.WebGLRenderTarget(w, h, { depthBuffer: false, type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, ...o });
  const rM = rt(8, 8, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), rL = rt(8, 8, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), rD = rt(8, 8), v2 = (x, y) => new THREE.Vector2(x, y), v4 = () => new THREE.Vector4();
  const U = { uMezcla: { value: 1 }, 
    tC: { value: null }, tProf: { value: null }, tM: { value: rM.texture }, tL: { value: rL.texture }, tD: { value: rD.texture }, tS: { value: null }, tN: { value: null }, tSomb: { value: null },
    uAlCoche: { value: new THREE.Matrix4() }, uAPant: { value: new THREE.Matrix4() }, uASomb: { value: new THREE.Matrix4() }, uP2: { value: v4() }, uL: { value: v4() }, uL2: { value: v4() }, uCint: { value: 0.3 },
    uEst: { value: v4() }, uEst2: { value: v4() }, uEst3: { value: v4() },      // agua, sucio, película, escarcha · vaho, nieve, cortina, desgaste · hueco, cuánto barren, vuelta, periodo
    uGrieta: { value: v4() },      // dónde dio la piedra (metros, desde el centro y desde el pie), cuánto ha crecido la grieta (0…1) y semilla
    uEje1: { value: v4() }, uEje2: { value: v4() }, uT: { value: 0 }, uDesde: { value: 99 }, uCorre: { value: v2(0, 0) }, uVel: { value: 0 }, uSolD: { value: new THREE.Vector3(1, 0, 0) }, uSolC: { value: new THREE.Vector3() }, uSolS: { value: 0 }, uNoche: { value: 0 }, uTope: { value: 1e4 }, uPx: { value: v2(1, 1) }, uCielo: { value: 0 }, uAire: { value: new THREE.Color() },
  };
  const mat = (vertexShader, fragmentShader, mas) => new THREE.ShaderMaterial({ uniforms: U, vertexShader, fragmentShader, depthTest: false, depthWrite: false, fog: false, toneMapped: false, ...mas });

  // ---------- 1. la mitad, solo lo de fuera (a = cuánto hay de fuera) ----------
  const mMitad = mat(VSD, `${PROF}${CORTE} uniform sampler2D tC; varying vec2 vUv; uniform vec2 uPx;
    void main() {
      vec2 p; float k, t = corta( vDir, p, k ); vec4 s = vec4( 0.0 );
      for ( int i = 0; i < 4; i ++ ) { vec2 uv = vUv + ( vec2( i & 1, i >> 1 ) - 0.5 ) * uPx * 1.0; if ( hondo( uv ) < t + ( k < 0.5 ? 0.2 : 0.05 ) / uP2.z ) continue; vec3 c = min( texture2D( tC, uv ).rgb, vec3( 24.0 ) ); s += vec4( c, 1.0 ); }
      gl_FragColor = s * 0.25;
    }`);
  // y, a la cuarta parte, solo las luces, subidas: si no, al reducirla se perdían
  const mLuz = mat(VS, `uniform sampler2D tM; uniform vec2 uPx; varying vec2 vUv;
    void main() { vec3 s = vec3( 0.0 ); for ( int i = 0; i < 4; i ++ ) { vec4 c = textureLod( tM, vUv + ( vec2( i & 1, i >> 1 ) - 0.5 ) * uPx * 2.0, 0.0 ); float l = max( c.r, max( c.g, c.b ) ); s += c.rgb * clamp( ( l - 0.8 ) * 4.0, 0.0, 14.0 ); } gl_FragColor = vec4( s * 0.25, 1.0 ); }`);
  // ---------- 2. destellos: cada luz se alarga a lo largo de la escobilla (de sus rayas) y, con agua, además en otras dos direcciones ----------
  const mDest = mat(VSD, `${CORTE} uniform sampler2D tL; uniform float uTope; uniform mat4 uAPant; uniform vec4 uEst; uniform vec4 uEst2; uniform vec4 uEje1; uniform vec4 uEje2; uniform vec2 uPx; varying vec2 vUv;
    vec3 luz( vec2 uv, float l ) { return textureLod( tL, uv, max( 0.0, l - 1.0 ) ).rgb; }
    vec3 tira( vec2 d, float largo, float caida ) { vec3 s = vec3( 0.0 ); float w = 0.0;      // las muestras se separan hacia la punta, y cada una coge un trozo igual de ancho que su hueco: así no salen puntitos
      for ( int i = 0; i < 24; i ++ ) { float x = ( float( i ) + 0.5 ) / 24.0, e = exp( - caida * x ); vec2 o = d * largo * x * x; float m = clamp( log2( largo * x * 0.083 / uPx.y ) - 0.3, 0.0, 4.0 ), l = 1.0 + m; e *= 1.0 + 0.8 * m; s += ( luz( vUv + o, l ) + luz( vUv - o, l ) ) * e; w += e / ( 1.0 + 0.8 * m ); } return s / w; }
    void main() {
      vec2 p; float k, t = corta( vDir, p, k ); vec2 e = p.x < uEje2.x ? uEje1.xy : uEje2.xy, r = normalize( p - e + 1e-4 ); if ( k > 0.5 ) r = vec2( 0.0, 1.0 );
      // esa dirección del cristal, llevada a la pantalla
      vec3 g = k < 0.5 ? vec3( - uL.y * r.y, uL.x * r.y, r.x ) : vec3( 0.0, 1.0, 0.0 ); vec4 a = uAPant * vec4( vDir * t, 1.0 ), b = uAPant * vec4( vDir * t + g * 0.02, 1.0 );
      vec2 d = ( b.xy / b.w - a.xy / a.w ) * vec2( uPx.y / uPx.x, 1.0 ); d = normalize( d + 1e-6 ); vec2 as = vec2( uPx.x / uPx.y, 1.0 ), d2 = vec2( d.x * 0.5 - d.y * 0.866, d.y * 0.5 + d.x * 0.866 ), d3 = vec2( d.x * 0.5 + d.y * 0.866, d.y * 0.5 - d.x * 0.866 );
      float agua = min( 1.0, uEst.x + uEst2.z ), raya = max( uEst2.w, 0.35 * agua ), gra = max( uEst.z, uEst.y * 0.6 );
      vec3 s = tira( d * as, 0.16 + 0.4 * uEst2.w + 0.16 * agua, 3.0 ) * ( 2.4 * raya + 0.25 * gra + 1.3 * agua );
      if ( agua > 0.02 ) s += ( tira( d2 * as, 0.18, 3.6 ) + tira( d3 * as, 0.18, 3.6 ) ) * 1.4 * agua;
      s += ( luz( vUv, 3.0 ) + luz( vUv, 4.0 ) + 1.4 * luz( vUv, 5.0 ) ) * ( 0.9 * agua + 0.9 * gra + 0.45 * uEst2.w + 0.5 * uEst2.x + 0.8 * uEst.w );
      s /= 1.0 + max( s.r, max( s.g, s.b ) ) / uTope; gl_FragColor = vec4( min( s, vec3( 30.0 ) ), 1.0 );
    }`);
  // ---------- 3. la luna ----------
  const mLuna = mat(VSD, `${PROF}${CORTE}${AZAR}
    #include <packing>
    uniform sampler2D tC; uniform sampler2D tM; uniform sampler2D tD; uniform sampler2D tS; uniform sampler2D tN; uniform sampler2D tSomb; uniform mat4 uASomb; uniform vec4 uEst; uniform vec4 uEst2; uniform vec4 uEst3; uniform vec4 uGrieta; uniform vec4 uEje1; uniform vec4 uEje2;
    uniform float uT; uniform float uDesde; uniform vec2 uCorre; uniform float uVel; uniform vec3 uSolD; uniform vec3 uSolC; uniform float uSolS; uniform float uNoche; uniform vec2 uPx; uniform float uCielo; uniform float uMezcla; varying vec2 vUv;
    #define PI 3.14159265
    vec4 difu( vec2 uv, float l ) { vec2 o = uPx * exp2( l ); return 0.25 * ( textureLod( tM, uv + o, l ) + textureLod( tM, uv - o, l ) + textureLod( tM, uv + vec2( o.x, - o.y ), l ) + textureLod( tM, uv + vec2( - o.x, o.y ), l ) ); }
    // una escobilla: hace cuánto pasó por aquí (segundos), y si la tenemos delante. e: eje x, y, desde dónde barre y hasta dónde
    float pasa( vec2 p, vec4 e, float ang, inout float hoja, inout float rad ) {
      vec2 q = p - e.xy; float r = length( q ), a = atan( q.y, q.x ), f = ( a - 0.03 ) / ( ang - 0.03 ); vec2 u = vec2( cos( uEst3.z ), sin( uEst3.z ) ); float x = dot( q, u ), y = abs( dot( q, vec2( - u.y, u.x ) ) );
      float an = smoothstep( 0.0, 0.05, x ) * 0.003 + 0.0035;      // el brazo y, encima, la goma
      hoja = max( hoja, smoothstep( an + 0.0022, an - 0.0012, y ) * step( 0.0, x ) * smoothstep( e.w + 0.004, e.w, x ) ); if ( r > e.z ) hoja = max( hoja, 0.8 * smoothstep( 0.0135, 0.0095, y ) * step( e.z, x ) * smoothstep( e.w + 0.004, e.w, x ) );
      if ( uEst3.y < 0.5 || r < e.z || r > e.w || f < 0.0 || f > 1.0 ) return 1e3; rad = r;
      float fi = acos( 1.0 - 2.0 * f ) / ( 2.0 * PI ), v = uEst3.y - 1.0; return min( fract( v - fi ), fract( v + fi ) ) * uEst3.w;
    }
    // gotas sueltas en una cuadrícula; cada una nace, vive y se va. Las que cayeron antes de la última pasada ya no están
    void gotas( vec2 p, float cel, float hay, float vida, float r0, float r1, float hace, float sem, inout vec3 N, inout float bri ) {
      vec2 q = p / cel, c = floor( q ), f = q - c; vec4 h = az4( c + sem ); float tt = uT / vida + h.w + 40.0, g = floor( tt ), edad = ( tt - g ) * vida; vec4 z = az4( c + g * 7.31 + sem * 3.0 );
      if ( z.w > hay || edad > hace ) return; float r = mix( r0, r1, z.z * z.z ) * smoothstep( 0.0, 0.05, edad ) * smoothstep( vida, vida * 0.86, edad ) / cel; if ( r <= 0.01 ) return;
      vec2 d = ( f - 0.5 - ( z.xy - 0.5 ) * ( 1.0 - 2.0 * r ) ) / r; d.x += 0.22 * sin( d.y * 2.1 + h.x * 6.0 ); d.y *= mix( 0.95, 0.72, h.y ); float l = dot( d, d ); if ( l >= 1.0 ) return;
      float m = smoothstep( 1.0, 0.72, l ); N.xy = mix( N.xy, d * ( 0.45 + 0.55 * l ), m ); N.z = max( N.z, m ); bri = max( bri, m * smoothstep( 0.25, 0.95, l ) );
    }
    // regueros: hilos que bajan (o suben, con el aire) haciendo eses y dejan estela
    void regueros( vec2 p, float ancho, float hay, float hace, float sem, inout vec3 N, inout float bri ) {
      float s = uCorre.y < 0.0 ? - 1.0 : 1.0, col = floor( p.x / ancho ); vec4 h = az4( vec2( col, sem ) ); if ( h.x > hay ) return;
      float y = p.y - uCorre.x * ( 0.6 + 0.9 * h.y ), ond = sin( p.y * 31.0 + h.z * 9.0 ) * 0.10 + sin( p.y * 73.0 + h.w * 20.0 ) * 0.05, x = ( fract( p.x / ancho ) - 0.5 - ( h.w - 0.5 ) * 0.4 - ond );
      float yy = y / 0.42 + h.z * 7.0, tr = fract( yy * s ), cola = tr; vec4 z = az4( vec2( floor( yy * s ), col + sem ) ); if ( z.x > hay ) return;      // tr: 0 en la cola, 1 en la cabeza
      float w = ( 0.05 + 0.10 * z.y ) * smoothstep( 0.0, 0.7, cola ) * smoothstep( 1.0, 0.985, cola ) * ( 0.8 + 0.3 * sin( p.y * 160.0 + h.x * 50.0 ) ); if ( hace < 0.25 + 0.4 * h.z || w < 0.004 ) return;
      float d = x / w; if ( abs( d ) >= 1.0 ) return; float m = smoothstep( 1.0, 0.6, abs( d ) ); N.xy = mix( N.xy, vec2( d, 0.15 * sin( p.y * 90.0 ) ), m ); N.z = max( N.z, m ); bri = max( bri, m * smoothstep( 0.3, 0.95, abs( d ) ) * 0.8 );
    }
    // ---- la grieta: el impacto (ojo de buey), patas que se abren y se alargan y una larga que cruza la luna. x: raya, y: halo, z: el agujerito ----
    vec3 grieta( vec2 p, out vec2 dobla ) {
      vec2 q = p - uGrieta.xy; float r = length( q ), k = uGrieta.z, a = atan( q.y, q.x ), ray = 0.0, halo = 0.0; dobla = vec2( 0.0 ); if ( r > 0.2 + 1.3 * k ) return vec3( 0.0 );
      for ( int i = 0; i < 11; i ++ ) {
        vec4 h = az4( vec2( float( i ), uGrieta.w ) ); bool larga = i < 3; float th = larga ? ( i == 0 ? 0.10 : i == 1 ? 3.02 : -1.15 ) + ( h.x - 0.5 ) * 0.3 : ( float( i ) + h.x * 0.8 ) * 0.785, L = larga ? ( 0.04 + 0.78 * k * k * ( i == 2 ? 0.5 : 1.0 ) ) : ( 0.02 + 0.03 * h.y + 0.17 * k * h.z );
        vec2 u = vec2( cos( th ), sin( th ) ); float x = dot( q, u ), y = dot( q, vec2( - u.y, u.x ) ); if ( x < 0.0 || x > L ) continue;
        y += ( sin( x * 21.0 + h.w * 9.0 ) - sin( h.w * 9.0 ) ) * 0.010 * min( 1.0, x * 9.0 ) + ( sin( x * 67.0 + h.y * 9.0 ) - sin( h.y * 9.0 ) ) * 0.0022 + ( abs( fract( x * 13.0 + h.z ) - 0.5 ) - 0.25 ) * 0.006 * min( 1.0, x * 20.0 );
        float w = 0.0019 * ( 0.45 + 0.75 * smoothstep( L, L * 0.3, x ) ), s = smoothstep( w * 1.8, w * 0.5, abs( y ) ) * smoothstep( L, L - 0.012, x ); ray = max( ray, s * ( 0.65 + 0.35 * sin( x * 160.0 + h.x * 30.0 ) ) ); halo = max( halo, exp( - abs( y ) * 420.0 ) * smoothstep( L, L * 0.6, x ) ); dobla += vec2( - u.y, u.x ) * sign( y ) * exp( - abs( y ) * 260.0 ) * 0.5 * smoothstep( L, L * 0.6, x );
      }
      for ( int j = 0; j < 2; j ++ ) { float R = j == 0 ? 0.017 : 0.036 * smoothstep( 0.15, 0.5, k ), g = sin( a * ( 3.0 + float( j ) ) + 1.7 * float( j ) ) > -0.25 ? 1.0 : 0.0; if ( R > 0.005 ) ray = max( ray, g * 0.75 * smoothstep( 0.0014, 0.0004, abs( r - R * ( 1.0 + 0.10 * sin( a * 5.0 ) ) ) ) ); }
      return vec3( ray, halo, smoothstep( 0.0075, 0.0045, r * ( 1.0 + 0.2 * sin( a * 7.0 ) ) ) );
    }
    void main() {
      vec4 base = texture2D( tC, vUv ); float dep = hondo( vUv ); gl_FragColor = vec4( base.rgb, uCielo > 0.5 ? step( 0.99999, dep ) : 1.0 );
      vec2 p; float cual, t = corta( vDir, p, cual ); if ( dep < t + ( cual < 0.5 ? 0.2 : 0.05 ) / uP2.z ) return;
      bool front = cual < 0.5; float hoja = 0.0, hace = 1e3, rad = 0.0, agua = min( 1.0, uEst.x + uEst2.z ), barre = 0.0, junta = 1e3;
      if ( front ) {
        float r1 = 0.0, r2 = 0.0; hace = min( pasa( p, uEje1, 1.70, hoja, r1 ), uEje2.w > 0.0 ? pasa( p, uEje2, 1.70, hoja, r2 ) : 1e3 ); rad = max( r1, r2 ); if ( rad > 0.0 ) barre = 1.0;
        hace = min( hace, hace > 900.0 ? 1e3 : max( hace, 0.0 ) ); if ( hace > uDesde ) hace = 1e3;
      }
      if ( hace > 900.0 ) barre = 0.0;
      vec4 S = texture2D( tS, p * vec2( 0.5, 1.0 ) ), am4 = textureLod( tM, vec2( 0.5, 0.55 ), 7.0 ); vec3 am = am4.rgb / max( am4.a, 0.05 ); am /= 1.0 + max( am.r, max( am.g, am.b ) ) * uNoche * 4.0;      // de noche un foco en el centro de la imagen no enciende todas las gotas a la vez
      // rayas que deja la escobilla vieja (y un poco cualquiera): arcos alrededor de su eje
      float ra = 0.0; if ( barre > 0.0 ) { float x = rad * 260.0, n = az2( vec2( floor( x ), 3.0 ) ).x, n2 = az2( vec2( floor( x * 0.21 ), 9.0 ) ).x; ra = smoothstep( 1.0 - 0.30 * uEst2.w - 0.02, 1.0, max( n * 0.98, n2 ) ) * smoothstep( 0.0, 0.3, fract( x ) ) * smoothstep( 1.0, 0.7, fract( x ) ); ra = max( ra, uEst2.w * smoothstep( 0.62, 0.9, n2 ) ) * uEst2.w; }
      // ---- agua ----
      vec3 N = vec3( 0.0 ); float bri = 0.0, turbio = 0.0; vec2 dob = vec2( 0.0 );
      if ( agua > 0.004 ) {
        float cuaja = 1.0 - exp( - hace * ( 0.2 + 3.4 * pow( agua, 2.4 ) * ( 0.6 + 0.4 * min( uVel / 80.0, 1.4 ) ) ) ), lam = agua * cuaja; vec2 co = front ? vec2( 0.0, uCorre.x ) : cual < 1.5 ? vec2( - uCorre.x * 0.7 * sign( p.x ), uCorre.y * 0.0 - uT * 0.06 ) : vec2( 0.0, - uT * 0.08 );
        vec4 n1 = texture2D( tN, ( p - co * 0.8 ) * vec2( 5.2, 2.6 ) ), n2 = texture2D( tN, ( p - co * 1.3 ) * vec2( 13.0, 5.0 ) + 0.37 );
        float corre = smoothstep( 0.42, 1.0, agua ) * cuaja; dob = ( ( n1.xy - 0.5 ) * 0.9 + ( n2.xy - 0.5 ) * 0.8 ) * ( corre * 2.2 + 1.2 * uEst2.z ); dob += ( texture2D( tN, vec2( rad * 24.0, p.x * 0.6 ) ).xy - 0.5 ) * ra * 1.2;
        float h1 = agua * 1.5; gotas( p, 0.0062, h1 * 0.75, 1.6 + 1.6 * ( 1.0 - agua ), 0.0008, 0.0026, hace, 1.0, N, bri ); gotas( p + 0.003, 0.0125, h1 * 0.6, 2.3 + 2.0 * ( 1.0 - agua ), 0.0016, 0.0052, hace, 5.0, N, bri );
        if ( agua > 0.18 ) { gotas( p - co * 0.12, 0.024, agua * 0.75, 3.0, 0.004, 0.0098, hace, 11.0, N, bri ); if ( front ) { regueros( p, 0.034, agua * 0.95 * cuaja, hace, 2.0, N, bri ); regueros( p + 0.011, 0.055, agua * 0.8 * cuaja, hace, 6.0, N, bri ); } }
        turbio = corre * 0.55 + 0.10 * lam + 0.4 * ra; turbio = max( turbio, uEst2.z );
      }
      vec2 asp = vec2( uPx.x / uPx.y, 1.0 ), uv = vUv + dob * 0.045 * asp; if ( agua > 0.004 && hondo( uv ) < t ) uv = vUv;
      float lodT = 0.6 + 3.4 * turbio; vec3 c;
      vec4 dif = difu( uv, lodT ); c = mix( texture2D( tC, uv ).rgb, dif.a > 0.02 ? dif.rgb / dif.a : base.rgb, smoothstep( 0.03, 0.35, turbio ) ); vec3 dst = texture2D( tD, vUv ).rgb;
      if ( N.z > 0.0 ) {      // la gota: la calle entera, pequeña y del revés, con el borde oscuro y un brillo del lado de la luz
        vec2 g = vUv - N.xy * vec2( 0.16, 0.22 ) * asp; vec4 q = textureLod( tM, clamp( g, 0.01, 0.99 ), 2.2 ); vec3 d = q.a > 0.06 ? q.rgb / q.a : am * 0.8; d = mix( d, am, 0.15 );
        d *= 1.0 - 0.6 * bri * ( 0.55 + 0.45 * N.y ); d += dst * ( 0.10 + 0.32 * bri ); c = mix( c, d, N.z * 0.93 );
      }
      // el sol, si le da a la luna en este punto: con la grasa, el polvo o la escarcha la enciende entera
      float sol = 0.0, fase = 0.0;
      if ( uSolS > 0.001 ) {
        vec3 o = vDir * t; vec4 s = uASomb * vec4( o + vec3( 0.12, 0.05, 0.0 ) * ( front ? 1.0 : 0.0 ), 1.0 ); vec2 su = s.xy / s.w; float z = s.z / s.w - 0.0012;
        #ifdef SOMBRA
          float q = 1.0 / 4096.0; for ( int i = 0; i < 4; i ++ ) sol += 0.25 * step( z, unpackRGBAToDepth( texture2D( tSomb, su + ( vec2( i & 1, i >> 1 ) - 0.5 ) * q * 3.0 ) ) ); if ( su.x < 0.0 || su.x > 1.0 || su.y < 0.0 || su.y > 1.0 ) sol = 1.0;
        #else
          sol = 1.0;
        #endif
        float ct = clamp( dot( normalize( vDir ), uSolD ), -1.0, 1.0 ), an = acos( ct ); fase = 1.7 * exp( - an * 5.0 ) + 0.42 * exp( - an * 1.7 ) + 0.03; sol *= uSolS * smoothstep( 0.0, 0.18, front ? dot( uSolD, vec3( uL.x, uL.y, 0.0 ) ) : cual < 1.5 ? uSolD.z * sign( vDir.z ) : - uSolD.x );
      }
      vec3 solL = mix( uSolC, vec3( dot( uSolC, vec3( 0.34 ) ) ), 0.45 ) * sol;
      // ---- por dentro: grasa y vaho ----
      if ( uEst.z > 0.004 ) { float g = uEst.z * ( 0.55 + 0.9 * S.a ); c = mix( c, c * ( 1.0 - 0.05 * g ) + solL * fase * g * 1.5, 1.0 ); c = c * ( 1.0 - 0.55 * min( 1.0, g * sol * fase * 1.6 ) ) + dst * g * 0.55; }
      if ( uEst2.x > 0.004 && cual < 1.5 ) {      // el vaho se abre desde abajo, por donde sopla el aire, en dos lóbulos
        float alt = p.y / uL2.w, lob = 0.10 * cos( p.x * 9.0 ) + 0.08 * ( S.a - 0.5 ), lim = ( 1.0 - uEst2.x ) * 1.45 - 0.22, f = smoothstep( lim - 0.02, lim + 0.22, alt + lob ) * smoothstep( 0.0, 0.12, uEst2.x ); if ( ! front ) f = smoothstep( 0.0, 0.3, uEst2.x );
        vec4 b = difu( vUv, 4.6 ); vec3 v = ( b.a > 0.02 ? b.rgb / b.a : am ) * 0.8 + am * 0.22 + dst * 0.35 + solL * ( 0.10 + fase * 0.6 ); float gr = 0.93 + 0.10 * S.b; c = mix( c, v * gr, f * ( 0.90 + 0.06 * S.a ) );
      }
      c += dst * ( turbio * 0.35 + ra * 0.9 + 0.05 * agua ) * ( 1.0 - N.z );
      // ---- por fuera: suciedad, escarcha y nieve ----
      if ( uEst.y > 0.004 ) {
        float q = uEst.y, lim = front && length( p - uEje1.xy ) < uEje1.w || front && uEje2.w > 0.0 && length( p - uEje2.xy ) < uEje2.w ? 1.0 : 0.0, bor = lim > 0.5 ? 0.5 : 1.0; vec2 a = p - ( p.x < uEje2.x ? uEje1.xy : uEje2.xy );
        float arco = lim > 0.5 ? 0.75 + 0.5 * az2( vec2( floor( length( a ) * 170.0 ), 1.0 ) ).x : 1.0, pol = q * S.r * bor * arco, bar = smoothstep( 1.02 - 0.75 * q, 1.12 - 0.62 * q, S.g ) * ( lim > 0.5 ? 0.72 : 1.0 ), k = clamp( pol * 0.8 + bar * 0.93, 0.0, 0.97 );
        if ( lim > 0.5 && uEst2.w > 0.5 && q > 0.5 && uEst3.y > 0.5 ) k = max( k, smoothstep( 0.5, 0.95, q ) * ( 0.50 + 0.42 * smoothstep( 0.30, 0.62, 0.55 * arco + 0.5 * S.r - 0.2 ) ) );      // escobilla seca sobre barro: lo unta en arcos
        vec3 lu = am * 0.55 + difu( vUv, 5.0 ).rgb * 0.35 + dst * 0.22 + solL * ( 0.10 + 0.5 * fase * ( 1.0 - 0.7 * bar ) ), tono = mix( vec3( 0.52, 0.44, 0.34 ), vec3( 0.13, 0.095, 0.06 ), bar ); c = mix( c, lu * tono * 1.25, k ); c += solL * fase * pol * 0.9 + dst * pol * 0.35;
      }
      if ( uEst.w > 0.004 ) {
        float hu = 0.0; if ( front && uEst3.x > 0.5 ) { vec2 d = ( p - vec2( uL2.y, uL2.x - 0.02 ) ) / vec2( 0.115, 0.055 / uL.x ); float r = length( d ) + 0.22 * ( S.r - 0.5 ) + 0.10 * sin( p.y * 420.0 + 3.0 * sin( p.x * 40.0 ) ); hu = smoothstep( 1.08, 0.86, r ); }
        float e = smoothstep( 1.0 - uEst.w, 1.12 - uEst.w * 0.8, 0.35 * S.b + 0.65 * ( 1.0 - p.y / uL2.w * 0.35 ) * ( 0.6 + 0.4 * S.r ) + 0.12 ); e = max( e, smoothstep( 0.72, 1.0, uEst.w ) ); float k = e * ( 0.80 + 0.19 * S.b ) * ( 1.0 - hu );
        vec4 b = difu( vUv + ( S.ra - 0.5 ) * 0.05, 5.0 ); vec3 v = ( b.a > 0.02 ? b.rgb / b.a : am ) * vec3( 0.42, 0.45, 0.48 ) + am * vec3( 0.42, 0.47, 0.54 ) + dst * 0.30 + solL * ( 0.08 + fase * 0.45 ); c = mix( c, v * ( 0.55 + 0.75 * S.b ), k ); c = mix( c, c * 0.92 + am * 0.10 * S.b, hu * ( 1.0 - 0.6 * S.b ) );
      }
      // ---- la escobilla, por fuera del agua ----
      if ( front && uEst.w < 0.6 && uEst2.y < 0.5 ) c = mix( c, am * 0.02 + vec3( 0.004 ) + solL * 0.02, hoja * 0.96 );
      if ( uEst2.y > 0.004 && front ) { float al = p.y / uL2.w, li = 1.06 - uEst2.y * 1.25 + 0.05 * ( S.r - 0.5 ) + 0.03 * sin( p.x * 11.0 ) + 0.07 * ( S.a - 0.5 ), k = smoothstep( li - 0.004, li + 0.012, al ); vec3 v = am * ( 0.42 + 0.3 * S.r ) * vec3( 0.93, 0.97, 1.06 ) + solL * 0.12 + dst * 0.05; v *= 0.75 + 0.25 * smoothstep( li, li + 0.16, al ); c = mix( c, v, k ); }
      if ( front && uGrieta.z > 0.002 ) {
        vec2 du; vec3 g = grieta( p, du ); vec3 lu = am * 1.7 + dst * 0.5 + solL * 0.25; if ( g.y > 0.01 ) c = mix( c, texture2D( tC, vUv + du * 0.010 * asp ).rgb * 0.55, min( 1.0, g.y ) * 0.8 );
        c = mix( c, lu, g.x * 0.92 ); c = mix( c, am * 0.55, 0.35 * smoothstep( 0.030, 0.012, length( p - uGrieta.xy ) ) ); c = mix( c, lu * 1.15, g.z );
      }
      gl_FragColor.rgb = max( mix( base.rgb, c, uMezcla ), vec3( 0.0 ) );
    }`);

  // ---------- los dibujos que no se mueven: polvo, manchas, cristales de hielo y restregones (una vez) y las ondas del agua ----------
  const RUIDO = `${AZAR} varying vec2 vUv; uniform vec2 uTam;
    float ru( vec2 p, vec2 r ) { vec2 i = floor( p ), f = p - i; f = f * f * ( 3.0 - 2.0 * f ); vec2 j = mod( i, r ), k = mod( i + 1.0, r ); return mix( mix( az2( j ).x, az2( vec2( k.x, j.y ) ).x, f.x ), mix( az2( vec2( j.x, k.y ) ).x, az2( k ).x, f.x ), f.y ); }
    float fb( vec2 p, vec2 r ) { float s = 0.0, a = 0.5; for ( int i = 0; i < 5; i ++ ) { s += a * ru( p, r ); p *= 2.0; r *= 2.0; a *= 0.5; } return s / 0.97; }`;
  const mSuc = mat(VS, `${RUIDO}
    void main() {
      vec2 p = vUv * vec2( 2.0, 1.0 ); float a = fb( p * 4.0, vec2( 8.0, 4.0 ) ), b = fb( p * 34.0 + a * 2.0, vec2( 68.0, 34.0 ) ), gr = az2( floor( vUv * uTam ) ).x; gl_FragColor.r = clamp( 0.18 + 0.55 * smoothstep( 0.25, 0.75, a ) + 0.42 * ( b - 0.5 ) + 0.16 * ( gr - 0.5 ), 0.0, 1.0 );
      // salpicaduras de barro y mosquitos: manchas redondas deshilachadas, unas pocas grandes y muchas pequeñas
      float m = 0.0; for ( int o = 0; o < 4; o ++ ) { float n = o == 0 ? 7.0 : o == 1 ? 15.0 : o == 2 ? 34.0 : 80.0; vec2 q = p * n, c = floor( q ); for ( int j = -1; j < 2; j ++ ) for ( int i = -1; i < 2; i ++ ) { vec2 k = c + vec2( i, j ), kk = mod( k, vec2( 2.0 * n, n ) ); vec4 h = az4( kk + n ); float hay = o == 0 ? 0.6 : o == 1 ? 0.55 : 0.55; if ( h.w > hay ) continue; vec2 d = q - k - 0.2 - 0.6 * h.xy; float R = 0.07 + 0.27 * h.z * h.z * h.z, r = length( d * vec2( 1.0, 0.75 + 0.5 * h.y ) ) + ( ru( q * 5.0, vec2( 10.0 * n, 5.0 * n ) ) - 0.5 ) * R * 1.1 + ( ru( q * 14.0, vec2( 28.0 * n, 14.0 * n ) ) - 0.5 ) * R * 0.7; m = max( m, smoothstep( R, R * 0.55, r ) * ( 0.45 + 0.55 * h.x ) * ( 0.75 + 0.5 * smoothstep( 0.2, 0.9, r / R ) ) ); } }
      gl_FragColor.g = m;
      // hielo: cada trozo crece en una dirección, con espinas a los lados
      vec2 q = p * 9.0 + ( vec2( a, b ) - 0.5 ) * 0.9, c = floor( q ); float d1 = 9.0, an = 0.0, sem = 0.0; vec2 dd = vec2( 0.0 ); for ( int j = -1; j < 2; j ++ ) for ( int i = -1; i < 2; i ++ ) { vec2 k = c + vec2( i, j ); vec4 h = az4( mod( k, vec2( 18.0, 9.0 ) ) + 50.0 ); vec2 d = q - k - h.xy; float l = dot( d, d ); if ( l < d1 ) { d1 = l; dd = d; an = h.z * 6.2832; sem = h.w; } }
      vec2 u = vec2( cos( an ), sin( an ) ); float x = dot( dd, u ), y = dot( dd, vec2( - u.y, u.x ) ), es = abs( fract( ( x - abs( y ) * 0.62 ) * 9.0 + sem ) - 0.5 ) * 2.0, es2 = abs( fract( ( x + abs( y ) * 0.4 ) * 27.0 + sem * 5.0 ) - 0.5 ) * 2.0; float hi = 0.45 * pow( es, 2.2 ) + 0.25 * es2 * es2 + 0.35 * exp( - abs( y ) * 26.0 ) + 0.25 * ( gr - 0.4 ) + 0.18 * b; gl_FragColor.b = clamp( hi, 0.0, 1.0 );
      // restregones de trapo: arcos anchos cruzados, y alguna huella
      float tr = 0.0; for ( int i = 0; i < 5; i ++ ) { vec4 h = az4( vec2( float( i ), 77.0 ) ); vec2 o = vec2( h.x * 2.0, h.y ) + vec2( cos( h.z * 6.3 ), sin( h.z * 6.3 ) ) * 0.8; float r = length( p - o ); tr += ( 0.5 + 0.5 * sin( r * ( 150.0 + 60.0 * h.w ) + 5.0 * a ) ) * smoothstep( 0.13, 0.05, abs( r - 0.8 ) ) * 0.5; }
      gl_FragColor.a = clamp( 0.25 + 0.45 * a + 0.4 * tr + 0.1 * ( b - 0.5 ), 0.0, 1.0 );
    }`, { uniforms: { uTam: { value: v2(2048, 1024) } } });
  const mOnd = mat(VS, `${RUIDO} float al( vec2 p ) { return fb( p * 6.0, vec2( 6.0 ) ) + 0.35 * fb( p * 24.0 + 3.0, vec2( 24.0 ) ); }
    void main() { float e = 1.0 / 256.0, h = al( vUv ); gl_FragColor = vec4( clamp( 0.5 + vec2( al( vUv + vec2( e, 0.0 ) ) - h, al( vUv + vec2( 0.0, e ) ) - h ) * 9.0, 0.0, 1.0 ), h, 1.0 ); }`, { uniforms: { uTam: { value: v2(256, 256) } } });
  let rS = null, rO = null;
  function cuece() {
    const o = { type: THREE.UnsignedByteType, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, anisotropy: 4 }; rS = rt(2048, 1024, o); rO = rt(256, 256, o);
    for (const [m, r] of [[mSuc, rS], [mOnd, rO]]) { renderer.setRenderTarget(r); renderer.render(esc(m), camQ); } U.tS.value = rS.texture; U.tN.value = rO.texture;
  }

  // ---------- el pase ----------
  const e1 = esc(mMitad), eL = esc(mLuz), e2 = esc(mDest), e3 = esc(mLuna), pase = new Pass(); pase.enabled = false; pase.nombre = 'parabrisas'; pase.mezcla = U.uMezcla; pase.tope = U.uTope;
  pase.render = function (r, escribe, lee) {
    const de = r.getRenderTarget(), ac = r.autoClear; r.autoClear = false; if (!rS) cuece(); U.tC.value = lee.texture; U.tProf.value = lee.depthTexture; U.uPx.value.set(1 / lee.width, 1 / lee.height); U.uCielo.value = this.conCielo ? 1 : 0;
    const w = Math.max(2, lee.width >> 1), h = Math.max(2, lee.height >> 1); if (rM.width !== w || rM.height !== h) { rM.setSize(w, h); for (const q of [rL, rD]) q.setSize(Math.max(2, w >> 1), Math.max(2, h >> 1)); }
    const m = sol && sol.castShadow && sol.shadow.map; if (!!m !== !!mLuna.defines?.SOMBRA) { mLuna.defines = m ? { SOMBRA: 1 } : {}; mLuna.needsUpdate = true; } U.tSomb.value = m ? m.texture : null;
    r.setRenderTarget(rM); r.render(e1, camQ); r.setRenderTarget(rL); r.render(eL, camQ); r.setRenderTarget(rD); r.render(e2, camQ); r.setRenderTarget(this.renderToScreen ? null : escribe); r.render(e3, camQ); r.setRenderTarget(de); r.autoClear = ac;
  };
  pase.setSize = () => {};

  // ---------- qué hay puesto ahora mismo ----------
  const M = new THREE.Matrix4(), tabla = new WeakMap(), sinL = 1e-3;
  // metros que ha corrido el agua por la luna hasta el segundo t: cae por su peso y, con velocidad, el aire la empuja hacia arriba
  function corrido(o) {
    let q = tabla.get(o.sim); if (!q) tabla.set(o.sim, q = {}); const k = o.yo.d.id, f = v => { const x = v * 3.6 / 78 / Math.sqrt(o.L.peso); return -0.075 + 0.075 * Math.min(9, x * x); }; let l = q[k];
    if (!l) { l = q[k] = [0]; for (let i = 1; i <= Math.ceil(o.sim.dur * 10) + 2; i++) l.push(l[i - 1] + 0.1 * f(Math.abs(o.estado(o.sim, o.yo, Math.min(o.sim.dur, i / 10)).v) || 0)); }
    const x = Math.max(0, Math.min(l.length - 1.001, o.t * 10)), i = Math.floor(x); return [l[i] + (l[i + 1] - l[i]) * (x - i), f(o.v)];
  }
  const A = {
    pase, ahora: { ...LIMPIO }, activo: false,
    // o: { dentro, sim, yo, t, grupo (del vehículo), ojo (en el vehículo), V (VISION de su tipo), v (m/s), cristal, estado, noche, dirSol, colSol, fSol }
    pon(o) {
      const c = o.cristal, L = o.dentro && c && lunaDe(o.yo.d.tipo, o.V), a = A.ahora; A.activo = pase.enabled = false; if (!L) return false;
      for (const k of ESTADOS) a[k] = Math.max(0, Math.min(1, valorEn(c[k], o.sim, o.t))); a.hueco = !!valorEn(c.hueco, o.sim, o.t, true); const W = vueltas(c.limpia, o.sim, o.t); a.limpia = W.k;
      if (!W.k && !ESTADOS.some(k => k !== 'desgaste' && a[k] > sinL)) return false;
      const inc = L.inc * Math.PI / 180, s = Math.sin(inc), co = Math.cos(inc), pie = L.baja / s, largo = (L.baja + L.sube) / s;
      U.uL.value.set(s, co, s * L.d, L.w); U.uCint.value = L.cint; U.uL2.value.set(pie, o.ojo.z, L === LUNAS.turismo ? -1.75 : -2.6, largo);
      M.copy(o.grupo.matrixWorld).invert().multiply(cam.matrixWorld); const el = M.elements; el[12] = el[13] = el[14] = 0; U.uAlCoche.value.multiplyMatrices(M, cam.projectionMatrixInverse); U.uAPant.value.copy(U.uAlCoche.value).invert();
      const P = cam.projectionMatrix.elements; U.uP2.value.set(P[10], P[14], cam.far, 0);
      U.uEst.value.set(a.agua, a.sucio, a.pelicula, a.escarcha); U.uEst2.value.set(a.vaho, a.nieve, a.cortina, a.desgaste); { const G = c.grietaEn || [0.16, 0.52, 4]; U.uGrieta.value.set(G[0], G[1], a.grieta, G[2] ?? 4); }
      const fr = W.n - Math.floor(W.n), ang = 0.03 + (1.70 - 0.03) * (W.k ? 0.5 - 0.5 * Math.cos(2 * Math.PI * fr) : 0); U.uEst3.value.set(a.hueco ? 1 : 0, W.k ? 1 + fr : 0, ang, PERIODO[W.k]); U.uDesde.value = W.desde == null ? 0 : o.t - W.desde;
      L.ejes.forEach(([x, r], i) => (i ? U.uEje2 : U.uEje1).value.set(x, -0.02, r * 0.22, r)); if (L.ejes.length < 2) U.uEje2.value.set(9, 0, 0, 0);
      const [co1, fl] = corrido({ ...o, L }); U.uCorre.value.set(co1, fl); U.uVel.value = o.v * 3.6; U.uT.value = o.t; U.uNoche.value = o.noche;
      if (o.dirSol && o.fSol > 0.01) {
        M.copy(o.grupo.matrixWorld).invert(); U.uSolD.value.copy(o.dirSol).transformDirection(M); U.uSolS.value = o.fSol; U.uSolC.value.set(o.colSol.r, o.colSol.g, o.colSol.b);
        if (sol.shadow) { M.copy(o.grupo.matrixWorld).multiply(new THREE.Matrix4().makeTranslation(o.ojo.x, o.ojo.y, o.ojo.z)); U.uASomb.value.multiplyMatrices(sol.shadow.matrix, M); }
      } else U.uSolS.value = 0;
      return A.activo = pase.enabled = true;
    },
    prepara() { return Promise.all([mMitad, mLuz, mDest, mLuna].map(m => renderer.compileAsync(esc(m), camQ).catch(() => {}))); },
    libera() { for (const m of [mMitad, mLuz, mDest, mLuna, mSuc, mOnd]) m.dispose(); for (const r of [rM, rL, rD, rS, rO]) if (r) r.dispose(); tri.dispose(); },
  };
  return A;
}

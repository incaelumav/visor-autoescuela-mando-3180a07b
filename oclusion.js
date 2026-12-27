// oclusion.js — oclusión ambiental: la sombra suave de los rincones y de los contactos (bajo los coches, ruedas, bordillos, balcones, esquinas).
//   const oc = creaOclusion(renderer, scene, cam);   oc.pon(si)   oc.calidad(2 | 1)   oc.tamano(ancho, alto) en píxeles de verdad   oc.libera()
// Se calcula con la profundidad de lo ya dibujado y las normales que salen de ella, a media resolución, en mitad del dibujo de la escena: cuando están
// puestas las cosas macizas y antes de las transparentes. Por eso no ensucia cristales, zonas de visión, halos, haces de luz, lluvia ni rótulos:
// todos ellos se pintan después, encima. En el cielo no hay nada; con la niebla y a lo lejos se va apagando.
// Solo va en la vista principal: los espejos y las vistas pequeñas miran con otra cámara y no la llevan.
import * as THREE from 'three';

const CAPA = 5;      // la hoja que la pinta está en esta capa, que solo ve la cámara principal
const VS = 'void main() { gl_Position = vec4( position.xy, 0.0, 1.0 ); }';
const LEE = `
	uniform highp sampler2D tProf; uniform vec4 uP; uniform vec2 uP2; uniform vec2 uTam;      // uP: P00, P11, P02, P12 · uP2: P22, P32 · uTam: tamaño de la imagen entera
	float zDe( float d ) { return - uP2.y / ( d * 2.0 - 1.0 + uP2.x ); }      // negativa, como en la vista
	vec3 sitio( vec2 px, float z ) { return vec3( - z * ( px / uTam * 2.0 - 1.0 + uP.zw ) / uP.xy, z ); }
	vec3 lee( vec2 px ) { ivec2 q = ivec2( clamp( px, vec2( 0.0 ), uTam - 1.0 ) ); return sitio( vec2( q ) + 0.5, zDe( texelFetch( tProf, q, 0 ).x ) ); }
`;

export function creaOclusion(renderer, scene, cam) {
  const gl = renderer.getContext(), op = { depthBuffer: false, type: THREE.HalfFloatType, format: THREE.RGFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter };
  const rA = new THREE.WebGLRenderTarget(4, 4, op), rB = new THREE.WebGLRenderTarget(4, 4, op);
  const U = { tProf: { value: null }, uP: { value: new THREE.Vector4() }, uP2: { value: new THREE.Vector2() }, uTam: { value: new THREE.Vector2(8, 8) }, uNiebla: { value: 0 }, uFuerza: { value: 1 }, uRadio: { value: 1.7 } };
  const mat = (extra, fragmentShader, mas) => new THREE.ShaderMaterial({ uniforms: { ...U, ...extra }, vertexShader: VS, fragmentShader, depthTest: false, depthWrite: false, fog: false, toneMapped: false, ...mas });
  // 1. Cuánto cielo ve cada punto: en varias rebanadas se busca el horizonte a los dos lados y se mide el hueco que queda (GTAO)
  const mAO = mat({}, `${LEE}
    #define PI 3.14159265
    uniform float uRadio;
    void main() {
      vec2 px = floor( gl_FragCoord.xy ) * 2.0 + 1.0; float d0 = texelFetch( tProf, ivec2( px ), 0 ).x; if ( d0 >= 0.9999999 ) { gl_FragColor = vec4( 1.0, 6e4, 0.0, 1.0 ); return; }
      vec3 P = sitio( floor( px ) + 0.5, zDe( d0 ) ); float z = - P.z; gl_FragColor = vec4( 1.0, z, 0.0, 1.0 ); if ( z > 170.0 ) return;
      vec3 a = lee( px + vec2( 1.0, 0.0 ) ) - P, b = P - lee( px - vec2( 1.0, 0.0 ) ), c = lee( px + vec2( 0.0, 1.0 ) ) - P, e = P - lee( px - vec2( 0.0, 1.0 ) );      // de los dos vecinos, el que está en la misma cara
      vec3 N = normalize( cross( abs( a.z ) < abs( b.z ) ? a : b, abs( c.z ) < abs( e.z ) ? c : e ) ), V = normalize( - P );
      float R = uRadio * uP.y * 0.5 * uTam.y / z, tope = uTam.y * 0.13, Rm = uRadio * min( 1.0, tope / R ); R = min( R, tope ); if ( R < 2.5 ) return;
      ivec2 g = ivec2( gl_FragCoord.xy ) & 3; float n1 = ( float( ( ( g.x + g.y ) & 3 ) << 2 ) + float( g.x ) ) / 16.0, n2 = float( ( g.y - g.x ) & 3 ) * 0.25 + 0.125, vis = 0.0;
      for ( int s = 0; s < REB; s ++ ) {
        float fi = ( float( s ) + n1 ) * PI / float( REB ); vec2 om = vec2( cos( fi ), sin( fi ) );
        vec3 D = vec3( om, 0.0 ), oD = D - dot( D, V ) * V, ax = normalize( cross( D, V ) ), pn = N - ax * dot( N, ax ); float ln = max( length( pn ), 1e-4 ), cn = clamp( dot( pn, V ) / ln, 0.0, 1.0 ), n = sign( dot( oD, pn ) ) * acos( cn ), sn = sin( n );
        float l0 = cos( n + PI * 0.5 ), l1 = cos( n - PI * 0.5 ), h0 = l0, h1 = l1;
        for ( int j = 0; j < PASOS; j ++ ) {
          float t = ( float( j ) + n2 ) / float( PASOS ); vec2 o = om * ( 1.5 + ( R - 1.5 ) * t * t );
          vec3 q = lee( px + o ) - P; float l = length( q ); h0 = max( h0, mix( l0, dot( q / l, V ), clamp( 1.6 - 1.6 * l / Rm, 0.0, 1.0 ) ) );
          q = lee( px - o ) - P; l = length( q ); h1 = max( h1, mix( l1, dot( q / l, V ), clamp( 1.6 - 1.6 * l / Rm, 0.0, 1.0 ) ) );
        }
        float A = - acos( clamp( h1, -1.0, 1.0 ) ), B = acos( clamp( h0, -1.0, 1.0 ) );
        vis += ln * ( 2.0 * cn + 2.0 * ( A + B ) * sn - cos( 2.0 * A - n ) - cos( 2.0 * B - n ) ) * 0.25;
      }
      gl_FragColor.r = clamp( vis / float( REB ), 0.0, 1.0 );
    }`, { defines: { REB: 3, PASOS: 5 } });
  // 2. Filtro de 4 × 4, el tamaño del dibujo del sorteo de arriba: quita el grano entero, sin mezclar lo que está a distinta profundidad
  const mFiltro = mat({ tAO: { value: rA.texture } }, `
    uniform highp sampler2D tAO;
    void main() {
      ivec2 p = ivec2( gl_FragCoord.xy ), M = textureSize( tAO, 0 ) - 1; vec2 c = texelFetch( tAO, p, 0 ).rg; float s = 0.0, w = 0.0;
      float px = abs( dFdx( c.g ) ), py = abs( dFdy( c.g ) ), k = 1.0 / ( 0.02 * c.g + 0.02 + 2.5 * min( max( px, py ), 0.08 * c.g ) );
      for ( int j = -2; j < 2; j ++ ) for ( int i = -2; i < 2; i ++ ) { vec2 q = texelFetch( tAO, clamp( p + ivec2( i, j ), ivec2( 0 ), M ), 0 ).rg; float e = max( 0.0, 1.0 - abs( q.g - c.g ) * k ) + 1e-4; s += q.r * e; w += e; }
      float maciza = smoothstep( 4.5, 10.0, w );      // en las hojas y la hierba casi ningún vecino está a la misma profundidad: ahí la oclusión solo se insinúa, o cada mata sería una mancha
      gl_FragColor = vec4( mix( mix( 1.0, s / w, 0.22 ), s / w, maciza ), c.g, 0.0, 1.0 );
    }`);
  // 3. La hoja: se multiplica por lo ya dibujado. De los cuatro puntos de media resolución que rodean a cada píxel, pesan los de su misma profundidad
  const mHoja = mat({ tAO: { value: rB.texture } }, `${LEE}
    uniform highp sampler2D tAO; uniform float uNiebla; uniform float uFuerza;
    void main() {
      float d = texelFetch( tProf, ivec2( gl_FragCoord.xy ), 0 ).x; if ( d >= 0.9999999 ) discard; float z = - zDe( d ); if ( z > 170.0 ) discard;
      vec2 q = gl_FragCoord.xy * 0.5 - 0.5; ivec2 b = ivec2( floor( q ) ), M = textureSize( tAO, 0 ) - 1; vec2 f = q - vec2( b ); float s = 0.0, w = 0.0;
      for ( int i = 0; i < 4; i ++ ) { ivec2 o = ivec2( i & 1, i >> 1 ); vec2 t = texelFetch( tAO, clamp( b + o, ivec2( 0 ), M ), 0 ).rg; float e = ( o.x == 1 ? f.x : 1.0 - f.x ) * ( o.y == 1 ? f.y : 1.0 - f.y ) + 0.02; e *= 1.0 / ( 1e-3 + abs( t.g - z ) / z ); s += t.r * e; w += e; }
      float ao = s / w, n = uNiebla * z, ve = exp( - n * n ) * ( 1.0 - smoothstep( 90.0, 165.0, z ) );
      ao = mix( 1.0, pow( clamp( ao * 1.04, 0.0, 1.0 ), 1.35 ), uFuerza * ve ); if ( ao > 0.995 ) discard; gl_FragColor = vec4( vec3( ao ), 1.0 );
    }`, { transparent: true, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor });
  const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const camQ = new THREE.Camera(), pone = m => { const s = new THREE.Scene(), o = new THREE.Mesh(tri, m); o.frustumCulled = false; s.add(o); return s; }, e1 = pone(mAO), e2 = pone(mFiltro);
  const hoja = new THREE.Mesh(tri, mHoja); hoja.name = 'oclusión'; hoja.frustumCulled = false; hoja.renderOrder = -0.5; hoja.raycast = () => {}; hoja.visible = false; hoja.layers.set(CAPA); cam.layers.enable(CAPA); scene.add(hoja);      // -0,5: detrás de las marcas viales (-1) y antes de todo lo demás transparente

  // Lleva la profundidad de lo dibujado hasta ahora (con suavizado de bordes) a su textura, igual que hace three al acabar la imagen
  function bajaProfundidad(rt) {
    const p = renderer.properties.get(rt), a = p.__webglMultisampledFramebuffer; if (!a || !rt.depthTexture) return false;
    renderer.state.bindFramebuffer(gl.READ_FRAMEBUFFER, a); renderer.state.bindFramebuffer(gl.DRAW_FRAMEBUFFER, p.__webglFramebuffer);
    gl.blitFramebuffer(0, 0, rt.width, rt.height, 0, 0, rt.width, rt.height, gl.DEPTH_BUFFER_BIT, gl.NEAREST); renderer.state.bindFramebuffer(gl.DRAW_FRAMEBUFFER, a); return true;
  }
  hoja.onBeforeRender = (r, s, c) => {
    U.uFuerza.value = 0; const rt = r.getRenderTarget(); if (c !== cam || !rt || !bajaProfundidad(rt)) return;
    const P = cam.projectionMatrix.elements; U.uP.value.set(P[0], P[5], P[8], P[9]); U.uP2.value.set(P[10], P[14]); U.uTam.value.set(rt.width, rt.height); U.tProf.value = rt.depthTexture; U.uNiebla.value = scene.fog ? scene.fog.density : 0;
    r.setRenderTarget(rA); r.render(e1, camQ); r.setRenderTarget(rB); r.render(e2, camQ); r.setRenderTarget(rt); U.uFuerza.value = O.fuerza;
  };
  // Los tres sombreadores se preparan aparte, sin parar la página: hasta que están no se usa
  let lista = false, quiere = true, puede = true, W = 8, H = 8; const ve = () => { hoja.visible = lista && quiere && puede; };
  function prepara() { lista = false; ve(); const p = [e1, e2].map(s => renderer.compileAsync(s, camQ)); Promise.all(p).then(() => { lista = true; mHoja.needsUpdate = true; ve(); }, () => {}); }
  prepara();
  const O = {
    fuerza: 1, hoja, get activa() { return hoja.visible; }, get puesta() { return quiere; },
    pon(si) { quiere = !!si; ve(); },
    calidad(n) { puede = n > 0; const q = n >= 2 ? 3 : 2; if (puede && mAO.defines.REB !== q) { mAO.defines.REB = q; mAO.defines.PASOS = n >= 2 ? 5 : 4; mAO.needsUpdate = true; prepara(); } ve(); },
    tamano(w, h) { W = Math.max(2, Math.ceil(w / 2)); H = Math.max(2, Math.ceil(h / 2)); rA.setSize(W, H); rB.setSize(W, H); },
    libera() { scene.remove(hoja); rA.dispose(); rB.dispose(); tri.dispose(); for (const m of [mAO, mFiltro, mHoja]) m.dispose(); },
  };
  return O;
}

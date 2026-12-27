// cielo_tiempo.js — el mal tiempo en el cielo, encima del de la hora: nubes que lo van tapando y niebla que sube del horizonte.
//   const ct = creaCieloTiempo(renderer, scene);
//   ct.nubes(textura, env)                 el cielo cubierto (foto) y su luz, cuando han llegado
//   ct.pon({ cubre, tinte, niebla, color })   cubre: 0 despejado … 1 cubierto · tinte: color y brillo de las nubes · niebla: densidad · color: el de la niebla
//   ct.mezcla(envA, fA, k, tinteB)         luz del entorno: la de la hora (por fA) y la del cielo cubierto (por tinteB), mezcladas. Devuelve la textura
//   ct.gira(rad)   ct.libera()
// Todo son números de un mismo sombreador: se puede cambiar en cada imagen sin preparar nada.
import * as THREE from 'three';

export function creaCieloTiempo(renderer, scene) {
  const blanco = new THREE.DataTexture(new Uint8Array([128, 128, 128, 255]), 1, 1); blanco.needsUpdate = true;
  const u = { tNubes: { value: blanco }, uListo: { value: 0 }, uCubre: { value: 0 }, uTinte: { value: new THREE.Color(1, 1, 1) }, uMedia: { value: new THREE.Color(0.3, 0.3, 0.3) }, uNie: { value: 0 }, uColN: { value: new THREE.Color() }, uGiro: { value: 0 } };
  const m = new THREE.ShaderMaterial({ uniforms: u, side: THREE.BackSide, transparent: true, depthWrite: false, fog: false, premultipliedAlpha: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: 'varying vec3 vD; void main() { vD = position; vec4 p = projectionMatrix * vec4( mat3( viewMatrix ) * position, 1.0 ); gl_Position = p.xyww; }',
    fragmentShader: `uniform sampler2D tNubes; uniform float uListo; uniform float uCubre; uniform vec3 uTinte; uniform vec3 uMedia; uniform float uNie; uniform vec3 uColN; uniform float uGiro; varying vec3 vD;
    void main() {
      vec3 d = normalize( vD ), q = vec3( cos( uGiro ) * d.x - sin( uGiro ) * d.z, d.y, sin( uGiro ) * d.x + cos( uGiro ) * d.z );
      vec3 nube = mix( uMedia, texture2D( tNubes, vec2( atan( q.z, q.x ) * 0.15915494 + 0.5, asin( clamp( q.y, -1.0, 1.0 ) ) * 0.31830989 + 0.5 ) ).rgb, uListo ) * uTinte;
      float largo = uNie * 120.0 / max( d.y, 0.002 ), n = 1.0 - exp( - largo * largo );      // la niebla, como una capa de 120 m: mirando arriba se atraviesa menos
      float a = n + uCubre * ( 1.0 - n ); if ( a < 0.002 ) discard;
      gl_FragColor = vec4( uColN * n + nube * uCubre * ( 1.0 - n ), a );
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` });
  const o = new THREE.Mesh(new THREE.SphereGeometry(10, 48, 24), m); o.name = 'cielo del tiempo'; o.frustumCulled = false; o.renderOrder = -2; o.raycast = () => {}; o.matrixAutoUpdate = false; o.visible = false; scene.add(o);

  // mezcla de las dos luces del entorno: ya vienen las dos con el mismo reparto (PMREM), así que basta un cuadro del mismo tamaño
  const uM = { a: { value: null }, b: { value: null }, fA: { value: 1 }, fB: { value: new THREE.Color() } }; let rt = null, envB = null;
  const mM = new THREE.ShaderMaterial({ uniforms: uM, depthTest: false, depthWrite: false, fog: false, toneMapped: false, vertexShader: 'varying vec2 v; void main() { v = position.xy * 0.5 + 0.5; gl_Position = vec4( position.xy, 0.0, 1.0 ); }',
    fragmentShader: 'uniform sampler2D a; uniform sampler2D b; uniform float fA; uniform vec3 fB; varying vec2 v; void main() { gl_FragColor = vec4( texture2D( a, v ).rgb * fA + texture2D( b, v ).rgb * fB, 1.0 ); }' });
  const eM = new THREE.Scene(), tri = new THREE.BufferGeometry(), camQ = new THREE.Camera(); tri.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); { const q = new THREE.Mesh(tri, mM); q.frustumCulled = false; eM.add(q); }
  return {
    get listo() { return !!envB; }, prepara() { return renderer.compileAsync(eM, camQ).catch(() => {}); },
    nubes(t, env, media) { envB = env; if (media) u.uMedia.value.copy(media); u.tNubes.value = t; u.uListo.value = 0.001; },
    pinta(dt) { if (u.uListo.value > 0 && u.uListo.value < 1) u.uListo.value = Math.min(1, u.uListo.value + dt * 2.5); },      // la foto entra poco a poco
    pon(p) { u.uCubre.value = p.cubre; u.uTinte.value.copy(p.tinte); u.uNie.value = p.niebla; u.uColN.value.copy(p.color); o.visible = p.cubre > 0.002 || p.niebla > 1e-5; },
    gira(r) { u.uGiro.value = r; },
    mezcla(envA, fA, tinteB) {
      const W = envA.image.width, H = envA.image.height;
      if (!rt || rt.width !== W || rt.height !== H) { if (rt) rt.dispose(); rt = new THREE.WebGLRenderTarget(W, H, { magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter, generateMipmaps: false, type: THREE.HalfFloatType, format: THREE.RGBAFormat, colorSpace: THREE.LinearSRGBColorSpace, depthBuffer: false }); rt.texture.mapping = THREE.CubeUVReflectionMapping; rt.texture.name = 'PMREM.tiempo'; }
      uM.a.value = envA; uM.b.value = envB; uM.fA.value = fA; uM.fB.value.copy(tinteB); const de = renderer.getRenderTarget(), x = renderer.xr.enabled; renderer.xr.enabled = false; renderer.setRenderTarget(rt); renderer.render(eM, camQ); renderer.setRenderTarget(de); renderer.xr.enabled = x; return rt.texture;
    },
    libera() { scene.remove(o); o.geometry.dispose(); m.dispose(); mM.dispose(); tri.dispose(); if (rt) rt.dispose(); },
  };
}

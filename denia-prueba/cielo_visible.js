// cielo_visible.js — la luz del cielo que de verdad llega a cada punto: una calle estrecha recibe menos que una plaza, y un bajo menos que un ático.
// d/cielo.png (lugares/herramientas/lz_cielo.mjs): R parte del cielo que se ve a ras de calle · G a qué altura se abre (medio metro) · B cota del suelo (medio metro). Rejilla de 3 m.
// Se mete en los trozos comunes de three antes de que se compile ningún material: vale para edificios, suelo, árboles, coches y gente a la vez, sin tocar sus módulos. ?cielo=0 lo quita.
import * as THREE from 'three';
// d/farolas.png (lz_farolas.mjs): la luz de TODAS las farolas del pueblo a ras de calle. Las de verdad de la escena son las 7 más cercanas; el resto de la ciudad se alumbra con este mapa. cielo.farolas(0..1): cuánta noche hay.
const FARO = new Float32Array(1); export const cielo = { fuerza: 1, farolas(n) { FARO[0] = Math.max(0, (n - 0.35) / 0.65) * cielo.fuerzaFarolas; }, fuerzaFarolas: 2.1 };
if (new URLSearchParams(location.search).get('cielo') !== '0') try {
  const lee = async f => { const img = await fetch(new URL('../denia/d/' + f, import.meta.url)).then(q => { if (!q.ok) throw new Error(f); return q.blob(); }).then(b => createImageBitmap(b, { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' })), t = new THREE.Texture(img); t.flipY = false; t.generateMipmaps = false; t.minFilter = t.magFilter = THREE.LinearFilter; t.colorSpace = THREE.NoColorSpace; t.needsUpdate = true; return t; };
  const [t, tF] = await Promise.all([lee('cielo.png'), lee('farolas.png')]);
  // three hace una copia de los uniformes para cada material nuevo, y copiar una textura la da por cambiada: estas dos (7 MB cada una) volvían a subirse enteras con cada trozo de ciudad (tirón de 30-40 ms). Son siempre las mismas: que la copia sea ella misma
  if (!/(^|,)cielo(,|$)/.test(new URLSearchParams(location.search).get('sin') || '')) t.clone = () => t, tF.clone = () => tF;
  const C = THREE.ShaderChunk, dentro = `
  { // cielo visible
    mat3 cvR = transpose( mat3( viewMatrix ) ); vec3 cvN = cvR * geometryNormal, cvP = cameraPosition - cvR * vViewPosition;
    vec2 cvU = ( vec2( cvP.x, - cvP.z ) + vec2( cvN.x, - cvN.z ) * 2.4 + vec2( 2100.0, 1900.0 ) ) / vec2( 4200.0, 3804.0 );
    if ( cvU.x > 0.0 && cvU.y > 0.0 && cvU.x < 1.0 && cvU.y < 1.0 ) {
      vec3 cvT = texture2D( mCielo, cvU ).rgb; float cvZ = max( 0.0, cvP.y - cvT.b * 127.5 ), cvS = mix( cvT.r, 1.0, smoothstep( 0.0, cvT.g * 140.0 + 2.0, cvZ ) );
      vec3 cvL = vec3( cvS ) + ( 1.0 - cvS ) * vec3( 0.26, 0.23, 0.20 );
      #if defined( RE_IndirectDiffuse )
        irradiance *= cvL;
        if ( uFaro[ 0 ] > 0.0 ) { float fE = texture2D( mFaro, cvU ).r; fE *= fE; irradiance += vec3( 0.105, 0.088, 0.078 ) * uFaro[ 0 ] * ( 0.35 + 0.65 * cvS ); irradiance += vec3( 1.0, 0.68, 0.36 ) * uFaro[ 0 ] * fE * mix( 0.45, 1.0, max( 0.0, cvN.y ) ) * exp( - max( 0.0, cvZ - 4.5 ) * 0.32 ) * mix( 0.22, 1.0, smoothstep( 12.0, 42.0, length( vViewPosition ) ) ); }
      #endif
      #if defined( RE_IndirectSpecular )
        iblIrradiance *= cvL; radiance *= mix( 0.36, 1.0, cvS );
      #endif
    }
  }
`;
  C.lights_pars_begin = 'uniform sampler2D mCielo, mFaro;\nuniform float uFaro[ 1 ];\n' + C.lights_pars_begin; C.lights_fragment_end = dentro + C.lights_fragment_end;
  for (const k of ['standard', 'physical', 'lambert', 'phong', 'toon']) Object.assign(THREE.ShaderLib[k].uniforms, { mCielo: { value: t }, mFaro: { value: tF }, uFaro: { value: FARO } });
} catch (e) { console.warn('cielo visible', e); }

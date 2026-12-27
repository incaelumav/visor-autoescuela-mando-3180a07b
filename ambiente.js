// ambiente.js — la luz del visor de autoescuela: cielo real (fotos HDR de Poly Haven, CC0), sol con sombras,
// reflejos del entorno, bruma, farolas con cono de luz y postproceso (rayos de sol, resplandor y revelado).
//
//   const amb = creaAmbiente(renderer, scene, cam);
//   amb.pon('dia' | 'atardecer' | 'noche' | 'niebla' | 'lluvia' | 'nieve')   → Promise (el cielo se baja la primera vez)
//   amb.ponFarolas([{x, y, z}])     luminarias: una luz y un cono volumétrico por cada una
//   amb.tamano(ancho, alto, pr)     al cambiar el tamaño de la ventana o la nitidez
//   amb.calidad(n)                  2 alta · 1 media (sin rayos de sol, sombras de 2048) · 0 baja (sin postproceso ni sombras)
//   amb.sombras(n)                  pide rehacer las sombras durante n fotogramas (se rehacen solo cuando algo se mueve)
//   amb.pinta()                     dibuja la vista principal en pantalla
//   amb.datos                       { noche, bruma, nombre } del ambiente puesto (para las luces de los vehículos)
//   amb.sol                         la luz direccional (sol o luna)
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { creaLluvia } from './lluvia.js?v=85cd2dcccf';
import { ponTecho } from './techo.js?v=85cd2dcccf';
import { visteNieve, ponNieve, creaNevada } from './nieve.js?v=85cd2dcccf';

const RAD = Math.PI / 180;
// az: de dónde viene el sol en el plano de three (grados; 0 = +X, 90 = +Z). El cielo se gira para que su sol caiga ahí.
// sol/env/fondo: fuerza de la luz directa, de la luz del cielo y brillo del fondo. niebla: densidad. expo: exposición.
// hemi/colCielo/colSuelo: relleno del cielo en las sombras. horizonte: cuánto toma la bruma el color real del horizonte de la foto (0-1).
// bloom: [fuerza, radio, umbral]. rayos: fuerza de los rayos de sol. farola: luz de cada luminaria. cono: su cono volumétrico.
export const AMBIENTES = {
  dia: { nombre: 'Día', cielo: 'kloofendal_48d_partly_cloudy_puresky', az: 55, sol: 4.1, colSol: 0xffe8c8, env: 0.6, fondo: 1.0, niebla: 0.0006, colNiebla: 0xb0c6de, horizonte: 0.6,
    expo: 0.95, bloom: [0.14, 0.5, 1.1], rayos: 0.2, farola: 0, cono: 0, noche: 0, bruma: 0.04, hemi: 0.95, colCielo: 0xfff0dc, colSuelo: 0x94867a },
  atardecer: { nombre: 'Atardecer', cielo: 'qwantani_sunset_puresky', az: 205, sol: 3.6, colSol: 0xffa868, env: 1.0, fondo: 0.95, niebla: 0.001, colNiebla: 0xc9ab94, horizonte: 0.4,
    expo: 1.0, bloom: [0.22, 0.7, 1.05], rayos: 0.3, farola: 14, cono: 0.25, noche: 0.5, bruma: 0.3, hemi: 0.2, colCielo: 0x9fb0e0, colSuelo: 0x5a4a3c },
  noche: { nombre: 'Noche', cielo: 'qwantani_night_puresky', az: 120, sol: 0.9, colSol: 0xb4c6ff, env: 0.35, fondo: 0.18, niebla: 0.0024, colNiebla: 0x0a101b,
    expo: 0.9, bloom: [0.55, 0.75, 0.95], rayos: 0, farola: 33, cono: 0.55, noche: 1, bruma: 0.4, hemi: 0.5, colCielo: 0x8fa8e8, colSuelo: 0x1e2430 },
  // con niebla no se ven las nubes: el fondo es liso, del color de la niebla
  niebla: { nombre: 'Niebla', cielo: 'kloofendal_overcast_puresky', az: 55, sol: 0.35, colSol: 0xe9eef5, env: 0.85, fondo: 0.9, liso: true, niebla: 0.014, colNiebla: 0xb4b9bf,
    expo: 0.95, bloom: [0.55, 0.9, 0.75], rayos: 0, farola: 16, cono: 1, noche: 0.45, bruma: 1, hemi: 0 },
  // lluvia: 1 = caen gotas (no en calidad baja). mojado: brillo del asfalto; el suelo lo lee en scene.userData.mojado o en amb.datos.mojado
  lluvia: { nombre: 'Lluvia', cielo: 'kloofendal_overcast_puresky', az: 55, sol: 0.45, colSol: 0xdfe7f0, env: 0.75, fondo: 0.65, niebla: 0.006, colNiebla: 0x8f989f, horizonte: 0.6,
    expo: 0.92, bloom: [0.4, 0.8, 0.85], rayos: 0, farola: 0, cono: 0, noche: 0.3, bruma: 0.5, hemi: 0, lluvia: 1, mojado: 1 },
  // nieve: 1 = campo, arcenes y aceras blancos, calzada con nieve pisada y copos (ver nieve.js)
  nieve: { nombre: 'Nieve', cielo: 'kloofendal_overcast_puresky', az: 55, sol: 0.55, colSol: 0xe6ecf5, env: 0.6, fondo: 0.85, niebla: 0.0065, colNiebla: 0xb9c0c8, horizonte: 0.35,
    expo: 0.9, bloom: [0.2, 0.6, 1.3], rayos: 0, farola: 0, cono: 0, noche: 0.15, bruma: 0.5, hemi: 0, nieve: 1 },
};

// luz media de la mitad de arriba de cada cielo (medida sobre la foto HDR)
const LUZCIELO = { kloofendal_48d_partly_cloudy_puresky: 0.465, qwantani_sunset_puresky: 1.075, qwantani_night_puresky: 0.774, kloofendal_overcast_puresky: 1.222 };

// ---------- Rayos de sol (luz volumétrica en pantalla): se barre desde cada punto hacia el sol y se suma el cielo que se ve ----------
const RAYOS = {
  uniforms: { tDiffuse: { value: null }, tDepth: { value: null }, uSol: { value: new THREE.Vector2(0.5, 0.5) }, uFuerza: { value: 0 }, uColor: { value: new THREE.Color(1, 1, 1) }, uAspecto: { value: 1 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform sampler2D tDepth; uniform vec2 uSol; uniform float uFuerza; uniform vec3 uColor; uniform float uAspecto;
    varying vec2 vUv;
    const int N = 36;
    void main(){
      vec4 c = texture2D(tDiffuse, vUv);
      if (uFuerza > 0.001) {
        vec2 d = uSol - vUv; vec2 da = d * vec2(uAspecto, 1.0);
        vec2 paso = d / float(N) * 0.92;
        float tiembla = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
        vec2 p = vUv + paso * tiembla; float luz = 0.0, peso = 1.0, suma = 0.0;
        for (int i = 0; i < N; i++) {
          vec2 q = clamp(p, vec2(0.001), vec2(0.999));
          float cielo = step(0.999995, texture2D(tDepth, q).x);
          vec2 ds = (uSol - p) * vec2(uAspecto, 1.0);
          luz += cielo * exp(-dot(ds, ds) * 7.0) * peso; suma += peso; peso *= 0.975; p += paso;
        }
        luz /= suma;
        c.rgb += uColor * luz * uFuerza * exp(-dot(da, da) * 1.3);
      }
      gl_FragColor = c;
    }`,
};

// ---------- Cono de luz bajo cada farola (malla aditiva que se apaga hacia los bordes y hacia el suelo) ----------
function matCono() {
  return new THREE.ShaderMaterial({
    uniforms: { uFuerza: { value: 0 }, uColor: { value: new THREE.Color(0xffd39a) } },
    vertexShader: `varying vec3 vN; varying vec3 vV; varying float vH;
      void main(){ vH = uv.y; vec4 mv = modelViewMatrix * instanceMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * mat3(instanceMatrix) * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform float uFuerza; uniform vec3 uColor; varying vec3 vN; varying vec3 vV; varying float vH;
      void main(){ float h = clamp(vH, 0.0, 1.0);                          // con suavizado de bordes puede salirse un pelo de 0-1
        float borde = pow(clamp(abs(dot(normalize(vN + vec3(0.0, 0.0, 1e-5)), normalize(vV))), 0.0, 1.0), 2.2);
        float alto = pow(h, 1.6) * smoothstep(0.0, 0.14, h);              // h: 1 arriba (junto a la luminaria) → 0 en el suelo
        gl_FragColor = vec4(max(uColor * borde * alto * uFuerza, vec3(0.0)), 1.0); }`,
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false,
  });
}

// ---------- los cielos: lectura y medidas (corre en otro hilo; por eso estas funciones no usan nada de fuera) ----------
// Lee un .hdr (RGBE) y devuelve la luz en media precisión, dónde está el sol o la luna (centro de lo más brillante) y le quita fuerza a ese punto
// para que no alumbre dos veces (ya hay luz direccional).
function midecielo(buf) {
  const B = new Uint8Array(buf); let p = 0; const linea = () => { let s = ''; while (B[p] !== 10) s += String.fromCharCode(B[p++]); p++; return s; };
  let l; do l = linea(); while (!/^-Y \d+ \+X \d+/.test(l) && p < 4096); const [, H, W] = l.match(/-Y (\d+) \+X (\d+)/).map(Number), R = new Uint8Array(W * H * 4), fila = new Uint8Array(W * 4);
  for (let j = 0; j < H; j++) {
    if (B[p] !== 2 || B[p + 1] !== 2 || B[p + 2] & 128) { R.set(B.subarray(p, p + W * 4 * (H - j)), j * W * 4); break; }      // sin comprimir
    p += 4; let k = 0; while (k < W * 4) { let n = B[p++]; if (n > 128) { n -= 128; fila.fill(B[p++], k, k + n); } else { fila.set(B.subarray(p, p + n), k); p += n; } k += n; }
    for (let i = 0, o = j * W * 4; i < W; i++) { R[o++] = fila[i]; R[o++] = fila[i + W]; R[o++] = fila[i + W * 2]; R[o++] = fila[i + W * 3]; }
  }
  const E = new Float64Array(256); for (let i = 1; i < 256; i++) E[i] = 2 ** (i - 136);
  const lum = k => (0.2126 * R[k] + 0.7152 * R[k + 1] + 0.0722 * R[k + 2]) * E[R[k + 3]], F = Math.floor(H * 0.47); let max = 0, sx = 0, sy = 0, sz = 0;
  for (let k = 0; k < F * W * 4; k += 4) { const v = lum(k); if (v > max) max = v; }
  for (let j = 0; j < F; j++) for (let i = 0; i < W; i++) { const v = lum((j * W + i) * 4); if (v > max * 0.5) { const el = (0.5 - (j + 0.5) / H) * Math.PI, fi = ((i + 0.5) / W - 0.5) * 2 * Math.PI, w = v * Math.cos(el); sx += Math.cos(el) * Math.cos(fi) * w; sy += Math.sin(el) * w; sz += Math.cos(el) * Math.sin(fi) * w; } }
  const L = Math.hypot(sx, sy, sz) || 1, tope = Math.max(4, Math.min(30, max * 0.02)), luz = new Uint16Array(W * H * 4), f32 = new Float32Array(1), u32 = new Uint32Array(f32.buffer);
  const media = v => { f32[0] = v; const x = u32[0], e = (x >> 23 & 255) - 112; return e <= 0 ? (e < -10 ? 0 : (x & 0x7fffff | 0x800000) >> 14 - e) : e > 30 ? 0x7bff : e << 10 | x >> 13 & 1023; };
  for (let k = 0; k < luz.length; k += 4) { const e = E[R[k + 3]], m = Math.max(R[k], R[k + 1], R[k + 2]) * e, f = m > tope ? e * tope / m : e; luz[k] = media(R[k] * f); luz[k + 1] = media(R[k + 1] * f); luz[k + 2] = media(R[k + 2] * f); luz[k + 3] = 0x3c00; }
  return { W, H, luz, dir: [sx / L, sy / L, sz / L] };
}
// Color del horizonte de la foto del cielo (media de una franja justo encima), para que el campo lejano se funda con él. La foto llega ya del revés.
function colorHorizonte(img, lienzo) {
  const l = lienzo(); l.width = 32; l.height = 1; const x = l.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, img.height * 0.505, img.width, img.height * 0.03, 0, 0, 32, 1);
  const p = x.getImageData(0, 0, 32, 1).data, s = [0, 0, 0]; for (let i = 0; i < 32; i++) for (let c = 0; c < 3; c++) { const v = p[i * 4 + c] / 255; s[c] += (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4) / 32; } return s;
}
const OBRERO = midecielo + '\n' + colorHorizonte + `
const trae = async u => { const r = await fetch(u); if (!r.ok) throw new Error(r.status + ' ' + u); return r; };
onmessage = async e => { const { id, jpg, hdr } = e.data; try {
  const [img, buf] = await Promise.all([trae(jpg).then(r => r.blob()).then(b => createImageBitmap(b, { imageOrientation: 'flipY' })), trae(hdr).then(r => r.arrayBuffer())]);
  const m = midecielo(buf), hor = colorHorizonte(img, () => new OffscreenCanvas(32, 1)); postMessage({ id, img, hor, ...m }, [img, m.luz.buffer]);
} catch (x) { postMessage({ id, error: String(x && x.message || x) }); } };`;

export function creaAmbiente(renderer, scene, cam) {
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false;

  const sol = new THREE.DirectionalLight(0xffffff, 0); sol.name = 'sol';
  sol.castShadow = true; sol.shadow.mapSize.set(4096, 4096);
  const sc = sol.shadow.camera; sc.left = -105; sc.right = 105; sc.top = 105; sc.bottom = -105; sc.near = 20; sc.far = 520;
  scene.add(sol, sol.target); scene.userData.sol = sol; scene.userData.nivel = 2;      // plantas.js elige la versión de cada árbol según la calidad y según dónde caen las sombras
  const centro = new THREE.Vector3();                       // dónde caen las sombras (ver centra)
  // Sombras a la medida de la vista: el mapa cubre menos terreno cuando se mira de cerca, y así cada punto es más fino.
  const foco = new THREE.Vector3(), mira = new THREE.Vector3(); let medio = 105;
  function ponSombra(x, z, m) {
    foco.set(x, 0, z); medio = m; sc.left = sc.bottom = -m; sc.right = sc.top = m; sc.updateProjectionMatrix();
    const dS = A.dS, punto = 2 * m / sol.shadow.mapSize.x, cot = dS ? Math.hypot(dS.x, dS.z) / dS.y : 1;
    sol.shadow.normalBias = punto; sol.shadow.bias = -(0.02 + punto * cot) / (sc.far - sc.near);   // margen justo: que no salgan rayas ni se despegue la sombra del coche
    if (dS) { sol.position.copy(dS).multiplyScalar(260).add(foco); sol.target.position.copy(foco); sol.target.updateMatrixWorld(); }
  }
  function sigueVista() {
    cam.getWorldDirection(mira); const y = Math.max(cam.position.y, 0), d = mira.y < -0.02 ? y / -mira.y : 1e4, k = medio < 105 ? 1.15 : 1;   // d: a qué distancia toca el suelo la mirada
    const alto = mira.y < -0.75; let m = 105;
    if (alto && d < 32 * (medio === 38 ? 1.15 : 1)) m = 38; else if (y < 16 * k || (alto && d < 58 * k)) m = 65;
    let x = centro.x, z = centro.z;
    if (m < 105) { const h = Math.hypot(mira.x, mira.z) || 1, a = Math.min(d * h, m === 38 ? 30 : 28) / h; x = Math.round((cam.position.x + mira.x * a) / 4) * 4; z = Math.round((cam.position.z + mira.z * a) / 4) * 4; }
    if (m === medio && Math.hypot(x - foco.x, z - foco.z) < (m < 105 ? 8 : 0.5)) return;
    ponSombra(x, z, m); sucias = Math.max(sucias, 2);
  }
  const hemi = new THREE.HemisphereLight(0x9fb4ff, 0x20242c, 0); scene.add(hemi);
  scene.fog = new THREE.FogExp2(0xb7c9dc, 0.001);
  // campo lejano: un disco enorme bajo el terreno, para que nunca se vea el borde del mundo ni la mitad de abajo del cielo
  const lejos = new THREE.Mesh(new THREE.CircleGeometry(9000, 48).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x56663a, roughness: 1, metalness: 0 }));
  lejos.position.y = -0.4; lejos.name = 'campo lejano'; lejos.matrixAutoUpdate = false; lejos.updateMatrix(); scene.add(lejos); visteNieve(lejos);

  // postproceso
  const pmrem = new THREE.PMREMGenerator(renderer);
  const base = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4, depthTexture: new THREE.DepthTexture(4, 4) });
  const comp = new EffectComposer(renderer, base);
  const pEscena = new RenderPass(scene, cam);
  const pRayos = new ShaderPass(RAYOS); pRayos.render = function (r, escribe, lee, dt, mascara) { this.uniforms.tDepth.value = lee.depthTexture; ShaderPass.prototype.render.call(this, r, escribe, lee, dt, mascara); };
  const pBloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.2, 0.6, 1.2);
  // los brillos de un solo punto (la luna o una farola en una luna del coche) se topan: si no, el resplandor los convertía en un cuadrado blanco
  pBloom.materialHighPassFilter.fragmentShader = pBloom.materialHighPassFilter.fragmentShader.replace(/(vec4 texel = [^;]+;)/, '$1\n\t\t\ttexel.rgb = min( texel.rgb, vec3( 3.0 ) );');
  const pSalida = new OutputPass();
  comp.addPass(pEscena); comp.addPass(pRayos); comp.addPass(pBloom); comp.addPass(pSalida);

  let cieloPuesto = null;      // de qué cielo sale ahora la luz del entorno
  const cielos = {};      // nombre → Promise { fondo, env, dir }
  // La foto del cielo y la de su luz se bajan, se descodifican y se miden en otro hilo: hacerlo aquí paraba la página medio segundo la primera vez
  // que se elegía cada ambiente. A la tarjeta se le mandan en fotogramas distintos.
  const espera = () => !cieloPuesto ? null : new Promise(r => {      // el primero, sin esperas: que llegue antes de que se preparen los sombreadores
    let ya = false; const f = () => { if (!ya) { ya = true; r(); } }; requestAnimationFrame(() => setTimeout(f, 0)); setTimeout(f, 120); });      // con la pestaña tapada no hay fotogramas
  let obrero = null, pedidos = {}, nPedido = 0;
  function enOtroHilo(jpg, hdr) {
    if (!obrero) {
      const u = URL.createObjectURL(new Blob([OBRERO], { type: 'text/javascript' })); obrero = new Worker(u); URL.revokeObjectURL(u);
      obrero.onmessage = e => { const p = pedidos[e.data.id]; delete pedidos[e.data.id]; if (p) e.data.error ? p[1](new Error(e.data.error)) : p[0](e.data); };
      obrero.onerror = e => { for (const k in pedidos) pedidos[k][1](new Error(e.message || 'obrero')); pedidos = {}; obrero = null; };
    }
    return new Promise((si, no) => { pedidos[++nPedido] = [si, no]; obrero.postMessage({ id: nPedido, jpg, hdr }); });
  }
  let pmListo = false; const bajados = {}, rutas = n => ['_4k.jpg', '_1k.hdr'].map(f => new URL('./cielos/' + n + f, import.meta.url).href), baja = n => bajados[n] || (bajados[n] = enOtroHilo(...rutas(n)));
  function cielo(nombre) {
    if (cielos[nombre]) return cielos[nombre];
    const [jpg, hd] = rutas(nombre), k = baja(nombre); delete bajados[nombre];
    return cielos[nombre] = k.catch(async e => {      // navegador sin lo necesario: aquí mismo, como antes
      console.info('ambiente: el cielo se prepara en el hilo de la página (' + e.message + ')'); const [img, buf] = await Promise.all([fetch(jpg).then(r => { if (!r.ok) throw new Error(jpg); return r.blob(); }).then(b => createImageBitmap(b, { imageOrientation: 'flipY' })), fetch(hd).then(r => { if (!r.ok) throw new Error(hd); return r.arrayBuffer(); })]);
      return { img, ...midecielo(buf), hor: colorHorizonte(img, () => document.createElement('canvas')) };
    }).then(async k => {
      const fondo = new THREE.Texture(k.img); fondo.flipY = false; fondo.mapping = THREE.EquirectangularReflectionMapping; fondo.colorSpace = THREE.SRGBColorSpace; fondo.needsUpdate = true;
      const hdr = new THREE.DataTexture(k.luz, k.W, k.H, THREE.RGBAFormat, THREE.HalfFloatType, THREE.EquirectangularReflectionMapping, undefined, undefined, THREE.LinearFilter, THREE.LinearFilter); hdr.flipY = true; hdr.needsUpdate = true;
      if (!pmListo) { pmListo = true; pmrem.compileEquirectangularShader(); await espera(); }
      renderer.initTexture(hdr); await espera(); const env = pmrem.fromEquirectangular(hdr).texture; await espera(); hdr.dispose();
      return { fondo, env, dir: new THREE.Vector3(...k.dir), hor: k.hor && new THREE.Color(...k.hor), subido: false };
    });
  }
  // En ratos libres se van bajando y descodificando los demás cielos, sin tocar la tarjeta: prepararlos del todo daba un tirón (en un ordenador con memoria de sobra; en el móvil, solo el que se pida).
  function adelanta() {
    if (matchMedia('(pointer: coarse)').matches || (navigator.deviceMemory || 8) < 8 || navigator.connection?.saveData) return;
    const faltan = [...new Set(Object.values(AMBIENTES).map(a => a.cielo))].filter(n => !cielos[n] && !bajados[n]); if (!faltan.length) return;
    (window.requestIdleCallback || (f => setTimeout(f, 200)))(() => { const n = faltan[0]; baja(n).then(() => setTimeout(adelanta, 1500)).catch(() => { delete bajados[n]; }); }, { timeout: 8000 });
  }
  let adelantado = false;

  // farolas
  const focos = []; let conos = null; const mCono = matCono();
  function ponFarolas(lista) {
    for (const l of focos) scene.remove(l); focos.length = 0;
    if (conos) { scene.remove(conos); conos.geometry.dispose(); conos = null; }
    if (!lista || !lista.length) return;
    const geo = new THREE.CylinderGeometry(0.25, 1, 1, 40, 1, true).translate(0, -0.5, 0);   // punta arriba (en el origen), boca abajo
    conos = new THREE.InstancedMesh(geo, mCono, lista.length); conos.frustumCulled = false; conos.renderOrder = 5; conos.name = 'conos de farola';
    const m = new THREE.Matrix4();
    lista.forEach((f, i) => {
      const l = new THREE.PointLight(0xffd39a, 0, 60, 1.4);      // cae despacio con la distancia: si no, el techo blanco de una furgoneta parada debajo salía quemado
      l.position.set(f.x, f.y - 0.35, f.z); l.visible = false; scene.add(l); focos.push(l);
      const alto = f.y - 0.3; m.makeScale(alto * 0.95, alto, alto * 0.95).setPosition(f.x, f.y - 0.3, f.z); conos.setMatrixAt(i, m);
    });
    scene.add(conos); aplicaFarolas();
  }
  // Ajustes a mano (de 0 a 2; 1 = como viene el ambiente): brillo general, niebla, farolas y sol.
  const aj = { brillo: 1, niebla: 1, farolas: 1, sol: 1 };
  function aplicaFarolas() {
    const c = AMBIENTES[A.actual] || AMBIENTES.dia, mas = Math.max(0, aj.farolas - 1);
    const f = c.farola > 0 ? c.farola * aj.farolas : 24 * mas, k = c.cono > 0 ? c.cono * Math.min(1.6, aj.farolas) : 0.3 * mas;   // de día están apagadas: por encima de 1 se encienden
    for (const l of focos) { l.intensity = f; l.visible = f > 0; }
    mCono.uniforms.uFuerza.value = k * 0.16; if (conos) conos.visible = k > 0;
  }
  function aplicaAj() {
    const c = AMBIENTES[A.actual] || AMBIENTES.dia;
    scene.fog.density = c.niebla * Math.min(1, aj.niebla) + Math.max(0, aj.niebla - 1) * 0.02;   // por encima de 1 se añade niebla aunque el ambiente no la traiga
    renderer.toneMappingExposure = c.expo * (0.25 + 0.75 * aj.brillo);
    sol.intensity = (nivel === 0 ? c.sol * 1.1 : c.sol) * aj.sol;
    aplicaFarolas(); sucias = Math.max(sucias, 30);
  }

  let nivel = 2, sucias = 60, turno = 0, gotas = null;
  // Sombras de los faros (calidad alta, de noche): las dan los dos vehículos más cercanos a la vista, para que su luz no atraviese al de delante.
  const conSombra = [], pCam = new THREE.Vector3(); let vezFocos = 0;
  function sombrasFaros(ya) {
    if (vezFocos++ % 15 && !ya) return;
    const l = [], si = nivel >= 2 && A.datos.noche > 0.7;
    if (si) for (const o of scene.children) if (o.userData.actor != null && o.visible) for (const f of o.children) if (f.isSpotLight && f.name === 'foco') { f.getWorldPosition(pCam); l.push([pCam.distanceTo(cam.position) + (f.intensity > 0 ? 0 : 1e4), f]); }
    l.sort((p, q) => p[0] - q[0]); const van = l.slice(0, 2).map(x => x[1]);
    if (van.length === conSombra.length && van.every(f => conSombra.includes(f))) return;
    for (const f of conSombra) if (!van.includes(f)) { f.castShadow = false; if (f.shadow.map) { f.shadow.map.dispose(); f.shadow.map = null; } }
    for (const f of van) f.castShadow = true;
    conSombra.splice(0, 9, ...van); sucias = Math.max(sucias, 3);
  }
  // al entrar o salir un vehículo se reparten en el acto, antes de que se preparen los sombreadores de la escena (cambiar luego cuántas sombras hay los rehace todos)
  for (const s of ['childadded', 'childremoved']) scene.addEventListener(s, e => { if (e.child.userData.actor != null && nivel >= 2 && A.datos.noche > 0.7) sombrasFaros(true); });
  // La lluvia y los copos se crean una vez y luego solo se enseñan o se esconden: soltarlos y rehacerlos en cada cambio obligaba a preparar otra vez
  // sus sombreadores (y dejaba a medias la preparación de la escena, con la imagen en negro).
  let lluvia = null, nevada = null;
  function ponLluvia(f) {      // f: 0 = no llueve. En calidad baja no caen gotas
    const si = f > 0 && nivel > 0; if (si && !lluvia) lluvia = creaLluvia(scene, { gotas: 5000, salpicaduras: 900 });
    if (lluvia) { lluvia.fuerza(si ? f : 0); if (nivel >= 2) lluvia.cantidad(5000, 900); else lluvia.cantidad(2200, 350); }
    if (si) gotas = lluvia; else if (gotas === lluvia) gotas = null;
  }
  function ponCopos(f) {
    if (f > 0 && !nevada) nevada = creaNevada(scene, { copos: 5000 });
    if (nevada) { nevada.fuerza(f); nevada.cantidad([900, 2500, 5000][nivel]); }
    if (f > 0) gotas = nevada; else if (gotas === nevada) gotas = null;
  }
  // Todo suelo se viste para la nieve al entrar, aunque no nieve: hacerlo la primera vez que nevaba obligaba a preparar otra vez todos los sombreadores.
  // Como cambian de materiales cuando les llegan las texturas, se repasan de vez en cuando: los primeros segundos y mientras nieva.
  let vezNieve = 0, vigila = 0;
  function vigilaNieve() { if (!AMBIENTES[A.actual].nieve && performance.now() > vigila) return; if (vezNieve++ % 60 === 0) for (const o of scene.children) if (o.userData.actor == null && !o.isLight) visteNieve(o); }
  scene.addEventListener('childadded', e => { if (e.child.userData.actor == null && !e.child.isLight) { visteNieve(e.child); vigila = performance.now() + 12000; vezNieve = 1; } });
  const vSol = new THREE.Vector3(), eje = new THREE.Vector3(0, 1, 0);
  const A = {
    sol, actual: 'dia', datos: { noche: 0, bruma: 0, nombre: 'Día', mojado: 0 }, comp,
    libera() { for (const x of [lluvia, nevada]) if (x) x.libera(); lluvia = nevada = gotas = null; },      // quita la lluvia y la nieve y suelta su memoria
    pon(nombre, solAz) {      // solAz (opcional): rumbo del sol para esta escena, en grados, como «az»
      const c = AMBIENTES[nombre] || AMBIENTES.dia; A.actual = AMBIENTES[nombre] ? nombre : 'dia'; A.datos = { noche: c.noche, bruma: c.bruma, nombre: c.nombre, mojado: c.mojado || 0, nieve: c.nieve || 0 };
      scene.userData.mojado = c.mojado || 0; ponLluvia(c.lluvia || 0);
      ponNieve(c.nieve || 0); ponCopos(c.nieve || 0); vezNieve = 0; vigilaNieve(); sombrasFaros(true);
      const miTurno = ++turno;
      // lo que no depende del cielo se pone ya
      scene.fog.color.setHex(c.colNiebla);
      // Mientras se baja su cielo (la primera vez, varios segundos si la conexión es lenta) no se puede quedar puesto el de antes: la noche salía
      // con el cielo de día a toda luz. Va un fondo liso y la luz del entorno que haya, llevada a la fuerza del ambiente nuevo.
      if (cieloPuesto !== c.cielo || c.liso) { scene.background = new THREE.Color(c.colNiebla); scene.backgroundIntensity = 1; }
      scene.environmentIntensity = c.env * LUZCIELO[c.cielo] / (cieloPuesto ? LUZCIELO[cieloPuesto] : 0.45);      // 0,45: el cielo liso que pone app.js al arrancar
      hemi.intensity = c.hemi; hemi.color.setHex(c.colCielo || 0x9fb4ff); hemi.groundColor.setHex(c.colSuelo || 0x20242c);
      sol.color.setHex(c.colSol);
      pBloom.strength = c.bloom[0]; pBloom.radius = c.bloom[1]; pBloom.threshold = c.bloom[2];
      aplicaAj(); sucias = 90;
      return cielo(c.cielo).then(async k => {
        if (miTurno !== turno) return;
        if (!k.subido && !c.liso) { k.subido = true; renderer.initTexture(k.fondo); await espera(); if (miTurno !== turno) return; }
        if (!adelantado) { adelantado = true; setTimeout(adelanta, 6000); }
        // se gira el cielo para que su sol venga del rumbo pedido
        const azCielo = Math.atan2(k.dir.z, k.dir.x), giro = (solAz ?? c.az) * RAD - azCielo;
        vSol.copy(k.dir).applyAxisAngle(eje, -giro); A.dirSol = vSol.clone();
        scene.background = c.liso ? new THREE.Color(c.colNiebla) : k.fondo; scene.environment = k.env; cieloPuesto = c.cielo;
        scene.backgroundRotation.set(0, -giro, 0); scene.environmentRotation.set(0, -giro, 0);
        if (c.horizonte && k.hor) scene.fog.color.setHex(c.colNiebla).lerp(k.hor.clone().multiplyScalar(c.fondo), c.horizonte);
        scene.backgroundIntensity = c.fondo; scene.environmentIntensity = c.env;
        const alt = Math.max(vSol.y, 0.2), dS = new THREE.Vector3(vSol.x, alt, vSol.z).normalize();
        A.dS = dS.clone(); ponSombra(foco.x, foco.z, medio);
        pRayos.uniforms.uColor.value.setHex(c.colSol);
        sucias = 90;
      }).catch(e => { console.warn('ambiente: no ha llegado el cielo', c.cielo, e); delete cielos[c.cielo]; });      // sin cielo se queda con el fondo liso; la próxima vez se vuelve a pedir
    },
    ponFarolas, aj,
    ajusta(o) { for (const k in aj) if (typeof o[k] === 'number' && isFinite(o[k])) aj[k] = Math.max(0, Math.min(2, o[k])); aplicaAj(); },
    tamano(w, h, pr) { comp.setPixelRatio(pr); comp.setSize(w, h); pRayos.uniforms.uAspecto.value = w / h; },
    calidad(n) {
      nivel = scene.userData.nivel = n; sombrasFaros(true); const m = n >= 2 ? 4096 : 2048;
      renderer.shadowMap.enabled = n > 0; sol.castShadow = n > 0;
      if (sol.shadow.mapSize.x !== m) { sol.shadow.mapSize.set(m, m); if (sol.shadow.map) { sol.shadow.map.dispose(); sol.shadow.map = null; } }
      scene.traverse(o => { if (o.material) for (const x of [].concat(o.material)) x.needsUpdate = true; });
      sucias = 90; A.pon(A.actual);
    },
    sombras(n = 30) { sucias = Math.max(sucias, n); },
    // En una carretera larga la acción se va lejos del centro: las sombras de la vista amplia (105 m a cada lado) se llevan adonde se mira; de cerca siguen a la cámara (sigueVista).
    centra(x, z) {
      if (Math.hypot(x - centro.x, z - centro.z) < 25) return;
      centro.set(Math.round(x / 5) * 5, 0, Math.round(z / 5) * 5);
    },
    pinta() {
      if (nivel > 0) sigueVista();
      sombrasFaros();
      // versión de cada vehículo según lo lejos que está y la calidad (niveles.js)
      const pxm = renderer.domElement.height / (2 * Math.tan(cam.fov * RAD / 2));
      let techo = null;
      for (const o of scene.children) { const d = o.userData; if (d.ponDetalle && o.visible) d.ponDetalle(cam.position.distanceTo(o.position), nivel, pxm); if (d.techo) techo = d.techo; }
      ponTecho(techo);      // túnel de la escena: dentro no llueve ni nieva
      vigilaNieve();
      if (gotas) gotas.pinta(performance.now() / 1000);
      if (sucias > 0 && nivel > 0) { renderer.shadowMap.needsUpdate = true; sucias--; }
      if (nivel === 0) { renderer.setRenderTarget(null); renderer.clear(); renderer.render(scene, cam); return; }
      // rayos de sol: dónde cae el sol en pantalla
      const c = AMBIENTES[A.actual]; let f = 0;
      if (c.rayos > 0 && nivel >= 2 && A.dirSol) {
        const p = vSol.copy(A.dirSol).multiplyScalar(1000).add(cam.position).project(cam);
        if (p.z < 1) { f = c.rayos * THREE.MathUtils.smoothstep(2.0 - Math.max(Math.abs(p.x), Math.abs(p.y)), 0.2, 1.0); pRayos.uniforms.uSol.value.set(p.x * 0.5 + 0.5, p.y * 0.5 + 0.5); }
      }
      pRayos.uniforms.uFuerza.value = f; pRayos.enabled = f > 0.001;
      comp.render();
    },
  };
  return A;
}

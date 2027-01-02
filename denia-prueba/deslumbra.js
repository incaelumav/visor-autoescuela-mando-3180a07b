// deslumbra.js — el sol de cara: velo en el ojo, menos contraste, halo y la suciedad del parabrisas que se enciende. Nunca un blanco plano. Y si lo tapa una casa, un árbol o el Montgó, no ciega.
//   const de = creaDeslumbra({ THREE, scene, cam, amb, tapa });      tapa(x, y, z, az, alt) → 0 a la vista … 1 tapado (creaTapaSol hace una)
//   de.paso(dt, { modo, dentro, parasol, lluvia, sucio, h, min, dia })      en cada imagen, con la cámara ya puesta y ANTES de amb.pinta(). h: rumbo del vehículo (para el cristal, el parasol y el retrovisor)
//   de.datos() → { fuerza 0…1, porque, angulo (grados entre la mirada y el sol), alt (grados), tapado 0…1, retro 0…1 (por el retrovisor), parasol }
//   calleCegada(rumbo, min, dia, x?, y?) → 0…1: cuánto ciega el sol a quien va hacia ese rumbo a esa hora, sin contar edificios (con x, y cuenta el relieve si ya se ha leído horizonte.json)
//   creaTapaSol({ alto(x, y), techo(x, y) → cota o null }) → tapa, con edificios, terreno, relieve lejano y árboles
//   Lo que devuelva «tapa» se completa aquí con el relieve lejano y las copas de los árboles.
//   cargaHorizonte() → Promise: el relieve lejano (Montgó, Segària…), de d/horizonte.json (sol_horizonte.mjs, MDT200 del IGN)
// Es un modelo sencillo (la luz dispersa en el ojo cae con el cuadrado del ángulo: Stiles-Holladay), no una medida de lo que ve cada persona.
// Ángulos como en todo el programa: rad, antihorario desde el ESTE.
import { solEn } from './sol.js?v=d722a7b168';
const R = Math.PI / 180, lim = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), esc = (a, b, x) => { const t = lim((x - a) / (b - a)); return t * t * (3 - 2 * t); }, dif = a => Math.atan2(Math.sin(a), Math.cos(a));

let HZ = null, pide = null;
export function cargaHorizonte() { return pide ||= fetch(new URL('../denia/d/horizonte.json', import.meta.url)).then(r => r.json()).then(j => (HZ = j)).catch(() => null); }
export const ponHorizonte = j => { HZ = j; };
export function horizonteEn(x, y, az) {      // altura (rad) del relieve lejano hacia ese rumbo
  if (!HZ) return 0; const cerca = (l, v) => { let i = 0; while (i < l.length - 2 && v > l[i + 1]) i++; return [i, lim((v - l[i]) / (l[i + 1] - l[i]))]; }, [i, f] = cerca(HZ.x, x), [j, g] = cerca(HZ.y, y), n = 360 / HZ.paso, a = (((az / R) % 360) + 360) % 360 / HZ.paso, k = Math.floor(a), t = a - k, W = HZ.x.length, q = (p, r) => { const l = HZ.perfiles[r * W + p]; return l[k % n] * (1 - t) + l[(k + 1) % n] * t; };
  return ((q(i, j) * (1 - f) + q(i + 1, j) * f) * (1 - g) + (q(i, j + 1) * (1 - f) + q(i + 1, j + 1) * f) * g) * R;
}
// las copas de los árboles (d/arboles.bin, las mismas que dibuja verde.js), para saber si dan sombra a quien mira
let AR = null, pideA = null; const CA = 12;
export function ponArboles(b) { const A = new Int16Array(b), G = new Map(); for (let i = 0; i + 3 < A.length; i += 4) { const t = A[i + 3] & 8 ? 4 : A[i + 3] & 3; if (t === 3) continue; const r = A[i + 2] / 10, a = { x: A[i] / 10, y: A[i + 1] / 10, r: t === 1 ? 2.4 : Math.max(1, r), h: t === 1 ? 8 : t === 4 ? 3 : lim(r * 2.3, 3, 13), b: t === 1 ? 0.7 : 0.34 }, x0 = Math.floor((a.x - a.r) / CA), x1 = Math.floor((a.x + a.r) / CA), y0 = Math.floor((a.y - a.r) / CA), y1 = Math.floor((a.y + a.r) / CA); for (let u = x0; u <= x1; u++) for (let v = y0; v <= y1; v++) { const k = (u + 500) * 2000 + v + 500; if (!G.has(k)) G.set(k, []); G.get(k).push(a); } } AR = G; }
export function cargaArboles() { return pideA ||= fetch(new URL('../denia/d/arboles.bin', import.meta.url)).then(r => r.arrayBuffer()).then(ponArboles).catch(() => null); }
export function tapaArbol(x, y, z, az, alt, alto) { if (!AR || alt > 0.7) return 0; const c = Math.cos(az), s = Math.sin(az), t = Math.tan(Math.max(alt, 0.003)); let paso = 1; for (let d = 1.5; d < 150; d += d < 40 ? 1.2 : 2.5) { const zr = z + d * t; if (zr > z + 22) break; const X = x + c * d, Y = y + s * d, L = AR.get((Math.floor(X / CA) + 500) * 2000 + Math.floor(Y / CA) + 500); if (!L) continue; let g = null; for (const a of L) { const dx = X - a.x, dy = Y - a.y, q = dx * dx + dy * dy; if (q > a.r * a.r) continue; g ??= alto ? alto(X, Y) : z - 1.4; const u = (zr - g) / a.h; if (u < a.b || u > 1) continue; paso *= 0.80; if (paso < 0.12) return 0.9; } } return 1 - paso; }      // entre las hojas siempre pasa algo de sol

// el rayo hacia el sol, a pasos: cortos al principio y más largos lejos. Para al pasar por encima de todo
export function creaTapaSol({ alto, techo, tope = 48 }) {
  cargaHorizonte(); cargaArboles(); return (x, y, z, az, alt) => {
    if (alt < -0.01) return 1; const h = horizonteEn(x, y, az); if (alt < h - 0.002) return 1; const c = Math.cos(az), s = Math.sin(az), t = Math.tan(Math.max(alt, 0.003)); const z0 = alto(x, y);
    for (let d = 2; d < 1100; d += d < 60 ? 2 : d < 200 ? 4 : 9) { const X = x + c * d, Y = y + s * d, zr = z + d * t; if (zr > z0 + tope + d * 0.12) break; const g = alto(X, Y); if (g > zr) return 1; const T = techo(X, Y); if (T != null && T > zr) return 1; }
    return Math.max(tapaArbol(x, y, z, az, alt, alto), esc(h + 0.006, h - 0.004, alt)); };
}

export function calleCegada(rumbo, min, dia, x = null, y = null) {
  const s = solEn(dia, min), a = s.alt / R; if (a < -0.3) return 0; if (x != null && s.alt < horizonteEn(x, y, s.az)) return 0; const g = Math.acos(lim(Math.cos(s.alt) * Math.cos(dif(s.az - rumbo)), -1, 1)) / R; return esc(24, 7, g) * esc(20, 11, a) * esc(-0.3, 2, a);
}

const SOMBRA = {
  vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4( position.xy, 0.0, 1.0 ); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform vec3 uS, uE, uCol; uniform vec2 uT; uniform mat3 uCoche; uniform float uF, uR, uSu, uDen, uNear, uFar, uPar; uniform sampler2D tHondo; varying vec2 vUv;
    float h2( vec2 p ) { return fract( sin( dot( p, vec2( 12.9898, 78.233 ) ) ) * 43758.5453 ); } float n2( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( h2( i ), h2( i + vec2( 1, 0 ) ), f.x ), mix( h2( i + vec2( 0, 1 ) ), h2( i + vec2( 1, 1 ) ), f.x ), f.y ); }
    void main() {
      vec4 c = texture2D( tDiffuse, vUv ); vec3 d = normalize( vec3( ( vUv * 2.0 - 1.0 ) * uT, -1.0 ) ); float an = acos( clamp( dot( d, uS ), -1.0, 1.0 ) ), g = an * 57.29578;
      // en el ojo: todo pierde contraste, más cuanto más cerca del sol; lo oscuro se hunde porque el ojo se cierra
      c.rgb = clamp( c.rgb, vec3( 0.0 ), vec3( 600.0 ) ); float hz = texture2D( tHondo, vUv ).x, zz = uNear * uFar / ( uFar - hz * ( uFar - uNear ) ), fuera = uDen > 0.5 ? smoothstep( 1.0, 1.5, zz ) : 1.0;      // fuera: lo que se ve por el cristal (a más de metro y pico)
      vec3 o = c.rgb * mix( 1.0, 0.60, uF * ( 0.45 + 0.55 * exp( - g / 38.0 ) ) );
      float velo = 0.03 + 0.17 * exp( - g / 17.0 ) + 1.15 * exp( - g / 4.6 ) + 2.6 * exp( - g * g / 5.0 ); vec2 e = d.xy / max( - d.z, 0.05 ) - uS.xy / max( - uS.z, 0.05 ); float ray = pow( abs( sin( atan( e.y, e.x ) * 7.0 + 0.6 ) ), 22.0 ) * 0.5 + pow( abs( sin( atan( e.y, e.x ) * 11.0 + 2.1 ) ), 34.0 ) * 0.4; if ( uS.z > -0.05 ) ray = 0.0; velo += ray * exp( - g / 7.0 ) * 0.42;
      velo *= mix( 1.0, 0.30, uPar * ( 1.0 - fuera ) );      // con el parasol bajado, lo de dentro queda en sombra
      o += uCol * velo * uF * 0.92;
      if ( uDen * uSu * uF > 0.002 ) { vec3 k = uCoche * d; if ( k.x > 0.15 ) { vec2 p = vec2( k.z, k.y ) / k.x; float cr = smoothstep( -0.30, -0.20, p.y ) * smoothstep( 0.46, 0.34, p.y ) * smoothstep( -1.0, -0.8, p.x ) * smoothstep( 1.75, 1.5, p.x ) * fuera;      // la luna: polvo, el arco de la escobilla y motas
        if ( cr > 0.0 ) { float r = length( p - vec2( -0.35, -0.75 ) ), po = 0.55 * n2( p * 5.0 ) + 0.3 * n2( p * 17.0 ) + 0.15 * n2( p * 60.0 ), arco = 0.5 + 0.5 * n2( vec2( r * 130.0, atan( p.y + 0.75, p.x + 0.35 ) * 2.0 ) ), mo = 0.0; for ( int i = 0; i < 2; i++ ) { float q = i == 0 ? 26.0 : 60.0; vec2 a = p * q, b = floor( a ), f = fract( a ) - 0.5 - 0.6 * ( vec2( h2( b + 3.1 ), h2( b + 7.7 ) ) - 0.5 ); float z = h2( b ); mo += step( 0.80, z ) * smoothstep( 0.16 * z, 0.03, length( f ) ) * ( i == 0 ? 0.8 : 0.5 ); }
          o += uCol * uF * uSu * cr * ( po * 0.55 + po * arco * 0.65 + mo * 0.45 ) * ( 0.9 * exp( - g / 13.0 ) + 0.13 * exp( - g / 40.0 ) ); } } }
      if ( uR > 0.002 ) { float q = acos( clamp( dot( d, uE ), -1.0, 1.0 ) ) * 57.29578; o = o * mix( 1.0, 0.9, uR ) + uCol * uR * ( 1.7 * exp( - q * q / 5.0 ) + 0.55 * exp( - q / 3.6 ) + 0.10 * exp( - q / 16.0 ) ); }
      gl_FragColor = vec4( o, c.a );
    }`,
};

export function creaDeslumbra({ THREE, scene, cam, amb, tapa = null }) {
  cargaHorizonte(); cargaArboles(); const comp = amb.comp, U = { tDiffuse: { value: null }, uS: { value: new THREE.Vector3(0, 0, -1) }, uE: { value: new THREE.Vector3(0, 0, -1) }, uT: { value: new THREE.Vector2(1, 1) }, uCoche: { value: new THREE.Matrix3() }, uCol: { value: new THREE.Color(1, 0.9, 0.75) }, uF: { value: 0 }, uR: { value: 0 }, uSu: { value: 0 }, uDen: { value: 0 }, uPar: { value: 0 }, uNear: { value: 0.1 }, uFar: { value: 1000 }, tHondo: { value: null } };
  const mat = new THREE.ShaderMaterial({ uniforms: U, vertexShader: SOMBRA.vertexShader, fragmentShader: SOMBRA.fragmentShader, depthTest: false, depthWrite: false, toneMapped: false }), tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); tri.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 0, 2, 0, 0, 2]), 2)); const eQ = new THREE.Scene(), oQ = new THREE.Mesh(tri, mat), cQ = new THREE.Camera(); oQ.frustumCulled = false; eQ.add(oQ);
  const pase = { enabled: false, needsSwap: true, clear: false, renderToScreen: false, isPass: true, nombre: 'deslumbra', setSize() {}, dispose() {}, render(r, escribe, lee) { U.tDiffuse.value = lee.texture; U.tHondo.value = amb.hondo; U.uNear.value = cam.near; U.uFar.value = cam.far; const de = r.getRenderTarget(); r.setRenderTarget(this.renderToScreen ? null : escribe); r.render(eQ, cQ); r.setRenderTarget(de); } }; comp.insertPass(pase, comp.passes.length - 2);      // después de los rayos y antes del resplandor
  // el parasol: una tabla forrada delante de los ojos, que tapa de 7° hacia arriba
  const forma = new THREE.Shape(); { const a = 0.165, b = 0.052, q = 0.02; forma.moveTo(-a + q, -b); forma.lineTo(a - q, -b); forma.quadraticCurveTo(a, -b, a, -b + q); forma.lineTo(a, b - q); forma.quadraticCurveTo(a, b, a - q, b); forma.lineTo(-a + q, b); forma.quadraticCurveTo(-a, b, -a, b - q); forma.lineTo(-a, -b + q); forma.quadraticCurveTo(-a, -b, -a + q, -b); }
  const par = new THREE.Mesh(new THREE.ExtrudeGeometry(forma, { depth: 0.012, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 3, curveSegments: 8 }), new THREE.MeshStandardMaterial({ color: 0x8b877f, roughness: 0.95 })); par.name = 'parasol'; par.visible = false; par.raycast = () => {}; scene.add(par);
  const dV = new THREE.Vector3(), so = new THREE.Vector3(), M = new THREE.Matrix4(), mI = new THREE.Matrix3(), D = { fuerza: 0, porque: '', angulo: 180, alt: 0, tapado: 0, retro: 0, parasol: false }; let baja = 0, tR = 9, tap = 1, tapV = 1, f = 0, fr = 0, msT = 0;
  return {
    pase, parasolMalla: par, datos: () => ({ ...D, msRayo: +msT.toFixed(3) }), async prepara() { par.visible = true; const p = amb.compila(par), r = comp.renderer, de = r.getRenderTarget(); par.visible = false; r.setRenderTarget(comp.readBuffer); const q = r.compileAsync(eQ, cQ).catch(() => {}); r.setRenderTarget(de); await Promise.all([p, q]); },
    paso(dt, o = {}) {
      dt = lim(dt, 0, 0.1); const s = amb.solAhora || (o.min != null ? solEn(o.dia || 172, o.min) : null); cam.updateMatrixWorld(); const e = cam.matrixWorld.elements, h = o.h ?? Math.atan2(e[10], -e[8]), den = !!o.dentro, x = cam.position.x, y = -cam.position.z, z = cam.position.y;
      baja += ((o.parasol && den ? 1 : 0) - baja) * (1 - Math.exp(-dt * 9)); par.visible = baja > 0.02; if (par.visible) { const el = 0.30 + (1 - baja) * 0.5, L = 0.36; par.position.set(x + Math.cos(h) * Math.cos(el) * L, z + Math.sin(el) * L, -(y + Math.sin(h) * Math.cos(el) * L)); par.rotation.set(0, h - Math.PI / 2, 0, 'YXZ'); par.rotateX(0.25 + (1 - baja) * 1.1); }
      const fin = (m, p = '') => { f += (m - f) * (1 - Math.exp(-dt / (m > f ? 0.16 : 0.55))); D.porque = p; };      // el ojo tarda más en recuperarse que en cegarse
      let mR = 0; if (!s || s.alt < -0.01 || o.modo === 'vuelo') { fin(0); D.angulo = 180; D.alt = s ? s.alt / R : 0; D.tapado = 1; }
      else {
        so.set(Math.cos(s.alt) * Math.cos(s.az), Math.sin(s.alt), -Math.cos(s.alt) * Math.sin(s.az)); cam.getWorldDirection(dV); const a = s.alt / R, g = Math.acos(lim(dV.dot(so), -1, 1)) / R, nub = lim(1 - 1.25 * (amb.P?.tapado || 0)), baja2 = esc(-0.5, 2.5, a) * nub, solo = Math.abs(dif(s.az - h)), cara = esc(42, 9, g) * (den ? esc(25, 17, a) * esc(1.75, 1.35, solo) : esc(34, 15, a));      // dentro, el techo tapa el sol alto
        const atras = den ? esc(26, 9, Math.acos(lim(Math.cos(s.alt) * Math.cos(dif(s.az - h - Math.PI)), -1, 1)) / R) * esc(16, 9, a) : 0; tR += dt; if (tapa && (cara > 0.01 || atras > 0.01) && tR > 0.05) { tR = 0; const t0 = performance.now(); let v = 1; try { v = Math.max(lim(+tapa(x, y, z, s.az, s.alt)), esc(0.006, -0.004, s.alt - horizonteEn(x, y, s.az))); if (v < 0.9) v = Math.max(v, tapaArbol(x, y, z, s.az, s.alt, null)); } catch (q) { v = 0; } tap = v; msT += (performance.now() - t0 - msT) * 0.1; } else if (!tapa) tap = 0;
        tapV += (tap - tapV) * (1 - Math.exp(-dt / 0.09)); const pv = den ? baja * esc(5.5, 8, a) * esc(0.75, 0.5, solo) : 0, m = cara * baja2 * (1 - tapV) * (1 - 0.85 * pv); mR = atras * baja2 * (1 - tapV) * 0.8; D.angulo = g; D.alt = a; D.tapado = tapV;
        fin(m, cara * baja2 < 0.05 ? (mR > 0.08 ? 'sol bajo por detrás, en el retrovisor' : '') : tapV > 0.7 ? 'el sol está de cara, pero ahora lo tapa algo' : pv > 0.5 ? 'sol de cara; el parasol lo tapa casi del todo' : `sol de cara, a ${Math.max(1, Math.round(a))}° de altura`);
        M.copy(cam.matrixWorldInverse); U.uS.value.copy(so).transformDirection(M); const Es = cam.userData.sitioEspejos || {}, qe = Es.int || (dif(s.az - h) > 0 ? Es.izq : Es.der); if (qe) U.uE.value.copy(qe).sub(cam.position).normalize().transformDirection(M); else mR = 0;
        mI.setFromMatrix4(cam.matrixWorld); const c = Math.cos(h), q = Math.sin(h); U.uCoche.value.set(c, 0, -q, 0, 1, 0, q, 0, c).multiply(mI); U.uCol.value.copy(amb.P?.colSol || U.uCol.value).lerp(BL, 0.25);
      }
      fr += (mR - fr) * (1 - Math.exp(-dt / 0.2)); D.fuerza = +f.toFixed(3); D.retro = +fr.toFixed(3); D.parasol = baja > 0.5; const t = Math.tan(cam.fov * R / 2); U.uT.value.set(t * cam.aspect, t); U.uF.value = f; U.uR.value = fr; U.uDen.value = den && amb.hondo ? 1 : 0; U.uPar.value = baja; U.uSu.value = lim((o.sucio ?? 0.35) * (1 - 0.6 * (o.lluvia || 0))) * 1.5; pase.enabled = f > 0.004 || fr > 0.004;
    },
    libera() { const i = comp.passes.indexOf(pase); if (i >= 0) comp.passes.splice(i, 1); mat.dispose(); tri.dispose(); par.removeFromParent(); par.geometry.dispose(); par.material.dispose(); },
  };
}
const BL = { r: 1, g: 1, b: 1 };

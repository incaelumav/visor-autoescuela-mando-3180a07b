// agua_viva.js — el agua de una riada: baja por la calle como una lengua, sube, corre, hace espuma contra lo que encuentra y arrastra cosas; o está quieta en una hondonada.
// Cuánta hay en cada sitio y dónde van los coches lo dice flota.js (los mismos números en la cuenta y en el dibujo). No importa three: se le pasa. Todo sale del segundo t.
//   montaRiada(sim, q, THREE, G) → { ponTiempo(t), libera() }      q: el campo «riada» de la escena
import { taller } from './piezas_util.js?v=eaf0de44ca';
import { enLista, frenteEn, hondoEn } from './flota.js?v=eaf0de44ca';
import { estadoTras } from './tras_golpe.js?v=eaf0de44ca';
export const RUIDO = `float hz(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float rz(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hz(i), hz(i + vec2(1, 0)), f.x), mix(hz(i + vec2(0, 1)), hz(i + vec2(1, 1)), f.x), f.y); }
  float rf(vec2 p){ return rz(p) * 0.55 + rz(p * 2.3 + 7.1) * 0.3 + rz(p * 5.1 + 3.7) * 0.15; }`;
const azar = n => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); }, NO = 14;

// Las cosas que flotan, sencillas pero con su forma
function cosa(THREE, tipo) {
  const O = new THREE.Group(), T = taller(THREE, O), M = (k, c, x) => T.mat(k, () => T.std(c, x));
  if (tipo === 'contenedor') {
    M('verde', 0x2f6b3a, { roughness: 0.55 }); M('tapa', 0x24522d, { roughness: 0.6 }); M('goma', 0x1b1c1e); M('hierro', 0x8d9296, { roughness: 0.45, metalness: 0.7 });
    const F = []; for (const [y, a, b] of [[0.18, 0.56, 0.42], [0.95, 0.66, 0.5], [1.05, 0.67, 0.52]]) F.push([[-a, y, -b], [a, y, -b], [a, y, b], [-a, y, b], [-a, y, -b]]); T.piel('verde', F, null, null, true); T.mats.verde.side = THREE.DoubleSide; T.caja('verde', 0, 0.19, 0, 1.12, 0.03, 0.84);
    T.caja('tapa', 0, 1.09, 0.02, 1.4, 0.07, 1.1); T.caja('tapa', 0, 1.15, -0.1, 1.3, 0.07, 0.8); T.tubo('hierro', [-0.72, 0.9, -0.4], [-0.72, 0.9, 0.4], 0.02); T.tubo('hierro', [0.72, 0.9, -0.4], [0.72, 0.9, 0.4], 0.02); for (const x of [-0.45, 0.45]) for (const z of [-0.33, 0.33]) T.tubo('goma', [x, 0.09, z - 0.03], [x, 0.09, z + 0.03], 0.09);
  } else if (tipo === 'tronco') { M('corteza', 0x4d3a28, { roughness: 0.96 }); T.tubo('corteza', [-1.3, 0.12, 0], [1.3, 0.14, 0.05], 0.15, null, 9, 0.1); T.tubo('corteza', [0.3, 0.16, 0], [0.9, 0.62, 0.35], 0.05, null, 7, 0.025); T.tubo('corteza', [-0.3, 0.16, 0], [-0.7, 0.55, -0.4], 0.045, null, 7, 0.02); T.tubo('corteza', [0.9, 0.62, 0.35], [1.25, 0.8, 0.3], 0.025, null, 6, 0.01); }
  else if (tipo === 'palet') { M('tabla', 0xa98455, { roughness: 0.9 }); for (let i = 0; i < 6; i++) T.caja('tabla', 0, 0.13, -0.35 + i * 0.14, 1.2, 0.022, 0.1); for (const x of [-0.54, 0, 0.54]) { T.caja('tabla', x, 0.07, 0, 0.1, 0.09, 0.8); } for (const z of [-0.35, 0, 0.35]) T.caja('tabla', 0, 0.012, z, 1.2, 0.022, 0.1); }
  else if (tipo === 'bidon') { M('azul', 0x1f5fa8, { roughness: 0.4 }); T.tubo('azul', [-0.42, 0.24, 0], [0.42, 0.24, 0], 0.27, null, 18); for (const x of [-0.42, -0.14, 0.14, 0.41]) T.tubo('azul', [x, 0.24, 0], [x + 0.03, 0.24, 0], 0.285, null, 18); }
  else if (tipo === 'rueda') { M('goma', 0x1b1c1e, { roughness: 0.85 }); const r = new THREE.TorusGeometry(0.23, 0.09, 10, 22); r.rotateX(Math.PI / 2); T.mete('goma', r, new THREE.Matrix4().setPosition(0, 0.1, 0)); }
  else { M('plas', 0xc8412f, { roughness: 0.55 }); T.caja('plas', 0, 0.04, 0, 0.55, 0.03, 0.4); for (const s of [-1, 1]) { T.caja('plas', 0, 0.17, s * 0.19, 0.55, 0.05, 0.02); T.caja('plas', 0, 0.28, s * 0.19, 0.55, 0.05, 0.02); T.caja('plas', s * 0.265, 0.17, 0, 0.02, 0.05, 0.4); T.caja('plas', s * 0.265, 0.28, 0, 0.02, 0.05, 0.4); for (const z of [-1, 1]) T.caja('plas', s * 0.26, 0.17, z * 0.185, 0.03, 0.28, 0.03); } }
  T.cierra(O, 'flota-'); O.traverse(o => { if (o.isMesh) o.castShadow = true; }); return { O, libera: () => T.libera() };
}

export function montaRiada(sim, q, THREE, G) {
  const g = sim.g, hacia = q.hacia === -1 ? -1 : 1, quieta = !!q.cota, L = g.L ?? g.vista + 100, u0 = q.u0 ?? -L + 4, u1 = q.u1 ?? L - 4, d1 = q.d1 ?? g.pavDer(0, 1) + (g.acera || 2) + 0.2, d0 = q.d0 ?? -(g.pavDer(0, -1) + (g.acera || 2) + 0.2), nU = quieta ? 60 : 110, nD = 26, tira = [];
  const P = [], Q = [], S = [], ix = []; for (let i = 0; i <= nU; i++) for (let j = 0; j <= nD; j++) { const u = u0 + (u1 - u0) * i / nU, d = d0 + (d1 - d0) * j / nD, p = g.xy(u, -d); P.push(p[0], 0, -p[1]); Q.push(u, d); S.push(g.alturaEn && quieta ? g.alturaEn(p[0], p[1]) || 0 : 0); if (i < nU && j < nD) { const a = i * (nD + 1) + j, b = a + nD + 1; ix.push(a, a + 1, b, b, a + 1, b + 1); } }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); geo.setAttribute('aQ', new THREE.Float32BufferAttribute(Q, 2)); geo.setAttribute('aS', new THREE.Float32BufferAttribute(S, 1)); geo.setIndex(ix); tira.push(geo);
  const U = { uT: { value: 0 }, uN: { value: 0 }, uF: { value: 1e6 }, uObs: { value: Array.from({ length: NO }, () => new THREE.Vector4(1e4, 0, 1, 0)) }, uMed: { value: Array.from({ length: NO }, () => new THREE.Vector3(1, 1, 0)) } }, eje = g.xy(0, 0)[2], rec = q.frente ? q.frente.largo || 14 : 1;
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2, metalness: 0, transparent: true, depthWrite: false, envMapIntensity: quieta ? 0.8 : 0.55, side: THREE.DoubleSide }); tira.push(m);
  const DEF = `uniform float uT; uniform float uN; uniform float uF; varying vec2 vQ; varying float vH; varying float vG;\n`;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec2 aQ; attribute float aS; ${DEF}`).replace('#include <begin_vertex>', `#include <begin_vertex>
      vQ = aQ; float f0 = clamp( ( uF - aQ.x ) * ${hacia.toFixed(1)} / ${rec.toFixed(1)}, 0.0, 1.0 ); f0 = f0 * f0 * ( 3.0 - 2.0 * f0 ); vH = uN * f0; vG = ( uF - aQ.x ) * ${hacia.toFixed(1)};
      transformed.y += vH ${quieta ? '' : `+ min( vH, 0.6 ) * 0.10 * ( sin( aQ.x * 1.3 - uT * ${(hacia * 4).toFixed(1)} + sin( aQ.y * 1.1 ) ) + 0.6 * sin( aQ.x * 0.47 + aQ.y * 0.9 - uT * ${(hacia * 2.2).toFixed(1)} ) )`}; vH -= aS;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${DEF}uniform vec4 uObs[ ${NO} ]; uniform vec3 uMed[ ${NO} ];\n${RUIDO}`).replace('#include <color_fragment>', `#include <color_fragment>
      float corre = ${quieta ? '0.0' : (hacia * (q.vel ?? 3)).toFixed(2)}, ch = 0.0, cor = 0.0;
      for ( int i = 0; i < ${NO}; i ++ ) { vec2 e = vQ - uObs[ i ].xy; if ( abs( e.x ) > 9.0 || abs( e.y ) > 7.0 ) continue; vec2 c = uObs[ i ].zw, r = vec2( e.x * c.x + e.y * c.y, - e.x * c.y + e.y * c.x ), z = abs( r ) - uMed[ i ].xy; float d = length( max( z, 0.0 ) ) + min( max( z.x, z.y ), 0.0 );
        if ( d < -0.22 && uMed[ i ].z > 0.5 ) discard;      // dentro de un coche que aún no hace agua no se ve
        ch = max( ch, exp( - max( d, 0.0 ) * 2.6 ) ); ${quieta ? '' : `float t2 = e.x * ${hacia.toFixed(1)}; cor = max( cor, smoothstep( 0.0, 1.0, t2 ) * exp( - t2 * 0.32 ) * smoothstep( uMed[ i ].y + 1.4, 0.2, abs( e.y ) ) );`} }
      if ( vH < 0.004 ) discard;
      vec2 pf = vec2( vQ.x - uT * corre, vQ.y ); float onda = rf( pf * vec2( 0.42, 1.25 ) ), fina = rf( pf * vec2( 1.7, 3.6 ) + 9.0 ), mota = rf( pf * 7.0 + 3.0 );
      float esp = ${quieta ? 'smoothstep( 0.80, 0.95, onda * 0.5 + fina * 0.6 ) * 0.3' : 'smoothstep( 0.62, 0.86, onda * 0.55 + fina * 0.5 ) * 0.42'}; esp = max( esp, max( ch * 0.95, cor * 0.7 ) * smoothstep( 0.36, 0.62, fina * 0.6 + mota * 0.5 ) );
      esp = max( esp, smoothstep( ${quieta ? '0.09' : '0.05'}, 0.0, vH ) * smoothstep( 0.35, 0.6, mota ) * 0.7 ); ${quieta ? '' : 'esp = max( esp, smoothstep( 5.0, 0.4, vG ) * smoothstep( 0.30, 0.55, fina * 0.5 + mota * 0.5 ) );'}
      vec3 barro = mix( vec3( 0.115, 0.058, 0.021 ), vec3( 0.235, 0.135, 0.058 ), onda ); barro = mix( barro * 1.25, barro, smoothstep( 0.0, 0.35, vH ) ) ${quieta ? '* 0.55' : ''}; diffuseColor.rgb = mix( barro, vec3( 0.50, 0.41, 0.30 ), clamp( esp, 0.0, 1.0 ) );
      diffuseColor.a = smoothstep( 0.0, ${quieta ? '0.10' : '0.07'}, vH ) * mix( 0.86, 0.985, smoothstep( 0.05, 0.4, vH ) );`).replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      roughnessFactor = mix( ${quieta ? '0.30' : '0.42'}, 0.85, clamp( esp, 0.0, 1.0 ) );`).replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { vec2 a = pf * vec2( ${quieta ? '1.6, 1.8' : '1.1, 2.1'} ) + vec2( 0.0, uT * 0.12 ); float e2 = 0.12, n0 = rf( a ), nx = rf( a + vec2( e2, 0.0 ) ) - n0, ny = rf( a + vec2( 0.0, e2 ) ) - n0; vec2 lo = vec2( ${Math.cos(eje).toFixed(4)}, ${Math.sin(eje).toFixed(4)} ); float k = ${quieta ? '0.22' : '1.5'}; normal = normalize( normal + ( viewMatrix * vec4( - ( nx * lo.x + ny * lo.y ) * k, 0.0, ( nx * lo.y - ny * lo.x ) * k, 0.0 ) ).xyz ); }`); };
  m.customProgramCacheKey = () => 'riada2' + [quieta, hacia, q.vel ?? 3, rec, eje.toFixed(3)].join('|');
  const o = new THREE.Mesh(geo, m); o.name = 'riada'; o.renderOrder = 5; o.frustumCulled = false; o.receiveShadow = true; o.raycast = () => {}; G.add(o);

  // ---------- lo que flota ----------
  const T = sim.tras || {}, sueltos = (T.sueltos || []).map(s => { const c = cosa(THREE, s.tipo); c.O.name = 'suelto-' + s.tipo; G.add(c.O); return { ...c, s }; });
  // ramas, hojas y basura menuda que lleva la corriente
  const nR = quieta ? 26 : 90, gR = new THREE.CylinderGeometry(0.5, 0.35, 1, 5); gR.rotateZ(Math.PI / 2); const mR = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 }); tira.push(gR, mR); const R = new THREE.InstancedMesh(gR, mR, nR); R.name = 'basura'; R.frustumCulled = false; R.raycast = () => {}; const col = new THREE.Color(); for (let i = 0; i < nR; i++) R.setColorAt(i, col.set([0x4a3826, 0x5d4a30, 0x6b5a3a, 0xcfcabd, 0x3f6b42, 0x2d2a26][Math.floor(azar(i + 5) * 6)])); G.add(R);
  const M4 = new THREE.Matrix4(), qa = new THREE.Quaternion(), v3 = new THREE.Vector3(), esc3 = new THREE.Vector3(), eu = new THREE.Euler();
  const ponCosa = (t) => {
    for (const { O, s } of sueltos) { const e = s.en(t), alza = s.sobre || 0; O.position.set(e[0], (quieta ? 0 : alza) + e[4] + (quieta && g.alturaEn ? g.alturaEn(e[0], e[1]) || 0 : 0), -e[1]); O.rotation.set(e[6] * 2, e[2], e[5] * 2, 'YXZ'); }
    for (let i = 0; i < nR; i++) {
      const v = (quieta ? 0.06 : (q.vel ?? 3) * (0.85 + 0.25 * azar(i + 7))) * hacia, lar = u1 - u0, x = azar(i + 40) * lar + v * t, u = u0 + ((x % lar) + lar) % lar, d = d0 + 0.6 + (d1 - d0 - 1.2) * (azar(i + 80) + 0.03 * Math.sin(t * 0.7 + i)), p = g.xy(u, -d), H = hondoEn(q, g, u, t), k = H > 0.06 ? 1 : 0;
      const y = quieta ? enLista(q.cota, t) : H; qa.setFromEuler(eu.set(0, azar(i) * 6 + 0.4 * Math.sin(t * 0.8 + i * 3), 0)); M4.compose(v3.set(p[0], y + 0.015, -p[1]), qa, esc3.set((0.12 + 0.7 * azar(i + 120) ** 2) * k, 0.045 * k, (0.04 + 0.10 * azar(i + 160) ** 2) * k)); R.setMatrixAt(i, M4);
    }
    R.instanceMatrix.needsUpdate = true;
  };
  return {
    ponTiempo(t) {
      U.uT.value = t; U.uN.value = quieta ? enLista(q.cota, t) : enLista(q.nivel, t); U.uF.value = q.frente ? frenteEn(q, t) : hacia * 1e6;
      let i = 0; const mete = (x, y, h, a, b, dentro) => { if (i >= NO) return; const p = g.ulDe ? g.ulDe(x, y) : [x, 0, -y], r = g.xy(p[0], 0)[2] - h; U.uObs.value[i].set(p[0], p[2] ?? -p[1], Math.cos(r), Math.sin(r)); U.uMed.value[i++].set(a / 2, b / 2, dentro ? 1 : 0); };
      for (const a of sim.actores) { const e = estadoTras(sim, a, t), c = T.en && T.en(a.d.id, t), hu = c ? Math.max(0, c[7]) - c[4] : 0; if (a.T.L > 1) mete(e.x, e.y, e.h, a.T.L, a.T.W, hu < 0.62); }
      for (const { s } of sueltos) { const e = s.en(t); if (s.L > 1) mete(e[0], e[1], e[2], s.L, s.W, false); }
      while (i < NO) U.uObs.value[i++].set(1e4, 0, 1, 0);
      ponCosa(t);
    },
    libera() { for (const x of tira) x.dispose(); R.dispose(); for (const c of sueltos) c.libera(); },
  };
}

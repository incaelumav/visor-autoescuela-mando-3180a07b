// charcos.js — los charcos de verdad: salpican al pasar, mojan a quien está al lado y el conductor se entera.
//   const ch = creaCharcos({ THREE, scene, cam, suelo, alto, creaVehiculo, tr: () => tr, val: () => V9, di, suena, nivel })
//   await ch.prepara(g => amb.compila(g))   deja hechas las gotas y las figuras mojadas (sin sombreadores a media marcha)
//   ch.paso(dt, { rep, propio, x, y, h, v, L, W, coches, gente, lluvia })   en cada imagen, vivo o repetido (rep: segundo de la repetición o null)
//   ch.figura(c, …)   dibuja a quien lleva figura 'mojado'   ·   ch.hondo(x, y) → 0 seco … 1 charco, con la misma cuenta que pinta suelo.js
// La cuenta del charco es la de suelo.js (charcoEn). Si se cambia allí el ruido, el umbral o la mezcla, hay que cambiarla aquí; el encogerse al secar lo dice suelo.charcoSeca.
// Norma: Reglamento General de Circulación, art. 46.1.g) (moderar la velocidad donde pueda salpicarse agua a otros usuarios). BOE-A-2003-23514.
// Simulado, no medido: alcance y altura del agua, y lo que tarda la ropa en secarse.
const BOE = 'https://www.boe.es/buscar/act.php?id=BOE-A-2003-23514#a46', TAU = Math.PI * 2, hyp = Math.hypot;
const lim = (x, a, b) => (x < a ? a : x > b ? b : x), ss = (a, b, x) => { const t = lim((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, vuelta = a => Math.atan2(Math.sin(a), Math.cos(a));
const pulso = (t, a, b, c, d) => ss(a, b, t) * (1 - ss(c, d, t)), dosRuedas = t => /moto|ciclo|bici/.test(t || ''), grande = t => /bus|camion|rigido/.test(t || '');
const LENTO = 15, SECA = 80, REACCION = 5.6;      // km/h por debajo de los que no salpica · segundos que tarda en secarse la ropa · lo que dura la protesta

export function creaCharcos({ THREE, scene, cam, suelo, alto, creaVehiculo, tr, val = () => null, di = () => {}, suena = () => {}, nivel = 2 }) {
  let T = 0, nCuadro = 0, listo = false, cortina = 0, rep = null; const hum = () => suelo.humedo.value;

  // ---------- dónde hay charco: la misma cuenta que el dibujo ----------
  const R = suelo.ruido?.image.data, n256 = (x, y, e, c) => { let u = x / e * 256 - 0.5, v = y / e * 256 - 0.5; const i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j, q = (a, b) => R[((b & 255) * 256 + (a & 255)) * 4 + c]; return ((q(i, j) * (1 - f) + q(i + 1, j) * f) * (1 - g) + (q(i, j + 1) * (1 - f) + q(i + 1, j + 1) * f) * g) / 255; };
  function hondo(x, y) {
    const h = hum(); if (h < 0.26 || !R) return 0; const D = suelo.dist(x, y); if (!D.hay || D.calzada > 0) return 0; const dR = D.calzada;
    let ru = 0; for (const t of suelo.trozos.values()) { const u = (x - t.caja.x) * 2 + 0.5, v = (t.caja.y - y) * 2 + 0.5; if (!t.S || u < 0 || v < 0 || u >= 701 || v >= 761) continue; const d = t.S.px[((v | 0) * 702 + (u | 0)) * 4 + 3] / 40, w = t.Par ? t.Par.image.data[((t.caja.y - y | 0) * 352 + (x - t.caja.x | 0)) * 4 + 3] : 0; ru = Math.exp(-(((d - 0.78) / 0.30) ** 2)) * (Math.floor(w / 16) % 16) / 15; break; }
    const m = 0.13 * ss(-0.9, -0.05, dR) + 0.055 * ru, k = n256(x, y, 23, 2) * 0.62 + n256(y, x, 13, 3) * 0.30 + n256(x, y, 3.1, 1) * 0.08 + m;
    return ss(0.60, 0.655, k - (suelo.charcoSeca || 0) * (1 - h)) * ss(0.25, 0.8, h);
  }

  // ---------- el agua: láminas que se rompen y gotas; el vuelo lo hace la tarjeta gráfica ----------
  const N = nivel >= 2 ? 1800 : nivel ? 700 : 220, aO = new Float32Array(N * 4).fill(-99), aV = new Float32Array(N * 4), aS = new Float32Array(N * 4); let sig = 0, hay = 0, sucio = false;
  const geo = new THREE.InstancedBufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); geo.setIndex([0, 1, 2, 0, 2, 3]);
  const at = (k, a) => geo.setAttribute(k, new THREE.InstancedBufferAttribute(a, 4).setUsage(THREE.DynamicDrawUsage)); at('aO', aO); at('aV', aV); at('aS', aS); geo.instanceCount = 0;
  const U = { uT: { value: 0 }, uCol: { value: new THREE.Color() }, uBri: { value: new THREE.Color() }, uCoche: { value: new THREE.Matrix4() }, uMed: { value: new THREE.Vector3(0, 0, 0) } };
  const agua = new THREE.Mesh(geo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, uniforms: U,
    vertexShader: `attribute vec4 aO, aV, aS; uniform float uT; uniform mat4 uCoche; uniform vec3 uMed; varying vec2 vP; varying vec4 vD;
void main() {
  float t = uT - aO.w, k = aS.y > 0.5 ? 0.9 : 1.7, e = exp( - k * t ), v1 = aV.y + 9.8 / k; vP = position.xy; vD = vec4( aS.x, aS.y, t / aS.z, 0.0 );
  if ( t < 0.0 || t > aS.z ) { gl_Position = vec4( 0.0, 0.0, 2.0, 1.0 ); return; }
  vec3 p = aO.xyz + vec3( aV.x, 0.0, aV.z ) * ( 1.0 - e ) / k; p.y += v1 * ( 1.0 - e ) / k - 9.8 * t / k; vec3 v = vec3( aV.x * e, v1 * e - 9.8 / k, aV.z * e );
  float r = aV.w * ( aS.y > 0.5 ? 0.8 + 1.5 * t : 0.45 + 2.6 * t ); vec4 q = viewMatrix * vec4( p, 1.0 ); vec2 d = ( viewMatrix * vec4( v, 0.0 ) ).xy; float l = length( d ); d = l > 0.05 ? d / l : vec2( 0.0, 1.0 );
  q.xy += d * position.y * r * ( 1.0 + min( 1.3, l * 0.16 ) ) + vec2( d.y, - d.x ) * position.x * r;
  vec3 lo = abs( ( uCoche * vec4( p, 1.0 ) ).xyz ) - uMed; float fuera = uMed.x > 0.0 ? smoothstep( 0.0, 0.12, max( lo.x, max( lo.y, lo.z ) ) - r * 0.45 ) : 1.0;      // dentro del coche no entra agua
  vD.w = aS.w * fuera * smoothstep( 0.7, 2.6, - q.z ) * smoothstep( -0.10, 0.05, p.y - aO.y + r * 0.3 ) * min( 1.0, t * 22.0 );
  gl_Position = projectionMatrix * q; }`,
    fragmentShader: `uniform vec3 uCol, uBri; varying vec2 vP; varying vec4 vD;
float h( vec2 p ) { p = fract( p * vec2( 0.1031, 0.1030 ) ); p += dot( p, p.yx + 33.33 ); return fract( ( p.x + p.y ) * p.x ); } float n( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( h( i ), h( i + vec2( 1, 0 ) ), f.x ), mix( h( i + vec2( 0, 1 ) ), h( i + vec2( 1, 1 ) ), f.x ), f.y ); }
void main() {
  float r = dot( vP, vP ); if ( r > 1.0 || vD.w < 0.004 ) discard; float a, b = 0.0; vec2 s = vec2( vD.x * 61.0, vD.x * 17.0 );
  if ( vD.y > 0.5 ) { vec2 g = ( vP * 0.5 + 0.5 ) * vec2( 7.0, 4.0 ) + s, c = floor( g ), f = fract( g ) - 0.5; float z = h( c + 3.7 ), ra = ( 0.08 + 0.26 * z * z ) * ( 1.0 - 0.45 * vD.z ); f -= ( vec2( h( c ), h( c + 9.1 ) ) - 0.5 ) * 0.5; float d = length( f * vec2( 1.0, 0.55 ) ); a = z > 0.35 ? smoothstep( ra, ra * 0.35, d ) : 0.0; b = smoothstep( ra * 0.55, 0.0, length( f * vec2( 1.0, 0.55 ) - vec2( -0.25, 0.2 ) * ra ) ); a *= ( 1.0 - smoothstep( 0.55, 1.0, r ) ) * ( 1.0 - vD.z * vD.z ) * 0.85; }
  else { float w = n( vP * vec2( 7.0, 2.2 ) + s ) * 0.55 + n( vP * vec2( 17.0, 6.0 ) + s ) * 0.30 + n( vP * vec2( 41.0, 23.0 ) + s ) * 0.15, th = 0.30 + 0.42 * vD.z + 0.22 * r; a = smoothstep( th, th + 0.16, w ) * ( 1.0 - r ) * ( 1.0 - 0.75 * vD.z ); b = smoothstep( th + 0.10, th + 0.30, w ) * 0.7; }
  a *= vD.w; if ( a < 0.006 ) discard; gl_FragColor = vec4( mix( uCol, uBri, b ), a );
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}` }));
  agua.name = 'salpicadura_charco'; agua.frustumCulled = false; agua.renderOrder = 7; agua.raycast = () => {}; agua.visible = false; scene.add(agua);
  const az = Math.random;      // solo adorno: no toca el sorteo del tráfico
  function gota(x, z, y, vx, vy, vz, tam, tipo, dura, a) { const i = sig * 4; sig = (sig + 1) % N; aO[i] = x; aO[i + 1] = z; aO[i + 2] = -y; aO[i + 3] = T; aV[i] = vx; aV[i + 1] = vz; aV[i + 2] = -vy; aV[i + 3] = tam; aS[i] = az(); aS[i + 1] = tipo; aS[i + 2] = dura; aS[i + 3] = a; hay = Math.max(hay, T + dura); sucio = true; }
  // un trozo de abanico: f fuerza (0…1,5), lado +1 izquierda, −1 derecha
  function abanico(x, y, h, v, lado, f, mucho) {
    const c = Math.cos(h), s = Math.sin(h), z = alto(x, y), tira = (fu, l, sube, tam, tipo, dura, a) => { const k = 0.75 + az() * 0.5, la = l * k * lado, ad = v * fu * (0.7 + az() * 0.6); gota(x + (az() - 0.5) * 0.12, z + 0.03, y + (az() - 0.5) * 0.12, c * ad - s * la, s * ad + c * la, sube * (0.6 + az() * 0.7), tam * (0.8 + az() * 0.5), tipo, dura, a); };
    const L = 1.0 + 4.6 * f, S = 0.9 + 2.5 * f, d = 0.42 + 0.34 * f;
    tira(0.30, L, S, 0.20 + 0.20 * f, 0, d, 0.34 + 0.30 * Math.min(1, f)); if (mucho) { tira(0.34, L * 1.15, S * 1.12, 0.16 + 0.15 * f, 1, d + 0.12, 0.85); if (f > 0.35) tira(0.22, L * 0.72, S * 1.25, 0.20 + 0.16 * f, 1, d + 0.15, 0.8); if (f > 0.9) tira(0.36, L * 0.9, S * 1.2, 0.36 + 0.18 * f, 0, d + 0.1, 0.42); }
    if (az() < 0.5) tira(0.12, -0.25 * L, S * 0.6, 0.15 + 0.12 * f, 0, d * 0.8, 0.26);      // lo que sale por dentro
    if (az() < 0.6) tira(0.55, 0.12 * L, S * 0.55, 0.2 + 0.1 * f, az() < 0.5 ? 1 : 0, d * 0.8, 0.3);      // la estela
  }

  // ---------- quien se moja ----------
  const G = new THREE.Group(); G.name = 'denia-mojados'; scene.add(G); const figs = [], regs = new Map(), GENTE = ['p_adulto1', 'p_adulto2', 'p_adulto3', 'p_adulto4']; let actual = null;
  const _q = new THREE.Quaternion(), _e = new THREE.Euler(), gris = new THREE.Color();
  function moja(o) {      // la ropa de esta figura, con su propio color y su agua: de cintura abajo, oscura y con brillo
    o.uMoja = { value: 0 }; o.uTinte = { value: new THREE.Color(1, 1, 1) }; const M = new Map(); o.grupo.traverse(x => { if (!x.isSkinnedMesh) return; const m0 = x.material; if (!M.has(m0)) { const m = m0.clone(); m.onBeforeCompile = (sh, r) => { m0.onBeforeCompile(sh, r); if (sh.uniforms.uTinte && !o.bici) sh.uniforms.uTinte = o.uTinte; sh.uniforms.uMoja = o.uMoja;
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uMoja;').replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n  { float mj = uMoja * clamp( smoothstep( 0.24, -0.02, vFp.y + 0.16 * ( fgN( vFp * 9.0 ) - 0.5 ) ) + 0.85 * smoothstep( 0.60, 0.70, fgN( vFp * 15.0 + 3.0 ) ) * smoothstep( 0.55, 0.15, vFp.y ), 0.0, 1.0 ) * ( fPr > 0.5 || abs( vFp.z ) < 0.19 || vFp.y < -0.2 ? 1.0 : 0.25 ); diffuseColor.rgb *= 1.0 - 0.66 * mj; roughnessFactor = mix( roughnessFactor, 0.34, 0.8 * mj ); }'); }; m.customProgramCacheKey = () => m0.customProgramCacheKey() + ':moja'; M.set(m0, m); } x.material = M.get(m0); });
    let piel = null; o.grupo.traverse(x => { if (x.isSkinnedMesh && !piel && x.skeleton.bones.length >= 11) piel = x; }); o.H = piel?.skeleton.bones; o.cab = piel?.parent.children.find(x => x.isMesh && !x.isSkinnedMesh);
  }
  async function hazFigura(tipo, modelo, color) { const v = creaVehiculo(tipo, color, modelo ? { modelo } : {}); v.grupo.rotation.order = 'YZX'; await v.listo; v.grupo.userData.ponDetalle?.(3, nivel >= 2 ? 2 : 1, 900); const o = { v, grupo: v.grupo, modelo: modelo ? 'p_' + modelo : 'bici', bici: !modelo, id: null, av: 0, n: 0 }; moja(o); G.add(o.grupo); figs.push(o); return o; }
  const giraH = (o, i, x, y, z, k) => { if (o.H[i] && k > 0.001) o.H[i].quaternion.slerp(_q.setFromEuler(_e.set(x, y, z)), Math.min(1, k)); };
  // los gestos: se tapa, se mira la ropa y protesta hacia el coche. t: segundos desde que le cayó
  function gesto(o, r, t, h) {
    if (t < 0 || t > REACCION) return; const tapa = pulso(t, 0.02, 0.18, 0.55, 0.95), mira = pulso(t, 0.95, 1.35, 2.0, 2.4), pro = pulso(t, 2.2, 2.65, 4.5, 5.3), on = Math.sin(t * 11), len = Math.sin(t * 5.3), H = o.H; if (!H) return;
    if (o.bici) { giraH(o, 1, 0.5, 0, 1.75 + 0.18 * on, pro); giraH(o, 2, 0, 0, 0.85 + 0.35 * on, pro); }      // en la bici: una mano al manillar y la otra al aire
    else {
      giraH(o, 1, -0.15, 0, 0.95, tapa); giraH(o, 2, -0.55, 0, 1.75, tapa); giraH(o, 3, 0.15, 0, 1.2, tapa); giraH(o, 4, 0.55, 0, 1.6, tapa);
      giraH(o, 1, 0.42, 0, 0.42, mira); giraH(o, 2, 0.1, 0, 0.75 + 0.1 * len, mira); giraH(o, 3, -0.42, 0, 0.42, mira); giraH(o, 4, -0.1, 0, 0.75 - 0.1 * len, mira);
      if (r.k === 0) { giraH(o, 3, -0.45, 0, 2.05 + 0.12 * on, pro); giraH(o, 4, 0, 0, 0.75 + 0.42 * on, pro); giraH(o, 1, 0.45, 0, 0.25, pro); giraH(o, 2, 0, 0, 0.9, pro); }      // brazo en alto
      else if (r.k === 1) { giraH(o, 1, 0.75, 0, 0.75 + 0.13 * len, pro); giraH(o, 2, 0.35, 0, 0.95 + 0.2 * len, pro); giraH(o, 3, -0.75, 0, 0.75 + 0.13 * len, pro); giraH(o, 4, -0.35, 0, 0.95 + 0.2 * len, pro); }      // las dos manos abiertas
      else { giraH(o, 3, -0.2, 0, 1.42 + 0.06 * on, pro); giraH(o, 4, 0, 0, 0.12 + 0.16 * on, pro); giraH(o, 1, 0.5, 0, -0.1, pro); giraH(o, 2, -1.1, 0, 0.9, pro); }      // señala, con la otra mano en la cadera
      if (H[11]) { H[11].quaternion.multiply(_q.setFromEuler(_e.set(0, 0, 0.16 * tapa - 0.16 * mira - 0.05 * pro))); }
    }
    if (o.cab) { const d = lim(vuelta(Math.atan2(r.cy - r.y, r.cx - r.x) - h), -1.15, 1.15) * pulso(t, 0.7, 1.1, 5.0, 5.5) * (1 - mira); o.cab.rotation.y += d; o.cab.rotation.z += -0.55 * mira - 0.28 * tapa + (r.k === 1 ? 0.05 * len * pro : 0); if (!o.bici) o.cab.rotation.y += 0.16 * Math.sin(t * 9) * pro * (r.k === 1 ? 1 : 0); }
  }
  function toma(c, bici) {
    let o = figs.find(f => f.id === c.id); if (o) return o; const L = figs.filter(f => f.bici === bici && (bici || f.modelo === c.modelo)); o = L.find(f => f.id == null) || L.filter(f => { const r = regs.get(f.id); return !r || r.t > REACCION; }).sort((a, b) => a.n - b.n)[0]; if (!o) return null;
    const v = o.id != null && regs.get(o.id); if (v) sueltaP(v); o.id = c.id; o.x = null; o.fase0 = 0; if (!bici) { const u = o.uTinte.value.set(c.color ?? 0x52606b), g = u.r * 0.3 + u.g * 0.59 + u.b * 0.11; u.lerp(gris.setRGB(g, g, g), 0.22).multiplyScalar(0.86); } return o;
  }
  const sueltaP = r => { if (r.p) { if (r.p.figura === 'mojado') r.p.figura = undefined; if (r.p.guion === r.guion) r.p.guion = null; } r.seco = true; };
  // lo llama el tráfico (o la repetición) en vez de dibujar a la persona de siempre
  function figura(c, x, y, h, z, cab, on, dt) {
    const bici = c.tipo === 'bici', r = regs.get(c.id), o = r && toma(c, bici); if (!o) { c.figura = undefined; return; } const d = o.x == null ? 0 : (x - o.x) * Math.cos(h) + (y - o.y) * Math.sin(h), de = o.x == null ? 0 : hyp(x - o.x, y - o.y); if (Math.abs(d) < 2) o.av += d; o.x = x; o.y = y; o.n = nCuadro; o.grupo.visible = true; o.grupo.position.set(x, z, -y); o.grupo.rotation.set(0, h, bici ? cab || 0 : 0); o.grupo.scale.setScalar(bici ? 1 : c.k || 1);
    o.vel = (o.vel || 0) + (Math.min(2.2, dt > 0 ? de / dt : 0) - (o.vel || 0)) * Math.min(1, dt * 9); o.v.ponRuedas(o.av, 0, bici ? c.v || 0 : o.vel < 0.03 ? 0 : o.vel); const t = rep != null ? rep - r.T : r.t; r.x = x; r.y = y; gesto(o, r, t, h); o.uMoja.value = t < 0 ? 0 : ss(0, 0.35, t) * (1 - ss(SECA * 0.35, SECA, t));
  }
  // paso atrás hacia dentro de la acera, vuelta hacia el coche y espera; después sigue su camino
  function reacciona(p, r) {
    let mx = 0, my = 0, best = -9; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, D = suelo.dist(p.x + Math.cos(a) * 0.6, p.y + Math.sin(a) * 0.6); if (!D.hay || D.edificio < 0.4 || D.acera > -0.1 && !D.plaza) continue; const v = D.calzada; if (v > best && !tr().choca?.(p.x + Math.cos(a) * 0.6, p.y + Math.sin(a) * 0.6, a, 0.3, 0.3)) { best = v; mx = Math.cos(a); my = Math.sin(a); } }
    if (suelo.dist(p.x, p.y).calzada > 1.9) mx = my = 0; const x0 = p.x, y0 = p.y; r.guion = p.guion = (q, dt) => { r.tg += dt; const t = r.tg, k = ss(0.12, 0.85, t) * 0.55; if (t > REACCION) { q.guion = null; return; } q.x = x0 + mx * k; q.y = y0 + my * k; q.v = 0; if (t > 0.45 && t < 4.9) q.h += lim(vuelta(Math.atan2(r.cy - q.y, r.cx - q.x) - q.h) * 6, -3.4, 3.4) * dt; };
  }
  function cae(p, mio, c, bici) {
    const v = regs.get(p.id); if (v && !v.seco && v.t < REACCION + 6) { return false; } const r = { id: p.id, p, T: tr().T, t: 0, tg: 0, k: p.id % 3, cx: c.x, cy: c.y, x: p.x, y: p.y, c, mio, bici }; regs.set(p.id, r); if (regs.size > 60) regs.delete(regs.keys().next().value);
    if (!p.figura && (bici || GENTE.includes(p.modelo)) && toma(p, bici)) p.figura = 'mojado'; if (!bici && !p.guion && p.est !== 2) reacciona(p, r); return true;
  }

  // ---------- avisos: uno por incidente, y también lo bien hecho ----------
  let inc = null, tBien = -99, vio = null, nFicha = 0; const cuenta = { salpicados: 0, bien: 0, abanicos: 0, ajenos: 0 };
  function ficha(r, t, nota, yo, v, kmh, sep) { const V = val(); if (!V) return null; const q = { id: 'charco' + ++nFicha, fam: null, t, x: yo.x, y: yo.y, r, nota, duda: null, tPista: v.T0, tDec: v.tD, t0: v.T0, t1: tr().T, pista: 'El charco pegado al bordillo y la gente al lado.', vale: ['Aflojar antes del charco hasta que apenas levante agua.', 'Pasar más separado del bordillo si el carril lo permite.', 'Esperar un momento a que se aparten.'], ref: [['RGC 46.1.g', 'Moderar la velocidad donde se pueda salpicar a otros.', BOE]], codigos: [], medidas: { segundosDeAviso: v.tD != null ? +(v.tD - v.T0).toFixed(1) : null, separacionMinima: +sep.toFixed(1), velocidadAlPasar: kmh, frenadaMaxima: 0, otrosFrenaron: 0, parado: 0 } }; V.hechas.unshift(q); if (V.hechas.length > 60) V.hechas.pop(); V.alAcabar?.(q); return q; }
  function aviso(bici, yo, sep) {
    if (yo.piloto) return;      // conduce el programa: no se riñe a nadie
    const kmh = Math.round(yo.v * 3.6), t = tr().T, v = vio || { T0: +(t - 1).toFixed(1), tD: null }; vio = null; if (inc && T - inc.u < 5) { inc.u = T; inc.n++; if (inc.q) inc.q.nota = inc.f.nota = `Salpicaste a ${inc.n} personas al pasar por un charco a ${inc.kmh} km/h.`; if (inc.f) inc.f.med.personas = inc.n; cuenta.salpicados++; return; }
    cuenta.salpicados++; const nota = `Salpicaste a ${bici ? 'un ciclista' : 'un peatón'} al pasar por un charco a ${kmh} km/h.`; di(`Has salpicado a ${bici ? 'un ciclista' : 'un peatón'}`, 'Con charcos y gente cerca, pasa más despacio.', 4.5); const V = val(), f = { que: 'salpica', t: 'Salpicó a alguien al pisar un charco', T: +t.toFixed(1), x: +yo.x.toFixed(1), y: +yo.y.toFixed(1), nota, ref: ['RGC 46.1.g', BOE], seguro: true, med: { kmh, personas: 1 } };
    if (V) { V.faltas.unshift(f); if (V.faltas.length > 900) V.faltas.pop(); V.alFaltar?.(f); } inc = { u: T, n: 1, kmh, f, q: ficha('mejor', 'Charco con gente al lado', nota, yo, v, kmh, sep) };
  }
  let tMira = 0; function mira(dt, yo) {      // ¿viene un charco con alguien al lado? Se apunta a qué velocidad se llega y cómo se pasa
    const c = Math.cos(yo.h), s = Math.sin(yo.h), kmh = yo.v * 3.6;
    if (vio) { vio.max = Math.max(vio.max, kmh); if (vio.tD == null && kmh < vio.max - 4) vio.tD = tr().T; const a = (vio.x - yo.x) * c + (vio.y - yo.y) * s - yo.L / 2, l = Math.abs(-(vio.x - yo.x) * s + (vio.y - yo.y) * c); if (a < 0.4) { if (l < 2.2 && vio.max >= 25 && kmh <= 18 && kmh > 1 && T - tBien > 30 && !(inc && T - inc.u < 8)) { tBien = T; cuenta.bien++; di('Bien', 'Has pasado despacio por el charco.', 2.2); ficha('bien', 'Charco con gente al lado', `Bajaste de ${Math.round(vio.max)} a ${Math.round(kmh)} km/h antes del charco y no mojaste a nadie.`, yo, vio, Math.round(kmh), Math.max(0, hyp(vio.px - vio.x, vio.py - vio.y))); } vio = null; } else if (T - vio.t > 20 || l > 6) vio = null; return; }
    if ((tMira -= dt) > 0 || kmh < 22) return; tMira = 0.15; const P = cerca(yo.x + c * 16, yo.y + s * 16, 20); if (!P.length) return;
    for (let a = yo.L / 2 + 4; a < 30; a += 1.2) for (const w of [-0.75, 0.75]) { const x = yo.x + c * a - s * w, y = yo.y + s * a + c * w; if (hondo(x, y) < 0.35) continue; const g = P.find(p => hyp(p.x - x, p.y - y) < 3); if (g) { vio = { x, y, t: T, max: kmh, T0: tr().T, tD: null, px: g.x, py: g.y }; return; } }
  }
  const cerca = (x, y, r) => { const L = []; for (const p of tr().gente) if (Math.abs(p.x - x) < r && Math.abs(p.y - y) < r) L.push(p); for (const c of tr().coches) if (c.tipo === 'bici' && c.figura !== 'yo' && Math.abs(c.x - x) < r && Math.abs(c.y - y) < r) L.push(c); return L; };

  // se apartan del bordillo si junto a ellos hay charco y viene alguien deprisa
  let tAp = 0; const aparta = new Map(); function seApartan(dt, yo, C) {
    for (const [p, a] of aparta) { a.t -= dt; const m = a.t > 0 ? a.meta : a.lat0; p.lat += lim(m - p.lat, -0.7 * dt, 0.7 * dt); if (a.t <= 0 && Math.abs(p.lat - a.lat0) < 0.01) { p.lat = a.lat0; aparta.delete(p); } }
    if ((tAp -= dt) > 0) return; tAp = 0.25; const Q = []; if (yo.propio && yo.v > 7) Q.push(yo); for (const c of C) if (c.v > 7 && !dosRuedas(c.tipo) && hyp(c.x - cam.position.x, c.y + cam.position.z) < 60) Q.push(c); if (!Q.length) return;
    for (const p of tr().gente) { if (p.est !== 0 || p.guion || p.figura || aparta.has(p) || Math.abs(p.x - cam.position.x) > 60 || Math.abs(p.y + cam.position.z) > 60) continue; const D0 = suelo.dist(p.x, p.y).calzada; if (!(D0 > 0 && D0 < 2)) continue;
      if (!Q.some(c => { const cc = Math.cos(c.h), s = Math.sin(c.h), a = (p.x - c.x) * cc + (p.y - c.y) * s, l = Math.abs(-(p.x - c.x) * s + (p.y - c.y) * cc); return a > 4 && a < c.v * 2.6 && l < 5; })) continue;
      let ch = 0; const dx = Math.cos(p.h), dy = Math.sin(p.h); let gx = 0, gy = 0, b = D0; for (const l of [1, -1]) { const v = suelo.dist(p.x - dy * l, p.y + dx * l).calzada; if (v < b) { b = v; gx = -dy * l; gy = dx * l; } } if (!gx && !gy) continue; for (const a of [-0.8, 0.6, 2]) for (const f of [0.35, 0.9]) ch = Math.max(ch, hondo(p.x + gx * (D0 + f) + dx * a, p.y + gy * (D0 + f) + dy * a)); if (ch < 0.35) continue;
      const lado = gx * dy - gy * dx > 0 ? -1 : 1, D = suelo.dist(p.x - gx * 0.75, p.y - gy * 0.75); if (D.edificio < 0.35 || D.acera > -0.15) continue; aparta.set(p, { t: 3.5, lat0: p.lat, meta: p.lat + lado * 0.7 }); }
  }

  // ---------- ruedas ----------
  const huella = new WeakMap(), RUE = [[1, 1], [1, -1], [-1, 1], [-1, -1]]; let tSon = 0;
  function ruedas(dt, c, mio, yo) {
    const v = Math.abs(c.v || 0), kmh = v * 3.6; if (kmh < LENTO || c.v < 0) return 0; const dos = dosRuedas(c.tipo), gr = grande(c.tipo), k = c.ref || c, cc = Math.cos(c.h), s = Math.sin(c.h), L = c.L || 4.3, W = c.W || 1.8, paso = mio ? 0.17 : 0.34; let h = huella.get(k); if (!h) huella.set(k, h = { d: 0, m: 0 }); const av = v * dt; h.d += av; if (h.d < paso) return 0; const n = Math.min(4, Math.floor(h.d / paso)); h.d -= n * paso; if (h.d > paso) h.d = 0;
    let f = 0; const F = lim((kmh - LENTO) / 36, 0, 1.35) * (gr ? 1.2 : dos ? 0.5 : 1);
    for (const [a, l] of dos ? [[1, 0]] : mio ? RUE : RUE.slice(0, 2)) for (let i = 0; i < n; i++) {
      const lx = a * (L / 2 - (gr ? 2.4 : dos ? 0.35 : 0.85)) - i * paso, ly = l * (W / 2 - 0.12), x = c.x + cc * lx - s * ly, y = c.y + s * lx + cc * ly, q = hondo(x, y); if (q < 0.12) continue; const fu = F * (0.35 + 0.65 * q) * (a < 0 ? 0.55 : 1); f = Math.max(f, fu); cuenta[mio ? 'abanicos' : 'ajenos']++;
      if (dos) { abanico(x, y, c.h, v, 1, fu * 0.7, false); abanico(x, y, c.h, v, -1, fu * 0.7, false); } else abanico(x, y, c.h, v, l, fu, mio ? a > 0 : i % 2 === 0);
      if (a < 0 || fu < 0.07 || rep != null) continue; const R2 = Math.min(3.6, 0.55 + fu * 2.7);      // hasta dónde llega el agua, de lado
      for (const p of h.g || (h.g = cerca(c.x, c.y, 9))) { if (p === c || p.figura === 'yo') continue; const dx = p.x - x, dy = p.y - y, ad = dx * cc + dy * s, la = -dx * s + dy * cc; if (ad < -1.0 || ad > 1.8 || (l ? la * l : Math.abs(la)) < 0.15 || Math.abs(la) > R2) continue;
        let tapa = false; for (const w of [0.45, 0.75]) { const z = tr().choca(x + dx * w, y + dy * w, 0, 0.2, 0.2); if (z && z.con !== 'persona' && z.id !== p.id && z.id !== c.id) tapa = true; } if (tapa) continue; if (cae(p, mio, c, p.tipo === 'bici') && mio) aviso(p.tipo === 'bici', yo, Math.abs(la)); }
      if (!mio && yo.propio && fu > 0.3) { const dx = yo.x - x, dy = yo.y - y, ad = dx * cc + dy * s, la = -dx * s + dy * cc; if (la * l > 0.6 && la * l < R2 + 1.6 && ad > -3 && ad < 5) cortina = Math.min(1, cortina + 0.4 * fu); }
    }
    h.g = null; return f;
  }

  const C = {
    hondo, figura, get cortina() { return cortina; }, get regs() { return regs; }, cuenta, agua,
    async prepara(compila) {
      if (nivel > 0) for (let k = 0; k < (nivel >= 2 ? 2 : 1); k++) for (const m of GENTE) await hazFigura('peaton', m.slice(2), 0x37455a); if (nivel >= 2) await hazFigura('ciclista', null, 0x7a3b3b);
      agua.visible = true; geo.instanceCount = 1; for (const o of figs) { o.grupo.visible = true; o.grupo.position.set(cam.position.x, -80, cam.position.z); } for (const g of [agua, G]) await compila?.(g); agua.visible = false; for (const o of figs) o.grupo.visible = false; listo = true;
    },
    paso(dt, o) {
      if (!listo || !tr()) return; nCuadro++; dt = lim(dt, 0, 0.1); T += dt; rep = o.rep ?? null; const h = hum(), yo = { piloto: !!o.piloto, propio: o.propio && !dosRuedas(o.tipo), x: o.x, y: o.y, h: o.h, v: o.v, L: o.L || 4.3, W: o.W || 1.8 }, cx = cam.position.x, cy = -cam.position.z;
      if (h > 0.26 && dt > 0) {
        if (o.propio) { const f = ruedas(dt, { ref: C, x: o.x, y: o.y, h: o.h, v: o.v, L: yo.L, W: yo.W, tipo: o.tipo }, true, { ...yo, propio: true }); if (f > 0.1 && T > tSon) { tSon = T + 0.22 - 0.08 * f; suena('charco', { v: Math.min(0.55, 0.14 + 0.42 * f) }); } }
        for (const c of o.coches || []) { if (c.v < 4 || c.figura === 'yo' || (c.x - cx) ** 2 + (c.y - cy) ** 2 > (nivel >= 2 ? 6400 : 2500)) continue; const f = ruedas(dt, c, false, yo); if (f > 0.25 && T - (c.tCh || -9) > 0.5) { c.tCh = T; suena('charco', { x: c.x, y: c.y, z: 0.3, v: 0.35 + 0.5 * f }); } }
        if (rep == null) { if (yo.propio && !yo.piloto && o.v > 0) mira(dt, yo); seApartan(dt, yo, o.coches || []); }
      }
      cortina = Math.max(0, cortina - dt * (0.35 + 0.55 * cortina)); suelo.cortina = cortina;
      for (const [id, r] of regs) { if (rep != null) continue; r.t += dt; const c = r.mio ? o : r.c; if (r.t < 4 && c && c.x != null && hyp(c.x - r.x, c.y - r.y) < 60) { r.cx = c.x; r.cy = c.y; } if (r.t > SECA && !r.seco) sueltaP(r); }
      if (rep != null) for (const g of [o.gente || [], o.coches || []]) for (const q of g) { const r = regs.get(q.id); if (!r || q.figura && q.figura !== 'mojado') continue; q.figura = rep >= r.T && rep < r.T + SECA ? 'mojado' : undefined; }
      for (const f of figs) if (f.grupo.visible && f.n < nCuadro - 1) { f.grupo.visible = false; f.x = null; if (rep == null && f.n < nCuadro - 120) f.id = null; }
      if (sucio) { for (const k of ['aO', 'aV', 'aS']) geo.attributes[k].needsUpdate = true; sucio = false; } U.uT.value = T; agua.visible = T < hay; geo.instanceCount = agua.visible ? N : 0;
      if (agua.visible) { const F = scene.fog.color; U.uCol.value.copy(F).multiplyScalar(0.86).addScalar(0.03); U.uBri.value.copy(F).multiplyScalar(1.35).addScalar(0.09); { const no = Math.max(0, 1 - (F.r + F.g + F.b) * 5); const c = U.uCol.value, b = U.uBri.value; c.r += 0.07 * no; c.g += 0.055 * no; c.b += 0.037 * no; b.r += 0.30 * no; b.g += 0.25 * no; b.b += 0.18 * no; } if (o.dentro && o.grupo) { U.uCoche.value.copy(o.grupo.matrixWorld).invert(); U.uMed.value.set(yo.L / 2, 1.5, yo.W / 2 + 0.02); } else U.uMed.value.set(0, 0, 0); }
    },
    datos: () => ({ cuenta: { ...cuenta }, cortina: +cortina.toFixed(2), mojados: [...regs.values()].filter(r => !r.seco).map(r => ({ id: r.id, t: +r.t.toFixed(1), figura: r.p.figura, mio: r.mio })), figuras: figs.length, seApartan: aparta.size, vio: !!vio }),
  };
  return C;
}

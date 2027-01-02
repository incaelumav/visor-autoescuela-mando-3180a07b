// cabina.js — el puesto de conducción en «Dénia libre»: ojos en su sitio, volante que gira con sus manos, palancas, cuadro que se lee y retrovisores que reflejan la ciudad de verdad.
//   const cab = creaCabina({ THREE, renderer, scene, cam, amb, nivel });
//   await cab.prepara(v)         con tiempo, antes de entrar (al crear el vehículo): lo monta todo y compila los sombreadores. Sin esto, la primera vez habría un parón
//   cab.pon(v, dentro)           v: lo que devuelve creaVehiculo (v.tipo, v.clave, v.ojo, v.espejos). Cambia también v.ponInterior. cab.pon(null) al bajarse
//   cab.paso(dt, e)              en cada imagen, con el vehículo y la cámara ya en su sitio y ANTES de amb.pinta(). Sin nadie dentro no hace nada
//      e: { v (m/s), a (m/s²), dir (giro de las ruedas en rad, + izquierda: J.dir), volante (rad, si ya se sabe), izq, der, emerg, freno, atras, lluvia, noche (0…1), pos, cruce, mirada }
//   cab.ponEspejos(n)            0 apagados · 1 a ratos (móvil, calidad baja) · 2 uno por imagen. De fábrica, según «nivel»
//   cab.muestra(si)              esconde o enseña manos, volante y cuadro (para una vista limpia)
//   cab.datos() · cab.libera()
// Los espejos: la óptica es la de ../retrovisor.js (cristal curvo de verdad, sin invertir). Aquí se pintan por turnos, uno por imagen, pequeños, sin sombras nuevas y hasta 420 m; entre turno y
// turno la imagen va pegada al vehículo. Coordenadas del vehículo: delante +X, arriba +Y, izquierda −Z.
import { creaRetrovisores, reflejaEn } from '../retrovisor.js?v=af1db97ff3';
import { creaCuadro, perfilDe } from '../cuadro.js?v=af1db97ff3';
import { marco } from '../salpicaderos.js?v=af1db97ff3';
import { VISION } from '../sim.js?v=af1db97ff3';
import { creaCaja } from './sonido.js?v=d722a7b168';
const RAD = Math.PI / 180, PI = Math.PI, lim = (x, a, b) => Math.max(a, Math.min(b, x)), suave = t => t * t * (3 - 2 * t);
const RELACION = 14.5;      // vueltas del volante por cada una de las ruedas
// c: centro del aro · r: radio · incl: cuánto se tumba (rad) · ojo: ojos en su sitio, con el asiento donde lo trae el modelo (el de fábrica quedaba a un palmo del volante)
const VOLANTES = { qashqai: { c: [0.372, 0.968, -0.37], r: 0.186, incl: 0.33, ojo: [-0.10, 1.29, -0.37] }, furgon: { c: [1.76, 1.24, -0.45], r: 0.2, incl: 38 * RAD, ojo: [1.24, 1.56, -0.45] }, man_tgx: { c: [2.555, 2.095, -0.62], r: 0.22, incl: 37 * RAD, ojo: [2.08, 2.55, -0.62] }, turismo: { c: [0.62, 0.85, -0.37], r: 0.175, incl: 24 * RAD } };

// ---------- el cristal del espejo: el sombreador de retrovisor.js, sin lo que aquí no hace falta ----------
const VERT = 'attribute float borde; varying vec3 vP; varying float vB; uniform float uBorde; void main() { vec4 p = modelMatrix * vec4( position, 1.0 ); vP = p.xyz; vB = mix( 1.0, borde, uBorde ); gl_Position = projectionMatrix * viewMatrix * p; }';
const FRAG = `uniform sampler2D map; uniform mat4 uVP; uniform vec3 uC, uE1, uE2, uN0, uT1, uT2, uOjo, uTinte; uniform float uCur, uK, uU, uLado, uLinea; uniform vec2 uPx; varying vec3 vP; varying float vB;
  void main() {
    vec3 d = vP - uC; float u = dot( d, uE1 ), v = dot( d, uE2 ), t = max( 0.0, u * uLado - uU ); vec3 I = normalize( vP - uOjo ), N = normalize( uN0 + uT1 * ( u * uCur + uLado * uK * t * t ) + uT2 * ( v * uCur ) ), D = reflect( I, N );
    vec4 q = uVP * vec4( vP + D * 20.0, 1.0 ); vec2 s = q.xy / max( q.w, 1e-3 ) * 0.5 + 0.5, k = clamp( s, 0.003, 0.997 ); float f = q.w <= 0.0 ? 1.0 : smoothstep( 0.0, 0.06, max( abs( s.x - k.x ), abs( s.y - k.y ) ) );
    vec3 c = texture2D( map, k ).rgb * mix( 1.0, 0.5, f ) * uTinte;
    if ( uLinea > 0.0 ) { float a = u * uLado - uU, g = max( fwidth( a ), 1e-6 ); c *= 1.0 - 0.55 * ( 1.0 - smoothstep( 0.0004, 0.0004 + g, abs( a ) ) ); }
    c *= mix( 0.32, 1.0, smoothstep( 0.0, 0.7, vB ) ); c += vec3( 0.02, 0.024, 0.026 ) * ( 1.0 - smoothstep( 0.25, 0.9, vB ) ); gl_FragColor = vec4( c, 1.0 );
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

// ---------- la mano ---------- cogida al aro: x hacia fuera del volante, y siguiendo el aro (hacia el pulgar), z hacia quien conduce. Una sola superficie, sacada de una suma de formas redondas
function hazMano(THREE) {
  const S = [], tubo = (a, b, r0, r1 = r0) => S.push([a, b, r0, r1]), DE = [[0.031, 0.0088, 0], [0.0105, 0.0094, 0.003], [-0.0105, 0.0091, 0.002], [-0.030, 0.0078, -0.003]];
  for (const [y, r, l] of DE) { const a = [0.031, y * 0.95, -0.010 - l * 0.4], b = [0.0165, y, -0.0305 - l], d = [-0.0125, y * 0.97, -0.0285 - l], e = [-0.0265, y * 0.93, -0.0075 - l]; tubo(a, b, r * 1.12, r * 1.05); tubo(b, d, r * 1.05, r * 0.98); tubo(d, e, r * 0.98, r * 0.86); }
  tubo([0.031, 0.027, -0.010], [0.034, 0.020, 0.040], 0.0125, 0.0145); tubo([0.034, 0.009, -0.011], [0.040, 0.004, 0.046], 0.0130, 0.0165); tubo([0.034, -0.010, -0.011], [0.042, -0.012, 0.046], 0.0128, 0.0160); tubo([0.031, -0.028, -0.011], [0.040, -0.024, 0.040], 0.0115, 0.0140);      // el dorso
  tubo([0.030, 0.014, 0.036], [0.017, 0.033, 0.030], 0.0165, 0.0125); tubo([0.017, 0.033, 0.030], [0.0045, 0.054, 0.0265], 0.0118, 0.0102); tubo([0.0045, 0.054, 0.0265], [-0.0035, 0.075, 0.0205], 0.0100, 0.0082);      // el pulgar, apoyado en el aro
  tubo([0.041, -0.006, 0.048], [0.052, -0.022, 0.078], 0.0195, 0.0225); tubo([0.052, -0.022, 0.078], [0.058, -0.032, 0.112], 0.0225, 0.0240);      // la muñeca
  const k = 0.0042, campo = (x, y, z) => { let s = 0; for (const [a, b, r0, r1] of S) { const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], px = x - a[0], py = y - a[1], pz = z - a[2], t = lim((px * ux + py * uy + pz * uz) / (ux * ux + uy * uy + uz * uz), 0, 1), dx = px - ux * t, dy = py - uy * t, dz = pz - uz * t, d = Math.sqrt(dx * dx + dy * dy + dz * dz) - r0 - (r1 - r0) * t; if (d < 0.03) s += Math.exp(-d / k); } return s > 0 ? -k * Math.log(s) : 0.03; };
  const h = 0.0031, o = [-0.042, -0.062, -0.050], n = [42, 50, 50], F = new Float32Array(n[0] * n[1] * n[2]), id = new Int32Array(F.length).fill(-1), at = (i, j, l) => (l * n[1] + j) * n[0] + i; for (let l = 0; l < n[2]; l++) for (let j = 0; j < n[1]; j++) for (let i = 0; i < n[0]; i++) F[at(i, j, l)] = campo(o[0] + i * h, o[1] + j * h, o[2] + l * h);
  const P = [], I = [], E = [[0, 1, 0, 0], [0, 0, 1, 0], [0, 0, 0, 1]];
  for (let l = 0; l < n[2] - 1; l++) for (let j = 0; j < n[1] - 1; j++) for (let i = 0; i < n[0] - 1; i++) {      // un punto por celda que corta la superficie
    let c = 0, x = 0, y = 0, z = 0; const q = (a, b, d) => F[at(i + a, j + b, l + d)], une = (a, b, d, e, f, g) => { const v0 = q(a, b, d), v1 = q(e, f, g); if (v0 < 0 === v1 < 0) return; const t = v0 / (v0 - v1); x += a + (e - a) * t; y += b + (f - b) * t; z += d + (g - d) * t; c++; };
    for (const a of [0, 1]) for (const b of [0, 1]) { une(0, a, b, 1, a, b); une(a, 0, b, a, 1, b); une(a, b, 0, a, b, 1); } if (c) { id[at(i, j, l)] = P.length / 3; P.push(o[0] + (i + x / c) * h, o[1] + (j + y / c) * h, o[2] + (l + z / c) * h); } }
  for (let l = 1; l < n[2] - 1; l++) for (let j = 1; j < n[1] - 1; j++) for (let i = 1; i < n[0] - 1; i++) for (let e = 0; e < 3; e++) { const [, dx, dy, dz] = E[e], v0 = F[at(i, j, l)], v1 = F[at(i + dx, j + dy, l + dz)]; if (v0 < 0 === v1 < 0) continue; const [u, w] = [[[0, 1, 0], [0, 0, 1]], [[0, 0, 1], [1, 0, 0]], [[1, 0, 0], [0, 1, 0]]][e], p = (a, b) => id[at(i - u[0] * a - w[0] * b, j - u[1] * a - w[1] * b, l - u[2] * a - w[2] * b)], q = [p(1, 1), p(0, 1), p(0, 0), p(1, 0)]; if (q.some(x => x < 0)) continue; v0 < 0 ? I.push(q[0], q[1], q[2], q[0], q[2], q[3]) : I.push(q[0], q[2], q[1], q[0], q[3], q[2]); }
  const N = new Float32Array(P.length), C = new Float32Array(P.length), e = 0.0012; for (let i = 0; i < P.length; i += 3) { const [x, y, z] = [P[i], P[i + 1], P[i + 2]], a = campo(x + e, y, z) - campo(x - e, y, z), b = campo(x, y + e, z) - campo(x, y - e, z), d = campo(x, y, z + e) - campo(x, y, z - e), l = Math.hypot(a, b, d) || 1; N[i] = a / l; N[i + 1] = b / l; N[i + 2] = d / l; const nudo = Math.exp(-(((z + 0.012) / 0.012) ** 2)) * (x > 0.02 ? 1 : 0), punta = lim((-0.012 - x) / 0.012, 0, 1), m = 0.94 + 0.09 * Math.sin(x * 310) * Math.sin(y * 260 + z * 190), r = 0.12 * nudo + 0.10 * punta; C[i] = 0.62 * m * (1 + r * 0.25); C[i + 1] = 0.375 * m * (1 - r); C[i + 2] = 0.27 * m * (1 - r * 1.1); }
  const mk = s => { const g = new THREE.BufferGeometry(), p = Float32Array.from(P), q = Float32Array.from(N), ix = s < 0 ? I.map((_, i) => I[i % 3 === 1 ? i + 1 : i % 3 === 2 ? i - 1 : i]) : I; if (s < 0) for (let i = 0; i < p.length; i += 3) { p[i] = -p[i]; q[i] = -q[i]; } g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(q, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setIndex(ix); return g; };
  return { izq: mk(-1), der: mk(1) };
}
const MUNECA = [0.058, -0.032, 0.112];

export function creaCabina({ THREE, renderer, scene, cam, amb, nivel = 2 }) {
  const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), hechos = new Map(), cont = document.createElement('div'), retro = creaRetrovisores({ renderer, scene, alTocar() {}, contenedor: cont, nombres: {} });
  const cuadro = creaCuadro({ THREE }), camE = new THREE.PerspectiveCamera(20, 2, 0.4, 420); camE.userData.espejo = true; let puesto = null, dentro = false, ve = true, turno = 0, nEsp = nivel >= 2 ? 2 : nivel === 1 ? 1 : 0, vez = 0, T = 0, manoG = null, msEsp = 0, nPint = 0, llam = 0;
  const M = new THREE.Matrix4(), M2 = new THREE.Matrix4(), M3 = new THREE.Matrix4(), D = V3(), P = V3(), W = V3(), eye = V3(), ojoM = V3(), fr = new THREE.Frustum(), esf = new THREE.Sphere(), A1 = V3(), A2 = V3(), Z1 = V3(0, 0, 1);

  // ---------- piezas propias: aro, radios, palancas y brazos ----------
  const cuero = new THREE.MeshStandardMaterial({ color: 0x2b2c30, roughness: 0.6 }), plast = new THREE.MeshStandardMaterial({ color: 0x232428, roughness: 0.52 }), mate = new THREE.MeshStandardMaterial({ color: 0x34363b, roughness: 0.75 }), cromo = new THREE.MeshStandardMaterial({ color: 0x4b4e53, roughness: 0.46, metalness: 0.7 }), piel = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.58 }), tela = new THREE.MeshStandardMaterial({ color: 0x2c3e57, roughness: 0.93 }), claro = new THREE.MeshStandardMaterial({ color: 0xb9bec4, roughness: 0.6, emissive: 0x9fb0c4, emissiveIntensity: 0 });
  const malla = (g, m, p) => { const o = new THREE.Mesh(g, m); o.raycast = () => {}; o.receiveShadow = true; if (p) p.add(o); return o; }, forma = pts => { const s = new THREE.Shape(); pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); s.closePath(); return s; };
  const redondo = (w, h, r) => { const s = new THREE.Shape(), a = w / 2, b = h / 2; s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.quadraticCurveTo(a, -b, a, -b + r); s.lineTo(a, b - r); s.quadraticCurveTo(a, b, a - r, b); s.lineTo(-a + r, b); s.quadraticCurveTo(-a, b, -a, b - r); s.lineTo(-a, -b + r); s.quadraticCurveTo(-a, -b, -a + r, -b); return s; };
  const saca = (s, d, b = 0.003) => new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 3, curveSegments: 10 });
  function hazVolante(r) {      // plano XY mirando a +Z (hacia quien conduce)
    const g = new THREE.Group(), aro = new THREE.TorusGeometry(r, 0.0148, 18, 96), p = aro.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), a = Math.atan2(y, x), l = Math.hypot(x, y), gr = 1 + 0.16 * (Math.exp(-(((Math.abs(a) - 0.35) / 0.2) ** 2)) + Math.exp(-(((PI - Math.abs(a) - 0.35) / 0.2) ** 2))), d = (l - r) * gr, k = (r + d) / l; p.setXYZ(i, x * k, y * k, p.getZ(i) * gr * 1.08); } aro.computeVertexNormals(); g.add(malla(aro, cuero));
    const co = malla(new THREE.TorusGeometry(r - 0.0135, 0.0011, 6, 96), mate); co.position.z = 0.0075; g.add(co);      // la costura
    for (const s of [-1, 1]) { const b = malla(saca(forma([[s * r * 0.34, 0.034], [s * r * 0.96, 0.026], [s * r * 0.96, -0.020], [s * r * 0.34, -0.046]].slice()[s > 0 ? 'reverse' : 'slice']()), 0.012), plast, g); b.position.z = -0.020; const c = malla(saca(redondo(r * 0.36, 0.040, 0.012), 0.004, 0.002), mate, g); c.position.set(s * r * 0.60, 0.001, -0.004); for (const [dx, dy, w, h] of [[-0.021, 0, 0.013, 0.017], [0, 0.010, 0.017, 0.009], [0, -0.010, 0.017, 0.009], [0.021, 0, 0.013, 0.017]]) { const t = malla(saca(redondo(w, h, 0.003), 0.0015, 0.0006), plast, g); t.position.set(s * r * 0.60 + dx, 0.001 + dy, 0.0035); const q = malla(new THREE.CircleGeometry(0.0021, 12), claro, g); q.position.set(s * r * 0.60 + dx, 0.001 + dy, 0.0058); } }
    { const b = malla(saca(forma([[-0.030, -r * 0.30], [-0.044, -r * 0.965], [0.044, -r * 0.965], [0.030, -r * 0.30]]), 0.010), plast, g); b.position.z = -0.020; const i = malla(saca(forma([[-0.018, -r * 0.42], [-0.028, -r * 0.92], [0.028, -r * 0.92], [0.018, -r * 0.42]]), 0.003, 0.0015), cromo, g); i.position.z = -0.0085; }
    const cen = new THREE.SphereGeometry(1, 40, 22, 0, PI * 2, 0, PI / 2).rotateX(PI / 2), q = cen.attributes.position; for (let i = 0; i < q.count; i++) { const x = q.getX(i), y = q.getY(i), e = 1.10 - 0.10 * Math.abs(Math.sin(2 * Math.atan2(y, x))), t = y < 0 ? 0.86 : 1; q.setXYZ(i, x * r * 0.40 * e * (1 - 0.10 * Math.max(0, -y)), y * r * 0.36 * e * t, q.getZ(i) ** 0.45 * 0.021); } cen.computeVertexNormals(); const h = malla(cen, mate, g); h.position.set(0, -0.006, -0.010); { const b = malla(new THREE.CylinderGeometry(r * 0.34, r * 0.28, 0.05, 32).rotateX(PI / 2), plast, g); b.position.set(0, -0.006, -0.034); }
    g.name = 'volante'; return g;
  }
  function hazPalanca(s) { const g = new THREE.Group(), L = 0.150, t = malla(new THREE.CylinderGeometry(0.0062, 0.0085, L, 16).rotateZ(-s * PI / 2), plast, g); t.position.x = s * (0.045 + L / 2); const c = malla(new THREE.CapsuleGeometry(0.0095, 0.030, 6, 16).rotateZ(PI / 2), mate, g); c.position.x = s * (0.045 + L * 0.93); const a = malla(new THREE.TorusGeometry(0.0088, 0.0012, 6, 20).rotateY(PI / 2), claro, g); a.position.x = s * (0.045 + L * 0.72); return g; }
  const tramoG = (r0, r1) => new THREE.CylinderGeometry(r1, r0, 1, 24, 6).translate(0, 0.5, 0);      // de y = 0 a y = 1, para estirarlo entre dos puntos
  function hazBrazo(s) {
    const g = new THREE.Group(), mano = malla(manoG[s < 0 ? 'izq' : 'der'], piel, g), ante = malla(tramoG(0.0305, 0.047), tela, g), brazo = malla(tramoG(0.050, 0.060), tela, g), codo = malla(new THREE.SphereGeometry(0.0485, 20, 14), tela, g), puno = malla(new THREE.TorusGeometry(0.0300, 0.0042, 10, 28).rotateX(PI / 2), tela, g), mun = malla(tramoG(0.0240, 0.0265), piel0(), g), bola = malla(new THREE.SphereGeometry(0.0252, 20, 14), piel0(), g); mun.name = 'muñeca'; mano.name = 'mano'; return { g, s, mano, ante, brazo, codo, puno, mun, bola };
  }
  let _p0 = null; const piel0 = () => _p0 ||= new THREE.MeshStandardMaterial({ color: new THREE.Color(0.60, 0.362, 0.262), roughness: 0.6 });
  const estira = (o, a, b, k = 1) => { D.copy(b).sub(a); const l = D.length() || 1e-4; o.position.copy(a); o.scale.set(k, l, k); o.quaternion.setFromUnitVectors(W.set(0, 1, 0), D.divideScalar(l)); };

  // el volante que trae el modelo va fundido con el salpicadero: se quitan sus piezas sueltas que quedan dentro del disco del aro
  function quitaVolante(v, f) {
    const inv = marco(f.c, f.incl).invert(), g = v.grupo; g.updateMatrixWorld(true); const alCoche = g.matrixWorld.clone().invert(), H = []; g.traverse(o => {
      if (!o.isMesh || o.isSkinnedMesh || /^(espejo|reflejo|luz|haz|cristal|cuadro|rueda)/i.test(o.name) || !/^(tal|mate|metal|brillo|grano|det|visera|pintura|salpicadero)/.test(o.name)) return; for (let x = o.parent; x && x !== g; x = x.parent) if (/^rueda/.test(x.name)) return;
      const G = o.geometry, A = G.attributes.position, ix = G.index, n = ix ? ix.count : A.count; M.copy(inv).multiply(alCoche).multiply(o.matrixWorld); if (!G.boundingSphere) G.computeBoundingSphere(); const ids = new Map(), pa = [], tri = [], fu = [], sube = i => { while (pa[i] !== i) i = pa[i] = pa[pa[i]]; return i; }, cerca = f.r * 1.9;
      for (let i = 0; i < n; i += 3) { const k = [0, 0, 0], q = []; let algo = false; for (let e = 0; e < 3; e++) { P.fromBufferAttribute(A, ix ? ix.getX(i + e) : i + e).applyMatrix4(M); if (Math.hypot(P.x, P.y) < cerca && Math.abs(P.z) < 0.3) algo = true; q.push(P.x, P.y, P.z); } if (!algo) continue; for (let e = 0; e < 3; e++) { const x = q[e * 3], y = q[e * 3 + 1], z = q[e * 3 + 2], c = Math.round(x * 2500) + ',' + Math.round(y * 2500) + ',' + Math.round(z * 2500); let d = ids.get(c); if (d == null) { d = pa.length; pa.push(d); ids.set(c, d); fu.push(Math.hypot(x, y) > f.r * 1.13 || z > 0.10 || z < -0.105); } k[e] = d; } pa[sube(k[0])] = sube(k[1]); pa[sube(k[1])] = sube(k[2]); tri.push([i, k[0]]); }
      const malo = new Set(); fu.forEach((x, i) => { if (x) malo.add(sube(i)); }); const fuera = new Set(tri.filter(([, k]) => !malo.has(sube(k))).map(([i]) => i)); if (!fuera.size) return; const q = []; for (let i = 0; i < n; i += 3) if (!fuera.has(i)) for (let e = 0; e < 3; e++) q.push(ix ? ix.getX(i + e) : i + e);
      const h = new THREE.BufferGeometry(); for (const a in G.attributes) h.setAttribute(a, G.attributes[a]); h.setIndex(q); h.boundingSphere = G.boundingSphere; h.userData.version = true; H.push({ o, G, h, n: fuera.size }); });
    return H;
  }

  // La chapa propia, vista de refilón en el espejo, reflejaba el cielo entero y salía blanca. En la calle lo que hay a esa altura son fachadas y coches: solo en esas imágenes, el reflejo que
  // no mira hacia arriba se apaga y queda el color. Se hace en una copia de la pintura de este coche, con un número que se cambia en cada pase (no se recompila nada)
  const uChapa = { value: 0 };
  function chapaPropia(v) {
    const H = new Map(); v.grupo.traverse(o => { if (!o.isMesh || Array.isArray(o.material) || !(o.material.clearcoat > 0) || o.material.userData.chapa) return; const m0 = o.material; if (!H.has(m0)) { const m = m0.clone(), an = m0.onBeforeCompile, k = m0.customProgramCacheKey(); m.userData.chapa = true;
      m.onBeforeCompile = (sh, r) => { an.call(m0, sh, r); sh.uniforms.uChapa = uChapa; sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uChapa;').replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
  #if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
  if ( uChapa > 0.0 ) { float alC = inverseTransformDirection( reflect( - geometryViewDir, geometryNormal ), viewMatrix ).y, ocC = mix( 1.0, 0.13 + 0.87 * smoothstep( 0.15, 0.8, alC ), uChapa ); radiance *= ocC;
    #ifdef USE_CLEARCOAT
    clearcoatRadiance *= ocC;
    #endif
  }
  #endif`); }; m.customProgramCacheKey = () => k + ':chapa'; H.set(m0, m); } o.material = H.get(m0); });
  }

  // ---------- montar una cabina ----------
  function monta(v) {
    if (hechos.has(v)) return hechos.get(v); manoG ||= hazMano(THREE); const f = VOLANTES[v.clave] || (v.tipo === 'turismo' && v.clave === 'maqueta' ? VOLANTES.turismo : null), K = { v, f, quita: [], brazos: [], W: 0, listo: false, esp: null, caja: creaCaja(/moto|ciclom/.test(v.tipo) ? 'moto' : /camion|rigido/.test(v.tipo) ? 'camion' : /bus/.test(v.tipo) ? 'bus' : /furgo/.test(v.tipo) ? 'furgo' : 'turismo') };
    if (f) { if (f.ojo) v.ojo.set(...f.ojo); K.g = new THREE.Group(); K.g.name = 'puesto'; K.g.matrixAutoUpdate = false; K.g.matrix.copy(marco(f.c, f.incl)); K.vol = hazVolante(f.r); K.g.add(K.vol); K.pal = [-1, 1].map(s => { const p = hazPalanca(s); p.position.set(0, 0.012, -0.052); K.g.add(p); return p; }); for (const s of [-1, 1]) { const b = hazBrazo(s); Object.assign(b, { rep: s > 0 ? 0.12 : PI - 0.12, lo: s > 0 ? -1.25 : PI - 1.45, hi: s > 0 ? 1.45 : PI + 1.25, cog: s > 0 ? 0.12 : PI - 0.12, t: 1, de: 0, a: 0, phi: s > 0 ? 0.12 : PI - 0.12 }); K.brazos.push(b); K.g.add(b.g); } K.g.visible = false; v.grupo.add(K.g); K.quita = quitaVolante(v, f); }
    hechos.set(v, K); return K;
  }
  const V0 = tipo => VISION[tipo] || (/furgo|ambul/.test(tipo) ? VISION.furgo : /bus/.test(tipo) ? VISION.bus : /camion|rigido/.test(tipo) ? VISION.camion : VISION.turismo);
  function montaEspejos(K) {
    if (K.esp || !K.v.espejos) return; const Vis = V0(K.v.tipo); if (!Vis || !(Vis.espejos || []).length) { K.esp = { l: [], todos: [] }; return; }
    const copia = { ...Vis, espejos: Vis.espejos.map(e => ({ ...e })) }, l = retro.prepara({ v: K.v, dentro: true }, K.v.tipo, copia), mas = retro.puestos.mas, ojo = K.v.ojo.clone(), W0 = { int: [448, 160], izq: [384, 256], der: [384, 256] }, hd = nivel >= 2 ? 1.25 : 0.8;
    const E = [...l, ...mas].map(q => { const o = q.E, hh = q.de ? q.E.pitch : q.E.pitch; haciaDe(o.centro ?? 180, hh || 0, o.D0); if (q.sola) o.D0.set(0.12, -0.93, 0.36).normalize(); orienta(o, ojo); const mia = !q.de || q.sola, [w, h] = W0[q.n] || [256, 192], rt = mia ? new THREE.WebGLRenderTarget(Math.round(w * hd / 16) * 16, Math.round(h * hd / 16) * 16, { samples: nivel >= 2 ? 4 : 0, type: THREE.HalfFloatType, generateMipmaps: false }) : null;
      return { n: q.n, q, E: o, o: q.reflejo, extra: q.extra || null, rt, sola: !!q.sola, de: q.de, mira: (q.a0 + q.a1) / 2, medio: q.medio, int: q.n === 'int', pintado: 0, VP: new THREE.Matrix4(), veces: 0, mat: null }; });
    for (const x of E) { if (x.de && !x.sola) { x.rt = E.find(y => y.q === x.de).rt; x.padre = E.find(y => y.q === x.de); x.padre.hija = x; } x.mat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide, fog: false, uniforms: { map: { value: x.rt.texture }, uVP: { value: new THREE.Matrix4() }, uC: { value: V3() }, uE1: { value: V3() }, uE2: { value: V3() }, uN0: { value: V3() }, uT1: { value: V3() }, uT2: { value: V3() }, uOjo: { value: V3() }, uTinte: { value: V3(0.84, 0.87, 0.885) }, uCur: { value: isFinite(x.E.R) ? 1 / x.E.R : 0 }, uK: { value: x.E.kA }, uU: { value: x.E.kA ? x.E.uA : 9 }, uLado: { value: x.E.lado }, uLinea: { value: x.E.kA ? 1 : 0 }, uBorde: { value: x.E.bisel || 0 }, uPx: { value: new THREE.Vector2(x.rt.width, x.rt.height) } } });
      if (!x.o.geometry.attributes.borde) { const g = x.o.geometry.clone(); g.setAttribute('borde', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count).fill(1), 1)); x.o.geometry = g; } x.o.material = x.mat; x.o.visible = false; if (x.extra) x.extra.visible = false; }
    K.esp = { l: E.filter(x => x.rt && !x.padre), todos: E, ojo };
    { const pu = retro.puestos; for (const q of [...pu.l, ...pu.mas]) { q.reflejo = null; q.extra = null; } retro.fuera(); }      // la óptica ya es nuestra: que no la quite al preparar otro vehículo
  }
  // dos cuentas de retrovisor.js que no exporta
  function orienta(E, ojo) { E.N0.copy(ojo).sub(E.C).normalize().add(E.D0).normalize(); if (E.N0.dot(E.eje) < 0) E.N0.negate(); E.t1.copy(E.e1).addScaledVector(E.N0, -E.e1.dot(E.N0)).normalize(); E.t2.crossVectors(E.N0, E.t1).normalize(); if (E.t2.y < 0) E.t2.negate(); }
  function haciaDe(a, p, d) { return d.set(Math.cos(a * RAD) * Math.cos(p * RAD), Math.sin(p * RAD), -Math.sin(a * RAD) * Math.cos(p * RAD)); }

  const SIN_ESP = /(^|,)espejo(,|$)/.test(new URLSearchParams(location.search).get('sin') || '');      // ?sin=espejo: como antes
  // ---------- pintar un espejo ----------
  function pintaEspejo(K, x) {
    const g = K.v.grupo, E = x.E, d = Math.max(0.2, E.C.distanceTo(eye)), sv = isFinite(E.R) ? 1 / (1 / d + 2 / E.R) : d; reflejaEn(E, eye, 0, 0, D); A1.copy(D); P.copy(E.C).addScaledVector(D, -sv); const A = V3().copy(P); if (x.sola) A2.copy(D); else haciaDe(x.mira, x.medio, A2);
    camE.position.copy(g.localToWorld(W.copy(A))); camE.up.set(x.sola ? 1 : 0, x.sola ? 0 : 1, 0).transformDirection(g.matrixWorld); camE.lookAt(g.localToWorld(W.copy(A).add(A2))); camE.updateMatrixWorld(); camE.matrixWorldInverse.copy(camE.matrixWorld).invert();
    const F = [9, -9, 9, -9], mete = (E, m) => { for (let i = 0; i < 20; i++) { const a = i / 20 * PI * 2, c = Math.cos(a), z = Math.sin(a), k = 1 / Math.max(Math.abs(c), Math.abs(z)), u = E.w[c > 0 ? 1 : 0] * Math.abs(c) * k, w = E.h[z > 0 ? 1 : 0] * Math.abs(z) * k; reflejaEn(E, eye, u, w, D); W.copy(E.C).addScaledVector(E.e1, u).addScaledVector(E.e2, w).addScaledVector(D, 20); g.localToWorld(W).applyMatrix4(camE.matrixWorldInverse); if (W.z > -1.5) continue; const X = -W.x / W.z, Y = -W.y / W.z; F[0] = Math.min(F[0], X - m); F[1] = Math.max(F[1], X + m); F[2] = Math.min(F[2], Y - m); F[3] = Math.max(F[3], Y + m); } };
    mete(E, 0.014); if (x.hija) mete(x.hija.E, 0.02); for (let i = 0; i < 4; i++) F[i] = lim(F[i], -2.2, 2.2); if (F[1] - F[0] < 0.02 || F[3] - F[2] < 0.02) return;
    const near = sv + (x.int ? 0.16 : x.sola ? 0.12 : /turismo|policia|taxi/.test(K.v.tipo) ? 0.2 : 0.42), far = nivel >= 2 ? 420 : 240; camE.near = near; camE.far = far; camE.aspect = (F[1] - F[0]) / (F[3] - F[2]); camE.fov = 2 * Math.atan((F[3] - F[2]) / 2) / RAD; camE.projectionMatrix.makePerspective(F[0] * near, F[1] * near, F[3] * near, F[2] * near, near, far, camE.coordinateSystem); camE.projectionMatrixInverse.copy(camE.projectionMatrix).invert();
    const de = renderer.getRenderTarget(), vis = K.esp.todos.map(y => y.o.visible), n0 = renderer.info.render.calls, nie = scene.fog ? scene.fog.density : 0; for (const y of K.esp.todos) y.o.visible = false; if (scene.fog && amb && amb.nieblaMas) scene.fog.density += amb.nieblaMas; uChapa.value = x.int ? 0 : 1; if (!x.int) ponDentro(K, false);      // los de fuera ven el costado del coche de verdad; el de dentro, la cabina
    const au = scene.matrixWorldAutoUpdate; if (x.pintado && !SIN_ESP) scene.matrixWorldAutoUpdate = false; /* las posiciones de las 4.500 piezas de la ciudad ya se repasan al pintar la vista: repetirlo en cada espejo costaba 1 ms por imagen */ renderer.setRenderTarget(x.rt); renderer.clear(); renderer.render(scene, camE); renderer.setRenderTarget(de); scene.matrixWorldAutoUpdate = au; uChapa.value = 0; if (!x.int) ponDentro(K, true); if (scene.fog) scene.fog.density = nie; K.esp.todos.forEach((y, i) => { y.o.visible = vis[i]; }); llam = renderer.info.render.calls - n0;
    x.VP.multiplyMatrices(camE.projectionMatrix, camE.matrixWorldInverse).multiply(g.matrixWorld); x.pintado = ++nPint;      // guardado en ejes del vehículo
  }
  function pasoEspejos(K) {
    const X = K.esp; if (!X || !X.l.length) return; const g = K.v.grupo; g.updateMatrixWorld(true); cam.updateMatrixWorld(); M.copy(g.matrixWorld).invert(); eye.copy(cam.position).applyMatrix4(M); if (eye.distanceTo(X.ojo) > 0.6) eye.copy(X.ojo); ojoM.copy(eye).applyMatrix4(g.matrixWorld);
    fr.setFromProjectionMatrix(M2.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); for (const x of X.todos) { if (!x.o.geometry.boundingSphere) x.o.geometry.computeBoundingSphere(); x.ve = fr.intersectsSphere(esf.copy(x.o.geometry.boundingSphere).applyMatrix4(x.o.matrixWorld)); }
    if (nEsp > 0 && (nEsp > 1 || ++vez % 4 === 0)) { const L = X.l.filter(x => (x.ve || x.hija?.ve) || !x.pintado); if (L.length) { L.sort((a, b) => a.pintado - b.pintado); const t0 = performance.now(); pintaEspejo(K, L[0]); msEsp += (performance.now() - t0 - msEsp) * 0.05; } }
    M3.copy(g.matrixWorld).invert(); for (const x of X.todos) { const p = x.padre || x, u = x.mat.uniforms, E = x.E; x.o.visible = nEsp > 0 && !!p.pintado; if (!x.o.visible) continue; u.uC.value.copy(E.C).applyMatrix4(g.matrixWorld); for (const [a, b] of [['uE1', E.e1], ['uE2', E.e2], ['uN0', E.N0], ['uT1', E.t1], ['uT2', E.t2]]) u[a].value.copy(b).transformDirection(g.matrixWorld); u.uOjo.value.copy(ojoM); u.uVP.value.multiplyMatrices(p.VP, M3); }
  }

  // ---------- manos y volante ----------
  function pasoManos(K, dt, e) {
    const f = K.f, W0 = Number.isFinite(e.volante) ? e.volante : (e.dir || 0) * RELACION; K.W += (W0 - K.W) * (1 - Math.exp(-dt * 16)); K.vol.rotation.z = K.W; const inter = e.izq || e.emerg ? 0 : 0; void inter; const ti = e.emerg ? 0 : e.izq ? 0.11 : e.der ? -0.11 : 0; K.pal[0].rotation.z += (ti - K.pal[0].rotation.z) * (1 - Math.exp(-dt * 14)); K.pal[1].rotation.z += ((e.lluvia > 0.03 ? -0.10 : 0) - K.pal[1].rotation.z) * (1 - Math.exp(-dt * 14));
    M.copy(K.g.matrix).invert(); const recto = Math.abs(K.W) < 0.12;
    for (const b of K.brazos) {
      const otra = K.brazos[b.s < 0 ? 1 : 0];
      if (b.t >= 1) { b.phi = b.cog + K.W; const fuera = b.phi > b.hi ? 1 : b.phi < b.lo ? -1 : 0, vuelve = recto && Math.abs(b.phi - b.rep) > 0.3; if ((fuera || vuelve) && otra.t >= 1) { b.t = 0; b.de = b.phi; b.a = vuelve ? b.rep : fuera > 0 ? b.lo + 0.55 : b.hi - 0.55; } b.phi = lim(b.phi, b.lo - 0.5, b.hi + 0.5); }      // cuando el brazo no da más, la mano suelta, vuelve y coge otra vez; siempre queda una puesta
      else { b.t = Math.min(1, b.t + dt / 0.30); b.phi = b.de + (b.a - b.de) * suave(b.t); if (b.t >= 1) b.cog = b.a - K.W; }
      const alza = b.t < 1 ? Math.sin(PI * b.t) * 0.045 : 0, h = b.mano; h.position.set(Math.cos(b.phi) * (f.r + alza * 0.5), Math.sin(b.phi) * (f.r + alza * 0.5), alza); h.rotation.set(0, 0, b.s > 0 ? b.phi : b.phi - PI); h.updateMatrix();
      const mu = A1.set(b.s * MUNECA[0], MUNECA[1], MUNECA[2]).applyMatrix4(h.matrix).clone(), ho = V3(K.v.ojo.x - 0.09, K.v.ojo.y - 0.27, K.v.ojo.z + b.s * 0.185).applyMatrix4(M), la = 0.30, lb = 0.255, v = mu.clone().sub(ho), l = Math.min(v.length(), (la + lb) * 0.995); v.normalize(); const co = lim((la * la + l * l - lb * lb) / (2 * la * l), -1, 1), sa = Math.sqrt(1 - co * co), po = V3(b.s * 0.55, -1, 0.1); po.addScaledVector(v, -po.dot(v)).normalize(); const cd = ho.clone().addScaledVector(v, la * co).addScaledVector(po, la * sa), dir = cd.clone().sub(mu).normalize(), pu = mu.clone().addScaledVector(dir, 0.045);
      b.bola.position.copy(mu).addScaledVector(dir, -0.004); estira(b.mun, mu.clone().addScaledVector(dir, -0.022), pu.clone().addScaledVector(dir, 0.02)); estira(b.ante, pu, cd); b.puno.position.copy(pu); b.puno.quaternion.copy(b.ante.quaternion); b.codo.position.copy(cd); estira(b.brazo, cd, ho);
    }
  }

  // ---------- el cuadro ----------
  const motor = { en: () => ({ rpm: 0, marcha: 0 }) }; let kmAnt = 0;
  function pasoCuadro(K, dt, e) {
    const pf = perfilDe(K.v.tipo, K.v.clave); if (!pf) return; K.caja.paso(dt, e.v || 0, e.a || 0); motor.en = () => ({ rpm: K.caja.rpm, marcha: K.caja.marcha }); const no = lim(e.noche || 0, 0, 1), luz = no > 0.2 || e.lluvia > 0.05; void kmAnt;
    cuadro.pon({ v: K.v, tipo: K.v.tipo, t: T, vel: e.v || 0, acel: e.a || 0, motor, encendido: true, parado: false, noche: no, luces: { pos: e.pos ?? luz, cruce: e.cruce ?? luz }, inter: e.emerg ? 'emerg' : e.izq ? 'izq' : e.der ? 'der' : null, temp: 90, comb: 0.62, mensaje: e.mensaje || '' }); cuadro.malla.visible = ve;
  }
  function ponDentro(K, si) { if (K.den === si) return; K.den = si; K.v.ponInterior?.(si); if (K.g) K.g.visible = si && ve; if (cuadro.malla.parent) cuadro.malla.visible = si && ve; for (const x of K.quita) { if (si) { if (x.o.geometry !== x.h) { x.G = x.o.geometry.userData.version ? x.G : x.o.geometry; x.o.geometry = x.h; } } else if (x.o.geometry === x.h) x.o.geometry = x.G; } }

  const A = {
    cuadro, get dentro() { return dentro; }, get vehiculo() { return puesto && puesto.v; },
    async prepara(v) {      // todo hecho antes de entrar: el modelo, la óptica, los sombreadores y una primera imagen de cada espejo
      if (!v) return; await v.listo; const ya = hechos.get(v); if (ya && ya.prep) return ya.prep; const K = monta(v); return K.prep = (async () => {
        const den = K.den; await new Promise(r => setTimeout(r, 0)); if (nEsp > 0) { montaEspejos(K); chapaPropia(v); } ponDentro(K, true); pasoCuadro(K, 0, { noche: amb?.datos?.noche || 0 }); if (K.esp) for (const x of K.esp.todos) x.o.visible = true; try { await amb.compila(v.grupo); } catch (e) { /* se compila al dibujar */ }
        if (!(puesto === K && dentro)) ponDentro(K, false); void den; K.listo = true;
        if (v.ponConductor) { v.ponConductor(true); (async () => { for (let i = 0; i < 40; i++) { await new Promise(r => setTimeout(r, 250)); const c = v.grupo.getObjectByName('conductor'); if (c) { amb.compila(c); return; } } })(); }      // quien se ve al volante desde fuera: vehiculos.js lo hacía al echar a rodar, con un parón de un segundo
      })();
    },
    pon(v, si) {
      if (!v) { if (puesto) { ponDentro(puesto, false); if (puesto.esp) for (const x of puesto.esp.todos) x.o.visible = false; } cuadro.pon(null); puesto = null; dentro = false; return; }
      if (puesto && puesto.v !== v) A.pon(null); const K = monta(v); puesto = K; dentro = !!si; ponDentro(K, dentro); if (dentro && nEsp > 0) montaEspejos(K); if (!dentro) { cuadro.pon(null); if (K.esp) for (const x of K.esp.todos) x.o.visible = false; } if (!K.listo && !K.prep) A.prepara(v);
    },
    paso(dt, e = {}) { T += dt; const K = puesto; if (!K || !dentro) return; if (K.g) pasoManos(K, dt, e); pasoCuadro(K, dt, e); claro.emissiveIntensity = 0.5 * (e.noche || 0); if (K.esp) { pasoEspejos(K); publica(K); } else if (nEsp > 0) montaEspejos(K); },
    ponEspejos(n) { nEsp = lim(n | 0, 0, 2); if (!nEsp && puesto?.esp) for (const x of puesto.esp.todos) x.o.visible = false; }, muestra(si) { ve = !!si; if (puesto) { if (puesto.g) puesto.g.visible = dentro && ve; cuadro.malla.visible = dentro && ve; } },
    datos: () => ({ dentro, clave: puesto?.v.clave, espejos: puesto?.esp?.l.map(x => [x.n, x.ve, x.rt.width + '×' + x.rt.height]) || [], modoEspejos: nEsp, msEspejo: +msEsp.toFixed(2), dibujosEspejo: llam, pintados: nPint, volanteQuitado: puesto?.quita.reduce((a, x) => a + x.n, 0) ?? 0, volante: puesto ? +puesto.W.toFixed(2) : 0, retro: puesto?.esp }),
    libera() { A.pon(null); for (const K of hechos.values()) { K.g?.removeFromParent(); K.g?.traverse(o => o.geometry?.dispose?.()); for (const x of K.quita) x.h.dispose(); if (K.esp) for (const x of K.esp.todos) { x.rt?.dispose(); x.mat.dispose(); x.o.removeFromParent(); } } hechos.clear(); for (const m of [cuero, plast, mate, cromo, piel, tela, claro]) m.dispose(); cuadro.malla.removeFromParent(); },
  };
  // dónde está cada espejo ahora mismo (deslumbra.js pone ahí el destello del sol que viene de atrás)
  const sitio = {}; function publica(K) { const S = cam.userData.sitioEspejos ||= {}; for (const n of ['int', 'izq', 'der']) S[n] = null; for (const x of K.esp.l) { if (!x.o || !x.o.geometry) continue; const g = x.o.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); S[x.n] = (sitio[x.n] ||= new THREE.Vector3()).copy(g.boundingSphere.center).applyMatrix4(x.o.matrixWorld); } }
  return A;
}

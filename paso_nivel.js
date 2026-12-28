// paso_nivel.js — el paso a nivel de una escena de carretera (esc.via.pasoNivel; lo calcula tramos.js): vía férrea, barreras o semibarreras que se
// mueven, luces rojas alternas, señales, marcas de la calzada y un tren genérico, sin marcas ni colores de ninguna compañía.
// montaPasoNivel(g, THREE, G) → { ponTiempo(t), libera() }.   Ejes del grupo: x a lo largo de la carretera, y arriba, z a la derecha del sentido «+».
//
// Señales y marcas, del catálogo oficial (RD 465/2025): P-7 o P-8 a 200 m con sus balizas P-9 y P-10 (a 200, 150 y 100 m, lado derecho e izquierdo), aspa P-11
// solo donde no hay barreras, marca M-7.5 (aspa de 15 m con «P» y «N» de 4 m, carretera convencional), línea de detención M-4.1 y barrera roja y
// blanca (dispositivo delimitador móvil, 3.1.1.2.º). Luces: dos rojas alternativamente intermitentes (anexo I del RGC, 4.2.b).
// Medidas de la vía, del tren y de las barreras: orientativas.
import { taller } from './piezas_util.js?v=7ac0c1ee3d';

const lim = (x, a, b) => Math.max(a, Math.min(b, x)), suave = x => { x = lim(x, 0, 1); return x * x * (3 - 2 * x); };
const LARGO = 330;      // metros de vía a cada lado
const alto = z => 1.75 * suave((Math.abs(z) - 40) / 100);      // la vía sube un poco lejos de la carretera, para no quedar enterrada en las lomas

export function montaPasoNivel(g, THREE, G) {
  const N = g.pasoNivel, grupo = new THREE.Group(); grupo.name = 'paso-a-nivel'; G.add(grupo);
  const o = g.xy(N.u, 0); grupo.position.set(o[0], 0, -o[1]); grupo.rotation.y = o[2];
  const T = taller(THREE, grupo), { std, mat, caja, tubo, piel, cuad, cierra, placa } = T, B = s => g.pavDer(N.u, s), conBarrera = N.tipo !== 'sin';
  const pinta = c => std(c, { roughness: 0.72, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, side: THREE.DoubleSide });
  mat('balasto', () => std(new THREE.Color().setRGB(0.62, 0.98, 1.6), { map: T.textura('./texturas/gravelly_sand_diff_1k.jpg'), normalMap: T.textura('./texturas/gravelly_sand_nor_gl_1k.jpg', 1, false), normalScale: new THREE.Vector2(1.6, 1.6), roughness: 1 }));
  mat('carril', () => std(0xffffff, { vertexColors: true, roughness: 0.38, metalness: 0.7 })); mat('goma', () => std(0x24262a, { roughness: 0.93 })); mat('color', () => std(0xffffff, { vertexColors: true, roughness: 0.55 }));
  mat('metal', () => std(0xa3a8ac, { roughness: 0.4, metalness: 0.75 })); mat('blanco', () => pinta(0xe9e9e4));

  // ----- vía: balasto, traviesas y carriles -----
  const zs = []; for (let z = -LARGO; z <= LARGO; z += 6) zs.push(z);
  for (const vx of N.doble ? [-N.doble, N.doble] : [0]) {      // una vía o dos
  for (const [a, b] of [[-LARGO, -B(-1) - 0.4], [B(1) + 0.4, LARGO]]) {
    const q = [a, ...zs.filter(z => z > a + 0.5 && z < b - 0.5), b], F = q.map(z => { const h = alto(z); return [[-4.4 - h * 1.3, -0.9, z], [-1.75, -0.13 + h, z], [-0.7, -0.125 + h, z], [0.7, -0.125 + h, z], [1.75, -0.13 + h, z], [4.4 + h * 1.3, -0.9, z]].map(p => [N.doble && Math.sign(p[0]) !== Math.sign(vx) && Math.abs(p[0]) > 2 ? 0 : p[0] + vx, N.doble && Math.sign(p[0]) !== Math.sign(vx) && Math.abs(p[0]) > 2 ? -0.16 + h : p[1], p[2]]); });
    piel('balasto', F, (i, j, p) => [p[0] / 1.7, p[2] / 1.7], null, true);
  }
  for (let i = 0; i < zs.length - 1; i++) for (const x of [-0.7525, 0.7525]) {
    const z0 = zs[i], z1 = zs[i + 1], h0 = alto(z0), h1 = alto(z1), zm = (z0 + z1) / 2, r = [-Math.atan2(h1 - h0, z1 - z0), 0, 0], hm = (h0 + h1) / 2;
    caja('carril', vx + x, hm + 0.003, zm, 0.072, 0.03, 6.02, 0xc9cdd0, r); caja('color', vx + x, hm - 0.07, zm, 0.02, 0.12, 6.02, 0x5b3d2b, r); caja('color', vx + x, hm - 0.125, zm, 0.15, 0.02, 6.02, 0x5b3d2b, r);
  }
  { const pz = []; for (let z = -LARGO + 0.3; z < LARGO; z += 0.6) if (z < -B(-1) - 0.5 || z > B(1) + 0.5) pz.push(z);
    const geo = new THREE.BoxGeometry(2.6, 0.18, 0.26), im = new THREE.InstancedMesh(geo, mat('traviesa', () => std(0x97938b, { roughness: 0.95 })), pz.length), m = new THREE.Matrix4(); T.geos.push(geo);
    pz.forEach((z, i) => im.setMatrixAt(i, m.makeTranslation(vx, alto(z) - 0.2, z))); im.name = 'traviesas'; im.castShadow = true; im.receiveShadow = true; grupo.add(im); }
  // placas de goma a ras de la calzada, entre los carriles y por fuera de ellos
  { const z0 = -B(-1) - 0.3, z1 = B(1) + 0.3, n = Math.round((z1 - z0) / 1.2), d = (z1 - z0) / n;
    for (let i = 0; i < n; i++) for (const [x, w] of [[0, 1.3], [-1.23, 0.82], [1.23, 0.82]]) caja('goma', vx + x, -0.035, z0 + d * (i + 0.5), w, 0.1, d - 0.025); }
  }

  // ----- lo que hay a cada lado: s = sentido de quien llega -----
  const brazos = [], focos = [], rojoOn = std(0x3a0000, { emissive: 0xff1c10, emissiveIntensity: 5, roughness: 0.3 }), rojoOff = std(0x2a0504, { roughness: 0.25 }); T.mats.rojoOn = rojoOn; T.mats.rojoOff = rojoOff;
  const halo = T.lienzo(128, 128, (c, w) => { const q = c.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); q.addColorStop(0, 'rgba(255,90,70,1)'); q.addColorStop(0.25, 'rgba(255,40,25,.45)'); q.addColorStop(1, 'rgba(255,20,10,0)'); c.fillStyle = q; c.fillRect(0, 0, w, w); });
  const matHalo = new THREE.SpriteMaterial({ map: halo, color: 0xffffff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }); T.mats.halo = matHalo;
  const geoLuz = new THREE.CircleGeometry(0.1, 24), geoVis = new THREE.CylinderGeometry(0.115, 0.115, 0.17, 20, 1, true, Math.PI * 0.5, Math.PI * 1.0); T.geos.push(geoLuz, geoVis);
  for (const s of [1, -1]) {
    const zB = s * (B(s) + 0.75), xB = -s * N.barrera, xL = -s * N.linea, dr = -s * Math.PI / 2;      // dr: giro para mirar a quien llega
    // línea de detención (M-4.1, 40 cm) y marca de paso a nivel (M-7.5)
    const y = 0.014, rect = (x0, x1, z0, z1) => cuad('blanco', [[x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0]]);
    rect(xL - 0.2, xL + 0.2, Math.min(s * 0.15, s * (g.bordeDer(N.u, s) - 0.1)), Math.max(s * 0.15, s * (g.bordeDer(N.u, s) - 0.1)));
    { const xc = xL - s * 45, zc = s * g.der(1, N.u, s), an = (g.w - 0.3) / 2, raya = (P0, P1, gr) => { const d = Math.hypot(P1[0] - P0[0], P1[1] - P0[1]), nx = -(P1[1] - P0[1]) / d * gr / 2, nz = (P1[0] - P0[0]) / d * gr / 2, p = (a, b) => [xc + s * a, y, zc + s * b]; let Q = [p(P0[0] + nx, P0[1] + nz), p(P1[0] + nx, P1[1] + nz), p(P1[0] - nx, P1[1] - nz), p(P0[0] - nx, P0[1] - nz)]; const u = Q[1].map((v, i) => v - Q[0][i]), w = Q[3].map((v, i) => v - Q[0][i]); if (u[2] * w[0] - u[0] * w[2] < 0) Q = Q.reverse(); cuad('blanco', Q); };
      raya([-7.5, -an], [7.5, an], 0.15); raya([-7.5, an], [7.5, -an], 0.15);
      // letras de 4 m, leídas desde quien llega (a: hacia delante; b: a su derecha)
      const b0 = -an + 0.12, b1 = b0 + 0.42; raya([-2, b0], [2, b0], 0.15); raya([1.85, b0], [1.85, b1], 0.3); raya([0.05, b0], [0.05, b1], 0.3); raya([0, b1], [1.95, b1], 0.15);
      const c1 = an - 0.12, c0 = c1 - 0.5; raya([-2, c0], [2, c0], 0.15); raya([-2, c1], [2, c1], 0.15); raya([1.95, c0], [-1.95, c1], 0.15); }
    // señales de aproximación: P-7 o P-8 con la baliza de tres franjas a 200 m, y las de dos y una a 150 y 100; a los dos lados de la calzada
    for (const [d, l] of [[200, 'a'], [150, 'b'], [100, 'c']]) for (const lado of [1, -1]) {
      const p = g.xy(N.u - s * d, 0), q = g.xy(N.u - s * d, -s * lado * (g.pavDer(N.u - s * d, s * lado) + 1.1)), H = new THREE.Vector3(q[0], 0, -q[1]).sub(grupo.position).applyAxisAngle(new THREE.Vector3(0, 1, 0), -o[2]);
      placa(grupo, { x: H.x, y: -0.12, z: H.z, giro: dr + p[2] - o[2], placas: [...(l === 'a' ? [{ tipo: N.tipo === 'sin' ? 'P-8' : 'P-7', bajo: 1.75 }] : []), { tipo: (lado > 0 ? 'P-9' : 'P-10') + l }], ...(l === 'a' ? { alto: 0.45 + 0.95 + 0.04 + 1.17 } : { alto: 1.45 }) });
    }
    if (!conBarrera) { placa(grupo, { x: xL + s * 0.6, y: -0.1, z: s * (B(s) + 0.9), giro: dr, placas: [{ tipo: 'P-11' }] }); placa(grupo, { x: xL + s * 0.6, y: -0.1, z: -s * (B(-s) + 0.9), giro: dr, placas: [{ tipo: 'P-11' }] }); continue; }
    // semáforo de dos luces rojas alternas, a los dos lados de quien llega
    for (const z of [zB + s * 0.55, -s * (B(-s) + 1.3)]) {
      const x = xB - s * 0.75, m = new THREE.Group(); m.position.set(x, 2.5, z); m.rotation.y = dr; grupo.add(m);
      tubo('metal', [x, -0.3, z], [x, 2.9, z], 0.05, null, 14); caja('color', x, 0.02, z, 0.36, 0.3, 0.36, 0x8b8b86);
      const pan = T.lienzo(256, 160, (c, w, h) => { c.fillStyle = '#f2f2ee'; c.beginPath(); c.roundRect(0, 0, w, h, 34); c.fill(); c.fillStyle = '#0c0c0e'; c.beginPath(); c.roundRect(7, 7, w - 14, h - 14, 28); c.fill(); }), gp = new THREE.PlaneGeometry(0.96, 0.6); T.geos.push(gp);
      const P = new THREE.Mesh(gp, mat('pantalla', () => std(0xffffff, { map: pan, alphaTest: 0.5, roughness: 0.6, side: THREE.DoubleSide }))); P.position.z = 0.07; P.castShadow = true; P.name = 'pantalla'; m.add(P);
      [-0.24, 0.24].forEach((dx, i) => { const l = new THREE.Mesh(geoLuz, rojoOff), v = new THREE.Mesh(geoVis, mat('visera', () => std(0x0c0c0e, { side: THREE.DoubleSide, roughness: 0.7 }))), h = new THREE.Sprite(matHalo); l.position.set(dx, 0, 0.08); v.position.set(dx, 0, 0.16); v.rotation.x = Math.PI / 2; h.position.set(dx, 0, 0.16); h.scale.setScalar(0.85); h.visible = false; l.name = 'luz-paso'; h.name = 'destello-paso'; m.add(l, v, h); focos.push({ l, h, i }); });
    }
    // barrera: armario, eje, contrapeso y brazo con franjas rojas y blancas
    const total = B(1) + B(-1) + 0.75, lb = N.tipo === 'semibarreras' ? B(s) + 0.75 - 0.35 : total + 0.35, q = new THREE.Group(); q.position.set(xB, 1.02, zB); grupo.add(q);
    caja('color', xB, 0.45, zB + s * 0.12, 0.46, 1.15, 0.5, 0xd9d9d3); caja('color', xB, 1.06, zB + s * 0.12, 0.5, 0.07, 0.54, 0x6e7275); caja('color', xB, -0.1, zB + s * 0.12, 0.7, 0.2, 0.74, 0x8b8b86);
    const Q = taller(THREE, q); Q.mats.color = mat('color'); Q.mats.reflex = mat('reflex', () => std(0xffffff, { vertexColors: true, roughness: 0.4, emissive: 0x221010, emissiveIntensity: 0.25 }));
    for (let a = 0, i = 0; a < lb - 0.05; a += 0.75, i++) { const l = Math.min(0.75, lb - a); Q.caja('reflex', -s * 0.3, 0, -s * (a + l / 2), 0.05, 0.13 - 0.04 * a / lb, l, i % 2 ? 0xf0f0ec : 0xc8101a); }
    Q.caja('color', -s * 0.3, 0, s * 0.45, 0.07, 0.12, 0.9, 0x6e7275); Q.caja('color', -s * 0.3, 0, s * 0.95, 0.16, 0.34, 0.34, 0x4a4d50); Q.tubo('color', [-s * 0.34, 0, 0], [0, 0, 0], 0.06, 0x6e7275);
    for (const x of Object.values(Q.cierra(q, 'barrera-'))) T.geos.push(x.geometry); const luces = [];
    for (const f of [0.55, 0.97]) { const l = new THREE.Mesh(geoLuz, rojoOff); l.scale.setScalar(0.6); l.position.set(-s * 0.35, 0.1, -s * (lb * f - 0.1)); l.rotation.y = dr; q.add(l); luces.push(l); }
    brazos.push({ q, s, luces, lb });
  }
  cierra(grupo, 'paso-');

  // ----- tren -----
  const trenes = N.trenes.map(q => { const v = creaTren(THREE, q.L); v.grupo.visible = false; v.grupo.position.x = q.x || 0; grupo.add(v.grupo); return { q, v }; });
  function ponTiempo(t) {
    const on = N.rojas(t), k = N.alza(t);
    for (const f of focos) { const e = on && Math.floor(t * 1.8) % 2 === f.i; f.l.material = e ? rojoOn : rojoOff; f.h.visible = e; }
    for (const b of brazos) { b.q.rotation.x = b.s * k * 84 * Math.PI / 180; for (const l of b.luces) l.material = on ? rojoOn : rojoOff; }
    for (const { q, v } of trenes) { const c = N.tren(q, t); v.grupo.visible = c != null && Math.abs(c) < LARGO + 10; if (!v.grupo.visible) continue; v.pon(c, q.dir, z => alto(z)); }
  }
  ponTiempo(0);
  return { ponTiempo, libera() { for (const x of trenes) x.v.libera(); T.libera(); } };
}

// ---------- Tren genérico: automotor de dos coches, diésel, gris claro con franja azul verdosa. Sin nombres, números ni logotipos. ----------
// lat creciente = −z del grupo. pon(lat del centro, dir, altura de la vía): coloca cada coche en su sitio.
export function creaTren(THREE, L) {
  const grupo = new THREE.Group(); grupo.name = 'tren'; const T = taller(THREE, grupo), { std, mat } = T, coches = [], Lc = (L - 0.7) / 2;
  mat('casco', () => std(0xffffff, { vertexColors: true, roughness: 0.32, metalness: 0.15 })); mat('luna', () => std(0x0b0f14, { roughness: 0.08, metalness: 0.4, envMapIntensity: 1.4 })); mat('negro', () => std(0x17181b, { roughness: 0.75, metalness: 0.2 })); mat('rueda', () => std(0x70747a, { roughness: 0.45, metalness: 0.8 }));
  mat('faro', () => std(0xffffff, { emissive: 0xfff3d8, emissiveIntensity: 3 })); mat('piloto', () => std(0x500000, { emissive: 0xff1808, emissiveIntensity: 1.6 })); mat('interior', () => std(0x39424b, { emissive: 0xffe9c4, emissiveIntensity: 0.035, roughness: 0.06, metalness: 0.35, envMapIntensity: 1.5 }));
  // sección: [z, y] de abajo a arriba por un lado; z = medio ancho
  const SEC = [[1.28, 0.95], [1.42, 1.15], [1.45, 1.7], [1.45, 2.95], [1.36, 3.45], [1.05, 3.78], [0.55, 3.94], [0, 3.98]], COL = [0x3b4046, 0xd6d9db, 0xd6d9db, 0xd6d9db, 0xc4c8cb, 0x9ca1a5, 0x9ca1a5];
  for (const c of [0, 1]) {
    const G = new THREE.Group(); G.name = 'coche-tren'; grupo.add(G); const sg = c ? -1 : 1, h = Lc / 2;      // x local: a lo largo; sg = hacia dónde queda su testero
    const est = [[-h, 1, 0], [h - 3.0, 1, 0], [h - 2.1, 0.985, 0.03], [h - 1.2, 0.95, 0.12], [h - 0.5, 0.9, 0.35], [h - 0.05, 0.82, 0.75]];      // el testero se estrecha y baja
    const P = (i, j, lado) => { const [x, f, b] = est[i], [z, y] = SEC[j]; const atras = i === est.length - 1 ? Math.max(0, y - 1.6) * 0.55 : i === est.length - 2 ? Math.max(0, y - 2.0) * 0.3 : 0; return [sg * (x - atras), y - (y > 2.6 ? b * (y - 2.6) / 1.38 : 0), lado * z * f]; };
    for (const lado of [1, -1]) for (let j = 0; j < SEC.length - 1; j++) for (let i = 0; i < est.length - 1; i++) { const Q = [P(i, j, lado), P(i + 1, j, lado), P(i + 1, j + 1, lado), P(i, j + 1, lado)]; T.cuad('casco', lado * sg > 0 ? Q : Q.reverse(), null, COL[j]); }
    { const i = est.length - 1, m = SEC.length; for (let j = 0; j < m - 1; j++) { const Q = [P(i, j, 1), P(i, j, -1), P(i, j + 1, -1), P(i, j + 1, 1)]; T.cuad('casco', sg > 0 ? Q : Q.reverse(), null, j < 2 ? 0x1f6f78 : COL[Math.min(j, 3)]); const K = [P(0, j, 1), P(0, j, -1), P(0, j + 1, -1), P(0, j + 1, 1)]; T.cuad('casco', sg > 0 ? K.reverse() : K, null, 0x3b4046); } }
    // luna del maquinista, un poco por delante del testero
    { const i = est.length - 1, a = lado => { const [x0, y0, z0] = P(i, 2, lado), [x1, y1, z1] = P(i, 4, lado), e = sg * 0.03, m = (k, f) => [x0 + (x1 - x0) * k + e, y0 + (y1 - y0) * k, (z0 + (z1 - z0) * k) * f]; return [m(0.36, 0.93), m(1.0, 0.93)]; }, [A0, A1] = a(1), [B0, B1] = a(-1), Q = [A0, B0, B1, A1]; T.cuad('luna', sg > 0 ? Q : Q.reverse());
      for (const lado of [1, -1]) { const [x, y, z] = P(i, 1, lado); T.caja('negro', x + sg * 0.0, 1.5, z * 0.72, 0.1, 0.2, 0.5); T.caja(c ? 'piloto' : 'faro', x + sg * 0.05, 1.52, z * 0.78, 0.04, 0.12, 0.2); } T.caja(c ? 'negro' : 'faro', P(i, 5, 1)[0] + sg * 0.03, 3.55, 0, 0.1, 0.1, 0.3); }
    // franja de ventanas, puertas y filete de color
    const x0 = -h + 0.6, x1 = h - 3.2;
    for (const lado of [1, -1]) {
      T.caja('luna', sg * (x0 + x1) / 2, 2.42, lado * 1.452, x1 - x0, 0.95, 0.02); T.caja('casco', sg * (x0 + x1 + 1.4) / 2, 1.42, lado * 1.452, x1 - x0 + 1.4, 0.24, 0.02, 0x1f6f78);
      for (let x = x0 + 0.9; x < x1 - 0.8; x += 1.75) T.caja('interior', sg * x, 2.42, lado * 1.4635, 1.42, 0.74, 0.006);
      for (const f of [0.27, 0.73]) { const x = sg * (x0 + (x1 - x0) * f); T.caja('casco', x, 2.02, lado * 1.47, 1.5, 2.05, 0.03, 0x1f6f78); for (const d of [-0.36, 0.36]) T.caja('luna', x + d, 2.4, lado * 1.488, 0.5, 0.85, 0.01); T.caja('negro', x, 2.02, lado * 1.487, 0.03, 2.05, 0.01); }
    }
    T.caja('negro', 0, 0.82, 0, Lc - 7.5, 0.55, 2.3); T.caja('casco', 0, 4.05, 0, Lc * 0.4, 0.26, 1.5, 0x868b8f); T.caja('casco', sg * -Lc * 0.32, 4.03, 0, 2.6, 0.22, 1.4, 0x868b8f); T.caja('negro', -sg * (h + 0.17), 2.2, 0, 0.4, 2.3, 2.1); T.caja('negro', sg * (h - 0.1), 0.72, 0, 0.7, 0.35, 2.1);
    for (const b of [-1, 1]) { const x = b * (Lc / 2 - 3.4); T.caja('negro', x, 0.62, 0, 3.1, 0.32, 2.2); for (const e of [-1.05, 1.05]) for (const z of [-0.75, 0.75]) T.tubo('rueda', [x + e, 0.45, z - 0.065], [x + e, 0.45, z + 0.065], 0.43, null, 28); }
    T.cierra(G, 'tren-'); coches.push(G);
  }
  const pon = (lat, dir, altoZ) => { coches.forEach((G, c) => { const a = lat + dir * (c ? -1 : 1) * (Lc / 2 + 0.35), z = -a; G.position.set(0, altoZ(z) + 0.02, z); G.rotation.y = dir > 0 ? Math.PI / 2 : -Math.PI / 2; G.rotation.z = 0; }); };
  return { grupo, pon, libera: T.libera };
}

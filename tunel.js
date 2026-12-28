// tunel.js — el túnel de una escena de carretera (esc.via.tunel; lo calcula tramos.js): bocas, paredes, bóveda, alumbrado, aceras, salidas de emergencia,
// teléfonos de auxilio y el monte de encima. montaTunel(g, THREE, G) → { ponTiempo(t), libera() }.
//
// Desde fuera y desde arriba se ve por dentro, como una casa de muñecas: la bóveda y las paredes solo se dibujan por su cara de dentro, y el
// monte de alrededor desaparece cuando la cámara está más alta que la bóveda. Dentro, o llegando por la carretera, está entero.
// Del catálogo oficial (RD 465/2025): S-5 «Túnel» antes de cada boca, S-980 «Salida de emergencia», S-970 «Teléfono de emergencia y extintor» y marca
// M-7.12 (galones de 3 × 1,30 m, trazo de 20 cm) como referencia de la distancia. Medidas del túnel y separación entre galones: orientativas.
import { taller } from './piezas_util.js?v=03a4bb36e0';

const lim = (x, a, b) => Math.max(a, Math.min(b, x)), suave = x => { x = lim(x, 0, 1); return x * x * (3 - 2 * x); };

export function montaTunel(g, THREE, G) {
  const N = g.tunel, grupo = new THREE.Group(); grupo.name = 'tunel'; G.add(grupo);
  const T = taller(THREE, grupo), { std, mat, mats, piel, cuad, caja, cierra, placa } = T, Hr = 3, Ht = N.alto, { u0, u1 } = N;
  const W = (u, s) => g.pavDer(u, s) + N.hastial, P = (u, der, y) => { const p = g.xy(u, -der); return [p[0], y, -p[1]]; };
  const us = []; { const n = Math.max(2, Math.round((u1 - u0) / 4)); for (let i = 0; i <= n; i++) us.push(u0 + (u1 - u0) * i / n); }
  const tinte = (r, g, b) => new THREE.Color().setRGB(r, g, b);
  // hormigón pintado por programa: base clara, manchas suaves, juntas (n × m por baldosa) y chorreones; la baldosa se repite sin que se note el corte
  const azar = s => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const hormigon = (base, fuerza, nj, mj, sem) => { const t = T.lienzo(512, 512, (c, w, h) => {
    const r = azar(sem); c.fillStyle = base; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) { const x = r() * w, y = r() * h, R = 14 + r() * 80, o = r() < 0.55, a = fuerza * (0.25 + r() * 0.75); for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) { if (x + dx + R < 0 || x + dx - R > w || y + dy + R < 0 || y + dy - R > h) continue; const q = c.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, R), k = o ? '40,36,30' : '255,253,246'; q.addColorStop(0, `rgba(${k},${a})`); q.addColorStop(1, `rgba(${k},0)`); c.fillStyle = q; c.fillRect(x + dx - R, y + dy - R, 2 * R, 2 * R); } }
    for (let i = 0; i < 9000; i++) { c.fillStyle = r() < 0.5 ? `rgba(20,18,15,${0.05 + fuerza * 0.6})` : `rgba(255,255,255,${0.04 + fuerza * 0.5})`; c.fillRect(r() * w, r() * h, 1.4, 1.4); }
    for (let i = 0; i < (mj ? 26 : 0); i++) { const x = r() * w, y = r() * h * 0.5, l = h * (0.2 + r() * 0.4), q = c.createLinearGradient(0, y, 0, y + l); q.addColorStop(0, `rgba(48,42,34,${fuerza * 0.9})`); q.addColorStop(1, 'rgba(48,42,34,0)'); c.fillStyle = q; c.fillRect(x, y, 1.5 + r() * 5, l); }
    c.fillStyle = 'rgba(30,27,23,.42)'; for (let i = 0; i < nj; i++) c.fillRect(i * w / nj, 0, 2, h); for (let i = 0; i < mj; i++) c.fillRect(0, i * h / mj, w, 2); }); if (t) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
  mat('pared', () => std(0xffffff, { map: hormigon('#d6d2c6', 0.07, 2, 1, 11), roughness: 0.55, emissive: 0xffe6bd, emissiveIntensity: 0.13 })); mat('boveda', () => std(0xffffff, { map: hormigon('#96928a', 0.12, 1, 0, 23), roughness: 0.95, emissive: 0xffdca8, emissiveIntensity: 0.05 }));
  mat('acera', () => std(0xffffff, { map: hormigon('#b3afa5', 0.1, 3, 0, 5), roughness: 0.9 })); mat('boca', () => std(0xffffff, { map: hormigon('#bcb7aa', 0.13, 2, 3, 37), roughness: 0.92 })); mat('zocalo', () => std(0x2f5d7c, { roughness: 0.5, emissive: 0x2f5d7c, emissiveIntensity: 0.12 }));
  mat('lampara', () => std(0xffffff, { emissive: 0xffe9c2, emissiveIntensity: 3.2 })); mat('color', () => std(0xffffff, { vertexColors: true, roughness: 0.55 })); mat('corte', () => std(tinte(0.75, 0.95, 1.3), { map: T.textura('./texturas/gravelly_sand_diff_1k.jpg'), roughness: 1 }));
  const verde = { map: T.textura('./texturas/grass_ground_diff_1k.jpg'), normalMap: T.textura('./texturas/grass_ground_nor_gl_1k.jpg', 1, false), roughness: 1, color: 0xc6ea9a };
  // el monte entero deja de dibujarse cuando se mira desde más arriba que la bóveda
  const seQuita = m => { m.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('void main() {', `void main() {\n  if (cameraPosition.y > ${(Ht + 0.2).toFixed(2)}) discard;`); }; return m; };
  mat('monte', () => seQuita(new THREE.MeshStandardMaterial(verde))); mat('tapa', () => seQuita(new THREE.MeshStandardMaterial(verde))); mat('canto', () => seQuita(std(0xbcb7aa, { roughness: 0.92 }))); seQuita(mats.corte);
  mat('blanco', () => std(0xe9e9e4, { roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));

  // ----- por dentro: paredes, bóveda, aceras -----
  const sec = u => { const a = W(u, 1), b = W(u, -1), c = (a - b) / 2, r = (a + b) / 2, Q = []; for (let k = 0; k <= 20; k++) { const w = Math.PI * k / 20; Q.push([c + r * Math.cos(w), Hr + (Ht - Hr) * Math.sin(w)]); } return Q; };      // de la derecha (der > 0) a la izquierda
  piel('boveda', us.map(u => sec(u).map(q => P(u, q[0], q[1]))), (i, j) => [us[i] / 5, j / 3.5]);
  for (const s of [1, -1]) {
    const f = (y0, y1, k, dd = 0) => piel(k, us.map(u => [P(u, s * (W(u, s) - dd), y0), P(u, s * (W(u, s) - dd), y1)]), (i, j) => [us[i] / 5, j * (y1 - y0) / 5], null, s < 0);
    f(0.1, 0.95, 'zocalo'); f(0.95, Hr + 0.02, 'pared');
    piel('acera', us.map(u => [P(u, s * (g.pavDer(u, s) + 0.02), -0.05), P(u, s * (g.pavDer(u, s) + 0.02), 0.15), P(u, s * (g.pavDer(u, s) + 0.17), 0.15), P(u, s * W(u, s), 0.15)]), (i, j) => [us[i] / 3, j * 0.3], null, s < 0);
    // luminarias: una fila a cada lado del eje, cada 9 m (más juntas en las bocas, donde el ojo tiene que acostumbrarse)
    for (let u = u0 + 2; u < u1 - 1.5; u += Math.min(u - u0, u1 - u) < 30 ? 3.5 : 9) { const q = sec(u), v = q[s > 0 ? 6 : 14], p = P(u, v[0] * 0.985, v[1] - 0.12), h = g.xy(u, 0)[2]; caja('color', p[0], p[1] + 0.05, p[2], 1.9, 0.1, 0.34, 0x55585c, [0, h, 0]); caja('lampara', p[0], p[1] - 0.02, p[2], 1.7, 0.06, 0.24, null, [0, h, 0]); }
  }
  // galones de distancia (M-7.12), uno cada 50 m en cada carril
  for (const s of [1, -1]) for (let c = 1; c <= (s > 0 ? g.n[0] : g.n[1]); c++) for (let u = u0 + 25; u < u1 - 10; u += 50) {
    const d0 = g.der(c, u, s), y = 0.014, a = (l, b) => P(u + s * l, s * (d0 + b), y); for (const e of [1, -1]) { const Q = [a(-1.5, e * 0.65), a(-1.5, e * 0.45), a(1.0, 0), a(1.5, 0)]; cuad('blanco', e * 1 > 0 ? Q.reverse() : Q); }
  }
  // salidas de emergencia y puestos de auxilio, a la derecha de cada sentido
  const salidas = N.salidas || [u0 + (u1 - u0) * 0.3, u0 + (u1 - u0) * 0.7];
  for (const [i, u] of salidas.entries()) {
    const s = i % 2 ? -1 : 1, p = g.xy(u, 0), h = p[2], c = P(u, s * (W(u, s) - 0.04), 1.2), dn = s > 0 ? Math.PI : 0;
    caja('color', c[0], 1.2, c[2], 1.5, 2.2, 0.08, 0x0b7a33, [0, h, 0]); const e = P(u, s * (W(u, s) - 0.09), 1.2); caja('color', e[0], 1.2, e[2], 1.24, 2.02, 0.05, 0x12a04a, [0, h, 0]); caja('color', e[0], 1.15, e[2], 0.95, 0.07, 0.12, 0xe8e8e2, [0, h, 0]);
    { const L = P(u, s * (W(u, s) - 0.16), 2.45); caja('lampara', L[0], 2.42, L[2], 1.3, 0.07, 0.12, null, [0, h, 0]); }
    const f = P(u + s * 0.0, s * (W(u, s) - 0.1), 0); placa(grupo, { x: f[0], z: f[2], giro: h + dn, sinPoste: true, alto: 3.2, placas: [{ tipo: 'S-980' }] });
    const x = P(u - s * 14, s * (W(u, s) - 0.14), 0); caja('color', x[0], 1.25, x[2], 0.7, 1.0, 0.24, 0xd8301f, [0, h, 0]); caja('color', x[0] - 0.0, 1.45, x[2], 0.42, 0.42, 0.3, 0xe9e9e4, [0, h, 0]); placa(grupo, { x: x[0], z: x[2], giro: h + dn, sinPoste: true, alto: 2.75, placas: [{ tipo: 'S-970' }] });
  }

  // ----- el monte: dos laderas, la tapa de encima de la calzada y el corte que se ve al quitarla -----
  const G0 = 0.55, Hb = Ht + 1.7, cima = u => Hb + 3.4 * suave((u - u0) / 26) * suave((u1 - u) / 26), onda = (u, d) => 0.5 * Math.sin(u * 0.13 + d * 0.21) + 0.35 * Math.sin(u * 0.31 - d * 0.17 + 1.7);
  const dis = [0, 1.5, 3.5, 6.5, 10, 15, 21, 28, 36, 45, 56, 66], uM = [u0 - 16, u0 - 12, u0 - 8, u0 - 4, u0 - 0.02, ...us.map(u => lim(u, u0 + 0.02, u1 - 0.02)), u1 + 0.02, u1 + 4, u1 + 8, u1 + 12, u1 + 16];
  const altura = (u, d) => { const fu = u < u0 ? suave((u - (u0 - 16)) / 24) * suave((d - 1.5) / 9) : u > u1 ? suave((u1 + 16 - u) / 24) * suave((d - 1.5) / 9) : lim(0.55 + 0.45 * suave(Math.min(u - u0, u1 - u) / 14) + (d < 8 ? 0.45 * (1 - suave(d / 8)) : 0), 0, 1); const h = (cima(lim(u, u0, u1)) + onda(u, d) * suave(d / 6) + 0.9 * suave(d / 9)) * (1 - suave((d - 8) / 56)); return -0.5 + (h + 0.5) * fu; };
  for (const s of [1, -1]) {
    piel('monte', uM.map(u => dis.map(d => P(u, s * (W(lim(u, u0, u1), s) + G0 + d), altura(u, d)))), (i, j, q) => [q[0] / 5, q[2] / 5], null, s < 0);
    piel('corte', us.map(u => [P(u, s * (W(u, s) + G0), Hr - 0.2), P(u, s * (W(u, s) + G0), altura(lim(u, u0 + 0.02, u1 - 0.02), 0))]), (i, j) => [us[i] / 4, j * 1.6], null, s < 0);
    piel('canto', us.map(u => [P(u, s * W(u, s), Hr), P(u, s * (W(u, s) + G0), Hr)]), (i, j) => [us[i] / 5, j * 0.12], null, s < 0);      // el canto de la pared
  }
  piel('tapa', us.map(u => { const a = W(u, 1) + G0, b = W(u, -1) + G0, y = altura(lim(u, u0 + 0.02, u1 - 0.02), 0), F = []; for (let k = 0; k <= 6; k++) { const d = a - (a + b) * k / 6; F.push(P(u, d, y + 0.5 * Math.sin(Math.PI * k / 6))); } return F; }), (i, j, q) => [q[0] / 5, q[2] / 5], null, true);

  // ----- las bocas: muro de hormigón con el hueco del túnel -----
  for (const [u, s] of [[u0, 1], [u1, -1]]) {
    const a = W(u, 1), b = W(u, -1), forma = new THREE.Shape(), hueco = new THREE.Path(), al = 7.5, y1 = Hb + 0.55, q = sec(u);      // x de la forma = metros a la derecha del sentido «+»
    forma.moveTo(-b - al, -0.6); forma.lineTo(-b - al, 2.6); forma.lineTo(-b - 2.2, y1); forma.lineTo(a + 2.2, y1); forma.lineTo(a + al, 2.6); forma.lineTo(a + al, -0.6); forma.closePath();
    hueco.moveTo(a, -0.6); for (const [x, y] of q) hueco.lineTo(x, y); hueco.lineTo(-b, -0.6); hueco.closePath(); forma.holes.push(hueco);
    const gr = 0.7, ge = new THREE.ExtrudeGeometry(forma, { depth: gr, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 1, curveSegments: 4 }), p = g.xy(u, 0), m = new THREE.Matrix4();
    { const uv = ge.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 4, uv.getY(i) / 4); }
    // la forma está en el plano XY: x → derecha del sentido «+», y → arriba, z → hacia dentro o hacia fuera de la boca
    const R = new THREE.Vector3(Math.sin(p[2]), 0, Math.cos(p[2])), U = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3().crossVectors(R, U); m.makeBasis(R, U, Z); const uz = Z.x * Math.cos(p[2]) - Z.z * Math.sin(p[2]);      // uz = +1 si z va hacia +u
    const ini = P(s > 0 ? u - 0.5 * (uz > 0 ? 1 : -1) * 1 : u + 0.5 * (uz > 0 ? -1 : 1), 0, 0); if (uz < 0) { const k = P(u + (s > 0 ? 0.2 : 0.5), 0, 0); m.setPosition(...k); } else { const k = P(u - (s > 0 ? 0.5 : 0.2), 0, 0); m.setPosition(...k); } void ini;
    T.mete('boca', ge, m);
    // aro de la boca, algo más claro, y S-5 antes de llegar
    const d = 45, uS = u - s * d, c = P(uS, s * (g.pavDer(uS, s) + 1.2), 0); placa(grupo, { x: c[0], y: -0.12, z: c[2], giro: g.xy(uS, 0)[2] - s * Math.PI / 2, placas: [{ tipo: 'S-5', bajo: 1.7 }] });
  }
  const M = cierra(grupo, 'tunel-'); { for (const k of ['tapa', 'monte', 'corte']) { const r0 = M[k], orig = r0.raycast.bind(r0); r0.raycast = (ray, l) => { if (ray.ray.origin.y <= Ht + 0.2) orig(ray, l); }; } }
  return { ponTiempo() {}, libera: T.libera };
}

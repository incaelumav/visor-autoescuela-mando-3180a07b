// mundo_dibujo.js — lo que se dibuja en «La manzana» y no está en la planta: los semáforos que cambian (también los de a pie), el balón, los conos y la sirena.
// No importa three: se le pasa. lucesManzana(THREE, material) → { grupo, ponTiempo(t) }, lo usa suelo.js.   cosasManzana(THREE) → { grupo, pon(estadoDelMundo, est, su), libera() }, lo usa libre.js.
import { NUDOS, P, lineaDe, pasoDe } from './lugar_manzana.js?v=878f00c0b1';
import { geomCruce } from './cruces.js?v=878f00c0b1';
import { texturaBalon } from './balon.js?v=878f00c0b1';
const ALTO = 0.15, DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]];
export function lucesManzana(THREE, std) {
  const grupo = new THREE.Group(), lista = [], geo = []; grupo.name = 'semaforos-manzana';
  const poste = std({ color: 0x2c3330, roughness: 0.5, metalness: 0.3 }), caja = std({ color: 0x101412, roughness: 0.6 }), G = g => (geo.push(g), g);
  const gP = G(new THREE.CylinderGeometry(0.06, 0.075, 3.7, 14)), gC = G(new THREE.BoxGeometry(0.34, 1.0, 0.24)), gCp = G(new THREE.BoxGeometry(0.28, 0.6, 0.2)), gL = G(new THREE.CylinderGeometry(0.1, 0.1, 0.03, 22).rotateX(Math.PI / 2)), gV = G(new THREE.CylinderGeometry(0.125, 0.125, 0.16, 18, 1, true, Math.PI * 0.62, Math.PI * 1.76).rotateX(Math.PI / 2)), gB = G(new THREE.CylinderGeometry(0.13, 0.15, 0.16, 14));
  const visera = std({ color: 0x0c0f0e, roughness: 0.7, side: THREE.DoubleSide }), malla = (g, m, x, y, z, ry = 0, s = true) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.rotation.y = ry; o.castShadow = s; o.receiveShadow = true; grupo.add(o); return o; };
  const LUZ = { rojo: [0x3a0e0a, 0xff2412], ambar: [0x3a2a08, 0xffa200], verde: [0x0a2e14, 0x18ff62] };
  for (const N of NUDOS) {
    if (!N.luces) continue; const falta = [0, 1, 2, 3].filter(q => !N.hay[q]), g = geomCruce({ forma: falta.length ? 'T' : 'cruz', falta: falta[0], carriles: 1, senal: N.senal, pasos: N.pasos, semaforo: { ciclo: N.luces, t0: N.t0 || 0 } });
    // mira: hacia dónde da la cara de la luz (vector en planta)
    const luces = (x, y, mira, cual, h, colores, sep, q, gente) => { const ry = Math.atan2(mira[0], -mira[1]), L = {}, dx = mira[0] * 0.13, dy = mira[1] * 0.13; colores.forEach((k, i) => { const m = L[k] = std({ color: LUZ[k][0], emissive: LUZ[k][1], emissiveIntensity: 0, roughness: 0.3 }), y0 = h + ((colores.length - 1) / 2 - i) * sep, o = malla(gL, m, x + dx, y0, -(y + dy), ry, false); if (gente) o.scale.setScalar(0.85); const v = malla(gV, visera, x + dx + mira[0] * 0.08, y0, -(y + dy + mira[1] * 0.08), ry, false); if (gente) v.scale.setScalar(0.85); }); lista.push({ L, g, q, gente }); };
    for (const q of [0, 1, 2, 3]) if (N.hay[q]) {
      const u = DIRS[q], a = P(N, q, lineaDe(N, q) - 0.4, 4.5), cara = u;      // de cara a quien llega
      malla(gP, poste, a[0], ALTO + 1.85, -a[1]); malla(gB, poste, a[0], ALTO + 0.08, -a[1]); const ry = Math.atan2(cara[0], -cara[1]), c = [a[0] + u[0] * 0.02, a[1] + u[1] * 0.02]; malla(gC, caja, c[0], ALTO + 3.14, -c[1], ry); luces(c[0], c[1], cara, 'coche', ALTO + 3.14, ['rojo', 'ambar', 'verde'], 0.3, q);
      if (N.pasos.includes(q)) for (const sg of [1, -1]) { const b = P(N, q, pasoDe(N, q) + 2 + 2.35, sg * 4.55), otro = P(N, q, pasoDe(N, q) + 4.35, -sg * 4.55), l = Math.hypot(otro[0] - b[0], otro[1] - b[1]), m = [(otro[0] - b[0]) / l, (otro[1] - b[1]) / l], ryP = Math.atan2(m[0], -m[1]); const p = malla(gP, poste, b[0], ALTO + 1.35, -b[1]); p.scale.y = 0.73; malla(gCp, caja, b[0], ALTO + 2.45, -b[1], ryP); luces(b[0] - m[0] * 0.02, b[1] - m[1] * 0.02, m, 'pie', ALTO + 2.45, ['rojo', 'verde'], 0.27, q, true); }
    }
  }
  return { grupo, ponTiempo(t) { for (const s of lista) { const l = s.gente ? s.g.luzPeaton(s.q, t) : s.g.luz(s.q, t); for (const k in s.L) s.L[k].emissiveIntensity = l === k || (s.gente && k === 'rojo' && l !== 'verde' && l !== 'parpadea') || (s.gente && k === 'verde' && l === 'parpadea' && t % 0.6 < 0.3) ? 3.2 : 0; } }, libera() { for (const g of geo) g.dispose(); } };
}
export function cosasManzana(THREE) {
  const grupo = new THREE.Group(); grupo.name = 'sucesos'; const R = 0.115, tex = texturaBalon(THREE), gB = new THREE.SphereGeometry(R, 36, 24), mB = new THREE.MeshStandardMaterial({ map: tex, bumpMap: tex, bumpScale: 0.4, roughness: 0.42 }), balon = new THREE.Mesh(gB, mB); balon.castShadow = true; grupo.add(balon); balon.visible = false; let gira = 0, ant = null;
  // conos de obra: base negra, cuerpo naranja y dos bandas que reflejan
  const naranja = new THREE.MeshStandardMaterial({ color: 0xf0550f, roughness: 0.55 }), blanca = new THREE.MeshStandardMaterial({ color: 0xf4f4f0, roughness: 0.35 }), negra = new THREE.MeshStandardMaterial({ color: 0x1a1a1c, roughness: 0.9 }), r = y => 0.135 - y * 0.155, tr = (y0, y1, m) => [new THREE.CylinderGeometry(r(y1), r(y0), y1 - y0, 24), m, (y0 + y1) / 2], piezas = [[new THREE.BoxGeometry(0.38, 0.04, 0.38), negra, 0.02], tr(0.04, 0.28, naranja), tr(0.28, 0.4, blanca), tr(0.4, 0.52, naranja), tr(0.52, 0.6, blanca), tr(0.6, 0.74, naranja)], conos = [];
  for (let i = 0; i < 6; i++) { const g = new THREE.Group(); for (const [geo, m, y] of piezas) { const o = new THREE.Mesh(geo, m); o.position.y = y; o.castShadow = o.receiveShadow = true; g.add(o); } g.visible = false; g.scale.setScalar(1.05); conos.push(g); grupo.add(g); }
  const PUESTOS = [[-3.6, 0.75], [-4.9, 0.25], [-6.2, -0.3], [-7.5, -0.95], [3.5, 0.8], [0, 1.45]];      // [metros hacia delante del camión, a su izquierda]
  return { grupo,
    pon(w, obra) {
      const s = w && w.su; if (s && s.k === 'balon') { const v = s.bv, z = R + (v > 1.6 ? Math.abs(Math.sin(w.t * 7.5)) * 0.16 * Math.min(1, v / 4.6) : 0) + (Math.abs(s.bb) > 4 ? 0.15 : 0); if (ant && balon.visible) { const d = Math.hypot(s.bx - ant[0], s.by - ant[1]); if (d < 1) gira += d / R; } balon.position.set(s.bx, z, -s.by); const c = ant ? Math.atan2(s.by - ant[1], s.bx - ant[0]) : 0; if (v > 0.05) balon.userData.c = c; balon.quaternion.setFromAxisAngle(new THREE.Vector3(-Math.sin(balon.userData.c || 0), 0, -Math.cos(balon.userData.c || 0)), gira); ant = [s.bx, s.by]; balon.visible = true; } else { balon.visible = false; ant = null; }
      const m = obra && obra.m, hay = m && !m.fuera && !m.roto; conos.forEach((c, i) => { c.visible = !!hay; if (!hay) return; const [d, l] = PUESTOS[i], co = Math.cos(m.h), se = Math.sin(m.h); c.position.set(m.x + co * d - se * l, 0, -(m.y + se * d + co * l)); });
    },
    libera() { gB.dispose(); mB.dispose(); tex.dispose(); for (const [g] of piezas) g.dispose(); for (const m of [naranja, blanca, negra]) m.dispose(); } };
}

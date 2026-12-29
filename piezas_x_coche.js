// piezas_x_coche.js — lo que se ve en escenas_x_coche.js y no estaba en las demás piezas. Lo llama piezas_nuevas.js. No importa three: se le pasa. Vale en cualquier escena o versión:
//   actuan: [persona, …]       personas que bajan y hacen cosas, con las puertas de su coche (persona_guion.js lo explica; persona_actua.js lo dibuja; planos_accion.js acerca la cámara)
//   maletero: { de: 'A', que: 'bolsa' | 'caja' | 'maletin', x, z, color, cae: 'A:suceso', mete: 'P.hecho' }   algo que va en el maletero: o se cae a la calle, o alguien lo empuja al fondo
//   matricula: { de: 'A', texto: 'GK-482-RT', pais: 'F' }     otra matrícula, delante y detrás (la de detrás se mueve con el portón)
//   grua: 'G'                  convierte ese camión rígido en una grúa de asistencia con plataforma
import { ponGuion, puertaEn, suave } from './persona_guion.js?v=20f5df1032';
import { montaActuan, hazCosa } from './persona_actua.js?v=20f5df1032';
import { creaPuertas } from './puertas.js?v=20f5df1032';
import { creaPlanos } from './planos_accion.js?v=20f5df1032';
import { estado } from './sim.js?v=20f5df1032';
import { perfil } from './tras_golpe.js?v=20f5df1032';
import { taller } from './piezas_util.js?v=20f5df1032';
const de = (esc, v, k) => (v && v[k] !== undefined ? v[k] : esc[k]);
export const hay = (sim, esc, v) => ['actuan', 'maletero', 'matricula', 'grua'].some(k => de(esc, v, k));
// dónde está cada vehículo y cada punto: carretera [u, der] o cruce [x, y]
export function ambiente(sim, cuando) {
  const g = sim.g, tramo = g.tipo === 'tramo';
  const suelo = tramo ? (x, y) => { const h = g.altura ? g.altura(x, y) || 0 : 0; if (!g.ulDe) return h; const q = g.ulDe(x, y), d = q[2] ?? -q[1], f = Math.abs(d) - g.pavDer(q[0], d < 0 ? -1 : 1); return h + (g.acera > 0 ? 0.15 * suave((f + 0.02) / 0.12) : perfil(f)); } : () => 0;
  return { cuando, suelo, pose: (id, t) => { const a = sim.actores.find(q => q.d.id === id); return a ? estado(sim, a, Math.max(0, Math.min(sim.dur, t))) : { x: 0, y: 0, h: 0 }; }, punto: q => (tramo ? g.xy(q[0], -q[1]).slice(0, 2) : q) };
}
export function monta(sim, esc, v, THREE, grupo, VEH, cuando) {
  const amb = ambiente(sim, cuando), lista = [...(esc.actuan || []), ...((v && v.actuan) || [])], M = lista.length ? montaActuan(THREE, VEH, grupo, sim, lista, amb, creaPuertas, puertaEn, ponGuion, creaPlanos) : null, P = [], G = new THREE.Group(); G.name = 'x_coche'; grupo.add(G);
  const T = taller(THREE, G), mal = de(esc, v, 'maletero'), mat = de(esc, v, 'matricula'), gr = de(esc, v, 'grua');
  if (mal) P.push(cargaSuelta(THREE, T, G, mal, amb, cuando, M)); if (mat) P.push(placas(THREE, T, mat, M)); if (gr) P.push(plataforma(THREE, T, gr));
  return { ponTiempo() {}, sobre(t, q) { if (M) M.sobre(t, q); for (const p of P) p.sobre(t, q); }, ...(M ? { plano: M.plano, giro: M.giro, ojos: M.ojos } : {}), actua: M, libera() { if (M) M.libera(); for (const p of P) p.libera(); T.libera(); G.removeFromParent(); } };
}
// Va en el maletero con el coche. Si se cae: sale por detrás, vuela, da un bote y resbala hasta pararse.
function cargaSuelta(THREE, T, G, q, amb, cuando, M) {
  const O = hazCosa(THREE, T, q.que || 'bolsa', q), tc = q.cae ? cuando(q.cae) : Infinity, tm = q.mete && M && M.hechos[q.mete] != null ? M.hechos[q.mete] : Infinity, y0 = q.y ?? 0.66, m4 = new THREE.Matrix4(), p = new THREE.Vector3(), qq = new THREE.Quaternion(), s = new THREE.Vector3(); G.add(O.G);
  let cae = null; if (tc < 1e8) { const e = amb.pose(q.de, tc), b = amb.pose(q.de, tc - 0.1), v = Math.hypot(e.x - b.x, e.y - b.y) * 10; cae = { x: e.x, y: e.y, h: e.h, v }; }
  return { sobre(t, { veh }) {
    const o = veh[q.de]; if (!o) { O.G.visible = false; return; } O.G.visible = true;
    if (t < tc) { const k = suave((t - tm - 0.35) / 1), sal = tc < 1e8 ? suave((t - tc + 0.5) / 0.5) * 0.35 : 0, tiembla = tm > 1e8 || t < tm - 6 ? Math.sin(t * 9) * 0.006 : 0; o.v.grupo.updateWorldMatrix(true, false); o.v.grupo.matrixWorld.decompose(p, qq, s); p.set((q.x ?? -1.7) + 0.34 * k - sal, y0 + tiembla, q.z ?? 0).applyMatrix4(o.v.grupo.matrixWorld); O.G.position.copy(p); O.G.quaternion.copy(qq); return; }
    const d = t - tc, T1 = 0.42, vx = cae.v * 0.62, y = d < T1 ? y0 + 0.5 * d - 0.5 * 9.8 * d * d : d < T1 + 0.32 ? 1.55 * (d - T1) - 4.9 * (d - T1) ** 2 : 0, r = 5.2, dp = vx / r, av = d < T1 ? vx * d : vx * T1 + (d - T1 < dp ? vx * (d - T1) - r * (d - T1) ** 2 / 2 : vx * vx / r / 2), g = Math.min(1, d / (T1 + dp)), x = -2.05 + av, C = Math.cos(cae.h), S = Math.sin(cae.h), z = (q.z ?? 0) + 0.25 * g, X = cae.x + C * x + S * z, Y = cae.y + S * x - C * z;
    O.G.position.set(X, amb.suelo(X, Y) + Math.max(0, y) + 0.12 * Math.sin(Math.PI * Math.min(1, g)) + 0.13 * g, -Y); O.G.rotation.set(0, cae.h + 1.1 * g, -1.45 * g);
  }, libera() { O.G.removeFromParent(); } };
}
// Matrícula: placa blanca con la franja azul y la letra del país
function placas(THREE, T, q, M) {
  const tx = T.lienzo(520, 112, (c, w, h) => { c.fillStyle = '#f6f6f2'; c.fillRect(0, 0, w, h); c.fillStyle = '#123a9a'; c.fillRect(0, 0, 50, h); if (q.pais === 'F') c.fillRect(w - 44, 0, 44, h); c.strokeStyle = '#1a1a1a'; c.lineWidth = 5; c.strokeRect(2.5, 2.5, w - 5, h - 5); c.fillStyle = '#ffffff'; c.font = '700 40px Arial, sans-serif'; c.textAlign = 'center'; c.fillText(q.pais, 26, h - 16); c.strokeStyle = '#ffd400'; c.lineWidth = 3; c.setLineDash([3, 6]); c.beginPath(); c.arc(26, 34, 14, 0, 7); c.stroke(); c.setLineDash([]); c.fillStyle = '#111'; c.font = '700 84px "Arial Narrow", Arial, sans-serif'; c.textBaseline = 'middle'; c.fillText(q.texto, w / 2 + (q.pais === 'F' ? 3 : 25), h / 2 + 5, w - 124); });
  const m = T.mat('matricula', () => T.std(0xffffff, { map: tx, roughness: 0.45 })), ge = new THREE.BoxGeometry(0.012, 0.115, 0.53); T.geos.push(ge); { const U = ge.attributes.uv, N = ge.attributes.normal; for (let i = 0; i < U.count; i++) if (Math.abs(N.getX(i)) < 0.5) U.setXY(i, 0.5, 0.02); }
  const L = { tras: new THREE.Mesh(ge, m), del: new THREE.Mesh(ge, m) }; let v0 = null, hoja = null, sit = null; L.tras.rotation.y = 0;
  const ALTO = { qashqai: [0.905, 0.555], tucson: [0.84, 0.5], peugeot_308: [0.5, 0.4] };
  const busca = v => { const a = ALTO[v.clave] || [0.8, 0.5], G = v.grupo, inv = G.matrixWorld.clone().invert(), ms = []; for (const r of G.children) if (r.name.startsWith('modelo:')) r.traverse(o => { if (o.isMesh && !/^(cristal|destello|espejo|luz)/.test(o.name)) ms.push(o); }); const ra = new THREE.Raycaster(); return [[-1, a[0]], [1, a[1]]].map(([s, y]) => { const X = [y - 0.045, y + 0.045].map(h => { let mj = null; for (const z of [-0.12, 0, 0.12]) { ra.set(new THREE.Vector3(s * 5, h, z).applyMatrix4(G.matrixWorld), new THREE.Vector3(-s, 0, 0).transformDirection(G.matrixWorld)); const c = ra.intersectObjects(ms, false)[0]; if (c) { const x = c.point.clone().applyMatrix4(inv).x; mj = mj == null ? x : s < 0 ? Math.min(mj, x) : Math.max(mj, x); } } return mj ?? s * 2.1; }); return { x: (X[0] + X[1]) / 2 + s * 0.012, y, inc: Math.atan2(X[0] - X[1], 0.09) }; }); };
  return { sobre(t, { veh }) {
    const o = veh[q.de]; if (!o || o.v.clave === undefined || !o.v.grupo.children.some(c => c.name.startsWith('modelo:'))) return; const h = M && M.hojas(q.de), gr = h && h.hojas.porton; if (v0 === o.v && hoja === gr) return; if (v0 !== o.v) { if (gr) return; o.v.grupo.updateWorldMatrix(true, true); sit = busca(o.v); } v0 = o.v; hoja = gr;
    const [b, a] = sit; L.del.position.set(a.x, a.y, 0); L.del.rotation.set(0, 0, a.inc); L.del.scale.x = 1; o.v.grupo.add(L.del); L.tras.rotation.set(0, 0, b.inc); if (gr) { L.tras.position.set(b.x - gr.piv[0], b.y - gr.piv[1], -gr.piv[2]); gr.gr.add(L.tras); } else { L.tras.position.set(b.x, b.y, 0); o.v.grupo.add(L.tras); }
  }, libera() { L.tras.removeFromParent(); L.del.removeFromParent(); } };
}
// La grúa de asistencia: el camión rígido sin su caja, con una plataforma de aluminio, rampas, cabrestante y puente de luces
function plataforma(THREE, T, id) {
  let v0 = null; const cambiadas = [], ocultas = [], R = new THREE.Group(); R.name = 'plataforma';
  const met = T.mat('plat', () => T.std(0x9aa0a5, { roughness: 0.45, metalness: 0.6 })), osc = T.mat('platO', () => T.std(0x24272b, { roughness: 0.7 })), ama = T.mat('platA', () => T.std(0xf0b400, { roughness: 0.55 })), am = T.mat('platL', () => T.std(0xff9a10, { roughness: 0.3, emissive: 0xff8a00, emissiveIntensity: 0.6 }));
  T.caja('plat', -1.35, 1.1, 0, 6.5, 0.1, 2.5); for (const s of [-1, 1]) { T.caja('platA', -1.35, 1.18, s * 1.23, 6.5, 0.12, 0.06); for (let i = 0; i < 9; i++) T.caja('platO', -4.2 + i * 0.7, 1.153, s * 0.72, 0.34, 0.012, 0.42); T.caja('plat', -4.85, 0.86, s * 0.75, 0.12, 0.9, 0.55, null, [0, 0, 0.32]); }
  T.caja('platO', 1.72, 1.5, 0, 0.1, 0.8, 2.3); T.caja('platA', 1.72, 1.93, 0, 0.12, 0.08, 2.36); T.tubo('platO', [1.45, 1.33, -0.35], [1.45, 1.33, 0.35], 0.14, null, 18); T.caja('platO', 1.45, 1.22, 0, 0.4, 0.16, 0.9); T.cierra(R, 'grua:');
  return { sobre(t, { veh }) {
    const o = veh[id]; if (!o || v0 === o.v) return; const g = o.v.grupo; if (!g.children.some(c => c.name === 'cabeza')) return; v0 = o.v;
    g.traverse(m => { let p = m; while (p && p !== g) { if (p.name === 'cabeza' || p.name === 'rueda') return; p = p.parent; } if (m.isSprite || (m.isMesh && /^(luz|destello)/.test(m.name) && m.position.y > 3.3)) { if (m.position.y > 3.3) { ocultas.push(m); m.visible = false; m.userData.veia = m.material; } return; } if (!m.isMesh || !m.geometry.attributes.position) return; const P = m.geometry.attributes.position, ix = m.geometry.index, n = ix ? ix.count : P.count, L = [];
      for (let i = 0; i < n; i += 3) { const k = [0, 1, 2].map(j => (ix ? ix.getX(i + j) : i + j)), y = Math.max(P.getY(k[0]), P.getY(k[1]), P.getY(k[2])), x = (P.getX(k[0]) + P.getX(k[1]) + P.getX(k[2])) / 3; if (y > 1.12 && x < 2.2) continue; L.push(...k); }
      if (L.length < n) { const ge = new THREE.BufferGeometry(); for (const a in m.geometry.attributes) ge.setAttribute(a, m.geometry.attributes[a]); ge.setIndex(L); ge.userData.version = true; cambiadas.push([m, m.geometry]); m.geometry = ge; } }); g.add(R);
  }, libera() { for (const [m, ge] of cambiadas) { m.geometry.dispose(); m.geometry = ge; } for (const m of ocultas) m.visible = true; R.removeFromParent(); } };
}

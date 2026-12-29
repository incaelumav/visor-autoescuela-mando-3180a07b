// piezas_x_masivo.js — lo que se ve en escenas_x_masivo.js y no estaba en las demás piezas. Lo llama piezas_nuevas.js. No importa three: se le pasa.
//   esc.semLibres  semáforos de semaforos_piezas.js puestos por su sitio en el plano: { tipo: 'circular', x, y, hacia: [dx, dy], verde: [[t0, t1], …] }
//   variante.pitan  quién toca el claxon y cuándo: [{ en: 'B', t: [[desde, hasta], …] }]. Se ve: tres ondas blancas que salen del morro.
//   esc.fondo   tráfico de fondo (trafico_fondo.js lo calcula y trafico_dibujo.js lo dibuja). En un teléfono, la mitad de coches.
import { estado } from './sim.js?v=878f00c0b1';
import { traficoDe } from './trafico_fondo.js?v=878f00c0b1';
import { montaTrafico } from './trafico_dibujo.js?v=878f00c0b1';
import { creaSemaforos } from './semaforos_piezas.js?v=878f00c0b1';
import { cortaCampo } from './corte_suelo.js?v=878f00c0b1';
import { montaCalles, montaTunel } from './calle_nueva.js?v=878f00c0b1';
const telefono = () => typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 1030;
export const hay = (sim, esc, v) => !!(esc.fondo || (v && v.pitan) || (v && v.fondo) || (sim.g.corte && (sim.g.corte.calles.length || sim.g.bajo)));      // true si esta escena usa alguna pieza de aquí
export function monta(sim, esc, v, THREE, grupo, VEH, cuando) {
  const L = [], T = traficoDe(sim, esc, v, { mitad: telefono() });
  if (T) { const g = sim.g, h = (x, y, r) => (g.altura ? g.altura(x, y, r) || 0 : 0); L.push(montaTrafico(T, THREE, grupo, { alto: h, cabeceo: g.cabeceoEn ? (x, y, r) => g.cabeceoEn(x, y, r) || 0 : null })); }
  if (sim.g.corte && sim.g.corte.calles.length) L.push(montaCalles(THREE, grupo, sim.g));
  if (sim.g.bajo) { L.push(montaTunel(THREE, grupo, sim.g.bajo)); let deja = null; L.push({ ponTiempo() { if (deja) return; let e = grupo; while (e.parent) e = e.parent; if (e.isScene) deja = cortaCampo(e, sim.g.corte); }, libera() { if (deja) deja(); } }); }
  if (esc.semLibres) L.push(creaSemaforos(THREE, grupo, esc.semLibres));
  const P = v && v.pitan; if (P) L.push(claxon(sim, P, THREE, grupo));
  return { trafico: T, ponTiempo(t) { for (const x of L) x.ponTiempo(t); }, libera() { for (const x of L) x.libera(); } };
}
function claxon(sim, lista, THREE, grupo) {
  const G = new THREE.Group(); G.name = 'claxon'; grupo.add(G); const geo = new THREE.RingGeometry(0.93, 1, 40, 1, -0.75, 1.5), mats = [], L = lista.map(q => {
    const a = sim.actores.find(x => x.d.id === q.en), g = new THREE.Group(); G.add(g);
    const o = [0, 1, 2].map(i => { const m = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }), x = new THREE.Mesh(geo, m); mats.push(m); x.rotation.x = -Math.PI / 2; x.position.y = i * 0.12; x.raycast = () => {}; g.add(x); return x; }); return { q, a, g, o };
  });
  return { ponTiempo(t) { for (const { q, a, g, o } of L) { const z = a && q.t.find(z => t >= z[0] && t <= z[1] + 0.35); g.visible = !!z; if (!z) continue; const e = estado(sim, a, t), d = a.T.L / 2 - 0.3; g.position.set(e.x + Math.cos(e.h) * d, 0.75, -(e.y + Math.sin(e.h) * d)); g.rotation.y = e.h; o.forEach((x, i) => { const f = ((t - z[0]) * 1.7 + i / 3) % 1, s = 0.5 + f * 2.6; x.scale.set(s, s, 1); x.material.opacity = 0.85 * (1 - f) * (t > z[1] ? Math.max(0, 1 - (t - z[1]) / 0.35) : 1); }); } },
    libera() { geo.dispose(); mats.forEach(m => m.dispose()); G.removeFromParent(); } };
}

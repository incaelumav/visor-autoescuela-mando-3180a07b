// piezas_n_maniobras.js — lo que se ve en «Maniobras y coches automáticos» y no estaba en las demás piezas. Lo llama piezas_nuevas.js. No importa three: se le pasa.
//   barre: ['A', …] (escena o versión, en un cruce)      en el suelo, lo que va barriendo el morro de ese vehículo mientras da marcha atrás: en naranja lo ya barrido y,
//                                                        más claro, lo que le queda. Todo sale del segundo t: vale hacia atrás y a saltos.
import { estado, DT } from './sim.js?v=b1ab9f6d64';
const de = (esc, v, k) => (v && v[k]) || (esc && esc[k]);
export const hay = (sim, esc, v) => !!(de(esc, v, 'barre') && sim.g.tipo === 'cruce');
export function monta(sim, esc, v, THREE, grupo) {
  const G = new THREE.Group(); G.name = 'barrido'; grupo.add(G); const tira = [], L = [];
  for (const id of de(esc, v, 'barre')) {
    const a = sim.actores.find(q => q.d.id === id); if (!a || typeof document === 'undefined') continue;
    // la tira de delante del vehículo (del eje delantero al morro) en cada instante de la marcha atrás
    const l = a.T.L / 2, w = a.T.W / 2, F = []; for (let t = 0; t < sim.dur; t += Math.max(DT, 0.1)) { const e = estado(sim, a, t); if (!(e.v < -0.05)) continue; const c = Math.cos(e.h), s = Math.sin(e.h); F.push({ t, p: [[l, w], [l, -w], [l - 0.95, -w], [l - 0.95, w]].map(([x, y]) => [e.x + c * x - s * y, e.y + s * x + c * y]) }); }
    if (!F.length) continue;
    const X = F.flatMap(f => f.p.map(q => q[0])), Y = F.flatMap(f => f.p.map(q => q[1])), x0 = Math.min(...X) - 0.3, x1 = Math.max(...X) + 0.3, y0 = Math.min(...Y) - 0.3, y1 = Math.max(...Y) + 0.3, E = 72, cv = document.createElement('canvas'); cv.width = Math.ceil((x1 - x0) * E); cv.height = Math.ceil((y1 - y0) * E);
    const c = cv.getContext('2d'), tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4;
    const geo = new THREE.PlaneGeometry(x1 - x0, y1 - y0), mat = new THREE.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 }), m = new THREE.Mesh(geo, mat);
    m.rotation.x = -Math.PI / 2; m.position.set((x0 + x1) / 2, 0.035, -(y0 + y1) / 2); m.renderOrder = 3; m.raycast = () => {}; m.name = 'barrido-morro'; G.add(m); tira.push(geo, mat, tx);
    const forma = (A, B, color) => {      // unión de lo barrido entre dos posiciones seguidas: opaca en el lienzo, para que no se sume; la transparencia la pone el final
      c.fillStyle = c.strokeStyle = color; c.lineWidth = 1.5; const P = p => [(p[0] - x0) * E, (y1 - p[1]) * E];
      for (const Q of B ? [A.p, B.p, ...[0, 1, 2, 3].map(i => [A.p[i], A.p[(i + 1) % 4], B.p[(i + 1) % 4], B.p[i]])] : [A.p]) { c.beginPath(); Q.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](...P(p))); c.closePath(); c.fill(); c.stroke(); }
    };
    let ant = -1;
    L.push(t => {
      const k = F.filter(f => f.t <= t).length; m.visible = t >= F[0].t - 1.6; if (k === ant) return; ant = k;
      c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, cv.width, cv.height);
      for (let i = 0; i < F.length; i++) forma(F[i], F[i + 1], '#ffd9a8'); for (let i = 0; i < k; i++) forma(F[i], i + 1 < k ? F[i + 1] : null, '#ff7a1a');
      c.globalCompositeOperation = 'destination-in'; c.fillStyle = 'rgba(0,0,0,.62)'; c.fillRect(0, 0, cv.width, cv.height); tx.needsUpdate = true;
    });
  }
  return { ponTiempo(t) { for (const f of L) f(t); }, libera() { for (const x of tira) x.dispose(); G.removeFromParent(); } };
}

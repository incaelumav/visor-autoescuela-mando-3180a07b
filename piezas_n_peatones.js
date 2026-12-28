// piezas_n_peatones.js — lo que se ve en «Peatones: segunda mirada» y no estaba en las demás piezas. Lo llama piezas_nuevas.js. No importa three: se le pasa.
// La plataforma única (cruce.plataforma: true): adoquín de lado a lado a la altura de la acera, rigola de desagüe donde estaría el bordillo y bolardos sueltos.
import { taller } from './piezas_util.js?v=b1ab9f6d64';
const PASILLO = [22.6, 30];      // tramo sin bolardos en el brazo sur: por ahí cruza la gente
const alzados = sim => sim.actores.filter(a => a.d.alza);
export const hay = (sim, esc, v) => !!(sim.g && sim.g.plataforma) || alzados(sim).length > 0;      // true si esta escena usa alguna pieza de aquí
// alza: metros que va levantada la carrocería de un vehículo parado (una furgoneta de tracción total): sube todo y las ruedas crecen lo justo para seguir en el suelo
function levanta(sim) {
  const hecho = new Map();
  return { ponTiempo(t) {}, libera() { for (const [o, L] of hecho) { o.position.y -= L.h; for (const [r, s, y] of L.r) { r.scale.copy(s); r.position.y = y; } } hecho.clear(); },
    sobre(t, { veh }) {
      for (const a of alzados(sim)) {
        const q = veh[a.d.id], G = q && q.v && q.v.grupo, M = G && G.children.find(o => o.name.startsWith('modelo:')); if (!M || hecho.has(M)) continue;      // el modelo tarda en llegar: se mira en cada fotograma
        const h = a.d.alza, r = M.children.filter(o => o.name === 'rueda').map(o => [o, o.scale.clone(), o.position.y]); hecho.set(M, { h, r }); M.position.y += h;
        for (const [o, , y] of r) { const R = y + h * 0.4; o.scale.multiplyScalar(R / y); o.position.y = R - h; }
      }
    } };
}
export function monta(sim, esc, v, THREE, grupo, VEH, cuando) {
  if (!sim.g.plataforma) return levanta(sim);
  const g = sim.g, G = new THREE.Group(); G.name = 'plataforma-unica'; grupo.add(G); const T = taller(THREE, G), Y = 0.028, h = g.hw[3], LARGO = 118;
  const adoquin = (clave, tono, vario, an, al) => T.mat(clave, () => {
    const t = T.lienzo(512, 512, (x, w) => {
      let z = 17; const az = () => (z = (z * 16807) % 2147483647) / 2147483647; x.fillStyle = '#85807a'; x.fillRect(0, 0, w, w); const nx = an, ny = al, px = w / nx, py = w / ny;
      for (let j = 0; j < ny; j++) for (let i = -1; i < nx; i++) { const q = az() * vario - vario / 2, c = tono.map(k => Math.round(k + q)), x0 = (i + (j % 2) / 2) * px; x.fillStyle = `rgb(${c})`; x.fillRect(x0 + 1.5, j * py + 1.5, px - 3, py - 3); if (x0 + px > w) x.fillRect(x0 - w + 1.5, j * py + 1.5, px - 3, py - 3); }
      for (let i = 0; i < 3000; i++) { x.fillStyle = az() < 0.5 ? 'rgba(255,250,240,.06)' : 'rgba(40,36,32,.07)'; x.fillRect(az() * w, az() * w, 2, 2); }
    });
    if (t) t.wrapS = t.wrapT = THREE.RepeatWrapping; return T.std(0xffffff, { map: t, color: t ? 0xffffff : 0xa49c92, roughness: 0.92, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
  });
  adoquin('paso', [158, 146, 132], 22, 8, 16); adoquin('rigola', [112, 108, 104], 14, 4, 4); T.mat('bolardo', () => T.std(0x2b2f33, { roughness: 0.45, metalness: 0.55 })); T.mat('aro', () => T.std(0xd9dadb, { roughness: 0.35, metalness: 0.4 }));
  // rectángulo tumbado (x0..x1, y0..y1 del plano) con la textura a su tamaño: 2 m por repetición
  const losa = (k, x0, y0, x1, y1, y, m = 2) => T.cuad(k, [[x0, y, -y0], [x1, y, -y0], [x1, y, -y1], [x0, y, -y1]], [[x0 / m, y0 / m], [x1 / m, y0 / m], [x1 / m, y1 / m], [x0 / m, y1 / m]]);
  const b = h + 0.02; losa('paso', -b, -LARGO, b, LARGO, Y); losa('paso', -LARGO, -b, -b, b, Y); losa('paso', b, -b, LARGO, b, Y);
  const e = h + g.rc + 0.4; for (const s of [-1, 1]) for (const c of [-1, 1]) {      // la rigola, a los dos lados de cada calle, hasta la esquina; y el chaflán de cada esquina
    const o = (x0, y0, x1, y1) => losa('rigola', Math.min(x0, x1), Math.min(y0, y1), Math.max(x0, x1), Math.max(y0, y1), Y + 0.006, 0.8);
    o(s * (h - 0.05), c * e, s * (h + 0.35), c * LARGO); o(c * e, s * (h - 0.05), c * LARGO, s * (h + 0.35));
    losa('paso', Math.min(s * h, s * (e + 0.5)), Math.min(c * h, c * (e + 0.5)), Math.max(s * h, s * (e + 0.5)), Math.max(c * h, c * (e + 0.5)), Y - 0.002);      // la esquina, sin escalón
    for (const [d0, d1] of [[0.34, 0.85]]) { losa('paso', Math.min(s * (h + d0), s * (h + d1)), Math.min(c * e, c * LARGO), Math.max(s * (h + d0), s * (h + d1)), Math.max(c * e, c * LARGO), Y); losa('paso', Math.min(c * e, c * LARGO), Math.min(s * (h + d0), s * (h + d1)), Math.max(c * e, c * LARGO), Math.max(s * (h + d0), s * (h + d1)), Y); }
    for (let a = e + 1.5; a < 70; a += 3) for (const q of [0, 1]) { if (!q && c < 0 && a > PASILLO[0] && a < PASILLO[1]) continue; const d = s * (h + 1.05), x = q ? c * a : d, y = q ? d : c * a;
      T.tubo('bolardo', [x, 0, -y], [x, 0.86, -y], 0.055, null, 18, 0.05); T.tubo('aro', [x, 0.74, -y], [x, 0.8, -y], 0.0535, null, 18); T.tubo('bolardo', [x, 0.86, -y], [x, 0.9, -y], 0.05, null, 18, 0.02); }
  }
  T.cierra(G, 'plataforma-'); return { ponTiempo(t) {}, libera() { T.libera(); G.removeFromParent(); } };
}

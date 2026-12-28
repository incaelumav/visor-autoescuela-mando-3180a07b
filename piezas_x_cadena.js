// piezas_x_cadena.js — lo que se ve en escenas_x_cadena.js y no estaba en las demás piezas. Lo llama piezas_nuevas.js. No importa three: se le pasa.
//   esc.separador: { u0, u1, der }                bordillo bajo entre el carril bici y la calzada
//   esc.tira: { quien, t, hasta }                 el perro que tira de la correa y ladra (da saltos cortos sin moverse del sitio; la correa se tensa)
import { taller } from './piezas_util.js?v=b40e90f3d2';
export const hay = (sim, esc, v) => !!(esc.separador || esc.tira);      // true si esta escena usa alguna pieza de aquí

export function monta(sim, esc, v, THREE, grupo, VEH, cuando) {
  const G = new THREE.Group(); G.name = 'cadena'; grupo.add(G); const T = taller(THREE, G);
  if (esc.separador) {
    const { u0, u1, der } = esc.separador; T.mat('bordillo', () => T.std(0xb9b6ad, { roughness: 0.9 })); T.mat('hito', () => T.std(0x3b3f45, { roughness: 0.7 })); T.mat('banda', () => T.std(0xe9e9e4, { roughness: 0.5 }));
    for (let u = u0; u < u1; u += 2) T.caja('bordillo', u + 0.95, 0.06, der, 1.9, 0.12, 0.2);      // piezas de dos metros con su junta
    for (let u = u0 + 5; u < u1; u += 10) { T.tubo('hito', [u, 0.12, der], [u, 0.72, der], 0.04); T.tubo('banda', [u, 0.52, der], [u, 0.62, der], 0.043); }
    T.cierra(G, 'separador-');
  }
  const q = esc.tira; let R = null;
  const perro = veh => {      // se busca una vez: el perro es lo que no es ni la persona ni la correa
    const o = veh[q.quien]; if (!o) return null; const g = o.v.grupo, c = g.getObjectByName('correa'); if (!c) return null;
    const hijos = (c.parent || g).children, i = hijos.indexOf(c), P = hijos[i - 1]; if (!P) return null; const p = c.geometry.attributes.position;
    return { P, x: P.position.x, y: P.position.y, p, base: p.array.slice(), n: 14, l: 5 };
  };
  return { ponTiempo(t) {},
    sobre(t, { veh }) {
      if (!q) return; if (!R || !veh[q.quien] || R.g !== veh[q.quien].v.grupo) { R = perro(veh); if (!R) return; R.g = veh[q.quien].v.grupo; }
      const f = Math.max(0, Math.min(1, (t - q.t) / 0.5, (q.hasta - t) / 0.6)), s = Math.abs(Math.sin((t - q.t) * 5.2)), a = f * (0.07 + 0.2 * s), dx = f * (0.24 + 0.07 * s), B = R.base, k0 = R.n * R.l * 3;
      R.P.rotation.z = a; R.P.position.set(R.x + dx, R.y + 0.3 * Math.sin(a), R.P.position.z);
      let bx = 0, by = 0; for (let j = 0; j < R.l; j++) { bx += B[k0 + j * 3] / R.l; by += B[k0 + j * 3 + 1] / R.l; }      // el collar
      const lx = bx - R.x, ly = by - R.y, mx = dx + lx * (Math.cos(a) - 1) - ly * Math.sin(a), my = 0.3 * Math.sin(a) + lx * Math.sin(a) + ly * (Math.cos(a) - 1);
      for (let i = 0; i <= R.n; i++) { const w = i / R.n, sube = f * 0.6 * w * (1 - w); for (let j = 0; j < R.l; j++) { const k = (i * R.l + j) * 3; R.p.array[k] = B[k] + mx * w; R.p.array[k + 1] = B[k + 1] + my * w + sube; R.p.array[k + 2] = B[k + 2]; } }
      R.p.needsUpdate = true;
    },
    libera() { T.libera(); G.removeFromParent(); } };
}

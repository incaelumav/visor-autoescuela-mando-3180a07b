// detalle_vallas.js — cerramientos de parcela que faltaban (d/vallas.json, de lugares/denia_entera/detalle/vallas.mjs). Los dibuja y les da choque cosas.js, como las demás tapias.
// Medido: la línea (parcelario del Catastro, INSPIRE) y que en la ortofoto haya borde o seto justo ahí. Supuesto (e:1): material, altura y la puerta donde no hay vado.
// d/muros_mueve.json (muros.mjs): tapias y vallas que pasaban por encima de una plaza donde se ven coches; se apartan lo justo o se abren.
import { sitioDe } from './a_mano_datos.js?v=d722a7b168';
const baja = f => fetch(new URL(f, import.meta.url)).then(r => r.json()).catch(() => ({})), [V, M] = await Promise.all([baja('../denia/d/vallas.json'), baja('../denia/d/muros_mueve.json')]);
// barandillas (OSM: fence_type=railing) sin altura apuntada: son de la altura de la mano, no una reja de 1,7 m. Primer punto de cada una
const BARANDA = [[-289.09, 180.42], [70.38, -615.22], [69.58, -613.46]];
// medido en foto (cerramiento con seto por fuera, no tapia lisa): murete bajo, malla metálica gris y seto en la línea de la calle. [tipo, x, y del primer punto, lo que va en su lugar]
const CON_SETO = (dentro, calle) => [[0, 0.45, ...dentro], [2, 1.75, ...dentro], [3, 0.8, ...calle]];
const CAMBIA = { '5_6': [[0, -336.44, -489.52, CON_SETO([-336.84, -489.82, -323.02, -508.7], [-336.44, -489.52, -322.62, -508.39])], [0, -322.62, -508.39, 'curva']] };
const CURVA = { corta: CON_SETO([-323.02, -508.7, -315.98, -516.95, -316.74, -520.2], [-322.62, -508.39, -315.48, -516.86, -316.26, -520.31]), larga: [[0, 0.45, -323.02, -508.7, -338.03, -507.25], [2, 1.75, -323.02, -508.7, -338.03, -507.25], [0, 0, -338.03, -507.25, -339.08, -558.21]] };
const cerco = (k, u) => { const c = CAMBIA[k]?.find(c => c[0] === u[0] && Math.abs(c[1] - u[2]) < 0.02 && Math.abs(c[2] - u[3]) < 0.02); return !c ? [u] : c[3] !== 'curva' ? c[3] : u[4] < -330 ? CURVA.larga : CURVA.corta; };
export function ponVallas(t) { const k = t.i + '_' + t.j, v = V[k], J = t.json, libre = (x, y) => !sitioDe(x, y); if (!J) return; if (v) { (J.u ||= []).push(...v.u.filter(u => libre((u[2] + u[4]) / 2, (u[3] + u[5]) / 2))); (J.g ||= []).push(...v.g.filter(g => libre(g[0], g[1]))); }
  if (J.u) for (const u of J.u) if (u[0] === 2 && !u[1] && BARANDA.some(b => Math.hypot(u[2] - b[0], u[3] - b[1]) < 1)) u[1] = 1.05;
  if (M[k] && J.u) J.u = J.u.flatMap(u => { const m = M[k].find(m => m[0] === u[0] && m[3] === u.length && Math.abs(m[1] - u[2]) < 0.02 && Math.abs(m[2] - u[3]) < 0.02); return m ? m[4].map(l => [u[0], u[1], ...l]) : [u]; }); if (CAMBIA[k] && J.u) J.u = J.u.flatMap(u => cerco(k, u)); }

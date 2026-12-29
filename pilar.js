// pilar.js — lo que el pilar del parabrisas le tapa a un conductor. Sin three.js: lo usan sim.js (escenas con «pilar») y prueba_pilar.mjs.
// Cuando dos trayectorias se van a cruzar y los dos avanzan acompasados, el otro se ve siempre en la misma dirección. Si esa dirección es la del
// pilar, no se le ve en ningún momento. Las cuentas son las de queVe() (sim.js), con los mismos nueve puntos del cuerpo que mira comoVe() en app.js.
import { DT, rects, queVe, VISION, estado } from './sim.js?v=c841c89929';

// → { z: 'pilar' (no se le ve nada, y es por el pilar) | 'parte' | 'directo' | lo que diga queVe, tapa: qué parte de él queda detrás del pilar (0 a 1),
//     d: metros del ojo a él, ang: en qué dirección lo tiene (grados; positivo, a la izquierda), v y vb: km/h de cada uno }
export function quien(sim, a, b, t) {
  const ea = estado(sim, a, t), eb = estado(sim, b, t), tapan = []; let pil = 0, dir = 0, n = 0, otra = '';
  for (const o of sim.actores) if (o !== a && o !== b && o.T.alto) for (const R of rects(o.d.tipo, estado(sim, o, t))) tapan.push({ ...R, de: o.d.id });
  for (const R of rects(b.d.tipo, eb)) {
    const c = Math.cos(R.h), s = Math.sin(R.h);
    for (const ux of [-0.9, 0, 0.9]) for (const uy of [-0.9, 0, 0.9]) {
      const r = queVe(a.d.tipo, ea, R.x + c * ux * R.L / 2 - s * uy * R.W / 2, R.y + s * ux * R.L / 2 + c * uy * R.W / 2, tapan); n++;
      if (r.z === 'directo') dir++; else if (r.via === 'pilar') pil++; else otra = r.z === 'ciego' ? r.via : r.z;
    }
  }
  const O = VISION[a.d.tipo].ojo, k = ea.cab || [0, 0], c = Math.cos(ea.h), s = Math.sin(ea.h), dx = eb.x - ea.x, dy = eb.y - ea.y, fx = dx * c + dy * s - O[0] - k[0], fy = -dx * s + dy * c - O[1] - k[1];
  return { z: pil && !dir ? 'pilar' : dir >= n / 2 ? 'directo' : dir ? 'parte' : otra, tapa: pil / n, d: Math.hypot(fx, fy), ang: Math.atan2(fy, fx) * 180 / Math.PI, v: ea.v * 3.6, vb: eb.v * 3.6 };
}

// esc.pilar: ['A', 'C'] = añade a los sucesos cuándo desaparece C detrás del pilar de A («C:tapado») y cuándo se le vuelve a ver para no perderlo más
// («C:aparece»), para que los textos salgan justo cuando pasa. Los huecos de menos de medio segundo no cuentan, ni lo que pase cuando el otro ya ha terminado de cruzar.
export function apuntaPilar(sim, [idA, idB]) {
  const a = sim.actores.find(x => x.d.id === idA), b = sim.actores.find(x => x.d.id === idB); if (!a || !b) return sim;
  const ch = sim.eventos.find(e => e.tipo === 'choque' || (e.tipo === 'sale' && e.id === idB)), fin = ch ? ch.t : sim.dur, P = 2 * DT; let ini = null, ult = null; const L = [];
  for (let t = 0; t < fin; t += P) {
    const q = quien(sim, a, b, t); if (Math.abs(q.ang) > 95) break;      // ya ha quedado atrás o al lado: el pilar no pinta nada
    if (q.z === 'pilar') { if (ini == null) ini = t; ult = t; } else if (ini != null && t - ult > 0.5) { L.push([ini, ult]); ini = null; }
  }
  if (ini != null) L.push([ini, ult]);
  const buenos = L.filter(([x, y]) => y - x > 0.8); if (!buenos.length) return sim;
  sim.tapa = buenos; sim.eventos.push({ t: Math.max(0.05, buenos[0][0]), tipo: 'tapado', id: idB });
  const f = buenos.at(-1)[1] + P; if (f < fin - 0.05) sim.eventos.push({ t: f, tipo: 'aparece', id: idB });
  sim.eventos.sort((x, y) => x.t - y.t); return sim;
}

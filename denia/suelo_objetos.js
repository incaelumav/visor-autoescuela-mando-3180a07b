// suelo_objetos.js — cada cosa en su sitio: apliques en su pared, nada dentro de una casa ni en el carril, y los arreglos sueltos leídos en la ortofoto. Lo usa cosas.js después de aLaAcera; lo repasa lugares/herramientas/objetos_sanos.mjs.
import { sitioEnAcera } from './detalle_acera.js?v=5b26c4c451';
import { sitioDe } from './a_mano_datos.js?v=5b26c4c451';
const hyp = Math.hypot, AP = 0.2;      // el aplique, a 0,2 m de la línea de la casa: su brazo llega 0,3 m hacia dentro
// setos leídos en la ortofoto [alto, x0, y0, x1, y1, …]: el del jardín de la escuela de música
const SETOS = [[0.85, 584.6, 16.9, 587.2, 18.8, 590, 20.9]];
// alcorques sin árbol en mitad de un aparcamiento [x, y]
const SIN_ARBOL = [[-80.25, -569.75], [-66.75, -575.75]];
// aplique que una casa añadida después (edificios_mas.json) dejaba metido en su esquina [x, y, x nueva, y nueva, rumbo]
const APLIQUES = [[6.99, -179.04, 7.15, -179.35, -0.95]];
const casa = (S, x, y) => { const d = S.dist(x, y); return d.hay ? d.edificio : 9; };
/** Hacia dónde se aleja uno de la pared: [ux, uy], o null si no se nota. */
function fueraDe(S, x, y) { let bx = 0, by = 0; for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, v = casa(S, x + Math.cos(a) * 0.6, y + Math.sin(a) * 0.6); bx += Math.cos(a) * v; by += Math.sin(a) * v; } const l = hyp(bx, by); return l > 0.3 ? [bx / l, by / l] : null; }
/** Aplique [x, y, rumbo, 2]: a su pared si está a menos de 2,6 m; si no, false. */
function aSuPared(S, q) { let [x, y] = q; for (let n = 0; n < 6; n++) { const u = fueraDe(S, x, y), d = casa(S, x, y); if (!u) return false; if (Math.abs(d - AP) < 0.04) { if (hyp(x - q[0], y - q[1]) > 2.6) return false; const e = casa(S, x + u[0] * 0.75, y + u[1] * 0.75); if (e < 0.6) return false; q[0] = x; q[1] = y; q[2] = Math.atan2(u[1], u[0]); return true; } x += u[0] * (AP - d); y += u[1] * (AP - d); } return false; }
/** El sitio con acera más próximo que no esté dentro de una casa. */
function acera(S, x, y, R) { let m = 1e9, o = null; for (let r = 0.2; r <= R && r < m; r += 0.2) for (let k = 0; k < 24; k++) { const a = k * Math.PI / 12, X = x + Math.cos(a) * r, Y = y + Math.sin(a) * r, d = S.dist(X, Y); if (!d.hay || d.edificio < 0.35 || d.agua < 1 || !d.losas && (d.calzada < 0.42 || d.acera > 0)) continue; m = r; o = [X, Y]; } return o; }
/** Farola leída en la foto junto a una mediana estrecha: al centro de la mediana si la hay a menos de 1,6 m. */
function aLaMediana(S, q) { const d = S.dist(q[0], q[1]); if (!d.hay || d.losas || d.calzada > 0.3) return; let m = 0.2, o = null; for (let r = 0.1; r <= 1.6; r += 0.1) for (let k = 0; k < 24; k++) { const a = k * Math.PI / 12, X = q[0] + Math.cos(a) * r, Y = q[1] + Math.sin(a) * r, e = S.dist(X, Y), v = e.calzada - r * 0.05; if (v > m && e.edificio > 0.35 && e.agua > 1) { m = v; o = [X, Y]; } } if (o) { q[0] = o[0]; q[1] = o[1]; } }
export function objetosEnSuSitio(t, S) {
  const J = t.json, n = { pared: 0, poste: 0, fuera: 0, quitadas: 0 }; if (!J || J.enSitio) return n; J.enSitio = n;
  J.f = (J.f || []).filter(q => { if (sitioDe(q[0], q[1])) return true; if (q[3] === 2) { if (aSuPared(S, q)) { const p = APLIQUES.find(p => hyp(p[0] - q[0], p[1] - q[1]) < 0.4); if (p) [q[0], q[1], q[2]] = p.slice(2); n.pared++; return true; }
      const a = acera(S, q[0], q[1], 5); if (!a) { n.quitadas++; return false; } const v = sitioEnAcera(S, ...a, 3); if (v) [a[0], a[1]] = v; q[0] = a[0]; q[1] = a[1]; q[3] = 0; n.poste++; return true; }      // sin pared a mano: farola de poste en la acera
    if (casa(S, q[0], q[1]) >= 0.3) { aLaMediana(S, q); return true; } const a = acera(S, q[0], q[1], 6); if (!a) { n.quitadas++; return false; } q[0] = a[0]; q[1] = a[1]; n.fuera++; return true; });
  for (const [k, i] of [['s', 1], ['v', 0], ['c', 0], ['o', 0]]) if (J[k]) J[k] = J[k].filter(q => { if (sitioDe(q[i], q[i + 1]) || casa(S, q[i], q[i + 1]) >= 0) return true; const a = acera(S, q[i], q[i + 1], 4); if (!a) { n.quitadas++; return false; } q[i] = a[0]; q[i + 1] = a[1]; n.fuera++; return true; });
  if (J.k) J.k = J.k.filter(q => q[0] !== 'alc' || !SIN_ARBOL.some(p => hyp(q[1] - p[0], q[2] - p[1]) < 0.5));
  for (const q of SETOS) if (Math.floor((q[1] + 2100) / 350) === t.i && Math.floor((1900 - q[2]) / 380) === t.j) (J.u ||= []).push([3, ...q]);
  return n;
}

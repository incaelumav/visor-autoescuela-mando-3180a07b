// detalle_acera.js — nada plantado en la calzada: farolas, señales, semáforos, postes, bolardos y paradas que caen dentro del asfalto pasan a la acera más próxima.
// OpenStreetMap apunta las señales en el eje de la calle, no en su poste: de ahí venían. Una señal se busca primero a la derecha de quien la lee. Lo que no tiene acera a mano se quita.
const LEJOS = { f: 6, s: 9, v: 2.5, c: 4, o: 6 }, DE = { f: 0, s: 1, v: 0, c: 0, o: 0 };
/** Sitio de acera más próximo a (x, y); h = rumbo de quien lee la señal, o null. Devuelve [x, y], null si no hace falta moverlo o false si no hay dónde. */
export function sitioEnAcera(suelo, x, y, R, h = null) {
  let d = suelo.dist(x, y); if (!d.hay || d.losas || d.calzada >= 0.15) return null; let m = 1e9, o = false;
  for (let r = 0.25; r <= R && r * 0.55 < m; r += 0.25) for (let k = 0; k < 24; k++) { const a = k * Math.PI / 12, X = x + Math.cos(a) * r, Y = y + Math.sin(a) * r, lado = h == null ? 0 : Math.cos(a) * Math.sin(h) - Math.sin(a) * Math.cos(h), c = r * (1 - 0.45 * lado); if (c >= m) continue; d = suelo.dist(X, Y); if (!d.hay || d.calzada < 0.42 && !d.losas || d.edificio < 0.3 || d.agua < 1) continue; m = c; o = [X, Y]; }
  return o;
}
// farolas que sí están lejos de la acera, leídas una a una en la ortofoto PNOA por la sombra del poste: las de doble brazo de la mediana de la avenida y dos de aparcamiento [x, y, rumbo de la calle en grados, brazos]
const VISTAS = [[-559, -107, -26, 2], [-492.2, -142, -28, 2], [-466.3, -155.2, -28, 2], [-436.3, -170.3, -28, 2], [-405.9, -185.4, -28, 2], [-368.5, -205.2, -28, 2], [-303.4, -237.9, -24, 2], [-271.3, -251, -20, 2], [-237.8, -260.8, -13, 2], [-172.7, -271, 0, 2], [-138.1, -270.2, 4, 2], [3.1, 352.6, 65, 2], [-881.4, 940.3, 60, 1]];
const NOHAY = [[-347.35, -217, 3], [-0.86, 362.5, 3], [-886.02, 934.61, 3]], G2 = Math.PI / 180;
export function aLaAcera(t, suelo) {
  const J = t.json, n = { movidas: 0, quitadas: 0 }; if (!J || J.enAcera) return n; J.enAcera = n;
  J.f = (J.f || []).filter(q => !VISTAS.some(v => Math.hypot(q[0] - v[0], q[1] - v[1]) < 5) && !NOHAY.some(v => Math.hypot(q[0] - v[0], q[1] - v[1]) < v[2]));
  for (const k in LEJOS) if (J[k]) J[k] = J[k].filter(q => { const i = DE[k], p = sitioEnAcera(suelo, q[i], q[i + 1], LEJOS[k], k === 's' ? q[3] : null); if (p === null || k === 'f' && q[3] === 2) return true; if (!p) { n.quitadas++; return false; } if (k === 'f' && Math.hypot(p[0] - q[0], p[1] - q[1]) > 0.8) q[2] = Math.atan2(q[1] - p[1], q[0] - p[0]); q[i] = p[0]; q[i + 1] = p[1]; n.movidas++; return true; });
  for (const [x, y, g, b] of VISTAS) if (Math.floor((x + 2100) / 350) === t.i && Math.floor((1900 - y) / 380) === t.j) for (let i = 0; i < b; i++) J.f.push([x, y, (g + 90 + i * 180) * G2, 0]);
  return n;
}

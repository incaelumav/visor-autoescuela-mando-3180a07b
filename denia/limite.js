// limite.js — donde acaba la Dénia recreada: avisa con tiempo, el coche levanta el pie solo y, al llegar, un fundido corto te deja en el carril contrario mirando a la ciudad. Sin muro.
//   const li = creaLimite({ J, VI, tr, suelo, velo, di, alGirar(h), piloto })      li.paso(dt, modo, k) en cada imagen, antes de J.paso; devuelve true mientras gira (no muevas entonces al jugador)
// jugador.js sigue teniendo su tope en 2.085 × 1.885 m, por si acaso: con esto no se llega a tocar.
const MX = 2085, MY = 1885, wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
export function creaLimite({ J, VI, tr, suelo, velo, di, alGirar, piloto }) {
  let dicho = false, t = -1, puesto = false; const L = { vueltas: 0 };
  const borde = (x, y) => { const a = MX - Math.abs(x), b = MY - Math.abs(y); return a < b ? [a, Math.sign(x), 0] : [b, 0, Math.sign(y)]; };
  function coloca(modo, nx, ny) {
    const va = piloto()?.va, atras = wrap(J.h + Math.PI), dentro = [J.x - nx * 5, J.y - ny * 5]; let p = null;
    if (modo !== 'andar') { const c = VI()?.carrilCerca(dentro[0], dentro[1], atras, (u, w, a) => borde(u, w)[0] > 3 && Math.hypot(u - J.x, w - J.y) < 28 && -(Math.cos(a) * nx + Math.sin(a) * ny) > 0.1 && suelo.dist(u, w).calzada < 0 && !J.empuje(u, w, 1.1) && !tr()?.choca(u, w, a, 7, 2.2)); if (c) p = [c[0], c[1], c[2]]; }
    if (!p) { const d = Math.max(0, 6 - borde(J.x, J.y)[0]); p = [J.x - nx * d, J.y - ny * d, atras]; if (-(Math.cos(atras) * nx + Math.sin(atras) * ny) < 0.1) p[2] = Math.atan2(-ny, -nx); if (J.empuje(p[0], p[1], 0.8)) { const s = J.sitio(p[0], p[1], modo !== 'andar'); p[0] = s[0]; p[1] = s[1]; } }
    J.pon(modo, p[0], p[1], p[2]); J.v = modo === 'coche' ? 4 : modo === 'bici' ? 2.5 : 0; if (va && modo === 'coche') { piloto().suelta(); piloto().empieza({ x: J.x, y: J.y, h: J.h, v: J.v }, null); } L.vueltas++; alGirar(p[2]);
  }
  L.paso = (dt, modo, k) => {
    if (t >= 0) { t += dt; if (!puesto && t > 0.34) { puesto = true; const [, nx, ny] = borde(J.x, J.y); coloca(modo, nx, ny); } if (puesto && t > 0.46) { velo.style.opacity = ''; if (t > 0.6) { t = -1; di('Aquí acaba la Dénia recreada', 'Te hemos dado la vuelta. Lo que ves más allá es el paisaje de verdad, pero sin calles por las que circular.', 5); } } return true; }
    if (modo === 'vuelo') { dicho = false; return false; }
    const [d, nx, ny] = borde(J.x, J.y), pil = modo === 'coche' && piloto()?.va, s = J.v < 0 ? -1 : 1, sale = modo === 'andar' ? ((J.vx || 0) * nx + (J.vy || 0) * ny) / (Math.abs(J.v) + 1e-3) : s * (Math.cos(J.h) * nx + Math.sin(J.h) * ny), anda = Math.abs(J.v) > 0.3; if (d > 130) dicho = false;
    if (!dicho && sale > 0.35 && anda && d < (modo === 'andar' ? 22 : 85) && !pil) { dicho = true; di('Aquí acaba la Dénia recreada', modo === 'andar' ? 'Unos metros más y te damos la vuelta.' : 'El coche afloja solo. Al final te damos la vuelta.'.replace('El coche', modo === 'bici' ? 'La bici' : 'El coche'), 4.5); }
    if (pil ? d > -14 : d > (modo === 'andar' ? 1.5 : 7)) { if (!pil && modo !== 'andar' && sale > 0.2) { const tope = 4 + Math.sqrt(4.4 * Math.max(0, d - 9)) / Math.max(0.4, sale); if (Math.abs(J.v) > tope) { J.v -= s * Math.min(Math.abs(J.v) - tope, 6 * dt); if (k.ade > 0) k.ade = 0; } } return false; }
    if (sale < 0.12 || !anda) return false; t = 0; puesto = false; velo.style.opacity = 1; return true;
  };
  return L;
}

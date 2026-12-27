// plano_lineas.js — el plano del mando, en líneas. Lo usan los dos: el visor (enlace_mando.js) para apuntar el dibujo y el móvil (mando_movil.js) para trazarlo.
//
// En vez de una foto del suelo se manda el propio dibujo (cada línea y cada mancha, en medidas de verdad) y el móvil lo vuelve a trazar a la escala que se
// esté viendo: se acerque lo que se acerque, sale nítido. Pesa menos que la foto. Para sacarlo se le da a quien pinta el suelo un lienzo de mentira que, en
// vez de pintar, apunta. Si alguien usa algo que aquí no se sabe apuntar, falla, y entonces se manda la foto de siempre.
export const U = 200;      // unidades por metro: de medio en medio centímetro
export function grabadora() {
  const TAU = Math.PI * 2, cols = [], lista = [], pila = [], n1 = x => Math.round(x * U);
  let e = { M: [1, 0, 0, 1, 0, 0], fillStyle: '#000000', strokeStyle: '#000000', lineWidth: 1, lineJoin: 'miter', lineCap: 'butt', tr: [], cl: 0 };
  const P = (x, y) => [e.M[0] * x + e.M[2] * y + e.M[4], e.M[1] * x + e.M[3] * y + e.M[5]], k = () => Math.hypot(e.M[0], e.M[1]);
  const color = s => { let i = cols.indexOf(String(s)); if (i < 0) i = cols.push(String(s)) - 1; return i; };
  class Camino {
    constructor() { this.s = []; }
    moveTo(x, y) { this.s.push({ p: [P(x, y)] }); }
    lineTo(x, y) { if (!this.s.length) this.moveTo(x, y); else { const u = this.s[this.s.length - 1]; if (u.c) this.s.push({ p: [u.p[0], P(x, y)] }); else u.p.push(P(x, y)); } }
    closePath() { if (this.s.length) this.s[this.s.length - 1].c = 1; }
    arc(x, y, r, a, b) { if (Math.abs(b - a) < TAU - 0.01) throw new Error('arco a medias'); this.s.push({ o: [...P(x, y), r * k()] }); }
  }
  // quita los puntos que sobran (los que están a menos de medio centímetro de la recta entre sus vecinos)
  const aligera = l => {
    if (l.length < 3) return l; const si = new Uint8Array(l.length); si[0] = si[l.length - 1] = 1; const q = [[0, l.length - 1]];
    while (q.length) { const [a, b] = q.pop(), A = l[a], dx = l[b][0] - A[0], dy = l[b][1] - A[1], L = Math.hypot(dx, dy); let m = 0.005, j = 0; for (let i = a + 1; i < b; i++) { const ex = l[i][0] - A[0], ey = l[i][1] - A[1], d = L < 1e-6 ? Math.hypot(ex, ey) : Math.abs(ex * dy - ey * dx) / L; if (d > m) { m = d; j = i; } } if (j) { si[j] = 1; q.push([a, j], [j, b]); } }
    return l.filter((_, i) => si[i]);
  };
  const trozos = c => c.s.map(s => { if (s.o) return [2, ...s.o.map(n1)]; const l = aligera(s.p), r = [s.c ? 1 : 0]; let x = 0, y = 0; for (const p of l) { const a = n1(p[0]), b = n1(p[1]); if (!Number.isFinite(a + b)) throw new Error('punto raro'); if (r.length > 1 && a === x && b === y) continue; r.push(a - x, b - y); x = a; y = b; } return r; }).filter(r => r[0] === 2 || r.length > 3);
  let cam = new Camino(), ultS = '';
  const x = {
    canvas: { width: 0, height: 0 }, Camino, cols, lista,
    save() { pila.push(e); e = { ...e, M: [...e.M], cl: 0 }; }, restore() { if (!pila.length) return; if (e.cl) { lista.push([3]); ultS = ''; } e = pila.pop(); },
    setTransform(a, b, c, d, f, g) { e.M = [a, b, c, d, f, g]; }, translate(a, b) { const q = P(a, b); e.M[4] = q[0]; e.M[5] = q[1]; },
    rotate(a) { const [m, n, o, p, f, g] = e.M, s = Math.sin(a), c = Math.cos(a); e.M = [m * c + o * s, n * c + p * s, o * c - m * s, p * c - n * s, f, g]; },
    setLineDash(l) { e.tr = [...l]; }, beginPath() { cam = new Camino(); }, moveTo(a, b) { cam.moveTo(a, b); }, lineTo(a, b) { cam.lineTo(a, b); }, closePath() { cam.closePath(); }, arc(...a) { cam.arc(...a); },
    fill(c) { const z = trozos(c || cam); if (z.length) { lista.push([0, color(e.fillStyle), ...z]); ultS = ''; } },
    fillRect(a, b, w, h) { const c = new Camino(); c.moveTo(a, b); c.lineTo(a + w, b); c.lineTo(a + w, b + h); c.lineTo(a, b + h); c.closePath(); x.fill(c); },
    stroke(c) {
      const z = trozos(c || cam); if (!z.length) return; const tr = e.tr.length ? [e.tr[0], e.tr[1] ?? e.tr[0]].map(q => n1(q * k())) : [0, 0], cab = [1, color(e.strokeStyle), n1(e.lineWidth * k()), ...tr, e.lineJoin === 'round' ? 1 : 0], s = cab.join();
      if (s === ultS && !/a/.test(cols[cab[1]].slice(0, 5))) lista[lista.length - 1].push(...z); else { lista.push([...cab, ...z]); ultS = s; }      // las seguidas del mismo trazo, juntas (menos las transparentes, que donde se cruzan se verían distintas)
    },
    clip(c) { if (e.cl || !pila.length || pila.some(q => q.cl)) throw new Error('recorte dentro de otro'); lista.push([2, ...trozos(c || cam)]); e.cl = 1; ultS = ''; },
  };
  for (const n of ['fillStyle', 'strokeStyle', 'lineWidth', 'lineJoin', 'lineCap']) Object.defineProperty(x, n, { get: () => e[n], set: q => { e[n] = q; } });
  for (const n of ['globalAlpha', 'filter', 'shadowBlur', 'globalCompositeOperation']) Object.defineProperty(x, n, { set() { throw new Error('no se apunta: ' + n); } });
  return x;
}
// Ejecuta f mientras los lienzos nuevos y los caminos (Path2D) son los de la grabadora. Todo pasa de un tirón, sin dejar turno a nadie más.
export function conLienzoDeMentira(q, f) {
  const P0 = window.Path2D, crea = document.createElement; let hecho = null;
  window.Path2D = q.Camino;
  document.createElement = function (n, ...r) { return !hecho && String(n).toLowerCase() === 'canvas' ? (hecho = { apuntado: q, get width() { return q.canvas.width; }, set width(a) { q.canvas.width = a; }, get height() { return q.canvas.height; }, set height(a) { q.canvas.height = a; }, getContext: () => q }) : crea.call(document, n, ...r); };
  try { return f(); } finally { window.Path2D = P0; delete document.createElement; if (document.createElement !== crea) document.createElement = crea; }
}

// Lo que llega por el cable, listo para pintar. Se comprueba todo (son datos de fuera): lo que no cuadre se salta.
// lin = { u: unidades por metro, c: colores, a: el suelo, r: [x0, z0, x1, z1, dx, dz] trozos que se repiten corridos, b: lo de encima }
// Cada cosa: [0, color, …trozos] mancha · [1, color, ancho, raya, hueco, redondeado, …trozos] línea · [2, …trozos] desde aquí, solo dentro · [3] fin de lo anterior.
// Cada trozo: [0 abierto | 1 cerrado, x, z, dx, dz, dx, dz…] (cada punto, desde el anterior) o [2, x, z, radio].
export function prepara(lin) {
  const u = +lin.u, cols = (Array.isArray(lin.c) ? lin.c : []).map(s => (/^(#[0-9a-f]{3,8}|rgba?\([\d., ]{5,40}\))$/i.test(s) ? s : '#888')); if (!(u > 0)) return null;
  const trozo = r => {
    if (!Array.isArray(r) || !r.every(Number.isFinite)) return null; const p = new Path2D(); let b;
    if (r[0] === 2) { if (!(r[3] > 0)) return null; p.arc(r[1], r[2], r[3], 0, 7); b = [r[1] - r[3], r[2] - r[3], r[1] + r[3], r[2] + r[3]]; }
    else { let x = 0, y = 0; b = [Infinity, Infinity, -Infinity, -Infinity]; for (let i = 1; i + 1 < r.length; i += 2) { x += r[i]; y += r[i + 1]; if (i > 1) p.lineTo(x, y); else p.moveTo(x, y); if (x < b[0]) b[0] = x; if (y < b[1]) b[1] = y; if (x > b[2]) b[2] = x; if (y > b[3]) b[3] = y; } if (r[0] === 1) p.closePath(); }
    return { p, b };
  };
  const cosas = l => (Array.isArray(l) ? l : []).filter(q => Array.isArray(q) && q[0] >= 0 && q[0] <= 3).map(q => {
    const k = q[0], n = [2, 6, 1, 1][k]; return { k, col: k < 2 ? cols[q[1]] || '#888' : '', an: k === 1 ? Math.max(0, +q[2] || 0) : 0, tr: k === 1 && q[3] > 0 && q[4] > 0 ? [q[3], q[4]] : [], red: !!q[5], t: q.slice(n).map(trozo).filter(Boolean) };
  });
  return { u, a: cosas(lin.a), b: cosas(lin.b), r: (Array.isArray(lin.r) ? lin.r : []).filter(q => Array.isArray(q) && q.length === 6 && q.every(Number.isFinite)).slice(0, 16) };
}
// Pinta en q (un lienzo de W × H) lo que se ve desde (x0, z0), en metros, a esc píxeles por metro. fino: ancho mínimo de las líneas, en píxeles.
export function pinta(q, L, esc, x0, z0, W, H, fino = 0.9) {
  const e = esc / L.u, X = -x0 * esc, Z = -z0 * esc, min = fino / e, vis = [-X / e, -Z / e, (W - X) / e, (H - Z) / e], cae = (b, v, m) => b[0] - m < v[2] && b[2] + m > v[0] && b[1] - m < v[3] && b[3] + m > v[1];
  const pasa = (l, v) => {
    let salta = false, dentro = false;
    for (const c of l) {
      if (c.k === 3) { if (dentro) q.restore(); salta = dentro = false; continue; } if (salta) continue;
      if (c.k === 2) { salta = !c.t.some(t => cae(t.b, v, 0)); if (!salta) { q.save(); dentro = true; for (const t of c.t) q.clip(t.p); } continue; }
      if (c.k === 0) { q.fillStyle = c.col; for (const t of c.t) if (cae(t.b, v, 0)) q.fill(t.p); continue; }
      const an = Math.max(c.an, min); let listo = false; for (const t of c.t) if (cae(t.b, v, an)) { if (!listo) { listo = true; q.strokeStyle = c.col; q.lineWidth = an; q.setLineDash(c.tr); q.lineJoin = c.red ? 'round' : 'miter'; } q.stroke(t.p); }
    }
    if (dentro) q.restore();
  };
  q.save(); q.lineCap = 'butt'; q.setTransform(e, 0, 0, e, X, Z); pasa(L.a, vis);
  for (const [a, b, c, d, dx, dz] of L.r) { if (!cae([a, b, c, d], vis, 0)) continue; q.save(); q.beginPath(); q.rect(a, b, c - a, d - b); q.clip(); q.setTransform(e, 0, 0, e, X + dx * e, Z + dz * e); pasa(L.a, [Math.max(a, vis[0]) - dx, Math.max(b, vis[1]) - dz, Math.min(c, vis[2]) - dx, Math.min(d, vis[3]) - dz]); q.restore(); }
  pasa(L.b, vis); q.restore(); q.setLineDash([]);
}

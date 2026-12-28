// piezas_n_curvas.js — lo que se ve en «Curvas y caminos» y no estaba en las demás piezas. Lo llama piezas_nuevas.js. No importa three: se le pasa.
//   cuneta   en las curvas con cuneta: true (via.curva), una cuneta de hormigón por fuera, donde suele ir la barrera
//   perfil:  { de: 'A', a: 'C', u0, u1, desde }  (escena, con via.vaguada) la carretera vista de lado, en un recuadro, con lo que «de» no ve; y ese mismo trozo, en rojo, en el suelo.
//            «desde»: a partir de qué segundo sale (después de la pregunta, para no chivar la respuesta).
//            Lo que no se ve sale de g.seVen, lo mismo que usa la simulación: no es un dibujo aparte.
import { DT } from './sim.js?v=b1ab9f6d64';
const lim = (x, a, b) => Math.max(a, Math.min(b, x)), hex = c => '#' + (c ?? 0x888888).toString(16).padStart(6, '0');
const conCuneta = g => g.tipo === 'tramo' && g.curvas.some(q => q.cuneta);
export const hay = (sim, esc, v) => sim.g.tipo === 'tramo' && (conCuneta(sim.g) || !!(sim.g.vaguada && esc.perfil));
// de qué estación a qué estación no ve quien está en u (mirando hacia +u, hasta «hasta»): [desde, hasta] o null
export function tapado(g, u, hasta, paso = 5) { let a = null, b = null; for (let x = u + paso; x <= hasta; x += paso) if (!g.seVen(u, x)) { a ??= x; b = x; } return a == null ? null : [a, b]; }

export function monta(sim, esc, v, THREE, grupo, VEH, cuando) {
  const g = sim.g, G = new THREE.Group(), tira = []; G.name = 'curvas-y-caminos'; grupo.add(G);
  const en = (u, der, y) => { const p = g.xy(u, -der); return [p[0], (g.altura ? g.alturaEn(p[0], p[1]) : 0) + y, -p[1]]; };
  const cinta = (u0, u1, paso, filas, color, m) => {      // filas: [[der(u), altura], …]; color(j) → [r, g, b]
    const P = [], C = [], ix = [], n = filas.length, nU = Math.max(1, Math.round((u1 - u0) / paso));
    for (let i = 0; i <= nU; i++) { const u = u0 + (u1 - u0) * i / nU; filas.forEach(([d, y], j) => { P.push(...en(u, d(u), y)); C.push(...color(j)); }); }
    for (let i = 0; i < nU; i++) for (let j = 0; j < n - 1; j++) { const a = i * n + j, b = a + n; ix.push(a, a + 1, b, b, a + 1, b + 1); }
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); q.setIndex(ix); q.computeVertexNormals(); tira.push(q, m); const o = new THREE.Mesh(q, m); G.add(o); return o;
  };
  if (conCuneta(g)) for (const q of g.curvas) if (q.cuneta) {
    const s = q.lado === 'izq' ? 1 : -1, d = x => u => s * (g.pavDer(u, s) + x), H = [[0.5, 0.0], [0.62, 0.03], [1.05, -0.03], [1.12, -0.03], [1.62, 0.12], [1.76, 0.12], [1.9, -0.14]], T = [0.4, 0.4, 0.17, 0.17, 0.3, 0.4, 0.3];      // hormigón: el fondo, más oscuro
    const o = cinta(q.u0 - 30, q.u1 + 30, 3, H.map(([x, y]) => [d(x), y]), j => [T[j], T[j] * 0.985, T[j] * 0.95], new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide })); o.name = 'cuneta'; o.receiveShadow = true;
  }
  let banda = null, cv = null, caja = null, ult = '', n = 0; const q = esc.perfil, de = q && g.vaguada && sim.actores.find(a => a.d.id === q.de), PASO = 5;
  if (de) {
    const w = g.n[0] * g.w; banda = cinta(q.u0, q.u1, PASO, [[() => -w + 0.15, 0.05], [() => w - 0.15, 0.05]], () => [1, 0.2, 0.14], new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.42, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -8 }));
    banda.name = 'no-se-ve'; banda.visible = false; banda.renderOrder = 6; banda.raycast = () => {};
    if (typeof document !== 'undefined') {
      document.getElementById('perfilLado')?.remove(); caja = document.createElement('div'); caja.id = 'perfilLado'; caja.setAttribute('role', 'img'); caja.setAttribute('aria-label', 'La carretera vista de lado: en rojo, el trozo que no se ve desde tu coche');
      caja.style.cssText = 'position:fixed;z-index:3;pointer-events:none;background:rgba(18,22,31,.86);border:1px solid #39445a;border-radius:10px;overflow:hidden;box-shadow:0 4px 14px rgba(0,0,0,.35)'; cv = document.createElement('canvas'); cv.style.cssText = 'display:block;width:100%;height:100%'; caja.append(cv); document.body.append(caja);
    }
  }
  const dibuja = (k, z) => {
    if (n++ % 20 === 0) { const r = document.getElementById('arriba')?.getBoundingClientRect(), W = Math.min(440, innerWidth - 16), H = 126; Object.assign(caja.style, { left: Math.max(8, r ? r.left : 8) + 'px', top: (r && r.height ? r.bottom : 8) + 8 + 'px', width: W + 'px', height: H + 'px' }); const e = Math.min(2, devicePixelRatio || 1); if (cv.width !== Math.round(W * e)) { cv.width = Math.round(W * e); cv.height = Math.round(H * e); ult = ''; } }
    const clave = sim.actores.map(a => a.U[k].toFixed(1)).join(); if (clave === ult) return; ult = clave;
    const W = cv.width, H = cv.height, e = W / parseFloat(caja.style.width), x = cv.getContext('2d'), X = u => (u - q.u0) / (q.u1 - q.u0) * (W - 16 * e) + 8 * e, hondo = g.vaguada.hondo, Y = h => H - 14 * e - h / hondo * (H * 0.36);      // la altura va exagerada
    x.clearRect(0, 0, W, H); x.font = `600 ${12 * e}px system-ui`; x.fillStyle = '#dfe6f2'; x.textBaseline = 'top'; x.textAlign = 'left'; x.fillText('Visto de lado', 9 * e, 7 * e); x.font = `${11 * e}px system-ui`; x.fillStyle = '#9fabc0'; x.textAlign = 'right'; x.fillText('altura exagerada', W - 9 * e, 7.5 * e);
    const suelo = (a, b, col) => { x.fillStyle = col; x.beginPath(); x.moveTo(X(a), H); for (let u = a; u <= b + 0.01; u += PASO) x.lineTo(X(u), Y(g.alto(u))); x.lineTo(X(b), H); x.closePath(); x.fill(); };
    suelo(q.u0, q.u1, '#4c5563'); if (z) suelo(Math.max(q.u0, z[0]), Math.min(q.u1, z[1]), '#e5342b');
    const uA = de.U[k], puestos = [];
    if (z && uA > q.u0) { x.strokeStyle = '#ffd36b'; x.lineWidth = 1.6 * e; x.setLineDash([5 * e, 4 * e]); x.beginPath(); x.moveTo(X(uA), Y(g.alto(uA) + 1.3)); x.lineTo(X(z[1]), Y(g.alto(z[1]) + 1.3)); x.stroke(); x.setLineDash([]); }
    for (const a of sim.actores) { const u = a.U[k]; if (u < q.u0 + 4 || u > q.u1 - 4) continue; const px = X(u), py = Y(g.alto(u)), l = (a.T.alto ? 9 : 7.5) * e, h = (a.T.alto ? 9 : 4.5) * e, no = z && a !== de && !g.seVen(uA, u);
      x.fillStyle = hex(a.d.color); x.beginPath(); x.roundRect(px - l, py - h - 1.5 * e, l * 2, h, 1.5 * e); x.fill(); if (!a.T.alto) { x.beginPath(); x.roundRect(px - l * 0.55, py - h - 5 * e, l * 1.1, 4.5 * e, 1.5 * e); x.fill(); } if (no) { x.strokeStyle = '#fff'; x.lineWidth = 1.2 * e; x.strokeRect(px - l - 2 * e, py - h - 6.5 * e, l * 2 + 4 * e, h + 7 * e); }
      x.font = `600 ${11 * e}px system-ui`; x.textAlign = 'center'; x.textBaseline = 'bottom'; const tx = a === de ? 'Tú' : no ? a.d.nombre + ': no lo ves' : a.d.nombre, m = x.measureText(tx).width / 2 + 3 * e, cx = lim(px, m + 4 * e, W - m - 4 * e); let cy = py - h - 7 * e;
      while (puestos.some(p => Math.abs(p[0] - cx) < p[2] + m && Math.abs(p[1] - cy) < 14 * e)) cy -= 14 * e;      // un rótulo encima de otro: sube un renglón
      puestos.push([cx, cy, m]); x.fillStyle = 'rgba(18,22,31,.8)'; x.fillRect(cx - m, cy - 13 * e, m * 2, 14 * e); x.fillStyle = '#fff'; x.fillText(tx, cx, cy); }
  };
  return {
    ponTiempo(t) {
      if (!de) return; const callado = t < (q.desde || 0); if (caja) caja.style.display = callado ? 'none' : ''; if (callado) { banda.visible = false; return; } const k = lim(Math.round(t / DT), 0, sim.nT - 1), u = de.U[k], z = u < g.vaguada.u ? tapado(g, u, q.u1, PASO) : null;
      const i0 = z ? Math.max(0, Math.round((z[0] - q.u0) / PASO)) : 0, i1 = z ? Math.round((Math.min(q.u1, z[1]) - q.u0) / PASO) : 0; banda.visible = i1 > i0; if (banda.visible) banda.geometry.setDrawRange(i0 * 6, (i1 - i0) * 6);
      if (caja) dibuja(k, z);
    },
    libera() { for (const x of tira) x.dispose(); G.removeFromParent(); if (caja) { caja.remove(); caja = null; } },
  };
}

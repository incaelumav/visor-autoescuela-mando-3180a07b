// semaforos_piezas.js — semáforos que no pinta suelo.js, para «Semáforos y tranvías» y «Glorietas especiales». No importa three: se le pasa.
//   creaSemaforos(THREE, G, lista) → { ponTiempo(t), libera() }.   Cada uno: { tipo, x, y, hacia: [dx, dy] (hacia dónde mira la luz), … }  (plano de sim.js, metros)
//   'circular'  { verde: [[t0, t1], …] }                      tres luces en un poste (anexo I, 4.2); tras el verde, 3 s de ámbar
//   'franja'    { luz: [[t, 'h' | 'v' | 'vi'], …], vuela: m }   franja blanca del tranvía (4.4.2): horizontal no pasa, vertical pasa, vertical intermitente se acaba. vuela: metros que
//                                                              sobresale el báculo hacia la izquierda de quien lo mira (0: en el propio poste)
//   'bici'      { verde: [[t0, t1], …] }                      dos luces con la silueta de un ciclo, roja y verde (4.4.1)
//   'dosRojos'  { de: [t0, t1] }                              dos rojos que se encienden por turnos (4.2.b), con su rótulo
//   'carril'    { luces: [[m, 'verde' | 'aspa'], …], hasta }     pórtico: m = metros a la izquierda del poste, vistos por quien llega (4.3)
// Medidas de cajas, postes y luces: orientativas.
import { taller } from './piezas_util.js?v=878f00c0b1';
import { luzInterior } from './glorietas_especiales.js?v=878f00c0b1';

const COLOR = { rojo: '#ff2a1a', ambar: '#ffb21a', verde: '#1dff6a', blanco: '#f4f8ff' };
function dibujo(c, w, que) {
  c.fillStyle = '#050607'; c.fillRect(0, 0, w, w); c.save(); c.translate(w / 2, w / 2); c.scale(w / 256, w / 256); c.lineCap = 'round'; c.lineJoin = 'round';
  if (que === 'h' || que === 'v') { c.fillStyle = COLOR.blanco; if (que === 'h') c.fillRect(-92, -21, 184, 42); else c.fillRect(-21, -92, 42, 184); }
  else if (que === 'biciR' || que === 'biciV') {      // silueta de un ciclo
    c.strokeStyle = c.fillStyle = que === 'biciR' ? COLOR.rojo : COLOR.verde; c.lineWidth = 13; for (const x of [-52, 52]) { c.beginPath(); c.arc(x, 34, 38, 0, 7); c.stroke(); }
    c.beginPath(); c.moveTo(-52, 34); c.lineTo(-22, -22); c.lineTo(34, -22); c.lineTo(0, 34); c.closePath(); c.moveTo(0, 34); c.lineTo(-30, -40); c.moveTo(-48, -42); c.lineTo(-14, -42); c.moveTo(52, 34); c.lineTo(28, -48); c.lineTo(52, -56); c.stroke();
  } else if (que === 'aspa') { c.strokeStyle = COLOR.rojo; c.lineWidth = 34; c.beginPath(); c.moveTo(-74, -74); c.lineTo(74, 74); c.moveTo(74, -74); c.lineTo(-74, 74); c.stroke(); }
  else if (que === 'abajo') { c.strokeStyle = COLOR.verde; c.lineWidth = 34; c.beginPath(); c.moveTo(0, -88); c.lineTo(0, 70); c.moveTo(-62, 20); c.lineTo(0, 84); c.lineTo(62, 20); c.stroke(); }
  else { c.fillStyle = COLOR[que]; c.beginPath(); c.arc(0, 0, 122, 0, 7); c.fill(); }
  c.restore();
}

export function creaSemaforos(THREE, G, lista) {
  const grupo = new THREE.Group(); grupo.name = 'semaforos-especiales'; G.add(grupo); const T = taller(THREE, grupo), sueltos = [], L = [];
  T.mat('acero', () => T.std(0x8e959a, { roughness: 0.45, metalness: 0.7 })); T.mat('caja', () => T.std(0x0e1411, { roughness: 0.6 })); T.mat('verdeP', () => T.std(0x24382e, { roughness: 0.6, metalness: 0.3 })); T.mat('blanco', () => T.std(0xe9e9e4, { roughness: 0.6 }));
  const lente = (que, r, x, y, z, giro, cuadrada) => {      // cada luz, con su material: se enciende sola
    const t = T.lienzo(256, 256, (c, w) => dibujo(c, w, que)), m = new THREE.MeshStandardMaterial({ color: 0x0b0c0d, map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.03, roughness: 0.4 });
    const geo = cuadrada ? new THREE.PlaneGeometry(2 * r, 2 * r) : new THREE.CircleGeometry(r, 30), o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.y = giro; o.name = 'luz-' + que; grupo.add(o); sueltos.push(geo, m); return m;
  };
  for (const s of lista) {
    const l = Math.hypot(...s.hacia), u = [s.hacia[0] / l, s.hacia[1] / l], giro = Math.atan2(u[0], -u[1]), iz = [u[1], -u[0]];      // iz: a la izquierda de quien mira el semáforo
    const en = (d, i, y) => [s.x + u[0] * d + iz[0] * i, y, -(s.y + u[1] * d + iz[1] * i)], base = s.alto ?? 0.14;
    if (s.tipo === 'circular') {
      T.tubo('verdeP', en(0, 0, base - 0.1), en(0, 0, base + 3.62), 0.07, null, 12, 0.06); T.caja('caja', ...en(0.17, 0, base + 3.04), 0.34, 1.0, 0.24, null, [0, giro, 0]);
      const m = {}; [['rojo', 3.34], ['ambar', 3.04], ['verde', 2.74]].forEach(([k, y]) => { m[k] = lente(k, 0.115, ...en(0.3, 0, base + y), giro); });
      L.push(t => { const e = luzInterior(s.verde, t); for (const k in m) m[k].emissiveIntensity = k === e ? 1.7 : 0.03; });
    } else if (s.tipo === 'bici') {
      T.tubo('verdeP', en(0, 0, base - 0.1), en(0, 0, base + 2.75), 0.055, null, 12, 0.05); T.caja('caja', ...en(0.14, 0, base + 2.35), 0.3, 0.6, 0.2, null, [0, giro, 0]);
      const r = lente('biciR', 0.115, ...en(0.25, 0, base + 2.49), giro), g = lente('biciV', 0.115, ...en(0.25, 0, base + 2.21), giro);
      L.push(t => { const e = luzInterior(s.verde, t, 0) === 'verde'; r.emissiveIntensity = e ? 0.03 : 1.9; g.emissiveIntensity = e ? 1.9 : 0.03; });
    } else if (s.tipo === 'franja') {
      const Y = s.vuela ? 4.75 : 3.05, i = s.vuela || 0, d = s.vuela ? 0.02 : 0.17;
      T.tubo('verdeP', en(0, 0, base - 0.1), en(0, 0, base + Y + 0.55), 0.08, null, 12, 0.065); if (s.vuela) T.tubo('verdeP', en(0, 0, base + Y + 0.5), en(0, i + 0.2, base + Y + 0.62), 0.05, null, 12, 0.04);
      T.caja('caja', ...en(d, i, base + Y), 0.42, 0.84, 0.24, null, [0, giro, 0]); T.caja('blanco', ...en(d - 0.03, i, base + Y), 0.52, 0.94, 0.02, null, [0, giro, 0]);
      const h = lente('h', 0.17, ...en(d + 0.13, i, base + Y + 0.2), giro), v = lente('v', 0.17, ...en(d + 0.13, i, base + Y - 0.2), giro);
      rotulo('TRANVÍA', 0.62, 0.17, en(d + 0.02, i, base + Y - 0.6), giro, '#0a3f8f', '#ffffff');
      L.push(t => { let e = 'h'; for (const [t0, x] of s.luz) if (t >= t0) e = x; h.emissiveIntensity = e === 'h' ? 3 : 0.03; v.emissiveIntensity = e === 'v' || (e === 'vi' && t % 1 < 0.5) ? 3 : 0.03; });
    } else if (s.tipo === 'dosRojos') {
      T.tubo('verdeP', en(0, 0, base - 0.1), en(0, 0, base + 3.4), 0.08, null, 12, 0.07); T.caja('caja', ...en(0.12, 0, base + 3.0), 1.02, 0.5, 0.16, null, [0, giro, 0]); T.caja('blanco', ...en(0.1, 0, base + 3.0), 1.14, 0.62, 0.02, null, [0, giro, 0]);
      const a = lente('rojo', 0.17, ...en(0.21, 0.27, base + 3.0), giro), b = lente('rojo', 0.17, ...en(0.21, -0.27, base + 3.0), giro);
      rotulo('SALIDA DE|BOMBEROS', 1.14, 0.5, en(0.13, 0, base + 2.35), giro, '#ffffff', '#b3121a');
      L.push(t => { const on = t >= s.de[0] && t < s.de[1], x = (t - s.de[0]) % 1 < 0.5; a.emissiveIntensity = on && x ? 1.7 : 0.03; b.emissiveIntensity = on && !x ? 1.7 : 0.03; });
    } else if (s.tipo === 'carril') {
      const Y = 5.75; for (const i of [0, s.hasta]) { T.tubo('acero', en(0, i, base - 0.2), en(0, i, base + Y + 0.95), 0.12, null, 14, 0.1); T.caja('acero', ...en(0, i, base + 0.02), 0.45, 0.06, 0.45, null, [0, giro, 0]); }
      for (const y of [Y + 0.15, Y + 0.85]) T.tubo('acero', en(0, 0, base + y), en(0, s.hasta, base + y), 0.055); const n = Math.round(s.hasta / 1.1); for (let i = 0; i < n; i++) T.tubo('acero', en(0, s.hasta * i / n, base + Y + (i % 2 ? 0.85 : 0.15)), en(0, s.hasta * (i + 1) / n, base + Y + (i % 2 ? 0.15 : 0.85)), 0.025, null, 8);
      for (const [i, que] of s.luces) { T.caja('caja', ...en(0.12, i, base + Y + 0.45), 1.05, 1.05, 0.2, null, [0, giro, 0]); lente(que === 'aspa' ? 'aspa' : 'abajo', 0.46, ...en(0.23, i, base + Y + 0.45), giro, true).emissiveIntensity = 2.4; }
    }
  }
  function rotulo(texto, an, al, p, giro, fondo, tinta) {
    const t = T.lienzo(512, Math.round(512 * al / an), (c, w, h) => { c.fillStyle = fondo; c.fillRect(0, 0, w, h); c.strokeStyle = tinta; c.lineWidth = 10; c.strokeRect(8, 8, w - 16, h - 16); c.fillStyle = tinta; const f = texto.split('|'); c.textAlign = 'center'; c.textBaseline = 'middle'; let px = h / f.length * 0.72; do c.font = `bold ${px}px Arial`; while (f.some(x => c.measureText(x).width > w * 0.88) && (px -= 3) > 8); f.forEach((x, i) => c.fillText(x, w / 2, h / f.length * (i + 0.5) + (i ? -6 : 8) * (f.length > 1 ? 1 : 0))); });
    const geo = new THREE.PlaneGeometry(an, al), m = T.std(0xffffff, { map: t, roughness: 0.5 }), o = new THREE.Mesh(geo, m); o.position.set(...p); o.rotation.y = giro; o.name = 'rotulo'; grupo.add(o); sueltos.push(geo, m);
  }
  T.cierra(grupo, 'semaforo-');
  return { ponTiempo(t) { for (const f of L) f(t); }, libera() { T.libera(); for (const x of sueltos) x.dispose(); grupo.removeFromParent(); } };
}

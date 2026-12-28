// piezas_pegadas.js — lo que va pegado a un vehículo en mal estado: la rueda floja, el humo del motor, el portabicis, la tarjeta del dibujo de los neumáticos y
// los amortiguadores gastados. Lo llama piezas_malestado.js. Todo sale del segundo t. No importa three: se le pasa.
//   actor.humo:   { desde: 'A:para' | segundos, fuerza: 1, negro: true }      humo que sale por el capó
//   actor.floja:  { eje: 0 (delante) | 1 (detrás), lado: 1 (derecha) | -1, desde: suceso o segundo, suelta: suceso, camino: [[segundos, metros por delante, der], …] }
//   actor.portabicis: { n: 2, placa: true (repite matrícula y luces), tapa: true (se comen las luces del coche) }
//   actor.dibujo: milímetros de dibujo que les quedan a los neumáticos (tarjeta junto al coche)
//   actor.tumbada: 1 | -1      moto que ya está en el suelo, sobre su derecha o su izquierda
//   actor.baja:  suceso en que se baja quien conduce (bajaMas: segundos después)
//   actor.bota:   { tras: suceso o segundo, amp: 0.07, dura: segundos que tarda en calmarse }      la carrocería, botando
import { taller } from './piezas_util.js?v=eaf0de44ca';
import { sitioRueda } from './piezas_carretera_real.js?v=eaf0de44ca';
const lim = (x, a, b) => Math.max(a, Math.min(b, x)), suave = x => { x = lim(x, 0, 1); return x * x * (3 - 2 * x); }, azar = n => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };

export function montaPegado({ sim, g, G, THREE, VEH, cuando, alto, nacen, L, S, T, estado }) {
  let nM = 0;
  const ya = q => (q == null ? 0 : typeof q === 'number' ? q : cuando ? cuando(q) : 0), en = (e, x, izq) => [e.x + Math.cos(e.h) * x - Math.sin(e.h) * izq, e.y + Math.sin(e.h) * x + Math.cos(e.h) * izq];

  // ---------- humo del motor ----------
  const humo = (a, q) => {
    const t0 = ya(q.desde); if (!(t0 < 1e8)) return; const P = [], f = q.fuerza ?? 1, morro = a.T.L / 2 - 0.35; let k = 0;
    for (let t = Math.max(0, t0); t < sim.dur + 1; t += 0.07) { const s = suave((t - t0 + (t0 <= 0 ? 6 : 0)) / 5), e = estado(sim, a, Math.min(t, sim.dur)), i = ++k, w = en(e, morro + (azar(i) - 0.5) * 0.35, (azar(i + 0.4) - 0.5) * 1.15), v = Math.min(e.v, 22) * 0.25; if (azar(i + 0.7) > 0.35 + 0.65 * s) continue;
      P.push([t, w[0], alto(w[0], w[1]) + (q.y ?? 0.86), -w[1], Math.cos(e.h) * v, 0.9 + 0.8 * azar(i + 0.2), -Math.sin(e.h) * v, 3.6 + 1.6 * azar(i + 0.9), 0.1, 0.9 + 1.5 * s * f, (0.16 + 0.34 * s) * f]);
      // en marcha, el que va pegado al capó y sube por el cristal: el otro se queda atrás en una décima y desde dentro no se veía
      if (e.v > 3) for (let j = 0; j < 4; j++) { const u = azar(i + 0.13 + j * 0.31), v2 = e.v * (1.1 + 0.06 * u), z = en(e, morro - 0.1 - u * 0.5, (azar(i + 0.53 + j * 0.27) - 0.5) * 1.3); P.push([t, z[0], alto(z[0], z[1]) + (q.y ?? 0.86) + 0.04, -z[1], Math.cos(e.h) * v2, 0.75 + 0.5 * u, -Math.sin(e.h) * v2, 0.75 + 0.35 * u, 0.14, 0.6 + 0.4 * s, (0.38 + 0.5 * s) * f]); } }
    nacen(P, { color: q.negro ? 0x3a3a3c : 0xc9ccce, nombre: 'humo-motor', viento: [0.55, 0, 0.3], roce: 0.7 });
  };

  // ---------- fuego pequeño en el capó ----------
  const fuego = (a, q) => {
    const t0 = ya(q); if (!(t0 < 1e8)) return; for (const [color, n, r, f] of [[0xff6a14, 0.022, 0.34, 0.85], [0xffc446, 0.03, 0.2, 0.9]]) { const P = []; let i = 0;
      for (let t = t0; t < sim.dur + 1; t += n) { const s = suave((t - t0) / 1.6), e = estado(sim, a, Math.min(t, sim.dur)), k = ++i + r * 100, w = en(e, a.T.L / 2 - 0.55 + (azar(k) - 0.5) * 0.7, (azar(k + 0.4) - 0.5) * 1.1); P.push([t, w[0], alto(w[0], w[1]) + 0.86, -w[1], (azar(k + 0.1) - 0.5) * 0.4, 1.5 + 1.3 * azar(k + 0.2), (azar(k + 0.3) - 0.5) * 0.4, 0.35 + 0.45 * azar(k + 0.9) * s, 0.16 * s + 0.05, r * (0.5 + 0.5 * s), f]); }
      nacen(P, { color, nombre: 'fuego', viento: [0.4, 0, 0.2], roce: 0.4, orden: 8 }); }
  };

  // ---------- rueda floja ----------
  const floja = (a, q) => {
    const t0 = ya(q.desde), t1 = q.suelta ? ya(q.suelta) : Infinity, R = 0.32, sitio = q.suelta && t1 < 1e8 ? sitioRueda(sim, { tras: q.suelta, de: a.d.id, camino: q.camino }, cuando) : null; let piv = null, otra = null;
    const busca = o => { let m = null; o.v.grupo.traverse(x => { if (x.name === 'rueda' && x.parent && /^modelo/.test(x.parent.name) && Math.sign(x.position.x) === (q.eje ? -1 : 1) && Math.sign(x.position.z) === q.lado) m = x; }); return m; };
    // chispas del buje por el suelo
    if (sitio) { const P = []; let i = 0; for (let t = t1 + 0.12; t < sim.dur; t += 0.012) { const e = estado(sim, a, t); if (e.v < 1.5) break; i++; const w = en(e, (q.eje ? -1 : 1) * 1.3, -q.lado * 0.76), v = e.v * (0.35 + 0.4 * azar(i)); P.push([t, w[0], alto(w[0], w[1]) + 0.06, -w[1], Math.cos(e.h) * v + (azar(i + 0.3) - 0.5) * 3, 0.6 + 2.2 * azar(i + 0.6), -Math.sin(e.h) * v + (azar(i + 0.8) - 0.5) * 3, 0.35 + 0.4 * azar(i + 0.1), 0.02, 0.012, 1]); } nacen(P, { color: 0xffc266, nombre: 'chispas', viento: [0, 0, 0], roce: 0.8, cae: 4.9, orden: 8 }); }
    S.push((t, { veh }) => {
      const o = veh[a.d.id]; if (!o) return; if (!piv || !piv.parent) { piv = busca(o); if (!piv) return; piv.userData.floja = true; }
      const e = estado(sim, a, t), k = suave((t - t0) / 2.5) * lim(e.v / 8, 0, 1), ph = e.s / R * 0.92, am = (0.035 + 0.06 * suave((t - t0) / (Math.min(t1, t0 + 9) - t0 + 0.01))) * k, fuera = t >= t1;
      piv.rotation.x = fuera ? 0 : am * Math.sin(ph); if (q.eje) piv.rotation.y = fuera ? 0 : am * Math.cos(ph); piv.visible = !fuera;
      const G0 = o.v.grupo; G0.rotation.order = 'YXZ'; const tb = am * 0.055; G0.rotation.x += tb * Math.sin(ph); G0.position.y += tb * 0.12 * Math.cos(ph);
      if (fuera) { const c = suave((t - t1) / 0.25); G0.rotation.x += q.lado * 0.055 * c; G0.rotation.z += (q.eje ? 0.03 : -0.03) * c; G0.position.y -= 0.03 * c; }
      if (sitio) { if (!otra) { otra = new THREE.Group(); otra.name = 'rueda-coche'; const m = piv.clone(true); m.position.set(0, 0, 0); m.rotation.set(0, 0, 0); m.visible = true; m.traverse(x => { x.visible = true; x.raycast = () => {}; }); otra.add(m); G.add(otra); }
        const p = sitio(t); otra.visible = !!p; if (p) { const w = g.xy(p.u, -p.der), i = p.cae * 1.45; otra.position.set(w[0], alto(w[0], w[1]) + p.h + R * Math.cos(i) + 0.1 * Math.sin(i), -w[1]); otra.rotation.set(0, 0, 0); otra.rotateY(g.eje(p.u)[2] + (a.dir < 0 ? Math.PI : 0) + p.giro * a.dir); otra.rotateX(i * q.lado); otra.rotateZ(-p.m / R); } }
    });
    L.push(Object.assign(() => {}, { libera: () => { if (piv) { piv.visible = true; piv.rotation.x = 0; if (q.eje) piv.rotation.y = 0; } } }));
  };

  // ---------- portabicis ----------
  const portabicis = (a, q) => {
    const O = new THREE.Group(), Q = taller(THREE, O), n = q.n ?? 2, x0 = -a.T.L / 2 - 0.06, fin = x0 - 0.3 - 0.24 * n, bicis = []; O.name = 'portabicis'; O.matrixAutoUpdate = false; G.add(O);
    Q.mat('barra', () => Q.std(0x25272a, { roughness: 0.45, metalness: 0.6 })); Q.mat('aluminio', () => Q.std(0xaeb3b8, { roughness: 0.4, metalness: 0.75 })); Q.mat('correa', () => Q.std(0xe0641a, { roughness: 0.8 }));
    for (const z of [-0.24, 0.24]) Q.caja('barra', (x0 + fin) / 2 + 0.05, 0.42, z, x0 - fin + 0.1, 0.05, 0.05); Q.tubo('barra', [x0 - 0.02, 0.45, 0], [x0 - 0.12, 1.25, 0], 0.025);
    for (let i = 0; i < n; i++) { const x = x0 - 0.26 - 0.24 * i; Q.caja('aluminio', x, 0.47, 0, 0.1, 0.035, 1.42); for (const s of [-1, 1]) Q.caja('correa', x, 0.56, s * 0.5, 0.05, 0.13, 0.02);
      const b = VEH.creaVehiculo('ciclista', [0x8a2f2a, 0x1f4f8f, 0x2f6b46][i % 3], { modelo: 'adulto1', bici: i % 2 ? 2 : 1 }); b.grupo.traverse(m => { if (m.name === 'persona') m.visible = false; m.raycast = () => {}; }); if (b.ponLuces) b.ponLuces({}); b.grupo.position.set(x, 0.47, i % 2 ? 0.05 : -0.05); b.grupo.rotation.y = (i % 2 ? 1 : -1) * Math.PI / 2; O.add(b.grupo); bicis.push(b); }
    let luces = null;
    if (q.placa) {      // la barra de atrás: matrícula y luces repetidas
      const x = fin - 0.02, W = 0.72; Q.caja('barra', x, 0.5, 0, 0.05, 0.16, W * 2); const tx = Q.lienzo(520, 110, (c, w, h) => { c.fillStyle = '#f4f5f2'; c.fillRect(0, 0, w, h); c.fillStyle = '#1c3f94'; c.fillRect(0, 0, 50, h); c.fillStyle = '#fff'; c.font = 'bold 34px Arial'; c.textAlign = 'center'; c.fillText('E', 25, 92); c.fillStyle = '#16181b'; c.font = 'bold 84px Arial'; c.textBaseline = 'middle'; c.fillText('0000 BBB', 286, h / 2 + 4); c.strokeStyle = '#16181b'; c.lineWidth = 5; c.strokeRect(2, 2, w - 4, h - 4); });
      Q.mat('placa', () => Q.std(0xffffff, { map: tx, roughness: 0.45, emissive: 0xffffff, emissiveMap: tx, emissiveIntensity: g.noche ? 0.35 : 0.04 })); const p = new THREE.PlaneGeometry(0.52, 0.11); p.rotateY(-Math.PI / 2); p.translate(x - 0.027, 0.5, 0); Q.mete('placa', p);
      const M = c => { const m = new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0, roughness: 0.35 }); (T.mats['pegado' + nM++] = m); return m; }, rojo = M(0xc3141a), iz = M(0xe8730e), de = M(0xe8730e);
      for (const s of [-1, 1]) for (const [m, z, w] of [[rojo, 0.44, 0.2], [s < 0 ? iz : de, 0.6, 0.11]]) { const geo = new THREE.BoxGeometry(0.03, 0.1, w); T.geos.push(geo); const b = new THREE.Mesh(geo, m); b.position.set(x - 0.03, 0.5, s * z); O.add(b); } luces = { rojo, iz, de };
    }
    Q.cierra(O, 'porta-'); const tapados = new Set();
    S.push((t, { veh }) => {
      const o = veh[a.d.id]; if (!o) return; O.visible = true; o.v.grupo.updateMatrixWorld(); O.matrix.copy(o.v.grupo.matrixWorld); O.matrixWorldNeedsUpdate = true;
      const e = estado(sim, a, t); if (luces) { const d = (t * 1.5) % 1 < 0.5, i = e.inter; luces.rojo.emissiveIntensity = e.freno ? 3.2 : g.noche || a.d.faros ? 0.9 : 0.1; luces.iz.emissiveIntensity = d && (i === 'izq' || i === 'emerg') ? 3 : 0; luces.de.emissiveIntensity = d && (i === 'der' || i === 'emerg') ? 3 : 0; }
      if (q.tapa) o.v.grupo.traverse(m => { if (m.isSprite && m.position.x < -0.5 && m.visible && m.position.y < 1.2) { m.visible = false; tapados.add(m); } });
    });
    L.push(Object.assign(() => {}, { libera: () => { Q.libera(); for (const m of tapados) m.visible = true; for (const b of bicis) if (b.libera) b.libera(); } }));
  };

  // ---------- tarjeta con el dibujo de los neumáticos ----------
  const dibujo = a => {
    const mm = a.d.dibujo, mal = mm < 1.6, tx = T.lienzo(512, 210, (x, W, H) => {
      const c = mal ? '#ff5a4a' : '#3ecf6d'; x.fillStyle = 'rgba(18,22,28,.86)'; x.beginPath(); x.roundRect(4, 4, W - 8, H - 8, 26); x.fill();
      x.fillStyle = '#8d949c'; x.beginPath(); x.moveTo(28, 178); x.lineTo(28, 60); const h = lim(mm / 8, 0, 1) * 84 + 3; let p = 28; for (let i = 0; i < 4; i++) { x.lineTo(p + 30, 60); x.lineTo(p + 32, 60 + h); x.lineTo(p + 44, 60 + h); x.lineTo(p + 46, 60); p += 46; } x.lineTo(p + 16, 60); x.lineTo(p + 16, 178); x.fill();
      x.strokeStyle = '#ffd23e'; x.lineWidth = 4; x.setLineDash([10, 7]); x.beginPath(); x.moveTo(22, 60 + 1.6 / 8 * 84 + 3); x.lineTo(p + 24, 60 + 1.6 / 8 * 84 + 3); x.stroke();
      x.textBaseline = 'middle'; x.fillStyle = c; x.font = 'bold 62px "Segoe UI", Arial, sans-serif'; x.fillText(String(mm).replace('.', ',') + ' mm', 262, 70); x.fillStyle = '#ffd23e'; x.font = '600 32px "Segoe UI", Arial, sans-serif'; x.fillText('Mínimo 1,6', 264, 124); x.fillStyle = '#dfe6ee'; x.fillText('Dibujo', 264, 162); });
    const m = new THREE.SpriteMaterial({ map: tx, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, fog: false }), sp = new THREE.Sprite(m); (T.mats['pegado' + nM++] = m); sp.name = 'dibujo-goma'; sp.renderOrder = 30; sp.raycast = () => {}; G.add(sp);
    S.push((t, { veh, cabina }) => { const o = veh[a.d.id]; sp.visible = !!o && (!cabina || cabina === a.d.id); if (!sp.visible) return; const G0 = o.v.grupo; G0.updateMatrixWorld(); if (cabina) { const j = o.v.ojo; sp.position.set(j.x + 0.95, j.y - 0.3, j.z + 0.36).applyMatrix4(G0.matrixWorld); sp.scale.set(0.3, 0.3 * 210 / 512, 1); } else { sp.position.set(0, 2.45, 0).applyMatrix4(G0.matrixWorld); sp.scale.set(2.3, 2.3 * 210 / 512, 1); } });
  };

  // ---------- amortiguadores ----------
  const bota = (a, q) => { const t0 = ya(q.tras); if (!(t0 < 1e8)) return; const A = q.amp ?? 0.07, D = q.dura ?? 4; let R = null, quien = null;      // la carrocería sube y baja; las ruedas se quedan casi en el suelo (dan saltitos de una quinta parte)
    S.push((t, { veh }) => { const o = veh[a.d.id], s = t - t0; if (!o || s < 0) return; const e = estado(sim, a, t), k = A * Math.exp(-3 * s / D) * lim(e.v / 3, 0, 1), w = 2 * Math.PI * 1.35; o.v.grupo.rotation.order = 'YXZ'; const dy = Math.max(-0.08, k * Math.sin(w * s)), dz = k * 0.42 * Math.sin(w * s + 1.2); if (quien !== o || !R || !R.length || !R[0][0].parent) { quien = o; R = []; o.v.grupo.traverse(x => { if (x.name === 'rueda' && x.parent && /^modelo/.test(x.parent.name)) R.push([x, x.position.y]); }); } o.v.grupo.position.y += dy; o.v.grupo.rotation.z += dz; for (const [m, y0] of R) { const e1 = m.parent.scale; m.position.y = y0 - (dy + m.position.x * e1.x * dz) * (dy + m.position.x * e1.x * dz > 0 ? 0.8 : 1) / e1.y; } o.v.grupo.rotation.x += k * 0.2 * Math.sin(w * 0.8 * s); });
    L.push(Object.assign(() => {}, { libera: () => { if (R) for (const [m, y0] of R) m.position.y = y0; } })); };

  // ---------- moto ya caída en el suelo, sin nadie encima ----------
  const tumba = (a, s) => { let p = null; S.push((t, { veh }) => { const o = veh[a.d.id]; if (!o) return; const G0 = o.v.grupo; G0.rotation.order = 'YXZ'; G0.rotation.x = s * 1.36; G0.position.y += 0.16; p = G0.getObjectByName('persona'); if (p) p.visible = false; }); L.push(Object.assign(() => {}, { libera: () => { if (p) p.visible = true; } })); };

  // ---------- quien conducía se ha bajado: desde ese momento el asiento va vacío (baja: suceso, bajaMas: segundos) ----------
  const baja = (a, t0) => { let c = null, quitado = false; S.push((t, { veh }) => { const o = veh[a.d.id]; if (!o) return; if (!c || !c.parent) c = o.v.grupo.getObjectByName('conductor'); if (!c) return; if (t >= t0 && c.visible) { c.visible = false; quitado = true; } else if (t < t0 && quitado) { c.visible = true; quitado = false; } }); L.push(Object.assign(() => {}, { libera: () => { if (c && quitado) c.visible = true; } })); };

  for (const a of sim.actores) { const d = a.d; if (d.humo) for (const q of [].concat(d.humo)) humo(a, q); if (d.fuego) fuego(a, d.fuego); if (d.floja) floja(a, d.floja); if (d.portabicis) portabicis(a, d.portabicis); if (d.dibujo != null) dibujo(a); if (d.bota) bota(a, d.bota); if (d.tumbada) tumba(a, d.tumbada); if (d.baja) baja(a, ya(d.baja) + (d.bajaMas || 0)); }
}


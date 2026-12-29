// piezas_averias.js — lo que se ve en «Testigos y averías», «Tracción» y las frenadas: cada rueda girando a su aire, el neumático que revienta y se queda
// plano, los trozos de goma, las cadenas, el barro o el hielo del suelo y las flechas de fuerza de cada rueda. Lo llama piezas_malestado.js; la física
// está en averias_sim.js. Todo sale del segundo t: vale hacia atrás y a cámara lenta. No importa three: se le pasa.
//   esc.flechas o variante.flechas: true      flechas en el suelo: verde, la rueda agarra; rojo, resbala; azul, la frena el ABS
//   actor.capo: suceso o segundo              el capó sigue cerrado: solo sale vapor por las juntas (actor.vapor: { desde, fuerza })
import { ruedasEn, SUELOS } from './averias_sim.js?v=878f00c0b1';
import { DT } from './sim.js?v=878f00c0b1';
const lim = (x, a, b) => Math.max(a, Math.min(b, x)), suave = x => { x = lim(x, 0, 1); return x * x * (3 - 2 * x); }, azar = n => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
export const hayAverias = (sim, esc, v) => !!((esc.suelos || v.suelos) || sim.actores.some(a => a.d.fisica || a.d.vapor || a.d.humoRueda));

export function montaAverias({ sim, esc, variante, g, G, THREE, cuando, alto, nacen, L, S, T, estado }) {
  const ya = q => (q == null ? 0 : typeof q === 'number' ? q : cuando(q)), en = (e, x, izq) => [e.x + Math.cos(e.h) * x - Math.sin(e.h) * izq, e.y + Math.sin(e.h) * x + Math.cos(e.h) * izq];
  const guarda = o => { T.geos.push(o); return o; }; let nM = 0; const matD = m => (T.mats['averia' + nM++] = m);

  // ---------- vapor del radiador: blanco, sale por las rendijas del capó y se queda atrás al andar ----------
  const vapor = (a, q) => {
    const t0 = ya(q.desde); if (!(t0 < 1e8)) return; const t1 = q.hasta ? ya(q.hasta) : 1e9, P = [], f = q.fuerza ?? 1, morro = a.T.L / 2; let k = 0;
    for (let t = Math.max(0, t0); t < sim.dur + 1; t += 0.045) {
      const s = suave((t - t0 + (t0 <= 0 ? 5 : 0)) / (q.crece ?? 4)) * (t > t1 ? Math.max(0.15, 1 - (t - t1) / 12) : 1), e = estado(sim, a, Math.min(t, sim.dur)), i = ++k; if (azar(i + 0.7) > 0.25 + 0.75 * s) continue;
      const junta = i % 3, w = en(e, junta === 0 ? morro - 0.12 : junta === 1 ? morro - 1.05 : morro - 0.5, junta === 2 ? (i % 2 ? 0.72 : -0.72) : (azar(i + 0.4) - 0.5) * 1.2), v = Math.min(e.v, 26);
      P.push([t, w[0], alto(w[0], w[1]) + (junta === 0 ? 0.72 : 0.95), -w[1], Math.cos(e.h) * v * 0.3, 1.1 + 1.3 * azar(i + 0.2), -Math.sin(e.h) * v * 0.3, (v > 5 ? 1.5 : 2.6) + 1.2 * azar(i + 0.9), 0.07, (0.55 + 1.15 * s) * f, (0.2 + 0.42 * s) * f]);
    }
    nacen(P, { color: g.noche ? 0x7d8288 : 0xf4f6f8, nombre: 'vapor-motor', viento: [0.5, 0, 0.3], roce: 1.3 });
  };

  // ---------- humo de unos frenos quemados: actor.humoRueda { desde, eje: 0 delante | 1 detrás } ----------
  const humoRueda = (a, q) => {
    const t0 = ya(q.desde), P = []; if (!(t0 < 1e8)) return; let i = 0;
    for (let t = t0; t < sim.dur + 1; t += 0.05) for (const l of [-1, 1]) { const e = estado(sim, a, Math.min(t, sim.dur)), s = suave((t - t0) / 5), n = ++i, w = en(e, a.T.L * (q.eje ? -0.3 : 0.3), l * (a.T.W / 2 - 0.02)); if (azar(n) > 0.3 + 0.7 * s) continue; P.push([t, w[0], alto(w[0], w[1]) + 0.36, -w[1], Math.cos(e.h) * e.v * 0.35 - Math.sin(e.h) * l * 0.4, 0.7 + 0.6 * azar(n + 0.2), -(Math.sin(e.h) * e.v * 0.35 + Math.cos(e.h) * l * 0.4), 1.2 + azar(n + 0.8), 0.06, 0.4 + 0.6 * s, 0.16 + 0.24 * s]); }
    nacen(P, { color: g.noche ? 0x66696d : 0xc9cacb, nombre: 'humo-frenos', roce: 1.2 });
  };

  // ---------- goma que salta al reventar ----------
  const goma = a => {
    const f = a.fis, q = a.d.fisica.revienta; if (!f || !q) return; const t0 = ya(q.desde); if (!(t0 < sim.dur)) return; const r = f.B.ru[q.rueda], P = [], H = []; let i = 0;
    for (let t = t0; t < Math.min(sim.dur, t0 + 9); t += 0.02) {
      const e = estado(sim, a, t); if (e.v < 2 && t > t0 + 1) break; const w = en(e, r[0], r[1]), y = alto(w[0], w[1]), de = t - t0, n = de < 0.12 ? 9 : de < 2.2 ? (azar(i) < 0.5 ? 1 : 0) : azar(i) < 0.12 ? 1 : 0;
      for (let j = 0; j < n; j++) { i++; const k = azar(i + 0.3), l = (azar(i + 0.6) - 0.5) * 5 + (r[1] > 0 ? 2 : -2) * k, v = e.v * (0.45 + 0.5 * k); P.push([t, w[0], y + 0.12 + 0.2 * k, -w[1], Math.cos(e.h) * v - Math.sin(e.h) * l, 1.2 + 3.2 * azar(i + 0.1), -(Math.sin(e.h) * v + Math.cos(e.h) * l), 0.9 + 0.5 * k, 0.05 + 0.08 * k, 0.05 + 0.09 * k, 1.6]); } i++;
      if (de < 0.5 || (e.v > 4 && i % 2)) { const s = de < 0.5 ? 1 : 0.32; H.push([t, w[0], y + 0.25, -w[1], Math.cos(e.h) * e.v * 0.45, 0.6 + azar(i) * 0.8, -Math.sin(e.h) * e.v * 0.45, 1.1 + 0.9 * azar(i + 0.8), 0.15, 0.5 + 0.9 * s, 0.34 * s]); }
    }
    nacen(P, { color: 0x15161a, nombre: 'goma', viento: [0, 0, 0], roce: 0.9, cae: 4.9, orden: 6 }); nacen(H, { color: g.noche ? 0x55585c : 0xb9bcbf, nombre: 'humo-goma', roce: 1.2 });
  };
  // ---------- barro o nieve que lanza la rueda que patina ----------
  const salpica = a => {
    const f = a.fis; if (!f) return; const L0 = (esc.suelos || []).concat(variante.suelos || []), nieve = g.mu < 0.3, P = [], R = 0.32; let i = 0; if (!nieve && !L0.some(s => s.tipo === 'barro' || s.tipo === 'nieve')) return;
    for (let k = f.k0; k < Math.min(sim.nT - 1, sim.dur / DT); k++) f.B.ru.forEach((r, j) => {
      const om = (f.GIR[j][k + 1] - f.GIR[j][k]) / DT * R, h = f.H[k], vl = a.V[k], pat = om - vl; if (pat < 1.2) return; const x = f.X[k] + Math.cos(h) * r[0] - Math.sin(h) * r[1], y = f.Y[k] + Math.sin(h) * r[0] + Math.cos(h) * r[1]; let q = nieve ? 'nieve' : null; const u = g.uDe(x, y), d = -(g.ulDe ? g.ulDe(x, y)[1] : 0);
      for (const s of L0) if (u > s.u[0] && u < s.u[1] && d > s.der[0] && d < s.der[1]) q = s.tipo; if (q !== 'barro' && q !== 'nieve') return; const n = pat > 5 ? 2 : 1;
      for (let z = 0; z < n; z++) { i++; const c = azar(i), v = lim(pat, 0, 11) * (0.35 + 0.5 * c), l = (azar(i + 0.5) - 0.5) * 1.6; P.push([k * DT + azar(i + 0.2) * DT, x - Math.cos(h) * 0.25, alto(x, y) + 0.12, -(y - Math.sin(h) * 0.25), -Math.cos(h) * v - Math.sin(h) * l, 1.0 + v * 0.42 * azar(i + 0.8), Math.sin(h) * v - Math.cos(h) * l, 0.8 + 0.5 * c, 0.03 + 0.04 * c, q === 'barro' ? 0.05 + 0.06 * c : 0.1 + 0.14 * c, q === 'barro' ? 1.5 : 0.7]); }
    });
    nacen(P, { color: nieve ? 0xf3f6fa : 0x4a3524, nombre: nieve ? 'nieve-lanzada' : 'barro-lanzado', viento: [0, 0, 0], roce: 0.8, cae: 4.9 });
  };

  // ---------- suelos: barro, hielo, nieve, charco ----------
  for (const s of (esc.suelos || []).concat(variante.suelos || [])) {
    const [u0, u1] = s.u, [d0, d1] = s.der, nu = Math.max(6, Math.round((u1 - u0) / 0.35)), nd = Math.max(5, Math.round((d1 - d0) / 0.22)), P = [], C = [], ix = [], sem = u0 * 3.1 + d0 * 7.7, ru = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = suave(x - i), h = suave(y - j), v = (a, b) => azar(a * 57.3 + b * 131.9 + sem); return (v(i, j) * (1 - f) + v(i + 1, j) * f) * (1 - h) + (v(i, j + 1) * (1 - f) + v(i + 1, j + 1) * f) * h; };
    const col = { barro: [0.105, 0.066, 0.04], hielo: [0.72, 0.82, 0.9], nieve: [0.92, 0.94, 0.97], charco: [0.10, 0.12, 0.14] }[s.tipo], barro = s.tipo === 'barro';
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nd; j++) {
      const p = i / nu, q = j / nd, bor = Math.min(p * (u1 - u0), (1 - p) * (u1 - u0), q * (d1 - d0) * 1.6, (1 - q) * (d1 - d0) * 1.6), n = ru(i * 0.35 * 0.9, j * 0.22 * 1.7), n2 = ru(i * 0.35 * 3.1 + 40, j * 0.22 * 3.3), u = u0 + p * (u1 - u0), d = d0 + q * (d1 - d0), w = g.xy(u, -d); P.push(w[0], alto(w[0], w[1]) + 0.012 + (barro ? 0.045 * n2 * suave(bor / 0.5) : 0.004), -w[1]);
      const k = 0.7 + 0.55 * n; C.push(col[0] * k, col[1] * k, col[2] * k, suave((bor - 0.05 - 0.45 * n) / 0.35) * (barro ? 1 : s.tipo === 'hielo' ? 0.75 : 0.9));
    }
    for (let i = 0; i < nu; i++) for (let j = 0; j < nd; j++) { const a = i * (nd + 1) + j, b = a + nd + 1; ix.push(a, a + 1, b, b, a + 1, b + 1); }
    const geo = guarda(new THREE.BufferGeometry()); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(C, 4)); geo.setIndex(ix); geo.computeVertexNormals(); const N = geo.attributes.normal; if (N.getY(Math.floor(N.count / 2)) < 0) for (let i = 0; i < N.count; i++) N.setXYZ(i, -N.getX(i), -N.getY(i), -N.getZ(i));
    const m = new THREE.Mesh(geo, matD(new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, depthWrite: false, roughness: barro ? 0.38 : s.tipo === 'nieve' ? 0.9 : 0.08, metalness: 0, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }))); m.name = 'suelo-' + s.tipo; m.receiveShadow = true; m.renderOrder = 1; m.raycast = () => {}; G.add(m);
  }

  // ---------- ruedas, una a una ----------
  const verFlechas = variante.flechas ?? esc.flechas;
  for (const a of sim.actores) {
    if (a.d.vapor) vapor(a, a.d.vapor); if (a.d.humoRueda) humoRueda(a, a.d.humoRueda); if (!a.d.fisica || !a.fis || !a.fis.propia) continue; goma(a); salpica(a);
    const cad = a.fis.cad, st = [0, 1, 2, 3].map(() => ({ ant: null, ve: 0 })); let piv = null, de = null, FL = null;
    const busca = o => { const l = [null, null, null, null]; o.v.grupo.traverse(x => { if (x.name === 'rueda' && x.parent && /^modelo/.test(x.parent.name)) l[(x.position.x > 0 ? 0 : 2) + (x.position.z > 0 ? 1 : 0)] ||= x; }); return l.every(Boolean) ? l : null; };
    const giran = p => { let m = null; p.traverse(x => { if (!m && x.userData.ang !== undefined) m = x; }); return m; };
    if (verFlechas && typeof document !== 'undefined') { const forma = new THREE.Shape(); [[0, 0.055], [0.72, 0.055], [0.72, 0.15], [1, 0], [0.72, -0.15], [0.72, -0.055], [0, -0.055]].forEach((p, i) => (i ? forma.lineTo(...p) : forma.moveTo(...p))); const geo = guarda(new THREE.ShapeGeometry(forma)); geo.rotateX(-Math.PI / 2);
      FL = a.fis.B.ru.map(() => { const m = new THREE.Mesh(geo, matD(new THREE.MeshBasicMaterial({ color: 0x35d06a, side: THREE.DoubleSide, toneMapped: false, depthTest: true, transparent: true, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -8 }))); m.name = 'flecha-rueda'; m.renderOrder = 6; m.raycast = () => {}; G.add(m); return m; }); }
    const cadena = (p, r) => { const k = new THREE.Group(), geo = guarda(new THREE.TorusGeometry(r * 0.97, 0.012, 5, 40)), mat = matD(new THREE.MeshStandardMaterial({ color: 0xb8bcc0, metalness: 0.85, roughness: 0.35 })), barra = guarda(new THREE.BoxGeometry(0.03, 0.022, 0.24)); for (const z of [-0.115, 0.115]) { const m = new THREE.Mesh(geo, mat); m.position.z = z; k.add(m); } for (let i = 0; i < 12; i++) { const m = new THREE.Mesh(barra, mat), an = i / 12 * Math.PI * 2; m.position.set(Math.cos(an) * (r + 0.008), Math.sin(an) * (r + 0.008), 0); m.rotation.set(0, 0, an + Math.PI / 2); m.rotateY(i % 2 ? 0.35 : -0.35); k.add(m); } k.name = 'cadena'; k.traverse(x => { x.raycast = () => {}; }); return k; };
    S.push((t, { veh }) => {
      const o = veh[a.d.id]; if (!o || !o.v.grupo) return; if (de !== o || !piv || !piv[0].parent) { piv = busca(o); de = o; if (piv) piv.forEach((p, i) => { if (cad[i] && !p.userData.cadena) { const m = giran(p) || p; const k = cadena(p, 0.325); m.add(k); p.userData.cadena = k; } }); }
      const R = ruedasEn(a, t, DT); if (!R) return; const e = estado(sim, a, t), G0 = o.v.grupo;
      if (piv) piv.forEach((p, i) => {
        const m = giran(p); if (m) { const s = st[i], d = s.ant == null ? 0 : R.gir[i] - s.ant; s.ant = R.gir[i]; s.ve = (s.ve + lim(d, -0.32, 0.32)) % (Math.PI * 2); m.rotation.z = -s.ve; if (p.userData.cadena && p.userData.cadena.parent === m) p.userData.cadena.visible = true; }
        const pl = 1 - R.aire[i]; p.scale.y = 1 - 0.2 * pl;
      });
      const F = [0, 1, 2, 3].map(i => 1 - R.aire[i]); if (F.some(x => x > 0.01)) { G0.rotation.order = 'YXZ'; const dl = (F[0] + F[2] - F[1] - F[3]), df = (F[0] + F[1] - F[2] - F[3]); G0.rotation.x += -dl * 0.033; G0.rotation.z += -df * 0.0125; G0.position.y -= 0.017 * (F[0] + F[1] + F[2] + F[3]); }
      else if (!e.chocado) { G0.rotation.order = 'YXZ'; const tr = lim((R.n[2] + R.n[3] - R.n[0] - R.n[1]) / (a.fis.B.M * 9.81) - (1 - 2 * a.fis.B.del), -0.6, 0.6), la = lim((R.n[1] + R.n[3] - R.n[0] - R.n[2]) / (a.fis.B.M * 9.81), -0.8, 0.8); G0.rotation.z += tr * 0.05; G0.rotation.x += la * 0.05; }      // la carrocería cabecea y se inclina con el peso
      if (FL) FL.forEach((m, i) => {
        const r = a.fis.B.ru[i], l = Math.hypot(R.fx[i], R.fy[i]), an = Math.atan2(R.fy[i], R.fx[i]) + e.h + (r[3] ? R.vol : 0), ver = l > 90 && !e.chocado; m.visible = ver; if (!ver) return;
        const fu = r[1] > 0 ? 0.42 : -0.42, w = en(e, r[0], r[1] + fu), res = R.des[i] > 1.1; m.position.set(w[0], alto(w[0], w[1]) + 0.05, -w[1]); m.rotation.set(0, an, 0); const k = lim(l / 2300, 0.22, 2.1); m.scale.set(k, 1, lim(0.8 + k * 0.5, 0.9, 1.7)); m.material.color.setHex(res ? 0xff4538 : R.abs && e.freno ? 0x3aa0ff : 0x2fd464);
      });
    });
    L.push(Object.assign(() => {}, { libera: () => { if (piv) piv.forEach(p => { p.scale.y = 1; if (p.userData.cadena) { p.userData.cadena.removeFromParent(); p.userData.cadena = null; } }); } }));
  }
}
void SUELOS;

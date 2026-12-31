// piezas_x_testigos.js — lo que se ve en escenas_x_testigos.js y no estaba en las demás piezas. Lo llama piezas_nuevas.js. No importa three: se le pasa. Vale en cualquier escena o versión:
//   capo: { de: 'A', k0: 0.03, pasos: [[cuando, k, dur], …], liquido: true }   el capó de ese turismo: 0 cerrado … 1 arriba del todo. liquido: con el tapón azul del limpiaparabrisas
//   silla: { de: 'A' }                       silla de bebé a contramarcha en el asiento del acompañante
//   cabina: { de: 'A', pasos: [[cuando, grados, dur], …] }   la cabina del camión, que se vuelca hacia delante
//   sinEnchufe: { de: 'A', hasta: cuando }   los intermitentes y el freno del remolque no lucen hasta entonces
//   cargador: { en: [u, der], de: 'A', desde: cuando }   poste de carga y, desde ese momento, el cable puesto
// «cuando»: segundo, 'A:suceso' o 'P.hecho' (lo que hace una persona, persona_guion.js), con más segundos detrás: 'P.cierra+0.3'. PENDIENTE DE REVISAR POR UN PROFESOR DE AUTOESCUELA.
import { ponGuion, suave } from './persona_guion.js?v=5b26c4c451';
import { sitios } from './persona_actua.js?v=5b26c4c451';
import { ambiente } from './piezas_x_coche.js?v=5b26c4c451';
import { taller } from './piezas_util.js?v=5b26c4c451';
const de = (esc, v, k) => (v && v[k] !== undefined ? v[k] : esc[k]), CLAVES = ['capo', 'silla', 'cabina', 'sinEnchufe', 'cargador'];
export const hay = (sim, esc, v) => CLAVES.some(k => { const q = de(esc, v, k); return q && q.de; });
// el segundo de cada «cuando», con lo que hacen las personas ya calculado
export function relojDe(sim, esc, v, cuando) {
  let H = null; const hechos = () => { if (!H) { H = {}; const c = { ...sitios(sim), ...ambiente(sim, cuando) }; for (const p of [...(esc.actuan || []), ...((v && v.actuan) || [])]) { const g = ponGuion(p, c); for (const k in g.hechos) H[p.id + '.' + k] = g.hechos[k]; } } return H; };
  return q => { if (typeof q === 'number') return q; if (q == null) return Infinity; const [k, m] = String(q).split('+'); const t = k.includes('.') ? hechos()[k] : cuando(k); return (t ?? Infinity) + (+m || 0); };
}
// valor en el segundo t de una lista [[t0, valor, dur], …]
const lleva = (k0, L, t) => { let k = k0; for (const [t0, v, d] of L) { if (t < t0) break; k += (v - k) * suave((t - t0) / Math.max(0.05, d)); } return k; };
const pintura = v => { let m = null; v.grupo.traverse(o => { if (!m && o.isMesh && o.name === 'pintura') m = o.material; }); return m; };

export function monta(sim, esc, v, THREE, grupo, VEH, cuando) {
  const G = new THREE.Group(); G.name = 'x_testigos'; grupo.add(G); const T = taller(THREE, G), ya = relojDe(sim, esc, v, cuando), P = [], q = k => de(esc, v, k);
  if (q('capo')) P.push(capo(THREE, T, q('capo'), ya)); if (q('silla')) P.push(silla(THREE, T, q('silla'))); if (q('cabina')) P.push(cabina(THREE, q('cabina'), ya)); if (q('sinEnchufe')) P.push(sinEnchufe(q('sinEnchufe'), ya)); if (q('cargador')) P.push(cargador(THREE, T, G, sim, q('cargador'), ya));
  return { ponTiempo() {}, sobre(t, x) { for (const p of P) p.sobre(t, x); }, libera() { for (const p of P) p.libera(); T.libera(); G.removeFromParent(); } };
}

// ---------- el capó: se calca la chapa del propio coche, y al levantarse deja ver el hueco del motor ----------
const CAPO = { peugeot_308: [1.25, 1.99], tucson: [1.2, 2.02], qashqai: [1.27, 2.0], tesla3: [1.27, 1.95] };
function capo(THREE, T, q, ya) {
  const L = (q.pasos || []).map(([t, k, d]) => [ya(t), k, d ?? 0.8]).sort((a, b) => a[0] - b[0]); let O = null, pend = false, muerto = false;
  function crea(v) {
    const F = CAPO[v.clave]; if (!F) return null; const G = v.grupo, raiz = G.children.find(o => o.name.startsWith('modelo:')); if (!raiz) return null; G.updateMatrixWorld(true); const inv = G.matrixWorld.clone().invert(), ms = raiz.children.filter(o => o.isMesh && !/^(luz|destello)/.test(o.name)), R = new THREE.Raycaster(), p = new THREE.Vector3();
    const alto = (x, z) => { R.set(p.set(x, 3, z).clone().applyMatrix4(G.matrixWorld), new THREE.Vector3(0, -1, 0).transformDirection(G.matrixWorld)); const c = R.intersectObjects(ms, false)[0]; return c ? c.point.clone().applyMatrix4(inv).y : 0; };
    const [x0, x1] = F, nx = 14, nz = 16, Y = [], W = [], C = []; for (let i = 0; i <= nx; i++) { const x = x0 + (x1 - x0) * i / nx, c = alto(x, 0); let w = 0.72; while (w > 0.4 && c - Math.min(alto(x, w), alto(x, -w)) > 0.085) w -= 0.02; C.push(c); W.push(w); } for (let i = 1; i <= nx; i++) W[i] = Math.min(W[i], W[i - 1]);
    for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) { const x = x0 + (x1 - x0) * i / nx, z = (j / nz * 2 - 1) * W[i]; Y.push([x, Math.max(alto(x, z), C[i] - 0.1), z]); }
    const hoja = (dy, enc, abajo) => { const P = [], ix = [], cx = (x0 + x1) / 2; for (const [x, y, z] of Y) P.push(cx + (x - cx) * enc, y + dy, z * enc); for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const a = i * (nz + 1) + j, b = a + nz + 1; ix.push(...(abajo ? [a, b, a + 1, b, b + 1, a + 1] : [a, a + 1, b, b, a + 1, b + 1])); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(ix); g.computeVertexNormals(); T.geos.push(g); return g; };
    const M = new THREE.Group(); M.name = 'capo'; const eje = new THREE.Group(), y0 = C[0]; eje.position.set(x0, y0, 0); const cuelga = new THREE.Group(); cuelga.position.set(-x0, -y0, 0); eje.add(cuelga); M.add(eje); const nm = o => { o.raycast = () => {}; o.userData.sinAbollar = true; return o; };
    const pin = pintura(v), mc = pin ? pin.clone() : T.std(0x2f6fde, { roughness: 0.35 }); T.mats['capo' + Math.random()] = mc; mc.side = THREE.DoubleSide; mc.vertexColors = false; if (mc.color && pin && pin.vertexColors) mc.color.set(v.color ?? 0x2f6fde);
    const ch = nm(new THREE.Mesh(hoja(0.006, 1, false), mc)), fo = nm(new THREE.Mesh(hoja(-0.022, 0.97, false), T.mat('capoF', () => T.std(0x1b1d21, { side: THREE.DoubleSide, roughness: 0.95 })))); ch.castShadow = true; cuelga.add(ch, fo);
    const hueco = new THREE.Group(); M.add(hueco); hueco.add(nm(new THREE.Mesh(hoja(0.004, 0.95, false), T.mat('hueco', () => T.std(0x0d0e10, { roughness: 1, side: THREE.DoubleSide })))));
    // lo de dentro: tapa del motor, batería, depósitos y tubos, bajo la línea del capó
    const xm = (x0 + x1) / 2, alt = x => C[Math.round((x - x0) / (x1 - x0) * nx)] + 0.004, caja = (x, z, a, h, b, col, r = 0.7) => { const g = new THREE.BoxGeometry(a, h, b); T.geos.push(g); const o = nm(new THREE.Mesh(g, T.mat('m' + col, () => T.std(col, { roughness: r })))); o.position.set(x, alt(x) + h / 2 - 0.01, z); hueco.add(o); return o; };
    caja(xm, 0, 0.36, 0.035, 0.52, 0x2b2e33, 0.5); caja(xm, 0, 0.08, 0.04, 0.4, 0x3d4148, 0.4); caja(xm - 0.1, 0.47, 0.24, 0.05, 0.2, 0x17181b); caja(xm - 0.05, 0.44, 0.05, 0.06, 0.04, 0xb3261e); caja(xm + 0.1, -0.46, 0.2, 0.035, 0.16, 0xd9d6cc);
    const ta = (x, z, col, r) => { const g = new THREE.CylinderGeometry(r, r, 0.045, 20); T.geos.push(g); const o = nm(new THREE.Mesh(g, T.mat('t' + col, () => T.std(col, { roughness: 0.4 })))); o.position.set(x, alt(x) + 0.03, z); hueco.add(o); }; ta(xm + 0.12, -0.46, 0x1c1d20, 0.035); if (q.liquido !== false) ta(xm + 0.24, 0.42, 0x1f66d8, 0.042);
    G.add(M); return { v, M, eje, hueco, L: x1 - x0 };
  }
  return { sobre(t, { veh }) {
    const o = veh[q.de]; if (!o) return; if (!O || O.v !== o.v) { if (O && O.M) O.M.removeFromParent(); O = null; if (!pend) { pend = true; Promise.resolve(o.v.listo).then(() => { pend = false; if (!muerto) O = crea(o.v) || { v: o.v }; }); } if (!O) return; }
    if (!O.M) return; const k = lleva(q.k0 || 0, L, t); O.k = k; O.M.visible = k > 0.001; const tiembla = k > 0.01 && k < 0.12 ? 0.004 * Math.sin(t * 31) : 0; O.eje.rotation.z = k * 1.12 + tiembla; O.hueco.visible = k > 0.06;
  }, libera() { muerto = true; if (O && O.M) O.M.removeFromParent(); } };
}

// ---------- silla de bebé a contramarcha en el asiento de delante ----------
function silla(THREE, T, q) {
  let O = null; const crea = v => {
    const j = v.ojo || { x: 0.1, y: 1.2, z: -0.37 }, x = (j.x ?? j[0]) - 0.02, y = (j.y ?? j[1]) - 0.62, z = Math.abs(j.z ?? j[2]) || 0.37, G = new THREE.Group(); G.name = 'silla-bebe'; G.position.set(x, y, z);
    const M = (k, c, r = 0.85) => T.mat('s' + k, () => T.std(c, { roughness: r, side: THREE.DoubleSide })), pon = (g, m, p, r) => { T.geos.push(g); const o = new THREE.Mesh(g, m); o.position.set(...p); if (r) o.rotation.set(...r); o.castShadow = true; o.raycast = () => {}; G.add(o); return o; };
    // la concha: media cáscara tumbada, con el respaldo hacia el salpicadero
    const con = (R, m, dy) => { const g = new THREE.SphereGeometry(R, 24, 14, 0, Math.PI * 2, Math.PI * 0.42, Math.PI * 0.58), o = pon(g, m, [0.02, 0.3 + dy, 0], [0, 0, 0.55]); o.scale.set(1.45, 1, 0.85); return o; }; con(0.25, M('fuera', 0x23262c, 0.5), 0); con(0.225, M('tela', 0x7f8fa3), 0.012);
    pon(new THREE.TorusGeometry(0.215, 0.013, 10, 26, Math.PI), M('asa', 0x15171a, 0.4), [0.03, 0.36, 0], [0, Math.PI / 2, 0]); pon(new THREE.BoxGeometry(0.44, 0.09, 0.34), M('base', 0x15171a, 0.6), [0, 0.03, 0]);
    // el bebé, dormido bajo la mantita y con gorro
    const c = pon(new THREE.SphereGeometry(0.075, 20, 14), M('piel', 0xe2b08d, 0.7), [0.16, 0.36, 0]); c.scale.set(1, 1, 0.92); const go = pon(new THREE.SphereGeometry(0.081, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), M('gorro', 0xf2e6c8), [0.168, 0.368, 0], [0, 0, -0.75]); go.scale.set(1, 1, 0.95); const ma = pon(new THREE.SphereGeometry(0.13, 20, 12), M('manta', 0xf0c36a), [-0.02, 0.27, 0], [0, 0, 0.35]); ma.scale.set(1.35, 0.62, 0.95);
    // el cinturón del coche que la sujeta
    const cu = new THREE.CatmullRomCurve3([[-0.2, 0.1, -0.2], [0.0, 0.16, -0.19], [0.24, 0.3, -0.05], [0.24, 0.32, 0.08], [0.02, 0.24, 0.21], [-0.24, 0.42, 0.24]].map(p => new THREE.Vector3(...p))); pon(new THREE.TubeGeometry(cu, 30, 0.012, 6), M('cinta', 0x2a2d33), [0, 0, 0]);
    v.grupo.add(G); return { v, G }; };
  return { sobre(t, { veh }) { const o = veh[q.de]; if (!o) return; if (!O || O.v !== o.v) { if (O) O.G.removeFromParent(); O = crea(o.v); } }, libera() { if (O) O.G.removeFromParent(); } };
}

// ---------- la cabina del camión, que se vuelca: solo mientras está inclinada, los triángulos de la cabina (y sus puertas) pasan a un grupo que gira sobre su bisagra ----------
function cabina(THREE, q, ya) {
  const L = q.pasos.map(([t, k, d]) => [ya(t), k * Math.PI / 180, d ?? 0.8]).sort((a, b) => a[0] - b[0]), PX = 2.55, PY = 1.0, CX = 0.2, CY = 1.12; let O = null;
  function parte(v) {
    const raiz = v.grupo.children.find(o => o.name.startsWith('modelo:')); if (!raiz || !/man/.test(v.clave || '')) return null;
    const eje = new THREE.Group(), cu = new THREE.Group(), hechas = [], geos = [], sueltas = []; eje.position.set(PX, PY, 0); cu.position.set(-PX, -PY, 0); eje.add(cu); eje.name = 'cabina-suelta'; raiz.add(eje);
    for (const o of raiz.children.slice()) {
      if (/^puerta:/.test(o.name)) { sueltas.push(o); cu.add(o); continue; } if (!o.isMesh || !o.geometry.attributes.position) continue;
      const g = o.geometry, A = g.attributes.position, ix = g.index, n = ix ? ix.count : A.count, S = [], C = [], w = i => (ix ? ix.getX(i) : i);
      for (let i = 0; i < n; i += 3) { const a = w(i), b = w(i + 1), c = w(i + 2), x = (A.getX(a) + A.getX(b) + A.getX(c)) / 3, y = (A.getY(a) + A.getY(b) + A.getY(c)) / 3; (x > CX && y > CY ? C : S).push(a, b, c); }
      if (!C.length) continue; const h = I => { const z = new THREE.BufferGeometry(); for (const k in g.attributes) z.setAttribute(k, g.attributes[k]); z.setIndex(I); z.boundingSphere = g.boundingSphere; geos.push(z); return z; }; const m = new THREE.Mesh(h(C), o.material); m.name = o.name; m.castShadow = o.castShadow; m.frustumCulled = false; m.position.copy(o.position); m.quaternion.copy(o.quaternion); m.scale.copy(o.scale); m.raycast = () => {}; cu.add(m); const s = h(S); o.geometry = s; hechas.push([o, g, m, s]); }
    return { v, eje, hechas, quita() { for (const [o, g, , s] of hechas) if (o.geometry === s) o.geometry = g.userData.suelta || g; for (const o of sueltas) if (o.parent === cu) raiz.add(o); eje.removeFromParent(); for (const g of geos) { for (const k of Object.keys(g.attributes)) g.deleteAttribute(k); g.dispose(); } } };
  }
  return { sobre(t, { veh }) { const o = veh[q.de], k = Math.max(0, lleva(0, L, t)); if (O && (!o || O.v !== o.v || k < 0.002)) { O.quita(); O = null; } if (!o || k < 0.002) return; O ||= parte(o.v); if (!O) return; for (const [a, , m] of O.hechas) { m.visible = a.visible; m.material = a.material; } O.eje.rotation.z = -k; },
    libera() { if (O) O.quita(); O = null; } };
}

// ---------- el remolque sin enchufar ----------
function sinEnchufe(q, ya) { const t1 = ya(q.hasta); let ant = null; return { sobre(t, { veh }) { const o = veh[q.de], R = o && o.v.remolque; if (!R) return; const ver = t >= t1; if (ant !== R || !ver) { ant = R; } R.traverse(x => { if (/^luz:/.test(x.name)) { x.userData.des ||= x.material; if (!ver) x.visible = false; else x.visible = true; } else if (/^destello:/.test(x.name)) x.material.opacity !== undefined && (x.scale.x, x.userData.tam ??= x.scale.x, x.scale.setScalar(ver ? x.userData.tam : 1e-4)); }); }, libera() { if (ant) ant.traverse(x => { if (/^luz:/.test(x.name)) x.visible = true; else if (x.userData.tam) x.scale.setScalar(x.userData.tam); }); } }; }

// ---------- cargador de coche eléctrico, con su cable ----------
function cargador(THREE, T, G, sim, q, ya) {
  const g = sim.g, p = g.xy(q.en[0], -q.en[1]), h = p[2] - Math.PI / 2, y = g.altura ? g.altura(p[0], p[1]) : 0, M = new THREE.Group(); M.position.set(p[0], y, -p[1]); M.rotation.y = h; G.add(M);
  const caja = (x, yy, z, a, b, c, col, r = 0.6, em) => { const ge = new THREE.BoxGeometry(a, b, c); T.geos.push(ge); const o = new THREE.Mesh(ge, T.mat('c' + col, () => T.std(col, { roughness: r, ...(em ? { emissive: col, emissiveIntensity: 0.7 } : {}) }))); o.position.set(x, yy, z); o.castShadow = true; o.raycast = () => {}; M.add(o); return o; };
  for (const z of [0, 3]) { caja(0, 0.06, z, 0.7, 0.12, 0.8, 0x9da3a8, 0.9); caja(0, 0.98, z, 0.32, 1.75, 0.5, 0xf1f3f4, 0.45); caja(-0.165, 1.35, z, 0.012, 0.36, 0.34, 0x14181d, 0.2); caja(-0.166, 0.95, z, 0.012, 0.16, 0.2, 0x25b36b, 0.4, true); caja(0, 1.88, z, 0.34, 0.06, 0.52, 0x25b36b, 0.4, true); }
  const t0 = q.desde == null ? Infinity : ya(q.desde); let ca = null, para = null;
  return { sobre(t, { veh }) { const o = veh[q.de]; if (!o || t < t0) { if (ca) ca.visible = false; return; } if (!ca || para !== o.v) { para = o.v; if (ca) ca.removeFromParent(); o.v.grupo.updateMatrixWorld(true); const a = new THREE.Vector3(-0.17, 1.05, 0.1).applyMatrix4(M.matrixWorld), b = new THREE.Vector3(-1.78, 0.88, -0.9).applyMatrix4(o.v.grupo.matrixWorld), m = a.clone().lerp(b, 0.5); m.y = Math.min(a.y, b.y) - 0.7; const cu = new THREE.CatmullRomCurve3([a, a.clone().lerp(m, 0.5).setY(m.y + 0.28), m, b.clone().lerp(m, 0.4).setY(m.y + 0.35), b]), ge = new THREE.TubeGeometry(cu, 36, 0.019, 8); T.geos.push(ge); ca = new THREE.Mesh(ge, T.mat('cable', () => T.std(0x15171a, { roughness: 0.6 }))); ca.raycast = () => {}; ca.castShadow = true; G.add(ca); } ca.visible = true; }, libera() { if (ca) ca.removeFromParent(); } };
}

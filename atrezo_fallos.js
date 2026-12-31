// atrezo_fallos.js — lo que lleva encima el coche o quien conduce en las escenas de modos_clase.js: móvil, cinturón, auriculares, café, cajas en el techo, un faro fundido o
// las luces de freno que no van. Se cuelga de los vehículos ya montados y se quita entero con quita().
//   const Z = creaAtrezo(v);  Z.pon(variante)  tras cada montaEscena;  Z.quita()
// En la variante: atrezo: { A: ['movil', 'cinturon', 'cascos', 'cafe', 'cajasSueltas', 'cajasAtadas'] }, sinLuzFreno: { A: true }; en el actor: faroFundido: 'izq' | 'der'.
const G = 9.81, MU = 0.32;
export function creaAtrezo(v) {
  const T = v.THREE, E = v.E, puestos = [], V3 = (x, y, z) => new T.Vector3(x, y, z); let n = 0;
  const mat = (color, x = {}) => new T.MeshStandardMaterial({ color, roughness: 0.6, metalness: 0.05, ...x }), malla = (g, m, p, r) => { const o = new T.Mesh(g, m); if (p) o.position.set(...p); if (r) o.rotation.set(...r); o.castShadow = true; o.raycast = () => {}; o.userData.sinAbollar = true; return o; };
  // cinta que sigue unos puntos, con el ancho hacia un lado
  function cinta(pts, w, lado) { const c = new T.CatmullRomCurve3(pts.map(p => V3(...p))), N = 24, P = [], I = []; for (let i = 0; i <= N; i++) { const p = c.getPoint(i / N); for (const s of [-1, 1]) P.push(p.x + lado[0] * w / 2 * s, p.y + lado[1] * w / 2 * s, p.z + lado[2] * w / 2 * s); if (i < N) { const a = i * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g; }
  function pantalla() { const c = document.createElement('canvas'); c.width = 64; c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#e9f3ff'; x.fillRect(0, 0, 64, 128); x.fillStyle = '#2c7be5'; x.fillRect(0, 0, 64, 18); [[6, 28, 38, '#c9d6e4'], [18, 48, 40, '#9fe0b2'], [6, 68, 30, '#c9d6e4'], [14, 88, 44, '#9fe0b2']].forEach(([a, b, w, k]) => { x.fillStyle = k; x.fillRect(a, b, w, 12); }); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; }
  // En metros desde el ojo de quien conduce: delante, arriba, derecha
  const PIEZAS = {
    movil(g) { const m = new T.Group(); m.position.set(0.385, -0.225, 0.14); m.rotation.set(0.1, 0.12, 0.35); m.scale.setScalar(1.15); m.add(malla(new T.BoxGeometry(0.012, 0.165, 0.08), mat(0xf3c52b, { roughness: 0.45, emissive: 0x5a4300 }))); const tx = pantalla(), p = malla(new T.PlaneGeometry(0.072, 0.15), new T.MeshBasicMaterial({ map: tx, toneMapped: false }), [-0.0072, 0, 0], [0, -Math.PI / 2, 0]); m.add(p); const d = malla(new T.PlaneGeometry(0.05, 0.022), new T.MeshBasicMaterial({ color: 0x2b2f36 }), [0.0072, 0.055, 0.008], [0, Math.PI / 2, 0]); m.add(d); g.add(m); },
    cafe(g) { const m = new T.Group(); m.position.set(0.4, -0.235, 0.165); m.rotation.z = 0.12; m.add(malla(new T.CylinderGeometry(0.043, 0.033, 0.13, 20), mat(0xf4f1ea)), malla(new T.CylinderGeometry(0.0435, 0.038, 0.055, 20), mat(0xa8703f), [0, -0.005, 0]), malla(new T.CylinderGeometry(0.046, 0.046, 0.014, 20), mat(0x2a2320), [0, 0.07, 0])); g.add(m); },
    cinturon(g) { const c = mat(0xe2d9c3, { side: T.DoubleSide, roughness: 0.75 }); g.add(malla(cinta([[-0.24, 0.0, -0.235], [-0.12, -0.13, -0.2], [0.06, -0.24, -0.12], [0.125, -0.36, -0.03], [0.14, -0.5, 0.07], [0.06, -0.62, 0.2]], 0.055, [0.3, 0.55, 0.62]), c), malla(new T.BoxGeometry(0.03, 0.05, 0.035), mat(0xb3261e), [0.02, -0.62, 0.2])); g.userData.soloFuera = true; },
    cascos(g) { const k = mat(0xf2f2f2, { roughness: 0.35 }), n = mat(0x2a2c31); const c = [-0.095, 0.01, 0]; const arco = malla(new T.TorusGeometry(0.108, 0.011, 8, 28, Math.PI), k, c, [0, Math.PI / 2, 0]); g.add(arco); for (const s of [-1, 1]) { g.add(malla(new T.CylinderGeometry(0.045, 0.045, 0.03, 20), k, [c[0], c[1] - 0.012, s * 0.1], [Math.PI / 2, 0, 0]), malla(new T.CylinderGeometry(0.04, 0.04, 0.02, 20), n, [c[0], c[1] - 0.012, s * 0.083], [Math.PI / 2, 0, 0])); } g.userData.soloFuera = true; },
  };
  // Las cajas del techo. Sueltas: cuando el coche frena más de lo que sujeta el roce, resbalan hacia delante y caen. Se calcula una vez para toda la escena.
  function cajas(o, a, sueltas) {
    const caja3 = new T.Box3(), q = new T.Group(), alto = { qashqai: 1.6 }[a.d.modelo] || 1.46, m = [mat(0xb98a55, { roughness: 0.9 }), mat(0xa97a48, { roughness: 0.9 }), mat(0xc79a63, { roughness: 0.9 })], cel = mat(0xe8dcc0), B = [[-0.55, 0.36, 0.72, 0.5, 1.02, 0.02], [0.18, 0.28, 0.6, 0.36, 0.55, -0.26], [0.16, 0.34, 0.56, 0.42, 0.46, 0.3]]; void caja3;
    for (const z of [-0.52, 0.52]) q.add(malla(new T.BoxGeometry(1.7, 0.03, 0.03), mat(0x24262b, { metalness: 0.5 }), [-0.2, alto + 0.03, z])); for (const x of [-0.85, 0.4]) q.add(malla(new T.BoxGeometry(0.04, 0.03, 1.1), mat(0x24262b, { metalness: 0.5 }), [x, alto + 0.05, 0]));
    const L = B.map(([x, h, l, , w, z], i) => { const g = new T.Group(); g.add(malla(new T.BoxGeometry(l, h, w), m[i]), malla(new T.BoxGeometry(l + 0.004, h + 0.004, 0.06), cel)); g.userData = { x, y: alto + 0.07 + h / 2, z, h }; g.position.set(x, alto + 0.07 + h / 2, z); q.add(g); return g; });
    if (!sueltas) { const c = mat(0xf07a1c, { side: T.DoubleSide }); for (const [x, h] of [[-0.75, 0.37], [-0.35, 0.37], [0.18, 0.35]]) { const y = alto + 0.07; q.add(malla(cinta([[x, y - 0.03, -0.56], [x, y + h * 0.7, -0.55], [x, y + h + 0.015, -0.47], [x, y + h + 0.015, 0], [x, y + h + 0.015, 0.47], [x, y + h * 0.7, 0.56], [x, y - 0.03, 0.56]], 0.05, [1, 0, 0]), c)); } }
    o.v.grupo.add(q); let R = null;
    if (sueltas) { const S = E.sim, DT = 0.05, N = Math.ceil((S.dur + 4) / DT), pos = i => v.estado(S, a, Math.min(S.dur, i * DT)); R = L.map((g, j) => { let u = 0, y = g.userData.y, vu = 0, vy = 0, va = pos(0).v, cae = false; const F = [[0, y, 0]], mu = MU * (1 + 0.12 * j); let gira = 0; for (let i = 1; i < N; i++) { const e = pos(i), ac = (e.v - va) / DT; va = e.v; const suelo = g.userData.h / 2; if (!cae) { if (vu > 0.01 || -ac > mu * G) vu = Math.max(0, vu - (ac + mu * G) * DT); u += vu * DT; if (u + g.userData.x > 0.72) cae = true; } else { vu -= ac * DT; if (y > suelo + 0.001) { vy -= G * DT; y = Math.max(u + g.userData.x < 2.35 ? 1.02 + suelo : suelo, y + vy * DT); if (y <= suelo + 0.001) vy = 0; gira -= 3.1 * DT; } else { const vs = vu + e.v; vu = Math.max(0, vs - 5 * DT) - e.v; } u += vu * DT; } F.push([u, y, gira]); } return F; }); }
    q.userData.cada = () => { if (!R) return; const k = Math.max(0, Math.min(R[0].length - 1.001, E.t / 0.05)), i = Math.floor(k), f = k - i; L.forEach((g, j) => { const A = R[j][i], B2 = R[j][i + 1]; g.position.set(g.userData.x + A[0] + (B2[0] - A[0]) * f, A[1] + (B2[1] - A[1]) * f, g.userData.z); g.rotation.z = A[2] + (B2[2] - A[2]) * f; }); }; return q;
  }
  // Un faro fundido: fuera los triángulos de ese lado en las lentes encendidas y sus destellos (los de delante)
  function faro(o, lado, m) {
    const s = lado === 'izq' ? -1 : 1, des = []; o.v.grupo.traverse(x => {
      if (/^destello:(cruce|carretera|pos|nieblaDel)$/.test(x.name) && x.position.x > 0 && Math.sign(x.position.z) === s) { const c = x.layers.mask; x.layers.set(30); des.push(() => { x.layers.mask = c; }); }
      else if (x.isMesh && /^luz:(cruce|carretera|pos)/.test(x.name) && x.geometry.index) { const g0 = x.geometry, p = g0.attributes.position, ix = g0.index, L = []; for (let i = 0; i < ix.count; i += 3) { let cx = 0, cz = 0; for (let j = 0; j < 3; j++) { const k = ix.getX(i + j); cx += p.getX(k); cz += p.getZ(k); } if (!(cx > 0 && Math.sign(cz) === s)) L.push(ix.getX(i), ix.getX(i + 1), ix.getX(i + 2)); } const g = g0.clone(); g.setIndex(L); x.geometry = g; des.push(() => { x.geometry = g0; g.dispose(); }); }
      else if (x.isMesh && /^(haz|cono|velo)/.test(x.name) && x.position.z && Math.sign(x.position.z) === s) { const c = x.layers.mask; x.layers.set(30); des.push(() => { x.layers.mask = c; }); }
    }); m.quita.push(...des);
  }
  function monta(a, lista, vte) {
    const id = a.d.id, o = v.veh[id], m = { id, o, quita: [], cada: [], revision: !!(vte.revision && vte.revision[id]) }; puestos.push(m); const mio = ++n; m.n = mio;
    Promise.resolve(o.v.listo).then(() => {
      if (!puestos.includes(m) || v.veh[id] !== o) return;
      for (const k of lista) {
        if (/^cajas/.test(k)) { const q = cajas(o, a, k === 'cajasSueltas'); m.quita.push(() => o.v.grupo.remove(q)); m.cada.push(q.userData.cada); continue; } if (!PIEZAS[k]) continue;
        const g = new T.Group(); g.name = 'atrezo:' + k; g.position.copy(o.v.ojo); if (a.d.tipo === 'turismo') g.position.x -= 0.06; PIEZAS[k](g); g.traverse(x => { x.userData.actor = id; }); o.v.grupo.add(g); m.quita.push(() => { o.v.grupo.remove(g); g.traverse(x => { if (x.geometry) x.geometry.dispose(); }); }); if (g.userData.soloFuera) m.cada.push(() => { g.visible = !o.dentro; });
      }
      if (a.d.faroFundido) faro(o, a.d.faroFundido, m); v.amb.sombras(20);
      if (m.revision) import('./piezas_revision.js?v=af1db97ff3').then(q => (puestos.includes(m) ? q.montaRevision(v, o, a.d, vte.revision[id], () => puestos.includes(m)) : null)).then(R => { if (!R) return; if (!puestos.includes(m)) { R.quita(); return; } m.quita.push(() => R.quita()); m.cada.push(R.cada); v.amb.sombras(20); }).catch(e => console.warn('Revisión:', e)).then(() => { m.hecho = true; });      // «Antes de un viaje»
    }).catch(e => console.warn('Atrezo:', e));
    if (vte.sinLuzFreno && vte.sinLuzFreno[id]) { const f = o.v.ponLuces; o.v.ponLuces = q => f({ ...q, freno: false }); m.quita.push(() => { o.v.ponLuces = f; }); }
  }
  let rel = 0; const cada = () => { for (const m of puestos) for (const f of m.cada) f(); rel = puestos.length ? requestAnimationFrame(cada) : 0; };
  const quita = () => { for (const m of puestos.splice(0)) for (const f of m.quita.reverse()) f(); if (rel) cancelAnimationFrame(rel); rel = 0; };
  return { quita, get listo() { return puestos.every(m => m.hecho || !m.revision); }, pon(vte) { quita(); const z = vte.atrezo || {}; for (const a of E.sim.actores) if (v.veh[a.d.id] && (z[a.d.id] || a.d.faroFundido || (vte.revision && vte.revision[a.d.id]) || (vte.sinLuzFreno && vte.sinLuzFreno[a.d.id]))) monta(a, z[a.d.id] || [], vte); if (puestos.length) rel = requestAnimationFrame(cada); } };
}

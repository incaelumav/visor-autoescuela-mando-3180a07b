// piezas_dosruedas.js — lo que hay en el suelo y tira a quien va en dos ruedas. Lo llama piezas_temario.js con la lista «detalles» de la escena y de la versión:
//   montaDetalles(sim, lista, THREE, grupo) → { ponTiempo(t), libera() }.   Solo en carreteras y calles rectas (esc.via).
// Sitios: u a lo largo de la vía, der a la derecha del eje para quien va hacia +u.
//   gravilla  { u0, u1, der0, der1 }              piedras sueltas y polvo, más espesas en el centro de la zona
//   tapa      { u, der, r: 0.35 }                 tapa de alcantarilla de hierro
//   bache     { u, der, largo: 0.9, ancho: 0.7 }  hueco en el asfalto con el borde roto y piedra suelta dentro
// La cuenta no los mira: quién se cae y dónde lo dice la escena (saleVia y pierde). Formas y medidas, orientativas. No pone luces.
export function montaDetalles(sim, lista, THREE, grupo) {
  const g = sim.g, G = new THREE.Group(), tira = [], guarda = x => { tira.push(x); return x; }; G.name = 'detalles-dosruedas'; grupo.add(G);
  const alto = (x, y) => (g.altura ? g.altura(x, y) : 0), sitio = (u, der, z = 0) => { const p = g.xy(u, -der); return [p[0], alto(p[0], p[1]) + z, -p[1], p[2]]; };
  let s = 5; const az = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const lienzo = (w, h, f) => { if (typeof document === 'undefined') return null; const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = guarda(new THREE.CanvasTexture(c)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  const capa = n => ({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 - n, polygonOffsetUnits: -4 - n });
  // calco pegado al suelo, siguiendo la vía; uv de 0 a 1 en toda la zona
  const calco = (u0, u1, d0, d1, mat, z, orden) => {
    const nu = Math.max(1, Math.ceil((u1 - u0) / 0.8)), nd = Math.max(1, Math.ceil((d1 - d0) / 1.5)), P = [], U = [], I = [];
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nd; j++) { const q = sitio(u0 + (u1 - u0) * i / nu, d0 + (d1 - d0) * j / nd, z); P.push(q[0], q[1], q[2]); U.push(i / nu, 1 - j / nd); }
    for (let i = 0; i < nu; i++) for (let j = 0; j < nd; j++) { const a = i * (nd + 1) + j, b = a + nd + 1; I.push(a, a + 1, b, b, a + 1, b + 1); }
    const geo = guarda(new THREE.BufferGeometry()); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); geo.setIndex(I); geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, mat); m.renderOrder = orden; m.receiveShadow = true; m.raycast = () => {}; G.add(m); return m;
  };
  for (const m of lista) {
    if (m.que === 'gravilla') {
      const L = m.u1 - m.u0, W = m.der1 - m.der0, polvo = lienzo(1024, 512, (x, w, h) => {
        for (let i = 0; i < 16000; i++) { const a = az() * 2 - 1, b = az() * 2 - 1, r = Math.hypot(a, b); if (r > 1 || az() < r * r) continue; const v = 118 + az() * 90 | 0; x.fillStyle = `rgba(${v},${v - 6},${v - 20},${0.35 + az() * 0.5})`; const t = 1 + az() * 3.4; x.fillRect((a + 1) / 2 * w, (b + 1) / 2 * h, t, t); }
        x.globalCompositeOperation = 'destination-over'; const gr = x.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); gr.addColorStop(0, 'rgba(150,138,116,.55)'); gr.addColorStop(0.6, 'rgba(150,138,116,.34)'); gr.addColorStop(1, 'rgba(150,138,116,0)'); x.save(); x.scale(1, h / w); x.fillStyle = gr; x.fillRect(0, 0, w, w); x.restore(); });
      calco(m.u0, m.u1, m.der0, m.der1, guarda(new THREE.MeshStandardMaterial({ map: polvo, color: polvo ? 0xffffff : 0x968a74, roughness: 1, opacity: polvo ? 1 : 0.4, ...capa(1) })), 0.02, 2);
      const n = Math.min(2600, Math.round(L * W * 34)), geo = guarda(new THREE.IcosahedronGeometry(1, 0)), mat = guarda(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95, flatShading: true })), I = new THREE.InstancedMesh(geo, mat, n), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color();
      for (let i = 0; i < n; i++) { let a, b; do { a = az() * 2 - 1; b = az() * 2 - 1; } while (a * a + b * b > 1 || az() < (a * a + b * b) * 0.6); const r = 0.008 + az() * az() * 0.024, p = sitio(m.u0 + (a + 1) / 2 * L, m.der0 + (b + 1) / 2 * W, r * 0.5); M.compose(new THREE.Vector3(p[0], p[1], p[2]), q.setFromEuler(e.set(az() * 6, az() * 6, az() * 6)), new THREE.Vector3(r * (0.8 + az() * 0.7), r * (0.6 + az() * 0.4), r)); I.setMatrixAt(i, M); const v = 0.36 + az() * 0.4; I.setColorAt(i, c.setRGB(v, v * 0.96, v * 0.86)); }
      I.receiveShadow = true; I.castShadow = false; I.raycast = () => {}; I.frustumCulled = false; G.add(I); tira.push(I);
    } else if (m.que === 'tapa') {
      const r = m.r ?? 0.35, k = 1.18, t = lienzo(512, 512, (x, w) => {
        const c = w / 2, R = w / 2 / k; x.fillStyle = '#232426'; x.beginPath(); x.arc(c, c, w / 2 - 2, 0, 7); x.fill(); x.fillStyle = '#6d7074'; x.beginPath(); x.arc(c, c, R * 1.09, 0, 7); x.fill(); x.fillStyle = '#18191a'; x.beginPath(); x.arc(c, c, R * 1.015, 0, 7); x.fill(); x.fillStyle = '#7b7e82'; x.beginPath(); x.arc(c, c, R, 0, 7); x.fill();
        x.save(); x.beginPath(); x.arc(c, c, R * 0.9, 0, 7); x.clip(); x.strokeStyle = '#34363a'; x.lineWidth = 5; for (let i = -w; i < w * 2; i += 26) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + w, w); x.moveTo(i, 0); x.lineTo(i - w, w); x.stroke(); } x.restore();
        x.strokeStyle = '#4a4d51'; x.lineWidth = 7; x.beginPath(); x.arc(c, c, R * 0.92, 0, 7); x.stroke(); x.fillStyle = '#121314'; for (const a of [0.4, 0.4 + Math.PI]) { x.beginPath(); x.arc(c + Math.cos(a) * R * 0.7, c + Math.sin(a) * R * 0.7, 12, 0, 7); x.fill(); } });
      calco(m.u - r * k, m.u + r * k, m.der - r * k, m.der + r * k, guarda(new THREE.MeshStandardMaterial({ map: t, color: t ? 0xffffff : 0x55585c, roughness: g.mu < 0.6 ? 0.16 : 0.42, metalness: 0.7, ...capa(5) })), 0.024, 5);
    } else if (m.que === 'bache') {
      const l = (m.largo ?? 0.9) / 2, w2 = (m.ancho ?? 0.7) / 2, F = 1.35, forma = (th, sem) => 1 + 0.12 * Math.sin(2 * th + sem) + 0.1 * Math.sin(3 * th + sem * 2.3) + 0.06 * Math.sin(7 * th + sem * 4.1) + 0.035 * Math.sin(13 * th + sem);
      const t = lienzo(512, 512, (x, w) => {
        const c = w / 2, R = w / 2 / F, borde = (k, dx, dy, sem, col) => { x.fillStyle = col; x.beginPath(); for (let i = 0; i <= 120; i++) { const a = i / 120 * 2 * Math.PI, q = R * k * forma(a, sem); x.lineTo(c + dx + Math.cos(a) * q, c + dy + Math.sin(a) * q); } x.closePath(); x.fill(); };
        x.strokeStyle = 'rgba(14,14,15,.75)'; for (let i = 0; i < 9; i++) { let a = az() * 6.28, r = R * 0.9, px = c + Math.cos(a) * r, py = c + Math.sin(a) * r; x.lineWidth = 2 + az() * 2.5; x.beginPath(); x.moveTo(px, py); for (let j = 0; j < 5; j++) { a += (az() - 0.5) * 0.7; r += R * 0.09; x.lineTo(c + Math.cos(a) * Math.min(r, w / 2 - 6), c + Math.sin(a) * Math.min(r, w / 2 - 6)); } x.stroke(); }
        borde(1.03, 0, 0, 2, 'rgba(142,138,130,.95)'); borde(0.95, 0, 0, 2, '#0c0c0d'); borde(0.8, 8, 14, 2, '#2b2825'); borde(0.6, 12, 20, 2.4, '#3b3732');
        for (let i = 0; i < 1500; i++) { const a = az() * 6.28, q = Math.sqrt(az()) * R * 0.8, v = 40 + az() * 105 | 0; x.fillStyle = `rgba(${v},${v - 5},${v - 13},.85)`; x.beginPath(); x.arc(c + 8 + Math.cos(a) * q, c + 12 + Math.sin(a) * q, 1.5 + az() * 5, 0, 7); x.fill(); }
        x.strokeStyle = 'rgba(6,6,7,.9)'; x.lineWidth = 16; x.beginPath(); for (let i = 0; i <= 60; i++) { const a = Math.PI + i / 60 * Math.PI, q = R * 0.9 * forma(a, 2); x.lineTo(c + Math.cos(a) * q, c + Math.sin(a) * q); } x.stroke(); });
      calco(m.u - l * F, m.u + l * F, m.der - w2 * F, m.der + w2 * F, guarda(new THREE.MeshStandardMaterial({ map: t, color: t ? 0xffffff : 0x1c1b1a, roughness: 1, ...capa(5) })), 0.022, 5);
      const geo = guarda(new THREE.IcosahedronGeometry(1, 0)), mat = guarda(new THREE.MeshStandardMaterial({ color: 0x55524d, roughness: 1, flatShading: true })), n = 60, I = new THREE.InstancedMesh(geo, mat, n), M = new THREE.Matrix4(), q = new THREE.Quaternion();      // trozos sueltos alrededor
      for (let i = 0; i < n; i++) { const a = az() * 6.28, d = 0.75 + az() * 0.95, r = 0.006 + az() * 0.016, p = sitio(m.u + Math.cos(a) * l * d, m.der + Math.sin(a) * w2 * d, r * 0.4); M.compose(new THREE.Vector3(p[0], p[1], p[2]), q.set(az(), az(), az(), az()).normalize(), new THREE.Vector3(r, r * 0.7, r)); I.setMatrixAt(i, M); }
      I.raycast = () => {}; I.frustumCulled = false; I.castShadow = true; G.add(I); tira.push(I);
    }
  }
  return { ponTiempo() {}, libera() { for (const x of tira) x.dispose && x.dispose(); G.removeFromParent(); } };
}

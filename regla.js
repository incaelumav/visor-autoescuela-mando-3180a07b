// regla.js — la cinta métrica de la calzada: se tiende entre dos puntos, se estira de los extremos, se mueve entera, se le cambia la marca y se quita de una en una.
//   creaReglas(c) → { pon(ax, az, bx, bz, marca), quita(i) (i < 0: todas), elige(i), marca(k), mide(si), punto(p), previa(p), pinta(cuelga) }
// c: { THREE, scene, E, cam, lienzo, enSuelo(e) → [x, z] o null, altoZ(x, z), rotulo(clase, txt), coma(x, n), geoCinta, matSuelo, tapado(e) → true si delante hay un vehículo, alCambiar(), alCoger() }
// E.reglas: [{ a: [x, z], b: [x, z], m (metros), marca, g, rot }], en metros de three. E.regla: la elegida (−1, ninguna). E.midiendo: { a, b } mientras se marca una nueva.
export const MARCAS = [['cota', 'Cota'], ['flecha', 'Flechas'], ['regla', 'Con metros'], ['punto', 'Puntos']];
export function creaReglas(c) {
  const { THREE, scene, E, cam, lienzo, altoZ, coma, geoCinta, matSuelo } = c, grupo = new THREE.Group(), AMA = 0xffd21f, OSC = 0x14181c, H = 0.11; scene.add(grupo);
  let marcaHoy = 'cota', previa = null, arr = null; const rotPrevia = c.rotulo('medida regla');
  E.reglas = []; E.regla = -1; E.midiendo = null;
  const libera = g => { grupo.remove(g); g.traverse(x => { if (x.geometry) x.geometry.dispose(); if (x.material) x.material.dispose(); }); };
  const cifra = m => coma(m, m < 100 ? 2 : 1) + ' m';
  // La raya con sus marcas, pegada a la calzada (en cuesta la sigue)
  function dibuja(a, b, marca, sel) {
    const [ax, az] = a, [bx, bz] = b, L = Math.hypot(bx - ax, bz - az), h = Math.atan2(-(bz - az), bx - ax), u = [(bx - ax) / (L || 1), (bz - az) / (L || 1)], g = new THREE.Group();
    const en = (d, l) => [ax + u[0] * d + u[1] * l, az + u[1] * d - u[0] * l];      // a d metros del principio y l a su izquierda
    const mete = (geo, color, orden) => { const m = new THREE.Mesh(geo, matSuelo(color, 1, orden)); m.renderOrder = 6; m.frustumCulled = false; m.raycast = () => {}; g.add(m); };
    const raya = (d0, d1, w, color, orden) => { const n = E.sim && E.sim.g.altura ? Math.max(1, Math.ceil((d1 - d0) / 2)) : 1; mete(geoCinta(Array.from({ length: n + 1 }, (_, i) => { const p = en(d0 + (d1 - d0) * i / n, 0); return [p[0], -p[1], h]; }), w, 0, H), color, orden); };
    const caras = (l, color, orden) => { const v = []; for (const [d, w] of l) { const p = en(d, w); v.push(p[0], H + 0.01 + altoZ(...p), p[1]); } const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); mete(q, color, orden); };
    const traves = (d, w, gr, color, orden) => caras([[d - gr, -w], [d + gr, -w], [d + gr, w], [d - gr, -w], [d + gr, w], [d - gr, w]], color, orden);
    const ancha = marca === 'regla', filo = sel ? 0xffffff : OSC; raya(0, L, ancha ? 0.62 : 0.3, filo, 2); raya(0, L, ancha ? 0.5 : 0.16, AMA, 3);      // con filo oscuro (blanco en la elegida), para que se vea sobre cualquier suelo
    if (marca === 'flecha') { const f = Math.min(1.3, L / 2); caras([[0, 0], [f, 0.5], [f, -0.5], [L, 0], [L - f, -0.5], [L - f, 0.5]], AMA, 4); }
    else if (marca === 'punto') { for (const d of [0, L]) { const l = []; for (let i = 0; i < 24; i++) for (const k of [null, i, i + 1]) l.push(k == null ? [d, 0] : [d + 0.42 * Math.cos(k * Math.PI / 12), 0.42 * Math.sin(k * Math.PI / 12)]); caras(l, AMA, 4); } }
    else if (ancha) { const paso = L > 60 ? 5 : 1, l = []; for (let i = 0; i * paso <= L + 1e-6; i++) { const d = i * paso, cinco = i % 5 === 0, w = cinco ? 0.06 : 0.035, f = cinco ? 0.25 : 0; l.push([d - w, -0.25], [d + w, -0.25], [d + w, f], [d - w, -0.25], [d + w, f], [d - w, f]); } caras(l, OSC, 4); }      // una rayita cada metro (cada cinco si es muy larga) y una de lado a lado cada cinco
    else for (const d of [0, L]) traves(d, 0.6, 0.09, AMA, 4);
    return g;
  }
  // Las dos bolas de los extremos de la elegida: del mismo tamaño en pantalla, estén cerca o lejos.
  const bolas = [0, 1].map(() => { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), new THREE.MeshBasicMaterial({ color: 0xffffff, depthTest: false, transparent: true, toneMapped: false, fog: false })), n = new THREE.Mesh(m.geometry, new THREE.MeshBasicMaterial({ color: 0x1f6fe0, depthTest: false, transparent: true, toneMapped: false, fog: false })); n.scale.setScalar(0.68); m.renderOrder = 40; n.renderOrder = 41; m.add(n); m.visible = false; m.frustumCulled = n.frustumCulled = false; m.raycast = n.raycast = () => {}; scene.add(m); return m; });
  function rehaz(i) { const r = E.reglas[i]; if (!r) return; libera(r.g); r.m = Math.hypot(r.b[0] - r.a[0], r.b[1] - r.a[1]); r.g = dibuja(r.a, r.b, r.marca, i === E.regla); grupo.add(r.g); r.rot.textContent = cifra(r.m); r.rot.classList.toggle('elegida', i === E.regla); }
  function elige(i) { if (!E.reglas[i]) i = -1; const antes = E.regla; if (i === antes) return; E.regla = i; rehaz(antes); rehaz(i); if (i >= 0) marcaHoy = E.reglas[i].marca; c.alCambiar(); }
  function pon(ax, az, bx, bz, marca) {
    const m = Math.hypot(bx - ax, bz - az); if (![ax, az, bx, bz].every(isFinite) || m < 0.05 || m > 2000) return;
    if (E.reglas.length >= 8) quita(0);
    const k = MARCAS.some(q => q[0] === marca) ? marca : marcaHoy, g = new THREE.Group(); grupo.add(g);
    E.reglas.push({ a: [ax, az], b: [bx, bz], m, marca: k, g, rot: c.rotulo('medida regla', cifra(m)) }); const i = E.reglas.length - 1; elige(i); rehaz(i); c.alCambiar();
  }
  function quita(i) {
    const l = i < 0 ? E.reglas.splice(0) : E.reglas.splice(i, 1); for (const r of l) { libera(r.g); r.rot.remove(); }
    arr = null; if (i < 0 || i === E.regla) E.regla = -1; else if (i < E.regla) E.regla--; c.alCambiar();
  }
  function marca(k) { if (!MARCAS.some(q => q[0] === k)) return; marcaHoy = k; const r = E.reglas[E.regla]; if (r) { r.marca = k; rehaz(E.regla); } c.alCambiar(); }
  // Medir: el primer punto, el segundo, y entre medias se ve la cinta que va saliendo
  function verPrevia(p) {
    if (previa) { libera(previa); previa = null; } const m = E.midiendo; rotPrevia.style.display = 'none'; if (!m || !m.a || !p) return;
    previa = dibuja(m.a, p, marcaHoy, true); grupo.add(previa); m.b = p; rotPrevia.textContent = cifra(Math.hypot(p[0] - m.a[0], p[1] - m.a[1]));
  }
  function mide(si) { E.midiendo = si ? { a: null, b: null } : null; if (si) elige(-1); verPrevia(null); lienzo.style.cursor = si ? 'crosshair' : ''; c.alCambiar(); }
  function punto(p) { const m = E.midiendo; if (!m || !p) return; if (!m.a) m.a = p; else { const a = m.a; mide(false); pon(a[0], a[1], p[0], p[1]); } }

  // ---------- Cogerla con el ratón o el dedo ----------
  const v = new THREE.Vector3(), W = q => { v.set(q[0], H + altoZ(q[0], q[1]), q[1]).project(cam); return v.z > 1 ? null : [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; };
  // Qué hay bajo el puntero: { i, que: 'a' | 'b' | 'todo' }. Los extremos mandan; la raya, solo si no hay un vehículo delante. También vale su cifra.
  function bajo(e) {
    const dedo = e.pointerType === 'touch', x = e.clientX, y = e.clientY, orden = E.reglas.map((_, i) => i).sort((p, q) => (q === E.regla) - (p === E.regla)); let mejor = null, dm = dedo ? 26 : 13;
    for (const i of orden) for (const que of ['a', 'b']) { const p = W(E.reglas[i][que]); if (!p) continue; const d = Math.hypot(p[0] - x, p[1] - y); if (d < dm) { dm = d; mejor = { i, que }; } } if (mejor) return mejor;
    dm = dedo ? 18 : 8;
    for (const i of orden) { const r = E.reglas[i], n = Math.max(1, Math.min(60, Math.ceil(r.m / 3))); let q = null;
      for (let k = 0; k <= n; k++) { const p = W([r.a[0] + (r.b[0] - r.a[0]) * k / n, r.a[1] + (r.b[1] - r.a[1]) * k / n]); if (p && q) { const dx = p[0] - q[0], dy = p[1] - q[1], L = dx * dx + dy * dy, s = L ? Math.max(0, Math.min(1, ((x - q[0]) * dx + (y - q[1]) * dy) / L)) : 0, d = Math.hypot(q[0] + dx * s - x, q[1] + dy * s - y); if (d < dm) { dm = d; mejor = { i, que: 'todo' }; } } q = p; } }
    if (mejor) return c.tapado(e) ? null : mejor;
    for (const i of orden) { const d = E.reglas[i].rot; if (d.style.display === 'none') continue; const r = d.getBoundingClientRect(); if (r.width && x > r.left && x < r.right && y > r.top && y < r.bottom) return { i, que: 'todo' }; }
    return null;
  }
  addEventListener('pointerdown', e => {
    if (e.target !== lienzo || E.midiendo || !E.reglas.length || e.button || (e.pointerType !== 'mouse' && !e.isPrimary)) return;
    const q = bajo(e); if (!q) { if (E.regla >= 0) arr = { nada: true, x: e.clientX, y: e.clientY }; return; }
    e.stopImmediatePropagation(); e.preventDefault(); if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur(); c.alCoger(); elige(q.i); const r = E.reglas[q.i];
    arr = { ...q, id: e.pointerId, r, p: c.enSuelo(e), a: r.a.slice(), b: r.b.slice() }; try { lienzo.setPointerCapture(e.pointerId); } catch (x) { /* sin captura también vale */ } lienzo.style.cursor = 'grabbing';
  }, true);
  addEventListener('pointermove', e => {
    if (!arr || arr.nada) { if (e.pointerType === 'mouse' && e.target === lienzo && !E.midiendo && !e.buttons && E.reglas.length) { const q = bajo(e); lienzo.style.cursor = !q ? '' : q.que === 'todo' ? 'move' : 'grab'; } return; }
    if (e.pointerId !== arr.id) return; e.stopImmediatePropagation(); const p = c.enSuelo(e), r = arr.r, i = E.reglas.indexOf(r); if (!p || i < 0) return;
    if (arr.que === 'todo') { if (!arr.p) { arr.p = p; return; } const dx = p[0] - arr.p[0], dz = p[1] - arr.p[1]; r.a = [arr.a[0] + dx, arr.a[1] + dz]; r.b = [arr.b[0] + dx, arr.b[1] + dz]; }
    else { const o = r[arr.que === 'a' ? 'b' : 'a'], m = Math.hypot(p[0] - o[0], p[1] - o[1]); if (m < 0.1 || m > 2000) return; r[arr.que] = p; }
    rehaz(i);
  }, true);
  const suelta = e => { if (!arr) return; if (arr.nada) { if (e.type === 'pointerup' && Math.hypot(e.clientX - arr.x, e.clientY - arr.y) < 5) elige(-1); arr = null; return; } if (e.pointerId !== arr.id) return; e.stopImmediatePropagation(); arr = null; lienzo.style.cursor = ''; c.alCambiar(); };
  addEventListener('pointerup', suelta, true); addEventListener('pointercancel', suelta, true);

  function pinta(cuelga) {      // en cada fotograma: las cifras y las bolas de la elegida
    const medio = (a, b) => { const x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2; return [x, 0.4 + altoZ(x, z), z]; };
    for (const r of E.reglas) cuelga(r.rot, ...medio(r.a, r.b)); if (E.midiendo && E.midiendo.a && E.midiendo.b) cuelga(rotPrevia, ...medio(E.midiendo.a, E.midiendo.b));
    const s = E.reglas[E.regla]; bolas.forEach((m, i) => { m.visible = !!s; if (!s) return; const p = i ? s.b : s.a; m.position.set(p[0], H + 0.05 + altoZ(p[0], p[1]), p[1]); m.scale.setScalar(Math.max(0.03, cam.position.distanceTo(m.position) * Math.tan(cam.fov * Math.PI / 360) * 2 * (matchMedia('(pointer: coarse)').matches ? 11 : 7.5) / innerHeight)); });
  }
  return { pon, quita, elige, marca, mide, punto, previa: verPrevia, pinta, get marcaHoy() { return marcaHoy; } };
}

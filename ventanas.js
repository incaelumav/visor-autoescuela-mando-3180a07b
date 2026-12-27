// ventanas.js — vistas pequeñas a la vez que la principal (hasta dos): la escena desde arriba o desde dentro de un vehículo.
//   creaVentanas(c) → { abre(que, giro), deEscena(w), cierra(i), cierraTodas(), refresca(), coloca(), pinta(), hay, llena, vistas() }
// c: { THREE, renderer, scene, E, veh, VISION, actores(), nombreDe(a), planta(aspecto) → { p, q } la cámara de «Desde arriba» en este instante,
//      hueco() → [x, y, ancho] del sitio que queda encima de la barra de abajo, tactil() → true si se maneja con el dedo (la barra de la vista, más alta), pocas() → true en un teléfono o con calidad baja, alCambiar() }
// giro: grados que lleva girada la cabeza quien mira (positivo, a la izquierda). deEscena({ de, giro }): la vista que pide una escena (campo «ventana»): se abre sola al entrar y se cierra al salir.
// Cada vista se pinta en una imagen aparte, como los retrovisores, y se coloca en su sitio con setViewport y setScissor. Se turnan: no se repintan
// las dos en el mismo fotograma, y con «pocas» solo hay una y va más despacio. Sin ninguna abierta, pinta() vuelve en el acto.
export function creaVentanas(c) {
  const { THREE, renderer, scene, E, veh, VISION } = c, V = [], P = 1.6;      // P: ancho entre alto
  const cam = new THREE.PerspectiveCamera(50, P, 0.3, 3000), plana = new THREE.OrthographicCamera(-0.5, 0.5, 0.5, -0.5, -1, 1), hoja = new THREE.Scene();
  const cuadro = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ depthTest: false })); hoja.add(cuadro);
  let n = 0;
  const tope = () => (c.pocas() ? 1 : 2);
  function opciones(v) {
    const s = v.sel; s.textContent = ''; s.add(new Option('Desde arriba', 'planta'));
    for (const a of c.actores()) s.add(new Option('Desde dentro: ' + c.nombreDe(a), a.d.id));
    if (![...s.options].some(o => o.value === v.que)) v.que = 'planta';      // en esta escena no está ese vehículo
    s.value = v.que; v.toca = true;
  }
  function abre(que = 'planta', giro = 0) {
    if (V.length >= tope()) return false;
    const el = document.createElement('div'), sel = document.createElement('select'), x = document.createElement('button'), rt = new THREE.WebGLRenderTarget(640, 400, { samples: 4, type: THREE.HalfFloatType });
    el.className = 'ventana'; sel.title = 'Qué enseña esta vista'; x.textContent = '×'; x.title = 'Cerrar esta vista'; el.append(sel, x); document.body.append(el);
    const v = { el, sel, rt, que, giro, toca: true, caja: null }; V.push(v); opciones(v);
    sel.onchange = () => { v.que = sel.value; v.giro = 0; v.sola = false; v.toca = true; sel.blur(); }; x.onclick = () => cierra(V.indexOf(v));
    coloca(); if (c.alCambiar) c.alCambiar(); return true;
  }
  function cierra(i) { const [v] = V.splice(i, 1); if (!v) return; v.el.remove(); v.rt.dispose(); coloca(); if (c.alCambiar) c.alCambiar(); }
  function deEscena(w) { for (let i = V.length - 1; i >= 0; i--) if (V[i].sola) cierra(i); if (w && abre(w.de, w.giro)) V[V.length - 1].sola = true; }
  function coloca() {
    if (!V.length) return; const [x0, y1, W] = c.hueco(), an = Math.round(Math.max(150, Math.min(400, (W - 10) / V.length, innerWidth * 0.3))), al = Math.round(an / P);
    V.forEach((v, i) => { const B = c.tactil && c.tactil() ? 42 : 30, x = Math.round(x0 + i * (an + 10)), y = Math.round(y1 - al - B - 10); v.caja = [x, y + B, an, al]; Object.assign(v.el.style, { left: x + 'px', top: y + 'px', width: an + 'px', height: al + B + 'px' }); });
  }
  function apunta(v) {
    cam.up.set(0, 1, 0);
    if (v.que === 'planta') { const k = c.planta(P); cam.fov = 50; cam.near = 1; cam.up.set(0, 0, -1); cam.position.set(...k.p); cam.lookAt(...k.q); cam.updateProjectionMatrix(); return null; }
    const a = c.actores().find(q => q.d.id === v.que), o = a && veh[v.que]; if (!o) return null;
    const q = VISION[a.d.tipo], p = o.v.ojo ? o.v.ojo.clone() : new THREE.Vector3(q.ojo[0], q.alto, -q.ojo[1]), m = o.v.grupo, g = v.giro * Math.PI / 180; if (o.cab) { p.x += o.cab[0]; p.z -= o.cab[1]; }
    m.updateMatrixWorld(); cam.fov = 60; cam.near = 0.06; cam.position.copy(m.localToWorld(p.clone())); cam.lookAt(m.localToWorld(p.add(new THREE.Vector3(10 * Math.cos(g), -0.7, -10 * Math.sin(g))))); cam.updateProjectionMatrix();
    return o;
  }
  function pinta() {
    if (!V.length) return;
    n++; if (V.length > tope()) cierra(V.length - 1);
    if (n % 15 === 0) coloca();
    const cada = c.pocas() ? 5 : E.play ? 2 : 6;      // cada cuántos fotogramas se repinta cada vista
    for (let i = 0; i < V.length; i++) {
      const v = V[i]; if (!v.toca && (n + i) % cada) continue; v.toca = false;
      const o = apunta(v), ya = o && o.dentro; if (o && o.v.ponInterior && !ya) o.v.ponInterior(true); if (o && c.cuadro) c.cuadro(o, true);
      renderer.setRenderTarget(v.rt); renderer.clear(); renderer.render(scene, cam); renderer.setRenderTarget(null);
      if (o && o.v.ponInterior && !ya) o.v.ponInterior(false); if (o && c.cuadro) c.cuadro(o, false);
    }
    renderer.setScissorTest(true);
    for (const v of V) {
      const [x, y, w, h] = v.caja, b = innerHeight - y - h; renderer.setViewport(x, b, w, h); renderer.setScissor(x, b, w, h);
      if (cuadro.material.map !== v.rt.texture) { const nuevo = !cuadro.material.map; cuadro.material.map = v.rt.texture; if (nuevo) cuadro.material.needsUpdate = true; }
      renderer.clearDepth(); renderer.render(hoja, plana);
    }
    renderer.setScissorTest(false); renderer.setViewport(0, 0, innerWidth, innerHeight);
  }
  return { abre, deEscena, cierra, cierraTodas() { while (V.length) cierra(0); }, refresca() { V.forEach(opciones); }, coloca, pinta, get hay() { return V.length; }, get llena() { return V.length >= tope(); }, vistas: () => V.map(v => v.que) };
}

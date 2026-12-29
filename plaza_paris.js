// plaza_paris.js — la caja «Plaza París»: Foto real, Detalle 3D, LiDAR, fotos de calle, paseo a pie y tus fotos 360. Lo carga app.js solo en las escenas de ese sitio.
//   creaParis({ v, scene, cam, ctl, renderer, lienzo, E, THREE, amb, alto, vuela, suelta }) → { pon(si), paso(dt), camara(dt), libera(), … }
//   pon(true) al entrar en una escena de la plaza y pon(false) al salir (suelta texturas y mallas). camara(dt): true si la cámara la lleva esta caja (a pie, foto o 360).
// Coordenadas de la plaza: metros desde su centro, x al este e y al norte. En la escena, x − 64.7 e y + 16.7 (el origen es el cruce de Saladar).
// Datos en paris/: fachadas y fotos de calle de KartaView (CC BY-SA 4.0), ortofoto y nube LiDAR del PNOA (CC BY 4.0, scne.es). Nada de Google: solo enlaces a su visor.
import { PALMERAS, COPAS, APARCADOS } from './plaza_paris_datos.js?v=878f00c0b1';
const BASE = new URL('./paris/', import.meta.url).href, OX = -64.7, OY = 16.7, RAD = Math.PI / 180, lim = (x, a, b) => Math.min(b, Math.max(a, x)), suave = (a, b, x) => { x = lim((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const CSS = `
#pp { position: absolute; left: 10px; top: 64px; z-index: 6; width: 236px; padding: 7px 9px; font-size: 13px; display: flex; flex-direction: column; gap: 6px; max-height: calc(100% - 210px); overflow: auto; }
#pp[hidden], #ppPie[hidden], #ppFoto[hidden], #ppAnda[hidden], #pp [hidden], body.libre #pp, body.libre #ppPie, body.proy #pp, body.vis #pp, body.promoCine #pp { display: none !important; }
#pp .cab { display: flex; align-items: center; gap: 6px; } #pp .cab b { flex: 1; } #pp button, #ppPie button { min-height: 32px; } #pp .dos { display: flex; gap: 5px; } #pp .dos button { flex: 1; }
#pp button.on, #ppPie button.on { background: rgba(79,156,255,.3); border-color: #4f9cff; } #pp .nota { color: var(--suave); font-size: 11.5px; line-height: 1.35; } #pp .nota a, #ppPie a { color: #8fc0ff; } #pp .mal { color: #ffb38a; }
#pp .minis { display: grid; grid-template-columns: 1fr 1fr; gap: 5px; max-height: 250px; overflow: auto; } #pp .minis button { padding: 0; overflow: hidden; line-height: 0; position: relative; } #pp .minis img { width: 100%; aspect-ratio: 16/10; object-fit: cover; }
#pp .minis span { position: absolute; left: 0; right: 0; bottom: 0; background: rgba(0,0,0,.6); font-size: 11px; line-height: 1.5; padding: 0 4px; } #pp label { display: flex; align-items: center; gap: 6px; } #pp label input { flex: 1; min-width: 0; } #pp .fila3 { display: flex; gap: 5px; } #pp .fila3 > * { flex: 1; min-width: 0; }
#ppFoto { position: absolute; z-index: 3; pointer-events: none; transform-origin: 50% 50%; max-width: none; }
#ppPie { position: absolute; left: 10px; right: 10px; width: fit-content; margin: 0 auto; bottom: 14px; z-index: 7; padding: 8px 11px; display: flex; flex-wrap: wrap; justify-content: center; align-items: center; gap: 8px; font-size: 13px; max-width: calc(100% - 20px); } #ppPie input[type=range] { width: 170px; } #ppPie small { color: var(--suave); flex-basis: 100%; text-align: center; }
#ppAnda { position: absolute; right: 14px; bottom: 120px; z-index: 7; display: grid; grid-template-columns: repeat(3, 54px); gap: 6px; touch-action: none; } #ppAnda button { height: 54px; font-size: 20px; background: rgba(18,22,30,.7); user-select: none; -webkit-user-select: none; } #ppAnda button.on { background: rgba(79,156,255,.5); }
body.ppSolo #abajo, body.ppSolo #panel, body.ppSolo #mira, body.ppSolo .ventana, body.ppSolo #pp { display: none !important; }
@media (max-width: 900px) { #pp { top: 96px; width: 200px; } #ppPie { bottom: 10px; } }
@media (max-height: 500px) { #pp { top: 58px; max-height: calc(100% - 70px); } #ppAnda { bottom: 74px; } }`;
const dentroDe = (P, x, y) => { let d = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > y) !== (P[j][1] > y) && x < (P[j][0] - P[i][0]) * (y - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) d = !d; return d; };

export function creaParis({ v, scene, cam, ctl, renderer, lienzo, E, THREE, amb, alto, vuela, suelta, ponModo }) {
  const el = (t, p = {}, ...h) => { const e = document.createElement(t); for (const k in p) if (k in e) e[k] = p[k]; else e.setAttribute(k, p[k]); e.append(...h.filter(q => q != null)); return e; }, bt = (t, f, title = '') => el('button', { type: 'button', textContent: t, title, onclick: f });
  document.head.append(el('style', { textContent: CSS }));
  let dentro = false, ciudad = null, D = null, est = null, G = null, texs = [], foto = { si: false, k: 0, lista: null, lisas: false }, detalle = true, nube = null, lidar = false, modo = null, guardada = null, plegada = innerWidth < 700;
  const pie = { x: 0, y: 0, z: 1.65, an: 0, inc: 0, fov: 62, tx: 0, ty: 0 }, tec = {}, mide = { cambios: 0, ms: 0 };

  // ---------- la caja ----------
  const nota = el('div', { className: 'nota', role: 'status' }), dice = (t, mal) => { nota.textContent = t || ''; nota.classList.toggle('mal', !!mal); };
  const bN = bt('Render 3D', () => ponFoto(false), 'La plaza tal como la dibuja el programa'), bF = bt('Foto real', () => ponFoto(true), 'Pone encima las fotos de verdad: cinco fachadas, el parque, las aceras y los tejados. La cámara no se mueve'), bD = bt('Detalle 3D', () => ponDetalle(!detalle), 'Mobiliario, juegos y detalles modelados de la plaza'), bL = bt('LiDAR', () => ponLidar(!lidar), 'La nube de puntos del vuelo láser del PNOA: alturas reales de casas y árboles');
  const bC = bt('Fotos de calle', () => abre('calle'), 'Colócate donde se hizo cada foto y compárala con el 3D'), bP = bt('Pasear a pie', () => pasea()), b3 = bt('Mis 360', () => abre('mias'), 'Pon tus propias fotos 360 en su sitio de la plaza'), bV = bt('Ver la plaza', () => planea(), 'Vuela hasta ver la plaza entera');
  const dCalle = el('div', { className: 'minis', hidden: true }), dMias = el('div', { hidden: true }), bPl = bt('▾', () => { plegada = !plegada; pinta(); }, 'Plegar o abrir');
  const cuerpo = el('div', { style: 'display:contents' }, el('div', { className: 'dos' }, bN, bF), el('div', { className: 'dos' }, bD, bL), el('div', { className: 'dos' }, bV, bP), el('div', { className: 'dos' }, bC, b3), dCalle, dMias), caja = el('div', { id: 'pp', className: 'caja', hidden: true }, el('div', { className: 'cab' }, el('b', { textContent: 'Plaza París' }), bPl), cuerpo, nota);
  const img = el('img', { id: 'ppFoto', hidden: true, alt: 'Fotografía de la calle' }), barra = el('div', { id: 'ppPie', className: 'caja', hidden: true }), anda = el('div', { id: 'ppAnda', hidden: true });
  document.body.append(img, caja, barra, anda);
  for (const [t, k] of [['↶', 'gi'], ['▲', 'ad'], ['↷', 'gd'], ['◀', 'iz'], ['▼', 'at'], ['▶', 'de']]) { const b = bt(t, null, { gi: 'Girar a la izquierda', ad: 'Adelante', gd: 'Girar a la derecha', iz: 'A la izquierda', at: 'Atrás', de: 'A la derecha' }[k]), fin = () => { tec[k] = 0; b.classList.remove('on'); }; b.addEventListener('pointerdown', e => { e.preventDefault(); tec[k] = 1; b.classList.add('on'); try { b.setPointerCapture(e.pointerId); } catch (x) { /* sin captura */ } }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(n, fin); b.addEventListener('contextmenu', e => e.preventDefault()); anda.append(b); }
  function pinta() { caja.hidden = !dentro; cuerpo.style.display = plegada ? 'none' : 'contents'; nota.style.display = plegada && !nota.classList.contains('mal') ? 'none' : ''; bPl.textContent = plegada ? '▸' : '▾'; bN.classList.toggle('on', !foto.si); bF.classList.toggle('on', foto.si); bD.classList.toggle('on', detalle); bL.classList.toggle('on', lidar); bC.classList.toggle('on', !dCalle.hidden); b3.classList.toggle('on', !dMias.hidden); }
  function abre(q) { const d = q === 'calle' ? dCalle : dMias, o = q === 'calle' ? dMias : dCalle; o.hidden = true; d.hidden = !d.hidden; if (!d.hidden) (q === 'calle' ? pintaCalle : pintaMias)(); pinta(); }

  // ---------- datos y piezas ----------
  const datos = () => D ||= fetch(BASE + 'fotos.json').then(r => { if (!r.ok) throw Error('fotos'); return r.json(); }).catch(e => { D = null; throw e; });
  const carga = n => new THREE.TextureLoader().loadAsync(BASE + n + '.webp').then(t => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); texs.push(t); renderer.initTexture(t); return t; });
  const busca = () => { let g = null; scene.traverse(o => { if (o.userData.fachadas) g = o; }); return g; };
  const casaEn = (x, y) => (ciudad.userData.fachadas.tapa.find(t => t.jardin && dentroDe(t.jardin.pts, x, y)) || {});
  // Las aceras y el parque de la ciudad, en una sola malla con la ortofoto. La calzada se queda modelada: la foto aérea lleva coches pintados encima.
  function sueloFoto() {
    const P = [], U = [], a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), R = 96; ciudad.parent.updateMatrixWorld(true);
    ciudad.parent.traverse(o => {
      if (!o.isMesh || o.isInstancedMesh || o.isBatchedMesh || !o.visible || /edificios|contacto|jardin|detalle|planta-/.test(o.name) || (o.parent && /detalle|matas|arboles|aparcados/.test(o.parent.name))) return;
      const p = o.geometry.attributes.position, ix = o.geometry.index, n = ix ? ix.count : p.count, V = (q, i) => q.fromBufferAttribute(p, ix ? ix.getX(i) : i).applyMatrix4(o.matrixWorld);
      for (let i = 0; i < n; i += 3) { V(a, i); V(b, i + 1); V(c, i + 2); if (Math.min(a.y, b.y, c.y) < 0.1 || Math.max(a.y, b.y, c.y) > 0.32 || Math.max(a.y, b.y, c.y) - Math.min(a.y, b.y, c.y) > 0.02) continue; const l = [a, b, c].map(q => [q.x - OX, -q.z - OY]); if (l.every(q => Math.abs(q[0]) > R || Math.abs(q[1]) > R)) continue;
        const gira = (b.x - a.x) * (c.z - a.z) - (b.z - a.z) * (c.x - a.x) > 0, o3 = gira ? [a, c, b] : [a, b, c]; for (const q of o3) { P.push(q.x, q.y + 0.004, q.z); U.push((q.x - OX + 100) / 200, (-q.z - OY + 100) / 200); } }
    });
    return [P, U];
  }
  function mascara() {      // copas, palmeras y coches de la ortofoto: ahí se queda el suelo modelado
    const c = document.createElement('canvas'), n = 1024, k = n / 200; c.width = c.height = n; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, n, n); x.filter = 'blur(3px)'; x.fillStyle = '#000'; const X = q => (q + 100) * k, Y = q => (100 - q) * k;
    for (const [a, b, r] of COPAS) { x.beginPath(); x.arc(X(a), Y(b), r * 1.12 * k, 0, 7); x.fill(); } for (const [a, b] of PALMERAS) { x.beginPath(); x.arc(X(a), Y(b), 3.1 * k, 0, 7); x.fill(); }
    x.filter = 'none'; const g = x.createRadialGradient(n / 2, n / 2, n * 0.38, n / 2, n / 2, n * 0.49); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, '#000'); x.fillStyle = g; x.fillRect(0, 0, n, n); const t = new THREE.CanvasTexture(c); texs.push(t); return t;
  }
  function malla(P, U, m) { const g = new THREE.BufferGeometry(), n = new Float32Array(P.length); for (let i = 1; i < n.length; i += 3) n[i] = 1; g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); const o = new THREE.Mesh(g, m); o.raycast = () => {}; o.receiveShadow = true; o.renderOrder = 2; return o; }
  async function monta() {
    const d = await datos(), [aer, ...cs] = await Promise.all([carga('aerea'), ...d.caras.map(c => carga(c.n))]); if (!dentro) return false;
    ciudad = busca(); if (!ciudad) throw Error('ciudad'); quitaMalla(); G = new THREE.Group(); G.name = 'plaza-foto'; const L = [];
    d.caras.forEach((c, i) => { const m = new THREE.MeshBasicMaterial({ map: cs[i], transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }), l = Math.hypot(c.b[0] - c.a[0], c.b[1] - c.a[1]), t = [(c.b[0] - c.a[0]) / l, (c.b[1] - c.a[1]) / l], s = 0.3, V = (p, z) => [p[0] + OX + t[1] * s, z, -(p[1] + OY - t[0] * s)], a0 = V(c.a, c.z0), b0 = V(c.b, c.z0), b1 = V(c.b, c.z1), a1 = V(c.a, c.z1);
      const o = malla([...a0, ...b0, ...b1, ...a0, ...b1, ...a1], [0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1], m); o.receiveShadow = false; o.userData.casa = casaEn((c.a[0] + c.b[0]) / 2 + OX - t[1], (c.a[1] + c.b[1]) / 2 + OY + t[0]); L.push({ m, luz: 1 }); G.add(o); });
    const mk = mascara(), mS = new THREE.MeshStandardMaterial({ map: aer, alphaMap: mk, transparent: true, opacity: 0, depthWrite: false, roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
    mS.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'diffuseColor.a *= mix( 0.3, 1.0, smoothstep( 7.0, 26.0, length( vViewPosition ) ) );\n#include <opaque_fragment>'); };      // a los pies manda la textura modelada: la aérea tiene 10 cm por punto
    const [P, U] = sueloFoto(); G.add(malla(P, U, mS)); L.push({ m: mS, luz: 0 });
    const mT = new THREE.MeshStandardMaterial({ map: aer, transparent: true, opacity: 0, depthWrite: false, roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }); L.push({ m: mT, luz: 0 });
    for (const t of ciudad.userData.fachadas.tapa) { const e = t.jardin; if (!e || !e.real) continue; const q = e.pts.map(p => [p[0] - OX, p[1] - OY]); if (q.some(p => Math.hypot(...p) > 97)) continue; const y = 0.15 + 3.9 + 3 * (e.plantas - 1) + 0.05 + 0.02, P2 = [], U2 = []; for (const f of THREE.ShapeUtils.triangulateShape(q.map(p => new THREE.Vector2(...p)), [])) { const g = f.map(i => q[i]), hor = (g[1][0] - g[0][0]) * (g[2][1] - g[0][1]) - (g[1][1] - g[0][1]) * (g[2][0] - g[0][0]) < 0; for (const p of hor ? [g[0], g[2], g[1]] : g) { P2.push(p[0] + OX, y, -(p[1] + OY)); U2.push((p[0] + 100) / 200, (p[1] + 100) / 200); } } const o = malla(P2, U2, mT); o.userData.casa = t; G.add(o); }
    foto.lista = L; scene.add(G); return true;
  }
  function quitaMalla() { if (G) { G.removeFromParent(); G.traverse(o => { if (o.geometry) o.geometry.dispose(); }); G = null; } if (foto.lista) for (const q of foto.lista) q.m.dispose(); foto.lista = null; if (ciudad && foto.lisas) { ciudad.userData.fachadas.lisas(false); amb.sombras(10); } foto.lisas = false; }
  function quitaFotos() { quitaMalla(); for (const t of texs) t.dispose(); texs = []; foto.k = 0; }
  // Cambia solo el aspecto. Ni la cámara, ni el coche elegido, ni el instante de la escena, ni por dónde se puede pasar.
  async function ponFoto(si) {
    if (!dentro || si === foto.si) return; const t0 = performance.now(); foto.si = si; pinta(); if (!si) { dice(''); return; }
    try { if (!G) { dice('Cargando las fotos…'); if (!await monta()) return; } mide.cambios++; mide.ms = performance.now() - t0; if (foto.si) dice('Fotos: Grab y colaboradores de KartaView (17/01/2022), CC BY-SA 4.0 · Ortofoto: PNOA, CC BY 4.0, scne.es. Sin foto: calzada, bajos y el resto de fachadas.'); }
    catch (e) { console.warn('Plaza París:', e); quitaFotos(); foto.si = false; pinta(); dice('No se han podido cargar las fotos. Sigues viendo la plaza en 3D.', true); }
  }
  function ponDetalle(si) { detalle = si; pinta(); aplicaDetalle(); amb.sombras(10); }
  function aplicaDetalle() { const g = busca(); if (g) g.traverse(o => { if (/^(detalle|cosas-paris|ciudad-mobiliario)$/.test(o.name)) o.visible = detalle; }); }
  async function ponLidar(si) {
    lidar = si; pinta(); if (!si) { if (nube) nube.visible = false; dice(''); return; }
    try {
      if (!nube) { const r = await fetch(BASE + 'nube.bin'); if (!r.ok) throw Error('nube'); const a = new Int16Array(await r.arrayBuffer()); if (!dentro) return; const n = a.length / 4, P = new Float32Array(n * 3), C = new Float32Array(n * 3), c = new THREE.Color();
        for (let i = 0; i < n; i++) { const z = a[i * 4 + 2] / 100, k = a[i * 4 + 3]; P.set([a[i * 4] / 100 + OX, Math.max(0.03, z) + 0.08, -(a[i * 4 + 1] / 100 + OY)], i * 3); if (k === 6) c.setHSL(0.09 - Math.min(z, 26) / 26 * 0.09, 0.9, 0.56); else if (k >= 3 && k <= 5) c.setHSL(0.33, 0.7, 0.3 + Math.min(z, 16) / 16 * 0.3); else c.setHSL(0.58, 0.55, k === 2 ? 0.55 : 0.72); C.set([c.r, c.g, c.b], i * 3); }
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); nube = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.5, vertexColors: true, toneMapped: false })); nube.material.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <logdepthbuf_vertex>', 'gl_PointSize = clamp( gl_PointSize, 3.6, 11.0 );\n#include <logdepthbuf_vertex>'); }; nube.name = 'plaza-lidar'; nube.raycast = () => {}; nube.frustumCulled = false; scene.add(nube); }
      nube.visible = lidar; if (lidar) dice('LiDAR: PNOA, vuelo de 2016, CC BY 4.0, scne.es. Naranja: casas; verde: árboles; azul: suelo. Los árboles de hoy pueden ser más altos.');
    } catch (e) { lidar = false; pinta(); dice('No se ha podido cargar la nube LiDAR.', true); }
  }

  // ---------- la cámara: plaza entera, a pie, foto de calle ----------
  const guarda = () => { if (!guardada) guardada = { p: cam.position.clone(), q: ctl.target.clone(), fov: cam.fov, near: cam.near, modo: E.modo, sel: E.sel, lado: E.lado, on: ctl.enabled, play: E.play }; };
  const toma = m => { guarda(); if (!modo) suelta(); modo = m; ctl.enabled = false; document.body.classList.add('ppSolo'); };
  function deja() {      // vuelve a la vista de antes, exacta
    if (!modo) return; const g = guardada; modo = null; guardada = null; for (const k in tec) tec[k] = 0; img.hidden = barra.hidden = anda.hidden = true; document.body.classList.remove('ppSolo'); quitaEsfera();
    cam.up.set(0, 1, 0); cam.fov = g.fov; cam.near = g.near; cam.updateProjectionMatrix(); ctl.enabled = g.on; if (g.modo !== 'libre') { E.sel = g.sel; if (g.lado) E.lado = g.lado; ponModo(g.modo, true, true); } cam.position.copy(g.p); ctl.target.copy(g.q); E.play = g.play; pinta();
  }
  function planea(x = 0, y = 0) { if (modo) deja(); suelta(); vuela(new THREE.Vector3(x + OX + 14, 78, -(y + OY - 98)), new THREE.Vector3(x + OX, 0, -(y + OY)), false, 2.4); }
  const estaciones = () => est ||= fetch(BASE + 'estaciones.json').then(r => r.json()).catch(e => { est = null; throw e; });
  const GRUPOS = [['R', 'Anillo'], ['P', 'Paseo del borde'], ['IJKL', 'Senderos'], ['A', 'Entradas']]; let iG = 0, iE = 0;
  async function pasea(x, y, an) {
    const a = modo === 'pie'; toma('pie'); if (x == null && !a) { const c = guardada.q, d = [c.x - OX, -c.z - OY]; [x, y] = Math.hypot(...d) < 85 && libre(...d) ? d : [-6, 33]; cam.getWorldDirection(V1); an = Math.atan2(V1.x, -V1.z) / RAD; }
    if (x != null) { pie.x = x; pie.y = y; pie.an = an; pie.inc = 0; pie.vx = pie.vy = 0; pie.piso = suelo(x, y); } cam.fov = pie.fov; cam.near = 0.12; cam.updateProjectionMatrix(); img.hidden = true; anda.hidden = false;
    const L = await estaciones().catch(() => []); if (modo !== 'pie') return; const lista = L.filter(e => GRUPOS[iG][0].includes(e[0][0])), va = d => { iE = (iE + d + lista.length) % lista.length; const e = lista[iE]; pasea(e[1], e[2], e[3]); }, e = lista[Math.min(iE, lista.length - 1)];
    const sG = el('select', { title: 'Puntos ya medidos de la plaza', onchange: ev => { iG = +ev.target.value; iE = -1; pasea().then(() => {}); } }); GRUPOS.forEach((g, i) => sG.append(el('option', { value: i, textContent: g[1], selected: i === iG })));
    barra.replaceChildren(el('b', { textContent: 'A pie' }), sG, bt('‹', () => va(-1), 'Punto anterior'), el('span', { textContent: iE < 0 || !e ? '–' : (iE + 1) + '/' + lista.length }), bt('›', () => va(1), 'Punto siguiente'), Object.assign(bt(foto.si ? 'Foto real' : 'Render 3D', () => { ponFoto(!foto.si); pasea(); }, 'Cambia de aspecto sin moverte'), { className: foto.si ? 'on' : '' }),
      e && iE >= 0 ? el('a', { href: `https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${e[4]},${e[5]}&heading=${e[3]}&pitch=0&fov=85`, target: '_blank', rel: 'noopener', textContent: 'Ver en Google ↗', title: 'Abre el visor oficial de Google en este punto, en otra pestaña' }) : null, bt('Salir', deja, 'Vuelve a la vista de antes (Esc)'), el('small', { textContent: 'Flechas o W A S D para andar (Mayús, más deprisa). Arrastra para mirar.' })); barra.hidden = false;
  }
  const V1 = new THREE.Vector3(), suelo = (x, y) => alto(x + OX, y + OY), casasP = () => (busca()?.userData.fachadas.tapa || []).filter(t => t.jardin).map(t => t.jardin.pts); let cP = null;
  function libre(x, y) {      // ¿cabe aquí alguien de pie? Ni dentro de una casa, ni en un tronco, ni en un coche aparcado
    cP ||= casasP(); for (const [a, b] of [[0.35, 0], [-0.35, 0], [0, 0.35], [0, -0.35]]) for (const P of cP) if (dentroDe(P, x + a + OX, y + b + OY)) return false;
    for (const p of PALMERAS) if (Math.hypot(p[0] - x, p[1] - y) < 0.55) return false; for (const p of COPAS) if (Math.hypot(p[0] - x, p[1] - y) < 0.5) return false;
    for (const [a, b, h] of APARCADOS) { const dx = x - a, dy = y - b, c = Math.cos(h), s = Math.sin(h); if (Math.abs(dx * c + dy * s) < 2.4 && Math.abs(dy * c - dx * s) < 1.1) return false; } return Math.hypot(x, y) < 170;
  }
  function camara(dt) {
    if (!modo) return false;
    if (modo === 'pie' || modo === 'mia') {
      pie.an += ((tec.gd || 0) - (tec.gi || 0)) * 75 * dt; const c = Math.cos(pie.an * RAD), s = Math.sin(pie.an * RAD), ad = (tec.ad || 0) - (tec.at || 0), de = (tec.de || 0) - (tec.iz || 0), n = Math.hypot(ad, de) || 1, ve = (tec.corre ? 4.2 : 1.7) / n, k = 1 - Math.exp(-dt * 8);
      pie.vx = (pie.vx || 0) + ((s * ad + c * de) * ve - (pie.vx || 0)) * k; pie.vy = (pie.vy || 0) + ((c * ad - s * de) * ve - (pie.vy || 0)) * k; const nx = pie.x + pie.vx * dt, ny = pie.y + pie.vy * dt, preso = !libre(pie.x, pie.y); if (preso || libre(nx, ny)) { pie.x = nx; pie.y = ny; } else if (libre(nx, pie.y)) pie.x = nx; else if (libre(pie.x, ny)) pie.y = ny;
      const z = suelo(pie.x, pie.y); pie.piso = (pie.piso ?? z) + (z - (pie.piso ?? z)) * k; cam.position.set(pie.x + OX, pie.piso + (modo === 'mia' ? esfera.d.altura : pie.z), -(pie.y + OY));
    }
    const a = pie.an * RAD, i = pie.inc * RAD; cam.up.set(0, 1, 0); cam.lookAt(cam.position.x + Math.sin(a) * Math.cos(i), cam.position.y + Math.sin(i), cam.position.z - Math.cos(a) * Math.cos(i)); ctl.target.copy(cam.position).add(cam.getWorldDirection(V1).multiplyScalar(6));
    if (modo === 'mia' && esfera) { const d = Math.hypot(pie.x - esfera.d.x, pie.y - esfera.d.y); esfera.m.opacity += ((1 - suave(0.4, 2.2, d)) - esfera.m.opacity) * (1 - Math.exp(-dt * 6)); esfera.o.visible = esfera.m.opacity > 0.01; }
    if (modo === 'calle') encajaFoto(); return true;
  }
  // foto de calle: la cámara va al punto, el rumbo y la abertura de la foto; la foto queda encima, fija, y con la barra se funde con el 3D
  let fC = null, iF = 0; const ancho = () => { const r = innerWidth / innerHeight; return Math.max(1, fC.asp / r); };
  function encajaFoto() { const k = ancho(), h = innerHeight / k, w = h * fC.asp, vi = cam.view && cam.view.enabled ? cam.view : { offsetX: 0, offsetY: 0 }, s = `left:${innerWidth / 2 - vi.offsetX - w / 2}px;top:${innerHeight / 2 - vi.offsetY - h / 2}px;width:${w}px;height:${h}px;transform:rotate(${fC.rol}deg);opacity:${fC.op}`; if (img.dataset.s !== s) { img.dataset.s = s; img.style.cssText = s; } const f = 2 * Math.atan(k / (2 * fC.f * fC.asp)) / RAD; if (Math.abs(cam.fov - f) > 0.01) { cam.fov = f; cam.updateProjectionMatrix(); } }
  async function verFoto(i) {
    const L = (await datos()).fotos, f = L[(i + L.length) % L.length]; iF = i = L.indexOf(f); toma('calle'); anda.hidden = true; fC = { ...f, op: fC ? fC.op : 1 }; img.src = BASE + f.id + '.webp'; img.hidden = false; pie.x = f.x; pie.y = f.y; pie.an = f.rumbo; pie.inc = f.sube; cam.near = 0.12; cam.updateProjectionMatrix(); cam.position.set(f.x + OX, suelo(f.x, f.y) + f.z, -(f.y + OY));
    img.onerror = () => { img.hidden = true; dice('No se ha podido cargar esa foto. Sigues viendo el 3D.', true); };
    const r = el('input', { type: 'range', min: 0, max: 100, value: fC.op * 100, title: 'De la foto al 3D', oninput: e => { fC.op = e.target.value / 100; } });
    barra.replaceChildren(bt('‹', () => verFoto(i - 1), 'Foto anterior'), el('span', { textContent: '3D' }), r, el('span', { textContent: 'Foto' }), bt('›', () => verFoto(i + 1), 'Foto siguiente'), bt('Andar desde aquí', () => { const q = fC; pasea(q.x, q.y, q.rumbo); }), bt('Salir', deja, 'Vuelve a la vista de antes (Esc)'),
      el('small', {}, `${i + 1} de ${L.length} · ${f.dia.split('-').reverse().join('/')} · ${f.autor} · `, el('a', { href: 'https://creativecommons.org/licenses/by-sa/4.0/deed.es', target: '_blank', rel: 'noopener', textContent: f.lic }), f.ajustada ? ' · encajada con las esquinas del Catastro' : ' · colocada con el GPS: puede ir desplazada')); barra.hidden = false;
  }
  async function pintaCalle() { try { const L = (await datos()).fotos; dCalle.replaceChildren(...L.map((f, i) => { const b = bt('', () => verFoto(i), f.ajustada ? 'Encajada con el Catastro' : 'Colocada con el GPS'); b.append(el('img', { src: BASE + f.id + '_m.webp', loading: 'lazy', alt: '' }), el('span', { textContent: (f.ajustada ? '◎ ' : '') + f.dia.slice(0, 4) })); return b; })); } catch (e) { dice('No se han podido cargar las fotos de calle.', true); } }

  // ---------- mis 360: se guardan en este aparato, no se suben a ningún sitio ----------
  let esfera = null; const bd = () => new Promise((ok, no) => { const r = indexedDB.open('plaza-paris-360', 1); r.onupgradeneeded = () => r.result.createObjectStore('fotos', { keyPath: 'id' }); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }), con = async (m, f) => { const b = await bd(); return new Promise((ok, no) => { const t = b.transaction('fotos', m), q = f(t.objectStore('fotos')); t.oncomplete = () => { b.close(); ok(q.result); }; t.onerror = t.onabort = () => { b.close(); no(t.error); }; }); };
  const mias = () => con('readonly', s => s.getAll()), pone = d => con('readwrite', s => s.put(d)), borra = id => con('readwrite', s => s.delete(id));
  function quitaEsfera() { if (esfera) { esfera.o.removeFromParent(); esfera.o.geometry.dispose(); esfera.m.map.dispose(); esfera.m.dispose(); esfera = null; } }
  async function importa(f) {
    let u = null; try { u = URL.createObjectURL(f); const i = new Image(); i.src = u; await i.decode(); const r = i.width / i.height; if (r < 1.9 || r > 2.1) { dice(`Esta imagen no es una 360 completa (mide ${i.width} × ${i.height}; tiene que ser el doble de ancha que de alta).`, true); return; }
      const c = document.createElement('canvas'); c.width = 240; c.height = 120; c.getContext('2d').drawImage(i, 0, 0, 240, 120); const q = modo === 'pie' ? [pie.x, pie.y] : [ctl.target.x - OX, -ctl.target.z - OY], s = Math.hypot(...q) < 110 ? q : [0, 0];
      const d = { id: 'm' + Date.now(), nombre: f.name.replace(/\.\w+$/, '').slice(0, 40), foto: f, mini: c.toDataURL('image/jpeg', 0.7), x: +s[0].toFixed(2), y: +s[1].toFixed(2), norte: 0, altura: 1.7, fecha: new Date(f.lastModified || Date.now()).toISOString().slice(0, 10), autor: '', licencia: 'Propia', an: 0, inc: 0, fov: 72 }; await pone(d); dice('Guardada solo en este aparato.'); await pintaMias(d.id);
    } catch (e) { dice('No se ha podido abrir o guardar esa imagen.', true); } finally { if (u) URL.revokeObjectURL(u); }
  }
  async function pintaMias(abierta) {
    let L = []; try { L = await mias(); } catch (e) { dice('Este navegador no deja guardar fotos aquí.', true); }
    const f = el('input', { type: 'file', accept: 'image/jpeg,image/png,image/webp', hidden: true, onchange: () => { if (f.files[0]) importa(f.files[0]); } });
    dMias.replaceChildren(f, bt('Añadir una foto 360…', () => f.click(), 'Se coloca donde estás mirando o andando. No sale de este aparato'), ...L.map(d => {
      const c = (t, k, tipo, p = {}) => el('label', {}, t, el('input', { type: tipo, value: d[k], ...p, onchange: async e => { d[k] = tipo === 'number' ? +e.target.value || 0 : e.target.value; await pone(d); if (esfera && esfera.d.id === d.id) { esfera.d[k] = d[k]; esfera.o.rotation.y = giro(d); } } }));
      const m = el('div', { hidden: abierta !== d.id, style: 'display:' + (abierta === d.id ? 'grid' : 'none') + ';gap:5px;margin:5px 0' }, c('Nombre', 'nombre', 'text'), el('div', { className: 'fila3' }, c('Norte°', 'norte', 'number', { step: 1, min: -180, max: 360, title: 'Hacia dónde mira el centro de la foto: 0 norte, 90 este' }), c('Alto m', 'altura', 'number', { step: 0.1, min: 0.5, max: 8 })), c('Fecha', 'fecha', 'date'), c('Autor', 'autor', 'text'), c('Licencia', 'licencia', 'text'), el('div', { className: 'dos' }, bt('Ponerla donde miro', async () => { const q = [ctl.target.x - OX, -ctl.target.z - OY]; d.x = +q[0].toFixed(2); d.y = +q[1].toFixed(2); await pone(d); dice(`En x ${d.x} m, y ${d.y} m desde el centro de la plaza.`); }), bt('Borrar', async e => { if (e.target.dataset.si) { await borra(d.id); pintaMias(); } else { e.target.dataset.si = 1; e.target.textContent = '¿Seguro?'; } })));
      const b = bt('', () => verMia(d)); b.style.cssText = 'padding:0;overflow:hidden;width:100%;line-height:0'; b.append(el('img', { src: d.mini, alt: '', style: 'width:100%' })); return el('div', { style: 'margin-top:6px' }, b, el('div', { className: 'dos' }, el('span', { textContent: d.nombre, style: 'flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap' }), bt('Datos', () => { const v2 = m.style.display === 'none'; m.hidden = !v2; m.style.display = v2 ? 'grid' : 'none'; })), m);
    }), L.length ? null : el('div', { className: 'nota', textContent: 'Aún no hay ninguna. Vale cualquier foto 360 tuya (el doble de ancha que de alta).' }));
  }
  const giro = d => -(d.norte + 90) * RAD;      // el centro de la imagen, hacia su norte
  async function verMia(d) {
    const u = URL.createObjectURL(d.foto); try { const t = await new THREE.TextureLoader().loadAsync(u); t.colorSpace = THREE.SRGBColorSpace; quitaEsfera(); toma('mia'); const m = new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide, transparent: true, opacity: 0, depthTest: false, depthWrite: false, toneMapped: false, fog: false }), g = new THREE.SphereGeometry(30, 64, 40); g.scale(-1, 1, 1); m.side = THREE.FrontSide; const o = new THREE.Mesh(g, m); o.renderOrder = 50; o.raycast = () => {}; o.rotation.y = giro(d); o.position.set(d.x + OX, suelo(d.x, d.y) + d.altura, -(d.y + OY)); scene.add(o); esfera = { d, o, m }; } catch (e) { dice('No se ha podido abrir esa 360. Sigues viendo el 3D.', true); return; } finally { URL.revokeObjectURL(u); }
    Object.assign(pie, { x: d.x, y: d.y, an: d.an || 0, inc: d.inc || 0, vx: 0, vy: 0, piso: suelo(d.x, d.y) }); cam.fov = d.fov || 72; cam.near = 0.12; cam.updateProjectionMatrix(); img.hidden = true; anda.hidden = false;
    barra.replaceChildren(el('b', { textContent: d.nombre }), bt('Volver al punto', () => { pie.x = d.x; pie.y = d.y; }), bt('Guardar esta mirada', async () => { d.an = pie.an; d.inc = pie.inc; d.fov = cam.fov; await pone(d); dice('Guardado: se abrirá mirando hacia ahí.'); }), bt('Salir', deja), el('small', { textContent: [d.fecha, d.autor, d.licencia].filter(Boolean).join(' · ') + ' · Al alejarte del punto vuelve el 3D' })); barra.hidden = false;
  }

  // ---------- teclas y dedos (solo mientras la cámara la lleva esta caja) ----------
  const TEC = { ArrowUp: 'ad', KeyW: 'ad', ArrowDown: 'at', KeyS: 'at', KeyA: 'iz', KeyD: 'de', ArrowLeft: 'gi', ArrowRight: 'gd', ShiftLeft: 'corre', ShiftRight: 'corre' }, enTexto = e => /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) && e.target.type !== 'range';
  addEventListener('keydown', e => { if (!modo || enTexto(e)) return; if (e.code === 'Escape') { e.stopPropagation(); e.preventDefault(); deja(); return; } const k = TEC[e.code]; if (k && modo !== 'calle') { tec[k] = 1; e.stopPropagation(); e.preventDefault(); } else if (modo === 'calle' && k && /^g/.test(k)) e.stopPropagation(); }, true);
  addEventListener('keyup', e => { const k = TEC[e.code]; if (k) tec[k] = 0; }, true); addEventListener('blur', () => { for (const k in tec) tec[k] = 0; });
  const dedos = new Map(); let pinza = 0;
  addEventListener('pointerdown', e => { if (!modo || e.target !== lienzo && !lienzo.contains(e.target)) return; e.stopPropagation(); dedos.set(e.pointerId, [e.clientX, e.clientY]); }, true);
  addEventListener('pointermove', e => { const a = dedos.get(e.pointerId); if (!a || !modo) return; e.stopPropagation(); const b = [e.clientX, e.clientY]; dedos.set(e.pointerId, b); if (modo === 'calle') return; if (dedos.size === 2) { const [p, q] = [...dedos.values()], d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (pinza) zoom(pinza / d); pinza = d; return; } const k = cam.fov / innerHeight * 1.1; pie.an -= (b[0] - a[0]) * k; pie.inc = lim(pie.inc + (b[1] - a[1]) * k, -80, 80); }, true);
  for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { if (dedos.delete(e.pointerId)) { pinza = 0; if (modo) e.stopPropagation(); } }, true);
  const zoom = f => { cam.fov = lim(cam.fov * f, 25, 85); if (modo === 'pie') pie.fov = cam.fov; cam.updateProjectionMatrix(); }; addEventListener('wheel', e => { if (!modo || !lienzo.contains(e.target)) return; e.stopPropagation(); if (modo !== 'calle') zoom(e.deltaY > 0 ? 1.08 : 1 / 1.08); }, { capture: true, passive: true });

  let tM = 0;
  return {
    get dentro() { return dentro; }, get modo() { return modo; }, get foto() { return foto.si; }, get k() { return foto.k; }, get detalle() { return detalle; }, get lidar() { return lidar; }, get nota() { return nota.textContent; }, mide, pie, ponFoto, ponDetalle, ponLidar, pasea, verFoto, planea, deja, importa, mias, verMia, borra, libre, estaciones, get opacidad360() { return esfera ? esfera.m.opacity : 0; }, set opFoto(x) { if (fC) fC.op = x; },
    manda(q, si) { if (q === 'foto') ponFoto(si); else if (q === 'detalle') ponDetalle(si); else if (q === 'lidar') ponLidar(si); else if (q === 'plaza') planea(); else if (q === 'pie') { if (modo === 'pie') barra.querySelectorAll('button')[1].click(); else pasea(); } else if (q === 'calle') verFoto(modo === 'calle' ? iF + 1 : 3); else if (q === 'sale') deja(); },
    pon(si) { if (si === dentro) { if (si) { cP = null; aplicaDetalle(); } return; } dentro = si; cP = null; if (!si) { if (modo) deja(); foto.si = lidar = false; quitaFotos(); if (nube) { nube.removeFromParent(); nube.geometry.dispose(); nube.material.dispose(); nube = null; } detalle = true; ciudad = null; dCalle.hidden = dMias.hidden = true; dice(''); } pinta(); },
    camara,
    paso(dt) {
      if (!dentro) return; if (E.mundo && modo) deja();
      const a = document.querySelector('#arriba'); if (performance.now() - tM > 400) { tM = performance.now(); if (a && a.offsetHeight) { const y = a.offsetTop + a.offsetHeight + 8; if (caja.style.top !== y + 'px') caja.style.top = y + 'px'; } if (!anda.hidden) { const y = innerHeight - barra.offsetTop + 10; if (innerWidth < 700 || innerHeight < 500 && barra.offsetLeft + barra.offsetWidth > innerWidth - 200) anda.style.bottom = y + 'px'; else anda.style.bottom = ''; } if (!detalle) aplicaDetalle();
        const g = busca(); if (g && ciudad && g !== ciudad) { ciudad = g; foto.lisas = false; cP = null; if (G) { quitaMalla(); if (foto.si) monta().catch(() => {}); } } }      // la calidad ha cambiado y la ciudad es otra: se vuelven a poner encima
      if (!G || !foto.lista) return; const m = foto.si ? 1 : 0; foto.k = m > foto.k ? Math.min(1, foto.k + dt / 0.55) : Math.max(0, foto.k - dt / 0.55); const k = foto.k * foto.k * (3 - 2 * foto.k), l = foto.k > 0.45; if (l !== foto.lisas) { foto.lisas = l; ciudad.userData.fachadas.lisas(l); amb.sombras(12); }
      const h = E.hora, luz = amb.datos.noche ? 0.13 : h === 'atardecer' || h === 'amanecer' ? 0.4 : 0.55; const cerca = 0.16 + 0.78 * suave(3, 16, cam.position.y);      // a ras de suelo la ortofoto (10 cm por punto) solo emborrona
      for (const q of foto.lista) { q.m.opacity = k * (q.luz ? 1 : cerca); if (q.luz) q.m.color.setScalar(luz); } G.visible = k > 0.002;
      for (const o of G.children) { const t = o.userData.casa; if (t && t.jardin) { const q = t.k * t.k * (3 - 2 * t.k); o.position.y = -(t.caja[4] + 0.3) * q; o.visible = q < 0.98; } }
    },
  };
}

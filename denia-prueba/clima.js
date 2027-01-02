// clima.js — lluvia y suelo mojado en «Dénia libre». Junta lo que ya hay (cielo cubierto y gotas de ambiente.js, la luna de parabrisas.js) y pone lo que falta: calle que refleja, charcos, agua que levantan las ruedas y menos vista.
//   const cl = creaClima({ THREE, scene, cam, suelo, amb, nivel });      await cl.prepara()      con tiempo: sombreadores hechos, para que la primera gota no dé un tirón
//   cl.pon('seco' | 'lluvia' | 'mojado', fuerza = 0.6)      fuerza de 0 a 1 (solo con lluvia). La calle se moja en unos 25 s y tarda minutos en secarse; pon(k, f, true) lo deja ya hecho
//   cl.paso(dt, cam, o)      en cada imagen, ANTES de amb.pinta() y después de colocar cámara y vehículo.
//      o: { dentro, v: vehículo propio (lo de creaVehiculo), modo, vel (m/s), x, y, h, coches: [{ x, y, h, v, L, W, tipo }], z(x, y) → alto de la calzada }
//   cl.mojado      0…1, lo lee el tráfico (más distancia, frenar antes)      cl.lluvia      0…1      cl.limpia      0 | 1 | 2 (escobillas; también para el sonido)
//   cl.humedo = 0.7      fuerza a mano lo mojado del suelo      cl.ponReflejos(si)      cl.datos()      cl.libera()
// Dentro de un vehículo no llueve: amb.ponCoches le dice a las gotas dónde hay techo. Desgaste y manchas del cristal no se inventan: solo agua y escobillas.
import { creaParabrisas } from '../parabrisas.js?v=af1db97ff3';
import { VISION, TIPOS } from '../sim.js?v=af1db97ff3';
const lim = (x, a, b) => Math.max(a, Math.min(b, x));

export function creaClima({ THREE, scene, cam, suelo, amb, nivel = 2 }) {
  const renderer = amb.comp.renderer, pb = nivel > 0 ? creaParabrisas({ renderer, scene, cam, sol: amb.sol }) : null; if (pb) { amb.ponCristal(pb.pase); if (pb.pase.tope) pb.pase.tope.value = 1.1; }      // que unos faros de frente deslumbren sin tapar media luna
  let que = 'seco', f = 0, mojado = 0, T = 0, tC = 9, nR = 0, refl = nivel > 0, msR = 0, manual = null, limpia = 0, listo = false, cT = 0; const R = suelo.reflejo, col = new THREE.Color();
  // parabrisas.js cuenta cuánto ha corrido el agua a partir de la velocidad en cada décima de la escena: aquí se le da lo ya conducido, apuntado sobre la marcha
  const col2 = new THREE.Color(); let velos = [0], sim = null; const estado = (_, __, t) => ({ v: velos[Math.min(velos.length - 1, Math.round(t * 10))] });
  function apunta(dt, v) { cT += dt; if (cT > 900) { cT = 0; velos = [v]; sim = null; } const n = Math.floor(cT * 10) + 1; if (n > velos.length || !sim) { while (velos.length < n) velos.push(v); sim = { dur: cT + 0.4, eventos: [] }; } }

  // ---------- la calle reflejada ---------- la misma escena vista desde debajo del suelo, pequeña y una imagen sí y otra no
  const rt = refl ? new THREE.WebGLRenderTarget(nivel >= 2 ? 768 : 384, nivel >= 2 ? 432 : 216, { type: THREE.HalfFloatType, samples: 0, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }) : null, cR = new THREE.PerspectiveCamera(), pl = new THREE.Plane(), q4 = new THREE.Vector4(), cp = new THREE.Vector4(), tg = new THREE.Vector3(), rot = new THREE.Matrix4(); cR.userData.espejo = true;
  function pintaReflejo(y0, o) {
    cam.updateMatrixWorld(); const p = cam.position; cR.position.set(p.x, 2 * y0 - p.y, p.z); rot.extractRotation(cam.matrixWorld); tg.set(0, 0, -1).applyMatrix4(rot); tg.y *= -1; tg.add(cR.position); cR.up.set(0, 1, 0).applyMatrix4(rot); cR.up.y *= -1; cR.lookAt(tg); cR.near = cam.near; cR.far = 700; cR.updateMatrixWorld(); cR.matrixWorldInverse.copy(cR.matrixWorld).invert(); cR.fov = cam.fov; cR.aspect = cam.aspect; cR.updateProjectionMatrix();
    R.vp.value.multiplyMatrices(cR.projectionMatrix, cR.matrixWorldInverse);      // se guarda antes de recortar: el recorte solo toca la profundidad
    pl.setComponents(0, 1, 0, -(y0 + 0.02)).applyMatrix4(cR.matrixWorldInverse); cp.set(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant); const P = cR.projectionMatrix, E = P.elements; q4.set((Math.sign(cp.x) + E[8]) / E[0], (Math.sign(cp.y) + E[9]) / E[5], -1, (1 + E[10]) / E[14]); cp.multiplyScalar(2 / cp.dot(q4)); E[2] = cp.x; E[6] = cp.y; E[10] = cp.z + 1; E[14] = cp.w; cR.projectionMatrixInverse.copy(P).invert();
    const fuera = [suelo.grupo, ...scene.children.filter(c => /^(lluvia|granizo|nevada|gotas|salpica)/.test(c.name))]; if (o.dentro && o.v) fuera.push(...o.v.grupo.children.filter(c => !c.isLight)); const vis = fuera.map(x => x.visible); for (const x of fuera) x.visible = false;
    const d0 = scene.fog.density, de = renderer.getRenderTarget(); scene.fog.density = d0 + amb.nieblaMas; renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, cR); renderer.setRenderTarget(de); scene.fog.density = d0; fuera.forEach((x, i) => { x.visible = vis[i]; }); R.mapa.value = rt.texture;
  }

  // ---------- el agua que levantan las ruedas ----------
  const N = nivel >= 2 ? 420 : nivel ? 160 : 0, A0 = new Float32Array(N * 4), A1 = new Float32Array(N * 4), vida = new Float32Array(N), velo = new Float32Array(N * 3); let sig = 0, agua = null;
  if (N) {
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('pos', new THREE.InstancedBufferAttribute(A0, 4).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('dat', new THREE.InstancedBufferAttribute(A1, 4).setUsage(THREE.DynamicDrawUsage)); g.instanceCount = 0;
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, uniforms: { uCol: { value: col }, tR: { value: null } }, vertexShader: 'attribute vec4 pos, dat; varying vec2 vP; varying vec4 vD; void main() { vec4 q = viewMatrix * vec4( pos.xyz, 1.0 ); float c = cos( dat.y ), s = sin( dat.y ); vP = position.xy; vD = dat; vD.w = smoothstep( 0.6, 2.2, - q.z ); q.xy += mat2( c, s, -s, c ) * position.xy * pos.w; q.z += pos.w * 0.4; gl_Position = projectionMatrix * q; }',
      fragmentShader: `uniform vec3 uCol; varying vec2 vP; varying vec4 vD; float h( vec2 p ) { return fract( sin( dot( p, vec2( 12.9898, 78.233 ) ) ) * 43758.5453 ); } float n( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( h( i ), h( i + vec2( 1, 0 ) ), f.x ), mix( h( i + vec2( 0, 1 ) ), h( i + vec2( 1, 1 ) ), f.x ), f.y ); }
        void main() { float r = dot( vP, vP ); if ( r > 1.0 ) discard; float a = n( vP * 2.2 + vD.z * 40.0 ) * 0.6 + n( vP * 5.5 + vD.z * 90.0 ) * 0.4; a = pow( 1.0 - r, 1.5 ) * smoothstep( 0.22, 0.8, a ) * vD.x * vD.w; if ( a < 0.004 ) discard; gl_FragColor = vec4( uCol, a ); }` });
    agua = new THREE.Mesh(g, m); agua.frustumCulled = false; agua.name = 'salpicadura'; agua.renderOrder = 6; agua.raycast = () => {}; scene.add(agua);
  }
  // el pase del parabrisas se dibuja una vez entero en cuanto hay mapa de sombras (en las primeras imágenes, sin que se vea): cuece sus texturas de suciedad y ondas
  const sinNiveles = t => [...t.matchAll(/texture2D\( ?(?:tC|tProf|tSomb),/g)].reverse().reduce((q, m) => { let k = m.index + 10, n = 1; while (n && k < q.length) { const c = q[k++]; n += c === '(' ? 1 : c === ')' ? -1 : 0; } return q.slice(0, m.index) + 'textureLod(' + q.slice(m.index + 10, k - 1) + ', 0.0 )' + q.slice(k); }, t);
  // Las ventanillas van de pie y no les cae el agua de frente: se quedan las gotas, pero la lámina que lo borra todo solo pasa a ráfagas, y con el coche en marcha casi nada. Por ahí se miran los espejos
  const ventanilla = t => t.replace('float corre = smoothstep( 0.42, 1.0, agua ) * cuaja;', `float corre = smoothstep( 0.42, 1.0, agua ) * cuaja, solto = 1.0; if ( ! front ) { float rf = sin( uT * 0.83 + p.x * 1.7 + 1.3 * sin( uT * 0.31 + p.y * 2.0 ) ) * 0.5 + 0.5; rf = rf * rf * rf; solto = mix( 0.10 + 0.55 * rf, 0.06 + 0.22 * rf, smoothstep( 6.0, 40.0, uVel ) ); corre *= solto; lam *= 0.35 + 0.65 * solto; }`)
    .replace('float h1 = agua * 1.5;', 'float h1 = agua * ( front ? 1.5 : 0.85 );').replace('agua * 0.75, 3.0, 0.004, 0.0098', 'agua * ( front ? 0.75 : 0.42 ), 3.0, 0.004, 0.0098');
  let lunas = null, tibio = 0; function estrena() {
    if (tibio !== 1 || pb.pase.enabled || amb.sol?.castShadow && !amb.sol.shadow.map) return; tibio = 2; const de = renderer.getRenderTarget();
    try { const g = new THREE.Group(); pb.pon({ dentro: true, sim: { dur: 1, eventos: [] }, yo: { d: { id: 'yo', tipo: 'turismo' } }, t: 0.5, grupo: g, ojo: new THREE.Vector3(0.3, 1.25, -0.36), V: VISION.turismo, v: 0, cristal: { agua: 0.5, limpia: 1 }, estado: () => ({ v: 0 }), noche: 0, dirSol: null, colSol: col2, fSol: 0 }); const s = pb.pase.renderToScreen; pb.pase.renderToScreen = false; pb.pase.render(renderer, amb.comp.writeBuffer, amb.comp.readBuffer); pb.pase.renderToScreen = s; } catch (e) { console.warn('clima: el parabrisas se preparará al llover', e); } pb.pase.enabled = false; renderer.setRenderTarget(de);
  }
  const debe = new WeakMap();
  function nace(x, y, z, h, v, lado) { const i = sig = (sig + 1) % N, r = Math.random; vida[i] = 1e-3; A0[i * 4] = x; A0[i * 4 + 1] = z + 0.12 + r() * 0.12; A0[i * 4 + 2] = -y; A0[i * 4 + 3] = 0.16 + r() * 0.12; A1[i * 4 + 1] = r() * 6.28; A1[i * 4 + 2] = r(); A1[i * 4 + 3] = 0; const k = v * (0.24 + r() * 0.16), l = lado * (0.3 + r() * 0.6); velo[i * 3] = Math.cos(h) * k - Math.sin(h) * l; velo[i * 3 + 1] = 0.5 + r() * 0.13 * v; velo[i * 3 + 2] = -(Math.sin(h) * k + Math.cos(h) * l); }
  function pasoAgua(dt, o) {
    if (!agua) return; const p = cam.position; const moj = lim(((manual ?? mojado) - 0.35) / 0.45, 0, 1); if (moj > 0.02 && dt > 0) {      // con el suelo solo húmedo, o ya seco, las ruedas no levantan agua
      const L = (o.coches || []).slice(); if (o.v && o.modo !== 'andar') L.push({ yo: o.v, x: o.x, y: o.y, h: o.h, v: o.vel, L: TIPOS[o.v.tipo]?.L || 4.3, W: TIPOS[o.v.tipo]?.W || 1.8, tipo: o.v.tipo }); for (const c of L) { const v = c.v || 0; if (v < 4.5 || (c.x - p.x) ** 2 + (c.y + p.z) ** 2 > 4900) continue; const kk = c.yo || c; let n = (debe.get(kk) || 0) + dt * lim((v - 4) / 9, 0, 1.6) * moj * (/camion|bus|rigido/.test(c.tipo) ? 60 : /moto|ciclo|bici/.test(c.tipo) ? 12 : 34); const l = (c.L || 4.3) / 2 - 0.75, w = /moto|ciclo|bici/.test(c.tipo) ? 0 : (c.W || 1.8) / 2 - 0.22, cc = Math.cos(c.h), s = Math.sin(c.h); while (n >= 1) { n--; const la = Math.random() < 0.5 ? 1 : -1, x = c.x - cc * l - s * w * la, y = c.y - s * l + cc * w * la; nace(x, y, o.z ? o.z(x, y) : c.z || 0, c.h, v, la * 0.5); } debe.set(kk, n); } }
    let alguno = false; for (let i = 0; i < N; i++) { if (!vida[i]) { A1[i * 4] = 0; continue; } alguno = true; vida[i] += dt; const t = vida[i] / 0.85; if (t >= 1) { vida[i] = 0; A1[i * 4] = 0; continue; } const k = Math.exp(-dt * 2.4); velo[i * 3] *= k; velo[i * 3 + 2] *= k; velo[i * 3 + 1] = velo[i * 3 + 1] * k - 1.5 * dt; for (let e = 0; e < 3; e++) A0[i * 4 + e] += velo[i * 3 + e] * dt; A0[i * 4 + 3] += dt * 0.75; A1[i * 4] = 0.42 * Math.min(1, t * 9) * (1 - t) ** 1.4; }
    agua.visible = alguno; agua.geometry.instanceCount = alguno ? N : 0; if (alguno) { agua.geometry.attributes.pos.needsUpdate = agua.geometry.attributes.dat.needsUpdate = true; const no = amb.datos.noche; col.copy(scene.fog.color).multiplyScalar(1.15 - 0.2 * no).addScalar(0.03 + 0.03 * no); col.r += 0.085 * no; col.g += 0.066 * no; col.b += 0.044 * no; }
  }

  const cabina = (x, y, h, z, L, W, tipo) => { const b = /bus|camion|rigido|furgo|ambul/.test(tipo); return { x, z: -y, h, y: z, x0: -L / 2 + 0.05, x1: L / 2 - (b ? 0.05 : 0.9), w: W / 2 - 0.02, alto: b ? TIPOS[tipo]?.L > 8 ? 3.3 : 2.6 : 1.62 }; };
  const C = {
    get mojado() { return mojado; }, get lluvia() { return f; }, get limpia() { return limpia; }, get estado() { return que; }, get activo() { return f > 0.01 || mojado > 0.01; }, get pase() { return pb && pb.pase; }, set humedo(x) { manual = x == null ? null : lim(x, 0, 1); },
    // Todo hecho antes de la primera gota: se recogen los sombreadores del parabrisas y se preparan con el destino en que se dibujan de verdad (los suyos los preparaba para la pantalla y no valían)
    async prepara() {
      if (pb) {
        const c0 = renderer.compileAsync, L = lunas = []; renderer.compileAsync = s => { L.push(s); return Promise.resolve(); }; try { await pb.prepara(); } finally { renderer.compileAsync = c0; }
        for (const s of L) { const m = s.children[0].material; m.fragmentShader = ventanilla(sinNiveles(m.fragmentShader)); if (/SOMBRA/.test(m.fragmentShader) && amb.sol?.castShadow) m.defines = { SOMBRA: 1 }; m.needsUpdate = true; }      // sin gradientes dentro del bucle (aviso X3595): esas texturas no tienen niveles
        const de = renderer.getRenderTarget(); renderer.setRenderTarget(amb.comp.readBuffer); const P = L.map(s => renderer.compileAsync(s, new THREE.Camera()).catch(() => {})); renderer.setRenderTarget(de); await Promise.all(P); tibio = 1;
      }
      if (amb.preparaTiempo) await amb.preparaTiempo(0); if (agua) { agua.visible = true; agua.geometry.instanceCount = 1; await amb.compila(agua); agua.visible = false; } listo = true; },
    pon(k, fu = 0.6, ya = false) { if (!['seco', 'lluvia', 'mojado'].includes(k)) return; que = k; f = k === 'lluvia' ? lim(fu, 0.05, 1) : 0; amb.tiempo({ lluvia: f }); if (ya) mojado = k === 'seco' ? 0 : k === 'mojado' ? 0.85 : 1; },
    ponReflejos(si) { refl = !!si && nivel > 0; if (!refl) R.si.value = 0; },
    paso(dt, cm, o = {}) {
      dt = lim(dt, 0, 0.1); T += dt; const meta = que === 'lluvia' ? Math.min(1, 0.55 + f * 0.75) : que === 'mojado' ? 0.85 : 0; mojado += lim(meta - mojado, -dt / 150, dt / 25); if (mojado < 1e-3 && !meta) mojado = 0; const hu = manual ?? mojado; suelo.humedo.value = hu; R.llueve.value = f; R.tiempo.value = T % 1000;
      const ll = o.v && o.dentro && !/moto|ciclo|bici/.test(o.v.tipo); limpia = f > 0.02 && o.v && !/moto|ciclo|bici/.test(o.v.tipo) ? (f > 0.65 ? 2 : 1) : 0; tC += dt;
      if (f > 0 && tC > 0.03) { tC = 0; const L = [], p = cam.position; if (o.v && !/moto|ciclo|bici/.test(o.v.tipo) && o.modo !== 'andar') { const t = TIPOS[o.v.tipo] || TIPOS.turismo; L.push(cabina(o.x, o.y, o.h, o.v.grupo.position.y, t.L, t.W, o.v.tipo)); } for (const c of o.coches || []) if ((c.x - p.x) ** 2 + (c.y + p.z) ** 2 < 625 && !/moto|ciclo|bici/.test(c.tipo)) L.push(cabina(c.x, c.y, c.h, c.z ?? (o.z ? o.z(c.x, c.y) : 0), c.L || 4.3, c.W || 1.8, c.tipo)); amb.ponCoches(L); }
      pasoAgua(dt, o); if (tibio === 1) estrena();
      if (pb) { if (ll && f > 0.01 && o.v.ojo) { const V = VISION[o.v.tipo] || VISION.turismo, P = amb.P; apunta(dt, o.vel || 0); pb.pon({ dentro: true, sim, yo: { d: { id: 'yo', tipo: o.v.tipo } }, t: cT, grupo: o.v.grupo, ojo: o.v.ojo, V, v: Math.abs(o.vel || 0), cristal: { agua: 0.12 + 0.55 * f, limpia, cortina: suelo.cortina || 0 }, estado, noche: amb.datos.noche, dirSol: amb.datos.noche > 0.6 || !(amb.dirSol?.y > -0.01) ? null : amb.dirSol, colSol: col2.copy(P.colSol).multiplyScalar(2.4), fSol: Math.min(1, P.sol / 3.2) * (1 - P.tapado) }); } else pb.pase.enabled = false; }
      // el reflejo, si la vista está a ras de calle
      const y0 = o.z ? o.z(cam.position.x, -cam.position.z) : amb.altoDe ? amb.altoDe(cam.position.x, cam.position.z) : 0, h = cam.position.y - y0, si = refl && hu > 0.04 && h > 0.25 && h < 40; C.pintado = false; if (si) { if (!R.si.value || nR++ % 2 === 0 || globalThis.__RV?.fino) { const t = performance.now(); pintaReflejo(y0 + 0.02, o); C.pintado = true; msR += (performance.now() - t - msR) * 0.05; } R.si.value = 1 - lim((h - 25) / 15, 0, 1); } else R.si.value = 0;
    },
    datos: () => ({ que, lluvia: f, mojado: +mojado.toFixed(3), limpia, reflejo: +R.si.value.toFixed(2), msReflejo: +msR.toFixed(2), cristal: !!pb?.pase.enabled, gotasRueda: vida.reduce((a, x) => a + (x > 0), 0), listo }), pintado: false,
    libera() { rt?.dispose(); pb?.libera(); if (agua) { agua.removeFromParent(); agua.geometry.dispose(); agua.material.dispose(); } R.si.value = 0; suelo.humedo.value = 0; amb.tiempo({ lluvia: 0 }); },
  };
  return C;
}

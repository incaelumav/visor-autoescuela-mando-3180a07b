// lupa_gesto.js — desde los ojos de quien conduce, un gesto a quince metros se ve muy pequeño. Esta lupa lo enseña ampliado en un círculo por encima de quien lo hace,
// visto DESDE EL MISMO SITIO (los ojos), solo con más aumento, como si uno se fijara. Se ve nada más que en la vista desde dentro y mientras dura el gesto.
// No importa three: se le pasa. Pinta la escena otra vez, pequeña y en cuadros alternos (como un retrovisor); con la calidad baja, más pequeña y uno de cada cinco.
import { suave } from './persona_guion.js?v=af1db97ff3';
export function creaLupa(THREE, G) {
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), g = new THREE.Group(); g.name = 'lupa-gesto'; g.visible = false; G.add(g);
  let rt = null, n = 0; const cam = new THREE.PerspectiveCamera(8, 1, 2.6, 900), geos = [], mats = [], pon = (geo, m, orden) => { const o = new THREE.Mesh(geo, m); geos.push(geo); mats.push(m); o.renderOrder = orden; o.frustumCulled = false; o.castShadow = o.receiveShadow = false; o.raycast = () => {}; g.add(o); return o; };
  // sin mezclar: las luces dejan en el dibujo una opacidad mayor que uno, y al mezclar salían los colores del revés
  const op = { depthTest: false, depthWrite: false, transparent: true, fog: false }, cristal = new THREE.MeshBasicMaterial({ color: 0xffffff, ...op, blending: THREE.NoBlending });
  pon(new THREE.CircleGeometry(1.075, 64), new THREE.MeshBasicMaterial({ color: 0x14171c, ...op, opacity: 0.85 }), 40); pon(new THREE.CircleGeometry(1.045, 64), new THREE.MeshBasicMaterial({ color: 0xffffff, ...op }), 41); pon(new THREE.CircleGeometry(1, 64), cristal, 42);
  const pico = pon(new THREE.BufferGeometry().setFromPoints([V(-0.16, -1.02, 0), V(0.16, -1.02, 0), V(0, -1.3, 0)]), new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, ...op }), 41); void pico;
  const ojo = V(), m = V(), d = V(), der = V(), arr = V();
  // coche: el vehículo desde el que se mira; punto: lo que se mira [x, y, z] (three); alto: metros que caben en el círculo; w: 0 … 1
  function sobre(coche, punto, alto, w) {
    const X = typeof window !== 'undefined' && window.visor; g.visible = false; if (!(w > 0.02) || !X || !X.renderer || !X.scene) return; const flojo = X.E && X.E.nivel < 1;
    coche.grupo.updateWorldMatrix(true, false); ojo.copy(coche.ojo || V(0, 1.2, -0.37)); coche.grupo.localToWorld(ojo); m.set(...punto); d.subVectors(m, ojo); const lejos = d.length(); if (lejos < 4) return; d.normalize();
    cam.position.copy(ojo); cam.up.set(0, 1, 0); cam.lookAt(m); cam.fov = 2 * Math.atan(alto / 2 / lejos) * 57.2958; cam.near = Math.min(2.6, lejos * 0.4); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
    if (!rt) { rt = new THREE.WebGLRenderTarget(flojo ? 288 : 512, flojo ? 288 : 512, { type: THREE.HalfFloatType, samples: flojo ? 0 : 4 }); cristal.map = rt.texture; cristal.needsUpdate = true; n = 0; }
    if (n++ % (flojo ? 5 : 2) === 0) { const r = X.renderer, a = r.getRenderTarget(), s = r.shadowMap.autoUpdate, xr = r.xr.enabled; r.shadowMap.autoUpdate = false; r.xr.enabled = false; r.setRenderTarget(rt); r.clear(); r.render(X.scene, cam); r.setRenderTarget(a); r.shadowMap.autoUpdate = s; r.xr.enabled = xr; }
    // el círculo, tres metros por delante de los ojos y por encima de lo que se mira
    der.crossVectors(d, V(0, 1, 0)).normalize(); arr.crossVectors(der, d); const R = 0.64 * suave(w), k = 3; g.position.copy(ojo).addScaledVector(d, k).addScaledVector(arr, 0.17 + 1.3 * R); g.up.set(0, 1, 0); g.lookAt(ojo); g.scale.setScalar(R); g.visible = true;
  }
  return { sobre, libera() { if (rt) rt.dispose(); for (const x of geos) x.dispose(); for (const x of mats) x.dispose(); g.removeFromParent(); } };
}

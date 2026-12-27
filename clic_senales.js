// clic_senales.js — pinchar una señal de la calle: dice cuál hay bajo el cursor o el dedo, y cuáles hay en la escena.
//   creaClicSenales({ THREE, cam, lienzo, raices() → grupos con el decorado, vehiculos() → grupos de los vehículos, nombre(cod), libre() → ¿se puede pinchar ahora? })
//     → { en(x, y, dedo) → { cod, d: metros, exacta } | null, lista() → [cod, …] (las de la escena, sin repetir), suelta() }
// Las señales salen de dos sitios: las de senales.js (la malla lleva userData.senal, y los postes, «puestas») y las placas de piezas_util.js («placa:R-101»).
import { esSenal } from './senales.js?v=9329d656f8';
const DEJA_VER = /cono|haz|halo|luz|copa|hoja|hierb|mata|lluvia|nieve|humo|lejan|cielo|sombra|zona/;      // lo que no tapa una señal (o la tapa a medias)
export function creaClicSenales({ THREE, cam, lienzo, raices, vehiculos, nombre, libre }) {
  const rayo = new THREE.Raycaster(), v = new THREE.Vector3(), p2 = new THREE.Vector2(); let hechas = [], clave = [];
  const junta = () => {      // los grupos cambian con la escena, y dentro de uno las señales pueden llegar un poco después
    const R = raices().filter(Boolean), k = R.flatMap(g => [g, g.children.length]); if (k.length === clave.length && k.every((x, i) => x === clave[i])) return hechas; clave = k; hechas = [];
    for (const g of R) { g.updateMatrixWorld(true); g.traverse(o => {
      const c = o.userData.senal || (o.name.startsWith('placa:') && o.name.slice(6)); if (o.isMesh && c && esSenal(c)) { hechas.push({ cod: c, malla: o }); if (!o.userData.senal) { const s = o.geometry.parameters || {}; hechas.push({ cod: c, sitio: o.getWorldPosition(new THREE.Vector3()), alto: s.height || 0.6 }); } }
      if (o.userData.puestas) for (const s of o.userData.puestas) hechas.push({ cod: s.cod, sitio: new THREE.Vector3(s.x, s.y, s.z).applyMatrix4(o.parent.matrixWorld), alto: s.h });
    }); }
    return hechas;
  };
  const tapada = (p, d) => {      // ¿hay un edificio o un vehículo delante?
    rayo.set(cam.position, v.copy(p).sub(cam.position).normalize()); rayo.camera = cam; rayo.near = 0.3; rayo.far = d - 0.6; if (rayo.far <= rayo.near) return false;
    try { return rayo.intersectObjects([...raices().filter(Boolean), ...vehiculos()], true).some(h => h.object.isMesh && h.object.visible && !DEJA_VER.test(h.object.name) && !h.object.userData.senal && !/^senal|^placa|poste/.test(h.object.name) && !(h.object.material && h.object.material.opacity < 0.5)); } catch (e) { return false; } finally { rayo.near = 0; rayo.far = Infinity; }
  };
  function en(x, y, dedo) {
    const H = junta(); if (!H.length) return null; p2.set(x / innerWidth * 2 - 1, -(y / innerHeight) * 2 + 1); rayo.setFromCamera(p2, cam); rayo.near = 0; rayo.far = Infinity;
    const m = new Map(H.filter(q => q.malla).map(q => [q.malla, q.cod])), h = rayo.intersectObjects([...m.keys()], false)[0]; if (h && !tapada(h.point.clone(), h.distance)) return { cod: m.get(h.object), d: h.distance, exacta: true };
    const f = innerHeight / 2 / Math.tan(cam.fov * Math.PI / 360), L = [];      // de lejos son pequeñas: vale pinchar un poco al lado
    for (const q of H) if (q.sitio) { const d = q.sitio.distanceTo(cam.position); if (d > 140) continue; v.copy(q.sitio).project(cam); if (v.z > 1) continue; const e = Math.hypot((v.x + 1) / 2 * innerWidth - x, (1 - v.y) / 2 * innerHeight - y), r = Math.max(q.alto * 0.6 * f / d, dedo ? 24 : 9); if (e < r) L.push([e, d, q]); }
    L.sort((a, b) => a[0] - b[0]); for (const [, d, q] of L.slice(0, 3)) if (!tapada(q.sitio, d)) return { cod: q.cod, d, exacta: false };
    return null;
  }
  // Con el ratón encima sale su nombre y la mano. Se mira pocas veces y nunca mientras se arrastra.
  const R = document.createElement('div'); R.id = 'nombreSenal'; R.className = 'caja'; R.hidden = true; R.style.cssText = 'position:absolute;z-index:7;pointer-events:none;padding:6px 10px;font-size:13.5px;max-width:290px;line-height:1.25'; lienzo.after(R); let t = 0, sobre = null;
  const quita = () => { if (sobre) lienzo.style.cursor = ''; sobre = null; R.hidden = true; };
  lienzo.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return; if (e.buttons || !libre()) return quita(); const ya = performance.now(); if (ya - t < 90) { if (sobre) coloca(e); return; } t = ya;
    const s = en(e.clientX, e.clientY, false); if (!s) return quita(); if (sobre !== s.cod) { sobre = s.cod; R.innerHTML = '<b></b><br><span style="color:var(--suave)">Pínchala para ver un ejemplo</span>'; R.firstChild.textContent = nombre(s.cod); lienzo.style.cursor = 'pointer'; } R.hidden = false; coloca(e);
  });
  const coloca = e => { R.style.left = Math.min(innerWidth - 300, e.clientX + 16) + 'px'; R.style.top = Math.min(innerHeight - 60, e.clientY + 18) + 'px'; };
  lienzo.addEventListener('pointerleave', quita); lienzo.addEventListener('pointerdown', quita);
  return { en, lista: () => [...new Set(junta().map(q => q.cod))], suelta: quita };
}

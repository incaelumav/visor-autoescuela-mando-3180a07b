// lugares.js — «Lugares reales»: cruces de verdad con sus edificios parecidos y sus locales sin marcas. Sin three.js (lo recibe).
// Datos: contornos y plantas, Dirección General del Catastro (transformados); calles y sentidos, © colaboradores de OpenStreetMap; foto aérea, PNOA (IGN, CC BY 4.0 scne.es).
// La ficha de cada lugar está en la carpeta Autoescuela\Lugares reales. Colores y repartos, a ojo. PENDIENTE DE CONFIRMAR EN LA CALLE.
// Lugar: { plaza: metros sin edificios a cada lado del eje en el lado que falta de la T, chaflan, viste(edificio, dónde) }
const MURO = { crema: [0.98, 0.76, 0.47], teja: [0.74, 0.27, 0.17], arena: [0.9, 0.78, 0.6], rosado: [0.8, 0.72, 0.68], claro: [0.93, 0.87, 0.76], caldera: [0.82, 0.5, 0.36] };
export const LUGARES = {
  // Dénia: Patricio Ferrándiz (este-oeste aquí; en el mapa va del suroeste al nordeste) con Pintor Llorens (sur). El tramo oeste es de un solo sentido, hacia la esquina.
  denia_patricio: {
    plaza: 15, chaflan: 3,
    casa(e, d) {      // d: { k: cuadrante, este, n: puesto en su fila desde la esquina, brazo: la calle a la que da }
      if (e.esquina && d.k === 2) return { plantas: 4, estilo: 'yeso', tono: MURO.crema, balcon: 2, reja: 'reja', teja: false, rotulo: { texto: 'AUTOESCUELA', fondo: '#1d2f86', alto: '#cf2030', letra: '#ffffff' } };
      if (e.esquina && d.k === 3) return { plantas: 4, estilo: 'yeso', tono: MURO.rosado, balcon: 1, reja: 'reja', teja: false, bandera: { texto: 'HOTEL', fondo: '#2f7fc4' } };
      if (d.k === 1 && d.brazo === 2) return { plantas: 7, estilo: 'yeso', tono: MURO.claro, balcon: 0, teja: false, franjas: '#a8553a', ...(d.n === 0 ? { rotulo: { texto: 'BANCO', fondo: '#1c7f82', letra: '#ffffff' } } : {}) };
      if (d.k === 0 && d.brazo === 0) return d.n === 0 ? { plantas: 6, estilo: 'ladrillo', tono: [1, 0.86, 0.78], balcon: 3, reja: 'reja', teja: false, rotulo: { texto: 'PESCADERÍA', fondo: '#1f63b0', letra: '#ffffff' } } : { plantas: 6, estilo: d.n % 2 ? 'yeso' : 'ladrillo', tono: d.n % 2 ? MURO.claro : [1, 0.9, 0.82], balcon: 2, teja: false };
      if (d.k === 2) return { plantas: d.brazo === 2 ? 4 + (d.n % 2) : 4 + (d.n === 1 ? 1 : 0), estilo: 'yeso', tono: [MURO.teja, MURO.arena, MURO.caldera, MURO.crema][d.n % 4], balcon: 2, teja: false };
      if (d.k === 3) return { plantas: d.brazo === 3 ? 3 : 4, estilo: 'yeso', tono: d.n % 2 ? MURO.arena : MURO.rosado, balcon: 1, teja: d.brazo === 3 };
      return null;
    },
  },
};
const centro = e => { const n = e.pts.length; return [e.pts.reduce((s, p) => s + p[0], 0) / n, e.pts.reduce((s, p) => s + p[1], 0) / n]; };
/** Viste los edificios del plano de ciudad.js con los del lugar. */
export function visteLugar(pl) {
  const L = LUGARES[pl.g && pl.g.lugar]; if (!L) return pl;
  const filas = {}; for (const e of pl.edif) { if (e.fondo || e.bajo) continue; const [x, y] = centro(e), brazo = Math.abs(x) > Math.abs(y) ? (x > 0 ? 0 : 2) : y > 0 ? 1 : 3; e.lugarD = { k: e.k, brazo }; if (!e.esquina) (filas[e.k + '_' + brazo] ||= []).push([Math.hypot(x, y), e]); }
  for (const l of Object.values(filas)) l.sort((a, b) => a[0] - b[0]).forEach(([, e], n) => { e.lugarD.n = n; });
  for (const e of pl.edif) { if (!e.lugarD) continue; const v = L.casa(e, e.lugarD); if (v) Object.assign(e, v); delete e.lugarD; }
  if (L.chaflan < 8) pl.parterres = pl.parterres.filter(p => p.diag == null);      // sin jardinera: la esquina no la tiene
  return pl;
}
/** Rótulos corridos, letrero de bandera y franjas de un edificio. h: { THREE, mat, tex, geos, PB, PISO, Z0 }. Devuelve un grupo o null. */
export function adornosDe(e, h) {
  if (!e.rotulo && !e.bandera && !e.franjas) return null; let mFr = null; const { THREE, mat, tex, geos, PB, PISO, Z0 } = h, g = new THREE.Group(), H = PB + PISO * (e.plantas - 1);
  const caja = (i, y0, y1, out, m) => { const a = e.pts[i], b = e.pts[(i + 1) % e.pts.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], n = [t[1], -t[0]], geo = new THREE.BoxGeometry(L + out * 0.8, y1 - y0, out); geos.push(geo); const o = new THREE.Mesh(geo, typeof m === 'function' ? m(L) : m); o.position.set((a[0] + b[0]) / 2 + n[0] * out / 2, Z0 + (y0 + y1) / 2, -((a[1] + b[1]) / 2 + n[1] * out / 2)); o.rotation.y = Math.atan2(t[1], t[0]); o.castShadow = o.receiveShadow = true; o.raycast = () => {}; g.add(o); return o; };
  const letras = (r, veces) => { const c = document.createElement('canvas'); c.width = 1024; c.height = 128; const x = c.getContext('2d'); x.fillStyle = r.fondo; x.fillRect(0, 0, 1024, 128); if (r.alto) { x.fillStyle = r.alto; x.fillRect(0, 0, 1024, 30); } x.fillStyle = r.letra || '#fff'; x.font = '700 78px "Segoe UI", system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(r.texto, 512, r.alto ? 82 : 68); const t = tex(c, true, true); t.repeat.set(veces, 1); return mat({ map: t, roughness: 0.5 }); };
  e.calle.forEach((c, i) => { if (c !== 2) return;
    if (e.rotulo) caja(i, PB - 1.0, PB - 0.05, 0.3, L => letras(e.rotulo, Math.max(1, Math.round(L / 8))));
    if (e.franjas) for (let p = 0; p < e.plantas - 1; p++) caja(i, PB + PISO * p - 0.02, PB + PISO * p + 0.92, 0.3, mFr ||= mat({ color: e.franjas, roughness: 0.8 })); });
  if (e.bandera) { const i = e.calle.findIndex((c, j) => c === 2 && e.pts.length > 4 && Math.hypot(e.pts[(j + 1) % e.pts.length][0] - e.pts[j][0], e.pts[(j + 1) % e.pts.length][1] - e.pts[j][1]) < 6), j = i < 0 ? 0 : i, a = e.pts[j], b = e.pts[(j + 1) % e.pts.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [(b[1] - a[1]) / L, -(b[0] - a[0]) / L];
    const c = document.createElement('canvas'); c.width = 128; c.height = 640; const x = c.getContext('2d'); x.fillStyle = e.bandera.fondo; x.fillRect(0, 0, 128, 640); x.fillStyle = '#fff'; x.font = '700 92px "Segoe UI", system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; [...e.bandera.texto].forEach((q, k, l) => x.fillText(q, 64, 320 + (k - (l.length - 1) / 2) * 116));
    const geo = new THREE.BoxGeometry(0.95, 4.8, 0.22); geos.push(geo); const o = new THREE.Mesh(geo, mat({ map: tex(c, true), roughness: 0.4 })); o.position.set((a[0] + b[0]) / 2 + n[0] * 0.75, Z0 + H - 4.4, -((a[1] + b[1]) / 2 + n[1] * 0.75)); o.rotation.y = Math.atan2(n[1], n[0]); o.castShadow = true; o.raycast = () => {}; g.add(o); }
  return g;
}


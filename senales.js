// senales.js — las 457 señales verticales vigentes, con su dibujo oficial (Real Decreto 465/2025, BOE-A-2025-12199), para plantarlas en cualquier escena o
// pintarlas en un menú. No importa three: se le pasa. Los códigos, medidas y nombres están en senales_catalogo.js; los trazados, en senales\*.json (salen de las
// láminas acotadas del tomo II y se bajan solo cuando hace falta alguna señal de esa familia) y los 85 carteles de destinos, en senales\*.webp (tomo I).
//
//   dibuja(ctx, 'R-205', x, y, ancho, alto, { texto: '3,2 m', obra: true })   pinta una señal en un lienzo 2D (hay que haber hecho antes: await prepara(['R-205']))
//   lienzo('R-205', 256, { texto })   un <canvas> de ese ancho máximo, que se pinta solo en cuanto llegan los datos
//   medida('R-205', 'autovia') → { w, h } en metros     datos('R-205') → { cod, w, h, familia, nombre }     textos() → promesa con { código: qué significa }
//   const S = creaSenales(THREE, { clase, px, aniso });  S.pon({ x, z, y, hacia: [dx, dy], placas: [{ tipo, texto, obra }] });  S.cierra(grupo)      (en 3D)
//
// En una escena:
//   carretera:  via.senales: [{ tipo: 'R-205', u: -60, s: 1, texto: '3,2 m', panel: 'S-880a', obra: true, izq: true }]      s: sentido al que va dirigida; izq: en el lado izquierdo;
//               panel: código del panel de debajo (con textoPanel si lleva cifra); sin código, texto: lo que no quepa en la señal va en un panel debajo.
//   cruce:      senales: [{ tipo: 'R-101', q: 0, d: 2, texto, panel, sale: true, izq: true }]      q: brazo (0 este, 1 norte, 2 oeste, 3 sur); d: metros antes de la línea de
//               detención; sale: para quien sale por ese brazo (d: metros desde la boca). Va en la escena, al lado de «cruce», no dentro.
//               junto: true: en el mismo poste que el ceda el paso o el stop de ese brazo, debajo (sin d).
//   glorieta:   igual (d: metros antes de la línea de ceda el paso; sale: para quien sale).
import { CAT, FAMILIAS } from './senales_catalogo.js?v=03a4bb36e0';
export { CAT, FAMILIAS };
const V = 1, AQUI = new URL('./senales/', import.meta.url).href;
// Los colores del BOE son de pantalla (rojo y azul puros); aquí, los de una chapa de verdad.
const CALLE = { '#ff0000': '#d3161c', '#0055ff': '#0b4db3', '#ffff00': '#fbc712', '#009600': '#00843d', '#00b400': '#00843d', '#ff9b00': '#f08a00' }, AMARILLO = '#f9bd08';
const familia = c => { if (c[0] === 'P' || c[0] === 'R') return c[0]; return +(/^S-(\d+)/.exec(c) || [0, 0])[1] < 100 ? 'S' : 'T'; };
export const esSenal = c => Object.hasOwn(CAT, c);
export const datos = c => { const q = CAT[c]; return q ? { cod: c, w: q[0] / 1000, h: q[1] / 1000, familia: FAMILIAS[q[2]], nombre: q[3], imagenes: q[4] || 0 } : null; };
// Señales que cambian de número: su texto de fábrica (el del dibujo del BOE).
export const CIFRA = { 'R-107': '5,5t', 'R-112': '2t', 'R-201': '5,5t', 'R-202': '2,4t', 'R-203': '10m', 'R-204': '2,5m', 'R-205': '4,5m', 'R-300': '70 m', 'R-301': '40', 'R-411': '40', 'R-501': '70', 'R-506': '40', 'S-7': '70', 'S-8': '70', 'S-9': '70-90', 'S-10': '70-90', 'S-22': '150 m', 'S-570': '144', 'S-800': '1000 m', 'S-820': '10 m', 'S-821': '10 m', 'S-840': 'STOP 150 m', 'P-16a': '10%', 'P-16b': '10%' };

// ---------- bajar los datos ----------
const FAM = {}, IMG = {}; let LET = null, letras = null, txt = null;
const pide = f => fetch(AQUI + f + '?v=' + V).then(r => { if (!r.ok) throw new Error('senales/' + f + ': ' + r.status); return r.json(); });
const traeFam = k => (FAM[k] ||= pide(k + '.json').then(d => { d.col = d.col.map(c => CALLE[c] || c); FAM[k].d = d; return d; }, e => { delete FAM[k]; throw e; }));
const traeImg = (c, i = 1) => { const k = c + (i > 1 ? '_' + i : ''); return (IMG[k] ||= new Promise((ok, mal) => { const im = new Image(); im.onload = () => { IMG[k].d = im; ok(im); }; im.onerror = () => { delete IMG[k]; mal(new Error('senales/' + k)); }; im.src = AQUI + k + '.webp?v=' + V; })); };
export function prepara(cods) {
  const T = new Set(); for (const q of cods) { const [c, i] = String(q).split('#'); if (!esSenal(c)) continue; T.add(CAT[c][4] ? traeImg(c, +i || 1) : traeFam(familia(c))); }
  T.add(letras ||= pide('letras.json').then(d => { LET = d; }, e => { letras = null; throw e; }));
  return Promise.all(T);
}
export const textos = () => (txt ||= pide('textos.json').catch(e => { txt = null; throw e; }));

// ---------- pintar ----------
const anchoDe = (t, h) => { let w = 0; for (const c of t) w += ((LET[c] || LET['-'])[0] + 1) * h / 100; return w; };
// Escribe con la letra de las señales (alfabeto CCRIGE, tomo II). h: alto de las mayúsculas; el punto (cx, cy) es el centro.
function escribe(x, t, cx, cy, h, max, color, giro = 0) {
  const T = []; let w = 0; const cif = /^\d*,\d*\s?[a-z]*$/.test(t); if (cif) t = t.replace(/\s/g, '');      // «3,2m»: los decimales y la unidad, más pequeños
  let tras = false; for (const c of t) { if (c === ',') tras = true; const k = cif ? (/[a-z]/.test(c) ? 0.62 : tras && c !== ',' ? 0.72 : 1) : 1; T.push([c, k]); w += ((LET[c] || LET['-'])[0] + 1) * k * h / 100; }
  const e = Math.min(1, max / w) * h / 100; x.save(); x.translate(cx, cy); if (giro) x.rotate(giro * Math.PI / 180); x.translate(-w * e * 100 / h / 2, h * Math.min(1, max / w) / 2); x.fillStyle = color;
  for (const [c, k] of T) { const L = LET[c] || LET['-']; x.save(); x.scale(e * k, e * k); if (L[1]) x.fill(L.p ||= new Path2D(L[1]), 'evenodd'); x.restore(); x.translate((L[0] + 1) * e * k, 0); }
  x.restore();
}
// Pinta la señal dentro del rectángulo (sin deformarla). Devuelve false si aún no han llegado sus datos.
export function dibuja(x, tipo, X, Y, W, H, op = {}) {
  const [c, nImg] = String(tipo).split('#'), q = CAT[c]; if (!q) return false;
  if (q[4]) { const im = IMG[c + (nImg > 1 ? '_' + nImg : '')]?.d; if (!im) return false; const e = Math.min(W / im.width, H / im.height); x.imageSmoothingQuality = 'high'; x.drawImage(im, X + (W - im.width * e) / 2, Y + (H - im.height * e) / 2, im.width * e, im.height * e); return true; }
  const f = FAM[familia(c)]?.d, s = f && f.s[c]; if (!s || !LET) return false;
  const e = Math.min(W / s.v[0], H / s.v[1]), t = s.t, texto = op.texto != null && t && String(op.texto).replace(/\s/g, '') !== (CIFRA[c] || '').replace(/\s/g, '') ? (c === 'R-204' ? String(op.texto).replace(/[\sm]/g, '') : /^R-(1|20)/.test(c) ? String(op.texto).replace(/\s/g, '') : String(op.texto)) : null, quita = texto ? new Set(t.q) : null;
  const carril = /^S-(5\d|6\d|7[0-3])/.test(c), deObra = op.obra && !['R-2', 'R-101'].includes(c) && (c[0] === 'P' || carril || /^R-([15]$|1\d\d|20|30[0-6]|50[0-4])/.test(c)), blanco = f.col.indexOf('#ffffff'), azul = f.col.indexOf('#0b4db3'); let primero = true;
  x.save(); x.translate(X + (W - s.v[0] * e) / 2, Y + (H - s.v[1] * e) / 2); x.scale(e, e); x.lineJoin = 'round';
  s.p.forEach((p, i) => {
    let col = f.col[p[0]];
    if (deObra) { if (carril) { if (p[0] === azul) col = AMARILLO; else if (p[0] === blanco && !primero) col = '#0b0b0c'; } else if (p[0] === blanco) col = AMARILLO; }      // obras: fondo amarillo (apartado 2.5 del catálogo)
    if (!quita || !quita.has(i)) { const P = (p.d ||= new Path2D(p[2])); if (p[3] < 0) { x.strokeStyle = col; x.lineWidth = -p[3]; x.stroke(P); } else { x.fillStyle = col; if (p[3]) { x.strokeStyle = col; x.lineWidth = p[3]; x.stroke(P); } x.fill(P, p[1] ? 'evenodd' : 'nonzero'); } }
    if (quita && i === t.q[0]) escribe(x, texto, t.c[0], t.c[1], t.h, t.w * (c === 'R-301' && texto.length > 2 ? 1.12 : c === 'R-204' ? 0.92 : 1.02), f.col[t.k], t.a);
    primero = false;
  });
  if (op.letrero && LET) letrero(x, op.letrero, s.v[0], s.v[1]);
  x.restore(); return true;
}
// Texto libre en un panel blanco (S-860): una o más líneas separadas por «|».
function letrero(x, t, w, h) {
  const l = String(t).split('|'), a = Math.min(h * 0.62 / (l.length * 1.35 - 0.35), ...l.map(q => w * 0.86 * 100 / anchoDe(q, 100)), h * 0.42);
  l.forEach((q, i) => escribe(x, q, w / 2, h / 2 + (i - (l.length - 1) / 2) * a * 1.35, a, w * 0.9, '#0b0b0c'));
}
export function lienzo(tipo, px = 256, op = {}) {
  const q = CAT[String(tipo).split('#')[0]], c = document.createElement('canvas'); if (!q) return c;
  const k = px / Math.max(q[0], q[1]); c.width = Math.max(8, Math.round(q[0] * k)); c.height = Math.max(8, Math.round(q[1] * k));
  const pinta = () => { const x = c.getContext('2d'); x.clearRect(0, 0, c.width, c.height); return dibuja(x, tipo, 0, 0, c.width, c.height, op); };
  c.lista = pinta() ? Promise.resolve(c) : prepara([tipo]).then(() => { pinta(); return c; }); c.lista.catch(() => {}); return c;
}

// ---------- medidas en la calle ----------
// Tamaños del tomo II: intermedio (convencional con arcén), grande (autopista y autovía) y pequeño (sin arcén y vías urbanas).
export function medida(tipo, clase = 'convencional') {
  const c = String(tipo).split('#')[0], q = CAT[c]; if (!q) return { w: 0.9, h: 0.9 };
  let k = 1; if (q[0] <= 1350 && !/^P-(9|10|11)|^S-(26|2[7]|57|900|910|9[6-9])/.test(c)) k = clase === 'autovia' ? (c[0] === 'P' || c === 'R-1' ? 1750 / 1350 : 4 / 3) : clase === 'calle' || clase === 'estrecha' ? 2 / 3 : 1;
  return { w: q[0] * k / 1000, h: q[1] * k / 1000 };
}
const bajoDe = (c, clase) => (/^P-(9|10)/.test(c) ? 0.25 : /^S-57/.test(c) ? 0 : clase === 'calle' ? 2.2 : 1.8);
// Contorno de la chapa (de −0,5 a 0,5 en los dos ejes), para el dorso gris.
function contorno(c, w, h) {
  if (/^P-(?!9|1[01])/.test(c) || c === 'P-1' || /^P-1[a-e]$/.test(c)) return redondea([[-0.5, -0.5], [0.5, -0.5], [0, 0.5]], w, h, 0.07);
  if (c === 'R-1') return redondea([[-0.5, 0.5], [0, -0.5], [0.5, 0.5]], w, h, 0.07);
  if (c === 'R-2') return [[-0.21, -0.5], [0.21, -0.5], [0.5, -0.21], [0.5, 0.21], [0.21, 0.5], [-0.21, 0.5], [-0.5, 0.21], [-0.5, -0.21]];
  if (c === 'R-3' || c === 'R-4') return [[0, -0.5], [0.5, 0], [0, 0.5], [-0.5, 0]];
  if (c === 'P-11' || c === 'P-11a') return null;      // aspas: el dorso va con el propio dibujo
  if (c[0] === 'R' && !['R-6', 'R-308e', 'R-309', 'R-504'].includes(c)) return Array.from({ length: 32 }, (_, i) => [0.5 * Math.cos(i * Math.PI / 16), 0.5 * Math.sin(i * Math.PI / 16)]);
  if (/^S-(30[01]|32[0-2]|34[1-7]|380)/.test(c) || CAT[c][4]) return null;
  return redondea([[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]], w, h, Math.min(w, h) * 0.05);
}
function redondea(P, w, h, r) {
  const S = []; P.forEach((p, i) => { const a = P[(i + P.length - 1) % P.length], b = P[(i + 1) % P.length], u = q => { const X = (q[0] - p[0]) * w, Y = (q[1] - p[1]) * h, L = Math.hypot(X, Y); return [X / L, Y / L]; }, A = u(a), B = u(b), t = P.length === 3 ? r * 1.2 : r;
    for (let k = 0; k <= 4; k++) { const f = k / 4, x = A[0] * t * (1 - f) ** 2 + B[0] * t * f * f, y = A[1] * t * (1 - f) ** 2 + B[1] * t * f * f; S.push([p[0] + x / w, p[1] + y / h]); } }); return S;
}

// ---------- en 3D ----------
// op: { clase: 'calle' | 'convencional' | 'autovia' | 'estrecha', px: puntos del lado mayor de cada dibujo (512), aniso }
export function creaSenales(THREE, op = {}) {
  const clase = op.clase || 'convencional', px = op.px || 512, F = new Map(), dorsos = [], postes = [], O = new THREE.Object3D(), h = new THREE.Object3D(), puestas = []; O.add(h);
  // Una señal (o varias en el mismo poste, de arriba abajo). q: { x, z, y: altura del suelo, hacia: [dx, dy] del plano de la escena hacia donde mira, placas: [{ tipo, texto, obra, letrero, w, h }], bajo, clase }
  function pon(q) {
    const cl = q.clase || clase, L = q.placas.filter(p => esSenal(String(p.tipo).split('#')[0])).map(p => ({ ...p, cod: String(p.tipo).split('#')[0], ...(p.w ? {} : medida(p.tipo, cl)) })); if (!L.length) return null;
    // un panel no va más ancho que la señal de encima
    for (let i = 1; i < L.length; i++) if (/^S-8/.test(L[i].cod) && !L[i].fijo) { const k = Math.min(1.1, L[0].w / L[i].w * (L[0].cod[0] === 'P' ? 0.86 : 1)); L[i].w *= k; L[i].h *= k; }
    const bajo = q.bajo ?? bajoDe(L[L.length - 1].cod, cl), alto = L.reduce((m, p) => m + p.h, 0) + 0.05 * (L.length - 1), W = Math.max(...L.map(p => p.w));
    O.position.set(q.x, q.y || 0, q.z); O.rotation.y = Math.atan2(q.hacia[0], -q.hacia[1]); let y = bajo + alto;
    for (const p of L) {
      const clave = [p.tipo, p.texto ?? '', p.obra ? 1 : 0, p.letrero ?? ''].join('|'), cy = y - p.h / 2; let f = F.get(clave); if (!f) F.set(clave, f = { p, M: [] });
      h.position.set(0, cy, 0.05); h.rotation.set(0, 0, 0); h.scale.set(p.w, p.h, 1); O.updateMatrixWorld(true); f.M.push(h.matrixWorld.clone());
      h.position.z = 0.043; O.updateMatrixWorld(true); dorsos.push({ c: contorno(p.cod, p.w, p.h), m: h.matrixWorld.clone(), clave }); y -= p.h + 0.05;
    }
    for (const dx of W > 1.6 ? [-W * 0.36, W * 0.36] : [0]) { const g = W > 1.6 ? 1.7 : 1; h.position.set(dx, -0.3, 0); h.scale.set(g, bajo + alto + 0.3 - (L[0].cod[0] === 'P' ? 0.12 : 0.03), g); O.updateMatrixWorld(true); if (!/^S-57|^P-(9|10)/.test(L[0].cod)) postes.push(h.matrixWorld.clone()); else { h.scale.y = bajo + 0.35; O.updateMatrixWorld(true); postes.push(h.matrixWorld.clone()); } }
    const s = { cod: L[0].cod, x: q.x, z: q.z, y: (q.y || 0) + bajo + alto - L[0].h / 2, hacia: q.hacia, w: L[0].w, h: L[0].h }; puestas.push(s); return s;
  }
  const junta = (l, geo) => {      // copias de una geometría con sus matrices, en una sola
    const g = new THREE.BufferGeometry(), a = [], n = [], u = [], v = new THREE.Vector3(), N = new THREE.Matrix3(), ix = [];
    for (const [m, G] of l) { const b = G || geo, p = b.attributes.position, nn = b.attributes.normal, uv = b.attributes.uv, i0 = a.length / 3; N.getNormalMatrix(m); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m); a.push(v.x, v.y, v.z); v.fromBufferAttribute(nn, i).applyMatrix3(N).normalize(); n.push(v.x, v.y, v.z); u.push(uv.getX(i), uv.getY(i)); } for (let i = 0; i < b.index.count; i++) ix.push(i0 + b.index.getX(i)); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(a, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(ix); return g;
  };
  // Monta las mallas dentro de «grupo» (en sus coordenadas). Los dibujos aparecen al llegar los datos; «lista» es la promesa.
  function cierra(grupo) {
    if (!F.size) return Promise.resolve();
    const plano = new THREE.PlaneGeometry(1, 1), nav = typeof document !== 'undefined', tareas = [], porClave = {};
    for (const [clave, f] of F) {
      let mapa = null;
      if (nav) { const c = lienzo(f.p.tipo, px, f.p); mapa = new THREE.CanvasTexture(c); mapa.colorSpace = THREE.SRGBColorSpace; mapa.anisotropy = op.aniso || 8; tareas.push(c.lista.then(() => { mapa.needsUpdate = true; })); }
      const mat = new THREE.MeshStandardMaterial({ map: mapa, roughness: 0.42, metalness: 0, alphaTest: 0.5 }); if (mapa) mat.addEventListener('dispose', () => mapa.dispose()); porClave[clave] = mat;
      const o = new THREE.Mesh(junta(f.M.map(m => [m]), plano), mat); o.name = 'senales'; o.castShadow = true; o.receiveShadow = false; o.userData.senal = f.p.cod; grupo.add(o);
    }
    const gris = new THREE.MeshStandardMaterial({ color: 0x8b9095, roughness: 0.5, metalness: 0.6 }), giro = new THREE.Matrix4().makeRotationY(Math.PI), D = [], sueltos = [];
    for (const d of dorsos) if (d.c) { const g = new THREE.ShapeGeometry(new THREE.Shape(d.c.map(([a, b]) => new THREE.Vector2(-a * 0.99, b * 0.99)).reverse())); D.push([d.m.clone().multiply(giro), g]); } else sueltos.push(d);
    if (D.length) { const o = new THREE.Mesh(junta(D), gris); o.name = 'senales-dorso'; grupo.add(o); for (const [, g] of D) g.dispose(); }
    for (const d of sueltos) { const t = porClave[d.clave].map, m = new THREE.MeshStandardMaterial({ color: 0x8b9095, map: t, roughness: 0.5, metalness: 0.6, alphaTest: 0.5, side: THREE.BackSide }); m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb = diffuse;'); }; const o = new THREE.Mesh(junta([[d.m]], plano), m); o.name = 'senales-dorso'; grupo.add(o); }
    if (postes.length) { const im = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.038, 0.038, 1, 12).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({ color: 0x9a9fa3, roughness: 0.5, metalness: 0.6 }), postes.length); postes.forEach((m, i) => im.setMatrixAt(i, m)); im.name = 'postes'; im.castShadow = im.receiveShadow = true; im.userData.puestas = puestas.slice(); grupo.add(im); }      // puestas: dónde está cada una (lo usa menu_senales.js)
    plano.dispose(); F.clear(); return Promise.all(tareas).catch(e => console.warn('senales.js:', e.message || e));
  }
  return { pon, cierra, puestas };
}
// Las placas que pide una señal de una escena: la señal y, si toca, su panel de debajo.
export function placasDe(sn) {
  const P = [{ tipo: sn.tipo, texto: CIFRA[sn.tipo] && sn.texto != null ? String(sn.texto) : undefined, obra: sn.obra }];
  for (const p of [].concat(sn.panel || [])) P.push(typeof p === 'object' ? p : { tipo: p, texto: sn.textoPanel });
  if (sn.texto && !CIFRA[sn.tipo] && !sn.panel) P.push(/^\d+ ?k?m$/.test(sn.texto) ? { tipo: 'S-800', texto: sn.texto } : { tipo: 'S-860', letrero: sn.texto });
  return P;
}

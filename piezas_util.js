// piezas_util.js — utensilios comunes de agente.js, paso_nivel.js, tunel.js y piezas_temario.js: juntar geometrías por material, texturas
// y placas de señal. No importa three: se le pasa.
//
// Las señales están dibujadas de nuevo a partir de las láminas acotadas del catálogo oficial de señales (Real Decreto 465/2025, de 10 de junio,
// BOE-A-2025-12199): P-7 (lámina de la pág. 79248 del BOE), P-8 (79249), P-9a a P-9c (79250 y siguientes), P-10a a P-10c, P-11 (79256), S-5 (79416),
// S-970 y S-980 (79224), S-13 (79426), S-28 (79453), S-47 (79473), y panel S-880 con la palabra «EXCEPTO» (apartado 2.3 de las instrucciones del catálogo).
import { CAT, prepara, dibuja } from './senales.js?v=94ea673638';
export const ROJO = '#d5121b', AZUL = '#0a4fc4', VERDE = '#0b9a3c', NEGRO = '#0b0b0c';

export function taller(THREE, grupo) {
  const L = {}, mats = {}, geos = [], texs = [], M4 = THREE.Matrix4, cargador = typeof document === 'undefined' ? null : new THREE.TextureLoader();
  const mat = (k, crea) => (mats[k] ||= crea());
  const std = (color, x = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.8, metalness: 0, ...x });
  const textura = (url, rep = 1, color = true) => {
    if (!cargador) return null;
    const t = cargador.load(url); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); t.anisotropy = 8; if (color) t.colorSpace = THREE.SRGBColorSpace; texs.push(t); return t;
  };
  // apunta una geometría (con su matriz) en el montón de su material; color: tiñe los vértices (el material tiene que llevar vertexColors)
  const mete = (k, geo, m, color, sombra) => { (L[k] ||= { q: [], sombra: true }).q.push({ geo, m: m || new M4(), color: color == null ? null : new THREE.Color(color) }); if (sombra === false) L[k].sombra = false; };
  const caja = (k, x, y, z, sx, sy, sz, color, rot) => {
    const m = new M4(); if (rot) m.makeRotationFromEuler(new THREE.Euler(rot[0] || 0, rot[1] || 0, rot[2] || 0)); m.setPosition(x, y, z); mete(k, new THREE.BoxGeometry(sx, sy, sz), m, color);
  };
  const tubo = (k, a, b, r, color, lados = 12, r2 = r) => {
    const A = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(A), l = d.length();
    mete(k, new THREE.CylinderGeometry(r2, r, l, lados), new M4().compose(A.addScaledVector(d, 0.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()), new THREE.Vector3(1, 1, 1)), color);
  };
  // cuadrilátero suelto: cuatro puntos [x, alto, z] en orden antihorario visto desde fuera, con sus uv
  const cuad = (k, P, uv, color) => {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P.flat(), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute((uv || [[0, 0], [1, 0], [1, 1], [0, 1]]).flat(), 2)); g.setIndex([0, 1, 2, 0, 2, 3]); g.computeVertexNormals(); mete(k, g, null, color);
  };
  // superficie entre filas de puntos: filas[i][j] = [x, alto, z]; uv(i, j)
  const piel = (k, filas, uv, color, alReves) => {
    const g = new THREE.BufferGeometry(), p = [], t = [], ix = [], n = filas[0].length; filas.forEach((F, i) => F.forEach((q, j) => { p.push(...q); t.push(...(uv ? uv(i, j, q) : [i, j])); }));
    for (let i = 0; i < filas.length - 1; i++) for (let j = 0; j < n - 1; j++) { const a = i * n + j, b = a + n; if (alReves) ix.push(a, b, a + 1, b, b + 1, a + 1); else ix.push(a, a + 1, b, b, a + 1, b + 1); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(t, 2)); g.setIndex(ix); g.computeVertexNormals(); mete(k, g, null, color);
  };
  // funde lo apuntado en una malla por material dentro de «padre»
  const cierra = (padre = grupo, pref = '') => {
    const sale = {};
    for (const k in L) {
      const q = L[k].q; let n = 0; for (const x of q) n += x.geo.index ? x.geo.index.count : x.geo.attributes.position.count;
      const P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2), C = new Float32Array(n * 3).fill(1), v = new THREE.Vector3(), nm = new THREE.Matrix3(); let i = 0;
      for (const x of q) {
        const a = x.geo.attributes, ix = x.geo.index, c = ix ? ix.count : a.position.count; nm.getNormalMatrix(x.m);
        for (let j = 0; j < c; j++, i++) {
          const w = ix ? ix.getX(j) : j; v.fromBufferAttribute(a.position, w).applyMatrix4(x.m); P[i * 3] = v.x; P[i * 3 + 1] = v.y; P[i * 3 + 2] = v.z;
          v.fromBufferAttribute(a.normal, w).applyMatrix3(nm).normalize(); N[i * 3] = v.x; N[i * 3 + 1] = v.y; N[i * 3 + 2] = v.z; if (a.uv) { U[i * 2] = a.uv.getX(w); U[i * 2 + 1] = a.uv.getY(w); }
          if (x.color) { C[i * 3] = x.color.r; C[i * 3 + 1] = x.color.g; C[i * 3 + 2] = x.color.b; }
        }
        x.geo.dispose();
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.computeBoundingSphere(); geos.push(g);
      const m = new THREE.Mesh(g, mats[k]); m.name = pref + k; m.castShadow = L[k].sombra && !mats[k].transparent && !mats[k].polygonOffset; m.receiveShadow = true; padre.add(m); sale[k] = m; delete L[k];
    }
    return sale;
  };
  const lienzo = (an, al, dibuja) => {      // textura pintada; en Node, sin documento, queda lisa
    if (typeof document === 'undefined') return null;
    const c = document.createElement('canvas'); c.width = an; c.height = al; dibuja(c.getContext('2d'), an, al);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; texs.push(t); return t;
  };
  // Placa de señal en su poste. s: { x, z: sitio en el grupo; y: altura del suelo; giro: hacia dónde mira (0 = hacia +z); placas: [{ tipo, texto }] de arriba abajo }
  const placa = (padre, s) => {
    const G = new THREE.Group(); G.position.set(s.x, s.y || 0, s.z); G.rotation.y = s.giro || 0; const gal = mat('galvanizado', () => std(0x9aa0a4, { roughness: 0.42, metalness: 0.75 })); let techo = s.alto ?? 0;
    const T = s.placas.map(p => ({ ...p, ...(MEDIDA[p.tipo] || (CAT[p.tipo] && { w: CAT[p.tipo][0] / 1000, h: CAT[p.tipo][1] / 1000 })) })), total = T.reduce((m, p) => m + p.h, 0) + 0.04 * (T.length - 1); if (!techo) techo = (T[0].bajo ?? 1.8) + total;
    let y = techo;
    for (const p of T) {
      const cl = p.tipo + '|' + (p.texto || ''), t = lienzo(Math.round(512 * Math.min(1, p.w / p.h)), Math.round(512 * Math.min(1, p.h / p.w)), (c, w, h) => { c.scale(w / p.w, h / p.h); DIBUJOS[p.tipo]?.(c, p.w, p.h, p.texto); });
      if (t && CAT[p.tipo] && !mats[cl]) prepara([p.tipo]).then(() => { const x = t.image.getContext('2d'), { width: w, height: h } = t.image; x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, w, h); if (dibuja(x, p.tipo, 0, 0, w, h, { texto: p.texto })) t.needsUpdate = true; else DIBUJOS[p.tipo]?.(x, w, h, p.texto); }).catch(() => {});      // el dibujo oficial, en cuanto llega (senales.js)
      const m = mats[cl] ||= std(0xffffff, { map: t, alphaTest: 0.5, roughness: 0.45, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: p.luz ? 0.55 : 0.04 }), g = new THREE.PlaneGeometry(p.w, p.h); geos.push(g);
      const a = new THREE.Mesh(g, m); a.position.set(0, y - p.h / 2, 0.045); a.castShadow = false; a.receiveShadow = true; a.name = 'placa:' + p.tipo; G.add(a);
      const d = mats[cl + '|dorso'] ||= std(0x8b9196, { map: null, alphaMap: null, roughness: 0.5, metalness: 0.6 }); { const q = new THREE.Mesh(p.forma ? forma(p) : g, d); if (!p.forma) q.scale.set(0.985, 0.985, 1); q.position.set(0, y - p.h / 2, 0.035); q.rotation.y = Math.PI; q.castShadow = true; q.name = 'placa-dorso'; G.add(q); }
      y -= p.h + 0.04;
    }
    if (!s.sinPoste) { const g = new THREE.CylinderGeometry(0.035, 0.035, techo + 0.35, 12); geos.push(g); const q = new THREE.Mesh(g, gal); q.position.set(0, (techo - 0.35) / 2, 0); q.castShadow = true; q.name = 'poste-senal'; G.add(q); }
    (padre || grupo).add(G); return G;
  };
  const forma = p => { const f = new THREE.Shape(p.forma.map(([x, y]) => new THREE.Vector2(-(x - p.w / 2), p.h / 2 - y))), g = new THREE.ShapeGeometry(f); geos.push(g); return g; };
  const libera = () => { grupo.removeFromParent(); for (const g of geos) g.dispose(); setTimeout(() => { for (const k in mats) mats[k].dispose(); for (const t of texs) t.dispose(); }, 6000); };      // los materiales, un poco después: puede que three aún los esté preparando (compileAsync no perdona que desaparezcan)
  return { mat, mats, std, textura, mete, caja, tubo, cuad, piel, cierra, lienzo, placa, libera, geos, texs };
}

// ---------- Señales (en metros, con el origen arriba a la izquierda) ----------
// w, h: tamaño de la placa; bajo: a qué altura va el borde de abajo; forma: contorno del dorso cuando no es un rectángulo.
const TRI = 1.35, ALT = TRI * 0.8660254, triF = [[0.06, ALT], [TRI - 0.06, ALT], [TRI - 0.02, ALT - 0.09], [TRI / 2 + 0.05, 0.03], [TRI / 2 - 0.05, 0.03], [0.02, ALT - 0.09]];
const ASPA = [[0.524, 0.205], [0.922, 0], [1.048, 0.05], [1.015, 0.16], [0.7, 0.315], [1.015, 0.47], [1.048, 0.58], [0.922, 0.63], [0.524, 0.425], [0.126, 0.63], [0, 0.58], [0.033, 0.47], [0.348, 0.315], [0.033, 0.16], [0, 0.05], [0.126, 0]];
export const MEDIDA = {
  'P-7': { w: TRI, h: ALT, forma: triF }, 'P-8': { w: TRI, h: ALT, forma: triF }, 'P-11': { w: 1.048, h: 0.63, bajo: 1.9, forma: ASPA },
  'P-9a': { w: 0.2, h: 0.95, bajo: 0.25 }, 'P-9b': { w: 0.2, h: 0.95, bajo: 0.25 }, 'P-9c': { w: 0.2, h: 0.95, bajo: 0.25 }, 'P-10a': { w: 0.2, h: 0.95, bajo: 0.25 }, 'P-10b': { w: 0.2, h: 0.95, bajo: 0.25 }, 'P-10c': { w: 0.2, h: 0.95, bajo: 0.25 },
  'S-5': { w: 0.9, h: 1.35 }, 'S-980': { w: 0.6, h: 0.6, luz: true, bajo: 2.2 }, 'S-970': { w: 0.9, h: 0.6, luz: true, bajo: 2.2 }, 'R-101': { w: 0.6, h: 0.6, forma: Array.from({ length: 24 }, (_, i) => [0.3 + 0.3 * Math.cos(i * Math.PI / 12), 0.3 - 0.3 * Math.sin(i * Math.PI / 12)]) }, 'R-301': { w: 0.6, h: 0.6, forma: Array.from({ length: 24 }, (_, i) => [0.3 + 0.3 * Math.cos(i * Math.PI / 12), 0.3 - 0.3 * Math.sin(i * Math.PI / 12)]) }, 'S-880-excepto-ciclos': { w: 0.6, h: 0.42 },
  'S-13': { w: 0.9, h: 0.9 }, 'S-28': { w: 1.35, h: 0.9 }, 'S-47': { w: 0.9, h: 0.9 },
};
const poli = (c, P, color) => { c.fillStyle = color; c.beginPath(); P.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fill(); };
const redondeado = (c, x, y, w, h, r, color) => { c.fillStyle = color; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
// Triángulo de peligro: lado de 1,35 m, esquinas de 7 cm de radio y banda roja de 10,5 cm (lámina acotada de P-7 y P-8). dentro(c, X, Y): el
// símbolo, con X desde el centro y Y desde la base hacia arriba.
function peligro(c, w, h, dentro) {
  const T = (m, r, color) => { const a = m * 2 * Math.cos(Math.PI / 6), P = [[a, h - m], [w - a, h - m], [w / 2, m * 2]]; c.fillStyle = color; c.beginPath(); c.moveTo((P[0][0] + P[1][0]) / 2, P[0][1]); for (let i = 0; i < 3; i++) c.arcTo(...P[(i + 1) % 3], ...P[(i + 2) % 3], r); c.closePath(); c.fill(); };
  T(0, 0.07, ROJO); T(0.105, 0.004, '#fbfbf8');
  const X = x => w / 2 + x, Y = y => h - y; dentro(X, Y);
}
const DIBUJOS = {
  // valla: tres estacas de 75 mm con punta, 52 mm entre ellas y dos travesaños de 67 mm; en total 449 × 400 mm, a 160 mm de la base
  'P-7': (c, w, h) => peligro(c, w, h, (X, Y) => {
    for (const x of [-0.127, 0, 0.127]) poli(c, [[X(x - 0.0375), Y(0.16)], [X(x + 0.0375), Y(0.16)], [X(x + 0.0375), Y(0.523)], [X(x), Y(0.56)], [X(x - 0.0375), Y(0.523)]], NEGRO);
    for (const y of [0.2, 0.432]) poli(c, [[X(-0.2245), Y(y)], [X(0.2245), Y(y)], [X(0.2245), Y(y + 0.067)], [X(-0.2245), Y(y + 0.067)]], NEGRO);
  }),
  // tren de frente sobre la vía: 361 × 470 mm, a 160 mm de la base
  'P-8': (c, w, h) => peligro(c, w, h, (X, Y) => {
    c.fillStyle = NEGRO; c.beginPath(); c.arc(X(0), Y(0.585), 0.046, 0, 7); c.fill(); redondeado(c, X(-0.147), Y(0.595), 0.294, 0.325, 0.045, NEGRO); poli(c, [[X(-0.1), Y(0.29)], [X(0.1), Y(0.29)], [X(0.075), Y(0.243)], [X(-0.075), Y(0.243)]], NEGRO);
    redondeado(c, X(-0.118), Y(0.52), 0.236, 0.1, 0.022, '#fbfbf8'); c.fillStyle = '#fbfbf8'; for (const [x, y, r] of [[-0.085, 0.328, 0.029], [0.085, 0.328, 0.029], [0, 0.585, 0.029]]) { c.beginPath(); c.arc(X(x), Y(y), r, 0, 7); c.fill(); }
    for (const s of [-1, 1]) poli(c, [[X(s * 0.085), Y(0.272)], [X(s * 0.12), Y(0.272)], [X(s * 0.181), Y(0.16)], [X(s * 0.137), Y(0.16)]], NEGRO); poli(c, [[X(-0.181), Y(0.22)], [X(0.181), Y(0.22)], [X(0.181), Y(0.198)], [X(-0.181), Y(0.198)]], NEGRO);
  }),
  // aspa: brazos de 195 mm de ancho con borde rojo de 50 mm; 1.048 × 630 mm
  'P-11': (c) => {
    poli(c, ASPA, ROJO); const brazo = (x0, y0, x1, y1) => { const d = Math.hypot(x1 - x0, y1 - y0), u = [(x1 - x0) / d, (y1 - y0) / d], n = [-u[1], u[0]], a = 0.0475; poli(c, [[x0 + n[0] * a, y0 + n[1] * a], [x1 + n[0] * a, y1 + n[1] * a], [x1 - n[0] * a, y1 - n[1] * a], [x0 - n[0] * a, y0 - n[1] * a]], '#fbfbf8'); };
    brazo(0.075, 0.09, 0.973, 0.54); brazo(0.075, 0.54, 0.973, 0.09);
  },
  'S-5': (c, w, h) => {      // túnel: 900 × 1.350 mm, cuadro blanco de 600 mm y arco de dovelas de 440 × 385 mm
    redondeado(c, 0, 0, w, h, 0.05, '#fbfbf8'); redondeado(c, 0.022, 0.022, w - 0.044, h - 0.044, 0.035, AZUL); c.fillStyle = '#fbfbf8'; c.fillRect(0.15, 0.15, 0.6, 0.6);
    const x0 = 0.23, y1 = 0.665, cx = 0.45, L = 0.009; c.strokeStyle = NEGRO; c.lineWidth = L; c.lineJoin = 'miter';
    c.beginPath(); c.moveTo(x0, y1); c.lineTo(x0, 0.405); c.lineTo(0.335, 0.28); c.lineTo(0.565, 0.28); c.lineTo(0.67, 0.405); c.lineTo(0.67, y1); c.closePath(); c.stroke();
    for (const s of [-1, 1]) { for (const y of [0.485, 0.545, 0.605]) { c.beginPath(); c.moveTo(cx + s * 0.12, y); c.lineTo(cx + s * 0.22, y); c.stroke(); } for (const [a, X, Y] of [[0.3, 0.22, 0.405], [0.75, 0.165, 0.34], [1.05, 0.115, 0.28], [1.4, 0.03, 0.28]]) { c.beginPath(); c.moveTo(cx + s * 0.12 * Math.cos(a), 0.485 - 0.12 * Math.sin(a)); c.lineTo(cx + s * X, Y); c.stroke(); } }
    c.fillStyle = NEGRO; c.beginPath(); c.moveTo(cx - 0.12, y1); c.lineTo(cx - 0.12, 0.485); c.arc(cx, 0.485, 0.12, Math.PI, 0); c.lineTo(cx + 0.12, y1); c.closePath(); c.fill();
  },
  'S-980': (c, w, h) => {      // salida de emergencia: figura que corre hacia una puerta, en blanco sobre verde
    redondeado(c, 0, 0, w, h, 0.04, '#fbfbf8'); redondeado(c, 0.014, 0.014, w - 0.028, h - 0.028, 0.03, VERDE); c.fillStyle = '#fbfbf8'; c.fillRect(0.4, 0.1, 0.11, 0.4);
    c.strokeStyle = '#fbfbf8'; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); c.arc(0.275, 0.125, 0.036, 0, 7); c.fill(); const t = (a, l) => { c.lineWidth = l; c.beginPath(); a.forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p))); c.stroke(); };
    t([[0.245, 0.2], [0.215, 0.31]], 0.072); t([[0.225, 0.32], [0.285, 0.38], [0.265, 0.485]], 0.04); t([[0.205, 0.32], [0.175, 0.415], [0.09, 0.43]], 0.04); t([[0.255, 0.19], [0.31, 0.255], [0.365, 0.235]], 0.028); t([[0.225, 0.185], [0.15, 0.205], [0.12, 0.275]], 0.028);
  },
  'S-970': (c, w, h) => {      // teléfono de emergencia y extintor
    redondeado(c, 0, 0, w, h, 0.03, '#fbfbf8'); redondeado(c, 0.012, 0.012, w - 0.024, h - 0.024, 0.025, AZUL); c.fillStyle = '#fbfbf8'; c.fillRect(0.06, 0.06, w - 0.12, h - 0.12);
    redondeado(c, 0.2, 0.22, 0.12, 0.29, 0.03, ROJO); c.fillStyle = ROJO; c.fillRect(0.235, 0.14, 0.05, 0.09); c.fillRect(0.185, 0.13, 0.14, 0.025); c.strokeStyle = ROJO; c.lineWidth = 0.018; c.beginPath(); c.moveTo(0.24, 0.165); c.quadraticCurveTo(0.165, 0.18, 0.165, 0.3); c.stroke();
    c.strokeStyle = NEGRO; c.lineCap = 'round'; c.lineWidth = 0.05; c.beginPath(); c.moveTo(0.5, 0.17); c.quadraticCurveTo(0.7, 0.17, 0.74, 0.37); c.stroke(); c.lineWidth = 0.095; for (const [a, b] of [[[0.49, 0.165], [0.5, 0.21]], [[0.71, 0.38], [0.755, 0.37]]]) { c.beginPath(); c.moveTo(...a); c.lineTo(...b); c.stroke(); }
    c.fillStyle = NEGRO; c.font = '700 0.095px Arial'; c.textBaseline = 'alphabetic'; c.fillText('S.O.S.', 0.4, 0.5);
  },
  // Las tres siguientes, con las figuras repasadas sobre su lámina: X e Y pasan de los puntos de la lámina a metros
  'S-13': (c, w, h) => {
    redondeado(c, 0, 0, w, h, 0.05, '#fbfbf8'); redondeado(c, 0.022, 0.022, w - 0.044, h - 0.044, 0.035, AZUL); const e = 0.9 / 338, q = P => P.map(([x, y]) => [(x - 234) * e, (y - 418) * e]);
    poli(c, q([[403, 426], [564, 707], [242, 707]]), '#fbfbf8'); for (let k = 0; k < 8; k++) { const x = 270 + k * 34.2, i = (403 - x - 14) * 0.13; if (k !== 3 && k !== 4) poli(c, q([[x, 697], [x + 24, 697], [x + 24 + i + 2, 639], [x + 4 + i + 2, 639]]), NEGRO); }
    c.fillStyle = NEGRO; c.beginPath(); c.arc((398 - 234) * e, (496 - 418) * e, 18.5 * e, 0, 7); c.fill(); c.strokeStyle = '#fbfbf8'; c.lineJoin = 'round'; c.lineWidth = 9 * e;
    const F = q([[386, 522], [408, 514], [420, 518], [453, 550], [452, 583], [446, 588], [439, 586], [440, 557], [421, 546], [419, 604], [436, 640], [455, 669], [451, 684], [442, 682], [420, 650], [402, 612], [385, 640], [377, 683], [368, 687], [353, 684], [364, 640], [386, 590], [385, 548], [350, 589], [340, 590], [345, 580]]);
    c.beginPath(); F.forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p))); c.closePath(); c.stroke(); poli(c, F, NEGRO);
  },
  'S-28': (c, w, h) => {
    redondeado(c, 0, 0, w, h, 0.05, '#fbfbf8'); redondeado(c, 0.022, 0.022, w - 0.044, h - 0.044, 0.035, AZUL); const e = 1.35 / 697, B = '#fbfbf8', q = P => P.map(([x, y]) => [(x - 227) * e, (y - 593) * e]), po = (P, col = B) => poli(c, q(P), col), ci = (x, y, r, col = B) => { c.fillStyle = col; c.beginPath(); c.arc((x - 227) * e, (y - 593) * e, r * e, 0, 7); c.fill(); };
    ci(345, 710, 28.5); po([[299, 762], [310, 746], [330, 740], [350, 745], [364, 762], [366, 775], [363, 804], [419, 832], [410, 848], [390, 856], [372, 852], [360, 840], [360, 1017], [340, 1017], [329, 1004], [327, 990], [327, 911], [267, 1000], [256, 984], [255, 965], [262, 948], [299, 893], [298, 828], [270, 872], [254, 860], [250, 842], [255, 829]]);
    po([[475, 639], [580, 639], [600, 678], [607, 684], [607, 729], [598, 737], [598, 764], [571, 764], [571, 737], [487, 737], [487, 765], [458, 765], [458, 737], [450, 729], [450, 684], [462, 677]]); po([[487, 654], [570, 654], [583, 678], [476, 678]], AZUL); ci(473, 703, 7, AZUL); ci(585, 704, 7, AZUL);
    po([[749, 636], [770, 636], [770, 648], [792, 631], [901, 706], [859, 705], [859, 843], [723, 843], [723, 701], [680, 701], [749, 657]]); po([[738, 697], [792, 654], [844, 699], [844, 819], [811, 819], [811, 764], [771, 764], [771, 821], [738, 821]], AZUL); po([[749, 699], [785, 699], [785, 745], [749, 745]]); po([[795, 699], [831, 699], [831, 745], [795, 745]]);
    po([[645, 753], [669, 753], [677, 789], [697, 830], [730, 871], [868, 967], [858, 993], [711, 892], [677, 855], [653, 807], [645, 772]]);
    ci(613, 871, 20.5); ci(492, 997, 20); po([[595, 893], [645, 890], [657, 896], [677, 928], [670, 937], [659, 935], [641, 914], [637, 916], [651, 953], [675, 953], [687, 960], [694, 971], [640, 978], [629, 966], [619, 966], [619, 1010], [608, 1020], [597, 1012], [597, 928], [577, 944], [554, 940], [554, 933]]);
  },
  'S-47': (c, w, h) => {
    redondeado(c, 0, 0, w, h, 0.05, '#fbfbf8'); redondeado(c, 0.022, 0.022, w - 0.044, h - 0.044, 0.035, AZUL); const e = 0.9 / 465, B = '#fbfbf8', X = x => (x - 348) * e, Y = y => (y - 575) * e, po = (P, col = B) => poli(c, P.map(([x, y]) => [X(x), Y(y)]), col), ci = (x, y, r, col = B) => { c.fillStyle = col; c.beginPath(); c.arc(X(x), Y(y), r * e, 0, 7); c.fill(); };
    const li = (P, l, col = B) => { c.strokeStyle = col; c.lineWidth = l * e; c.lineCap = c.lineJoin = 'round'; c.beginPath(); P.forEach(([x, y], i) => (i ? c.lineTo(X(x), Y(y)) : c.moveTo(X(x), Y(y)))); c.stroke(); }, ro = (x, y, r, l) => { c.strokeStyle = B; c.lineWidth = l * e; c.beginPath(); c.arc(X(x), Y(y), r * e, 0, 7); c.stroke(); };
    po([[433, 627], [518, 627], [526, 650], [534, 653], [537, 660], [537, 690], [529, 693], [529, 714], [509, 714], [509, 693], [441, 693], [441, 714], [421, 714], [421, 693], [413, 690], [413, 660], [416, 653], [424, 650]]); po([[436, 632], [515, 632], [521, 649], [429, 649]], AZUL); ci(431, 671, 7.5, AZUL); ci(519, 671, 7.5, AZUL);
    ro(618, 742, 28.5, 6); ro(736, 742, 28.5, 6); li([[618, 742], [643, 703], [712, 700], [736, 742], [688, 742], [645, 705]], 6); li([[688, 742], [716, 690]], 6); li([[650, 678], [646, 692]], 7); li([[708, 690], [724, 686]], 9); ci(696, 619, 11); li([[703, 640], [709, 672]], 23); li([[698, 640], [679, 665], [661, 677]], 10); li([[706, 680], [678, 690], [690, 730]], 14);
    ci(426, 779, 21); po([[381, 845], [388, 825], [408, 808], [428, 804], [448, 808], [470, 825], [472, 840], [487, 888], [477, 895], [470, 886], [459, 845], [451, 842], [451, 1000], [441, 1009], [431, 1000], [431, 899], [423, 899], [423, 988], [413, 995], [403, 988], [403, 840], [397, 842], [396, 898], [388, 905], [380, 898]]);
    ci(519, 898, 14); li([[482, 899], [514, 926]], 9); li([[534, 922], [556, 951]], 9); po([[511, 917], [534, 917], [545, 968], [508, 968]]); li([[516, 968], [510, 1002]], 11); li([[531, 968], [534, 996]], 11);
    ci(688, 907, 102, ROJO); ci(688, 907, 75); c.fillStyle = NEGRO; c.font = `700 ${88 * e}px Arial`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('20', X(688), Y(911)); c.textAlign = 'left'; c.textBaseline = 'alphabetic';
  },
  'R-301': (c, w, h, texto) => { for (const [q, col] of [[0.3, '#fbfbf8'], [0.292, ROJO], [0.235, '#fbfbf8']]) { c.fillStyle = col; c.beginPath(); c.arc(0.3, 0.3, q, 0, 7); c.fill(); } c.fillStyle = NEGRO; c.font = `700 ${String(texto).length > 2 ? 0.2 : 0.27}px Arial`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(texto, 0.3, 0.312); c.textAlign = 'left'; c.textBaseline = 'alphabetic'; },
  'R-101': (c, w, h) => { c.fillStyle = '#fbfbf8'; c.beginPath(); c.arc(0.3, 0.3, 0.3, 0, 7); c.fill(); c.fillStyle = ROJO; c.beginPath(); c.arc(0.3, 0.3, 0.288, 0, 7); c.fill(); c.fillStyle = '#fbfbf8'; c.fillRect(0.075, 0.25, 0.45, 0.1); },
  'S-880-excepto-ciclos': (c, w, h) => {
    redondeado(c, 0, 0, w, h, 0.03, NEGRO); redondeado(c, 0.01, 0.01, w - 0.02, h - 0.02, 0.022, '#fbfbf8'); c.fillStyle = NEGRO; c.font = '700 0.09px Arial'; c.textAlign = 'center'; c.fillText('EXCEPTO', w / 2, 0.115); c.textAlign = 'left';
    c.strokeStyle = NEGRO; c.lineWidth = 0.014; for (const x of [0.2, 0.4]) { c.beginPath(); c.arc(x, 0.31, 0.065, 0, 7); c.stroke(); }
    c.beginPath(); c.moveTo(0.2, 0.31); c.lineTo(0.245, 0.215); c.lineTo(0.355, 0.215); c.lineTo(0.29, 0.31); c.lineTo(0.2, 0.31); c.moveTo(0.29, 0.31); c.lineTo(0.238, 0.19); c.moveTo(0.215, 0.19); c.lineTo(0.262, 0.19); c.moveTo(0.4, 0.31); c.lineTo(0.35, 0.18); c.lineTo(0.385, 0.17); c.stroke();
  },
};
for (const [k, n, s] of [['P-9a', 3, 1], ['P-9b', 2, 1], ['P-9c', 1, 1], ['P-10a', 3, -1], ['P-10b', 2, -1], ['P-10c', 1, -1]]) DIBUJOS[k] = (c, w, h) => {      // baliza de 200 × 950 mm: franjas de 80 mm a 30 grados
  redondeado(c, 0, 0, w, h, 0.025, '#fbfbf8'); const t = Math.tan(Math.PI / 6) * w, X = x => (s > 0 ? x : w - x); for (let i = 0; i < n; i++) { const y = 0.08 + i * 0.16; poli(c, [[X(w), y], [X(w), y + 0.08], [X(0), y + 0.08 + t], [X(0), y + t]], ROJO); }
};

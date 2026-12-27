// suelo.js — suelo y entorno de la glorieta para la línea autoescuela: asfalto, marcas viales, bordillos, isletas,
// señales, farolas, terreno, árboles, setos, barreras y edificios lejanos.
// Glorieta española: se circula por la derecha y el anillo gira en sentido contrario a las agujas del reloj.
//
// Plano de sim.js: x al este, y al norte. En three: (x, alto, −y).
// «Marco del brazo»: a = distancia al centro a lo largo del eje del brazo; b = hacia la izquierda de quien sale
// (los carriles de entrada están en b > 0 y los de salida en b < 0).
//
// La forma de las bocas sale de los propios recorridos de creaRuta: si sim.js cambia, el asfalto cambia con él.
//
// También hace el suelo de un cruce de dos calles (en cruz o en T; g = geomDe(esc) con g.tipo === 'cruce'): los bordes
// y lo pintado salen de ./suelo_cruce.js, y aquí cambia lo justo (aceras en vez de isletas, R-1 / R-2, semáforos).
//
// Cómo está hecho el suelo:
//  · El asfalto es una malla con una textura de detalle que se repite (color + relieve + rugosidad, Poly Haven, CC0).
//    Las marcas viales NO son una imagen de color: son una «máscara» de un solo canal (blanco = pintura) que el
//    sombreador mezcla con el asfalto y afila al acercarse, así los bordes salen limpios desde el asiento del conductor.
//  · Otra textura («desgaste») oscurece las rodadas, pinta parches, juntas y grietas selladas.
//  · Las texturas se cargan de ./texturas/ después de devolver el suelo: mientras llegan, todo se ve con colores lisos.
//  · Los árboles cercanos son mallas con hojas en tarjetas; los lejanos, carteles con la foto de esos mismos árboles
//    sacada al arrancar (render a textura).
import * as THREE from 'three';
import { creaRuta } from './sim.js?v=f2082f04b9';
import { calculaCruce, pintaCruce, pintaDesgasteCruce, ACERA } from './suelo_cruce.js?v=f2082f04b9';
import { texturaDetalle, GLSL_DETALLE, lienzoBordillo } from './materiales_suelo.js?v=f2082f04b9';
import { planCiudad, montaCiudad } from './ciudad.js?v=f2082f04b9';

const TAU = Math.PI * 2, RAD = Math.PI / 180;
const LIENZO = 2048;        // lado del lienzo «plano» de depuración (userData.lienzo)
const ARCEN = 0.5;          // asfalto por fuera de la línea de borde
const SEMI = 0.1;           // del borde del carril al eje de la línea de borde (queda pintada por dentro)
const PERIODO = 30;         // en los brazos todo lo pintado se repite cada 30 m (múltiplo de 7,5 y de 2,5)
const TRAZO = [2, 5.5];     // discontinua entre carriles de los brazos (trazo, vano)
const TRAZO_ANILLO = [2, 3.5];
const ALTO_ISLETA = 0.15;
const BORD_AN = 0.25, BORD_AL = 0.14, BERMA = 1.2, FUERA = BORD_AN + BERMA;   // bordillo y berma por fuera del asfalto
const TERRENO = 1250;       // hasta dónde llegan las lomas (m desde el centro); más allá, una falda llana hasta 3200 m
const CAMPO = 2600;         // lado que cubre el mapa de parcelas
const COL = {
  hierba: [84, 120, 56], asfalto: [60, 62, 66], marca: 'rgba(236,236,230,0.94)',
  bordillo: '#a5a59d', tierra: '#7d7f78',
};
const DIR = new URL('./texturas/', import.meta.url).href;

// ---------- utilidades ----------
function azar(semilla) { // generador con semilla: el suelo sale siempre igual
  let t = semilla >>> 0;
  return () => { t += 0x6D2B79F5; let r = Math.imul(t ^ (t >>> 15), 1 | t); r ^= r + Math.imul(r ^ (r >>> 7), 61 | r); return ((r ^ (r >>> 14)) >>> 0) / 4294967296; };
}
const gira = (p, q) => { q = ((q % 4) + 4) % 4; return q === 0 ? [p[0], p[1]] : q === 1 ? [-p[1], p[0]] : q === 2 ? [-p[0], -p[1]] : [p[1], -p[0]]; };
const suave = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
const lienzoNuevo = (an, al) => { const c = document.createElement('canvas'); c.width = an; c.height = al; return c; };
const pausa = () => new Promise(r => setTimeout(r, 0));
function arcoPts(cx, cy, r, a0, a1, paso = 0.2) {
  const n = Math.max(2, Math.ceil(Math.abs(a1 - a0) * r / paso)), o = [];
  for (let i = 0; i <= n; i++) { const t = a0 + (a1 - a0) * i / n; o.push([cx + r * Math.cos(t), cy + r * Math.sin(t)]); }
  return o;
}
// b de una lista de puntos [a, b] (con a siempre creciente o siempre decreciente) en la estación a
function bEn(pts, a) {
  for (let i = 1; i < pts.length; i++) {
    const a0 = pts[i - 1][0], a1 = pts[i][0];
    if ((a - a0) * (a - a1) <= 0 && a0 !== a1) return pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * (a - a0) / (a1 - a0);
  }
  return Math.abs(a - pts[0][0]) < Math.abs(a - pts[pts.length - 1][0]) ? pts[0][1] : pts[pts.length - 1][1];
}
// ruido de valor que casa por los bordes; valores en [0, 1]
function ruido(n, celdas, rng) {
  const v = new Float32Array(celdas * celdas); for (let i = 0; i < v.length; i++) v[i] = rng();
  const o = new Float32Array(n * n), k = celdas / n, s = t => t * t * (3 - 2 * t);
  for (let y = 0; y < n; y++) {
    const fy = y * k, y0 = Math.floor(fy), ty = s(fy - y0), y1 = (y0 + 1) % celdas;
    for (let x = 0; x < n; x++) {
      const fx = x * k, x0 = Math.floor(fx), tx = s(fx - x0), x1 = (x0 + 1) % celdas;
      const a = v[y0 * celdas + x0], b = v[y0 * celdas + x1], c = v[y1 * celdas + x0], d = v[y1 * celdas + x1];
      o[y * n + x] = a + (b - a) * tx + (c - a) * ty + (a - b - c + d) * tx * ty;
    }
  }
  return o;
}
const sinRepetidos = pts => pts.filter((p, i) => !i || Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) > 1e-3);
// puntos de una línea desplazados d metros a su izquierda
const lateral = (pts, d) => pts.map((p, i) => {
  const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  return [p[0] - (b[1] - a[1]) / L * d, p[1] + (b[0] - a[0]) / L * d];
});

// ---------- acumulador de geometría (para juntar muchas piezas en una sola malla) ----------
class Acu {
  constructor(conColor) { this.pos = []; this.nor = []; this.uv = []; this.idx = []; this.col = conColor ? [] : null; this.c = [1, 1, 1]; this.uvM = null; }
  get n() { return this.pos.length / 3; }
  v(x, y, z, nx, ny, nz, u, v) { this.pos.push(x, y, z); this.nor.push(nx, ny, nz); this.uv.push(u, v); if (this.col) this.col.push(this.c[0], this.c[1], this.c[2]); return this.pos.length / 3 - 1; }
  // cuadrilátero p0-p1-p2-p3 (en orden alrededor) con normal plana; doble = también la cara de atrás
  cuad(p0, p1, p2, p3, uvs, doble) {
    const ax = p1[0] - p0[0], ay = p1[1] - p0[1], az = p1[2] - p0[2], bx = p3[0] - p0[0], by = p3[1] - p0[1], bz = p3[2] - p0[2];
    let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx; const L = Math.hypot(nx, ny, nz) || 1; nx /= L; ny /= L; nz /= L;
    const u = uvs || [[0, 0], [1, 0], [1, 1], [0, 1]], P = [p0, p1, p2, p3];
    let i0 = this.n; for (let i = 0; i < 4; i++) this.v(P[i][0], P[i][1], P[i][2], nx, ny, nz, u[i][0], u[i][1]);
    this.idx.push(i0, i0 + 1, i0 + 2, i0, i0 + 2, i0 + 3);
    if (doble) { i0 = this.n; for (let i = 0; i < 4; i++) this.v(P[i][0], P[i][1], P[i][2], -nx, -ny, -nz, u[i][0], u[i][1]); this.idx.push(i0, i0 + 2, i0 + 1, i0, i0 + 3, i0 + 2); }
  }
  // añade una geometría de three (ya colocada con la matriz m); uvDe(u, v) → [u, v] por si hay que recolocar la textura
  suma(geo, m, uvDe) {
    if (m) geo.applyMatrix4(m);
    const P = geo.attributes.position, Nn = geo.attributes.normal, U = geo.attributes.uv, i0 = this.n;
    for (let i = 0; i < P.count; i++) {
      let u = U ? U.getX(i) : 0, v = U ? U.getY(i) : 0; if (uvDe) [u, v] = uvDe(u, v);
      this.v(P.getX(i), P.getY(i), P.getZ(i), Nn.getX(i), Nn.getY(i), Nn.getZ(i), u, v);
    }
    const ix = geo.index;
    if (ix) for (let i = 0; i < ix.count; i++) this.idx.push(i0 + ix.getX(i)); else for (let i = 0; i < P.count; i++) this.idx.push(i0 + i);
    geo.dispose();
  }
  // polígono llano (puntos [x, y] del plano de sim.js) a la altura y; la textura va en metros
  poligono(pts, y = 0) {
    const v = pts.map(p => new THREE.Vector2(p[0], p[1])), caras = THREE.ShapeUtils.triangulateShape(v, []), i0 = this.n;
    for (const p of v) this.v(p.x, y, -p.y, 0, 1, 0, p.x, p.y);
    for (const [a, b, c] of caras) {
      const s = (v[b].x - v[a].x) * (v[c].y - v[a].y) - (v[b].y - v[a].y) * (v[c].x - v[a].x);
      if (s > 0) this.idx.push(i0 + a, i0 + b, i0 + c); else this.idx.push(i0 + a, i0 + c, i0 + b);   // siempre mirando hacia arriba
    }
  }
  geo() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    if (this.col) g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    if (this.uvM) g.setAttribute('uvM', new THREE.Float32BufferAttribute(this.uvM, 2));
    g.setIndex(this.idx);
    return g;
  }
}
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const ARRIBA = V3(0, 1, 0);
// cilindro (o tronco de cono) entre dos puntos, metido en el acumulador; la textura va en metros a lo largo
function cil(A, a, b, r0, r1, seg = 8, tapas = false, vueltas = 1) {
  const d = new THREE.Vector3().subVectors(b, a), L = d.length();
  const m = new THREE.Matrix4().compose(new THREE.Vector3().addVectors(a, b).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(ARRIBA, d.normalize()), V3(1, 1, 1));
  A.suma(new THREE.CylinderGeometry(r1, r0, L, seg, 1, !tapas), m, (u, v) => [u * vueltas, v * L]);
}
function caja(A, x, y, z, sx, sy, sz, giroY = 0) {
  const m = new THREE.Matrix4().makeRotationY(giroY).setPosition(x, y, z);
  A.suma(new THREE.BoxGeometry(sx, sy, sz), m);
}

// ---------- geometría de una boca (brazo 0, hacia el este; los otros tres son el mismo girado) ----------
function calcula(g) {
  const { N, w, Rout, med, nEnt, nSal, L0 } = g;
  const bE = med + nEnt * w, bS = med + nSal * w, aRecta = Rout + L0, aFin = aRecta + g.largo + 30;
  // Recorridos de entrada y de salida tal como los da sim.js, en todas las combinaciones de carriles.
  const ent = [], sal = [];
  for (let j = 0; j < nEnt; j++) for (let k = 0; k < N; k++) {
    const ru = creaRuta(g, { entra: 0, cEnt: j, anillo: k, salidas: 2, cSal: 0, desde: 4, hasta: 4, int: false });
    const n = Math.round(ru.sAn0 / ru.ds), pts = [];
    for (let i = 0; i <= n; i++) pts.push([ru.X[i], ru.Y[i]]);
    ent.push({ j, k, pts, iCeda: Math.round(ru.sCeda / ru.ds), ds: ru.ds });
  }
  for (let j = 0; j < nSal; j++) for (let k = 0; k < N; k++) {
    const ru = creaRuta(g, { entra: 2, cEnt: 0, anillo: k, salidas: 2, cSal: j, desde: 4, hasta: 4, int: false });
    const pts = [];
    for (let i = Math.round(ru.sAn1 / ru.ds); i < ru.nS; i++) pts.push([ru.X[i], ru.Y[i]]);
    sal.push({ j, k, pts });
  }
  // carril del anillo que le toca a cada carril del brazo (el de la izquierda al interior, el de la derecha al exterior)
  const natural = (j, n) => n > 1 ? Math.round(j * (N - 1) / (n - 1)) : N - 1;
  // Acuerdo (arco) entre el borde del brazo y el borde exterior del anillo: el radio más pequeño que deja
  // medio carril libre a la derecha de todos los recorridos. signo −1 = lado de la salida (se refleja b).
  const acuerdo = (b0, rutas, signo) => {
    let mejor = null;
    for (let Rf = 3; Rf <= 40; Rf += 0.5) {
      const ac2 = (Rout + Rf) ** 2 - (b0 + Rf) ** 2; if (ac2 <= 0) break;
      const ac = Math.sqrt(ac2), th = Math.atan2(b0 + Rf, ac);
      if (mejor && (ac > aRecta || th > 43 * RAD)) break;
      let hol = 1e9;
      for (const r of rutas) for (const p of r.pts) {
        const a = p[0], b = p[1] * signo;
        hol = Math.min(hol, a >= ac ? b0 - b : Math.hypot(a - ac, b - (b0 + Rf)) - Rf);
      }
      mejor = { Rf, ac, th, hol };
      if (hol >= w / 2 - 0.1) break;
    }
    return mejor;
  };
  const E = acuerdo(bE, ent, 1), S = acuerdo(bS, sal, -1);
  // Bordes del lado de la entrada y del de la salida; d > 0 hacia dentro de la calzada, d < 0 hacia fuera.
  const bordeEnt = d => [[aFin, bE - d], [E.ac, bE - d], ...arcoPts(E.ac, bE + E.Rf, E.Rf + d, -Math.PI / 2, -Math.PI + E.th)];
  const bordeSal = d => [...arcoPts(S.ac, -(bS + S.Rf), S.Rf + d, Math.PI - S.th, Math.PI / 2), [S.ac, -(bS - d)], [aFin, -(bS - d)]];
  // cadena de borde de un cuadrante: entrada del brazo q, arco del anillo y salida del brazo q+1
  const cadena = (q, d) => [
    ...bordeEnt(d).map(p => gira(p, q)),
    ...arcoPts(0, 0, Rout - d, q * Math.PI / 2 + E.th, (q + 1) * Math.PI / 2 - S.th),
    ...bordeSal(d).map(p => gira(p, q + 1)),
  ];
  // isleta separadora: línea que la rodea (cebreado dentro) y bulto levantado, más ancho junto a la glorieta
  const m = med - SEMI, aMorro = Rout + 0.75, rc = Math.min(0.8, m - 0.05);
  const contornoMediana = [[aFin, m], [aMorro + rc, m], ...arcoPts(aMorro + rc, m - rc, rc, Math.PI / 2, Math.PI, 0.1),
    ...arcoPts(aMorro + rc, -(m - rc), rc, Math.PI, Math.PI * 1.5, 0.1), [aFin, -m]];
  const hw = Math.max(0.4, med - 0.3), a0 = aMorro + 0.25, a1 = aRecta - 1, a2 = aRecta + 16, hp = Math.min(0.3, hw), r2 = Math.min(0.5, hw - 0.05);
  const isleta = [[a2, hp], [a1, hw], [a0 + r2, hw], ...arcoPts(a0 + r2, hw - r2, r2, Math.PI / 2, Math.PI, 0.1).slice(1),
    ...arcoPts(a0 + r2, -(hw - r2), r2, Math.PI, Math.PI * 1.5, 0.1), [a1, -hw], [a2, -hp],
    ...arcoPts(a2, 0, hp, -Math.PI / 2, Math.PI / 2, 0.1).slice(1, -1)];
  return { bE, bS, aRecta, aFin, ent, sal, natural, E, S, bordeEnt, bordeSal, cadena, m, aMorro, contornoMediana, isleta, aIsleta: a2 };
}

// ---------- lo pintado en el suelo ----------
// Dibuja en ctx el trozo de suelo cuyo origen (centro de la glorieta) cae en el píxel (ox, oy), a ppm píxeles por metro.
// plano = true: todo con colores lisos (hierba, asfalto, marcas, isletas): es el lienzo de depuración.
// plano = false: solo las marcas viales, en blanco sobre negro: es la máscara que usa el sombreador del asfalto.
// La posición y la forma de las marcas es contenido docente revisado: no se toca.
function pinta(ctx, g, B, lado, ppm, ox, oy, plano) {
  const { N, w, R0, Rout, med, nEnt, nSal } = g;
  const camino = (pts, cierra) => {
    const c = new Path2D();
    for (let i = 0; i < pts.length; i++) { const X = ox + pts[i][0] * ppm, Y = oy - pts[i][1] * ppm; i ? c.lineTo(X, Y) : c.moveTo(X, Y); }
    if (cierra) c.closePath();
    return c;
  };
  const linea = (pts, ancho, trazo, cierra) => {
    ctx.lineWidth = ancho * ppm; ctx.setLineDash(trazo ? trazo.map(v => v * ppm) : []); ctx.stroke(camino(pts, cierra));
  };
  const relleno = (pts, estilo) => { if (estilo) ctx.fillStyle = estilo; ctx.fill(camino(pts, true)); };
  const circulo = r => arcoPts(0, 0, r, 0, TAU, 0.15).slice(0, -1);
  const marca = plano ? COL.marca : '#fff', hierba = `rgb(${COL.hierba})`;

  ctx.setLineDash([]); ctx.lineJoin = 'round'; ctx.lineCap = 'butt';
  if (plano) {
    // 1. hierba   2. asfalto: un solo contorno (las cuatro cadenas de borde seguidas), con un filo de hormigón alrededor
    ctx.fillStyle = hierba; ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    const contorno = []; for (let q = 0; q < 4; q++) contorno.push(...B.cadena(q, -ARCEN));
    ctx.strokeStyle = COL.bordillo; linea(contorno, 0.5, null, true);
    relleno(contorno, `rgb(${COL.asfalto})`);
  } else { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height); }

  // 3. marcas viales
  ctx.strokeStyle = ctx.fillStyle = marca;
  // 3a. anillo: borde interior continuo, separación de carriles discontinua, borde exterior continuo (se abre en las bocas)
  linea(circulo(R0 + 0.28), 0.15, null, true);
  for (let k = 1; k < N; k++) linea(circulo(R0 + k * w), 0.15, TRAZO_ANILLO, true);
  for (let q = 0; q < 4; q++) linea(B.cadena(q, SEMI), 0.15);

  const yCeda = Rout + 0.25; // eje de la línea de ceda el paso (0,4 m de ancho, por fuera del borde del anillo)
  for (let q = 0; q < 4; q++) {
    const F = pts => pts.map(p => gira(p, q));
    // 3b. isleta separadora: cebreado y línea que lo rodea
    ctx.save(); ctx.clip(camino(F(B.contornoMediana), true));
    const tope = Math.min(B.aFin, lado * 0.75);
    // (empieza donde el bulto de la isleta se estrecha: junto al morro lo ocupa todo y solo asomarían picos)
    for (let a = Math.ceil((B.aRecta - 1) / 2.5) * 2.5; a < tope; a += 2.5) relleno(F([[a, -B.m], [a + 0.55, -B.m], [a + 0.55 + 1.6 * B.m, B.m], [a + 1.6 * B.m, B.m]]));
    ctx.restore();
    linea(F(B.contornoMediana), 0.15);
    // 3c. separación entre carriles de entrada: recta en el brazo y, en la boca, a media distancia de los dos recorridos
    for (let j = 1; j < nEnt; j++) {
      const A = B.ent.find(r => r.j === j - 1 && r.k === B.natural(j - 1, nEnt)).pts, C = B.ent.find(r => r.j === j && r.k === B.natural(j, nEnt)).pts;
      const pts = [[B.aFin, med + j * w]];
      for (let a = B.aRecta; a > 0; a -= 0.25) { const b = (bEn(A, a) + bEn(C, a)) / 2; if (Math.hypot(a, b) < Rout + 0.7) break; pts.push([a, b]); }
      linea(F(pts), 0.15, TRAZO);
    }
    // 3d. separación entre carriles de salida
    for (let j = 1; j < nSal; j++) {
      const A = B.sal.find(r => r.j === j - 1 && r.k === B.natural(j - 1, nSal)).pts, C = B.sal.find(r => r.j === j && r.k === B.natural(j, nSal)).pts;
      const pts = [[B.aFin, -(med + j * w)]];
      for (let a = B.aRecta; a > 0; a -= 0.25) { const b = (bEn(A, a) + bEn(C, a)) / 2; if (Math.hypot(a, b) < Rout + 0.3) break; pts.push([a, b]); }
      linea(F(pts), 0.15, TRAZO);
    }
    // 3e. línea de ceda el paso: discontinua gruesa sobre el borde del anillo, de la isleta al borde derecho
    const arcoBorde = B.bordeEnt(SEMI); let thFin = B.E.th;
    for (let i = arcoBorde.length - 1; i > 0; i--) if (Math.hypot(arcoBorde[i][0], arcoBorde[i][1]) >= Rout + 0.75) { thFin = Math.atan2(arcoBorde[i][1], arcoBorde[i][0]); break; }
    linea(F(arcoPts(0, 0, yCeda, Math.asin((med + 0.1) / yCeda), thFin, 0.1)), 0.4, [0.8, 0.4]);
    // 3f. triángulo de ceda el paso en cada carril de entrada (punta hacia quien llega) y flecha de frente más atrás
    for (let j = 0; j < nEnt; j++) {
      const r = B.ent.find(e => e.j === j && e.k === B.natural(j, nEnt));
      const pb = r.pts[Math.max(1, r.iCeda - Math.round(1.6 / r.ds))], pa = r.pts[Math.max(0, r.iCeda - Math.round(5.2 / r.ds))];
      const L = Math.hypot(pb[0] - pa[0], pb[1] - pa[1]) || 1, nx = -(pb[1] - pa[1]) / L, ny = (pb[0] - pa[0]) / L;
      ctx.lineJoin = 'miter';
      linea(F([pa, [pb[0] + nx * 0.6, pb[1] + ny * 0.6], [pb[0] - nx * 0.6, pb[1] - ny * 0.6]]), 0.2, null, true);
      ctx.lineJoin = 'round';
      const b = med + w * (j + 0.5), p = B.aRecta + 7; // punta de la flecha
      relleno(F([[p, b], [p + 1.9, b + 0.45], [p + 1.9, b + 0.09], [p + 5, b + 0.09], [p + 5, b - 0.09], [p + 1.9, b - 0.09], [p + 1.9, b - 0.45]]));
    }
    // 3g. huella de la isleta levantada (queda debajo del bulto)
    relleno(F(B.isleta), plano ? COL.tierra : '#000'); ctx.fillStyle = marca;
  }
  // 4. isleta central (queda debajo del bulto)
  if (plano) { relleno(circulo(R0), COL.bordillo); relleno(circulo(R0 - 0.3), hierba); } else relleno(circulo(R0), '#000');
}

// Desgaste del asfalto, en una imagen que cubre lo mismo que la máscara de marcas.
// Rojo = cuánto se aclara u oscurece (128 = igual); verde = rugosidad (128 = igual; menos = más liso y brillante);
// azul = cuánta pintura queda (255 = toda). En la franja que se repite a lo largo de los brazos (los últimos 30 m)
// solo hay cosas que no cambian a lo largo: rodadas y juntas longitudinales.
function pintaDesgaste(g, B, lado, S, rng) {
  const { N, w, R0, Rout, med, nEnt, nSal } = g, medio = lado / 2, libre = medio - PERIODO - 4;
  const traza = (x, k, pts, cierra) => { x.beginPath(); pts.forEach((p, i) => { const X = (medio + p[0]) * k, Y = (medio - p[1]) * k; i ? x.lineTo(X, Y) : x.moveTo(X, Y); }); if (cierra) x.closePath(); };
  // capa suave, a un cuarto de tamaño (al ampliarla queda difuminada)
  const s = S / 4, k = s / lado, c1 = lienzoNuevo(s, s), x1 = c1.getContext('2d');
  x1.fillStyle = 'rgb(128,128,255)'; x1.fillRect(0, 0, s, s); x1.lineCap = 'round'; x1.lineJoin = 'round';
  for (let i = 0; i < 90; i++) { // manchas grandes, claras y oscuras
    const X = (rng() * 2 - 1) * libre, Y = (rng() * 2 - 1) * libre, r = (2 + rng() * 6) * k, v = 128 + (rng() - 0.5) * 30 | 0;
    const gr = x1.createRadialGradient((medio + X) * k, (medio - Y) * k, 0, (medio + X) * k, (medio - Y) * k, r);
    gr.addColorStop(0, `rgba(${v},${v > 128 ? 134 : 124},255,0.6)`); gr.addColorStop(1, `rgba(${v},128,255,0)`);
    x1.fillStyle = gr; x1.beginPath(); x1.arc((medio + X) * k, (medio - Y) * k, r, 0, TAU); x1.fill();
  }
  // polvo claro junto a los bordes de la calzada
  x1.strokeStyle = 'rgba(152,146,255,0.55)'; x1.lineWidth = 1.5 * k;
  for (let q = 0; q < 4; q++) { traza(x1, k, B.cadena(q, -ARCEN + 0.1)); x1.stroke(); }
  x1.strokeStyle = 'rgba(146,142,255,0.5)'; x1.lineWidth = 0.9 * k; traza(x1, k, arcoPts(0, 0, R0 + 0.1, 0, TAU, 0.5), true); x1.stroke();
  // rodadas: dos por carril, algo más oscuras y más lisas
  x1.strokeStyle = 'rgb(106,100,206)'; x1.lineWidth = 0.66 * k;
  const rodada = pts => { for (const d of [-0.82, 0.82]) { traza(x1, k, lateral(pts, d)); x1.stroke(); } };
  for (let kk = 0; kk < N; kk++) for (const d of [-0.82, 0.82]) { traza(x1, k, arcoPts(0, 0, g.r(kk) + d, 0, TAU, 0.5), true); x1.stroke(); }
  for (let q = 0; q < 4; q++) {
    for (let j = 0; j < nEnt; j++) { rodada(B.ent.find(r => r.j === j && r.k === B.natural(j, nEnt)).pts.map(p => gira(p, q))); rodada([[B.aRecta + 3, med + w * (j + 0.5)], [medio + 4, med + w * (j + 0.5)]].map(p => gira(p, q))); }
    for (let j = 0; j < nSal; j++) { rodada(B.sal.find(r => r.j === j && r.k === B.natural(j, nSal)).pts.map(p => gira(p, q))); rodada([[B.aRecta + 3, -(med + w * (j + 0.5))], [medio + 4, -(med + w * (j + 0.5))]].map(p => gira(p, q))); }
  }
  // goteo de aceite donde se espera en el ceda el paso
  x1.strokeStyle = 'rgba(88,96,255,0.75)'; x1.lineWidth = 0.55 * k;
  for (let q = 0; q < 4; q++) for (let j = 0; j < nEnt; j++) {
    const r = B.ent.find(e => e.j === j && e.k === B.natural(j, nEnt));
    traza(x1, k, r.pts.slice(Math.max(0, r.iCeda - Math.round(9 / r.ds)), Math.max(2, r.iCeda - Math.round(1.5 / r.ds))).map(p => gira(p, q))); x1.stroke();
  }
  // capa fina, a tamaño completo
  const c = lienzoNuevo(S, S), x = c.getContext('2d'), K = S / lado;
  x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; x.drawImage(c1, 0, 0, S, S); c1.width = c1.height = 0;
  x.lineCap = 'round'; x.lineJoin = 'round';
  // juntas longitudinales del extendido (iguales a lo largo de todo el brazo)
  x.strokeStyle = 'rgba(90,112,255,0.75)'; x.lineWidth = Math.max(1, 0.05 * K);
  for (let kk = 1; kk < N; kk++) { traza(x, K, arcoPts(0, 0, R0 + kk * w + 0.34, 0, TAU, 0.3), true); x.stroke(); }
  for (let q = 0; q < 4; q++) {
    for (let j = 1; j < nEnt; j++) { traza(x, K, [[B.aRecta + 2, med + j * w + 0.34], [medio + 4, med + j * w + 0.34]].map(p => gira(p, q))); x.stroke(); }
    for (let j = 1; j < nSal; j++) { traza(x, K, [[B.aRecta + 2, -(med + j * w + 0.34)], [medio + 4, -(med + j * w + 0.34)]].map(p => gira(p, q))); x.stroke(); }
  }
  // suciedad acumulada al pie del bordillo
  x.strokeStyle = 'rgba(66,150,255,0.6)'; x.lineWidth = Math.max(1.5, 0.12 * K);
  for (let q = 0; q < 4; q++) { traza(x, K, B.cadena(q, -ARCEN + 0.05)); x.stroke(); }
  traza(x, K, arcoPts(0, 0, R0 + 0.05, 0, TAU, 0.3), true); x.stroke();
  // parches de asfalto más nuevo, con el borde sellado
  const parche = pts => {
    traza(x, K, pts, true); x.fillStyle = `rgba(${88 + rng() * 24 | 0},138,255,0.85)`; x.fill();
    x.strokeStyle = 'rgba(66,84,255,0.9)'; x.lineWidth = Math.max(1.2, 0.07 * K); x.stroke();
  };
  for (let i = 0; i < 9; i++) {
    const q = rng() * 4 | 0, sal = rng() < 0.5, n = sal ? nSal : nEnt, j = rng() * n | 0, largo = 3 + rng() * 8;
    const a0 = B.aRecta + 4 + rng() * Math.max(1, libre - largo - B.aRecta - 6), b0 = med + j * w + 0.3 + rng() * 0.6, b1 = b0 + (1.6 + rng() * (w - 2.4)), sg = sal ? -1 : 1;
    parche([[a0, sg * b0], [a0 + largo, sg * b0], [a0 + largo, sg * b1], [a0, sg * b1]].map(p => gira(p, q)));
  }
  for (let i = 0; i < 2 + N; i++) { // parches en el anillo
    const kk = rng() * N | 0, r0 = R0 + kk * w + 0.4, r1 = r0 + 1.6 + rng() * (w - 2.2), an = rng() * TAU, da = (4 + rng() * 7) / r0;
    parche([...arcoPts(0, 0, r0, an, an + da, 0.4), ...arcoPts(0, 0, r1, an + da, an, 0.4)]);
  }
  // grietas selladas con betún
  for (let i = 0; i < 14; i++) {
    let px, py, dir;
    if (rng() < 0.4) { const an = rng() * TAU, r = R0 + 0.8 + rng() * (N * w - 1.6); px = r * Math.cos(an); py = r * Math.sin(an); dir = an + Math.PI / 2 + (rng() - 0.5); }
    else { const q = rng() * 4 | 0, p = gira([B.aRecta + rng() * Math.max(1, libre - B.aRecta - 12), (rng() * 2 - 1) * (B.bE - 0.5)], q); px = p[0]; py = p[1]; dir = q * Math.PI / 2 + (rng() < 0.3 ? Math.PI / 2 : 0) + (rng() - 0.5) * 0.5; }
    const pts = [[px, py]]; for (let n = 6 + rng() * 16 | 0; n > 0; n--) { dir += (rng() - 0.5) * 0.7; px += Math.cos(dir) * 0.45; py += Math.sin(dir) * 0.45; pts.push([px, py]); }
    x.strokeStyle = 'rgba(54,60,255,0.92)'; x.lineWidth = Math.max(1.2, (0.05 + rng() * 0.05) * K); traza(x, K, pts); x.stroke();
  }
  return c;
}

// Mapa de parcelas del campo: tinte que multiplica a la textura de hierba (128 = igual). Cubre CAMPO metros de lado.
function pintaCampo(S, rng, finCarretera) {
  const c = lienzoNuevo(S, S), x = c.getContext('2d'), k = S / CAMPO;
  x.fillStyle = 'rgb(128,128,128)'; x.fillRect(0, 0, S, S);
  const tintes = [[156, 150, 104], [108, 142, 90], [140, 122, 102], [128, 130, 120], [166, 158, 112], [116, 136, 98], [150, 138, 100], [100, 128, 84]];
  x.save(); x.translate(S / 2, S / 2); x.rotate(0.23);
  const parte = (x0, y0, x1, y1, n) => { // divide el campo en parcelas
    const an = x1 - x0, al = y1 - y0;
    if (n === 0 || (Math.max(an, al) < 150 * k && rng() < 0.5)) {
      const t = tintes[rng() * tintes.length | 0], f = 0.92 + rng() * 0.16;
      x.fillStyle = `rgb(${t[0] * f | 0},${t[1] * f | 0},${t[2] * f | 0})`; x.fillRect(x0, y0, an, al);
      x.strokeStyle = 'rgba(92,104,76,0.8)'; x.lineWidth = 1.2; x.strokeRect(x0, y0, an, al);   // linde
      return;
    }
    const f = 0.35 + rng() * 0.3;
    if (an > al) { parte(x0, y0, x0 + an * f, y1, n - 1); parte(x0 + an * f, y0, x1, y1, n - 1); } else { parte(x0, y0, x1, y0 + al * f, n - 1); parte(x0, y0 + al * f, x1, y1, n - 1); }
  };
  parte(-S * 0.75, -S * 0.75, S * 0.75, S * 0.75, 7);
  x.restore();
  // manchas suaves por encima
  const n = 128, m = ruido(n, 9, rng), cr = lienzoNuevo(n, n), xr = cr.getContext('2d'), im = xr.createImageData(n, n);
  for (let i = 0; i < n * n; i++) { const v = 90 + m[i] * 76; im.data[i * 4] = v; im.data[i * 4 + 1] = v + 4; im.data[i * 4 + 2] = v - 6; im.data[i * 4 + 3] = 90; }
  xr.putImageData(im, 0, 0); x.imageSmoothingQuality = 'high'; x.drawImage(cr, 0, 0, S, S);
  // junto a las carreteras y la glorieta, hierba de cuneta sin parcelar
  x.strokeStyle = 'rgba(126,130,112,0.3)'; x.lineCap = 'butt';
  for (const an of [90, 70, 52, 38]) { x.lineWidth = an * k; x.beginPath(); x.moveTo((CAMPO / 2 - finCarretera) * k, S / 2); x.lineTo((CAMPO / 2 + finCarretera) * k, S / 2); x.moveTo(S / 2, (CAMPO / 2 - finCarretera) * k); x.lineTo(S / 2, (CAMPO / 2 + finCarretera) * k); x.stroke(); }
  const gr = x.createRadialGradient(S / 2, S / 2, 40 * k, S / 2, S / 2, 150 * k);
  gr.addColorStop(0, 'rgba(124,132,110,1)'); gr.addColorStop(1, 'rgba(124,132,110,0)'); x.fillStyle = gr; x.fillRect(0, 0, S, S);
  return c;
}

// ---------- señales ----------
// Lienzos de 512 px. En los triángulos y el disco, 480 px son 0,90 m: la placa mide 0,96 m de lado.
function lienzoSenal(tipo) {
  const c = document.createElement('canvas');
  c.width = tipo === 'panel' ? 1024 : 512; c.height = tipo === 'panel' ? 256 : 512;
  const x = c.getContext('2d'), n = 512;
  const tri = (R, cy, invertido, color, redondeo) => { // triángulo equilátero de circunradio R con las esquinas redondeadas
    x.beginPath();
    for (let i = 0; i < 3; i++) {
      const an = (invertido ? Math.PI / 2 : -Math.PI / 2) + i * TAU / 3, X = n / 2 + R * Math.cos(an), Y = cy + R * Math.sin(an);
      i ? x.lineTo(X, Y) : x.moveTo(X, Y);
    }
    x.closePath(); x.fillStyle = x.strokeStyle = color; x.lineJoin = 'round'; x.lineWidth = redondeo * 2; x.fill(); x.stroke();
  };
  const flechas = (cx, cy, ro, ancho, ala, color) => { // tres flechas en círculo, en sentido contrario a las agujas del reloj
    x.strokeStyle = x.fillStyle = color; x.lineWidth = ancho; x.lineCap = 'butt'; x.lineJoin = 'miter';
    const P = (t, r) => [cx + r * Math.cos(t), cy - r * Math.sin(t)];
    for (let i = 0; i < 3; i++) {
      const t0 = Math.PI / 2 + i * TAU / 3 + 0.30, t1 = t0 + 1.12, t2 = t1 + 0.64;
      x.beginPath();
      for (let k = 0; k <= 20; k++) { const p = P(t0 + (t1 + 0.04 - t0) * k / 20, ro); k ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]); }
      x.stroke();
      x.beginPath(); let p = P(t1, ro + ala); x.moveTo(p[0], p[1]); p = P(t1, ro - ala); x.lineTo(p[0], p[1]); p = P(t2, ro * 0.96); x.lineTo(p[0], p[1]); x.closePath(); x.fill();
    }
  };
  if (tipo === 'R1') { // ceda el paso: triángulo con la punta hacia abajo, orla roja
    const cy = 186.7; tri(245, cy, true, '#ffffff', 16); tri(235, cy, true, '#d3161c', 14); tri(139, cy, true, '#ffffff', 5);
  } else if (tipo === 'P4') { // peligro, glorieta: triángulo con la punta hacia arriba, orla roja y tres flechas negras
    const cy = 325.3; tri(245, cy, false, '#ffffff', 16); tri(235, cy, false, '#d3161c', 14); tri(155, cy, false, '#ffffff', 5);
    flechas(256, cy, 46, 18, 25, '#141414');
  } else if (tipo === 'R402') { // sentido giratorio obligatorio: disco azul con tres flechas blancas
    x.fillStyle = '#ffffff'; x.beginPath(); x.arc(256, 256, 240, 0, TAU); x.fill();
    x.fillStyle = '#0c4da2'; x.beginPath(); x.arc(256, 256, 231, 0, TAU); x.fill();
    flechas(256, 256, 126, 46, 66, '#ffffff');
  } else if (tipo === 'R2') { // detención obligatoria (stop): octógono rojo con filo blanco y la palabra STOP
    const oct = (R, color) => { x.beginPath(); for (let i = 0; i < 8; i++) { const an = Math.PI / 8 + i * TAU / 8, X = 256 + R * Math.cos(an), Y = 256 + R * Math.sin(an); i ? x.lineTo(X, Y) : x.moveTo(X, Y); } x.closePath(); x.fillStyle = color; x.fill(); };
    oct(259, '#ffffff'); oct(241, '#d3161c');
    x.fillStyle = '#ffffff'; x.font = 'bold 152px Arial, Helvetica, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('STOP', 256, 264);
  } else { // panel direccional: galones blancos sobre azul, apuntando a la derecha de quien lo mira
    x.fillStyle = '#ffffff'; x.fillRect(0, 0, 1024, 256);
    x.fillStyle = '#0b3c86'; x.fillRect(10, 10, 1004, 236);
    x.fillStyle = '#ffffff';
    for (let k = 0; k < 4; k++) {
      const x0 = 95 + k * 225;
      x.beginPath(); x.moveTo(x0, 30); x.lineTo(x0 + 95, 30); x.lineTo(x0 + 190, 128); x.lineTo(x0 + 95, 226); x.lineTo(x0, 226); x.lineTo(x0 + 95, 128); x.closePath(); x.fill();
    }
  }
  return c;
}
function lienzoDorso(c) { // la misma silueta en gris, para la cara de atrás
  const d = document.createElement('canvas'); d.width = c.width; d.height = c.height;
  const x = d.getContext('2d'); x.drawImage(c, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#8b9095'; x.fillRect(0, 0, d.width, d.height);
  return d;
}
// Las cuatro placas juntas en una sola imagen (una sola llamada de dibujo para todas las señales).
const CELDA = { R1: [0, 0, 512, 512], R402: [512, 0, 512, 512], P4: [1024, 0, 512, 512], R2: [1536, 0, 512, 512], panel: [0, 512, 1024, 256] };
function atlasSenales() {
  const c = lienzoNuevo(2048, 1024), x = c.getContext('2d');
  for (const t in CELDA) { const s = lienzoSenal(t); x.drawImage(s, CELDA[t][0], CELDA[t][1]); s.width = s.height = 0; }
  return c;
}

// ---------- vegetación ----------
// Hojas en tarjetas: n rectángulos repartidos por un elipsoide. La normal de cada vértice se «hincha» hacia fuera
// para que la copa se sombree como un volumen y no como papeles sueltos. uv = [u0, v0, u1, v1] de la celda del atlas.
function follaje(A, rng, { n, c, r, lado, uv, soloArriba }) {
  const d = new THREE.Vector3(), nr = new THREE.Vector3(), t = new THREE.Vector3(), b = new THREE.Vector3(), p = new THREE.Vector3(), q = new THREE.Vector3();
  const esq = [[uv[0], uv[1]], [uv[2], uv[1]], [uv[2], uv[3]], [uv[0], uv[3]]];
  for (let i = 0; i < n; i++) {
    const th = rng() * TAU, ph = Math.acos(soloArriba ? rng() : 1 - 2 * rng()), rr = 0.5 + 0.5 * Math.sqrt(rng());
    d.set(Math.sin(ph) * Math.cos(th), Math.cos(ph), Math.sin(ph) * Math.sin(th));
    p.set(c[0] + d.x * r[0] * rr, c[1] + d.y * r[1] * rr, c[2] + d.z * r[2] * rr);
    nr.set(d.x + (rng() - 0.5) * 1.3, d.y * 0.7 + (rng() - 0.5) * 1.3 + 0.1, d.z + (rng() - 0.5) * 1.3).normalize();
    if (nr.dot(d) < 0) nr.negate();
    t.set(rng() - 0.5, rng() - 0.5, rng() - 0.5).cross(nr); if (t.lengthSq() < 1e-6) t.set(1, 0, 0).cross(nr); t.normalize(); b.crossVectors(nr, t);
    const h = lado * (0.7 + 0.6 * rng()) / 2, i0 = A.n, g0 = rng() * 4 | 0;
    if (A.col) { const o = (0.5 + 0.62 * (2 * rr - 1) ** 1.3) * (0.86 + 0.24 * d.y) * (0.86 + 0.28 * rng()), m = rng() * 0.16; A.c = [o * (1 + m), o * (1 + m * 0.4), o * (1 - m)]; }
    for (let e = 0; e < 4; e++) {
      const st = e === 0 || e === 3 ? -1 : 1, sb = e < 2 ? -1 : 1;
      q.copy(p).addScaledVector(t, st * h).addScaledVector(b, sb * h);
      const nx = (q.x - c[0]) / r[0], ny = (q.y - c[1]) / r[1] + 0.25, nz = (q.z - c[2]) / r[2], L = Math.hypot(nx, ny, nz) || 1;
      const u = esq[(e + g0) % 4];
      A.v(q.x, q.y, q.z, nx / L * 0.8 + nr.x * 0.2, ny / L * 0.8 + nr.y * 0.2, nz / L * 0.8 + nr.z * 0.2, u[0], u[1]);
    }
    A.idx.push(i0, i0 + 1, i0 + 2, i0, i0 + 2, i0 + 3);
  }
}
const UV_HOJA = [0.004, 0.006, 0.496, 0.994], UV_AGUJA = [0.504, 0.006, 0.996, 0.994];
// Un árbol de cada especie, de pie en el origen. Devuelve { tronco, copa, lado } (lado = tamaño del cartel que lo encuadra).
// fino = más tarjetas y más pequeñas (la copa sale tupida e irregular); si no, pocas y grandes (equipos flojos).
function creaArbol(tipo, rng, fino) {
  const T = new Acu(), H = new Acu(true);
  const rama = (a, b, r0, r1) => cil(T, a, b, r0, r1, 7, false, 2);
  let lado = 10;
  if (tipo === 'redondo') {          // frondosa de copa redonda (plátano, morera…), unos 8,5 m
    const c0 = V3(0.1, 3.2, 0.05);
    rama(V3(0, -0.3, 0), V3(0.06, 1.6, 0.02), 0.27, 0.2); rama(V3(0.06, 1.6, 0.02), c0, 0.2, 0.16);
    const lobulos = [[0, 6.0, 0, 2.6, 2.1, 2.6, 60], [1.9, 5.1, 0.6, 1.7, 1.3, 1.7, 20], [-1.6, 5.2, 1.2, 1.6, 1.3, 1.6, 20], [-0.4, 5.1, -1.9, 1.7, 1.3, 1.7, 20]];
    if (fino) lobulos.push([1.3, 6.7, -1.3, 1.3, 1.1, 1.3, 15], [-1.5, 6.6, -0.7, 1.2, 1.1, 1.2, 14], [0.5, 7.2, 1.0, 1.4, 1.0, 1.4, 16], [0.6, 5.0, 2.2, 1.2, 1.0, 1.2, 12]);
    for (const [x, y, z, rx, ry, rz, n] of lobulos) {
      rama(c0, V3(x * 0.85, y - ry * 0.25, z * 0.85), 0.11, 0.04);
      follaje(H, rng, { n: fino ? Math.round(n * 2.1) : n, c: [x, y, z], r: [rx, ry, rz], lado: fino ? 1.4 : 2.1, uv: UV_HOJA });
    }
    lado = 9.4;
  } else if (tipo === 'chopo') {     // chopo de copa estrecha, unos 14 m
    rama(V3(0, -0.3, 0), V3(0.05, 4.2, 0), 0.24, 0.16); rama(V3(0.05, 4.2, 0), V3(0, 11.5, 0.05), 0.16, 0.04);
    follaje(H, rng, { n: fino ? 190 : 86, c: [0, 8.2, 0], r: [1.45, 5.6, 1.45], lado: fino ? 1.25 : 1.7, uv: UV_HOJA });
    lado = 14.6;
  } else {                           // pino piñonero: tronco largo y copa en parasol, unos 10 m
    const c0 = V3(0.35, 6.4, 0.1);
    rama(V3(0, -0.3, 0), V3(0.2, 3.2, 0.05), 0.26, 0.2); rama(V3(0.2, 3.2, 0.05), c0, 0.2, 0.15);
    for (const [x, z] of [[2.2, 0.4], [-1.8, 1.3], [-0.6, -2.1], [1.2, -1.6], [0.2, 1.9]]) rama(c0, V3(x, 8.1, z), 0.09, 0.03);
    follaje(H, rng, { n: fino ? 190 : 84, c: [0.2, 8.5, 0], r: [3.7, 1.25, 3.7], lado: fino ? 1.4 : 1.9, uv: UV_AGUJA });
    lado = 10.6;
  }
  return { tronco: T.geo(), copa: H.geo(), lado };
}
// Atlas de hojas (2048 × 1024, transparente): a la izquierda, un racimo de hojas de verdad recortadas de la foto de
// Poly Haven (vienen sueltas sobre negro); a la derecha, un racimo de agujas de pino dibujado. Devuelve los píxeles.
// También devuelve un lienzo opaco de hojas apretadas para los setos.
function atlasHojas(img, rng) {
  const W = 2048, H = 1024, c = lienzoNuevo(W, H), x = c.getContext('2d', { willReadFrequently: true });
  const f = lienzoNuevo(1024, 1024), xf = f.getContext('2d', { willReadFrequently: true });
  xf.drawImage(img, 0, 0, 1024, 1024);
  const im = xf.getImageData(0, 0, 1024, 1024), d = im.data;
  for (let i = 0; i < d.length; i += 4) { const m = Math.max(d[i], d[i + 1], d[i + 2]); d[i + 3] = m < 16 ? 0 : Math.min(255, (m - 16) * 14); }
  xf.putImageData(im, 0, 0);
  const osc = lienzoNuevo(1024, 1024), xo = osc.getContext('2d');   // las mismas hojas, en sombra
  xo.drawImage(f, 0, 0); xo.globalCompositeOperation = 'source-atop'; xo.fillStyle = 'rgba(8,26,10,0.5)'; xo.fillRect(0, 0, 1024, 1024);
  const CAJAS = [[15, 20, 135, 392], [168, 20, 178, 382], [368, 35, 128, 336], [528, 50, 138, 322], [710, 22, 127, 402], [18, 645, 168, 357], [222, 592, 140, 414], [432, 618, 144, 388]];
  const hoja = (ctx, px, py, ang, largo, src) => {
    const [bx, by, bw, bh] = CAJAS[rng() * 8 | 0], an = largo * bw / bh;
    ctx.save(); ctx.translate(px, py); ctx.rotate(ang); ctx.drawImage(src, bx, by, bw, bh, -an / 2, -largo, an, largo); ctx.restore();
  };
  // racimo de hojas: ramitas que salen hacia fuera con hojas a los dos lados; primero las del fondo, en sombra
  const cx = 512, cy = 512, R = 500, LH = 104;
  for (let pasada = 0; pasada < 2; pasada++) for (let i = 0; i < 30; i++) {
    const rr = R * 0.6 * Math.sqrt(rng()), a0 = rng() * TAU; let px = cx + rr * Math.cos(a0), py = cy + rr * Math.sin(a0), dir = a0 + (rng() - 0.5) * 1.8;
    const P = []; x.strokeStyle = '#4a3b26'; x.lineWidth = 3.5; x.beginPath(); x.moveTo(px, py);
    for (let n = 4 + rng() * 6 | 0; n > 0; n--) { px += Math.cos(dir) * LH * 0.4; py += Math.sin(dir) * LH * 0.4; dir += (rng() - 0.5) * 0.5; if (Math.hypot(px - cx, py - cy) > R * 0.8) break; x.lineTo(px, py); P.push([px, py, dir]); }
    x.stroke();
    for (const [qx, qy, dd] of P) for (const s of [-1, 1]) hoja(x, qx, qy, dd + Math.PI / 2 + s * (0.6 + rng() * 0.6), LH * (0.7 + rng() * 0.5), pasada ? f : osc);
  }
  // racimo de agujas de pino
  x.lineCap = 'round';
  for (let pasada = 0; pasada < 2; pasada++) for (let i = 0; i < 46; i++) {
    const rr = R * 0.66 * Math.sqrt(rng()), a0 = rng() * TAU; let px = 1536 + rr * Math.cos(a0), py = cy + rr * Math.sin(a0), dir = a0 + (rng() - 0.5) * 2;
    for (let n = 4 + rng() * 5 | 0; n > 0; n--) {
      const qx = px + Math.cos(dir) * 30, qy = py + Math.sin(dir) * 30; if (Math.hypot(qx - 1536, qy - cy) > R * 0.84) break;
      x.strokeStyle = '#3f3122'; x.lineWidth = 4; x.beginPath(); x.moveTo(px, py); x.lineTo(qx, qy); x.stroke();
      for (let a = 0; a < 16; a++) {
        const an = dir + (rng() - 0.5) * 2.6, L = 44 + rng() * 26, v = rng(), o = pasada ? 1 : 0.6;
        x.strokeStyle = `rgb(${(34 + v * 34) * o | 0},${(72 + v * 46) * o | 0},${(30 + v * 22) * o | 0})`; x.lineWidth = 2.4;
        x.beginPath(); x.moveTo(qx, qy); x.lineTo(qx + Math.cos(an) * L, qy + Math.sin(an) * L); x.stroke();
      }
      px = qx; py = qy; dir += (rng() - 0.5) * 0.6;
    }
  }
  // lo transparente se rellena del color medio de las hojas (si no, de lejos sale un cerco oscuro) y el borde se endurece
  const todo = x.getImageData(0, 0, W, H), D = todo.data;
  for (let mitad = 0; mitad < 2; mitad++) {
    let r = 0, g = 0, b = 0, n = 0;
    for (let y = 0; y < H; y += 3) for (let xx = mitad * 1024; xx < mitad * 1024 + 1024; xx += 3) { const i = (y * W + xx) * 4; if (D[i + 3] > 200) { r += D[i]; g += D[i + 1]; b += D[i + 2]; n++; } }
    r = r / (n || 1) | 0; g = g / (n || 1) | 0; b = b / (n || 1) | 0;
    for (let y = 0; y < H; y++) for (let xx = mitad * 1024; xx < mitad * 1024 + 1024; xx++) {
      const i = (y * W + xx) * 4, a = D[i + 3];
      if (a < 24) { D[i] = r; D[i + 1] = g; D[i + 2] = b; D[i + 3] = 0; } else {
        if (a < 250) { const f = (250 - a) / 226 * 0.9; D[i] += (r - D[i]) * f; D[i + 1] += (g - D[i + 1]) * f; D[i + 2] += (b - D[i + 2]) * f; }   // el filo de la hoja traía el negro de la foto
        D[i + 3] = Math.min(255, a * 2);
      }
    }
  }
  // seto: hojas apretadas sobre fondo oscuro
  const seto = lienzoNuevo(512, 512), xs = seto.getContext('2d');
  xs.fillStyle = '#1c2c14'; xs.fillRect(0, 0, 512, 512);
  for (let pasada = 0; pasada < 2; pasada++) for (let i = 0; i < 520; i++) {
    const px = rng() * 512, py = rng() * 512, an = rng() * TAU, L = 34 + rng() * 20;
    for (const [ox, oy] of [[0, 0], [512, 0], [-512, 0], [0, 512], [0, -512]]) hoja(xs, px + ox, py + oy, an, L, pasada ? f : osc);   // casa por los bordes
  }
  const datos = new Uint8Array(D.buffer.slice(0));
  c.width = c.height = f.width = f.height = osc.width = osc.height = 0;
  return { datos, W, H, seto };
}
// Hierbajos: cuatro matas de hierba alta dibujadas a trazos (512 × 256, transparente). Devuelve los píxeles.
function atlasHierba(rng) {
  const W = 512, H = 256, c = lienzoNuevo(W, H), x = c.getContext('2d', { willReadFrequently: true });
  for (let m = 0; m < 4; m++) for (let i = 0; i < 80; i++) {
    const x0 = m * 128 + 64 + (rng() - 0.5) * 60, alto = 90 + rng() * 150, cae = (rng() - 0.5) * 90, x1 = Math.max(m * 128 + 5, Math.min(m * 128 + 123, x0 + cae)), an = 1.1 + rng() * 1.5, v = rng(), seca = rng() < 0.3;
    x.fillStyle = seca ? `rgb(${128 + v * 40 | 0},${118 + v * 34 | 0},${62 + v * 24 | 0})` : `rgb(${62 + v * 40 | 0},${88 + v * 40 | 0},${34 + v * 20 | 0})`;
    x.beginPath(); x.moveTo(x0 - an, H); x.quadraticCurveTo(x0 - an * 0.6 + cae * 0.2, H - alto * 0.6, x1, H - alto); x.quadraticCurveTo(x0 + an * 0.6 + cae * 0.2, H - alto * 0.6, x0 + an, H); x.fill();
  }
  const D = x.getImageData(0, 0, W, H).data;
  for (let i = 0; i < D.length; i += 4) { if (D[i + 3] < 24) { D[i] = 84; D[i + 1] = 104; D[i + 2] = 44; D[i + 3] = 0; } else D[i + 3] = Math.min(255, D[i + 3] * 2); }
  const datos = new Uint8Array(D.buffer.slice(0)); c.width = c.height = 0;
  return { datos, W, H };
}
// Fachada de casa: módulo de 8 × 6 m (dos plantas, dos ventanas por planta). Devuelve el color y la luz de noche.
function lienzosFachada(imgYeso, rng) {
  const W = 1024, H = 768, c = lienzoNuevo(W, H), x = c.getContext('2d'), l = lienzoNuevo(W / 4, H / 4), xl = l.getContext('2d');
  if (imgYeso) { x.fillStyle = x.createPattern(imgYeso, 'repeat'); x.fillRect(0, 0, W, H); x.fillStyle = 'rgba(244,238,224,0.55)'; x.fillRect(0, 0, W, H); }
  else { x.fillStyle = '#e6e0d2'; x.fillRect(0, 0, W, H); }
  const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgba(60,50,40,0.10)'); g.addColorStop(0.08, 'rgba(60,50,40,0)'); g.addColorStop(0.9, 'rgba(60,50,40,0)'); g.addColorStop(1, 'rgba(70,60,50,0.30)');
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  x.fillStyle = 'rgba(120,112,100,0.75)'; x.fillRect(0, H - 70, W, 70);                    // zócalo
  xl.fillStyle = '#000'; xl.fillRect(0, 0, W / 4, H / 4);
  const m = 128; // píxeles por metro
  for (let piso = 0; piso < 2; piso++) for (let k = 0; k < 2; k++) {
    const x0 = (k * 4 + 1.4) * m, y0 = H - (piso * 3 + 0.95 + 1.3) * m, an = 1.2 * m, al = 1.3 * m;
    x.fillStyle = '#d9d2c2'; x.fillRect(x0 - 14, y0 - 14, an + 28, al + 30);              // recercado
    x.fillStyle = '#5c4630'; x.fillRect(x0 - 5, y0 - 5, an + 10, al + 10);                // marco
    const v = x.createLinearGradient(x0, y0, x0 + an, y0 + al); v.addColorStop(0, '#2c3a48'); v.addColorStop(1, '#141c24');
    x.fillStyle = v; x.fillRect(x0, y0, an, al);
    x.fillStyle = '#5c4630'; x.fillRect(x0 + an / 2 - 3, y0, 6, al); x.fillRect(x0, y0 + al * 0.42, an, 5);
    const persiana = rng() * 0.6; x.fillStyle = '#7b6a52'; x.fillRect(x0, y0, an, al * persiana);
    x.fillStyle = 'rgba(0,0,0,0.25)'; for (let yy = y0 + 4; yy < y0 + al * persiana; yy += 9) x.fillRect(x0, yy, an, 2);
    x.fillStyle = '#b9b3a6'; x.fillRect(x0 - 20, y0 + al + 6, an + 40, 12);               // alféizar
    if ((piso + k) % 2 === 0) { // ventana encendida de noche
      const gl = xl.createLinearGradient(0, y0 / 4, 0, (y0 + al) / 4); gl.addColorStop(0, '#ffd9a0'); gl.addColorStop(1, '#ffb45e');
      xl.fillStyle = gl; xl.fillRect(x0 / 4, (y0 + al * persiana) / 4, an / 4, al * (1 - persiana) / 4);
      xl.fillStyle = '#000'; xl.fillRect((x0 + an / 2 - 3) / 4, y0 / 4, 1.5, al / 4);
    }
  }
  return { color: c, luz: l };
}
// ---------- sombreadores: retoques sobre el material estándar de three ----------
// Asfalto: variación a gran escala, desgaste y marcas viales afiladas.
function sombreaAsfalto(mat, U, ligero) {
  mat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec2 uvM;\nvarying vec2 vUvM;\nvarying vec2 vUvW;')
      .replace('#include <uv_vertex>', '#include <uv_vertex>\nvUvM = uvM;\nvUvW = uv;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform sampler2D tMarcas;\nuniform sampler2D tDesgaste;\nuniform sampler2D tDetalle;\nuniform vec3 uPintura;\nuniform float uHumedo;\nvarying vec2 vUvM;\nvarying vec2 vUvW;\n' + (ligero ? '#define DETALLE_LIGERO\n' : '') + GLSL_DETALLE)
      .replace('#include <map_fragment>', `#include <map_fragment>
vec4 dg = texture2D( tDesgaste, vUvM );
float grano = 1.0;
#ifdef USE_MAP
  // la misma textura, muy ampliada y borrosa, da manchas grandes que rompen la repetición
  float lm = dot( texture2D( map, vMapUv, 15.0 ).rgb, vec3( 0.3333 ) ) + 1e-4;
  grano = dot( sampledDiffuseColor.rgb, vec3( 0.3333 ) ) / lm;
  float gran = dot( texture2D( map, vUvW * 0.0173 + 0.31, 3.0 ).rgb, vec3( 0.3333 ) ) / lm;
  float med = dot( texture2D( map, vUvW * 0.0619 + 0.67, 2.0 ).rgb, vec3( 0.3333 ) ) / lm;
  diffuseColor.rgb *= clamp( 1.0 + 0.6 * ( gran - 1.0 ) + 0.3 * ( med - 1.0 ), 0.86, 1.14 );
#endif
diffuseColor.rgb *= dg.r * 2.0;
float granoD, grietaD; detalleAsfalto( diffuseColor.rgb, vUvW, granoD, grietaD );
diffuseColor.rgb = mix( diffuseColor.rgb, dot( diffuseColor.rgb, vec3( 0.3333 ) ) * vec3( 0.97, 1.0, 1.05 ), 0.65 );      // el mismo gris neutro que en las carreteras (suelo_tramo.js)
// marcas viales: la máscara se afila al acercarse (el borde queda limpio aunque la imagen se amplíe)
float mk = texture2D( tMarcas, vUvM ).r;
float fw = clamp( fwidth( mk ) * 0.75, 0.0, 0.5 );
mk = mix( smoothstep( 0.5 - fw, 0.5 + fw, mk ), mk, smoothstep( 0.3, 0.5, fw ) );
// pintura gastada: salta donde el árido sobresale y en las rodadas
mk *= ( 1.0 - 0.75 * smoothstep( 1.12, 1.6, grano ) ) * ( 1.0 - 0.3 * smoothstep( 0.86, 0.6, grano ) ) * mix( 0.72, 0.96, dg.b );
mk = pinturaGastada( mk, vUvW, dg.b ) * mix( 0.45, 1.0, grietaD );
diffuseColor.rgb = mix( diffuseColor.rgb, uPintura * ( 0.86 + 0.14 * grano ) * ( 1.0 + 0.3 * granoD ), mk );
diffuseColor.rgb *= 1.0 - 0.3 * uHumedo;`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
roughnessFactor = mix( roughnessFactor, 0.6, mk * 0.75 );
roughnessFactor = clamp( roughnessFactor + ( dg.g - 0.5 ) * 0.9 + granoD * 0.2 - uHumedo * 0.55, 0.07, 1.0 );`);
  };
  mat.customProgramCacheKey = () => 'suelo-asfalto-3' + (ligero ? 'l' : '');
}
// Terreno: de lejos la hierba repetida se funde con su color medio, y un mapa de parcelas le cambia el tono.
function sombreaTerreno(mat, U, ligero) {
  mat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vUvW;')
      .replace('#include <uv_vertex>', '#include <uv_vertex>\nvUvW = uv;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform sampler2D tCampo;\nuniform sampler2D tDetalle;\nvarying vec2 vUvW;\n' + (ligero ? '#define DETALLE_LIGERO\n' : '') + GLSL_DETALLE)
      .replace('#include <map_fragment>', `#include <map_fragment>
#ifdef USE_MAP
  vec3 mediaT = texture2D( map, vMapUv, 15.0 ).rgb;
  float lm = dot( mediaT, vec3( 0.3333 ) ) + 1e-4;
  float gran = dot( texture2D( map, vUvW * 0.0137 + 0.31, 2.0 ).rgb, vec3( 0.3333 ) ) / lm;
  float med = dot( texture2D( map, vUvW * 0.071 + 0.67, 1.0 ).rgb, vec3( 0.3333 ) ) / lm;
  diffuseColor.rgb = mix( diffuseColor.rgb, mediaT * diffuse, 0.8 * smoothstep( 30.0, 200.0, length( vViewPosition ) ) );
  diffuseColor.rgb *= clamp( 1.0 + 0.8 * ( gran - 1.0 ) + 0.4 * ( med - 1.0 ), 0.8, 1.22 );
#endif
diffuseColor.rgb *= texture2D( tCampo, vUvW / ${CAMPO.toFixed(1)} + 0.5 ).rgb * 2.0;
detalleCesped( diffuseColor.rgb, vUvW );`);
  };
  mat.customProgramCacheKey = () => 'suelo-terreno-2' + (ligero ? 'l' : '');
}
// Césped de la isleta: rodales claros y oscuros, para que no parezca una alfombra.
function sombreaCesped(mat, U, ligero) {
  mat.onBeforeCompile = sh => {
    sh.uniforms.tDetalle = U.tDetalle;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vUvW;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvUvW = uv;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform sampler2D tDetalle;\nvarying vec2 vUvW;\n' + (ligero ? '#define DETALLE_LIGERO\n' : '') + GLSL_DETALLE)
      .replace('#include <map_fragment>', '#include <map_fragment>\ndetalleCesped( diffuseColor.rgb, vUvW );');
  };
  mat.customProgramCacheKey = () => 'suelo-cesped' + (ligero ? 'l' : '');
}

// Hojas: la normal «hinchada» vale para las dos caras (three le da la vuelta en la de atrás y salían tarjetas negras),
// y la hoja deja pasar algo de luz.
function sombreaHojas(mat) {
  mat.onBeforeCompile = sh => {
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize( vNormal );\nnonPerturbedNormal = normal;')
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= 1.25;');
  };
  mat.customProgramCacheKey = () => 'suelo-hojas';
}

// Sombra de las copas: con claros por los que pasa el sol (si no, cada árbol da una mancha maciza). Los claros se
// calculan en el plano que ve el sol, así atraviesan la copa entera.
function materialSombraCopas() {
  const mat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  mat.onBeforeCompile = sh => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vSol;').replace('#include <project_vertex>', '#include <project_vertex>\nvSol = mvPosition.xy;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
varying vec2 vSol;
float azS( vec2 p ) { p = fract( p * vec2( 0.1031, 0.1137 ) ); p += dot( p, p.yx + 33.33 ); return fract( ( p.x + p.y ) * p.x * 7.13 ); }
float ruS( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( azS( i ), azS( i + vec2( 1.0, 0.0 ) ), f.x ), mix( azS( i + vec2( 0.0, 1.0 ) ), azS( i + vec2( 1.0, 1.0 ) ), f.x ), f.y ); }`)
      .replace('#include <alphatest_fragment>', '#include <alphatest_fragment>\nif ( ruS( vSol * 1.5 ) * 0.55 + ruS( vSol * 4.1 + 7.0 ) * 0.45 < 0.42 ) discard;');
  };
  mat.customProgramCacheKey = () => 'suelo-sombra-copas';
  return mat;
}

// ---------- lo que se exporta ----------
// g = geomDe(escena) de ./sim.js (glorieta o cruce). Devuelve { grupo, libera, ponAmbiente, ponTiempo, listo }.
//  · ponTiempo(t): pone las luces de los semáforos del cruce como están en el segundo t de la escena (en la glorieta no hace nada).
//  · op.calidad: 'alta' (por defecto), 'media' o 'baja' (texturas más pequeñas y menos árboles, para equipos flojos).
//  · op.esc (opcional): la escena. Con ella se sabe seguro si es de ciudad (ver ciudad.js); sin ella se mira qué escenas usan esta geometría.
//    En ciudad, en vez del campo, van las aceras, los edificios y los árboles de ciudad.js. op.ciudad: false la quita.
//  · op.px (opcional): lado de la máscara de marcas en píxeles (por defecto 8192 en alta y 4096 en media).
//  · op.arbolCentral: false quita el árbol del centro de la isleta.
//  · ponAmbiente('dia' | 'noche' | 'niebla'): de noche enciende la lente de las farolas y las ventanas; con niebla moja el asfalto.
//  · listo: promesa que se cumple cuando han llegado las texturas, los árboles y la máscara fina. El suelo se puede
//    usar desde el primer momento (se ve con colores lisos y marcas algo menos finas).
// grupo.userData lleva además: lienzo (canvas del suelo con colores lisos, para depurar; se pinta la primera vez que
// se pide), info (medidas), isletas (polígonos de las isletas separadoras en el plano de sim.js) y farolas (dónde
// está cada foco, por si se les quiere poner luz). En un cruce, isletas va vacío e info trae tipo: 'cruce'; si hay
// semáforos, semaforos dice dónde está cada uno ({ q, x, y, z } de la luz del medio).
export function creaSuelo(g, renderer, op = {}) {
  const tIni = performance.now(), X = g.tipo === 'cruce';     // cruce de dos calles en vez de glorieta
  const { N, w, R0, Rout, med, nEnt, nSal } = g;
  const B = X ? calculaCruce(g) : calcula(g), pintaSuelo = X ? pintaCruce : pinta;
  const alta = op.calidad !== 'media' && op.calidad !== 'baja';
  const CI = op.ciudad === false ? null : planCiudad(g, op.esc);        // null en el campo
  const maxTex = renderer?.capabilities?.maxTextureSize || 4096;
  const lado = 2 * (B.aRecta + 26 + PERIODO), medio = lado / 2;
  const PXM = Math.min(op.px || (alta ? 8192 : 4096), maxTex);
  const LEJOS = medio + PERIODO * Math.ceil((450 - medio) / PERIODO);     // hasta dónde llega el asfalto de los brazos
  const grupo = new THREE.Group(); grupo.name = X ? 'suelo-cruce' : 'suelo-glorieta';
  const texturas = [], lienzos = [], blancos = [];
  const anisMax = renderer?.capabilities?.getMaxAnisotropy ? renderer.capabilities.getMaxAnisotropy() : 8, anis = Math.min(anisMax, alta ? 16 : 4);
  const rng = azar(7 + N);
  let liberado = false;
  const guarda = t => { texturas.push(t); return t; };
  const texLienzo = (lienzo, repite) => {
    const t = new THREE.CanvasTexture(lienzo); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = anis;
    if (repite) t.wrapS = t.wrapT = THREE.RepeatWrapping;
    if (!lienzos.includes(lienzo)) lienzos.push(lienzo);
    return guarda(t);
  };
  const texDatos = (datos, an, al, formato, srgb) => {
    const t = new THREE.DataTexture(datos, an, al, formato, THREE.UnsignedByteType);
    t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = anis; t.unpackAlignment = 1;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.needsUpdate = true;
    return guarda(t);
  };
  const std = p => new THREE.MeshStandardMaterial({ metalness: 0, roughness: 1, ...p });
  const malla = (geo, mat, nombre, sombra, recibe = true) => { const m = new THREE.Mesh(geo, mat); m.name = nombre; m.receiveShadow = recibe; m.castShadow = !!sombra; grupo.add(m); return m; };

  // --- materiales (con colores lisos hasta que llegan las texturas) ---
  const U = {
    tMarcas: { value: null }, tDesgaste: { value: texDatos(new Uint8Array([128, 128, 255, 255]), 1, 1, THREE.RGBAFormat) },
    uPintura: { value: new THREE.Color(0xdcdbd2) }, uHumedo: { value: 0 },
  };
  const tDetalle = { value: guarda(texturaDetalle(alta ? 1024 : 512, anis)) }; U.tDetalle = tDetalle;
  const UT = { tDetalle, tCampo: { value: texDatos(new Uint8Array([128, 128, 128, 255]), 1, 1, THREE.RGBAFormat) } };
  const M = {
    asfalto: std({ color: 0x5b5b5c, roughness: 0.9 }),
    terreno: std({ color: 0x6d7244 }),
    cesped: std({ color: 0x5c7a3a }),
    bordillo: std({ color: 0xa9a8a0, roughness: 0.86 }),
    adoquin: std({ color: 0x8c8780, roughness: 0.9 }),
    grava: std({ color: 0x8b8370 }),
    metal: std({ color: 0x9a9fa3, roughness: 0.5, metalness: 0.6 }),                       // acero galvanizado
    farola: std({ vertexColors: true, roughness: 0.45, metalness: 0.8 }),
    lente: std({ color: 0xdfe3e6, roughness: 0.25, emissive: 0xffe2b0, emissiveIntensity: 0 }),
    placa: std({ roughness: 0.42, alphaTest: 0.5 }),
    dorso: std({ roughness: 0.5, metalness: 0.6, alphaTest: 0.5 }),
    corteza: std({ color: 0x5c4a38 }),
    hojas: std({ color: 0xffffff, vertexColors: true, roughness: 0.82, side: THREE.DoubleSide, alphaTest: 0.4 }),   // sin alphaToCoverage: deja huecos de transparencia en el lienzo
    cartel: std({ color: 0xffffff, alphaTest: 0.5, vertexColors: true }),
    seto: std({ color: 0x3a5226, roughness: 0.9 }),
    hierbajo: std({ color: 0xffffff, alphaTest: 0.4 }),
    pared: std({ color: 0xe6e0d2, roughness: 0.92, emissive: 0xffffff, emissiveIntensity: 0 }),
    tejado: std({ color: 0xa5583a, roughness: 0.85, side: THREE.DoubleSide }),
    chapa: std({ color: 0xffffff, roughness: 0.7, side: THREE.DoubleSide, vertexColors: true }),          // naves: chapa lacada
  };
  sombreaAsfalto(M.asfalto, U, !alta); sombreaTerreno(M.terreno, UT, !alta); sombreaCesped(M.cesped, U, !alta); sombreaHojas(M.hojas); M.sombraCopas = materialSombraCopas();

  // --- máscara de marcas viales: primero una rápida de 2048; la fina se pinta después, por teselas ---
  const lzTesela = lienzoNuevo(1, 1);
  function mascara(PX, T, alTerminarTesela) { // devuelve los píxeles (un byte por píxel); fila 0 = norte
    const out = new Uint8Array(PX * PX), ppm = PX / lado;
    lzTesela.width = lzTesela.height = T;
    const ctx = lzTesela.getContext('2d', { willReadFrequently: true });
    const tesela = (tx, ty) => {
      pintaSuelo(ctx, g, B, lado, ppm, PX / 2 - tx * T, PX / 2 - ty * T, false);
      const d = ctx.getImageData(0, 0, T, T).data;
      for (let y = 0; y < T; y++) { let o = (ty * T + y) * PX + tx * T, i = y * T * 4; for (let x = 0; x < T; x++, i += 4) out[o++] = d[i]; }
    };
    const n = PX / T;
    if (!alTerminarTesela) { for (let ty = 0; ty < n; ty++) for (let tx = 0; tx < n; tx++) tesela(tx, ty); return out; }
    return (async () => { for (let ty = 0; ty < n; ty++) for (let tx = 0; tx < n; tx++) { if (liberado) return null; tesela(tx, ty); await pausa(); } return out; })();
  }
  const ponMascara = (datos, PX) => {
    const vieja = U.tMarcas.value, t = texDatos(datos, PX, PX, THREE.RedFormat);
    U.tMarcas.value = t;
    if (vieja) { vieja.dispose(); texturas.splice(texturas.indexOf(vieja), 1); }
  };
  const PX0 = Math.min(2048, PXM);
  ponMascara(mascara(PX0, PX0), PX0);

  // --- cadenas de borde hasta donde haga falta, con estaciones de más donde el bordillo se hunde ---
  const rFin = CI ? CI.radio : B.aRecta + 18, cortes = [0, 1.2, 2.5, 3.8, 5].map(d => rFin + d);
  const cadena = (q, d, A, conCortes) => {
    if (X) return B.cadena(q, d, A, conCortes ? cortes : null);
    const e = B.bordeEnt(d).map(p => [p[0], p[1]]), s = B.bordeSal(d).map(p => [p[0], p[1]]);
    e[0][0] = A; s[s.length - 1][0] = A;
    if (conCortes) {
      e.splice(1, 0, ...cortes.filter(a => a > e[1][0] + 0.2 && a < A).reverse().map(a => [a, e[0][1]]));
      const u = s.length - 1; s.splice(u, 0, ...cortes.filter(a => a > s[u - 1][0] + 0.2 && a < A).map(a => [a, s[u][1]]));
    }
    return sinRepetidos([...e.map(p => gira(p, q)), ...arcoPts(0, 0, Rout - d, q * Math.PI / 2 + B.E.th, (q + 1) * Math.PI / 2 - B.S.th), ...s.map(p => gira(p, q + 1))]);
  };
  // estaciones de una línea: punto, normal hacia la derecha (hacia fuera de la calzada), inglete y distancia recorrida
  const estaciones = pts => {
    const E = []; let s = 0;
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i]; let n0 = null, n1 = null;
      if (i > 0) { const dx = p[0] - pts[i - 1][0], dy = p[1] - pts[i - 1][1], L = Math.hypot(dx, dy); n0 = [dy / L, -dx / L]; s += L; }
      if (i < pts.length - 1) { const dx = pts[i + 1][0] - p[0], dy = pts[i + 1][1] - p[1], L = Math.hypot(dx, dy); n1 = [dy / L, -dx / L]; }
      const m = n0 && n1 ? [n0[0] + n1[0], n0[1] + n1[1]] : (n0 || n1), L = Math.hypot(m[0], m[1]) || 1, ux = m[0] / L, uy = m[1] / L;
      const k = n0 && n1 ? 1 / Math.max(0.6, ux * n0[0] + uy * n0[1]) : 1;
      E.push({ x: p[0], y: p[1], ux, uy, k, s, f: 1 - suave((Math.max(Math.abs(p[0]), Math.abs(p[1])) - rFin) / 5) });
    }
    return E;
  };
  // cinta a lo largo de unas estaciones: tramo(p) → [[fuera0, alto0], [fuera1, alto1]]
  const cinta = (A, E, tramo, v0 = 0) => {
    const i0 = A.n;
    E.forEach((p, i) => {
      const [[e0, h0], [e1, h1]] = tramo(p), de = e1 - e0, dh = h1 - h0, L = Math.hypot(de, dh) || 1, nf = -dh / L, nu = de / L;
      A.v(p.x + p.ux * p.k * e0, h0, -(p.y + p.uy * p.k * e0), p.ux * nf, nu, -p.uy * nf, p.s, v0);
      A.v(p.x + p.ux * p.k * e1, h1, -(p.y + p.uy * p.k * e1), p.ux * nf, nu, -p.uy * nf, p.s, v0 + L);
      if (i) { const a = i0 + i * 2 - 2; A.idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    });
  };

  // --- 1. asfalto: el centro (lo que cubre la máscara) y los brazos, que repiten los últimos 30 m pintados ---
  {
    const A = new Acu(); A.uvM = [];
    const contorno = []; for (let q = 0; q < 4; q++) contorno.push(...cadena(q, -ARCEN, medio));
    A.poligono(X ? sinRepetidos(contorno) : contorno);
    for (let i = 0; i < A.n; i++) A.uvM.push(0.5 + A.pos[i * 3] / lado, 0.5 + A.pos[i * 3 + 2] / lado);
    for (let q = 0; q < 4; q++) for (let k = 0; medio + PERIODO * k < LEJOS - 0.01; k++) {
      if (X && !B.hay(q)) break;                                         // cruce en T: ese brazo no existe
      const A0 = medio + PERIODO * k, A1 = A0 + PERIODO, i0 = A.n, bS = X ? B.bSq(q) : B.bS, bE = X ? B.bEq(q) : B.bE;
      for (const [a, b] of [[A0, -(bS + ARCEN)], [A1, -(bS + ARCEN)], [A1, bE + ARCEN], [A0, bE + ARCEN]]) {
        const p = gira([a, b], q), o = gira([a - PERIODO * (k + 1), b], q);
        A.v(p[0], 0, -p[1], 0, 1, 0, p[0], p[1]); A.uvM.push(0.5 + o[0] / lado, 0.5 - o[1] / lado);
      }
      A.idx.push(i0, i0 + 1, i0 + 2, i0, i0 + 2, i0 + 3);
    }
    malla(A.geo(), M.asfalto, 'asfalto');
  }

  // --- 2. bordillo y berma por fuera del asfalto, y el terreno llano de cada cuadrante ---
  const alturaLoma = (x, y) => { // lomas que tapan el horizonte, más allá del final de las carreteras
    const r = Math.hypot(x, y), th = Math.atan2(y, x), rc = LEJOS * 0.96 / Math.max(Math.abs(Math.cos(th)), Math.abs(Math.sin(th)));
    const t = (r - rc) / (TERRENO - rc); if (t <= 0) return 0;
    const o = 0.5 + 0.5 * Math.sin(th * 3 + 1.3 + N) * Math.sin(th * 5 + 0.4) + 0.22 * Math.sin(th * 11 + 2.1);
    return (24 + 34 * Math.max(0, o)) * suave(t * 2.4) * (1 + 0.22 * Math.sin(r * 0.011 + th * 7));
  };
  const bordes = [];   // estaciones del borde del asfalto de cada cuadrante (para sembrar hierbajos)
  {
    const Ab = new Acu(), Ag = new Acu(), At = new Acu(), Aa = new Acu();
    const alto = p => 0.012 + BORD_AL * p.f;
    const acera = p => (X && !CI ? Math.max(0.002, ACERA * p.f) : 0);           // en el cruce, acera de losa detrás del bordillo; se acaba donde el bordillo se hunde
    for (let q = 0; q < 4; q++) {
      const E = estaciones(cadena(q, -ARCEN, LEJOS, true)); bordes.push(E);
      cinta(Ab, E, p => [[0, 0], [0.02, alto(p) * 0.8]], 0);
      cinta(Ab, E, p => [[0.02, alto(p) * 0.8], [0.055, alto(p)]], 0.125);       // canto matado
      cinta(Ab, E, p => [[0.055, alto(p)], [BORD_AN, alto(p)]], 0.17);
      if (X && !CI) cinta(Aa, E, p => [[BORD_AN, alto(p)], [BORD_AN + acera(p), alto(p)]]);
      cinta(Ag, E, p => [[BORD_AN + acera(p), alto(p)], [FUERA + acera(p), 0]]);
      const c = X ? B.cierre(q, LEJOS) : [gira([LEJOS, LEJOS], q)];
      At.poligono([...E.map(p => [p.x + p.ux * p.k * (FUERA + acera(p)), p.y + p.uy * p.k * (FUERA + acera(p))]), ...c]);
    }
    if (X && !CI) malla(Aa.geo(), M.adoquin, 'aceras');
    // lomas: malla en abanico desde el cuadrado llano hasta TERRENO, y una falda llana muy grande alrededor
    const nT = 144, ts = [0, 0.03, 0.08, 0.15, 0.24, 0.35, 0.5, 0.7, 1], i0 = At.n;
    for (let i = 0; i <= nT; i++) {
      const th = i / nT * TAU, c = Math.cos(th), s = Math.sin(th), rc = LEJOS * 0.96 / Math.max(Math.abs(c), Math.abs(s));
      for (let j = 0; j <= ts.length; j++) {
        const r = j < ts.length ? rc + (TERRENO - rc) * ts[j] : 3200, x = r * c, y = r * s;
        At.v(x, j === 0 ? -0.6 : j < ts.length ? alturaLoma(x, y) : alturaLoma(x, y) * 0.3 - 6, -y, 0, 1, 0, x, y);
      }
    }
    const nJ = ts.length + 1;
    for (let i = 0; i < nT; i++) for (let j = 0; j < nJ - 1; j++) { const a = i0 + i * nJ + j, b = a + nJ; At.idx.push(a, a + 1, b, a + 1, b + 1, b); }
    const gt = At.geo(); gt.computeVertexNormals();
    malla(Ab.geo(), M.bordillo, 'bordillo', true);
    malla(Ag.geo(), M.grava, 'berma');
    malla(gt, M.terreno, 'terreno');
  }

  // --- 3. isletas ---
  // 3a. isletas separadoras, levantadas 15 cm: adoquín arriba y bordillo de hormigón en el canto
  const isletas = [];
  if (!X) for (let q = 0; q < 4; q++) isletas.push(B.isleta.map(p => gira(p, q)));
  if (!X) {
    const formas = isletas.map(pl => new THREE.Shape(pl.map(p => new THREE.Vector2(p[0], p[1]))));
    const geo = new THREE.ExtrudeGeometry(formas, { depth: ALTO_ISLETA - 0.03, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelOffset: -0.03, bevelSegments: 1, curveSegments: 1 });
    malla(geo.rotateX(-Math.PI / 2), [M.adoquin, M.bordillo], 'isletas-separadoras', true);
  }
  // 3b. isleta central: bordillo, corona adoquinada y césped algo abombado
  const Rg = R0 - 0.3, Rc = Rg - 1.1, domo = r => 0.15 + 0.4 * (1 - Math.min(1, r / Rg) ** 2);
  if (!X) {
    const perfil = [[R0, -0.03], [R0, 0.13], [R0 - 0.03, 0.16], [Rg - 0.02, 0.16], [Rg - 0.02, 0.1]].map(p => new THREE.Vector2(p[0], p[1]));
    const gb = new THREE.LatheGeometry(perfil, 128), Ub = gb.attributes.uv;
    for (let i = 0; i < Ub.count; i++) Ub.setXY(i, Ub.getX(i) * Math.round(TAU * R0 / 2) * 2, Ub.getY(i) * 0.5);   // en metros: una junta cada metro
    malla(gb, M.bordillo, 'bordillo-central', true);
    const planoUV = geo => { const P = geo.attributes.position, Uv = geo.attributes.uv; for (let i = 0; i < P.count; i++) Uv.setXY(i, P.getX(i), -P.getZ(i)); return geo; };
    malla(planoUV(new THREE.LatheGeometry([[Rg - 0.02, domo(Rg)], [Rc, domo(Rc)]].map(p => new THREE.Vector2(p[0], p[1])), 128)), M.adoquin, 'corona-central');
    const pd = []; for (let i = 0; i <= 14; i++) { const r = Rc * (1 - i / 14); pd.push(new THREE.Vector2(Math.max(r, 0.001), domo(r))); }
    malla(planoUV(new THREE.LatheGeometry(pd, 96)), M.cesped, 'cesped-central');
  }

  // --- 4. señales: todas las placas en una malla (más otra para los dorsos) y los postes en una malla repetida ---
  const postes = [];   // matrices de los postes de señal (cilindro de 1 m de alto y 35 mm de radio)
  {
    const Af = new Acu(), Ad = new Acu(), o = new THREE.Object3D(), h = new THREE.Object3D(); o.add(h);
    const uvCelda = t => { const [cx, cy, cw, ch] = CELDA[t]; return (u, v) => [(cx + u * cw) / 2048, 1 - (cy + (1 - v) * ch) / 1024]; };
    // Señal en el punto (x, y) del plano de sim.js, mirando hacia «hacia» (vector del plano). placas: [{ t, y }]
    const senal = (x, y, hacia, placas, pies, suelo = 0) => {
      o.position.set(x, suelo, -y); o.rotation.y = Math.atan2(hacia[0], -hacia[1]);
      for (const [px, alto] of pies) { h.position.set(px, -0.1, -0.045); h.rotation.set(0, 0, 0); h.scale.set(1, alto + 0.1, 1); o.updateMatrixWorld(true); postes.push(h.matrixWorld.clone()); }
      h.scale.set(1, 1, 1);
      for (const pl of placas) {
        const an = pl.t === 'panel' ? 1.6 : 0.96, al = pl.t === 'panel' ? 0.4 : 0.96;
        h.position.set(0, pl.y, 0); h.rotation.set(0, 0, 0); o.updateMatrixWorld(true); Af.suma(new THREE.PlaneGeometry(an, al), h.matrixWorld, uvCelda(pl.t));
        h.position.set(0, pl.y, -0.008); h.rotation.set(0, Math.PI, 0); o.updateMatrixWorld(true); Ad.suma(new THREE.PlaneGeometry(an, al), h.matrixWorld, uvCelda(pl.t));
      }
    };
    // cruce: ceda el paso (R-1) o stop (R-2) en la acera, a la derecha de quien llega, a la altura de la línea
    if (X) for (let q = 0; q < 4; q++) {
      if (!B.hay(q) || !g.senal[q]) continue;
      const p = B.poste(q, g.sem ? 1.7 : 0.3);
      senal(p[0], p[1], gira([1, 0], q), [{ t: g.senal[q] === 'stop' ? 'R2' : 'R1', y: 2.72 }], [[0, 3.1]], BORD_AL);
    }
    for (let q = 0; q < 4 && !X; q++) {
      const u = gira([1, 0], q);
      // ceda el paso (R-1) y, debajo, sentido giratorio obligatorio (R-402): a la derecha de la entrada, junto al anillo
      const an = -Math.PI / 2 + 0.65 * (-Math.PI / 2 + B.E.th), rr = Math.max(0.6, B.E.Rf - ARCEN - 0.9);
      const p1 = gira([B.E.ac + rr * Math.cos(an), B.bE + B.E.Rf + rr * Math.sin(an)], q);
      senal(p1[0], p1[1], u, [{ t: 'R402', y: 1.95 }, { t: 'R1', y: 2.84 }], [[0, 3.22]]);
      // peligro, glorieta (P-4): unos 50 m antes de la línea de ceda el paso
      const p2 = gira([Rout + 50, B.bE + ARCEN + 1.2], q);
      senal(p2[0], p2[1], u, [{ t: 'P4', y: 2.2 }], [[0, 2.62]]);
      // panel direccional en la isleta central, enfrente de los carriles de entrada
      const bp = med + nEnt * w / 2, rp = R0 - 1.7, ap = Math.sqrt(Math.max(1, rp * rp - bp * bp)), p3 = gira([ap, bp], q);
      senal(p3[0], p3[1], u, [{ t: 'panel', y: 0.95 }], [[-0.55, 1.1], [0.55, 1.1]], domo(rp));
    }
    const atlas = atlasSenales();
    M.placa.map = texLienzo(atlas); M.dorso.map = texLienzo(lienzoDorso(atlas));
    malla(Af.geo(), M.placa, 'senales', true, false); malla(Ad.geo(), M.dorso, 'senales-dorso', false, false);
  }

  // --- 4b. semáforos del cruce: báculo y caja en una malla; cada luz es una malla suelta con su material (ponTiempo las enciende) ---
  const semaforos = [];
  if (X && g.sem) {
    const A = new Acu(true), lente = new THREE.CylinderGeometry(0.1, 0.1, 0.03, 20).rotateX(Math.PI / 2);
    const LUZ = { rojo: [0x3a0e0a, 0xff2412, 3.34], ambar: [0x3a2a08, 0xffa200, 3.04], verde: [0x0a2e14, 0x18ff62, 2.74] };
    A.c = [0.05, 0.07, 0.06];
    for (let q = 0; q < 4; q++) {
      if (!B.hay(q)) continue;
      const u = gira([1, 0], q), p = B.poste(q, 0.5), giro = Math.atan2(u[0], -u[1]), h0 = BORD_AL;
      cil(A, V3(p[0], h0 - 0.1, -p[1]), V3(p[0], h0 + 3.62, -p[1]), 0.07, 0.06, 10, true);                              // báculo
      caja(A, p[0] + u[0] * 0.17, h0 + 3.04, -(p[1] + u[1] * 0.17), 0.34, 1.0, 0.24, giro);                                // caja de las tres luces
      const lentes = {};
      for (const k in LUZ) {
        const mat = lentes[k] = std({ color: LUZ[k][0], emissive: LUZ[k][1], emissiveIntensity: 0, roughness: 0.3 });
        const m = new THREE.Mesh(lente, mat); m.name = 'semaforo-' + k + '-' + q;
        m.position.set(p[0] + u[0] * 0.3, h0 + LUZ[k][2], -(p[1] + u[1] * 0.3)); m.rotation.y = giro; grupo.add(m);
      }
      semaforos.push({ q, lentes, x: p[0] + u[0] * 0.3, y: h0 + 3.04, z: -(p[1] + u[1] * 0.3) });
    }
    malla(A.geo(), M.farola, 'semaforos', true);
  }
  // luces de los semáforos en el segundo t de la escena (g.luz es la misma función que usa la simulación)
  function ponTiempo(t) {
    for (const s of semaforos) {
      const l = g.luz(s.q, t), on = { rojo: l === 'rojo', ambar: l === 'ambar' || (l === 'ambarInt' && ((t % 1) + 1) % 1 < 0.5), verde: l === 'verde' };
      for (const k in on) s.lentes[k].emissiveIntensity = on[k] ? 3.2 : 0;
    }
  }
  ponTiempo(0);

  // --- 5. farolas: fuste galvanizado, brazo y luminaria con lente (se enciende con ponAmbiente('noche')) ---
  const farolas = [];
  {
    const A = new Acu(true), L = new Acu(), GALV = [0.56, 0.58, 0.6], GRIS = [0.16, 0.17, 0.18];
    for (let q = 0; q < 4; q++) {
      const pf = X ? B.farola(q) : null, h0 = X || CI ? BORD_AL : 0;         // en el cruce, en la acera de cada esquina
      const al = X ? Math.atan2(pf[1], pf[0]) : q * Math.PI / 2 + Math.PI / 4, r = X ? Math.hypot(pf[0], pf[1]) : Rout + ARCEN + 2.4;
      const m = new THREE.Matrix4().makeRotationY(al + Math.PI).setPosition(r * Math.cos(al), h0, -r * Math.sin(al)), i0 = A.n, j0 = L.n;
      A.c = GALV;
      cil(A, V3(0, 0, 0), V3(0, 0.3, 0), 0.15, 0.13, 12, true);                         // placa de anclaje y base
      cil(A, V3(0, 0.3, 0), V3(0, 8, 0), 0.1, 0.06, 12);                                // fuste troncocónico
      cil(A, V3(0, 7.86, 0), V3(0.5, 7.96, 0), 0.045, 0.042, 8); cil(A, V3(0.5, 7.96, 0), V3(1.5, 7.95, 0), 0.042, 0.04, 8);   // brazo
      const luce = !g.farolas || g.farolas.includes(q), LL = luce ? L : A;      // g.farolas: qué esquinas se encienden de noche
      A.c = GRIS;
      A.suma(new THREE.SphereGeometry(1, 14, 8), new THREE.Matrix4().makeScale(0.43, 0.085, 0.17).setPosition(1.75, 7.92, 0));   // luminaria
      caja(A, 1.42, 7.94, 0, 0.16, 0.09, 0.1);
      LL.suma(new THREE.BoxGeometry(0.5, 0.03, 0.2), new THREE.Matrix4().setPosition(1.75, 7.855, 0));                         // lente
      // lleva lo recién añadido a su sitio
      const v = new THREE.Vector3();
      for (const [X, k0] of [[A, i0], [L, j0]]) for (let i = k0; i < X.n; i++) {
        v.set(X.pos[i * 3], X.pos[i * 3 + 1], X.pos[i * 3 + 2]).applyMatrix4(m); X.pos[i * 3] = v.x; X.pos[i * 3 + 1] = v.y; X.pos[i * 3 + 2] = v.z;
        v.set(X.nor[i * 3], X.nor[i * 3 + 1], X.nor[i * 3 + 2]).transformDirection(m); X.nor[i * 3] = v.x; X.nor[i * 3 + 1] = v.y; X.nor[i * 3 + 2] = v.z;
      }
      if (luce) farolas.push({ x: (r - 1.75) * Math.cos(al), y: 7.82 + h0, z: -(r - 1.75) * Math.sin(al) });
    }
    malla(A.geo(), M.farola, 'farolas', true); malla(L.geo(), M.lente, 'farolas-lente', false, false);
  }

  // --- 6. barrera de seguridad (bionda) en los brazos, lejos de las bocas ---
  {
    const A = new Acu(), perfil = [[0, 0.46], [0.05, 0.5], [0.05, 0.55], [0, 0.61], [0.05, 0.67], [0.05, 0.72], [0, 0.76]];
    const tramo = (q, sg, a0, a1) => { // sg = +1 lado de la entrada, −1 lado de la salida
      const b = sg * ((X ? B.bEq(q) : sg > 0 ? B.bE : B.bS) + ARCEN + 0.72), est = [[a0 - 4, -0.44], [a0, 0], [a1, 0], [a1 + 4, -0.44]];
      const P = (a, dentro, alto) => { const p = gira([a, b - sg * dentro], q); return [p[0], alto, -p[1]]; };
      for (let i = 1; i < est.length; i++) for (let k = 1; k < perfil.length; k++) {
        const [aA, hA] = est[i - 1], [aB, hB] = est[i], [d0, y0] = perfil[k - 1], [d1, y1] = perfil[k];
        A.cuad(P(aA, d0, y0 + hA), P(aB, d0, y0 + hB), P(aB, d1, y1 + hB), P(aA, d1, y1 + hA), [[aA, y0 * 3], [aB, y0 * 3], [aB, y1 * 3], [aA, y1 * 3]], true);
      }
      for (let a = a0; a <= a1 + 0.01; a += 4) { const p = gira([a, b + sg * 0.07], q); postes.push(new THREE.Matrix4().makeScale(1.5, 0.74, 1.5).setPosition(p[0], -0.04, -p[1])); }
    };
    for (let q = 0; q < 4 && !CI; q++) { if (X && !B.hay(q)) continue; const a0 = B.aRecta + 34; tramo(q, 1, a0, a0 + (q % 2 ? 28 : 44)); if (q % 2 === 0) tramo(q, -1, a0 + 8, a0 + 36); }
    malla(A.geo(), M.metal, 'bionda', true);
    const im = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.035, 0.035, 1, 10).translate(0, 0.5, 0), M.metal, postes.length);
    postes.forEach((m, i) => im.setMatrixAt(i, m)); im.name = 'postes'; im.castShadow = true; im.receiveShadow = true; grupo.add(im);
  }

  // --- 7. edificios lejanos (naves y casas), fuera de cualquier línea de visión de las bocas ---
  const edificios = CI ? [] : [   // x, y, ancho, fondo, alto de muro, alto de cumbrera, giro, tipo
    [108, 94, 38, 20, 7.5, 2.4, 0.12, 'nave'], [152, 68, 26, 16, 6.5, 2, 0.12, 'nave'],
    [-94, -86, 11, 9, 6, 2.2, 0.3, 'casa'], [-116, -70, 10, 8, 3, 1.8, 0.3, 'casa'], [-80, -112, 12, 9, 6, 2.2, -0.2, 'casa'], [-128, -104, 9, 8, 3, 1.8, 0.9, 'casa'],
    [-120, 98, 16, 9, 6, 2.4, -0.25, 'casa'], [-100, 121, 9, 7, 3, 1.7, 1.3, 'casa'], [98, -112, 12, 9, 6, 2.2, 0.4, 'casa'], [124, -96, 9, 7, 3, 1.6, 0.4, 'casa'],
  ];
  {
    const Ap = new Acu(), At = new Acu(), Ac = new Acu(true), v = new THREE.Vector3();
    for (const [x, y, an, fo, hm, hc, giro, tipo] of edificios) {
      const m = new THREE.Matrix4().makeRotationY(giro).setPosition(x, 0, -y), P = (lx, ly, lz) => { v.set(lx, ly, lz).applyMatrix4(m); return [v.x, v.y, v.z]; };
      const pared = tipo === 'nave' ? Ac : Ap, techo = tipo === 'nave' ? Ac : At, ku = tipo === 'nave' ? 1 / 3 : 1 / 8, kv = tipo === 'nave' ? 1 / 3 : 1 / 6;
      const hx = an / 2, hz = fo / 2, esq = [[-hx, hz], [hx, hz], [hx, -hz], [-hx, -hz]];
      let u0 = Math.round(rng() * 3) * 4 * ku;
      Ac.c = [0.46, 0.38, 0.24];                                  // naves: chapa lacada en crema, cubierta gris y portón verde
      for (let i = 0; i < 4; i++) { // los cuatro muros (por fuera)
        const a = esq[i], b = esq[(i + 1) % 4], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
        pared.cuad(P(a[0], -0.3, a[1]), P(b[0], -0.3, b[1]), P(b[0], hm, b[1]), P(a[0], hm, a[1]), [[u0, -0.3 * kv], [u0 + L * ku, -0.3 * kv], [u0 + L * ku, hm * kv], [u0, hm * kv]]);
        u0 += L * ku;
      }
      for (const s of [-1, 1]) { // hastiales (la cumbrera va a lo largo)
        const i0 = pared.n, k = tipo === 'nave' ? ku : 0.02;   // en las casas, sin ventanas en el triángulo
        const pts = [[s * hx, hm, s * hz], [s * hx, hm, -s * hz], [s * hx, hm + hc, 0]];
        pts.forEach((p, i) => { const W = P(...p); v.set(s, 0, 0).transformDirection(m); pared.v(W[0], W[1], W[2], v.x, v.y, v.z, 0.02 + p[2] * k, 0.02 + (p[1] - hm) * k * 0.5); });
        pared.idx.push(i0, i0 + 1, i0 + 2);
      }
      const al = 0.5, kt = 1 / 3;   // alero
      Ac.c = [0.13, 0.14, 0.15];
      for (const s of [-1, 1]) {
        const y0 = hm - al * hc / hz, lf = Math.hypot(hz + al, hc + al * hc / hz);
        techo.cuad(P(-s * (hx + al), y0, s * (hz + al)), P(s * (hx + al), y0, s * (hz + al)), P(s * (hx + al), hm + hc, 0), P(-s * (hx + al), hm + hc, 0), [[0, 0], [(an + 2 * al) * kt, 0], [(an + 2 * al) * kt, lf * kt], [0, lf * kt]]);
      }
    }
    for (const [x, y, an, fo, hm, , giro, tipo] of edificios) if (tipo === 'nave') { // portón en la fachada larga
      const m = new THREE.Matrix4().makeRotationY(giro).setPosition(x, 0, -y), P = (lx, ly, lz) => { v.set(lx, ly, lz).applyMatrix4(m); return [v.x, v.y, v.z]; }, z = -fo / 2 - 0.04, x0 = -an * 0.2;
      Ac.c = [0.03, 0.09, 0.07]; Ac.cuad(P(x0 + 5, 0, z), P(x0, 0, z), P(x0, Math.min(4.6, hm - 1), z), P(x0 + 5, Math.min(4.6, hm - 1), z), [[0, 0], [1.7, 0], [1.7, 1.5], [0, 1.5]]);
    }
    malla(Ap.geo(), M.pared, 'casas', true); malla(At.geo(), M.tejado, 'tejados', true); malla(Ac.geo(), M.chapa, 'naves', true);
  }

  // --- 8. vegetación: dónde va cada cosa (las mallas se montan al llegar las texturas de hojas) ---
  // Regla de visibilidad: nada alto a menos de «lim» metros del eje de un brazo ni a menos de Rout + 40 m del centro
  // (salvo el arbolillo de la isleta, de copa alta y tronco fino); las hileras junto a la carretera empiezan a 112 m.
  const Bx = Math.max(B.bE, B.bS) + ARCEN + 3, lim = Bx + 16;
  const arboles = { redondo: [], chopo: [], pino: [] }, lejanos = [], matas = [], setos = [];
  {
    const TINTES = { redondo: [[0.62, 0.78, 0.5], [0.72, 0.84, 0.52], [0.55, 0.7, 0.46]], chopo: [[0.66, 0.84, 0.48], [0.76, 0.86, 0.46]], pino: [[0.8, 0.92, 0.78], [0.7, 0.85, 0.7]] };
    const tinte = t => TINTES[t][rng() * TINTES[t].length | 0];
    const ocupado = (x, y, d) => {
      for (const e of edificios) if (Math.hypot(x - e[0], y - e[1]) < Math.max(e[2], e[3]) * 0.75 + d) return true;
      for (const t in arboles) for (const a of arboles[t]) if (Math.hypot(x - a.x, y - a.y) < d) return true;
      return false;
    };
    const pon = (lista, t, x, y, s, extra) => (CI && Math.max(Math.abs(x), Math.abs(y)) < CI.radio + 12 ? 0 : lista.push({ t, x, y, s, giro: rng() * TAU, c: tinte(t), ...extra }));      // en ciudad, solo lo de más allá de las últimas casas
    // el arbolillo del centro de la isleta (un olivo): copa por encima de la vista de los conductores
    if (!X && op.arbolCentral !== false) arboles.redondo.push({ t: 'redondo', x: 0, y: 0, s: 0.5, giro: 1, c: [0.74, 0.8, 0.7], suelo: domo(0) - 0.05 });
    // árboles de paseo junto a la calzada. La cámara de partida mira desde el sureste: donde circulan los vehículos van
    // en el lado de enfrente (norte y oeste), así nunca quedan entre la cámara y un coche; en el lado del sol, que es el
    // que echa sombra en el asfalto, solo más allá de donde empiezan los recorridos y en los dos brazos del fondo.
    if (op.arbolesPaseo !== false) for (let q = 0; q < 4; q++) {
      if (X && !B.hay(q)) continue;
      const aV = B.aRecta + (g.largo || 60) + 6;
      for (const [sg, a0, a1] of [[q < 2 ? 1 : -1, Rout + 30, 106], [q < 2 ? -1 : 1, aV, q === 1 || q === 2 ? 112 : 0]]) {
        const b0 = (X ? (sg > 0 ? B.bEq(q) : B.bSq(q)) + ACERA : sg > 0 ? B.bE : B.bS) + ARCEN + 2.6;
        for (let a = a0; a < a1; a += alta ? 11 : 17) {
          const p = gira([a + (rng() - 0.5) * 3, sg * (b0 + rng() * 0.8)], q);
          if (!ocupado(p[0], p[1], 5)) pon(arboles.redondo, 'redondo', p[0], p[1], 1 + rng() * 0.2);
        }
      }
    }
    // bosquetes en los cuadrantes
    for (let i = 0, n = CI ? 0 : alta ? 42 : 22, k = 0; i < n && k < 2000; k++) {
      const r = Rout + 40 + rng() * 125, an = rng() * TAU, x = r * Math.cos(an), y = r * Math.sin(an), t = rng() < 0.5 ? 'redondo' : rng() < 0.55 ? 'pino' : 'chopo';
      if (Math.abs(x) < lim || Math.abs(y) < lim || ocupado(x, y, 7)) continue;
      pon(arboles[t], t, x, y, 0.8 + rng() * 0.45); i++;
    }
    // hileras junto a las carreteras: chopos en los brazos este y oeste, pinos sueltos en los del norte y el sur
    for (let q = 0; q < 4; q++) for (let a = 112 + (q % 2) * 6; a < LEJOS + 60; a += q % 2 ? 19 : 14) for (const sg of [-1, 1]) {
      if (X && !B.hay(q)) continue;
      if (q % 2 && rng() < 0.35) continue;
      const t = q % 2 ? 'pino' : 'chopo', p = gira([a + (rng() - 0.5) * (q % 2 ? 8 : 1.5), sg * (Bx + 6 + (q % 2 ? rng() * 9 : rng()))], q), s = 0.85 + rng() * 0.3;
      if (a < (alta ? 200 : 150)) pon(arboles[t], t, p[0], p[1], s); else pon(lejanos, t, p[0], p[1], s);
    }
    // arboledas lejanas en el llano, por grupos
    for (let i = 0, n = alta ? 46 : 26; i < n; i++) {
      const r = 185 + rng() * 300, an = rng() * TAU, cx = r * Math.cos(an), cy = r * Math.sin(an), t = rng() < 0.45 ? 'redondo' : rng() < 0.6 ? 'pino' : 'chopo';
      for (let k = 3 + rng() * 9 | 0; k > 0; k--) {
        const x = cx + (rng() + rng() - 1) * 26, y = cy + (rng() + rng() - 1) * 26;
        if (Math.min(Math.abs(x), Math.abs(y)) < 28 || Math.max(Math.abs(x), Math.abs(y)) > LEJOS - 6 || Math.hypot(x, y) < 175) continue;
        pon(lejanos, t, x, y, 0.85 + rng() * 0.5);
      }
    }
    // cinturón de arbolado al pie de las lomas y ladera arriba
    for (let i = 0, n = alta ? 520 : 300; i < n; i++) {
      const th = rng() * TAU, c = Math.cos(th), s = Math.sin(th), rc = LEJOS * 0.96 / Math.max(Math.abs(c), Math.abs(s)), r = rc + 4 + rng() * rng() * 260, x = r * c, y = r * s;
      if (Math.min(Math.abs(x), Math.abs(y)) < 14 && r < LEJOS + 40) continue;
      const t = rng() < 0.5 ? 'redondo' : rng() < 0.6 ? 'pino' : 'chopo';
      pon(lejanos, t, x, y, 1.1 + rng() * 0.8);
    }
    // matas bajas en la isleta central: no llegan a la altura de los ojos de un conductor (1,18 m)
    for (let i = 0; i < 38 && !X; i++) {
      const r = 1.8 + Math.sqrt(rng()) * Math.max(1, R0 - 6.3), an = rng() * TAU, s = 0.55 + rng() * 0.6, t = rng();
      matas.push({ x: r * Math.cos(an), y: r * Math.sin(an), suelo: domo(r) - 0.03, sx: s, sy: Math.min(0.3 + rng() * 0.25, 1 - domo(r)), sz: s * (0.8 + rng() * 0.4), giro: rng() * TAU, c: t < 0.22 ? [0.62, 0.5, 0.82] : t > 0.86 ? [2.3, 0.42, 0.4] : [0.42 + t * 0.25, 0.6 + t * 0.18, 0.38] });   // moradas, rojas y verdes
    }
    // matas sueltas por el campo: bajas (menos de 0,7 m), no tapan a nadie
    for (let i = 0, n = CI ? 0 : alta ? 150 : 70, k = 0; i < n && k < 3000; k++) {
      const r = Rout + 14 + rng() * 110, an = rng() * TAU, x = r * Math.cos(an), y = r * Math.sin(an), s = 0.45 + rng() * 0.6, t = rng();
      if (Math.abs(x) < Bx + 3 || Math.abs(y) < Bx + 3 || ocupado(x, y, 2.5)) continue;
      matas.push({ x, y, suelo: -0.03, sx: s, sy: 0.3 + rng() * 0.3, sz: s * (0.8 + rng() * 0.4), giro: rng() * TAU, c: [0.5 + t * 0.22, 0.6 + t * 0.12, 0.36 + t * 0.1] }); i++;
    }
    // setos de linde, paralelos a los brazos y lejos de las bocas
    for (let q = 0; q < 4; q++) {
      const sg = q % 2 ? -1 : 1, b = sg * (lim + 3), a0 = Rout + 52;
      for (let a = a0; a < a0 + 60 && !(X && !B.hay(q)) && !CI; a += 5) {
        const p = gira([a + 2.5, b], q), h = 1.15 + rng() * 0.25;
        setos.push({ x: p[0], y: p[1], h, giro: q * Math.PI / 2 });
      }
    }
  }
  // setos: cajas con textura de hojas apretadas
  {
    const A = new Acu();
    for (const s of setos) { const m = new THREE.Matrix4().makeRotationY(s.giro).setPosition(s.x, s.h / 2 - 0.05, -s.y); A.suma(new THREE.BoxGeometry(5.05, s.h, 0.95), m, (u, v) => [u * 3.3, v * s.h / 1.5]); }
    if (setos.length) malla(A.geo(), M.seto, 'setos', true);
  }
  const ciudad = CI ? montaCiudad(CI, { grupo, renderer, calidad: op.calidad === 'baja' ? 'baja' : alta ? 'alta' : 'media', M, anis, tDetalle, cadena: (q, d, A) => cadena(q, d, A) }) : null;
  // árboles y matas: mallas repetidas; se enseñan cuando llega la textura de hojas
  const especies = {}, vegetales = new THREE.Group(); vegetales.name = 'vegetacion'; vegetales.visible = false; grupo.add(vegetales);
  {
    const mt = new THREE.Matrix4(), qt = new THREE.Quaternion(), col = new THREE.Color(), rA = azar(31);
    // Dos niveles de detalle fijos (sin cálculo por fotograma): copa tupida cerca de la acción, copa de pocas tarjetas
    // más lejos; y a más de 135 m del centro, sin sombra (el mapa de sombras no llega).
    let sinDetalle = null;
    for (const t of ['redondo', 'chopo', 'pino']) {
      const e = especies[t] = creaArbol(t, rA, alta), dist = a => Math.hypot(a.x, a.y), rF = alta ? Rout + 62 : 0;
      const ligero = alta ? creaArbol(t, azar(63), false) : e; if (t === 'redondo') sinDetalle = ligero;
      const grupos = [['', e, a => dist(a) < rF], ['-medio', ligero, a => dist(a) >= rF && dist(a) < 135], ['-lejos', ligero, a => dist(a) >= rF && dist(a) >= 135]];
      for (const [suf, ge, vale] of grupos) {
        const L = arboles[t].filter(vale); if (!L.length) continue;
        const tr = new THREE.InstancedMesh(ge.tronco, M.corteza, L.length), co = new THREE.InstancedMesh(ge.copa, M.hojas, L.length);
        L.forEach((a, i) => {
          mt.compose(V3(a.x, a.suelo || 0, -a.y), qt.setFromAxisAngle(ARRIBA, a.giro), V3(a.s, a.s * (0.92 + (i % 5) * 0.04), a.s));
          tr.setMatrixAt(i, mt); co.setMatrixAt(i, mt); co.setColorAt(i, col.setRGB(a.c[0], a.c[1], a.c[2]));
        });
        tr.name = 'troncos-' + t + suf; co.name = 'copas-' + t + suf; tr.castShadow = co.castShadow = suf !== '-lejos'; co.customDepthMaterial = M.sombraCopas; tr.receiveShadow = co.receiveShadow = true;
        vegetales.add(tr, co);
      }
    }
    // mata: se ajusta para que mida 1 de alto y 1 de radio; así la escala de cada una es su tamaño en metros
    const geoMata = fina => { const Am = new Acu(true); follaje(Am, rA, { n: fina ? 30 : 13, c: [0, 0.25, 0], r: [1, 0.85, 1], lado: fina ? 0.85 : 1.25, uv: UV_HOJA, soloArriba: true });
    { let my = 0, mr = 0; for (let i = 0; i < Am.n; i++) { my = Math.max(my, Am.pos[i * 3 + 1]); mr = Math.max(mr, Math.hypot(Am.pos[i * 3], Am.pos[i * 3 + 2])); }
      for (let i = 0; i < Am.n; i++) { Am.pos[i * 3] /= mr; Am.pos[i * 3 + 1] = Math.max(0, Am.pos[i * 3 + 1]) / my; Am.pos[i * 3 + 2] /= mr; } }
      return Am.geo(); };
    // setos: tarjetas de hojas que sobresalen de la caja, por las dos caras y por arriba (módulo de 5 m, alto 1)
    if (setos.length) {
      const As = new Acu(true), n = alta ? 90 : 45, lh = alta ? 0.68 : 0.88, e = new THREE.Vector3(), f = new THREE.Vector3(), nr = new THREE.Vector3();
      for (let i = 0; i < n; i++) {
        const cara = rA() < 0.38 ? 0 : rA() < 0.5 ? 1 : -1, x = (rA() - 0.5) * 5, h = lh * (0.7 + rA() * 0.6) / 2, giro = rA() * TAU, i0 = As.n;   // 0 = arriba
        const cy = cara ? 0.08 + rA() * 0.86 : 0.98, cz = cara ? cara * (0.46 - rA() * 0.05) : (rA() - 0.5) * 0.9;
        nr.set((rA() - 0.5) * 0.9, cara ? 0.35 + (rA() - 0.5) * 0.6 : 1, cara || (rA() - 0.5) * 0.9).normalize();
        e.set(Math.cos(giro), Math.sin(giro), 0.01).cross(nr).normalize(); f.crossVectors(nr, e);
        const o = (cara ? 0.45 + 0.5 * cy : 1.02) * (0.82 + rA() * 0.36), m = rA() * 0.14; As.c = [o * (1 + m), o, o * (1 - m)];
        for (const [a, b, u, v] of [[-1, -1, UV_HOJA[0], UV_HOJA[1]], [1, -1, UV_HOJA[2], UV_HOJA[1]], [1, 1, UV_HOJA[2], UV_HOJA[3]], [-1, 1, UV_HOJA[0], UV_HOJA[3]]])
          As.v(x + (e.x * a + f.x * b) * h, cy + (e.y * a + f.y * b) * h * 0.8, cz + (e.z * a + f.z * b) * h, nr.x, nr.y, nr.z, u, v);
        As.idx.push(i0, i0 + 1, i0 + 2, i0, i0 + 2, i0 + 3);
      }
      const ims = new THREE.InstancedMesh(As.geo(), M.hojas, setos.length);
      setos.forEach((a, i) => { mt.compose(V3(a.x, -0.05, -a.y), qt.setFromAxisAngle(ARRIBA, a.giro + (i % 2 ? Math.PI : 0)), V3(1, a.h, 1)); ims.setMatrixAt(i, mt); ims.setColorAt(i, col.setRGB(0.62, 0.86, 0.46)); });
      ims.name = 'setos-hojas'; ims.castShadow = false; ims.receiveShadow = true; vegetales.add(ims);
    }
    // matas: las de la isleta, tupidas y con sombra; las del campo, ligeras y sin sombra
    const ponMatas = (lista, geo, nombre, sombra) => {
      if (!lista.length) return geo.dispose();
      const im = new THREE.InstancedMesh(geo, M.hojas, lista.length);
      lista.forEach((a, i) => { mt.compose(V3(a.x, a.suelo, -a.y), qt.setFromAxisAngle(ARRIBA, a.giro), V3(a.sx, a.sy, a.sz)); im.setMatrixAt(i, mt); im.setColorAt(i, col.setRGB(a.c[0], a.c[1], a.c[2])); });
      im.name = nombre; im.castShadow = sombra; im.receiveShadow = true; vegetales.add(im);
    };
    if (ciudad) vegetales.add(ciudad.planta(especies.redondo, alta ? sinDetalle : especies.redondo, geoMata(false)));
    const enIsleta = a => !X && Math.hypot(a.x, a.y) < R0;
    ponMatas(matas.filter(enIsleta), geoMata(alta), 'matas-isleta', true); ponMatas(matas.filter(a => !enIsleta(a)), geoMata(false), 'matas', false);
  }
  // hierbajos junto a la carretera y sueltos por el campo: tres rectángulos cruzados, de menos de 0,6 m de alto
  {
    const A = new Acu(), rH = azar(77), L = [];
    for (let k = 0; k < 3; k++) for (const sg of [1, -1]) { // las dos caras, con la normal hacia arriba (se iluminan como el suelo)
      const c = Math.cos(k * 1.1), s = Math.sin(k * 1.1), i0 = A.n, u = k * 0.25;
      A.v(-0.5 * c, 0, -0.5 * s, 0, 1, 0, u, 1); A.v(0.5 * c, 0, 0.5 * s, 0, 1, 0, u + 0.25, 1); A.v(0.5 * c, 1, 0.5 * s, 0, 1, 0, u + 0.25, 0); A.v(-0.5 * c, 1, -0.5 * s, 0, 1, 0, u, 0);
      if (sg > 0) A.idx.push(i0, i0 + 1, i0 + 2, i0, i0 + 2, i0 + 3); else A.idx.push(i0, i0 + 2, i0 + 1, i0, i0 + 3, i0 + 2);
    }
    const paso = alta ? 0.75 : 1.6;
    for (const E of CI ? [] : bordes) for (let i = 1; i < E.length; i++) {
      const a = E[i - 1], b = E[i], largo = b.s - a.s;
      for (let d = rH() * paso; d < largo; d += paso * (0.5 + rH())) {
        const t = d / largo, x = a.x + (b.x - a.x) * t, y = a.y + (b.y - a.y) * t; { const lj = Math.max(Math.abs(x), Math.abs(y)); if (lj > 190 || (lj > 90 && rH() < 0.6)) continue; }
        const ux = a.ux + (b.ux - a.ux) * t, uy = a.uy + (b.uy - a.uy) * t, e = FUERA - 0.5 + rH() * rH() * 6;
        const ac = X ? ACERA * (a.f + (b.f - a.f) * t) : 0;            // en el cruce, por detrás de la acera
        L.push([x + ux * (e + ac), y + uy * (e + ac), e < FUERA ? 0.05 : 0]);
      }
    }
    for (let i = 0, n = CI ? 0 : alta ? 900 : 300, k = 0; i < n && k < 9000; k++) {
      const r = Rout + 4 + rH() * 130, an = rH() * TAU, x = r * Math.cos(an), y = r * Math.sin(an);
      if (Math.abs(x) < Bx + 1 || Math.abs(y) < Bx + 1) continue;
      L.push([x, y, 0]); i++;
    }
    if (L.length) { const im = new THREE.InstancedMesh(A.geo(), M.hierbajo, L.length), mt = new THREE.Matrix4(), qt = new THREE.Quaternion(), col = new THREE.Color();
    L.forEach(([x, y, h], i) => {
      const s = 0.6 + rH() * 0.7, v = rH();
      mt.compose(V3(x, h - 0.02, -y), qt.setFromAxisAngle(ARRIBA, rH() * TAU), V3(s, 0.24 + rH() * 0.26, s)); im.setMatrixAt(i, mt);
      im.setColorAt(i, col.setRGB(0.62 + v * 0.3, 0.66 + v * 0.26, 0.5 + v * 0.2));
    });
    im.name = 'hierbajos'; im.receiveShadow = true; vegetales.add(im); }
  }

  // --- datos que se llevan con el grupo ---
  let lienzoPlano = null;
  const ud = {
    ciudad, isletas, farolas, semaforos: semaforos.map(s => ({ q: s.q, x: s.x, y: s.y, z: s.z })),
    info: { lado, ppm: LIENZO / lado, pxMarcas: PX0, ...(X ? { tipo: 'cruce', forma: g.forma } : { tipo: 'glorieta', radioEntrada: B.E.Rf, radioSalida: B.S.Rf, holguraEntrada: B.E.hol, holguraSalida: B.S.hol, anguloEntrada: B.E.th / RAD, anguloSalida: B.S.th / RAD }), finBrazo: B.aFin, finCarretera: LEJOS, terreno: TERRENO, calidad: alta ? 'alta' : 'media', ms: {} },
  };
  Object.defineProperty(ud, 'lienzo', { enumerable: false, get() {
    if (!lienzoPlano && !liberado) { lienzoPlano = lienzoNuevo(LIENZO, LIENZO); pintaSuelo(lienzoPlano.getContext('2d', { willReadFrequently: true }), g, B, lado, LIENZO / lado, LIENZO / 2, LIENZO / 2, true); lienzos.push(lienzoPlano); }
    return lienzoPlano;
  } });
  grupo.userData = ud;

  // --- ambiente ---
  let ambiente = 'dia';
  function ponAmbiente(amb) {
    ambiente = amb === 'noche' || amb === 'niebla' ? amb : 'dia';
    const noche = ambiente === 'noche';
    M.lente.emissiveIntensity = noche ? (CI ? 2.6 : 6) : ambiente === 'niebla' ? 1.2 : 0;
    M.pared.emissiveIntensity = noche ? 1.6 : 0;
    if (ciudad) ciudad.ponAmbiente(amb);
    U.uHumedo.value = amb === 'lluvia' ? 1 : ambiente === 'niebla' ? 0.5 : 0;
  }

  // --- lo que llega después: texturas, árboles, desgaste y máscara fina ---
  const cargador = new THREE.TextureLoader();
  const pide = (archivo, srgb) => new Promise(res => cargador.load(DIR + archivo, t => {
    if (liberado) { t.dispose(); return res(null); }
    t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = anis;
    res(guarda(t));
  }, undefined, () => { console.warn('suelo.js: no se ha podido cargar ' + archivo); res(null); }));
  // copia de una textura con otro tamaño de repetición (comparte la imagen)
  const otra = (t, rx, ry) => { const c = guarda(t.clone()); c.repeat.set(rx, ry); c.needsUpdate = true; return c; };
  // pone en un material sus texturas (color, relieve, rugosidad), con «tam» metros por repetición
  const viste = async (mat, base, res, tam, color, conRug, relieve = 1) => {
    const [d, n, r] = await Promise.all([pide(`${base}_diff_${res}.jpg`, true), pide(`${base}_nor_gl_${res}.jpg`), conRug ? pide(`${base}_rough_${res}.jpg`) : null]);
    if (liberado || !d) return null;
    for (const t of [d, n, r]) if (t) t.repeat.set(1 / tam, 1 / tam);
    mat.map = d; mat.color.set(color);
    if (n) { mat.normalMap = n; mat.normalScale.set(relieve, relieve); }
    if (r) { mat.roughnessMap = r; mat.roughness = 1; }
    mat.needsUpdate = true;
    return { d, n, r };
  };
  const t0 = performance.now(), ms = ud.info.ms;
  async function despues() {
    const R = alta ? '2k' : '1k';
    const tareas = [];
    tareas.push(viste(M.asfalto, 'asphalt_04', R, 4.04, 0xbcbbb9, true, 1.1));
    tareas.push(viste(M.terreno, 'grass_ground', '1k', 2.5, 0xd2f09e, false, 0.9).then(t => {
      if (!t) return;
      M.cesped.map = t.d; M.cesped.normalMap = t.n; M.cesped.color.setRGB(0.68, 0.98, 0.5); M.cesped.needsUpdate = true;   // césped regado, más verde
    }));
    tareas.push(viste(M.grava, 'gravelly_sand', '1k', 2.4, 0xb9c0c6, false, 1));
    tareas.push(viste(M.adoquin, 'rectangular_paving', '1k', 2, 0xe2e6ee, false, 1));
    tareas.push(viste(M.corteza, 'bark_brown_02', '1k', 1, 0xb0a79c, false, 1).then(t => { if (t) { t.d.repeat.set(1, 1 / 1.6); t.n.repeat.set(1, 1 / 1.6); } }));
    tareas.push(Promise.all([pide('concrete_floor_02_diff_1k.jpg', true), pide('concrete_floor_02_nor_gl_1k.jpg'), pide('concrete_floor_02_rough_1k.jpg')]).then(([d, n, r]) => {
      if (liberado || !d) return;
      const t = texLienzo(lienzoBordillo(d.image, azar(5)), true); t.repeat.set(1 / 2, 1 / 0.5);
      M.bordillo.map = t; M.bordillo.color.set(0xd6d4cc);
      if (n) { n.repeat.set(1 / 1.5, 1 / 1.5); M.bordillo.normalMap = n; }
      if (r) { r.repeat.set(1 / 1.5, 1 / 1.5); M.bordillo.roughnessMap = r; M.bordillo.roughness = 1; }
      M.bordillo.needsUpdate = true;
    }));
    tareas.push(pide('white_plaster_02.jpg', true).then(t => {
      if (liberado) return;
      const f = lienzosFachada(t ? t.image : null, azar(9));
      const c = texLienzo(f.color, true), l = texLienzo(f.luz, true); c.repeat.set(1, 1); l.repeat.set(1, 1);
      M.pared.map = c; M.pared.color.set(0xffffff); M.pared.emissiveMap = l; M.pared.needsUpdate = true;
    }));
    tareas.push(pide('clay_roof_tiles.jpg', true).then(t => { if (t && !liberado) { M.tejado.map = t; M.tejado.color.set(0xffffff); M.tejado.needsUpdate = true; } }));
    // hojas → árboles cercanos y carteles de los lejanos
    tareas.push(Promise.all([pide('island_tree_02_leaves_diff_1k.jpg', true)]).then(async ([h]) => {
      if (liberado || !h) return;
      const a = atlasHojas(h.image, azar(17));
      M.hojas.map = texDatos(a.datos, a.W, a.H, THREE.RGBAFormat, true); M.hojas.needsUpdate = true;
      const ts = texLienzo(a.seto, true); ts.repeat.set(1, 1); M.seto.map = ts; M.seto.color.set(0xb4c4a0); M.seto.needsUpdate = true;
      h.dispose(); texturas.splice(texturas.indexOf(h), 1);
      { const hb = atlasHierba(azar(23)); M.hierbajo.map = texDatos(hb.datos, hb.W, hb.H, THREE.RGBAFormat, true); M.hierbajo.needsUpdate = true; }
      vegetales.visible = true;
      await pausa(); if (liberado) return;
      if (renderer) carteles();
      ms.arboles = Math.round(performance.now() - t0);
    }));
    await Promise.all(tareas); if (liberado) return;
    ms.texturas = Math.round(performance.now() - t0);
    // desgaste y parcelas
    await pausa(); if (liberado) return;
    { const S = Math.min(alta ? 4096 : 2048, maxTex), t = texLienzo(X ? pintaDesgasteCruce(g, B, lado, S, azar(41 + N), lienzoNuevo) : pintaDesgaste(g, B, lado, S, azar(41 + N))); t.colorSpace = THREE.NoColorSpace; t.flipY = false; const v = U.tDesgaste.value; U.tDesgaste.value = t; v.dispose(); }
    await pausa(); if (liberado) return;
    { const t = texLienzo(pintaCampo(1024, azar(53), LEJOS)); t.colorSpace = THREE.NoColorSpace; const v = UT.tCampo.value; UT.tCampo.value = t; v.dispose(); }
    ms.desgaste = Math.round(performance.now() - t0);
    // máscara fina de las marcas
    if (PXM > PX0) {
      await pausa();
      const datos = await mascara(PXM, Math.min(PXM, 4096), true);
      if (datos && !liberado) { ponMascara(datos, PXM); ud.info.pxMarcas = PXM; }
    }
    lzTesela.width = lzTesela.height = 0;
    ms.todo = Math.round(performance.now() - t0);
  }
  // Carteles de los árboles lejanos: se saca una foto de cada especie a una textura y se plantan rectángulos cruzados.
  function carteles() {
    const S = alta ? 1024 : 512, rt = new THREE.WebGLRenderTarget(S * 2, S * 2, { samples: 4, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter });
    rt.texture.anisotropy = Math.min(4, anis); blancos.push(rt);
    const esc = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 200), sol = new THREE.DirectionalLight(0xffffff, 1.5);
    sol.position.set(-0.6, 1, 0.7); esc.add(new THREE.HemisphereLight(0xffffff, 0x7b866a, 2.2), sol);
    cam.position.set(0, 0, 80);
    const antes = { rt: renderer.getRenderTarget(), color: renderer.getClearColor(new THREE.Color()), alfa: renderer.getClearAlpha(), auto: renderer.autoClear };
    const orden = ['redondo', 'chopo', 'pino', 'redondo'], celdas = {};
    renderer.autoClear = false; renderer.setClearColor(0x33441f, 0);
    rt.scissorTest = false; rt.viewport.set(0, 0, S * 2, S * 2); renderer.setRenderTarget(rt); renderer.clear();
    rt.scissorTest = true;
    orden.forEach((t, i) => {
      const e = especies[t], a = new THREE.Mesh(e.tronco, M.corteza), b = new THREE.Mesh(e.copa, M.hojas);
      a.rotation.y = b.rotation.y = i === 3 ? 2.1 : 0; esc.add(a, b);
      cam.left = -e.lado / 2; cam.right = e.lado / 2; cam.bottom = 0; cam.top = e.lado; cam.updateProjectionMatrix();
      rt.viewport.set((i % 2) * S, (i >> 1) * S, S, S); rt.scissor.copy(rt.viewport);
      renderer.setRenderTarget(rt); renderer.render(esc, cam); esc.remove(a, b);
      (celdas[t] = celdas[t] || []).push([(i % 2) * 0.5, (i >> 1) * 0.5]);
    });
    renderer.setRenderTarget(antes.rt); renderer.setClearColor(antes.color, antes.alfa); renderer.autoClear = antes.auto;
    sol.dispose();
    // una sola malla con todos los carteles: dos rectángulos cruzados por árbol, visibles por las dos caras
    const A = new Acu(true);
    for (const a of lejanos) {
      const e = especies[a.t], cs = celdas[a.t], [u0, v0] = cs[(a.x * 7 + a.y * 3 | 0) & 1 ? cs.length - 1 : 0], L = e.lado * a.s, y0 = alturaLoma(a.x, a.y) - 0.02 * L;
      A.c = [a.c[0] * 1.25, a.c[1] * 1.2, a.c[2] * 1.25];
      for (let k = 0; k < 2; k++) {
        const an = a.giro + k * Math.PI / 2, dx = Math.cos(an) * L / 2, dz = Math.sin(an) * L / 2;
        for (const s of [1, -1]) {
          const i0 = A.n;
          A.v(a.x - dx * s, y0, -a.y - dz * s, 0, 1, 0, u0 + 0.002, v0 + 0.002); A.v(a.x + dx * s, y0, -a.y + dz * s, 0, 1, 0, u0 + 0.498, v0 + 0.002);
          A.v(a.x + dx * s, y0 + L, -a.y + dz * s, 0, 1, 0, u0 + 0.498, v0 + 0.498); A.v(a.x - dx * s, y0 + L, -a.y - dz * s, 0, 1, 0, u0 + 0.002, v0 + 0.498);
          A.idx.push(i0, i0 + 1, i0 + 2, i0, i0 + 2, i0 + 3);
        }
      }
    }
    M.cartel.map = rt.texture; M.cartel.needsUpdate = true;
    malla(A.geo(), M.cartel, 'arboles-lejanos', false, false);
  }
  ms.crea = Math.round(t0 - tIni);      // lo que tarda en estar listo para el primer fotograma
  const listo = despues().catch(e => console.error('suelo.js:', e));

  function libera() {
    if (liberado) return; liberado = true; if (ciudad) ciudad.libera();
    const geos = new Set(), mts = new Set(Object.values(M));
    grupo.traverse(o => {
      if (o.geometry) geos.add(o.geometry);
      if (o.material) for (const m of (Array.isArray(o.material) ? o.material : [o.material])) mts.add(m);
      if (o.isInstancedMesh) o.dispose();
    });
    for (const e of Object.values(especies)) { geos.add(e.tronco); geos.add(e.copa); }
    geos.forEach(x => x.dispose()); mts.forEach(x => x.dispose()); texturas.forEach(t => t.dispose()); blancos.forEach(t => t.dispose());
    for (const c of lienzos) c.width = c.height = 0; // suelta la memoria de los lienzos
    lzTesela.width = lzTesela.height = 0;
    grupo.removeFromParent(); grupo.clear(); grupo.userData = {};
  }
  return { grupo, libera, ponAmbiente, ponTiempo, listo };
}

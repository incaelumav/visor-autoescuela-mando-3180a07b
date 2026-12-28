// puertas.js — puertas de verdad en los modelos de una pieza: la del conductor, las demás y el portón. La hoja se recorta de la propia malla del coche por su
// línea de junta, gira sobre su bisagra y deja ver el habitáculo, con el canto de la hoja y el marco. No importa three: se le pasa. Sirve para cualquier escena.
//
//   const P = creaPuertas(THREE, v, ['cond', 'cop', 'tizq', 'tder', 'porton'])      v: lo que devuelve creaVehiculo, con el modelo YA cargado (await v.listo)
//   P.pon('cond', k)        k: 0 cerrada … 1 abierta del todo. Hay que llamar cada imagen si se quiere que luces y pintura vayan a la par (barato: solo matrices)
//   P.angulo('cond')        lo abierta que está (radianes)      P.tirador('cond', dentro)  → [x, y, z] del tirador en el marco del vehículo, con la hoja como está
//   P.borde('cond', y)      → [x, y, z] del canto de atrás de la hoja      P.ventanilla('cond', k)   0 subida … 1 bajada
//   P.hay('cond')           si esa puerta se ha podido recortar      P.libera()      deja el coche como estaba
//   puertasDe(clave)        qué puertas tiene fichadas ese modelo ([] si ninguna)
//
// Fichas (PUERTAS): contorno de cada hoja en alzado, en metros y en el marco del vehículo (x delante, y arriba). Las de un lado valen para el otro. El portón va
// en alzado trasero (z, y), medio contorno: el otro medio es simétrico. Para añadir un modelo: sacar su alzado con cuadrícula y copiar la línea de junta.
// La malla original no se toca (la comparten todos los coches de ese modelo): cada pieza lleva otra lista de triángulos y, los que cruzan la junta, se parten.
export const PUERTAS = {
  peugeot_308: {      // rejilla: [x, y] desde donde empieza la salida de aire del salpicadero, que no va en la puerta
    rejilla: [0.56, 0.74],
    del: [[0.78, 0.302], [0.83, 0.5], [0.858, 0.7], [0.858, 0.85], [0.83, 0.952], [0.8, 0.985], [0.775, 1.045], [0.72, 1.095], [0.6, 1.178], [0.4, 1.288], [0.2, 1.372], [0, 1.418], [-0.2, 1.435], [-0.355, 1.44], [-0.32, 1.25], [-0.283, 1.03], [-0.262, 0.95], [-0.24, 0.8], [-0.23, 0.6], [-0.235, 0.45], [-0.245, 0.318], [0.3, 0.309]],
    tras: [[-0.245, 0.322], [-0.235, 0.45], [-0.23, 0.6], [-0.24, 0.8], [-0.262, 0.95], [-0.283, 1.03], [-0.32, 1.25], [-0.355, 1.44], [-0.7, 1.436], [-1.0, 1.412], [-1.15, 1.385], [-1.24, 1.335], [-1.275, 1.25], [-1.25, 1.14], [-1.222, 1.09], [-1.222, 1.0], [-1.2, 0.9], [-1.13, 0.75], [-1.0, 0.53], [-0.91, 0.365], [-0.84, 0.33]],
    porton: [[0, 0.692], [0.44, 0.7], [0.5, 0.73], [0.545, 0.8], [0.585, 0.9], [0.62, 1.06], [0.65, 1.1], [0.615, 1.33], [0.53, 1.45], [0.48, 1.485], [0, 1.52]], techo: -1.47, cintura: 1.0, tirador: [-0.09, 0.87] },
  tucson: {
    del: [[0.72, 0.378], [0.735, 0.45], [0.762, 0.6], [0.772, 0.8], [0.755, 0.95], [0.725, 1.065], [0.77, 1.088], [0.7, 1.14], [0.5, 1.268], [0.3, 1.372], [0.1, 1.434], [-0.1, 1.456], [-0.3, 1.465], [-0.285, 1.3], [-0.27, 1.12], [-0.26, 1.0], [-0.25, 0.8], [-0.245, 0.5], [-0.25, 0.378]],
    tras: [[-0.25, 0.378], [-0.245, 0.5], [-0.25, 0.8], [-0.26, 1.0], [-0.27, 1.12], [-0.285, 1.3], [-0.3, 1.465], [-0.6, 1.46], [-0.95, 1.448], [-1.06, 1.33], [-1.165, 1.21], [-1.21, 1.15], [-1.225, 1.0], [-1.2, 0.9], [-1.15, 0.835], [-1.05, 0.745], [-0.95, 0.64], [-0.88, 0.5], [-0.84, 0.42], [-0.8, 0.378]],
    porton: [[0, 0.615], [0.5, 0.62], [0.585, 0.66], [0.62, 0.78], [0.66, 0.96], [0.68, 1.12], [0.695, 1.22], [0.67, 1.34], [0.6, 1.45], [0.53, 1.49], [0, 1.53]], techo: -1.47, cintura: 1.09, tirador: [-0.09, 0.94] },
  qashqai: {
    del: [[0.79, 0.422], [0.785, 0.6], [0.79, 0.9], [0.785, 1.0], [0.77, 1.05], [0.735, 1.105], [0.66, 1.165], [0.5, 1.255], [0.3, 1.365], [0.1, 1.434], [0, 1.449], [-0.2, 1.456], [-0.358, 1.456], [-0.34, 1.3], [-0.315, 1.09], [-0.303, 1.0], [-0.298, 0.9], [-0.29, 0.7], [-0.29, 0.468], [0.2, 0.448]],
    tras: [[-0.29, 0.47], [-0.29, 0.7], [-0.298, 0.9], [-0.303, 1.0], [-0.315, 1.09], [-0.34, 1.3], [-0.358, 1.456], [-0.7, 1.449], [-1.03, 1.42], [-1.1, 1.32], [-1.17, 1.22], [-1.22, 1.13], [-1.255, 1.05], [-1.25, 0.98], [-1.23, 0.9], [-1.19, 0.83], [-1.07, 0.765], [-0.98, 0.68], [-0.92, 0.56], [-0.905, 0.515]],
    porton: [[0, 0.7], [0.47, 0.705], [0.55, 0.73], [0.6, 0.8], [0.63, 0.95], [0.625, 1.08], [0.66, 1.17], [0.61, 1.36], [0.53, 1.46], [0, 1.5]], techo: -1.5, cintura: 1.05, tirador: [-0.14, 0.94] },
  tesla3: {      // solo las de delante
    del: [[0.93, 0.31], [0.945, 0.6], [0.94, 0.83], [0.88, 0.868], [0.75, 0.97], [0.6, 1.066], [0.45, 1.135], [0.3, 1.19], [0.1, 1.24], [-0.1, 1.268], [-0.345, 1.282], [-0.3, 1.1], [-0.262, 0.93], [-0.165, 0.905], [-0.145, 0.76], [-0.14, 0.5], [-0.15, 0.32], [0.4, 0.31]], cintura: 0.905, tirador: [-0.03, 0.82] },
  // la cabina del camión: solo las dos puertas de delante. medio: medio ancho; ref: columna sin retrovisor; espejo: [x0, x1, y0, y1] de los que van con la puerta
  man_tgx: {
    del: [[2.63, 1.468], [2.64, 2.1], [2.622, 2.4], [2.53, 3.03], [1.555, 3.04], [1.545, 2.4], [1.535, 1.472]], cintura: 2.27, tirador: [1.66, 1.72], medio: 1.27, zMin: 0.95, x: [1.4, 2.8], y: [1.35, 3.2], ref: 1.9, espejo: [2.15, 2.78, 2.02, 3.17], codo: 2.15, asa: 2.0 },
};
const LADO = { cond: -1, tizq: -1, cop: 1, tder: 1 }, CUAL = { cond: 'del', cop: 'del', tizq: 'tras', tder: 'tras' }, ABRE = { cond: 1.12, cop: 1.12, tizq: 1.2, tder: 1.2, porton: 1.32 };
export const puertasDe = clave => { const f = PUERTAS[clave]; return !f ? [] : [...(f.del ? ['cond', 'cop'] : []), ...(f.tras ? ['tizq', 'tder'] : []), ...(f.porton ? ['porton'] : [])]; };

const dentroDe = (P, x, y) => { let r = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [a, b] = P[i], [c, d] = P[j]; if (b > y !== d > y && x < (c - a) * (y - b) / (d - b) + a) r = !r; } return r; };

export function creaPuertas(THREE, v, pide) {
  const F = PUERTAS[v.clave], G = v.grupo, raiz = G.children.find(o => o.name.startsWith('modelo:')), hojas = {}, tocadas = [], mios = [], espejosMov = [];
  const nada = { pon() {}, hay: () => false, angulo: () => 0, tirador: () => null, borde: () => null, ventanilla() {}, libera() {}, hojas };
  if (!F || !raiz) return nada;
  if (G.userData.aEntero) G.userData.aEntero();
  const W2 = F.medio || 0.9, zMin = F.zMin || 0.25, REF = F.ref ?? 0.22, ESP = F.espejo || [0.4, 0.98, F.cintura - 0.09, 1.36], lista = pide.filter(q => puertasDe(v.clave).includes(q)); if (!lista.length) return nada;
  const mallas = []; for (const o of raiz.children) if (o.isMesh && o.geometry && o.geometry.attributes.position) mallas.push(o);

  // ---------- por dónde anda la chapa: lo más saliente de cada punto del alzado ----------
  const PASO = 0.02; const mapa = (u0, u1, y0, y1, vale, de) => {      // de(vertice) → [u, y, profundidad]
    const nu = Math.ceil((u1 - u0) / PASO), ny = Math.ceil((y1 - y0) / PASO), Z = new Float32Array(nu * ny).fill(-9);
    for (const o of mallas) {
      if (/^luz|destello/.test(o.name) && !o.visible) continue; const A = o.geometry.attributes.position, ix = o.geometry.index, n = ix ? ix.count : A.count, q = [[], [], []];
      for (let i = 0; i < n; i += 3) {
        for (let k = 0; k < 3; k++) { const w = ix ? ix.getX(i + k) : i + k; q[k] = de(A.getX(w), A.getY(w), A.getZ(w)); }
        if (!vale(q)) continue; const [a, b, c] = q, D = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]); if (Math.abs(D) < 1e-9) continue;
        const i0 = Math.max(0, Math.floor((Math.min(a[0], b[0], c[0]) - u0) / PASO)), i1 = Math.min(nu - 1, Math.ceil((Math.max(a[0], b[0], c[0]) - u0) / PASO)), j0 = Math.max(0, Math.floor((Math.min(a[1], b[1], c[1]) - y0) / PASO)), j1 = Math.min(ny - 1, Math.ceil((Math.max(a[1], b[1], c[1]) - y0) / PASO));
        for (let j = j0; j <= j1; j++) for (let k = i0; k <= i1; k++) { const x = u0 + k * PASO, y = y0 + j * PASO, l0 = ((b[1] - c[1]) * (x - c[0]) + (c[0] - b[0]) * (y - c[1])) / D, l1 = ((c[1] - a[1]) * (x - c[0]) + (a[0] - c[0]) * (y - c[1])) / D, l2 = 1 - l0 - l1; if (l0 < -1e-3 || l1 < -1e-3 || l2 < -1e-3) continue; const z = l0 * a[2] + l1 * b[2] + l2 * c[2]; if (z > Z[j * nu + k]) Z[j * nu + k] = z; }
      }
    }
    const en = (u, y) => { const i = Math.round((u - u0) / PASO), j = Math.round((y - y0) / PASO); let m = -9; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const I = Math.min(nu - 1, Math.max(0, i + a)), J = Math.min(ny - 1, Math.max(0, j + b)); m = Math.max(m, Z[J * nu + I]); } return m; };
    return en;
  };
  const costado = lista.some(q => LADO[q]) ? mapa(...(F.x || [-1.4, 1]), ...(F.y || [0.2, 1.6]), q => q[0][2] > zMin + 0.05 && q[1][2] > zMin + 0.05 && q[2][2] > zMin + 0.05 && Math.max(q[0][2], q[1][2], q[2][2]) < W2 + 0.012, (x, y, z) => [x, y, -z]) : null;
  const sale = (x, y) => { const p = costado(x, y), q = costado(REF, y); return y > F.cintura - 0.1 && x > (F.espejo ? 2.1 : 0.35) ? Math.min(p < 0 ? q : p, q + 0.005) : p < 0 ? q : p; };      // donde estorba el retrovisor, la chapa sigue a la de al lado
  const trasera = lista.includes('porton') ? mapa(-0.8, 0.8, 0.5, 1.6, q => q[0][2] > 1.2 && q[1][2] > 1.2 && q[2][2] > 1.2, (x, y, z) => [z, y, -x]) : null;
  const suave = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
  const grueso = y => 0.15 - 0.09 * suave((y - F.cintura + 0.05) / 0.12);      // lo que mide de fondo la hoja: más abajo, y fina en el marco de la ventanilla

  // ---------- cada hoja ----------
  const H = lista.map(q => {
    const s = LADO[q]; let P, vale, piv, borde, enChapa;
    if (s) {
      P = F[CUAL[q]]; const x0 = Math.max(...P.filter(p => p[1] < F.cintura).map(p => p[0]));
      vale = (x, y, z, chapa) => { const a = z * s, d = sale(x, y); return a - d + grueso(y) + (chapa ? 0 : 0.11 * suave((F.cintura + 0.02 - y) / 0.05)) - (F.rejilla ? 0.19 * suave((x - F.rejilla[0]) / 0.05) * suave((y - F.rejilla[1]) / 0.05) * (chapa ? 0 : 1) : 0); };      // el guarnecido (reposabrazos) sobresale algo más hacia dentro
      piv = [x0 - 0.02, 0, s * (sale(x0 - 0.05, F.cintura - 0.3) - 0.035)];
      enChapa = (u, y, hondo) => [u, y, s * (sale(u, y) - 0.002 - hondo)];
    } else {
      P = [...F.porton, ...F.porton.slice(1, -1).reverse().map(p => [-p[0], p[1]])];
      const fuera = (z, y) => { const d = trasera(z, y); return d < 0 ? 1.7 : d; };
      vale = (x, y, z, chapa) => -x - Math.max(-F.techo, fuera(z, y) - (y > F.cintura + 0.05 ? (chapa ? 0.1 : 0.05) : 0.15)) + 0.001;
      const yT = Math.max(...F.porton.map(p => p[1])); piv = [F.techo - 0.01, yT - 0.02, 0]; enChapa = (u, y, hondo) => { const d = Math.max(-F.techo + 0.02, fuera(u, y)); return [-(d - 0.002 - hondo), y, u]; };
    }
    const gr = new THREE.Group(); gr.name = 'puerta:' + q; gr.position.set(...piv); raiz.add(gr); mios.push(gr);
    // el contorno, partido en triángulos para cortar con él
    const V2 = P.map(p => new THREE.Vector2(p[0], p[1])); if (THREE.ShapeUtils.area(V2) < 0) V2.reverse(); const C = THREE.ShapeUtils.triangulateShape(V2, []).map(t => t.map(i => [V2[i].x, V2[i].y])).map(t => ((t[1][0] - t[0][0]) * (t[2][1] - t[0][1]) - (t[2][0] - t[0][0]) * (t[1][1] - t[0][1]) < 0 ? [t[0], t[2], t[1]] : t));
    const caja = [Math.min(...P.map(p => p[0])), Math.max(...P.map(p => p[0])), Math.min(...P.map(p => p[1])), Math.max(...P.map(p => p[1]))];
    const h = { q, s, P, C, caja, vale, piv, gr, pares: [], halos: [], ang: 0, enChapa, plano: s ? (x, y, z) => [x, y] : (x, y, z) => [z, y] }; hojas[q] = h; return h;
  });

  // ---------- el corte ----------
  // vértice: [i] uno de la malla, o [a, b, f] entre dos. Se guardan como listas de atributos ya mezclados.
  const corta = (pol, a, b, dentro) => {      // semiplano a la izquierda de a→b (dentro) o a su derecha
    const d = p => ((b[0] - a[0]) * (p.y - a[1]) - (b[1] - a[1]) * (p.x - a[0])) * (dentro ? 1 : -1), r = [];
    for (let i = 0; i < pol.length; i++) { const p = pol[i], q = pol[(i + 1) % pol.length], dp = d(p), dq = d(q); if (dp >= 0) r.push(p); if (dp >= 0 !== dq >= 0) { const f = dp / (dp - dq); r.push({ x: p.x + (q.x - p.x) * f, y: p.y + (q.y - p.y) * f, w: p.w.map((k, n) => k + (q.w[n] - k) * f) }); } }
    return r.length > 2 ? r : null;
  };
  for (const o of mallas) {
    const g0 = o.geometry, A = g0.attributes, pos = A.position, ix = g0.index, n = ix ? ix.count : pos.count, resto = [], suyos = H.map(() => []), nuevos = {}; let nv = pos.count, hubo = false; const chapa = /^(pintura|tinte)$/.test(o.name); for (const k in A) nuevos[k] = [];
    const mete = (t, w) => { for (const k in A) { const a = A[k], m = a.itemSize; for (let c = 0; c < m; c++) nuevos[k].push(t[0] * 0 + a.getComponent(w.t[0], c) * w.w[0] + a.getComponent(w.t[1], c) * w.w[1] + a.getComponent(w.t[2], c) * w.w[2]); } return nv++; };
    for (let i = 0; i < n; i += 3) {
      const t = [0, 1, 2].map(k => (ix ? ix.getX(i + k) : i + k)), X = t.map(w => pos.getX(w)), Y = t.map(w => pos.getY(w)), Z = t.map(w => pos.getZ(w)), cx = (X[0] + X[1] + X[2]) / 3, cy = (Y[0] + Y[1] + Y[2]) / 3, cz = (Z[0] + Z[1] + Z[2]) / 3; let ya = false;
      for (let hI = 0; hI < H.length && !ya; hI++) {
        const h = H[hI], s = h.s;
        if (s && (cz * s < zMin)) continue; if (!s && cx > F.techo + 0.3) continue;
        // el retrovisor va con la puerta de delante, entero
        if (s && CUAL[h.q] === 'del' && cx > ESP[0] && cx < ESP[1] && cy > ESP[2] && cy < ESP[3] && Math.max(Z[0] * s, Z[1] * s, Z[2] * s) > sale(REF, cy) + 0.02 && cz * s > sale(REF, cy) - 0.02) { suyos[hI].push(...t); ya = hubo = true; break; }
        const U = X.map((_, k) => h.plano(X[k], Y[k], Z[k])), a0 = Math.min(U[0][0], U[1][0], U[2][0]), a1 = Math.max(U[0][0], U[1][0], U[2][0]), b0 = Math.min(Y[0], Y[1], Y[2]), b1 = Math.max(Y[0], Y[1], Y[2]);
        if (a1 < h.caja[0] || a0 > h.caja[1] || b1 < h.caja[2] || b0 > h.caja[3]) continue;
        const den = U.map(u => dentroDe(h.P, u[0], u[1])), chico = Math.max(a1 - a0, b1 - b0) < 0.012;
        const cruza = !chico && h.P.some((p, k) => { const q = h.P[(k + 1) % h.P.length]; return !(Math.max(p[0], q[0]) < a0 || Math.min(p[0], q[0]) > a1 || Math.max(p[1], q[1]) < b0 || Math.min(p[1], q[1]) > b1) && [0, 1, 2].some(j => { const u = U[j], w = U[(j + 1) % 3], c1 = (q[0] - p[0]) * (u[1] - p[1]) - (q[1] - p[1]) * (u[0] - p[0]), c2 = (q[0] - p[0]) * (w[1] - p[1]) - (q[1] - p[1]) * (w[0] - p[0]), c3 = (w[0] - u[0]) * (p[1] - u[1]) - (w[1] - u[1]) * (p[0] - u[0]), c4 = (w[0] - u[0]) * (q[1] - u[1]) - (w[1] - u[1]) * (q[0] - u[0]); return c1 * c2 < 0 && c3 * c4 < 0; }); });
        const fo = [0, 1, 2].map(k => h.vale(X[k], Y[k], Z[k], chapa)); if (Math.max(...fo) <= 0) continue; const entero = Math.min(...fo) > 0;
        if (!cruza) { if (den[0] + den[1] + den[2] < 2) continue; if (entero || Math.max(b1 - b0, a1 - a0, Math.max(...Z) - Math.min(...Z)) < 0.012) { suyos[hI].push(...t); ya = hubo = true; continue; } }
        
        // se parte: dentro del contorno, para la hoja; fuera, para el coche
        let fuera = [U.map((u, k) => ({ x: u[0], y: u[1], w: [0, 1, 2].map(j => +(j === k)) }))]; const din = []; 
        if (!cruza) { din.push(fuera[0]); fuera = []; } else for (const T of h.C) { const sig = []; for (let p of fuera) { let q = p; const trozos = []; for (let k = 0; k < 3 && q; k++) { const f = corta(q, T[k], T[(k + 1) % 3], false); if (f) trozos.push(f); q = corta(q, T[k], T[(k + 1) % 3], true); } if (q) { din.push(q); sig.push(...trozos); } else sig.push(p); } fuera = sig; }
        if (!din.length) continue;
        const echa = (pol, L) => { const l = pol.map(p => mete([0], { t, w: p.w })); for (let k = 1; k < l.length - 1; k++) L.push(l[0], l[k], l[k + 1]); };
        // y por lo hondo: lo de dentro del coche se queda en el coche
        const hondo = (pol, si) => { const d = p => (p.w[0] * fo[0] + p.w[1] * fo[1] + p.w[2] * fo[2]) * si, r = []; for (let k = 0; k < pol.length; k++) { const p = pol[k], q = pol[(k + 1) % pol.length], dp = d(p), dq = d(q); if (dp >= 0) r.push(p); if (dp >= 0 !== dq >= 0) { const f = dp / (dp - dq); r.push({ x: 0, y: 0, w: p.w.map((c, n) => c + (q.w[n] - c) * f) }); } } return r.length > 2 ? r : null; };
        for (const p of din) { if (entero) { echa(p, suyos[hI]); continue; } const a = hondo(p, 1), b = hondo(p, -1); if (a) echa(a, suyos[hI]); if (b) echa(b, resto); } for (const p of fuera) echa(p, resto); ya = hubo = true;
      }
      if (!ya) resto.push(...t);
    }
    if (!hubo) continue;
    const at = {}; for (const k in A) { const a = A[k], m = a.itemSize, r = new Float32Array(nv * m); for (let i = 0; i < pos.count; i++) for (let c = 0; c < m; c++) r[i * m + c] = a.getComponent(i, c); r.set(nuevos[k], pos.count * m); at[k] = new THREE.BufferAttribute(r, m); }
    const geo = l => { const g = new THREE.BufferGeometry(); for (const k in at) g.setAttribute(k, at[k]); g.setIndex(l); g.userData.version = true; mios.push(g); return g; };
    const g1 = geo(resto); g1.boundingSphere = g0.boundingSphere || (g0.computeBoundingSphere(), g0.boundingSphere); tocadas.push({ o, g0, g1 }); o.geometry = g1;
    H.forEach((h, k) => { if (!suyos[k].length) return; const m = new THREE.Mesh(geo(suyos[k]), o.material); m.name = o.name; m.castShadow = o.castShadow; m.receiveShadow = o.receiveShadow; m.renderOrder = o.renderOrder; m.raycast = o.raycast; Object.assign(m.userData, o.userData); m.geometry.boundingSphere = g1.boundingSphere; m.position.set(-h.piv[0], -h.piv[1], -h.piv[2]); m.matrixAutoUpdate = false; m.updateMatrix(); h.gr.add(m); h.pares.push([o, m]); });
  }

  // ---------- canto de la hoja y marco del hueco ----------
  const pint = mallas.find(o => o.name === 'pintura' || o.name === 'tinte'), mP = pint && pint.name === 'pintura' ? pint.material.clone() : new THREE.MeshStandardMaterial({ color: 0x33363a, roughness: 0.5 }), mN = new THREE.MeshStandardMaterial({ color: 0x17181a, roughness: 0.85 }), mT = new THREE.MeshStandardMaterial({ color: 0x3a3c40, roughness: 0.9 }), mG = new THREE.MeshStandardMaterial({ color: 0x8d9196, roughness: 0.4, metalness: 0.6 }); if (pint && pint.name === 'pintura') { mP.onBeforeCompile = pint.material.onBeforeCompile; mP.customProgramCacheKey = pint.material.customProgramCacheKey; } for (const m of [mP, mN, mT]) m.side = THREE.DoubleSide; mios.push(mP, mN, mG, mT);
  for (const h of H) {
    const L = []; h.P.forEach((p, i) => { const q = h.P[(i + 1) % h.P.length], n = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 0.035)); for (let k = 0; k < n; k++) L.push([p[0] + (q[0] - p[0]) * k / n, p[1] + (q[1] - p[1]) * k / n]); });
    const cu = L.reduce((x, p) => x + p[0], 0) / L.length, cy = L.reduce((x, p) => x + p[1], 0) / L.length, D = y => (h.s ? grueso(y) : y > F.cintura + 0.05 ? 0.07 : 0.13);
    // los puntos del contorno, metidos «mete» metros hacia el centro y a la profundidad que toque
    const eje = h.s ? 2 : 0, N = L.length, crudo = L.map(([u, y]) => { const r = Math.hypot(cu - u, cy - y) || 1; return h.enChapa(u + (cu - u) / r * 0.02, y + (cy - y) / r * 0.02, 0)[eje]; }), en = (Z, i) => Z[(i % N + N) % N];      // la chapa a lo largo del contorno, sin dientes
    const med = crudo.map((_, i) => [-3, -2, -1, 0, 1, 2, 3].map(k => en(crudo, i + k)).sort((a, b) => a - b)[3]), fino = med.map((_, i) => [-3, -2, -1, 0, 1, 2, 3].reduce((x, k) => x + en(med, i + k), 0) / 7), hacia = h.s ? -h.s : 1;
    const cinta = (mete, d0, d1) => { const g = new THREE.BufferGeometry(), p = [], ix = []; for (let i = 0; i <= N; i++) { const [u, y] = L[i % N], r = Math.hypot(cu - u, cy - y) || 1, uu = u + (cu - u) / r * mete, yy = y + (cy - y) / r * mete, dd = D(y); for (const d of [d0, d1]) { const z = fino[i % N] + hacia * dd * d; p.push(...(h.s ? [uu, yy, z] : [z, yy, uu])); } } for (let i = 0; i < L.length; i++) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); mios.push(g); return g; };
    const pon = (g, m, padre, enHoja) => { const o = new THREE.Mesh(g, m); o.name = 'canto'; o.receiveShadow = true; o.raycast = () => {}; o.userData.sinAbollar = true; if (enHoja) o.position.set(-h.piv[0], -h.piv[1], -h.piv[2]); padre.add(o); return o; };
    pon(cinta(0.004, 0, 0.72), mP, h.gr, true); pon(cinta(0.012, 0.6, 1), mN, h.gr, true);
    const m1 = pon(cinta(-0.004, 0.02, 0.8), mP, raiz), m2 = pon(cinta(0.004, 0.55, 1.05), mN, raiz); h.marco = [m1, m2]; mios.push(m1, m2);
    // el guarnecido: una tapa curva por dentro, de la cintura para abajo, con su reposabrazos (el del modelo, si lo trae, asoma por encima)
    const y0 = Math.min(...h.P.map(p => p[1])) + 0.012, y1 = F.cintura + (h.s ? 0.012 : 0.02), filas = 14, cols = 12, pt = [], ix = [], llano = (u, y) => { let s0 = 0, n = 0; for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) { s0 += h.enChapa(u + a * 0.03, y + b * 0.03, 0)[eje]; n++; } return s0 / n; };
    for (let j = 0; j <= filas; j++) { const y = y0 + (y1 - y0) * j / filas, c = []; h.P.forEach((p, i) => { const q = h.P[(i + 1) % h.P.length]; if (p[1] > y !== q[1] > y) c.push(p[0] + (q[0] - p[0]) * (y - p[1]) / (q[1] - p[1])); }); const a = Math.min(...c) + 0.012, b = Math.max(...c) - 0.012; for (let i = 0; i <= cols; i++) { const u = a + (b - a) * i / cols, z = llano(u, y) + hacia * (Math.min(D(y), D(F.cintura - 0.1)) * 0.98 + (h.s && j === filas ? -0.03 : 0)); pt.push(...(h.s ? [u, y, z] : [z, y, u])); } }
    for (let j = 0; j < filas; j++) for (let i = 0; i < cols; i++) { const a = j * (cols + 1) + i, b = a + cols + 1; ix.push(a, a + 1, b, b, a + 1, b + 1); }
    { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pt, 3)); g.setIndex(ix); g.computeVertexNormals(); mios.push(g); pon(g, mT, h.gr, true); }
    if (h.s) { const cx = CUAL[h.q] === 'del' ? F.codo ?? 0.12 : -0.68, c = h.enChapa(cx, F.cintura - 0.27, D(F.cintura - 0.3)), ca = new THREE.CapsuleGeometry(0.034, 0.42, 4, 10), ti = new THREE.CapsuleGeometry(0.011, 0.13, 3, 8); mios.push(ca, ti); for (const [ge, m, dx, dy, dz] of [[ca, mN, 0, 0, 0.012], [ti, mG, 0.27, 0.17, 0.02]]) { const o = pon(ge, m, h.gr, false); o.rotation.z = Math.PI / 2; o.position.set(c[0] + dx - h.piv[0], c[1] + dy - h.piv[1], c[2] - h.s * dz - h.piv[2]); } }
    // cerradura: el pestillo en el canto y el resbalón en el marco
    const yC = F.cintura - 0.24, cor = h.P.map((p, i) => [p, h.P[(i + 1) % h.P.length]]).filter(([p, q]) => p[1] > yC !== q[1] > yC).map(([p, q]) => p[0] + (q[0] - p[0]) * (yC - p[1]) / (q[1] - p[1])), ult = h.s ? [Math.min(...cor), yC] : null;
    if (ult) { const ge = new THREE.BoxGeometry(0.012, 0.09, 0.035); mios.push(ge); const a = pon(ge, mG, h.gr, false), c = h.enChapa(ult[0], ult[1], 0.05); a.position.set(c[0] - h.piv[0] + 0.004, c[1] - h.piv[1], c[2] - h.piv[2]); }
  }
  // destellos que caen en una hoja
  for (const o of raiz.children) if (o.isSprite) for (const h of H) if (!h.s && dentroDe(h.P, o.position.z, o.position.y) && o.position.x < F.techo) h.halos.push([o, o.matrix.clone()]);
  // el cristal del retrovisor que se usa desde dentro
  const M0 = new THREE.Matrix4(), M1 = new THREE.Matrix4(), T0 = new THREE.Matrix4();
  for (const h of H) if (CUAL[h.q] === 'del' && v.espejos) { const e = v.espejos[h.s < 0 ? 'izq' : 'der']; if (e) espejosMov.push([h, e, e.matrix.clone()]); }

  const ejeGiro = h => { M0.makeTranslation(...h.piv); T0.makeTranslation(-h.piv[0], -h.piv[1], -h.piv[2]); return (h.s ? M1.makeRotationY(h.s * h.ang) : M1.makeRotationZ(-h.ang)).premultiply(M0).multiply(T0); };
  function pon(q, k) {
    const h = hojas[q]; if (!h) return; const a = Math.max(0, k) * ABRE[q], cambia = a !== h.ang; h.ang = a;
    for (const [o, m] of h.pares) { m.material = o.material; m.visible = o.visible; }
    if (!cambia && h.puesta) return; h.puesta = true; if (h.s) h.gr.rotation.y = h.s * a; else h.gr.rotation.z = -a; for (const m of h.marco) m.visible = a > 0.004; for (const m of h.gr.children) if (m.name === 'canto') m.visible = a > 0.004;
    const M = ejeGiro(h); for (const [o, m] of h.halos) { o.matrix.copy(M).multiply(m); o.matrixWorldNeedsUpdate = true; } for (const [g, e, m] of espejosMov) if (g === h) { e.matrix.copy(M).multiply(m); e.matrixWorldNeedsUpdate = true; e.updateMatrixWorld(true); }
  }
  const p3 = new THREE.Vector3();
  function tirador(q, dentro) {
    const h = hojas[q]; if (!h) return null;
    if (!h.s) { const c = h.enChapa(0, Math.min(...h.P.map(p => p[1])) + 0.06, dentro ? 0.1 : -0.02); p3.set(...c); } else { const u = CUAL[q] === 'del' ? F.tirador[0] : F.tirador[0] - 0.93, c = dentro ? h.enChapa(CUAL[q] === 'del' ? F.asa ?? 0.16 : -0.72, F.cintura - 0.28, grueso(F.cintura - 0.3) + 0.03) : h.enChapa(u, F.tirador[1] + (CUAL[q] === 'del' ? 0 : 0.05), -0.035); p3.set(...c); }
    return p3.applyMatrix4(ejeGiro(h)).toArray();
  }
  // el canto de atrás de la hoja, a la altura y (de donde se empuja para cerrar)
  function borde(q, y = F.cintura) { const h = hojas[q]; if (!h) return null; const x = Math.min(...h.P.filter(p => Math.abs(p[1] - y) < 0.25).map(p => p[0])); p3.set(x, y, h.s * (sale(x + 0.03, y) - 0.04)); return p3.applyMatrix4(ejeGiro(h)).toArray(); }
  // La ventanilla: k 0 subida … 1 bajada. El cristal encoge hacia la cintura siguiendo su propia inclinación, que es como se ve bajar.
  const lunas = {};
  function ventanilla(q, k) {
    const h = hojas[q]; if (!h || !h.s) return; const c = Math.max(0.02, 1 - k), b = F.cintura, m = h.s * (sale(0.1 + REF * 0.5, b + 0.3) - sale(0.1 + REF * 0.5, b + 0.05)) / 0.25; if (lunas[q] === k) return; lunas[q] = k;
    for (const [, o] of h.pares) if (/^cristal/.test(o.name)) { M0.set(1, 0, 0, 0, 0, c, 0, b * (1 - c), 0, m * (c - 1), 1, m * b * (1 - c), 0, 0, 0, 1); o.matrix.copy(M0).premultiply(T0.makeTranslation(-h.piv[0], -h.piv[1], -h.piv[2])); o.matrixWorldNeedsUpdate = true; }
  }
  for (const h of H) pon(h.q, 0);
  return { pon, borde, ventanilla, hojas, hay: q => !!hojas[q], angulo: q => (hojas[q] ? hojas[q].ang : 0), tirador,
    libera() { for (const h of H) { h.ang = 0; pon(h.q, 0); } for (const { o, g0, g1 } of tocadas) { g1.userData.suelta = g0; if (o.userData.geoEntera === g1) o.userData.geoEntera = g0; if (o.geometry === g1) o.geometry = g0.userData.suelta || g0; }      // «suelta»: esta ya no vale, la buena es la otra (un coche abollado y con puertas)
      for (const x of mios) { if (x.isObject3D) x.removeFromParent(); else x.dispose(); } } };
}

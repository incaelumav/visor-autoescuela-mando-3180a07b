// suelo_cruce.js — lo que suelo.js necesita saber de un cruce (en cruz o en T): los bordes de la calzada y lo pintado
// en el suelo. Sin three.js ni página (los lienzos se los pasa quien llama): se puede probar en Node.
// g = geomCruce(cfg) de ./cruces.js. Brazos: 0 este, 1 norte, 2 oeste, 3 sur. «Marco del brazo»: a = distancia al centro
// a lo largo del eje; b = hacia la izquierda de quien sale (los carriles que llegan están en b > 0).
// Marcas (catálogo vigente, anexo I del RGC): línea de detención M-4.1, línea de ceda el paso M-4.2, paso de peatones M-4.3,
// STOP pintado M-6.4, triángulo de ceda M-6.5 y flechas M-5.2. Las medidas son orientativas, no de proyecto.
// Un brazo de g.tierra (camino sin asfaltar) no lleva marcas y, en el plano, va de color de tierra. Con g.flechas === false
// no se pintan las flechas de carril (calles en las que el carril de la derecha se usa para aparcar).
// Además: g.bici (carril bici a la derecha de cada sentido, con su línea, y marca de paso para ciclistas M-4.4 al atravesar el
// cruce), g.pasoBici (paso para ciclistas en vez de paso de peatones), g.avanza (zona de espera adelantada para bicis ante el
// semáforo), g.marcas === false (sin ninguna marca pintada, como en muchos pueblos), g.pintado (['', 'ceda', …]: lo que pone el suelo de cada
// brazo cuando no es lo mismo que la señal vertical) y g.unico (calle de sentido único: sin eje, con la línea de detención de lado a lado). Medidas orientativas.
const TAU = Math.PI * 2;
const ARCEN = 0.5, SEMI = 0.1, PERIODO = 30, TRAZO = [2, 5.5];   // las mismas medidas que en suelo.js
export const ACERA = 2.4;                                          // ancho de la acera junto al cruce
const COL = { hierba: [84, 120, 56], asfalto: [60, 62, 66], tierra: [150, 122, 86], marca: 'rgba(236,236,230,0.94)', bordillo: '#a5a59d', acera: '#b7b3a8' };

const gira = (p, q) => { q = ((q % 4) + 4) % 4; return q === 0 ? [p[0], p[1]] : q === 1 ? [-p[1], p[0]] : q === 2 ? [-p[0], -p[1]] : [p[1], -p[0]]; };
function arcoPts(cx, cy, r, a0, a1, paso = 0.2) {
  const n = Math.max(2, Math.ceil(Math.abs(a1 - a0) * r / paso)), o = [];
  for (let i = 0; i <= n; i++) { const t = a0 + (a1 - a0) * i / n; o.push([cx + r * Math.cos(t), cy + r * Math.sin(t)]); }
  return o;
}
const sinRepetidos = pts => pts.filter((p, i) => !i || Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) > 1e-3);
const lateral = (pts, d) => pts.map((p, i) => {
  const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  return [p[0] - (b[1] - a[1]) / L * d, p[1] + (b[0] - a[0]) / L * d];
});

// ---------- bordes ----------
export function calculaCruce(g) {
  const { hw, rc, hay } = g, Q = [0, 1, 2, 3].filter(hay);
  const hwMax = Math.max(...Q.map(q => hw[q])), aRecta = Math.max(...Q.map(q => g.aLin[q])) + 21, aFin = aRecta + 90;
  // Borde del cuadrante q (entre el brazo q y el q+1), desplazado d metros hacia dentro de la calzada (d < 0, hacia fuera):
  // de A (lejos, en el brazo q) a A (lejos, en el q+1), con la calzada a la izquierda de quien lo recorre.
  // cortes: estaciones de más en las rectas (donde el bordillo se hunde). Si falta un brazo (cruce en T), el borde sigue recto.
  const cadena = (q, d, A = aFin, cortes) => {
    const q1 = (q + 1) % 4, C = cortes || [], pts = [];
    if (hay(q)) {
      const fin = hay(q1) ? hw[q1] + rc : 0;
      pts.push([A, hw[q] - d], ...C.filter(a => a > fin + 0.2 && a < A).sort((x, y) => y - x).map(a => [a, hw[q] - d]));
      if (hay(q1)) pts.push(...arcoPts(hw[q1] + rc, hw[q] + rc, rc + d, -Math.PI / 2, -Math.PI)); else pts.push([0, hw[q] - d]);
    }
    if (hay(q1)) {
      const ini = hay(q) ? hw[q] + rc : 0;
      if (!hay(q)) pts.push([hw[q1] - d, 0]);
      pts.push(...C.filter(a => a > ini + 0.2 && a < A).sort((x, y) => x - y).map(a => [hw[q1] - d, a]), [hw[q1] - d, A]);
    }
    return sinRepetidos(pts.map(p => gira(p, q)));
  };
  // puntos que cierran el trozo de terreno del cuadrante q (L = hasta dónde llega el llano)
  const cierre = (q, L) => {
    const q1 = (q + 1) % 4;
    return (hay(q) && hay(q1) ? [[L, L]] : hay(q) ? [[0, L], [L, L]] : [[L, L], [L, 0]]).map(p => gira(p, q));
  };
  // b del borde derecho del carril de llegada del brazo q en la estación a (en la esquina, el borde se abre)
  const bBorde = (q, a, d) => {
    const q1 = (q + 1) % 4, cx = hw[q1] + rc;
    if (!hay(q1) || a >= cx) return hw[q] - d;
    return hw[q] + rc - Math.sqrt(Math.max(0, (rc + d) ** 2 - (cx - a) ** 2));
  };
  // sitio de la farola de cada cuadrante: en la acera, metro y medio por detrás del bordillo de la esquina
  const farola = q => {
    const q1 = (q + 1) % 4, k = (rc - ARCEN - 1.5) / Math.SQRT2;
    return gira(hay(q) && hay(q1) ? [hw[q1] + rc - k, hw[q] + rc - k] : hay(q) ? [5, hw[q] + ARCEN + 1.5] : [hw[q1] + ARCEN + 1.5, 5], q);
  };
  // sitio de un poste junto a la línea del brazo q (dentro = metros por detrás del canto del bordillo; atras = metros antes de la línea)
  const poste = (q, atras = 0.3, dentro = 0.75) => { const a = g.aLin[q] + atras; return gira([a, bBorde(q, a, -ARCEN) + dentro], q); };
  return { cruce: true, bE: hwMax, bS: hwMax, aRecta, aFin, hay, bEq: q => hw[q], bSq: q => hw[q], cadena, cierre, bBorde, farola, poste };
}

// ---------- lo pintado en el suelo ----------
// Igual que pinta() de suelo.js: plano = true, todo con colores lisos (es el plano que usa el mando del móvil);
// plano = false, solo las marcas viales en blanco sobre negro (la máscara del sombreador del asfalto).
const LETRAS = {   // trazos de cada letra en un cuadro de 1 × 1 (se estiran: 0,48 m de ancho por 1,6 m de alto)
  S: [[[1, 0.85], [0.8, 1], [0.2, 1], [0, 0.85], [0, 0.62], [0.2, 0.5], [0.8, 0.5], [1, 0.38], [1, 0.15], [0.8, 0], [0.2, 0], [0, 0.15]]],
  T: [[[0, 1], [1, 1]], [[0.5, 1], [0.5, 0]]],
  O: [[[0.2, 0], [0.8, 0], [1, 0.15], [1, 0.85], [0.8, 1], [0.2, 1], [0, 0.85], [0, 0.15], [0.2, 0]]],
  P: [[[0, 0], [0, 1], [0.8, 1], [1, 0.88], [1, 0.62], [0.8, 0.5], [0, 0.5]]],
};
export function pintaCruce(ctx, g, B, lado, ppm, ox, oy, plano) {
  const { w, hw, n: carr } = g;
  const camino = (pts, cierra) => {
    const c = new Path2D();
    for (let i = 0; i < pts.length; i++) { const X = ox + pts[i][0] * ppm, Y = oy - pts[i][1] * ppm; i ? c.lineTo(X, Y) : c.moveTo(X, Y); }
    if (cierra) c.closePath();
    return c;
  };
  const linea = (pts, ancho, trazo, cierra) => { ctx.lineWidth = ancho * ppm; ctx.setLineDash(trazo ? trazo.map(v => v * ppm) : []); ctx.stroke(camino(pts, cierra)); };
  const relleno = (pts, estilo) => { if (estilo) ctx.fillStyle = estilo; ctx.fill(camino(pts, true)); };
  const marca = plano ? COL.marca : '#fff';
  ctx.setLineDash([]); ctx.lineJoin = 'round'; ctx.lineCap = 'butt';
  if (plano) {
    // hierba, aceras junto al cruce, canto del bordillo y asfalto (un solo contorno: los cuatro bordes seguidos)
    ctx.fillStyle = `rgb(${COL.hierba})`; ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    ctx.strokeStyle = COL.acera; for (let q = 0; q < 4; q++) linea(B.cadena(q, -ARCEN, B.aRecta + 20), 2 * (0.25 + ACERA));
    const contorno = []; for (let q = 0; q < 4; q++) contorno.push(...B.cadena(q, -ARCEN));
    const c = sinRepetidos(contorno);
    ctx.strokeStyle = COL.bordillo; linea(c, 0.5, null, true);
    relleno(c, `rgb(${COL.asfalto})`);
  } else { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height); }

  ctx.strokeStyle = ctx.fillStyle = marca;
  // bordes de la calzada: continuos, también por la esquina
  if (g.marcas !== false) for (let q = 0; q < 4; q++) linea(B.cadena(q, SEMI), 0.15);
  // brazos sin asfaltar (g.tierra): en el plano, de color de tierra; en la máscara, sin ninguna marca. Empiezan donde acaba la calle asfaltada.
  for (let q = 0; q < 4; q++) if (g.tierra && g.tierra[q]) {
    const a0 = g.caja[q] + ARCEN, b = hw[q] + ARCEN + (plano ? 0 : 0.2);
    relleno([[a0, -b], [B.aFin, -b], [B.aFin, b], [a0, b]].map(p => gira(p, q)), plano ? `rgb(${COL.tierra})` : '#000');
  }
  ctx.strokeStyle = ctx.fillStyle = marca;
  for (let q = 0; q < 4; q++) {
    if (!g.hay(q) || (g.tierra && g.tierra[q]) || g.marcas === false) continue;
    const F = pts => pts.map(p => gira(p, q)), aL = g.aLin[q], sen = (g.pintado && g.pintado[q]) || g.senal[q], conLinea = !!sen || !!g.sem;
    const un = g.unico ? g.unico[q] : '', nw = carr[q] * w;      // un: 'llega' | 'sale' en una calle de sentido único; nw: donde acaban los carriles de coches
    const cuadros = (pts) => { for (const [a, b] of pts) relleno(F([[a - 0.25, b - 0.25], [a + 0.25, b - 0.25], [a + 0.25, b + 0.25], [a - 0.25, b + 0.25]])); };
    const bici = (a, b) => {      // dibujo de una bici, tumbada a lo largo del carril, con la rueda de delante hacia el cruce
      for (const c of [a - 0.55, a + 0.55]) linea(F(arcoPts(c, b, 0.32, 0, TAU, 0.08)), 0.07, null, true);
      linea(F([[a + 0.55, b], [a + 0.1, b + 0.3], [a - 0.45, b + 0.3], [a - 0.55, b], [a + 0.05, b], [a + 0.1, b + 0.3]]), 0.07);
      linea(F([[a - 0.45, b + 0.3], [a - 0.35, b + 0.48]]), 0.07); linea(F([[a + 0.05, b + 0.42], [a + 0.28, b + 0.42]]), 0.07);
    };
    const a0 = conLinea ? aL : g.caja[q] + 0.3;                       // dónde empiezan las líneas a lo largo
    // discontinua (2 m de trazo cada 7,5 m, siempre en los mismos sitios: así casa con el trozo que se repite en los brazos)
    const trazos = (b, desde) => { for (let a = Math.ceil(desde / 7.5) * 7.5; a < B.aFin; a += 7.5) linea(F([[a, b], [a + TRAZO[0], b]]), 0.15); };
    // eje: continuo los 20 m anteriores al cruce y discontinuo después
    // (en una calle de sentido único no hay eje: es una separación de carriles más)
    if (un && g.lugar) ; else if (un) trazos(0, un === 'llega' ? a0 + 1 : g.caja[q] + 1); else { linea(F([[a0, 0], [a0 + 20, 0]]), 0.15); trazos(0, a0 + 20); }
    // separación entre carriles del mismo sentido
    for (let j = 1; j < carr[q]; j++) { trazos(j * w, un === 'sale' ? g.caja[q] + 1 : a0 + 1); trazos(-j * w, un === 'llega' ? a0 + 1 : g.caja[q] + 1); }
    // carril bici: una línea continua lo separa de los coches; en el plano, de color; al atravesar el cruce, dos filas de cuadros (M-4.4)
    if (g.bici && g.bici[q]) {
      for (const sg of [1, -1]) {
        const ini = sg > 0 ? a0 : g.caja[q] + 0.3;
        if (plano) { relleno(F([[ini, sg * nw], [B.aFin, sg * nw], [B.aFin, sg * (nw + g.wb - 0.1)], [ini, sg * (nw + g.wb - 0.1)]]), 'rgb(150,80,68)'); ctx.fillStyle = marca; }
        linea(F([[ini, sg * nw], [B.aFin, sg * nw]]), 0.15);
        if (g.hay((q + 2) % 4)) for (let a = 0.5; a < g.caja[q] + 0.2; a += 1) cuadros([[a, sg * (nw + 0.1)], [a, sg * (nw + g.wb - 0.1)]]);
        if (sg > 0) bici(aL + 7, nw + g.wb / 2);
      }
    }
    // línea transversal: de detención (continua) con stop o semáforo; de ceda el paso (discontinua) con ceda
    if (conLinea && un !== 'sale') linea(F([[aL, un === 'llega' ? -(hw[q] - 0.15) : 0.1], [aL, B.bBorde(q, aL, SEMI) - 0.05]]), 0.4, sen === 'ceda' && !g.sem ? [0.8, 0.4] : null);
    // zona de espera adelantada: la línea de las bicis, por delante de la de los coches, y una bici pintada en cada carril
    if (g.avanza && g.avanza[q] && un !== 'sale') {
      linea(F([[g.aLinBici[q], 0.1], [g.aLinBici[q], B.bBorde(q, g.aLinBici[q], SEMI) - 0.05]]), 0.4);
      if (!g.avanzaMotos) for (let j = 0; j < carr[q]; j++) bici(g.aLinBici[q] + 2.6, w * (j + 0.5));
    }
    const filas = un === 'sale' ? [] : un === 'llega' ? [...Array(2 * carr[q]).keys()].map(j => -nw + w * (j + 0.5)) : [...Array(carr[q]).keys()].map(j => w * (j + 0.5));
    for (let jj = 0; jj < filas.length; jj++) {
      const b = filas[jj];      // (para las flechas: el primero es el carril de la izquierda y el último, el de la derecha)
      if (sen === 'stop') { // STOP pintado: se lee llegando (lo de abajo de las letras, del lado de quien llega)
        ctx.lineJoin = 'round';
        'STOP'.split('').forEach((ch, i) => {
          const x0 = -1.2 + i * 0.64;
          for (const tr of LETRAS[ch]) linea(F(tr.map(p => [aL + 2.9 - p[1] * 1.6, b + x0 + p[0] * 0.48])), 0.14);
        });
      }
      if (sen === 'ceda') { // triángulo con la punta hacia quien llega
        ctx.lineJoin = 'miter';
        linea(F([[aL + 5.1, b], [aL + 1.5, b + 0.6], [aL + 1.5, b - 0.6]]), 0.2, null, true);
        ctx.lineJoin = 'round';
      }
      if (filas.length > 1 && g.flechas !== false) { // flechas de selección de carril: de frente y, en los carriles de los lados, además hacia su lado
        const p = aL + (sen ? 9 : 5);
        relleno(F([[p, b], [p + 1.9, b + 0.45], [p + 1.9, b + 0.09], [p + 5, b + 0.09], [p + 5, b - 0.09], [p + 1.9, b - 0.09], [p + 1.9, b - 0.45]]));
        for (const sg of [jj === 0 ? -1 : 0, jj === filas.length - 1 ? 1 : 0]) {
          if (!sg || !g.hay((q + (sg > 0 ? 1 : 3)) % 4)) continue;
          relleno(F([[p + 3.9, b], [p + 3.5, b], [p + 2.9, b + sg * 0.5], [p + 3.3, b + sg * 0.5]]));
          relleno(F([[p + 3.7, b + sg * 0.45], [p + 2.3, b + sg * 0.45], [p + 3.0, b + sg * 1.1]]));
        }
      }
    }
    // paso para ciclistas (M-4.4): dos filas de cuadros de lado a lado, en vez de las franjas
    if (g.pasoBici && g.pasoBici[q]) for (let bb = -(hw[q] - 0.5); bb <= hw[q] - 0.49; bb += 1) cuadros([[g.aPaso[q] + 0.5, bb], [g.aPaso[q] + 3.5, bb]]);
    // paso de peatones: franjas de medio metro, a lo largo de la calle
    else if (g.paso[q]) for (let bb = -(hw[q] - 0.5); bb <= hw[q] - 0.49; bb += 1) relleno(F([[g.aPaso[q], bb - 0.25], [g.aPaso[q] + 4, bb - 0.25], [g.aPaso[q] + 4, bb + 0.25], [g.aPaso[q], bb + 0.25]]));
  }
}

// Desgaste del asfalto (mismos canales que pintaDesgaste de suelo.js: rojo = claro u oscuro, verde = rugosidad, azul = pintura que queda).
// En los últimos 30 m de cada brazo, que se repiten, solo hay rodadas y juntas a lo largo.
export function pintaDesgasteCruce(g, B, lado, S, rng, lienzoNuevo) {
  const { w, hw, n: carr } = g, medio = lado / 2, libre = medio - PERIODO - 4, Q = [0, 1, 2, 3].filter(g.hay);
  const traza = (x, k, pts, cierra) => { x.beginPath(); pts.forEach((p, i) => { const X = (medio + p[0]) * k, Y = (medio - p[1]) * k; i ? x.lineTo(X, Y) : x.moveTo(X, Y); }); if (cierra) x.closePath(); };
  // capa suave, a un cuarto de tamaño
  const s = S / 4, k = s / lado, c1 = lienzoNuevo(s, s), x1 = c1.getContext('2d');
  x1.fillStyle = 'rgb(128,128,255)'; x1.fillRect(0, 0, s, s); x1.lineCap = 'round'; x1.lineJoin = 'round';
  for (let i = 0; i < 90; i++) { // manchas grandes, claras y oscuras
    const X = (rng() * 2 - 1) * libre, Y = (rng() * 2 - 1) * libre, r = (2 + rng() * 6) * k, v = 128 + (rng() - 0.5) * 30 | 0;
    const gr = x1.createRadialGradient((medio + X) * k, (medio - Y) * k, 0, (medio + X) * k, (medio - Y) * k, r);
    gr.addColorStop(0, `rgba(${v},${v > 128 ? 134 : 124},255,0.6)`); gr.addColorStop(1, `rgba(${v},128,255,0)`);
    x1.fillStyle = gr; x1.beginPath(); x1.arc((medio + X) * k, (medio - Y) * k, r, 0, TAU); x1.fill();
  }
  // polvo claro junto a los bordes
  x1.strokeStyle = 'rgba(152,146,255,0.55)'; x1.lineWidth = 1.5 * k;
  for (let q = 0; q < 4; q++) { traza(x1, k, B.cadena(q, -ARCEN + 0.1, medio + 4)); x1.stroke(); }
  // rodadas: dos por carril; las de quien llega siguen hasta el centro del cruce
  x1.strokeStyle = 'rgb(106,100,206)'; x1.lineWidth = 0.66 * k;
  const rodada = pts => { for (const d of [-0.82, 0.82]) { traza(x1, k, lateral(pts, d)); x1.stroke(); } };
  for (const q of Q) for (let j = 0; j < carr[q]; j++) for (const sg of [1, -1]) rodada([[sg > 0 && g.hay((q + 2) % 4) ? 0 : g.caja[q], sg * w * (j + 0.5)], [medio + 4, sg * w * (j + 0.5)]].map(p => gira(p, q)));
  // goteo de aceite donde se espera ante la línea
  x1.strokeStyle = 'rgba(88,96,255,0.75)'; x1.lineWidth = 0.55 * k;
  for (const q of Q) if (g.senal[q] || g.sem) for (let j = 0; j < carr[q]; j++) { traza(x1, k, [[g.aLin[q] + 1.5, w * (j + 0.5)], [g.aLin[q] + 9, w * (j + 0.5)]].map(p => gira(p, q))); x1.stroke(); }
  // capa fina, a tamaño completo
  const c = lienzoNuevo(S, S), x = c.getContext('2d'), K = S / lado;
  x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; x.drawImage(c1, 0, 0, S, S); c1.width = c1.height = 0;
  x.lineCap = 'round'; x.lineJoin = 'round';
  // juntas del extendido, a lo largo de cada calle
  x.strokeStyle = 'rgba(90,112,255,0.75)'; x.lineWidth = Math.max(1, 0.05 * K);
  for (const q of Q) for (let j = 0; j < carr[q]; j++) for (const sg of j ? [1, -1] : [1]) { traza(x, K, [[g.hay((q + 2) % 4) ? 0 : g.caja[q], sg * (j * w + 0.34)], [medio + 4, sg * (j * w + 0.34)]].map(p => gira(p, q))); x.stroke(); }
  // parches de asfalto más nuevo, con el borde sellado
  const parche = pts => {
    traza(x, K, pts, true); x.fillStyle = `rgba(${88 + rng() * 24 | 0},138,255,0.85)`; x.fill();
    x.strokeStyle = 'rgba(66,84,255,0.9)'; x.lineWidth = Math.max(1.2, 0.07 * K); x.stroke();
  };
  for (let i = 0; i < 9; i++) {
    const q = Q[rng() * Q.length | 0], sg = rng() < 0.5 ? -1 : 1, j = rng() * carr[q] | 0, largo = 3 + rng() * 8;
    const a0 = B.aRecta - 12 + rng() * Math.max(1, libre - largo - B.aRecta + 10), b0 = j * w + 0.3 + rng() * 0.6, b1 = b0 + (1.4 + rng() * (w - 2.4));
    parche([[a0, sg * b0], [a0 + largo, sg * b0], [a0 + largo, sg * b1], [a0, sg * b1]].map(p => gira(p, q)));
  }
  // grietas selladas con betún
  for (let i = 0; i < 14; i++) {
    const q = Q[rng() * Q.length | 0], p = gira([g.caja[q] + rng() * Math.max(1, libre - g.caja[q] - 12), (rng() * 2 - 1) * (hw[q] - 0.5)], q);
    let px = p[0], py = p[1], dir = q * Math.PI / 2 + (rng() < 0.3 ? Math.PI / 2 : 0) + (rng() - 0.5) * 0.5;
    const pts = [[px, py]]; for (let m = 6 + rng() * 16 | 0; m > 0; m--) { dir += (rng() - 0.5) * 0.7; px += Math.cos(dir) * 0.45; py += Math.sin(dir) * 0.45; pts.push([px, py]); }
    x.strokeStyle = 'rgba(54,60,255,0.92)'; x.lineWidth = Math.max(1.2, (0.05 + rng() * 0.05) * K); traza(x, K, pts); x.stroke();
  }
  return c;
}

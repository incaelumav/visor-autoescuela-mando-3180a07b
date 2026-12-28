// piezas_marcas.js — marcas y piezas sueltas que piden los grupos «Quién manda», «Marcas en el suelo» y «Sin señales». Lo llama piezas_temario.js.
//   montaMarcas(sim, lista, THREE, VEH, grupo, cuando) → { grupo, ponTiempo(t), libera() }.   lista = esc.pintadas + variante.pintadas
//
// Sitio de cada cosa. En un cruce o una glorieta, cada elemento lleva brazo: q y sus puntos son [a, b] (a = metros al centro a lo largo del brazo,
// b = a la izquierda de quien sale: los carriles que llegan están en b > 0). En una carretera (esc.via) son [u, der] (der = a la derecha del eje para el
// sentido s, que por defecto es 1). Lo que se lee (flechas, letras, símbolos) mira a quien llega al cruce, o a quien se aleja con sale: true.
//   linea       { pts, ancho: 0.15, trazo: [raya, hueco], color }          color: 'blanca' (por defecto) | 'amarilla' | 'azul'
//   zona        { pts, color }                                            polígono convexo relleno (color: el de arriba o 'asfalto', 'rojo', 'tierra', 'acera')
//   cebreado    { pts, raya: 0.5, hueco: 1.2, giro: grados }                cebreado M-7.1 / M-7.2, con su línea continua alrededor (polígono convexo)
//   cuadricula  { pts: 4 esquinas, paso: 1.4 }                              cuadrícula amarilla M-7.10
//   flecha      { en, mov: ['recto', 'der', 'izq'] }                        flechas de selección de carril M-5.2
//   texto       { en, t, ancho, alto, color }                              letras o números (STOP, BUS, …)
//   limite      { en, t }                                                 velocidad máxima pintada, dentro de su óvalo (M-6.7)
//   dibujo      { en, t: 'pmr' | 'moto' | 'bici', ancho, alto }              silla de ruedas M-6.8, moto M-6.13, bici M-6.10
//   isleta      { pts, alto: 0.15, hito: [a, b] }                           isleta con bordillo (polígono convexo) y, si se pide, un hito cilíndrico en la punta
//   placa       { en, tipos: ['R-401a'], sale, alto }                       señal en un poste, de cara a quien llega (senales.js)
//   semaforo    { poste: [a, b], brazo, alto, cabezas: [{ b, lente: 'todo' | 'izq' | 'recto', luz: [[t0, 'rojo' | 'ambar' | 'verde'], …] }] }   báculo con luces encima de cada carril
//   conos       { pts, cada, luz }                                         los mismos conos de piezas_autopista.js, también en un cruce
//   railes      { a0, a1, b: [b, …], catenaria: true }                       vía de tranvía a lo largo de un brazo, embutida en la calle
//   camino      { pts, ancho, liso, tierra }                              carril suelto (una raqueta, una salida), con sus líneas de borde; liso: sin líneas; tierra: sin asfaltar
//   gasolinera  { en, giro }                                              marquesina con dos surtidores
//   cancela     { en, ancho }                                             dos pilares y una verja abierta, a la salida de una finca
//   seto        { pts, alto, ancho }                                      seto que tapa la vista
//   operario    { en, mira, cara: [[t0, 'stop' | 'paso'], …] }               operario de obra con su paleta: STOP (R-2) por un lado y paso (R-400c) por el otro
//   persona     { en, mira, modelo, chaleco }                               alguien de pie, quieto
//   valla       { pts: [a, b] → [a, b] }                                     vallas de cierre de calle, metálicas y con patas, una detrás de otra
//   suelto      { en, t, hasta }                                            algo que se le cae a alguien (una bolsa de tela), entre esos dos segundos
//   caja        { q }                                                     (cruces con todos los brazos de tierra) cubre también el centro
// Formas y colores: catálogo oficial de marcas viales (anexo I del Reglamento General de Circulación, RD 465/2025). Las medidas son orientativas.
import { taller } from './piezas_util.js?v=54cf7c144e';
import { prepara, dibuja } from './senales.js?v=54cf7c144e';
import { montaAutopista } from './piezas_autopista.js?v=54cf7c144e';
import { creaPersonaQueAnda } from './agente.js?v=54cf7c144e';

const COL = { blanca: 0xe8e8e2, amarilla: 0xe3b417, azul: 0x2f6fc4, rojo: 0x9c3b31 }, DEG = Math.PI / 180;

export function montaMarcas(sim, lista, THREE, VEH, padre, cuando) {
  const g = sim.g, tramo = g.tipo === 'tramo', G = new THREE.Group(); G.name = 'marcas-y-piezas'; padre.add(G);
  const T = taller(THREE, G), S = new THREE.Group(), L = [], extra = []; S.name = 'placas-marcas'; G.add(S);
  const capa = n => ({ polygonOffset: true, polygonOffsetFactor: -n, polygonOffsetUnits: -n });
  for (const k in COL) T.mat(k, () => T.std(COL[k], { roughness: 0.7, ...capa(5) }));
  T.mat('asfalto', () => T.std(0x3d3f42, { roughness: 0.95, ...capa(3) })); T.mat('tierra', () => T.std(0x6f5d48, { roughness: 1, ...capa(3) })); T.mat('acera', () => T.std(0xa9a69e, { roughness: 0.9 }));
  T.mat('bordillo', () => T.std(0xb9b6ad, { roughness: 0.9 })); T.mat('metal', () => T.std(0x9aa0a6, { roughness: 0.4, metalness: 0.7 })); T.mat('negro', () => T.std(0x141618, { roughness: 0.6 })); T.mat('verde', () => T.std(0x1f7a3d, { roughness: 0.6 }));
  T.mat('blanco', () => T.std(0xecebe6, { roughness: 0.6 })); T.mat('rojoliso', () => T.std(0xb4231c, { roughness: 0.5 })); T.mat('piedra', () => T.std(0xb7a98f, { roughness: 1 })); T.mat('goma', () => T.std(0x1a1b1d, { roughness: 0.9 }));

  T.mat('suelta', () => { const t = T.lienzo(512, 512, (x, w) => { let z = 7; const az = () => (z = (z * 16807) % 2147483647) / 2147483647; x.fillStyle = '#6a5a47'; x.fillRect(0, 0, w, w); for (let i = 0; i < 260; i++) { x.fillStyle = az() < 0.5 ? 'rgba(112,88,62,0.10)' : 'rgba(140,121,97,0.10)'; x.beginPath(); x.arc(az() * w, az() * w, 10 + az() * 34, 0, 7); x.fill(); } for (let i = 0; i < 5200; i++) { x.fillStyle = ['rgba(146,130,108,0.5)', 'rgba(62,50,37,0.5)', 'rgba(112,104,94,0.5)'][az() * 3 | 0]; x.beginPath(); x.arc(az() * w, az() * w, 0.6 + az() * 1.9, 0, 7); x.fill(); } }); return T.std(t ? 0xffffff : 0x6a5a47, { map: t, roughness: 1, ...capa(3) }); });

  for (const m of lista) {
    const q = m.brazo ?? 3, c = Math.round(Math.cos(q * Math.PI / 2)), s = Math.round(Math.sin(q * Math.PI / 2)), sg = m.sale || m.s === -1 ? -1 : 1;
    // (a, b) → plano (x, y); lee(en, x, y): x a la derecha de quien lo lee, y hacia delante
    const pl = tramo ? (a, b) => g.xy(a, -sg * b) : (a, b) => [a * c - b * s, a * s + b * c];
    const lee = tramo ? (en, x, y) => [en[0] + sg * y, en[1] + x] : (en, x, y) => [en[0] - sg * y, en[1] + sg * x];
    const P = (p, y = 0.03) => { const w = pl(p[0], p[1]); return [w[0], y, -w[1]]; }, rumbo = (() => { const o = pl(0, 0), e = pl(...lee([0, 0], 0, 1)); return Math.atan2(e[1] - o[1], e[0] - o[0]); })();
    // cuatro esquinas [a, b] tumbadas en el suelo, siempre con la cara hacia arriba
    const losa = (k, F, y, uv) => { let Q = F.map(p => P(p, y)); const u = [Q[1][0] - Q[0][0], Q[1][2] - Q[0][2]], w = [Q[2][0] - Q[0][0], Q[2][2] - Q[0][2]]; let U = uv; if (u[1] * w[0] - u[0] * w[1] < 0) { Q = Q.reverse(); U = uv && [...uv].reverse(); } T.cuad(k, Q, U); };
    const poli = (k, pts, y) => { for (let i = 1; i < pts.length - 1; i++) losa(k, [pts[0], pts[i], pts[i + 1], pts[i + 1]], y); };
    const raya = (k, p, r, an, y) => { const da = r[0] - p[0], db = r[1] - p[1], l = Math.hypot(da, db) || 1, x = -db / l * an / 2, z = da / l * an / 2; losa(k, [[p[0] + x, p[1] + z], [p[0] - x, p[1] - z], [r[0] - x, r[1] - z], [r[0] + x, r[1] + z]], y); };
    const trazos = (k, pts, an, tr, y) => { let en = true, queda = tr ? tr[0] : 1e9; for (let i = 0; i < pts.length - 1; i++) { let p = pts[i]; const r = pts[i + 1]; for (;;) { const l = Math.hypot(r[0] - p[0], r[1] - p[1]); if (l < 1e-6) break; const d = Math.min(l, queda), f = [p[0] + (r[0] - p[0]) * d / l, p[1] + (r[1] - p[1]) * d / l]; if (en) raya(k, p, f, an, y); queda -= d; if (queda < 1e-6) { en = !en; queda = tr[en ? 0 : 1]; } p = f; } } };
    const recorta = (F, R) => {      // lo que queda del polígono F dentro del convexo R
      let area = 0; R.forEach((p, i) => { const r = R[(i + 1) % R.length]; area += p[0] * r[1] - r[0] * p[1]; }); const C = area > 0 ? R : [...R].reverse(); let o = F;
      C.forEach((p, i) => { const r = C[(i + 1) % C.length], d = x => (r[0] - p[0]) * (x[1] - p[1]) - (r[1] - p[1]) * (x[0] - p[0]), n = []; o.forEach((x, j) => { const y = o[(j + 1) % o.length], dx = d(x), dy = d(y); if (dx >= 0) n.push(x); if (dx >= 0 !== dy >= 0) { const f = dx / (dx - dy); n.push([x[0] + (y[0] - x[0]) * f, x[1] + (y[1] - x[1]) * f]); } }); o = n; });
      return o;
    };
    const rayado = (k, pts, giro, an, paso, y) => { const co = Math.cos(giro * DEG), se = Math.sin(giro * DEG), n = pts.map(p => -p[0] * se + p[1] * co), t = pts.map(p => p[0] * co + p[1] * se), t0 = Math.min(...t) - 1, t1 = Math.max(...t) + 1; for (let d = Math.min(...n) + an; d < Math.max(...n); d += paso) { const X = (u, v) => [u * co - v * se, u * se + v * co], R = recorta([X(t0, d - an / 2), X(t1, d - an / 2), X(t1, d + an / 2), X(t0, d + an / 2)], pts); if (R.length > 2) poli(k, R, y); } };
    const k = COL[m.color] ? m.color : m.color || 'blanca';
    const rotulo = (clave, en, ancho, alto, dibuja) => { const mt = T.mat('rot-' + clave, () => { const t = T.lienzo(512, Math.round(512 * alto / ancho), (x, w, h) => { x.clearRect(0, 0, w, h); dibuja(x, w, h); }); return T.std(0xffffff, { map: t, transparent: true, visible: !!t, roughness: 0.7, depthWrite: false, ...capa(6) }); }); void mt; losa('rot-' + clave, [lee(en, -ancho / 2, 0), lee(en, ancho / 2, 0), lee(en, ancho / 2, alto), lee(en, -ancho / 2, alto)], 0.034, [[0, 0], [1, 0], [1, 1], [0, 1]]); };
    const letras = (x, w, h, t, color) => { x.fillStyle = color; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.font = 'bold 400px Arial, sans-serif'; const me = x.measureText(t), an = me.width || 300, al = (me.actualBoundingBoxAscent || 290) + 6; x.save(); x.translate(w / 2, h * 0.985); x.scale(w * 0.96 / an, h * 0.97 / al); x.fillText(t, 0, 0); x.restore(); };
    const tinta = { blanca: '#e8e8e2', amarilla: '#e3b417', azul: '#2f6fc4' };
    const HAZ = {
      linea() { trazos(k, m.pts, m.ancho ?? 0.15, m.trazo, m.alto); },
      zona() { poli(k, m.pts, k === 'asfalto' || k === 'tierra' ? 0.022 : 0.026); },
      cebreado() { trazos(k, [...m.pts, m.pts[0]], m.borde ?? 0.15); rayado(k, m.pts, m.giro ?? 45, m.raya ?? 0.5, (m.raya ?? 0.5) + (m.hueco ?? 1.2)); },
      cuadricula() { trazos('amarilla', [...m.pts, m.pts[0]], 0.15); for (const x of [45, 135]) rayado('amarilla', m.pts, x, 0.13, m.paso ?? 1.4); },
      flecha() {
        const F = pts => pts.map(p => lee(m.en, p[0], p[1])), M = m.mov || ['recto'], recto = M.includes('recto');
        losa(k, F([[-0.09, 0], [0.09, 0], [0.09, recto ? 3.1 : 2.1], [-0.09, recto ? 3.1 : 2.1]])); if (recto) losa(k, F([[-0.45, 3.1], [0.45, 3.1], [0, 5], [0, 5]]));
        for (const [lado, x] of [['der', 1], ['izq', -1]]) if (M.includes(lado)) { losa(k, F([[0, 1.1], [0, 1.5], [x * 0.5, 2.1], [x * 0.5, 1.7]])); losa(k, F([[x * 0.45, 1.3], [x * 0.45, 2.7], [x * 1.1, 2.0], [x * 1.1, 2.0]])); if (!recto) losa(k, F([[-0.09, 1.6], [0.09, 1.6], [0.09, 2.0], [x * 0.5, 2.1]])); }
      },
      texto() { rotulo(m.t + (m.color || ''), m.en, m.ancho ?? 2.2, m.alto ?? 1.8, (x, w, h) => letras(x, w, h, m.t, tinta[k] || k)); },
      limite() { rotulo('lim' + m.t, m.en, m.ancho ?? 1.6, m.alto ?? 4, (x, w, h) => { x.strokeStyle = tinta.blanca; x.lineWidth = w * 0.085; x.beginPath(); x.ellipse(w / 2, h / 2, w * 0.45, h * 0.475, 0, 0, 7); x.stroke(); x.translate(w * 0.17, h * 0.24); letras(x, w * 0.66, h * 0.52, m.t, tinta.blanca); }); },
      dibujo() {
        rotulo('dib' + m.t, m.en, m.ancho ?? 1.2, m.alto ?? 1.6, (x, w, h) => {
          x.scale(w / 100, h / 100); x.strokeStyle = x.fillStyle = tinta.blanca; x.lineWidth = 7; x.lineCap = x.lineJoin = 'round'; const via = P => { x.beginPath(); P.forEach((p, i) => (i ? x.lineTo(...p) : x.moveTo(...p))); x.stroke(); }, aro = (a, b, r, ini = 0, fin = 7) => { x.beginPath(); x.arc(a, b, r, ini, fin); x.stroke(); };
          if (m.t === 'pmr') { x.beginPath(); x.arc(42, 12, 8, 0, 7); x.fill(); x.lineWidth = 9; via([[43, 27], [46, 56], [70, 56], [80, 84], [90, 80]]); via([[44, 40], [66, 40]]); x.lineWidth = 7; aro(46, 68, 25, 0.55, 3.95); }
          else if (m.t === 'moto') { aro(20, 70, 15); aro(80, 70, 15); x.lineWidth = 9; via([[20, 70], [40, 52], [66, 52], [80, 70]]); via([[62, 52], [66, 30], [78, 30]]); x.beginPath(); x.ellipse(56, 43, 15, 9, -0.1, 0, 7); x.fill(); via([[24, 44], [44, 46]]); }
          else { x.lineWidth = 6; aro(22, 66, 18); aro(78, 66, 18); via([[22, 66], [42, 38], [68, 38], [78, 66]]); via([[42, 38], [50, 66], [68, 38]]); via([[22, 66], [50, 66]]); via([[36, 28], [46, 28]]); via([[68, 38], [66, 24], [76, 22]]); }
        });
      },
      isleta() {
        const h = m.alto ?? 0.15; let area = 0; m.pts.forEach((p, i) => { const a = P(p), b = P(m.pts[(i + 1) % m.pts.length]); area += a[0] * b[2] - b[0] * a[2]; }); const R = area < 0 ? m.pts : [...m.pts].reverse(); poli('acera', R, h);
        R.forEach((p, i) => { const r = R[(i + 1) % R.length]; T.cuad('bordillo', [P(p, 0), P(r, 0), P(r, h), P(p, h)]); });
        if (m.hito) { const o = P(m.hito, h); T.tubo('verde', o, [o[0], h + 0.75, o[2]], 0.1, null, 18); for (const y of [0.5, 0.62]) T.tubo('blanco', [o[0], h + y, o[2]], [o[0], h + y + 0.06, o[2]], 0.103, null, 18); }
      },
      placa() { const o = P(m.en, 0); T.placa(S, { x: o[0], y: m.alto ?? 0.15, z: o[2], giro: rumbo - Math.PI / 2, placas: m.tipos.map(t => ({ tipo: t.split(':')[0], texto: t.split(':')[1] })) }); },
      semaforo() {
        const o = P(m.poste, 0), Y = m.alto ?? 5.6, giro = rumbo - Math.PI / 2, u = [-Math.cos(rumbo), Math.sin(rumbo)], fin = P([m.poste[0], Math.min(...m.cabezas.map(x => x.b)) - 0.3], 0);
        T.tubo('metal', [o[0], 0, o[2]], [o[0], Y + 0.35, o[2]], 0.11, null, 14, 0.08); T.tubo('metal', [o[0], Y + 0.3, o[2]], [fin[0], Y + 0.42, fin[2]], 0.06, null, 12, 0.045);
        for (const x of m.cabezas) {
          const p = P([m.poste[0], x.b], 0), luz = {}; T.caja('negro', p[0], Y - 0.32, p[2], 0.4, 1.16, 0.26, null, [0, giro, 0]); T.caja('blanco', p[0] - u[0] * 0.02, Y - 0.32, p[2] - u[1] * 0.02, 0.62, 1.4, 0.02, null, [0, giro, 0]); T.tubo('metal', [p[0], Y + 0.2, p[2]], [p[0], Y + 0.42, p[2]], 0.03);
          ['rojo', 'ambar', 'verde'].forEach((n, i) => {
            const color = ['#ff2a1a', '#ffb21a', '#1dff6a'][i], clave = 'sem-' + x.lente + n, t = T.lienzo(128, 128, (c2, w) => { c2.fillStyle = '#0a0c0d'; c2.fillRect(0, 0, w, w); c2.beginPath(); c2.arc(64, 64, 60, 0, 7); c2.fillStyle = color; c2.fill(); if (x.lente && x.lente !== 'todo') { if (n === 'verde') { c2.fillStyle = '#0a0c0d'; c2.fill(); c2.strokeStyle = color; } else c2.strokeStyle = '#0a0c0d'; c2.lineWidth = 15; c2.lineCap = c2.lineJoin = 'round'; c2.translate(64, 64); if (x.lente === 'izq') c2.rotate(-Math.PI / 2); if (x.lente === 'der') c2.rotate(Math.PI / 2); c2.beginPath(); c2.moveTo(0, 38); c2.lineTo(0, -34); c2.moveTo(-26, -8); c2.lineTo(0, -36); c2.lineTo(26, -8); c2.stroke(); } });
            const mt = new THREE.MeshStandardMaterial({ color: 0x0b0c0d, map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.03, roughness: 0.4 }), geo = new THREE.CircleGeometry(0.15, 28), o2 = new THREE.Mesh(geo, mt); T.geos.push(geo); extra.push(mt);
            o2.position.set(p[0] + u[0] * 0.14, Y + 0.04 - i * 0.36, p[2] + u[1] * 0.14); o2.rotation.y = giro; o2.name = clave; G.add(o2); luz[n] = mt;
          });
          L.push(t => { let e = null; for (const [t0, l] of x.luz) if (t >= t0) e = l; for (const n in luz) luz[n].emissiveIntensity = n === e ? 2.8 : 0.03; });
        }
      },
      conos() { const gx = tramo ? g : { ...g, xy: (u, lat) => { const w = pl(u, -lat); return [w[0], w[1], 0]; }, eje: () => [0, 0, rumbo], altura: null, alturaEn: () => 0 }; L.push(conPon(montaAutopista({ ...sim, g: gx }, [{ ...m }], THREE, VEH, G, cuando))); },
      railes() {
        T.mat('carril', () => T.std(0x8d9196, { roughness: 0.25, metalness: 0.9, ...capa(6) })); T.mat('hormigon', () => T.std(0x8a8780, { roughness: 0.95, ...capa(3) }));
        for (const b of m.b) { losa('hormigon', [[m.a0, b - 1.15], [m.a1, b - 1.15], [m.a1, b + 1.15], [m.a0, b + 1.15]], 0.024); for (const x of [-0.7175, 0.7175]) { losa('goma', [[m.a0, b + x - 0.075], [m.a1, b + x - 0.075], [m.a1, b + x + 0.075], [m.a0, b + x + 0.075]], 0.028); losa('carril', [[m.a0, b + x - 0.03], [m.a1, b + x - 0.03], [m.a1, b + x + 0.03], [m.a0, b + x + 0.03]], 0.032); }
          if (m.catenaria) T.tubo('goma', P([m.a0, b], 5.55), P([m.a1, b], 5.55), 0.012, null, 6); }
        if (m.catenaria) for (const a of m.postes || []) { const lado = m.borde ?? 5; for (const x of [-lado, lado]) T.tubo('metal', P([a, x], 0), P([a, x], 6.4), 0.09, null, 12, 0.07); T.tubo('metal', P([a, -lado], 6.1), P([a, lado], 6.1), 0.02, null, 8); for (const b of m.b) T.tubo('metal', P([a, b], 6.1), P([a, b], 5.55), 0.012, null, 6); }
      },
      camino() {      // va pegado al terreno (que en un cruce está 15 cm más alto que la calzada) y no se pinta encima de los carriles
        T.mat('firme', () => { const t = T.lienzo(256, 256, (x, w) => { x.fillStyle = '#4a4b4d'; x.fillRect(0, 0, w, w); let z = 7; const az = () => (z = (z * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 5200; i++) { const v = 52 + az() * 48 | 0; x.fillStyle = `rgba(${v},${v},${v + 2},.5)`; x.fillRect(az() * w, az() * w, 1.5, 1.5); } }); if (t) t.wrapS = t.wrapT = THREE.RepeatWrapping; return T.std(t ? 0xffffff : 0x4a4b4d, { map: t, roughness: 0.95, side: THREE.DoubleSide, ...capa(3) }); });
        const an = m.ancho ?? 4, F = [[...m.pts[0]]]; for (let i = 1; i < m.pts.length; i++) { const p = m.pts[i - 1], r = m.pts[i], l = Math.hypot(r[0] - p[0], r[1] - p[1]), n = Math.max(1, Math.ceil(l / 0.4)); for (let k2 = 1; k2 <= n; k2++) F.push([p[0] + (r[0] - p[0]) * k2 / n, p[1] + (r[1] - p[1]) * k2 / n]); }
        const n = F.length, lado = (i, d) => { const p = F[i], a = F[Math.max(0, i - 1)], b = F[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [p[0] - (b[1] - a[1]) / l * d, p[1] + (b[0] - a[0]) / l * d]; };
        const alto = (p, d) => { const w = pl(p[0], p[1]); return [w[0], (g.altura ? g.altura(w[0], w[1]) : 0) + d, -w[1]]; }, dentro = p => { const w = pl(p[0], p[1]); return g.hw && (Math.abs(w[1]) < g.hw[0] - 0.3 || (Math.abs(w[0]) < g.hw[1] - 0.3 && g.hay(w[1] > 0 ? 1 : 3))); };
        const cae = Math.max(4, Math.round(an / 0.3)), pinta = (mat, d0, d1, k2, d, uv) => { for (let i = 0; i < n - 1; i++) for (let k3 = 0; k3 < k2; k3++) { const a = d0 + (d1 - d0) * k3 / k2, b = d0 + (d1 - d0) * (k3 + 1) / k2, Q = [lado(i, a), lado(i + 1, a), lado(i + 1, b), lado(i, b)]; if (Q.some(dentro)) continue; let W = Q.map(p => alto(p, d)); if ((W[1][2] - W[0][2]) * (W[2][0] - W[0][0]) - (W[1][0] - W[0][0]) * (W[2][2] - W[0][2]) < 0) { W.reverse(); Q.reverse(); } T.cuad(mat, W, uv && Q.map(p => [p[0] / 3, p[1] / 3])); } };
        pinta(m.tierra ? 'suelta' : 'firme', -an / 2, an / 2, cae, m.liso ? 0.022 : 0.025, true); if (!m.liso && !m.tierra) for (const x of [-1, 1]) pinta('blanca', x * (an / 2 - 0.42), x * (an / 2 - 0.3), 1, 0.032);
      },
      gasolinera() {
        const o = P(m.en, 0), M = new THREE.Group(), t = taller(THREE, M); M.position.set(o[0], 0, o[2]); M.rotation.y = rumbo + (m.giro || 0) * DEG; for (const x of ['blanco', 'rojoliso', 'metal', 'negro', 'acera', 'goma']) t.mat(x, () => T.mats[x]);
        t.caja('blanco', 0, 4.75, 0, 12, 0.5, 7); t.caja('rojoliso', 0, 4.75, 0, 12.06, 0.2, 7.06); for (const x of [-3.6, 3.6]) { t.tubo('metal', [x, 0, 0], [x, 4.5, 0], 0.16); t.caja('acera', x, 0.09, 0, 3.6, 0.18, 1.2); for (const d of [-0.9, 0.9]) { t.caja('blanco', x + d, 0.95, 0, 0.7, 1.55, 0.5); t.caja('rojoliso', x + d, 1.78, 0, 0.72, 0.18, 0.52); for (const z of [-0.26, 0.26]) t.caja('negro', x + d, 1.35, z, 0.46, 0.3, 0.02); t.tubo('goma', [x + d + 0.37, 1.3, 0], [x + d + 0.42, 0.5, 0.1], 0.02, null, 8); } }
        t.cierra(M, 'gasolinera-'); G.add(M);
      },
      cancela() { const h = (m.ancho ?? 4) / 2; for (const x of [-1, 1]) { const o = P(lee(m.en, x * (h + 0.3), 0), 0); T.caja('piedra', o[0], 0.95, o[2], 0.6, 1.9, 0.6, null, [0, rumbo, 0]); T.caja('acera', o[0], 1.95, o[2], 0.72, 0.1, 0.72, null, [0, rumbo, 0]); const a = lee(m.en, x * h, -0.1), b = lee(m.en, x * h, -h + 0.1); for (const y of [0.35, 0.75, 1.15, 1.5]) T.tubo('verde', P(a, y), P(b, y), 0.03, null, 8); for (let i = 0; i <= 5; i++) { const p = [a[0] + (b[0] - a[0]) * i / 5, a[1] + (b[1] - a[1]) * i / 5]; T.tubo('verde', P(p, 0.2), P(p, 1.6), 0.025, null, 8); } } },
      seto() {
        T.mat('hoja', () => { const t = T.lienzo(256, 256, (x, w) => { x.fillStyle = '#33502a'; x.fillRect(0, 0, w, w); let z = 11; const az = () => (z = (z * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 2600; i++) { x.fillStyle = ['#2a4522', '#4a6a35', '#5d7c40', '#223a1c'][az() * 4 | 0]; x.beginPath(); x.ellipse(az() * w, az() * w, 3 + az() * 4, 2, az() * 3, 0, 7); x.fill(); } }); if (t) t.wrapS = t.wrapT = THREE.RepeatWrapping; return T.std(0xffffff, { map: t, roughness: 1 }); });
        const al = m.alto ?? 2.2, an = (m.ancho ?? 1.2) / 2; let z = 5; const az = () => (z = (z * 16807) % 2147483647) / 2147483647, F = [];
        for (let i = 0; i < m.pts.length - 1; i++) { const p = m.pts[i], r = m.pts[i + 1], l = Math.hypot(r[0] - p[0], r[1] - p[1]), n = Math.ceil(l / 0.7), x = -(r[1] - p[1]) / l, y = (r[0] - p[0]) / l; for (let j = i ? 1 : 0; j <= n; j++) { const c2 = [p[0] + (r[0] - p[0]) * j / n, p[1] + (r[1] - p[1]) * j / n], w = an * (0.9 + az() * 0.25), h = al * (0.93 + az() * 0.12); F.push([[w * 0.9, 0], [w * 1.08, h * 0.3], [w, h * 0.75], [w * 0.6, h * 0.97], [0, h], [-w * 0.6, h * 0.97], [-w, h * 0.75], [-w * 1.08, h * 0.3], [-w * 0.9, 0]].map(([d, y2]) => P([c2[0] + x * d + (az() - 0.5) * 0.12, c2[1] + y * d + (az() - 0.5) * 0.12], y2))); } }
        T.mats.hoja.side = THREE.DoubleSide; T.piel('hoja', F, (i, j) => [i * 0.5, j * 0.4]); for (const X of [F[0], F[F.length - 1]]) for (let j = 1; j < 7; j++) T.cuad('hoja', [X[0], X[j], X[j + 1], X[j + 1]]);
      },
      persona() { const w = pl(m.en[0], m.en[1]); L.push(conPon(creaPersonaQueAnda(THREE, VEH, G, { t: -1, camino: [[w[0], w[1]], [w[0], w[1]]], hacia: rumbo + Math.PI + (m.mira || 0) * DEG, modelo: m.modelo, color: m.color, chaleco: m.chaleco ?? m.que === 'operario', alto: () => m.alto ?? 0 }))); },
      operario() {
        HAZ.persona(); const o = P(lee(m.en, -0.42, -0.12), 0), D = new THREE.Group(); D.position.set(o[0], 0, o[2]); G.add(D); T.tubo('blanco', [o[0], 0.75, o[2]], [o[0], 1.75, o[2]], 0.018, null, 10);
        const dib = t => { const x = T.lienzo(256, 256, () => {}); if (x) prepara([t]).then(() => { const c2 = x.image.getContext('2d'); c2.clearRect(0, 0, 256, 256); dibuja(c2, t, 0, 0, 256, 256, {}); x.needsUpdate = true; }).catch(() => {}); return x; };
        [['R-2', 0], ['R-400c', Math.PI]].forEach(([t, r]) => { const x = dib(t), mt = new THREE.MeshStandardMaterial({ map: x, alphaTest: 0.5, roughness: 0.5, emissive: 0xffffff, emissiveMap: x, emissiveIntensity: 0.06 }), ge = new THREE.PlaneGeometry(0.6, 0.6), q2 = new THREE.Mesh(ge, mt); T.geos.push(ge); extra.push(mt); q2.position.set(Math.sin(r) * 0.012, 2.02, Math.cos(r) * 0.012); q2.rotation.y = r; q2.name = 'paleta-' + t; D.add(q2); });
        const g0 = rumbo - Math.PI / 2; L.push(t => { let c2 = 'stop'; for (const [t0, x] of m.cara || []) if (t >= t0) c2 = x; D.rotation.y = g0 + (c2 === 'stop' ? 0 : Math.PI); });
      },
valla() {
        T.mat('valla', () => T.std(0xc9ccd0, { roughness: 0.35, metalness: 0.75 })); T.mat('lonaRB', () => { const t = T.lienzo(256, 32, (x, w, h) => { x.fillStyle = '#f4f4f1'; x.fillRect(0, 0, w, h); x.fillStyle = '#c8181e'; for (let i = -1; i < 5; i++) { x.beginPath(); x.moveTo(i * 64, h); x.lineTo(i * 64 + 32, h); x.lineTo(i * 64 + 64, 0); x.lineTo(i * 64 + 32, 0); x.fill(); } }); return T.std(0xffffff, { map: t, roughness: 0.55, side: THREE.DoubleSide }); });
        const [p, r] = m.pts, l = Math.hypot(r[0] - p[0], r[1] - p[1]), n = Math.max(1, Math.round(l / 2.3)), en = (k, d = 0) => [p[0] + (r[0] - p[0]) * k - (r[1] - p[1]) / l * d, p[1] + (r[1] - p[1]) * k + (r[0] - p[0]) / l * d], tb = (a, b, g2) => T.tubo('valla', a, b, g2, null, 10);
        for (let i = 0; i < n; i++) {
          const a = (i + 0.03) / n, b = (i + 0.97) / n, A = y => P(en(a), y), B = y => P(en(b), y);
          tb(A(0.12), A(1.05), 0.02); tb(B(0.12), B(1.05), 0.02); tb(A(1.05), B(1.05), 0.02); tb(A(0.2), B(0.2), 0.016); for (let j = 1; j < 15; j++) { const k = a + (b - a) * j / 15; tb(P(en(k), 0.2), P(en(k), 1.05), 0.0065); }
          for (const k of [a + 0.12 / n, b - 0.12 / n]) { tb(P(en(k, -0.32), 0.02), P(en(k), 0.2), 0.014); tb(P(en(k, 0.32), 0.02), P(en(k), 0.2), 0.014); }
          const g1 = [P(en(a, 0.03), 0.62), P(en(b, 0.03), 0.62), P(en(b, 0.03), 0.86), P(en(a, 0.03), 0.86)]; T.cuad('lonaRB', g1, [[0, 0], [2.2, 0], [2.2, 1], [0, 1]]); T.cuad('lonaRB', [P(en(b, -0.03), 0.62), P(en(a, -0.03), 0.62), P(en(a, -0.03), 0.86), P(en(b, -0.03), 0.86)], [[0, 0], [2.2, 0], [2.2, 1], [0, 1]]);
        }
        if (T.mats.lonaRB.map) T.mats.lonaRB.map.wrapS = THREE.RepeatWrapping;
      },
      suelto() {
        const D = new THREE.Group(), w = P(m.en, 0), tela = T.mat('tela', () => T.std(0xb08a4e, { roughness: 0.95 })), pn = (ge, x, y, z, e2, ro) => { const o = new THREE.Mesh(ge, tela); o.position.set(x, y, z); o.scale.set(...e2); if (ro) o.rotation.set(...ro); o.castShadow = true; T.geos.push(ge); D.add(o); };
        pn(new THREE.SphereGeometry(1, 26, 18), 0, 0.12, 0, [0.21, 0.13, 0.13]); pn(new THREE.SphereGeometry(1, 20, 14), 0.13, 0.1, 0.03, [0.13, 0.1, 0.11]); pn(new THREE.SphereGeometry(1, 20, 14), -0.12, 0.09, -0.02, [0.12, 0.09, 0.1]); for (const z of [-0.05, 0.06]) pn(new THREE.TorusGeometry(0.13, 0.011, 8, 28, Math.PI), -0.02, 0.2, z, [1, 1, 1], [z * 9, 0, 0.1]); D.position.set(w[0], 0, w[2]); G.add(D); L.push(t => { D.visible = t >= m.t && t < (m.hasta ?? 1e9); });
      },
caja() {      // el centro y las cuatro esquinas, hasta el bordillo
        const h = g.hw[0] + 0.5, h2 = g.hw[1] + 0.5, r = g.rc, uv = Q => Q.map(p => [p[0] / 7.4, p[1] / 7.4]), S = Q => losa('suelta', Q, 0.02, uv(Q)); S([[-h, -h2], [h, -h2], [h, h2], [-h, h2]]);
        for (const x of [-1, 1]) for (const y of [-1, 1]) for (let i = 0; i < 10; i++) { const f = k2 => { const t = (i + k2) / 10 * Math.PI / 2; return [x * (h + r - r * Math.sin(t)), y * (h2 + r - r * Math.cos(t))]; }; S([[x * h, y * h2], f(0), f(1), f(1)]); }
      },
    };
    if (HAZ[m.que]) HAZ[m.que](); else console.warn('piezas_marcas: no sé hacer', m.que);
  }
  function conPon(x) { return t => x.ponTiempo(t); }
  T.cierra(G, 'marca-');
  return { grupo: G, ponTiempo(t) { for (const f of L) f(t); }, libera() { T.libera(); for (const m of extra) m.dispose(); G.removeFromParent(); } };
}

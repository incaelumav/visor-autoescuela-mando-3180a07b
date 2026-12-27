// extras_calle.js — lo que falta por dibujar en las escenas de calle: marcas de aparcamiento, vado, parada de autobús, garaje
// y la puerta que se abre. No importa three: se le pasa. creaExtras(sim, esc, THREE) → { grupo, ponTiempo(t), libera() }.
// Mismo plano que cruces.js (x este, y norte); en la escena 3D, (x, alto, -y).
//
// esc.marcas: [{ tipo, brazo (3 = sur), lado: 'llega' | 'sale' (de qué acera), a0, a1: metros al centro del cruce, … }]
//   'linea'     zona de aparcamiento en línea (M-7.3a, discontinua); con cortes: [a, a, …] pinta cada plaza (M-7.3b); b: línea de dentro
//   'bateria'   plazas en batería recta (M-7.4a): cortes: [a, a, …]; b: hasta dónde llegan hacia la calzada
//   'amarilla'  junto al bordillo: discontinua = prohibido estacionar (M-7.7); continua: true = prohibido parar y estacionar (M-7.8)
//   'zigzag'    zigzag amarillo, sitio reservado (M-7.9)
//   'vado'      bordillo rebajado en a (ancho: 3,4 m) y su placa de prohibido estacionar en vado (R-308e)
//   'bus'       parada de autobús: zigzag, letras BUS (M-6.2), poste con su placa (S-19) y marquesina
//   'garaje'    garaje abierto en a, con la boca a «fondo» metros del bordillo (3,4); abre: [t0, t1] = segundos en que sube su puerta (sin él, ya está abierta)
// Además, sin pedirlo en esc.marcas: los brazos sin asfaltar (cruce.tierra) se cubren de tierra con sus dos rodadas, y quien va a pie con
// llevaBici: true en su actor lleva una bici de la mano, a su izquierda. A quien lleve balon: { t, … } se le escapa un balón a la calzada (balon.js).
// Los colores y las formas de las marcas constan en Autoescuela\SENALES_catalogo_vigente.md; las MEDIDAS (anchos de línea, largo de los
// trazos, tamaño de letras) y el dibujo de las placas NO constan ahí: son aproximados y hay que cotejarlos con el catálogo del BOE.
import { creaBalones } from './balon.js?v=f06bd4718f';
import { estadoTras as estado } from './tras_golpe.js?v=f06bd4718f';      // el mismo que usa app.js: sabe también lo que pasa después de un golpe

const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]], BORDE = 0.5, Y = 0.03, ACERA = 0.15;

function montador() {      // junta cajas y cuadriláteros en una sola malla por material
  const M = {};
  const de = k => (M[k] ||= { p: [], n: [], uv: [], i: [] });
  const cara = (k, P) => {      // cuatro puntos [x, alto, z]; la normal sale del orden (antihorario visto desde fuera)
    const m = de(k), o = m.p.length / 3, [A, B, , D] = P, u = B.map((v, i) => v - A[i]), w = D.map((v, i) => v - A[i]);
    const c = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...c) || 1;
    for (const q of P) { m.p.push(...q); m.n.push(c[0] / l, c[1] / l, c[2] / l); }
    m.uv.push(0, 0, 1, 0, 1, 1, 0, 1); m.i.push(o, o + 1, o + 2, o, o + 2, o + 3);
  };
  return { M, cara };
}

export function creaExtras(sim, esc, THREE) {
  const grupo = new THREE.Group(); grupo.name = 'extras-calle';
  const mats = {}, geos = [], texs = [], puertas = [], portones = [], g = sim.g, { M, cara } = montador();
  const std = (color, x = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.8, metalness: 0, ...x });
  const pinta = c => std(c, { roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, side: THREE.DoubleSide });
  const rotulo = (an, al, dibuja) => {      // textura pintada (sin documento, como en la prueba de Node, queda lisa)
    if (typeof document === 'undefined') return null;
    const c = document.createElement('canvas'); c.width = an; c.height = al; dibuja(c.getContext('2d'), an, al);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; texs.push(t); return t;
  };
  const placa = (x, cx, cy, r) => {      // disco azul con orla y una barra rojas: estacionamiento prohibido
    x.fillStyle = '#c4161c'; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill();
    x.fillStyle = '#1c4fa1'; x.beginPath(); x.arc(cx, cy, r * 0.8, 0, 7); x.fill();
    x.strokeStyle = '#c4161c'; x.lineWidth = r * 0.2; x.beginPath(); x.moveTo(cx - r * 0.6, cy - r * 0.6); x.lineTo(cx + r * 0.6, cy + r * 0.6); x.stroke();
  };
  const HAZ = {
    blanca: () => pinta(0xe8e8e2), amarilla: () => pinta(0xe3b417), hormigon: () => std(0xa9a69e), muro: () => std(0xd9d2c4), dentro: () => std(0x8f8b84), oscuro: () => std(0x24272b), goma: () => std(0x17181a),
    metal: () => std(0x9aa0a6, { roughness: 0.4, metalness: 0.7 }), cristal: () => std(0xbfd6e0, { roughness: 0.1, transparent: true, opacity: 0.28, side: THREE.DoubleSide, depthWrite: false }),
    vado: () => std(0xffffff, { map: rotulo(256, 340, (x, w, h) => { x.fillStyle = '#f4f4f2'; x.fillRect(0, 0, w, h); placa(x, w / 2, 125, 95); x.fillStyle = '#1b1b1b'; x.font = 'bold 64px sans-serif'; x.textAlign = 'center'; x.fillText('VADO', w / 2, 300); }) }),
    bus: () => std(0xffffff, { map: rotulo(256, 256, (x, w, h) => { x.fillStyle = '#1c4fa1'; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; x.fillRect(40, 60, 176, 120); x.fillStyle = '#1c4fa1'; for (let i = 0; i < 4; i++) x.fillRect(52 + i * 40, 76, 32, 44); x.fillStyle = '#fff'; for (const c of [80, 176]) { x.beginPath(); x.arc(c, 186, 20, 0, 7); x.fill(); } }) }),
    letras: () => { const t = rotulo(256, 512, (x, w, h) => { x.fillStyle = '#e8e8e2'; x.font = 'bold 128px sans-serif'; x.textAlign = 'center'; x.setTransform(1, 0, 0, 4, 0, 0); x.fillText('BUS', w / 2, 108, w - 8); }); return std(0xffffff, { map: t, transparent: true, visible: !!t, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }); },
  };
  HAZ.tierra = () => std(0xffffff, { roughness: 1, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, map: rotulo(512, 512, (x, w, h) => {      // u: de lado a lado; v: a lo largo
    let z = 7; const az = () => (z = (z * 16807) % 2147483647) / 2147483647;
    x.fillStyle = '#6a5a47'; x.fillRect(0, 0, w, h);
    const mancha = (px, py, r, c) => { x.fillStyle = c; for (const dy of [-h, 0, h]) { x.beginPath(); x.arc(px, py + dy, r, 0, 7); x.fill(); } };      // repetida arriba y abajo: casa con el trozo siguiente
    for (let i = 0; i < 260; i++) mancha(az() * w, az() * h, 10 + az() * 34, az() < 0.5 ? 'rgba(112,88,62,0.10)' : 'rgba(140,121,97,0.10)');
    for (const c of [0.17, 0.35, 0.65, 0.83]) for (let k = -14; k <= 14; k++) { x.fillStyle = `rgba(58,46,34,${0.028 * (1 - Math.abs(k) / 15)})`; x.fillRect(c * w - 14 + k * 0.6, 0, 28, h); }      // rodadas
    for (let i = 0; i < 5200; i++) mancha(az() * w, az() * h, 0.6 + az() * 1.9, ['rgba(146,130,108,0.5)', 'rgba(62,50,37,0.5)', 'rgba(112,104,94,0.5)'][Math.floor(az() * 3)]);      // piedrecitas
  }) });
  const mat = k => (mats[k] ||= HAZ[k] ? HAZ[k]() : std(+k, { roughness: 0.35, metalness: 0.2 }));
  const malla = (k, m, sombra) => {
    const geo = new THREE.BufferGeometry(); geos.push(geo);
    geo.setAttribute('position', new THREE.Float32BufferAttribute(m.p, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(m.n, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(m.uv, 2)); geo.setIndex(m.i);
    const o = new THREE.Mesh(geo, mat(k)); o.castShadow = !!sombra; o.receiveShadow = k !== 'cristal'; return o;
  };
  const PLANAS = ['blanca', 'amarilla', 'letras', 'cristal'];

  for (const m of (g.tipo === 'cruce' && esc.marcas) || []) {
    const q = m.brazo ?? 3, sg = m.lado === 'sale' ? -1 : 1, u = DIRS[q], n = [-u[1] * sg, u[0] * sg], hw = g.hw[q], bB = hw + BORDE;
    // a: a lo largo de la calle; b: desde el eje hacia esa acera; y: altura
    const P = (a, b, y = Y) => [u[0] * a + n[0] * b, y, -(u[1] * a + n[1] * b)];
    const llano = (k, a0, a1, b0, b1, y) => cara(k, sg > 0 ? [P(a0, b0, y), P(a0, b1, y), P(a1, b1, y), P(a1, b0, y)].reverse() : [P(a0, b0, y), P(a0, b1, y), P(a1, b1, y), P(a1, b0, y)]);
    const caja = (k, a0, a1, b0, b1, y0, y1) => {      // caja alineada con la calle
      const F = [[P(a0, b0, y0), P(a0, b1, y0), P(a0, b1, y1), P(a0, b0, y1)], [P(a1, b0, y0), P(a1, b0, y1), P(a1, b1, y1), P(a1, b1, y0)], [P(a0, b0, y0), P(a0, b0, y1), P(a1, b0, y1), P(a1, b0, y0)], [P(a0, b1, y0), P(a1, b1, y0), P(a1, b1, y1), P(a0, b1, y1)], [P(a0, b0, y1), P(a0, b1, y1), P(a1, b1, y1), P(a1, b0, y1)], [P(a0, b0, y0), P(a1, b0, y0), P(a1, b1, y0), P(a0, b1, y0)]];
      for (const f of F) cara(k, sg > 0 ? f.reverse() : f);
    };
    const linea = (k, p, r, an) => {      // raya recta de [a, b] a [a, b]
      const da = r[0] - p[0], db = r[1] - p[1], l = Math.hypot(da, db), x = -db / l * an / 2, y = da / l * an / 2;
      const f = [P(p[0] + x, p[1] + y), P(p[0] - x, p[1] - y), P(r[0] - x, r[1] - y), P(r[0] + x, r[1] + y)]; cara(k, sg > 0 ? f : f.reverse());
    };
    const trazos = (k, a0, a1, b, raya, hueco, an) => { for (let a = a0; a < a1 - 0.05; a += raya + hueco) linea(k, [a, b], [Math.min(a1, a + raya), b], an); };
    const zigzag = (a0, a1, b0, b1) => { const N = Math.max(2, Math.round((a1 - a0) / 1)); for (let i = 0; i < N; i++) linea('amarilla', [a0 + (a1 - a0) * i / N, i % 2 ? b1 : b0], [a0 + (a1 - a0) * (i + 1) / N, i % 2 ? b0 : b1], 0.12); };
    const poste = (a, b, alto) => caja('metal', a - 0.03, a + 0.03, b - 0.03, b + 0.03, ACERA, alto);
    // placa que mira a quien llega por ese lado de la calle (con «sale», al que se aleja del cruce)
    const cartel = (k, a, b, y0, an, al) => { const s = sg > 0 ? 1 : -1, f = [P(a + 0.045 * s, b - an / 2, y0), P(a + 0.045 * s, b + an / 2, y0), P(a + 0.045 * s, b + an / 2, y0 + al), P(a + 0.045 * s, b - an / 2, y0 + al)]; cara(k, f); caja('metal', a - 0.012, a + 0.012, b - an / 2, b + an / 2, y0, y0 + al); };
    if (m.tipo === 'linea') {
      const b = m.b ?? hw - 1.8, c = m.cortes;      // plaza de 2,2 m hasta el bordillo
      if (c) { linea('blanca', [c[0], b], [c[c.length - 1], b], 0.1); for (const a of c) linea('blanca', [a, b], [a, bB - 0.1], 0.1); } else trazos('blanca', m.a0, m.a1, b, 1, 1, 0.1);
    } else if (m.tipo === 'bateria') for (const a of m.cortes) linea('blanca', [a, m.b ?? hw - 3.9], [a, bB - 0.05], 0.1);
    else if (m.tipo === 'amarilla') { if (m.continua) linea('amarilla', [m.a0, bB - 0.15], [m.a1, bB - 0.15], 0.12); else trazos('amarilla', m.a0, m.a1, bB - 0.15, 1, 1, 0.12); }
    else if (m.tipo === 'zigzag') zigzag(m.a0, m.a1, m.b0 ?? hw - 2.8, m.b1 ?? bB - 0.2);
    else if (m.tipo === 'vado') {
      const h = (m.ancho || 3.4) / 2, f = [P(m.a - h, bB - 0.1, Y), P(m.a - h, bB + 0.3, ACERA + 0.012), P(m.a + h, bB + 0.3, ACERA + 0.012), P(m.a + h, bB - 0.1, Y)];
      cara('hormigon', sg > 0 ? f.reverse() : f); llano('hormigon', m.a - h, m.a + h, bB + 0.3, bB + 2.65, ACERA + 0.012);
      if (m.placa !== false) { poste(m.a + h + 0.3, bB + 0.5, 2.5); cartel('vado', m.a + h + 0.3, bB + 0.5, 1.85, 0.45, 0.6); }
    } else if (m.tipo === 'bus') {
      const am = (m.a0 + m.a1) / 2, bA = bB + 1.1; for (const [x, y] of [[m.a0, am - 2.4], [am + 2.4, m.a1]]) zigzag(x, y, hw - 2.4, bB - 0.25);      // a los dos lados de las letras
      { const d = 2 * sg, y = Y + 0.006; cara('letras', [P(am + d, hw - 2.6, y), P(am + d, hw - 0.6, y), P(am - d, hw - 0.6, y), P(am - d, hw - 2.6, y)]); }
      const aP = m.a0 + 0.8; poste(aP, bB + 0.5, 2.9); cartel('bus', aP, bB + 0.5, 2.3, 0.55, 0.55);
      const x0 = am - 1.8, x1 = am + 1.8;      // marquesina: cuatro postes, techo, fondo de cristal y banco
      for (const a of [x0, x1]) for (const b of [bA, bA + 1.1]) caja('metal', a - 0.035, a + 0.035, b - 0.035, b + 0.035, ACERA, 2.45);
      caja('oscuro', x0 - 0.15, x1 + 0.15, bA - 0.25, bA + 1.2, 2.45, 2.55);
      caja('cristal', x0, x1, bA + 1.09, bA + 1.11, 0.4, 2.3); caja('cristal', x1 - 0.01, x1 + 0.01, bA + 0.1, bA + 1.05, 0.4, 2.3);
      caja('metal', x0 + 0.6, x1 - 0.6, bA + 0.65, bA + 1.0, 0.56, 0.61); for (const a of [x0 + 0.8, x1 - 0.8]) caja('metal', a - 0.03, a + 0.03, bA + 0.7, bA + 0.95, ACERA, 0.56);
    } else if (m.tipo === 'garaje') {
      const b0 = bB + (m.fondo ?? 3.4), b1 = b0 + (m.largo || 6), h = (m.boca || 2.8) / 2, ex = h + (m.pared || 0.7), s = ACERA, al = 2.3, t = 3.05;
      llano('hormigon', m.a - h, m.a + h, bB + 2.6, b1, s + 0.012);
      for (const [x, y] of [[m.a - ex, m.a - h], [m.a + h, m.a + ex]]) caja('muro', x, y, b0, b1, 0, t);
      caja('muro', m.a - h, m.a + h, b0, b0 + 0.25, al, t); caja('dentro', m.a - h, m.a + h, b1 - 0.15, b1, 0, t);
      caja('oscuro', m.a - ex - 0.15, m.a + ex + 0.15, b0 - 0.2, b1 + 0.15, t, t + 0.15);
      {      // la puerta, basculante: el canto de abajo sube recto por la boca y el de arriba entra hacia dentro, hasta quedar bajo el techo
        const L = al - s - 0.04, eje = new THREE.Group(), hoja = new THREE.Group(), mm = montador(), e = 0.03, k = h - 0.03;
        const cj = (mt, x0, x1, y0, y1, z0, z1) => { for (const f of [[[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]], [[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], [[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]]]) mm.cara(mt, f); };
        cj('metal', -k, k, 0, L, -e, e); for (let i = 1; i < 5; i++) cj('oscuro', -k, k, L * i / 5 - 0.012, L * i / 5 + 0.012, -e - 0.006, -e + 0.01);      // lamas
        for (const c in mm.M) hoja.add(malla(c, mm.M[c], true));
        const p = P(m.a, b0 + 0.32, 0); eje.position.set(p[0], 0, p[2]); eje.rotation.y = Math.atan2(n[0], -n[1]);      // +z de la hoja, hacia dentro del garaje
        eje.add(hoja); grupo.add(eje); portones.push({ hoja, L, al, abre: m.abre });
      }
    }
  }
  // camino sin asfaltar: desde donde acaba la calle asfaltada, de borde a borde, en trozos de 7 m con el mismo dibujo
  if (g.tipo === 'cruce' && g.tierra) for (let q = 0; q < 4; q++) if (g.tierra[q]) {
    const u = DIRS[q], n = [-u[1], u[0]], b = g.hw[q] + BORDE, P = (a, c) => [u[0] * a + n[0] * c, 0.02, -(u[1] * a + n[1] * c)];
    for (let a = g.caja[q] + BORDE; a < 300; a += 7) cara('tierra', [P(a, -b), P(a, b), P(a + 7, b), P(a + 7, -b)].reverse());
  }
  for (const k in M) grupo.add(malla(k, M[k], !PLANAS.includes(k)));

  // Bici de la mano: a la izquierda de quien la empuja y algo adelantada; las ruedas giran con lo que anda
  const bicis = [];
  for (const a of sim.actores) if (a.d.llevaBici) {
    const G = new THREE.Group(), R = 0.34, ruedas = [], pon = (geo, k, donde) => { geos.push(geo); const o = new THREE.Mesh(geo, mat(k)); o.castShadow = true; (donde || G).add(o); return o; };
    const tubo = (k, p, r, gr, donde) => { const v = new THREE.Vector3(r[0] - p[0], r[1] - p[1], r[2] - p[2]), o = pon(new THREE.CylinderGeometry(gr, gr, v.length(), 10), k, donde); o.position.set((p[0] + r[0]) / 2, (p[1] + r[1]) / 2, (p[2] + r[2]) / 2); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize()); return o; };
    for (const x of [-0.52, 0.52]) {
      const w = new THREE.Group(); w.position.set(x, R, 0); G.add(w); ruedas.push(w);
      pon(new THREE.TorusGeometry(R - 0.018, 0.018, 8, 40), 'goma', w); pon(new THREE.TorusGeometry(R - 0.042, 0.009, 6, 40), 'metal', w);
      for (let i = 0; i < 12; i++) { const t = i * Math.PI / 6; tubo('metal', [0, 0, i % 2 ? 0.02 : -0.02], [Math.cos(t) * (R - 0.04), Math.sin(t) * (R - 0.04), 0], 0.0018, w); }
      tubo('metal', [0, 0, -0.05], [0, 0, 0.05], 0.014, w);
    }
    const C = String(0x2c6f8f), eje = [-0.08, 0.28, 0], sill = [-0.24, 0.8, 0], dir = [0.36, 0.86, 0], dir2 = [0.4, 0.7, 0];
    tubo(C, eje, sill, 0.016); tubo(C, [-0.22, 0.74, 0], dir, 0.016); tubo(C, eje, dir2, 0.019); tubo(C, dir, dir2, 0.021);
    for (const z of [-0.045, 0.045]) { tubo(C, [-0.52, R, z], eje, 0.009); tubo(C, [-0.52, R, z], [-0.22, 0.74, z * 0.4], 0.008); tubo(C, [0.52, R, z], [0.41, 0.66, z * 0.7], 0.011); }
    tubo('metal', sill, [-0.27, 0.92, 0], 0.013); const s = pon(new THREE.SphereGeometry(1, 16, 10), 'goma'); s.scale.set(0.14, 0.035, 0.065); s.position.set(-0.25, 0.945, 0);
    tubo('metal', dir, [0.33, 0.97, 0], 0.012); tubo('metal', [0.33, 0.97, -0.25], [0.33, 0.97, 0.25], 0.011); for (const z of [-1, 1]) tubo('goma', [0.33, 0.97, z * 0.16], [0.28, 0.975, z * 0.28], 0.016);
    pon(new THREE.TorusGeometry(0.085, 0.008, 6, 28), 'metal').position.set(eje[0], eje[1], 0.05); tubo('metal', [eje[0], eje[1], 0.06], [eje[0] + 0.12, eje[1] - 0.12, 0.07], 0.008); tubo('metal', [eje[0], eje[1], -0.06], [eje[0] - 0.12, eje[1] + 0.12, -0.07], 0.008);
    grupo.add(G); bicis.push({ a, G, ruedas, R });
  }

  // Puertas: el motor da ptaT (segundo en que se abre) en el coche parado. La hoja gira sobre su canto delantero; detrás, el hueco oscuro.
  const LARGO = 1.02, DEL = 0.82, ABRE = 62 * Math.PI / 180;
  for (const a of sim.actores) {
    if (a.ptaT == null) continue;
    const s = a.d.puerta.lado === 'der' ? 1 : -1, W2 = a.T.W / 2, p = a.p, alto = a.T.alto ? 1.95 : 1.36;      // en 3D, la derecha del coche es +z
    const local = (pone) => { const mm = montador(), cj = (k, x0, x1, y0, y1, z0, z1) => { const V = (x, y, z) => [x, y, z];
      for (const f of [[V(x0, y0, z1), V(x1, y0, z1), V(x1, y1, z1), V(x0, y1, z1)], [V(x1, y0, z0), V(x0, y0, z0), V(x0, y1, z0), V(x1, y1, z0)], [V(x1, y0, z1), V(x1, y0, z0), V(x1, y1, z0), V(x1, y1, z1)], [V(x0, y0, z0), V(x0, y0, z1), V(x0, y1, z1), V(x0, y1, z0)], [V(x0, y1, z1), V(x1, y1, z1), V(x1, y1, z0), V(x0, y1, z0)], [V(x0, y0, z0), V(x1, y0, z0), V(x1, y0, z1), V(x0, y0, z1)]]) mm.cara(k, f); }; pone(cj); return Object.entries(mm.M).map(([k, m]) => malla(k, m, k !== 'cristal')); };
    const coche = new THREE.Group(), hoja = new THREE.Group(), hueco = new THREE.Group(), col = String(a.d.color), cint = alto * 0.64;
    coche.position.set(p[0], g.altura ? g.altura(p[0], p[1]) : 0, -p[1]); coche.rotation.y = p[2];
    hoja.position.set(DEL, 0, s * W2);
    for (const o of local(cj => {
      cj(col, -LARGO, 0, 0.27, cint, -0.035, 0.035); cj('oscuro', -LARGO + 0.06, -0.06, 0.34, cint - 0.04, s > 0 ? -0.06 : 0.035, s > 0 ? -0.035 : 0.06);      // chapa y tapizado
      cj(col, -LARGO, -LARGO + 0.05, cint, alto, -0.02, 0.02); cj(col, -0.42, -0.37, cint, alto, -0.02, 0.02); cj(col, -LARGO, -0.37, alto - 0.05, alto, -0.02, 0.02);      // marco
      cj('cristal', -LARGO + 0.05, -0.42, cint, alto - 0.05, -0.006, 0.006); cj('metal', -LARGO + 0.08, -LARGO + 0.24, cint - 0.12, cint - 0.09, s > 0 ? 0.035 : -0.055, s > 0 ? 0.055 : -0.035);
    })) hoja.add(o);
    for (const o of local(cj => cj('oscuro', DEL - LARGO + 0.03, DEL - 0.03, 0.31, cint - 0.02, s > 0 ? W2 - 0.03 : -W2 - 0.012, s > 0 ? W2 + 0.012 : -W2 + 0.03))) hueco.add(o);
    coche.add(hoja, hueco); coche.visible = false; grupo.add(coche); puertas.push({ a, s, coche, hoja });
  }
  // en la acera, 15 cm más alto
  const balones = creaBalones(sim, THREE, estado, (x, y) => (g.altura ? g.altura(x, y) || 0 : 0) + (g.tipo === 'cruce' && g.hw && Math.abs(x) > g.hw[3] + BORDE && Math.abs(y) > g.hw[0] + BORDE ? ACERA : 0)); if (balones) grupo.add(balones.grupo);
  const ponTiempo = t => {
    if (balones) balones.ponTiempo(t);
    for (const q of bicis) {
      const e = estado(sim, q.a, t), c = Math.cos(e.h), s = Math.sin(e.h), x = e.x + c * 0.2 - s * 0.46, y = e.y + s * 0.2 + c * 0.46;
      q.G.position.set(x, g.altura ? g.altura(x, y) || 0 : 0, -y); q.G.rotation.y = e.h; for (const w of q.ruedas) w.rotation.z = -e.s / q.R;
    }
    for (const q of portones) {
      const f = q.abre ? Math.max(0, Math.min(1, (t - q.abre[0]) / Math.max(0.1, q.abre[1] - q.abre[0]))) : 1, g1 = f * f * (3 - 2 * f) * Math.PI / 2;
      q.hoja.rotation.x = g1; q.hoja.position.y = q.al - 0.04 - (q.L) * Math.cos(g1);
    }
    for (const q of puertas) {
      const f = Math.max(0, Math.min(1, (t - q.a.ptaT) / 0.55)), e = f * f * (3 - 2 * f);
      q.coche.visible = f > 0; q.hoja.rotation.y = q.s * ABRE * e;      // el canto trasero (hacia -x) sale hacia fuera
      if (f > 0) { const w = estado(sim, q.a, t); q.coche.position.set(w.x, g.altura ? g.altura(w.x, w.y) || 0 : 0, -w.y); q.coche.rotation.y = w.h; }      // si al coche lo empujan, la puerta se va con él
    }
  };
  ponTiempo(0);
  return { grupo, ponTiempo, libera() { if (balones) balones.libera(); if (grupo.parent) grupo.parent.remove(grupo); geos.forEach(x => x.dispose()); texs.forEach(x => x.dispose()); Object.values(mats).forEach(x => x.dispose()); } };
}

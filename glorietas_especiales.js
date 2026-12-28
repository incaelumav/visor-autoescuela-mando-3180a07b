// glorietas_especiales.js — glorietas que no son un anillo entero: la partida (una avenida o un tranvía cruza la isleta) y la turboglorieta (carriles en
// espiral con separador). Sin three.js: se le pasa. Lo usan sim.js (medidas y líneas de dentro del anillo) y suelo.js (marcas e isletas).
//   glorieta.partida: { eje: 0 | 1 (brazos que se unen por el centro: 0 = este-oeste), via: true (lo que cruza es una plataforma de tranvía; su media
//     anchura es «med») }. Sin «via», la avenida tiene prioridad y cada ramal un ceda (R-1) antes de ella: la ley de tráfico, en sus conceptos
//     básicos, dice que las glorietas partidas no son glorietas propiamente dichas; manda la señal (RGC art. 56.5).
//   glorieta.ramal: q   ramal exterior que va del brazo q al siguiente sin pisar el anillo y acaba en un ceda.
//   glorieta.turbo: true (con carriles: 3, ent: 2, sal: 1). En cada media vuelta hay dos carriles. Los dos se abren hacia fuera a la vez: el de fuera acaba en la
//     salida este (o la oeste) y el de dentro pasa a ser el de fuera; por dentro nace otro. Es la turboglorieta básica, simplificada: círculos con una
//     espiral suave en vez de arcos con el centro desplazado. Medidas orientativas, no de proyecto.
// Recorrido por la turboglorieta: el de siempre (creaRuta) con carrilTurbo(brazo de entrada, 'izq' | 'der').
//   actor.interior: [{ ang: grados recorridos desde su entrada donde está la línea (o entrada: true, la suya; o 'linea': la de la glorieta partida; o en: [x, y], el punto donde está), a: [ids] (les cede), hueco: segundos (2),
//     verde: [[t0, t1], …] (semáforo de esa línea), cede: false (se la salta), sale: id (espera a que ese empiece a salir) }]. Sucesos: cedeDentro, rojoDentro, pasaDentro, pasaRojo.
const RAD = Math.PI / 180, TAU = Math.PI * 2, hyp = Math.hypot;
const ss = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
const polar = (r, gr) => [r * Math.cos(gr * RAD), r * Math.sin(gr * RAD)];
const arco = (r, a, b, paso = 0.25) => { const n = Math.max(2, Math.ceil(Math.abs(b - a) * RAD * (typeof r === 'function' ? 20 : r) / paso)), o = []; for (let i = 0; i <= n; i++) { const g = a + (b - a) * i / n; o.push(polar(typeof r === 'function' ? r(g) : r, g)); } return o; };

// ---------- Glorieta partida ----------
export function medidasPartida(c) {
  const N = c.carriles, w = c.w || 4, med = c.med || 1.5, R0 = c.R0 || 12, via = !!c.partida.via, eje = c.partida.eje || 0, nE = c.ent || Math.min(2, N), nS = c.sal || Math.min(2, N);
  const borde = via ? med : med + w * Math.max(nE, nS), h = borde + 0.5, eG = eje ? p => [-p[1], p[0]] : p => p;      // borde: de la línea de borde de lo que atraviesa; h: del bordillo
  const linea = Math.asin((h + 0.6) / R0) / RAD;      // grados antes del brazo en los que está la línea del anillo
  const trozo = (r, y0, s) => { const a = Math.asin(y0 / r) / RAD, L = arco(r, a, 180 - a); return s > 0 ? L : L.map(([x, y]) => [-x, -y]); };      // media luna de la isleta central, a un lado de la vía
  return { eje, via, borde, h, linea, trozos: (r, y0 = h) => [1, -1].map(s => trozo(r, y0, s).map(eG)),
    // R-1 de cada ramal: a la derecha de la calzada y otro a la izquierda, en la isleta
    senales(g, B) { if (via) return []; const o = []; for (const k of [eje, eje + 2]) { const gr = k * 90 - linea - 3, rB = bordeEn(B, linea + 3) + 1.5; for (const [r, y] of [[rB, 0], [R0 - 1.2, 0.12]]) { const G = r < R0 ? gr - 6 : gr, p = polar(r, G); o.push({ p, y, hacia: [Math.sin(G * RAD), -Math.cos(G * RAD)] }); } } return o; } };
}
// a cuántos metros del centro está el borde de la calzada «gr» grados antes del eje de un brazo (donde se abre la salida)
// dónde está el bordillo de fuera en cada glorieta partida ya dibujada: para poner ahí los semáforos (piezas_n_glorietas.js)
const ACERA = new Map(), clave = g => [g.R0, g.Rout, g.med, g.nEnt, g.partida && g.partida.via, g.partida && g.partida.eje].join();
export const guardaAcera = (g, B) => ACERA.set(clave(g), B), aceraDe = (g, gr) => (ACERA.has(clave(g)) ? bordeEn(ACERA.get(clave(g)), gr) : g.Rout + 3.5);
export function bordeEn(B, gr) {
  const S = B.S, c = [S.ac, -(B.bS + S.Rf)], d = polar(1, -gr); let r = hyp(...c) - S.Rf - 3;
  if (gr * RAD >= S.th) return hyp(...c) - S.Rf;      // aún no se ha abierto: es el borde del anillo
  for (; r < 60; r += 0.05) { const p = [d[0] * r, d[1] * r]; if (p[0] < S.ac ? hyp(p[0] - c[0], p[1] - c[1]) < S.Rf : p[1] < -B.bS) return r; } return r;
}

// ---------- Ramal exterior (glorieta.ramal: q) ----------
// Quien llega por el brazo q y sale por el siguiente no pasa por el anillo: va por fuera, separado por una isleta, y acaba en un ceda a los que salen de la
// glorieta. Un solo arco. Medidas orientativas. Pensado para carretera (urbana: false); una sola glorieta con un solo ramal.
const RR = 40, CR = (bE, bS) => [bS + RR, bE + RR], giraQ = (p, q) => { const [x, y] = p; return q % 4 === 0 ? [x, y] : q % 4 === 1 ? [-y, x] : q % 4 === 2 ? [-x, -y] : [y, -x]; };
const bordesG = g => [g.med + g.nEnt * g.w, g.med + g.nSal * g.w];
export function cadenaRamal(g, q, d, A, bE, bS, cortes) {
  const c = CR(bE, bS), P = [[A, bE - d]]; if (cortes) for (const a of cortes.filter(a => a > c[0] + 0.2 && a < A).reverse()) P.push([a, bE - d]);
  for (let gr = 270; gr >= 180; gr -= 1) P.push([c[0] + (RR + d) * Math.cos(gr * RAD), c[1] + (RR + d) * Math.sin(gr * RAD)]);
  if (cortes) for (const a of cortes.filter(a => a > c[1] + 0.2 && a < A)) P.push([bS - d, a]);
  P.push([bS - d, A]); return P.map(p => giraQ(p, q));
}
// por dónde va quien usa el ramal: para ruta.traza
export function trazaRamal(g) {
  const [bE, bS] = bordesG(g), c = CR(bE, bS), r = RR + g.w / 2, P = [[c[0] + 22, bE - g.w / 2]];
  for (let gr = 270; gr >= 180; gr -= 3) P.push([c[0] + r * Math.cos(gr * RAD), c[1] + r * Math.sin(gr * RAD)]); P.push([bS - g.w / 2, c[1] + 12]); return [P.map(p => giraQ(p, g.ramal))];
}
// isleta: entre el borde que tendría la glorieta sin ramal y la línea izquierda del ramal. Devuelve su contorno y dónde está el ceda (a la derecha y a la izquierda)
export function isletaRamal(g, B) {
  const c = CR(B.bE, B.bS), r = RR + g.w + 0.35, cad = [...B.bordeEnt(-0.35), ...arco(g.Rout + 0.35, B.E.th / RAD, 90 - B.S.th / RAD), ...B.bordeSal(-0.35).map(p => giraQ(p, 1))].filter(p => hyp(p[0] - c[0], p[1] - c[1]) > r + 0.45 && p[0] < c[0] && p[1] < c[1]);
  const an = p => Math.atan2(p[1] - c[1], p[0] - c[0]) / RAD + 360, a = an(cad[cad.length - 1]) % 360, b = an(cad[0]) % 360, L = []; for (let gr = a + 0.5; gr < b; gr += 1) L.push([c[0] + r * Math.cos(gr * RAD), c[1] + r * Math.sin(gr * RAD)]);
  const G = a + 1.2, en = R => giraQ([c[0] + R * Math.cos(G * RAD), c[1] + R * Math.sin(G * RAD)], g.ramal);
  return { pts: [...cad, ...L].map(p => giraQ(p, g.ramal)), ceda: [en(RR + 0.2), en(RR + g.w)], en, hacia: giraQ([-Math.sin(G * RAD), Math.cos(G * RAD)], g.ramal), G };      // hacia: de cara a quien llega
}
export const cedaRamal = (g, B) => { const I = isletaRamal(g, B); return [(I.ceda[0][0] + I.ceda[1][0]) / 2, (I.ceda[0][1] + I.ceda[1][1]) / 2]; };
export const senalesRamal = (g, B) => { const I = isletaRamal(g, B); return [{ p: I.en(RR - 1.5), hacia: I.hacia, y: 0 }]; };

// ---------- Turboglorieta ----------
// Media vuelta de abajo: de 180° (oeste) a 360°; la de arriba, de 0° a 180°. x: por dónde va de su media vuelta (0 a 1). k: 0 borde de dentro, 1 separador, 2 borde de fuera.
const media = gr => ((((gr % 180) + 180) % 180) / 180);
export const radioTurbo = (g, k, gr) => g.R0 + g.w * (k + ss(media(gr)));
const GIROS = (entra, k0) => { const x = media(entra * 90), L = [{ en: -x * 180, a: k0 + 1, dur: 180, cede: false, sigue: true }]; if (k0 === 0) L.push({ en: 180 - x * 180, a: 2, dur: 180, cede: false, sigue: true }); return L; };
export const carrilTurbo = (entra, lado) => ({ entra, cEnt: lado === 'der' ? 1 : 0, anillo: lado === 'der' ? 1 : 0, cambios: GIROS(entra, lado === 'der' ? 1 : 0) });
export const SEPARA = [[42, 91], [132, 176], [222, 271], [312, 356]];      // dónde hay bordillo separador (grados): se abre delante de cada entrada, para que el carril izquierdo llegue adentro
// pico que separa el carril que se va del que sigue, delante del brazo este (o del oeste): cierra el paso a otra vuelta
export const pico = g => { const r = g.R0 + 2 * g.w, F = g.Rout + 0.55; return [[r - 0.25, -2.4], [r + 0.5, -2.2], [r + 2.2, -1.2], [F, -0.85], [F, 0.95], [r + 1.4, 0.95], [r + 0.2, 0.5], [r - 0.25, -0.4]]; };
const giro180 = P => P.map(([x, y]) => [-x, -y]);
// Todo lo levantado de la turboglorieta, en polígonos: [{ tipo: 'dentro' | 'fuera' | 'separa' | 'pico', pts }]
export function isletasTurbo(g, creaRuta) {
  const { R0, w, Rout } = g, L = [];
  for (const m of [180, 0]) {      // por dentro, lo que la espiral deja libre: acaba en escalón, y ahí nace el carril nuevo
    const a = [], b = []; for (let gr = m + 22; gr <= m + 180.01; gr += 2) { a.push(polar(R0 - 0.35, gr)); b.push(polar(radioTurbo(g, 0, Math.min(gr, m + 179.99)) , gr)); }
    L.push({ tipo: 'dentro', pts: [...a, ...b.reverse()] });
  }
  for (const [a, b] of SEPARA) { const f = d => gr => radioTurbo(g, 1, gr) + d; L.push({ tipo: 'separa', pts: [...arco(f(0.17), a, b), ...arco(f(-0.17), a, b).reverse()], gr: [a, b] }); }
  L.push({ tipo: 'pico', pts: pico(g) }, { tipo: 'pico', pts: giro180(pico(g)) });
  // por fuera, entre cada entrada y la salida siguiente: lo que no pisa nadie
  const rutas = []; for (let q = 0; q < 4; q++) for (const lado of ['izq', 'der']) for (let s = 1; s <= 3; s++) if (vale(q, lado, s)) rutas.push(creaRuta(g, { ...carrilTurbo(q, lado), salidas: s, cSal: 0, desde: 1, hasta: 1, int: false }));
  for (let q = 0; q < 4; q++) {
    const a = [], b = [];
    for (let gr = q * 90 + 14; gr <= q * 90 + 76; gr += 1) {
      let r = radioTurbo(g, 2, gr) + 0.25;
      for (const ru of rutas) for (let i = 0; i < ru.nS; i += 2) { const d = Math.atan2(ru.Y[i], ru.X[i]) / RAD - gr, R = hyp(ru.X[i], ru.Y[i]); if (R < Rout + 6 && Math.abs(((d + 540) % 360) - 180) < 5) r = Math.max(r, R + 1.9); }
      if (Rout + 0.55 - r > 0.5) { a.push(polar(r, gr)); b.push(polar(Rout + 0.55, gr)); } else if (a.length > 6) break; else { a.length = b.length = 0; }
    }
    if (a.length > 6) L.push({ tipo: 'fuera', pts: [...b, ...a.reverse()], borde: a });
  }
  return L;
}
// ¿Se puede ir del carril de entrada a esa salida? El de la derecha acaba en la primera salida este u oeste; el de la izquierda, en la siguiente.
export const vale = (q, lado, s) => { const ultima = (q % 2 ? 1 : 2) + (lado === 'izq' ? 2 : 0); return s <= ultima && s >= (lado === 'izq' ? ultima - 1 : 1); };

// ---------- Marcas en el suelo ----------
export function pintaEspecial(g, B, { linea, relleno, creaRuta, marca, ctx, plano }) {
  const { R0, Rout } = g;
  if (g.ramal != null) {
    const I = isletaRamal(g, B); if (plano) relleno(I.pts, '#7d7f78'); linea(I.pts, 0.15, null, true); linea(I.ceda, 0.4, [0.8, 0.4]); if (ctx) ctx.fillStyle = marca;
    const m = cedaRamal(g, B), h = I.hacia, n = [-h[1], h[0]], en = (a, b) => [m[0] + h[0] * a + n[0] * b, m[1] + h[1] * a + n[1] * b]; ctx.lineJoin = 'miter'; linea([en(5.2, 0), en(1.6, 0.6), en(1.6, -0.6)], 0.2, null, true); ctx.lineJoin = 'round'; return;
  }
  if (g.partida) {
    const P = g.partida, eG = P.eje ? p => [-p[1], p[0]] : p => p;
    for (const L of P.trozos(R0 + 0.28, P.borde - 0.1)) linea(L, 0.15, null, true);
    for (const k of [P.eje, P.eje + 2]) {      // línea del ramal: de detención si hay semáforo (tranvía); de ceda el paso si no
      const rB = bordeEn(B, P.linea) - 0.15, gr = k * 90 - P.linea, a = polar(R0 + 0.4, gr), b = polar(rB, gr);
      linea([a, b], 0.4, P.via ? null : [0.8, 0.4]);
      if (!P.via) { const r = g.r(g.N - 1), dl = 180 / Math.PI / r, G = gr - 1.6 * dl, pb = polar(r, G), pa = polar(r, gr - 5.2 * dl), n = polar(1, G); ctx.lineJoin = 'miter'; linea([pa, [pb[0] + n[0] * 0.6, pb[1] + n[1] * 0.6], [pb[0] - n[0] * 0.6, pb[1] - n[1] * 0.6]], 0.2, null, true); ctx.lineJoin = 'round'; }
    }
    if (!P.via) { const m = g.med - 0.1, x = R0 - 0.8, C = [[-x, -m], [x, -m], ...arco(m, -80, 80).map(p => [p[0] * 0.55 + x, p[1]]), [x, m], [-x, m], ...arco(m, 100, 260).map(p => [p[0] * 0.55 - x, p[1]])]; linea(C.map(eG), 0.15, null, true); }
    return;
  }
  // turboglorieta: línea de borde por dentro, continua a los dos lados del separador, y discontinua donde se abre para entrar
  for (const m of [180, 0]) { linea(arco(gr => radioTurbo(g, 0, Math.min(gr, m + 179.99)) + 0.28, m, m + 180), 0.15); linea([polar(R0 + 0.28, m + 180), polar(R0 + g.w + 0.28, m + 180)], 0.15); }
  for (const [a, b] of SEPARA) for (const d of [-0.42, 0.42]) linea(arco(gr => radioTurbo(g, 1, gr) + d, a, b), 0.15);
  for (const [a, b] of [[14, 40], [96, 130], [194, 220], [276, 310]]) linea(arco(gr => radioTurbo(g, 1, gr), a, b), 0.15, [1, 1]);
  for (const P of isletasTurbo(g, creaRuta)) { if (P.borde) linea(P.borde.map(([x, y]) => { const r = hyp(x, y); return [x * (1 - 0.2 / r), y * (1 - 0.2 / r)]; }), 0.15); if (plano) relleno(P.pts, '#7d7f78'); else relleno(P.pts, '#000'); }
  if (ctx) ctx.fillStyle = marca;
  // flechas de cada carril, dos veces antes de la línea. Este y oeste: izquierda → a la izquierda; derecha → de frente y a la derecha. Norte y sur: izquierda → de frente y a la izquierda; derecha → a la derecha
  for (let q = 0; q < 4; q++) for (let j = 0; j < g.nEnt; j++) for (const p of [B.aRecta + 7, B.aRecta + 22]) {
    const F = L => L.map(([a, b]) => (q === 0 ? [a, b] : q === 1 ? [-b, a] : q === 2 ? [-a, -b] : [b, -a])), b = g.med + g.w * (j + 0.5), mov = q % 2 ? (j ? ['der'] : ['recto', 'izq']) : j ? ['recto', 'der'] : ['izq'];
    if (mov.includes('recto')) relleno(F([[p, b], [p + 1.9, b + 0.45], [p + 1.9, b + 0.09], [p + 5, b + 0.09], [p + 5, b - 0.09], [p + 1.9, b - 0.09], [p + 1.9, b - 0.45]])); else relleno(F([[p + 2.5, b + 0.09], [p + 5, b + 0.09], [p + 5, b - 0.09], [p + 2.5, b - 0.09]]));
    for (const m of mov) if (m !== 'recto') { const s = m === 'der' ? 1 : -1, t = p + (mov.length > 1 ? 1 : 0); relleno(F([[t + 2.9, b], [t + 2.5, b], [t + 1.9, b + s * 0.5], [t + 2.3, b + s * 0.5]])); relleno(F([[t + 2.7, b + s * 0.45], [t + 1.3, b + s * 0.45], [t + 2.0, b + s * 1.1]])); }
  }
}

// ---------- Isletas levantadas ----------
export function creaIsletasEspeciales(THREE, g, B, M, malla, creaRuta) {
  const alza = (lista, alto, mats, nombre, y0 = 0, bisel = 0.03) => { const geo = new THREE.ExtrudeGeometry(lista.map(pl => new THREE.Shape(pl.map(p => new THREE.Vector2(p[0], p[1])))), { depth: alto - bisel, bevelEnabled: bisel > 0, bevelThickness: bisel, bevelSize: bisel, bevelOffset: -bisel, bevelSegments: 1, curveSegments: 1 }); geo.rotateX(-Math.PI / 2); if (y0) geo.translate(0, y0, 0); malla(geo, mats, nombre, true); };
  if (g.ramal != null) { const c = isletaRamal(g, B).pts; alza([c], 0.14, [M.cesped, M.bordillo], 'isleta-ramal'); return; }
  if (g.partida) {
    const P = g.partida, { R0 } = g, eG = P.eje ? p => [-p[1], p[0]] : p => p;
    alza(P.trozos(R0), 0.16, [M.adoquin, M.bordillo], 'isleta-partida'); alza(P.trozos(R0 - 1.4, P.h + 1.1), 0.12, [M.cesped, M.cesped], 'cesped-partida', 0.1, 0);
    if (!P.via) { const m = g.med - 0.3, x = R0 - 1.4; alza([[...arco(m, -90, 90).map(p => [p[0] * 0.55 + x, p[1]]), ...arco(m, 90, 270).map(p => [p[0] * 0.55 - x, p[1]])].map(eG)], 0.15, [M.adoquin, M.bordillo], 'mediana-partida'); }
    return;
  }
  const L = isletasTurbo(g, creaRuta), de = t => L.filter(x => x.tipo === t).map(x => x.pts);
  alza([...de('dentro'), ...de('fuera')], 0.14, [M.adoquin, M.bordillo], 'isletas-turbo'); alza([...de('separa'), ...de('pico')], 0.13, [M.bordillo, M.bordillo], 'separadores-turbo');
}

// ---------- Líneas de dentro del anillo: ceda o semáforo que no es el de la entrada ----------
const lineaDe = (g, entra) => { const k = (((g.partida.eje - entra) % 2) + 2) % 2 || 2; return k * 90 - g.partida.linea; };      // la primera línea que se encuentra en el anillo
export function preparaInterior(A, { pos, g }) {
  for (const a of A) if (a.d.interior) a.interior = a.d.interior.map(q => {
    const cerca = p => { let m = 1e9, s0 = 0; for (let s = 0; s < a.ru.len; s += 0.25) { const o = pos(a.ru, s), d = hyp(o[0] - p[0], o[1] - p[1]); if (d < m) { m = d; s0 = s; } } return s0; };
    const sp = q.en ? cerca(q.en) - a.T.L / 2 - 0.5 : q.entrada ? a.sStop : a.ru.sDeTau((q.ang === 'linea' ? lineaDe(g, a.d.ruta.entra) : q.ang) * RAD) - a.T.L / 2 - 0.5, cruza = [];
    for (const id of q.a || []) {      // dónde se tocan los dos recorridos, pasada la línea
      const j = A.find(x => x.d.id === id); if (!j) continue; let z = null; const m = (a.T.W + j.T.W) / 2 + 0.7;
      for (let s = sp; s < Math.min(a.ru.len, sp + 40); s += 0.5) { const p = pos(a.ru, s); for (let u = 0; u < j.ru.len; u += 0.5) { const o = pos(j.ru, u); if (hyp(p[0] - o[0], p[1] - o[1]) > m) continue; z ||= { a0: s, a1: s, b0: u, b1: u }; z.a1 = Math.max(z.a1, s); z.b0 = Math.min(z.b0, u); z.b1 = Math.max(z.b1, u); } }
      if (z) cruza.push({ j, ...z });
    }
    return { ...q, sp, cruza };
  });
}
export const luzInterior = (verde, t, ambar = 3) => { for (const [a, b] of verde) { if (t >= a && t < b) return 'verde'; if (t >= b && t < b + ambar) return 'ambar'; } return 'rojo'; };
export function miraInterior(a, t, para, una, A) {      // → true si está esperando en alguna línea
  for (const q of a.interior) {
    if (a.s > q.sp + 0.35) { if (!q.hecho) { q.hecho = true; una(q.verde && luzInterior(q.verde, t) === 'rojo' ? 'pasaRojo' : 'pasaDentro'); } continue; }
    if (q.cede === false || q.sp - a.s > (q.entrada ? 45 : 20) || (q.desde != null && t < q.desde)) continue;
    const luz = q.verde && luzInterior(q.verde, t), rojo = luz === 'rojo' || (luz === 'ambar' && q.sp - a.s > a.v * a.v / 7);
    if (q.sale) { const j = A.find(x => x.d.id === q.sale); if (j && !j.fin && j.s < j.ru.sAn1) { para(q.sp); una('cede'); return true; } }      // espera a ver que ese otro sale de verdad
    const viene = !rojo && q.cruza.some(z => { const j = z.j; if (j.fin || j.s > z.b1 + j.T.L / 2) return false; const d = z.a1 + a.T.L / 2 - a.s, tA = (Math.sqrt(a.v * a.v + 3.6 * d) - a.v) / 1.8, tJ = (z.b0 - j.T.L / 2 - j.s) / Math.max(j.v, 2); return tJ < Math.max(tA, 0) + (q.hueco ?? 2); });
    if (!rojo && !viene) continue;
    if (viene && !q.parando && q.sp - a.s < a.v * a.v / 10) continue; q.parando = true;
    para(q.sp); una(rojo ? 'rojoDentro' : 'cedeDentro'); return true;
  }
  return false;
}

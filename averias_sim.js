// averias_sim.js — un coche con sus cuatro ruedas de verdad: motor, diferencial, frenos, ABS, control de tracción y de estabilidad, neumático reventado,
// cadenas… Sin three.js: vale en Node. Lo llama tramos.js en cada paso con los actores que llevan «fisica»; piezas_averias.js lo dibuja.
//
// Cada rueda tiene su velocidad de giro, su peso encima (que se mueve al frenar, acelerar, girar o en cuesta) y su agarre. De ahí sale todo lo demás: qué
// rueda patina, si el coche se va de morro o de atrás, cuánto tarda en parar. Nada de eso está escrito en las escenas: solo lo que hace el conductor.
//
//   actor.traccion: 'delantera' (si no se dice) | 'trasera' | 'total'      (el mismo campo que usa el taller)
//   actor.fisica: {
//     masa, reparto: parte del peso delante (0,6 delantera; 0,52 trasera; 0,56 total), empuja: parte del par que va delante en un 4x4 (0,5), kw: potencia (85),
//     bloqueo: 'no' | 'detras' | 'delante' | 'centro' | 'todo' (o { que, desde: suceso }),  abs, tcs, esp: true | false,
//     goma: 1 o [delante izq, delante der, detrás izq, detrás der] (multiplica el agarre),  cadenas: 'delante' | 'detras' | 'todas',
//     revienta: { rueda: 0..3 (di, dd, ti, td), desde: suceso o segundo, baja: segundos en vaciarse (0,25), hasta: aire que le queda (0) },
//     mandos: [{ desde: suceso o segundo, mas, seg, hasta: suceso, gas: m/s², freno: m/s², volante: grados de la rueda (+ izquierda), suma: grados que se añaden,
//                suelta: true (levanta el pie), embrague: true }]                     lo que hace el conductor con los pies y las manos por encima de su plan
//     frenoQueda: { desde, v: parte del freno que queda },  motorQueda: { desde, v },  volanteDuro: { desde, v: rapidez (rad/s) },  arrastra: { eje: 'detras', v: m/s² },
//     manos: segundos que tarda en corregir (0),  firme: 0..1 lo que sujeta el volante cuando una rueda tira }
//   esc.suelos / variante.suelos: [{ u: [a, b], der: [a, b], tipo: 'barro' | 'hielo' | 'nieve' | 'charco', mu, hunde: roce de rodar }]
// Sucesos: patina, atasca, abs, esp, tcs, sevaMorro, sevaAtras, revienta, fueraDelCarril, fueraDeVia, frenazo, para, trompo.
// NÚMEROS ORIENTATIVOS de un turismo corriente: enseñan lo que pasa, no son una medida de ningún coche. PENDIENTE DE REVISAR POR UN PROFESOR Y UN MECÁNICO.
const G = 9.81, hyp = Math.hypot, lim = (x, a, b) => Math.max(a, Math.min(b, x)), giro = x => { while (x > Math.PI) x -= 2 * Math.PI; while (x < -Math.PI) x += 2 * Math.PI; return x; };
const R = 0.32, IR = 1.3, JM = 22, SUB = 0.0025;      // radio de la rueda, inercia de cada una y la del motor vista desde las ruedas
export const RUEDAS = ['delantera izquierda', 'delantera derecha', 'trasera izquierda', 'trasera derecha'];
export const SUELOS = { barro: { mu: 0.2, hunde: 0.07 }, hielo: { mu: 0.1, hunde: 0.01 }, nieve: { mu: 0.22, hunde: 0.03 }, charco: { mu: 0.3, hunde: 0.03 } };
export const CADENAS = 0.45;      // agarre orientativo de una rueda con cadenas en la nieve (sin ellas, 0,22)

function monta(a) {
  const d = a.d, q = d.fisica, tr = d.traccion || 'delantera', L = a.T.L * 0.61, W = a.T.W / 2 - 0.13, m = q.masa ?? 1400, del = q.reparto ?? (tr === 'delantera' ? 0.6 : tr === 'trasera' ? 0.52 : 0.56), A = L * (1 - del), Z = L * del, e = tr === 'delantera' ? 1 : tr === 'trasera' ? 0 : q.empuja ?? 0.5;
  const ru = [[A, W, m * del / 2, 1, e > 0 ? 1 : 0, 1], [A, -W, m * del / 2, 1, e > 0 ? 1 : 0, 1], [-Z, W, m * (1 - del) / 2, 0, e < 1 ? 1 : 0, 1], [-Z, -W, m * (1 - del) / 2, 0, e < 1 ? 1 : 0, 1]];
  return { ru, bat: L, xTra: -Z, m1: m, M: m, J1: m * (a.T.L * 0.29) ** 2 * 1.05, alto: q.cdg ?? 0.54, via: 2 * W, par: [e / 2, e / 2, (1 - e) / 2, (1 - e) / 2], deltaMax: 0.6, kw: q.kw ?? 85, del, tr };
}
export function empiezaFisica(a, k, e, nT) {
  const B = monta(a), F = () => new Float32Array(nT), D = () => new Float64Array(nT), q = a.d.fisica, F4 = () => B.ru.map(F);
  a.fis = { B, k0: k, propia: true, h: e.h, w: e.w || 0, wr: 0, vx: Math.cos(e.h) * e.v, vy: Math.sin(e.h) * e.v, hr: e.h, x: e.x, y: e.y, delta: 0, rod: e.s, om: [0, 0, 0, 0].map(() => e.v / R), gir: [0, 0, 0, 0], pf: [1, 1, 1, 1], pt: [0, 0, 0, 0], pe: [0, 0, 0, 0], cor: 1, aire: [1, 1, 1, 1], ax: 0, ay: 0, quieto: e.v < 0.05, v: e.v,
    goma: Array.isArray(q.goma) ? q.goma : [0, 1, 2, 3].map(() => q.goma ?? 1), cad: [0, 1, 2, 3].map(i => (q.cadenas === 'todas' || q.cadenas === (i < 2 ? 'delante' : 'detras') ? 1 : 0)),
    X: D(), Y: D(), H: D(), HR: null, ROD: D(), VOL: F(), FR: new Uint8Array(nT), DES: F4(), PEL: F4(), BLO: B.ru.map(() => new Uint8Array(nT)), DIR: F(), GIR: F4(), N: F4(), FX: F4(), FY: F4(), AIRE: F4(), AY: new Uint8Array(nT), GAS: F(), PIE: F(), PAR: F4(), des: new Float32Array(4), pel: new Float32Array(4), blo: new Uint8Array(4), n: new Float32Array(4), fx: new Float32Array(4), fy: new Float32Array(4), par: new Float32Array(4), ay4: 0, gas: 0, pie: 0 };
  B.ru.forEach((r, i) => { a.fis.n[i] = r[2] * G; }); return a.fis;
}
export function apuntaFisica(a, k) {
  const f = a.fis; f.X[k] = f.x; f.Y[k] = f.y; f.H[k] = f.h; f.ROD[k] = f.rod; f.VOL[k] = f.delta; f.FR[k] = f.freno ? 1 : 0; f.DIR[k] = Math.atan2(f.vy, f.vx); f.AY[k] = f.ay4; f.GAS[k] = f.gas; f.PIE[k] = f.pie;
  for (let i = 0; i < 4; i++) { f.DES[i][k] = f.des[i]; f.PEL[i][k] = f.pel[i]; f.BLO[i][k] = f.blo[i]; f.GIR[i][k] = f.gir[i]; f.N[i][k] = f.n[i]; f.FX[i][k] = f.fx[i]; f.FY[i][k] = f.fy[i]; f.AIRE[i][k] = f.aire[i]; f.PAR[i][k] = f.par[i]; }
}
// un paso. mando: { acc, hacia, sube: seno de la cuesta en el sentido del coche, mu(x, y) → { mu, hunde }, caeEn: agarre que queda patinando (0 a 1) }
function anda(a, M, t, dt) {
  const f = a.fis, B = f.B, q = a.d.fisica, n = Math.max(1, Math.round(dt / SUB)), h = dt / n, m = B.M, hay = M.hay;
  // pies y manos
  let acc = M.acc, gasD = null, frenoD = null, vol = null, suma = 0, emb = false;
  for (const p of q.mandos || []) { const t0 = hay(p.desde); if (t0 == null || t < t0 + (p.mas || 0) || (p.seg != null && t > t0 + (p.mas || 0) + p.seg) || (p.hasta && hay(p.hasta) != null)) continue;
    const s = lim((t - t0 - (p.mas || 0)) / (p.en ?? 0.15), 0, 1); if (p.gas != null) { gasD = p.gas * s; frenoD = 0; } if (p.freno != null) { frenoD = p.freno * s; gasD = 0; } if (p.suelta) { gasD = 0; frenoD = 0; } if (p.embrague) emb = true; if (p.volante != null) vol = p.volante * Math.PI / 180; if (p.suma) suma += p.suma * Math.PI / 180 * s; }
  const queda = c => (c && hay(c.desde) != null && t >= hay(c.desde) + (c.mas || 0) ? c.v : 1), c1_ = Math.cos(f.h), s1_ = Math.sin(f.h), v0 = f.vx * c1_ + f.vy * s1_;
  const resis = m * (0.012 * G + 3.2e-4 * v0 * v0) , cuesta = m * G * M.sube;      // lo que cuesta rodar y el aire; la pendiente
  let Fm = 0, Fb = 0; if (gasD != null || frenoD != null) { Fm = m * (gasD || 0); Fb = m * (frenoD || 0); if (!gasD && !frenoD && !emb && Math.abs(v0) > 1) Fm = -m * (q.retiene ?? 0.35) * lim(v0 / 6, -1, 1); }
  else { const pide = m * 1.19 * acc + (Math.abs(v0) > 0.05 || acc > 0.02 ? resis + cuesta : 0); if (pide > 0) Fm = pide; else if (pide > -m * 0.4) Fm = pide; else { Fm = 0; Fb = -pide; } if (acc <= 0.02 && Math.abs(v0) < 0.4) { Fm = 0; Fb = Math.max(Fb, m * 3); } }
  Fm = Math.min(Fm, B.kw * 1000 / Math.max(3, Math.abs(v0))) * (Fm > 0 ? queda(q.motorQueda) : 1); const qF = queda(q.frenoQueda); f.pie = Math.min(1, Fb / m / 8); f.gas = Fm > 0 ? Math.min(1, Fm / m / 4.5) : 0; Fb = qF < 1 ? Math.min(Fb, m * 8.5 * qF) : Fb; f.freno = f.pie > 0.03;
  const arr = q.arrastra && (q.arrastra.desde == null || hay(q.arrastra.desde) != null) && !(q.arrastra.hasta && hay(q.arrastra.hasta) != null) ? q.arrastra.v * m : 0;
  // volante: apunta a un punto de su carril
  const cx = f.x + Math.cos(f.h) * B.xTra, cy = f.y + Math.sin(f.h) * B.xTra, dx = M.hacia[0] - cx, dy = M.hacia[1] - cy, al = giro(Math.atan2(dy, dx) - f.h);
  let quiere = lim(Math.atan(2 * B.bat * Math.sin(al) / Math.max(3, hyp(dx, dy))), -B.deltaMax, B.deltaMax); if (vol != null) quiere = vol; quiere += suma + (f.trim || 0) - (Math.min(...f.aire) < 0.9 && v0 > 5 ? 0.16 * (q.firme ?? 0.8) * f.w : 0); if (q.contra && f.v > 3 && (q.contra.desde == null || hay(q.contra.desde) != null)) { const be = giro(f.h - Math.atan2(f.vy, f.vx)); quiere = lim(quiere - (q.contra.v ?? 1) * be - (q.contra.g ?? 0.15) * f.w, -B.deltaMax, B.deltaMax); }      // contravolante: hacia donde se va la parte de atrás
  const rv = q.revienta; if (rv) { const t0 = hay(rv.desde ?? 0); if (t0 != null && t >= t0) f.aire[rv.rueda] = Math.max(rv.hasta ?? 0, 1 - (t - t0) / (rv.baja ?? 0.25)); if (t0 != null && t < t0 + (q.manos ?? 0) && f.v > 3) quiere = f.delta; }
  const flojo = [0, 1].reduce((s, i) => s + (1 - f.aire[i]) * (i ? -1 : 1), 0); if (flojo && Math.abs(v0) > 3) quiere += flojo * 0.012 * (1 - (q.firme ?? 0.8));      // una rueda de delante sin aire tira del volante hacia su lado
  const paso = (q.volanteDuro && queda(q.volanteDuro) !== 1 ? q.volanteDuro.v : q.rapido ?? 0.75) * h;
  const lado = [0, 1, 2, 3].map(i => { const r = B.ru[i], c = Math.cos(f.h), s = Math.sin(f.h); return M.mu(f.x + c * r[0] - s * r[1], f.y + s * r[0] + c * r[1]); });
  const usaABS = q.abs !== false, usaT = q.tcs === true, usaE = q.esp === true, bq = q.bloqueo ? (typeof q.bloqueo === 'string' ? { que: q.bloqueo } : q.bloqueo) : null, cierra = bq && (bq.desde == null || hay(bq.desde) != null) ? bq.que : 'no';
  let nA = 0, nE = 0, nT = 0, picoD = [0, 0, 0, 0], picoL = 0; f.blo.fill(0);
  for (let z = 0; z < n; z++) {
    if (f.quieto && Fm <= Math.max(0, cuesta) * 0.5 + m * 0.03) { f.vx = f.vy = f.w = 0; f.om.fill(0); break; } f.quieto = false;
    f.delta += lim(quiere - f.delta, -paso, paso); const c = Math.cos(f.h), s = Math.sin(f.h), ul0 = f.vx * c + f.vy * s, uw0 = -f.vx * s + f.vy * c;
    // peso en cada rueda
    const tX = m * (f.ax + G * M.sube) * B.alto / B.bat / 2, tY = m * f.ay * B.alto / B.via / 2; const N = B.ru.map((r, i) => Math.max(30, r[2] * G + (i < 2 ? -tX : tX) + (r[1] > 0 ? -tY : tY) * (i < 2 ? 1.08 : 0.92)));
    // control de estabilidad: lo que debería girar según el volante, contra lo que gira
    let ayuda = -1; if (usaE && ul0 > 4) { const muM = (lado[0].mu + lado[1].mu + lado[2].mu + lado[3].mu) / 4, ref = lim(ul0 * Math.tan(quiere) / (B.bat * (1 + (ul0 / 22) ** 2)), -0.85 * muM * G / ul0, 0.85 * muM * G / ul0), er = f.w - ref, beta = Math.atan2(uw0, ul0);
      if (Math.abs(er) > 0.07 || Math.abs(beta) > 0.09) { const de = er * Math.sign(ref || er) > 0 || Math.abs(beta) > 0.09, sg = Math.abs(beta) > 0.09 ? -Math.sign(beta) * -1 : Math.sign(er); ayuda = de ? ((Math.abs(er) > 0.05 ? er : f.w) > 0 ? 1 : 0) : ref > 0 ? 2 : 3; void sg; nE++; } }
    for (let i = 0; i < 4; i++) f.pe[i] = lim(f.pe[i] + (i === ayuda ? 9 : -14) * h, 0, 1);
    f.corE = lim((f.corE ?? 1) + (ayuda >= 0 ? -5 : 1.5) * h, 0.12, 1);
    // cada neumático
    const est = B.ru.map((r, i) => {
      const o = f.h + (r[3] ? f.delta : 0), co = Math.cos(o), so = Math.sin(o), rx = c * r[0] - s * r[1], ry = s * r[0] + c * r[1], vx = f.vx - f.w * ry, vy = f.vy + f.w * rx, ul = vx * co + vy * so, uw = -vx * so + vy * co, den = Math.max(Math.abs(ul), Math.abs(R * f.om[i]) * 0.6, 0.7);
      const S0 = lado[i], ai = f.aire[i], mu = (f.cad[i] ? Math.max(S0.mu, CADENAS) : S0.mu) * f.goma[i] * (0.62 + 0.38 * ai), sx = (R * f.om[i] - ul) / den, sy = -uw / den * (0.45 + 0.55 * ai), sl = Math.max(1e-6, hyp(sx, sy)), Bz = M.B, F = mu * (1 - 0.3 * Math.min(1, Math.max(0, R * f.om[i] - ul - 0.6) / 5)) * N[i] * Math.sin(M.C * Math.atan(Bz * sl)), fl = F * sx / sl, fw = F * sy / sl;
      const rod = N[i] * (S0.hunde + (1 - ai) * 0.17 + (f.cad[i] ? 0.012 : 0)) * Math.tanh(ul / 0.3);
      return { co, so, rx, ry, ul, uw, den, fl, fw, rod, K: mu * N[i] * M.C * Bz * R / den, des: hyp(R * f.om[i] - ul, uw), sx };
    });
    // motor y diferencial: el mismo par a los dos lados (o lo que reparta), y las ruedas que patinan se llevan el giro
    const lim1 = q.corte ?? 11, wc = B.par.reduce((x, p, i) => x + p * f.om[i], 0), Ii = est.map(e => IR + h * R * e.K);
    if (usaT) { const pat = est.some((e, i) => B.par[i] && Fm > 0 && e.sx > 0.13 && R * f.om[i] - e.ul > 0.35); f.cor = lim(f.cor + (pat ? -4 : 1.1) * h, 0.3, 1); if (pat) nT++; } else f.cor = 1;
    let Te = (Fm > 0 ? Fm * Math.min(f.cor, f.corE) : Fm) * R; if (Fm > 0 && R * wc > Math.max(lim1, ul0 * 1.35 + 3) - 2) Te *= lim((Math.max(lim1, ul0 * 1.35 + 3) - R * wc) / 2, 0, 1); if (emb) Te = 0;
    // frenos de cada rueda
    const fre = B.ru.map((r, i) => { let T = Fb * R * (i < 2 ? 0.34 : 0.16) * f.pf[i]; if (arr && i > 1) T += arr * R / 2; T += f.pe[i] * m * 3.2 * R * (Fb > 0 ? 0.4 : 1); return T; });
    if (usaT) est.forEach((e, i) => { const pat = B.par[i] && Fm > 0 && e.sx > 0.13 && R * f.om[i] - e.ul > 0.35; f.pt[i] = lim(f.pt[i] + (pat ? 5 : -2.2) * h, 0, 1); fre[i] += f.pt[i] * m * 2.2 * R; });
    const tb = fre.map((T, i) => (Math.abs(f.om[i]) > 0.05 ? T * Math.sign(f.om[i]) : -Math.sign(est[i].fl) * Math.min(T, Math.abs(R * est[i].fl))));      // lo que el freno le quita de verdad a cada rueda
    const J = emb ? 0.5 : JM, S2 = B.par.reduce((x, p, i) => x + p * p / Ii[i], 0), SF = B.par.reduce((x, p, i) => x + p * (R * est[i].fl + tb[i]) / Ii[i], 0), Ta = (Te + J * SF) / (1 + J * S2);      // el par que llega a las ruedas, descontando lo que cuesta mover el motor
    for (let i = 0; i < 4; i++) { const e = est[i], T = B.par[i] * Ta; f.par[i] = T / R; let w1 = f.om[i] + h * (T - R * e.fl) / Ii[i]; const fr = h * fre[i] / Ii[i]; if (Math.abs(w1) <= fr) w1 = 0; else w1 -= Math.sign(w1) * fr; f.om[i] = w1; }
    const junta = (i, j) => { const w1 = (f.om[i] * Ii[i] + f.om[j] * Ii[j]) / (Ii[i] + Ii[j]); f.om[i] = f.om[j] = w1; };
    if (cierra === 'detras' || cierra === 'todo') junta(2, 3); if (cierra === 'delante' || cierra === 'todo') junta(0, 1);
    if (cierra === 'centro' || cierra === 'todo') { const i1 = Ii[0] + Ii[1], i2 = Ii[2] + Ii[3], a1 = (f.om[0] + f.om[1]) / 2, a2 = (f.om[2] + f.om[3]) / 2, md = (a1 * i1 + a2 * i2) / (i1 + i2); for (let i = 0; i < 4; i++) f.om[i] += md - (i < 2 ? a1 : a2); }
    if (usaABS && Fb > 0) est.forEach((e, i) => { const sl = e.ul > 1.6 ? 1 - R * f.om[i] / e.ul : 0; if (sl > 0.15) { const T0 = Fb * R * (i < 2 ? 0.34 : 0.16); f.pf[i] = Math.min(f.pf[i], (0.97 - 2.2 * Math.min(0.4, sl - 0.15)) * Math.abs(e.fl) * R / Math.max(1, T0)); nA++; } else f.pf[i] = Math.min(1, f.pf[i] + (sl > 0.1 ? 0.25 : 2.2) * h); }); else f.pf.fill(1);
    // suma de fuerzas
    let Fx = 0, Fy = 0, Mz = 0; est.forEach((e, i) => { const l = e.fl - e.rod, X = l * e.co - e.fw * e.so, Y = l * e.so + e.fw * e.co; Fx += X; Fy += Y; Mz += e.rx * Y - e.ry * X; f.fx[i] = l; f.fy[i] = e.fw; f.n[i] = N[i]; if (e.des > picoD[i]) picoD[i] = e.des; if (f.om[i] * R < 0.12 * Math.abs(e.ul) && Math.abs(e.ul) > 0.6 && Fb > 0) f.blo[i] = 1; f.gir[i] += f.om[i] * h; });
    const aire = 3.2e-4 * m * hyp(f.vx, f.vy); Fx -= aire * f.vx + cuesta * c; Fy -= aire * f.vy + cuesta * s;
    const ax = Fx / m, ay = Fy / m; f.vx += ax * h; f.vy += ay * h; f.w += Mz / B.J1 * h; f.x += f.vx * h; f.y += f.vy * h; f.h += f.w * h; const kF = Math.min(1, h / 0.09); f.ax += ((ax * c + ay * s) - f.ax) * kF; f.ay += ((-ax * s + ay * c) - f.ay) * kF;
    f.rod += Math.max(0, f.vx * c + f.vy * s) * h; picoL = Math.max(picoL, Math.abs(Math.atan2(uw0, Math.max(1, ul0))));
    if (hyp(f.vx, f.vy) < 0.06 && Math.abs(f.w) < 0.03 && Fm <= 0) { f.quieto = true; f.vx = f.vy = f.w = 0; f.om.fill(0); f.ax = 0; f.ay = 0; }
  }
  for (let i = 0; i < 4; i++) f.des[i] = picoD[i]; f.v = f.quieto ? 0 : hyp(f.vx, f.vy); if (lado.some(m => m < 0.3)) f.pel = f.pel.map((p, i) => (lado[i] < 0.3 ? 0 : p));      // en barro, nieve o hielo la goma no humea ni deja marca negra
  f.ay4 = (nA > n * 0.12 || (usaABS && Fb > 0 && f.v > 1 && f.pf.some(p => p < 0.9)) ? 1 : 0) | (nE > n * 0.25 ? 2 : 0) | (nT > n * 0.2 ? 4 : 0); return { beta: picoL };
}
// Se llama con cada actor que lleva «fisica», en lugar de la integración de siempre
export function pasoFisica(a, x) {
  const { g, t, k, DT, una, porId, suelos, nT } = x, d = a.d, q = d.fisica; const hay = c => { if (c == null) return 0; if (typeof c === 'number') return t >= c ? c : undefined; const [id, s] = c.split(':'), o = porId(id); return o ? o.ocurrido[s] : undefined; };
  if (!a.fis) { if (q.desde != null && hay(q.desde) == null) return false; empiezaFisica(a, k, { x: a.px, y: a.py, h: a.ph, v: a.v, w: 0, s: a.sig }, nT); a.derPlan = a.der; apuntaFisica(a, k); }
  const f = a.fis, v0 = a.v, x0 = a.px, y0 = a.py, der0 = a.der;
  if (a.q < 1) { a.q = Math.min(1, a.q + Math.min(DT / a.durLat, 0.5 * Math.abs(a.v) * DT / Math.max(1e-6, 1.5 * Math.abs(a.r0)))); if (a.q >= 1) { a.maniobra = false; if (a.movs.length) a.movs.at(-1).k1 ??= k + 1; if (a.apaga) { a.int = null; a.apaga = false; } } }
  const S = z => { z = lim(z, 0, 1); return z * z * (3 - 2 * z); }, mira = Math.max(q.mira ?? 5.5, a.v * (q.vistaS ?? 0.7)), uM = a.u + a.dir * (mira - f.B.xTra), dM = (a.derFijo != null ? a.derFijo : g.der(a.carril, uM, a.dir)) + a.orilla + a.r0 * (1 - S(a.q));
  const sube = Math.sin(g.relieve && g.cabeceoEn ? g.cabeceoEn(f.x, f.y, f.h) : 0), base = g.mu, C = base > 0.6 ? 1.52 : base > 0.35 ? 1.58 : 1.3;
  const mu = (X, Y) => { let r = { mu: base, hunde: base < 0.3 ? 0.03 : 0 }; for (const s of suelos || []) { const u = g.uDe(X, Y), E = g.eje(u), der = (X - E[0]) * Math.sin(E[2]) - (Y - E[1]) * Math.cos(E[2]); if (u > s.u[0] && u < s.u[1] && der > s.der[0] && der < s.der[1]) { const z = SUELOS[s.tipo] || {}; r = { mu: s.mu ?? z.mu, hunde: s.hunde ?? z.hunde ?? 0 }; } } return r; };
  const r = anda(a, { acc: a.acc, hacia: g.xy(uM, -a.dir * dM), sube, mu, C, B: base > 0.35 ? 12 : 9, hay }, t, DT);
  const u = g.uDe(f.x, f.y), E = g.eje(u); a.px = f.x; a.py = f.y; a.ph = giro(f.h); a.u = u; a.der = -a.dir * (-(f.x - E[0]) * Math.sin(E[2]) + (f.y - E[1]) * Math.cos(E[2]));
  a.sig += hyp(a.px - x0, a.py - y0); a.v = f.v; a.a = (a.v - v0) / DT; a.vlat = -a.dir * (a.der - der0) / DT;
  if (q.revienta && f.aire[q.revienta.rueda] < 0.98) una(t, a, (q.revienta.baja ?? 0.25) < 1 ? 'revienta' : 'pierdeAire', true);
  if (q.revienta && f.v > 2) { const s = f.aire[q.revienta.rueda] < 0.9 ? 1 : 0; f.trim = lim((f.trim || 0) + s * a.dir * (a.der - dM) * 0.0022 * (q.firme ?? 0.8) * (a.q < 1 ? 0 : 1) * DT, -0.02, 0.02); }      // el conductor va corrigiendo el tirón
  const pat = Math.max(...[0, 1, 2, 3].map(i => (f.B.par[i] && f.gas > 0.05 ? f.om[i] * R - f.v : 0))); a.tPat = pat > 0.8 ? (a.tPat || 0) + DT : 0; una(t, a, 'patina', a.tPat > 0.3); a.tAt = pat > 0.8 && f.v < 0.35 ? (a.tAt || 0) + DT : 0; una(t, a, 'atasca', a.tAt > 1.4);
  una(t, a, 'abs', !!(f.ay4 & 1)); una(t, a, 'esp', !!(f.ay4 & 2)); una(t, a, 'tcs', !!(f.ay4 & 4)); una(t, a, 'bloquea', v0 > 3 && f.blo.some(b => b));
  const desv = giro(f.h - Math.atan2(f.vy, f.vx)); if (f.v > 3) { una(t, a, 'sevaAtras', Math.abs(desv) > 0.17); una(t, a, 'trompo', Math.abs(desv) > 1.0); }
  una(t, a, 'frenazo', v0 > 2 && a.a < -4.5 || (base < 0.5 && f.pie > 0.6 && v0 > 2));
  const bd = g.pavDer(a.u, a.dir), bi = g.auto ? -g.lat0 : g.pavDer(a.u, -a.dir), am = Math.abs(a.der - dM); una(t, a, 'sevaMorro', f.v > 4 && am > 0.7 && Math.abs(desv) < 0.1 && Math.abs(f.delta) > 0.05 && a.q >= 1); una(t, a, 'fueraDelCarril', am > 1.3 && a.q >= 1, { lado: a.der > dM ? 'der' : 'izq' }); una(t, a, 'fueraDeVia', a.der > bd || a.der < -bi);
  una(t, a, 'exceso', a.v * 3.6 > g.vmax * 1.03 + 1, { kmh: Math.round(a.v * 3.6) }); if (a.v > 0.5) a.movido = true; una(t, a, 'para', a.movido && a.v < 0.05 && a.acc <= 0.02);
  una(t, a, 'fuera', a.u * a.dir > g.vista + 25); if (Math.abs(a.u) > g.L - 20) a.fin = true; return true;
}
// lo que se necesita para dibujar en el segundo t: giro de cada rueda, peso, fuerza, aire y ayudas encendidas
export function ruedasEn(a, t, DT) {
  const f = a.fis; if (!f || !f.propia || t < f.k0 * DT) return null; const n = f.X.length; let z = lim(t / DT, 0, n - 1.001); const tope = a.choque >= 0 ? a.choque / DT : n - 1; z = Math.min(z, tope); const k = Math.floor(z), q = z - k, m = L => L[k] + (L[Math.min(n - 1, k + 1)] - L[k]) * q;
  return { B: f.B, gir: f.GIR.map(m), n: f.N.map(m), fx: f.FX.map(m), fy: f.FY.map(m), aire: f.AIRE.map(m), des: f.DES.map(m), par: f.PAR.map(m), blo: f.BLO.map(b => b[k]), abs: [0, 1, 2, 3, 4, 5].some(j => f.AY[k - j] & 1) /* suelta y aprieta varias veces por segundo: que el aviso no parpadee */, esp: !!(f.AY[k] & 2), tcs: !!(f.AY[k] & 4), gas: m(f.GAS), pie: m(f.PIE), vol: m(f.VOL) };
}
// actor.enciende: { clave: { modo: 'fijo' | 'parpadea', desde: segundo o 'A:suceso', mas, hasta } } → a.encendidos, con los segundos ya resueltos (para cuadro.js)
export function ponAvisos(A, eventos) {
  const en = (c, no) => { if (c == null) return no; if (typeof c === 'number') return c; const e = eventos.find(e => e.id + ':' + e.tipo === c); return e ? e.t : Infinity; };
  for (const a of A) if (a.d.enciende) { a.encendidos = {}; for (const k in a.d.enciende) { const q = a.d.enciende[k]; a.encendidos[k] = typeof q === 'object' && q ? { modo: q.modo || 'fijo', desde: en(q.desde, -1e9) + (q.mas || 0), hasta: en(q.hasta, 1e9) } : q; } }
}

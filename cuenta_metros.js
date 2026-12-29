// cuenta_metros.js — pinta en la calzada los metros de reacción (ámbar) y los de frenado (rojo) de un vehículo, con su rótulo.
//   creaCuentaMetros(sim, idActor, THREE, op) → { grupo, ponTiempo(t), libera(), datos }
// Sale solo de lo que traen los tres motores (sim.js, cruces.js y tramos.js): series S y V, sucesos, choque y recorrido. No importa three.js: se le pasa.
// op: { desde: 'N:cruza' (suceso en el que aparece el peligro), reac: segundos de reacción que se suponen si no se sabe cuándo apareció,
//       gris: true (la otra variante, para comparar: en gris y al lado), junto: datos de la primera (pone los dos peligros en el mismo instante),
//       lado: metros a la izquierda del centro del vehículo, rotulos: false }
// Cuándo aparece el peligro, por este orden: op.desde; el suceso al que espera el paso «frena» de su plan (tramos.js); y, si no hay ninguno de los dos,
// se SUPONE un tiempo de reacción antes de tocar el freno (datos.supuesta = true, y el rótulo lleva «≈»).
// Se mide desde el morro. Si acaba en golpe, en rojo claro va lo que le habría faltado para parar. Metros orientativos, no son un cálculo pericial.
import { DT, pos } from './sim.js?v=20f5df1032';

const AMBAR = 0xffb020, ROJO = 0xe5342b, GRIS1 = 0xc3c7ce, GRIS2 = 0x80868f, G = 9.81, PASO = 0.25;

// Las cuentas, sin dibujo. → null si ese vehículo no frena a fondo ni hay un peligro conocido.
export function cuentaMetros(sim, idActor, op = {}) {
  const a = sim.actores.find(x => x.d.id === idActor); if (!a || !a.S || !a.V || (a.fis && a.fis.HR)) return null;
  const mu = sim.g && sim.g.mu > 0 ? sim.g.mu : 0.75, aMax = Math.min(7.5, mu * G), umbral = Math.min(1.5, aMax * 0.6);
  const suceso = k => sim.eventos.find(e => `${e.id}:${e.tipo}` === k), S = a.S, V = a.V;
  const kFin = Math.min(sim.nT - 1, Math.round(sim.dur / DT)), kG = a.choque >= 0 ? Math.min(kFin, Math.round(a.choque / DT)) : -1, kUlt = kG >= 0 ? kG - 1 : kFin;      // en el instante del golpe V ya vale 0
  if (kUlt < 1) return null;
  const paso = (a.d.plan || []).find(p => p.haz === 'frena' && p.cuando && p.cuando.tras && suceso(p.cuando.tras));
  const clave = op.desde || (paso && paso.cuando.tras), e0 = clave ? suceso(clave) : null, kP = e0 ? Math.round(e0.t / DT) : -1;
  // frenadas: trozos seguidos en los que pierde velocidad de verdad
  const F = []; let q = null;
  for (let k = 0; k < kUlt; k++) {
    const dec = (V[k] - V[k + 1]) / DT;
    if (V[k] > 0.3 && dec > umbral) { if (!q) F.push(q = { k0: k, k1: k + 1, pico: 0 }); q.k1 = k + 1; q.pico = Math.max(q.pico, dec); } else q = null;
  }
  let f = null;
  for (const x of F) if (V[x.k0] - V[x.k1] > 1.5 && (kP >= 0 ? x.k0 >= kP - 1 : x.pico > Math.min(4.4, aMax * 0.85)) && (!f || V[x.k0] - V[x.k1] > V[f.k0] - V[f.k1])) f = x;
  if (!f && !(kP >= 0 && kG > kP)) return null;                 // ni frena a fondo ni se la pega sin llegar a frenar
  const supuesta = kP < 0, kB = f ? f.k0 : kUlt, reacSup = op.reac ?? a.d.reac ?? 1;
  const kA = supuesta ? Math.max(0, kB - Math.round(reacSup / DT)) : Math.min(kP, kB);
  let kZ = f ? f.k1 : kB; const golpe = kG >= 0 && kG - kZ <= 2; if (golpe) kZ = kUlt;
  while (!golpe && kZ < kFin && V[kZ] > 0.02 && V[kZ] < 0.4 && V[kZ + 1] <= V[kZ]) kZ++;      // los últimos centímetros hasta quedarse quieto
  const sZ = golpe ? S[kG] : S[kZ], v0 = V[kA], v1 = golpe || V[kZ] > 0.4 ? V[kZ] : 0, dec = f ? f.pico : aMax;
  const reaccion = S[kB] - S[kA], frenado = Math.max(0, sZ - S[kB]), faltan = golpe ? v1 * v1 / (2 * dec) + (f ? 0 : Math.max(0, (paso && paso.cuando.mas || reacSup) - (kB - kA) * DT) * v1) : 0;
  const tReac = (kB - kA) * DT, m = a.T.L / 2;
  return { id: idActor, desde: clave || null, supuesta, golpe, tPeligro: kA * DT, tFreno: kB * DT, tFin: golpe ? kG * DT : kZ * DT, tReac, v0: v0 * 3.6, v1: v1 * 3.6, dec,
    reaccion, frenado, faltan, total: reaccion + frenado, necesita: reaccion + frenado + faltan, formula: v0 * tReac + v0 * v0 / (2 * dec),
    sPeligro: S[kA] + m, sFreno: S[kB] + m, sFin: sZ + m };
}

export function creaCuentaMetros(sim, idActor, THREE, op = {}) {
  const grupo = new THREE.Group(), datos = cuentaMetros(sim, idActor, op); grupo.name = 'cuentaMetros'; grupo.visible = false;
  if (!datos) return { grupo, ponTiempo() {}, libera() {}, datos };
  const a = sim.actores.find(x => x.d.id === idActor), gris = !!op.gris, W = gris ? 0.7 : 1.0, lado = op.lado ?? (gris ? -(W + 0.5) : 0), alt = (x, y) => (sim.g && sim.g.altura ? sim.g.altura(x, y) || 0 : 0);
  const desfase = op.junto ? datos.tPeligro - op.junto.tPeligro : 0;
  // cinta entre dos puntos del recorrido, en trozos de 25 cm para poder enseñar solo el principio
  const cinta = (s0, s1, color, opacidad, orden) => {
    const n = Math.max(1, Math.ceil((s1 - s0) / PASO)), p = new Float32Array((n + 1) * 6), ix = [];
    for (let i = 0; i <= n; i++) {
      const [x, y, h] = pos(a.ru, s0 + (s1 - s0) * i / n), nx = -Math.sin(h), ny = Math.cos(h);
      [lado + W / 2, lado - W / 2].forEach((l, j) => { const X = x + nx * l, Y = y + ny * l; p[i * 6 + j * 3] = X; p[i * 6 + j * 3 + 1] = alt(X, Y) + 0.095; p[i * 6 + j * 3 + 2] = -Y; });
      if (i) { const b = (i - 1) * 2; ix.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); }
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(p, 3)); geo.setIndex(ix);
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: opacidad, depthWrite: false, fog: false, toneMapped: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -6 - orden, polygonOffsetUnits: -6 - orden }));
    m.renderOrder = 5 + orden; m.frustumCulled = false; m.raycast = () => {}; grupo.add(m);
    return { m, n, s0, s1, hasta(s) { const k = s1 - s0 < 1e-3 ? 0 : Math.max(0, Math.min(n, Math.ceil((s - s0) / (s1 - s0) * n))); geo.setDrawRange(0, k * 6); m.visible = k > 0; } };
  };
  const cR = cinta(datos.sPeligro, datos.sFreno, gris ? GRIS1 : AMBAR, 0.85, 0), cF = cinta(datos.sFreno, datos.sFin, gris ? GRIS2 : ROJO, 0.85, 0);
  const cX = datos.faltan > 0.2 ? cinta(datos.sFin, datos.sFin + datos.faltan, gris ? GRIS2 : ROJO, 0.3, 0) : null;
  // rótulos: un letrero que mira siempre a la cámara (sin «document», por ejemplo en Node, no se crean)
  const letreros = [];
  const letrero = (s, color, arriba) => {
    if (op.rotulos === false || typeof document === 'undefined') return { pon() {}, ver() {} };
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 96; const c = cv.getContext('2d'), tex = new THREE.CanvasTexture(cv); if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false, fog: false, toneMapped: false })), [x, y, h] = pos(a.ru, s), l = lado + (gris ? -2.6 : 2.6), X = x - Math.sin(h) * l, Y = y + Math.cos(h) * l;
    sp.position.set(X, alt(X, Y) + arriba, -Y); sp.scale.set(4.8, 0.9, 1); sp.renderOrder = 9; sp.raycast = () => {}; sp.visible = false; sp.onBeforeRender = (r, e, cam) => { sp.material.opacity = cam.userData.espejo ? 0 : 1; }; grupo.add(sp);      // en los retrovisores salía del revés
    letreros.push({ sp, tex });
    let ant = '';
    return { ver(si) { sp.visible = si; }, pon(txt) {
      if (txt === ant) return; ant = txt; c.clearRect(0, 0, 512, 96); c.font = '700 44px system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
      const w = Math.min(506, c.measureText(txt).width + 40), x0 = 256 - w / 2; c.fillStyle = 'rgba(10,12,18,.85)'; c.fillRect(x0, 6, w, 84); c.lineWidth = 5; c.strokeStyle = '#' + color.toString(16).padStart(6, '0'); c.strokeRect(x0 + 2, 8, w - 4, 80);
      c.fillStyle = '#fff'; c.fillText(txt, 256, 50, 490); tex.needsUpdate = true;
    } };
  };
  const lR = letrero((datos.sPeligro + datos.sFreno) / 2, gris ? GRIS1 : AMBAR, 1.0), lF = letrero((datos.sFreno + datos.sFin) / 2, gris ? GRIS2 : ROJO, 1.0), lT = letrero(datos.sFin, 0xffffff, 2.1);
  const n0 = x => Math.round(x) + ' m', ap = datos.supuesta ? '≈ ' : '';
  function ponTiempo(tApp) {
    const t = tApp + desfase, k = Math.max(0, Math.min(sim.nT - 2, Math.floor(t / DT))), r = Math.max(0, Math.min(1, t / DT - k)), s = t >= datos.tFin ? datos.sFin : Math.min(datos.sFin, a.S[k] + (a.S[k + 1] - a.S[k]) * r + a.T.L / 2), fin = t >= datos.tFin;
    grupo.visible = t >= datos.tPeligro; if (!grupo.visible) return;
    cR.hasta(s); cF.hasta(s); if (cX) cX.hasta(fin ? 1e9 : -1e9);
    lR.ver(true); lR.pon(`Reacción ${ap}${n0(Math.max(0, Math.min(s, datos.sFreno) - datos.sPeligro))}`);
    lF.ver(s > datos.sFreno + 0.2 && datos.frenado > 0.2); lF.pon(`Frenado ${n0(Math.max(0, s - datos.sFreno))}`);
    lT.ver(fin); if (fin) lT.pon(datos.golpe ? `Al golpe iba a ${Math.round(datos.v1)} km/h · le faltaban ${n0(datos.faltan)}` : datos.v1 > 1 ? `Baja a ${Math.round(datos.v1)} km/h en ${n0(datos.total)}` : `Para en ${n0(datos.total)}`);
  }
  function libera() { if (grupo.parent) grupo.parent.remove(grupo); for (const c of [cR, cF, cX]) if (c) { c.m.geometry.dispose(); c.m.material.dispose(); } for (const l of letreros) { l.tex.dispose(); l.sp.material.dispose(); } grupo.clear(); }
  return { grupo, ponTiempo, libera, datos };
}

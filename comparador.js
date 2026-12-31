// comparador.js — dos o tres versiones de la misma escena a la vez, en pantallas partidas, con una sola línea de tiempo.
//   creaComparador(c) → { abre(), cierra(), alterna(), abierto, puede(), pinta(estados), alCalcular(), estado(), pon({ var, filas }) }
//   c: lo que presta app.js (escena, cámara, vehículos, simular, piezas…)
// Vale para cualquier escena con dos o más versiones (Bien y Mal a la vez). Si la escena lo pide:
//   compara: { var: [0, 1, 2], titulos: ['Con ABS', …], solo: true (se abre así al entrar), camara: 'cada' (cada pantalla sigue a su coche) | 'junta' (la misma
//              cámara en todas, para comparar metros), mide: 'A:pisa' (cuenta los metros desde ese suceso), filas: true | false, textos: { inicio, '1:A:para', fin } }
// Cómo va rápido: el suelo, los árboles, las luces y las sombras de la calle son los mismos objetos para todas; de cada versión solo se añaden sus coches y sus
// efectos, que se encienden y se apagan antes de dibujar su franja. Las franjas van a una sola imagen y de ahí a la pantalla.
import { ruedasEn } from './averias_sim.js?v=5b26c4c451';
import { creaPanelRuedas } from './panel_ruedas.js?v=5b26c4c451';
const lim = (x, a, b) => Math.max(a, Math.min(b, x)), coma = (x, d = 1) => x.toFixed(d).replace('.', ',');
const CSS = `#comparador{position:fixed;inset:0;z-index:4;pointer-events:none;color:#fff;font:600 15px/1.25 system-ui,'Segoe UI',sans-serif}#comparador[hidden]{display:none}
#comparador .fr{position:absolute;overflow:hidden;box-sizing:border-box}#comparador .fr+.fr{border-top:3px solid #0b0e12}#comparador.cols .fr+.fr{border-top:0;border-left:3px solid #0b0e12}
#comparador .tit{position:absolute;left:12px;top:10px;background:rgba(12,16,22,.84);border-radius:11px;padding:7px 13px 8px;border-left:6px solid #7f8b98;text-shadow:none}
#comparador .tit b{display:block;font-size:19px;font-weight:750}#comparador .tit.ok{border-color:#35d06a}#comparador .tit.mal{border-color:#ff5145}
#comparador .num{display:flex;gap:16px;margin-top:3px;font-variant-numeric:tabular-nums}#comparador .num i{font-style:normal;font-size:23px;font-weight:800}#comparador .num span{font-size:13px;font-weight:600;color:#c9d2dc}
#comparador .fin{position:absolute;right:12px;top:10px;border-radius:11px;padding:8px 14px;font-weight:750;font-size:17px;background:#1c8f49;opacity:0;transition:opacity .2s}#comparador .fin.ve{opacity:1}#comparador .fin.mal{background:#c8372d}#comparador .fin.neu{background:#39434f}
#comparador .panRuedas{right:12px;bottom:10px;width:min(250px,30%)}#comparador.cols .panRuedas{right:auto;left:10px;width:min(250px,calc(100% - 20px))}
@media(max-width:720px){#comparador .tit{left:6px;top:6px;padding:4px 9px 5px}#comparador .tit b{font-size:14px}#comparador .num{gap:10px;margin-top:0}#comparador .num i{font-size:17px}#comparador .num span{font-size:11px}#comparador .fin{right:6px;top:6px;font-size:13px;padding:5px 9px}#comparador .panRuedas{width:118px;right:6px;bottom:6px}}
body.comparando #rotulos{visibility:hidden}`;

export function creaComparador(c) {
  const { THREE, renderer, scene, cam, E, amb } = c; let P = [], abierto = false, el = null, simN = -1, filas = true, quiere = null, rt = null, hoja = null, plana = null, cuadro = null, durMia = 0;
  const cfg = () => (E.esc && E.esc.compara) || {}, puede = () => !!E.esc && E.esc.variantes.length > 1;
  const lista = () => { const n = E.esc.variantes.length, q = (quiere && quiere.id === E.esc.id && quiere.var) || cfg().var || c.ordenVar(E.esc).slice(0, 3); return q.filter(i => i >= 0 && i < n).slice(0, 3); };
  const ponFilas = () => { filas = quiere && quiere.filas != null ? quiere.filas : cfg().filas ?? (innerWidth < innerHeight || cfg().camara === 'junta' || innerWidth / lista().length < 380); };

  // ---------- una versión más: sus coches y sus efectos ----------
  function montaPase(i) {
    const v = E.esc.variantes[i], sim = c.simula(v), G = new THREE.Group(), veh = {}; G.name = 'comparador'; let pz = null;
    try { pz = c.creaPiezas(sim, E.esc, v); } catch (e) { console.warn('Piezas del comparador:', e); }
    for (const a of sim.actores) { const o = c.creaVeh(a, sim); veh[a.d.id] = o; o.v.grupo.userData.comparador = true; }
    return { i, v, sim, veh, pz, propio: true, golpe: c.analiza(sim), simN: 1e6 + Math.random() };
  }
  const objetos = p => { const l = []; for (const id in p.veh) { const o = p.veh[id]; l.push(o.v.grupo); if (o.v.remolque) l.push(o.v.remolque); } if (p.pz) l.push(p.pz.grupo); if (p.mas) l.push(...p.mas()); if (p.me) l.push(p.me.grupo); return l; };
  function quitaPase(p) { if (!p.propio) return; if (p.pz) p.pz.libera(); for (const id in p.veh) { const o = p.veh[id]; if (o.abo) c.liberaAbolladura(o.abo.lista); scene.remove(o.v.grupo); if (o.v.remolque) scene.remove(o.v.remolque); o.v.grupo.traverse(x => { if (x.isSkinnedMesh) x.skeleton.dispose(); }); } }
  function coloca(p, t0) {      // lo mismo que hace app.js con los de la escena principal
    const sim = p.sim, t = Math.min(t0, sim.dur), dest = (performance.now() / 1000 * 1.5) % 1 < 0.5; if (p.pz) p.pz.ponTiempo(t);
    for (const a of sim.actores) {
      const e = c.estado(sim, a, t), o = p.veh[a.d.id], g = o.v.grupo; g.position.set(e.x, c.alto(e.x, e.y), -e.y); g.rotation.set(0, e.h, c.cuesta(e.x, e.y, e.h));
      if (o.v.ponRuedas) o.v.ponRuedas(e.rod ?? e.s, e.volante ?? 0, e.v); c.ponDanos(o, a.d.id, t, sim, p.golpe, p.simN);
      if (o.v.remolque && e.rem) { o.v.remolque.position.set(e.rem[0], c.alto(e.rem[0], e.rem[1]), -e.rem[1]); o.v.remolque.rotation.set(0, e.rem[2], c.cuesta(e.rem[0], e.rem[1], e.rem[2])); if (o.v.ponCola) o.v.ponCola(e.rem, e.h); }
      const L = e.luces || c.luces(a.d.id), z = e.inter === 'izq' || e.inter === 'emerg', d = e.inter === 'der' || e.inter === 'emerg'; o.v.ponLuces({ emergenciaAzul: a.d.urgencia !== false, rotativo: a.d.rotativo !== false, pos: !!L.pos, cruce: !!L.cruce, carretera: !!L.carretera, nieblaDel: !!L.nieblaDel, nieblaTras: !!L.nieblaTras, freno: e.freno, atras: e.atras, intIzq: z && dest, intDer: d && dest }); if (o.v.ponV16) o.v.ponV16(!!e.v16);
    }
    if (p.pz && p.pz.sobre) p.pz.sobre(t, { veh: p.veh, cabina: null });
  }

  // ---------- abrir y cerrar ----------
  function monta() {
    desmonta(); const l = lista(); ponFilas();
    P = l.map(i => (i === E.iVar ? { i, v: E.esc.variantes[i], sim: E.sim, get veh() { return c.veh(); }, get pz() { return c.piezas(); }, mas: c.suyos, propio: false } : montaPase(i)));
    for (const p of P) p.dur = p.sim.dur; durMia = Math.max(...P.map(p => p.dur)); const principal = P.find(p => !p.propio); principal.durSim = E.sim.dur; E.sim.dur = durMia; simN = E.simN;
    // textos de todas a la vez
    const tx = cfg().textos; principal.rot = E.rotulos; if (tx) { const R = [{ t: 0, txt: tx.inicio || '' }]; for (const k in tx) { const m = /^(\d):(.+)$/.exec(k), p = m && P.find(p => p.i === +m[1]); if (!p) continue; const e = p.sim.eventos.find(e => e.id + ':' + e.tipo === m[2]); if (e) R.push({ t: e.t, txt: tx[k] }); } R.sort((a, b) => a.t - b.t); for (let i = 1; i < R.length; i++) R[i].t = Math.max(R[i].t, R[i - 1].t + Math.min(2.4, R[i - 1].txt.length / 15)); if (tx.fin) { const de = Math.max(durMia - 3.5, R.at(-1).t + 2.4), leer = tx.fin.length / 15; R.push({ t: de, txt: tx.fin, fin: true }); E.sim.dur = Math.max(durMia, de + leer); } E.rotulos = R; }
    if (!el) { const s = document.createElement('style'); s.textContent = CSS; document.head.append(s); el = document.createElement('div'); el.id = 'comparador'; document.body.append(el); }
    el.hidden = false; el.innerHTML = ''; el.classList.toggle('cols', !filas); document.body.classList.add('comparando');
    P.forEach((p, k) => {
      p.me = c.metrosDe(p.sim, p.v); const d = document.createElement('div'), ti = (cfg().titulos || [])[k] || p.v.n.replace(/^(Bien|Mal): /, (m, q) => q + ': '); d.className = 'fr'; d.innerHTML = `<div class="tit ${p.v.ok === true ? 'ok' : p.v.ok === false ? 'mal' : ''}"><b></b><div class="num"><div><i class="v"></i> <span>km/h</span></div><div class="m"><i class="mm"></i> <span>m frenando</span></div></div></div><div class="fin"></div>`; d.querySelector('b').textContent = ti; el.append(d); p.el = d; p.pan = E.esc.ruedas || p.v.ruedas ? creaPanelRuedas(d) : null; if (p.pan) p.pan.ver(true);
      const yo = p.sim.actores.find(a => a.d.id === E.esc.yo) || p.sim.actores[0]; p.yo = yo; const mi = cfg().mide || (p.v.mide && p.v.mide.desde), e0 = mi && p.sim.eventos.find(e => e.id + ':' + e.tipo === mi); p.t0 = e0 ? e0.t : null; d.querySelector('.m').style.display = p.t0 == null ? 'none' : '';
      // cómo acaba: para o choca, con su velocidad y sus metros
      const ch = p.sim.eventos.find(e => e.tipo === 'choque' && (e.id === yo.d.id || e.con === yo.d.id)); let tp = null; if (yo.V) for (let k2 = Math.round((p.t0 ?? 0) / c.DT); k2 < yo.V.length; k2++) if (yo.V[k2] < 0.06 && (p.t0 != null || k2 > 20)) { tp = k2 * c.DT; break; }
      if (ch) { const v = Math.abs((ch.v != null ? ch.v : yo.V[Math.max(0, Math.round(ch.t / c.DT) - 1)]) * 3.6); p.fin = { t: ch.t, txt: `Choca a ${Math.round(v)} km/h`, cl: 'mal' }; } else if (p.t0 != null && tp != null) p.fin = { t: tp, txt: `Para en ${coma(metros(p, tp), 1)} m`, cl: '' }; else if (p.v.res) p.fin = { t: Math.max(0, p.dur - 4), txt: p.v.res, cl: p.v.ok === false ? 'mal' : 'neu' }; else p.fin = null;
    });
    prepara();
  }
  const metros = (p, t) => { const a = p.yo, k = x => Math.min(a.PX ? a.PX.length - 1 : p.sim.nT - 1, Math.round(x / c.DT)); if (!a.PX) return 0; let s = 0; for (let i = k(p.t0) + 1; i <= k(t); i++) s += Math.hypot(a.PX[i] - a.PX[i - 1], a.PY[i] - a.PY[i - 1]); return s; };
  function desmonta() { for (const p of P) { if (p.pan) p.pan.quita(); if (p.me) p.me.libera(); if (p.propio) quitaPase(p); else if (p.durSim != null && E.sim === p.sim) { E.sim.dur = p.durSim; if (p.rot) E.rotulos = p.rot; } } P = []; if (el) el.hidden = true; document.body.classList.remove('comparando'); }
  function abre() { if (!puede()) return false; if (c.enCabina()) c.sal(); if (!lista().includes(E.iVar)) { yo = true; c.ponVar(lista()[0]); yo = false; } abierto = true; monta(); amb.sombras(4); c.alCambiar(); return true; }
  function cierra() { if (!abierto) return; abierto = false; desmonta(); E.t = Math.min(E.t, E.sim.dur); amb.sombras(6); c.alCambiar(); }
  // app.js ha vuelto a calcular (otra escena, otra versión u otro desfase). La escena manda si se queda abierto
  let ultEsc = '', ultVar = 0, yo = false;
  function alCalcular() {
    const otra = E.esc.id !== ultEsc, var2 = E.iVar !== ultVar; ultEsc = E.esc.id; ultVar = E.iVar; if (yo) return;
    if (otra) { quiere = null; if (cfg().solo && puede() && lista().includes(E.iVar)) { if (c.enCabina()) { const id = E.esc.id; setTimeout(() => { if (E.esc.id === id && !abierto && c.enCabina()) abre(); }, 0); return; } abierto = true; } else if (abierto) { abierto = false; desmonta(); return; } } else if (var2 && abierto) { abierto = false; desmonta(); return; }
    if (abierto) monta();
  }

  // Antes de partir la pantalla se espera a los coches y a sus sombreadores: si no, el primer golpe de vista se quedaba parado un rato. Mientras, se ve la versión de siempre.
  let lista2 = false, clv = '', seco = false;
  function prepara() {
    for (const p of P) if (p.propio) for (const o of objetos(p)) o.visible = false; const k = E.esc.id + P.map(p => p.i); if (clv === k && lista2) return; clv = k; lista2 = false; el.hidden = true;
    let hecho = false; const fin = () => { if (hecho) return; hecho = true; if (clv === k) { lista2 = true; if (abierto) el.hidden = false; amb.sombras(6); } }; setTimeout(fin, 9000);
    Promise.all(P.flatMap(p => Object.values(p.veh).map(o => o.v.listo))).then(() => new Promise(r => setTimeout(r, 60))).then(() => c.compila()).then(async () => {      // y se dibuja a escondidas algún momento del medio y del final: lo que sale entonces (humo, chispas, luces) también queda listo
      const pz = P.find(p => !p.propio).pz, t0 = Math.max(0, ...P.map(p => p.t0 || 0)); for (const t of [0.5, t0 + 1.2, durMia * 0.6, durMia]) { if (clv !== k || !abierto || hecho || c.ocupado()) break; const de = E.t; seco = true; try { if (pz) pz.ponTiempo(t); E.t = t; pinta(); } finally { seco = false; E.t = de; } await new Promise(r => setTimeout(r, 40)); }
    }).then(fin, fin);
  }

  // ---------- dibujar ----------
  const v0 = new THREE.Vector3(), q0 = new THREE.Vector3(), d1 = new THREE.Vector3(), ultK = { k: 1 };
  function pinta() {
    if (!abierto || !P.length) return false; if (simN !== E.simN) monta(); if (!lista2 && !seco) return false; const W = innerWidth, H = innerHeight, t = E.t, n = P.length, dpr = renderer.getPixelRatio(), RW = Math.floor(W * dpr), RH = Math.floor(H * dpr);
    if (!rt) { rt = new THREE.WebGLRenderTarget(RW, RH, { samples: 4, type: THREE.HalfFloatType }); plana = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); cuadro = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ map: rt.texture, depthTest: false, depthWrite: false, fog: false })); cuadro.frustumCulled = false; hoja = new THREE.Scene(); hoja.add(cuadro); }
    if (rt.width !== RW || rt.height !== RH) rt.setSize(RW, RH);
    const caja = c.libre(), util = { x: caja.x0, w: caja.x1 - caja.x0, y: caja.y0, h: caja.y1 - caja.y0 };
    for (const p of P) { if (p.propio) coloca(p, t); if (p.me) p.me.ponTiempo(Math.min(t, p.dur)); } for (const p of P) { p.obj = objetos(p); for (const o of p.obj) o.userData.__ve = p.propio || o.visible; } const oc = c.ocultos(), ocV = oc.map(o => o.visible); for (const o of oc) o.visible = false;
    // dónde está cada uno: las cámaras se separan de la principal lo mismo que sus coches
    const sitio = P.map(p => { const e = c.estado(p.sim, p.yo, Math.min(t, p.dur)); return [e.x, c.alto(e.x, e.y), -e.y]; }), im = P.findIndex(p => !p.propio), S0 = sitio[im];
    const p1 = cam.position.clone(), a1 = cam.aspect, f1 = cam.fov, vo = cam.view && cam.view.enabled ? { ...cam.view } : null; cam.clearViewOffset(); const junta = cfg().camara === 'junta' && (!quiere || quiere.junta !== false);
    let M = null, sep = 0; if (junta) { let a = 1e9, b = -1e9; const h = c.estado(P[im].sim, P[im].yo, 0).h, cx = Math.cos(h), sx = -Math.sin(h), pr = sitio.map(s => s[0] * cx + s[2] * sx); a = Math.min(...pr); b = Math.max(...pr); const o = pr[im], m = (a + b) / 2 - o; sep = b - a; M = [S0[0] + cx * m, S0[1], S0[2] + sx * m]; }
    const cajaDe = k => (filas ? { x: util.x, w: util.w, y: util.y + util.h * k / n, h: util.h / n } : { x: util.x + util.w * k / n, w: util.w / n, y: util.y, h: util.h });
    rt.scissorTest = false; renderer.setRenderTarget(rt); renderer.clear(); 
    const relleno = c.lucesPase(P.map(p => p.veh), E.esc.id);
    P.forEach((p, k) => {
      relleno(k); const b = cajaDe(k), as = b.w / b.h; for (const q of P) for (const o of q.obj) o.visible = q === p && o.userData.__ve;
      const s = M || sitio[k]; d1.set(s[0] - S0[0], s[1] - S0[1], s[2] - S0[2]); cam.position.copy(p1).add(d1); q0.copy(c.ctl.target).add(d1);
      v0.copy(cam.position).sub(q0); const aj = junta ? 0.52 : filas ? 0.72 : 1; let z = aj; if (junta) { const L = v0.length(), cab = 2 * L * aj * Math.tan(cam.fov * Math.PI / 360) * as * 0.62; z = aj * Math.max(1, (sep + 9) / cab); } v0.multiplyScalar(z); cam.position.copy(q0).add(v0);
      cam.aspect = as; if (!filas && as < 0.8) cam.fov = Math.min(72, f1 / Math.max(0.55, as) * 0.62); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
      amb.centra(q0.x, q0.z); if (t !== ultK.t || ultK.n > 0) { amb.sombras(1); } amb.pinta(true);
      const X = Math.round(b.x * dpr), Y = Math.round((H - b.y - b.h) * dpr); rt.viewport.set(X, Y, Math.round(b.w * dpr), Math.round(b.h * dpr)); rt.scissor.copy(rt.viewport); rt.scissorTest = true; renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, cam);
      const st = p.el.style; st.left = b.x + 'px'; st.top = b.y + 'px'; st.width = b.w + 'px'; st.height = b.h + 'px';
    });
    ultK.n = t !== ultK.t ? 4 : Math.max(0, (ultK.n || 0) - 1); ultK.t = t;
    rt.scissorTest = false; rt.viewport.set(0, 0, RW, RH); rt.scissor.set(0, 0, RW, RH); renderer.setRenderTarget(null); renderer.setViewport(0, 0, W, H); if (!seco) renderer.render(hoja, plana);
    for (const p of P) for (const o of p.obj) o.visible = !p.propio && o.userData.__ve; oc.forEach((o, i) => { o.visible = ocV[i]; }); cam.position.copy(p1); cam.aspect = a1; cam.fov = f1; if (vo) cam.setViewOffset(vo.fullWidth, vo.fullHeight, vo.offsetX, vo.offsetY, vo.width, vo.height); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    // números de cada una
    P.forEach(p => {
      const tt = Math.min(t, p.dur), e = c.estado(p.sim, p.yo, tt), v = String(Math.round(Math.abs(e.v) * 3.6)), a = p.el.querySelector('.v'); if (a.textContent !== v) a.textContent = v;
      if (p.t0 != null) { const f = tt < p.t0 ? '0,0' : coma(metros(p, Math.min(tt, p.fin ? p.fin.t : tt)), 1), b = p.el.querySelector('.mm'); if (b.textContent !== f) b.textContent = f; }
      const z = p.el.querySelector('.fin'), ve = !!p.fin && t >= p.fin.t; if (z.classList.contains('ve') !== ve) { z.textContent = p.fin ? p.fin.txt : ''; z.className = 'fin ' + (p.fin ? p.fin.cl : '') + (ve ? ' ve' : ''); }
      if (p.pan) p.pan.pon(ruedasEn(p.yo, tt, c.DT));
    });
    return true;
  }
  return { abre, cierra, alterna() { abierto ? cierra() : abre(); }, puede, alCalcular, pinta, get abierto() { return abierto; }, get pases() { return P; }, get filas() { return filas; },
    pon(q) { quiere = { ...(quiere || {}), id: E.esc.id, ...q }; if (abierto) monta(); else abre(); }, estado: () => (E.esc ? { hay: puede(), si: abierto, filas, var: abierto ? P.map(p => p.i) : lista(), n: E.esc.variantes.length } : null) };
}

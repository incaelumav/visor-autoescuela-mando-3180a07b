// camara_modos.js — la cámara de los modos de clase (modos_clase.js): vuela de un sitio a otro alrededor del vehículo, sin atravesarlo, y rodea con un círculo lo que se enseña.
// Mientras está puesta, sustituye a v.ctl.update (app.js lo llama justo antes de dibujar, con los vehículos ya en su sitio). Al soltarla todo queda como estaba.
//   const C = creaCamara(v, capa);   C.va(mira, { bien, dur })   vuela hasta allí y se queda;  C.suelta()   la deja libre
// Los encuadres (mira) están explicados en datos_fallos.js.
import { rects } from './sim.js?v=b40e90f3d2';
const suave = k => { k = Math.max(0, Math.min(1, k)); return k * k * k * (k * (6 * k - 15) + 10); }, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), NS = 'http://www.w3.org/2000/svg';
const uno = m => { const n = Math.round(m); return n === 1 ? '1 metro' : n + ' metros'; };
export function creaCamara(v, capa) {
  const T = v.THREE, E = v.E, cam = v.cam, ctl = v.ctl, V3 = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
  const svg = document.createElementNS(NS, 'svg'); svg.id = 'mAnillo'; svg.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;display:none';
  svg.innerHTML = '<line stroke="#ffb224" stroke-width="5" stroke-dasharray="14 9"/><circle fill="none" stroke="rgba(0,0,0,.45)" stroke-width="11"/><circle fill="none" stroke="#ffb224" stroke-width="6"/><text fill="#fff" stroke="#10151b" stroke-width="7" paint-order="stroke" text-anchor="middle" font-weight="700" font-family="Segoe UI, system-ui, sans-serif"></text>'; capa.prepend(svg);
  const [linea, c0, c1, texto] = svg.children;
  let d = null, original = null;      // d: el vuelo en marcha
  const grupo = id => { const o = v.veh[id]; return o ? o.v.grupo : null; }, act = id => E.sim.actores.find(a => a.d.id === id);
  const aMundo = (id, p) => { const g = grupo(id); g.updateMatrixWorld(); return g.localToWorld(V3(p[0], p[1], p[2])); };
  // adónde mira y desde dónde, ahora mismo. Devuelve { q, o, r, a, b, m }: punto, ojo, radio del círculo y, entre dos vehículos, los dos extremos y los metros
  function sitio(m, bien) {
    if (m.entre) {
      const [ia, ib] = m.entre, A = act(ia), B = act(ib); if (!A || !B) return null; const ea = v.estado(E.sim, A, E.t), eb = v.estado(E.sim, B, E.t);
      const dx = eb.x - ea.x, dy = eb.y - ea.y, D = Math.hypot(dx, dy) || 1, ux = dx / D, uy = dy / D, borde = (a, e, s) => { let k = 0; for (const R of rects(a.d.tipo, e)) { const c = Math.cos(R.h), n = Math.sin(R.h), x = (ux * c + uy * n) * s, y = (-ux * n + uy * c) * s; k = Math.max(k, Math.min(R.L / 2 / Math.max(1e-6, Math.abs(x)), R.W / 2 / Math.max(1e-6, Math.abs(y))) + s * ((R.x - e.x) * ux + (R.y - e.y) * uy)); } return k; };
      const pa = borde(A, ea, 1), pb = borde(B, eb, -1), hueco = Math.max(0, D - pa - pb), ya = grupo(ia).position.y, yb = grupo(ib).position.y, lad = (m.lado === 'D' ? 1 : -1) * (Math.cos(ea.h) * ux + Math.sin(ea.h) * uy < 0 ? -1 : 1);
      const a = V3(ea.x + ux * pa, ya + 0.55, -(ea.y + uy * pa)), b = V3(eb.x - ux * pb, yb + 0.55, -(eb.y - uy * pb)), q = a.clone().add(b).multiplyScalar(0.5), lejos = Math.max(m.cerca || 8, D * 0.95);
      return { q, o: q.clone().add(V3(uy * lad * lejos, m.sube || 3, ux * lad * lejos)).add(V3(-ux * lejos * 0.25, 0, uy * lejos * 0.25)), r: 0, a, b, m: hueco, v: Math.abs(ea.v) };
    }
    if (m.xy) { const y = grupo(E.esc.yo).position.y, q = V3(m.xy[0], y + (m.alto || 1), -m.xy[1]), o = m.ojo; return { q, o: V3(m.xy[0] + o[0], y + (m.alto || 1) + o[1], -(m.xy[1] + o[2])), r: m.r || 0.6 }; }
    if (!grupo(m.de)) return null; const p = (bien && m.pB) || m.p || [0.62, 1.12, -0.3], o = (bien && m.ojoB) || m.ojo || [3.5, 1.75, -1.15]; return { q: aMundo(m.de, p), o: aMundo(m.de, o), r: m.dentro ? 0 : m.r || 0.34 };
  }
  // ---------- que no atraviese nada ----------
  function cajas() {
    const L = []; for (const a of E.sim.actores) { const e = v.estado(E.sim, a, E.t), g = grupo(a.d.id); if (!g || a.T.pie || a.d.tipo === 'peaton') continue; for (const R of rects(a.d.tipo, e)) L.push({ x: R.x, z: -R.y, c: Math.cos(R.h), s: Math.sin(R.h), l: R.L / 2 + 0.35, w: R.W / 2 + 0.35, y0: g.position.y - 0.5, y1: g.position.y + (a.T.alto ? 3.1 : a.T.L < 3 ? 1.7 : 1.75), id: a.d.id }); }
    const s = v.suelo && v.suelo.estorbos; if (s) { for (const c of s.cajas) L.push({ caja: c }); for (const f of s.finos) L.push({ x: f.x, z: f.z, c: 1, s: 0, l: f.r + 0.3, w: f.r + 0.3, y0: f.y0, y1: f.y1 }); for (const f of s.copas) L.push({ x: f.x, z: f.z, c: 1, s: 0, l: f.r, w: f.r, y0: f.y - f.r, y1: f.y + f.r }); }
    return L;
  }
  const da = (p, L, sin) => L.some(b => { if (b.id != null && b.id === sin) return false; if (b.caja) { const c = b.caja; return p.x > c[0] - 0.3 && p.x < c[3] + 0.3 && p.y > c[1] - 0.3 && p.y < c[4] + 0.3 && p.z > c[2] - 0.3 && p.z < c[5] + 0.3; } if (p.y < b.y0 || p.y > b.y1) return false; const dx = p.x - b.x, dz = p.z - b.z; return Math.abs(dx * b.c - dz * b.s) < b.l && Math.abs(dx * b.s + dz * b.c) < b.w; });
  const tapado = (o, q, L, sin) => { const n = Math.ceil(o.distanceTo(q) / 0.35), p = V3(); for (let i = 0; i < n; i++) { p.lerpVectors(o, q, i / n); if (p.distanceTo(q) < 1.1) break; if (da(p, L, sin)) return true; } return false; };
  // Si algo estorba, prueba alrededor: más alto, girado a un lado o a otro, más cerca. Devuelve el giro, lo que sube y lo que se acerca.
  function despeja(s, L, sin) {
    const r = s.o.clone().sub(s.q); for (const [g, u, k] of [[0, 0, 1], [0, 1, 1], [0.35, 0, 1], [-0.35, 0, 1], [0, 2.4, 1], [0.7, 0.5, 1], [-0.7, 0.5, 1], [0.35, 2, 0.9], [-0.35, 2, 0.9], [0, 0, 0.65], [1.2, 1, 0.9], [-1.2, 1, 0.9], [0, 5, 0.8], [1.9, 2, 0.9], [-1.9, 2, 0.9], [0, 8, 0.7]]) {
      const o = s.q.clone().add(r.clone().applyAxisAngle(V3(0, 1, 0), g).multiplyScalar(k)); o.y += u; if (!da(o, L, sin) && !tapado(o, s.q, L, sin)) return { g, u, k }; } return { g: 0, u: 0, k: 1 };
  }
  const aplica = (s, t) => { if (t.g || t.u || t.k !== 1) { const r = s.o.clone().sub(s.q).applyAxisAngle(V3(0, 1, 0), t.g).multiplyScalar(t.k); s.o = s.q.clone().add(r); s.o.y += t.u; } return s; };
  // Coordenadas alrededor del vehículo que lleva la escena: se gira a su alrededor en vez de pasarle por dentro
  const eje = () => { const g = grupo(E.esc.yo); return { x: g.position.x, y: g.position.y, z: g.position.z, h: g.rotation.y }; };
  const aCil = (p, e) => ({ r: Math.hypot(p.x - e.x, p.z - e.z), a: Math.atan2(-(p.z - e.z), p.x - e.x) - e.h, y: p.y - e.y }), deCil = (c, e) => V3(e.x + Math.cos(c.a + e.h) * c.r, e.y + c.y, e.z - Math.sin(c.a + e.h) * c.r);
  const enMedio = (A, B, k, giro, arco) => { const g = wrap(B.a - A.a) + giro * 2 * Math.PI, hondo = Math.min(1, Math.abs(g) / 2.2); return { r: Math.max(A.r + (B.r - A.r) * k, Math.min(4.2, Math.max(A.r, B.r)) * hondo * Math.sin(Math.PI * k)), a: A.a + g * k, y: A.y + (B.y - A.y) * k + arco * Math.sin(Math.PI * k) }; };
  function trazo(A, B, e, L, sin) {      // giro (por el lado corto o por el otro) y altura del arco para no dar con nada
    const deDentro = da(deCil(A, e), L.filter(b => b.id === sin)), aDentro = da(deCil(B, e), L.filter(b => b.id === sin)), largo = wrap(B.a - A.a), otro = largo > 0 ? -1 : 1; for (const [g, arcos] of [[0, [0, 0.6, 1.4, 2.6]], [otro, [0, 0.8]], [0, [4, 6, 9, 14]]]) for (const arco of arcos) { let ok = true; for (let i = 2; i < 30 && ok; i++) ok = !da(deCil(enMedio(A, B, i / 31, g, arco), e), L, (i < 9 && deDentro) || (i > 21 && aDentro) ? sin : null); if (ok) return { g, arco }; } return { g: 0, arco: 8 };
  }
  // la vuelta de «Antes de un viaje»: f() dice en cada cuadro dónde está la cámara y adónde mira, en el sistema del vehículo. Desde donde estuviera, llega en 0,9 s
  function acompana() { const s = d && d.f(); if (!s) return original.call(ctl); const k = suave((performance.now() - d.t0) / 900), o = aMundo(E.esc.yo, s.ojo), q = aMundo(E.esc.yo, s.mira); if (k < 1) { const e = eje(); o.copy(deCil(enMedio(d.A, aCil(o, e), k, 0, 0), e)); q.lerpVectors(d.Q, q, k); } cam.position.copy(o); cam.up.set(0, 1, 0); cam.lookAt(q); ctl.target.copy(q); cam.updateMatrixWorld(); return true; }
  function actualiza() {
    const s = d && sitio(d.m, d.bien); if (!s) return original.call(ctl); const e = eje(); if (!d.L) { d.L = cajas(); d.aj = despeja(s, d.L, d.m.de); aplica(s, d.aj); d.A = aCil(cam.position, e); const w = V3(); cam.getWorldDirection(w); d.Q = aCil(cam.position.clone().addScaledVector(w, Math.min(30, cam.position.distanceTo(s.q))), e); d.f0 = cam.fov; Object.assign(d, trazo(d.A, aCil(s.o, e), e, d.L, d.m.de || E.esc.yo)); d.t0 = performance.now(); } else aplica(s, d.aj);
    const ms = performance.now() - d.t0, k = suave(ms / 1000 / d.dur), f1 = d.m.fov || 42, B = aCil(s.o, e), QB = aCil(s.q, e);
    // el punto, algo por encima del centro: abajo va el rótulo
    const baja = s.o.distanceTo(s.q) * Math.tan(f1 * Math.PI / 360) * (d.sube ?? 0.26);
    const o = k >= 1 ? s.o : deCil(enMedio(d.A, B, k, d.g, d.arco), e), q0 = deCil(d.Q, e), q = q0.lerp(s.q.clone().setY(s.q.y - baja), k);
    if (k >= 1 && !d.m.dentro) { const r = o.clone().sub(s.q), z = Math.min(1, (ms / 1000 - d.dur) / 5); r.multiplyScalar(1 - 0.05 * z); o.copy(s.q).add(r); }      // ya parada, se acerca un pelo: así no parece una foto
    cam.position.copy(o); cam.up.set(0, 1, 0); cam.lookAt(q); ctl.target.copy(q); const f = d.f0 + (f1 - d.f0) * k; if (Math.abs(f - cam.fov) > 0.01) { cam.fov = f; cam.updateProjectionMatrix(); } cam.updateMatrixWorld();
    if (k >= 1 && !d.ya) { d.ya = true; d.hecho(true); } pintaAnillo(s, k); return true;
  }
  const enPant = p => { const q = p.clone().project(cam); return [(q.x + 1) / 2 * innerWidth, (1 - q.y) / 2 * innerHeight, q.z]; };
  function pintaAnillo(s, k) {
    const si = d.anillo && k > 0.75 && !d.m.dentro && !d.m.vel && !d.m.sinLinea; svg.style.display = si ? '' : 'none'; if (!si) return; svg.style.opacity = Math.min(1, (k - 0.75) * 5);
    const p = enPant(s.q), entre = !!s.a; for (const c of [c0, c1]) c.style.display = entre ? 'none' : ''; linea.style.display = texto.style.display = entre ? '' : 'none';
    if (entre) { const a = enPant(s.a), b = enPant(s.b); linea.setAttribute('x1', a[0]); linea.setAttribute('y1', a[1]); linea.setAttribute('x2', b[0]); linea.setAttribute('y2', b[1]); const seg = s.v > 2 ? s.m / s.v : 0, T1 = v.TIPOS[act(d.m.entre[1]).d.tipo]; texto.textContent = s.v > 8 && T1 ? `${uno(s.m)}: ${seg < 1 ? 'menos de 1 segundo' : seg.toFixed(1).replace('.', ',') + ' segundos'}` : (s.m < 1.5 ? '1 metro' : uno(s.m)); texto.setAttribute('x', (a[0] + b[0]) / 2); texto.setAttribute('y', Math.min(a[1], b[1]) - 26); texto.setAttribute('font-size', Math.round(Math.max(24, innerWidth / 42))); return; }
    const px = innerHeight / 2 / Math.tan(cam.fov * Math.PI / 360) / Math.max(0.5, cam.position.distanceTo(s.q)) * s.r, r = Math.max(34, Math.min(innerHeight * 0.3, px)) * (1 + 0.05 * Math.sin(performance.now() / 260)); for (const c of [c0, c1]) { c.setAttribute('cx', p[0]); c.setAttribute('cy', p[1]); c.setAttribute('r', r); }
  }
  return {
    get puesta() { return !!d; }, sitio,
    // vuela hasta el encuadre y se queda. Promesa: true al llegar, false si otro vuelo la corta
    va(m, { bien = false, dur = 1.5, anillo = true, sube } = {}) {
      if (d && !d.ya) d.hecho(false); if (!original) original = ctl.update; if (E.modo !== 'libre') v.ponModo('libre', true, true); E.tocada = true; E.aparcada = false; ctl.enabled = false;
      return new Promise(r => { d = { m, bien, dur, anillo, sube, hecho: r }; ctl.update = actualiza; svg.style.display = 'none'; });
    },
    acompana(f) { if (d && !d.ya && d.hecho) d.hecho(false); if (!original) original = ctl.update; if (E.modo !== 'libre') v.ponModo('libre', true, true); E.tocada = true; E.aparcada = false; ctl.enabled = false; if (cam.fov !== 50) { cam.fov = 50; cam.updateProjectionMatrix(); } d = { f, m: {}, ya: true, t0: performance.now(), A: aCil(cam.position, eje()), Q: ctl.target.clone() }; ctl.update = acompana; svg.style.display = 'none'; },
    local: () => { const g = grupo(E.esc.yo); g.updateMatrixWorld(); return g.worldToLocal(cam.position.clone()); }, mundo: p => aMundo(E.esc.yo, p),
    rotula(si) { if (d) d.anillo = si; if (!si) svg.style.display = 'none'; },
    suelta() { if (d && !d.ya) d.hecho(false); d = null; if (original) { ctl.update = original; original = null; } ctl.enabled = true; svg.style.display = 'none'; if (cam.fov !== 50 && E.modo !== 'dentro' && E.modo !== 'retro') { cam.fov = 50; cam.updateProjectionMatrix(); } },
    quita() { this.suelta(); svg.remove(); },
  };
}

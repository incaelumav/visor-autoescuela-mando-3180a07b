// reconstruccion.js — el botón «Reconstrucción»: en cualquier escena que acaba en golpe, al llegar al golpe vuelve atrás hasta el último instante en que frenar a fondo
// aún lo evitaba, lo dice en una frase y deja ver qué habría pasado frenando ahí, con el fantasma (translúcido) de lo que pasó de verdad. Al lado, «Desde el otro»:
// ese mismo momento con los ojos del otro implicado (los mismos ojos que «Con los ojos de»). Las cuentas, en reconstruccion_cuentas.js.
//   creaReconstruccion(c) → { empieza(), frena(), golpe(), otro(), cierra(), variante(esc, i), alCalcular(), suelta(), tic(), rotula(cuelga), estado(), fase }
//   fases: '' (nada) · 'cuenta' · 'atras' (rebobinando) · 'ahi' (parado en el último instante) · 'frena' (se ve frenando ahí)
// La cámara no se toca: se queda donde está o sigue a quien seguía. Solo la mueve «Desde el otro», y al volver queda como estaba.
import { reconstruye, otroCon } from './reconstruccion_cuentas.js?v=35e1e4330b';
const CSS = `#recon{position:absolute;left:50%;transform:translateX(-50%);z-index:5;display:flex;gap:6px;padding:6px;align-items:center;width:max-content;max-width:calc(100% - 20px)}#recon[hidden]{display:none}
#recon button{font-weight:650;white-space:nowrap}#recon .ya{background:#ffb224;border-color:#ffb224;color:#14100a}#recon button:disabled{opacity:.6}
body.enJuego #recon,body.comparando #recon{display:none}@media(max-width:760px){#recon{gap:4px;padding:4px}#recon button{padding:7px 9px;font-size:13px}}`;
const suave = x => (x = Math.max(0, Math.min(1, x))) * x * (3 - 2 * x);

export function creaReconstruccion(c) {
  const { THREE, scene, E, cam, ctl } = c; let R = null, fase = '', real = null, clave = '', F = [], sitio = null, vuelta = null, huella = '', mio = false;
  const s0 = document.createElement('style'); s0.textContent = CSS; document.head.append(s0);
  const caja = document.createElement('div'); caja.id = 'recon'; caja.className = 'caja'; caja.hidden = true; document.body.append(caja); caja.onclick = e => { const b = e.target.closest('button'); if (b) orden(b.dataset.q); };
  const activa = () => fase === 'ahi' || fase === 'frena', enGolpe = () => !!E.choque && E.t >= E.choque.t - 0.03, clv = () => (E.esc ? E.esc.id + ':' + E.iVar : '');
  const hay = () => !!E.sim && !(E.esc && E.esc.sinReconstruir) && (!!E.choque || !!fase);
  // el otro: si la cuenta ya está hecha, el de la cuenta; si no, quien no eres tú
  const otroId = () => { if (R) return R.otro; if (!E.choque || !E.sim) return null; const q = E.choque, yo = [q.id, q.con].includes(E.esc.yo) ? E.esc.yo : q.id; return otroCon(E.sim, q, yo); };
  const mirando = () => !!sitio && E.modo === 'dentro' && E.sel === sitio.a;

  // ---------- los pasos ----------
  function empieza() {
    if (fase === 'cuenta' || fase === 'atras' || !hay()) return; if (activa()) { ve('ahi'); E.t = R.vuelta; E.play = false; return; } if (!E.choque) return;
    E.play = false; E.parada = null; E.tramo = null; fase = 'cuenta'; pinta(); const k = clv();
    setTimeout(() => {      // primero se pinta «Calculando…»: la cuenta puede llevar medio segundo
      if (fase !== 'cuenta' || clv() !== k) return; try { R = reconstruye(E.esc, E.iVar, { sim: E.sim, desf: E.desf, nombre: a => (a.d.id === E.esc.yo ? a.d.nombre : c.nombreDe(a)) }); } catch (e) { console.warn('Reconstrucción:', e); R = null; }
      if (!R) { fase = ''; return; } clave = k; real = E.sim; const de = Math.max(E.t, R.t); E.t = de < R.t + 6 ? de : R.t + 0.4; fase = 'atras'; vuelta = { de: E.t, a: R.vuelta, t0: performance.now(), dur: Math.min(2200, 700 + 260 * (E.t - R.vuelta)) };
    }, 40);
  }
  function llega() {      // ya está en el último instante: se cambia la mala por la misma con el freno pisado desde ahí (hasta ese momento son iguales)
    vuelta = null; fase = 'ahi'; E.t = R.vuelta; mio = true; try { c.calcula(); } finally { mio = false; } E.t = R.vuelta; E.play = false; montaFantasmas(); c.alCambiar(); pinta();
  }
  function ve(f) { fase = f; pinta(); }
  function frena() { if (!activa()) return; if (E.t >= E.sim.dur - 0.05 || E.t < R.vuelta - 0.05 || fase === 'frena') E.t = R.vuelta; ve('frena'); E.parada = null; E.tramo = null; E.play = true; }
  function cierra() {      // vuelve la versión de siempre, en el golpe
    if (!fase) return; const estaba = activa(), t = R ? R.t : E.t; if (mirando()) vuelveCam(); suelta(); if (estaba) { c.calcula(); E.t = t; E.play = false; c.alCambiar(); } pinta();
  }
  function suelta() { quitaFantasmas(); fase = ''; R = null; real = null; clave = ''; vuelta = null; sitio = null; huella = ''; }      // sin volver a calcular: lo hace quien llama (montaEscena)
  function otro() {
    if (mirando()) { vuelveCam(); pinta(); return; } const id = otroId(); if (!id) return; E.play = false;
    sitio = { a: id, sel: E.sel, modo: E.modo, lado: E.lado, mirar: E.mirar, suelta: E.tocada || (E.modo === 'seguir' && !E.lado), p: cam.position.clone(), q: ctl.target.clone() }; c.ponOjos(id); c.ponMirar('O'); pinta();
  }
  function vuelveCam() {
    const s = sitio; sitio = null; if (!s) return; c.elige(s.sel); if (s.modo === 'dentro' || s.modo === 'retro') { c.ponModo(s.modo, true, true); if (s.modo === 'dentro') c.ponMirar(s.mirar || 'F'); return; }
    c.ponModo(s.modo, true, true); if (s.modo === 'seguir' && s.lado) c.ponLado(s.lado, true); if (s.suelta) c.dejaCam(s.p, s.q);
  }
  function orden(q) { ({ empieza, frena, otro, cierra, golpe: () => { E.play = false; E.t = E.choque ? E.choque.t : E.t; } }[q] || (() => {}))(); }

  // ---------- lo que pregunta app.js al calcular ----------
  const variante = (esc, i) => (R && activa() && clave === esc.id + ':' + i ? (R.evita ? R.variante : { ...c.versionDe(esc, i), textos: { ...c.versionDe(esc, i).textos, inicio: R.frase } }) : null);
  function alCalcular() {      // tras calcula(): los textos y lo que dura
    if (!activa()) return; if (!mio) { suelta(); setTimeout(() => { c.calcula(); c.alCambiar(); }, 0); return; }      // han cambiado un desfase o el firme: la cuenta ya no vale
    if (R.evita) { const de = Math.max(R.tPara ?? 0, R.t) + 0.4; E.rotulos = [{ t: 0, txt: R.frase }, { t: de, txt: R.fin, fin: true }]; E.sim.dur = Math.max(de + 3.6, Math.min(real.dur, R.t + 3)); }
    else E.rotulos = [{ t: 0, txt: R.frase }, ...E.rotulos.filter(r => r.t >= R.vuelta + 1.5)];
  }

  // ---------- el fantasma: los del golpe, como acabaron de verdad ----------
  function montaFantasmas() {
    quitaFantasmas(); if (!R.evita) return; const G = c.analiza(real);
    for (const id of new Set([R.id, R.con])) {
      const a = real.actores.find(q => q.d.id === id); if (!a || a.fijo || (a.d.parado && id !== R.quien)) continue; let o; try { o = c.creaVeh(a, real); } catch (e) { continue; }
      const m = new THREE.MeshStandardMaterial({ color: new THREE.Color(a.d.color).lerp(new THREE.Color(0xffffff), 0.6), emissive: 0xffffff, emissiveIntensity: 0.12, transparent: true, opacity: 0.3, roughness: 0.9, metalness: 0 }), f = { id, a, o, m, G, k: 2e6 + Math.random(), n: c.rotulo('nombre foto', id === R.quien ? 'Lo que pasó' : ''), hecho: false }; f.n.style.borderColor = c.hex(a.d.color);
      const viste = () => { if (!F.includes(f)) return; ropa(o.v.grupo, m); if (o.v.remolque) ropa(o.v.remolque, m); f.hecho = true; }; F.push(f); o.v.grupo.visible = false; if (o.v.remolque) o.v.remolque.visible = false; if (o.v.listo) o.v.listo.then(() => setTimeout(viste, 30)).catch(viste); else viste();
    }
  }
  function ropa(g, m) { const fuera = []; g.traverse(o => { if (o.isLight || o.isSprite || /^(haz|cono|espejo):|^foco$/.test(o.name) || (o.material && [].concat(o.material).some(x => x.blending === THREE.AdditiveBlending))) fuera.push(o); else if (o.isMesh) { o.material = m; o.castShadow = false; o.receiveShadow = false; } }); for (const o of fuera) o.visible = false; }
  function quitaFantasmas() {
    for (const f of F.splice(0)) { if (f.o.abo) c.liberaAbolladura(f.o.abo.lista); scene.remove(f.o.v.grupo); if (f.o.v.remolque) scene.remove(f.o.v.remolque); f.o.v.grupo.traverse(x => { if (x.isSkinnedMesh) x.skeleton.dispose(); }); f.m.dispose(); f.n.remove(); }
  }
  function ponFantasmas() {
    const t = Math.min(E.t, real.dur), cab = E.modo === 'dentro' || E.modo === 'retro';
    for (const f of F) {
      const { a, o } = f, e = c.estado(real, a, t), g = o.v.grupo, b = E.sim.actores.find(q => q.d.id === f.id), v = b && c.estado(E.sim, b, E.t), lejos = v ? Math.hypot(e.x - v.x, e.y - v.y) + Math.abs(Math.sin((e.h - v.h) / 2)) * a.T.L * 0.5 : 9;
      const ve = f.hecho && activa() && E.t > R.ultimo + 0.05 && lejos > (cab && f.id === E.sel ? 3 : 0.35); g.visible = ve; if (o.v.remolque) o.v.remolque.visible = ve && !!e.rem; f.ve = ve; f.e = e; if (!ve) continue;
      g.position.set(e.x, c.alto(e.x, e.y), -e.y); g.rotation.set(0, e.h, c.cuesta(e.x, e.y, e.h)); if (o.v.ponRuedas) o.v.ponRuedas(e.rod ?? e.s, e.volante ?? 0, e.v); try { c.ponDanos(o, f.id, t, real, f.G, f.k); } catch (x) { /* sin abolladura */ }
      if (o.v.remolque && e.rem) { o.v.remolque.position.set(e.rem[0], c.alto(e.rem[0], e.rem[1]), -e.rem[1]); o.v.remolque.rotation.set(0, e.rem[2], c.cuesta(e.rem[0], e.rem[1], e.rem[2])); if (o.v.ponCola) o.v.ponCola(e.rem, e.h); }
      f.m.opacity = 0.3 * suave((lejos - 0.3) / 1.2) + 0.04; if (o.abo && o.abo.lista && !f.abo) { f.abo = true; ropa(g, f.m); }
    }
  }
  const rotula = cuelga => { for (const f of F) if (f.ve && f.n.textContent && f.e) cuelga(f.n, f.e.x, c.alto(f.e.x, f.e.y) + (f.a.T.alto ? 3.9 : 2.2), -f.e.y); else f.n.style.display = 'none'; };

  // ---------- la fila de botones ----------
  function pinta() {
    const ver = hay() && !!E.sim && (!!fase || enGolpe()) && !c.ocupado(); if (caja.hidden === ver) caja.hidden = !ver; if (!ver) { huella = ''; return; }
    const id = otroId(), mira = mirando(), h = [fase, id, mira, R && R.evita, E.play].join(); if (h !== huella) {
      huella = h; const L = [];
      if (fase === 'cuenta') L.push('<button disabled>Calculando…</button>'); else if (fase === 'atras') L.push('<button disabled>◀◀ Volviendo atrás</button>');
      else if (!fase) L.push('<button class="ya" data-q="empieza" title="Vuelve hasta el último instante en que frenar a fondo lo evitaba">◀◀ Reconstrucción</button>');
      else { L.push(R.evita ? `<button class="${fase === 'ahi' ? 'ya' : ''}" data-q="frena">${fase === 'ahi' ? '▶ Frenar aquí' : '↻ Frenar otra vez'}</button>` : `<button class="ya" data-q="frena">▶ Ver el golpe</button>`); }
      if (id && fase !== 'cuenta' && fase !== 'atras') L.push(`<button class="${mira ? 'on' : ''}" data-q="otro" title="Este mismo momento, con los ojos del otro">${mira ? 'Volver a mi vista' : 'Desde el otro'}</button>`);
      if (activa()) L.push('<button data-q="cierra" title="Volver a lo que pasó">Salir</button>'); caja.innerHTML = L.join('');
    }
    const m = document.querySelector('#mira'), a = document.querySelector('#abajo'), q = m && m.offsetParent !== null && getComputedStyle(m).display !== 'none' ? m : a, y = q.getBoundingClientRect(), b = Math.round(innerHeight - y.top + 8) + 'px'; if (caja.style.bottom !== b) caja.style.bottom = b;
  }
  function tic() {      // en cada cuadro, antes de dibujar
    if (activa() && c.comparando()) { cierra(); return; }
    if (vuelta) { const x = (performance.now() - vuelta.t0) / vuelta.dur; if (clv() !== clave) suelta(); else { E.play = false; E.t = vuelta.de + (vuelta.a - vuelta.de) * suave(x); if (x >= 1) llega(); } }
    if (F.length) ponFantasmas(); if (fase === 'frena' && !E.play && E.t < R.vuelta - 0.3) fase = 'ahi'; pinta();
  }
  return { empieza, frena, otro, cierra, orden, variante, alCalcular, suelta, tic, rotula, get fase() { return fase; }, get datos() { return R; }, get fantasmas() { return F; },
    // para el mando: null si esta escena no acaba en golpe
    estado: () => (hay() ? { fase, frase: activa() ? R.frase : '', evita: R ? (R.evita ? 1 : 0) : undefined, otro: otroId() ? 1 : 0, mira: mirando() ? 1 : 0, golpe: enGolpe() ? 1 : 0 } : null) };
}

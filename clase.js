// clase.js — modo clase: la lista de escenas preparada por el profesor y los tres pasos con los que se da la clase sin tocar el ratón.
//   creaClase(c) → { ids(), siguiente(), tiene(id), pon(id, si), mueve(id, d), vacia(), momento(), anterior(), escena(d), alAvanzar(), suelta(), sitio(), momentos() }
// c: { E, ESCENAS, montaEscena(id, i), ordenVar(e), grupoDe(e), almacen (getItem y setItem), alCambiar() }
// «Siguiente momento» reproduce hasta el próximo texto de la escena y se para solo; si ya no quedan, abre la otra versión parada al principio y,
// después, la escena siguiente de la lista (sin lista, la siguiente del grupo). No usa el DOM ni three: se prueba en Node.
const CLAVE = 'autoescuela-clase';
export function creaClase(c) {
  const { E, ESCENAS } = c, esta = id => ESCENAS.find(e => e.id === id);
  let L = []; try { const l = JSON.parse(c.almacen.getItem(CLAVE) || '[]'); if (Array.isArray(l)) L = [...new Set(l.filter(x => typeof x === 'string'))].slice(0, 200); } catch (e) { L = []; }
  const guarda = () => { try { c.almacen.setItem(CLAVE, JSON.stringify(L)); } catch (e) { /* sin sitio o sin permiso: vale mientras no se cierre la página */ } if (c.alCambiar) c.alCambiar(); };
  const ids = () => L.filter(esta);      // un caso propio borrado deja de salir
  const recorrido = () => { const l = ids(); return l.length ? l : ESCENAS.filter(e => c.grupoDe(e) === c.grupoDe(E.esc)).map(e => e.id); };
  // Los momentos de la escena: donde cambia el texto. Los que caen casi juntos cuentan como uno.
  const momentos = () => { const m = []; for (const r of [...E.rotulos].sort((a, b) => a.t - b.t)) if (r.t > 0.05 && r.t <= E.sim.dur + 1e-6 && (!m.length || r.t - m[m.length - 1] > 0.3)) m.push(r.t); return m; };
  const suelta = () => { E.parada = null; };
  const abre = (id, i) => { suelta(); c.montaEscena(id, i == null ? c.ordenVar(esta(id))[0] : i); E.play = false; return true; };
  function escena(d = 1) {
    const l = recorrido(), i = l.indexOf(E.esc.id), j = i < 0 ? 0 : i + d;
    if (j < 0 || j >= l.length) { suelta(); E.play = false; return false; }      // no hay más
    return abre(l[j]);
  }
  function momento() {
    if (E.parada != null) { E.t = E.parada; suelta(); E.play = false; return true; }      // ya iba hacia allí: llega de golpe
    const s = momentos().find(t => t > E.t + 0.06);
    if (s != null) { E.tramo = null; E.parada = Math.min(E.sim.dur, s + 0.02); E.play = true; return true; }
    const o = c.ordenVar(E.esc), k = o.indexOf(E.iVar);
    return k >= 0 && k < o.length - 1 ? abre(E.esc.id, o[k + 1]) : escena(1);
  }
  function anterior() {
    suelta(); E.play = false; E.tramo = null;
    if (E.t > 0.1) { const a = [0, ...momentos().map(t => t + 0.02)].filter(t => t < E.t - 0.1); E.t = a[a.length - 1] || 0; return true; }
    const o = c.ordenVar(E.esc), k = o.indexOf(E.iVar); return k > 0 ? abre(E.esc.id, o[k - 1]) : escena(-1);
  }
  const siguiente = () => { const l = recorrido(), i = l.indexOf(E.esc.id); return l[i + 1] || null; };      // para irla preparando
  return { ids, siguiente, tiene: id => L.includes(id), momento, anterior, escena, suelta, momentos,
    pon(id, si) { if (!esta(id)) return; if (si == null) si = !L.includes(id); L = L.filter(x => x !== id); if (si) L.push(id); guarda(); },
    mueve(id, d) { const l = ids(), i = l.indexOf(id), j = i + d; if (i < 0 || j < 0 || j >= l.length) return; [l[i], l[j]] = [l[j], l[i]]; L = l; guarda(); },
    vacia() { L = []; guarda(); },
    // Lo llama el reloj del visor después de avanzar: true si ha llegado al momento y se ha parado.
    alAvanzar() { if (E.parada == null || E.t < E.parada) return false; E.t = E.parada; suelta(); E.play = false; return true; },
    sitio() { const l = recorrido(), i = l.indexOf(E.esc.id); return { i: i + 1, n: l.length, lista: ids().length > 0 }; } };
}

// vista_luz.js — en las escenas de testigos se entra por dentro: se ve encenderse la luz en el cuadro con los ojos de quien conduce y, cuando ya ha decidido, la cámara sale a ver lo que hace.
//   esc.dentroHasta (o el de la versión): segundo o 'A:suceso' en que se sale. Solo al abrir la escena (abreEscena) y mientras nadie toque la vista: en cuanto se elige otra, manda la mano.
//   const V = creaVistaLuz({ E, version, enCabina, ponDentro, ponFuera, ocupado });   V.entra() tras abrir · V.deja(id) antes de montar otra · V.paso(t) en cada imagen
export function creaVistaLuz({ E, version, enCabina, ponDentro, ponFuera, ocupado }) {
  let on = false, puse = null, id = null, usa = false;
  const hasta = () => { const q = (version() || {}).dentroHasta ?? E.esc.dentroHasta; if (q == null) return -1; if (typeof q === 'number') return q; const [k, m] = q.split('+'), e = E.sim.eventos.find(e => e.id + ':' + e.tipo === k); return e ? e.t + (+m || 0) : 8; };
  return {
    get activa() { return on; },
    entra() { if (on && id === E.esc.id) return; on = false; puse = null; if (E.esc.dentroHasta == null || enCabina()) return; on = usa = true; id = E.esc.id; },
    deja(otra) { if (!on || otra === id) return; on = false; if (puse === 'dentro' && E.modo === 'dentro') ponFuera(); puse = null; },
    paso(t) { if (!on || ocupado()) return; if (puse && E.modo !== (puse === 'dentro' ? 'dentro' : 'seguir')) { on = false; return; } const q = t < hasta() ? 'dentro' : 'fuera'; if (q === puse) return; puse = q; q === 'dentro' ? ponDentro() : ponFuera(); },
    apaga() { on = false; }, get usada() { return usa; } };
}

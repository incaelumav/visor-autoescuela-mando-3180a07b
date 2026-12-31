// rayos_escena.js — el botón «Rayos X» en las escenas de la calle: el vehículo elegido se vuelve transparente y se ve trabajar lo de dentro con la escena en marcha.
//   creaRayosEscena({ veh, boton, avisa }) → { si, alterna(x), cuadro({ id, estado, antes, despues, dt, dentro, volante, avance }), rx() }
// Lo que hace falta saber sale del estado de la escena: aceleración, cuánto frena, giro del volante. Para enseñar la tracción: rx().traccion y rx().bloqueo (ver rayosx.js).
import { creaRayosX } from './rayosx.js?v=ad0ccd16cc';
const lim = (x, a, b) => Math.max(a, Math.min(b, x)), VALE = /^(turismo|furgo|taxi|policia|ambulancia|suv|vtc)/;
export function creaRayosEscena({ veh, boton, avisa }) {
  let si = false, k = 0, act = null, tAnt = null; const pon = b => { if (boton) boton.classList.toggle('on', b); };
  const quita = () => { if (act) { act.rx.quita(); act = null; } };
  function alterna(x = !si) { si = !!x; pon(si); if (!si) tAnt = null; }
  function cuadro(o) {
    k = lim(k + (si && !o.dentro ? 1 : -1) * o.dt * 2.2, 0, 1); if (!si && k <= 0) { quita(); return; } const q = veh[o.id];
    if (act && (act.v !== (q && q.v) || act.id !== o.id)) quita();
    if (!act && si && q && q.cargado !== undefined) { const listo = q.v.listo; if (q.pideRx) return; if (!VALE.test(q.tipo)) { if (tAnt !== o.id) { tAnt = o.id; if (avisa) avisa('Rayos X: de momento, solo en turismos y furgonetas.'); } return; } q.pideRx = true; Promise.resolve(listo).then(() => { q.pideRx = false; if (!si || act || veh[o.id] !== q) return; const m = q.v.grupo.children.find(c => /^modelo:/.test(c.name)), rx = creaRayosX({ grupo: q.v.grupo, clave: m ? m.name.slice(7) : '' }); if (rx) act = { rx, v: q.v, id: o.id }; }); return; }
    if (!act) return; const a = lim((o.despues.v - o.antes.v) / o.lapso, -10, 6), fr = o.estado.freno ? lim(-a / 6, 0.25, 1) : 0; act.rx.ve(k); act.rx.pon({ avance: o.avance, direccion: o.volante, freno: fr, v: o.estado.v, acel: a, dt: o.dt });
  }
  return { get si() { return si; }, alterna, cuadro, rx: () => act && act.rx };
}

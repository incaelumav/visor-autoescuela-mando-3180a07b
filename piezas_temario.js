// piezas_temario.js — reúne las piezas 3D que no dibujan los suelos ni vehiculos.js: el agente que regula, el paso a nivel con su tren, el túnel, la gente
// que baja de un vehículo y las señales sueltas. Lo llama app.js después de simular, como creaExtras (extras_calle.js):
//   creaPiezas(sim, esc, variante, THREE, VEH) → { grupo, ponTiempo(t), libera() } o null si la escena no lleva ninguna.
// Lo que mira:  sim.g.agente (cruces.js) · sim.g.pasoNivel y sim.g.tunel (tramos.js) · y de la escena o de la versión:
//   agente: { u, der, mira: 1 | -1 (de cara a los del sentido «+» o a los del «−»), fases: [{ t, gesto, baja }] }      agente al borde de una carretera
//   gente:  [{ tras: 'A:para', mas: segundos, camino: [[u, der], …], vel, modelo, color, chaleco, entra }]             gente que baja y anda (en carretera)
//          pisa: true = en una calle con acera, sube y baja el bordillo según por dónde ande
//   porticos: [{ u, s, luces: { 1: 'verde', 2: 'verde', 3: 'der' | 'izq' | 'aspa' } }]                               semáforos de carril (en carretera)
//   y sim.g.flechaVerde (cruces.js: flecha verde de giro) y sim.g.cebra (sim.js: paso de peatones en un brazo de la glorieta), en piezas_luces.js
//   y lo que dibuja efectos.js: viento, charco, cuesta y alcances
//   vial:   [{ que: 'conos' | 'flecha' | 'panel' | 'galibo' | …, … }]                                              conos, flecha luminosa, paneles y demás: ver piezas_autopista.js
//   pintadas: [{ que: 'flecha' | 'cebreado' | 'cuadricula' | …, … }]                                              marcas y piezas sueltas, también en cruces y glorietas: ver piezas_marcas.js
//   real:   [{ que: 'agua' | 'piedras' | 'talud' | 'humo' | 'granizo' | 'rueda' | 'sol' | 'camino', … }]         riada, desprendimiento, incendio…: ver piezas_carretera_real.js
//   detalles: [{ que: 'gravilla' | 'tapa' | 'bache', … }]                                                           lo que hay en el suelo y tira a una moto: ver piezas_dosruedas.js
//   placas: [{ u, s: 1 | -1 (para quién es), fuera: metros del borde, tipos: ['R-101', 'R-301:10', …] }]                           señales que no tiene suelo_tramo.js
import { DT } from './sim.js?v=e92088c298';
import { perfil } from './tras_golpe.js?v=e92088c298';
import { taller } from './piezas_util.js?v=e92088c298';
import { creaAgente, creaPersonaQueAnda } from './agente.js?v=e92088c298';
import { montaPasoNivel } from './paso_nivel.js?v=e92088c298';
import { montaTunel } from './tunel.js?v=e92088c298';
import { montaPortico, montaFlecha, montaCebra } from './piezas_luces.js?v=e92088c298';
import { montaDerrapes, hayDerrapes } from './piezas_derrapes.js?v=e92088c298';
import { creaEfectos } from './efectos.js?v=e92088c298';
import { montaAutopista } from './piezas_autopista.js?v=e92088c298';
import { montaMarcas } from './piezas_marcas.js?v=e92088c298';
import { montaDetalles } from './piezas_dosruedas.js?v=e92088c298';
import { montaReal } from './piezas_carretera_real.js?v=e92088c298';
import { montaMalEstado, hayMalEstado } from './piezas_malestado.js?v=e92088c298';
import { montaNuevas, hayNuevas } from './piezas_nuevas.js?v=e92088c298';

export function creaPiezas(sim, esc, variante, THREE, VEH) {
  const g = sim.g, v = variante || {}, agente = v.agente || esc.agente, gente = v.gente || esc.gente, placas = v.placas || esc.placas, porticos = v.porticos || esc.porticos, vial = [...(esc.vial || []), ...(v.vial || [])], pintadas = [...(esc.pintadas || []), ...(v.pintadas || [])], detalles = [...(esc.detalles || []), ...(v.detalles || [])], real = [...(esc.real || []), ...(v.real || [])];
  if (!hayNuevas(sim, esc, v) && !hayDerrapes(sim) && !hayMalEstado(sim, esc, v) && !vial.length && !pintadas.length && !detalles.length && !real.length && !g.agente && !g.pasoNivel && !g.tunel && !agente && !gente && !placas && !porticos && !g.flechaVerde && !g.cebra) return creaEfectos(sim, esc, v, THREE);
  const grupo = new THREE.Group(); grupo.name = 'piezas-temario'; const L = [], cuando = (clave, mas = 0) => { const e = sim.eventos.find(e => e.id + ':' + e.tipo === clave); return e ? e.t + mas : Infinity; };
  if (g.agente) {      // de pie en el cruce. De cara a quien llega por el brazo «mira»; con los brazos extendidos, perpendicular a ellos
    let ant = 3; const F = g.agente.fases.map(f => { const m = f.mira ?? (f.gesto === 'brazos' ? (f.eje === 'NS' ? (ant % 2 ? 0 : ant) : ant % 2 ? ant : 3) : ant); ant = m; return { ...f, mira: m * Math.PI / 2 }; });
    if (F[0].t > 0) F.unshift({ t: 0, gesto: null, mira: F[0].mira }); L.push(creaAgente(THREE, VEH, grupo, { x: g.agente.x, y: g.agente.y, fases: F }));
  }
  if (agente && g.tipo === 'tramo') { const p = g.xy(agente.u, -agente.der); L.push(creaAgente(THREE, VEH, grupo, { x: p[0], y: p[1], alto: agente.alto ?? -0.03, fases: agente.fases.map(f => ({ ...f, t: typeof f.t === 'string' ? cuando(f.t) : f.t, mira: p[2] + (agente.mira === -1 ? 0 : Math.PI) })) })); }
  if (g.pasoNivel) L.push(montaPasoNivel(g, THREE, grupo));
  if (g.tunel) L.push(montaTunel(g, THREE, grupo));
  if (porticos && g.tipo === 'tramo') for (const q of porticos) L.push(montaPortico(g, THREE, grupo, q));
  if (g.flechaVerde) L.push(montaFlecha(g, THREE, grupo));
  if (g.cebra) L.push(montaCebra(g, THREE, grupo));
  // fuera del asfalto el terreno baja un poco (perfil, el mismo del suelo): quien anda por la hierba la pisa. En la grava del carril de frenado, no
  const sueloGente = (x, y) => { const h = g.altura ? g.altura(x, y) || 0 : 0; if (g.frenado || !g.ulDe) return h; const q = g.ulDe(x, y), d = q[2] ?? -q[1]; return h + perfil(Math.abs(d) - g.pavDer(q[0], d < 0 ? -1 : 1)); };
  if (gente && g.tipo === 'tramo') for (const q of gente) { const t = q.tras ? cuando(q.tras, q.mas) : q.t ?? 0; if (t < 1e8) L.push(creaPersonaQueAnda(THREE, VEH, grupo, { ...q, t, camino: q.camino.map(([u, der]) => { const o = q.dondePara && sim.actores.find(a => a.d.id === q.dondePara), k = o ? Math.min(sim.nT - 1, Math.round(cuando(q.tras) / DT)) : 0; return g.xy(o ? o.U[k] + u : u, -der).slice(0, 2); }), alto: q.pisa ? null : q.bordillo ? () => 0.15 : q.acera ? (s, fin) => 0.15 * Math.max(0, Math.min(1, (s - fin + q.acera) / 0.3)) : null, suelo: q.pisa ? (x, y) => { const p = g.ulDe(x, y), d = p[2]; return Math.abs(d) > g.pavDer(p[0], d < 0 ? -1 : 1) + 0.05 ? 0.14 : 0; } : q.acera || q.bordillo || g.urb || g.hueco ? g.altura : sueloGente })); }
  if (placas && g.tipo === 'tramo') { const T = taller(THREE, grupo), P = new THREE.Group(); P.name = 'senales-temario'; grupo.add(P); for (const q of placas) { const s = q.s === -1 ? -1 : 1, lado = q.lado === 'izq' ? -1 : 1, p = g.xy(q.u, -s * lado * (g.pavDer(q.u, s * lado) + (q.fuera ?? 1))); T.placa(P, { x: p[0], y: q.alto ?? 0, z: -p[1], giro: p[2] - s * Math.PI / 2, placas: q.tipos.map((t, i) => ({ tipo: t.split(':')[0], texto: t.split(':')[1], ...(i === 0 && q.bajo ? { bajo: q.bajo } : {}) })) }); } L.push({ ponTiempo() {}, libera: () => T.libera() }); }
  if (hayMalEstado(sim, esc, v) && g.tipo === 'tramo') L.push(montaMalEstado(sim, esc, v, THREE, grupo, VEH, cuando));      // grava, frenos calientes y carga suelta
  if (hayNuevas(sim, esc, v)) L.push(...montaNuevas(sim, esc, v, THREE, grupo, VEH, cuando));
  if (hayDerrapes(sim)) L.push(montaDerrapes(sim, esc, THREE, grupo));      // aceite, rodadas, marcas de neumático y humo
  if (vial.length && g.tipo === 'tramo') L.push(montaAutopista(sim, vial, THREE, VEH, grupo, cuando));
  if (pintadas.length) L.push(montaMarcas(sim, pintadas, THREE, VEH, grupo, cuando));
  if (real.length && (g.tipo === 'tramo' || real.every(q => q.que === 'sol')))      // el sol bajo vale en cualquier sitio; lo demás, en carretera
    L.push(montaReal(sim, real, THREE, grupo, cuando));
  if (detalles.length && g.tipo === 'tramo') L.push(montaDetalles(sim, detalles, THREE, grupo));      // gravilla, tapas y baches (piezas_dosruedas.js)
  { const e = creaEfectos(sim, esc, v, THREE); if (e) { grupo.add(e.grupo); L.push(e); } }      // viento, balsa de agua, cuesta y alcance de los faros
  return { grupo, ponTiempo(t) { for (const x of L) x.ponTiempo(t); }, sobre(t, q) { for (const x of L) if (x.sobre) x.sobre(t, q); }, ...(L.some(x => x.plano) ? (x => ({ plano: x.plano, giro: x.giro, ojos: x.ojos }))(L.find(x => x.plano)) : {}), libera() { for (const x of L) x.libera(); grupo.removeFromParent(); } };
}

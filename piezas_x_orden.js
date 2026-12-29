// piezas_x_orden.js — lo que se ve en escenas_x_orden.js y no estaba en las demás piezas. Lo llama piezas_nuevas.js. No importa three: se le pasa.
// Campos que mira, en la escena o en la versión (las listas de las dos se suman). Los tiempos: t (segundo) o tras: 'A:suceso' con mas (segundos), y dur.
//   avisaBrazo: […]          señales con el brazo, el pañuelo o la bandera por la ventanilla (brazo_conductor.js lo explica)
//   agenteHace: [{ t, dur, haz: 'luz' | 'cortos' | 'largo' | 'bandera', color }]      lo que hace el agente que regula, además del gesto (gestos_agente.js)
//   motoAgente: { de: 'G', gestos: [{ t, dur, gesto: 'baja' }], azules }                agente de tráfico en moto
//   suena: [{ de: 'B', t, dur, que: 'claxon' | 'sirena' | 'cortos' | 'largo' }]         ondas y letrero encima de quien suena
//   acerca: [{ a: 'B' (vehículo) o [x, y] o { u, der }, t, dur, cam: [delante, izquierda, alto], mira: [igual] }]      la cámara de siempre se acerca a verlo;
//                        desde dentro, sale ampliado en una lupa (lupa_gesto.js; ve: [punto que centra], cabe: metros que enseña, lupa: false la quita)
//   cabeza2: [{ de: 'A', t, dur, giro: grados (+ izquierda), alto }]                    hacia dónde mira quien conduce, desde dentro
//   auxiliar: { x, y, mira: rumbo, bandera: 'amarilla' }                             alguien de la organización, con chaleco y su bandera
//   pasajero: { de: 'A', cae: true }     alguien en el asiento de al lado, recostado
import { ambiente } from './piezas_x_coche.js?v=543fcaa555';
import { sitios } from './persona_actua.js?v=543fcaa555';
import { suave } from './persona_guion.js?v=543fcaa555';
import { taller } from './piezas_util.js?v=543fcaa555';
import { creaBrazo } from './brazo_conductor.js?v=543fcaa555';
import { creaLupa } from './lupa_gesto.js?v=543fcaa555';
import { creaExtraAgente, creaAgenteMoto, creaOndas, creaOtroAgente } from './gestos_agente.js?v=543fcaa555';
const LISTAS = ['avisaBrazo', 'agenteHace', 'suena', 'acerca', 'cabeza2'], junta = (esc, v, k) => [...(esc[k] || []), ...((v && v[k]) || [])], uno = (esc, v, k) => (v && v[k] !== undefined ? v[k] : esc[k]);
export const hay = (sim, esc, v) => LISTAS.some(k => junta(esc, v, k).length) || !!uno(esc, v, 'motoAgente') || !!uno(esc, v, 'pasajero') || !!uno(esc, v, 'auxiliar');
export const enTiempo = (L, cuando, dur = 3) => L.map(q => { const t0 = q.tras ? cuando(q.tras, q.mas || 0) : q.t ?? 0; return { ...q, t0, t1: t0 + (q.dur ?? dur) }; }).filter(q => q.t0 < 1e8);
export function monta(sim, esc, v, THREE, grupo, VEH, cuando) {
  const G = new THREE.Group(); G.name = 'x_orden'; grupo.add(G); const P = [], T = taller(THREE, G), c = { ...sitios(sim), ...ambiente(sim, cuando) };
  for (const p of junta(esc, v, 'avisaBrazo')) P.push(creaBrazo(THREE, VEH, G, p, c));
  const ag = enTiempo(junta(esc, v, 'agenteHace'), cuando); if (ag.length) P.push(creaExtraAgente(THREE, grupo, ag));
  const mo = uno(esc, v, 'motoAgente'); if (mo) P.push(creaAgenteMoto(THREE, G, { ...mo, gestos: enTiempo(mo.gestos || [], cuando) }));
  for (const q of enTiempo(junta(esc, v, 'suena'), cuando)) { const o = creaOndas(THREE, T, G, q.que); P.push({ sobre(t, { veh, cabina }) { const x = veh[q.de]; if (!x || cabina === q.de) { o.pon(-1); return; } const g = x.v.grupo.position, a = q.alto ?? 2.1; o.pon(t - q.t0, q.t1 - q.t0, [g.x, g.y + a, g.z], q.escala ?? 1.5); }, libera() { o.g.removeFromParent(); } }); }
  const au = uno(esc, v, 'auxiliar'); if (au) P.push(creaOtroAgente(THREE, VEH, G, { x: au.x, y: au.y, alto: au.alto ?? 0.15, fases: [{ t: 0, gesto: null, mira: au.mira }], extra: [{ t0: 0, t1: 1e6, haz: 'bandera', color: au.bandera }] }));
  const pj = uno(esc, v, 'pasajero'); if (pj) P.push(pasajero(pj));
  const AC = enTiempo(junta(esc, v, 'acerca'), cuando, 4), CA = enTiempo(junta(esc, v, 'cabeza2'), cuando, 1.5), sal = { grupo: G, ponTiempo() {}, sobre(t, q) { for (const p of P) p.sobre(t, q); }, libera() { for (const p of P) p.libera(); T.libera(); G.removeFromParent(); } };
  if (AC.length || CA.length) {
    const mz = (a, b, f) => a + (b - a) * f, sitio = (q, t, k) => { const a = typeof q.a === 'string' ? c.pose(q.a, t) : (p => ({ x: p[0], y: p[1], h: q.giro ?? (Array.isArray(q.a) ? 0 : sim.g.xy(q.a.u, 0)[2]) }))(Array.isArray(q.a) ? q.a : c.punto([q.a.u, q.a.der])), C = Math.cos(a.h), S = Math.sin(a.h), y = c.suelo(a.x, a.y); return [a.x + C * k[0] - S * k[1], y + k[2], -(a.y + S * k[0] + C * k[1])]; };
    sal.plano = (t, p, q) => { for (const z of AC) { const w = suave((t - z.t0) / 1.3) * suave((z.t1 - t) / 1.3); if (!(w > 0)) continue; const a = sitio(z, t, z.cam), b = sitio(z, t, z.mira || [0, 0, 1.1]); p.set(mz(p.x, a[0], w), mz(p.y, a[1], w), mz(p.z, a[2], w)); q.set(mz(q.x, b[0], w), mz(q.y, b[1], w), mz(q.z, b[2], w)); } };
    const LU = AC.filter(z => z.lupa !== false); if (LU.length) {      // desde dentro, lo mismo, en una lupa
      const L = creaLupa(THREE, G); P.push({ sobre(t, { veh, cabina }) { let z = null, w = 0; if (cabina && veh[cabina]) for (const q of LU) { const k = q.a === cabina ? 0 : Math.min(1, Math.max(0, (t - q.t0) / 0.5), Math.max(0, (q.t1 - t) / 0.5)); if (t > q.t0 && t < q.t1 && k > w) { z = q; w = k; } } L.sobre(z && veh[cabina].v, z && sitio(z, t, z.ve || z.mira || [0, 0, 1.1]), z ? z.cabe || 2.2 : 1, w); }, libera: L.libera });
    }
    sal.giro = (id, t) => { let g = 0, a = 0; for (const z of CA) if ((z.de || 'A') === id) { const w = suave((t - z.t0) / 0.45) * suave((z.t1 - t) / 0.45); g += w * (z.giro || 0); a += w * (z.alto || 0); } return g || a ? [g, a] : null; };
    sal.ojos = () => null;
  }
  return sal;
  // quien va al lado: la figura de quien conduce, copiada al otro asiento y recostada contra la puerta
  function pasajero(q) {
    let v0 = null, F = null; return { sobre(t, { veh }) { const o = veh[q.de]; if (!o) return; if (v0 !== o.v) { const co = o.v.grupo.getObjectByName('conductor'); if (!co) return; v0 = o.v; F = co.clone(); F.name = 'pasajero'; F.visible = true; F.position.set(co.position.x - 0.12, co.position.y - 0.05, -co.position.z); F.rotation.set(0.28, 0, 0.22); F.traverse(x => { x.visible = true; }); o.v.grupo.add(F); } }, libera() { if (F) F.removeFromParent(); } };
  }
}

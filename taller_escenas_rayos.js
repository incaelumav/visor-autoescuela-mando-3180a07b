// taller_escenas_rayos.js — rayos X del coche entero: motor, transmisión, dirección, suspensión y frenos, trabajando; y las clases de motor y su sitio.
import * as THREE from 'three';
import { Obra, V3, TAU, lim, mez, suave, caja, cil, torno, mat } from './taller_base.js?v=a4ec4d849a';
import { creaRayosX } from './rayosx.js?v=a4ec4d849a';
import { creaMotor } from './taller_motor.js?v=a4ec4d849a';
import { sombraContacto } from './taller_sitio.js?v=a4ec4d849a';
const TONO = 0x5a86c4;      // en el taller, tan claro, la chapa transparente va más oscura
const coche = async (c, clave, color) => { const v = c.VEH.creaVehiculo(clave === 'furgon' ? 'furgo' : 'turismo', color, { modelo: clave, sinConductor: true, sinNiveles: true }); await v.listo; return v; };
// rodillos bajo las ruedas: así el coche «anda» sin moverse del sitio
function rodillos(r) { const g = new THREE.Group(), l = []; for (const x of [...new Set(r.map(q => +q.x.toFixed(2)))]) for (const s of [-1, 1]) { const o = new Obra('rodillo'); o.pon(cil(0.09, 2.0).clone().rotateX(Math.PI / 2), 'zinc'); for (let i = 0; i < 6; i++) o.pon(caja(0.004, 0.012, 1.9, 0), 'plast', Math.cos(i * TAU / 6) * 0.09, Math.sin(i * TAU / 6) * 0.09, 0, 0, 0, i * TAU / 6); const m = o.cierra(); m.position.set(x + s * 0.17, -0.052, 0); g.add(m); l.push(m); } return { g, gira(a) { for (const m of l) m.rotation.z = a / 0.09; } }; }
export async function rayos(c) {
  const g = new THREE.Group(), A = await coche(c, 'qashqai', 0x2f6fb5), G = A.grupo; g.add(G, sombraContacto(4.7, 2.1)); const rx = creaRayosX({ grupo: G, clave: 'qashqai', tono: TONO }), ro = rodillos(rx.ruedas); g.add(ro.g);
  function pon(e) { rx.ve(e.rx); G.rotation.z = -(e.acel || 0) * 0.0032; G.position.y = 0; const dir = e.dir * 0.42; rx.pon({ avance: e.giroAv, direccion: dir, freno: e.freno, v: e.v, acel: e.acel, motor: e.giroMotor * TAU, calor: [e.calor, e.calor, e.calor * 0.7, e.calor * 0.7] }); A.ponRuedas(e.giroAv, dir); ro.gira(-e.giroAv); }
  return { g, pon, rx, pieza: n => (rx.partes[n] ? (rx.partes[n].esGrupo ? (() => { const q = { traverse(f) { for (const m of rx.partes[n].l) m.traverse(f); } }; return q; })() : rx.partes[n]) : null), quita() { rx.quita(); } };
}
// ---------- Motores ----------
export async function motores(c) {
  const g = new THREE.Group(), BA = 0.92, M = {}, mesa = new Obra('soporte'); mesa.pon(caja(1.0, 0.05, 0.62, 0.01), 'pintGris', 0, 0.62, 0); for (const x of [-0.44, 0.44]) for (const z of [-0.26, 0.26]) mesa.pon(caja(0.05, 0.6, 0.05, 0.004), 'pintGris', x, 0.31, z); for (const x of [-0.18, 0.18]) for (const z of [-0.1, 0.1]) mesa.barra([x, 0.64, z], [x, 0.77, z * 0.8], 0.014, 'zinc'); const me = mesa.cierra(); g.add(me);
  for (const t of ['linea4', 'v6', 'boxer4', 'electrico']) { const m = creaMotor(t); m.g.position.y = BA + 0.02; g.add(m.g); M[t] = m; }
  const DE = [['qashqai', 0x2f6fb5, {}], ['bmw_e90', 0x8d9298, {}], ['duster', 0x6d7358, {}], ['tesla3', 0x9c1f22, {}], ['bmw_e90', 0x7b2030, { mecanica: { pos: 'detras', traccion: 'trasera', motor: 'v6' } }], ['bmw_e90', 0x3f6d52, { mecanica: { pos: 'colgado', traccion: 'trasera', motor: 'boxer4' } }]], C = [];
  for (const [k, col, o] of DE) { const v = await coche(c, k, col), q = new THREE.Group(); q.add(v.grupo, sombraContacto(4.7, 2.1)); g.add(q); const rx = creaRayosX({ grupo: v.grupo, clave: k, tono: TONO, ...o }); C.push({ v, q, rx }); }
  function pon(e) {
    const s = Math.round(e.cual), T = ['linea4', 'v6', 'boxer4', 'electrico']; me.visible = s < 4; T.forEach((t, i) => { M[t].g.visible = s === i; if (s === i) { M[t].pon(e.giroMotor * TAU, 0.7); M[t].g.rotation.y = e.vuelta; } });
    C.forEach((q, i) => { const on = s === 10 + i; q.q.visible = on; q.rx.ve(on ? e.rx : 0); if (on) { q.rx.pon({ avance: e.giroAv, motor: e.giroMotor * TAU }); q.v.ponRuedas(e.giroAv, 0); } });
  }
  return { g, pon, C, M, pieza: n => { const q = C.find(x => x.q.visible); if (!q || !q.rx.partes[n]) return null; const p = q.rx.partes[n]; return p.esGrupo ? { traverse(f) { for (const m of p.l) m.traverse(f); } } : p; }, quita() { for (const q of C) q.rx.quita(); } };
}

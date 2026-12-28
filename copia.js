// copia.js — más pantallas. Quien lee el QR elige «Mando» o «Pantalla» (mando.html); la pantalla es este mismo visor abierto con ?copia=<sala>, que enseña lo
// mismo que el principal. No viaja vídeo, sino lo que está puesto (escena, momento, cámara, luces, tiempo…): cada pantalla lo dibuja con toda su nitidez.
//   repartePantallas(v, { sala, via, alCambiar(cuantas) })  en el principal → { reenvia(orden), cierra() }
//   copiaPantalla(v, { sala, via, orden(m), estado(texto, dentro) })  en la copia
import { abreSala, entraEnSala } from './canal_sala.js?v=b40e90f3d2';
import { yoSoy, vale } from './aparatos.js?v=b40e90f3d2';
const r3 = x => +(+x).toFixed(3), num = x => typeof x === 'number' && isFinite(x), CAB = m => m === 'dentro' || m === 'retro', cod = s => 'pan' + s;
const REENVIA = new Set(['golpe', 'testigo', 'tesVolver', 'regla', 'reglaQuita']);      // lo que no cabe en la foto se repite como orden
const taller = v => (v.taller && v.taller.activo ? v.taller : null);

function foto(v) {      // lo que está puesto, menos lo que cambia sin parar
  const E = v.E, ids = E.sim.actores.map(a => a.d.id), D = {}, de = {}, al = {}; for (const i of ids) { const d = v.D(i); D[i] = v.CLAVES.map(k => (d[k] ? 1 : 0)).join(''); if (E.desf[i]) de[i] = r3(E.desf[i]); if (d.alias) al[i] = d.alias; }
  const T = taller(v), e = T && T.estado();
  return { t: 'foto', esc: E.esc.id, iv: E.iVar, perm: v.permiso, modo: E.modo, sel: E.sel, mirar: E.mirar, espejo: E.espejo, espPan: !!E.espPan, pest: !!E.pestana, cua: !!(v.cuadro && v.cuadro.abierto), hora: E.hora, tiempo: { ...E.tiempo }, cris: E.cristalMano || null, ojos: E.ojosMano || null,
    aj: { brillo: r3(v.amb.aj.brillo), niebla: r3(v.amb.aj.niebla), farolas: r3(v.amb.aj.farolas), sol: r3(v.amb.aj.sol) }, vel: E.vel, D, de, al, rx: !!(v.rayos && v.rayos.si), comp: !!(v.comparador && v.comparador.abierto), ta: e ? { g: e.guia } : null, letra: document.body.classList.contains('grande') };
}
function ritmo(v) {      // lo que cambia sin parar: el momento y la cámara
  const E = v.E, T = taller(v); if (T) { const e = T.estado(), c = T.manejo.leeCam(); return { t: 'r', ta: e.guia, s: r3(e.t), p: !!e.anda, c: [r3(c.az), r3(c.pol), r3(c.r)] }; }
  return { t: 'r', e: E.esc.id, v: E.iVar, s: r3(E.t), p: !!E.play, a: r3(innerWidth / innerHeight), c: v.manejo.pose().map(r3) };
}

export function repartePantallas(v, { sala, via, alCambiar, alRol, aps }) {
  const quien = new Map();      // conexión → qué aparato es
  let S = null, aA = '', aF = '', aR = '', tR = 0; const lista = () => S && S.cuantos() > 0 && v.E.sim;
  S = abreSala({ sala: cod(sala), via, recibe: (q, m) => { if (m.t === 'hola' && vale(m.ap)) { quien.set(q, m.ap); aA = ''; alCambiar(S.cuantos()); } else if (m.t === 'rol') alRol(m.id, m.p); else if (m.t === 'qr') alRol('qr'); }, entra: q => { alCambiar(S.cuantos()); if (v.E.sim) { S.manda(q, foto(v)); S.manda(q, ritmo(v)); } }, sale: q => { quien.delete(q); alCambiar(S.cuantos()); }, estado: x => { v.salaPantallas = x; } });
  const a = setInterval(() => { if (!lista()) return; const f = foto(v), j = JSON.stringify(f); if (j !== aF) { aF = j; S.todos(f); } }, 200);
  const b = setInterval(() => { if (!lista()) return; const r = ritmo(v), j = JSON.stringify(r), ya = performance.now(); if (j !== aR || ya - tR > 1000) { aR = j; tR = ya; S.todos(r); } }, 70);
  const c = setInterval(() => { if (!lista()) return; const l = aps(), j = JSON.stringify(l); if (j !== aA) { aA = j; S.todos({ t: 'aps', l }); } }, 300);
  return { quienes: () => [...new Map([...quien.values()].map(a => [a.id, a])).values()], di: (id, m) => { for (const [q, a] of quien) if (a.id === id) S.manda(q, m); }, reenvia: m => { if (lista() && REENVIA.has(m.t)) S.todos({ t: 'o', m }); }, cierra: () => { clearInterval(a); clearInterval(b); clearInterval(c); S.cierra(); alCambiar(0); } };
}

export function copiaPantalla(v, { sala, via, orden, estado, aps, papel }) {
  const E = v.E; let F = null, R = null, tR = 0, veces = 0, salto = true, ta = '', abriendo = false;
  const modoDe = m => (m === 'seguir' ? 'libre' : m);      // la cámara viene hecha: siguiendo a un coche, se coloca a la misma distancia de él
  function aplica() {      // solo toca lo que es distinto: se puede repetir las veces que haga falta
    const f = F; if (!f || !E.sim) return;
    if (f.perm !== v.permiso && f.perm) v.ponPermiso(f.perm);
    if (v.ESCENAS.some(e => e.id === f.esc) && (E.esc.id !== f.esc || E.iVar !== f.iv)) { v.montaEscena(f.esc, f.iv | 0); salto = true; }
    if (E.esc.id !== f.esc) return; const ids = E.sim.actores.map(a => a.d.id);
    if (f.hora !== E.hora) v.ponHora(f.hora); const q = {}; for (const k in E.tiempo) if (num(f.tiempo[k]) && Math.abs(f.tiempo[k] - E.tiempo[k]) > 0.005) q[k] = f.tiempo[k]; if (Object.keys(q).length) v.ponTiempo(q);
    if (JSON.stringify(f.ojos || null) !== JSON.stringify(E.ojosMano || null)) v.ponProblemas(f.ojos || null);
    if (JSON.stringify(f.cris) !== JSON.stringify(E.cristalMano || null)) v.ponCristal(f.cris); for (const k in f.aj) if (Math.abs(f.aj[k] - v.amb.aj[k]) > 0.005) v.ponAjuste(k, f.aj[k]);
    for (const i of ids) { const d = v.D(i), s = f.D[i]; if (s && s.length === v.CLAVES.length) v.CLAVES.forEach((k, n) => { if (k !== 'sin' && !!d[k] !== (s[n] === '1')) d[k] = s[n] === '1'; }); if ((f.al[i] || '') !== (d.alias || '')) v.ponNombre(i, f.al[i] || ''); if (Math.abs((f.de[i] || 0) - (E.desf[i] || 0)) > 0.005) orden({ t: 'desf', id: i, d: -(f.de[i] || 0) }); }
    if (E.sel !== f.sel && ids.includes(f.sel)) v.elige(f.sel); const m = modoDe(f.modo); if (E.modo !== m) { v.ponModo(m, true); salto = true; }
    if (m === 'retro' && E.espejo !== f.espejo) v.ponEspejo(f.espejo); if (CAB(m) && E.mirar !== f.mirar && f.mirar) v.ponMirar(f.mirar);
    if (!!E.espPan !== f.espPan) v.ponEspPan(f.espPan); if (!!E.pestana !== f.pest) v.ponPestana(f.pest); if (v.cuadro && !!v.cuadro.abierto !== f.cua) v.ponCuadroPan(f.cua);
    if (E.vel !== f.vel) E.vel = f.vel; if (!!(v.rayos && v.rayos.si) !== f.rx && v.traeRayos && !f.ta) v.traeRayos().then(X => X && !!X.si !== !!F.rx && X.alterna(F.rx)); if (v.comparador && v.comparador.abierto !== f.comp) v.compara(); if (document.body.classList.contains('grande') !== f.letra) v.ponLetra(f.letra);
    const T = taller(v), g = f.ta ? f.ta.g : ''; if (g && (!T || ta !== g) && !abriendo) { abriendo = true; v.traeTaller().then(X => X && X.abre(g, 0)).then(() => { ta = g; }, () => {}).finally(() => { abriendo = false; }); } else if (!g && T) { T.cierra(); ta = ''; }
  }
  setInterval(() => { if (F && (veces > 0 || E.esc.id !== F.esc || E.iVar !== F.iv)) { veces--; aplica(); } }, 350);      // al montar una escena, algunas cosas se ponen un poco después
  let antes = performance.now();
  (function sigue() {
    requestAnimationFrame(sigue); const ya = performance.now(), dt = Math.min(0.1, (ya - antes) / 1000); antes = ya; if (!R || !E.sim) return; const pasa = Math.min(1.5, (ya - tR) / 1000), T = taller(v);
    if (R.ta) { if (!T || ta !== R.ta) return; const s = T.estado(), x = R.s + (R.p ? pasa : 0); if (Math.abs(s.t - x) > (R.p ? 0.35 : 0.02)) T.ir(x); if (!!T.estado().anda !== R.p) T.alterna(); T.manejo.camara(...R.c); return; }
    if (T || E.esc.id !== R.e || E.iVar !== R.v) return; const x = Math.min(E.sim.dur, R.s + (R.p ? pasa * E.vel : 0));
    if (R.p) { if (!E.play) { E.play = true; E.parada = null; } if (Math.abs(E.t - x) > 0.3) E.t = x; else E.t += (x - E.t) * Math.min(1, dt * 3); } else if (E.play || Math.abs(E.t - x) > 0.004) v.manejo.ir(x);
    v.manejo.ponPose(R.c, salto ? 1 : 1 - Math.exp(-dt * 13), F && F.modo === 'seguir', R.a); salto = false;
  })();
  const C = entraEnSala({ sala: cod(sala), via, estado: (t, si) => { if (si) setTimeout(() => C.manda({ t: 'hola', ap: yoSoy() }), 0); estado(t, si); }, recibe: m => {
    if (m.t === 'aps' && Array.isArray(m.l)) { aps(m.l); return; } if (m.t === 'papel') { papel(m.p); return; }
    if (m.t === 'foto' && typeof m.esc === 'string' && m.D && m.tiempo && m.aj && m.de && m.al) { F = m; veces = 5; aplica(); } else if (m.t === 'r' && num(m.s) && Array.isArray(m.c) && m.c.every(num)) { R = m; tR = performance.now(); } else if (m.t === 'o' && m.m && REENVIA.has(m.m.t)) orden(m.m);
  } });
  return { manda: m => C.manda(m), cierra: () => C.cierra() };
}

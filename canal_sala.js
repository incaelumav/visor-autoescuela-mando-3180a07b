// canal_sala.js — la sala: una pantalla y muchos móviles. Es el hermano de canal.js, que solo admite un mando.
//   abreSala({ sala, via, recibe(quien, m), entra(quien), sale(quien), estado(texto, bien) })     en la pantalla
//      → { manda(quien, m), todos(m), cuantos(), caduca(quien), cierra() }
//   entraEnSala({ sala, via, recibe(m), estado(texto, dentro) })                                  en el móvil → { manda(m), dentro(), cierra() }
// via "peer": conexión directa de cada móvil con la pantalla (PeerJS solo los presenta). via "bc": entre pestañas, para probar.
import { cargaGuion, limpiaSala, pideRepetidor, PEERJS_URL, PEERJS_SRI } from './canal.js?v=12';
const ID = s => 'autoescuela-sala-' + limpiaSala(s), MAX = 45, LETRAS = 'abcdefghjkmnpqrstuvwxyz23456789';
export const codigoSala = (n = 6) => { let s = ''; const b = new Uint8Array(1); while (s.length < n) { crypto.getRandomValues(b); if (b[0] < 248) s += LETRAS[b[0] % 31]; } return s; };
const opciones = async () => { const l = await pideRepetidor(); return l ? { debug: 0, config: { iceServers: l } } : { debug: 0 }; };
const traePeer = async () => { await cargaGuion(PEERJS_URL, PEERJS_SRI); return window.Peer; };
// La misma pantalla enseña siempre la misma llave: así, al recargarse, el servidor le devuelve su código en vez de decir que está ocupado.
const llave = s => { const k = 'autoescuela.llave.' + s; let x = ''; try { x = sessionStorage.getItem(k) || ''; if (!x) sessionStorage.setItem(k, x = codigoSala(16)); } catch (e) { x = x || codigoSala(16); } return x; };
const vale = m => m && typeof m === 'object' && typeof m.t === 'string' && JSON.stringify(m).length < 4000;      // de fuera no entra nada grande ni raro

export function abreSala({ sala, via = 'peer', recibe, entra, sale, estado }) {
  const L = new Map(); let cerrada = false, peer = null, bc = null;      // quien → { manda, visto }
  const di = (t, si) => { try { estado && estado(t, si); } catch (e) { console.warn('Sala:', e); } };
  const alta = (q, manda, corta) => { if (L.has(q)) return true; if (L.size >= MAX) { try { manda({ t: 'llena' }); } catch (e) { /* nada */ } return false; } L.set(q, { manda, corta, visto: Date.now() }); entra && entra(q); return true; };
  const baja = q => { const c = L.get(q); if (!c) return; L.delete(q); try { c.corta && c.corta(); } catch (e) { /* ya cerrado */ } sale && sale(q); };
  const llega = (q, m) => { const c = L.get(q); if (!c) return; c.visto = Date.now(); try { if (vale(m) && m.t !== '_lat') recibe(q, m); } catch (e) { console.warn('Sala: mensaje no entendido', e); } };
  const vig = setInterval(() => { for (const [q, c] of L) { if (Date.now() - c.visto > 12000) baja(q); else try { c.manda({ t: '_lat' }); } catch (e) { /* se verá en el corte */ } } }, 2500);
  if (via === 'bc') {
    bc = new BroadcastChannel('autoescuela-sala-' + sala);
    bc.onmessage = e => { const d = e.data; if (!d || !d.de || d.de === 'sala') return; if (d.m && d.m.t === '_adios') { baja(d.de); return; } if (alta(d.de, m => bc.postMessage({ de: 'sala', a: d.de, m }))) llega(d.de, d.m); };
    setTimeout(() => di('Sala abierta', true), 0);
  } else {
    let t = 0, n = 0; const arranca = async () => {
      let P; try { P = await traePeer(); } catch (e) { di('Sin internet: la sala no se puede abrir', false); t = setTimeout(arranca, 5000); return; }
      if (cerrada) return; const p = peer = new P(ID(sala), { ...await opciones(), token: llave(ID(sala)) });
      p.on('open', () => { n = 0; di('Sala abierta', true); });
      p.on('connection', c => { const q = 'p' + Math.random().toString(36).slice(2, 10); c.on('open', () => { if (cerrada || !alta(q, m => { if (c.open) c.send(m); }, () => c.close())) setTimeout(() => c.close(), 500); }); c.on('data', m => llega(q, m)); c.on('close', () => baja(q)); c.on('error', () => baja(q)); });
      p.on('disconnected', () => { if (!cerrada && !p.destroyed) setTimeout(() => { try { if (p.disconnected && !p.destroyed) p.reconnect(); } catch (e) { /* se reintenta */ } }, 2500); });
      p.on('error', e => { if (cerrada || p !== peer || (e && (e.type === 'peer-unavailable' || e.type === 'webrtc'))) return; di(e && e.type === 'unavailable-id' && ++n > 3 ? 'Ese código ya está en uso: pide uno nuevo' : 'Reintentando abrir la sala…', false); if (p.destroyed || !p.open) { try { p.destroy(); } catch (x) { /* nada */ } clearTimeout(t); t = setTimeout(arranca, 3000); } });
    }; di('Abriendo la sala…', false); arranca();
  }
  const cierra = () => { if (cerrada) return; for (const c of L.values()) try { c.manda({ t: 'adios' }); } catch (e) { /* nada */ } cerrada = true; clearInterval(vig); setTimeout(() => { try { if (peer) peer.destroy(); if (bc) bc.close(); } catch (e) { /* ya */ } }, 300); L.clear(); };
  addEventListener('pagehide', () => { cierra(); try { peer && peer.destroy(); } catch (e) { /* ya */ } });
  return { manda: (q, m) => { const c = L.get(q); if (c) try { c.manda(m); } catch (e) { /* se verá en el corte */ } }, todos: m => { for (const c of L.values()) try { c.manda(m); } catch (e) { /* idem */ } }, cuantos: () => L.size, cierra,
    caduca: q => { const c = L.get(q); if (c && Date.now() - c.visto > 4000) baja(q); } };      // la conexión vieja de quien ha vuelto a entrar: si ya no dice nada, fuera, que ocupa sitio
}

export function entraEnSala({ sala, via = 'peer', recibe, estado }) {
  let dentro = false, cerrada = false, manda = () => {}, visto = Date.now(), corta = () => {};
  const di = (t, si) => { dentro = !!si; estado(t, dentro); }, llega = m => { visto = Date.now(); if (!vale(m) || m.t === '_lat') return; recibe(m); };
  let lat = 0;
  if (via === 'bc') {
    const yo = 'b' + Math.random().toString(36).slice(2, 10), bc = new BroadcastChannel('autoescuela-sala-' + sala); manda = m => bc.postMessage({ de: yo, m });
    bc.onmessage = e => { const d = e.data; if (!d || d.de !== 'sala' || d.a !== yo) return; if (!dentro) di('Dentro', true); llega(d.m); };
    di('Buscando la sala…', false); manda({ t: '_lat' }); corta = () => { manda({ t: '_adios' }); bc.close(); };
    lat = setInterval(() => { manda({ t: '_lat' }); if (dentro && Date.now() - visto > 9000) di('Se ha cortado: buscando la sala…', false); }, 2000);
  } else {
    let peer = null, con = null, tCon = 0, tPeer = 0, falla = 0, arr = false;
    const conecta = () => {
      if (cerrada || !peer || !peer.open || dentro) return; tCon = Date.now(); if (con) try { con.close(); } catch (e) { /* nada */ }
      const c = con = peer.connect(ID(sala), { reliable: true });
      c.on('open', () => { if (c !== con) return; falla = 0; visto = Date.now(); di('Dentro', true); }); c.on('data', m => { if (c === con) llega(m); });
      const fuera = () => { if (c !== con) return; con = null; if (!cerrada) di('Se ha cortado: volviendo a entrar…', false); }; c.on('close', fuera); c.on('error', fuera);
    };
    const arranca = async () => {
      if (arr || cerrada) return; arr = true; tPeer = Date.now(); let P; try { P = await traePeer(); } catch (e) { arr = false; di('Sin internet', false); return; }
      const op = await opciones(); arr = false; if (cerrada) return; const p = peer = new P(op); p.on('open', conecta);
      p.on('error', e => { if (e && e.type === 'peer-unavailable') di('No encuentro la sala. Mira que el código esté bien y que el profesor la tenga abierta.', false); });
    };
    manda = m => { if (con && con.open) try { con.send(m); } catch (e) { /* se verá en el corte */ } }; corta = () => { try { if (peer) peer.destroy(); } catch (e) { /* ya */ } };
    di('Buscando la sala…', false); arranca();
    lat = setInterval(() => {
      if (cerrada) return; const a = Date.now(); manda({ t: '_lat' });
      if (!peer || peer.destroyed) { if (a - tPeer > 4000) arranca(); return; } if (peer.disconnected && a - tPeer > 4000) { tPeer = a; try { peer.reconnect(); } catch (e) { /* se reintenta */ } }
      if (dentro && a - visto > 9000) { con = null; di('Se ha cortado: volviendo a entrar…', false); } if (!dentro && peer.open && a - tCon > 8000) { if (++falla === 3) di('No se puede entrar. Si estás con datos, prueba con la wifi del aula.', false); conecta(); }
    }, 2000);
  }
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') visto = Math.max(visto, Date.now() - 6000); });
  const cierra = () => { if (cerrada) return; cerrada = true; clearInterval(lat); corta(); }; addEventListener('pagehide', cierra); addEventListener('pageshow', e => { if (e.persisted && cerrada) location.reload(); });
  return { manda: m => manda(m), dentro: () => dentro, cierra };
}

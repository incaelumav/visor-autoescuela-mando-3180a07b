// propios_enlace.js — meter un caso propio dentro de un enlace (#caso=…) y sacarlo otra vez. Sin servidor: el caso viaja en el propio enlace.
// Va detrás de «#», que el navegador no manda a ningún sitio. Lo que llega es TEXTO DE FUERA: aquí solo se descomprime, con tope; quien lo recibe
// (abreEnlace, en propios.js) lo pasa por valida(), que rehace el caso campo a campo y tira lo que no conoce. Nunca se ejecuta nada.
// Primera letra: «z», comprimido (deflate) · «j», tal cual, para navegadores que no comprimen.
export const MAX_ENLACE = 6000, MAX_ABIERTO = 20000, MAX_QR = 1500;
const aB64 = b => { let s = ''; for (let i = 0; i < b.length; i += 4096) s += String.fromCharCode(...b.subarray(i, i + 4096)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const deB64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
// Lee por trozos y corta en cuanto se pasa del tope: un enlace pequeño no puede hincharse hasta llenar la memoria.
async function pasa(bytes, por, tope) {
  const w = por.writable.getWriter(); w.write(bytes).catch(() => {}); w.close().catch(() => {});
  const r = por.readable.getReader(), L = []; let n = 0; for (;;) { const { done, value } = await r.read(); if (done) break; n += value.length; if (n > tope) { r.cancel().catch(() => {}); throw new Error('demasiado grande'); } L.push(value); }
  const o = new Uint8Array(n); let k = 0; for (const x of L) { o.set(x, k); k += x.length; } return o;
}
export async function empaqueta(texto) {
  const b = new TextEncoder().encode(texto); if (b.length > MAX_ABIERTO) throw new Error('demasiado grande');
  if (typeof CompressionStream === 'function') try { return 'z' + aB64(await pasa(b, new CompressionStream('deflate-raw'), MAX_ABIERTO * 2)); } catch (e) { /* no sabe: va tal cual */ }
  return 'j' + aB64(b);
}
export async function desempaqueta(s) {
  if (typeof s !== 'string' || s.length < 2 || s.length > MAX_ENLACE || !/^[zj][A-Za-z0-9_-]+$/.test(s)) throw new Error('no es un caso');
  let b = deB64(s.slice(1)); if (s[0] === 'z') { if (typeof DecompressionStream !== 'function') throw new Error('navegador antiguo'); b = await pasa(b, new DecompressionStream('deflate-raw'), MAX_ABIERTO); }
  if (b.length > MAX_ABIERTO) throw new Error('demasiado grande'); return new TextDecoder('utf-8', { fatal: true }).decode(b);
}

// hundir.js — ¿se hunden en el suelo los edificios que tapan la vista? Lo leen ciudad.js y app.js (en los dos, con el mismo ?v=).
//   hundeCasas(real)          real: la escena es un sitio de verdad (Dénia, Gandia…). Allí, de entrada, los edificios se quedan siempre en su sitio;
//                             en las demás escenas, de entrada, se hunden. Son dos ajustes aparte: cambiar uno no toca el otro. Se recuerdan.
//   ponHundeCasas(si, real)
const CLAVE = 'autoescuela-hundir', Q = { real: false, resto: true };
try { const g = JSON.parse(localStorage.getItem(CLAVE)); for (const k in Q) if (g && typeof g[k] === 'boolean') Q[k] = g[k]; } catch (e) { /* sin almacén */ }
export const hundeCasas = real => Q[real ? 'real' : 'resto'];
export function ponHundeCasas(si, real) { Q[real ? 'real' : 'resto'] = !!si; try { localStorage.setItem(CLAVE, JSON.stringify(Q)); } catch (e) { /* sin almacén */ } }

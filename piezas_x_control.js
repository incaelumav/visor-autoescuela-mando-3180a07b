// piezas_x_control.js — lo que se ve en escenas_x_control.js y no estaba en las demás piezas. Lo llama piezas_nuevas.js. No importa three: se le pasa.
export const hay = (sim, esc, v) => false;      // true si esta escena usa alguna pieza de aquí
export function monta(sim, esc, v, THREE, grupo, VEH, cuando) { return { ponTiempo(t) {}, libera() {} }; }

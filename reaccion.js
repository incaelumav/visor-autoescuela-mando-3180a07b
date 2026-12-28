// reaccion.js — lo que se hace al quedarse parado por una avería, siempre en el mismo orden: V-16 sin bajar, chaleco dentro, salir por la derecha y esperar lejos de los coches. Lo usan escenas_averias.js y escenas_x_testigos.js. Sin three.js.
//   PERSONA({ tras: 'A:apaga', valla: true, modelo, color, antes: [pasos] })      la persona, para «actuan»        ACOMP({ … })   quien va a su lado: sale el primero y espera más lejos
//   PASOS('A:apaga', { valla: true })      las marcas del plan del coche, a la vez que la persona: pone (la V-16), viste, sale, barrera (solo con valla) y llama
// PENDIENTE DE REVISAR POR UN PROFESOR DE AUTOESCUELA.
const marca = (tras, mas, suceso) => ({ cuando: { tras, mas }, haz: 'luces', que: null, suceso });
const lejos = valla => (valla ? [{ haz: 'anda', a: [{ p: [-2.6, 1.75] }], vel: 4.6 }, { haz: 'salta', a: { p: [-2.7, 3.25] }, dur: 2.4, como: 'salta' }, { haz: 'anda', a: [{ p: [-9, 3.7] }], vel: 5 }] : [{ haz: 'anda', a: [{ p: [-2.4, 1.9] }, { p: [-4.5, 2.7] }, { p: [-9, 3.4] }], vel: 4.8, como: 'lejos' }]);
export const PERSONA = ({ tras, valla, antes = [], modelo = 'adulto1', color = 0x2f4f8f, tel = 30, por = 'cop' }) => ({ id: 'P', de: 'A', modelo, color, guion: [...antes,
  { haz: 'v16', tras, mas: 0.4, dur: 3.2, como: 'v16' }, { haz: 'chaleco', dur: 3.2, como: 'chaleco' }, { haz: 'mira', giro: -70, dur: 0.7 }, { haz: 'abre', puerta: por, como: 'abre', dur: 0.8 }, { haz: 'baja', puerta: por, dur: 2.7, como: 'baja' }, { haz: 'cierra', puerta: por }, ...lejos(valla), { haz: 'gira', hacia: { p: [2, -1] } }, { haz: 'telefono', dur: tel, como: 'llama' }] });
export const PASOS = (tras, { valla } = {}) => [marca(tras, 2.7, 'pone'), marca(tras, 3.7, 'viste'), marca(tras, 8.6, 'sale'), ...(valla ? [marca(tras, 16.8, 'barrera'), marca(tras, 25, 'llama')] : [marca(tras, 14.6, 'lejos'), marca(tras, 22.4, 'llama')])];
// lo que se lee en esos momentos (se puede cambiar suelto)
export const DICE = valla => ({ 'A:pone': 'La V-16, sin salir: ventanilla, brazo fuera y al techo.', 'A:viste': 'El chaleco, también dentro.', 'A:sale': 'Se baja por la derecha, lejos de los coches.', ...(valla ? { 'A:barrera': 'Y se pasa al otro lado de la barrera.' } : { 'A:lejos': 'Y se aparta del arcén, por detrás del coche.' }) });
// la mirada al cuadro cuando se enciende la luz: desde dentro, la cámara baja con los ojos
export const CUADRO = (t, x = {}) => ({ haz: 'mira', t, giro: 3, alto: -34, dur: 1.5, cam: false, como: 've', ...x });

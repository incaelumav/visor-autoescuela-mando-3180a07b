// escenas_abierto.js — «Mundo abierto»: un barrio entero para conducir (mundo_abierto.js, lugar_manzana.js). La escena solo sirve de puerta: al abrirla se empieza a conducir.
// PENDIENTE DE REVISAR POR UN PROFESOR DE AUTOESCUELA.
export const GRUPOS_ABIERTO = [{ id: 'abierto', nombre: 'Mundo abierto' }];
const coche = (id, nombre, color, modelo, x0, y0, x1, y1, vel, x = {}) => ({ id, nombre, tipo: 'turismo', color, modelo, vel, ruta: { via: [[x0, y0], [(x0 + x1) / 2, (y0 + y1) / 2], [x1, y1]], entra: x1 > x0 ? 2 : 0, sale: x1 > x0 ? 0 : 2, gira: 'recto', linea: [x1 - Math.sign(x1 - x0) * 2, y1], zona: [[x0 + (x1 - x0) * 0.4, y0], [x0 + (x1 - x0) * 0.6, y0]] }, ...x });
export const ESCENAS_ABIERTO = [
  { id: 'LM-01', grupo: 'abierto', abierto: true, corto: 'La manzana: conduce tú', titulo: 'La manzana: conduce por el barrio y ve resolviendo lo que pase', yo: 'A', dur: 12, lado: 'T', urbana: true, limite: 30, sinZonas: true,
    norma: 'RGC arts. 50 (30 km/h en calles de un carril por sentido), 56, 57, 65, 69, 85 y 109', fuente: 'Norma',
    cruce: { forma: 'cruz', carriles: 1, lugar: 'manzana', propia: true },
    variantes: [{ n: 'Pulsa «Conducir aquí»', ok: true, actores: [coche('A', 'A (tú)', 0x2f6fde, 'peugeot_308', -24, -1.75, 27, -1.75, 24), coche('B', 'B', 0xd6453a, 'megane2', 26, 1.75, -26, 1.75, 26)], textos: { 0.2: 'Aquí conduces tú: doce cruces unidos, con glorieta, semáforos, stops y cedas.', fin: 'Pulsa «Conducir aquí» para volver a coger el coche.' } }] },
];

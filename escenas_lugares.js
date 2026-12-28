// escenas_lugares.js — «Lugares reales» (LR-01…): casos que pasan en un cruce de verdad, con la calle parecida (lugares.js).
// Fichas en Autoescuela\Lugares reales. PENDIENTE DE CONFIRMAR EN LA CALLE Y DE REVISAR POR UN PROFESOR DE AUTOESCUELA.
const AZUL = 0x2f6fde, ROJO = 0xd6453a, VERDE = 0x3aa655, GRIS = 0x8a8f98, BLANCO = 0xe9e9ee, OSCURO = 0x22242a, OESTE = 2, SUR = 3, v = n => ({ recta: n, giro: 20 });
export const GRUPOS_LUGARES = [{ id: 'lugares', nombre: 'Lugares reales' }];
const A = x => ({ id: 'A', nombre: 'A (tú)', tipo: 'turismo', modelo: 'peugeot_308', color: AZUL, ...x }), C = x => ({ id: 'C', nombre: 'C', tipo: 'turismo', modelo: 'megane2', color: ROJO, ...x });
const P = (tipo, color, brazo, a, b, giro, sentido = 'llega') => ({ nombre: tipo === 'moto' ? 'Moto aparcada' : 'Coche aparcado', tipo, color, ...(tipo === 'moto' ? { sinConductor: true } : {}), ruta: { fijo: { brazo, a, b, sentido, giro } } });
// aparcados, como en las capturas: en línea en Patricio Ferrándiz, motos junto al banco, en batería junto a la autoescuela y en línea pasado el hotel
const fila = [[17.8, BLANCO], [23.6, GRIS], [29.4, OSCURO], [35.2, GRIS]].map(([a, c]) => P('turismo', c, OESTE, a, 2.72)).concat([[34, BLANCO], [40, GRIS]].map(([a, c]) => P('turismo', c, OESTE, a, -2.72)), [18, 19.3, 20.6, 21.9, 23.2, 24.5].map((a, i) => P('moto', i % 3 ? OSCURO : ROJO, OESTE, a, -2.9, 82)),
  [[19.6, GRIS], [22.4, OSCURO], [25.2, BLANCO], [28, GRIS], [30.8, BLANCO], [33.6, OSCURO]].map(([a, c]) => P('turismo', c, SUR, a, -6.75, 97)), [[19, BLANCO], [25, GRIS], [31, ROJO]].map(([a, c]) => P('turismo', c, 0, a, -5.5, 0, 'sale'))).map((x, i) => ({ id: 'K' + (i + 1), ...x }));
export const ESCENAS_LUGARES = [
  { id: 'LR-01', grupo: 'lugares', corto: 'Dénia: en dirección contraria', titulo: 'Dénia, Patricio Ferrándiz con Pintor Llorens: a la izquierda está prohibido', yo: 'A', dur: 30, lado: 'T', golpe: 'Choque de frente', urbana: true,
    cruce: { forma: 'T', falta: 1, carriles: 1, soloLlega: [OESTE], senal: ['', '', '', 'stop'], pasos: true, flechas: false, lugar: 'denia_patricio' },
    norma: 'RGC arts. 132.1, 151.2 y 152; señales R-2 y R-101', fuente: 'Norma; caso contado por Jonathan',
    variantes: [
      { n: 'Bien: ve las señales y gira a la derecha', ok: true,
        actores: [A({ dLin: 34, vel: v(28), ruta: { entra: SUR, gira: 'der' }, avisos: [{ t: 2.4, suceso: 'mira' }] }), C({ dLin: 58, vel: v(28), ruta: { entra: OESTE, bEnt: 0 } }), ...fila],
        textos: { inicio: 'A sale de Pintor Llorens. Quiere ir hacia el centro, que queda a la izquierda.', 'A:mira': 'Dos discos rojos con una barra blanca, uno en cada acera: por la izquierda no se entra.', 'A:para': 'Stop. Se para y deja pasar a quien viene por Patricio Ferrándiz.', 'A:gira': 'Gira a la derecha, el único lado permitido.', fin: 'Esa calle solo se usa para llegar a la esquina. Para ir al centro hay que dar la vuelta por otra.' } },
      { n: 'Mal: gira a la izquierda, en contra', ok: false, espera: 'choque',
        actores: [A({ dLin: 26, vel: v(28), atento: false, cede: false, ignora: ['C'], ruta: { entra: SUR, gira: 'izq' }, avisos: [{ t: 2, suceso: 'mira' }] }), C({ dLin: 160, vel: v(28), atento: false, cede: false, ruta: { entra: OESTE, bEnt: 0 } }), ...fila],
        textos: { inicio: 'La misma salida. A va con prisa y conoce el pueblo solo de paso.', 'A:mira': 'Mira si viene alguien. No mira las señales.', 'A:gira': 'Gira a la izquierda. Los coches aparcados están de cara: era la última pista.', choque: 'Por ahí solo se viene de frente.', fin: 'Pasa mucho en esta esquina. Antes de girar, busca las señales a los dos lados de la calle en la que entras.' } } ] },
];
export const PREGUNTAS_LUGARES = {
  'LR-01': { p: 'Sales de esta calle y quieres ir a la izquierda. ¿Qué haces?', op: [['Girar a la derecha: a la izquierda está prohibido', 0], ['Girar a la izquierda si no viene nadie', 1], ['Girar a la izquierda pegado a la derecha', 1]], para: 2.6, porque: 'Las dos señales de entrada prohibida están en la boca de la calle. Que no venga nadie en ese momento no la convierte en doble sentido.' },
};

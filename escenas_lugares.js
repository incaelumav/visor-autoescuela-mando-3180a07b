// escenas_lugares.js — «Lugares reales» (LR-01…): casos que pasan en un cruce de verdad, con la calle parecida (lugares.js).
// Fichas en Autoescuela\Lugares reales. PENDIENTE DE CONFIRMAR EN LA CALLE Y DE REVISAR POR UN PROFESOR DE AUTOESCUELA.
const AZUL = 0x2f6fde, ROJO = 0xd6453a, VERDE = 0x3aa655, GRIS = 0x8a8f98, BLANCO = 0xe9e9ee, OSCURO = 0x22242a, OESTE = 2, SUR = 3, v = n => ({ recta: n, giro: 20 });
export const GRUPOS_LUGARES = [{ id: 'lugares', nombre: 'Lugares reales' }];
const A = x => ({ id: 'A', nombre: 'A (tú)', tipo: 'turismo', modelo: 'peugeot_308', color: AZUL, ...x }), C = x => ({ id: 'C', nombre: 'C', tipo: 'turismo', modelo: 'megane2', color: ROJO, ...x });
const P = (tipo, color, brazo, a, b, giro, sentido = 'llega') => ({ nombre: tipo === 'moto' ? 'Moto aparcada' : 'Coche aparcado', tipo, color, ...(tipo === 'moto' ? { sinConductor: true } : {}), ruta: { fijo: { brazo, a, b, sentido, giro } } });
// aparcados, como en las capturas: en línea en Patricio Ferrándiz, motos junto al banco, en batería junto a la autoescuela y en línea pasado el hotel
const fila = [[17.8, BLANCO], [23.6, GRIS], [29.4, OSCURO], [35.2, GRIS]].map(([a, c]) => P('turismo', c, OESTE, a, 2.72)).concat([[34, BLANCO], [40, GRIS]].map(([a, c]) => P('turismo', c, OESTE, a, -2.72)), [18, 19.3, 20.6, 21.9, 23.2, 24.5].map((a, i) => P('moto', i % 3 ? OSCURO : ROJO, OESTE, a, -2.9, 82)),
  [[19.6, GRIS], [22.4, OSCURO], [25.2, BLANCO], [28, GRIS], [30.8, BLANCO], [33.6, OSCURO]].map(([a, c]) => P('turismo', c, SUR, a, -6.75, 97)), [[19, BLANCO], [25, GRIS], [31, ROJO]].map(([a, c]) => P('turismo', c, 0, a, -5.5, 0, 'sale'))).map((x, i) => ({ id: 'K' + (i + 1), ...x }));
// plaça Jaume I: aparcados en arco junto al parque, en batería al otro lado y en línea en el paseo del Saladar
const q = (x, y, rumbo, color) => ({ nombre: 'Coche aparcado', tipo: 'turismo', color, ruta: { fijo: { x, y, rumbo } } });
const arco = [[-26.6, -18.6, 48, GRIS], [-22.7, -13.9, 53, BLANCO], [-19.8, -8.6, 67, OSCURO], [-18, -2.8, 82, GRIS], [-17.6, 3.2, 92, BLANCO], [-18.4, 9.2, 103, OSCURO], [-20.6, 14.8, 117, GRIS], [-23.8, 20, 125, ROJO], [-13.4, 24.2, 218, BLANCO], [-15, 26.4, 218, GRIS], [-16.6, 28.6, 218, OSCURO], [17.4, 23.8, 215, OSCURO], [22.6, 27.4, 215, GRIS], [28, 31.2, 215, BLANCO], [27, 14.6, 34, OSCURO], [32, 18, 34, BLANCO]].map((a, i) => ({ id: 'K' + (i + 1), ...q(...a) }));
// recorridos por el trazado real (lugar_plantas.js)
const SALE_MARINES = { via: [[-84.5, -125], [-38.6, -60], [-20.6, -33.4], [-12.8, -22.4], [-9.4, -16.6], [-6, -9.6], [-3.6, -5.6], [-1.9, -1.8], [-1.2, 2.4], [-1.6, 7], [-2.8, 11.4], [-6, 15.8], [-11.6, 19.6], [-20, 23.1], [-30, 26.1], [-40, 29.1], [-95, 45.4], [-150, 63]], entra: SUR, sale: OESTE, gira: 'izq', linea: [-4.8, -7.2], zona: [[-2, 9], [-13, 20]], avisa: [[-30, [-13, 20], 'izq']] };
const CARRETERA = { via: [[-190, 72], [-95, 41.6], [-40, 25.3], [-30, 22.3], [-20, 19.3], [-8, 15.8], [0, 13.3], [10, 10.3], [20, 7.5], [40, 2.5], [95, -11.4], [190, -35]], entra: OESTE, sale: 0, linea: [-16, 18.1], zona: [[-12, 17], [6, 11.5]] };
const CHABAS = { via: [[118, -57], [70, -34.5], [46, -23.9], [34.6, -19.1], [22.3, -13.9], [9, -7.4], [0, -1.2], [-6, 3.2], [-10, 8], [-13.6, 15], [-19, 23.6], [-27, 34.6], [-37, 48], [-60, 78]], entra: 0, sale: 1, gira: 'der', linea: [-4.8, 2.4], zona: [[-5.4, 2.8], [-18, 22]], avisa: [[-25, [-12, 12], 'der']] };
const PLAZA = { via: [[-110, -31], [-75, -34.4], [-60, -35], [-45, -35], [-32, -31.8], [-23, -26], [-16.2, -18.6], [-12.2, -10.6], [-10.9, -3], [-10.9, 4.4], [-13.2, 13], [-18, 21.6], [-25.6, 32], [-34.6, 44], [-58, 75]], entra: SUR, sale: 1, linea: [-11.2, -6], zona: [[-10.9, -2], [-18, 22]] };
// Plaza París: de Germans Maristes a la calle Montgó (norte), dando la vuelta al anillo; y quien ya circula, de Montgó (norte) al mismo anillo. Ejes de OpenStreetMap, corridos al carril de fuera
const corre = (l, d) => l.map((p, i) => { const a = l[Math.max(0, i - 1)], b = l[Math.min(l.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]); return [p[0] + (b[1] - a[1]) / L * d, p[1] - (b[0] - a[0]) / L * d]; }), enP = l => l.map(T), trozo = (a, b) => corre(ANILLO.concat(ANILLO, ANILLO).slice(a, b), 1.9);
const VUELTA = { via: enP([[-152, -4], [-127, 2.6], [-110, 10.6], [-96, 19.4], [-82, 25.6], [-74, 24.8], [-66, 20], [-61.2, 15.4], [-56, 7.8], [-53, 1], ...trozo(41, 46), ...trozo(46, 72), [-4, 52.6], [-3.4, 60], [-5.4, 74], [-14.6, 101.7], [-28, 138]]), entra: 3, sale: 1, gira: 'recto', linea: T([-57.6, 10]), zona: [T([-54, 1.6]), T([-41, -18])], avisa: [[-24, T([-46, -11]), 'izq'], [T([33, 25]), T([-4, 56]), 'der']] };
const ANTES = { via: enP([[-34, 138], [-18.6, 101.7], [-9, 76], [-8.8, 64], [-9.2, 57.4], [-12.4, 52], ...trozo(74, 91), ...trozo(91, 113), [37.6, 40.8], [46, 46.6], [82, 71.8]]), entra: 0, sale: 1, gira: 'recto', linea: T([-9.6, 66]), zona: [T([-51.8, 6]), T([-41, -18])] };
import { ANILLO, T } from './plaza_paris_datos.js?v=5b26c4c451';
import { ESCENAS_GANDIA, PREGUNTAS_GANDIA } from './escenas_gandia.js?v=5b26c4c451';
export const ESCENAS_LUGARES = [
  { id: 'LR-01', grupo: 'lugares', geo: { lat: 38.840083, lon: 0.111192, rumbo: 35, corto: 'Patricio Ferrándiz' }, corto: 'Dénia: en dirección contraria', titulo: 'Dénia, Patricio Ferrándiz con Pintor Llorens: a la izquierda está prohibido', yo: 'A', dur: 30, lado: 'T', golpe: 'Choque de frente', urbana: true,
    cruce: { forma: 'T', falta: 1, carriles: 1, soloLlega: [OESTE], senal: ['', '', '', 'stop'], pasos: true, flechas: false, lugar: 'denia_patricio' },
    norma: 'RGC arts. 132.1, 145.2.a y 145.2.b; señales R-2 y R-101', fuente: 'Norma; caso contado por Jonathan',
    variantes: [
      { n: 'Bien: ve las señales y gira a la derecha', ok: true,
        actores: [A({ dLin: 34, vel: v(28), ruta: { entra: SUR, gira: 'der' }, avisos: [{ t: 2.4, suceso: 'mira' }] }), C({ dLin: 58, vel: v(28), ruta: { entra: OESTE, bEnt: 0 } }), ...fila],
        textos: { inicio: 'A sale de Pintor Llorens. Quiere ir hacia el centro, que queda a la izquierda.', 'A:mira': 'Dos discos rojos con una barra blanca, uno en cada acera: por la izquierda no se entra.', 'A:para': 'Stop. Se para y deja pasar a quien viene por Patricio Ferrándiz.', 'A:gira': 'Gira a la derecha, el único lado permitido.', fin: 'Esa calle solo se usa para llegar a la esquina. Para ir al centro hay que dar la vuelta por otra.' } },
      { n: 'Mal: gira a la izquierda, en contra', ok: false, espera: 'choque',
        actores: [A({ dLin: 26, vel: v(28), atento: false, cede: false, ignora: ['C'], ruta: { entra: SUR, gira: 'izq' }, avisos: [{ t: 2, suceso: 'mira' }] }), C({ dLin: 160, vel: v(28), atento: false, cede: false, ruta: { entra: OESTE, bEnt: 0 } }), ...fila],
        textos: { inicio: 'La misma salida. A va con prisa y conoce el pueblo solo de paso.', 'A:mira': 'Mira si viene alguien. No mira las señales.', 'A:gira': 'Gira a la izquierda. Los coches aparcados están de cara: era la última pista.', choque: 'Por ahí solo se viene de frente.', fin: 'Pasa mucho en esta esquina. Antes de girar, busca las señales a los dos lados de la calle en la que entras.' } } ] },
  { id: 'LR-02', grupo: 'lugares', geo: { lat: 38.847548, lon: 0.101509, rumbo: 0, corto: 'Les Marines' }, corto: 'Dénia: el stop de Les Marines', titulo: 'Dénia, salida a la carretera de les Marines (CV-730): stop antes de la isleta', yo: 'A', dur: 30, lado: 'T', golpe: 'Choque lateral', urbana: true,
    cruce: { forma: 'T', falta: 1, carriles: 1, senal: ['', '', '', 'stop'], flechas: false, lugar: 'denia_marines', propia: true },
    norma: 'RGC art. 145.2.a; señal R-2 y línea de detención', fuente: 'Norma; lugar pedido por Jonathan',
    variantes: [
      { n: 'Bien: para en la línea y cede', ok: true,
        actores: [A({ dLin: 34, vel: v(35), ruta: SALE_MARINES, avisos: [{ t: 2.2, suceso: 'mira' }] }), C({ dLin: 82, vel: v(45), ruta: CARRETERA })],
        textos: { inicio: 'A quiere salir a la carretera y girar a la izquierda.', 'A:mira': 'Stop en la acera y línea gruesa antes del paso de peatones.', 'A:para': 'Se para en la línea y deja pasar a quien va por la carretera.', 'A:arranca': 'Pasa junto a la isleta y sale a la carretera.', fin: 'La línea de detención está antes de la isleta. Ahí se para siempre, venga o no venga alguien.' } },
      { n: 'Mal: no hace el stop', ok: false, espera: 'choque',
        actores: [A({ dLin: 34, vel: v(35), stop: false, modera: false, atento: false, cede: false, ignora: ['C'], ruta: SALE_MARINES, avisos: [{ t: 2.2, suceso: 'mira' }] }), C({ dLin: 74, vel: v(45), atento: false, cede: false, ruta: CARRETERA })],
        textos: { inicio: 'La misma salida.', 'A:mira': 'Ve la carretera lejos, detrás de la isleta, y no para en la línea.', choque: 'El de la carretera tenía preferencia.', fin: 'Que la carretera quede unos metros más allá no quita el stop: se para en la línea.' } } ] },
  { id: 'LR-03', grupo: 'lugares', geo: { lat: 38.83534, lon: 0.103747, rumbo: 0, corto: 'Plaça Jaume I' }, corto: 'Dénia: entrar en Jaume I', titulo: 'Dénia, plaça Jaume I desde Juan Chabás: ceda el paso al entrar', yo: 'A', dur: 30, lado: 'T', golpe: 'Choque lateral', urbana: true,
    cruce: { forma: 'T', falta: 2, carriles: 1, senal: ['ceda', '', '', ''], flechas: false, lugar: 'denia_jaume', propia: true },
    norma: 'RGC arts. 56 y 145.2.a; señal R-1 pintada en la calzada', fuente: 'Norma; lugar pedido por Jonathan',
    variantes: [
      { n: 'Bien: cede a quien ya va por la plaza', ok: true,
        actores: [A({ dLin: 36, vel: v(28), ruta: CHABAS, avisos: [{ t: 2.4, suceso: 'mira' }] }), C({ dLin: 44, vel: v(30), ruta: PLAZA }), ...arco],
        textos: { inicio: 'A llega por Juan Chabás y entra en la plaza.', 'A:mira': 'Triángulo pintado y línea de trazos: ceda el paso.', 'A:cede': 'Mira a la izquierda y deja pasar a quien viene por la plaza.', 'A:arranca': 'Hueco libre: entra.', fin: 'Quien ya circula por la plaza pasa primero.' } },
      { n: 'Mal: entra sin ceder', ok: false, espera: 'choque',
        actores: [A({ dLin: 36, vel: v(30), modera: false, atento: false, cede: false, ignora: ['C'], ruta: CHABAS, avisos: [{ t: 2.4, suceso: 'mira' }] }), C({ dLin: 30, vel: v(30), atento: false, cede: false, ruta: PLAZA }), ...arco],
        textos: { inicio: 'La misma entrada.', 'A:mira': 'La marca del suelo está gastada y a la sombra. No la ve.', choque: 'El de la plaza venía por la izquierda y tenía preferencia.', fin: 'Aquí el aviso está en el suelo. Al llegar a la plaza, afloja y mira a la izquierda.' } } ] },
  { id: 'LR-07', grupo: 'lugares', plaza: true, sinZonas: true, geo: { lat: 38.83549, lon: 0.103001, rumbo: 0, corto: 'Plaza París' }, corto: 'Dénia: Plaza París entera', titulo: 'Dénia, Plaza París: entrar por Germans Maristes y dar la vuelta', yo: 'A', dur: 56, durMin: 46, lado: 'T', urbana: true,
    cruce: { forma: 'T', falta: 2, carriles: 1, senal: ['ceda', '', '', ''], flechas: false, lugar: 'denia_jaume', propia: true },
    norma: 'RGC arts. 56 y 145.2.a; sentido único de la plaza (R-402)', fuente: 'Norma; lugar pedido por Jonathan',
    variantes: [{ n: 'Dar la vuelta a la plaza', ok: true,
      actores: [A({ dLin: 78, vel: v(28), ruta: VUELTA }), C({ dLin: 6, vel: v(28), ruta: ANTES }), ...arco],
      textos: { inicio: 'A llega por Germans Maristes. La plaza se recorre siempre en el mismo sentido.', 'A:cede': 'Triángulo y trazos en el suelo: deja pasar a quien ya va por la plaza.', 'A:arranca': 'Hueco libre: entra y sigue la curva.', fin: 'Fachadas, jardín, pasos y salidas están en su sitio. Usa los botones de la plaza para ver la foto real.' } }] },
  ...ESCENAS_GANDIA,
];
export const PREGUNTAS_LUGARES = {
  ...PREGUNTAS_GANDIA,
  'LR-02': { p: 'La carretera queda aún a unos metros, detrás de la isleta. ¿Dónde te paras?', op: [['En la línea gruesa, antes del paso de peatones', 0], ['Solo al borde de la carretera, si viene alguien', 1], ['No hace falta parar si se ve despejado', 1]], para: 2.8, porque: 'El stop obliga a detenerse ante la línea de detención, aunque no venga nadie, y a ceder a quien circula por la carretera.' },
  'LR-03': { p: 'Vas a entrar en la plaza y viene un coche por ella. ¿Quién pasa?', op: [['El que ya va por la plaza', 0], ['Tú, porque entras por su derecha', 1], ['El primero que llegue', 1]], para: 2.8, porque: 'El triángulo y la línea de trazos del suelo son un ceda el paso: pasa primero quien circula por la plaza.' },
  'LR-01': { p: 'Sales de esta calle y quieres ir a la izquierda. ¿Qué haces?', op: [['Girar a la derecha: a la izquierda está prohibido', 0], ['Girar a la izquierda si no viene nadie', 1], ['Girar a la izquierda pegado a la derecha', 1]], para: 2.6, porque: 'Las dos señales de entrada prohibida están en la boca de la calle. Que no venga nadie en ese momento no la convierte en doble sentido.' },
};

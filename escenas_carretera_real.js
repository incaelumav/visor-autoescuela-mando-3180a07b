// escenas_carretera_real.js — «Accidentes reales: carretera»: doce situaciones sacadas de cómo ocurren de verdad los accidentes en carretera y autovía (esc.via; el motor
// es tramos.js y lo que no estaba dibujado, piezas_carretera_real.js, campo «real»). Escenas genéricas: ninguna copia un accidente concreto.
// Los datos, los enlaces y los artículos están en CASOS_carretera.md. Las distancias están acortadas para que la maniobra quepa en la imagen.
// PENDIENTE DE REVISAR POR UN PROFESOR DE AUTOESCUELA.
const AZUL = 0x2f6fde, ROJO = 0xd6453a, VERDE = 0x3aa655, GRIS = 0x8a8f98, NARANJA = 0xe08a1e, BLANCO = 0xe9e9ee;
const A = x => ({ id: 'A', nombre: 'A (tú)', tipo: 'turismo', color: AZUL, faros: 'cruce', ...x });
const B = x => ({ id: 'B', nombre: 'B', tipo: 'turismo', color: ROJO, faros: 'cruce', ...x });
const C = x => ({ id: 'C', nombre: 'C', tipo: 'turismo', color: VERDE, faros: 'cruce', ...x });
const D = x => ({ id: 'D', nombre: 'D', tipo: 'turismo', color: NARANJA, faros: 'cruce', ...x });
const K = x => ({ id: 'K', nombre: 'Camión', tipo: 'camion', color: BLANCO, faros: 'cruce', ...x });
const marca = (cuando, suceso) => ({ cuando, haz: 'luces', que: null, suceso });
const emerg = (cuando, suceso) => ({ cuando, haz: 'luces', que: 'emerg', suceso });
const AUT = { clase: 'autovia', vmax: 120, vista: 240, encuadre: 70 };
const CONV = { clase: 'convencional', vmax: 90, vista: 190, encuadre: 55 };
const NC = 'Norma y consejo de la DGT';

// RC-02: el ramal de salida y sus dos señales de dirección prohibida, de cara a quien quiere entrar por él
const RAMAL = { ...AUT, vista: 180, deceleracion: { u0: -150, u1: -40, ramal: 300 }, senales: [{ tipo: 'R-101', u: 96, s: -1, lat: -14.4 }, { tipo: 'R-101', u: 96, s: -1, lat: -22.1 }] };
// RC-09: curva a la derecha con un desmonte de roca que tapa lo que hay detrás
const ROCA = { ...CONV, vista: 170, firme: 'mojado', curva: { u0: -60, u1: 60, radio: 120, lado: 'der', vision: 60 }, linea: [[-90, 'discontinua'], [-60, 'preaviso'], [90, 'continua'], [1e9, 'discontinua']], senales: [{ tipo: 'P-26', u: -132, s: 1 }], sinPlantas: [[-85, 95, -36, -5]], obstaculos: [{ tipo: 'roca', id: 'roca1', u: 40, lat: -2.7, largo: 1.1, ancho: 1.0 }, { tipo: 'roca', id: 'roca2', u: 42.6, lat: -1.3, largo: 0.8, ancho: 0.8 }, { tipo: 'roca', id: 'roca3', u: 44.4, lat: -3.4, largo: 0.7, ancho: 0.7 }] };
// RC-11: dos coches parados bajo el puente, en el arcén
const BAJO = [{ id: 'C', nombre: 'C', tipo: 'turismo', color: VERDE, u: 24.5, carril: 'arcen', orilla: 0.55, parado: true, averiado: true, luz: 'emerg' }, { id: 'D', nombre: 'D', tipo: 'turismo', color: NARANJA, u: 17, carril: 'arcen', orilla: 0.5, parado: true, averiado: true, luz: 'emerg' }];

export const GRUPOS_CARRETERA_REAL = [{ id: 'carretera', nombre: 'Accidentes típicos: carretera' }];
export const ESCENAS_CARRETERA_REAL = [
  {
    id: 'RC-01', grupo: 'carretera', corto: 'Uno en sentido contrario', titulo: 'Autovía: viene un coche en sentido contrario', via: { ...AUT }, yo: 'A', dur: 22, lado: 'T',
    norma: 'RGC arts. 29.1, 29.2, 31 y 46.1', fuente: NC,
    vial: [{ que: 'panel', u: -128, paginas: [{ luz: ['peligro'], texto: ['VEHÍCULO EN', 'SENTIDO', 'CONTRARIO'] }, { luz: ['limite:80'], texto: ['REDUZCA', 'CARRIL', 'DERECHO'] }] }],
    variantes: [
      { n: 'Bien: a la derecha y despacio', ok: true, cola: 4,
        actores: [A({ u: -205, v: 112, vel: 112, plan: [{ cuando: { t: 1.3 }, haz: 'vel', v: 78, suceso: 'panel' }, marca({ cerca: ['B', 150] }, 'loVe'), marca({ pasa: 'B' }, 'pasado')] }), K({ u: -120, v: 82, vel: 80 }), B({ sentido: -1, u: 330, der: -4.25, v: 105, vel: 100 })],
        textos: { inicio: 'Vas a adelantar al camión. El panel avisa: un vehículo en sentido contrario.', 'A:panel': 'No adelantas. Te quedas en el carril derecho y bajas la velocidad.', 'A:loVe': 'Ahí viene, y por tu carril izquierdo: él cree que va por su derecha.', 'A:pasado': 'Ha pasado por el carril que has dejado libre.', fin: 'Carril derecho, sin frenazos y, si hay una salida cerca, la tomas. Cuando puedas, 112: carretera, kilómetro y sentido.' } },
      { n: 'Mal: adelanta de todas formas', ok: false, espera: 'choque',
        actores: [A({ u: -190, v: 112, vel: 112, reac: 1, plan: [marca({ t: 1.2 }, 'niCaso'), { cuando: { t: 1.6 }, haz: 'adelanta', a: 'K', mira: false, desiste: false }] }), K({ u: -120, v: 82, vel: 80 }), B({ sentido: -1, u: 292, der: -4.25, v: 105, vel: 100, reac: 1.2 })],
        textos: { inicio: 'Vas a adelantar al camión. El panel avisa: un vehículo en sentido contrario.', 'A:niCaso': 'Lees el aviso y piensas que estará lejos.', 'A:saleAdelantar': 'Sales al izquierdo, que es justo por donde viene.', 'A:deFrente': 'Lo tienes de frente y el camión te cierra la derecha.', choque: 'Los dos frenan, pero no hay metros.', fin: 'Entre los dos se acercan a más de 50 metros por segundo. Con ese aviso, el carril izquierdo no se usa ni para adelantar.' } },
    ],
  },
  {
    id: 'RC-02', grupo: 'carretera', corto: 'Entrar por la salida', titulo: 'Entrar en la autovía por el ramal de salida', via: RAMAL, yo: 'A', dur: 24, lado: 'T',
    norma: 'RGC arts. 29.2, 78.1, 80.3 y 130; señal R-101', fuente: 'Norma y DGT',
    variantes: [
      { n: 'Bien: ve las dos señales', ok: true, cola: 4.5,
        actores: [A({ sentido: -1, u: 142, carril: 'decel', v: 45, vel: 45, plan: [{ cuando: { t: 0.8 }, haz: 'vel', v: 30, suceso: 'duda' }, { cuando: { u: 124 }, haz: 'para', u: 101, suceso: 'frena' }] }), C({ u: -170, carril: 1, vel: 110, v: 110 }), K({ u: -60, carril: 1, vel: 85, v: 85 })],
        textos: { inicio: 'Buscas la entrada a la autovía y te metes por el primer ramal que ves.', 'A:duda': 'Algo no cuadra: hay dos señales rojas al fondo. Levantas el pie.', 'A:frena': 'Círculo rojo con una barra blanca, uno a cada lado: entrada prohibida.', 'A:para': 'Te paras antes de pasarlas. Por aquí se sale, no se entra.', fin: 'Dos R-101, una a cada lado, son la marca de un ramal de salida. Casi todos los que acaban en sentido contrario empiezan en un enlace.' } },
      { n: 'Bien: ya había entrado', ok: true, cola: 4.5,
        actores: [A({ sentido: -1, u: 96, carril: 'decel', v: 48, vel: 48, atento: false, v16: 'A:para', plan: [marca({ t: 0.8 }, 'cuenta'), emerg({ t: 1.7 }, 'avisa2'), { haz: 'carril', orilla: -1.8, int: false, cede: false, dur: 2.6, sigue: true }, { haz: 'para', u: 32 }] }), B({ u: -140, carril: 'decel', v: 52, vel: 45, orilla: -1.15, plan: [marca({ cerca: ['A', 58] }, 'loVe'), { haz: 'vel', v: 35 }, marca({ pasa: 'A' }, 'sale2')] }), K({ u: -50, carril: 1, vel: 85, v: 85 })],
        gente: [{ tras: 'A:para', mas: 1.2, camino: [[34, 17.6], [35, 20.5], [40, 23.5]], vel: 4, modelo: 1, chaleco: true }],
        textos: { inicio: 'No has visto las señales y ya vas por el ramal, contra los que salen.', 'A:cuenta': 'Al fondo, unos faros vienen hacia ti. Vas al revés.', 'A:avisa2': 'Luces de emergencia y al borde de fuera. No sigues ni das la vuelta.', 'A:para': 'Parado, baliza V-16 y fuera del coche, por el lado del campo.', 'B:loVe': 'B te ve a un lado y afloja.', 'B:sale2': 'Hay sitio para pasar.', fin: 'Quieto y visible haces menos daño que moviéndote. Llama al 112 y espera a que corten el paso para sacarte de ahí.' } },
      { n: 'Mal: sigue hasta la autovía', ok: false, espera: 'A:deFrente', cola: 5, dur: 17,
        actores: [A({ sentido: -1, u: 96, carril: 'decel', v: 48, vel: 60, reac: 0.9, plan: [marca({ t: 0.8 }, 'niCaso'), { cuando: { u: -52 }, haz: 'carril', der: -4.4, int: false, cede: false, dur: 4, suceso: 'entra' }] }), C({ u: -500, carril: 1, v: 105, vel: 105, reac: 0.5, alcance: 190 }), D({ u: -600, carril: 2, v: 112, vel: 112, reac: 0.5, alcance: 170 })],
        textos: { inicio: 'No has visto las señales y ya vas por el ramal, contra los que salen.', 'A:niCaso': '«Ya daré la vuelta más adelante.»', 'A:entra': 'Estás en la autovía, al revés, y te pones «a la derecha»: el carril rápido de los demás.', 'A:deFrente': 'Los que vienen de frente frenan a fondo.', fin: 'Ir en sentido contrario por una autovía es infracción muy grave y puede ser delito. Había dos avisos y un ramal entero para parar.' } },
    ],
  },
  {
    id: 'RC-03', grupo: 'carretera', corto: 'Adelantar a varios', titulo: 'Una fila detrás de un camión: adelantar a todos de golpe', via: { ...CONV, vista: 220 }, yo: 'A', dur: 28, lado: 'T',
    norma: 'RGC arts. 84.1, 84.2, 84.3 y 85.2', fuente: 'Norma',
    variantes: [
      { n: 'Bien: de uno en uno', ok: true, cola: 2.5,
        actores: [A({ u: -150, v: 58, vel: 85, plan: [marca({ t: 1 }, 'cuenta'), marca({ tras: 'C:saleAdelantar' }, 'espera2'), marca({ pasa: 'D' }, 'paso')] }), C({ u: -126, v: 58, vel: 90, plan: [{ cuando: { t: 1.6 }, haz: 'adelanta', a: 'K', mira: false, vuelve: 8, avisa: 2.2 }] }), K({ u: -100, v: 56, vel: 50 }), D({ sentido: -1, u: 720, vel: 85, v: 85, plan: [marca({ cerca: ['A', 170] }, 'llega2')] })],
        textos: { inicio: 'Un camión lento, C detrás y tú el último. Hay prisa y la raya es discontinua.', 'A:cuenta': 'Si sales ya, tendrías que pasar a dos a la vez y sin hueco para volver a la derecha.', 'A:espera2': 'C sale primero: le tocaba a él, va delante.', 'D:llega2': 'Y venía D. Tú sigues a la derecha, con tu distancia.', 'A:paso': 'Ha pasado D. Cuando veas la recta libre, sales tú.', fin: 'Se adelanta a varios solo si estás totalmente seguro de poder volver a la derecha. Primero sale el de delante; después, tú.' } },
      { n: 'Mal: a los dos, y C sale también', ok: false, espera: 'choque', cola: 5,
        actores: [A({ u: -150, v: 58, vel: 88, plan: [{ cuando: { t: 0.6 }, haz: 'adelanta', a: ['C', 'K'], mira: false, desiste: false, avisa: 0.5, vuelve: 8 }] }), C({ u: -126, v: 58, vel: 90, facilita: false, plan: [{ cuando: { tras: 'A:saleAdelantar', mas: 1.9 }, haz: 'carril', a: 'contrario', cede: false, avisa: 0.4, tarde: true, dur: 2, suceso: 'sale2' }] }), K({ u: -92, v: 58, vel: 55, facilita: false })],
        textos: { inicio: 'Un camión lento, C detrás y tú el último. Hay prisa y la raya es discontinua.', 'A:saleAdelantar': 'Te lanzas a pasar a los dos de una vez.', 'C:sale2': 'C se cansa del camión y sale también. No ha mirado el espejo.', choque: 'Golpe de costado en el carril contrario.', fin: 'Cada coche de la fila puede salir en cualquier momento. C tenía que mirar; tú, no jugártela a que lo hiciera.' } },
      { n: 'Mal: no hay hueco para volver', ok: false, espera: 'A:apura', cola: 3, dur: 20,
        actores: [A({ u: -150, v: 58, vel: 88, plan: [{ cuando: { t: 0.6 }, haz: 'adelanta', a: ['C', 'B', 'K'], mira: false, desiste: false, avisa: 0.8, vuelve: 3, apura: 90 }] }), C({ u: -128, v: 56, vel: 55, distancia: 0.7 }), B({ u: -110, v: 56, vel: 55, distancia: 0.7 }), K({ u: -84, v: 56, vel: 55, facilita: true }), D({ sentido: -1, u: 370, vel: 88, v: 88, reac: 0.6, tFrente: 8, tPeligro: 5.5 })],
        textos: { inicio: 'Ahora hay tres delante, pegados unos a otros.', 'A:saleAdelantar': 'Sales a por los tres.', 'A:apura': 'Aparece D de frente. A tu derecha, coches pegados: no puedes meterte.', 'D:frenazo': 'D frena a fondo para no darte.', 'A:pasa': 'Vuelves a la derecha cuando D ya está casi parado.', fin: 'Esta vez ha frenado el otro. Cuantos más adelantas de golpe, más tiempo pasas en el carril contrario y menos salida tienes.' } },
    ],
  },
  {
    id: 'RC-04', grupo: 'carretera', corto: 'Pisas el arcén', titulo: 'Te despistas, pisas el arcén y das un volantazo', via: { ...CONV, arcen: 0.5, sinPlantas: [[-30, 100, 3, 17]] }, yo: 'A', dur: 18, lado: 'T',
    norma: 'RGC arts. 17.1, 18.1, 18.2 y 45', fuente: 'Norma y consejo (manuales de EE. UU. y Canadá; DGT, salidas de vía)',
    variantes: [
      { n: 'Bien: suelta gas y vuelve suave', ok: true, cola: 4,
        actores: [A({ u: -160, v: 85, vel: 85, plan: [marca({ t: 1 }, 'despiste'), { cuando: { t: 1.8 }, haz: 'carril', der: 3.55, int: false, cede: false, dur: 3, sucesoFin: 'fuera2' }, { cuando: { tras: 'A:fuera2', mas: 0.9 }, haz: 'vel', v: 50, suceso: 'suelta' }, { cuando: { tras: 'A:suelta', mas: 1.8 }, haz: 'carril', a: 1, int: false, cede: false, dur: 3.6, suceso: 'vuelve2' }, { haz: 'vel', v: 70 }] }), B({ sentido: -1, u: 300, v: 85, vel: 85 })],
        textos: { inicio: 'Recta larga, sin tráfico detrás. B viene de frente, lejos.', 'A:despiste': 'Miras el navegador dos segundos.', 'A:fuera2': 'Ruido y temblor: las ruedas derechas van por la tierra.', 'A:suelta': 'Manos firmes, volante recto y pie fuera del acelerador. Nada de frenazo.', 'A:vuelve2': 'Ya más despacio, vuelves con un giro pequeño.', fin: 'La tierra agarra menos y tira del coche. Primero se pierde velocidad en línea recta; después se vuelve, sin prisa.' } },
      { n: 'Mal: volantazo', ok: false, espera: 'B:frenazo', cola: 4,
        actores: [A({ u: -160, v: 85, vel: 85, atento: false, plan: [marca({ t: 1 }, 'despiste'), { cuando: { t: 1.8 }, haz: 'carril', der: 3.55, int: false, cede: false, dur: 3, sucesoFin: 'fuera2' }, { cuando: { tras: 'A:fuera2', mas: 0.8 }, haz: 'carril', der: -6.7, int: false, cede: false, dur: 2.3, sigue: true, tarde: true, suceso: 'volantazo' }, { cuando: { tras: 'A:volantazo', mas: 1.5 }, haz: 'para', ya: true, dec: 5, suceso: 'seSale' }] }), B({ sentido: -1, u: 252, v: 85, vel: 85, reac: 0.5, tFrente: 4, tPeligro: 4 })],
        textos: { inicio: 'La misma recta. B viene de frente.', 'A:despiste': 'Miras el navegador dos segundos.', 'A:fuera2': 'Las ruedas derechas van por la tierra. Te asustas.', 'A:volantazo': 'Volantazo a la izquierda, a 85: al volver al asfalto las ruedas agarran de golpe.', 'A:seSale': 'Cruzas el carril contrario y te vas por el otro lado.', fin: 'Salirse un poco no era lo grave: lo grave fue la corrección. En 2024, las salidas de vía causaron el 41 % de los fallecidos en vías interurbanas (DGT).' } },
    ],
  },
  {
    id: 'RC-05', grupo: 'carretera', corto: 'La rueda del camión', titulo: 'A un camión se le suelta una rueda', via: { ...AUT, vmax: 120 }, yo: 'A', dur: 20, lado: 'T',
    norma: 'RGC arts. 54.1, 46.1, 5.3, 130.1 y 130.2', fuente: 'Norma y prudencia',
    real: [{ que: 'rueda', tras: 'K:suelta', de: 'K', camino: [[0, -4.6, 6.22], [0.8, 14, 5.8], [1.8, 37, 4.5], [2.8, 57, 2.7], [3.6, 70, 1.2], [4.4, 80, 0.5], [5.2, 85, 0.1]] }],
    variantes: [
      { n: 'Bien: con distancia, no pasa nada', ok: true, cola: 4,
        actores: [A({ u: -160, v: 88, vel: 84, distancia: 1.8, plan: [marca({ t: 1.4 }, 'baila'), { haz: 'vel', v: 76 }, { cuando: { tras: 'K:suelta', mas: 0.8 }, haz: 'vel', v: 58, suceso: 'afloja' }, { cuando: { tras: 'K:para', mas: 0.4 }, haz: 'luces', que: null, suceso: 'sigue' }] }), K({ u: -112, v: 84, vel: 84, plan: [{ cuando: { t: 3.6 }, haz: 'luces', que: null, suceso: 'suelta' }, emerg({ tras: 'K:suelta', mas: 0.8 }), { haz: 'carril', a: 'arcen', orilla: 0.1, int: false, cede: false, dur: 4.2, sigue: true }, { haz: 'para', ya: true, dec: 2.6 }] })],
        textos: { inicio: 'Vas detrás de un camión, en autovía.', 'A:baila': 'Una rueda del remolque baila y echa algo de humo. No lo adelantas: te separas más.', 'K:suelta': 'La rueda se suelta. Al principio corre tanto como el camión.', 'A:afloja': 'Levantas el pie y sigues recto por tu carril. Ella sola se va a la mediana.', 'K:para': 'El camión se aparta al arcén con las emergencias.', fin: 'Con distancia ves lo que se cae y te da tiempo. Avisa al 112: la rueda puede quedar en un carril.' } },
      { n: 'Mal: a su lado y con otro pegado', ok: false, espera: 'choque', cola: 5,
        actores: [A({ carril: 2, u: -152, v: 108, vel: 106, plan: [marca({ t: 1.2 }, 'niCaso'), { cuando: { tras: 'K:suelta', mas: 0.9 }, haz: 'frena', dec: 6.9, hasta: 25, suceso: 'clava' }] }), B({ carril: 2, u: -170, v: 108, vel: 107, atento: false, plan: [{ cuando: { tras: 'A:clava', mas: 1.3 }, haz: 'frena', dec: 7, hasta: 10 }] }), K({ u: -104, v: 84, vel: 84, plan: [{ cuando: { t: 3.4 }, haz: 'luces', que: null, suceso: 'suelta' }, emerg({ tras: 'K:suelta', mas: 0.8 }), { haz: 'carril', a: 'arcen', orilla: 0.1, int: false, cede: false, dur: 4.2, sigue: true }, { haz: 'para', ya: true, dec: 2.6 }] })],
        textos: { inicio: 'Vas a adelantar al camión. B te sigue muy pegado.', 'A:niCaso': 'Ves que una rueda del remolque baila, pero sigues: «lo paso y ya está».', 'K:suelta': 'La rueda se suelta y se te cruza por delante.', 'A:clava': 'Frenas a fondo.', choque: 'La rueda no te ha tocado. B, sí.', fin: 'Un camión con algo suelto no se adelanta por si acaso: se le deja sitio. Y quien va pegado choca aunque el peligro no sea suyo.' } },
    ],
  },
  {
    id: 'RC-06', grupo: 'carretera', corto: 'Cola tras el rasante', titulo: 'Hay una cola parada justo al pasar el cambio de rasante', via: { ...CONV, vista: 190, rasante: { u: -20, vision: 66 }, linea: [[-90, 'preaviso'], [50, 'continua'], [1e9, 'discontinua']] }, yo: 'A', dur: 24, lado: 'T',
    norma: 'RGC arts. 45, 46.1, 54.1 y 109.2', fuente: 'Norma',
    variantes: [
      { n: 'Bien: sube sin prisa y avisa', ok: true, cola: 4,
        actores: [A({ u: -190, v: 86, vel: 86, hueco0: 9, reac: 0.5, plan: [{ cuando: { t: 1 }, haz: 'vel', v: 44, suceso: 'afloja' }, emerg({ cerca: ['C', 56] }, 'cola'), { cuando: { cerca: ['B', 42] }, haz: 'luces', que: 'emerg', suceso: 'espejo' }] }), B({ u: -290, v: 80, vel: 44, hueco0: 4, reac: 0.4 }), C({ u: 32, parado: true }), D({ u: 38.5, parado: true }), K({ u: 60, parado: true })],
        textos: { inicio: 'Subes hacia un cambio de rasante. Lo de detrás no se ve.', 'A:afloja': 'Bajas a 45: a esa velocidad paras en lo que ves.', 'A:cola': 'Una cola parada. Frenas con margen y pones las luces de emergencia.', 'A:espejo': 'Dejas hueco delante y miras el espejo hasta que B ha parado.', fin: 'El peligro de una cola es el último coche. Las luces de emergencia avisan a quien aún no la ve, y el hueco te deja escapar.' } },
      { n: 'Mal: a 88 y a ciegas', ok: false, espera: 'choque', cola: 5,
        actores: [A({ u: -190, v: 88, vel: 88, reac: 1, plan: [marca({ t: 1 }, 'niCaso'), marca({ cerca: ['C', 54] }, 'cola')] }), C({ u: 32, parado: true }), D({ u: 38.5, parado: true }), K({ u: 60, parado: true })],
        textos: { inicio: 'Subes hacia un cambio de rasante. Lo de detrás no se ve.', 'A:niCaso': 'Vas a 88: el límite es 90 y no viene nadie.', 'A:cola': 'Arriba aparece la cola, a cincuenta metros.', choque: 'Frenas a fondo y no llega.', fin: 'A 88 hacen falta más de sesenta metros para parar en seco, y desde arriba solo veías unos cincuenta. El límite no dice que quepas.' } },
    ],
  },
  {
    id: 'RC-07', grupo: 'carretera', corto: 'Sol de frente', titulo: 'Sol bajo de frente: no ves el tractor', via: { ...CONV, vmax: 90 }, ambiente: 'atardecer', yo: 'A', dur: 22, lado: 'T',
    norma: 'RGC arts. 102.3, 46.1 y 45', fuente: 'Norma', real: [{ que: 'sol', az: 205, el: 7 }],
    variantes: [
      { n: 'Bien: más despacio', ok: true, cola: 4,
        actores: [A({ sentido: -1, u: 165, v: 82, vel: 82, alcance: 40, reac: 1, plan: [{ cuando: { t: 1.2 }, haz: 'vel', v: 48, suceso: 'sol' }, marca({ cerca: ['T', 38] }, 'loVe'), marca({ tras: 'A:loVe', mas: 2.4 }, 'detras2')] }), { id: 'T', nombre: 'Tractor', tipo: 'tractor', color: VERDE, sentido: -1, u: 40, v: 24, vel: 24 }, C({ sentido: 1, u: -260, v: 80, vel: 80 })],
        textos: { inicio: 'Última hora de la tarde. El sol queda bajo, casi de frente.', 'A:sol': 'Casi no ves: bajas el parasol y la velocidad.', 'A:loVe': 'Un tractor, a menos de cuarenta metros. Estaba ahí, pero el sol lo tapaba.', 'A:detras2': 'Te sobra sitio para quedarte detrás.', fin: 'Si el sol te ciega, más despacio, y parar si hace falta. El parabrisas limpio ayuda mucho. Los que llevan el sol detrás tampoco te ven bien.' } },
      { n: 'Mal: a la misma velocidad', ok: false, espera: 'choque', cola: 5,
        actores: [A({ sentido: -1, u: 165, v: 85, vel: 85, alcance: 40, reac: 1.35, plan: [marca({ t: 1.2 }, 'niCaso'), marca({ cerca: ['T', 24] }, 'loVe')] }), { id: 'T', nombre: 'Tractor', tipo: 'tractor', color: VERDE, sentido: -1, u: 78, v: 24, vel: 24 }, C({ sentido: 1, u: -330, v: 80, vel: 80 })],
        textos: { inicio: 'Última hora de la tarde. El sol queda bajo, casi de frente.', 'A:niCaso': 'Entornas los ojos y sigues a 85: «es un momento».', 'A:loVe': 'El tractor aparece de golpe.', choque: 'Frenas tarde.', fin: 'Lo has visto a la misma distancia que yendo despacio. Lo que cambia es cuántos metros necesitas para parar.' } },
    ],
  },
  {
    id: 'RC-08', grupo: 'carretera', corto: 'Carretera inundada', titulo: 'El agua cruza la carretera', via: { ...CONV, vista: 150, vmax: 70, firme: 'mojado', senales: [{ tipo: 'P-15b', u: -92, s: 1 }, { tipo: 'P-15b', u: 92, s: -1 }], sinPlantas: [[-17, 17, -80, 80]] }, ambiente: 'lluvia', yo: 'A', dur: 24, lado: 'T',
    norma: 'RGC arts. 45, 46.1, 80.2 y 81', fuente: 'DGT (no cruzar tramos inundados) y norma', real: [{ que: 'agua', u0: -9, u1: 9, hacia: 1, alto: 0.26, sube: 0.006, tope: 0.12 }],
    variantes: [
      { n: 'Bien: no pasa y se retira', ok: true, cola: 3.5,
        actores: [A({ u: -128, v: 64, vel: 64, plan: [{ cuando: { t: 1 }, haz: 'vel', v: 32, suceso: 'loVe' }, emerg({ u: -62 }), { haz: 'para', u: -24, seg: 1.8, suceso: 'frena' }, { haz: 'atras', m: 11, v: 6, suceso: 'recula' }, { haz: 'vel', v: 0 }] })],
        textos: { inicio: 'Llueve mucho desde hace horas. La carretera pasa por una zona baja.', 'A:loVe': 'El agua cruza de lado a lado y lleva ramas.', 'A:frena': 'Es marrón: no se ve el fondo, ni si queda carretera debajo.', 'A:para': 'Te paras lejos y con las luces de emergencia.', 'A:recula': 'El nivel sube. Miras atrás, no viene nadie, y te retiras unos metros.', fin: 'No se cruza: das la vuelta donde puedas y avisas al 112. Con unos treinta centímetros de corriente un coche ya se puede ir.' } },
      { n: 'Mal: «son dos palmos»', ok: false, res: 'Se lo lleva el agua', espera: 'A:arrastra', cola: 5,
        charco: { u0: -7.5, u1: 7.5, carril: 1, ancho: 3 },
        actores: [A({ u: -112, v: 60, vel: 60, atento: false, plan: [{ cuando: { t: 1 }, haz: 'vel', v: 20, suceso: 'loVe' }, { cuando: { u: -13 }, haz: 'vel', v: 10, suceso: 'entra' }, { cuando: { u: -5.5 }, haz: 'carril', der: 4.7, int: false, cede: false, dur: 3.6, sigue: true, suceso: 'arrastra' }, { cuando: { tras: 'A:arrastra', mas: 1.6 }, haz: 'para', ya: true, dec: 1 }] })],
        textos: { inicio: 'Llueve mucho desde hace horas. La carretera pasa por una zona baja.', 'A:loVe': '«Son dos palmos y hay prisa.» Sigues despacio.', 'A:entra': 'El agua frena el coche y golpea de costado.', 'A:arrastra': 'Las ruedas dejan de agarrar: la corriente te lleva hacia el borde.', 'A:para': 'Motor parado y agua en las puertas.', fin: 'Atrapado: 112, sal por la ventanilla y súbete al techo. No intentes andar por la corriente. La salida buena estaba antes: dar la vuelta.' } },
    ],
  },
  {
    id: 'RC-09', grupo: 'carretera', corto: 'Piedras tras la curva', titulo: 'Después de llover, piedras en la salida de una curva', via: ROCA, yo: 'A', dur: 22, lado: 'T',
    norma: 'RGC arts. 45, 46.1, 130.2 y 129; señal P-26', fuente: 'Norma', real: [{ que: 'talud', u0: -84, u1: 94, lado: 1, alto: 8, fuera: 1.2 }, { que: 'piedras', pts: [[40, 2.7, 1.15], [42.6, 1.3, 0.85], [44.4, 3.4, 0.8], [38.4, 4.1, 0.45], [46.2, 2.2, 0.35], [41.2, 4.6, 0.6], [47, 4.4, 0.5]], barro: [42.5, 3.6, 3.6] }],
    variantes: [
      { n: 'Bien: a lo que se ve', ok: true, cola: 4,
        actores: [A({ u: -165, v: 74, vel: 74, v16: 'A:avisa2', plan: [{ cuando: { t: 1.4 }, haz: 'vel', v: 52, suceso: 'senal' }, { cuando: { u: -13 }, haz: 'frena', dec: 3.2, hasta: 0, suceso: 'loVe' }, emerg({}, 'avisa2')] }), B({ sentido: -1, u: 225, v: 70, vel: 55, plan: [marca({ cerca: ['A', 60] }, 'frente')] })],
        textos: { inicio: 'Ha dejado de llover hace poco. A la derecha, una pared de roca.', 'A:senal': 'Señal de desprendimientos. Entras en la curva a unos 50.', 'A:loVe': 'Piedras en tu carril. Frenas sin volantazo.', 'B:frente': 'Menos mal que no has esquivado: B venía por el otro carril.', 'A:avisa2': 'Parado antes de las piedras y con las luces de emergencia.', fin: 'Tras la lluvia la roca se suelta. No te bajes a quitarlas en una curva sin visibilidad: V-16, a cubierto y 112.' } },
      { n: 'Mal: entra a 78', ok: false, espera: 'choque', cola: 5,
        actores: [A({ u: -165, v: 78, vel: 78, atento: false, plan: [marca({ t: 1.4 }, 'niCaso'), { cuando: { u: -4 }, haz: 'frena', dec: 4.3, hasta: 0, suceso: 'loVe' }] })],
        textos: { inicio: 'Ha dejado de llover hace poco. A la derecha, una pared de roca.', 'A:niCaso': 'Pasas la señal de desprendimientos sin levantar el pie.', 'A:loVe': 'Piedras en tu carril, a cuarenta metros y en mojado.', choque: 'Golpe contra la más grande.', fin: 'La señal no avisa de piedras que caen: avisa de piedras que ya pueden estar en el suelo. Se entra pudiendo parar en lo que ves.' } },
    ],
  },
  {
    id: 'RC-10', grupo: 'carretera', corto: 'Humo en la carretera', titulo: 'El humo de un incendio cruza la carretera', via: { ...CONV, vista: 190, ocultos: [{ u0: 14, u1: 82, vision: 24 }], sinPlantas: [[-2, 94, -48, -9]] }, yo: 'A', dur: 24, lado: 'T',
    norma: 'RGC arts. 46.1, 106 y 90.1', fuente: 'DGT (no atravesar el humo) y norma', real: [{ que: 'humo', u0: 14, u1: 80, der: 26 }],
    variantes: [
      { n: 'Bien: no entra', ok: true, cola: 4,
        actores: [A({ u: -170, v: 82, vel: 82, plan: [{ cuando: { t: 1.2 }, haz: 'vel', v: 50, suceso: 'loVe' }, emerg({ u: -92 }, 'avisa2'), { haz: 'carril', a: 'arcen', orilla: 0.05, int: false, cede: false, dur: 3.2, sigue: true }, { haz: 'para', u: -36 }] }), C({ u: -262, v: 82, vel: 60, hueco0: 7, margen: 1.4, plan: [emerg({ cerca: ['A', 40] }, 'para2'), { haz: 'carril', a: 'arcen', orilla: 0.05, int: false, cede: false, dur: 3, sigue: true }] })],
        textos: { inicio: 'Arde el campo a la derecha y el viento echa el humo sobre la carretera.', 'A:loVe': 'Bajas la velocidad: dentro del humo no se ve nada.', 'A:avisa2': 'Luces de emergencia y te apartas a la derecha antes de llegar.', 'A:para': 'Te paras fuera del humo.', 'C:para2': 'C ve tus luces y hace lo mismo.', fin: 'No se cruza el humo ni el fuego: 112 y media vuelta en cuanto puedas hacerla con seguridad. Dentro puede haber alguien parado.' } },
      { n: 'Mal: «son cien metros»', ok: false, espera: 'choque', cola: 5,
        actores: [A({ u: -170, v: 82, vel: 78, reac: 1, plan: [marca({ t: 1.2 }, 'niCaso'), { cuando: { u: 6 }, haz: 'vel', v: 66, suceso: 'entra' }] }), B({ u: 40, v: 0, parado: true, luz: 'emerg' })],
        textos: { inicio: 'Arde el campo a la derecha y el viento echa el humo sobre la carretera.', 'A:niCaso': '«Son cien metros, paso rápido.»', 'A:entra': 'Dentro no ves ni el borde de la carretera.', choque: 'B se había parado en medio porque tampoco veía.', fin: 'En el humo unos se paran y otros aceleran. Si te pilla dentro sin querer: cruce, antiniebla, muy despacio y salir de él sin detenerte en el carril.' } },
    ],
  },
  {
    id: 'RC-11', grupo: 'carretera', corto: 'Granizo bajo el puente', titulo: 'Granizada: no te pares debajo del puente', via: { ...AUT, vista: 230, firme: 'mojado', deceleracion: { u0: 140, u1: 215, cuna: 60, ramal: 260 } }, ambiente: 'granizo', yo: 'A', dur: 24, lado: 'T',
    norma: 'RGC arts. 90.1, 91.1, 46.1 y 106', fuente: NC, vial: [{ que: 'puente', u: 21, alto: 5.6, ancho: 20 }], real: [{ que: 'granizo', u0: -150, u1: 190, bajo: [11, 31] }],
    variantes: [
      { n: 'Bien: despacio hasta la salida', ok: true, cola: 1.5,
        actores: [A({ u: -170, v: 92, vel: 92, plan: [{ cuando: { t: 1.2 }, haz: 'vel', v: 62, suceso: 'graniza' }, marca({ u: -40 }, 'puente'), marca({ u: 42 }, 'nada'), { cuando: { u: 78 }, haz: 'luces', que: 'der' }, { cuando: { u: 112 }, haz: 'carril', a: 'decel', cede: false, dur: 3.4, suceso: 'saleVia2' }, { haz: 'vel', v: 45 }] }), ...BAJO, B({ u: -235, v: 88, vel: 64 })],
        textos: { inicio: 'Empieza a granizar con fuerza. Delante hay un puente y ya se han metido debajo dos coches.', 'A:graniza': 'Luces de cruce, el doble de distancia y a unos 60.', 'A:puente': 'Bajo el puente dan ganas de pararse. Pero sigue siendo la autovía.', 'A:nada': 'No te paras: el que viene detrás no espera un coche quieto ahí.', 'A:saleVia2': 'Tomas la primera salida.', fin: 'Se espera fuera de la carretera: una gasolinera o un aparcamiento. El granizo abolla el coche; un alcance hace mucho más daño.' } },
      { n: 'Mal: se para bajo el puente', ok: false, espera: 'choque', cola: 5,
        actores: [A({ u: -150, v: 88, vel: 70, plan: [marca({ t: 1.2 }, 'graniza'), emerg({ u: -60 }, 'aqui'), { haz: 'para', u: 23 }] }), ...BAJO, B({ u: -372, v: 88, vel: 88, alcance: 56, reac: 1 })],
        textos: { inicio: 'Empieza a granizar con fuerza. Delante hay un puente y ya se han metido debajo dos coches.', 'A:graniza': '«Me va a destrozar el techo.»', 'A:aqui': 'Te quieres meter debajo, pero el arcén ya está lleno.', 'A:para': 'Te quedas parado en el carril derecho.', choque: 'B sale de la cortina de granizo y te encuentra ahí.', fin: 'En un carril de autovía no se para para proteger el coche. Tampoco el arcén es un refugio: es solo para emergencias.' } },
    ],
  },
  {
    id: 'RC-12', grupo: 'carretera', corto: 'Izquierda y te adelantan', titulo: 'Giras a la izquierda hacia un camino y alguien te está adelantando', via: { ...CONV, vista: 180, sinPlantas: [[10, 34, 4, 150]] }, yo: 'A', dur: 24, lado: 'F',
    norma: 'RGC arts. 74.1, 75.1, 109.1, 84.2 y 82.2', fuente: 'Norma', real: [{ que: 'camino', u: 22, lado: -1, ancho: 4.6, largo: 145, radio: 5 }],
    variantes: [
      { n: 'Bien: avisa pronto y mira atrás', ok: true, cola: 3,
        actores: [A({ u: -140, v: 74, vel: 74, facilita: false, plan: [{ cuando: { u: -98 }, haz: 'luces', que: 'izq', suceso: 'avisa2' }, { haz: 'vel', v: 34 }, { cuando: { u: -70 }, haz: 'carril', orilla: -0.55, int: false, cede: false, dur: 3, sucesoFin: 'eje' }, { haz: 'para', u: 13, hasta: { pasa: 'D' }, suceso: 'frena' }, { haz: 'vel', v: 16 }, { cuando: { u: 14.6 }, haz: 'gira', lado: 'izq', radio: 7.4, largo: 34, suceso: 'gira' }] }), B({ u: -182, v: 80, vel: 82 }), D({ sentido: -1, u: 236, v: 82, vel: 82 })],
        textos: { inicio: 'Vas a dejar la carretera por un camino a la izquierda. B viene detrás.', 'A:avisa2': 'Intermitente con mucha antelación, y después empiezas a frenar.', 'A:eje': 'Pegado a la línea del centro, sin pisarla. B lo ha entendido: no te adelanta.', 'A:para': 'Viene D de frente: esperas con las ruedas rectas.', 'A:gira': 'Espejo y mirada por encima del hombro izquierdo. Libre: giras.', fin: 'Antes de girar a la izquierda se mira delante y también atrás. El intermitente avisa; no da preferencia.' } },
      { n: 'Mal: frena y gira de golpe', ok: false, espera: 'choque', cola: 5,
        actores: [A({ u: -120, v: 60, vel: 60, atento: false, facilita: false, plan: [{ cuando: { u: -34 }, haz: 'vel', v: 24, suceso: 'frena' }, { cuando: { u: 14.6 }, haz: 'gira', lado: 'izq', radio: 7.4, largo: 34, suceso: 'gira' }] }), B({ u: -178, v: 80, vel: 80, reac: 1.2, plan: [{ cuando: { tras: 'A:frena', mas: 0.4 }, haz: 'adelanta', a: 'A', mira: false, desiste: false, avisa: 1.2 }] })],
        textos: { inicio: 'Vas a dejar la carretera por un camino a la izquierda. B viene detrás.', 'A:frena': 'Frenas sin avisar. B piensa que le dejas pasar.', 'B:saleAdelantar': 'B te adelanta. La raya se lo permite.', 'A:gira': 'Pones el intermitente y giras a la vez. No has mirado atrás.', choque: 'B ya estaba a tu izquierda.', fin: 'Quien gira es quien tiene que asegurarse. Y si ves a alguien frenar en una recta sin motivo, no lo adelantes: puede ir a girar.' } },
    ],
  },
];

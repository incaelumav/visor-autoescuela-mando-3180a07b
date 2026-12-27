// escenas_frenada.js — «Velocidad, distancia y frenada» (V-01 a V-10; grupo 16 de GRUPOS_de_casos.md). Motor: tramos.js (esc.via).
// Casos de Autoescuela\catalogo_3_resto_y_fisica.md (FIS-001 a FIS-011 y FIS-019) y catalogo_2_adelantar_carriles.md (ADE-045, 048, 055 a 057).
// METROS ORIENTATIVOS: detención = v·t + v²/(2·a), con 1 s de reacción y a = rozamiento · 9,81, con los rozamientos del motor (seco 0,75; mojado 0,45;
// nieve 0,22). Un coche real para en más o en menos metros según neumáticos, firme, carga y conductor. No son cifras de la norma.
// Los coches «con plan» frenan exactamente así (atento: false apaga el conductor automático para que la frenada sea la de la fórmula).
// ES UN PROTOTIPO: TODO ESTÁ PENDIENTE DE REVISAR POR UN PROFESOR DE AUTOESCUELA. Se comprueba con prueba_lentos_frenada.mjs, que mide los metros.
const AZUL = 0x2f6fde, ROJO = 0xd6453a, VERDE = 0x3aa655, GRIS = 0x8a8f98, NARANJA = 0xe08a1e, BLANCO = 0xe9e9ee, AMARILLO = 0xd9b21c;
const A = x => ({ id: 'A', nombre: 'A (tú)', tipo: 'turismo', color: AZUL, atento: false, ...x });
const B = x => ({ id: 'B', nombre: 'B', tipo: 'turismo', color: ROJO, atento: false, ...x });
const C = x => ({ id: 'C', nombre: 'C', tipo: 'turismo', color: VERDE, atento: false, ...x });
const frena = (tras, reac, dec = 7.5) => ({ cuando: { tras, mas: reac }, haz: 'frena', dec, hasta: 0, suceso: 'frena' });      // «reac» segundos después del suceso, frena hasta parar
const FIS = 'Norma y física. Metros orientativos, de un cálculo sencillo';

export const ESCENAS_FRENADA = [
  {
    id: 'V-01', grupo: 'frenada', corto: '30 contra 50', titulo: 'Un niño sale entre los coches: a 30 y a 50',
    via: { clase: 'calle', carriles: 1, vista: 70, encuadre: 34, aparca: { u0: -32, u1: 23 } }, yo: 'A', dur: 18,
    norma: 'RGC arts. 50.1.b, 45 y 46.1.a', fuente: FIS,
    variantes: [
      { n: 'Bien: a 30 se para con sitio', ok: true, admite: ['frenazo'], mide: { quien: 'A', desde: 'N:cruza', reac: 1, kmh: 30, m: 13 },
        actores: [A({ u: -58, vel: 30, plan: [frena('N:cruza', 1)] }), ...aparcados(), { id: 'N', nombre: 'Niño', tipo: 'peaton', color: AMARILLO, vel: 9, camino: [[0, 4.6], [0, -4.4]], cuando: { cerca: ['A', 26] } }],
        textos: { inicio: 'Calle de un carril por sentido: máximo 30. Hay coches aparcados que tapan la acera.', 'N:cruza': 'Un niño sale corriendo entre dos coches, a unos 24 metros.', 'A:frena': 'Un segundo para reaccionar: unos 8 metros. Y ahora frena.', 'A:para': 'Parado en unos 13 metros. Le sobran unos diez.', fin: 'Con 30 km/h se para en unos 13 metros (cálculo orientativo, en seco). Por eso las calles de un carril por sentido van a 30.' } },
      { n: 'Mal: a 50 no llega a parar', ok: false, espera: 'choque', mide: { quien: 'A', desde: 'N:cruza', reac: 1, kmh: 50, m: 27 },
        actores: [A({ u: -72, vel: 50, exceso: true, plan: [frena('N:cruza', 1)] }), ...aparcados(), { id: 'N', nombre: 'Niño', tipo: 'peaton', color: AMARILLO, vel: 9, camino: [[0, 4.6], [0, -4.4]], cuando: { cerca: ['A', 26] } }],
        textos: { inicio: 'La misma calle de 30, pero A va a 50.', 'N:cruza': 'El niño sale en el mismo sitio, a unos 24 metros.', 'A:frena': 'En ese segundo de reacción ya ha recorrido 14 metros. Frena a fondo.', choque: 'Le faltaban tres o cuatro metros: lo atropella.', fin: 'Con 50 km/h hacen falta unos 27 metros, el doble que con 30 (cálculo orientativo). Ha frenado igual de bien: iba demasiado deprisa.' } },
    ],
  },
  {
    id: 'V-02', grupo: 'frenada', corto: 'Parar donde ves', titulo: 'Curva sin visibilidad: poder parar en lo que se ve',
    via: { clase: 'convencional', vmax: 90, vista: 140, encuadre: 60, curva: { u0: -60, u1: 110, radio: 150, lado: 'der', vision: 50 }, linea: [[Infinity, 'continua']] }, yo: 'A', dur: 20,
    norma: 'RGC art. 45', fuente: FIS,
    variantes: [
      { n: 'Bien: entra a 60', ok: true, admite: ['frenazo'], mide: { quien: 'A', desde: 'A:ve', reac: 1, kmh: 60, m: 36 },
        actores: [A({ u: -130, vel: 90, plan: [{ cuando: { t: 0.8 }, haz: 'vel', v: 60, suceso: 'reduce' }, { cuando: { cerca: ['B', 50] }, haz: 'luces', que: 'emerg', suceso: 've' }, frena('A:ve', 1)] }), B({ nombre: 'Averiado', u: 40, parado: true, averiado: true, luz: 'emerg' })],
        textos: { inicio: 'Carretera de 90. Viene una curva con arbolado: solo se ven unos 50 metros.', 'A:reduce': 'El límite es 90, pero A no ve lo bastante para ir a 90. Baja a 60 antes de la curva.', 'A:ve': 'Dentro de la curva aparece un coche averiado.', 'A:para': 'Se detiene en unos 36 metros, antes de llegar a él.', fin: 'La velocidad buena es la que te deja parar dentro de lo que ves. El límite es el máximo, no la recomendada.' } },
      { n: 'Mal: a 90, «que es lo permitido»', ok: false, espera: 'choque', mide: { quien: 'A', desde: 'A:ve', reac: 1, kmh: 90, m: 67 },
        actores: [A({ u: -130, vel: 90, plan: [{ cuando: { cerca: ['B', 50] }, haz: 'luces', que: null, suceso: 've' }, frena('A:ve', 1)] }), B({ nombre: 'Averiado', u: 40, parado: true, averiado: true, luz: 'emerg' })],
        textos: { inicio: 'Carretera de 90. Viene una curva con arbolado: solo se ven unos 50 metros. A entra a 90.', 'A:ve': 'Dentro de la curva aparece un coche averiado.', 'A:frena': 'Un segundo de reacción a 90 son 25 metros. Ya solo queda la mitad.', choque: 'Yendo a 90 hacen falta unos 67 metros, y solo veía 50.', fin: 'No pasaba del límite, pero iba demasiado deprisa para lo que veía.' } },
    ],
  },
  {
    id: 'V-03', grupo: 'frenada', corto: 'Diez de más', titulo: 'A 50 y a 60: solo son diez kilómetros por hora',
    via: { clase: 'calle', carriles: 2, vmax: 50, vista: 80, encuadre: 40 }, yo: 'A', dur: 18,
    norma: 'RGC arts. 50.1.c y 45', fuente: FIS,
    variantes: [
      { n: 'Bien: a 50 para justo', ok: true, admite: ['frenazo'], mide: { quien: 'A', desde: 'N:cruza', reac: 1, kmh: 50, m: 27 },
        actores: [A({ u: -78, vel: 50, plan: [frena('N:cruza', 1)] }), { id: 'N', nombre: 'Peatón', tipo: 'peaton', color: AMARILLO, vel: 9, camino: [[0, 7.3], [0, -7.3]], cuando: { cerca: ['A', 31.2] } }],
        textos: { inicio: 'Avenida de dos carriles por sentido: máximo 50. A va a 50.', 'N:cruza': 'Alguien cruza corriendo sin mirar, a unos 29 metros.', 'A:frena': 'Reacciona y frena a fondo.', 'A:para': 'Se queda a un par de metros. Por poco.', fin: 'Con 50 km/h hacen falta unos 27 metros para detenerse, en seco (cálculo orientativo).' } },
      { n: 'Mal: a 60 llega frenando y le da', ok: false, espera: 'choque', mide: { quien: 'A', desde: 'N:cruza', reac: 1, kmh: 60, m: 36 },
        actores: [A({ u: -88, vel: 60, exceso: true, plan: [frena('N:cruza', 1)] }), { id: 'N', nombre: 'Peatón', tipo: 'peaton', color: AMARILLO, vel: 9, camino: [[0, 7.3], [0, -7.3]], cuando: { cerca: ['A', 31.2] } }],
        textos: { inicio: 'La misma avenida de 50. A va a 60: «son solo diez más».', 'N:cruza': 'La misma persona, a los mismos 29 metros.', 'A:frena': 'Reacciona igual de rápido y frena igual de fuerte.', choque: 'Donde a 50 ya estaba parado, a 60 todavía va a unos 35 km/h.', fin: 'Diez kilómetros por hora de más son unos ocho metros más. Aquí, la diferencia entre un susto y un atropello.' } },
    ],
  },
  {
    id: 'V-04', grupo: 'frenada', corto: 'Dos segundos', titulo: 'La distancia de dos segundos, a 120',
    via: { clase: 'autovia', carriles: 2, vmax: 120, vista: 200, encuadre: 75 }, yo: 'A', dur: 18,
    norma: 'RGC art. 54.1 (los dos segundos son un consejo de la DGT, no están en el artículo)', fuente: FIS,
    variantes: [
      { n: 'Bien: dos segundos detrás de B', ok: true, admite: ['frenazo'], mide: { quien: 'A', desde: 'B:frena', reac: 1, kmh: 120, m: 109 },
        actores: [A({ u: -185, vel: 120, plan: [frena('B:frena', 1)] }), B({ u: -114, vel: 120, plan: [{ cuando: { t: 2.2 }, haz: 'frena', dec: 7.5, hasta: 0, suceso: 'frena' }] })],
        textos: { inicio: 'Autovía a 120. Entre que B pasa por un punto y pasa A hay dos segundos: unos 67 metros.', 'B:frena': 'B frena a fondo.', 'A:frena': 'Un segundo después frena A. Ha gastado 33 metros de los 67.', 'A:para': 'Los dos parados, y quedan unos 30 metros entre ellos.', fin: 'Cuando B pase por un punto, cuenta «mil ciento uno, mil ciento dos». Si llegas antes de acabar, vas demasiado cerca.' } },
      { n: 'Mal: a medio segundo', ok: false, espera: 'choque',
        actores: [A({ u: -135, vel: 120, plan: [frena('B:frena', 1)] }), B({ u: -114, vel: 120, plan: [{ cuando: { t: 2.2 }, haz: 'frena', dec: 7.5, hasta: 0, suceso: 'frena' }] })],
        textos: { inicio: 'Autovía a 120. A va pegado a B: medio segundo, unos 17 metros.', 'B:frena': 'B frena a fondo.', choque: 'A tarda un segundo en reaccionar y en ese segundo se come la distancia: alcance.', fin: 'No es cuestión de reflejos ni de frenos. Con menos distancia que tu tiempo de reacción, el golpe está asegurado.' } },
    ],
  },
  {
    id: 'V-05', grupo: 'frenada', ambiente: 'lluvia', corto: 'Frenar en mojado', titulo: 'Asfalto mojado: la misma frenada, muchos más metros',
    via: { clase: 'convencional', vmax: 90, vista: 150, encuadre: 65, firme: 'mojado' }, yo: 'A', dur: 20,
    norma: 'RGC arts. 45 y 46.1.g', fuente: FIS,
    variantes: [
      { n: 'Bien: con lluvia, a 70', ok: true, admite: ['frenazo'], mide: { quien: 'A', desde: 'K:cruza', reac: 1, kmh: 70, m: 62 },
        actores: [A({ u: -125, vel: 70, plan: [frena('K:cruza', 1)] }), ciervo()],
        textos: { inicio: 'Carretera de 90 con el asfalto mojado. A ha bajado a 70.', 'K:cruza': 'Un ciervo sale a la calzada y se queda quieto, a unos 75 metros.', 'A:frena': 'Reacciona y frena. El coche agarra mucho menos que en seco.', 'A:para': 'Parado en unos 62 metros. Llega por poco.', fin: 'Con el suelo mojado se frena en muchos más metros: hay que bajar la velocidad antes, no cuando aparece el problema.' } },
      { n: 'Mal: a 90, como en seco', ok: false, espera: 'choque', mide: { quien: 'A', desde: 'K:cruza', reac: 1, kmh: 90, m: 96 },
        actores: [A({ u: -140, vel: 90, plan: [frena('K:cruza', 1)] }), ciervo()],
        textos: { inicio: 'La misma carretera mojada. A sigue a 90, como si estuviera seca.', 'K:cruza': 'El ciervo sale en el mismo sitio, a unos 75 metros.', 'A:frena': 'Un segundo y 25 metros después, frena a fondo.', choque: 'En seco habría parado en unos 67 metros. En mojado necesita unos 96: no llega.', fin: 'El límite es el mismo con lluvia, pero la distancia no. Metros orientativos: dependen mucho del asfalto y de los neumáticos.' } },
    ],
  },
  {
    id: 'V-06', grupo: 'frenada', ambiente: 'nieve', corto: 'Nieve', titulo: 'Con nieve el coche casi no frena',
    via: { clase: 'convencional', vmax: 50, vista: 110, encuadre: 50, firme: 'nieve', curva: { u0: -110, u1: -15, radio: 110, lado: 'izq', vision: 45 } }, yo: 'A', dur: 24,
    norma: 'RGC arts. 45, 46.1.g y 46.1.k', fuente: FIS,
    variantes: [
      { n: 'Bien: a 30 y con margen', ok: true, admite: ['frenazo'], mide: { quien: 'A', desde: 'A:ve', reac: 1, kmh: 30, m: 24 },
        actores: [A({ u: -65, vel: 30, plan: [{ cuando: { cerca: ['B', 44.3] }, haz: 'luces', que: 'emerg', suceso: 've' }, frena('A:ve', 1)] }), B({ nombre: 'Atascado', tipo: 'furgo', u: 20, parado: true, averiado: true, luz: 'emerg' })],
        textos: { inicio: 'Carretera nevada, con límite 50. A va a 30.', 'A:ve': 'Al salir de la curva, una furgoneta atascada a unos 40 metros.', 'A:frena': 'Frena con mucho cuidado: las ruedas apenas agarran.', 'A:para': 'Ha necesitado unos 24 metros. En seco habrían sido 13.', fin: 'Con nieve, velocidad muy baja y mucha distancia. Todo se hace despacio: frenar, girar y acelerar.' } },
      { n: 'Mal: a 50, que es el límite', ok: false, espera: 'choque', mide: { quien: 'A', desde: 'A:ve', reac: 1, kmh: 50, m: 59 },
        actores: [A({ u: -80, vel: 50, plan: [{ cuando: { cerca: ['B', 44.3] }, haz: 'luces', que: null, suceso: 've' }, frena('A:ve', 1)] }), B({ nombre: 'Atascado', tipo: 'furgo', u: 20, parado: true, averiado: true, luz: 'emerg' })],
        textos: { inicio: 'La misma carretera nevada. A va a 50: «es el límite».', 'A:ve': 'Al salir de la curva, la furgoneta atascada, a unos 40 metros.', 'A:frena': 'Pisa a fondo y el coche sigue casi igual.', choque: 'Necesitaba unos 59 metros. Golpea a la furgoneta.', fin: 'Con nieve y a 50 hacen falta unos 59 metros; en seco, unos 27 (cálculo orientativo). Los neumáticos de invierno acortan bastante.' } },
    ],
  },
  {
    id: 'V-07', grupo: 'frenada', corto: 'Mirar el móvil', titulo: 'Leer un mensaje a 50 por hora: metros a ciegas',
    via: { clase: 'calle', carriles: 2, vmax: 50, vista: 80, encuadre: 42, pasos: [0] }, yo: 'A', dur: 20,
    norma: 'RGC arts. 18.2, 54.1 y 65.1.a', fuente: FIS,
    variantes: [
      { n: 'Bien: mira a la calle', ok: true,
        actores: [A({ u: -103, vel: 50, plan: [frena('B:frena', 1, 4)] }), B({ u: -71, vel: 50, plan: [{ cuando: { u: -30.5 }, haz: 'frena', dec: 4, hasta: 0, suceso: 'frena' }] }), peaton()],
        textos: { inicio: 'Avenida de 50. A sigue a B a dos segundos: unos 28 metros.', 'B:frena': 'Hay una persona en el paso de peatones y B frena.', 'A:frena': 'A lo ve enseguida y frena igual de suave.', 'A:para': 'Parado con sitio de sobra.', fin: 'Con distancia y mirando a la calle, un frenazo del de delante no es un problema.' } },
      { n: 'Mal: leyendo un mensaje', ok: false, espera: 'choque',
        actores: [A({ u: -103, vel: 50, plan: [{ cuando: { t: 1.4 }, haz: 'luces', que: null, suceso: 'mira' }, frena('B:frena', 3.3)] }), B({ u: -71, vel: 50, plan: [{ cuando: { u: -30.5 }, haz: 'frena', dec: 4, hasta: 0, suceso: 'frena' }] }), peaton()],
        textos: { inicio: 'Avenida de 50. A sigue a B a dos segundos: unos 28 metros. Le suena el móvil.', 'A:mira': 'A baja la vista para leer el mensaje.', 'B:frena': 'B frena por una persona que cruza. A no lo ve.', 'A:frena': 'Desde que bajó la vista hasta que frena pasan casi cinco segundos: cerca de 70 metros.', choque: 'Alcance a B, justo delante del paso de peatones.', fin: 'Con 50 km/h se recorren 14 metros cada segundo. El móvil no se mira conduciendo, tampoco un momento.' } },
    ],
  },
  {
    id: 'V-08', grupo: 'frenada', corto: 'Alcohol y reacción', titulo: 'Con alcohol se empieza a frenar más tarde',
    via: { clase: 'convencional', vmax: 90, vista: 130, encuadre: 55, noche: true }, yo: 'A', dur: 20, ambiente: 'noche',
    norma: 'RGC arts. 20 y 45', fuente: FIS + '. Los 2 segundos de reacción con alcohol son un ejemplo, no un dato: a confirmar por un profesor',
    variantes: [
      { n: 'Bien: sin alcohol, reacciona en un segundo', ok: true, admite: ['frenazo'], mide: { quien: 'A', desde: 'A:ve', reac: 1, kmh: 70, m: 45 },
        actores: [A({ u: -115, vel: 70, plan: [{ cuando: { cerca: ['B', 59.3] }, haz: 'luces', que: null, suceso: 've' }, frena('A:ve', 1)] }), B({ nombre: 'Averiado', u: 20, orilla: 0.4, parado: true, averiado: true, faros: 'no' }), C({ sentido: -1, u: -50, vel: 70 })],
        textos: { inicio: 'De noche, a 70. A se cruza con C y por eso lleva las luces de cruce.', 'A:ve': 'Los faros enseñan un coche parado sin luces, a unos 55 metros.', 'A:frena': 'Un segundo de reacción, unos 19 metros, y frena.', 'A:para': 'Se detiene unos 10 metros antes.', fin: 'Reacción más frenada: unos 45 metros a 70 (cálculo orientativo, en seco).' } },
      { n: 'Mal: ha bebido y tarda el doble', ok: false, espera: 'choque', mide: { quien: 'A', desde: 'A:ve', reac: 2, kmh: 70, m: 65 },
        actores: [A({ u: -115, vel: 70, plan: [{ cuando: { cerca: ['B', 59.3] }, haz: 'luces', que: null, suceso: 've' }, frena('A:ve', 2)] }), B({ nombre: 'Averiado', u: 20, orilla: 0.4, parado: true, averiado: true, faros: 'no' }), C({ sentido: -1, u: -50, vel: 70 })],
        textos: { inicio: 'La misma noche, a la misma velocidad. Esta vez A ha bebido.', 'A:ve': 'El coche parado aparece a los mismos 55 metros.', 'A:frena': 'A tarda dos segundos en reaccionar (es un ejemplo): 39 metros sin tocar el freno.', choque: 'Necesitaba unos 65 metros. Alcance.', fin: 'El alcohol alarga la reacción y estrecha lo que ves. «Controlo, voy despacio» no arregla ninguna de las dos cosas.' } },
    ],
  },
  {
    id: 'V-09', grupo: 'frenada', corto: 'Te siguen pegado', titulo: 'Te siguen pegado y el de delante frena de golpe',
    via: { clase: 'autovia', carriles: 2, vmax: 100, vista: 200, encuadre: 75 }, yo: 'A', dur: 20,
    norma: 'RGC arts. 53.1, 54.1 y 109.2.c', fuente: FIS,
    variantes: [
      { n: 'Bien: más hueco delante y frenada suave', ok: true, admite: ['frenazo'],
        actores: [B({ u: -80, vel: 100, plan: [{ cuando: { t: 2 }, haz: 'frena', dec: 7.5, hasta: 0, suceso: 'frena' }] }), A({ u: -176, vel: 100, plan: [{ cuando: { tras: 'B:frena', mas: 0.9 }, haz: 'luces', que: 'emerg', suceso: 'avisa' }, frena('B:frena', 1, 3.8)] }), C({ u: -200, vel: 100, plan: [frena('A:frena', 1, 5.4)] })],
        textos: { inicio: 'Autovía a 100. C va pegado detrás de A. A no puede separarlo, pero sí alejarse más de B, y lo ha hecho.', 'B:frena': 'B frena a fondo.', 'A:avisa': 'A avisa a C con las luces de freno (las de emergencia son un consejo). Frena suave: tiene metros para hacerlo.', 'C:frena': 'C reacciona un segundo tarde, pero le da tiempo.', 'A:para': 'A se detiene sin tocar a B.', fin: 'Si te siguen pegado, deja más hueco delante (es un consejo, no una norma): puedes frenar más suave y das tiempo al de atrás.' } },
      { n: 'Mal: todos pegados', ok: false, espera: 'choque',
        actores: [B({ u: -110, vel: 100, plan: [{ cuando: { t: 2 }, haz: 'frena', dec: 7.5, hasta: 0, suceso: 'frena' }] }), A({ u: -146, vel: 100, plan: [frena('B:frena', 1)] }), C({ u: -168, vel: 100, plan: [frena('A:frena', 1)] })],
        textos: { inicio: 'Autovía a 100. A va cerca de B, y C va pegado a A.', 'B:frena': 'B frena a fondo.', 'A:frena': 'A, sin sitio para hacerlo suave, frena también a fondo un segundo después.', choque: 'C iba a menos de un segundo: alcanza a A.', fin: 'C no guardaba la distancia, pero el golpe se lo lleva A. Con más hueco delante podía haber frenado más suave.' } },
    ],
  },
  {
    id: 'V-10', grupo: 'frenada', corto: 'Curva demasiado deprisa', titulo: 'Entrar pasado en una curva mojada',
    via: { clase: 'convencional', vmax: 90, vista: 130, encuadre: 55, firme: 'mojado', curva: { u0: -30, u1: 90, radio: 60, lado: 'der' }, linea: [[-60, 'preaviso'], [Infinity, 'continua']] }, yo: 'A', dur: 20,
    norma: 'RGC arts. 45 y 46.1.g', fuente: FIS + '. La salida de la trayectoria está dibujada, no calculada',
    variantes: [
      { n: 'Bien: frena antes, en la recta', ok: true,
        actores: [A({ u: -125, vel: 85, plan: [{ cuando: { t: 1 }, haz: 'vel', v: 45, suceso: 'reduce' }, { cuando: { u: 10 }, haz: 'luces', que: null, suceso: 'traza' }, { cuando: { u: 85 }, haz: 'vel', v: 70, suceso: 'sale' }] }), C({ sentido: -1, u: 125, vel: 45 })],
        textos: { inicio: 'Carretera mojada y una curva cerrada a la derecha. De frente viene C.', 'A:reduce': 'A frena en la recta, con las ruedas derechas, hasta unos 45.', 'A:traza': 'Dentro de la curva ya no toca el freno: todo el agarre es para girar.', 'A:sale': 'Al salir, vuelve a acelerar poco a poco.', fin: 'Primero se frena y luego se gira. En esta curva mojada, el límite de agarre estaría cerca de 60 (cálculo orientativo).' } },
      { n: 'Mal: entra a 80', ok: false, espera: 'A:pisaContinua',
        actores: [A({ u: -125, vel: 80, plan: [{ cuando: { u: -8 }, haz: 'carril', der: -1.5, int: false, cede: false, dur: 2.2, suceso: 'seVa' }] }), C({ sentido: -1, u: 98, vel: 45, atento: true })],
        textos: { inicio: 'Carretera mojada y una curva cerrada a la derecha. De frente viene C. A llega a 80.', 'A:seVa': 'Las ruedas no dan para girar tanto: el coche se abre hacia fuera.', 'A:pisaContinua': 'Cruza la línea continua y se mete en el carril contrario.', choque: 'C venía por ahí. Choque frontal.', fin: 'Al doble de velocidad hace falta cuatro veces más agarre. Primero se frena y luego se gira.' } },
    ],
  },
];
function aparcados() { return [-26.7, -21.2, -15.7, -10.2, -4.7, 4.7, 10.2, 15.7].map((u, i) => ({ id: 'E' + (i + 1), nombre: 'Aparcado', tipo: 'turismo', color: [GRIS, BLANCO, ROJO, GRIS][i % 4], carril: 'aparca', u, parado: true })); }
function ciervo() { return { id: 'K', nombre: 'Ciervo', tipo: 'ciervo', color: NARANJA, vel: 18, camino: [[0, 6.5], [0, 1.6]], cuando: { cerca: ['A', 77.5] } }; }
function peaton() { return { id: 'N', nombre: 'Peatón', tipo: 'peaton', color: AMARILLO, vel: 5, camino: [[0, 7.4], [0, -7.4]], t0: 1.5 }; }
export const GRUPOS_FRENADA = [{ id: 'frenada', nombre: 'Velocidad, distancia y frenada' }];

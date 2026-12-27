// escenas_tramos.js — escenas en tramos de carretera (esc.via; el motor es tramos.js). Dos grupos, diez escenas cada uno:
//   «Adelantar en doble sentido» (AD-01 a AD-10; grupo 11 del catálogo) y «Autopista y autovía» (AU-01 a AU-10; grupo 13).
// Los casos salen de Autoescuela\catalogo_2_adelantar_carriles.md (fichas ADE-…) y catalogo_3_resto_y_fisica.md (fichas NOR-…),
// con los artículos del Reglamento General de Circulación (RGC) tal como los citan esas fichas y los cambios de 2025 y del 1/10/2026
// de CAMBIOS_reglamento_2025_2026.md (carril de emergencia del art. 32.1; 1,5 m y 20 km/h menos de los arts. 85.4 y 88.1).
// Los textos son propios. Las velocidades y distancias están acortadas para que la maniobra quepa en la imagen.
// ES UN PROTOTIPO: TODO ESTÁ PENDIENTE DE REVISAR POR UN PROFESOR DE AUTOESCUELA antes de enseñarlo a un alumno.
//
// La vía se mide a lo largo (u, en metros; el sentido «+» va hacia la derecha de la imagen). sentido: 1 | -1. carril: 1 = el derecho.
// El formato de «via» y del «plan» de cada actor está explicado en la cabecera de geomTramo y de simulaTramo, en tramos.js.
// espera: suceso que tiene que darse en una versión «mal» (lo comprueba prueba_tramos.mjs).
// admite: sucesos de apuro que en una versión «bien» forman parte de lo que se cuenta (si no, la prueba los da por fallo).
const AZUL = 0x2f6fde, ROJO = 0xd6453a, VERDE = 0x3aa655, GRIS = 0x8a8f98, NARANJA = 0xe08a1e, BLANCO = 0xe9e9ee, AMARILLO = 0xd9b21c;
const A = x => ({ id: 'A', nombre: 'A (tú)', tipo: 'turismo', color: AZUL, ...x });
const B = x => ({ id: 'B', nombre: 'B', tipo: 'turismo', color: ROJO, ...x });
const C = x => ({ id: 'C', nombre: 'C', tipo: 'turismo', color: VERDE, ...x });
const D = x => ({ id: 'D', nombre: 'D', tipo: 'turismo', color: NARANJA, ...x });
const coche = (id, x) => ({ id, nombre: id, tipo: 'turismo', color: GRIS, ...x });
// tipos que quizá todavía no estén en TIPOS de sim.js: «reserva» dice con cuál se enseñan mientras tanto
const TRACTOR = { tipo: 'tractor', reserva: 'furgo' }, AMBULANCIA = { tipo: 'ambulancia', reserva: 'furgo' }, POLICIA = { tipo: 'policia', reserva: 'turismo' };

const CONV = { clase: 'convencional', vmax: 90, vista: 170 };
const AUTOVIA = { clase: 'autovia', carriles: 2, vmax: 120, vista: 200 };

// ---------- Adelantar en doble sentido ----------
const ADELANTAR = [
  {
    id: 'AD-01', grupo: 'adelantar', corto: 'Adelantamiento completo', titulo: 'Adelantar en una recta: mirar, avisar, pasar y volver', via: { ...CONV }, yo: 'A', dur: 22,
    norma: 'RGC arts. 82.1, 84.1, 85.1, 85.3 y 48.1', fuente: 'Norma',
    variantes: [
      { n: 'Bien: espera a que pase C y adelanta', ok: true,
        actores: [A({ u: -150, v: 50, vel: 90, plan: [{ cuando: { t: 1.6 }, haz: 'adelanta', a: 'B' }] }), B({ tipo: 'furgo', u: -125, vel: 50 }), C({ sentido: -1, u: -50, vel: 90 })],
        textos: { inicio: 'A va detrás de una furgoneta lenta. La línea es discontinua, pero viene C de frente.', 'A:esperaFrente': 'A no sale: C viene de frente y no da tiempo.', 'A:intermitente': 'Carril contrario libre, nadie adelantándole por detrás: intermitente izquierdo.', 'A:saleAdelantar': 'Sale al carril izquierdo y acelera, sin pasar de 90.', 'A:vuelve': 'Ya ve la furgoneta entera en el retrovisor: intermitente derecho y vuelve poco a poco.', 'A:adelantado': 'De nuevo en su carril, sin haber hecho frenar a nadie.', fin: 'Se adelanta por la izquierda, con sitio de sobra, mucho más rápido que el adelantado y sin superar el límite.' } },
      { n: 'Mal: adelanta sin velocidad de sobra', ok: false, espera: 'C:deFrente',
        actores: [A({ u: -150, v: 50, vel: 90, plan: [{ haz: 'adelanta', a: 'B', vel: 58, mira: { frente: false }, desiste: false }] }), B({ tipo: 'furgo', u: -125, vel: 50 }), C({ sentido: -1, u: 395, vel: 90 })],
        textos: { inicio: 'A va detrás de una furgoneta lenta. A lo lejos viene C de frente.', 'A:saleAdelantar': 'A sale a adelantar, pero apenas va más rápido que la furgoneta.', 'A:alLado': 'Pasan los segundos y sigue en paralelo, por el carril contrario.', 'B:afloja': 'La furgoneta ve lo que viene y levanta el pie para que A termine antes.', 'C:deFrente': 'Aun así, C se lo encuentra de frente en su carril y tiene que frenar.', fin: 'Para adelantar hace falta una velocidad claramente mayor que la del otro. Si no la tienes sin pasar del límite, no adelantes.' } },
    ],
  },
  {
    id: 'AD-02', grupo: 'adelantar', corto: 'Viene uno de frente', titulo: 'A mitad del adelantamiento aparece un coche de frente: desistir',
    via: { ...CONV, curva: { u0: 300, u1: 560, radio: 320, lado: 'izq', vision: 300 } }, yo: 'A', dur: 22,
    norma: 'RGC arts. 85.2, 86.2 y 48.1', fuente: 'Norma',
    variantes: [
      { n: 'Bien: frena y vuelve detrás', ok: true,
        actores: [A({ u: -150, v: 60, vel: 90, plan: [{ haz: 'adelanta', a: 'B', mira: { vision: false }, reintenta: false }] }), B({ tipo: 'camion', color: GRIS, u: -110, vel: 60 }), D({ sentido: -1, u: 372, vel: 90 })],
        textos: { inicio: 'A empieza a adelantar a un camión largo. Al fondo hay una curva: quizá ha calculado justo.', 'A:saleAdelantar': 'A sale al carril contrario: de momento no viene nadie.', 'A:desiste': 'Aparece D por la curva y A todavía va por detrás del remolque: no le da tiempo. Frena.', 'A:detras': 'Intermitente derecho y otra vez detrás del camión, que ha seguido a su marcha para dejarle sitio.', fin: 'Si el adelantamiento se complica, se desiste: frenar, volver al carril y avisar a los de detrás.' } },
      { n: 'Mal: insiste y acelera', ok: false, espera: 'D:deFrente',
        actores: [A({ u: -150, v: 60, vel: 90, exceso: true, plan: [{ haz: 'adelanta', a: 'B', mira: { vision: false }, desiste: false, apura: 115, vuelve: 6, durVuelta: 2 }] }), B({ tipo: 'camion', color: GRIS, u: -110, vel: 60 }), D({ sentido: -1, u: 415, vel: 90 })],
        textos: { inicio: 'A empieza a adelantar a un camión largo. Al fondo hay una curva: quizá ha calculado justo.', 'A:saleAdelantar': 'A sale al carril contrario: de momento no viene nadie.', 'A:apura': 'Aparece D. A, en vez de frenar, pisa a fondo. El camión reduce para dejarle hueco.', 'A:exceso': 'Ya pasa de 90: tampoco se puede superar el límite para adelantar.', 'D:deFrente': 'D tiene que frenar en su propio carril para no encontrárselo.', fin: 'Ha salido bien por un segundo y a costa de los demás. Lo correcto era frenar y volver detrás.' } },
    ],
  },
  {
    id: 'AD-03', grupo: 'adelantar', corto: 'El de delante ya avisó', titulo: 'El de delante ha puesto el intermitente izquierdo: sale él primero', via: { ...CONV }, yo: 'A', dur: 26,
    norma: 'RGC art. 84.2', fuente: 'Norma',
    variantes: [
      { n: 'Bien: A espera su turno', ok: true,
        actores: [A({ u: -152, v: 30, vel: 90, plan: [{ cuando: { t: 1.6 }, haz: 'adelanta', a: 'T' }] }), B({ u: -131, v: 30, vel: 90, luz: 'izq', plan: [{ cuando: { t: 1.3 }, haz: 'adelanta', a: 'T', avisa: 1 }] }), { id: 'T', nombre: 'Tractor', ...TRACTOR, color: VERDE, u: -112, vel: 30 }],
        textos: { inicio: 'Un tractor a 30 y dos coches detrás. B, el de delante, ya lleva el intermitente izquierdo.', 'A:esperaDelante': 'A también quiere adelantar, pero B avisó primero: tiene preferencia para salir.', 'B:saleAdelantar': 'Sale B.', 'B:adelantado': 'B ya ha vuelto a su carril.', 'A:saleAdelantar': 'Ahora sí: A comprueba, avisa y sale.', 'A:adelantado': 'A termina su adelantamiento.', fin: 'Si el de delante ya ha señalizado que va a adelantar, se le deja salir primero.' } },
      { n: 'Mal: A sale a la vez', ok: false, espera: 'choque',
        actores: [A({ u: -192, v: 80, vel: 90, atento: false, plan: [{ haz: 'adelanta', a: ['B', 'T'], mira: false, avisa: 0.3 }] }), B({ u: -131, v: 30, vel: 90, luz: 'izq', plan: [{ cuando: { t: 0.3 }, haz: 'adelanta', a: 'T', avisa: 1, mira: { atras: false } }] }), { id: 'T', nombre: 'Tractor', ...TRACTOR, color: VERDE, u: -112, vel: 30 }],
        textos: { inicio: 'Un tractor a 30 y B detrás, con el intermitente izquierdo puesto. A llega lanzado.', 'A:saleAdelantar': 'A no afloja ni mira el intermitente de B: se lanza a adelantar a los dos.', 'B:saleAdelantar': 'B, que había mirado y avisado antes, sale.', choque: 'A se lo encuentra delante sin tiempo para nada. B había señalizado primero: A tenía que esperar.', fin: 'Antes de adelantar se mira también al de delante: si ya ha avisado, la preferencia es suya.' } },
    ],
  },
  {
    id: 'AD-04', grupo: 'adelantar', corto: 'Ya me adelantan a mí', titulo: 'El de detrás ya ha empezado a adelantarme', via: { ...CONV }, yo: 'A', dur: 24,
    norma: 'RGC art. 84.3', fuente: 'Norma',
    variantes: [
      { n: 'Bien: deja pasar a C y luego sale', ok: true,
        actores: [A({ u: -140, v: 30, vel: 90, plan: [{ cuando: { t: 1.6 }, haz: 'adelanta', a: 'T' }] }), { id: 'T', nombre: 'Tractor', ...TRACTOR, color: VERDE, u: -120, vel: 30 }, C({ u: -176, carril: 'contrario', vel: 90, luz: 'izq', plan: [{ haz: 'adelanta', a: ['A', 'T'], mira: false, avisa: 0, vuelveA: 1 }] })],
        textos: { inicio: 'A va detrás de un tractor y quiere adelantar. Por el retrovisor: C ya viene adelantando.', 'A:esperaAtras': 'A mira atrás antes de salir: C ya ha empezado. Espera.', 'C:adelantado': 'C termina y vuelve a su carril.', 'A:saleAdelantar': 'Ahora el carril izquierdo está libre también por detrás: A sale.', 'A:adelantado': 'A termina su adelantamiento.', fin: 'Antes de salir se mira por el retrovisor: si otro ya te está adelantando, pasa él primero.' } },
      { n: 'Mal: sale sin mirar atrás', ok: false, espera: 'C:frenazo', dur: 14,
        actores: [A({ u: -140, v: 30, vel: 90, plan: [{ haz: 'adelanta', a: 'T', mira: { atras: false }, avisa: 0.4 }] }), { id: 'T', nombre: 'Tractor', ...TRACTOR, color: VERDE, u: -120, vel: 30 }, C({ u: -196, carril: 'contrario', vel: 90, luz: 'izq', plan: [{ haz: 'adelanta', a: ['A', 'T'], mira: false, avisa: 0, vuelveA: 1 }] })],
        textos: { inicio: 'A va detrás de un tractor y quiere adelantar. Por detrás, C ya viene adelantando.', 'A:saleAdelantar': 'A mira solo hacia delante y sale.', 'C:frenazo': 'C, que ya iba por el carril izquierdo, se lo encuentra delante y frena a fondo.', fin: 'Quien ya está adelantando tiene preferencia sobre quien quiere empezar.' } },
    ],
  },
  {
    id: 'AD-05', grupo: 'adelantar', corto: 'Volver sin cerrar', titulo: 'Volver al carril sin cerrar al adelantado', via: { ...CONV }, yo: 'A', dur: 22,
    norma: 'RGC arts. 85.3 y 53.1', fuente: 'Norma',
    variantes: [
      { n: 'Bien: vuelve con hueco', ok: true,
        actores: [A({ u: -160, v: 50, vel: 90, plan: [{ haz: 'adelanta', a: 'B' }] }), B({ tipo: 'bus', color: NARANJA, u: -128, vel: 50 })],
        textos: { inicio: 'A adelanta a un autobús. Lo importante de esta escena es la vuelta.', 'A:saleAdelantar': 'A sale y acelera.', 'A:vuelve': 'No vuelve al rebasarlo, sino cuando ve el autobús entero en el retrovisor interior. Intermitente derecho.', 'A:adelantado': 'Entra poco a poco. El autobús no ha tenido que tocar el freno.', fin: 'Se vuelve al carril de forma gradual y sin obligar al adelantado a frenar ni a apartarse.' } },
      { n: 'Mal: se mete delante y frena', ok: false, espera: 'B:alcanza',
        actores: [A({ u: -160, v: 50, vel: 90, plan: [{ haz: 'adelanta', a: 'B', vel: 72, vuelve: 1.5, durVuelta: 1.4, despues: 72 }, { haz: 'frena', dec: 4, hasta: 30 }] }), B({ tipo: 'bus', color: NARANJA, u: -128, vel: 50, reac: 0.5 })],
        textos: { inicio: 'A adelanta a un autobús. Lo importante de esta escena es la vuelta.', 'A:saleAdelantar': 'A sale y acelera.', 'A:vuelve': 'En cuanto rebasa el morro del autobús, volantazo a la derecha y, ya delante, frena.', 'B:alcanza': 'El autobús se queda sin distancia de seguridad y tiene que frenar, con pasajeros dentro.', fin: 'Rebasar no es terminar: hay que dejar hueco antes de volver y no frenar delante del adelantado.' } },
    ],
  },
  {
    id: 'AD-06', grupo: 'adelantar', corto: 'Continua y discontinua juntas', titulo: 'Línea continua pegada a una discontinua: manda la de tu lado',
    via: { ...CONV, linea: [[-85, 'mixta-'], [Infinity, 'discontinua']] }, yo: 'A', dur: 24,
    norma: 'RGC anexo I, marcas M-3.1 a M-3.3', fuente: 'Norma',
    variantes: [
      { n: 'Bien: espera a la discontinua', ok: true,
        actores: [A({ u: -155, v: 50, vel: 90, plan: [{ cuando: { t: 1.6 }, haz: 'adelanta', a: 'B' }] }), B({ tipo: 'furgo', u: -130, vel: 50 })],
        textos: { inicio: 'Dos líneas juntas en el centro. La de tu lado es continua; la del otro lado, discontinua.', 'A:esperaLinea': 'A tiene la continua a su lado: no puede cruzarla, aunque los que vienen de frente sí puedan.', 'A:saleAdelantar': 'Aquí la línea ya es discontinua para los dos sentidos: A adelanta.', 'A:adelantado': 'Terminado.', fin: 'Con dos líneas juntas, cada conductor mira la que tiene más cerca.' } },
      { n: 'Mal: cruza la continua', ok: false, espera: 'A:pisaContinua',
        actores: [A({ u: -155, v: 50, vel: 90, plan: [{ haz: 'adelanta', a: 'B', mira: { linea: false } }] }), B({ tipo: 'furgo', u: -130, vel: 50 })],
        textos: { inicio: 'Dos líneas juntas en el centro. La de tu lado es continua; la del otro lado, discontinua.', 'A:saleAdelantar': 'A ve una discontinua en el suelo y sale.', 'A:pisaContinua': 'Pero la que tenía a su lado era la continua: la ha cruzado. Infracción, aunque no venga nadie.', fin: 'La discontinua era para los del otro sentido. A tenía que esperar unos metros.' } },
    ],
  },
  {
    id: 'AD-07', grupo: 'adelantar', corto: 'Curva sin visibilidad', titulo: 'No se adelanta en una curva sin visibilidad',
    via: { ...CONV, curva: { u0: -150, u1: -40, radio: 85, lado: 'izq', vision: 55 }, linea: [[-250, 'discontinua'], [-190, 'preaviso'], [-28, 'continua'], [Infinity, 'discontinua']] }, yo: 'A', dur: 26,
    norma: 'RGC art. 87.1.a; anexo I, línea continua', fuente: 'Norma',
    variantes: [
      { n: 'Bien: espera a salir de la curva', ok: true,
        actores: [A({ u: -130, v: 50, vel: 90, plan: [{ cuando: { t: 1.6 }, haz: 'adelanta', a: 'B' }] }), B({ tipo: 'furgo', u: -105, vel: 50 }), C({ sentido: -1, u: -20, vel: 80 })],
        textos: { inicio: 'Una furgoneta lenta en una curva cerrada entre árboles: no se ve qué viene.', 'A:esperaLinea': 'Línea continua y curva sin visibilidad: A se queda detrás.', 'A:saleAdelantar': 'Pasada la curva se ve la recta entera y la línea es discontinua: ahora sí.', 'A:adelantado': 'Adelantamiento terminado.', fin: 'En una curva sin visibilidad no se adelanta: puede venir alguien que no ves, como venía C.' } },
      { n: 'Mal: adelanta en la curva', ok: false, espera: 'choque',
        actores: [A({ u: -130, v: 50, vel: 90, plan: [{ haz: 'adelanta', a: 'B', mira: false, desiste: false, avisa: 0.6 }] }), B({ tipo: 'furgo', u: -105, vel: 50 }), C({ sentido: -1, u: 30, vel: 80 })],
        textos: { inicio: 'Una furgoneta lenta en una curva cerrada entre árboles: no se ve qué viene.', 'A:saleAdelantar': 'A tiene prisa y sale a adelantar en plena curva.', 'A:pisaContinua': 'Cruza la línea continua sin ver nada de lo que viene.', 'C:frenazo': 'C aparece de frente. Los dos frenan, pero no hay metros.', choque: 'Choque frontal en plena curva.', fin: 'Si no ves el carril contrario entero durante toda la maniobra, no hay adelantamiento.' } },
    ],
  },
  {
    id: 'AD-08', grupo: 'adelantar', corto: 'Cambio de rasante', titulo: 'No se adelanta antes de un cambio de rasante',
    via: { ...CONV, rasante: { u: -70, vision: 75 }, linea: [[-235, 'discontinua'], [-170, 'preaviso'], [-70, 'mixta-'], [5, 'mixta+'], [Infinity, 'discontinua']] }, yo: 'A', dur: 24,
    norma: 'RGC art. 87.1.a; anexo I, línea continua', fuente: 'Norma',
    variantes: [
      { n: 'Bien: espera a coronar', ok: true,
        actores: [A({ u: -160, v: 50, vel: 90, plan: [{ cuando: { t: 1.6 }, haz: 'adelanta', a: 'B' }] }), B({ tipo: 'furgo', u: -135, vel: 50 }), C({ sentido: -1, u: -10, vel: 90 })],
        textos: { inicio: 'La carretera sube y, en lo alto, deja de verse. A lleva delante una furgoneta lenta.', 'A:esperaLinea': 'Antes del cambio de rasante la línea de su lado es continua: A no sale.', 'A:saleAdelantar': 'Arriba ya se ve toda la bajada, vacía, y la línea de su lado es discontinua: A adelanta.', 'A:adelantado': 'Adelantamiento terminado.', fin: 'Antes de un cambio de rasante no se adelanta: lo que viene por el otro lado no se ve, como no se veía a C.' } },
      { n: 'Mal: adelanta subiendo', ok: false, espera: 'choque',
        actores: [A({ u: -160, v: 50, vel: 90, plan: [{ haz: 'adelanta', a: 'B', mira: false, desiste: false, avisa: 0.6 }] }), B({ tipo: 'furgo', u: -135, vel: 50 }), C({ sentido: -1, u: 57, vel: 90 })],
        textos: { inicio: 'La carretera sube y, en lo alto, deja de verse. A lleva delante una furgoneta lenta.', 'A:saleAdelantar': 'A sale a adelantar cuando aún no ha llegado arriba.', 'A:pisaContinua': 'Cruza la continua de su lado.', 'C:frenazo': 'C asoma por lo alto, de frente y en su carril. Frena a fondo.', choque: 'Choque frontal en el cambio de rasante.', fin: 'La línea continua estaba ahí por eso: desde abajo no se ve lo que viene.' } },
    ],
  },
  {
    id: 'AD-09', grupo: 'adelantar', corto: 'El adelantado acelera', titulo: 'Qué debe hacer el coche al que adelantan',
    via: { ...CONV, curva: { u0: 300, u1: 560, radio: 320, lado: 'der', vision: 300 } }, yo: 'B', dur: 24,
    norma: 'RGC arts. 86.1 y 86.2', fuente: 'Norma',
    variantes: [
      { n: 'Bien: B se ciñe y no acelera', ok: true,
        actores: [A({ nombre: 'A', u: -155, v: 50, vel: 90, plan: [{ haz: 'adelanta', a: 'B', mira: { vision: false } }] }), B({ nombre: 'B (tú)', u: -130, vel: 50 })],
        textos: { inicio: 'Ahora el adelantado eres tú: vas en B y A quiere pasarte.', 'A:saleAdelantar': 'A sale a adelantar. B se arrima a su derecha y mantiene la velocidad.', 'A:vuelve': 'A ya ha pasado y vuelve con hueco.', 'A:adelantado': 'Todo ha durado unos segundos.', fin: 'Al que te adelanta se le facilita la maniobra: ceñirse a la derecha y no acelerar.' } },
      { n: 'Mal: B acelera', ok: false, espera: 'A:desiste',
        actores: [A({ nombre: 'A', u: -155, v: 50, vel: 90, plan: [{ haz: 'adelanta', a: 'B', mira: { vision: false }, reintenta: false }] }), B({ nombre: 'B (tú)', u: -130, vel: 50, facilita: false, plan: [{ cuando: { tras: 'A:saleAdelantar', mas: 2.3 }, haz: 'vel', v: 90, suceso: 'acelera' }] })],
        textos: { inicio: 'Ahora el adelantado eres tú: vas en B y A quiere pasarte.', 'A:saleAdelantar': 'A sale a adelantar.', 'B:acelera': 'A B le pica que le adelanten y acelera. A se queda en paralelo, por el carril contrario.', 'A:desiste': 'A ve que así no termina nunca y que no puede seguir por el carril contrario: frena.', 'A:detras': 'A vuelve detrás. El peligro lo ha creado B.', fin: 'Aumentar la velocidad mientras te adelantan está prohibido.' } },
      { n: 'Bien: hay peligro y B afloja', ok: true, admite: ['apura', 'deFrente'],
        actores: [A({ nombre: 'A', u: -160, v: 50, vel: 90, plan: [{ haz: 'adelanta', a: 'B', mira: { vision: false }, durVuelta: 2.2 }] }), B({ nombre: 'B (tú)', tipo: 'camion', color: ROJO, u: -120, vel: 50 }), D({ sentido: -1, u: 507, vel: 90 })],
        textos: { inicio: 'Ahora llevas un camión, B, y A te está adelantando.', 'A:saleAdelantar': 'A sale a adelantar.', 'B:afloja': 'Aparece D de frente cuando A ya va a la altura de la cabina: le es más corto terminar. B levanta el pie para que pueda meterse delante cuanto antes.', 'A:adelantado': 'A entra a tiempo gracias a B.', fin: 'Si durante el adelantamiento surge un peligro, el adelantado está obligado a reducir la velocidad.' } },
    ],
  },
  {
    id: 'AD-10', grupo: 'adelantar', corto: 'Viento al adelantar un camión', titulo: 'Viento lateral al adelantar a un camión',
    via: { ...AUTOVIA, vista: 145, viento: { de: 'der', a: 1.7 } }, yo: 'A', dur: 12,
    norma: 'Efecto físico. Se apoya en RGC arts. 85.1 y 45', fuente: 'Física (ilustrativo)',
    variantes: [
      { n: 'Bien: más despacio, dos manos y más separación', ok: true,
        actores: [A({ u: -120, carril: 2, orilla: -0.45, vel: 105, manos: 0.25, firmeza: 2.2 }), B({ tipo: 'camion', color: GRIS, u: -92, carril: 1, vel: 85 })],
        textos: { inicio: 'Autovía en zona abierta, con viento fuerte desde la derecha. A va a adelantar a un camión.', 'A:tapado': 'Al ponerse a su altura, el camión le tapa el viento: el coche tiende a irse hacia él.', 'A:rafaga': 'Al rebasar la cabina, el viento vuelve de golpe y empuja hacia la mediana.', fin: 'A lo esperaba: algo menos de velocidad, las dos manos en el volante y más separación. Apenas se ha movido.' } },
      { n: 'Mal: a tope y con una mano', ok: false, espera: 'A:seDesvia',
        actores: [A({ u: -140, carril: 2, orilla: 0.2, vel: 120, manos: 1.3, firmeza: 0.85 }), B({ tipo: 'camion', color: GRIS, u: -92, carril: 1, vel: 85 })],
        textos: { inicio: 'Autovía en zona abierta, con viento fuerte desde la derecha. A va a adelantar a un camión.', 'A:tapado': 'El camión le tapa el viento y A, que iba corrigiendo hacia la derecha, se va hacia él.', 'A:seDesvia': 'El coche se desvía más de medio metro antes de que A reaccione.', 'A:rafaga': 'Al rebasar la cabina, el viento vuelve de golpe: ahora hacia la mediana.', fin: 'El coche ha hecho una «ese». Con viento lateral: menos velocidad, dos manos y más separación al adelantar camiones.' } },
    ],
  },
];

// ---------- Autopista y autovía ----------
const ACEL = { ...AUTOVIA, aceleracion: { u0: -70, u1: 50, cuna: 70 } };
const DECEL = { ...AUTOVIA, deceleracion: { u0: -40, u1: 70, cuna: 60 } };
const PASADA = { ...AUTOVIA, deceleracion: { u0: -210, u1: -100, cuna: 60 } };      // la salida se separa en u = −100 y el cebreado llega hasta u = 0, más o menos
// columna de coches en una retención: us = dónde va cada uno
const columna = (pref, carril, us, x = {}) => us.map((u, i) => coche(pref + (i + 1), { carril, u, ...x, ...(typeof x.cada === 'function' ? x.cada(i) : {}) }));
const quita = ({ cada, ...x }) => x;
const fila = (pref, carril, us, x = {}) => columna(pref, carril, us, x).map(quita);
const orillar = (cuanto, t = 0.4) => ({ cada: i => ({ plan: [{ cuando: { t: t + i * 0.35 }, haz: 'carril', orilla: cuanto, int: false, cede: false, dur: 3 }] }) });

const CAMIONES = [-100, -158, -216, -274].map((u, i) => ({ id: 'K' + (i + 1), nombre: 'Camión', tipo: 'camion', color: [GRIS, BLANCO, NARANJA, GRIS][i], u, carril: 1, vel: 85, distancia: 1.5 }));

const AUTOPISTA = [
  {
    id: 'AU-01', grupo: 'autovia', corto: 'Carril de aceleración', titulo: 'Entrar en la autovía por el carril de aceleración', via: { ...ACEL }, yo: 'A', dur: 18,
    norma: 'RGC arts. 72.1, 72.4, 57.1.d y 49.1', fuente: 'Norma',
    variantes: [
      { n: 'Bien: acelera, mira y entra', ok: true,
        actores: [A({ u: -150, carril: 'acel', v: 60, vel: 60, plan: [{ cuando: { u: -112 }, haz: 'vel', v: 100, suceso: 'acelera' }, { cuando: { u: -72 }, haz: 'carril', a: 1, ajusta: true, avisa: 1.5, suceso: 'entra' }] }), B({ u: -62, carril: 1, vel: 100 }), C({ u: -262, carril: 1, vel: 100 })],
        textos: { inicio: 'A llega por el ramal de entrada. Por el carril derecho de la autovía vienen B y, más atrás, C.', 'A:acelera': 'Desde el principio del carril, A mira por el retrovisor y ve el hueco entre B y C. Acelera.', 'A:entra': 'Con el intermitente puesto y ya casi a la velocidad de los demás, entra en el hueco.', fin: 'El carril de aceleración es para igualar la velocidad. Quien entra cede el paso a los que ya circulan.' } },
      { n: 'Mal: entra despacio y sin mirar', ok: false, espera: 'C:frenazo',
        actores: [A({ u: -150, carril: 'acel', v: 50, vel: 50, plan: [{ cuando: { u: -72 }, haz: 'carril', a: 1, cede: false, avisa: 0.3, dur: 2.2, suceso: 'entra' }] }), B({ u: -62, carril: 1, vel: 100 }), C({ u: -285, carril: 1, vel: 100, reac: 1 })],
        textos: { inicio: 'A llega por el ramal de entrada. Por el carril derecho de la autovía vienen B y, más atrás, C.', 'A:entra': 'A no acelera ni mira: nada más empezar el carril se mete en la autovía a 50.', 'C:frenazo': 'C venía a 100 y se lo encuentra delante: frena a fondo.', choque: 'Alcance. A tenía que ceder el paso y entrar con velocidad.', fin: 'Entrar a 50 donde se circula a 100 es poner un obstáculo en el carril.' } },
    ],
  },
  {
    id: 'AU-02', grupo: 'autovia', corto: 'Sin hueco para entrar', titulo: 'Carril de aceleración sin hueco: esperar al principio, no al final', via: { ...ACEL }, yo: 'A', dur: 28,
    norma: 'RGC art. 72.4', fuente: 'Norma',
    variantes: [
      { n: 'Bien: espera al principio del carril', ok: true,
        actores: [A({ u: -128, carril: 'acel', v: 50, vel: 50, plan: [{ cuando: { u: -112 }, haz: 'para', u: -60, hasta: { libre: { carril: 1, det: 220, del: 45 } }, suceso: 've' }, { haz: 'vel', v: 100, suceso: 'arranca' }, { cuando: { u: -25 }, haz: 'carril', a: 1, ajusta: true, avisa: 2, suceso: 'entra' }] }),
          ...CAMIONES],
        textos: { inicio: 'A quiere entrar en la autovía, pero por el carril derecho viene una fila de camiones.', 'A:ve': 'Desde el principio del carril ya se ve que no hay hueco. A frena aquí, no al final.', 'A:para': 'Detenido al principio del carril, con todo el carril por delante.', 'A:arranca': 'Pasa el último camión. A usa todo el carril para acelerar.', 'A:entra': 'Entra ya con velocidad, detrás de los camiones.', fin: 'Si no hay hueco, se espera al principio del carril de aceleración, incluso parado. Así queda carril para coger velocidad.' } },
      { n: 'Mal: llega hasta el final y se queda parado', ok: false, espera: 'D:frenazo',
        actores: [A({ u: -128, carril: 'acel', v: 60, vel: 60, plan: [{ cuando: { u: -70 }, haz: 'luces', que: 'izq', suceso: 'sigue' }, { haz: 'para', u: 66, seg: 1.5, hasta: { libre: { carril: 1, det: 62, del: 24 } } }, { haz: 'luces', que: null }, { haz: 'carril', a: 1, cede: false, avisa: 0.4, dur: 2.6, suceso: 'entra' }, { haz: 'vel', v: 100 }] }),
          ...CAMIONES, D({ u: -528, carril: 1, vel: 100 })],
        textos: { inicio: 'A quiere entrar en la autovía, pero por el carril derecho viene una fila de camiones.', 'A:sigue': 'No hay hueco, y A sigue avanzando por el carril de aceleración con el intermitente puesto.', 'A:para': 'Se le acaba el carril: parado al final, sin un metro para acelerar.', 'A:entra': 'Sale desde parado, a 20 por hora, a un carril donde se circula a 100.', 'D:frenazo': 'D llega a su velocidad y tiene que frenar a fondo.', choque: 'Alcance.', fin: 'Parar al final del carril de aceleración obliga a entrar casi parado. Se espera al principio.' } },
    ],
  },
  {
    id: 'AU-03', grupo: 'autovia', corto: 'Volver a la derecha', titulo: 'Después de adelantar, vuelta al carril derecho', via: { ...AUTOVIA }, yo: 'A', dur: 16,
    norma: 'RGC arts. 31.1, 82.1 y 83.1', fuente: 'Norma',
    variantes: [
      { n: 'Bien: adelanta y vuelve a la derecha', ok: true,
        actores: [A({ u: -150, carril: 2, vel: 120, plan: [{ cuando: { delante: ['B', 30] }, haz: 'carril', a: 1, avisa: 1.2, suceso: 'vuelve', sucesoFin: 'yaDerecha' }] }), B({ tipo: 'camion', color: GRIS, u: -150, carril: 1, vel: 85 }), C({ u: -230, carril: 2, vel: 120 })],
        textos: { inicio: 'A adelanta a un camión por el carril izquierdo. Detrás viene C a la misma velocidad.', 'A:vuelve': 'Camión rebasado con margen: intermitente derecho y de vuelta al carril derecho.', 'A:yaDerecha': 'El carril izquierdo queda libre para C, que venía detrás.', fin: 'En autovía se circula por el carril derecho. El izquierdo es para adelantar, no para quedarse.' } },
      { n: 'Mal: se queda en el izquierdo', ok: false, espera: 'C:alcanza',
        actores: [A({ u: -120, carril: 2, vel: 100 }), B({ tipo: 'camion', color: GRIS, u: -170, carril: 1, vel: 85 }), C({ u: -232, carril: 2, vel: 120 })],
        textos: { inicio: 'A ya ha adelantado al camión, pero sigue por el carril izquierdo a 100. El derecho está vacío.', 'C:alcanza': 'C llega a 120 y se encuentra el carril izquierdo ocupado por alguien que no adelanta a nadie. Tiene que frenar.', fin: 'A está en infracción: sin nadie a quien adelantar, su sitio es el carril derecho. Y C no puede adelantarle por la derecha.' } },
    ],
  },
  {
    id: 'AU-04', grupo: 'autovia', corto: 'Coche lento en el carril central', titulo: 'Tres carriles y un coche lento por el central: se le adelanta por la izquierda', via: { ...AUTOVIA, carriles: 3 }, yo: 'A', dur: 18,
    norma: 'RGC arts. 82 y 31.1', fuente: 'Norma',
    variantes: [
      { n: 'Bien: por la izquierda', ok: true,
        actores: [A({ u: -190, carril: 2, vel: 115, plan: [{ haz: 'adelanta', a: 'B', avisa: 1.2 }, { haz: 'carril', a: 1, avisa: 1.5, suceso: 'derecha' }] }), B({ u: -130, carril: 2, vel: 75 })],
        textos: { inicio: 'B va despacio por el carril central con el derecho vacío. A lo alcanza.', 'A:saleAdelantar': 'B está mal colocado, pero eso no cambia la regla: A lo adelanta por la izquierda.', 'A:vuelve': 'Rebasado con margen, vuelve hacia la derecha.', 'A:derecha': 'Y sigue hasta el carril derecho, que está libre.', fin: 'Se adelanta por la izquierda, también cuando el otro circula mal por el carril central.' } },
      { n: 'Mal: intenta pasarle por la derecha', ok: false, espera: 'A:frenazo',
        actores: [A({ u: -190, carril: 2, vel: 115, plan: [{ cuando: { t: 0.2 }, haz: 'carril', a: 1, avisa: 0.8, dur: 2.4, suceso: 'derecha' }] }), B({ u: -130, carril: 2, vel: 75, plan: [{ cuando: { cerca: ['A', 46], t: 1 }, haz: 'carril', a: 1, cede: false, avisa: 1.3, suceso: 'vuelve' }] })],
        textos: { inicio: 'B va despacio por el carril central con el derecho vacío. A lo alcanza.', 'A:derecha': 'A se cambia al carril derecho para pasarle por ahí.', 'B:vuelve': 'B, justo entonces, se acuerda de que debe ir por la derecha y empieza a cambiarse.', 'A:frenazo': 'A se lo encuentra entrando en su carril y frena a fondo.', choque: 'Golpe lateral. Nadie espera que le adelanten por la derecha.', fin: 'Fuera de poblado, por la derecha no se adelanta: el otro puede volver a su derecha en cualquier momento.' } },
    ],
  },
  {
    id: 'AU-05', grupo: 'autovia', corto: 'Carril de emergencia (2 carriles)', titulo: 'Retención en autovía de dos carriles: abrir el carril de emergencia', via: { ...AUTOVIA, vista: 110 }, yo: 'A', dur: 24,
    norma: 'RGC art. 32.1 (en vigor desde el 1/10/2026)', fuente: 'Norma',
    variantes: [
      { n: 'Bien: cada fila a su lado', ok: true,
        actores: [...fila('I', 2, [44, 26, -10, -28, -46], { vel: 6, ...orillar(-0.9) }), A({ u: 8, carril: 2, vel: 6, plan: [{ cuando: { t: 0.8 }, haz: 'carril', orilla: -0.9, int: false, cede: false, dur: 3, suceso: 'seOrilla' }] }),
          ...fila('R', 1, [52, 34, 16, -2, -20, -38], { vel: 6, ...orillar(0.8) }), { id: 'M', nombre: 'Ambulancia', ...AMBULANCIA, color: BLANCO, u: -175, carril: 1.5, vel: 50, luz: 'emerg', plan: [{ cuando: { u: -60 }, haz: 'luces', que: 'emerg', suceso: 'llega' }, { cuando: { u: 60 }, haz: 'luces', que: 'emerg', suceso: 'pasa' }] }],
        textos: { inicio: 'Retención: los dos carriles van a paso de persona. Todavía no se oye ninguna sirena.', 'A:seOrilla': 'Sin esperar a que llegue nadie, la fila izquierda se arrima a la izquierda y la derecha, a la derecha.', 'M:llega': 'Llega una ambulancia: tiene un pasillo abierto por el centro.', 'M:pasa': 'Pasa sin frenar.', fin: 'En cuanto el tráfico se para o va a paso de persona, se abre el carril de emergencia: con dos carriles, por el centro.' } },
      { n: 'Mal: A no se aparta', ok: false, espera: 'M:alcanza',
        actores: [...fila('I', 2, [44, 26, -10, -28, -46], { vel: 6, ...orillar(-0.9) }), A({ u: 8, carril: 2, vel: 6, plan: [{ cuando: { tras: 'M:alcanza', mas: 3 }, haz: 'carril', orilla: -0.9, int: false, cede: false, dur: 3, suceso: 'seOrilla' }] }),
          ...fila('R', 1, [52, 34, 16, -2, -20, -38], { vel: 6, ...orillar(0.8) }), { id: 'M', nombre: 'Ambulancia', ...AMBULANCIA, color: BLANCO, u: -175, carril: 1.5, vel: 50, luz: 'emerg', hueco0: 4 }],
        textos: { inicio: 'Retención: los dos carriles van a paso de persona. Todos se arriman a su lado menos A.', 'M:alcanza': 'Llega la ambulancia y el pasillo se cierra justo en el coche de A. Tiene que frenar.', 'A:seOrilla': 'A se aparta ahora, con la ambulancia pegada detrás. Segundos perdidos.', fin: 'El carril de emergencia se abre antes de que llegue la ambulancia, no cuando ya está detrás.' } },
    ],
  },
  {
    id: 'AU-06', grupo: 'autovia', corto: 'Carril de emergencia (3 carriles)', titulo: 'Con tres carriles, el pasillo va entre el izquierdo y el central', via: { ...AUTOVIA, carriles: 3, vista: 110 }, yo: 'A', dur: 24,
    norma: 'RGC art. 32.1 (en vigor desde el 1/10/2026)', fuente: 'Norma',
    variantes: [
      { n: 'Bien: solo el izquierdo va a la izquierda', ok: true,
        actores: [...fila('I', 3, [40, 22, 4, -14, -32, -50], { vel: 6, ...orillar(-0.9) }), ...fila('C', 2, [48, 30, -6, -24, -42], { vel: 6, ...orillar(0.8) }), A({ u: 12, carril: 2, vel: 6, plan: [{ cuando: { t: 0.8 }, haz: 'carril', orilla: 0.8, int: false, cede: false, dur: 3, suceso: 'seOrilla' }] }),
          ...fila('R', 1, [44, 26, 8, -10, -28, -46], { vel: 6, ...orillar(0.8) }), { id: 'P', nombre: 'Policía', ...POLICIA, color: BLANCO, u: -175, carril: 2.5, vel: 50, luz: 'emerg', plan: [{ cuando: { u: -60 }, haz: 'luces', que: 'emerg', suceso: 'llega' }, { cuando: { u: 60 }, haz: 'luces', que: 'emerg', suceso: 'pasa' }] }],
        textos: { inicio: 'Retención en tres carriles. A va por el central.', 'A:seOrilla': 'El carril izquierdo se arrima a la izquierda. Todos los demás, también el central, a la derecha.', 'P:llega': 'Llega un coche de policía: el pasillo está entre el carril izquierdo y el central.', 'P:pasa': 'Pasa sin detenerse.', fin: 'Con tres carriles o más, el carril de emergencia se abre entre el de más a la izquierda y el siguiente.' } },
      { n: 'Mal: A se va hacia la izquierda', ok: false, espera: 'P:alcanza',
        actores: [...fila('I', 3, [40, 22, 4, -14, -32, -50], { vel: 6, ...orillar(-0.9) }), ...fila('C', 2, [48, 30, -6, -24, -42], { vel: 6, ...orillar(0.8) }), A({ u: 12, carril: 2, vel: 6, plan: [{ cuando: { t: 0.8 }, haz: 'carril', orilla: -0.8, int: false, cede: false, dur: 3, suceso: 'seOrilla' }, { cuando: { tras: 'P:alcanza', mas: 3 }, haz: 'carril', orilla: 0.8, int: false, cede: false, dur: 3, suceso: 'corrige' }] }),
          ...fila('R', 1, [44, 26, 8, -10, -28, -46], { vel: 6, ...orillar(0.8) }), { id: 'P', nombre: 'Policía', ...POLICIA, color: BLANCO, u: -175, carril: 2.5, vel: 50, luz: 'emerg', hueco0: 4 }],
        textos: { inicio: 'Retención en tres carriles. A va por el central.', 'A:seOrilla': 'A cree que el pasillo va por el centro y se arrima a la izquierda: justo donde tiene que quedar el hueco.', 'P:alcanza': 'El coche de policía se encuentra el pasillo tapado por A.', 'A:corrige': 'A rectifica hacia la derecha. Tarde.', fin: 'Solo el carril de más a la izquierda se aparta a la izquierda. El resto, a la derecha.' } },
    ],
  },
  {
    id: 'AU-07', grupo: 'autovia', corto: 'Cola de una retención', titulo: 'Llegar a la cola de una retención', via: { ...AUTOVIA, vmax: 100 }, yo: 'A', dur: 20,
    norma: 'RGC arts. 53.1, 54.1 y 109.2.c', fuente: 'Norma',
    variantes: [
      { n: 'Bien: frena pronto y avisa', ok: true,
        actores: [A({ u: -142, carril: 1, vel: 100, hueco0: 5, plan: [{ cuando: { u: -112 }, haz: 'luces', que: 'emerg', suceso: 'avisa' }, { cuando: { parado: 'A' }, haz: 'luces', que: 'emerg', suceso: 'parado' }] }), C({ tipo: 'camion', color: NARANJA, u: -235, carril: 1, vel: 85 }),
          ...fila('Q', 1, [72, 79.5, 87, 94.5], { parado: true }), ...fila('W', 2, [70, 77.5, 85, 92.5], { parado: true })],
        textos: { inicio: 'Autovía con tráfico. Al fondo, los coches están parados. Detrás de A viene un camión.', 'A:avisa': 'A ve la cola de lejos y frena poco a poco: las luces de freno ya avisan. Enciende también las de emergencia, como refuerzo (consejo).', 'C:alcanza': 'El camión ve el aviso y empieza a frenar con tiempo.', 'A:parado': 'A se detiene con las luces de emergencia puestas y deja unos metros con el último coche: su hueco de escape.', fin: 'A una retención se llega frenando pronto, avisando a los de detrás y dejando hueco delante.' } },
      { n: 'Mal: llega distraído', ok: false, espera: 'choque',
        actores: [A({ u: -142, carril: 1, vel: 100, alcance: 44 }), C({ tipo: 'camion', color: NARANJA, u: -235, carril: 1, vel: 85 }),
          ...fila('Q', 1, [72, 79.5, 87, 94.5], { parado: true }), ...fila('W', 2, [70, 77.5, 85, 92.5], { parado: true })],
        textos: { inicio: 'Autovía con tráfico. Al fondo, los coches están parados. Detrás de A viene un camión.', 'A:frenazo': 'A iba mirando otra cosa. Cuando levanta la vista, la cola está encima: frenazo.', choque: 'No hay metros: alcance al último coche de la cola.', fin: 'A 100 km/h se recorren casi 28 metros cada segundo. Un despiste de tres segundos son más de 80 metros a ciegas.' } },
    ],
  },
  {
    id: 'AU-08', grupo: 'autovia', corto: 'Avería', titulo: 'Avería en autovía: al arcén y con las luces de emergencia', via: { ...AUTOVIA, vmax: 120 }, yo: 'A', dur: 24,
    norma: 'RGC arts. 130.2, 130.3, 130.4 y 109.2.c. Para los que pasan, art. 88.1 (1/10/2026): pendiente de confirmar si se aplica con el coche en el arcén', fuente: 'Norma',
    variantes: [
      { n: 'Bien: al arcén derecho', ok: true,
        actores: [A({ u: -170, carril: 1, vel: 90, averiado: true, plan: [{ cuando: { u: -128 }, haz: 'luces', que: 'emerg', suceso: 'averia' }, { haz: 'vel', v: 30 }, { cuando: { tras: 'A:averia', mas: 3.2 }, haz: 'carril', a: 'arcen', orilla: 0.3, int: false, cede: false, dur: 4, suceso: 'arcen' }, { haz: 'para', ya: true, dec: 2 }] }),
          B({ u: -262, carril: 1, vel: 100, plan: [{ cuando: { tras: 'A:averia', mas: 0.2 }, haz: 'carril', a: 2, suceso: 'seAparta' }] }),
          D({ u: -560, carril: 1, vel: 95, plan: [{ cuando: { cerca: ['A', 190] }, haz: 'carril', a: 2, suceso: 'seAparta' }] })],
        textos: { inicio: 'A circula por la autovía y el coche empieza a fallar.', 'A:averia': 'Luces de emergencia enseguida, para que los de detrás lo sepan.', 'B:seAparta': 'B lo ve y se cambia al carril izquierdo.', 'A:arcen': 'Con lo que le queda de inercia, A sale del carril hacia el arcén derecho.', 'A:para': 'Parado lo más a la derecha posible. Luz V-16 en el techo; los ocupantes salen por el lado contrario al tráfico y esperan fuera de la carretera, no en el arcén. Solo si salir es peligroso, se quedan dentro con el cinturón.', 'D:seAparta': 'D pasa dejando un carril entero y sin correr.', fin: 'Con avería: fuera de los carriles cuanto antes, luces de emergencia y nadie andando por la calzada ni por el arcén.' } },
      { n: 'Mal: se para en el carril', ok: false, espera: 'B:frenazo',
        actores: [A({ u: -170, carril: 1, vel: 90, averiado: true, plan: [{ cuando: { u: -128 }, haz: 'para', ya: true, dec: 3.2, suceso: 'averia' }] }),
          B({ u: -204, carril: 1, vel: 90, distancia: 1, alcance: 24 })],
        textos: { inicio: 'A circula por la autovía y el coche empieza a fallar.', 'A:averia': 'A se asusta y frena en su carril, sin luces de emergencia y sin apartarse.', 'B:frenazo': 'B venía cerca y no esperaba un coche parándose en mitad de la autovía: frena a fondo.', 'A:para': 'A queda detenido en el carril derecho de una autovía.', choque: 'Alcance.', fin: 'Un coche parado en un carril de autovía es un peligro enorme. Había arcén: hay que llegar a él.' } },
    ],
  },
  {
    id: 'AU-09', grupo: 'autovia', corto: 'Carril de deceleración', titulo: 'Salir de la autovía: se frena en el carril de deceleración', via: { ...DECEL }, yo: 'A', dur: 16,
    norma: 'RGC arts. 77, 74.2 y 53.1', fuente: 'Norma',
    variantes: [
      { n: 'Bien: entra pronto y frena dentro', ok: true,
        actores: [A({ u: -180, carril: 1, vel: 100, plan: [{ cuando: { u: -140 }, haz: 'luces', que: 'der', suceso: 'avisa' }, { cuando: { u: -84 }, haz: 'carril', a: 'decel', int: false, cede: false, dur: 3, suceso: 'entra' }, { haz: 'luces', que: null }, { haz: 'vel', v: 60, suceso: 'frena' }] }), C({ u: -246, carril: 1, vel: 100 })],
        textos: { inicio: 'A va a tomar la próxima salida. Detrás viene C, que sigue por la autovía.', 'A:avisa': 'Ya iba por el carril derecho. Intermitente con tiempo, sin tocar el freno.', 'A:entra': 'Entra en el carril de deceleración en cuanto empieza, a la velocidad que llevaba.', 'A:frena': 'Y es aquí dentro donde frena. C ni se ha enterado.', fin: 'Para salir: carril derecho con antelación, entrar cuanto antes en el de deceleración y frenar ya dentro de él.' } },
      { n: 'Mal: frena en la autovía', ok: false, espera: 'C:alcanza',
        actores: [A({ u: -180, carril: 1, vel: 100, plan: [{ cuando: { u: -140 }, haz: 'vel', v: 55, suceso: 'frena' }, { cuando: { u: -70 }, haz: 'carril', a: 'decel', avisa: 0.5, cede: false, dur: 3, suceso: 'entra' }] }), C({ u: -252, carril: 1, vel: 100 })],
        textos: { inicio: 'A va a tomar la próxima salida. Detrás viene C, que sigue por la autovía.', 'A:frena': 'A empieza a frenar en el carril de la autovía, mucho antes de la salida.', 'C:alcanza': 'C se le echa encima y tiene que frenar también, sin saber por qué.', 'A:entra': 'A entra en el carril de deceleración cuando ya casi no le hace falta.', fin: 'El carril de deceleración está para frenar ahí, no en la autovía.' } },
      { n: 'Mal: desde el izquierdo, a última hora', ok: false, espera: 'B:frenazo',
        actores: [A({ u: -140, carril: 2, vel: 110, plan: [{ cuando: { u: -62 }, haz: 'carril', a: 'decel', cede: false, avisa: 0.3, dur: 2.6, sigue: true, suceso: 'cruza' }, { haz: 'frena', dec: 4.4, hasta: 60 }] }), B({ u: -150, carril: 1, vel: 100, reac: 0.6 })],
        textos: { inicio: 'A va por el carril izquierdo y su salida está ahí mismo. B circula por el derecho.', 'A:cruza': 'A se acuerda tarde y cruza de golpe el carril derecho hacia la salida, frenando.', 'B:frenazo': 'B se lo encuentra cruzado delante y frena a fondo.', choque: 'Golpe.', fin: 'La salida se prepara con tiempo desde el carril derecho. Si no llegas, sigues hasta la siguiente.' } },
    ],
  },
  {
    id: 'AU-10', grupo: 'autovia', corto: 'Me he pasado la salida', titulo: 'Me he pasado la salida: se sigue hasta la siguiente', via: { ...PASADA }, yo: 'A', dur: 20,
    norma: 'RGC arts. 80.3, 79.1 y 147.2.d', fuente: 'Norma',
    variantes: [
      { n: 'Bien: sigue hasta la siguiente', ok: true, dur: 11,
        actores: [A({ u: -72, carril: 1, vel: 100, plan: [{ cuando: { u: -38 }, haz: 'luces', que: null, suceso: 'sigue' }, { cuando: { u: 95 }, haz: 'luces', que: null, suceso: 'lejos' }] }), B({ tipo: 'camion', color: GRIS, u: -140, carril: 1, vel: 90 }), D({ u: -130, carril: 'decel', vel: 80, plan: [{ cuando: { u: -90 }, haz: 'vel', v: 60 }] })],
        textos: { inicio: 'Esa era la salida de A, y se da cuenta cuando ya está encima del cebreado. D sí la toma.', 'A:sigue': 'A no frena ni da un volantazo: sigue por su carril.', 'A:lejos': 'Dará la vuelta en la siguiente salida. Son unos minutos.', fin: 'En autovía no se da marcha atrás ni se cruza el cebreado. Si te pasas la salida, sigues hasta la próxima.' } },
      { n: 'Mal: frena y recula por el arcén', ok: false, espera: 'A:atras',
        actores: [A({ u: -100, carril: 1, vel: 100, plan: [{ cuando: { u: -56 }, haz: 'carril', a: 'arcen', int: false, cede: false, dur: 3.2, sigue: true, suceso: 'frena' }, { haz: 'para', ya: true, dec: 4.8, seg: 1.2 }, { haz: 'atras', m: 45, v: 14 }] }), B({ tipo: 'camion', color: GRIS, u: -142, carril: 1, vel: 90 })],
        textos: { inicio: 'Esa era la salida de A, y se da cuenta cuando ya está encima del cebreado.', 'A:frena': 'A frena en seco delante de un camión y se echa al arcén.', 'B:alcanza': 'El camión, que venía detrás, tiene que frenar.', 'A:atras': 'Y empieza a recular hacia la salida: marcha atrás en una autovía.', choque: 'Alcance.', fin: 'La marcha atrás está prohibida en autopistas y autovías, también por el arcén.' } },
      { n: 'Mal: volantazo por el cebreado', ok: false, espera: 'A:frenazo',
        actores: [A({ u: -95, carril: 1, vel: 100, plan: [{ cuando: { u: -66 }, haz: 'carril', a: 'decel', int: false, cede: false, dur: 2.2, suceso: 'cruza' }] }), B({ tipo: 'camion', color: GRIS, u: -163, carril: 1, vel: 90 }), D({ u: -56, carril: 'decel', vel: 70, plan: [{ cuando: { u: -30 }, haz: 'vel', v: 55 }] })],
        textos: { inicio: 'Esa era la salida de A, y se da cuenta cuando ya está encima del cebreado. D sí la toma.', 'A:cruza': 'A da un volantazo y cruza el cebreado hacia el ramal.', 'A:frenazo': 'Y se encuentra encima de D, que salía correctamente y ya iba frenando: frenazo.', choque: 'Golpe en la entrada del ramal.', fin: 'En el cebreado no se entra. La salida ya estaba perdida.' } },
    ],
  },
];

export const ESCENAS_TRAMOS = [...ADELANTAR, ...AUTOPISTA];
export const GRUPOS_TRAMOS = [{ id: 'adelantar', nombre: 'Adelantar en doble sentido' }, { id: 'autovia', nombre: 'Autopista y autovía' }];

// escenas_animales.js — grupo «Animales» (AN-01 a AN-10; grupo 8 de GRUPOS_de_casos.md, RGC arts. 66 y 126 a 128). Motor: tramos.js (esc.via).
// Los casos salen de catalogo_3_resto_y_fisica.md (NOR-080 y NOR-081) y de CAMBIOS_reglamento_2025_2026.md (art. 85.4). Textos propios.
// PENDIENTE DE REVISAR POR UN PROFESOR DE AUTOESCUELA. Las distancias y velocidades de los animales son orientativas.
// Señales: P-24 (animales en libertad) en AN-01 y P-23 (animales domésticos) con su panel «CAÑADA» debajo en AN-04 (art. 66.2).
// espera: suceso que tiene que darse en una versión «mal»; admite: sucesos de apuro que en una versión «bien» son parte de la lección.
const AZUL = 0x2f6fde, ROJO = 0xd6453a, VERDE = 0x3aa655, PARDO = 0x7a5a3a, LANA = 0xe6dfcf;
const A = x => ({ id: 'A', nombre: 'A (tú)', tipo: 'turismo', color: AZUL, ...x });
const B = x => ({ id: 'B', nombre: 'B', tipo: 'turismo', color: ROJO, ...x });
const C = x => ({ id: 'C', nombre: 'C', tipo: 'turismo', color: VERDE, ...x });
const ciervo = x => ({ id: 'V', nombre: 'Ciervo', tipo: 'ciervo', color: PARDO, ...x });
const jinete = x => ({ id: 'J', nombre: 'Jinete', tipo: 'jinete', color: PARDO, ...x });
const oveja = (n, camino, x) => ({ id: 'O' + n, nombre: 'Oveja', tipo: 'oveja', color: LANA, camino, ...x });
const pastor = (camino, x) => ({ id: 'P', nombre: 'Pastor', tipo: 'peaton', color: PARDO, camino, ...x });
const marca = (cuando, suceso) => ({ cuando, haz: 'luces', que: null, suceso });
const CONV = { clase: 'convencional', vmax: 90, vista: 130 };
// rebaño que cruza de derecha a izquierda, detrás del pastor
const cruzan = (u, t0, vel = 5) => [pastor([[u, 4.4], [u, -9]], { vel, t0 }), ...[0, 1, 2, 3, 4, 5].map(i => oveja(i + 1, [[u + (i % 2 ? 1.6 : -1.4), 6 + i * 1.1], [u + (i % 2 ? 1.6 : -1.4), -7 - (5 - i) * 0.85]], { vel, t0 }))];
// rebaño que va por la mitad derecha de la calzada, en el sentido de A
const van = (u, largo, vel = 4) => [...[0, 1, 2, 3, 4].map(i => oveja(i + 1, [[u + i * 2, i % 2 ? 2.2 : 3.4], [u + i * 2 + largo, i % 2 ? 2.2 : 3.4]], { vel })), pastor([[u - 2.5, 3.2], [u - 2.5 + largo, 3.2]], { vel })];

export const GRUPOS_ANIMALES = [{ id: 'animales', nombre: 'Animales' }];
export const ESCENAS_ANIMALES = [
  {
    id: 'AN-01', grupo: 'animales', corto: 'Ciervo en la carretera', titulo: 'Zona de animales sueltos: sale un ciervo', via: { ...CONV, senales: [{ tipo: 'P-24', u: -95, s: 1 }] }, yo: 'A', dur: 20,
    norma: 'RGC arts. 45 y 46.1.c', fuente: 'Norma',
    variantes: [
      { n: 'Bien: afloja al ver la señal', ok: true,
        actores: [A({ u: -120, v: 85, vel: 85, margen: 6, plan: [{ cuando: { u: -100 }, haz: 'vel', v: 50, suceso: 'senal' }] }), ciervo({ camino: [[30, 9], [31, -10]], vel: 14, cuando: { cerca: ['A', 88] } })],
        cola: 5, textos: { inicio: 'Carretera entre monte. Una señal avisa de animales en libertad.', 'A:senal': 'A baja la velocidad y mira los bordes.', 'V:cruza': 'Sale un ciervo. A tiene sitio para frenar sin salirse de su carril.', 'V:llega': 'El ciervo ha pasado. A sigue despacio.', fin: 'La señal no dice que haya un animal. Dice que aquí suelen salir: menos velocidad y ojos en los bordes.' } },
      { n: 'Mal: sigue a 90', ok: false, espera: 'choque',
        actores: [A({ u: -125, vel: 90, reac: 1.2 }), ciervo({ camino: [[30, 7], [31, -10]], vel: 16, cuando: { cerca: ['A', 40] } })],
        textos: { inicio: 'Carretera entre monte. Una señal avisa de animales en libertad. A no afloja.', 'V:cruza': 'Sale un ciervo a cuarenta metros.', choque: 'A 90 no da tiempo ni a frenar.', fin: 'A esa velocidad se recorren unos 25 metros cada segundo. La señal estaba para esto.' } },
    ],
  },
  {
    id: 'AN-02', grupo: 'animales', corto: 'Detrás viene otro', titulo: 'Ha cruzado un ciervo: puede venir otro detrás', via: { ...CONV }, yo: 'A', dur: 22,
    norma: 'RGC arts. 45 y 46.1.c', fuente: 'Consejo de seguridad',
    variantes: [
      { n: 'Bien: espera un momento', ok: true,
        actores: [A({ u: -100, vel: 50, margen: 2, plan: [{ haz: 'para', u: 18, hasta: { tras: 'W:llega' } }] }), ciervo({ camino: [[30, 8], [31, -10]], vel: 14, cuando: { cerca: ['A', 75] } }), ciervo({ id: 'W', nombre: 'Otro ciervo', camino: [[28, 9], [29, -10]], vel: 14, cuando: { tras: 'V:llega', mas: 4.4 } })],
        textos: { inicio: 'A va a 50 por una carretera entre monte.', 'V:cruza': 'Cruza un ciervo. A frena.', 'W:cruza': 'Y ahí viene el segundo.', 'V:llega': 'Ha pasado, pero A no arranca: mira hacia el lado por donde ha salido.', fin: 'Muchos animales van en grupo. Si pasa uno, cuenta con que venga otro.' } },
      { n: 'Mal: acelera en cuanto pasa el primero', ok: false, espera: 'choque',
        actores: [A({ u: -100, vel: 60, margen: 2, reac: 1.2 }), ciervo({ camino: [[30, 8], [31, -10]], vel: 17, cuando: { cerca: ['A', 116] } }), ciervo({ id: 'W', nombre: 'Otro ciervo', camino: [[28, 6], [29, -10]], vel: 17, cuando: { cerca: ['A', 25] } })],
        textos: { inicio: 'A va a 60 por una carretera entre monte.', 'V:cruza': 'Cruza un ciervo. A levanta el pie.', 'V:llega': 'Ya ha pasado: A acelera. Pero viene otro.', choque: 'A ya no lo esperaba.', fin: 'Si cruza un animal, lo normal es que venga otro detrás. El primero era el aviso.' } },
    ],
  },
  {
    id: 'AN-03', grupo: 'animales', corto: 'Frenar, no esquivar', titulo: 'Un animal delante y un coche de frente: sin volantazo', via: { ...CONV }, yo: 'A', dur: 18,
    norma: 'RGC art. 45. No dar un volantazo es un consejo de seguridad', fuente: 'Consejo de seguridad',
    variantes: [
      { n: 'Bien: frena recto en su carril', ok: true, admite: ['frenazo'],
        actores: [A({ u: -110, vel: 75, margen: 1.5, reac: 0.7 }), ciervo({ camino: [[30, 6], [30.3, 2.4], [30.6, 1.9], [31.1, 1.7], [31.6, 1.9], [31.8, 2.4], [31.8, 9]], vel: 9, cuando: { cerca: ['A', 66] } }), C({ sentido: -1, u: 150, vel: 65 })],
        cola: 5, textos: { inicio: 'A va a 75. De frente viene C.', 'V:cruza': 'Un ciervo entra en el carril.', 'A:frenazo': 'A frena fuerte y recto, sin salirse de su carril.', 'V:llega': 'El ciervo se vuelve al monte. A sigue.', fin: 'Frenar en línea recta deja el coche bajo control. Un volantazo te lleva contra el que viene o fuera de la vía.' } },
      { n: 'Mal: lo esquiva por la izquierda', ok: false, espera: 'choque',
        actores: [A({ u: -110, vel: 85, atento: false, plan: [{ cuando: { cerca: ['V', 38] }, haz: 'carril', a: 'contrario', int: false, cede: false, dur: 1.3, suceso: 'volantazo' }] }), ciervo({ camino: [[30, 6], [30.3, 2.2], [30.6, 1.7], [31.1, 1.5], [31.6, 1.7], [31.8, 2.2], [31.8, 9]], vel: 7, cuando: { cerca: ['A', 58] } }), C({ sentido: -1, u: 172, vel: 80 })],
        textos: { inicio: 'A va a 85. De frente viene C.', 'V:cruza': 'Un ciervo.', 'A:volantazo': 'A da un volantazo a la izquierda.', choque: 'Choque de frente: peor que el ciervo.', fin: 'La reacción buena es frenar recto. Ir más despacio la hace posible.' } },
    ],
  },
  {
    id: 'AN-04', grupo: 'animales', corto: 'Cañada señalizada', titulo: 'Cañada señalizada: el rebaño pasa primero', via: { ...CONV, vmax: 70, vista: 100, senales: [{ tipo: 'P-23', u: -45, s: 1, texto: 'CAÑADA' }] }, yo: 'A', dur: 28,
    norma: 'RGC art. 66.1: en las cañadas debidamente señalizadas pasan primero los animales', fuente: 'Norma',
    variantes: [
      { n: 'Bien: para con sitio y espera', ok: true,
        actores: [A({ u: -75, vel: 45, plan: [{ haz: 'para', u: 18, hasta: { tras: 'O6:llega' } }] }), ...cruzan(30, 1.5)],
        cola: 5, textos: { inicio: 'Una señal avisa de paso de ganado, con el panel de cañada.', 'O1:cruza': 'El rebaño empieza a cruzar detrás del pastor.', 'A:para': 'A para lejos, sin claxon y sin acercarse.', 'O6:llega': 'Ha pasado la última oveja: A sigue.', fin: 'En una cañada señalizada (un camino de ganado) pasan primero los animales. Fuera de ella, la norma general da paso al vehículo, pero despacio.' } },
      { n: 'Mal: llega deprisa y se cuela', ok: false, espera: 'choque',
        actores: [A({ u: -75, vel: 60, atento: false, plan: [{ cuando: { u: 5 }, haz: 'vel', v: 20, suceso: 'cuela' }] }), ...cruzan(30, 1.5)],
        textos: { inicio: 'Una señal avisa de paso de ganado. A no le hace caso.', 'O1:cruza': 'El rebaño cruza detrás del pastor. A apenas frena: confía en que las ovejas se aparten.', choque: 'Un rebaño no se abre: se apelotona.', fin: 'Aquí pasaban ellas primero. Y aunque no fuera una cañada, tampoco se empuja a un rebaño con el coche.' } },
    ],
  },
  {
    id: 'AN-05', grupo: 'animales', corto: 'Adelantar a un rebaño', titulo: 'Un rebaño va por la derecha: cómo pasarlo', via: { ...CONV, vista: 120 }, yo: 'A', dur: 26,
    norma: 'RGC arts. 85.4 (desde el 1/10/2026) y 127.1.c', fuente: 'Norma',
    variantes: [
      { n: 'Bien: espera, y luego despacio y separado', ok: true,
        actores: [A({ u: -85, v: 30, vel: 70, hueco0: 10, plan: [{ cuando: { pasa: 'C' }, haz: 'adelanta', a: ['P', 'O1', 'O2', 'O3', 'O4', 'O5'], lateral: 1.8, vel: 30, despues: 60 }] }), ...van(-20, 32), C({ sentido: -1, u: 90, vel: 70 })],
        textos: { inicio: 'El rebaño ocupa la mitad derecha de la calzada, que es lo máximo permitido. Viene C de frente.', 'A:alLado': 'Pasa a 30 km/h y a más de 1,5 metros, sin tocar el claxon.', 'A:adelantado': 'Vuelve cuando ha dejado atrás a la oveja que va delante.', 'A:intermitente': 'C ya ha pasado. A sale despacio y con sitio.', fin: 'Se los adelanta a 1,5 metros como mínimo y, fuera de poblado, a 20 km/h menos que el límite. Con un rebaño, bastante menos.' } },
      { n: 'Mal: rozando y a 80', ok: false, espera: 'A:pasaCerca',
        actores: [A({ u: -105, vel: 80, plan: [{ haz: 'adelanta', a: ['P', 'O1', 'O2', 'O3', 'O4', 'O5'], lateral: 0.7, vel: 80, mira: false, avisa: 0.4 }] }), ...van(-10, 32)],
        textos: { inicio: 'El rebaño ocupa la mitad derecha de la calzada. A llega a 80.', 'A:saleAdelantar': 'A se aparta lo justo y no frena.', 'A:pasaCerca': 'Pasa a menos de un metro. Si una se asusta, se le echa encima.', choque: 'Una se ha cruzado.', fin: 'Poco espacio y demasiada velocidad: el máximo para adelantarlas aquí era 70.' } },
    ],
  },
  {
    id: 'AN-06', grupo: 'animales', corto: 'Jinete por el arcén', titulo: 'Pasar junto a un caballo sin asustarlo', via: { ...CONV }, yo: 'A', dur: 18,
    norma: 'RGC arts. 85.4 (desde el 1/10/2026) y 127.1.b', fuente: 'Norma',
    variantes: [
      { n: 'Bien: despacio y muy separado', ok: true,
        actores: [A({ u: -110, vel: 70, plan: [{ cuando: { cerca: ['J', 75] }, haz: 'vel', v: 45, suceso: 'baja' }, { haz: 'adelanta', a: 'J', lateral: 2.4, vel: 45, despues: 70 }] }), jinete({ u: 0, carril: 'arcen', vel: 6 })],
        cola: 5, textos: { inicio: 'Un jinete va por el arcén derecho, que es su sitio.', 'A:baja': 'A levanta el pie con tiempo, sin claxon y sin acelerones.', 'A:saleAdelantar': 'No viene nadie: se separa más de lo obligatorio.', 'A:adelantado': 'Vuelve suave. El caballo sigue tranquilo.', fin: 'Mínimo 1,5 metros y 20 km/h menos que el límite. Con un caballo, mejor más hueco: puede dar un salto de lado.' } },
      { n: 'Mal: pasa rozando a 90', ok: false, espera: 'A:pasaCerca',
        actores: [A({ u: -110, vel: 90, orilla: 0.6 }), B({ u: -158, vel: 85, distancia: 1.4 }), jinete({ u: 0, carril: 'arcen', vel: 6, plan: [{ cuando: { tras: 'A:pasaCerca', mas: 0.7 }, haz: 'carril', a: 1, orilla: 0.4, int: false, cede: false, dur: 1.1, suceso: 'seAsusta' }] })],
        textos: { inicio: 'Un jinete va por el arcén derecho. A no afloja ni se separa.', 'J:seAsusta': 'A pasa rozando y el caballo se asusta.', choque: 'B, que venía detrás, no puede evitarlo.', fin: 'El susto lo da uno y el golpe se lo lleva otro. Al pasar a un caballo: lejos, despacio y sin ruido.' } },
    ],
  },
  {
    id: 'AN-07', grupo: 'animales', corto: 'Caballo sin arcén', titulo: 'Un jinete en tu carril y un coche de frente', via: { ...CONV, arcen: 0.4, vista: 120 }, yo: 'A', dur: 26,
    norma: 'RGC arts. 84.1, 85.4 (desde el 1/10/2026) y 127.1.b', fuente: 'Norma',
    variantes: [
      { n: 'Bien: espera detrás a que pase C', ok: true,
        actores: [A({ u: -80, v: 40, vel: 70, hueco0: 9, plan: [{ cuando: { t: 1 }, haz: 'adelanta', a: 'J', lateral: 2, vel: 45, despues: 60 }] }), jinete({ u: -20, vel: 8, orilla: 0.9 }), C({ sentido: -1, u: 110, vel: 70 })],
        textos: { inicio: 'No hay arcén útil: el jinete va por la calzada, pegado a la derecha.', 'A:esperaFrente': 'Viene C. A se queda detrás, con distancia.', 'A:saleAdelantar': 'Ya no viene nadie: ahora sí.', 'A:adelantado': 'Vuelve sin cerrarle el paso.', fin: 'Para dejar 1,5 metros hay que ocupar parte del otro carril. Si viene alguien, se espera.' } },
      { n: 'Mal: sale con C encima', ok: false, espera: 'C:deFrente',
        actores: [A({ u: -80, v: 60, vel: 60, plan: [{ haz: 'adelanta', a: 'J', lateral: 2, vel: 60, mira: false, desiste: false, avisa: 0.4 }] }), jinete({ u: -20, vel: 8, orilla: 0.9 }), C({ sentido: -1, u: 78, vel: 65 })],
        textos: { inicio: 'El jinete va por la calzada, pegado a la derecha. De frente viene C.', 'A:saleAdelantar': 'A no quiere esperar y sale.', 'C:deFrente': 'C se lo encuentra de frente y frena.', choque: 'No cabían los tres.', fin: 'Está prohibido adelantar poniendo en peligro al que viene de frente. Eran unos segundos de espera.' } },
      { n: 'Mal: deprisa y cerca, y el caballo se asusta', ok: false, espera: 'J:seAsusta', dur: 13,
        actores: [A({ u: -125, vel: 88, atento: false, plan: [{ haz: 'adelanta', a: 'J', lateral: 1, vel: 88, mira: false, avisa: 1.5, vuelve: 10 }] }), jinete({ u: -20, vel: 7, orilla: 0.9, plan: [{ cuando: { tras: 'A:pasaCerca', mas: 0.6 }, haz: 'vel', v: 14, acel: 2.5, suceso: 'seAsusta' }] })],
        cola: 6, textos: { inicio: 'Esta vez no viene nadie de frente. El jinete va por la calzada, pegado a la derecha.', 'A:saleAdelantar': 'A se aparta algo, pero sigue a casi 90.', 'J:seAsusta': 'El caballo se asusta y echa a correr.', fin: 'Esta vez no se ha cruzado. Un animal asustado puede ir hacia cualquier lado: más de metro y medio, como mucho a 70 y sin ruido.' } },
    ],
  },
  {
    id: 'AN-08', grupo: 'animales', corto: 'Animal suelto, noche', titulo: 'De noche, una oveja suelta en la calzada', via: { ...CONV, noche: true }, yo: 'A', dur: 22, ambiente: 'noche',
    norma: 'RGC arts. 45, 46.1.c y 100.1', fuente: 'Norma',
    variantes: [
      { n: 'Bien: con largas y a 65', ok: true,
        actores: [A({ u: -110, vel: 65, alcance: 110, margen: 1, faros: 'largas' }), oveja(1, [[30, 2.2], [31, -9]], { vel: 5, cuando: { cerca: ['A', 62] } })],
        cola: 5, textos: { inicio: 'Carretera sin farolas y sin nadie de frente: A lleva las largas.', 'A:alcanza': 'Las largas enseñan una oveja a lo lejos. A frena suave.', 'O1:llega': 'La oveja se aparta. A sigue atento.', fin: 'Fuera de poblado, sin iluminar y a más de 40, se llevan las largas mientras no deslumbren a nadie.' } },
      { n: 'Mal: con cortas y a 90', ok: false, espera: 'choque',
        actores: [A({ u: -130, vel: 90, alcance: 40 }), oveja(1, [[30, 2.2], [31, -9]], { vel: 4, cuando: { cerca: ['A', 18] } })],
        textos: { inicio: 'La misma carretera. A va a 90 con las cortas.', choque: 'Cuando ve la oveja, ya no puede parar.', fin: 'Las cortas alumbran unos 40 metros (cifra orientativa) y a 90 hacen falta más para parar. No se puede ir más deprisa de lo que se ve.' } },
    ],
  },
  {
    id: 'AN-09', grupo: 'animales', corto: 'Caballo de frente', titulo: 'Camino estrecho: te cruzas con un caballo', via: { clase: 'estrecha', vmax: 60, vista: 100 }, yo: 'A', dur: 24,
    norma: 'RGC arts. 45, 46.1.c y 127.1.f, salvo los casos del art. 66', fuente: 'Norma y consejo de seguridad',
    variantes: [
      { n: 'Bien: casi parado y pegado a tu lado', ok: true,
        actores: [A({ u: -80, vel: 45, plan: [{ cuando: { cerca: ['J', 62] }, haz: 'carril', orilla: 0.35, int: false, sigue: true, suceso: 'aparta' }, { haz: 'vel', v: 8 }, { cuando: { delante: ['J', 6] }, haz: 'vel', v: 40, suceso: 'sigueA' }] }), jinete({ sentido: -1, u: 30, vel: 6, orilla: 0.7 })],
        cola: 5, textos: { inicio: 'Camino estrecho. De frente viene un jinete.', 'A:aparta': 'A se pega a su derecha y baja casi al paso de una persona.', 'A:sigueA': 'El caballo ha quedado atrás: A acelera suave.', fin: 'Despacio, sin claxon ni acelerones. En lo estrecho, por norma general cede quien lleva el animal; parar ante uno nervioso es prudencia, no preferencia.' } },
      { n: 'Mal: a 60 y sin apartarse', ok: false, espera: 'choque',
        actores: [A({ u: -90, vel: 60, atento: false }), jinete({ sentido: -1, u: 30, vel: 6, orilla: 0.7, plan: [{ cuando: { cerca: ['A', 64] }, haz: 'vel', v: 13, acel: 3 }, { haz: 'carril', orilla: -2.2, int: false, cede: false, dur: 1.2, suceso: 'seAsusta' }] })],
        textos: { inicio: 'Camino estrecho. De frente viene un jinete. A sigue a 60.', 'J:seAsusta': 'El ruido y la velocidad asustan al caballo, que se cruza.', choque: 'A no ha dejado margen para nada.', fin: 'El jinete manda sobre el caballo, pero no del todo. El margen lo pones tú.' } },
    ],
  },
  {
    id: 'AN-10', grupo: 'animales', corto: 'Rebaño tras la curva', titulo: 'Curva cerrada con un rebaño detrás', via: { ...CONV, vista: 110, curva: { u0: -60, u1: 50, radio: 90, lado: 'izq', vision: 48 }, linea: [[-160, 'discontinua'], [80, 'continua'], [Infinity, 'discontinua']] }, yo: 'A', dur: 20,
    norma: 'RGC arts. 45 y 46.1.c', fuente: 'Norma',
    variantes: [
      { n: 'Bien: a una velocidad que deja parar', ok: true,
        actores: [A({ u: -95, vel: 38, hueco0: 7 }), ...van(38, 12, 3)],
        textos: { inicio: 'Curva cerrada. Desde dentro del coche no se ve lo que hay al salir.', 'A:alcanza': 'Al salir aparece un rebaño en su carril. A frena sin apuros.', fin: 'La velocidad buena en una curva sin visibilidad es la que te deja parar en el trozo que ves.' } },
      { n: 'Mal: a 80 porque «nunca hay nadie»', ok: false, espera: 'choque',
        actores: [A({ u: -125, vel: 80, reac: 1.2 }), ...van(24, 12, 3)],
        textos: { inicio: 'La misma curva. A la conoce y entra a 80.', choque: 'Al salir, un rebaño: no puede parar.', fin: 'Conocer la curva no te dice lo que hay hoy al otro lado.' } },
    ],
  },
];

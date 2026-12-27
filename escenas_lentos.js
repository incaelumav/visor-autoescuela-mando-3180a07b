// escenas_lentos.js — «Adelantar a los que van despacio o están parados» (L-01 a L-10; grupo 12 de GRUPOS_de_casos.md). Motor: tramos.js (esc.via).
// Casos de Autoescuela\catalogo_2_adelantar_carriles.md (fichas ADE-115 y ADE-121 a ADE-132) y catalogo_3_resto_y_fisica.md (NOR-034, NOR-035, NOR-068,
// NOR-080), con las reglas del 1/10/2026 de CAMBIOS_reglamento_2025_2026.md: 1,5 m y 20 km/h menos que el límite (arts. 85.4 y 88.1) y art. 88.2.
// Textos propios. Distancias acortadas para que la maniobra quepa en la imagen.
// ES UN PROTOTIPO: TODO ESTÁ PENDIENTE DE REVISAR POR UN PROFESOR DE AUTOESCUELA antes de enseñarlo a un alumno. Se comprueba con prueba_lentos_frenada.mjs.
const AZUL = 0x2f6fde, ROJO = 0xd6453a, VERDE = 0x3aa655, GRIS = 0x8a8f98, NARANJA = 0xe08a1e, BLANCO = 0xe9e9ee, AMARILLO = 0xd9b21c;
const A = x => ({ id: 'A', nombre: 'A (tú)', tipo: 'turismo', color: AZUL, ...x });
const B = x => ({ id: 'B', nombre: 'B', tipo: 'turismo', color: ROJO, ...x });
const C = x => ({ id: 'C', nombre: 'C', tipo: 'turismo', color: VERDE, ...x });
const ciclo = (id, x) => ({ id, nombre: 'Ciclista', tipo: 'ciclista', color: NARANJA, vel: 22, orilla: 1.2, ...x });
const TRACTOR = { tipo: 'tractor', reserva: 'furgo' };
const marca = (cuando, suceso) => ({ cuando, haz: 'luces', que: null, suceso });      // solo apunta un suceso, para el texto
// el operario del auxilio, con chaleco: sale de detrás de la furgoneta y se queda entre los dos vehículos, a la luz de los faros
const OPERARIO = u => [{ t: 0, modelo: 'adulto3', color: 0x24405e, chaleco: true, vel: 3, camino: [[u + 0.2, 3.6], [u + 0.1, 2.4], [u, 1.75]], hacia: Math.PI }];
const CONV = { clase: 'convencional', vmax: 90, vista: 150, encuadre: 65, arcen: 0.5 };      // carretera de 90 con arcén impracticable: la bici va por la calzada

export const ESCENAS_LENTOS = [
  {
    id: 'L-01', grupo: 'lentos', corto: 'Un ciclista solo', titulo: 'Adelantar a un ciclista: metro y medio y 20 km/h menos', via: { ...CONV }, yo: 'A', dur: 26, cola: 2,
    norma: 'RGC arts. 85.4 (en vigor desde el 1/10/2026) y 84.1', fuente: 'Norma',
    variantes: [
      { n: 'Bien: espera, se abre y pasa a 70', ok: true,
        actores: [A({ u: -140, vel: 70, plan: [{ haz: 'adelanta', a: 'P', lateral: 1.7, vel: 68, vuelve: 9 }] }), ciclo('P', { u: -60 }), C({ sentido: -1, u: 190, vel: 80 })],
        dur: 24, cola: 5, textos: { inicio: 'Carretera de 90 casi sin arcén. A alcanza a un ciclista y de frente viene C.', 'A:esperaFrente': 'A ya va por debajo de 70. Viene C y no hay sitio para los tres: se queda detrás.', 'A:saleAdelantar': 'Ha pasado C. A avisa y se abre hacia la izquierda.', 'A:alLado': 'Más de metro y medio entre el coche y la bici, sin pasar de 70.', 'A:adelantado': 'Vuelve a su carril con hueco, sin cerrarle.', fin: 'Al ciclista: al menos 1,5 metros y, fuera de poblado, 20 km/h menos que el límite. En una vía de 90, máximo 70.' } },
      { n: 'Mal: pasa rozando y a 90', ok: false, espera: 'A:pasaCerca', actores: [A({ u: -140, vel: 90, atento: false, plan: [{ haz: 'adelanta', a: 'P', lateral: 0.7, vel: 90, mira: false, int: false, avisa: 0, vuelve: 9 }] }), ciclo('P', { u: -50 }), C({ sentido: -1, u: 190, vel: 80 })],
        cola: 5, dur: 11, textos: { inicio: 'Carretera de 90 casi sin arcén. A alcanza a un ciclista y de frente viene C.', 'A:saleAdelantar': 'A no levanta el pie. Se aparta solo un poco, para no molestar a C.', 'A:pasaCerca': 'Le pasa a menos de un metro y a 90.', fin: 'Dos fallos: ni metro y medio, ni 20 km/h menos. Si viene alguien de frente y no cabe la separación, se espera detrás.' } },
    ],
  },
  {
    id: 'L-02', grupo: 'lentos', corto: 'Bici con línea continua', titulo: 'Línea continua y un ciclista delante: se puede, si no hay peligro', via: { ...CONV, linea: [[Infinity, 'continua']] }, yo: 'A', dur: 24, cola: 2,
    norma: 'RGC arts. 88.2 y 85.4 (en vigor desde el 1/10/2026)', fuente: 'Norma',
    variantes: [
      { n: 'Bien: comprueba y pisa la continua', ok: true,
        actores: [A({ u: -140, vel: 70, plan: [{ cuando: { t: 1.8 }, haz: 'adelanta', a: 'P', lateral: 1.7, vel: 68, vuelve: 9 }] }), ciclo('P', { u: -70 }), C({ sentido: -1, u: 160, vel: 80 })],
        dur: 24, cola: 5, textos: { inicio: 'Recta con línea continua. Delante de A, un ciclista a poco más de 20.', 'A:esperaFrente': 'Lo que frena a A no es la línea: es C, que viene de frente. Espera.', 'A:saleAdelantar': 'Se ve toda la recta y ya no viene nadie. A pisa la continua para dejar metro y medio.', 'A:adelantado': 'Y vuelve enseguida a su carril.', fin: 'A bicis, patinetes, ciclomotores, peatones, animales y tractores se les puede adelantar con continua, si van despacio y no hay riesgo.' } },
      { n: 'Mal: no pisa la línea y pasa pegado', ok: false, espera: 'A:pasaCerca', dur: 10,
        actores: [A({ u: -140, vel: 80, atento: false, plan: [{ cuando: { t: 0.8 }, haz: 'adelanta', a: 'P', lateral: 0.65, vel: 80, mira: false, int: false, avisa: 0, vuelve: 9 }] }), ciclo('P', { u: -65, orilla: 1.4 })],
        textos: { inicio: 'Recta con línea continua. Delante de A, un ciclista a poco más de 20. No viene nadie.', 'A:saleAdelantar': 'A cree que con línea continua no puede salirse nada de su carril.', 'A:pasaCerca': 'Pasa apretado, a menos de un metro.', fin: 'Pisar la continua aquí estaba permitido. Pasar a menos de metro y medio, no. Si no quieres salir, quédate detrás.' } },
    ],
  },
  {
    id: 'L-03', grupo: 'lentos', corto: 'Pelotón de ciclistas', titulo: 'Un grupo de ciclistas cuenta como un solo vehículo', via: { ...CONV, vista: 170 }, yo: 'A', dur: 32, cola: 2,
    norma: 'RGC art. 85.4 (en vigor desde el 1/10/2026)', fuente: 'Norma',
    variantes: [
      { n: 'Bien: espera y los pasa de una vez', ok: true,
        actores: [A({ u: -160, vel: 70, plan: [{ haz: 'adelanta', a: ['P1', 'P2', 'P3', 'P4', 'P5', 'P6'], lateral: 1.7, vel: 68, vuelve: 9 }] }), ...[0, 0, 5, 5, 10, 10].map((d, i) => ciclo('P' + (i + 1), { u: -75 - d, orilla: i % 2 ? 0.4 : 1.4, distancia: 0.3, hueco0: 1 })), C({ sentido: -1, u: 180, vel: 80 })],
        dur: 27, cola: 5, textos: { inicio: 'Un grupo de seis ciclistas ocupa parte del carril. De frente viene C.', 'A:esperaFrente': 'El grupo es como un vehículo largo: o se adelanta entero, o no se adelanta. Con C de frente, A espera.', 'A:saleAdelantar': 'Carretera libre en toda la distancia que necesita: sale.', 'A:adelantado': 'Vuelve cuando ha pasado al primero de todos.', fin: 'El grupo cuenta como un solo vehículo: se adelanta de una vez, con 1,5 metros y 20 km/h menos que el límite.' } },
      { n: 'Mal: se mete en medio del grupo', ok: false, espera: 'P3:alcanza',
        actores: [A({ u: -160, vel: 70, atento: false, plan: [{ cuando: { u: -135 }, haz: 'adelanta', a: ['P3', 'P4'], lateral: 1.7, vel: 45, mira: false, desiste: false, avisa: 0.5, vuelve: 1.5, durVuelta: 2, despues: 10 }] }), ...[0, 0].map((d, i) => ciclo('P' + (i + 1), { u: -62, orilla: i % 2 ? 0.4 : 1.4 })), ...[0, 0].map((d, i) => ciclo('P' + (i + 3), { u: -82, orilla: i % 2 ? 0.4 : 1.4, facilita: false })), C({ sentido: -1, u: 290, vel: 80 })],
        dur: 18, cola: 6, textos: { inicio: 'Un grupo de ciclistas ocupa parte del carril. De frente viene C.', 'A:saleAdelantar': 'A sale sin tener sitio para pasarlos a todos.', 'A:vuelve': 'Viene C y A se mete en medio del grupo.', 'P3:alcanza': 'Los de atrás tienen que frenar para no chocar con él.', fin: 'Un grupo no se adelanta a trozos. Si no hay sitio para pasarlo entero, se espera detrás.' } },
    ],
  },
  {
    id: 'L-04', grupo: 'lentos', corto: 'Ciclista de frente', titulo: 'Quieres adelantar a un ciclista y viene otro de frente por el borde', via: { ...CONV, arcen: 0.8 }, yo: 'A', dur: 30, cola: 2,
    norma: 'RGC arts. 85.4 (en vigor desde el 1/10/2026) y 84.1', fuente: 'Norma',
    variantes: [
      { n: 'Bien: espera a cruzarse con él', ok: true,
        actores: [A({ u: -120, vel: 60, plan: [{ cuando: { cerca: ['P', 32] }, haz: 'luces', que: null, suceso: 'aguanta' }, { cuando: { pasa: 'D' }, haz: 'adelanta', a: 'P', lateral: 1.8, vel: 65, vuelve: 9 }] }), ciclo('P', { u: -60 }), ciclo('D', { sentido: -1, u: 62, orilla: 1.9, color: VERDE })],
        dur: 27, cola: 6, textos: { inicio: 'A alcanza a un ciclista. De frente, pegado al otro borde, viene un segundo ciclista.', 'A:aguanta': 'Para abrirse hay que ocupar el carril contrario, y por ahí viene una bici. A no adelanta: se queda detrás.', 'A:saleAdelantar': 'Ya se han cruzado. Ahora sí: avisa y sale.', 'A:adelantado': 'Adelantado con más de metro y medio y sin asustar a nadie.', fin: 'Está prohibido adelantar poniendo en peligro o entorpeciendo a quien viene de frente, aunque venga por el arcén.' } },
      { n: 'Mal: «es solo una bici, cabemos»', ok: false, espera: 'D:deFrente', dur: 12,
        actores: [A({ u: -130, vel: 68, plan: [{ haz: 'adelanta', a: 'P', por: 'contrario', vel: 68, mira: false, desiste: false, vuelve: 8 }] }), ciclo('P', { u: -75 }), ciclo('D', { sentido: -1, u: 32, orilla: 1.9, color: VERDE, margen: 0.8 })],
        textos: { inicio: 'A alcanza a un ciclista. De frente, pegado al otro borde, viene un segundo ciclista.', 'A:saleAdelantar': '«La bici de frente ocupa poco»: sale al carril contrario.', 'D:deFrente': 'El ciclista se lo encuentra de cara. Frena.', fin: 'La separación era buena con uno y malísima con el otro. Quien viene de frente en bici cuenta igual que un coche.' } },
    ],
  },
  {
    id: 'L-05', grupo: 'lentos', corto: 'Cambio completo de carril', titulo: 'Dos carriles por sentido: al ciclista se le adelanta cambiando de carril entero', via: { ...CONV, carriles: 2, linea: [[Infinity, 'doble']] }, yo: 'A', dur: 26, cola: 2,
    norma: 'RGC arts. 85.4 (en vigor desde el 1/10/2026) y 74.2', fuente: 'Norma',
    variantes: [
      { n: 'Bien: deja pasar a C y cambia entero', ok: true,
        actores: [A({ u: -140, vel: 70, plan: [{ cuando: { t: 1.4 }, haz: 'adelanta', a: 'P', por: 2, vel: 68, vuelve: 9 }] }), ciclo('P', { u: -60 }), C({ u: -178, carril: 2, vel: 70 })],
        dur: 24, cola: 5, textos: { inicio: 'Carretera con dos carriles por sentido. Por el derecho va un ciclista; C se acerca por el izquierdo.', 'A:esperaAtras': 'A mira por el espejo: C ya viene por el carril izquierdo. Le cede el paso.', 'A:saleAdelantar': 'Ahora A avisa y se cambia al carril izquierdo, entero.', 'A:adelantado': 'Y vuelve al derecho con hueco.', fin: 'Con más de un carril por sentido no basta con apartarse metro y medio: el cambio de carril tiene que ser completo.' } },
      { n: 'Mal: va a caballo entre dos carriles', ok: false, espera: 'C:alcanza', dur: 12,
        actores: [A({ u: -140, vel: 70, plan: [{ cuando: { t: 0.6 }, haz: 'adelanta', a: 'P', lateral: 1.55, vel: 62, mira: false, vuelve: 9 }] }), ciclo('P', { u: -78 }), C({ u: -222, carril: 2, vel: 90 })],
        textos: { inicio: 'Carretera con dos carriles por sentido. Por el derecho va un ciclista; C se acerca por el izquierdo.', 'A:saleAdelantar': 'A se aparta lo justo: medio coche en cada carril.', 'C:alcanza': 'C venía por el izquierdo y tiene que frenar.', fin: 'Ni un carril ni el otro. Aquí hay que cambiarse entero, y antes ceder a quien ya va por el izquierdo.' } },
    ],
  },
  {
    // «averiado: true» en el tractor: solo para que el motor le aplique la excepción del art. 88.2 (tramos.js no incluye al tractor en ella)
    id: 'L-06', grupo: 'lentos', corto: 'Tractor y línea continua', titulo: 'Línea continua: a un tractor sí, a una furgoneta lenta no', via: { ...CONV, vista: 165, linea: [[Infinity, 'continua']] }, yo: 'A', dur: 28, cola: 2,
    norma: 'RGC art. 88.2 (en vigor desde el 1/10/2026)', fuente: 'Norma',
    variantes: [
      { n: 'Bien: tractor, despacio y sin riesgo', ok: true,
        actores: [A({ u: -150, vel: 60, plan: [{ cuando: { t: 1.6 }, haz: 'adelanta', a: 'T', vel: 75 }] }), { id: 'T', nombre: 'Tractor', tipo: 'tractor', color: VERDE, u: -100, vel: 25, averiado: true }, C({ sentido: -1, u: 130, vel: 85 })],
        dur: 25, cola: 5.5, textos: { inicio: 'Recta larga con línea continua. A alcanza a un tractor que va a 25. De frente viene C.', 'A:esperaFrente': 'Primero, C. A espera detrás del tractor.', 'A:saleAdelantar': 'Se ve toda la recta, vacía. Al tractor, que va muy despacio, se le puede adelantar aunque la línea sea continua.', 'A:adelantado': 'Maniobra corta: el tractor va mucho más despacio.', fin: 'La excepción vale para tractores y otros vehículos agrícolas, bicis, patinetes, ciclomotores, peatones y animales. Y solo si no hay ningún riesgo.' } },
      { n: 'Mal: lo hace con una furgoneta', ok: false, espera: 'A:pisaContinua',
        actores: [A({ u: -150, v: 60, vel: 60, plan: [{ cuando: { t: 0.6 }, haz: 'adelanta', a: 'F', vel: 90, mira: { linea: false } }] }), { id: 'F', nombre: 'Furgoneta', tipo: 'furgo', color: BLANCO, u: -105, vel: 50 }],
        textos: { inicio: 'Recta con línea continua. Delante de A va una furgoneta a 50. No viene nadie.', 'A:pisaContinua': '«Si a un tractor se le puede, a esta también». No: cruza la continua para adelantar a una furgoneta que circula. Infracción.', fin: 'Que un vehículo normal vaya lento no abre la excepción. Con línea continua, detrás de él y con distancia.' } },
    ],
  },
  {
    id: 'L-07', grupo: 'lentos', corto: 'Ciclista en una curva', titulo: 'Un ciclista en una curva sin visibilidad: detrás hasta ver',
    via: { ...CONV, curva: { u0: -150, u1: -40, radio: 85, lado: 'izq', vision: 55 }, linea: [[-28, 'continua'], [Infinity, 'discontinua']] }, yo: 'A', dur: 32, cola: 2,
    norma: 'RGC arts. 87.1.a y 88.2 (este, en vigor desde el 1/10/2026)', fuente: 'Norma',
    variantes: [
      { n: 'Bien: se queda detrás hasta la recta', ok: true,
        actores: [A({ u: -135, v: 35, vel: 70, plan: [{ cuando: { t: 1.6 }, haz: 'adelanta', a: 'P', lateral: 1.7, vel: 65, vuelve: 9 }] }), ciclo('P', { u: -95 }), C({ sentido: -1, u: 5, vel: 60 })],
        dur: 26, cola: 5, textos: { inicio: 'Curva cerrada y un ciclista delante. Desde el coche no se ve qué viene.', 'A:esperaVision': 'La continua no obligaría con un ciclista. Pero A no puede comprobar que no hay peligro: no sale.', 'A:saleAdelantar': 'Fuera de la curva se ve la recta entera. Ahora A avisa y se abre.', 'A:adelantado': 'Han sido unos segundos detrás de una bici.', fin: 'La excepción para ciclistas exige haber comprobado que no hay peligro. Si no ves, no puedes comprobarlo.' } },
      { n: 'Mal: lo adelanta a ciegas', ok: false, espera: 'C:frenazo', dur: 14,
        actores: [A({ u: -135, v: 50, vel: 65, plan: [{ haz: 'adelanta', a: 'P', por: 'contrario', vel: 60, mira: false, desiste: false, avisa: 0.6 }] }), ciclo('P', { u: -100 }), C({ sentido: -1, u: 12, vel: 60 })],
        textos: { inicio: 'Curva cerrada y un ciclista delante. Desde el coche no se ve qué viene.', 'A:saleAdelantar': '«A las bicis se las puede adelantar con continua»: sale.', choque: 'Venía C: choque frontal.', fin: 'La regla de la continua no sirve en una curva sin visibilidad: ahí no se adelanta a nadie.' } },
    ],
  },
  {
    id: 'L-08', grupo: 'lentos', corto: 'Peatón por la carretera', titulo: 'Una persona camina por la carretera, de cara al tráfico', via: { ...CONV }, yo: 'A', dur: 22,
    norma: 'RGC arts. 85.4 y 122.1 (en vigor desde el 1/10/2026) y 46.1.a', fuente: 'Norma',
    variantes: [
      { n: 'Bien: reduce, espera y se abre', ok: true,
        actores: [A({ u: -140, vel: 60, hueco0: 24, margen: 0.6, plan: [{ cuando: { t: 1.2 }, haz: 'vel', v: 40, suceso: 'reduce' }, { haz: 'adelanta', a: 'P', lateral: 1.8, vel: 45, avisa: 1.5, vuelve: 8 }, { haz: 'vel', v: 60 }] }), { id: 'P', nombre: 'Peatón', tipo: 'peaton', color: NARANJA, vel: 4.5, camino: [[0, 3.3], [-60, 3.3]] }, C({ sentido: -1, u: 135, vel: 68 })],
        textos: { inicio: 'El arcén no se puede usar y una persona camina por su izquierda, de cara a A: va bien. De frente viene C.', 'A:reduce': 'A levanta el pie en cuanto la ve.', 'A:esperaFrente': 'No caben los tres: A frena y deja pasar a C.', 'A:saleAdelantar': 'Ya está libre: A se abre.', 'A:alLado': 'Más de metro y medio y muy por debajo de 70.', 'A:adelantado': 'Vuelve a su carril.', fin: 'La regla de 1,5 m y 20 km/h menos que el límite vale también para los peatones. De noche cambia mucho: mira VI-02.' } },
      { n: 'Mal: ni frena ni se aparta', ok: false, espera: 'A:pasaCerca', dur: 9,
        actores: [A({ u: -140, vel: 88, atento: false, plan: [{ cuando: { t: 0.8 }, haz: 'adelanta', a: 'P', lateral: 0.6, vel: 88, mira: false, int: false, avisa: 0, vuelve: 8 }] }), { id: 'P', nombre: 'Peatón', tipo: 'peaton', color: NARANJA, vel: 4.5, camino: [[-20, 3.3], [-60, 3.3]] }, C({ sentido: -1, u: 135, vel: 68 })],
        cola: 5, textos: { inicio: 'El arcén no se puede usar y una persona camina por su izquierda, de cara a A: va bien. De frente viene C.', 'A:saleAdelantar': 'A se aparta un palmo y sigue a casi 90.', 'A:pasaCerca': 'Le pasa a poco más de medio metro.', fin: 'Un tropiezo del peatón y es un atropello. Si viene alguien de frente, se frena y se espera.' } },
    ],
  },
  {
    id: 'L-09', grupo: 'lentos', corto: 'Detrás de quien adelanta', titulo: 'Una furgoneta adelanta a un tractor y tú vas detrás de ella', via: { ...CONV, vista: 170 }, yo: 'A', dur: 30, cola: 2,
    norma: 'RGC arts. 87.1.a (adelantar detrás de uno que adelanta y no deja ver) y 84.1', fuente: 'Norma',
    variantes: [
      { n: 'Bien: espera a que termine y a ver la carretera', ok: true,
        actores: [A({ u: -138, v: 48, vel: 90, plan: [{ cuando: { cerca: ['C', 62] }, haz: 'adelanta', a: 'T', mira: { frente: false }, vuelve: 6 }] }), B({ nombre: 'Furgoneta', tipo: 'furgo', color: BLANCO, u: -115, v: 48, vel: 80, plan: [{ haz: 'adelanta', a: 'T', mira: false, desiste: false, avisa: 2.4, vuelve: 6 }] }), { id: 'T', nombre: 'Tractor', ...TRACTOR, color: VERDE, u: -92, vel: 28 }, C({ sentido: -1, u: 505, vel: 90, plan: [marca({ pasa: 'A' }, 'pasa')] })],
        textos: { inicio: 'Un tractor, una furgoneta alta y, detrás, A.', 'B:saleAdelantar': 'La furgoneta adelanta. A no sale tras ella: la furgoneta le tapa toda la carretera.', 'B:adelantado': 'Al quitarse la furgoneta se ve lo que tapaba: viene C.', 'A:saleAdelantar': 'Ha pasado C y A ve el carril libre hasta lejos: ahora adelanta él solo.', fin: 'Está prohibido adelantar detrás de otro que adelanta si su tamaño no te deja ver la vía. Primero termina él.' } },
      { n: 'Mal: sale pegado a la furgoneta', ok: false, espera: 'A:deFrente', dur: 22,
        actores: [A({ u: -138, v: 48, vel: 85, plan: [{ cuando: { tras: 'B:saleAdelantar', mas: 0.6 }, haz: 'adelanta', a: 'T', mira: false, desiste: false, avisa: 0.9, vuelve: 6 }] }), B({ nombre: 'Furgoneta', tipo: 'furgo', color: BLANCO, u: -115, v: 48, vel: 80, plan: [{ haz: 'adelanta', a: 'T', mira: false, desiste: false, avisa: 2.4, vuelve: 5 }] }), { id: 'T', nombre: 'Tractor', ...TRACTOR, color: VERDE, u: -92, vel: 28, facilita: false }, C({ sentido: -1, u: 360, vel: 85 })],
        cola: 6, textos: { inicio: 'La misma furgoneta empieza a adelantar al tractor. A va detrás de ella.', 'A:saleAdelantar': 'A se fía: «si pasa ella, paso yo». Solo ve la trasera de la furgoneta.', 'B:adelantado': 'La furgoneta se quita y aparece C, de frente.', 'A:para': 'A no tiene dónde meterse: los dos se paran.', fin: 'La furgoneta cabía; dos, no. Quien va detrás no sabe lo que ve el de delante.' } },
    ],
  },
  {
    id: 'L-10', grupo: 'lentos', corto: 'Auxilio de noche', titulo: 'De noche, un operario atiende a un coche averiado en tu carril', via: { ...CONV, noche: true }, ambiente: 'noche', yo: 'A', dur: 26, cola: 2,
    norma: 'RGC arts. 88.1 (en vigor desde el 1/10/2026), 88.2 y 46.1.f', fuente: 'Norma',
    variantes: [
      { n: 'Bien: espera a C y pasa separado', ok: true, gente: OPERARIO(-2.2),
        actores: [A({ u: -140, vel: 70, hueco0: 12, plan: [{ cuando: { t: 1.4 }, haz: 'adelanta', a: ['V', 'G'], lateral: 1.8, vel: 50, avisa: 1.5, vuelve: 7 }] }), { id: 'V', nombre: 'Averiado', tipo: 'turismo', color: GRIS, u: -6, orilla: 0.5, parado: true, averiado: true, luz: 'emerg' }, { id: 'G', nombre: 'Asistencia', tipo: 'furgo', color: AMARILLO, u: 2, orilla: 0.4, parado: true, averiado: true, luz: 'emerg' }, C({ sentido: -1, u: 130, vel: 68 })],
        dur: 26, cola: 5, textos: { inicio: 'De noche, un coche averiado y la furgoneta de auxilio ocupan el carril de A. Entre los dos trabaja un operario. De frente viene C.', 'A:esperaFrente': 'Viene C: A frena y se queda detrás, con sitio.', 'A:saleAdelantar': 'Libre. A sale despacio.', 'A:alLado': 'Metro y medio como mínimo, y sin quitar ojo al operario.', 'A:adelantado': 'De vuelta a su carril.', fin: 'Junto a una avería, una grúa o una ambulancia en el carril: al menos 1,5 metros y 20 km/h menos que el límite. Con línea continua también se puede: mira VI-06.' } },
      { n: 'Mal: a 90 y rozando', ok: false, gente: OPERARIO(-22), espera: 'A:pasaCerca', dur: 9,
        actores: [A({ u: -140, vel: 89, atento: false, plan: [{ cuando: { t: 0.8 }, haz: 'adelanta', a: ['V', 'G'], lateral: 0.6, vel: 89, mira: false, avisa: 0, vuelve: 7 }] }), { id: 'V', nombre: 'Averiado', tipo: 'turismo', color: GRIS, u: -26, orilla: 0.5, parado: true, averiado: true, luz: 'emerg' }, { id: 'G', nombre: 'Asistencia', tipo: 'furgo', color: AMARILLO, u: -18, orilla: 0.4, parado: true, averiado: true, luz: 'emerg' }],
        cola: 5, textos: { inicio: 'La misma avería y el mismo operario. No viene nadie de frente.', 'A:saleAdelantar': 'A ve sitio y no levanta el pie.', 'A:pasaCerca': 'Pasa a menos de un metro y a casi 90.', fin: 'Si el operario da un paso atrás, no hay tiempo de nada. Aquí el máximo era 70 y la separación, metro y medio.' } },
    ],
  },
];
export const GRUPOS_LENTOS = [{ id: 'lentos', nombre: 'Adelantar a los lentos y a los parados' }];

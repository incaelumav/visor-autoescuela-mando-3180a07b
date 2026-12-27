// escenas_temario.js — temas del temario que el visor no tocaba (Autoescuela\COBERTURA_temario.md): el agente que regula, el paso a nivel, el túnel y otros
// casos sueltos. Usan los tres motores de siempre; las piezas nuevas (agente, vía férrea, tren, túnel, gente que baja del coche) las dibuja piezas_temario.js.
// Artículos leídos el 27/12/2026 en el Reglamento General de Circulación consolidado (BOE-A-2003-23514), con los cambios de los reales decretos
// 465/2025 (en vigor el 1/7/2025) y 518/2026 (en vigor el 1/10/2026). Señales: catálogo del RD 465/2025. Los textos son propios.
// Los tiempos de las barreras, las velocidades y las distancias están elegidos para que la escena se entienda: no salen de ninguna norma, salvo los 100 m
// o 4 segundos del túnel (art. 95.6). ES UN PROTOTIPO: TODO ESTÁ PENDIENTE DE REVISAR POR UN PROFESOR DE AUTOESCUELA.
const AZUL = 0x2f6fde, ROJO = 0xd6453a, VERDE = 0x3aa655, GRIS = 0x8a8f98, NARANJA = 0xe08a1e, BLANCO = 0xe9e9ee, NEGRO = 0x2b2d33;
const ESTE = 0, NORTE = 1, OESTE = 2, SUR = 3;
const car = (id, color, x) => ({ id, nombre: id === 'A' ? 'A (tú)' : id, tipo: 'turismo', color, ...x });
const A = x => car('A', AZUL, x), B = x => car('B', ROJO, x), C = x => car('C', VERDE, x), D = x => car('D', NARANJA, x);
const furgo = x => ({ id: 'F', nombre: 'Furgoneta', tipo: 'furgo', color: BLANCO, ...x });

export const GRUPOS_TEMARIO = [{ id: 'temario', nombre: 'Agente, tren, túnel y más' }];

const VIA = { clase: 'convencional', vmax: 90, vista: 170, encuadre: 60 };
const TUNEL = { clase: 'convencional', vmax: 80, vista: 210, encuadre: 60, arcen: 1, linea: [[-160, 'discontinua'], [175, 'doble'], [Infinity, 'discontinua']] };
const BARRERAS = { u: 40, tipo: 'barreras', aviso: 16, trenes: [{ t: 19.5, dir: 1, v: 80, L: 46 }] };

// segunda tanda
const ZONA = { clase: 'calle', carriles: 1, w: 2.7, vmax: 10, vista: 50, encuadre: 24, linea: [[Infinity, 'ninguna']], senalVmax: false };
const nino = (id, color, camino, vel, t) => ({ id, nombre: 'Niño', tipo: 'peaton', modelo: 'nino', color, camino, vel, cuando: { t } });
const obras = u => ({ id: 'F', nombre: 'Mantenimiento', tipo: 'furgo', color: NARANJA, carril: 3, u, parado: true, luz: 'emerg' });
const patrulla = u => ({ id: 'G', nombre: 'Policía', tipo: 'policia', color: BLANCO, carril: 'apartadero', u, parado: true, luz: 'emerg' });
const CONTROL = [{ cuando: { t: 1.2 }, haz: 'vel', v: 38, suceso: 'entraControl' }, { cuando: { u: -45 }, haz: 'carril', a: 'apartadero', dur: 3, avisa: 1.2 }, { haz: 'vel', v: 24 }, { haz: 'para', u: 25, seg: 1 }, { haz: 'vel', v: 0 }];
const SALE = 93.6;
const pie = t0 => ({ id: 'P', nombre: 'Peatón', tipo: 'peaton', modelo: 'adulto4', color: NARANJA, ruta: { traza: [[[27.5, -8.4], [27.5, 8.4]]], radio: 0.5, int: false }, t0, vel: { llega: 4.8, anillo: 4.8, sale: 4.8 }, cede: false, atento: false });

export const ESCENAS_TEMARIO = [
  // ---------------------------------------------------------------- agente ----------------------------------------------------------------
  {
    id: 'TE-01', grupo: 'temario', corto: 'El agente manda parar', titulo: 'Semáforo en verde, pero el agente levanta el brazo', yo: 'A', dur: 40,
    cruce: { forma: 'cruz', carriles: 2, w: 3.3, semaforo: { ciclo: [{ dur: 60, verde: [NORTE, SUR] }, { dur: 20, verde: [ESTE, OESTE] }], ambar: 3, despeje: 2, t0: 4 },
      agente: { fases: [{ t: 1.4, gesto: 'alto', mira: SUR }, { t: 8, gesto: 'brazos', eje: 'EO', mira: SUR, baja: 5 }, { t: 17.5, gesto: 'brazos', eje: 'NS', mira: ESTE }] } },
    norma: 'RGC arts. 133.1, 141 y 56.2; anexo I, 1.1.a y 1.1.b', fuente: 'Norma',
    variantes: [
      { n: 'Bien: obedece al agente', ok: true,
        actores: [A({ ruta: { entra: SUR }, dLin: 47 }), D({ ruta: { entra: NORTE }, dLin: 40 }), B({ ruta: { entra: OESTE }, dLin: 3, v0: 0 }), C({ ruta: { entra: ESTE }, dLin: 3, v0: 0 })],
        textos: { inicio: 'A tiene el semáforo en verde, pero en el centro del cruce hay un agente regulando.', 'agente:alto': 'Brazo levantado en vertical: tienen que pararse todos los que se acercan. El agente va antes que el semáforo.', 'A:para': 'A se detiene en su línea, aunque su luz siga verde.', 'agente:brazos': 'Ahora extiende los brazos. Se paran los que vienen de donde los brazos les cortan el paso: A y D siguen quietos.', 'B:entra': 'B y C van en la dirección de los brazos: pasan, aunque su semáforo esté en rojo.', 'A:entra': 'El agente ha girado y sus brazos ya no le cortan el paso: A arranca.', fin: 'Orden de importancia: el agente, las señales de obras u otras puestas para una situación especial, el semáforo, las señales fijas y, al final, las marcas del suelo.' } },
      { n: 'Mal: solo mira el semáforo', ok: false, espera: 'A:saltaAgente',
        actores: [A({ ruta: { entra: SUR, desde: 135 }, dLin: 128, saltaAgente: true, atento: false }), D({ ruta: { entra: NORTE }, dLin: 40 }), B({ ruta: { entra: OESTE }, dLin: 3, v0: 0 }), C({ ruta: { entra: ESTE }, dLin: 3, v0: 0 })],
        textos: { inicio: 'A viene con el semáforo en verde. En el cruce hay un agente, pero A solo mira la luz.', 'agente:alto': 'El agente levanta el brazo: tienen que pararse todos los que se acercan.', 'agente:brazos': 'Extiende los brazos y da paso a B y a C.', 'A:saltaAgente': 'A entra «porque está en verde». El agente le había mandado parar.', 'B:frenazo': 'B, que pasaba porque el agente le había dado paso, tiene que frenar a fondo para no darle.', fin: 'Si hay un agente, el semáforo deja de contar: se hace lo que diga el agente.' } },
    ],
  },
  {
    id: 'TE-02', grupo: 'temario', corto: 'El agente pide ir despacio', titulo: 'Un agente mueve el brazo de arriba abajo: reducir la velocidad', yo: 'A', dur: 26, via: { ...VIA, linea: [[Infinity, 'continua']], senalAdelantar: false },
    agente: { u: -28, der: 5.35, mira: 1, fases: [{ t: 0, gesto: 'despacio' }] },
    norma: 'RGC art. 141; anexo I, 1.1.d', fuente: 'Norma',
    variantes: [
      { n: 'Bien: afloja antes de saber por qué', ok: true,
        actores: [A({ u: -150, v: 85, vel: 85, alcance: 75, plan: [{ cuando: { t: 1.1 }, haz: 'vel', v: 35, suceso: 'afloja2' }, { cuando: { u: 92 }, haz: 'vel', v: 70 }] }), B({ u: 58, parado: true, plan: [{ cuando: { t: 12.5 }, haz: 'vel', v: 40 }] }), { id: 'G', nombre: 'Policía', tipo: 'policia', color: BLANCO, u: 63, carril: 'arcen', orilla: 0.55, parado: true, luz: 'emerg' }, { id: 'X', nombre: 'Coche averiado', tipo: 'turismo', color: GRIS, u: 74, carril: 'arcen', orilla: 0.55, averiado: true, luz: 'emerg', v16: true }],
        textos: { inicio: 'A va a 85. En el arcén, un agente mueve el brazo extendido de arriba abajo.', 'A:afloja2': 'Esa señal obliga a reducir la velocidad. A levanta el pie y frena, aunque todavía no vea el motivo.', 'A:alcanza': 'Había un coche parado en el carril: A llega despacio y le sobra sitio.', fin: 'El agente ve lo que tú aún no ves. Si pide ir más despacio, se afloja en ese momento.' } },
      { n: 'Mal: sigue a la misma velocidad', ok: false, espera: 'A:frenazo',
        actores: [A({ u: -150, v: 85, vel: 85, alcance: 62, reac: 1 }), B({ u: 58, parado: true }), { id: 'G', nombre: 'Policía', tipo: 'policia', color: BLANCO, u: 63, carril: 'arcen', orilla: 0.55, parado: true, luz: 'emerg' }, { id: 'X', nombre: 'Coche averiado', tipo: 'turismo', color: GRIS, u: 74, carril: 'arcen', orilla: 0.55, averiado: true, luz: 'emerg', v16: true }],
        textos: { inicio: 'A va a 85. En el arcén, un agente mueve el brazo extendido de arriba abajo.', 'A:frenazo': 'A no ha hecho caso y se encuentra un coche parado en su carril. Frena a fondo.', choque: 'No le da tiempo a parar.', fin: 'La señal del agente era para esto: había que reducir la velocidad al verla.' } },
    ],
  },
  // ------------------------------------------------------------- paso a nivel --------------------------------------------------------------
  {
    id: 'TE-03', grupo: 'temario', corto: 'Barreras que bajan', titulo: 'Paso a nivel con barreras: se encienden las luces rojas', yo: 'A', dur: 36, via: { ...VIA, linea: [[-30, 'discontinua'], [110, 'continua'], [Infinity, 'discontinua']], senalAdelantar: false, pasoNivel: BARRERAS },
    norma: 'RGC arts. 95.1, 95.2 y 96.1; anexo I, 4.2.b', fuente: 'Norma',
    variantes: [
      { n: 'Bien: espera detrás del que ya espera', ok: true,
        actores: [A({ u: -104, v: 60, vel: 60 }), B({ u: -62, v: 60, vel: 60 }), C({ sentido: -1, u: 150, v: 60, vel: 60 })],
        textos: { inicio: 'A y B llegan a un paso a nivel con barreras. Ya han aflojado: hay que llegar por debajo del límite.', 'tren:luces': 'Se encienden dos luces rojas que se van turnando. Desde ese momento no se pasa.', 'B:para': 'B se detiene en la línea.', 'A:para': 'A se queda detrás, en su carril. No adelanta a B para ponerse delante.', 'tren:llega': 'Pasa el tren. Aunque ya se vea la cola, puede venir otro: hay que esperar a que se levanten las barreras.', 'tren:sube': 'Las barreras empiezan a subir. Todavía no: con la barrera en movimiento tampoco se entra.', 'B:cruzaVia': 'Barreras arriba y luces apagadas. Ahora sí, uno detrás de otro y sin pararse encima de la vía.', fin: 'Luces rojas, barrera cerrada o barrera moviéndose, para bajar o para subir: se espera, uno detrás de otro.' } },
      { n: 'Mal: acelera para que no le pille', ok: false, cola: 14.5, espera: 'A:saltaBarrera',
        actores: [A({ u: -90, v: 60, vel: 60, exceso: true, saltaVia: true, plan: [{ cuando: { t: 4.4 }, haz: 'vel', v: 92, suceso: 'acelera' }, { cuando: { u: 70 }, haz: 'vel', v: 60 }] }), C({ sentido: -1, u: 150, v: 60, vel: 60 })],
        textos: { inicio: 'A llega a un paso a nivel con barreras.', 'tren:luces': 'Se encienden las luces rojas: ya no se puede entrar.', 'A:acelera': 'A calcula que le da tiempo y acelera.', 'A:saltaBarrera': 'Entra con las barreras bajando.', 'A:libraVia': 'Esta vez ha pasado. Si el coche se le cala, o si la barrera de salida ya está abajo, se queda encerrado en la vía.', 'tren:llega': 'El tren pasa unos segundos después. No puede frenar para esquivar a nadie.', fin: 'Con las luces rojas encendidas no se entra, por mucho que la barrera siga alta.' } },
    ],
  },
  {
    id: 'TE-04', grupo: 'temario', corto: 'No cabes al otro lado', titulo: 'Paso a nivel sin barreras con cola al otro lado', yo: 'A', dur: 44, via: { ...VIA, vmax: 70, linea: [[-30, 'discontinua'], [110, 'continua'], [Infinity, 'discontinua']], senalAdelantar: false, pasoNivel: { u: 40, tipo: 'sin', trenes: [{ t: 18, dir: -1, v: 60, L: 46 }] } },
    norma: 'RGC arts. 95.1, 95.3, 96.2 y 97.1; señales P-8 y P-11', fuente: 'Norma',
    variantes: [
      { n: 'Bien: espera fuera hasta que quepa', ok: true, cola: 10, cond: { pasoNivel: { u: 40, tipo: 'sin', trenes: [{ t: 18, dir: -1, v: 60, L: 46 }] } },
        actores: [A({ u: -80, v: 50, vel: 50 }), B({ u: 50, parado: true, plan: [{ cuando: { t: 23.5 }, haz: 'vel', v: 40 }] }), C({ u: 57, parado: true, plan: [{ cuando: { t: 22.2 }, haz: 'vel', v: 40 }] })],
        textos: { inicio: 'Paso a nivel sin barreras: solo el aspa y las señales. Al otro lado hay cola.', 'A:noCabe': 'A mira más allá de la vía: detrás de B no cabe. Si entra, se queda encima. Espera antes de la vía.', 'tren:llega': 'Y pasa un tren. Sin barreras ni luces, es el conductor quien tiene que mirar a los dos lados.', 'A:cruzaVia': 'B ha avanzado y ya hay sitio. A vuelve a mirar, comprueba que no viene nadie y cruza de una vez.', fin: 'Antes de entrar en la vía: que no venga el tren y que quepas entero al otro lado. Y se cruza sin entretenerse.' } },
      { n: 'Mal: se queda encima de la vía', ok: false, espera: 'A:sobreVia', cola: 11.5, cond: { pasoNivel: { u: 40, tipo: 'sin', trenes: [{ t: 26.5, dir: -1, v: 60, L: 46 }] } },
        actores: [A({ u: -80, v: 50, vel: 50, bloquea: true, saltaVia: true, hueco0: 2 }), B({ u: 47.6, parado: true, plan: [{ cuando: { t: 19 }, haz: 'vel', v: 40 }] }), C({ u: 54.6, parado: true, plan: [{ cuando: { t: 17.8 }, haz: 'vel', v: 40 }] })],
        textos: { inicio: 'Paso a nivel sin barreras. Al otro lado hay cola, pero A sigue a los de delante.', 'A:cruzaVia': 'A entra sin mirar si cabe.', 'A:sobreVia': 'No cabía. A se queda parado con la parte de atrás sobre la vía, sin poder avanzar ni retroceder.', 'A:libraVia': 'La cola se mueve y A sale de la vía.', 'tren:llega': 'El tren pasa pocos segundos después.', fin: 'Ha tenido suerte. Si el coche se queda en la vía: fuera todos los ocupantes y a quitarlo de ahí cuanto antes. Si no se puede, avisar para que pare el tren.' } },
    ],
  },
  // ----------------------------------------------------------------- túnel -----------------------------------------------------------------
  {
    id: 'TE-05', grupo: 'temario', corto: 'Uno lento en el túnel', titulo: 'Túnel de un carril por sentido con un vehículo lento delante', yo: 'A', dur: 34, via: { ...TUNEL, tunel: { u0: -125, u1: 140 } },
    norma: 'RGC arts. 95.6, 87.1.d y 101.1', fuente: 'Norma',
    variantes: [
      { n: 'Bien: luces, distancia y paciencia', ok: true, cola: 25,
        actores: [A({ u: -262, v: 58, vel: 62, distancia: 6, faros: ['no', ['A:enciende', 'cruce']], plan: [{ cuando: { t: 1.4 }, haz: 'luces', que: null, suceso: 'enciende' }] }), furgo({ u: -168, v: 52, vel: 52, faros: 'cruce' }), C({ sentido: -1, u: 190, v: 70, vel: 70, faros: 'cruce' })],
        textos: { inicio: 'A se acerca a un túnel. Delante va una furgoneta a poco más de 50.', 'A:enciende': 'Antes de entrar, luz de cruce, sea de día o de noche.', 'A:entraTunel': 'Dentro deja al menos 100 metros o 4 segundos con el de delante, porque no va a adelantar.', 'F:saleTunel': 'La furgoneta ya sale. A no la ha adelantado: con un solo carril por sentido, dentro del túnel está prohibido.', 'A:saleTunel': 'Fuera del túnel ya se puede pensar en adelantar, si la línea y la vista lo permiten.', fin: 'En un túnel así: luz de cruce, 100 metros o 4 segundos si no vas a adelantar, y nada de adelantar, parar, cambiar de sentido ni dar marcha atrás.' } },
      { n: 'Mal: se pega y adelanta dentro', ok: false, espera: 'A:adelantaTunel',
        actores: [A({ u: -200, v: 70, vel: 78, distancia: 0.8, faros: 'no', atento: true, plan: [{ cuando: { tras: 'A:entraTunel', mas: 1.2 }, haz: 'adelanta', a: 'F', vel: 84, mira: false, avisa: 0.6, desiste: false, apura: 88 }] }), furgo({ u: -168, v: 52, vel: 52, faros: 'cruce' }), C({ sentido: -1, u: 305, v: 70, vel: 70, faros: 'cruce' })],
        textos: { inicio: 'A alcanza a una furgoneta justo antes de un túnel. Va sin luces.', 'A:pegado': 'Dentro del túnel A se pega a la furgoneta.', 'A:saleAdelantar': 'Y sale a adelantar pisando la línea continua.', 'A:apura': 'Viene C de frente. A ya no puede volver atrás y acelera.', 'C:deFrente': 'C se encuentra un coche sin luces en su carril y tiene que frenar.', fin: 'Dentro de un túnel con un carril por sentido no se adelanta. No hay arcén ni escapatoria.' } },
    ],
  },
  {
    id: 'TE-06', grupo: 'temario', corto: 'Retención en el túnel', titulo: 'El tráfico se para dentro del túnel', yo: 'A', dur: 46, via: { ...TUNEL, tunel: { u0: -120, u1: 150, salidas: [18, 96] } },
    norma: 'RGC art. 97.3 (retención)', fuente: 'Norma',
    variantes: [
      { n: 'Bien: avisa, deja sitio y apaga el motor', ok: true, faros: 1,
        actores: [A({ u: -112, v: 65, vel: 65, hueco0: 11, faros: ['cruce', ['A:apaga', 'posicion'], ['A:arranca', 'cruce']], motorApagado: 'A:apaga', plan: [{ cuando: { t: 1.2 }, haz: 'luces', que: 'emerg', suceso: 'avisa' }, { cuando: { tras: 'A:para', mas: 2.4 }, haz: 'luces', que: 'emerg', suceso: 'apaga' }, { haz: 'para', hasta: { t: 31 } }, { haz: 'luces', que: null, suceso: 'arranca' }, { haz: 'vel', v: 45 }] }),
          B({ u: 20, parado: true, luz: 'emerg', faros: 'cruce', plan: [{ cuando: { t: 26 }, haz: 'luces', que: null }, { haz: 'vel', v: 45 }] }), C({ u: 34, parado: true, luz: 'emerg', faros: 'cruce', plan: [{ cuando: { t: 21 }, haz: 'luces', que: null }, { haz: 'vel', v: 45 }] })],
        textos: { inicio: 'Dentro del túnel hay una retención. B y C están parados.', 'A:avisa': 'A enciende las luces de emergencia para avisar a los que vienen detrás, y reduce.', 'A:para': 'Se detiene lejos de B, no pegado: así queda sitio para maniobrar.', 'A:apaga': 'Apaga el motor y deja encendidas las luces de posición. Se queda dentro del coche.', 'A:arranca': 'La fila se mueve. A arranca, quita las de emergencia y sigue.', fin: 'Retención en un túnel: avisar, dejar sitio, motor apagado, luz de posición y nadie se baja.' } },
      { n: 'Mal: se pega y se baja', ok: false, espera: 'A:seBaja',
        actores: [A({ u: -112, v: 65, vel: 65, hueco0: 0.8, faros: 'cruce', sinConductor: false, plan: [{ cuando: { tras: 'A:para', mas: 2 }, haz: 'luces', que: null, suceso: 'seBaja' }] }), B({ u: 20, parado: true, luz: 'emerg', faros: 'cruce' }), C({ u: 34, parado: true, luz: 'emerg', faros: 'cruce' })],
        gente: [{ tras: 'A:seBaja', mas: 0.4, modelo: 'adulto3', color: 0x3f6f9a, vel: 4, camino: [[13.2, 0.35], [16, 0.25], [30, 0.3], [37.5, 0.4]] }], cola: 11,
        textos: { inicio: 'Dentro del túnel hay una retención. B y C están parados.', 'A:para': 'A se para pegado a B, sin avisar a nadie y con el motor en marcha.', 'A:seBaja': 'Y se baja para ver qué pasa, andando por la calzada.', fin: 'En una retención dentro del túnel no se abandona el coche, y se para lo más lejos posible del de delante.' } },
    ],
  },
  {
    id: 'TE-07', grupo: 'temario', corto: 'Avería en el túnel', titulo: 'El coche falla dentro del túnel', yo: 'A', dur: 40, via: { ...TUNEL, tunel: { u0: -120, u1: 150, salidas: [69, -40] }, apartadero: { u0: 24, u1: 72, cuna: 14, w: 3 } },
    norma: 'RGC arts. 97.3, 118.4 y 130', fuente: 'Norma',
    variantes: [
      { n: 'Bien: llega al apartadero y salen todos', ok: true,
        actores: [A({ u: -118, v: 65, vel: 65, faros: ['cruce', ['A:apaga', 'posicion']], motorApagado: 'A:apaga', v16: 'A:baliza', plan: [{ cuando: { t: 1.4 }, haz: 'luces', que: 'emerg', suceso: 'falla' }, { haz: 'vel', v: 40 }, { cuando: { u: 12 }, haz: 'carril', a: 'apartadero', orilla: 0.35, int: false, cede: false, dur: 3 }, { haz: 'para', u: 65, seg: 1.2 }, { haz: 'vel', v: 0 }, { haz: 'luces', que: 'emerg', suceso: 'apaga' }, { cuando: { tras: 'A:apaga', mas: 1.4 }, haz: 'luces', que: 'emerg', suceso: 'baliza' }, { cuando: { tras: 'A:baliza', mas: 1.6 }, haz: 'luces', que: 'emerg', suceso: 'salen' }] }),
          B({ u: -250, v: 60, vel: 60, distancia: 5, faros: 'cruce' }), C({ sentido: -1, u: 180, v: 65, vel: 65, faros: 'cruce' })],
        gente: [{ tras: 'A:salen', mas: 0, modelo: 'adulto3', color: 0x3f6f9a, chaleco: true, vel: 5, entra: true, acera: 0, camino: [[62.6, 7.1], [66.2, 7.3], [69, 8.1]] }, { tras: 'A:salen', mas: 1.6, modelo: 'adulto2', color: 0x9a5a3f, vel: 5, entra: true, camino: [[61.6, 7.1], [66.2, 7.3], [69, 8.1]] }], cola: 11,
        textos: { inicio: 'A circula por un túnel y el motor empieza a fallar.', 'A:falla': 'Luces de emergencia. El coche todavía anda: no se para ahí. Intenta llegar a la salida y, si no puede, a la zona de emergencia más cercana.', 'A:cambia0': 'Un apartadero. A se mete en él y deja libre el carril.', 'A:apaga': 'Motor apagado, con las luces de emergencia y de posición encendidas.', 'A:baliza': 'Enciende la luz de avería ámbar en el techo.', 'A:salen': 'Salen todos por el lado contrario al tráfico y van a la salida de emergencia. La ayuda se pide desde el poste de auxilio.', fin: 'Si el coche anda, hasta la salida o, si no llega, hasta la zona de emergencia. Después: motor apagado, luces, señal, pedir auxilio y todos fuera del túnel.' } },
      { n: 'Mal: se para en el carril', ok: false, espera: 'B:frenazo', cola: 6,
        actores: [A({ u: -118, v: 65, vel: 65, faros: 'cruce', plan: [{ cuando: { t: 1.4 }, haz: 'frena', dec: 3.4, hasta: 0, suceso: 'falla' }, { cuando: { tras: 'A:para', mas: 1.6 }, haz: 'luces', que: null, suceso: 'seBaja' }] }), B({ u: -178, v: 72, vel: 72, distancia: 1.6, reac: 1.5, alcance: 44, faros: 'cruce' })],
        textos: { inicio: 'A circula por un túnel y el motor empieza a fallar.', 'A:falla': 'El coche aún andaba, pero A se detiene en mitad del carril, sin luces de emergencia.', 'B:frenazo': 'B viene detrás y se lo encuentra parado: frena a fondo.', fin: 'Si la avería permite seguir, hay que llegar a la salida o a la zona de emergencia, y siempre avisando.' } },
    ],
  },
  // -------------------------------------------------------------- otros casos --------------------------------------------------------------
  {
    id: 'TE-08', grupo: 'temario', corto: 'Curva a la izquierda ciega', titulo: 'Curva a la izquierda sin visibilidad: cada uno por su mitad', yo: 'A', dur: 20,
    via: { clase: 'convencional', vmax: 60, w: 3.2, arcen: 0.6, vista: 120, encuadre: 45, curva: { u0: -55, u1: 60, radio: 75, lado: 'izq', vision: 48 }, linea: [[-90, 'discontinua'], [95, 'continua'], [Infinity, 'discontinua']] },
    norma: 'RGC arts. 29.1 y 46.1.h', fuente: 'Norma',
    variantes: [
      { n: 'Bien: por su derecha', ok: true, cola: 11,
        actores: [A({ u: -105, v: 55, vel: 55, orilla: 0.25, plan: [{ cuando: { t: 1.2 }, haz: 'vel', v: 42, suceso: 'reduce' }] }), B({ sentido: -1, u: 92, v: 45, vel: 45, orilla: 0.2 })],
        textos: { inicio: 'Curva a la izquierda. El talud no deja ver si viene alguien.', 'A:reduce': 'A reduce antes de entrar y se ciñe a su derecha.', fin: 'Venía B y los dos han cabido, porque cada uno iba por su mitad.' } },
      { n: 'Mal: corta la curva', ok: false, espera: 'choque',
        actores: [A({ u: -105, v: 58, vel: 58, reac: 0.7, plan: [{ cuando: { u: -72 }, haz: 'carril', orilla: -1.9, int: false, cede: false, dur: 2.6, suceso: 'corta' }] }), B({ sentido: -1, u: 92, v: 48, vel: 48, orilla: 0.1 })],
        textos: { inicio: 'Curva a la izquierda. El talud no deja ver si viene alguien.', 'A:corta': 'A la ataja por dentro y pisa la mitad del sentido contrario.', 'B:deFrente': 'Viene B por su sitio. Cuando se ven ya no queda espacio.', choque: 'Choque de frente.', fin: 'En una curva sin visibilidad la otra mitad de la calzada se deja libre del todo, haya línea pintada o no.' } },
    ],
  },
  {
    id: 'TE-09', grupo: 'temario', corto: 'Adelantar junto a un paso', titulo: 'El de delante frena justo antes de un paso de peatones', yo: 'A', dur: 24, via: { clase: 'calle', carriles: 1, vmax: 30, vista: 62, pasos: [0], linea: [[Infinity, 'discontinua']] },
    norma: 'RGC arts. 87.1.b y 65.1.a', fuente: 'Norma',
    variantes: [
      { n: 'Bien: se queda detrás', ok: true,
        actores: [A({ u: -52, v: 28, vel: 28 }), furgo({ u: -37, v: 18, vel: 18, plan: [{ cuando: { u: 6 }, haz: 'vel', v: 30 }] }), { id: 'P', nombre: 'Peatón', tipo: 'peaton', modelo: 'adulto2', color: NARANJA, camino: [[0.2, 6.4], [0.2, -5.4]], vel: 4.7, cuando: { t: 2.6 } }],
        textos: { inicio: 'Una furgoneta va despacio y A la alcanza. Hay un paso de peatones delante.', 'F:cede': 'La furgoneta frena. A no ve por qué, pero cerca de un paso eso suele significar que cruza alguien.', 'F:para': 'A se queda detrás: junto a un paso de peatones no se adelanta.', 'P:llega': 'El peatón ha terminado de cruzar.', fin: 'En un paso de peatones, y en sus proximidades, no se adelanta. Quien va delante te tapa al que cruza.' } },
      { n: 'Mal: adelanta y se lo encuentra', ok: false, espera: 'choque',
        actores: [A({ u: -52, v: 28, vel: 30, atento: false, cede: false, plan: [{ cuando: { t: 0.8 }, haz: 'adelanta', a: 'F', mira: false, avisa: 0.5, desiste: false }] }), furgo({ u: -37, v: 18, vel: 18 }), { id: 'P', nombre: 'Peatón', tipo: 'peaton', modelo: 'adulto2', color: NARANJA, camino: [[0.2, 6.4], [0.2, -5.4]], vel: 4.7, cuando: { t: 0.9 } }],
        textos: { inicio: 'Una furgoneta va despacio y A la alcanza. Hay un paso de peatones delante.', 'A:saleAdelantar': 'A se impacienta y la adelanta justo antes del paso.', 'F:cede': 'La furgoneta frenaba porque cruza un peatón. A no lo ve: se lo tapa ella.', choque: 'El peatón sale de detrás de la furgoneta y A lo atropella.', fin: 'Si alguien frena cerca de un paso, no le adelantes: está dejando cruzar.' } },
    ],
  },
  {
    id: 'TE-10', grupo: 'temario', corto: 'Bajan del autobús', titulo: 'Viajeros que bajan del autobús y cruzan el carril bici', yo: 'A', dur: 22, via: { clase: 'calle', carriles: 1, w: 3.3, vmax: 30, vista: 62, bici: { lado: 1, ancho: 1.9 }, senales: [{ tipo: 'S-19', u: 7.5, s: 1 }] },
    norma: 'RGC arts. 65.1.d y 46.1.e', fuente: 'Norma',
    variantes: [
      { n: 'Bien: les deja pasar', ok: true,
        actores: [{ id: 'A', nombre: 'A (tú)', tipo: 'ciclista', color: AZUL, u: -42, v: 18, vel: 18, carril: 'bici', plan: [{ cuando: { u: -20 }, haz: 'vel', v: 11, suceso: 'modera' }, { haz: 'para', u: 0.4, hasta: { tras: 'Q:llega' }, suceso: 'espera' }, { haz: 'vel', v: 18 }] },
          { id: 'K', nombre: 'Autobús', tipo: 'bus', color: BLANCO, u: 0, parado: true, orilla: 0.12 }, { id: 'P', nombre: 'Viajera', tipo: 'peaton', modelo: 'adulto2', color: NARANJA, camino: [[3.6, 3.65], [3.6, 7.2]], vel: 4, cuando: { t: 6.2 } }, { id: 'Q', nombre: 'Viajero', tipo: 'peaton', modelo: 'mayor', color: VERDE, camino: [[2.4, 3.65], [2.4, 7.2]], vel: 2.8, cuando: { t: 7 } }],
        textos: { inicio: 'A va en bici por su carril. A la izquierda, un autobús parado en su parada: están bajando viajeros.', 'A:modera': 'A afloja al acercarse a la parada.', 'A:para': 'Los viajeros tienen que cruzar el carril bici para llegar a la acera: pasan ellos primero.', 'Q:llega': 'Ya están en la acera. A sigue.', fin: 'Entre el autobús y la acera, quien baja o va a subir tiene prioridad. Vale para coches y para bicis.' } },
      { n: 'Mal: sigue sin aflojar', ok: false, espera: 'choque',
        actores: [{ id: 'A', nombre: 'A (tú)', tipo: 'ciclista', color: AZUL, u: -42, v: 20, vel: 20, carril: 'bici', atento: false }, { id: 'K', nombre: 'Autobús', tipo: 'bus', color: BLANCO, u: 0, parado: true, orilla: 0.12 }, { id: 'P', nombre: 'Viajera', tipo: 'peaton', modelo: 'adulto2', color: NARANJA, camino: [[3.6, 3.65], [3.6, 7.2]], vel: 4, cuando: { t: 7.3 } }],
        textos: { inicio: 'A va en bici por su carril. A la izquierda, un autobús parado en su parada: están bajando viajeros.', 'P:cruza': 'Una viajera cruza hacia la acera. A no ha aflojado.', choque: 'A se la lleva por delante.', fin: 'Al llegar a una parada con el autobús detenido se afloja y se deja pasar a quien baja.' } },
    ],
  },
  {
    id: 'TE-11', grupo: 'temario', corto: 'Bici en sentido contrario', titulo: 'Calle de sentido único a 30 en la que las bicis pueden ir al revés', yo: 'A', dur: 24, via: { clase: 'calle', carriles: 1, w: 2.5, vmax: 30, vista: 62, linea: [[Infinity, 'ninguna']] },
    placas: [{ u: 44, s: -1, fuera: 0.5, tipos: ['R-101', 'S-880-excepto-ciclos'] }],
    norma: 'RGC art. 153.6 (en vigor desde el 1/10/2026)', fuente: 'Norma',
    variantes: [
      { n: 'Bien: se orilla a su derecha', ok: true,
        actores: [A({ u: -50, v: 28, vel: 28, orilla: -1.0, plan: [{ cuando: { t: 1.4 }, haz: 'carril', orilla: 0.12, int: false, dur: 2.2, suceso: 'seOrilla' }, { haz: 'vel', v: 18 }, { cuando: { delante: ['C', 1] }, haz: 'carril', orilla: -1.0, int: false, dur: 3 }, { haz: 'vel', v: 28 }] }), { id: 'C', nombre: 'Ciclista', tipo: 'ciclista', color: VERDE, sentido: -1, u: 40, v: 15, vel: 15, orilla: 0.55 }],
        textos: { inicio: 'Calle de sentido único, a 30. A va en el sentido de la calle y viene una bici de frente. Las señales lo permiten aquí.', 'A:seOrilla': 'A se pega a su derecha y afloja, para dejarle sitio.', fin: 'Donde está señalizado, las bicis circulan en los dos sentidos. El coche se orilla a su derecha para que pasen seguras.' } },
      { n: 'Bien: no caben, sigue el del sentido de la calle', ok: true, admite: ['A:deFrente', 'C:deFrente', 'A:pasaCerca'],
        actores: [A({ u: -50, v: 25, vel: 25, orilla: -1.0, plan: [{ cuando: { u: -20 }, haz: 'carril', orilla: -1.95, int: false, cede: false, dur: 2, suceso: 'entraHueco' }, { cuando: { u: 21 }, haz: 'carril', orilla: 0.05, int: false, cede: false, dur: 2.2 }] }), ...[[-4, GRIS], [2.2, NEGRO], [8.4, BLANCO]].map(([u, color], i) => ({ id: 'P' + (i + 1), nombre: 'Coche aparcado', tipo: 'turismo', color, u, orilla: 0.45, parado: true, averiado: true })), { id: 'C', nombre: 'Ciclista', tipo: 'ciclista', color: VERDE, sentido: -1, u: 58, v: 15, vel: 15, orilla: 0.8, plan: [{ haz: 'para', u: 38, hasta: { pasa: 'A' }, suceso: 'mira' }, { haz: 'vel', v: 15 }] }],
        textos: { inicio: 'La misma calle, pero con coches aparcados: por ahí no caben a la vez el coche y la bici.', 'A:entraHueco': 'A no puede apartarse más. En ese caso tiene prioridad quien va en el sentido de la calle.', 'C:para': 'El ciclista espera donde sí cabe.', fin: 'Si no hay sitio para los dos, pasa primero quien va en el sentido propio de la calle.' } },
      { n: 'Mal: va por el centro y no se aparta', ok: false, espera: 'C:deFrente',
        actores: [A({ u: -50, v: 30, vel: 30, orilla: -1.65, atento: false }), { id: 'C', nombre: 'Ciclista', tipo: 'ciclista', color: VERDE, sentido: -1, u: 40, v: 15, vel: 15, orilla: 0.3, tFrente: 4, tPeligro: 1.8, plan: [{ cuando: { t: 3.4 }, haz: 'carril', orilla: 0.9, int: false, cede: false, dur: 1.2 }] }],
        textos: { inicio: 'Calle de sentido único, a 30. Las bicis pueden venir de frente y A va por el centro.', 'C:deFrente': 'El ciclista se encuentra el coche encima y tiene que frenar y pegarse al bordillo.', fin: 'Había sitio para los dos si A se orillaba a su derecha. Que la calle sea de sentido único no quita que la bici pueda venir de frente.' } },
    ],
  },
  // ------------------------------------------------------------ segunda tanda -------------------------------------------------------------
  // Los consejos (sueño, bajada, ABS, conducción eficiente) salen de los manuales de la DGT que cita cada escena; no son normas, y lo dicen.
  {
    id: 'TE-12', grupo: 'temario', corto: 'Sueño de madrugada', titulo: 'Entra sueño conduciendo de madrugada', yo: 'A', dur: 34, ambiente: 'noche', via: { ...VIA, noche: true, vista: 160, linea: [[Infinity, 'discontinua']], apartadero: { u0: 45, u1: 106, cuna: 22, w: 3.4 } },
    norma: 'RGC arts. 17.1 y 45. Las señales del sueño y cómo descansar son consejo: manual básico de la DGT, tema 3, y manual II, «el sueño»', fuente: 'Norma y consejo de la DGT',
    variantes: [
      { n: 'Bien: para en cuanto lo nota', ok: true, cola: 8,
        actores: [A({ u: -135, v: 80, vel: 80, faros: ['cruce', ['A:apaga', 'posicion']], motorApagado: 'A:apaga', plan: [{ cuando: { t: 1.4 }, haz: 'luces', que: null, suceso: 'bosteza' }, { cuando: { t: 5 }, haz: 'vel', v: 38, suceso: 'decide' }, { cuando: { u: 14 }, haz: 'carril', a: 'apartadero', dur: 3.2, avisa: 1.2 }, { haz: 'para', u: 94, seg: 1.2 }, { haz: 'vel', v: 0 }, { haz: 'luces', que: null, suceso: 'apaga' }] }), C({ sentido: -1, u: 140, v: 80, vel: 80 })],
        textos: { inicio: 'Son las cuatro de la mañana y A lleva casi dos horas seguidas al volante.', 'A:bosteza': 'Bosteza, le pesan los párpados y ya no recuerda el último kilómetro. Son señales de sueño.', 'A:decide': 'No espera a que se le pase: busca un sitio seguro, fuera de la calzada.', 'A:cambia0': 'Un apartadero. Avisa con el intermitente y entra.', 'A:apaga': 'Motor apagado. Dormir 20 o 30 minutos es lo que recomienda la DGT. Abrir la ventanilla o subir la música no es descansar.', fin: 'Con sueño se para. Y sin sueño, también: un descanso cada dos horas o cada 200 kilómetros.' } },
      { n: 'Mal: «ya queda poco»', ok: false, espera: 'A:saleVia',
        actores: [A({ u: -135, v: 85, vel: 85, atento: false, saleVia: { u: 24, lado: 'der' }, plan: [{ cuando: { t: 1.4 }, haz: 'luces', que: null, suceso: 'bosteza' }, { cuando: { u: -24 }, haz: 'carril', orilla: 0.75, int: false, cede: false, dur: 2.4, suceso: 'cabecea' }] }), C({ sentido: -1, u: 150, v: 80, vel: 80 })],
        textos: { inicio: 'Son las cuatro de la mañana y A lleva casi dos horas seguidas al volante.', 'A:bosteza': 'Bosteza y se le cierran los ojos. Piensa que ya queda poco y baja la ventanilla.', 'A:cabecea': 'Se duerme un momento sin darse cuenta. En dos segundos, a 85, el coche recorre unos 47 metros sin nadie al volante.', 'A:saleVia': 'El coche se va solo hacia la derecha y se sale de la carretera.', fin: 'Esta vez no había nadie. El sueño no se aguanta: se para a las primeras señales.' } },
    ],
  },
  {
    id: 'TE-13', grupo: 'temario', corto: 'Calle para jugar', titulo: 'Zona de estancia y juego: los peatones van primero', yo: 'A', dur: 34, via: ZONA,
    placas: [{ u: -30, s: 1, fuera: 0.8, tipos: ['S-28', 'R-301:10'] }, { u: 30, s: -1, fuera: 0.8, tipos: ['S-28', 'R-301:10'] }],
    norma: 'Señales S-28 y S-47 (catálogo del RD 465/2025); RGC art. 46.1', fuente: 'Norma',
    variantes: [
      { n: 'Bien: a 10 y esperando lo que haga falta', ok: true,
        actores: [A({ u: -36, v: 10, vel: 10, plan: [{ haz: 'para', u: -4.5, hasta: { tras: 'Q:llega' }, suceso: 'losVe' }, { haz: 'vel', v: 10 }] }), nino('P', NARANJA, [[1.5, 4.4], [-0.5, 0.6], [2.4, -1.2], [1.4, -4.6]], 5, 6.5), nino('Q', VERDE, [[5.5, 4.2], [3.2, 1.6], [4.6, -4.4]], 4, 7.5)],
        textos: { inicio: 'La señal azul con la casa y el niño abre una zona de estancia y juego. A entra a 10 por hora, que es el máximo.', 'P:cruza': 'Dos niños juegan en mitad de la calle. Aquí está permitido: los peatones pueden usar toda la calzada.', 'A:para': 'A se detiene y espera. No toca el claxon ni avanza para que se aparten.', 'Q:llega': 'Ya se han apartado. A sigue a 10.', fin: 'En esta zona no hay pasos de peatones pintados: todo es de los peatones y el coche es el invitado.' } },
      { n: 'Bien: zona de coexistencia, a 20', ok: true, cond: { vmax: 20 }, placas: [{ u: -30, s: 1, fuera: 0.8, tipos: ['S-47'] }, { u: 30, s: -1, fuera: 0.8, tipos: ['S-47'] }],
        actores: [A({ u: -48, v: 20, vel: 20, hueco0: 3.5, distancia: 2.5, plan: [{ cuando: { t: 1.6 }, haz: 'vel', v: 9, suceso: 'afloja' }, { cuando: { u: -21 }, haz: 'vel', v: 5, suceso: 'sigueDetras' }, { cuando: { tras: 'P:llega', mas: 0.3 }, haz: 'vel', v: 18 }] }), { id: 'P', nombre: 'Peatona', tipo: 'peaton', modelo: 'adulto2', color: NARANJA, camino: [[-17, 1.5], [-3.5, 1.3], [0.5, 3.2], [1.2, 4.5]], vel: 4.6, t0: 0 }],
        textos: { inicio: 'Otra señal parecida: zona de coexistencia. Aquí el máximo es 20 por hora y no se juega en la calle.', 'A:afloja': 'Una persona camina por el centro. Puede hacerlo: tiene prioridad en toda la calle.', 'A:sigueDetras': 'A va detrás, a su paso y sin agobiarla.', 'P:llega': 'Se ha apartado cuando ha querido. A continúa.', fin: 'Estancia y juego, 10 por hora. Coexistencia, 20. En las dos pasan primero los peatones.' } },
      { n: 'Mal: entra a 30', ok: false, espera: 'A:frenazo',
        actores: [A({ u: -44, v: 30, vel: 30, exceso: true, alcance: 14.5, reac: 0.7 }), nino('P', NARANJA, [[1.5, 4.4], [1, 0.4], [1.4, -4.6]], 5.5, 2.1), nino('Q', VERDE, [[6.5, 4.2], [6.5, 4.6]], 1, 60)],
        textos: { inicio: 'La misma calle. A no se fija en la señal y entra a 30.', 'P:cruza': 'Un niño sale corriendo a la calzada.', 'A:frenazo': 'A frena a fondo y se queda a un paso de él.', fin: 'A 10 por hora habría bastado con levantar el pie. En una zona de juego hay que contar con que los niños van a salir.' } },
    ],
  },
  {
    id: 'TE-14', grupo: 'temario', corto: 'Aspa roja sobre el carril', titulo: 'Semáforos de carril: flecha oblicua, aspa roja y flecha verde', yo: 'A', dur: 30, via: { clase: 'autovia', carriles: 3, vmax: 80, vista: 200, encuadre: 70 },
    porticos: [{ u: -95, luces: { 1: 'verde', 2: 'verde', 3: 'der' } }, { u: 25, luces: { 1: 'verde', 2: 'verde', 3: 'aspa' } }],
    norma: 'RGC anexo I, 4.3.a, b y c; art. 74.2', fuente: 'Norma',
    variantes: [
      { n: 'Bien: se cambia con la flecha oblicua', ok: true, cola: 6,
        actores: [A({ carril: 3, u: -195, v: 78, vel: 78, plan: [{ cuando: { t: 1.8 }, haz: 'luces', que: null, suceso: 'veFlecha' }, { cuando: { t: 2.4 }, haz: 'carril', a: 2, avisa: 1.5, ajusta: true }] }), B({ carril: 2, u: -190, v: 78, vel: 78 }), C({ carril: 1, u: -160, v: 74, vel: 74 }), obras(118)],
        textos: { inicio: 'Tres carriles y un pórtico con luces encima de cada uno. A va por el de la izquierda.', 'A:veFlecha': 'Sobre su carril parpadea una flecha amarilla inclinada: ese carril se cierra más adelante y hay que irse al de al lado.', 'A:cedeCarril': 'Pone el intermitente y mira. B va justo al lado: A levanta el pie y espera a tener hueco detrás de él.', 'A:cambia0': 'Hay hueco. A se cambia con tiempo.', fin: 'Cuando llega el aspa roja, A ya está bajo una flecha verde. Y detrás del aspa había gente trabajando.' } },
      { n: 'Mal: sigue por debajo del aspa', ok: false, espera: 'A:pasaAspa', cola: 5,
        actores: [A({ carril: 3, u: -195, v: 80, vel: 80, alcance: 66, reac: 0.9, plan: [{ cuando: { u: -95 }, haz: 'luces', que: null, suceso: 'niCaso' }, { cuando: { u: 25 }, haz: 'luces', que: null, suceso: 'pasaAspa' }] }), B({ carril: 2, u: -186, v: 76, vel: 76 }), C({ carril: 1, u: -170, v: 74, vel: 74 }), obras(118)],
        textos: { inicio: 'Tres carriles y un pórtico con luces encima de cada uno. A va por el de la izquierda.', 'A:niCaso': 'Pasa por debajo de la flecha amarilla y no se cambia: «ya lo haré luego».', 'A:pasaAspa': 'Aspa roja: por ese carril no se puede circular. A sigue.', 'A:frenazo': 'El carril estaba cerrado por una furgoneta de mantenimiento. Frenazo.', fin: 'Aspa roja: carril prohibido. Si te pilla dentro, se deja lo antes posible, con intermitente y mirando.' } },
    ],
  },
  {
    id: 'TE-15', grupo: 'temario', corto: 'Bajada larga', titulo: 'Bajada larga: que retenga el motor', yo: 'A', dur: 34, via: { ...VIA, vista: 200, encuadre: 75, pendiente: { sube: -1, pct: 8 }, linea: [[Infinity, 'continua']], senalAdelantar: false },
    norma: 'RGC art. 45; señal P-16a. Bajar con una marcha corta es consejo: manual básico de la DGT, tema 5, y manual II, tema 14', fuente: 'Norma y consejo de la DGT',
    variantes: [
      { n: 'Bien: marcha corta y poco freno', ok: true, cola: 5,
        actores: [A({ u: -190, v: 72, vel: 72, alcance: 74, plan: [{ cuando: { t: 1.4 }, haz: 'vel', v: 54, suceso: 'reduce' }, { cuando: { t: 9 }, haz: 'luces', que: null, suceso: 'aguanta' }, { cuando: { tras: 'A:para', mas: 0.5 }, haz: 'luces', que: null }] }), B({ u: 116, parado: true, luz: 'emerg' }), C({ sentido: -1, u: 170, v: 55, vel: 55 })],
        textos: { inicio: 'La señal avisa de una bajada fuerte y larga: un 8 por ciento.', 'A:reduce': 'Antes de que el coche se lance, A baja de velocidad y mete una marcha más corta.', 'A:aguanta': 'El motor sujeta el coche. El freno se usa de vez en cuando, y descansa entre una vez y otra.', 'A:alcanza': 'Abajo hay un coche parado. A tiene los frenos en buen estado.', 'A:para': 'Se detiene sin apuros.', fin: 'En una bajada larga, marcha corta y pie fuera del acelerador.' } },
      { n: 'Mal: baja pisando el freno todo el rato', ok: false, espera: 'choque',
        actores: [A({ u: -190, v: 72, vel: 78, atento: false, plan: [{ cuando: { t: 1.2 }, haz: 'frena', dec: 1.1, hasta: 64, suceso: 'frena1' }, { haz: 'vel', v: 78 }, { cuando: { t: 4.6 }, haz: 'frena', dec: 1.1, hasta: 64 }, { haz: 'vel', v: 78 }, { cuando: { t: 8 }, haz: 'frena', dec: 0.9, hasta: 66, suceso: 'calientes' }, { haz: 'vel', v: 80 }, { cuando: { u: 42 }, haz: 'frena', dec: 2, hasta: 0, suceso: 'noFrena' }] }), B({ u: 116, parado: true, luz: 'emerg' }), C({ sentido: -1, u: 170, v: 55, vel: 55 })],
        textos: { inicio: 'La misma bajada. A la hace en una marcha larga.', 'A:frena1': 'El coche se lanza y A lo sujeta solo con el freno, una vez y otra.', 'A:calientes': 'Los frenos no tienen tiempo de enfriarse. Cuando se calientan demasiado, sujetan menos.', 'A:noFrena': 'Abajo hay un coche parado. A pisa, pero el coche frena mucho menos de lo que esperaba.', choque: 'No le llega la carretera para parar.', fin: 'Si notas que el freno responde peor en una bajada, reduce de marcha y para en cuanto puedas para que se enfríe.' } },
    ],
  },
  {
    id: 'TE-16', grupo: 'temario', corto: 'Frenar con ABS', titulo: 'Frenazo con ABS: pisar a fondo, no soltar y esquivar', yo: 'A', dur: 22, ambiente: 'lluvia', via: { clase: 'autovia', carriles: 2, vmax: 100, vista: 150, encuadre: 55, firme: 'mojado' },
    norma: 'Consejo: manual II de la DGT, tema 8 (sistema antibloqueo de frenos). De fondo, RGC arts. 45 y 46.1', fuente: 'Consejo de la DGT. Las distancias de la escena son un cálculo orientativo',
    variantes: [
      { n: 'Bien: a fondo, sin soltar, y girando', ok: true, admite: ['frenazo', 'A:frenazo'], cola: 7,
        actores: [A({ u: -125, v: 80, vel: 80, atento: false, plan: [{ cuando: { cerca: ['B', 60] }, haz: 'luces', que: null, suceso: 've' }, { cuando: { tras: 'A:ve', mas: 0.9 }, haz: 'carril', a: 2, orilla: -0.25, avisa: 0, int: false, cede: false, dur: 2.5, sigue: true, suceso: 'pisa' }, { haz: 'frena', dec: 4.4, hasta: 24, suceso: 'esquiva' }, { haz: 'vel', v: 24 }, { cuando: { delante: ['B', 12] }, haz: 'vel', v: 60 }] }), B({ nombre: 'Averiado', u: 30, parado: true, averiado: true, faros: 'no' })],
        textos: { inicio: 'Llueve. A va a 80, por debajo del límite.', 'A:ve': 'Un coche averiado sin luces en su carril. El de la izquierda está libre.', 'A:pisa': 'A pisa el freno a fondo y no lo suelta. El pedal tiembla: es el ABS, y es normal.', 'A:cambia0': 'Con el ABS las ruedas no se bloquean, así que el volante sigue mandando: gira sin dejar de frenar.', fin: 'El ABS no hace milagros: en mojado se necesitan más metros que en seco. Lo que te deja es esquivar mientras frenas.' } },
      { n: 'Mal: suelta el pedal cuando tiembla', ok: false, espera: 'choque',
        actores: [A({ u: -125, v: 80, vel: 80, atento: false, plan: [{ cuando: { cerca: ['B', 60] }, haz: 'luces', que: null, suceso: 've' }, { cuando: { tras: 'A:ve', mas: 0.9 }, haz: 'frena', dec: 4.4, hasta: 68, suceso: 'pisa' }, { haz: 'vel', v: 68 }, { haz: 'luces', que: null, suceso: 'suelta' }, { cuando: { tras: 'A:suelta', mas: 0.8 }, haz: 'frena', dec: 4.4, hasta: 0 }] }), B({ nombre: 'Averiado', u: 30, parado: true, averiado: true, faros: 'no' })],
        textos: { inicio: 'Llueve. A va a 80, por debajo del límite.', 'A:ve': 'Un coche averiado sin luces en su carril.', 'A:pisa': 'A frena a fondo. El pedal empieza a temblar.', 'A:suelta': 'Se asusta, cree que algo se ha roto y levanta el pie. Son unos 15 metros sin frenar.', choque: 'Vuelve a pisar, pero ya no hay sitio. Tampoco ha girado.', fin: 'Si el pedal tiembla en un frenazo, el ABS está trabajando: se sigue pisando a fondo.' } },
    ],
  },
  {
    id: 'TE-17', grupo: 'temario', corto: 'Levantar el pie a tiempo', titulo: 'Conducción eficiente: un semáforo en rojo a lo lejos', yo: 'A', dur: 34,
    cruce: { forma: 'cruz', carriles: 2, w: 3.3, semaforo: { ciclo: [{ dur: 17.5, verde: [ESTE, OESTE] }, { dur: 30, verde: [NORTE, SUR] }], ambar: 3, despeje: 2, t0: 0 } },
    norma: 'Consejo: manual II de la DGT, tema 22 (conducción eficiente: anticipación, inercia y velocidad uniforme)', fuente: 'Consejo de la DGT',
    variantes: [
      { n: 'Bien: deja rodar el coche', ok: true,
        actores: [A({ ruta: { entra: SUR, cEnt: 1, desde: 140 }, dLin: 128, vel: { llega: 48, sale: 46, cruza: 40 }, ordenes: [{ en: -112, v: 24 }, { en: -20, v: 36 }, { en: 6, v: 46 }] }), B({ ruta: { entra: SUR, cEnt: 0, desde: 140 }, dLin: 121, vel: { llega: 50, sale: 48, cruza: 42 } }), C({ ruta: { entra: ESTE, cEnt: 1 }, dLin: 30 })],
        textos: { inicio: 'A y B van a 50. Allí delante, el semáforo está en rojo.', 'C:entra': 'A ya ha levantado el pie: el coche rueda solo y pierde velocidad poco a poco. B sigue a 50.', 'B:para': 'B ha llegado antes, ha frenado y se ha quedado parado.', 'A:entra': 'A llega con el semáforo ya en verde y sigue sin haberse detenido.', fin: 'Mirar lejos y levantar el pie a tiempo ahorra combustible y frenos. Y se llega igual de pronto.' } },
      { n: 'Mal: a 50 hasta el final', ok: false, espera: 'A:para',
        actores: [A({ ruta: { entra: SUR, cEnt: 1, desde: 140 }, dLin: 128, vel: { llega: 50, sale: 48, cruza: 42 } }), D({ ruta: { entra: SUR, cEnt: 1, desde: 165 }, dLin: 148, vel: { llega: 50, sale: 48, cruza: 42 } }), C({ ruta: { entra: ESTE, cEnt: 1 }, dLin: 30 })],
        textos: { inicio: 'A va a 50. Allí delante, el semáforo está en rojo.', 'C:entra': 'A no levanta el pie: sigue a 50 hacia un semáforo en el que tiene que parar.', 'A:para': 'Frena al final y se para. Todo lo que gastó en ir deprisa se pierde en los frenos.', 'A:entra': 'Ahora tiene que volver a arrancar desde cero, que es cuando más se gasta.', fin: 'No es una infracción, pero gasta más y no gana tiempo. El semáforo se veía desde lejos.' } },
    ],
  },
  {
    id: 'TE-18', grupo: 'temario', corto: 'Peatón al salir de la glorieta', titulo: 'Salir de la glorieta con un paso de peatones en la salida', yo: 'A', dur: 40, glorieta: { carriles: 1, cebra: { brazo: ESTE, r: 27.5, ancho: 4 } },
    norma: 'RGC arts. 65.1.a, 76.1 y 124.4', fuente: 'Norma',
    variantes: [
      { n: 'Bien: sale despacio y le deja pasar', ok: true,
        actores: [A({ ruta: { entra: SUR, salidas: 1 }, vel: { llega: 38, anillo: 22, sale: 24 }, paraEn: [{ s: SALE, hasta: 15.8 }] }), B({ ruta: { entra: SUR, salidas: 2 }, s0: -16, vel: { llega: 38, anillo: 22, sale: 35 } }), pie(9)],
        textos: { inicio: 'A va a salir por la primera salida, a la derecha. Justo a la salida hay un paso de peatones.', 'A:entra': 'Al tomar la salida mira la acera: una persona llega al paso.', 'A:para': 'A se detiene antes del paso. La persona cruza primero.', fin: 'En la glorieta se cede a los de dentro al entrar, y a los peatones del paso al salir. A pie se rodea por los pasos: nunca se cruza por el centro.' } },
      { n: 'Mal: acelera para salir', ok: false, espera: 'choque',
        actores: [A({ ruta: { entra: SUR, salidas: 1 }, vel: { llega: 38, anillo: 25, sale: 40 }, atento: false }), pie(6.1)],
        textos: { inicio: 'A va a salir por la primera salida, a la derecha. Justo a la salida hay un paso de peatones.', 'A:sale': 'Solo ha mirado a los coches de la glorieta. En cuanto sale, acelera.', choque: 'Había una persona cruzando por el paso. La atropella.', fin: 'Al salir de una glorieta la vista tiene que ir ya en la acera y en el paso, antes de acelerar.' } },
    ],
  },
  {
    id: 'TE-19', grupo: 'temario', corto: 'Flecha verde a la derecha', titulo: 'Semáforo en rojo con una flecha verde a la derecha', yo: 'A', dur: 25,
    cruce: { forma: 'cruz', carriles: 1, semaforo: { ciclo: [{ dur: 40, verde: [ESTE, OESTE] }, { dur: 20, verde: [NORTE, SUR] }], ambar: 3, despeje: 2, t0: 0, flecha: [{ brazo: SUR, gira: 'der', verde: [[8, 33]] }] } },
    norma: 'RGC anexo I, 4.2.g', fuente: 'Norma',
    variantes: [
      { n: 'Bien: avanza y deja pasar a B', ok: true,
        actores: [A({ ruta: { entra: SUR, gira: 'der' }, dLin: 40, paraEn: [{ dLin: 2.6, hastaPase: 'B' }] }), D({ ruta: { entra: SUR }, dLin: 55 }), B({ ruta: { entra: OESTE }, dLin: 118 })],
        textos: { inicio: 'A va a girar a la derecha. Su semáforo está en rojo y se detiene.', 'sem:flecha': 'Se enciende una flecha verde a la derecha: A puede ir en esa dirección, aunque la otra luz siga en rojo.', 'B:entra': 'Pero B viene por el carril en el que A se va a meter, y con su semáforo en verde: pasa él primero.', 'A:entra': 'Ya no viene nadie ni cruza nadie. A gira.', fin: 'La flecha verde deja girar, pero no da prioridad: se pasa con precaución y dejando pasar a los que ya van por ese carril.' } },
      { n: 'Mal: «tengo flecha, paso yo»', ok: false, espera: 'B:frenazo',
        actores: [A({ ruta: { entra: SUR, gira: 'der' }, dLin: 40, cede: false, atento: false }), D({ ruta: { entra: SUR }, dLin: 55 }), B({ ruta: { entra: OESTE, desde: 165 }, dLin: 150, vel: { llega: 48, cruza: 46 }, reac: 0.9 })],
        textos: { inicio: 'A va a girar a la derecha. Su semáforo está en rojo y se detiene.', 'sem:flecha': 'Se enciende la flecha verde a la derecha.', 'A:entra': 'A arranca sin mirar a la izquierda: «tengo flecha».', 'B:frenazo': 'B venía con su semáforo en verde y tiene que frenar a fondo para no darle.', fin: 'Con flecha verde y la otra luz en rojo, los de la calle a la que entras también pueden tener verde. Primero, ellos.' } },
    ],
  },
  {
    id: 'TE-20', grupo: 'temario', corto: 'Control de alcoholemia', titulo: 'Control de alcoholemia con el permiso recién sacado', yo: 'A', dur: 34, ambiente: 'noche', via: { ...VIA, vmax: 50, noche: true, vista: 130, encuadre: 45, linea: [[Infinity, 'continua']], senalAdelantar: false, apartadero: { u0: -15, u1: 62, cuna: 18, w: 3.4 } },
    agente: { u: 29, der: 7.6, mira: 1, fases: [{ t: 0, gesto: 'alto' }, { t: 'A:para', gesto: null }] },
    norma: 'RGC arts. 20, 21, 23.1, 25.1 y 27.1; anexo I, 1.1.a', fuente: 'Norma',
    variantes: [
      { n: 'Bien: quien conduce no ha bebido', ok: true, cola: 4,
        actores: [A({ u: -95, v: 48, vel: 48, plan: [...CONTROL, { cuando: { tras: 'A:para', mas: 2.2 }, haz: 'luces', que: null, suceso: 'sopla' }, { cuando: { tras: 'A:sopla', mas: 5 }, haz: 'luces', que: null, suceso: 'negativo' }, { cuando: { tras: 'A:negativo', mas: 3 }, haz: 'carril', a: 1, dur: 3, avisa: 1.2 }, { haz: 'vel', v: 48 }] }), patrulla(50)],
        textos: { inicio: 'A sacó el permiso hace un año. Vuelve de una cena con amigos y ha bebido agua.', 'A:entraControl': 'Un agente le manda parar. Es un control preventivo: pueden parar a cualquiera, aunque conduzca bien.', 'A:sopla': 'Hacerse la prueba es obligatorio para quien conduce, también en bici.', 'A:negativo': 'Cero. Puede seguir.', fin: 'Los dos primeros años el tope es más bajo: 0,15 miligramos por litro de aire. Pero lo único seguro es cero: quien conduce no bebe.' } },
      { n: 'Mal: «solo han sido un par de cañas»', ok: false, espera: 'A:positivo', cola: 4,
        actores: [A({ u: -95, v: 48, vel: 48, faros: ['cruce', ['A:positivo', 'posicion']], motorApagado: 'A:positivo', plan: [...CONTROL, { cuando: { tras: 'A:para', mas: 2.2 }, haz: 'luces', que: null, suceso: 'sopla' }, { cuando: { tras: 'A:sopla', mas: 5 }, haz: 'luces', que: null, suceso: 'positivo' }, { cuando: { tras: 'A:positivo', mas: 6 }, haz: 'luces', que: null, suceso: 'inmoviliza' }, { cuando: { tras: 'A:inmoviliza', mas: 5 }, haz: 'luces', que: null, suceso: 'acaba' }] }), patrulla(50)],
        textos: { inicio: 'A sacó el permiso hace un año. Ha bebido «un par de cañas» y se encuentra bien.', 'A:entraControl': 'Un agente le manda parar.', 'A:sopla': 'La prueba es obligatoria. Sopla.', 'A:positivo': '0,20 miligramos por litro de aire. Para otros conductores el tope es 0,25, pero para él es 0,15. Le harán una segunda prueba.', 'A:inmoviliza': 'El coche se puede quedar ahí, salvo que se lo lleve otra persona que pueda conducir.', fin: 'Encontrarse bien no quiere decir estar bien. Tampoco se conduce con drogas, ni con medicinas que alteren cómo estás para conducir.' } },
    ],
  },
];

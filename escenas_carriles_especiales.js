// escenas_carriles_especiales.js — «Carriles especiales»: VAO en autovía y en ciudad, bus-VAO, reversible, sentido contrario al habitual y carril adicional.
// Motor: tramos.js (via.reservado con tipo 'vao', via.reversible, via.trasvase); piezas: piezas_autopista.js. Sin repetir CA-07 (carril bus) ni TE-14 (aspa roja).
// Quién cuenta: «ocupantes» en el actor es lo que mira la simulación; «pasajeros» en vial es lo que se ve dentro del coche.
// PENDIENTE DE REVISAR POR UN PROFESOR DE AUTOESCUELA.
const AZUL = 0x2f6fde, ROJO = 0xd6453a, VERDE = 0x3aa655, GRIS = 0x8a8f98, NARANJA = 0xe08a1e, BLANCO = 0xe9e9ee;
const A = x => ({ id: 'A', nombre: 'A (tú)', tipo: 'turismo', color: AZUL, faros: 'cruce', ...x });
const B = x => ({ id: 'B', nombre: 'B', tipo: 'turismo', color: ROJO, ...x });
const C = x => ({ id: 'C', nombre: 'C', tipo: 'turismo', color: VERDE, ...x });
const D = x => ({ id: 'D', nombre: 'D', tipo: 'turismo', color: NARANJA, ...x });
const marca = (cuando, suceso) => ({ cuando, haz: 'luces', que: null, suceso });
const TINTES = [GRIS, BLANCO, 0x7b2d2d, 0x2c4a3e, 0x9aa7b5, 0x3d3f46];
const fila = (pref, carril, us, vel, x = {}) => us.map((u, i) => ({ id: pref + (i + 1), nombre: pref + (i + 1), tipo: 'turismo', color: TINTES[i % 6], carril, u, v: vel, vel, ...x }));
const NOR = 'Norma';
const FV = 'Norma; DGT, carriles bus-VAO: https://www.dgt.es/conoce-el-estado-del-trafico/carriles-bus-vao/';
const FB = 'Norma; DGT, bus-VAO de la A-2 (1/8/2026): https://www.dgt.es/comunicacion/notas-de-prensa/20260801-fase-pruebas-bus-vao-a-2/';
// VAO de autovía: el carril de la izquierda, con entrada entre −150 y −40
const VAO = { clase: 'autovia', carriles: 3, vmax: 100, vista: 190, encuadre: 65, reservado: { tipo: 'vao', carril: 3, paso: [-160, -30] } };
const LETRERO = [{ que: 'panel', u: -168, ancho: 9, paginas: [{ luz: ['vao:2+'], texto: ['CARRIL IZQUIERDO', '2 OCUPANTES O MÁS'] }] }, { que: 'senal', u: 20, lado: 'izq', tipos: ['S-51b'] }];
const COLA = [...fila('I', 2, [-92, -76, -56, -38, -18, 2, 22, 44], 34), ...fila('R', 1, [-120, -100, -78, -58, -36, -12, 10, 34], 30)];
const REV = { clase: 'convencional', reversible: true, carriles: [2, 1], vmax: 60, vista: 170, encuadre: 60, arcen: 1 };
const CONTRA = { clase: 'autovia', vmax: 80, vista: 180, encuadre: 60, trasvase: [] };

export const GRUPOS_CARRILES_ESPECIALES = [{ id: 'especiales', nombre: 'Carriles especiales' }];
export const ESCENAS_CARRILES_ESPECIALES = [
  {
    id: 'CE-01', grupo: 'especiales', corto: 'VAO: dos o más', titulo: 'Carril VAO en autovía: hacen falta al menos dos personas', via: VAO, yo: 'A', dur: 20,
    norma: 'RGC arts. 35.2 y 35.3; señal S-51b', fuente: FV, vial: LETRERO,
    variantes: [
      { n: 'Bien: van dos', ok: true, cola: 4, vial: [{ que: 'pasajeros', en: 'A', sitios: ['del'] }],
        actores: [A({ carril: 2, u: -178, v: 62, vel: 62, ocupantes: 2, plan: [marca({ t: 1.6 }, 'cuenta'), { cuando: { u: -150 }, haz: 'carril', a: 3, suceso: 'entra2' }, { cuando: { tras: 'A:entra2', mas: 2.5 }, haz: 'vel', v: 78 }] }), ...COLA, { id: 'M', nombre: 'Moto', tipo: 'moto', color: NARANJA, carril: 3, u: -90, v: 84, vel: 84 }],
        textos: { inicio: 'Hora punta. El carril de la izquierda es VAO: el panel pide dos ocupantes o más.', 'A:cuenta': 'En el coche de A van dos personas: puede usarlo.', 'A:entra2': 'Entra por donde la línea es discontinua, con el intermitente.', fin: 'El número del rombo dice cuántas personas tienen que ir, contando a quien conduce. Las motos pueden ir con una sola.' } },
      { n: 'Mal: A va solo', ok: false, espera: 'A:porReservado', cola: 5,
        actores: [A({ carril: 2, u: -178, v: 62, vel: 62, plan: [marca({ t: 1.6 }, 'cuenta'), { cuando: { u: -150 }, haz: 'carril', a: 3, suceso: 'entra2' }, { cuando: { tras: 'A:entra2', mas: 2.5 }, haz: 'vel', v: 78 }] }), ...COLA, { id: 'M', nombre: 'Moto', tipo: 'moto', color: NARANJA, carril: 3, u: -90, v: 84, vel: 84 }],
        textos: { inicio: 'Hora punta. El carril de la izquierda es VAO: el panel pide dos ocupantes o más.', 'A:cuenta': 'A va solo en el coche.', 'A:entra2': 'Entra igualmente: «son diez minutos».', 'A:porReservado': 'Circula por un carril que no puede usar.', fin: 'Con una sola persona no se puede, aunque el resto vaya parado. Es una infracción grave.' } },
    ],
  },
  {
    id: 'CE-02', grupo: 'especiales', corto: 'VAO y remolque', titulo: 'Tres personas, pero con remolque: al VAO no', via: VAO, yo: 'A', dur: 22,
    norma: 'RGC art. 35.2', fuente: FV, vial: [...LETRERO, { que: 'pasajeros', en: 'A', sitios: ['del', 'trasDer'] }],
    variantes: [
      { n: 'Bien: sigue por su carril', ok: true, cola: 4,
        actores: [A({ carril: 1, u: -186, v: 46, vel: 46, tipo: 'turismo_remolque', plan: [marca({ t: 1.6 }, 'cuenta'), marca({ u: -118 }, 'sigue')] }), ...fila('I', 2, [-136, -110, -84, -56, -30, -4, 24, 50], 42), ...fila('R', 1, [-140, -112, -86, -60, -32, -4, 26], 38), { id: 'V', nombre: 'V (van dos)', tipo: 'turismo', color: VERDE, carril: 3, u: -240, v: 82, vel: 82, ocupantes: 2 }],
        textos: { inicio: 'En el coche de A van tres personas. Lleva un remolque.', 'A:cuenta': 'Por ocupantes le sobraría. Pero los turismos con remolque no pueden usar el VAO.', 'A:sigue': 'Se queda en el carril derecho.', fin: 'El VAO es para turismos sin remolque, motos y vehículos mixtos. Bicicletas, ciclomotores y patinetes, tampoco.' } },
      { n: 'Mal: entra con el remolque', ok: false, espera: 'A:porReservado', cola: 5,
        actores: [A({ carril: 2, u: -184, v: 58, vel: 58, tipo: 'turismo_remolque', plan: [marca({ t: 1.6 }, 'cuenta'), { cuando: { u: -152 }, haz: 'carril', a: 3, suceso: 'entra2' }] }), ...fila('I', 2, [-96, -70, -44, -18, 8, 34], 40), ...fila('R', 1, [-150, -120, -90, -60, -30, 0, 30], 38), { id: 'V', nombre: 'V (van dos)', tipo: 'turismo', color: VERDE, carril: 3, u: -262, v: 92, vel: 92, ocupantes: 2 }],
        textos: { inicio: 'En el coche de A van tres personas. Lleva un remolque.', 'A:cuenta': '«Somos tres y piden dos».', 'A:entra2': 'Entra en el VAO con el remolque.', 'A:porReservado': 'No puede ir por ahí, y además frena a los que vienen detrás.', fin: 'No basta con contar personas: también cuenta el vehículo. Con remolque, no.' } },
    ],
  },
  {
    id: 'CE-03', grupo: 'especiales', corto: 'VAO: quién va solo', titulo: 'Quién puede ir solo por el VAO', via: VAO, yo: 'A', dur: 20,
    norma: 'RGC art. 35.2; señal V-15 (Reglamento General de Vehículos, anexo XI)', fuente: FB, vial: LETRERO,
    variantes: [
      { n: 'Bien: con el distintivo V-15', ok: true, cola: 4, vial: [{ que: 'distintivo', en: 'A' }],
        actores: [A({ carril: 2, u: -178, v: 62, vel: 62, autorizado: true, plan: [marca({ t: 1.6 }, 'cuenta'), { cuando: { u: -150 }, haz: 'carril', a: 3, suceso: 'entra2' }, { cuando: { tras: 'A:entra2', mas: 2.5 }, haz: 'vel', v: 78 }] }), ...COLA],
        textos: { inicio: 'A va solo. En el cristal de atrás lleva el distintivo V-15, de persona con movilidad reducida.', 'A:cuenta': 'Es una de las excepciones: con el V-15 o con la tarjeta de aparcamiento puede ir solo.', 'A:entra2': 'Entra por la zona de línea discontinua.', fin: 'Pueden ir solos la moto y quien lleva el distintivo V-15 o la tarjeta de aparcamiento para movilidad reducida.' } },
      { n: 'Mal: «es eléctrico»', ok: false, espera: 'A:porReservado', cola: 5,
        actores: [A({ carril: 2, u: -178, v: 62, vel: 62, plan: [marca({ t: 1.6 }, 'cuenta'), { cuando: { u: -150 }, haz: 'carril', a: 3, suceso: 'entra2' }, { cuando: { tras: 'A:entra2', mas: 2.5 }, haz: 'vel', v: 78 }] }), ...COLA],
        textos: { inicio: 'A va solo en un coche eléctrico.', 'A:cuenta': 'Cree que con la etiqueta cero puede entrar solo.', 'A:entra2': 'Entra en el VAO.', 'A:porReservado': 'Está donde no puede estar.', fin: 'Aquí el panel solo habla de ocupantes. En el bus-VAO de la A-2, por ejemplo, los eléctricos también necesitan dos personas.' } },
    ],
  },
  {
    id: 'CE-04', grupo: 'especiales', corto: 'VAO en ciudad', titulo: 'Carril VAO en una avenida', via: { clase: 'calle', carriles: [3, 1], vmax: 50, vista: 120, encuadre: 45, linea: [[Infinity, 'doble']], reservado: { tipo: 'vao', carril: 3, u0: -70, u1: 200, paso: [-70, -22] } }, yo: 'A', dur: 22,
    norma: 'RGC arts. 35.2 y 50.1; señal S-51b', fuente: FV,
    vial: [{ que: 'cartel', u: -76, senal: 'S-51b', texto: ['2 ocupantes', 'o más'], fondo: 'azul', ancho: 1.7, alto: 2.4, bajo: 2.1, fuera: 0.3 }],
    variantes: [
      { n: 'Bien: van tres', ok: true, cola: 4, vial: [{ que: 'pasajeros', en: 'A', sitios: ['del', 'trasDer'] }],
        actores: [A({ carril: 2, u: -112, v: 40, vel: 40, ocupantes: 3, plan: [marca({ t: 1.4 }, 'cuenta'), { cuando: { u: -72 }, haz: 'carril', a: 3, suceso: 'entra2' }, { cuando: { u: -10 }, haz: 'vel', v: 46 }] }), ...fila('I', 2, [-52, -38, -24, -8, 8, 24, 40], 13), ...fila('R', 1, [-70, -54, -40, -26, -10, 6, 22], 11), { id: 'T', nombre: 'T', tipo: 'turismo', color: BLANCO, sentido: -1, u: 90, vel: 42 }, { id: 'M', nombre: 'Moto', tipo: 'moto', color: NARANJA, carril: 3, u: -52, vel: 44, v: 44 }],
        textos: { inicio: 'Avenida con atasco. El carril del rombo es VAO: dos ocupantes o más.', 'A:cuenta': 'A lleva a dos personas: son tres.', 'A:entra2': 'Avisa y entra donde la línea lo permite.', fin: 'En ciudad funciona igual que en autovía, a la velocidad de la calle. La señal puede tener horario: hay que leerla.' } },
      { n: 'Mal: solo para adelantar', ok: false, espera: 'A:porReservado', cola: 4,
        actores: [A({ carril: 2, u: -112, v: 40, vel: 40, plan: [marca({ t: 1.4 }, 'cuenta'), { cuando: { u: -72 }, haz: 'carril', a: 3, suceso: 'entra2' }, { cuando: { delante: ['I7', 2] }, haz: 'carril', a: 2, suceso: 'sale' }] }), ...fila('I', 2, [-52, -38, -24, -8, 8, 24, 40], 13), ...fila('R', 1, [-70, -54, -40, -26, -10, 6, 22], 11), { id: 'T', nombre: 'T', tipo: 'turismo', color: BLANCO, sentido: -1, u: 90, vel: 42 }],
        textos: { inicio: 'Avenida con atasco. El carril del rombo es VAO: dos ocupantes o más.', 'A:cuenta': 'A va solo: «entro, adelanto a estos y salgo».', 'A:entra2': 'Se mete en el VAO.', 'A:porReservado': 'Un rato corto también cuenta.', fin: 'El VAO no se usa ni para adelantar. Yendo solo, se espera en el carril normal.' } },
    ],
  },
  {
    id: 'CE-05', grupo: 'especiales', corto: 'Bus-VAO con balizas', titulo: 'Bus-VAO: las balizas del suelo dicen cuándo entrar', via: { ...VAO, reservado: { tipo: 'vao', carril: 3 } }, yo: 'A', dur: 24,
    norma: 'RGC art. 35.2; anexo I, 3.1.4 (baliza luminosa: solo se puede cruzar la verde)', fuente: FB,
    vial: [{ que: 'panel', u: -168, ancho: 9, paginas: [{ luz: ['vao:2+'], texto: ['BUS-VAO', '2 OCUPANTES O MÁS'] }] }, { que: 'balizasLuz', u0: -190, u1: -20, lat: -6, cada: 8, fases: [{ t: 0, color: 'ambar' }] }, { que: 'balizasLuz', u0: -12, u1: 190, lat: -6, cada: 8, fases: [{ t: 0, color: 'verde' }] }, { que: 'pasajeros', en: 'A', sitios: ['del'] }],
    variantes: [
      { n: 'Bien: espera al verde', ok: true, cola: 4,
        actores: [A({ carril: 2, u: -172, v: 48, vel: 48, ocupantes: 2, plan: [marca({ t: 1.8 }, 'ambar'), { cuando: { u: -6 }, haz: 'carril', a: 3, suceso: 'entra2' }, { cuando: { u: 34 }, haz: 'vel', v: 72 }] }), ...fila('I', 2, [-146, -118, -92, -66, -40, -10, 16], 44), ...fila('R', 1, [-160, -134, -106, -80, -54, -28, 0], 40), { id: 'H', nombre: 'Autobús', tipo: 'bus', color: 0x2c6e9e, carril: 3, u: -240, v: 78, vel: 78 }],
        textos: { inicio: 'El carril izquierdo es bus-VAO. En la línea hay balizas encendidas en ámbar.', 'A:ambar': 'Van dos y pueden usarlo, pero con ámbar no se entra ni se sale. A espera.', 'A:entra2': 'Balizas en verde: mira, avisa y entra.', fin: 'Verde: se puede cruzar la línea. Ámbar: ni entrar ni salir, aunque vayáis dos. Los autobuses pueden usarlo siempre.' } },
      { n: 'Mal: cruza con ámbar', ok: false, espera: 'H:frenazo', cola: 5,
        actores: [A({ carril: 2, u: -172, v: 48, vel: 48, ocupantes: 2, plan: [marca({ t: 1.8 }, 'ambar'), { cuando: { u: -112 }, haz: 'carril', a: 3, cede: false, avisa: 0.5, dur: 2.6, suceso: 'entra2' }] }), ...fila('I', 2, [-146, -118, -92, -66, -40, -10, 16], 44), ...fila('R', 1, [-160, -134, -106, -80, -54, -28, 0], 40), { id: 'H', nombre: 'Autobús', tipo: 'bus', color: 0x2c6e9e, carril: 3, u: -268, v: 86, vel: 86, reac: 0.5, plan: [{ cuando: { tras: 'A:cambia0', mas: 0.6 }, haz: 'frena', dec: 5.6, hasta: 40 }] }],
        textos: { inicio: 'El carril izquierdo es bus-VAO. En la línea hay balizas encendidas en ámbar.', 'A:ambar': 'Van dos: «podemos entrar ya».', 'A:entra2': 'Cruza la línea con las balizas en ámbar.', 'H:frenazo': 'El autobús venía lanzado por el carril libre. Frenazo, con gente de pie.', choque: 'El autobús no puede parar a tiempo.', fin: 'El ámbar está donde entrar es peligroso: tú vas a 45 y por el otro carril vienen a 90.' } },
    ],
  },
  {
    id: 'CE-06', grupo: 'especiales', corto: 'Urgencias por el VAO', titulo: 'Llega una ambulancia por el carril VAO', via: { ...VAO, reservado: { tipo: 'vao', carril: 3, paso: [-190, 190] } }, yo: 'A', dur: 24,
    norma: 'RGC arts. 35.2 y 69', fuente: FV, vial: [...LETRERO, { que: 'pasajeros', en: 'A', sitios: ['del'] }],
    variantes: [
      { n: 'Bien: le deja paso', ok: true, cola: 3,
        actores: [A({ carril: 3, u: -150, v: 72, vel: 72, ocupantes: 2, plan: [marca({ t: 2.2 }, 'oye'), { haz: 'carril', a: 2, ajusta: true, suceso: 'aparta' }] }), ...fila('I', 2, [-176, -92, -66, -8, 24], 58), ...fila('R', 1, [-160, -130, -100, -70, -40, -8, 26], 52), { id: 'U', nombre: 'Ambulancia', tipo: 'ambulancia', color: BLANCO, carril: 3, u: -262, v: 98, vel: 98, luz: 'emerg', plan: [marca({ delante: ['A', 5] }, 'pasa')] }],
        textos: { inicio: 'A va por el VAO con otra persona. Por detrás se acerca una ambulancia con sirena.', 'A:oye': 'La ambulancia también puede usar este carril cuando va a una urgencia.', 'A:aparta': 'A avisa, busca hueco y se aparta a la derecha sin frenar de golpe.', 'U:pasa': 'Pasa sin perder tiempo.', fin: 'Policía, bomberos y sanitarios en urgencia pueden usar el VAO. Se les deja pasar como en cualquier otro carril.' } },
      { n: 'Mal: frena en el VAO', ok: false, espera: 'U:frenazo', cola: 5,
        actores: [A({ carril: 3, u: -150, v: 72, vel: 72, ocupantes: 2, plan: [marca({ t: 2.2 }, 'oye'), { cuando: { t: 4.4 }, haz: 'frena', dec: 6, hasta: 14, suceso: 'frena2' }] }), ...fila('I', 2, [-176, -92, -66, -40, -8, 24], 58), ...fila('R', 1, [-160, -130, -100, -70, -40, -8, 26], 52), { id: 'U', nombre: 'Ambulancia', tipo: 'ambulancia', color: BLANCO, carril: 3, u: -262, v: 98, vel: 98, luz: 'emerg', reac: 0.7 }],
        textos: { inicio: 'A va por el VAO con otra persona. Por detrás se acerca una ambulancia con sirena.', 'A:oye': 'A oye la sirena y se pone nervioso.', 'A:frena2': 'Frena donde está, sin apartarse.', 'U:frenazo': 'La ambulancia tiene que clavar los frenos, con un paciente dentro.', choque: 'No le da tiempo a parar.', fin: 'Frenar delante de una ambulancia es lo contrario de ayudar. Se sigue y se deja hueco a la derecha.' } },
    ],
  },
  {
    id: 'CE-07', grupo: 'especiales', corto: 'Carril reversible', titulo: 'Carril reversible: mandan las luces de encima', via: REV, yo: 'A', dur: 22,
    norma: 'RGC arts. 40 y 104.b; anexo I, 4.3; marca M-1.4', fuente: NOR,
    variantes: [
      { n: 'Bien: flecha verde y luces', ok: true, cola: 3, porticos: [{ u: -92, luces: { 1: 'verde', 2: 'verde' } }, { u: 60, luces: { 1: 'verde', 2: 'verde' } }, { u: 96, s: -1, luces: { 1: 'verde', 2: 'aspa' } }, { u: -50, s: -1, luces: { 1: 'verde', 2: 'aspa' } }],
        actores: [A({ u: -160, v: 54, vel: 54, faros: ['posicion', ['A:luces', 'cruce']], plan: [marca({ t: 1.6 }, 'verde'), marca({ t: 4.2 }, 'luces'), { cuando: { u: -78 }, haz: 'carril', a: 2, ajusta: true, suceso: 'entra2' }] }), B({ u: -62, v: 38, vel: 38, tipo: 'furgo', color: BLANCO }), C({ sentido: -1, u: 130, vel: 50, faros: 'cruce' }), D({ sentido: -1, u: 190, vel: 50, faros: 'cruce' })],
        textos: { inicio: 'El carril del centro tiene línea discontinua doble a cada lado: es reversible. Unas horas va hacia allí y otras hacia aquí.', 'A:verde': 'Encima hay flecha verde: ahora es de su sentido.', 'A:luces': 'Enciende la luz de cruce, aunque sea de día.', 'A:entra2': 'Avisa y pasa al reversible para adelantar a la furgoneta.', fin: 'Reversible: flecha verde, luz de cruce y atento a la siguiente luz. Con aspa roja, ese carril es de los que vienen.' } },
      { n: 'Mal: entra con aspa roja', ok: false, espera: 'A:deFrente', cola: 5, porticos: [{ u: -92, luces: { 1: 'verde', 2: 'aspa' } }, { u: 60, luces: { 1: 'verde', 2: 'aspa' } }, { u: 96, s: -1, luces: { 1: 'verde', 2: 'verde' } }, { u: -50, s: -1, luces: { 1: 'verde', 2: 'verde' } }],
        actores: [A({ u: -160, v: 54, vel: 54, faros: 'no', plan: [marca({ t: 1.6 }, 'aspa'), { cuando: { u: -76 }, haz: 'carril', a: 2, cede: false, suceso: 'entra2' }] }), B({ u: -62, v: 38, vel: 38, tipo: 'furgo', color: BLANCO }), C({ sentido: -1, der: -1.75, u: 226, vel: 52, faros: 'cruce' }), D({ sentido: -1, u: 120, vel: 48, faros: 'cruce' })],
        textos: { inicio: 'El carril del centro tiene línea discontinua doble a cada lado: es reversible. Unas horas va hacia allí y otras hacia aquí.', 'A:aspa': 'Encima del carril central hay un aspa roja. A no mira hacia arriba.', 'A:entra2': 'Se pasa al centro para adelantar a la furgoneta.', 'A:deFrente': '¡Viene uno de frente por ese carril!', choque: 'Golpe de frente.', fin: 'Con aspa roja el carril es del sentido contrario. Ir por él es una infracción muy grave, y un choque frontal en potencia.' } },
    ],
  },
  {
    id: 'CE-08', grupo: 'especiales', corto: 'Sentido contrario al habitual', titulo: 'Carril habilitado en la calzada contraria: entre 60 y 80', via: CONTRA, yo: 'A', dur: 24,
    norma: 'RGC arts. 41 y 104.b', fuente: NOR,
    vial: [{ que: 'conos', pts: [[-180, -6], [180, -6]], cada: 9 }, { que: 'senal', u: -120, tipos: ['R-301:80', 'R-411:60'], lado: 'izq', fuera: -8.8 }, { que: 'panel', u: -150, paginas: [{ luz: ['limite:80'], texto: ['CARRIL ADICIONAL', 'USE LUZ DE CRUCE'] }] }],
    variantes: [
      { n: 'Bien: a 75 y con luces', ok: true, cola: 4,
        actores: [A({ der: -4.25, u: -174, v: 74, vel: 74, distancia: 2.5, plan: [marca({ t: 1.8 }, 'luces'), marca({ u: -70 }, 'frente'), marca({ u: 40 }, 'sigue')] }), B({ der: -4.25, u: -122, v: 74, vel: 72, faros: 'cruce' }), C({ sentido: -1, carril: 1, u: 60, vel: 74, faros: 'cruce' }), D({ sentido: -1, carril: 1, u: 130, vel: 74, faros: 'cruce' }), { id: 'E', nombre: 'E', tipo: 'bus', color: 0x2c6e9e, sentido: -1, carril: 1, u: 210, vel: 74, faros: 'cruce' }, ...fila('N', 1, [-150, -110, -60, -20, 30], 66), ...fila('L', 2, [-130, -84, -40, 10], 70)],
        textos: { inicio: 'Operación salida: se ha abierto para ti un carril de la calzada contraria, separado con conos.', 'A:luces': 'A lleva la luz de cruce, obligatoria aquí a cualquier hora.', 'A:frente': 'Los que vienen de frente también la llevan. Solo los separa la línea de conos.', 'A:sigue': 'Entre 60 y 80, sin adelantar y sin acercarse a los conos.', fin: 'Este carril es solo para motos y turismos sin remolque. Quien prefiera no usarlo, sigue por su calzada.' } },
      { n: 'Mal: sin luces y a 40', ok: false, espera: 'B:frenazo', cola: 4,
        actores: [A({ der: -4.25, u: -128, v: 42, vel: 42, faros: 'no', plan: [marca({ t: 1.8 }, 'lento')] }), B({ der: -4.25, u: -196, v: 79, vel: 79, faros: 'cruce', alcance: 34, reac: 0.9 }), C({ sentido: -1, carril: 1, u: 60, vel: 74, faros: 'cruce' }), D({ sentido: -1, carril: 1, u: 130, vel: 74, faros: 'cruce' }), ...fila('N', 1, [-150, -110, -60, -20, 30], 66), ...fila('L', 2, [-130, -84, -40, 10], 70)],
        textos: { inicio: 'Operación salida: se ha abierto para ti un carril de la calzada contraria, separado con conos.', 'A:lento': 'A tiene miedo de los que vienen de frente: va a 42 y sin luces.', 'B:frenazo': 'B llega a 80 y no tiene por dónde esquivarlo.', choque: 'Golpe por detrás, al lado de los que vienen de frente.', fin: 'Aquí el mínimo es 60 si no hay otra señal, y la luz de cruce es obligatoria. Si no te ves capaz, mejor por la calzada normal.' } },
    ],
  },
  {
    id: 'CE-09', grupo: 'especiales', corto: 'El de al lado', titulo: 'Te vienen de frente por el carril de tu izquierda', via: CONTRA, yo: 'A', dur: 24,
    norma: 'RGC arts. 41 y 104.b', fuente: NOR,
    vial: [{ que: 'conos', pts: [[-180, 6], [180, 6]], cada: 9 }, { que: 'senal', u: -120, tipos: ['R-301:80', 'R-305'] }, { que: 'panel', u: -150, paginas: [{ luz: ['limite:80'], texto: ['CARRIL IZQUIERDO', 'SENTIDO CONTRARIO'] }] }],
    variantes: [
      { n: 'Bien: luces y a la derecha', ok: true, cola: 4,
        actores: [A({ u: -174, v: 80, vel: 80, orilla: 0.3, distancia: 2.5, faros: ['posicion', ['A:luces', 'cruce']], plan: [marca({ t: 1.8 }, 'luces'), marca({ u: -40 }, 'queda')] }), { id: 'B', nombre: 'B', tipo: 'camion', color: BLANCO, u: -104, v: 66, vel: 66, faros: 'cruce' }, C({ sentido: -1, der: -4.25, u: 70, vel: 72, faros: 'cruce' }), D({ sentido: -1, der: -4.25, u: 150, vel: 72, faros: 'cruce' }), { id: 'M', nombre: 'Moto', tipo: 'moto', color: NARANJA, sentido: -1, der: -4.25, u: 215, vel: 72, faros: 'cruce' }],
        textos: { inicio: 'Hoy tu carril izquierdo es para el sentido contrario: lo separan unos conos y lo avisa el panel.', 'A:luces': 'A también tiene que encender la luz de cruce, aunque vaya por su calzada.', 'A:queda': 'Le queda un solo carril: se queda detrás del camión, a menos de 80.', fin: 'Quien circula en el sentido normal al lado del carril habilitado también lleva luz de cruce. Y no invade ese carril ni para adelantar.' } },
      { n: 'Mal: invade para adelantar', ok: false, espera: 'A:deFrente', cola: 5,
        actores: [A({ u: -174, v: 80, vel: 80, faros: 'no', plan: [marca({ t: 1.8 }, 'niCaso'), { cuando: { cerca: ['B', 52] }, haz: 'carril', a: 2, cede: false, suceso: 'sale' }] }), { id: 'B', nombre: 'B', tipo: 'camion', color: BLANCO, u: -112, v: 60, vel: 60, faros: 'cruce' }, C({ sentido: -1, der: -4.25, u: 190, vel: 72, faros: 'cruce' }), D({ sentido: -1, der: -4.25, u: 250, vel: 72, faros: 'cruce' })],
        textos: { inicio: 'Hoy tu carril izquierdo es para el sentido contrario: lo separan unos conos y lo avisa el panel.', 'A:niCaso': 'A va sin luces y con prisa.', 'A:sale': 'Sale entre los conos para adelantar al camión.', 'A:deFrente': 'Le viene un coche de frente. No tiene escapatoria.', choque: 'Choque frontal.', fin: 'Los conos son un muro, aunque quepas entre ellos. Se espera detrás.' } },
    ],
  },
  {
    id: 'CE-10', grupo: 'especiales', corto: 'Carril con los arcenes', titulo: 'Carril adicional: dos por aquí y uno por allá, usando los arcenes', via: { clase: 'convencional', vmax: 80, vista: 180, encuadre: 60, arcen: 1.5 }, yo: 'A', dur: 20,
    norma: 'RGC arts. 42 y 104.b', fuente: NOR,
    vial: [{ que: 'conos', pts: [[-180, -1.67], [180, -1.67]], cada: 9 }, { que: 'panel', u: -150, ancho: 5, paginas: [{ luz: ['limite:80'], texto: ['DOS CARRILES', 'LUZ DE CRUCE'] }] }, { que: 'senal', u: -112, tipos: ['R-301:80'] }],
    variantes: [
      { n: 'Bien: a 78 y con luces', ok: true, cola: 4,
        actores: [A({ der: 3.33, u: -178, v: 79, vel: 79, faros: ['posicion', ['A:luces', 'cruce']], plan: [marca({ t: 1.8 }, 'luces'), { cuando: { t: 2.6 }, haz: 'carril', der: 0, ajusta: true, suceso: 'pasaIzq' }, marca({ u: 40 }, 'sigue')] }), { id: 'B', nombre: 'B', tipo: 'camion', color: BLANCO, der: 3.33, u: -146, v: 60, vel: 60, faros: 'cruce' }, C({ sentido: -1, der: 3.33, u: 60, vel: 70, faros: 'cruce' }), D({ sentido: -1, der: 3.33, u: 150, vel: 70, faros: 'cruce' })],
        textos: { inicio: 'Con conos se han sacado tres carriles donde había dos: todos se han corrido hacia los arcenes.', 'A:luces': 'Luz de cruce puesta, sea la hora que sea.', 'A:pasaIzq': 'Hay dos carriles en su sentido: puede adelantar al camión sin pisar los conos.', 'A:sigue': 'A 80 como mucho. En cuanto lo pase, volverá a la derecha.', fin: 'En estos carriles: máximo 80, mínimo 60 si no se indica otra cosa, y luz de cruce de día y de noche. Mandan los conos, no la línea pintada.' } },
      { n: 'Mal: a 100 y sin luces', ok: false, espera: 'A:exceso', cola: 4,
        actores: [A({ der: 3.33, u: -178, v: 100, vel: 100, exceso: true, faros: 'no', reac: 0.9, alcance: 60, plan: [marca({ t: 1.8 }, 'niCaso'), marca({ cerca: ['B', 40] }, 'encima')] }), { id: 'B', nombre: 'B', tipo: 'camion', color: BLANCO, der: 3.33, u: -88, v: 60, vel: 60, faros: 'cruce' }, { id: 'E', nombre: 'E', tipo: 'turismo', color: ROJO, der: 0, u: -128, v: 72, vel: 72, faros: 'cruce' }, C({ sentido: -1, der: 3.33, u: 60, vel: 70, faros: 'cruce' }), D({ sentido: -1, der: 3.33, u: 150, vel: 70, faros: 'cruce' })],
        textos: { inicio: 'Con conos se han sacado tres carriles donde había dos: todos se han corrido hacia los arcenes.', 'A:niCaso': 'A va a 100 y sin luces, como si la carretera fuera la de siempre.', 'A:encima': 'Tiene un camión delante, un coche al lado y nada de arcén.', choque: 'No le queda sitio ni tiempo.', fin: 'Aquí no hay arcén para arreglar un error. Por eso el máximo es 80.' } },
    ],
  },
];

// escenas_n_apuros.js — «Túneles, trenes y apuros» (TA-01…). Casos nuevos del 28/12/2026. PENDIENTE DE REVISAR POR UN PROFESOR DE AUTOESCUELA.
// Artículos leídos el 28/12/2026 en el Reglamento General de Circulación consolidado (BOE-A-2003-23514). Los textos son propios. Los tiempos, las distancias del
// tren, lo deprisa que sube el agua y lo que tarda el humo están elegidos para que la escena se entienda: no salen de ninguna norma.
// Piezas propias (piezas_n_apuros.js), en la escena o en la versión:  humoTunel, puertasAbiertas, vacios (coche sin nadie al volante), garajeAgua, viaducto. Del motor (tramos.js): via.pasoNivel.doble y
// trenes[].via / .para, via.hondo (viaducto), via.hueco y via.pisos (garaje con rampa).
// mirada: datos del modo «primera mirada»: { t, pista, donde, conflicto, falsas }.
const AZUL = 0x2f6fde, ROJO = 0xd6453a, VERDE = 0x3aa655, GRIS = 0x8a8f98, NARANJA = 0xe08a1e, BLANCO = 0xe9e9ee;
const TU = 0x2f5f9a, OCRE = 0x9a5a3f, OLIVA = 0x6a7a45, VINO = 0x7d3b52;      // ropa: la azul es la del conductor de A
const car = (id, color, x) => ({ id, nombre: id === 'A' ? 'A (tú)' : id, tipo: 'turismo', color, ...x });
const A = x => car('A', AZUL, x), B = x => car('B', ROJO, x), C = x => car('C', VERDE, x);
const marca = (cuando, suceso, que = null) => ({ cuando, haz: 'luces', que, suceso });      // solo apunta un suceso, para el texto (que: las luces que lleva puestas)
const tras = (q, mas = 0) => ({ tras: q, mas });

export const GRUPOS_N_APUROS = [{ id: 'n_apuros', nombre: 'Túneles, trenes y apuros' }];
const g = { grupo: 'n_apuros', yo: 'A' };

// ----- TA-01: túnel con fuego -----
const TUNEL = { clase: 'convencional', vmax: 80, vista: 210, encuadre: 60, arcen: 1, linea: [[-160, 'discontinua'], [175, 'doble'], [Infinity, 'discontinua']], tunel: { u0: -120, u1: 150, salidas: [-14, 122] } };
const acera = (t, de, a, x) => ({ ...t, vel: 6.8, entra: true, acera: 200, bordillo: true, camino: [[de, 4.72], [de - 1.2, 4.98], [a, 5.0], [a, 5.5]], ...x });      // por la acera del túnel hasta la salida de emergencia
const COLA = [B({ u: 20, parado: true, luz: 'emerg', faros: 'posicion', sinConductor: true }), C({ u: 33, parado: true, luz: 'emerg', faros: 'posicion', sinConductor: true }), { id: 'K', nombre: 'Camión', tipo: 'camion', color: BLANCO, u: 88, parado: true, luz: 'emerg', sinConductor: true }];
const OTROS = [acera({ t: 9.4, modelo: 'adulto2', color: VINO }, 32.4, -14), acera({ t: 10.2, modelo: 'adulto4', color: OLIVA }, 19.4, -14), acera({ t: 11.6, modelo: 'adulto1', color: GRIS }, 18.6, -14)];
const LLEGA = [{ cuando: { t: 1.2 }, haz: 'luces', que: 'emerg', suceso: 'avisa' }, { cuando: { u: -70 }, haz: 'vel', v: 45 }, { haz: 'para', u: -1, seg: 0.6 }];

// ----- TA-02 y TA-03: el tren -----
const VIA = { clase: 'convencional', vmax: 70, vista: 170, encuadre: 60, linea: [[-30, 'discontinua'], [110, 'continua'], [Infinity, 'discontinua']], senalAdelantar: false };
const CALA = { u: 40, tipo: 'semibarreras', aviso: 12.5, trenes: [{ t: 27, dir: -1, v: 50, L: 46, para: { a: 9, dec: 0.9 } }] };
const DOBLE = { u: 40, tipo: 'semibarreras', doble: true, aviso: 14, arma: 3, baja: 5, sube: 4, trenes: [{ t: 15.5, dir: 1, v: 80, L: 46, via: -1 }, { t: 23.5, dir: -1, v: 80, L: 46, via: 1 }] };
const aLaVia = [{ cuando: { t: 0.8 }, haz: 'vel', v: 28 }, { cuando: { u: 28.5 }, haz: 'frena', dec: 2.9, hasta: 0, suceso: 'cala' }];
const lejos = (t, u, d, x) => ({ ...t, camino: [[u, d], [u - 1.5, d + (d > 0 ? 1.4 : -1.4)], [30, 5.2], [21, 6.6]], ...x });

// ----- TA-04: el garaje y el agua -----
const RAMPA = { u: 0, ancho: 3.8, d0: 6.2, d1: 18.2, hondo: 2.55, fondo: 11 };
const SOLAR = { clase: 'convencional', vmax: 50, w: 3, arcen: 0.5, vista: 60, encuadre: 26, linea: [[Infinity, 'discontinua']], senalVmax: false, hueco: { u0: -22, u1: 22, s: 1, fuera: 34 }, sinPlantas: [[-34, 34, -48, 3]],
  pisos: [{ u0: -1.9, u1: 1.9, d0: 6.2, d1: 18.2, h0: -0.1, h1: -2.65 }, { u0: -9, u1: 5, d0: 18.2, d1: 30, h0: -2.65 }, { u0: 4.2, u1: 9.4, d0: 16.2, d1: 18.2, h0: 3.35 }, { u0: -14, u1: 14, d0: 4, d1: 18.2, h0: -0.1 }] };
const COCHE = x => A({ nombre: 'Tu coche', u: 0, der: 23.4, giro: -90, parado: true, sinConductor: true, faros: 'no', ...x });
const PASAN = B({ sentido: -1, u: 58, v: 24, vel: 24, faros: 'cruce' });

// ----- TA-05: el viaducto -----
const ALTO = { clase: 'autovia', vista: 150, encuadre: 45, hondo: { u0: -300, u1: 66, H: 17, trans: 70 }, sinPlantas: [[-304, 70, -15, 15]],
  obstaculos: [[-38, 9], [-29, 15], [7, 26], [16, 12], [30, 20], [36, 34], [44, 14]].map(([u, fuera], i) => ({ tipo: 'arbol', u, lado: 1, fuera, id: 'valle' + i, ...(i % 3 ? {} : { especie: 'chopo' }) })) };      // árboles del fondo del valle: se ven desde arriba
const PASO = [B({ u: -235, vel: 105, plan: [{ cuando: { t: 1.2 }, haz: 'vel', v: 90 }, { haz: 'carril', a: 2 }] }), { id: 'K', nombre: 'Camión', tipo: 'camion', color: BLANCO, u: -290, v: 82, vel: 82, plan: [{ cuando: { t: 3 }, haz: 'vel', v: 70 }, { haz: 'carril', a: 2 }] }];

// ----- TA-06: la mañana siguiente -----
const CALLE = { clase: 'calle', carriles: 1, vmax: 30, vista: 75, encuadre: 34, aparca: { u0: -52, u1: 8 }, pasos: [38] };
const CRUZA = { id: 'P', nombre: 'Peatón', tipo: 'peaton', modelo: 'adulto4', color: NARANJA, camino: [[38, 7.4], [38, -7.4]], vel: 4.8, cuando: { cerca: ['A', 48] } };
const FILA = [{ id: 'X', nombre: 'Coche aparcado', tipo: 'turismo', color: GRIS, u: -36, carril: 'aparca', parado: true, faros: 'no' }, { id: 'Y', nombre: 'Coche aparcado', tipo: 'turismo', color: 0x7a2f34, u: -1, carril: 'aparca', parado: true, faros: 'no' }];
const sube = (t, camino, x) => ({ t, vel: 4.6, entra: true, pisa: true, camino, ...x });

export const ESCENAS_N_APUROS = [
  { id: 'TA-01', doc: 'TN-01', ...g, corto: 'Fuego en el túnel', titulo: 'Parados en el túnel: por megafonía mandan salir', via: TUNEL, dur: 44, faros: 1, humoTunel: { u: 84, der: 1.75, t0: -14, v: 1.9, hasta: -30 },
    norma: 'RGC arts. 95.7 y 97.3', fuente: 'Norma', mirada: { t: 7.4, pista: 'Humo oscuro bajo el techo, al fondo', donde: { u: 60, der: 1.75 }, conflicto: 'Hay fuego delante: la retención deja de ser una retención', falsas: ['Las luces de emergencia de los de delante', 'La puerta verde de la pared'] },
    variantes: [
      { n: 'Bien: a la derecha, motor apagado y al refugio', ok: true, cola: 14.5,
        actores: [A({ u: -112, v: 60, vel: 60, faros: ['cruce', ['A:apaga', 'posicion']], motorApagado: 'A:apaga', plan: [...LLEGA, { haz: 'vel', v: 0 }, marca(tras('A:para', 1.7), 'megafonia', 'emerg'), { cuando: tras('A:megafonia', 2.2), haz: 'vel', v: 8, suceso: 'arrima' }, { haz: 'carril', a: 1, orilla: 0.6, dur: 3, int: false, cede: false, sigue: true }, { haz: 'para', u: 8, seg: 0.6 }, { haz: 'vel', v: 0 }, marca(tras('A:arrima', 5), 'apaga', 'emerg'), marca(tras('A:apaga', 2.2), 'salen', 'emerg')] }), ...COLA],
        gente: [...OTROS, acera(tras('A:salen'), 5.2, -14, { modelo: 'adulto3', color: TU }), acera(tras('A:salen', 1.4), 4.4, -14, { modelo: 'adulto2', color: OCRE })], puertasAbiertas: [{ de: 'A', desde: 'A:salen' }], vacios: [{ de: 'A', desde: 'A:salen' }],
        textos: { inicio: 'Dentro del túnel la fila está parada. Al fondo se ve humo.', 'A:avisa': 'Emergencias para avisar a los de detrás, y se para lejos de B.', 'A:megafonia': 'Por megafonía: hay un incendio delante, salgan del túnel. Eso lo cambia todo.', 'A:arrima': 'A se arrima a la derecha: por el centro tienen que pasar los bomberos.', 'A:apaga': 'Motor apagado, la llave puesta y las puertas abiertas, por si hay que mover el coche.', 'A:salen': 'Salen todos y van hacia atrás, lejos del fuego, por la acera. A la salida de la luz verde.', fin: 'En una retención normal se espera dentro. Si hay fuego, o si lo ordenan, se deja el coche y se va andando al refugio más cercano, en sentido contrario al fuego.' } },
      { n: 'Mal: se queda dentro, «en un túnel no se baja nadie»', ok: false, espera: 'A:tarde', cola: 7,
        actores: [A({ u: -112, v: 60, vel: 60, faros: 'cruce', plan: [...LLEGA, { haz: 'vel', v: 0 }, marca(tras('A:para', 1.7), 'megafonia', 'emerg'), marca(tras('A:megafonia', 4), 'sigue', 'emerg'), marca(tras('A:sigue', 9), 'humo', 'emerg'), marca(tras('A:humo', 4.2), 'tarde', 'emerg')] }), ...COLA],
        gente: [...OTROS, acera(tras('A:tarde'), -3.8, -14, { modelo: 'adulto3', color: TU }), acera(tras('A:tarde', 1.4), -4.6, -14, { modelo: 'adulto2', color: OCRE })], vacios: [{ de: 'A', desde: 'A:tarde' }],
        textos: { inicio: 'Dentro del túnel la fila está parada. Al fondo se ve humo.', 'A:avisa': 'Emergencias para avisar a los de detrás, y se para lejos de B.', 'A:megafonia': 'Por megafonía: hay un incendio delante, salgan del túnel.', 'A:sigue': 'A se acuerda de que en una retención no se baja nadie, y se queda. Los demás ya van andando.', 'A:humo': 'El humo avanza pegado al techo y ya está encima del coche.', 'A:tarde': 'Ahora sí salen, pero tarde: con humo y sin ver bien la puerta.', fin: 'La regla de quedarse dentro vale para una retención. Con fuego, o cuando lo mandan, hay que salir enseguida. En un túnel el humo corre más que el fuego.' } },
    ] },
  { id: 'TA-02', doc: 'TN-03', ...g, corto: 'Calado en la vía', titulo: 'El coche se cala encima de la vía del tren', via: { ...VIA, pasoNivel: CALA }, dur: 42,
    norma: 'RGC art. 97.1', fuente: 'Norma', mirada: { t: 11, pista: 'El coche parado entre los raíles', donde: 'A', conflicto: 'Puede venir un tren y necesita cientos de metros para parar', falsas: ['La barrera levantada', 'Que no se vea ningún tren'] },
    variantes: [
      { n: 'Bien: primero, todos fuera y lejos', ok: true, cola: 17.5,
        actores: [A({ u: -34, v: 40, vel: 40, bloquea: true, saltaVia: true, plan: [...aLaVia, marca(tras('A:cala', 4.2), 'salen', 'emerg'), marca({ t: 20.5 }, 'avisan', 'emerg')] })],
        gente: [lejos(tras('A:salen'), 39.6, 3, { modelo: 'adulto2', color: OCRE, vel: 6 }), lejos(tras('A:salen', 1.1), 38.8, 3, { modelo: 'nino', color: VERDE, vel: 6, camino: [[38.8, 3], [37, 4.4], [30, 5.7], [21.2, 7.8]] }), { ...tras('A:salen', 0.5), modelo: 'adulto3', color: TU, vel: 6, camino: [[39.4, 0.5], [37, 0.4], [34.4, 1.6], [29, 4.8], [23, 6.4]], pose: 'telefono' }], puertasAbiertas: [{ de: 'A', desde: 'A:salen' }], vacios: [{ de: 'A', desde: 'A:salen' }],
        textos: { inicio: 'A cruza un paso a nivel con dos pasajeros. No viene ningún tren.', 'A:cala': 'El motor se cala y el coche se queda encima de la vía.', 'A:salen': 'No prueba más. Se bajan todos ya, y se apartan de la vía.', 'tren:luces': 'Luces rojas: viene un tren.', 'A:avisan': 'Desde lejos de la vía llaman al 112. Si el paso tiene un teléfono de avisos, también por ahí: hay que frenar el tren.', 'tren:quieto': 'Este ha podido parar a unos metros. Muchas veces no le da: necesita cientos de metros.', fin: 'Primero, las personas. Después, avisar para que paren el tren. Quitar el coche, solo si no viene nada y nadie se arriesga.' } },
      { n: 'Mal: sigue dándole al arranque con todos dentro', ok: false, espera: 'A:fuera', cola: 9,
        actores: [A({ u: -34, v: 40, vel: 40, bloquea: true, saltaVia: true, plan: [...aLaVia, marca(tras('A:cala', 4.2), 'intenta', 'emerg'), marca({ t: 22 }, 'dentro', 'emerg'), marca({ t: 29 }, 'fuera', 'emerg')] })],
        gente: [lejos(tras('A:fuera'), 39.6, 3, { modelo: 'adulto2', color: OCRE, vel: 9 }), lejos(tras('A:fuera', 0.8), 38.8, 3, { modelo: 'nino', color: VERDE, vel: 9, camino: [[38.8, 3], [37, 4.4], [30, 5.7], [21.2, 7.8]] }), { ...tras('A:fuera', 0.4), modelo: 'adulto3', color: TU, vel: 9, camino: [[39.4, 0.5], [37, 0.4], [34.4, -0.6], [29, 1.6], [22.4, 6.2]] }], puertasAbiertas: [{ de: 'A', desde: 'A:fuera' }], vacios: [{ de: 'A', desde: 'A:fuera' }],
        textos: { inicio: 'A cruza un paso a nivel con dos pasajeros. No viene ningún tren.', 'A:cala': 'El motor se cala y el coche se queda encima de la vía.', 'A:intenta': 'A le da al arranque una y otra vez. Los demás esperan sentados.', 'tren:luces': 'Luces rojas: viene un tren. A cree que a la próxima arranca.', 'A:dentro': 'El tren ya frena. Siguen los tres dentro y nadie ha avisado.', 'A:fuera': 'Salen corriendo, con el tren a la vista.', 'tren:quieto': 'Ha parado a unos metros. Ha sido cosa del tren, no de A.', fin: 'El coche se puede perder; las personas, no. Si se queda en la vía y no arranca a la primera, todos fuera y lejos.' } },
    ] },
  { id: 'TA-03', doc: 'TN-04', ...g, corto: 'El segundo tren', titulo: 'Paso a nivel de dos vías: ya ha pasado un tren', via: { ...VIA, pasoNivel: DOBLE }, dur: 46,
    norma: 'RGC arts. 95.2 y 96.1; anexo I, 4.2.b', fuente: 'Norma', mirada: { t: 18.4, pista: 'Las luces rojas siguen encendidas', donde: { u: 32, der: 6 }, conflicto: 'Viene otro tren por la segunda vía, tapado por el primero', falsas: ['El último vagón, que se aleja', 'El carril de enfrente, vacío'] },
    variantes: [
      { n: 'Bien: con las luces rojas, no se mueve', ok: true, cola: 15,
        actores: [A({ u: -84, v: 50, vel: 50, plan: [marca({ t: 18.6 }, 'sigueRojo'), marca({ t: 22.2 }, 'otro')] }), C({ sentido: -1, u: 128, v: 45, vel: 45 })],
        textos: { inicio: 'Paso a nivel con dos vías y media barrera. A se acerca despacio.', 'tren:luces': 'Luces rojas: se para, aunque la barrera siga arriba.', 'tren:llega': 'Pasa el tren.', 'A:sigueRojo': 'Ya ha pasado, pero las luces siguen rojas y la barrera no sube. A espera.', 'A:otro': 'Por la otra vía venía un segundo tren. El primero no dejaba verlo.', 'tren:sube': 'La barrera empieza a subir. Todavía no.', 'A:cruzaVia': 'Luces apagadas, barrera arriba del todo y sitio al otro lado. Ahora cruza.', fin: 'Con dos vías, detrás de un tren puede venir otro. Quien da el paso es la luz apagada y la barrera arriba, no el último vagón.' } },
      { n: 'Mal: rodea la barrera detrás del último vagón', ok: false, espera: 'A:frenazo2', cola: 7,
        actores: [A({ u: -84, v: 50, vel: 50, saltaVia: true, bloquea: true, plan: [{ cuando: { t: 1.4 }, haz: 'vel', v: 26 }, { cuando: { u: -5 }, haz: 'vel', v: 9.5 }, { cuando: { t: 13 }, haz: 'carril', a: 'contrario', dur: 3.6, avisa: 0.4, cede: false, suceso: 'rodea' }, { cuando: { t: 19.6 }, haz: 'frena', dec: 6, hasta: 0, suceso: 'frenazo2' }] }), C({ sentido: -1, u: 128, v: 45, vel: 45 })],
        textos: { inicio: 'Paso a nivel con dos vías y media barrera. A se acerca despacio.', 'tren:luces': 'Luces rojas. A no quiere pararse: cuenta con pasar detrás del tren.', 'A:rodea': 'Se va al otro carril para rodear la media barrera.', 'tren:llega': 'Pasa el tren. En cuanto deje libre la vía, A piensa cruzar.', 'A:frenazo2': '¡Viene otro por la segunda vía! A clava el freno.', fin: 'Las luces rojas eran por los dos trenes. Rodear la media barrera está prohibido, aunque acabe de pasar uno.' } },
    ] },
  { id: 'TA-04', doc: 'AG-02', ...g, corto: 'Agua en el garaje', titulo: 'Entra agua en el garaje y tu coche está abajo', via: SOLAR, dur: 30, ambiente: 'lluvia', garajeAgua: RAMPA,
    norma: 'Autoprotección, no norma de tráfico: Protección Civil pide no bajar a garajes ni sótanos', fuente: 'Protección Civil', mirada: { t: 3.4, pista: 'Agua bajando por la rampa', donde: { u: 0, der: 9 }, conflicto: 'El garaje se llena y la salida es por donde entra el agua', falsas: ['La lluvia en la calle', 'El coche que pasa despacio'] },
    variantes: [
      { n: 'Bien: se queda arriba y avisa', ok: true, cola: 6,
        actores: [COCHE({ plan: [marca({ t: 2.6 }, 'entra'), marca({ t: 8 }, 'arriba'), marca({ t: 13 }, 'llama'), marca({ t: 18.6 }, 'sube')] }), PASAN],
        gente: [{ t: 0, vel: 3.4, camino: [[8.4, 17.6], [5.6, 16.9]], modelo: 'adulto3', color: TU, pose: 'telefono', espera: 11, esperaEn: 1 }],
        textos: { inicio: 'Llueve mucho. Estás en casa, en el primer piso, y tienes el coche en el garaje.', 'A:entra': 'El agua de la calle empieza a bajar por la rampa.', 'A:arriba': 'Las llaves están en la mano, pero no baja. Arriba está a salvo.', 'A:llama': 'Avisa a los vecinos para que tampoco bajen. Si hay alguien en el garaje, llama al 112.', 'A:sube': 'En unos minutos el agua cubre las ruedas.', fin: 'Al garaje no se baja, ni un momento. Lejos de sótanos, en un sitio alto y atento a los avisos oficiales. El coche se queda donde está.' } },
      { n: 'Mal: baja a la calle a por el coche', ok: false, espera: 'A:vuelve', cola: 6,
        actores: [COCHE({ plan: [marca({ t: 2.6 }, 'entra'), marca({ t: 7 }, 'baja'), marca({ t: 13.8 }, 'tira'), marca({ t: 18 }, 'vuelve')] }), PASAN],
        gente: [{ t: 0, vel: 3.4, camino: [[8.4, 17.6], [5.6, 16.9]], modelo: 'adulto3', color: TU, hasta: 4.4 }, { t: 6.6, vel: 4.6, modelo: 'adulto3', color: TU, camino: [[-6, 17.9], [-6, 15], [-3.4, 6.4], [-0.6, 5.6], [-3.4, 6.2], [-6, 15], [-6, 17.9]], espera: 3.6, esperaEn: 3, entra: true }],
        textos: { inicio: 'Llueve mucho. Estás en casa, en el primer piso, y tienes el coche en el garaje.', 'A:entra': 'El agua de la calle empieza a bajar por la rampa.', 'A:baja': '«Me da tiempo a sacarlo.» Baja a la calle.', 'A:tira': 'En la rampa el agua le llega al tobillo y ya empuja. Abajo se está llenando.', 'A:vuelve': 'Se da la vuelta sin entrar. Es lo mejor que ha hecho.', fin: 'La rampa por la que quieres salir es por donde entra el agua. Con poca altura ya no se puede andar ni abrir una puerta. Por un coche no se baja.' } },
    ] },
  { id: 'TA-05', doc: 'EM-02', ...g, corto: 'Avería en el viaducto', titulo: 'Avería en un viaducto: detrás de la barrera no hay suelo', via: ALTO, dur: 26, viaducto: true,
    norma: 'RGC art. 130.3 y 130.4', fuente: 'Norma', mirada: { t: 1.2, pista: 'Detrás de la barrera no hay suelo', donde: { u: -20, der: 14 }, conflicto: 'Saltar la barrera, como en otros sitios, aquí es caer', falsas: ['La barrera, que parece un sitio seguro', 'El coche que cambia de carril'] },
    variantes: [
      { n: 'Bien: dentro, con el cinturón puesto', ok: true, cola: 6,
        actores: [A({ u: -20, carril: 'arcen', orilla: 0.3, parado: true, averiado: true, luz: 'emerg', faros: 'posicion', v16: 'A:baliza', plan: [marca({ t: 3 }, 'mira', 'emerg'), marca({ t: 7 }, 'baliza', 'emerg'), marca({ t: 11.4 }, 'llama', 'emerg')] }), ...PASO],
        textos: { inicio: 'A está averiado en el arcén de un viaducto. No hay humo ni fuego.', 'A:mira': 'Lo normal sería salir por la derecha y esperar detrás de la barrera. Aquí, detrás, no hay suelo.', 'A:baliza': 'Emergencias, luces de posición y la V-16 en el techo, sacando el brazo por la ventanilla.', 'A:llama': 'Llaman para pedir ayuda y esperan dentro, todos con el cinturón abrochado.', fin: 'Si no hay un sitio seguro al que salir, se espera dentro y con cinturón. Si hubiera fuego, habría que salir.' } },
      { n: 'Mal: sale para pasar al otro lado de la barrera', ok: false, espera: 'A:asoma', cola: 6,
        actores: [A({ u: -20, carril: 'arcen', orilla: 0.3, parado: true, averiado: true, luz: 'emerg', faros: 'posicion', v16: true, sinConductor: true, plan: [marca({ t: 2.4 }, 'baja', 'emerg'), marca({ t: 7.6 }, 'asoma', 'emerg')] }), ...PASO],
        gente: [{ t: 2.4, vel: 3.6, modelo: 'adulto3', color: TU, chaleco: true, camino: [[-19.4, 11.5], [-22.4, 11.55], [-23.6, 11.62]], hacia: -Math.PI / 2 }],
        textos: { inicio: 'A está averiado en el arcén de un viaducto. No hay humo ni fuego.', 'A:baja': 'Se baja por la derecha, con chaleco, para esperar detrás de la barrera, como siempre.', 'A:asoma': 'Al otro lado hay un vacío de quince metros. Se queda de pie en el arcén, con el tráfico al lado.', fin: 'Antes de bajar hay que mirar adónde se baja. En un viaducto se espera dentro, con el cinturón, salvo que haya fuego.' } },
      { n: 'Otra ocasión: el coche aún anda y sale del viaducto', ok: true, cola: 5,
        actores: [A({ u: -20, carril: 'arcen', orilla: 0.3, v: 30, vel: 30, luz: 'emerg', faros: 'posicion', v16: 'A:baliza', plan: [marca({ t: 2 }, 'anda', 'emerg'), { haz: 'para', u: 104, seg: 0.8 }, { haz: 'vel', v: 0 }, marca(tras('A:para', 1), 'baliza', 'emerg'), marca(tras('A:baliza', 1.6), 'salen', 'emerg')] }), ...PASO],
        gente: [{ ...tras('A:salen'), vel: 5, modelo: 'adulto3', color: TU, chaleco: true, camino: [[102.4, 11.6], [101, 13.5], [94, 18]] }, { ...tras('A:salen', 1.5), vel: 5, modelo: 'adulto2', color: OCRE, chaleco: true, camino: [[101.2, 11.6], [99.6, 13.5], [91.6, 18.4]] }],
        textos: { inicio: 'La misma avería, pero el coche todavía anda un poco.', 'A:anda': 'Por el arcén, despacio y con las emergencias, A busca un sitio mejor para parar.', 'A:para': 'Se acabó el viaducto: a la derecha ya hay terreno.', 'A:salen': 'Emergencias, V-16 y chaleco. Aquí sí: salen por la derecha y se alejan de la calzada.', fin: 'Con un lugar seguro al lado, fuera del coche y lejos de la calzada. Sin él, dentro y con cinturón.' } },
    ] },
  { id: 'TA-06', doc: 'HU-01', ...g, corto: 'La mañana siguiente', titulo: 'Ocho de la mañana, después de la fiesta', via: CALLE, dur: 34, vacios: [{ de: 'A', hasta: 8.8 }], ambiente: 'amanecer', limite: 30,
    norma: 'RGC arts. 17.1, 18.1 y 20', fuente: 'Norma y DGT (el alcohol tarda horas en irse; ni el café ni la ducha lo aceleran)', mirada: { t: 2.2, pista: 'Vienes de una fiesta y has dormido poco', donde: { u: -19, der: 6.6 }, conflicto: 'Puede quedar alcohol, y sueño, seguro', falsas: ['Que ya sea de día', 'Encontrarse despejado'] },
    variantes: [
      { n: 'Bien: conduce quien no bebió y ha dormido', ok: true, cola: 4,
        actores: [A({ nombre: 'A (tu coche)', u: -20, carril: 'aparca', v: 0, vel: 28, plan: [marca({ t: 2 }, 'duda'), marca({ t: 6 }, 'cambia'), { cuando: { t: 13 }, haz: 'carril', a: 1, dur: 3.2, avisa: 2.4, suceso: 'sale' }] , ordenes: [{ u: -20, seg: 14.6 }] }), ...FILA, CRUZA],
        gente: [sube(0, [[-19, 6.6], [-20.6, 5.2]], { modelo: 'adulto3', color: TU, espera: 6.6, esperaEn: 0 }), sube(0, [[-17, 6.8], [-16.4, 5.2], [-16.6, 2.6], [-19.2, 2.9]], { modelo: 'adulto2', color: OCRE, espera: 6.2, esperaEn: 0 }), sube(0, [[-21.6, 6.8], [-20.8, 5.1]], { modelo: 'adulto1', color: OLIVA, espera: 8.6, esperaEn: 0 })],
        textos: { inicio: 'La fiesta acabó de madrugada. Son las ocho, has dormido poco y hay que llevar a dos amigos.', 'A:duda': 'Te has tomado un café y te encuentras bien. Pero eso no dice si todavía queda alcohol.', 'A:cambia': 'Le das las llaves a tu amiga, que no bebió y ha dormido. Tú vas detrás.', 'A:sale': 'Intermitente, mira y sale.', 'A:cede': 'En el paso va a cruzar una persona. Lo ve pronto y frena suave.', fin: 'No hay una hora que valga para todos. Si bebiste o casi no has dormido, conduce otro, o vais en taxi o en transporte público.' } },
      { n: 'Mal: «me he tomado un café, estoy bien»', ok: false, espera: 'A:tardeP', cola: 5,
        actores: [A({ nombre: 'A (tu coche)', u: -20, carril: 'aparca', v: 0, vel: 28, cede: false, atento: false, plan: [marca({ t: 2 }, 'duda'), marca({ t: 6 }, 'cambia'), { cuando: { t: 13 }, haz: 'carril', a: 1, dur: 3.2, avisa: 2.4, suceso: 'sale' }, { cuando: { u: 28.2 }, haz: 'frena', dec: 6.4, hasta: 0, suceso: 'tardeP' }], ordenes: [{ u: -20, seg: 14.6 }] }), ...FILA, CRUZA],
        gente: [sube(0, [[-19, 6.6], [-16.4, 5.4], [-16.6, 2.6], [-19.2, 2.9]], { modelo: 'adulto3', color: TU, espera: 6.2, esperaEn: 0 }), sube(0, [[-17, 6.8], [-18.6, 5.1]], { modelo: 'adulto2', color: OCRE, espera: 6.6, esperaEn: 0 }), sube(0, [[-21.6, 6.8], [-20.8, 5.1]], { modelo: 'adulto1', color: OLIVA, espera: 8.6, esperaEn: 0 })],
        textos: { inicio: 'La fiesta acabó de madrugada. Son las ocho, has dormido poco y hay que llevar a dos amigos.', 'A:duda': 'Te has tomado un café y te encuentras bien.', 'A:cambia': 'Conduces tú. Los demás se fían.', 'A:sale': 'Intermitente, mira y sale. Hasta aquí, todo parece normal.', 'A:tardeP': 'Una persona cruzaba por el paso. La ves tarde y hay que frenar a fondo.', fin: 'El café despeja un rato; no quita el alcohol ni el sueño. Y lo notas tú el último. Si hay duda, no conduces.' } },
    ] },
];

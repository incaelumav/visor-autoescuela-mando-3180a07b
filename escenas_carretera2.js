// escenas_carretera2.js — segunda tanda de escenas en tramos de carretera y de calle (esc.via; el motor es tramos.js).
// Tres grupos, diez escenas cada uno:
//   «Tramos estrechos» (E-01 a E-10; grupo 4 del catálogo), «Carriles y arcén» (CA-01 a CA-10; grupo 9)
//   y «Cambios de carril e incorporaciones» (I-01 a I-10; grupo 10).
// Los casos salen de Autoescuela\catalogo_1_preferencia.md (fichas PRE-…) y catalogo_2_adelantar_carriles.md (fichas ADE-…),
// con los artículos del Reglamento General de Circulación (RGC) tal como los citan esas fichas y con los cambios de 2025 y
// del 1/10/2026 de CAMBIOS_reglamento_2025_2026.md (arts. 31.2, 36, 85.4 y 88; señales del catálogo de 2025).
// Los textos son propios. Las velocidades y las distancias están acortadas para que la maniobra quepa en la imagen.
// ES UN PROTOTIPO: TODO ESTÁ PENDIENTE DE REVISAR POR UN PROFESOR DE AUTOESCUELA antes de enseñarlo a un alumno.
// Lo que las propias fichas dan por dudoso va marcado «pendiente de confirmar» en la norma de la escena.
//
// El formato es el de escenas_tramos.js (via, actores y plan están explicados en la cabecera de geomTramo y de simulaTramo, en tramos.js).
// La vía se mide a lo largo (u, en metros; el sentido «+» va hacia la derecha de la imagen). sentido: 1 | -1. carril: 1 = el derecho.
// espera: suceso que tiene que darse en una versión «mal» (lo comprueba prueba_tramos.mjs).
// admite: sucesos de apuro que en una versión «bien» forman parte de lo que se cuenta.
// Las cuestas se dibujan llanas (como el cambio de rasante): la pendiente se ve en la señal P-16 y en quién tiene la prioridad.
const AZUL = 0x2f6fde, ROJO = 0xd6453a, VERDE = 0x3aa655, GRIS = 0x8a8f98, NARANJA = 0xe08a1e, BLANCO = 0xe9e9ee, AMARILLO = 0xd9b21c;
const A = x => ({ id: 'A', nombre: 'A (tú)', tipo: 'turismo', color: AZUL, ...x });
const B = x => ({ id: 'B', nombre: 'B', tipo: 'turismo', color: ROJO, ...x });
const C = x => ({ id: 'C', nombre: 'C', tipo: 'turismo', color: VERDE, ...x });
const D = x => ({ id: 'D', nombre: 'D', tipo: 'turismo', color: NARANJA, ...x });
const coche = (id, x) => ({ id, nombre: id, tipo: 'turismo', color: GRIS, ...x });
const fila = (pref, carril, us, x = {}) => us.map((u, i) => coche(pref + (i + 1), { carril, u, ...x }));
// quien se queda clavado después de un susto: para que no vuelva a arrancar contra el otro
const clavado = quien => ({ cuando: { tras: quien }, haz: 'para', ya: true });
// en las escenas en las que dos se encuentran de frente dentro del tramo y lo resuelven con calma, cada uno sigue su plan
const CALMA = { tFrente: 0, tPeligro: 0 };
// el que entra donde no debe y solo frena cuando ya lo tiene encima
const TARDE = { tFrente: 1.6, tPeligro: 1.6 };

// ---------- Tramos estrechos ----------
const LOCAL = { clase: 'convencional', vmax: 50, vista: 90, w: 3.2, arcen: 1 };
const PASO = { u0: -18, u1: 18, ancho: 3.5, trans: 16 };
const OBRA = { clase: 'convencional', vmax: 60, vista: 100 };

const ESTRECHOS = [
  {
    id: 'E-01', grupo: 'estrechos', corto: 'Entra el primero', titulo: 'Estrechamiento sin señal: pasa el que entra primero', via: { ...LOCAL, estrecho: { ...PASO } }, yo: 'A', dur: 20,
    norma: 'RGC art. 60.1', fuente: 'Norma',
    variantes: [
      { n: 'Bien: B ya ha entrado y A espera', ok: true,
        actores: [A({ u: -118, vel: 40 }), B({ sentido: -1, u: 68, vel: 40 })],
        textos: { inicio: 'La carretera se estrecha y solo cabe uno. No hay señal de prioridad. B va a llegar antes que A.', 'A:cede': 'B entra primero: A levanta el pie para esperar antes del tramo, donde no estorba.', 'B:sale': 'B termina de pasar.', 'A:entra': 'Tramo libre: ahora entra A.', fin: 'Sin señales, en un tramo donde no caben dos, pasa primero el que entró primero.' } },
      { n: 'Mal: A entra «porque cabe justo»', ok: false, espera: 'B:deFrente', dur: 14,
        actores: [A({ u: -88, vel: 40, cede: false, ...TARDE, plan: [clavado('A:frenazo')] }), B({ sentido: -1, u: 68, vel: 40, plan: [{ cuando: { parado: 'B', t: 4 }, haz: 'para', ya: true }] })],
        textos: { inicio: 'La carretera se estrecha y solo cabe uno. No hay señal de prioridad. B va a llegar antes que A.', 'B:deFrente': 'B ya está dentro, pero A entra también: cree que caben los dos. B se lo encuentra de frente y frena.', 'A:frenazo': 'A frena en seco. No cabían.', choque: 'Golpe de frente.', fin: 'Quedan encajados: ahora uno tiene que dar marcha atrás. B había entrado primero y A tenía que esperar fuera.' } },
    ],
  },
  {
    id: 'E-02', grupo: 'estrechos', corto: 'Señales R-5 y R-6', titulo: 'Estrechamiento con señal: manda la señal, no quién llega antes',
    via: { clase: 'calle', carriles: 1, vista: 60, estrecho: { u0: -10, u1: 10, ancho: 3.4, trans: 12, prioridad: -1 } }, yo: 'A', dur: 22,
    norma: 'Señales R-5 y R-6 (catálogo oficial de señales, anexo I del RGC)', fuente: 'Norma',
    variantes: [
      { n: 'Bien: A llega antes, pero espera', ok: true,
        actores: [A({ u: -75, vel: 30 }), B({ tipo: 'furgo', sentido: -1, u: 80, vel: 30 })],
        textos: { inicio: 'Calle con un estrechamiento. A tiene delante la señal redonda R-5; la furgoneta B, la cuadrada azul R-6.', 'A:para': 'A ha llegado antes, pero su señal le prohíbe entrar si obliga a parar al que viene de frente. Espera.', 'B:sale': 'Pasa B, que tenía la prioridad.', 'A:entra': 'Ya no viene nadie: entra A.', fin: 'Con R-5 y R-6 no cuenta quién llega primero. La R-5 cede; la R-6 pasa.' } },
      { n: 'Mal: A entra «porque llegó primero»', ok: false, espera: 'B:deFrente', dur: 14,
        actores: [A({ u: -75, vel: 30, cede: false, ...TARDE, plan: [clavado('A:entra'), { haz: 'para', ya: true }] }), B({ tipo: 'furgo', sentido: -1, u: 80, vel: 30, plan: [{ cuando: { parado: 'B', t: 5 }, haz: 'para', ya: true }] })],
        textos: { inicio: 'Calle con un estrechamiento. A tiene delante la señal redonda R-5; la furgoneta B, la cuadrada azul R-6.', 'A:entra': 'A no mira la señal: ha llegado antes y entra.', 'B:deFrente': 'B, que tenía la prioridad, se lo encuentra dentro y tiene que frenar.', choque: 'Golpe de frente.', fin: 'A ha obligado a detenerse al que tenía prioridad: justo lo que prohíbe la R-5.' } },
    ],
  },
  {
    id: 'E-03', grupo: 'estrechos', corto: 'Puente de un carril', titulo: 'Puente estrecho con señal: da marcha atrás el que entró por el lado de la R-5',
    via: { ...LOCAL, vista: 80, estrecho: { u0: -18, u1: 18, ancho: 3.5, trans: 12, prioridad: -1, puente: true } }, yo: 'A', dur: 30, cola: 2.5,
    norma: 'RGC art. 61.2; señales R-5 y R-6', fuente: 'Norma',
    variantes: [
      { n: 'Bien: A recula y deja pasar', ok: true,
        actores: [A({ u: -28, v: 25, vel: 25, ...CALMA, plan: [{ haz: 'para', u: -12, seg: 1.5 }, { haz: 'atras', m: 22, v: 12 }, { haz: 'para', ya: true, hasta: { pasa: 'B' } }, { haz: 'vel', v: 40, suceso: 'ahora' }, { cuando: { u: 16 }, haz: 'luces', que: null, suceso: 'cruza' }] }),
          B({ sentido: -1, u: 30, v: 25, vel: 25, ...CALMA, plan: [{ haz: 'para', u: -2, hasta: { tras: 'A:atras', mas: 2.5 } }, { haz: 'vel', v: 15, suceso: 'avanza' }, { cuando: { u: -42 }, haz: 'vel', v: 40, suceso: 'pasa' }] })],
        textos: { inicio: 'Puente de un solo carril. A ha entrado por el lado de la señal R-5 sin ver que B ya venía. Se encuentran dentro.', 'A:para': 'Frente a frente. La prioridad es de B: le toca recular a A, que entró por el extremo de la R-5.', 'A:atras': 'A da marcha atrás despacio, lo justo para salir del puente.', 'B:avanza': 'B avanza detrás, sin meterle prisa.', 'B:sale': 'B sale del puente y cada uno queda en su carril.', 'A:ahora': 'Ahora sí: puente libre, cruza A.', fin: 'En un puente con R-5 en un extremo, si se encuentran dentro, retrocede el que entró por ese extremo.' } },
      { n: 'Mal: A se planta y recula B', ok: false, espera: 'B:atras',
        actores: [A({ u: -16, v: 25, vel: 25, ...CALMA, plan: [{ haz: 'para', u: 2, hasta: { tras: 'B:atrasFin' } }, { haz: 'vel', v: 30, suceso: 'pasa' }, { cuando: { u: 24 }, haz: 'luces', que: null, suceso: 'sale2' }] }),
          B({ sentido: -1, u: 30, v: 25, vel: 25, ...CALMA, plan: [{ haz: 'para', u: 12, seg: 3.5 }, { haz: 'atras', m: 22, v: 12 }, { haz: 'para', ya: true }] })],
        textos: { inicio: 'Puente de un solo carril. A ha entrado por el lado de la señal R-5 sin ver que B ya venía. Se encuentran dentro.', 'A:para': 'Frente a frente. A no piensa moverse: «ya llevo medio puente».', 'B:atras': 'Acaba reculando B, que era quien tenía la prioridad.', 'A:pasa': 'A cruza. Ha pasado, pero no le tocaba.', fin: 'Llevar más puente recorrido no da prioridad. Retrocede quien entró por el extremo de la R-5.' } },
    ],
  },
  {
    id: 'E-04', grupo: 'estrechos', corto: 'Cuesta: quien sube', titulo: 'Tramo estrecho en cuesta fuerte: pasa el que sube',
    via: { ...LOCAL, pendiente: { sube: 1, pct: 10 }, estrecho: { ...PASO } }, yo: 'A', dur: 24,
    norma: 'RGC art. 63.1', fuente: 'Norma',
    variantes: [
      { n: 'Bien: A baja y espera arriba', ok: true,
        actores: [A({ sentido: -1, u: 115, vel: 40 }), { id: 'F', nombre: 'Furgoneta', tipo: 'furgo', color: BLANCO, u: -128, vel: 40 }],
        textos: { inicio: 'Carretera de montaña con una cuesta del 10 %. La imagen la enseña llana: la furgoneta sube y A baja. En el tramo estrecho solo cabe uno.', 'A:cede': 'A llegaría antes, pero baja: en cuesta fuerte la preferencia es del que sube. Se detiene antes del tramo.', 'F:entra': 'La furgoneta sube sin tener que parar y arrancar en plena cuesta.', 'F:sale': 'Tramo libre.', 'A:entra': 'Ahora baja A.', fin: 'En un tramo estrecho con el 7 % de pendiente o más, y sin señales, pasa primero el que sube.' } },
      { n: 'Mal: A no cede porque llega antes', ok: false, espera: 'F:deFrente', dur: 15,
        actores: [A({ sentido: -1, u: 115, vel: 40, cede: false, ...TARDE, plan: [clavado('A:frenazo')] }), { id: 'F', nombre: 'Furgoneta', tipo: 'furgo', color: BLANCO, u: -128, vel: 40, plan: [{ cuando: { parado: 'F', t: 5 }, haz: 'para', ya: true }] }],
        textos: { inicio: 'Carretera de montaña con una cuesta del 10 %. La imagen la enseña llana: la furgoneta sube y A baja. En el tramo estrecho solo cabe uno.', 'A:entra': 'A baja y llega un poco antes: entra sin pensar en quién sube.', 'F:deFrente': 'La furgoneta, que tenía la preferencia, se lo encuentra de frente y tiene que parar en plena cuesta.', choque: 'Golpe de frente.', fin: 'Al que sube cargado le cuesta mucho más volver a arrancar. Por eso cede el que baja.' } },
    ],
  },
  {
    id: 'E-05', grupo: 'estrechos', corto: 'Cuesta con apartadero', titulo: 'Cuesta fuerte con apartadero: se aparta el que sube si llega antes a él',
    via: { ...LOCAL, vista: 100, pendiente: { sube: 1, pct: 10 }, estrecho: { u0: -75, u1: 75, ancho: 3.5, trans: 16 }, apartadero: { u0: -22, u1: 0, w: 3, cuna: 10 } }, yo: 'A', dur: 26,
    norma: 'RGC art. 63.1', fuente: 'Norma',
    variantes: [
      { n: 'Bien: A sube, pero se mete en el apartadero', ok: true,
        actores: [A({ u: -52, v: 30, vel: 30, ...CALMA, plan: [{ cuando: { u: -33 }, haz: 'carril', a: 'apartadero', cede: false, avisa: 0, dur: 2.5, suceso: 'seAparta' }, { haz: 'para', u: -2, hasta: { pasa: 'B' } }, { haz: 'carril', a: 1, avisa: 1.2, suceso: 'vuelve' }, { cuando: { u: 34 }, haz: 'luces', que: null, suceso: 'sigue' }] }),
          B({ tipo: 'furgo', color: BLANCO, nombre: 'Furgoneta', sentido: -1, u: 72, v: 30, vel: 30, ...CALMA })],
        textos: { inicio: 'La misma cuesta del 10 % (dibujada llana), ahora con un tramo largo de un solo carril. A sube y la furgoneta baja. A tiene un apartadero justo delante.', 'A:seAparta': 'A sube y tendría la preferencia, pero llega antes a un apartadero: se mete en él.', 'A:para': 'Detenido dentro del apartadero, sin estorbar.', 'A:vuelve': 'Ha pasado la furgoneta. Intermitente y de vuelta al carril.', fin: 'La preferencia es del que sube, salvo que pueda llegar antes a un apartadero. Entonces se aparta él.' } },
      { n: 'Mal: A pasa de largo el apartadero', ok: false, espera: 'B:atras',
        actores: [A({ u: -52, v: 30, vel: 30, ...TARDE, plan: [clavado('A:frenazo')] }),
          B({ tipo: 'furgo', color: BLANCO, nombre: 'Furgoneta', sentido: -1, u: 72, v: 30, vel: 30, plan: [{ cuando: { parado: 'A', t: 6 }, haz: 'atras', m: 14, v: 8 }, { haz: 'para', ya: true }] })],
        textos: { inicio: 'La misma cuesta del 10 % (dibujada llana), ahora con un tramo largo de un solo carril. A sube y la furgoneta baja. A tiene un apartadero justo delante.', 'B:deFrente': 'A pasa de largo el apartadero: «subo, la preferencia es mía». La furgoneta lo ve venir y frena.', 'A:frenazo': 'Frente a frente, sin sitio para cruzarse.', 'B:atras': 'La furgoneta tiene que recular cuesta arriba. Y el apartadero estaba al lado de A.', choque: 'Golpe de frente.', fin: 'El apartadero estaba para eso. Con él a mano, quien tenía que apartarse era A.' } },
    ],
  },
  {
    id: 'E-06', grupo: 'estrechos', corto: 'Camión contra turismo', titulo: 'Se encuentran dentro y no está claro quién entró antes: recula el turismo',
    via: { ...LOCAL, w: 3.3, arcen: 0.8, estrecho: { u0: -30, u1: 45, ancho: 3.6, trans: 10 } }, yo: 'A', dur: 30,
    norma: 'RGC arts. 60.1, 62.1 y 81', fuente: 'Norma',
    variantes: [
      { n: 'Bien: A recula hasta el ensanche', ok: true,
        actores: [A({ u: -28, v: 20, vel: 20, ...CALMA, plan: [{ haz: 'para', u: -16, seg: 1.5 }, { haz: 'atras', m: 22, v: 10 }, { haz: 'para', ya: true, hasta: { tras: 'K:sale' } }, { haz: 'vel', v: 40, suceso: 'sigue' }, { cuando: { u: 8 }, haz: 'luces', que: null, suceso: 'dentro' }] }),
          { id: 'K', nombre: 'Camión', tipo: 'camion', color: GRIS, sentido: -1, u: 10, v: 20, vel: 20, ...CALMA, plan: [{ haz: 'para', u: -6, hasta: { tras: 'A:atras', mas: 2 } }, { haz: 'vel', v: 15, suceso: 'avanza' }, { cuando: { u: -50 }, haz: 'vel', v: 40, suceso: 'pasa' }] }],
        textos: { inicio: 'Camino estrecho entre muros, sin señales. A y un camión articulado se encuentran dentro: no está claro quién entró primero.', 'A:para': 'En caso de duda pasa el que peor maniobra. Entre un camión con remolque y un turismo, el camión.', 'A:atras': 'A da marcha atrás, despacio, hasta donde la carretera vuelve a ensanchar.', 'K:avanza': 'El camión avanza detrás.', 'A:sigue': 'Ha pasado el camión. Ahora sigue A.', fin: 'Si no está claro quién entró primero, cede el vehículo al que le es más fácil maniobrar: aquí, el turismo.' } },
      { n: 'Mal: A intenta colarse por el hueco', ok: false, espera: 'choque', dur: 14,
        actores: [A({ u: -28, v: 20, vel: 20, ...CALMA, plan: [{ haz: 'para', u: -16, seg: 2 }, { haz: 'carril', orilla: 0.9, int: false, cede: false, sigue: true, suceso: 'seCuela' }, { haz: 'vel', v: 10 }] }),
          { id: 'K', nombre: 'Camión', tipo: 'camion', color: GRIS, sentido: -1, u: 10, v: 20, vel: 20, ...CALMA, plan: [{ haz: 'para', u: -6 }] }],
        textos: { inicio: 'Camino estrecho entre muros, sin señales. A y un camión articulado se encuentran dentro: no está claro quién entró primero.', 'A:para': 'A no quiere recular: espera a que lo haga el camión, que es quien peor maniobra.', 'A:seCuela': 'Y, como el camión no se mueve, intenta pasar por el hueco que queda.', choque: 'No había hueco: roce contra el camión.', fin: 'Le tocaba ceder a A. Un camión con remolque es de los que pasan primero cuando hay duda.' } },
    ],
  },
  {
    id: 'E-07', grupo: 'estrechos', corto: 'Obstáculo en mi carril', titulo: 'Una furgoneta parada ocupa mi carril y viene un coche de frente',
    via: { clase: 'calle', carriles: 1, vista: 60 }, yo: 'A', dur: 30,
    norma: 'RGC art. 89.1 (si lo parado es una avería o un servicio de auxilio, además art. 88.1: 1,5 m y 20 km/h menos)', fuente: 'Norma',
    variantes: [
      { n: 'Bien: espera detrás y luego rebasa', ok: true,
        actores: [A({ u: -58, vel: 30, hueco0: 14, plan: [{ haz: 'adelanta', a: 'R', vel: 22, vuelve: 6 }] }), { id: 'R', nombre: 'Reparto', tipo: 'furgo', color: BLANCO, u: 6, orilla: 0.3, parado: true, luz: 'emerg' }, B({ sentido: -1, u: 46, vel: 30 })],
        textos: { inicio: 'Calle de doble sentido. Una furgoneta de reparto parada ocupa el carril de A. Por el otro carril viene B.', 'A:esperaFrente': 'Para rebasarla hay que invadir el carril contrario, y viene B: A se queda detrás, con sitio para maniobrar.', 'A:intermitente': 'Ha pasado B y no viene nadie más. Intermitente izquierdo.', 'A:saleAdelantar': 'Rebasa la furgoneta despacio, por el carril contrario.', 'A:adelantado': 'Y vuelve a su carril.', fin: 'El obstáculo está en tu carril: puedes rebasarlo por el contrario solo después de comprobar que no hay peligro.' } },
      { n: 'Mal: se lanza sin esperar', ok: false, espera: 'B:deFrente', dur: 14,
        actores: [A({ u: -58, vel: 30, plan: [{ haz: 'adelanta', a: 'R', vel: 30, mira: { frente: false }, desiste: false, avisa: 0.3 }] }), { id: 'R', nombre: 'Reparto', tipo: 'furgo', color: BLANCO, u: 6, orilla: 0.3, parado: true, luz: 'emerg' }, B({ sentido: -1, u: 66, vel: 30 })],
        textos: { inicio: 'Calle de doble sentido. Una furgoneta de reparto parada ocupa el carril de A. Por el otro carril viene B.', 'A:saleAdelantar': 'A no quiere parar: se echa al carril contrario para rebasar la furgoneta.', 'B:deFrente': 'B, que iba por su carril, se lo encuentra de frente y tiene que frenar.', choque: 'Golpe de frente junto a la furgoneta.', fin: 'El carril libre era el de B. Quien tiene el obstáculo en su lado es quien espera.' } },
    ],
  },
  {
    id: 'E-08', grupo: 'estrechos', corto: 'Obras: paso alternativo', titulo: 'Obras con un carril cortado: detrás del que ya espera',
    via: { ...OBRA, obra: { u0: -15, u1: 25, lado: 1, trans: 14 } }, yo: 'A', dur: 26,
    norma: 'RGC arts. 60.1 y 60.4', fuente: 'Norma',
    variantes: [
      { n: 'Bien: se coloca detrás y pasa siguiéndole', ok: true,
        actores: [A({ u: -125, vel: 60, plan: [{ cuando: { u: -98 }, haz: 'carril', orilla: 0.5, int: false, cede: false, dur: 3, suceso: 'seColoca' }, { cuando: { u: -30 }, haz: 'carril', orilla: 0, int: false, cede: false, sigue: true }, { cuando: { u: 50 }, haz: 'luces', que: null, suceso: 'pasado' }] }),
          coche('W', { nombre: 'W', u: -37.6, v: 0, vel: 40, orilla: 0.5, plan: [{ cuando: { u: -32 }, haz: 'carril', orilla: 0, int: false, cede: false, sigue: true }] }), { id: 'K', nombre: 'Camión', tipo: 'camion', color: NARANJA, sentido: -1, u: 34, v: 40, vel: 40 }],
        textos: { inicio: 'Obras: el carril de A está cortado y se pasa por el otro, de uno en uno. Un coche ya espera; de frente viene un camión que ya ha entrado.', 'A:seColoca': 'A se pone detrás del que espera, arrimado a la derecha. No intenta adelantarlo.', 'K:sale': 'Pasa el camión, que había entrado primero.', 'W:entra': 'Entra el coche que esperaba y A va detrás de él.', 'A:pasado': 'Obra pasada, cada uno por su carril.', fin: 'Quien encuentra a otro esperando se coloca detrás, pegado a la derecha, y pasa siguiéndole.' } },
      { n: 'Mal: adelanta al que espera', ok: false, espera: 'K:deFrente', dur: 14,
        actores: [A({ u: -125, vel: 60, cede: false, ...TARDE, plan: [{ cuando: { u: -100 }, haz: 'carril', a: 'contrario', cede: false, avisa: 0.5, dur: 2.5, suceso: 'seCuela' }, clavado('A:frenazo')] }),
          coche('W', { nombre: 'W', u: -37.6, v: 0, vel: 40, orilla: 0.5 }), { id: 'K', nombre: 'Camión', tipo: 'camion', color: NARANJA, sentido: -1, u: 75, v: 40, vel: 40, plan: [{ cuando: { parado: 'K', t: 5 }, haz: 'para', ya: true }] }],
        textos: { inicio: 'Obras: el carril de A está cortado y se pasa por el otro, de uno en uno. Un coche ya espera; de frente viene un camión.', 'A:seCuela': 'A ve la cola y la adelanta por la izquierda: «si no viene nadie…».', 'K:deFrente': 'Sí venía: el camión, por el único carril abierto, se lo encuentra de frente.', 'A:frenazo': 'A frena a fondo.', choque: 'Choque frontal en el carril único.', fin: 'El que esperaba lo hacía por algo. En un paso alternativo no se adelanta a la cola.' } },
    ],
  },
  {
    id: 'E-09', grupo: 'estrechos', corto: 'Obras con semáforo', titulo: 'Obras con semáforo: se espera en rojo aunque no venga nadie',
    via: { ...OBRA, obra: { u0: -15, u1: 25, lado: 1, trans: 14, semaforo: { fases: [[9, '-'], [5, '0'], [12, '+'], [5, '0']] } } }, yo: 'A', dur: 24,
    norma: 'RGC art. 132.1 y anexo I, 4.2.a (luz roja fija)', fuente: 'Norma',
    variantes: [
      { n: 'Bien: espera el verde', ok: true,
        actores: [A({ u: -120, vel: 60 }), C({ sentido: -1, u: 112, vel: 50 })],
        textos: { inicio: 'Obras con un semáforo en cada extremo. El de A está en rojo; C, de frente, pasa con el suyo en verde.', 'A:cede': 'A levanta el pie y se detiene ante el semáforo de obra.', 'C:sale': 'C ya ha pasado y no se ve venir a nadie más. El semáforo sigue en rojo: A sigue esperando.', 'A:entra': 'Verde: ahora entra A.', fin: 'El semáforo de obra se obedece como cualquier otro: el rojo deja tiempo para que se vacíe el tramo, aunque no veas a nadie.' } },
      { n: 'Mal: «no viene nadie» y se lo salta', ok: false, espera: 'A:saltaRojo', dur: 14,
        actores: [A({ u: -120, vel: 60, semaforo: false, cede: false, ...TARDE, plan: [clavado('A:frenazo')] }), C({ sentido: -1, u: 120, vel: 50, plan: [{ cuando: { parado: 'C', t: 6 }, haz: 'para', ya: true }] })],
        textos: { inicio: 'Obras con un semáforo en cada extremo. El de A está en rojo. Desde su sitio no ve venir a nadie.', 'A:saltaRojo': 'A no ve a nadie y pasa en rojo, por el único carril abierto.', 'C:deFrente': 'C había entrado con su semáforo en verde: se lo encuentra de frente. Los dos frenan a fondo.', choque: 'Choque frontal dentro de la obra.', fin: 'En rojo no se entra. El otro extremo puede estar en verde y haber alguien ya dentro.' } },
    ],
  },
  {
    id: 'E-10', grupo: 'estrechos', corto: 'Cruzarse con un camión', titulo: 'Carretera estrecha: cruzarse con un camión',
    via: { clase: 'estrecha', vmax: 60, vista: 110, w: 2.6, arcen: 0.3 }, yo: 'A', dur: 16,
    norma: 'RGC arts. 29.1 y 46.1.i', fuente: 'Norma',
    variantes: [
      { n: 'Bien: afloja y se ciñe a la derecha', ok: true,
        actores: [A({ u: -115, vel: 60, plan: [{ cuando: { cerca: ['K', 150] }, haz: 'vel', v: 25, suceso: 'afloja' }, { haz: 'carril', orilla: 0.25, int: false, cede: false, dur: 2.5, suceso: 'seCine' }, { cuando: { pasa: 'K', lejos: ['K', 24] }, haz: 'carril', orilla: 0, int: false, cede: false, sigue: true }, { haz: 'vel', v: 60, suceso: 'sigue' }] }),
          { id: 'K', nombre: 'Camión', tipo: 'camion', color: GRIS, sentido: -1, u: 105, vel: 50, orilla: 0.2 }],
        textos: { inicio: 'Carretera local de unos cinco metros de ancho, sin línea central ni arcén. De frente viene un camión.', 'A:afloja': 'Caben los dos, pero justos: A levanta el pie con tiempo y se arrima a su borde derecho todo lo que puede.', 'A:sigue': 'Camión pasado: vuelve a su sitio y a su velocidad.', fin: 'Cuando el cruce con otro vehículo no se puede hacer con holgura, se modera la velocidad y se ciñe uno a la derecha.' } },
      { n: 'Mal: no afloja ni se aparta', ok: false, espera: 'choque', dur: 12,
        actores: [A({ u: -115, vel: 60, orilla: -0.5, atento: false }), { id: 'K', nombre: 'Camión', tipo: 'camion', color: GRIS, sentido: -1, u: 105, vel: 50 }],
        textos: { inicio: 'Carretera local de unos cinco metros de ancho, sin línea central ni arcén. De frente viene un camión.', 'K:deFrente': 'A sigue a 60 por el medio, confiando en que se aparte el otro. El camión no tiene más sitio y frena.', choque: 'Se tocan al cruzarse.', fin: 'En una carretera estrecha, cada uno por su mitad y despacio. El camión ya ocupaba todo su lado.' } },
    ],
  },
];

// ---------- Carriles y arcén ----------
const CONV = { clase: 'convencional', vmax: 90, vista: 170 };
const AVENIDA = { clase: 'calle', carriles: 2, vmax: 50, vista: 80 };
const marca = (cuando, suceso) => ({ cuando, haz: 'luces', que: null, suceso });      // paso que no hace nada: solo da un suceso para colgarle un texto
const ciclo = (id, x) => ({ id, nombre: 'Ciclista', tipo: 'ciclista', color: AMARILLO, vel: 22, distancia: 0.3, hueco0: 1, ...x });

const CARRILES = [
  {
    id: 'CA-01', grupo: 'carriles', corto: 'Ir por la derecha', titulo: 'Cada uno por su derecha: cruzarse con margen', via: { ...CONV, vista: 120, arcen: 1 }, yo: 'A', dur: 13,
    norma: 'RGC arts. 29.1 y 30.1.a', fuente: 'Norma',
    variantes: [
      { n: 'Bien: cerca del borde derecho', ok: true,
        actores: [A({ u: -128, vel: 80, plan: [{ cuando: { cerca: ['K', 200] }, haz: 'carril', orilla: 0.45, int: false, cede: false, dur: 3, suceso: 'derecha' }, marca({ pasa: 'K' }, 'cruzados')] }), { id: 'K', nombre: 'Camión', tipo: 'camion', color: GRIS, sentido: -1, u: 128, vel: 70, orilla: 0.3 }],
        textos: { inicio: 'Carretera de un carril por sentido, con línea discontinua. De frente viene un camión.', 'A:derecha': 'A va por su carril, cerca del borde derecho y sin pisar el arcén.', 'A:cruzados': 'Se cruzan con aire de sobra entre los dos.', fin: 'Se circula por la derecha y lo más cerca posible del borde, para que el cruce tenga margen aunque uno de los dos se desvíe un poco.' } },
      { n: 'Mal: pisando la línea central', ok: false, espera: 'K:deFrente',
        actores: [A({ u: -128, vel: 80, orilla: -1.45, atento: false, plan: [{ cuando: { cerca: ['K', 62] }, haz: 'carril', orilla: 0.3, int: false, cede: false, dur: 1.2, suceso: 'volantazo' }] }), { id: 'K', nombre: 'Camión', tipo: 'camion', color: GRIS, sentido: -1, u: 128, vel: 70 }],
        textos: { inicio: 'Carretera de un carril por sentido. A va pisando la línea central «para ver mejor». De frente viene un camión.', 'K:deFrente': 'El camión se lo encuentra medio metido en su carril y frena.', 'A:volantazo': 'A da un volantazo a la derecha en el último momento.', choque: 'Se tocan al cruzarse.', fin: 'Ir pegado al centro no deja margen. Si el de frente hace lo mismo o es ancho, no caben.' } },
    ],
  },
  {
    id: 'CA-02', grupo: 'carriles', corto: 'Carril central compartido', titulo: 'Tres carriles con doble sentido: el central es solo para adelantar', via: { ...CONV, vista: 215, encuadre: 85, carriles: [2, 1], central: true, arcen: 1 }, yo: 'A', dur: 26,
    norma: 'RGC arts. 30.1.b y 84.1', fuente: 'Norma',
    variantes: [
      { n: 'Bien: espera a que el central quede libre', ok: true,
        actores: [A({ u: -150, v: 50, vel: 90, plan: [{ cuando: { t: 1 }, haz: 'adelanta', a: 'K' }] }), { id: 'K', nombre: 'Furgoneta lenta', tipo: 'furgo', color: GRIS, u: -125, vel: 50 },
          { id: 'T', nombre: 'Furgoneta', tipo: 'furgo', color: BLANCO, sentido: -1, u: 60, vel: 50 }, D({ sentido: -1, u: 86, carril: 'contrario', vel: 90, plan: [{ cuando: { delante: ['T', 14] }, haz: 'carril', a: 1, avisa: 1, suceso: 'vuelve' }] })],
        textos: { inicio: 'Carretera de tres carriles: uno para cada sentido y el central, que comparten los dos para adelantar. A va detrás de una furgoneta lenta.', 'A:esperaFrente': 'A quiere adelantar, pero D, que viene de frente, ya está usando el carril central. A espera.', 'A:intermitente': 'D ha vuelto a su carril y el central queda libre: intermitente.', 'A:saleAdelantar': 'Adelanta por el central. El tercer carril, el de más a la izquierda, no se pisa nunca.', 'A:adelantado': 'Y vuelve al carril derecho: en el central no se circula.', fin: 'El carril central solo se usa para adelantar o para girar a la izquierda, y solo si nadie de frente lo está usando.' } },
      { n: 'Mal: entra con otro de frente dentro', ok: false, espera: 'D:deFrente', dur: 14,
        actores: [A({ u: -150, v: 50, vel: 90, plan: [{ cuando: { t: 1 }, haz: 'adelanta', a: 'K', mira: { frente: false }, desiste: false }] }), { id: 'K', nombre: 'Furgoneta lenta', tipo: 'furgo', color: GRIS, u: -125, vel: 50 },
          ...[150, 120, 90].map((u, i) => ({ id: 'T' + (i + 1), nombre: 'Furgoneta', tipo: 'furgo', color: BLANCO, sentido: -1, u, vel: 50 })), D({ sentido: -1, u: 172, carril: 'contrario', vel: 90 })],
        textos: { inicio: 'Carretera de tres carriles con el central compartido. A va detrás de una furgoneta lenta. De frente, D adelanta a una fila por el carril central.', 'A:saleAdelantar': 'A solo mira que el central esté vacío a su altura y sale a adelantar.', 'D:deFrente': 'D ya estaba usando ese carril: se encuentran de frente.', choque: 'Choque frontal en el carril central.', fin: 'El central es de los dos sentidos. Antes de entrar hay que mirar lejos: si alguien de frente ya lo ocupa, se espera.' } },
    ],
  },
  {
    id: 'CA-03', grupo: 'carriles', corto: 'Quién usa el arcén', titulo: 'Retención en carretera: el arcén no es un carril más', via: { clase: 'convencional', vmax: 90, vista: 90, arcen: 2.5 }, yo: 'A', dur: 22,
    norma: 'RGC arts. 36.1 y 30.1', fuente: 'Norma',
    variantes: [
      { n: 'Bien: A se queda en la cola', ok: true,
        actores: [A({ u: -95, v: 50, vel: 50, plan: [marca({ t: 3.2 }, 'cola')] }), ...fila('Q', 1, [26, 14, 2, -10, -22, -34], { v: 4, vel: 4 }), ciclo('L', { carril: 'arcen', orilla: 0.5, u: -108, vel: 22, plan: [marca({ delante: ['A', 3] }, 'pasa')] })],
        textos: { inicio: 'Carretera con arcén ancho. Hay cola: los coches avanzan a paso de persona. Por el arcén, detrás de A, viene un ciclista.', 'A:cola': 'A llega al final de la cola y se queda en su carril, aunque el arcén esté libre.', 'L:pasa': 'El ciclista sigue a su ritmo por el arcén, que es por donde le toca circular, y deja atrás a A.', fin: 'El arcén, si se puede usar, es para bicis, ciclomotores y los demás vehículos que dice el art. 36.1. Un turismo va por la calzada, salvo emergencia.' } },
      { n: 'Mal: A se salta la cola por el arcén', ok: false, espera: 'A:frenazo', dur: 14,
        actores: [A({ u: -105, vel: 60, alcance: 15, plan: [{ cuando: { u: -72 }, haz: 'carril', a: 'arcen', cede: false, avisa: 0.3, dur: 2.2, suceso: 'alArcen' }, { haz: 'vel', v: 50 }, marca({ tras: 'A:frenazo', mas: 2.5 }, 'detras')] }), ...fila('Q', 1, [62, 50, 38, 26, 14, 2], { v: 8, vel: 8 }), ciclo('L', { carril: 'arcen', orilla: 0.5, u: -12, vel: 18 })],
        textos: { inicio: 'Carretera con arcén ancho. Hay cola: los coches avanzan a paso de persona. Por el arcén va un ciclista.', 'A:alArcen': 'A no quiere esperar: se echa al arcén para adelantar a toda la cola por la derecha.', 'A:frenazo': 'En el arcén iba el ciclista, tapado por la fila: frenazo.', 'A:detras': 'Ahora va por el arcén detrás de una bicicleta, y sin hueco para volver a la cola.', choque: 'Alcance al ciclista.', fin: 'El arcén no es un carril para adelantar. Por él van las bicis y los demás vehículos a los que el Reglamento manda por ahí.' } },
    ],
  },
  {
    id: 'CA-04', grupo: 'carriles', corto: 'Ciclistas de a dos', titulo: 'Ciclistas en columna de a dos: cuándo se ponen en fila', via: { ...CONV, vista: 140, encuadre: 60, arcen: 0.5 }, yo: 'A', dur: 24, cola: 2,
    norma: 'RGC arts. 36.2 y 85.4', fuente: 'Norma',
    variantes: [
      { n: 'Bien: A espera, ellos se ponen en fila', ok: true,
        actores: [A({ u: -128, vel: 80, margen: 1.6, plan: [{ haz: 'adelanta', a: ['P1', 'P2', 'P3', 'P4'], lateral: 1.7, vel: 68, vuelve: 8 }] }),
          ciclo('P1', { u: -20, orilla: 1.9 }),
          ciclo('P2', { u: -20, orilla: 0.9, plan: [{ cuando: { cerca: ['A', 34] }, haz: 'vel', v: 19, suceso: 'hilera' }, { cuando: { lejos: ['P1', 3.2] }, haz: 'carril', orilla: 1.9, int: false, cede: false, dur: 2, sigue: true }, { haz: 'vel', v: 22 }] }),
          ciclo('P3', { u: -27, orilla: 1.9, plan: [{ cuando: { tras: 'P2:hilera' }, haz: 'vel', v: 20 }, { cuando: { lejos: ['P1', 8] }, haz: 'vel', v: 22 }] }),
          ciclo('P4', { u: -27, orilla: 0.9, plan: [{ cuando: { tras: 'P2:hilera' }, haz: 'vel', v: 17 }, { cuando: { lejos: ['P3', 3.3] }, haz: 'carril', orilla: 1.9, int: false, cede: false, dur: 2, sigue: true }, { haz: 'vel', v: 22 }] }),
          C({ sentido: -1, u: 270, vel: 80 })],
        textos: { inicio: 'Carretera con un arcén muy estrecho. Cuatro ciclistas van de dos en dos, ocupando lo imprescindible del carril: pueden hacerlo. De frente viene C.', 'A:esperaFrente': 'A los alcanza y viene C de frente: no puede adelantar todavía. Se queda detrás, con distancia. Ni pita ni se les pega.', 'P2:hilera': 'Tienen un coche esperando detrás: los ciclistas se colocan en una sola fila.', 'A:intermitente': 'Ha pasado C y no viene nadie.', 'A:saleAdelantar': 'A los adelanta a menos velocidad y dejando metro y medio de separación.', 'A:adelantado': 'De vuelta a su carril.', fin: 'Los ciclistas pueden ir de a dos, y en fila cuando no hay visibilidad, estorban el paso, es de noche o hace mal tiempo. A ti te toca esperar y adelantar con 1,5 m.' } },
      { n: 'Mal: A pasa rozando «porque van mal»', ok: false, espera: 'A:pasaCerca', dur: 12,
        actores: [A({ u: -128, vel: 80, plan: [{ haz: 'adelanta', a: ['P1', 'P2', 'P3', 'P4'], lateral: 0.5, vel: 80, mira: false, int: false, vuelve: 8 }] }),
          ciclo('P1', { u: -20, orilla: 1.9 }), ciclo('P3', { u: -27, orilla: 1.9 }), ciclo('P2', { u: -20, orilla: 0.9 }), ciclo('P4', { u: -27, orilla: 0.9 }), C({ sentido: -1, u: 150, vel: 80 })],
        textos: { inicio: 'Carretera con un arcén muy estrecho. Cuatro ciclistas van de dos en dos, ocupando lo imprescindible del carril: pueden hacerlo. De frente viene C.', 'A:saleAdelantar': 'A cree que van mal colocados. Viene C de frente, así que no se abre: pasa sin cambiar de carril ni levantar el pie.', 'A:pasaCerca': 'Les pasa a medio metro y a toda velocidad.', choque: 'Golpea a un ciclista.', fin: 'Iban bien. Y aunque fueran mal: a un ciclista se le adelanta con 1,5 m y, fuera de poblado, 20 km/h por debajo del límite. Si no se puede, se espera.' } },
    ],
  },
  {
    id: 'CA-05', grupo: 'carriles', corto: 'Carril para lentos', titulo: 'Carril adicional para vehículos lentos en una subida', via: { ...CONV, vista: 160, lento: { u0: -110, u1: 70, cuna: 30 } }, yo: 'A', dur: 24,
    norma: 'RGC arts. 35.1 y 83.3; anexo I, marcas viales, 4.1 (M-1.7: puede separar un carril de uso obligatorio para vehículos lentos); al volver, art. 74.2 (señal vertical de cada tramo: pendiente de confirmar)', fuente: 'Norma',
    variantes: [
      { n: 'Bien: se aparta y vuelve cediendo', ok: true,
        actores: [A({ tipo: 'camion', u: -160, v: 45, vel: 45, plan: [{ cuando: { u: -116 }, haz: 'carril', a: 'lento', avisa: 1, cede: false, suceso: 'aLentos' }, { cuando: { u: 22 }, haz: 'carril', a: 1, avisa: 2, ajusta: true, suceso: 'vuelve' }] }), B({ u: -262, vel: 80 }), C({ u: -330, vel: 80 })],
        textos: { inicio: 'Subida de puerto. A conduce un camión cargado que sube despacio; detrás llegan dos turismos. Empieza un carril adicional para lentos.', 'A:aLentos': 'A se pasa al carril de lentos en cuanto empieza, y los turismos siguen por el normal.', 'A:cedeCarril': 'El carril adicional se acaba. A pone el intermitente, pero viene C por el carril normal: le cede.', 'A:vuelve': 'Ha pasado C: ahora sí, vuelve al carril normal.', fin: 'El lento usa el carril adicional y deja pasar. Al acabarse, se reincorpora cediendo a los que van por el carril normal.' } },
      { n: 'Mal: vuelve sin mirar y cierra a C', ok: false, espera: 'C:frenazo', dur: 20,
        actores: [A({ tipo: 'camion', u: -160, v: 45, vel: 45, plan: [{ cuando: { u: -116 }, haz: 'carril', a: 'lento', avisa: 1, cede: false, suceso: 'aLentos' }, { cuando: { u: 22 }, haz: 'carril', a: 1, avisa: 0.3, cede: false, dur: 3, suceso: 'vuelve' }] }), B({ u: -262, vel: 80 }), C({ u: -346, vel: 80 })],
        textos: { inicio: 'Subida de puerto. A conduce un camión cargado que sube despacio; detrás llegan dos turismos. Empieza un carril adicional para lentos.', 'A:aLentos': 'A se pasa al carril de lentos en cuanto empieza.', 'A:vuelve': 'El carril se acaba y A vuelve al normal sin mirar el retrovisor.', 'C:frenazo': 'C venía a su altura, mucho más rápido: frenazo para no empotrarse.', choque: 'C golpea al camión.', fin: 'Quien vuelve del carril de lentos es quien cambia de carril: cede él, y si no hay hueco, espera antes del final.' } },
    ],
  },
  {
    id: 'CA-06', grupo: 'carriles', corto: 'Cada uno su carril', titulo: 'Avenida de dos carriles: se elige carril y no se va en zigzag', via: { ...AVENIDA }, yo: 'A', dur: 18,
    norma: 'RGC arts. 33, 74.2 y 82.3', fuente: 'Norma',
    variantes: [
      { n: 'Bien: sigue por su carril', ok: true,
        actores: [A({ u: -92, carril: 1, vel: 45, plan: [marca({ cerca: ['B', 12] }, 'alLado2'), marca({ delante: ['B', 5] }, 'pasado')] }), B({ u: -62, carril: 2, vel: 32 })],
        textos: { inicio: 'Avenida con dos carriles por sentido, pintados. A va por el derecho; B, más despacio, por el izquierdo.', 'A:alLado2': 'En ciudad no hay que ir siempre por la derecha: cada uno lleva el carril que le conviene. A sigue por el suyo.', 'A:pasado': 'A pasa a B por la derecha. En poblado y con carriles marcados está permitido, si se ha asegurado de que no hay peligro.', fin: 'En poblado se elige carril según el destino y no se deja más que para girar, adelantar, parar o estacionar.' } },
      { n: 'Mal: zigzag para ganar un puesto', ok: false, espera: 'M:frenazo', dur: 14,
        actores: [A({ u: -72, carril: 1, vel: 45, plan: [{ cuando: { t: 4.6 }, haz: 'carril', a: 2, cede: false, avisa: 0.3, dur: 2, suceso: 'zigzag' }, { haz: 'vel', v: 45 }] }), D({ u: -46, carril: 1, vel: 28 }), { id: 'M', nombre: 'Moto', tipo: 'moto', color: ROJO, u: -110, carril: 2, vel: 50 }],
        textos: { inicio: 'Avenida con dos carriles por sentido. A alcanza a D, que va despacio, y tiene que aflojar. Por el carril izquierdo se acerca una moto.', 'A:zigzag': 'Sin pensarlo, A se echa al carril izquierdo para ganar un puesto.', 'M:frenazo': 'La moto, que venía por ese carril, tiene que frenar a fondo.', choque: 'La moto le golpea por detrás.', fin: 'Al cambiar de carril se respeta a quien ya va por el otro (art. 74.2). Hacerlo a cada momento no gana tiempo y sorprende a quien viene por el otro, sobre todo a las motos.' } },
    ],
  },
  {
    id: 'CA-07', grupo: 'carriles', corto: 'Carril bus', titulo: 'Atasco junto a un carril bus', via: { ...AVENIDA, reservado: { carril: 1 } }, yo: 'A', dur: 20,
    norma: 'RGC arts. 35.1 y 74.2; señal S-51a y marca M-2.4', fuente: 'Norma',
    variantes: [
      { n: 'Bien: A se queda en su carril', ok: true,
        actores: [A({ u: -74, carril: 2, vel: 40 }), ...fila('Q', 2, [50, 38, 26, 14], { v: 10, vel: 10 }), { id: 'B', nombre: 'Autobús', tipo: 'bus', color: ROJO, u: -122, carril: 1, vel: 40, plan: [marca({ delante: ['A', 2] }, 'pasa')] }],
        textos: { inicio: 'Calle con un carril bus a la derecha, separado por una línea continua gruesa. El carril normal está atascado.', 'A:alcanza': 'A llega a la cola y se queda en ella. El carril bus está vacío, pero no es para él.', 'B:pasa': 'Por el carril reservado pasa el autobús, sin atasco: para eso está.', fin: 'Por el carril bus solo circulan los vehículos que indica la señal. Con línea continua, los demás ni entran ni lo cruzan.' } },
      { n: 'Mal: A se mete en el carril bus', ok: false, espera: 'A:porReservado', dur: 14,
        actores: [A({ u: -74, carril: 2, vel: 40, plan: [{ cuando: { u: -52 }, haz: 'carril', a: 1, cede: false, avisa: 0.3, dur: 2.2, suceso: 'alBus' }, { haz: 'vel', v: 30 }, marca({ tras: 'A:porReservado', mas: 3.5 }, 'sigue')] }), ...fila('Q', 2, [50, 38, 26, 14], { v: 10, vel: 10 }), { id: 'B', nombre: 'Autobús', tipo: 'bus', color: ROJO, u: -114, carril: 1, vel: 45 }],
        textos: { inicio: 'Calle con un carril bus a la derecha, separado por una línea continua gruesa. El carril normal está atascado.', 'A:alBus': 'A ve la cola y el carril bus vacío: cruza la línea continua y se mete.', 'B:alcanza': 'El autobús, que venía por su carril, tiene que frenar detrás, con los viajeros dentro.', 'A:porReservado': 'Y A sigue circulando por un carril que no es para él.', choque: 'El autobús le alcanza.', fin: 'El carril bus no es un atajo. Entrar en él con línea continua es una infracción y estorba a quien sí puede usarlo.' } },
    ],
  },
  {
    id: 'CA-08', grupo: 'carriles', corto: 'Línea continua entre carriles', titulo: 'La línea entre carriles pasa a continua: ya no se cambia', via: { ...AVENIDA, separa: [[0, 'discontinua'], [9999, 'continua']] }, yo: 'A', dur: 16,
    norma: 'RGC, anexo I, marcas viales, 4.1: línea longitudinal continua (M-2.1 a M-2.3)', fuente: 'Norma',
    variantes: [
      { n: 'Bien: cambia antes, con la discontinua', ok: true,
        actores: [A({ u: -112, carril: 2, vel: 40, plan: [{ cuando: { u: -98 }, haz: 'carril', a: 1, avisa: 1.5, ajusta: true, suceso: 'cambia' }, marca({ u: 6 }, 'continua')] }), B({ u: -106, carril: 1, vel: 40 })],
        textos: { inicio: 'Avenida de dos carriles. A va por el izquierdo y su calle es la próxima a la derecha. Más adelante la línea entre carriles pasa a ser continua.', 'A:cedeCarril': 'Intermitente derecho. B va a su altura por el otro carril: A afloja para entrar detrás.', 'A:cambia': 'Hay hueco y la línea todavía es discontinua: se cambia.', 'A:continua': 'Cuando empieza la continua ya está colocado.', fin: 'El carril se elige con tiempo, mientras la línea es discontinua.' } },
      { n: 'Bien: se da cuenta tarde y sigue recto', ok: true,
        actores: [A({ u: -70, carril: 2, vel: 40, plan: [{ cuando: { u: 4 }, haz: 'luces', que: 'der', suceso: 'tarde' }, { cuando: { u: 30 }, haz: 'luces', que: null, suceso: 'sigue' }] }), B({ u: -76, carril: 1, vel: 40 })],
        textos: { inicio: 'Avenida de dos carriles. A va por el izquierdo y su calle es la próxima a la derecha. Más adelante la línea entre carriles pasa a ser continua.', 'A:tarde': 'A se acuerda tarde: pone el intermitente, pero la línea ya es continua.', 'A:sigue': 'No la cruza. Sigue por su carril y ya corregirá la ruta más adelante.', fin: 'Una línea continua no se atraviesa ni se pisa. Equivocarse de carril se arregla dando una vuelta, no cruzándola.' } },
      { n: 'Mal: cruza la continua a última hora', ok: false, espera: 'A:pisaContinua', dur: 12,
        actores: [A({ u: -70, carril: 2, vel: 35, plan: [{ cuando: { u: 6 }, haz: 'carril', a: 1, cede: false, avisa: 0.3, dur: 2, suceso: 'cruza' }] }), B({ u: -117, carril: 1, vel: 50 })],
        textos: { inicio: 'Avenida de dos carriles. A va por el izquierdo y su calle es la próxima a la derecha. Más adelante la línea entre carriles pasa a ser continua.', 'A:cruza': 'A se acuerda tarde y da el volantazo, con la línea ya continua.', 'A:pisaContinua': 'Cruza la línea continua.', 'B:frenazo': 'B, que iba bien por su carril y contaba con que nadie se cambiaría ahí, frena a fondo.', choque: 'Golpe lateral con B.', fin: 'La continua avisa a todos de que ahí nadie cambia de carril. Cruzarla sorprende al que va correctamente.' } },
    ],
  },
  {
    id: 'CA-09', grupo: 'carriles', corto: 'Camión en tres carriles', titulo: 'Autovía de tres carriles: el camión no usa el izquierdo', via: { clase: 'autovia', carriles: 3, vmax: 120, vista: 260, encuadre: 110 }, yo: 'A', dur: 22,
    norma: 'RGC art. 31.2 (redacción vigente desde el 1/10/2026)', fuente: 'Norma',
    variantes: [
      { n: 'Bien: espera detrás por el central', ok: true,
        actores: [A({ tipo: 'camion', u: -236, carril: 2, v: 88, vel: 88, plan: [marca({ t: 2.4 }, 'espera'), marca({ tras: 'C:vuelve', mas: 3.5 }, 'libre')] }),
          { id: 'B', nombre: 'Camión B', tipo: 'camion', color: GRIS, u: -214, carril: 1, v: 62, vel: 62 }, { id: 'C', nombre: 'Camión C', tipo: 'camion', color: NARANJA, u: -188, carril: 2, v: 70, vel: 70, plan: [{ cuando: { delante: ['B', 20] }, haz: 'carril', a: 1, avisa: 1.5, suceso: 'vuelve' }] },
          D({ u: -330, carril: 3, v: 120, vel: 120 })],
        textos: { inicio: 'Autovía de tres carriles. A conduce un camión de más de 3.500 kg por el carril central. Delante, el camión C adelanta despacio al camión B.', 'A:espera': 'A alcanza a C. El carril izquierdo está libre, pero un camión no puede usarlo: levanta el pie y espera detrás.', 'C:vuelve': 'C termina de adelantar y vuelve al carril derecho.', 'A:libre': 'Con el central libre, A sigue adelante por él. Cuando acabe de adelantar, volverá al derecho.', fin: 'Con tres carriles o más, los camiones van normalmente por el derecho. Pueden usar el de al lado cuando el tráfico o la vía lo aconsejen, por ejemplo para adelantar. El tercero, nunca.' } },
      { n: 'Mal: se va al carril izquierdo', ok: false, espera: 'D:alcanza', dur: 16,
        actores: [A({ tipo: 'camion', u: -262, carril: 2, v: 88, vel: 88, plan: [{ cuando: { t: 2 }, haz: 'carril', a: 3, avisa: 0.8, cede: false, dur: 4, suceso: 'alTercero' }] }),
          { id: 'B', nombre: 'Camión B', tipo: 'camion', color: GRIS, u: -205, carril: 1, v: 62, vel: 62 }, { id: 'C', nombre: 'Camión C', tipo: 'camion', color: NARANJA, u: -200, carril: 2, v: 70, vel: 70 },
          D({ u: -372, carril: 3, v: 120, vel: 120 })],
        textos: { inicio: 'Autovía de tres carriles. A conduce un camión de más de 3.500 kg por el carril central. Delante, el camión C adelanta despacio al camión B.', 'A:alTercero': 'A no quiere esperar y se pasa al carril izquierdo para adelantar a los dos.', 'D:alcanza': 'D venía por ese carril a 120 y se encuentra un camión a 90: tiene que frenar.', choque: 'D alcanza al camión.', fin: 'Tres camiones en paralelo taponan la autovía. El tercer carril no es para camiones.' } },
    ],
  },
  {
    id: 'CA-10', grupo: 'carriles', corto: 'Motos por el arcén', titulo: 'Atasco en autovía: la moto por el arcén, solo donde está señalizado', via: { clase: 'autovia', carriles: 2, vmax: 120, vista: 110, arcen: 2.5, arcenMotos: { u0: -78 } }, yo: 'A', dur: 20,
    norma: 'RGC art. 36.3 (nuevo desde el 1/10/2026): señal vertical fija y marcas viales; qué señal concreta, pendiente de confirmar', fuente: 'Norma',
    variantes: [
      { n: 'Bien: a 30 y en fila de a uno', ok: true,
        actores: [A({ tipo: 'moto', u: -100, carril: 1, v: 35, vel: 35, plan: [{ cuando: { u: -76 }, haz: 'carril', a: 'arcen', cede: false, avisa: 1.2, dur: 2.5, suceso: 'alArcen' }, { haz: 'vel', v: 28, suceso: 'despacio' }, marca({ u: 15 }, 'sigue')] }),
          ...fila('Q', 1, [-38, -29, -20, -11, -2, 7, 16, 25, 34, 43], { parado: true }), ...fila('R', 2, [-41, -32, -23, -14, -5, 4, 13, 22, 31, 40], { parado: true })],
        textos: { inicio: 'Autovía con los dos carriles parados. A va en moto. La señal y las marcas del suelo indican que en este tramo, con retención, las motos pueden usar el arcén derecho.', 'A:alArcen': 'Tráfico detenido y tramo señalizado: A pone el intermitente y pasa al arcén.', 'A:despacio': 'Por el arcén, a 30 km/h como mucho y en fila de a uno.', 'A:sigue': 'Atento a los coches parados y a quien tenga que ir por el arcén: si hace falta, se le deja el sitio.', fin: 'La moto puede usar el arcén solo si el tramo está señalizado para ello y el tráfico está detenido, sin pasar de 30 km/h.' } },
      { n: 'Mal: por el arcén a 70', ok: false, espera: 'A:exceso', dur: 12,
        actores: [A({ tipo: 'moto', u: -100, carril: 1, v: 50, vel: 50, plan: [{ cuando: { u: -84 }, haz: 'carril', a: 'arcen', cede: false, avisa: 0.4, dur: 2, suceso: 'alArcen' }, { haz: 'vel', v: 70 }] }),
          ...fila('Q', 1, [-38, -29, -20, -11, -2, 7, 34, 43], { parado: true }), ...fila('R', 2, [-41, -32, -23, -14, -5, 4, 13, 22, 31, 40], { parado: true }),
          coche('X', { nombre: 'X', color: NARANJA, carril: 1, u: 16, v: 0, vel: 12, plan: [{ haz: 'para', ya: true, hasta: { cerca: ['A', 48] } }, { haz: 'carril', orilla: 2.5, int: false, cede: false, dur: 2, suceso: 'asoma' }, { cuando: { u: 26 }, haz: 'para', ya: true }] })],
        textos: { inicio: 'Autovía con los dos carriles parados. A va en moto. La señal y las marcas del suelo indican que en este tramo, con retención, las motos pueden usar el arcén derecho.', 'A:alArcen': 'A pasa al arcén… y abre gas.', 'A:exceso': 'Va a 70 km/h entre el guardarraíl y una fila de coches parados.', 'X:asoma': 'Un conductor se asoma al arcén para ver qué pasa.', choque: 'A esa velocidad no hay sitio para frenar: la moto choca con el coche.', fin: 'El límite de 30 km/h está para poder parar si se abre una puerta o alguien se asoma. Por el arcén, despacio.' } },
    ],
  },
];

// ---------- Cambios de carril e incorporaciones ----------
const AUTOVIA = { clase: 'autovia', carriles: 2, vmax: 120, vista: 200 };
const FIN_CARRIL = { ...AUTOVIA, vmax: 100, vista: 170, pierde: { carril: 1, u0: 30, cuna: 60 } };
const quieto = (hasta, x = {}) => ({ haz: 'para', ya: true, hasta, ...x });      // espera parado hasta que se cumpla la condición
const BUS = x => ({ id: 'B', nombre: 'Autobús', tipo: 'bus', color: ROJO, carril: 'bus', u: 0, v: 0, ...x });

const INCORPORACIONES = [
  {
    id: 'I-01', grupo: 'incorporaciones', corto: 'Cambiar de carril', titulo: 'Cambiar de carril: primero mirar, luego avisar y al final moverse', via: { ...AUTOVIA }, yo: 'A', dur: 18,
    norma: 'RGC arts. 74.2, 109.1 y 109.2.a', fuente: 'Norma',
    variantes: [
      { n: 'Bien: deja pasar a B y se cambia', ok: true,
        actores: [A({ u: -190, carril: 1, v: 90, vel: 100, plan: [{ cuando: { t: 1.5 }, haz: 'carril', a: 2, avisa: 1.5, hueco: { det: 2.6 }, suceso: 'cambia' }, marca({ tras: 'A:cambia', mas: 4 }, 'pasado')] }), { id: 'K', nombre: 'Camión', tipo: 'camion', color: GRIS, u: -120, carril: 1, v: 80, vel: 80 }, B({ u: -246, carril: 2, v: 120, vel: 120 })],
        textos: { inicio: 'Autovía. A va por el carril derecho y se acerca a un camión más lento. Quiere pasar al izquierdo.', 'A:cedeCarril': 'Mira el retrovisor interior, el izquierdo y el ángulo muerto: B viene deprisa por ese carril. Espera a que pase.', 'A:cambia': 'Carril libre. Intermitente, otra mirada y se cambia con suavidad.', 'A:pasado': 'Ya en el carril izquierdo, sin haber hecho frenar a nadie. Ahora adelanta al camión.', fin: 'Quien cambia de carril respeta la prioridad del que ya circula por él. El intermitente avisa, no da derecho.' } },
      { n: 'Mal: intermitente y volantazo a la vez', ok: false, espera: 'B:frenazo', dur: 12,
        actores: [A({ u: -190, carril: 1, v: 90, vel: 100, plan: [{ cuando: { t: 1.5 }, haz: 'carril', a: 2, avisa: 0.3, cede: false, dur: 2.2, suceso: 'cambia' }] }), { id: 'K', nombre: 'Camión', tipo: 'camion', color: GRIS, u: -120, carril: 1, v: 80, vel: 80 }, B({ u: -232, carril: 2, v: 120, vel: 120 })],
        textos: { inicio: 'Autovía. A va por el carril derecho y se acerca a un camión más lento. Quiere pasar al izquierdo.', 'A:cambia': 'A pone el intermitente y se cambia a la vez. No ha calculado lo rápido que llega B.', 'B:frenazo': 'B, que venía por su carril bastante más rápido, tiene que frenar a fondo.', choque: 'B le alcanza por detrás.', fin: 'Con 20 o 30 km/h de diferencia, el que viene por el otro carril se te echa encima en pocos segundos. Primero se mira.' } },
    ],
  },
  {
    id: 'I-02', grupo: 'incorporaciones', corto: 'Ángulo muerto', titulo: 'El ángulo muerto: la moto que el espejo no enseña', via: { ...AVENIDA }, yo: 'A', dur: 16,
    norma: 'RGC art. 74.2', fuente: 'Norma',
    variantes: [
      { n: 'Bien: gira la cabeza antes de moverse', ok: true,
        actores: [A({ u: -80, carril: 1, v: 40, vel: 40, plan: [{ cuando: { t: 2 }, haz: 'carril', a: 2, avisa: 1.2, suceso: 'cambia' }] }), D({ u: -34, carril: 1, v: 25, vel: 25 }), { id: 'M', nombre: 'Moto', tipo: 'moto', color: ROJO, u: -93, carril: 2, v: 48, vel: 48 }],
        textos: { inicio: 'Avenida de dos carriles. A alcanza a un coche lento y quiere pasar al carril izquierdo. En el espejo no ve a nadie.', 'A:cedeCarril': 'Antes de moverse gira un instante la cabeza: hay una moto a su lado, justo en el ángulo muerto. Espera.', 'A:cambia': 'La moto ya ha pasado. Ahora sí se cambia.', fin: 'El retrovisor no lo enseña todo. Una mirada por encima del hombro antes de cada cambio de carril.' } },
      { n: 'Mal: se fía solo del espejo', ok: false, espera: 'choque', dur: 10,
        actores: [A({ u: -80, carril: 1, v: 40, vel: 40, plan: [{ cuando: { t: 2 }, haz: 'carril', a: 2, avisa: 0.8, cede: false, dur: 2, suceso: 'cambia' }] }), D({ u: -34, carril: 1, v: 25, vel: 25 }), { id: 'M', nombre: 'Moto', tipo: 'moto', color: ROJO, u: -93, carril: 2, v: 48, vel: 48 }],
        textos: { inicio: 'Avenida de dos carriles. A alcanza a un coche lento y quiere pasar al carril izquierdo. En el espejo no ve a nadie.', 'A:cambia': 'Espejo vacío, intermitente y volante. No ha girado la cabeza.', choque: 'La moto iba a su lado, en el ángulo muerto: golpe lateral.', fin: 'La moto tenía la prioridad: ya circulaba por ese carril. Que no la vieras en el espejo no cambia nada.' } },
    ],
  },
  {
    id: 'I-03', grupo: 'incorporaciones', corto: 'Carril que se acaba', titulo: 'Mi carril se acaba: cedo yo', via: { ...FIN_CARRIL }, yo: 'A', dur: 18,
    norma: 'Flecha de fin de carril M-5.4 (anexo I del RGC) y RGC art. 74.2', fuente: 'Norma',
    variantes: [
      { n: 'Bien: busca hueco con tiempo', ok: true,
        actores: [A({ u: -160, carril: 1, v: 90, vel: 90, plan: [{ cuando: { u: -128 }, haz: 'carril', a: 2, avisa: 1.5, ajusta: true, suceso: 'entra' }, marca({ u: 30 }, 'final')] }), B({ u: -150, carril: 2, v: 90, vel: 90 }), C({ u: -196, carril: 2, v: 90, vel: 90 })],
        textos: { inicio: 'El carril derecho se acaba un poco más adelante: lo avisan la señal y las flechas del suelo. A va por él; B y C, por el que continúa.', 'A:cedeCarril': 'A pone el intermitente con tiempo. B va a su altura y tiene la preferencia: A afloja un poco para entrar detrás.', 'A:entra': 'Hay hueco entre B y C, sin obligar a nadie a frenar: entra.', 'A:final': 'Cuando el carril se acaba, A ya está en el otro.', fin: 'El que tiene que dejar su carril respeta la prioridad de los que van por el carril al que entra.' } },
      { n: 'Mal: apura hasta el final y se cuela', ok: false, espera: 'C:frenazo', dur: 14,
        actores: [A({ u: -160, carril: 1, v: 90, vel: 90, plan: [{ cuando: { u: -40 }, haz: 'vel', v: 60, suceso: 'apura' }, { cuando: { u: 18 }, haz: 'carril', a: 2, cede: false, avisa: 0.3, dur: 2.2, suceso: 'seCuela' }] }), B({ u: -150, carril: 2, v: 90, vel: 90 }), C({ u: -268, carril: 2, v: 90, vel: 90 })],
        textos: { inicio: 'El carril derecho se acaba un poco más adelante: lo avisan la señal y las flechas del suelo. A va por él; B y C, por el que continúa.', 'A:apura': 'A sigue hasta el final sin buscar hueco. Se le acaba el carril y tiene que aflojar.', 'A:seCuela': 'Y en el último metro se mete a la fuerza.', 'C:frenazo': 'C, que tenía la preferencia, frena a fondo para no llevárselo por delante.', choque: 'C le alcanza.', fin: 'Si no hay hueco, se reduce o se para antes del final del carril. Meterse a la fuerza no es una opción.' } },
    ],
  },
  {
    id: 'I-04', grupo: 'incorporaciones', corto: 'Cremallera en retención', titulo: 'Fin de carril con retención: uno de cada carril', via: { ...FIN_CARRIL, vista: 80, pierde: { carril: 1, u0: 20, cuna: 40 } }, yo: 'A', dur: 24,
    norma: 'RGC art. 74.2 y flecha M-5.4. La «cremallera» no figura como obligación en el Reglamento (pendiente de confirmar)', fuente: 'Costumbre',
    variantes: [
      { n: 'Bien: A deja un hueco y entra uno', ok: true,
        actores: [A({ u: -49, carril: 2, v: 15, vel: 15, distancia: 1, plan: [{ cuando: { t: 1.5 }, haz: 'vel', v: 9, suceso: 'dejaHueco' }, { cuando: { tras: 'D:entra', mas: 2 }, haz: 'vel', v: 15, suceso: 'sigue' }] }),
          coche('Q1', { u: -38, carril: 2, v: 15, vel: 15, distancia: 1 }), coche('Q2', { u: -27, carril: 2, v: 15, vel: 15 }), coche('Q3', { u: -60, carril: 2, v: 15, vel: 15, distancia: 1, plan: [{ cuando: { tras: 'D:entra' }, haz: 'vel', v: 6 }, { cuando: { tras: 'F:entra', mas: 2 }, haz: 'vel', v: 15 }] }),
          D({ u: -46.5, carril: 1, v: 15, vel: 15, plan: [{ cuando: { t: 1 }, haz: 'carril', a: 2, avisa: 1.5, suceso: 'entra' }] }),
          coche('F', { nombre: 'F', color: VERDE, u: -58, carril: 1, v: 15, vel: 15, distancia: 1, plan: [{ cuando: { tras: 'D:entra' }, haz: 'vel', v: 8 }, { cuando: { pasa: 'A' }, haz: 'carril', a: 2, avisa: 1.2, suceso: 'entra' }, { haz: 'vel', v: 15 }] })],
        textos: { inicio: 'Retención. El carril derecho se acaba y los dos avanzan muy despacio. A va por el que continúa; a su derecha, D lleva el intermitente puesto.', 'A:dejaHueco': 'La preferencia es de A, que sigue por su carril. Pero no gana nada cerrando el paso: levanta el pie y abre un hueco.', 'D:entra': 'D entra delante de A, sin forzar.', 'A:sigue': 'A sigue. El de detrás hará lo mismo con el siguiente coche.', 'F:entra': 'Uno de cada carril, por turnos: la cola avanza sin frenazos.', fin: 'Dejar entrar no es una obligación escrita: es cortesía y fluidez. Lo que sí es obligatorio es que quien entra no fuerce al que sigue por su carril.' } },
      { n: 'Mal: A cierra el hueco y D se mete', ok: false, espera: 'choque', dur: 11,
        actores: [A({ u: -48, carril: 2, v: 15, vel: 15, distancia: 0.3, hueco0: 1.2 }),
          coche('Q1', { u: -41, carril: 2, v: 15, vel: 15, distancia: 1 }), coche('Q2', { u: -30, carril: 2, v: 15, vel: 15 }), coche('Q3', { u: -59, carril: 2, v: 15, vel: 15, distancia: 1 }),
          D({ u: -46.5, carril: 1, v: 15, vel: 15, plan: [{ cuando: { t: 4 }, haz: 'carril', a: 2, avisa: 0.3, cede: false, dur: 2.5, suceso: 'entra' }] })],
        textos: { inicio: 'Retención. El carril derecho se acaba y los dos avanzan muy despacio. A va por el que continúa, pegado al de delante para que no entre nadie. A su derecha, D busca hueco.', 'D:entra': 'A D se le acaba el carril y se mete a la fuerza; A no afloja «porque tiene preferencia».', choque: 'Roce lateral: chapa, parte y la cola parada del todo.', fin: 'Los dos lo han hecho mal. D tenía que ceder y parar si no había hueco; A podía haberlo evitado con solo levantar el pie.' } },
    ],
  },
  {
    id: 'I-05', grupo: 'incorporaciones', corto: 'Salir del aparcamiento', titulo: 'Salir de un aparcamiento en línea', via: { clase: 'calle', carriles: 1, vista: 60, aparca: { u0: -34, u1: 34 } }, yo: 'A', dur: 20,
    norma: 'RGC arts. 72.1, 72.3 y 109', fuente: 'Norma',
    variantes: [
      { n: 'Bien: intermitente, mira y espera', ok: true,
        actores: [A({ u: 0, carril: 'aparca', v: 0, vel: 25, plan: [quieto({ t: 1.2 }), { haz: 'luces', que: 'izq', suceso: 'avisa' }, quieto({ libre: { carril: 1, det: 28, del: 9 } }), { haz: 'carril', a: 1, cede: false, avisa: 0, suceso: 'sale' }] }),
          coche('P1', { carril: 'aparca', u: -6.6, parado: true }), coche('P2', { carril: 'aparca', u: -13.2, parado: true, color: BLANCO }), coche('P3', { carril: 'aparca', u: 22, parado: true }),
          B({ u: -36, vel: 30, plan: [marca({ delante: ['A', 1] }, 'pasa')] }), ciclo('L', { u: -46, orilla: 0.8, vel: 18 })],
        textos: { inicio: 'Calle de un carril por sentido. A está aparcado en línea y quiere salir. Por detrás llegan un coche y un ciclista.', 'A:avisa': 'Intermitente izquierdo, espejo y una mirada por encima del hombro. El intermitente avisa: no da derecho a salir.', 'B:pasa': 'Deja pasar al coche. Detrás viene el ciclista, que en el espejo casi no se veía: también lo espera.', 'A:sale': 'Ya no viene nadie: sale despacio.', fin: 'Quien se incorpora desde un aparcamiento cede el paso a todos los que ya circulan, también a bicis y motos.' } },
      { n: 'Mal: intermitente y fuera', ok: false, espera: 'choque', dur: 12,
        actores: [A({ u: 0, carril: 'aparca', v: 0, vel: 10, plan: [quieto({ t: 4.6 }), { haz: 'carril', a: 1, cede: false, avisa: 0.3, suceso: 'sale' }] }),
          coche('P1', { carril: 'aparca', u: -6.6, parado: true }), coche('P2', { carril: 'aparca', u: -13.2, parado: true, color: BLANCO }), coche('P3', { carril: 'aparca', u: 22, parado: true }),
          B({ u: -24, vel: 30 }), ciclo('L', { u: -31, orilla: 0.8, vel: 18 })],
        textos: { inicio: 'Calle de un carril por sentido. A está aparcado en línea y quiere salir. Por detrás llegan un coche y un ciclista.', 'A:sale': 'Pasa el coche y A sale detrás de él, con el intermitente recién puesto. No ha vuelto a mirar.', choque: 'Detrás del coche venía un ciclista. No le da tiempo a nada: choca contra el coche que sale.', fin: 'Mirar una vez no basta: detrás de un coche puede venir una bici o una moto. Se mira hasta el momento de salir.' } },
    ],
  },
  {
    id: 'I-06', grupo: 'incorporaciones', corto: 'Autobús en su parada', titulo: 'En ciudad, el autobús que sale de su parada', via: { ...AVENIDA, bus: { u0: -12, u1: 16 } }, yo: 'A', dur: 20,
    norma: 'RGC arts. 73.2 y 73.3', fuente: 'Norma',
    variantes: [
      { n: 'Bien: A se cambia de carril', ok: true,
        actores: [A({ u: -92, carril: 1, v: 45, vel: 45, plan: [{ cuando: { tras: 'B:avisa', mas: 0.8 }, haz: 'carril', a: 2, avisa: 1.2, suceso: 'seAparta' }] }),
          BUS({ vel: 35, plan: [quieto({ t: 1.5 }), { haz: 'luces', que: 'izq', suceso: 'avisa' }, quieto({ tras: 'A:seAparta', mas: 1.8 }), { haz: 'carril', a: 1, cede: false, avisa: 0, dur: 6, suceso: 'sale' }] })],
        textos: { inicio: 'Avenida de dos carriles, en poblado. Un autobús ha recogido viajeros en su parada. A se acerca por el carril derecho.', 'B:avisa': 'El autobús pone el intermitente izquierdo: quiere salir.', 'A:seAparta': 'El carril izquierdo está libre: A se pasa a él para dejarle sitio.', 'B:sale': 'El autobús mira, ve el hueco y sale.', fin: 'En poblado hay que facilitar la salida del autobús de su parada: apartándose si se puede o reduciendo, hasta parar si hace falta.' } },
      { n: 'Bien: no puede apartarse y reduce', ok: true,
        actores: [A({ u: -92, carril: 1, v: 45, vel: 45, plan: [{ cuando: { tras: 'B:avisa', mas: 0.8 }, haz: 'vel', v: 12, suceso: 'reduce' }, { cuando: { tras: 'B:sale', mas: 5 }, haz: 'vel', v: 35, suceso: 'sigue' }] }), C({ u: -88, carril: 2, v: 45, vel: 45 }),
          BUS({ vel: 35, plan: [quieto({ t: 1.5 }), { haz: 'luces', que: 'izq', suceso: 'avisa' }, quieto({ tras: 'A:reduce', mas: 2, pasa: 'C' }), { haz: 'carril', a: 1, cede: false, avisa: 0, dur: 6, suceso: 'sale' }] })],
        textos: { inicio: 'Avenida de dos carriles, en poblado. Un autobús ha recogido viajeros en su parada. A se acerca por el carril derecho, con C a su izquierda.', 'B:avisa': 'El autobús pone el intermitente izquierdo: quiere salir.', 'A:reduce': 'A no puede cambiarse, porque C va a su lado. Entonces levanta el pie y deja sitio delante.', 'B:sale': 'El autobús sale delante de A.', 'A:sigue': 'Y A continúa detrás.', fin: 'Si no puedes apartarte, reduces. Si hace falta, te detienes. El autobús, por su parte, sigue obligado a mirar antes de salir.' } },
      { n: 'Mal: acelera para pasar antes', ok: false, espera: 'A:frenazo', dur: 12,
        actores: [A({ u: -112, carril: 1, v: 45, vel: 45, exceso: true, plan: [{ cuando: { tras: 'B:avisa', mas: 1 }, haz: 'vel', v: 58, suceso: 'acelera' }] }),
          BUS({ vel: 35, plan: [quieto({ t: 1.5 }), { haz: 'luces', que: 'izq', suceso: 'avisa' }, quieto({ t: 3.6 }), { haz: 'carril', a: 1, cede: false, avisa: 0, dur: 6, suceso: 'sale' }] })],
        textos: { inicio: 'Avenida de dos carriles, en poblado. Un autobús ha recogido viajeros en su parada. A se acerca por el carril derecho.', 'B:avisa': 'El autobús pone el intermitente izquierdo: quiere salir.', 'A:acelera': 'A no quiere quedarse detrás de un autobús: acelera para pasar antes de que salga.', 'B:sale': 'El autobús, confiado en que le dejarán, empieza a salir.', 'A:frenazo': 'Frenazo de A, que ya iba por encima del límite.', choque: 'A golpea al autobús.', fin: 'A tenía que facilitar la salida, no disputarla. Y el autobús tampoco debió salir sin asegurarse.' } },
    ],
  },
  {
    id: 'I-07', grupo: 'incorporaciones', corto: 'Volver desde el arcén', titulo: 'Volver a la calzada después de parar en el arcén', via: { ...CONV, vista: 150, arcen: 2.5 }, yo: 'A', dur: 20,
    norma: 'RGC art. 72.1', fuente: 'Norma',
    variantes: [
      { n: 'Bien: espera un hueco de verdad', ok: true,
        actores: [A({ u: -50, carril: 'arcen', v: 0, vel: 90, luz: 'emerg', plan: [quieto({ t: 1.2 }), { haz: 'luces', que: 'izq', suceso: 'avisa' }, quieto({ libre: { carril: 1, det: 150, del: 25 } }), { haz: 'carril', a: 1, cede: false, avisa: 0, suceso: 'sale' }] }), C({ u: -150, vel: 90, plan: [marca({ delante: ['A', 1] }, 'pasa')] }), B({ u: -215, vel: 90 })],
        textos: { inicio: 'Carretera a 90. A ha tenido que parar en el arcén por una emergencia y ahora quiere volver a la calzada. Vienen C y B.', 'A:avisa': 'Quita las luces de emergencia, pone el intermitente izquierdo y mira atrás.', 'C:pasa': 'Vienen a 90: en lo que A tarda en arrancar recorren muchos metros. Deja pasar a los dos.', 'A:sale': 'Ahora no viene nadie en mucho trecho: sale y acelera con decisión.', fin: 'Quien se incorpora desde parado cede el paso, contando con la velocidad a la que vienen los demás.' } },
      { n: 'Mal: sale despacio delante de B', ok: false, espera: 'B:frenazo', dur: 12,
        actores: [A({ u: -50, carril: 'arcen', v: 0, vel: 90, luz: 'emerg', plan: [quieto({ t: 1.2 }), { haz: 'luces', que: 'izq', suceso: 'avisa' }, quieto({ pasa: 'C' }), { haz: 'carril', a: 1, cede: false, avisa: 0, suceso: 'sale' }] }), C({ u: -150, vel: 90 }), B({ u: -232, vel: 90 })],
        textos: { inicio: 'Carretera a 90. A ha tenido que parar en el arcén por una emergencia y ahora quiere volver a la calzada. Vienen C y B.', 'A:avisa': 'Quita las luces de emergencia y pone el intermitente izquierdo.', 'A:sale': 'Pasa C y A sale detrás. B «está lejos».', 'B:frenazo': 'B venía a 90 y A sale casi parado: frenazo.', choque: 'B le alcanza.', fin: 'Desde parado se tarda en coger velocidad. Un coche a 90 que parece lejos llega en dos o tres segundos.' } },
    ],
  },
  {
    id: 'I-08', grupo: 'incorporaciones', corto: 'Autobús en carretera', titulo: 'En carretera, el autobús que sale de su parada', via: { ...CONV, vista: 150, vmax: 80, bus: { u0: -14, u1: 14 } }, yo: 'A', dur: 22,
    norma: 'RGC arts. 73.1 y 72.1', fuente: 'Norma',
    variantes: [
      { n: 'Bien: puede, y levanta el pie', ok: true,
        actores: [A({ u: -170, v: 80, vel: 80, plan: [{ cuando: { tras: 'B:avisa', mas: 0.8 }, haz: 'vel', v: 40, suceso: 'afloja' }, { cuando: { tras: 'B:sale', mas: 7 }, haz: 'vel', v: 60, suceso: 'sigue' }] }),
          BUS({ vel: 60, plan: [quieto({ t: 1.5 }), { haz: 'luces', que: 'izq', suceso: 'avisa' }, quieto({ tras: 'A:afloja', mas: 1.5 }), { haz: 'carril', a: 1, cede: false, avisa: 0, suceso: 'sale' }] })],
        textos: { inicio: 'Carretera, fuera de poblado. Un autobús está en su parada y quiere salir. A viene lejos todavía y no lleva a nadie detrás.', 'B:avisa': 'El autobús pone el intermitente y espera un hueco: aquí es él quien cede.', 'A:afloja': 'A puede ayudar sin riesgo: levanta el pie con tiempo para dejarle salir.', 'B:sale': 'El autobús aprovecha el hueco y sale.', 'A:sigue': 'A continúa detrás.', fin: 'Fuera de poblado se facilita la salida del autobús en la medida de lo posible. No hay obligación de detenerse.' } },
      { n: 'Bien: no puede, y pasa primero', ok: true, cola: 1,
        actores: [A({ u: -105, v: 80, vel: 80, plan: [marca({ tras: 'B:avisa', mas: 0.8 }, 'sigue')] }), { id: 'K', nombre: 'Camión', tipo: 'camion', color: GRIS, u: -150, v: 78, vel: 78 },
          BUS({ vel: 60, plan: [quieto({ t: 1.5 }), { haz: 'luces', que: 'izq', suceso: 'avisa' }, quieto({ libre: { carril: 1, det: 130, del: 20 } }), { haz: 'carril', a: 1, cede: false, avisa: 0, suceso: 'sale' }] })],
        textos: { inicio: 'Carretera, fuera de poblado. Un autobús está en su parada y quiere salir. A ya está cerca y lleva un camión detrás.', 'B:avisa': 'El autobús pone el intermitente y espera un hueco: aquí es él quien cede.', 'A:sigue': 'A no puede frenar sin riesgo, con el camión detrás: sigue a su velocidad.', 'B:sale': 'Pasan los dos y el autobús sale después.', fin: 'En carretera no rige la obligación de apartarse o detenerse que hay en ciudad (art. 73.2): quien se incorpora cede el paso.' } },
      { n: 'Mal: se para en la carretera «como en ciudad»', ok: false, espera: 'K:frenazo', dur: 14,
        actores: [A({ u: -105, v: 80, vel: 80, plan: [{ cuando: { tras: 'B:avisa', mas: 1.3 }, haz: 'frena', dec: 5.5, hasta: 0, suceso: 'frena' }] }), { id: 'K', nombre: 'Camión', tipo: 'camion', color: GRIS, u: -156, v: 78, vel: 78 },
          BUS({ vel: 60, plan: [quieto({ t: 1.5 }), { haz: 'luces', que: 'izq', suceso: 'avisa' }] })],
        textos: { inicio: 'Carretera, fuera de poblado. Un autobús está en su parada y quiere salir. A ya está cerca y lleva un camión detrás.', 'B:avisa': 'El autobús pone el intermitente y espera un hueco.', 'A:frena': 'A cree que tiene que pararse, como en ciudad, y frena fuerte en plena carretera.', 'K:frenazo': 'El camión que venía detrás no se lo esperaba: frenazo.', choque: 'El camión le alcanza.', fin: 'Fuera de poblado se ayuda al autobús solo si se puede sin riesgo. Pararse en seco en una carretera no es ayudar.' } },
    ],
  },
  {
    id: 'I-09', grupo: 'incorporaciones', corto: 'Dos al mismo carril', titulo: 'Dos coches quieren el mismo carril central', via: { ...AUTOVIA, carriles: 3 }, yo: 'A', dur: 18,
    norma: 'RGC art. 74.2 no lo resuelve; arts. 108.1, 109.1, 3.1 y 85.3 (pendiente de confirmar)', fuente: 'Prudencia',
    variantes: [
      { n: 'Bien: ve el intermitente del otro y espera', ok: true,
        actores: [A({ u: -180, carril: 1, v: 100, vel: 100, plan: [{ cuando: { t: 2.6 }, haz: 'carril', a: 2, avisa: 1.5, suceso: 'cambia' }] }), { id: 'K', nombre: 'Camión', tipo: 'camion', color: GRIS, u: -92, carril: 1, v: 85, vel: 85 },
          B({ u: -200, carril: 3, v: 120, vel: 120, plan: [{ cuando: { t: 2 }, haz: 'carril', a: 2, avisa: 1.5, cede: false, suceso: 'vuelve' }] })],
        textos: { inicio: 'Autovía de tres carriles. A, por el derecho, quiere pasar al central para adelantar a un camión. B, por el izquierdo, acaba de adelantar y vuelve al central.', 'A:cedeCarril': 'El carril central está vacío, pero A mira también el del otro lado: B tiene el intermitente derecho puesto y ya se mueve. A espera.', 'A:cambia': 'Cuando B ya está delante, A se cambia.', fin: 'Ninguno iba por el carril central, así que ninguno tenía prioridad. Se mira el carril al que vas y el del otro lado.' } },
      { n: 'Mal: los dos a la vez', ok: false, espera: 'choque', dur: 10,
        actores: [A({ u: -180, carril: 1, v: 100, vel: 100, atento: false, plan: [{ cuando: { t: 2.6 }, haz: 'carril', a: 2, avisa: 0.9, cede: false, dur: 3, suceso: 'cambia' }] }), { id: 'K', nombre: 'Camión', tipo: 'camion', color: GRIS, u: -92, carril: 1, v: 85, vel: 85 },
          B({ u: -196, carril: 3, v: 110, vel: 110, atento: false, plan: [{ cuando: { t: 2 }, haz: 'carril', a: 2, avisa: 1.5, cede: false, dur: 3, suceso: 'vuelve' }] })],
        textos: { inicio: 'Autovía de tres carriles. A, por el derecho, quiere pasar al central para adelantar a un camión. B, por el izquierdo, acaba de adelantar y vuelve al central.', 'A:cambia': 'A solo mira su espejo izquierdo: el central está vacío. B hace lo mismo con el derecho. Se mueven a la vez.', choque: 'Golpe lateral en el carril central.', fin: 'Cada uno miró solo el carril al que iba. Faltó mirar un carril más allá y hacer caso del intermitente del otro.' } },
    ],
  },
  {
    id: 'I-10', grupo: 'incorporaciones', corto: 'Retención: sin cambios', titulo: 'Retención: no se cambia de carril para ganar puestos', via: { ...AUTOVIA, vista: 90 }, yo: 'A', dur: 20,
    norma: 'RGC art. 83.2', fuente: 'Norma',
    variantes: [
      { n: 'Bien: sigue en su carril', ok: true,
        actores: [A({ u: -40, carril: 2, v: 12, vel: 12, distancia: 1, plan: [marca({ pasa: 'R4' }, 'lePasan'), marca({ pasa: 'R5' }, 'tranquilo')] }), ...fila('Q', 2, [14, 3, -8, -19, -30, -51, -62], { v: 12, vel: 12, distancia: 1 }),
          ...fila('R', 1, [40, 24, 8, -56, -72, -88, -104], { v: 25, vel: 25, distancia: 1 })],
        textos: { inicio: 'Retención en autovía. Los dos carriles van llenos y cada uno avanza a su ritmo. Ahora mismo el derecho va algo más rápido que el de A.', 'A:lePasan': 'Los de la derecha pasan a A. No le están adelantando por la derecha: en una retención, avanzar más por un carril no es adelantar.', 'A:tranquilo': 'A se queda en su carril. Dentro de un minuto será el suyo el que avance.', fin: 'En una retención nadie cambia de carril para ganar puestos: solo para salir o para tomar otra dirección.' } },
      { n: 'Mal: se cambia al carril que avanza', ok: false, espera: 'R4:frenazo', dur: 12,
        actores: [A({ u: -40, carril: 2, v: 12, vel: 12, distancia: 1, plan: [{ cuando: { cerca: ['R4', 17] }, haz: 'carril', a: 1, cede: false, avisa: 0.4, dur: 2.5, suceso: 'seCambia' }, { haz: 'vel', v: 25 }] }), ...fila('Q', 2, [14, 3, -8, -19, -30, -51, -62], { v: 12, vel: 12, distancia: 1 }),
          ...fila('R', 1, [40, 24, 8, -58, -74, -90, -106], { v: 25, vel: 25, distancia: 1 })],
        textos: { inicio: 'Retención en autovía. Los dos carriles van llenos y cada uno avanza a su ritmo. Ahora mismo el derecho va algo más rápido que el de A.', 'A:seCambia': 'A ve que el otro carril avanza y se echa a él, casi parado, en el primer hueco.', 'R4:frenazo': 'El que venía por ese carril tiene que frenar en seco, y los de detrás con él.', choque: 'Alcance en la cola.', fin: 'Cambiar al carril que parece más rápido no gana tiempo: provoca frenazos en cadena y toques.' } },
    ],
  },
];

export const ESCENAS_CARRETERA2 = [...ESTRECHOS, ...CARRILES, ...INCORPORACIONES];
export const GRUPOS_CARRETERA2 = [{ id: 'estrechos', nombre: 'Tramos estrechos' }, { id: 'carriles', nombre: 'Carriles y arcén' }, { id: 'incorporaciones', nombre: 'Cambios de carril e incorporaciones' }];

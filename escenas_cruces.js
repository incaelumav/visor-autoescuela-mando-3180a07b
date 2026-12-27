// escenas_cruces.js — las 10 escenas del grupo «Cruces». Los casos salen de Autoescuela\catalogo_1_preferencia.md
// (fichas PRE-001 a PRE-027, cotejadas con el Reglamento General de Circulación vigente desde el 1/10/2026).
// Brazos: 0 este, 1 norte, 2 oeste, 3 sur. gira: 'recto' | 'izq' | 'der'. dLin: metros hasta la línea al empezar.
// Los textos son propios. PENDIENTE DE REVISAR POR UN PROFESOR DE AUTOESCUELA.
const AZUL = 0x2f6fde, ROJO = 0xd6453a, VERDE = 0x3aa655, GRIS = 0x8a8f98, NARANJA = 0xe08a1e, BLANCO = 0xe9e9ee;
const A = (ruta, x = {}) => ({ id: 'A', nombre: 'A (tú)', tipo: 'turismo', color: AZUL, ruta, ...x });
const B = (ruta, x = {}) => ({ id: 'B', nombre: 'B', tipo: 'turismo', color: ROJO, ruta, ...x });
const C = (ruta, x = {}) => ({ id: 'C', nombre: 'C', tipo: 'turismo', color: VERDE, ruta, ...x });
const D = (ruta, x = {}) => ({ id: 'D', nombre: 'D', tipo: 'turismo', color: NARANJA, ruta, ...x });
const SUR = 3, ESTE = 0, NORTE = 1, OESTE = 2;
const CEDA_NS = ['', 'ceda', '', 'ceda'], STOP_NS = ['', 'stop', '', 'stop'];

export const ESCENAS_CRUCES = [
  {
    id: 'C-01', grupo: 'cruces', corto: 'Regla de la derecha', titulo: 'Cruce sin señales: pasa el que viene por la derecha', cruce: { forma: 'cruz', carriles: 1 }, yo: 'A',
    norma: 'RGC art. 57.1', fuente: 'Norma',
    variantes: [
      { n: 'Bien: A cede', ok: true,
        actores: [A({ entra: SUR }, { dLin: 70 }), B({ entra: ESTE }, { dLin: 66 })],
        textos: { inicio: 'Dos calles iguales, sin señales. A llega por abajo y B por su derecha.', 'A:cede': 'A afloja con tiempo: B le viene por la derecha y tiene que dejarle pasar.', 'B:entra': 'B pasa primero.', 'A:entra': 'Con el cruce libre, pasa A.', fin: 'Sin señales, se cede el paso al que se acerca por la derecha.' } },
      { n: 'Mal: A pasa «porque va recto»', ok: false,
        actores: [A({ entra: SUR }, { dLin: 70, cede: false, modera: false, atento: false }), B({ entra: ESTE }, { dLin: 63 })],
        textos: { inicio: 'Dos calles iguales, sin señales. A llega por abajo y B por su derecha.', 'A:seCuela': 'A no afloja: cree que pasa primero porque va recto.', 'B:frenazo': 'B, que tenía preferencia, clava los frenos.', choque: 'Golpe en mitad del cruce. A tenía que ceder.', fin: 'Ir recto o por la calle más ancha no da preferencia.' } },
    ],
  },
  {
    id: 'C-02', grupo: 'cruces', corto: 'Tres coches en cadena', titulo: 'Tres coches sin señales: la cadena de la derecha', cruce: { forma: 'cruz', carriles: 1 }, yo: 'A',
    norma: 'RGC art. 57.1', fuente: 'Norma',
    variantes: [
      { n: 'Bien: C, B y A', ok: true,
        actores: [A({ entra: SUR }, { dLin: 70 }), B({ entra: ESTE }, { dLin: 68 }), C({ entra: NORTE }, { dLin: 66 })],
        textos: { inicio: 'Tres coches llegan casi a la vez. Por la izquierda de la imagen no viene nadie.', 'C:entra': 'C no tiene a nadie a su derecha: pasa primero.', 'B:entra': 'B esperaba a C. Ahora pasa B.', 'A:entra': 'A esperaba a B. Pasa el último.', fin: 'Cada uno mira a su derecha: C, después B, después A.' } },
      { n: 'Mal: B sale a la vez que C', ok: false,
        actores: [A({ entra: SUR }, { dLin: 70 }), B({ entra: ESTE }, { dLin: 68, cede: false, modera: false, atento: false }), C({ entra: NORTE }, { dLin: 60 })],
        textos: { inicio: 'Tres coches llegan casi a la vez. Por la izquierda de la imagen no viene nadie.', 'B:seCuela': 'B mira a A, que le cede, y entra sin mirar a su derecha.', 'C:frenazo': 'C, que venía por la derecha de B, frena a fondo.', choque: 'Golpe. B tenía que ceder a C.', fin: 'Que alguien te ceda no quita que tú tengas que ceder a otro.' } },
    ],
  },
  {
    id: 'C-03', grupo: 'cruces', corto: 'T sin señales', titulo: 'Cruce en T sin señales: la calle que termina también cuenta', cruce: { forma: 'T', falta: NORTE, carriles: 1 }, yo: 'A',
    norma: 'RGC art. 57.1', fuente: 'Norma',
    variantes: [
      { n: 'Bien: A cede', ok: true,
        actores: [A({ entra: OESTE }, { dLin: 70 }), B({ entra: SUR, gira: 'izq' }, { dLin: 64 })],
        textos: { inicio: 'A va por la calle que sigue. B sale de la calle que termina, a la derecha de A, y va a girar a su izquierda.', 'A:cede': 'No hay señales: A cede a B, que le llega por la derecha.', 'B:gira': 'B gira primero.', 'A:entra': 'Después pasa A.', fin: 'La regla de la derecha no distingue entre la calle que sigue y la que termina.' } },
      { n: 'Mal: A no cede', ok: false,
        actores: [A({ entra: OESTE }, { dLin: 70, cede: false, modera: false, atento: false }), B({ entra: SUR, gira: 'izq' }, { dLin: 64 })],
        textos: { inicio: 'A va por la calle que sigue. B sale de la calle que termina, a la derecha de A, y va a girar a su izquierda.', 'A:seCuela': 'A sigue sin aflojar: cree que la calle que termina siempre cede.', 'B:frenazo': 'B frena a fondo.', choque: 'Golpe de costado. Sin señal, A tenía que ceder.', fin: 'Si no hay señal, la calle «larga» no tiene preferencia.' } },
    ],
  },
  {
    id: 'C-04', grupo: 'cruces', corto: 'Giro a la izquierda', titulo: 'Girar a la izquierda con otro que viene de frente', cruce: { forma: 'cruz', carriles: 1 }, yo: 'A',
    norma: 'RGC arts. 74.1 y 75.1', fuente: 'Norma',
    variantes: [
      { n: 'Bien: espera en el centro', ok: true,
        actores: [A({ entra: SUR, gira: 'izq' }, { dLin: 64 }), B({ entra: NORTE }, { dLin: 82 })],
        textos: { inicio: 'A quiere girar a su izquierda. B viene de frente y sigue recto.', 'A:cedeCentro': 'A avanza despacio hacia el centro, pegado al eje y sin pisar el sentido contrario, y deja pasar a B.', 'B:sale': 'B pasa.', 'A:gira': 'Con el sentido contrario libre, A gira.', fin: 'El que gira a la izquierda deja pasar a los que vienen de frente.' } },
      { n: 'Mal: gira por delante', ok: false,
        actores: [A({ entra: SUR, gira: 'izq' }, { dLin: 64, cede: false, atento: false }), B({ entra: NORTE }, { dLin: 67 })],
        textos: { inicio: 'A quiere girar a su izquierda. B viene de frente y sigue recto.', 'A:gira': 'A calcula mal lo que tarda B y gira por delante.', 'B:frenazo': 'B frena a fondo.', choque: 'Golpe. A tenía que esperar a que pasara B.', fin: 'Antes de girar a la izquierda hay que estar seguro de la distancia y la velocidad del que viene.' } },
    ],
  },
  {
    id: 'C-05', grupo: 'cruces', corto: 'Ceda el paso', titulo: 'Ceda el paso: parar solo si viene alguien', cruce: { forma: 'cruz', carriles: 1, senal: CEDA_NS }, yo: 'A',
    norma: 'Señal R-1; RGC arts. 56.5 y 58.1', fuente: 'Norma',
    variantes: [
      { n: 'Bien: viene B y A espera', ok: true,
        actores: [A({ entra: SUR }, { dLin: 70 }), B({ entra: OESTE }, { dLin: 82 })],
        textos: { inicio: 'A llega a un ceda el paso. B viene por la calle preferente.', 'A:cede': 'A reduce poco a poco antes de llegar a la línea: así B ve que le va a ceder.', 'B:sale': 'B pasa sin tener que tocar el freno.', 'A:entra': 'A sale cuando no estorba a nadie.', fin: 'En el ceda se deja pasar a los de la otra calle, vengan por el lado que vengan.' } },
      { n: 'Bien: no viene nadie', ok: true,
        actores: [A({ entra: SUR }, { dLin: 70 })],
        textos: { inicio: 'A llega a un ceda el paso. Por la calle preferente no viene nadie.', 'A:entra': 'A llega despacio, mira a los dos lados y pasa sin detenerse.', fin: 'El ceda el paso no obliga a parar si no hay a quién ceder.' } },
      { n: 'Mal: «me daba tiempo»', ok: false,
        actores: [A({ entra: SUR }, { dLin: 70, cede: false }), B({ entra: OESTE }, { dLin: 82 })],
        textos: { inicio: 'A llega a un ceda el paso. B viene por la calle preferente.', 'A:seCuela': 'A ve venir a B y entra igualmente.', 'B:frenazo': 'B tiene que frenar a fondo para no llevárselo por delante.', fin: 'Obligar al otro a frenar o a desviarse ya es no ceder, aunque no lleguen a tocarse.' } },
    ],
  },
  {
    id: 'C-06', grupo: 'cruces', corto: 'Stop', titulo: 'Stop: parar siempre', cruce: { forma: 'cruz', carriles: 1, senal: STOP_NS }, yo: 'A',
    norma: 'Señal R-2; RGC art. 56.5', fuente: 'Norma',
    variantes: [
      { n: 'Bien: para y espera', ok: true,
        actores: [A({ entra: SUR }, { dLin: 62 }), B({ entra: OESTE }, { dLin: 105 }), C({ entra: ESTE }, { dLin: 120 })],
        textos: { inicio: 'A llega a un stop. Por la calle preferente vienen B y C, uno por cada lado.', 'A:para': 'A se detiene del todo ante la línea.', 'B:sale': 'Pasa B.', 'C:sale': 'Pasa C.', 'A:entra': 'Con los dos lados libres, A sale.', fin: 'En el stop se para siempre, venga alguien o no, y se cede a los dos lados.' } },
      { n: 'Bien: no viene nadie y para igual', ok: true,
        actores: [A({ entra: SUR }, { dLin: 62 })],
        textos: { inicio: 'A llega a un stop. No viene nadie.', 'A:para': 'A se detiene del todo ante la línea, aunque la calle esté vacía.', 'A:entra': 'Mira a los dos lados y sale.', fin: 'El stop obliga a detenerse aunque no venga nadie.' } },
      { n: 'Mal: lo pasa rodando', ok: false,
        actores: [A({ entra: SUR }, { dLin: 62, stop: false, cede: false, atento: false }), B({ entra: OESTE }, { dLin: 57 }), C({ entra: ESTE }, { dLin: 120 })],
        textos: { inicio: 'A llega a un stop. Por la calle preferente vienen B y C, uno por cada lado.', 'A:saltaStop': 'A afloja, pero no se detiene: pasa el stop como si fuera un ceda.', 'B:frenazo': 'B frena a fondo.', choque: 'Golpe de costado. A tenía que parar y ceder.', fin: 'Pasar un stop rodando es infracción aunque la calle esté vacía.' } },
    ],
  },
  {
    id: 'C-07', grupo: 'cruces', corto: 'Ceda en T', titulo: 'Ceda el paso girando a la izquierda: dos sentidos que vigilar', cruce: { forma: 'T', falta: NORTE, carriles: 1, senal: ['', '', '', 'ceda'] }, yo: 'A', dur: 50,
    norma: 'Señal R-1; RGC art. 56.5', fuente: 'Norma',
    variantes: [
      { n: 'Bien: espera a los dos', ok: true,
        actores: [A({ entra: SUR, gira: 'izq' }, { dLin: 60 }), B({ entra: OESTE }, { dLin: 72 }),
          { id: 'K', nombre: 'Camión', tipo: 'camion', color: BLANCO, ruta: { entra: ESTE }, dLin: 96, vel: { llega: 38, cruza: 38, sale: 38 } }],
        textos: { inicio: 'A llega a un ceda el paso y quiere girar a su izquierda. B viene por su izquierda y un camión por su derecha.', 'A:cede': 'A afloja para detenerse: tiene que cruzar un sentido y meterse en el otro.', 'B:sale': 'Pasa B. Todavía viene el camión por el otro lado.', 'K:sale': 'Pasa el camión.', 'A:gira': 'Con los dos sentidos libres a la vez, A gira.', fin: 'Para girar a la izquierda desde un ceda tienen que estar libres los dos sentidos.' } },
      { n: 'Mal: mira solo a un lado', ok: false,
        actores: [A({ entra: SUR, gira: 'izq' }, { dLin: 60, soloMira: 'izq', atento: false }), B({ entra: OESTE }, { dLin: 72 }),
          { id: 'K', nombre: 'Camión', tipo: 'camion', color: BLANCO, ruta: { entra: ESTE }, dLin: 96, vel: { llega: 38, cruza: 38, sale: 38 } }],
        textos: { inicio: 'A llega a un ceda el paso y quiere girar a su izquierda. B viene por su izquierda y un camión por su derecha.', 'A:cede': 'A afloja y mira a su izquierda: viene B.', 'A:gira': 'Pasado B, A ve libre su izquierda y sale. No ha mirado a la derecha.', 'K:frenazo': 'El camión frena a fondo.', choque: 'Golpe. A tenía que ceder también al camión.', fin: 'Se cede a los que vienen por la calle preferente por cualquiera de los dos lados.' } },
    ],
  },
  {
    id: 'C-08', grupo: 'cruces', corto: 'Cola en un stop', titulo: 'Cola en un stop: cada uno hace su parada', cruce: { forma: 'T', falta: NORTE, carriles: 1, senal: ['', '', '', 'stop'] }, yo: 'B', dur: 50,
    norma: 'Señal R-2; RGC art. 132.1', fuente: 'Norma',
    variantes: [
      { n: 'Bien: B también para en la línea', ok: true,
        actores: [A({ entra: SUR, gira: 'der' }, { nombre: 'A', dLin: 54 }), B({ entra: SUR, gira: 'izq' }, { nombre: 'B (tú)', dLin: 62 }), D({ entra: ESTE }, { dLin: 170 })],
        textos: { inicio: 'Dos coches llegan seguidos a un stop: A delante y B detrás. Por la calle preferente viene D.', 'A:para': 'A se detiene en la línea.', 'A:entra': 'A sale.', 'B:stop': 'B avanza hasta la línea y hace su propia parada.', 'D:sale': 'Pasa D.', 'B:entra': 'Con la calle libre, sale B.', fin: 'Haber parado en la cola no vale: el stop se hace en la línea, cada uno el suyo.' } },
      { n: 'Mal: B sale pegado a A', ok: false,
        actores: [A({ entra: SUR, gira: 'der' }, { nombre: 'A', dLin: 54 }), B({ entra: SUR, gira: 'izq' }, { nombre: 'B (tú)', dLin: 62, stop: false, cede: false }), D({ entra: ESTE }, { dLin: 170 })],
        textos: { inicio: 'Dos coches llegan seguidos a un stop: A delante y B detrás. Por la calle preferente viene D.', 'A:para': 'A se detiene en la línea.', 'A:entra': 'A sale.', 'B:saltaStop': 'B sale detrás de A sin parar en la línea: «ya paré en la cola».', 'D:frenazo': 'D, que venía por la calle preferente, frena a fondo para no llevárselo por delante. B tenía que parar en la línea y cederle.', fin: 'Cada conductor tiene que detenerse en la línea y mirar por sí mismo.' } },
    ],
  },
  {
    id: 'C-09', grupo: 'cruces', corto: 'Semáforo en ámbar', titulo: 'Ámbar fijo: parar, salvo que ya no se pueda', yo: 'A',
    cruce: { forma: 'cruz', carriles: 1, pasos: true, semaforo: { ciclo: [{ dur: 14, verde: [NORTE, SUR] }, { dur: 26, verde: [ESTE, OESTE] }], ambar: 3, despeje: 2, t0: 5.5 } },
    norma: 'RGC anexo I, 4.2.c; art. 54.1', fuente: 'Norma',
    variantes: [
      { n: 'Bien: frena y para', ok: true, finCon: 'C',
        actores: [A({ entra: SUR }, { dLin: 78, vel: { llega: 45 } }), B({ entra: SUR }, { dLin: 96, vel: { llega: 45 } }), C({ entra: ESTE }, { dLin: 2.6, v0: 0 })],
        textos: { inicio: 'A se acerca a un semáforo en verde. B va detrás. C espera en rojo en la otra calle.', 'sem:ambar3': 'Se enciende el ámbar. A todavía puede parar con normalidad.', 'A:para': 'A se detiene antes de la línea. B, que guardaba distancia, para detrás.', 'C:entra': 'Con su verde, sale C.', fin: 'El ámbar fijo obliga a detenerse igual que el rojo, salvo que ya no se pueda parar con seguridad.' } },
      { n: 'Bien: ya no puede parar', ok: true, finCon: 'C',
        actores: [A({ entra: SUR }, { dLin: 48, vel: { llega: 45 } }), C({ entra: ESTE }, { dLin: 2.6, v0: 0 })],
        textos: { inicio: 'A está muy cerca del semáforo, en verde. C espera en rojo en la otra calle.', 'sem:ambar3': 'Se enciende el ámbar con A casi encima de la línea: frenar ahora sería un frenazo.', 'A:pasaAmbar': 'A pasa en ámbar.', 'C:entra': 'Con su verde, sale C. El cruce ya está libre.', fin: 'Si al encenderse el ámbar ya no se puede parar con seguridad, se pasa.' } },
      { n: 'Mal: acelera con el ámbar', ok: false,
        actores: [A({ entra: SUR }, { dLin: 152, vel: { llega: 45 }, pasaAmbar: 60, atento: false }), C({ entra: ESTE }, { dLin: 66, vel: { llega: 40 } })],
        textos: { inicio: 'A se acerca a un semáforo en verde. C llega por la otra calle, en rojo.', 'sem:ambar3': 'Se enciende el ámbar. A está lejos y puede parar de sobra, pero acelera.', 'A:pasaRojo': 'A entra en el cruce con el semáforo ya en rojo.', 'C:frenazo': 'C, que entraba con su verde recién puesto, tiene que frenar a fondo.', fin: 'Acelerar al ver el ámbar acaba en pasar en rojo, cuando los de la otra calle ya salen.' } },
    ],
  },
  {
    id: 'C-10', grupo: 'cruces', corto: 'Girar con verde', titulo: 'Verde para los dos sentidos y giro a la izquierda', yo: 'A',
    cruce: { forma: 'cruz', carriles: 1, semaforo: { ciclo: [{ dur: 40, verde: [NORTE, SUR] }, { dur: 30, verde: [ESTE, OESTE] }], ambar: 3, despeje: 2, t0: 2 } },
    norma: 'RGC arts. 74.1 y 59.2', fuente: 'Norma',
    variantes: [
      { n: 'Bien: espera en el centro', ok: true,
        actores: [A({ entra: SUR, gira: 'izq' }, { dLin: 44 }), B({ entra: NORTE }, { dLin: 64 }), C({ entra: NORTE }, { dLin: 84 })],
        textos: { inicio: 'El semáforo está en verde para A y también para los que vienen de frente. A quiere girar a su izquierda.', 'A:cedeCentro': 'A entra con su verde, avanza hasta el centro y espera: el verde no le da paso sobre los que vienen de frente.', 'C:sale': 'Pasan B y C.', 'A:gira': 'A gira cuando el sentido contrario queda libre.', fin: 'Con verde para los dos sentidos, el que gira a la izquierda sigue cediendo.' } },
      { n: 'Mal: «tengo verde»', ok: false,
        actores: [A({ entra: SUR, gira: 'izq' }, { dLin: 44, cede: false, atento: false }), B({ entra: NORTE }, { dLin: 50 }), C({ entra: NORTE }, { dLin: 72 })],
        textos: { inicio: 'El semáforo está en verde para A y también para los que vienen de frente. A quiere girar a su izquierda.', 'A:gira': 'A gira sin esperar: cree que el verde le da paso sobre todos.', 'B:frenazo': 'B, que también tiene verde, frena a fondo.', choque: 'Golpe. A tenía que dejar pasar a B.', fin: 'El verde permite pasar, pero no quita la obligación de ceder al girar a la izquierda.' } },
    ],
  },
];

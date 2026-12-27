// escenas_cruces.js — las 20 escenas de cruces de dos calles, en dos grupos de diez:
//   · «Cruces sin señales» (grupo 'cruces', C-01 a C-10): la regla de la derecha y sus excepciones;
//   · «Stop, ceda y semáforos» (grupo 'senales', S-01 a S-10): qué manda y cómo se hace cada señal.
// Los casos salen de Autoescuela\catalogo_1_preferencia.md (fichas PRE-001 a PRE-031, cotejadas con el Reglamento General
// de Circulación vigente desde el 1/10/2026). Cada escena cita su artículo tal como está en esas fichas.
// Brazos: 0 este, 1 norte, 2 oeste, 3 sur. gira: 'recto' | 'izq' | 'der'. dLin: metros hasta la línea al empezar.
// Los textos son propios. ES UN PROTOTIPO PENDIENTE DE REVISAR POR UN PROFESOR DE AUTOESCUELA: donde la norma no resuelve
// el caso o la ficha lo da como interpretación, el texto de la escena lo dice («pendiente de confirmar»).
const AZUL = 0x2f6fde, ROJO = 0xd6453a, VERDE = 0x3aa655, GRIS = 0x8a8f98, NARANJA = 0xe08a1e, BLANCO = 0xe9e9ee;
const A = (ruta, x = {}) => ({ id: 'A', nombre: 'A (tú)', tipo: 'turismo', color: AZUL, ruta, ...x });
const B = (ruta, x = {}) => ({ id: 'B', nombre: 'B', tipo: 'turismo', color: ROJO, ruta, ...x });
const C = (ruta, x = {}) => ({ id: 'C', nombre: 'C', tipo: 'turismo', color: VERDE, ruta, ...x });
const D = (ruta, x = {}) => ({ id: 'D', nombre: 'D', tipo: 'turismo', color: NARANJA, ruta, ...x });
const SUR = 3, ESTE = 0, NORTE = 1, OESTE = 2;
const CEDA_NS = ['', 'ceda', '', 'ceda'], STOP_NS = ['', 'stop', '', 'stop'];
// vehículo aparcado: no se mueve (brazo, metros al centro del cruce, 'llega' | 'sale' = en qué mitad de la calle; siempre en el carril de la derecha)
const aparcado = (id, tipo, color, brazo, a, sentido, nombre) => ({ id, nombre: nombre || (tipo === 'furgo' ? 'Furgoneta aparcada' : 'Coche aparcado'), tipo, color, ruta: { fijo: { brazo, a, sentido } } });

export const GRUPOS_CRUCES = [{ id: 'cruces', nombre: 'Cruces sin señales' }, { id: 'senales', nombre: 'Stop, ceda y semáforos' }];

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
    id: 'C-05', grupo: 'cruces', corto: 'Cuatro a la vez', titulo: 'Cuatro coches a la vez: nadie tiene preferencia', cruce: { forma: 'cruz', carriles: 1 }, yo: 'A',
    norma: 'RGC arts. 57.1 y 58.1 (la norma no resuelve este empate)', fuente: 'Norma y práctica habitual',
    variantes: [
      { n: 'Bien: uno cede con un gesto', ok: true,
        actores: [A({ entra: SUR }, { dLin: 62, deja: ['D'] }), B({ entra: ESTE }, { dLin: 63 }), C({ entra: NORTE }, { dLin: 64 }), D({ entra: OESTE }, { dLin: 65, paraEn: [{ dLin: 2.55, hasta: 9.5 }] })],
        textos: { inicio: 'Cuatro coches llegan a la vez, uno por cada calle. No hay señales.', 'A:para': 'Cada uno tiene a otro a su derecha: los cuatro tienen que ceder y nadie puede salir. La norma no dice quién pasa primero.', 'D:entra': 'A renuncia con un gesto claro y deja pasar a D, el de su izquierda. D ya no espera a nadie.', 'C:entra': 'C esperaba a D. Ahora pasa C.', 'B:entra': 'Después, B.', 'A:entra': 'Y por último A, que fue quien cedió.', fin: 'Con cuatro a la vez, uno renuncia con un gesto claro y vuelve a valer la regla de la derecha. Es la práctica habitual, no está escrito (pendiente de confirmar).' } },
      { n: 'Mal: dos salen a la vez', ok: false,
        actores: [A({ entra: SUR }, { dLin: 62, deja: ['D'] }), B({ entra: ESTE }, { dLin: 63 }), C({ entra: NORTE }, { dLin: 64, cede: false, atento: false, paraEn: [{ dLin: 2.55, hasta: 9.5 }] }), D({ entra: OESTE }, { dLin: 65, atento: false, paraEn: [{ dLin: 2.55, hasta: 9.5 }] })],
        textos: { inicio: 'Cuatro coches llegan a la vez, uno por cada calle. No hay señales.', 'A:para': 'Los cuatro tienen a otro a su derecha y se quedan parados. La norma no dice quién pasa primero.', 'D:entra': 'A deja pasar a D con un gesto. Pero C, sin mirar a su derecha, arranca a la vez.', choque: 'Golpe a poca velocidad en el centro. C tenía a D a su derecha.', fin: 'Antes de arrancar hay que estar seguro de quién sale: un gesto claro y esperar a verlo.' } },
    ],
  },
  {
    id: 'C-06', grupo: 'cruces', corto: 'Salir de la T', titulo: 'Salir de la calle que termina, sin señales', cruce: { forma: 'T', falta: NORTE, carriles: 1 }, yo: 'A',
    norma: 'RGC art. 57.1', fuente: 'Norma',
    variantes: [
      { n: 'Bien: cede solo a su derecha', ok: true,
        actores: [A({ entra: SUR, gira: 'izq' }, { dLin: 58 }), B({ entra: ESTE }, { dLin: 62 }), C({ entra: OESTE }, { dLin: 74 })],
        textos: { inicio: 'A sale de la calle que termina y va a girar a su izquierda. B le llega por la derecha y C por la izquierda.', 'A:cede': 'A cede a B, que viene por su derecha.', 'C:cede': 'C va por la calle que sigue, pero tiene a A a su derecha: es C quien cede.', 'B:sale': 'Pasa B.', 'A:gira': 'Ahora gira A, por delante de C.', 'C:entra': 'Y por último pasa C.', fin: 'Sin señales, el que sale de la calle que termina solo cede al que le viene por la derecha.' } },
      { n: 'Mal: mira solo a la izquierda', ok: false,
        actores: [A({ entra: SUR, gira: 'izq' }, { dLin: 58, soloMira: 'izq', atento: false }), B({ entra: ESTE }, { dLin: 55 }), C({ entra: OESTE }, { dLin: 74 })],
        textos: { inicio: 'A sale de la calle que termina y va a girar a su izquierda. B le llega por la derecha y C por la izquierda.', 'C:cede': 'C afloja para ceder. A lo ve y da por hecho que puede salir.', 'B:frenazo': 'A sale sin haber mirado a su derecha. B, que viene por ahí, frena a fondo.', choque: 'Golpe. A tenía que ceder a B.', fin: 'Que te cedan por un lado no quita mirar al otro: manda quien viene por tu derecha.' } },
    ],
  },
  {
    id: 'C-07', grupo: 'cruces', corto: 'Asfalto contra tierra', titulo: 'Carretera asfaltada y camino de tierra', cruce: { forma: 'T', falta: NORTE, carriles: 1, tierra: [SUR] }, yo: 'A',
    norma: 'RGC art. 57.1.a', fuente: 'Norma',
    variantes: [
      { n: 'Bien: el tractor espera', ok: true,
        actores: [A({ entra: OESTE }, { dLin: 76, vel: { llega: 50, cruza: 40, sale: 50 } }),
          { id: 'T', nombre: 'Tractor', tipo: 'tractor', color: VERDE, ruta: { entra: SUR, gira: 'izq' }, dLin: 34, vel: { llega: 20, linea: 8, giro: 9, sale: 22 } }],
        textos: { inicio: 'A va por la carretera asfaltada. Por su derecha sale un tractor de un camino de tierra. No hay señales.', 'T:cede': 'El tractor afloja: viene de un camino sin asfaltar y aquí no vale la regla de la derecha.', 'A:sale': 'Pasa A, que aun así llega con el pie levantado.', 'T:gira': 'Con la carretera libre, sale el tractor.', fin: 'El que va por asfalto tiene preferencia sobre el que sale de un camino de tierra, venga por el lado que venga.' } },
      { n: 'Mal: «vengo por la derecha»', ok: false,
        actores: [A({ entra: OESTE }, { dLin: 76, vel: { llega: 50, cruza: 40, sale: 50 } }),
          { id: 'T', nombre: 'Tractor', tipo: 'tractor', color: VERDE, ruta: { entra: SUR, gira: 'izq' }, dLin: 22, cede: false, modera: false, atento: false, vel: { llega: 15, linea: 8, giro: 9, sale: 22 } }],
        textos: { inicio: 'A va por la carretera asfaltada. Por su derecha sale un tractor de un camino de tierra. No hay señales.', 'T:seCuela': 'El tractor sale sin esperar: cree que tiene preferencia por venir por la derecha.', choque: 'A no tiene tiempo ni de frenar: golpe contra un vehículo lento y pesado. El tractor tenía que ceder.', fin: 'La regla de la derecha no vale para quien sale de un camino de tierra a una vía asfaltada.' } },
    ],
  },
  {
    id: 'C-08', grupo: 'cruces', corto: 'Bici por la derecha', titulo: 'Una bicicleta por la derecha también pasa primero', cruce: { forma: 'cruz', carriles: 1 }, yo: 'A',
    norma: 'RGC arts. 57.1 y 64.2', fuente: 'Norma',
    variantes: [
      { n: 'Bien: A cede a la bici', ok: true,
        actores: [A({ entra: SUR }, { dLin: 70 }),
          { id: 'B', nombre: 'Bici', tipo: 'ciclista', color: ROJO, ruta: { entra: ESTE }, dLin: 33, vel: { llega: 20, linea: 16, cruza: 18, sale: 20 }, modera: false }],
        textos: { inicio: 'Cruce de barrio sin señales. A llega por abajo y, por su derecha, una bicicleta.', 'A:cede': 'A afloja con tiempo: la bicicleta es un vehículo y le viene por la derecha.', 'B:entra': 'Pasa la bicicleta.', 'A:entra': 'Después pasa A.', fin: 'La regla de la derecha vale igual para una bicicleta, un ciclomotor o un patinete.' } },
      { n: 'Mal: «es solo una bici»', ok: false,
        actores: [A({ entra: SUR }, { dLin: 70, cede: false, modera: false, atento: false }),
          { id: 'B', nombre: 'Bici', tipo: 'ciclista', color: ROJO, ruta: { entra: ESTE }, dLin: 32, vel: { llega: 20, linea: 16, cruza: 18, sale: 20 }, modera: false }],
        textos: { inicio: 'Cruce de barrio sin señales. A llega por abajo y, por su derecha, una bicicleta.', 'A:seCuela': 'A no afloja: «es solo una bici».', choque: 'Atropello de costado. A tenía que ceder: la bici venía por su derecha.', fin: 'Quien va en bici no lleva carrocería: un golpe así es mucho más grave.' } },
    ],
  },
  {
    id: 'C-09', grupo: 'cruces', corto: 'Cruce sin visibilidad', titulo: 'Cruce sin señales y sin visibilidad: asomarse despacio', yo: 'A',
    cruce: { forma: 'cruz', carriles: { eo: 2, ns: 1 }, flechas: false },
    norma: 'RGC arts. 46.1.h y 57.1', fuente: 'Norma',
    variantes: [
      { n: 'Bien: llega despacio y se asoma', ok: true,
        actores: [A({ entra: SUR }, { dLin: 52, asoma: 4.6, vel: { linea: 10 } }), B({ entra: ESTE, cEnt: 0 }, { dLin: 78, t0: 4.5, modera: false }),
          aparcado('F', 'furgo', BLANCO, ESTE, 13.5, 'sale'), aparcado('K1', 'turismo', GRIS, ESTE, 20.5, 'sale'), aparcado('K2', 'turismo', NARANJA, OESTE, 15, 'llega'), aparcado('K3', 'turismo', VERDE, ESTE, 17, 'llega')],
        textos: { inicio: 'Cruce sin señales. Los coches aparcados y una furgoneta no dejan ver a A lo que viene por su derecha.', 'A:asoma': 'A llega casi parado y asoma el morro muy despacio, hasta donde ya ve.', 'A:para': 'Viene B por su derecha: A se queda quieto, sin meterse en su carril.', 'B:sale': 'Pasa B.', 'A:sale': 'Con la vista libre, cruza A.', fin: 'Donde no se ve y no se tiene prioridad, se llega tan despacio que se pueda parar en el sitio.' } },
      { n: 'Mal: entra a la velocidad de la calle', ok: false,
        actores: [A({ entra: SUR }, { dLin: 70, cede: false, modera: false, reac: 1 }), B({ entra: ESTE, cEnt: 0 }, { dLin: 76, modera: false }),
          aparcado('F', 'furgo', BLANCO, ESTE, 13.5, 'sale'), aparcado('K1', 'turismo', GRIS, ESTE, 20.5, 'sale'), aparcado('K2', 'turismo', NARANJA, OESTE, 15, 'llega'), aparcado('K3', 'turismo', VERDE, ESTE, 17, 'llega')],
        textos: { inicio: 'Cruce sin señales. Los coches aparcados y una furgoneta no dejan ver a A lo que viene por su derecha.', 'A:seCuela': 'A no ve a nadie y entra a la velocidad que llevaba.', 'A:frenazo': 'Cuando descubre a B ya está encima: frena a fondo.', choque: 'Golpe. B venía por la derecha de A y tenía preferencia.', fin: 'No ver a nadie no es lo mismo que no venga nadie.' } },
    ],
  },
  {
    id: 'C-10', grupo: 'cruces', corto: 'Ceder bien', titulo: 'Ceder bien: frenar a tiempo para que el otro lo vea', cruce: { forma: 'cruz', carriles: 1 }, yo: 'A',
    norma: 'RGC art. 58.1', fuente: 'Norma',
    variantes: [
      { n: 'Bien: reduce poco a poco', ok: true,
        actores: [A({ entra: SUR }, { dLin: 72, vel: { linea: 14 } }), B({ entra: ESTE }, { dLin: 70, modera: false, vel: { cruza: 38 } })],
        textos: { inicio: 'A tiene que ceder a B, que le viene por la derecha. Lo que cambia es cómo lo hace.', 'A:cede': 'A levanta el pie desde lejos y va perdiendo velocidad poco a poco.', 'B:entra': 'B ve que A frena y pasa sin tocar el freno.', 'A:entra': 'Pasa A.', fin: 'Ceder bien es que el otro vea con tiempo que le vas a dejar pasar.' } },
      { n: 'Mal: frena en el último metro', ok: false,
        actores: [A({ entra: SUR }, { dLin: 72, modera: false, frenaTarde: true }), B({ entra: ESTE }, { dLin: 70, modera: false, vel: { cruza: 38 } })],
        textos: { inicio: 'A tiene que ceder a B, que le viene por la derecha. Lo que cambia es cómo lo hace.', 'A:frenazo': 'A llega deprisa y clava el freno en el último metro.', 'B:entra': 'B pasa, pero hasta el final no ha podido saber si A iba a parar.', fin: 'Ha cedido, pero mal: quien cede tiene que mostrarlo reduciendo poco a poco, sin asustar al que tiene preferencia.' } },
    ],
  },
  {
    id: 'S-01', grupo: 'senales', corto: 'Ceda el paso', titulo: 'Ceda el paso: parar solo si viene alguien', cruce: { forma: 'cruz', carriles: 1, senal: CEDA_NS }, yo: 'A',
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
        textos: { inicio: 'A llega a un ceda el paso. B viene por la calle preferente.', 'A:seCuela': 'A ve venir a B y entra igualmente.', 'B:frenazo': 'B tiene que frenar a fondo para no llevárselo por delante.', fin: 'Obligar al otro a frenar o a desviarse de golpe ya es no ceder, aunque no lleguen a tocarse.' } },
    ],
  },
  {
    id: 'S-02', grupo: 'senales', corto: 'Stop', titulo: 'Stop: parar siempre', cruce: { forma: 'cruz', carriles: 1, senal: STOP_NS }, yo: 'A',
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
    id: 'S-03', grupo: 'senales', corto: 'Ceda en T', titulo: 'Ceda el paso girando a la izquierda: dos sentidos que vigilar', cruce: { forma: 'T', falta: NORTE, carriles: 1, senal: ['', '', '', 'ceda'] }, yo: 'A', dur: 50,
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
    id: 'S-04', grupo: 'senales', corto: 'Cola en un stop', titulo: 'Cola en un stop: cada uno hace su parada', cruce: { forma: 'T', falta: NORTE, carriles: 1, senal: ['', '', '', 'stop'] }, yo: 'B', dur: 50,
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
    id: 'S-05', grupo: 'senales', corto: 'Semáforo en ámbar', titulo: 'Ámbar fijo: parar, salvo que ya no se pueda', yo: 'A',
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
    id: 'S-06', grupo: 'senales', corto: 'Girar con verde', titulo: 'Verde para los dos sentidos y giro a la izquierda', yo: 'A',
    cruce: { forma: 'cruz', carriles: 1, semaforo: { ciclo: [{ dur: 40, verde: [NORTE, SUR] }, { dur: 30, verde: [ESTE, OESTE] }], ambar: 3, despeje: 2, t0: 2 } },
    norma: 'RGC arts. 56.3, 74.1 y 59.2; anexo I, 4.2.e', fuente: 'Norma',
    variantes: [
      { n: 'Bien: espera en el centro', ok: true,
        actores: [A({ entra: SUR, gira: 'izq' }, { dLin: 44 }), B({ entra: NORTE }, { dLin: 64 }), C({ entra: NORTE }, { dLin: 84 })],
        textos: { inicio: 'El semáforo está en verde para A y también para los que vienen de frente. A quiere girar a su izquierda.', 'A:cedeCentro': 'A entra con su verde, avanza hasta el centro y espera: el verde no le da paso sobre los que vienen de frente.', 'C:sale': 'Pasan B y C.', 'A:gira': 'A gira cuando el sentido contrario queda libre.', fin: 'Con verde para los dos sentidos, el que gira a la izquierda sigue cediendo.' } },
      { n: 'Mal: «tengo verde»', ok: false,
        actores: [A({ entra: SUR, gira: 'izq' }, { dLin: 44, cede: false, atento: false }), B({ entra: NORTE }, { dLin: 50 }), C({ entra: NORTE }, { dLin: 72 })],
        textos: { inicio: 'El semáforo está en verde para A y también para los que vienen de frente. A quiere girar a su izquierda.', 'A:gira': 'A gira sin esperar: cree que el verde le da paso sobre todos.', 'B:frenazo': 'B, que también tiene verde, frena a fondo.', choque: 'Golpe. A tenía que dejar pasar a B.', fin: 'El verde permite pasar, pero no quita la obligación de ceder al girar a la izquierda.' } },
    ],
  },
  {
    id: 'S-07', grupo: 'senales', corto: 'Ámbar intermitente', titulo: 'Semáforo en ámbar intermitente: vuelve a mandar el stop', yo: 'A',
    cruce: { forma: 'cruz', carriles: 1, senal: STOP_NS, semaforo: { modo: 'intermitente' } },
    norma: 'RGC anexo I, 4.2.d; art. 133.1; señal R-2', fuente: 'Norma',
    variantes: [
      { n: 'Bien: hace el stop', ok: true,
        actores: [A({ entra: SUR }, { dLin: 60 }), B({ entra: ESTE }, { dLin: 96, vel: { cruza: 28 } })],
        textos: { inicio: 'Los semáforos están en ámbar intermitente. En la calle de A hay, además, una señal de stop.', 'A:para': 'A se detiene ante la línea: con el semáforo en intermitente, el stop vuelve a mandar.', 'B:entra': 'B no tiene stop ni ceda: pasa, despacio y atento.', 'A:entra': 'Con la calle libre, sale A.', fin: 'El ámbar intermitente pide extremar la precaución y no quita las señales que obligan a parar.' } },
      { n: 'Mal: «paso con cuidado»', ok: false,
        actores: [A({ entra: SUR }, { dLin: 60, stop: false, cede: false, atento: false }), B({ entra: ESTE }, { dLin: 64, vel: { cruza: 28 } })],
        textos: { inicio: 'Los semáforos están en ámbar intermitente. En la calle de A hay, además, una señal de stop.', 'A:seCuela': 'A cree que el semáforo manda más que el stop y no hace ademán de parar.', choque: 'Pasa la línea sin detenerse y B no puede evitarlo: golpe. A tenía que parar en el stop y ceder.', fin: 'El semáforo solo va por delante del stop cuando funciona en verde, ámbar o rojo. En intermitente, manda la señal.' } },
    ],
  },
  {
    id: 'S-08', grupo: 'senales', corto: 'Stop sin visibilidad', titulo: 'Stop sin visibilidad: la doble parada', yo: 'A', dur: 50,
    cruce: { forma: 'T', falta: NORTE, carriles: { eo: 2, ns: 1 }, senal: ['', '', '', 'stop'], flechas: false },
    norma: 'Señal R-2 y marca M-4.1 (anexo I del RGC); art. 56.5', fuente: 'Norma',
    variantes: [
      { n: 'Bien: para dos veces', ok: true,
        actores: [A({ entra: SUR, gira: 'der', cSal: 0 }, { dLin: 40, asoma: 4.6 }),
          { id: 'M', nombre: 'Moto', tipo: 'moto', color: ROJO, ruta: { entra: OESTE, cEnt: 0 }, dLin: 78, t0: 7.6, vel: { llega: 45, cruza: 45, sale: 45 } },
          aparcado('F', 'furgo', BLANCO, OESTE, 14.5, 'llega'), aparcado('K1', 'turismo', GRIS, OESTE, 21.5, 'llega'), aparcado('K2', 'turismo', VERDE, ESTE, 15, 'sale'), aparcado('K3', 'turismo', NARANJA, ESTE, 21.5, 'sale')],
        textos: { inicio: 'A llega a un stop. Una furgoneta aparcada le tapa la calle por su izquierda.', 'A:stop': 'Primera parada, en la línea. Desde ahí no se ve lo que viene.', 'A:asoma': 'A avanza muy despacio y vuelve a parar donde ya ve, sin meterse en el carril de nadie.', 'M:sale': 'Venía una moto. Pasa.', 'A:sale': 'Con la calle libre, sale A.', fin: 'Si desde la línea del stop no se ve, se para otra vez más adelante, donde sí se vea y sin estorbar a nadie.' } },
      { n: 'Mal: para, no ve y sale', ok: false,
        actores: [A({ entra: SUR, gira: 'der', cSal: 0 }, { dLin: 40, cede: false, atento: false }),
          { id: 'M', nombre: 'Moto', tipo: 'moto', color: ROJO, ruta: { entra: OESTE, cEnt: 0 }, dLin: 78, t0: 3.9, vel: { llega: 45, cruza: 45, sale: 45 } },
          aparcado('F', 'furgo', BLANCO, OESTE, 14.5, 'llega'), aparcado('K1', 'turismo', GRIS, OESTE, 21.5, 'llega'), aparcado('K2', 'turismo', VERDE, ESTE, 15, 'sale'), aparcado('K3', 'turismo', NARANJA, ESTE, 21.5, 'sale')],
        textos: { inicio: 'A llega a un stop. Una furgoneta aparcada le tapa la calle por su izquierda.', 'A:stop': 'A para en la línea. Desde ahí no ve nada.', 'A:entra': 'Como no ve venir a nadie, sale «a ver si hay suerte».', 'M:frenazo': 'Venía una moto, que frena a fondo.', choque: 'Golpe. A tenía que haberse asomado despacio y parar otra vez.', fin: 'Haber parado en la línea no basta si desde ella no se ve.' } },
    ],
  },
  {
    id: 'S-09', grupo: 'senales', corto: 'Cruce atascado', titulo: 'Verde, pero no hay sitio al otro lado', yo: 'A',
    cruce: { forma: 'cruz', carriles: 1, semaforo: { ciclo: [{ dur: 13, verde: [NORTE, SUR] }, { dur: 14, verde: [ESTE, OESTE] }], ambar: 3, despeje: 2 } },
    norma: 'RGC art. 59.1; anexo I, 4.2.e', fuente: 'Norma',
    variantes: [
      { n: 'Bien: espera ante la línea', ok: true,
        actores: [A({ entra: SUR }, { dLin: 30 }), B({ entra: ESTE }, { dLin: 2.6, v0: 0 }),
          { id: 'K1', nombre: 'Cola', tipo: 'turismo', color: GRIS, ruta: { entra: SUR }, dLin: -11.95, v0: 0, paraEn: [{ dLin: -11.95, hasta: 3 }] },
          { id: 'K2', nombre: 'Cola', tipo: 'furgo', color: BLANCO, ruta: { entra: SUR }, dLin: -18.8, v0: 0, paraEn: [{ dLin: -18.8, hasta: 3 }] },
          { id: 'K3', nombre: 'Cola', tipo: 'turismo', color: NARANJA, ruta: { entra: SUR }, dLin: -25.7, v0: 0, paraEn: [{ dLin: -25.7, hasta: 3 }] }],
        textos: { inicio: 'A tiene el semáforo en verde, pero al otro lado del cruce hay una cola parada.', 'A:noEntra': 'A se queda ante la línea aunque tenga verde: al otro lado no cabe su coche entero.', 'A:entra': 'La cola avanza. Ahora sí cabe al otro lado y sigue teniendo verde: A cruza.', 'B:sale': 'Cuando le toca a la otra calle, B pasa sin estorbo.', fin: 'Aunque el semáforo esté en verde, no se entra en un cruce si uno puede quedarse parado dentro.' } },
      { n: 'Mal: entra «porque está verde»', ok: false,
        actores: [A({ entra: SUR }, { dLin: 30, bloquea: true }), B({ entra: ESTE }, { dLin: 2.6, v0: 0 }),
          { id: 'K1', nombre: 'Cola', tipo: 'turismo', color: GRIS, ruta: { entra: SUR }, dLin: -11.95, v0: 0, paraEn: [{ dLin: -11.95, hasta: 15.5 }] },
          { id: 'K2', nombre: 'Cola', tipo: 'furgo', color: BLANCO, ruta: { entra: SUR }, dLin: -18.8, v0: 0, paraEn: [{ dLin: -18.8, hasta: 15.5 }] },
          { id: 'K3', nombre: 'Cola', tipo: 'turismo', color: NARANJA, ruta: { entra: SUR }, dLin: -25.7, v0: 0, paraEn: [{ dLin: -25.7, hasta: 15.5 }] }],
        textos: { inicio: 'A tiene el semáforo en verde, pero al otro lado del cruce hay una cola parada.', 'A:entra': 'A entra «porque está verde», pegado a la cola.', 'A:bloquea': 'La cola no avanza y A se queda parado en mitad del cruce.', 'sem:verde0': 'Se pone verde para la otra calle, pero B no puede pasar: A le cierra el paso.', 'B:sale': 'Hasta que la cola no se mueve, no pasa nadie.', fin: 'Entrar sin sitio para salir bloquea el cruce a todos, también a quien tiene verde.' } },
    ],
  },
  {
    id: 'S-10', grupo: 'senales', corto: 'Dos stops enfrentados', titulo: 'Dos stops enfrentados: uno recto y otro gira a la izquierda', cruce: { forma: 'cruz', carriles: 1, senal: STOP_NS }, yo: 'A', dur: 50,
    norma: 'Señal R-2; RGC arts. 56.5 y 74.1 (interpretación habitual)', fuente: 'Norma e interpretación habitual',
    variantes: [
      { n: 'Bien: el que gira espera', ok: true,
        actores: [A({ entra: SUR, gira: 'izq' }, { dLin: 46 }), B({ entra: NORTE }, { dLin: 62 })],
        textos: { inicio: 'Dos stops, uno frente a otro. A quiere girar a su izquierda; B, enfrente, sigue recto. Por la calle preferente no viene nadie.', 'A:stop': 'A llega antes y hace su stop.', 'B:stop': 'B hace el suyo.', 'A:entra': 'A avanza hasta el centro y espera: va a cortar el camino del que viene de frente.', 'B:sale': 'Pasa B.', 'A:gira': 'Después gira A.', fin: 'Entre dos stops enfrentados la señal no dice quién sale; se aplica la regla del giro a la izquierda. Llegar antes no da preferencia. (Interpretación habitual: pendiente de confirmar.)' } },
      { n: 'Mal: «yo llegué antes»', ok: false,
        actores: [A({ entra: SUR, gira: 'izq' }, { dLin: 46, cede: false, atento: false }), B({ entra: NORTE }, { dLin: 50 })],
        textos: { inicio: 'Dos stops, uno frente a otro. A quiere girar a su izquierda; B, enfrente, sigue recto. Por la calle preferente no viene nadie.', 'A:stop': 'A llega antes y hace su stop.', 'A:gira': 'Como llegó primero, A gira sin esperar a B, que ya ha arrancado.', choque: 'Golpe en el centro. A cortaba el camino del que venía de frente.', fin: 'Haber llegado antes al stop no da preferencia sobre el que viene de frente. (Interpretación habitual: pendiente de confirmar.)' } },
    ],
  },
];

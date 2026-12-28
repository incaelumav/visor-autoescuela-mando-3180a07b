// escenas_estacionar.js — grupo 15 «Parar y estacionar» (ES-01 a ES-10), sobre el motor de cruces y calles (cruces.js).
// Casos: Autoescuela\GRUPOS_de_casos.md (15) y fichas NOR-003 a NOR-012, NOR-026, NOR-086 y PRE-138 / PRE-139 de los catálogos.
// PENDIENTE DE REVISAR POR UN PROFESOR DE AUTOESCUELA. Los textos son propios.
// La calle es la norte-sur, con dos carriles por sentido: por el de la derecha no se circula, es la banda de aparcamiento
// (los coches, a 25 cm del bordillo, que está a 7,5 m del eje: b = 6,35 un turismo y 6,25 una furgoneta). Las plazas, el vado, la parada y el garaje van en «marcas» y los dibuja extras_calle.js.
// Campo propio de las variantes «mal» que no acaban en golpe ni frenazo: muestra: 'id:suceso' = el suceso que enseña la
// consecuencia; atascado: 'id' = ese no consigue salir. Los comprueba prueba_estacionar.mjs; el visor no los usa.
const AZUL = 0x2f6fde, ROJO = 0xd6453a, VERDE = 0x3aa655, GRIS = 0x8a8f98, NARANJA = 0xe08a1e, BLANCO = 0xe9e9ee, MORADO = 0x8a5fc7;
const ESTE = 0, NORTE = 1, SUR = 3;
const A = x => ({ id: 'A', nombre: 'A (tú)', tipo: 'turismo', color: AZUL, ...x });
const B = x => ({ id: 'B', nombre: 'B', tipo: 'turismo', color: ROJO, ...x });
// aparcado en línea, en la banda de la derecha: a = metros al centro del cruce
const enLinea = (id, a, color = GRIS, tipo = 'turismo', sentido = 'llega') => ({ id, nombre: tipo === 'furgo' ? 'Furgoneta aparcada' : 'Coche aparcado', tipo, color, ruta: { fijo: { brazo: SUR, a, b: (sentido === 'sale' ? -1 : 1) * (tipo === 'furgo' ? 6.25 : 6.35), sentido } } });
// aparcado en batería en la acera derecha de la calle sur (perpendicular): se coloca con el marco del brazo este
const enBateria = (id, a, color = GRIS) => ({ id, nombre: 'Coche aparcado', tipo: 'turismo', color, ruta: { fijo: { brazo: ESTE, a: 5.3, b: -a, sentido: 'llega' } } });
const persona = a => ({ id: 'P', nombre: 'Persona', tipo: 'peaton', modelo: 'adulto2', color: NARANJA, ruta: { libre: { brazo: SUR, a, b: 9.3, sentido: 'llega', quedaParado: true, pasos: [{ m: a - 32.5, v: 4.7 }, { m: 22, v: 4.7, suceso: 'pasa' }] } } });
const CALLE = { forma: 'cruz', carriles: { eo: 1, ns: 2 }, flechas: false, senal: ['ceda', '', 'ceda', ''] };

export const GRUPOS_ESTACIONAR = [{ id: 'estacionar', nombre: 'Parar y estacionar' }];

export const ESCENAS_ESTACIONAR = [
  {
    id: 'ES-01', grupo: 'estacionar', corto: 'Aparcar en línea', titulo: 'Aparcar en línea, marcha atrás', yo: 'A', cruce: CALLE,
    marcas: [{ tipo: 'linea', brazo: SUR, cortes: [19.3, 25.6, 33.3, 39.8, 46.2] }],
    norma: 'RGC arts. 92.1, 92.2, 80.2 y 81.1', fuente: 'Norma',
    variantes: [
      { n: 'Bien: en paralelo y dejando sitio', ok: true,
        actores: [A({ v0: 25, ruta: { libre: { brazo: SUR, a: 58, carril: 0, sentido: 'llega', quedaParado: true, pasos: [{ m: 21.5, v: 25 }, { m: 13.75, ab: 3.31, v: 18, int: 'der' }, { m: 4, giro: 46, atras: true, v: 4, int: 'der', mira: true, suceso: 'recula' }, { m: 4, giro: -46, atras: true, v: 4, int: 'der', suceso: 'endereza' }] } } }), enLinea('K1', 22.3), enLinea('K2', 36.6, VERDE), enLinea('K3', 43, NARANJA)],
        textos: { inicio: 'Hay un hueco entre dos coches aparcados. A lo rebasa y se para a la altura del de delante.', 'A:recula': 'Intermitente derecho, nadie detrás: marcha atrás despacio, girando hacia el bordillo.', 'A:endereza': 'Gira al otro lado para meter el morro y quedar recto.', fin: 'Se estaciona en paralelo al borde y de forma que se aproveche bien el sitio. Marcha atrás, despacio y no más de 15 metros.' } },
      { n: 'Mal: marcha atrás de más', ok: false,
        actores: [A({ v0: 25, atento: false, ruta: { libre: { brazo: SUR, a: 58, carril: 0, sentido: 'llega', quedaParado: true, pasos: [{ m: 21.5, v: 25 }, { m: 14, ab: 3.31, v: 18, int: 'der' }, { m: 3, atras: true, v: 6, int: 'der', mira: true, suceso: 'recula' }, { m: 4, giro: 46, atras: true, v: 6, int: 'der' }, { m: 4, giro: -46, atras: true, v: 6, int: 'der' }] } } }), enLinea('K1', 22.3), enLinea('K2', 36.6, VERDE), enLinea('K3', 43, NARANJA)],
        textos: { inicio: 'Hay un hueco entre dos coches aparcados. A lo rebasa para entrar marcha atrás.', 'A:recula': 'Da marcha atrás deprisa y empieza a girar demasiado tarde.', choque: 'Toca al coche de atrás.', fin: 'La marcha atrás se hace despacio y mirando a dónde va la trasera. Si no entra bien, se sale y se repite.' } },
    ],
  },
  {
    id: 'ES-02', grupo: 'estacionar', corto: 'Aparcar en batería', titulo: 'Aparcar en batería: mejor entrar marcha atrás', yo: 'A', cruce: CALLE,
    marcas: [{ tipo: 'bateria', brazo: SUR, cortes: [23.4, 26.2, 29, 31.8, 34.6, 37.4] }],
    norma: 'RGC arts. 92.1, 80.2, 81.1, 81.3 y 72.1; marcas M-7.3 y M-7.4 (entrar marcha atrás: consejo, no obligación)', fuente: 'Norma y consejo',
    variantes: [
      { n: 'Bien: entra marcha atrás', ok: true,
        actores: [A({ v0: 25, ruta: { libre: { brazo: SUR, a: 54, carril: 0, sentido: 'llega', quedaParado: true, pasos: [{ m: 14, v: 25 }, { m: 10, ab: 0.95, v: 15, int: 'der' }, { m: 3, giro: 20, v: 7, int: 'der' }, { m: 6, giro: 70, atras: true, v: 4, int: 'der', mira: true, suceso: 'recula' }, { m: 0.25, atras: true, v: 3 }] } } }), enBateria('K1', 27.6), enBateria('K2', 33.2, VERDE), enBateria('K3', 36, NARANJA), enBateria('K4', 24.8, BLANCO)],
        textos: { inicio: 'Zona de aparcamiento en batería: aquí los coches se dejan perpendiculares a la acera. Queda un hueco.', 'A:recula': 'A lo rebasa, se abre un poco y da marcha atrás despacio hacia el hueco, sin nadie detrás.', 'A:atrasFin': 'Ya está dentro, mirando a la calle.', fin: 'En batería se aparca donde está marcado así. Entrar marcha atrás es un consejo: luego se sale de frente y viendo.' } },
      { n: 'Mal: sale marcha atrás sin ver', ok: false,
        actores: [A({ v0: 0, mira: false, atento: false, ruta: { libre: { brazo: ESTE, a: 5.3, b: -30.4, sentido: 'sale', pasos: [{ m: 0.25, v: 1 }, { m: 5, atras: true, v: 7, hasta: 3, suceso: 'recula' }, { m: 6, giro: 70, atras: true, v: 7 }, { m: 10, v: 15 }] } } }), B({ dLin: 75, reac: 1, ruta: { entra: SUR, cEnt: 0 } }), enBateria('K1', 27.6), enBateria('K2', 33.2, VERDE), enBateria('K3', 36, NARANJA), enBateria('K4', 24.8, BLANCO)],
        textos: { inicio: 'A entró de frente y ahora tiene que salir marcha atrás. Los coches de los lados no le dejan ver la calle.', 'A:recula': 'Sale de un tirón, sin mirar.', choque: 'B pasaba por la calle: golpe.', fin: 'Quien sale cede el paso. Marcha atrás se sale muy despacio, avisando y parando si viene alguien. Si hace falta, que alguien ayude.' } },
    ],
  },
  {
    id: 'ES-03', grupo: 'estacionar', corto: 'Doble fila', titulo: '«Es un minuto»: dejar el coche en doble fila', yo: 'A', cruce: CALLE,
    marcas: [{ tipo: 'linea', brazo: SUR, a0: 16, a1: 61 }],
    norma: 'RGC arts. 94.2.g, 91.2.b y 91.2.h', fuente: 'Norma',
    variantes: [
      { n: 'Bien: busca un hueco libre', ok: true,
        actores: [A({ v0: 30, ruta: { libre: { brazo: SUR, a: 74, carril: 0, sentido: 'llega', quedaParado: true, pasos: [{ m: 28, v: 30 }, { m: 16.5, ab: 6.35, v: 15, int: 'der', suceso: 'aparta' }, { m: 1, v: 5 }] } } }), B({ dLin: 63.5, ruta: { entra: SUR, cEnt: 0 } }), enLinea('K1', 19.5), enLinea('K2', 52, VERDE), enLinea('K3', 58, NARANJA)],
        textos: { inicio: 'A tiene que hacer un recado. Delante de la tienda está todo ocupado, pero un poco más allá hay sitio.', 'A:aparta': 'Avisa y se mete en el hueco libre, junto a la acera.', 'B:entra': 'B pasa sin esquivar a nadie.', fin: 'Unos metros andando y no se molesta a nadie. En doble fila está prohibido estacionar.' } },
      { n: 'Mal: lo deja en doble fila', ok: false, muestra: 'B:para',
        actores: [A({ ruta: { fijo: { brazo: SUR, a: 30, b: 2.6, sentido: 'llega' } } }), B({ dLin: 51, ruta: { entra: SUR, cEnt: 0, lat: [[34, 0], [26, -2.6], [9, -2.6], [2, 0]] }, paraEn: [{ dLin: 35, hastaPase: 'C' }] }), { id: 'C', nombre: 'C', tipo: 'turismo', color: MORADO, dLin: 30, ruta: { entra: NORTE, cEnt: 0 } }, enLinea('K1', 24), enLinea('K2', 30, VERDE), enLinea('K3', 36, NARANJA)],
        textos: { inicio: 'A ha dejado el coche en doble fila y se ha ido a la tienda. El coche verde, junto a la acera, no puede salir.', 'B:para': 'B se encuentra el carril cortado. De frente viene C: tiene que esperar.', 'B:desvia': 'Cuando pasa C, B tiene que rodear el coche por el carril contrario.', fin: 'La doble fila deja encerrado a quien está aparcado y manda a los demás al sentido contrario. Sin conductor, además, es estacionamiento que obstaculiza gravemente.' } },
    ],
  },
  {
    id: 'ES-04', grupo: 'estacionar', corto: 'Junto al paso', titulo: 'Aparcar pegado a un paso de peatones', yo: 'A', cruce: { ...CALLE, pasos: [SUR] },
    marcas: [{ tipo: 'linea', brazo: SUR, a0: 18.8, a1: 32.8 }],
    norma: 'RGC art. 94.1.b y marca M-4.3 (6 m antes del paso; 3 m si la acera está adelantada); arts. 65.1.a y 46.1.b', fuente: 'Norma',
    variantes: [
      { n: 'Bien: deja libres los metros de antes', ok: true,
        actores: [A({ tipo: 'furgo', ruta: { fijo: { brazo: SUR, a: 21.8, b: 6.25, sentido: 'llega' } } }), enLinea('K1', 28.5), B({ dLin: 46.5, ruta: { entra: SUR, cEnt: 0 } }), { id: 'P', nombre: 'Niño', tipo: 'peaton', modelo: 'nino', color: NARANJA, dLin: 5, ruta: { cruza: SUR, lado: 'der', llega: 'frente' } }],
        textos: { inicio: 'A ha aparcado su furgoneta dejando más de 6 metros libres antes del paso de peatones.', 'P:entra': 'B ve al niño con tiempo, porque nada se lo tapa. Afloja y lo deja cruzar.', fin: 'En los 6 metros anteriores al paso no se aparca, para ver a quien cruza. Son 3 si la acera sobresale hasta el carril.' } },
      { n: 'Mal: tapa a quien va a cruzar', ok: false,
        actores: [A({ tipo: 'furgo', ruta: { fijo: { brazo: SUR, a: 15.8, b: 6.25, sentido: 'llega' } } }), enLinea('K1', 28.5), B({ dLin: 41.5, veA: 8, ruta: { entra: SUR, cEnt: 0 } }), { id: 'P', nombre: 'Niño', tipo: 'peaton', modelo: 'nino', color: NARANJA, dLin: 1.6, mira: false, atento: false, ruta: { cruza: SUR, lado: 'der', llega: 'frente' } }],
        textos: { inicio: 'A ha aparcado su furgoneta pegada al paso de peatones. Desde la calle no se ve la acera.', 'P:entra': 'Un niño empieza a cruzar. La furgoneta lo tapa.', choque: 'Atropello: B lo ha visto al asomar.', fin: 'La furgoneta de A no se ha movido, pero tapaba al niño. B también debía llegar al paso más despacio.' } },
    ],
  },
  {
    id: 'ES-05', grupo: 'estacionar', corto: 'En la esquina', titulo: 'Aparcar en la esquina de un cruce', yo: 'A', cruce: CALLE,
    marcas: [{ tipo: 'amarilla', brazo: SUR, continua: true, a0: 8.6, a1: 21 }, { tipo: 'linea', brazo: SUR, a0: 23, a1: 38 }],
    norma: 'RGC arts. 94.1.d y 56.5; LSV art. 40.1.d (la Ley lo prohíbe sin condiciones; el Reglamento en poblado, si dificulta el giro)', fuente: 'Norma, con duda',
    variantes: [
      { n: 'Bien: aparca lejos de la esquina', ok: true,
        actores: [A({ tipo: 'furgo', ruta: { fijo: { brazo: SUR, a: 27, b: 6.25, sentido: 'llega' } } }), enLinea('K1', 34), B({ dLin: 27, ruta: { entra: ESTE } }), { id: 'D', nombre: 'D', tipo: 'turismo', color: VERDE, dLin: 36, ruta: { entra: SUR, cEnt: 0 } }],
        textos: { inicio: 'A ha dejado su furgoneta lejos del cruce. B llega por la otra calle, con ceda el paso.', 'B:cede': 'B mira y ve venir a D. Le cede el paso.', 'B:entra': 'Ha pasado D: ahora entra B.', fin: 'Con la esquina despejada, los que llegan al cruce se ven unos a otros.' } },
      { n: 'Mal: tapa la esquina', ok: false,
        actores: [A({ tipo: 'furgo', ruta: { fijo: { brazo: SUR, a: 9.5, b: 6.25, sentido: 'llega' } } }), enLinea('K1', 34), B({ dLin: 34, ignora: ['D'], ruta: { entra: ESTE } }), { id: 'D', nombre: 'D', tipo: 'turismo', color: VERDE, dLin: 40, reac: 1.2, ruta: { entra: SUR, cEnt: 0 } }],
        textos: { inicio: 'A ha dejado su furgoneta en la misma esquina. B llega por la otra calle, con ceda el paso: solo ve una furgoneta.', choque: 'D venía por detrás de la furgoneta.', fin: 'B debía haberse asomado muy despacio, pero el problema lo ha creado A: en una esquina no se para ni se aparca.' } },
    ],
  },
  {
    id: 'ES-06', grupo: 'estacionar', corto: 'Delante de un vado', titulo: 'Dejar el coche delante de un vado', yo: 'A', cruce: CALLE, dur: 20,
    marcas: [{ tipo: 'vado', brazo: SUR, a: 30, ancho: 3.4 }, { tipo: 'garaje', brazo: SUR, a: 30, abre: [0.4, 3.4] }, { tipo: 'linea', brazo: SUR, a0: 11, a1: 21 }, { tipo: 'linea', brazo: SUR, a0: 38, a1: 48 }],
    norma: 'RGC arts. 94.2.f, 91.2.c y 72.1', fuente: 'Norma',
    variantes: [
      { n: 'Bien: deja libre la salida', ok: true,
        actores: [A({ ruta: { fijo: { brazo: SUR, a: 43, b: 6.35, sentido: 'llega' } } }), enLinea('K1', 16), { id: 'V', nombre: 'Vecino', tipo: 'turismo', color: VERDE, v0: 4, ruta: { libre: { brazo: ESTE, a: 14.5, b: -30, sentido: 'llega', pasos: [{ m: 0.25, v: 1 }, { m: 3.25, v: 5, pausa: 3.3 }, { m: 4.25, v: 6, int: 'der', mira: true, suceso: 'asoma' }, { m: 7.75, giro: -90, v: 9, int: 'der', finMira: true, suceso: 'gira' }, { m: 6, v: 25 }] } } }, B({ dLin: 73.5, ruta: { entra: SUR, cEnt: 0 } })],
        textos: { inicio: 'Hay un garaje con su vado señalizado. A ha aparcado un poco más atrás y lo ha dejado libre.', 'V:para': 'Un vecino va a salir. Espera a que pase B: quien sale cede.', 'V:gira': 'Con la calle libre, sale sin problema.', fin: 'Delante de un vado bien señalizado no se estaciona. Tampoco se para si se estorba a quien entra o sale.' } },
      { n: 'Mal: tapa el vado', ok: false, atascado: 'V',
        actores: [A({ ruta: { fijo: { brazo: SUR, a: 30, b: 6.35, sentido: 'llega' } } }), enLinea('K1', 16), { id: 'V', nombre: 'Vecino', tipo: 'turismo', color: VERDE, v0: 4, ruta: { libre: { brazo: ESTE, a: 14.5, b: -30, sentido: 'llega', pasos: [{ m: 0.25, v: 1 }, { m: 1.25, v: 5, pausa: 3.3 }, { m: 6.25, v: 6, int: 'der', suceso: 'asoma' }, { m: 7.75, giro: -90, v: 9, int: 'der', suceso: 'gira' }, { m: 6, v: 25 }] } } }],
        textos: { inicio: 'Hay un garaje con su vado señalizado. A ha dejado el coche justo delante: «son cinco minutos».', 'V:asoma': 'Un vecino va a salir y se encuentra el coche de A. No puede pasar.', fin: 'El vecino se queda encerrado hasta que A vuelva. Es un estacionamiento prohibido y, además, obstaculiza gravemente.' } },
    ],
  },
  {
    id: 'ES-07', grupo: 'estacionar', corto: 'Parada de autobús', titulo: 'Dejar el coche en la parada del autobús', yo: 'A', cruce: CALLE,
    marcas: [{ tipo: 'bus', brazo: SUR, a0: 27, a1: 41 }],
    norma: 'RGC arts. 94.1.i y 91.2.i', fuente: 'Norma',
    variantes: [
      { n: 'Bien: la parada queda libre', ok: true,
        actores: [A({ ruta: { fijo: { brazo: SUR, a: 62, b: 6.35, sentido: 'llega' } } }), enLinea('K1', 12.5), { id: 'U', nombre: 'Autobús', tipo: 'bus', color: ROJO, v0: 30, ruta: { libre: { brazo: SUR, a: 78, carril: 0, sentido: 'llega', pasos: [{ m: 21, v: 30 }, { m: 18, ab: 5.8, v: 18, int: 'der', suceso: 'arrima' }, { m: 5, v: 7 }, { m: 18, ab: 1.75, v: 18, pausa: 4, mira: true, int: 'izq', finMira: true, suceso: 'sale' }, { m: 6, v: 30 }] } } }, B({ color: VERDE, dLin: 160, ruta: { entra: SUR, cEnt: 0 } })],
        textos: { inicio: 'A ha aparcado antes de la parada del autobús y la ha dejado libre.', 'U:arrima': 'El autobús se arrima a la acera. Los viajeros suben y bajan desde ella.', 'U:sale': 'Avisa y sale otra vez a la calle.', fin: 'En la parada del autobús no se para, ni un momento.' } },
      { n: 'Mal: ocupa la parada', ok: false, muestra: 'B:para',
        actores: [A({ ruta: { fijo: { brazo: SUR, a: 32, b: 6.35, sentido: 'llega' } } }), enLinea('K1', 12.5), { id: 'U', nombre: 'Autobús', tipo: 'bus', color: ROJO, v0: 30, ruta: { libre: { brazo: SUR, a: 78, carril: 0, sentido: 'llega', pasos: [{ m: 41, v: 30 }, { m: 3, v: 8, suceso: 'enCarril' }, { m: 24, v: 25, pausa: 5, suceso: 'sale' }] } } }, B({ color: VERDE, dLin: 121.5, ruta: { entra: SUR, cEnt: 0 }, paraEn: [{ dLin: 43, hasta: 13.5 }] })],
        textos: { inicio: 'A ha dejado el coche en la parada del autobús: «no viene ninguno».', 'U:enCarril': 'El autobús llega y no puede arrimarse. Se queda en mitad de la calle.', 'B:para': 'Los viajeros bajan a la calzada.', 'U:sale': 'Mientras, B ha tenido que esperar detrás. Por fin el autobús sigue.', fin: 'En la parada del autobús no se para, ni un momento: se deja a los viajeros en la calzada y se corta la calle.' } },
    ],
  },
  {
    id: 'ES-08', grupo: 'estacionar', corto: 'Puerta del acompañante', titulo: 'Bajar por la derecha junto a un carril bici', yo: 'A', cruce: { ...CALLE, carriles: 1, bici: 'ns' },
    norma: 'RGC art. 114.1 y 114.2', fuente: 'Norma',
    variantes: [
      { n: 'Bien: mira y espera a la bici', ok: true,
        actores: [A({ ruta: { fijo: { brazo: SUR, a: 30, b: 2.3, sentido: 'llega' } }, puerta: { t: 2.5, lado: 'der' } }), { id: 'C', nombre: 'Ciclista', tipo: 'ciclista', color: NARANJA, dLin: 52, vel: { llega: 18, linea: 18, cruza: 18, sale: 18 }, ruta: { entra: SUR, cEnt: 'bici' } }],
        textos: { inicio: 'A está parado y su acompañante quiere bajar. Entre el coche y la acera hay un carril bici, y por él viene alguien.', 'A:esperaPuerta': 'Antes de abrir miran atrás los dos. Viene una bici: esperan.', 'A:abrePuerta': 'Ya ha pasado. Ahora abre.', fin: 'Se baja por el lado de la acera y con el coche parado. Pero también por ese lado hay que mirar antes de abrir. Por el otro lado: B-07.' } },
      { n: 'Mal: «por la derecha no viene nadie»', ok: false,
        actores: [A({ ruta: { fijo: { brazo: SUR, a: 30, b: 2.3, sentido: 'llega' } }, puerta: { t: 4.8, lado: 'der', mira: false } }), { id: 'C', nombre: 'Ciclista', tipo: 'ciclista', color: NARANJA, dLin: 52, vel: { llega: 18, linea: 18, cruza: 18, sale: 18 }, ruta: { entra: SUR, cEnt: 'bici' } }],
        textos: { inicio: 'A está parado y su acompañante quiere bajar. Entre el coche y la acera hay un carril bici, y por él viene alguien.', choque: 'Abre sin mirar: la bici se da con la puerta.', fin: 'No se abre una puerta sin comprobar antes que no hay peligro para nadie, sobre todo para las bicis. Vale para todas las puertas.' } },
    ],
  },
  {
    id: 'ES-09', grupo: 'estacionar', corto: 'Salir del garaje', titulo: 'Salir de un garaje: primero la acera, después la calle', yo: 'A', cruce: CALLE,
    marcas: [{ tipo: 'garaje', brazo: SUR, a: 30, boca: 3.4, fondo: 3.4, largo: 8 }, { tipo: 'vado', brazo: SUR, a: 30, ancho: 3.6 }],
    norma: 'RGC arts. 65.1.a (en vigor desde el 1/10/2026), 72.1, 72.2 y 72.3', fuente: 'Norma',
    variantes: [
      { n: 'Bien: para antes de la acera y otra vez antes de la calle', ok: true,
        actores: [A({ v0: 0, ruta: { libre: { brazo: ESTE, a: 16, b: -30, sentido: 'llega', pasos: [{ m: 3, v: 6, int: 'der' }, { m: 4, v: 5, int: 'der', mira: true, finMira: true, suceso: 'cruzaAcera' }, { m: 11.25, giro: -90, v: 12, int: 'der', mira: true, finMira: true, suceso: 'sale' }, { m: 14, v: 30 }] } } }), persona(39), B({ dLin: 190, ruta: { entra: SUR, cEnt: 0 } }), enLinea('K1', 17), enLinea('K2', 38.5, VERDE)],
        textos: { inicio: 'A sale de un garaje. Por la acera llega una persona, que desde dentro casi no se ve.', 'P:pasa': 'A se para en la puerta: la acera es de quien va a pie.', 'A:cruzaAcera': 'La persona ya ha pasado. A cruza la acera muy despacio.', 'A:sale': 'También ha dejado pasar a B. Ahora sale.', fin: 'Aquí tocan dos paradas: viene una persona por la acera y un coche por la calle. Sin nadie, se sale igual de despacio, listo para parar en el acto.' } },
      { n: 'Mal: sale sin parar en la acera', ok: false,
        actores: [A({ v0: 0, mira: false, ruta: { libre: { brazo: ESTE, a: 16, b: -30, sentido: 'llega', quedaParado: true, pasos: [{ m: 0.25, v: 1, int: 'der' }, { m: 2.75, v: 8, int: 'der', hasta: 2.7 }, { m: 4.5, v: 10, int: 'der', suceso: 'cruzaAcera' }] } } }), persona(37), B({ dLin: 130, ruta: { entra: SUR, cEnt: 0 } }), enLinea('K1', 17), enLinea('K2', 38.5, VERDE)],
        textos: { inicio: 'A sale del mismo garaje mirando ya si vienen coches.', choque: 'Cruza la acera sin parar.', fin: 'Pasaba una persona, y en la acera tiene prioridad siempre. Desde un garaje se la ve tarde: sal tan despacio que puedas parar en el acto y, si no ves, párate.' } },
    ],
  },
  {
    id: 'ES-10', grupo: 'estacionar', corto: 'Aparcar en cuesta', titulo: 'Dejar el coche en cuesta', yo: 'A', cruce: CALLE, cuesta: { brazo: SUR, a0: 15, a1: 41, pct: 10 },
    marcas: [{ tipo: 'linea', brazo: SUR, a0: 14, a1: 42 }],
    norma: 'RGC arts. 91.1 y 92.3.b y c', fuente: 'Norma',
    variantes: [
      { n: 'Bien: freno y primera', ok: true,
        actores: [A({ ruta: { fijo: { brazo: SUR, a: 28, b: 6.35, sentido: 'llega' } } }), enLinea('K1', 38, VERDE), enLinea('K2', 18), B({ dLin: 60, ruta: { entra: SUR, cEnt: 0 } })],
        textos: { inicio: 'Esta calle sube un 10 %, como marca la cuña. A ha aparcado con el freno puesto, el motor parado y la primera metida.', 'B:entra': 'Pasan otros y A no se mueve.', fin: 'Cuesta arriba, primera; cuesta abajo, marcha atrás; con cambio automático, la posición de estacionamiento. Y siempre el freno.' } },
      { n: 'Mal: se va sin poner el freno', ok: false,
        actores: [A({ v0: 0, mira: false, atento: false, sinConductor: true, ruta: { libre: { brazo: SUR, a: 28, b: 6.35, sentido: 'llega', quedaParado: true, pasos: [{ m: 0.25, v: 1 }, { m: 14, atras: true, v: 6, hasta: 3.5, suceso: 'rueda' }] } } }), enLinea('K1', 38, VERDE), enLinea('K2', 18)],
        textos: { inicio: 'La misma cuesta arriba. A se ha bajado con prisas, sin poner el freno ni dejar una marcha metida.', 'A:rueda': 'El coche empieza a irse solo hacia atrás.', choque: 'Acaba contra el coche aparcado detrás.', fin: 'El conductor tiene que dejar el coche de forma que no pueda moverse solo: freno de estacionamiento y, en cuesta, también la marcha.' } },
    ],
  },
];

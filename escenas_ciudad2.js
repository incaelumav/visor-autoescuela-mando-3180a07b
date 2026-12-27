// escenas_ciudad2.js — 30 escenas de ciudad hechas sobre el motor de cruces (cruces.js), en tres grupos de diez:
//   «Bicis, patinetes y motos» (B-01 a B-10), «Vehículos de urgencia» (U-01 a U-10) y
//   «Giros, cambio de sentido y marcha atrás» (GI-01 a GI-10).
// Los casos salen de Autoescuela\catalogo_1_preferencia.md (fichas PRE-067 a PRE-073, PRE-102 a PRE-105 y PRE-116 a PRE-123),
// catalogo_2_adelantar_carriles.md (ADE-022, 023, 042, 073 y ADE-079 a ADE-097) y catalogo_3_resto_y_fisica.md (NOR-075 a
// NOR-078, NOR-086 y NOR-094 a NOR-096), cotejadas con el Reglamento General de Circulación vigente desde el 1/10/2026
// (CAMBIOS_reglamento_2025_2026.md). Cada escena cita su artículo tal como está en esas fichas.
// Brazos: 0 este, 1 norte, 2 oeste, 3 sur. dLin: metros hasta la línea al empezar. Lo nuevo que usan estas escenas (carril
// bici, zona de espera adelantada, calle de sentido único, vehículos prioritarios, puerta que se abre, desplazamientos a un
// lado y maniobras con marcha atrás) está explicado en cruces.js.
// Los textos son propios. ES UN PROTOTIPO PENDIENTE DE REVISAR POR UN PROFESOR DE AUTOESCUELA: donde la norma no trata el
// caso de forma expresa o la ficha lo da como interpretación, el texto de la escena lo cuenta sin más y la duda queda en CUADERNO_para_el_profesor.md.
const AZUL = 0x2f6fde, ROJO = 0xd6453a, VERDE = 0x3aa655, GRIS = 0x8a8f98, NARANJA = 0xe08a1e, BLANCO = 0xe9e9ee, MORADO = 0x8a5fc7, NEGRO = 0x2b2d33, OSCURO = 0x22242a;
const SUR = 3, ESTE = 0, NORTE = 1, OESTE = 2;
const A = (ruta, x = {}) => ({ id: 'A', nombre: 'A (tú)', tipo: 'turismo', color: AZUL, ruta, ...x });
const B = (ruta, x = {}) => ({ id: 'B', nombre: 'B', tipo: 'turismo', color: ROJO, ruta, ...x });
const coche = (id, color, ruta, x = {}) => ({ id, nombre: id, tipo: 'turismo', color, ruta, ...x });
const furgo = (ruta, x = {}) => ({ id: 'F', nombre: 'Furgoneta', tipo: 'furgo', color: BLANCO, ruta, ...x });
// bici y patinete: van a su paso (unos 18 km/h) también al cruzar
const LENTO = { llega: 18, linea: 18, cruza: 18, giro: 12, sale: 18 };
const bici = (ruta, x = {}) => ({ id: 'C', nombre: 'Ciclista', tipo: 'ciclista', color: VERDE, ruta, vel: LENTO, ...x });
const moto = (ruta, x = {}) => ({ id: 'M', nombre: 'Moto', tipo: 'moto', color: NEGRO, ruta, ...x });
// vehículos prioritarios: con las señales puestas, llegan al cruce muy despacio si no tienen paso (vel.linea)
const URG = { llega: 50, linea: 10, cruza: 30, giro: 18, sale: 50 };
const amb = (ruta, x = {}) => ({ id: 'U', nombre: 'Ambulancia', tipo: 'ambulancia', color: BLANCO, ruta, vel: URG, ...x });
const poli = (ruta, x = {}) => ({ id: 'G', nombre: 'Policía', tipo: 'policia', color: BLANCO, ruta, vel: URG, ...x });
// vehículo aparcado (brazo, metros al centro del cruce; en el carril de la derecha de los que llegan; b: metros al eje, 6,35 un turismo y 6,25 una furgoneta pegados al bordillo)
const aparcado = (id, tipo, color, brazo, a, b) => ({ id, nombre: tipo === 'furgo' ? 'Furgoneta aparcada' : 'Coche aparcado', tipo, color, ruta: { fijo: { brazo, a, sentido: 'llega', ...(b ? { b } : {}) } } });
// calle con preferencia (la otra lleva ceda): para que la escena trate solo de lo que enseña
const CEDA_EO = ['ceda', '', 'ceda', ''];
// semáforo: primero tiene verde la calle este-oeste y después la norte-sur (t0 adelanta el reloj)
const semEO = t0 => ({ ciclo: [{ dur: 26, verde: [ESTE, OESTE] }, { dur: 24, verde: [NORTE, SUR] }], ambar: 3, despeje: 2, t0 });
// semáforo con la calle norte-sur en verde durante casi toda la escena
const semNS = () => ({ ciclo: [{ dur: 34, verde: [NORTE, SUR] }, { dur: 20, verde: [ESTE, OESTE] }], ambar: 3, despeje: 2, t0: 2 });

export const GRUPOS_CIUDAD2 = [
  { id: 'bicis', nombre: 'Bicis, patinetes y motos' },
  { id: 'urgencias', nombre: 'Vehículos de urgencia' },
  { id: 'giros', nombre: 'Giros, cambio de sentido y marcha atrás' },
];

export const ESCENAS_CIUDAD2 = [
  // ======================================================= BICIS, PATINETES Y MOTOS =======================================================
  {
    id: 'B-01', grupo: 'bicis', corto: 'Giro con carril bici', titulo: 'Girar a la derecha con un carril bici al lado', yo: 'A',
    cruce: { forma: 'cruz', carriles: 1, bici: 'ns', senal: CEDA_EO },
    norma: 'RGC art. 64.2.a y b', fuente: 'Norma',
    variantes: [
      { n: 'Bien: deja pasar a la bici', ok: true,
        actores: [A({ entra: SUR, gira: 'der' }, { dLin: 50 }), bici({ entra: SUR, cEnt: 'bici' }, { dLin: 33 })],
        textos: { inicio: 'A va a girar a la derecha. A su derecha hay un carril bici y por él va un ciclista que sigue recto.', 'A:cedeBici': 'A señaliza, afloja y mira por el retrovisor derecho: el ciclista llega a su altura.', 'C:entra': 'A espera sin pisar el carril bici: el ciclista pasa primero.', 'A:gira': 'Ahora A termina el giro.', fin: 'Quien gira y corta un carril bici deja pasar a los ciclistas que van por él.' } },
      { n: 'Mal: gira sin mirar', ok: false,
        actores: [A({ entra: SUR, gira: 'der' }, { dLin: 50, cedeBici: false, ignora: ['C'] }), bici({ entra: SUR, cEnt: 'bici' }, { dLin: 26.5, atento: false })],
        textos: { inicio: 'A va a girar a la derecha. A su derecha hay un carril bici y por él va un ciclista que sigue recto.', choque: 'A gira sin mirar por el retrovisor derecho: le corta el paso al ciclista y lo tira.', fin: 'El ciclista iba por su carril y tenía prioridad. Antes de girar: retrovisor derecho y ángulo muerto.' } },
    ],
  },
  {
    id: 'B-02', grupo: 'bicis', corto: 'Paso para ciclistas', titulo: 'Paso para ciclistas: dos filas de cuadros blancos', yo: 'A',
    cruce: { forma: 'cruz', carriles: 1, pasoBici: [SUR], senal: CEDA_EO },
    norma: 'RGC arts. 64.2.a y 46.1.b; marca M-4.4', fuente: 'Norma',
    variantes: [
      { n: 'Bien: lo ve llegar y para', ok: true,
        actores: [A({ entra: SUR }, { dLin: 62 }), { id: 'C', nombre: 'Ciclista', tipo: 'ciclista', color: VERDE, ruta: { cruza: SUR, lado: 'der', antes: 22 }, dLin: 19, vel: { anda: 14 } }],
        textos: { inicio: 'La calle cruza un paso para ciclistas: dos filas de cuadros blancos. Un ciclista se acerca al paso.', 'A:cedePeaton': 'A lo ve venir, levanta el pie y frena antes de la línea.', 'C:entra': 'El ciclista cruza montado: en este paso tiene prioridad.', 'A:entra': 'Paso libre: A sigue.', fin: 'En un paso para ciclistas se deja pasar a quien lo cruza en bici, igual que al peatón en el suyo.' } },
      { n: 'Mal: «es una bici, que espere»', ok: false,
        actores: [A({ entra: SUR }, { dLin: 62, cedePie: false, reac: 0.6 }), { id: 'C', nombre: 'Ciclista', tipo: 'ciclista', color: VERDE, ruta: { cruza: SUR, lado: 'der', antes: 22 }, dLin: 17, vel: { anda: 14 }, mira: false, atento: false }],
        textos: { inicio: 'La calle cruza un paso para ciclistas: dos filas de cuadros blancos. Un ciclista se acerca al paso.', 'C:entra': 'El ciclista entra en su paso. A creía que la bici tenía que esperar: no ha aflojado y frena a fondo.', fin: 'Los cuadros blancos son un paso para ciclistas: la prioridad es de la bici.' } },
    ],
  },
  {
    id: 'B-03', grupo: 'bicis', corto: 'Grupo de ciclistas', titulo: 'Un grupo de ciclistas que ya ha empezado a cruzar', yo: 'A',
    cruce: { forma: 'cruz', carriles: 1 },
    norma: 'RGC art. 64.2.c', fuente: 'Norma',
    variantes: [
      { n: 'Bien: espera a todo el grupo', ok: true,
        actores: [A({ entra: SUR }, { dLin: 62 }),
          bici({ entra: OESTE }, { id: 'C1', nombre: 'Ciclista 1.º', grupo: 'G', dLin: 4 }), bici({ entra: OESTE }, { id: 'C2', nombre: 'Ciclista', grupo: 'G', dLin: 10, color: NARANJA }),
          bici({ entra: OESTE }, { id: 'C3', nombre: 'Ciclista', grupo: 'G', dLin: 16, color: MORADO }), bici({ entra: OESTE }, { id: 'C4', nombre: 'Ciclista último', grupo: 'G', dLin: 22 })],
        textos: { inicio: 'Cruce sin señales. Por la izquierda de A llega un grupo de cuatro ciclistas. A llega por su derecha: en principio pasaría antes.', 'C2:entra': 'El primero del grupo ha entrado en el cruce cuando A todavía estaba lejos. Los demás van detrás.', 'A:cede': 'A llega y ve al grupo cruzando: no se mete en medio.', 'C4:sale': 'Pasa el último. Ahora sí.', 'A:entra': 'A cruza.', fin: 'Si el primero de un grupo de ciclistas ya ha entrado en el cruce, el grupo entero pasa como un solo vehículo.' } },
      { n: 'Mal: se mete entre ellos', ok: false,
        actores: [A({ entra: SUR }, { dLin: 53, cede: false, ignora: ['C3', 'C4'] }),
          bici({ entra: OESTE }, { id: 'C1', nombre: 'Ciclista 1.º', grupo: 'G', dLin: 4 }), bici({ entra: OESTE }, { id: 'C2', nombre: 'Ciclista', grupo: 'G', dLin: 10, color: NARANJA }),
          bici({ entra: OESTE }, { id: 'C3', nombre: 'Ciclista', grupo: 'G', dLin: 16, color: MORADO }), bici({ entra: OESTE }, { id: 'C4', nombre: 'Ciclista último', grupo: 'G', dLin: 22, reac: 0.8 })],
        textos: { inicio: 'Cruce sin señales. Por la izquierda de A llega un grupo de cuatro ciclistas. A llega por su derecha: en principio pasaría antes.', 'C2:entra': 'El primero del grupo ha entrado en el cruce cuando A todavía estaba lejos. Los demás van detrás.', 'A:seCuela': '«Vienen por mi izquierda: paso yo». A se mete, pero no había hueco: el último ciclista tiene que clavar los frenos.', fin: 'El grupo ya estaba cruzando: tenía prioridad entero, no solo el primero.' } },
    ],
  },
  {
    id: 'B-04', grupo: 'bicis', corto: 'Patinete: calzada, no acera', titulo: 'El patinete es un vehículo: por la calzada, nunca por la acera', yo: 'A',
    cruce: { forma: 'cruz', carriles: 1, pasos: [ESTE], senal: CEDA_EO },
    norma: 'RGC arts. 152.1, 153.4, 155.1 y 155.2', fuente: 'Norma',
    variantes: [
      { n: 'Bien: por la calzada, y A detrás', ok: true,
        actores: [A({ entra: SUR, gira: 'der' }, { dLin: 58 }), { id: 'K', nombre: 'Patinete', tipo: 'patinete', color: NARANJA, ruta: { entra: SUR }, dLin: 30, vel: LENTO }],
        textos: { inicio: 'Un patinete eléctrico va por la calzada, por el centro del carril. A llega por detrás y va a girar a la derecha.', 'K:entra': 'A no se le pega ni intenta pasarlo justo en el cruce: lo sigue a distancia.', 'A:gira': 'El patinete sigue recto y A gira a la derecha detrás de él.', fin: 'Donde el ayuntamiento lo permite, el patinete va por la calzada, con casi las mismas reglas que la bici. Déjale también 5 metros.' } },
      { n: 'Mal: el patinete, por la acera', ok: false,
        actores: [A({ entra: SUR, gira: 'der' }, { dLin: 44 }), { id: 'K', nombre: 'Patinete', tipo: 'patinete', color: NARANJA, ruta: { cruza: ESTE, lado: 'izq', llega: 'frente', sigue: 'frente', antes: 9, despues: 7 }, dLin: 22, vel: { anda: 17 }, mira: false }],
        textos: { inicio: 'Un patinete eléctrico va por la acera, a la misma altura que A. A va a girar a la derecha.', 'K:entra': 'El patinete se lanza al paso de peatones sin bajarse y sin mirar. A, que giraba, se lo encuentra de golpe y frena a fondo.', fin: 'Por la acera no puede ir ningún vehículo, tampoco el patinete. Y montado no es un peatón.' } },
    ],
  },
  {
    id: 'B-05', grupo: 'bicis', corto: 'Moto entre coches', titulo: 'Una moto avanza entre las dos filas del semáforo', yo: 'A',
    cruce: { forma: 'cruz', carriles: { ns: 2, eo: 1 }, semaforo: semEO(13) },
    norma: 'Sin artículo propio; reglas generales: RGC arts. 74.2 y 3.1', fuente: 'Interpretación',
    variantes: [
      { n: 'Bien: mira antes de cambiarse', ok: true,
        actores: [coche('D', GRIS, { entra: SUR, cEnt: 1 }, { nombre: 'Coche', dLin: 2.6, v0: 0 }),
          A({ entra: SUR, cEnt: 1, lat: [[12, 0], [4.5, -3.5]] }, { dLin: 12.6, v0: 0, paraEn: [{ dLin: 12.4, hasta: 3.2 }] }),
          moto({ entra: SUR, bEnt: 3.5, lat: [[-22, 0], [-58, 1.75]], intLat: false }, { dLin: 42, v0: 20, vel: { llega: 20, linea: 20, cruza: 45, sale: 50 }, reac: 0.3 })],
        textos: { inicio: 'Semáforo en rojo. A quiere pasarse al carril izquierdo, que está vacío. Por detrás, entre las dos filas, se acerca una moto.', 'A:cedeCarril': 'A pone el intermitente y mira el retrovisor y el ángulo muerto: ve la moto y espera.', 'A:desvia': 'Pasa la moto, despacio, hasta la línea. Ahora sí: A se cambia de carril.', 'sem:verde3': 'Verde: salen todos.', fin: 'Antes de cambiar de carril se mira y se respeta a quien ya viene, también a una moto que pasa entre las filas.' } },
      { n: 'Mal: se cambia sin mirar', ok: false,
        actores: [coche('D', GRIS, { entra: SUR, cEnt: 1 }, { nombre: 'Coche', dLin: 2.6, v0: 0 }),
          A({ entra: SUR, cEnt: 1, lat: [[12, 0], [4.5, -3.5]] }, { dLin: 12.6, v0: 0, mira: false, ignora: ['M'], paraEn: [{ dLin: 12.4, hasta: 4.6 }] }),
          moto({ entra: SUR, bEnt: 3.5, lat: [[-22, 0], [-58, 1.75]], intLat: false }, { dLin: 42, v0: 20, vel: { llega: 20, linea: 20, cruza: 45, sale: 50 }, reac: 0.3 })],
        textos: { inicio: 'Semáforo en rojo. A quiere pasarse al carril izquierdo, que está vacío. Por detrás, entre las dos filas, se acerca una moto.', choque: 'A ve el hueco y tuerce el volante sin mirar el retrovisor: la moto llegaba justo a su altura.', fin: 'En una cola, antes de moverte a un lado, retrovisor y ángulo muerto: entre las filas puede venir una moto.' } },
    ],
  },
  {
    id: 'B-06', grupo: 'bicis', corto: 'Moto en ángulo muerto', titulo: 'Cambiar de carril con una moto en el ángulo muerto', yo: 'A',
    cruce: { forma: 'cruz', carriles: { ns: 2, eo: 1 }, senal: CEDA_EO },
    norma: 'RGC art. 74.2', fuente: 'Norma',
    variantes: [
      { n: 'Bien: retrovisor y ángulo muerto', ok: true,
        actores: [A({ entra: SUR, gira: 'izq', cEnt: 0, lat: [[70, 3.5], [45, 0]] }, { dLin: 108, v0: 35, vel: { llega: 35 } }),
          moto({ entra: SUR, cEnt: 0 }, { dLin: 119, v0: 45, vel: { llega: 45, cruza: 45, sale: 45 } })],
        textos: { inicio: 'A va por el carril derecho y quiere pasarse al izquierdo para girar. Por el izquierdo, un poco por detrás, viene una moto.', 'A:cedeCarril': 'A señaliza y mira: retrovisor y, girando la cabeza, el ángulo muerto. Ahí está la moto.', 'A:desvia': 'La moto pasa. Ahora A se cambia de carril.', 'A:gira': 'Y gira a la izquierda desde el carril izquierdo.', fin: 'El que cambia de carril respeta a quien ya va por él. La moto cabe entera en el ángulo muerto.' } },
      { n: 'Mal: solo el retrovisor', ok: false,
        actores: [A({ entra: SUR, gira: 'izq', cEnt: 0, lat: [[70, 3.5], [45, 0]] }, { dLin: 92, v0: 35, vel: { llega: 35 }, mira: false, ignora: ['M'] }),
          moto({ entra: SUR, cEnt: 0 }, { dLin: 96, v0: 40, vel: { llega: 40, cruza: 40, sale: 40 } })],
        textos: { inicio: 'A va por el carril derecho y quiere pasarse al izquierdo para girar. Por el izquierdo, un poco por detrás, viene una moto.', 'A:desvia': 'A echa un vistazo al retrovisor, no ve nada y se cambia.', choque: 'La moto iba en el ángulo muerto: A se le echa encima.', fin: 'El retrovisor no lo enseña todo. Antes de cambiar de carril, gira la cabeza.' } },
    ],
  },
  {
    id: 'B-07', grupo: 'bicis', corto: 'Abrir la puerta', titulo: 'Abrir la puerta del coche aparcado', yo: 'A',
    cruce: { forma: 'cruz', carriles: { ns: 2, eo: 1 }, senal: CEDA_EO, flechas: false },
    norma: 'RGC arts. 114.1 y 153.3', fuente: 'Norma',
    variantes: [
      { n: 'Bien: mira antes de abrir', ok: true,
        actores: [{ id: 'A', nombre: 'A (tú)', tipo: 'turismo', color: AZUL, ruta: { fijo: { brazo: SUR, a: 30, b: 6.35, sentido: 'llega' } }, puerta: { t: 2.5, lado: 'izq' } },
          aparcado('P1', 'turismo', GRIS, SUR, 23.5, 6.35), aparcado('P2', 'furgo', BLANCO, SUR, 37.5, 6.25), bici({ entra: SUR, bEnt: 4 }, { dLin: 52 })],
        textos: { inicio: 'A acaba de aparcar y va a bajarse. Por detrás viene un ciclista, cerca de los coches aparcados.', 'A:esperaPuerta': 'A mira por el retrovisor antes de tocar la puerta: viene una bici. Espera.', 'A:abrePuerta': 'Ya ha pasado: ahora abre.', fin: 'Antes de abrir se comprueba que no hay peligro. Un truco, no una norma: abrir con la mano contraria te obliga a girarte y mirar.' } },
      { n: 'Mal: abre sin mirar', ok: false,
        actores: [{ id: 'A', nombre: 'A (tú)', tipo: 'turismo', color: AZUL, ruta: { fijo: { brazo: SUR, a: 30, b: 6.35, sentido: 'llega' } }, puerta: { t: 4.95, lado: 'izq', mira: false } },
          aparcado('P1', 'turismo', GRIS, SUR, 23.5, 6.35), aparcado('P2', 'furgo', BLANCO, SUR, 37.5, 6.25), bici({ entra: SUR, bEnt: 4.4 }, { dLin: 52 })],
        textos: { inicio: 'A acaba de aparcar y va a bajarse. Por detrás viene un ciclista, cerca de los coches aparcados.', choque: 'A abre la puerta de golpe, sin mirar: el ciclista se la encuentra delante y no puede esquivarla.', fin: 'El que abre es el que tiene que mirar. Un portazo a una bici o a una moto es una caída segura.' } },
      { n: 'Bien, por el ciclista: va por el centro', ok: true,
        actores: [{ id: 'A', nombre: 'A (tú)', tipo: 'turismo', color: AZUL, ruta: { fijo: { brazo: SUR, a: 30, b: 6.35, sentido: 'llega' } }, puerta: { t: 4.95, lado: 'izq', mira: false } },
          aparcado('P1', 'turismo', GRIS, SUR, 23.5, 6.35), aparcado('P2', 'furgo', BLANCO, SUR, 37.5, 6.25), bici({ entra: SUR, bEnt: 1.75 }, { dLin: 52 })],
        textos: { inicio: 'A acaba de aparcar y va a bajarse. Esta vez el ciclista viene por el centro de su carril, lejos de los coches aparcados.', 'A:abrePuerta': 'A abre sin mirar, igual de mal que antes…', 'C:entra': '…pero el ciclista pasa lejos de la puerta. Por eso va por el centro.', fin: 'En ciudad la bici va preferentemente por el centro del carril, lejos de las puertas. Aun así, quien abre tiene que mirar.' } },
    ],
  },
  {
    id: 'B-08', grupo: 'bicis', corto: 'Bici sin luces', titulo: 'De noche: girar a la izquierda con una bici de frente', yo: 'A', ambiente: 'noche',
    cruce: { forma: 'cruz', carriles: 1, senal: CEDA_EO, farolas: [0] },
    norma: 'RGC arts. 74.1 y 98.1; RGV art. 22.4', fuente: 'Norma',
    variantes: [
      { n: 'Bien: la bici lleva luces', ok: true,
        actores: [A({ entra: SUR, gira: 'izq' }, { dLin: 46 }), bici({ entra: NORTE }, { dLin: 25 })],
        textos: { inicio: 'De noche. A va a girar a la izquierda. De frente viene un ciclista con sus luces encendidas.', 'A:cedeCentro': 'A ve la luz de la bici, avanza hasta el centro y espera.', 'A:gira': 'Pasa el ciclista y A termina el giro.', fin: 'El que gira a la izquierda deja pasar a quien viene de frente, sea coche o bici.' } },
      { n: 'Mal: la bici va sin luces', ok: false,
        actores: [A({ entra: SUR, gira: 'izq' }, { dLin: 46, veA: 7 }), bici({ entra: NORTE }, { dLin: 21, sinLuces: true, color: OSCURO, nombre: 'Ciclista sin luces' })],
        textos: { inicio: 'De noche. A va a girar a la izquierda. De frente viene un ciclista de oscuro y sin luces: A no lo ve.', 'A:frenazo': 'El ciclista estaba ahí: A lo ve a pocos metros y clava los frenos.', fin: 'De noche la bici tiene que llevar luz delante y detrás y un reflectante trasero. Y tú, antes de girar, busca también bultos sin luz.' } },
    ],
  },
  {
    id: 'B-09', grupo: 'bicis', corto: 'Cinco metros', titulo: 'Detrás de una bici en ciudad: cinco metros', yo: 'A',
    cruce: { forma: 'cruz', carriles: 1, senal: CEDA_EO },
    norma: 'RGC arts. 153.3 y 153.4', fuente: 'Norma',
    variantes: [
      { n: 'Bien: a cinco metros', ok: true,
        actores: [A({ entra: SUR }, { dLin: 52 }), bici({ entra: SUR }, { dLin: 28, paraEn: [{ dLin: -24, desde: 9.4, hasta: 12 }] })],
        textos: { inicio: 'Calle de un carril. Un ciclista va por el centro del carril, que es por donde debe ir preferentemente. A llega por detrás.', 'A:entra': 'A no intenta pasarlo en el cruce: lo sigue dejando cinco metros.', 'C:para': 'El ciclista frena: un bache. A tiene sitio de sobra para parar.', fin: 'En ciudad la bici va preferentemente por el centro del carril y quien circula detrás deja al menos 5 m.' } },
      { n: 'Mal: pegado a la rueda', ok: false,
        actores: [A({ entra: SUR }, { dLin: 40, v0: 25, vel: { llega: 25 }, pegado: true }), bici({ entra: SUR }, { dLin: 28, paraEn: [{ dLin: -24, desde: 9.4, hasta: 12 }] })],
        textos: { inicio: 'Calle de un carril. Un ciclista va por el centro del carril. A llega por detrás.', 'C:entra': 'A se le pega a un metro para meterle prisa.', 'A:frenazo': 'Tan cerca, cualquier cambio de ritmo del ciclista obliga a A a frenar de golpe.', 'C:para': 'Y cuando el ciclista frena por un bache, A se queda a un palmo de su rueda.', fin: 'Detrás de una bici, 5 m como mínimo. Ir pegado no la hace ir más deprisa y no deja margen.' } },
    ],
  },
  {
    id: 'B-10', grupo: 'bicis', corto: 'Zona adelantada', titulo: 'Zona de espera adelantada para bicis', yo: 'A',
    cruce: { forma: 'cruz', carriles: 1, avanza: [SUR], semaforo: semEO(15) },
    norma: 'RGC arts. 153.5 y 64.2.b; anexo I, marcas viales, Avanza-bici', fuente: 'Norma',
    variantes: [
      { n: 'Bien: A para en su línea', ok: true,
        actores: [A({ entra: SUR, gira: 'der' }, { dLin: 2.6, v0: 0 }), coche('D', GRIS, { entra: SUR }, { nombre: 'Coche', dLin: 9.6, v0: 0 }),
          bici({ entra: SUR, bEnt: 3.3, lat: [[4, 0], [1.3, -1.5]], intLat: false }, { dLin: 36 })],
        textos: { inicio: 'Semáforo en rojo con una zona para bicis delante de los coches. A para antes de ella. Va a girar a la derecha.', 'C:desvia': 'El ciclista adelanta despacio a los coches parados y se coloca delante de A, donde todos lo ven.', 'sem:verde3': 'Verde: sale primero la bici.', 'A:gira': 'A gira a la derecha detrás de ella, sin cruzarse con nadie.', fin: 'La bici puede pasar a los coches parados y esperar delante. En rojo, esa zona es solo para las bicis.' } },
      { n: 'Mal: A ocupa la zona de las bicis', ok: false,
        actores: [A({ entra: SUR, gira: 'der' }, { dLin: 2.6, v0: 0, invadeZona: true, cedeBici: false, ignora: ['C'] }), coche('D', GRIS, { entra: SUR }, { nombre: 'Coche', dLin: 4.6, v0: 0 }),
          bici({ entra: SUR, bEnt: 3.3 }, { dLin: 36, reac: 0.2, atento: false })],
        textos: { inicio: 'Semáforo en rojo. A se ha parado encima de la zona de las bicis. Va a girar a la derecha.', 'C:para': 'El ciclista no tiene dónde ponerse: se queda a la derecha de A, justo en su ángulo muerto.', 'sem:verde3': 'Verde: arrancan los dos a la vez.', choque: 'A gira a la derecha y se lleva al ciclista, que seguía recto.', fin: 'La zona adelantada existe para que la bici salga delante y a la vista. Pisarla deja al ciclista escondido a tu derecha.' } },
    ],
  },
  // ======================================================= VEHÍCULOS DE URGENCIA =======================================================
  {
    id: 'U-01', grupo: 'urgencias', corto: 'Sirena por detrás', titulo: 'Ambulancia por detrás con el semáforo en rojo', yo: 'A',
    cruce: { forma: 'cruz', carriles: { ns: 2, eo: 1 }, semaforo: semEO(9) },
    norma: 'RGC arts. 69 y 67.2 (pasar la línea en rojo para dejar hueco: no autorizado de forma expresa)', fuente: 'Norma e interpretación',
    variantes: [
      { n: 'Bien: pasillo sin pasar la línea', ok: true,
        actores: [A({ entra: SUR, cEnt: 0, lat: [[26, 0], [10, -0.7], [-12, -0.7], [-30, 0]] }, { dLin: 40, v0: 30, vel: { llega: 30 } }),
          furgo({ entra: SUR, cEnt: 1, lat: [[26, 0], [10, 0.8], [-12, 0.8], [-30, 0]] }, { dLin: 38, v0: 30, vel: { llega: 30 } }),
          amb({ entra: SUR, bEnt: 3.5, lat: [[-12, 0], [-34, -1.75]], intLat: false }, { dLin: 100 }), B({ entra: ESTE }, { dLin: 62 })],
        textos: { inicio: 'A y una furgoneta llegan a un semáforo en rojo. Por detrás se oye una sirena: una ambulancia.', 'A:desvia': 'A se echa a la izquierda de su carril y la furgoneta a la derecha del suyo: abren un pasillo.', 'A:para': 'Los dos paran antes de la línea: nadie se salta el rojo. La ambulancia pasa entre ellos, muy despacio porque tiene rojo.', 'U:entra': 'B, que tenía verde, la ha oído y se ha detenido. Solo entonces cruza la ambulancia.', fin: 'Se facilita el paso apartándose o parando. El reglamento no autoriza de forma expresa a pasar la línea en rojo para dejar hueco.' } },
      { n: 'Mal: se salta el rojo para apartarse', ok: false,
        actores: [A({ entra: SUR, cEnt: 0 }, { dLin: 40, v0: 30, vel: { llega: 30, cruza: 30 }, saltaRojo: true, ignora: ['B'] }),
          furgo({ entra: SUR, cEnt: 1, lat: [[26, 0], [10, 0.8], [-12, 0.8], [-30, 0]] }, { dLin: 38, v0: 30, vel: { llega: 30 } }),
          amb({ entra: SUR, bEnt: 3.5, lat: [[-12, 0], [-34, -1.75]], intLat: false }, { dLin: 100 }), B({ entra: ESTE }, { dLin: 56, oye: false })],
        textos: { inicio: 'A y una furgoneta llegan a un semáforo en rojo. Por detrás se oye una sirena: una ambulancia.', 'A:pasaRojo': 'A se pone nervioso y cruza en rojo «para quitarse de en medio». B, que venía con su verde, tiene que frenar a fondo.', fin: 'Tú no eres el vehículo prioritario: tu rojo sigue siendo rojo. Apártate a un lado o quédate parado.' } },
    ],
  },
  {
    id: 'U-02', grupo: 'urgencias', corto: 'Verde, pero sirena', titulo: 'Tienes verde y una ambulancia va a cruzar en rojo', yo: 'A',
    cruce: { forma: 'cruz', carriles: 1, semaforo: semNS() },
    norma: 'RGC arts. 69 y 67.2', fuente: 'Norma',
    variantes: [
      { n: 'Bien: cede aunque tenga verde', ok: true,
        actores: [A({ entra: SUR }, { dLin: 48 }), coche('D', GRIS, { entra: SUR }, { nombre: 'Coche', dLin: 66 }), amb({ entra: OESTE }, { dLin: 58 })],
        textos: { inicio: 'A tiene el semáforo en verde. Por la calle de la izquierda se acerca una ambulancia con luces y sirena: ella tiene rojo.', 'A:cede': 'A oye la sirena, levanta el pie y se detiene antes de la línea, aunque su semáforo siga en verde. El de detrás también.', 'U:precaucion': 'La ambulancia llega muy despacio y comprueba que A se ha parado o le va a dejar pasar.', 'U:entra': 'Ahora cruza.', 'A:entra': 'Pasada la ambulancia, A sigue: aún tiene verde.', fin: 'A un vehículo de emergencia se le facilita el paso aunque tengas verde. Él solo cruza en rojo cuando ve que le dejan pasar.' } },
      { n: 'Mal: la música alta', ok: false,
        actores: [A({ entra: SUR }, { dLin: 66, frenaTarde: true }), coche('D', GRIS, { entra: SUR }, { nombre: 'Coche', dLin: 84 }), amb({ entra: OESTE }, { dLin: 58 })],
        textos: { inicio: 'A tiene el semáforo en verde y la música alta. Por la calle de la izquierda se acerca una ambulancia con luces y sirena.', 'A:frenazo': 'La ambulancia se asoma al cruce muy despacio. A no la ha oído: la ve cuando ya está encima y clava los frenos.', fin: 'Con verde también hay que estar atento a las sirenas. Si la ambulancia no llega a entrar con cuidado, hay golpe.' } },
    ],
  },
  {
    id: 'U-03', grupo: 'urgencias', corto: 'Calle estrecha', titulo: 'Ambulancia por detrás en una calle de un carril', yo: 'A',
    cruce: { forma: 'cruz', carriles: 1, senal: CEDA_EO },
    norma: 'RGC art. 69', fuente: 'Norma',
    variantes: [
      { n: 'Bien: a la derecha y parado', ok: true,
        actores: [A({ entra: SUR, lat: [[58, 0], [40, 1], [22, 1], [8, 0]] }, { dLin: 75, paraEn: [{ dLin: 32, hastaPase: 'U' }] }),
          amb({ entra: SUR, lat: [[72, 0], [54, -1.6], [14, -1.6], [2, 0]], intLat: false }, { dLin: 122, vel: { llega: 55, cruza: 45, sale: 55 } }),
          B({ entra: NORTE, lat: [[40, 0], [25, 1], [12, 1], [2, 0]] }, { dLin: 56, paraEn: [{ dLin: 18, hastaPase: 'U' }] })],
        textos: { inicio: 'Calle de un carril por sentido. Detrás de A se acerca una ambulancia con luces y sirena.', 'A:desvia': 'A pone el intermitente, se ciñe al borde derecho y va parando, sin brusquedad y antes del cruce.', 'B:para': 'El que viene de frente hace lo mismo en su lado.', 'U:entra': 'La ambulancia pasa por el hueco que le han dejado entre los dos.', 'A:entra': 'A vuelve a su sitio y sigue.', fin: 'Facilitar el paso: apartarse normalmente a la derecha o detenerse si hace falta. Sin frenazos y sin quedarse en mitad del cruce.' } },
      { n: 'Mal: frena en seco en el carril', ok: false, finCon: 'U',
        actores: [A({ entra: SUR }, { dLin: 75, paraEn: [{ dLin: 34.5, desde: 2.6, hasta: 9.5 }] }),
          amb({ entra: SUR, lat: [[72, 0], [54, -1.6], [14, -1.6], [2, 0]], intLat: false }, { dLin: 122, vel: { llega: 55, cruza: 45, sale: 55 } }),
          B({ entra: NORTE, lat: [[40, 0], [25, 1], [12, 1], [2, 0]] }, { dLin: 56, paraEn: [{ dLin: 18, hastaPase: 'U' }] })],
        textos: { inicio: 'Calle de un carril por sentido. Detrás de A se acerca una ambulancia con luces y sirena.', 'A:frenazo': 'A se asusta y frena en seco en mitad del carril.', 'A:para': 'Ahí parado, la ambulancia no cabe por ningún lado: se queda detrás, perdiendo unos segundos que pueden ser vitales.', fin: 'Parar de golpe en el carril estorba más que ayuda. Intermitente, borde derecho y detenerse con suavidad.' } },
    ],
  },
  {
    id: 'U-04', grupo: 'urgencias', corto: 'Policía de frente', titulo: 'Un coche de policía viene de frente y gira a su izquierda', yo: 'A',
    cruce: { forma: 'cruz', carriles: 1, senal: CEDA_EO },
    norma: 'RGC arts. 69, 67.2 y 74.1', fuente: 'Norma',
    variantes: [
      { n: 'Bien: A le deja girar', ok: true,
        actores: [A({ entra: SUR }, { dLin: 62 }), poli({ entra: NORTE, gira: 'izq' }, { dLin: 52 })],
        textos: { inicio: 'A sigue recto por una calle con preferencia. De frente, un coche de policía con sirena va a girar por delante de A.', 'A:cede': 'Entre dos coches normales pasaría A. Pero es un vehículo de emergencia: A frena antes del cruce.', 'G:gira': 'El coche de policía gira por delante de A, con cuidado.', 'A:entra': 'A sigue.', fin: 'A un vehículo de emergencia en servicio urgente se le facilita el paso aunque la norma general te dé preferencia.' } },
      { n: 'Mal: se para dentro del cruce', ok: false,
        actores: [A({ entra: SUR }, { dLin: 62, oye: false, paraEn: [{ dLin: -4.5, desde: 5.1, hasta: 11.5 }] }), poli({ entra: NORTE, gira: 'izq' }, { dLin: 52 })],
        textos: { inicio: 'A sigue recto por una calle con preferencia. De frente, un coche de policía con sirena va a girar por delante de A.', 'A:frenazo': 'A no se entera hasta que llega al cruce. Entonces se asusta y frena en seco: se queda justo en medio.', 'G:bloquea': 'Le ha tapado el camino: el coche de policía se queda bloqueado a mitad del giro.', fin: 'Facilitar el paso no es pararse donde uno esté. Se cede antes del cruce o, si ya estás dentro, se sale de él.' } },
    ],
  },
  {
    id: 'U-05', grupo: 'urgencias', corto: 'La furgoneta se para', titulo: 'Verde para ti, pero la furgoneta de al lado se para', yo: 'A',
    cruce: { forma: 'cruz', carriles: { ns: 2, eo: 1 }, semaforo: semNS() },
    norma: 'RGC arts. 69 y 67.2', fuente: 'Norma',
    variantes: [
      { n: 'Bien: si él para, tú también', ok: true,
        actores: [furgo({ entra: SUR, cEnt: 1 }, { dLin: 48 }), A({ entra: SUR, cEnt: 0 }, { dLin: 70 }), poli({ entra: ESTE }, { dLin: 56 })],
        textos: { inicio: 'Dos carriles en verde. La furgoneta de la derecha le tapa a A la calle por la que llega un coche de policía con sirena.', 'F:cede': 'La furgoneta frena con el semáforo en verde. Por algo será.', 'A:cede': 'A también frena y se queda a su altura, aunque todavía no vea nada.', 'G:entra': 'El coche de policía, que tenía rojo, cruza despacio por delante de los dos.', 'A:entra': 'Ahora siguen.', fin: 'Si el de al lado se para con verde, hay un motivo que no ves: una sirena, un peatón… Para tú también.' } },
      { n: 'Mal: «está en verde»', ok: false,
        actores: [furgo({ entra: SUR, cEnt: 1 }, { dLin: 48 }), A({ entra: SUR, cEnt: 0 }, { dLin: 70, oye: false }), poli({ entra: ESTE }, { dLin: 56, ignora: ['A'] })],
        textos: { inicio: 'Dos carriles en verde. La furgoneta de la derecha le tapa a A la calle por la que llega un coche de policía con sirena.', 'F:cede': 'La furgoneta frena con el semáforo en verde.', choque: 'El coche de policía ve parada a la furgoneta y entra despacio. A la adelanta «porque está en verde» y se lo encuentra delante.', fin: 'No se pasa a ciegas a quien se ha parado ante un cruce. Y la policía tampoco debe entrar sin ver los dos carriles.' } },
    ],
  },
  {
    id: 'U-06', grupo: 'urgencias', corto: 'Con o sin señales', titulo: 'La misma ambulancia, con las señales puestas o sin ellas', yo: 'A',
    cruce: { forma: 'cruz', carriles: 1, senal: CEDA_EO },
    norma: 'RGC arts. 68.2 y 69', fuente: 'Norma',
    variantes: [
      { n: 'Bien: sin señales es un vehículo más', ok: true,
        actores: [A({ entra: SUR }, { dLin: 55 }), amb({ entra: ESTE }, { dLin: 47, urgencia: false, nombre: 'Ambulancia sin señales', vel: {} })],
        textos: { inicio: 'A va por la calle con preferencia. Por la derecha llega al ceda el paso una ambulancia sin luces ni sirena: vuelve a su base.', 'U:cede': 'La ambulancia frena en su ceda el paso, como cualquiera.', 'A:entra': 'A pasa con normalidad.', 'U:entra': 'Después sale la ambulancia.', fin: 'Solo es prioritaria cuando va en servicio urgente y lo avisa con sus señales. Sin ellas cumple todas las normas.' } },
      { n: 'Bien: con luz y sirena, cedes tú', ok: true,
        actores: [A({ entra: SUR }, { dLin: 55 }), amb({ entra: ESTE }, { dLin: 46 })],
        textos: { inicio: 'A va por la calle con preferencia. Por la derecha llega al ceda el paso una ambulancia, ahora con luces y sirena.', 'A:cede': 'A tiene preferencia por la señal, pero frena antes del cruce y se la deja a la ambulancia.', 'U:entra': 'La ambulancia entra despacio y cruza.', 'A:entra': 'A sigue.', fin: 'Con las señales de urgencia se le facilita el paso. Si lleva solo la luz, sin sirena, sigue siendo prioritaria.' } },
      { n: 'Mal: frenazo «por si acaso»', ok: false,
        actores: [A({ entra: SUR }, { dLin: 55, paraEn: [{ dLin: 3, desde: 3.6, hasta: 8.5 }] }), coche('D', GRIS, { entra: SUR }, { nombre: 'Coche', dLin: 66, reac: 0.9 }), amb({ entra: ESTE }, { dLin: 34, urgencia: false, nombre: 'Ambulancia sin señales', vel: {} })],
        textos: { inicio: 'A tiene preferencia. Por la derecha llega a su ceda el paso una ambulancia sin luces ni sirena. Detrás de A viene otro coche.', 'A:frenazo': 'A ve una ambulancia y frena en seco «por si acaso», aunque no lleva ninguna señal y está parando en su ceda.', choque: 'El de detrás no se lo esperaba: alcance.', fin: 'Sin señales no es prioritaria. Frenar de golpe sin motivo pone en peligro al que va detrás.' } },
    ],
  },
  {
    id: 'U-07', grupo: 'urgencias', corto: 'No seguirla pegado', titulo: 'Aprovechar el hueco que abre la ambulancia', yo: 'A',
    cruce: { forma: 'cruz', carriles: 1, semaforo: semEO(12) },
    norma: 'RGC arts. 67.1 y 68.2', fuente: 'Norma',
    variantes: [
      { n: 'Bien: A se queda en su rojo', ok: true,
        actores: [amb({ entra: SUR }, { dLin: 46 }), A({ entra: SUR }, { dLin: 66 }), B({ entra: ESTE }, { dLin: 38 })],
        textos: { inicio: 'Semáforo en rojo para A. Delante de él va una ambulancia con luces y sirena.', 'U:entra': 'B tenía verde, pero para y la deja pasar. La ambulancia cruza en rojo, despacio.', 'A:para': 'A se detiene: el rojo sigue siendo rojo para él.', 'B:entra': 'B continúa con su verde.', 'sem:verde3': 'Cuando se pone verde, sale A.', fin: 'La prioridad es del vehículo en servicio urgente, no de quien va detrás de él.' } },
      { n: 'Mal: se cuela detrás', ok: false,
        actores: [amb({ entra: SUR }, { dLin: 46 }), A({ entra: SUR }, { dLin: 86, saltaRojo: true, ignora: ['B'], vel: { cruza: 30 } }), B({ entra: ESTE }, { dLin: 38, reac: 0.2, ignora: ['A'] })],
        textos: { inicio: 'Semáforo en rojo para A. Delante de él va una ambulancia con luces y sirena.', 'B:para': 'B tenía verde, pero para y deja pasar a la ambulancia.', 'A:pasaRojo': 'A acelera para colarse en rojo detrás de la ambulancia, antes de que se cierre el hueco.', choque: 'B arranca en cuanto pasa la ambulancia: no esperaba a nadie más.', fin: 'Los demás han cedido a la ambulancia, no a ti. Seguirla para saltarte el semáforo es pasar en rojo.' } },
    ],
  },
  {
    id: 'U-08', grupo: 'urgencias', corto: 'Dos sirenas', titulo: 'Después de una sirena puede venir otra', yo: 'A',
    cruce: { forma: 'cruz', carriles: 1, semaforo: semNS() },
    norma: 'RGC arts. 69 y 67.2', fuente: 'Norma',
    variantes: [
      { n: 'Bien: espera a las dos', ok: true,
        actores: [A({ entra: SUR }, { dLin: 56 }), amb({ entra: OESTE }, { dLin: 50 }), poli({ entra: OESTE }, { dLin: 78 })],
        textos: { inicio: 'A tiene verde. Por la izquierda llega una ambulancia con sirena y, un poco más atrás, un coche de policía también con sirena.', 'A:cede': 'A frena y deja pasar a la ambulancia.', 'U:sale': 'Pasa la ambulancia. A no arranca todavía: sigue oyendo una sirena y vuelve a mirar.', 'G:sale': 'Pasa también el coche de policía.', 'A:entra': 'Ahora sí.', fin: 'Cuando pasa un vehículo de emergencia, antes de arrancar se vuelve a mirar: muchas veces van varios seguidos.' } },
      { n: 'Mal: arranca tras la primera', ok: false,
        actores: [A({ entra: SUR }, { dLin: 56, ignora: ['G'] }), amb({ entra: OESTE }, { dLin: 50 }), poli({ entra: OESTE }, { dLin: 78, precaucion: false, vel: { ...URG, linea: 30 } })],
        textos: { inicio: 'A tiene verde. Por la izquierda llega una ambulancia con sirena y, un poco más atrás, un coche de policía también con sirena.', 'A:cede': 'A frena y deja pasar a la ambulancia.', 'U:sale': 'En cuanto pasa, A acelera: «ya está».', choque: 'Detrás venía el coche de policía: golpe.', fin: 'Una sirena puede tapar a otra. Mira otra vez antes de arrancar. Y el vehículo de emergencia tampoco puede entrar sin asegurarse.' } },
    ],
  },
  {
    id: 'U-09', grupo: 'urgencias', corto: 'Te mandan parar', titulo: 'La policía se pone detrás y te manda parar', yo: 'A',
    cruce: { forma: 'cruz', carriles: 1, senal: CEDA_EO },
    norma: 'RGC art. 69, párrafo 2; anexo I, 1.2.e', fuente: 'Norma',
    variantes: [
      { n: 'Bien: a la derecha, sin prisa', ok: true,
        actores: [{ id: 'A', nombre: 'A (tú)', tipo: 'turismo', color: AZUL, v0: 40, ruta: { libre: { brazo: SUR, a: 52, sentido: 'llega', quedaParado: true, pasos: [{ m: 72, v: 40 }, { m: 18, ab: 2.85, v: 25, int: 'der', suceso: 'desvia' }, { m: 8, v: 12, int: 'der' }] } } },
          { id: 'G', nombre: 'Policía', tipo: 'policia', color: BLANCO, v0: 40, ruta: { libre: { brazo: SUR, a: 66, sentido: 'llega', quedaParado: true, pasos: [{ m: 76, v: 40 }, { m: 18, ab: 2.85, v: 25 }, { m: 8, v: 12 }] } } }],
        textos: { inicio: 'Un coche de policía se coloca detrás de A con las luces puestas y una luz roja destellante hacia delante: le ordena detenerse.', 'A:desvia': 'A no frena de golpe: pasa el cruce, pone el intermitente y se arrima a la derecha.', 'A:fuera': 'Se detiene en el lado derecho, donde no estorba. El coche de policía para detrás.', fin: 'Hay que detenerse con precaución en el lado derecho, delante del vehículo policial, sin crear peligro, y quedarse dentro del coche.' } },
      { n: 'Mal: para en seco en el carril', ok: false,
        actores: [A({ entra: SUR }, { dLin: 47, paraEn: [{ dLin: -22, desde: 5.3, hasta: 12 }] }), poli({ entra: SUR }, { dLin: 65, vel: { llega: 40, cruza: 40, sale: 40 } })],
        textos: { inicio: 'Un coche de policía se coloca detrás de A con las luces puestas y una luz roja destellante hacia delante: le ordena detenerse.', 'A:frenazo': 'A se pone nervioso y frena en seco en su carril, nada más pasar el cruce.', 'G:frenazo': 'El coche de policía tiene que frenar a fondo para no darle.', fin: 'La orden es detenerse con precaución, a la derecha y donde no se estorbe. No de golpe en mitad de la calle.' } },
    ],
  },
  {
    id: 'U-10', grupo: 'urgencias', corto: 'Peatón y ambulancia', titulo: 'El peatón tiene verde, pero viene una ambulancia', yo: 'A',
    cruce: { forma: 'cruz', carriles: { ns: 2, eo: 1 }, pasos: [SUR], semaforo: semEO(10) },
    norma: 'RGC arts. 122.5 y 67.2', fuente: 'Norma',
    variantes: [
      { n: 'Bien: el peatón espera en la acera', ok: true,
        actores: [A({ entra: SUR, cEnt: 1 }, { dLin: 2.6, v0: 0 }), amb({ entra: SUR, cEnt: 0 }, { dLin: 62 }),
          { id: 'P', nombre: 'Peatón', tipo: 'peaton', modelo: 'adulto2', color: NARANJA, ruta: { cruza: SUR, lado: 'der', a: 9.4 }, dLin: 5, vel: { anda: 5.5 } },
          { id: 'Q', nombre: 'Señora', tipo: 'peaton', modelo: 'mayor', color: MORADO, ruta: { cruza: SUR, lado: 'izq', a: 11.6 }, dLin: -5.5, vel: { anda: 3.6 } }],
        textos: { inicio: 'A espera en rojo. Los peatones tienen verde: una señora cruza y un hombre llega. Por el carril izquierdo viene una ambulancia con sirena.', 'P:para': 'El hombre oye la sirena y se queda en la acera, aunque tenga verde. La ambulancia, muy despacio, espera a que la señora termine.', 'U:entra': 'Ahora pasa la ambulancia.', 'P:entra': 'Y después cruza el hombre.', fin: 'Con una sirena, el peatón deja libre la calzada y espera en la acera. La ambulancia no pasa si puede atropellar a alguien.' } },
      { n: 'Mal: «estoy en verde»', ok: false,
        actores: [A({ entra: SUR, cEnt: 1 }, { dLin: 2.6, v0: 0 }), amb({ entra: SUR, cEnt: 0 }, { dLin: 62, veA: 6, precaucion: false, vel: { ...URG, llega: 35, linea: 35 } }),
          { id: 'P', nombre: 'Peatón con auriculares', tipo: 'peaton', modelo: 'adulto2', color: NARANJA, ruta: { cruza: SUR, lado: 'der' }, dLin: 4.4, vel: { anda: 5.5 }, oye: false, mira: false, atento: false }],
        textos: { inicio: 'A espera en rojo. Los peatones tienen verde. Un hombre con auriculares llega al paso. Por el carril izquierdo se acerca una ambulancia con sirena.', 'P:entra': 'El hombre cruza sin mirar: «estoy en verde». El coche de A se lo tapa a la ambulancia, que llega sin aflojar: «tengo prioridad».', choque: 'Sale de delante de A justo cuando pasa la ambulancia: atropello.', fin: 'Fallan los dos. Con sirena, el peatón espera aunque tenga verde. Y la ambulancia no pasa en rojo sin ver que no cruza nadie.' } },
    ],
  },
  // ======================================================= GIROS, CAMBIO DE SENTIDO Y MARCHA ATRÁS =======================================================
  {
    id: 'GI-01', grupo: 'giros', corto: 'Izquierda sin atajos', titulo: 'Girar a la izquierda sin atajar', yo: 'A',
    cruce: { forma: 'cruz', carriles: 1, senal: CEDA_EO },
    norma: 'RGC arts. 74.1 y 75.1.b y c', fuente: 'Norma',
    variantes: [
      { n: 'Bien: por el centro del cruce', ok: true,
        actores: [A({ entra: SUR, gira: 'izq' }, { dLin: 48 }), B({ entra: NORTE }, { dLin: 60 }), coche('C', GRIS, { entra: OESTE }, { nombre: 'C', dLin: 24 })],
        textos: { inicio: 'A va a girar a la izquierda. De frente viene B. En la calle a la que va, C llega a su ceda el paso.', 'A:cedeCentro': 'A, pegado a la línea del centro, avanza hasta el centro del cruce y deja pasar a B.', 'A:gira': 'Pasa B. A gira dejando el centro del cruce a su izquierda y entra por su carril, lejos de C.', fin: 'Para girar a la izquierda: pegado a la línea del centro, se cede al que viene de frente y se gira sin atajar.' } },
      { n: 'Mal: ataja en diagonal', ok: false,
        actores: [A({ entra: SUR, gira: 'izq', radio: 18 }, { dLin: 48, ignora: ['C'], bloquea: true, vel: { giro: 26 } }), coche('C', GRIS, { entra: OESTE }, { nombre: 'C', dLin: 24 })],
        textos: { inicio: 'A va a girar a la izquierda. En la calle a la que va, otro coche (C) llega a su ceda el paso.', 'C:para': 'C se detiene en su ceda. A, mientras, ataja: empieza a girar antes de tiempo, en diagonal, por el carril contrario.', choque: 'Entra en la calle por el lado de los que salen y se da de frente con C.', fin: 'Atajar te mete en el carril contrario de las dos calles. El giro se hace por el centro del cruce.' } },
    ],
  },
  {
    id: 'GI-02', grupo: 'giros', corto: 'Izquierda en sentido único', titulo: 'Calle de sentido único: a la izquierda desde el borde izquierdo', yo: 'A',
    cruce: { forma: 'cruz', carriles: 1, unico: [SUR], senal: CEDA_EO },
    norma: 'RGC arts. 75.1.b y 74.2', fuente: 'Norma',
    variantes: [
      { n: 'Bien: desde el carril izquierdo', ok: true,
        actores: [A({ entra: SUR, gira: 'izq', bEnt: -1.75, radio: 5.25 }, { dLin: 50 }), B({ entra: SUR }, { dLin: 46 })],
        textos: { inicio: 'Calle de sentido único con dos carriles. A, ya en el izquierdo, va a girar a la izquierda. B sigue recto por el derecho.', 'A:gira': 'A gira desde el borde izquierdo. B pasa recto por su lado sin enterarse.', fin: 'En sentido único, para girar a la izquierda hay que ceñirse al borde izquierdo. Y colocarse con tiempo.' } },
      { n: 'Mal: desde el carril derecho', ok: false,
        actores: [A({ entra: SUR, gira: 'izq', radio: 7 }, { dLin: 48, ignora: ['B'] }), B({ entra: SUR, bEnt: -1.75 }, { dLin: 52 })],
        textos: { inicio: 'Calle de sentido único con dos carriles. A quiere girar a la izquierda desde el derecho. Por el izquierdo viene B, que sigue recto.', choque: 'A gira a la izquierda desde el carril derecho y se cruza por delante de B, que seguía recto por el suyo.', fin: 'Ha girado como si la calle fuera de doble sentido. En sentido único, a la izquierda se gira desde el carril izquierdo.' } },
    ],
  },
  {
    id: 'GI-03', grupo: 'giros', corto: 'Derecha sin barriga', titulo: 'Girar a la derecha ceñido, sin «hacer la barriga»', yo: 'A',
    cruce: { forma: 'cruz', carriles: 1, senal: ['stop', '', 'stop', ''] },
    norma: 'RGC arts. 74.1 y 75.1.b', fuente: 'Norma',
    variantes: [
      { n: 'Bien: ceñido al bordillo', ok: true,
        actores: [A({ entra: SUR, gira: 'der' }, { dLin: 44 }), coche('C', GRIS, { entra: ESTE }, { nombre: 'C', dLin: 2.6, v0: 0, paraEn: [{ dLin: 2.6, hasta: 8 }] })],
        textos: { inicio: 'A va a girar a la derecha. En la calle a la que va, C espera en su stop.', 'A:gira': 'A llega ceñido a la derecha y gira pegado al bordillo, despacio: entra por su carril y no molesta a C.', fin: 'A la derecha: lo más cerca posible del borde derecho, antes y durante el giro.' } },
      { n: 'Mal: se abre para girar', ok: false,
        actores: [A({ entra: SUR, gira: 'der', lat: [[16, 0], [4, -2.3], [-14, -2.3], [-30, 0]], intLat: false }, { dLin: 44, ignora: ['C'], bloquea: true, vel: { giro: 24 } }), coche('C', GRIS, { entra: ESTE }, { nombre: 'C', dLin: 2.6, v0: 0, paraEn: [{ dLin: 2.6, hasta: 20 }] })],
        textos: { inicio: 'A va a girar a la derecha. En la calle a la que va, C espera en su stop.', 'A:desvia': 'A se abre a la izquierda para tomar el giro más deprisa: «hace la barriga».', choque: 'Sale del giro por el carril contrario y se da con C, que esperaba en su sitio.', fin: 'Un turismo no necesita abrirse para girar a la derecha. Ceñido y despacio.' } },
    ],
  },
  {
    id: 'GI-04', grupo: 'giros', corto: 'El camión se abre', titulo: 'El camión se abre a la izquierda para girar a la derecha', yo: 'A',
    cruce: { forma: 'cruz', carriles: 2, senal: CEDA_EO },
    norma: 'RGC arts. 76.1 y 3.1', fuente: 'Norma',
    variantes: [
      { n: 'Bien: A se queda detrás', ok: true,
        actores: [{ id: 'T', nombre: 'Camión', tipo: 'camion', color: BLANCO, ruta: { entra: SUR, gira: 'der', cEnt: 0, cSal: 0, lat: [[62, 3.5], [32, 0]], intLat: false, intDesde: 75 }, dLin: 72, v0: 30, vel: { llega: 30, giro: 10, sale: 30 } },
          A({ entra: SUR, cEnt: 1 }, { dLin: 96, paraEn: [{ dLin: 34, hasta: 13.6 }] })],
        textos: { inicio: 'Un camión largo va por el carril derecho con el intermitente derecho puesto. A va detrás, por el mismo carril.', 'T:desvia': 'El camión se pasa al carril izquierdo sin quitar el intermitente derecho: se está abriendo para poder girar. A lo entiende y se queda atrás.', 'T:gira': 'El camión gira a la derecha barriendo todo el carril derecho con el remolque.', 'A:entra': 'Cuando termina, A sigue.', fin: 'Un vehículo largo puede separarse del borde para girar. Intermitente derecho y camión hacia la izquierda: va a girar a la derecha.' } },
      { n: 'Mal: A se cuela por la derecha', ok: false,
        actores: [{ id: 'T', nombre: 'Camión', tipo: 'camion', color: BLANCO, ruta: { entra: SUR, gira: 'der', cEnt: 0, cSal: 0, lat: [[62, 3.5], [32, 0]], intLat: false, intDesde: 75 }, dLin: 72, v0: 30, vel: { llega: 30, giro: 10, sale: 30 }, ignora: ['A'] },
          A({ entra: SUR, cEnt: 1 }, { dLin: 108, v0: 30, ignora: ['T'], vel: { llega: 30, cruza: 30 } })],
        textos: { inicio: 'Un camión largo va por el carril derecho con el intermitente derecho puesto. A va detrás, por el mismo carril.', 'T:desvia': 'El camión se pasa al carril izquierdo. A piensa que le deja sitio.', 'T:entra': 'A avanza por la derecha del camión, justo donde el conductor no ve.', choque: 'El camión gira a la derecha y lo encierra.', fin: 'Por prudencia, nunca te metas entre un vehículo largo y el bordillo si lleva el intermitente de ese lado: puede no verte.' } },
    ],
  },
  {
    id: 'GI-05', grupo: 'giros', corto: 'Adelantar por la derecha', titulo: 'El de delante espera para girar a la izquierda', yo: 'A',
    cruce: { forma: 'cruz', carriles: 1, w: 5, senal: CEDA_EO },
    norma: 'RGC arts. 82.2, 86.1 y 87.1.c.2.º', fuente: 'Norma',
    variantes: [
      { n: 'Bien: por la derecha, si hay sitio', ok: true,
        actores: [B({ entra: SUR, gira: 'izq', bEnt: 1.1 }, { dLin: 26 }), coche('C', GRIS, { entra: NORTE }, { nombre: 'C', dLin: 70 }), coche('D', MORADO, { entra: NORTE }, { nombre: 'D', dLin: 96 }),
          A({ entra: SUR, lat: [[34, 0], [16, 1.15], [-14, 1.15], [-30, 0]] }, { dLin: 78, vel: { cruza: 20 } })],
        textos: { inicio: 'Calle ancha de un carril por sentido. B señaliza a la izquierda y espera a que pasen los que vienen de frente.', 'B:cedeCentro': 'B se ha pegado a la línea del centro y espera.', 'A:desvia': 'A reduce y ve que por la derecha de B queda sitio de sobra.', 'A:entra': 'Lo pasa por la derecha, despacio.', fin: 'Al que señaliza a la izquierda y se ha pegado al centro se le adelanta por la derecha, si hay sitio. Nunca por la izquierda.' } },
      { n: 'Mal: lo adelanta por la izquierda', ok: false,
        actores: [B({ entra: SUR, gira: 'izq', bEnt: 1.1 }, { dLin: 26, ignora: ['A'] }), coche('C', GRIS, { entra: NORTE }, { nombre: 'C', dLin: 58 }),
          A({ entra: SUR, lat: [[34, 0], [18, -3.4], [-12, -3.4], [-30, 0]] }, { dLin: 80, mira: false, ignora: ['B'], vel: { cruza: 38 } })],
        textos: { inicio: 'Calle ancha de un carril por sentido. B señaliza a la izquierda y espera a que pase el que viene de frente.', 'A:desvia': 'A no quiere esperar y se echa al carril contrario para adelantarlo por la izquierda.', choque: 'Por ese carril venía de frente el coche al que B estaba esperando.', fin: 'A quien gira a la izquierda no se le adelanta por ahí: invades el sentido contrario, hacia donde va él. Por la derecha, si cabes.' } },
    ],
  },
  {
    id: 'GI-06', grupo: 'giros', corto: 'Cambio de sentido', titulo: 'Cambio de sentido en tres tiempos', yo: 'A',
    cruce: { forma: 'cruz', carriles: 1, w: 4, senal: CEDA_EO },
    norma: 'RGC arts. 78.1, 79.1 y 87.1.c (con excepciones junto a un cruce)', fuente: 'Norma e interpretación',
    variantes: [
      { n: 'Bien: lejos del cruce y mirando', ok: true,
        actores: [{ id: 'A', nombre: 'A (tú)', tipo: 'turismo', color: AZUL, v0: 30, ruta: { libre: { brazo: SUR, a: 72, sentido: 'llega', pasos: [{ m: 24, v: 30 }, { m: 6.25, giro: 70, v: 10, int: 'izq', mira: true, suceso: 'cambio' }, { m: 3, giro: 33, atras: true, v: 6, pausa: 0.6 }, { m: 7, giro: 77, v: 10, int: 'izq', finMira: true, pausa: 0.6 }, { m: 8, ab: -2, v: 25 }] } } },
          B({ entra: NORTE }, { dLin: 22 })],
        textos: { inicio: 'A quiere dar la vuelta. Elige un tramo recto, con buena visibilidad y lejos del cruce. Por el otro sentido viene B.', 'A:cede': 'A señaliza, se detiene y deja pasar a B: la maniobra no puede estorbar a nadie.', 'A:cambio': 'Calle libre en los dos sentidos: primer tiempo, hacia delante y a la izquierda.', 'A:atras': 'Segundo tiempo: unos metros marcha atrás.', 'A:atrasFin': 'Tercero: hacia delante, ya en el otro sentido.', fin: 'El cambio de sentido se hace en un lugar adecuado, avisando y sin peligro ni estorbo para nadie.' } },
      { n: 'Mal: junto al cruce y sin mirar', ok: false,
        actores: [{ id: 'A', nombre: 'A (tú)', tipo: 'turismo', color: AZUL, v0: 30, mira: false, ruta: { libre: { brazo: SUR, a: 47, sentido: 'llega', pasos: [{ m: 24, v: 30 }, { m: 6.25, giro: 70, v: 10, int: 'izq', mira: true, suceso: 'cambio' }, { m: 3, giro: 33, atras: true, v: 6, pausa: 0.6 }, { m: 7, giro: 77, v: 10, int: 'izq', finMira: true, pausa: 0.6 }, { m: 8, ab: -2, v: 25 }] } } },
          B({ entra: NORTE }, { dLin: 48 })],
        textos: { inicio: 'A quiere dar la vuelta y lo hace donde le pilla: a pocos metros del cruce.', 'A:cambio': 'Empieza la maniobra sin pararse a mirar.', 'B:frenazo': 'Por el otro sentido llegaba B, cruzando el cruce: nada más pasarlo se encuentra a A atravesado y frena a fondo.', fin: 'Junto a un cruce los demás aparecen de golpe y sin verte: por norma general está prohibido. Busca visibilidad y mira antes.' } },
    ],
  },
  {
    id: 'GI-07', grupo: 'giros', corto: 'Marcha atrás para aparcar', titulo: 'Marcha atrás para aparcar', yo: 'A',
    cruce: { forma: 'cruz', carriles: { ns: 2, eo: 1 }, senal: CEDA_EO, flechas: false },
    norma: 'RGC arts. 80.1, 80.2, 81.1 y 81.2', fuente: 'Norma',
    variantes: [
      { n: 'Bien: mira y deja pasar', ok: true,
        actores: [{ id: 'A', nombre: 'A (tú)', tipo: 'turismo', color: AZUL, v0: 30, ruta: { libre: { brazo: SUR, a: 58, carril: 0, sentido: 'llega', quedaParado: true, pasos: [{ m: 35.5, v: 30 }, { m: 4.25, giro: 49, atras: true, v: 5, int: 'der', mira: true }, { m: 4.25, giro: -49, atras: true, v: 5, int: 'der' }] } } },
          aparcado('P1', 'turismo', GRIS, SUR, 22), aparcado('P2', 'furgo', BLANCO, SUR, 37.5), aparcado('P3', 'turismo', ROJO, SUR, 44.5),
          bici({ entra: SUR, bEnt: 3.4 }, { dLin: 62 })],
        textos: { inicio: 'A ha visto un hueco entre los coches aparcados. Lo rebasa, se detiene y pone el intermitente derecho. Por detrás viene un ciclista.', 'A:cede': 'Antes de meter la marcha atrás, A mira por los retrovisores y por encima del hombro: viene una bici. Espera.', 'A:atras': 'Ya ha pasado. Ahora sí: marcha atrás, despacio y solo los metros necesarios.', 'A:fuera': 'Aparcado.', fin: 'Para aparcar se puede ir marcha atrás: 15 metros como máximo, sin invadir un cruce, despacio y comprobando que no hay nadie.' } },
      { n: 'Mal: marcha atrás sin mirar', ok: false,
        actores: [{ id: 'A', nombre: 'A (tú)', tipo: 'turismo', color: AZUL, v0: 30, mira: false, atento: false, ruta: { libre: { brazo: SUR, a: 58, carril: 0, sentido: 'llega', quedaParado: true, pasos: [{ m: 35.5, v: 30 }, { m: 4.25, giro: 49, atras: true, v: 5, int: 'der', mira: true }, { m: 4.25, giro: -49, atras: true, v: 5, int: 'der' }] } } },
          aparcado('P1', 'turismo', GRIS, SUR, 22), aparcado('P2', 'furgo', BLANCO, SUR, 37.5), aparcado('P3', 'turismo', ROJO, SUR, 44.5),
          bici({ entra: SUR, bEnt: 3.4 }, { dLin: 66 })],
        textos: { inicio: 'A ha visto un hueco entre los coches aparcados. Lo rebasa, se detiene y pone el intermitente derecho. Por detrás viene un ciclista.', 'A:atras': 'A mete la marcha atrás mirando solo el hueco.', choque: 'El ciclista pasaba en ese momento por su derecha: lo golpea con la trasera.', fin: 'Antes de dar marcha atrás hay que asegurarse de que no hay nadie detrás ni a los lados. Si no ves bien, no te muevas.' } },
    ],
  },
  {
    id: 'GI-08', grupo: 'giros', corto: 'Te pasas la calle', titulo: 'Te has pasado la calle: sigue, no vuelvas marcha atrás', yo: 'A',
    cruce: { forma: 'cruz', carriles: 1, senal: CEDA_EO },
    norma: 'RGC arts. 80.1 y 80.2', fuente: 'Norma',
    variantes: [
      { n: 'Bien: sigue y da la vuelta a la manzana', ok: true,
        actores: [A({ entra: SUR }, { dLin: 50 }), B({ entra: SUR }, { dLin: 72 })],
        textos: { inicio: 'A quería girar a la derecha en este cruce, pero se da cuenta tarde: ya no puede hacerlo con seguridad. Detrás viene B.', 'A:entra': 'A no frena de golpe ni intenta girar a última hora: sigue recto. Girará en la siguiente calle y dará la vuelta a la manzana.', fin: 'Si te pasas una calle, se sigue adelante. Volver marcha atrás hasta el cruce está prohibido.' } },
      { n: 'Mal: vuelve marcha atrás al cruce', ok: false,
        actores: [{ id: 'A', nombre: 'A (tú)', tipo: 'turismo', color: AZUL, v0: 35, mira: false, atento: false, ruta: { libre: { brazo: SUR, a: 50, sentido: 'llega', pasos: [{ m: 64.5, v: 35 }, { m: 21, atras: true, v: 9 }, { m: 7.5, giro: -90, v: 10, int: 'der' }, { m: 30, v: 30 }] } } },
          B({ entra: SUR }, { dLin: 108, reac: 0.9 })],
        textos: { inicio: 'A quería girar a la derecha en este cruce y se lo ha pasado. Detrás, más lejos, viene B.', 'A:atras': 'A se detiene pasado el cruce y mete la marcha atrás para volver: más de veinte metros, cruzando el cruce de espaldas.', choque: 'B llegaba por su carril: se encuentra un coche que viene hacia él marcha atrás.', fin: 'La marcha atrás solo vale si no puedes seguir ni dar la vuelta, o para completar otra maniobra, como aparcar. No para volver al cruce.' } },
    ],
  },
  {
    id: 'GI-09', grupo: 'giros', corto: 'Carril equivocado', titulo: 'Quieres girar a la derecha y vas por el carril izquierdo', yo: 'A',
    cruce: { forma: 'cruz', carriles: { ns: 2, eo: 1 }, senal: CEDA_EO },
    norma: 'RGC arts. 74.1, 74.2 y 75.1.b', fuente: 'Norma',
    variantes: [
      { n: 'Bien: se cambia con tiempo', ok: true,
        actores: [A({ entra: SUR, gira: 'der', cEnt: 1, lat: [[80, -3.5], [55, 0]] }, { dLin: 98 }), B({ entra: SUR, cEnt: 1 }, { dLin: 134 })],
        textos: { inicio: 'A va por el carril izquierdo y quiere girar a la derecha. Aún está lejos. Por el derecho, más atrás, viene B.', 'A:desvia': 'A señaliza, mira, ve que hay sitio y se pasa al carril derecho con tiempo.', 'A:gira': 'Gira a la derecha desde el carril derecho.', fin: 'Para girar hay que colocarse antes en el carril de ese lado, respetando a quien ya va por él.' } },
      { n: 'Bien: ya no hay sitio, sigue recto', ok: true,
        actores: [A({ entra: SUR, cEnt: 0 }, { dLin: 60 }), B({ entra: SUR, cEnt: 1 }, { dLin: 65 })],
        textos: { inicio: 'A va por el carril izquierdo y quiere girar a la derecha. Ya está encima del cruce y B va a su lado.', 'A:entra': 'No hay sitio ni tiempo para cambiarse: A sigue recto y buscará otro camino más adelante.', fin: 'Si no te has colocado a tiempo, no se gira desde el carril que no es. Se sigue y se rectifica después.' } },
      { n: 'Mal: gira desde el carril izquierdo', ok: false,
        actores: [A({ entra: SUR, gira: 'der', cEnt: 0 }, { dLin: 60, ignora: ['B'] }), B({ entra: SUR, cEnt: 1 }, { dLin: 65 })],
        textos: { inicio: 'A va por el carril izquierdo y quiere girar a la derecha. Ya está encima del cruce y B va a su lado.', choque: 'A gira a la derecha desde el carril izquierdo, por delante de B, que seguía recto por el suyo: no le da tiempo a frenar.', fin: 'Girar a la derecha desde el carril izquierdo es cruzarse con todo el que va por el derecho.' } },
    ],
  },
  {
    id: 'GI-10', grupo: 'giros', corto: 'Dos giros enfrentados', titulo: 'Dos que giran a la izquierda, uno frente a otro', yo: 'A',
    cruce: { forma: 'cruz', carriles: 1, senal: CEDA_EO },
    norma: 'RGC art. 75.1.c (quién pasa primero no está regulado)', fuente: 'Norma e interpretación',
    variantes: [
      { n: 'Bien: uno deja pasar al otro', ok: true,
        actores: [A({ entra: SUR, gira: 'izq' }, { dLin: 46, deja: ['B'] }), B({ entra: NORTE, gira: 'izq' }, { dLin: 44 })],
        textos: { inicio: 'A y B llegan de frente y los dos van a girar a su izquierda. Dejando el centro a la izquierda, sus caminos se cruzan.', 'A:cedeCentro': 'Ninguno tiene preferencia sobre el otro. A le hace un gesto a B y espera: B gira primero.', 'A:gira': 'Después gira A.', fin: 'Los dos giran dejando el centro a su izquierda. La norma no dice quién pasa primero: se resuelve con calma y un gesto.' } },
      { n: 'Mal: los dos a la vez', ok: false,
        actores: [A({ entra: SUR, gira: 'izq' }, { dLin: 46, ignora: ['B'] }), B({ entra: NORTE, gira: 'izq' }, { dLin: 44, ignora: ['A'] })],
        textos: { inicio: 'A y B llegan de frente y los dos van a girar a su izquierda. Dejando el centro a la izquierda, sus caminos se cruzan.', choque: 'Los dos entran a la vez, cada uno pendiente solo de su giro: se encuentran en el centro.', fin: 'Que el otro también gire no quiere decir que no os crucéis. Míralo y no entres hasta saber quién pasa.' } },
    ],
  },
];

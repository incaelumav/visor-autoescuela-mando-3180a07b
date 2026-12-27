// escenas_visibilidad.js — grupo «Ver y ser visto, averías y accidentes» (VI-01 a VI-10; grupo 18 de GRUPOS_de_casos.md). Motor: tramos.js (esc.via).
// Los casos salen de catalogo_3_resto_y_fisica.md (NOR-028 a NOR-045, FIS-039, FIS-047) y de CAMBIOS_reglamento_2025_2026.md (arts. 88.1 y 88.2). Textos propios.
// PENDIENTE DE REVISAR POR UN PROFESOR DE AUTOESCUELA. Los metros que alumbra cada luz y los que deja ver la niebla son orientativos.
// alcance: metros a los que el conductor empieza a ver a los de delante (así se simulan las cortas, las largas o el deslumbramiento).
// espera: suceso que tiene que darse en una versión «mal»; admite: sucesos de apuro que en una versión «bien» son parte de la lección.
const AZUL = 0x2f6fde, ROJO = 0xd6453a, VERDE = 0x3aa655, GRIS = 0x8a8f98, NARANJA = 0xe08a1e, AMARILLO = 0xd9b21c;
const A = x => ({ id: 'A', nombre: 'A (tú)', tipo: 'turismo', color: AZUL, ...x });
const B = x => ({ id: 'B', nombre: 'B', tipo: 'turismo', color: ROJO, ...x });
const C = x => ({ id: 'C', nombre: 'C', tipo: 'turismo', color: VERDE, ...x });
const D = x => ({ id: 'D', nombre: 'D', tipo: 'turismo', color: NARANJA, ...x });
const K = x => ({ id: 'K', nombre: 'Camión', tipo: 'camion', color: GRIS, ...x });
const marca = (cuando, suceso) => ({ cuando, haz: 'luces', que: null, suceso });
const CONV = { clase: 'convencional', vmax: 90, vista: 140 };
const NOCHE = { ...CONV, noche: true };
const AUTOVIA = { clase: 'autovia', carriles: 2, vmax: 120, vista: 180 };

export const GRUPOS_VISIBILIDAD = [{ id: 'visibilidad', nombre: 'Ver y ser visto, averías y accidentes' }];
export const ESCENAS_VISIBILIDAD = [
  {
    id: 'VI-01', grupo: 'visibilidad', corto: 'Niebla', titulo: 'Niebla: poder parar en lo que se ve', via: { ...CONV, vista: 120, ocultos: [{ u0: -900, u1: 900, vision: 60 }] }, yo: 'A', dur: 18, ambiente: 'niebla',
    norma: 'RGC arts. 45, 46.1.k y 106', fuente: 'Norma',
    variantes: [
      { n: 'Bien: a 45 y con las luces puestas', ok: true,
        actores: [A({ u: -80, vel: 45, hueco0: 6 }), B({ u: 30, parado: true, averiado: true, luz: 'emerg' })],
        textos: { inicio: 'Se ven unos sesenta metros. A va a 45, con antiniebla delantera o cruce.', 'A:alcanza': 'Aparece un coche parado. A frena sin apuros.', 'A:para': 'Ha parado con sitio de sobra.', fin: 'Con niebla, la velocidad la marcan los metros que ves. Las largas no ayudan: la niebla devuelve la luz.' } },
      { n: 'Mal: a 90 como un día normal', ok: false, espera: 'choque',
        actores: [A({ u: -130, vel: 90, reac: 1 }), B({ u: 30, parado: true, averiado: true, luz: 'emerg' })],
        textos: { inicio: 'Se ven unos sesenta metros y A va a 90.', 'A:frenazo': 'Aparece un coche parado. A frena a fondo.', choque: 'Entre reaccionar y frenar hacen falta más metros de los que se veían.', fin: 'El límite de 90 es para cuando se ve bien.' } },
    ],
  },
  {
    id: 'VI-02', grupo: 'visibilidad', corto: 'Peatón con reflectante', titulo: 'De noche por la carretera: con reflectante y sin él', via: { ...NOCHE }, yo: 'A', dur: 15, ambiente: 'noche',
    norma: 'RGC arts. 123.1, 122.1 y 85.4', fuente: 'Norma',
    variantes: [
      { n: 'Bien: lleva reflectante y se le ve de lejos', ok: true,
        actores: [A({ u: -120, vel: 85, plan: [{ cuando: { cerca: ['P', 120] }, haz: 'vel', v: 55, suceso: 've' }, { haz: 'carril', orilla: -1.1, int: false, dur: 2.5 }, marca({ u: 38 }, 'pasado')] }), { id: 'P', nombre: 'Peatón con reflectante', tipo: 'peaton', color: AMARILLO, camino: [[30, 4.2], [12, 4.2]], vel: 4 }],
        textos: { inicio: 'Noche cerrada. Un peatón anda por su izquierda, de cara al tráfico.', 'A:ve': 'El reflectante brilla a más de cien metros. A afloja y se separa.', 'A:pasado': 'Ha pasado despacio y con más de metro y medio.', fin: 'En carretera, de noche, el peatón tiene que llevar un elemento luminoso o reflectante que se vea a 150 metros: es obligatorio, no solo aconsejable.' } },
      { n: 'Mal: de oscuro y sin reflectante', ok: false, espera: 'A:pasaCerca',
        actores: [A({ u: -130, vel: 90, orilla: 0.5, plan: [{ cuando: { cerca: ['P', 30] }, haz: 'frena', dec: 6.5, hasta: 40, suceso: 've' }] }), { id: 'P', nombre: 'Peatón de oscuro', tipo: 'peaton', color: 0x22242a, camino: [[30, 4.0], [12, 4.0]], vel: 4 }],
        textos: { inicio: 'La misma noche. El peatón va de oscuro y A va a 90 con las cortas.', 'A:ve': 'A lo descubre a treinta metros. Frena, pero ya está encima.', 'A:pasaCerca': 'Pasa rozándolo.', fin: 'El peatón ve los faros desde muy lejos. Eso no quiere decir que el conductor lo vea a él.' } },
    ],
  },
  {
    id: 'VI-03', grupo: 'visibilidad', corto: 'Quitar las largas', titulo: 'Viene un coche de frente: largas fuera', via: { ...NOCHE }, yo: 'A', dur: 15, ambiente: 'noche',
    norma: 'RGC art. 102.1', fuente: 'Norma',
    variantes: [
      { n: 'Bien: cambia a cortas a tiempo', ok: true,
        actores: [A({ u: -120, vel: 80, faros: ['largas', ['A:cortas', 'cruce'], ['A:largas', 'largas']], plan: [marca({ cerca: ['C', 200] }, 'cortas'), marca({ pasa: 'C' }, 'largas')] }), C({ sentido: -1, u: 140, vel: 80 })],
        textos: { inicio: 'Carretera sin farolas. A lleva las largas. Al fondo aparece C.', 'A:cortas': 'A pone las cortas en cuanto puede deslumbrarle, sin esperar a que lo haga el otro.', 'A:largas': 'Ya se han cruzado: vuelven las largas.', fin: 'Se quitan aunque el otro no las quite, y no se ponen otra vez hasta haberlo rebasado.' } },
      { n: 'Mal: las deja puestas', ok: false, espera: 'A:deFrente',
        actores: [A({ u: -120, vel: 80, faros: 'largas' }), C({ sentido: -1, u: 140, vel: 80, plan: [{ cuando: { cerca: ['A', 120] }, haz: 'carril', orilla: -2.1, int: false, cede: false, dur: 1.7, suceso: 'ciego' }] })],
        textos: { inicio: 'Carretera sin farolas. A lleva las largas y no piensa quitarlas.', 'C:ciego': 'C deja de ver la línea y se va hacia el centro.', 'A:deFrente': 'A se lo encuentra de frente en su carril.', choque: 'Las largas de A han provocado el choque de A.', fin: 'Deslumbrar al que viene de frente es ponerte tú en peligro.' } },
    ],
  },
  {
    id: 'VI-04', grupo: 'visibilidad', corto: 'Te deslumbran', titulo: 'Te deslumbran: frena, aunque tengas que parar', via: { ...NOCHE }, yo: 'A', dur: 18, ambiente: 'noche',
    norma: 'RGC art. 102.3', fuente: 'Norma',
    variantes: [
      { n: 'Bien: frena mirando al borde derecho', ok: true,
        actores: [A({ u: -120, vel: 75, plan: [{ cuando: { cerca: ['C', 150] }, haz: 'frena', dec: 2.6, hasta: 22, suceso: 'ciego' }, { cuando: { pasa: 'C' }, haz: 'vel', v: 40, suceso: 'recupera' }] }), C({ sentido: -1, u: 120, vel: 75, faros: 'largas' }), B({ nombre: 'Ciclista', tipo: 'ciclista', color: NARANJA, u: 5, vel: 18, orilla: 0.9 })],
        textos: { inicio: 'C viene de frente con las largas puestas.', 'A:ciego': 'A deja de ver. Baja mucho la velocidad y se guía por el borde derecho.', 'A:recupera': 'Vuelve a ver: delante iba un ciclista. Hay sitio de sobra.', fin: 'Si no ves, frena lo que haga falta, incluso hasta parar. Contestar con tus largas deja ciegos a los dos.' } },
      { n: 'Mal: sigue a 90 a ciegas', ok: false, espera: 'choque',
        actores: [A({ u: -130, vel: 90, alcance: 9, plan: [marca({ cerca: ['C', 150] }, 'ciego')] }), C({ sentido: -1, u: 120, vel: 75, faros: 'largas' }), B({ nombre: 'Ciclista', tipo: 'ciclista', color: NARANJA, u: 5, vel: 18, orilla: 0.8 })],
        textos: { inicio: 'C viene de frente con las largas puestas.', 'A:ciego': 'A deja de ver, pero mantiene los 90.', choque: 'Había un ciclista en su carril.', fin: 'Yendo a 90 se recorren 25 metros por segundo. Dos segundos sin ver son cincuenta metros a ciegas.' } },
    ],
  },
  {
    id: 'VI-05', grupo: 'visibilidad', corto: 'Avería de noche', titulo: 'Avería de noche en carretera: fuera del carril y con la V-16', via: { ...NOCHE, vista: 130 }, yo: 'A', dur: 28, ambiente: 'noche',
    norma: 'RGC arts. 130.1, 130.4 y 88.1 (este, desde el 1/10/2026)', fuente: 'Norma',
    variantes: [
      { n: 'Bien: al arcén, emergencias y V-16', ok: true,
        actores: [A({ u: -80, vel: 60, averiado: true, v16: 'A:baliza', plan: [{ cuando: { u: -60 }, haz: 'luces', que: 'emerg', suceso: 'averia' }, { haz: 'vel', v: 30 }, { cuando: { tras: 'A:averia', mas: 2 }, haz: 'carril', a: 'arcen', orilla: 0.1, int: false, cede: false, dur: 3 }, { haz: 'para', ya: true, dec: 2 }, { cuando: { tras: 'A:para', mas: 2 }, haz: 'luces', que: 'emerg', suceso: 'baliza' }] }),
          B({ u: -330, vel: 80, plan: [{ cuando: { cerca: ['A', 130] }, haz: 'vel', v: 60, suceso: 'afloja1' }, { haz: 'carril', orilla: -1.2, int: false, dur: 2.5 }] })],
        textos: { inicio: 'De noche, el coche de A empieza a fallar.', 'A:averia': 'Luces de emergencia y a buscar sitio fuera del carril.', 'A:baliza': 'Parado en el arcén. Pone la V-16 (la luz de avería) en el techo sin bajarse. Las luces de posición siguen encendidas.', 'B:afloja1': 'B ve la luz desde lejos: baja a 60 y se separa.', fin: 'Primero sacar el coche del carril. Después, hacerse ver. El chaleco, antes de salir.' } },
      { n: 'Mal: parado en el carril y a oscuras', ok: false, espera: 'choque',
        actores: [A({ u: 20, parado: true, averiado: true, faros: 'no' }), B({ u: -140, vel: 85, alcance: 38, reac: 1 })],
        textos: { inicio: 'A se ha quedado en mitad del carril, sin emergencias y sin baliza.', 'B:frenazo': 'B lo descubre cuando lo alumbran sus cortas. Frena a fondo.', choque: 'Demasiado tarde.', fin: 'De noche, un coche parado y sin luces no se ve hasta que lo tienes encima.' } },
    ],
  },
  {
    id: 'VI-06', grupo: 'visibilidad', corto: 'Rebasar un averiado', titulo: 'Camión averiado en tu carril, con línea continua', via: { ...CONV, linea: [[Infinity, 'continua']], vista: 120 }, yo: 'A', dur: 27,
    norma: 'RGC arts. 88.1 y 88.2 (desde el 1/10/2026)', fuente: 'Norma',
    variantes: [
      { n: 'Bien: deja pasar a C y lo rebasa despacio', ok: true, admite: ['pisaContinua'],
        actores: [A({ u: -90, vel: 60, distancia: 0.5, plan: [{ haz: 'para', u: -5, hasta: { pasa: 'C' } }, { haz: 'vel', v: 35 }, { haz: 'carril', der: -2.05, dur: 2.6, suceso: 'sale' }, { cuando: { delante: ['K', 6] }, haz: 'carril', a: 1, suceso: 'vuelveA' }, { haz: 'vel', v: 60 }] }), K({ u: 25, parado: true, averiado: true, facilita: false, luz: 'emerg', orilla: 0.3 }), C({ sentido: -1, u: 150, vel: 55 })],
        textos: { inicio: 'Un camión averiado tapa tu carril. La línea del centro es continua.', 'A:para': 'Viene C: A frena y espera detrás, dejando sitio para salir.', 'A:sale': 'No viene nadie. El camión está averiado: se puede pisar la continua para rebasarlo, a más de 1,5 metros y muy por debajo de 70.', 'A:vuelveA': 'De vuelta a su carril.', fin: 'Vale para un vehículo averiado o accidentado. No vale para saltarse una cola de tráfico.' } },
      { n: 'Mal: sale sin esperar', ok: false, espera: 'C:deFrente',
        actores: [A({ u: -90, vel: 60, plan: [{ haz: 'adelanta', a: 'K', lateral: 0.7, vel: 60, vuelve: 5, mira: false, desiste: false, avisa: 0.5 }] }), K({ u: 25, parado: true, averiado: true, facilita: false, luz: 'emerg', orilla: 0.3 }), C({ sentido: -1, u: 165, vel: 75 })],
        textos: { inicio: 'Un camión averiado tapa tu carril. De frente viene C.', 'A:saleAdelantar': 'A cree que le da tiempo y sale.', 'C:deFrente': 'C se lo encuentra en su carril y frena.', choque: 'Al lado del camión no había escapatoria.', fin: 'Que se pueda pisar la continua no te da preferencia: antes hay que asegurarse de que no viene nadie.' } },
    ],
  },
  {
    id: 'VI-07', grupo: 'visibilidad', corto: 'Llegas a un accidente', titulo: 'Eres el primero en llegar a un accidente', via: { ...CONV, vista: 120 }, yo: 'A', dur: 28,
    norma: 'RGC arts. 129.1, 129.2.a, 129.3 y 46.1.f', fuente: 'Norma. «Proteger, avisar, socorrer» es una regla para recordar, no texto del reglamento',
    variantes: [
      { n: 'Bien: para fuera del carril y avisa', ok: true,
        actores: [A({ u: -100, vel: 70, plan: [{ cuando: { u: -70 }, haz: 'vel', v: 35, suceso: 've' }, { haz: 'carril', orilla: -1.3, int: false, dur: 2.5 }, { cuando: { delante: ['C', 6] }, haz: 'luces', que: 'emerg' }, { haz: 'carril', a: 'arcen', orilla: 0.1, int: false, dur: 3, suceso: 'arcen' }, { haz: 'para', ya: true, dec: 2 }] }),
          B({ u: 0, carril: 'arcen', parado: true, averiado: true, giro: 14 }), C({ u: 7, carril: 'arcen', parado: true, averiado: true, giro: -20 })],
        textos: { inicio: 'Dos coches se han golpeado y han quedado en el arcén. A llega el primero.', 'A:ve': 'Afloja mucho y se separa: puede haber gente andando.', 'A:arcen': 'Los pasa y busca el arcén, con las luces de emergencia.', 'A:para': 'Parado donde no estorba. Chaleco, señalizar y llamar al 112. Después, ayudar.', fin: 'Proteger, avisar y socorrer, en ese orden: si alguien choca contra vosotros, habrá más heridos.' } },
      { n: 'Mal: se para en el carril a mirar', ok: false, espera: 'choque',
        actores: [A({ u: -100, vel: 70, plan: [{ haz: 'para', u: 4, suceso: 'mira' }] }), D({ u: -300, vel: 88, alcance: 34, reac: 0.9, distancia: 1 }),
          B({ u: 0, carril: 'arcen', parado: true, averiado: true, giro: 14 }), C({ u: 7, carril: 'arcen', parado: true, averiado: true, giro: -20 })],
        textos: { inicio: 'Dos coches se han golpeado y han quedado en el arcén.', 'A:para': 'A se para en mitad del carril para mirar.', 'D:frenazo': 'D no esperaba a nadie parado ahí.', choque: 'Ahora hay dos accidentes.', fin: 'Ayudar o pedir ayuda es obligatorio, pero primero saca tu coche del carril. Solo sigues si ya hay agentes o claramente no haces falta.' } },
    ],
  },
  {
    id: 'VI-08', grupo: 'visibilidad', corto: 'Dónde esperan', titulo: 'Avería en autovía: dónde esperan los ocupantes', via: { ...AUTOVIA, vista: 130 }, yo: 'A', dur: 18,
    norma: 'RGC art. 130.3', fuente: 'Norma',
    variantes: [
      { n: 'Bien: salen por la derecha y se alejan', ok: true,
        actores: [A({ u: 10, carril: 'arcen', orilla: 0.3, parado: true, averiado: true, luz: 'emerg', v16: true }), { id: 'P', nombre: 'Conductor', tipo: 'peaton', color: AMARILLO, camino: [[10.4, 12.7], [9, 14.5], [-4, 16.6]], vel: 5, t0: 1 }, { id: 'Q', nombre: 'Pasajera', tipo: 'peaton', color: AMARILLO, camino: [[9, 12.7], [7, 14.9], [-2, 16.6]], vel: 5, t0: 3.4 },
          B({ u: -190, vel: 110, plan: [{ cuando: { t: 1.2 }, haz: 'vel', v: 92 }, { haz: 'carril', a: 2 }] })],
        textos: { inicio: 'A está averiado en el arcén, con las emergencias y la V-16. Los dos llevan chaleco.', 'P:cruza': 'Salen por el lado contrario al tráfico: aquí, por la derecha.', 'P:llega': 'Esperan lejos de la calzada, detrás de la barrera si la hay.', fin: 'Ni en el carril ni en el arcén. Si no se puede salir con seguridad, dentro del coche y con el cinturón puesto.' } },
      { n: 'Mal: andan por el lado del tráfico', ok: false, espera: 'B:frenazo',
        actores: [A({ u: 10, carril: 'arcen', orilla: -0.2, parado: true, averiado: true, luz: 'emerg' }), { id: 'P', nombre: 'Conductor', tipo: 'peaton', color: GRIS, camino: [[10.2, 9.3], [6, 8.5], [-14, 8.4]], vel: 5, t0: 1 }, B({ u: -230, vel: 110, alcance: 55, reac: 1 })],
        textos: { inicio: 'A está averiado en el arcén. El conductor baja por su puerta, la del lado del tráfico.', 'P:cruza': 'Anda pegado al carril, sin chaleco.', 'B:frenazo': 'B se encuentra a una persona en su carril y clava los frenos.', choque: 'Yendo a 110 no hay sitio para parar.', fin: 'En una autovía no se anda por los carriles ni por el arcén. Se sale por el lado contrario al tráfico.' } },
    ],
  },
  {
    id: 'VI-09', grupo: 'visibilidad', corto: 'Lluvia: luces puestas', titulo: 'Lluvia fuerte: enciende las luces para que te vean', via: { ...CONV, firme: 'mojado', vista: 150 }, yo: 'C', dur: 24, ambiente: 'lluvia',
    norma: 'RGC arts. 84.1 y 106.1', fuente: 'Norma',
    variantes: [
      { n: 'Bien: llevas las luces y te ven', ok: true,
        actores: [C({ nombre: 'C (tú)', color: GRIS, sentido: -1, u: 150, vel: 70 }), A({ nombre: 'A', color: ROJO, u: -110, v: 45, vel: 75, plan: [{ cuando: { t: 1.2 }, haz: 'adelanta', a: 'B' }] }), B({ nombre: 'Furgoneta', tipo: 'furgo', color: AZUL, u: -80, vel: 45 })],
        textos: { inicio: 'Esta vez tú eres C, el coche gris. Llueve fuerte y llevas encendidas las luces de cruce.', 'A:esperaFrente': 'A quería adelantar, pero ve tus faros y espera.', 'A:saleAdelantar': 'Cuando ya has pasado, sale.', fin: 'Con lluvia fuerte las luces son obligatorias también de día. Sirven para ver y, sobre todo, para que te vean.' } },
      { n: 'Mal: vas sin luces', ok: false, espera: 'C:deFrente',
        actores: [C({ nombre: 'C (tú)', color: GRIS, sentido: -1, u: 135, vel: 70, faros: 'no' }), A({ nombre: 'A', color: ROJO, u: -110, v: 45, vel: 70, alcance: 60, plan: [{ cuando: { t: 1 }, haz: 'adelanta', a: 'B', mira: { frente: false }, desiste: false }] }), B({ nombre: 'Furgoneta', tipo: 'furgo', color: AZUL, u: -85, vel: 45 })],
        textos: { inicio: 'Esta vez tú eres C, el coche gris. Llueve fuerte y vas sin luces.', 'A:saleAdelantar': 'A mira, no distingue nada en la cortina de agua y sale.', 'C:deFrente': 'Tú lo ves venir de frente y frenas.', choque: 'Sobre mojado no ha bastado.', fin: 'Que tú veas la carretera no quiere decir que te vean a ti.' } },
    ],
  },
  {
    id: 'VI-10', grupo: 'visibilidad', corto: 'Largas al de delante', titulo: 'Detrás de otro coche, de noche: cortas', via: { ...NOCHE }, yo: 'A', dur: 18, ambiente: 'noche',
    norma: 'RGC art. 102.2', fuente: 'Norma',
    variantes: [
      { n: 'Bien: pone las cortas y guarda distancia', ok: true,
        actores: [A({ u: -130, vel: 85, distancia: 2.5, faros: ['largas', ['A:cortas', 'cruce']], plan: [marca({ t: 1.5 }, 'cortas')] }), B({ u: -40, vel: 65 })],
        textos: { inicio: 'A lleva las largas y va a alcanzar a B.', 'A:cortas': 'Antes de llegar cambia a cortas: las largas le entrarían a B por los espejos.', 'A:alcanza': 'Se queda detrás, a más de dos segundos.', fin: 'Las largas también deslumbran por detrás.' } },
      { n: 'Mal: pegado y con las largas', ok: false, espera: 'A:frenazo',
        actores: [A({ u: -92, v: 65, vel: 72, distancia: 0.6, reac: 0.9, faros: 'largas' }), B({ u: -75, vel: 65, plan: [{ cuando: { t: 4 }, haz: 'frena', dec: 5.5, hasta: 15, suceso: 'ciego' }] })],
        textos: { inicio: 'A va pegado a B y con las largas puestas.', 'B:ciego': 'B, deslumbrado por los espejos, no ve bien la carretera y frena.', 'A:frenazo': 'A no tiene sitio y clava los frenos.', choque: 'Lo alcanza por detrás.', fin: 'Dos errores juntos: deslumbrar al de delante y no dejar distancia.' } },
    ],
  },
];
